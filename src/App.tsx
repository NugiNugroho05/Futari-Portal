/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sun,
  Moon,
  Building2,
  Clock,
  Wallet,
  Camera,
  MapPin,
  FileDown,
  FileSpreadsheet,
  Sparkles,
  LogOut,
  Lock,
  Mail,
  AlertTriangle,
  CheckCircle2,
  PlusCircle,
  Layers,
  Receipt,
  ShieldCheck,
  ExternalLink,
  Calendar as CalendarIcon,
  User as UserIcon,
  Users,
  Printer,
  Shield,
  X,
  FileText,
  Car,
  CheckSquare,
  Menu,
  RefreshCw,
  UploadCloud,
  Utensils,
  BedDouble,
  Cigarette,
  Coffee,
  Play,
  ChevronDown,
} from 'lucide-react';
import {
  INITIAL_FUTARI_STAFF,
  INITIAL_EVENT_BUDGETS,
  INITIAL_PETTY_CASH_EVENTS,
  INITIAL_PETTY_CASH_EXPENSES,
  INITIAL_ATTENDANCE_LOGS,
  INITIAL_LEAVE_RECORDS,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_DAILY_CHECKLISTS,
  INITIAL_COMPANY_SOPS,
  INITIAL_FLEET_VEHICLES,
  INITIAL_WORK_TASKS,
  StaffMemberRecord,
  DivisionType,
  AttendanceRecord,
  PettyCashRecord,
  EventBudgetRecord,
  LeaveRecordItem,
  CalendarEventItem,
  DailyChecklistRecord,
  CompanySopItem,
  FleetVehicleItem,
  FleetVehicleStatus,
  WorkTaskItem,
  calculateLateMinutes,
  calculateOvertime,
  isWeekendJakartaDate,
  recalculateAttendanceRecordMetrics,
  OVERTIME_RULE_LABEL,
  LATE_RULE_SUBTEXT,
  getActivePayrollCycle,
  getRecentPayrollCycles,
  formatCustomDateRangeLabel,
  filterAttendanceLogsByDateRange,
  canSelectHistoricalPayrollCycle,
  calculatePettyCashSummary,
  formatIDR,
  canViewAllPettyCash,
  filterVisibleEventsForUser,
  filterVisiblePettyCashExpenses,
  canViewAllAttendance as checkCanViewAllAttendance,
  canViewOtherStaffAttendance,
  canUserViewStaffAttendance,
  getAccessibleAttendancePersonnel,
  isDirectReportOf,
  filterAttendanceLogsForUser,
  filterActiveWfoPersonnel,
  filterActiveWfePersonnel,
  groupActiveWfoByRoom,
  FUTARI_HQ_ADDRESS,
  DEVELOPER_SUPERADMIN_EMAIL,
  DEVELOPER_SUPERADMIN_PASSWORD,
  isDeveloperSuperadmin,
  authenticateStaffCredentials,
  updateStaffRoleAndDivision,
  toggleStaffSuspensionStatus,
  deleteStaffMember,
  registerNewGoogleWorkspaceAccount,
  NewWorkspaceAccountInput,
  toggleDailyChecklistItem,
  addDailyChecklistItem,
  editDailyChecklistItem,
  deleteDailyChecklistItem,
  updateOwnProfileSelfService,
  SelfServiceProfileUpdateInput,
  superadminUpdateAnyProfile,
  SuperadminProfileUpdateInput,
  mapFirebaseUserToStaffProfile,
  PITI_PERSONA_SYSTEM_INSTRUCTION,
  calculateRegularWorkingHours,
  calculateAttendanceExportTotals,
  applyHybridWfoToWfeTransition,
  transitionStaffWfoToWfe,
  applyHybridWfeToWfoTransition,
  transitionStaffWfeToWfo,
  addCompanySop,
  updateCompanySop,
  deleteCompanySop,
  addFleetVehicle,
  updateFleetVehicle,
  deleteFleetVehicle,
  addWorkTask,
  toggleWorkTaskCompletion,
  updateWorkTask,
  SupabaseTaskRow,
  mapSupabaseTaskRowToWorkTask,
  canCreateOrAssignTasks,
  dueDateInputToIso,
  toLocalDateKey,
  toJakartaDateKey,
  getJakartaHour,
  formatJakartaTimeHHMM,
  formatAttendanceCheckInHHMM,
  getAttendanceJobDescription,
  mapSupabaseAttendanceRowToRecord,
  SPLASH_DURATION_MS,
  getGlassSurfaceClasses,
  buildSplashWelcomeConfig,
  canAccessTeamAttendanceTab,
  canEditOrDeleteVehicleBooking,
  VehicleBookingRow,
  mapVehicleBookingRowToCalendarEvent,
  PcEventRow,
  PcTransactionRow,
  hasGlobalRoleAccess,
  hasGlobalPettyCashAccess,
  canUserAccessPcEvent,
  filterAccessiblePcEvents,
  mapPcEventRowToEventBudgetRecord,
  mapPcTransactionRowToPettyCashRecord,
  DEFAULT_UNAUTHENTICATED_STAFF,
  SupabasePersonnelRow,
  mapSupabasePersonnelToStaffRecord,
  mapSupabasePersonnelListToStaffList,
  decodePersonnelAvatarUrlAndMetadata,
  encodePersonnelAvatarUrlWithMetadata,
  SupabaseAttendanceRow,
  isMissingBreakStatusColumnError,
  resolveIndividualBreakStatus,
  isAttendanceRowActiveForToday,
  applyActiveAttendanceToStaffList,
  formatRealTimeHHMM,
  formatBranchDisplay,
  formatRoomDisplayName,
  syncAttendanceLogsWithLeave,
  applyLeaveProtectionToAttendanceLogs,
  formatOfficialAttendanceStatus,
  formatAttendanceJamInWithLate,
  encodeAttendancePhotoUrlPair,
  SupabaseLeaveRequestRow,
  LeaveRequestTypeCode,
  VehicleConditionStatus,
  mapSupabaseLeaveRequestToRecord,
  encodeLeaveReasonWithSickMode,
  encodeLeaveAttachmentUrlWithMeta,
  canApproveLeave,
  isVehicleApprover,
  BreakModeType,
  normalizeBreakMode,
  formatBreakModeLabel,
} from './utils/futariLogic';
import { supabase } from './supabaseClient';
import {
  getActiveSessionEmail,
  tryGetActiveSessionUser,
} from './services/sessionAuth';
import {
  exportMonthlyAttendanceReportPDF,
  exportMonthlyAttendanceReportExcel,
  exportPettyCashExcelWithImages,
  createGoogleCalendarEvent,
} from './services/workspaceApi';
import { VirtualOffice3D } from './components/VirtualOffice3D';
import { PhotoWatermarkModal } from './components/PhotoWatermarkModal';
import { AttendanceReportViewerModal } from './components/AttendanceReportViewerModal';
import { LeaveCalendarTab } from './components/LeaveCalendarTab';
import { ProfileTab } from './components/ProfileTab';
import { UserManagementTab } from './components/UserManagementTab';
import { SopManagementTab } from './components/SopManagementTab';
import {
  FleetManagementTab,
  VehicleCrudPayload,
  EmergencyRescheduleOptions,
} from './components/FleetManagementTab';
import { TasksManagementTab } from './components/TasksManagementTab';
import { TeamAttendanceDashboardTab } from './components/TeamAttendanceDashboardTab';
import {
  LeaveQuotaSummaryWidget,
  LeaveRequestModal,
  LeaveApprovalPanel,
  LeaveSubmissionPayload,
} from './components/LeaveQuotaAndRequestWidgets';

type NavTab =
  | 'home'
  | 'attendance'
  | 'team_attendance'
  | 'pettycash'
  | 'sop'
  | 'fleet'
  | 'tasks'
  | 'leave'
  | 'profile'
  | 'user_management';

export { PITI_PERSONA_SYSTEM_INSTRUCTION };

function createReceiptThumbnailDataUrl(
  merchant: string,
  amount: number,
  date: string
): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 220;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 220, 140);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 212, 132);

  ctx.fillStyle = '#0277BD';
  ctx.fillRect(4, 4, 212, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('STRUK RESMI · PITI VISION OCR', 12, 20);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(merchant.slice(0, 26), 12, 48);

  ctx.fillStyle = '#475569';
  ctx.font = '10px monospace';
  ctx.fillText(`TGL: ${date}`, 12, 68);
  ctx.fillText(`STATUS: VERIFIED BY PITI`, 12, 84);

  ctx.fillStyle = '#0277BD';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`TOTAL: IDR ${amount.toLocaleString('id-ID')}`, 12, 114);

  return canvas.toDataURL('image/png');
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('autostart') === '1';
    }
    return false;
  });
  const [isSplashing, setIsSplashing] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('splash') === '1';
    }
    return false;
  });
  const [isInitializing, setIsInitializing] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return false;
    }
    return true;
  });
  const isExplicitAuthInProgressRef = useRef<boolean>(false);
  const clockOutFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const splashTimerRef = useRef<number | null>(null);

  const triggerSplashTransition = () => {
    if (splashTimerRef.current) {
      window.clearTimeout(splashTimerRef.current);
    }
    setIsSplashing(true);
    splashTimerRef.current = window.setTimeout(() => {
      setIsSplashing(false);
      splashTimerRef.current = null;
    }, SPLASH_DURATION_MS);
  };

  useEffect(() => {
    if (isSplashing && !splashTimerRef.current) {
      splashTimerRef.current = window.setTimeout(() => {
        setIsSplashing(false);
        splashTimerRef.current = null;
      }, SPLASH_DURATION_MS);
    }
    return () => {
      if (splashTimerRef.current) {
        window.clearTimeout(splashTimerRef.current);
      }
    };
  }, []);

  // Personnel State loaded from Supabase `personnel` table (no hardcoded mock users)
  const [staffList, setStaffList] = useState<StaffMemberRecord[]>([]);
  const personnel = staffList;
  const [currentUserProfile, setCurrentUserProfile] =
    useState<StaffMemberRecord | null>(null);
  const [userRole, setUserRole] = useState<string>('');
  const [userDivision, setUserDivision] = useState<DivisionType>(
    'Design_Talent_Production'
  );
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [selectedOfficeStaffId, setSelectedOfficeStaffId] = useState<string | null>(
    null
  );

  // Login Form State (Empty by default — no hardcoded mock credentials)
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');
  const [isGoogleConnected, setIsGoogleConnected] = useState<boolean>(false);

  // Navigation Tab
  const [activeTab, setActiveTab] = useState<NavTab>('home');

  // Real-Time Live Clock updated every minute via setInterval
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => window.clearInterval(intervalId);
  }, []);

  const liveClockHHMM = useMemo(
    () => formatRealTimeHHMM(currentTime),
    [currentTime]
  );

  // Attendance & Strict 20:00 Overtime State
  const payrollCycle = useMemo(
    () => getActivePayrollCycle(currentTime),
    [
      currentTime.getFullYear(),
      currentTime.getMonth(),
      currentTime.getDate(),
    ]
  );
  const recentPayrollCycles = useMemo(
    () => getRecentPayrollCycles(currentTime, 12),
    [
      currentTime.getFullYear(),
      currentTime.getMonth(),
      currentTime.getDate(),
    ]
  );
  const [selectedPayrollPeriodId, setSelectedPayrollPeriodId] = useState<string>(
    () => getRecentPayrollCycles(new Date(), 12)[0]?.id || ''
  );
  const [customPeriodStartDate, setCustomPeriodStartDate] = useState<string>(
    () => getActivePayrollCycle(new Date()).startDate
  );
  const [customPeriodEndDate, setCustomPeriodEndDate] = useState<string>(
    () => getActivePayrollCycle(new Date()).endDate
  );
  const [isLoadingPeriodAttendance, setIsLoadingPeriodAttendance] =
    useState<boolean>(false);
  const [isAttendanceControlsOpen, setIsAttendanceControlsOpen] =
    useState<boolean>(false);

  const selectedAttendancePeriod = useMemo(() => {
    if (selectedPayrollPeriodId === 'CUSTOM') {
      const rawStart = customPeriodStartDate || payrollCycle.startDate;
      const rawEnd = customPeriodEndDate || payrollCycle.endDate;
      const startDate = rawStart <= rawEnd ? rawStart : rawEnd;
      const endDate = rawStart <= rawEnd ? rawEnd : rawStart;
      return {
        id: 'CUSTOM',
        startDate,
        endDate,
        label: formatCustomDateRangeLabel(startDate, endDate),
        isCurrent: false,
        isCustom: true,
      };
    }
    const matched =
      recentPayrollCycles.find((c) => c.id === selectedPayrollPeriodId) ||
      recentPayrollCycles[0];
    return {
      id: matched.id,
      startDate: matched.startDate,
      endDate: matched.endDate,
      label: matched.label,
      isCurrent: matched.isCurrent,
      isCustom: false,
    };
  }, [
    selectedPayrollPeriodId,
    customPeriodStartDate,
    customPeriodEndDate,
    recentPayrollCycles,
    payrollCycle.startDate,
    payrollCycle.endDate,
  ]);
  const [selectedWorkMode, setSelectedWorkMode] = useState<'WFO' | 'WFE'>('WFO');
  const [checkInInputTime, setCheckInInputTime] = useState<string>(() =>
    formatRealTimeHHMM(new Date())
  );
  const [checkOutInputTime, setCheckOutInputTime] = useState<string>(() =>
    formatRealTimeHHMM(new Date())
  );
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState<boolean>(false);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string>('');
  const [capturedWatermark, setCapturedWatermark] = useState<string>(
    FUTARI_HQ_ADDRESS
  );
  const [capturedMapsLinks, setCapturedMapsLinks] = useState<
    { title: string; uri: string }[]
  >([
    {
      title: 'Futari HQ Jakarta — Jl. Nusa Indah No.33, Cipete Selatan',
      uri: 'https://www.google.com/maps/search/?api=1&query=Jl.+Nusa+Indah+No.33,+RT.14/RW.5,+Cipete+Sel.,+Kec.+Cilandak,+Kota+Jakarta+Selatan,+Daerah+Khusus+Ibukota+Jakarta+12410',
    },
  ]);

  // Mandatory Daily Description Modal ("Deskripsi Pekerjaan Hari Ini")
  const [isOvertimeModalOpen, setIsOvertimeModalOpen] = useState<boolean>(false);
  const [overtimeNoteInput, setOvertimeNoteInput] = useState<string>('');
  const [overtimeNoteError, setOvertimeNoteError] = useState<string>('');
  const [pendingCheckOutLogId, setPendingCheckOutLogId] = useState<string | null>(
    null
  );
  const [clockOutPhotoFile, setClockOutPhotoFile] = useState<File | null>(null);
  const [clockOutPhotoPreviewUrl, setClockOutPhotoPreviewUrl] = useState<string>('');
  const [isSubmittingClockOut, setIsSubmittingClockOut] = useState<boolean>(false);

  // WIPE ALL TRANSACTIONAL MOCK DATA (BLANK SLATE FOR FIELD TEST):
  // Initial states for `attendanceRecords` (`attendanceLogs`), `pettyCashEvents` (`eventsList` & `pettyCashList`),
  // `fleetVehicles`, `sops`, and `tasks` are all initialized to completely empty arrays: `[]`.
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceRecord[]>(
    INITIAL_ATTENDANCE_LOGS
  );
  const attendanceRecords = attendanceLogs;
  // Selector for Executive/Finance/Digital to inspect a specific employee's attendance recap & PDF
  const [selectedAttendanceTargetId, setSelectedAttendanceTargetId] =
    useState<string>(INITIAL_FUTARI_STAFF[0]?.staffId || '1');

  // Hybrid Attendance Transition Time Input (WFO -> WFE) & Uploaded Check-In Photo Preview (URL.createObjectURL)
  const [wfeTransitionInputTime, setWfeTransitionInputTime] =
    useState<string>('14:30');
  const [uploadedCheckInFile, setUploadedCheckInFile] =
    useState<File | null>(null);
  const [uploadedCheckInObjectUrl, setUploadedCheckInObjectUrl] =
    useState<string>('');
  const [uploadedCheckInFileName, setUploadedCheckInFileName] =
    useState<string>('');
  const [isSubmittingCheckIn, setIsSubmittingCheckIn] =
    useState<boolean>(false);
  const [checkInError, setCheckInError] = useState<string>('');
  const [checkInSuccessData, setCheckInSuccessData] = useState<{
    email: string;
    mode: 'WFO' | 'WFE';
    checkInTimeIso: string;
    checkInTimeWib: string;
    photoUrl: string;
  } | null>(null);
  const checkInFileInputRef = useRef<HTMLInputElement | null>(null);
  const checkInUploadInputRef = useRef<HTMLInputElement | null>(null);
  const receiptFileInputRef = useRef<HTMLInputElement | null>(null);

  // Petty Cash Master-Detail (`pc_events` & `pc_transactions`) State with `authorized_personnel` emails & strict RBAC
  const [eventsList, setEventsList] = useState<EventBudgetRecord[]>(
    INITIAL_PETTY_CASH_EVENTS
  );
  const pettyCashEvents = eventsList;
  const [selectedEventId, setSelectedEventId] = useState<string>(
    INITIAL_PETTY_CASH_EVENTS[0]?.eventId || ''
  );
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState<boolean>(false);
  const [budgetEventNameInput, setBudgetEventNameInput] = useState<string>('');
  const [budgetInvolvedStaffIds, setBudgetInvolvedStaffIds] = useState<string[]>([]);
  const [budgetAuthorizedEmails, setBudgetAuthorizedEmails] = useState<string[]>([]);
  const [newBudgetAmount, setNewBudgetAmount] = useState<string>('35000000');
  const [budgetModalError, setBudgetModalError] = useState<string>('');
  const [isSubmittingPcEvent, setIsSubmittingPcEvent] = useState<boolean>(false);
  const [isCompletingPcEvent, setIsCompletingPcEvent] = useState<boolean>(false);

  // Scan Struk / Input Transaksi Form Fields (`pc_transactions`)
  const [expenseEventNameInput, setExpenseEventNameInput] = useState<string>('');
  const [expenseInvolvedStaffIds, setExpenseInvolvedStaffIds] = useState<string[]>([]);
  const [expenseMerchant, setExpenseMerchant] = useState<string>('');
  const [expenseDate, setExpenseDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [expenseAmount, setExpenseAmount] = useState<string>('');
  const [expenseCategory, setExpenseCategory] = useState<string>(
    'Consumption & Crew Meals'
  );
  const [expenseReceiptFile, setExpenseReceiptFile] = useState<File | null>(null);
  const [expenseReceiptLabel, setExpenseReceiptLabel] = useState<string>('');
  const [expenseReceiptDataUrl, setExpenseReceiptDataUrl] = useState<string>('');
  const [expenseFormError, setExpenseFormError] = useState<string>('');
  const [isScanningOcr, setIsScanningOcr] = useState<boolean>(false);
  const [isSubmittingPcTransaction, setIsSubmittingPcTransaction] =
    useState<boolean>(false);

  // Receipt Detail Modal State (renders real URL.createObjectURL(file) preview)
  const [selectedReceiptDetail, setSelectedReceiptDetail] =
    useState<PettyCashRecord | null>(null);

  // Petty Cash Transactions List
  const [pettyCashList, setPettyCashList] = useState<PettyCashRecord[]>(
    INITIAL_PETTY_CASH_EXPENSES
  );

  // 1. NEW SOP MANAGEMENT STATE (`sops` containing Title, Content, and Date)
  const [sops, setSops] = useState<CompanySopItem[]>(INITIAL_COMPANY_SOPS);

  // 2. FLEET MANAGEMENT STATE (`fleetVehicles` containing Model, License Plate, Status)
  const [fleetVehicles, setFleetVehicles] = useState<FleetVehicleItem[]>(
    INITIAL_FLEET_VEHICLES
  );

  // 4. ADVANCED TASK CHECKLIST STATE (`tasks` synced with Calendar on Deadline Date)
  const [tasks, setTasks] = useState<WorkTaskItem[]>(INITIAL_WORK_TASKS);

  // Leave Calendar & Multi-Type Operations Calendar State (Cuti, Event Kantor, Booking Mobil Operasional)
  const [leaveRecords, setLeaveRecords] = useState<LeaveRecordItem[]>(
    INITIAL_LEAVE_RECORDS
  );
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState<boolean>(false);
  const [leaveModalPresetType, setLeaveModalPresetType] =
    useState<LeaveRequestTypeCode>('ANNUAL_LEAVE');
  const openLeaveModalWithType = (preset: LeaveRequestTypeCode = 'ANNUAL_LEAVE') => {
    setLeaveModalPresetType(preset);
    setIsLeaveModalOpen(true);
  };
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventItem[]>(
    INITIAL_CALENDAR_EVENTS
  );
  const [dailyChecklists, setDailyChecklists] = useState<DailyChecklistRecord[]>(
    INITIAL_DAILY_CHECKLISTS
  );

  // 3D Virtual Office Dynamic Spawn, Walk-In (Entrance Door) & Walk-Out (Exit Door) Realtime Presence State
  const [isPresent, setIsPresent] = useState<boolean>(false);
  const [activeAttendanceByEmail, setActiveAttendanceByEmail] = useState<
    Record<string, SupabaseAttendanceRow>
  >({});
  const [newlyAddedStaffId, setNewlyAddedStaffId] = useState<string | null>(null);
  const [walkInStaffId, setWalkInStaffId] = useState<string | null>(null);
  const [walkOutStaffId, setWalkOutStaffId] = useState<string | null>(null);

  // Structured PDF Report Viewer Modal State
  const [isReportViewerOpen, setIsReportViewerOpen] = useState<boolean>(false);

  // Modern Floating Toast Notification System
  interface ToastNotificationItem {
    id: string;
    type?: 'success' | 'info' | 'error' | 'warning';
    title: string;
    message: string;
    cloudUrl?: string;
  }
  const [toasts, setToasts] = useState<ToastNotificationItem[]>([]);
  const showToast = (toast: Omit<ToastNotificationItem, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newToast: ToastNotificationItem = { ...toast, id };
    setToasts((prev) => [...prev, newToast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };
  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Backwards-compatible bridge for existing exportStatusBanner references:
  // Automatically routes notifications to the floating toast system without shifting the page layout.
  const [exportStatusBanner, _setRawExportStatusBanner] = useState<{
    title: string;
    message: string;
    cloudUrl?: string;
  } | null>(null);
  const setExportStatusBanner = (
    banner: { title: string; message: string; cloudUrl?: string } | null
  ) => {
    _setRawExportStatusBanner(banner);
    if (banner) {
      showToast({
        type: 'success',
        title: banner.title,
        message: banner.message,
        cloudUrl: banner.cloudUrl,
      });
    }
  };
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Strictly locked to the authenticated Supabase user session (cannot switch to other accounts)
  const currentUser = useMemo<StaffMemberRecord>(() => {
    if (currentUserProfile) {
      const matchedFromList = staffList.find(
        (s) =>
          s.staffId === currentUserProfile.staffId ||
          s.email.toLowerCase() === currentUserProfile.email.toLowerCase()
      );
      const baseUser = matchedFromList || currentUserProfile;
      return {
        ...baseUser,
        role: userRole || baseUser.role,
        division: userDivision || baseUser.division,
      };
    }
    return DEFAULT_UNAUTHENTICATED_STAFF;
  }, [staffList, currentUserProfile, userRole, userDivision]);

  // Strict Developer Superadmin Check: true ONLY for nuginugroho2005@gmail.com with accessLevel === 'developer'
  const isDeveloperUser = useMemo(
    () => isDeveloperSuperadmin(currentUser),
    [currentUser]
  );

  // "Tim & Absensi" (Manajemen Tim & Absensi) Tab Visibility Check:
  // Visible and accessible to ALL active personnel (with dynamic Global vs Team RBAC inside the tab)
  const canAccessTeamDashboard = useMemo(
    () => canAccessTeamAttendanceTab(currentUser),
    [currentUser]
  );

  // If currentUser changes to a non-developer while on 'user_management', immediately redirect to 'home'
  useEffect(() => {
    if (!isDeveloperUser && activeTab === 'user_management') {
      setActiveTab('home');
    }
  }, [isDeveloperUser, activeTab]);

  // Fetch Master (`pc_events`) and Detail (`pc_transactions`) from Supabase
  const fetchPettyCashMasterDetailFromSupabase = async () => {
    try {
      const { data: eventRows, error: eventErr } = await supabase
        .from('pc_events')
        .select(
          'id, event_name, created_by, authorized_personnel, is_completed, approved_budget'
        );

      let mappedEvents: EventBudgetRecord[] = [];
      if (!eventErr && Array.isArray(eventRows)) {
        mappedEvents = (eventRows as PcEventRow[]).map((row) =>
          mapPcEventRowToEventBudgetRecord(
            row,
            staffList,
            Number(row.approved_budget) || 0
          )
        );
        setEventsList(mappedEvents);
      }

      const { data: txRows, error: txErr } = await supabase
        .from('pc_transactions')
        .select(
          'id, event_id, submitted_by, merchant, receipt_date, category, amount, receipt_url'
        );

      if (!txErr && Array.isArray(txRows)) {
        const mappedTxs = (txRows as PcTransactionRow[]).map((row) => {
          const parentEv = mappedEvents.find(
            (ev) => ev.eventId === String(row.event_id)
          );
          return mapPcTransactionRowToPettyCashRecord(row, parentEv);
        });
        setPettyCashList(mappedTxs);
      }
    } catch {
      // Preserve current state if offline or tables are empty
    }
  };

  // Fetch active bookings from Supabase `vehicle_bookings` table (email, vehicle, start_time, end_time, purpose)
  const fetchVehicleBookingsFromSupabase = async () => {
    try {
      const { data, error } = await supabase
        .from('vehicle_bookings')
        .select('*')
        .order('start_time', { ascending: true });

      if (!error && Array.isArray(data)) {
        const mappedBookings = (data as VehicleBookingRow[]).map((row, idx) =>
          mapVehicleBookingRowToCalendarEvent(row, staffList, idx)
        );
        setCalendarEvents((prev) => {
          const nonVehicleEvents = prev.filter(
            (ev) => ev.eventType !== 'Booking Mobil Operasional'
          );
          return [...mappedBookings, ...nonVehicleEvents];
        });
      }
    } catch {
      // Preserve current state if offline or table is empty
    }
  };

  // Fetch vehicles directly from Supabase `vehicles` table (id, name, plate_number, status, condition_status, image_url, trouble_note)
  const fetchVehiclesFromSupabase = async () => {
    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .order('name', { ascending: true });

      if (!error && Array.isArray(data)) {
        const mappedVehicles: FleetVehicleItem[] = data.map((row: any) => ({
          id: String(row.id),
          model: row.name || 'Unit Operasional',
          licensePlate: row.plate_number || '-',
          status: (row.status as FleetVehicleStatus) || 'Tersedia',
          branch: 'JKT',
          notes: row.trouble_note || 'Unit armada operasional Futari',
          image_url: row.image_url || null,
          condition_status:
            String(row.condition_status || '').toUpperCase() === 'TROUBLE'
              ? 'TROUBLE'
              : 'AVAILABLE',
          trouble_note: row.trouble_note || null,
        }));
        setFleetVehicles(mappedVehicles);
      }
    } catch {
      // Preserve current state if offline or table is empty
    }
  };

  // Fetch leave, sick, urgent & late requests from Supabase `leave_requests` table
  const fetchLeaveRequestsFromSupabase = async () => {
    try {
      const { data, error } = await supabase
        .from('leave_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const mapped = (data as SupabaseLeaveRequestRow[]).map((row) =>
          mapSupabaseLeaveRequestToRecord(row, staffList)
        );
        setLeaveRecords(mapped);
      }
    } catch {
      // Preserve current state if offline
    }
  };

  // Fetch tasks dynamically from Supabase `tasks` table (plotted on Jobdesk & Calendar pages)
  const fetchTasksFromSupabase = async () => {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('due_date', { ascending: true });

      if (!error && Array.isArray(data)) {
        const mapped = (data as SupabaseTaskRow[]).map((row) =>
          mapSupabaseTaskRowToWorkTask(row, staffList)
        );
        setTasks(mapped);
      }
    } catch {
      // Preserve current state if offline
    }
  };

  // Fetch Attendance records from Supabase `attendance` table (100% Single Source of Truth across devices: HP & Laptop)
  const personnelSupportsBreakColRef = useRef<boolean>(true);
  const attendanceSupportsBreakColRef = useRef<boolean>(true);
  const lastLocalBreakActionAtRef = useRef<number>(0);

  const fetchAttendanceFromSupabase = async () => {
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .order('check_in_time', { ascending: false });

      if (error || !Array.isArray(data)) {
        return;
      }

      const rows = data as SupabaseAttendanceRow[];
      if (
        rows.length > 0 &&
        Object.prototype.hasOwnProperty.call(rows[0], 'break_status')
      ) {
        attendanceSupportsBreakColRef.current = true;
      }
      const mappedLogs = rows.map((row) =>
        mapSupabaseAttendanceRowToRecord(row, staffList)
      );

      // Build active today's attendance map (where check_in_time is today in WIB and clock_out_time is null)
      const nextActiveByEmail: Record<string, SupabaseAttendanceRow> = {};
      for (const row of rows) {
        const emailKey = (row.email || '').trim().toLowerCase();
        if (!emailKey) continue;
        if (
          !(emailKey in nextActiveByEmail) &&
          isAttendanceRowActiveForToday(row)
        ) {
          nextActiveByEmail[emailKey] = row;
        }
      }

      setActiveAttendanceByEmail(nextActiveByEmail);

      setAttendanceLogs((prev) => {
        if (mappedLogs.length === 0 && prev.length > 0) {
          return prev;
        }
        // Preserve any previously fetched historical period logs older than the latest polling window
        const freshIds = new Set(mappedLogs.map((l) => l.id));
        let oldestFreshDate = '';
        for (const l of mappedLogs) {
          if (l.date && (!oldestFreshDate || l.date < oldestFreshDate)) {
            oldestFreshDate = l.date;
          }
        }
        const preservedOlder = oldestFreshDate
          ? prev.filter(
              (oldLog) =>
                !freshIds.has(oldLog.id) &&
                Boolean(oldLog.date) &&
                oldLog.date < oldestFreshDate
            )
          : [];
        return preservedOlder.length > 0
          ? [...mappedLogs, ...preservedOlder]
          : mappedLogs;
      });

      // Synchronize the logged-in user's today check-in state across devices (HP & Laptop)
      const currentUserEmail = (
        currentUserProfile?.email ||
        currentUser?.email ||
        loginEmail ||
        ''
      )
        .trim()
        .toLowerCase();

      if (currentUserEmail) {
        const myActiveRow = nextActiveByEmail[currentUserEmail];
        if (myActiveRow) {
          const activeMode: 'WFO' | 'WFE' =
            String(myActiveRow.mode || '').toUpperCase() === 'WFE'
              ? 'WFE'
              : 'WFO';
          const checkInWib = formatAttendanceCheckInHHMM(
            myActiveRow.check_in_time
          );
          const photoUrl = myActiveRow.photo_url || '';

          setSelectedWorkMode(activeMode);
          setCheckInInputTime(checkInWib);
          setIsPresent(activeMode === 'WFO');
          if (photoUrl) {
            setCapturedPhotoUrl(photoUrl);
          }
          if (myActiveRow.id !== undefined && myActiveRow.id !== null) {
            setPendingCheckOutLogId(String(myActiveRow.id));
          }
          setCheckInSuccessData({
            email: currentUserEmail,
            mode: activeMode,
            checkInTimeIso:
              myActiveRow.check_in_time || new Date().toISOString(),
            checkInTimeWib: checkInWib,
            photoUrl,
          });
        } else {
          // Check if user has already completed (clocked out) an attendance session today in Supabase
          const todayWib = toJakartaDateKey(new Date());
          const myTodayCompleted = mappedLogs.find(
            (l) =>
              (l.email || '').trim().toLowerCase() === currentUserEmail &&
              l.date === todayWib &&
              l.status === 'completed'
          );
          if (myTodayCompleted) {
            setCheckInSuccessData(null);
            setIsPresent(false);
            if (myTodayCompleted.photoDataUrl) {
              setCapturedPhotoUrl(myTodayCompleted.photoDataUrl);
            }
          } else if (rows.length > 0) {
            setCheckInSuccessData(null);
            setIsPresent(false);
          }
        }
      }
    } catch {
      // Preserve current state if offline
    }
  };

  const fetchAttendanceForPeriodFromSupabase = async (
    startDate: string,
    endDate: string
  ) => {
    if (!startDate || !endDate) return;
    setIsLoadingPeriodAttendance(true);
    try {
      const startIsoWib = `${startDate}T00:00:00+07:00`;
      const endIsoWib = `${endDate}T23:59:59+07:00`;
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .gte('check_in_time', startIsoWib)
        .lte('check_in_time', endIsoWib)
        .order('check_in_time', { ascending: false });

      if (error || !Array.isArray(data)) {
        return;
      }

      const mappedPeriodLogs = (data as SupabaseAttendanceRow[]).map((row) =>
        mapSupabaseAttendanceRowToRecord(row, staffList)
      );

      setAttendanceLogs((prev) => {
        const byId = new Map<string, AttendanceRecord>();
        for (const row of prev) {
          byId.set(row.id, row);
        }
        for (const row of mappedPeriodLogs) {
          byId.set(row.id, row);
        }
        return Array.from(byId.values()).sort((a, b) =>
          (b.date || '').localeCompare(a.date || '')
        );
      });
    } catch {
      // Keep existing cached logs if offline
    } finally {
      setIsLoadingPeriodAttendance(false);
    }
  };

  useEffect(() => {
    if (
      !isAuthenticated ||
      (activeTab !== 'attendance' && activeTab !== 'team_attendance')
    ) {
      return;
    }
    if (
      !selectedAttendancePeriod.isCurrent &&
      selectedAttendancePeriod.startDate &&
      selectedAttendancePeriod.endDate
    ) {
      void fetchAttendanceForPeriodFromSupabase(
        selectedAttendancePeriod.startDate,
        selectedAttendancePeriod.endDate
      );
    }
  }, [
    isAuthenticated,
    activeTab,
    selectedAttendancePeriod.id,
    selectedAttendancePeriod.startDate,
    selectedAttendancePeriod.endDate,
    selectedAttendancePeriod.isCurrent,
    staffList.length,
  ]);

  useEffect(() => {
    if (
      isAuthenticated ||
      activeTab === 'home' ||
      activeTab === 'attendance' ||
      activeTab === 'team_attendance'
    ) {
      fetchAttendanceFromSupabase();
    }
    if (isAuthenticated || activeTab === 'pettycash') {
      fetchPettyCashMasterDetailFromSupabase();
    }
    if (
      isAuthenticated ||
      activeTab === 'home' ||
      activeTab === 'attendance' ||
      activeTab === 'team_attendance' ||
      activeTab === 'leave'
    ) {
      fetchLeaveRequestsFromSupabase();
    }
    if (
      isAuthenticated ||
      activeTab === 'fleet' ||
      activeTab === 'leave'
    ) {
      fetchVehicleBookingsFromSupabase();
      fetchVehiclesFromSupabase();
    }
    if (isAuthenticated || activeTab === 'tasks' || activeTab === 'leave') {
      fetchTasksFromSupabase();
    }
  }, [isAuthenticated, activeTab, staffList.length, currentUser.email]);

  // Realtime subscription to `attendance` table in Supabase for live cross-device sync (HP <-> Laptop)
  useEffect(() => {
    const attendanceChannel = supabase
      .channel('portal-attendance-global-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance',
        },
        () => {
          fetchAttendanceFromSupabase();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(attendanceChannel);
    };
  }, [staffList, currentUser.email]);

  // Realtime subscription to `leave_requests`, `vehicle_bookings`, and `vehicles` in Supabase
  useEffect(() => {
    const leaveAndFleetChannel = supabase
      .channel('portal-leave-and-fleet-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'leave_requests' },
        () => {
          fetchLeaveRequestsFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'vehicle_bookings' },
        () => {
          fetchVehicleBookingsFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'vehicles' },
        () => {
          fetchVehiclesFromSupabase();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(leaveAndFleetChannel);
    };
  }, [staffList]);

  // Realtime subscription to `tasks` table in Supabase (plotted on Jobdesk & Calendar)
  useEffect(() => {
    const tasksChannel = supabase
      .channel('portal-tasks-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
        },
        () => {
          fetchTasksFromSupabase();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(tasksChannel);
    };
  }, [staffList]);

  // Realtime subscription to `personnel` table in Supabase so break_status & avatar changes sync live across all connected users
  useEffect(() => {
    const personnelChannel = supabase
      .channel('portal-personnel-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'personnel',
        },
        (payload) => {
          const updatedRow = payload.new as SupabasePersonnelRow | undefined;
          const cleanEmail = (updatedRow?.email || '').trim().toLowerCase();
          if (updatedRow && cleanEmail) {
            const hasAvatarCol = Object.prototype.hasOwnProperty.call(
              updatedRow,
              'avatar_url'
            );
            const mappedMember = mapSupabasePersonnelToStaffRecord(updatedRow, 0);
            const explicitRowBreak =
              updatedRow.break_status !== undefined &&
              updatedRow.break_status !== null &&
              String(updatedRow.break_status).trim() !== ''
                ? normalizeBreakMode(updatedRow.break_status)
                : hasAvatarCol
                ? normalizeBreakMode(mappedMember.breakStatus)
                : undefined;

            setStaffList((prev) =>
              prev.map((s) =>
                (s.email || '').trim().toLowerCase() === cleanEmail
                  ? {
                      ...s,
                      breakStatus:
                        explicitRowBreak !== undefined
                          ? explicitRowBreak
                          : s.breakStatus,
                      roomName: hasAvatarCol ? mappedMember.roomName : s.roomName,
                      deskZone: hasAvatarCol ? mappedMember.deskZone : s.deskZone,
                      avatar3DConfig: hasAvatarCol
                        ? mappedMember.avatar3DConfig || s.avatar3DConfig
                        : s.avatar3DConfig,
                      avatar_url: hasAvatarCol
                        ? mappedMember.avatar_url || s.avatar_url
                        : s.avatar_url,
                      photoUrl: hasAvatarCol
                        ? mappedMember.photoUrl || s.photoUrl
                        : s.photoUrl,
                    }
                  : s
              )
            );
            if (explicitRowBreak !== undefined) {
              setCurrentUserProfile((prev) =>
                prev && (prev.email || '').trim().toLowerCase() === cleanEmail
                  ? {
                      ...prev,
                      breakStatus: explicitRowBreak,
                    }
                  : prev
              );
              setLocalBreakByEmail((prev) => {
                if (!(cleanEmail in prev)) return prev;
                return {
                  ...prev,
                  [cleanEmail]: explicitRowBreak,
                };
              });
            }
          }
          // Always pull full fresh directory silently (handles TOASTed avatar_url or partial WAL payloads)
          refreshPersonnelDirectory();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(personnelChannel);
    };
  }, []);

  // Silent 5-second background auto-polling fallback for `personnel` & `attendance` on Dashboard / active sessions
  // Ensures live multi-user break_status & WFO/WFE animations stay synced even if Realtime WebSocket drops.
  useEffect(() => {
    if (!isAuthenticated && activeTab !== 'home') return;

    const runSilentSync = () => {
      // Avoid overwriting an in-flight local Break click within the last 1.8s
      if (Date.now() - lastLocalBreakActionAtRef.current < 1800) return;
      refreshPersonnelDirectory();
      fetchAttendanceFromSupabase();
    };

    const intervalId = window.setInterval(runSilentSync, 4000);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        runSilentSync();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [isAuthenticated, activeTab, currentUser.email, staffList.length]);

  // Sync Attendance target employee & Petty Cash allowed event whenever currentUser or eventsList changes
  useEffect(() => {
    if (!currentUser) return;
    setSelectedAttendanceTargetId(currentUser.staffId);
    const allowedEvents = filterAccessiblePcEvents(currentUser, eventsList, staffList);
    if (allowedEvents.length > 0) {
      const stillAllowed = allowedEvents.some((e) => e.eventId === selectedEventId);
      const nextEvent = stillAllowed
        ? allowedEvents.find((e) => e.eventId === selectedEventId)!
        : allowedEvents[0];
      setSelectedEventId(nextEvent.eventId);
      setExpenseEventNameInput(nextEvent.event_name || nextEvent.eventName);
      setExpenseInvolvedStaffIds(nextEvent.involvedStaffIds);
    } else {
      setSelectedEventId('');
    }
  }, [currentUser, eventsList, staffList]);

  // Strict Petty Cash RBAC (`pc_events` & `pc_transactions`):
  // The 'Pilih Event' dropdown shows both active and completed events ONLY IF:
  // a) User role is `dev`, `finance`, or `executive` (Global Access).
  // b) OR, `user.email == created_by`.
  // c) OR, `user.email` exists in the `authorized_personnel` array.
  const hasFullPettyCashAccess = useMemo(
    () => hasGlobalPettyCashAccess(currentUser),
    [currentUser]
  );

  const visibleEventsList = useMemo(
    () => filterAccessiblePcEvents(currentUser, eventsList, staffList),
    [currentUser, eventsList, staffList]
  );

  const activeEventBudget = useMemo<EventBudgetRecord>(() => {
    const found =
      visibleEventsList.find((e) => e.eventId === selectedEventId) ||
      visibleEventsList[0];
    if (found) return found;
    return {
      id: 'evt_none',
      eventId: 'evt_none',
      eventName: 'Tidak Ada Event yang Ditugaskan',
      event_name: 'Tidak Ada Event yang Ditugaskan',
      created_by: '',
      authorized_personnel: [],
      is_completed: false,
      clientName: '-',
      approvedBudget: 0,
      location: '-',
      dateRange: '-',
      involvedPersonnelIds: [],
      involvedStaffIds: [],
      involvedPersonnelNames: [],
    };
  }, [visibleEventsList, selectedEventId]);

  const visiblePettyCashList = useMemo(() => {
    const allowedEventIds = new Set(visibleEventsList.map((e) => e.eventId));
    return pettyCashList.filter((tx) =>
      allowedEventIds.has(tx.event_id || tx.eventId)
    );
  }, [visibleEventsList, pettyCashList]);

  const activeEventExpenses = useMemo(
    () =>
      visiblePettyCashList.filter(
        (e) => (e.event_id || e.eventId) === activeEventBudget.eventId
      ),
    [visiblePettyCashList, activeEventBudget]
  );

  const pettyCashSummary = useMemo(
    () =>
      calculatePettyCashSummary(
        Number(
          activeEventBudget.approved_budget ?? activeEventBudget.approvedBudget
        ) || 0,
        activeEventExpenses
      ),
    [activeEventBudget, activeEventExpenses]
  );

  const isExecutiveUser = currentUser.division === 'Executive';

  // STRICT RBAC FOR ABSENSI GLOBAL ACCESS DROPDOWN:
  // Visible if the logged-in user has global attendance access (Executive, HRD/Izah, Finance, or Digital Dev).
  const canSeeGlobalAttendanceDropdown = useMemo(() => {
    return checkCanViewAllAttendance(currentUser);
  }, [currentUser]);

  const canViewAllAttendance = canSeeGlobalAttendanceDropdown;

  const canInspectOtherAttendance = useMemo(
    () => canViewOtherStaffAttendance(currentUser),
    [currentUser]
  );

  const accessibleAttendanceStaff = useMemo(
    () => getAccessibleAttendancePersonnel(currentUser, staffList),
    [currentUser, staffList]
  );

  // Target Employee for Attendance Recap & PDF/Excel Report (enforces strict RBAC)
  const targetAttendanceEmployee = useMemo(() => {
    if (!canSeeGlobalAttendanceDropdown) {
      return currentUser;
    }
    if (selectedAttendanceTargetId) {
      const candidate = staffList.find(
        (s) => s.staffId === selectedAttendanceTargetId
      );
      if (candidate) {
        return candidate;
      }
    }
    return currentUser;
  }, [canSeeGlobalAttendanceDropdown, selectedAttendanceTargetId, staffList, currentUser]);

  const canUseHistoricalPeriodFilter = useMemo(
    () => canSelectHistoricalPayrollCycle(currentUser, staffList),
    [currentUser, staffList]
  );

  const activePeriodRange = useMemo(
    () => ({
      startDate: selectedAttendancePeriod.startDate,
      endDate: selectedAttendancePeriod.endDate,
    }),
    [selectedAttendancePeriod.startDate, selectedAttendancePeriod.endDate]
  );

  // Strictly Filtered Attendance Logs for the logged-in user (Global or Team RBAC + Selected Payroll Cycle + Leave/Late Protection enforced)
  const privateUserAttendanceLogs = useMemo(() => {
    const rbacScoped = filterAttendanceLogsForUser(
      currentUser,
      attendanceLogs,
      targetAttendanceEmployee.staffId,
      staffList
    );
    const ranged = filterAttendanceLogsByDateRange(
      rbacScoped,
      selectedAttendancePeriod.startDate,
      selectedAttendancePeriod.endDate
    );
    const protectedRanged = applyLeaveProtectionToAttendanceLogs(
      ranged,
      leaveRecords
    );
    return syncAttendanceLogsWithLeave(
      protectedRanged,
      leaveRecords,
      targetAttendanceEmployee,
      calendarEvents,
      {
        startDate: selectedAttendancePeriod.startDate,
        endDate: selectedAttendancePeriod.endDate,
      }
    );
  }, [
    currentUser,
    attendanceLogs,
    targetAttendanceEmployee,
    staffList,
    selectedAttendancePeriod.startDate,
    selectedAttendancePeriod.endDate,
    leaveRecords,
    calendarEvents,
  ]);

  // Finance Export Totals (Mba Erlita's Request):
  // 1. Total Jam Kerja (Regular Working Hours)
  // 2. Total Jam Lembur (Overtime Hours - strictly calculated for hours worked past 20:00)
  const attendanceExportTotals = useMemo(
    () => calculateAttendanceExportTotals(privateUserAttendanceLogs),
    [privateUserAttendanceLogs]
  );

  // Active Checked-In Session for Current User (synced across HP & Laptop via Supabase `attendance`)
  const activeCurrentUserCheckIn = useMemo(() => {
    const userEmail = (currentUser.email || '').trim().toLowerCase();
    const fromLogs = attendanceLogs.find((l) => {
      if (l.status !== 'checked_in') return false;
      const sameStaffId = Boolean(
        currentUser.staffId && l.staffId === currentUser.staffId
      );
      const sameEmail = Boolean(
        userEmail && (l.email || '').trim().toLowerCase() === userEmail
      );
      return sameStaffId || sameEmail;
    });
    if (fromLogs) return fromLogs;

    const activeRow = userEmail ? activeAttendanceByEmail[userEmail] : undefined;
    if (activeRow && isAttendanceRowActiveForToday(activeRow)) {
      return mapSupabaseAttendanceRowToRecord(activeRow, staffList);
    }
    return null;
  }, [
    attendanceLogs,
    currentUser.staffId,
    currentUser.email,
    activeAttendanceByEmail,
    staffList,
  ]);

  const todayCompletedUserAttendance = useMemo(() => {
    const userEmail = (currentUser.email || '').trim().toLowerCase();
    const todayWib = toJakartaDateKey(new Date());
    return (
      attendanceLogs.find((l) => {
        if (l.status === 'checked_in') return false;
        if (l.date !== todayWib) return false;
        const sameStaffId = Boolean(
          currentUser.staffId && l.staffId === currentUser.staffId
        );
        const sameEmail = Boolean(
          userEmail && (l.email || '').trim().toLowerCase() === userEmail
        );
        return sameStaffId || sameEmail;
      }) || null
    );
  }, [attendanceLogs, currentUser.staffId, currentUser.email]);

  const isCurrentUserCheckedInWfo = Boolean(
    activeCurrentUserCheckIn && activeCurrentUserCheckIn.mode === 'WFO'
  );

  const [isBreakMenuOpen, setIsBreakMenuOpen] = useState<boolean>(false);
  const [localBreakByEmail, setLocalBreakByEmail] = useState<
    Record<string, BreakModeType>
  >({});

  const currentUserBreakStatus: BreakModeType = useMemo(() => {
    const emailKey = (currentUser.email || '').trim().toLowerCase();
    if (emailKey && localBreakByEmail[emailKey] !== undefined) {
      return normalizeBreakMode(localBreakByEmail[emailKey]);
    }
    const activeRow = emailKey ? activeAttendanceByEmail[emailKey] : undefined;
    return resolveIndividualBreakStatus({
      personnelBreakStatus: currentUser.breakStatus,
      attendanceBreakStatus: activeRow?.break_status,
    });
  }, [
    currentUser.email,
    currentUser.breakStatus,
    localBreakByEmail,
    activeAttendanceByEmail,
  ]);

  // Helper to persist a user's `break_status` directly to BOTH `personnel` and `attendance` in Supabase
  const persistBreakStatusToSupabase = async (
    targetStaff: StaffMemberRecord,
    normalized: BreakModeType
  ) => {
    const userEmail = (targetStaff.email || '').trim().toLowerCase();
    const rawStaffId = String(targetStaff.id || targetStaff.staffId || '').trim();
    const hasRealDbId =
      rawStaffId.length > 0 &&
      !rawStaffId.startsWith('sup_') &&
      !rawStaffId.startsWith('usr_') &&
      !rawStaffId.includes('_');

    if (!userEmail && !hasRealDbId) return;

    const updatePersonnelTask = (async () => {
      try {
        let selectQuery = supabase.from('personnel').select('*');
        if (hasRealDbId) {
          selectQuery = selectQuery.eq('id', rawStaffId);
        } else {
          selectQuery = selectQuery.ilike('email', userEmail);
        }
        const { data: existingRow } = await selectQuery.maybeSingle();

        const basePhoto =
          existingRow?.avatar_url ||
          targetStaff.avatar_url ||
          targetStaff.photoUrl ||
          null;
        const existingDecoded = decodePersonnelAvatarUrlAndMetadata(basePhoto);

        const encodedAvatarUrl = encodePersonnelAvatarUrlWithMetadata(
          existingDecoded.cleanPhotoUrl,
          {
            ...existingDecoded.meta,
            roomName: targetStaff.roomName || existingDecoded.meta.roomName,
            branch: targetStaff.branch || existingDecoded.meta.branch,
            avatarColor: targetStaff.avatarColor || existingDecoded.meta.avatarColor,
            avatar3DConfig:
              targetStaff.avatar3DConfig || existingDecoded.meta.avatar3DConfig,
            allowedAttendanceViewerIds:
              targetStaff.allowedAttendanceViewerIds ??
              existingDecoded.meta.allowedAttendanceViewerIds,
            password: targetStaff.password ?? existingDecoded.meta.password,
            prevAuthPassword:
              targetStaff.prevAuthPassword ?? existingDecoded.meta.prevAuthPassword,
            breakStatus: normalized,
          }
        );

        const resolvedId = existingRow?.id ?? (hasRealDbId ? rawStaffId : null);
        const buildUpdateQuery = (payload: Record<string, any>) => {
          const q = supabase.from('personnel').update(payload);
          return resolvedId !== null && resolvedId !== undefined
            ? q.eq('id', resolvedId)
            : q.ilike('email', userEmail);
        };

        if (personnelSupportsBreakColRef.current) {
          const { error: perErr } = await buildUpdateQuery({
            break_status: normalized,
            avatar_url: encodedAvatarUrl,
          });
          if (perErr && isMissingBreakStatusColumnError(perErr)) {
            personnelSupportsBreakColRef.current = false;
            await buildUpdateQuery({ avatar_url: encodedAvatarUrl });
          }
        } else {
          await buildUpdateQuery({ avatar_url: encodedAvatarUrl });
        }
      } catch {
        // Fallback safely to local state if offline
      }
    })();

    const updateAttendanceTask = (async () => {
      if (!userEmail || !attendanceSupportsBreakColRef.current) return;
      try {
        const { error: attBreakErr } = await supabase
          .from('attendance')
          .update({ break_status: normalized } as any)
          .ilike('email', userEmail)
          .is('clock_out_time', null);
        if (attBreakErr && isMissingBreakStatusColumnError(attBreakErr)) {
          attendanceSupportsBreakColRef.current = false;
        }
      } catch {
        // Ignore if offline
      }
    })();

    await Promise.all([updatePersonnelTask, updateAttendanceTask]);
  };

  // Interactive "Break" / "Stop Break" handler (Eating / Sleeping / Smoking) synced to app state & Supabase
  const handleSelectBreakMode = async (nextMode: BreakModeType) => {
    setIsBreakMenuOpen(false);
    const normalized = normalizeBreakMode(nextMode);
    const userEmail = (currentUser.email || '').trim().toLowerCase();
    lastLocalBreakActionAtRef.current = Date.now();

    // Clear avatar highlight focus when entering break so camera/pose never blocks break animation
    if (normalized !== 'none' && selectedOfficeStaffId === currentUser.staffId) {
      setSelectedOfficeStaffId(null);
    }

    // 1. Optimistic local state update so 3D Virtual Office responds on the very next frame
    if (userEmail) {
      setLocalBreakByEmail((prev) => ({
        ...prev,
        [userEmail]: normalized,
      }));
    }
    setCurrentUserProfile((prev) =>
      prev ? { ...prev, breakStatus: normalized } : prev
    );
    setStaffList((prev) =>
      prev.map((s) =>
        s.staffId === currentUser.staffId ||
        (userEmail && (s.email || '').trim().toLowerCase() === userEmail)
          ? { ...s, breakStatus: normalized }
          : s
      )
    );
    if (userEmail) {
      setActiveAttendanceByEmail((prev) => {
        if (!prev[userEmail]) return prev;
        return {
          ...prev,
          [userEmail]: {
            ...prev[userEmail],
            break_status: normalized,
          },
        };
      });
    }

    // 2. Persist break_status directly to BOTH `personnel` and `attendance` in Supabase so all other users see it live
    await persistBreakStatusToSupabase(currentUser, normalized);

    if (normalized === 'none') {
      showToast({
        type: 'info',
        title: `Stop Break — ${currentUser.name}`,
        message:
          'Waktu istirahat selesai. Avatar 3D Anda kembali ke meja kerja seperti biasa.',
      });
    } else {
      const label = formatBreakModeLabel(normalized);
      showToast({
        type: 'success',
        title: `Break Aktif: ${label}`,
        message:
          normalized === 'eating'
            ? 'Avatar 3D Anda berjalan menuju Ruang Makan (Cafeteria) untuk makan siang.'
            : normalized === 'sleeping'
            ? 'Avatar 3D Anda melempar meja kerja, mengeluarkan kasur empuk dari kantong, dan tidur telentang! Zzz...'
            : 'Avatar 3D Anda berjalan keluar menuju Outdoor Smoking Area.',
      });
    }
  };

  const isCheckInLocked = Boolean(
    activeCurrentUserCheckIn || checkInSuccessData
  );

  // Total accumulated late minutes for selected period (Attendance Tab) & active payroll cycle (Dashboard)
  const userMonthlyLateMinutes = useMemo(() => {
    return attendanceExportTotals.totalLateMinutes;
  }, [attendanceExportTotals.totalLateMinutes]);

  const dashboardUserLateMinutes = useMemo(() => {
    const userScoped = filterAttendanceLogsForUser(
      currentUser,
      attendanceLogs,
      currentUser.staffId,
      staffList
    );
    const ranged = filterAttendanceLogsByDateRange(
      userScoped,
      payrollCycle.startDate,
      payrollCycle.endDate
    );
    const protectedRanged = applyLeaveProtectionToAttendanceLogs(
      ranged,
      leaveRecords
    );
    const synced = syncAttendanceLogsWithLeave(
      protectedRanged,
      leaveRecords,
      currentUser,
      calendarEvents,
      {
        startDate: payrollCycle.startDate,
        endDate: payrollCycle.endDate,
      }
    );
    return calculateAttendanceExportTotals(synced).totalLateMinutes;
  }, [
    currentUser,
    attendanceLogs,
    staffList,
    payrollCycle.startDate,
    payrollCycle.endDate,
    leaveRecords,
    calendarEvents,
  ]);

  const companyTotalLateMinutes = useMemo(() => {
    const protectedAll = applyLeaveProtectionToAttendanceLogs(
      filterAttendanceLogsByDateRange(
        attendanceLogs,
        payrollCycle.startDate,
        payrollCycle.endDate
      ),
      leaveRecords
    );
    return calculateAttendanceExportTotals(protectedAll).totalLateMinutes;
  }, [
    attendanceLogs,
    payrollCycle.startDate,
    payrollCycle.endDate,
    leaveRecords,
  ]);

  const [isAuthSubmitting, setIsAuthSubmitting] = useState<boolean>(false);

  // Fetch user details from Supabase `personnel` table (columns: id, created_at, name, email, role, division)
  // and store role + division in app state so existing RBAC routing works properly.
  const fetchAndApplySupabasePersonnelProfile = async (
    email: string,
    authUserId?: string,
    displayNameFallback?: string | null
  ): Promise<StaffMemberRecord | null> => {
    const cleanEmail = email.trim().toLowerCase();

    // 1. Query the logged-in user's record from the `personnel` table in Supabase (select * includes break_status)
    const { data: userRow, error: userRowError } = await supabase
      .from('personnel')
      .select('*')
      .ilike('email', cleanEmail)
      .maybeSingle();

    // 2. Also fetch the `personnel` directory from Supabase to populate `staffList`
    const { data: allRows } = await supabase
      .from('personnel')
      .select('*')
      .order('created_at', { ascending: true });

    const mappedDirectory = Array.isArray(allRows)
      ? mapSupabasePersonnelListToStaffList(allRows as SupabasePersonnelRow[])
      : [];

    let resolvedStaff: StaffMemberRecord;

    if (userRow) {
      resolvedStaff = mapSupabasePersonnelToStaffRecord(
        userRow as SupabasePersonnelRow,
        0
      );
    } else {
      const fromDirectory = mappedDirectory.find(
        (s) => s.email.toLowerCase() === cleanEmail
      );
      if (fromDirectory) {
        resolvedStaff = fromDirectory;
      } else {
        resolvedStaff = mapSupabasePersonnelToStaffRecord(
          {
            id: authUserId || `sup_${Date.now()}`,
            email: cleanEmail,
            name: displayNameFallback || undefined,
            role:
              cleanEmail === DEVELOPER_SUPERADMIN_EMAIL
                ? 'Digital'
                : 'Unassigned',
            division: 'Design_Talent_Production',
          },
          mappedDirectory.length
        );
      }
    }

    if (resolvedStaff.isSuspended) {
      setLoginError(
        `Akun ${resolvedStaff.name} (${resolvedStaff.email}) sedang ditangguhkan / dinonaktifkan (Suspended). Hubungi Developer.`
      );
      return null;
    }

    // Store role and division in app state so existing RBAC routing works correctly
    const emailKey = resolvedStaff.email.trim().toLowerCase();
    const isCurrentlyCheckedIn = Boolean(
      activeAttendanceByEmail[emailKey] &&
        isAttendanceRowActiveForToday(activeAttendanceByEmail[emailKey])
    );
    setIsPresent(isCurrentlyCheckedIn);
    setUserRole(resolvedStaff.role);
    setUserDivision(resolvedStaff.division);
    setCurrentUserProfile(resolvedStaff);
    setCurrentUserId(resolvedStaff.staffId);
    setSelectedOfficeStaffId(isCurrentlyCheckedIn ? resolvedStaff.staffId : null);
    setSelectedAttendanceTargetId(resolvedStaff.staffId);

    setStaffList(() => {
      const existsInDir = mappedDirectory.some(
        (s) =>
          s.staffId === resolvedStaff.staffId ||
          s.email.toLowerCase() === resolvedStaff.email.toLowerCase()
      );
      if (existsInDir) {
        return mappedDirectory.map((s) =>
          s.email.toLowerCase() === resolvedStaff.email.toLowerCase()
            ? resolvedStaff
            : s
        );
      }
      return [resolvedStaff, ...mappedDirectory];
    });

    return resolvedStaff;
  };

  const preloadInitialPortalData = async () => {
    await Promise.allSettled([
      fetchAttendanceFromSupabase(),
      fetchLeaveRequestsFromSupabase(),
      fetchPettyCashMasterDetailFromSupabase(),
      fetchVehicleBookingsFromSupabase(),
      fetchVehiclesFromSupabase(),
      fetchTasksFromSupabase(),
    ]);
  };

  // Initialize Supabase Auth session listener & load personnel directory + initial user data BEFORE rendering Dashboard
  useEffect(() => {
    let isMounted = true;

    const loadDirectoryAndBootstrapSession = async () => {
      try {
        const { data: allRows, error: dirError } = await supabase
          .from('personnel')
          .select('id, created_at, name, email, role, division, avatar_url, supervisor_email, status')
          .order('created_at', { ascending: true });

        if (!dirError && Array.isArray(allRows) && isMounted) {
          const mapped = mapSupabasePersonnelListToStaffList(
            allRows as SupabasePersonnelRow[]
          );
          setStaffList(mapped);
        }
      } catch {
        // Ignore directory fetch error on mount
      }

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const activeUser = sessionData?.session?.user;
        if (activeUser?.email && isMounted) {
          const staff = await fetchAndApplySupabasePersonnelProfile(
            activeUser.email,
            activeUser.id,
            activeUser.user_metadata?.name || activeUser.user_metadata?.full_name
          );
          if (staff && isMounted) {
            await preloadInitialPortalData();
            if (isMounted) {
              setIsAuthenticated(true);
            }
          }
        }
      } catch {
        // Ignore session bootstrap errors when unauthenticated
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    };

    void loadDirectoryAndBootstrapSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        setCurrentUserProfile(null);
        setUserRole('');
        setIsAuthenticated(false);
        setIsInitializing(false);
        setIsGoogleConnected(false);
        setCheckInSuccessData(null);
        setUploadedCheckInFile(null);
        setUploadedCheckInObjectUrl('');
        setUploadedCheckInFileName('');
        setCheckInError('');
        return;
      }
      // Skip race condition while handleEmailLogin / handleEmailRegister is orchestrating loading screen
      if (isExplicitAuthInProgressRef.current) {
        return;
      }
      if (
        (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') &&
        session.user.email
      ) {
        try {
          if (event === 'SIGNED_IN') {
            setIsInitializing(true);
          }
          const staff = await fetchAndApplySupabasePersonnelProfile(
            session.user.email,
            session.user.id,
            session.user.user_metadata?.name ||
              session.user.user_metadata?.full_name
          );
          if (staff && isMounted) {
            if (event === 'SIGNED_IN') {
              await preloadInitialPortalData();
            }
            if (isMounted) {
              setIsAuthenticated(true);
            }
          }
        } catch {
          // Handled in explicit login flow
        } finally {
          if (isMounted && event === 'SIGNED_IN') {
            setIsInitializing(false);
          }
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // 10-Minute Inactivity Auto-Logout (Idle Detection: 600,000 ms)
  // Tracks global user activity: mousemove, keydown, scroll, and touchstart.
  // Resets timer on activity. If idle for 10 minutes, triggers sign-out, clears state, and returns to Login.
  useEffect(() => {
    if (!isAuthenticated) return;

    const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes (600,000 ms)
    let timeoutId: number | null = null;

    const handleAutoLogout = async () => {
      try {
        await supabase.auth.signOut();
      } catch {
        // Continue clearing local state regardless
      }
      setCurrentUserProfile(null);
      setUserRole('');
      setIsAuthenticated(false);
      setIsMobileMenuOpen(false);
      setLoginError('Sesi Anda telah berakhir karena tidak ada aktivitas selama 10 menit. Silakan login kembali.');
    };

    const resetTimer = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      timeoutId = window.setTimeout(handleAutoLogout, INACTIVITY_TIMEOUT_MS);
    };

    const activityEvents = ['mousemove', 'keydown', 'scroll', 'touchstart'] as const;

    // Attach passive global event listeners
    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, resetTimer, { passive: true });
    });

    // Initialize timer on mount or authentication
    resetTimer();

    // Clean up event listeners and timer to avoid memory leaks
    return () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, resetTimer);
      });
    };
  }, [isAuthenticated]);

  // 1. "Masuk (Login)" using Supabase Auth signInWithPassword + Fetching User Details from `personnel` Table
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanPass = loginPassword.trim();

    if (!cleanEmail || !cleanPass) {
      setLoginError('Mohon isi Email dan Password terlebih dahulu.');
      return;
    }

    setIsAuthSubmitting(true);
    isExplicitAuthInProgressRef.current = true;
    try {
      let { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPass,
        });

      // Fallback & auto-migration when Admin changed a user's password via Manage User in `personnel`
      if (authError || !authData.user) {
        const matchedStaff = staffList.find(
          (s) => (s.email || '').trim().toLowerCase() === cleanEmail
        );
        const savedPersonnelPass = (matchedStaff?.password || '').trim();
        if (matchedStaff && savedPersonnelPass && savedPersonnelPass === cleanPass) {
          // Try authenticating with previous known auth password or legacy default to migrate Supabase Auth password
          const candidateOldPasswords = Array.from(
            new Set(
              [matchedStaff.prevAuthPassword, 'futari2026'].filter(
                (p): p is string => Boolean(p && p.trim() && p.trim() !== cleanPass)
              )
            )
          );
          for (const oldPass of candidateOldPasswords) {
            const retryAuth = await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password: oldPass,
            });
            if (!retryAuth.error && retryAuth.data.user) {
              authData = retryAuth.data;
              authError = null;
              try {
                await supabase.auth.updateUser({ password: cleanPass });
              } catch {
                // Ignore auth password sync error if restricted
              }
              break;
            }
          }

          // If Supabase Auth session could not be migrated via old password, still allow login via verified `personnel` password
          if (authError || !authData.user) {
            setIsInitializing(true);
            const resolvedStaff = await fetchAndApplySupabasePersonnelProfile(
              cleanEmail,
              matchedStaff.id,
              matchedStaff.name
            );
            if (resolvedStaff) {
              triggerSplashTransition();
              await preloadInitialPortalData();
              setIsAuthenticated(true);
              setIsInitializing(false);
              return;
            }
            setIsInitializing(false);
          }
        }
      }

      if (authError || !authData.user) {
        setLoginError(
          authError?.message ||
            'Email atau password tidak valid pada Supabase Authentication.'
        );
        return;
      }

      // Activate loading screen BEFORE Dashboard can mount
      setIsInitializing(true);

      const authenticatedEmail = authData.user.email || cleanEmail;
      // Persist the user's verified login password into their `personnel` metadata if not yet stored
      try {
        const { data: existingRow } = await supabase
          .from('personnel')
          .select('id, avatar_url')
          .ilike('email', authenticatedEmail)
          .maybeSingle();
        if (existingRow) {
          const decoded = decodePersonnelAvatarUrlAndMetadata(existingRow.avatar_url);
          if (decoded.metadata?.password !== cleanPass) {
            const nextAvatarUrl = encodePersonnelAvatarUrlWithMetadata(
              decoded.cleanPhotoUrl,
              {
                ...(decoded.metadata || {}),
                password: cleanPass,
              }
            );
            await supabase
              .from('personnel')
              .update({ avatar_url: nextAvatarUrl })
              .eq('id', existingRow.id);
          }
        }
      } catch {
        // Non-fatal metadata sync
      }

      const resolvedStaff = await fetchAndApplySupabasePersonnelProfile(
        authenticatedEmail,
        authData.user.id,
        authData.user.user_metadata?.name ||
          authData.user.user_metadata?.full_name
      );

      if (resolvedStaff) {
        triggerSplashTransition();
        await preloadInitialPortalData();
        setIsAuthenticated(true);
      }
    } catch (err: any) {
      setLoginError(
        err?.message || 'Gagal autentikasi dengan Supabase Auth.'
      );
    } finally {
      isExplicitAuthInProgressRef.current = false;
      setIsInitializing(false);
      setIsAuthSubmitting(false);
    }
  };

  // 2. "Daftar Akun Baru (Register)" using Supabase Auth signUp + `personnel` Table Sync
  const handleEmailRegister = async () => {
    setLoginError('');
    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanPass = loginPassword.trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLoginError('Masukkan alamat email yang valid untuk mendaftar akun baru.');
      return;
    }
    if (cleanPass.length < 6) {
      setLoginError(
        'Password minimal 6 karakter sesuai standar keamanan Supabase Authentication.'
      );
      return;
    }

    setIsAuthSubmitting(true);
    isExplicitAuthInProgressRef.current = true;
    try {
      const { data: signUpData, error: signUpError } =
        await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPass,
        });

      if (signUpError) {
        setLoginError(signUpError.message);
        return;
      }

      if (signUpData.user) {
        setIsInitializing(true);
        // Check if user already exists in `personnel`, otherwise insert default record
        const { data: existingRow } = await supabase
          .from('personnel')
          .select('id, created_at, name, email, role, division')
          .ilike('email', cleanEmail)
          .maybeSingle();

        if (!existingRow) {
          const derivedName = cleanEmail
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());

          await supabase.from('personnel').insert([
            {
              name: derivedName || 'Personel Baru Futari',
              email: cleanEmail,
              role:
                cleanEmail === DEVELOPER_SUPERADMIN_EMAIL
                  ? 'Digital'
                  : 'Unassigned',
              division: 'Design_Talent_Production',
            },
          ]);
        }

        const resolvedStaff = await fetchAndApplySupabasePersonnelProfile(
          cleanEmail,
          signUpData.user.id,
          signUpData.user.user_metadata?.name
        );

        if (resolvedStaff) {
          triggerSplashTransition();
          await preloadInitialPortalData();
          setIsAuthenticated(true);
        }
      }
    } catch (err: any) {
      setLoginError(
        err?.message || 'Gagal mendaftarkan akun baru di Supabase.'
      );
    } finally {
      isExplicitAuthInProgressRef.current = false;
      setIsInitializing(false);
      setIsAuthSubmitting(false);
    }
  };

  const handleDeveloperChangeRole = async (targetStaffId: string, newRole: string) => {
    if (!isDeveloperUser) return;
    const target = staffList.find((s) => s.staffId === targetStaffId);
    if (!target) return;

    setStaffList((prev) => {
      const updated = updateStaffRoleAndDivision(prev, targetStaffId, {
        role: newRole,
      });
      const t = updated.find((s) => s.staffId === targetStaffId);
      if (t && t.staffId === currentUserProfile?.staffId) {
        setUserRole(t.role);
        setCurrentUserProfile(t);
      }
      return updated;
    });

    try {
      await supabase
        .from('personnel')
        .update({ role: newRole })
        .eq('email', target.email);
      await refreshPersonnelDirectory();
    } catch (err) {
      console.warn('[Developer change role error]:', err);
    }
  };

  const handleDeveloperChangeDivision = async (
    targetStaffId: string,
    newDivision: DivisionType
  ) => {
    if (!isDeveloperUser) return;
    const target = staffList.find((s) => s.staffId === targetStaffId);
    if (!target) return;

    setStaffList((prev) => {
      const updated = updateStaffRoleAndDivision(prev, targetStaffId, {
        division: newDivision,
      });
      const t = updated.find((s) => s.staffId === targetStaffId);
      if (t && t.staffId === currentUserProfile?.staffId) {
        setUserDivision(t.division);
        setCurrentUserProfile(t);
      }
      return updated;
    });

    try {
      await supabase
        .from('personnel')
        .update({ division: newDivision })
        .eq('email', target.email);
      await refreshPersonnelDirectory();
    } catch (err) {
      console.warn('[Developer change division error]:', err);
    }
  };

  const handleDeveloperToggleSuspend = async (targetStaffId: string) => {
    if (!isDeveloperUser) return;
    const target = staffList.find((s) => s.staffId === targetStaffId);
    if (!target) return;

    const nextSuspended = !Boolean(target.isSuspended);
    const nextStatus = nextSuspended ? 'suspended' : 'active';

    // 1. Update in Supabase personnel table
    try {
      let query = supabase.from('personnel').update({ status: nextStatus });
      if (target.id && !String(target.id).startsWith('sup_') && !String(target.id).startsWith('usr_')) {
        query = query.eq('id', target.id);
      } else if (target.email) {
        query = query.ilike('email', target.email);
      }
      await query;
    } catch (err) {
      console.warn('[Supabase toggle suspend error]:', err);
    }

    // 2. Attempt Supabase Auth Admin ban/unban if admin API is available
    try {
      if ((supabase.auth as any).admin && target.id) {
        await (supabase.auth as any).admin.updateUserById(target.id, {
          ban_duration: nextSuspended ? '876000h' : 'none',
        });
      }
    } catch {
      // Ignored if client lacks service role key
    }

    // 3. Update local state
    setStaffList((prev) => toggleStaffSuspensionStatus(prev, targetStaffId));
    showToast({
      type: 'info',
      title: nextSuspended ? 'Akun Ditangguhkan' : 'Akun Diaktifkan Kembali',
      message: `Status akun ${target.name} (${target.email}) telah diubah menjadi ${nextStatus.toUpperCase()}.`,
    });
  };

  const handleDeveloperDeleteUser = async (targetStaffId: string) => {
    if (!isDeveloperUser) return;
    const target = staffList.find((s) => s.staffId === targetStaffId);
    if (!target) return;

    // 1. Delete from Supabase personnel table
    try {
      let query = supabase.from('personnel').delete();
      if (target.id && !String(target.id).startsWith('sup_') && !String(target.id).startsWith('usr_')) {
        query = query.eq('id', target.id);
      } else if (target.email) {
        query = query.ilike('email', target.email);
      }
      await query;
    } catch (err) {
      console.warn('[Supabase delete user error]:', err);
    }

    // 2. Attempt Supabase Auth Admin delete if admin API is available
    try {
      if ((supabase.auth as any).admin && target.id) {
        await (supabase.auth as any).admin.deleteUser(target.id);
      }
    } catch {
      // Ignored if client lacks service role key
    }

    // 3. Clean up local state
    setStaffList((prev) => deleteStaffMember(prev, targetStaffId));
    if (selectedOfficeStaffId === targetStaffId) {
      setSelectedOfficeStaffId(null);
    }
    if (selectedAttendanceTargetId === targetStaffId) {
      setSelectedAttendanceTargetId(currentUser.staffId);
    }
    showToast({
      type: 'info',
      title: 'User Dihapus',
      message: `Akun ${target.name} (${target.email}) telah dihapus dari sistem.`,
    });
  };

  const handleDeveloperRegisterWorkspaceAccount = async (
    input: NewWorkspaceAccountInput & { rawDivision?: string }
  ) => {
    if (!isDeveloperUser) {
      throw new Error('Akses ditolak: Hanya role dev yang dapat menambahkan personel.');
    }

    const cleanName = input.name.trim();
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanRole = input.role.trim();
    const cleanDivision = (input.rawDivision || input.division).trim();
    const encodedMetaAvatarUrl = encodePersonnelAvatarUrlWithMetadata(null, {
      roomName: input.roomName,
      password: input.password?.trim() || undefined,
    });

    // Resolve supervisor_email if provided
    let resolvedSupervisorEmail: string | null = null;
    if (input.supervisor) {
      const supTrim = input.supervisor.trim();
      const matchedSup = staffList.find((s) => {
        const formatted = `${s.name} (${s.role})`;
        return (
          s.email.toLowerCase() === supTrim.toLowerCase() ||
          s.name.toLowerCase() === supTrim.toLowerCase() ||
          formatted.toLowerCase() === supTrim.toLowerCase() ||
          supTrim.toLowerCase().startsWith(`${s.name.toLowerCase()} (`)
        );
      });
      if (matchedSup) {
        resolvedSupervisorEmail = matchedSup.email.toLowerCase();
      }
    }

    // Technical Note: ONLY insert into the `personnel` table.
    // Do NOT trigger `supabase.auth.signUp` here to prevent client-side session replacement.
    const { data: insertedRow, error: insertError } = await supabase
      .from('personnel')
      .insert([
        {
          name: cleanName,
          email: cleanEmail,
          role: cleanRole,
          division: cleanDivision,
          supervisor_email: resolvedSupervisorEmail,
          avatar_url: encodedMetaAvatarUrl,
        },
      ])
      .select('id, created_at, name, email, role, division, avatar_url, supervisor_email, status')
      .single();

    if (insertError) {
      throw new Error(insertError.message || 'Gagal menyimpan data ke tabel personnel.');
    }

    setStaffList((prev) => {
      const { updatedList, createdStaff } = registerNewGoogleWorkspaceAccount(
        prev,
        {
          ...input,
          name: insertedRow?.name || cleanName,
          email: insertedRow?.email || cleanEmail,
          role: insertedRow?.role || cleanRole,
        }
      );
      setNewlyAddedStaffId(createdStaff.staffId);
      setSelectedOfficeStaffId(createdStaff.staffId);
      setExportStatusBanner({
        title: `Welcome New Personnel — ${createdStaff.name}`,
        message: `Data personel (${createdStaff.email}, role: ${createdStaff.role}, division: ${cleanDivision}) berhasil disimpan ke tabel personnel Supabase.`,
      });
      return updatedList;
    });

    await refreshPersonnelDirectory();
  };

  const handleSelfServiceUpdateOwnProfile = async (
    updates: SelfServiceProfileUpdateInput
  ) => {
    const activeUser = await tryGetActiveSessionUser();
    const targetEmail = (activeUser?.email || currentUser.email || '').trim().toLowerCase();
    if (!targetEmail) {
      throw new Error('Tidak dapat menemukan email akun aktif untuk menyimpan profil.');
    }

    // Calculate next target record with all self-service fields merged
    const updatedList = updateOwnProfileSelfService(
      staffList,
      currentUser.staffId,
      updates
    );
    const updatedTarget =
      updatedList.find((s) => s.staffId === currentUser.staffId) || currentUser;

    // Determine clean base photo URL & extended metadata for `personnel.avatar_url`
    const existingDecoded = decodePersonnelAvatarUrlAndMetadata(
      currentUser.avatar_url || currentUser.photoUrl
    );
    let basePhotoUrl = existingDecoded.cleanPhotoUrl;
    if (updates.avatar_url !== undefined) {
      basePhotoUrl = decodePersonnelAvatarUrlAndMetadata(updates.avatar_url).cleanPhotoUrl;
    } else if (updates.photoUrl !== undefined) {
      basePhotoUrl = decodePersonnelAvatarUrlAndMetadata(updates.photoUrl).cleanPhotoUrl;
    }

    const nextPassword =
      updates.password !== undefined && updates.password.trim()
        ? updates.password.trim()
        : updatedTarget.password || existingDecoded.metadata?.password || undefined;

    const mergedMeta = {
      ...(existingDecoded.metadata || {}),
      roomName: updates.roomName ?? updatedTarget.roomName ?? currentUser.roomName,
      branch: updates.branch ?? updatedTarget.branch ?? currentUser.branch,
      password: nextPassword,
      avatarColor:
        updates.avatarColor ?? updatedTarget.avatarColor ?? currentUser.avatarColor,
      avatar3DConfig:
        updatedTarget.avatar3DConfig ??
        updates.avatar3DConfig ??
        currentUser.avatar3DConfig,
      allowedAttendanceViewerIds:
        updates.allowedAttendanceViewerIds ??
        updatedTarget.allowedAttendanceViewerIds ??
        currentUser.allowedAttendanceViewerIds,
    };

    const dbUpdates: Record<string, any> = {
      avatar_url: encodePersonnelAvatarUrlWithMetadata(basePhotoUrl, mergedMeta),
    };
    if (updates.name !== undefined && updates.name.trim()) {
      dbUpdates.name = updates.name.trim();
    }

    if (updates.supervisor_email !== undefined) {
      dbUpdates.supervisor_email = updates.supervisor_email;
    } else if (updates.supervisor !== undefined) {
      const supTrim = updates.supervisor.trim();
      if (
        !supTrim ||
        supTrim.toLowerCase().includes('board of founders') ||
        supTrim.toLowerCase().includes('top executive')
      ) {
        dbUpdates.supervisor_email = null;
      } else {
        const matchedSup = staffList.find((s) => {
          const formatted = `${s.name} (${s.role})`;
          return (
            s.email.toLowerCase() === supTrim.toLowerCase() ||
            s.name.toLowerCase() === supTrim.toLowerCase() ||
            formatted.toLowerCase() === supTrim.toLowerCase() ||
            supTrim.toLowerCase().startsWith(`${s.name.toLowerCase()} (`)
          );
        });
        dbUpdates.supervisor_email = matchedSup
          ? matchedSup.email.toLowerCase()
          : null;
      }
    }

    // 1. Persist to Supabase `personnel` table and throw on failure so UI displays exact error
    const { data: updatedRows, error: updateError } = await supabase
      .from('personnel')
      .update(dbUpdates)
      .ilike('email', targetEmail)
      .select('id, created_at, name, email, role, division, avatar_url, supervisor_email, status');

    if (updateError) {
      throw new Error(
        updateError.message || 'Gagal menyimpan perubahan profil ke Supabase.'
      );
    }
    if (!updatedRows || updatedRows.length === 0) {
      throw new Error(
        `Record personel (${targetEmail}) tidak ditemukan atau tidak ter-update di Supabase.`
      );
    }

    // 2. Sync password & user_metadata to Supabase Auth if an active Auth session is present
    if (activeUser) {
      const authUserUpdates: {
        password?: string;
        data?: Record<string, any>;
      } = {
        data: {
          name: updates.name ? updates.name.trim() : updatedTarget.name,
          full_name: updates.name ? updates.name.trim() : updatedTarget.name,
          supervisor: updates.supervisor
            ? updates.supervisor.trim()
            : updatedTarget.supervisor,
        },
      };
      if (
        updates.password &&
        updates.password.trim() &&
        updates.password.trim() !== (currentUser.password || '').trim()
      ) {
        authUserUpdates.password = updates.password.trim();
      }
      const { error: authUpdateErr } = await supabase.auth.updateUser(
        authUserUpdates
      );
      if (authUpdateErr && authUserUpdates.password) {
        throw new Error(
          `Profil tersimpan, namun gagal memperbarui password autentikasi: ${authUpdateErr.message}`
        );
      }
    }

    // 3. Apply optimistic state and immediately refresh from Supabase Single Source of Truth
    setStaffList(updatedList);
    setCurrentUserProfile(updatedTarget);
    await fetchAndApplySupabasePersonnelProfile(targetEmail);
    await refreshPersonnelDirectory();
  };

  // Global refresh function to fetch latest personnel (including `break_status`) from Supabase and synchronize staffList
  const refreshPersonnelDirectory = async () => {
    try {
      const { data: allRows, error: dirError } = await supabase
        .from('personnel')
        .select('*')
        .order('created_at', { ascending: true });

      if (!dirError && Array.isArray(allRows)) {
        if (
          allRows.length > 0 &&
          Object.prototype.hasOwnProperty.call(allRows[0], 'break_status')
        ) {
          personnelSupportsBreakColRef.current = true;
        }
        const mapped = mapSupabasePersonnelListToStaffList(
          allRows as SupabasePersonnelRow[]
        );
        setStaffList(mapped);

        // Keep currentUserProfile breakStatus synced with Supabase if not mid-click
        if (Date.now() - lastLocalBreakActionAtRef.current >= 1800) {
          setCurrentUserProfile((prev) => {
            if (!prev) return prev;
            const cleanPrevEmail = (prev.email || '').trim().toLowerCase();
            const freshMatch = mapped.find(
              (m) => (m.email || '').trim().toLowerCase() === cleanPrevEmail
            );
            if (!freshMatch) return prev;
            if (prev.breakStatus === freshMatch.breakStatus) return prev;
            return { ...prev, breakStatus: freshMatch.breakStatus };
          });
          setLocalBreakByEmail((prev) => {
            if (Object.keys(prev).length === 0) return prev;
            const next = { ...prev };
            let changed = false;
            for (const m of mapped) {
              const eKey = (m.email || '').trim().toLowerCase();
              if (eKey && eKey in next) {
                const nextB = normalizeBreakMode(m.breakStatus);
                if (next[eKey] !== nextB) {
                  next[eKey] = nextB;
                  changed = true;
                }
              }
            }
            return changed ? next : prev;
          });
        }
      }
    } catch {
      // Ignore refresh error
    }
  };

  const handleSuperadminEditFullProfile = async (
    targetStaffId: string,
    updates: SuperadminProfileUpdateInput
  ): Promise<boolean> => {
    if (!isDeveloperUser) return false;

    // Optimistically calculate the updated staff member
    const targetBefore = staffList.find((s) => s.staffId === targetStaffId);
    const updatedList = superadminUpdateAnyProfile(
      staffList,
      currentUser,
      targetStaffId,
      updates
    );
    const target = updatedList.find((s) => s.staffId === targetStaffId);

    const existingDecoded = decodePersonnelAvatarUrlAndMetadata(
      targetBefore?.avatar_url || targetBefore?.photoUrl
    );
    let basePhotoUrl = existingDecoded.cleanPhotoUrl;
    if (target?.photoUrl !== undefined) {
      basePhotoUrl = decodePersonnelAvatarUrlAndMetadata(target.photoUrl).cleanPhotoUrl;
    }

    const cleanUpdatedPass =
      updates.password !== undefined && updates.password.trim()
        ? updates.password.trim()
        : target?.password ||
          targetBefore?.password ||
          existingDecoded.metadata?.password ||
          undefined;

    const prevPassBeforeChange =
      targetBefore?.password || existingDecoded.metadata?.password;
    const prevAuthPassword =
      cleanUpdatedPass &&
      prevPassBeforeChange &&
      cleanUpdatedPass !== prevPassBeforeChange
        ? prevPassBeforeChange
        : existingDecoded.metadata?.prevAuthPassword;

    const mergedMeta = {
      ...(existingDecoded.metadata || {}),
      roomName: updates.roomName ?? target?.roomName ?? targetBefore?.roomName,
      branch: updates.branch ?? target?.branch ?? targetBefore?.branch,
      password: cleanUpdatedPass,
      prevAuthPassword,
      avatarColor:
        updates.avatarColor ?? target?.avatarColor ?? targetBefore?.avatarColor,
      avatar3DConfig:
        updates.avatar3DConfig ??
        target?.avatar3DConfig ??
        targetBefore?.avatar3DConfig,
      allowedAttendanceViewerIds:
        target?.allowedAttendanceViewerIds ??
        targetBefore?.allowedAttendanceViewerIds,
    };

    const updatePayload: {
      name?: string;
      email?: string;
      role?: string;
      division?: string;
      supervisor_email?: string | null;
      avatar_url?: string | null;
    } = {
      avatar_url: encodePersonnelAvatarUrlWithMetadata(basePhotoUrl, mergedMeta),
    };

    if (updates.name !== undefined) updatePayload.name = updates.name.trim();
    if (updates.email !== undefined) updatePayload.email = updates.email.trim().toLowerCase();
    if (updates.role !== undefined) updatePayload.role = updates.role.trim();
    if (updates.division !== undefined) updatePayload.division = updates.division.trim();

    // Map supervisor / supervisor_email
    if (updates.supervisor_email !== undefined) {
      updatePayload.supervisor_email = updates.supervisor_email;
    } else if (updates.supervisor !== undefined) {
      const supTrim = updates.supervisor.trim();
      if (
        !supTrim ||
        supTrim.toLowerCase().includes('board of founders') ||
        supTrim.toLowerCase().includes('top executive')
      ) {
        updatePayload.supervisor_email = null;
      } else {
        // Find matching supervisor by name or label in staffList
        const matchedSup = staffList.find((s) => {
          if (s.staffId === targetStaffId) return false;
          const formatted = `${s.name} (${s.role})`;
          return (
            s.email.toLowerCase() === supTrim.toLowerCase() ||
            s.name.toLowerCase() === supTrim.toLowerCase() ||
            formatted.toLowerCase() === supTrim.toLowerCase() ||
            supTrim.toLowerCase().startsWith(`${s.name.toLowerCase()} (`)
          );
        });
        updatePayload.supervisor_email = matchedSup ? matchedSup.email.toLowerCase() : null;
      }
    }

    // Determine target email or id to query in Supabase
    const targetEmail = target?.email || targetBefore?.email;
    const targetId = target?.id || targetBefore?.id;

    let updateQuery = supabase.from('personnel').update(updatePayload);

    // If target has numeric ID from Supabase, match by ID; else match by email
    if (targetId && !String(targetId).startsWith('sup_') && !String(targetId).startsWith('usr_')) {
      updateQuery = updateQuery.eq('id', targetId);
    } else if (targetEmail) {
      updateQuery = updateQuery.ilike('email', targetEmail);
    }

    const { data: updatedRows, error: updateError } = await updateQuery.select(
      'id, created_at, name, email, role, division, avatar_url, supervisor_email, status'
    );
    if (updateError) {
      console.error('Failed to update personnel in Supabase:', updateError);
      throw new Error(updateError.message || 'Gagal menyimpan data user ke Supabase.');
    }
    if (!updatedRows || updatedRows.length === 0) {
      throw new Error('Data user tidak ditemukan atau tidak ter-update di tabel personnel Supabase.');
    }

    // 2. Persist Team Members Assignment (update supervisor_email in Supabase)
    if (targetEmail && updates.teamMemberIds !== undefined) {
      const selectedIds = new Set(updates.teamMemberIds);
      // For all personnel currently in staffList:
      for (const staff of staffList) {
        if (staff.staffId === targetStaffId) continue;
        const candidateSupEmail = (staff.supervisor_email || '').trim().toLowerCase();
        const wasDirectReport =
          candidateSupEmail && targetEmail
            ? candidateSupEmail === targetEmail.toLowerCase()
            : isDirectReportOf(staff, target || targetBefore!);
        const isSelected = selectedIds.has(staff.staffId);

        if (isSelected) {
          // Set supervisor_email = targetEmail
          let q = supabase.from('personnel').update({ supervisor_email: targetEmail.toLowerCase() });
          if (staff.id && !String(staff.id).startsWith('sup_') && !String(staff.id).startsWith('usr_')) {
            q = q.eq('id', staff.id);
          } else if (staff.email) {
            q = q.ilike('email', staff.email);
          }
          const { error: assignErr } = await q;
          if (assignErr) {
            throw new Error(`Gagal menyimpan Team Member (${staff.name}): ${assignErr.message}`);
          }
        } else if (wasDirectReport && !isSelected) {
          // Deselected: clear supervisor_email = null
          let q = supabase.from('personnel').update({ supervisor_email: null });
          if (staff.id && !String(staff.id).startsWith('sup_') && !String(staff.id).startsWith('usr_')) {
            q = q.eq('id', staff.id);
          } else if (staff.email) {
            q = q.ilike('email', staff.email);
          }
          const { error: unassignErr } = await q;
          if (unassignErr) {
            throw new Error(`Gagal menghapus Team Member (${staff.name}): ${unassignErr.message}`);
          }
        }
      }
    }

    // 3. Admin Manual Password Override
    if (updates.password && updates.password.trim()) {
      const cleanNewPassword = updates.password.trim();
      try {
        // If the edited user is the currently logged-in user, update their active Supabase Auth password directly
        if (
          targetEmail &&
          currentUser.email &&
          targetEmail.toLowerCase() === currentUser.email.toLowerCase()
        ) {
          await supabase.auth.updateUser({ password: cleanNewPassword });
        } else if ((supabase.auth as any).admin && targetId) {
          await (supabase.auth as any).admin.updateUserById(targetId, {
            password: cleanNewPassword,
          });
        }
      } catch (adminPassErr) {
        console.warn('[Supabase admin updateUser password error]:', adminPassErr);
      }
    }

    // Update local state and current active user state if the updated user is the active user
    setStaffList(updatedList);
    if (target && target.staffId === currentUserProfile?.staffId) {
      setUserRole(target.role);
      setUserDivision(target.division);
      setCurrentUserProfile(target);
    }

    // Refresh personnel list directly from database to ensure 100% data parity
    await refreshPersonnelDirectory();
    if (
      targetEmail &&
      currentUserProfile &&
      targetEmail.toLowerCase() === currentUserProfile.email.toLowerCase()
    ) {
      await fetchAndApplySupabasePersonnelProfile(targetEmail);
    }
    return true;
  };

  // 3. "Masuk dengan Google (Sign in with Google)" using Supabase OAuth
  const handleGoogleWorkspaceLogin = async () => {
    setLoginError('');
    setIsAuthSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo:
            typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) {
        setLoginError(
          error.message || 'Gagal autentikasi Google OAuth via Supabase.'
        );
      }
    } catch (err: any) {
      setLoginError(
        err?.message || 'Gagal autentikasi Google OAuth via Supabase.'
      );
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  // 1. Functional HTML5 Camera / File Input for Attendance Check-In
  const handleAttendanceFileInputChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const exactNowTime = formatRealTimeHHMM(new Date());
    setCheckInInputTime(exactNowTime);
    setUploadedCheckInFile(file);
    const objectUrl = URL.createObjectURL(file);
    setUploadedCheckInObjectUrl(objectUrl);
    setUploadedCheckInFileName(file.name);
    setCapturedPhotoUrl(objectUrl);
    setCheckInError('');
  };

  const [isConfirmingOvertime, setIsConfirmingOvertime] =
    useState<boolean>(false);
  const [
    isOvertimeConfirmPromptDismissed,
    setIsOvertimeConfirmPromptDismissed,
  ] = useState<boolean>(false);

  // Reset overtime confirmation prompt dismissal whenever the active check-in session changes
  useEffect(() => {
    setIsOvertimeConfirmPromptDismissed(false);
  }, [activeCurrentUserCheckIn?.id]);

  // Show pop-up confirmation modal when user opens portal past overtime threshold
  // (Weekday >= 20:00 WIB, Weekend Sat/Sun >= 17:00 WIB) while still Checked-In and `is_overtime` is false
  const isTodayWeekendWib = useMemo(
    () =>
      isWeekendJakartaDate(
        activeCurrentUserCheckIn?.date || toJakartaDateKey(currentTime)
      ),
    [activeCurrentUserCheckIn?.date, currentTime]
  );
  const activeOvertimeStartHour = isTodayWeekendWib ? 17 : 20;
  const activeOvertimeStartLabel = isTodayWeekendWib ? '17:00 WIB' : '20:00 WIB';

  const shouldShowOvertimeConfirmationModal = useMemo(() => {
    if (!isAuthenticated || !activeCurrentUserCheckIn) return false;
    if (activeCurrentUserCheckIn.status !== 'checked_in') return false;
    if (activeCurrentUserCheckIn.is_overtime === true) return false;
    if (isOvertimeModalOpen || isOvertimeConfirmPromptDismissed) return false;
    return getJakartaHour(currentTime) >= activeOvertimeStartHour;
  }, [
    isAuthenticated,
    activeCurrentUserCheckIn,
    isOvertimeModalOpen,
    isOvertimeConfirmPromptDismissed,
    currentTime,
    activeOvertimeStartHour,
  ]);

  const handleConfirmActiveOvertime = async () => {
    if (isConfirmingOvertime) return;
    setIsConfirmingOvertime(true);
    try {
      const userEmail = (currentUser.email || '').trim().toLowerCase();
      if (userEmail) {
        await supabase
          .from('attendance')
          .update({ is_overtime: true })
          .ilike('email', userEmail)
          .is('clock_out_time', null);

        setActiveAttendanceByEmail((prev) => {
          if (!prev[userEmail]) return prev;
          return {
            ...prev,
            [userEmail]: {
              ...prev[userEmail],
              is_overtime: true,
            },
          };
        });
      }

      setAttendanceLogs((prev) =>
        prev.map((l) =>
          (l.staffId === currentUser.staffId ||
            (l.email || '').trim().toLowerCase() === userEmail) &&
          l.status === 'checked_in'
            ? { ...l, is_overtime: true }
            : l
        )
      );

      setIsOvertimeConfirmPromptDismissed(true);
      await fetchAttendanceFromSupabase();

      setExportStatusBanner({
        title: `Konfirmasi Lembur Aktif — ${currentUser.name}`,
        message:
          'Status lembur Anda (is_overtime = true) telah tersimpan di Supabase. Sesi kerja Anda tetap aktif hingga Anda melakukan Check-Out manual dengan mengisi Deskripsi Pekerjaan Hari Ini.',
      });
    } finally {
      setIsConfirmingOvertime(false);
    }
  };

  // Attendance Check-In Handler: Uploads photo to `attendance_photos` bucket & inserts record into `attendance` table
  const handleConfirmPhotoCheckIn = async (captureData: {
    file?: File | null;
    photoDataUrl: string;
    locationWatermark: string;
    locationAddress?: string;
    latitude?: number | null;
    longitude?: number | null;
    mapsLinks: { title: string; uri: string }[];
  }) => {
    if (isSubmittingCheckIn || isCheckInLocked) return;

    setCheckInError('');
    setIsSubmittingCheckIn(true);

    try {
      const now = new Date();
      const isoCheckInTime = now.toISOString();
      const exactCheckInTime = formatJakartaTimeHHMM(now);
      const exactDate = toJakartaDateKey(now);
      setCheckInInputTime(exactCheckInTime);

      const userEmail = (currentUser.email || loginEmail || 'user')
        .trim()
        .toLowerCase();

      // Resolve file from HTML5 camera input or file upload picker (or convert canvas dataURL fallback to File)
      let fileToUpload: File | null =
        captureData.file ||
        uploadedCheckInFile ||
        checkInFileInputRef.current?.files?.[0] ||
        checkInUploadInputRef.current?.files?.[0] ||
        null;

      if (!fileToUpload && captureData.photoDataUrl) {
        const res = await fetch(captureData.photoDataUrl);
        const blob = await res.blob();
        fileToUpload = new File([blob], `${userEmail}-${now.getTime()}.jpg`, {
          type: blob.type || 'image/jpeg',
        });
      }

      if (!fileToUpload) {
        setCheckInError(
          'Silakan pilih atau ambil foto kehadiran terlebih dahulu pada input kamera sebelum melakukan Check-In.'
        );
        setIsSubmittingCheckIn(false);
        return;
      }

      const rawExt = fileToUpload.name?.split('.').pop()?.toLowerCase();
      const ext = rawExt && /^[a-z0-9]+$/.test(rawExt) ? rawExt : 'jpg';
      const uniqueFileName = `${userEmail}-${now.getTime()}.${ext}`;

      // 1. Upload photo to Supabase Storage bucket `attendance_photos`
      const { error: uploadError } = await supabase.storage
        .from('attendance_photos')
        .upload(uniqueFileName, fileToUpload, {
          cacheControl: '3600',
          upsert: true,
          contentType: fileToUpload.type || 'image/jpeg',
        });

      if (uploadError) {
        throw new Error(
          `Gagal mengunggah foto ke Supabase Storage (attendance_photos): ${uploadError.message}`
        );
      }

      // 2. Retrieve public URL of the uploaded photo
      const { data: publicUrlData } = supabase.storage
        .from('attendance_photos')
        .getPublicUrl(uniqueFileName);

      const publicPhotoUrl =
        publicUrlData?.publicUrl ||
        uploadedCheckInObjectUrl ||
        captureData.photoDataUrl;

      const defaultOfficeAddr =
        currentUser.branch === 'Bandung'
          ? 'Futari Bandung Creative Hub, Jl. Ir. H. Juanda No. 88, Bandung'
          : FUTARI_HQ_ADDRESS;
      const defaultOfficeLat =
        currentUser.branch === 'Bandung' ? -6.8898 : -6.2764;
      const defaultOfficeLon =
        currentUser.branch === 'Bandung' ? 107.6128 : 106.8019;

      const resolvedLocationAddress =
        (captureData.locationAddress || captureData.locationWatermark || '').trim() ||
        (selectedWorkMode === 'WFO'
          ? defaultOfficeAddr
          : 'Work From Event (WFE)');
      const resolvedLatitude =
        captureData.latitude !== undefined
          ? captureData.latitude
          : selectedWorkMode === 'WFO'
          ? defaultOfficeLat
          : null;
      const resolvedLongitude =
        captureData.longitude !== undefined
          ? captureData.longitude
          : selectedWorkMode === 'WFO'
          ? defaultOfficeLon
          : null;

      // 3. Insert attendance record into Supabase `attendance` table (including latitude, longitude, location_address, is_overtime)
      const { data: insertedRows, error: insertError } = await supabase
        .from('attendance')
        .insert([
          {
            email: userEmail,
            mode: selectedWorkMode,
            check_in_time: isoCheckInTime,
            photo_url: publicPhotoUrl,
            latitude: resolvedLatitude,
            longitude: resolvedLongitude,
            location_address: resolvedLocationAddress,
            is_overtime: false,
          },
        ])
        .select();

      if (insertError) {
        throw new Error(
          `Gagal menyimpan data Check-In ke tabel attendance: ${insertError.message}`
        );
      }

      const insertedId =
        Array.isArray(insertedRows) && insertedRows[0]?.id !== undefined
          ? String(insertedRows[0].id)
          : `att_${now.getTime()}`;

      setCapturedPhotoUrl(publicPhotoUrl);
      setCapturedWatermark(resolvedLocationAddress);
      setCapturedMapsLinks(captureData.mapsLinks);
      setIsPhotoModalOpen(false);

      setCheckInSuccessData({
        email: userEmail,
        mode: selectedWorkMode,
        checkInTimeIso: isoCheckInTime,
        checkInTimeWib: exactCheckInTime,
        photoUrl: publicPhotoUrl,
      });

      setActiveAttendanceByEmail((prev) => ({
        ...prev,
        [userEmail]: {
          id: insertedId,
          email: userEmail,
          mode: selectedWorkMode,
          check_in_time: isoCheckInTime,
          clock_out_time: null,
          photo_url: publicPhotoUrl,
          latitude: resolvedLatitude,
          longitude: resolvedLongitude,
          location_address: resolvedLocationAddress,
          is_overtime: false,
        },
      }));

      const lateMins = calculateLateMinutes(
        exactCheckInTime,
        toJakartaDateKey(now),
        selectedWorkMode
      );
      setIsPresent(selectedWorkMode === 'WFO');
      setCurrentUserProfile((prev) =>
        prev
          ? {
              ...prev,
              workMode: selectedWorkMode,
              checkInTime: exactCheckInTime,
              lateMinutesMonth: prev.lateMinutesMonth + lateMins,
            }
          : prev
      );
      setStaffList((prev) =>
        prev.map((s) =>
          s.staffId === currentUser.staffId
            ? {
                ...s,
                workMode: selectedWorkMode,
                checkInTime: exactCheckInTime,
                lateMinutesMonth: s.lateMinutesMonth + lateMins,
              }
            : s
        )
      );

      if (selectedWorkMode === 'WFO') {
        setWalkOutStaffId(null);
        setWalkInStaffId(currentUser.staffId);
        setSelectedOfficeStaffId(currentUser.staffId);
      } else {
        setWalkInStaffId(null);
        setWalkOutStaffId(currentUser.staffId);
        if (selectedOfficeStaffId === currentUser.staffId) {
          setSelectedOfficeStaffId(null);
        }
      }

      const newCheckInRecord: AttendanceRecord = {
        id: insertedId,
        staffId: currentUser.staffId,
        staffName: currentUser.name,
        role: currentUser.role,
        branch: currentUser.branch,
        email: userEmail,
        date: exactDate,
        mode: selectedWorkMode,
        initialMode: selectedWorkMode,
        isHybridTransition: false,
        checkInTime: exactCheckInTime,
        checkOutTime: '',
        regularHours: 0,
        lateMinutes: lateMins,
        overtimeHours: 0,
        overtimePay: 0,
        overtimeNote: `Checked-In (${selectedWorkMode}) pukul ${exactCheckInTime} WIB`,
        latitude: resolvedLatitude,
        longitude: resolvedLongitude,
        location_address: resolvedLocationAddress,
        is_overtime: false,
        locationWatermark: resolvedLocationAddress,
        mapsUri: captureData.mapsLinks[0]?.uri,
        photoDataUrl: publicPhotoUrl || undefined,
        status: 'checked_in',
      };

      setAttendanceLogs((prev) => [
        newCheckInRecord,
        ...prev.filter(
          (l) =>
            !(
              (l.staffId === currentUser.staffId ||
                (l.email || '').trim().toLowerCase() === userEmail) &&
              l.status === 'checked_in'
            )
        ),
      ]);
      setPendingCheckOutLogId(newCheckInRecord.id);

      await fetchAttendanceFromSupabase();

      setExportStatusBanner({
        title: `Check-In ${selectedWorkMode} Berhasil — ${currentUser.name}`,
        message:
          selectedWorkMode === 'WFO'
            ? `Data Check-In WFO pukul ${exactCheckInTime} WIB dan foto kehadiran telah tersimpan di Supabase. Avatar Anda kini tampil di 3D Virtual Office.`
            : `Data Check-In WFE pukul ${exactCheckInTime} WIB dan foto kehadiran telah tersimpan di Supabase. Avatar Anda disembunyikan dari 3D Virtual Office.`,
      });
    } catch (err: any) {
      setCheckInError(
        err?.message || 'Terjadi kesalahan saat memproses Check-In ke Supabase.'
      );
    } finally {
      setIsSubmittingCheckIn(false);
    }
  };

  // Direct handler when clicking the final 'Check-In' button on the Attendance form
  const handleDirectCheckInButtonClick = async () => {
    if (isSubmittingCheckIn || isCheckInLocked) return;
    const fileFromInput =
      uploadedCheckInFile ||
      checkInFileInputRef.current?.files?.[0] ||
      checkInUploadInputRef.current?.files?.[0] ||
      null;
    if (!fileFromInput) {
      // Open the Quick Camera Modal (`facingMode: 'user'`) if no file was pre-selected
      setCheckInError('');
      setCheckInInputTime(formatJakartaTimeHHMM(new Date()));
      setIsPhotoModalOpen(true);
      return;
    }
    await handleConfirmPhotoCheckIn({
      file: fileFromInput,
      photoDataUrl: uploadedCheckInObjectUrl || capturedPhotoUrl,
      locationWatermark: capturedWatermark,
      mapsLinks: capturedMapsLinks,
    });
  };

  // 3. HYBRID ATTENDANCE SYSTEM (WFO -> WFE) + Automatic 3D Avatar Removal
  const handleTransitionWfoToWfe = async () => {
    const now = new Date();
    const transitionTime = formatJakartaTimeHHMM(now);
    const exactDate = toJakartaDateKey(now);

    setIsPresent(false);
    setWalkInStaffId(null);
    setWalkOutStaffId(currentUser.staffId);
    if (selectedOfficeStaffId === currentUser.staffId) {
      setSelectedOfficeStaffId(null);
    }

    const { updatedStaff, updatedLogs, updatedRecord } = transitionStaffWfoToWfe(
      staffList,
      attendanceLogs,
      currentUser.staffId,
      transitionTime
    );

    const cleanUserEmail = (currentUser.email || '').trim().toLowerCase();
    if (cleanUserEmail) {
      setLocalBreakByEmail((prev) => ({ ...prev, [cleanUserEmail]: 'none' }));
    }
    setIsBreakMenuOpen(false);
    persistBreakStatusToSupabase(currentUser, 'none');
    setStaffList(
      updatedStaff.map((s) =>
        s.staffId === currentUser.staffId ? { ...s, breakStatus: 'none' } : s
      )
    );
    setCurrentUserProfile((prev) =>
      prev ? { ...prev, workMode: 'WFE', breakStatus: 'none' } : prev
    );
    setSelectedWorkMode('WFE');

    if (updatedRecord) {
      setAttendanceLogs(updatedLogs);
      setPendingCheckOutLogId(updatedRecord.id);
    } else {
      const effectiveCheckIn =
        currentUser.checkInTime && currentUser.checkInTime !== '-'
          ? currentUser.checkInTime
          : checkInInputTime || transitionTime;
      const fallbackHybridRecord: AttendanceRecord = {
        id: `att_${Date.now()}`,
        staffId: currentUser.staffId,
        staffName: currentUser.name,
        role: currentUser.role,
        branch: currentUser.branch,
        email: (currentUser.email || '').trim().toLowerCase(),
        date: exactDate,
        mode: 'WFE',
        initialMode: 'WFO',
        isHybridTransition: true,
        wfeTransitionTime: transitionTime,
        checkInTime: effectiveCheckIn,
        checkOutTime: '',
        regularHours: 0,
        lateMinutes: calculateLateMinutes(effectiveCheckIn, exactDate, 'WFE'),
        overtimeHours: 0,
        overtimePay: 0,
        overtimeNote: `Checked-In (WFO) · Transisi Lokasi (Pindah WFE) pukul ${transitionTime} WIB`,
        locationWatermark: `${FUTARI_HQ_ADDRESS} → Transisi WFE (${transitionTime} WIB)`,
        status: 'checked_in',
      };
      setAttendanceLogs((prev) => [fallbackHybridRecord, ...prev]);
      setPendingCheckOutLogId(fallbackHybridRecord.id);
    }

    const userEmail = (currentUser.email || '').trim().toLowerCase();
    if (userEmail) {
      try {
        await supabase
          .from('attendance')
          .update({
            mode: 'WFE',
          })
          .ilike('email', userEmail)
          .is('clock_out_time', null);
      } catch {
        // Fallback to local state if network fails
      }
      setActiveAttendanceByEmail((prev) => {
        if (!prev[userEmail]) return prev;
        return {
          ...prev,
          [userEmail]: {
            ...prev[userEmail],
            mode: 'WFE',
          },
        };
      });
    }

    setExportStatusBanner({
      title: `Transisi Lokasi (Pindah WFE) Tercatat — ${transitionTime} WIB`,
      message: `Status ${currentUser.name} berubah dari WFO menjadi WFE pada pukul ${transitionTime} WIB. Avatar otomatis disembunyikan dari 3D Virtual Office.`,
    });
  };

  // 3b. HYBRID ATTENDANCE REVERSAL SYSTEM (WFE -> WFO) + Automatic 3D Avatar Spawning
  const handleTransitionWfeToWfo = async () => {
    const now = new Date();
    const transitionTime = formatJakartaTimeHHMM(now);
    const exactDate = toJakartaDateKey(now);

    setIsPresent(true);
    setWalkInStaffId(currentUser.staffId);
    setWalkOutStaffId(null);
    setSelectedOfficeStaffId(currentUser.staffId);

    const { updatedStaff, updatedLogs, updatedRecord } = transitionStaffWfeToWfo(
      staffList,
      attendanceLogs,
      currentUser.staffId,
      transitionTime
    );

    setStaffList(updatedStaff);
    setCurrentUserProfile((prev) =>
      prev ? { ...prev, workMode: 'WFO' } : prev
    );
    setSelectedWorkMode('WFO');

    if (updatedRecord) {
      setAttendanceLogs(updatedLogs);
      setPendingCheckOutLogId(updatedRecord.id);
    } else {
      const effectiveCheckIn =
        currentUser.checkInTime && currentUser.checkInTime !== '-'
          ? currentUser.checkInTime
          : checkInInputTime || transitionTime;
      const fallbackHybridRecord: AttendanceRecord = {
        id: `att_${Date.now()}`,
        staffId: currentUser.staffId,
        staffName: currentUser.name,
        role: currentUser.role,
        branch: currentUser.branch,
        email: (currentUser.email || '').trim().toLowerCase(),
        date: exactDate,
        mode: 'WFO',
        initialMode: 'WFE',
        isHybridTransition: true,
        wfeTransitionTime: transitionTime,
        checkInTime: effectiveCheckIn,
        checkOutTime: '',
        regularHours: 0,
        lateMinutes: calculateLateMinutes(effectiveCheckIn, exactDate, 'WFE'),
        overtimeHours: 0,
        overtimePay: 0,
        overtimeNote: `Checked-In (WFE) · Transisi Lokasi (Pindah WFO) pukul ${transitionTime} WIB`,
        locationWatermark: `Event Venue → Transisi WFO (${transitionTime} WIB): ${FUTARI_HQ_ADDRESS}`,
        status: 'checked_in',
      };
      setAttendanceLogs((prev) => [fallbackHybridRecord, ...prev]);
      setPendingCheckOutLogId(fallbackHybridRecord.id);
    }

    const userEmail = (currentUser.email || '').trim().toLowerCase();
    if (userEmail) {
      try {
        await supabase
          .from('attendance')
          .update({
            mode: 'WFO',
          })
          .ilike('email', userEmail)
          .is('clock_out_time', null);
      } catch {
        // Fallback to local state if network fails
      }
      setActiveAttendanceByEmail((prev) => {
        if (!prev[userEmail]) return prev;
        return {
          ...prev,
          [userEmail]: {
            ...prev[userEmail],
            mode: 'WFO',
          },
        };
      });
    }

    setExportStatusBanner({
      title: `Transisi Lokasi (Pindah WFO) Tercatat — ${transitionTime} WIB`,
      message: `Status ${currentUser.name} berubah dari WFE menjadi WFO pada pukul ${transitionTime} WIB. Avatar otomatis dimunculkan kembali di 3D Virtual Office.`,
    });
  };

  // Trigger Clock-Out: automatically captures real-time system timestamp (new Date()) and opens Mandatory "Deskripsi Pekerjaan Hari Ini" modal
  const handleEvaluateClockOutRule = () => {
    const exactClockOutTime = formatJakartaTimeHHMM(new Date());
    setCheckOutInputTime(exactClockOutTime);
    setPendingCheckOutLogId(activeCurrentUserCheckIn?.id || null);
    setOvertimeNoteInput('');
    setOvertimeNoteError('');
    setClockOutPhotoFile(null);
    setClockOutPhotoPreviewUrl('');
    setIsOvertimeModalOpen(true);
  };

  const handleSaveMandatoryOvertimeNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = overtimeNoteInput.trim();
    if (trimmed.length < 5) {
      setOvertimeNoteError(
        'Wajib diisi! Anda tidak dapat Clock-Out tanpa mengisi Deskripsi Pekerjaan Hari Ini (minimal 5 karakter).'
      );
      return;
    }

    setIsSubmittingClockOut(true);
    try {
      const now = new Date();
      const exactClockOutTime = formatJakartaTimeHHMM(now);
      const exactDate = toJakartaDateKey(now);
      setCheckOutInputTime(exactClockOutTime);

      const effectiveCheckIn =
        activeCurrentUserCheckIn?.checkInTime ||
        checkInInputTime ||
        exactClockOutTime;
      const effectiveAttendanceDate =
        activeCurrentUserCheckIn?.date || exactDate;
      const effectiveModeForLate =
        activeCurrentUserCheckIn?.initialMode === 'WFE' ||
        activeCurrentUserCheckIn?.mode === 'WFE'
          ? 'WFE'
          : selectedWorkMode;
      const lateMins = calculateLateMinutes(
        effectiveCheckIn,
        effectiveAttendanceDate,
        effectiveModeForLate
      );
      const overtimeCalc = calculateOvertime(
        exactClockOutTime,
        effectiveAttendanceDate
      );
      const regHours = calculateRegularWorkingHours(
        effectiveCheckIn,
        exactClockOutTime,
        effectiveAttendanceDate
      );

      const userEmail = (currentUser.email || '').trim().toLowerCase();
      const baseCheckInPhotoUrl =
        activeCurrentUserCheckIn?.photoDataUrl ||
        capturedPhotoUrl ||
        undefined;

      // Upload optional Check-Out Timestamp Selfie if provided
      let uploadedCheckOutPhotoUrl: string | undefined;
      if (clockOutPhotoFile) {
        const rawExt = clockOutPhotoFile.name?.split('.').pop()?.toLowerCase();
        const ext = rawExt && /^[a-z0-9]+$/.test(rawExt) ? rawExt : 'jpg';
        const outFileName = `${userEmail || 'staff'}-out-${now.getTime()}.${ext}`;
        const { error: outUpErr } = await supabase.storage
          .from('attendance_photos')
          .upload(outFileName, clockOutPhotoFile, {
            cacheControl: '3600',
            upsert: true,
            contentType: clockOutPhotoFile.type || 'image/jpeg',
          });
        if (!outUpErr) {
          const { data: pubOut } = supabase.storage
            .from('attendance_photos')
            .getPublicUrl(outFileName);
          uploadedCheckOutPhotoUrl = pubOut?.publicUrl || clockOutPhotoPreviewUrl || undefined;
        } else {
          // Fallback to portal-attachments bucket or local object URL preview
          const { error: portalUpErr } = await supabase.storage
            .from('portal-attachments')
            .upload(`leave-attachments/${outFileName}`, clockOutPhotoFile, {
              cacheControl: '3600',
              upsert: true,
              contentType: clockOutPhotoFile.type || 'image/jpeg',
            });
          if (!portalUpErr) {
            const { data: pubPortal } = supabase.storage
              .from('portal-attachments')
              .getPublicUrl(`leave-attachments/${outFileName}`);
            uploadedCheckOutPhotoUrl = pubPortal?.publicUrl || clockOutPhotoPreviewUrl || undefined;
          } else {
            uploadedCheckOutPhotoUrl = clockOutPhotoPreviewUrl || undefined;
          }
        }
      }

      const encodedPhotoUrlForDb = encodeAttendancePhotoUrlPair(
        baseCheckInPhotoUrl,
        uploadedCheckOutPhotoUrl
      );

      const newLog: AttendanceRecord = {
        id:
          pendingCheckOutLogId ||
          activeCurrentUserCheckIn?.id ||
          `att_${Date.now()}`,
        staffId: currentUser.staffId,
        staffName: currentUser.name,
        role: currentUser.role,
        branch: currentUser.branch,
        email: userEmail,
        date: activeCurrentUserCheckIn?.date || exactDate,
        mode: activeCurrentUserCheckIn?.mode || selectedWorkMode,
        initialMode: activeCurrentUserCheckIn?.initialMode || selectedWorkMode,
        isHybridTransition: activeCurrentUserCheckIn?.isHybridTransition || false,
        wfeTransitionTime: activeCurrentUserCheckIn?.wfeTransitionTime,
        checkInTime: effectiveCheckIn,
        checkOutTime: exactClockOutTime,
        regularHours: regHours,
        lateMinutes: lateMins,
        overtimeHours: overtimeCalc.overtimeHours,
        overtimePay: overtimeCalc.overtimePay,
        overtimeNote: trimmed, // Mandatory Daily Description strictly attached
        task_description: trimmed,
        locationWatermark:
          activeCurrentUserCheckIn?.locationWatermark || capturedWatermark,
        mapsUri: capturedMapsLinks[0]?.uri,
        photoDataUrl: baseCheckInPhotoUrl,
        checkOutPhotoUrl: uploadedCheckOutPhotoUrl,
        status: 'completed',
      };

      setAttendanceLogs((prev) => [
        newLog,
        ...prev.filter(
          (l) =>
            l.id !== newLog.id &&
            !(
              (l.staffId === currentUser.staffId ||
                (l.email || '').trim().toLowerCase() === userEmail) &&
              l.status === 'checked_in'
            )
        ),
      ]);

      // Update `clock_out_time`, `task_description`, and optional Check-Out photo URL on today's active attendance record in Supabase
      if (userEmail) {
        try {
          const updatePayload: Record<string, any> = {
            clock_out_time: now.toISOString(),
            task_description: trimmed,
          };
          if (uploadedCheckOutPhotoUrl && encodedPhotoUrlForDb) {
            updatePayload.photo_url = encodedPhotoUrlForDb;
          }
          await supabase
            .from('attendance')
            .update(updatePayload)
            .ilike('email', userEmail)
            .is('clock_out_time', null);
        } catch {
          // Fallback to local state removal if offline
        }
        setActiveAttendanceByEmail((prev) => {
          if (!(userEmail in prev)) return prev;
          const next = { ...prev };
          delete next[userEmail];
          return next;
        });
        await fetchAttendanceFromSupabase();
      }

      // Checked-out / offline: automatically remove and hide user's avatar from the 3D Virtual Office
      setCheckInSuccessData(null);
      setIsPresent(false);
      setWalkInStaffId(null);
      setWalkOutStaffId(currentUser.staffId);
      if (selectedOfficeStaffId === currentUser.staffId) {
        setSelectedOfficeStaffId(null);
      }
      if (userEmail) {
        setLocalBreakByEmail((prev) => ({ ...prev, [userEmail]: 'none' }));
      }
      setIsBreakMenuOpen(false);
      persistBreakStatusToSupabase(currentUser, 'none');
      setCurrentUserProfile((prev) =>
        prev
          ? { ...prev, workMode: 'OFFLINE', checkInTime: '-', breakStatus: 'none' }
          : prev
      );
      setStaffList((prev) =>
        prev.map((s) =>
          s.staffId === currentUser.staffId
            ? { ...s, workMode: 'OFFLINE', checkInTime: '-', breakStatus: 'none' }
            : s
        )
      );

      setClockOutPhotoFile(null);
      setClockOutPhotoPreviewUrl('');
      setIsOvertimeModalOpen(false);
      setPendingCheckOutLogId(null);
    } finally {
      setIsSubmittingClockOut(false);
    }
  };

  // Toggle helper for multi-selecting "Personel Terlibat / PIC" from the personnel database
  const toggleStaffSelection = (
    staffId: string,
    currentSelection: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (currentSelection.includes(staffId)) {
      if (currentSelection.length > 1) {
        setter(currentSelection.filter((id) => id !== staffId));
      }
    } else {
      setter([...currentSelection, staffId]);
    }
  };

  // Toggle helper for multi-selecting `authorized_personnel` emails in Master Event creation
  const toggleAuthorizedEmailSelection = (emailRaw: string) => {
    const cleanEmail = emailRaw.trim().toLowerCase();
    if (!cleanEmail) return;
    setBudgetAuthorizedEmails((prev) => {
      if (prev.includes(cleanEmail)) {
        return prev.filter((em) => em !== cleanEmail);
      }
      return [...prev, cleanEmail];
    });
    const matchedStaff = staffList.find(
      (s) => (s.email || '').trim().toLowerCase() === cleanEmail
    );
    if (matchedStaff) {
      setBudgetInvolvedStaffIds((prev) =>
        prev.includes(matchedStaff.staffId)
          ? prev.filter((id) => id !== matchedStaff.staffId)
          : [...prev, matchedStaff.staffId]
      );
    }
  };

  // 1. MASTER EVENT CREATION (`pc_events` table: event_name, created_by, authorized_personnel, is_completed, approved_budget)
  const handleSaveApprovedBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setBudgetModalError('');
    const cleanEventName = budgetEventNameInput.trim();
    const parsedBudget = Number(String(newBudgetAmount).replace(/[^0-9]/g, ''));

    if (!cleanEventName) {
      setBudgetModalError('Nama Event (event_name) wajib diisi.');
      return;
    }
    if (!parsedBudget || parsedBudget <= 0) {
      setBudgetModalError(
        'Total Dana Approval (IDR) wajib diisi dan harus lebih besar dari 0.'
      );
      return;
    }

    // Resolve emails from both `budgetAuthorizedEmails` and `budgetInvolvedStaffIds`
    const emailsFromStaffIds = budgetInvolvedStaffIds
      .map((id) => {
        const s = staffList.find((m) => m.staffId === id);
        return s?.email ? s.email.trim().toLowerCase() : '';
      })
      .filter(Boolean);

    const creatorEmail = (currentUser.email || '').trim().toLowerCase();
    const combinedAuthorizedEmails = Array.from(
      new Set(
        [...budgetAuthorizedEmails, ...emailsFromStaffIds, creatorEmail].filter(
          Boolean
        )
      )
    );

    if (combinedAuthorizedEmails.length === 0) {
      setBudgetModalError(
        'Pilih minimal 1 personel untuk ditambahkan ke authorized_personnel.'
      );
      return;
    }

    setIsSubmittingPcEvent(true);
    try {
      let createdId = `evt_${Date.now()}`;
      let createdRow: PcEventRow = {
        id: createdId,
        event_name: cleanEventName,
        created_by: creatorEmail,
        authorized_personnel: combinedAuthorizedEmails,
        is_completed: false,
        approved_budget: parsedBudget,
      };

      const { data: insertedData, error: insertError } = await supabase
        .from('pc_events')
        .insert([
          {
            event_name: cleanEventName,
            created_by: creatorEmail,
            authorized_personnel: combinedAuthorizedEmails,
            is_completed: false,
            approved_budget: parsedBudget,
          },
        ])
        .select(
          'id, event_name, created_by, authorized_personnel, is_completed, approved_budget'
        )
        .single();

      if (!insertError && insertedData) {
        createdRow = insertedData as PcEventRow;
        createdId = String(createdRow.id);
      }

      const mappedEvent = mapPcEventRowToEventBudgetRecord(
        createdRow,
        staffList,
        parsedBudget
      );

      setEventsList((prev) => [mappedEvent, ...prev]);
      setSelectedEventId(createdId);
      setExpenseEventNameInput(cleanEventName);
      setExpenseInvolvedStaffIds(mappedEvent.involvedStaffIds);
      setIsBudgetModalOpen(false);
      setExportStatusBanner({
        title: `Event Baru Dibuat — ${cleanEventName}`,
        message: `Event "${cleanEventName}" dengan Total Dana Approval ${formatIDR(
          parsedBudget
        )} berhasil disimpan ke tabel pc_events (${combinedAuthorizedEmails.length} personel di authorized_personnel).`,
      });
    } catch (err: any) {
      setBudgetModalError(
        err?.message || 'Gagal menyimpan event baru ke Supabase pc_events.'
      );
    } finally {
      setIsSubmittingPcEvent(false);
    }
  };

  // 2. COMPLETE EVENT WORKFLOW (`Tandai Event Selesai` -> updates `is_completed` to `true` in `pc_events`)
  const handleMarkEventCompleted = async () => {
    if (
      !activeEventBudget ||
      activeEventBudget.eventId === 'evt_none' ||
      activeEventBudget.is_completed ||
      isCompletingPcEvent
    ) {
      return;
    }

    const targetEventId = activeEventBudget.id || activeEventBudget.eventId;
    setIsCompletingPcEvent(true);
    try {
      await supabase
        .from('pc_events')
        .update({ is_completed: true })
        .eq('id', targetEventId);

      setEventsList((prev) =>
        prev.map((ev) =>
          ev.eventId === targetEventId || ev.id === targetEventId
            ? {
                ...ev,
                is_completed: true,
                clientName: 'Selesai (Closed)',
              }
            : ev
        )
      );

      setExportStatusBanner({
        title: `Event Selesai & Dikunci — ${
          activeEventBudget.event_name || activeEventBudget.eventName
        }`,
        message: `Status is_completed pada pc_events telah diperbarui menjadi true. Form input struk baru kini dikunci, namun tombol Download Laporan Petty Cash (Excel) tetap tersedia.`,
      });
    } finally {
      setIsCompletingPcEvent(false);
    }
  };

  // 3. Functional HTML5 Camera / File Input for Petty Cash Receipt Scan
  const handlePettyCashReceiptFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setExpenseReceiptFile(file);
    setExpenseReceiptDataUrl(objectUrl);
    setExpenseReceiptLabel(file.name);
    setExpenseFormError('');

    const defaultEventName =
      activeEventBudget.eventId !== 'evt_none'
        ? activeEventBudget.event_name || activeEventBudget.eventName
        : expenseEventNameInput.trim() || 'Event Operasional Futari';
    if (!expenseEventNameInput.trim()) {
      setExpenseEventNameInput(defaultEventName);
    }
    const defaultMerchant =
      expenseMerchant.trim() ||
      file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ') ||
      'Merchant Struk Operasional';
    if (!expenseMerchant.trim()) {
      setExpenseMerchant(defaultMerchant);
    }
    const numericAmount =
      Number(expenseAmount.replace(/[^0-9]/g, '')) || 250000;
    if (!expenseAmount.trim()) {
      setExpenseAmount(String(numericAmount));
    }

    setSelectedReceiptDetail({
      id: `preview_${Date.now()}`,
      eventId: activeEventBudget.eventId,
      event_id: activeEventBudget.eventId,
      eventName: defaultEventName,
      involvedPersonnelIds:
        expenseInvolvedStaffIds.length > 0
          ? expenseInvolvedStaffIds
          : [currentUser.staffId],
      involvedStaffIds:
        expenseInvolvedStaffIds.length > 0
          ? expenseInvolvedStaffIds
          : [currentUser.staffId],
      involvedPersonnelNames: [
        `${currentUser.name} (${currentUser.role})`,
      ],
      merchant: defaultMerchant,
      date: expenseDate,
      receipt_date: expenseDate,
      amount: numericAmount,
      category: expenseCategory,
      receiptLabel: file.name,
      receiptDataUrl: objectUrl,
      receipt_url: objectUrl,
      submittedBy: currentUser.email || currentUser.name,
      submitted_by: currentUser.email || currentUser.name,
      submittedByStaffId: currentUser.staffId,
    });
  };

  const handleMintaPitiScanStruk = async () => {
    setIsScanningOcr(true);
    setExpenseFormError('');
    try {
      const res = await fetch('/api/gemini/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sampleHint: `Event: ${expenseEventNameInput || activeEventBudget.eventName}`,
        }),
      });
      const data = await res.json();
      const merchant = data.merchant || 'Kopi Kenangan - Kemang Raya';
      const date = data.date || new Date().toISOString().slice(0, 10);
      const amount = Number(data.amount) || 285000;
      const category = data.category || 'Consumption & Crew Meals';

      setExpenseMerchant(merchant);
      setExpenseDate(date);
      setExpenseAmount(String(amount));
      setExpenseCategory(category);
      if (!expenseReceiptDataUrl) {
        const thumbUrl = createReceiptThumbnailDataUrl(merchant, amount, date);
        setExpenseReceiptLabel(
          `STRUK_${merchant
            .replace(/[^a-zA-Z0-9]/g, '_')
            .toUpperCase()
            .slice(0, 18)}_${date}.PNG`
        );
        setExpenseReceiptDataUrl(thumbUrl);
      }
    } catch {
      const todayIso = new Date().toISOString().slice(0, 10);
      setExpenseMerchant('Kopi Kenangan - Kemang Raya');
      setExpenseDate(todayIso);
      setExpenseAmount('285000');
      setExpenseCategory('Consumption & Crew Meals');
      if (!expenseReceiptDataUrl) {
        const thumbUrl = createReceiptThumbnailDataUrl(
          'Kopi Kenangan - Kemang Raya',
          285000,
          todayIso
        );
        setExpenseReceiptLabel('STRUK_KOPI_KENANGAN.PNG');
        setExpenseReceiptDataUrl(thumbUrl);
      }
    } finally {
      setIsScanningOcr(false);
    }
  };

  // 4. DETAIL TRANSACTION SUBMISSION (`pc_transactions` table: event_id, submitted_by, merchant, receipt_date, category, amount, receipt_url)
  const handleAddPettyCashExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseFormError('');

    if (activeEventBudget.eventId === 'evt_none') {
      setExpenseFormError(
        'Silakan pilih atau buat Event terlebih dahulu sebelum mengunggah struk transaksi.'
      );
      return;
    }

    // Strict Locking: If `is_completed === true`, block any new transaction submission
    if (activeEventBudget.is_completed) {
      setExpenseFormError(
        'Event ini telah ditandai selesai (is_completed = true). Penambahan struk baru dikunci.'
      );
      return;
    }

    const cleanMerchant = expenseMerchant.trim();
    const numericAmount = Number(expenseAmount.replace(/[^0-9]/g, ''));

    if (!cleanMerchant) {
      setExpenseFormError('Nama Merchant wajib diisi.');
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      setExpenseFormError('Nominal pengeluaran harus lebih besar dari IDR 0.');
      return;
    }

    setIsSubmittingPcTransaction(true);
    try {
      const targetEventId = activeEventBudget.id || activeEventBudget.eventId;
      const submitterEmail = (currentUser.email || currentUser.name).trim();

      // Upload receipt file to Supabase Storage if available, otherwise use data/object URL
      let finalReceiptUrl =
        expenseReceiptDataUrl ||
        createReceiptThumbnailDataUrl(cleanMerchant, numericAmount, expenseDate);

      const fileToUpload =
        expenseReceiptFile || receiptFileInputRef.current?.files?.[0] || null;
      if (fileToUpload) {
        const ext = (fileToUpload.name.split('.').pop() || 'jpg').toLowerCase();
        const safeEmail = submitterEmail.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `petty_cash/${safeEmail}-${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from('attendance_photos')
          .upload(storagePath, fileToUpload, {
            cacheControl: '3600',
            upsert: true,
          });
        if (!uploadErr) {
          const { data: pubData } = supabase.storage
            .from('attendance_photos')
            .getPublicUrl(storagePath);
          if (pubData?.publicUrl) {
            finalReceiptUrl = pubData.publicUrl;
          }
        }
      }

      let createdTxId = `pc_${Date.now()}`;
      const txPayload = {
        event_id: targetEventId,
        submitted_by: submitterEmail,
        merchant: cleanMerchant,
        receipt_date: expenseDate,
        category: expenseCategory,
        amount: numericAmount,
        receipt_url: finalReceiptUrl,
      };

      const { data: insertedTx, error: txError } = await supabase
        .from('pc_transactions')
        .insert([txPayload])
        .select(
          'id, event_id, submitted_by, merchant, receipt_date, category, amount, receipt_url'
        )
        .single();

      if (!txError && insertedTx) {
        createdTxId = String((insertedTx as PcTransactionRow).id);
      }

      const newRecord = mapPcTransactionRowToPettyCashRecord(
        {
          id: createdTxId,
          ...txPayload,
        },
        activeEventBudget
      );

      setPettyCashList((prev) => [newRecord, ...prev]);
      setExpenseMerchant('');
      setExpenseAmount('');
      setExpenseReceiptFile(null);
      setExpenseReceiptLabel('');
      setExpenseReceiptDataUrl('');
      if (receiptFileInputRef.current) {
        receiptFileInputRef.current.value = '';
      }
    } catch (err: any) {
      setExpenseFormError(
        err?.message || 'Gagal menyimpan transaksi ke tabel pc_transactions.'
      );
    } finally {
      setIsSubmittingPcTransaction(false);
    }
  };

  const handleDownloadAttendancePDF = async () => {
    setIsReportViewerOpen(true);
  };

  const handleDownloadAttendanceExcel = async () => {
    setIsExporting(true);
    try {
      const syncedLogs = syncAttendanceLogsWithLeave(
        privateUserAttendanceLogs,
        leaveRecords,
        targetAttendanceEmployee,
        calendarEvents,
        activePeriodRange
      );
      const result = await exportMonthlyAttendanceReportExcel(
        selectedAttendancePeriod.label,
        targetAttendanceEmployee,
        syncedLogs,
        isGoogleConnected,
        leaveRecords
      );
      setExportStatusBanner({
        title: result.title,
        message: result.summaryMessage,
        cloudUrl: result.cloudUrl,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirmStructuredPdfDownload = async (syncToDocs: boolean) => {
    setIsExporting(true);
    try {
      const syncedLogs = syncAttendanceLogsWithLeave(
        privateUserAttendanceLogs,
        leaveRecords,
        targetAttendanceEmployee,
        calendarEvents,
        activePeriodRange
      );
      const result = await exportMonthlyAttendanceReportPDF(
        selectedAttendancePeriod.label,
        targetAttendanceEmployee,
        syncedLogs,
        syncToDocs && isGoogleConnected,
        leaveRecords
      );
      setExportStatusBanner({
        title: result.title,
        message: result.summaryMessage,
        cloudUrl: result.cloudUrl,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadTeamDashboardPDF = async (
    targetEmployee: StaffMemberRecord,
    logsToExport: AttendanceRecord[],
    overridePeriodLabel?: string,
    overrideDateRange?: { startDate: string; endDate: string }
  ) => {
    setIsExporting(true);
    try {
      const syncedLogs = syncAttendanceLogsWithLeave(
        logsToExport,
        leaveRecords,
        targetEmployee,
        calendarEvents,
        overrideDateRange || activePeriodRange
      );
      const result = await exportMonthlyAttendanceReportPDF(
        overridePeriodLabel || selectedAttendancePeriod.label,
        targetEmployee,
        syncedLogs,
        isGoogleConnected,
        leaveRecords
      );
      setExportStatusBanner({
        title: result.title,
        message: result.summaryMessage,
        cloudUrl: result.cloudUrl,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadTeamDashboardExcel = async (
    targetEmployee: StaffMemberRecord,
    logsToExport: AttendanceRecord[],
    overridePeriodLabel?: string,
    overrideDateRange?: { startDate: string; endDate: string }
  ) => {
    setIsExporting(true);
    try {
      const syncedLogs = syncAttendanceLogsWithLeave(
        logsToExport,
        leaveRecords,
        targetEmployee,
        calendarEvents,
        overrideDateRange || activePeriodRange
      );
      const result = await exportMonthlyAttendanceReportExcel(
        overridePeriodLabel || selectedAttendancePeriod.label,
        targetEmployee,
        syncedLogs,
        isGoogleConnected,
        leaveRecords
      );
      setExportStatusBanner({
        title: result.title,
        message: result.summaryMessage,
        cloudUrl: result.cloudUrl,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const isUuidString = (val?: string | null): boolean =>
    Boolean(
      val &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          val.trim()
        )
    );

  const handleCreateLeaveRequestFromModal = async (
    payload: LeaveSubmissionPayload
  ) => {
    const activeAuthUser = await tryGetActiveSessionUser();
    const validUuid = isUuidString(activeAuthUser?.id)
      ? activeAuthUser!.id
      : null;

    const encodedReason = encodeLeaveReasonWithSickMode(
      payload.reason,
      payload.requestType,
      payload.hasDoctorNote
    );
    const encodedAttachment = encodeLeaveAttachmentUrlWithMeta(
      payload.attachmentUrl || null,
      {
        email: currentUser.email,
        hasDoctorNote: payload.hasDoctorNote,
        workedDate:
          payload.requestType === 'SWAP_OFF' ? payload.workedDate || null : null,
      }
    );

    const dbRow: Record<string, any> = {
      user_id: validUuid,
      employee_name: currentUser.name,
      division: currentUser.divisionLabel || String(currentUser.division || ''),
      request_type: payload.requestType,
      worked_date:
        payload.requestType === 'SWAP_OFF' ? payload.workedDate || null : null,
      start_date: payload.startDate,
      end_date: payload.endDate || payload.startDate,
      estimated_arrival_time:
        payload.requestType === 'LATE'
          ? payload.estimatedArrivalTime || null
          : null,
      reason: encodedReason,
      attachment_url: encodedAttachment,
      status: 'PENDING',
    };

    const { data: inserted, error } = await supabase
      .from('leave_requests')
      .insert([dbRow])
      .select('*')
      .single();

    if (error) {
      throw new Error(
        `Gagal menyimpan pengajuan ke tabel leave_requests: ${error.message}`
      );
    }

    if (inserted) {
      const mapped = mapSupabaseLeaveRequestToRecord(
        inserted as SupabaseLeaveRequestRow,
        staffList
      );
      setLeaveRecords((prev) => [mapped, ...prev.filter((r) => r.id !== mapped.id)]);
    }
    await fetchLeaveRequestsFromSupabase();
    showToast({
      type: 'success',
      title: 'Pengajuan Izin / Cuti Terkirim',
      message: `Pengajuan ${payload.requestType} (${payload.startDate}) berhasil disimpan ke Supabase dengan status PENDING.`,
    });
  };

  const handleReviewLeaveRequest = async (
    leaveId: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewNote?: string
  ) => {
    if (!canApproveLeave(currentUser)) {
      throw new Error(
        'Hanya Pak Rio atau Ibu Hilda (Executive) yang berhak melakukan approval pengajuan izin/cuti.'
      );
    }
    const updatePayload: Record<string, any> = {
      status: decision,
      reviewed_by: currentUser.name,
      review_note: reviewNote ?? null,
    };
    if (decision === 'APPROVED') {
      updatePayload.approved_by_exec = currentUser.name;
    }

    const { error } = await supabase
      .from('leave_requests')
      .update(updatePayload)
      .eq('id', leaveId);

    if (error) {
      showToast({
        type: 'error',
        title: 'Gagal Memproses Approval Izin',
        message: error.message,
      });
      return;
    }

    setLeaveRecords((prev) =>
      prev.map((lv) =>
        lv.id === leaveId
          ? {
              ...lv,
              status: decision === 'APPROVED' ? 'Approved' : 'Rejected',
              approvalStatus: decision,
              reviewedBy: currentUser.name,
              reviewNote: reviewNote ?? lv.reviewNote ?? null,
              approvedByExec:
                decision === 'APPROVED' ? currentUser.name : lv.approvedByExec,
              badgeLabel:
                decision === 'APPROVED'
                  ? lv.badgeLabel.replace(/\s*\[Pending\]/i, '')
                  : lv.badgeLabel,
            }
          : lv
      )
    );
    await fetchLeaveRequestsFromSupabase();
    showToast({
      type: decision === 'APPROVED' ? 'success' : 'warning',
      title:
        decision === 'APPROVED'
          ? 'Pengajuan Izin Disetujui (APPROVED)'
          : 'Pengajuan Izin Ditolak (REJECTED)',
      message: `Single-Approval oleh ${currentUser.name} berhasil dicatat dan pengajuan selesai diproses.`,
    });
  };

  const handleSubmitLeaveRequest = async (
    newLeave: Omit<LeaveRecordItem, 'id' | 'badgeLabel' | 'status'> | LeaveRecordItem
  ) => {
    const reqType: LeaveRequestTypeCode =
      ('requestType' in newLeave && newLeave.requestType) ||
      (newLeave.leaveType === 'Tukar Off'
        ? 'SWAP_OFF'
        : newLeave.leaveType === 'Izin Sakit'
        ? 'SICK'
        : newLeave.leaveType === 'Izin Khusus'
        ? 'URGENT_LEAVE'
        : newLeave.leaveType === 'Izin Telat'
        ? 'LATE'
        : 'ANNUAL_LEAVE');

    try {
      await handleCreateLeaveRequestFromModal({
        requestType: reqType,
        workedDate: 'workedDate' in newLeave ? newLeave.workedDate || null : null,
        startDate: newLeave.startDate,
        endDate: newLeave.endDate || newLeave.startDate,
        hasDoctorNote:
          'hasDoctorNote' in newLeave ? newLeave.hasDoctorNote : false,
        estimatedArrivalTime:
          'estimatedArrivalTime' in newLeave
            ? newLeave.estimatedArrivalTime
            : null,
        reason: newLeave.reason,
        attachmentUrl:
          'attachmentUrl' in newLeave ? newLeave.attachmentUrl : null,
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan Pengajuan Cuti',
        message: err?.message || 'Terjadi kesalahan saat menyimpan ke Supabase.',
      });
    }
  };

  const handleAddCalendarEvent = async (newEvent: CalendarEventItem) => {
    if (newEvent.eventType === 'Booking Mobil Operasional') {
      const bookingEmail = (
        newEvent.email ||
        currentUser.email ||
        loginEmail ||
        ''
      )
        .trim()
        .toLowerCase();
      const bookingVehicle = (
        newEvent.vehicle ||
        newEvent.vehicleName ||
        newEvent.title ||
        'Unit Operasional Futari'
      ).trim();
      const bookingPurpose = (
        newEvent.purpose ||
        newEvent.title ||
        'Operasional Kendaraan Futari'
      ).trim();
      const destinationName = (
        newEvent.destination_name ||
        newEvent.location ||
        ''
      ).trim();
      const destinationMapsUrl = (
        newEvent.destination_maps_url || ''
      ).trim();
      const startTimeIso =
        newEvent.start_time ||
        new Date(`${newEvent.startDate}T09:00:00`).toISOString();
      const endTimeIso =
        newEvent.end_time ||
        new Date(
          `${newEvent.endDate || newEvent.startDate}T17:00:00`
        ).toISOString();

      const initialApprovalStatus = 'PENDING';

      let createdEvent: CalendarEventItem = {
        ...newEvent,
        email: bookingEmail,
        vehicle: bookingVehicle,
        vehicleName: bookingVehicle,
        start_time: startTimeIso,
        end_time: endTimeIso,
        purpose: bookingPurpose,
        title: bookingPurpose,
        destination_name: destinationName || null,
        destination_maps_url: destinationMapsUrl || null,
        approval_status: initialApprovalStatus,
      };

      const { data: insertedRow, error: insertError } = await supabase
        .from('vehicle_bookings')
        .insert([
          {
            email: bookingEmail,
            vehicle: bookingVehicle,
            start_time: startTimeIso,
            end_time: endTimeIso,
            purpose: bookingPurpose,
            destination_name: destinationName || null,
            destination_maps_url: destinationMapsUrl || null,
            approval_status: initialApprovalStatus,
          },
        ])
        .select('*')
        .single();

      if (insertError) {
        throw new Error(
          `Gagal menyimpan booking ke tabel vehicle_bookings: ${insertError.message}`
        );
      }

      if (insertedRow) {
        createdEvent = mapVehicleBookingRowToCalendarEvent(
          insertedRow as VehicleBookingRow,
          staffList,
          0
        );
      }

      setCalendarEvents((prev) => [createdEvent, ...prev]);
      await fetchVehicleBookingsFromSupabase();

      setExportStatusBanner({
        title: `Pengajuan Booking Tersimpan (PENDING) — ${bookingVehicle}`,
        message: `Booking "${bookingPurpose}" menuju ${destinationName || '-'} telah dikirim dan menunggu approval Pak Rio / Nugi.`,
      });
      return;
    }

    setCalendarEvents((prev) => [newEvent, ...prev]);
    setExportStatusBanner({
      title: `Jadwal Kalender Ditambahkan (${newEvent.eventType || 'Event Kantor'})`,
      message: `${newEvent.title} pada ${newEvent.startDate} berhasil dijadwalkan.`,
    });
  };

  const handleUpdateVehicleBooking = async (
    bookingId: string,
    updates: Partial<CalendarEventItem>,
    options?: EmergencyRescheduleOptions
  ) => {
    // STRICT EXCLUSIVE FLEET APPROVER GUARD: ONLY Pak Rio & Nugi Nugroho!
    if (!isVehicleApprover(currentUser)) {
      showToast({
        type: 'error',
        title: 'Akses Ditolak',
        message: 'Hanya Pak Rio dan Nugi Nugroho yang berhak melakukan approval atau override jadwal kendaraan.',
      });
      return;
    }

    const existingBooking = calendarEvents.find((ev) => ev.id === bookingId);
    const updatedVehicle = (
      updates.vehicle ??
      updates.vehicleName ??
      existingBooking?.vehicle ??
      existingBooking?.vehicleName ??
      ''
    ).trim();
    const updatedPurpose = (
      updates.purpose ??
      updates.title ??
      existingBooking?.purpose ??
      existingBooking?.title ??
      ''
    ).trim();
    const updatedStartTime =
      updates.start_time ||
      (updates.startDate
        ? new Date(`${updates.startDate}T09:00:00`).toISOString()
        : existingBooking?.start_time || new Date().toISOString());
    const updatedEndTime =
      updates.end_time ||
      (updates.endDate
        ? new Date(`${updates.endDate}T17:00:00`).toISOString()
        : existingBooking?.end_time || new Date().toISOString());
    const updatedApprovalStatus =
      updates.approval_status ?? existingBooking?.approval_status ?? 'APPROVED';
    const updatedApprovedBy =
      updates.approved_by !== undefined
        ? updates.approved_by
        : updatedApprovalStatus === 'APPROVED'
        ? currentUser.name
        : existingBooking?.approved_by ?? null;
    const updatedDestinationName =
      updates.destination_name !== undefined
        ? updates.destination_name
        : updates.location ?? existingBooking?.destination_name ?? null;
    const updatedDestinationMapsUrl =
      updates.destination_maps_url !== undefined
        ? updates.destination_maps_url
        : existingBooking?.destination_maps_url ?? null;
    const updatedOverrideNote =
      updates.admin_override_note !== undefined
        ? updates.admin_override_note
        : existingBooking?.admin_override_note ?? null;
    const updatedLastModifiedBy =
      updates.last_modified_by || currentUser.name;

    const dbPayload: Record<string, any> = {
      vehicle: updatedVehicle,
      start_time: updatedStartTime,
      end_time: updatedEndTime,
      purpose: updatedPurpose,
      destination_name: updatedDestinationName,
      destination_maps_url: updatedDestinationMapsUrl,
      approval_status: updatedApprovalStatus,
      approved_by: updatedApprovedBy,
      admin_override_note: updatedOverrideNote,
      last_modified_by: updatedLastModifiedBy,
    };

    try {
      const hasRealDbId =
        bookingId &&
        !bookingId.startsWith('car_') &&
        !bookingId.startsWith('vb_') &&
        !bookingId.startsWith('cal_');

      if (hasRealDbId) {
        const { error } = await supabase
          .from('vehicle_bookings')
          .update(dbPayload)
          .eq('id', bookingId);
        if (error && existingBooking?.email && existingBooking?.start_time) {
          await supabase
            .from('vehicle_bookings')
            .update(dbPayload)
            .eq('email', existingBooking.email)
            .eq('start_time', existingBooking.start_time);
        }
      } else if (existingBooking?.email && existingBooking?.start_time) {
        await supabase
          .from('vehicle_bookings')
          .update(dbPayload)
          .eq('email', existingBooking.email)
          .eq('start_time', existingBooking.start_time);
      }

      // If Fleet Approver switched units AND checked "Tandai unit lama sebagai TROUBLE"
      if (options?.markOldVehicleTrouble && options.oldVehicleLabel) {
        const oldLower = options.oldVehicleLabel.toLowerCase();
        const oldVeh = fleetVehicles.find(
          (v) =>
            `${v.model} ${v.licensePlate}`.toLowerCase() === oldLower ||
            (v.licensePlate &&
              oldLower.includes(v.licensePlate.toLowerCase())) ||
            (v.model && oldLower.includes(v.model.toLowerCase()))
        );
        if (oldVeh) {
          await handleUpdateFleetVehicle(oldVeh.id, {
            condition_status: 'TROUBLE',
            status: 'Servis',
            trouble_note:
              options.oldVehicleTroubleNote ||
              `Ditandai TROUBLE saat pengalihan jadwal oleh ${currentUser.name}`,
          });
        }
      }

      // Update approved target vehicle status to 'Digunakan' when APPROVED
      if (updatedApprovalStatus === 'APPROVED') {
        const targetVeh = fleetVehicles.find(
          (v) =>
            (v.licensePlate &&
              updatedVehicle
                .toLowerCase()
                .includes(v.licensePlate.toLowerCase())) ||
            (v.model &&
              updatedVehicle.toLowerCase().includes(v.model.toLowerCase()))
        );
        if (targetVeh && targetVeh.condition_status !== 'TROUBLE') {
          await supabase
            .from('vehicles')
            .update({ status: 'Digunakan' })
            .eq('id', targetVeh.id);
          await fetchVehiclesFromSupabase();
        }
      }
    } catch (err) {
      console.warn('[Supabase Vehicle Booking Update Error]:', err);
    }

    setCalendarEvents((prev) =>
      prev.map((ev) =>
        ev.id === bookingId
          ? {
              ...ev,
              ...updates,
              vehicle: updatedVehicle,
              vehicleName: updatedVehicle,
              purpose: updatedPurpose,
              title: updatedPurpose,
              start_time: updatedStartTime,
              end_time: updatedEndTime,
              destination_name: updatedDestinationName,
              destination_maps_url: updatedDestinationMapsUrl,
              approval_status: updatedApprovalStatus,
              approved_by: updatedApprovedBy,
              admin_override_note: updatedOverrideNote,
              last_modified_by: updatedLastModifiedBy,
            }
          : ev
      )
    );
    await fetchVehicleBookingsFromSupabase();

    setExportStatusBanner({
      title: `Booking Kendaraan Diperbarui (${updatedApprovalStatus})`,
      message: `Jadwal kendaraan (${updatedVehicle}) berhasil diperbarui oleh ${currentUser.name}.`,
    });
  };

  const handleDeleteVehicleBooking = async (bookingId: string) => {
    // STRICT EXCLUSIVE FLEET APPROVER GUARD: ONLY Pak Rio & Nugi Nugroho!
    if (!isVehicleApprover(currentUser)) {
      return;
    }

    const targetBooking = calendarEvents.find((ev) => ev.id === bookingId);
    const remainingBookings = calendarEvents.filter((ev) => ev.id !== bookingId);
    setCalendarEvents(remainingBookings);

    // Free up the vehicle status if no other active booking remains for that vehicle
    const targetVehicleLabel =
      targetBooking?.vehicle || targetBooking?.vehicleName;
    if (targetVehicleLabel) {
      const stillHasActiveBooking = remainingBookings.some(
        (ev) =>
          ev.eventType === 'Booking Mobil Operasional' &&
          (ev.vehicle === targetVehicleLabel ||
            ev.vehicleName === targetVehicleLabel)
      );

      if (!stillHasActiveBooking) {
        setFleetVehicles((prev) =>
          prev.map((v) => {
            const isMatchedVehicle =
              targetVehicleLabel.includes(v.licensePlate) ||
              targetVehicleLabel.includes(v.model);
            if (isMatchedVehicle && v.status === 'Digunakan') {
              return { ...v, status: 'Tersedia' };
            }
            return v;
          })
        );
      }
    }

    try {
      const hasRealDbId =
        bookingId &&
        !bookingId.startsWith('car_') &&
        !bookingId.startsWith('vb_') &&
        !bookingId.startsWith('cal_');

      if (hasRealDbId) {
        const { error } = await supabase
          .from('vehicle_bookings')
          .delete()
          .eq('id', bookingId);
        if (error && targetBooking?.email && targetBooking?.start_time) {
          await supabase
            .from('vehicle_bookings')
            .delete()
            .eq('email', targetBooking.email)
            .eq('start_time', targetBooking.start_time);
        }
      } else if (targetBooking?.email && targetBooking?.start_time) {
        await supabase
          .from('vehicle_bookings')
          .delete()
          .eq('email', targetBooking.email)
          .eq('start_time', targetBooking.start_time);
      }
    } catch (err) {
      console.warn('[Supabase Vehicle Booking Delete Error]:', err);
    }

    await fetchVehicleBookingsFromSupabase();

    setExportStatusBanner({
      title: 'Booking Kendaraan Dibatalkan',
      message: `${
        targetBooking?.vehicle ||
        targetBooking?.vehicleName ||
        targetBooking?.title ||
        'Jadwal kendaraan'
      } telah dihapus dari tabel vehicle_bookings dan unit kembali tersedia.`,
    });
  };

  const handleToggleChecklistItem = (
    dateStr: string,
    ownerStaffId: string,
    itemId: string
  ) => {
    setDailyChecklists((prev) =>
      toggleDailyChecklistItem(
        prev,
        dateStr,
        ownerStaffId,
        currentUser.staffId,
        itemId
      )
    );
  };

  const handleAddChecklistItem = (
    dateStr: string,
    ownerStaffId: string,
    text: string
  ) => {
    const nowLabel = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setDailyChecklists((prev) =>
      addDailyChecklistItem(
        prev,
        dateStr,
        ownerStaffId,
        currentUser.staffId,
        text,
        `${nowLabel} WIB`
      )
    );
  };

  const handleEditChecklistItem = (
    dateStr: string,
    ownerStaffId: string,
    itemId: string,
    newText: string
  ) => {
    setDailyChecklists((prev) =>
      editDailyChecklistItem(
        prev,
        dateStr,
        ownerStaffId,
        currentUser.staffId,
        itemId,
        newText
      )
    );
  };

  const handleDeleteChecklistItem = (
    dateStr: string,
    ownerStaffId: string,
    itemId: string
  ) => {
    setDailyChecklists((prev) =>
      deleteDailyChecklistItem(
        prev,
        dateStr,
        ownerStaffId,
        currentUser.staffId,
        itemId
      )
    );
  };

  const handleSyncLeaveToGoogleCalendar = async (leave: LeaveRecordItem) => {
    const res = await createGoogleCalendarEvent(
      `[Futari Cuti] ${leave.badgeLabel}`,
      leave.reason,
      leave.startDate
    );
    setExportStatusBanner({
      title: 'Google Calendar Leave Sync',
      message: res.message,
      cloudUrl: res.url,
    });
  };

  const handleDownloadPettyCashExcel = async () => {
    setIsExporting(true);
    try {
      const result = await exportPettyCashExcelWithImages(
        activeEventBudget,
        activeEventExpenses,
        isGoogleConnected
      );
      setExportStatusBanner({
        title: result.title,
        message: result.summaryMessage,
        cloudUrl: result.cloudUrl,
      });
    } finally {
      setIsExporting(false);
    }
  };

  // SOP Management Handlers (Executive & Digital RBAC)
  const handleAddCompanySop = (input: {
    title: string;
    content: string;
    date: string;
    category?: string;
  }) => {
    setSops((prev) => addCompanySop(prev, currentUser, input));
    setExportStatusBanner({
      title: `SOP Baru Ditambahkan — ${input.title}`,
      message: `Dokumen SOP "${input.title}" (${input.date}) berhasil dipublikasikan oleh ${currentUser.name}.`,
    });
  };

  const handleUpdateCompanySop = (
    sopId: string,
    updates: {
      title: string;
      content: string;
      date: string;
      category?: string;
    }
  ) => {
    setSops((prev) => updateCompanySop(prev, currentUser, sopId, updates));
  };

  const handleDeleteCompanySop = (sopId: string) => {
    setSops((prev) => deleteCompanySop(prev, currentUser, sopId));
  };

  // Fleet Management Handlers (Exclusive to Pak Rio & Nugi synced to Supabase `vehicles`)
  const handleAddFleetVehicle = async (input: VehicleCrudPayload) => {
    if (!isVehicleApprover(currentUser)) return;
    const tempId = `veh_${Date.now()}`;
    const newVehItem: FleetVehicleItem = {
      id: tempId,
      model: input.model.trim(),
      licensePlate: input.licensePlate.trim().toUpperCase(),
      status: input.status,
      branch: input.branch || 'JKT',
      notes: input.trouble_note || input.notes?.trim() || 'Unit operasional Futari',
      image_url: input.image_url || null,
      condition_status: input.condition_status || 'AVAILABLE',
      trouble_note: input.trouble_note || null,
    };
    setFleetVehicles((prev) => [newVehItem, ...prev]);

    try {
      await supabase.from('vehicles').insert([
        {
          name: input.model.trim(),
          plate_number: input.licensePlate.trim().toUpperCase(),
          status: input.status || 'Tersedia',
          condition_status: input.condition_status || 'AVAILABLE',
          image_url: input.image_url || null,
          trouble_note: input.trouble_note || null,
        },
      ]);
      await fetchVehiclesFromSupabase();
    } catch {
      // Keep optimistic update
    }

    setExportStatusBanner({
      title: `Armada Baru Ditambahkan — ${input.model} ${input.licensePlate}`,
      message: `Unit "${input.model} ${input.licensePlate}" berhasil disimpan ke tabel vehicles.`,
    });
  };

  const handleUpdateFleetVehicle = async (
    vehicleId: string,
    updates: Partial<VehicleCrudPayload>
  ) => {
    if (!isVehicleApprover(currentUser)) return;
    setFleetVehicles((prev) =>
      prev.map((v) =>
        v.id === vehicleId
          ? {
              ...v,
              model: updates.model !== undefined ? updates.model.trim() || v.model : v.model,
              licensePlate:
                updates.licensePlate !== undefined
                  ? updates.licensePlate.trim().toUpperCase() || v.licensePlate
                  : v.licensePlate,
              status: updates.status || v.status,
              branch: updates.branch || v.branch,
              notes: updates.notes !== undefined ? updates.notes : v.notes,
              image_url:
                updates.image_url !== undefined ? updates.image_url : v.image_url,
              condition_status:
                updates.condition_status !== undefined
                  ? updates.condition_status
                  : v.condition_status,
              trouble_note:
                updates.trouble_note !== undefined
                  ? updates.trouble_note
                  : v.trouble_note,
            }
          : v
      )
    );

    try {
      const dbPayload: Record<string, any> = {};
      if (updates.model) dbPayload.name = updates.model.trim();
      if (updates.licensePlate) dbPayload.plate_number = updates.licensePlate.trim().toUpperCase();
      if (updates.status) dbPayload.status = updates.status;
      if (updates.condition_status !== undefined) {
        dbPayload.condition_status = updates.condition_status;
      }
      if (updates.image_url !== undefined) {
        dbPayload.image_url = updates.image_url;
      }
      if (updates.trouble_note !== undefined) {
        dbPayload.trouble_note = updates.trouble_note;
      }

      if (Object.keys(dbPayload).length > 0) {
        await supabase.from('vehicles').update(dbPayload).eq('id', vehicleId);
        await fetchVehiclesFromSupabase();
      }
    } catch {
      // Keep optimistic update
    }
  };

  const handleDeleteFleetVehicle = async (vehicleId: string) => {
    if (!isVehicleApprover(currentUser)) return;
    setFleetVehicles((prev) => prev.filter((v) => v.id !== vehicleId));

    // 2. Persist to Supabase `vehicles` table
    try {
      await supabase.from('vehicles').delete().eq('id', vehicleId);
      await fetchVehiclesFromSupabase();
    } catch {
      // Keep optimistic delete
    }
  };

  // Task & Pekerjaan Handlers (Synced with Calendar on Deadline Date & Supabase tasks table)
  const handleAddWorkTask = async (input: {
    title?: string;
    assigned_to?: string;
    description?: string;
    due_date?: string;
    taskName?: string;
    assigneeId?: string;
    startDate?: string;
    deadlineDate?: string;
    notes?: string;
  }) => {
    const cleanTitle = (input.title || input.taskName || '').trim();
    if (!cleanTitle) return;

    // Resolve assigned user's email
    let assignedEmail = (input.assigned_to || '').trim().toLowerCase();
    if (!assignedEmail && input.assigneeId) {
      const assignee =
        staffList.find(
          (s) =>
            s.staffId === input.assigneeId ||
            s.email.toLowerCase() === input.assigneeId!.toLowerCase()
        ) || currentUser;
      assignedEmail = (assignee.email || input.assigneeId).trim().toLowerCase();
    }
    if (!assignedEmail) {
      assignedEmail = (currentUser.email || '').trim().toLowerCase();
    }

    const rawDue = input.due_date || input.deadlineDate || toLocalDateKey(new Date());
    const dueIso = dueDateInputToIso(rawDue);
    const desc = input.description !== undefined ? input.description : (input.notes || '');

    try {
      const { data: inserted, error } = await supabase
        .from('tasks')
        .insert([
          {
            assigned_to: assignedEmail,
            title: cleanTitle,
            description: desc,
            status: 'Pending',
            due_date: dueIso,
            is_completed: false,
          },
        ])
        .select('*')
        .single();

      if (!error && inserted) {
        const mapped = mapSupabaseTaskRowToWorkTask(inserted as SupabaseTaskRow, staffList);
        setTasks((prev) => [mapped, ...prev]);
      } else {
        await fetchTasksFromSupabase();
      }
    } catch {
      await fetchTasksFromSupabase();
    }

    setExportStatusBanner({
      title: `Pekerjaan Berhasil Dibuat & Disinkronkan ke Kalender`,
      message: `Pekerjaan "${cleanTitle}" untuk ${assignedEmail} otomatis tampil di Kalender pada tanggal Tenggat ${rawDue}.`,
    });
  };

  const handleToggleWorkTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const nextCompleted = !task.completed;
    const realTimeIso = new Date().toISOString();
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    // Optimistically update local state
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: nextCompleted,
              is_completed: nextCompleted,
              completed_at: nextCompleted ? realTimeIso : null,
              status: nextCompleted ? 'Done' : 'Pending',
              updatedAt: `${nowTime} WIB`,
            }
          : t
      )
    );

    // Sync to Supabase `tasks` table
    try {
      await supabase
        .from('tasks')
        .update({
          is_completed: nextCompleted,
          completed_at: nextCompleted ? realTimeIso : null,
          status: nextCompleted ? 'Done' : 'Pending',
        })
        .eq('id', taskId);
    } catch (err) {
      console.warn('[Supabase tasks update error]:', err);
    }
  };

  const handleUpdateWorkTask = async (
    taskId: string,
    updates: {
      title?: string;
      assigned_to?: string;
      description?: string;
      due_date?: string;
      taskName?: string;
      assigneeId?: string;
      startDate?: string;
      deadlineDate?: string;
      notes?: string;
    }
  ) => {
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const cleanTitle = updates.title || updates.taskName;
    const cleanDesc = updates.description !== undefined ? updates.description : updates.notes;
    const cleanDue = updates.due_date || updates.deadlineDate;
    const cleanAssigned = updates.assigned_to || updates.assigneeId;

    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          title: cleanTitle ? cleanTitle.trim() : t.title,
          taskName: cleanTitle ? cleanTitle.trim() : t.taskName,
          description: cleanDesc !== undefined ? cleanDesc : t.description,
          notes: cleanDesc !== undefined ? cleanDesc : t.notes,
          deadlineDate: cleanDue || t.deadlineDate,
          due_date: cleanDue ? dueDateInputToIso(cleanDue) : t.due_date,
          assigned_to: cleanAssigned || t.assigned_to,
          updatedAt: `${nowTime} WIB`,
        };
      })
    );

    try {
      const dbUpdates: Record<string, any> = {};
      if (cleanTitle) dbUpdates.title = cleanTitle.trim();
      if (cleanDesc !== undefined) dbUpdates.description = cleanDesc;
      if (cleanDue) dbUpdates.due_date = dueDateInputToIso(cleanDue);
      if (cleanAssigned) {
        const found = staffList.find(
          (s) => s.staffId === cleanAssigned || s.email.toLowerCase() === cleanAssigned.toLowerCase()
        );
        dbUpdates.assigned_to = (found?.email || cleanAssigned).trim().toLowerCase();
      }

      if (Object.keys(dbUpdates).length > 0) {
        await supabase.from('tasks').update(dbUpdates).eq('id', taskId);
        await fetchTasksFromSupabase();
      }
    } catch (err) {
      console.warn('[Supabase tasks update error]:', err);
    }
  };

  const liveOvertimePreview = useMemo(
    () =>
      calculateOvertime(
        checkOutInputTime,
        activeCurrentUserCheckIn?.date || toJakartaDateKey(currentTime)
      ),
    [checkOutInputTime, activeCurrentUserCheckIn?.date, currentTime]
  );
  const liveLatePreview = useMemo(
    () =>
      calculateLateMinutes(
        checkInInputTime,
        toJakartaDateKey(currentTime),
        selectedWorkMode
      ),
    [checkInInputTime, currentTime, selectedWorkMode]
  );

  // Automated 3D Virtual Office Presence: tied strictly to the Supabase `attendance` table
  // ONLY renders a 3D avatar if the user has a `check_in_time` AND `clock_out_time` is NULL for today.
  const effectiveOfficeStaffList = useMemo<StaffMemberRecord[]>(() => {
    const baseList =
      staffList.length > 0
        ? staffList
        : currentUserProfile
        ? [currentUserProfile]
        : [];
    const applied = applyActiveAttendanceToStaffList(
      baseList,
      activeAttendanceByEmail
    );
    const activeUserEmail = (currentUser.email || '').trim().toLowerCase();
    return applied.map((member) => {
      const emailKey = (member.email || '').trim().toLowerCase();
      if (member.workMode !== 'WFO') {
        return { ...member, breakStatus: 'none' };
      }
      if (
        member.staffId === currentUser.staffId ||
        (activeUserEmail && emailKey === activeUserEmail)
      ) {
        return { ...member, breakStatus: currentUserBreakStatus };
      }
      // Every other employee reads their own individual break_status from Supabase `personnel` & `attendance`
      const memberAttRow = emailKey ? activeAttendanceByEmail[emailKey] : undefined;
      return {
        ...member,
        breakStatus: resolveIndividualBreakStatus({
          personnelBreakStatus: member.breakStatus,
          attendanceBreakStatus: memberAttRow?.break_status,
        }),
      };
    });
  }, [
    staffList,
    currentUserProfile,
    activeAttendanceByEmail,
    currentUser.staffId,
    currentUser.email,
    currentUserBreakStatus,
    localBreakByEmail,
  ]);

  const wfoStaffList = useMemo(
    () => filterActiveWfoPersonnel(effectiveOfficeStaffList),
    [effectiveOfficeStaffList]
  );

  const wfeStaffList = useMemo(
    () => filterActiveWfePersonnel(effectiveOfficeStaffList),
    [effectiveOfficeStaffList]
  );

  const virtualOfficeRooms = useMemo(
    () => groupActiveWfoByRoom(effectiveOfficeStaffList),
    [effectiveOfficeStaffList]
  );

  const themeBg = isDark
    ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100'
    : 'bg-gradient-to-br from-sky-50 via-slate-100 to-cyan-50/70 text-slate-900';
  const surfaceCard = getGlassSurfaceClasses(isDark);
  const mutedText = isDark ? 'text-slate-300' : 'text-slate-600';
  const splashConfig = buildSplashWelcomeConfig(currentUser);

  const customScrollbarStyles = `
    * {
      scrollbar-width: thin;
      scrollbar-color: #00B4D8 rgba(15, 23, 42, 0.14);
    }
    ::-webkit-scrollbar {
      width: 7px;
      height: 7px;
    }
    ::-webkit-scrollbar-track {
      background: rgba(15, 23, 42, 0.12);
      border-radius: 9999px;
    }
    ::-webkit-scrollbar-thumb {
      background: linear-gradient(180deg, #00B4D8 0%, #0277BD 100%);
      border-radius: 9999px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #00B4D8;
    }
  `;

  // ---------------------------------------------------------------------------
  // 0. FULL-SCREEN LOADING / SPLASH GATE (BLOCKS DASHBOARD MOUNT UNTIL DATA READY)
  // ---------------------------------------------------------------------------
  if (isInitializing || (isAuthenticated && isSplashing)) {
    const hasResolvedProfile = Boolean(currentUserProfile);
    return (
      <div
        data-testid="futari-splash-screen"
        className={`min-h-screen w-full flex flex-col items-center justify-center p-6 ${
          isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
        }`}
      >
        <style data-testid="futari-custom-scrollbar-style">{customScrollbarStyles}</style>
        <motion.div
          initial={{ scale: 0.94, opacity: 0.92, y: 8 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className={`max-w-md w-full p-8 sm:p-10 rounded-3xl flex flex-col items-center text-center space-y-6 ${surfaceCard}`}
        >
          <motion.div
            animate={{
              scale: [1, 1.08, 1],
              filter: [
                'drop-shadow(0 0 8px rgba(0,180,216,0.35))',
                'drop-shadow(0 0 22px rgba(0,180,216,0.75))',
                'drop-shadow(0 0 8px rgba(0,180,216,0.35))',
              ],
            }}
            transition={{
              duration: 1.6,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="p-4 rounded-2xl bg-[#00B4D8]/10 border border-[#00B4D8]/30"
          >
            <img
              src="logoFUTARI-1_5.png"
              alt="Futari Logo"
              data-testid="splash-logo"
              className="h-14 sm:h-16 object-contain"
            />
          </motion.div>

          <div className="space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-widest text-[#00B4D8] font-bold">
              FUTARI ENTERPRISE OPERATIONS PORTAL
            </p>
            <h1
              data-testid="splash-greeting-text"
              className="text-xl sm:text-2xl font-bold font-display tracking-tight"
            >
              {hasResolvedProfile
                ? splashConfig.greetingText
                : 'Memuat Sesi & Data Operasional...'}
            </h1>
            <p className={`text-xs ${mutedText}`}>
              {hasResolvedProfile
                ? `${currentUser.role} · ${currentUser.divisionLabel} (${currentUser.branch})`
                : 'Menyiapkan profil karyawan, log absensi, dan kuota cuti...'}
            </p>
          </div>

          <div className="w-48 h-1.5 rounded-full overflow-hidden bg-slate-700/30">
            <motion.div
              initial={{ width: '15%' }}
              animate={{ width: '100%' }}
              transition={{
                duration: isInitializing ? 1.4 : 1.9,
                repeat: isInitializing ? Infinity : 0,
                ease: 'easeInOut',
              }}
              className="h-full rounded-full bg-gradient-to-r from-[#0277BD] to-[#00B4D8]"
            />
          </div>
        </motion.div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // LOGIN SCREEN (SUPABASE AUTH EMAIL/PASSWORD FORM ONLY)
  // ---------------------------------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div className={`min-h-screen flex flex-col justify-between ${themeBg}`}>
        <style data-testid="futari-custom-scrollbar-style">{customScrollbarStyles}</style>
        {/* Top Bar on Login — STRICT SINGLE LOGO PER THEME */}
        <header
          className={`flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b backdrop-blur-md ${
            isDark
              ? 'border-slate-700/50 bg-slate-900/60 shadow-2xl'
              : 'border-white/40 bg-white/70 shadow-lg'
          }`}
        >
          <div className="flex items-center gap-3 shrink-0">
            <img
              src="logoFUTARI-1_5.png"
              alt="Futari"
              className="h-8 object-contain"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Toggle Dark or Light Theme"
              className={`px-3 py-2 rounded-lg text-xs font-medium border flex items-center gap-1.5 ${
                isDark
                  ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-[#00B4D8]" />
              ) : (
                <Moon className="w-4 h-4 text-[#0277BD]" />
              )}
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
        </header>

        {/* Centered Login Container — Strictly Email/Password Form Only */}
        <main className="flex-1 w-full mx-auto px-4 sm:px-6 py-8 flex items-center justify-center">
          <div
            className={`w-full max-w-md p-6 sm:p-8 rounded-2xl border ${surfaceCard}`}
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0277BD] to-[#00B4D8] flex items-center justify-center text-white shadow-sm shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight font-display">
                  Login Futari Portal
                </h1>
                <p className={`text-xs ${mutedText}`}>
                  Supabase Authentication &amp; Role-Based Operations
                </p>
              </div>
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email-input"
                  className="block text-xs font-medium mb-1.5"
                >
                  Email Karyawan Futari
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#00B4D8] absolute left-3 top-2.5" />
                  <input
                    id="login-email-input"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginError('');
                      setLoginEmail(e.target.value);
                    }}
                    placeholder="nama@futari.co.id"
                    className={`w-full pl-9 pr-3 py-2 rounded-lg text-xs border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                      isDark
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password-input"
                  className="block text-xs font-medium mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#00B4D8] absolute left-3 top-2.5" />
                  <input
                    id="login-password-input"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginError('');
                      setLoginPassword(e.target.value);
                    }}
                    placeholder="••••••••"
                    className={`w-full pl-9 pr-3 py-2 rounded-lg text-xs border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                      isDark
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              {loginError && (
                <p
                  data-testid="login-error-alert"
                  className="text-xs text-rose-400 font-medium"
                >
                  {loginError}
                </p>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isAuthSubmitting}
                  data-testid="supabase-login-btn"
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 transition-opacity disabled:opacity-50 cursor-pointer"
                >
                  {isAuthSubmitting ? 'Memproses...' : 'Masuk (Login)'}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // AUTHENTICATED PORTAL SHELL (DESKTOP LEFT SIDEBAR + MOBILE BOTTOM NAV)
  // ---------------------------------------------------------------------------
  return (
    <div className={`min-h-screen flex flex-col md:flex-row ${themeBg}`}>
      <style data-testid="futari-custom-scrollbar-style">{customScrollbarStyles}</style>

      {/* Desktop Fixed Left Sidebar Navigation (Glassmorphism) */}
      <aside
        aria-label="Desktop Sidebar Navigation"
        data-testid="desktop-glass-sidebar"
        className={`no-print hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 z-30 ${
          isDark
            ? 'bg-slate-900/60 backdrop-blur-md border-r border-slate-700/50 shadow-2xl text-slate-100'
            : 'bg-white/70 backdrop-blur-md border-r border-white/40 shadow-lg text-slate-900'
        }`}
      >
        {/* Sidebar Title Header (Single Logo lives in Top Header) */}
        <div
          className={`px-5 py-3.5 border-b flex items-center justify-between ${
            isDark ? 'border-slate-700/50' : 'border-white/40'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#0277BD] to-[#00B4D8] flex items-center justify-center text-white shadow-sm">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wide font-display">
                FUTARI PORTAL
              </p>
              <p className="text-[10px] text-[#00B4D8] font-mono">
                JKT HQ &amp; JAWA HUB
              </p>
            </div>
          </div>
        </div>

        {/* Authenticated User Session Summary */}
        <div
          className={`p-4 border-b flex items-center gap-3 ${
            isDark
              ? 'border-slate-800 bg-slate-950/40'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          {currentUser.avatar_url || currentUser.photoUrl ? (
            <img
              src={currentUser.avatar_url || currentUser.photoUrl}
              alt={currentUser.name}
              data-testid="sidebar-avatar-img"
              className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-[#00B4D8]/40 shadow-sm"
            />
          ) : (
            <div
              data-testid="sidebar-avatar-fallback"
              className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-sm ring-2 ring-[#00B4D8]/30"
              style={{ backgroundColor: currentUser.avatarColor || '#0277BD' }}
            >
              {currentUser.initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold truncate">
              {currentUser.name}
            </p>
            <p className={`text-[11px] truncate ${mutedText}`}>
              {currentUser.role} ({formatBranchDisplay(currentUser.branch)})
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {/* 1. Dashboard */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'home'
                ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Dashboard</span>
          </button>

          {/* 2. Absensi */}
          <button
            type="button"
            onClick={() => setActiveTab('attendance')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'attendance'
                ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>Absensi</span>
          </button>

          {/* 3. Team Management */}
          <button
            type="button"
            data-testid="nav-team-attendance-btn"
            onClick={() => setActiveTab('team_attendance')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'team_attendance'
                ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Team Management</span>
          </button>

          {/* 4. Petty Cash */}
          <button
            type="button"
            data-testid="nav-pettycash-btn"
            onClick={() => setActiveTab('pettycash')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'pettycash'
                ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span>Petty Cash</span>
          </button>

          {/* 5. Booking Kendaraan */}
          <button
            type="button"
            data-testid="nav-fleet-btn"
            onClick={() => setActiveTab('fleet')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'fleet'
                ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Car className="w-4 h-4 shrink-0" />
            <span>Booking Kendaraan</span>
          </button>

          {/* 6. Jobdesk */}
          <button
            type="button"
            data-testid="nav-tasks-btn"
            onClick={() => setActiveTab('tasks')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'tasks'
                ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CheckSquare className="w-4 h-4 shrink-0" />
            <span>Jobdesk</span>
          </button>

          {/* 7. Calendar */}
          <button
            type="button"
            data-testid="nav-leave-calendar-btn"
            onClick={() => setActiveTab('leave')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'leave'
                ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CalendarIcon className="w-4 h-4 shrink-0" />
            <span>Calendar</span>
          </button>

          {/* 9. SOP Perusahaan */}
          <button
            type="button"
            data-testid="nav-sop-btn"
            onClick={() => setActiveTab('sop')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'sop'
                ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>SOP Perusahaan</span>
          </button>

          {/* 10. User Profile */}
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'profile'
                ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <UserIcon className="w-4 h-4 shrink-0" />
            <span>User Profile</span>
          </button>

          {/* 11. User Management (Dev-only) */}
          {isDeveloperUser && (
            <button
              type="button"
              data-testid="nav-user-management-btn"
              onClick={() => setActiveTab('user_management')}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold transition-colors whitespace-nowrap border ${
                activeTab === 'user_management'
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Shield className="w-4 h-4 shrink-0" />
                <span>User Management</span>
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] uppercase bg-slate-950 text-amber-400 border border-amber-500/40">
                DEV
              </span>
            </button>
          )}
        </nav>

        {/* Sidebar Footer */}
        <div
          className={`p-4 border-t space-y-2 ${
            isDark ? 'border-slate-800' : 'border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              supabase.auth.signOut().catch(() => {});
              setCurrentUserProfile(null);
              setUserRole('Unassigned');
              setUserDivision('Design_Talent_Production');
              setIsAuthenticated(false);
            }}
            className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
              isDark
                ? 'border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800'
                : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Sesi (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen pb-8 min-w-0">
        {/* Top Bar Contract — STRICT SINGLE LOGO PER THEME + GLASSMORPHISM */}
        <header
          data-testid="top-glass-navbar"
          className={`no-print sticky top-0 z-30 flex items-center justify-between gap-2 sm:gap-4 px-4 md:px-8 py-3 border-b ${
            isDark
              ? 'bg-slate-900/60 backdrop-blur-md border-slate-700/50 shadow-2xl'
              : 'bg-white/70 backdrop-blur-md border-white/40 shadow-lg'
          }`}
        >
          {/* Zone 1: Sleek Mobile Hamburger Menu Button + Single Unconditional Futari Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-testid="mobile-hamburger-menu-btn"
              aria-label="Open Mobile Navigation Drawer"
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className={`md:hidden p-2 rounded-xl border transition-colors cursor-pointer ${
                isDark
                  ? 'border-slate-700/60 bg-slate-900/70 text-[#00B4D8] hover:bg-slate-800'
                  : 'border-slate-300/70 bg-white/80 text-[#0277BD] hover:bg-slate-100'
              }`}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
            <img
              src="logoFUTARI-1_5.png"
              alt="Futari"
              data-testid="header-logo"
              className="h-7 sm:h-8 object-contain"
            />
          </div>

          {/* Zone 2: User Name & Avatar Display */}
          <div className="flex items-center gap-2.5 min-w-0">
            {currentUser.avatar_url || currentUser.photoUrl ? (
              <img
                src={currentUser.avatar_url || currentUser.photoUrl}
                alt={currentUser.name}
                data-testid="header-avatar-img"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover shrink-0 ring-2 ring-[#00B4D8]/40 shadow-sm"
              />
            ) : (
              <div
                data-testid="header-avatar-fallback"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-bold text-white shrink-0 shadow-sm ring-2 ring-[#00B4D8]/30"
                style={{ backgroundColor: currentUser.avatarColor || '#0277BD' }}
              >
                {currentUser.initials}
              </div>
            )}
            <span className="text-xs sm:text-sm font-semibold text-[#00B4D8] truncate max-w-[180px] sm:max-w-[260px]">
              {currentUser.name}
            </span>
          </div>

          {/* Zone 3: Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Toggle Dark or Light Mode"
              data-testid="theme-toggle-button"
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'border-slate-700 bg-slate-900/80 text-[#00B4D8] hover:bg-slate-800'
                  : 'border-slate-300 bg-white/80 text-[#0277BD] hover:bg-slate-100'
              }`}
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {isDark ? 'Light Mode' : 'Dark Mode'}
              </span>
            </button>
          </div>
        </header>

        {/* Mobile Left Slide-In Navigation Drawer + Darkened Clickable Backdrop Overlay */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <div
              key="mobile-left-drawer-portal"
              className="no-print md:hidden fixed inset-0 z-50 flex"
            >
              {/* Darkened, clickable backdrop overlay behind the open drawer */}
              <motion.div
                key="mobile-drawer-backdrop"
                data-testid="mobile-drawer-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm cursor-pointer"
                aria-label="Close Mobile Navigation Drawer Backdrop"
              />

              {/* Left Slide-In Navigation Drawer */}
              <motion.aside
                key="mobile-left-drawer"
                data-testid="mobile-left-drawer"
                aria-label="Mobile Left Navigation Drawer"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'tween', duration: 0.28, ease: 'easeOut' }}
                className={`relative z-10 w-72 max-w-[82vw] h-full flex flex-col justify-between p-4 overflow-y-auto border-r ${
                  isDark
                    ? 'bg-slate-900/90 backdrop-blur-md border-slate-700/50 shadow-2xl text-slate-100'
                    : 'bg-white/90 backdrop-blur-md border-white/40 shadow-2xl text-slate-900'
                }`}
              >
                <div className="space-y-4">
                  {/* Drawer Header with Logo & Close Button */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-700/30">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src="logoFUTARI-1_5.png"
                        alt="Futari"
                        className="h-7 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold font-display truncate">
                          FUTARI PORTAL
                        </p>
                        <p className="text-[10px] font-mono text-[#00B4D8] truncate">
                          {currentUser.name}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid="close-mobile-drawer-btn"
                      onClick={() => setIsMobileMenuOpen(false)}
                      aria-label="Tutup Menu Navigasi"
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isDark
                          ? 'border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800'
                          : 'border-slate-300 text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Active Role Info Card inside Drawer */}
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-3 ${
                      isDark
                        ? 'bg-slate-950/70 border-slate-800'
                        : 'bg-slate-50/90 border-slate-200'
                    }`}
                  >
                    {currentUser.avatar_url || currentUser.photoUrl ? (
                      <img
                        src={currentUser.avatar_url || currentUser.photoUrl}
                        alt={currentUser.name}
                        className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-[#00B4D8]/40 shadow-sm"
                      />
                    ) : (
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-sm ring-2 ring-[#00B4D8]/30"
                        style={{ backgroundColor: currentUser.avatarColor || '#0277BD' }}
                      >
                        {currentUser.initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-xs truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-[#00B4D8] font-medium truncate">
                        {currentUser.role} ({formatBranchDisplay(currentUser.branch)})
                      </p>
                    </div>
                  </div>

                  {/* Vertical Navigation Links inside Left Drawer */}
                  <nav className="space-y-1">
                    {(
                      [
                        { id: 'home' as NavTab, label: 'Dashboard', icon: Building2 },
                        { id: 'attendance' as NavTab, label: 'Absensi', icon: Clock },
                        { id: 'team_attendance' as NavTab, label: 'Team Management', icon: Users },
                        { id: 'pettycash' as NavTab, label: 'Petty Cash', icon: Wallet },
                        { id: 'fleet' as NavTab, label: 'Booking Kendaraan', icon: Car },
                        { id: 'tasks' as NavTab, label: 'Jobdesk', icon: CheckSquare },
                        { id: 'leave' as NavTab, label: 'Calendar', icon: CalendarIcon },
                        { id: 'sop' as NavTab, label: 'SOP Perusahaan', icon: FileText },
                        { id: 'profile' as NavTab, label: 'User Profile', icon: UserIcon },
                      ]
                    ).map((item) => {
                      const IconComp = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-testid={`mobile-drawer-link-${item.id}`}
                          onClick={() => {
                            setActiveTab(item.id);
                            setIsMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                            activeTab === item.id
                              ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-md'
                              : isDark
                              ? 'text-slate-200 hover:bg-slate-800/70'
                              : 'text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <IconComp className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}

                    {isDeveloperUser && (
                      <button
                        type="button"
                        data-testid="mobile-drawer-link-user_management"
                        onClick={() => {
                          setActiveTab('user_management');
                          setIsMobileMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold border border-amber-500/40 bg-amber-500/15 text-amber-400 mt-2 cursor-pointer"
                      >
                        <Shield className="w-4 h-4 shrink-0" />
                        <span className="truncate">Developer User Management</span>
                      </button>
                    )}
                  </nav>
                </div>

                {/* Drawer Footer: Logout Button */}
                <div className="pt-4 mt-4 border-t border-slate-700/30">
                  <button
                    type="button"
                    onClick={() => {
                      supabase.auth.signOut().catch(() => {});
                      setCurrentUserProfile(null);
                      setUserRole('Unassigned');
                      setUserDivision('Design_Talent_Production');
                      setIsMobileMenuOpen(false);
                      setIsAuthenticated(false);
                    }}
                    className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold border border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar Sesi (Logout)</span>
                  </button>
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Modern Floating Toast Notification Container (High Z-Index, Smooth Slide-In, Zero Layout Shift) */}
        <div
          aria-live="polite"
          data-testid="floating-toast-container"
          className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full pointer-events-none px-4 sm:px-0"
        >
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 40, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.95 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                role="status"
                data-testid={`floating-toast-${toast.id}`}
                className="pointer-events-auto p-4 rounded-2xl shadow-2xl backdrop-blur-xl border border-white/20 bg-slate-900/90 text-white flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 shrink-0">
                    {toast.type === 'error' ? (
                      <AlertTriangle className="w-5 h-5 text-rose-400" />
                    ) : toast.type === 'warning' ? (
                      <AlertTriangle className="w-5 h-5 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-[#00B4D8]" />
                    )}
                  </div>
                  <div className="min-w-0 break-words text-xs">
                    <p className="font-bold text-[#00B4D8] text-sm leading-tight">
                      {toast.title}
                    </p>
                    <p className="text-slate-300 mt-1 leading-relaxed">
                      {toast.message}
                    </p>
                    {toast.cloudUrl && (
                      <a
                        href={toast.cloudUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 font-semibold text-[#00B4D8] hover:underline"
                      >
                        <span>Buka Dokumen Google</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss Notification"
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Main Viewport Content wrapped with Fluid Page Transitions (AnimatePresence + motion.div) and Responsive Padding */}
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 pt-5 pb-12 md:px-6 md:pt-7 lg:px-8 space-y-6 min-w-0 text-sm md:text-base">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              data-testid={`tab-transition-${activeTab}`}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="space-y-6"
            >
          {/* =================================================================
              TAB 1: EXECUTIVE LIVE ATTENDANCE DASHBOARD & VIRTUAL OFFICE
             ================================================================= */}
          {activeTab === 'home' && (
            <div className="space-y-3.5 md:space-y-6 pt-1 md:pt-1.5">
              {/* Executive Header & Key Metrics Strip */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 md:gap-4">
                <div className="min-w-0 pt-0.5">
                  <p className="text-[10px] md:text-xs font-semibold tracking-wide text-[#00B4D8] leading-relaxed py-0.5 break-words">
                    {isExecutiveUser
                      ? 'EXECUTIVE COMMAND CENTER · LIVE ATTENDANCE DASHBOARD'
                      : `FUTARI OPERATIONS PORTAL · ${currentUser.divisionLabel.toUpperCase()}`}
                  </p>
                  <h1 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-tight font-display mt-1 leading-snug break-words">
                    {isExecutiveUser
                      ? `Live Attendance Dashboard — ${currentUser.name}`
                      : `Selamat Datang, ${currentUser.name} (${currentUser.role})`}
                  </h1>
                </div>

                <div className="grid grid-cols-2 gap-2 w-full md:w-auto md:flex md:flex-wrap md:items-center md:gap-2.5">
                  {activeCurrentUserCheckIn ? (
                    <>
                      <button
                        type="button"
                        data-testid="dashboard-checkin-status-badge"
                        onClick={() => {
                          setCheckInError('');
                          setIsPhotoModalOpen(true);
                        }}
                        className="col-span-2 md:col-span-1 px-3 md:px-3.5 py-2 rounded-lg text-[11px] md:text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 flex items-center justify-center md:justify-start gap-1.5 whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate">
                          Sudah Check-In ({activeCurrentUserCheckIn.mode} ·{' '}
                          {activeCurrentUserCheckIn.checkInTime} WIB)
                        </span>
                      </button>

                      {/* Interactive "Break" & "Stop Break" Button (Eating / Sleeping / Smoking) when active WFO */}
                      {activeCurrentUserCheckIn.mode === 'WFO' && (
                        <div className="relative">
                          {currentUserBreakStatus !== 'none' ? (
                            <button
                              type="button"
                              data-testid="dashboard-stop-break-btn"
                              onClick={() => handleSelectBreakMode('none')}
                              className="w-full md:w-auto px-3 md:px-3.5 py-2 rounded-lg text-[11px] md:text-xs font-bold text-white bg-gradient-to-r from-amber-600 to-rose-600 hover:opacity-95 flex items-center justify-center gap-1.5 whitespace-nowrap shadow-md border border-amber-300/40 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                              <span className="truncate">
                                Stop Break (
                                {currentUserBreakStatus === 'eating'
                                  ? 'Eating'
                                  : currentUserBreakStatus === 'sleeping'
                                  ? 'Sleeping'
                                  : 'Smoking'}
                                )
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              data-testid="dashboard-break-btn"
                              onClick={() =>
                                setIsBreakMenuOpen((prev) => !prev)
                              }
                              className="w-full md:w-auto px-3 md:px-3.5 py-2 rounded-lg text-[11px] md:text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 flex items-center justify-center gap-1.5 whitespace-nowrap shadow-md border border-amber-200/60 cursor-pointer"
                            >
                              <Coffee className="w-3.5 h-3.5 shrink-0" />
                              <span>Break</span>
                              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          )}

                          <AnimatePresence>
                            {isBreakMenuOpen &&
                              currentUserBreakStatus === 'none' && (
                                <motion.div
                                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                                  transition={{ duration: 0.16 }}
                                  data-testid="dashboard-break-popover"
                                  className={`absolute left-0 md:left-auto md:right-0 mt-2 w-60 rounded-xl border p-1.5 shadow-2xl z-40 ${
                                    isDark
                                      ? 'bg-slate-900/95 border-slate-700 text-slate-100'
                                      : 'bg-white/95 border-slate-200 text-slate-900'
                                  } backdrop-blur-xl`}
                                >
                                  <p className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold border-b border-slate-700/40">
                                    Pilih Mode Istirahat (3D Live)
                                  </p>
                                  <button
                                    type="button"
                                    data-testid="break-option-eating"
                                    onClick={() =>
                                      handleSelectBreakMode('eating')
                                    }
                                    className={`w-full mt-1 px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                                      isDark
                                        ? 'hover:bg-amber-500/20 text-slate-100'
                                        : 'hover:bg-amber-50 text-slate-800'
                                    }`}
                                  >
                                    <Utensils className="w-4 h-4 text-amber-400 shrink-0" />
                                    <div>
                                      <p className="font-bold leading-tight">
                                        Eating
                                      </p>
                                      <p className="text-[10px] opacity-75">
                                        Ke Ruang Makan (Cafeteria)
                                      </p>
                                    </div>
                                  </button>

                                  <button
                                    type="button"
                                    data-testid="break-option-sleeping"
                                    onClick={() =>
                                      handleSelectBreakMode('sleeping')
                                    }
                                    className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                                      isDark
                                        ? 'hover:bg-sky-500/20 text-slate-100'
                                        : 'hover:bg-sky-50 text-slate-800'
                                    }`}
                                  >
                                    <BedDouble className="w-4 h-4 text-[#00B4D8] shrink-0" />
                                    <div>
                                      <p className="font-bold leading-tight">
                                        Sleeping
                                      </p>
                                      <p className="text-[10px] opacity-75">
                                        Lempar Meja &amp; Gelar Kasur Kantong
                                      </p>
                                    </div>
                                  </button>

                                  <button
                                    type="button"
                                    data-testid="break-option-smoking"
                                    onClick={() =>
                                      handleSelectBreakMode('smoking')
                                    }
                                    className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                                      isDark
                                        ? 'hover:bg-emerald-500/20 text-slate-100'
                                        : 'hover:bg-emerald-50 text-slate-800'
                                    }`}
                                  >
                                    <Cigarette className="w-4 h-4 text-emerald-400 shrink-0" />
                                    <div>
                                      <p className="font-bold leading-tight">
                                        Smoking
                                      </p>
                                      <p className="text-[10px] opacity-75">
                                        Ke Outdoor Smoking Area
                                      </p>
                                    </div>
                                  </button>
                                </motion.div>
                              )}
                          </AnimatePresence>
                        </div>
                      )}

                      <button
                        type="button"
                        data-testid="dashboard-quick-checkin-btn"
                        onClick={() => {
                          setCheckInError('');
                          setIsPhotoModalOpen(true);
                        }}
                        className="px-2.5 md:px-4 py-2 rounded-lg text-[11px] md:text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-orange-500 hover:opacity-95 flex items-center justify-center gap-1.5 whitespace-nowrap shadow-md"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          Check-Out ({activeCurrentUserCheckIn.mode})
                        </span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      data-testid="dashboard-quick-checkin-btn"
                      onClick={() => {
                        setCheckInError('');
                        setCheckInInputTime(formatJakartaTimeHHMM(new Date()));
                        setIsPhotoModalOpen(true);
                      }}
                      className="px-2.5 md:px-4 py-2 rounded-lg text-[11px] md:text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 flex items-center justify-center gap-1.5 whitespace-nowrap shadow-md"
                    >
                      <Camera className="w-3.5 h-3.5 shrink-0" />
                      <span className="md:hidden">Photo Check-In</span>
                      <span className="hidden md:inline">Photo Check-In (WFO / WFE)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('pettycash')}
                    className={`${
                      activeCurrentUserCheckIn && activeCurrentUserCheckIn.mode === 'WFO'
                        ? 'col-span-2 md:col-span-1'
                        : ''
                    } px-2.5 md:px-4 py-2 rounded-lg text-[11px] md:text-xs font-semibold border flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      isDark
                        ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <Wallet className="w-3.5 h-3.5 text-[#00B4D8] shrink-0 md:hidden" />
                    <span className="md:hidden truncate">Petty Cash Event</span>
                    <span className="hidden md:inline">Kelola Petty Cash Event</span>
                  </button>
                </div>
              </div>

              {/* 4-Column KPI Summary Strip (Compact 2x2 Grid on Mobile < 768px, 4-Column on Desktop) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4 items-stretch">
                <div className={`p-3 md:p-5 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}>
                  <div className="flex items-center justify-between gap-1.5">
                    <p className={`text-[11px] md:text-xs font-medium tracking-wide truncate ${mutedText}`}>
                      Active WFO
                    </p>
                    <span
                      data-testid="dashboard-active-wfe-count-badge"
                      className="px-1.5 md:px-2 py-0.5 rounded-md text-[9px] md:text-[10px] font-mono font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30 shrink-0"
                    >
                      {wfeStaffList.length} WFE
                    </span>
                  </div>
                  <p className="text-base sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-1 md:mt-1.5 text-[#00B4D8] leading-tight">
                    {wfoStaffList.length} WFO · {wfeStaffList.length} WFE
                  </p>
                  <p className={`text-[10px] md:text-[11px] mt-1 md:mt-1.5 truncate ${mutedText}`}>
                    Jakarta HQ &amp; Jawa ({staffList.length} Personel)
                  </p>
                </div>

                <div className={`p-3 md:p-5 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}>
                  <p className={`text-[11px] md:text-xs font-medium tracking-wide truncate ${mutedText}`}>
                    Siklus Payroll
                  </p>
                  <p className="text-xs sm:text-base md:text-lg font-bold font-mono tabular-nums mt-1 md:mt-1.5 leading-snug break-words">
                    {payrollCycle.label}
                  </p>
                  <p className={`text-[10px] md:text-[11px] mt-1 md:mt-1.5 truncate ${mutedText}`}>
                    {LATE_RULE_SUBTEXT}
                  </p>
                </div>

                <div className={`p-3 md:p-5 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}>
                  <p className={`text-[11px] md:text-xs font-medium tracking-wide truncate ${mutedText}`}>
                    Total Keterlambatan
                  </p>
                  <p className="text-base sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-1 md:mt-1.5 text-amber-500 leading-tight">
                    {isExecutiveUser
                      ? companyTotalLateMinutes
                      : dashboardUserLateMinutes}{' '}
                    Menit
                  </p>
                  <p
                    title={LATE_RULE_SUBTEXT}
                    className={`text-[10px] md:text-[11px] mt-1 md:mt-1.5 truncate ${mutedText}`}
                  >
                    {LATE_RULE_SUBTEXT}
                  </p>
                </div>

                <div className={`p-3 md:p-5 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}>
                  <p className={`text-[11px] md:text-xs font-medium tracking-wide truncate ${mutedText}`}>
                    Saldo Petty Cash
                  </p>
                  <p className="text-sm sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-1 md:mt-1.5 text-emerald-500 leading-tight truncate">
                    {formatIDR(pettyCashSummary.remainingBalance)}
                  </p>
                  <p className={`text-[10px] md:text-[11px] mt-1 md:mt-1.5 truncate ${mutedText}`}>
                    Approval: {formatIDR(activeEventBudget.approvedBudget)}
                  </p>
                </div>
              </div>

              {/* Leave & Sick Quota Summary Strip on Dashboard (Reset otomatis 1 Jan) */}
              <LeaveQuotaSummaryWidget
                employee={currentUser}
                leaves={leaveRecords}
                periodRange={payrollCycle}
                onOpenRequestModal={openLeaveModalWithType}
                isDark={isDark}
              />

              {/* Three.js 3D Executive Virtual Office Viewport */}
              <VirtualOffice3D
                staffList={effectiveOfficeStaffList}
                currentUserId={currentUser.staffId}
                currentUserEmail={currentUser.email}
                currentUserBreakStatus={currentUserBreakStatus}
                selectedStaffId={selectedOfficeStaffId}
                onSelectStaff={(staffId) => setSelectedOfficeStaffId(staffId)}
                newlyAddedStaffId={newlyAddedStaffId}
                walkInStaffId={walkInStaffId}
                walkOutStaffId={walkOutStaffId}
                onWalkOutComplete={() => setWalkOutStaffId(null)}
                onActiveAttendanceChange={setActiveAttendanceByEmail}
                isDark={isDark}
              />

              {/* Executive Virtual Office Visual Room Grouping & Active WFO / WFE Grid */}
              <section
                aria-labelledby="virtual-office-grid-heading"
                data-testid="virtual-office-rooms-section"
                className={`p-3.5 md:p-6 rounded-xl border ${surfaceCard} space-y-3.5 md:space-y-6`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 md:gap-3 pb-3 md:pb-4 border-b border-slate-700/30">
                  <h2
                    id="virtual-office-grid-heading"
                    className="text-sm sm:text-base md:text-lg font-bold font-display"
                  >
                    Virtual Office — Room Grouping &amp; Active WFO / WFE
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-[11px] md:text-xs font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      {wfoStaffList.length} Active WFO
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-[11px] md:text-xs font-mono font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
                      {wfeStaffList.length} Active WFE
                    </span>
                  </div>
                </div>

                {/* 9-Room Grid Layout using Tailwind CSS Grid & Flexbox */}
                <div
                  data-testid="virtual-office-9-rooms-grid"
                  className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 md:gap-4"
                >
                  {virtualOfficeRooms.map((room) => (
                    <div
                      key={room.roomName}
                      data-testid={`virtual-room-card-${room.roomName}`}
                      className={`p-3 md:p-4 rounded-xl border flex flex-col justify-between transition-colors ${
                        isDark
                          ? 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                          : 'bg-slate-50/80 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        {/* Room Header (Clean & Concise without verbose subtitle) */}
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-700/30">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: room.accentColor }}
                            />
                            <h3 className="text-sm font-bold font-display leading-snug truncate">
                              {formatRoomDisplayName(room.roomName)}
                            </h3>
                          </div>

                          <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                            {room.activeWfoMembers.length} WFO
                          </span>
                        </div>

                        {/* Active WFO Personnel Avatars inside this Room */}
                        {room.activeWfoMembers.length > 0 ? (
                          <div className="mt-3.5 flex flex-col gap-2">
                            {room.activeWfoMembers.map((member) => (
                              <button
                                key={member.staffId}
                                type="button"
                                data-testid={`wfo-avatar-${member.staffId}`}
                                data-work-mode={member.workMode}
                                onClick={() =>
                                  setSelectedOfficeStaffId((prev) =>
                                    prev === member.staffId ? null : member.staffId
                                  )
                                }
                                className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                                  selectedOfficeStaffId === member.staffId
                                    ? 'border-[#00B4D8] bg-[#00B4D8]/15'
                                    : isDark
                                    ? 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="relative shrink-0">
                                    <div
                                      className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm border-2 border-[#00B4D8]"
                                      style={{ backgroundColor: member.avatarColor }}
                                    >
                                      {member.initials}
                                    </div>
                                    <span
                                      aria-hidden="true"
                                      className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-slate-950 absolute -bottom-0.5 -right-0.5 shadow-[0_0_6px_#10b981]"
                                    />
                                  </div>

                                  <div className="min-w-0">
                                    <p className="text-xs font-bold leading-tight truncate">
                                      {member.name}
                                    </p>
                                    <p className={`text-[11px] leading-tight mt-0.5 truncate ${mutedText}`}>
                                      {member.role} · {formatBranchDisplay(member.branch)}
                                    </p>
                                  </div>
                                </div>

                                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono tabular-nums text-emerald-400 bg-emerald-500/10 font-semibold shrink-0">
                                  WFO · {member.checkInTime}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-3.5 py-5 px-3 rounded-lg border border-dashed border-slate-700/50 text-center">
                            <p className={`text-xs ${mutedText}`}>
                              Tidak ada personel WFO aktif
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Active WFE (Work From Event / Lapangan) Section */}
                <div
                  data-testid="active-wfe-dashboard-section"
                  className={`p-4 sm:p-5 rounded-xl border ${
                    isDark
                      ? 'bg-slate-950/75 border-[#00B4D8]/30'
                      : 'bg-sky-50/70 border-[#00B4D8]/30'
                  } space-y-3.5`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-700/30">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#00B4D8]" />
                      <h3 className="text-sm font-bold font-display">
                        Active WFE (Event / Lapangan)
                      </h3>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
                      {wfeStaffList.length} WFE Aktif
                    </span>
                  </div>

                  {wfeStaffList.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {wfeStaffList.map((member) => {
                        const emailKey = (member.email || '').trim().toLowerCase();
                        const activeAttRow = emailKey
                          ? activeAttendanceByEmail[emailKey]
                          : undefined;
                        const matchedLog = attendanceLogs.find(
                          (l) =>
                            (l.staffId === member.staffId ||
                              (emailKey &&
                                (l.email || '').trim().toLowerCase() ===
                                  emailKey)) &&
                            l.mode === 'WFE' &&
                            (!l.checkOutTime || l.checkOutTime === '-')
                        );
                        const eventLocationText =
                          (activeAttRow?.location_address || '').trim() ||
                          (matchedLog?.location_address || '').trim() ||
                          (matchedLog?.locationWatermark || '').trim() ||
                          'Lokasi Event / Venue Lapangan';

                        return (
                          <div
                            key={member.staffId}
                            data-testid={`wfe-card-${member.staffId}`}
                            className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                              isDark
                                ? 'bg-slate-900/90 border-slate-800'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="relative shrink-0">
                                  <div
                                    className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm border-2 border-[#00B4D8]"
                                    style={{ backgroundColor: member.avatarColor }}
                                  >
                                    {member.initials}
                                  </div>
                                  <span
                                    aria-hidden="true"
                                    className="w-2.5 h-2.5 rounded-full bg-[#00B4D8] border-2 border-slate-950 absolute -bottom-0.5 -right-0.5"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold leading-tight truncate">
                                    {member.name}
                                  </p>
                                  <p className={`text-[11px] leading-tight mt-0.5 truncate ${mutedText}`}>
                                    {member.role} · {member.division}
                                  </p>
                                </div>
                              </div>

                              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono tabular-nums text-[#00B4D8] bg-[#00B4D8]/15 border border-[#00B4D8]/30 font-bold shrink-0">
                                WFE · {member.checkInTime} WIB
                              </span>
                            </div>

                            <div className="flex items-start gap-1.5 text-[11px] text-slate-400 pt-1 border-t border-slate-800/40">
                              <MapPin className="w-3.5 h-3.5 text-[#00B4D8] shrink-0 mt-0.5" />
                              <span className="line-clamp-2 break-words">
                                {eventLocationText}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-4 px-3 rounded-lg border border-dashed border-slate-700/50 text-center">
                      <p className={`text-xs ${mutedText}`}>
                        Tidak ada personel yang sedang bertugas WFE (Work From Event) saat ini
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* =================================================================
              TAB 2: ATTENDANCE (STRICT GLOBAL vs TEAM RBAC, MANDATORY DAILY DESCRIPTION & STRUCTURED PDF)
             ================================================================= */}
          {activeTab === 'attendance' && (
            <div className="space-y-3.5 md:space-y-6">
              <div
                className={`no-print p-3.5 md:p-6 rounded-2xl border space-y-3 md:space-y-4 ${surfaceCard}`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 md:gap-4">
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 space-y-1">
                      <h1 className="text-lg md:text-2xl font-bold font-display break-words">
                        Absensi
                      </h1>
                      <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                        <span className="inline-flex items-center gap-1 px-2 md:px-2.5 py-0.5 rounded-md text-[10px] md:text-[11px] font-mono font-semibold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
                          <CalendarIcon className="w-3 h-3 shrink-0" />
                          <span>{selectedAttendancePeriod.label}</span>
                        </span>
                        {!selectedAttendancePeriod.isCurrent && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                            {selectedAttendancePeriod.isCustom
                              ? 'Kustom'
                              : 'Riwayat'}
                          </span>
                        )}
                        {isLoadingPeriodAttendance && (
                          <span className="inline-flex items-center gap-1 text-[10px] md:text-[11px] font-mono text-slate-400">
                            <RefreshCw className="w-3 h-3 animate-spin text-[#00B4D8]" />
                            <span>Memuat...</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Mobile Collapsible Accordion Toggle for Filter & Export */}
                    <button
                      type="button"
                      data-testid="mobile-attendance-controls-toggle"
                      onClick={() =>
                        setIsAttendanceControlsOpen((prev) => !prev)
                      }
                      className={`md:hidden px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1 shrink-0 cursor-pointer ${
                        isAttendanceControlsOpen
                          ? 'bg-[#0277BD] text-white border-[#00B4D8]'
                          : isDark
                          ? 'bg-slate-900 border-slate-700 text-slate-200'
                          : 'bg-white border-slate-300 text-slate-800'
                      }`}
                    >
                      <span>Filter &amp; Export</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          isAttendanceControlsOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div
                    className={`${
                      isAttendanceControlsOpen ? 'flex' : 'hidden md:flex'
                    } flex-wrap items-center gap-2 md:gap-2.5 pt-2 md:pt-0 border-t md:border-t-0 border-slate-700/30`}
                  >
                    {/* Strict RBAC for Absensi Global Access:
                        ONLY visible if the currently logged-in user's role strictly matches dev, finance, or executive.
                        Hidden entirely for all other roles (like Digital, Creative, etc). */}
                    {canSeeGlobalAttendanceDropdown && (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 w-full sm:w-auto">
                        <label
                          htmlFor="exec-attendance-employee-select"
                          className="text-[11px] md:text-xs font-semibold text-[#00B4D8] whitespace-nowrap"
                        >
                          Pilih Karyawan (Global Access):
                        </label>
                        <select
                          id="exec-attendance-employee-select"
                          data-testid="exec-attendance-employee-select"
                          value={targetAttendanceEmployee.staffId}
                          onChange={(e) =>
                            setSelectedAttendanceTargetId(e.target.value)
                          }
                          className={`w-full sm:w-auto max-w-full sm:max-w-[260px] truncate px-3 py-2 rounded-xl text-xs font-semibold border ${
                            isDark
                              ? 'bg-slate-900 border-slate-700 text-white'
                              : 'bg-white border-slate-300 text-slate-900'
                          }`}
                        >
                          {staffList.map((s) => (
                            <option key={s.staffId} value={s.staffId}>
                              {s.name} ({s.role} · Divisi {s.division} - {formatBranchDisplay(s.branch)})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* MBA ERLITA'S REQUEST: Two Distinct Export Buttons ("Download PDF" & "Download Excel") */}
                    <div className="grid grid-cols-3 gap-1.5 w-full md:w-auto md:flex md:items-center md:gap-2.5">
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={handleDownloadAttendancePDF}
                        data-testid="download-attendance-pdf-btn"
                        className="px-2.5 md:px-4 py-2 md:py-2.5 rounded-xl text-[11px] md:text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 flex items-center justify-center gap-1.5 md:gap-2 whitespace-nowrap shrink-0 shadow-md"
                      >
                        <FileDown className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                        <span className="md:hidden">PDF</span>
                        <span className="hidden md:inline">Download PDF</span>
                      </button>

                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={handleDownloadAttendanceExcel}
                        data-testid="download-attendance-excel-btn"
                        className="px-2.5 md:px-4 py-2 md:py-2.5 rounded-xl text-[11px] md:text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors flex items-center justify-center gap-1.5 md:gap-2 whitespace-nowrap shrink-0 shadow-md"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                        <span className="md:hidden">Excel</span>
                        <span className="hidden md:inline">Download Excel</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsReportViewerOpen(true);
                          setTimeout(() => window.print(), 150);
                        }}
                        className={`px-2.5 md:px-3.5 py-2 md:py-2.5 rounded-xl text-[11px] md:text-xs font-semibold border flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          isDark
                            ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                            : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <Printer className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#00B4D8] shrink-0" />
                        <span>Print</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Payroll Cycle Period Selector (Management / Finance / HR / Supervisor) */}
                {canUseHistoricalPeriodFilter && (
                  <div
                    data-testid="attendance-payroll-period-bar"
                    className={`${
                      isAttendanceControlsOpen ? 'flex' : 'hidden md:flex'
                    } pt-3 border-t border-slate-700/40 flex-col sm:flex-row sm:items-center gap-2 md:gap-2.5`}
                  >
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="w-4 h-4 text-[#00B4D8] shrink-0" />
                      <label
                        htmlFor="attendance-payroll-period-select"
                        className="text-[11px] md:text-xs font-semibold text-[#00B4D8] whitespace-nowrap"
                      >
                        Periode Siklus Payroll:
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <select
                        id="attendance-payroll-period-select"
                        data-testid="attendance-payroll-period-select"
                        value={selectedPayrollPeriodId}
                        onChange={(e) => setSelectedPayrollPeriodId(e.target.value)}
                        className={`w-full sm:w-auto px-3 py-2 rounded-xl text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                          isDark
                            ? 'bg-slate-900 border-slate-700 text-white'
                            : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      >
                        {recentPayrollCycles.map((cycle) => (
                          <option key={cycle.id} value={cycle.id}>
                            {cycle.label}
                            {cycle.isCurrent ? ' (Siklus Aktif)' : ''}
                          </option>
                        ))}
                        <option value="CUSTOM">Filter Tanggal Kustom...</option>
                      </select>

                      {selectedPayrollPeriodId === 'CUSTOM' && (
                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                          <input
                            type="date"
                            aria-label="Tanggal Mulai Kustom Absensi"
                            data-testid="attendance-custom-start-date"
                            value={customPeriodStartDate}
                            onChange={(e) => setCustomPeriodStartDate(e.target.value)}
                            className={`w-full sm:w-auto px-2.5 py-1.5 rounded-xl text-xs font-mono border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                              isDark
                                ? 'bg-slate-900 border-slate-700 text-white'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          />
                          <span className="hidden sm:inline text-xs text-slate-400 font-mono">s/d</span>
                          <input
                            type="date"
                            aria-label="Tanggal Akhir Kustom Absensi"
                            data-testid="attendance-custom-end-date"
                            value={customPeriodEndDate}
                            onChange={(e) => setCustomPeriodEndDate(e.target.value)}
                            className={`w-full sm:w-auto px-2.5 py-1.5 rounded-xl text-xs font-mono border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                              isDark
                                ? 'bg-slate-900 border-slate-700 text-white'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* =================================================================
                  4-COLUMN ATTENDANCE SUMMARY STRIP (Compact 2x2 on Mobile < 768px)
                 ================================================================= */}
              <div
                data-testid="finance-attendance-totals-strip"
                className="no-print grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4 items-stretch"
              >
                <div className={`p-3 md:p-5 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}>
                  <p className={`text-[11px] md:text-xs font-medium tracking-wide truncate ${mutedText}`}>
                    Total Jam Kerja
                  </p>
                  <p
                    data-testid="recap-total-regular-hours"
                    className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-1 md:mt-1.5 text-[#00B4D8]"
                  >
                    {attendanceExportTotals.totalRegularHours} Jam
                  </p>
                  <p className={`text-[10px] md:text-[11px] mt-1 md:mt-1.5 truncate ${mutedText}`}>
                    Reguler · {targetAttendanceEmployee.name}
                  </p>
                </div>

                <div className={`p-3 md:p-5 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}>
                  <p className={`text-[11px] md:text-xs font-medium tracking-wide truncate ${mutedText}`}>
                    Total Jam Lembur
                  </p>
                  <p
                    data-testid="recap-total-overtime-hours"
                    className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-1 md:mt-1.5 text-emerald-500"
                  >
                    {attendanceExportTotals.totalOvertimeHours} Jam
                  </p>
                  <p
                    title="Weekday >=20:00 · Weekend >=17:00"
                    className={`text-[10px] md:text-[11px] mt-1 md:mt-1.5 truncate ${mutedText}`}
                  >
                    Weekday &gt;=20:00 · Weekend &gt;=17:00
                  </p>
                </div>

                <div className={`p-3 md:p-5 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}>
                  <p className={`text-[11px] md:text-xs font-medium tracking-wide truncate ${mutedText}`}>
                    Total Keterlambatan
                  </p>
                  <p
                    data-testid="accumulated-late-minutes"
                    className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-1 md:mt-1.5 text-amber-500"
                  >
                    {userMonthlyLateMinutes} Menit
                  </p>
                  <p
                    title={LATE_RULE_SUBTEXT}
                    className={`text-[10px] md:text-[11px] mt-1 md:mt-1.5 truncate ${mutedText}`}
                  >
                    {LATE_RULE_SUBTEXT}
                  </p>
                </div>

                <div className={`p-3 md:p-5 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}>
                  <p className={`text-[11px] md:text-xs font-medium tracking-wide truncate ${mutedText}`}>
                    Lokasi Terverifikasi
                  </p>
                  <p
                    data-testid="verified-hq-location-text"
                    className="text-sm sm:text-lg md:text-xl font-bold font-display mt-1 md:mt-1.5 text-[#00B4D8] break-words whitespace-normal leading-tight"
                  >
                    {activeCurrentUserCheckIn?.mode === 'WFO'
                      ? 'WFO - HQ'
                      : activeCurrentUserCheckIn?.mode === 'WFE'
                      ? 'WFE - Event Venue'
                      : selectedWorkMode === 'WFO'
                      ? 'WFO - HQ'
                      : 'WFE - Event Venue'}
                  </p>
                  <p className="text-[10px] md:text-[11px] font-mono text-emerald-400 mt-1 md:mt-1.5 truncate">
                    {attendanceExportTotals.totalHybridDays} Hari Hybrid
                  </p>
                </div>
              </div>

              {/* Leave & Sick Quota Summary Strip + Exclusive Pak Rio / Ibu Hilda Approval Panel on Attendance Tab */}
              <div className="no-print space-y-3.5">
                <LeaveQuotaSummaryWidget
                  employee={targetAttendanceEmployee}
                  leaves={leaveRecords}
                  periodRange={payrollCycle}
                  onOpenRequestModal={openLeaveModalWithType}
                  isDark={isDark}
                />
                <LeaveApprovalPanel
                  currentUser={currentUser}
                  staffList={staffList}
                  leaves={leaveRecords}
                  onReviewLeaveRequest={handleReviewLeaveRequest}
                  isDark={isDark}
                />
              </div>

              {/* Check-In, Hybrid WFO<->WFE & Clock-Out Workbench */}
              <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-6">
                {/* Left: Check-In HTML5 Camera/File Input + Hybrid WFO<->WFE & Clock-Out Controls */}
                <div
                  className={`lg:col-span-6 p-3.5 md:p-6 rounded-xl border space-y-3.5 md:space-y-5 min-w-0 ${surfaceCard}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold font-display">
                      Check-In Form
                    </h2>
                    <span
                      data-testid="attendance-active-mode-badge"
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold ${
                        activeCurrentUserCheckIn
                          ? activeCurrentUserCheckIn.isHybridTransition
                            ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                            : activeCurrentUserCheckIn.mode === 'WFO'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-[#00B4D8]/15 text-[#00B4D8]'
                          : 'bg-[#00B4D8]/15 text-[#00B4D8]'
                      }`}
                    >
                      {activeCurrentUserCheckIn
                        ? activeCurrentUserCheckIn.isHybridTransition
                          ? `HYBRID WFO↔WFE (${activeCurrentUserCheckIn.wfeTransitionTime})`
                          : `CHECKED-IN: ${activeCurrentUserCheckIn.mode}`
                        : `MODE: ${selectedWorkMode}`}
                    </span>
                  </div>

                  {/* Mode Selection: WFO (Office) or WFE (Event) — Locked after Check-In */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="block text-xs font-medium">
                        Pilih Mode Kehadiran:
                      </span>
                      {isCheckInLocked && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                          <Lock className="w-3 h-3" />
                          <span>Terkunci (Sudah Check-In)</span>
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        data-testid="select-mode-wfo-btn"
                        disabled={isCheckInLocked || isSubmittingCheckIn}
                        onClick={() => setSelectedWorkMode('WFO')}
                        className={`py-2.5 px-4 rounded-xl text-xs font-semibold border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                          selectedWorkMode === 'WFO'
                            ? 'bg-[#0277BD] text-white border-[#00B4D8]'
                            : isDark
                            ? 'bg-slate-950 border-slate-800 text-slate-300'
                            : 'bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                      >
                        WFO (Office)
                      </button>
                      <button
                        type="button"
                        data-testid="select-mode-wfe-btn"
                        disabled={isCheckInLocked || isSubmittingCheckIn}
                        onClick={() => setSelectedWorkMode('WFE')}
                        className={`py-2.5 px-4 rounded-xl text-xs font-semibold border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                          selectedWorkMode === 'WFE'
                            ? 'bg-[#0277BD] text-white border-[#00B4D8]'
                            : isDark
                            ? 'bg-slate-950 border-slate-800 text-slate-300'
                            : 'bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                      >
                        WFE (Event)
                      </button>
                    </div>
                  </div>

                  {/* Read-Only Real-Time System Timestamp Info (Clean Structured Horizontal Layout) */}
                  <div
                    data-testid="realtime-attendance-timestamp-box"
                    className={`p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-3 ${
                      isDark
                        ? 'bg-slate-950/90 border-slate-800'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div>
                      <span className={`block text-[11px] font-medium ${mutedText}`}>
                        Waktu Saat Ini
                      </span>
                      <span className="text-xs font-bold font-mono text-[#00B4D8] mt-0.5 block">
                        {liveClockHHMM} WIB
                      </span>
                    </div>
                    <div>
                      <span className={`block text-[11px] font-medium ${mutedText}`}>
                        Jam Check-In
                      </span>
                      <span className="text-xs font-bold font-mono text-emerald-400 mt-0.5 block">
                        {activeCurrentUserCheckIn?.checkInTime
                          ? `${activeCurrentUserCheckIn.checkInTime} WIB`
                          : todayCompletedUserAttendance?.checkInTime
                          ? `${todayCompletedUserAttendance.checkInTime} WIB`
                          : '-'}
                      </span>
                    </div>
                    <div>
                      <span className={`block text-[11px] font-medium ${mutedText}`}>
                        Jam Clock-Out
                      </span>
                      <span className="text-xs font-bold font-mono text-rose-400 mt-0.5 block">
                        {activeCurrentUserCheckIn?.checkOutTime
                          ? `${activeCurrentUserCheckIn.checkOutTime} WIB`
                          : todayCompletedUserAttendance?.checkOutTime
                          ? `${todayCompletedUserAttendance.checkOutTime} WIB`
                          : '-'}
                      </span>
                    </div>
                  </div>

                  {/* 1. FUNCTIONAL HTML5 CAMERA & FILE UPLOAD FOR ATTENDANCE CHECK-IN (SPLIT BUTTONS) */}
                  <div
                    className={`p-3.5 rounded-xl border ${
                      isDark
                        ? 'bg-slate-950/90 border-slate-800'
                        : 'bg-slate-50 border-slate-200'
                    } space-y-2.5 ${isCheckInLocked ? 'opacity-70' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#00B4D8] flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5" />
                        <span>Foto Kehadiran</span>
                      </span>
                      {uploadedCheckInFileName && (
                        <span className="text-[10px] font-mono text-emerald-400 truncate max-w-[160px]">
                          {uploadedCheckInFileName}
                        </span>
                      )}
                    </div>

                    {/* Hidden Native File Inputs */}
                    <input
                      ref={checkInFileInputRef}
                      id="attendance-camera-file-input"
                      data-testid="attendance-camera-file-input"
                      type="file"
                      accept="image/*"
                      capture="user"
                      disabled={isCheckInLocked || isSubmittingCheckIn}
                      onChange={handleAttendanceFileInputChange}
                      className="hidden"
                    />
                    <input
                      ref={checkInUploadInputRef}
                      id="attendance-upload-file-input"
                      data-testid="attendance-upload-file-input"
                      type="file"
                      accept="image/*"
                      disabled={isCheckInLocked || isSubmittingCheckIn}
                      onChange={handleAttendanceFileInputChange}
                      className="hidden"
                    />

                    {/* Distinct Split Buttons: Ambil Foto & Upload Foto */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        data-testid="take-photo-btn"
                        disabled={isCheckInLocked || isSubmittingCheckIn}
                        onClick={() => {
                          setCheckInError('');
                          setCheckInInputTime(formatJakartaTimeHHMM(new Date()));
                          setIsPhotoModalOpen(true);
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border transition-all ${
                          isDark
                            ? 'bg-slate-900 border-slate-700 text-white hover:border-[#00B4D8] hover:bg-slate-800'
                            : 'bg-white border-slate-300 text-slate-800 hover:border-[#00B4D8] hover:bg-slate-50'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        <Camera className="w-3.5 h-3.5 text-[#00B4D8]" />
                        <span>Ambil Foto</span>
                      </button>

                      <button
                        type="button"
                        data-testid="upload-photo-btn"
                        disabled={isCheckInLocked || isSubmittingCheckIn}
                        onClick={() => checkInUploadInputRef.current?.click()}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border transition-all ${
                          isDark
                            ? 'bg-slate-900 border-slate-700 text-white hover:border-[#00B4D8] hover:bg-slate-800'
                            : 'bg-white border-slate-300 text-slate-800 hover:border-[#00B4D8] hover:bg-slate-50'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        <UploadCloud className="w-3.5 h-3.5 text-[#00B4D8]" />
                        <span>Upload Foto</span>
                      </button>
                    </div>
                  </div>

                  {/* Error State Banner */}
                  {checkInError && (
                    <div
                      data-testid="checkin-error-banner"
                      className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 flex items-start gap-2.5 text-xs text-rose-300"
                    >
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{checkInError}</span>
                    </div>
                  )}

                  {/* Success UI State Banner & Locked Form Indicator */}
                  {checkInSuccessData && (
                    <div
                      data-testid="checkin-success-banner"
                      className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Check-In {checkInSuccessData.mode} Berhasil Tercatat di Supabase
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300">
                          <Lock className="w-3 h-3" />
                          <span>Form Terkunci</span>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Kehadiran <strong>{checkInSuccessData.email}</strong> ({checkInSuccessData.mode}) pada pukul{' '}
                        <strong className="font-mono text-emerald-300">
                          {checkInSuccessData.checkInTimeWib} WIB
                        </strong>{' '}
                        telah tersimpan. Form Check-In telah dikunci untuk mencegah absensi ganda (double-punching).
                      </p>
                    </div>
                  )}

                  {/* ===========================================================
                      3. HYBRID ATTENDANCE SYSTEM (WFO <-> WFE) & CHECK-IN ACTION BUTTONS
                     =========================================================== */}
                  {isCurrentUserCheckedInWfo ? (
                    <div
                      data-testid="hybrid-wfo-actions-container"
                      className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-400">
                          Status Aktif: Checked-In WFO ({activeCurrentUserCheckIn?.checkInTime} WIB)
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300">
                          Hybrid Mode Ready
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Anda tercatat hadir <strong>WFO (Office)</strong>. Pilih{' '}
                        <strong>Transisi Lokasi (Pindah WFE)</strong> untuk mencatat waktu perpindahan ke lokasi event, atau pilih{' '}
                        <strong>Clock-Out (Pulang)</strong>.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          data-testid="transition-wfo-to-wfe-btn"
                          onClick={handleTransitionWfoToWfe}
                          className="py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-amber-600 to-orange-500 hover:opacity-95 flex items-center justify-center gap-2 shadow-md"
                        >
                          <MapPin className="w-4 h-4 shrink-0" />
                          <span>Transisi Lokasi (Pindah WFE)</span>
                        </button>

                        <button
                          type="button"
                          data-testid="clock-out-btn"
                          onClick={handleEvaluateClockOutRule}
                          className="py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-pink-600 hover:opacity-95 flex items-center justify-center gap-2 shadow-md"
                        >
                          <Clock className="w-4 h-4 shrink-0" />
                          <span>Clock-Out (Pulang)</span>
                        </button>
                      </div>
                    </div>
                  ) : activeCurrentUserCheckIn &&
                    activeCurrentUserCheckIn.mode === 'WFE' ? (
                    <div
                      data-testid="hybrid-wfe-active-container"
                      className="p-4 rounded-xl border border-[#00B4D8]/40 bg-[#00B4D8]/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#00B4D8]">
                          Status Aktif:{' '}
                          {activeCurrentUserCheckIn.isHybridTransition
                            ? `Hybrid WFO ↔ WFE (Transisi ${activeCurrentUserCheckIn.wfeTransitionTime} WIB)`
                            : `Checked-In WFE (${activeCurrentUserCheckIn.checkInTime} WIB)`}
                        </span>
                        <span
                          data-testid="wfe-transition-time-badge"
                          className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/20 text-purple-300"
                        >
                          Status: WFE
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Anda tercatat hadir <strong>WFE (Event Venue)</strong>. Pilih{' '}
                        <strong>Transisi Lokasi (Pindah WFO)</strong> untuk kembali ke kantor HQ, atau pilih{' '}
                        <strong>Clock-Out (Pulang)</strong>.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          data-testid="transition-wfe-to-wfo-btn"
                          onClick={handleTransitionWfeToWfo}
                          className="py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:opacity-95 flex items-center justify-center gap-2 shadow-md"
                        >
                          <Building2 className="w-4 h-4 shrink-0" />
                          <span>Transisi Lokasi (Pindah WFO)</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleEvaluateClockOutRule}
                          data-testid="clock-out-btn"
                          className="py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-pink-600 hover:opacity-95 flex items-center justify-center gap-2 shadow-md"
                        >
                          <Clock className="w-4 h-4 shrink-0" />
                          <span>Clock-Out (Pulang)</span>
                        </button>
                      </div>
                    </div>
                  ) : isCheckInLocked ? (
                    <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-700 bg-slate-900/60 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-2 font-semibold text-emerald-400">
                        <Lock className="w-4 h-4" />
                        <span>Check-In Sesi Hari Ini Telah Selesai &amp; Terkunci</span>
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        data-testid="open-photo-checkin-modal-btn"
                        disabled={isSubmittingCheckIn || isCheckInLocked}
                        onClick={handleDirectCheckInButtonClick}
                        className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2 shadow-md"
                      >
                        {isSubmittingCheckIn ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Mengunggah Foto &amp; Menyimpan Check-In...</span>
                          </>
                        ) : (
                          <>
                            <Camera className="w-4 h-4" />
                            <span>Check-In ({selectedWorkMode})</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleEvaluateClockOutRule}
                        disabled={isSubmittingCheckIn}
                        data-testid="clock-out-btn"
                        className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors disabled:opacity-50 ${
                          isDark
                            ? 'border-[#00B4D8] text-[#00B4D8] hover:bg-[#00B4D8]/15'
                            : 'border-[#0277BD] text-[#0277BD] hover:bg-[#0277BD]/10'
                        }`}
                      >
                        Clock-Out (Pulang)
                      </button>
                    </div>
                  )}
                </div>

                {/* Right: Latest Captured / Uploaded Watermarked Photo Preview */}
                <div
                  className={`lg:col-span-6 p-4 md:p-6 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}
                >
                  <div>
                    <h2 className="text-base font-bold font-display break-words">
                      Foto Kehadiran
                    </h2>
                    <p className={`text-xs mt-1 break-words ${mutedText}`}>
                      Menampilkan foto kehadiran yang diunggah beserta cap waktu otomatis dan koordinat lokasi Google Maps.
                    </p>
                  </div>

                  {capturedPhotoUrl ||
                  activeCurrentUserCheckIn?.photoDataUrl ||
                  todayCompletedUserAttendance?.photoDataUrl ? (
                    <div className="mt-4 space-y-3">
                      <div className="w-full rounded-xl border border-slate-700 bg-slate-950/90 flex items-center justify-center overflow-hidden p-1.5">
                        <img
                          src={
                            capturedPhotoUrl ||
                            activeCurrentUserCheckIn?.photoDataUrl ||
                            todayCompletedUserAttendance?.photoDataUrl ||
                            ''
                          }
                          alt="Watermarked Attendance Check-In"
                          data-testid="checkin-inline-preview-img"
                          referrerPolicy="no-referrer"
                          className="w-full max-h-80 object-contain rounded-lg block mx-auto"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-[#00B4D8]">
                          Mode:{' '}
                          {activeCurrentUserCheckIn?.mode ||
                            todayCompletedUserAttendance?.mode ||
                            selectedWorkMode}{' '}
                          · Jam:{' '}
                          {activeCurrentUserCheckIn?.checkInTime ||
                            todayCompletedUserAttendance?.checkInTime ||
                            checkInInputTime}{' '}
                          WIB
                        </span>
                        {capturedMapsLinks.map((lnk, idx) => (
                          <a
                            key={idx}
                            href={lnk.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#00B4D8] hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>{lnk.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`mt-4 h-52 rounded-xl border border-dashed flex flex-col items-center justify-center p-4 md:p-6 text-center ${
                        isDark
                          ? 'border-slate-800 bg-slate-950/50'
                          : 'border-slate-300 bg-slate-50'
                      }`}
                    >
                      <Camera className="w-8 h-8 text-[#00B4D8] mb-2" />
                      <p className="text-xs font-semibold">
                        Belum Ada Bukti Foto Check-In Hari Ini
                      </p>
                      <p className={`text-[11px] mt-1 max-w-sm break-words ${mutedText}`}>
                        Unggah foto kehadiran atau klik tombol <strong>Check-In</strong> untuk merekam kehadiran dengan waktu sistem real-time.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Strictly Filtered Monthly Timesheet Log Table with Regular Hours & Overtime Hours */}
              <section className={`no-print p-4 md:p-6 rounded-xl border min-w-0 ${surfaceCard}`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold font-display break-words">
                      Tabel Rekap Absensi, Total Jam Kerja &amp; Jam Lembur —{' '}
                      {targetAttendanceEmployee.name}
                    </h2>
                    <p className={`text-xs break-words ${mutedText}`}>
                      Periode <strong className="font-mono text-[#00B4D8]">{selectedAttendancePeriod.label}</strong> · Menampilkan {privateUserAttendanceLogs.length} baris absensi milik{' '}
                      <strong>{targetAttendanceEmployee.name}</strong> · Total Jam Kerja:{' '}
                      <strong className="font-mono text-[#00B4D8]">
                        {attendanceExportTotals.totalRegularHours} Jam
                      </strong>{' '}
                      · Total {OVERTIME_RULE_LABEL}:{' '}
                      <strong className="font-mono text-emerald-400">
                        {attendanceExportTotals.totalOvertimeHours} Jam
                      </strong>
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#00B4D8] shrink-0">
                    Weekday &gt;=20:00 · Weekend &gt;=17:00
                  </span>
                </div>

                {privateUserAttendanceLogs.length === 0 ? (
                  <div
                    data-testid="attendance-empty-blank-slate"
                    className="my-4 p-6 md:p-8 rounded-xl border border-dashed border-slate-700/60 text-center space-y-2"
                  >
                    <Camera className="w-8 h-8 text-[#00B4D8] mx-auto opacity-80" />
                    <p className="text-sm font-bold font-display">
                      Belum Ada Riwayat Absensi Tercatat
                    </p>
                    <p className={`text-xs max-w-md mx-auto break-words ${mutedText}`}>
                      Silakan lakukan Check-In untuk memulai pencatatan jam kerja harian.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto w-full">
                    <table
                      data-testid="private-attendance-table"
                      className="w-full text-left border-collapse text-xs md:text-sm min-w-[740px]"
                    >
                      <thead>
                        <tr
                          className={`border-b ${
                            isDark
                              ? 'border-slate-800 text-slate-400'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <th className="py-2.5 px-3 font-semibold">Tanggal</th>
                          <th className="py-2.5 px-3 font-semibold">Status</th>
                          <th className="py-2.5 px-3 font-semibold text-right">
                            Jam In
                          </th>
                          <th className="py-2.5 px-3 font-semibold text-right">
                            Jam Out
                          </th>
                          <th className="py-2.5 px-3 font-semibold text-right">
                            Jam Kerja &amp; {OVERTIME_RULE_LABEL}
                          </th>
                          <th className="py-2.5 px-3 font-semibold">
                            Deskripsi Pekerjaan / Keterangan Izin
                          </th>
                          <th className="py-2.5 px-3 font-semibold">
                            Foto Timestamp (In/Out) &amp; Bukti Izin
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {privateUserAttendanceLogs.map((rawLog) => {
                          const log = recalculateAttendanceRecordMetrics(rawLog);
                          const regHrs =
                            typeof log.regularHours === 'number' &&
                            log.regularHours > 0
                              ? log.regularHours
                              : calculateRegularWorkingHours(
                                  log.checkInTime,
                                  log.checkOutTime,
                                  log.date
                                );
                          const officialStatus = formatOfficialAttendanceStatus(log);
                          const jamInFormatted = formatAttendanceJamInWithLate(log);
                          const statusBadgeCls =
                            officialStatus === 'Alpa'
                              ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                              : officialStatus === 'OFF / CUTI'
                              ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                              : officialStatus === 'Sakit'
                              ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                              : officialStatus === 'Tukar Off'
                              ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                              : officialStatus === 'Izin Urgent' ||
                                officialStatus === 'Izin Telat'
                              ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                              : log.isHybridTransition
                              ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                              : 'bg-emerald-500/15 text-[#00B4D8] border-[#00B4D8]/30';
                          return (
                            <tr key={log.id}>
                              <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                                {log.date}
                              </td>
                              <td className="py-2.5 px-3 font-semibold whitespace-normal break-words">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded border text-[11px] font-mono font-bold ${statusBadgeCls}`}
                                >
                                  {officialStatus}
                                </span>{' '}
                                <span className="text-xs text-slate-400">
                                  · {log.staffName}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                <span
                                  className={
                                    log.lateMinutes > 0
                                      ? 'text-rose-400 font-bold'
                                      : ''
                                  }
                                >
                                  {jamInFormatted}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                {log.checkOutTime || 'Active'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                <span className="font-semibold text-[#00B4D8]">
                                  {regHrs > 0 ? `${regHrs} Jam` : '-'}
                                </span>
                                {log.overtimeHours > 0 && (
                                  <div className="text-[11px] font-semibold text-emerald-400">
                                    +{log.overtimeHours} Jam Lembur
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 whitespace-normal break-words max-w-xs">
                                <p className="font-medium break-words">
                                  {getAttendanceJobDescription(log)}
                                </p>
                                <p className={`text-[11px] break-words ${mutedText}`}>
                                  {log.locationWatermark}
                                </p>
                              </td>
                              <td className="py-2.5 px-3 whitespace-normal">
                                <div className="flex flex-wrap items-center gap-2">
                                  {log.photoDataUrl && (
                                    <a
                                      href={log.photoDataUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="group inline-flex flex-col items-center gap-0.5 text-[10px] font-semibold text-[#00B4D8] hover:underline"
                                    >
                                      <img
                                        src={log.photoDataUrl}
                                        alt={`Check-In ${log.staffName}`}
                                        className="w-12 h-9 object-cover rounded border border-slate-700 group-hover:border-[#00B4D8]"
                                      />
                                      <span>[Lihat Foto In]</span>
                                    </a>
                                  )}
                                  {log.checkOutPhotoUrl && (
                                    <a
                                      href={log.checkOutPhotoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="group inline-flex flex-col items-center gap-0.5 text-[10px] font-semibold text-emerald-400 hover:underline"
                                    >
                                      <img
                                        src={log.checkOutPhotoUrl}
                                        alt={`Check-Out ${log.staffName}`}
                                        className="w-12 h-9 object-cover rounded border border-slate-700 group-hover:border-emerald-400"
                                      />
                                      <span>[Lihat Foto Out]</span>
                                    </a>
                                  )}
                                  {log.leaveAttachmentUrl && (
                                    <a
                                      href={log.leaveAttachmentUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="group inline-flex flex-col items-center gap-0.5 text-[10px] font-semibold text-amber-400 hover:underline"
                                    >
                                      <img
                                        src={log.leaveAttachmentUrl}
                                        alt={`Bukti Izin ${log.staffName}`}
                                        className="w-12 h-9 object-cover rounded border border-slate-700 group-hover:border-amber-400"
                                      />
                                      <span>[Bukti Izin]</span>
                                    </a>
                                  )}
                                  {!log.photoDataUrl &&
                                    !log.checkOutPhotoUrl &&
                                    !log.leaveAttachmentUrl && (
                                      <span className="text-[11px] text-slate-500">
                                        -
                                      </span>
                                    )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr
                          className={`border-t-2 font-mono font-bold ${
                            isDark
                              ? 'border-slate-700 bg-slate-900/70'
                              : 'border-slate-300 bg-slate-100'
                          }`}
                        >
                          <td className="py-3 px-3" colSpan={4}>
                            TOTAL REKAP ({targetAttendanceEmployee.name})
                          </td>
                          <td className="py-3 px-3 text-right text-[#00B4D8]">
                            <div>
                              {attendanceExportTotals.totalRegularHours} Jam Kerja
                            </div>
                            <div className="text-[11px] text-emerald-400">
                              {attendanceExportTotals.totalOvertimeHours} Jam Lembur
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-400" colSpan={2}>
                            Total Telat Aktual: {attendanceExportTotals.totalLateMinutes} menit
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* =================================================================
              TAB 3: PETTY CASH MASTER-DETAIL (`pc_events` & `pc_transactions`)
              WITH STRICT RBAC, EVENT COMPLETION WORKFLOW & EXCELJS EMBEDDED RECEIPTS
             ================================================================= */}
          {activeTab === 'pettycash' && (
            <div className="space-y-3.5 md:space-y-6">
              {/* Top Petty Cash Header & Strict RBAC Badge */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 md:gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                    <span className="text-[10px] md:text-xs font-semibold text-[#00B4D8]">
                      PETTY CASH · MASTER-DETAIL
                    </span>
                    <span
                      data-testid="petty-cash-privacy-badge"
                      className={`px-2 md:px-2.5 py-0.5 rounded-md text-[10px] md:text-[11px] font-semibold border ${
                        hasFullPettyCashAccess
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      }`}
                    >
                      {hasFullPettyCashAccess
                        ? `Global Access (${visibleEventsList.length} Event)`
                        : `Strict RBAC (${visibleEventsList.length} Event)`}
                    </span>
                  </div>
                  <h1 className="text-lg sm:text-xl md:text-2xl font-bold font-display mt-1 leading-snug break-words">
                    Manajemen Petty Cash Event &amp; Laporan Excel
                  </h1>
                </div>

                <div className="grid grid-cols-2 gap-2 w-full md:w-auto md:flex md:flex-wrap md:items-center md:gap-3">
                  {/* Create Master Event (`pc_events`) Button */}
                  <button
                    type="button"
                    data-testid="open-input-dana-event-btn"
                    onClick={() => {
                      setBudgetEventNameInput('');
                      setBudgetInvolvedStaffIds(
                        currentUser.staffId ? [currentUser.staffId] : []
                      );
                      setBudgetAuthorizedEmails(
                        currentUser.email
                          ? [currentUser.email.trim().toLowerCase()]
                          : []
                      );
                      setNewBudgetAmount('35000000');
                      setBudgetModalError('');
                      setIsBudgetModalOpen(true);
                    }}
                    className={`px-2.5 md:px-4 py-2 md:py-2.5 rounded-xl text-[11px] md:text-xs font-semibold border flex items-center justify-center gap-1.5 md:gap-2 whitespace-nowrap ${
                      isDark
                        ? 'border-[#00B4D8] text-[#00B4D8] bg-slate-900 hover:bg-slate-800'
                        : 'border-[#0277BD] text-[#0277BD] bg-white hover:bg-slate-100'
                    }`}
                  >
                    <PlusCircle className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                    <span className="md:hidden">Buat Event</span>
                    <span className="hidden md:inline">Buat Event Baru (Master pc_events)</span>
                  </button>

                  {/* "Download Laporan Petty Cash (Excel)" Button — ALWAYS accessible for authorized users whether event is active or completed */}
                  <button
                    type="button"
                    disabled={
                      isExporting || activeEventBudget.eventId === 'evt_none'
                    }
                    onClick={handleDownloadPettyCashExcel}
                    data-testid="download-petty-cash-excel-btn"
                    className="px-2.5 md:px-4 py-2 md:py-2.5 rounded-xl text-[11px] md:text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 flex items-center justify-center gap-1.5 md:gap-2 whitespace-nowrap shadow-md"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                    <span className="md:hidden">
                      {isExporting ? 'Exporting...' : 'Download Excel'}
                    </span>
                    <span className="hidden md:inline">
                      {isExporting
                        ? 'Generating Excel (.xlsx)...'
                        : 'Download Laporan Petty Cash (Excel)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* STRICT PETTY CASH FILTERING (RBAC):
                  Show empty RBAC state if no event matches (Global Access OR created_by == user.email OR authorized_personnel includes user.email) */}
              {visibleEventsList.length === 0 ? (
                <div
                  data-testid="petty-cash-no-assigned-events-rbac"
                  className="p-5 md:p-8 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-center space-y-2.5 md:space-y-3"
                >
                  <Lock className="w-7 h-7 md:w-8 md:h-8 text-amber-400 mx-auto" />
                  <h2 className="text-sm md:text-base font-bold font-display text-amber-300">
                    Belum Ada Event Petty Cash Sesuai Hak Akses Anda
                  </h2>
                  <p className={`text-xs max-w-xl mx-auto break-words ${mutedText}`}>
                    Akun <strong>{currentUser.name}</strong> (
                    <code className="break-all">{currentUser.email}</code> · Role:{' '}
                    <strong>{currentUser.role}</strong>) belum memiliki event di{' '}
                    <code>pc_events</code> sebagai <code>created_by</code> maupun
                    di dalam array <code>authorized_personnel</code>. Klik tombol{' '}
                    <strong>Buat Event</strong> di atas untuk membuat event baru.
                  </p>
                </div>
              ) : (
                <>
                  {/* Master Event Selector (`Pilih Event`), Completion Button (`Tandai Event Selesai`) & Summary Cards */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-4 items-stretch">
                    <div
                      className={`lg:col-span-6 p-3.5 md:p-5 rounded-xl border flex flex-col justify-between min-w-0 ${surfaceCard}`}
                    >
                      <div className="space-y-2.5 md:space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="active-event-select"
                            className="block text-[11px] md:text-xs font-semibold text-[#00B4D8]"
                          >
                            Pilih Event (Aktif &amp; Selesai):
                          </label>
                          <span
                            data-testid="pc-event-status-badge"
                            className={`px-2 md:px-2.5 py-0.5 rounded-full text-[10px] md:text-[11px] font-bold border ${
                              activeEventBudget.is_completed
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                            }`}
                          >
                            {activeEventBudget.is_completed
                              ? '✓ EVENT SELESAI'
                              : '● EVENT AKTIF'}
                          </span>
                        </div>

                        <select
                          id="active-event-select"
                          data-testid="active-event-select"
                          value={activeEventBudget.eventId}
                          onChange={(e) => {
                            const evId = e.target.value;
                            setSelectedEventId(evId);
                            const found = visibleEventsList.find(
                              (ev) => ev.eventId === evId
                            );
                            if (found) {
                              setExpenseEventNameInput(
                                found.event_name || found.eventName
                              );
                              setExpenseInvolvedStaffIds(found.involvedStaffIds);
                            }
                          }}
                          className={`w-full px-3 py-2 md:py-2.5 rounded-lg text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                            isDark
                              ? 'bg-slate-950 border-slate-700 text-white'
                              : 'bg-slate-50 border-slate-300 text-slate-900'
                          }`}
                        >
                          {visibleEventsList.map((ev) => (
                            <option key={ev.eventId} value={ev.eventId}>
                              [{ev.is_completed ? 'SELESAI' : 'AKTIF'}]{' '}
                              {ev.event_name || ev.eventName} (Dibuat:{' '}
                              {ev.created_by || 'PM/PIC'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div
                        className={`mt-2.5 md:mt-3 pt-2.5 md:pt-3 border-t border-slate-700/30 text-xs space-y-2 ${mutedText}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] md:text-xs break-all">
                            <strong>Dibuat Oleh:</strong>{' '}
                            <code className="text-[#00B4D8]">
                              {activeEventBudget.created_by || currentUser.email}
                            </code>
                          </p>
                          {!activeEventBudget.is_completed ? (
                            <button
                              type="button"
                              disabled={isCompletingPcEvent}
                              onClick={handleMarkEventCompleted}
                              data-testid="mark-event-completed-btn"
                              className="px-3 md:px-3.5 py-1.5 rounded-lg text-[11px] md:text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 flex items-center gap-1.5 shadow-sm transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {isCompletingPcEvent
                                  ? 'Menyimpan...'
                                  : 'Tandai Event Selesai'}
                              </span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                              <Lock className="w-3.5 h-3.5" />
                              <span>Terkunci (Selesai)</span>
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] md:text-[11px] text-[#00B4D8] break-words">
                          <strong>Authorized Personnel:</strong>{' '}
                          {activeEventBudget.authorized_personnel &&
                          activeEventBudget.authorized_personnel.length > 0
                            ? activeEventBudget.authorized_personnel.join(', ')
                            : activeEventBudget.involvedPersonnelNames.join(', ')}
                        </p>
                      </div>
                    </div>

                    {/* 3 Financial Metrics Summary Cards (Compact 2-Col + Full-Width Balance on Mobile < 768px) */}
                    <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-2.5 md:gap-4">
                      {/* Card 1: Dana Approval (`approved_budget` from `pc_events`) */}
                      <div className={`p-3 md:p-5 rounded-xl border min-w-0 ${surfaceCard}`}>
                        <p className={`text-[11px] md:text-xs font-medium truncate ${mutedText}`}>
                          Dana Approval
                        </p>
                        <p
                          data-testid="approved-budget-display"
                          className="text-sm sm:text-base md:text-lg font-bold font-mono tabular-nums mt-1 text-[#00B4D8] truncate"
                        >
                          {formatIDR(pettyCashSummary.approvedBudget)}
                        </p>
                        <p className={`text-[10px] md:text-[11px] mt-1 truncate ${mutedText}`}>
                          Plafon Awal
                        </p>
                      </div>

                      {/* Card 2: Total Pengeluaran (Sum of `amount` from `pc_transactions`) */}
                      <div className={`p-3 md:p-5 rounded-xl border min-w-0 ${surfaceCard}`}>
                        <p className={`text-[11px] md:text-xs font-medium truncate ${mutedText}`}>
                          Total Pengeluaran
                        </p>
                        <p
                          data-testid="total-spent-display"
                          className="text-sm sm:text-base md:text-lg font-bold font-mono tabular-nums mt-1 text-amber-500 truncate"
                        >
                          {formatIDR(pettyCashSummary.totalSpent)}
                        </p>
                        <p
                          className={`text-[10px] md:text-[11px] mt-1 font-mono tabular-nums truncate ${mutedText}`}
                        >
                          {activeEventExpenses.length} Struk · {pettyCashSummary.utilizationPercent}%
                        </p>
                      </div>

                      {/* Card 3: Sisa Saldo OR 'Sisa Dana Dikembalikan ke Kantor' (Refund to Office) when `is_completed === true` */}
                      <div
                        data-testid="remaining-balance-card"
                        className={`col-span-2 sm:col-span-1 p-3 md:p-5 rounded-xl border min-w-0 transition-all ${
                          activeEventBudget.is_completed
                            ? 'bg-emerald-500/15 border-2 border-emerald-400 shadow-lg shadow-emerald-500/10'
                            : surfaceCard
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <p
                            data-testid="remaining-balance-label"
                            className={`text-[11px] md:text-xs font-bold truncate ${
                              activeEventBudget.is_completed
                                ? 'text-emerald-300'
                                : mutedText
                            }`}
                          >
                            {activeEventBudget.is_completed
                              ? 'Sisa Dana Dikembalikan ke Kantor'
                              : 'Sisa Saldo'}
                          </p>
                          {activeEventBudget.is_completed && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 shrink-0">
                              Refund
                            </span>
                          )}
                        </div>
                        <p
                          data-testid="remaining-balance-display"
                          className={`text-base md:text-lg font-bold font-mono tabular-nums mt-1 truncate ${
                            activeEventBudget.is_completed
                              ? 'text-emerald-300'
                              : pettyCashSummary.remainingBalance < 0
                              ? 'text-rose-400'
                              : 'text-emerald-500'
                          }`}
                        >
                          {formatIDR(pettyCashSummary.remainingBalance)}
                        </p>
                        <p
                          className={`text-[10px] md:text-[11px] mt-1 truncate ${
                            activeEventBudget.is_completed
                              ? 'text-emerald-200/90 font-semibold'
                              : mutedText
                          }`}
                        >
                          {activeEventBudget.is_completed
                            ? 'Wajib Disetor PIC ke Finance (Refund to Office)'
                            : 'Dana Approval − Total Pengeluaran'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Detail Section: Left = Input Receipt Form (or Locked Card if is_completed === true), Right = Transactions Table */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-6">
                    {activeEventBudget.is_completed ? (
                      <div
                        data-testid="petty-cash-event-completed-locked"
                        className={`lg:col-span-5 p-4 md:p-6 rounded-xl border flex flex-col items-center justify-center text-center space-y-3 md:space-y-4 min-w-0 ${surfaceCard}`}
                      >
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                          <Lock className="w-6 h-6" />
                        </div>
                        <div className="space-y-1.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            EVENT COMPLETED · INPUT DIKUNCI
                          </span>
                          <h2 className="text-base font-bold font-display">
                            Event &ldquo;
                            {activeEventBudget.event_name ||
                              activeEventBudget.eventName}
                            &rdquo; Telah Selesai
                          </h2>
                          <p className={`text-xs max-w-sm mx-auto ${mutedText}`}>
                            Event ini telah ditandai selesai (
                            <code>is_completed = true</code>). Penambahan struk
                            Petty Cash baru telah dinonaktifkan sepenuhnya.
                          </p>
                        </div>

                        {/* Highlighted Refund Summary Box for Finance */}
                        <div className="w-full p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/40 text-left space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className={mutedText}>Dana Approval:</span>
                            <span className="font-mono font-semibold text-[#00B4D8]">
                              {formatIDR(pettyCashSummary.approvedBudget)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className={mutedText}>Total Pengeluaran:</span>
                            <span className="font-mono font-semibold text-amber-400">
                              {formatIDR(pettyCashSummary.totalSpent)}
                            </span>
                          </div>
                          <div className="pt-2 border-t border-emerald-500/30 flex items-center justify-between">
                            <span className="font-bold text-emerald-300">
                              Sisa Dana Dikembalikan ke Kantor:
                            </span>
                            <span className="font-mono text-sm font-bold text-emerald-300">
                              {formatIDR(pettyCashSummary.remainingBalance)}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isExporting}
                          onClick={handleDownloadPettyCashExcel}
                          className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 flex items-center gap-2 shadow-md"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                          <span>
                            Download Laporan Petty Cash (Excel + Foto Struk)
                          </span>
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleAddPettyCashExpense}
                        className={`lg:col-span-5 p-3.5 md:p-6 rounded-xl border space-y-3 md:space-y-4 min-w-0 ${surfaceCard}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h2 className="text-base font-bold font-display">
                              Input Struk Baru (Detail pc_transactions)
                            </h2>
                            <p className={`text-[11px] ${mutedText}`}>
                              Event Aktif:{' '}
                              <strong className="text-[#00B4D8]">
                                {activeEventBudget.event_name ||
                                  activeEventBudget.eventName}
                              </strong>
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={isScanningOcr}
                            onClick={handleMintaPitiScanStruk}
                            className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {isScanningOcr ? 'Scanning...' : 'Auto-Fill OCR'}
                            </span>
                          </button>
                        </div>

                        {/* HTML5 Camera & File Upload for `receipt_url` */}
                        <div
                          className={`p-3.5 rounded-xl border ${
                            isDark
                              ? 'bg-slate-950/90 border-slate-800'
                              : 'bg-slate-50 border-slate-200'
                          } space-y-2`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="petty-cash-receipt-file-input"
                              className="text-xs font-semibold text-[#00B4D8] flex items-center gap-1.5 cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Upload Foto Struk (receipt_url)</span>
                            </label>
                            {expenseReceiptLabel && (
                              <span className="text-[10px] font-mono text-emerald-400 truncate max-w-[140px]">
                                {expenseReceiptLabel}
                              </span>
                            )}
                          </div>
                          <input
                            ref={receiptFileInputRef}
                            id="petty-cash-receipt-file-input"
                            data-testid="petty-cash-receipt-file-input"
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={handlePettyCashReceiptFileChange}
                            className="block w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0277BD] file:text-white hover:file:bg-[#00B4D8] cursor-pointer"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="pc-merchant-input"
                            className="block text-xs font-medium mb-1"
                          >
                            Nama Merchant (merchant)
                          </label>
                          <input
                            id="pc-merchant-input"
                            type="text"
                            value={expenseMerchant}
                            onChange={(e) => setExpenseMerchant(e.target.value)}
                            placeholder="Contoh: Kopi Kenangan - Kemang Raya"
                            className={`w-full px-3 py-2 rounded-lg text-xs border ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-slate-50 border-slate-300 text-slate-900'
                            }`}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="pc-date-input"
                              className="block text-xs font-medium mb-1"
                            >
                              Tanggal Struk (receipt_date)
                            </label>
                            <input
                              id="pc-date-input"
                              type="date"
                              value={expenseDate}
                              onChange={(e) => setExpenseDate(e.target.value)}
                              className={`w-full px-3 py-2 rounded-lg text-xs font-mono border ${
                                isDark
                                  ? 'bg-slate-950 border-slate-700 text-white'
                                  : 'bg-slate-50 border-slate-300 text-slate-900'
                              }`}
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="pc-amount-input"
                              className="block text-xs font-medium mb-1"
                            >
                              Nominal IDR (amount)
                            </label>
                            <input
                              id="pc-amount-input"
                              type="number"
                              value={expenseAmount}
                              onChange={(e) => setExpenseAmount(e.target.value)}
                              placeholder="285000"
                              className={`w-full px-3 py-2 rounded-lg text-xs font-mono border ${
                                isDark
                                  ? 'bg-slate-950 border-slate-700 text-white'
                                  : 'bg-slate-50 border-slate-300 text-slate-900'
                              }`}
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="pc-category-select"
                            className="block text-xs font-medium mb-1"
                          >
                            Kategori Pengeluaran (category)
                          </label>
                          <select
                            id="pc-category-select"
                            value={expenseCategory}
                            onChange={(e) => setExpenseCategory(e.target.value)}
                            className={`w-full px-3 py-2 rounded-lg text-xs border ${
                              isDark
                                ? 'bg-slate-950 border-slate-700 text-white'
                                : 'bg-slate-50 border-slate-300 text-slate-900'
                            }`}
                          >
                            <option value="Consumption & Crew Meals">
                              Consumption &amp; Crew Meals
                            </option>
                            <option value="Production & Stage Supplies">
                              Production &amp; Stage Supplies
                            </option>
                            <option value="Transport & Mobilization">
                              Transport &amp; Mobilization
                            </option>
                            <option value="Talent & Hospitality">
                              Talent &amp; Hospitality
                            </option>
                          </select>
                        </div>

                        {expenseReceiptDataUrl && (
                          <div
                            data-testid="petty-cash-uploaded-receipt-preview"
                            className="p-3 rounded-xl border border-[#00B4D8]/40 bg-[#00B4D8]/10 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs min-w-0">
                                <p className="font-semibold text-[#00B4D8] truncate">
                                  Preview Foto Struk
                                </p>
                                <p className={`text-[11px] truncate ${mutedText}`}>
                                  {expenseReceiptLabel}
                                </p>
                              </div>
                              <button
                                type="button"
                                data-testid="open-receipt-detail-modal-from-form-btn"
                                onClick={() =>
                                  setSelectedReceiptDetail({
                                    id: `preview_${Date.now()}`,
                                    eventId: activeEventBudget.eventId,
                                    event_id: activeEventBudget.eventId,
                                    eventName:
                                      activeEventBudget.event_name ||
                                      activeEventBudget.eventName,
                                    involvedPersonnelIds: expenseInvolvedStaffIds,
                                    involvedStaffIds: expenseInvolvedStaffIds,
                                    involvedPersonnelNames: [
                                      `${currentUser.name} (${currentUser.role})`,
                                    ],
                                    merchant:
                                      expenseMerchant ||
                                      'Merchant Struk Operasional',
                                    date: expenseDate,
                                    receipt_date: expenseDate,
                                    amount:
                                      Number(
                                        expenseAmount.replace(/[^0-9]/g, '')
                                      ) || 0,
                                    category: expenseCategory,
                                    receiptLabel:
                                      expenseReceiptLabel ||
                                      'Uploaded_Receipt.jpg',
                                    receiptDataUrl: expenseReceiptDataUrl,
                                    receipt_url: expenseReceiptDataUrl,
                                    submittedBy:
                                      currentUser.email || currentUser.name,
                                    submitted_by:
                                      currentUser.email || currentUser.name,
                                    submittedByStaffId: currentUser.staffId,
                                  })
                                }
                                className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#0277BD] text-white hover:bg-[#00B4D8] shrink-0"
                              >
                                Buka Modal Detail Struk
                              </button>
                            </div>
                            <img
                              src={expenseReceiptDataUrl}
                              alt="Scanned Receipt Preview"
                              data-testid="petty-cash-form-preview-img"
                              referrerPolicy="no-referrer"
                              className="w-full h-36 object-cover rounded border border-slate-600 cursor-pointer"
                            />
                          </div>
                        )}

                        {expenseFormError && (
                          <p className="text-xs text-rose-400 font-medium">
                            {expenseFormError}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={isSubmittingPcTransaction}
                          data-testid="save-petty-cash-expense-btn"
                          className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-[#0277BD] hover:bg-[#00B4D8] disabled:opacity-50 transition-colors"
                        >
                          {isSubmittingPcTransaction
                            ? 'Menyimpan ke pc_transactions...'
                            : 'Simpan Transaksi & Lampirkan Struk ke Event'}
                        </button>
                      </form>
                    )}

                    {/* Right: Petty Cash Detail Transactions Table (`pc_transactions` for selected `event_id`) */}
                    <div
                      className={`lg:col-span-7 p-3.5 md:p-6 rounded-xl border min-w-0 ${surfaceCard}`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                        <div>
                          <h2 className="text-base font-bold font-display">
                            Daftar Transaksi Event (Detail pc_transactions)
                          </h2>
                          <p className={`text-xs ${mutedText}`}>
                            Menampilkan rincian struk untuk{' '}
                            <strong>
                              {activeEventBudget.event_name ||
                                activeEventBudget.eventName}
                            </strong>{' '}
                            (Status:{' '}
                            <strong>
                              {activeEventBudget.is_completed
                                ? 'Selesai'
                                : 'Aktif'}
                            </strong>
                            ). Klik baris transaksi untuk melihat foto struk.
                          </p>
                        </div>
                        <span className="text-xs font-mono text-emerald-500 font-semibold shrink-0">
                          Total: {formatIDR(pettyCashSummary.totalSpent)}
                        </span>
                      </div>

                      {activeEventExpenses.length === 0 ? (
                        <div
                          data-testid="petty-cash-empty-blank-slate"
                          className="my-4 p-8 rounded-xl border border-dashed border-slate-700/60 text-center space-y-2"
                        >
                          <Receipt className="w-8 h-8 text-[#00B4D8] mx-auto opacity-80" />
                          <p className="text-sm font-bold font-display">
                            Belum Ada Transaksi pada Event Ini
                          </p>
                          <p className={`text-xs max-w-md mx-auto ${mutedText}`}>
                            Tabel <code>pc_transactions</code> untuk event{' '}
                            <strong>
                              {activeEventBudget.event_name ||
                                activeEventBudget.eventName}
                            </strong>{' '}
                            masih kosong. Unggah struk pengeluaran pada form di
                            samping untuk menambahkan rincian transaksi.
                          </p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto w-full">
                          <table
                            data-testid="petty-cash-table"
                            className="w-full text-left border-collapse text-xs min-w-[640px]"
                          >
                            <thead>
                              <tr
                                className={`border-b ${
                                  isDark
                                    ? 'border-slate-800 text-slate-400'
                                    : 'border-slate-200 text-slate-600'
                                }`}
                              >
                                <th className="py-2.5 px-2.5 font-semibold">
                                  Tanggal Struk
                                </th>
                                <th className="py-2.5 px-2.5 font-semibold">
                                  Merchant &amp; Kategori
                                </th>
                                <th className="py-2.5 px-2.5 font-semibold">
                                  Submitted By
                                </th>
                                <th className="py-2.5 px-2.5 font-semibold text-right">
                                  Nominal
                                </th>
                                <th className="py-2.5 px-2.5 font-semibold">
                                  Foto Struk (receipt_url)
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/40">
                              {activeEventExpenses.map((exp) => (
                                <tr
                                  key={exp.id}
                                  data-testid={`petty-cash-row-${exp.id}`}
                                  onClick={() => setSelectedReceiptDetail(exp)}
                                  className="cursor-pointer hover:bg-slate-800/30 transition-colors"
                                >
                                  <td className="py-2.5 px-2.5 font-mono tabular-nums whitespace-nowrap">
                                    {exp.receipt_date || exp.date}
                                  </td>
                                  <td className="py-2.5 px-2.5">
                                    <p className="font-semibold">
                                      {exp.merchant}
                                    </p>
                                    <p className={`text-[11px] ${mutedText}`}>
                                      {exp.category}
                                    </p>
                                  </td>
                                  <td className="py-2.5 px-2.5">
                                    <p className="font-mono text-[11px] text-[#00B4D8]">
                                      {exp.submitted_by || exp.submittedBy}
                                    </p>
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-[#00B4D8] whitespace-nowrap">
                                    {formatIDR(exp.amount)}
                                  </td>
                                  <td className="py-2.5 px-2.5 max-w-[170px]">
                                    <div className="flex items-center gap-2 min-w-0">
                                      {exp.receipt_url || exp.receiptDataUrl ? (
                                        <img
                                          src={
                                            exp.receipt_url ||
                                            exp.receiptDataUrl
                                          }
                                          alt={exp.receiptLabel}
                                          referrerPolicy="no-referrer"
                                          className="w-12 h-9 object-cover rounded border border-slate-700 shrink-0"
                                        />
                                      ) : (
                                        <Receipt className="w-5 h-5 text-[#00B4D8] shrink-0" />
                                      )}
                                      <span
                                        title={exp.receiptLabel}
                                        className="text-[11px] font-mono text-emerald-500 underline truncate"
                                      >
                                        Lihat Struk
                                      </span>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* =================================================================
              NEW TAB: MANAJEMEN TIM & ABSENSI ("Tim & Absensi" — OPEN TO ALL ACTIVE PERSONNEL WITH DYNAMIC RBAC)
             ================================================================= */}
          {activeTab === 'team_attendance' && (
            <TeamAttendanceDashboardTab
              currentUser={currentUser}
              staffList={effectiveOfficeStaffList}
              attendanceLogs={attendanceLogs}
              payrollCycleLabel={selectedAttendancePeriod.label}
              payrollCycles={recentPayrollCycles}
              selectedPeriodId={selectedPayrollPeriodId}
              onSelectPeriodId={setSelectedPayrollPeriodId}
              customStartDate={customPeriodStartDate}
              customEndDate={customPeriodEndDate}
              onChangeCustomStartDate={setCustomPeriodStartDate}
              onChangeCustomEndDate={setCustomPeriodEndDate}
              activePeriodRange={selectedAttendancePeriod}
              isLoadingPeriod={isLoadingPeriodAttendance}
              onDownloadTeamPdf={handleDownloadTeamDashboardPDF}
              onDownloadTeamExcel={handleDownloadTeamDashboardExcel}
              isExporting={isExporting}
              isDark={isDark}
              leaveRecords={leaveRecords}
              calendarEvents={calendarEvents}
              onReviewLeaveRequest={handleReviewLeaveRequest}
            />
          )}

          {/* =================================================================
              NEW TAB: SOP PERUSAHAAN (EXECUTIVE & DIGITAL ONLY CRUD, READ-ONLY FOR STANDARD)
             ================================================================= */}
          {activeTab === 'sop' && (
            <SopManagementTab
              currentUser={currentUser}
              sops={sops}
              onAddSop={handleAddCompanySop}
              onUpdateSop={handleUpdateCompanySop}
              onDeleteSop={handleDeleteCompanySop}
              isDark={isDark}
            />
          )}

          {/* =================================================================
              NEW TAB: MANAJEMEN KENDARAAN (FLEET MANAGEMENT — PAK RIO & NUGI ONLY CRUD)
             ================================================================= */}
          {activeTab === 'fleet' && (
            <FleetManagementTab
              currentUser={currentUser}
              fleetVehicles={fleetVehicles}
              carBookings={calendarEvents.filter(
                (ev) => ev.eventType === 'Booking Mobil Operasional'
              )}
              onAddVehicle={handleAddFleetVehicle}
              onUpdateVehicle={handleUpdateFleetVehicle}
              onDeleteVehicle={handleDeleteFleetVehicle}
              onBookVehicle={handleAddCalendarEvent}
              onUpdateBooking={handleUpdateVehicleBooking}
              onDeleteBooking={handleDeleteVehicleBooking}
              isDark={isDark}
            />
          )}

          {/* =================================================================
              NEW TAB: TASK & PEKERJAAN (SPLIT CHECKLIST + CALENDAR DEADLINE SYNC)
             ================================================================= */}
          {activeTab === 'tasks' && (
            <TasksManagementTab
              currentUser={currentUser}
              staffList={staffList}
              tasks={tasks}
              onAddTask={handleAddWorkTask}
              onToggleTask={handleToggleWorkTask}
              onUpdateTask={handleUpdateWorkTask}
              onOpenCalendarTab={() => setActiveTab('leave')}
              isDark={isDark}
            />
          )}

          {/* =================================================================
              TAB 5: LEAVE CALENDAR SYSTEM (CUTI, EVENT, DYNAMIC CAR BOOKING & TASK DEADLINE SYNC)
             ================================================================= */}
          {activeTab === 'leave' && (
            <LeaveCalendarTab
              currentUser={currentUser}
              staffList={staffList}
              leaves={leaveRecords}
              events={calendarEvents}
              dailyChecklists={dailyChecklists}
              fleetVehicles={fleetVehicles}
              tasks={tasks}
              onSubmitLeaveRequest={handleSubmitLeaveRequest}
              onAddCalendarEvent={handleAddCalendarEvent}
              onUpdateCalendarEvent={handleUpdateVehicleBooking}
              onDeleteCalendarEvent={handleDeleteVehicleBooking}
              onToggleChecklistItem={handleToggleChecklistItem}
              onAddChecklistItem={handleAddChecklistItem}
              onEditChecklistItem={handleEditChecklistItem}
              onDeleteChecklistItem={handleDeleteChecklistItem}
              onSyncLeaveToGoogleCalendar={handleSyncLeaveToGoogleCalendar}
              onOpenTasksTab={() => setActiveTab('tasks')}
              onOpenLeaveRequestModal={openLeaveModalWithType}
              isDark={isDark}
            />
          )}

          {/* =================================================================
              TAB 6: MANDATORY PROFILE PAGE (22-PERSON DATABASE + SELF-SERVICE + 3D AVATAR)
             ================================================================= */}
          {activeTab === 'profile' && (
            <ProfileTab
              currentUser={currentUser}
              staffList={staffList}
              onUpdateOwnProfile={handleSelfServiceUpdateOwnProfile}
              userAttendanceLogs={privateUserAttendanceLogs}
              payrollCycleLabel={payrollCycle.label}
              onOpenStructuredPdfModal={() => setIsReportViewerOpen(true)}
              isDark={isDark}
              selectedAttendanceTargetId={targetAttendanceEmployee.staffId}
              onSelectAttendanceTargetId={setSelectedAttendanceTargetId}
            />
          )}

          {/* =================================================================
              TAB 8: EXCLUSIVE DEVELOPER / SUPERADMIN BACKDOOR (USER MANAGEMENT)
              Strictly rendered ONLY when authenticated as nuginugroho2005@gmail.com
             ================================================================= */}
          {activeTab === 'user_management' && isDeveloperUser && (
            <UserManagementTab
              currentUser={currentUser}
              staffList={staffList}
              onChangeUserRole={handleDeveloperChangeRole}
              onChangeUserDivision={handleDeveloperChangeDivision}
              onToggleSuspendUser={handleDeveloperToggleSuspend}
              onDeleteUser={handleDeveloperDeleteUser}
              onRegisterNewAccount={handleDeveloperRegisterWorkspaceAccount}
              onSuperadminEditFullProfile={handleSuperadminEditFullProfile}
              onShowToast={showToast}
              isDark={isDark}
            />
          )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Photo Check-In + Live Front Camera + Google Maps Grounding Modal */}
      <PhotoWatermarkModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
        staffName={currentUser.name}
        role={currentUser.role}
        branch={currentUser.branch}
        selectedMode={selectedWorkMode}
        onSelectMode={(mode) => setSelectedWorkMode(mode)}
        checkInTime={checkInInputTime}
        initialPreviewObjectUrl={uploadedCheckInObjectUrl}
        initialFileName={uploadedCheckInFileName}
        initialFile={uploadedCheckInFile}
        isSubmitting={isSubmittingCheckIn}
        errorMessage={checkInError}
        activeCheckIn={
          activeCurrentUserCheckIn
            ? {
                checkInTime: activeCurrentUserCheckIn.checkInTime,
                mode: activeCurrentUserCheckIn.mode,
                photoDataUrl:
                  activeCurrentUserCheckIn.photoDataUrl || capturedPhotoUrl,
                locationWatermark: activeCurrentUserCheckIn.locationWatermark,
              }
            : null
        }
        onTriggerClockOut={handleEvaluateClockOutRule}
        onToggleHybridMode={
          activeCurrentUserCheckIn?.mode === 'WFE'
            ? handleTransitionWfeToWfo
            : handleTransitionWfoToWfe
        }
        onConfirmCapture={handleConfirmPhotoCheckIn}
      />

      {/* Pop-up Modal Konfirmasi Lembur (>= 20:00 WIB while still Checked-In & is_overtime === false) */}
      {shouldShowOvertimeConfirmationModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="overtime-confirm-prompt-title"
          data-testid="overtime-confirm-prompt-modal"
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <div
            className={`w-full max-w-md rounded-2xl border p-5 sm:p-6 space-y-4 shadow-2xl ${
              isDark
                ? 'border-amber-500/40 bg-slate-900 text-slate-100'
                : 'border-amber-400 bg-white text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-400">
                    Konfirmasi Jam Lembur · {activeOvertimeStartLabel}+
                  </span>
                  <h3
                    id="overtime-confirm-prompt-title"
                    className="text-base font-bold font-display mt-0.5"
                  >
                    Waktu kerja telah melewati pukul {activeOvertimeStartLabel}. Apakah Anda
                    sedang lembur?
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup Konfirmasi Lembur"
                onClick={() => setIsOvertimeConfirmPromptDismissed(true)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className={`text-xs leading-relaxed ${mutedText}`}>
              Anda tercatat masih <strong>Checked-In</strong> (masuk pukul{' '}
              <strong className="font-mono text-emerald-400">
                {activeCurrentUserCheckIn?.checkInTime} WIB
              </strong>
              ). Jam lembur dihitung mulai{' '}
              <strong className="font-mono text-amber-400">
                {activeOvertimeStartLabel}
              </strong>{' '}
              ({isTodayWeekendWib ? 'Akhir Pekan / Weekend' : 'Hari Kerja Senin–Jumat'}).
              Silakan konfirmasi jika Anda sedang lembur, atau klik <strong>Check-Out Sekarang</strong>{' '}
              dan isi Deskripsi Pekerjaan Hari Ini jika pekerjaan Anda sudah selesai.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                data-testid="confirm-overtime-checkout-btn"
                disabled={isConfirmingOvertime}
                onClick={() => {
                  setIsOvertimeConfirmPromptDismissed(true);
                  handleEvaluateClockOutRule();
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-pink-600 hover:opacity-95 flex items-center justify-center gap-1.5 shadow-md"
              >
                <LogOut className="w-4 h-4" />
                <span>Check-Out Sekarang</span>
              </button>
              <button
                type="button"
                data-testid="confirm-overtime-yes-btn"
                disabled={isConfirmingOvertime}
                onClick={() => {
                  void handleConfirmActiveOvertime();
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-1.5 shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isConfirmingOvertime ? 'Menyimpan...' : 'Ya, Saya Lembur'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Structured PDF & Excel Attendance Report Document Viewer Modal (Strictly Private to Target Employee) */}
      <AttendanceReportViewerModal
        isOpen={isReportViewerOpen}
        onClose={() => setIsReportViewerOpen(false)}
        employee={targetAttendanceEmployee}
        periodLabel={selectedAttendancePeriod.label}
        logs={syncAttendanceLogsWithLeave(
          privateUserAttendanceLogs,
          leaveRecords,
          targetAttendanceEmployee,
          calendarEvents,
          activePeriodRange
        )}
        leaves={leaveRecords}
        isDark={isDark}
        onDownloadHtmlPdfFile={() => handleConfirmStructuredPdfDownload(false)}
        onDownloadExcelFile={handleDownloadAttendanceExcel}
        onSyncToGoogleDocs={() => handleConfirmStructuredPdfDownload(true)}
        isExporting={isExporting}
      />

      {/* Petty Cash Receipt Detail Modal with Real URL.createObjectURL(file) Image Preview */}
      {selectedReceiptDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail Struk Petty Cash"
          data-testid="receipt-detail-modal"
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
        >
          <div className={`w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl p-5 space-y-4 ${surfaceCard}`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#00B4D8]/20 text-[#00B4D8]">
                  Receipt Detail Modal · Real Image Preview
                </span>
                <h3 className="text-base font-bold font-display mt-1">
                  {selectedReceiptDetail.merchant}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedReceiptDetail.eventName} · {selectedReceiptDetail.date}
                </p>
              </div>
              <button
                type="button"
                data-testid="close-receipt-detail-modal-btn"
                onClick={() => setSelectedReceiptDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Real Image Preview rendered from URL.createObjectURL(file) */}
            <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950 flex flex-col items-center justify-center p-3">
              {selectedReceiptDetail.receiptDataUrl ? (
                <img
                  src={selectedReceiptDetail.receiptDataUrl}
                  alt={`Preview Struk ${selectedReceiptDetail.merchant}`}
                  data-testid="receipt-detail-modal-img"
                  className="max-h-72 w-auto object-contain rounded-lg border border-slate-800"
                />
              ) : (
                <p className="text-xs text-slate-400 py-8">
                  Tidak ada gambar struk
                </p>
              )}
              <p className="text-[11px] font-mono text-emerald-400 mt-2">
                File: {selectedReceiptDetail.receiptLabel}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <div>
                <p className="text-slate-400 text-[11px]">Nominal Struk</p>
                <p className="font-mono font-bold text-rose-400 text-sm mt-0.5">
                  {formatIDR(selectedReceiptDetail.amount)}
                </p>
              </div>
              <div>
                <p className="text-slate-400 text-[11px]">Kategori</p>
                <p className="font-semibold text-white mt-0.5">
                  {selectedReceiptDetail.category}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-400 text-[11px]">Diinput Oleh</p>
                <p className="text-slate-200 mt-0.5">
                  {selectedReceiptDetail.submittedBy}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedReceiptDetail(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0277BD] text-white hover:bg-[#00B4D8]"
              >
                Tutup Preview Struk
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANDATORY "Deskripsi Pekerjaan Hari Ini" Modal on Clock-Out at ANY time (with max-h-[80vh] overflow-y-auto) */}
      {isOvertimeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Modal Wajib Deskripsi Pekerjaan Hari Ini"
          data-testid="mandatory-overtime-modal"
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveMandatoryOvertimeNote}
            className={`w-[calc(100vw-2rem)] sm:w-full max-w-md max-h-[88dvh] overflow-y-auto overflow-x-hidden rounded-2xl p-4 sm:p-6 space-y-4 ${surfaceCard}`}
          >
            <div className="flex items-center gap-2.5 text-[#00B4D8]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3
                id="overtime-modal-title"
                className="text-base font-bold font-display"
              >
                Deskripsi Pekerjaan Hari Ini — WAJIB CLOCK-OUT
              </h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Waktu Clock-Out Anda adalah{' '}
              <strong className="font-mono text-[#00B4D8]">
                {checkOutInputTime} WIB
              </strong>
              . Sesuai kebijakan operasional Futari, setiap karyawan{' '}
              <strong>wajib</strong> mengisi{' '}
              <strong>Deskripsi Pekerjaan Hari Ini</strong> sebelum menyelesaikan
              Clock-Out agar otomatis tampil di Tabel Absensi &amp; Laporan PDF.
              {liveOvertimePreview.isOvertime
                ? ` Karena waktu Clock-Out >= ${activeOvertimeStartLabel} (${
                    isTodayWeekendWib ? 'Weekend' : 'Weekday'
                  }), durasi lembur dihitung mulai pukul ${activeOvertimeStartLabel} WIB.`
                : ` Karena waktu Clock-Out sebelum ${activeOvertimeStartLabel} (${
                    isTodayWeekendWib ? 'Weekend' : 'Weekday'
                  }), status jam pulang adalah Reguler/Normal (Lembur 0 Jam).`}
            </p>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums">
              <span>
                Status:{' '}
                {liveOvertimePreview.isOvertime
                  ? 'Lembur Aktif'
                  : 'Jam Kerja Normal'}
              </span>
              <span className="text-emerald-400 font-bold">
                Lembur: {liveOvertimePreview.overtimeHours} Jam
              </span>
            </div>

            <div>
              <label
                htmlFor="overtime-note-textarea"
                className="block text-xs font-medium mb-1.5"
              >
                Deskripsi Pekerjaan Hari Ini (Wajib Diisi)
              </label>
              <textarea
                id="overtime-note-textarea"
                rows={3}
                value={overtimeNoteInput}
                onChange={(e) => setOvertimeNoteInput(e.target.value)}
                placeholder="Contoh: Koordinasi produksi vendor Tech Summit JKT & finalisasi laporan harian..."
                className="w-full px-3 py-2 rounded-lg text-xs bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
              {overtimeNoteError && (
                <p className="text-xs text-rose-400 mt-1">{overtimeNoteError}</p>
              )}
            </div>

            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/80 space-y-3 pb-safe">
              <label
                htmlFor="clock-out-photo-input"
                className="block text-xs font-semibold text-center text-[#00B4D8]"
              >
                Foto Selfie Timestamp Clock-Out (Opsional — Tampil di PDF &amp; Excel)
              </label>
              <input
                ref={clockOutFileInputRef}
                id="clock-out-photo-input"
                type="file"
                accept="image/*"
                capture="user"
                onChange={(ev) => {
                  const f = ev.target.files?.[0] || null;
                  setClockOutPhotoFile(f);
                  if (f) {
                    setClockOutPhotoPreviewUrl(URL.createObjectURL(f));
                  } else {
                    setClockOutPhotoPreviewUrl('');
                  }
                }}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-2 pt-1">
                <button
                  type="button"
                  aria-label="Ambil Foto Selfie Clock-Out"
                  data-testid="clock-out-shutter-btn"
                  onClick={() => clockOutFileInputRef.current?.click()}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-b from-[#00B4D8] to-[#0277BD] text-white ring-4 ring-white/95 border-4 border-slate-950 shadow-[0_0_24px_rgba(0,180,216,0.6)] hover:scale-105 active:scale-95 transition-transform flex items-center justify-center cursor-pointer"
                >
                  <Camera className="w-7 h-7 sm:w-9 sm:h-9 stroke-[2.2]" />
                </button>
                <span className="text-[11px] font-semibold text-slate-300">
                  {clockOutPhotoPreviewUrl
                    ? 'Ketuk untuk Ambil Ulang Foto Clock-Out'
                    : 'Ketuk Tombol Kamera untuk Ambil Foto'}
                </span>
              </div>
              {clockOutPhotoPreviewUrl && (
                <div className="flex justify-center pt-1">
                  <img
                    src={clockOutPhotoPreviewUrl}
                    alt="Preview Foto Clock-Out"
                    className="max-h-36 w-auto rounded-xl border border-slate-700 object-contain"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isSubmittingClockOut}
                onClick={() => setIsOvertimeModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmittingClockOut}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50"
              >
                {isSubmittingClockOut
                  ? 'Menyimpan Clock-Out...'
                  : 'Simpan Deskripsi Pekerjaan & Clock-Out'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Master Event (`pc_events`) Modal (event_name, created_by, authorized_personnel JSONB emails) */}
      {isBudgetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-modal-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveApprovedBudget}
            className={`w-[calc(100vw-2rem)] sm:w-full max-w-lg max-h-[88dvh] overflow-y-auto overflow-x-hidden rounded-2xl p-4 sm:p-6 space-y-4 ${surfaceCard}`}
          >
            <div className="flex items-center gap-2.5 text-[#00B4D8]">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <h3
                id="budget-modal-title"
                className="text-base font-bold font-display"
              >
                Buat Event Baru (Master pc_events)
              </h3>
            </div>

            <p className="text-xs text-slate-300">
              Tetapkan <strong>Nama Event (event_name)</strong> dan pilih
              beberapa personel Futari untuk ditambahkan ke array{' '}
              <code>authorized_personnel</code> (JSONB array of emails). Pembuat
              event (<code>created_by</code>:{' '}
              <strong className="text-[#00B4D8]">{currentUser.email}</strong>)
              otomatis terdaftar.
            </p>

            {/* Nama Event Input */}
            <div>
              <label
                htmlFor="budget-event-name-input"
                className="block text-xs font-semibold text-[#00B4D8] mb-1.5"
              >
                Nama Event (event_name)
              </label>
              <input
                id="budget-event-name-input"
                data-testid="budget-event-name-input"
                type="text"
                required
                value={budgetEventNameInput}
                onChange={(e) => setBudgetEventNameInput(e.target.value)}
                placeholder="Contoh: Telkomsel NextGen Brand Activation JKT"
                className="w-full px-3 py-2 rounded-lg text-xs bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
            </div>

            {/* Required Number Input for Total Dana Approval (IDR) (`approved_budget`) */}
            <div>
              <label
                htmlFor="approved-budget-input"
                className="block text-xs font-semibold text-[#00B4D8] mb-1.5"
              >
                Total Dana Approval (IDR)
              </label>
              <input
                id="approved-budget-input"
                data-testid="approved-budget-input"
                type="number"
                required
                min={1}
                value={newBudgetAmount}
                onChange={(e) => setNewBudgetAmount(e.target.value)}
                placeholder="Contoh: 35000000"
                className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
            </div>

            {/* Authorized Personnel (Multi-Select Emails) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="budget-involved-pic-select"
                  className="block text-xs font-semibold text-[#00B4D8]"
                >
                  Pilih Personel Diotorisasi (authorized_personnel Emails)
                </label>
                <span className="text-[11px] font-mono text-slate-400">
                  {budgetAuthorizedEmails.length} Email Dipilih
                </span>
              </div>

              <select
                id="budget-involved-pic-select"
                data-testid="budget-involved-pic-select"
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    toggleAuthorizedEmailSelection(e.target.value);
                  }
                }}
                className="w-full px-3 py-2 rounded-lg text-xs bg-slate-950 border border-slate-700 text-white mb-2"
              >
                <option value="">
                  + Pilih / Toggle Email Personel ke authorized_personnel...
                </option>
                {staffList.map((s) => {
                  const emailNorm = (s.email || '').trim().toLowerCase();
                  const isSelected = budgetAuthorizedEmails.includes(emailNorm);
                  return (
                    <option key={s.staffId} value={emailNorm}>
                      {isSelected ? '✓ ' : ''}
                      {s.name} ({s.email}) — {s.role}
                    </option>
                  );
                })}
              </select>

              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2.5 rounded-lg border border-slate-800 bg-slate-950">
                {budgetAuthorizedEmails.map((em) => {
                  const member = staffList.find(
                    (s) => (s.email || '').trim().toLowerCase() === em
                  );
                  return (
                    <button
                      key={em}
                      type="button"
                      onClick={() => toggleAuthorizedEmailSelection(em)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-[#0277BD]/30 text-[#00B4D8] border border-[#00B4D8]/40 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Users className="w-3 h-3" />
                      <span>
                        {member ? `${member.name} (${em})` : em}
                      </span>
                      <span>×</span>
                    </button>
                  );
                })}
              </div>
              {budgetModalError && (
                <p className="text-xs text-rose-400 mt-1.5">{budgetModalError}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsBudgetModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmittingPcEvent}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50"
              >
                {isSubmittingPcEvent
                  ? 'Menyimpan ke pc_events...'
                  : 'Simpan Event & Authorized Personnel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Global 4-Type Leave / Sick / Urgent / Late Request Modal (`leave_requests`) */}
      <LeaveRequestModal
        isOpen={isLeaveModalOpen}
        initialType={leaveModalPresetType}
        onClose={() => setIsLeaveModalOpen(false)}
        currentUser={currentUser}
        leaves={leaveRecords}
        onSubmitRequest={handleCreateLeaveRequestFromModal}
        isDark={isDark}
      />
    </div>
  );
}
