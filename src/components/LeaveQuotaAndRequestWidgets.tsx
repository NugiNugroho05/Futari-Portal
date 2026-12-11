import React, { useState, useMemo, useRef } from 'react';
import {
  Calendar,
  FileCheck2,
  Stethoscope,
  AlertCircle,
  Clock,
  PlusCircle,
  UploadCloud,
  CheckCircle2,
  XCircle,
  X,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Eye,
  Trash2,
  ChevronDown,
} from 'lucide-react';
import {
  StaffMemberRecord,
  LeaveRecordItem,
  LeaveRequestTypeCode,
  LeaveRequestApprovalStatus,
  calculateEmployeeLeaveQuota,
  calculateLeaveUsageForPayrollPeriod,
  getActivePayrollCycle,
  validateLeaveRequestSubmission,
  countInclusiveLeaveDays,
  doesLeaveBelongToEmployee,
  formatLeaveBadgeTitle,
  canApproveLeave,
  getLeaveApproverRole,
  canUserApproveLeaveAsSupervisor,
  isLeaveReadyForFinalExecApproval,
  getLeaveStageBadgeInfo,
  canDeleteLeaveRequest,
  isHrdReadOnlyViewer,
  canVerifySickDoctorNote,
  formatIndonesianDateWithDay,
  toJakartaDateKey,
} from '../utils/futariLogic';
import { uploadPortalAttachment } from '../utils/portalStorage';
import { compressReceiptImageFile } from '../utils/receiptOcrScanner';

const LEAVE_DRAFT_STORAGE_KEY = 'futari_leave_draft_v1';

export interface LeaveSubmissionPayload {
  requestType: LeaveRequestTypeCode;
  workedDate?: string | null;
  startDate: string;
  endDate: string;
  estimatedArrivalTime?: string | null;
  hasDoctorNote?: boolean;
  reason: string;
  attachmentUrl?: string | null;
}

interface LeaveQuotaSummaryWidgetProps {
  employee: StaffMemberRecord;
  leaves: LeaveRecordItem[];
  onOpenRequestModal: (presetType?: LeaveRequestTypeCode) => void;
  isDark: boolean;
  compact?: boolean;
  periodRange?: { startDate: string; endDate: string };
}

export const LeaveQuotaSummaryWidget: React.FC<LeaveQuotaSummaryWidgetProps> = ({
  employee,
  leaves,
  onOpenRequestModal,
  isDark,
  periodRange,
}) => {
  const currentYear = new Date().getFullYear();
  const quota = useMemo(
    () => calculateEmployeeLeaveQuota(leaves, employee, currentYear),
    [leaves, employee, currentYear]
  );

  const activeCycle = useMemo(
    () =>
      periodRange && periodRange.startDate && periodRange.endDate
        ? periodRange
        : getActivePayrollCycle(new Date()),
    [periodRange]
  );

  const periodUsage = useMemo(
    () => calculateLeaveUsageForPayrollPeriod(leaves, employee, activeCycle),
    [leaves, employee, activeCycle]
  );

  const resetShortBadge = `Reset 1 Jan ${quota.year + 1}`;

  const surfaceCard = isDark
    ? 'bg-slate-900/65 backdrop-blur-md border border-slate-700/50 text-slate-100 shadow-lg'
    : 'bg-white/80 backdrop-blur-md border border-slate-200/80 text-slate-900 shadow-md';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div
      data-testid="leave-quota-summary-widget"
      className={`p-3.5 md:p-5 rounded-2xl ${surfaceCard}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs md:text-sm font-bold font-display flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#00B4D8] shrink-0" />
            <span>Ringkasan Cuti &amp; Izin</span>
          </span>
          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30 whitespace-nowrap">
            {resetShortBadge}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="open-leave-request-modal-btn"
            onClick={() => onOpenRequestModal('ANNUAL_LEAVE')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 shadow-sm inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Ajukan Izin / Cuti / Sakit / Tukar Off</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 items-stretch">
        {/* 1. Sisa Cuti Tahunan */}
        <div
          data-testid="quota-card-annual-leave"
          className={`h-full p-3 sm:p-4 md:p-5 rounded-3xl border flex flex-col justify-between min-w-0 liquid-card-hover ${
            isDark
              ? 'bg-slate-950/75 border-slate-800'
              : 'bg-sky-50/70 border-sky-200/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold truncate ${mutedText}`}>
              Sisa Cuti Tahunan
            </span>
            {quota.annualPendingDays > 0 ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-400 shrink-0">
                {quota.annualPendingDays} hr
              </span>
            ) : (
              <Calendar className="w-4 h-4 text-[#00B4D8] shrink-0" />
            )}
          </div>
          <p className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums text-[#00B4D8] mt-2 sm:mt-3 leading-tight">
            {quota.annualRemainingDays} / {quota.annualQuotaTotal}{' '}
            <span className="text-xs font-sans font-semibold opacity-80">Hari</span>
          </p>
        </div>

        {/* 2. Izin Sakit */}
        <div
          data-testid="quota-card-sick-leave"
          className={`h-full p-3 sm:p-4 md:p-5 rounded-3xl border flex flex-col justify-between min-w-0 liquid-card-hover ${
            isDark
              ? 'bg-slate-950/75 border-slate-800'
              : 'bg-emerald-50/70 border-emerald-200/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold truncate ${mutedText}`}>
              Izin Sakit
            </span>
            <Stethoscope className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <p className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums text-emerald-400 mt-2 sm:mt-3 leading-tight">
            {quota.sickWithoutLetterRemainingDays} / {quota.sickWithoutLetterTotal}{' '}
            <span className="text-xs font-sans font-semibold opacity-80">Hari</span>
          </p>
        </div>

        {/* 3. Izin Urgent / Khusus */}
        <button
          type="button"
          data-testid="quota-card-urgent-leave"
          onClick={() => onOpenRequestModal('URGENT_LEAVE')}
          className={`h-full p-3 sm:p-4 md:p-5 rounded-3xl border text-left flex flex-col justify-between min-w-0 liquid-card-hover cursor-pointer ${
            isDark
              ? 'bg-slate-950/75 border-slate-800 hover:border-purple-500/50'
              : 'bg-purple-50/60 border-purple-200/80 hover:border-purple-400'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className={`text-xs font-semibold truncate ${mutedText}`}>
              Izin Urgent / Khusus
            </span>
            <AlertCircle className="w-4 h-4 text-purple-400 shrink-0" />
          </div>
          <p className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums text-purple-400 mt-2 sm:mt-3 leading-tight">
            {periodUsage.urgentDays}{' '}
            <span className="text-xs font-sans font-semibold opacity-80">Hari</span>
          </p>
        </button>

        {/* 4. Izin Datang Telat */}
        <button
          type="button"
          data-testid="quota-card-late-excuse"
          onClick={() => onOpenRequestModal('LATE')}
          className={`h-full p-3 sm:p-4 md:p-5 rounded-3xl border text-left flex flex-col justify-between min-w-0 liquid-card-hover cursor-pointer ${
            isDark
              ? 'bg-slate-950/75 border-slate-800 hover:border-amber-500/50'
              : 'bg-amber-50/60 border-amber-200/80 hover:border-amber-400'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className={`text-xs font-semibold truncate ${mutedText}`}>
              Izin Datang Telat
            </span>
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
          </div>
          <p className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums text-amber-400 mt-2 sm:mt-3 leading-tight">
            {periodUsage.lateCount}{' '}
            <span className="text-xs font-sans font-semibold opacity-80">Kali</span>
          </p>
        </button>

        {/* 5. Tukar Off / Event */}
        <button
          type="button"
          data-testid="quota-card-swap-off"
          onClick={() => onOpenRequestModal('SWAP_OFF')}
          className={`col-span-2 sm:col-span-1 h-full p-3 sm:p-4 md:p-5 rounded-3xl border text-left flex flex-col justify-between min-w-0 liquid-card-hover cursor-pointer ${
            isDark
              ? 'bg-slate-950/75 border-slate-800 hover:border-teal-500/50'
              : 'bg-teal-50/60 border-teal-200/80 hover:border-teal-400'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className={`text-xs font-semibold truncate ${mutedText}`}>
              Tukar Off (Event)
            </span>
            <RefreshCw className="w-4 h-4 text-teal-400 shrink-0" />
          </div>
          <p className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums text-teal-400 mt-2 sm:mt-3 leading-tight">
            {periodUsage.swapOffDays}{' '}
            <span className="text-xs font-sans font-semibold opacity-80">Hari</span>
          </p>
        </button>
      </div>
    </div>
  );
};

interface LeaveRequestModalProps {
  isOpen: boolean;
  initialType?: LeaveRequestTypeCode;
  onClose: () => void;
  currentUser: StaffMemberRecord;
  leaves: LeaveRecordItem[];
  onSubmitRequest: (payload: LeaveSubmissionPayload) => Promise<void>;
  onUploadSickDoctorNote?: (leaveId: string, file: File) => Promise<void>;
  isDark: boolean;
}

export const LeaveRequestModal: React.FC<LeaveRequestModalProps> = ({
  isOpen,
  initialType = 'ANNUAL_LEAVE',
  onClose,
  currentUser,
  leaves,
  onSubmitRequest,
  onUploadSickDoctorNote,
  isDark,
}) => {
  const [uploadingSickDocId, setUploadingSickDocId] = useState<string | null>(
    null
  );
  const todayStr = useMemo(() => toJakartaDateKey(new Date()), []);
  const [requestType, setRequestType] =
    useState<LeaveRequestTypeCode>(initialType);
  const [workedDate, setWorkedDate] = useState<string>(todayStr);
  const [startDate, setStartDate] = useState<string>(todayStr);
  const [endDate, setEndDate] = useState<string>(todayStr);
  const [hasDoctorNote, setHasDoctorNote] = useState<boolean>(false);
  const [estimatedArrivalTime, setEstimatedArrivalTime] =
    useState<string>('11:00');
  const [reason, setReason] = useState<string>('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreviewUrl, setAttachmentPreviewUrl] = useState<string>('');
  const [isCompressingAttachment, setIsCompressingAttachment] =
    useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasRestoredDraftRef = useRef<boolean>(false);

  React.useEffect(() => {
    if (!isOpen) {
      hasRestoredDraftRef.current = false;
      return;
    }
    if (!hasRestoredDraftRef.current) {
      hasRestoredDraftRef.current = true;
      try {
        const rawDraft = window.sessionStorage.getItem(LEAVE_DRAFT_STORAGE_KEY);
        if (rawDraft) {
          const draft = JSON.parse(rawDraft);
          if (draft.requestType) setRequestType(draft.requestType);
          else if (initialType) setRequestType(initialType);
          if (draft.workedDate) setWorkedDate(draft.workedDate);
          if (draft.startDate) setStartDate(draft.startDate);
          if (draft.endDate) setEndDate(draft.endDate);
          if (typeof draft.hasDoctorNote === 'boolean') {
            setHasDoctorNote(draft.hasDoctorNote);
          }
          if (draft.estimatedArrivalTime) {
            setEstimatedArrivalTime(draft.estimatedArrivalTime);
          }
          if (typeof draft.reason === 'string') setReason(draft.reason);
          setErrorMsg('');
          setSuccessMsg('');
          return;
        }
      } catch {
        // Ignore malformed draft
      }
    }
    if (initialType) {
      setRequestType(initialType);
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen, initialType]);

  React.useEffect(() => {
    if (!isOpen) return;
    try {
      window.sessionStorage.setItem(
        LEAVE_DRAFT_STORAGE_KEY,
        JSON.stringify({
          requestType,
          workedDate,
          startDate,
          endDate,
          hasDoctorNote,
          estimatedArrivalTime,
          reason,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    isOpen,
    requestType,
    workedDate,
    startDate,
    endDate,
    hasDoctorNote,
    estimatedArrivalTime,
    reason,
  ]);

  const currentYear = Number((startDate || todayStr).slice(0, 4)) || new Date().getFullYear();
  const quota = useMemo(
    () => calculateEmployeeLeaveQuota(leaves, currentUser, currentYear),
    [leaves, currentUser, currentYear]
  );

  const myRequests = useMemo(
    () =>
      leaves
        .filter((lv) => doesLeaveBelongToEmployee(lv, currentUser))
        .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || '')),
    [leaves, currentUser]
  );

  if (!isOpen) return null;

  const requestedDays =
    requestType === 'LATE' ? 1 : countInclusiveLeaveDays(startDate, endDate);

  const isAttachmentRequired =
    requestType === 'LATE' ||
    requestType === 'URGENT_LEAVE' ||
    requestType === 'SWAP_OFF' ||
    (requestType === 'SICK' && hasDoctorNote);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const rawFile = e.target.files?.[0] || null;
    e.target.value = '';
    setErrorMsg('');
    if (!rawFile) return;

    if (rawFile.type.startsWith('image/')) {
      setIsCompressingAttachment(true);
      try {
        const compressed = await compressReceiptImageFile(rawFile, 1600, 0.82);
        setAttachmentFile(compressed);
        setAttachmentPreviewUrl(URL.createObjectURL(compressed));
      } catch {
        setAttachmentFile(rawFile);
        setAttachmentPreviewUrl(URL.createObjectURL(rawFile));
      } finally {
        setIsCompressingAttachment(false);
      }
    } else {
      setAttachmentFile(rawFile);
      setAttachmentPreviewUrl('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const effectiveEndDate = requestType === 'LATE' ? startDate : endDate;
    const validation = validateLeaveRequestSubmission({
      employee: currentUser,
      existingLeaves: leaves,
      requestType,
      workedDate: requestType === 'SWAP_OFF' ? workedDate : null,
      startDate,
      endDate: effectiveEndDate,
      reason,
      hasDoctorNote: requestType === 'SICK' ? hasDoctorNote : undefined,
      estimatedArrivalTime:
        requestType === 'LATE' ? estimatedArrivalTime : undefined,
      hasAttachment: Boolean(attachmentFile),
    });

    if (!validation.valid) {
      setErrorMsg(validation.error || 'Data pengajuan belum valid.');
      return;
    }

    setIsSubmitting(true);
    try {
      let uploadedUrl: string | null = null;
      if (attachmentFile) {
        uploadedUrl = await uploadPortalAttachment(
          attachmentFile,
          'leave-attachments',
          `${currentUser.name}_${requestType}`
        );
      }

      await onSubmitRequest({
        requestType,
        workedDate: requestType === 'SWAP_OFF' ? workedDate : null,
        startDate,
        endDate: effectiveEndDate,
        estimatedArrivalTime:
          requestType === 'LATE' ? estimatedArrivalTime : null,
        hasDoctorNote: requestType === 'SICK' ? hasDoctorNote : undefined,
        reason: reason.trim(),
        attachmentUrl: uploadedUrl,
      });

      setReason('');
      setAttachmentFile(null);
      setAttachmentPreviewUrl('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      try {
        window.sessionStorage.removeItem(LEAVE_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }
      setSuccessMsg(
        requestType === 'LATE'
          ? 'Pengajuan Izin Datang Telat tersimpan (PENDING · Menunggu Approval Pak Rio / Ibu Hilda). Tetap lakukan Photo Check-In saat tiba di kantor — sistem otomatis mencatat status "Izin Telat" (bukan Telat).'
          : requestType === 'SWAP_OFF'
          ? 'Pengajuan Tukar Off (Event) berhasil dikirim (status: PENDING · Approval Pak Rio / Ibu Hilda). Tidak memotong cuti tahunan & otomatis tampil di Calendar kantor saat APPROVED.'
          : 'Pengajuan berhasil dikirim untuk Approval Pak Rio / Ibu Hilda (status: PENDING). Perlindungan rekap absensi langsung aktif.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengirim pengajuan izin/cuti.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const surfaceBg = isDark
    ? 'bg-slate-900 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-white'
    : 'bg-white border-slate-300 text-slate-900';
  const responsiveInputBase =
    'w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2 rounded-lg text-xs border focus:outline-none focus:ring-2 focus:ring-[#00B4D8]';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="leave-request-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
    >
      <div
        className={`w-[calc(100vw-2rem)] sm:w-full max-w-lg max-h-[88dvh] flex flex-col overflow-hidden rounded-2xl border shadow-2xl ${surfaceBg}`}
      >
        {/* Sticky Header */}
        <div
          className={`shrink-0 px-4 sm:px-6 py-3.5 border-b flex items-start justify-between gap-2.5 ${
            isDark
              ? 'bg-slate-900/95 border-slate-800'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div className="min-w-0 flex-1">
            <h2 className="text-sm sm:text-base font-bold font-display flex items-center gap-2 min-w-0">
              <FileCheck2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#00B4D8] shrink-0" />
              <span className="truncate">Ajukan Izin / Cuti / Tukar Off</span>
            </h2>
            <p className={`text-[11px] sm:text-xs mt-1 leading-snug break-words ${mutedText}`}>
              Sisa Cuti:{' '}
              <strong className="text-[#00B4D8] font-mono">
                {quota.annualRemainingDays}/{quota.annualQuotaTotal} Hari
              </strong>{' '}
              · Sakit:{' '}
              <strong className="text-emerald-400 font-mono">
                {quota.sickWithoutLetterRemainingDays}/{quota.sickWithoutLetterTotal} Hari
              </strong>{' '}
              · <span className="text-amber-400 font-semibold">Approval Pak Rio / Ibu Hilda</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 space-y-3.5">
          <form
            id="leave-request-form"
            onSubmit={handleSubmit}
            className="space-y-3.5 min-w-0"
          >
            {/* 1. Request Type Selector */}
            <div className="min-w-0">
              <label className="block text-xs font-semibold mb-1.5">
                Tipe Pengajuan
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 min-w-0">
                {(
                  [
                    {
                      code: 'ANNUAL_LEAVE',
                      title: 'Cuti Tahunan',
                      sub: `${quota.annualRemainingDays}/12 Hari`,
                    },
                    {
                      code: 'SICK',
                      title: 'Izin Sakit',
                      sub: 'Non-Potong Cuti',
                    },
                    {
                      code: 'URGENT_LEAVE',
                      title: 'Izin Urgent',
                      sub: 'Potong Cuti Tahunan',
                    },
                    {
                      code: 'LATE',
                      title: 'Izin Telat',
                      sub: 'Bukti WA + Jam',
                    },
                    {
                      code: 'SWAP_OFF',
                      title: 'Tukar Off',
                      sub: 'Ganti Libur Event',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    data-testid={`leave-type-pill-${opt.code}`}
                    onClick={() => {
                      setRequestType(opt.code);
                      setErrorMsg('');
                    }}
                    className={`min-w-0 overflow-hidden p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      requestType === opt.code
                        ? 'bg-[#0277BD] text-white border-[#00B4D8] shadow-sm'
                        : isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold leading-tight truncate">
                      {opt.title}
                    </p>
                    <p
                      className={`text-[10px] font-mono mt-0.5 truncate ${
                        requestType === opt.code ? 'text-sky-100' : mutedText
                      }`}
                    >
                      {opt.sub}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Sick Leave Mode Radio/Checkbox */}
            {requestType === 'SICK' && (
              <div
                data-testid="sick-leave-doctor-note-selector"
                className={`p-3 rounded-xl border space-y-2 overflow-hidden min-w-0 ${
                  isDark
                    ? 'bg-slate-950/80 border-emerald-500/30'
                    : 'bg-emerald-50/70 border-emerald-200'
                }`}
              >
                <p className="text-xs font-bold text-emerald-400">
                  Opsi Izin Sakit (Non-potong cuti tahunan):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
                  <label
                    className={`min-w-0 p-2.5 rounded-lg border text-xs flex items-start gap-2 cursor-pointer ${
                      !hasDoctorNote
                        ? 'border-emerald-400 bg-emerald-500/15 font-semibold'
                        : isDark
                        ? 'border-slate-800 bg-slate-900/60'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="sickDoctorMode"
                      checked={!hasDoctorNote}
                      onChange={() => setHasDoctorNote(false)}
                      className="mt-0.5 shrink-0"
                    />
                    <span className="min-w-0 break-words">
                      Tanpa surat dokter (
                      <strong>{quota.sickWithoutLetterRemainingDays}/3 hari</strong>)
                    </span>
                  </label>

                  <label
                    className={`min-w-0 p-2.5 rounded-lg border text-xs flex items-start gap-2 cursor-pointer ${
                      hasDoctorNote
                        ? 'border-emerald-400 bg-emerald-500/15 font-semibold'
                        : isDark
                        ? 'border-slate-800 bg-slate-900/60'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="sickDoctorMode"
                      checked={hasDoctorNote}
                      onChange={() => setHasDoctorNote(true)}
                      className="mt-0.5 shrink-0"
                    />
                    <span className="min-w-0 break-words">
                      Dengan Surat Dokter (<strong>Unlimited</strong>)
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* 3. Late Arrival Notice + Estimated Arrival Time */}
            {requestType === 'LATE' && (
              <div
                className={`p-3 rounded-xl border space-y-2.5 overflow-hidden min-w-0 ${
                  isDark
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <p className="text-xs text-amber-400 font-medium leading-relaxed">
                  Tetap wajib Photo Check-In saat tiba di kantor. Selama PENDING/APPROVED, tercatat sebagai Izin Telat (0 menit telat).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
                  <div className="min-w-0 overflow-hidden">
                    <label className="block text-xs font-medium mb-1">
                      Tanggal Mulai
                    </label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setEndDate(e.target.value);
                      }}
                      className={`${responsiveInputBase} font-mono ${inputCls}`}
                    />
                    {startDate && (
                      <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                        {formatIndonesianDateWithDay(startDate, 'full')}
                      </p>
                    )}
                  </div>
                  <div className="min-w-0 overflow-hidden">
                    <label className="block text-xs font-medium mb-1">
                      Estimasi Jam Tiba (WIB) *
                    </label>
                    <input
                      type="time"
                      required
                      data-testid="late-estimated-arrival-input"
                      value={estimatedArrivalTime}
                      onChange={(e) => setEstimatedArrivalTime(e.target.value)}
                      className={`${responsiveInputBase} font-mono ${inputCls}`}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3B. Tukar Off (Event) Worked Date Input */}
            {requestType === 'SWAP_OFF' && (
              <div
                data-testid="swap-off-worked-date-section"
                className={`p-3 rounded-xl border space-y-2.5 overflow-hidden min-w-0 ${
                  isDark
                    ? 'bg-teal-500/10 border-teal-500/30'
                    : 'bg-teal-50 border-teal-200'
                }`}
              >
                <p className="text-xs text-teal-400 font-medium leading-relaxed">
                  Pengganti libur karena bertugas event di hari libur/weekend. Tidak memotong cuti tahunan &amp; otomatis masuk Calendar saat APPROVED.
                </p>
                <div className="min-w-0 overflow-hidden">
                  <label className="block text-xs font-semibold mb-1">
                    Tanggal Masuk Event *
                  </label>
                  <input
                    type="date"
                    required
                    data-testid="swap-off-worked-date-input"
                    value={workedDate}
                    onChange={(e) => setWorkedDate(e.target.value)}
                    className={`${responsiveInputBase} font-mono ${inputCls}`}
                  />
                  {workedDate && (
                    <p className="text-[10px] font-medium text-teal-400 mt-1">
                      {formatIndonesianDateWithDay(workedDate, 'full')}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* 4. Date Range for Multi-day Leave/Sick/Urgent/Swap Off */}
            {requestType !== 'LATE' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
                <div className="min-w-0 overflow-hidden">
                  <label className="block text-xs font-medium mb-1 truncate">
                    {requestType === 'SWAP_OFF'
                      ? 'Tanggal Libur Pengganti *'
                      : 'Tanggal Mulai'}
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (endDate < e.target.value) setEndDate(e.target.value);
                    }}
                    className={`${responsiveInputBase} font-mono ${inputCls}`}
                  />
                  {startDate && (
                    <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                      {formatIndonesianDateWithDay(startDate, 'full')}
                    </p>
                  )}
                </div>
                <div className="min-w-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-xs font-medium truncate">
                      Tanggal Selesai
                    </label>
                    <span className="text-[10px] font-mono text-[#00B4D8] shrink-0">
                      {requestedDays} Hari
                    </span>
                  </div>
                  <input
                    type="date"
                    required
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={`${responsiveInputBase} font-mono ${inputCls}`}
                  />
                  {endDate && (
                    <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                      {formatIndonesianDateWithDay(endDate, 'full')}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* 5. Reason */}
            <div className="min-w-0 overflow-hidden">
              <label className="block text-xs font-medium mb-1">
                Alasan &amp; Handover Tugas *
              </label>
              <textarea
                rows={2}
                required
                data-testid="leave-reason-textarea"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tulis alasan & backup tugas..."
                className={`${responsiveInputBase} ${inputCls}`}
              />
            </div>

            {/* 6. Attachment Upload (`portal-attachments/leave-attachments/`) */}
            <div className="min-w-0 overflow-hidden relative">
              <label className="block text-xs font-medium mb-1">
                {requestType === 'LATE'
                  ? 'Bukti Izin WA (Wajib) *'
                  : isAttachmentRequired
                  ? 'Lampiran Bukti (Wajib) *'
                  : 'Lampiran Bukti (Opsional)'}
              </label>
              <p className={`text-[11px] mb-1.5 ${mutedText}`}>
                {requestType === 'SICK' && hasDoctorNote
                  ? 'Upload foto/PDF Surat Keterangan Dokter yang jelas.'
                  : 'Upload foto/screenshot bukti persetujuan chat WhatsApp'}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                onChange={(ev) => void handleFileSelect(ev)}
                className="sr-only opacity-0 absolute w-px h-px pointer-events-none"
              />
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <button
                  type="button"
                  disabled={isCompressingAttachment || isSubmitting}
                  data-testid="leave-upload-attachment-btn"
                  onClick={(ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 ${
                    isDark
                      ? 'bg-slate-950 border-slate-700 text-[#00B4D8] hover:border-[#00B4D8]'
                      : 'bg-slate-50 border-slate-300 text-[#0277BD] hover:border-[#0277BD]'
                  }`}
                >
                  <UploadCloud className="w-4 h-4 shrink-0" />
                  <span>
                    {isCompressingAttachment
                      ? 'Mengompres foto...'
                      : attachmentFile
                      ? 'Ganti Lampiran'
                      : 'Pilih Foto / Dokumen'}
                  </span>
                </button>
                {attachmentFile && (
                  <span className="text-xs font-mono text-emerald-400 truncate max-w-full">
                    {attachmentFile.name}
                  </span>
                )}
                {isAttachmentRequired && !attachmentFile && (
                  <span className="text-[11px] text-amber-400">
                    * Wajib dilampirkan
                  </span>
                )}
              </div>
              {attachmentPreviewUrl && (
                <div className="mt-2">
                  <img
                    src={attachmentPreviewUrl}
                    alt="Preview Lampiran"
                    className="max-h-32 max-w-full rounded-lg border border-slate-700 object-contain"
                  />
                </div>
              )}
            </div>

            {errorMsg && (
              <div
                data-testid="leave-modal-error"
                className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="min-w-0 break-words">{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                data-testid="leave-modal-success"
                className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span className="min-w-0 break-words">{successMsg}</span>
              </div>
            )}
          </form>

          {/* Employee Personal Submission History */}
          {myRequests.length > 0 && (
            <div className="pt-3 border-t border-slate-700/40 space-y-2 min-w-0">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#00B4D8]">
                Riwayat Pengajuan Saya ({myRequests.length})
              </h3>
              <div className="space-y-2 max-h-44 overflow-y-auto overflow-x-hidden pr-1">
                {myRequests.map((req) => {
                  const st: LeaveRequestApprovalStatus =
                    req.approvalStatus ||
                    (req.status === 'Rejected'
                      ? 'REJECTED'
                      : req.status === 'Pending'
                      ? 'PENDING'
                      : 'APPROVED');
                  return (
                    <div
                      key={req.id}
                      className={`p-2.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 overflow-hidden min-w-0 ${
                        isDark
                          ? 'bg-slate-950/70 border-slate-800'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold">
                            {formatLeaveBadgeTitle(
                              req.requestType || 'ANNUAL_LEAVE',
                              req.hasDoctorNote
                            )}
                          </span>
                          <span className="font-mono text-[11px] text-[#00B4D8] break-all">
                            {req.requestType === 'SWAP_OFF' && req.workedDate
                              ? `Event: ${formatIndonesianDateWithDay(req.workedDate, 'short')} → Libur: `
                              : ''}
                            {formatIndonesianDateWithDay(req.startDate, 'short')}
                            {req.endDate && req.endDate !== req.startDate
                              ? ` s/d ${formatIndonesianDateWithDay(req.endDate, 'short')}`
                              : ''}
                            {req.estimatedArrivalTime
                              ? ` · Est. ${req.estimatedArrivalTime} WIB`
                              : ''}
                          </span>
                        </div>
                        <p className={`text-[11px] break-words ${mutedText}`}>
                          {req.reason}
                        </p>
                        <p className="text-[10px] font-mono text-sky-400">
                          {(() => {
                            const stage = getLeaveStageBadgeInfo(req);
                            if (stage.tone === 'pending_sup') {
                              return 'Tahap 1: Menunggu Persetujuan Supervisor';
                            }
                            if (stage.tone === 'pending_exec') {
                              return req.supervisorApprovedBy
                                ? `Disetujui Supervisor (${req.supervisorApprovedBy}) → Menunggu Approval Pak Rio / Ibu Hilda`
                                : 'Menunggu Approval Pak Rio / Ibu Hilda';
                            }
                            return `Approval Pak Rio / Ibu Hilda${
                              req.reviewedBy || req.approvedByExec
                                ? ` (${req.reviewedBy || req.approvedByExec})`
                                : ''
                            }`;
                          })()}
                        </p>
                        {req.reviewNote && (
                          <p className="text-[11px] text-amber-400 break-words">
                            Catatan ({req.reviewedBy || 'Pak Rio / Ibu Hilda'}):{' '}
                            {req.reviewNote}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {(req.requestType === 'SICK' ||
                          req.leaveType === 'Izin Sakit') && (
                          <>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                req.isDoctorNoteVerified
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : req.attachmentUrl
                                  ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              }`}
                            >
                              {req.isDoctorNoteVerified
                                ? 'Surat Dokter Terverifikasi'
                                : req.attachmentUrl
                                ? 'Menunggu Verifikasi Dokter'
                                : 'Tanpa Surat Dokter'}
                            </span>
                            {!req.isDoctorNoteVerified && onUploadSickDoctorNote && (
                              <label className="px-2 py-1 rounded text-[10px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1 cursor-pointer">
                                <UploadCloud className="w-3 h-3" />
                                <span>
                                  {uploadingSickDocId === req.id
                                    ? 'Mengunggah...'
                                    : req.attachmentUrl
                                    ? 'Ganti Surat Dokter'
                                    : 'Upload Surat Dokter'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*,.pdf"
                                  disabled={uploadingSickDocId === req.id}
                                  onChange={(ev) => {
                                    ev.preventDefault();
                                    ev.stopPropagation();
                                    const f = ev.target.files?.[0];
                                    ev.target.value = '';
                                    if (!f) return;
                                    setUploadingSickDocId(req.id);
                                    void onUploadSickDoctorNote(req.id, f).finally(() =>
                                      setUploadingSickDocId(null)
                                    );
                                  }}
                                  className="sr-only opacity-0 absolute w-px h-px pointer-events-none"
                                />
                              </label>
                            )}
                          </>
                        )}
                        {req.attachmentUrl && (
                          <a
                            href={req.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded text-[10px] font-semibold bg-[#00B4D8]/15 text-[#00B4D8] inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Bukti</span>
                          </a>
                        )}
                        {(() => {
                          const stage = getLeaveStageBadgeInfo(req);
                          const badgeCls =
                            stage.tone === 'approved'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : stage.tone === 'rejected'
                              ? 'bg-rose-500/20 text-rose-400'
                              : stage.tone === 'pending_sup'
                              ? 'bg-purple-500/20 text-purple-300'
                              : 'bg-amber-500/20 text-amber-400';
                          return (
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${badgeCls}`}
                            >
                              {stage.label}
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer: 2 Equal Columns Across All Screen Sizes */}
        <div
          className={`shrink-0 px-4 sm:px-6 py-3.5 border-t grid grid-cols-2 gap-2.5 ${
            isDark
              ? 'bg-slate-900/95 border-slate-800'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 text-center cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="leave-request-form"
            disabled={isSubmitting}
            data-testid="submit-leave-request-btn"
            className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span className="truncate">Mengirim...</span>
              </>
            ) : (
              <>
                <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Kirim Pengajuan</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

interface LeaveApprovalPanelProps {
  currentUser: StaffMemberRecord;
  staffList: StaffMemberRecord[];
  leaves: LeaveRecordItem[];
  onReviewLeaveRequest: (
    leaveId: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewNote?: string
  ) => Promise<void>;
  onSupervisorReviewLeaveRequest?: (
    leaveId: string,
    decision: 'approved' | 'rejected',
    reviewNote?: string
  ) => Promise<void>;
  onDeleteLeaveRequest?: (leaveId: string) => Promise<void>;
  onVerifySickDoctorNote?: (leaveId: string) => Promise<void>;
  isDark: boolean;
}

export const LeaveApprovalPanel: React.FC<LeaveApprovalPanelProps> = ({
  currentUser,
  staffList,
  leaves,
  onReviewLeaveRequest,
  onSupervisorReviewLeaveRequest,
  onDeleteLeaveRequest,
  onVerifySickDoctorNote,
  isDark,
}) => {
  const [isPanelExpanded, setIsPanelExpanded] = useState<boolean>(false);
  const [verifyingSickDocId, setVerifyingSickDocId] = useState<string | null>(
    null
  );
  const canApproveFinalExec = canApproveLeave(currentUser);
  const approverTier = getLeaveApproverRole(currentUser);
  const isHrdViewer = isHrdReadOnlyViewer(currentUser);
  const canDeleteLeave = canDeleteLeaveRequest(currentUser);
  const [statusFilter, setStatusFilter] = useState<
    'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'
  >(() => (isHrdViewer ? 'ALL' : 'PENDING'));
  const [noteByRequestId, setNoteByRequestId] = useState<Record<string, string>>(
    {}
  );
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [previewAttachmentUrl, setPreviewAttachmentUrl] = useState<
    string | null
  >(null);
  const [confirmDeleteLeave, setConfirmDeleteLeave] =
    useState<LeaveRecordItem | null>(null);
  const [isDeletingLeave, setIsDeletingLeave] = useState<boolean>(false);

  const normalizedRequests = leaves.map((lv) => {
    const st: LeaveRequestApprovalStatus =
      lv.approvalStatus ||
      (lv.status === 'Rejected'
        ? 'REJECTED'
        : lv.status === 'Pending'
        ? 'PENDING'
        : 'APPROVED');
    const isSupPending =
      !isHrdViewer &&
      canUserApproveLeaveAsSupervisor(
        currentUser,
        { ...lv, approvalStatus: st },
        staffList
      );
    const isExecReady =
      !isHrdViewer &&
      canApproveFinalExec &&
      isLeaveReadyForFinalExecApproval({ ...lv, approvalStatus: st });
    return {
      ...lv,
      resolvedStatus: st,
      isSupPendingForViewer: isSupPending,
      isExecReadyForViewer: isExecReady,
    };
  });

  const hasSupervisorQueue = normalizedRequests.some(
    (r) => r.isSupPendingForViewer
  );

  if (
    !canApproveFinalExec &&
    !hasSupervisorQueue &&
    !isHrdViewer &&
    !canDeleteLeave
  ) {
    return null;
  }

  const pendingRequestsForViewer = normalizedRequests.filter((r) => {
    if (r.resolvedStatus !== 'PENDING') return false;
    if (canApproveFinalExec) {
      return r.isExecReadyForViewer || r.isSupPendingForViewer;
    }
    if (hasSupervisorQueue) {
      return r.isSupPendingForViewer;
    }
    return false;
  });

  const pendingCount = pendingRequestsForViewer.length;

  const filteredRequests = normalizedRequests.filter((r) => {
    if (statusFilter === 'PENDING') {
      if (isHrdViewer || (canDeleteLeave && !canApproveFinalExec && !hasSupervisorQueue)) {
        return r.resolvedStatus === 'PENDING';
      }
      return pendingRequestsForViewer.some((p) => p.id === r.id);
    }
    if (!canApproveFinalExec && !isHrdViewer && !canDeleteLeave && !r.isSupPendingForViewer) {
      // Non-exec supervisors only see requests of their direct reports
      const applicant = staffList.find(
        (s) =>
          s.staffId === r.staffId ||
          (r.staffEmail && s.email.toLowerCase() === r.staffEmail.toLowerCase()) ||
          s.name.toLowerCase() === r.staffName.toLowerCase()
      );
      const isDirectTeam =
        applicant &&
        ((applicant.supervisor_email || '').trim().toLowerCase() ===
          (currentUser.email || '').trim().toLowerCase() ||
          Boolean(r.supervisorApprovedBy && r.supervisorApprovedBy === currentUser.name));
      if (!isDirectTeam) return false;
    }
    return statusFilter === 'ALL' ? true : r.resolvedStatus === statusFilter;
  });

  const currentMonthKey = toJakartaDateKey(new Date()).slice(0, 7);
  const currentMonthTeamLeaves = normalizedRequests.filter(
    (r) => (r.startDate || '').slice(0, 7) === currentMonthKey
  );

  const surfaceCard = isDark
    ? 'bg-slate-900/70 backdrop-blur-md border border-amber-500/35 text-slate-100 shadow-xl'
    : 'bg-white/90 backdrop-blur-md border border-amber-300 text-slate-900 shadow-lg';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  const handleDecision = async (
    reqId: string,
    decision: 'APPROVED' | 'REJECTED',
    isSupervisorStage: boolean
  ) => {
    if (isHrdViewer) return;
    setProcessingId(reqId);
    try {
      const note = (noteByRequestId[reqId] || '').trim() || undefined;
      if (isSupervisorStage && onSupervisorReviewLeaveRequest) {
        await onSupervisorReviewLeaveRequest(
          reqId,
          decision === 'APPROVED' ? 'approved' : 'rejected',
          note
        );
      } else {
        await onReviewLeaveRequest(reqId, decision, note);
      }
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmDeleteLeave = async () => {
    if (!confirmDeleteLeave || !onDeleteLeaveRequest || !canDeleteLeave) return;
    setIsDeletingLeave(true);
    try {
      await onDeleteLeaveRequest(confirmDeleteLeave.id);
      setConfirmDeleteLeave(null);
    } finally {
      setIsDeletingLeave(false);
    }
  };

  return (
    <section
      data-testid="rio-hilda-leave-approval-panel"
      className={`rounded-3xl ${surfaceCard} overflow-hidden liquid-spring`}
    >
      <button
        type="button"
        onClick={() => setIsPanelExpanded((prev) => !prev)}
        data-testid="leave-approval-accordion-toggle"
        className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-800/15 liquid-spring cursor-pointer"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {isHrdViewer
                  ? 'MONITORING HRD (READ-ONLY) · REKAP IZIN & CUTI'
                  : canApproveFinalExec
                  ? `APPROVAL PAK RIO / IBU HILDA · ${
                      approverTier === 'RIO'
                        ? 'PAK RIO'
                        : 'IBU HILDA'
                    }`
                  : hasSupervisorQueue
                  ? `APPROVAL SUPERVISOR · ${currentUser.name.toUpperCase()}`
                  : `MANAJEMEN IZIN & CUTI`}
              </span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
              Pending ({pendingCount})
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
              Total Bulan Ini ({currentMonthTeamLeaves.length})
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-bold font-display mt-1 truncate">
            Panel Approval &amp; Laporan Pengajuan Cuti, Sakit, Izin &amp; Tukar Off
          </h2>
        </div>

        <ChevronDown
          className={`w-5 h-5 text-[#00B4D8] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isPanelExpanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      <div
        className="liquid-accordion-grid"
        data-open={isPanelExpanded ? 'true' : 'false'}
      >
        <div className="liquid-accordion-inner">
          <div className="px-4 sm:px-6 pb-5 pt-2 border-t border-slate-700/40 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`text-xs ${mutedText}`}>
              Approval 1-tahap sesuai jalur Supervisor / Executive. Klik salah satu filter di bawah untuk meninjau.
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'PENDING', label: `Pending (${pendingCount})` },
              { key: 'APPROVED', label: 'Approved' },
              { key: 'REJECTED', label: 'Rejected' },
              { key: 'ALL', label: 'Semua' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-[#0277BD] text-white border-[#00B4D8]'
                  : isDark
                  ? 'bg-slate-950 border-slate-800 text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div
          className={`p-6 rounded-xl border border-dashed text-center text-xs ${
            isDark
              ? 'border-slate-800 bg-slate-950/40 text-slate-400'
              : 'border-slate-300 bg-slate-50 text-slate-600'
          }`}
        >
          Tidak ada pengajuan izin pada filter <strong>{statusFilter}</strong>.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => {
            const matchedMember =
              staffList.find(
                (s) =>
                  s.staffId === req.staffId ||
                  (req.staffEmail &&
                    s.email.toLowerCase() === req.staffEmail.toLowerCase()) ||
                  s.name.toLowerCase() === req.staffName.toLowerCase()
              ) || {
                staffId: req.staffId,
                name: req.staffName,
                email: req.staffEmail || '',
              };
            const reqYear =
              Number((req.startDate || '').slice(0, 4)) ||
              new Date().getFullYear();
            const empQuota = calculateEmployeeLeaveQuota(
              leaves,
              matchedMember,
              reqYear
            );
            const days =
              req.requestType === 'LATE'
                ? 1
                : countInclusiveLeaveDays(req.startDate, req.endDate);

            return (
              <div
                key={req.id}
                data-testid={`leave-approval-card-${req.id}`}
                className={`p-4 rounded-xl border text-xs space-y-3 ${
                  isDark
                    ? 'bg-slate-950/75 border-slate-800'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold">{req.staffName}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
                        {formatLeaveBadgeTitle(
                          req.requestType || 'ANNUAL_LEAVE',
                          req.hasDoctorNote
                        )}
                      </span>
                      {(() => {
                        const stage = getLeaveStageBadgeInfo(req);
                        const badgeCls =
                          stage.tone === 'approved'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : stage.tone === 'rejected'
                            ? 'bg-rose-500/20 text-rose-400'
                            : stage.tone === 'pending_sup'
                            ? 'bg-purple-500/20 text-purple-300'
                            : 'bg-amber-500/20 text-amber-400';
                        return (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${badgeCls}`}
                          >
                            {stage.label}
                          </span>
                        );
                      })()}
                    </div>

                    {req.requestType === 'SWAP_OFF' ? (
                      <div className="space-y-0.5 font-mono text-[#00B4D8]">
                        <p className="text-teal-400">
                          Tanggal Masuk Event:{' '}
                          <strong>{req.workedDate || '-'}</strong>
                        </p>
                        <p>
                          Tanggal Libur Pengganti:{' '}
                          <strong>{req.startDate}</strong>
                          {req.endDate && req.endDate !== req.startDate
                            ? ` s/d ${req.endDate} (${days} hari)`
                            : ` (${days} hari)`}
                        </p>
                      </div>
                    ) : (
                      <p className="font-mono text-[#00B4D8]">
                        Tanggal: <strong>{req.startDate}</strong>
                        {req.endDate && req.endDate !== req.startDate
                          ? ` s/d ${req.endDate} (${days} hari)`
                          : req.requestType === 'LATE'
                          ? ` · Est. Tiba: ${req.estimatedArrivalTime || '-'} WIB`
                          : ` (${days} hari)`}
                      </p>
                    )}

                    <p className="leading-relaxed break-words">
                      <span className={mutedText}>
                        {req.requestType === 'SWAP_OFF'
                          ? 'Event / Alasan: '
                          : 'Alasan: '}
                      </span>
                      <strong>{req.reason}</strong>
                    </p>

                    {/* Quota Indicator Pills for Reviewer */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {req.requestType === 'SWAP_OFF' && (
                        <span className="px-2 py-0.5 rounded bg-teal-500/15 border border-teal-500/35 text-[10px] font-mono font-bold text-teal-300">
                          Tukar Off · Non-Potong Cuti 12 Hari
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/30 text-[10px] font-mono text-sky-300">
                        Sisa Cuti {reqYear}: {empQuota.annualRemainingDays}/12 hr
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-mono text-emerald-300">
                        Sisa Sakit (Tanpa Surat):{' '}
                        {empQuota.sickWithoutLetterRemainingDays}/3 hr
                      </span>
                      {req.supervisorApprovedBy && (
                        <span className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-[10px] text-indigo-300">
                          Supervisor Approved: {req.supervisorApprovedBy}
                        </span>
                      )}
                      {(req.reviewedBy || req.approvedByExec) && (
                        <span className="px-2 py-0.5 rounded bg-purple-500/15 text-[10px] text-purple-300">
                          Approval Pak Rio / Ibu Hilda:{' '}
                          {req.reviewedBy || req.approvedByExec}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Attachment Preview Thumbnail */}
                  {req.attachmentUrl && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewAttachmentUrl(req.attachmentUrl || null)
                        }
                        className="group relative rounded-xl overflow-hidden border border-slate-700 bg-slate-900 w-28 h-20 flex items-center justify-center cursor-pointer"
                      >
                        <img
                          src={req.attachmentUrl}
                          alt="Lampiran Bukti"
                          className="w-full h-full object-cover group-hover:opacity-80 transition-opacity"
                        />
                        <span className="absolute inset-0 bg-slate-950/55 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] font-bold text-white gap-1 transition-opacity">
                          <Eye className="w-3.5 h-3.5" />
                          <span>Perbesar</span>
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Approve / Reject Controls (Hidden for Read-Only HRD) & Exclusive Delete (Nugi / Pak Rio Only) */}
                {((!isHrdViewer &&
                  req.resolvedStatus === 'PENDING' &&
                  (req.isSupPendingForViewer || req.isExecReadyForViewer)) ||
                  (canDeleteLeave && onDeleteLeaveRequest)) && (
                  <div className="pt-2.5 border-t border-slate-800/60 flex flex-col sm:flex-row sm:items-center gap-2">
                    {!isHrdViewer &&
                      req.resolvedStatus === 'PENDING' &&
                      (req.isSupPendingForViewer || req.isExecReadyForViewer) && (
                        <>
                          <input
                            type="text"
                            value={noteByRequestId[req.id] ?? req.reviewNote ?? ''}
                            onChange={(e) =>
                              setNoteByRequestId((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            placeholder="Catatan review / alasan reject (opsional)..."
                            className={`flex-1 px-3 py-1.5 rounded-lg text-xs border ${
                              isDark
                                ? 'bg-slate-900 border-slate-700 text-white'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={processingId === req.id}
                              data-testid={`approve-leave-btn-${req.id}`}
                              onClick={() =>
                                handleDecision(
                                  req.id,
                                  'APPROVED',
                                  Boolean(
                                    req.isSupPendingForViewer &&
                                      !req.isExecReadyForViewer
                                  )
                                )
                              }
                              className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {req.isSupPendingForViewer &&
                                !req.isExecReadyForViewer
                                  ? 'Approve (Final Supervisor)'
                                  : 'Approve'}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={processingId === req.id}
                              data-testid={`reject-leave-btn-${req.id}`}
                              onClick={() =>
                                handleDecision(
                                  req.id,
                                  'REJECTED',
                                  Boolean(
                                    req.isSupPendingForViewer &&
                                      !req.isExecReadyForViewer
                                  )
                                )
                              }
                              className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </>
                      )}

                    {canVerifySickDoctorNote(currentUser, req, staffList) &&
                      onVerifySickDoctorNote && (
                        <button
                          type="button"
                          disabled={verifyingSickDocId === req.id}
                          data-testid={`verify-sick-doc-btn-${req.id}`}
                          onClick={() => {
                            setVerifyingSickDocId(req.id);
                            void onVerifySickDoctorNote(req.id).finally(() =>
                              setVerifyingSickDocId(null)
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Stethoscope className="w-3.5 h-3.5" />
                          <span>
                            {verifyingSickDocId === req.id
                              ? 'Memverifikasi...'
                              : 'Verifikasi Surat Dokter'}
                          </span>
                        </button>
                      )}

                    {canDeleteLeave && onDeleteLeaveRequest && (
                      <button
                        type="button"
                        data-testid={`delete-leave-btn-${req.id}`}
                        onClick={() => setConfirmDeleteLeave(req)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/35 hover:bg-rose-500/25 inline-flex items-center gap-1.5 cursor-pointer sm:ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Batalkan / Hapus</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Laporan Izin & Cuti Tim Bulan Ini (Untuk Executive, HRD Read-Only, & Nugi) */}
      {(canApproveFinalExec || isHrdViewer || canDeleteLeave) && (
        <div
          data-testid="monthly-team-leave-report"
          className={`p-3.5 rounded-xl border space-y-2.5 ${
            isDark
              ? 'bg-slate-950/60 border-slate-800'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-[#00B4D8]">
                Laporan Izin &amp; Cuti Tim Bulan Ini ({currentMonthKey})
              </h3>
              <p className={`text-[11px] ${mutedText}`}>
                Monitoring seluruh pengajuan izin, sakit, cuti &amp; tukar off tiap tim (1-tahap approval supervisor / executive).
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
              {currentMonthTeamLeaves.length} Pengajuan
            </span>
          </div>

          {currentMonthTeamLeaves.length === 0 ? (
            <p className={`text-xs py-2 ${mutedText}`}>
              Belum ada pengajuan izin/cuti tim pada bulan {currentMonthKey}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                  <tr className="border-b border-slate-800/50">
                    <th className="py-2 px-2">Karyawan</th>
                    <th className="py-2 px-2">Divisi / Supervisor</th>
                    <th className="py-2 px-2">Jenis</th>
                    <th className="py-2 px-2">Tanggal</th>
                    <th className="py-2 px-2">Status</th>
                    {canDeleteLeave && <th className="py-2 px-2 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {currentMonthTeamLeaves.map((lv) => {
                    const stInfo = getLeaveStageBadgeInfo(lv);
                    const matchedMember = staffList.find(
                      (s) =>
                        s.staffId === lv.staffId ||
                        (lv.staffEmail &&
                          s.email.toLowerCase() === lv.staffEmail.toLowerCase())
                    );
                    const supDisplay =
                      lv.supervisorApprovedBy ||
                      matchedMember?.supervisor ||
                      lv.divisionLabel ||
                      '-';
                    return (
                      <tr key={`monthly_${lv.id}`}>
                        <td className="py-2 px-2 font-semibold">{lv.staffName}</td>
                        <td className="py-2 px-2 text-[11px] opacity-85">
                          {supDisplay}
                        </td>
                        <td className="py-2 px-2">
                          {formatLeaveBadgeTitle(
                            lv.requestType || 'ANNUAL_LEAVE',
                            lv.hasDoctorNote
                          )}
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] whitespace-nowrap">
                          {lv.startDate}
                          {lv.endDate && lv.endDate !== lv.startDate
                            ? ` s/d ${lv.endDate}`
                            : ''}
                        </td>
                        <td className="py-2 px-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                              stInfo.tone === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : stInfo.tone === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400'
                                : stInfo.tone === 'pending_sup'
                                ? 'bg-purple-500/20 text-purple-300'
                                : 'bg-amber-500/20 text-amber-400'
                            }`}
                          >
                            {stInfo.label}
                          </span>
                        </td>
                        {canDeleteLeave && (
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteLeave(lv)}
                              className="px-2 py-1 rounded text-[10px] font-semibold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                            >
                              Hapus
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal for Deleting / Cancelling Leave Request (Exclusive: Nugi & Pak Rio) */}
      {confirmDeleteLeave && canDeleteLeave && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="confirm-delete-leave-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <div
            className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${
              isDark
                ? 'bg-slate-900 border-rose-500/40 text-slate-100'
                : 'bg-white border-rose-300 text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-400">
                  Konfirmasi Pembatalan / Hapus
                </span>
                <h3 className="text-base font-bold font-display">
                  Hapus Pengajuan Izin / Cuti?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteLeave(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              Anda akan menghapus pengajuan <strong>{confirmDeleteLeave.leaveType}</strong> milik{' '}
              <strong>{confirmDeleteLeave.staffName}</strong> tanggal{' '}
              <strong className="font-mono">{confirmDeleteLeave.startDate}</strong>
              {confirmDeleteLeave.endDate &&
              confirmDeleteLeave.endDate !== confirmDeleteLeave.startDate
                ? ` s/d ${confirmDeleteLeave.endDate}`
                : ''}
              .
              {(confirmDeleteLeave.requestType === 'ANNUAL_LEAVE' ||
                confirmDeleteLeave.requestType === 'URGENT_LEAVE') &&
                ' Kuota Cuti Tahunan yang terpotong akan otomatis dikembalikan.'}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeletingLeave}
                onClick={() => setConfirmDeleteLeave(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeletingLeave}
                data-testid="confirm-delete-leave-submit-btn"
                onClick={() => void handleConfirmDeleteLeave()}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
              >
                {isDeletingLeave ? 'Menghapus...' : 'Ya, Hapus Pengajuan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Attachment Proof */}
      {previewAttachmentUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewAttachmentUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#00B4D8]">
                Preview Lampiran Bukti Izin / Surat Dokter
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={previewAttachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#00B4D8]/20 text-[#00B4D8] inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Tab Baru</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAttachmentUrl(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <img
              src={previewAttachmentUrl}
              alt="Bukti Lampiran Full"
              className="w-full max-h-[75vh] object-contain rounded-xl bg-slate-950"
            />
          </div>
        </div>
      )}
          </div>
        </div>
      </div>
    </section>
  );
};
