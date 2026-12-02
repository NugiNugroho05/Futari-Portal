import React from 'react';
import {
  X,
  MapPin,
  Clock,
  Camera,
  ExternalLink,
  CheckCircle2,
  LogOut,
  Navigation,
  FileText,
} from 'lucide-react';
import {
  AttendanceRecord,
  buildGoogleMapsCoordinateUrl,
  calculateGpsDistanceMeters,
  calculateRegularWorkingHours,
  formatAttendanceJamInWithLate,
  formatJakartaTimeWithSecondsLabel,
  formatOfficialAttendanceStatus,
  getAttendanceJobDescription,
  getClockOutVerificationBadgeLabel,
  recalculateAttendanceRecordMetrics,
} from '../utils/futariLogic';

interface AttendanceAuditDetailModalProps {
  record: AttendanceRecord | null;
  onClose: () => void;
  isDark: boolean;
}

function formatDistanceLabel(meters: number | null): string | null {
  if (meters === null) return null;
  if (meters < 1000) {
    return `${meters} meter`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export const AttendanceAuditDetailModal: React.FC<
  AttendanceAuditDetailModalProps
> = ({ record, onClose, isDark }) => {
  if (!record) return null;

  const log = recalculateAttendanceRecordMetrics(record);
  const officialStatus = formatOfficialAttendanceStatus(log);
  const jamInWithLate = formatAttendanceJamInWithLate(log);
  const fullCheckInWib = formatJakartaTimeWithSecondsLabel(
    log.checkInIsoTimestamp,
    log.checkInTime
  );
  const fullClockOutWib = formatJakartaTimeWithSecondsLabel(
    log.clockOutIsoTimestamp,
    log.checkOutTime
  );

  const regHours =
    typeof log.regularHours === 'number' && log.regularHours > 0
      ? log.regularHours
      : calculateRegularWorkingHours(log.checkInTime, log.checkOutTime, log.date);

  const checkInAddress =
    (log.location_address || log.locationWatermark || '').trim() || '-';
  const checkOutAddress =
    (log.check_out_location_address || '').trim() ||
    (typeof log.check_out_lat === 'number' &&
    typeof log.check_out_lng === 'number'
      ? `Titik Koordinat GPS (${log.check_out_lat.toFixed(6)}, ${log.check_out_lng.toFixed(6)})`
      : log.checkOutTime
      ? 'Alamat tidak tercatat'
      : 'Belum melakukan Clock-Out');

  const checkInMapsUrl =
    buildGoogleMapsCoordinateUrl(
      log.latitude,
      log.longitude,
      checkInAddress
    ) || log.mapsUri || '';

  const checkOutMapsUrl = buildGoogleMapsCoordinateUrl(
    log.check_out_lat,
    log.check_out_lng,
    log.check_out_location_address
  );

  const distanceMeters = calculateGpsDistanceMeters(
    log.latitude,
    log.longitude,
    log.check_out_lat,
    log.check_out_lng
  );
  const distanceLabel = formatDistanceLabel(distanceMeters);
  const jobDesc = getAttendanceJobDescription(log);
  const clockOutBadge = getClockOutVerificationBadgeLabel(log);

  const modalShellCls = isDark
    ? 'bg-slate-900 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const subCardCls = isDark
    ? 'bg-slate-950/80 border-slate-800'
    : 'bg-slate-50 border-slate-200';

  const mutedTextCls = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Detail dan Audit Verifikasi Absensi"
      data-testid="attendance-audit-detail-modal"
      className="no-print fixed inset-0 z-[60] flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto"
    >
      <div
        className={`w-[calc(100vw-1.25rem)] sm:w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-2xl border shadow-2xl my-auto flex flex-col ${modalShellCls}`}
      >
        {/* Sticky Header */}
        <div
          className={`px-4 sm:px-6 py-4 border-b flex items-start justify-between gap-3 sticky top-0 z-10 ${
            isDark
              ? 'bg-slate-950/95 backdrop-blur-md border-slate-800'
              : 'bg-slate-50/95 backdrop-blur-md border-slate-200'
          }`}
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-[#00B4D8]/20 text-[#00B4D8] border border-[#00B4D8]/30">
                AUDIT VERIFIKASI CHECK-IN &amp; CLOCK-OUT
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {officialStatus}
              </span>
              {clockOutBadge && (
                <span
                  data-testid="audit-clockout-verification-badge"
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                    clockOutBadge === 'Auto Check-Out'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  {clockOutBadge}
                </span>
              )}
              {distanceLabel && (
                <span
                  data-testid="audit-gps-distance-badge"
                  className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 inline-flex items-center gap-1"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Selisih Jarak In↔Out: {distanceLabel}</span>
                </span>
              )}
            </div>
            <h3 className="text-sm sm:text-base font-bold font-display break-words">
              {log.staffName}{' '}
              <span className={`text-xs font-normal ${mutedTextCls}`}>
                ({log.role}
                {log.divisionLabel && log.divisionLabel !== '-'
                  ? ` · ${log.divisionLabel}`
                  : ''}
                )
              </span>
            </h3>
            <p className="text-xs font-mono text-[#00B4D8]">
              Tanggal: <strong>{log.date}</strong> · Jam Kerja Reguler:{' '}
              <strong>{regHours} Jam</strong> · Lembur:{' '}
              <strong className="text-emerald-400">
                {log.overtimeHours || 0} Jam
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Audit Absensi"
            data-testid="close-attendance-audit-modal-btn"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: Side-by-Side Comparison (Check-In vs Clock-Out) */}
        <div className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* LEFT PANEL: CHECK-IN VERIFICATION */}
            <div
              data-testid="audit-checkin-panel"
              className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 flex flex-col justify-between ${subCardCls}`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/50 pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-[#00B4D8]/15 text-[#00B4D8]">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#00B4D8]">
                        BUKTI MASUK (CHECK-IN)
                      </p>
                      <p className="text-xs font-bold font-mono">
                        {fullCheckInWib}
                        {log.lateMinutes > 0 && (
                          <span className="ml-1.5 text-rose-400 text-[11px]">
                            ({jamInWithLate})
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00B4D8]/15 text-[#00B4D8]">
                    {log.initialMode || log.mode}
                  </span>
                </div>

                {/* Check-In Selfie Photo */}
                <div className="w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center relative">
                  {log.photoDataUrl ? (
                    <img
                      src={log.photoDataUrl}
                      alt={`Foto Check-In ${log.staffName}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center p-4 space-y-1 text-slate-500">
                      <Camera className="w-7 h-7 mx-auto opacity-60" />
                      <p className="text-xs">Tidak ada foto Check-In</p>
                    </div>
                  )}
                </div>

                {/* Check-In Timestamp, GPS & Address */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#00B4D8] shrink-0 mt-0.5" />
                    <div>
                      <p className={`text-[10px] uppercase font-mono ${mutedTextCls}`}>
                        Timestamp Check-In
                      </p>
                      <p className="font-mono font-semibold">
                        {log.date} • {fullCheckInWib}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#00B4D8] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className={`text-[10px] uppercase font-mono ${mutedTextCls}`}>
                        Koordinat GPS &amp; Alamat Masuk
                      </p>
                      <p className="font-mono text-[11px] text-[#00B4D8]">
                        {typeof log.latitude === 'number' &&
                        typeof log.longitude === 'number'
                          ? `${log.latitude.toFixed(6)}, ${log.longitude.toFixed(6)}`
                          : 'Koordinat GPS tidak tercatat'}
                      </p>
                      <p className="text-[11px] leading-snug break-words mt-0.5">
                        {checkInAddress}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Links for Check-In */}
              <div className="pt-2 border-t border-slate-800/50 flex flex-wrap items-center gap-2">
                {checkInMapsUrl && (
                  <a
                    href={checkInMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="audit-checkin-maps-link"
                    className="flex-1 min-w-[140px] px-3 py-2 rounded-xl text-[11px] font-semibold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/35 hover:bg-[#00B4D8]/25 inline-flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>Buka Peta Check-In</span>
                  </a>
                )}
                {log.photoDataUrl && (
                  <a
                    href={log.photoDataUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl text-[11px] font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 inline-flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span>Foto Penuh</span>
                  </a>
                )}
              </div>
            </div>

            {/* RIGHT PANEL: CLOCK-OUT VERIFICATION */}
            <div
              data-testid="audit-checkout-panel"
              className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 flex flex-col justify-between ${subCardCls}`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/50 pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400">
                      <LogOut className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                        BUKTI PULANG (CLOCK-OUT)
                      </p>
                      <p className="text-xs font-bold font-mono">
                        {log.checkOutTime
                          ? fullClockOutWib
                          : 'Masih Aktif (Belum Clock-Out)'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      clockOutBadge === 'Auto Check-Out'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : clockOutBadge === 'Clock-Out Terverifikasi'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : log.checkOutTime
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {clockOutBadge || (log.checkOutTime ? log.mode : 'ACTIVE')}
                  </span>
                </div>

                {/* Clock-Out Selfie Photo with Embedded Watermark */}
                <div className="w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center relative">
                  {log.checkOutPhotoUrl ? (
                    <img
                      src={log.checkOutPhotoUrl}
                      alt={`Foto Clock-Out ${log.staffName}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center p-4 space-y-1 text-slate-500">
                      <Camera className="w-7 h-7 mx-auto opacity-60" />
                      <p className="text-xs">
                        {log.checkOutTime
                          ? 'Tidak ada foto Clock-Out'
                          : 'Karyawan belum melakukan Clock-Out'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Clock-Out Timestamp, GPS & Reverse-Geocoded Address */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className={`text-[10px] uppercase font-mono ${mutedTextCls}`}>
                        Timestamp Clock-Out
                      </p>
                      <p className="font-mono font-semibold">
                        {log.checkOutTime
                          ? `${log.date} • ${fullClockOutWib}`
                          : '-'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className={`text-[10px] uppercase font-mono ${mutedTextCls}`}>
                        Koordinat GPS &amp; Alamat Pulang
                      </p>
                      <p className="font-mono text-[11px] text-emerald-400">
                        {typeof log.check_out_lat === 'number' &&
                        typeof log.check_out_lng === 'number'
                          ? `${log.check_out_lat.toFixed(6)}, ${log.check_out_lng.toFixed(6)}`
                          : 'Koordinat GPS pulang belum tercatat'}
                      </p>
                      <p className="text-[11px] leading-snug break-words mt-0.5">
                        {checkOutAddress}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Links for Clock-Out */}
              <div className="pt-2 border-t border-slate-800/50 flex flex-wrap items-center gap-2">
                {checkOutMapsUrl && (
                  <a
                    href={checkOutMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="audit-checkout-maps-link"
                    className="flex-1 min-w-[140px] px-3 py-2 rounded-xl text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 inline-flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>Buka Peta Clock-Out</span>
                  </a>
                )}
                {log.checkOutPhotoUrl && (
                  <a
                    href={log.checkOutPhotoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl text-[11px] font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 inline-flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span>Foto Penuh</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Job Description / Leave Attachment Footer */}
          <div className={`rounded-xl border p-3.5 space-y-2 text-xs ${subCardCls}`}>
            <div className="flex items-start gap-2">
              <FileText className="w-4 h-4 text-[#00B4D8] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className={`text-[10px] font-mono uppercase ${mutedTextCls}`}>
                  Deskripsi Pekerjaan / Catatan Kehadiran
                </p>
                <p className="font-medium break-words mt-0.5">{jobDesc}</p>
              </div>
              {log.leaveAttachmentUrl && (
                <a
                  href={log.leaveAttachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 inline-flex items-center gap-1.5 shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Lihat Bukti Izin</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
