import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar as CalendarIcon,
  Plus,
  PlusCircle,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Car,
  X,
  ArrowRight,
  Pencil,
  Trash2,
  CheckSquare,
} from 'lucide-react';
import {
  StaffMemberRecord,
  LeaveRecordItem,
  CalendarEventItem,
  CalendarEntryType,
  DailyChecklistRecord,
  FleetVehicleItem,
  WorkTaskItem,
  INITIAL_FLEET_VEHICLES,
  INITIAL_WORK_TASKS,
  buildMonthlyCalendarGrid,
  formatFleetVehicleOptionLabel,
  isVehicleApprover,
  formatIndonesianDateWithDay,
  LeaveRequestTypeCode,
  toLocalDateKey,
} from '../utils/futariLogic';

interface LeaveCalendarTabProps {
  currentUser: StaffMemberRecord;
  staffList?: StaffMemberRecord[];
  leaves: LeaveRecordItem[];
  events: CalendarEventItem[];
  dailyChecklists?: DailyChecklistRecord[];
  fleetVehicles?: FleetVehicleItem[];
  tasks?: WorkTaskItem[];
  onSubmitLeaveRequest: (newLeave: LeaveRecordItem) => void;
  onAddCalendarEvent?: (newEvent: CalendarEventItem) => void;
  onUpdateCalendarEvent?: (
    eventId: string,
    updates: Partial<CalendarEventItem>
  ) => void;
  onDeleteCalendarEvent?: (eventId: string) => void;
  onToggleChecklistItem?: (
    dateStr: string,
    ownerStaffId: string,
    itemId: string
  ) => void;
  onAddChecklistItem?: (
    dateStr: string,
    ownerStaffId: string,
    text: string
  ) => void;
  onEditChecklistItem?: (
    dateStr: string,
    ownerStaffId: string,
    itemId: string,
    newText: string
  ) => void;
  onDeleteChecklistItem?: (
    dateStr: string,
    ownerStaffId: string,
    itemId: string
  ) => void;
  onSyncLeaveToGoogleCalendar: (leave: LeaveRecordItem) => void;
  onOpenTasksTab?: () => void;
  onOpenLeaveRequestModal?: (presetType?: LeaveRequestTypeCode) => void;
  isDark: boolean;
}

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function getInitials(name: string): string {
  const parts = (name || 'F').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0].slice(0, 2) || 'F').toUpperCase();
}

export const LeaveCalendarTab: React.FC<LeaveCalendarTabProps> = ({
  currentUser,
  leaves,
  events,
  fleetVehicles = INITIAL_FLEET_VEHICLES,
  tasks = INITIAL_WORK_TASKS,
  onAddCalendarEvent,
  onUpdateCalendarEvent,
  onDeleteCalendarEvent,
  onSyncLeaveToGoogleCalendar,
  onOpenTasksTab,
  onOpenLeaveRequestModal,
  isDark,
}) => {
  const canManageBookingSchedules = isVehicleApprover(currentUser);

  const todayDate = useMemo(() => new Date(), []);
  const todayDateStr = useMemo(() => toLocalDateKey(todayDate), [todayDate]);

  const [viewYear, setViewYear] = useState<number>(() => todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => todayDate.getMonth());
  const [typeFilter, setTypeFilter] = useState<
    'ALL' | CalendarEntryType | 'Task Deadline'
  >('ALL');

  const [selectedDayStr, setSelectedDayStr] = useState<string>(() => todayDateStr);
  const [isDayViewModalOpen, setIsDayViewModalOpen] = useState<boolean>(false);

  // Add Event Modal State
  const [isAddEventModalOpen, setIsAddEventModalOpen] = useState<boolean>(false);
  const [startDate, setStartDate] = useState<string>(() => todayDateStr);
  const [endDate, setEndDate] = useState<string>(() => todayDateStr);
  const [reason, setReason] = useState<string>('');
  const [eventTitleInput, setEventTitleInput] = useState<string>('');
  const [eventLocationInput, setEventLocationInput] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  // Edit Vehicle Booking Modal State
  const [editingCarBooking, setEditingCarBooking] =
    useState<CalendarEventItem | null>(null);
  const [editVehicleName, setEditVehicleName] = useState<string>('');
  const [editBookingTitle, setEditBookingTitle] = useState<string>('');
  const [editStartDate, setEditStartDate] = useState<string>('');
  const [editEndDate, setEditEndDate] = useState<string>('');
  const [editTimeSlot, setEditTimeSlot] = useState<string>('');
  const [editLocation, setEditLocation] = useState<string>('');

  const handleOpenEditCarBookingModal = (booking: CalendarEventItem) => {
    if (!canManageBookingSchedules) return;
    setEditingCarBooking(booking);
    setEditVehicleName(
      booking.vehicleName ||
        (fleetVehicles[0]
          ? formatFleetVehicleOptionLabel(fleetVehicles[0])
          : '')
    );
    setEditBookingTitle(booking.title);
    setEditStartDate(booking.startDate);
    setEditEndDate(booking.endDate || booking.startDate);
    setEditTimeSlot(booking.timeSlot || '09:00 - 17:00 WIB');
    setEditLocation(booking.location);
  };

  const handleSaveEditedCarBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageBookingSchedules || !editingCarBooking) return;
    if (onUpdateCalendarEvent) {
      onUpdateCalendarEvent(editingCarBooking.id, {
        vehicleName: editVehicleName.trim() || editingCarBooking.vehicleName,
        title: editBookingTitle.trim() || editingCarBooking.title,
        startDate: editStartDate || editingCarBooking.startDate,
        endDate:
          editEndDate && editEndDate >= editStartDate
            ? editEndDate
            : editStartDate || editingCarBooking.startDate,
        timeSlot: editTimeSlot.trim() || editingCarBooking.timeSlot,
        location: editLocation.trim() || editingCarBooking.location,
      });
    }
    setEditingCarBooking(null);
  };

  const handleDeleteCarBookingItem = (bookingId: string) => {
    if (!canManageBookingSchedules) return;
    if (onDeleteCalendarEvent) {
      onDeleteCalendarEvent(bookingId);
    }
  };

  const calendarCells = useMemo(
    () => buildMonthlyCalendarGrid(viewYear, viewMonth, leaves, events, tasks),
    [viewYear, viewMonth, leaves, events, tasks]
  );

  const selectedDayCell = useMemo(() => {
    const found = calendarCells.find((c) => c.dateStr === selectedDayStr);
    if (found) return found;
    const dayLeaves = leaves.filter((lv) => {
      if (lv.status === 'Rejected' || lv.approvalStatus === 'REJECTED') return false;
      if (lv.requestType === 'LATE' || lv.leaveType === 'Izin Telat') return false;
      if (
        (lv.requestType === 'SWAP_OFF' || lv.leaveType === 'Tukar Off') &&
        lv.approvalStatus !== 'APPROVED' &&
        lv.status !== 'Approved'
      ) {
        return false;
      }
      return selectedDayStr >= lv.startDate && selectedDayStr <= lv.endDate;
    });
    const dayEvents = events.filter(
      (ev) => selectedDayStr >= ev.startDate && selectedDayStr <= ev.endDate
    );
    const deadlineTasks = tasks.filter((t) => {
      const dueKey =
        t.deadlineDate || (t.due_date ? t.due_date.split('T')[0] : '');
      return dueKey === selectedDayStr;
    });
    return {
      dateStr: selectedDayStr,
      dayNumber: Number(selectedDayStr.split('-')[2] || 1),
      isCurrentMonth: true,
      leaves: dayLeaves,
      events: dayEvents,
      officeEvents: dayEvents.filter(
        (ev) => (ev.eventType || 'Event Kantor') === 'Event Kantor'
      ),
      carBookings: dayEvents.filter(
        (ev) => ev.eventType === 'Booking Mobil Operasional'
      ),
      deadlineTasks,
    };
  }, [calendarCells, selectedDayStr, leaves, events, tasks]);

  const surfaceCard = isDark
    ? 'bg-slate-900/70 backdrop-blur-md border border-slate-800 shadow-2xl text-slate-100'
    : 'bg-white border border-slate-200 shadow-sm text-slate-900';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDayOnCalendar = (dateStr: string) => {
    setSelectedDayStr(dateStr);
    setStartDate(dateStr);
    setEndDate(dateStr);
    setIsDayViewModalOpen(true);
  };

  const handleCreateEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!startDate || !endDate) {
      setFormError('Pilih tanggal mulai dan selesai.');
      return;
    }
    if (endDate < startDate) {
      setFormError('Tanggal selesai tidak boleh sebelum tanggal mulai.');
      return;
    }
    if (!eventTitleInput.trim()) {
      setFormError('Judul Event Kantor wajib diisi.');
      return;
    }
    if (onAddCalendarEvent) {
      onAddCalendarEvent({
        id: `cal_ev_${Date.now()}`,
        title: eventTitleInput.trim(),
        eventType: 'Event Kantor',
        location: eventLocationInput.trim() || 'Futari HQ / Lokasi Event',
        startDate,
        endDate,
        picName: `${currentUser.name} (${currentUser.role})`,
        branch: currentUser.branch,
        timeSlot: '09:00 - 18:00 WIB',
        notes: reason.trim(),
      });
    }
    setEventTitleInput('');
    setEventLocationInput('');
    setReason('');
    setIsAddEventModalOpen(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-4 md:space-y-5"
    >
      {/* Top Header, Quick-Filter Pills & Primary CTA (+ Tambah Event) */}
      <div className={`p-4 sm:p-5 rounded-3xl ${surfaceCard} space-y-3.5`}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#00B4D8] font-semibold">
              Taskly Operations Schedule
            </span>
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold font-display">
              Calendar Kantor &amp; Tim
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenLeaveRequestModal && (
              <button
                type="button"
                onClick={() => onOpenLeaveRequestModal('ANNUAL_LEAVE')}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-slate-200 hover:border-[#00B4D8]'
                    : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-[#0277BD]'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5 text-[#00B4D8]" />
                <span>Ajukan Cuti / Izin</span>
              </button>
            )}
            <button
              type="button"
              data-testid="open-add-calendar-event-modal-btn"
              onClick={() => {
                setFormError('');
                setIsAddEventModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 shadow-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Tambah Event</span>
            </button>
          </div>
        </div>

        {/* Quick-Filter Pills */}
        <div
          data-testid="calendar-filter-pills"
          className="flex items-center gap-1.5 md:gap-2 overflow-x-auto no-scrollbar flex-nowrap lg:flex-wrap pb-0.5 lg:pb-0"
        >
          {(
            [
              { key: 'ALL', label: 'Semua Jadwal' },
              { key: 'Event Kantor', label: 'Event Kantor' },
              { key: 'Cuti', label: 'Cuti & Izin' },
              {
                key: 'Booking Mobil Operasional',
                label: 'Booking Mobil',
              },
              {
                key: 'Task Deadline',
                label: 'Deadline Jobdesk',
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              data-testid={`calendar-filter-${tab.key}`}
              onClick={() => setTypeFilter(tab.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border liquid-spring cursor-pointer shrink-0 whitespace-nowrap ${
                typeFilter === tab.key
                  ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white border-transparent shadow-sm'
                  : isDark
                  ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* FULL-WIDTH MONTHLY CALENDAR GRID */}
      <div className={`p-3 sm:p-5 md:p-6 rounded-3xl ${surfaceCard}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-2xl bg-gradient-to-br from-[#0277BD] to-[#00B4D8] flex items-center justify-center text-white shadow-sm shrink-0">
              <CalendarIcon className="w-4 h-4 md:w-5 md:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg md:text-xl font-bold font-display truncate">
                {MONTH_NAMES_ID[viewMonth]} {viewYear}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] md:text-[11px] mt-0.5">
                <span className="inline-flex items-center gap-1 text-[#00B4D8] font-medium">
                  <span className="w-2 h-2 rounded-full bg-[#00B4D8]" />
                  Event Kantor
                </span>
                <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  Cuti &amp; Izin
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Booking Mobil
                </span>
                <span className="inline-flex items-center gap-1 text-purple-400 font-medium">
                  <span className="w-2 h-2 rounded-full bg-purple-400" />
                  Deadline Jobdesk
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan Sebelumnya"
              className={`p-2 rounded-xl border cursor-pointer ${
                isDark
                  ? 'border-slate-800 bg-slate-950 hover:bg-slate-800'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setViewYear(todayDate.getFullYear());
                setViewMonth(todayDate.getMonth());
                setSelectedDayStr(todayDateStr);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                isDark
                  ? 'border-slate-800 bg-slate-950 hover:bg-slate-800 text-[#00B4D8]'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0277BD]'
              }`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan Berikutnya"
              className={`p-2 rounded-xl border cursor-pointer ${
                isDark
                  ? 'border-slate-800 bg-slate-950 hover:bg-slate-800'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-1.5 md:gap-2 mb-2 text-center">
          {DAY_HEADERS.map((dh) => (
            <div
              key={dh}
              className={`text-[10px] md:text-xs font-mono font-semibold uppercase tracking-wider py-1 ${mutedText}`}
            >
              {dh}
            </div>
          ))}
        </div>

        {/* Calendar Cells */}
        <div className="grid grid-cols-7 gap-1.5 md:gap-2">
          {calendarCells.map((cell) => {
            const visibleLeaves =
              typeFilter === 'ALL' || typeFilter === 'Cuti' ? cell.leaves : [];
            const visibleOffice =
              typeFilter === 'ALL' || typeFilter === 'Event Kantor'
                ? cell.officeEvents
                : [];
            const visibleCars =
              typeFilter === 'ALL' || typeFilter === 'Booking Mobil Operasional'
                ? cell.carBookings
                : [];
            const visibleTasks =
              typeFilter === 'ALL' || typeFilter === 'Task Deadline'
                ? cell.deadlineTasks
                : [];

            const totalItems =
              visibleOffice.length +
              visibleLeaves.length +
              visibleCars.length +
              visibleTasks.length;

            // Soft tinted background based on primary category on that day
            let cellTintClass = isDark
              ? 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
              : 'bg-slate-50/70 border-slate-200 hover:border-slate-300';
            if (visibleOffice.length > 0) {
              cellTintClass = isDark
                ? 'bg-[#00B4D8]/10 border-[#00B4D8]/35 hover:border-[#00B4D8]'
                : 'bg-sky-50 border-sky-200 hover:border-sky-400';
            } else if (visibleLeaves.length > 0) {
              cellTintClass = isDark
                ? 'bg-amber-500/10 border-amber-500/35 hover:border-amber-400'
                : 'bg-amber-50 border-amber-200 hover:border-amber-400';
            } else if (visibleCars.length > 0) {
              cellTintClass = isDark
                ? 'bg-emerald-500/10 border-emerald-500/35 hover:border-emerald-400'
                : 'bg-emerald-50 border-emerald-200 hover:border-emerald-400';
            } else if (visibleTasks.length > 0) {
              cellTintClass = isDark
                ? 'bg-purple-500/10 border-purple-500/35 hover:border-purple-400'
                : 'bg-purple-50 border-purple-200 hover:border-purple-400';
            }

            const isToday = cell.dateStr === todayDateStr;
            const isSelected = cell.dateStr === selectedDayStr;

            // Collect people initials for avatar stack
            const avatarNames: string[] = [
              ...visibleOffice.map((ev) => ev.picName || ev.title),
              ...visibleLeaves.map((lv) => lv.staffName),
              ...visibleCars.map((car) => car.picName || car.title),
              ...visibleTasks.map((t) => t.assigneeName || t.taskName),
            ].filter(Boolean);
            const uniqueInitials = Array.from(
              new Set(avatarNames.map((n) => getInitials(n)))
            ).slice(0, 3);

            // Primary title preview
            const firstAgendaTitle =
              visibleOffice[0]?.title ||
              visibleLeaves[0]?.badgeLabel ||
              visibleCars[0]?.vehicleName ||
              visibleCars[0]?.title ||
              visibleTasks[0]?.title ||
              visibleTasks[0]?.taskName ||
              '';

            return (
              <button
                key={cell.dateStr}
                type="button"
                data-testid={`calendar-day-${cell.dateStr}`}
                onClick={() => handleSelectDayOnCalendar(cell.dateStr)}
                className={`min-h-[68px] sm:min-h-[96px] md:min-h-[112px] p-1.5 sm:p-2 rounded-2xl border text-left flex flex-col justify-between transition-all liquid-card-hover cursor-pointer ${cellTintClass} ${
                  !cell.isCurrentMonth ? 'opacity-40' : ''
                } ${
                  isSelected
                    ? 'ring-2 ring-[#00B4D8] ring-offset-1 ring-offset-transparent'
                    : ''
                }`}
              >
                {/* Top: Circular Date Badge */}
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-bold ${
                      isToday
                        ? 'bg-[#00B4D8] text-slate-950 shadow-sm'
                        : isDark
                        ? 'bg-slate-900/80 text-slate-200'
                        : 'bg-white/90 text-slate-800 border border-slate-200/80'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  {totalItems > 1 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-[#00B4D8]/20 text-[#00B4D8]">
                      +{totalItems}
                    </span>
                  )}
                </div>

                {/* Middle: Primary Event Title */}
                {firstAgendaTitle && (
                  <p className="hidden sm:block text-[10px] md:text-[11px] font-semibold leading-tight line-clamp-2 mt-1 break-words">
                    {firstAgendaTitle}
                  </p>
                )}

                {/* Bottom: Avatar Stack + Mobile Dot Indicators */}
                <div className="flex items-center justify-between gap-1 mt-1 w-full">
                  <div className="flex items-center gap-0.5 sm:hidden">
                    {visibleOffice.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00B4D8]" />
                    )}
                    {visibleLeaves.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    )}
                    {visibleCars.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    )}
                    {visibleTasks.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                    )}
                  </div>

                  {uniqueInitials.length > 0 && (
                    <div className="hidden sm:flex -space-x-1.5 ml-auto">
                      {uniqueInitials.map((ini, idx) => (
                        <span
                          key={`${ini}-${idx}`}
                          className="w-5 h-5 rounded-full bg-gradient-to-br from-[#0277BD] to-[#00B4D8] text-white text-[9px] font-bold flex items-center justify-center ring-1 ring-slate-900"
                        >
                          {ini}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SLIDE-OVER DETAIL DRAWER (Opens when clicking any date cell) */}
      <AnimatePresence>
        {isDayViewModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsDayViewModalOpen(false)}
            className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              data-testid="calendar-day-detail-drawer"
              className={`w-full max-w-md h-full overflow-y-auto p-5 sm:p-6 border-l shadow-2xl space-y-5 ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-100'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2 border-b border-slate-800/40 pb-3.5">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#00B4D8] font-bold">
                    Detail Agenda Harian
                  </span>
                  <h3 className="text-lg font-bold font-display">
                    {formatIndonesianDateWithDay(selectedDayStr, 'full')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDayViewModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Actions for Selected Day */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsDayViewModalOpen(false);
                    setIsAddEventModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Event di Tanggal Ini</span>
                </button>
                {onOpenLeaveRequestModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsDayViewModalOpen(false);
                      onOpenLeaveRequestModal('ANNUAL_LEAVE');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      isDark
                        ? 'border-slate-700 bg-slate-950 text-slate-200'
                        : 'border-slate-300 bg-slate-50 text-slate-800'
                    }`}
                  >
                    Ajukan Cuti / Izin
                  </button>
                )}
              </div>

              {/* 1. Event Kantor */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#00B4D8]">
                  Event Kantor ({selectedDayCell.officeEvents.length})
                </h4>
                {selectedDayCell.officeEvents.length === 0 ? (
                  <p className={`text-xs ${mutedText}`}>
                    Tidak ada Event Kantor pada tanggal ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDayCell.officeEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className={`p-3 rounded-2xl border text-xs space-y-1 ${
                          isDark
                            ? 'bg-slate-950/75 border-[#00B4D8]/30'
                            : 'bg-sky-50 border-sky-200'
                        }`}
                      >
                        <p className="font-bold text-sm">{ev.title}</p>
                        <p className={`flex items-center gap-1.5 ${mutedText}`}>
                          <MapPin className="w-3.5 h-3.5 text-[#00B4D8]" />
                          <span>{ev.location}</span>
                        </p>
                        <p className={`flex items-center gap-1.5 font-mono text-[11px] ${mutedText}`}>
                          <Clock className="w-3 h-3" />
                          <span>{ev.timeSlot}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Karyawan Cuti / Izin / Tukar Off */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Cuti, Izin &amp; Tukar Off ({selectedDayCell.leaves.length})
                </h4>
                {selectedDayCell.leaves.length === 0 ? (
                  <p className={`text-xs ${mutedText}`}>
                    Tidak ada karyawan cuti / izin pada tanggal ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDayCell.leaves.map((lv) => (
                      <div
                        key={lv.id}
                        className={`p-3 rounded-2xl border text-xs space-y-1.5 ${
                          isDark
                            ? 'bg-slate-950/75 border-amber-500/30'
                            : 'bg-amber-50 border-amber-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold">{lv.badgeLabel}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-400">
                            {lv.leaveType}
                          </span>
                        </div>
                        <p className={mutedText}>{lv.reason}</p>
                        <button
                          type="button"
                          onClick={() => onSyncLeaveToGoogleCalendar(lv)}
                          className="text-[11px] font-semibold text-[#00B4D8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Sync ke Google Calendar</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Jadwal & Log Booking Mobil Operasional */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Booking Mobil Operasional ({selectedDayCell.carBookings.length})
                </h4>
                {selectedDayCell.carBookings.length === 0 ? (
                  <p className={`text-xs ${mutedText}`}>
                    Tidak ada jadwal penggunaan mobil operasional pada tanggal ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDayCell.carBookings.map((car) => (
                      <div
                        key={car.id}
                        className={`p-3 rounded-2xl border text-xs space-y-1.5 ${
                          isDark
                            ? 'bg-slate-950/75 border-emerald-500/30'
                            : 'bg-emerald-50 border-emerald-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <p className="font-bold flex items-center gap-1.5">
                              <Car className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{car.vehicleName || car.title}</span>
                            </p>
                            <p className={mutedText}>{car.title}</p>
                            <p className={`font-mono text-[11px] ${mutedText}`}>
                              {car.timeSlot} · {car.location}
                            </p>
                            {car.picName && (
                              <p className="text-[11px] text-[#00B4D8]">
                                PIC: {car.picName}
                              </p>
                            )}
                          </div>
                          {canManageBookingSchedules && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleOpenEditCarBookingModal(car)}
                                title="Edit Jadwal Booking"
                                className="p-1.5 rounded-lg bg-slate-800/70 text-[#00B4D8] hover:bg-slate-700 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCarBookingItem(car.id)}
                                title="Batalkan Booking"
                                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Deadline Jobdesk */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                    Deadline Jobdesk ({selectedDayCell.deadlineTasks.length})
                  </h4>
                  {onOpenTasksTab && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDayViewModalOpen(false);
                        onOpenTasksTab();
                      }}
                      className="text-[11px] font-semibold text-[#00B4D8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Buka Board Jobdesk</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {selectedDayCell.deadlineTasks.length === 0 ? (
                  <p className={`text-xs ${mutedText}`}>
                    Tidak ada deadline jobdesk pada tanggal ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDayCell.deadlineTasks.map((task) => (
                      <div
                        key={task.id}
                        className={`p-3 rounded-2xl border text-xs flex items-center justify-between gap-2 ${
                          isDark
                            ? 'bg-slate-950/75 border-purple-500/30'
                            : 'bg-purple-50 border-purple-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-bold flex items-center gap-1.5 truncate">
                            <CheckSquare className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                            <span className="truncate">
                              {task.title || task.taskName}
                            </span>
                          </p>
                          <p className={`text-[11px] ${mutedText}`}>
                            Pelaksana: {task.assigneeName}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            task.completed || task.is_completed
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}
                        >
                          {task.completed || task.is_completed ? 'Done' : 'Active'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Tambah Event Kantor */}
      {isAddEventModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="add-calendar-event-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreateEntry}
            className={`w-full max-w-md rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl liquid-enter ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#00B4D8] font-bold">
                  Agenda Perusahaan
                </span>
                <h3 className="text-base font-bold font-display">
                  Tambah Event Kantor
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEventModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Judul Event *
              </label>
              <input
                type="text"
                required
                value={eventTitleInput}
                onChange={(e) => setEventTitleInput(e.target.value)}
                placeholder="Contoh: Pitching Client / Townhall Futari"
                className={`w-full px-3 py-2 rounded-xl text-xs border ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Lokasi Event
              </label>
              <input
                type="text"
                value={eventLocationInput}
                onChange={(e) => setEventLocationInput(e.target.value)}
                placeholder="Futari HQ / Venue"
                className={`w-full px-3 py-2 rounded-xl text-xs border ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 min-w-0">
              <div className="min-w-0 overflow-hidden">
                <label className="block text-xs font-semibold mb-1">
                  Mulai *
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={`w-full max-w-full min-w-0 box-border block appearance-none px-2.5 py-2 rounded-xl text-xs font-mono border ${
                    isDark
                      ? 'bg-slate-950 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
                {startDate && (
                  <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                    {formatIndonesianDateWithDay(startDate, 'full')}
                  </p>
                )}
              </div>
              <div className="min-w-0 overflow-hidden">
                <label className="block text-xs font-semibold mb-1">
                  Selesai *
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={`w-full max-w-full min-w-0 box-border block appearance-none px-2.5 py-2 rounded-xl text-xs font-mono border ${
                    isDark
                      ? 'bg-slate-950 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
                {endDate && (
                  <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                    {formatIndonesianDateWithDay(endDate, 'full')}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Catatan / Keterangan
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Detail singkat agenda..."
                className={`w-full px-3 py-2 rounded-xl text-xs border ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            {formError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddEventModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 cursor-pointer"
              >
                Simpan Event
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Edit Booking Mobil Operasional (PIC / Admin / Exec) */}
      {editingCarBooking && canManageBookingSchedules && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveEditedCarBooking}
            className={`w-full max-w-md rounded-3xl border p-5 sm:p-6 space-y-3.5 shadow-2xl liquid-enter ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-display">
                Edit Jadwal Booking Mobil
              </h3>
              <button
                type="button"
                onClick={() => setEditingCarBooking(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              value={editVehicleName}
              onChange={(e) => setEditVehicleName(e.target.value)}
              placeholder="Kendaraan"
              className={`w-full px-3 py-2 rounded-xl text-xs border ${
                isDark
                  ? 'bg-slate-950 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
            <input
              type="text"
              value={editBookingTitle}
              onChange={(e) => setEditBookingTitle(e.target.value)}
              placeholder="Keperluan"
              className={`w-full px-3 py-2 rounded-xl text-xs border ${
                isDark
                  ? 'bg-slate-950 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={editStartDate}
                onChange={(e) => setEditStartDate(e.target.value)}
                className={`w-full max-w-full min-w-0 box-border block appearance-none px-2.5 py-2 rounded-xl text-xs font-mono border ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
              <input
                type="date"
                value={editEndDate}
                onChange={(e) => setEditEndDate(e.target.value)}
                className={`w-full max-w-full min-w-0 box-border block appearance-none px-2.5 py-2 rounded-xl text-xs font-mono border ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>
            <input
              type="text"
              value={editTimeSlot}
              onChange={(e) => setEditTimeSlot(e.target.value)}
              placeholder="Jam Penggunaan"
              className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${
                isDark
                  ? 'bg-slate-950 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
            <input
              type="text"
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
              placeholder="Tujuan"
              className={`w-full px-3 py-2 rounded-xl text-xs border ${
                isDark
                  ? 'bg-slate-950 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingCarBooking(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}
    </motion.div>
  );
};
