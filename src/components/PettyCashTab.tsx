import React, { useState, useRef } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  PlusCircle,
  FileSpreadsheet,
  FileDown,
  CheckCircle2,
  Lock,
  Receipt,
  AlertTriangle,
  Info,
  Pencil,
  Trash2,
  ExternalLink,
  X,
  RefreshCw,
  ListChecks,
  Eye,
  Wallet,
  History,
  ChevronDown,
} from 'lucide-react';
import {
  StaffMemberRecord,
  EventBudgetRecord,
  PettyCashRecord,
  PettyCashTopUpEntry,
  formatIDR,
  toJakartaDateKey,
  formatIndonesianDateWithDay,
  formatThousandsWithDots,
} from '../utils/futariLogic';
import {
  PETTY_CASH_CATEGORIES,
  ScannedReceiptLineItem,
  ScanReceiptProgress,
  scanReceiptImageWithTesseract,
  parseIdrCurrencyAmount,
  compressReceiptImageFile,
} from '../utils/receiptOcrScanner';

export interface SubmitPettyCashExpenseInput {
  selectedEventId?: string;
  customEventName?: string;
  customEventBudget?: number;
  merchant: string;
  receiptDate: string;
  amount: number;
  category: string;
  file: File | null;
  previewDataUrl: string;
  receiptLabel: string;
}

export interface UpdatePettyCashExpenseInput {
  id: string;
  merchant: string;
  receiptDate: string;
  amount: number;
  category: string;
}

interface PettyCashTabProps {
  currentUser: StaffMemberRecord;
  hasFullAccess: boolean;
  canInputPettyCash: boolean;
  canTopUpBudget: boolean;
  canViewLedger: boolean;
  visibleEvents: EventBudgetRecord[];
  activeEvent: EventBudgetRecord;
  activeExpenses: PettyCashRecord[];
  summary: {
    approvedBudget: number;
    totalSpent: number;
    remainingBalance: number;
    utilizationPercent: number;
  };
  isDark: boolean;
  isExporting: boolean;
  isCompletingEvent: boolean;
  isToppingUpBudget?: boolean;
  isSubmittingTransaction: boolean;
  onSelectEvent: (eventId: string) => void;
  onOpenCreateEventModal: () => void;
  onMarkEventCompleted: () => Promise<void> | void;
  onTopUpEventBudget: (input: { amountToAdd: number; note: string }) => Promise<void>;
  onEditTopUpEntry?: (input: {
    topUpId: string;
    amount: number;
    date: string;
    note: string;
  }) => Promise<void>;
  onDeleteTopUpEntry?: (topUpId: string) => Promise<void>;
  onDownloadExcel: () => Promise<void> | void;
  onDownloadPdf: () => Promise<void> | void;
  onSubmitExpense: (input: SubmitPettyCashExpenseInput) => Promise<void>;
  onUpdateExpense: (input: UpdatePettyCashExpenseInput) => Promise<void>;
  onDeleteExpense: (txId: string) => Promise<void>;
  onSelectReceiptPreview: (record: PettyCashRecord) => void;
}

export const PettyCashTab: React.FC<PettyCashTabProps> = ({
  currentUser,
  hasFullAccess,
  canInputPettyCash,
  canTopUpBudget,
  canViewLedger,
  visibleEvents,
  activeEvent,
  activeExpenses,
  summary,
  isDark,
  isExporting,
  isCompletingEvent,
  isToppingUpBudget = false,
  isSubmittingTransaction,
  onSelectEvent,
  onOpenCreateEventModal,
  onMarkEventCompleted,
  onTopUpEventBudget,
  onEditTopUpEntry,
  onDeleteTopUpEntry,
  onDownloadExcel,
  onDownloadPdf,
  onSubmitExpense,
  onUpdateExpense,
  onDeleteExpense,
  onSelectReceiptPreview,
}) => {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Side-by-side Receipt Scanner & Verification Form State
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string>('');
  const [receiptLabel, setReceiptLabel] = useState<string>('');
  const [merchant, setMerchant] = useState<string>('');
  const [formEventChoice, setFormEventChoice] = useState<string>(() =>
    activeEvent.eventId !== 'evt_none' ? activeEvent.eventId : '__NEW_EVENT__'
  );
  const [customEventName, setCustomEventName] = useState<string>('');
  const [customEventBudget, setCustomEventBudget] = useState<string>('');
  const [receiptDate, setReceiptDate] = useState<string>(() =>
    toJakartaDateKey(new Date())
  );

  React.useEffect(() => {
    if (
      activeEvent.eventId !== 'evt_none' &&
      formEventChoice !== '__NEW_EVENT__'
    ) {
      setFormEventChoice(activeEvent.eventId);
    } else if (visibleEvents.length === 0 && formEventChoice !== '__NEW_EVENT__') {
      setFormEventChoice('__NEW_EVENT__');
    }
  }, [activeEvent.eventId, visibleEvents.length]);
  const [amountInput, setAmountInput] = useState<string>('');
  const [category, setCategory] = useState<string>(PETTY_CASH_CATEGORIES[0]);
  const [scannedItems, setScannedItems] = useState<ScannedReceiptLineItem[]>(
    []
  );
  const [rawOcrText, setRawOcrText] = useState<string>('');
  const [showRawOcr, setShowRawOcr] = useState<boolean>(false);
  const [ocrProgress, setOcrProgress] = useState<ScanReceiptProgress | null>(
    null
  );
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanSummaryMsg, setScanSummaryMsg] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  // Edit Transaction Modal State (Super Approver Only)
  const [editingTx, setEditingTx] = useState<PettyCashRecord | null>(null);
  const [editMerchant, setEditMerchant] = useState<string>('');
  const [editDate, setEditDate] = useState<string>('');
  const [editAmount, setEditAmount] = useState<string>('');
  const [editCategory, setEditCategory] = useState<string>(
    PETTY_CASH_CATEGORIES[0]
  );
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);
  const [deletingTxId, setDeletingTxId] = useState<string | null>(null);

  // Top-Up Budget Modal & History State
  const [showTopUpModal, setShowTopUpModal] = useState<boolean>(false);
  const [topUpAmountInput, setTopUpAmountInput] = useState<string>('');
  const [topUpNoteInput, setTopUpNoteInput] = useState<string>('');
  const [topUpError, setTopUpError] = useState<string>('');
  const [topUpSuccessMsg, setTopUpSuccessMsg] = useState<string>('');
  const [showTopUpHistory, setShowTopUpHistory] = useState<boolean>(false);

  // Edit Top-Up History Modal State
  const [editingTopUpEntry, setEditingTopUpEntry] =
    useState<PettyCashTopUpEntry | null>(null);
  const [editTopUpAmount, setEditTopUpAmount] = useState<string>('');
  const [editTopUpDate, setEditTopUpDate] = useState<string>('');
  const [editTopUpNote, setEditTopUpNote] = useState<string>('');
  const [editTopUpError, setEditTopUpError] = useState<string>('');
  const [isSavingTopUpEdit, setIsSavingTopUpEdit] = useState<boolean>(false);

  const canManageTopUpEntry = (entry: PettyCashTopUpEntry): boolean => {
    const uEmail = (currentUser.email || '').trim().toLowerCase();
    if (
      uEmail === 'nuginugroho2005@gmail.com' ||
      uEmail === 'rio.futari@gmail.com'
    ) {
      return true;
    }
    const eventCreator = (activeEvent.created_by || '').trim().toLowerCase();
    if (uEmail && eventCreator && uEmail === eventCreator) {
      return true;
    }
    const entryEmail = (entry.addedByEmail || entry.added_by || '')
      .trim()
      .toLowerCase();
    return Boolean(uEmail && entryEmail && uEmail === entryEmail);
  };

  const isAuthorizedForActiveEvent = (() => {
    const uEmail = (currentUser.email || '').trim().toLowerCase();
    if (!uEmail) return false;
    if ((activeEvent.created_by || '').trim().toLowerCase() === uEmail) {
      return true;
    }
    if (
      Array.isArray(activeEvent.authorized_personnel) &&
      activeEvent.authorized_personnel.some(
        (em) => (em || '').trim().toLowerCase() === uEmail
      )
    ) {
      return true;
    }
    if (
      Array.isArray(activeEvent.involvedPersonnelIds) &&
      activeEvent.involvedPersonnelIds.includes(currentUser.staffId)
    ) {
      return true;
    }
    if (
      Array.isArray(activeEvent.involvedStaffIds) &&
      activeEvent.involvedStaffIds.includes(currentUser.staffId)
    ) {
      return true;
    }
    return false;
  })();

  const handleOpenEditTopUpModal = (entry: PettyCashTopUpEntry) => {
    setEditingTopUpEntry(entry);
    setEditTopUpAmount(formatThousandsWithDots(String(entry.amount || 0)));
    setEditTopUpDate(
      (entry.created_at || entry.addedAt || '').slice(0, 10) ||
        toJakartaDateKey(new Date())
    );
    setEditTopUpNote(entry.note || '');
    setEditTopUpError('');
  };

  const handleSaveEditedTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTopUpEntry || !onEditTopUpEntry) return;
    setEditTopUpError('');
    const parsedAmt = parseIdrCurrencyAmount(editTopUpAmount);
    if (parsedAmt <= 0) {
      setEditTopUpError('Nominal tambahan budget harus lebih besar dari Rp 0.');
      return;
    }
    setIsSavingTopUpEdit(true);
    try {
      await onEditTopUpEntry({
        topUpId: editingTopUpEntry.id,
        amount: parsedAmt,
        date: editTopUpDate,
        note: editTopUpNote.trim(),
      });
      setTopUpSuccessMsg(
        `Riwayat tambah budget diperbarui menjadi ${formatIDR(parsedAmt)}.`
      );
      setEditingTopUpEntry(null);
    } catch (err: any) {
      setEditTopUpError(err?.message || 'Gagal memperbarui riwayat budget.');
    } finally {
      setIsSavingTopUpEdit(false);
    }
  };

  const handleConfirmDeleteTopUp = async (entry: PettyCashTopUpEntry) => {
    if (!onDeleteTopUpEntry) return;
    if (
      !window.confirm(
        `Hapus riwayat tambahan budget +${formatIDR(entry.amount)}? Approved Budget akan otomatis dikurangi.`
      )
    ) {
      return;
    }
    await onDeleteTopUpEntry(entry.id);
    setTopUpSuccessMsg(
      `Riwayat tambah budget ${formatIDR(entry.amount)} telah dihapus.`
    );
  };

  // Collapsible Accordion States (Compact Mobile View)
  const [isTxListExpanded, setIsTxListExpanded] = useState<boolean>(false);
  const [isBukuKasExpanded, setIsBukuKasExpanded] = useState<boolean>(false);

  const surfaceCard = isDark
    ? 'bg-slate-900/80 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-white focus:border-[#00B4D8]'
    : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-[#0277BD]';

  const isOverBudget = summary.remainingBalance < 0;
  const parsedAmountPreview = parseIdrCurrencyAmount(amountInput);

  const runOcrOnReceipt = async (fileToScan: File) => {
    setIsScanning(true);
    setFormError('');
    setScanSummaryMsg('');
    try {
      const parsed = await scanReceiptImageWithTesseract(fileToScan, (prog) => {
        setOcrProgress(prog);
      });

      if (parsed.merchant) {
        setMerchant(parsed.merchant);
      }
      if (parsed.receiptDate) {
        setReceiptDate(parsed.receiptDate);
      }
      if (parsed.amount > 0) {
        setAmountInput(String(parsed.amount));
      }
      if (parsed.category) {
        setCategory(parsed.category);
      }
      setScannedItems(parsed.items);
      setRawOcrText(parsed.rawText);

      const detectedParts: string[] = [];
      if (parsed.merchant) detectedParts.push(`Merchant: ${parsed.merchant}`);
      if (parsed.amount > 0)
        detectedParts.push(`Total: ${formatIDR(parsed.amount)}`);
      if (parsed.items.length > 0)
        detectedParts.push(`${parsed.items.length} item terbaca`);

      setScanSummaryMsg(
        detectedParts.length > 0
          ? `OCR Selesai — ${detectedParts.join(' · ')}. Silakan periksa sebelum simpan.`
          : 'OCR Selesai — Sebagian teks struk pudar, silakan lengkapi/koreksi kolom di samping.'
      );
    } catch (err: any) {
      setFormError(
        err?.message ||
          'Gagal membaca OCR struk otomatis. Anda tetap dapat mengisi rincian secara manual.'
      );
    } finally {
      setIsScanning(false);
      setOcrProgress(null);
    }
  };

  const processAndScanReceiptFile = async (rawFile: File) => {
    const compressedFile = await compressReceiptImageFile(rawFile);
    const objUrl = URL.createObjectURL(compressedFile);
    setReceiptFile(compressedFile);
    setReceiptPreviewUrl(objUrl);
    setReceiptLabel(compressedFile.name);
    setScannedItems([]);
    setRawOcrText('');
    setFormError('');
    void runOcrOnReceipt(compressedFile);
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void processAndScanReceiptFile(file);
  };

  const handleTriggerCameraCapture = () => {
    setFormError('');
    cameraInputRef.current?.click();
  };

  const handleSubmitTopUpBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setTopUpError('');
    const parsedAmount = parseIdrCurrencyAmount(topUpAmountInput);
    if (parsedAmount <= 0) {
      setTopUpError('Nominal tambahan budget harus lebih besar dari Rp 0.');
      return;
    }
    try {
      await onTopUpEventBudget({
        amountToAdd: parsedAmount,
        note: topUpNoteInput.trim(),
      });
      setTopUpSuccessMsg(
        `Tambahan budget +${formatIDR(
          parsedAmount
        )} berhasil disimpan ke Approved Budget & Buku Kas!`
      );
      setTopUpAmountInput('');
      setTopUpNoteInput('');
      setShowTopUpModal(false);
    } catch (err: any) {
      setTopUpError(err?.message || 'Gagal menambahkan budget event.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!canInputPettyCash) {
      setFormError(
        'Akses input Petty Cash hanya tersedia untuk Pemegang Dana (Exec, Finance, Admin, PM, atau PIC).'
      );
      return;
    }

    const isCreatingNewEvent =
      formEventChoice === '__NEW_EVENT__' ||
      (activeEvent.eventId === 'evt_none' && visibleEvents.length === 0);

    const cleanCustomEventName = customEventName.trim();
    if (isCreatingNewEvent) {
      if (!cleanCustomEventName) {
        setFormError('Nama Event baru wajib diisi.');
        return;
      }
    } else {
      const targetEv =
        visibleEvents.find((ev) => ev.eventId === formEventChoice) || activeEvent;
      if (!targetEv || targetEv.eventId === 'evt_none') {
        setFormError('Pilih Event atau masukkan Nama Event baru terlebih dahulu.');
        return;
      }
      if (targetEv.is_completed) {
        setFormError(
          'Event ini sudah ditutup (is_completed = true). Penambahan struk dikunci.'
        );
        return;
      }
    }

    if (!receiptFile && !receiptPreviewUrl) {
      setFormError('Wajib melampirkan foto struk asli terlebih dahulu.');
      return;
    }
    const cleanMerchant = merchant.trim();
    if (!cleanMerchant) {
      setFormError('Nama Merchant / Toko wajib diisi.');
      return;
    }
    const cleanAmount = parseIdrCurrencyAmount(amountInput);
    if (!cleanAmount || cleanAmount <= 0) {
      setFormError('Total Nominal IDR harus lebih besar dari Rp 0.');
      return;
    }

    const parsedCustomBudget = parseIdrCurrencyAmount(customEventBudget);

    try {
      await onSubmitExpense({
        selectedEventId: isCreatingNewEvent ? '__NEW_EVENT__' : formEventChoice,
        customEventName: isCreatingNewEvent ? cleanCustomEventName : undefined,
        customEventBudget: isCreatingNewEvent ? parsedCustomBudget : undefined,
        merchant: cleanMerchant,
        receiptDate: receiptDate || toJakartaDateKey(new Date()),
        amount: cleanAmount,
        category,
        file: receiptFile,
        previewDataUrl: receiptPreviewUrl,
        receiptLabel: receiptLabel || `struk-${Date.now()}.jpg`,
      });

      // Reset scanner form after successful save
      setReceiptFile(null);
      setReceiptPreviewUrl('');
      setReceiptLabel('');
      setMerchant('');
      setAmountInput('');
      setCustomEventName('');
      setCustomEventBudget('');
      setScannedItems([]);
      setRawOcrText('');
      setScanSummaryMsg('');
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    } catch (err: any) {
      setFormError(
        err?.message || 'Gagal menyimpan transaksi ke tabel pc_transactions.'
      );
    }
  };

  const openEditModal = (tx: PettyCashRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingTx(tx);
    setEditMerchant(tx.merchant);
    setEditDate(tx.receipt_date || tx.date || toJakartaDateKey(new Date()));
    setEditAmount(String(tx.amount || ''));
    setEditCategory(tx.category || PETTY_CASH_CATEGORIES[0]);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;
    const cleanAmount = parseIdrCurrencyAmount(editAmount);
    if (!editMerchant.trim() || cleanAmount <= 0) return;
    setIsSavingEdit(true);
    try {
      await onUpdateExpense({
        id: editingTx.id,
        merchant: editMerchant.trim(),
        receiptDate: editDate,
        amount: cleanAmount,
        category: editCategory,
      });
      setEditingTx(null);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async (tx: PettyCashRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        `Hapus transaksi "${tx.merchant}" (${formatIDR(tx.amount)}) dari event ini?`
      )
    ) {
      return;
    }
    setDeletingTxId(tx.id);
    try {
      await onDeleteExpense(tx.id);
    } finally {
      setDeletingTxId(null);
    }
  };

  const activeAuthorizedCount = visibleEvents.filter(
    (ev) => !ev.is_completed
  ).length;

  return (
    <div className="space-y-3.5 md:space-y-6">
      {/* Top Petty Cash Header & RBAC Role Hierarchy Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 md:gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
            <span className="text-[10px] md:text-xs font-semibold text-[#00B4D8]">
              PETTY CASH · REAL OCR SCANNER
            </span>
            <span
              data-testid="petty-cash-privacy-badge"
              className={`px-2 md:px-2.5 py-0.5 rounded-md text-[10px] md:text-[11px] font-semibold border ${
                hasFullAccess
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-sky-500/15 text-sky-400 border-sky-500/30'
              }`}
            >
              {hasFullAccess
                ? `Super Approver · Full Access (${visibleEvents.length} Event)`
                : `PIC / Personel Diotorisasi (${activeAuthorizedCount} Event Aktif)`}
            </span>
          </div>
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold font-display mt-1 leading-snug">
            Petty Cash Event &amp; Scanner Struk Otomatis
          </h1>
        </div>

        {/* Action Buttons: Fund Holders (Exec, Finance, Admin, PM, PIC) can Create Event & Export Excel/PDF */}
        <div className="flex flex-wrap items-center gap-2">
          {canInputPettyCash && (
            <button
              type="button"
              data-testid="open-input-dana-event-btn"
              onClick={onOpenCreateEventModal}
              className={`px-3 md:px-4 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isDark
                  ? 'border-[#00B4D8] text-[#00B4D8] bg-slate-900 hover:bg-slate-800'
                  : 'border-[#0277BD] text-[#0277BD] bg-white hover:bg-slate-100'
              }`}
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Buat Event Petty Cash</span>
            </button>
          )}

          <button
            type="button"
            disabled={isExporting || activeEvent.eventId === 'evt_none'}
            onClick={() => void onDownloadPdf()}
            data-testid="download-petty-cash-pdf-btn"
            className={`px-3 md:px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45 cursor-pointer ${
              isDark
                ? 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            <FileDown className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            disabled={isExporting || activeEvent.eventId === 'evt_none'}
            onClick={() => void onDownloadExcel()}
            data-testid="download-petty-cash-excel-btn"
            className="px-3 md:px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-45 flex items-center gap-1.5 whitespace-nowrap shadow-md cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>{isExporting ? 'Exporting...' : 'Export Excel (.xlsx)'}</span>
          </button>
        </div>
      </div>

      {/* Restricted Notice for non-holder general staff */}
      {!canInputPettyCash ? (
        <div
          data-testid="petty-cash-restricted-holder-notice"
          className={`p-6 md:p-8 rounded-2xl border text-center space-y-3 ${
            isDark
              ? 'border-amber-500/30 bg-amber-500/10 text-slate-100'
              : 'border-amber-300 bg-amber-50 text-slate-900'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-sm md:text-base font-bold font-display">
            Akses Terbatas — Khusus Pemegang Dana Petty Cash
          </h2>
          <p className={`text-xs max-w-xl mx-auto leading-relaxed ${mutedText}`}>
            Akun <strong>{currentUser.name}</strong> ({currentUser.role}) tidak
            terdaftar sebagai pemegang dana Petty Cash (<strong>Exec</strong>,{' '}
            <strong>Finance</strong>, <strong>Admin</strong>,{' '}
            <strong>PM</strong>, atau <strong>PIC</strong>). Hubungi Finance
            atau Project Manager jika Anda ditugaskan memegang dana event.
          </p>
        </div>
      ) : null}

      {/* Empty State: Informative Status when Holder has no events yet (still allows creating / typing Event Name below) */}
      {canInputPettyCash && visibleEvents.length === 0 && (
        <div
          data-testid="petty-cash-no-assigned-events-rbac"
          className={`p-5 md:p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${surfaceCard}`}
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00B4D8]/15 border border-[#00B4D8]/30 flex items-center justify-center text-[#00B4D8] shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold font-display">
                Belum Ada Event Petty Cash Tercatat untuk Akun Anda
              </h2>
              <p className={`text-xs mt-0.5 leading-relaxed ${mutedText}`}>
                Anda dapat langsung menginput <strong>Nama Event Baru</strong> pada form transaksi di bawah atau klik <strong>Buat Event Petty Cash</strong>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenCreateEventModal}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Buat Event Baru</span>
          </button>
        </div>
      )}

      {canInputPettyCash && (
        <>
          {visibleEvents.length > 0 && (
            <>
              {/* Event Selector Card (Full-Width Above KPI Strip) */}
              <div className="space-y-3.5">
                <div
                  className={`p-4 md:p-5 rounded-3xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="active-event-select"
                        className="block text-xs font-semibold text-[#00B4D8]"
                      >
                        Pilih Event Petty Cash:
                      </label>
                      <span
                        data-testid="pc-event-status-badge"
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          activeEvent.is_completed
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                        }`}
                      >
                        {activeEvent.is_completed
                          ? '✓ EVENT SELESAI'
                          : '● EVENT AKTIF'}
                      </span>
                    </div>

                    <select
                      id="active-event-select"
                      data-testid="active-event-select"
                      value={activeEvent.eventId}
                      onChange={(e) => onSelectEvent(e.target.value)}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${inputCls}`}
                    >
                      {visibleEvents.map((ev) => (
                        <option key={ev.eventId} value={ev.eventId}>
                          [{ev.is_completed ? 'SELESAI' : 'AKTIF'}]{' '}
                          {ev.event_name || ev.eventName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div
                    className={`mt-3 pt-3 border-t border-slate-700/30 text-xs space-y-2 ${mutedText}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] truncate">
                        Dibuat: <strong className="text-[#00B4D8]">{activeEvent.created_by || '-'}</strong>
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {canTopUpBudget && !activeEvent.is_completed && activeEvent.eventId !== 'evt_none' && (
                          <button
                            type="button"
                            onClick={() => {
                              setTopUpError('');
                              setShowTopUpModal(true);
                            }}
                            data-testid="topup-budget-btn"
                            className="px-3 py-1.5 rounded-xl text-[11px] font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 flex items-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            <span>+ Tambah Budget</span>
                          </button>
                        )}

                        {hasFullAccess && !activeEvent.is_completed && (
                          <button
                            type="button"
                            disabled={isCompletingEvent}
                            onClick={() => void onMarkEventCompleted()}
                            data-testid="mark-event-completed-btn"
                            className="px-3 py-1.5 rounded-xl text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {isCompletingEvent ? 'Menyimpan...' : 'Tutup Event'}
                            </span>
                          </button>
                        )}

                        {activeEvent.is_completed && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Ditutup</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Personel Diotorisasi (Chips with Avatar Initials, Full Name & Role) */}
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-semibold text-[#00B4D8]">
                        Personel Diotorisasi:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(() => {
                          const entries =
                            activeEvent.involvedPersonnelNames &&
                            activeEvent.involvedPersonnelNames.length > 0
                              ? activeEvent.involvedPersonnelNames
                              : activeEvent.authorized_personnel || [];
                          if (entries.length === 0) {
                            return (
                              <span className={`text-[11px] ${mutedText}`}>-</span>
                            );
                          }
                          return entries.map((entry, idx) => {
                            const raw = String(entry).trim();
                            const matchRole = raw.match(/^(.+?)\s*\(([^)]+)\)$/);
                            const displayName = matchRole ? matchRole[1].trim() : raw;
                            const displayRole = matchRole ? matchRole[2].trim() : '';
                            const initials =
                              displayName
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((p) => p[0]?.toUpperCase() || '')
                                .join('') || 'P';
                            return (
                              <span
                                key={`${raw}-${idx}`}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border ${
                                  isDark
                                    ? 'bg-slate-950/85 border-slate-700/80 text-slate-200'
                                    : 'bg-sky-50 border-sky-200 text-slate-800'
                                }`}
                              >
                                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#0277BD] to-[#00B4D8] text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                                  {initials}
                                </span>
                                <span className="font-semibold">{displayName}</span>
                                {displayRole && (
                                  <span className={`text-[10px] ${mutedText}`}>
                                    · {displayRole}
                                  </span>
                                )}
                              </span>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3 Compact Apple Bento Financial Summary Cards (Uniform Vertical Alignment) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-stretch">
                  {/* Approved Budget */}
                  <div className={`p-4 sm:p-5 rounded-3xl border min-w-0 flex flex-col justify-start liquid-card-hover ${surfaceCard}`}>
                    <div className="min-h-[22px] flex items-center justify-between gap-2">
                      <p className={`text-xs font-semibold truncate ${mutedText}`}>
                        Approved Budget
                      </p>
                      {Array.isArray(activeEvent.topUpHistory) &&
                        activeEvent.topUpHistory.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowTopUpHistory((prev) => !prev)}
                            data-testid="topup-history-toggle-btn"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30 hover:bg-[#00B4D8]/25 cursor-pointer shrink-0"
                          >
                            <History className="w-3 h-3" />
                            <span>+{activeEvent.topUpHistory.length}x</span>
                          </button>
                        )}
                    </div>
                    <p
                      data-testid="approved-budget-display"
                      className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-2 text-[#00B4D8] truncate"
                    >
                      {formatIDR(summary.approvedBudget)}
                    </p>

                    {Array.isArray(activeEvent.topUpHistory) &&
                      activeEvent.topUpHistory.length > 0 && (
                        <div
                          className="liquid-accordion-grid"
                          data-open={showTopUpHistory ? 'true' : 'false'}
                        >
                          <div className="liquid-accordion-inner">
                            <div className="mt-2.5 pt-2.5 border-t border-slate-700/30 space-y-1.5 max-h-28 overflow-y-auto pr-1 text-[10px]">
                              {[...activeEvent.topUpHistory].reverse().map((entry) => {
                                const canManageEntry = canManageTopUpEntry(entry);
                                return (
                                  <div
                                    key={entry.id}
                                    className={`p-2 rounded-xl border space-y-1 ${
                                      isDark
                                        ? 'bg-slate-950/80 border-slate-800 text-slate-300'
                                        : 'bg-slate-50 border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1 font-mono font-bold text-[#00B4D8]">
                                      <span>+{formatIDR(entry.amount)}</span>
                                      <span className="text-[9px] text-slate-400">
                                        {entry.addedAt
                                          ? formatIndonesianDateWithDay(entry.addedAt, 'short')
                                          : '-'}
                                      </span>
                                    </div>
                                    {entry.note && (
                                      <p className="text-[10px] truncate">{entry.note}</p>
                                    )}
                                    <div className="flex items-center justify-between gap-1">
                                      <p className="text-[9px] text-slate-400 truncate">
                                        Oleh: {entry.addedByName || entry.addedByEmail}
                                      </p>
                                      {canManageEntry && (onEditTopUpEntry || onDeleteTopUpEntry) && (
                                        <div className="flex items-center gap-1 shrink-0">
                                          {onEditTopUpEntry && (
                                            <button
                                              type="button"
                                              onClick={() => handleOpenEditTopUpModal(entry)}
                                              className="p-1 rounded bg-[#00B4D8]/15 text-[#00B4D8] hover:bg-[#00B4D8]/25 cursor-pointer"
                                              title="Edit Tambahan Budget"
                                            >
                                              <Pencil className="w-2.5 h-2.5" />
                                            </button>
                                          )}
                                          {onDeleteTopUpEntry && (
                                            <button
                                              type="button"
                                              onClick={() => void handleConfirmDeleteTopUp(entry)}
                                              className="p-1 rounded bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                                              title="Hapus Tambahan Budget"
                                            >
                                              <Trash2 className="w-2.5 h-2.5" />
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                  </div>

                  {/* Total Terpakai */}
                  <div className={`p-4 sm:p-5 rounded-3xl border min-w-0 flex flex-col justify-start liquid-card-hover ${surfaceCard}`}>
                    <div className="min-h-[22px] flex items-center justify-between gap-2">
                      <p className={`text-xs font-semibold truncate ${mutedText}`}>
                        Total Terpakai
                      </p>
                    </div>
                    <p
                      data-testid="total-spent-display"
                      className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-2 text-amber-500 truncate"
                    >
                      {formatIDR(summary.totalSpent)}
                    </p>
                  </div>

                  {/* Sisa Saldo */}
                  <div
                    data-testid="remaining-balance-card"
                    className={`col-span-2 sm:col-span-1 p-4 sm:p-5 rounded-3xl border min-w-0 flex flex-col justify-start liquid-card-hover ${
                      isOverBudget
                        ? 'bg-rose-500/15 border-2 border-rose-500 shadow-lg shadow-rose-500/10'
                        : activeEvent.is_completed
                        ? 'bg-emerald-500/15 border-2 border-emerald-400'
                        : surfaceCard
                    }`}
                  >
                    <div className="min-h-[22px] flex items-center justify-between gap-1.5">
                      <p
                        data-testid="remaining-balance-label"
                        className={`text-xs font-semibold truncate ${
                          isOverBudget
                            ? 'text-rose-300'
                            : activeEvent.is_completed
                            ? 'text-emerald-300'
                            : mutedText
                        }`}
                      >
                        {activeEvent.is_completed ? 'Sisa Refund Kantor' : 'Sisa Saldo'}
                      </p>
                      {isOverBudget && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-rose-500/30 text-rose-200 border border-rose-400/40 shrink-0">
                          OVER-BUDGET
                        </span>
                      )}
                    </div>
                    <p
                      data-testid="remaining-balance-display"
                      className={`text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-2 truncate ${
                        isOverBudget ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {formatIDR(summary.remainingBalance)}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Real Side-by-Side Receipt Scanner & Verification Card */}
          {activeEvent.is_completed && formEventChoice !== '__NEW_EVENT__' ? (
            <div
              data-testid="petty-cash-event-completed-locked"
              className={`p-5 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${surfaceCard}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm md:text-base font-bold font-display">
                    Event &ldquo;{activeEvent.event_name || activeEvent.eventName}&rdquo; Telah Ditutup
                  </h2>
                  <p className={`text-xs ${mutedText}`}>
                    Input struk baru dikunci. Laporan Excel (.xlsx) &amp; PDF beserta foto struk tetap dapat diunduh kapan saja.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className={`p-4 md:p-6 rounded-2xl border space-y-4 ${surfaceCard}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-800/50 pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#00B4D8]">
                    Tesseract OCR (IND + ENG) · Auto-Contrast Thermal Scanner
                  </span>
                  <h2 className="text-base font-bold font-display mt-0.5">
                    Scan &amp; Verifikasi Struk Petty Cash
                  </h2>
                </div>

                {/* Camera & File Upload Triggers */}
                <div className="relative flex flex-wrap items-center gap-2">
                  <input
                    ref={cameraInputRef}
                    id="petty-cash-camera-input"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileSelected}
                    className="sr-only opacity-0 absolute w-px h-px pointer-events-none"
                  />
                  <input
                    ref={galleryInputRef}
                    id="petty-cash-receipt-file-input"
                    data-testid="petty-cash-receipt-file-input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelected}
                    className="sr-only opacity-0 absolute w-px h-px pointer-events-none"
                  />

                  <button
                    type="button"
                    disabled={isScanning || isSubmittingTransaction}
                    onClick={handleTriggerCameraCapture}
                    data-testid="petty-cash-camera-btn"
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Foto Kamera Struk</span>
                  </button>

                  <button
                    type="button"
                    disabled={isScanning || isSubmittingTransaction}
                    onClick={() => galleryInputRef.current?.click()}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                      isDark
                        ? 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <Upload className="w-4 h-4 text-[#00B4D8]" />
                    <span>Pilih Foto Galeri</span>
                  </button>

                  {receiptFile && (
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={() => void runOcrOnReceipt(receiptFile)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`}
                      />
                      <span>Scan Ulang OCR</span>
                    </button>
                  )}
                </div>
              </div>

              {/* OCR Progress Bar */}
              {isScanning && ocrProgress && (
                <div className="p-3 rounded-xl bg-[#00B4D8]/10 border border-[#00B4D8]/30 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#00B4D8] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                      {ocrProgress.statusLabel}
                    </span>
                    <span className="font-mono font-bold text-[#00B4D8]">
                      {ocrProgress.percent}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0277BD] to-[#00B4D8] transition-all duration-200"
                      style={{ width: `${ocrProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {scanSummaryMsg && !isScanning && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{scanSummaryMsg}</span>
                </div>
              )}

              {/* Side-by-Side Layout: Left = Original Receipt Image & Scanned Items | Right = Verification Inputs */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* LEFT COLUMN: Original Receipt Photo Preview + Extracted Item List */}
                <div className="lg:col-span-5 space-y-3">
                  <div
                    data-testid="petty-cash-uploaded-receipt-preview"
                    className={`rounded-xl border overflow-hidden flex flex-col items-center justify-center min-h-[240px] p-3 ${
                      isDark
                        ? 'bg-slate-950 border-slate-800'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    {receiptPreviewUrl ? (
                      <div className="w-full space-y-2">
                        <img
                          src={receiptPreviewUrl}
                          alt="Preview Struk Asli"
                          data-testid="petty-cash-form-preview-img"
                          onClick={() =>
                            onSelectReceiptPreview({
                              id: 'preview_draft',
                              eventId: activeEvent.eventId,
                              event_id: activeEvent.eventId,
                              eventName:
                                activeEvent.event_name || activeEvent.eventName,
                              involvedPersonnelIds: [],
                              involvedStaffIds: [],
                              involvedPersonnelNames: [],
                              merchant: merchant || 'Draft Struk',
                              date: receiptDate,
                              receipt_date: receiptDate,
                              amount: parsedAmountPreview,
                              category,
                              receiptLabel: receiptLabel || 'Struk.jpg',
                              receiptDataUrl: receiptPreviewUrl,
                              receipt_url: receiptPreviewUrl,
                              submittedBy: currentUser.email || currentUser.name,
                            })
                          }
                          className="max-h-72 w-full object-contain rounded-lg cursor-zoom-in bg-slate-950"
                        />
                        <div className="flex items-center justify-between text-[11px] px-1">
                          <span className={`truncate max-w-[200px] ${mutedText}`}>
                            {receiptLabel}
                          </span>
                          <span className="text-[#00B4D8] font-semibold">
                            Klik foto untuk perbesar
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center space-y-2 py-8 px-4">
                        <Receipt className="w-10 h-10 text-[#00B4D8] mx-auto opacity-75" />
                        <p className="text-xs font-semibold">
                          Belum Ada Foto Struk Dipilih
                        </p>
                        <p className={`text-[11px] max-w-xs mx-auto ${mutedText}`}>
                          Ambil foto struk belanja atau pilih dari galeri. Sistem
                          otomatis mempertajam gambar &amp; mengekstrak Merchant,
                          Tanggal, Item, Kategori, dan Total IDR.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Extracted Receipt Line Items & Raw Text Toggle */}
                  {(scannedItems.length > 0 || rawOcrText) && (
                    <div
                      className={`p-3 rounded-xl border space-y-2 text-xs ${
                        isDark
                          ? 'bg-slate-950/90 border-slate-800'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#00B4D8] flex items-center gap-1.5">
                          <ListChecks className="w-3.5 h-3.5" />
                          Rincian Item Terbaca ({scannedItems.length})
                        </span>
                        {rawOcrText && (
                          <button
                            type="button"
                            onClick={() => setShowRawOcr((v) => !v)}
                            className="text-[11px] font-semibold text-slate-400 hover:text-[#00B4D8]"
                          >
                            {showRawOcr ? 'Tutup Teks Mentah' : 'Lihat Teks OCR'}
                          </button>
                        )}
                      </div>

                      {scannedItems.length > 0 && (
                        <ul className="max-h-36 overflow-y-auto divide-y divide-slate-800/50 text-[11px]">
                          {scannedItems.map((it, idx) => (
                            <li
                              key={`${it.name}-${idx}`}
                              className="py-1 flex items-center justify-between gap-2"
                            >
                              <span className="truncate">{it.name}</span>
                              {it.amount ? (
                                <span className="font-mono text-emerald-400 shrink-0">
                                  {formatIDR(it.amount)}
                                </span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      )}

                      {showRawOcr && rawOcrText && (
                        <pre className="max-h-36 overflow-y-auto p-2 rounded bg-slate-900 text-[10px] font-mono text-slate-300 whitespace-pre-wrap">
                          {rawOcrText}
                        </pre>
                      )}
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN: Editable Verification Form */}
                <div className="lg:col-span-7 space-y-3.5 min-w-0 w-full">
                  {/* Nama Event Selector / Custom Event Input (Open for Exec, Finance, Admin, PM & PIC) */}
                  <div className="space-y-2 p-3 rounded-xl border border-[#00B4D8]/30 bg-[#00B4D8]/5">
                    <label
                      htmlFor="pc-form-event-select"
                      className="block text-xs font-semibold text-[#00B4D8]"
                    >
                      Nama Event Petty Cash *
                    </label>
                    <select
                      id="pc-form-event-select"
                      data-testid="pc-form-event-select"
                      value={formEventChoice}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormEventChoice(val);
                        if (val !== '__NEW_EVENT__' && val !== 'evt_none') {
                          onSelectEvent(val);
                        }
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-semibold border ${inputCls}`}
                    >
                      {visibleEvents
                        .filter((ev) => !ev.is_completed)
                        .map((ev) => (
                          <option key={ev.eventId} value={ev.eventId}>
                            {ev.event_name || ev.eventName}
                          </option>
                        ))}
                      <option value="__NEW_EVENT__">
                        + Input Nama Event Baru...
                      </option>
                    </select>

                    {(formEventChoice === '__NEW_EVENT__' ||
                      visibleEvents.filter((ev) => !ev.is_completed).length === 0) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        <div>
                          <label
                            htmlFor="pc-custom-event-name-input"
                            className="block text-[11px] font-semibold mb-1"
                          >
                            Ketik Nama Event Baru *
                          </label>
                          <input
                            id="pc-custom-event-name-input"
                            data-testid="pc-custom-event-name-input"
                            type="text"
                            required
                            value={customEventName}
                            onChange={(e) => setCustomEventName(e.target.value)}
                            placeholder="Contoh: Roadshow Event Surabaya"
                            className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="pc-custom-event-budget-input"
                            className="block text-[11px] font-semibold mb-1"
                          >
                            Plafon Dana Event (Opsional, IDR)
                          </label>
                          <input
                            id="pc-custom-event-budget-input"
                            data-testid="pc-custom-event-budget-input"
                            type="text"
                            inputMode="numeric"
                            value={customEventBudget}
                            onChange={(e) =>
                              setCustomEventBudget(formatThousandsWithDots(e.target.value))
                            }
                            placeholder="Contoh: 10.000.000"
                            className={`w-full px-3 py-2 rounded-lg text-xs font-mono border ${inputCls}`}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="pc-merchant-input"
                      className="block text-xs font-semibold mb-1"
                    >
                      Nama Merchant / Toko *
                    </label>
                    <input
                      id="pc-merchant-input"
                      type="text"
                      required
                      value={merchant}
                      onChange={(e) => setMerchant(e.target.value)}
                      placeholder="Contoh: Indomaret / SPBU Pertamina / ACE Hardware"
                      className={`w-full px-3 py-2.5 rounded-lg text-xs border ${inputCls}`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0 w-full">
                    <div className="min-w-0 w-full overflow-hidden">
                      <label
                        htmlFor="pc-date-input"
                        className="block text-xs font-semibold mb-1"
                      >
                        Tanggal Struk *
                      </label>
                      <input
                        id="pc-date-input"
                        type="date"
                        required
                        value={receiptDate}
                        onChange={(e) => setReceiptDate(e.target.value)}
                        className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2.5 rounded-lg text-xs font-mono border ${inputCls}`}
                      />
                      {receiptDate && (
                        <p className="text-[11px] font-medium text-[#00B4D8] mt-1">
                          {formatIndonesianDateWithDay(receiptDate, 'full')}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="pc-amount-input"
                          className="block text-xs font-semibold"
                        >
                          Total Nominal (IDR) *
                        </label>
                        {parsedAmountPreview > 0 && (
                          <span className="text-[11px] font-mono font-bold text-emerald-400">
                            {formatIDR(parsedAmountPreview)}
                          </span>
                        )}
                      </div>
                      <input
                        id="pc-amount-input"
                        type="text"
                        inputMode="numeric"
                        required
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        placeholder="Contoh: 150000 atau 150.000"
                        className={`w-full px-3 py-2.5 rounded-lg text-xs font-mono border ${inputCls}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="pc-category-select"
                      className="block text-xs font-semibold mb-1"
                    >
                      Kategori Pengeluaran (Auto-Kategori OCR) *
                    </label>
                    <select
                      id="pc-category-select"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={`w-full px-3 py-2.5 rounded-lg text-xs font-semibold border ${inputCls}`}
                    >
                      {PETTY_CASH_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {formError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmittingTransaction || isScanning}
                    data-testid="save-petty-cash-expense-btn"
                    className="w-full py-3 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 shadow-md cursor-pointer"
                  >
                    {isSubmittingTransaction
                      ? 'Mengunggah Foto Struk & Menyimpan Transaksi...'
                      : 'Simpan Transaksi ke Petty Cash Event'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Transactions History Table (`public.pc_transactions`) — Collapsible Accordion */}
          <div className={`rounded-3xl border min-w-0 overflow-hidden liquid-spring ${surfaceCard}`}>
            <button
              type="button"
              onClick={() => setIsTxListExpanded((prev) => !prev)}
              data-testid="petty-cash-tx-accordion-toggle"
              className="w-full p-4 md:px-6 md:py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-800/15 liquid-spring cursor-pointer"
            >
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold font-display">
                  Daftar Transaksi Petty Cash ({activeExpenses.length} Struk)
                </h2>
                <p className={`text-xs truncate ${mutedText}`}>
                  Event: <strong>{activeEvent.event_name || activeEvent.eventName}</strong> · Total:{' '}
                  <strong className="font-mono text-amber-400">
                    {formatIDR(summary.totalSpent)}
                  </strong>
                </p>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-[#00B4D8] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isTxListExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>

            <div
              className="liquid-accordion-grid"
              data-open={isTxListExpanded ? 'true' : 'false'}
            >
              <div className="liquid-accordion-inner">
                <div className="px-4 pb-4 md:px-6 md:pb-6 pt-2 border-t border-slate-800/40">
                {activeExpenses.length === 0 ? (
                  <div
                    data-testid="petty-cash-empty-blank-slate"
                    className="my-3 p-6 rounded-2xl border border-dashed border-slate-700/60 text-center space-y-2"
                  >
                    <Receipt className="w-8 h-8 text-[#00B4D8] mx-auto opacity-80" />
                    <p className="text-sm font-bold font-display">
                      Belum Ada Transaksi Tercatat
                    </p>
                    <p className={`text-xs max-w-md mx-auto ${mutedText}`}>
                      Gunakan fitur <strong>Foto Kamera Struk</strong> atau{' '}
                      <strong>Pilih Foto Galeri</strong> di atas untuk memindai dan
                      menyimpan pengeluaran pertama event ini.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Mobile Card List (< 768px) — Zero Horizontal Scroll */}
                    <div className="md:hidden space-y-2.5">
                      {activeExpenses.map((exp) => {
                        const imgUrl = exp.receipt_url || exp.receiptDataUrl || '';
                        return (
                          <div
                            key={`mob_${exp.id}`}
                            onClick={() => onSelectReceiptPreview(exp)}
                            className={`p-3.5 rounded-2xl border space-y-2 cursor-pointer ${
                              isDark
                                ? 'bg-slate-950/75 border-slate-800'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-bold truncate">{exp.merchant}</p>
                                <p className="text-[11px] font-mono text-[#00B4D8]">
                                  {formatIndonesianDateWithDay(
                                    exp.receipt_date || exp.date,
                                    'short'
                                  )}
                                </p>
                              </div>
                              <p className="text-sm font-bold font-mono text-amber-400 shrink-0">
                                {formatIDR(exp.amount)}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="px-2 py-0.5 rounded-full bg-[#00B4D8]/15 text-[#00B4D8]">
                                {exp.category}
                              </span>
                              <span className={`truncate ${mutedText}`}>
                                {exp.submitted_by || exp.submittedBy}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/40">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                                <Eye className="w-3.5 h-3.5" />
                                <span>Lihat Struk</span>
                              </span>
                              {hasFullAccess && (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(ev) => openEditModal(exp, ev)}
                                    className="p-1.5 rounded-lg bg-slate-800 text-sky-400"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingTxId === exp.id}
                                    onClick={(ev) => void handleConfirmDelete(exp, ev)}
                                    className="p-1.5 rounded-lg bg-slate-800 text-rose-400"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Table (>= 768px) */}
                    <div className="hidden md:block overflow-x-auto w-full">
                      <table
                        data-testid="petty-cash-table"
                        className="w-full text-left border-collapse text-xs min-w-[680px]"
                      >
                        <thead>
                          <tr
                            className={`border-b ${
                              isDark
                                ? 'border-slate-800 text-slate-400'
                                : 'border-slate-200 text-slate-600'
                            }`}
                          >
                            <th className="py-2.5 px-2.5 font-semibold">Tanggal</th>
                            <th className="py-2.5 px-2.5 font-semibold">
                              Merchant &amp; Kategori
                            </th>
                            <th className="py-2.5 px-2.5 font-semibold">
                              Diinput Oleh
                            </th>
                            <th className="py-2.5 px-2.5 font-semibold text-right">
                              Nominal (IDR)
                            </th>
                            <th className="py-2.5 px-2.5 font-semibold">
                              Foto Struk Asli
                            </th>
                            {hasFullAccess && (
                              <th className="py-2.5 px-2.5 font-semibold text-right">
                                Aksi Admin
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/40">
                          {activeExpenses.map((exp) => {
                            const imgUrl = exp.receipt_url || exp.receiptDataUrl || '';
                            return (
                              <tr
                                key={exp.id}
                                data-testid={`petty-cash-row-${exp.id}`}
                                onClick={() => onSelectReceiptPreview(exp)}
                                className="cursor-pointer hover:bg-slate-800/30 transition-colors"
                              >
                                <td className="py-2.5 px-2.5 font-mono tabular-nums whitespace-nowrap">
                                  {formatIndonesianDateWithDay(
                                    exp.receipt_date || exp.date,
                                    'short'
                                  )}
                                </td>
                                <td className="py-2.5 px-2.5">
                                  <p className="font-semibold">{exp.merchant}</p>
                                  <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-medium bg-[#00B4D8]/15 text-[#00B4D8]">
                                    {exp.category}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2.5 font-mono text-[11px] text-slate-400">
                                  {exp.submitted_by || exp.submittedBy}
                                </td>
                                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-bold text-[#00B4D8] whitespace-nowrap">
                                  {formatIDR(exp.amount)}
                                </td>
                                <td className="py-2.5 px-2.5">
                                  <div className="flex items-center gap-2">
                                    {imgUrl ? (
                                      <img
                                        src={imgUrl}
                                        alt={exp.merchant}
                                        referrerPolicy="no-referrer"
                                        className="w-11 h-9 object-cover rounded border border-slate-700 shrink-0"
                                      />
                                    ) : (
                                      <Receipt className="w-4 h-4 text-[#00B4D8] shrink-0" />
                                    )}
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:underline">
                                      <Eye className="w-3.5 h-3.5" />
                                      Lihat Struk
                                    </span>
                                    {imgUrl.startsWith('http') && (
                                      <a
                                        href={imgUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(ev) => ev.stopPropagation()}
                                        title="Buka foto asli di tab baru"
                                        className="p-1 rounded text-slate-400 hover:text-[#00B4D8]"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                      </a>
                                    )}
                                  </div>
                                </td>
                                {hasFullAccess && (
                                  <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={(ev) => openEditModal(exp, ev)}
                                        title="Edit Transaksi"
                                        className="p-1.5 rounded-lg bg-slate-800 text-sky-400 hover:bg-slate-700"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={deletingTxId === exp.id}
                                        onClick={(ev) => void handleConfirmDelete(exp, ev)}
                                        title="Hapus Transaksi"
                                        className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-500/20 disabled:opacity-50"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
                </div>
              </div>
            </div>
          </div>

          {/* Panel In-App Buku Kas (Debit & Kredit) — Terbuka untuk Role Finance/Exec/Digital & Seluruh Personel Diotorisasi Event */}
          {(canViewLedger || hasFullAccess || isAuthorizedForActiveEvent) &&
            activeEvent.eventId !== 'evt_none' && (
            <div
              data-testid="petty-cash-buku-kas-panel"
              className={`rounded-3xl border overflow-hidden liquid-spring ${surfaceCard}`}
            >
              <button
                type="button"
                onClick={() => setIsBukuKasExpanded((prev) => !prev)}
                data-testid="petty-cash-bukukas-accordion-toggle"
                className="w-full px-4 py-4 md:px-6 flex items-center justify-between gap-3 text-left hover:bg-slate-800/15 liquid-spring cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                    Audit Realisasi Dana Event · Debit &amp; Kredit
                  </span>
                  <h3 className="text-sm sm:text-base font-bold font-display truncate">
                    Buku Kas (Debit &amp; Kredit) — {activeEvent.event_name || activeEvent.eventName}
                  </h3>
                  <p className={`text-xs font-mono ${mutedText}`}>
                    Masuk: <strong className="text-emerald-400">{formatIDR(summary.approvedBudget)}</strong> · Keluar:{' '}
                    <strong className="text-rose-400">{formatIDR(summary.totalSpent)}</strong> · Saldo:{' '}
                    <strong className="text-[#00B4D8]">{formatIDR(summary.remainingBalance)}</strong>
                  </p>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-[#00B4D8] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isBukuKasExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <div
                className="liquid-accordion-grid"
                data-open={isBukuKasExpanded ? 'true' : 'false'}
              >
                <div className="liquid-accordion-inner">
                  {(() => {
                  const topUps = Array.isArray(activeEvent.topUpHistory)
                    ? activeEvent.topUpHistory
                    : [];
                  const totalTopUpAmt = topUps.reduce(
                    (sum, item) => sum + (Number(item.amount) || 0),
                    0
                  );
                  const initialPlafon = Math.max(
                    0,
                    summary.approvedBudget - totalTopUpAmt
                  );
                  const sortedExpenses = [...activeExpenses].sort((a, b) =>
                    (a.receipt_date || a.date || '').localeCompare(
                      b.receipt_date || b.date || ''
                    )
                  );

                  type LedgerRow = {
                    id: string;
                    tanggal: string;
                    rincian: string;
                    masuk: number | null;
                    keluar: number | null;
                    saldo: number;
                    topUpEntry?: PettyCashTopUpEntry;
                  };

                  const rows: LedgerRow[] = [];
                  let runningSaldo = 0;

                  runningSaldo += initialPlafon;
                  rows.push({
                    id: 'ledger_init',
                    tanggal: activeEvent.dateRange || '-',
                    rincian: 'Plafon Dana Awal Event (Approved Budget)',
                    masuk: initialPlafon,
                    keluar: null,
                    saldo: runningSaldo,
                  });

                  topUps.forEach((entry, idx) => {
                    const amt = Number(entry.amount) || 0;
                    runningSaldo += amt;
                    const dt = (entry.created_at || entry.addedAt || '').slice(0, 10) || '-';
                    const actor =
                      entry.addedByName || entry.added_by || entry.addedByEmail || '-';
                    rows.push({
                      id: `ledger_topup_${entry.id || idx}`,
                      tanggal: formatIndonesianDateWithDay(dt, 'short'),
                      rincian: `Penambahan Budget (${actor})${
                        entry.note ? ` — ${entry.note}` : ''
                      }`,
                      masuk: amt,
                      keluar: null,
                      saldo: runningSaldo,
                      topUpEntry: entry,
                    });
                  });

                  sortedExpenses.forEach((tx) => {
                    const amt = Number(tx.amount) || 0;
                    runningSaldo -= amt;
                    rows.push({
                      id: `ledger_tx_${tx.id}`,
                      tanggal: formatIndonesianDateWithDay(
                        tx.receipt_date || tx.date,
                        'short'
                      ),
                      rincian: `${tx.merchant}${tx.category ? ` (${tx.category})` : ''}`,
                      masuk: null,
                      keluar: amt,
                      saldo: runningSaldo,
                    });
                  });

                  const finalSaldo = summary.approvedBudget - summary.totalSpent;

                  return (
                    <div className="border-t border-slate-800/40 liquid-enter">
                      {/* Mobile Card List (< 768px) */}
                      <div className="md:hidden p-3.5 space-y-2">
                        {rows.map((row) => (
                          <div
                            key={`mob_${row.id}`}
                            className={`p-3 rounded-2xl border text-xs space-y-1 ${
                              isDark
                                ? 'bg-slate-950/70 border-slate-800'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] text-[#00B4D8]">
                                {row.tanggal}
                              </span>
                              <span
                                className={`font-mono font-bold ${
                                  row.masuk !== null
                                    ? 'text-emerald-400'
                                    : 'text-rose-400'
                                }`}
                              >
                                {row.masuk !== null
                                  ? `+${formatIDR(row.masuk)}`
                                  : `-${formatIDR(row.keluar || 0)}`}
                              </span>
                            </div>
                            <p className="font-semibold">{row.rincian}</p>
                            <div className="flex items-center justify-between gap-2">
                              <p className={`text-[11px] font-mono ${mutedText}`}>
                                Saldo: <strong>{formatIDR(row.saldo)}</strong>
                              </p>
                              {row.topUpEntry &&
                                canManageTopUpEntry(row.topUpEntry) &&
                                !activeEvent.is_completed &&
                                (onEditTopUpEntry || onDeleteTopUpEntry) && (
                                  <div className="flex items-center gap-1.5">
                                    {onEditTopUpEntry && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleOpenEditTopUpModal(row.topUpEntry!)
                                        }
                                        className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-[#00B4D8]/15 text-[#00B4D8] inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Pencil className="w-3 h-3" />
                                        <span>Edit</span>
                                      </button>
                                    )}
                                    {onDeleteTopUpEntry && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleConfirmDeleteTopUp(
                                            row.topUpEntry!
                                          )
                                        }
                                        className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-rose-500/15 text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>Hapus</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                            </div>
                          </div>
                        ))}
                        <div className="p-3 rounded-2xl border border-[#00B4D8]/40 bg-[#00B4D8]/10 text-xs flex items-center justify-between font-bold">
                          <span>SALDO AKHIR</span>
                          <span className="font-mono text-[#00B4D8]">
                            {formatIDR(finalSaldo)}
                          </span>
                        </div>
                      </div>

                      {/* Desktop Table (>= 768px) */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead
                            className={
                              isDark
                                ? 'bg-slate-950/70 text-slate-300'
                                : 'bg-slate-100 text-slate-700'
                            }
                          >
                            <tr>
                              <th className="py-2.5 px-3 whitespace-nowrap">Tanggal</th>
                              <th className="py-2.5 px-3">Rincian Pemakaian</th>
                              <th className="py-2.5 px-3 text-right whitespace-nowrap text-emerald-400">
                                Uang Masuk
                              </th>
                              <th className="py-2.5 px-3 text-right whitespace-nowrap text-rose-400">
                                Uang Keluar
                              </th>
                              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                                Saldo
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/40">
                            {rows.map((row) => (
                              <tr
                                key={row.id}
                                className={
                                  isDark
                                    ? 'hover:bg-slate-950/40'
                                    : 'hover:bg-slate-50'
                                }
                              >
                                <td className="py-2 px-3 font-mono whitespace-nowrap">
                                  {row.tanggal}
                                </td>
                                <td className="py-2 px-3 min-w-[200px]">
                                  <div className="flex items-center justify-between gap-2">
                                    <span>{row.rincian}</span>
                                    {row.topUpEntry &&
                                      canManageTopUpEntry(row.topUpEntry) &&
                                      !activeEvent.is_completed &&
                                      (onEditTopUpEntry || onDeleteTopUpEntry) && (
                                        <span className="inline-flex items-center gap-1 shrink-0">
                                          {onEditTopUpEntry && (
                                            <button
                                              type="button"
                                              data-testid={`edit-topup-btn-${row.topUpEntry.id}`}
                                              onClick={() =>
                                                handleOpenEditTopUpModal(row.topUpEntry!)
                                              }
                                              className="p-1 rounded bg-[#00B4D8]/15 text-[#00B4D8] hover:bg-[#00B4D8]/25 cursor-pointer"
                                              title="Edit Tambahan Budget"
                                            >
                                              <Pencil className="w-3 h-3" />
                                            </button>
                                          )}
                                          {onDeleteTopUpEntry && (
                                            <button
                                              type="button"
                                              data-testid={`delete-topup-btn-${row.topUpEntry.id}`}
                                              onClick={() =>
                                                void handleConfirmDeleteTopUp(
                                                  row.topUpEntry!
                                                )
                                              }
                                              className="p-1 rounded bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                                              title="Hapus Tambahan Budget"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          )}
                                        </span>
                                      )}
                                  </div>
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-semibold text-emerald-400 whitespace-nowrap">
                                  {row.masuk !== null ? formatIDR(row.masuk) : '-'}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-semibold text-rose-400 whitespace-nowrap">
                                  {row.keluar !== null ? formatIDR(row.keluar) : '-'}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-bold whitespace-nowrap">
                                  {formatIDR(row.saldo)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr
                              className={`border-t-2 border-[#00B4D8]/40 font-bold ${
                                isDark ? 'bg-slate-950/80' : 'bg-slate-100'
                              }`}
                            >
                              <td colSpan={2} className="py-3 px-3 uppercase tracking-wide">
                                TOTAL
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-emerald-400 whitespace-nowrap">
                                {formatIDR(summary.approvedBudget)}
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-rose-400 whitespace-nowrap">
                                {formatIDR(summary.totalSpent)}
                              </td>
                              <td
                                className={`py-3 px-3 text-right font-mono whitespace-nowrap ${
                                  finalSaldo < 0 ? 'text-rose-400' : 'text-[#00B4D8]'
                                }`}
                              >
                                {formatIDR(finalSaldo)}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  );
                })()}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Edit Transaction Modal (Super Approver Only) */}
      {editingTx && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveEdit}
            className={`w-[calc(100vw-2rem)] sm:w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${surfaceCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold font-display text-[#00B4D8]">
                Edit Transaksi Petty Cash
              </h3>
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Nama Merchant / Toko *
              </label>
              <input
                type="text"
                required
                value={editMerchant}
                onChange={(e) => setEditMerchant(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0 w-full">
              <div className="min-w-0 w-full overflow-hidden">
                <label className="block text-xs font-semibold mb-1">
                  Tanggal Struk *
                </label>
                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2 rounded-lg text-xs font-mono border ${inputCls}`}
                />
                {editDate && (
                  <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                    {formatIndonesianDateWithDay(editDate, 'full')}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nominal (IDR) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={editAmount}
                  onChange={(e) => setEditAmount(formatThousandsWithDots(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg text-xs font-mono border ${inputCls}`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Kategori *
              </label>
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
              >
                {PETTY_CASH_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                {!PETTY_CASH_CATEGORIES.includes(editCategory as any) && (
                  <option value={editCategory}>{editCategory}</option>
                )}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50"
              >
                {isSavingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Top-Up / Tambah Budget Modal */}
      {showTopUpModal && (
        <div
          data-testid="topup-budget-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleSubmitTopUpBudget}
            className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${surfaceCard}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#00B4D8]">
                  Penambahan Plafon Event
                </span>
                <h3 className="text-base font-bold font-display">
                  Tambah Budget Petty Cash
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTopUpModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={`p-3 rounded-xl border text-xs space-y-1 ${
                isDark
                  ? 'bg-slate-950/70 border-slate-800'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <p className="font-semibold text-[#00B4D8]">
                {activeEvent.event_name || activeEvent.eventName}
              </p>
              <div className="flex items-center justify-between text-[11px]">
                <span className={mutedText}>Plafon Saat Ini:</span>
                <span className="font-mono font-semibold">
                  {formatIDR(summary.approvedBudget)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className={mutedText}>Sisa Saldo Saat Ini:</span>
                <span
                  className={`font-mono font-semibold ${
                    summary.remainingBalance < 0 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {formatIDR(summary.remainingBalance)}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="pc-topup-amount-input"
                className="block text-xs font-semibold mb-1"
              >
                Nominal Tambahan Budget (IDR) *
              </label>
              <input
                id="pc-topup-amount-input"
                data-testid="pc-topup-amount-input"
                type="text"
                inputMode="numeric"
                required
                value={topUpAmountInput}
                onChange={(e) =>
                  setTopUpAmountInput(formatThousandsWithDots(e.target.value))
                }
                placeholder="Contoh: 3.100.000"
                className={`w-full px-3 py-2.5 rounded-lg text-xs font-mono border ${inputCls}`}
              />
              {parseIdrCurrencyAmount(topUpAmountInput) > 0 && (
                <p className="text-[11px] text-[#00B4D8] font-mono mt-1">
                  Plafon Baru:{' '}
                  <strong>
                    {formatIDR(
                      summary.approvedBudget +
                        parseIdrCurrencyAmount(topUpAmountInput)
                    )}
                  </strong>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="pc-topup-note-input"
                className="block text-xs font-semibold mb-1"
              >
                Catatan / Keterangan (Opsional)
              </label>
              <input
                id="pc-topup-note-input"
                data-testid="pc-topup-note-input"
                type="text"
                value={topUpNoteInput}
                onChange={(e) => setTopUpNoteInput(e.target.value)}
                placeholder="Misal: Top-up tahap 2 dari Finance"
                className={`w-full px-3 py-2.5 rounded-lg text-xs border ${inputCls}`}
              />
            </div>

            {topUpError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                {topUpError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowTopUpModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isToppingUpBudget}
                data-testid="submit-topup-budget-btn"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {isToppingUpBudget ? 'Menyimpan...' : 'Simpan Tambahan Budget'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inline Top-Up Success Banner */}
      {topUpSuccessMsg && (
        <div
          data-testid="petty-cash-topup-success-banner"
          className="p-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 text-xs flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{topUpSuccessMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setTopUpSuccessMsg('')}
            className="p-1 rounded-lg hover:bg-emerald-500/20 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Modal: Edit Riwayat Tambahan Budget */}
      {editingTopUpEntry && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="edit-topup-budget-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveEditedTopUp}
            className={`w-[calc(100vw-2rem)] sm:w-full max-w-md rounded-3xl p-5 space-y-4 border shadow-2xl ${surfaceCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/40 pb-3">
              <div className="flex items-center gap-2 text-[#00B4D8]">
                <Pencil className="w-4 h-4" />
                <h3 className="text-base font-bold font-display">
                  Edit Riwayat Tambah Budget
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingTopUpEntry(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Nominal Tambahan Budget (IDR) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={editTopUpAmount}
                onChange={(e) =>
                  setEditTopUpAmount(formatThousandsWithDots(e.target.value))
                }
                placeholder="Contoh: 1.500.000"
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-mono border ${inputCls}`}
              />
            </div>

            <div className="min-w-0 overflow-hidden">
              <label className="block text-xs font-semibold mb-1">
                Tanggal *
              </label>
              <input
                type="date"
                required
                value={editTopUpDate}
                onChange={(e) => setEditTopUpDate(e.target.value)}
                className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2.5 rounded-xl text-xs font-mono border ${inputCls}`}
              />
              {editTopUpDate && (
                <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                  {formatIndonesianDateWithDay(editTopUpDate, 'full')}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Catatan / Keterangan
              </label>
              <input
                type="text"
                value={editTopUpNote}
                onChange={(e) => setEditTopUpNote(e.target.value)}
                placeholder="Keterangan tambahan dana..."
                className={`w-full px-3 py-2.5 rounded-xl text-xs border ${inputCls}`}
              />
            </div>

            {editTopUpError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {editTopUpError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingTopUpEntry(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSavingTopUpEdit}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {isSavingTopUpEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
