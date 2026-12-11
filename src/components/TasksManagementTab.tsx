import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckSquare,
  Square,
  Plus,
  Search,
  LayoutGrid,
  List,
  Pencil,
  Check,
  X,
  Calendar,
  ArrowRight,
  Lock,
  Trash2,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import {
  WorkTaskItem,
  StaffMemberRecord,
  canModifyWorkTask,
  canDeleteWorkTask,
  formatIndonesianDateWithDay,
  isDirectReportOf,
  hasGlobalRoleAccess,
  toLocalDateKey,
} from '../utils/futariLogic';

interface TasksManagementTabProps {
  currentUser: StaffMemberRecord;
  staffList: StaffMemberRecord[];
  tasks: WorkTaskItem[];
  onAddTask: (input: {
    title: string;
    assigned_to: string;
    description: string;
    due_date: string;
    taskName?: string;
    assigneeId?: string;
    startDate?: string;
    deadlineDate?: string;
    notes?: string;
  }) => void;
  onToggleTask: (taskId: string) => void;
  onUpdateTask: (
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
  ) => void;
  onDeleteTask?: (taskId: string) => Promise<void> | void;
  onOpenCalendarTab?: () => void;
  isDark: boolean;
}

type TaskColumnKey = 'TODO' | 'IN_PROGRESS' | 'DONE';

const IN_PROGRESS_STORAGE_KEY = 'futari_task_inprogress_ids_v1';

function getInitials(name: string): string {
  const parts = (name || 'K').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0].slice(0, 2) || 'K').toUpperCase();
}

export const TasksManagementTab: React.FC<TasksManagementTabProps> = ({
  currentUser,
  staffList,
  tasks,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  isDark,
}) => {
  const [personnelUsers, setPersonnelUsers] = useState<
    Array<{ id: any; name: string; email: string; role: string; division?: string }>
  >([]);

  useEffect(() => {
    const fetchPersonnel = async () => {
      try {
        const { data, error } = await supabase
          .from('personnel')
          .select('id, name, email, role, division')
          .order('name', { ascending: true });
        if (!error && Array.isArray(data) && data.length > 0) {
          setPersonnelUsers(data);
        }
      } catch (err) {
        console.warn('Error fetching personnel for tasks:', err);
      }
    };
    fetchPersonnel();
  }, []);

  const availableAssignees = useMemo(() => {
    if (personnelUsers.length > 0) {
      return personnelUsers.map((p) => ({
        id: String(p.id),
        email: p.email,
        name: p.name,
        role: p.role,
        division: p.division || '',
      }));
    }
    return staffList.map((s) => ({
      id: s.staffId,
      email: s.email,
      name: s.name,
      role: s.role,
      division: s.divisionLabel || String(s.division || ''),
    }));
  }, [personnelUsers, staffList]);

  const defaultDeadline = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return toLocalDateKey(d);
  })();

  // Header Controls State
  const [viewMode, setViewMode] = useState<'BOARD' | 'LIST'>('BOARD');
  const [quickFilter, setQuickFilter] = useState<'ALL' | 'MINE'>('ALL');
  const [selectedDivisionFilter, setSelectedDivisionFilter] =
    useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // In-Progress local stage tracking for Kanban Board
  const [inProgressIds, setInProgressIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(IN_PROGRESS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const updateInProgressIds = (next: string[]) => {
    setInProgressIds(next);
    try {
      window.localStorage.setItem(IN_PROGRESS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  // Add Task Modal State
  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState<boolean>(false);
  const [taskTitleInput, setTaskTitleInput] = useState<string>('');
  const [assignedToInput, setAssignedToInput] = useState<string>(
    currentUser.email || ''
  );
  const [dueDateInput, setDueDateInput] = useState<string>(defaultDeadline);
  const [descriptionInput, setDescriptionInput] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  useEffect(() => {
    if (!assignedToInput && availableAssignees.length > 0) {
      const match = availableAssignees.find(
        (a) => a.email.toLowerCase() === (currentUser.email || '').toLowerCase()
      );
      setAssignedToInput(match?.email || availableAssignees[0].email);
    }
  }, [availableAssignees, currentUser.email, assignedToInput]);

  // Task Editing State
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editAssignedTo, setEditAssignedTo] = useState<string>('');
  const [editDueDate, setEditDueDate] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [confirmDeleteTask, setConfirmDeleteTask] =
    useState<WorkTaskItem | null>(null);

  const surfaceCard = isDark
    ? 'bg-slate-900/70 backdrop-blur-md border border-slate-800 text-slate-100 shadow-xl'
    : 'bg-white border border-slate-200 text-slate-900 shadow-sm';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  const isGlobalUser = hasGlobalRoleAccess(currentUser);

  const rbacVisibleTasks = useMemo(() => {
    if (isGlobalUser) return tasks;
    const userEmail = (currentUser.email || '').trim().toLowerCase();
    return tasks.filter((t) => {
      const taskEmail = (t.assigned_to || '').trim().toLowerCase();
      if (
        t.assigneeId === currentUser.staffId ||
        t.creatorId === currentUser.staffId
      ) {
        return true;
      }
      if (taskEmail && taskEmail === userEmail) return true;
      const assignee = staffList.find(
        (s) =>
          s.staffId === t.assigneeId ||
          (taskEmail && s.email.toLowerCase() === taskEmail)
      );
      return Boolean(assignee && isDirectReportOf(assignee, currentUser));
    });
  }, [tasks, currentUser, staffList, isGlobalUser]);

  const resolveAssigneeProfile = (task: WorkTaskItem) => {
    const taskEmail = (task.assigned_to || '').trim().toLowerCase();
    const fromStaff = staffList.find(
      (s) =>
        s.staffId === task.assigneeId ||
        (taskEmail && s.email.toLowerCase() === taskEmail)
    );
    if (fromStaff) {
      return {
        name: fromStaff.name,
        division: fromStaff.divisionLabel || String(fromStaff.division || 'Operasional'),
        role: fromStaff.role,
      };
    }
    const fromPersonnel = availableAssignees.find(
      (a) =>
        a.id === task.assigneeId ||
        (taskEmail && a.email.toLowerCase() === taskEmail)
    );
    if (fromPersonnel) {
      return {
        name: fromPersonnel.name,
        division: fromPersonnel.division || 'Operasional',
        role: fromPersonnel.role,
      };
    }
    return {
      name: task.assigneeName || 'Tim Futari',
      division: 'Operasional',
      role: '-',
    };
  };

  const divisionOptions = useMemo(() => {
    const set = new Set<string>();
    rbacVisibleTasks.forEach((t) => {
      const prof = resolveAssigneeProfile(t);
      if (prof.division) set.add(prof.division);
    });
    return Array.from(set).sort();
  }, [rbacVisibleTasks, staffList, availableAssignees]);

  const filteredTasks = useMemo(() => {
    const userEmail = (currentUser.email || '').trim().toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    return rbacVisibleTasks.filter((t) => {
      if (quickFilter === 'MINE') {
        const taskEmail = (t.assigned_to || '').trim().toLowerCase();
        const isMine =
          t.assigneeId === currentUser.staffId ||
          t.creatorId === currentUser.staffId ||
          (userEmail && taskEmail === userEmail);
        if (!isMine) return false;
      }
      const prof = resolveAssigneeProfile(t);
      if (
        selectedDivisionFilter !== 'ALL' &&
        prof.division !== selectedDivisionFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (t.title || t.taskName || '').toLowerCase().includes(q) ||
        (t.description || t.notes || '').toLowerCase().includes(q) ||
        prof.name.toLowerCase().includes(q) ||
        prof.division.toLowerCase().includes(q)
      );
    });
  }, [
    rbacVisibleTasks,
    quickFilter,
    selectedDivisionFilter,
    searchQuery,
    currentUser,
  ]);

  const getTaskColumn = (task: WorkTaskItem): TaskColumnKey => {
    if (task.completed || task.is_completed) return 'DONE';
    if (inProgressIds.includes(task.id)) return 'IN_PROGRESS';
    return 'TODO';
  };

  const moveTaskToColumn = (task: WorkTaskItem, targetCol: TaskColumnKey) => {
    if (!canModifyWorkTask(currentUser, task, staffList)) return;
    const isCurrentlyDone = Boolean(task.completed || task.is_completed);

    if (targetCol === 'DONE') {
      if (!isCurrentlyDone) {
        onToggleTask(task.id);
      }
      if (inProgressIds.includes(task.id)) {
        updateInProgressIds(inProgressIds.filter((id) => id !== task.id));
      }
      return;
    }

    if (isCurrentlyDone) {
      onToggleTask(task.id);
    }
    if (targetCol === 'IN_PROGRESS') {
      if (!inProgressIds.includes(task.id)) {
        updateInProgressIds([...inProgressIds, task.id]);
      }
    } else {
      updateInProgressIds(inProgressIds.filter((id) => id !== task.id));
    }
  };

  const handleCreateTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const title = taskTitleInput.trim();
    if (!title) {
      setFormError('Nama Pekerjaan wajib diisi.');
      return;
    }
    if (!assignedToInput) {
      setFormError('Personel Pelaksana wajib dipilih.');
      return;
    }
    if (!dueDateInput) {
      setFormError('Tenggat Waktu wajib diisi.');
      return;
    }

    onAddTask({
      title,
      assigned_to: assignedToInput,
      description: descriptionInput.trim(),
      due_date: dueDateInput,
      taskName: title,
      assigneeId: assignedToInput,
      deadlineDate: dueDateInput,
      notes: descriptionInput.trim(),
    });

    setTaskTitleInput('');
    setDescriptionInput('');
    setIsAddTaskModalOpen(false);
  };

  const handleStartEdit = (task: WorkTaskItem) => {
    if (!canModifyWorkTask(currentUser, task, staffList)) return;
    setEditingTaskId(task.id);
    setEditTitle(task.title || task.taskName);
    setEditAssignedTo(task.assigned_to || task.assigneeId);
    setEditDueDate(
      task.due_date ? task.due_date.split('T')[0] : task.deadlineDate
    );
    setEditDescription(task.description || task.notes || '');
  };

  const handleSaveEdit = (taskId: string) => {
    if (!editTitle.trim()) return;
    onUpdateTask(taskId, {
      title: editTitle.trim(),
      assigned_to: editAssignedTo,
      due_date: editDueDate,
      description: editDescription.trim(),
      taskName: editTitle.trim(),
      assigneeId: editAssignedTo,
      deadlineDate: editDueDate,
      notes: editDescription.trim(),
    });
    setEditingTaskId(null);
  };

  const columnsMeta: Array<{
    key: TaskColumnKey;
    label: string;
    dotColor: string;
    badgeBg: string;
  }> = [
    {
      key: 'TODO',
      label: 'To-Do',
      dotColor: 'bg-slate-400',
      badgeBg: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
    },
    {
      key: 'IN_PROGRESS',
      label: 'In Progress',
      dotColor: 'bg-amber-400',
      badgeBg: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    },
    {
      key: 'DONE',
      label: 'Done',
      dotColor: 'bg-emerald-400',
      badgeBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    },
  ];

  const getDivisionPillStyle = (divName: string) => {
    const lower = divName.toLowerCase();
    if (lower.includes('design') || lower.includes('digital')) {
      return 'bg-purple-500/15 text-purple-400 border-purple-500/30';
    }
    if (lower.includes('finance')) {
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    }
    if (lower.includes('hrd')) {
      return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
    if (lower.includes('project') || lower.includes('pm')) {
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    }
    return 'bg-[#00B4D8]/15 text-[#00B4D8] border-[#00B4D8]/30';
  };

  return (
    <div className="space-y-5 liquid-enter">
      {/* Taskly Top Control Bar */}
      <div className={`p-4 sm:p-5 rounded-3xl ${surfaceCard} space-y-3.5`}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#00B4D8] font-semibold">
              Jobdesk &amp; Operational Board
            </span>
            <h1 className="text-lg sm:text-xl font-bold font-display">
              Workspace Tugas Tim
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Bar */}
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tugas atau pelaksana..."
                className={`w-full pl-8 pr-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
                  isDark
                    ? 'bg-slate-950 border-slate-800 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            {/* View Switcher: Board View vs List View */}
            <div
              className={`inline-flex rounded-xl p-0.5 border ${
                isDark
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              <button
                type="button"
                data-testid="jobdesk-board-view-btn"
                onClick={() => setViewMode('BOARD')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 liquid-spring cursor-pointer ${
                  viewMode === 'BOARD'
                    ? 'bg-[#0277BD] text-white shadow-sm'
                    : mutedText
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Board View</span>
              </button>
              <button
                type="button"
                data-testid="jobdesk-list-view-btn"
                onClick={() => setViewMode('LIST')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 liquid-spring cursor-pointer ${
                  viewMode === 'LIST'
                    ? 'bg-[#0277BD] text-white shadow-sm'
                    : mutedText
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List View</span>
              </button>
            </div>

            {/* Primary CTA: + Tambah Tugas */}
            <button
              type="button"
              data-testid="open-add-task-modal-btn"
              onClick={() => {
                setFormError('');
                setIsAddTaskModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 shadow-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Tambah Tugas</span>
            </button>
          </div>
        </div>

        {/* Quick Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {(
            [
              { key: 'ALL', label: `Semua (${rbacVisibleTasks.length})` },
              { key: 'MINE', label: 'Tugas Saya' },
            ] as const
          ).map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setQuickFilter(pill.key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border liquid-spring cursor-pointer ${
                quickFilter === pill.key
                  ? 'bg-[#00B4D8] text-slate-950 border-[#00B4D8]'
                  : isDark
                  ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              {pill.label}
            </button>
          ))}

          <select
            aria-label="Filter Tugas per Divisi"
            value={selectedDivisionFilter}
            onChange={(e) => setSelectedDivisionFilter(e.target.value)}
            className={`px-3 py-1 rounded-full text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-[#00B4D8] ${
              isDark
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            <option value="ALL">Semua Divisi</option>
            {divisionOptions.map((div) => (
              <option key={div} value={div}>
                {div}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* BOARD VIEW (3 Columns: To-Do | In Progress | Done) */}
      {viewMode === 'BOARD' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {columnsMeta.map((col) => {
            const colTasks = filteredTasks.filter(
              (t) => getTaskColumn(t) === col.key
            );
            return (
              <div
                key={col.key}
                data-testid={`kanban-col-${col.key}`}
                className={`p-3.5 rounded-3xl border space-y-3 ${
                  isDark
                    ? 'bg-slate-900/50 border-slate-800/90'
                    : 'bg-slate-100/80 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.dotColor}`} />
                    <h2 className="text-xs font-bold uppercase tracking-wider">
                      {col.label} ({colTasks.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    title="Tambah Tugas Baru"
                    onClick={() => {
                      setFormError('');
                      setIsAddTaskModalOpen(true);
                    }}
                    className={`p-1 rounded-lg hover:bg-slate-800/30 cursor-pointer ${mutedText}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {colTasks.length === 0 ? (
                  <div
                    className={`p-6 rounded-2xl border border-dashed text-center text-xs ${
                      isDark
                        ? 'border-slate-800 text-slate-500'
                        : 'border-slate-300 text-slate-400'
                    }`}
                  >
                    Belum ada tugas di kolom {col.label}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {colTasks.map((task) => {
                      const canEdit = canModifyWorkTask(
                        currentUser,
                        task,
                        staffList
                      );
                      const assignee = resolveAssigneeProfile(task);
                      const displayTitle = task.title || task.taskName;
                      const displayDesc = task.description || task.notes || '';
                      const dueStr = task.due_date
                        ? task.due_date.split('T')[0]
                        : task.deadlineDate;
                      const progressSegments =
                        col.key === 'DONE' ? 3 : col.key === 'IN_PROGRESS' ? 2 : 1;

                      if (editingTaskId === task.id) {
                        return (
                          <div
                            key={task.id}
                            className={`p-3.5 rounded-2xl border space-y-2.5 ${
                              isDark
                                ? 'bg-slate-950 border-[#00B4D8]/50'
                                : 'bg-white border-[#0277BD]'
                            }`}
                          >
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                                isDark
                                  ? 'bg-slate-900 border-slate-700 text-white'
                                  : 'bg-slate-50 border-slate-300 text-slate-900'
                              }`}
                            />
                            <select
                              value={editAssignedTo}
                              onChange={(e) => setEditAssignedTo(e.target.value)}
                              className={`w-full px-2.5 py-1.5 rounded-lg text-xs border ${
                                isDark
                                  ? 'bg-slate-900 border-slate-700 text-white'
                                  : 'bg-slate-50 border-slate-300 text-slate-900'
                              }`}
                            >
                              {availableAssignees.map((s) => (
                                <option key={s.id || s.email} value={s.email}>
                                  {s.name} — {s.role}
                                </option>
                              ))}
                            </select>
                            <input
                              type="date"
                              value={editDueDate}
                              onChange={(e) => setEditDueDate(e.target.value)}
                              className={`w-full max-w-full min-w-0 box-border block appearance-none px-2.5 py-1.5 rounded-lg text-xs font-mono border ${
                                isDark
                                  ? 'bg-slate-900 border-slate-700 text-white'
                                  : 'bg-slate-50 border-slate-300 text-slate-900'
                              }`}
                            />
                            <textarea
                              rows={2}
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              className={`w-full px-2.5 py-1.5 rounded-lg text-xs border ${
                                isDark
                                  ? 'bg-slate-900 border-slate-700 text-white'
                                  : 'bg-slate-50 border-slate-300 text-slate-900'
                              }`}
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingTaskId(null)}
                                className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-800 text-slate-300 cursor-pointer"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(task.id)}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 text-white inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>Simpan</span>
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={task.id}
                          data-testid={`work-task-item-${task.id}`}
                          className={`p-4 rounded-2xl border space-y-3 liquid-card-hover ${
                            isDark
                              ? 'bg-slate-950/90 border-slate-800 hover:border-slate-700'
                              : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                          }`}
                        >
                          {/* Top Row: Category Pill + Edit/Delete/Lock */}
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border truncate max-w-[180px] ${getDivisionPillStyle(
                                assignee.division
                              )}`}
                            >
                              {assignee.division}
                            </span>

                            <div className="flex items-center gap-1">
                              {col.key === 'DONE' &&
                                canDeleteWorkTask(currentUser, task) &&
                                onDeleteTask && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteTask(task)}
                                    data-testid={`delete-task-btn-${task.id}`}
                                    aria-label="Hapus Tugas"
                                    title="Hapus Tugas Selesai"
                                    className="p-1 rounded-lg text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              {canEdit ? (
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(task)}
                                  aria-label="Edit Tugas"
                                  className={`p-1 rounded-lg hover:bg-slate-800/40 cursor-pointer ${mutedText}`}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <Lock className="w-3.5 h-3.5 text-slate-500" />
                              )}
                            </div>
                          </div>

                          {/* Title & Notes */}
                          <div className="space-y-1">
                            <h3
                              className={`text-sm font-bold leading-snug ${
                                col.key === 'DONE'
                                  ? 'line-through opacity-65'
                                  : ''
                              }`}
                            >
                              {displayTitle}
                            </h3>
                            {displayDesc && (
                              <p className={`text-xs line-clamp-2 ${mutedText}`}>
                                {displayDesc}
                              </p>
                            )}
                          </div>

                          {/* Segmented Progress Bar */}
                          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                            {[1, 2, 3].map((stepIdx) => (
                              <div
                                key={stepIdx}
                                className={`h-1.5 rounded-full liquid-spring ${
                                  stepIdx <= progressSegments
                                    ? col.key === 'DONE'
                                      ? 'bg-emerald-500'
                                      : col.key === 'IN_PROGRESS'
                                      ? 'bg-amber-400'
                                      : 'bg-[#00B4D8]'
                                    : isDark
                                    ? 'bg-slate-800'
                                    : 'bg-slate-200'
                                }`}
                              />
                            ))}
                          </div>

                          {/* Quick Move Controls */}
                          {canEdit && (
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              {col.key !== 'TODO' && (
                                <button
                                  type="button"
                                  onClick={() => moveTaskToColumn(task, 'TODO')}
                                  className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800/70 text-slate-300 hover:bg-slate-700 cursor-pointer"
                                >
                                  To-Do
                                </button>
                              )}
                              {col.key !== 'IN_PROGRESS' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    moveTaskToColumn(task, 'IN_PROGRESS')
                                  }
                                  className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                                >
                                  In Progress
                                </button>
                              )}
                              {col.key !== 'DONE' && (
                                <button
                                  type="button"
                                  onClick={() => moveTaskToColumn(task, 'DONE')}
                                  className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 inline-flex items-center gap-0.5 cursor-pointer"
                                >
                                  <span>Done</span>
                                  <ArrowRight className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Footer: Deadline Left + Assignee Avatar & Full Name Right */}
                          <div className="pt-2 border-t border-slate-800/40 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400">
                              <Calendar className="w-3 h-3 shrink-0" />
                              <span>{formatIndonesianDateWithDay(dueStr, 'short')}</span>
                            </span>

                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#0277BD] to-[#00B4D8] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                {getInitials(assignee.name)}
                              </span>
                              <span className="text-[11px] font-semibold truncate max-w-[120px]">
                                {assignee.name}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className={`rounded-3xl border overflow-hidden ${surfaceCard}`}>
          {filteredTasks.length === 0 ? (
            <div className={`p-8 text-center text-xs ${mutedText}`}>
              Tidak ada pekerjaan yang sesuai dengan filter saat ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/40">
              {filteredTasks.map((task) => {
                const canEdit = canModifyWorkTask(currentUser, task, staffList);
                const assignee = resolveAssigneeProfile(task);
                const col = getTaskColumn(task);
                const dueStr = task.due_date
                  ? task.due_date.split('T')[0]
                  : task.deadlineDate;
                return (
                  <div
                    key={task.id}
                    data-testid={`work-task-item-${task.id}`}
                    className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-800/15 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => canEdit && onToggleTask(task.id)}
                        className="mt-0.5 cursor-pointer disabled:opacity-40"
                      >
                        {col === 'DONE' ? (
                          <CheckSquare className="w-5 h-5 text-emerald-400" />
                        ) : (
                          <Square className="w-5 h-5 text-[#00B4D8]" />
                        )}
                      </button>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-bold ${
                              col === 'DONE' ? 'line-through opacity-60' : ''
                            }`}
                          >
                            {task.title || task.taskName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getDivisionPillStyle(
                              assignee.division
                            )}`}
                          >
                            {assignee.division}
                          </span>
                        </div>
                        {(task.description || task.notes) && (
                          <p className={`text-xs ${mutedText}`}>
                            {task.description || task.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#0277BD] to-[#00B4D8] text-white text-[10px] font-bold flex items-center justify-center">
                          {getInitials(assignee.name)}
                        </span>
                        <span className="text-xs font-semibold">
                          {assignee.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-amber-400 inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{formatIndonesianDateWithDay(dueStr, 'short')}</span>
                      </span>
                      {col === 'DONE' &&
                        canDeleteWorkTask(currentUser, task) &&
                        onDeleteTask && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTask(task)}
                            data-testid={`delete-task-list-btn-${task.id}`}
                            title="Hapus Tugas Selesai"
                            className="p-1.5 rounded-lg border border-rose-500/35 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode('BOARD');
                            handleStartEdit(task);
                          }}
                          className={`p-1.5 rounded-lg border border-slate-700/60 hover:border-[#00B4D8] cursor-pointer ${mutedText}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal Tambah Tugas */}
      {isAddTaskModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="add-task-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreateTaskSubmit}
            className={`w-full max-w-md rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl liquid-enter ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#00B4D8] font-semibold">
                  Taskly Workspace
                </span>
                <h2 className="text-base font-bold font-display">
                  Tambah Tugas Baru
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAddTaskModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label
                htmlFor="work-task-name-input"
                className="block text-xs font-semibold mb-1"
              >
                Nama Pekerjaan *
              </label>
              <input
                id="work-task-name-input"
                data-testid="work-task-name-input"
                type="text"
                required
                value={taskTitleInput}
                onChange={(e) => setTaskTitleInput(e.target.value)}
                placeholder="Contoh: Finalisasi Dekorasi Booth Client"
                className={`w-full px-3 py-2 rounded-xl text-xs border ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="work-task-assignee-select"
                className="block text-xs font-semibold mb-1"
              >
                Personel Pelaksana *
              </label>
              <select
                id="work-task-assignee-select"
                data-testid="work-task-assignee-select"
                value={assignedToInput}
                onChange={(e) => setAssignedToInput(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl text-xs border ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              >
                {availableAssignees.map((s) => (
                  <option key={s.id || s.email} value={s.email}>
                    {s.name} — {s.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 w-full overflow-hidden">
              <label
                htmlFor="work-task-due-date"
                className="block text-xs font-semibold text-amber-400 mb-1"
              >
                Tenggat Waktu *
              </label>
              <input
                id="work-task-due-date"
                data-testid="work-task-deadline-date"
                type="date"
                required
                value={dueDateInput}
                onChange={(e) => setDueDateInput(e.target.value)}
                className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2 rounded-xl text-xs font-mono border ${
                  isDark
                    ? 'bg-slate-950 border-amber-500/50 text-white'
                    : 'bg-slate-50 border-amber-400 text-slate-900'
                }`}
              />
              {dueDateInput && (
                <p className="text-[11px] font-medium text-[#00B4D8] mt-1">
                  {formatIndonesianDateWithDay(dueDateInput, 'full')}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="work-task-description-input"
                className="block text-xs font-semibold mb-1"
              >
                Catatan
              </label>
              <textarea
                id="work-task-description-input"
                data-testid="work-task-notes-input"
                rows={3}
                value={descriptionInput}
                onChange={(e) => setDescriptionInput(e.target.value)}
                placeholder="Detail pekerjaan atau link brief..."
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

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAddTaskModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                data-testid="submit-work-task-btn"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 cursor-pointer"
              >
                Simpan Tugas
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Tugas Selesai */}
      {confirmDeleteTask && onDeleteTask && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="confirm-delete-task-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <div
            className={`w-full max-w-md rounded-3xl border p-5 space-y-4 shadow-2xl liquid-enter ${
              isDark
                ? 'bg-slate-900 border-rose-500/40 text-slate-100'
                : 'bg-white border-rose-300 text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-400">
                  Konfirmasi Hapus Tugas
                </span>
                <h3 className="text-base font-bold font-display">
                  Hapus Tugas Selesai?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteTask(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              Tugas <strong>{confirmDeleteTask.title || confirmDeleteTask.taskName}</strong> akan dihapus permanen dari daftar Jobdesk.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteTask(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                data-testid="confirm-delete-task-submit-btn"
                onClick={() => {
                  const idToDelete = confirmDeleteTask.id;
                  setConfirmDeleteTask(null);
                  void onDeleteTask(idToDelete);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 cursor-pointer"
              >
                Ya, Hapus Tugas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
