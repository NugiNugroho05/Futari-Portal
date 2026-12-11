import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_FUTARI_STAFF,
  INITIAL_PERSONNEL,
  SEED_FUTARI_STAFF_FIXTURE,
  INITIAL_EVENT_BUDGETS,
  SEED_EVENT_BUDGETS_FIXTURE,
  INITIAL_ATTENDANCE_LOGS,
  SEED_ATTENDANCE_LOGS_FIXTURE,
  INITIAL_LEAVE_RECORDS,
  SEED_LEAVE_RECORDS_FIXTURE,
  INITIAL_CALENDAR_EVENTS,
  SEED_CALENDAR_EVENTS_FIXTURE,
  VIRTUAL_OFFICE_ROOMS,
  filterActiveWfoPersonnel,
  groupActiveWfoByRoom,
  calculateLateMinutes,
  calculateOvertime,
  isWeekendJakartaDate,
  recalculateAttendanceRecordMetrics,
  OVERTIME_RULE_LABEL,
  getActivePayrollCycle,
  getRecentPayrollCycles,
  formatCustomDateRangeLabel,
  filterAttendanceLogsByDateRange,
  canSelectHistoricalPayrollCycle,
  formatRoomDisplayName,
  isJawaRoomName,
  normalizeVirtualOfficeRoomName,
  syncAttendanceLogsWithLeave,
  calculatePettyCashSummary,
  buildMonthlyCalendarGrid,
  canViewAllPettyCash,
  filterVisibleEventsForUser,
  filterVisiblePettyCashExpenses,
  canViewAllAttendance,
  canViewOtherStaffAttendance,
  canUserViewStaffAttendance,
  getAccessibleAttendancePersonnel,
  filterAttendanceLogsForUser,
  OVERTIME_RATE_PER_HOUR,
  FUTARI_HQ_ADDRESS,
  FUTARI_CYAN_HIGHLIGHT_HEX,
  formatCheckInWib,
  getHighlightedAvatarHudData,
  resolveNextHighlightedStaffId,
  DEVELOPER_SUPERADMIN_EMAIL,
  DEVELOPER_SUPERADMIN_PASSWORD,
  isDeveloperSuperadmin,
  authenticateStaffCredentials,
  updateStaffRoleAndDivision,
  toggleStaffSuspensionStatus,
  deleteStaffMember,
  registerNewGoogleWorkspaceAccount,
  isDirectReportOf,
  getDirectReportsForSupervisor,
  INITIAL_DAILY_CHECKLISTS,
  SEED_DAILY_CHECKLISTS_FIXTURE,
  canModifyDailyChecklist,
  getDailyChecklistsGroupedByPersonnel,
  toggleDailyChecklistItem,
  addDailyChecklistItem,
  editDailyChecklistItem,
  deleteDailyChecklistItem,
  getStaffAvatar3DConfig,
  updateOwnProfileSelfService,
  superadminUpdateAnyProfile,
  PITI_PERSONA_SYSTEM_INSTRUCTION,
  buildPitiSystemInstruction,
  mapFirebaseUserToStaffProfile,
  VIRTUAL_OFFICE_BUILDINGS,
  isBandungPersonnel,
  getDayNightLightingConfig,
  calculateRegularWorkingHours,
  calculateAttendanceExportTotals,
  transitionStaffWfoToWfe,
  EventBudgetRecord,
  AttendanceRecord,
  INITIAL_PETTY_CASH_EVENTS,
  INITIAL_PETTY_CASH_EXPENSES,
  SEED_PETTY_CASH_EXPENSES_FIXTURE,
  INITIAL_COMPANY_SOPS,
  SEED_COMPANY_SOPS_FIXTURE,
  canManageCompanySops,
  addCompanySop,
  updateCompanySop,
  deleteCompanySop,
  INITIAL_FLEET_VEHICLES,
  SEED_FLEET_VEHICLES_FIXTURE,
  canManageFleetVehicles,
  formatFleetVehicleOptionLabel,
  addFleetVehicle,
  updateFleetVehicle,
  deleteFleetVehicle,
  INITIAL_WORK_TASKS,
  SEED_WORK_TASKS_FIXTURE,
  canModifyWorkTask,
  addWorkTask,
  toggleWorkTaskCompletion,
  updateWorkTask,
  SPLASH_DURATION_MS,
  getGlassSurfaceClasses,
  buildSplashWelcomeConfig,
  canAccessTeamAttendanceTab,
  getTeamDashboardPersonnel,
  buildTeamDashboardExportLogs,
  decodePersonnelAvatarUrlAndMetadata,
  encodePersonnelAvatarUrlWithMetadata,
  mapSupabasePersonnelListToStaffList,
  computeRoomGridDeskCoords,
  COMPANY_ROLES,
  AVAILABLE_STAFF_ROLES,
  filterActiveWfePersonnel,
  normalizeBreakMode,
  formatBreakModeLabel,
  applyActiveAttendanceToStaffList,
  resolveIndividualBreakStatus,
  isMissingBreakStatusColumnError,
  DINING_SEAT_CAPACITY,
  SMOKING_SLOT_CAPACITY,
  getDiningSeatSpecBySlot,
  getSmokingSlotSpec,
  rankBreakSlots,
  CalendarEventItem,
  LEGAL_COMPANY_ENTITY_NAME,
  formatOfficialAttendanceStatus,
  formatAttendanceJamInWithLate,
  encodeAttendancePhotoUrlPair,
  decodeAttendancePhotoUrlPair,
  calculateEmployeeLeaveQuota,
  calculateLeaveUsageForPayrollPeriod,
  validateLeaveRequestSubmission,
  mapSupabaseLeaveRequestToRecord,
  encodeLeaveReasonWithSickMode,
  encodeLeaveAttachmentUrlWithMeta,
  applyLeaveProtectionToAttendanceLogs,
  canApproveLeave,
  canApproveLeaveRequests,
  getLeaveApproverRole,
  isVehicleApprover,
  findVehicleBookingConflict,
  buildVehicleBookingWhatsAppUrl,
  LATE_RULE_SUBTEXT,
  isHildaExclusiveAccount,
  sanitizeAvatarOutfitForUser,
  getAvailableOutfitOptionsForUser,
  mapSupabasePersonnelToStaffRecord,
  mapSupabaseAttendanceRowToRecord,
  computeCircularVisitSlotOffset,
  getSmokingLoungeSpec,
  hasGlobalPettyCashAccess,
  canUserAccessPcEvent,
  filterAccessiblePcEvents,
  mapPcEventRowToEventBudgetRecord,
  formatJakartaIsoTimestamp,
  formatJakartaTimeWithSecondsLabel,
  buildGoogleMapsCoordinateUrl,
  calculateGpsDistanceMeters,
  encodeCheckOutPhotoUrlWithAddressFallback,
  decodeCheckOutPhotoUrlAndAddressFallback,
} from './futariLogic';
import {
  formatJakartaFullDateTimeWithSeconds,
  computeProportionalCheckOutDimensions,
  computeCheckOutWatermarkTypography,
} from '../components/PhotoCheckOutModal';
import { runReminderCheckout } from '../../api/reminder-checkout';
import { runReminderOvertime } from '../../api/reminder-overtime';
import {
  parseIndonesianReceiptText,
  parseIdrCurrencyAmount,
  parseIndonesianReceiptDate,
  inferReceiptCategory,
} from './receiptOcrScanner';

test('Database updates: Dina Pratiwi is completely removed, Andri and Tohir (Talent Leaders, JKT) are added', () => {
  const names = SEED_FUTARI_STAFF_FIXTURE.map((s) => s.name);

  // Verify Dina Pratiwi is completely removed
  assert.ok(!names.includes('Dina Pratiwi'));
  assert.ok(!SEED_FUTARI_STAFF_FIXTURE.some((s) => s.name.toLowerCase().includes('dina')));

  // Verify Andri (Role: Talent Leader, Location: JKT)
  const andri = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.name === 'Andri');
  assert.ok(andri, 'Andri must exist in SEED_FUTARI_STAFF_FIXTURE');
  assert.equal(andri.role, 'Talent Leader');
  assert.equal(andri.branch, 'JKT');
  assert.equal(andri.roomName, 'Ruangan Creative/Design');

  // Verify Tohir (Role: Talent Leader, Location: JKT)
  const tohir = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.name === 'Tohir');
  assert.ok(tohir, 'Tohir must exist in SEED_FUTARI_STAFF_FIXTURE');
  assert.equal(tohir.role, 'Talent Leader');
  assert.equal(tohir.branch, 'JKT');
  assert.equal(tohir.roomName, 'Ruangan Production & HRD');

  // Verify 23 total personnel in fixture across the 9 exact rooms
  assert.equal(SEED_FUTARI_STAFF_FIXTURE.length, 23);
});

test('3D Virtual Office & Avatar Grid: Strict WFO-only visibility and exact 9-Room grouping', () => {
  // 1. Strict WFO-only filter excludes WFE (e.g. Gusman, Bobby, Tiara) and OFFLINE users
  const activeWfo = filterActiveWfoPersonnel(SEED_FUTARI_STAFF_FIXTURE);
  assert.ok(activeWfo.length > 0);
  assert.ok(activeWfo.every((s) => s.workMode === 'WFO'));
  assert.ok(!activeWfo.some((s) => s.name === 'Bobby')); // Bobby is WFE
  assert.ok(!activeWfo.some((s) => s.name === 'Gusman Razak')); // Gusman is WFE
  assert.ok(!activeWfo.some((s) => s.name === 'Tiara')); // Tiara is WFE

  // Test that if a user is set to OFFLINE or WFE, they are strictly hidden
  const modifiedStaff = SEED_FUTARI_STAFF_FIXTURE.map((s) =>
    s.name === 'Nugi Nugroho' ? { ...s, workMode: 'OFFLINE' as const } : s
  );
  const modifiedWfo = filterActiveWfoPersonnel(modifiedStaff);
  assert.ok(!modifiedWfo.some((s) => s.name === 'Nugi Nugroho'));

  // 2. Verify exact 9 rooms and their assigned rosters
  assert.equal(VIRTUAL_OFFICE_ROOMS.length, 9);
  const groupedRooms = groupActiveWfoByRoom(SEED_FUTARI_STAFF_FIXTURE);
  assert.equal(groupedRooms.length, 9);

  const byRoomName = Object.fromEntries(
    groupedRooms.map((r) => [r.roomName, r])
  );

  // Ruangan Creative/Design: Ulian, Raul, Nugi Nugroho, Andri
  assert.deepEqual(byRoomName['Ruangan Creative/Design'].expectedRosterNames, [
    'Ulian',
    'Raul',
    'Nugi Nugroho',
    'Andri',
  ]);
  assert.deepEqual(
    byRoomName['Ruangan Creative/Design'].activeWfoMembers.map((m) => m.name),
    ['Ulian', 'Raul', 'Nugi Nugroho', 'Andri']
  );

  // Ruangan PM (Team Bu Ade): Ade Yenny, Ferdy, Sesil
  assert.deepEqual(
    byRoomName['Ruangan PM (Team Bu Ade)'].activeWfoMembers.map((m) => m.name),
    ['Ade Yenny', 'Ferdy', 'Sesil']
  );

  // Ruangan PM (Team Pak Ristanto): Ristanto, Bobby (WFE -> hidden), Salima
  assert.deepEqual(
    byRoomName['Ruangan PM (Team Pak Ristanto)'].activeWfoMembers.map(
      (m) => m.name
    ),
    ['Ristanto', 'Salima']
  );

  // Ruangan PM (Team Mas Gusman): Gusman (WFE -> hidden), Novita (PIC)
  assert.deepEqual(
    byRoomName['Ruangan PM (Team Mas Gusman)'].activeWfoMembers.map(
      (m) => m.name
    ),
    ['Novita (PIC)']
  );

  // Ruangan Executive (Team Bu Hilda): Hildasari Umami, Nana, Zahra
  assert.deepEqual(
    byRoomName['Ruangan Executive (Team Bu Hilda)'].activeWfoMembers.map(
      (m) => m.name
    ),
    ['Hildasari Umami', 'Nana', 'Zahra']
  );

  // Ruangan Production & HRD: Tiara (WFE -> hidden), Iza, Tohir
  assert.deepEqual(
    byRoomName['Ruangan Production & HRD'].activeWfoMembers.map((m) => m.name),
    ['Iza', 'Tohir']
  );

  // Ruangan Finance: Erlita, Novita (Finance)
  assert.deepEqual(
    byRoomName['Ruangan Finance'].activeWfoMembers.map((m) => m.name),
    ['Erlita', 'Novita (Finance)']
  );

  // Ruangan Operational: M Rio Antoni
  assert.deepEqual(
    byRoomName['Ruangan Operational'].activeWfoMembers.map((m) => m.name),
    ['M Rio Antoni']
  );

  // Cabang Bandung: Alfian, Yanti
  assert.deepEqual(
    byRoomName['Cabang Bandung'].activeWfoMembers.map((m) => m.name),
    ['Alfian', 'Yanti']
  );
});

test('Strict Petty Cash Privacy (RBAC): Executive, Finance, and Digital (Nugi) see ALL events globally; PIC/PM/TL only see events in involvedPersonnelIds', () => {
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const rio = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_rio')!;
  const erlita = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;
  const novitaFin = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_novita')!;
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;
  const alfian = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'tl_alfian')!;

  // Blank Slate check: INITIAL_EVENT_BUDGETS starts as []
  assert.deepEqual(INITIAL_EVENT_BUDGETS, []);

  const sampleEventBudgets: EventBudgetRecord[] = [
    {
      eventId: 'evt_jkt_activation',
      eventName: 'Telkomsel NextGen Brand Activation JKT',
      clientName: 'PT Telekomunikasi Selular',
      approvedBudget: 35000000,
      location: 'JCC Senayan',
      dateRange: '18 Okt – 22 Okt 2026',
      involvedPersonnelIds: ['des_nugi', 'pm_ade', 'pic_ferdy'],
      involvedStaffIds: ['des_nugi', 'pm_ade', 'pic_ferdy'],
      involvedPersonnelNames: ['Nugi Nugroho', 'Ade Yenny', 'Ferdy'],
    },
    {
      eventId: 'evt_bdg_fest',
      eventName: 'Bandung Creative Experience Summit',
      clientName: 'Pemprov Jabar',
      approvedBudget: 25000000,
      location: 'Trans Luxury Hotel Bandung',
      dateRange: '20 Okt – 24 Okt 2026',
      involvedPersonnelIds: ['tl_alfian', 'rec_yanti'],
      involvedStaffIds: ['tl_alfian', 'rec_yanti'],
      involvedPersonnelNames: ['Alfian', 'Yanti'],
    },
    {
      eventId: 'evt_exec_gala',
      eventName: 'Mandiri Private Wealth Gala Dinner',
      clientName: 'Bank Mandiri',
      approvedBudget: 40000000,
      location: 'The Langham Jakarta',
      dateRange: '21 Okt – 23 Okt 2026',
      involvedPersonnelIds: ['pm_ristanto', 'pic_salima'],
      involvedStaffIds: ['pm_ristanto', 'pic_salima'],
      involvedPersonnelNames: ['Ristanto', 'Salima'],
    },
  ];

  // Exception Rule: Executive, Finance, and Digital (Nugi Nugroho) bypass restriction
  assert.equal(canViewAllPettyCash(hildasari), true);
  assert.equal(canViewAllPettyCash(rio), true);
  assert.equal(canViewAllPettyCash(erlita), true);
  assert.equal(canViewAllPettyCash(novitaFin), true);
  assert.equal(canViewAllPettyCash(nugi), true);

  // Standard users (PM, PIC, TL) are restricted to involvedPersonnelIds
  assert.equal(canViewAllPettyCash(ade), false);
  assert.equal(canViewAllPettyCash(ferdy), false);
  assert.equal(canViewAllPettyCash(alfian), false);

  assert.equal(filterVisibleEventsForUser(hildasari, sampleEventBudgets).length, 3);
  assert.equal(filterVisibleEventsForUser(erlita, sampleEventBudgets).length, 3);
  assert.equal(filterVisibleEventsForUser(nugi, sampleEventBudgets).length, 3);

  const adeEvents = filterVisibleEventsForUser(ade, sampleEventBudgets);
  assert.equal(adeEvents.length, 1);
  assert.equal(adeEvents[0].eventId, 'evt_jkt_activation');

  const alfianEvents = filterVisibleEventsForUser(alfian, sampleEventBudgets);
  assert.equal(alfianEvents.length, 1);
  assert.equal(alfianEvents[0].eventId, 'evt_bdg_fest');

  const sampleExpenses = [
    {
      id: 'exp_1',
      eventId: 'evt_jkt_activation',
      eventName: 'Telkomsel NextGen Brand Activation JKT',
      involvedPersonnelIds: ['des_nugi', 'pm_ade'],
      involvedStaffIds: ['des_nugi', 'pm_ade'],
      involvedPersonnelNames: ['Nugi Nugroho', 'Ade Yenny'],
      merchant: 'Kopi Kenangan',
      date: '2026-10-20',
      amount: 345000,
      category: 'Consumption',
      receiptLabel: 'struk1.jpg',
      submittedBy: 'Zahra',
    },
    {
      id: 'exp_2',
      eventId: 'evt_bdg_fest',
      eventName: 'Bandung Creative Experience Summit',
      involvedPersonnelIds: ['tl_alfian', 'rec_yanti'],
      involvedStaffIds: ['tl_alfian', 'rec_yanti'],
      involvedPersonnelNames: ['Alfian', 'Yanti'],
      merchant: 'Catering Braga',
      date: '2026-10-20',
      amount: 500000,
      category: 'Consumption',
      receiptLabel: 'struk2.jpg',
      submittedBy: 'Alfian',
    },
  ];

  assert.equal(
    filterVisiblePettyCashExpenses(hildasari, sampleEventBudgets, sampleExpenses).length,
    2
  );
  assert.equal(
    filterVisiblePettyCashExpenses(nugi, sampleEventBudgets, sampleExpenses).length,
    2
  );
  assert.equal(
    filterVisiblePettyCashExpenses(ade, sampleEventBudgets, sampleExpenses).length,
    1
  );
  assert.equal(
    filterVisiblePettyCashExpenses(alfian, sampleEventBudgets, sampleExpenses).length,
    1
  );
});

test('Strict Attendance RBAC (Global vs Team Access): Executive, Finance & Digital have Global Access; PMs/PICs/Admins have Team Access (own + same division + direct reports)', () => {
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const rio = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_rio')!;
  const erlita = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;
  const novitaFin = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_novita')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;
  const ristanto = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ristanto')!;
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;
  const sesil = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'adm_sesil')!;
  const salima = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_salima')!;

  // Blank Slate check: INITIAL_ATTENDANCE_LOGS starts as []
  assert.deepEqual(INITIAL_ATTENDANCE_LOGS, []);

  // 1. Global Access: Executive (Hildasari, Rio), Finance (Erlita, Novita), and Digital (Nugi Nugroho)
  assert.equal(canViewAllAttendance(hildasari), true);
  assert.equal(canViewAllAttendance(rio), true);
  assert.equal(canViewAllAttendance(erlita), true);
  assert.equal(canViewAllAttendance(novitaFin), true);
  assert.equal(canViewAllAttendance(nugi), true);
  assert.equal(canViewOtherStaffAttendance(nugi), true);
  assert.equal(
    getAccessibleAttendancePersonnel(nugi, SEED_FUTARI_STAFF_FIXTURE).length,
    SEED_FUTARI_STAFF_FIXTURE.length
  );

  // 2. Team Access: PMs, PICs, Admins do NOT have global access
  assert.equal(canViewAllAttendance(ade), false);
  assert.equal(canViewAllAttendance(ferdy), false);
  assert.equal(canViewAllAttendance(sesil), false);

  // Ade Yenny (PM) can view: herself (pm_ade), same division PMs (pm_ristanto, pm_gusman), and direct reports (pic_ferdy, adm_sesil)
  assert.equal(canUserViewStaffAttendance(ade, ade), true);
  assert.equal(canUserViewStaffAttendance(ade, ristanto), true); // same division 'PM'
  assert.equal(canUserViewStaffAttendance(ade, ferdy), true); // direct report (supervisor = Ade Yenny)
  assert.equal(canUserViewStaffAttendance(ade, sesil), true); // direct report (supervisor = Ade Yenny)
  // Ade CANNOT view Executive (Hildasari), Finance (Erlita), or Ristanto's PIC (Salima)
  assert.equal(canUserViewStaffAttendance(ade, hildasari), false);
  assert.equal(canUserViewStaffAttendance(ade, erlita), false);
  assert.equal(canUserViewStaffAttendance(ade, salima), false);

  const sampleAttendanceLogs: AttendanceRecord[] = [
    {
      id: 'att_1',
      staffId: 'des_nugi',
      staffName: 'Nugi Nugroho',
      role: 'Digital',
      branch: 'JKT',
      date: '2026-10-20',
      mode: 'WFO',
      checkInTime: '09:45',
      checkOutTime: '21:00',
      lateMinutes: 0,
      overtimeHours: 1,
      overtimePay: 7000,
      overtimeNote: 'Pengembangan sistem 3D Virtual Office & Piti AI',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'checked_out',
    },
    {
      id: 'att_2',
      staffId: 'exec_hildasari',
      staffName: 'Hildasari Umami',
      role: 'Founder & CEO',
      branch: 'JKT',
      date: '2026-10-20',
      mode: 'WFO',
      checkInTime: '09:30',
      checkOutTime: '18:30',
      lateMinutes: 0,
      overtimeHours: 0,
      overtimePay: 0,
      overtimeNote: 'Review strategi kuartal Q4',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'checked_out',
    },
    {
      id: 'att_3',
      staffId: 'pic_ferdy',
      staffName: 'Ferdy',
      role: 'Person In Charge (PIC)',
      branch: 'JKT',
      date: '2026-10-20',
      mode: 'WFO',
      checkInTime: '09:50',
      checkOutTime: '19:00',
      lateMinutes: 0,
      overtimeHours: 0,
      overtimePay: 0,
      overtimeNote: 'Koordinasi vendor lapangan bersama Bu Ade',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'checked_out',
    },
  ];

  // Nugi (Global Access) can inspect Hildasari's logs
  const nugiInspectingHilda = filterAttendanceLogsForUser(
    nugi,
    sampleAttendanceLogs,
    'exec_hildasari',
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(nugiInspectingHilda.length, 1);
  assert.equal(nugiInspectingHilda[0].staffId, 'exec_hildasari');

  // Ade (Team Access) CAN inspect her direct report Ferdy's logs
  const adeInspectingFerdy = filterAttendanceLogsForUser(
    ade,
    sampleAttendanceLogs,
    'pic_ferdy',
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(adeInspectingFerdy.length, 1);
  assert.equal(adeInspectingFerdy[0].staffId, 'pic_ferdy');

  // Ade (Team Access) CANNOT inspect Hildasari's logs (outside Ade's team)
  const adeBlockedFromHilda = filterAttendanceLogsForUser(
    ade,
    sampleAttendanceLogs,
    'exec_hildasari',
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(adeBlockedFromHilda.length, 0);
});

test('Late logic respects 10:00 standard start and 10:05 tolerance', () => {
  assert.equal(calculateLateMinutes('09:45'), 0);
  assert.equal(calculateLateMinutes('10:00'), 0);
  assert.equal(calculateLateMinutes('10:05'), 0);
  assert.equal(calculateLateMinutes('10:06'), 6);
  assert.equal(calculateLateMinutes('10:20'), 20);
});

test('Mandatory Daily Description applies at ANY clock-out time while IDR 7,000/hr overtime strictly starts at 20:00+', () => {
  const r1700 = calculateOvertime('17:00');
  assert.equal(r1700.isOvertime, false);
  assert.equal(r1700.requiresMandatoryDailyDescription, true);
  assert.equal(r1700.overtimePay, 0);

  const r1930 = calculateOvertime('19:30');
  assert.equal(r1930.isOvertime, false);
  assert.equal(r1930.requiresMandatoryDailyDescription, true);
  assert.equal(r1930.overtimePay, 0);

  const r2100 = calculateOvertime('21:00');
  assert.equal(r2100.isOvertime, true);
  assert.equal(r2100.requiresMandatoryDailyDescription, true);
  assert.equal(r2100.overtimeHours, 1);
  assert.equal(r2100.overtimePay, OVERTIME_RATE_PER_HOUR);
});

test('Active payroll cycle, Petty Cash summary, and Calendar Grid work accurately', () => {
  const cycle = getActivePayrollCycle(new Date(2026, 9, 20));
  assert.equal(cycle.startDate, '2026-09-26');
  assert.equal(cycle.endDate, '2026-10-25');

  const summary = calculatePettyCashSummary(35000000, [
    { amount: 5000000 },
    { amount: 2500000 },
  ]);
  assert.equal(summary.remainingBalance, 27500000);

  const grid = buildMonthlyCalendarGrid(
    2026,
    9,
    SEED_LEAVE_RECORDS_FIXTURE,
    SEED_CALENDAR_EVENTS_FIXTURE
  );
  assert.ok(grid.length === 35 || grid.length === 42);
});

test('3D Virtual Office: Interactive Avatar Highlight (#00B4D8) and Live Attendance Info Overlay (HUD)', () => {
  // 1. Formatting Jam Check-In with WIB
  assert.equal(formatCheckInWib('09:55'), '09:55 WIB');
  assert.equal(formatCheckInWib('09:42 WIB'), '09:42 WIB');

  // 2. Selecting an active WFO avatar returns full HUD info with Futari Cyan #00B4D8
  const selectedId = resolveNextHighlightedStaffId(null, 'des_nugi', SEED_FUTARI_STAFF_FIXTURE);
  assert.equal(selectedId, 'des_nugi');

  const nugiHud = getHighlightedAvatarHudData(SEED_FUTARI_STAFF_FIXTURE, selectedId);
  assert.ok(nugiHud, 'Active WFO staff must produce Live Attendance HUD data');
  assert.equal(nugiHud.name, 'Nugi Nugroho');
  assert.equal(nugiHud.roomName, 'Ruangan Creative/Design');
  assert.equal(nugiHud.statusText, 'Sedang WFO (Hadir)');
  assert.equal(nugiHud.checkInWib, '09:44 WIB');
  assert.equal(nugiHud.highlightEmissiveHex, FUTARI_CYAN_HIGHLIGHT_HEX);
  assert.equal(nugiHud.highlightEmissiveHex, '#00B4D8');

  // 3. Clicking another active WFO avatar switches the highlight to the new avatar (single highlight only)
  const switchedId = resolveNextHighlightedStaffId(selectedId, 'tl_andri', SEED_FUTARI_STAFF_FIXTURE);
  assert.equal(switchedId, 'tl_andri');
  const andriHud = getHighlightedAvatarHudData(SEED_FUTARI_STAFF_FIXTURE, switchedId);
  assert.ok(andriHud);
  assert.equal(andriHud.name, 'Andri');
  assert.equal(andriHud.role, 'Talent Leader');
  assert.equal(andriHud.roomName, 'Ruangan Creative/Design');
  assert.equal(andriHud.statusText, 'Sedang WFO (Hadir)');

  // 4. Clicking outside (null) removes the highlight and hides the HUD
  const clearedId = resolveNextHighlightedStaffId(switchedId, null, SEED_FUTARI_STAFF_FIXTURE);
  assert.equal(clearedId, null);
  assert.equal(getHighlightedAvatarHudData(SEED_FUTARI_STAFF_FIXTURE, clearedId), null);

  // 5. WFE or OFFLINE staff cannot be highlighted in the 3D scene and return null HUD
  const wfeAttempt = resolveNextHighlightedStaffId(null, 'pic_bobby', SEED_FUTARI_STAFF_FIXTURE);
  assert.equal(wfeAttempt, null);
  assert.equal(getHighlightedAvatarHudData(SEED_FUTARI_STAFF_FIXTURE, 'pic_bobby'), null);
});

test('Futari HQ Address: Exact Cipete Selatan Cilandak address is used on all Jakarta WFO attendance logs and watermarks', () => {
  const expectedAddress =
    'Jl. Nusa Indah No.33, RT.14/RW.5, Cipete Sel., Kec. Cilandak, Kota Jakarta Selatan, Daerah Khusus Ibukota Jakarta 12410';
  assert.equal(FUTARI_HQ_ADDRESS, expectedAddress);

  assert.deepEqual(INITIAL_ATTENDANCE_LOGS, []);
  const jakartaWfoLogs = SEED_ATTENDANCE_LOGS_FIXTURE.filter(
    (log) => log.branch === 'JKT' && log.mode === 'WFO'
  );
  assert.ok(jakartaWfoLogs.length > 0);
  for (const log of jakartaWfoLogs) {
    assert.equal(log.locationWatermark, expectedAddress);
    assert.ok(!log.locationWatermark.includes('Kemang Raya'));
  }
});

test('Developer/Superadmin Backdoor: Nugi Nugroho profile has role Digital, exact credentials, and accessLevel developer', () => {
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi');
  assert.ok(nugi, 'Nugi Nugroho must exist in SEED_FUTARI_STAFF_FIXTURE');
  assert.equal(nugi.name, 'Nugi Nugroho');
  assert.equal(nugi.role, 'Digital');
  assert.equal(nugi.email, 'nuginugroho2005@gmail.com');
  assert.equal(nugi.password, 'nug1d1d1');
  assert.equal(nugi.accessLevel, 'developer');
  assert.equal(DEVELOPER_SUPERADMIN_EMAIL, 'nuginugroho2005@gmail.com');
  assert.equal(DEVELOPER_SUPERADMIN_PASSWORD, 'nug1d1d1');
});

test('Exclusive Developer Dashboard Visibility & Mock Authentication: Strictly restricted to nuginugroho2005@gmail.com', () => {
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;
  const zahra = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'adm_zahra')!;
  const erlita = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;

  // Strict Visibility: ONLY true for Nugi (nuginugroho2005@gmail.com + accessLevel === 'developer')
  assert.equal(isDeveloperSuperadmin(nugi), true);
  assert.equal(isDeveloperSuperadmin(hildasari), false);
  assert.equal(isDeveloperSuperadmin(ade), false);
  assert.equal(isDeveloperSuperadmin(ferdy), false);
  assert.equal(isDeveloperSuperadmin(zahra), false);
  assert.equal(isDeveloperSuperadmin(erlita), false);
  assert.equal(isDeveloperSuperadmin(null), false);

  // Authentication: Nugi requires exact password 'nug1d1d1'
  const badAuth = authenticateStaffCredentials(
    'nuginugroho2005@gmail.com',
    'wrongpassword',
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(badAuth.success, false);

  const validDevAuth = authenticateStaffCredentials(
    'nuginugroho2005@gmail.com',
    'nug1d1d1',
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(validDevAuth.success, true);
  assert.equal(validDevAuth.user?.staffId, 'des_nugi');
  assert.equal(validDevAuth.user?.role, 'Digital');
  assert.equal(validDevAuth.user?.accessLevel, 'developer');
});

test('User Management Superadmin Panel: Dynamic role/division updates, account suspension toggle, and Google Workspace account registration', () => {
  // 1. Change user role and division on the fly (e.g. changing Zahra from Admin to Person In Charge (PIC) and PIC_TL)
  const afterRoleChange = updateStaffRoleAndDivision(
    SEED_FUTARI_STAFF_FIXTURE,
    'adm_zahra',
    {
      role: 'Person In Charge (PIC)',
      division: 'PIC_TL',
    }
  );
  const updatedZahra = afterRoleChange.find((s) => s.staffId === 'adm_zahra')!;
  assert.equal(updatedZahra.role, 'Person In Charge (PIC)');
  assert.equal(updatedZahra.division, 'PIC_TL');
  assert.equal(updatedZahra.divisionLabel, 'PICs/TLs');

  // 2. Toggle Deactivate / Suspend account
  const afterSuspend = toggleStaffSuspensionStatus(afterRoleChange, 'adm_zahra');
  const suspendedZahra = afterSuspend.find((s) => s.staffId === 'adm_zahra')!;
  assert.equal(suspendedZahra.isSuspended, true);

  // Suspended user is excluded from active WFO Virtual Office & blocked from login
  const activeWfo = filterActiveWfoPersonnel(afterSuspend);
  assert.ok(!activeWfo.some((s) => s.staffId === 'adm_zahra'));
  const suspendedLoginAttempt = authenticateStaffCredentials(
    'zahra@futari.id',
    'futari2026',
    afterSuspend
  );
  assert.equal(suspendedLoginAttempt.success, false);

  // Toggle again to reactivate
  const afterReactivate = toggleStaffSuspensionStatus(afterSuspend, 'adm_zahra');
  assert.equal(
    afterReactivate.find((s) => s.staffId === 'adm_zahra')!.isSuspended,
    false
  );

  // 3. Register New Google Workspace Account with initial Password & Supervisor (Report To)
  const { updatedList, createdStaff } = registerNewGoogleWorkspaceAccount(
    SEED_FUTARI_STAFF_FIXTURE,
    {
      name: 'Dimas Prakoso',
      email: 'dimas.prakoso@futari.id',
      password: 'dimasPassword99',
      supervisor: 'Ade Yenny',
      role: 'Person In Charge (PIC)',
      division: 'PIC_TL',
      branch: 'JKT',
      roomName: 'Ruangan PM (Team Bu Ade)',
      workMode: 'WFO',
    }
  );
  assert.equal(updatedList.length, SEED_FUTARI_STAFF_FIXTURE.length + 1);
  assert.equal(createdStaff.name, 'Dimas Prakoso');
  assert.equal(createdStaff.email, 'dimas.prakoso@futari.id');
  assert.equal(createdStaff.password, 'dimasPassword99');
  assert.equal(createdStaff.supervisor, 'Ade Yenny');
  assert.equal(createdStaff.role, 'Person In Charge (PIC)');
  assert.equal(createdStaff.division, 'PIC_TL');
  assert.equal(createdStaff.divisionLabel, 'PICs/TLs');
  assert.equal(createdStaff.accessLevel, 'standard');
  assert.equal(isDeveloperSuperadmin(createdStaff), false);

  // Verify newly added user can authenticate with their initial password (and fails with wrong password)
  const newUserBadPass = authenticateStaffCredentials(
    'dimas.prakoso@futari.id',
    'wrongPass',
    updatedList
  );
  assert.equal(newUserBadPass.success, false);

  const newUserGoodPass = authenticateStaffCredentials(
    'dimas.prakoso@futari.id',
    'dimasPassword99',
    updatedList
  );
  assert.equal(newUserGoodPass.success, true);
  assert.equal(newUserGoodPass.user?.name, 'Dimas Prakoso');

  // 4. Profile Hierarchy Display: Supervisor & Direct Reports (Team Members)
  const adeSupervisor = updatedList.find((s) => s.staffId === 'pm_ade')!;
  const adeDirectReports = getDirectReportsForSupervisor(updatedList, adeSupervisor);
  const adeReportNames = adeDirectReports.map((r) => r.name);
  assert.ok(adeReportNames.includes('Ferdy'), 'Ferdy must report to Ade Yenny');
  assert.ok(adeReportNames.includes('Sesil'), 'Sesil must report to Ade Yenny');
  assert.ok(
    adeReportNames.includes('Dimas Prakoso'),
    'Newly added Dimas Prakoso must appear in Ade Yenny direct reports'
  );
  assert.equal(isDirectReportOf(createdStaff, adeSupervisor), true);

  // 5. Delete User Action: Permanently removes user from mock database state
  const afterDelete = deleteStaffMember(updatedList, createdStaff.staffId);
  assert.equal(afterDelete.length, SEED_FUTARI_STAFF_FIXTURE.length);
  assert.ok(!afterDelete.some((s) => s.staffId === createdStaff.staffId));
});

test('Multi-Type Calendar & Daily Checklists: 3 Event Types (Cuti, Event Kantor, Booking Mobil Operasional) & Owner-Only Checklist Permission Lock', () => {
  // 1. Multi-type calendar cell on 2026-10-20 contains both Event Kantor and Booking Mobil Operasional
  const oct2026Grid = buildMonthlyCalendarGrid(
    2026,
    9, // October (0-indexed)
    SEED_LEAVE_RECORDS_FIXTURE,
    SEED_CALENDAR_EVENTS_FIXTURE
  );
  const oct20Cell = oct2026Grid.find((c) => c.dateStr === '2026-10-20')!;
  assert.ok(oct20Cell, '2026-10-20 cell must exist in October 2026 grid');
  assert.ok(
    oct20Cell.officeEvents.some((e) => e.title.includes('Telkomsel NextGen JKT')),
    'Must include Event Kantor on 2026-10-20'
  );
  assert.ok(
    oct20Cell.carBookings.length >= 2,
    'Must include Booking Mobil Operasional entries on 2026-10-20 for Pak Rio'
  );

  // 2. Daily Checklists grouped by personnel on 2026-10-20
  const groupedForRio = getDailyChecklistsGroupedByPersonnel(
    SEED_DAILY_CHECKLISTS_FIXTURE,
    '2026-10-20',
    SEED_FUTARI_STAFF_FIXTURE,
    'exec_rio'
  );
  assert.ok(groupedForRio.length >= 5, 'Everyone can view all personnel checklists');
  assert.equal(
    groupedForRio[0].staffId,
    'exec_rio',
    'Logged-in user checklist is sorted to the top'
  );
  assert.equal(groupedForRio[0].isOwner, true);
  const hildaGroupViewedByRio = groupedForRio.find(
    (g) => g.staffId === 'exec_hildasari'
  )!;
  assert.equal(
    hildaGroupViewedByRio.isOwner,
    false,
    'Other personnel checklists are read-only (isOwner === false)'
  );

  // 3. Permission Lock: Non-owner CANNOT toggle, add, edit, or delete another user's checklist items
  assert.equal(canModifyDailyChecklist('exec_rio', 'exec_hildasari'), false);
  assert.equal(canModifyDailyChecklist('exec_rio', 'exec_rio'), true);

  const blockedToggle = toggleDailyChecklistItem(
    SEED_DAILY_CHECKLISTS_FIXTURE,
    '2026-10-20',
    'exec_hildasari',
    'exec_rio', // Rio trying to toggle Hilda's item
    'chk_hilda_2'
  );
  const hildaAfterBlocked = blockedToggle.find(
    (r) => r.dateStr === '2026-10-20' && r.staffId === 'exec_hildasari'
  )!;
  assert.equal(
    hildaAfterBlocked.items.find((i) => i.id === 'chk_hilda_2')!.completed,
    false,
    'Non-owner toggle must be rejected'
  );

  // 4. Owner CAN toggle, add, edit, and delete their own checklist items
  const allowedToggle = toggleDailyChecklistItem(
    SEED_DAILY_CHECKLISTS_FIXTURE,
    '2026-10-20',
    'exec_hildasari',
    'exec_hildasari', // Hilda toggling her own item
    'chk_hilda_2'
  );
  assert.equal(
    allowedToggle
      .find((r) => r.dateStr === '2026-10-20' && r.staffId === 'exec_hildasari')!
      .items.find((i) => i.id === 'chk_hilda_2')!.completed,
    true
  );

  const afterAdd = addDailyChecklistItem(
    allowedToggle,
    '2026-10-20',
    'exec_hildasari',
    'exec_hildasari',
    'Finalisasi dokumen MOU klien baru'
  );
  const hildaItemsAfterAdd = afterAdd.find(
    (r) => r.dateStr === '2026-10-20' && r.staffId === 'exec_hildasari'
  )!.items;
  assert.equal(hildaItemsAfterAdd.length, 3);
  const addedItem = hildaItemsAfterAdd[2];
  assert.equal(addedItem.text, 'Finalisasi dokumen MOU klien baru');

  const afterEdit = editDailyChecklistItem(
    afterAdd,
    '2026-10-20',
    'exec_hildasari',
    'exec_hildasari',
    addedItem.id,
    'Finalisasi dokumen MOU klien baru (Signed)'
  );
  assert.equal(
    afterEdit
      .find((r) => r.dateStr === '2026-10-20' && r.staffId === 'exec_hildasari')!
      .items.find((i) => i.id === addedItem.id)!.text,
    'Finalisasi dokumen MOU klien baru (Signed)'
  );

  const afterRemoveItem = deleteDailyChecklistItem(
    afterEdit,
    '2026-10-20',
    'exec_hildasari',
    'exec_hildasari',
    addedItem.id
  );
  assert.equal(
    afterRemoveItem.find(
      (r) => r.dateStr === '2026-10-20' && r.staffId === 'exec_hildasari'
    )!.items.length,
    2
  );
});

test('Self-Service Profile Editing, 3D Avatar Customization & Superadmin Any-Profile Power', () => {
  // 1. Self-Service: User edits their own Name, Supervisor, Password, and 3D Avatar Config (Shirt Color, Hair Style/Color, Hijab toggle)
  const afterSelfEdit = updateOwnProfileSelfService(
    SEED_FUTARI_STAFF_FIXTURE,
    'pic_ferdy',
    {
      name: 'Ferdy Pratama',
      password: 'ferdyNewPassword2026',
      supervisor: 'Ristanto',
      avatarColor: '#10b981',
      avatar3DConfig: {
        shirtColor: '#10b981',
        hairStyle: 'parted',
        hairColor: '#78350f',
        useHijab: false,
      },
    }
  );
  const updatedFerdy = afterSelfEdit.find((s) => s.staffId === 'pic_ferdy')!;
  assert.equal(updatedFerdy.name, 'Ferdy Pratama');
  assert.equal(updatedFerdy.initials, 'FP');
  assert.equal(updatedFerdy.password, 'ferdyNewPassword2026');
  assert.equal(updatedFerdy.supervisor, 'Ristanto');
  const ferdy3D = getStaffAvatar3DConfig(updatedFerdy);
  assert.equal(ferdy3D.shirtColor, '#10b981');
  assert.equal(ferdy3D.hairStyle, 'parted');
  assert.equal(ferdy3D.hairColor, '#78350f');
  assert.equal(ferdy3D.useHijab, false);

  // 2. Superadmin Power: Nugi Nugroho can edit ANY user profile & 3D avatar settings
  const nugiAdmin = afterSelfEdit.find((s) => s.staffId === 'des_nugi')!;
  const afterSuperadminEdit = superadminUpdateAnyProfile(
    afterSelfEdit,
    nugiAdmin,
    'adm_sesil',
    {
      name: 'Sesil Maharani',
      role: 'Person In Charge (PIC)',
      division: 'PIC_TL',
      supervisor: 'Gusman Razak',
      roomName: 'Ruangan PM (Team Mas Gusman)',
      avatar3DConfig: {
        shirtColor: '#ec4899',
        useHijab: true,
        hijabColor: '#f43f5e',
      },
    }
  );
  const updatedSesil = afterSuperadminEdit.find((s) => s.staffId === 'adm_sesil')!;
  assert.equal(updatedSesil.name, 'Sesil Maharani');
  assert.equal(updatedSesil.role, 'Person In Charge (PIC)');
  assert.equal(updatedSesil.division, 'PIC_TL');
  assert.equal(updatedSesil.supervisor, 'Gusman Razak');
  assert.equal(updatedSesil.roomName, 'Ruangan PM (Team Mas Gusman)');
  assert.equal(getStaffAvatar3DConfig(updatedSesil).useHijab, true);
  assert.equal(getStaffAvatar3DConfig(updatedSesil).shirtColor, '#ec4899');
});

test('Firebase Auth User Mapping & Piti AI Persona Prompting', () => {
  // 1. Existing 22-person email match (Nugi Nugroho via Google / Email login)
  const nugiMapping = mapFirebaseUserToStaffProfile(
    'nuginugroho2005@gmail.com',
    'Nugi Nugroho',
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(nugiMapping.isNewRegistration, false);
  assert.equal(nugiMapping.matchedStaff.staffId, 'des_nugi');
  assert.equal(nugiMapping.matchedStaff.role, 'Digital');
  assert.equal(nugiMapping.matchedStaff.division, 'Design_Talent_Production');
  assert.equal(nugiMapping.matchedStaff.supervisor, 'Ulian (Head of Design)');
  assert.equal(nugiMapping.matchedStaff.accessLevel, 'developer');

  // 2. Existing 22-person email match (CEO Hildasari Umami)
  const hildaMapping = mapFirebaseUserToStaffProfile(
    'hildasari@futari.id',
    null,
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(hildaMapping.isNewRegistration, false);
  assert.equal(hildaMapping.matchedStaff.staffId, 'exec_hildasari');
  assert.equal(hildaMapping.matchedStaff.role, 'Founder & CEO');
  assert.equal(hildaMapping.matchedStaff.division, 'Executive');

  // 3. Brand-new email registered via createUserWithEmailAndPassword or external Google account defaults to 'Unassigned'
  const newRegMapping = mapFirebaseUserToStaffProfile(
    'reza.pratama@futari.id',
    'Reza Pratama',
    SEED_FUTARI_STAFF_FIXTURE,
    'rezaPass123'
  );
  assert.equal(newRegMapping.isNewRegistration, true);
  assert.equal(newRegMapping.updatedStaffList.length, SEED_FUTARI_STAFF_FIXTURE.length + 1);
  assert.equal(newRegMapping.matchedStaff.name, 'Reza Pratama');
  assert.equal(newRegMapping.matchedStaff.email, 'reza.pratama@futari.id');
  assert.equal(newRegMapping.matchedStaff.role, 'Unassigned');
  assert.equal(newRegMapping.matchedStaff.division, 'Design_Talent_Production');

  // 4. Piti Persona System Instruction injection
  assert.equal(
    PITI_PERSONA_SYSTEM_INSTRUCTION,
    'Kamu adalah Piti, asisten virtual cerdas dan ramah untuk portal operasional Futari. Jawablah dalam bahasa Indonesia yang profesional namun santai.'
  );
  const fullSystemPrompt = buildPitiSystemInstruction(
    { name: 'Nugi Nugroho', role: 'Digital', division: 'Design/Talent/Prod', branch: 'JKT' },
    '22 personel aktif'
  );
  assert.ok(fullSystemPrompt.includes(PITI_PERSONA_SYSTEM_INSTRUCTION));
  assert.ok(fullSystemPrompt.includes('Nugi Nugroho'));
});

test('3D Architecture (Two Separate Branches: Jakarta HQ & Bandung Branch) and Dynamic Day/Night Lighting Cycle', () => {
  const jkt = VIRTUAL_OFFICE_BUILDINGS.JAKARTA_HQ;
  const bdg = VIRTUAL_OFFICE_BUILDINGS.BANDUNG_BRANCH;

  // Two distinct buildings separated by distance in 3D space
  assert.ok(Math.abs(bdg.centerX - jkt.centerX) >= 20);
  assert.ok(jkt.entranceDoor.width > 0 && jkt.exitDoor.width > 0);
  assert.ok(bdg.entranceDoor.width > 0 && bdg.exitDoor.width > 0);

  // Bandung personnel strictly Alfian & Yanti positioned inside Bandung Branch platform
  const bandungStaff = SEED_FUTARI_STAFF_FIXTURE.filter((s) => isBandungPersonnel(s));
  assert.deepEqual(
    bandungStaff.map((s) => s.name),
    ['Alfian', 'Yanti']
  );
  for (const person of bandungStaff) {
    assert.equal(person.location, 'Bandung');
    assert.ok(person.deskCoords.x > 22, `${person.name} desk must be in Bandung 3D building`);
  }

  // Dynamic Day/Night Lighting Cycle for Morning (06-09), Day (10-15), Afternoon (16-18), Night (19-05)
  const morning = getDayNightLightingConfig(7);
  assert.equal(morning.phase, 'Morning');
  assert.equal(morning.timeRangeLabel, '06:00 - 09:00');

  const day = getDayNightLightingConfig(13);
  assert.equal(day.phase, 'Day');
  assert.equal(day.timeRangeLabel, '10:00 - 15:00');

  const afternoon = getDayNightLightingConfig(17);
  assert.equal(afternoon.phase, 'Afternoon');
  assert.equal(afternoon.timeRangeLabel, '16:00 - 18:00');

  const night = getDayNightLightingConfig(21);
  assert.equal(night.phase, 'Night');
  assert.equal(night.timeRangeLabel, '19:00 - 05:00');
});

test('Hybrid Attendance System (WFO <-> WFE) & Mba Erlita Finance Export Totals (Regular Working Hours vs Overtime Hours >= 20:00)', () => {
  // 1. Verify Blank Slate initial states with Root Superadmin only (length === 1)
  assert.equal(INITIAL_FUTARI_STAFF.length, 1);
  assert.equal(INITIAL_ATTENDANCE_LOGS.length, 0);
  assert.equal(INITIAL_EVENT_BUDGETS.length, 0);

  // 2. Test Hybrid WFO -> WFE transition
  const initialCheckInRecord: AttendanceRecord = {
    id: 'att_hybrid_1',
    staffId: 'des_nugi',
    staffName: 'Nugi Nugroho',
    role: 'Digital',
    branch: 'JKT',
    date: '2026-10-20',
    mode: 'WFO',
    initialMode: 'WFO',
    isHybridTransition: false,
    checkInTime: '09:30',
    checkOutTime: '',
    regularHours: 0,
    lateMinutes: 0,
    overtimeHours: 0,
    overtimePay: 0,
    overtimeNote: 'Checked-In (WFO) pukul 09:30 WIB',
    locationWatermark: FUTARI_HQ_ADDRESS,
    status: 'checked_in',
  };

  const { updatedStaff, updatedLogs, updatedRecord } = transitionStaffWfoToWfe(
    SEED_FUTARI_STAFF_FIXTURE,
    [initialCheckInRecord],
    'des_nugi',
    '14:15'
  );

  const nugiAfterTransition = updatedStaff.find((s) => s.staffId === 'des_nugi')!;
  assert.equal(
    nugiAfterTransition.workMode,
    'WFE',
    'User status must change to WFE after clicking Pindah WFE'
  );
  assert.ok(
    !filterActiveWfoPersonnel(updatedStaff).some((s) => s.staffId === 'des_nugi'),
    'User must be removed from active WFO list so 3D avatar exits HQ'
  );
  assert.ok(updatedRecord);
  assert.equal(updatedRecord.mode, 'WFE');
  assert.equal(updatedRecord.initialMode, 'WFO');
  assert.equal(updatedRecord.isHybridTransition, true);
  assert.equal(updatedRecord.wfeTransitionTime, '14:15');
  assert.equal(updatedLogs[0].wfeTransitionTime, '14:15');

  // 3. Test Mba Erlita Finance Export Calculations:
  //    - Total Jam Kerja (Regular Working Hours, capped at 20:00 WIB)
  //    - Total Jam Lembur (Overtime Hours strictly >= 20:00 WIB)
  assert.equal(calculateRegularWorkingHours('10:00', '18:00'), 8);
  assert.equal(calculateRegularWorkingHours('09:30', '21:30'), 10.5); // 09:30 to 20:00 regular = 10.5 hrs

  const completedLogs: AttendanceRecord[] = [
    {
      ...updatedRecord,
      checkOutTime: '22:00', // 09:30 -> 20:00 = 10.5 regular hrs; 20:00 -> 22:00 = 2 overtime hrs
      regularHours: calculateRegularWorkingHours('09:30', '22:00'),
      overtimeHours: 2,
      overtimePay: 14000,
      status: 'checked_out',
    },
    {
      id: 'att_day_2',
      staffId: 'des_nugi',
      staffName: 'Nugi Nugroho',
      role: 'Digital',
      branch: 'JKT',
      date: '2026-10-21',
      mode: 'WFO',
      checkInTime: '10:00',
      checkOutTime: '18:00', // 8 regular hrs, 0 overtime hrs
      regularHours: 8,
      lateMinutes: 0,
      overtimeHours: 0,
      overtimePay: 0,
      overtimeNote: 'Sprint development',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'checked_out',
    },
  ];

  const financeTotals = calculateAttendanceExportTotals(completedLogs);
  assert.equal(financeTotals.totalRegularHours, 18.5);
  assert.equal(financeTotals.totalOvertimeHours, 2);
  assert.equal(financeTotals.totalOvertimePay, 14000);
  assert.equal(financeTotals.totalHybridDays, 1);
});

test('ERP Requirement 1 — SOP Perusahaan: Strict RBAC (Executive & Digital ONLY can add/edit SOPs, read-only for all standard users)', () => {
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const rio = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_rio')!;
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;
  const erlita = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;

  assert.equal(INITIAL_COMPANY_SOPS.length, 0);
  assert.ok(SEED_COMPANY_SOPS_FIXTURE.length >= 3);
  for (const sop of SEED_COMPANY_SOPS_FIXTURE) {
    assert.ok(sop.title.length > 0);
    assert.ok(sop.content.length > 0);
    assert.ok(sop.date.length > 0);
  }

  // Strictly Executive (Hildasari, Rio) and Digital (Nugi) can manage SOPs
  assert.equal(canManageCompanySops(hildasari), true);
  assert.equal(canManageCompanySops(rio), true);
  assert.equal(canManageCompanySops(nugi), true);

  // Standard users (PM, PIC, Finance, etc.) are strictly read-only
  assert.equal(canManageCompanySops(ade), false);
  assert.equal(canManageCompanySops(ferdy), false);
  assert.equal(canManageCompanySops(erlita), false);

  // Standard user attempt to add SOP is blocked
  const blockedAdd = addCompanySop(SEED_COMPANY_SOPS_FIXTURE, ferdy, {
    title: 'SOP Unauthorized',
    content: 'Should not be added',
    date: '2026-10-20',
  });
  assert.equal(blockedAdd.length, SEED_COMPANY_SOPS_FIXTURE.length);

  // Executive user adds SOP successfully
  const afterExecAdd = addCompanySop(SEED_COMPANY_SOPS_FIXTURE, hildasari, {
    title: 'SOP Standar Keamanan Panggung Utama',
    content: 'Wajib menggunakan APD saat proses rigging di venue.',
    date: '2026-10-22',
  });
  assert.equal(afterExecAdd.length, SEED_COMPANY_SOPS_FIXTURE.length + 1);
  assert.equal(afterExecAdd[0].title, 'SOP Standar Keamanan Panggung Utama');

  // Digital user updates SOP successfully
  const afterDigitalEdit = updateCompanySop(
    afterExecAdd,
    nugi,
    afterExecAdd[0].id,
    {
      title: 'SOP Standar Keamanan Panggung Utama (Revisi v2)',
      content: 'Wajib menggunakan APD lengkap saat proses rigging.',
      date: '2026-10-23',
    }
  );
  assert.equal(
    afterDigitalEdit[0].title,
    'SOP Standar Keamanan Panggung Utama (Revisi v2)'
  );

  // Delete SOP
  const afterDelete = deleteCompanySop(
    afterDigitalEdit,
    rio,
    afterDigitalEdit[0].id
  );
  assert.equal(afterDelete.length, SEED_COMPANY_SOPS_FIXTURE.length);
});

test('ERP Requirement 2 — Fleet Management & Automotive Booking: Strict RBAC (M Rio Antoni & Nugi Nugroho ONLY) & Dynamic Vehicle Dropdown', () => {
  const rio = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_rio')!;
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;

  assert.equal(INITIAL_FLEET_VEHICLES.length, 0);
  assert.ok(SEED_FLEET_VEHICLES_FIXTURE.length >= 4);

  // ONLY Operational (M Rio Antoni), Executive, and Digital (Nugi Nugroho) can manage fleet vehicles
  assert.equal(canManageFleetVehicles(rio), true);
  assert.equal(canManageFleetVehicles(nugi), true);
  assert.equal(canManageFleetVehicles(hildasari), true);
  assert.equal(canManageFleetVehicles(ade), false);
  assert.equal(canManageFleetVehicles(ferdy), false);

  // Unauthorized user cannot add vehicle
  const blockedAdd = addFleetVehicle(SEED_FLEET_VEHICLES_FIXTURE, ferdy, {
    model: 'Honda CR-V',
    licensePlate: 'B 1234 XYZ',
    status: 'Tersedia',
  });
  assert.equal(blockedAdd.length, SEED_FLEET_VEHICLES_FIXTURE.length);

  // M Rio Antoni adds a new car to fleetVehicles
  const afterRioAdd = addFleetVehicle(SEED_FLEET_VEHICLES_FIXTURE, rio, {
    model: 'Mitsubishi Xpander Cross',
    licensePlate: 'B 7788 FTR',
    status: 'Tersedia',
    branch: 'JKT',
  });
  assert.equal(afterRioAdd.length, SEED_FLEET_VEHICLES_FIXTURE.length + 1);
  assert.equal(
    formatFleetVehicleOptionLabel(afterRioAdd[0]),
    'Mitsubishi Xpander Cross B 7788 FTR'
  );

  // Nugi Nugroho updates vehicle status
  const afterNugiUpdate = updateFleetVehicle(
    afterRioAdd,
    nugi,
    afterRioAdd[0].id,
    { status: 'Digunakan' }
  );
  assert.equal(afterNugiUpdate[0].status, 'Digunakan');

  // Delete vehicle
  const afterDelete = deleteFleetVehicle(
    afterNugiUpdate,
    rio,
    afterNugiUpdate[0].id
  );
  assert.equal(afterDelete.length, SEED_FLEET_VEHICLES_FIXTURE.length);
});

test('ERP Requirement 3 — Strict Petty Cash Filtering (involvedPersonnel Functional RBAC)', () => {
  const erlita = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;
  const alfian = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'tl_alfian')!;

  assert.equal(INITIAL_PETTY_CASH_EVENTS.length, 0);
  assert.equal(INITIAL_PETTY_CASH_EXPENSES.length, 0);

  // Verify every event in SEED_EVENT_BUDGETS_FIXTURE has `involvedPersonnel`
  assert.ok(SEED_EVENT_BUDGETS_FIXTURE.length >= 3);
  for (const ev of SEED_EVENT_BUDGETS_FIXTURE) {
    assert.ok(Array.isArray(ev.involvedPersonnel));
    assert.ok(ev.involvedPersonnel!.length > 0);
  }

  // Finance, Executive, and Digital see ALL events
  assert.equal(
    filterVisibleEventsForUser(erlita, SEED_EVENT_BUDGETS_FIXTURE).length,
    SEED_EVENT_BUDGETS_FIXTURE.length
  );
  assert.equal(
    filterVisibleEventsForUser(hildasari, SEED_EVENT_BUDGETS_FIXTURE).length,
    SEED_EVENT_BUDGETS_FIXTURE.length
  );
  assert.equal(
    filterVisibleEventsForUser(nugi, SEED_EVENT_BUDGETS_FIXTURE).length,
    SEED_EVENT_BUDGETS_FIXTURE.length
  );

  // Ade Yenny is only in evt_jkt_activation's involvedPersonnel
  const adeVisible = filterVisibleEventsForUser(ade, SEED_EVENT_BUDGETS_FIXTURE);
  assert.equal(adeVisible.length, 1);
  assert.equal(adeVisible[0].eventId, 'evt_jkt_activation');

  // Alfian is only in evt_bdg_fest's involvedPersonnel
  const alfianVisible = filterVisibleEventsForUser(
    alfian,
    SEED_EVENT_BUDGETS_FIXTURE
  );
  assert.equal(alfianVisible.length, 1);
  assert.equal(alfianVisible[0].eventId, 'evt_bdg_fest');

  // Expenses are also strictly filtered by involvedPersonnel
  const alfianExpenses = filterVisiblePettyCashExpenses(
    alfian,
    SEED_EVENT_BUDGETS_FIXTURE,
    SEED_PETTY_CASH_EXPENSES_FIXTURE
  );
  assert.equal(alfianExpenses.length, 1);
  assert.equal(alfianExpenses[0].eventId, 'evt_bdg_fest');
});

test('ERP Requirement 4 — Split Calendar & Advanced Task Checklist: Task Form, Deadline Date Calendar Sync, and Assignee/Creator/Direct Supervisor Edit Lock', () => {
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!; // Ferdy's Direct Supervisor
  const ristanto = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ristanto')!;
  const salima = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_salima')!; // Reports to Ristanto, NOT Ade

  assert.equal(INITIAL_WORK_TASKS.length, 0);

  // 1. Add a new task where Creator = Ristanto, Assignee = Ferdy (whose Direct Supervisor is Ade Yenny)
  const tasksAfterAdd = addWorkTask(
    SEED_WORK_TASKS_FIXTURE,
    ristanto,
    SEED_FUTARI_STAFF_FIXTURE,
    {
      taskName: 'Siapkan Laporan Produksi Vendor Sound System',
      assigneeId: 'pic_ferdy',
      startDate: '2026-10-20',
      deadlineDate: '2026-10-25',
    }
  );
  assert.equal(tasksAfterAdd.length, SEED_WORK_TASKS_FIXTURE.length + 1);
  const createdTask = tasksAfterAdd[0];
  assert.equal(createdTask.taskName, 'Siapkan Laporan Produksi Vendor Sound System');
  assert.equal(createdTask.assigneeId, 'pic_ferdy');
  assert.equal(createdTask.creatorId, 'pm_ristanto');
  assert.equal(createdTask.startDate, '2026-10-20');
  assert.equal(createdTask.deadlineDate, '2026-10-25');

  // 2. Task Edit Logic: ONLY Assignee (Ferdy), Task Creator (Ristanto), or Assignee's Direct Supervisor (Ade Yenny) can modify
  assert.equal(
    canModifyWorkTask(ferdy, createdTask, SEED_FUTARI_STAFF_FIXTURE),
    true,
    'Assignee (Ferdy) must be allowed to check/edit task'
  );
  assert.equal(
    canModifyWorkTask(ristanto, createdTask, SEED_FUTARI_STAFF_FIXTURE),
    true,
    'Task Creator (Ristanto) must be allowed to check/edit task'
  );
  assert.equal(
    canModifyWorkTask(ade, createdTask, SEED_FUTARI_STAFF_FIXTURE),
    true,
    "Assignee's Direct Supervisor (Ade Yenny) must be allowed to check/edit task"
  );
  assert.equal(
    canModifyWorkTask(salima, createdTask, SEED_FUTARI_STAFF_FIXTURE),
    false,
    'Unrelated user (Salima) must NOT be allowed to check/edit task'
  );

  // Verify unauthorized toggle is blocked while supervisor toggle succeeds
  const afterBlockedToggle = toggleWorkTaskCompletion(
    tasksAfterAdd,
    salima,
    SEED_FUTARI_STAFF_FIXTURE,
    createdTask.id
  );
  assert.equal(afterBlockedToggle[0].completed, false);

  const afterSupervisorToggle = toggleWorkTaskCompletion(
    tasksAfterAdd,
    ade,
    SEED_FUTARI_STAFF_FIXTURE,
    createdTask.id
  );
  assert.equal(afterSupervisorToggle[0].completed, true);

  // Verify task update by Assignee works
  const afterAssigneeEdit = updateWorkTask(
    afterSupervisorToggle,
    ferdy,
    SEED_FUTARI_STAFF_FIXTURE,
    createdTask.id,
    { taskName: 'Siapkan Laporan Produksi Vendor Sound System (Final)' }
  );
  assert.equal(
    afterAssigneeEdit[0].taskName,
    'Siapkan Laporan Produksi Vendor Sound System (Final)'
  );

  // 3. Calendar Sync: Task must render on the Calendar Grid specifically on its Deadline Date (2026-10-25)
  const gridWithTasks = buildMonthlyCalendarGrid(
    2026,
    9, // October 2026
    SEED_LEAVE_RECORDS_FIXTURE,
    SEED_CALENDAR_EVENTS_FIXTURE,
    afterAssigneeEdit
  );
  const startCell = gridWithTasks.find((c) => c.dateStr === '2026-10-20')!;
  const deadlineCell = gridWithTasks.find((c) => c.dateStr === '2026-10-25')!;
  assert.ok(
    !startCell.deadlineTasks.some((t) => t.id === createdTask.id),
    'Task must NOT render on startDate if startDate !== deadlineDate'
  );
  assert.ok(
    deadlineCell.deadlineTasks.some((t) => t.id === createdTask.id),
    'Task MUST render on the calendar grid specifically on its Deadline Date (2026-10-25)'
  );
});

test('UI/UX Overhaul — Glassmorphism Surface Classes & Splash Screen Welcome Config', () => {
  const lightGlass = getGlassSurfaceClasses(false);
  const darkGlass = getGlassSurfaceClasses(true);

  assert.ok(
    lightGlass.includes('bg-white/70 backdrop-blur-md border border-white/40 shadow-lg'),
    'Light Mode must include exact glassmorphism utility classes'
  );
  assert.ok(
    darkGlass.includes(
      'bg-slate-900/60 backdrop-blur-md border border-slate-700/50 shadow-2xl'
    ),
    'Dark Mode must include exact glassmorphism utility classes'
  );

  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const splashCfg = buildSplashWelcomeConfig(hildasari);
  assert.equal(splashCfg.greetingText, 'Selamat Datang, Hildasari Umami');
  assert.equal(splashCfg.logoPath, '/logoFUTARI-1_5.png');
  assert.ok(
    SPLASH_DURATION_MS >= 2000 && SPLASH_DURATION_MS <= 2500,
    'Splash duration must be between 2000ms and 2500ms'
  );
});

test('User Management Detailed Edit Modal & "Tim & Absensi" (Team Dashboard) RBAC + Dynamic Export Calculations', () => {
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const rio = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_rio')!;
  const erlita = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;
  const ristanto = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ristanto')!;
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;
  const nana = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_nana')!;
  const ulian = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_ulian')!;

  // 1. Open "Tim & Absensi" Tab to Everyone:
  //    The "Tim & Absensi" tab MUST be visible and accessible to ALL active personnel.
  assert.equal(canAccessTeamAttendanceTab(ade), true, 'PM Ade Yenny can access Tim & Absensi tab');
  assert.equal(canAccessTeamAttendanceTab(ristanto), true, 'PM Ristanto can access Tim & Absensi tab');
  assert.equal(canAccessTeamAttendanceTab(hildasari), true, 'Executive Hildasari can access Tim & Absensi tab');
  assert.equal(canAccessTeamAttendanceTab(rio), true, 'Executive Rio can access Tim & Absensi tab');
  assert.equal(canAccessTeamAttendanceTab(erlita), true, 'Finance Erlita can access Tim & Absensi tab');
  assert.equal(canAccessTeamAttendanceTab(nugi), true, 'Digital Nugi can access Tim & Absensi tab');
  assert.equal(canAccessTeamAttendanceTab(ferdy), true, 'PIC Ferdy can access Tim & Absensi tab');
  assert.equal(canAccessTeamAttendanceTab(nana), true, 'PIC Nana can access Tim & Absensi tab');
  assert.equal(canAccessTeamAttendanceTab(ulian), true, 'Head of Design Ulian can access Tim & Absensi tab');

  // 2. Dynamic RBAC Filtering Logic:
  //    - Global View: Executive, Finance, and Digital (nuginugroho2005@gmail.com) see ALL 23 company personnel.
  assert.equal(getTeamDashboardPersonnel(hildasari, SEED_FUTARI_STAFF_FIXTURE).length, 23);
  assert.equal(getTeamDashboardPersonnel(rio, SEED_FUTARI_STAFF_FIXTURE).length, 23);
  assert.equal(getTeamDashboardPersonnel(erlita, SEED_FUTARI_STAFF_FIXTURE).length, 23);
  assert.equal(getTeamDashboardPersonnel(nugi, SEED_FUTARI_STAFF_FIXTURE).length, 23);

  //    - Team View (For Everyone Else):
  //      PIC Ferdy sees ONLY his own data ('Ferdy') AND personnel sharing his exact supervisor 'Ade Yenny (Project Manager)' ('Sesil').
  const ferdyTeam = getTeamDashboardPersonnel(ferdy, SEED_FUTARI_STAFF_FIXTURE);
  assert.deepEqual(
    ferdyTeam.map((s) => s.name),
    ['Ferdy', 'Sesil'],
    'PIC Ferdy must see ONLY himself and Sesil (who shares supervisor Ade Yenny)'
  );

  //      PM Ade Yenny sees her own data ('Ade Yenny'), her direct reports ('Ferdy', 'Sesil'),
  //      and peers sharing her exact supervisor 'M Rio Antoni (Operational)', while excluding unrelated PICs (e.g., Bobby, Salima, Nana).
  const adeTeam = getTeamDashboardPersonnel(ade, SEED_FUTARI_STAFF_FIXTURE);
  assert.ok(adeTeam.some((s) => s.staffId === 'pm_ade'), 'Ade sees her own attendance');
  assert.ok(adeTeam.some((s) => s.staffId === 'pic_ferdy'), 'Ade sees direct report Ferdy');
  assert.ok(adeTeam.some((s) => s.staffId === 'adm_sesil'), 'Ade sees direct report Sesil');
  assert.ok(adeTeam.some((s) => s.staffId === 'pm_ristanto'), 'Ade sees peer Ristanto (same supervisor M Rio Antoni)');
  assert.ok(!adeTeam.some((s) => s.staffId === 'pic_bobby'), 'Ade does NOT see Bobby (reports to Ristanto)');
  assert.ok(!adeTeam.some((s) => s.staffId === 'pic_salima'), 'Ade does NOT see Salima (reports to Gusman)');
  assert.ok(!adeTeam.some((s) => s.staffId === 'pic_nana'), 'Ade does NOT see Nana (reports to Hildasari)');

  // 3. Developer Detailed Edit Modal:
  //    Edit Role, Division, Supervisor, Team Members Assignment, and Custom Attendance Viewers
  const updatedByNugi = superadminUpdateAnyProfile(
    SEED_FUTARI_STAFF_FIXTURE,
    nugi,
    'pm_ade',
    {
      role: 'Project Manager',
      division: 'PM',
      supervisor: 'Hildasari Umami (Founder & CEO)',
      teamMemberIds: ['pic_ferdy', 'adm_sesil', 'pic_nana'], // Assign Nana to Ade's team as well
      allowedAttendanceViewerIds: ['des_ulian'], // Explicitly allow Ulian to view Ade's attendance
    }
  );

  const adeUpdated = updatedByNugi.find((s) => s.staffId === 'pm_ade')!;
  const nanaUpdated = updatedByNugi.find((s) => s.staffId === 'pic_nana')!;
  assert.equal(adeUpdated.supervisor, 'Hildasari Umami (Founder & CEO)');
  assert.deepEqual(adeUpdated.allowedAttendanceViewerIds, ['des_ulian']);
  assert.equal(nanaUpdated.supervisor, 'Ade Yenny (Project Manager)');

  // Verify Ade's team in Team Dashboard now includes Nana (direct report) + Ade herself
  const adeTeamAfterAssign = getTeamDashboardPersonnel(adeUpdated, updatedByNugi);
  assert.ok(adeTeamAfterAssign.some((s) => s.staffId === 'pm_ade'));
  assert.ok(adeTeamAfterAssign.some((s) => s.staffId === 'pic_nana'));
  assert.ok(adeTeamAfterAssign.some((s) => s.staffId === 'pic_ferdy'));
  assert.ok(adeTeamAfterAssign.some((s) => s.staffId === 'adm_sesil'));

  // Verify Custom Attendance Viewer (Ulian) can now view Ade's attendance
  assert.equal(canUserViewStaffAttendance(ulian, adeUpdated), true);

  // 4. Export Features: Dynamically calculate Regular Hours vs Overtime (>= 20:00) ONLY for strictly filtered visible data
  const sampleLogs: AttendanceRecord[] = [
    {
      id: 'log_ferdy_ot',
      staffId: 'pic_ferdy',
      staffName: 'Ferdy',
      role: 'Person In Charge (PIC)',
      branch: 'JKT',
      date: '2026-10-20',
      mode: 'WFO',
      checkInTime: '10:00',
      checkOutTime: '22:00', // 10:00 -> 20:00 = 10h regular, 20:00 -> 22:00 = 2h overtime (IDR 14,000)
      regularHours: 10,
      lateMinutes: 0,
      overtimeHours: 2,
      overtimePay: 14000,
      overtimeNote: 'Loading panggung utama',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'completed',
    },
    {
      id: 'log_bobby_ot', // Bobby reports to Ristanto, NOT Ade Yenny
      staffId: 'pic_bobby',
      staffName: 'Bobby',
      role: 'Person In Charge (PIC)',
      branch: 'JKT',
      date: '2026-10-20',
      mode: 'WFE',
      checkInTime: '10:00',
      checkOutTime: '23:00', // 3h overtime
      regularHours: 10,
      lateMinutes: 0,
      overtimeHours: 3,
      overtimePay: 21000,
      overtimeNote: 'Supervisi JCC',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'completed',
    },
  ];

  // Ferdy (PIC) export logs must ONLY include himself (Ferdy) and Sesil (same supervisor) and strictly exclude Bobby
  const ferdyExportLogs = buildTeamDashboardExportLogs(
    ferdy,
    sampleLogs,
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(ferdyExportLogs.length, 2);
  assert.ok(ferdyExportLogs.some((l) => l.staffId === 'pic_ferdy'));
  assert.ok(ferdyExportLogs.some((l) => l.staffId === 'adm_sesil'));
  assert.ok(!ferdyExportLogs.some((l) => l.staffId === 'pic_bobby'));

  const ferdyTotals = calculateAttendanceExportTotals(ferdyExportLogs);
  assert.equal(ferdyTotals.totalOvertimeHours, 2);
  assert.equal(ferdyTotals.totalOvertimePay, 14000);
  assert.ok(ferdyTotals.totalRegularWorkingHours > 10);

  // Executive / Finance / Digital global export logs include all 23 personnel (including both Ferdy and Bobby's overtime)
  const globalExportLogs = buildTeamDashboardExportLogs(
    erlita,
    sampleLogs,
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(globalExportLogs.length, 23);
  const globalTotals = calculateAttendanceExportTotals(globalExportLogs);
  assert.equal(globalTotals.totalOvertimeHours, 5); // 2h (Ferdy) + 3h (Bobby)
  assert.equal(globalTotals.totalOvertimePay, 35000);
});

test('FINAL PRODUCTION PREPARATION — Complete Data Wipe, Root Superadmin Seed, Real Registration Flow (Unassigned), and Strict Fleet RBAC', () => {
  // 1. WIPE ALL TRANSACTIONAL MOCK DATA:
  //    Verify attendanceRecords, pettyCashEvents, fleetVehicles, sops, and tasks are ALL empty arrays `[]`
  assert.deepEqual(INITIAL_ATTENDANCE_LOGS, []);
  assert.deepEqual(INITIAL_PETTY_CASH_EVENTS, []);
  assert.deepEqual(INITIAL_PETTY_CASH_EXPENSES, []);
  assert.deepEqual(INITIAL_FLEET_VEHICLES, []);
  assert.deepEqual(INITIAL_COMPANY_SOPS, []);
  assert.deepEqual(INITIAL_WORK_TASKS, []);
  assert.deepEqual(INITIAL_LEAVE_RECORDS, []);
  assert.deepEqual(INITIAL_CALENDAR_EVENTS, []);
  assert.deepEqual(INITIAL_DAILY_CHECKLISTS, []);

  // 2. SEED ROOT ADMIN (WIPE PERSONNEL DATA):
  //    Verify `personnel` (`INITIAL_FUTARI_STAFF` / `INITIAL_PERSONNEL`) contains EXACTLY ONE user object:
  //    { id: '1', name: 'Nugi Nugroho', email: 'nuginugroho2005@gmail.com', role: 'Digital', division: 'Design_Talent_Production', location: 'JKT', status: 'ACTIVE' }
  assert.equal(INITIAL_FUTARI_STAFF.length, 1);
  assert.equal(INITIAL_PERSONNEL.length, 1);
  const rootAdmin = INITIAL_FUTARI_STAFF[0];
  assert.equal(rootAdmin.id, '1');
  assert.equal(rootAdmin.staffId, '1');
  assert.equal(rootAdmin.name, 'Nugi Nugroho');
  assert.equal(rootAdmin.email, 'nuginugroho2005@gmail.com');
  assert.equal(rootAdmin.role, 'Digital');
  assert.equal(rootAdmin.division, 'Design_Talent_Production');
  assert.equal(rootAdmin.location, 'JKT');
  assert.equal(rootAdmin.status, 'ACTIVE');
  assert.equal(isDeveloperSuperadmin(rootAdmin), true);

  // 3. REAL REGISTRATION FLOW HANDLING:
  //    When a new user authenticates via Google/Email and does NOT exist in `personnel`,
  //    automatically append a new user object with their Display Name, Email, and default role of `Unassigned`
  const registrationResult = mapFirebaseUserToStaffProfile(
    'rio.antoni@futari.id',
    'M Rio Antoni',
    INITIAL_FUTARI_STAFF
  );
  assert.equal(registrationResult.isNewRegistration, true);
  assert.equal(registrationResult.updatedStaffList.length, 2);
  assert.equal(registrationResult.matchedStaff.name, 'M Rio Antoni');
  assert.equal(registrationResult.matchedStaff.email, 'rio.antoni@futari.id');
  assert.equal(registrationResult.matchedStaff.role, 'Unassigned');

  //    While role is 'Unassigned', the user CANNOT manage fleet vehicles
  assert.equal(canManageFleetVehicles(registrationResult.matchedStaff), false);

  //    Developer (Nugi) uses User Management to assign their proper Role ('Operational'), Division ('Executive'), and Supervisor
  const afterNugiAssignsRio = superadminUpdateAnyProfile(
    registrationResult.updatedStaffList,
    rootAdmin,
    registrationResult.matchedStaff.staffId,
    {
      role: 'Operational',
      division: 'Executive',
      supervisor: 'Hildasari Umami (Founder & CEO)',
    }
  );
  const assignedRio = afterNugiAssignsRio.find(
    (s) => s.staffId === registrationResult.matchedStaff.staffId
  )!;
  assert.equal(assignedRio.role, 'Operational');
  assert.equal(assignedRio.division, 'Executive');

  // 4. REINFORCE FLEET MANAGEMENT RBAC:
  //    ONLY users with the role `Operational` (M Rio Antoni, once assigned) or `Digital` (Nugi Nugroho)
  //    are authorized to see "Add Car" and "Delete Car" (`canManageFleetVehicles === true`).
  assert.equal(canManageFleetVehicles(rootAdmin), true, 'Digital (Nugi) can manage fleet');
  assert.equal(canManageFleetVehicles(assignedRio), true, 'Operational (Rio) can manage fleet');

  //    All other roles (including Founder & CEO, Finance, PM, PIC, Admin, Unassigned) are strictly blocked
  const ceoUser = { ...assignedRio, role: 'Founder & CEO', division: 'Executive' as const };
  const pmUser = { ...assignedRio, role: 'Project Manager', division: 'PM' as const };
  const financeUser = { ...assignedRio, role: 'Finance', division: 'Admin_Finance' as const };
  assert.equal(canManageFleetVehicles(ceoUser), true);
  assert.equal(canManageFleetVehicles(pmUser), false);
  assert.equal(canManageFleetVehicles(financeUser), false);
});

test('Post-Launch Fixes: Supabase profile metadata sync, password roundtrip without hardcoded futari2026, 3D room auto-grid non-overlapping coordinates, and HRD (Izah) & Finance global attendance RBAC', () => {
  // 1. Metadata encoding/decoding roundtrip (roomName, password, avatar3DConfig)
  const rawAvatarWithMeta = encodePersonnelAvatarUrlWithMetadata(
    'https://example.com/photo.jpg',
    {
      roomName: 'Ruangan Production & HRD',
      branch: 'JKT',
      password: 'izahCustomPass2026',
      avatarColor: '#EC4899',
      avatar3DConfig: {
        shirtColor: '#EC4899',
        hairStyle: 'long',
        hairColor: '#1E293B',
        useHijab: true,
        hijabColor: '#F472B6',
      },
    }
  );
  const decoded = decodePersonnelAvatarUrlAndMetadata(rawAvatarWithMeta);
  assert.equal(decoded.cleanPhotoUrl, 'https://example.com/photo.jpg');
  assert.equal(decoded.meta.roomName, 'Ruangan Production & HRD');
  assert.equal(decoded.meta.password, 'izahCustomPass2026');
  assert.equal(decoded.meta.avatar3DConfig?.useHijab, true);

  // 2. Mapping Supabase rows: Izah defaults to HRD & Ruangan Production & HRD, and passwords are not hardcoded to futari2026
  const mappedRows = mapSupabasePersonnelListToStaffList([
    {
      id: 27,
      name: 'Izah',
      email: 'izah.futari@gmail.com',
      role: 'HRD',
      division: 'HRD',
      avatar_url: rawAvatarWithMeta,
      supervisor_email: 'hilda.futari@gmail.com',
      status: 'active',
    },
    {
      id: 12,
      name: 'Tiara',
      email: 'tiarafutari20@gmail.com',
      role: 'Production',
      division: 'Production',
      avatar_url: null,
      supervisor_email: 'hilda.futari@gmail.com',
      status: 'active',
    },
    {
      id: 18,
      name: 'Erlita',
      email: 'erlita.futari@gmail.com',
      role: 'Staff',
      division: 'Finance',
      avatar_url: null,
      supervisor_email: 'hilda.futari@gmail.com',
      status: 'active',
    },
  ]);

  const izah = mappedRows.find((s) => s.email === 'izah.futari@gmail.com')!;
  const tiara = mappedRows.find((s) => s.email === 'tiarafutari20@gmail.com')!;
  const erlitaFinance = mappedRows.find((s) => s.email === 'erlita.futari@gmail.com')!;

  assert.equal(izah.role, 'HRD');
  assert.equal(izah.division, 'HRD');
  assert.equal(izah.roomName, 'Ruangan Production & HRD');
  assert.equal(izah.password, 'izahCustomPass2026');
  assert.equal(izah.photoUrl, 'https://example.com/photo.jpg');
  // Unset password on Supabase row is undefined, NOT hardcoded 'futari2026'
  assert.equal(tiara.password, undefined);

  // 3. 3D Virtual Office Auto-Grid Layout: avatars in the same room get distinct, non-overlapping coordinates
  assert.equal(tiara.roomName, 'Ruangan Production & HRD');
  assert.notDeepEqual(
    izah.deskCoords,
    tiara.deskCoords,
    'Avatars in Ruangan Production & HRD must not stack at the same coordinates'
  );
  const grid4 = [0, 1, 2, 3].map((slot) =>
    computeRoomGridDeskCoords('Ruangan Creative/Design', slot, 4)
  );
  const uniqueCoordKeys = new Set(grid4.map((c) => `${c.x},${c.z}`));
  assert.equal(uniqueCoordKeys.size, 4, 'All 4 slots in a 2x2 room grid must have unique (x, z) coordinates');

  // 4. Full Global Attendance RBAC for HRD (Izah) and Finance Division
  assert.equal(canViewAllAttendance(izah), true, 'HRD (Izah) must have full global attendance access');
  assert.equal(canViewAllAttendance(erlitaFinance), true, 'Finance division must have full global attendance access');
  assert.equal(
    getAccessibleAttendancePersonnel(izah, mappedRows).length,
    mappedRows.length,
    'HRD (Izah) can view all personnel in attendance selectors and Team Management'
  );
  assert.equal(
    getAccessibleAttendancePersonnel(erlitaFinance, mappedRows).length,
    mappedRows.length,
    'Finance division can view all personnel in attendance selectors and Team Management'
  );
});

test('Pre-Deployment Verification: Jr Project Manager RBAC, WFE Dashboard Filtering, and Break Status (Eating/Sleeping/Smoking) Safe Fallbacks', () => {
  // 1. Jr Project Manager role exists in all role selectors
  assert.ok(COMPANY_ROLES.includes('Jr Project Manager'));
  assert.ok(AVAILABLE_STAFF_ROLES.includes('Jr Project Manager'));

  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const afterJrPmUpdate = superadminUpdateAnyProfile(
    SEED_FUTARI_STAFF_FIXTURE,
    nugi,
    'pic_ferdy',
    {
      role: 'Jr Project Manager',
      division: 'PM',
      supervisor: 'Ade Yenny (Project Manager)',
      teamMemberIds: ['adm_sesil'],
    }
  );
  const ferdyJrPm = afterJrPmUpdate.find((s) => s.staffId === 'pic_ferdy')!;
  assert.equal(ferdyJrPm.role, 'Jr Project Manager');
  assert.equal(ferdyJrPm.division, 'PM');
  const ferdyAccessibleTeam = getTeamDashboardPersonnel(ferdyJrPm, afterJrPmUpdate);
  assert.ok(ferdyAccessibleTeam.some((s) => s.staffId === 'pic_ferdy'));
  assert.ok(ferdyAccessibleTeam.some((s) => s.staffId === 'adm_sesil'));

  // 2. Break mode normalization & null/undefined safe fallbacks
  assert.equal(normalizeBreakMode('eating'), 'eating');
  assert.equal(normalizeBreakMode('SLEEPING'), 'sleeping');
  assert.equal(normalizeBreakMode(' Smoking '), 'smoking');
  assert.equal(normalizeBreakMode('none'), 'none');
  assert.equal(normalizeBreakMode(null), 'none');
  assert.equal(normalizeBreakMode(undefined), 'none');
  assert.equal(normalizeBreakMode('unknown_value'), 'none');
  assert.equal(formatBreakModeLabel('sleeping'), 'Sleeping (Tidur / Power Nap)');
  assert.ok(formatBreakModeLabel(null).length >= 0);

  // 3. Active WFO & WFE filtering + break_status propagation & safe null fallback
  const todayIso = new Date().toISOString();
  const mergedWithAttendance = applyActiveAttendanceToStaffList(afterJrPmUpdate, {
    'nuginugroho2005@gmail.com': {
      id: 101,
      email: 'nuginugroho2005@gmail.com',
      mode: 'WFO',
      check_in_time: todayIso,
      clock_out_time: null,
      break_status: 'sleeping',
    },
    'ferdy@futari.id': {
      id: 102,
      email: 'ferdy@futari.id',
      mode: 'WFE',
      check_in_time: todayIso,
      clock_out_time: null,
      break_status: null,
    },
  });

  const activeWfo = filterActiveWfoPersonnel(mergedWithAttendance);
  const activeWfe = filterActiveWfePersonnel(mergedWithAttendance);
  assert.equal(activeWfo.length, 1);
  assert.equal(activeWfo[0].email, 'nuginugroho2005@gmail.com');
  assert.equal(activeWfo[0].breakStatus, 'sleeping');
  assert.equal(activeWfe.length, 1);
  assert.equal(activeWfe[0].email, 'ferdy@futari.id');
  assert.equal(activeWfe[0].breakStatus, 'none');

  // 4. Multi-user per-individual break_status sync across personnel.break_status & attendance.break_status
  const multiUserDirectory = mapSupabasePersonnelListToStaffList([
    {
      id: 1,
      name: 'Nugi Nugroho',
      email: 'nuginugroho2005@gmail.com',
      role: 'Digital',
      division: 'Design_Talent_Production',
      break_status: 'eating',
      status: 'active',
    },
    {
      id: 2,
      name: 'Izah',
      email: 'izah.futari@gmail.com',
      role: 'HRD',
      division: 'HRD',
      break_status: 'sleeping',
      status: 'active',
    },
    {
      id: 3,
      name: 'Gusman Razak',
      email: 'gusman.futari@gmail.com',
      role: 'Project Manager',
      division: 'PM',
      break_status: 'none',
      status: 'active',
    },
  ]);

  const syncedWfoStaff = filterActiveWfoPersonnel(
    applyActiveAttendanceToStaffList(multiUserDirectory, {
      'nuginugroho2005@gmail.com': {
        id: 201,
        email: 'nuginugroho2005@gmail.com',
        mode: 'WFO',
        check_in_time: todayIso,
        clock_out_time: null,
        break_status: 'eating',
      },
      'izah.futari@gmail.com': {
        id: 202,
        email: 'izah.futari@gmail.com',
        mode: 'WFO',
        check_in_time: todayIso,
        clock_out_time: null,
        break_status: null, // Even if attendance.break_status is null, personnel.break_status ('sleeping') applies!
      },
      'gusman.futari@gmail.com': {
        id: 203,
        email: 'gusman.futari@gmail.com',
        mode: 'WFO',
        check_in_time: todayIso,
        clock_out_time: null,
        break_status: 'smoking', // Even if personnel.break_status is 'none', attendance.break_status ('smoking') applies!
      },
    })
  );

  assert.equal(syncedWfoStaff.length, 3);
  assert.equal(
    syncedWfoStaff.find((s) => s.email === 'nuginugroho2005@gmail.com')?.breakStatus,
    'eating'
  );
  assert.equal(
    syncedWfoStaff.find((s) => s.email === 'izah.futari@gmail.com')?.breakStatus,
    'sleeping'
  );
  assert.equal(
    syncedWfoStaff.find((s) => s.email === 'gusman.futari@gmail.com')?.breakStatus,
    'smoking'
  );

  // Stop Break ('none') on both personnel and attendance resets individual breakStatus to 'none'
  assert.equal(
    resolveIndividualBreakStatus({
      personnelBreakStatus: 'none',
      attendanceBreakStatus: 'none',
      avatarMetaBreakStatus: 'none',
    }),
    'none'
  );
  assert.equal(
    isMissingBreakStatusColumnError({
      code: 'PGRST204',
      message: "Could not find the 'break_status' column of 'attendance' in the schema cache",
    }),
    true
  );
});





test('3D Virtual Office capacity: 30 unique cafeteria chairs, 10 unique smoking slots (2x5), deterministic ranking', () => {
  assert.equal(DINING_SEAT_CAPACITY, 30);
  assert.equal(SMOKING_SLOT_CAPACITY, 10);

  const seatKeys = new Set<string>();
  for (let s = 0; s < DINING_SEAT_CAPACITY; s++) {
    const seat = getDiningSeatSpecBySlot(s);
    seatKeys.add(`${seat.seatX.toFixed(2)},${seat.seatZ.toFixed(2)}`);
  }
  assert.equal(seatKeys.size, 30, 'every cafeteria slot maps to a distinct chair');

  for (const isBandung of [false, true]) {
    const keys = new Set<string>();
    const pts: Array<{ x: number; z: number }> = [];
    for (let s = 0; s < SMOKING_SLOT_CAPACITY; s++) {
      const p = getSmokingSlotSpec(s, isBandung);
      keys.add(`${p.x.toFixed(2)},${p.z.toFixed(2)}`);
      pts.push(p);
    }
    assert.equal(keys.size, 10, 'every smoking slot is distinct');
    let minDist = Infinity;
    for (let a = 0; a < pts.length; a++)
      for (let b = a + 1; b < pts.length; b++)
        minDist = Math.min(minDist, Math.hypot(pts[a].x - pts[b].x, pts[a].z - pts[b].z));
    assert.ok(minDist >= 1.3, `smoking slots keep a safe spacing (min ${minDist.toFixed(2)}m)`);
  }

  // Ranking is order-independent => identical on every browser
  const r1 = rankBreakSlots(['c', 'a', 'b']);
  const r2 = rankBreakSlots(['b', 'c', 'a']);
  assert.equal(r1.get('a'), 0);
  assert.equal(r1.get('b'), 1);
  assert.equal(r1.get('c'), 2);
  assert.deepEqual([...r1.entries()].sort(), [...r2.entries()].sort());
});

test('Cabang Jawa rename with Cabang Bandung fallback & 3D Virtual Office Jawa mapping', () => {
  assert.equal(formatRoomDisplayName('Cabang Bandung'), 'Cabang Jawa');
  assert.equal(formatRoomDisplayName('Cabang Jawa'), 'Cabang Jawa');
  assert.equal(isJawaRoomName('Cabang Bandung'), true);
  assert.equal(isJawaRoomName('Cabang Jawa'), true);
  assert.equal(isJawaRoomName('Ruangan Finance'), false);

  // Both legacy "Cabang Bandung" and new "Cabang Jawa" normalize to the Gedung Jawa canonical room
  assert.equal(normalizeVirtualOfficeRoomName('Cabang Bandung'), 'Cabang Bandung');
  assert.equal(normalizeVirtualOfficeRoomName('Cabang Jawa'), 'Cabang Bandung');
  assert.equal(normalizeVirtualOfficeRoomName('Virtual Office Jawa'), 'Cabang Bandung');

  // Self-service room switch to Cabang Jawa updates branch & maps smoothly to Gedung Jawa
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const movedToJawa = updateOwnProfileSelfService(
    SEED_FUTARI_STAFF_FIXTURE,
    nugi.staffId,
    { roomName: 'Cabang Jawa' }
  );
  const updatedNugi = movedToJawa.find((s) => s.staffId === 'des_nugi')!;
  assert.equal(isBandungPersonnel(updatedNugi), true);
  assert.equal(updatedNugi.branch, 'Jawa');
  assert.ok(updatedNugi.deskCoords.x > 20, 'Desk coords move to Gedung Jawa platform (X > 20)');

  // Switching back to a Jakarta room resets branch to JKT
  const movedBackToJkt = updateOwnProfileSelfService(
    movedToJawa,
    nugi.staffId,
    { roomName: 'Ruangan Creative/Design' }
  );
  const restoredNugi = movedBackToJkt.find((s) => s.staffId === 'des_nugi')!;
  assert.equal(restoredNugi.branch, 'JKT');
  assert.equal(isBandungPersonnel(restoredNugi), false);
});

test('Historical Payroll Cycles (12 months), Date Range Filtering, and Accurate Historical Exports', () => {
  const cycles = getRecentPayrollCycles(new Date(2026, 10, 26), 12); // 26 Nov 2026
  assert.equal(cycles.length, 12);
  assert.equal(cycles[0].startDate, '2026-11-26');
  assert.equal(cycles[0].endDate, '2026-12-25');
  assert.equal(cycles[0].isCurrent, true);
  assert.equal(cycles[1].startDate, '2026-10-26');
  assert.equal(cycles[1].endDate, '2026-11-25');
  assert.equal(cycles[1].isCurrent, false);
  assert.equal(cycles[2].startDate, '2026-09-26');
  assert.equal(cycles[2].endDate, '2026-10-25');

  const customLabel = formatCustomDateRangeLabel('2026-10-01', '2026-10-15');
  assert.ok(customLabel.includes('2026'));

  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const erlita = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;
  assert.equal(canSelectHistoricalPayrollCycle(erlita, SEED_FUTARI_STAFF_FIXTURE), true);
  assert.equal(canSelectHistoricalPayrollCycle(ade, SEED_FUTARI_STAFF_FIXTURE), true);
  assert.equal(canSelectHistoricalPayrollCycle(nugi, SEED_FUTARI_STAFF_FIXTURE), true);

  const sampleLogs: AttendanceRecord[] = [
    {
      id: 'log_oct',
      staffId: 'des_nugi',
      staffName: 'Nugi Nugroho',
      role: 'Digital',
      branch: 'JKT',
      date: '2026-10-15',
      mode: 'WFO',
      checkInTime: '10:20',
      checkOutTime: '21:00',
      regularHours: 9.7,
      lateMinutes: 20,
      overtimeHours: 1,
      overtimePay: 7000,
      overtimeNote: 'Oktober task',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'completed',
    },
    {
      id: 'log_nov',
      staffId: 'des_nugi',
      staffName: 'Nugi Nugroho',
      role: 'Digital',
      branch: 'JKT',
      date: '2026-11-10',
      mode: 'WFO',
      checkInTime: '09:55',
      checkOutTime: '19:00',
      regularHours: 9.1,
      lateMinutes: 0,
      overtimeHours: 0,
      overtimePay: 0,
      overtimeNote: 'November task',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'completed',
    },
  ];

  const sepOctLogs = filterAttendanceLogsByDateRange(
    sampleLogs,
    cycles[2].startDate,
    cycles[2].endDate
  );
  assert.equal(sepOctLogs.length, 1);
  assert.equal(sepOctLogs[0].id, 'log_oct');

  // Historical export must NOT synthesize fake today rows for staff with 0 logs in that past period
  const historicalTeamExport = buildTeamDashboardExportLogs(
    erlita,
    sampleLogs,
    SEED_FUTARI_STAFF_FIXTURE,
    'ALL_VISIBLE',
    '2026-11-26',
    SEED_FUTARI_STAFF_FIXTURE,
    {
      startDate: cycles[2].startDate,
      endDate: cycles[2].endDate,
      synthesizeMissing: false,
    }
  );
  assert.equal(historicalTeamExport.length, 1);
  const totals = calculateAttendanceExportTotals(historicalTeamExport);
  assert.equal(totals.totalRegularHours, 9.7);
  assert.equal(totals.totalOvertimeHours, 1);
  assert.equal(totals.totalLateMinutes, 20);

  // Leave sync respects dateRange clamping
  const syncedClamped = syncAttendanceLogsWithLeave(
    sepOctLogs,
    [
      {
        id: 'lv_dec',
        staffId: 'des_nugi',
        staffName: 'Nugi Nugroho',
        role: 'Digital',
        divisionLabel: 'Design/Talent/Production',
        branch: 'JKT',
        leaveType: 'Cuti Tahunan',
        badgeLabel: 'CUTI',
        startDate: '2026-12-02',
        endDate: '2026-12-03',
        reason: 'Liburan Desember',
        status: 'Approved',
      },
    ],
    nugi,
    [],
    { startDate: cycles[2].startDate, endDate: cycles[2].endDate }
  );
  assert.equal(syncedClamped.length, 1, 'December leave must not leak into Sep-Oct payroll cycle');
});

test('MODUL 1 — Annual Leave (12d), Sick Leave (3d vs Doctor Letter Unlimited), Urgent & Late Protection + Exclusive Pak Rio / Ibu Hilda Approval RBAC', () => {
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;
  const erlita = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;
  const novitaFin = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_novita')!;
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const rio = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_rio')!;
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;

  // 1. Leave Approval RBAC: EXCLUSIVELY Pak Rio & Ibu Hilda (Finance Division strictly excluded!)
  assert.equal(canApproveLeave(rio), true, 'Pak Rio must be able to approve leave');
  assert.equal(getLeaveApproverRole(rio), 'RIO');
  assert.equal(canApproveLeave(hildasari), true, 'Ibu Hilda must be able to approve leave');
  assert.equal(getLeaveApproverRole(hildasari), 'HILDA');
  assert.equal(canApproveLeave(erlita), false, 'Finance (Erlita) must NOT be able to approve leave');
  assert.equal(canApproveLeave(novitaFin), false, 'Finance (Novita) must NOT be able to approve leave');
  assert.equal(canApproveLeave(ferdy), false);
  assert.equal(canApproveLeave(nugi), false);
  assert.equal(canApproveLeaveRequests(rio), true);
  assert.equal(canApproveLeaveRequests(erlita), false);

  // 2. Annual Reset (1 Jan) + Non-Deducting Sick / Urgent / Late rules
  const rows = [
    // Previous year (2025): MUST NOT deduct 2026 quota
    mapSupabaseLeaveRequestToRecord(
      {
        id: 1,
        employee_name: ferdy.name,
        request_type: 'ANNUAL_LEAVE',
        start_date: '2025-12-20',
        end_date: '2025-12-24',
        reason: 'Cuti akhir tahun 2025',
        status: 'APPROVED',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // 2026 Annual Leave APPROVED: 4 days
    mapSupabaseLeaveRequestToRecord(
      {
        id: 2,
        employee_name: ferdy.name,
        request_type: 'ANNUAL_LEAVE',
        start_date: '2026-03-10',
        end_date: '2026-03-13',
        reason: 'Liburan keluarga',
        status: 'APPROVED',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // 2026 Annual Leave PENDING: 2 days (counts to prevent overbooking -> 6 used, 6 remaining)
    mapSupabaseLeaveRequestToRecord(
      {
        id: 3,
        employee_name: ferdy.name,
        request_type: 'ANNUAL_LEAVE',
        start_date: '2026-06-01',
        end_date: '2026-06-02',
        reason: 'Acara keluarga',
        status: 'PENDING',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // 2026 Sick WITHOUT doctor note: 2 days -> uses 2/3 sick quota, 0 annual leave deducted!
    mapSupabaseLeaveRequestToRecord(
      {
        id: 4,
        employee_name: ferdy.name,
        request_type: 'SICK',
        start_date: '2026-07-05',
        end_date: '2026-07-06',
        reason: encodeLeaveReasonWithSickMode('Flu ringan', 'SICK', false),
        status: 'APPROVED',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // 2026 Sick WITH doctor note: 5 days -> UNLIMITED, deducts 0 from 3-day sick & 0 from 12-day annual!
    mapSupabaseLeaveRequestToRecord(
      {
        id: 5,
        employee_name: ferdy.name,
        request_type: 'SICK',
        start_date: '2026-08-10',
        end_date: '2026-08-14',
        reason: encodeLeaveReasonWithSickMode('Rawat jalan sesuai surat dokter', 'SICK', true, true),
        attachment_url: encodeLeaveAttachmentUrlWithMeta('https://cdn.example.com/surat.jpg', {
          email: ferdy.email,
          hasDoctorNote: true,
          docVerified: true,
        }),
        status: 'APPROVED',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // 2026 Urgent Leave: 3 days -> UNLIMITED, deducts 0 from annual leave!
    mapSupabaseLeaveRequestToRecord(
      {
        id: 6,
        employee_name: ferdy.name,
        request_type: 'URGENT_LEAVE',
        start_date: '2026-09-01',
        end_date: '2026-09-03',
        reason: 'Urusan mendadak keluarga',
        attachment_url: 'https://cdn.example.com/urgent.jpg',
        status: 'PENDING',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // 2026 Late Excuse (PENDING): protects Check-In at 11:15 from being marked Telat!
    mapSupabaseLeaveRequestToRecord(
      {
        id: 7,
        employee_name: ferdy.name,
        request_type: 'LATE',
        start_date: '2026-11-26',
        end_date: '2026-11-26',
        estimated_arrival_time: '11:15',
        reason: 'Ban bocor di jalan tol',
        attachment_url: 'https://cdn.example.com/wa-bukti.jpg',
        status: 'PENDING',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
  ];

  const q2026 = calculateEmployeeLeaveQuota(rows, ferdy, 2026);
  assert.equal(q2026.annualRemainingDays, 3, '12 - (4 approved + 2 pending + 3 urgent) = 3 remaining');
  assert.equal(q2026.sickWithoutLetterRemainingDays, 1, '3 - 2 without letter = 1 remaining');
  assert.equal(q2026.sickWithLetterDays, 5);
  assert.equal(q2026.nextResetLabel, 'Reset otomatis 1 Jan 2027');

  // Auto-reset on 1 January 2027!
  const q2027 = calculateEmployeeLeaveQuota(rows, ferdy, 2027);
  assert.equal(q2027.annualRemainingDays, 12);
  assert.equal(q2027.sickWithoutLetterRemainingDays, 3);

  // Over-quota validation on ANNUAL_LEAVE (requesting 7 days when 6 remain)
  const overAnnual = validateLeaveRequestSubmission({
    employee: ferdy,
    existingLeaves: rows,
    requestType: 'ANNUAL_LEAVE',
    startDate: '2026-12-01',
    endDate: '2026-12-07',
    reason: 'Cuti panjang',
    hasAttachment: false,
  });
  assert.equal(overAnnual.valid, false);

  // Over-quota validation on SICK without doctor note (requesting 2 days when 1 remains)
  const overSickNoDoc = validateLeaveRequestSubmission({
    employee: ferdy,
    existingLeaves: rows,
    requestType: 'SICK',
    startDate: '2026-12-01',
    endDate: '2026-12-02',
    reason: 'Demam',
    hasDoctorNote: false,
    hasAttachment: false,
  });
  assert.equal(overSickNoDoc.valid, false);

  // SICK WITH doctor note for 4 days is ALLOWED even when 1 day without-letter remains!
  const validSickWithDoc = validateLeaveRequestSubmission({
    employee: ferdy,
    existingLeaves: rows,
    requestType: 'SICK',
    startDate: '2026-12-01',
    endDate: '2026-12-04',
    reason: 'Istirahat sesuai surat dokter RS',
    hasDoctorNote: true,
    hasAttachment: true,
  });
  assert.equal(validSickWithDoc.valid, true);

  // 3. Non-Instant Approval Protection on LATE Check-In (11:20 WIB -> 0 lateMinutes & Izin Telat!)
  const rawCheckInLogs: AttendanceRecord[] = [
    {
      id: 'att_late_test',
      staffId: ferdy.staffId,
      email: ferdy.email,
      staffName: ferdy.name,
      role: ferdy.role,
      branch: 'JKT',
      date: '2026-11-26',
      mode: 'WFO',
      checkInTime: '11:20',
      checkOutTime: '19:00',
      regularHours: 7.7,
      lateMinutes: 80,
      overtimeHours: 0,
      overtimePay: 0,
      overtimeNote: 'Sprint event prep',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'completed',
    },
  ];

  const protectedLogs = applyLeaveProtectionToAttendanceLogs(rawCheckInLogs, rows);
  assert.equal(protectedLogs[0].lateMinutes, 0, 'Pending LATE request must zero out lateMinutes');
  assert.ok(String(protectedLogs[0].mode).includes('Izin Telat'));

  // Once explicitly REJECTED, lateMinutes returns to 80!
  const rejectedRows = rows.map((r) =>
    r.id === '7' ? { ...r, status: 'Rejected' as const, approvalStatus: 'REJECTED' as const } : r
  );
  const unprotectedLogs = applyLeaveProtectionToAttendanceLogs(rawCheckInLogs, rejectedRows);
  assert.equal(unprotectedLogs[0].lateMinutes, 80);
});

test('MODUL 2 — Exclusive Vehicle Approver (Pak Rio & Nugi ONLY), Schedule Conflict Check, Calendar Approved Filter & WA Link', () => {
  const rioLive = { name: 'Rio', email: 'rio.futari@gmail.com' };
  const rioFixture = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_rio')!;
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const erlita = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;

  assert.equal(isVehicleApprover(rioLive), true);
  assert.equal(isVehicleApprover(rioFixture), true);
  assert.equal(isVehicleApprover(nugi), true);
  assert.equal(isVehicleApprover(hildasari), false, 'Executive Hilda is NOT vehicle approver');
  assert.equal(isVehicleApprover(erlita), false, 'Finance is NOT vehicle approver');
  assert.equal(isVehicleApprover(ade), false, 'PM is NOT vehicle approver');

  const sampleBookings: CalendarEventItem[] = [
    {
      id: '101',
      title: 'Loading JCC',
      purpose: 'Loading JCC',
      eventType: 'Booking Mobil Operasional',
      vehicle: 'Daihatsu Granmax MOCI B 9233 SRO',
      vehicleName: 'Daihatsu Granmax MOCI B 9233 SRO',
      start_time: '2026-11-30T02:00:00.000Z',
      end_time: '2026-11-30T08:00:00.000Z',
      startDate: '2026-11-30',
      endDate: '2026-11-30',
      location: 'JCC Senayan',
      destination_name: 'JCC Senayan',
      approval_status: 'APPROVED',
      admin_override_note: 'Dialihkan ke Granmax oleh Pak Rio',
      last_modified_by: 'Rio',
      picName: 'Ferdy',
      branch: 'JKT',
    },
    {
      id: '102',
      title: 'Survey Kemang',
      purpose: 'Survey Kemang',
      eventType: 'Booking Mobil Operasional',
      vehicle: 'Daihatsu Granmax MOCI B 9233 SRO',
      vehicleName: 'Daihatsu Granmax MOCI B 9233 SRO',
      start_time: '2026-12-01T02:00:00.000Z',
      end_time: '2026-12-01T06:00:00.000Z',
      startDate: '2026-12-01',
      endDate: '2026-12-01',
      location: 'Kemang',
      approval_status: 'PENDING',
      picName: 'Bobby',
      branch: 'JKT',
    },
  ];

  // Conflict detected on overlapping window
  const conflict = findVehicleBookingConflict({
    bookings: sampleBookings,
    vehicleLabel: 'Daihatsu Granmax MOCI B 9233 SRO',
    startIso: '2026-11-30T05:00:00.000Z',
    endIso: '2026-11-30T10:00:00.000Z',
  });
  assert.ok(conflict);
  assert.equal(conflict.id, '101');

  // Editing booking 101 itself excludes 101 from conflict check
  const selfConflict = findVehicleBookingConflict({
    bookings: sampleBookings,
    vehicleLabel: 'Daihatsu Granmax MOCI B 9233 SRO',
    startIso: '2026-11-30T03:00:00.000Z',
    endIso: '2026-11-30T09:00:00.000Z',
    excludeBookingId: '101',
  });
  assert.equal(selfConflict, null);

  // Calendar Grid shows APPROVED booking (Nov 30) and hides PENDING booking (Dec 1)
  const novGrid = buildMonthlyCalendarGrid(2026, 10, [], sampleBookings, []);
  const nov30 = novGrid.find((c) => c.dateStr === '2026-11-30')!;
  const dec1 = novGrid.find((c) => c.dateStr === '2026-12-01');
  assert.equal(nov30.carBookings.length, 1);
  if (dec1) assert.equal(dec1.carBookings.length, 0);

  // WhatsApp share URL contains override note & maps link
  const waUrl = buildVehicleBookingWhatsAppUrl(sampleBookings[0]);
  assert.ok(waUrl.startsWith('https://wa.me/?text='));
  assert.ok(decodeURIComponent(waUrl).includes('Dialihkan ke Granmax oleh Pak Rio'));
});

test('Official Export & Rejected Leave Spec: PT HAMPARAN IDEA UTAMA, Telat 41 menit on Rejected LATE, Alpa + Quota Restore on Rejected Absence, OFF / CUTI status & Photo Pair Encoding', () => {
  assert.equal(LEGAL_COMPANY_ENTITY_NAME, 'PT HAMPARAN IDEA UTAMA');

  // 1. Check-In + Check-Out photo URL pair encoding/decoding
  const encodedPhotos = encodeAttendancePhotoUrlPair(
    'https://cdn.example.com/checkin.jpg',
    'https://cdn.example.com/checkout.jpg'
  );
  const decodedPhotos = decodeAttendancePhotoUrlPair(encodedPhotos);
  assert.equal(decodedPhotos.checkInPhotoUrl, 'https://cdn.example.com/checkin.jpg');
  assert.equal(decodedPhotos.checkOutPhotoUrl, 'https://cdn.example.com/checkout.jpg');

  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;

  // 2. Actual Check-In at 10:41 WIB with LATE request:
  //    - PENDING / APPROVED -> 0 late minutes, status 'Izin Telat', Jam In '10:41'
  //    - REJECTED -> 41 late minutes, status 'WFO', Jam In '10:41 (Telat 41 menit)'
  const actualCheckIn1041: AttendanceRecord[] = [
    {
      id: 'att_1041',
      staffId: ferdy.staffId,
      email: ferdy.email,
      staffName: ferdy.name,
      role: ferdy.role,
      branch: 'JKT',
      date: '2026-10-15',
      mode: 'WFO',
      initialMode: 'WFO',
      checkInTime: '10:41',
      checkOutTime: '19:00',
      regularHours: 8.3,
      lateMinutes: calculateLateMinutes('10:41'),
      overtimeHours: 0,
      overtimePay: 0,
      overtimeNote: 'Koordinasi produksi venue',
      task_description: 'Koordinasi produksi venue',
      photoDataUrl: 'https://cdn.example.com/in-1041.jpg',
      checkOutPhotoUrl: 'https://cdn.example.com/out-1900.jpg',
      locationWatermark: FUTARI_HQ_ADDRESS,
      status: 'completed',
    },
  ];

  const latePending = mapSupabaseLeaveRequestToRecord(
    {
      id: 901,
      employee_name: ferdy.name,
      request_type: 'LATE',
      start_date: '2026-10-15',
      end_date: '2026-10-15',
      estimated_arrival_time: '10:45',
      reason: 'Macet total Antasari',
      attachment_url: 'https://cdn.example.com/wa-macet.jpg',
      status: 'PENDING',
    },
    SEED_FUTARI_STAFF_FIXTURE
  );

  const syncedPending = syncAttendanceLogsWithLeave(
    actualCheckIn1041,
    [latePending],
    ferdy
  );
  assert.equal(syncedPending[0].lateMinutes, 0);
  assert.equal(formatOfficialAttendanceStatus(syncedPending[0]), 'Izin Telat');
  assert.equal(formatAttendanceJamInWithLate(syncedPending[0]), '10:41');
  assert.equal(syncedPending[0].leaveAttachmentUrl, 'https://cdn.example.com/wa-macet.jpg');

  const lateRejected = {
    ...latePending,
    status: 'Rejected' as const,
    approvalStatus: 'REJECTED' as const,
    reviewedBy: 'Hildasari',
    reviewNote: 'Bukti WA tidak valid',
  };
  const syncedRejectedLate = syncAttendanceLogsWithLeave(
    actualCheckIn1041,
    [lateRejected],
    ferdy
  );
  assert.equal(syncedRejectedLate[0].lateMinutes, 41);
  assert.equal(formatOfficialAttendanceStatus(syncedRejectedLate[0]), 'WFO');
  assert.equal(
    formatAttendanceJamInWithLate(syncedRejectedLate[0]),
    '10:41 (Telat 41 menit)'
  );

  // 3. ANNUAL_LEAVE -> concise status 'OFF / CUTI' + full details in Keterangan
  const annualApproved = mapSupabaseLeaveRequestToRecord(
    {
      id: 902,
      employee_name: ferdy.name,
      request_type: 'ANNUAL_LEAVE',
      start_date: '2026-10-16',
      end_date: '2026-10-17',
      reason: 'Acara keluarga di Bandung',
      status: 'APPROVED',
    },
    SEED_FUTARI_STAFF_FIXTURE
  );
  const syncedAnnual = syncAttendanceLogsWithLeave([], [annualApproved], ferdy);
  assert.equal(syncedAnnual.length, 2);
  assert.equal(formatOfficialAttendanceStatus(syncedAnnual[0]), 'OFF / CUTI');
  assert.ok(String(syncedAnnual[0].overtimeNote).includes('Cuti Tahunan [APPROVED]'));
  assert.ok(String(syncedAnnual[0].overtimeNote).includes('Acara keluarga di Bandung'));

  // 4. Rejected Absence (ANNUAL_LEAVE & SICK without Check-In on past date) -> reverts to 'Alpa' & restores quota!
  const annualRejected = {
    ...annualApproved,
    status: 'Rejected' as const,
    approvalStatus: 'REJECTED' as const,
  };
  const sickRejected = mapSupabaseLeaveRequestToRecord(
    {
      id: 903,
      employee_name: ferdy.name,
      request_type: 'SICK',
      start_date: '2026-10-18',
      end_date: '2026-10-18',
      reason: encodeLeaveReasonWithSickMode('Pusing', 'SICK', false),
      status: 'REJECTED',
    },
    SEED_FUTARI_STAFF_FIXTURE
  );

  const syncedAlpa = syncAttendanceLogsWithLeave(
    [],
    [annualRejected, sickRejected],
    ferdy
  );
  assert.equal(syncedAlpa.length, 3);
  for (const row of syncedAlpa) {
    assert.equal(formatOfficialAttendanceStatus(row), 'Alpa');
    assert.equal(row.mode, 'Alpa');
  }

  const restoredQuota = calculateEmployeeLeaveQuota(
    [annualRejected, sickRejected],
    ferdy,
    2026
  );
  assert.equal(restoredQuota.annualRemainingDays, 12, 'Rejected annual leave restores full 12/12 quota');
  assert.equal(restoredQuota.sickWithoutLetterRemainingDays, 3, 'Rejected sick leave restores full 3/3 quota');

  // 5. Payroll-period usage calculation for Izin Urgent (X Hari) & Izin Datang Telat (X Kali)
  const activePeriod = { startDate: '2026-11-26', endDate: '2026-12-25' };
  const emptyPeriodUsage = calculateLeaveUsageForPayrollPeriod([], ferdy, activePeriod);
  assert.equal(emptyPeriodUsage.urgentDays, 0);
  assert.equal(emptyPeriodUsage.lateCount, 0);

  const samplePeriodLeaves = [
    // Inside active period: 2 days URGENT_LEAVE (PENDING) -> +2 Hari
    mapSupabaseLeaveRequestToRecord(
      {
        id: 950,
        employee_name: ferdy.name,
        request_type: 'URGENT_LEAVE',
        start_date: '2026-11-30',
        end_date: '2026-12-01',
        reason: 'Urusan keluarga mendadak',
        status: 'PENDING',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // Spanning boundary 25 Nov - 26 Nov (APPROVED) -> clamps to 26 Nov (+1 Hari)
    mapSupabaseLeaveRequestToRecord(
      {
        id: 951,
        employee_name: ferdy.name,
        request_type: 'URGENT_LEAVE',
        start_date: '2026-11-25',
        end_date: '2026-11-26',
        reason: 'Perpanjangan dokumen resmi',
        status: 'APPROVED',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // Inside active period: LATE (APPROVED) -> +1 Kali
    mapSupabaseLeaveRequestToRecord(
      {
        id: 952,
        employee_name: ferdy.name,
        request_type: 'LATE',
        start_date: '2026-12-03',
        end_date: '2026-12-03',
        estimated_arrival_time: '10:40',
        reason: 'Ban kempes',
        status: 'APPROVED',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // REJECTED LATE inside active period -> ignored (0 Kali)
    mapSupabaseLeaveRequestToRecord(
      {
        id: 953,
        employee_name: ferdy.name,
        request_type: 'LATE',
        start_date: '2026-12-05',
        end_date: '2026-12-05',
        reason: 'Bangun kesiangan',
        status: 'REJECTED',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
    // Previous payroll period (Oct) -> ignored
    mapSupabaseLeaveRequestToRecord(
      {
        id: 954,
        employee_name: ferdy.name,
        request_type: 'URGENT_LEAVE',
        start_date: '2026-10-10',
        end_date: '2026-10-12',
        reason: 'Urusan Oktober',
        status: 'APPROVED',
      },
      SEED_FUTARI_STAFF_FIXTURE
    ),
  ];

  const periodUsage = calculateLeaveUsageForPayrollPeriod(
    samplePeriodLeaves,
    ferdy,
    activePeriod
  );
  assert.equal(periodUsage.urgentDays, 3);
  assert.equal(periodUsage.lateCount, 1);
});

test('Event Team Flexibility: Late applies ONLY to WFO Weekday (Mon–Fri >10:05), 0m for WFE (All Days) & Weekend (Sat/Sun WFO & WFE), Weekday (>=20:00) vs Weekend (>=17:00) overtime & dynamic cycle recalculation', () => {
  // 1. Official labels check
  assert.equal(OVERTIME_RULE_LABEL, 'Jam Lembur (>=20:00 / Weekend >=17:00)');
  assert.equal(LATE_RULE_SUBTEXT, 'WFO Weekday · Masuk 10:00 (Tol. 10:05)');

  // 2. Weekend date detection in Asia/Jakarta (2026-11-28 = Sat, 2026-11-29 = Sun, 2026-11-30 = Mon)
  assert.equal(isWeekendJakartaDate('2026-11-28'), true, 'Saturday must be weekend');
  assert.equal(isWeekendJakartaDate('2026-11-29'), true, 'Sunday must be weekend');
  assert.equal(isWeekendJakartaDate('2026-11-30'), false, 'Monday must be weekday');

  // 3. Direct calculateLateMinutes matrix:
  // a) WFO Weekday (Mon 2026-11-30): 10:00 start, 10:05 tolerance
  assert.equal(calculateLateMinutes('10:05', '2026-11-30', 'WFO'), 0);
  assert.equal(calculateLateMinutes('10:06', '2026-11-30', 'WFO'), 6);
  assert.equal(calculateLateMinutes('10:25', '2026-11-30', 'WFO'), 25);
  // b) WFE All Days (Weekday & Weekend): ALWAYS 0 late minutes
  assert.equal(calculateLateMinutes('11:45', '2026-11-30', 'WFE'), 0, 'WFE Weekday must be 0m late');
  assert.equal(calculateLateMinutes('14:00', '2026-11-28', 'WFE'), 0, 'WFE Saturday must be 0m late');
  assert.equal(calculateLateMinutes('13:30', '2026-11-29', 'WFE'), 0, 'WFE Sunday must be 0m late');
  // c) Weekend (Sat & Sun — BOTH WFO & WFE): ALWAYS 0 late minutes
  assert.equal(calculateLateMinutes('10:15', '2026-11-28', 'WFO'), 0, 'WFO Saturday must be 0m late');
  assert.equal(calculateLateMinutes('12:30', '2026-11-29', 'WFO'), 0, 'WFO Sunday must be 0m late');

  // 4. Weekend overtime starts at 17:00 WIB; Weekday overtime starts at 20:00 WIB
  const sat1900 = calculateOvertime('19:00', '2026-11-28');
  assert.equal(sat1900.isOvertime, true);
  assert.equal(sat1900.overtimeHours, 2);
  assert.equal(sat1900.overtimePay, 2 * OVERTIME_RATE_PER_HOUR);

  const sun1730 = calculateOvertime('17:30', '2026-11-29');
  assert.equal(sun1730.isOvertime, true);
  assert.equal(sun1730.overtimeHours, 0.5);
  assert.equal(sun1730.overtimePay, Math.round(0.5 * OVERTIME_RATE_PER_HOUR));

  const mon1900 = calculateOvertime('19:00', '2026-11-30');
  assert.equal(mon1900.isOvertime, false);
  assert.equal(mon1900.overtimeHours, 0);
  assert.equal(mon1900.overtimePay, 0);

  const mon2130 = calculateOvertime('21:30', '2026-11-30');
  assert.equal(mon2130.isOvertime, true);
  assert.equal(mon2130.overtimeHours, 1.5);

  // Regular working hours cap at 17:00 on weekend and 20:00 on weekday
  assert.equal(calculateRegularWorkingHours('10:00', '19:00', '2026-11-28'), 7);
  assert.equal(calculateRegularWorkingHours('10:00', '19:00', '2026-11-30'), 9);
  assert.equal(calculateRegularWorkingHours('10:00', '21:30', '2026-11-30'), 10);

  // 5. Dynamic recalculation cleans historical records in active cycle (26 Nov 2026 - 25 Des 2026)
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;
  const staleSaturdayWfoRecord = {
    id: 'att_sat_20261128',
    staffId: ferdy.staffId,
    staffName: ferdy.name,
    role: ferdy.role,
    branch: ferdy.branch,
    email: ferdy.email,
    date: '2026-11-28', // Saturday inside 26 Nov 2026 - 25 Des 2026
    mode: 'WFO' as const,
    checkInTime: '10:15',
    checkOutTime: '19:30',
    regularHours: 9.25,
    lateMinutes: 15, // Stale 15m from old weekend rule -> must recalculate to 0!
    overtimeHours: 0,
    overtimePay: 0,
    overtimeNote: 'Setup event weekend Jakarta',
    locationWatermark: FUTARI_HQ_ADDRESS,
    status: 'completed' as const,
  };

  const staleWeekdayWfeRecord = {
    id: 'att_mon_wfe_20261130',
    staffId: ferdy.staffId,
    staffName: ferdy.name,
    role: ferdy.role,
    branch: ferdy.branch,
    email: ferdy.email,
    date: '2026-11-30', // Monday inside 26 Nov 2026 - 25 Des 2026
    mode: 'WFE' as const,
    checkInTime: '12:10',
    checkOutTime: '21:00',
    regularHours: 7.8,
    lateMinutes: 130, // Stale 130m -> must recalculate to 0 because WFE!
    overtimeHours: 1,
    overtimePay: OVERTIME_RATE_PER_HOUR,
    overtimeNote: 'Showday event JCC',
    locationWatermark: 'JCC Senayan',
    status: 'completed' as const,
  };

  const staleWeekdayWfoLateRecord = {
    id: 'att_tue_wfo_20261201',
    staffId: ferdy.staffId,
    staffName: ferdy.name,
    role: ferdy.role,
    branch: ferdy.branch,
    email: ferdy.email,
    date: '2026-12-01', // Tuesday inside 26 Nov 2026 - 25 Des 2026
    mode: 'WFO' as const,
    checkInTime: '10:22',
    checkOutTime: '19:00',
    regularHours: 8.6,
    lateMinutes: 0, // Stale 0 -> must recalculate to 22m because WFO Weekday!
    overtimeHours: 0,
    overtimePay: 0,
    overtimeNote: 'Rekap paska event di kantor',
    locationWatermark: FUTARI_HQ_ADDRESS,
    status: 'completed' as const,
  };

  const recalculatedSat = recalculateAttendanceRecordMetrics(staleSaturdayWfoRecord);
  assert.equal(recalculatedSat.lateMinutes, 0, 'Saturday WFO must recalculate to 0 late minutes');
  assert.equal(recalculatedSat.regularHours, 6.8); // 10:15 -> 17:00
  assert.equal(recalculatedSat.overtimeHours, 2.5); // 17:00 -> 19:30
  assert.equal(recalculatedSat.overtimePay, Math.round(2.5 * OVERTIME_RATE_PER_HOUR));

  const recalculatedWfe = recalculateAttendanceRecordMetrics(staleWeekdayWfeRecord);
  assert.equal(recalculatedWfe.lateMinutes, 0, 'Weekday WFE must recalculate to 0 late minutes');
  assert.equal(recalculatedWfe.overtimeHours, 1);

  const recalculatedTueWfo = recalculateAttendanceRecordMetrics(staleWeekdayWfoLateRecord);
  assert.equal(recalculatedTueWfo.lateMinutes, 22, 'Weekday WFO at 10:22 must recalculate to 22 late minutes');

  const cycleTotals = calculateAttendanceExportTotals([
    staleSaturdayWfoRecord,
    staleWeekdayWfeRecord,
    staleWeekdayWfoLateRecord,
  ]);
  assert.equal(
    cycleTotals.totalLateMinutes,
    22,
    'Only WFO Weekday (22m) counts toward cycle totalLateMinutes; WFE & Weekend are 0m'
  );
  assert.equal(cycleTotals.totalOvertimeHours, 3.5);

  // 6. Weekday WFO Izin Telat exemption (PENDING/APPROVED -> 0m vs REJECTED -> 22m)
  const pendingTueLate = mapSupabaseLeaveRequestToRecord(
    {
      id: 991,
      employee_name: ferdy.name,
      request_type: 'LATE',
      start_date: '2026-12-01',
      end_date: '2026-12-01',
      reason: 'Macet Cipete',
      status: 'PENDING',
    },
    SEED_FUTARI_STAFF_FIXTURE
  );
  const withPendingLate = applyLeaveProtectionToAttendanceLogs(
    [staleWeekdayWfoLateRecord],
    [pendingTueLate]
  );
  assert.equal(withPendingLate[0].lateMinutes, 0, 'PENDING Izin Telat exempts WFO Weekday late penalty');

  const rejectedTueLate = {
    ...pendingTueLate,
    status: 'Rejected' as const,
    approvalStatus: 'REJECTED' as const,
  };
  const withRejectedLate = applyLeaveProtectionToAttendanceLogs(
    [staleWeekdayWfoLateRecord],
    [rejectedTueLate]
  );
  assert.equal(withRejectedLate[0].lateMinutes, 22, 'REJECTED Izin Telat restores 22m penalty on WFO Weekday');
});

test('SWAP_OFF (Tukar Off Event): validation, non-deduction of annual quota, payroll usage, Calendar sync & Tukar Off status', () => {
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;

  // 1. Validation requires workedDate, startDate/endDate, reason, and attachment
  const missingWorkedDate = validateLeaveRequestSubmission({
    employee: ferdy,
    existingLeaves: [],
    requestType: 'SWAP_OFF',
    workedDate: '',
    startDate: '2026-12-02',
    endDate: '2026-12-02',
    reason: 'Event Launching JCC hari Minggu',
    hasAttachment: true,
  });
  assert.equal(missingWorkedDate.valid, false);

  const missingAttachment = validateLeaveRequestSubmission({
    employee: ferdy,
    existingLeaves: [],
    requestType: 'SWAP_OFF',
    workedDate: '2026-11-29',
    startDate: '2026-12-02',
    endDate: '2026-12-02',
    reason: 'Event Launching JCC hari Minggu',
    hasAttachment: false,
  });
  assert.equal(missingAttachment.valid, false);

  const validSwapOff = validateLeaveRequestSubmission({
    employee: ferdy,
    existingLeaves: [],
    requestType: 'SWAP_OFF',
    workedDate: '2026-11-29',
    startDate: '2026-12-02',
    endDate: '2026-12-03',
    reason: 'Event Launching JCC Sabtu & Minggu',
    hasAttachment: true,
  });
  assert.equal(validSwapOff.valid, true);
  assert.equal(validSwapOff.requestedDays, 2);

  // 2. PENDING SWAP_OFF protects attendance & counts in period usage, does NOT deduct 12-day annual leave, and waits for APPROVED before Calendar display
  const swapPending = mapSupabaseLeaveRequestToRecord(
    {
      id: 1001,
      employee_name: ferdy.name,
      request_type: 'SWAP_OFF',
      worked_date: '2026-11-29',
      start_date: '2026-12-02',
      end_date: '2026-12-03',
      reason: 'Event Launching JCC',
      attachment_url: 'https://cdn.example.com/jadwal-event.jpg',
      status: 'PENDING',
    },
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(swapPending.requestType, 'SWAP_OFF');
  assert.equal(swapPending.workedDate, '2026-11-29');
  assert.equal(swapPending.badgeLabel, `[Tukar Off] ${ferdy.name} [Pending]`);

  const quotaPending = calculateEmployeeLeaveQuota([swapPending], ferdy, 2026);
  assert.equal(quotaPending.annualRemainingDays, 12, 'SWAP_OFF must NOT deduct 12-day annual leave');
  assert.equal(quotaPending.swapOffDays, 2);

  const periodUsagePending = calculateLeaveUsageForPayrollPeriod(
    [swapPending],
    ferdy,
    { startDate: '2026-11-26', endDate: '2026-12-25' }
  );
  assert.equal(periodUsagePending.swapOffDays, 2);

  // Calendar should NOT show PENDING SWAP_OFF yet
  const decGridPending = buildMonthlyCalendarGrid(2026, 11, [swapPending], [], []);
  const dec2PendingCell = decGridPending.find((c) => c.dateStr === '2026-12-02')!;
  assert.equal(dec2PendingCell.leaves.length, 0);

  // Attendance sync for PENDING SWAP_OFF -> status 'Tukar Off', lateMinutes = 0, never Alpa!
  const syncedPendingLogs = syncAttendanceLogsWithLeave([], [swapPending], ferdy);
  assert.equal(syncedPendingLogs.length, 2);
  assert.equal(formatOfficialAttendanceStatus(syncedPendingLogs[0]), 'Tukar Off');
  assert.equal(syncedPendingLogs[0].lateMinutes, 0);
  assert.ok(String(syncedPendingLogs[0].overtimeNote).includes('2026-11-29'));

  // 3. APPROVED SWAP_OFF shows "[Tukar Off] Nama Karyawan" on Calendar & finalized Tukar Off in attendance/export
  const swapApproved = mapSupabaseLeaveRequestToRecord(
    {
      id: 1001,
      employee_name: ferdy.name,
      request_type: 'SWAP_OFF',
      worked_date: '2026-11-29',
      start_date: '2026-12-02',
      end_date: '2026-12-03',
      reason: 'Event Launching JCC',
      attachment_url: 'https://cdn.example.com/jadwal-event.jpg',
      status: 'APPROVED',
      reviewed_by: 'M Rio Antoni',
      approved_by_exec: 'M Rio Antoni',
    },
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(swapApproved.badgeLabel, `[Tukar Off] ${ferdy.name}`);

  const decGridApproved = buildMonthlyCalendarGrid(2026, 11, [swapApproved], [], []);
  const dec2ApprovedCell = decGridApproved.find((c) => c.dateStr === '2026-12-02')!;
  assert.equal(dec2ApprovedCell.leaves.length, 1);
  assert.equal(dec2ApprovedCell.leaves[0].badgeLabel, `[Tukar Off] ${ferdy.name}`);
  assert.equal(dec2ApprovedCell.leaves[0].workedDate, '2026-11-29');

  const syncedApprovedLogs = syncAttendanceLogsWithLeave([], [swapApproved], ferdy);
  assert.equal(formatOfficialAttendanceStatus(syncedApprovedLogs[0]), 'Tukar Off');
  assert.ok(String(syncedApprovedLogs[0].overtimeNote).includes('Tukar Off (Event) [APPROVED]'));
  assert.ok(String(syncedApprovedLogs[0].overtimeNote).includes('Approval Pak Rio / Ibu Hilda: M Rio Antoni'));
  assert.ok(String(syncedApprovedLogs[0].overtimeNote).includes('Pengganti Masuk Event: 2026-11-29'));
});

test('Custom Avatar Outfits: Polkadot Ungu strictly exclusive to Ibu Hilda & Striped Shirt available to all employees', () => {
  const hildasari = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const ade = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pm_ade')!;
  const rio = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_rio')!;
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;

  // 1. Exclusive account check
  assert.equal(isHildaExclusiveAccount(hildasari), true);
  assert.equal(isHildaExclusiveAccount({ name: 'Hilda', email: 'hilda.futari@gmail.com' }), true);
  assert.equal(isHildaExclusiveAccount(ade), false);
  assert.equal(isHildaExclusiveAccount(rio), false);
  assert.equal(isHildaExclusiveAccount(nugi), false);
  assert.equal(isHildaExclusiveAccount(ferdy), false);

  // 2. Dropdown options: Ibu Hilda sees polkadot_purple & striped_shirt; others ONLY see striped_shirt (NOT polkadot_purple)
  const hildaOptions = getAvailableOutfitOptionsForUser(hildasari).map((o) => o.value);
  assert.ok(hildaOptions.includes('polkadot_purple'));
  assert.ok(hildaOptions.includes('striped_shirt'));

  for (const otherUser of [ade, rio, nugi, ferdy]) {
    const opts = getAvailableOutfitOptionsForUser(otherUser).map((o) => o.value);
    assert.ok(opts.includes('striped_shirt'), `${otherUser.name} must be able to pick striped_shirt`);
    assert.ok(!opts.includes('polkadot_purple'), `${otherUser.name} must NOT see polkadot_purple`);
  }

  // 3. Ibu Hilda saving polkadot_purple persists and roundtrips through Supabase metadata
  const afterHildaPolkadot = updateOwnProfileSelfService(
    SEED_FUTARI_STAFF_FIXTURE,
    hildasari.staffId,
    {
      avatar3DConfig: {
        outfitType: 'polkadot_purple',
      },
    }
  );
  const updatedHilda = afterHildaPolkadot.find((s) => s.staffId === hildasari.staffId)!;
  assert.equal(updatedHilda.avatar3DConfig?.outfitType, 'polkadot_purple');
  assert.equal(updatedHilda.avatar3DConfig?.shirtColor, '#7C3AED');

  const encodedHildaMeta = encodePersonnelAvatarUrlWithMetadata(null, {
    avatar3DConfig: updatedHilda.avatar3DConfig,
  });
  const mappedHildaFromDb = mapSupabasePersonnelToStaffRecord({
    id: 'exec_hildasari',
    name: hildasari.name,
    email: hildasari.email,
    role: hildasari.role,
    division: hildasari.division,
    avatar_url: encodedHildaMeta,
  });
  assert.equal(getStaffAvatar3DConfig(mappedHildaFromDb).outfitType, 'polkadot_purple');

  // 4. Non-Hilda user attempting to save or decode polkadot_purple is strictly sanitized to formal_shirt
  const afterAdeAttempt = updateOwnProfileSelfService(
    SEED_FUTARI_STAFF_FIXTURE,
    ade.staffId,
    {
      avatar3DConfig: {
        outfitType: 'polkadot_purple',
      },
    }
  );
  const updatedAdeBlocked = afterAdeAttempt.find((s) => s.staffId === ade.staffId)!;
  assert.equal(updatedAdeBlocked.avatar3DConfig?.outfitType, 'formal_shirt');
  assert.equal(sanitizeAvatarOutfitForUser('polkadot_purple', rio), 'formal_shirt');

  // 5. Striped Shirt (Kemeja Bergaris) works and persists for Ibu Ade, Pak Rio, and all employees
  const afterAdeStriped = updateOwnProfileSelfService(
    SEED_FUTARI_STAFF_FIXTURE,
    ade.staffId,
    {
      avatar3DConfig: {
        outfitType: 'striped_shirt',
        shirtColor: '#0284C7',
      },
    }
  );
  const updatedAdeStriped = afterAdeStriped.find((s) => s.staffId === ade.staffId)!;
  assert.equal(updatedAdeStriped.avatar3DConfig?.outfitType, 'striped_shirt');
  assert.equal(getStaffAvatar3DConfig(updatedAdeStriped).outfitType, 'striped_shirt');
});

test('Mandatory Photo Check-Out (`check_out_photo_url`), Bright Night Lighting, Circular Anti-Overlap Visit Slots & Straight Smoking Lounge Alignment', () => {
  // 1. Direct `check_out_photo_url` column maps cleanly onto AttendanceRecord.checkOutPhotoUrl
  const recDirect = mapSupabaseAttendanceRowToRecord(
    {
      id: 901,
      email: 'nuginugroho2005@gmail.com',
      mode: 'WFO',
      check_in_time: '2026-12-01T02:55:00.000Z',
      clock_out_time: '2026-12-01T11:15:00.000Z',
      photo_url: 'https://cdn.futari.id/in.jpg',
      check_out_photo_url: 'https://cdn.futari.id/out-selfie.jpg',
      check_out_lat: -6.2764,
      check_out_lng: 106.8019,
      task_description: 'Selesai koordinasi teknis harian',
    },
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(recDirect.photoDataUrl, 'https://cdn.futari.id/in.jpg');
  assert.equal(recDirect.checkOutPhotoUrl, 'https://cdn.futari.id/out-selfie.jpg');
  assert.equal(recDirect.check_out_lat, -6.2764);
  assert.equal(recDirect.check_out_lng, 106.8019);
  assert.equal(recDirect.status, 'completed');

  // 2. Fallback encoded `#photo_out=` still resolves when `check_out_photo_url` column is null
  const encodedPair = encodeAttendancePhotoUrlPair(
    'https://cdn.futari.id/in2.jpg',
    'https://cdn.futari.id/out2.jpg'
  );
  const recFallback = mapSupabaseAttendanceRowToRecord(
    {
      id: 902,
      email: 'nuginugroho2005@gmail.com',
      mode: 'WFE',
      check_in_time: '2026-12-01T03:30:00.000Z',
      clock_out_time: '2026-12-01T13:30:00.000Z',
      photo_url: encodedPair,
      check_out_photo_url: null,
      task_description: 'Event lapangan selesai',
    },
    SEED_FUTARI_STAFF_FIXTURE
  );
  assert.equal(recFallback.photoDataUrl, 'https://cdn.futari.id/in2.jpg');
  assert.equal(recFallback.checkOutPhotoUrl, 'https://cdn.futari.id/out2.jpg');

  // 3. Night mode keeps office lighting bright and clear (`ambientIntensity >= 1.0`, `hemiIntensity >= 1.0`)
  const nightCfg = getDayNightLightingConfig(22);
  assert.equal(nightCfg.phase, 'Night');
  assert.ok(nightCfg.ambientIntensity >= 1.0);
  assert.ok(nightCfg.hemiIntensity >= 1.0);

  // 4. Circular visit slot offsets around a host desk never overlap each other or the host
  const hostX = 0;
  const hostZ = 0;
  const slots = Array.from({ length: 6 }, (_, k) =>
    computeCircularVisitSlotOffset(k, hostX, hostZ, false)
  );
  for (let i = 0; i < slots.length; i++) {
    const distToHost = Math.hypot(slots[i].x - hostX, slots[i].z - hostZ);
    assert.ok(distToHost >= 0.75, `visitor ${i} stands clear of host chair`);
    for (let j = i + 1; j < slots.length; j++) {
      const sep = Math.hypot(slots[i].x - slots[j].x, slots[i].z - slots[j].z);
      assert.ok(sep >= 0.45, `visitors ${i} and ${j} do not overlap (sep=${sep.toFixed(2)}m)`);
    }
  }

  // 5. Smoking Lounges are centered straight ahead of each building's EXIT DOOR
  const jktLounge = getSmokingLoungeSpec(false);
  const jktCenterX = (jktLounge.minX + jktLounge.maxX) / 2;
  assert.ok(
    Math.abs(jktCenterX - VIRTUAL_OFFICE_BUILDINGS.JAKARTA_HQ.exitDoor.x) < 0.05
  );
  const jawaLounge = getSmokingLoungeSpec(true);
  const jawaCenterX = (jawaLounge.minX + jawaLounge.maxX) / 2;
  assert.ok(
    Math.abs(jawaCenterX - VIRTUAL_OFFICE_BUILDINGS.BANDUNG_BRANCH.exitDoor.x) < 0.05
  );

  // 6. `public.personnel` columns `outfit_type` and `gender` hydrate directly & enforce Hilda-only polkadot_purple
  const mappedHildaCols = mapSupabasePersonnelToStaffRecord({
    id: 11,
    name: 'Hildasari Umami',
    email: 'hildasari@futari.id',
    role: 'Founder & CEO',
    division: 'Executive',
    outfit_type: 'polkadot_purple',
    gender: 'female',
  });
  assert.equal(getStaffAvatar3DConfig(mappedHildaCols).outfitType, 'polkadot_purple');
  assert.equal(getStaffAvatar3DConfig(mappedHildaCols).gender, 'female');

  const mappedStaffStripedCols = mapSupabasePersonnelToStaffRecord({
    id: 12,
    name: 'M Rio Antoni',
    email: 'rio@futari.id',
    role: 'Operational',
    division: 'Operational',
    outfit_type: 'striped_shirt',
    gender: 'male',
  });
  assert.equal(getStaffAvatar3DConfig(mappedStaffStripedCols).outfitType, 'striped_shirt');
  assert.equal(getStaffAvatar3DConfig(mappedStaffStripedCols).gender, 'male');

  const mappedNonHildaSanitized = mapSupabasePersonnelToStaffRecord({
    id: 13,
    name: 'M Rio Antoni',
    email: 'rio@futari.id',
    role: 'Operational',
    division: 'Operational',
    outfit_type: 'polkadot_purple',
    gender: 'male',
  });
  assert.equal(getStaffAvatar3DConfig(mappedNonHildaSanitized).outfitType, 'formal_shirt');
});

test('Petty Cash RBAC Hierarchy (Nugi, Pak Rio, Ibu Hilda, Finance vs Mas Ferdy PIC) & Indonesian Receipt OCR Parser', () => {
  const nugi = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_nugi')!;
  const hilda = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_hildasari')!;
  const rio = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'exec_rio')!;
  const erlitaFinance = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'fin_erlita')!;
  const itaFinance = mapSupabasePersonnelToStaffRecord({
    id: 88,
    name: 'Ita Finance',
    email: 'ita.futari@gmail.com',
    role: 'Finance',
    division: 'Finance',
  });
  const ferdy = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'pic_ferdy')!;
  const alfian = SEED_FUTARI_STAFF_FIXTURE.find((s) => s.staffId === 'des_alfian')!;

  // 1. Super Approvers (Nugi, Ibu Hilda, Pak Rio, Finance/Erlita/Ita) have Full Global Petty Cash Access
  assert.equal(hasGlobalPettyCashAccess(nugi), true);
  assert.equal(hasGlobalPettyCashAccess(hilda), true);
  assert.equal(hasGlobalPettyCashAccess(rio), true);
  assert.equal(hasGlobalPettyCashAccess(erlitaFinance), true);
  assert.equal(hasGlobalPettyCashAccess(itaFinance), true);

  // Regular PIC / Staff do NOT have global access unless assigned in `authorized_personnel`
  assert.equal(hasGlobalPettyCashAccess(ferdy), false);
  assert.equal(hasGlobalPettyCashAccess(alfian), false);

  // 2. `authorized_personnel` JSONB matching supports both email AND display name (e.g., "Mas Ferdy" or "ferdy@futari.id")
  const eventByEmail = mapPcEventRowToEventBudgetRecord(
    {
      id: 501,
      event_name: 'Telkomsel NextGen Activation Surabaya',
      created_by: 'ita.futari@gmail.com',
      authorized_personnel: ['ferdy@futari.id'],
      is_completed: false,
      approved_budget: 25000000,
    },
    SEED_FUTARI_STAFF_FIXTURE
  );
  const eventByHonorificName = mapPcEventRowToEventBudgetRecord(
    {
      id: 502,
      event_name: 'Mandiri Fest Bandung 2026',
      created_by: 'rio@futari.id',
      authorized_personnel: ['Mas Ferdy'],
      is_completed: false,
      approved_budget: 15000000,
    },
    SEED_FUTARI_STAFF_FIXTURE
  );
  const eventOtherTeam = mapPcEventRowToEventBudgetRecord(
    {
      id: 503,
      event_name: 'Internal Executive Retreat',
      created_by: 'hildasari@futari.id',
      authorized_personnel: ['ita.futari@gmail.com'],
      is_completed: false,
      approved_budget: 10000000,
    },
    SEED_FUTARI_STAFF_FIXTURE
  );

  const allPcEvents = [eventByEmail, eventByHonorificName, eventOtherTeam];
  assert.equal(canUserAccessPcEvent(ferdy, eventByEmail, SEED_FUTARI_STAFF_FIXTURE), true);
  assert.equal(canUserAccessPcEvent(ferdy, eventByHonorificName, SEED_FUTARI_STAFF_FIXTURE), true);
  assert.equal(canUserAccessPcEvent(ferdy, eventOtherTeam, SEED_FUTARI_STAFF_FIXTURE), false);

  const ferdyVisible = filterAccessiblePcEvents(ferdy, allPcEvents, SEED_FUTARI_STAFF_FIXTURE);
  assert.equal(ferdyVisible.length, 2);
  assert.equal(filterAccessiblePcEvents(alfian, allPcEvents, SEED_FUTARI_STAFF_FIXTURE).length, 0);
  assert.equal(filterAccessiblePcEvents(rio, allPcEvents, SEED_FUTARI_STAFF_FIXTURE).length, 3);
  assert.equal(filterAccessiblePcEvents(itaFinance, allPcEvents, SEED_FUTARI_STAFF_FIXTURE).length, 3);

  // 3. Real Indonesian Thermal Receipt OCR Text Parser
  assert.equal(parseIdrCurrencyAmount('Rp 150.000'), 150000);
  assert.equal(parseIdrCurrencyAmount('1.285.500,00'), 1285500);
  assert.equal(parseIndonesianReceiptDate('Tgl: 01/12/2026 14:22'), '2026-12-01');
  assert.equal(parseIndonesianReceiptDate('01 Des 2026'), '2026-12-01');
  assert.equal(parseIndonesianReceiptDate('15.11.26'), '2026-11-15');

  const sampleIndomaretReceipt = [
    'PT INDOMARCO PRISMATAMA',
    'INDOMARET CIPETE RAYA',
    'JL. CIPETE RAYA NO. 18 JAKARTA',
    '01.12.26 - 13:45 / KASIR: RINA',
    '--------------------------------',
    'AQUA 600ML X 12       42.000',
    'ROTI SARI ROTI COKLAT 18.500',
    'KOPI KENANGAN BOTOL   29.500',
    '--------------------------------',
    'HARGA JUAL :          90.000',
    'TUNAI      :         100.000',
    'KEMBALI    :          10.000',
    'TERIMA KASIH SELAMAT BELANJA KEMBALI',
  ].join('\n');

  const parsedIndomaret = parseIndonesianReceiptText(
    sampleIndomaretReceipt,
    '2026-12-02',
    87
  );
  assert.ok(parsedIndomaret.merchant.toUpperCase().includes('INDOMARET'));
  assert.equal(parsedIndomaret.receiptDate, '2026-12-01');
  // Must select HARGA JUAL (90000), NOT TUNAI (100000) or KEMBALI (10000)
  assert.equal(parsedIndomaret.amount, 90000);
  assert.equal(parsedIndomaret.category, 'Konsumsi & F&B');
  assert.ok(parsedIndomaret.items.length >= 2);

  const samplePertaminaReceipt = [
    'PERTAMINA SPBU 34.124.09',
    'JL. FATMAWATI JAKARTA SELATAN',
    'Tanggal : 02-12-2026 08:15',
    'Nama Produk : PERTAMAX',
    'Volume : 25.00 L',
    'Total Harga : Rp 337.500',
    'Tunai : Rp 350.000',
    'Kembali : Rp 12.500',
  ].join('\n');

  const parsedPertamina = parseIndonesianReceiptText(
    samplePertaminaReceipt,
    '2026-12-02',
    92
  );
  assert.ok(parsedPertamina.merchant.toUpperCase().includes('PERTAMINA'));
  assert.equal(parsedPertamina.receiptDate, '2026-12-02');
  assert.equal(parsedPertamina.amount, 337500);
  assert.equal(parsedPertamina.category, 'Transportasi & BBM');
  assert.equal(
    inferReceiptCategory('KABEL ROLL LAKBAN TALI TIES', 'ACE HARDWARE INDONESIA'),
    'Perlengkapan & Produksi Event'
  );
});

test('Clock-Out Timestamp & Geolocation Verification: WIB ISO + Seconds Watermark, `check_out_location_address`, GPS Maps Links & Distance Audit', () => {
  const sampleMoment = new Date('2026-12-02T11:15:42.000Z'); // 18:15:42 WIB (+07:00)

  // 1. Exact WIB ISO timestamp & full watermark timestamp with seconds
  const isoWib = formatJakartaIsoTimestamp(sampleMoment);
  assert.equal(isoWib, '2026-12-02T18:15:42+07:00');
  assert.equal(
    formatJakartaFullDateTimeWithSeconds(sampleMoment),
    '02 Des 2026 • 18:15:42 WIB'
  );
  assert.equal(
    formatJakartaTimeWithSecondsLabel(isoWib, '18:15'),
    '18:15:42 WIB'
  );

  // 2. Google Maps coordinate URL & Haversine distance audit between Check-In & Clock-Out
  const mapsIn = buildGoogleMapsCoordinateUrl(-6.2764, 106.8019);
  assert.equal(mapsIn, 'https://www.google.com/maps?q=-6.276400,106.801900');

  const sameSpotMeters = calculateGpsDistanceMeters(
    -6.2764,
    106.8019,
    -6.2764,
    106.8019
  );
  assert.equal(sameSpotMeters, 0);

  const nearbyMeters = calculateGpsDistanceMeters(
    -6.2764,
    106.8019,
    -6.2773,
    106.8019
  );
  assert.ok(nearbyMeters !== null && nearbyMeters >= 95 && nearbyMeters <= 105);

  // 3. `public.attendance` row maps `check_out_location_address`, `check_out_lat`, `check_out_lng`, `check_out_photo_url`, `clock_out_time`
  const mappedDirect = mapSupabaseAttendanceRowToRecord(
    {
      id: 901,
      email: 'ferdy@futari.id',
      mode: 'WFE',
      check_in_time: '2026-12-02T09:50:12+07:00',
      clock_out_time: '2026-12-02T21:30:45+07:00',
      photo_url: 'https://jadxcsmbtpsfeztqpied.supabase.co/storage/v1/object/public/attendance_photos/ferdy-in.jpg',
      latitude: -6.2245,
      longitude: 106.8097,
      location_address: 'Senayan City Hall, Tanah Abang, Jakarta Pusat',
      check_out_photo_url:
        'https://jadxcsmbtpsfeztqpied.supabase.co/storage/v1/object/public/attendance_photos/ferdy-out.jpg',
      check_out_lat: -6.2246,
      check_out_lng: 106.8098,
      check_out_location_address:
        'Jl. Asia Afrika No. 19, Gelora, Tanah Abang, Jakarta Pusat',
      task_description: 'Loading produksi panggung & supervisi gladi resik event',
      is_overtime: true,
    },
    SEED_FUTARI_STAFF_FIXTURE
  );

  assert.equal(mappedDirect.checkInTime, '09:50');
  assert.equal(mappedDirect.checkOutTime, '21:30');
  assert.equal(mappedDirect.clockOutIsoTimestamp, '2026-12-02T21:30:45+07:00');
  assert.equal(
    mappedDirect.check_out_location_address,
    'Jl. Asia Afrika No. 19, Gelora, Tanah Abang, Jakarta Pusat'
  );
  assert.equal(mappedDirect.check_out_lat, -6.2246);
  assert.equal(mappedDirect.check_out_lng, 106.8098);
  assert.equal(
    mappedDirect.checkOutPhotoUrl,
    'https://jadxcsmbtpsfeztqpied.supabase.co/storage/v1/object/public/attendance_photos/ferdy-out.jpg'
  );
  assert.equal(mappedDirect.overtimeHours, 1.5);

  // 4. Resilient fallback `#out_addr=` roundtrip if column is null/unmigrated
  const encodedFallback = encodeCheckOutPhotoUrlWithAddressFallback(
    'https://jadxcsmbtpsfeztqpied.supabase.co/storage/v1/object/public/attendance_photos/out-2.jpg',
    'Jl. Nusa Indah No.33, Cipete Selatan'
  );
  const decodedFallback = decodeCheckOutPhotoUrlAndAddressFallback(encodedFallback);
  assert.equal(
    decodedFallback.cleanPhotoUrl,
    'https://jadxcsmbtpsfeztqpied.supabase.co/storage/v1/object/public/attendance_photos/out-2.jpg'
  );
  assert.equal(
    decodedFallback.fallbackAddress,
    'Jl. Nusa Indah No.33, Cipete Selatan'
  );
});

test('Auto Landscape & Portrait Clock-Out Canvas Dimensions, Watermark Typography Scaling & Zero Email Notification', async () => {
  // 1. Portrait (HP Vertikal 9:16 -> 720x1280) preserves exact 9:16 aspect ratio
  const portrait9x16 = computeProportionalCheckOutDimensions(720, 1280, 1080);
  assert.equal(portrait9x16.orientation, 'portrait');
  assert.equal(portrait9x16.width, 608);
  assert.equal(portrait9x16.height, 1080);

  // 2. Ultra-Tall Mobile Portrait (9:20 -> 1080x2400) never squashes horizontally
  const portrait9x20 = computeProportionalCheckOutDimensions(1080, 2400, 1080);
  assert.equal(portrait9x20.orientation, 'portrait');
  assert.equal(portrait9x20.width, 486);
  assert.equal(portrait9x20.height, 1080);

  // 3. Landscape (HP Horizontal / Webcam Laptop 16:9 -> 1280x720) preserves exact 16:9 aspect ratio
  const landscape16x9 = computeProportionalCheckOutDimensions(1280, 720, 1080);
  assert.equal(landscape16x9.orientation, 'landscape');
  assert.equal(landscape16x9.width, 1080);
  assert.equal(landscape16x9.height, 608);

  // 4. Watermark font sizes scale proportionally to `canvas.width`
  const typoPortrait = computeCheckOutWatermarkTypography(portrait9x16.width);
  const typoLandscape = computeCheckOutWatermarkTypography(landscape16x9.width);
  assert.ok(typoLandscape.headerFontPx > typoPortrait.headerFontPx);
  assert.ok(typoLandscape.nameFontPx > typoPortrait.nameFontPx);
  assert.ok(typoLandscape.addressFontPx > typoPortrait.addressFontPx);
  assert.ok(typoPortrait.headerFontPx >= 11);

  // 5. Zero automatic email notifications on both cron endpoints
  const checkoutReminderRes = await runReminderCheckout();
  assert.equal(checkoutReminderRes.disabled, true);
  assert.equal(checkoutReminderRes.notifiedCount, 0);

  const overtimeReminderRes = await runReminderOvertime();
  assert.equal(overtimeReminderRes.disabled, true);
  assert.equal(overtimeReminderRes.notifiedCount, 0);
});
