import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  FileDown,
  FileSpreadsheet,
  Clock,
  Search,
  CheckCircle2,
  Building2,
  MapPin,
  Sparkles,
  X,
  Calendar,
  RefreshCw,
  ChevronDown,
} from 'lucide-react';
import {
  StaffMemberRecord,
  AttendanceRecord,
  LeaveRecordItem,
  CalendarEventItem,
  PayrollCycleOption,
  canViewAllAttendance,
  canSelectHistoricalPayrollCycle,
  getRecentPayrollCycles,
  formatCustomDateRangeLabel,
  filterAttendanceLogsByDateRange,
  getTeamDashboardPersonnel,
  buildTeamDashboardExportLogs,
  calculateAttendanceExportTotals,
  calculateRegularWorkingHours,
  recalculateAttendanceRecordMetrics,
  OVERTIME_RULE_LABEL,
  LATE_RULE_SUBTEXT,
  formatRoomDisplayName,
  getGlassSurfaceClasses,
  COMPANY_DIVISIONS,
  syncAttendanceLogsWithLeave,
  applyLeaveProtectionToAttendanceLogs,
  formatOfficialAttendanceStatus,
  formatAttendanceJamInWithLate,
  getAttendanceJobDescription,
  getClockOutVerificationBadgeLabel,
  buildGoogleMapsCoordinateUrl,
  toJakartaDateKey,
} from '../utils/futariLogic';
import { LeaveApprovalPanel } from './LeaveQuotaAndRequestWidgets';
import { AttendanceAuditDetailModal } from './AttendanceAuditDetailModal';

interface TeamAttendanceDashboardTabProps {
  currentUser: StaffMemberRecord;
  staffList: StaffMemberRecord[];
  attendanceLogs: AttendanceRecord[];
  payrollCycleLabel: string;
  payrollCycles?: PayrollCycleOption[];
  selectedPeriodId?: string;
  onSelectPeriodId?: (periodId: string) => void;
  customStartDate?: string;
  customEndDate?: string;
  onChangeCustomStartDate?: (date: string) => void;
  onChangeCustomEndDate?: (date: string) => void;
  activePeriodRange?: {
    startDate: string;
    endDate: string;
    label: string;
    isCurrent: boolean;
    isCustom?: boolean;
  };
  isLoadingPeriod?: boolean;
  onDownloadTeamPdf: (
    targetEmployee: StaffMemberRecord,
    logsToExport: AttendanceRecord[],
    periodLabel?: string,
    dateRange?: { startDate: string; endDate: string }
  ) => void;
  onDownloadTeamExcel: (
    targetEmployee: StaffMemberRecord,
    logsToExport: AttendanceRecord[],
    periodLabel?: string,
    dateRange?: { startDate: string; endDate: string }
  ) => void;
  isExporting: boolean;
  isDark: boolean;
  leaveRecords?: LeaveRecordItem[];
  calendarEvents?: CalendarEventItem[];
  onReviewLeaveRequest?: (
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
}

export const TeamAttendanceDashboardTab: React.FC<TeamAttendanceDashboardTabProps> = ({
  currentUser,
  staffList,
  attendanceLogs,
  payrollCycleLabel,
  payrollCycles: externalPayrollCycles,
  selectedPeriodId: externalSelectedPeriodId,
  onSelectPeriodId,
  customStartDate: externalCustomStartDate,
  customEndDate: externalCustomEndDate,
  onChangeCustomStartDate,
  onChangeCustomEndDate,
  activePeriodRange: externalActivePeriodRange,
  isLoadingPeriod = false,
  onDownloadTeamPdf,
  onDownloadTeamExcel,
  isExporting,
  isDark,
  leaveRecords = [],
  calendarEvents = [],
  onReviewLeaveRequest,
  onSupervisorReviewLeaveRequest,
  onDeleteLeaveRequest,
  onVerifySickDoctorNote,
}) => {
  const [selectedTeamFilter, setSelectedTeamFilter] = useState<string>('ALL');
  const [selectedDivision, setSelectedDivision] = useState<string>('ALL');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [modeFilter, setModeFilter] = useState<'ALL' | 'WFO' | 'WFE' | 'OFFLINE'>('ALL');
  const [selectedDetailMember, setSelectedDetailMember] = useState<StaffMemberRecord | null>(null);
  const [selectedAuditRecord, setSelectedAuditRecord] = useState<AttendanceRecord | null>(null);
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState<boolean>(false);

  const fallbackCycles = useMemo(() => getRecentPayrollCycles(new Date(), 12), []);
  const payrollCycles =
    externalPayrollCycles && externalPayrollCycles.length > 0
      ? externalPayrollCycles
      : fallbackCycles;

  const [localPeriodId, setLocalPeriodId] = useState<string>(
    payrollCycles[0]?.id || ''
  );
  const [localCustomStart, setLocalCustomStart] = useState<string>(
    payrollCycles[0]?.startDate || ''
  );
  const [localCustomEnd, setLocalCustomEnd] = useState<string>(
    payrollCycles[0]?.endDate || ''
  );

  const selectedPeriodId =
    externalSelectedPeriodId !== undefined
      ? externalSelectedPeriodId
      : localPeriodId;
  const customStartDate =
    externalCustomStartDate !== undefined
      ? externalCustomStartDate
      : localCustomStart;
  const customEndDate =
    externalCustomEndDate !== undefined
      ? externalCustomEndDate
      : localCustomEnd;

  const handleChangePeriodId = (nextId: string) => {
    if (onSelectPeriodId) {
      onSelectPeriodId(nextId);
    } else {
      setLocalPeriodId(nextId);
    }
  };

  const handleChangeCustomStart = (nextDate: string) => {
    if (onChangeCustomStartDate) {
      onChangeCustomStartDate(nextDate);
    } else {
      setLocalCustomStart(nextDate);
    }
  };

  const handleChangeCustomEnd = (nextDate: string) => {
    if (onChangeCustomEndDate) {
      onChangeCustomEndDate(nextDate);
    } else {
      setLocalCustomEnd(nextDate);
    }
  };

  const effectivePeriod = useMemo(() => {
    if (externalActivePeriodRange) {
      return externalActivePeriodRange;
    }
    if (selectedPeriodId === 'CUSTOM') {
      const rawStart = customStartDate || payrollCycles[0]?.startDate || '';
      const rawEnd = customEndDate || payrollCycles[0]?.endDate || '';
      const startDate = rawStart <= rawEnd ? rawStart : rawEnd;
      const endDate = rawStart <= rawEnd ? rawEnd : rawStart;
      return {
        startDate,
        endDate,
        label: formatCustomDateRangeLabel(startDate, endDate),
        isCurrent: false,
        isCustom: true,
      };
    }
    const found =
      payrollCycles.find((c) => c.id === selectedPeriodId) || payrollCycles[0];
    return {
      startDate: found?.startDate || '',
      endDate: found?.endDate || '',
      label: found?.label || payrollCycleLabel,
      isCurrent: Boolean(found?.isCurrent),
      isCustom: false,
    };
  }, [
    externalActivePeriodRange,
    selectedPeriodId,
    customStartDate,
    customEndDate,
    payrollCycles,
    payrollCycleLabel,
  ]);

  const canSelectPeriod = useMemo(
    () => canSelectHistoricalPayrollCycle(currentUser, staffList),
    [currentUser, staffList]
  );

  const isGlobalViewer = useMemo(
    () => canViewAllAttendance(currentUser),
    [currentUser]
  );

  // Visible personnel governed strictly by Dynamic RBAC Filtering Logic:
  // - Global View: Executive, Finance, Digital (nuginugroho2005@gmail.com) see ALL company personnel.
  // - Team View (For Everyone Else): PM, PIC, Admin, or any other role ONLY see their own attendance data
  //   AND the data of their direct team members (personnel who report directly to them, or who share the exact same supervisor).
  const visibleTeamMembers = useMemo(
    () => getTeamDashboardPersonnel(currentUser, staffList),
    [currentUser, staffList]
  );

  const teamSupervisorOptions = useMemo(() => {
    const map = new Map<string, string>();
    visibleTeamMembers.forEach((m) => {
      const supLabel = (m.supervisor || '').trim();
      const supEmail = (m.supervisor_email || '').trim().toLowerCase();
      if (!supLabel || supLabel === '-' || supLabel.toLowerCase() === 'unassigned') return;
      const key = supEmail || supLabel.toLowerCase();
      if (!map.has(key)) {
        map.set(key, supLabel);
      }
    });
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [visibleTeamMembers]);

  const roleFilterOptions = useMemo(() => {
    const set = new Set<string>();
    visibleTeamMembers.forEach((m) => {
      const r = (m.role || '').trim();
      if (r && r !== '-') set.add(r);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [visibleTeamMembers]);

  const filteredMembers = useMemo(() => {
    return visibleTeamMembers.filter((member) => {
      if (selectedTeamFilter !== 'ALL') {
        const supEmail = (member.supervisor_email || '').trim().toLowerCase();
        const supLabel = (member.supervisor || '').trim().toLowerCase();
        if (supEmail !== selectedTeamFilter && supLabel !== selectedTeamFilter) {
          return false;
        }
      }
      if (selectedDivision !== 'ALL') {
        const memDiv = (member.division || '').toLowerCase().trim();
        const memDivLabel = (member.divisionLabel || '').toLowerCase().trim();
        const selDiv = selectedDivision.toLowerCase().trim();
        if (memDiv !== selDiv && memDivLabel !== selDiv) {
          return false;
        }
      }
      if (selectedRoleFilter !== 'ALL') {
        const memRole = (member.role || '').trim().toLowerCase();
        if (memRole !== selectedRoleFilter.toLowerCase().trim()) {
          return false;
        }
      }
      if (modeFilter !== 'ALL' && member.workMode !== modeFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        member.name.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q) ||
        member.divisionLabel.toLowerCase().includes(q) ||
        member.supervisor.toLowerCase().includes(q)
      );
    });
  }, [
    visibleTeamMembers,
    selectedTeamFilter,
    selectedDivision,
    selectedRoleFilter,
    modeFilter,
    searchQuery,
  ]);

  const todayIsoKey = useMemo(() => toJakartaDateKey(new Date()), []);

  const periodRangeArg = useMemo(
    () =>
      effectivePeriod.startDate && effectivePeriod.endDate
        ? {
            startDate: effectivePeriod.startDate,
            endDate: effectivePeriod.endDate,
          }
        : undefined,
    [effectivePeriod.startDate, effectivePeriod.endDate]
  );

  // Period-filtered attendance logs strictly scoped to selected payroll cycle / custom date range
  // Protected by non-rejected leave_requests (so PENDING/APPROVED 'LATE' has 0 lateMinutes & 'Izin Telat')
  const periodFilteredAttendanceLogs = useMemo(() => {
    const ranged = periodRangeArg
      ? filterAttendanceLogsByDateRange(
          attendanceLogs,
          periodRangeArg.startDate,
          periodRangeArg.endDate
        )
      : attendanceLogs;
    return applyLeaveProtectionToAttendanceLogs(ranged, leaveRecords);
  }, [attendanceLogs, periodRangeArg, leaveRecords]);

  // Dynamically computed attendance logs (Regular Hours vs Overtime >= 20:00) strictly scoped to currently visible filtered rows & selected period
  const exportableLogs = useMemo(
    () =>
      buildTeamDashboardExportLogs(
        currentUser,
        periodFilteredAttendanceLogs,
        staffList,
        'ALL_VISIBLE',
        todayIsoKey,
        filteredMembers,
        {
          startDate: periodRangeArg?.startDate,
          endDate: periodRangeArg?.endDate,
          synthesizeMissing: effectivePeriod.isCurrent,
        }
      ),
    [
      currentUser,
      periodFilteredAttendanceLogs,
      staffList,
      filteredMembers,
      todayIsoKey,
      periodRangeArg,
      effectivePeriod.isCurrent,
    ]
  );

  const exportTotals = useMemo(
    () => calculateAttendanceExportTotals(exportableLogs),
    [exportableLogs]
  );

  const exportRepresentativeProfile = useMemo<StaffMemberRecord>(() => {
    return {
      ...currentUser,
      name: isGlobalViewer
        ? `Global Seluruh Karyawan (${filteredMembers.length} Personel)`
        : `Tim ${currentUser.name} (${filteredMembers.length} Anggota)`,
    };
  }, [filteredMembers, currentUser, isGlobalViewer]);

  // Specific attendance logs for the member opened in detail overlay (scoped to selected period)
  const detailMemberLogs = useMemo(() => {
    if (!selectedDetailMember) return [];
    const targetEmailLower = (selectedDetailMember.email || '').trim().toLowerCase();
    const directLogs = periodFilteredAttendanceLogs.filter(
      (l) =>
        l.staffId === selectedDetailMember.staffId ||
        (Boolean(targetEmailLower) &&
          (l.email || '').trim().toLowerCase() === targetEmailLower)
    );
    const memberExportLogs = buildTeamDashboardExportLogs(
      currentUser,
      directLogs,
      staffList,
      selectedDetailMember.staffId,
      todayIsoKey,
      [selectedDetailMember],
      {
        startDate: periodRangeArg?.startDate,
        endDate: periodRangeArg?.endDate,
        synthesizeMissing: effectivePeriod.isCurrent,
      }
    );
    return syncAttendanceLogsWithLeave(
      memberExportLogs,
      leaveRecords,
      selectedDetailMember,
      calendarEvents,
      periodRangeArg
    );
  }, [
    selectedDetailMember,
    periodFilteredAttendanceLogs,
    currentUser,
    staffList,
    leaveRecords,
    calendarEvents,
    todayIsoKey,
    periodRangeArg,
    effectivePeriod.isCurrent,
  ]);

  const detailMemberTotals = useMemo(
    () => calculateAttendanceExportTotals(detailMemberLogs),
    [detailMemberLogs]
  );

  const wfoCount = useMemo(
    () => filteredMembers.filter((m) => m.workMode === 'WFO').length,
    [filteredMembers]
  );
  const wfeCount = useMemo(
    () => filteredMembers.filter((m) => m.workMode === 'WFE').length,
    [filteredMembers]
  );

  const surfaceCard = getGlassSurfaceClasses(isDark);
  const mutedText = isDark ? 'text-slate-300' : 'text-slate-600';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      data-testid="team-attendance-dashboard-tab"
      className="space-y-3.5 md:space-y-6"
    >
      {/* Top Header & Prominent Export Controls */}
      <div className={`p-3.5 sm:p-5 md:p-6 rounded-2xl ${surfaceCard}`}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 md:gap-4">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl md:text-2xl font-bold font-display tracking-tight break-words">
                Team Management
              </h1>
              <div className="flex flex-wrap items-center gap-1.5 md:gap-2 mt-1">
                <span className="inline-flex items-center gap-1 px-2 md:px-2.5 py-0.5 rounded-md text-[10px] md:text-[11px] font-mono font-semibold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{effectivePeriod.label}</span>
                </span>
                {!effectivePeriod.isCurrent && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    {effectivePeriod.isCustom ? 'Kustom' : 'Riwayat'}
                  </span>
                )}
                {isLoadingPeriod && (
                  <span className="inline-flex items-center gap-1 text-[10px] md:text-[11px] font-mono text-slate-400">
                    <RefreshCw className="w-3 h-3 animate-spin text-[#00B4D8]" />
                    <span>Memuat...</span>
                  </span>
                )}
              </div>
            </div>

            {/* Mobile Collapsible Toggle for Period Selector & Export Buttons */}
            <button
              type="button"
              data-testid="mobile-team-controls-toggle"
              onClick={() => setIsMobileControlsOpen((prev) => !prev)}
              className={`md:hidden px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1 shrink-0 cursor-pointer ${
                isMobileControlsOpen
                  ? 'bg-[#0277BD] text-white border-[#00B4D8]'
                  : isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-200'
                  : 'bg-white border-slate-300 text-slate-800'
              }`}
            >
              <span>Filter &amp; Export</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  isMobileControlsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* Prominent Download PDF & Download Excel Export Buttons */}
          <div
            className={`${
              isMobileControlsOpen ? 'grid' : 'hidden md:flex'
            } grid-cols-2 md:flex md:flex-wrap items-center gap-2 md:gap-2.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-700/30`}
          >
            <button
              type="button"
              disabled={isExporting || exportableLogs.length === 0}
              data-testid="team-dashboard-download-pdf-btn"
              onClick={() =>
                onDownloadTeamPdf(
                  exportRepresentativeProfile,
                  exportableLogs,
                  effectivePeriod.label,
                  periodRangeArg
                )
              }
              className="px-3 md:px-4 py-2 md:py-2.5 rounded-xl text-[11px] md:text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 transition-all flex items-center justify-center gap-1.5 md:gap-2 shadow-md disabled:opacity-50 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
              <span>Download PDF</span>
            </button>

            <button
              type="button"
              disabled={isExporting || exportableLogs.length === 0}
              data-testid="team-dashboard-download-excel-btn"
              onClick={() =>
                onDownloadTeamExcel(
                  exportRepresentativeProfile,
                  exportableLogs,
                  effectivePeriod.label,
                  periodRangeArg
                )
              }
              className="px-3 md:px-4 py-2 md:py-2.5 rounded-xl text-[11px] md:text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-all flex items-center justify-center gap-1.5 md:gap-2 shadow-md disabled:opacity-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
              <span>Download Excel</span>
            </button>
          </div>
        </div>

        {/* Payroll Cycle Period Selector (Management / Finance / HR / Supervisor) */}
        {canSelectPeriod && (
          <div
            data-testid="team-payroll-period-bar"
            className={`${
              isMobileControlsOpen ? 'flex' : 'hidden md:flex'
            } mt-3 md:mt-4 pt-3 md:pt-3.5 border-t border-slate-700/40 flex-col sm:flex-row sm:items-center gap-2 md:gap-2.5`}
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#00B4D8] shrink-0" />
              <label
                htmlFor="team-payroll-period-select"
                className="text-[11px] md:text-xs font-semibold text-[#00B4D8] whitespace-nowrap"
              >
                Periode Siklus Payroll:
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-1">
              <select
                id="team-payroll-period-select"
                data-testid="team-payroll-period-select"
                value={selectedPeriodId}
                onChange={(e) => handleChangePeriodId(e.target.value)}
                className={`w-full sm:w-auto px-3 py-2 rounded-xl text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                {payrollCycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.label}
                    {cycle.isCurrent ? ' (Siklus Aktif)' : ''}
                  </option>
                ))}
                <option value="CUSTOM">Filter Tanggal Kustom...</option>
              </select>

              {selectedPeriodId === 'CUSTOM' && (
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto min-w-0 overflow-hidden">
                  <input
                    type="date"
                    aria-label="Tanggal Mulai Kustom"
                    data-testid="team-custom-start-date"
                    value={customStartDate}
                    onChange={(e) => handleChangeCustomStart(e.target.value)}
                    className={`w-full sm:w-auto max-w-full min-w-0 box-border block appearance-none px-2.5 py-1.5 rounded-xl text-xs font-mono border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                      isDark
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                  <span className="hidden sm:inline text-xs text-slate-400 font-mono">s/d</span>
                  <input
                    type="date"
                    aria-label="Tanggal Akhir Kustom"
                    data-testid="team-custom-end-date"
                    value={customEndDate}
                    onChange={(e) => handleChangeCustomEnd(e.target.value)}
                    className={`w-full sm:w-auto max-w-full min-w-0 box-border block appearance-none px-2.5 py-1.5 rounded-xl text-xs font-mono border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                      isDark
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Dynamic Apple Bento KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-700/40">
          <div className="p-4 rounded-3xl bg-slate-950/60 border border-slate-800/90 flex items-center justify-between gap-2 min-w-0 liquid-card-hover">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-400 truncate">Personel Tercakup</p>
              <p
                data-testid="team-dashboard-visible-count"
                className="text-xl font-bold font-mono text-white mt-1.5 tabular-nums truncate"
              >
                {filteredMembers.length} Org
              </p>
            </div>
            <Users className="w-5 h-5 text-[#00B4D8] shrink-0" />
          </div>

          <div className="p-4 rounded-3xl bg-slate-950/60 border border-slate-800/90 flex items-center justify-between gap-2 min-w-0 liquid-card-hover">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-400 truncate">
                Total Jam Kerja
              </p>
              <p
                data-testid="team-dashboard-regular-hours"
                className="text-xl font-bold font-mono text-[#00B4D8] mt-1.5 tabular-nums truncate"
              >
                {exportTotals.totalRegularWorkingHours} Jam
              </p>
            </div>
            <Clock className="w-5 h-5 text-[#00B4D8] shrink-0" />
          </div>

          <div className="p-4 rounded-3xl bg-slate-950/60 border border-slate-800/90 flex items-center justify-between gap-2 min-w-0 liquid-card-hover">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-400 truncate" title={OVERTIME_RULE_LABEL}>
                {OVERTIME_RULE_LABEL}
              </p>
              <p
                data-testid="team-dashboard-overtime-hours"
                className="text-xl font-bold font-mono text-emerald-400 mt-1.5 tabular-nums truncate"
              >
                {exportTotals.totalOvertimeHours} Jam
              </p>
            </div>
            <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          </div>

          <div className="p-4 rounded-3xl bg-slate-950/60 border border-slate-800/90 flex items-center justify-between gap-2 min-w-0 liquid-card-hover">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-400 truncate">Keterlambatan Tim</p>
              <p
                data-testid="team-dashboard-late-minutes"
                className="text-xl font-bold font-mono text-amber-400 mt-1.5 tabular-nums truncate"
              >
                {exportTotals.totalLateMinutes} Menit
              </p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* Leave Approval & HRD/Executive Monthly Monitoring Panel */}
      {onReviewLeaveRequest && (
        <LeaveApprovalPanel
          currentUser={currentUser}
          staffList={staffList}
          leaves={leaveRecords}
          onReviewLeaveRequest={onReviewLeaveRequest}
          onSupervisorReviewLeaveRequest={onSupervisorReviewLeaveRequest}
          onDeleteLeaveRequest={onDeleteLeaveRequest}
          onVerifySickDoctorNote={onVerifySickDoctorNote}
          isDark={isDark}
        />
      )}

      {/* Filter Bar (Team/Supervisor, Divisi, Role Jabatan, Kehadiran, Search) & Team Roster Table */}
      <div className={`p-3.5 sm:p-5 md:p-6 rounded-3xl ${surfaceCard} space-y-3 md:space-y-4`}>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* 1. Filter per Team (Supervisor) */}
            <select
              id="team-supervisor-selector"
              data-testid="team-dashboard-supervisor-select"
              aria-label="Filter per Team (Supervisor)"
              value={selectedTeamFilter}
              onChange={(e) => setSelectedTeamFilter(e.target.value)}
              className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                isDark
                  ? 'bg-slate-950 border-slate-700 text-white'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              <option value="ALL">Semua Team ({visibleTeamMembers.length})</option>
              {teamSupervisorOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  Team: {opt.label}
                </option>
              ))}
            </select>

            {/* 2. Filter per Divisi */}
            <select
              id="team-division-selector"
              data-testid="team-dashboard-division-select"
              aria-label="Filter per Divisi"
              value={selectedDivision}
              onChange={(e) => setSelectedDivision(e.target.value)}
              className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                isDark
                  ? 'bg-slate-950 border-slate-700 text-white'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              <option value="ALL">Semua Divisi</option>
              {COMPANY_DIVISIONS.map((div) => (
                <option key={div} value={div}>
                  Divisi: {div}
                </option>
              ))}
            </select>

            {/* 3. Filter per Role Jabatan */}
            <select
              id="team-role-selector"
              data-testid="team-dashboard-role-select"
              aria-label="Filter per Role Jabatan"
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value)}
              className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                isDark
                  ? 'bg-slate-950 border-slate-700 text-white'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              <option value="ALL">Semua Role Jabatan</option>
              {roleFilterOptions.map((r) => (
                <option key={r} value={r}>
                  Role: {r}
                </option>
              ))}
            </select>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                aria-label="Cari Anggota Tim"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, jabatan, atasan..."
                className={`w-full pl-8 pr-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-slate-700/70 p-0.5 bg-slate-950/90 text-xs font-mono">
              {(['ALL', 'WFO', 'WFE', 'OFFLINE'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setModeFilter(mode)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold liquid-spring cursor-pointer ${
                    modeFilter === mode
                      ? 'bg-[#00B4D8] text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <span className={`text-[11px] font-mono ${mutedText}`}>
              Menampilkan <strong>{filteredMembers.length}</strong> dari {visibleTeamMembers.length} personel
            </span>
          </div>
        </div>

        {/* Mobile Card List (< 768px) — Zero Horizontal Scroll */}
        <div className="md:hidden space-y-2.5">
          {filteredMembers.map((member) => {
            const memberEmailLower = (member.email || '').trim().toLowerCase();
            const memberLogs = exportableLogs
              .filter(
                (l) =>
                  l.staffId === member.staffId ||
                  (Boolean(memberEmailLower) &&
                    (l.email || '').trim().toLowerCase() === memberEmailLower)
              )
              .map((l) => recalculateAttendanceRecordMetrics(l));
            const latestLog = memberLogs[0];
            const regHours = memberLogs.reduce(
              (sum, l) =>
                sum +
                (typeof l.regularHours === 'number'
                  ? l.regularHours
                  : calculateRegularWorkingHours(l.checkInTime, l.checkOutTime, l.date)),
              0
            );
            const otHours = memberLogs.reduce(
              (sum, l) => sum + (Number(l.overtimeHours) || 0),
              0
            );
            const periodLateMinutes = memberLogs.reduce(
              (sum, l) => sum + (Number(l.lateMinutes) || 0),
              0
            );
            return (
              <div
                key={`mob_team_${member.staffId}`}
                onClick={() => setSelectedDetailMember(member)}
                className={`p-3.5 rounded-2xl border space-y-2 text-xs cursor-pointer ${
                  isDark
                    ? 'bg-slate-950/75 border-slate-800'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{member.name}</p>
                    <p className={`text-[11px] truncate ${mutedText}`}>
                      {member.role} · {member.divisionLabel}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                      member.workMode === 'WFO'
                        ? 'bg-[#00B4D8]/20 text-[#00B4D8]'
                        : member.workMode === 'WFE'
                        ? 'bg-purple-500/20 text-purple-300'
                        : 'bg-slate-700/60 text-slate-300'
                    }`}
                  >
                    {member.workMode}
                  </span>
                </div>
                <p className={`text-[11px] ${mutedText}`}>
                  Supervisor: <strong>{member.supervisor || '-'}</strong>
                </p>
                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800/40 font-mono text-[11px]">
                  <div>
                    <span className={mutedText}>Kerja: </span>
                    <strong className="text-[#00B4D8]">
                      {Math.round(regHours * 10) / 10}j
                    </strong>
                  </div>
                  <div>
                    <span className={mutedText}>Lembur: </span>
                    <strong className="text-emerald-400">
                      {Math.round(otHours * 10) / 10}j
                    </strong>
                  </div>
                  <div>
                    <span className={mutedText}>Telat: </span>
                    <strong
                      className={
                        periodLateMinutes > 0 ? 'text-amber-400' : 'text-emerald-400'
                      }
                    >
                      {periodLateMinutes}m
                    </strong>
                  </div>
                </div>
                {latestLog && (
                  <p className="text-[10px] font-mono text-slate-400">
                    In: {latestLog.checkInTime || '-'} · Out: {latestLog.checkOutTime || '-'}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop Team Member Attendance & Overtime Breakdown Table (>= 768px) */}
        <div className="hidden md:block overflow-x-auto w-full rounded-xl border border-slate-800/80">
          <table
            data-testid="team-attendance-table"
            className="w-full text-left border-collapse text-xs min-w-[780px]"
          >
            <thead>
              <tr className="bg-slate-950/90 text-slate-300 border-b border-slate-800 font-mono text-[11px] uppercase tracking-wider">
                <th className="py-3 px-3 font-semibold">Personel &amp; Jabatan</th>
                <th className="py-3 px-3 font-semibold">Supervisor</th>
                <th className="py-3 px-3 font-semibold">Status &amp; Ruangan</th>
                <th className="py-3 px-3 font-semibold">Check-In / Out</th>
                <th className="py-3 px-3 font-semibold text-right">
                  Jam Reguler
                </th>
                <th className="py-3 px-3 font-semibold text-right">
                  {OVERTIME_RULE_LABEL}
                </th>
                <th className="py-3 px-3 font-semibold text-right">
                  Terlambat (Bln)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredMembers.map((member) => {
                const memberEmailLower = (member.email || '').trim().toLowerCase();
                const memberLogs = exportableLogs
                  .filter(
                    (l) =>
                      l.staffId === member.staffId ||
                      (Boolean(memberEmailLower) &&
                        (l.email || '').trim().toLowerCase() === memberEmailLower)
                  )
                  .map((l) => recalculateAttendanceRecordMetrics(l));
                const latestLog = memberLogs[0];
                const regHours = memberLogs.reduce(
                  (sum, l) =>
                    sum +
                    (typeof l.regularHours === 'number'
                      ? l.regularHours
                      : calculateRegularWorkingHours(l.checkInTime, l.checkOutTime, l.date)),
                  0
                );
                const otHours = memberLogs.reduce(
                  (sum, l) => sum + (Number(l.overtimeHours) || 0),
                  0
                );
                const periodLateMinutes = memberLogs.reduce(
                  (sum, l) => sum + (Number(l.lateMinutes) || 0),
                  0
                );

                return (
                  <tr
                    key={member.staffId}
                    data-testid={`team-member-row-${member.staffId}`}
                    onClick={() => setSelectedDetailMember(member)}
                    className={`transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-slate-800/40' : 'hover:bg-sky-50/70'
                    }`}
                  >
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs font-mono shrink-0"
                          style={{ backgroundColor: member.avatarColor }}
                        >
                          {member.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold truncate hover:text-[#00B4D8] transition-colors">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-[#00B4D8] truncate">
                            {member.role} · {member.divisionLabel}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 break-words">
                      <span className="font-medium">{member.supervisor}</span>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            member.workMode === 'WFO'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                              : member.workMode === 'WFE'
                              ? 'bg-[#00B4D8]/20 text-[#00B4D8] border border-[#00B4D8]/40'
                              : 'bg-slate-700/40 text-slate-400'
                          }`}
                        >
                          {member.workMode}
                        </span>
                        <span className="text-[11px] text-slate-400 inline-flex items-center gap-1 truncate max-w-[160px]">
                          <Building2 className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {formatRoomDisplayName(member.roomName)}
                          </span>
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono tabular-nums">
                      {latestLog ? (
                        <div>
                          <span className="text-emerald-400 font-semibold">
                            {latestLog.checkInTime}
                          </span>
                          <span className="text-slate-500 mx-1">→</span>
                          <span className="text-slate-300">
                            {latestLog.checkOutTime || '-'} WIB
                          </span>
                          <p className="text-[10px] text-slate-400">
                            {memberLogs.length} entri · {latestLog.date}
                          </p>
                        </div>
                      ) : effectivePeriod.isCurrent ? (
                        <>
                          <span className="text-emerald-400 font-semibold">
                            {member.checkInTime}
                          </span>
                          <span className="text-slate-500 mx-1">→</span>
                          <span className="text-slate-300">-</span>
                        </>
                      ) : (
                        <span className="text-slate-500 text-[11px]">
                          0 entri periode ini
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#00B4D8]">
                      {Math.round(regHours * 10) / 10} Jam
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span
                        className={
                          otHours > 0
                            ? 'text-emerald-400 font-bold'
                            : 'text-slate-400'
                        }
                      >
                        {Math.round(otHours * 10) / 10} Jam
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span
                        className={
                          periodLateMinutes > 0
                            ? 'text-amber-400 font-bold'
                            : 'text-emerald-400'
                        }
                      >
                        {periodLateMinutes} mnt
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Personnel Detail Overlay Modal */}
      <AnimatePresence>
        {selectedDetailMember && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="personnel-detail-overlay-title"
            data-testid="personnel-detail-modal"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-2xl border shadow-2xl my-4 flex flex-col ${
                isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              {/* Modal Header */}
              <div
                className={`p-5 sm:p-6 border-b flex flex-wrap items-center justify-between gap-4 sticky top-0 z-10 ${
                  isDark ? 'bg-slate-950/90 backdrop-blur-md border-slate-800' : 'bg-slate-50/90 backdrop-blur-md border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-base font-mono shrink-0 shadow-md"
                    style={{ backgroundColor: selectedDetailMember.avatarColor }}
                  >
                    {selectedDetailMember.initials}
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="personnel-detail-overlay-title"
                      className="text-base sm:text-lg font-bold font-display truncate"
                    >
                      {selectedDetailMember.name}
                    </h2>
                    <p className="text-xs text-[#00B4D8] font-medium truncate">
                      {selectedDetailMember.role} · {selectedDetailMember.divisionLabel} · Supervisor: {selectedDetailMember.supervisor}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isExporting}
                    data-testid="personnel-detail-download-pdf-btn"
                    onClick={() =>
                      onDownloadTeamPdf(
                        selectedDetailMember,
                        detailMemberLogs,
                        effectivePeriod.label,
                        periodRangeArg
                      )
                    }
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 flex items-center gap-1.5 shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExporting}
                    data-testid="personnel-detail-download-excel-btn"
                    onClick={() =>
                      onDownloadTeamExcel(
                        selectedDetailMember,
                        detailMemberLogs,
                        effectivePeriod.label,
                        periodRangeArg
                      )
                    }
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 flex items-center gap-1.5 shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Download Excel</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedDetailMember(null)}
                    aria-label="Tutup Detail Personel"
                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal Body: Metrics & Detailed Logs */}
              <div className="p-5 sm:p-6 space-y-5">
                {/* 4 Metrics Strip for this specific user */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3">
                  <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    <p className="text-[11px] text-slate-400">Status Kehadiran</p>
                    <p className="text-base font-bold font-mono mt-0.5 text-[#00B4D8]">
                      {selectedDetailMember.workMode}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {formatRoomDisplayName(selectedDetailMember.roomName)}
                    </p>
                  </div>

                  <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    <p className="text-[11px] text-slate-400">Total Jam Reguler</p>
                    <p className="text-base font-bold font-mono mt-0.5 text-emerald-400">
                      {detailMemberTotals.totalRegularWorkingHours} Jam
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Siklus: {effectivePeriod.label}
                    </p>
                  </div>

                  <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    <p className="text-[11px] text-slate-400">{OVERTIME_RULE_LABEL}</p>
                    <p className="text-base font-bold font-mono mt-0.5 text-amber-400">
                      {detailMemberTotals.totalOvertimeHours} Jam
                    </p>
                    <p className="text-[10px] text-emerald-400 mt-0.5">Weekday &gt;=20:00 · Weekend &gt;=17:00</p>
                  </div>

                  <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    <p className="text-[11px] text-slate-400">Akumulasi Terlambat</p>
                    <p className="text-base font-bold font-mono mt-0.5 text-rose-400">
                      {detailMemberTotals.totalLateMinutes} Menit
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{LATE_RULE_SUBTEXT}</p>
                  </div>
                </div>

                {/* Detailed Attendance Records Table */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#00B4D8] uppercase tracking-wider font-mono">
                      Riwayat Rekap Absensi ({detailMemberLogs.length} Entri)
                    </h3>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-800/80">
                    <table className="w-full text-left border-collapse text-xs min-w-[700px]">
                      <thead>
                        <tr className="bg-slate-950 text-slate-300 border-b border-slate-800 font-mono text-[11px] uppercase tracking-wider">
                          <th className="py-2.5 px-3 font-semibold">Tanggal</th>
                          <th className="py-2.5 px-3 font-semibold">Status</th>
                          <th className="py-2.5 px-3 font-semibold">Jam In &amp; Out</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Jam Kerja</th>
                          <th className="py-2.5 px-3 font-semibold text-right">{OVERTIME_RULE_LABEL}</th>
                          <th className="py-2.5 px-3 font-semibold">Deskripsi / Keterangan Izin</th>
                          <th className="py-2.5 px-3 font-semibold">Foto &amp; Bukti</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {detailMemberLogs.length > 0 ? (
                          detailMemberLogs.map((rawLog) => {
                            const log = recalculateAttendanceRecordMetrics(rawLog);
                            const statusText = formatOfficialAttendanceStatus(log);
                            const jamInText = formatAttendanceJamInWithLate(log);
                            const descText = getAttendanceJobDescription(log);
                            const badgeCls =
                              statusText === 'Alpa'
                                ? 'bg-rose-500/20 text-rose-400'
                                : statusText === 'OFF / CUTI'
                                ? 'bg-amber-500/20 text-amber-400'
                                : statusText === 'Sakit'
                                ? 'bg-purple-500/20 text-purple-300'
                                : statusText === 'Tukar Off'
                                ? 'bg-teal-500/20 text-teal-300'
                                : statusText === 'Izin Telat' || statusText === 'Izin Urgent'
                                ? 'bg-sky-500/20 text-sky-300'
                                : statusText === 'WFO'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-[#00B4D8]/20 text-[#00B4D8]';
                            return (
                              <tr key={log.id} className={isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}>
                                <td className="py-2.5 px-3 font-mono whitespace-nowrap">{log.date}</td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${badgeCls}`}>
                                    {statusText}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                                  <span className={log.lateMinutes > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-semibold'}>
                                    {jamInText}
                                  </span>
                                  <span className="text-slate-500 mx-1">→</span>
                                  <span className="text-slate-300">{log.checkOutTime || '-'}</span>
                                  {(() => {
                                    const outBadge = getClockOutVerificationBadgeLabel(log);
                                    if (!outBadge) return null;
                                    return (
                                      <div className="mt-1">
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
                                            outBadge === 'Auto Check-Out'
                                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                          }`}
                                        >
                                          {outBadge}
                                        </span>
                                      </div>
                                    );
                                  })()}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#00B4D8] whitespace-nowrap">
                                  {log.regularHours ?? calculateRegularWorkingHours(log.checkInTime, log.checkOutTime, log.date)} Jam
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                  <span className={Number(log.overtimeHours) > 0 ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                                    {log.overtimeHours || 0} Jam
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-slate-300 text-[11px] max-w-[240px] break-words space-y-0.5" title={descText}>
                                  <p className="font-medium">{descText}</p>
                                  {(log.location_address || log.locationWatermark) && (
                                    <p className="text-[10px] text-slate-400">
                                      <strong className="text-[#00B4D8]">In:</strong>{' '}
                                      {log.location_address || log.locationWatermark}
                                    </p>
                                  )}
                                  {(log.check_out_location_address ||
                                    (typeof log.check_out_lat === 'number' &&
                                      typeof log.check_out_lng === 'number')) && (
                                    <p className="text-[10px] text-emerald-400/90">
                                      <strong>Out:</strong>{' '}
                                      {log.check_out_location_address ||
                                        `${log.check_out_lat?.toFixed(5)}, ${log.check_out_lng?.toFixed(5)}`}
                                    </p>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-[10px] font-mono whitespace-nowrap">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {(log.photoDataUrl ||
                                      log.checkOutPhotoUrl ||
                                      typeof log.latitude === 'number' ||
                                      typeof log.check_out_lat === 'number') && (
                                      <button
                                        type="button"
                                        data-testid={`team-audit-btn-${log.id}`}
                                        onClick={() => setSelectedAuditRecord(log)}
                                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/35 hover:bg-[#00B4D8]/25 inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <MapPin className="w-3 h-3" />
                                        <span>Audit In/Out</span>
                                      </button>
                                    )}
                                    {log.photoDataUrl && (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedAuditRecord(log)}
                                        className="text-[#00B4D8] hover:underline cursor-pointer"
                                      >
                                        [Foto In]
                                      </button>
                                    )}
                                    {log.checkOutPhotoUrl && (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedAuditRecord(log)}
                                        className="text-emerald-400 hover:underline cursor-pointer"
                                      >
                                        [Foto Out]
                                      </button>
                                    )}
                                    {buildGoogleMapsCoordinateUrl(
                                      log.check_out_lat,
                                      log.check_out_lng,
                                      log.check_out_location_address
                                    ) && (
                                      <a
                                        href={buildGoogleMapsCoordinateUrl(
                                          log.check_out_lat,
                                          log.check_out_lng,
                                          log.check_out_location_address
                                        )}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-emerald-300 hover:underline"
                                      >
                                        [Peta Out]
                                      </a>
                                    )}
                                    {log.leaveAttachmentUrl && (
                                      <a
                                        href={log.leaveAttachmentUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-amber-400 hover:underline"
                                      >
                                        [Bukti Izin]
                                      </a>
                                    )}
                                    {!log.photoDataUrl &&
                                      !log.checkOutPhotoUrl &&
                                      !log.leaveAttachmentUrl &&
                                      typeof log.latitude !== 'number' &&
                                      typeof log.check_out_lat !== 'number' && (
                                        <span className="text-slate-500">-</span>
                                      )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={7} className="py-6 text-center text-slate-400">
                              Belum ada data absensi tercatat untuk periode ini.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Side-by-Side Check-In vs Clock-Out Audit Comparison Modal */}
      <AttendanceAuditDetailModal
        record={selectedAuditRecord}
        onClose={() => setSelectedAuditRecord(null)}
        isDark={isDark}
      />
    </motion.div>
  );
};
