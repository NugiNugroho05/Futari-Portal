import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Terminal,
  UserPlus,
  Search,
  AlertTriangle,
  CheckCircle2,
  Ban,
  KeyRound,
  Cpu,
  Database,
  X,
  RefreshCw,
  Trash2,
  UserCheck,
  Users,
  Eye,
  EyeOff,
  SlidersHorizontal,
  UserCog,
} from 'lucide-react';
import {
  StaffMemberRecord,
  DivisionType,
  BranchType,
  VirtualOfficeRoomName,
  VIRTUAL_OFFICE_ROOMS,
  COMPANY_ROLES,
  COMPANY_DIVISIONS,
  DEVELOPER_SUPERADMIN_EMAIL,
  NewWorkspaceAccountInput,
  SuperadminProfileUpdateInput,
  isDirectReportOf,
  isDeveloperSuperadmin,
  normalizeSupabaseDivision,
  getGlassSurfaceClasses,
  formatRoomDisplayName,
  formatBranchDisplay,
  isJawaRoomName,
  normalizeVirtualOfficeRoomName,
} from '../utils/futariLogic';

interface UserManagementTabProps {
  currentUser: StaffMemberRecord;
  staffList: StaffMemberRecord[];
  onChangeUserRole: (staffId: string, newRole: string) => void;
  onChangeUserDivision: (staffId: string, newDivision: DivisionType) => void;
  onToggleSuspendUser: (staffId: string) => void;
  onDeleteUser: (staffId: string) => void;
  onRegisterNewAccount: (
    input: NewWorkspaceAccountInput & { rawDivision?: string }
  ) => Promise<void> | void;
  onSuperadminEditFullProfile?: (
    targetStaffId: string,
    updates: SuperadminProfileUpdateInput
  ) => Promise<boolean | void> | void;
  onShowToast?: (toast: {
    type?: 'success' | 'info' | 'error' | 'warning';
    title: string;
    message: string;
  }) => void;
  isDark: boolean;
}

type ManageUserTabKey = 'profile' | 'team_access';

const LIQUID_SPRING_EASE = [0.22, 1, 0.36, 1] as const;

export const UserManagementTab: React.FC<UserManagementTabProps> = ({
  currentUser,
  staffList,
  onChangeUserRole,
  onChangeUserDivision,
  onToggleSuspendUser,
  onDeleteUser,
  onRegisterNewAccount,
  onSuperadminEditFullProfile,
  onShowToast,
  isDark,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'ACTIVE' | 'SUSPENDED'
  >('ALL');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [pendingDeleteUser, setPendingDeleteUser] =
    useState<StaffMemberRecord | null>(null);

  // Detailed Edit Modal state (3-Tab Bottom-Sheet / Overlay)
  const [editingStaff, setEditingStaff] = useState<StaffMemberRecord | null>(
    null
  );
  const [manageActiveTab, setManageActiveTab] =
    useState<ManageUserTabKey>('profile');
  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  const [viewerSearchQuery, setViewerSearchQuery] = useState('');

  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editDivision, setEditDivision] = useState<string>(
    COMPANY_DIVISIONS[0]
  );
  const [editSupervisor, setEditSupervisor] = useState('');
  const [editRoomName, setEditRoomName] = useState<VirtualOfficeRoomName>(
    'Ruangan Creative/Design'
  );
  const [editTeamMemberIds, setEditTeamMemberIds] = useState<string[]>([]);
  const [editAllowedViewerIds, setEditAllowedViewerIds] = useState<string[]>(
    []
  );
  const [showEditPassword, setShowEditPassword] = useState(false);

  const [isSavingDetailedEdit, setIsSavingDetailedEdit] = useState(false);
  const [saveDetailedEditError, setSaveDetailedEditError] = useState('');

  const activePersonnelList = useMemo(
    () => staffList.filter((s) => !s.isSuspended),
    [staffList]
  );

  // Registration / Add Account form states
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newSupervisor, setNewSupervisor] = useState<string>(
    activePersonnelList[0]?.name || 'Hildasari Umami'
  );
  const [newRole, setNewRole] = useState<string>(COMPANY_ROLES[0]);
  const [newDivisionText, setNewDivisionText] = useState<string>(
    COMPANY_DIVISIONS[0]
  );
  const [newDivision, setNewDivision] = useState<DivisionType>(
    normalizeSupabaseDivision(COMPANY_DIVISIONS[0], COMPANY_ROLES[0])
  );
  const [newBranch, setNewBranch] = useState<BranchType>('JKT');
  const [newRoom, setNewRoom] = useState<VirtualOfficeRoomName>(
    'Ruangan Creative/Design'
  );
  const [formError, setFormError] = useState('');
  const [isSubmittingPersonnel, setIsSubmittingPersonnel] = useState(false);

  const triggerToast = (
    msg: string,
    type: 'success' | 'info' | 'error' | 'warning' = 'info'
  ) => {
    if (onShowToast) {
      onShowToast({
        type,
        title: 'User Management',
        message: msg,
      });
    }
  };

  const activeCount = useMemo(
    () => staffList.filter((s) => !s.isSuspended).length,
    [staffList]
  );
  const suspendedCount = useMemo(
    () => staffList.filter((s) => Boolean(s.isSuspended)).length,
    [staffList]
  );

  const filteredPersonnel = useMemo(() => {
    return staffList.filter((person) => {
      if (statusFilter === 'ACTIVE' && person.isSuspended) return false;
      if (statusFilter === 'SUSPENDED' && !person.isSuspended) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        person.name.toLowerCase().includes(q) ||
        person.email.toLowerCase().includes(q) ||
        person.role.toLowerCase().includes(q) ||
        person.divisionLabel.toLowerCase().includes(q) ||
        person.roomName.toLowerCase().includes(q) ||
        formatRoomDisplayName(person.roomName).toLowerCase().includes(q) ||
        (person.supervisor || '').toLowerCase().includes(q)
      );
    });
  }, [staffList, searchQuery, statusFilter]);

  const teamCandidates = useMemo(() => {
    if (!editingStaff) return [];
    const q = teamSearchQuery.trim().toLowerCase();
    return staffList
      .filter((c) => c.staffId !== editingStaff.staffId)
      .filter((c) =>
        !q
          ? true
          : c.name.toLowerCase().includes(q) ||
            c.role.toLowerCase().includes(q) ||
            c.divisionLabel.toLowerCase().includes(q)
      );
  }, [staffList, editingStaff, teamSearchQuery]);

  const viewerCandidates = useMemo(() => {
    if (!editingStaff) return [];
    const q = viewerSearchQuery.trim().toLowerCase();
    return staffList
      .filter((c) => c.staffId !== editingStaff.staffId)
      .filter((c) =>
        !q
          ? true
          : c.name.toLowerCase().includes(q) ||
            c.role.toLowerCase().includes(q) ||
            c.divisionLabel.toLowerCase().includes(q)
      );
  }, [staffList, editingStaff, viewerSearchQuery]);

  const handleOpenModal = () => {
    setFormError('');
    setNewName('');
    setNewEmail('');
    setNewPassword('');
    const defaultSup =
      activePersonnelList.find((p) => p.name === 'Ade Yenny')?.name ||
      activePersonnelList[0]?.name ||
      'Hildasari Umami';
    setNewSupervisor(defaultSup);
    setNewRole('employee');
    setNewDivision('Design_Talent_Production');
    setNewDivisionText('Design_Talent_Production');
    setNewBranch('JKT');
    setNewRoom('Ruangan Creative/Design');
    setIsRegisterModalOpen(true);
  };

  const handleOpenDetailedEditModal = (person: StaffMemberRecord) => {
    const personEmail = (person.email || '').trim().toLowerCase();
    const currentDirectReports = staffList
      .filter((candidate) => {
        if (candidate.staffId === person.staffId) return false;
        const candSupEmail = (candidate.supervisor_email || '')
          .trim()
          .toLowerCase();
        if (personEmail && candSupEmail) {
          return candSupEmail === personEmail;
        }
        return isDirectReportOf(candidate, person);
      })
      .map((s) => s.staffId);

    const supEmail = (person.supervisor_email || '').trim().toLowerCase();
    const matchedSup = supEmail
      ? activePersonnelList.find(
          (p) =>
            p.staffId !== person.staffId &&
            (p.email || '').trim().toLowerCase() === supEmail
        )
      : activePersonnelList.find((p) => {
          if (p.staffId === person.staffId) return false;
          const formatted = `${p.name} (${p.role})`;
          const rawSup = (person.supervisor || '').trim().toLowerCase();
          return (
            rawSup.length > 0 &&
            (formatted.toLowerCase() === rawSup ||
              p.name.toLowerCase() === rawSup ||
              rawSup.startsWith(`${p.name.toLowerCase()} (`))
          );
        });
    const resolvedSupValue = matchedSup
      ? `${matchedSup.name} (${matchedSup.role})`
      : 'Board of Founders Futari';

    setEditingStaff(person);
    setManageActiveTab('profile');
    setTeamSearchQuery('');
    setViewerSearchQuery('');
    setSaveDetailedEditError('');
    setIsSavingDetailedEdit(false);
    setShowEditPassword(false);
    setEditName(person.name);
    setEditEmail(person.email);
    setEditPassword(person.password || '');
    setEditRole(person.role);
    setEditDivision(person.division);
    setEditSupervisor(resolvedSupValue);
    setEditRoomName(
      normalizeVirtualOfficeRoomName(person.roomName) || person.roomName
    );
    setEditTeamMemberIds(currentDirectReports);
    setEditAllowedViewerIds(person.allowedAttendanceViewerIds || []);
  };

  const toggleMultiSelectId = (
    staffId: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (list.includes(staffId)) {
      setter(list.filter((id) => id !== staffId));
    } else {
      setter([...list, staffId]);
    }
  };

  const handleSaveDetailedEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff || isSavingDetailedEdit) return;

    setSaveDetailedEditError('');
    const cleanNewPass = editPassword.trim();
    if (cleanNewPass && cleanNewPass.length < 6) {
      setSaveDetailedEditError(
        'Password akun minimal harus 6 karakter sesuai standar keamanan Supabase.'
      );
      setManageActiveTab('profile');
      return;
    }

    setIsSavingDetailedEdit(true);

    try {
      const effectiveBranch: BranchType = isJawaRoomName(editRoomName)
        ? 'Jawa'
        : 'JKT';
      if (onSuperadminEditFullProfile) {
        await onSuperadminEditFullProfile(editingStaff.staffId, {
          name: editName.trim() || editingStaff.name,
          email: editEmail.trim() || editingStaff.email,
          password: cleanNewPass || editingStaff.password,
          role: editRole,
          division: editDivision,
          branch: effectiveBranch,
          supervisor: editSupervisor,
          roomName: editRoomName,
          teamMemberIds: editTeamMemberIds,
          allowedAttendanceViewerIds: editAllowedViewerIds,
        });
      } else {
        onChangeUserRole(editingStaff.staffId, editRole);
        onChangeUserDivision(editingStaff.staffId, editDivision);
      }

      triggerToast(
        `Pengaturan "${
          editName.trim() || editingStaff.name
        }" (Role: ${editRole}, Divisi: ${editDivision}, Ruangan: ${formatRoomDisplayName(
          editRoomName
        )}) berhasil disimpan ke Supabase.`,
        'success'
      );
      setEditingStaff(null);
    } catch (err: any) {
      console.error('Save changes failed:', err);
      setSaveDetailedEditError(
        err?.message ||
          'Gagal menyimpan perubahan ke database Supabase. Silakan coba lagi.'
      );
    } finally {
      setIsSavingDetailedEdit(false);
    }
  };

  const handleCreateAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = newName.trim();
    const cleanEmail = newEmail.trim().toLowerCase();
    const cleanDivision = (newDivisionText || newDivision || '').trim();
    const cleanSupervisor = (newSupervisor || 'Unassigned').trim();

    if (!cleanName) {
      setFormError('Nama lengkap personel wajib diisi.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setFormError('Alamat email Google Workspace yang valid wajib diisi.');
      return;
    }
    if (!newRole) {
      setFormError('Role personel wajib dipilih.');
      return;
    }
    if (!cleanDivision) {
      setFormError('Divisi personel wajib diisi.');
      return;
    }
    if (staffList.some((s) => s.email.toLowerCase() === cleanEmail)) {
      setFormError('Email ini sudah terdaftar di dalam tabel personnel.');
      return;
    }

    setIsSubmittingPersonnel(true);
    try {
      await onRegisterNewAccount({
        name: cleanName,
        email: cleanEmail,
        password: newPassword.trim() || undefined,
        supervisor: cleanSupervisor,
        role: newRole,
        division: newDivision,
        rawDivision: cleanDivision,
        branch: newBranch,
        roomName: newRoom,
        workMode: 'WFO',
      });

      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole(COMPANY_ROLES[0]);
      setNewDivisionText(COMPANY_DIVISIONS[0]);
      setNewDivision(
        normalizeSupabaseDivision(COMPANY_DIVISIONS[0], COMPANY_ROLES[0])
      );
      triggerToast(
        `Akun "${cleanName} <${cleanEmail}>" (Role: ${newRole}) berhasil ditambahkan.`,
        'success'
      );
      setIsRegisterModalOpen(false);
    } catch (err: any) {
      setFormError(
        err?.message ||
          'Gagal menyimpan data personel baru ke tabel personnel.'
      );
    } finally {
      setIsSubmittingPersonnel(false);
    }
  };

  const handleConfirmDeleteUser = () => {
    if (!pendingDeleteUser) return;
    const deletedName = pendingDeleteUser.name;
    const deletedEmail = pendingDeleteUser.email;
    onDeleteUser(pendingDeleteUser.staffId);
    triggerToast(
      `Akun "${deletedName} <${deletedEmail}>" telah dihapus permanen dari database personel Futari.`,
      'info'
    );
    if (editingStaff?.staffId === pendingDeleteUser.staffId) {
      setEditingStaff(null);
    }
    setPendingDeleteUser(null);
  };

  const surfacePanel = getGlassSurfaceClasses(isDark);
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-white focus:border-[#00B4D8]'
    : 'bg-white border-slate-300 text-slate-900 focus:border-[#0277BD]';

  if (!isDeveloperSuperadmin(currentUser)) {
    return (
      <div
        data-testid="user-management-access-denied"
        className={`rounded-3xl p-6 ${surfacePanel} border border-rose-500/40 text-center space-y-2`}
      >
        <Shield className="w-8 h-8 text-rose-400 mx-auto" />
        <h2 className="text-base font-bold text-rose-400">
          Akses Terkunci — Hanya Role Dev
        </h2>
        <p className="text-xs text-slate-400">
          Halaman User Management hanya dapat diakses oleh akun dengan role{' '}
          <code className="font-mono text-amber-400">dev</code>.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      data-testid="developer-user-management-tab"
      className="space-y-4 md:space-y-5"
    >
      {/* =====================================================================
          HEADER & 4 APPLE BENTO KPI CARDS (2x2 GRID ON MOBILE)
         ===================================================================== */}
      <div
        className={`rounded-3xl p-4 sm:p-5 md:p-6 relative overflow-hidden ${surfacePanel} space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/40">
                <Shield className="w-3 h-3 shrink-0" />
                <span>DEVELOPER CONSOLE</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-cyan-500/15 text-[#00B4D8] border border-cyan-500/35">
                <Terminal className="w-3 h-3 shrink-0" />
                <span>{currentUser.accessLevel?.toUpperCase() || 'DEVELOPER'}</span>
              </span>
            </div>

            <h1 className="text-lg sm:text-xl md:text-2xl font-bold font-display tracking-tight break-words">
              User Management
            </h1>
            <p className={`text-xs max-w-2xl ${mutedText}`}>
              Kelola role, divisi, supervisor, tim bawahan, dan akses absensi seluruh personel.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenModal}
            data-testid="add-google-workspace-account-btn"
            className="w-full sm:w-auto px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15 cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>+ Add New User</span>
          </button>
        </div>

        {/* 4 Apple Bento KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3.5 pt-2">
          <div
            className={`p-3.5 md:p-4 rounded-3xl border flex flex-col justify-between min-w-0 liquid-card-hover ${
              isDark
                ? 'bg-slate-950/65 border-slate-800'
                : 'bg-slate-50/90 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`text-[11px] font-semibold truncate ${mutedText}`}>
                Total Personnel
              </p>
              <Database className="w-4 h-4 text-[#00B4D8] shrink-0" />
            </div>
            <p
              data-testid="dev-total-accounts-count"
              className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-2 text-[#00B4D8]"
            >
              {staffList.length}{' '}
              <span className="text-xs font-sans font-semibold opacity-80">
                Akun
              </span>
            </p>
          </div>

          <div
            className={`p-3.5 md:p-4 rounded-3xl border flex flex-col justify-between min-w-0 liquid-card-hover ${
              isDark
                ? 'bg-slate-950/65 border-slate-800'
                : 'bg-slate-50/90 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`text-[11px] font-semibold truncate ${mutedText}`}>
                Active Accounts
              </p>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
            <p
              data-testid="dev-active-accounts-count"
              className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-2 text-emerald-400"
            >
              {activeCount}{' '}
              <span className="text-xs font-sans font-semibold opacity-80">
                Active
              </span>
            </p>
          </div>

          <div
            className={`p-3.5 md:p-4 rounded-3xl border flex flex-col justify-between min-w-0 liquid-card-hover ${
              isDark
                ? 'bg-slate-950/65 border-slate-800'
                : 'bg-slate-50/90 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`text-[11px] font-semibold truncate ${mutedText}`}>
                Suspended
              </p>
              <Ban className="w-4 h-4 text-rose-400 shrink-0" />
            </div>
            <p
              data-testid="dev-suspended-accounts-count"
              className="text-lg sm:text-xl md:text-2xl font-bold font-mono tabular-nums mt-2 text-rose-400"
            >
              {suspendedCount}{' '}
              <span className="text-xs font-sans font-semibold opacity-80">
                Susp.
              </span>
            </p>
          </div>

          <div
            className={`p-3.5 md:p-4 rounded-3xl border flex flex-col justify-between min-w-0 liquid-card-hover ${
              isDark
                ? 'bg-slate-950/65 border-slate-800'
                : 'bg-slate-50/90 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`text-[11px] font-semibold truncate ${mutedText}`}>
                Root Session
              </p>
              <Cpu className="w-4 h-4 text-amber-400 shrink-0" />
            </div>
            <p className="text-sm sm:text-base md:text-lg font-bold font-display text-amber-400 mt-2 truncate">
              {currentUser.name}
            </p>
          </div>
        </div>
      </div>

      {/* =====================================================================
          PERSONNEL DIRECTORY (MOBILE BENTO CARDS < 768px | CLEAN TABLE >= 768px)
         ===================================================================== */}
      <div
        className={`p-3.5 sm:p-5 md:p-6 rounded-3xl ${surfacePanel} space-y-4`}
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm md:text-base font-bold font-display flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#00B4D8] shrink-0" />
              <span className="truncate">
                Personnel Directory ({filteredPersonnel.length})
              </span>
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                aria-label="Cari Personel di User Management"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, email, role..."
                className={`w-full sm:w-56 pl-8 pr-3 py-1.5 rounded-xl text-xs font-mono border focus:outline-none ${inputCls}`}
              />
            </div>

            <div
              className={`grid grid-cols-3 sm:inline-flex rounded-xl border p-0.5 text-xs font-mono ${
                isDark
                  ? 'border-slate-700 bg-slate-950'
                  : 'border-slate-200 bg-slate-100'
              }`}
            >
              {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] md:text-[11px] font-semibold transition-colors text-center cursor-pointer ${
                    statusFilter === status
                      ? 'bg-[#00B4D8] text-slate-950'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* MOBILE CARD DIRECTORY (< 768px) */}
        <div className="md:hidden space-y-2.5">
          {filteredPersonnel.map((person) => {
            const isDevAccount =
              person.email.toLowerCase() === DEVELOPER_SUPERADMIN_EMAIL;
            const isSuspended = Boolean(person.isSuspended);
            return (
              <div
                key={person.staffId}
                data-testid={`user-card-mobile-${person.staffId}`}
                onClick={() => handleOpenDetailedEditModal(person)}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  isSuspended
                    ? 'border-rose-500/40 bg-rose-950/20 opacity-80'
                    : isDark
                    ? 'bg-slate-950/75 border-slate-800 hover:border-[#00B4D8]/50'
                    : 'bg-white border-slate-200 hover:border-[#00B4D8]/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0 font-mono"
                    style={{
                      backgroundColor: isSuspended
                        ? '#64748b'
                        : person.avatarColor,
                    }}
                  >
                    {person.initials}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold truncate">{person.name}</p>
                      {isDevAccount && (
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40">
                          DEV
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                          isSuspended
                            ? 'bg-rose-500/20 text-rose-400'
                            : 'bg-emerald-500/15 text-emerald-400'
                        }`}
                      >
                        {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[11px] font-semibold text-[#00B4D8]">
                        {person.role}
                      </span>
                      <span className={`text-[10px] ${mutedText}`}>
                        · {person.division}
                      </span>
                    </div>
                    <p className={`text-[10px] truncate ${mutedText}`}>
                      Sup: {person.supervisor || '-'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenDetailedEditModal(person);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shrink-0 shadow-sm cursor-pointer"
                >
                  Manage
                </button>
              </div>
            );
          })}
        </div>

        {/* CLEAN DESKTOP TABLE (>= 768px) */}
        <div
          className={`hidden md:block overflow-x-auto w-full rounded-2xl border ${
            isDark ? 'border-slate-800/80' : 'border-slate-200'
          }`}
        >
          <table
            data-testid="user-management-table"
            className="w-full text-left border-collapse text-xs min-w-[780px]"
          >
            <thead>
              <tr
                className={`border-b font-mono text-[11px] uppercase tracking-wider ${
                  isDark
                    ? 'bg-slate-950/90 text-slate-300 border-slate-800'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                <th className="py-3.5 px-4 font-semibold">Personnel</th>
                <th className="py-3.5 px-4 font-semibold">Role &amp; Division</th>
                <th className="py-3.5 px-4 font-semibold">Supervisor &amp; Team</th>
                <th className="py-3.5 px-4 font-semibold">Viewers</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                isDark ? 'divide-slate-800/60' : 'divide-slate-200/80'
              }`}
            >
              {filteredPersonnel.map((person) => {
                const isDevAccount =
                  person.email.toLowerCase() === DEVELOPER_SUPERADMIN_EMAIL;
                const isSuspended = Boolean(person.isSuspended);
                const pEmail = (person.email || '').trim().toLowerCase();
                const directReportCount = staffList.filter((s) => {
                  if (s.staffId === person.staffId) return false;
                  const sSupEmail = (s.supervisor_email || '')
                    .trim()
                    .toLowerCase();
                  if (pEmail && sSupEmail) {
                    return sSupEmail === pEmail;
                  }
                  return isDirectReportOf(s, person);
                }).length;
                const customViewerCount =
                  person.allowedAttendanceViewerIds?.length || 0;

                return (
                  <tr
                    key={person.staffId}
                    data-testid={`user-row-${person.staffId}`}
                    onClick={() => handleOpenDetailedEditModal(person)}
                    className={`transition-colors cursor-pointer ${
                      isSuspended
                        ? 'bg-rose-950/15 opacity-75 hover:bg-rose-950/25'
                        : isDevAccount
                        ? 'bg-amber-500/5 hover:bg-amber-500/10'
                        : isDark
                        ? 'hover:bg-slate-800/45'
                        : 'hover:bg-sky-50/80'
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0 font-mono"
                          style={{
                            backgroundColor: isSuspended
                              ? '#64748b'
                              : person.avatarColor,
                          }}
                        >
                          {person.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-bold truncate">{person.name}</p>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-[#00B4D8]">
                              {formatBranchDisplay(person.branch)}
                            </span>
                            {isDevAccount && (
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40">
                                DEV ROOT
                              </span>
                            )}
                          </div>
                          <p className={`text-[11px] font-mono truncate ${mutedText}`}>
                            {person.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <p
                        data-testid={`row-role-label-${person.staffId}`}
                        className="font-semibold text-[#00B4D8]"
                      >
                        {person.role}
                      </p>
                      <span
                        data-testid={`row-division-label-${person.staffId}`}
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded-lg text-[10px] font-mono border ${
                          isDark
                            ? 'bg-slate-800/80 text-slate-300 border-slate-700'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {person.division}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <p
                        data-testid={`row-supervisor-label-${person.staffId}`}
                        className="text-xs font-medium"
                      >
                        {person.supervisor || '-'}
                      </p>
                      <p className={`text-[11px] font-mono mt-0.5 ${mutedText}`}>
                        {directReportCount > 0 ? (
                          <span className="text-emerald-400 font-semibold">
                            {directReportCount} Team Member
                            {directReportCount > 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span>0 Direct Reports</span>
                        )}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 font-mono">
                      {customViewerCount > 0 ? (
                        <span
                          data-testid={`row-custom-viewers-${person.staffId}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/15 text-[#00B4D8] border border-cyan-500/30"
                        >
                          <Eye className="w-3 h-3" />
                          <span>+{customViewerCount} Viewer</span>
                        </span>
                      ) : (
                        <span className={`text-[11px] ${mutedText}`}>
                          Default RBAC
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono">
                      {isSuspended ? (
                        <span
                          data-testid={`status-badge-${person.staffId}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/40"
                        >
                          <Ban className="w-3 h-3" />
                          <span>SUSPENDED</span>
                        </span>
                      ) : (
                        <span
                          data-testid={`status-badge-${person.staffId}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/40"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>ACTIVE ({person.workMode})</span>
                        </span>
                      )}
                    </td>

                    <td
                      className="py-3.5 px-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label={`Manage User ${person.name}`}
                        data-testid={`manage-user-btn-${person.staffId}`}
                        onClick={() => handleOpenDetailedEditModal(person)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white hover:opacity-95 transition-all inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                        <span>Manage User</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* =====================================================================
          OVERLAY MODAL / BOTTOM-SHEET: MANAGE USER (3-TAB SEGMENTED UI)
         ===================================================================== */}
      <AnimatePresence>
        {editingStaff && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="superadmin-edit-modal-title"
            data-testid="user-management-edit-modal"
            className="no-print fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm"
            onClick={() => setEditingStaff(null)}
          >
            <motion.form
              initial={{ opacity: 0, y: 36, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 32, scale: 0.98 }}
              transition={{ duration: 0.34, ease: LIQUID_SPRING_EASE }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveDetailedEditSubmit}
              data-testid="superadmin-edit-profile-modal"
              className={`w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[88dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl relative z-10 ${
                isDark
                  ? 'bg-slate-900/95 backdrop-blur-xl border border-slate-700/60 shadow-2xl text-slate-100'
                  : 'bg-white/95 backdrop-blur-xl border border-slate-200 shadow-2xl text-slate-900'
              }`}
            >
              {/* Sticky Header + Segmented 3-Tab Switcher */}
              <div
                className={`shrink-0 px-4 pt-3 pb-3 sm:px-6 sm:pt-5 sm:pb-3.5 border-b space-y-3 ${
                  isDark ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div className="sm:hidden w-10 h-1 rounded-full bg-slate-500/50 mx-auto" />

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold text-sm font-mono shrink-0"
                      style={{ backgroundColor: editingStaff.avatarColor }}
                    >
                      {editingStaff.initials}
                    </div>
                    <div className="min-w-0">
                      <h3
                        id="superadmin-edit-modal-title"
                        className="text-sm sm:text-base font-bold font-display truncate"
                      >
                        {editingStaff.name}
                      </h3>
                      <p className={`text-[11px] font-mono truncate ${mutedText}`}>
                        {editingStaff.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="close-manage-user-modal-btn"
                    onClick={() => setEditingStaff(null)}
                    aria-label="Tutup Detailed Edit Modal"
                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* 2-Tab Segmented Switcher */}
                <div
                  className={`grid grid-cols-2 gap-1 p-1 rounded-2xl border ${
                    isDark
                      ? 'bg-slate-950/90 border-slate-800'
                      : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  {(
                    [
                      {
                        key: 'profile',
                        label: 'Profil & Role',
                        icon: UserCog,
                      },
                      {
                        key: 'team_access',
                        label: 'Tim & Akses',
                        icon: Users,
                      },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const isActive = manageActiveTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        data-testid={`manage-tab-${tab.key}`}
                        onClick={() => setManageActiveTab(tab.key)}
                        className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          isActive
                            ? 'bg-gradient-to-r from-[#0277BD] to-[#00B4D8] text-white shadow-sm'
                            : isDark
                            ? 'text-slate-400 hover:text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {saveDetailedEditError && (
                  <div
                    data-testid="manage-user-error-banner"
                    className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{saveDetailedEditError}</span>
                  </div>
                )}
              </div>

              {/* Scrollable Modal Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {/* TAB 1: PROFIL & ROLE */}
                {manageActiveTab === 'profile' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="superadmin-edit-name"
                          className="block text-xs font-semibold mb-1"
                        >
                          Nama Lengkap
                        </label>
                        <input
                          id="superadmin-edit-name"
                          data-testid="superadmin-edit-name"
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className={`w-full px-3 py-2.5 rounded-xl text-xs border ${inputCls}`}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="modal-role-select"
                          className="block text-xs font-semibold mb-1"
                        >
                          Role Jabatan
                        </label>
                        <select
                          id="modal-role-select"
                          data-testid="modal-role-select"
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          className={`w-full px-3 py-2.5 rounded-xl text-xs font-mono border ${inputCls}`}
                        >
                          {Array.from(
                            new Set([...COMPANY_ROLES, editRole].filter(Boolean))
                          ).map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="modal-division-select"
                          className="block text-xs font-semibold mb-1"
                        >
                          Division (Divisi RBAC)
                        </label>
                        <select
                          id="modal-division-select"
                          data-testid="modal-division-select"
                          value={editDivision}
                          onChange={(e) => setEditDivision(e.target.value)}
                          className={`w-full px-3 py-2.5 rounded-xl text-xs font-mono border ${inputCls}`}
                        >
                          {Array.from(
                            new Set(
                              [...COMPANY_DIVISIONS, editDivision].filter(
                                Boolean
                              )
                            )
                          ).map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="superadmin-edit-supervisor"
                          className="block text-xs font-semibold mb-1"
                        >
                          Supervisor (Report To)
                        </label>
                        <select
                          id="superadmin-edit-supervisor"
                          data-testid="superadmin-edit-supervisor"
                          value={editSupervisor}
                          onChange={(e) => setEditSupervisor(e.target.value)}
                          className={`w-full px-3 py-2.5 rounded-xl text-xs font-mono border ${inputCls}`}
                        >
                          <option value="Board of Founders Futari">
                            Board of Founders Futari (Top Executive)
                          </option>
                          {activePersonnelList
                            .filter((p) => p.staffId !== editingStaff.staffId)
                            .map((p) => {
                              const formatted = `${p.name} (${p.role})`;
                              return (
                                <option key={p.staffId} value={formatted}>
                                  {formatted}
                                </option>
                              );
                            })}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Ruangan Virtual Office
                        </label>
                        <select
                          data-testid="superadmin-edit-room"
                          value={editRoomName}
                          onChange={(e) =>
                            setEditRoomName(
                              e.target.value as VirtualOfficeRoomName
                            )
                          }
                          className={`w-full px-3 py-2.5 rounded-xl text-xs border ${inputCls}`}
                        >
                          {VIRTUAL_OFFICE_ROOMS.map((rm) => (
                            <option key={rm.roomName} value={rm.roomName}>
                              {formatRoomDisplayName(rm.roomName)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="superadmin-edit-password"
                          className="block text-xs font-semibold mb-1"
                        >
                          Reset Password Akun
                        </label>
                        <div className="relative flex items-center">
                          <input
                            id="superadmin-edit-password"
                            data-testid="superadmin-edit-password"
                            type={showEditPassword ? 'text' : 'password'}
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            placeholder="Min. 6 karakter..."
                            className={`w-full px-3 py-2.5 pr-10 rounded-xl text-xs font-mono border ${inputCls}`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowEditPassword((prev) => !prev)}
                            title={
                              showEditPassword
                                ? 'Sembunyikan Password'
                                : 'Lihat Password'
                            }
                            aria-label="Toggle Password Visibility"
                            className="absolute right-2.5 p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                          >
                            {showEditPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Account Status & Danger Zone */}
                    {editingStaff.email.toLowerCase() !==
                      DEVELOPER_SUPERADMIN_EMAIL && (
                      <div
                        className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                          isDark
                            ? 'bg-slate-950/60 border-slate-800'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold">
                            Status Akun:{' '}
                            <span
                              className={
                                editingStaff.isSuspended
                                  ? 'text-rose-400'
                                  : 'text-emerald-400'
                              }
                            >
                              {editingStaff.isSuspended
                                ? 'SUSPENDED'
                                : 'ACTIVE'}
                            </span>
                          </p>
                          <p className={`text-[11px] ${mutedText}`}>
                            Suspend untuk menonaktifkan akses login sementara, atau hapus permanen.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            data-testid={`suspend-toggle-${editingStaff.staffId}`}
                            onClick={() => {
                              onToggleSuspendUser(editingStaff.staffId);
                              setEditingStaff((prev) =>
                                prev
                                  ? { ...prev, isSuspended: !prev.isSuspended }
                                  : null
                              );
                            }}
                            className="px-3 py-2 rounded-xl text-xs font-bold border border-amber-500/45 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>
                              {editingStaff.isSuspended
                                ? 'Reactivate'
                                : 'Suspend'}
                            </span>
                          </button>
                          <button
                            type="button"
                            data-testid={`delete-user-btn-${editingStaff.staffId}`}
                            onClick={() => setPendingDeleteUser(editingStaff)}
                            className="px-3 py-2 rounded-xl text-xs font-bold border border-rose-500/50 bg-rose-500/15 text-rose-400 hover:bg-rose-600 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus Akun</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: TIM & AKSES */}
                {manageActiveTab === 'team_access' && (
                  <div className="space-y-4">
                    {/* Team Members Assignment */}
                    <div
                      data-testid="modal-team-members-section"
                      className={`p-3.5 sm:p-4 rounded-2xl border space-y-3 ${
                        isDark
                          ? 'bg-slate-950/60 border-slate-800'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            <span>Team Members (Bawahan Langsung)</span>
                          </p>
                          <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                            Personel yang melapor langsung ke{' '}
                            <strong>{editName || editingStaff.name}</strong>.
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/20 text-emerald-400 shrink-0">
                          {editTeamMemberIds.length} Dipilih
                        </span>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={teamSearchQuery}
                          onChange={(e) => setTeamSearchQuery(e.target.value)}
                          placeholder="Cari nama anggota tim..."
                          className={`w-full pl-8 pr-3 py-2 rounded-xl text-xs border ${inputCls}`}
                        />
                      </div>

                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {teamCandidates.map((candidate) => {
                          const isChecked = editTeamMemberIds.includes(
                            candidate.staffId
                          );
                          return (
                            <label
                              key={candidate.staffId}
                              data-testid={`team-member-checkbox-${candidate.staffId}`}
                              className={`flex items-center justify-between gap-3 p-3 rounded-2xl border cursor-pointer transition-colors ${
                                isChecked
                                  ? 'border-emerald-500/60 bg-emerald-500/15'
                                  : isDark
                                  ? 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-[11px] font-mono shrink-0"
                                  style={{
                                    backgroundColor: candidate.avatarColor,
                                  }}
                                >
                                  {candidate.initials}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold truncate">
                                    {candidate.name}
                                  </p>
                                  <p className={`text-[10px] truncate ${mutedText}`}>
                                    {candidate.role} · {candidate.division}
                                  </p>
                                </div>
                              </div>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() =>
                                  toggleMultiSelectId(
                                    candidate.staffId,
                                    editTeamMemberIds,
                                    setEditTeamMemberIds
                                  )
                                }
                                className="w-5 h-5 rounded-lg accent-emerald-500 shrink-0 cursor-pointer"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Attendance Viewers */}
                    <div
                      data-testid="modal-custom-viewers-section"
                      className={`p-3.5 sm:p-4 rounded-2xl border space-y-3 ${
                        isDark
                          ? 'bg-slate-950/60 border-slate-800'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-[#00B4D8] flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Custom Attendance Viewers</span>
                          </p>
                          <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                            Pengguna tambahan yang diizinkan melihat absensi{' '}
                            <strong>{editName || editingStaff.name}</strong>.
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#00B4D8]/20 text-[#00B4D8] shrink-0">
                          {editAllowedViewerIds.length} Viewer
                        </span>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={viewerSearchQuery}
                          onChange={(e) => setViewerSearchQuery(e.target.value)}
                          placeholder="Cari nama viewer..."
                          className={`w-full pl-8 pr-3 py-2 rounded-xl text-xs border ${inputCls}`}
                        />
                      </div>

                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {viewerCandidates.map((viewer) => {
                          const isAllowed = editAllowedViewerIds.includes(
                            viewer.staffId
                          );
                          return (
                            <label
                              key={viewer.staffId}
                              data-testid={`custom-viewer-checkbox-${viewer.staffId}`}
                              className={`flex items-center justify-between gap-3 p-3 rounded-2xl border cursor-pointer transition-colors ${
                                isAllowed
                                  ? 'border-[#00B4D8]/60 bg-[#00B4D8]/15'
                                  : isDark
                                  ? 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-[11px] font-mono shrink-0"
                                  style={{
                                    backgroundColor: viewer.avatarColor,
                                  }}
                                >
                                  {viewer.initials}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold truncate">
                                    {viewer.name}
                                  </p>
                                  <p className={`text-[10px] truncate ${mutedText}`}>
                                    {viewer.role} ({viewer.divisionLabel})
                                  </p>
                                </div>
                              </div>
                              <input
                                type="checkbox"
                                checked={isAllowed}
                                onChange={() =>
                                  toggleMultiSelectId(
                                    viewer.staffId,
                                    editAllowedViewerIds,
                                    setEditAllowedViewerIds
                                  )
                                }
                                className="w-5 h-5 rounded-lg accent-[#00B4D8] shrink-0 cursor-pointer"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Footer */}
              <div
                className={`shrink-0 px-4 py-3 sm:px-6 sm:py-4 border-t flex items-center justify-end gap-2.5 ${
                  isDark
                    ? 'border-slate-800 bg-slate-900/95'
                    : 'border-slate-200 bg-white/95'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  disabled={isSavingDetailedEdit}
                  className={`px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  data-testid="submit-superadmin-edit-btn"
                  disabled={isSavingDetailedEdit}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 shadow-md cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isSavingDetailedEdit ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          OVERLAY MODAL / BOTTOM-SHEET: ADD GOOGLE WORKSPACE ACCOUNT
         ===================================================================== */}
      <AnimatePresence>
        {isRegisterModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="register-workspace-modal-title"
            data-testid="register-workspace-account-modal"
            className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setIsRegisterModalOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: 36, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 32, scale: 0.98 }}
              transition={{ duration: 0.34, ease: LIQUID_SPRING_EASE }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateAccountSubmit}
              className={`w-full sm:max-w-lg max-h-[92dvh] sm:max-h-[88dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border shadow-2xl ${
                isDark
                  ? 'border-amber-500/50 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-900'
              }`}
            >
              {/* Sticky Header */}
              <div
                className={`shrink-0 px-4 pt-3 pb-3 sm:px-6 sm:pt-5 sm:pb-3.5 border-b space-y-2 ${
                  isDark ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div className="sm:hidden w-10 h-1 rounded-full bg-slate-500/50 mx-auto" />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-amber-400">
                    <UserPlus className="w-5 h-5 shrink-0" />
                    <h3
                      id="register-workspace-modal-title"
                      className="text-sm sm:text-base font-bold font-display"
                    >
                      Add New User
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsRegisterModalOpen(false)}
                    aria-label="Tutup Modal Register Account"
                    className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Form Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5">
                <p className={`text-xs leading-relaxed ${mutedText}`}>
                  Tambahkan personel baru ke organisasi Futari lengkap dengan
                  Role, Divisi, dan Supervisor (Report To).
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="new-ws-name-input"
                      className="block text-xs font-semibold text-amber-400 mb-1"
                    >
                      Nama Lengkap *
                    </label>
                    <input
                      id="new-ws-name-input"
                      data-testid="new-ws-name-input"
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Contoh: Dimas Prakoso"
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border ${inputCls}`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-ws-email-input"
                      className="block text-xs font-semibold text-amber-400 mb-1"
                    >
                      Email Akun *
                    </label>
                    <input
                      id="new-ws-email-input"
                      data-testid="new-ws-email-input"
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="nama@futari.id"
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border ${inputCls}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="new-ws-role-select"
                      className="block text-xs font-semibold text-amber-400 mb-1"
                    >
                      Role *
                    </label>
                    <select
                      id="new-ws-role-select"
                      data-testid="new-ws-role-select"
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value)}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border ${inputCls}`}
                    >
                      {COMPANY_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="new-ws-division-select"
                      className="block text-xs font-semibold text-amber-400 mb-1"
                    >
                      Division *
                    </label>
                    <select
                      id="new-ws-division-select"
                      data-testid="new-ws-division-select"
                      value={newDivisionText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNewDivisionText(val);
                        setNewDivision(normalizeSupabaseDivision(val, newRole));
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border ${inputCls}`}
                    >
                      {COMPANY_DIVISIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="new-ws-supervisor-select"
                      className="block text-xs font-semibold text-amber-400 mb-1 flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Supervisor (Report To)</span>
                    </label>
                    <select
                      id="new-ws-supervisor-select"
                      data-testid="new-ws-supervisor-select"
                      value={newSupervisor}
                      onChange={(e) => setNewSupervisor(e.target.value)}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border ${inputCls}`}
                    >
                      {activePersonnelList.map((person) => (
                        <option key={person.staffId} value={person.name}>
                          {person.name} ({person.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="new-ws-branch-select"
                      className="block text-xs font-semibold text-amber-400 mb-1"
                    >
                      Lokasi Cabang
                    </label>
                    <select
                      id="new-ws-branch-select"
                      value={newBranch}
                      onChange={(e) =>
                        setNewBranch(e.target.value as BranchType)
                      }
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border ${inputCls}`}
                    >
                      <option value="JKT">JKT (Jakarta HQ Cipete)</option>
                      <option value="Bandung">Jawa (Regional Hub Jawa)</option>
                    </select>
                  </div>
                </div>

                {formError && (
                  <p className="text-xs text-rose-400 font-semibold">
                    {formError}
                  </p>
                )}
              </div>

              {/* Sticky Footer */}
              <div
                className={`shrink-0 px-4 py-3 sm:px-6 sm:py-4 border-t flex items-center justify-end gap-2.5 ${
                  isDark ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  disabled={isSubmittingPersonnel}
                  className={`px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    isDark
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPersonnel}
                  data-testid="submit-new-workspace-account-btn"
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isSubmittingPersonnel ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Register Account</span>
                  )}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Prompt Modal: Permanent User Deletion */}
      <AnimatePresence>
        {pendingDeleteUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-user-modal-title"
            data-testid="delete-user-confirm-modal"
            className="no-print fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/85"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 12 }}
              transition={{ duration: 0.25, ease: LIQUID_SPRING_EASE }}
              className="w-full max-w-md rounded-3xl border-2 border-red-500/70 bg-slate-900 text-white p-6 shadow-2xl space-y-4 font-mono"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5 text-red-400">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <h3
                    id="delete-user-modal-title"
                    className="text-sm sm:text-base font-bold font-display text-white"
                  >
                    Confirm Permanent User Deletion
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingDeleteUser(null)}
                  aria-label="Cancel Delete Modal"
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p
                data-testid="delete-confirmation-prompt-text"
                className="text-xs sm:text-sm font-bold text-red-300 leading-relaxed"
              >
                Are you sure you want to permanently delete this user?
              </p>

              <div className="p-3.5 rounded-2xl bg-slate-950 border border-red-500/30 space-y-1 text-xs">
                <p className="font-bold text-white">{pendingDeleteUser.name}</p>
                <p className="text-slate-400">{pendingDeleteUser.email}</p>
                <p className="text-[#00B4D8]">
                  {pendingDeleteUser.role} · {pendingDeleteUser.divisionLabel}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  data-testid="cancel-delete-user-btn"
                  onClick={() => setPendingDeleteUser(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="confirm-delete-user-btn"
                  onClick={handleConfirmDeleteUser}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-500 flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Confirm Delete User</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
