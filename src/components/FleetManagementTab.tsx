import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Car,
  PlusCircle,
  ShieldCheck,
  Pencil,
  Trash2,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  X,
  Mail,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
  MapPin,
  ExternalLink,
  UploadCloud,
  MessageCircle,
  Wrench,
} from 'lucide-react';
import {
  FleetVehicleItem,
  FleetVehicleStatus,
  VehicleConditionStatus,
  VehicleBookingApprovalStatus,
  BranchType,
  StaffMemberRecord,
  CalendarEventItem,
  isVehicleApprover,
  findVehicleBookingConflict,
  buildVehicleBookingWhatsAppUrl,
  formatFleetVehicleOptionLabel,
  toDatetimeLocalInputValue,
  formatBookingTimestamptzLabel,
} from '../utils/futariLogic';
import { uploadPortalAttachment } from '../utils/portalStorage';

export interface VehicleCrudPayload {
  model: string;
  licensePlate: string;
  status: FleetVehicleStatus;
  branch?: BranchType;
  notes?: string;
  image_url?: string | null;
  condition_status?: VehicleConditionStatus;
  trouble_note?: string | null;
}

export interface EmergencyRescheduleOptions {
  markOldVehicleTrouble?: boolean;
  oldVehicleLabel?: string;
  oldVehicleTroubleNote?: string;
}

interface FleetManagementTabProps {
  currentUser: StaffMemberRecord;
  fleetVehicles: FleetVehicleItem[];
  carBookings: CalendarEventItem[];
  onAddVehicle: (input: VehicleCrudPayload) => Promise<void> | void;
  onUpdateVehicle: (
    vehicleId: string,
    updates: Partial<VehicleCrudPayload>
  ) => Promise<void> | void;
  onDeleteVehicle: (vehicleId: string) => Promise<void> | void;
  onBookVehicle: (newBooking: CalendarEventItem) => Promise<void> | void;
  onUpdateBooking?: (
    bookingId: string,
    updates: Partial<CalendarEventItem>,
    options?: EmergencyRescheduleOptions
  ) => Promise<void> | void;
  onDeleteBooking?: (bookingId: string) => Promise<void> | void;
  isDark: boolean;
}

function getDefaultBookingTimes(): { startLocal: string; endLocal: string } {
  const now = new Date();
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    9,
    0,
    0
  );
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    17,
    0,
    0
  );
  return {
    startLocal: toDatetimeLocalInputValue(start.toISOString()),
    endLocal: toDatetimeLocalInputValue(end.toISOString()),
  };
}

export const FleetManagementTab: React.FC<FleetManagementTabProps> = ({
  currentUser,
  fleetVehicles,
  carBookings,
  onAddVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
  onBookVehicle,
  onUpdateBooking,
  onDeleteBooking,
  isDark,
}) => {
  // STRICT EXCLUSIVE FLEET APPROVER CHECK (ONLY Pak Rio & Nugi Nugroho!)
  const isFleetApprover = useMemo(
    () => isVehicleApprover(currentUser),
    [currentUser]
  );

  const selectableVehicles = useMemo<FleetVehicleItem[]>(
    () => fleetVehicles,
    [fleetVehicles]
  );

  // Vehicle CRUD + Photo + Condition Form State (Pak Rio & Nugi ONLY)
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [modelInput, setModelInput] = useState<string>('');
  const [licensePlateInput, setLicensePlateInput] = useState<string>('');
  const [statusInput, setStatusInput] = useState<FleetVehicleStatus>('Tersedia');
  const [conditionInput, setConditionInput] =
    useState<VehicleConditionStatus>('AVAILABLE');
  const [troubleNoteInput, setTroubleNoteInput] = useState<string>('');
  const [branchInput, setBranchInput] = useState<BranchType>('JKT');
  const [notesInput, setNotesInput] = useState<string>('');
  const [vehiclePhotoFile, setVehiclePhotoFile] = useState<File | null>(null);
  const [vehiclePhotoPreview, setVehiclePhotoPreview] = useState<string>('');
  const [isSavingVehicle, setIsSavingVehicle] = useState<boolean>(false);
  const [vehicleFormError, setVehicleFormError] = useState<string>('');
  const vehiclePhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Booking Form State (`vehicle_bookings`: email, vehicle, start_time, end_time, purpose, destination_name, destination_maps_url, approval_status='PENDING')
  const defaultTimes = useMemo(() => getDefaultBookingTimes(), []);
  const [selectedVehicleLabel, setSelectedVehicleLabel] = useState<string>(
    () => {
      const firstAvail =
        selectableVehicles.find((v) => v.condition_status !== 'TROUBLE') ||
        selectableVehicles[0];
      return firstAvail ? formatFleetVehicleOptionLabel(firstAvail) : '';
    }
  );
  const [bookingStartTime, setBookingStartTime] = useState<string>(
    defaultTimes.startLocal
  );
  const [bookingEndTime, setBookingEndTime] = useState<string>(
    defaultTimes.endLocal
  );
  const [bookingPurpose, setBookingPurpose] = useState<string>('');
  const [destinationName, setDestinationName] = useState<string>('');
  const [destinationMapsUrl, setDestinationMapsUrl] = useState<string>('');
  const [bookingFormError, setBookingFormError] = useState<string>('');
  const [bookingSuccessMsg, setBookingSuccessMsg] = useState<string>('');
  const [isSubmittingBooking, setIsSubmittingBooking] =
    useState<boolean>(false);
  const [isMobileBookingFormOpen, setIsMobileBookingFormOpen] =
    useState<boolean>(false);
  const [bookingStatusFilter, setBookingStatusFilter] = useState<
    'ALL' | VehicleBookingApprovalStatus
  >('ALL');

  // Full-Edit / Emergency Reschedule Modal State (STRICTLY Pak Rio & Nugi ONLY)
  const [editingBooking, setEditingBooking] =
    useState<CalendarEventItem | null>(null);
  const [editBookingVehicle, setEditBookingVehicle] = useState<string>('');
  const [editBookingStartTime, setEditBookingStartTime] = useState<string>('');
  const [editBookingEndTime, setEditBookingEndTime] = useState<string>('');
  const [editBookingPurpose, setEditBookingPurpose] = useState<string>('');
  const [editDestinationName, setEditDestinationName] = useState<string>('');
  const [editDestinationMapsUrl, setEditDestinationMapsUrl] =
    useState<string>('');
  const [editApprovalStatus, setEditApprovalStatus] =
    useState<VehicleBookingApprovalStatus>('APPROVED');
  const [editAdminOverrideNote, setEditAdminOverrideNote] =
    useState<string>('');
  const [markOldVehicleTrouble, setMarkOldVehicleTrouble] =
    useState<boolean>(false);
  const [oldVehicleTroubleNote, setOldVehicleTroubleNote] =
    useState<string>('');
  const [editModalError, setEditModalError] = useState<string>('');
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);
  const [processingBookingId, setProcessingBookingId] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (selectableVehicles.length > 0) {
      const exists = selectableVehicles.some(
        (v) => formatFleetVehicleOptionLabel(v) === selectedVehicleLabel
      );
      if (!exists) {
        const preferred =
          selectableVehicles.find((v) => v.condition_status !== 'TROUBLE') ||
          selectableVehicles[0];
        setSelectedVehicleLabel(formatFleetVehicleOptionLabel(preferred));
      }
    }
  }, [selectableVehicles, selectedVehicleLabel]);

  const selectedVehicleObj = useMemo(
    () =>
      selectableVehicles.find(
        (v) => formatFleetVehicleOptionLabel(v) === selectedVehicleLabel
      ) || null,
    [selectableVehicles, selectedVehicleLabel]
  );

  const findVehicleForBooking = (booking: CalendarEventItem) => {
    const label = (booking.vehicle || booking.vehicleName || '').toLowerCase();
    return (
      selectableVehicles.find(
        (v) =>
          formatFleetVehicleOptionLabel(v).toLowerCase() === label ||
          (v.licensePlate &&
            label.includes(v.licensePlate.toLowerCase())) ||
          (v.model && label.includes(v.model.toLowerCase()))
      ) || null
    );
  };

  const sortedBookings = useMemo(() => {
    return [...carBookings]
      .filter((b) => {
        if (bookingStatusFilter === 'ALL') return true;
        const st = b.approval_status || 'PENDING';
        return st === bookingStatusFilter;
      })
      .sort((a, b) => {
        const tA = new Date(a.start_time || a.startDate).getTime() || 0;
        const tB = new Date(b.start_time || b.startDate).getTime() || 0;
        return tB - tA;
      });
  }, [carBookings, bookingStatusFilter]);

  const pendingBookingsCount = useMemo(
    () =>
      carBookings.filter((b) => (b.approval_status || 'PENDING') === 'PENDING')
        .length,
    [carBookings]
  );

  const handleQuickApproveOrReject = async (
    booking: CalendarEventItem,
    decision: 'APPROVED' | 'REJECTED'
  ) => {
    if (!isFleetApprover || !onUpdateBooking) return;
    if (decision === 'APPROVED') {
      const startIso =
        booking.start_time || `${booking.startDate}T09:00:00.000Z`;
      const endIso =
        booking.end_time ||
        `${booking.endDate || booking.startDate}T17:00:00.000Z`;
      const conflict = findVehicleBookingConflict({
        bookings: carBookings,
        vehicleLabel: booking.vehicle || booking.vehicleName || '',
        startIso,
        endIso,
        excludeBookingId: booking.id,
      });
      if (conflict && conflict.approval_status === 'APPROVED') {
        setBookingFormError(
          `Bentrok jadwal! Unit "${
            booking.vehicle || booking.vehicleName
          }" sudah di-Approve untuk ${conflict.picName} pada jam tersebut. Gunakan tombol "Edit / Atur Ulang Booking" untuk memindahkan unit/jam.`
        );
        return;
      }
    }

    setProcessingBookingId(booking.id);
    try {
      await onUpdateBooking(booking.id, {
        approval_status: decision,
        approved_by: decision === 'APPROVED' ? currentUser.name : null,
        last_modified_by: currentUser.name,
      });
      setBookingSuccessMsg(
        decision === 'APPROVED'
          ? `Booking "${booking.vehicle || booking.vehicleName}" oleh ${
              booking.picName
            } telah DISETUJUI (APPROVED) dan tampil di Kalender Kantor.`
          : `Booking "${booking.vehicle || booking.vehicleName}" oleh ${
              booking.picName
            } telah DITOLAK (REJECTED).`
      );
    } finally {
      setProcessingBookingId(null);
    }
  };

  const handleOpenEditBookingModal = (booking: CalendarEventItem) => {
    if (!isFleetApprover) return;
    setEditingBooking(booking);
    setEditModalError('');
    setEditBookingVehicle(
      booking.vehicle ||
        booking.vehicleName ||
        (selectableVehicles[0]
          ? formatFleetVehicleOptionLabel(selectableVehicles[0])
          : '')
    );
    setEditBookingStartTime(
      toDatetimeLocalInputValue(
        booking.start_time || `${booking.startDate}T09:00`
      )
    );
    setEditBookingEndTime(
      toDatetimeLocalInputValue(
        booking.end_time || `${booking.endDate || booking.startDate}T17:00`
      )
    );
    setEditBookingPurpose(booking.purpose || booking.title || '');
    setEditDestinationName(booking.destination_name || booking.location || '');
    setEditDestinationMapsUrl(booking.destination_maps_url || '');
    setEditApprovalStatus(
      booking.approval_status === 'REJECTED' ? 'PENDING' : 'APPROVED'
    );
    setEditAdminOverrideNote(booking.admin_override_note || '');
    setMarkOldVehicleTrouble(false);
    setOldVehicleTroubleNote('');
  };

  const handleSaveEditedBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFleetApprover || !editingBooking) return;
    setEditModalError('');

    const cleanVehicle = editBookingVehicle.trim();
    const cleanPurpose = editBookingPurpose.trim();
    const startParsed = new Date(editBookingStartTime);
    const endParsed = new Date(editBookingEndTime);

    if (!cleanVehicle) {
      setEditModalError('Pilih unit kendaraan terlebih dahulu.');
      return;
    }
    if (!cleanPurpose) {
      setEditModalError('Keperluan pemakaian wajib diisi.');
      return;
    }
    if (
      Number.isNaN(startParsed.getTime()) ||
      Number.isNaN(endParsed.getTime()) ||
      endParsed <= startParsed
    ) {
      setEditModalError(
        'Waktu selesai harus lebih besar dari waktu mulai.'
      );
      return;
    }

    // Prevent assigning a unit currently marked TROUBLE (unless it's being rejected)
    const targetVehObj = selectableVehicles.find(
      (v) => formatFleetVehicleOptionLabel(v) === cleanVehicle
    );
    if (
      editApprovalStatus !== 'REJECTED' &&
      targetVehObj?.condition_status === 'TROUBLE'
    ) {
      setEditModalError(
        `Unit "${cleanVehicle}" sedang berstatus TROUBLE (${
          targetVehObj.trouble_note || 'Dalam perbaikan'
        }). Pilih unit lain yang AVAILABLE.`
      );
      return;
    }

    const startIso = startParsed.toISOString();
    const endIso = endParsed.toISOString();

    // Schedule conflict validation on the target unit & time range
    if (editApprovalStatus !== 'REJECTED') {
      const conflict = findVehicleBookingConflict({
        bookings: carBookings,
        vehicleLabel: cleanVehicle,
        startIso,
        endIso,
        excludeBookingId: editingBooking.id,
      });
      if (conflict) {
        setEditModalError(
          `Bentrok jadwal pada unit "${cleanVehicle}"! Sudah terpakai oleh ${
            conflict.picName
          } (${formatBookingTimestamptzLabel(
            conflict.start_time || conflict.startDate
          )} – ${formatBookingTimestamptzLabel(
            conflict.end_time || conflict.endDate
          )}). Silakan geser jam/tanggal atau pilih unit lain.`
        );
        return;
      }
    }

    const pad = (n: number) => String(n).padStart(2, '0');
    const startDateStr = `${startParsed.getFullYear()}-${pad(
      startParsed.getMonth() + 1
    )}-${pad(startParsed.getDate())}`;
    const endDateStr = `${endParsed.getFullYear()}-${pad(
      endParsed.getMonth() + 1
    )}-${pad(endParsed.getDate())}`;
    const timeSlotStr = `${pad(startParsed.getHours())}:${pad(
      startParsed.getMinutes()
    )} - ${pad(endParsed.getHours())}:${pad(endParsed.getMinutes())} WIB`;

    const oldVehicleLabel =
      editingBooking.vehicle || editingBooking.vehicleName || '';
    const isSwitchingVehicle =
      Boolean(oldVehicleLabel) && oldVehicleLabel !== cleanVehicle;

    setIsSavingEdit(true);
    try {
      if (onUpdateBooking) {
        await onUpdateBooking(
          editingBooking.id,
          {
            vehicle: cleanVehicle,
            vehicleName: cleanVehicle,
            purpose: cleanPurpose,
            title: cleanPurpose,
            start_time: startIso,
            end_time: endIso,
            startDate: startDateStr,
            endDate: endDateStr,
            timeSlot: timeSlotStr,
            location: editDestinationName.trim() || editingBooking.location,
            destination_name: editDestinationName.trim() || null,
            destination_maps_url: editDestinationMapsUrl.trim() || null,
            approval_status: editApprovalStatus,
            approved_by:
              editApprovalStatus === 'APPROVED'
                ? currentUser.name
                : editingBooking.approved_by || null,
            admin_override_note: editAdminOverrideNote.trim() || null,
            last_modified_by: currentUser.name,
          },
          {
            markOldVehicleTrouble: isSwitchingVehicle && markOldVehicleTrouble,
            oldVehicleLabel,
            oldVehicleTroubleNote: oldVehicleTroubleNote.trim() || undefined,
          }
        );
      }
      setBookingSuccessMsg(
        `Jadwal booking berhasil diatur ulang oleh ${currentUser.name} (${cleanVehicle} · Status: ${editApprovalStatus}).`
      );
      setEditingBooking(null);
    } catch (err: any) {
      setEditModalError(
        err?.message || 'Gagal menyimpan perubahan jadwal booking.'
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteBookingItem = async (bookingId: string, label: string) => {
    if (!isFleetApprover) return;
    if (onDeleteBooking) {
      await onDeleteBooking(bookingId);
    }
    setBookingSuccessMsg(
      `Booking "${label}" telah dibatalkan dan dihapus dari jadwal.`
    );
  };

  const surfaceCard = isDark
    ? 'bg-slate-900/60 backdrop-blur-md border border-slate-700/50 shadow-2xl text-slate-100'
    : 'bg-white/70 backdrop-blur-md border border-white/40 shadow-lg text-slate-900';
  const mutedText = isDark ? 'text-slate-300' : 'text-slate-600';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-white'
    : 'bg-white border-slate-300 text-slate-900';

  const handleVehicleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFleetApprover) return;
    setVehicleFormError('');

    const cleanModel = modelInput.trim();
    const cleanPlate = licensePlateInput.trim().toUpperCase();
    if (!cleanModel) {
      setVehicleFormError('Nama / Model Kendaraan wajib diisi.');
      return;
    }
    if (!cleanPlate) {
      setVehicleFormError('Nomor Polisi (Plat Nomor) wajib diisi.');
      return;
    }

    setIsSavingVehicle(true);
    try {
      let uploadedImageUrl: string | undefined = undefined;
      if (vehiclePhotoFile) {
        uploadedImageUrl = await uploadPortalAttachment(
          vehiclePhotoFile,
          'vehicle-photos',
          `${cleanModel}_${cleanPlate}`
        );
      }

      const effectiveStatus: FleetVehicleStatus =
        conditionInput === 'TROUBLE' ? 'Servis' : statusInput;

      if (editingVehicleId) {
        await onUpdateVehicle(editingVehicleId, {
          model: cleanModel,
          licensePlate: cleanPlate,
          status: effectiveStatus,
          branch: branchInput,
          notes: notesInput,
          condition_status: conditionInput,
          trouble_note:
            conditionInput === 'TROUBLE'
              ? troubleNoteInput.trim() || 'Unit sedang mengalami kendala teknis'
              : null,
          ...(uploadedImageUrl !== undefined
            ? { image_url: uploadedImageUrl }
            : {}),
        });
        setEditingVehicleId(null);
      } else {
        await onAddVehicle({
          model: cleanModel,
          licensePlate: cleanPlate,
          status: effectiveStatus,
          branch: branchInput,
          notes: notesInput,
          image_url: uploadedImageUrl || null,
          condition_status: conditionInput,
          trouble_note:
            conditionInput === 'TROUBLE'
              ? troubleNoteInput.trim() || 'Unit sedang mengalami kendala teknis'
              : null,
        });
      }

      setModelInput('');
      setLicensePlateInput('');
      setStatusInput('Tersedia');
      setConditionInput('AVAILABLE');
      setTroubleNoteInput('');
      setNotesInput('');
      setVehiclePhotoFile(null);
      setVehiclePhotoPreview('');
      if (vehiclePhotoInputRef.current) vehiclePhotoInputRef.current.value = '';
    } catch (err: any) {
      setVehicleFormError(err?.message || 'Gagal menyimpan data kendaraan.');
    } finally {
      setIsSavingVehicle(false);
    }
  };

  const handleStartEditVehicle = (vehicle: FleetVehicleItem) => {
    if (!isFleetApprover) return;
    setEditingVehicleId(vehicle.id);
    setModelInput(vehicle.model);
    setLicensePlateInput(vehicle.licensePlate);
    setStatusInput(vehicle.status);
    setConditionInput(vehicle.condition_status || 'AVAILABLE');
    setTroubleNoteInput(vehicle.trouble_note || '');
    setBranchInput(vehicle.branch);
    setNotesInput(vehicle.notes || '');
    setVehiclePhotoFile(null);
    setVehiclePhotoPreview(vehicle.image_url || '');
    setVehicleFormError('');
  };

  const handleBookVehicleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingFormError('');
    setBookingSuccessMsg('');

    const cleanVehicle = selectedVehicleLabel.trim();
    const cleanPurpose = bookingPurpose.trim();
    const cleanDestination = destinationName.trim();
    const cleanMapsUrl = destinationMapsUrl.trim();
    const startParsed = new Date(bookingStartTime);
    const endParsed = new Date(bookingEndTime);

    if (!cleanVehicle) {
      setBookingFormError('Silakan pilih unit kendaraan terlebih dahulu.');
      return;
    }
    if (selectedVehicleObj?.condition_status === 'TROUBLE') {
      setBookingFormError(
        `Unit "${cleanVehicle}" sedang berstatus TROUBLE (${
          selectedVehicleObj.trouble_note || 'Dalam perbaikan'
        }) dan tidak dapat dipinjam sementara waktu.`
      );
      return;
    }
    if (!cleanPurpose) {
      setBookingFormError('Keperluan peminjaman wajib diisi.');
      return;
    }
    if (!cleanDestination) {
      setBookingFormError('Nama tujuan perjalanan wajib diisi.');
      return;
    }
    if (
      Number.isNaN(startParsed.getTime()) ||
      Number.isNaN(endParsed.getTime()) ||
      endParsed <= startParsed
    ) {
      setBookingFormError(
        'Waktu selesai harus setelah waktu mulai pemakaian.'
      );
      return;
    }

    const startIso = startParsed.toISOString();
    const endIso = endParsed.toISOString();

    // Conflict validation against active PENDING / APPROVED bookings
    const conflict = findVehicleBookingConflict({
      bookings: carBookings,
      vehicleLabel: cleanVehicle,
      startIso,
      endIso,
    });
    if (conflict) {
      setBookingFormError(
        `Jadwal bentrok pada unit "${cleanVehicle}"! Sudah dipesan oleh ${
          conflict.picName
        } pada ${formatBookingTimestamptzLabel(
          conflict.start_time || conflict.startDate
        )} – ${formatBookingTimestamptzLabel(
          conflict.end_time || conflict.endDate
        )}.`
      );
      return;
    }

    const pad = (n: number) => String(n).padStart(2, '0');
    const startDateStr = `${startParsed.getFullYear()}-${pad(
      startParsed.getMonth() + 1
    )}-${pad(startParsed.getDate())}`;
    const endDateStr = `${endParsed.getFullYear()}-${pad(
      endParsed.getMonth() + 1
    )}-${pad(endParsed.getDate())}`;
    const timeSlotStr = `${pad(startParsed.getHours())}:${pad(
      startParsed.getMinutes()
    )} - ${pad(endParsed.getHours())}:${pad(endParsed.getMinutes())} WIB`;
    const userEmail = (currentUser.email || '').trim().toLowerCase();

    const newBooking: CalendarEventItem = {
      id: `car_${Date.now()}`,
      email: userEmail,
      vehicle: cleanVehicle,
      vehicleName: cleanVehicle,
      start_time: startIso,
      end_time: endIso,
      purpose: cleanPurpose,
      title: cleanPurpose,
      destination_name: cleanDestination,
      destination_maps_url: cleanMapsUrl || null,
      approval_status: 'PENDING',
      eventType: 'Booking Mobil Operasional',
      location: cleanDestination,
      startDate: startDateStr,
      endDate: endDateStr,
      timeSlot: timeSlotStr,
      picName: `${currentUser.name} (${userEmail})`,
      branch: currentUser.branch,
      notes: `Menunggu approval Fleet Approver (Pak Rio / Nugi)`,
    };

    setIsSubmittingBooking(true);
    try {
      await onBookVehicle(newBooking);
      setBookingPurpose('');
      setDestinationName('');
      setDestinationMapsUrl('');
      setIsMobileBookingFormOpen(false);
      setBookingSuccessMsg(
        `Pengajuan booking "${cleanVehicle}" menuju ${cleanDestination} berhasil dikirim dengan status PENDING (menunggu persetujuan Pak Rio / Nugi).`
      );
    } catch (err: any) {
      setBookingFormError(
        err?.message || 'Gagal menyimpan booking ke tabel vehicle_bookings.'
      );
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-3.5 md:space-y-6"
      data-testid="fleet-management-tab"
    >
      {/* Header + Fleet Approver Role Indicator */}
      <div className={`p-3.5 md:p-6 rounded-2xl border min-w-0 ${surfaceCard}`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
                FLEET BOOKING &amp; APPROVAL SYSTEM
              </span>
              {isFleetApprover && (
                <span
                  data-testid="fleet-approver-badge"
                  className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 inline-flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>FLEET APPROVER AKTIF ({currentUser.name})</span>
                </span>
              )}
              {pendingBookingsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500 text-slate-950">
                  {pendingBookingsCount} Booking Pending
                </span>
              )}
            </div>
            <h1 className="text-lg md:text-2xl font-bold font-display mt-1.5 break-words">
              Manajemen Kendaraan &amp; Approval Jadwal Booking
            </h1>
            <p className={`text-xs md:text-sm mt-0.5 break-words ${mutedText}`}>
              Pengajuan peminjaman unit operasional (status awal PENDING, di-review &amp; diatur ulang oleh Pak Rio / Nugi).
            </p>
          </div>

          <button
            type="button"
            data-testid="mobile-toggle-fleet-booking-form-btn"
            onClick={() => setIsMobileBookingFormOpen((prev) => !prev)}
            className="md:hidden w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>
              {isMobileBookingFormOpen
                ? 'Tutup Form Booking'
                : '+ Ajukan Booking Kendaraan'}
            </span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform ${
                isMobileBookingFormOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* =====================================================================
          1. FORM BOOKING KENDARAAN + PREVIEW FOTO & KONDISI UNIT MOBIL
         ===================================================================== */}
      <form
        onSubmit={handleBookVehicleSubmit}
        data-testid="fleet-booking-form"
        className={`${
          isMobileBookingFormOpen ? 'block' : 'hidden md:block'
        } p-3.5 md:p-6 rounded-2xl border ${surfaceCard} space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-700/40 pb-3">
          <div className="flex items-center gap-2 text-[#00B4D8]">
            <Car className="w-5 h-5" />
            <h2 className="text-base font-bold font-display">
              Form Pengajuan Booking Mobil Operasional
            </h2>
          </div>
          <span className="text-[11px] font-mono text-amber-400">
            Status pengajuan baru: PENDING Approval
          </span>
        </div>

        {/* Selected Vehicle Photo & Condition Banner */}
        {selectedVehicleObj && (
          <div
            data-testid="selected-vehicle-preview-banner"
            className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-3 ${
              selectedVehicleObj.condition_status === 'TROUBLE'
                ? 'bg-rose-500/10 border-rose-500/40'
                : isDark
                ? 'bg-slate-950/75 border-slate-800'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="w-full sm:w-32 h-24 sm:h-20 rounded-lg overflow-hidden border border-slate-700/60 bg-slate-900 flex items-center justify-center shrink-0">
              {selectedVehicleObj.image_url ? (
                <img
                  src={selectedVehicleObj.image_url}
                  alt={selectedVehicleObj.model}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-500 text-[10px] gap-1">
                  <Car className="w-6 h-6 text-[#00B4D8]" />
                  <span>Foto Unit</span>
                </div>
              )}
            </div>
            <div className="space-y-1 min-w-0 flex-1 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm">
                  {selectedVehicleObj.model}
                </span>
                <span className="px-2 py-0.5 rounded font-mono text-[11px] font-bold bg-[#00B4D8]/15 text-[#00B4D8]">
                  {selectedVehicleObj.licensePlate}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    selectedVehicleObj.condition_status === 'TROUBLE'
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  }`}
                >
                  {selectedVehicleObj.condition_status === 'TROUBLE'
                    ? 'TROUBLE / SERVIS'
                    : 'AVAILABLE (SIAP PAKAI)'}
                </span>
              </div>
              {selectedVehicleObj.condition_status === 'TROUBLE' &&
                selectedVehicleObj.trouble_note && (
                  <p className="text-rose-400 font-medium">
                    Kendala Unit: {selectedVehicleObj.trouble_note}
                  </p>
                )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label
              htmlFor="fleet-booking-vehicle-select"
              className="block text-xs font-semibold text-[#00B4D8] mb-1"
            >
              Pilih Unit Mobil *
            </label>
            <select
              id="fleet-booking-vehicle-select"
              data-testid="fleet-booking-vehicle-select"
              value={selectedVehicleLabel}
              onChange={(e) => setSelectedVehicleLabel(e.target.value)}
              className={`w-full px-3 py-2.5 rounded-lg text-xs font-semibold border ${inputCls}`}
            >
              {selectableVehicles.map((v) => {
                const label = formatFleetVehicleOptionLabel(v);
                const cond =
                  v.condition_status === 'TROUBLE' ? 'TROUBLE' : 'AVAILABLE';
                return (
                  <option key={v.id} value={label}>
                    {label} — [{cond}]
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="fleet-booking-start-time-input"
              className="block text-xs font-semibold text-[#00B4D8] mb-1"
            >
              Tanggal &amp; Jam Mulai *
            </label>
            <input
              id="fleet-booking-start-time-input"
              data-testid="fleet-booking-start-time-input"
              type="datetime-local"
              required
              value={bookingStartTime}
              onChange={(e) => setBookingStartTime(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg text-xs font-mono border ${inputCls}`}
            />
          </div>

          <div>
            <label
              htmlFor="fleet-booking-end-time-input"
              className="block text-xs font-semibold text-[#00B4D8] mb-1"
            >
              Tanggal &amp; Jam Selesai *
            </label>
            <input
              id="fleet-booking-end-time-input"
              data-testid="fleet-booking-end-time-input"
              type="datetime-local"
              required
              value={bookingEndTime}
              onChange={(e) => setBookingEndTime(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg text-xs font-mono border ${inputCls}`}
            />
          </div>

          <div>
            <label
              htmlFor="fleet-booking-purpose-input"
              className="block text-xs font-semibold text-[#00B4D8] mb-1"
            >
              Keperluan Operasional *
            </label>
            <input
              id="fleet-booking-purpose-input"
              data-testid="fleet-booking-purpose-input"
              type="text"
              required
              value={bookingPurpose}
              onChange={(e) => setBookingPurpose(e.target.value)}
              placeholder="Contoh: Loading peralatan produksi event"
              className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
            />
          </div>

          <div>
            <label
              htmlFor="fleet-booking-destination-input"
              className="block text-xs font-semibold text-[#00B4D8] mb-1"
            >
              Lokasi / Nama Tujuan *
            </label>
            <input
              id="fleet-booking-destination-input"
              data-testid="fleet-booking-destination-input"
              type="text"
              required
              value={destinationName}
              onChange={(e) => setDestinationName(e.target.value)}
              placeholder="Contoh: JCC Senayan Hall B, Jakarta Pusat"
              className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
            />
          </div>

          <div>
            <label
              htmlFor="fleet-booking-maps-url-input"
              className="block text-xs font-semibold text-[#00B4D8] mb-1"
            >
              Link Google Maps Tujuan (Opsional)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="fleet-booking-maps-url-input"
                data-testid="fleet-booking-maps-url-input"
                type="url"
                value={destinationMapsUrl}
                onChange={(e) => setDestinationMapsUrl(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
              />
              {(destinationMapsUrl.trim() || destinationName.trim()) && (
                <a
                  href={
                    destinationMapsUrl.trim() ||
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      destinationName.trim()
                    )}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Preview Lokasi di Google Maps"
                  className="p-2 rounded-lg bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30 shrink-0"
                >
                  <MapPin className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>

        {bookingFormError && (
          <div
            data-testid="fleet-booking-error-alert"
            className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{bookingFormError}</span>
          </div>
        )}

        {bookingSuccessMsg && (
          <div
            data-testid="fleet-booking-success-alert"
            className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{bookingSuccessMsg}</span>
          </div>
        )}

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={
              isSubmittingBooking ||
              selectedVehicleObj?.condition_status === 'TROUBLE'
            }
            data-testid="submit-fleet-booking-btn"
            className="py-2.5 px-5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 shadow-md inline-flex items-center gap-2 cursor-pointer"
          >
            {isSubmittingBooking ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Mengirim Pengajuan Booking...</span>
              </>
            ) : (
              <>
                <Car className="w-4 h-4" />
                <span>Ajukan Booking Mobil (PENDING)</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* =====================================================================
          2. JADWAL & APPROVAL BOOKING KENDARAAN (`vehicle_bookings`)
             APPROVE / REJECT / FULL-EDIT STRICTLY FOR PAK RIO & NUGI
         ===================================================================== */}
      <div
        className={`p-3.5 md:p-6 rounded-2xl border ${surfaceCard} space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-700/40 pb-3">
          <div>
            <h2 className="text-base font-bold font-display flex items-center gap-2 text-emerald-400">
              <Calendar className="w-4 h-4" />
              <span>
                Daftar Jadwal &amp; Approval Booking Mobil ({sortedBookings.length})
              </span>
            </h2>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              Booking yang telah di-Approve otomatis tampil di halaman Calendar kantor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'ALL', label: `Semua (${carBookings.length})` },
                {
                  key: 'PENDING',
                  label: `Pending (${pendingBookingsCount})`,
                },
                { key: 'APPROVED', label: 'Approved' },
                { key: 'REJECTED', label: 'Rejected' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setBookingStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  bookingStatusFilter === tab.key
                    ? 'bg-[#0277BD] text-white border-[#00B4D8]'
                    : isDark
                    ? 'bg-slate-950 border-slate-800 text-slate-300'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {sortedBookings.length === 0 ? (
          <div
            data-testid="empty-car-bookings-state"
            className={`p-8 rounded-xl border border-dashed text-center text-xs space-y-2 ${
              isDark
                ? 'border-slate-700 bg-slate-950/40 text-slate-400'
                : 'border-slate-300 bg-slate-50 text-slate-600'
            }`}
          >
            <Car className="w-8 h-8 text-[#00B4D8] mx-auto opacity-80" />
            <p className="text-sm font-bold font-display">
              Tidak Ada Jadwal Booking pada Filter Ini
            </p>
          </div>
        ) : (
          <div
            data-testid="vehicle-bookings-schedule-list"
            className="space-y-3"
          >
            {sortedBookings.map((booking) => {
              const vehicleDisplay =
                booking.vehicle || booking.vehicleName || booking.title;
              const purposeDisplay = booking.purpose || booking.title;
              const emailDisplay = booking.email || booking.picName;
              const destDisplay =
                booking.destination_name || booking.location || '-';
              const mapsHref =
                booking.destination_maps_url ||
                (destDisplay !== '-'
                  ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      destDisplay
                    )}`
                  : '');
              const matchedVeh = findVehicleForBooking(booking);
              const approvalSt: VehicleBookingApprovalStatus =
                booking.approval_status || 'PENDING';
              const startTimeFormatted = booking.start_time
                ? formatBookingTimestamptzLabel(booking.start_time)
                : `${booking.startDate} (${booking.timeSlot || '09:00 WIB'})`;
              const endTimeFormatted = booking.end_time
                ? formatBookingTimestamptzLabel(booking.end_time)
                : `${booking.endDate || booking.startDate}`;
              const waShareUrl = buildVehicleBookingWhatsAppUrl(booking);

              return (
                <div
                  key={booking.id}
                  data-testid={`fleet-booking-item-${booking.id}`}
                  className={`p-4 rounded-xl border text-xs space-y-3 ${
                    isDark
                      ? 'bg-slate-950/75 border-slate-800 hover:border-[#00B4D8]/50'
                      : 'bg-white border-slate-200'
                  } transition-colors`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3 min-w-0 flex-1">
                      {/* Vehicle Photo Thumbnail on Booking Card */}
                      <div className="w-full sm:w-28 h-24 sm:h-20 rounded-lg overflow-hidden border border-slate-700/70 bg-slate-900 flex items-center justify-center shrink-0">
                        {matchedVeh?.image_url ? (
                          <img
                            src={matchedVeh.image_url}
                            alt={vehicleDisplay}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Car className="w-7 h-7 text-[#00B4D8] opacity-80" />
                        )}
                      </div>

                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-md font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30">
                            🚗 {vehicleDisplay}
                          </span>
                          <span
                            data-testid={`booking-approval-badge-${booking.id}`}
                            className={`px-2.5 py-0.5 rounded-md font-mono text-[10px] font-bold ${
                              approvalSt === 'APPROVED'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                : approvalSt === 'REJECTED'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                            }`}
                          >
                            {approvalSt}
                          </span>
                          {matchedVeh?.condition_status === 'TROUBLE' && (
                            <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold">
                              ⚠️ UNIT TROUBLE
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-bold break-words">
                          {purposeDisplay}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-mono text-[#00B4D8]">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>
                              {startTimeFormatted} → {endTimeFormatted}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span>Tujuan: <strong>{destDisplay}</strong></span>
                            {mapsHref && (
                              <a
                                href={mapsHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#00B4D8] hover:underline inline-flex items-center gap-0.5 ml-1 font-semibold"
                              >
                                <span>Maps</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </span>
                        </div>

                        <div
                          className={`flex flex-wrap items-center gap-3 text-[11px] ${mutedText}`}
                        >
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Mail className="w-3 h-3 text-[#00B4D8] shrink-0" />
                            <span>
                              Peminjam: <strong>{booking.picName || emailDisplay}</strong>
                            </span>
                          </span>
                          {booking.approved_by && (
                            <span className="text-emerald-400 font-semibold">
                              · Approved by: {booking.approved_by}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Action Buttons: 1-Click WA Share + Exclusive Approver Controls */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800/60">
                      <a
                        href={waShareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`wa-share-booking-btn-${booking.id}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Info via WA</span>
                      </a>

                      {isFleetApprover && (
                        <>
                          {approvalSt !== 'APPROVED' && (
                            <button
                              type="button"
                              disabled={processingBookingId === booking.id}
                              data-testid={`approve-car-booking-btn-${booking.id}`}
                              onClick={() =>
                                handleQuickApproveOrReject(booking, 'APPROVED')
                              }
                              className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          )}

                          {approvalSt !== 'REJECTED' && (
                            <button
                              type="button"
                              disabled={processingBookingId === booking.id}
                              data-testid={`reject-car-booking-btn-${booking.id}`}
                              onClick={() =>
                                handleQuickApproveOrReject(booking, 'REJECTED')
                              }
                              className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          )}

                          <button
                            type="button"
                            data-testid={`edit-car-booking-btn-${booking.id}`}
                            onClick={() => handleOpenEditBookingModal(booking)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30 hover:bg-[#00B4D8]/25 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit / Atur Ulang Booking</span>
                          </button>

                          <button
                            type="button"
                            data-testid={`delete-car-booking-btn-${booking.id}`}
                            onClick={() =>
                              handleDeleteBookingItem(
                                booking.id,
                                vehicleDisplay
                              )
                            }
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 border border-rose-500/30 cursor-pointer"
                            title="Hapus permanen dari database"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Admin Override / Emergency Reschedule Note Banner */}
                  {booking.admin_override_note && (
                    <div
                      data-testid={`admin-override-banner-${booking.id}`}
                      className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div className="text-amber-300">
                        <span className="font-bold">
                          ⚡ Penyesuaian Jadwal / Unit oleh{' '}
                          {booking.last_modified_by || 'Fleet Approver'}:
                        </span>{' '}
                        <span>{booking.admin_override_note}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =====================================================================
          3. DAFTAR UNIT ARMADA OPERASIONAL + UPLOAD FOTO & STATUS AVAILABLE/TROUBLE
         ===================================================================== */}
      <div
        className={`p-3.5 md:p-6 rounded-2xl border ${surfaceCard} space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-sm md:text-base font-bold font-display flex items-center gap-2">
            <Car className="w-4 h-4 text-[#00B4D8] shrink-0" />
            <span>
              Daftar Unit Armada Operasional ({selectableVehicles.length} Unit)
            </span>
          </h2>
        </div>

        {isFleetApprover && (
          <form
            onSubmit={handleVehicleFormSubmit}
            data-testid="fleet-crud-form"
            className="p-4 rounded-xl border border-emerald-500/30 bg-slate-950/50 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <PlusCircle className="w-3.5 h-3.5" />
                <span>
                  {editingVehicleId
                    ? 'Edit Unit Armada, Foto & Status Kondisi'
                    : 'Tambah Unit Armada Baru (Pak Rio & Nugi)'}
                </span>
              </h3>
              {editingVehicleId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingVehicleId(null);
                    setModelInput('');
                    setLicensePlateInput('');
                    setStatusInput('Tersedia');
                    setConditionInput('AVAILABLE');
                    setTroubleNoteInput('');
                    setVehiclePhotoFile(null);
                    setVehiclePhotoPreview('');
                  }}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                id="fleet-model-input"
                data-testid="fleet-model-input"
                type="text"
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                placeholder="Nama / Model Mobil (cth: Innova Zenix)"
                className={`px-3 py-2 rounded-lg text-xs border ${inputCls}`}
              />
              <input
                id="fleet-plate-input"
                data-testid="fleet-plate-input"
                type="text"
                value={licensePlateInput}
                onChange={(e) => setLicensePlateInput(e.target.value)}
                placeholder="Plat Nomor (cth: B 9233 SRO)"
                className={`px-3 py-2 rounded-lg text-xs font-mono border ${inputCls}`}
              />
              <select
                id="fleet-condition-select"
                data-testid="fleet-condition-select"
                value={conditionInput}
                onChange={(e) =>
                  setConditionInput(e.target.value as VehicleConditionStatus)
                }
                className={`px-3 py-2 rounded-lg text-xs font-bold border ${inputCls}`}
              >
                <option value="AVAILABLE">Kondisi: AVAILABLE (Siap Pakai)</option>
                <option value="TROUBLE">Kondisi: TROUBLE (Rusak / Servis)</option>
              </select>

              <div className="flex items-center gap-2">
                <input
                  ref={vehiclePhotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setVehiclePhotoFile(f);
                    if (f) setVehiclePhotoPreview(URL.createObjectURL(f));
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => vehiclePhotoInputRef.current?.click()}
                  className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold border border-[#00B4D8]/40 bg-[#00B4D8]/15 text-[#00B4D8] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>{vehiclePhotoFile ? 'Ganti Foto' : 'Upload Foto Mobil'}</span>
                </button>
              </div>
            </div>

            {conditionInput === 'TROUBLE' && (
              <input
                type="text"
                value={troubleNoteInput}
                onChange={(e) => setTroubleNoteInput(e.target.value)}
                placeholder="Catatan kerusakan / trouble unit (cth: Servis rem & ganti oli di bengkel)..."
                className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
              />
            )}

            {vehiclePhotoPreview && (
              <div className="flex items-center gap-3">
                <img
                  src={vehiclePhotoPreview}
                  alt="Preview Mobil"
                  className="w-28 h-18 object-cover rounded-lg border border-slate-700"
                />
                <span className="text-[11px] text-emerald-400 font-mono">
                  Foto siap disimpan ke portal-attachments/vehicle-photos/
                </span>
              </div>
            )}

            {vehicleFormError && (
              <p className="text-xs text-rose-400">{vehicleFormError}</p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingVehicle}
                data-testid="submit-fleet-vehicle-btn"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
              >
                {isSavingVehicle
                  ? 'Menyimpan...'
                  : editingVehicleId
                  ? 'Simpan Perubahan Unit'
                  : '+ Tambah Unit Armada'}
              </button>
            </div>
          </form>
        )}

        <div
          data-testid="fleet-vehicles-list"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          {selectableVehicles.map((vehicle) => {
            const isTrouble = vehicle.condition_status === 'TROUBLE';
            return (
              <div
                key={vehicle.id}
                data-testid={`fleet-vehicle-card-${vehicle.id}`}
                className={`rounded-xl border overflow-hidden flex flex-col justify-between ${
                  isTrouble
                    ? 'border-rose-500/40 bg-rose-950/20'
                    : isDark
                    ? 'bg-slate-950/75 border-slate-800'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <div className="h-32 w-full bg-slate-900/90 border-b border-slate-800 flex items-center justify-center overflow-hidden relative">
                    {vehicle.image_url ? (
                      <img
                        src={vehicle.image_url}
                        alt={vehicle.model}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center text-slate-500 gap-1">
                        <Car className="w-8 h-8 text-[#00B4D8]/70" />
                        <span className="text-[10px]">Belum ada foto unit</span>
                      </div>
                    )}
                    <span
                      className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold shadow ${
                        isTrouble
                          ? 'bg-rose-600 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {isTrouble ? 'TROUBLE' : 'AVAILABLE'}
                    </span>
                  </div>

                  <div className="p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
                        {vehicle.licensePlate}
                      </span>
                      <span className={`text-[10px] font-semibold ${mutedText}`}>
                        {vehicle.status}
                      </span>
                    </div>
                    <h3 className="text-xs font-bold font-display">
                      {vehicle.model}
                    </h3>
                    {isTrouble && vehicle.trouble_note && (
                      <p className="text-[11px] text-rose-400 flex items-start gap-1">
                        <Wrench className="w-3 h-3 shrink-0 mt-0.5" />
                        <span>{vehicle.trouble_note}</span>
                      </p>
                    )}
                  </div>
                </div>

                {isFleetApprover && (
                  <div className="px-3.5 py-2.5 border-t border-slate-800/60 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateVehicle(vehicle.id, {
                          condition_status: isTrouble ? 'AVAILABLE' : 'TROUBLE',
                          status: isTrouble ? 'Tersedia' : 'Servis',
                          trouble_note: isTrouble
                            ? null
                            : 'Ditandai TROUBLE oleh Fleet Approver',
                        })
                      }
                      className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                        isTrouble
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {isTrouble ? 'Set Available' : 'Set Trouble'}
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid={`edit-vehicle-btn-${vehicle.id}`}
                        onClick={() => handleStartEditVehicle(vehicle)}
                        className="px-2 py-1 rounded text-[10px] font-semibold bg-[#00B4D8]/15 text-[#00B4D8] cursor-pointer"
                      >
                        Edit / Foto
                      </button>
                      <button
                        type="button"
                        data-testid={`delete-vehicle-btn-${vehicle.id}`}
                        onClick={() => onDeleteVehicle(vehicle.id)}
                        className="px-2 py-1 rounded text-[10px] font-semibold bg-rose-500/15 text-rose-400 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          4. FULL-EDIT / EMERGENCY RESCHEDULE MODAL (KHUSUS PAK RIO & NUGI)
         ===================================================================== */}
      {editingBooking && isFleetApprover && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-booking-modal-title"
          data-testid="edit-vehicle-booking-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto"
        >
          <form
            onSubmit={handleSaveEditedBooking}
            className={`w-[calc(100vw-2rem)] sm:w-full max-w-lg max-h-[88dvh] overflow-y-auto overflow-x-hidden rounded-2xl p-4 sm:p-6 space-y-4 ${surfaceCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/50 pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold text-amber-400 uppercase">
                  FLEET OVERRIDE · PAK RIO &amp; NUGI
                </span>
                <h3
                  id="edit-booking-modal-title"
                  className="text-base font-bold font-display text-[#00B4D8]"
                >
                  Edit / Atur Ulang Booking Mobil Operasional
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Switch Vehicle Unit + Option to mark old unit TROUBLE */}
            <div className="space-y-2">
              <label
                htmlFor="edit-booking-vehicle-select"
                className="block text-xs font-semibold text-emerald-400"
              >
                Ganti / Pilih Unit Mobil Operasional
              </label>
              <select
                id="edit-booking-vehicle-select"
                data-testid="edit-booking-vehicle-select"
                value={editBookingVehicle}
                onChange={(e) => setEditBookingVehicle(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg text-xs font-semibold border ${inputCls}`}
              >
                {selectableVehicles.map((v) => {
                  const label = formatFleetVehicleOptionLabel(v);
                  const cond =
                    v.condition_status === 'TROUBLE' ? 'TROUBLE' : 'AVAILABLE';
                  return (
                    <option key={v.id} value={label}>
                      {label} — [{cond}]
                    </option>
                  );
                })}
                {!selectableVehicles.some(
                  (v) => formatFleetVehicleOptionLabel(v) === editBookingVehicle
                ) &&
                  editBookingVehicle && (
                    <option value={editBookingVehicle}>
                      {editBookingVehicle}
                    </option>
                  )}
              </select>

              {(editingBooking.vehicle || editingBooking.vehicleName) &&
                editBookingVehicle !==
                  (editingBooking.vehicle || editingBooking.vehicleName) && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2 text-xs">
                    <label className="flex items-center gap-2 font-semibold text-rose-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={markOldVehicleTrouble}
                        onChange={(e) =>
                          setMarkOldVehicleTrouble(e.target.checked)
                        }
                      />
                      <span>
                        Tandai unit mobil lama (
                        {editingBooking.vehicle || editingBooking.vehicleName})
                        sebagai TROUBLE / Servis
                      </span>
                    </label>
                    {markOldVehicleTrouble && (
                      <input
                        type="text"
                        value={oldVehicleTroubleNote}
                        onChange={(e) => setOldVehicleTroubleNote(e.target.value)}
                        placeholder="Catatan kerusakan unit lama (cth: Aki soak / masuk bengkel)..."
                        className={`w-full px-3 py-1.5 rounded-lg text-xs border ${inputCls}`}
                      />
                    )}
                  </div>
                )}
            </div>

            {/* 2. Reschedule Start & End Date/Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
              <div className="min-w-0 overflow-hidden">
                <label className="block text-xs font-medium mb-1">
                  Undur / Majukan Waktu Mulai
                </label>
                <input
                  data-testid="edit-booking-start-time-input"
                  type="datetime-local"
                  required
                  value={editBookingStartTime}
                  onChange={(e) => setEditBookingStartTime(e.target.value)}
                  className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2 rounded-lg text-xs font-mono border ${inputCls}`}
                />
              </div>

              <div className="min-w-0 overflow-hidden">
                <label className="block text-xs font-medium mb-1">
                  Undur / Majukan Waktu Selesai
                </label>
                <input
                  data-testid="edit-booking-end-time-input"
                  type="datetime-local"
                  required
                  value={editBookingEndTime}
                  onChange={(e) => setEditBookingEndTime(e.target.value)}
                  className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2 rounded-lg text-xs font-mono border ${inputCls}`}
                />
              </div>
            </div>

            {/* 3. Purpose, Destination & Google Maps Link */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Keperluan Pemakaian
                </label>
                <input
                  data-testid="edit-booking-purpose-input"
                  type="text"
                  required
                  value={editBookingPurpose}
                  onChange={(e) => setEditBookingPurpose(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Lokasi / Tujuan (`destination_name`)
                </label>
                <input
                  type="text"
                  value={editDestinationName}
                  onChange={(e) => setEditDestinationName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Link Google Maps (`destination_maps_url`)
                </label>
                <input
                  type="url"
                  value={editDestinationMapsUrl}
                  onChange={(e) => setEditDestinationMapsUrl(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Status Approval Booking
                </label>
                <select
                  value={editApprovalStatus}
                  onChange={(e) =>
                    setEditApprovalStatus(
                      e.target.value as VehicleBookingApprovalStatus
                    )
                  }
                  className={`w-full px-3 py-2 rounded-lg text-xs font-bold border ${inputCls}`}
                >
                  <option value="APPROVED">APPROVED (Setujui &amp; Tampil di Kalender)</option>
                  <option value="PENDING">PENDING (Menunggu)</option>
                  <option value="REJECTED">REJECTED (Tolak)</option>
                </select>
              </div>
            </div>

            {/* 4. Admin Override Note */}
            <div>
              <label className="block text-xs font-semibold text-amber-400 mb-1">
                Catatan Penyesuaian Admin (`admin_override_note` · oleh {currentUser.name})
              </label>
              <textarea
                rows={2}
                data-testid="edit-booking-override-note-input"
                value={editAdminOverrideNote}
                onChange={(e) => setEditAdminOverrideNote(e.target.value)}
                placeholder="Contoh: Unit lama masuk bengkel, dialihkan ke Granmax & jam dimundurkan 1 jam..."
                className={`w-full px-3 py-2 rounded-lg text-xs border ${inputCls}`}
              />
            </div>

            {editModalError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{editModalError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-700/40">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                data-testid="save-edited-booking-btn"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {isSavingEdit
                    ? 'Menyimpan...'
                    : 'Simpan Perubahan & Override'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </motion.div>
  );
};
