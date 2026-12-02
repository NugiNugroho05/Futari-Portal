import React, { useMemo } from 'react';
import {
  X,
  FileDown,
  FileSpreadsheet,
  Printer,
  CloudUpload,
  ExternalLink,
  Camera,
} from 'lucide-react';
import {
  StaffMemberRecord,
  AttendanceRecord,
  LeaveRecordItem,
  LEGAL_COMPANY_ENTITY_NAME,
  formatIDR,
  OVERTIME_RATE_PER_HOUR,
  OVERTIME_RULE_LABEL,
  calculateRegularWorkingHours,
  recalculateAttendanceRecordMetrics,
  calculateAttendanceExportTotals,
  calculateEmployeeLeaveQuota,
  getAttendanceJobDescription,
  formatBranchDisplay,
  formatOfficialAttendanceStatus,
  formatAttendanceJamInWithLate,
  getClockOutVerificationBadgeLabel,
  buildGoogleMapsCoordinateUrl,
} from '../utils/futariLogic';

interface AttendanceReportViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: StaffMemberRecord;
  periodLabel: string;
  logs: AttendanceRecord[];
  leaves?: LeaveRecordItem[];
  isDark: boolean;
  onDownloadHtmlPdfFile: () => void;
  onDownloadExcelFile?: () => void;
  onSyncToGoogleDocs: () => void;
  isExporting?: boolean;
}

export const AttendanceReportViewerModal: React.FC<AttendanceReportViewerModalProps> = ({
  isOpen,
  onClose,
  employee,
  periodLabel,
  logs,
  leaves = [],
  isDark,
  onDownloadHtmlPdfFile,
  onDownloadExcelFile,
  onSyncToGoogleDocs,
  isExporting = false,
}) => {
  const exportTotals = useMemo(
    () => calculateAttendanceExportTotals(logs),
    [logs]
  );

  const reportYear = useMemo(() => {
    const firstYear = Number((logs[0]?.date || '').slice(0, 4));
    return firstYear > 2000 ? firstYear : new Date().getFullYear();
  }, [logs]);

  const quotaSummary = useMemo(
    () => calculateEmployeeLeaveQuota(leaves, employee, reportYear),
    [leaves, employee, reportYear]
  );

  // Count period/log-level usage fallback if leaves array wasn't passed
  const izinStats = useMemo(() => {
    const lateCount =
      quotaSummary.lateExcuseCount ||
      logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Izin Telat')
        .length;
    const urgentDays =
      quotaSummary.urgentLeaveDays ||
      logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Izin Urgent')
        .length;
    const sickDays =
      quotaSummary.sickWithoutLetterUsedDays + quotaSummary.sickWithLetterDays ||
      logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Sakit').length;
    const swapOffDays =
      quotaSummary.swapOffDays ||
      logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Tukar Off')
        .length;
    return { lateCount, urgentDays, sickDays, swapOffDays };
  }, [quotaSummary, logs]);

  const rowsWithAttachments = useMemo(
    () =>
      logs.filter(
        (l) =>
          Boolean(l.photoDataUrl) ||
          Boolean(l.checkOutPhotoUrl) ||
          Boolean(l.leaveAttachmentUrl)
      ),
    [logs]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="structured-pdf-report-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div
        className={`w-full max-w-5xl max-h-[85vh] overflow-y-auto rounded-2xl border shadow-2xl my-4 p-0 ${
          isDark
            ? 'bg-slate-900 border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Top Action Bar (Hidden during @media print) */}
        <div
          className={`no-print px-4 sm:px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3 ${
            isDark
              ? 'bg-slate-950 border-slate-800'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0277BD] to-[#00B4D8] flex items-center justify-center text-white shrink-0">
              <FileDown className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="structured-pdf-report-title"
                className="text-sm font-bold font-display"
              >
                Formulir Resmi Laporan Absensi &amp; Izin — {employee.name}
              </h2>
              <p className="text-xs text-[#00B4D8]">
                {LEGAL_COMPANY_ENTITY_NAME} · Dilengkapi Lampiran Foto Timestamp &amp; Bukti Izin
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onDownloadHtmlPdfFile}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Download PDF (.PDF)</span>
            </button>

            {onDownloadExcelFile && (
              <button
                type="button"
                onClick={onDownloadExcelFile}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Download Excel (.XLSX)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                isDark
                  ? 'border-[#00B4D8] text-[#00B4D8] hover:bg-[#00B4D8]/15'
                  : 'border-[#0277BD] text-[#0277BD] hover:bg-[#0277BD]/10'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Formulir</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onSyncToGoogleDocs}
              className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 cursor-pointer ${
                isDark
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>Sync Docs</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Pratinjau Laporan PDF"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet (Page 1: Official Form + Page 2: Photo Appendix) */}
        <div className="p-3 sm:p-6 bg-slate-950/30 space-y-6">
          <div
            id="futari-printable-attendance-report"
            data-testid="structured-pdf-document"
            className="bg-white text-slate-900 rounded-xl border border-slate-300 shadow-lg p-5 sm:p-8 mx-auto max-w-4xl space-y-5"
          >
            {/* 1. KOP DOKUMEN RESMI: PT HAMPARAN IDEA UTAMA (Tanpa Stamp Verifikasi Otomatis) */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b-2 border-[#0277BD]">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 min-w-0">
                <img
                  src="/logoFUTARI-1_5.png"
                  alt="Futari"
                  className="h-9 sm:h-12 object-contain self-start"
                />
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs font-extrabold tracking-wider text-[#0277BD] uppercase">
                    {LEGAL_COMPANY_ENTITY_NAME}
                  </p>
                  <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 mt-0.5">
                    FORMULIR REKAPITULASI ABSENSI, JAM KERJA &amp; IZIN KARYAWAN
                  </h1>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Jl. Nusa Indah No.33, RT.14/RW.5, Cipete Selatan, Kec. Cilandak, Kota Jakarta Selatan 12410
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right text-xs text-slate-600 font-mono shrink-0">
                <p className="font-semibold text-slate-800">Approval Pak Rio / Ibu Hilda</p>
                <p className="mt-0.5">
                  Tanggal Cetak: {new Date().toLocaleDateString('id-ID')}
                </p>
              </div>
            </div>

            {/* 2. DATA KARYAWAN */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="space-y-1.5">
                <div className="flex justify-between sm:justify-start sm:gap-3">
                  <span className="text-slate-500 w-36 shrink-0">Nama Karyawan:</span>
                  <span className="font-bold text-slate-900">{employee.name}</span>
                </div>
                <div className="flex justify-between sm:justify-start sm:gap-3">
                  <span className="text-slate-500 w-36 shrink-0">Jabatan (Role):</span>
                  <span className="font-semibold text-slate-800">{employee.role}</span>
                </div>
                <div className="flex justify-between sm:justify-start sm:gap-3">
                  <span className="text-slate-500 w-36 shrink-0">Divisi:</span>
                  <span className="font-semibold text-slate-800">
                    {employee.divisionLabel}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between sm:justify-start sm:gap-3">
                  <span className="text-slate-500 w-36 shrink-0">Atasan Langsung:</span>
                  <span className="font-semibold text-slate-800">
                    {employee.supervisor || '-'}
                  </span>
                </div>
                <div className="flex justify-between sm:justify-start sm:gap-3">
                  <span className="text-slate-500 w-36 shrink-0">Lokasi Cabang:</span>
                  <span className="font-semibold text-slate-800">
                    {formatBranchDisplay(employee.branch) === 'JKT'
                      ? 'Jakarta HQ (JKT)'
                      : 'Jawa (Regional Hub)'}
                  </span>
                </div>
                <div className="flex justify-between sm:justify-start sm:gap-3">
                  <span className="text-slate-500 w-36 shrink-0">Periode Siklus:</span>
                  <span className="font-bold font-mono text-[#0277BD]">
                    {periodLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. BLOK RINGKASAN KUOTA & TOTAL IZIN */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div
                data-testid="pdf-total-regular-hours-box"
                className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 space-y-1"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#0277BD]">
                  Jam Kerja &amp; {OVERTIME_RULE_LABEL}
                </p>
                <p className="text-sm font-extrabold font-mono text-slate-900">
                  Reguler: <span className="text-[#0277BD]">{exportTotals.totalRegularWorkingHours} Jam</span>
                </p>
                <p
                  data-testid="pdf-total-overtime-hours-box"
                  className="text-xs font-bold font-mono text-emerald-700"
                >
                  Lembur: {exportTotals.totalOvertimeHours} Jam
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Total Penggunaan Izin ({reportYear})
                </p>
                <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                  Izin Telat: <strong>{izinStats.lateCount}x</strong> · Urgent:{' '}
                  <strong>{izinStats.urgentDays} hr</strong> · Tukar Off:{' '}
                  <strong className="text-teal-700">{izinStats.swapOffDays} hr</strong>
                </p>
                <p className="text-xs font-semibold text-slate-800">
                  Izin Sakit: <strong>{izinStats.sickDays} hari</strong> · Telat Tanpa Izin:{' '}
                  <strong className="text-rose-600">{exportTotals.totalLateMinutes} mnt</strong>
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  Sisa Cuti Tahunan ({reportYear})
                </p>
                <p className="text-base font-extrabold font-mono text-emerald-700">
                  Sisa {quotaSummary.annualRemainingDays} / {quotaSummary.annualQuotaTotal} Hari
                </p>
                <p className="text-[10px] text-slate-600">
                  {quotaSummary.nextResetLabel}
                </p>
              </div>
            </div>

            {/* 4. TABEL UTAMA ABSENSI RESMI */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-[#0277BD] text-white">
                    <th className="py-2.5 px-2.5 border border-slate-300 font-semibold whitespace-nowrap">
                      Tanggal
                    </th>
                    <th className="py-2.5 px-2.5 border border-slate-300 font-semibold whitespace-nowrap">
                      Status
                    </th>
                    <th className="py-2.5 px-2.5 border border-slate-300 font-semibold">
                      Jam In &amp; Jam Out
                    </th>
                    <th className="py-2.5 px-2.5 border border-slate-300 font-semibold text-right">
                      Jam Kerja &amp; {OVERTIME_RULE_LABEL}
                    </th>
                    <th className="py-2.5 px-2.5 border border-slate-300 font-semibold">
                      Deskripsi Pekerjaan / Keterangan Izin
                    </th>
                    <th className="py-2.5 px-2.5 border border-slate-300 font-semibold text-center">
                      Foto Timestamp &amp; Bukti Izin
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {logs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-6 px-4 text-center text-slate-500 italic"
                      >
                        Belum ada data absensi atau izin tercatat pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    logs.map((rawLog) => {
                      const log = recalculateAttendanceRecordMetrics(rawLog);
                      const regHours =
                        typeof log.regularHours === 'number'
                          ? log.regularHours
                          : calculateRegularWorkingHours(
                              log.checkInTime,
                              log.checkOutTime,
                              log.date
                            );
                      const statusLabel = formatOfficialAttendanceStatus(log);
                      const jamInFormatted = formatAttendanceJamInWithLate(log);
                      const isAlpa = statusLabel === 'Alpa';
                      const isSwapOff = statusLabel === 'Tukar Off';
                      const isOffOrIzin =
                        statusLabel === 'OFF / CUTI' ||
                        statusLabel === 'Sakit' ||
                        statusLabel === 'Izin Urgent' ||
                        statusLabel === 'Izin Telat';

                      return (
                        <tr key={log.id} className="hover:bg-slate-50 align-top">
                          <td className="py-2.5 px-2.5 border border-slate-200 font-mono whitespace-nowrap">
                            {log.date}
                          </td>
                          <td className="py-2.5 px-2.5 border border-slate-200 font-bold whitespace-nowrap">
                            <span
                              className={
                                isAlpa
                                  ? 'text-rose-700'
                                  : isSwapOff
                                  ? 'text-teal-700'
                                  : isOffOrIzin
                                  ? 'text-amber-700'
                                  : statusLabel === 'WFO'
                                  ? 'text-emerald-700'
                                  : 'text-[#0277BD]'
                              }
                            >
                              {statusLabel}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 border border-slate-200 font-mono text-[11px]">
                            <div>
                              <span className="text-slate-500">In: </span>
                              <span
                                className={
                                  log.lateMinutes > 0
                                    ? 'text-rose-600 font-bold'
                                    : 'text-slate-900 font-semibold'
                                }
                              >
                                {jamInFormatted}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500">Out: </span>
                              <span className="text-slate-800">
                                {log.checkOutTime || '-'}
                              </span>
                            </div>
                            {(() => {
                              const outBadge = getClockOutVerificationBadgeLabel(log);
                              if (!outBadge) return null;
                              return (
                                <span
                                  className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                    outBadge === 'Auto Check-Out'
                                      ? 'bg-amber-100 text-amber-800 border-amber-300'
                                      : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  }`}
                                >
                                  {outBadge}
                                </span>
                              );
                            })()}
                          </td>
                          <td className="py-2.5 px-2.5 border border-slate-200 text-right font-mono text-[11px] whitespace-nowrap">
                            <div className="font-bold text-[#0277BD]">
                              {regHours > 0 ? `${regHours} Jam` : '0 Jam'}
                            </div>
                            <div className="text-emerald-700 font-semibold">
                              Lembur: {log.overtimeHours} Jam
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 border border-slate-200 text-slate-800">
                            <p className="font-medium whitespace-pre-line leading-snug">
                              {getAttendanceJobDescription(log)}
                            </p>
                          </td>
                          <td className="py-2.5 px-2.5 border border-slate-200 text-center">
                            <div className="flex flex-col items-center gap-1">
                              {log.photoDataUrl && (
                                <a
                                  href={log.photoDataUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] font-semibold text-[#0277BD] hover:underline inline-flex items-center gap-0.5"
                                >
                                  <span>[Lihat Foto In]</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                              {log.checkOutPhotoUrl && (
                                <a
                                  href={log.checkOutPhotoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] font-semibold text-emerald-700 hover:underline inline-flex items-center gap-0.5"
                                >
                                  <span>[Lihat Foto Out]</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                              {log.leaveAttachmentUrl && (
                                <a
                                  href={log.leaveAttachmentUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] font-semibold text-amber-700 hover:underline inline-flex items-center gap-0.5"
                                >
                                  <span>[Bukti Izin]</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                              {!log.photoDataUrl &&
                                !log.checkOutPhotoUrl &&
                                !log.leaveAttachmentUrl && (
                                  <span className="text-slate-400">-</span>
                                )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-bold text-slate-900">
                    <td colSpan={3} className="py-2.5 px-2.5 border border-slate-300">
                      TOTAL REKAPITULASI ({logs.length} Baris · Total Telat:{' '}
                      {exportTotals.totalLateMinutes} menit)
                    </td>
                    <td className="py-2.5 px-2.5 border border-slate-300 text-right font-mono">
                      <span className="text-[#0277BD] block">
                        {exportTotals.totalRegularWorkingHours} Jam Kerja
                      </span>
                      <span className="text-emerald-700 text-[11px]">
                        Lembur: {exportTotals.totalOvertimeHours} Jam
                      </span>
                    </td>
                    <td
                      colSpan={2}
                      className="py-2.5 px-2.5 border border-slate-300 text-[11px] font-normal text-slate-600"
                    >
                      Weekday &gt;=20:00 · Weekend &gt;=17:00 · Approval Izin: Pak Rio / Ibu Hilda
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* 5. BLOK TANDA TANGAN RESMI SEJAJAR */}
            <div className="pt-8 mt-6 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-slate-700">
              <div className="text-center space-y-14">
                <p className="font-semibold text-slate-600">
                  Karyawan Bersangkutan,
                </p>
                <div>
                  <p className="font-bold text-slate-900 underline">
                    {employee.name}
                  </p>
                  <p className="text-[11px] text-slate-500">{employee.role}</p>
                </div>
              </div>

              <div className="text-center space-y-14">
                <p className="font-semibold text-slate-600">
                  Mengetahui Atasan Langsung,
                </p>
                <div>
                  <p className="font-bold text-slate-900 underline">
                    {employee.supervisor || 'Manajemen Operasional'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {LEGAL_COMPANY_ENTITY_NAME}
                  </p>
                </div>
              </div>
            </div>

            {/* 6. HALAMAN LAMPIRAN BUKTI FOTO TIMESTAMP ABSENSI & DOKUMEN IZIN */}
            {rowsWithAttachments.length > 0 && (
              <div
                style={{ pageBreakBefore: 'always' }}
                className="pt-8 mt-8 border-t-2 border-dashed border-slate-300 space-y-4"
              >
                <div className="pb-3 border-b border-[#0277BD] flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0277BD]">
                      {LEGAL_COMPANY_ENTITY_NAME} — LAMPIRAN BUKTI ABSENSI &amp; APPROVAL PAK RIO / IBU HILDA
                    </p>
                    <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <Camera className="w-4 h-4 text-[#0277BD]" />
                      <span>
                        LAMPIRAN BUKTI FOTO TIMESTAMP ABSENSI &amp; DOKUMEN IZIN
                      </span>
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-slate-600">
                    {employee.name} · {periodLabel}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {rowsWithAttachments.map((item) => {
                    const st = formatOfficialAttendanceStatus(item);
                    return (
                      <div
                        key={`att_card_${item.id}`}
                        className="rounded-xl border border-slate-300 bg-slate-50/70 p-3.5 space-y-2.5 break-inside-avoid"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2 text-xs">
                          <div>
                            <span className="font-mono font-bold text-slate-900">
                              {item.date}
                            </span>
                            <span className="mx-1.5 text-slate-400">·</span>
                            <span className="font-semibold text-slate-700">
                              {item.staffName}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-sky-100 text-[#0277BD] font-bold text-[10px]">
                            {st}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-[10px]">
                          {/* Slot 1: Check-In Selfie */}
                          <div className="space-y-1">
                            <p className="font-bold text-slate-600 truncate">
                              Check-In ({item.checkInTime})
                            </p>
                            {item.photoDataUrl ? (
                              <a
                                href={item.photoDataUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block h-28 rounded-lg overflow-hidden border border-slate-300 bg-white"
                              >
                                <img
                                  src={item.photoDataUrl}
                                  alt={`Check-In ${item.date}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </a>
                            ) : (
                              <div className="h-28 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                                Tidak ada
                              </div>
                            )}
                            <p className="text-[9px] text-slate-600 line-clamp-2 leading-tight">
                              {item.location_address || item.locationWatermark || '-'}
                            </p>
                            {buildGoogleMapsCoordinateUrl(
                              item.latitude,
                              item.longitude,
                              item.location_address
                            ) && (
                              <a
                                href={buildGoogleMapsCoordinateUrl(
                                  item.latitude,
                                  item.longitude,
                                  item.location_address
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[9px] font-mono font-bold text-[#0277BD] hover:underline inline-block"
                              >
                                [Peta GPS In]
                              </a>
                            )}
                          </div>

                          {/* Slot 2: Check-Out Selfie */}
                          <div className="space-y-1">
                            <p className="font-bold text-slate-600 truncate">
                              Check-Out ({item.checkOutTime || '-'})
                            </p>
                            {item.checkOutPhotoUrl ? (
                              <a
                                href={item.checkOutPhotoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block h-28 rounded-lg overflow-hidden border border-slate-300 bg-white"
                              >
                                <img
                                  src={item.checkOutPhotoUrl}
                                  alt={`Check-Out ${item.date}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </a>
                            ) : (
                              <div className="h-28 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                                Tidak ada
                              </div>
                            )}
                            <p className="text-[9px] text-slate-600 line-clamp-2 leading-tight">
                              {item.check_out_location_address ||
                                (typeof item.check_out_lat === 'number' &&
                                typeof item.check_out_lng === 'number'
                                  ? `${item.check_out_lat.toFixed(5)}, ${item.check_out_lng.toFixed(5)}`
                                  : '-')}
                            </p>
                            {buildGoogleMapsCoordinateUrl(
                              item.check_out_lat,
                              item.check_out_lng,
                              item.check_out_location_address
                            ) && (
                              <a
                                href={buildGoogleMapsCoordinateUrl(
                                  item.check_out_lat,
                                  item.check_out_lng,
                                  item.check_out_location_address
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[9px] font-mono font-bold text-emerald-700 hover:underline inline-block"
                              >
                                [Peta GPS Out]
                              </a>
                            )}
                          </div>

                          {/* Slot 3: Bukti Izin (WA / Surat Dokter) */}
                          <div className="space-y-1">
                            <p className="font-bold text-amber-700 truncate">
                              Bukti Izin / Surat
                            </p>
                            {item.leaveAttachmentUrl ? (
                              <a
                                href={item.leaveAttachmentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block h-28 rounded-lg overflow-hidden border border-amber-300 bg-white"
                              >
                                <img
                                  src={item.leaveAttachmentUrl}
                                  alt={`Bukti Izin ${item.date}`}
                                  className="w-full h-full object-cover"
                                />
                              </a>
                            ) : (
                              <div className="h-28 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                                -
                              </div>
                            )}
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-600 truncate">
                          {getAttendanceJobDescription(item)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
