import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  MapPin,
  Clock,
  RefreshCw,
  LogOut,
  X,
  AlertTriangle,
  CheckCircle2,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { BranchType, formatBranchDisplay } from '../utils/futariLogic';

export interface CheckOutCapturePayload {
  file: File | null;
  photoDataUrl: string;
  taskDescription: string;
  latitude: number;
  longitude: number;
  locationAddress: string;
  locationWatermark: string;
  capturedAtIso: string;
}

interface PhotoCheckOutModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffName: string;
  role: string;
  divisionLabel?: string;
  branch: BranchType;
  mode: 'WFO' | 'WFE';
  checkOutTime: string;
  isOvertime: boolean;
  overtimeHours: number;
  overtimeStartLabel: string;
  isWeekend: boolean;
  isDark: boolean;
  isSubmitting: boolean;
  onConfirmClockOut: (payload: CheckOutCapturePayload) => Promise<void> | void;
}

const INDONESIAN_SHORT_MONTHS = [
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
 * Computes proportional `<canvas>` dimensions dynamically from the exact camera/image
 * resolution (`video.videoWidth` & `video.videoHeight` or `img.naturalWidth` & `img.naturalHeight`),
 * preserving 100% of the native aspect ratio for both Portrait (vertical phone) and Landscape
 * (horizontal phone / laptop webcam) without cropping or squashing.
 */
export function computeProportionalCheckOutDimensions(
  srcWidth: number,
  srcHeight: number,
  maxEdge: number = 1080
): {
  width: number;
  height: number;
  orientation: 'portrait' | 'landscape';
} {
  const validW = srcWidth > 0 ? srcWidth : 1280;
  const validH = srcHeight > 0 ? srcHeight : 720;
  const isPortrait = validH > validW;
  const longestSide = Math.max(validW, validH);
  const scaleFactor = maxEdge / longestSide;
  const outW = Math.max(1, Math.round(validW * scaleFactor));
  const outH = Math.max(1, Math.round(validH * scaleFactor));
  return {
    width: outW,
    height: outH,
    orientation: isPortrait ? 'portrait' : 'landscape',
  };
}

/**
 * Computes proportional watermark font & layout scale directly from `canvas.width`
 * so typography stays crisp and fits cleanly in both narrow Portrait and wide Landscape photos.
 */
export function computeCheckOutWatermarkTypography(canvasWidth: number): {
  padX: number;
  padY: number;
  topTagFontPx: number;
  headerFontPx: number;
  nameFontPx: number;
  timestampFontPx: number;
  addressFontPx: number;
  lineStepPx: number;
  addressStepPx: number;
} {
  const safeW = Math.max(320, canvasWidth);
  const wScale = safeW / 720;
  return {
    padX: Math.max(12, Math.round(18 * wScale)),
    padY: Math.max(10, Math.round(16 * wScale)),
    topTagFontPx: Math.max(10, Math.round(13.5 * wScale)),
    headerFontPx: Math.max(11, Math.round(14.5 * wScale)),
    nameFontPx: Math.max(12, Math.round(17 * wScale)),
    timestampFontPx: Math.max(11, Math.round(14.5 * wScale)),
    addressFontPx: Math.max(10, Math.round(13 * wScale)),
    lineStepPx: Math.max(16, Math.round(23 * wScale)),
    addressStepPx: Math.max(14, Math.round(18 * wScale)),
  };
}

/**
 * Formats a Date into exact Asia/Jakarta WIB full timestamp with seconds,
 * e.g. `02 Des 2026 • 18:15:42 WIB`.
 */
export function formatJakartaFullDateTimeWithSeconds(
  date: Date = new Date()
): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const dd = parts.find((p) => p.type === 'day')?.value || '01';
    const mmIdx = Math.max(
      0,
      Math.min(
        11,
        Number(parts.find((p) => p.type === 'month')?.value || '1') - 1
      )
    );
    const yyyy = parts.find((p) => p.type === 'year')?.value || '2026';
    const hhRaw = parts.find((p) => p.type === 'hour')?.value || '00';
    const hh = hhRaw === '24' ? '00' : hhRaw;
    const min = parts.find((p) => p.type === 'minute')?.value || '00';
    const sec = parts.find((p) => p.type === 'second')?.value || '00';
    return `${dd} ${INDONESIAN_SHORT_MONTHS[mmIdx]} ${yyyy} • ${hh}:${min}:${sec} WIB`;
  } catch {
    return `${date.toLocaleDateString('id-ID')} • ${date
      .toTimeString()
      .slice(0, 8)} WIB`;
  }
}

/**
 * Reverse-geocodes GPS `(lat, lon)` into a clean Indonesian street/area address
 * with fast timeout and automatic secondary provider fallback.
 */
async function reverseGeocodeCoordinates(
  lat: number,
  lon: number
): Promise<string> {
  // Primary: OpenStreetMap Nominatim (Indonesian locale)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`,
      {
        headers: { 'Accept-Language': 'id' },
        signal: controller.signal,
      }
    );
    window.clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data?.display_name) {
        const cleaned = String(data.display_name)
          .split(',')
          .slice(0, 4)
          .map((part) => part.trim())
          .filter(Boolean)
          .join(', ');
        if (cleaned) return cleaned;
      }
    }
  } catch {
    // Fall through to secondary reverse geocoder
  }

  // Secondary: BigDataCloud client-side reverse geocoder (CORS-friendly, no API key)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=id`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const parts = [data?.locality, data?.city, data?.principalSubdivision]
        .map((v) => String(v || '').trim())
        .filter(Boolean);
      const uniqueParts = Array.from(new Set(parts));
      if (uniqueParts.length > 0) {
        return uniqueParts.join(', ');
      }
    }
  } catch {
    // Fall through to coordinate string
  }

  return `Titik Koordinat GPS (${lat.toFixed(6)}, ${lon.toFixed(6)})`;
}

/**
 * Wraps text lines accurately against available pixel width (`canvas.width - padX * 2`)
 * so text never clips horizontally on narrow Portrait selfies or wide Landscape frames.
 */
function wrapCanvasTextByPixelWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxPixelWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  const truncateToFit = (str: string): string => {
    if (ctx.measureText(str).width <= maxPixelWidth) return str;
    let trimmed = str;
    while (trimmed.length > 8 && ctx.measureText(`${trimmed}...`).width > maxPixelWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return `${trimmed}...`;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxPixelWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length >= maxLines) {
          lines[maxLines - 1] = truncateToFit(`${lines[maxLines - 1]} ${word}`);
          return lines;
        }
      }
      current = truncateToFit(word);
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export const PhotoCheckOutModal: React.FC<PhotoCheckOutModalProps> = ({
  isOpen,
  onClose,
  staffName,
  role,
  divisionLabel,
  branch,
  mode,
  checkOutTime,
  isOvertime,
  overtimeHours,
  overtimeStartLabel,
  isWeekend,
  isDark,
  isSubmitting,
  onConfirmClockOut,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const gpsRequestIdRef = useRef<number>(0);

  const [isCameraStreaming, setIsCameraStreaming] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [capturedDataUrl, setCapturedDataUrl] = useState('');
  const [capturedAtIso, setCapturedAtIso] = useState('');
  const [capturedFullTimeLabel, setCapturedFullTimeLabel] = useState('');
  const [photoOrientation, setPhotoOrientation] = useState<
    'portrait' | 'landscape'
  >('landscape');
  const [photoDimensions, setPhotoDimensions] = useState<{
    width: number;
    height: number;
  }>({ width: 1080, height: 608 });
  const [taskDescription, setTaskDescription] = useState('');
  const [formError, setFormError] = useState('');

  // Strict Real-Time Geolocation State (Starts unlocked ONLY after real GPS fix)
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationAddress, setLocationAddress] = useState<string>('');
  const [isLocatingGps, setIsLocatingGps] = useState<boolean>(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string>('');

  const isGpsLocked =
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    !isLocatingGps;

  const syncDimensionsFromVideo = useCallback(
    (videoEl: HTMLVideoElement | null) => {
      if (!videoEl || videoEl.videoWidth <= 0 || videoEl.videoHeight <= 0) {
        return;
      }
      const dims = computeProportionalCheckOutDimensions(
        videoEl.videoWidth,
        videoEl.videoHeight
      );
      setPhotoOrientation(dims.orientation);
      setPhotoDimensions({ width: dims.width, height: dims.height });
      if (canvasRef.current) {
        canvasRef.current.width = dims.width;
        canvasRef.current.height = dims.height;
      }
    },
    []
  );

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraStreaming(false);
  }, []);

  const startFrontCamera = useCallback(async () => {
    setCameraError('');
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraError(
        'Kamera live tidak didukung di browser ini. Setelah GPS terkunci, ketuk tombol kamera untuk mengambil selfie.'
      );
      return;
    }
    try {
      stopCameraStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraStreaming(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
        syncDimensionsFromVideo(videoRef.current);
      }
    } catch {
      setIsCameraStreaming(false);
      setCameraError(
        'Izin preview kamera belum aktif. Setelah GPS terkunci, ketuk tombol kamera untuk membuka kamera depan HP.'
      );
    }
  }, [stopCameraStream, syncDimensionsFromVideo]);

  useEffect(() => {
    if (isCameraStreaming && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [isCameraStreaming]);

  const detectLiveGps = useCallback(() => {
    const reqId = ++gpsRequestIdRef.current;
    setGpsError('');
    setIsLocatingGps(true);
    setIsReverseGeocoding(false);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setIsLocatingGps(false);
      setGpsError(
        'Fitur Geolocation tidak tersedia pada perangkat/browser ini. Pastikan layanan lokasi aktif lalu coba lagi.'
      );
      return;
    }

    const handleGpsSuccess = async (pos: GeolocationPosition) => {
      if (reqId !== gpsRequestIdRef.current) return;
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lon = Number(pos.coords.longitude.toFixed(6));
      setLatitude(lat);
      setLongitude(lon);
      setGpsError('');
      setIsLocatingGps(false);
      setIsReverseGeocoding(true);
      setLocationAddress(
        `Memuat nama jalan (${lat.toFixed(6)}, ${lon.toFixed(6)})...`
      );

      const resolvedAddr = await reverseGeocodeCoordinates(lat, lon);
      if (reqId !== gpsRequestIdRef.current) return;
      setLocationAddress(resolvedAddr);
      setIsReverseGeocoding(false);
    };

    const handleFinalGpsError = (err: GeolocationPositionError) => {
      if (reqId !== gpsRequestIdRef.current) return;
      setIsLocatingGps(false);
      setIsReverseGeocoding(false);
      setLatitude(null);
      setLongitude(null);
      if (err.code === 1) {
        setGpsError(
          'Akses lokasi GPS ditolak. Mohon izinkan akses Lokasi (Location) pada browser Safari/Chrome lalu ketuk "Retry GPS".'
        );
      } else if (err.code === 2) {
        setGpsError(
          'Sinyal GPS belum terjangkau. Pastikan GPS perangkat menyala lalu ketuk "Retry GPS".'
        );
      } else {
        setGpsError(
          'Waktu pencarian GPS habis (sinyal lambat). Ketuk "Retry GPS" untuk mengunci lokasi ulang.'
        );
      }
    };

    // Attempt 1: High-accuracy GPS fix
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void handleGpsSuccess(pos);
      },
      (err) => {
        if (reqId !== gpsRequestIdRef.current) return;
        if (err.code === 1) {
          handleFinalGpsError(err);
          return;
        }
        // Attempt 2: Network/Wi-Fi assisted geolocation fallback for indoor buildings
        navigator.geolocation.getCurrentPosition(
          (posFallback) => {
            void handleGpsSuccess(posFallback);
          },
          (errFallback) => {
            handleFinalGpsError(errFallback);
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 20000 }
        );
      },
      { enableHighAccuracy: true, timeout: 8500, maximumAge: 0 }
    );
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      return;
    }
    setCapturedFile(null);
    setCapturedDataUrl('');
    setCapturedAtIso('');
    setCapturedFullTimeLabel('');
    setTaskDescription('');
    setFormError('');
    setLatitude(null);
    setLongitude(null);
    setLocationAddress('');
    setGpsError('');
    detectLiveGps();
    void startFrontCamera();
    return () => {
      stopCameraStream();
    };
  }, [isOpen, detectLiveGps, startFrontCamera, stopCameraStream]);

  const renderWatermarkedCheckOutImage = useCallback(
    async (
      source: HTMLVideoElement | HTMLImageElement,
      srcW: number,
      srcH: number,
      mirrorHorizontal: boolean
    ) => {
      if (latitude === null || longitude === null) {
        setFormError(
          'Koordinat GPS belum terkunci. Tunggu status GPS Terkunci terlebih dahulu.'
        );
        return;
      }

      // Ensure reverse geocoded address is resolved before stamping watermark
      let finalAddress = locationAddress.trim();
      if (!finalAddress || finalAddress.startsWith('Memuat nama jalan')) {
        finalAddress = await reverseGeocodeCoordinates(latitude, longitude);
        setLocationAddress(finalAddress);
        setIsReverseGeocoding(false);
      }

      // Dynamic proportional output dimensions matching exact camera/image aspect ratio
      const dims = computeProportionalCheckOutDimensions(srcW, srcH, 1080);
      const outW = dims.width;
      const outH = dims.height;
      setPhotoOrientation(dims.orientation);
      setPhotoDimensions({ width: outW, height: outH });

      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Draw camera / selfie frame with zero cropping or distortion
      ctx.save();
      if (mirrorHorizontal) {
        ctx.translate(outW, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(source, 0, 0, outW, outH);
      ctx.restore();

      const captureNow = new Date();
      const isoStamp = captureNow.toISOString();
      const fullWibTimestamp = formatJakartaFullDateTimeWithSeconds(captureNow);
      const coordStr = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
      const staffAndDivision = `${staffName} • ${divisionLabel || role}`;
      const branchCode = formatBranchDisplay(branch);

      // Typography & spacing scaled proportionally to `canvas.width`
      const typo = computeCheckOutWatermarkTypography(outW);
      const maxTextWidth = Math.max(160, outW - typo.padX * 2);

      // 2. Top-left Mode & Branch Verification Tag
      const topBadgeText = `FUTARI CAM • ${mode} (${branchCode})`;
      ctx.font = `bold ${typo.topTagFontPx}px "IBM Plex Mono", monospace`;
      const badgePadX = Math.max(8, Math.round(typo.padX * 0.65));
      const badgeWidth = Math.min(
        maxTextWidth,
        Math.round(ctx.measureText(topBadgeText).width + badgePadX * 2)
      );
      const badgeHeight = Math.round(typo.topTagFontPx * 2.2);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
      ctx.fillRect(typo.padX, typo.padY, badgeWidth, badgeHeight);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
      ctx.lineWidth = Math.max(1, Math.round(outW / 540));
      ctx.strokeRect(typo.padX, typo.padY, badgeWidth, badgeHeight);
      ctx.fillStyle = '#fda4af';
      ctx.textAlign = 'left';
      ctx.fillText(
        topBadgeText,
        typo.padX + badgePadX,
        typo.padY + Math.round(badgeHeight * 0.68)
      );

      // 3. Bottom Watermark Scrim scaled to `canvas.width`:
      // - CLOCK-OUT VERIFIED • FUTARI PORTAL
      // - Nama Karyawan & Divisi
      // - Tanggal & Jam Lengkap (WIB)
      // - Koordinat GPS (Lat, Lng) & Alamat Lokasi Pulang
      ctx.font = `${typo.addressFontPx}px "Plus Jakarta Sans", sans-serif`;
      const fullGpsAddressLine = `GPS: ${coordStr} • ${finalAddress}`;
      const wrappedAddressLines = wrapCanvasTextByPixelWidth(
        ctx,
        fullGpsAddressLine,
        maxTextWidth,
        2
      );

      ctx.font = `bold ${typo.nameFontPx}px "Plus Jakarta Sans", sans-serif`;
      const fittedStaffLine =
        wrapCanvasTextByPixelWidth(ctx, staffAndDivision, maxTextWidth, 1)[0] ||
        staffAndDivision;

      const barTopPad = Math.max(14, Math.round(typo.lineStepPx * 0.95));
      const barBottomPad = Math.max(12, Math.round(typo.padY * 0.9));
      const barH =
        barTopPad +
        typo.lineStepPx * 3 +
        (wrappedAddressLines.length - 1) * typo.addressStepPx +
        barBottomPad;

      const grad = ctx.createLinearGradient(0, outH - barH, 0, outH);
      grad.addColorStop(0, 'rgba(2, 6, 23, 0.76)');
      grad.addColorStop(0.25, 'rgba(2, 6, 23, 0.90)');
      grad.addColorStop(1, 'rgba(2, 6, 23, 0.96)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, outH - barH, outW, barH);

      // Top accent divider line on watermark bar
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(0, outH - barH, outW, Math.max(2, Math.round(outW / 360)));

      let cursorY = outH - barH + barTopPad;

      // Line 1: Official Verification Header
      ctx.fillStyle = '#34d399';
      ctx.font = `bold ${typo.headerFontPx}px "IBM Plex Mono", monospace`;
      ctx.fillText('CLOCK-OUT VERIFIED • FUTARI PORTAL', typo.padX, cursorY);

      // Line 2: Employee Name & Division
      cursorY += typo.lineStepPx;
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${typo.nameFontPx}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(fittedStaffLine, typo.padX, cursorY);

      // Line 3: Full Date & Time with Seconds (WIB)
      cursorY += typo.lineStepPx;
      ctx.fillStyle = '#38bdf8';
      ctx.font = `bold ${typo.timestampFontPx}px "IBM Plex Mono", monospace`;
      ctx.fillText(fullWibTimestamp, typo.padX, cursorY);

      // Line 4 (+ optional Line 5): Real-time GPS Coordinates + Reverse Geocoded Address
      cursorY += typo.lineStepPx;
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `${typo.addressFontPx}px "Plus Jakarta Sans", sans-serif`;
      wrappedAddressLines.forEach((line, idx) => {
        ctx.fillText(line, typo.padX, cursorY + idx * typo.addressStepPx);
      });

      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setCapturedDataUrl(dataUrl);
      setCapturedAtIso(isoStamp);
      setCapturedFullTimeLabel(fullWibTimestamp);

      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
      );
      if (blob) {
        const file = new File(
          [blob],
          `checkout-${dims.orientation}-${Date.now()}.jpg`,
          {
            type: 'image/jpeg',
          }
        );
        setCapturedFile(file);
      }
      setFormError('');
      stopCameraStream();
    },
    [
      branch,
      divisionLabel,
      latitude,
      locationAddress,
      longitude,
      mode,
      role,
      staffName,
      stopCameraStream,
    ]
  );

  const handleShutterClick = async () => {
    if (capturedDataUrl) {
      // Retake photo
      setCapturedDataUrl('');
      setCapturedFile(null);
      setCapturedAtIso('');
      setCapturedFullTimeLabel('');
      await startFrontCamera();
      return;
    }

    if (!isGpsLocked) {
      setFormError(
        'Tombol kamera dikunci sampai sinyal lokasi GPS berhasil didapatkan.'
      );
      return;
    }

    if (
      isCameraStreaming &&
      videoRef.current &&
      videoRef.current.videoWidth > 0 &&
      videoRef.current.videoHeight > 0
    ) {
      await renderWatermarkedCheckOutImage(
        videoRef.current,
        videoRef.current.videoWidth,
        videoRef.current.videoHeight,
        true
      );
      return;
    }

    // Fallback to native mobile camera / file input (iOS Safari / Android Chrome)
    fileInputRef.current?.click();
  };

  const handleFallbackFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isGpsLocked) {
      setFormError(
        'Tunggu sinyal GPS terkunci terlebih dahulu sebelum mengambil foto.'
      );
      return;
    }
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      void renderWatermarkedCheckOutImage(
        img,
        img.naturalWidth || img.width || 720,
        img.naturalHeight || img.height || 960,
        false
      );
      URL.revokeObjectURL(objUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      setFormError('Gagal memproses file gambar. Silakan ambil ulang foto.');
    };
    img.src = objUrl;
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isGpsLocked || latitude === null || longitude === null) {
      setFormError(
        'Koordinat GPS belum terkunci. Ketuk "Retry GPS" hingga status menjadi GPS Terkunci.'
      );
      return;
    }
    if (!capturedFile && !capturedDataUrl) {
      setFormError(
        'Wajib mengambil foto selfie Clock-Out terlebih dahulu sebelum menyimpan.'
      );
      return;
    }
    const trimmed = taskDescription.trim();
    if (trimmed.length < 5) {
      setFormError(
        'Wajib mengisi Deskripsi Pekerjaan Hari Ini (minimal 5 karakter) sebelum Clock-Out.'
      );
      return;
    }
    setFormError('');

    const cleanAddress =
      locationAddress.trim() && !locationAddress.startsWith('Memuat nama jalan')
        ? locationAddress.trim()
        : `Titik Koordinat GPS (${latitude.toFixed(6)}, ${longitude.toFixed(6)})`;
    const coordStr = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    const watermark = `${cleanAddress} (${coordStr})`;

    try {
      await onConfirmClockOut({
        file: capturedFile,
        photoDataUrl: capturedDataUrl,
        taskDescription: trimmed,
        latitude,
        longitude,
        locationAddress: cleanAddress,
        locationWatermark: watermark,
        capturedAtIso: capturedAtIso || new Date().toISOString(),
      });
    } catch (err: any) {
      setFormError(
        err?.message || 'Gagal mengunggah foto atau menyimpan data Clock-Out.'
      );
    }
  };

  if (!isOpen) return null;

  const surfaceCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const mapsPreviewUrl =
    latitude !== null && longitude !== null
      ? `https://www.google.com/maps?q=${latitude},${longitude}`
      : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Modal Photo Check-Out Selfie + GPS"
      data-testid="mandatory-overtime-modal"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        className={`w-[calc(100vw-1.25rem)] sm:w-full max-w-lg max-h-[92dvh] overflow-y-auto overflow-x-hidden rounded-2xl border p-3.5 sm:p-5 space-y-3.5 shadow-2xl pb-safe my-auto ${surfaceCls}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800/60 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400 shrink-0">
              <LogOut className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-400 block truncate">
                CLOCK-OUT VERIFIED • SELFIE + GPS ({mode})
              </span>
              <h3
                id="overtime-modal-title"
                className="text-sm sm:text-base font-bold font-display truncate"
              >
                Photo Clock-Out &amp; Lokasi Pulang
              </h3>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup Modal Check-Out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Time & Overtime Strip (Hours Only — Zero IDR) */}
        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
          <span className="flex items-center gap-1.5 text-slate-200">
            <Clock className="w-3.5 h-3.5 text-[#00B4D8]" />
            Pulang:{' '}
            <strong className="text-[#00B4D8]">
              {capturedFullTimeLabel || `${checkOutTime} WIB`}
            </strong>
          </span>
          <span
            className={
              isOvertime
                ? 'text-amber-400 font-bold'
                : 'text-emerald-400 font-bold'
            }
          >
            {isOvertime
              ? `Lembur: ${overtimeHours} Jam (>=${overtimeStartLabel})`
              : `Reguler · Lembur 0 Jam (${isWeekend ? 'Weekend' : 'Weekday'})`}
          </span>
        </div>

        {/* Real-Time GPS Status Indicator + Reverse Geocoded Address + Retry Button */}
        <div
          data-testid="clock-out-gps-status-card"
          className={`p-3 rounded-xl border text-[11px] space-y-1.5 transition-colors ${
            isLocatingGps
              ? 'bg-sky-500/10 border-sky-500/40 text-sky-200'
              : isGpsLocked
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
              : 'bg-amber-500/10 border-amber-500/40 text-amber-200'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <MapPin
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isLocatingGps
                    ? 'text-sky-400 animate-bounce'
                    : isGpsLocked
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              />
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    data-testid="clock-out-gps-status-label"
                    className={`font-bold font-mono ${
                      isLocatingGps
                        ? 'text-sky-300'
                        : isGpsLocked
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                    }`}
                  >
                    {isLocatingGps
                      ? 'Mencari lokasi GPS...'
                      : isGpsLocked
                      ? 'GPS Terkunci'
                      : 'GPS Belum Terkunci'}
                  </span>
                  {isGpsLocked && latitude !== null && longitude !== null && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-950/70 border border-emerald-500/30 font-mono text-[10px] text-emerald-300">
                      {latitude.toFixed(6)}, {longitude.toFixed(6)}
                    </span>
                  )}
                </div>

                {isLocatingGps && (
                  <p className="text-[11px] text-slate-300">
                    Mengambil titik koordinat real-time perangkat Anda...
                  </p>
                )}

                {isGpsLocked && (
                  <p
                    data-testid="clock-out-gps-address"
                    className="text-[11px] text-slate-200 leading-snug break-words"
                  >
                    {isReverseGeocoding
                      ? 'Mengonversi koordinat ke alamat jalan...'
                      : locationAddress}
                  </p>
                )}

                {gpsError && !isLocatingGps && (
                  <p className="text-[11px] text-amber-200 leading-snug break-words">
                    {gpsError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {mapsPreviewUrl && (
                <a
                  href={mapsPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Cek titik GPS di Google Maps"
                  className="p-1.5 rounded-lg bg-slate-950/80 border border-slate-700 text-[#00B4D8] hover:border-[#00B4D8]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                data-testid="clock-out-retry-gps-btn"
                onClick={detectLiveGps}
                disabled={isLocatingGps || isSubmitting}
                className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-slate-900 text-white hover:bg-slate-800 border border-slate-700 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 ${isLocatingGps ? 'animate-spin' : ''}`}
                />
                <span>{isGpsLocked ? 'Refresh GPS' : 'Retry GPS'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Auto-Portrait / Auto-Landscape Camera Viewport & Watermarked Preview (Anti-Gepeng / Anti-Crop) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3 space-y-3">
          <canvas
            ref={canvasRef}
            width={photoDimensions.width}
            height={photoDimensions.height}
            className="hidden"
          />
          <input
            ref={fileInputRef}
            id="clock-out-photo-input"
            type="file"
            accept="image/*"
            capture="user"
            onChange={handleFallbackFileChange}
            className="hidden"
          />

          <div
            data-testid="clock-out-preview-container"
            data-photo-orientation={photoOrientation}
            className="relative w-full aspect-auto min-h-[220px] rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex flex-col items-center justify-center"
          >
            {capturedDataUrl ? (
              <div className="relative w-full flex flex-col items-center justify-center bg-slate-950">
                <img
                  src={capturedDataUrl}
                  alt="Preview Selfie Clock-Out Berwatermark"
                  data-testid="clock-out-photo-preview"
                  onLoad={(e) => {
                    const imgEl = e.currentTarget;
                    if (imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0) {
                      const dims = computeProportionalCheckOutDimensions(
                        imgEl.naturalWidth,
                        imgEl.naturalHeight
                      );
                      setPhotoOrientation(dims.orientation);
                      setPhotoDimensions({
                        width: dims.width,
                        height: dims.height,
                      });
                    }
                  }}
                  className="w-full max-h-[380px] sm:max-h-[420px] object-contain block mx-auto"
                />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-950/85 border border-slate-700 text-[10px] font-mono text-emerald-400">
                  {photoOrientation.toUpperCase()} ({photoDimensions.width}×
                  {photoDimensions.height})
                </span>
                <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/95 text-slate-950 flex items-center gap-1 shadow">
                  <CheckCircle2 className="w-3 h-3" />
                  Watermark Tertanam
                </span>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  onLoadedMetadata={(e) =>
                    syncDimensionsFromVideo(e.currentTarget)
                  }
                  onResize={(e) => syncDimensionsFromVideo(e.currentTarget)}
                  data-testid="clock-out-live-video"
                  className={`w-full max-h-[360px] sm:max-h-[400px] object-contain mx-auto scale-x-[-1] ${
                    isCameraStreaming ? 'block' : 'hidden'
                  }`}
                />
                {isCameraStreaming && (
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-950/85 border border-rose-500/40 text-[10px] font-mono font-bold text-rose-300 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>
                      LIVE FRONT CAM · {mode} ({photoOrientation.toUpperCase()})
                    </span>
                  </div>
                )}
                {!isCameraStreaming && (
                  <div className="p-5 text-center space-y-1.5">
                    <Camera className="w-8 h-8 text-[#00B4D8] mx-auto opacity-80" />
                    <p className="text-xs font-semibold text-slate-200">
                      Kamera Selfie Clock-Out (Auto Portrait / Landscape)
                    </p>
                    {cameraError && (
                      <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                        {cameraError}
                      </p>
                    )}
                  </div>
                )}

                {/* Live HUD overlay while waiting for GPS lock */}
                {!isGpsLocked && (
                  <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center space-y-2">
                    <div className="p-2.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300">
                      {isLocatingGps ? (
                        <RefreshCw className="w-5 h-5 animate-spin" />
                      ) : (
                        <Lock className="w-5 h-5" />
                      )}
                    </div>
                    <p className="text-xs font-bold text-white">
                      {isLocatingGps
                        ? 'Mengunci Koordinat GPS Real-Time...'
                        : 'Shutter Dikunci — Menunggu Lokasi GPS'}
                    </p>
                    <p className="text-[11px] text-slate-300 max-w-xs">
                      {isLocatingGps
                        ? 'Tombol foto akan otomatis aktif begitu titik GPS berhasil terkunci.'
                        : 'Aktifkan izin lokasi di browser Anda lalu ketuk tombol Retry GPS.'}
                    </p>
                    {!isLocatingGps && (
                      <button
                        type="button"
                        onClick={detectLiveGps}
                        className="mt-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 inline-flex items-center gap-1.5 shadow"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Coba Ulang GPS Sekarang</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Large Ergonomic Shutter Button (Locked until isGpsLocked === true) */}
          <div className="flex flex-col items-center gap-2 pt-1 pb-1">
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                aria-label={
                  capturedDataUrl
                    ? 'Ambil Ulang Foto Selfie Clock-Out'
                    : 'Ambil Foto Selfie Clock-Out'
                }
                data-testid="clock-out-shutter-btn"
                disabled={(!capturedDataUrl && !isGpsLocked) || isSubmitting}
                onClick={() => void handleShutterClick()}
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full text-white ring-4 border-4 border-slate-950 transition-all flex items-center justify-center ${
                  !capturedDataUrl && !isGpsLocked
                    ? 'bg-slate-700 ring-slate-600 opacity-50 cursor-not-allowed'
                    : 'bg-gradient-to-b from-rose-500 to-orange-500 ring-white/95 shadow-[0_0_26px_rgba(244,63,94,0.65)] hover:scale-105 active:scale-95 cursor-pointer'
                }`}
              >
                {!capturedDataUrl && !isGpsLocked ? (
                  <Lock className="w-6 h-6 sm:w-8 sm:h-8" />
                ) : (
                  <Camera className="w-7 h-7 sm:w-9 sm:h-9 stroke-[2.2]" />
                )}
              </button>

              {cameraError && !capturedDataUrl && (
                <button
                  type="button"
                  disabled={!isGpsLocked || isSubmitting}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl text-[11px] font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700 disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-[#00B4D8]" />
                  <span>Buka Kamera Depan HP</span>
                </button>
              )}
            </div>
            <span className="text-[11px] font-semibold text-slate-300 text-center">
              {capturedDataUrl
                ? 'Watermark Timestamp & GPS sudah tertanam · Ketuk tombol bulat untuk foto ulang'
                : !isGpsLocked
                ? 'Menunggu sinyal GPS terkunci untuk mengaktifkan tombol shutter...'
                : 'GPS Terkunci · Ketuk tombol bulat besar untuk ambil selfie pulang'}
            </span>
          </div>
        </div>

        {/* Mandatory Work Description */}
        <div>
          <label
            htmlFor="overtime-note-textarea"
            className="block text-xs font-semibold mb-1"
          >
            Deskripsi Pekerjaan / Catatan Pulang *
          </label>
          <textarea
            id="overtime-note-textarea"
            rows={2}
            required
            value={taskDescription}
            onChange={(e) => setTaskDescription(e.target.value)}
            placeholder="Contoh: Koordinasi produksi vendor & finalisasi laporan harian..."
            className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
          />
        </div>

        {formError && (
          <div
            data-testid="clock-out-error-alert"
            className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{formError}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            data-testid="confirm-clock-out-submit-btn"
            disabled={
              isSubmitting ||
              !isGpsLocked ||
              (!capturedFile && !capturedDataUrl)
            }
            title={
              !isGpsLocked
                ? 'Tunggu GPS terkunci terlebih dahulu'
                : !capturedFile && !capturedDataUrl
                ? 'Ambil foto selfie Clock-Out terlebih dahulu'
                : 'Selesaikan Clock-Out'
            }
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-orange-500 hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-md"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>
              {isSubmitting
                ? 'Mengunggah & Clock-Out...'
                : 'Simpan Foto & Selesaikan Clock-Out'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
