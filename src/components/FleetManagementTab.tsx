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
  Camera,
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
  formatIndonesianDateWithDay,
} from '../utils/futariLogic';
import { uploadVehiclePhotoAttachment } from '../utils/portalStorage';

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

function doesBookingMatchVehicle(
  booking: CalendarEventItem,
  vehicle: FleetVehicleItem
): boolean {
  const label = (booking.vehicle || booking.vehicleName || '')
    .trim()
    .toLowerCase();
  if (!label) return false;
  if (label === formatFleetVehicleOptionLabel(vehicle).toLowerCase()) {
    return true;
  }
  const plate = (vehicle.licensePlate || '').trim().toLowerCase();
  if (plate && plate !== '-' && label.includes(plate)) {
    return true;
  }
  const model = (vehicle.model || '').trim().toLowerCase();
  if (model && label.includes(model)) {
    return true;
  }
  return false;
}

function formatBookingDateTimeWithDay(
  isoOrDate: string | undefined,
  fallbackTimeSlot?: string
): string {
  if (!isoOrDate) return '-';
  const datePart = isoOrDate.slice(0, 10);
  const dayLabel = formatIndonesianDateWithDay(datePart, 'short');
  const parsed = new Date(isoOrDate);
  if (!Number.isNaN(parsed.getTime()) && isoOrDate.includes('T')) {
    const timeStr = parsed.toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `${dayLabel}, ${timeStr} WIB`;
  }
  return fallbackTimeSlot ? `${dayLabel} (${fallbackTimeSlot})` : dayLabel;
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
  const isFleetApprover = useMemo(
    () => isVehicleApprover(currentUser),
    [currentUser]
  );

  const selectableVehicles = useMemo<FleetVehicleItem[]>(
    () => fleetVehicles,
    [fleetVehicles]
  );

  // Modals & Accordion State
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState<boolean>(false);
  const [isBookingListExpanded, setIsBookingListExpanded] =
    useState<boolean>(false);

  // Vehicle CRUD + Photo + Condition Modal State (Pak Rio & Nugi ONLY)
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [modelInput, setModelInput] = useState<string>('');
  const [licensePlateInput, setLicensePlateInput] = useState<string>('');
  const [statusInput, setStatusInput] =
    useState<FleetVehicleStatus>('Tersedia');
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

  // Booking Form Modal State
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
  const [bookingFormError, setBookingFormError] = useState<string>('');
  const [bookingSuccessMsg, setBookingSuccessMsg] = useState<string>('');
  const [isSubmittingBooking, setIsSubmittingBooking] =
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

  const findVehicleForBooking = (booking: CalendarEventItem) =>
    selectableVehicles.find((v) => doesBookingMatchVehicle(booking, v)) || null;

  // Dynamic Real-Time Availability per Vehicle
  const vehicleAvailabilityMap = useMemo(() => {
    const nowMs = Date.now();
    const map = new Map<
      string,
      {
        activeNowBooking: CalendarEventItem | null;
        upcomingBookings: CalendarEventItem[];
      }
    >();

    for (const v of selectableVehicles) {
      const unitBookings = carBookings
        .filter(
          (b) =>
            b.eventType === 'Booking Mobil Operasional' &&
            b.approval_status !== 'REJECTED' &&
            doesBookingMatchVehicle(b, v)
        )
        .sort((a, b) => {
          const tA = new Date(a.start_time || a.startDate).getTime() || 0;
          const tB = new Date(b.start_time || b.startDate).getTime() || 0;
          return tA - tB;
        });

      const activeNowBooking =
        v.condition_status === 'TROUBLE'
          ? null
          : unitBookings.find((b) => {
              if (b.approval_status !== 'APPROVED') return false;
              const s = new Date(
                b.start_time || `${b.startDate}T09:00:00`
              ).getTime();
              const e = new Date(
                b.end_time || `${b.endDate || b.startDate}T17:00:00`
              ).getTime();
              return (
                !Number.isNaN(s) && !Number.isNaN(e) && nowMs >= s && nowMs <= e
              );
            }) || null;

      const upcomingBookings = unitBookings.filter((b) => {
        const e = new Date(
          b.end_time || `${b.endDate || b.startDate}T17:00:00`
        ).getTime();
        return !Number.isNaN(e) && e >= nowMs;
      });

      map.set(v.id, { activeNowBooking, upcomingBookings });
    }
    return map;
  }, [selectableVehicles, carBookings]);

  // 3 KPI Summary Metrics
  const fleetKpis = useMemo(() => {
    const nowMs = Date.now();
    let inUseNowCount = 0;
    let availableTodayCount = 0;

    for (const v of selectableVehicles) {
      if (v.condition_status === 'TROUBLE') continue;
      const avail = vehicleAvailabilityMap.get(v.id);
      if (avail?.activeNowBooking) {
        inUseNowCount += 1;
      } else {
        availableTodayCount += 1;
      }
    }

    const activeScheduleCount = carBookings.filter((b) => {
      if (b.eventType !== 'Booking Mobil Operasional') return false;
      if (b.approval_status !== 'APPROVED') return false;
      const e = new Date(
        b.end_time || `${b.endDate || b.startDate}T17:00:00`
      ).getTime();
      return !Number.isNaN(e) && e >= nowMs;
    }).length;

    return {
      totalUnits: selectableVehicles.length,
      availableTodayCount,
      inUseNowCount,
      activeScheduleCount,
    };
  }, [selectableVehicles, vehicleAvailabilityMap, carBookings]);

  // Live Anti-Overlap Detection in New Booking Modal
  const liveBookingConflict = useMemo(() => {
    if (!selectedVehicleLabel || !bookingStartTime || !bookingEndTime) {
      return null;
    }
    const startParsed = new Date(bookingStartTime);
    const endParsed = new Date(bookingEndTime);
    if (
      Number.isNaN(startParsed.getTime()) ||
      Number.isNaN(endParsed.getTime()) ||
      endParsed <= startParsed
    ) {
      return null;
    }
    return findVehicleBookingConflict({
      bookings: carBookings,
      vehicleLabel: selectedVehicleLabel,
      vehiclePlate: selectedVehicleObj?.licensePlate,
      vehicleModel: selectedVehicleObj?.model,
      startIso: startParsed.toISOString(),
      endIso: endParsed.toISOString(),
    });
  }, [
    carBookings,
    selectedVehicleLabel,
    selectedVehicleObj,
    bookingStartTime,
    bookingEndTime,
  ]);

  // Live Anti-Overlap Detection in Edit Booking Modal
  const liveEditConflict = useMemo(() => {
    if (
      !editingBooking ||
      editApprovalStatus === 'REJECTED' ||
      !editBookingVehicle ||
      !editBookingStartTime ||
      !editBookingEndTime
    ) {
      return null;
    }
    const startParsed = new Date(editBookingStartTime);
    const endParsed = new Date(editBookingEndTime);
    if (
      Number.isNaN(startParsed.getTime()) ||
      Number.isNaN(endParsed.getTime()) ||
      endParsed <= startParsed
    ) {
      return null;
    }
    const targetVeh = selectableVehicles.find(
      (v) => formatFleetVehicleOptionLabel(v) === editBookingVehicle
    );
    return findVehicleBookingConflict({
      bookings: carBookings,
      vehicleLabel: editBookingVehicle,
      vehiclePlate: targetVeh?.licensePlate,
      vehicleModel: targetVeh?.model,
      startIso: startParsed.toISOString(),
      endIso: endParsed.toISOString(),
      excludeBookingId: editingBooking.id,
    });
  }, [
    editingBooking,
    editApprovalStatus,
    editBookingVehicle,
    editBookingStartTime,
    editBookingEndTime,
    carBookings,
    selectableVehicles,
  ]);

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

  const handleOpenCreateBookingModal = (vehicle?: FleetVehicleItem) => {
    setBookingFormError('');
    if (vehicle) {
      setSelectedVehicleLabel(formatFleetVehicleOptionLabel(vehicle));
    }
    setIsBookingModalOpen(true);
  };

  const handleOpenAddVehicleModal = () => {
    if (!isFleetApprover) return;
    setEditingVehicleId(null);
    setModelInput('');
    setLicensePlateInput('');
    setStatusInput('Tersedia');
    setConditionInput('AVAILABLE');
    setTroubleNoteInput('');
    setBranchInput('JKT');
    setNotesInput('');
    setVehiclePhotoFile(null);
    setVehiclePhotoPreview('');
    setVehicleFormError('');
    if (vehiclePhotoInputRef.current) vehiclePhotoInputRef.current.value = '';
    setIsVehicleModalOpen(true);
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
    if (vehiclePhotoInputRef.current) vehiclePhotoInputRef.current.value = '';
    setIsVehicleModalOpen(true);
  };

  const handleQuickApproveOrReject = async (
    booking: CalendarEventItem,
    decision: 'APPROVED' | 'REJECTED'
  ) => {
    if (!isFleetApprover || !onUpdateBooking) return;
    setBookingFormError('');
    if (decision === 'APPROVED') {
      const startIso =
        booking.start_time || `${booking.startDate}T09:00:00.000Z`;
      const endIso =
        booking.end_time ||
        `${booking.endDate || booking.startDate}T17:00:00.000Z`;
      const matchedVeh = findVehicleForBooking(booking);
      const conflict = findVehicleBookingConflict({
        bookings: carBookings,
        vehicleLabel: booking.vehicle || booking.vehicleName || '',
        vehiclePlate: matchedVeh?.licensePlate,
        vehicleModel: matchedVeh?.model,
        startIso,
        endIso,
        excludeBookingId: booking.id,
      });
      if (conflict && conflict.approval_status === 'APPROVED') {
        setBookingFormError(
          `Bentrok jadwal! Unit "${
            booking.vehicle || booking.vehicleName
          }" sudah di-Approve untuk ${conflict.picName} pada ${formatBookingDateTimeWithDay(
            conflict.start_time || conflict.startDate
          )} – ${formatBookingDateTimeWithDay(
            conflict.end_time || conflict.endDate
          )}.`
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

    if (editApprovalStatus !== 'REJECTED') {
      const conflict = findVehicleBookingConflict({
        bookings: carBookings,
        vehicleLabel: cleanVehicle,
        vehiclePlate: targetVehObj?.licensePlate,
        vehicleModel: targetVehObj?.model,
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
    if (
      !window.confirm(
        `Batalkan dan hapus jadwal booking "${label}" secara permanen?`
      )
    ) {
      return;
    }
    if (onDeleteBooking) {
      await onDeleteBooking(bookingId);
    }
    setBookingSuccessMsg(
      `Booking "${label}" telah dibatalkan dan dihapus dari jadwal.`
    );
  };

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
        uploadedImageUrl = await uploadVehiclePhotoAttachment(
          vehiclePhotoFile,
          editingVehicleId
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
              ? troubleNoteInput.trim() ||
                'Unit sedang mengalami kendala teknis'
              : null,
          ...(uploadedImageUrl !== undefined
            ? { image_url: uploadedImageUrl }
            : {}),
        });
        setBookingSuccessMsg(
          `Unit "${cleanModel} (${cleanPlate})"${
            uploadedImageUrl ? ' dan foto terbarunya' : ''
          } berhasil diperbarui di Supabase.`
        );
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
              ? troubleNoteInput.trim() ||
                'Unit sedang mengalami kendala teknis'
              : null,
        });
        setBookingSuccessMsg(
          `Unit armada baru "${cleanModel} (${cleanPlate})" berhasil ditambahkan ke database.`
        );
      }

      setEditingVehicleId(null);
      setModelInput('');
      setLicensePlateInput('');
      setStatusInput('Tersedia');
      setConditionInput('AVAILABLE');
      setTroubleNoteInput('');
      setNotesInput('');
      setVehiclePhotoFile(null);
      setVehiclePhotoPreview('');
      if (vehiclePhotoInputRef.current) vehiclePhotoInputRef.current.value = '';
      setIsVehicleModalOpen(false);
    } catch (err: any) {
      setVehicleFormError(
        err?.message || 'Gagal menyimpan data & foto kendaraan ke Supabase.'
      );
    } finally {
      setIsSavingVehicle(false);
    }
  };

  const handleBookVehicleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingFormError('');
    setBookingSuccessMsg('');

    const cleanVehicle = selectedVehicleLabel.trim();
    const cleanPurpose = bookingPurpose.trim();
    const cleanDestination = destinationName.trim();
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

    const conflict = findVehicleBookingConflict({
      bookings: carBookings,
      vehicleLabel: cleanVehicle,
      vehiclePlate: selectedVehicleObj?.licensePlate,
      vehicleModel: selectedVehicleObj?.model,
      startIso,
      endIso,
    });
    if (conflict) {
      setBookingFormError(
        `Jadwal bentrok pada unit "${cleanVehicle}"! Sudah dipesan oleh ${
          conflict.picName
        } (${conflict.approval_status || 'PENDING'}) pada ${formatBookingDateTimeWithDay(
          conflict.start_time || conflict.startDate
        )} – ${formatBookingDateTimeWithDay(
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
      approval_status: 'PENDING',
      eventType: 'Booking Mobil Operasional',
      location: cleanDestination,
      startDate: startDateStr,
      endDate: endDateStr,
      timeSlot: timeSlotStr,
      picName: `${currentUser.name} (${userEmail})`,
      branch: currentUser.branch,
      notes: 'Menunggu approval Fleet Approver (Pak Rio / Nugi)',
    };

    setIsSubmittingBooking(true);
    try {
      await onBookVehicle(newBooking);
      setBookingPurpose('');
      setDestinationName('');
      setIsBookingModalOpen(false);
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

  const surfaceCard = isDark
    ? 'bg-slate-900/65 backdrop-blur-md border border-slate-700/50 shadow-2xl text-slate-100'
    : 'bg-white/85 backdrop-blur-md border border-slate-200/80 shadow-lg text-slate-900';
  const mutedText = isDark ? 'text-slate-300' : 'text-slate-600';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-white'
    : 'bg-white border-slate-300 text-slate-900';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4 md:space-y-5"
      data-testid="fleet-management-tab"
    >
      {/* =====================================================================
          HEADER & PRIMARY ACTIONS
         ===================================================================== */}
      <div className={`p-4 md:p-6 rounded-3xl border min-w-0 ${surfaceCard}`}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30">
                FUTARI FLEET CATALOG
              </span>
              {isFleetApprover && (
                <span
                  data-testid="fleet-approver-badge"
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 inline-flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>FLEET APPROVER ({currentUser.name})</span>
                </span>
              )}
              {pendingBookingsCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500 text-slate-950">
                  {pendingBookingsCount} Pending
                </span>
              )}
            </div>
            <h1 className="text-lg md:text-2xl font-bold font-display mt-1.5 break-words">
              Booking Kendaraan Operasional
            </h1>
            <p className={`text-xs md:text-sm mt-0.5 break-words ${mutedText}`}>
              Cek ketersediaan unit real-time, pilih mobil yang siap pakai, dan ajukan jadwal tanpa bentrok.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-testid="open-fleet-booking-modal-btn"
              onClick={() => handleOpenCreateBookingModal()}
              className="px-4 py-2.5 rounded-2xl text-xs font-bold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 shadow-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>+ Ajukan Booking Mobil</span>
            </button>
            {isFleetApprover && (
              <button
                type="button"
                data-testid="open-add-vehicle-modal-btn"
                onClick={handleOpenAddVehicleModal}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Car className="w-4 h-4 shrink-0" />
                <span>+ Tambah Armada</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Alerts */}
      {bookingSuccessMsg && (
        <div
          data-testid="fleet-booking-success-alert"
          className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-400 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="break-words">{bookingSuccessMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setBookingSuccessMsg('')}
            className="p-1 rounded-lg hover:bg-emerald-500/20 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {bookingFormError && !isBookingModalOpen && (
        <div
          data-testid="fleet-booking-error-alert"
          className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-400 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="break-words">{bookingFormError}</span>
          </div>
          <button
            type="button"
            onClick={() => setBookingFormError('')}
            className="p-1 rounded-lg hover:bg-rose-500/20 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* =====================================================================
          3 APPLE BENTO KPI CARDS
         ===================================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4 items-stretch">
        <div
          className={`p-4 md:p-5 rounded-3xl border flex flex-col justify-between min-w-0 liquid-card-hover ${surfaceCard}`}
        >
          <p className={`text-xs font-semibold tracking-tight truncate ${mutedText}`}>
            Total Armada
          </p>
          <p className="text-xl sm:text-2xl md:text-3xl font-bold font-mono tabular-nums mt-2 text-[#00B4D8]">
            {fleetKpis.totalUnits}{' '}
            <span className="text-sm font-sans font-semibold opacity-80">Unit</span>
          </p>
        </div>

        <div
          className={`p-4 md:p-5 rounded-3xl border flex flex-col justify-between min-w-0 liquid-card-hover ${surfaceCard}`}
        >
          <p className={`text-xs font-semibold tracking-tight truncate ${mutedText}`}>
            Siap Pakai Hari Ini
          </p>
          <p className="text-xl sm:text-2xl md:text-3xl font-bold font-mono tabular-nums mt-2 text-emerald-500">
            {fleetKpis.availableTodayCount}{' '}
            <span className="text-sm font-sans font-semibold opacity-80">Unit</span>
          </p>
        </div>

        <div
          className={`col-span-2 sm:col-span-1 p-4 md:p-5 rounded-3xl border flex flex-col justify-between min-w-0 liquid-card-hover ${surfaceCard}`}
        >
          <p className={`text-xs font-semibold tracking-tight truncate ${mutedText}`}>
            Sedang Digunakan / Jadwal Aktif
          </p>
          <p className="text-xl sm:text-2xl md:text-3xl font-bold font-mono tabular-nums mt-2 text-amber-500">
            {fleetKpis.inUseNowCount}{' '}
            <span className="text-sm font-sans font-semibold opacity-80">
              Unit · {fleetKpis.activeScheduleCount} Jadwal
            </span>
          </p>
        </div>
      </div>

      {/* =====================================================================
          COLLAPSIBLE LIQUID ACCORDION: DAFTAR JADWAL & APPROVAL BOOKING MOBIL
         ===================================================================== */}
      <section className={`rounded-3xl border min-w-0 overflow-hidden ${surfaceCard}`}>
        <button
          type="button"
          data-testid="fleet-bookings-accordion-toggle"
          aria-expanded={isBookingListExpanded}
          onClick={() => setIsBookingListExpanded((prev) => !prev)}
          className={`w-full p-4 md:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-left transition-colors cursor-pointer ${
            isDark ? 'hover:bg-slate-800/35' : 'hover:bg-slate-50/90'
          }`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
              <h2 className="text-sm md:text-base font-bold font-display">
                Daftar Jadwal &amp; Approval Booking Mobil ({carBookings.length})
              </h2>
              {pendingBookingsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500 text-slate-950">
                  {pendingBookingsCount} Pending
                </span>
              )}
            </div>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              Booking yang disetujui otomatis tampil di halaman Calendar kantor.
            </p>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <span className={`text-xs font-semibold ${mutedText}`}>
              {isBookingListExpanded ? 'Tutup Daftar' : 'Lihat Daftar'}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isBookingListExpanded ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        <div
          className="liquid-accordion-grid"
          data-open={isBookingListExpanded ? 'true' : 'false'}
        >
          <div className="liquid-accordion-inner">
            <div
              className={`p-4 md:p-6 pt-3 border-t space-y-4 ${
                isDark ? 'border-slate-800/80' : 'border-slate-200/80'
              }`}
            >
              {/* Status Filter Pills */}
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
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

              {sortedBookings.length === 0 ? (
                <div
                  data-testid="empty-car-bookings-state"
                  className={`p-8 rounded-2xl border border-dashed text-center text-xs space-y-2 ${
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
                      destDisplay !== '-'
                        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            destDisplay
                          )}`
                        : '';
                    const matchedVeh = findVehicleForBooking(booking);
                    const approvalSt: VehicleBookingApprovalStatus =
                      booking.approval_status || 'PENDING';
                    const startTimeFormatted = formatBookingDateTimeWithDay(
                      booking.start_time || booking.startDate,
                      booking.timeSlot
                    );
                    const endTimeFormatted = formatBookingDateTimeWithDay(
                      booking.end_time || booking.endDate || booking.startDate
                    );
                    const waShareUrl = buildVehicleBookingWhatsAppUrl(booking);

                    return (
                      <div
                        key={booking.id}
                        data-testid={`fleet-booking-item-${booking.id}`}
                        className={`p-3.5 md:p-4 rounded-2xl border text-xs space-y-3 ${
                          isDark
                            ? 'bg-slate-950/75 border-slate-800 hover:border-[#00B4D8]/50'
                            : 'bg-white border-slate-200'
                        } transition-colors`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3.5">
                          <div className="flex flex-col sm:flex-row sm:items-start gap-3 min-w-0 flex-1">
                            {/* Vehicle Photo Thumbnail */}
                            <div className="w-full sm:w-28 h-28 sm:h-20 rounded-xl overflow-hidden border border-slate-700/60 bg-slate-900 flex items-center justify-center shrink-0">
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
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-2.5 py-0.5 rounded-full font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30">
                                  {vehicleDisplay}
                                </span>
                                <span
                                  data-testid={`booking-approval-badge-${booking.id}`}
                                  className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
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
                                  <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold">
                                    UNIT TROUBLE
                                  </span>
                                )}
                              </div>

                              <p className="text-sm font-bold break-words">
                                {purposeDisplay}
                              </p>

                              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-x-3 text-[11px]">
                                <span className="inline-flex items-center gap-1 font-mono text-[#00B4D8]">
                                  <Clock className="w-3 h-3 shrink-0" />
                                  <span>
                                    {startTimeFormatted} → {endTimeFormatted}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-1 flex-wrap">
                                  <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                                  <span>
                                    Tujuan: <strong>{destDisplay}</strong>
                                  </span>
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
                                className={`flex flex-wrap items-center gap-2 text-[11px] ${mutedText}`}
                              >
                                <span className="inline-flex items-center gap-1 font-mono">
                                  <Mail className="w-3 h-3 text-[#00B4D8] shrink-0" />
                                  <span>
                                    Peminjam:{' '}
                                    <strong>
                                      {booking.picName || emailDisplay}
                                    </strong>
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

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800/60">
                            <a
                              href={waShareUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid={`wa-share-booking-btn-${booking.id}`}
                              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 inline-flex items-center gap-1.5"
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
                                      handleQuickApproveOrReject(
                                        booking,
                                        'APPROVED'
                                      )
                                    }
                                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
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
                                      handleQuickApproveOrReject(
                                        booking,
                                        'REJECTED'
                                      )
                                    }
                                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>Reject</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  data-testid={`edit-car-booking-btn-${booking.id}`}
                                  onClick={() =>
                                    handleOpenEditBookingModal(booking)
                                  }
                                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#00B4D8]/15 text-[#00B4D8] border border-[#00B4D8]/30 hover:bg-[#00B4D8]/25 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Edit Jadwal</span>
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
                                  className="p-1.5 rounded-xl text-rose-400 hover:bg-rose-500/15 border border-rose-500/30 cursor-pointer"
                                  title="Hapus permanen dari database"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {booking.admin_override_note && (
                          <div
                            data-testid={`admin-override-banner-${booking.id}`}
                            className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-300"
                          >
                            <span className="font-bold">
                              Penyesuaian Jadwal / Unit oleh{' '}
                              {booking.last_modified_by || 'Fleet Approver'}:
                            </span>{' '}
                            <span>{booking.admin_override_note}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          VISUAL-FIRST FLEET CATALOG GRID (2-COL BENTO ON MOBILE, 3-COL DESKTOP)
         ===================================================================== */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm md:text-base font-bold font-display flex items-center gap-2">
            <Car className="w-4 h-4 text-[#00B4D8]" />
            <span>Katalog Armada Operasional ({selectableVehicles.length} Unit)</span>
          </h2>
        </div>

        <div
          data-testid="fleet-vehicles-list"
          className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-3 md:gap-5"
        >
          {selectableVehicles.map((vehicle) => {
            const isTrouble = vehicle.condition_status === 'TROUBLE';
            const avail = vehicleAvailabilityMap.get(vehicle.id);
            const activeNow = avail?.activeNowBooking || null;
            const upcoming = avail?.upcomingBookings || [];

            const statusBadge = isTrouble
              ? {
                  shortLabel: 'TROUBLE',
                  label: 'TROUBLE / SERVIS',
                  cls: 'bg-rose-600/95 text-white border-rose-400/50',
                }
              : activeNow
              ? {
                  shortLabel: 'DIPAKAI',
                  label: 'SEDANG DIGUNAKAN',
                  cls: 'bg-amber-500/95 text-slate-950 border-amber-300/60',
                }
              : {
                  shortLabel: 'SIAP',
                  label: 'SIAP PAKAI',
                  cls: 'bg-emerald-600/95 text-white border-emerald-400/50',
                };

            return (
              <div
                key={vehicle.id}
                data-testid={`fleet-vehicle-card-${vehicle.id}`}
                className={`rounded-2xl sm:rounded-3xl border overflow-hidden flex flex-col justify-between transition-all liquid-card-hover min-w-0 ${
                  isTrouble
                    ? isDark
                      ? 'border-rose-500/40 bg-rose-950/20'
                      : 'border-rose-300 bg-rose-50/70'
                    : surfaceCard
                }`}
              >
                <div>
                  {/* Top Photo Area (Compact on Mobile) */}
                  <div
                    className={`h-24 sm:h-32 md:h-40 w-full relative overflow-hidden flex items-center justify-center ${
                      isDark
                        ? 'bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950'
                        : 'bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300'
                    }`}
                  >
                    {vehicle.image_url ? (
                      <img
                        src={vehicle.image_url}
                        alt={vehicle.model}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1 opacity-60">
                        <Car
                          className={`w-8 h-8 sm:w-11 sm:h-11 ${
                            isDark ? 'text-[#00B4D8]' : 'text-slate-600'
                          }`}
                        />
                        <span className="text-[9px] sm:text-[11px] font-mono font-bold tracking-wider uppercase truncate max-w-[90%]">
                          {vehicle.model}
                        </span>
                      </div>
                    )}

                    <span
                      className={`absolute top-2 right-2 sm:top-3 sm:right-3 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-mono font-bold border shadow-md backdrop-blur-sm ${statusBadge.cls}`}
                    >
                      <span className="sm:hidden">{statusBadge.shortLabel}</span>
                      <span className="hidden sm:inline">{statusBadge.label}</span>
                    </span>

                    <span className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-lg sm:rounded-xl text-[9px] sm:text-[11px] font-mono font-bold bg-slate-950/80 text-[#00B4D8] border border-white/15 backdrop-blur-md">
                      {vehicle.licensePlate}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-2.5 sm:p-4 space-y-1.5 sm:space-y-2.5">
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-base md:text-lg font-bold font-display leading-tight truncate">
                        {vehicle.model}
                      </h3>
                      <p className={`text-[10px] sm:text-[11px] mt-0.5 truncate ${mutedText}`}>
                        {isTrouble
                          ? 'Perbaikan / Kendala'
                          : activeNow
                          ? `Dipakai: ${activeNow.picName.split('(')[0].trim()}`
                          : 'Siap digunakan'}
                      </p>
                    </div>

                    {/* Dynamic Real-time Usage Info (Desktop / Tablet expanded) */}
                    {isTrouble && vehicle.trouble_note && (
                      <div className="hidden sm:flex p-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-[11px] text-rose-400 items-start gap-1.5">
                        <Wrench className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span className="line-clamp-2 break-words">
                          {vehicle.trouble_note}
                        </span>
                      </div>
                    )}

                    {!isTrouble && activeNow && (
                      <div className="hidden sm:block p-2 rounded-xl bg-amber-500/12 border border-amber-500/30 text-[11px] space-y-0.5">
                        <p className="font-bold text-amber-400 truncate">
                          {activeNow.picName}
                        </p>
                        <p className="line-clamp-1 opacity-90">
                          {activeNow.purpose || activeNow.title}
                        </p>
                        <p className="font-mono text-[10px] opacity-80">
                          s/d{' '}
                          {formatBookingDateTimeWithDay(
                            activeNow.end_time || activeNow.endDate
                          )}
                        </p>
                      </div>
                    )}

                    {/* Upcoming Bookings Preview */}
                    {upcoming.length > 0 && (
                      <div
                        className={`p-1.5 sm:p-2 rounded-xl border text-[10px] sm:text-[11px] space-y-1 ${
                          isDark
                            ? 'bg-slate-950/60 border-slate-800'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <p className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-[#00B4D8]">
                          {upcoming.length} Jadwal Aktif
                        </p>
                        <div className="hidden sm:block space-y-1">
                          {upcoming.slice(0, 2).map((b) => (
                            <div
                              key={b.id}
                              className="flex items-center justify-between gap-2 text-[11px]"
                            >
                              <span className="truncate font-medium">
                                {formatBookingDateTimeWithDay(
                                  b.start_time || b.startDate
                                )}{' '}
                                · {b.picName.split('(')[0].trim()}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0 ${
                                  b.approval_status === 'APPROVED'
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : 'bg-amber-500/20 text-amber-400'
                                }`}
                              >
                                {b.approval_status || 'PENDING'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div
                  className={`px-2.5 py-2 sm:px-4 sm:py-3 border-t space-y-1.5 sm:space-y-2 ${
                    isDark ? 'border-slate-800/80' : 'border-slate-200/80'
                  }`}
                >
                  <button
                    type="button"
                    disabled={isTrouble}
                    data-testid={`book-unit-btn-${vehicle.id}`}
                    onClick={() => handleOpenCreateBookingModal(vehicle)}
                    className="w-full py-1.5 sm:py-2.5 px-2 sm:px-3 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-bold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-45 shadow-sm flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span>{isTrouble ? 'Trouble' : 'Book Unit'}</span>
                  </button>

                  {isFleetApprover && (
                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      <button
                        type="button"
                        data-testid={`edit-vehicle-btn-${vehicle.id}`}
                        onClick={() => handleStartEditVehicle(vehicle)}
                        title="Edit / Ganti Foto"
                        className="flex-1 px-1.5 py-1 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-[11px] font-semibold bg-[#00B4D8]/15 text-[#00B4D8] hover:bg-[#00B4D8]/25 inline-flex items-center justify-center gap-1 cursor-pointer min-w-0"
                      >
                        <Camera className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          <span className="sm:hidden">Foto</span>
                          <span className="hidden sm:inline">Edit / Foto</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateVehicle(vehicle.id, {
                            condition_status: isTrouble
                              ? 'AVAILABLE'
                              : 'TROUBLE',
                            status: isTrouble ? 'Tersedia' : 'Servis',
                            trouble_note: isTrouble
                              ? null
                              : 'Ditandai TROUBLE oleh Fleet Approver',
                          })
                        }
                        title={isTrouble ? 'Set Available' : 'Set Trouble'}
                        className={`px-1.5 py-1 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-[11px] font-semibold cursor-pointer shrink-0 ${
                          isTrouble
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-amber-500/20 text-amber-400'
                        }`}
                      >
                        <span className="sm:hidden">
                          {isTrouble ? 'Avail' : 'Trbl'}
                        </span>
                        <span className="hidden sm:inline">
                          {isTrouble ? 'Set Available' : 'Set Trouble'}
                        </span>
                      </button>
                      <button
                        type="button"
                        data-testid={`delete-vehicle-btn-${vehicle.id}`}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Hapus unit armada "${vehicle.model} (${vehicle.licensePlate})"?`
                            )
                          ) {
                            void onDeleteVehicle(vehicle.id);
                          }
                        }}
                        className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer shrink-0"
                        title="Hapus Unit Armada"
                      >
                        <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          MODAL 1: AJUKAN BOOKING MOBIL OPERASIONAL
         ===================================================================== */}
      {isBookingModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-booking-modal-title"
          data-testid="fleet-booking-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
        >
          <form
            onSubmit={handleBookVehicleSubmit}
            data-testid="fleet-booking-form"
            className={`w-[calc(100vw-2rem)] sm:w-full max-w-2xl max-h-[90dvh] overflow-y-auto overflow-x-hidden rounded-3xl p-4 sm:p-6 space-y-4 ${surfaceCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/40 pb-3">
              <div className="flex items-center gap-2 text-[#00B4D8]">
                <Car className="w-5 h-5" />
                <div>
                  <h2
                    id="create-booking-modal-title"
                    className="text-base font-bold font-display"
                  >
                    Ajukan Booking Mobil Operasional
                  </h2>
                  <p className="text-[11px] font-mono text-amber-400">
                    Status awal: PENDING Approval Pak Rio / Nugi
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBookingModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedVehicleObj && (
              <div
                data-testid="selected-vehicle-preview-banner"
                className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center gap-3 ${
                  selectedVehicleObj.condition_status === 'TROUBLE'
                    ? 'bg-rose-500/10 border-rose-500/40'
                    : isDark
                    ? 'bg-slate-950/75 border-slate-800'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="w-full sm:w-28 h-24 sm:h-18 rounded-xl overflow-hidden border border-slate-700/60 bg-slate-900 flex items-center justify-center shrink-0">
                  {selectedVehicleObj.image_url ? (
                    <img
                      src={selectedVehicleObj.image_url}
                      alt={selectedVehicleObj.model}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Car className="w-6 h-6 text-[#00B4D8]" />
                  )}
                </div>
                <div className="space-y-1 min-w-0 flex-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm">
                      {selectedVehicleObj.model}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg font-mono text-[11px] font-bold bg-[#00B4D8]/15 text-[#00B4D8]">
                      {selectedVehicleObj.licensePlate}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        selectedVehicleObj.condition_status === 'TROUBLE'
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-emerald-500/20 text-emerald-400'
                      }`}
                    >
                      {selectedVehicleObj.condition_status === 'TROUBLE'
                        ? 'TROUBLE / SERVIS'
                        : 'AVAILABLE'}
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

            <div className="space-y-3.5">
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
                  className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border ${inputCls}`}
                >
                  {selectableVehicles.map((v) => {
                    const label = formatFleetVehicleOptionLabel(v);
                    const cond =
                      v.condition_status === 'TROUBLE'
                        ? 'TROUBLE'
                        : 'AVAILABLE';
                    return (
                      <option key={v.id} value={label}>
                        {label} — [{cond}]
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0">
                <div className="min-w-0 overflow-hidden">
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
                    className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2 rounded-xl text-xs font-mono border ${inputCls}`}
                  />
                  {bookingStartTime && (
                    <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                      {formatIndonesianDateWithDay(
                        bookingStartTime.slice(0, 10),
                        'full'
                      )}
                    </p>
                  )}
                </div>

                <div className="min-w-0 overflow-hidden">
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
                    className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2 rounded-xl text-xs font-mono border ${inputCls}`}
                  />
                  {bookingEndTime && (
                    <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                      {formatIndonesianDateWithDay(
                        bookingEndTime.slice(0, 10),
                        'full'
                      )}
                    </p>
                  )}
                </div>
              </div>

              {/* Live Anti-Overlap Conflict Banner */}
              {liveBookingConflict && (
                <div
                  data-testid="live-booking-conflict-warning"
                  className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300 flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                  <div>
                    <p className="font-bold text-rose-300">
                      Jadwal Bentrok ({liveBookingConflict.approval_status || 'PENDING'})!
                    </p>
                    <p>
                      Unit ini sudah dipesan oleh{' '}
                      <strong>{liveBookingConflict.picName}</strong> pada{' '}
                      {formatBookingDateTimeWithDay(
                        liveBookingConflict.start_time ||
                          liveBookingConflict.startDate
                      )}{' '}
                      –{' '}
                      {formatBookingDateTimeWithDay(
                        liveBookingConflict.end_time ||
                          liveBookingConflict.endDate
                      )}
                      . Silakan ubah jam atau pilih unit lain.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                    className={`w-full px-3 py-2 rounded-xl text-xs border ${inputCls}`}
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
                    className={`w-full px-3 py-2 rounded-xl text-xs border ${inputCls}`}
                  />
                </div>
              </div>
            </div>

            {bookingFormError && (
              <div
                data-testid="fleet-booking-error-alert"
                className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{bookingFormError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-700/40">
              <button
                type="button"
                onClick={() => setIsBookingModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={
                  isSubmittingBooking ||
                  selectedVehicleObj?.condition_status === 'TROUBLE' ||
                  Boolean(liveBookingConflict)
                }
                data-testid="submit-fleet-booking-btn"
                className="py-2.5 px-5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 shadow-md inline-flex items-center gap-2 cursor-pointer"
              >
                {isSubmittingBooking ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Mengirim Pengajuan...</span>
                  </>
                ) : (
                  <>
                    <Car className="w-4 h-4" />
                    <span>Ajukan Booking Mobil</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =====================================================================
          MODAL 2: TAMBAH / EDIT UNIT ARMADA & UPLOAD FOTO (PAK RIO & NUGI)
         ===================================================================== */}
      {isVehicleModalOpen && isFleetApprover && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vehicle-crud-modal-title"
          data-testid="vehicle-crud-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
        >
          <form
            onSubmit={handleVehicleFormSubmit}
            data-testid="fleet-crud-form"
            className={`w-[calc(100vw-2rem)] sm:w-full max-w-lg max-h-[90dvh] overflow-y-auto overflow-x-hidden rounded-3xl p-4 sm:p-6 space-y-4 ${surfaceCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/40 pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase">
                  MANAJEMEN ARMADA · PAK RIO &amp; NUGI
                </span>
                <h2
                  id="vehicle-crud-modal-title"
                  className="text-base font-bold font-display"
                >
                  {editingVehicleId
                    ? 'Edit Unit Armada & Ganti Foto'
                    : 'Tambah Unit Armada Baru'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsVehicleModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nama / Model Mobil *
                  </label>
                  <input
                    id="fleet-model-input"
                    data-testid="fleet-model-input"
                    type="text"
                    required
                    value={modelInput}
                    onChange={(e) => setModelInput(e.target.value)}
                    placeholder="Contoh: APV / Innova Zenix"
                    className={`w-full px-3 py-2 rounded-xl text-xs border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Plat Nomor *
                  </label>
                  <input
                    id="fleet-plate-input"
                    data-testid="fleet-plate-input"
                    type="text"
                    required
                    value={licensePlateInput}
                    onChange={(e) => setLicensePlateInput(e.target.value)}
                    placeholder="Contoh: B 1086 XXX"
                    className={`w-full px-3 py-2 rounded-xl text-xs font-mono border ${inputCls}`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Kondisi Unit
                </label>
                <select
                  id="fleet-condition-select"
                  data-testid="fleet-condition-select"
                  value={conditionInput}
                  onChange={(e) =>
                    setConditionInput(e.target.value as VehicleConditionStatus)
                  }
                  className={`w-full px-3 py-2 rounded-xl text-xs font-bold border ${inputCls}`}
                >
                  <option value="AVAILABLE">AVAILABLE (Siap Pakai)</option>
                  <option value="TROUBLE">TROUBLE (Rusak / Servis)</option>
                </select>
              </div>

              {conditionInput === 'TROUBLE' && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Catatan Kendala / Servis
                  </label>
                  <input
                    type="text"
                    value={troubleNoteInput}
                    onChange={(e) => setTroubleNoteInput(e.target.value)}
                    placeholder="Contoh: Servis rem & ganti oli di bengkel..."
                    className={`w-full px-3 py-2 rounded-xl text-xs border ${inputCls}`}
                  />
                </div>
              )}

              {/* Photo Upload + Instant Preview */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#00B4D8]">
                  Foto Unit Mobil (Otomatis dikompres &lt;1200px JPG)
                </label>
                <div className="relative">
                  <input
                    ref={vehiclePhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setVehiclePhotoFile(f);
                      if (f) {
                        setVehiclePhotoPreview(URL.createObjectURL(f));
                      }
                    }}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => vehiclePhotoInputRef.current?.click()}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold border border-[#00B4D8]/40 bg-[#00B4D8]/15 text-[#00B4D8] hover:bg-[#00B4D8]/25 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>
                      {vehiclePhotoFile
                        ? `Foto Dipilih: ${vehiclePhotoFile.name}`
                        : vehiclePhotoPreview
                        ? 'Ganti Foto Mobil'
                        : 'Pilih / Upload Foto Mobil'}
                    </span>
                  </button>
                </div>

                {vehiclePhotoPreview && (
                  <div className="rounded-2xl overflow-hidden border border-slate-700/60 bg-slate-950 aspect-[16/10] w-full">
                    <img
                      src={vehiclePhotoPreview}
                      alt="Preview Foto Mobil"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>

            {vehicleFormError && (
              <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{vehicleFormError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-700/40">
              <button
                type="button"
                onClick={() => setIsVehicleModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSavingVehicle}
                data-testid="submit-fleet-vehicle-btn"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isSavingVehicle ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengunggah &amp; Menyimpan...</span>
                  </>
                ) : (
                  <span>
                    {editingVehicleId
                      ? 'Simpan Perubahan Unit'
                      : '+ Simpan Unit Armada'}
                  </span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =====================================================================
          MODAL 3: FULL-EDIT / EMERGENCY RESCHEDULE MODAL (PAK RIO & NUGI)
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
            className={`w-[calc(100vw-2rem)] sm:w-full max-w-lg max-h-[88dvh] overflow-y-auto overflow-x-hidden rounded-3xl p-4 sm:p-6 space-y-4 ${surfaceCard}`}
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
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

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
                className={`w-full px-3 py-2 rounded-xl text-xs font-semibold border ${inputCls}`}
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
                  <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-2 text-xs">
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
                        onChange={(e) =>
                          setOldVehicleTroubleNote(e.target.value)
                        }
                        placeholder="Catatan kerusakan unit lama..."
                        className={`w-full px-3 py-1.5 rounded-xl text-xs border ${inputCls}`}
                      />
                    )}
                  </div>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
              <div className="min-w-0 overflow-hidden">
                <label className="block text-xs font-medium mb-1">
                  Waktu Mulai
                </label>
                <input
                  data-testid="edit-booking-start-time-input"
                  type="datetime-local"
                  required
                  value={editBookingStartTime}
                  onChange={(e) => setEditBookingStartTime(e.target.value)}
                  className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2 rounded-xl text-xs font-mono border ${inputCls}`}
                />
                {editBookingStartTime && (
                  <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                    {formatIndonesianDateWithDay(
                      editBookingStartTime.slice(0, 10),
                      'full'
                    )}
                  </p>
                )}
              </div>

              <div className="min-w-0 overflow-hidden">
                <label className="block text-xs font-medium mb-1">
                  Waktu Selesai
                </label>
                <input
                  data-testid="edit-booking-end-time-input"
                  type="datetime-local"
                  required
                  value={editBookingEndTime}
                  onChange={(e) => setEditBookingEndTime(e.target.value)}
                  className={`w-full max-w-full min-w-0 box-border block appearance-none px-3 py-2 rounded-xl text-xs font-mono border ${inputCls}`}
                />
                {editBookingEndTime && (
                  <p className="text-[10px] font-medium text-[#00B4D8] mt-1">
                    {formatIndonesianDateWithDay(
                      editBookingEndTime.slice(0, 10),
                      'full'
                    )}
                  </p>
                )}
              </div>
            </div>

            {liveEditConflict && (
              <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                <span>
                  Bentrok jadwal dengan{' '}
                  <strong>{liveEditConflict.picName}</strong> (
                  {formatBookingDateTimeWithDay(
                    liveEditConflict.start_time || liveEditConflict.startDate
                  )}{' '}
                  –{' '}
                  {formatBookingDateTimeWithDay(
                    liveEditConflict.end_time || liveEditConflict.endDate
                  )}
                  ).
                </span>
              </div>
            )}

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
                  className={`w-full px-3 py-2 rounded-xl text-xs border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Lokasi / Tujuan
                </label>
                <input
                  type="text"
                  value={editDestinationName}
                  onChange={(e) => setEditDestinationName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs border ${inputCls}`}
                />
              </div>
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
                className={`w-full px-3 py-2 rounded-xl text-xs font-bold border ${inputCls}`}
              >
                <option value="APPROVED">
                  APPROVED (Setujui &amp; Tampil di Kalender)
                </option>
                <option value="PENDING">PENDING (Menunggu)</option>
                <option value="REJECTED">REJECTED (Tolak)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-400 mb-1">
                Catatan Penyesuaian Admin (oleh {currentUser.name})
              </label>
              <textarea
                rows={2}
                data-testid="edit-booking-override-note-input"
                value={editAdminOverrideNote}
                onChange={(e) => setEditAdminOverrideNote(e.target.value)}
                placeholder="Contoh: Unit lama masuk bengkel, dialihkan ke unit pengganti..."
                className={`w-full px-3 py-2 rounded-xl text-xs border ${inputCls}`}
              />
            </div>

            {editModalError && (
              <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{editModalError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-700/40">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSavingEdit || Boolean(liveEditConflict)}
                data-testid="save-edited-booking-btn"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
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
