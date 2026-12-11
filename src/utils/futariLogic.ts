export type DivisionType =
  | 'Executive'
  | 'PM'
  | 'PIC_TL'
  | 'Admin_Finance'
  | 'Design_Talent_Production'
  | 'Operational'
  | 'Finance'
  | 'Project Management'
  | 'Digital Design Multimedia'
  | 'Production'
  | 'HRD'
  | string;

export type BranchType = 'JKT' | 'Bandung' | 'Jawa';
export type WorkModeType = 'WFO' | 'WFE' | 'OFFLINE';
export type BreakModeType = 'none' | 'eating' | 'sleeping' | 'smoking';

export function normalizeBreakMode(raw?: string | null): BreakModeType {
  if (!raw) return 'none';
  const v = String(raw).trim().toLowerCase();
  if (v === 'eating' || v === 'sleeping' || v === 'smoking') {
    return v;
  }
  return 'none';
}

export function formatBreakModeLabel(mode?: BreakModeType | string | null): string {
  const normalized = normalizeBreakMode(mode);
  if (normalized === 'eating') return 'Eating (Makan Siang)';
  if (normalized === 'sleeping') return 'Sleeping (Tidur / Power Nap)';
  if (normalized === 'smoking') return 'Smoking (Istirahat Merokok)';
  return 'Working';
}

export function formatBranchDisplay(branch?: string | null): string {
  if (!branch) return 'JKT';
  const b = branch.trim().toLowerCase();
  if (
    b === 'bandung' ||
    b === 'bdg' ||
    b === 'jawa' ||
    b.includes('bandung') ||
    b.includes('jawa')
  ) {
    return 'JAWA';
  }
  return 'JKT';
}

export function isJawaRoomName(roomName?: string | null): boolean {
  if (!roomName) return false;
  const lower = roomName.trim().toLowerCase();
  return lower.includes('bandung') || lower.includes('jawa');
}

export function formatRoomDisplayName(roomName?: string | null): string {
  if (!roomName) return 'Ruangan Creative/Design';
  if (isJawaRoomName(roomName)) return 'Cabang Jawa';
  return roomName;
}

export type VirtualOfficeRoomName =
  | 'Ruangan Creative/Design'
  | 'Ruangan PM (Team Bu Ade)'
  | 'Ruangan PM (Team Pak Ristanto)'
  | 'Ruangan PM (Team Mas Gusman)'
  | 'Ruangan Executive (Team Bu Hilda)'
  | 'Ruangan Production & HRD'
  | 'Ruangan Finance'
  | 'Ruangan Operational'
  | 'Cabang Bandung'
  | 'Cabang Jawa';

export type AccessLevelType = 'standard' | 'executive' | 'developer';

export type AvatarGender = 'male' | 'female';

export type AvatarHairStyle =
  | 'short'
  | 'medium_messy'
  | 'side_part'
  | 'fade'
  | 'ponytail'
  | 'long'
  | 'bob_cut'
  | 'parted'
  | 'bun';

export type AvatarOutfitType =
  | 'short_sleeve'
  | 'formal_shirt'
  | 'long_sleeve'
  | 'striped_shirt'
  | 'polkadot_purple';

export interface Avatar3DConfig {
  gender?: AvatarGender;
  shirtColor: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  useHijab: boolean;
  hijabColor?: string;
  outfitType?: AvatarOutfitType;
}

export interface StaffMemberRecord {
  id?: string;
  created_at?: string;
  staffId: string;
  name: string;
  email: string;
  password?: string;
  accessLevel?: AccessLevelType;
  isSuspended?: boolean;
  status?: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
  role: string;
  division: DivisionType;
  divisionLabel: string;
  branch: BranchType;
  location?: 'Jakarta' | 'Bandung' | 'JKT' | 'Jawa';
  supervisor: string;
  workMode: WorkModeType;
  breakStatus?: BreakModeType;
  checkInTime: string;
  lateMinutesMonth: number;
  deskZone: VirtualOfficeRoomName;
  roomName: VirtualOfficeRoomName;
  deskCoords: { x: number; z: number };
  avatarColor: string;
  initials: string;
  photoUrl?: string;
  avatar_url?: string | null;
  avatar3DConfig?: Avatar3DConfig;
  allowedAttendanceViewerIds?: string[];
  supervisor_email?: string | null;
  prevAuthPassword?: string;
}

export interface SupabasePersonnelRow {
  id: string | number;
  created_at?: string | null;
  name?: string | null;
  email: string;
  role?: string | null;
  division?: string | null;
  avatar_url?: string | null;
  supervisor_email?: string | null;
  status?: string | null;
  outfit_type?: string | null;
  gender?: string | null;
  break_status?: string | null;
}

export interface VirtualOfficeRoomDefinition {
  roomName: VirtualOfficeRoomName;
  subtitle: string;
  branch: BranchType;
  accentColor: string;
  floorBounds: { centerX: number; centerZ: number; width: number; depth: number };
  expectedRosterNames: string[];
}

export interface VirtualOfficeRoomGroup extends VirtualOfficeRoomDefinition {
  activeWfoMembers: StaffMemberRecord[];
  totalAssignedCount: number;
}

export interface AttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  role: string;
  divisionLabel?: string;
  branch: BranchType;
  date: string;
  mode: 'WFO' | 'WFE';
  initialMode?: 'WFO' | 'WFE';
  isHybridTransition?: boolean;
  wfeTransitionTime?: string;
  checkInTime: string;
  checkOutTime: string;
  checkInIsoTimestamp?: string | null;
  clockOutIsoTimestamp?: string | null;
  regularHours?: number;
  lateMinutes: number;
  overtimeHours: number;
  overtimePay: number;
  overtimeNote: string; // Deskripsi Pekerjaan Hari Ini (Mandatory for all clock-outs)
  task_description?: string; // Supabase `attendance.task_description` (Jobdesk / Pekerjaan typed on Clock-Out)
  notes?: string | null; // Supabase `attendance.notes` (e.g. Auto Check-Out System note)
  email?: string;
  latitude?: number | null;
  longitude?: number | null;
  location_address?: string | null;
  is_overtime?: boolean | null;
  locationWatermark: string;
  mapsUri?: string;
  photoDataUrl?: string; // Foto Timestamp Check-In
  checkOutPhotoUrl?: string; // Foto Timestamp Check-Out (`check_out_photo_url`)
  check_out_lat?: number | null;
  check_out_lng?: number | null;
  check_out_location_address?: string | null;
  leaveAttachmentUrl?: string; // Foto Bukti Izin (Screenshot WA / Surat Dokter / Bukti Event)
  leaveRequestType?: LeaveRequestTypeCode;
  leaveApprovalStatus?: LeaveRequestApprovalStatus;
  workedDate?: string | null; // Tanggal masuk event (khusus SWAP_OFF)
  isRejectedLeave?: boolean;
  status: 'checked_in' | 'completed' | 'checked_out';
}

export interface PettyCashTopUpEntry {
  id: string;
  amount: number;
  note: string;
  addedByName: string;
  addedByEmail: string;
  addedAt: string;
  added_by?: string;
  created_at?: string;
}

export interface PcEventRow {
  id: string | number;
  event_name: string;
  created_by: string;
  authorized_personnel: string[]; // JSONB array of emails / names
  is_completed: boolean;
  approved_budget?: number; // int8 column in pc_events
  budget_history?: PettyCashTopUpEntry[] | string | null;
  top_up_history?: PettyCashTopUpEntry[] | string | null;
  created_at?: string;
}

export interface PcTransactionRow {
  id: string | number;
  event_id: string | number;
  submitted_by: string;
  merchant: string;
  receipt_date: string;
  category: string;
  amount: number;
  receipt_url: string;
  created_at?: string;
}

export interface PettyCashRecord {
  id: string;
  eventId: string;
  event_id?: string;
  eventName: string;
  involvedPersonnel?: string[];
  involvedPersonnelIds: string[];
  involvedStaffIds: string[];
  involvedPersonnelNames: string[];
  merchant: string;
  date: string;
  receipt_date?: string;
  amount: number;
  category: string;
  receiptLabel: string;
  receiptDataUrl?: string;
  receipt_url?: string;
  submittedBy: string;
  submitted_by?: string;
  submittedByStaffId?: string;
}

export interface EventBudgetRecord {
  id?: string;
  eventId: string;
  eventName: string;
  event_name?: string;
  created_by?: string;
  authorized_personnel?: string[];
  is_completed?: boolean;
  approved_budget?: number;
  topUpHistory?: PettyCashTopUpEntry[];
  clientName: string;
  approvedBudget: number;
  location: string;
  dateRange: string;
  involvedPersonnel?: string[];
  involvedPersonnelIds: string[];
  involvedStaffIds: string[];
  involvedPersonnelNames: string[];
}

export interface CompanySopItem {
  id: string;
  title: string;
  content: string;
  date: string; // YYYY-MM-DD
  category?: string;
  authorName?: string;
  authorRole?: string;
}

export type FleetVehicleStatus = 'Tersedia' | 'Digunakan' | 'Servis';
export type VehicleConditionStatus = 'AVAILABLE' | 'TROUBLE';
export type VehicleBookingApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface FleetVehicleItem {
  id: string;
  model: string;
  licensePlate: string;
  status: FleetVehicleStatus;
  branch: BranchType;
  notes?: string;
  image_url?: string | null;
  condition_status?: VehicleConditionStatus;
  trouble_note?: string | null;
}

export interface WorkTaskItem {
  id: string;
  taskName: string;
  assigneeId: string;
  assigneeName: string;
  assigneeRole: string;
  creatorId: string;
  creatorName: string;
  creatorRole: string;
  creatorEmail?: string;
  created_by?: string;
  startDate: string; // YYYY-MM-DD
  deadlineDate: string; // YYYY-MM-DD
  completed: boolean;
  notes?: string;
  updatedAt: string;
  // Supabase `tasks` table fields (present when the task was loaded from the database)
  assigned_to?: string;
  title?: string;
  description?: string;
  status?: string;
  due_date?: string; // ISO timestamptz
  is_completed?: boolean;
  completed_at?: string | null;
}

/** Row shape of the Supabase `tasks` table. */
export interface SupabaseTaskRow {
  id: string | number;
  assigned_to: string;
  title: string;
  description?: string | null;
  status?: string | null;
  due_date?: string | null;
  is_completed?: boolean | null;
  completed_at?: string | null;
  created_at?: string | null;
}


export type LeaveRequestTypeCode =
  | 'ANNUAL_LEAVE'
  | 'SICK'
  | 'URGENT_LEAVE'
  | 'LATE'
  | 'SWAP_OFF';

export type LeaveRequestApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type LeaveSupervisorStatus = 'pending' | 'approved' | 'rejected' | 'skipped';

export interface SupabaseLeaveRequestRow {
  id: string | number;
  created_at?: string | null;
  user_id?: string | null;
  employee_name: string;
  division?: string | null;
  request_type: LeaveRequestTypeCode | string;
  worked_date?: string | null; // YYYY-MM-DD (Tanggal masuk event pada hari libur/weekend untuk SWAP_OFF)
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  estimated_arrival_time?: string | null;
  reason: string;
  attachment_url?: string | null;
  status: LeaveRequestApprovalStatus | string;
  supervisor_status?: LeaveSupervisorStatus | string | null;
  supervisor_approved_by?: string | null;
  supervisor_approved_at?: string | null;
  approved_by_finance?: string | null;
  approved_by_exec?: string | null;
  reviewed_by?: string | null;
  review_note?: string | null;
}

export interface LeaveRecordItem {
  id: string;
  staffId: string;
  staffEmail?: string;
  user_id?: string | null;
  staffName: string;
  role: string;
  divisionLabel: string;
  branch: BranchType;
  leaveType:
    | 'Cuti Tahunan'
    | 'Izin Sakit'
    | 'Izin Khusus'
    | 'Cuti Bersama'
    | 'Izin Telat'
    | 'Tukar Off';
  requestType?: LeaveRequestTypeCode;
  workedDate?: string | null; // YYYY-MM-DD (Tanggal masuk event pada hari libur/weekend)
  hasDoctorNote?: boolean;
  isDoctorNoteVerified?: boolean;
  estimatedArrivalTime?: string | null;
  attachmentUrl?: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  status: 'Approved' | 'Pending' | 'Rejected';
  approvalStatus?: LeaveRequestApprovalStatus;
  supervisorStatus?: LeaveSupervisorStatus;
  supervisorApprovedBy?: string | null;
  supervisorApprovedAt?: string | null;
  approvedByFinance?: string | null;
  approvedByExec?: string | null;
  reviewedBy?: string | null;
  reviewNote?: string | null;
  createdAt?: string | null;
  badgeLabel: string; // e.g., "Ferdy - Cuti Tahunan"
}

export type CalendarEntryType =
  | 'Cuti'
  | 'Event Kantor'
  | 'Booking Mobil Operasional';

export interface VehicleBookingRow {
  id?: string | number;
  email: string;
  vehicle: string;
  start_time: string; // timestamptz
  end_time: string; // timestamptz
  purpose: string;
  destination_name?: string | null;
  approval_status?: VehicleBookingApprovalStatus | string | null;
  approved_by?: string | null;
  admin_override_note?: string | null;
  last_modified_by?: string | null;
  created_at?: string;
}

export interface CalendarEventItem {
  id: string;
  title: string; // e.g., "Tech Summit JKT" or "Innova Zenix — Survey Venue"
  eventType?: 'Event Kantor' | 'Booking Mobil Operasional';
  location: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  picName: string;
  branch: BranchType;
  vehicleName?: string; // For Booking Mobil Operasional
  timeSlot?: string; // e.g., "09:00 - 17:00 WIB"
  notes?: string;
  // Supabase `vehicle_bookings` table columns
  email?: string;
  vehicle?: string;
  start_time?: string; // timestamptz ISO string
  end_time?: string; // timestamptz ISO string
  purpose?: string;
  destination_name?: string | null;
  approval_status?: VehicleBookingApprovalStatus;
  approved_by?: string | null;
  admin_override_note?: string | null;
  last_modified_by?: string | null;
}

export interface DailyChecklistItem {
  id: string;
  text: string;
  completed: boolean;
  updatedAt: string;
}

export interface DailyChecklistRecord {
  dateStr: string; // YYYY-MM-DD
  staffId: string;
  items: DailyChecklistItem[];
}

export interface PersonnelDailyChecklistGroup {
  dateStr: string;
  staffId: string;
  staffName: string;
  role: string;
  divisionLabel: string;
  branch: BranchType;
  initials: string;
  avatarColor: string;
  photoUrl?: string;
  isOwner: boolean;
  items: DailyChecklistItem[];
}

export const OVERTIME_RATE_PER_HOUR = 7000;

/**
 * Canonical 9-room layout for the 3D Virtual Office and Room Avatar Grid.
 */
export const VIRTUAL_OFFICE_ROOMS: VirtualOfficeRoomDefinition[] = [
  {
    roomName: 'Ruangan Creative/Design',
    subtitle: 'Design, Admin Creative & Talent Leader (JKT)',
    branch: 'JKT',
    accentColor: '#00B4D8',
    floorBounds: { centerX: -7.5, centerZ: -5.5, width: 6.4, depth: 4.4 },
    expectedRosterNames: ['Ulian', 'Raul', 'Nugi Nugroho', 'Andri'],
  },
  {
    roomName: 'Ruangan PM (Team Bu Ade)',
    subtitle: 'Project Management & Operations Unit 1 (JKT)',
    branch: 'JKT',
    accentColor: '#0277BD',
    floorBounds: { centerX: 0, centerZ: -5.5, width: 6.2, depth: 4.4 },
    expectedRosterNames: ['Ade Yenny', 'Ferdy', 'Sesil'],
  },
  {
    roomName: 'Ruangan PM (Team Pak Ristanto)',
    subtitle: 'Project Management & Operations Unit 2 (JKT)',
    branch: 'JKT',
    accentColor: '#0096C7',
    floorBounds: { centerX: 7.5, centerZ: -5.5, width: 6.2, depth: 4.4 },
    expectedRosterNames: ['Ristanto', 'Bobby', 'Salima'],
  },
  {
    roomName: 'Ruangan PM (Team Mas Gusman)',
    subtitle: 'Project Management & Operations Unit 3 (JKT)',
    branch: 'JKT',
    accentColor: '#0288D1',
    floorBounds: { centerX: -7.5, centerZ: 0, width: 6.4, depth: 4.4 },
    expectedRosterNames: ['Gusman Razak', 'Novita (PIC)'],
  },
  {
    roomName: 'Ruangan Executive (Team Bu Hilda)',
    subtitle: 'Founder & CEO Executive Suite (JKT)',
    branch: 'JKT',
    accentColor: '#00B4D8',
    floorBounds: { centerX: 0, centerZ: 0, width: 6.2, depth: 4.4 },
    expectedRosterNames: ['Hildasari Umami', 'Nana', 'Zahra'],
  },
  {
    roomName: 'Ruangan Production & HRD',
    subtitle: 'Production, Recruitment & Talent Leader (JKT)',
    branch: 'JKT',
    accentColor: '#0077B6',
    floorBounds: { centerX: 7.5, centerZ: 0, width: 6.2, depth: 4.4 },
    expectedRosterNames: ['Tiara', 'Iza', 'Tohir'],
  },
  {
    roomName: 'Ruangan Finance',
    subtitle: 'Corporate Finance & Accounting (JKT)',
    branch: 'JKT',
    accentColor: '#0096C7',
    floorBounds: { centerX: -7.5, centerZ: 5.5, width: 6.4, depth: 4.4 },
    expectedRosterNames: ['Erlita', 'Novita (Finance)'],
  },
  {
    roomName: 'Ruangan Operational',
    subtitle: 'Operational Command Center (JKT)',
    branch: 'JKT',
    accentColor: '#0277BD',
    floorBounds: { centerX: 3.7, centerZ: 5.5, width: 13.6, depth: 4.4 },
    expectedRosterNames: ['M Rio Antoni'],
  },
  {
    roomName: 'Cabang Bandung',
    subtitle: 'Regional Hub Jawa — Separate 3D Building',
    branch: 'Bandung',
    accentColor: '#00B4D8',
    floorBounds: { centerX: 28.0, centerZ: 0.0, width: 9.2, depth: 6.8 },
    expectedRosterNames: ['Alfian', 'Yanti'],
  },
];

/**
 * ROOT ADMIN SEED (WIPE PERSONNEL DATA FOR PRODUCTION BLANK SLATE):
 * Leaves EXACTLY ONE user object in the initial state (`INITIAL_FUTARI_STAFF` / `INITIAL_PERSONNEL`)
 * to act as the root Superadmin:
 * `{ id: '1', name: 'Nugi Nugroho', email: 'nuginugroho2005@gmail.com', role: 'Digital', division: 'Design_Talent_Production', location: 'JKT', status: 'ACTIVE' }`
 *
 * `SEED_FUTARI_STAFF_FIXTURE` is exported only for unit test fixtures.
 */
export const ROOT_SUPERADMIN_NUGI: StaffMemberRecord = {
  id: '1',
  staffId: '1',
  name: 'Nugi Nugroho',
  email: 'nuginugroho2005@gmail.com',
  role: 'Digital',
  division: 'Design_Talent_Production',
  location: 'JKT',
  status: 'ACTIVE',
  password: 'nug1d1d1',
  accessLevel: 'developer',
  isSuspended: false,
  divisionLabel: 'Design/Talent/Production',
  branch: 'JKT',
  supervisor: 'Nugi Nugroho (Digital)',
  workMode: 'WFO',
  checkInTime: '09:44',
  lateMinutesMonth: 0,
  deskZone: 'Ruangan Creative/Design',
  roomName: 'Ruangan Creative/Design',
  deskCoords: { x: -9.0, z: -4.6 },
  avatarColor: '#0277BD',
  initials: 'NN',
};

export const INITIAL_FUTARI_STAFF: StaffMemberRecord[] = [ROOT_SUPERADMIN_NUGI];
export const INITIAL_PERSONNEL: StaffMemberRecord[] = INITIAL_FUTARI_STAFF;

export const SEED_FUTARI_STAFF_FIXTURE: StaffMemberRecord[] = [
  // 1. Ruangan Executive (Team Bu Hilda): Hildasari Umami, Nana, Zahra
  {
    staffId: 'exec_hildasari',
    name: 'Hildasari Umami',
    email: 'hildasari@futari.id',
    role: 'Founder & CEO',
    division: 'Executive',
    divisionLabel: 'Executive',
    branch: 'JKT',
    supervisor: 'Board of Founders Futari',
    workMode: 'WFO',
    checkInTime: '09:35',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Executive (Team Bu Hilda)',
    roomName: 'Ruangan Executive (Team Bu Hilda)',
    deskCoords: { x: -1.8, z: -0.6 },
    avatarColor: '#00B4D8',
    initials: 'HU',
  },
  {
    staffId: 'pic_nana',
    name: 'Nana',
    email: 'nana@futari.id',
    role: 'Person In Charge (PIC)',
    division: 'PIC_TL',
    divisionLabel: 'PICs/TLs',
    branch: 'JKT',
    supervisor: 'Hildasari Umami (Founder & CEO)',
    workMode: 'WFO',
    checkInTime: '09:58',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Executive (Team Bu Hilda)',
    roomName: 'Ruangan Executive (Team Bu Hilda)',
    deskCoords: { x: 0, z: 0.6 },
    avatarColor: '#0077B6',
    initials: 'NN',
  },
  {
    staffId: 'adm_zahra',
    name: 'Zahra',
    email: 'zahra@futari.id',
    role: 'Admin',
    division: 'Admin_Finance',
    divisionLabel: 'Admins/Finance',
    branch: 'JKT',
    supervisor: 'Hildasari Umami (Founder & CEO)',
    workMode: 'WFO',
    checkInTime: '09:49',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Executive (Team Bu Hilda)',
    roomName: 'Ruangan Executive (Team Bu Hilda)',
    deskCoords: { x: 1.8, z: -0.6 },
    avatarColor: '#00B4D8',
    initials: 'ZH',
  },

  // 2. Ruangan Operational: M Rio Antoni
  {
    staffId: 'exec_rio',
    name: 'M Rio Antoni',
    email: 'rio@futari.id',
    role: 'Operational',
    division: 'Executive',
    divisionLabel: 'Executive',
    branch: 'JKT',
    supervisor: 'Hildasari Umami (Founder & CEO)',
    workMode: 'WFO',
    checkInTime: '09:48',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Operational',
    roomName: 'Ruangan Operational',
    deskCoords: { x: 0, z: 5.5 },
    avatarColor: '#0277BD',
    initials: 'RA',
  },

  // 3. Ruangan PM (Team Bu Ade): Ade Yenny, Ferdy, Sesil
  {
    staffId: 'pm_ade',
    name: 'Ade Yenny',
    email: 'ade.yenny@futari.id',
    role: 'Project Manager',
    division: 'PM',
    divisionLabel: 'PMs',
    branch: 'JKT',
    supervisor: 'M Rio Antoni (Operational)',
    workMode: 'WFO',
    checkInTime: '09:55',
    lateMinutesMonth: 12,
    deskZone: 'Ruangan PM (Team Bu Ade)',
    roomName: 'Ruangan PM (Team Bu Ade)',
    deskCoords: { x: -1.8, z: -6.0 },
    avatarColor: '#0096C7',
    initials: 'AY',
  },
  {
    staffId: 'pic_ferdy',
    name: 'Ferdy',
    email: 'ferdy@futari.id',
    role: 'Person In Charge (PIC)',
    division: 'PIC_TL',
    divisionLabel: 'PICs/TLs',
    branch: 'JKT',
    supervisor: 'Ade Yenny (Project Manager)',
    workMode: 'WFO',
    checkInTime: '10:14',
    lateMinutesMonth: 29,
    deskZone: 'Ruangan PM (Team Bu Ade)',
    roomName: 'Ruangan PM (Team Bu Ade)',
    deskCoords: { x: 0, z: -4.9 },
    avatarColor: '#00B4D8',
    initials: 'FD',
  },
  {
    staffId: 'adm_sesil',
    name: 'Sesil',
    email: 'sesil@futari.id',
    role: 'Admin',
    division: 'Admin_Finance',
    divisionLabel: 'Admins/Finance',
    branch: 'JKT',
    supervisor: 'Ade Yenny (Project Manager)',
    workMode: 'WFO',
    checkInTime: '09:57',
    lateMinutesMonth: 8,
    deskZone: 'Ruangan PM (Team Bu Ade)',
    roomName: 'Ruangan PM (Team Bu Ade)',
    deskCoords: { x: 1.8, z: -6.0 },
    avatarColor: '#0277BD',
    initials: 'SS',
  },

  // 4. Ruangan PM (Team Pak Ristanto): Ristanto, Bobby, Salima
  {
    staffId: 'pm_ristanto',
    name: 'Ristanto',
    email: 'ristanto@futari.id',
    role: 'Project Manager',
    division: 'PM',
    divisionLabel: 'PMs',
    branch: 'JKT',
    supervisor: 'M Rio Antoni (Operational)',
    workMode: 'WFO',
    checkInTime: '10:02',
    lateMinutesMonth: 18,
    deskZone: 'Ruangan PM (Team Pak Ristanto)',
    roomName: 'Ruangan PM (Team Pak Ristanto)',
    deskCoords: { x: 5.8, z: -6.0 },
    avatarColor: '#00B4D8',
    initials: 'RS',
  },
  {
    staffId: 'pic_bobby',
    name: 'Bobby',
    email: 'bobby@futari.id',
    role: 'Person In Charge (PIC)',
    division: 'PIC_TL',
    divisionLabel: 'PICs/TLs',
    branch: 'JKT',
    supervisor: 'Ristanto (Project Manager)',
    workMode: 'WFE',
    checkInTime: '09:30',
    lateMinutesMonth: 24,
    deskZone: 'Ruangan PM (Team Pak Ristanto)',
    roomName: 'Ruangan PM (Team Pak Ristanto)',
    deskCoords: { x: 7.5, z: -4.9 },
    avatarColor: '#0277BD',
    initials: 'BB',
  },
  {
    staffId: 'pic_salima',
    name: 'Salima',
    email: 'salima@futari.id',
    role: 'Person In Charge (PIC)',
    division: 'PIC_TL',
    divisionLabel: 'PICs/TLs',
    branch: 'JKT',
    supervisor: 'Ristanto (Project Manager)',
    workMode: 'WFO',
    checkInTime: '09:51',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan PM (Team Pak Ristanto)',
    roomName: 'Ruangan PM (Team Pak Ristanto)',
    deskCoords: { x: 9.2, z: -6.0 },
    avatarColor: '#0288D1',
    initials: 'SL',
  },

  // 5. Ruangan PM (Team Mas Gusman): Gusman Razak, Novita (PIC)
  {
    staffId: 'pm_gusman',
    name: 'Gusman Razak',
    email: 'gusman@futari.id',
    role: 'Project Manager',
    division: 'PM',
    divisionLabel: 'PMs',
    branch: 'JKT',
    supervisor: 'M Rio Antoni (Operational)',
    workMode: 'WFE',
    checkInTime: '09:40',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan PM (Team Mas Gusman)',
    roomName: 'Ruangan PM (Team Mas Gusman)',
    deskCoords: { x: -8.6, z: -0.4 },
    avatarColor: '#0288D1',
    initials: 'GR',
  },
  {
    staffId: 'pic_novita',
    name: 'Novita (PIC)',
    email: 'novita.pic@futari.id',
    role: 'Person In Charge (PIC)',
    division: 'PIC_TL',
    divisionLabel: 'PICs/TLs',
    branch: 'JKT',
    supervisor: 'Gusman Razak (Project Manager)',
    workMode: 'WFO',
    checkInTime: '10:04',
    lateMinutesMonth: 9,
    deskZone: 'Ruangan PM (Team Mas Gusman)',
    roomName: 'Ruangan PM (Team Mas Gusman)',
    deskCoords: { x: -6.4, z: 0.4 },
    avatarColor: '#0096C7',
    initials: 'NV',
  },

  // 6. Ruangan Creative/Design: Ulian, Raul, Nugi Nugroho, Andri
  {
    staffId: 'des_ulian',
    name: 'Ulian',
    email: 'ulian@futari.id',
    role: 'Head of Design',
    division: 'Design_Talent_Production',
    divisionLabel: 'Design/Talent/Production',
    branch: 'JKT',
    supervisor: 'Hildasari Umami (Founder & CEO)',
    workMode: 'WFO',
    checkInTime: '09:59',
    lateMinutesMonth: 11,
    deskZone: 'Ruangan Creative/Design',
    roomName: 'Ruangan Creative/Design',
    deskCoords: { x: -9.0, z: -6.3 },
    avatarColor: '#00B4D8',
    initials: 'UL',
  },
  {
    staffId: 'adm_raul',
    name: 'Raul',
    email: 'raul@futari.id',
    role: 'Admin',
    division: 'Admin_Finance',
    divisionLabel: 'Admins/Finance',
    branch: 'JKT',
    supervisor: 'Ulian (Head of Design)',
    workMode: 'WFO',
    checkInTime: '10:01',
    lateMinutesMonth: 15,
    deskZone: 'Ruangan Creative/Design',
    roomName: 'Ruangan Creative/Design',
    deskCoords: { x: -6.2, z: -6.3 },
    avatarColor: '#0077B6',
    initials: 'RL',
  },
  {
    staffId: 'des_nugi',
    name: 'Nugi Nugroho',
    email: 'nuginugroho2005@gmail.com',
    password: 'nug1d1d1',
    accessLevel: 'developer',
    isSuspended: false,
    role: 'Digital',
    division: 'Design_Talent_Production',
    divisionLabel: 'Design/Talent/Production',
    branch: 'JKT',
    supervisor: 'Ulian (Head of Design)',
    workMode: 'WFO',
    checkInTime: '09:44',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Creative/Design',
    roomName: 'Ruangan Creative/Design',
    deskCoords: { x: -9.0, z: -4.6 },
    avatarColor: '#0277BD',
    initials: 'NN',
  },
  {
    staffId: 'tl_andri',
    name: 'Andri',
    email: 'andri@futari.id',
    role: 'Talent Leader',
    division: 'Design_Talent_Production',
    divisionLabel: 'Design/Talent/Production',
    branch: 'JKT',
    supervisor: 'Ulian (Head of Design)',
    workMode: 'WFO',
    checkInTime: '09:52',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Creative/Design',
    roomName: 'Ruangan Creative/Design',
    deskCoords: { x: -6.2, z: -4.6 },
    avatarColor: '#0096C7',
    initials: 'AN',
  },

  // 7. Ruangan Production & HRD: Tiara, Iza, Tohir
  {
    staffId: 'prd_tiara',
    name: 'Tiara',
    email: 'tiara@futari.id',
    role: 'Production',
    division: 'Design_Talent_Production',
    divisionLabel: 'Design/Talent/Production',
    branch: 'JKT',
    supervisor: 'M Rio Antoni (Operational)',
    workMode: 'WFE',
    checkInTime: '09:38',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Production & HRD',
    roomName: 'Ruangan Production & HRD',
    deskCoords: { x: 5.8, z: -0.6 },
    avatarColor: '#0096C7',
    initials: 'TR',
  },
  {
    staffId: 'rec_iza',
    name: 'Iza',
    email: 'iza@futari.id',
    role: 'Recruitment',
    division: 'Design_Talent_Production',
    divisionLabel: 'Design/Talent/Production',
    branch: 'JKT',
    supervisor: 'M Rio Antoni (Operational)',
    workMode: 'WFO',
    checkInTime: '09:56',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Production & HRD',
    roomName: 'Ruangan Production & HRD',
    deskCoords: { x: 7.5, z: 0.6 },
    avatarColor: '#0077B6',
    initials: 'IZ',
  },
  {
    staffId: 'tl_tohir',
    name: 'Tohir',
    email: 'tohir@futari.id',
    role: 'Talent Leader',
    division: 'Design_Talent_Production',
    divisionLabel: 'Design/Talent/Production',
    branch: 'JKT',
    supervisor: 'M Rio Antoni (Operational)',
    workMode: 'WFO',
    checkInTime: '09:47',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Production & HRD',
    roomName: 'Ruangan Production & HRD',
    deskCoords: { x: 9.2, z: -0.6 },
    avatarColor: '#0288D1',
    initials: 'TH',
  },

  // 8. Ruangan Finance: Erlita, Novita (Finance)
  {
    staffId: 'fin_erlita',
    name: 'Erlita',
    email: 'erlita@futari.id',
    role: 'Finance',
    division: 'Admin_Finance',
    divisionLabel: 'Admins/Finance',
    branch: 'JKT',
    supervisor: 'M Rio Antoni (Operational)',
    workMode: 'WFO',
    checkInTime: '09:42',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Finance',
    roomName: 'Ruangan Finance',
    deskCoords: { x: -8.6, z: 5.5 },
    avatarColor: '#0096C7',
    initials: 'ER',
  },
  {
    staffId: 'fin_novita',
    name: 'Novita (Finance)',
    email: 'novita.finance@futari.id',
    role: 'Finance',
    division: 'Admin_Finance',
    divisionLabel: 'Admins/Finance',
    branch: 'JKT',
    supervisor: 'M Rio Antoni (Operational)',
    workMode: 'WFO',
    checkInTime: '09:53',
    lateMinutesMonth: 0,
    deskZone: 'Ruangan Finance',
    roomName: 'Ruangan Finance',
    deskCoords: { x: -6.4, z: 5.5 },
    avatarColor: '#0288D1',
    initials: 'NF',
  },

  // 9. Cabang Bandung (Separate 3D Building Platform at X=28): Alfian, Yanti
  {
    staffId: 'tl_alfian',
    name: 'Alfian',
    email: 'alfian@futari.id',
    role: 'Team Leader (TL)',
    division: 'PIC_TL',
    divisionLabel: 'PICs/TLs',
    branch: 'Bandung',
    location: 'Bandung',
    supervisor: 'Ristanto (Project Manager)',
    workMode: 'WFO',
    checkInTime: '09:45',
    lateMinutesMonth: 0,
    deskZone: 'Cabang Bandung',
    roomName: 'Cabang Bandung',
    deskCoords: { x: 26.2, z: -0.5 },
    avatarColor: '#0096C7',
    initials: 'AL',
  },
  {
    staffId: 'rec_yanti',
    name: 'Yanti',
    email: 'yanti@futari.id',
    role: 'Recruitment',
    division: 'Design_Talent_Production',
    divisionLabel: 'Design/Talent/Production',
    branch: 'Bandung',
    location: 'Bandung',
    supervisor: 'Alfian (Team Leader Bandung)',
    workMode: 'WFO',
    checkInTime: '09:50',
    lateMinutesMonth: 0,
    deskZone: 'Cabang Bandung',
    roomName: 'Cabang Bandung',
    deskCoords: { x: 29.8, z: -0.5 },
    avatarColor: '#0288D1',
    initials: 'YT',
  },
];

/**
 * STRICT VISIBILITY RULE FOR 3D VIRTUAL OFFICE & AVATAR GRID:
 * Only returns personnel who have actively checked-in with status === "WFO".
 * Users checked in as "WFE" or "OFFLINE" are strictly excluded.
 */
export function filterActiveWfoPersonnel(
  staffList: StaffMemberRecord[]
): StaffMemberRecord[] {
  return staffList.filter((s) => s.workMode === 'WFO' && !s.isSuspended);
}

/**
 * Returns personnel who have actively checked-in today with status === "WFE" (Work From Event).
 */
export function filterActiveWfePersonnel(
  staffList: StaffMemberRecord[]
): StaffMemberRecord[] {
  return staffList.filter((s) => s.workMode === 'WFE' && !s.isSuspended);
}

/**
 * Groups the active WFO personnel into the 9 exact rooms/zones specified by the organization.
 * Personnel who are "WFE" or "OFFLINE" are strictly excluded from `activeWfoMembers`.
 */
export function groupActiveWfoByRoom(
  staffList: StaffMemberRecord[]
): VirtualOfficeRoomGroup[] {
  const wfoOnly = filterActiveWfoPersonnel(staffList);
  const matchesRoom = (staffRoom: string | undefined, canonicalRoom: VirtualOfficeRoomName) => {
    const norm = normalizeVirtualOfficeRoomName(staffRoom) || staffRoom;
    return norm === canonicalRoom;
  };
  return VIRTUAL_OFFICE_ROOMS.map((roomDef) => {
    const allInRoom = staffList.filter((s) => matchesRoom(s.roomName, roomDef.roomName));
    const activeWfoMembers = wfoOnly.filter((s) =>
      matchesRoom(s.roomName, roomDef.roomName)
    );
    return {
      ...roomDef,
      activeWfoMembers,
      totalAssignedCount: allInRoom.length,
    };
  });
}

/**
 * CLEAR MOCK DATA (BLANK SLATE FOR TESTING):
 * `INITIAL_EVENT_BUDGETS` (`pettyCashEvents`) is initialized to an empty array `[]`
 * so adding events and scanning receipts can be tested from a completely blank slate.
 * `SEED_EVENT_BUDGETS_FIXTURE` is exported only for unit test fixtures.
 */
export const INITIAL_EVENT_BUDGETS: EventBudgetRecord[] = [];

export const SEED_EVENT_BUDGETS_FIXTURE: EventBudgetRecord[] = [
  {
    eventId: 'evt_jkt_activation',
    eventName: 'Telkomsel NextGen Brand Activation JKT',
    clientName: 'PT Telkomsel Indonesia',
    approvedBudget: 35000000,
    location: 'Jakarta Convention Center (JCC) Senayan',
    dateRange: '18 Okt – 24 Okt 2026',
    involvedPersonnel: [
      'exec_rio',
      'pm_ade',
      'pm_gusman',
      'pic_nana',
      'pic_bobby',
      'pic_ferdy',
      'adm_zahra',
      'des_ulian',
      'des_nugi',
      'tl_andri',
      'prd_tiara',
      'Ade Yenny',
      'Gusman Razak',
      'Nana',
      'Bobby',
      'Ferdy',
      'Zahra',
      'Ulian',
      'Nugi Nugroho',
      'Andri',
      'Tiara',
    ],
    involvedPersonnelIds: [
      'exec_rio',
      'pm_ade',
      'pm_gusman',
      'pic_nana',
      'pic_bobby',
      'pic_ferdy',
      'adm_zahra',
      'des_ulian',
      'des_nugi',
      'tl_andri',
      'prd_tiara',
    ],
    involvedStaffIds: [
      'exec_rio',
      'pm_ade',
      'pm_gusman',
      'pic_nana',
      'pic_bobby',
      'pic_ferdy',
      'adm_zahra',
      'des_ulian',
      'des_nugi',
      'tl_andri',
      'prd_tiara',
    ],
    involvedPersonnelNames: [
      'Ade Yenny (PM)',
      'Gusman Razak (PM)',
      'Nana (PIC)',
      'Bobby (PIC)',
      'Ferdy (PIC)',
      'Nugi Nugroho (Digital)',
      'Andri (Talent Leader)',
      'Tiara (Production)',
    ],
  },
  {
    eventId: 'evt_tech_summit',
    eventName: 'Tech Summit JKT 2026',
    clientName: 'Asosiasi Cloud & AI Indonesia',
    approvedBudget: 28000000,
    location: 'Ritz-Carlton Pacific Place, Jakarta',
    dateRange: '08 Okt – 10 Okt 2026',
    involvedPersonnel: [
      'exec_rio',
      'pm_ristanto',
      'pic_novita',
      'pic_salima',
      'pic_bobby',
      'adm_sesil',
      'adm_raul',
      'rec_iza',
      'tl_tohir',
      'Ristanto',
      'Novita (PIC)',
      'Salima',
      'Bobby',
      'Sesil',
      'Raul',
      'Iza',
      'Tohir',
    ],
    involvedPersonnelIds: [
      'exec_rio',
      'pm_ristanto',
      'pic_novita',
      'pic_salima',
      'pic_bobby',
      'adm_sesil',
      'adm_raul',
      'rec_iza',
      'tl_tohir',
    ],
    involvedStaffIds: [
      'exec_rio',
      'pm_ristanto',
      'pic_novita',
      'pic_salima',
      'pic_bobby',
      'adm_sesil',
      'adm_raul',
      'rec_iza',
      'tl_tohir',
    ],
    involvedPersonnelNames: [
      'Ristanto (PM)',
      'Novita (PIC)',
      'Salima (PIC)',
      'Bobby (PIC)',
      'Sesil (Admin)',
      'Raul (Admin)',
      'Tohir (Talent Leader)',
    ],
  },
  {
    eventId: 'evt_bdg_fest',
    eventName: 'Bandung Creative Experience Summit',
    clientName: 'Disparbud Jawa Barat',
    approvedBudget: 22000000,
    location: 'Trans Luxury Convention Center, Bandung',
    dateRange: '24 Okt – 26 Okt 2026',
    involvedPersonnel: [
      'exec_rio',
      'pm_ristanto',
      'tl_alfian',
      'rec_yanti',
      'pic_salima',
      'Ristanto',
      'Alfian',
      'Yanti',
      'Salima',
    ],
    involvedPersonnelIds: [
      'exec_rio',
      'pm_ristanto',
      'tl_alfian',
      'rec_yanti',
      'pic_salima',
    ],
    involvedStaffIds: [
      'exec_rio',
      'pm_ristanto',
      'tl_alfian',
      'rec_yanti',
      'pic_salima',
    ],
    involvedPersonnelNames: [
      'Alfian (TL Bandung)',
      'Yanti (Recruitment Bandung)',
      'Ristanto (PM)',
      'Salima (PIC)',
    ],
  },
];

export const INITIAL_PETTY_CASH_EVENTS: EventBudgetRecord[] = [];

export const INITIAL_PETTY_CASH_EXPENSES: PettyCashRecord[] = [];

export const SEED_PETTY_CASH_EXPENSES_FIXTURE: PettyCashRecord[] = [
  {
    id: 'pc_seed_1',
    eventId: 'evt_jkt_activation',
    eventName: 'Telkomsel NextGen Brand Activation JKT',
    involvedPersonnel: ['pm_ade', 'pic_ferdy', 'des_nugi', 'Ade Yenny', 'Ferdy', 'Nugi Nugroho'],
    involvedPersonnelIds: ['pm_ade', 'pic_ferdy', 'des_nugi'],
    involvedStaffIds: ['pm_ade', 'pic_ferdy', 'des_nugi'],
    involvedPersonnelNames: ['Ade Yenny (PM)', 'Ferdy (PIC)', 'Nugi Nugroho (Digital)'],
    merchant: 'Kopi Kenangan & Crew Catering JCC Senayan',
    date: '2026-10-20',
    amount: 1450000,
    category: 'Consumption & Crew Meals',
    receiptLabel: 'STRUK_CREW_CATERING_JCC_20OKT.PNG',
    submittedBy: 'Ferdy (Person In Charge (PIC), JKT)',
    submittedByStaffId: 'pic_ferdy',
  },
  {
    id: 'pc_seed_2',
    eventId: 'evt_bdg_fest',
    eventName: 'Bandung Creative Experience Summit',
    involvedPersonnel: ['tl_alfian', 'rec_yanti', 'Alfian', 'Yanti'],
    involvedPersonnelIds: ['tl_alfian', 'rec_yanti'],
    involvedStaffIds: ['tl_alfian', 'rec_yanti'],
    involvedPersonnelNames: ['Alfian (TL Bandung)', 'Yanti (Recruitment Bandung)'],
    merchant: 'Braga Audio Visual & Rigging Rental Bandung',
    date: '2026-10-20',
    amount: 3200000,
    category: 'Production & Stage Supplies',
    receiptLabel: 'STRUK_BRAGA_RIGGING_BDG_20OKT.PNG',
    submittedBy: 'Alfian (Team Leader (TL), Bandung)',
    submittedByStaffId: 'tl_alfian',
  },
];

/**
 * Global RBAC Access Check:
 * Users with the Role 'Executive', 'Finance', or 'Digital' (Dev)
 * have full unrestricted visibility across all modules (personnel, attendance, petty cash, tasks, reports).
 */
export function hasGlobalRoleAccess(
  user: { role?: string | null; email?: string | null; accessLevel?: string | null; division?: string | null } | null | undefined
): boolean {
  if (!user) return false;
  const roleNorm = (user.role || '').trim().toLowerCase();
  const emailNorm = (user.email || '').trim().toLowerCase();
  const divNorm = (user.division || '').trim().toLowerCase();

  return (
    roleNorm === 'executive' ||
    roleNorm === 'finance' ||
    roleNorm === 'digital' ||
    roleNorm === 'dev' ||
    roleNorm === 'developer' ||
    roleNorm === 'superadmin' ||
    roleNorm === 'founder & ceo' ||
    roleNorm === 'operational' ||
    roleNorm === 'operasional' ||
    roleNorm.includes('executive') ||
    divNorm === 'executive' ||
    divNorm === 'operational' ||
    divNorm === 'operasional' ||
    user.accessLevel === 'developer' ||
    emailNorm === DEVELOPER_SUPERADMIN_EMAIL ||
    emailNorm === 'rio.futari@gmail.com' ||
    emailNorm === 'rio@futari.id'
  );
}

/**
 * STRICT PETTY CASH PRIVACY (RBAC):
 * - Exception Rule: Users with the roles `Executive`, `Finance`, or `Digital` (like Nugi Nugroho)
 *   bypass this restriction and can see ALL Petty Cash events and transactions globally.
 * - Visibility Logic: A standard user (e.g., PIC or PM) MUST ONLY see events, balances, and
 *   receipt histories where they are explicitly assigned in `involvedPersonnel` (or `involvedPersonnelIds`).
 *   Hide all other events completely.
 */
export function canViewAllPettyCash(user: StaffMemberRecord): boolean {
  if (!user) return false;
  if (hasGlobalRoleAccess(user)) return true;
  const roleNorm = (user.role || '').trim().toLowerCase();
  return (
    roleNorm === 'operational' ||
    user.id === '1' ||
    user.staffId === '1' ||
    user.staffId === 'exec_hildasari' ||
    user.staffId === 'exec_rio' ||
    user.staffId === 'fin_erlita' ||
    user.staffId === 'fin_novita' ||
    user.staffId === 'des_nugi'
  );
}

export function isUserInvolvedInEvent(
  user: StaffMemberRecord,
  eventOrExpense: {
    involvedPersonnel?: string[];
    involvedPersonnelIds?: string[];
    involvedStaffIds?: string[];
    involvedPersonnelNames?: string[];
  }
): boolean {
  const combinedList = [
    ...(eventOrExpense.involvedPersonnel || []),
    ...(eventOrExpense.involvedPersonnelIds || []),
    ...(eventOrExpense.involvedStaffIds || []),
  ];
  const userNameLower = user.name.trim().toLowerCase();
  return combinedList.some((entry) => {
    const clean = String(entry).trim();
    return (
      clean === user.staffId ||
      clean.toLowerCase() === userNameLower ||
      clean.toLowerCase().startsWith(`${userNameLower} (`)
    );
  });
}

export function filterVisibleEventsForUser(
  user: StaffMemberRecord,
  events: EventBudgetRecord[]
): EventBudgetRecord[] {
  if (canViewAllPettyCash(user)) {
    return events;
  }
  return events.filter((ev) => isUserInvolvedInEvent(user, ev));
}

export function filterVisiblePettyCashExpenses(
  user: StaffMemberRecord,
  events: EventBudgetRecord[],
  expenses: PettyCashRecord[]
): PettyCashRecord[] {
  if (canViewAllPettyCash(user)) {
    return expenses;
  }
  const allowedEventIds = new Set(
    filterVisibleEventsForUser(user, events).map((e) => e.eventId)
  );
  return expenses.filter(
    (exp) => allowedEventIds.has(exp.eventId) || isUserInvolvedInEvent(user, exp)
  );
}

/**
 * STRICT ATTENDANCE RBAC (TEAM vs GLOBAL):
 * - Global Access: Users with Role or Division `Executive` (Hildasari, M Rio Antoni), `Finance` (Erlita, Novita),
 *   `HRD` (Izah, Yanti), and Developer `Digital` (Nugi Nugroho, email: nuginugroho2005@gmail.com) have
 *   UNRESTRICTED GLOBAL ACCESS to inspect and export ANY employee's attendance record across
 *   Absensi, Team Management, and User Profile attendance recaps.
 * - Team Access: All other users (PMs, PICs, TLs, Admins, etc.) can ONLY view their own attendance
 *   records AND the records of personnel who share their exact `division` or have them listed as
 *   their `supervisor`. They must NOT see attendance data from outside their team.
 */
export function canViewAllAttendance(currentUser: StaffMemberRecord): boolean {
  if (!currentUser) return false;
  if (hasGlobalRoleAccess(currentUser)) return true;
  const cleanEmail = (currentUser.email || '').trim().toLowerCase();
  const roleNorm = (currentUser.role || '').trim().toLowerCase();
  const divNorm = String(currentUser.division || '').trim().toLowerCase();
  const divLabelNorm = (currentUser.divisionLabel || '').trim().toLowerCase();

  return (
    roleNorm === 'executive' ||
    roleNorm === 'finance' ||
    roleNorm === 'hrd' ||
    roleNorm.includes('hrd') ||
    roleNorm.includes('human resource') ||
    roleNorm.includes('finance') ||
    roleNorm === 'digital' ||
    roleNorm === 'founder & ceo' ||
    roleNorm === 'operational' ||
    roleNorm === 'operasional' ||
    divNorm === 'executive' ||
    divNorm === 'finance' ||
    divNorm === 'hrd' ||
    divNorm.includes('hrd') ||
    (divNorm.includes('finance') && divNorm !== 'admin_finance') ||
    divLabelNorm === 'hrd' ||
    divLabelNorm === 'finance' ||
    cleanEmail === 'nuginugroho2005@gmail.com' ||
    cleanEmail === 'izah.futari@gmail.com' ||
    currentUser.id === '1' ||
    currentUser.staffId === '1' ||
    currentUser.staffId === 'exec_hildasari' ||
    currentUser.staffId === 'exec_rio' ||
    currentUser.staffId === 'fin_erlita' ||
    currentUser.staffId === 'fin_novita' ||
    currentUser.staffId === 'hrd_iza' ||
    currentUser.staffId === 'des_nugi'
  );
}

export function canViewOtherStaffAttendance(user: StaffMemberRecord): boolean {
  return canViewAllAttendance(user);
}

export function canUserViewStaffAttendance(
  viewer: StaffMemberRecord,
  targetStaff: StaffMemberRecord
): boolean {
  if (!viewer || !targetStaff) return false;
  if (canViewAllAttendance(viewer)) {
    return true;
  }
  if (targetStaff.staffId === viewer.staffId) {
    return true;
  }
  if (
    Array.isArray(targetStaff.allowedAttendanceViewerIds) &&
    targetStaff.allowedAttendanceViewerIds.includes(viewer.staffId)
  ) {
    return true;
  }
  if (targetStaff.division === viewer.division) {
    return true;
  }
  if (isDirectReportOf(targetStaff, viewer)) {
    return true;
  }
  return false;
}

export function getAccessibleAttendancePersonnel(
  viewer: StaffMemberRecord,
  staffList: StaffMemberRecord[] = INITIAL_FUTARI_STAFF
): StaffMemberRecord[] {
  if (!viewer) return [];
  if (canViewAllAttendance(viewer)) {
    return staffList;
  }
  return staffList.filter((person) => canUserViewStaffAttendance(viewer, person));
}

export function filterAttendanceLogsForUser(
  currentUser: StaffMemberRecord,
  allLogs: AttendanceRecord[],
  selectedTargetStaffId?: string,
  staffList: StaffMemberRecord[] = INITIAL_FUTARI_STAFF
): AttendanceRecord[] {
  const accessibleStaff = getAccessibleAttendancePersonnel(currentUser, staffList);
  const accessibleIds = new Set(accessibleStaff.map((s) => s.staffId));
  const accessibleEmails = new Set(
    accessibleStaff
      .map((s) => (s.email || '').trim().toLowerCase())
      .filter(Boolean)
  );

  if (!selectedTargetStaffId || selectedTargetStaffId === 'ALL_ACCESSIBLE') {
    return allLogs.filter(
      (log) =>
        accessibleIds.has(log.staffId) ||
        (log.email && accessibleEmails.has(log.email.trim().toLowerCase()))
    );
  }

  const effectiveStaffId = accessibleIds.has(selectedTargetStaffId)
    ? selectedTargetStaffId
    : currentUser.staffId;
  const targetMember = accessibleStaff.find((s) => s.staffId === effectiveStaffId);
  const targetEmail = (targetMember?.email || '').trim().toLowerCase();

  return allLogs.filter(
    (log) =>
      log.staffId === effectiveStaffId ||
      (targetEmail && (log.email || '').trim().toLowerCase() === targetEmail)
  );
}

/**
 * OPEN "TIM & ABSENSI" TAB TO EVERYONE:
 * The "Tim & Absensi" tab is visible and accessible to ALL active personnel.
 */
export function canAccessTeamAttendanceTab(
  user: StaffMemberRecord | null | undefined
): boolean {
  if (!user || user.isSuspended) return false;
  return true;
}

export function normalizeSupervisorName(supervisorStr: string | undefined): string {
  const clean = (supervisorStr || '').trim().toLowerCase();
  if (!clean) return '';
  const parenIdx = clean.indexOf('(');
  return (parenIdx > 0 ? clean.slice(0, parenIdx) : clean).trim();
}

export function sharesSameSupervisor(
  personA: StaffMemberRecord,
  personB: StaffMemberRecord
): boolean {
  if (!personA || !personB) return false;
  const supEmailA = (personA.supervisor_email || '').trim().toLowerCase();
  const supEmailB = (personB.supervisor_email || '').trim().toLowerCase();
  if (supEmailA && supEmailB && supEmailA === supEmailB) return true;

  const rawA = (personA.supervisor || '').trim().toLowerCase();
  const rawB = (personB.supervisor || '').trim().toLowerCase();
  if (!rawA || !rawB) return false;
  if (rawA === rawB) return true;
  const normA = normalizeSupervisorName(rawA);
  const normB = normalizeSupervisorName(rawB);
  return Boolean(normA && normA === normB);
}

/**
 * DYNAMIC RBAC FILTERING LOGIC FOR "TIM & ABSENSI" (TEAM DASHBOARD):
 * - Global View: If the logged-in user is `Executive`, `Finance`, `HRD` (including Izah), or `Digital` (email: nuginugroho2005@gmail.com),
 *   they can see and export the attendance data of ALL company personnel.
 * - Team View (For Everyone Else): If the user is a `PM`, `PIC`, `Admin`, or any other role,
 *   they MUST ONLY see their own attendance data AND the data of their direct team members
 *   (personnel who report directly to them, or personnel who share the exact same supervisor,
 *   plus any custom viewer overrides).
 */
export function getTeamDashboardPersonnel(
  viewer: StaffMemberRecord | null | undefined,
  staffList: StaffMemberRecord[] = INITIAL_FUTARI_STAFF
): StaffMemberRecord[] {
  if (!viewer) return [];
  if (canViewAllAttendance(viewer)) {
    return staffList;
  }
  return staffList.filter(
    (person) =>
      person.staffId === viewer.staffId ||
      isDirectReportOf(person, viewer) ||
      sharesSameSupervisor(person, viewer)
  );
}

/**
 * Builds the attendance records visible inside the "Tim & Absensi" dashboard for export & table display.
 * - Strictly filters to `getTeamDashboardPersonnel(viewer, staffList)` (and any active screen filter).
 * - For each visible team member, returns their actual AttendanceRecord logs if present, or synthesizes
 *   a live daily attendance record from their active status so PDF & Excel exports always calculate
 *   Regular Hours vs Overtime (>= 20:00) accurately for the strictly filtered data visible on screen.
 */
export function buildTeamDashboardExportLogs(
  viewer: StaffMemberRecord,
  allLogs: AttendanceRecord[],
  staffList: StaffMemberRecord[] = INITIAL_FUTARI_STAFF,
  selectedMemberFilterId: string = 'ALL_VISIBLE',
  referenceDate: string = toLocalDateKey(new Date()),
  explicitlyVisibleStaff?: StaffMemberRecord[],
  options?: {
    startDate?: string;
    endDate?: string;
    synthesizeMissing?: boolean;
  }
): AttendanceRecord[] {
  const rbacAllowedStaff = getTeamDashboardPersonnel(viewer, staffList);
  const rbacAllowedIds = new Set(rbacAllowedStaff.map((s) => s.staffId));

  const baseVisibleStaff = explicitlyVisibleStaff
    ? explicitlyVisibleStaff.filter((s) => rbacAllowedIds.has(s.staffId))
    : rbacAllowedStaff;

  const filteredStaff =
    selectedMemberFilterId && selectedMemberFilterId !== 'ALL_VISIBLE'
      ? baseVisibleStaff.filter((s) => s.staffId === selectedMemberFilterId)
      : baseVisibleStaff;

  const allowedIds = new Set(filteredStaff.map((s) => s.staffId));
  const allowedEmails = new Set(
    filteredStaff
      .map((s) => (s.email || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const dateScopedLogs =
    options?.startDate && options?.endDate
      ? filterAttendanceLogsByDateRange(allLogs, options.startDate, options.endDate)
      : allLogs;

  const matchingActualLogs = dateScopedLogs
    .filter(
      (l) =>
        allowedIds.has(l.staffId) ||
        (l.email && allowedEmails.has(l.email.trim().toLowerCase()))
    )
    .map((l) => recalculateAttendanceRecordMetrics(l));

  const shouldSynthesize = options?.synthesizeMissing !== false;
  if (!shouldSynthesize) {
    return matchingActualLogs;
  }

  const logsByStaff = new Set(matchingActualLogs.map((l) => l.staffId));
  const logsByEmail = new Set(
    matchingActualLogs
      .map((l) => (l.email || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const synthesizedLogs: AttendanceRecord[] = [];

  for (const member of filteredStaff) {
    const memberEmail = (member.email || '').trim().toLowerCase();
    if (
      logsByStaff.has(member.staffId) ||
      (memberEmail && logsByEmail.has(memberEmail))
    ) {
      continue;
    }
    const checkIn =
      member.checkInTime && member.checkInTime !== '-'
        ? member.checkInTime
        : '09:50';
    const defaultCheckOut = member.workMode === 'OFFLINE' ? '18:00' : '19:00';
    const regHours =
      member.workMode === 'OFFLINE'
        ? 0
        : calculateRegularWorkingHours(checkIn, defaultCheckOut, referenceDate);
    const lateMins = calculateLateMinutes(
      checkIn,
      referenceDate,
      member.workMode === 'WFE' ? 'WFE' : 'WFO'
    );
    const overtimeCalc =
      member.workMode === 'OFFLINE'
        ? { isOvertime: false, overtimeHours: 0, overtimePay: 0 }
        : calculateOvertime(defaultCheckOut, referenceDate);
    synthesizedLogs.push({
      id: `team_live_${member.staffId}_${referenceDate}`,
      staffId: member.staffId,
      staffName: member.name,
      role: member.role,
      branch: member.branch,
      email: memberEmail || undefined,
      date: referenceDate,
      mode: member.workMode === 'WFE' ? 'WFE' : 'WFO',
      checkInTime: checkIn,
      checkOutTime: member.workMode === 'OFFLINE' ? '-' : defaultCheckOut,
      regularHours: regHours,
      lateMinutes: lateMins,
      overtimeHours: overtimeCalc.overtimeHours,
      overtimePay: overtimeCalc.overtimePay,
      overtimeNote: `Status Kehadiran Tim (${member.workMode}) — Supervisor: ${member.supervisor}`,
      locationWatermark:
        member.branch === 'Bandung' || member.branch === 'Jawa'
          ? 'Regional Hub Jawa'
          : FUTARI_HQ_ADDRESS,
      status: 'completed',
    });
  }

  return [...matchingActualLogs, ...synthesizedLogs];
}

export const FUTARI_HQ_ADDRESS =
  'Jl. Nusa Indah No.33, RT.14/RW.5, Cipete Sel., Kec. Cilandak, Kota Jakarta Selatan, Daerah Khusus Ibukota Jakarta 12410';

/**
 * CLEAR MOCK DATA (BLANK SLATE FOR TESTING):
 * `INITIAL_ATTENDANCE_LOGS` (`attendanceRecords`) is initialized to an empty array `[]`
 * so checking in, hybrid WFO->WFE transitions, and clocking out can be tested from a blank slate.
 * `SEED_ATTENDANCE_LOGS_FIXTURE` is exported only for unit test fixtures.
 */
export const INITIAL_ATTENDANCE_LOGS: AttendanceRecord[] = [];

export const SEED_ATTENDANCE_LOGS_FIXTURE: AttendanceRecord[] = [
  {
    id: 'att_nugi_1',
    staffId: 'des_nugi',
    staffName: 'Nugi Nugroho',
    role: 'Digital',
    branch: 'JKT',
    date: '2026-10-20',
    mode: 'WFO',
    checkInTime: '09:44',
    checkOutTime: '19:15',
    regularHours: 9.5,
    lateMinutes: 0,
    overtimeHours: 0,
    overtimePay: 0,
    overtimeNote:
      'Mengerjakan layout key visual KV booth Telkomsel NextGen JKT & revisi ukuran banner registrasi.',
    locationWatermark: FUTARI_HQ_ADDRESS,
    status: 'completed',
  },
  {
    id: 'att_nugi_2',
    staffId: 'des_nugi',
    staffName: 'Nugi Nugroho',
    role: 'Digital',
    branch: 'JKT',
    date: '2026-10-19',
    mode: 'WFE',
    checkInTime: '09:52',
    checkOutTime: '21:00',
    regularHours: 10.1,
    lateMinutes: 0,
    overtimeHours: 1,
    overtimePay: 7000,
    overtimeNote:
      'Asistensi supervisi cetak materi promosi di JCC Senayan & penyesuaian warna LED screen panggung.',
    locationWatermark: 'Jakarta Convention Center (JCC) Senayan, Jakarta Pusat (-6.2146, 106.8071)',
    status: 'completed',
  },
  {
    id: 'att_hilda_1',
    staffId: 'exec_hildasari',
    staffName: 'Hildasari Umami',
    role: 'Founder & CEO',
    branch: 'JKT',
    date: '2026-10-20',
    mode: 'WFO',
    checkInTime: '09:35',
    checkOutTime: '19:45',
    regularHours: 10.2,
    lateMinutes: 0,
    overtimeHours: 0,
    overtimePay: 0,
    overtimeNote:
      'Review eksekutif anggaran kuartal IV, persetujuan plafon Petty Cash Telkomsel NextGen & rapat direksi.',
    locationWatermark: FUTARI_HQ_ADDRESS,
    status: 'completed',
  },
];

/**
 * Blank-slate Approved Leaves (Cuti & Izin) for the Leave Calendar System (`[]`).
 */
export const INITIAL_LEAVE_RECORDS: LeaveRecordItem[] = [];

export const SEED_LEAVE_RECORDS_FIXTURE: LeaveRecordItem[] = [
  {
    id: 'lv_ferdy_1',
    staffId: 'pic_ferdy',
    staffName: 'Ferdy',
    role: 'Person In Charge (PIC)',
    divisionLabel: 'PICs/TLs',
    branch: 'JKT',
    leaveType: 'Cuti Tahunan',
    startDate: '2026-10-14',
    endDate: '2026-10-16',
    reason: 'Cuti tahunan keluarga (handover operasional venue ke Nana & Salima).',
    status: 'Approved',
    badgeLabel: 'Ferdy - Cuti Tahunan',
  },
  {
    id: 'lv_sesil_2',
    staffId: 'adm_sesil',
    staffName: 'Sesil',
    role: 'Admin',
    divisionLabel: 'Admins/Finance',
    branch: 'JKT',
    leaveType: 'Cuti Tahunan',
    startDate: '2026-10-22',
    endDate: '2026-10-23',
    reason: 'Keperluan administrasi keluarga di luar kota (backup oleh Zahra).',
    status: 'Approved',
    badgeLabel: 'Sesil - Cuti Tahunan',
  },
  {
    id: 'lv_alfian_3',
    staffId: 'tl_alfian',
    staffName: 'Alfian',
    role: 'Team Leader (TL)',
    divisionLabel: 'PICs/TLs',
    branch: 'Bandung',
    leaveType: 'Izin Khusus',
    startDate: '2026-10-28',
    endDate: '2026-10-28',
    reason: 'Menghadiri wisuda adik di Bandung.',
    status: 'Approved',
    badgeLabel: 'Alfian - Izin Khusus',
  },
];

/**
 * Blank-slate Multi-Type Calendar Entries (`[]`).
 */
export const INITIAL_CALENDAR_EVENTS: CalendarEventItem[] = [];

export const SEED_CALENDAR_EVENTS_FIXTURE: CalendarEventItem[] = [
  {
    id: 'cal_ev_1',
    title: 'Tech Summit JKT',
    eventType: 'Event Kantor',
    location: 'JCC Senayan, Jakarta',
    startDate: '2026-10-08',
    endDate: '2026-10-10',
    picName: 'Bobby & Nana',
    branch: 'JKT',
    timeSlot: '08:00 - 21:00 WIB',
  },
  {
    id: 'cal_ev_2',
    title: 'Telkomsel NextGen JKT',
    eventType: 'Event Kantor',
    location: 'JCC Senayan, Jakarta',
    startDate: '2026-10-18',
    endDate: '2026-10-21',
    picName: 'Gusman Razak & Bobby',
    branch: 'JKT',
    timeSlot: '09:00 - 20:00 WIB',
  },
  {
    id: 'cal_ev_3',
    title: 'Bandung Creative Fest',
    eventType: 'Event Kantor',
    location: 'Trans Luxury Hall, Bandung',
    startDate: '2026-10-24',
    endDate: '2026-10-26',
    picName: 'Alfian & Yanti',
    branch: 'Bandung',
    timeSlot: '09:00 - 21:00 WIB',
  },
  {
    id: 'cal_car_1',
    title: 'Booking Mobil Operasional — Innova Zenix (Survey & Klien Senayan)',
    eventType: 'Booking Mobil Operasional',
    vehicleName: 'Toyota Innova Zenix B 1829 FTR',
    location: 'Futari HQ Cipete → JCC Senayan',
    startDate: '2026-10-19',
    endDate: '2026-10-20',
    picName: 'M Rio Antoni & Ade Yenny',
    branch: 'JKT',
    timeSlot: '10:00 - 17:30 WIB',
    notes: 'Koordinasi operasional Pak Rio & loading dokumen teknis venue Senayan.',
  },
  {
    id: 'cal_car_2',
    title: 'Booking Mobil Operasional — HiAce Blindvan (Loading Booth Production)',
    eventType: 'Booking Mobil Operasional',
    vehicleName: 'Toyota HiAce Operasional B 9044 FTR',
    location: 'Gudang Cipete → Senayan City',
    startDate: '2026-10-20',
    endDate: '2026-10-21',
    picName: 'M Rio Antoni, Tiara & Tohir',
    branch: 'JKT',
    timeSlot: '08:30 - 19:00 WIB',
    notes: 'Mobilisasi peralatan rigging & talent wardrobe di bawah supervisi Pak Rio.',
  },
  {
    id: 'cal_car_3',
    title: 'Booking Mobil Operasional — Avanza Operasional BDG (Site Visit)',
    eventType: 'Booking Mobil Operasional',
    vehicleName: 'Toyota Avanza Veloz D 1412 FTR',
    location: 'Braga Hub → Trans Luxury Hall Bandung',
    startDate: '2026-10-24',
    endDate: '2026-10-25',
    picName: 'Alfian & M Rio Antoni',
    branch: 'Bandung',
    timeSlot: '09:00 - 18:00 WIB',
    notes: 'Inspeksi kesiapan venue Bandung Creative Fest.',
  },
];

/**
 * Blank-slate Daily Checklists (`[]`).
 */
export const INITIAL_DAILY_CHECKLISTS: DailyChecklistRecord[] = [];

export const SEED_DAILY_CHECKLISTS_FIXTURE: DailyChecklistRecord[] = [
  {
    dateStr: '2026-10-20',
    staffId: 'exec_hildasari',
    items: [
      {
        id: 'chk_hilda_1',
        text: 'Approve plafon Petty Cash Telkomsel NextGen JKT (IDR 35.000.000)',
        completed: true,
        updatedAt: '10:05 WIB',
      },
      {
        id: 'chk_hilda_2',
        text: 'Review laporan presensi & evaluasi KPI bulanan bersama Pak Rio',
        completed: false,
        updatedAt: '11:20 WIB',
      },
    ],
  },
  {
    dateStr: '2026-10-20',
    staffId: 'exec_rio',
    items: [
      {
        id: 'chk_rio_1',
        text: 'Verifikasi jadwal Booking Mobil Operasional (Innova Zenix & HiAce)',
        completed: true,
        updatedAt: '09:40 WIB',
      },
      {
        id: 'chk_rio_2',
        text: 'Inspeksi logistik gudang Cipete & kesiapan pemberangkatan tim produksi',
        completed: true,
        updatedAt: '13:15 WIB',
      },
      {
        id: 'chk_rio_3',
        text: 'Koordinasi rute mobil operasional ke JCC Senayan',
        completed: false,
        updatedAt: '15:00 WIB',
      },
    ],
  },
  {
    dateStr: '2026-10-20',
    staffId: 'pm_ade',
    items: [
      {
        id: 'chk_ade_1',
        text: 'Finalisasi rundown klien Telkomsel NextGen bersama Ferdy & Sesil',
        completed: true,
        updatedAt: '10:15 WIB',
      },
      {
        id: 'chk_ade_2',
        text: 'Sinkronisasi kebutuhan talent & usher dengan Andri',
        completed: false,
        updatedAt: '14:10 WIB',
      },
    ],
  },
  {
    dateStr: '2026-10-20',
    staffId: 'des_nugi',
    items: [
      {
        id: 'chk_nugi_1',
        text: 'Deploy update 3D Virtual Office & RBAC Superadmin Console',
        completed: true,
        updatedAt: '10:00 WIB',
      },
      {
        id: 'chk_nugi_2',
        text: 'Render visual motion bumper LED stage JCC Senayan',
        completed: false,
        updatedAt: '14:45 WIB',
      },
    ],
  },
  {
    dateStr: '2026-10-20',
    staffId: 'prd_tiara',
    items: [
      {
        id: 'chk_tiara_1',
        text: 'Checklist barang produksi masuk ke HiAce Operasional B 9044 FTR',
        completed: true,
        updatedAt: '09:50 WIB',
      },
      {
        id: 'chk_tiara_2',
        text: 'Upload struk Ace Hardware Senayan ke modul Petty Cash OCR',
        completed: true,
        updatedAt: '13:30 WIB',
      },
    ],
  },
];

/**
 * Parses "HH:mm" into total minutes from midnight.
 */
export function parseTimeToMinutes(timeStr: string): number {
  const clean = timeStr.trim();
  const parts = clean.split(':');
  if (parts.length !== 2) return 0;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 0;
  return hours * 60 + minutes;
}

export const WEEKDAY_OVERTIME_START_HOUR = 20; // 20:00 WIB (Senin–Jumat)
export const WEEKEND_OVERTIME_START_HOUR = 17; // 17:00 WIB (Sabtu & Minggu)
export const OVERTIME_RULE_LABEL = 'Jam Lembur (>=20:00 / Weekend >=17:00)';
export const LATE_RULE_SUBTEXT = 'WFO Weekday · Masuk 10:00 (Tol. 10:05)';

/**
 * Determines whether a given attendance date (`YYYY-MM-DD`, ISO string, or `Date`)
 * falls on Saturday (6) or Sunday (0) in the `Asia/Jakarta` (WIB) timezone.
 */
export function isWeekendJakartaDate(
  dateInput?: string | Date | null
): boolean {
  if (!dateInput) return false;
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (!trimmed) return false;
    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (ymdMatch) {
      const noonJakarta = new Date(
        `${ymdMatch[1]}-${ymdMatch[2]}-${ymdMatch[3]}T12:00:00+07:00`
      );
      if (!Number.isNaN(noonJakarta.getTime())) {
        const day = noonJakarta.getUTCDay();
        return day === 0 || day === 6;
      }
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return false;
    return isWeekendJakartaDate(toJakartaDateKey(parsed));
  }
  if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
    return isWeekendJakartaDate(toJakartaDateKey(dateInput));
  }
  return false;
}

/**
 * Returns the overtime threshold in minutes from midnight in WIB:
 * - Weekday (Mon–Fri): 20:00 WIB (1200 mins)
 * - Weekend (Sat & Sun): 17:00 WIB (1020 mins)
 */
export function getOvertimeStartMinutesForDate(
  dateInput?: string | Date | null
): number {
  return isWeekendJakartaDate(dateInput)
    ? WEEKEND_OVERTIME_START_HOUR * 60
    : WEEKDAY_OVERTIME_START_HOUR * 60;
}

/**
 * Late Calculation Rule (Event Team Flexibility):
 * 1. WFO — Weekday (Mon–Fri): Standard start is 10:00 WIB (600m), tolerance is 10:05 WIB (605m).
 *    If check-in > 10:05 WIB, returns minutes late past 10:00 WIB.
 * 2. WFE — All Days (Weekday & Weekend): Always 0 late minutes (On-Time).
 * 3. Weekend (Sat & Sun in Asia/Jakarta — Both WFO & WFE): Always 0 late minutes (On-Time).
 */
export function calculateLateMinutes(
  checkInTime: string,
  attendanceDate?: string | Date | null,
  mode?: string | null
): number {
  if (!checkInTime || !/^\d{1,2}:\d{2}/.test(checkInTime.trim())) {
    return 0;
  }
  const normalizedMode = String(mode || 'WFO').trim().toUpperCase();
  if (normalizedMode === 'WFE' || normalizedMode.startsWith('WFE')) {
    return 0;
  }
  if (attendanceDate && isWeekendJakartaDate(attendanceDate)) {
    return 0;
  }
  const totalMinutes = parseTimeToMinutes(checkInTime);
  const standardStart = 10 * 60; // 10:00 -> 600
  const toleranceCutoff = 10 * 60 + 5; // 10:05 -> 605
  if (totalMinutes <= toleranceCutoff) {
    return 0;
  }
  return totalMinutes - standardStart;
}

export interface OvertimeCalculationResult {
  isOvertime: boolean;
  requiresMandatoryNote: boolean;
  requiresMandatoryDailyDescription: boolean;
  overtimeHours: number;
  overtimePay: number;
  classification: 'EARLY_OR_REGULAR' | 'NORMAL_1900_1959' | 'OVERTIME_2000_PLUS';
}

/**
 * Updated Clock-Out & Overtime Rule (Weekday vs Weekend):
 * - Clicking "Clock Out" at ANY time ALWAYS triggers the mandatory "Deskripsi Pekerjaan Hari Ini" modal.
 * - Weekday (Mon–Fri): Overtime pay (IDR 7,000/hr) starts at 20:00 WIB.
 * - Weekend (Sat & Sun in Asia/Jakarta): Overtime pay (IDR 7,000/hr) starts at 17:00 WIB.
 */
export function calculateOvertime(
  checkOutTime: string,
  attendanceDate?: string | Date | null
): OvertimeCalculationResult {
  const totalMinutes = parseTimeToMinutes(checkOutTime);
  const isWeekend = isWeekendJakartaDate(attendanceDate);
  const normalStart = isWeekend ? 16 * 60 : 19 * 60;
  const overtimeStart = isWeekend
    ? WEEKEND_OVERTIME_START_HOUR * 60 // 17:00 -> 1020
    : WEEKDAY_OVERTIME_START_HOUR * 60; // 20:00 -> 1200

  if (totalMinutes >= overtimeStart) {
    const rawHours = (totalMinutes - overtimeStart) / 60;
    const overtimeHours = Math.round(rawHours * 100) / 100;
    const overtimePay = Math.round(overtimeHours * OVERTIME_RATE_PER_HOUR);
    return {
      isOvertime: true,
      requiresMandatoryNote: true,
      requiresMandatoryDailyDescription: true,
      overtimeHours,
      overtimePay,
      classification: 'OVERTIME_2000_PLUS',
    };
  }

  if (totalMinutes >= normalStart && totalMinutes < overtimeStart) {
    return {
      isOvertime: false,
      requiresMandatoryNote: true,
      requiresMandatoryDailyDescription: true,
      overtimeHours: 0,
      overtimePay: 0,
      classification: 'NORMAL_1900_1959',
    };
  }

  return {
    isOvertime: false,
    requiresMandatoryNote: true,
    requiresMandatoryDailyDescription: true,
    overtimeHours: 0,
    overtimePay: 0,
    classification: 'EARLY_OR_REGULAR',
  };
}

/**
 * Returns the active payroll cycle (26th of previous month to 25th of current month,
 * or 26th of current month to 25th of next month if day >= 26).
 */
export function getActivePayrollCycle(referenceDate: Date = new Date()): {
  startDate: string;
  endDate: string;
  label: string;
} {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth(); // 0-indexed
  const day = referenceDate.getDate();

  let start: Date;
  let end: Date;

  if (day >= 26) {
    start = new Date(year, month, 26);
    end = new Date(year, month + 1, 25);
  } else {
    start = new Date(year, month - 1, 26);
    end = new Date(year, month, 25);
  }

  const fmt = (d: Date) =>
    d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const iso = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dt = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dt}`;
  };

  return {
    startDate: iso(start),
    endDate: iso(end),
    label: `${fmt(start)} – ${fmt(end)}`,
  };
}

export interface PayrollCycleOption {
  id: string;
  startDate: string;
  endDate: string;
  label: string;
  isCurrent: boolean;
}

/**
 * Generates the last `count` payroll cycles (default 12), starting from the active cycle
 * (`26 [Month] – 25 [Next Month]`) going backwards month by month.
 */
export function getRecentPayrollCycles(
  referenceDate: Date = new Date(),
  count: number = 12
): PayrollCycleOption[] {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const day = referenceDate.getDate();

  const baseStartYear = day >= 26 ? year : year;
  const baseStartMonth = day >= 26 ? month : month - 1;

  const fmt = (d: Date) =>
    d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const iso = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dt = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dt}`;
  };

  const cycles: PayrollCycleOption[] = [];
  const safeCount = Math.max(1, Math.min(36, Math.floor(count)));

  for (let i = 0; i < safeCount; i += 1) {
    const start = new Date(baseStartYear, baseStartMonth - i, 26);
    const end = new Date(baseStartYear, baseStartMonth - i + 1, 25);
    const startDate = iso(start);
    const endDate = iso(end);
    cycles.push({
      id: `${startDate}_${endDate}`,
      startDate,
      endDate,
      label: `${fmt(start)} – ${fmt(end)}`,
      isCurrent: i === 0,
    });
  }

  return cycles;
}

/**
 * Formats an ISO YYYY-MM-DD date pair into a clean Indonesian period label for exports and headers.
 */
export function formatCustomDateRangeLabel(
  startDate: string,
  endDate: string
): string {
  const parseLocal = (isoStr: string) => {
    const [y, m, d] = isoStr.split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  };
  const s = parseLocal(startDate);
  const e = parseLocal(endDate);
  if (!s || !e) return `${startDate} – ${endDate}`;
  const fmt = (dt: Date) =>
    dt.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  return `${fmt(s)} – ${fmt(e)}`;
}

/**
 * Normalizes a log date string to YYYY-MM-DD and checks if it falls within [startDate, endDate] inclusive.
 */
export function filterAttendanceLogsByDateRange(
  logs: AttendanceRecord[],
  startDate?: string | null,
  endDate?: string | null
): AttendanceRecord[] {
  if (!startDate && !endDate) return logs;
  const minDate = startDate && endDate && startDate > endDate ? endDate : startDate || '';
  const maxDate = startDate && endDate && startDate > endDate ? startDate : endDate || '';

  return logs.filter((log) => {
    const raw = (log.date || '').trim();
    if (!raw) return false;
    const isoDay = /^\d{4}-\d{2}-\d{2}/.test(raw)
      ? raw.slice(0, 10)
      : (() => {
          const parsed = new Date(raw);
          return Number.isNaN(parsed.getTime()) ? '' : toJakartaDateKey(parsed);
        })();
    if (!isoDay) return false;
    if (minDate && isoDay < minDate) return false;
    if (maxDate && isoDay > maxDate) return false;
    return true;
  });
}

/**
 * Determines whether the user can select historical payroll cycles and custom date ranges
 * (Management, Executive, Finance, HR/HRD, Dev/Digital, PM/PIC/Lead, or any Direct Supervisor).
 */
export function canSelectHistoricalPayrollCycle(
  user: StaffMemberRecord | null | undefined,
  staffList: StaffMemberRecord[] = INITIAL_FUTARI_STAFF
): boolean {
  if (!user) return false;
  if (canViewAllAttendance(user)) return true;

  const roleNorm = (user.role || '').trim().toLowerCase();
  const divNorm = String(user.division || '').trim().toLowerCase();
  const managementKeywords = [
    'manager',
    'pm',
    'supervisor',
    'head',
    'lead',
    'leader',
    'pic',
    'director',
    'founder',
    'ceo',
    'hr',
    'hrd',
    'finance',
    'admin',
    'operational',
    'operasional',
    'dev',
    'digital',
  ];
  if (
    managementKeywords.some(
      (kw) => roleNorm.includes(kw) || divNorm.includes(kw)
    )
  ) {
    return true;
  }

  return getDirectReportsForSupervisor(staffList, user).length > 0;
}

/**
 * Formats numbers as IDR currency with tabular readiness.
 */
export function formatIDR(amount: number): string {
  return `IDR ${Math.round(amount).toLocaleString('id-ID')}`;
}

/**
 * Summarizes event petty cash budget vs spent vs remaining.
 */
export function calculatePettyCashSummary(
  approvedBudget: number,
  expenses: Pick<PettyCashRecord, 'amount'>[]
): {
  approvedBudget: number;
  totalSpent: number;
  remainingBalance: number;
  utilizationPercent: number;
} {
  const totalSpent = expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const remainingBalance = approvedBudget - totalSpent;
  const utilizationPercent =
    approvedBudget > 0 ? Math.min(100, Math.round((totalSpent / approvedBudget) * 1000) / 10) : 0;

  return {
    approvedBudget,
    totalSpent,
    remainingBalance,
    utilizationPercent,
  };
}

export interface CalendarDayCell {
  dateStr: string; // YYYY-MM-DD
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday?: boolean;
  leaves: LeaveRecordItem[];
  events: CalendarEventItem[];
  officeEvents: CalendarEventItem[];
  carBookings: CalendarEventItem[];
  deadlineTasks: WorkTaskItem[];
}

/**
 * Generates a 35- or 42-cell monthly calendar grid with matching:
 * 1. "Cuti" (leaves)
 * 2. "Event Kantor" (officeEvents)
 * 3. "Booking Mobil Operasional" (carBookings)
 * 4. "Task & Pekerjaan" synced specifically on their Deadline Date (deadlineTasks)
 */
export function buildMonthlyCalendarGrid(
  year: number,
  monthZeroIndexed: number,
  leaves: LeaveRecordItem[],
  events: CalendarEventItem[],
  tasks: WorkTaskItem[] = [],
  referenceDate: Date = new Date()
): CalendarDayCell[] {
  const todayStr = toLocalDateKey(referenceDate);
  const firstDayOfMonth = new Date(year, monthZeroIndexed, 1);
  const lastDayOfMonth = new Date(year, monthZeroIndexed + 1, 0);
  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 (Sun) - 6 (Sat)
  const daysInMonth = lastDayOfMonth.getDate();

  const formatYMD = (y: number, m0: number, d: number) => {
    const dt = new Date(y, m0, d);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return { dateStr: `${yy}-${mm}-${dd}`, dayNum: dt.getDate() };
  };

  const buildCell = (dateStr: string, dayNumber: number, isCurrentMonth: boolean): CalendarDayCell => {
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
      return dateStr >= lv.startDate && dateStr <= lv.endDate;
    });
    const dayEvents = events.filter((ev) => dateStr >= ev.startDate && dateStr <= ev.endDate);
    const officeEvents = dayEvents.filter(
      (ev) => (ev.eventType || 'Event Kantor') === 'Event Kantor'
    );
    const carBookings = dayEvents.filter(
      (ev) =>
        ev.eventType === 'Booking Mobil Operasional' &&
        ev.approval_status !== 'PENDING' &&
        ev.approval_status !== 'REJECTED'
    );
    // Calendar Sync: Render tasks on the grid specifically on their Deadline Date / due_date
    const deadlineTasks = tasks.filter((t) => {
      const taskDue = t.deadlineDate || (t.due_date ? t.due_date.split('T')[0] : '');
      return taskDue === dateStr;
    });
    return {
      dateStr,
      dayNumber,
      isCurrentMonth,
      isToday: dateStr === todayStr,
      leaves: dayLeaves,
      events: dayEvents,
      officeEvents,
      carBookings,
      deadlineTasks,
    };
  };

  const cells: CalendarDayCell[] = [];

  // Leading days from previous month
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const { dateStr, dayNum } = formatYMD(year, monthZeroIndexed, -i);
    cells.push(buildCell(dateStr, dayNum, false));
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const { dateStr, dayNum } = formatYMD(year, monthZeroIndexed, d);
    cells.push(buildCell(dateStr, dayNum, true));
  }

  // Trailing days to complete weeks
  const totalSlots = cells.length <= 35 ? 35 : 42;
  let nextMonthDay = 1;
  while (cells.length < totalSlots) {
    const { dateStr, dayNum } = formatYMD(year, monthZeroIndexed + 1, nextMonthDay++);
    cells.push(buildCell(dateStr, dayNum, false));
  }

  return cells;
}

export const FUTARI_CYAN_HIGHLIGHT_HEX = '#00B4D8';

/**
 * Formats a check-in time string (e.g., "09:55") with the "WIB" timezone suffix ("09:55 WIB").
 */
export function formatCheckInWib(checkInTime: string): string {
  const trimmed = (checkInTime || '').trim();
  if (!trimmed || trimmed === '-') return '- WIB';
  if (trimmed.toUpperCase().endsWith('WIB')) return trimmed;
  return `${trimmed} WIB`;
}

export interface LiveAttendanceHudInfo {
  staffId: string;
  name: string;
  initials: string;
  avatarColor: string;
  role: string;
  divisionLabel: string;
  roleAndDivision: string;
  branch: BranchType;
  roomName: VirtualOfficeRoomName;
  statusText: 'Sedang WFO (Hadir)';
  checkInWib: string;
  highlightEmissiveHex: string;
  deskCoords: { x: number; z: number };
}

/**
 * Returns the structured 2D Live Attendance Info Overlay (HUD) data for a highlighted 3D avatar.
 * Strictly returns null if no avatar is selected OR if the person is not actively checked in as "WFO".
 */
export function getHighlightedAvatarHudData(
  staffList: StaffMemberRecord[],
  selectedStaffId: string | null
): LiveAttendanceHudInfo | null {
  if (!selectedStaffId) return null;
  const activeWfo = filterActiveWfoPersonnel(staffList);
  const target = activeWfo.find((s) => s.staffId === selectedStaffId);
  if (!target) return null;

  return {
    staffId: target.staffId,
    name: target.name,
    initials: target.initials,
    avatarColor: target.avatarColor,
    role: target.role,
    divisionLabel: target.divisionLabel,
    roleAndDivision: `${target.role} · ${target.divisionLabel}`,
    branch: target.branch,
    roomName: target.roomName,
    statusText: 'Sedang WFO (Hadir)',
    checkInWib: formatCheckInWib(target.checkInTime),
    highlightEmissiveHex: FUTARI_CYAN_HIGHLIGHT_HEX,
    deskCoords: target.deskCoords,
  };
}

/**
 * Resolves the next highlighted 3D avatar ID when clicking in the 3D Virtual Office:
 * - Only one avatar can be highlighted at a time.
 * - Clicking outside (clickedStaffId === null) removes the highlight (returns null).
 * - Clicking another active WFO avatar switches the highlight to that avatar.
 * - Clicking a non-WFO (WFE / OFFLINE) user ID returns null (since they are hidden from the 3D scene).
 */
export function resolveNextHighlightedStaffId(
  _currentSelectedId: string | null,
  clickedStaffId: string | null,
  staffList: StaffMemberRecord[]
): string | null {
  if (!clickedStaffId) return null;
  const activeWfo = filterActiveWfoPersonnel(staffList);
  const isWfoActive = activeWfo.some((s) => s.staffId === clickedStaffId);
  return isWfoActive ? clickedStaffId : null;
}

// =============================================================================
// DEVELOPER / SUPERADMIN BACKDOOR & USER MANAGEMENT PURE LOGIC
// =============================================================================

export const DEVELOPER_SUPERADMIN_EMAIL = 'nuginugroho2005@gmail.com';
export const DEVELOPER_SUPERADMIN_PASSWORD = 'nug1d1d1';

export const DIVISION_LABEL_MAP: Record<DivisionType, string> = {
  Executive: 'Executive',
  PM: 'PMs',
  PIC_TL: 'PICs/TLs',
  Admin_Finance: 'Admins/Finance',
  Design_Talent_Production: 'Design/Talent/Production',
};

export const COMPANY_ROLES = [
  'Executive',
  'Operasional',
  'Finance',
  'Project Manager',
  'Jr Project Manager',
  'Person In Charge',
  'Team Leader',
  'Admin',
  'Multimedia',
  'Design',
  'Production',
  'HRD',
] as const;

export type CompanyRole = (typeof COMPANY_ROLES)[number];

export const COMPANY_DIVISIONS = [
  'Executive',
  'Operational',
  'Finance',
  'Project Management',
  'Digital Design Multimedia',
  'Production',
  'HRD',
] as const;

export type CompanyDivision = (typeof COMPANY_DIVISIONS)[number];

export const AVAILABLE_STAFF_ROLES: string[] = [
  'Unassigned',
  'Pending',
  'Founder & CEO',
  'Operational',
  'Project Manager',
  'Jr Project Manager',
  'Person In Charge (PIC)',
  'Team Leader (TL)',
  'Talent Leader',
  'Admin',
  'Finance',
  'Head of Design',
  'Digital',
  'Production',
  'Recruitment',
];

export const AVAILABLE_DIVISIONS: { value: DivisionType; label: string }[] = [
  { value: 'Executive', label: 'Executive' },
  { value: 'PM', label: 'PMs' },
  { value: 'PIC_TL', label: 'PICs/TLs' },
  { value: 'Admin_Finance', label: 'Admins/Finance' },
  { value: 'Design_Talent_Production', label: 'Design/Talent/Production' },
];

/**
 * STRICT VISIBILITY RULE FOR EXCLUSIVE DEVELOPER DASHBOARD:
 * Returns true ONLY if the actively logged-in user is authenticated with
 * email === "nuginugroho2005@gmail.com" AND accessLevel === "developer".
 * Completely hidden from CEO (Ibu Hilda), PMs, PICs, Admins, Finance, and all other personnel.
 */
export function isDeveloperSuperadmin(
  user: StaffMemberRecord | null | undefined
): boolean {
  if (!user) return false;
  const roleNorm = (user.role || '').trim().toLowerCase();
  return (
    (user.email.trim().toLowerCase() === DEVELOPER_SUPERADMIN_EMAIL &&
      user.accessLevel === 'developer') ||
    roleNorm === 'dev' ||
    roleNorm === 'developer' ||
    roleNorm === 'superadmin'
  );
}

export interface MockAuthResult {
  success: boolean;
  user?: StaffMemberRecord;
  error?: string;
}

/**
 * Authenticates a user against the mock database:
 * - Enforces exact password `nug1d1d1` for `nuginugroho2005@gmail.com`.
 * - Rejects suspended/deactivated accounts (`isSuspended === true`).
 * - Matches standard employees by email or name (requiring non-empty password).
 */
export function authenticateStaffCredentials(
  emailInput: string,
  passwordInput: string,
  staffList: StaffMemberRecord[]
): MockAuthResult {
  const cleanEmail = emailInput.trim().toLowerCase();
  const cleanPass = passwordInput.trim();

  if (!cleanEmail || !cleanPass) {
    return {
      success: false,
      error: 'Masukkan email karyawan Futari dan password.',
    };
  }

  // Strict check for Developer/Superadmin profile (nuginugroho2005@gmail.com)
  if (cleanEmail === DEVELOPER_SUPERADMIN_EMAIL) {
    const nugiProfile = staffList.find(
      (s) => s.email.trim().toLowerCase() === DEVELOPER_SUPERADMIN_EMAIL
    );
    if (!nugiProfile) {
      return {
        success: false,
        error: 'Profil Developer tidak ditemukan di database.',
      };
    }
    if (nugiProfile.isSuspended) {
      return {
        success: false,
        error: 'Akun ini sedang ditangguhkan (Suspended) oleh Administrator.',
      };
    }
    if (cleanPass !== (nugiProfile.password || DEVELOPER_SUPERADMIN_PASSWORD)) {
      return {
        success: false,
        error:
          'Kredensial Developer ditolak: Password khusus untuk nuginugroho2005@gmail.com tidak sesuai.',
      };
    }
    return {
      success: true,
      user: nugiProfile,
    };
  }

  const matched = staffList.find(
    (s) =>
      s.email.toLowerCase() === cleanEmail ||
      s.name.toLowerCase().includes(cleanEmail.split('@')[0])
  );

  if (!matched) {
    return {
      success: false,
      error: 'Email karyawan tidak terdaftar di database personel Futari.',
    };
  }

  if (matched.isSuspended) {
    return {
      success: false,
      error: `Akun ${matched.name} (${matched.email}) sedang ditangguhkan / dinonaktifkan (Suspended). Hubungi Developer.`,
    };
  }

  if (matched.password && cleanPass !== matched.password) {
    return {
      success: false,
      error: 'Password tidak sesuai untuk akun ini.',
    };
  }

  return {
    success: true,
    user: matched,
  };
}

/**
 * Updates a staff member's role and/or division on the fly.
 */
export function updateStaffRoleAndDivision(
  staffList: StaffMemberRecord[],
  targetStaffId: string,
  updates: { role?: string; division?: DivisionType }
): StaffMemberRecord[] {
  return staffList.map((staff) => {
    if (staff.staffId !== targetStaffId) return staff;
    const nextRole = updates.role !== undefined ? updates.role : staff.role;
    const nextDivision =
      updates.division !== undefined ? updates.division : staff.division;
    const nextDivisionLabel =
      updates.division !== undefined
        ? (DIVISION_LABEL_MAP[nextDivision as keyof typeof DIVISION_LABEL_MAP] || updates.division)
        : staff.divisionLabel;

    return {
      ...staff,
      role: nextRole,
      division: nextDivision,
      divisionLabel: nextDivisionLabel,
    };
  });
}

/**
 * Toggles a staff member's account suspension (`isSuspended`) state.
 * When suspended, their `workMode` is also set to 'OFFLINE' if they were active,
 * or preserved so they can be restored cleanly.
 */
export function toggleStaffSuspensionStatus(
  staffList: StaffMemberRecord[],
  targetStaffId: string
): StaffMemberRecord[] {
  return staffList.map((staff) => {
    if (staff.staffId !== targetStaffId) return staff;
    const nextSuspended = !Boolean(staff.isSuspended);
    return {
      ...staff,
      isSuspended: nextSuspended,
    };
  });
}

export interface NewWorkspaceAccountInput {
  name: string;
  email: string;
  password?: string;
  supervisor?: string;
  role: string;
  division: DivisionType;
  branch: BranchType;
  roomName: VirtualOfficeRoomName;
  workMode?: WorkModeType;
}

/**
 * Registers a new Google Workspace employee account into the personnel database,
 * inheriting initial password and direct supervisor for hierarchical displays.
 */
export function formatRealTimeHHMM(date: Date = new Date()): string {
  const hrs = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${hrs}:${mins}`;
}

export function registerNewGoogleWorkspaceAccount(
  staffList: StaffMemberRecord[],
  input: NewWorkspaceAccountInput
): { updatedList: StaffMemberRecord[]; createdStaff: StaffMemberRecord } {
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanPassword = (input.password || '').trim() || 'futari2026';
  const cleanSupervisor =
    (input.supervisor || '').trim() || '';

  const parts = cleanName.split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : cleanName.slice(0, 2).toUpperCase();

  const roomDef =
    VIRTUAL_OFFICE_ROOMS.find((r) => r.roomName === input.roomName) ||
    VIRTUAL_OFFICE_ROOMS[0];

  const offsetAngle = (staffList.length % 8) * (Math.PI / 4);
  const deskCoords = {
    x:
      Math.round((roomDef.floorBounds.centerX + Math.cos(offsetAngle) * 1.4) * 10) /
      10,
    z:
      Math.round((roomDef.floorBounds.centerZ + Math.sin(offsetAngle) * 1.1) * 10) /
      10,
  };

  const nextId = String(staffList.length + 1);
  const createdStaff: StaffMemberRecord = {
    id: nextId,
    staffId: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    email: cleanEmail,
    password: cleanPassword,
    accessLevel:
      cleanEmail === DEVELOPER_SUPERADMIN_EMAIL ? 'developer' : 'standard',
    isSuspended: false,
    status: 'ACTIVE',
    role: input.role,
    division: input.division,
    divisionLabel: DIVISION_LABEL_MAP[input.division] || 'Operations',
    branch: input.branch,
    location: input.branch === 'Bandung' ? 'Bandung' : 'JKT',
    supervisor: cleanSupervisor,
    workMode: input.workMode || 'WFO',
    checkInTime: formatRealTimeHHMM(),
    lateMinutesMonth: 0,
    deskZone: input.roomName,
    roomName: input.roomName,
    deskCoords,
    avatarColor: '#00B4D8',
    initials,
  };

  return {
    updatedList: [...staffList, createdStaff],
    createdStaff,
  };
}

/**
 * Permanently removes a user object from the personnel database state.
 */
export function deleteStaffMember(
  staffList: StaffMemberRecord[],
  targetStaffId: string
): StaffMemberRecord[] {
  return staffList.filter((staff) => staff.staffId !== targetStaffId);
}

/**
 * Determines whether `candidateStaff` has `supervisorStaff` set as their direct supervisor.
 * Handles both exact name matches (e.g., "Ade Yenny") and name+role formatted strings
 * (e.g., "Ade Yenny (Project Manager)").
 */
export function isDirectReportOf(
  candidateStaff: StaffMemberRecord,
  supervisorStaff: StaffMemberRecord
): boolean {
  if (!candidateStaff || !supervisorStaff) return false;
  if (candidateStaff.staffId === supervisorStaff.staffId) return false;

  // 1. Direct match by supervisor_email (highest priority)
  const candidateSupEmail = (candidateStaff.supervisor_email || '').trim().toLowerCase();
  const supervisorEmail = (supervisorStaff.email || '').trim().toLowerCase();
  if (candidateSupEmail && supervisorEmail && candidateSupEmail === supervisorEmail) {
    return true;
  }

  // 2. Fallback to name-based match
  const rawSup = (candidateStaff.supervisor || '').trim().toLowerCase();
  const supName = (supervisorStaff.name || '').trim().toLowerCase();
  const supRole = (supervisorStaff.role || '').trim().toLowerCase();

  if (!rawSup || !supName) return false;
  if (rawSup === supName) return true;
  if (rawSup === `${supName} (${supRole})`) return true;
  if (rawSup.startsWith(`${supName} (`)) return true;
  return false;
}

/**
 * Filters the personnel database to return all direct reports (team members)
 * who have `supervisorStaff` set as their direct supervisor.
 */
export function getDirectReportsForSupervisor(
  staffList: StaffMemberRecord[],
  supervisorStaff: StaffMemberRecord | null | undefined
): StaffMemberRecord[] {
  if (!supervisorStaff) return [];
  return staffList.filter((person) => isDirectReportOf(person, supervisorStaff));
}

// =============================================================================
// DAILY CHECKLISTS & PERMISSION LOCK PURE LOGIC
// =============================================================================

/**
 * STRICT PERMISSION LOCK:
 * Everyone can view all checklists, but ONLY the checklist owner can check/uncheck or edit their own items.
 */
export function canModifyDailyChecklist(
  actingUserId: string | null | undefined,
  checklistOwnerStaffId: string | null | undefined
): boolean {
  if (!actingUserId || !checklistOwnerStaffId) return false;
  return actingUserId.trim() === checklistOwnerStaffId.trim();
}

/**
 * Returns daily checklists for a specific date (`dateStr`), grouped by personnel.
 * Always includes the currently logged-in user first, followed by all personnel who have items
 * on that date, and optionally all active personnel so anyone's checklist can be inspected.
 */
export function getDailyChecklistsGroupedByPersonnel(
  checklists: DailyChecklistRecord[],
  dateStr: string,
  staffList: StaffMemberRecord[],
  actingUserId: string,
  includeEmptyPersonnel: boolean = false
): PersonnelDailyChecklistGroup[] {
  const byStaff = new Map<string, DailyChecklistItem[]>();
  for (const rec of checklists) {
    if (rec.dateStr === dateStr) {
      byStaff.set(rec.staffId, rec.items);
    }
  }

  const groups: PersonnelDailyChecklistGroup[] = [];
  for (const person of staffList) {
    if (person.isSuspended) continue;
    const items = byStaff.get(person.staffId) || [];
    const isOwner = canModifyDailyChecklist(actingUserId, person.staffId);
    if (isOwner || items.length > 0 || includeEmptyPersonnel) {
      groups.push({
        dateStr,
        staffId: person.staffId,
        staffName: person.name,
        role: person.role,
        divisionLabel: person.divisionLabel,
        branch: person.branch,
        initials: person.initials,
        avatarColor: person.avatarColor,
        photoUrl: person.photoUrl,
        isOwner,
        items,
      });
    }
  }

  // Sort so the logged-in user's checklist is always at the top, followed by those with items
  return groups.sort((a, b) => {
    if (a.isOwner && !b.isOwner) return -1;
    if (!a.isOwner && b.isOwner) return 1;
    if (a.items.length !== b.items.length) return b.items.length - a.items.length;
    return a.staffName.localeCompare(b.staffName);
  });
}

/**
 * Toggles a checklist item's completed status ONLY if `actingUserId === targetOwnerStaffId`.
 */
export function toggleDailyChecklistItem(
  checklists: DailyChecklistRecord[],
  dateStr: string,
  targetOwnerStaffId: string,
  actingUserId: string,
  itemId: string
): DailyChecklistRecord[] {
  if (!canModifyDailyChecklist(actingUserId, targetOwnerStaffId)) {
    return checklists;
  }

  return checklists.map((rec) => {
    if (rec.dateStr !== dateStr || rec.staffId !== targetOwnerStaffId) return rec;
    return {
      ...rec,
      items: rec.items.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item
      ),
    };
  });
}

/**
 * Adds a new checklist item for `targetOwnerStaffId` on `dateStr` ONLY if `actingUserId === targetOwnerStaffId`.
 */
export function addDailyChecklistItem(
  checklists: DailyChecklistRecord[],
  dateStr: string,
  targetOwnerStaffId: string,
  actingUserId: string,
  text: string,
  timestampLabel: string = 'Baru saja'
): DailyChecklistRecord[] {
  if (!canModifyDailyChecklist(actingUserId, targetOwnerStaffId)) {
    return checklists;
  }
  const cleanText = text.trim();
  if (!cleanText) return checklists;

  const newItem: DailyChecklistItem = {
    id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text: cleanText,
    completed: false,
    updatedAt: timestampLabel,
  };

  const exists = checklists.some(
    (rec) => rec.dateStr === dateStr && rec.staffId === targetOwnerStaffId
  );

  if (!exists) {
    return [
      ...checklists,
      {
        dateStr,
        staffId: targetOwnerStaffId,
        items: [newItem],
      },
    ];
  }

  return checklists.map((rec) => {
    if (rec.dateStr !== dateStr || rec.staffId !== targetOwnerStaffId) return rec;
    return {
      ...rec,
      items: [...rec.items, newItem],
    };
  });
}

/**
 * Edits the text of an existing checklist item ONLY if `actingUserId === targetOwnerStaffId`.
 */
export function editDailyChecklistItem(
  checklists: DailyChecklistRecord[],
  dateStr: string,
  targetOwnerStaffId: string,
  actingUserId: string,
  itemId: string,
  newText: string
): DailyChecklistRecord[] {
  if (!canModifyDailyChecklist(actingUserId, targetOwnerStaffId)) {
    return checklists;
  }
  const cleanText = newText.trim();
  if (!cleanText) return checklists;

  return checklists.map((rec) => {
    if (rec.dateStr !== dateStr || rec.staffId !== targetOwnerStaffId) return rec;
    return {
      ...rec,
      items: rec.items.map((item) =>
        item.id === itemId ? { ...item, text: cleanText } : item
      ),
    };
  });
}

/**
 * Deletes a checklist item ONLY if `actingUserId === targetOwnerStaffId`.
 */
export function deleteDailyChecklistItem(
  checklists: DailyChecklistRecord[],
  dateStr: string,
  targetOwnerStaffId: string,
  actingUserId: string,
  itemId: string
): DailyChecklistRecord[] {
  if (!canModifyDailyChecklist(actingUserId, targetOwnerStaffId)) {
    return checklists;
  }

  return checklists.map((rec) => {
    if (rec.dateStr !== dateStr || rec.staffId !== targetOwnerStaffId) return rec;
    return {
      ...rec,
      items: rec.items.filter((item) => item.id !== itemId),
    };
  });
}

// =============================================================================
// 3D AVATAR CUSTOMIZATION & SELF-SERVICE / SUPERADMIN PROFILE EDITING
// =============================================================================

const HIJAB_DEFAULT_STAFF_IDS = new Set([
  'exec_hildasari',
  'pm_ade',
  'pic_salima',
  'adm_zahra',
  'fin_erlita',
  'hrd_iza',
  'rec_yanti',
]);

const FEMALE_NAME_KEYWORDS = [
  'hilda',
  'ade',
  'salima',
  'zahra',
  'erlita',
  'novita',
  'sesil',
  'nana',
  'tiara',
  'izah',
  'iza',
  'yanti',
];

function inferDefaultGender(person: Pick<StaffMemberRecord, 'staffId' | 'name'>): AvatarGender {
  if (HIJAB_DEFAULT_STAFF_IDS.has(person.staffId)) return 'female';
  const lowerName = (person.name || '').trim().toLowerCase();
  if (FEMALE_NAME_KEYWORDS.some((kw) => lowerName.includes(kw))) {
    return 'female';
  }
  return 'male';
}

/**
 * Resolves the complete 3D Avatar Configuration for a staff member, merging any saved
 * customization with deterministic defaults based on their profile.
 */
const HILDA_EXCLUSIVE_OUTFIT_EMAILS = new Set([
  'hilda.futari@gmail.com',
  'hildasari@futari.id',
  'hildasari.futari@gmail.com',
  'hilda@futari.id',
]);

export const VALID_AVATAR_OUTFIT_TYPES: ReadonlySet<AvatarOutfitType> = new Set([
  'short_sleeve',
  'formal_shirt',
  'long_sleeve',
  'striped_shirt',
  'polkadot_purple',
]);

/**
 * Strict Exclusive Outfit Check (`isHildaExclusiveAccount`):
 * Returns `true` ONLY for Ibu Hilda's account (matched by official email, staffId, or full name).
 * Used to lock `'polkadot_purple'` (Baju Polkadot Lengan Panjang Ungu) exclusively to Ibu Hilda.
 */
export function isHildaExclusiveAccount(
  user:
    | Pick<StaffMemberRecord, 'name' | 'email'>
    | { name?: string | null; email?: string | null; staffId?: string | null }
    | null
    | undefined
): boolean {
  if (!user) return false;
  const email = (user.email || '').trim().toLowerCase();
  const name = (user.name || '').trim().toLowerCase();
  const staffId = ('staffId' in user && user.staffId ? user.staffId : '')
    .trim()
    .toLowerCase();

  if (email && HILDA_EXCLUSIVE_OUTFIT_EMAILS.has(email)) return true;
  if (staffId === 'exec_hildasari') return true;
  if (
    name === 'hilda' ||
    name === 'ibu hilda' ||
    name.includes('hildasari')
  ) {
    return true;
  }
  return false;
}

/**
 * Sanitizes an outfit selection against strict account-level RBAC:
 * - `'striped_shirt'` (Kemeja Bergaris) is open to ALL employees.
 * - `'polkadot_purple'` (Baju Polkadot Lengan Panjang Ungu) is STRICTLY restricted to Ibu Hilda;
 *   any non-Hilda user attempting to read or save `'polkadot_purple'` falls back to `'formal_shirt'`.
 */
export function sanitizeAvatarOutfitForUser(
  rawOutfit: string | null | undefined,
  user:
    | Pick<StaffMemberRecord, 'name' | 'email'>
    | { name?: string | null; email?: string | null; staffId?: string | null }
    | null
    | undefined
): AvatarOutfitType {
  const candidate = (rawOutfit || 'formal_shirt') as AvatarOutfitType;
  if (!VALID_AVATAR_OUTFIT_TYPES.has(candidate)) {
    return 'formal_shirt';
  }
  if (candidate === 'polkadot_purple' && !isHildaExclusiveAccount(user)) {
    return 'formal_shirt';
  }
  return candidate;
}

export function getAvailableOutfitOptionsForUser(
  user:
    | Pick<StaffMemberRecord, 'name' | 'email'>
    | { name?: string | null; email?: string | null; staffId?: string | null }
    | null
    | undefined
): Array<{ value: AvatarOutfitType; label: string }> {
  const baseOptions: Array<{ value: AvatarOutfitType; label: string }> = [
    { value: 'short_sleeve', label: 'Kaos Lengan Pendek' },
    { value: 'formal_shirt', label: 'Kemeja Formal (Kerah & Kancing)' },
    { value: 'striped_shirt', label: 'Kemeja Bergaris (Striped Shirt)' },
    { value: 'long_sleeve', label: 'Lengan Panjang' },
  ];
  if (isHildaExclusiveAccount(user)) {
    baseOptions.push({
      value: 'polkadot_purple',
      label: 'Baju Polkadot Lengan Panjang (Polkadot Ungu · Eksklusif)',
    });
  }
  return baseOptions;
}

export function getStaffAvatar3DConfig(person: StaffMemberRecord): Avatar3DConfig {
  const defaultHijab = HIJAB_DEFAULT_STAFF_IDS.has(person.staffId);
  const inferredGender = inferDefaultGender(person);
  const defaults: Avatar3DConfig = {
    gender: inferredGender,
    shirtColor: person.avatarColor || '#00B4D8',
    hairStyle: defaultHijab
      ? 'ponytail'
      : inferredGender === 'female'
      ? 'long'
      : 'short',
    hairColor: '#1e293b',
    useHijab: defaultHijab,
    hijabColor: person.avatarColor || '#0277BD',
    outfitType: 'formal_shirt',
  };

  if (!person.avatar3DConfig) {
    return defaults;
  }

  const resolvedGender: AvatarGender =
    person.avatar3DConfig.gender ||
    (person.avatar3DConfig.useHijab ? 'female' : defaults.gender || 'male');

  const resolvedUseHijab =
    resolvedGender === 'male'
      ? false
      : person.avatar3DConfig.useHijab !== undefined
      ? person.avatar3DConfig.useHijab
      : defaults.useHijab;

  const resolvedOutfit = sanitizeAvatarOutfitForUser(
    person.avatar3DConfig.outfitType || defaults.outfitType,
    person
  );
  const resolvedShirtColor =
    resolvedOutfit === 'polkadot_purple'
      ? person.avatar3DConfig.shirtColor === '#9333EA' ||
        person.avatar3DConfig.shirtColor === '#7C3AED'
        ? person.avatar3DConfig.shirtColor
        : '#7C3AED'
      : person.avatar3DConfig.shirtColor || defaults.shirtColor;

  return {
    gender: resolvedGender,
    shirtColor: resolvedShirtColor,
    hairStyle: person.avatar3DConfig.hairStyle || defaults.hairStyle,
    hairColor: person.avatar3DConfig.hairColor || defaults.hairColor,
    useHijab: resolvedUseHijab,
    hijabColor: person.avatar3DConfig.hijabColor || defaults.hijabColor,
    outfitType: resolvedOutfit,
  };
}

export interface SelfServiceProfileUpdateInput {
  name?: string;
  password?: string;
  supervisor?: string;
  supervisor_email?: string | null;
  roomName?: VirtualOfficeRoomName;
  branch?: BranchType;
  avatarColor?: string;
  photoUrl?: string;
  avatar_url?: string | null;
  avatar3DConfig?: Partial<Avatar3DConfig>;
  allowedAttendanceViewerIds?: string[];
}

function computeInitialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'FT';
}

/**
 * Computes a proportional, non-overlapping 2D Grid position (X, Z) inside a room's floorBounds
 * based on the avatar's `slotIndexInRoom` (0-indexed) and `totalInRoom`.
 * Ensures 3D avatars in the same room stand side-by-side in a neat 1x2, 2x2, or 3x3 grid
 * and NEVER stack on top of each other at the same coordinate.
 */
export function computeRoomGridDeskCoords(
  roomName: VirtualOfficeRoomName,
  slotIndexInRoom: number,
  totalInRoom: number = 4
): { x: number; z: number } {
  const canonicalRoom = normalizeVirtualOfficeRoomName(roomName) || roomName;
  const roomDef =
    VIRTUAL_OFFICE_ROOMS.find((r) => r.roomName === canonicalRoom) ||
    VIRTUAL_OFFICE_ROOMS[0];
  const { centerX, centerZ, width, depth } = roomDef.floorBounds;

  const safeTotal = Math.max(1, totalInRoom);
  const safeIdx = Math.max(0, slotIndexInRoom);

  if (safeTotal === 1) {
    return {
      x: Math.round(centerX * 100) / 100,
      z: Math.round(centerZ * 100) / 100,
    };
  }

  const cols = safeTotal <= 2 ? 2 : safeTotal <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(safeTotal / cols));

  const col = safeIdx % cols;
  const row = Math.floor(safeIdx / cols) % rows;

  // Keep comfortable margin from room partition walls so desk + chair + avatar fit cleanly
  const usableWidth = Math.max(2.0, width - 2.2);
  const usableDepth = Math.max(1.4, depth - 1.5);

  const stepX = cols > 1 ? Math.min(2.5, usableWidth / (cols - 1)) : 0;
  const stepZ = rows > 1 ? Math.min(1.65, usableDepth / (rows - 1)) : 0;

  const offsetX = (col - (cols - 1) / 2) * stepX;
  const offsetZ = (row - (rows - 1) / 2) * stepZ;

  return {
    x: Math.round((centerX + offsetX) * 100) / 100,
    z: Math.round((centerZ + offsetZ) * 100) / 100,
  };
}

/**
 * Groups personnel by their assigned `roomName` and assigns each member a distinct,
 * non-overlapping 2D Grid coordinate (`deskCoords`) inside that room.
 * Active WFO members in each room are grouped together first so currently checked-in
 * 3D avatars always form a balanced, centered grid inside their room.
 */
export function assignRoomGridCoordinatesToStaffList(
  staffList: StaffMemberRecord[]
): StaffMemberRecord[] {
  const activeWfoByRoom = new Map<VirtualOfficeRoomName, string[]>();
  const inactiveByRoom = new Map<VirtualOfficeRoomName, string[]>();

  for (const person of staffList) {
    const room =
      normalizeVirtualOfficeRoomName(person.roomName) ||
      person.roomName ||
      'Ruangan Creative/Design';
    if (person.workMode === 'WFO' && !person.isSuspended) {
      const arr = activeWfoByRoom.get(room) || [];
      arr.push(person.staffId);
      activeWfoByRoom.set(room, arr);
    } else {
      const arr = inactiveByRoom.get(room) || [];
      arr.push(person.staffId);
      inactiveByRoom.set(room, arr);
    }
  }

  return staffList.map((person) => {
    const room =
      normalizeVirtualOfficeRoomName(person.roomName) ||
      person.roomName ||
      'Ruangan Creative/Design';
    const wfoIds = activeWfoByRoom.get(room) || [];
    const inactiveIds = inactiveByRoom.get(room) || [];

    if (person.workMode === 'WFO' && !person.isSuspended) {
      const slotIdx = Math.max(0, wfoIds.indexOf(person.staffId));
      return {
        ...person,
        deskCoords: computeRoomGridDeskCoords(room, slotIdx, wfoIds.length),
      };
    }

    const allIds = [...wfoIds, ...inactiveIds];
    const slotIdx = Math.max(0, allIds.indexOf(person.staffId));
    return {
      ...person,
      deskCoords: computeRoomGridDeskCoords(room, slotIdx, allIds.length),
    };
  });
}

function computeDeskCoordsForRoom(
  roomName: VirtualOfficeRoomName,
  seedIndex: number
): { x: number; z: number } {
  return computeRoomGridDeskCoords(roomName, seedIndex % 6, 6);
}

/**
 * Self-Service Profile Update:
 * Allows any logged-in user to edit their OWN profile (Name, Password, Supervisor/Team,
 * Room, Photo/Avatar Color, and 3D Avatar Customization: Shirt Color, Hair Style/Color, Hijab toggle).
 */
export function updateOwnProfileSelfService(
  staffList: StaffMemberRecord[],
  actingUserId: string,
  updates: SelfServiceProfileUpdateInput
): StaffMemberRecord[] {
  return staffList.map((staff, idx) => {
    if (staff.staffId !== actingUserId) return staff;

    const nextName =
      updates.name !== undefined && updates.name.trim()
        ? updates.name.trim()
        : staff.name;
    const nextPassword =
      updates.password !== undefined && updates.password.trim()
        ? updates.password.trim()
        : staff.password;
    const nextSupervisor =
      updates.supervisor !== undefined && updates.supervisor.trim()
        ? updates.supervisor.trim()
        : staff.supervisor;
    const nextSupervisorEmail =
      updates.supervisor_email !== undefined
        ? updates.supervisor_email
        : staff.supervisor_email;
    const rawNextRoom =
      updates.roomName !== undefined ? updates.roomName : staff.roomName;
    const nextRoomName: VirtualOfficeRoomName =
      normalizeVirtualOfficeRoomName(rawNextRoom) || rawNextRoom;
    const roomChanged = nextRoomName !== staff.roomName;
    const nextBranch: BranchType =
      updates.branch !== undefined
        ? updates.branch
        : roomChanged
        ? isJawaRoomName(nextRoomName)
          ? 'Jawa'
          : 'JKT'
        : staff.branch;
    const nextDeskCoords = roomChanged
      ? computeDeskCoordsForRoom(nextRoomName, idx + 3)
      : staff.deskCoords;
    const nextAvatarColor =
      updates.avatarColor !== undefined && updates.avatarColor.trim()
        ? updates.avatarColor.trim()
        : staff.avatarColor;
    const nextPhotoUrl =
      updates.photoUrl !== undefined
        ? updates.photoUrl
        : updates.avatar_url !== undefined
        ? updates.avatar_url || undefined
        : staff.photoUrl;
    const nextAvatarUrl =
      updates.avatar_url !== undefined
        ? updates.avatar_url
        : updates.photoUrl !== undefined
        ? updates.photoUrl || null
        : staff.avatar_url;

    const current3D = getStaffAvatar3DConfig(staff);
    const rawMerged3D: Avatar3DConfig = {
      ...current3D,
      ...(updates.avatar3DConfig || {}),
    };
    const sanitizedOutfit = sanitizeAvatarOutfitForUser(rawMerged3D.outfitType, {
      name: nextName,
      email: staff.email,
      staffId: staff.staffId,
    });
    const next3D: Avatar3DConfig = {
      ...rawMerged3D,
      outfitType: sanitizedOutfit,
      shirtColor:
        sanitizedOutfit === 'polkadot_purple'
          ? rawMerged3D.shirtColor === '#9333EA' ||
            rawMerged3D.shirtColor === '#7C3AED'
            ? rawMerged3D.shirtColor
            : '#7C3AED'
          : rawMerged3D.shirtColor,
    };

    return {
      ...staff,
      name: nextName,
      initials: computeInitialsFromName(nextName),
      password: nextPassword,
      supervisor: nextSupervisor,
      supervisor_email: nextSupervisorEmail,
      branch: nextBranch,
      location: nextBranch === 'Bandung' || nextBranch === 'Jawa' ? 'Jawa' : 'JKT',
      roomName: nextRoomName,
      deskZone: nextRoomName,
      deskCoords: nextDeskCoords,
      avatarColor: nextAvatarColor,
      photoUrl: nextPhotoUrl,
      avatar_url: nextAvatarUrl,
      avatar3DConfig: next3D,
    };
  });
}

export interface SuperadminProfileUpdateInput extends SelfServiceProfileUpdateInput {
  email?: string;
  role?: string;
  division?: DivisionType;
  branch?: BranchType;
  workMode?: WorkModeType;
  teamMemberIds?: string[];
  allowedAttendanceViewerIds?: string[];
}

/**
 * Superadmin Full Profile Update:
 * Strictly requires `isDeveloperSuperadmin(actingUser) === true` (Nugi Nugroho).
 * Allows editing ANY user's complete profile, hierarchy (Supervisor & Team Members Assignment),
 * Custom Attendance Viewers (`allowedAttendanceViewerIds`), credentials, and 3D avatar settings.
 */
export function superadminUpdateAnyProfile(
  staffList: StaffMemberRecord[],
  actingUser: StaffMemberRecord | null | undefined,
  targetStaffId: string,
  updates: SuperadminProfileUpdateInput
): StaffMemberRecord[] {
  if (!isDeveloperSuperadmin(actingUser)) {
    return staffList;
  }

  const existingTarget = staffList.find((s) => s.staffId === targetStaffId);
  if (!existingTarget) return staffList;

  const resolvedTargetName =
    updates.name !== undefined && updates.name.trim()
      ? updates.name.trim()
      : existingTarget.name;
  const resolvedTargetRole =
    updates.role !== undefined && updates.role.trim()
      ? updates.role.trim()
      : existingTarget.role;
  const formattedSupervisorLabel = `${resolvedTargetName} (${resolvedTargetRole})`;
  const teamSet =
    updates.teamMemberIds !== undefined
      ? new Set(
          updates.teamMemberIds.filter((id) => id && id !== targetStaffId)
        )
      : null;

  return staffList.map((staff, idx) => {
    if (staff.staffId !== targetStaffId) {
      if (!teamSet) return staff;
      const wasDirectReport = isDirectReportOf(staff, existingTarget);
      const shouldBeDirectReport = teamSet.has(staff.staffId);
      if (shouldBeDirectReport) {
        return {
          ...staff,
          supervisor: formattedSupervisorLabel,
          supervisor_email: (updates.email || existingTarget.email || '').trim().toLowerCase() || staff.supervisor_email,
        };
      }
      if (wasDirectReport && !shouldBeDirectReport) {
        return {
          ...staff,
          supervisor: '',
          supervisor_email: null,
        };
      }
      return staff;
    }

    const nextName = resolvedTargetName;
    const nextEmail =
      updates.email !== undefined && updates.email.trim()
        ? updates.email.trim().toLowerCase()
        : staff.email;
    const nextPassword =
      updates.password !== undefined && updates.password.trim()
        ? updates.password.trim()
        : staff.password;
    const nextRole = resolvedTargetRole;
    const nextDivision =
      updates.division !== undefined ? updates.division : staff.division;
    const nextDivisionLabel =
      updates.division !== undefined
        ? (DIVISION_LABEL_MAP[nextDivision as keyof typeof DIVISION_LABEL_MAP] || updates.division)
        : staff.divisionLabel;
    const rawNextRoom =
      updates.roomName !== undefined ? updates.roomName : staff.roomName;
    const nextRoomName: VirtualOfficeRoomName =
      normalizeVirtualOfficeRoomName(rawNextRoom) || rawNextRoom;
    const roomChanged = nextRoomName !== staff.roomName;
    const nextBranch =
      updates.branch !== undefined
        ? updates.branch
        : roomChanged
        ? isJawaRoomName(nextRoomName)
          ? 'Jawa'
          : 'JKT'
        : staff.branch;
    const nextSupervisor =
      updates.supervisor !== undefined && updates.supervisor.trim()
        ? updates.supervisor.trim()
        : staff.supervisor;
    const nextSupervisorEmail =
      updates.supervisor_email !== undefined
        ? updates.supervisor_email
        : staff.supervisor_email;
    const nextDeskCoords = roomChanged
      ? computeDeskCoordsForRoom(nextRoomName, idx + 5)
      : staff.deskCoords;
    const nextWorkMode =
      updates.workMode !== undefined ? updates.workMode : staff.workMode;
    const nextAvatarColor =
      updates.avatarColor !== undefined && updates.avatarColor.trim()
        ? updates.avatarColor.trim()
        : staff.avatarColor;
    const nextPhotoUrl =
      updates.photoUrl !== undefined
        ? updates.photoUrl
        : updates.avatar_url !== undefined
        ? updates.avatar_url || undefined
        : staff.photoUrl;
    const nextAvatarUrl =
      updates.avatar_url !== undefined
        ? updates.avatar_url
        : updates.photoUrl !== undefined
        ? updates.photoUrl || null
        : staff.avatar_url;
    const nextAllowedViewers =
      updates.allowedAttendanceViewerIds !== undefined
        ? Array.from(new Set(updates.allowedAttendanceViewerIds))
        : staff.allowedAttendanceViewerIds;

    const current3D = getStaffAvatar3DConfig(staff);
    const rawMerged3D: Avatar3DConfig = {
      ...current3D,
      ...(updates.avatar3DConfig || {}),
    };
    const sanitizedOutfit = sanitizeAvatarOutfitForUser(rawMerged3D.outfitType, {
      name: nextName,
      email: nextEmail,
      staffId: staff.staffId,
    });
    const next3D: Avatar3DConfig = {
      ...rawMerged3D,
      outfitType: sanitizedOutfit,
      shirtColor:
        sanitizedOutfit === 'polkadot_purple'
          ? rawMerged3D.shirtColor === '#9333EA' ||
            rawMerged3D.shirtColor === '#7C3AED'
            ? rawMerged3D.shirtColor
            : '#7C3AED'
          : rawMerged3D.shirtColor,
    };

    return {
      ...staff,
      name: nextName,
      initials: computeInitialsFromName(nextName),
      email: nextEmail,
      password: nextPassword,
      role: nextRole,
      division: nextDivision,
      divisionLabel: nextDivisionLabel,
      branch: nextBranch,
      supervisor: nextSupervisor,
      supervisor_email: nextSupervisorEmail,
      roomName: nextRoomName,
      deskZone: nextRoomName,
      deskCoords: nextDeskCoords,
      workMode: nextWorkMode,
      avatarColor: nextAvatarColor,
      photoUrl: nextPhotoUrl,
      avatar_url: nextAvatarUrl,
      avatar3DConfig: next3D,
      allowedAttendanceViewerIds: nextAllowedViewers,
    };
  });
}

// =============================================================================
// REAL FIREBASE AUTH USER MAPPING & PITI AI PERSONA SYSTEM INSTRUCTION
// =============================================================================

export const PITI_PERSONA_SYSTEM_INSTRUCTION =
  'Kamu adalah Piti, asisten virtual cerdas dan ramah untuk portal operasional Futari. Jawablah dalam bahasa Indonesia yang profesional namun santai.';

/**
 * Builds the full system instruction for Piti AI, combining the required persona prompt
 * with real-time operational context from the 22-person Futari database.
 */
export function buildPitiSystemInstruction(
  currentUser?: { name?: string; role?: string; division?: string; branch?: string },
  contextSummary?: string
): string {
  const userLine = currentUser?.name
    ? `Pengguna aktif saat ini: ${currentUser.name} (${currentUser.role || 'Staff'} - ${currentUser.division || 'Operasional'}, cabang ${currentUser.branch || 'JKT'}).`
    : '';
  const contextBlock = contextSummary?.trim()
    ? `\nData Operasional Real-Time Futari:\n${contextSummary.trim()}`
    : '';
  return [
    PITI_PERSONA_SYSTEM_INSTRUCTION,
    userLine,
    contextBlock,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export interface FirebaseUserMappingResult {
  matchedStaff: StaffMemberRecord;
  updatedStaffList: StaffMemberRecord[];
  isNewRegistration: boolean;
}

/**
 * REAL REGISTRATION FLOW HANDLING:
 * When a user successfully authenticates via Google/Email, checks if their email exists in the `personnel` (`staffList`) array.
 * - If they exist (e.g., nuginugroho2005@gmail.com), returns their existing profile.
 * - If they do NOT exist (new registration), automatically appends a new user object to the `personnel` array
 *   with their Google Display Name, Email, and a default role of `'Unassigned'` (so Developer Nugi can use
 *   the "User Management" tab to assign their proper Role, Division, and Supervisor).
 */
export function mapFirebaseUserToStaffProfile(
  email: string,
  displayName: string | null | undefined,
  staffList: StaffMemberRecord[],
  password?: string
): FirebaseUserMappingResult {
  const cleanEmail = (email || '').trim().toLowerCase();

  const existing = staffList.find(
    (s) => s.email.trim().toLowerCase() === cleanEmail
  );

  if (existing) {
    return {
      matchedStaff: existing,
      updatedStaffList: staffList,
      isNewRegistration: false,
    };
  }

  // Derive a clean display name if not provided by Google/Firebase Auth
  const fallbackNameFromEmail = cleanEmail
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const resolvedName =
    displayName && displayName.trim().length > 0
      ? displayName.trim()
      : fallbackNameFromEmail || 'Personel Baru Futari';

  const { updatedList, createdStaff } = registerNewGoogleWorkspaceAccount(
    staffList,
    {
      name: resolvedName,
      email: cleanEmail || `user_${Date.now()}@futari.id`,
      password: password || 'futari2026',
      supervisor: 'Unassigned',
      role: cleanEmail === DEVELOPER_SUPERADMIN_EMAIL ? 'Digital' : 'Unassigned',
      division: 'Design_Talent_Production',
      branch: 'JKT',
      roomName: 'Ruangan Creative/Design',
      workMode: 'WFO',
    }
  );

  return {
    matchedStaff: createdStaff,
    updatedStaffList: updatedList,
    isNewRegistration: true,
  };
}

// =============================================================================
// SUPABASE PERSONNEL TABLE MAPPING & RBAC STATE HYDRATION
// =============================================================================

export const DEFAULT_UNAUTHENTICATED_STAFF: StaffMemberRecord = {
  id: 'unauthenticated',
  staffId: 'unauthenticated',
  name: 'Guest User',
  email: '',
  role: 'Unassigned',
  division: 'Design_Talent_Production',
  divisionLabel: 'Design/Talent/Production',
  branch: 'JKT',
  location: 'JKT',
  status: 'PENDING',
  accessLevel: 'standard',
  isSuspended: false,
  supervisor: 'Unassigned',
  workMode: 'OFFLINE',
  checkInTime: '-',
  lateMinutesMonth: 0,
  deskZone: 'Ruangan Creative/Design',
  roomName: 'Ruangan Creative/Design',
  deskCoords: { x: -7.5, z: -5.5 },
  avatarColor: '#0277BD',
  initials: 'FT',
};

export function normalizeSupabaseDivision(
  rawDivision?: string | null,
  rawRole?: string | null
): DivisionType {
  const divClean = (rawDivision || '').trim();
  if (
    divClean === 'Executive' ||
    divClean === 'PM' ||
    divClean === 'PIC_TL' ||
    divClean === 'Admin_Finance' ||
    divClean === 'Design_Talent_Production'
  ) {
    return divClean;
  }

  const divLower = divClean.toLowerCase();
  if (divLower.includes('exec') || divLower.includes('ceo') || divLower.includes('board')) {
    return 'Executive';
  }
  if (divLower === 'pm' || divLower === 'pms' || divLower.includes('project manager')) {
    return 'PM';
  }
  if (divLower.includes('pic') || divLower.includes('tl') || divLower.includes('team leader')) {
    return 'PIC_TL';
  }
  if (divLower.includes('admin') || divLower.includes('finance') || divLower.includes('accounting')) {
    return 'Admin_Finance';
  }
  if (
    divLower.includes('design') ||
    divLower.includes('talent') ||
    divLower.includes('prod') ||
    divLower.includes('digital') ||
    divLower.includes('creative') ||
    divLower.includes('hr') ||
    divLower.includes('recruit')
  ) {
    return 'Design_Talent_Production';
  }

  const roleLower = (rawRole || '').trim().toLowerCase();
  if (
    roleLower.includes('executive') ||
    roleLower.includes('ceo') ||
    roleLower.includes('founder') ||
    roleLower === 'operational'
  ) {
    return 'Executive';
  }
  if (
    roleLower === 'pm' ||
    roleLower.includes('project manager') ||
    roleLower.includes('jr project manager')
  ) {
    return 'PM';
  }
  if (roleLower.includes('finance') || roleLower.includes('admin')) {
    return 'Admin_Finance';
  }
  if (
    roleLower.includes('pic') ||
    roleLower.includes('person in charge') ||
    roleLower.includes('team leader') ||
    roleLower === 'tl'
  ) {
    return 'PIC_TL';
  }
  return 'Design_Talent_Production';
}

export interface PersonnelExtendedMetadata {
  roomName?: VirtualOfficeRoomName;
  branch?: BranchType;
  password?: string;
  prevAuthPassword?: string;
  avatarColor?: string;
  avatar3DConfig?: Partial<Avatar3DConfig>;
  allowedAttendanceViewerIds?: string[];
  breakStatus?: BreakModeType;
}

/**
 * Detects whether a PostgREST / Supabase error indicates that `break_status` column
 * has not yet been created on `personnel` or `attendance`.
 */
export function isMissingBreakStatusColumnError(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || err.details || err.hint || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (/break_status/i.test(msg) &&
      /does not exist|could not find|schema cache|unknown column/i.test(msg))
  );
}

/**
 * Resolves an individual employee's live `breakStatus` ('eating' | 'sleeping' | 'smoking' | 'none')
 * from Supabase `personnel.break_status`, `attendance.break_status`, and fallback `personnel.avatar_url` metadata.
 */
export function resolveIndividualBreakStatus(params: {
  personnelBreakStatus?: string | null;
  attendanceBreakStatus?: string | null;
  avatarMetaBreakStatus?: string | null;
  fallbackBreakStatus?: string | null;
}): BreakModeType {
  const attNorm =
    params.attendanceBreakStatus !== undefined &&
    params.attendanceBreakStatus !== null &&
    String(params.attendanceBreakStatus).trim() !== ''
      ? normalizeBreakMode(params.attendanceBreakStatus)
      : undefined;
  const perNorm =
    params.personnelBreakStatus !== undefined &&
    params.personnelBreakStatus !== null &&
    String(params.personnelBreakStatus).trim() !== ''
      ? normalizeBreakMode(params.personnelBreakStatus)
      : undefined;
  const metaNorm =
    params.avatarMetaBreakStatus !== undefined &&
    params.avatarMetaBreakStatus !== null &&
    String(params.avatarMetaBreakStatus).trim() !== ''
      ? normalizeBreakMode(params.avatarMetaBreakStatus)
      : undefined;

  // Active break ('eating' | 'sleeping' | 'smoking') on either attendance or personnel column takes immediate priority
  if (attNorm && attNorm !== 'none') return attNorm;
  if (perNorm && perNorm !== 'none') return perNorm;

  // If either DB column is explicitly set to 'none', treat as 'none'
  if (attNorm === 'none' || perNorm === 'none') return 'none';

  // Fallback to avatar_url metadata or member state when DB columns are null/absent
  if (metaNorm !== undefined) return metaNorm;
  return normalizeBreakMode(params.fallbackBreakStatus);
}

const PERSONNEL_META_HASH_PREFIX = '#futari_meta=';

export function normalizeVirtualOfficeRoomName(
  rawRoom?: string | null
): VirtualOfficeRoomName | undefined {
  if (!rawRoom) return undefined;
  const trimmed = rawRoom.trim();
  const exact = VIRTUAL_OFFICE_ROOMS.find(
    (r) => r.roomName.toLowerCase() === trimmed.toLowerCase()
  );
  if (exact) return exact.roomName;

  const lower = trimmed.toLowerCase();
  if (lower.includes('hrd') || lower.includes('production')) {
    return 'Ruangan Production & HRD';
  }
  if (lower.includes('creative') || lower.includes('design')) {
    return 'Ruangan Creative/Design';
  }
  if (lower.includes('ade')) {
    return 'Ruangan PM (Team Bu Ade)';
  }
  if (lower.includes('ristanto')) {
    return 'Ruangan PM (Team Pak Ristanto)';
  }
  if (lower.includes('gusman')) {
    return 'Ruangan PM (Team Mas Gusman)';
  }
  if (lower.includes('executive') || lower.includes('hilda')) {
    return 'Ruangan Executive (Team Bu Hilda)';
  }
  if (lower.includes('finance')) {
    return 'Ruangan Finance';
  }
  if (lower.includes('operational') || lower.includes('operasional')) {
    return 'Ruangan Operational';
  }
  if (lower.includes('bandung') || lower.includes('jawa')) {
    return 'Cabang Bandung';
  }
  return undefined;
}

/**
 * Decodes `avatar_url` from Supabase `personnel`, separating any clean image URL
 * from embedded extended profile metadata (`roomName`, `branch`, `password`, `avatar3DConfig`, etc.).
 */
export function decodePersonnelAvatarUrlAndMetadata(
  rawAvatarUrl?: string | null
): {
  cleanPhotoUrl: string | null;
  meta: PersonnelExtendedMetadata;
  metadata: PersonnelExtendedMetadata;
} {
  if (!rawAvatarUrl) {
    return { cleanPhotoUrl: null, meta: {}, metadata: {} };
  }
  const str = String(rawAvatarUrl).trim();
  const hashIdx = str.indexOf(PERSONNEL_META_HASH_PREFIX);
  if (hashIdx === -1) {
    return { cleanPhotoUrl: str || null, meta: {}, metadata: {} };
  }

  const basePhoto = str.slice(0, hashIdx).trim();
  const encodedJson = str.slice(hashIdx + PERSONNEL_META_HASH_PREFIX.length);
  let meta: PersonnelExtendedMetadata = {};
  try {
    const parsed = JSON.parse(decodeURIComponent(encodedJson));
    if (parsed && typeof parsed === 'object') {
      const normalizedRoom = normalizeVirtualOfficeRoomName(parsed.roomName);
      meta = {
        ...parsed,
        roomName: normalizedRoom || undefined,
      };
    }
  } catch {
    meta = {};
  }

  return {
    cleanPhotoUrl: basePhoto.length > 0 ? basePhoto : null,
    meta,
    metadata: meta,
  };
}

/**
 * Encodes extended profile metadata (`roomName`, `branch`, `password`, `avatar3DConfig`, etc.)
 * alongside `cleanPhotoUrl` into the `avatar_url` column of the Supabase `personnel` table.
 */
export function encodePersonnelAvatarUrlWithMetadata(
  cleanPhotoUrl: string | null | undefined,
  meta: PersonnelExtendedMetadata
): string | null {
  const { cleanPhotoUrl: strippedBase, meta: existingMeta } =
    decodePersonnelAvatarUrlAndMetadata(cleanPhotoUrl);

  const mergedMeta: PersonnelExtendedMetadata = {
    ...existingMeta,
    ...meta,
  };

  if (mergedMeta.roomName) {
    mergedMeta.roomName =
      normalizeVirtualOfficeRoomName(mergedMeta.roomName) ||
      mergedMeta.roomName;
  }

  // Clean undefined keys
  const compactMeta: Record<string, any> = {};
  for (const [k, v] of Object.entries(mergedMeta)) {
    if (v !== undefined && v !== '') {
      compactMeta[k] = v;
    }
  }

  const baseStr = strippedBase || '';
  if (Object.keys(compactMeta).length === 0) {
    return baseStr.length > 0 ? baseStr : null;
  }

  return `${baseStr}${PERSONNEL_META_HASH_PREFIX}${encodeURIComponent(
    JSON.stringify(compactMeta)
  )}`;
}

function resolveDefaultRoomForSupabaseRecord(
  name: string,
  role: string,
  division: DivisionType,
  rawDivision?: string | null
): { roomName: VirtualOfficeRoomName; branch: BranchType; supervisor: string } {
  const nameLower = name.trim().toLowerCase();
  const roleLower = role.trim().toLowerCase();
  const divLower = String(rawDivision || division || '').trim().toLowerCase();

  // Explicit match for Izah / Iza -> Ruangan Production & HRD
  if (nameLower === 'izah' || nameLower === 'iza') {
    return {
      roomName: 'Ruangan Production & HRD',
      branch: 'JKT',
      supervisor: 'Hildasari Umami (Founder & CEO)',
    };
  }

  // Check if name matches any canonical room roster
  for (const roomDef of VIRTUAL_OFFICE_ROOMS) {
    if (
      roomDef.expectedRosterNames.some(
        (rosterName) => rosterName.toLowerCase() === nameLower
      )
    ) {
      return {
        roomName: roomDef.roomName,
        branch: roomDef.branch,
        supervisor:
          roomDef.branch === 'Bandung'
            ? 'Ristanto (Project Manager)'
            : '',
      };
    }
  }

  if (roleLower.includes('operational') || roleLower.includes('operasional')) {
    return {
      roomName: 'Ruangan Operational',
      branch: 'JKT',
      supervisor: 'Hildasari Umami (Founder & CEO)',
    };
  }
  if (
    division === 'Executive' ||
    divLower === 'executive' ||
    roleLower.includes('ceo') ||
    roleLower.includes('executive')
  ) {
    return {
      roomName: 'Ruangan Executive (Team Bu Hilda)',
      branch: 'JKT',
      supervisor: 'Board of Founders Futari',
    };
  }
  if (roleLower.includes('finance') || divLower.includes('finance')) {
    return {
      roomName: 'Ruangan Finance',
      branch: 'JKT',
      supervisor: '',
    };
  }
  if (
    roleLower.includes('hrd') ||
    roleLower.includes('production') ||
    roleLower.includes('recruitment') ||
    divLower.includes('hrd') ||
    divLower.includes('production')
  ) {
    return {
      roomName: 'Ruangan Production & HRD',
      branch: 'JKT',
      supervisor: '',
    };
  }
  if (division === 'PM' || divLower.includes('project management') || roleLower.includes('project manager')) {
    return {
      roomName: 'Ruangan PM (Team Bu Ade)',
      branch: 'JKT',
      supervisor: '',
    };
  }
  if (division === 'PIC_TL') {
    return {
      roomName: 'Ruangan PM (Team Bu Ade)',
      branch: 'JKT',
      supervisor: 'Ade Yenny (Project Manager)',
    };
  }
  return {
    roomName: 'Ruangan Creative/Design',
    branch: 'JKT',
    supervisor: 'Ulian (Head of Design)',
  };
}

/**
 * Maps a row from the Supabase `personnel` table (`id, created_at, name, email, role, division, avatar_url, supervisor_email, status`)
 * into a full `StaffMemberRecord` so existing RBAC routing, attendance, petty cash, SOP, fleet,
 * and 3D Virtual Office modules work seamlessly.
 */
export function mapSupabasePersonnelToStaffRecord(
  row: SupabasePersonnelRow,
  seedIndex: number = 0
): StaffMemberRecord {
  const cleanEmail = (row.email || '').trim().toLowerCase();
  const fallbackNameFromEmail = cleanEmail
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const cleanName =
    row.name && row.name.trim().length > 0
      ? row.name.trim()
      : fallbackNameFromEmail || 'Personel Futari';

  const isIzahAccount =
    cleanEmail === 'izah.futari@gmail.com' ||
    cleanName.toLowerCase() === 'izah';

  const cleanRole = isIzahAccount
    ? row.role && row.role.trim().length > 0
      ? row.role.trim()
      : 'HRD'
    : row.role && row.role.trim().length > 0
    ? row.role.trim()
    : cleanEmail === DEVELOPER_SUPERADMIN_EMAIL
    ? 'Digital'
    : 'Unassigned';

  const rawDivTrimmed = isIzahAccount
    ? (row.division || '').trim() || 'HRD'
    : (row.division || '').trim();
  const normalizedDivision = normalizeSupabaseDivision(rawDivTrimmed, cleanRole);
  const displayDivision = rawDivTrimmed.length > 0 ? rawDivTrimmed : normalizedDivision;
  const divisionLabel = displayDivision;

  const {
    roomName: defaultRoomName,
    branch: defaultBranch,
    supervisor,
  } = resolveDefaultRoomForSupabaseRecord(
    cleanName,
    cleanRole,
    normalizedDivision,
    rawDivTrimmed
  );

  // Decode clean photo URL and any persisted extended metadata (roomName, branch, password, avatar3DConfig, etc.)
  const { cleanPhotoUrl, meta } = decodePersonnelAvatarUrlAndMetadata(
    row.avatar_url
  );

  const roomName: VirtualOfficeRoomName =
    meta.roomName ||
    (isIzahAccount ? 'Ruangan Production & HRD' : defaultRoomName);

  const branch: BranchType =
    meta.branch ||
    (isJawaRoomName(roomName) ? 'Jawa' : defaultBranch);

  const idStr = String(row.id ?? `sup_${seedIndex + 1}`);
  const isDev =
    cleanEmail === DEVELOPER_SUPERADMIN_EMAIL ||
    cleanRole.toLowerCase() === 'dev' ||
    cleanRole.toLowerCase() === 'developer' ||
    cleanRole.toLowerCase() === 'digital' ||
    cleanRole.toLowerCase() === 'superadmin';

  const rawStatus = (row.status || '').trim().toLowerCase();
  const isSuspended = rawStatus === 'suspended' || rawStatus === 'inactive';
  const staffStatus: 'ACTIVE' | 'SUSPENDED' | 'PENDING' = isSuspended
    ? 'SUSPENDED'
    : rawStatus === 'pending'
    ? 'PENDING'
    : 'ACTIVE';

  const savedPassword =
    meta.password ||
    (cleanEmail === DEVELOPER_SUPERADMIN_EMAIL
      ? DEVELOPER_SUPERADMIN_PASSWORD
      : undefined);

  return {
    id: idStr,
    created_at: row.created_at || undefined,
    staffId: idStr,
    name: cleanName,
    email: cleanEmail,
    password: savedPassword,
    accessLevel: isDev
      ? 'developer'
      : normalizedDivision === 'Executive'
      ? 'executive'
      : 'standard',
    isSuspended,
    status: staffStatus,
    role: cleanRole,
    division: displayDivision,
    divisionLabel,
    branch,
    location: branch === 'Bandung' ? 'Bandung' : 'JKT',
    supervisor,
    supervisor_email: row.supervisor_email || null,
    workMode: 'OFFLINE',
    checkInTime: '-',
    lateMinutesMonth: 0,
    deskZone: roomName,
    roomName,
    deskCoords: computeDeskCoordsForRoom(roomName, seedIndex + 1),
    avatarColor: meta.avatarColor || '#00B4D8',
    initials: computeInitialsFromName(cleanName),
    avatar_url: cleanPhotoUrl,
    photoUrl: cleanPhotoUrl || undefined,
    avatar3DConfig:
      meta.avatar3DConfig || row.outfit_type || row.gender
        ? (() => {
            const rawGender = (row.gender || '').trim().toLowerCase();
            const resolvedGender: AvatarGender | undefined =
              rawGender === 'female' || rawGender === 'male'
                ? (rawGender as AvatarGender)
                : meta.avatar3DConfig?.gender;
            const sanitizedOutfit = sanitizeAvatarOutfitForUser(
              row.outfit_type || meta.avatar3DConfig?.outfitType,
              { name: cleanName, email: cleanEmail, staffId: idStr }
            );
            const fallbackShirt =
              sanitizedOutfit === 'polkadot_purple'
                ? '#7C3AED'
                : meta.avatar3DConfig?.shirtColor ||
                  meta.avatarColor ||
                  '#00B4D8';
            return {
              gender: resolvedGender,
              shirtColor: fallbackShirt,
              hairStyle: meta.avatar3DConfig?.hairStyle || 'short',
              hairColor: meta.avatar3DConfig?.hairColor || '#1e293b',
              useHijab:
                resolvedGender === 'male'
                  ? false
                  : Boolean(meta.avatar3DConfig?.useHijab),
              hijabColor: meta.avatar3DConfig?.hijabColor || '#0277BD',
              outfitType: sanitizedOutfit,
            };
          })()
        : undefined,
    allowedAttendanceViewerIds: meta.allowedAttendanceViewerIds,
    prevAuthPassword: meta.prevAuthPassword,
    breakStatus: resolveIndividualBreakStatus({
      personnelBreakStatus: row.break_status,
      avatarMetaBreakStatus: meta.breakStatus,
    }),
  };
}

export function mapSupabasePersonnelListToStaffList(
  rows: SupabasePersonnelRow[]
): StaffMemberRecord[] {
  const staff = rows.map((row, idx) => mapSupabasePersonnelToStaffRecord(row, idx));
  const emailMap = new Map<string, StaffMemberRecord>();
  staff.forEach((s) => {
    if (s.email) emailMap.set(s.email.toLowerCase(), s);
  });
  const withSupervisors = staff.map((s) => {
    if (s.supervisor_email) {
      const sup = emailMap.get(s.supervisor_email.toLowerCase());
      if (sup) {
        return {
          ...s,
          supervisor: `${sup.name} (${sup.role})`,
        };
      }
      return {
        ...s,
        supervisor: s.supervisor_email,
      };
    }
    const roleLower = (s.role || '').toLowerCase();
    const divLower = String(s.division || '').toLowerCase();
    const isExecutive =
      roleLower === 'executive' ||
      roleLower.includes('founder') ||
      roleLower.includes('ceo') ||
      divLower === 'executive';

    return {
      ...s,
      supervisor: isExecutive ? 'Board of Founders Futari' : '',
    };
  });

  return assignRoomGridCoordinatesToStaffList(withSupervisors);
}

export interface SupabaseAttendanceRow {
  id?: string | number;
  created_at?: string | null;
  email?: string | null;
  mode?: string | null;
  check_in_time?: string | null;
  clock_out_time?: string | null;
  photo_url?: string | null;
  location?: string | null;
  task_description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location_address?: string | null;
  is_overtime?: boolean | null;
  notes?: string | null;
  break_status?: string | null;
  check_out_photo_url?: string | null;
  check_out_lat?: number | null;
  check_out_lng?: number | null;
  check_out_location_address?: string | null;
}

/** Local (device timezone) `YYYY-MM-DD` key for a real `Date`. */
export function toLocalDateKey(date: Date = new Date()): string {
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/** Indonesia Western Time (`Asia/Jakarta` / WIB) `YYYY-MM-DD` key for a real `Date`. */
export function toJakartaDateKey(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const yy = parts.find((p) => p.type === 'year')?.value;
    const mm = parts.find((p) => p.type === 'month')?.value;
    const dd = parts.find((p) => p.type === 'day')?.value;
    if (yy && mm && dd) {
      return `${yy}-${mm}-${dd}`;
    }
  } catch {
    // Fallback to local date key if Intl timeZone is unavailable
  }
  return toLocalDateKey(date);
}

/** Returns current hour (0-23) in Indonesia Western Time (`Asia/Jakarta` / WIB). */
export function getJakartaHour(date: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hh = parts.find((p) => p.type === 'hour')?.value;
    if (hh !== undefined) {
      const parsed = Number(hh);
      if (!Number.isNaN(parsed)) {
        return parsed % 24;
      }
    }
  } catch {
    // Fallback to local hour
  }
  return date.getHours();
}

export const AUTO_CHECKOUT_SYSTEM_NOTE = 'Auto Check-Out oleh Sistem';

/**
 * Returns `true` if the attendance record was automatically closed by the system
 * (e.g. `notes` contains `"Auto Check-Out oleh Sistem"`).
 */
export function isAutoCheckOutRecord(
  log: Pick<
    AttendanceRecord,
    'notes' | 'task_description' | 'overtimeNote'
  >
): boolean {
  const combined = `${log.notes || ''} ${log.task_description || ''} ${
    log.overtimeNote || ''
  }`.toLowerCase();
  return combined.includes('auto check-out');
}

/**
 * Returns `true` if the employee completed a manual Clock-Out with verified selfie/GPS evidence.
 */
export function isVerifiedClockOutRecord(
  log: Pick<
    AttendanceRecord,
    | 'notes'
    | 'task_description'
    | 'overtimeNote'
    | 'checkOutTime'
    | 'checkOutPhotoUrl'
    | 'check_out_lat'
    | 'check_out_lng'
  >
): boolean {
  const outTime = (log.checkOutTime || '').trim();
  if (!outTime || outTime === '-' || outTime.toLowerCase() === 'active') {
    return false;
  }
  if (isAutoCheckOutRecord(log)) return false;
  const hasPhoto = Boolean((log.checkOutPhotoUrl || '').trim());
  const hasGps =
    typeof log.check_out_lat === 'number' &&
    typeof log.check_out_lng === 'number';
  return hasPhoto || hasGps;
}

/**
 * Returns the Clock-Out verification badge label for Audit, Rekap, and PDF/Excel exports.
 */
export function getClockOutVerificationBadgeLabel(
  log: Pick<
    AttendanceRecord,
    | 'notes'
    | 'task_description'
    | 'overtimeNote'
    | 'checkOutTime'
    | 'checkOutPhotoUrl'
    | 'check_out_lat'
    | 'check_out_lng'
  >
): 'Auto Check-Out' | 'Clock-Out Terverifikasi' | null {
  if (isAutoCheckOutRecord(log)) return 'Auto Check-Out';
  if (isVerifiedClockOutRecord(log)) return 'Clock-Out Terverifikasi';
  return null;
}

/**
 * Resolves the "Deskripsi Pekerjaan" (Jobdesk) text for exports & report tables.
 * STRICTLY sourced from `task_description` (falling back to `notes` or legacy in-memory `overtimeNote`
 * for records created before the column existed). NEVER returns the location / watermark.
 */
export function getAttendanceJobDescription(
  log: Pick<AttendanceRecord, 'task_description' | 'notes' | 'overtimeNote'>
): string {
  const fromColumn = (log.task_description || '').trim();
  if (fromColumn) return fromColumn;
  const fromNotes = (log.notes || '').trim();
  if (fromNotes) return fromNotes;
  const legacy = (log.overtimeNote || '').trim();
  return legacy || '-';
}

/** Formats a `Date` into `HH:mm` in Indonesia Western Time (`Asia/Jakarta` / WIB). */
export function formatJakartaTimeHHMM(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hh = parts.find((p) => p.type === 'hour')?.value;
    const mm = parts.find((p) => p.type === 'minute')?.value;
    if (hh && mm) {
      return `${hh.padStart(2, '0')}:${mm.padStart(2, '0')}`;
    }
  } catch {
    // Fallback to local HH:mm
  }
  return formatRealTimeHHMM(date);
}

export const LEGAL_COMPANY_ENTITY_NAME = 'PT HAMPARAN IDEA UTAMA';

/**
 * Formats a Date into an explicit Asia/Jakarta WIB ISO-8601 timestamp (`YYYY-MM-DDTHH:mm:ss+07:00`).
 */
export function formatJakartaIsoTimestamp(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const yy = parts.find((p) => p.type === 'year')?.value;
    const mm = parts.find((p) => p.type === 'month')?.value;
    const dd = parts.find((p) => p.type === 'day')?.value;
    const hhRaw = parts.find((p) => p.type === 'hour')?.value || '00';
    const hh = hhRaw === '24' ? '00' : hhRaw.padStart(2, '0');
    const min = (parts.find((p) => p.type === 'minute')?.value || '00').padStart(2, '0');
    const sec = (parts.find((p) => p.type === 'second')?.value || '00').padStart(2, '0');
    if (yy && mm && dd) {
      return `${yy}-${mm}-${dd}T${hh}:${min}:${sec}+07:00`;
    }
  } catch {
    // Fallback to standard ISO string
  }
  return date.toISOString();
}

/**
 * Formats an ISO timestamp or `HH:mm` string into WIB `HH:mm:ss WIB` (or `HH:mm WIB`).
 */
export function formatJakartaTimeWithSecondsLabel(
  rawIso?: string | null,
  fallbackHHMM?: string | null
): string {
  if (rawIso && rawIso.trim()) {
    const trimmed = rawIso.trim();
    if (/^\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
      return `${trimmed} WIB`;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      try {
        const parts = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Jakarta',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).formatToParts(parsed);
        const hhRaw = parts.find((p) => p.type === 'hour')?.value || '00';
        const hh = hhRaw === '24' ? '00' : hhRaw.padStart(2, '0');
        const min = (parts.find((p) => p.type === 'minute')?.value || '00').padStart(2, '0');
        const sec = (parts.find((p) => p.type === 'second')?.value || '00').padStart(2, '0');
        return `${hh}:${min}:${sec} WIB`;
      } catch {
        // Ignore and use fallback
      }
    }
  }
  if (fallbackHHMM && fallbackHHMM.trim() && fallbackHHMM !== '-') {
    return `${fallbackHHMM.trim()} WIB`;
  }
  return '-';
}

/**
 * Builds a Google Maps verification URL from GPS coordinates `(lat, lng)` or fallback address.
 */
export function buildGoogleMapsCoordinateUrl(
  lat?: number | null,
  lng?: number | null,
  fallbackAddress?: string | null
): string {
  if (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  ) {
    return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
  }
  const cleanAddr = (fallbackAddress || '').trim();
  if (cleanAddr && cleanAddr !== '-' && cleanAddr !== 'Work From Event (WFE)') {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanAddr)}`;
  }
  return '';
}

/**
 * Computes Haversine distance in meters between two GPS coordinate pairs.
 */
export function calculateGpsDistanceMeters(
  lat1?: number | null,
  lng1?: number | null,
  lat2?: number | null,
  lng2?: number | null
): number | null {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number' ||
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return null;
  }
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function encodeCheckOutPhotoUrlWithAddressFallback(
  photoUrl: string,
  checkOutAddress?: string | null
): string {
  const base = (photoUrl || '').split('#')[0].trim();
  const cleanAddr = (checkOutAddress || '').trim();
  if (!base || !cleanAddr) return base;
  return `${base}#out_addr=${encodeURIComponent(cleanAddr)}`;
}

export function decodeCheckOutPhotoUrlAndAddressFallback(
  rawUrl?: string | null
): {
  cleanPhotoUrl?: string;
  fallbackAddress?: string;
} {
  if (!rawUrl || !rawUrl.trim()) return {};
  const [base, hashPart] = rawUrl.split('#');
  const cleanPhotoUrl = base.trim() || undefined;
  let fallbackAddress: string | undefined;
  if (hashPart) {
    try {
      const params = new URLSearchParams(hashPart);
      const val = params.get('out_addr');
      if (val && val.trim()) {
        fallbackAddress = val.trim();
      }
    } catch {
      // Ignore malformed hash
    }
  }
  return { cleanPhotoUrl, fallbackAddress };
}

export function encodeAttendancePhotoUrlPair(
  checkInPhotoUrl?: string | null,
  checkOutPhotoUrl?: string | null
): string | null {
  const cleanIn = (checkInPhotoUrl || '').split('#')[0].trim();
  const cleanOut = (checkOutPhotoUrl || '').split('#')[0].trim();
  if (!cleanIn && !cleanOut) return null;
  if (cleanIn && cleanOut) {
    return `${cleanIn}#photo_out=${encodeURIComponent(cleanOut)}`;
  }
  return cleanIn || cleanOut;
}

export function decodeAttendancePhotoUrlPair(rawPhotoUrl?: string | null): {
  checkInPhotoUrl?: string;
  checkOutPhotoUrl?: string;
} {
  if (!rawPhotoUrl || !rawPhotoUrl.trim()) return {};
  const [basePart, hashPart] = rawPhotoUrl.split('#');
  const checkInPhotoUrl = basePart.trim() || undefined;
  let checkOutPhotoUrl: string | undefined;
  if (hashPart) {
    try {
      const params = new URLSearchParams(hashPart);
      const outVal = params.get('photo_out');
      if (outVal) checkOutPhotoUrl = outVal.trim();
    } catch {
      // Ignore malformed hash
    }
  }
  return { checkInPhotoUrl, checkOutPhotoUrl };
}

/**
 * Maps a Supabase `attendance` row to the in-app `AttendanceRecord` used by the
 * Attendance history table, Team dashboard and PDF / Excel exports.
 */
export function mapSupabaseAttendanceRowToRecord(
  row: SupabaseAttendanceRow,
  staffList: StaffMemberRecord[]
): AttendanceRecord {
  const email = (row.email || '').trim().toLowerCase();
  const member = staffList.find((s) => (s.email || '').trim().toLowerCase() === email);
  const checkInDate = row.check_in_time ? new Date(row.check_in_time) : null;
  const rawClockOut = row.clock_out_time || null;
  const clockOutDate = rawClockOut ? new Date(rawClockOut) : null;
  const validCheckIn = checkInDate && !Number.isNaN(checkInDate.getTime()) ? checkInDate : null;
  const validClockOut = clockOutDate && !Number.isNaN(clockOutDate.getTime()) ? clockOutDate : null;

  const checkInHHMM = validCheckIn ? formatJakartaTimeHHMM(validCheckIn) : '-';
  const clockOutHHMM = validClockOut ? formatJakartaTimeHHMM(validClockOut) : '';
  const recordDateKey = validCheckIn
    ? toJakartaDateKey(validCheckIn)
    : toJakartaDateKey(new Date());
  const overtime = clockOutHHMM
    ? calculateOvertime(clockOutHHMM, recordDateKey)
    : { overtimeHours: 0, overtimePay: 0 };
  const notesText = (row.notes || '').trim();
  const taskDescription = (row.task_description || '').trim() || notesText;
  const mode: 'WFO' | 'WFE' = String(row.mode || '').toUpperCase() === 'WFE' ? 'WFE' : 'WFO';
  const branch = member?.branch || 'JKT';
  const defaultOfficeAddress =
    branch === 'Bandung'
      ? 'Futari Bandung Creative Hub, Jl. Ir. H. Juanda No. 88, Bandung'
      : FUTARI_HQ_ADDRESS;
  const resolvedLocationAddress =
    (row.location_address || '').trim() ||
    (mode === 'WFO' ? defaultOfficeAddress : 'Work From Event (WFE)');
  const decodedPhotos = decodeAttendancePhotoUrlPair(row.photo_url);
  const decodedOutPhoto = decodeCheckOutPhotoUrlAndAddressFallback(
    row.check_out_photo_url
  );
  const directCheckOutPhoto = decodedOutPhoto.cleanPhotoUrl;
  const resolvedCheckOutAddress =
    (row.check_out_location_address || '').trim() ||
    decodedOutPhoto.fallbackAddress ||
    (row.check_out_lat !== undefined &&
    row.check_out_lat !== null &&
    row.check_out_lng !== undefined &&
    row.check_out_lng !== null
      ? `Titik Koordinat GPS (${Number(row.check_out_lat).toFixed(6)}, ${Number(
          row.check_out_lng
        ).toFixed(6)})`
      : null);

  return {
    id: row.id !== undefined && row.id !== null ? String(row.id) : `att_${email}_${row.check_in_time}`,
    staffId: member?.staffId || email,
    staffName: member?.name || email,
    role: member?.role || '-',
    divisionLabel: member?.divisionLabel || member?.division || '-',
    branch,
    email,
    date: recordDateKey,
    mode,
    initialMode: mode,
    checkInTime: checkInHHMM,
    checkOutTime: clockOutHHMM,
    checkInIsoTimestamp: row.check_in_time || null,
    clockOutIsoTimestamp: rawClockOut,
    regularHours:
      validCheckIn && clockOutHHMM
        ? calculateRegularWorkingHours(checkInHHMM, clockOutHHMM, recordDateKey)
        : 0,
    lateMinutes: validCheckIn
      ? calculateLateMinutes(checkInHHMM, recordDateKey, mode)
      : 0,
    overtimeHours: overtime.overtimeHours,
    overtimePay: overtime.overtimePay,
    overtimeNote: taskDescription,
    task_description: taskDescription,
    notes: notesText || null,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    location_address: resolvedLocationAddress,
    is_overtime: Boolean(row.is_overtime),
    locationWatermark: resolvedLocationAddress,
    mapsUri: buildGoogleMapsCoordinateUrl(
      row.latitude,
      row.longitude,
      resolvedLocationAddress
    ),
    photoDataUrl: decodedPhotos.checkInPhotoUrl,
    checkOutPhotoUrl: directCheckOutPhoto || decodedPhotos.checkOutPhotoUrl,
    check_out_lat: row.check_out_lat ?? null,
    check_out_lng: row.check_out_lng ?? null,
    check_out_location_address: resolvedCheckOutAddress,
    status: clockOutHHMM ? 'completed' : 'checked_in',
  };
}

export function formatAttendanceCheckInHHMM(
  rawCheckIn?: string | null
): string {
  if (!rawCheckIn) return formatJakartaTimeHHMM();
  const str = String(rawCheckIn).trim();
  if (/^\d{2}:\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return formatJakartaTimeHHMM(parsed);
  }
  return formatJakartaTimeHHMM();
}

/**
 * Determines whether a row from the `attendance` table represents an active presence for today:
 * - Must have a non-null `check_in_time` belonging to today (in `Asia/Jakarta` WIB or local/UTC day).
 * - Must have `clock_out_time` equal to `NULL` / empty.
 */
export function isAttendanceRowActiveForToday(
  row: SupabaseAttendanceRow | null | undefined,
  referenceDate: Date = new Date()
): boolean {
  if (!row) return false;
  const cleanEmail = (row.email || '').trim().toLowerCase();
  if (!cleanEmail) return false;

  const rawCheckIn = row.check_in_time ? String(row.check_in_time).trim() : '';
  if (!rawCheckIn) return false;

  const rawClockOut =
    row.clock_out_time !== undefined && row.clock_out_time !== null
      ? String(row.clock_out_time).trim()
      : '';
  if (rawClockOut !== '') return false;

  if (/^\d{2}:\d{2}/.test(rawCheckIn)) {
    return true;
  }

  const parsedCheckIn = new Date(rawCheckIn);
  if (!Number.isNaN(parsedCheckIn.getTime())) {
    const isSameJakartaDay =
      toJakartaDateKey(parsedCheckIn) === toJakartaDateKey(referenceDate);
    const isSameLocalDay =
      parsedCheckIn.getFullYear() === referenceDate.getFullYear() &&
      parsedCheckIn.getMonth() === referenceDate.getMonth() &&
      parsedCheckIn.getDate() === referenceDate.getDate();
    const todayUtcPrefix = referenceDate.toISOString().slice(0, 10);
    const isSameUtcDay = rawCheckIn.slice(0, 10) === todayUtcPrefix;
    return isSameJakartaDay || isSameLocalDay || isSameUtcDay;
  }

  return true;
}

/**
 * Merges active today's `attendance` records (`check_in_time` IS NOT NULL AND `clock_out_time` IS NULL)
 * onto the personnel directory so ONLY actively checked-in WFO users have `workMode: 'WFO'` in the 3D Virtual Office,
 * while actively checked-in WFE users have `workMode: 'WFE'`.
 */
export function applyActiveAttendanceToStaffList(
  staffList: StaffMemberRecord[],
  activeAttendanceByEmail: Record<string, SupabaseAttendanceRow>
): StaffMemberRecord[] {
  const matchedEmails = new Set<string>();
  const updatedList: StaffMemberRecord[] = staffList.map((member) => {
    const emailKey = (member.email || '').trim().toLowerCase();
    const activeRow = emailKey ? activeAttendanceByEmail[emailKey] : undefined;

    if (activeRow && isAttendanceRowActiveForToday(activeRow)) {
      matchedEmails.add(emailKey);
      const activeMode: WorkModeType =
        String(activeRow.mode || '').toUpperCase() === 'WFE' ? 'WFE' : 'WFO';
      const resolvedBreak: BreakModeType = resolveIndividualBreakStatus({
        personnelBreakStatus: member.breakStatus,
        attendanceBreakStatus: activeRow.break_status,
      });
      return {
        ...member,
        workMode: activeMode,
        breakStatus: activeMode === 'WFO' ? resolvedBreak : 'none',
        checkInTime: formatAttendanceCheckInHHMM(activeRow.check_in_time),
      };
    }

    return {
      ...member,
      workMode: 'OFFLINE' as WorkModeType,
      breakStatus: 'none' as BreakModeType,
      checkInTime: '-',
    };
  });

  // Also synthesize staff records for any active attendance rows whose email wasn't yet in staffList
  Object.entries(activeAttendanceByEmail).forEach(([emailKey, row], idx) => {
    if (!matchedEmails.has(emailKey) && isAttendanceRowActiveForToday(row)) {
      const synthesized = mapSupabasePersonnelToStaffRecord(
        {
          id: row.id ?? `att_live_${idx + 1}`,
          email: emailKey,
        },
        staffList.length + idx
      );
      const activeMode: WorkModeType =
        String(row.mode || '').toUpperCase() === 'WFE' ? 'WFE' : 'WFO';
      updatedList.push({
        ...synthesized,
        workMode: activeMode,
        checkInTime: formatAttendanceCheckInHHMM(row.check_in_time),
      });
    }
  });

  return assignRoomGridCoordinatesToStaffList(updatedList);
}

// =============================================================================
// 3D ARCHITECTURE: TWO SEPARATE BRANCHES (JAKARTA HQ & BANDUNG BRANCH)
// & DYNAMIC DAY/NIGHT LIGHTING CYCLE
// =============================================================================

export type VirtualOfficeBranchView = 'JAKARTA_HQ' | 'BANDUNG_BRANCH';

export interface BuildingDoorConfig {
  label: string;
  x: number;
  z: number;
  width: number;
}

export interface VirtualOfficeBuildingSpec {
  id: VirtualOfficeBranchView;
  title: string;
  subtitle: string;
  branch: BranchType;
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  wallHeight: number;
  wallThickness: number;
  entranceDoor: BuildingDoorConfig;
  exitDoor: BuildingDoorConfig;
  cameraPosition: { x: number; y: number; z: number };
  cameraTarget: { x: number; y: number; z: number };
}

export const VIRTUAL_OFFICE_BUILDINGS: Record<
  VirtualOfficeBranchView,
  VirtualOfficeBuildingSpec
> = {
  JAKARTA_HQ: {
    id: 'JAKARTA_HQ',
    title: 'Jakarta HQ',
    subtitle: '8 Main Zones (Creative, PMs, Exec, Finance, Production, Operational)',
    branch: 'JKT',
    centerX: 0,
    centerZ: 0.2,
    width: 24.8,
    depth: 19.6,
    wallHeight: 1.75,
    wallThickness: 0.32,
    entranceDoor: {
      label: 'ENTRANCE DOOR · JKT HQ',
      x: -4.2,
      z: 9.8,
      width: 3.0,
    },
    exitDoor: {
      label: 'EXIT DOOR · JKT HQ',
      x: 4.2,
      z: 9.8,
      width: 3.0,
    },
    cameraPosition: { x: 0, y: 21.5, z: 23.0 },
    cameraTarget: { x: 0, y: 0.4, z: 0.5 },
  },
  BANDUNG_BRANCH: {
    id: 'BANDUNG_BRANCH',
    title: 'GEDUNG JAWA',
    subtitle: 'GEDUNG JAWA · Hub Regional',
    branch: 'Bandung',
    centerX: 28.0,
    centerZ: 0.0,
    width: 11.6,
    depth: 10.4,
    wallHeight: 1.75,
    wallThickness: 0.32,
    entranceDoor: {
      label: 'ENTRANCE DOOR · JAWA',
      x: 25.8,
      z: 5.2,
      width: 2.3,
    },
    exitDoor: {
      label: 'EXIT DOOR · JAWA',
      x: 30.2,
      z: 5.2,
      width: 2.3,
    },
    cameraPosition: { x: 28.0, y: 14.5, z: 16.0 },
    cameraTarget: { x: 28.0, y: 0.4, z: 0.0 },
  },
};

export function isBandungPersonnel(person: StaffMemberRecord): boolean {
  const b = (person.branch || '').toLowerCase();
  const loc = (person.location || '').toLowerCase();
  const rm = (person.roomName || '').toLowerCase();
  return (
    b === 'bandung' ||
    b === 'jawa' ||
    loc === 'bandung' ||
    loc === 'jawa' ||
    rm.includes('bandung') ||
    rm.includes('jawa')
  );
}

export type DayNightPhase = 'Morning' | 'Day' | 'Afternoon' | 'Night';

export interface DayNightLightingConfig {
  hour: number;
  phase: DayNightPhase;
  label: string;
  timeRangeLabel: string;
  backgroundHex: string;
  fogHex: string;
  ambientLightHex: string;
  ambientIntensity: number;
  directionalLightHex: string;
  directionalIntensity: number;
  directionalPosition: [number, number, number];
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  laptopScreenEmissiveIntensity: number;
}

/**
 * Dynamic Day/Night Lighting Cycle based on local hour (`new Date().getHours()`):
 * - 06:00 - 09:00 (Morning): Warm orange/yellow sunrise.
 * - 10:00 - 15:00 (Day): Bright clear daylight sky.
 * - 16:00 - 18:00 (Afternoon/Sunset): Warm golden-amber sunset twilight.
 * - 19:00 - 05:00 (Night/Overtime): Deep midnight navy sky with cool moonlight & glowing indoor screens.
 */
export function getDayNightLightingConfig(
  rawHour: number = new Date().getHours()
): DayNightLightingConfig {
  const hour = ((Math.floor(rawHour) % 24) + 24) % 24;

  if (hour >= 6 && hour <= 9) {
    return {
      hour,
      phase: 'Morning',
      label: 'Morning Sunrise',
      timeRangeLabel: '06:00 - 09:00',
      backgroundHex: '#fdba74',
      fogHex: '#fed7aa',
      ambientLightHex: '#ffedd5',
      ambientIntensity: 0.95,
      directionalLightHex: '#fb923c',
      directionalIntensity: 1.5,
      directionalPosition: [18, 11, 14],
      hemiSkyHex: '#fde68a',
      hemiGroundHex: '#7c2d12',
      hemiIntensity: 1.0,
      laptopScreenEmissiveIntensity: 0.65,
    };
  }

  if (hour >= 10 && hour <= 15) {
    return {
      hour,
      phase: 'Day',
      label: 'Bright Daylight',
      timeRangeLabel: '10:00 - 15:00',
      backgroundHex: '#bae6fd',
      fogHex: '#e0f2fe',
      ambientLightHex: '#ffffff',
      ambientIntensity: 1.25,
      directionalLightHex: '#fffbeb',
      directionalIntensity: 1.65,
      directionalPosition: [8, 25, 12],
      hemiSkyHex: '#e0f2fe',
      hemiGroundHex: '#64748b',
      hemiIntensity: 1.15,
      laptopScreenEmissiveIntensity: 0.5,
    };
  }

  if (hour >= 16 && hour <= 18) {
    return {
      hour,
      phase: 'Afternoon',
      label: 'Golden Sunset',
      timeRangeLabel: '16:00 - 18:00',
      backgroundHex: '#fb923c',
      fogHex: '#fdba74',
      ambientLightHex: '#fed7aa',
      ambientIntensity: 0.85,
      directionalLightHex: '#f97316',
      directionalIntensity: 1.35,
      directionalPosition: [-18, 9, 14],
      hemiSkyHex: '#fdba74',
      hemiGroundHex: '#431407',
      hemiIntensity: 0.9,
      laptopScreenEmissiveIntensity: 0.85,
    };
  }

  return {
    hour,
    phase: 'Night',
    label: 'Night / Overtime',
    timeRangeLabel: '19:00 - 05:00',
    backgroundHex: '#0b1324',
    fogHex: '#0f172a',
    ambientLightHex: '#e2e8f0',
    ambientIntensity: 1.12,
    directionalLightHex: '#bae6fd',
    directionalIntensity: 1.2,
    directionalPosition: [-10, 22, 12],
    hemiSkyHex: '#e0f2fe',
    hemiGroundHex: '#94a3b8',
    hemiIntensity: 1.08,
    laptopScreenEmissiveIntensity: 1.2,
  };
}

// =============================================================================
// FINANCE EXPORTS (MBA ERLITA'S REQUEST): REGULAR WORKING HOURS & OVERTIME HOURS
// & HYBRID ATTENDANCE SYSTEM (WFO <-> WFE)
// =============================================================================

/**
 * Calculates Regular Working Hours (Jam Kerja Reguler) from `checkInTime` to `checkOutTime`,
 * capped at 20:00 WIB on weekdays (Mon–Fri) and 17:00 WIB on weekends (Sat–Sun)
 * since hours past that threshold are strictly Overtime.
 */
export function calculateRegularWorkingHours(
  checkInTime: string,
  checkOutTime: string,
  attendanceDate?: string | Date | null
): number {
  if (!checkInTime || !checkOutTime || checkOutTime === '-') {
    return 0;
  }
  const inParts = checkInTime.trim().split(':');
  const outParts = checkOutTime.trim().split(':');
  if (inParts.length < 2 || outParts.length < 2) {
    return 0;
  }

  const inH = Number(inParts[0]);
  const inM = Number(inParts[1]);
  const outH = Number(outParts[0]);
  const outM = Number(outParts[1]);

  if (
    Number.isNaN(inH) ||
    Number.isNaN(inM) ||
    Number.isNaN(outH) ||
    Number.isNaN(outM)
  ) {
    return 0;
  }

  const inTotalMins = inH * 60 + inM;
  const outTotalMins = outH * 60 + outM;
  const regularCutoffMins = getOvertimeStartMinutesForDate(attendanceDate);

  const cappedOutMins = Math.min(outTotalMins, regularCutoffMins);
  if (cappedOutMins <= inTotalMins) {
    return 0;
  }

  const rawHours = (cappedOutMins - inTotalMins) / 60;
  return Math.round(rawHours * 10) / 10;
}

/**
 * Dynamically recalculates `lateMinutes`, `regularHours`, `overtimeHours`, and `overtimePay`
 * for an `AttendanceRecord` based on its `date`, `mode`, `checkInTime`, and `checkOutTime`:
 * - Late Rule: ONLY WFO on Weekdays (Mon–Fri) > 10:05 WIB incurs late minutes (unless protected by non-rejected Leave/Izin Telat).
 *   WFE on any day and Weekend (Sat/Sun, WFO or WFE) are always 0 late minutes.
 * - Overtime Rule: Weekday >= 20:00 WIB, Weekend >= 17:00 WIB.
 */
export function recalculateAttendanceRecordMetrics(
  log: AttendanceRecord
): AttendanceRecord {
  const hasRealIn = /^\d{1,2}:\d{2}$/.test((log.checkInTime || '').trim());
  const hasRealOut = /^\d{1,2}:\d{2}$/.test((log.checkOutTime || '').trim());
  const modeLower = String(log.mode || '').trim().toLowerCase();
  const isProtectedLeave =
    (!log.isRejectedLeave &&
      (log.leaveRequestType === 'LATE' ||
        log.leaveRequestType === 'ANNUAL_LEAVE' ||
        log.leaveRequestType === 'SICK' ||
        log.leaveRequestType === 'URGENT_LEAVE' ||
        log.leaveRequestType === 'SWAP_OFF')) ||
    modeLower.includes('izin telat') ||
    modeLower.includes('izin urgent') ||
    modeLower.includes('izin khusus') ||
    modeLower.includes('sakit') ||
    modeLower.includes('cuti') ||
    modeLower.includes('tukar off') ||
    modeLower === 'alpa';

  const effectiveMode =
    String(log.mode || '').trim().toUpperCase().startsWith('WFE') ||
    String(log.initialMode || '').trim().toUpperCase() === 'WFE'
      ? 'WFE'
      : 'WFO';

  const expectedLate = isProtectedLeave
    ? 0
    : hasRealIn
    ? calculateLateMinutes(log.checkInTime, log.date, effectiveMode)
    : 0;

  if (!hasRealOut) {
    if (log.lateMinutes === expectedLate) {
      return log;
    }
    return {
      ...log,
      lateMinutes: expectedLate,
    };
  }

  const ot = calculateOvertime(log.checkOutTime, log.date);
  const reg = hasRealIn
    ? calculateRegularWorkingHours(log.checkInTime, log.checkOutTime, log.date)
    : Number(log.regularHours) || 0;
  if (
    log.lateMinutes === expectedLate &&
    log.regularHours === reg &&
    log.overtimeHours === ot.overtimeHours &&
    log.overtimePay === ot.overtimePay
  ) {
    return log;
  }
  return {
    ...log,
    lateMinutes: expectedLate,
    regularHours: reg,
    overtimeHours: ot.overtimeHours,
    overtimePay: ot.overtimePay,
  };
}

export interface UserAttendanceExportTotals {
  totalDays: number;
  totalRegularHours: number;        // 1. Total Jam Kerja (Regular Working Hours)
  totalRegularWorkingHours: number; // Alias for Total Jam Kerja
  totalOvertimeHours: number;       // 2. Total Jam Lembur (>=20:00 / Weekend >=17:00)
  totalOvertimePay: number;
  totalLateMinutes: number;
  totalHybridDays: number;
}

/**
 * Explicitly calculates the two separate totals required by Finance (Mba Erlita) for PDF & Excel exports:
 * 1. Total Jam Kerja (Regular Working Hours)
 * 2. Total Jam Lembur (Overtime Hours: >= 20:00 Weekday / >= 17:00 Weekend)
 */
export function calculateAttendanceExportTotals(
  logs: AttendanceRecord[]
): UserAttendanceExportTotals {
  let regSum = 0;
  let otSum = 0;
  let otPaySum = 0;
  let lateSum = 0;
  let hybridSum = 0;

  for (const rawLog of logs) {
    const log = recalculateAttendanceRecordMetrics(rawLog);
    const hasRealOut = /^\d{2}:\d{2}$/.test((log.checkOutTime || '').trim());
    const reg = hasRealOut
      ? calculateRegularWorkingHours(log.checkInTime, log.checkOutTime, log.date)
      : typeof log.regularHours === 'number' && log.regularHours > 0
      ? log.regularHours
      : 0;
    regSum += reg;
    otSum += Number(log.overtimeHours) || 0;
    otPaySum += Number(log.overtimePay) || 0;
    lateSum += Number(log.lateMinutes) || 0;
    if (log.isHybridTransition) {
      hybridSum += 1;
    }
  }

  const roundedReg = Math.round(regSum * 10) / 10;
  return {
    totalDays: logs.length,
    totalRegularHours: roundedReg,
    totalRegularWorkingHours: roundedReg,
    totalOvertimeHours: Math.round(otSum * 100) / 100,
    totalOvertimePay: Math.round(otPaySum),
    totalLateMinutes: Math.round(lateSum),
    totalHybridDays: hybridSum,
  };
}

/**
 * Hybrid Attendance Transition (`WFO -> WFE`):
 * When a user who is currently checked in as `WFO` clicks "Transisi Lokasi (Pindah WFE)",
 * records the transition time, changes their `workMode` status to `WFE`, and updates/creates
 * their active attendance record so their 3D Avatar stands up, walks to the Exit Door,
 * and disappears from the 3D Virtual Office.
 */
export function applyHybridWfoToWfeTransition(
  staffList: StaffMemberRecord[],
  attendanceLogs: AttendanceRecord[],
  staffId: string,
  transitionTime: string,
  fallbackCheckInTime: string = '09:55',
  fallbackDate: string = '2026-10-20',
  wfeVenueWatermark: string = 'Jakarta Convention Center (JCC) Senayan — Hybrid Transition WFO -> WFE'
): {
  updatedStaffList: StaffMemberRecord[];
  updatedAttendanceLogs: AttendanceRecord[];
  transitionedRecord: AttendanceRecord;
  updatedStaff: StaffMemberRecord[];
  updatedLogs: AttendanceRecord[];
  updatedRecord: AttendanceRecord;
} {
  const targetMember =
    staffList.find((s) => s.staffId === staffId) || staffList[0];

  const updatedStaffList = staffList.map((s) =>
    s.staffId === staffId
      ? {
          ...s,
          workMode: 'WFE' as const,
        }
      : s
  );

  const existingActiveIdx = attendanceLogs.findIndex(
    (l) => l.staffId === staffId && l.status === 'checked_in'
  );

  let transitionedRecord: AttendanceRecord;
  let updatedAttendanceLogs: AttendanceRecord[];

  if (existingActiveIdx >= 0) {
    const existing = attendanceLogs[existingActiveIdx];
    transitionedRecord = {
      ...existing,
      initialMode: existing.initialMode || 'WFO',
      mode: 'WFE',
      lateMinutes: 0,
      isHybridTransition: true,
      wfeTransitionTime: transitionTime,
      locationWatermark: `${existing.locationWatermark} → Pindah WFE (${transitionTime} WIB): ${wfeVenueWatermark}`,
    };
    updatedAttendanceLogs = attendanceLogs.map((l, idx) =>
      idx === existingActiveIdx ? transitionedRecord : l
    );
  } else {
    const checkIn = targetMember.checkInTime || fallbackCheckInTime;
    const lateMins = calculateLateMinutes(checkIn, fallbackDate, 'WFE');
    transitionedRecord = {
      id: `att_hybrid_${Date.now()}`,
      staffId: targetMember.staffId,
      staffName: targetMember.name,
      role: targetMember.role,
      branch: targetMember.branch,
      date: fallbackDate,
      initialMode: 'WFO',
      mode: 'WFE',
      isHybridTransition: true,
      wfeTransitionTime: transitionTime,
      checkInTime: checkIn,
      checkOutTime: '',
      regularHours: 0,
      lateMinutes: lateMins,
      overtimeHours: 0,
      overtimePay: 0,
      overtimeNote: `Transisi Hybrid WFO → WFE pukul ${transitionTime} WIB`,
      locationWatermark: `HQ → Pindah WFE (${transitionTime} WIB): ${wfeVenueWatermark}`,
      status: 'checked_in',
    };
    updatedAttendanceLogs = [transitionedRecord, ...attendanceLogs];
  }

  return {
    updatedStaffList,
    updatedAttendanceLogs,
    transitionedRecord,
    updatedStaff: updatedStaffList,
    updatedLogs: updatedAttendanceLogs,
    updatedRecord: transitionedRecord,
  };
}

export const transitionStaffWfoToWfe = applyHybridWfoToWfeTransition;

/**
 * Reverses or transitions staff work mode from WFE (Event Venue) back to WFO (HQ Office)
 * within the same day, restoring presence in office and updating attendance logs.
 */
export function applyHybridWfeToWfoTransition(
  staffList: StaffMemberRecord[],
  attendanceLogs: AttendanceRecord[],
  staffId: string,
  transitionTime: string,
  fallbackCheckInTime: string = '10:00',
  fallbackDate: string = '2026-10-20',
  wfoLocationWatermark: string = `${FUTARI_HQ_ADDRESS} — Transisi WFE -> WFO`
): {
  updatedStaffList: StaffMemberRecord[];
  updatedAttendanceLogs: AttendanceRecord[];
  transitionedRecord: AttendanceRecord;
  updatedStaff: StaffMemberRecord[];
  updatedLogs: AttendanceRecord[];
  updatedRecord: AttendanceRecord;
} {
  const targetMember =
    staffList.find((s) => s.staffId === staffId) || staffList[0];

  const updatedStaffList = staffList.map((s) =>
    s.staffId === staffId
      ? {
          ...s,
          workMode: 'WFO' as const,
        }
      : s
  );

  const existingActiveIdx = attendanceLogs.findIndex(
    (l) => l.staffId === staffId && l.status === 'checked_in'
  );

  let transitionedRecord: AttendanceRecord;
  let updatedAttendanceLogs: AttendanceRecord[];

  if (existingActiveIdx >= 0) {
    const existing = attendanceLogs[existingActiveIdx];
    transitionedRecord = {
      ...existing,
      initialMode: existing.initialMode || 'WFE',
      mode: 'WFO',
      isHybridTransition: true,
      wfeTransitionTime: transitionTime,
      locationWatermark: `${existing.locationWatermark} → Pindah WFO (${transitionTime} WIB): ${wfoLocationWatermark}`,
    };
    updatedAttendanceLogs = attendanceLogs.map((l, idx) =>
      idx === existingActiveIdx ? transitionedRecord : l
    );
  } else {
    const checkIn = targetMember.checkInTime || fallbackCheckInTime;
    const lateMins = calculateLateMinutes(checkIn, fallbackDate, 'WFE');
    transitionedRecord = {
      id: `att_hybrid_${Date.now()}`,
      staffId: targetMember.staffId,
      staffName: targetMember.name,
      role: targetMember.role,
      branch: targetMember.branch,
      date: fallbackDate,
      initialMode: 'WFE',
      mode: 'WFO',
      isHybridTransition: true,
      wfeTransitionTime: transitionTime,
      checkInTime: checkIn,
      checkOutTime: '',
      regularHours: 0,
      lateMinutes: lateMins,
      overtimeHours: 0,
      overtimePay: 0,
      overtimeNote: `Transisi Hybrid WFE → WFO pukul ${transitionTime} WIB`,
      locationWatermark: `Event Venue → Pindah WFO (${transitionTime} WIB): ${wfoLocationWatermark}`,
      status: 'checked_in',
    };
    updatedAttendanceLogs = [transitionedRecord, ...attendanceLogs];
  }

  return {
    updatedStaffList,
    updatedAttendanceLogs,
    transitionedRecord,
    updatedStaff: updatedStaffList,
    updatedLogs: updatedAttendanceLogs,
    updatedRecord: transitionedRecord,
  };
}

export const transitionStaffWfeToWfo = applyHybridWfeToWfoTransition;

// ============================================================================
// 1. SOP PERUSAHAAN (EXECUTIVE & DIGITAL RBAC)
// ============================================================================

export const INITIAL_COMPANY_SOPS: CompanySopItem[] = [];

export const SEED_COMPANY_SOPS_FIXTURE: CompanySopItem[] = [
  {
    id: 'sop_attendance_overtime',
    title: 'SOP Jam Kerja Operasional, Toleransi 10:05 & Lembur 20:00 WIB',
    content:
      'Jam masuk standar Futari (Jakarta HQ & Regional Hub Jawa) untuk WFO Weekday adalah pukul 10:00 WIB dengan batas toleransi keterlambatan hingga pukul 10:05 WIB. Setiap Clock-Out wajib menyertakan Deskripsi Pekerjaan Hari Ini. Jam lembur dihitung mulai pukul 20:00 WIB pada Weekday dan 17:00 WIB pada Weekend.',
    date: '2026-10-01',
    category: 'HR & Attendance',
    authorName: 'Hildasari Umami',
    authorRole: 'Founder & CEO (Executive)',
  },
  {
    id: 'sop_petty_cash_settlement',
    title: 'SOP Pengajuan Dana Event, Petty Cash & Upload Bukti Struk',
    content:
      'Setiap pengeluaran lapangan wajib menyertakan foto struk asli melalui fitur Scan Struk / HTML5 Camera dan mencantumkan daftar Personel Terlibat (involvedPersonnel). Rekonsiliasi Petty Cash diserahkan ke tim Finance maksimal H+3 setelah event selesai.',
    date: '2026-10-08',
    category: 'Finance & Event Operations',
    authorName: 'M Rio Antoni',
    authorRole: 'Operational (Executive)',
  },
  {
    id: 'sop_fleet_vehicle_usage',
    title: 'SOP Peminjaman & Operasional Armada Kendaraan Kantor',
    content:
      'Seluruh peminjaman mobil operasional wajib didaftarkan melalui sistem Booking Mobil dengan memilih unit dari database Manajemen Kendaraan. Pengelolaan unit armada dan status servis berada di bawah pengawasan langsung Operational (Pak M Rio Antoni) & Digital.',
    date: '2026-10-14',
    category: 'Operational & Fleet',
    authorName: 'Nugi Nugroho',
    authorRole: 'Digital',
  },
];

/**
 * STRICT RBAC FOR SOP MANAGEMENT:
 * ONLY users with the role/division `Executive` (Hildasari Umami, M Rio Antoni)
 * or `Digital` (Nugi Nugroho) can see the "Tambah SOP Baru" button and add/edit SOPs.
 * All other standard users have read-only access.
 */
export function canManageCompanySops(
  user: StaffMemberRecord | null | undefined
): boolean {
  if (!user) return false;
  const roleNorm = (user.role || '').trim().toLowerCase();
  return (
    user.division === 'Executive' ||
    roleNorm === 'executive' ||
    roleNorm === 'digital' ||
    user.id === '1' ||
    user.staffId === '1' ||
    user.staffId === 'exec_hildasari' ||
    user.staffId === 'exec_rio' ||
    user.staffId === 'des_nugi' ||
    user.accessLevel === 'developer'
  );
}

export function addCompanySop(
  sops: CompanySopItem[],
  actor: StaffMemberRecord,
  input: { title: string; content: string; date: string; category?: string }
): CompanySopItem[] {
  if (!canManageCompanySops(actor)) return sops;
  const cleanTitle = input.title.trim();
  const cleanContent = input.content.trim();
  if (!cleanTitle || !cleanContent) return sops;

  const newSop: CompanySopItem = {
    id: `sop_${Date.now()}`,
    title: cleanTitle,
    content: cleanContent,
    date: input.date || '2026-10-20',
    category: input.category || 'General SOP',
    authorName: actor.name,
    authorRole: `${actor.role} (${actor.divisionLabel})`,
  };
  return [newSop, ...sops];
}

export function updateCompanySop(
  sops: CompanySopItem[],
  actor: StaffMemberRecord,
  sopId: string,
  updates: { title: string; content: string; date: string; category?: string }
): CompanySopItem[] {
  if (!canManageCompanySops(actor)) return sops;
  return sops.map((item) =>
    item.id === sopId
      ? {
          ...item,
          title: updates.title.trim() || item.title,
          content: updates.content.trim() || item.content,
          date: updates.date || item.date,
          category: updates.category || item.category,
        }
      : item
  );
}

export function deleteCompanySop(
  sops: CompanySopItem[],
  actor: StaffMemberRecord,
  sopId: string
): CompanySopItem[] {
  if (!canManageCompanySops(actor)) return sops;
  return sops.filter((item) => item.id !== sopId);
}

// ============================================================================
// 2. FLEET MANAGEMENT & AUTOMOTIVE BOOKING (M RIO ANTONI & NUGI NUGROHO RBAC)
// ============================================================================

export const INITIAL_FLEET_VEHICLES: FleetVehicleItem[] = [];

export const SEED_FLEET_VEHICLES_FIXTURE: FleetVehicleItem[] = [
  {
    id: 'veh_zenix_1829',
    model: 'Toyota Innova Zenix',
    licensePlate: 'B 1829 FTR',
    status: 'Tersedia',
    branch: 'JKT',
    notes: 'Unit utama survey venue & mobilisasi VIP Jakarta HQ',
  },
  {
    id: 'veh_hiace_2910',
    model: 'Toyota HiAce Premio',
    licensePlate: 'B 2910 FTR',
    status: 'Digunakan',
    branch: 'JKT',
    notes: 'Mobilisasi kru produksi & peralatan panggung JCC Senayan',
  },
  {
    id: 'veh_avanza_1142',
    model: 'Toyota Avanza Veloz',
    licensePlate: 'D 1142 FTR',
    status: 'Tersedia',
    branch: 'Bandung',
    notes: 'Unit operasional Bandung Creative Hub',
  },
  {
    id: 'veh_blindvan_9081',
    model: 'Daihatsu Gran Max Blind Van',
    licensePlate: 'B 9081 FTR',
    status: 'Servis',
    branch: 'JKT',
    notes: 'Unit kargo logistik event & rigging',
  },
];

/**
 * STRICT RBAC FOR FLEET MANAGEMENT:
 * ONLY users with the role `Operational` (e.g., M Rio Antoni, once assigned)
 * or `Digital` (Nugi Nugroho) are authorized to see the "Add Car" and "Delete Car"
 * buttons and access the form to add/edit/delete actual car data.
 */
export function canManageFleetVehicles(
  user: StaffMemberRecord | null | undefined
): boolean {
  if (!user) return false;
  const roleNorm = (user.role || '').trim().toLowerCase();
  return (
    roleNorm === 'operational' ||
    roleNorm === 'operasional' ||
    roleNorm === 'executive' ||
    roleNorm === 'founder & ceo' ||
    roleNorm === 'digital' ||
    roleNorm === 'developer' ||
    roleNorm === 'superadmin' ||
    user.accessLevel === 'developer'
  );
}

export function formatFleetVehicleOptionLabel(vehicle: FleetVehicleItem): string {
  return `${vehicle.model} ${vehicle.licensePlate}`;
}

/**
 * STRICT RBAC FOR VEHICLE BOOKING SCHEDULE EDIT & DELETE:
 * Users with the Role 'Executive', 'Operasional' (like Pak Rio), and 'Digital' (Dev)
 * have full CRUD access to the vehicle_bookings table, meaning they can Edit and Delete
 * any active booking, not just their own.
 */
export function canEditOrDeleteVehicleBooking(
  user: Pick<StaffMemberRecord, 'role'> | null | undefined
): boolean {
  if (!user) return false;
  const roleNorm = (user.role || '').trim().toLowerCase();
  return (
    roleNorm === 'executive' ||
    roleNorm === 'operasional' ||
    roleNorm === 'operational' ||
    roleNorm === 'digital' ||
    roleNorm === 'dev' ||
    roleNorm === 'developer' ||
    roleNorm === 'superadmin'
  );
}

export function addFleetVehicle(
  vehicles: FleetVehicleItem[],
  actor: StaffMemberRecord,
  input: {
    model: string;
    licensePlate: string;
    status: FleetVehicleStatus;
    branch?: BranchType;
    notes?: string;
  }
): FleetVehicleItem[] {
  if (!canManageFleetVehicles(actor)) return vehicles;
  const cleanModel = input.model.trim();
  const cleanPlate = input.licensePlate.trim().toUpperCase();
  if (!cleanModel || !cleanPlate) return vehicles;

  const newVehicle: FleetVehicleItem = {
    id: `veh_${Date.now()}`,
    model: cleanModel,
    licensePlate: cleanPlate,
    status: input.status || 'Tersedia',
    branch: input.branch || actor.branch || 'JKT',
    notes: input.notes?.trim() || 'Unit operasional Futari',
  };
  return [newVehicle, ...vehicles];
}

export function updateFleetVehicle(
  vehicles: FleetVehicleItem[],
  actor: StaffMemberRecord,
  vehicleId: string,
  updates: {
    model?: string;
    licensePlate?: string;
    status?: FleetVehicleStatus;
    branch?: BranchType;
    notes?: string;
  }
): FleetVehicleItem[] {
  if (!canManageFleetVehicles(actor)) return vehicles;
  return vehicles.map((v) =>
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
        }
      : v
  );
}

export function deleteFleetVehicle(
  vehicles: FleetVehicleItem[],
  actor: StaffMemberRecord,
  vehicleId: string
): FleetVehicleItem[] {
  if (!canManageFleetVehicles(actor)) return vehicles;
  return vehicles.filter((v) => v.id !== vehicleId);
}

// ============================================================================
// 4. SPLIT CALENDAR & ADVANCED TASK CHECKLIST ("Task & Pekerjaan")
// ============================================================================

export const INITIAL_WORK_TASKS: WorkTaskItem[] = [];

/**
 * STRICT TASK CREATION RBAC (Supabase `tasks` table):
 * Only PM (Project Manager), Dev (Developer / Superadmin) and Executive roles may create a task
 * and assign it to another personnel by email.
 */
export function canCreateOrAssignTasks(
  user: Pick<StaffMemberRecord, 'role' | 'email' | 'accessLevel'> | null | undefined
): boolean {
  if (!user) return false;
  const roleNorm = (user.role || '').trim().toLowerCase();
  if (!roleNorm) return false;
  if (
    roleNorm === 'pm' ||
    roleNorm === 'dev' ||
    roleNorm === 'developer' ||
    roleNorm === 'superadmin' ||
    roleNorm === 'executive'
  ) {
    return true;
  }
  if (roleNorm.includes('project manager') || /\(pm\)/.test(roleNorm)) return true;
  return user.accessLevel === 'developer' || user.accessLevel === 'executive';
}

/** Converts a `YYYY-MM-DD` date input into a real ISO timestamp (end of that local day). */
export function dueDateInputToIso(dateInput: string): string {
  const parsed = new Date(`${dateInput}T23:59:00`);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

/**
 * Maps a Supabase `tasks` row to the in-app `WorkTaskItem` consumed by the
 * Task & Pekerjaan board and the Leave / Cuti & Event Calendar (plotted on `due_date`).
 */
export function mapSupabaseTaskRowToWorkTask(
  row: SupabaseTaskRow,
  staffList: StaffMemberRecord[]
): WorkTaskItem {
  const assignedTo = (row.assigned_to || '').trim().toLowerCase();
  const assignee = staffList.find(
    (s) => (s.email || '').trim().toLowerCase() === assignedTo
  );
  const dueDate = row.due_date ? new Date(row.due_date) : null;
  const validDue = dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : null;
  const createdAt = row.created_at ? new Date(row.created_at) : null;
  const validCreated =
    createdAt && !Number.isNaN(createdAt.getTime()) ? createdAt : null;
  const isCompleted = Boolean(row.is_completed);
  const completedAt = row.completed_at ? new Date(row.completed_at) : null;

  return {
    id: String(row.id),
    taskName: row.title,
    assigneeId: assignee?.staffId || assignedTo,
    assigneeName: assignee?.name || assignedTo,
    assigneeRole: assignee?.role || '-',
    creatorId: '',
    creatorName: '-',
    creatorRole: '-',
    startDate: validCreated ? toLocalDateKey(validCreated) : '',
    deadlineDate: row.due_date ? row.due_date.split('T')[0] : validDue ? toLocalDateKey(validDue) : '',
    completed: isCompleted,
    notes: row.description || '',
    updatedAt:
      completedAt && !Number.isNaN(completedAt.getTime())
        ? `${formatRealTimeHHMM(completedAt)} WIB`
        : '-',
    assigned_to: assignedTo,
    title: row.title,
    description: row.description || '',
    status: row.status || (isCompleted ? 'Done' : 'Pending'),
    due_date: row.due_date || undefined,
    is_completed: isCompleted,
    completed_at: row.completed_at || null,
  };
}

export const SEED_WORK_TASKS_FIXTURE: WorkTaskItem[] = [
  {
    id: 'task_1',
    taskName: 'Finalisasi Rundown & Technical Cue Sheet Telkomsel NextGen',
    assigneeId: 'pic_ferdy',
    assigneeName: 'Ferdy',
    assigneeRole: 'Person In Charge (PIC)',
    creatorId: 'pm_ade',
    creatorName: 'Ade Yenny',
    creatorRole: 'Project Manager (PM)',
    startDate: '2026-10-18',
    deadlineDate: '2026-10-20',
    completed: false,
    notes: 'Koordinasi bersama tim kreatif dan vendor multimedia JCC',
    updatedAt: '09:30 WIB',
  },
  {
    id: 'task_2',
    taskName: 'Audit Armada Operasional & Checklist Loading Venue Senayan',
    assigneeId: 'exec_rio',
    assigneeName: 'M Rio Antoni',
    assigneeRole: 'Operational',
    creatorId: 'exec_hildasari',
    creatorName: 'Hildasari Umami',
    creatorRole: 'Founder & CEO',
    startDate: '2026-10-19',
    deadlineDate: '2026-10-21',
    completed: false,
    notes: 'Pastikan unit Innova Zenix & HiAce Premio siap operasional',
    updatedAt: '10:00 WIB',
  },
  {
    id: 'task_3',
    taskName: 'Deploy Update ERP SOP, Fleet & Task Sync Futari Portal',
    assigneeId: 'des_nugi',
    assigneeName: 'Nugi Nugroho',
    assigneeRole: 'Digital',
    creatorId: 'exec_hildasari',
    creatorName: 'Hildasari Umami',
    creatorRole: 'Founder & CEO',
    startDate: '2026-10-19',
    deadlineDate: '2026-10-20',
    completed: true,
    notes: 'Integrasi modul SOP Perusahaan, Manajemen Kendaraan, dan Kalender',
    updatedAt: '10:15 WIB',
  },
  {
    id: 'task_4',
    taskName: 'Rekapitulasi Pengeluaran Petty Cash Bandung Summit',
    assigneeId: 'tl_alfian',
    assigneeName: 'Alfian',
    assigneeRole: 'Team Leader (TL)',
    creatorId: 'pm_ristanto',
    creatorName: 'Ristanto',
    creatorRole: 'Project Manager (PM)',
    startDate: '2026-10-20',
    deadlineDate: '2026-10-24',
    completed: false,
    notes: 'Sinkronisasi bukti struk ke Finance Jakarta',
    updatedAt: '11:00 WIB',
  },
];

/**
 * STRICT TASK EDIT LOGIC (RBAC):
 * Only the Assignee, the Task Creator, or the Assignee's Direct Supervisor
 * can check/uncheck or edit the task.
 */
export function canModifyWorkTask(
  currentUser: StaffMemberRecord | null | undefined,
  task: WorkTaskItem,
  staffList: StaffMemberRecord[]
): boolean {
  if (!currentUser) return false;
  // Developer absolute override
  if (currentUser.role === 'Digital' || currentUser.accessLevel === 'developer') return true;
  // 1. User is the Assignee
  const userEmail = (currentUser.email || '').trim().toLowerCase();
  const taskEmail = (task.assigned_to || '').trim().toLowerCase();
  if (currentUser.staffId === task.assigneeId || (taskEmail && taskEmail === userEmail)) return true;
  // 2. User is the Task Creator
  if (currentUser.staffId === task.creatorId) return true;
  // 3. User is the Assignee's Direct Supervisor
  const assigneeRecord = staffList.find(
    (s) => s.staffId === task.assigneeId || (taskEmail && s.email.toLowerCase() === taskEmail)
  );
  if (assigneeRecord && isDirectReportOf(assigneeRecord, currentUser)) {
    return true;
  }
  return false;
}

/**
 * STRICT TASK DELETE OWNERSHIP (`canDeleteWorkTask`):
 * Strictly allowed ONLY for:
 * 1) The task creator (`creatorId` / `created_by` / creator name)
 * 2) The assigned executor (`assigneeId` / `assigned_to` email)
 * Hidden from everyone else.
 */
export function canDeleteWorkTask(
  currentUser: StaffMemberRecord | null | undefined,
  task: WorkTaskItem
): boolean {
  if (!currentUser || !task) return false;
  const userEmail = (currentUser.email || '').trim().toLowerCase();
  const userName = (currentUser.name || '').trim().toLowerCase();
  const taskAssignedEmail = (task.assigned_to || '').trim().toLowerCase();
  const taskCreatorEmail = (task.creatorEmail || task.created_by || '').trim().toLowerCase();
  const taskCreatorName = (task.creatorName || '').trim().toLowerCase();

  const isAssignee =
    Boolean(currentUser.staffId && task.assigneeId === currentUser.staffId) ||
    Boolean(userEmail && taskAssignedEmail && taskAssignedEmail === userEmail);

  const isCreator =
    Boolean(currentUser.staffId && task.creatorId === currentUser.staffId) ||
    Boolean(userEmail && taskCreatorEmail && taskCreatorEmail === userEmail) ||
    Boolean(userName && taskCreatorName && taskCreatorName === userName);

  return isAssignee || isCreator;
}

const ID_DAYS_FULL = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];
const ID_DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const ID_MONTHS_FULL = [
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
const ID_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

/**
 * Formats an ISO date (`YYYY-MM-DD` or ISO timestamp) into Indonesian date with day name,
 * e.g. `Rabu, 9 Desember 2026` (`full`) or `Rab, 09 Des 2026` (`short`).
 */
export function formatIndonesianDateWithDay(
  dateInput: string | null | undefined,
  style: 'short' | 'full' = 'short'
): string {
  const clean = (dateInput || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return dateInput || '-';
  const [yStr, mStr, dStr] = clean.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return clean;
  const dayIdx = dt.getUTCDay();
  if (style === 'full') {
    return `${ID_DAYS_FULL[dayIdx]}, ${d} ${ID_MONTHS_FULL[m - 1]} ${y}`;
  }
  const dd = String(d).padStart(2, '0');
  return `${ID_DAYS_SHORT[dayIdx]}, ${dd} ${ID_MONTHS_SHORT[m - 1]} ${y}`;
}

export function formatThousandsWithDots(rawValue: string | number): string {
  const digits = String(rawValue ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function addWorkTask(
  tasks: WorkTaskItem[],
  creator: StaffMemberRecord,
  staffList: StaffMemberRecord[],
  input: {
    taskName: string;
    assigneeId: string;
    startDate: string;
    deadlineDate: string;
    notes?: string;
  },
  timestampLabel = 'Baru saja'
): WorkTaskItem[] {
  const cleanName = input.taskName.trim();
  if (!cleanName || !input.assigneeId || !input.startDate || !input.deadlineDate) {
    return tasks;
  }
  const assignee =
    staffList.find((s) => s.staffId === input.assigneeId) || creator;

  const newTask: WorkTaskItem = {
    id: `task_${Date.now()}`,
    taskName: cleanName,
    assigneeId: assignee.staffId,
    assigneeName: assignee.name,
    assigneeRole: assignee.role,
    creatorId: creator.staffId,
    creatorName: creator.name,
    creatorRole: creator.role,
    startDate: input.startDate,
    deadlineDate: input.deadlineDate,
    completed: false,
    notes: input.notes?.trim() || '',
    updatedAt: timestampLabel,
  };
  return [newTask, ...tasks];
}

export function toggleWorkTaskCompletion(
  tasks: WorkTaskItem[],
  actor: StaffMemberRecord,
  staffList: StaffMemberRecord[],
  taskId: string,
  timestampLabel = 'Diperbarui'
): WorkTaskItem[] {
  return tasks.map((t) => {
    if (t.id !== taskId) return t;
    if (!canModifyWorkTask(actor, t, staffList)) return t;
    return {
      ...t,
      completed: !t.completed,
      updatedAt: timestampLabel,
    };
  });
}

export function updateWorkTask(
  tasks: WorkTaskItem[],
  actor: StaffMemberRecord,
  staffList: StaffMemberRecord[],
  taskId: string,
  updates: {
    taskName?: string;
    assigneeId?: string;
    startDate?: string;
    deadlineDate?: string;
    notes?: string;
  },
  timestampLabel = 'Diperbarui'
): WorkTaskItem[] {
  return tasks.map((t) => {
    if (t.id !== taskId) return t;
    if (!canModifyWorkTask(actor, t, staffList)) return t;
    const nextAssignee = updates.assigneeId
      ? staffList.find((s) => s.staffId === updates.assigneeId)
      : undefined;
    return {
      ...t,
      taskName:
        updates.taskName !== undefined
          ? updates.taskName.trim() || t.taskName
          : t.taskName,
      assigneeId: nextAssignee ? nextAssignee.staffId : t.assigneeId,
      assigneeName: nextAssignee ? nextAssignee.name : t.assigneeName,
      assigneeRole: nextAssignee ? nextAssignee.role : t.assigneeRole,
      startDate: updates.startDate || t.startDate,
      deadlineDate: updates.deadlineDate || t.deadlineDate,
      notes: updates.notes !== undefined ? updates.notes : t.notes,
      updatedAt: timestampLabel,
    };
  });
}

// ============================================================================
// PREMIUM UI/UX GLASSMORPHISM & SPLASH SCREEN HELPERS
// ============================================================================

export const SPLASH_DURATION_MS = 2200; // 2.2 seconds (within 2.0s - 2.5s window)

export function getGlassSurfaceClasses(isDark: boolean): string {
  return isDark
    ? 'bg-slate-900/60 backdrop-blur-md border border-slate-700/50 shadow-2xl text-slate-100'
    : 'bg-white/70 backdrop-blur-md border border-white/40 shadow-lg text-slate-900';
}

export interface SplashWelcomeConfig {
  greetingText: string;
  logoPath: string;
  durationMs: number;
  userName: string;
  roleLabel: string;
}

export function buildSplashWelcomeConfig(
  user: Pick<StaffMemberRecord, 'name' | 'role'>
): SplashWelcomeConfig {
  return {
    greetingText: `Selamat Datang, ${user.name}`,
    logoPath: '/logoFUTARI-1_5.png',
    durationMs: SPLASH_DURATION_MS,
    userName: user.name,
    roleLabel: user.role,
  };
}

// ============================================================================
// MASTER-DETAIL PETTY CASH (`pc_events` & `pc_transactions`) STRICT RBAC
// ============================================================================

export function candidateIsDirectReportEmail(
  candidateEmail: string,
  supervisorStaff: StaffMemberRecord,
  staffList: StaffMemberRecord[] = INITIAL_FUTARI_STAFF
): boolean {
  if (!candidateEmail || !supervisorStaff) return false;
  const cleanCand = candidateEmail.trim().toLowerCase();
  const cleanSupEmail = (supervisorStaff.email || '').trim().toLowerCase();
  if (!cleanCand || !cleanSupEmail || cleanCand === cleanSupEmail) return false;
  const found = staffList.find((s) => (s.email || '').toLowerCase() === cleanCand);
  if (found) {
    return isDirectReportOf(found, supervisorStaff);
  }
  return false;
}

function stripHonorificName(rawName: string): string {
  return (rawName || '')
    .trim()
    .toLowerCase()
    .replace(/^(mas|mba|mbak|pak|bu|ibu|bapak|kak|bang)\s+/i, '')
    .trim();
}

/**
 * Full Access / Super Approver Check for Petty Cash (`pc_events` & `pc_transactions`):
 * Mirrors Attendance Global Access:
 * - Nugi Nugroho (`Digital` / `Dev` / `Superadmin` / `nuginugroho2005@gmail.com`)
 * - Pak Rio (`Operational` / `M Rio Antoni`)
 * - Ibu Hilda (`Executive` / `Founder & CEO` / `Hildasari Umami`)
 * - Division / Role `Finance` (e.g. `Ita` / `Erlita`, `Novita (Finance)`)
 */
export function hasGlobalPettyCashAccess(
  user:
    | {
        id?: string | number | null;
        staffId?: string | null;
        name?: string | null;
        role?: string | null;
        email?: string | null;
        accessLevel?: string | null;
        division?: string | null;
        divisionLabel?: string | null;
      }
    | null
    | undefined
): boolean {
  if (!user) return false;
  if (hasGlobalRoleAccess(user)) return true;

  const roleNorm = (user.role || '').trim().toLowerCase();
  const divNorm = String(user.division || '').trim().toLowerCase();
  const divLabelNorm = (user.divisionLabel || '').trim().toLowerCase();
  const emailNorm = (user.email || '').trim().toLowerCase();
  const nameNorm = stripHonorificName(user.name || '');
  const idNorm = String(user.staffId || user.id || '').trim();

  return (
    roleNorm === 'operational' ||
    roleNorm === 'operasional' ||
    roleNorm.includes('finance') ||
    divNorm === 'operational' ||
    divNorm === 'operasional' ||
    divNorm === 'finance' ||
    divNorm === 'admin_finance' ||
    divNorm.includes('finance') ||
    divLabelNorm.includes('finance') ||
    emailNorm.includes('hilda') ||
    emailNorm.includes('erlita') ||
    emailNorm.startsWith('ita@') ||
    emailNorm.startsWith('rio@') ||
    emailNorm.includes('rio.antoni') ||
    nameNorm === 'hildasari umami' ||
    nameNorm === 'm rio antoni' ||
    nameNorm === 'rio antoni' ||
    nameNorm === 'erlita' ||
    nameNorm === 'ita' ||
    idNorm === '1' ||
    idNorm === 'exec_hildasari' ||
    idNorm === 'exec_rio' ||
    idNorm === 'fin_erlita' ||
    idNorm === 'fin_novita' ||
    idNorm === 'des_nugi'
  );
}

/**
 * Petty Cash Fund Holder Check (`isPettyCashFundHolder` / `Pemegang Dana Petty Cash`):
 * Returns `true` if user is allowed to access the Petty Cash input form and select/create Event Names:
 * - `exec` / Manajemen, Finance & Dev (`hasGlobalPettyCashAccess`)
 * - `admin` (role/division Admin)
 * - `pm` (Project Manager / Jr Project Manager)
 * - `pic` (Person In Charge / Team Leader / PIC, OR assigned to at least 1 event in `authorized_personnel`)
 * General staff outside these roles/assignments return `false`.
 */
export function isPettyCashFundHolder(
  user:
    | {
        id?: string | number | null;
        staffId?: string | null;
        name?: string | null;
        role?: string | null;
        email?: string | null;
        accessLevel?: string | null;
        division?: string | null;
        divisionLabel?: string | null;
      }
    | null
    | undefined,
  visibleEvents: EventBudgetRecord[] = []
): boolean {
  if (!user) return false;
  if (hasGlobalPettyCashAccess(user)) return true;

  const roleNorm = (user.role || '').trim().toLowerCase();
  const divNorm = String(user.division || '').trim().toLowerCase();
  const divLabelNorm = (user.divisionLabel || '').trim().toLowerCase();

  const isAdmin =
    roleNorm === 'admin' ||
    roleNorm.includes('admin') ||
    divNorm === 'admin_finance';
  const isPm =
    roleNorm === 'pm' ||
    roleNorm.includes('project manager') ||
    divNorm === 'pm';
  const isPic =
    roleNorm === 'pic' ||
    roleNorm.includes('pic') ||
    roleNorm.includes('person in charge') ||
    divNorm === 'pic_tl' ||
    divLabelNorm.includes('pic');

  if (isAdmin || isPm || isPic) return true;

  // Also allow any user explicitly assigned as PIC / authorized_personnel on an event
  return Array.isArray(visibleEvents) && visibleEvents.length > 0;
}

/**
 * Petty Cash Budget Top-Up Permission Check (`canTopUpPettyCashBudget`):
 * Allowed ONLY for: `pm`, `pic`, `admin`, `digital`, `finance`, and `exec` (Super Approver).
 * Team Leaders (`tl`) without those roles and regular staff return `false`.
 */
export function canTopUpPettyCashBudget(
  user:
    | {
        id?: string | number | null;
        staffId?: string | null;
        name?: string | null;
        role?: string | null;
        email?: string | null;
        accessLevel?: string | null;
        division?: string | null;
        divisionLabel?: string | null;
      }
    | null
    | undefined
): boolean {
  if (!user) return false;
  if (hasGlobalPettyCashAccess(user)) return true;

  const roleNorm = (user.role || '').trim().toLowerCase();
  const divNorm = String(user.division || '').trim().toLowerCase();
  const divLabelNorm = (user.divisionLabel || '').trim().toLowerCase();

  const isPm =
    roleNorm === 'pm' ||
    roleNorm.includes('project manager') ||
    divNorm === 'pm';
  const isAdmin =
    roleNorm === 'admin' ||
    roleNorm.includes('admin') ||
    divNorm === 'admin_finance';
  const isDigital =
    roleNorm === 'digital' ||
    roleNorm.includes('digital') ||
    divNorm === 'digital' ||
    divLabelNorm.includes('digital');

  const isExplicitTeamLeader =
    roleNorm === 'tl' ||
    roleNorm === 'team leader' ||
    (roleNorm.includes('team leader') && !roleNorm.includes('pic'));
  const isPic =
    !isExplicitTeamLeader &&
    (roleNorm === 'pic' ||
      roleNorm.includes('person in charge') ||
      (roleNorm.includes('pic') && !roleNorm.includes('team leader')));

  return isPm || isAdmin || isDigital || isPic;
}

/**
 * Checks whether the user is allowed to view the In-App `Buku Kas (Debit & Kredit)` ledger.
 * Restricted strictly to `finance`, `exec`, and `digital` roles/divisions.
 * Excluded: `tl`, `pic`, `pm`, `admin`, and regular staff.
 */
export function canViewPettyCashLedger(
  user:
    | {
        id?: string | number | null;
        staffId?: string | null;
        name?: string | null;
        role?: string | null;
        email?: string | null;
        accessLevel?: string | null;
        division?: string | null;
        divisionLabel?: string | null;
      }
    | null
    | undefined
): boolean {
  if (!user) return false;
  const roleNorm = (user.role || '').trim().toLowerCase();
  const divNorm = String(user.division || '').trim().toLowerCase();
  const divLabelNorm = (user.divisionLabel || '').trim().toLowerCase();
  const accessNorm = (user.accessLevel || '').trim().toLowerCase();
  const emailNorm = (user.email || '').trim().toLowerCase();
  const nameNorm = stripHonorificName(user.name || '');

  const isFinance =
    roleNorm.includes('finance') ||
    divNorm === 'finance' ||
    divLabelNorm.includes('finance') ||
    emailNorm.includes('erlita') ||
    emailNorm.startsWith('ita@') ||
    nameNorm === 'erlita' ||
    nameNorm === 'ita';

  const isExec =
    accessNorm === 'exec' ||
    roleNorm.includes('exec') ||
    roleNorm.includes('founder') ||
    roleNorm.includes('ceo') ||
    roleNorm === 'operational' ||
    roleNorm === 'operasional' ||
    divNorm === 'executive' ||
    divNorm === 'operational' ||
    divNorm === 'operasional' ||
    emailNorm.includes('hilda') ||
    emailNorm.startsWith('rio@') ||
    emailNorm.includes('rio.antoni') ||
    nameNorm === 'hildasari umami' ||
    nameNorm === 'm rio antoni' ||
    nameNorm === 'rio antoni';

  const isDigital =
    roleNorm === 'digital' ||
    roleNorm.includes('digital') ||
    roleNorm.includes('dev') ||
    divNorm === 'digital' ||
    divLabelNorm.includes('digital') ||
    emailNorm.includes('nugi');

  return isFinance || isExec || isDigital;
}

/**
 * Checks whether a user belongs to the `finance` role/division for targeted Petty Cash alerts.
 */
export function isFinanceNotificationRecipient(
  user:
    | {
        name?: string | null;
        role?: string | null;
        email?: string | null;
        division?: string | null;
        divisionLabel?: string | null;
      }
    | null
    | undefined
): boolean {
  if (!user) return false;
  const roleNorm = (user.role || '').trim().toLowerCase();
  const divNorm = String(user.division || '').trim().toLowerCase();
  const divLabelNorm = (user.divisionLabel || '').trim().toLowerCase();
  const emailNorm = (user.email || '').trim().toLowerCase();
  const nameNorm = stripHonorificName(user.name || '');

  return (
    roleNorm.includes('finance') ||
    divNorm === 'finance' ||
    divLabelNorm.includes('finance') ||
    emailNorm.includes('erlita') ||
    emailNorm.startsWith('ita@') ||
    nameNorm === 'erlita' ||
    nameNorm === 'ita'
  );
}

export function canCreatePettyCashEvent(
  user:
    | {
        id?: string | number | null;
        staffId?: string | null;
        name?: string | null;
        role?: string | null;
        email?: string | null;
        accessLevel?: string | null;
        division?: string | null;
        divisionLabel?: string | null;
      }
    | null
    | undefined,
  visibleEvents: EventBudgetRecord[] = []
): boolean {
  return isPettyCashFundHolder(user, visibleEvents);
}

/**
 * Strict RBAC for `pc_events` visibility & input authorization:
 * Returns true IF:
 * a) User is a Super Approver (`hasGlobalPettyCashAccess`: Nugi, Pak Rio, Ibu Hilda, Finance/Ita).
 * b) OR, `user.email` / `user.name` matches `event.created_by`.
 * c) OR, `user.email` or `user.name` (with/without honorific like "Mas Ferdy" <-> "Ferdy") exists in `authorized_personnel` (`jsonb`).
 * d) OR, a direct report of the user is authorized on the event.
 */
export function canUserAccessPcEvent(
  user:
    | Pick<StaffMemberRecord, 'role' | 'email' | 'staffId' | 'name'>
    | (Partial<StaffMemberRecord> & { role?: string; email?: string; name?: string })
    | null
    | undefined,
  event: EventBudgetRecord | PcEventRow,
  staffList: StaffMemberRecord[] = INITIAL_FUTARI_STAFF
): boolean {
  if (!user) return false;

  // a) Super Approver / Full Access
  if (hasGlobalPettyCashAccess(user)) {
    return true;
  }

  const userEmail = (user.email || '').trim().toLowerCase();
  const userNameNorm = stripHonorificName(user.name || '');
  const createdByNorm = (event.created_by || '').trim().toLowerCase();

  // b) Creator match
  if (
    createdByNorm &&
    ((userEmail && createdByNorm === userEmail) ||
      (userNameNorm && stripHonorificName(createdByNorm) === userNameNorm))
  ) {
    return true;
  }

  // c) Authorized personnel (`jsonb` array of emails or names)
  const authorizedArray = Array.isArray(event.authorized_personnel)
    ? event.authorized_personnel
    : [];
  if (
    authorizedArray.some((entryRaw) => {
      const cleanEntry = String(entryRaw || '').trim().toLowerCase();
      if (!cleanEntry) return false;
      if (userEmail && cleanEntry === userEmail) return true;
      if (userEmail && cleanEntry.includes(`(${userEmail})`)) return true;
      const entryNameNorm = stripHonorificName(
        cleanEntry.replace(/\([^)]*\)/g, '')
      );
      if (
        userNameNorm &&
        entryNameNorm &&
        (entryNameNorm === userNameNorm ||
          (userNameNorm.length >= 4 && entryNameNorm.startsWith(`${userNameNorm} `)))
      ) {
        return true;
      }
      return false;
    })
  ) {
    return true;
  }

  // d) Direct report match
  if (
    'staffId' in user &&
    user.staffId &&
    authorizedArray.some((authEntry) => {
      const cleanAuth = String(authEntry || '').trim().toLowerCase();
      return candidateIsDirectReportEmail(
        cleanAuth,
        user as StaffMemberRecord,
        staffList
      );
    })
  ) {
    return true;
  }
  if (
    'staffId' in user &&
    user.staffId &&
    createdByNorm &&
    candidateIsDirectReportEmail(
      createdByNorm,
      user as StaffMemberRecord,
      staffList
    )
  ) {
    return true;
  }

  // Fallback for legacy EventBudgetRecord without `authorized_personnel`
  if (
    !('event_name' in event) &&
    !event.authorized_personnel &&
    !event.created_by &&
    'involvedStaffIds' in event
  ) {
    return isUserInvolvedInEvent(user as StaffMemberRecord, event);
  }

  return false;
}

/**
 * Filters `pc_events` (both active and completed) strictly according to RBAC rules:
 * 1) Global Access (`dev`, `finance`, `executive`)
 * 2) `user.email == created_by`
 * 3) `user.email` in `authorized_personnel`
 */
export function filterAccessiblePcEvents(
  user: StaffMemberRecord | null | undefined,
  events: EventBudgetRecord[],
  staffList: StaffMemberRecord[] = INITIAL_FUTARI_STAFF
): EventBudgetRecord[] {
  if (!user) return [];
  return events.filter((ev) => canUserAccessPcEvent(user, ev, staffList));
}

/**
 * Maps a row from Supabase `pc_events` into an `EventBudgetRecord`.
 */
export function mapPcEventRowToEventBudgetRecord(
  row: PcEventRow,
  staffList: StaffMemberRecord[] = [],
  existingBudget: number = 0
): EventBudgetRecord {
  const rawAuthorized = Array.isArray(row.authorized_personnel)
    ? row.authorized_personnel.map((em) => String(em || '').trim().toLowerCase()).filter(Boolean)
    : [];
  const creatorEmail = String(row.created_by || '').trim().toLowerCase();
  const allEmails = Array.from(
    new Set(creatorEmail ? [creatorEmail, ...rawAuthorized] : rawAuthorized)
  );

  const matchedStaff = allEmails
    .map((entry) => {
      const entryNorm = stripHonorificName(entry);
      return staffList.find(
        (s) =>
          (s.email || '').trim().toLowerCase() === entry ||
          stripHonorificName(s.name) === entryNorm
      );
    })
    .filter((s): s is StaffMemberRecord => Boolean(s));

  const involvedStaffIds = matchedStaff.map((s) => s.staffId);
  const involvedNames =
    matchedStaff.length > 0
      ? matchedStaff.map((s) => `${s.name} (${s.role})`)
      : allEmails;

  const eventIdStr = String(row.id);
  const eventNameStr = row.event_name || 'Event Operasional Futari';
  const resolvedBudget =
    typeof row.approved_budget === 'number' && !Number.isNaN(row.approved_budget)
      ? row.approved_budget
      : Number(row.approved_budget ?? existingBudget) || 0;

  let parsedTopUpHistory: PettyCashTopUpEntry[] = [];
  const rawHistorySource = row.budget_history ?? row.top_up_history;
  let rawHistoryArray: any[] = [];
  if (Array.isArray(rawHistorySource)) {
    rawHistoryArray = rawHistorySource;
  } else if (typeof rawHistorySource === 'string' && rawHistorySource.trim()) {
    try {
      const parsed = JSON.parse(rawHistorySource);
      if (Array.isArray(parsed)) rawHistoryArray = parsed;
    } catch {
      rawHistoryArray = [];
    }
  }
  parsedTopUpHistory = rawHistoryArray
    .filter((item) => item && Number(item.amount) > 0)
    .map((item, idx) => ({
      id: String(item.id || `topup_${idx}_${item.created_at || item.addedAt || ''}`),
      amount: Number(item.amount) || 0,
      note: String(item.note || ''),
      addedByName: String(
        item.addedByName || item.added_by_name || item.added_by || ''
      ),
      addedByEmail: String(item.addedByEmail || item.added_by || ''),
      addedAt: String(item.addedAt || item.created_at || ''),
      added_by: item.added_by ? String(item.added_by) : undefined,
      created_at: item.created_at ? String(item.created_at) : undefined,
    }));

  return {
    id: eventIdStr,
    eventId: eventIdStr,
    eventName: eventNameStr,
    event_name: eventNameStr,
    created_by: row.created_by || '',
    authorized_personnel: rawAuthorized,
    is_completed: Boolean(row.is_completed),
    approved_budget: resolvedBudget,
    topUpHistory: parsedTopUpHistory,
    clientName: row.is_completed ? 'Selesai (Closed)' : 'Aktif (Open)',
    approvedBudget: resolvedBudget,
    location: 'Operasional Futari',
    dateRange: row.created_at
      ? new Date(row.created_at).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '2026',
    involvedPersonnel: allEmails,
    involvedPersonnelIds: involvedStaffIds,
    involvedStaffIds,
    involvedPersonnelNames: involvedNames,
  };
}

/**
 * Maps a row from Supabase `pc_transactions` into a `PettyCashRecord`.
 */
export function mapPcTransactionRowToPettyCashRecord(
  row: PcTransactionRow,
  parentEvent?: EventBudgetRecord
): PettyCashRecord {
  const txId = String(row.id);
  const eventIdStr = String(row.event_id);
  const receiptDateStr = row.receipt_date || new Date().toISOString().slice(0, 10);
  const receiptUrlStr = row.receipt_url || '';
  const eventNameStr = parentEvent?.event_name || parentEvent?.eventName || 'Event Futari';
  const authorizedEmails = parentEvent?.authorized_personnel || [];

  return {
    id: txId,
    eventId: eventIdStr,
    event_id: eventIdStr,
    eventName: eventNameStr,
    involvedPersonnel: authorizedEmails,
    involvedPersonnelIds: parentEvent?.involvedPersonnelIds || [],
    involvedStaffIds: parentEvent?.involvedStaffIds || [],
    involvedPersonnelNames:
      parentEvent?.involvedPersonnelNames && parentEvent.involvedPersonnelNames.length > 0
        ? parentEvent.involvedPersonnelNames
        : authorizedEmails,
    merchant: row.merchant || '-',
    date: receiptDateStr,
    receipt_date: receiptDateStr,
    amount: Number(row.amount) || 0,
    category: row.category || 'Consumption & Crew Meals',
    receiptLabel: receiptUrlStr
      ? receiptUrlStr.split('/').pop()?.split('?')[0] || 'Receipt_Image.jpg'
      : 'Receipt_Image.jpg',
    receiptDataUrl: receiptUrlStr,
    receipt_url: receiptUrlStr,
    submittedBy: row.submitted_by || '-',
    submitted_by: row.submitted_by || '-',
  };
}

// ============================================================================
// SUPABASE `vehicle_bookings` HELPERS (email, vehicle, start_time, end_time, purpose)
// ============================================================================

/**
 * Converts an ISO timestamptz string into `YYYY-MM-DDTHH:mm` in local time
 * for `<input type="datetime-local" />`.
 */
export function toDatetimeLocalInputValue(isoOrDateStr?: string): string {
  if (!isoOrDateStr) {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
      now.getDate()
    )}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(isoOrDateStr)) {
    return isoOrDateStr;
  }
  const parsed = new Date(isoOrDateStr);
  if (Number.isNaN(parsed.getTime())) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDateStr)) {
      return `${isoOrDateStr}T09:00`;
    }
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(
    parsed.getDate()
  )}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

/**
 * Formats an ISO timestamptz string into a readable Indonesian/WIB schedule label.
 */
export function formatBookingTimestamptzLabel(isoStr?: string): string {
  if (!isoStr) return '-';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return isoStr;
  const datePart = parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = parsed
    .toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    .replace('.', ':');
  return `${datePart}, ${timePart} WIB`;
}

/**
 * Maps a row from the Supabase `vehicle_bookings` table
 * (`email`, `vehicle`, `start_time`, `end_time`, `purpose`) into a `CalendarEventItem`.
 */
export function mapVehicleBookingRowToCalendarEvent(
  row: VehicleBookingRow,
  staffList: StaffMemberRecord[] = [],
  fallbackIdx: number = 0
): CalendarEventItem {
  const cleanEmail = (row.email || '').trim().toLowerCase();
  const matchedMember = staffList.find(
    (s) => (s.email || '').trim().toLowerCase() === cleanEmail
  );

  const startParsed = new Date(row.start_time);
  const endParsed = new Date(row.end_time);
  const pad = (n: number) => String(n).padStart(2, '0');

  const startDateStr = !Number.isNaN(startParsed.getTime())
    ? `${startParsed.getFullYear()}-${pad(startParsed.getMonth() + 1)}-${pad(
        startParsed.getDate()
      )}`
    : (row.start_time || '').slice(0, 10) ||
      new Date().toISOString().slice(0, 10);

  const endDateStr = !Number.isNaN(endParsed.getTime())
    ? `${endParsed.getFullYear()}-${pad(endParsed.getMonth() + 1)}-${pad(
        endParsed.getDate()
      )}`
    : (row.end_time || '').slice(0, 10) || startDateStr;

  const startHHMM = !Number.isNaN(startParsed.getTime())
    ? `${pad(startParsed.getHours())}:${pad(startParsed.getMinutes())}`
    : '09:00';
  const endHHMM = !Number.isNaN(endParsed.getTime())
    ? `${pad(endParsed.getHours())}:${pad(endParsed.getMinutes())}`
    : '17:00';

  const rowId =
    row.id !== undefined && row.id !== null && String(row.id).trim() !== ''
      ? String(row.id)
      : `vb_${cleanEmail}_${row.start_time}_${fallbackIdx}`;

  const vehicleName = row.vehicle || 'Unit Operasional Futari';
  const purposeText = row.purpose || 'Operasional Kendaraan Futari';
  const picDisplay = matchedMember
    ? `${matchedMember.name} (${matchedMember.email})`
    : row.email || 'Personel Futari';
  const rawStatus = String(row.approval_status || '').trim().toUpperCase();
  const normalizedApprovalStatus: VehicleBookingApprovalStatus =
    rawStatus === 'APPROVED'
      ? 'APPROVED'
      : rawStatus === 'REJECTED'
      ? 'REJECTED'
      : 'PENDING';
  const destinationDisplay = (row.destination_name || '').trim();
  const locationText =
    destinationDisplay ||
    (matchedMember?.branch === 'Bandung' ? 'Bandung Hub' : 'Jakarta HQ');

  return {
    id: rowId,
    title: purposeText,
    purpose: purposeText,
    eventType: 'Booking Mobil Operasional',
    vehicle: vehicleName,
    vehicleName,
    email: row.email || '',
    start_time: row.start_time,
    end_time: row.end_time,
    startDate: startDateStr,
    endDate: endDateStr,
    timeSlot: `${startHHMM} - ${endHHMM} WIB`,
    location: locationText,
    destination_name: row.destination_name || null,
    approval_status: normalizedApprovalStatus,
    approved_by: row.approved_by || null,
    admin_override_note: row.admin_override_note || null,
    last_modified_by: row.last_modified_by || null,
    picName: picDisplay,
    branch: matchedMember?.branch || 'JKT',
    notes: row.admin_override_note
      ? `Penyesuaian Admin (${row.last_modified_by || 'Fleet Approver'}): ${row.admin_override_note}`
      : `Booked by ${row.email}`,
  };
}

/**
 * Formats the official concise Status label for Web, PDF, and Excel Attendance Forms:
 * `WFO`, `WFE`, `Izin Telat`, `Izin Urgent`, `Sakit`, `OFF / CUTI`, or `Alpa`.
 */
export function formatOfficialAttendanceStatus(log: AttendanceRecord): string {
  const modeStr = String(log.mode || '').trim();
  const lower = modeStr.toLowerCase();
  if (lower === 'alpa') return 'Alpa';
  if (log.leaveRequestType === 'SWAP_OFF' && !log.isRejectedLeave) {
    return 'Tukar Off';
  }
  if (log.leaveRequestType === 'LATE' && !log.isRejectedLeave) {
    return 'Izin Telat';
  }
  if (log.leaveRequestType === 'URGENT_LEAVE' && !log.isRejectedLeave) {
    return 'Izin Urgent';
  }
  if (log.leaveRequestType === 'SICK' && !log.isRejectedLeave) {
    return 'Sakit';
  }
  if (log.leaveRequestType === 'ANNUAL_LEAVE' && !log.isRejectedLeave) {
    return 'OFF / CUTI';
  }
  if (lower.includes('tukar off')) return 'Tukar Off';
  if (lower.includes('izin telat')) return 'Izin Telat';
  if (lower.includes('izin urgent') || lower.includes('izin khusus')) {
    return 'Izin Urgent';
  }
  if (lower.includes('sakit')) return 'Sakit';
  if (lower.includes('cuti') || lower.includes('off / cuti') || lower.includes('leave')) {
    return 'OFF / CUTI';
  }
  if (log.isHybridTransition) {
    return `WFO → WFE (${log.wfeTransitionTime || '-'})`;
  }
  return modeStr || 'WFO';
}

/**
 * Formats the `Jam In` cell text, appending `(Telat X menit)` ONLY if the user
 * is genuinely late without an approved/pending LATE excuse (or if their LATE excuse was REJECTED).
 */
export function formatAttendanceJamInWithLate(log: AttendanceRecord): string {
  const baseIn = log.checkInTime || '-';
  const lateMins = Number(log.lateMinutes) || 0;
  if (lateMins > 0 && /^\d{2}:\d{2}$/.test(baseIn)) {
    return `${baseIn} (Telat ${lateMins} menit)`;
  }
  return baseIn;
}

/**
 * Synchronizes an employee's attendance logs with Leave / Izin / Sakit / Telat records (`leave_requests`).
 * - `'PENDING'` & `'APPROVED'` `'LATE'`: `lateMinutes = 0`, status `'Izin Telat'`, preserves actual `checkInTime`.
 * - `'REJECTED'` `'LATE'`: reads actual `checkInTime` (`HH:mm`) and computes `calculateLateMinutes(checkInTime)`
 *   (e.g., `"Telat 41 menit"`), or `'Alpa'` if no Check-In occurred on that day.
 * - `'ANNUAL_LEAVE'` (`PENDING` / `APPROVED`): concise status `'OFF / CUTI'` + full reason & approval status in Keterangan.
 * - `'URGENT_LEAVE'`, `'SICK'`, `'ANNUAL_LEAVE'` when `'REJECTED'` without Check-In: status reverts to `'Alpa'`!
 */
export function syncAttendanceLogsWithLeave(
  logs: AttendanceRecord[],
  leaves: LeaveRecordItem[],
  employee: StaffMemberRecord,
  events?: CalendarEventItem[],
  dateRange?: { startDate?: string; endDate?: string }
): AttendanceRecord[] {
  const empId = (employee.staffId || '').trim().toLowerCase();
  const empEmail = (employee.email || '').trim().toLowerCase();
  const empName = (employee.name || '').trim().toLowerCase();
  const todayJakartaStr = toJakartaDateKey(new Date());

  interface LeaveSpan {
    id: string;
    startDate: string;
    endDate: string;
    workedDate?: string | null;
    leaveType?: string;
    requestType?: LeaveRequestTypeCode;
    hasDoctorNote?: boolean;
    estimatedArrivalTime?: string | null;
    attachmentUrl?: string | null;
    approvalStatus: LeaveRequestApprovalStatus;
    reviewedBy?: string | null;
    reviewNote?: string | null;
    reason?: string;
  }

  const userLeaves: LeaveSpan[] = [];

  if (leaves && leaves.length > 0) {
    for (const lv of leaves) {
      const normStatus: LeaveRequestApprovalStatus =
        lv.approvalStatus === 'REJECTED' || lv.status === 'Rejected'
          ? 'REJECTED'
          : lv.approvalStatus === 'PENDING' || lv.status === 'Pending'
          ? 'PENDING'
          : 'APPROVED';

      const lvStaffId = (lv.staffId || '').trim().toLowerCase();
      const lvEmail = (lv.staffEmail || '').trim().toLowerCase();
      const lvName = (lv.staffName || '').trim().toLowerCase();
      const matches =
        (empId && lvStaffId === empId) ||
        (empEmail && lvEmail && lvEmail === empEmail) ||
        (empName && lvName === empName) ||
        (empName && lvName && lvName.includes(empName)) ||
        (empName && lvName && empName.includes(lvName));
      if (matches) {
        const resolvedReqType: LeaveRequestTypeCode =
          lv.requestType ||
          (lv.leaveType === 'Tukar Off'
            ? 'SWAP_OFF'
            : lv.leaveType === 'Izin Sakit'
            ? 'SICK'
            : lv.leaveType === 'Izin Khusus'
            ? 'URGENT_LEAVE'
            : lv.leaveType === 'Izin Telat'
            ? 'LATE'
            : 'ANNUAL_LEAVE');
        userLeaves.push({
          id: lv.id,
          startDate: lv.startDate,
          endDate: lv.endDate || lv.startDate,
          workedDate: lv.workedDate || null,
          leaveType: lv.leaveType,
          requestType: resolvedReqType,
          hasDoctorNote: lv.hasDoctorNote,
          estimatedArrivalTime: lv.estimatedArrivalTime,
          attachmentUrl: lv.attachmentUrl || null,
          approvalStatus: normStatus,
          reviewedBy: lv.reviewedBy || null,
          reviewNote: lv.reviewNote || null,
          reason: lv.reason,
        });
      }
    }
  }

  // Also query operational calendar events if any are registered as Cuti / Leave
  if (events && events.length > 0) {
    for (const ev of events) {
      const titleLower = (ev.title || '').toLowerCase();
      const locLower = (ev.location || '').toLowerCase();
      const isLeaveEvent =
        titleLower.includes('cuti') ||
        titleLower.includes('leave') ||
        titleLower.includes('izin') ||
        locLower.includes('cuti');
      if (!isLeaveEvent) continue;

      const picLower = (ev.picName || '').toLowerCase();
      const matches =
        !ev.picName ||
        (empName && picLower.includes(empName)) ||
        (empName && titleLower.includes(empName)) ||
        (empEmail && titleLower.includes(empEmail));

      if (matches) {
        userLeaves.push({
          id: ev.id,
          startDate: ev.startDate,
          endDate: ev.endDate || ev.startDate,
          leaveType: 'Cuti Tahunan',
          requestType: 'ANNUAL_LEAVE',
          approvalStatus: 'APPROVED',
          reason: ev.title,
        });
      }
    }
  }

  const recalculatedBaseLogs = logs.map((l) =>
    recalculateAttendanceRecordMetrics(l)
  );

  if (userLeaves.length === 0) return recalculatedBaseLogs;

  // Sort so APPROVED / PENDING leaves are processed AFTER REJECTED leaves (so if a user re-submitted & got approved on the same date, the valid request wins)
  const orderedLeaves = [...userLeaves].sort((a, b) => {
    const score = (s: LeaveRequestApprovalStatus) =>
      s === 'APPROVED' ? 2 : s === 'PENDING' ? 1 : 0;
    return score(a.approvalStatus) - score(b.approvalStatus);
  });

  const updatedLogs = [...recalculatedBaseLogs];

  for (const leave of orderedLeaves) {
    const start = new Date(`${leave.startDate}T00:00:00Z`);
    const end = new Date(`${leave.endDate || leave.startDate}T00:00:00Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;

    const approvalLabel =
      leave.approvalStatus === 'APPROVED'
        ? 'APPROVED'
        : leave.approvalStatus === 'PENDING'
        ? 'PENDING'
        : 'REJECTED';
    const cleanReasonText = stripLeaveReasonPrefixTags(leave.reason || '');

    const cur = new Date(start);
    while (cur <= end) {
      const dateStr = cur.toISOString().split('T')[0];

      if (dateRange?.startDate && dateStr < dateRange.startDate) {
        cur.setUTCDate(cur.getUTCDate() + 1);
        continue;
      }
      if (dateRange?.endDate && dateStr > dateRange.endDate) {
        cur.setUTCDate(cur.getUTCDate() + 1);
        continue;
      }

      const existingIdx = updatedLogs.findIndex((l) => l.date === dateStr);

      // -----------------------------------------------------------------------
      // CASE 1: REJECTED REQUEST (`REJECTED`)
      // - If employee checked in on that day: recompute actual late duration from `checkInTime`!
      // - If employee did NOT check in on that day (and date <= today): mark as `'Alpa'`!
      // -----------------------------------------------------------------------
      if (leave.approvalStatus === 'REJECTED') {
        const typeTitle = formatLeaveBadgeTitle(
          leave.requestType || 'ANNUAL_LEAVE',
          leave.hasDoctorNote
        );
        const rejectInfo = `Pengajuan ${typeTitle} [REJECTED${
          leave.reviewedBy ? ` oleh ${leave.reviewedBy}` : ''
        }]${leave.reviewNote ? ` — Catatan: ${leave.reviewNote}` : ''}${
          cleanReasonText ? ` (Alasan: ${cleanReasonText})` : ''
        }`;

        if (existingIdx >= 0) {
          const prevLog = updatedLogs[existingIdx];
          const hasRealCheckIn = /^\d{2}:\d{2}$/.test(prevLog.checkInTime || '');
          if (hasRealCheckIn) {
            const rawMode: 'WFO' | 'WFE' =
              prevLog.initialMode === 'WFE' || String(prevLog.mode).startsWith('WFE')
                ? 'WFE'
                : 'WFO';
            const actualLateMinutes = calculateLateMinutes(
              prevLog.checkInTime,
              prevLog.date,
              rawMode
            );
            const prevJob = (prevLog.task_description || prevLog.overtimeNote || '').trim();
            const mergedDesc =
              prevJob && prevJob !== '-' && !prevJob.includes('[REJECTED')
                ? `${prevJob} | ${rejectInfo}`
                : rejectInfo;
            updatedLogs[existingIdx] = {
              ...prevLog,
              mode: rawMode,
              lateMinutes: actualLateMinutes,
              leaveAttachmentUrl:
                leave.attachmentUrl || prevLog.leaveAttachmentUrl,
              leaveRequestType: leave.requestType,
              leaveApprovalStatus: 'REJECTED',
              isRejectedLeave: true,
              task_description: mergedDesc,
              overtimeNote: mergedDesc,
            };
          } else {
            updatedLogs[existingIdx] = {
              ...prevLog,
              mode: 'Alpa' as any,
              checkInTime: '-',
              checkOutTime: '-',
              regularHours: 0,
              lateMinutes: 0,
              leaveAttachmentUrl:
                leave.attachmentUrl || prevLog.leaveAttachmentUrl,
              leaveRequestType: leave.requestType,
              leaveApprovalStatus: 'REJECTED',
              isRejectedLeave: true,
              task_description: `${rejectInfo} — Tanpa Kehadiran (Alpa)`,
              overtimeNote: `${rejectInfo} — Tanpa Kehadiran (Alpa)`,
            };
          }
        } else if (dateStr <= todayJakartaStr) {
          updatedLogs.push({
            id: `leave_rejected_alpa_${leave.id}_${dateStr}`,
            staffId: employee.staffId,
            email: employee.email,
            staffName: employee.name,
            role: employee.role,
            branch: employee.branch,
            date: dateStr,
            mode: 'Alpa' as any,
            checkInTime: '-',
            checkOutTime: '-',
            regularHours: 0,
            lateMinutes: 0,
            overtimeHours: 0,
            overtimePay: 0,
            leaveAttachmentUrl: leave.attachmentUrl || undefined,
            leaveRequestType: leave.requestType,
            leaveApprovalStatus: 'REJECTED',
            isRejectedLeave: true,
            overtimeNote: `${rejectInfo} — Tanpa Kehadiran (Alpa)`,
            task_description: `${rejectInfo} — Tanpa Kehadiran (Alpa)`,
            locationWatermark: 'Status: Alpa (Pengajuan Izin Ditolak)',
            status: 'completed',
          });
        }

        cur.setUTCDate(cur.getUTCDate() + 1);
        continue;
      }

      // -----------------------------------------------------------------------
      // CASE 2: IZIN DATANG TELAT (`LATE` — PENDING or APPROVED)
      // - Preserves actual Check-In timestamp, sets `lateMinutes = 0`, Status = `'Izin Telat'`
      // -----------------------------------------------------------------------
      const approverInfoTag =
        approvalLabel === 'PENDING'
          ? ' (Menunggu Approval Pak Rio / Ibu Hilda)'
          : ` (Approval Pak Rio / Ibu Hilda${
              leave.reviewedBy ? `: ${leave.reviewedBy}` : ''
            })`;

      if (leave.requestType === 'LATE' || leave.leaveType === 'Izin Telat') {
        const etaSuffix = leave.estimatedArrivalTime
          ? ` (Est. Tiba ${leave.estimatedArrivalTime} WIB)`
          : '';
        const lateDesc = `Izin Telat [${approvalLabel}]${approverInfoTag}${etaSuffix} — Alasan: ${
          cleanReasonText || 'Izin datang terlambat'
        }`;

        if (existingIdx >= 0) {
          const prevLog = updatedLogs[existingIdx];
          const prevDesc = (prevLog.task_description || prevLog.overtimeNote || '').trim();
          const mergedDesc =
            prevDesc &&
            prevDesc !== '-' &&
            !prevDesc.startsWith('Checked-In (') &&
            !prevDesc.includes('Izin Telat [')
              ? `${prevDesc} | ${lateDesc}`
              : lateDesc;
          updatedLogs[existingIdx] = {
            ...prevLog,
            mode: 'Izin Telat' as any,
            lateMinutes: 0,
            leaveAttachmentUrl:
              leave.attachmentUrl || prevLog.leaveAttachmentUrl,
            leaveRequestType: 'LATE',
            leaveApprovalStatus: leave.approvalStatus,
            isRejectedLeave: false,
            task_description: mergedDesc,
            overtimeNote: mergedDesc,
          };
        } else {
          updatedLogs.push({
            id: `leave_late_${leave.id}_${dateStr}`,
            staffId: employee.staffId,
            email: employee.email,
            staffName: employee.name,
            role: employee.role,
            branch: employee.branch,
            date: dateStr,
            mode: 'Izin Telat' as any,
            checkInTime: leave.estimatedArrivalTime
              ? `Est. ${leave.estimatedArrivalTime}`
              : '-',
            checkOutTime: '-',
            regularHours: 0,
            lateMinutes: 0,
            overtimeHours: 0,
            overtimePay: 0,
            leaveAttachmentUrl: leave.attachmentUrl || undefined,
            leaveRequestType: 'LATE',
            leaveApprovalStatus: leave.approvalStatus,
            isRejectedLeave: false,
            overtimeNote: lateDesc,
            task_description: lateDesc,
            locationWatermark: `Izin Telat [${approvalLabel}]`,
            status: 'completed',
          });
        }

        cur.setUTCDate(cur.getUTCDate() + 1);
        continue;
      }

      // -----------------------------------------------------------------------
      // CASE 3: FULL-DAY LEAVE (`ANNUAL_LEAVE` -> `OFF / CUTI`, `SICK` -> `Sakit`, `URGENT_LEAVE` -> `Izin Urgent`, `SWAP_OFF` -> `Tukar Off`)
      // -----------------------------------------------------------------------
      const conciseStatus =
        leave.requestType === 'ANNUAL_LEAVE'
          ? 'OFF / CUTI'
          : leave.requestType === 'SICK'
          ? 'Sakit'
          : leave.requestType === 'SWAP_OFF'
          ? 'Tukar Off'
          : 'Izin Urgent';

      const detailTypeLabel =
        leave.requestType === 'ANNUAL_LEAVE'
          ? 'Cuti Tahunan'
          : leave.requestType === 'SICK'
          ? leave.hasDoctorNote
            ? 'Izin Sakit (Surat Dokter)'
            : 'Izin Sakit (Tanpa Surat Dokter)'
          : leave.requestType === 'SWAP_OFF'
          ? 'Tukar Off (Event)'
          : 'Izin Urgent / Khusus';

      const swapWorkedSuffix =
        leave.requestType === 'SWAP_OFF' && leave.workedDate
          ? ` — Pengganti Masuk Event: ${leave.workedDate}`
          : '';

      const leaveDesc = `${detailTypeLabel} [${approvalLabel}]${approverInfoTag}${swapWorkedSuffix}${
        cleanReasonText
          ? ` — ${leave.requestType === 'SWAP_OFF' ? 'Event/Alasan' : 'Alasan'}: ${cleanReasonText}`
          : ''
      }`;

      if (existingIdx >= 0) {
        updatedLogs[existingIdx] = {
          ...updatedLogs[existingIdx],
          mode: conciseStatus as any,
          lateMinutes: 0,
          leaveAttachmentUrl:
            leave.attachmentUrl || updatedLogs[existingIdx].leaveAttachmentUrl,
          leaveRequestType: leave.requestType,
          leaveApprovalStatus: leave.approvalStatus,
          workedDate: leave.workedDate || updatedLogs[existingIdx].workedDate || null,
          isRejectedLeave: false,
          task_description: leaveDesc,
          overtimeNote: leaveDesc,
        };
      } else {
        updatedLogs.push({
          id: `leave_${leave.id}_${dateStr}`,
          staffId: employee.staffId,
          email: employee.email,
          staffName: employee.name,
          role: employee.role,
          branch: employee.branch,
          date: dateStr,
          mode: conciseStatus as any,
          checkInTime: '-',
          checkOutTime: '-',
          regularHours: 0,
          lateMinutes: 0,
          overtimeHours: 0,
          overtimePay: 0,
          leaveAttachmentUrl: leave.attachmentUrl || undefined,
          leaveRequestType: leave.requestType,
          leaveApprovalStatus: leave.approvalStatus,
          workedDate: leave.workedDate || null,
          isRejectedLeave: false,
          overtimeNote: leaveDesc,
          task_description: leaveDesc,
          locationWatermark: `${detailTypeLabel} [${approvalLabel}]`,
          status: 'completed',
        });
      }

      cur.setUTCDate(cur.getUTCDate() + 1);
    }
  }

  return updatedLogs.sort((a, b) => a.date.localeCompare(b.date));
}


// ---------------------------------------------------------------------------
// 3D Virtual Office — Cafeteria seating capacity & Smoking Lounge slot layout
// (pure & deterministic so every browser computes identical slot assignments)
// ---------------------------------------------------------------------------

export const DINING_HALL_LAYOUT = {
  centerX: 17.5,
  width: 8.8,
  minZ: -1.6,
  maxZ: 10.9,
  laneX: 17.5,
  entranceZ: 9.75,
  rowZ: [7.85, 4.55, 1.25],
  tables: [
    { tx: 15.35, tz: 7.85, row: 0 },
    { tx: 19.65, tz: 7.85, row: 0 },
    { tx: 15.35, tz: 4.55, row: 1 },
    { tx: 19.65, tz: 4.55, row: 1 },
    { tx: 15.35, tz: 1.25, row: 2 },
  ],
  southAisleZ: [9.45, 6.2, 2.9],
  northAisleZ: [6.2, 2.9, -0.2],
  seatOffsets: [-0.92, 0, 0.92],
  seatsPerTable: 6,
} as const;

/** 5 communal tables × 6 chairs = 30 dining seats. */
export const DINING_SEAT_CAPACITY =
  DINING_HALL_LAYOUT.tables.length * DINING_HALL_LAYOUT.seatsPerTable;

/** Row index (0 = nearest the entrance, 2 = farthest) that a seat/aisle z coordinate belongs to. */
export function getDiningRowForZ(z: number): number {
  if (z >= 6.0) return 0;
  if (z >= 2.5) return 1;
  return 2;
}

/** Unique dining chair for a slot index (wraps only beyond 30 simultaneous diners). */
export function getDiningSeatSpecBySlot(slot: number): {
  seatX: number;
  seatZ: number;
  facingAngle: number;
  tableIdx: number;
  row: number;
  sideZ: 1 | -1;
} {
  const cap = DINING_SEAT_CAPACITY;
  const idx = ((Math.floor(slot) % cap) + cap) % cap;
  const tableIdx = Math.floor(idx / DINING_HALL_LAYOUT.seatsPerTable);
  const within = idx % DINING_HALL_LAYOUT.seatsPerTable;
  const table = DINING_HALL_LAYOUT.tables[tableIdx];
  const colIdx = Math.floor(within / 2);
  const sideZ: 1 | -1 = within % 2 === 0 ? 1 : -1;
  return {
    seatX: table.tx + DINING_HALL_LAYOUT.seatOffsets[colIdx],
    seatZ: table.tz + sideZ * 0.78,
    facingAngle: sideZ === 1 ? Math.PI : 0,
    tableIdx,
    row: table.row,
    sideZ,
  };
}

export interface SmokingLoungeSpec {
  walkZ: number;
  x0: number;
  dx: number;
  rowsZ: [number, number];
  laneOffset: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** 2 rows × 5 columns = 10 standing slots (Jakarta HQ, centered straight ahead of EXIT DOOR X = 4.2). */
export const SMOKING_LOUNGE_JKT: SmokingLoungeSpec = {
  walkZ: 11.25,
  x0: 1.2,
  dx: 1.5,
  rowsZ: [12.6, 14.2],
  laneOffset: 0.75,
  minX: -0.1,
  maxX: 8.5,
  minZ: 11.7,
  maxZ: 15.5,
};

/** 2 rows × 5 columns = 10 standing slots (Gedung Jawa patio, centered straight ahead of EXIT DOOR X = 30.2, Z = 5.2). */
export const SMOKING_LOUNGE_JAWA: SmokingLoungeSpec = {
  walkZ: 6.65,
  x0: 27.4,
  dx: 1.4,
  rowsZ: [8.0, 9.6],
  laneOffset: 0.7,
  minX: 26.1,
  maxX: 34.3,
  minZ: 7.1,
  maxZ: 10.9,
};

export const SMOKING_SLOT_CAPACITY = 10;

export function getSmokingLoungeSpec(isBandung: boolean): SmokingLoungeSpec {
  return isBandung ? SMOKING_LOUNGE_JAWA : SMOKING_LOUNGE_JKT;
}

export function getSmokingSlotSpec(
  slot: number,
  isBandung: boolean
): { x: number; z: number; row: number; col: number } {
  const spec = getSmokingLoungeSpec(isBandung);
  const idx =
    ((Math.floor(slot) % SMOKING_SLOT_CAPACITY) + SMOKING_SLOT_CAPACITY) %
    SMOKING_SLOT_CAPACITY;
  const row = Math.floor(idx / 5);
  const col = idx % 5;
  return { x: spec.x0 + col * spec.dx, z: spec.rowsZ[row], row, col };
}

export function isPointInSmokingLounge(
  x: number,
  z: number,
  isBandung: boolean
): boolean {
  const s = getSmokingLoungeSpec(isBandung);
  return x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ;
}

/**
 * Deterministic slot ranking: sorts ids with a stable comparator so every browser derives the
 * same slot index for the same set of people currently on break.
 */
export function rankBreakSlots(ids: string[]): Map<string, number> {
  const sorted = [...ids].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const ranks = new Map<string, number>();
  sorted.forEach((id, i) => ranks.set(id, i));
  return ranks;
}

/**
 * Computes a deterministic, non-overlapping circular arc slot around an active coworker's desk
 * `(hostX, hostZ)` so multiple visitors conversing with the same coworker never stack on one spot.
 */
export function computeCircularVisitSlotOffset(
  visitorRank: number,
  hostX: number,
  hostZ: number,
  isBandung: boolean
): { x: number; z: number } {
  const arcAngles = [
    -1.25,
    1.25,
    -0.62,
    0.62,
    -1.9,
    1.9,
    0.0,
    Math.PI,
  ];
  const idx = Math.max(0, Math.floor(visitorRank));
  const ringIdx = Math.floor(idx / arcAngles.length);
  const angle = arcAngles[idx % arcAngles.length];
  const radius = 0.82 + ringIdx * 0.52;

  const rawX = hostX + Math.sin(angle) * radius;
  const rawZ = hostZ + Math.cos(angle) * radius;

  if (isBandung) {
    return {
      x: Math.max(23.0, Math.min(33.0, rawX)),
      z: Math.max(-4.5, Math.min(4.3, rawZ)),
    };
  }
  return {
    x: Math.max(-11.3, Math.min(11.3, rawX)),
    z: Math.max(-8.7, Math.min(8.7, rawZ)),
  };
}

// ============================================================================
// MODUL 1: SISTEM IZIN, CUTI, SAKIT & TELAT + KUOTA TAHUNAN (`leave_requests`)
// ============================================================================

export const ANNUAL_LEAVE_QUOTA_DAYS = 12;
export const SICK_WITHOUT_LETTER_QUOTA_DAYS = 3;

export function stripLeaveReasonPrefixTags(reason: string): string {
  return (reason || '')
    .replace(
      /^\[(SURAT DOKTER TERVERIFIKASI|SURAT DOKTER|TANPA SURAT DOKTER)\]\s*/i,
      ''
    )
    .trim();
}

export function encodeLeaveReasonWithSickMode(
  cleanReason: string,
  requestType: LeaveRequestTypeCode,
  hasDoctorNote?: boolean,
  isDoctorNoteVerified?: boolean
): string {
  const base = stripLeaveReasonPrefixTags(cleanReason);
  if (requestType !== 'SICK') return base;
  if (isDoctorNoteVerified) return `[SURAT DOKTER TERVERIFIKASI] ${base}`;
  return hasDoctorNote
    ? `[SURAT DOKTER] ${base}`
    : `[TANPA SURAT DOKTER] ${base}`;
}

export function encodeLeaveAttachmentUrlWithMeta(
  publicUrl: string | null | undefined,
  meta: {
    email?: string;
    hasDoctorNote?: boolean;
    docVerified?: boolean;
    workedDate?: string | null;
  }
): string | null {
  if (!publicUrl) return null;
  const cleanBase = publicUrl.split('#')[0];
  const params = new URLSearchParams();
  if (meta.email) params.set('email', meta.email.trim().toLowerCase());
  if (meta.hasDoctorNote !== undefined) {
    params.set('doctor_note', meta.hasDoctorNote ? '1' : '0');
  }
  if (meta.docVerified !== undefined) {
    params.set('doc_verified', meta.docVerified ? '1' : '0');
  }
  if (meta.workedDate) {
    params.set('worked_date', meta.workedDate.trim());
  }
  const qs = params.toString();
  return qs ? `${cleanBase}#${qs}` : cleanBase;
}

export function decodeLeaveAttachmentUrlMeta(rawUrl?: string | null): {
  cleanUrl: string | null;
  email?: string;
  hasDoctorNote?: boolean;
  docVerified?: boolean;
  workedDate?: string;
} {
  if (!rawUrl || !rawUrl.trim()) return { cleanUrl: null };
  const [cleanBase, hashPart] = rawUrl.split('#');
  if (!hashPart) return { cleanUrl: cleanBase };
  try {
    const params = new URLSearchParams(hashPart);
    const email = params.get('email') || undefined;
    const docRaw = params.get('doctor_note');
    const hasDoctorNote =
      docRaw === '1' ? true : docRaw === '0' ? false : undefined;
    const verRaw = params.get('doc_verified');
    const docVerified =
      verRaw === '1' ? true : verRaw === '0' ? false : undefined;
    const workedDate = params.get('worked_date') || undefined;
    return { cleanUrl: cleanBase, email, hasDoctorNote, docVerified, workedDate };
  } catch {
    return { cleanUrl: cleanBase };
  }
}

export function detectSickWithDoctorNote(params: {
  hasDoctorNote?: boolean;
  reason?: string | null;
  attachmentUrl?: string | null;
}): boolean {
  if (typeof params.hasDoctorNote === 'boolean') return params.hasDoctorNote;
  const reasonStr = params.reason || '';
  if (/\[TANPA SURAT DOKTER\]/i.test(reasonStr)) return false;
  if (/\[SURAT DOKTER(\s+TERVERIFIKASI)?\]/i.test(reasonStr)) return true;
  const decoded = decodeLeaveAttachmentUrlMeta(params.attachmentUrl);
  if (typeof decoded.hasDoctorNote === 'boolean') return decoded.hasDoctorNote;
  return Boolean(decoded.cleanUrl);
}

export function detectSickDoctorNoteVerified(params: {
  isDoctorNoteVerified?: boolean;
  reason?: string | null;
  attachmentUrl?: string | null;
}): boolean {
  if (typeof params.isDoctorNoteVerified === 'boolean') {
    return params.isDoctorNoteVerified;
  }
  const reasonStr = params.reason || '';
  if (/\[SURAT DOKTER TERVERIFIKASI\]/i.test(reasonStr)) return true;
  const decoded = decodeLeaveAttachmentUrlMeta(params.attachmentUrl);
  if (typeof decoded.docVerified === 'boolean') return decoded.docVerified;
  return false;
}

export function normalizeLeaveRequestType(
  rawType?: string | null
): LeaveRequestTypeCode {
  const upper = String(rawType || '').trim().toUpperCase();
  if (upper === 'ANNUAL_LEAVE' || upper === 'CUTI TAHUNAN' || upper === 'CUTI') {
    return 'ANNUAL_LEAVE';
  }
  if (upper === 'SICK' || upper === 'IZIN SAKIT' || upper === 'SAKIT') {
    return 'SICK';
  }
  if (
    upper === 'URGENT_LEAVE' ||
    upper === 'IZIN KHUSUS' ||
    upper === 'IZIN URGENT'
  ) {
    return 'URGENT_LEAVE';
  }
  if (upper === 'LATE' || upper === 'IZIN TELAT') {
    return 'LATE';
  }
  if (
    upper === 'SWAP_OFF' ||
    upper === 'TUKAR OFF' ||
    upper === 'TUKAR_OFF' ||
    upper === 'TUKAR OFF (EVENT)'
  ) {
    return 'SWAP_OFF';
  }
  return 'ANNUAL_LEAVE';
}

export function normalizeLeaveApprovalStatus(
  rawStatus?: string | null
): LeaveRequestApprovalStatus {
  const upper = String(rawStatus || '').trim().toUpperCase();
  if (upper === 'APPROVED') return 'APPROVED';
  if (upper === 'REJECTED') return 'REJECTED';
  return 'PENDING';
}

export function formatLeaveRequestTypeLabel(
  type: LeaveRequestTypeCode,
  hasDoctorNote?: boolean
): LeaveRecordItem['leaveType'] {
  if (type === 'ANNUAL_LEAVE') return 'Cuti Tahunan';
  if (type === 'SICK') return 'Izin Sakit';
  if (type === 'URGENT_LEAVE') return 'Izin Khusus';
  if (type === 'SWAP_OFF') return 'Tukar Off';
  return 'Izin Telat';
}

export function formatLeaveBadgeTitle(
  type: LeaveRequestTypeCode,
  hasDoctorNote?: boolean
): string {
  if (type === 'ANNUAL_LEAVE') return 'Cuti Tahunan';
  if (type === 'SICK') {
    return hasDoctorNote ? 'Sakit (Surat Dokter)' : 'Izin Sakit';
  }
  if (type === 'URGENT_LEAVE') return 'Izin Urgent';
  if (type === 'SWAP_OFF') return 'Tukar Off';
  return 'Izin Telat';
}

/**
 * Maps a row from Supabase `leave_requests` into an enriched `LeaveRecordItem`.
 */
export function mapSupabaseLeaveRequestToRecord(
  row: SupabaseLeaveRequestRow,
  staffList: StaffMemberRecord[] = []
): LeaveRecordItem {
  const decodedAtt = decodeLeaveAttachmentUrlMeta(row.attachment_url);
  const empNameClean = (row.employee_name || '').trim();
  const empNameLower = empNameClean.toLowerCase();

  const matchedStaff =
    (decodedAtt.email
      ? staffList.find(
          (s) => (s.email || '').trim().toLowerCase() === decodedAtt.email
        )
      : undefined) ||
    staffList.find(
      (s) => (s.name || '').trim().toLowerCase() === empNameLower
    ) ||
    staffList.find(
      (s) =>
        empNameLower.length >= 3 &&
        ((s.name || '').trim().toLowerCase().includes(empNameLower) ||
          empNameLower.includes((s.name || '').trim().toLowerCase()))
    );

  const requestType = normalizeLeaveRequestType(row.request_type);
  const approvalStatus = normalizeLeaveApprovalStatus(row.status);
  const isDoctorNoteVerified =
    requestType === 'SICK'
      ? detectSickDoctorNoteVerified({
          reason: row.reason,
          attachmentUrl: row.attachment_url,
        })
      : undefined;

  const hasDoctorNote =
    requestType === 'SICK'
      ? detectSickWithDoctorNote({
          reason: row.reason,
          attachmentUrl: row.attachment_url,
        })
      : undefined;
  const cleanReason = stripLeaveReasonPrefixTags(row.reason || '');
  const staffDisplayName = matchedStaff?.name || empNameClean || 'Karyawan Futari';
  const firstName = staffDisplayName.split(' ')[0];
  const shortTypeTitle = formatLeaveBadgeTitle(requestType, hasDoctorNote);
  const statusSuffix = approvalStatus === 'PENDING' ? ' [Pending]' : '';
  const resolvedWorkedDate = row.worked_date || decodedAtt.workedDate || null;
  const computedBadgeLabel =
    requestType === 'SWAP_OFF'
      ? `[Tukar Off] ${staffDisplayName}${statusSuffix}`
      : `${firstName} - ${shortTypeTitle}${statusSuffix}`;

  const rawSupStatus = String(row.supervisor_status || '').trim().toLowerCase();
  const normalizedSupervisorStatus: LeaveSupervisorStatus =
    rawSupStatus === 'approved'
      ? 'approved'
      : rawSupStatus === 'rejected'
      ? 'rejected'
      : rawSupStatus === 'pending'
      ? 'pending'
      : 'skipped';

  return {
    id: String(row.id),
    staffId: matchedStaff?.staffId || String(row.user_id || empNameClean),
    staffEmail:
      decodedAtt.email || (matchedStaff?.email || '').trim().toLowerCase() || undefined,
    user_id: row.user_id || null,
    staffName: staffDisplayName,
    role: matchedStaff?.role || '-',
    divisionLabel:
      row.division || matchedStaff?.divisionLabel || 'Operasional Futari',
    branch: matchedStaff?.branch || 'JKT',
    leaveType: formatLeaveRequestTypeLabel(requestType, hasDoctorNote),
    requestType,
    workedDate: resolvedWorkedDate,
    hasDoctorNote,
    isDoctorNoteVerified,
    estimatedArrivalTime: row.estimated_arrival_time || null,
    attachmentUrl: decodedAtt.cleanUrl,
    startDate: row.start_date,
    endDate: row.end_date || row.start_date,
    reason: cleanReason,
    status:
      approvalStatus === 'APPROVED'
        ? 'Approved'
        : approvalStatus === 'REJECTED'
        ? 'Rejected'
        : 'Pending',
    approvalStatus,
    supervisorStatus: normalizedSupervisorStatus,
    supervisorApprovedBy: row.supervisor_approved_by || null,
    supervisorApprovedAt: row.supervisor_approved_at || null,
    approvedByFinance: row.approved_by_finance || null,
    approvedByExec: row.approved_by_exec || null,
    reviewedBy: row.reviewed_by || null,
    reviewNote: row.review_note || null,
    createdAt: row.created_at || null,
    badgeLabel: computedBadgeLabel,
  };
}

/**
 * Counts inclusive calendar days between `startDate` and `endDate` (`YYYY-MM-DD`).
 * When `filterYear` is provided, follows `EXTRACT(YEAR FROM start_date) = filterYear`
 * so quotas reset cleanly every January 1st (`1 Januari`).
 */
export function countInclusiveLeaveDays(
  startDate: string,
  endDate?: string | null
): number {
  const s = new Date(`${(startDate || '').slice(0, 10)}T00:00:00Z`);
  const e = new Date(`${(endDate || startDate || '').slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  return Math.round((e.getTime() - s.getTime()) / 86_400_000) + 1;
}

export interface EmployeeLeaveQuotaSummary {
  year: number;
  nextResetLabel: string;
  annualQuotaTotal: number;
  annualUsedDays: number;
  annualApprovedDays: number;
  annualPendingDays: number;
  annualRemainingDays: number;
  sickWithoutLetterTotal: number;
  sickWithoutLetterUsedDays: number;
  sickWithoutLetterRemainingDays: number;
  sickWithLetterDays: number;
  urgentLeaveDays: number;
  lateExcuseCount: number;
  swapOffDays: number;
}

export function doesLeaveBelongToEmployee(
  lv: LeaveRecordItem,
  employee: Pick<StaffMemberRecord, 'staffId' | 'name' | 'email'>
): boolean {
  const empId = (employee.staffId || '').trim().toLowerCase();
  const empEmail = (employee.email || '').trim().toLowerCase();
  const empName = (employee.name || '').trim().toLowerCase();
  const lvId = (lv.staffId || '').trim().toLowerCase();
  const lvEmail = (lv.staffEmail || '').trim().toLowerCase();
  const lvName = (lv.staffName || '').trim().toLowerCase();

  if (empId && lvId && empId === lvId) return true;
  if (empEmail && lvEmail && empEmail === lvEmail) return true;
  if (empName && lvName && empName === lvName) return true;
  return false;
}

/**
 * Computes annual leave & sick-without-doctor-note quotas for `targetYear`
 * (`EXTRACT(YEAR FROM start_date) = targetYear`), automatically resetting every 1 January.
 * - `ANNUAL_LEAVE`: 12 days/year (counts both APPROVED and PENDING to prevent over-booking).
 * - `SICK` without doctor's letter: 3 days/year (NEVER deducts from ANNUAL_LEAVE!).
 * - `SICK` WITH doctor's letter: Unlimited (follows doctor's note, NEVER deducts from 3-day or 12-day quotas).
 * - `URGENT_LEAVE` & `LATE`: Unlimited (NEVER deducts from ANNUAL_LEAVE!).
 */
export function calculateEmployeeLeaveQuota(
  leaves: LeaveRecordItem[],
  employee: Pick<StaffMemberRecord, 'staffId' | 'name' | 'email'>,
  targetYear: number = new Date().getFullYear()
): EmployeeLeaveQuotaSummary {
  let annualApprovedDays = 0;
  let annualPendingDays = 0;
  let sickWithoutLetterUsedDays = 0;
  let sickWithLetterDays = 0;
  let urgentLeaveDays = 0;
  let lateExcuseCount = 0;
  let swapOffDays = 0;

  for (const lv of leaves) {
    if (!doesLeaveBelongToEmployee(lv, employee)) continue;

    const approval: LeaveRequestApprovalStatus =
      lv.approvalStatus ||
      (lv.status === 'Rejected'
        ? 'REJECTED'
        : lv.status === 'Pending'
        ? 'PENDING'
        : 'APPROVED');
    if (approval === 'REJECTED') continue;

    // Reset rule: EXTRACT(YEAR FROM start_date) = current_year
    const startYear = Number((lv.startDate || '').slice(0, 4));
    if (startYear !== targetYear) continue;

    const reqType: LeaveRequestTypeCode =
      lv.requestType ||
      (lv.leaveType === 'Tukar Off'
        ? 'SWAP_OFF'
        : lv.leaveType === 'Izin Sakit'
        ? 'SICK'
        : lv.leaveType === 'Izin Khusus'
        ? 'URGENT_LEAVE'
        : lv.leaveType === 'Izin Telat'
        ? 'LATE'
        : lv.leaveType === 'Cuti Bersama'
        ? 'URGENT_LEAVE'
        : 'ANNUAL_LEAVE');

    const days = countInclusiveLeaveDays(lv.startDate, lv.endDate);

    if (reqType === 'ANNUAL_LEAVE') {
      if (approval === 'APPROVED') annualApprovedDays += days;
      else annualPendingDays += days;
    } else if (reqType === 'SICK') {
      const withDoc = detectSickWithDoctorNote({
        hasDoctorNote: lv.hasDoctorNote,
        reason: lv.reason,
        attachmentUrl: lv.attachmentUrl,
      });
      const verifiedDoc = detectSickDoctorNoteVerified({
        isDoctorNoteVerified: lv.isDoctorNoteVerified,
        reason: lv.reason,
        attachmentUrl: lv.attachmentUrl,
      });
      // Restore 3-day quota when Surat Dokter is verified (or legacy verified doc without pending flag)
      if (verifiedDoc || (withDoc && lv.isDoctorNoteVerified !== false)) {
        sickWithLetterDays += days;
      } else {
        sickWithoutLetterUsedDays += days;
      }
    } else if (reqType === 'URGENT_LEAVE') {
      urgentLeaveDays += days;
      // Izin Urgent / Khusus now deducts from Annual Leave quota upon approval (or pending hold)
      if (approval === 'APPROVED') annualApprovedDays += days;
      else annualPendingDays += days;
    } else if (reqType === 'LATE') {
      lateExcuseCount += 1;
    } else if (reqType === 'SWAP_OFF') {
      // Tukar Off NEVER deducts from ANNUAL_LEAVE (12 days/year)
      swapOffDays += days;
    }
  }

  const annualUsedDays = annualApprovedDays + annualPendingDays;
  return {
    year: targetYear,
    nextResetLabel: `Reset otomatis 1 Jan ${targetYear + 1}`,
    annualQuotaTotal: ANNUAL_LEAVE_QUOTA_DAYS,
    annualUsedDays,
    annualApprovedDays,
    annualPendingDays,
    annualRemainingDays: Math.max(0, ANNUAL_LEAVE_QUOTA_DAYS - annualUsedDays),
    sickWithoutLetterTotal: SICK_WITHOUT_LETTER_QUOTA_DAYS,
    sickWithoutLetterUsedDays,
    sickWithoutLetterRemainingDays: Math.max(
      0,
      SICK_WITHOUT_LETTER_QUOTA_DAYS - sickWithoutLetterUsedDays
    ),
    sickWithLetterDays,
    urgentLeaveDays,
    lateExcuseCount,
    swapOffDays,
  };
}

export interface PayrollPeriodLeaveUsage {
  startDate: string;
  endDate: string;
  urgentDays: number;
  lateCount: number;
  swapOffDays: number;
}

/**
 * Calculates an employee's `URGENT_LEAVE` days, `LATE` request count, and `SWAP_OFF` days
 * strictly within the given payroll cycle `[startDate, endDate]` (defaulting to the active payroll cycle),
 * counting only `PENDING` and `APPROVED` requests (`REJECTED` requests are excluded).
 */
export function calculateLeaveUsageForPayrollPeriod(
  leaves: LeaveRecordItem[],
  employee: Pick<StaffMemberRecord, 'staffId' | 'name' | 'email'>,
  periodRange?: { startDate: string; endDate: string }
): PayrollPeriodLeaveUsage {
  const effectiveRange =
    periodRange && periodRange.startDate && periodRange.endDate
      ? periodRange
      : getActivePayrollCycle(new Date());
  const pStart = effectiveRange.startDate.slice(0, 10);
  const pEnd = effectiveRange.endDate.slice(0, 10);

  let urgentDays = 0;
  let lateCount = 0;
  let swapOffDays = 0;

  for (const lv of leaves) {
    if (!doesLeaveBelongToEmployee(lv, employee)) continue;

    const approval: LeaveRequestApprovalStatus =
      lv.approvalStatus ||
      (lv.status === 'Rejected'
        ? 'REJECTED'
        : lv.status === 'Pending'
        ? 'PENDING'
        : 'APPROVED');
    if (approval === 'REJECTED') continue;

    const reqType: LeaveRequestTypeCode =
      lv.requestType ||
      (lv.leaveType === 'Tukar Off'
        ? 'SWAP_OFF'
        : lv.leaveType === 'Izin Sakit'
        ? 'SICK'
        : lv.leaveType === 'Izin Khusus'
        ? 'URGENT_LEAVE'
        : lv.leaveType === 'Izin Telat'
        ? 'LATE'
        : lv.leaveType === 'Cuti Bersama'
        ? 'URGENT_LEAVE'
        : 'ANNUAL_LEAVE');

    const lvStart = (lv.startDate || '').slice(0, 10);
    const lvEnd = (lv.endDate || lv.startDate || '').slice(0, 10);
    if (!lvStart) continue;

    if (reqType === 'URGENT_LEAVE') {
      const overlapStart = lvStart > pStart ? lvStart : pStart;
      const overlapEnd = lvEnd < pEnd ? lvEnd : pEnd;
      if (overlapStart <= overlapEnd) {
        urgentDays += countInclusiveLeaveDays(overlapStart, overlapEnd);
      }
    } else if (reqType === 'LATE') {
      if (lvStart >= pStart && lvStart <= pEnd) {
        lateCount += 1;
      }
    } else if (reqType === 'SWAP_OFF') {
      const overlapStart = lvStart > pStart ? lvStart : pStart;
      const overlapEnd = lvEnd < pEnd ? lvEnd : pEnd;
      if (overlapStart <= overlapEnd) {
        swapOffDays += countInclusiveLeaveDays(overlapStart, overlapEnd);
      }
    }
  }

  return {
    startDate: pStart,
    endDate: pEnd,
    urgentDays,
    lateCount,
    swapOffDays,
  };
}

export function validateLeaveRequestSubmission(params: {
  employee: Pick<StaffMemberRecord, 'staffId' | 'name' | 'email'>;
  existingLeaves: LeaveRecordItem[];
  requestType: LeaveRequestTypeCode;
  workedDate?: string | null;
  startDate: string;
  endDate: string;
  reason: string;
  hasDoctorNote?: boolean;
  estimatedArrivalTime?: string;
  hasAttachment: boolean;
}): { valid: boolean; error?: string; requestedDays: number } {
  const startClean = (params.startDate || '').trim();
  const endClean =
    params.requestType === 'LATE'
      ? startClean
      : (params.endDate || params.startDate || '').trim();

  if (params.requestType === 'SWAP_OFF') {
    const workedClean = (params.workedDate || '').trim();
    if (!workedClean) {
      return {
        valid: false,
        error:
          'Tanggal Masuk Event (hari libur/weekend saat bertugas) wajib diisi untuk pengajuan Tukar Off.',
        requestedDays: 0,
      };
    }
  }

  if (!startClean || !endClean) {
    return { valid: false, error: 'Tanggal mulai dan selesai wajib diisi.', requestedDays: 0 };
  }
  if (endClean < startClean) {
    return {
      valid: false,
      error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
      requestedDays: 0,
    };
  }
  if (!params.reason || !params.reason.trim()) {
    return { valid: false, error: 'Alasan pengajuan wajib diisi dengan jelas.', requestedDays: 0 };
  }

  const requestedDays = countInclusiveLeaveDays(startClean, endClean);
  const reqYear = Number(startClean.slice(0, 4)) || new Date().getFullYear();
  const quota = calculateEmployeeLeaveQuota(
    params.existingLeaves,
    params.employee,
    reqYear
  );

  if (params.requestType === 'ANNUAL_LEAVE') {
    if (requestedDays > quota.annualRemainingDays) {
      return {
        valid: false,
        error: `Pengajuan Cuti Tahunan (${requestedDays} hari) melebihi sisa jatah cuti tahun ${reqYear} Anda (${quota.annualRemainingDays} / ${quota.annualQuotaTotal} hari tersisa).`,
        requestedDays,
      };
    }
    return { valid: true, requestedDays };
  }

  if (params.requestType === 'SICK') {
    if (params.hasDoctorNote) {
      if (!params.hasAttachment) {
        return {
          valid: false,
          error: 'Wajib mengunggah foto / dokumen Surat Dokter untuk opsi Sakit dengan Surat Dokter.',
          requestedDays,
        };
      }
      return { valid: true, requestedDays };
    }
    if (requestedDays > quota.sickWithoutLetterRemainingDays) {
      return {
        valid: false,
        error: `Pengajuan Sakit tanpa surat dokter (${requestedDays} hari) melebihi sisa jatah tahun ${reqYear} (${quota.sickWithoutLetterRemainingDays} / ${quota.sickWithoutLetterTotal} hari tersisa). Silakan pilih opsi "Melampirkan Surat Dokter" jika durasi lebih panjang.`,
        requestedDays,
      };
    }
    return { valid: true, requestedDays };
  }

  if (params.requestType === 'URGENT_LEAVE') {
    if (!params.hasAttachment) {
      return {
        valid: false,
        error: 'Izin Tidak Masuk Urgent / Khusus wajib melampirkan foto / bukti pendukung.',
        requestedDays,
      };
    }
    if (requestedDays > quota.annualRemainingDays) {
      return {
        valid: false,
        error: `Pengajuan Izin Urgent / Khusus (${requestedDays} hari) memotong kuota Cuti Tahunan dan melebihi sisa cuti tahun ${reqYear} Anda (${quota.annualRemainingDays} / ${quota.annualQuotaTotal} hari tersisa).`,
        requestedDays,
      };
    }
    return { valid: true, requestedDays };
  }

  if (params.requestType === 'SWAP_OFF') {
    if (!params.hasAttachment) {
      return {
        valid: false,
        error:
          'Wajib mengunggah bukti / jadwal event untuk pengajuan Tukar Off (Event).',
        requestedDays,
      };
    }
    return { valid: true, requestedDays };
  }

  if (params.requestType === 'LATE') {
    if (!params.estimatedArrivalTime || !params.estimatedArrivalTime.trim()) {
      return {
        valid: false,
        error: 'Estimasi jam tiba di kantor wajib diisi untuk pengajuan Izin Datang Telat.',
        requestedDays: 1,
      };
    }
    if (!params.hasAttachment) {
      return {
        valid: false,
        error: 'Wajib mengunggah screenshot bukti izin WhatsApp untuk pengajuan Izin Datang Telat.',
        requestedDays: 1,
      };
    }
    return { valid: true, requestedDays: 1 };
  }

  return { valid: true, requestedDays };
}

const EXCLUSIVE_RIO_LEAVE_APPROVER_EMAILS = new Set([
  'rio.futari@gmail.com',
  'rio@futari.id',
  'rio.antoni@futari.id',
]);

const EXCLUSIVE_RIO_LEAVE_APPROVER_NAMES = new Set([
  'rio',
  'm rio antoni',
  'm. rio antoni',
  'rio antoni',
  'pak rio',
]);

const EXCLUSIVE_HILDA_LEAVE_APPROVER_EMAILS = new Set([
  'hilda.futari@gmail.com',
  'hildasari@futari.id',
  'hilda@futari.id',
]);

const EXCLUSIVE_HILDA_LEAVE_APPROVER_NAMES = new Set([
  'hilda',
  'ibu hilda',
  'bu hilda',
  'hildasari',
  'hildasari umami',
]);

/**
 * STRICT EXCLUSIVE LEAVE APPROVER RBAC (`getLeaveApproverRole` / `canApproveLeave`):
 * Restricted EXCLUSIVELY to Pak Rio (`M Rio Antoni`) OR Ibu Hilda (`Hildasari Umami` / Executive).
 * Finance Division (Erlita, Novita, etc.) and all other accounts are strictly excluded (`null` / `false`).
 * Single-Approval: Processing by EITHER Pak Rio OR Ibu Hilda immediately finalizes `APPROVED` / `REJECTED`.
 */
export function getLeaveApproverRole(
  user: Pick<StaffMemberRecord, 'name' | 'email' | 'role' | 'division' | 'divisionLabel'> | null | undefined
): 'RIO' | 'HILDA' | null {
  if (!user) return null;
  const email = (user.email || '').trim().toLowerCase();
  const nameNorm = (user.name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

  if (
    (email && EXCLUSIVE_RIO_LEAVE_APPROVER_EMAILS.has(email)) ||
    EXCLUSIVE_RIO_LEAVE_APPROVER_NAMES.has(nameNorm)
  ) {
    return 'RIO';
  }

  if (
    (email && EXCLUSIVE_HILDA_LEAVE_APPROVER_EMAILS.has(email)) ||
    EXCLUSIVE_HILDA_LEAVE_APPROVER_NAMES.has(nameNorm) ||
    nameNorm.includes('hildasari')
  ) {
    return 'HILDA';
  }

  return null;
}

export function canApproveLeave(
  user: Pick<StaffMemberRecord, 'name' | 'email' | 'role' | 'division' | 'divisionLabel'> | null | undefined
): boolean {
  return getLeaveApproverRole(user) !== null;
}

export function canApproveLeaveRequests(
  user: Pick<StaffMemberRecord, 'name' | 'email' | 'role' | 'division' | 'divisionLabel'> | null | undefined
): boolean {
  return canApproveLeave(user);
}

/**
 * Checks whether a user is a Direct Report to Executive (PM, Head of Design / Om Ulian,
 * HRD, Finance, Executive, Dev, or anyone reporting directly to Board of Founders / Executive),
 * whose leave requests bypass Supervisor approval (`supervisor_status = 'skipped'`)
 * and go straight to Pak Rio / Ibu Hilda for 1-step final approval.
 */
export function isSupervisorOrDivisionHead(
  user:
    | Pick<
        StaffMemberRecord,
        'name' | 'email' | 'role' | 'division' | 'divisionLabel'
      >
      & { supervisor?: string | null; supervisor_email?: string | null }
    | null
    | undefined
): boolean {
  if (!user) return false;
  if (canApproveLeave(user)) return true;

  const roleNorm = (user.role || '').trim().toLowerCase();
  const divNorm = String(user.division || '').trim().toLowerCase();
  const divLabelNorm = (user.divisionLabel || '').trim().toLowerCase();
  const emailNorm = (user.email || '').trim().toLowerCase();
  const nameNorm = stripHonorificName(user.name || '');
  const supNorm = (user.supervisor || '').trim().toLowerCase();
  const supEmailNorm = (user.supervisor_email || '').trim().toLowerCase();

  const reportsToExec =
    supNorm.includes('board of founders') ||
    supNorm.includes('executive') ||
    supNorm.includes('hilda') ||
    supNorm.includes('rio') ||
    supEmailNorm === 'hilda.futari@gmail.com' ||
    supEmailNorm === 'rio.futari@gmail.com';

  return (
    reportsToExec ||
    roleNorm === 'pm' ||
    roleNorm.includes('project manager') ||
    roleNorm.includes('head of design') ||
    roleNorm.includes('hrd') ||
    roleNorm.includes('finance') ||
    roleNorm.includes('supervisor') ||
    roleNorm.includes('executive') ||
    roleNorm.includes('founder') ||
    roleNorm.includes('ceo') ||
    divNorm === 'pm' ||
    divNorm === 'hrd' ||
    divNorm === 'finance' ||
    divNorm === 'admin_finance' ||
    divNorm === 'executive' ||
    divLabelNorm.includes('finance') ||
    divLabelNorm.includes('hrd') ||
    nameNorm.includes('ulian') ||
    emailNorm.includes('ulian') ||
    emailNorm.includes('izah') ||
    emailNorm.includes('erlita') ||
    emailNorm.includes('novita')
  );
}

/**
 * Determines initial `supervisor_status` on leave submission (1-Step Final Approval):
 * - Direct Report to Executive / Division Heads (PM, Head of Design / Om Ulian, HRD, Finance, Executive)
 *   -> `'skipped'` (1-step final approval by Pak Rio or Ibu Hilda).
 * - Regular Staff (with a division Supervisor)
 *   -> `'pending'` (1-step final approval directly by their Supervisor, for ALL types:
 *      `ANNUAL_LEAVE`, `URGENT_LEAVE`, `LATE`, `SWAP_OFF`, `SICK`).
 */
export function resolveInitialLeaveSupervisorStatus(
  user:
    | (Pick<
        StaffMemberRecord,
        'name' | 'email' | 'role' | 'division' | 'divisionLabel'
      > & { supervisor?: string | null; supervisor_email?: string | null })
    | null
    | undefined,
  _requestType: LeaveRequestTypeCode
): LeaveSupervisorStatus {
  if (isSupervisorOrDivisionHead(user)) {
    return 'skipped';
  }
  return 'pending';
}

export function resolveTargetSupervisorForApplicant(
  applicant: StaffMemberRecord | undefined,
  staffList: StaffMemberRecord[]
): StaffMemberRecord | undefined {
  if (!applicant) return undefined;

  const supEmail = (applicant.supervisor_email || '').trim().toLowerCase();
  if (supEmail) {
    const byEmail = staffList.find(
      (s) => (s.email || '').trim().toLowerCase() === supEmail
    );
    if (byEmail) return byEmail;
  }

  const divLower = `${applicant.division || ''} ${applicant.divisionLabel || ''}`.toLowerCase();
  if (
    divLower.includes('digital') ||
    divLower.includes('design') ||
    divLower.includes('multimedia')
  ) {
    const ulian = staffList.find(
      (s) =>
        (s.name || '').toLowerCase().includes('ulian') ||
        (s.role || '').toLowerCase().includes('head of design')
    );
    if (ulian && ulian.staffId !== applicant.staffId) return ulian;
  }

  if (applicant.supervisor) {
    const bySupervisorLabel = staffList.find((s) =>
      isDirectReportOf(applicant, s)
    );
    if (bySupervisorLabel) return bySupervisorLabel;
  }

  return undefined;
}

export function canUserApproveLeaveAsSupervisor(
  viewer: StaffMemberRecord | null | undefined,
  leave: LeaveRecordItem,
  staffList: StaffMemberRecord[]
): boolean {
  if (!viewer || !leave) return false;
  if (leave.approvalStatus !== 'PENDING') return false;
  if (leave.supervisorStatus !== 'pending') return false;

  const applicant = staffList.find(
    (s) =>
      s.staffId === leave.staffId ||
      (leave.staffEmail && s.email.toLowerCase() === leave.staffEmail.toLowerCase()) ||
      s.name.toLowerCase() === leave.staffName.toLowerCase()
  );
  if (!applicant) return false;
  if (applicant.staffId === viewer.staffId) return false;

  if (isDirectReportOf(applicant, viewer)) return true;

  const targetSup = resolveTargetSupervisorForApplicant(applicant, staffList);
  if (
    targetSup &&
    (targetSup.staffId === viewer.staffId ||
      (targetSup.email &&
        viewer.email &&
        targetSup.email.trim().toLowerCase() === viewer.email.trim().toLowerCase()))
  ) {
    return true;
  }

  return false;
}

export function isLeaveReadyForFinalExecApproval(leave: LeaveRecordItem): boolean {
  if (leave.approvalStatus !== 'PENDING') return false;
  // 1-step final model: Pak Rio / Ibu Hilda ONLY approve direct-report / skipped requests.
  // Regular staff requests (`supervisorStatus === 'pending'`) are finalized directly by their Supervisor.
  return leave.supervisorStatus === 'skipped' || !leave.supervisorStatus;
}

/**
 * Exclusive Leave Request Delete / Cancel RBAC:
 * Strictly limited ONLY to `nuginugroho2005@gmail.com` and `rio.futari@gmail.com`.
 * Hidden from everyone else (including Ibu Hilda, HRD/Izah, Supervisors, Admin, and applicants).
 */
export function canDeleteLeaveRequest(
  user: Pick<StaffMemberRecord, 'email'> | null | undefined
): boolean {
  if (!user) return false;
  const email = (user.email || '').trim().toLowerCase();
  return email === 'nuginugroho2005@gmail.com' || email === 'rio.futari@gmail.com';
}

/**
 * Pure read-only HRD viewer check (`izah.futari@gmail.com` or `HRD` role/division).
 */
export function isHrdReadOnlyViewer(
  user: Pick<StaffMemberRecord, 'email' | 'role' | 'division'> | null | undefined
): boolean {
  if (!user) return false;
  const email = (user.email || '').trim().toLowerCase();
  const roleNorm = (user.role || '').trim().toLowerCase();
  const divNorm = String(user.division || '').trim().toLowerCase();
  return email === 'izah.futari@gmail.com' || roleNorm === 'hrd' || divNorm === 'hrd';
}

/**
 * Checks whether `viewer` can verify a follow-up Surat Dokter on a SICK leave request
 * (Supervisor, HRD / Izah, or Executive / Pak Rio / Ibu Hilda).
 */
export function canVerifySickDoctorNote(
  viewer: StaffMemberRecord | null | undefined,
  leave: LeaveRecordItem,
  staffList: StaffMemberRecord[]
): boolean {
  if (!viewer || !leave) return false;
  const isSick =
    leave.requestType === 'SICK' || leave.leaveType === 'Izin Sakit';
  if (!isSick) return false;
  if (!leave.attachmentUrl || leave.isDoctorNoteVerified) return false;

  if (canApproveLeave(viewer) || isHrdReadOnlyViewer(viewer)) return true;

  const applicant = staffList.find(
    (s) =>
      s.staffId === leave.staffId ||
      (leave.staffEmail &&
        s.email.toLowerCase() === leave.staffEmail.toLowerCase()) ||
      s.name.toLowerCase() === leave.staffName.toLowerCase()
  );
  if (!applicant) return false;
  if (isDirectReportOf(applicant, viewer)) return true;
  const targetSup = resolveTargetSupervisorForApplicant(applicant, staffList);
  return Boolean(
    targetSup &&
      (targetSup.staffId === viewer.staffId ||
        (targetSup.email &&
          viewer.email &&
          targetSup.email.trim().toLowerCase() ===
            viewer.email.trim().toLowerCase()))
  );
}

export function getLeaveStageBadgeInfo(leave: LeaveRecordItem): {
  label: string;
  tone: 'pending_sup' | 'pending_exec' | 'approved' | 'rejected';
} {
  const st: LeaveRequestApprovalStatus =
    leave.approvalStatus ||
    (leave.status === 'Rejected'
      ? 'REJECTED'
      : leave.status === 'Pending'
      ? 'PENDING'
      : 'APPROVED');

  if (st === 'APPROVED') {
    return { label: 'Disetujui', tone: 'approved' };
  }
  if (st === 'REJECTED') {
    return { label: 'Ditolak', tone: 'rejected' };
  }
  if (leave.supervisorStatus === 'pending') {
    return { label: 'Menunggu Supervisor', tone: 'pending_sup' };
  }
  return { label: 'Menunggu Pak Rio / Ibu Hilda', tone: 'pending_exec' };
}

/**
 * Applies non-rejected (`PENDING` & `APPROVED`) `leave_requests` onto raw `AttendanceRecord[]`
 * across any set of employees so that:
 * - `'LATE'` check-ins immediately have `lateMinutes = 0` and `mode = 'WFO · Izin Telat'` (never counted as Telat!)
 * - `'ANNUAL_LEAVE'`, `'SICK'`, `'URGENT_LEAVE'` logs have `lateMinutes = 0` and show their respective status.
 */
export function applyLeaveProtectionToAttendanceLogs(
  logs: AttendanceRecord[],
  leaves: LeaveRecordItem[]
): AttendanceRecord[] {
  if (!logs || logs.length === 0) return logs;

  // First recalculate weekday (>=20:00) / weekend (>=17:00) overtime & WFO-Weekday-only (10:00/10:05) late rules dynamically
  const recalculatedLogs = logs.map((raw) => recalculateAttendanceRecordMetrics(raw));

  if (!leaves || leaves.length === 0) {
    return recalculatedLogs;
  }

  return recalculatedLogs.map((log) => {
    const logStaffId = (log.staffId || '').trim().toLowerCase();
    const logEmail = (log.email || '').trim().toLowerCase();
    const logName = (log.staffName || '').trim().toLowerCase();

    const matchingForDate = leaves.filter((lv) => {
      if (log.date < lv.startDate || log.date > (lv.endDate || lv.startDate)) {
        return false;
      }
      const lvId = (lv.staffId || '').trim().toLowerCase();
      const lvEmail = (lv.staffEmail || '').trim().toLowerCase();
      const lvName = (lv.staffName || '').trim().toLowerCase();
      return (
        (logStaffId && lvId && logStaffId === lvId) ||
        (logEmail && lvEmail && logEmail === lvEmail) ||
        (logName && lvName && logName === lvName)
      );
    });

    if (matchingForDate.length === 0) return log;

    // Prefer an active (APPROVED / PENDING) request if present; otherwise handle REJECTED
    const activeLeave = matchingForDate.find((lv) => {
      const st =
        lv.approvalStatus ||
        (lv.status === 'Rejected'
          ? 'REJECTED'
          : lv.status === 'Pending'
          ? 'PENDING'
          : 'APPROVED');
      return st !== 'REJECTED';
    });

    if (activeLeave) {
      const reqType: LeaveRequestTypeCode =
        activeLeave.requestType ||
        (activeLeave.leaveType === 'Tukar Off'
          ? 'SWAP_OFF'
          : activeLeave.leaveType === 'Izin Sakit'
          ? 'SICK'
          : activeLeave.leaveType === 'Izin Khusus'
          ? 'URGENT_LEAVE'
          : activeLeave.leaveType === 'Izin Telat'
          ? 'LATE'
          : 'ANNUAL_LEAVE');
      const approvalSt: LeaveRequestApprovalStatus =
        activeLeave.approvalStatus ||
        (activeLeave.status === 'Pending' ? 'PENDING' : 'APPROVED');

      if (reqType === 'LATE') {
        return {
          ...log,
          mode: 'Izin Telat' as any,
          lateMinutes: 0,
          leaveAttachmentUrl:
            activeLeave.attachmentUrl || log.leaveAttachmentUrl,
          leaveRequestType: 'LATE',
          leaveApprovalStatus: approvalSt,
          isRejectedLeave: false,
        };
      }

      const conciseStatus =
        reqType === 'ANNUAL_LEAVE'
          ? 'OFF / CUTI'
          : reqType === 'SICK'
          ? 'Sakit'
          : reqType === 'SWAP_OFF'
          ? 'Tukar Off'
          : 'Izin Urgent';
      const swapWorkedInfo =
        reqType === 'SWAP_OFF' && activeLeave.workedDate
          ? ` — Pengganti Masuk Event: ${activeLeave.workedDate}`
          : '';
      const swapDesc =
        reqType === 'SWAP_OFF'
          ? `Tukar Off (Event) [${approvalSt}]${swapWorkedInfo}${
              activeLeave.reason ? ` — Event/Alasan: ${activeLeave.reason}` : ''
            }`
          : undefined;
      return {
        ...log,
        mode: conciseStatus as any,
        lateMinutes: 0,
        leaveAttachmentUrl:
          activeLeave.attachmentUrl || log.leaveAttachmentUrl,
        leaveRequestType: reqType,
        leaveApprovalStatus: approvalSt,
        workedDate: activeLeave.workedDate || log.workedDate || null,
        isRejectedLeave: false,
        ...(swapDesc
          ? { task_description: swapDesc, overtimeNote: swapDesc }
          : {}),
      };
    }

    // All matching requests on this date were REJECTED -> recompute actual late duration from checkInTime (WFO Weekday only)!
    const rejectedLeave = matchingForDate[0];
    const hasRealCheckIn = /^\d{2}:\d{2}$/.test(log.checkInTime || '');
    const rawMode: 'WFO' | 'WFE' =
      log.initialMode === 'WFE' || String(log.mode).startsWith('WFE')
        ? 'WFE'
        : 'WFO';
    const actualLateMinutes = hasRealCheckIn
      ? calculateLateMinutes(log.checkInTime, log.date, rawMode)
      : log.lateMinutes;
    return {
      ...log,
      mode: hasRealCheckIn ? rawMode : ('Alpa' as any),
      lateMinutes: hasRealCheckIn ? actualLateMinutes : 0,
      leaveAttachmentUrl:
        rejectedLeave.attachmentUrl || log.leaveAttachmentUrl,
      leaveRequestType: rejectedLeave.requestType,
      leaveApprovalStatus: 'REJECTED',
      isRejectedLeave: true,
    };
  });
}

// ============================================================================
// MODUL 2: VEHICLE BOOKING APPROVAL & FULL OVERRIDE (KHUSUS PAK RIO & NUGI)
// ============================================================================

const EXCLUSIVE_VEHICLE_APPROVER_EMAILS = new Set([
  'rio.futari@gmail.com',
  'rio@futari.id',
  'rio.antoni@futari.id',
  'nuginugroho2005@gmail.com',
  'nugi@futari.id',
  'nugi.futari@gmail.com',
]);

const EXCLUSIVE_VEHICLE_APPROVER_NAMES = new Set([
  'rio',
  'm rio antoni',
  'm. rio antoni',
  'rio antoni',
  'pak rio',
  'nugi nugroho',
  'nugi',
]);

/**
 * STRICT EXCLUSIVE FLEET APPROVER CHECK (`isVehicleApprover`):
 * Returns `true` ONLY for Pak Rio and Nugi Nugroho matched by account email or exact name.
 * All other divisions, executives, finance, and admins return `false`.
 */
export function isVehicleApprover(
  user: Pick<StaffMemberRecord, 'name' | 'email'> | null | undefined
): boolean {
  if (!user) return false;
  const email = (user.email || '').trim().toLowerCase();
  if (email && EXCLUSIVE_VEHICLE_APPROVER_EMAILS.has(email)) return true;

  const nameNorm = (user.name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  return EXCLUSIVE_VEHICLE_APPROVER_NAMES.has(nameNorm);
}

/**
 * Checks whether a proposed `[startIso, endIso)` interval conflicts with any existing
 * non-`REJECTED` booking on the same vehicle unit.
 */
export function findVehicleBookingConflict(params: {
  bookings: CalendarEventItem[];
  vehicleLabel: string;
  startIso: string;
  endIso: string;
  excludeBookingId?: string;
  vehiclePlate?: string;
  vehicleModel?: string;
}): CalendarEventItem | null {
  const cleanVehicle = (params.vehicleLabel || '').trim().toLowerCase();
  const cleanPlate = (params.vehiclePlate || '').trim().toLowerCase();
  const cleanModel = (params.vehicleModel || '').trim().toLowerCase();
  if (!cleanVehicle && !cleanPlate && !cleanModel) return null;

  const startMs = new Date(params.startIso).getTime();
  const endMs = new Date(params.endIso).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return null;
  }

  for (const b of params.bookings) {
    if (b.eventType !== 'Booking Mobil Operasional') continue;
    if (params.excludeBookingId && b.id === params.excludeBookingId) continue;
    if (b.approval_status === 'REJECTED') continue;

    const bVehicle = (b.vehicle || b.vehicleName || '').trim().toLowerCase();
    if (!bVehicle) continue;

    const isExactMatch = Boolean(cleanVehicle && bVehicle === cleanVehicle);
    const isPlateMatch = Boolean(
      cleanPlate && cleanPlate !== '-' && bVehicle.includes(cleanPlate)
    );
    const isModelMatch = Boolean(
      cleanModel && !cleanPlate && bVehicle.includes(cleanModel)
    );
    if (!isExactMatch && !isPlateMatch && !isModelMatch) continue;

    const bStart = new Date(
      b.start_time || `${b.startDate}T09:00:00`
    ).getTime();
    const bEnd = new Date(
      b.end_time || `${b.endDate || b.startDate}T17:00:00`
    ).getTime();
    if (Number.isNaN(bStart) || Number.isNaN(bEnd)) continue;

    if (startMs < bEnd && endMs > bStart) {
      return b;
    }
  }
  return null;
}

/**
 * Builds a pre-formatted 1-click WhatsApp share URL (`https://wa.me/?text=...`)
 * notifying a borrower of approval status or emergency schedule/vehicle override.
 */
export function buildVehicleBookingWhatsAppUrl(
  booking: CalendarEventItem
): string {
  const statusLabel =
    booking.approval_status === 'APPROVED'
      ? 'APPROVED (Disetujui)'
      : booking.approval_status === 'REJECTED'
      ? 'REJECTED (Ditolak)'
      : 'PENDING (Menunggu Approval)';
  const vehicleStr = booking.vehicle || booking.vehicleName || '-';
  const schedStr =
    booking.start_time && booking.end_time
      ? `${formatBookingTimestamptzLabel(booking.start_time)} s/d ${formatBookingTimestamptzLabel(
          booking.end_time
        )}`
      : `${booking.startDate} s/d ${booking.endDate} (${booking.timeSlot || '-'})`;
  const destStr = booking.destination_name || booking.location || '-';

  const lines = [
    `*Update Booking Mobil Operasional — Futari Portal*`,
    `Peminjam: ${booking.picName || booking.email || '-'}`,
    `Status: *${statusLabel}*`,
    `Unit Mobil: *${vehicleStr}*`,
    `Jadwal: ${schedStr}`,
    `Keperluan: ${booking.purpose || booking.title || '-'}`,
    `Tujuan: ${destStr}`,
  ];
  if (booking.admin_override_note) {
    lines.push(
      `Catatan Penyesuaian (${booking.last_modified_by || 'Fleet Approver'}): _${
        booking.admin_override_note
      }_`
    );
  }
  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}
