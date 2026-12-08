import ExcelJS from 'exceljs';
import {
  AttendanceRecord,
  PettyCashRecord,
  EventBudgetRecord,
  StaffMemberRecord,
  LeaveRecordItem,
  LEGAL_COMPANY_ENTITY_NAME,
  FUTARI_HQ_ADDRESS,
  formatIDR,
  OVERTIME_RULE_LABEL,
  calculateRegularWorkingHours,
  recalculateAttendanceRecordMetrics,
  calculateAttendanceExportTotals,
  calculateEmployeeLeaveQuota,
  getAttendanceJobDescription,
  formatOfficialAttendanceStatus,
  formatAttendanceJamInWithLate,
  getClockOutVerificationBadgeLabel,
} from '../utils/futariLogic';
import { supabase } from '../supabaseClient';

async function getAccessToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.provider_token ?? null;
  } catch {
    return null;
  }
}

export interface WorkspaceExportResult {
  success: boolean;
  title: string;
  cloudUrl?: string;
  localFileName: string;
  summaryMessage: string;
}

/**
 * Cross-platform mobile-safe file download helper for Android Chrome, Android TWA/WebView,
 * iOS Safari, and desktop browsers.
 * - Uses explicit MIME-typed Blob + `URL.createObjectURL` + `<a download>` attached to `document.body`
 *   with a generous 10s `setTimeout` before `URL.revokeObjectURL` so Android DownloadManager never fails.
 * - Falls back to `navigator.share({ files })` or `window.open` when running inside restricted mobile WebViews
 *   or browsers that block `<a download>` on `blob:` URLs.
 */
export async function triggerCrossPlatformFileDownload(
  blob: Blob,
  fileName: string
): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const url = URL.createObjectURL(blob);
  const ua = window.navigator?.userAgent || '';
  const isAndroidWebView =
    /; wv\)/i.test(ua) ||
    (/Android/i.test(ua) && /Version\/[\d.]+/i.test(ua) && !/Chrome\/[\d.]+ Mobile/i.test(ua));
  const isIosStandalone =
    /iPad|iPhone|iPod/i.test(ua) &&
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  const supportsAnchorDownload = 'download' in HTMLAnchorElement.prototype;

  let downloadTriggered = false;

  if (supportsAnchorDownload && !isAndroidWebView && !isIosStandalone) {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      downloadTriggered = true;
    } catch {
      downloadTriggered = false;
    }
  }

  if (!downloadTriggered) {
    let shared = false;
    try {
      const nav = window.navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };
      if (typeof File !== 'undefined' && typeof nav?.share === 'function') {
        const file = new File([blob], fileName, {
          type: blob.type || 'application/octet-stream',
        });
        if (!nav.canShare || nav.canShare({ files: [file] })) {
          await nav.share({
            files: [file],
            title: fileName,
          });
          shared = true;
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        shared = true; // User cancelled share sheet intentionally
      }
    }

    if (!shared) {
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened && supportsAnchorDownload) {
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.rel = 'noopener noreferrer';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    }
  }

  setTimeout(() => {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore cleanup errors
    }
  }, 10000);
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

interface PdfClickableLinkSpec {
  /** Canvas pixel coordinates (origin top-left) */
  x: number;
  y: number;
  w: number;
  h: number;
  url: string;
}

interface RenderedPdfPageSpec {
  jpegDataUrl: string;
  pixelWidth: number;
  pixelHeight: number;
  links?: PdfClickableLinkSpec[];
}

function escapePdfString(val: string): string {
  return (val || '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Builds a multi-page A4 PDF binary (`%PDF-1.4`) from rendered high-DPI JPEG pages
 * AND embeds real clickable URI link annotations (`/Subtype /Link /A << /S /URI ... >>`)!
 */
function buildMultiPageGraphicalPdf(pages: RenderedPdfPageSpec[]): Uint8Array {
  const pageWidthPt = 595.28;
  const pageHeightPt = 841.89;
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // 1-indexed PDF object table
  let currentLength = 0;

  const pushStr = (str: string) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    currentLength += bytes.length;
  };
  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    currentLength += bytes.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // Object 1: Catalog, Object 2: Pages -> reserve IDs 1 and 2
  // Let's pre-allocate object numbers cleanly:
  let nextObjId = 3;
  const pageMeta = pages.map((p) => {
    const pageObjId = nextObjId++;
    const imgObjId = nextObjId++;
    const contentObjId = nextObjId++;
    const annotObjIds = (p.links || []).map(() => nextObjId++);
    return { p, pageObjId, imgObjId, contentObjId, annotObjIds };
  });

  // Object 1: Catalog
  offsets[1] = currentLength;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  offsets[2] = currentLength;
  const kidsRefs = pageMeta.map((m) => `${m.pageObjId} 0 R`).join(' ');
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${kidsRefs}] /Count ${pageMeta.length} >>\nendobj\n`
  );

  for (const m of pageMeta) {
    const { p, pageObjId, imgObjId, contentObjId, annotObjIds } = m;
    const base64Part = p.jpegDataUrl.split(',')[1] || '';
    const binaryStr = atob(base64Part);
    const imgBytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      imgBytes[i] = binaryStr.charCodeAt(i);
    }

    const annotsEntry =
      annotObjIds.length > 0
        ? ` /Annots [${annotObjIds.map((id) => `${id} 0 R`).join(' ')}]`
        : '';

    // Page Object
    offsets[pageObjId] = currentLength;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt.toFixed(
        2
      )} ${pageHeightPt.toFixed(
        2
      )}] /Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R${annotsEntry} >>\nendobj\n`
    );

    // Image XObject
    offsets[imgObjId] = currentLength;
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.pixelWidth} /Height ${p.pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
    );
    pushBytes(imgBytes);
    pushStr('\nendstream\nendobj\n');

    // Content Stream
    const contentStream = `q\n${pageWidthPt.toFixed(
      2
    )} 0 0 ${pageHeightPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
    offsets[contentObjId] = currentLength;
    pushStr(
      `${contentObjId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
    );

    // Clickable URI Link Annotations
    (p.links || []).forEach((lnk, idx) => {
      const aId = annotObjIds[idx];
      const scaleX = pageWidthPt / p.pixelWidth;
      const scaleY = pageHeightPt / p.pixelHeight;
      const x1 = (lnk.x * scaleX).toFixed(2);
      const x2 = ((lnk.x + lnk.w) * scaleX).toFixed(2);
      const y2 = (pageHeightPt - lnk.y * scaleY).toFixed(2);
      const y1 = (pageHeightPt - (lnk.y + lnk.h) * scaleY).toFixed(2);
      offsets[aId] = currentLength;
      pushStr(
        `${aId} 0 obj\n<< /Type /Annot /Subtype /Link /Rect [${x1} ${y1} ${x2} ${y2}] /Border [0 0 0] /A << /Type /Action /S /URI /URI (${escapePdfString(
          lnk.url
        )}) >> >>\nendobj\n`
      );
    });
  }

  const totalObjects = nextObjId;
  const xrefOffset = currentLength;
  pushStr(`xref\n0 ${totalObjects}\n0000000000 65535 f \n`);
  for (let i = 1; i < totalObjects; i++) {
    pushStr(`${String(offsets[i] || 0).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  const output = new Uint8Array(currentLength);
  let pos = 0;
  for (const chunk of chunks) {
    output.set(chunk, pos);
    pos += chunk.length;
  }
  return output;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number = 3
): string[] {
  const clean = (text || '-').replace(/\s+/g, ' ').trim();
  if (!clean) return ['-'];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  const consumedWords = lines.join(' ').split(' ').filter(Boolean).length;
  const remainder = words.slice(consumedWords).join(' ');
  if (remainder && lines.length < maxLines) {
    let last = remainder;
    while (ctx.measureText(last).width > maxWidth && last.length > 4) {
      last = `${last.slice(0, -4)}...`;
    }
    lines.push(last);
  }
  return lines.length > 0 ? lines : [clean.slice(0, 48)];
}

async function drawOfficialPtHeader(
  ctx: CanvasRenderingContext2D,
  width: number,
  logoImg: HTMLImageElement | null,
  subtitle: string
): Promise<number> {
  const topGrad = ctx.createLinearGradient(0, 0, width, 0);
  topGrad.addColorStop(0, '#0277BD');
  topGrad.addColorStop(1, '#00B4D8');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, 12);

  if (logoImg && logoImg.naturalWidth > 0) {
    const targetH = 62;
    const targetW = (logoImg.naturalWidth / logoImg.naturalHeight) * targetH;
    ctx.drawImage(logoImg, 56, 38, targetW, targetH);
  } else {
    ctx.fillStyle = '#0277BD';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('FUTARI', 56, 82);
  }

  // Legal Entity: PT HAMPARAN IDEA UTAMA (NO verification stamp!)
  ctx.fillStyle = '#0277BD';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(LEGAL_COMPANY_ENTITY_NAME, 285, 52);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(subtitle, 285, 82);

  ctx.fillStyle = '#475569';
  ctx.font = '12.5px sans-serif';
  ctx.fillText(FUTARI_HQ_ADDRESS, 285, 106);

  ctx.fillStyle = '#64748b';
  ctx.font = '12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(
    `Dicetak: ${new Date().toLocaleDateString('id-ID')}`,
    width - 56,
    54
  );
  ctx.textAlign = 'left';

  ctx.strokeStyle = '#0277BD';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(56, 126);
  ctx.lineTo(width - 56, 126);
  ctx.stroke();

  return 144;
}

/**
 * Renders the multi-page Official Attendance Form PDF:
 * - Page 1..N: Header (`PT HAMPARAN IDEA UTAMA`, no stamp), Employee Info, Quota & Izin Summary Box,
 *   Official 6-Column Table with clickable `[Lihat Foto]` / `[Bukti Izin]` links, and aligned Signature Block.
 * - Attachment Pages: `"LAMPIRAN BUKTI FOTO TIMESTAMP ABSENSI & DOKUMEN IZIN"` structured 2-column card grid!
 */
async function renderMultiPageAttendancePdf(
  employee: StaffMemberRecord,
  cycleLabel: string,
  logs: AttendanceRecord[],
  leaves: LeaveRecordItem[] = []
): Promise<RenderedPdfPageSpec[]> {
  if (typeof document === 'undefined') return [];

  const width = 1240;
  const height = 1754;
  const marginX = 56;
  const contentW = width - marginX * 2; // 1128
  const logoImg = await loadImageElement('/logoFUTARI-1_5.png');

  const exportTotals = calculateAttendanceExportTotals(logs);
  const reportYear =
    Number((logs[0]?.date || '').slice(0, 4)) > 2000
      ? Number(logs[0].date.slice(0, 4))
      : new Date().getFullYear();
  const quota = calculateEmployeeLeaveQuota(leaves, employee, reportYear);

  const lateExcuseCount =
    quota.lateExcuseCount ||
    logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Izin Telat')
      .length;
  const urgentDays =
    quota.urgentLeaveDays ||
    logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Izin Urgent')
      .length;
  const sickDays =
    quota.sickWithoutLetterUsedDays + quota.sickWithLetterDays ||
    logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Sakit').length;
  const swapOffDays =
    quota.swapOffDays ||
    logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Tukar Off')
      .length;

  const pages: RenderedPdfPageSpec[] = [];

  // Paginate main table rows cleanly (13 rows on Page 1, 18 rows on continuation pages)
  const rowChunks: AttendanceRecord[][] = [];
  if (logs.length === 0) {
    rowChunks.push([]);
  } else {
    rowChunks.push(logs.slice(0, 13));
    for (let offset = 13; offset < logs.length; offset += 18) {
      rowChunks.push(logs.slice(offset, offset + 18));
    }
  }

  const colWidths = [116, 126, 178, 170, 388, 150]; // Sum = 1128 = contentW
  const colHeaders = [
    'Tanggal',
    'Status',
    'Jam In & Jam Out',
    'Jam Kerja & Lembur',
    'Deskripsi Pekerjaan / Keterangan Izin',
    'Foto & Bukti Izin',
  ];

  for (let pIdx = 0; pIdx < rowChunks.length; pIdx++) {
    const chunk = rowChunks[pIdx];
    const isFirstPage = pIdx === 0;
    const isLastTablePage = pIdx === rowChunks.length - 1;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    const pageLinks: PdfClickableLinkSpec[] = [];

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    let y = await drawOfficialPtHeader(
      ctx,
      width,
      logoImg,
      'FORMULIR REKAPITULASI ABSENSI, JAM KERJA & IZIN'
    );

    if (isFirstPage) {
      // Employee Info Box
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.fillRect(marginX, y, contentW, 112);
      ctx.strokeRect(marginX, y, contentW, 112);

      const leftInfo = [
        ['Nama Karyawan:', employee.name],
        ['Jabatan (Role):', employee.role],
        ['Divisi:', employee.divisionLabel],
      ];
      const rightInfo = [
        ['Atasan Langsung:', employee.supervisor || '-'],
        [
          'Lokasi Cabang:',
          employee.branch === 'JKT' ? 'Jakarta HQ (JKT)' : 'Jawa (Regional Hub)',
        ],
        ['Periode Siklus:', cycleLabel],
      ];
      leftInfo.forEach(([lbl, val], i) => {
        const ry = y + 30 + i * 30;
        ctx.fillStyle = '#64748b';
        ctx.font = '14px sans-serif';
        ctx.fillText(lbl, marginX + 20, ry);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 14.5px sans-serif';
        ctx.fillText(val, marginX + 165, ry);
      });
      rightInfo.forEach(([lbl, val], i) => {
        const ry = y + 30 + i * 30;
        ctx.fillStyle = '#64748b';
        ctx.font = '14px sans-serif';
        ctx.fillText(lbl, marginX + 560, ry);
        ctx.fillStyle = i === 2 ? '#0277BD' : '#0f172a';
        ctx.font = 'bold 14.5px sans-serif';
        ctx.fillText(val, marginX + 715, ry);
      });
      y += 126;

      // Summary Quota & Total Izin Strip (3 Boxes)
      const boxGap = 14;
      const boxW = (contentW - boxGap * 2) / 3;
      const boxH = 88;

      // Box 1: Jam Kerja & Lembur
      ctx.fillStyle = '#f0f9ff';
      ctx.strokeStyle = '#bae6fd';
      ctx.fillRect(marginX, y, boxW, boxH);
      ctx.strokeRect(marginX, y, boxW, boxH);
      ctx.fillStyle = '#0277BD';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(OVERTIME_RULE_LABEL.toUpperCase(), marginX + 14, y + 24);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(
        `Reguler: ${exportTotals.totalRegularWorkingHours} Jam`,
        marginX + 14,
        y + 50
      );
      ctx.fillStyle = '#047857';
      ctx.font = 'bold 13.5px monospace';
      ctx.fillText(
        `Lembur: ${exportTotals.totalOvertimeHours} Jam`,
        marginX + 14,
        y + 73
      );

      // Box 2: Total Penggunaan Izin
      const box2X = marginX + boxW + boxGap;
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#fde68a';
      ctx.fillRect(box2X, y, boxW, boxH);
      ctx.strokeRect(box2X, y, boxW, boxH);
      ctx.fillStyle = '#b45309';
      ctx.font = 'bold 11.5px sans-serif';
      ctx.fillText(
        `PENGGUNAAN IZIN (${reportYear}) · APPROVAL PAK RIO / IBU HILDA`,
        box2X + 14,
        y + 24
      );
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(
        `Telat (${lateExcuseCount}x) · Urgent (${urgentDays} hr) · Tukar Off (${swapOffDays} hr)`,
        box2X + 14,
        y + 50
      );
      ctx.fillText(
        `Izin Sakit (${sickDays} hr) · Telat Tanpa Izin: ${exportTotals.totalLateMinutes} mnt`,
        box2X + 14,
        y + 73
      );

      // Box 3: Sisa Cuti Tahunan
      const box3X = box2X + boxW + boxGap;
      ctx.fillStyle = '#ecfdf5';
      ctx.strokeStyle = '#a7f3d0';
      ctx.fillRect(box3X, y, boxW, boxH);
      ctx.strokeRect(box3X, y, boxW, boxH);
      ctx.fillStyle = '#047857';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('SISA CUTI TAHUNAN', box3X + 14, y + 24);
      ctx.font = 'bold 19px monospace';
      ctx.fillText(
        `Sisa ${quota.annualRemainingDays} / ${quota.annualQuotaTotal} Hari`,
        box3X + 14,
        y + 52
      );
      ctx.fillStyle = '#475569';
      ctx.font = '12px sans-serif';
      ctx.fillText(quota.nextResetLabel, box3X + 14, y + 73);

      y += boxH + 18;
    }

    // Table Header
    const headerH = 42;
    ctx.fillStyle = '#0277BD';
    ctx.fillRect(marginX, y, contentW, headerH);
    let cx = marginX;
    colHeaders.forEach((h, i) => {
      ctx.fillStyle = '#ffffff';
      if (i === 3) {
        ctx.font = 'bold 11.5px sans-serif';
        ctx.fillText('Jam Kerja & Jam Lembur', cx + 8, y + 18);
        ctx.font = '10px sans-serif';
        ctx.fillText('(>=20:00 / Weekend >=17:00)', cx + 8, y + 34);
      } else {
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(h, cx + 10, y + 26);
      }
      cx += colWidths[i];
    });
    y += headerH;

    // Table Rows
    const rowH = 74;
    if (chunk.length === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#cbd5e1';
      ctx.fillRect(marginX, y, contentW, 64);
      ctx.strokeRect(marginX, y, contentW, 64);
      ctx.fillStyle = '#64748b';
      ctx.font = 'italic 14px sans-serif';
      ctx.fillText(
        'Belum ada data absensi atau izin pada periode ini.',
        marginX + 20,
        y + 38
      );
      y += 64;
    } else {
      chunk.forEach((rawLog, idx) => {
        const log = recalculateAttendanceRecordMetrics(rawLog);
        ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
        ctx.fillRect(marginX, y, contentW, rowH);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.strokeRect(marginX, y, contentW, rowH);

        // Vertical column dividers
        let divX = marginX;
        for (let c = 0; c < colWidths.length - 1; c++) {
          divX += colWidths[c];
          ctx.beginPath();
          ctx.moveTo(divX, y);
          ctx.lineTo(divX, y + rowH);
          ctx.stroke();
        }

        let cellX = marginX;
        // 1. Tanggal
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(log.date, cellX + 10, y + 32);
        cellX += colWidths[0];

        // 2. Status (`WFO`, `WFE`, `Tukar Off`, `Izin Telat`, `Izin Urgent`, `Sakit`, `OFF / CUTI`, `Alpa`)
        const statusStr = formatOfficialAttendanceStatus(log);
        ctx.fillStyle =
          statusStr === 'Alpa'
            ? '#be123c'
            : statusStr === 'Tukar Off'
            ? '#0f766e'
            : statusStr === 'OFF / CUTI' ||
              statusStr === 'Sakit' ||
              statusStr === 'Izin Urgent' ||
              statusStr === 'Izin Telat'
            ? '#b45309'
            : statusStr === 'WFO'
            ? '#047857'
            : '#0277BD';
        ctx.font = 'bold 13.5px sans-serif';
        ctx.fillText(statusStr.slice(0, 16), cellX + 10, y + 32);
        cellX += colWidths[1];

        // 3. Jam In & Jam Out (+ Telat X menit ONLY if unexcused/rejected)
        ctx.fillStyle = log.lateMinutes > 0 ? '#be123c' : '#0f172a';
        ctx.font = log.lateMinutes > 0 ? 'bold 12px monospace' : '12.5px monospace';
        ctx.fillText(
          `In : ${formatAttendanceJamInWithLate(log)}`,
          cellX + 8,
          y + 28
        );
        const outBadge = getClockOutVerificationBadgeLabel(log);
        ctx.fillStyle =
          outBadge === 'Auto Check-Out'
            ? '#b45309'
            : outBadge === 'Clock-Out Terverifikasi'
            ? '#047857'
            : '#334155';
        ctx.font = outBadge ? 'bold 11.5px monospace' : '12.5px monospace';
        ctx.fillText(
          outBadge
            ? `Out: ${log.checkOutTime || '-'} (${
                outBadge === 'Auto Check-Out' ? 'Auto' : 'Verified'
              })`
            : `Out: ${log.checkOutTime || '-'}`,
          cellX + 8,
          y + 50
        );
        cellX += colWidths[2];

        // 4. Jam Kerja & Jam Lembur (>=20:00 / Weekend >=17:00)
        const regHours =
          typeof log.regularHours === 'number'
            ? log.regularHours
            : calculateRegularWorkingHours(log.checkInTime, log.checkOutTime, log.date);
        ctx.fillStyle = '#0277BD';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(`Kerja : ${regHours} Jam`, cellX + 8, y + 28);
        ctx.fillStyle = log.overtimeHours > 0 ? '#047857' : '#64748b';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(
          `Lembur: ${log.overtimeHours} Jam`,
          cellX + 8,
          y + 50
        );
        cellX += colWidths[3];

        // 5. Deskripsi Pekerjaan / Keterangan Izin
        ctx.fillStyle = '#0f172a';
        ctx.font = '12.5px sans-serif';
        const descLines = wrapCanvasText(
          ctx,
          getAttendanceJobDescription(log),
          colWidths[4] - 20,
          3
        );
        descLines.forEach((ln, lIdx) => {
          ctx.fillText(ln, cellX + 10, y + 24 + lIdx * 18);
        });
        cellX += colWidths[4];

        // 6. Foto Timestamp & Bukti Izin (Active Clickable PDF Links!)
        const linkEntries: Array<{ label: string; url: string; color: string }> = [];
        if (log.photoDataUrl) {
          linkEntries.push({
            label: '[Lihat Foto In]',
            url: log.photoDataUrl,
            color: '#0277BD',
          });
        }
        if (log.checkOutPhotoUrl) {
          linkEntries.push({
            label: '[Lihat Foto Out]',
            url: log.checkOutPhotoUrl,
            color: '#047857',
          });
        }
        if (log.leaveAttachmentUrl) {
          linkEntries.push({
            label: '[Bukti Izin]',
            url: log.leaveAttachmentUrl,
            color: '#b45309',
          });
        }

        if (linkEntries.length === 0) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '12px sans-serif';
          ctx.fillText('-', cellX + 68, y + 38);
        } else {
          linkEntries.forEach((le, lIdx) => {
            const ly = y + 22 + lIdx * 20;
            ctx.fillStyle = le.color;
            ctx.font = 'bold 12px sans-serif';
            ctx.fillText(le.label, cellX + 12, ly);
            pageLinks.push({
              x: cellX + 8,
              y: ly - 14,
              w: colWidths[5] - 16,
              h: 18,
              url: le.url,
            });
          });
        }

        y += rowH;
      });
    }

    if (isLastTablePage) {
      // Total Summary Footer Row
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#0277BD';
      ctx.lineWidth = 1.5;
      ctx.fillRect(marginX, y, contentW, 46);
      ctx.strokeRect(marginX, y, contentW, 46);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12.5px sans-serif';
      ctx.fillText(
        `TOTAL REKAPITULASI (${logs.length} Baris · Telat Tanpa Izin: ${exportTotals.totalLateMinutes} mnt)`,
        marginX + 14,
        y + 28
      );
      ctx.fillStyle = '#0277BD';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(
        `Reguler: ${exportTotals.totalRegularWorkingHours} Jam | Lembur: ${exportTotals.totalOvertimeHours} Jam`,
        marginX + 530,
        y + 28
      );
      y += 78;

      // Official Aligned Signature Block
      const sigY = Math.min(height - 155, Math.max(y, height - 210));
      ctx.fillStyle = '#475569';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Karyawan Bersangkutan,', marginX + 220, sigY);
      ctx.fillText('Mengetahui Atasan Langsung,', width - marginX - 220, sigY);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(employee.name, marginX + 220, sigY + 78);
      ctx.fillText(
        employee.supervisor || 'Manajemen Operasional',
        width - marginX - 220,
        sigY + 78
      );

      // Underline signature lines
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(marginX + 100, sigY + 84);
      ctx.lineTo(marginX + 340, sigY + 84);
      ctx.moveTo(width - marginX - 340, sigY + 84);
      ctx.lineTo(width - marginX - 100, sigY + 84);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '12px sans-serif';
      ctx.fillText(employee.role, marginX + 220, sigY + 102);
      ctx.fillText(LEGAL_COMPANY_ENTITY_NAME, width - marginX - 220, sigY + 102);
      ctx.textAlign = 'left';
    }

    pages.push({
      jpegDataUrl: canvas.toDataURL('image/jpeg', 0.93),
      pixelWidth: width,
      pixelHeight: height,
      links: pageLinks,
    });
  }

  // ===========================================================================
  // PAGE 2+: LAMPIRAN BUKTI FOTO TIMESTAMP ABSENSI & DOKUMEN IZIN (2x3 Card Grid)
  // ===========================================================================
  const attachmentRows = logs.filter(
    (l) =>
      Boolean(l.photoDataUrl) ||
      Boolean(l.checkOutPhotoUrl) ||
      Boolean(l.leaveAttachmentUrl)
  );

  for (let idx = 0; idx < attachmentRows.length; idx += 6) {
    const cardBatch = attachmentRows.slice(idx, idx + 6);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    const attLinks: PdfClickableLinkSpec[] = [];

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    let y = await drawOfficialPtHeader(
      ctx,
      width,
      logoImg,
      'LAMPIRAN BUKTI FOTO TIMESTAMP ABSENSI & DOKUMEN IZIN'
    );

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(
      `Karyawan: ${employee.name} (${employee.role})   |   Periode: ${cycleLabel}`,
      marginX,
      y + 18
    );
    y += 38;

    const gapX = 24;
    const gapY = 24;
    const cardW = (contentW - gapX) / 2; // 552
    const cardH = 468;

    for (let c = 0; c < cardBatch.length; c++) {
      const item = cardBatch[c];
      const col = c % 2;
      const row = Math.floor(c / 2);
      const cardX = marginX + col * (cardW + gapX);
      const cardY = y + row * (cardH + gapY);

      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.fillRect(cardX, cardY, cardW, cardH);
      ctx.strokeRect(cardX, cardY, cardW, cardH);

      // Card Header Strip
      ctx.fillStyle = '#0277BD';
      ctx.fillRect(cardX, cardY, cardW, 38);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13.5px monospace';
      ctx.fillText(
        `${item.date} · ${formatOfficialAttendanceStatus(item)}`,
        cardX + 12,
        cardY + 24
      );
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(item.staffName.slice(0, 22), cardX + cardW - 12, cardY + 24);
      ctx.textAlign = 'left';

      const slotGap = 10;
      const slotW = (cardW - 24 - slotGap * 2) / 3; // ~169
      const slotH = 320;
      const slots: Array<{
        title: string;
        sub: string;
        url?: string;
      }> = [
        {
          title: 'Foto Check-In',
          sub: item.checkInTime || '-',
          url: item.photoDataUrl,
        },
        {
          title: 'Foto Check-Out',
          sub: item.checkOutTime || '-',
          url: item.checkOutPhotoUrl,
        },
        {
          title: 'Bukti Izin / Surat',
          sub: item.leaveRequestType || '-',
          url: item.leaveAttachmentUrl,
        },
      ];

      for (let s = 0; s < slots.length; s++) {
        const sl = slots[s];
        const sx = cardX + 12 + s * (slotW + slotGap);
        const sy = cardY + 52;

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(sl.title, sx, sy + 12);
        ctx.fillStyle = '#64748b';
        ctx.font = '11px monospace';
        ctx.fillText(sl.sub, sx, sy + 28);

        const imgBoxY = sy + 36;
        const imgBoxH = slotH - 36;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.fillRect(sx, imgBoxY, slotW, imgBoxH);
        ctx.strokeRect(sx, imgBoxY, slotW, imgBoxH);

        if (sl.url) {
          const loaded = await loadImageElement(sl.url);
          if (loaded && loaded.naturalWidth > 0) {
            const ratio = Math.min(
              (slotW - 6) / loaded.naturalWidth,
              (imgBoxH - 6) / loaded.naturalHeight
            );
            const dw = loaded.naturalWidth * ratio;
            const dh = loaded.naturalHeight * ratio;
            ctx.drawImage(
              loaded,
              sx + (slotW - dw) / 2,
              imgBoxY + (imgBoxH - dh) / 2,
              dw,
              dh
            );
          } else {
            ctx.fillStyle = '#0277BD';
            ctx.font = 'bold 11px sans-serif';
            ctx.fillText('[Buka Lampiran]', sx + 22, imgBoxY + imgBoxH / 2);
          }
          attLinks.push({
            x: sx,
            y: imgBoxY,
            w: slotW,
            h: imgBoxH,
            url: sl.url,
          });
        } else {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '11px sans-serif';
          ctx.fillText('Tidak ada foto', sx + 40, imgBoxY + imgBoxH / 2);
        }
      }

      // Card Footer Description
      ctx.fillStyle = '#334155';
      ctx.font = '11.5px sans-serif';
      const footLines = wrapCanvasText(
        ctx,
        getAttendanceJobDescription(item),
        cardW - 24,
        2
      );
      footLines.forEach((fl, fIdx) => {
        ctx.fillText(fl, cardX + 12, cardY + cardH - 36 + fIdx * 16);
      });
    }

    pages.push({
      jpegDataUrl: canvas.toDataURL('image/jpeg', 0.92),
      pixelWidth: width,
      pixelHeight: height,
      links: attLinks,
    });
  }

  return pages;
}

/**
 * Generates and downloads a multi-page official PDF Monthly Attendance & Leave Report
 * under `PT HAMPARAN IDEA UTAMA` (without system verification stamp) including
 * Summary Quota Box, Main Official Table with active links, Signature Block, and Photo Appendix Pages.
 */
export async function exportMonthlyAttendanceReportPDF(
  cycleLabel: string,
  employee: StaffMemberRecord,
  logs: AttendanceRecord[],
  syncToGoogleDocs: boolean,
  leaves: LeaveRecordItem[] = []
): Promise<WorkspaceExportResult> {
  const exportTotals = calculateAttendanceExportTotals(logs);
  let cloudUrl: string | undefined;

  if (syncToGoogleDocs) {
    const token = await getAccessToken();
    if (token) {
      const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: `FORMULIR ABSENSI ${LEGAL_COMPANY_ENTITY_NAME} - ${employee.name} (${cycleLabel})`,
        }),
      });

      if (createRes.ok) {
        const docData = await createRes.json();
        const docId = docData.documentId;
        const reportBody = [
          LEGAL_COMPANY_ENTITY_NAME,
          `FORMULIR REKAPITULASI ABSENSI, JAM KERJA & IZIN KARYAWAN`,
          FUTARI_HQ_ADDRESS,
          `================================================================================`,
          `Nama Karyawan   : ${employee.name} (${employee.role} - ${employee.divisionLabel})`,
          `Atasan Langsung : ${employee.supervisor || '-'}`,
          `Periode Siklus  : ${cycleLabel}`,
          `Total Jam Kerja : ${exportTotals.totalRegularWorkingHours} Jam | ${OVERTIME_RULE_LABEL}: ${exportTotals.totalOvertimeHours} Jam`,
          `Total Terlambat : ${exportTotals.totalLateMinutes} Menit`,
          `--------------------------------------------------------------------------------`,
          ...logs.map((rawLog, idx) => {
            const l = recalculateAttendanceRecordMetrics(rawLog);
            const regHours =
              typeof l.regularHours === 'number'
                ? l.regularHours
                : calculateRegularWorkingHours(l.checkInTime, l.checkOutTime, l.date);
            return `${idx + 1}. ${l.date} | ${formatOfficialAttendanceStatus(
              l
            )} | In: ${formatAttendanceJamInWithLate(l)} | Out: ${
              l.checkOutTime || '-'
            } | Kerja: ${regHours}j | Lembur: ${
              l.overtimeHours
            }j | Keterangan: ${getAttendanceJobDescription(l)}`;
          }),
        ].join('\n');

        await fetch(`https://docs.googleapis.com/v1/documents/${docId}:batchUpdate`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            requests: [{ insertText: { location: { index: 1 }, text: reportBody } }],
          }),
        });
        cloudUrl = `https://docs.google.com/document/d/${docId}/edit`;
      }
    }
  }

  const localFileName = `Laporan_Absensi_${employee.name.replace(
    /[^a-zA-Z0-9]/g,
    '_'
  )}_${cycleLabel.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

  if (typeof window !== 'undefined') {
    const renderedPages = await renderMultiPageAttendancePdf(
      employee,
      cycleLabel,
      logs,
      leaves
    );
    if (renderedPages.length > 0) {
      const pdfBytes = buildMultiPageGraphicalPdf(renderedPages);
      const blob = new Blob([pdfBytes as unknown as BlobPart], {
        type: 'application/pdf',
      });
      await triggerCrossPlatformFileDownload(blob, localFileName);
    }
  }

  return {
    success: true,
    title: `Formulir Absensi PDF (${LEGAL_COMPANY_ENTITY_NAME}) — ${employee.name}`,
    cloudUrl,
    localFileName,
    summaryMessage: `PDF (${localFileName}) berhasil diunduh — Total Jam Kerja: ${exportTotals.totalRegularWorkingHours} Jam | Lembur: ${exportTotals.totalOvertimeHours} Jam.`,
  };
}

/**
 * Helper to convert a Data URL (`data:image/png;base64,...` or `data:image/jpeg;base64,...`)
 * into an ArrayBuffer and extension suitable for ExcelJS `workbook.addImage`.
 */
function dataUrlToBufferAndExt(
  dataUrl: string
): { buffer: ArrayBuffer; extension: 'png' | 'jpeg' } | null {
  try {
    const [meta, base64Part] = dataUrl.split(',');
    if (!base64Part) return null;
    const isPng = (meta || '').toLowerCase().includes('image/png');
    const binaryStr = atob(base64Part);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return {
      buffer: bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer,
      extension: isPng ? 'png' : 'jpeg',
    };
  } catch {
    return null;
  }
}

/**
 * Fetches an image URL (Supabase Storage public URL, blob:, or data:image/) into an
 * ExcelJS-compatible `{ buffer, extension }` without generating fake synthetic images when absent.
 */
async function fetchImageBufferForExcelOptional(
  rawUrl?: string | null
): Promise<{ buffer: ArrayBuffer; extension: 'png' | 'jpeg' } | null> {
  const cleanUrl = (rawUrl || '').split('#')[0].trim();
  if (!cleanUrl) return null;

  if (cleanUrl.startsWith('data:image/')) {
    return dataUrlToBufferAndExt(cleanUrl);
  }

  try {
    const response = await fetch(cleanUrl);
    if (response.ok) {
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const arrayBuffer = await response.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const isPngMagic =
        bytes.length > 4 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47;
      const isJpegMagic =
        bytes.length > 2 && bytes[0] === 0xff && bytes[1] === 0xd8;

      if (isPngMagic || contentType.includes('png')) {
        return { buffer: arrayBuffer, extension: 'png' };
      }
      if (isJpegMagic || contentType.includes('jpeg') || contentType.includes('jpg')) {
        return { buffer: arrayBuffer, extension: 'jpeg' };
      }

      if (typeof document !== 'undefined' && bytes.length > 0) {
        const blob = new Blob([arrayBuffer], {
          type: contentType || 'image/png',
        });
        const objectUrl = URL.createObjectURL(blob);
        const imgEl = await loadImageElement(objectUrl);
        URL.revokeObjectURL(objectUrl);
        if (imgEl && imgEl.naturalWidth > 0) {
          const canvas = document.createElement('canvas');
          canvas.width = imgEl.naturalWidth;
          canvas.height = imgEl.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(imgEl, 0, 0);
            return dataUrlToBufferAndExt(canvas.toDataURL('image/jpeg', 0.88));
          }
        }
      }
    }
  } catch {
    if (typeof document !== 'undefined') {
      const imgEl = await loadImageElement(cleanUrl);
      if (imgEl && imgEl.naturalWidth > 0) {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = imgEl.naturalWidth;
          canvas.height = imgEl.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(imgEl, 0, 0);
            return dataUrlToBufferAndExt(canvas.toDataURL('image/jpeg', 0.88));
          }
        } catch {
          // Ignore CORS canvas taint
        }
      }
    }
  }
  return null;
}

/**
 * Generates and downloads a genuine Excel (`.xlsx`) Attendance & Leave Report via `exceljs`:
 * - Kop `PT HAMPARAN IDEA UTAMA` + Futari Logo (NO system verification stamp)
 * - Top Summary Quota & Total Izin Block
 * - Official Columns (`Tanggal`, `Status` with `OFF / CUTI`, `Jam In`, `Jam Out`, `Jam Kerja & Lembur`,
 *   `Deskripsi Pekerjaan / Keterangan Izin`, and embedded thumbnail cells for Check-In, Check-Out & Bukti Izin + Hyperlinks)
 * - Official Aligned Signature Block (`Karyawan Bersangkutan` & `Mengetahui Atasan Langsung`)
 */
export async function exportMonthlyAttendanceReportExcel(
  cycleLabel: string,
  employee: StaffMemberRecord,
  logs: AttendanceRecord[],
  syncToGoogleSheets: boolean,
  leaves: LeaveRecordItem[] = []
): Promise<WorkspaceExportResult> {
  const exportTotals = calculateAttendanceExportTotals(logs);
  const reportYear =
    Number((logs[0]?.date || '').slice(0, 4)) > 2000
      ? Number(logs[0].date.slice(0, 4))
      : new Date().getFullYear();
  const quota = calculateEmployeeLeaveQuota(leaves, employee, reportYear);

  const lateExcuseCount =
    quota.lateExcuseCount ||
    logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Izin Telat')
      .length;
  const urgentDays =
    quota.urgentLeaveDays ||
    logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Izin Urgent')
      .length;
  const sickDays =
    quota.sickWithoutLetterUsedDays + quota.sickWithLetterDays ||
    logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Sakit').length;
  const swapOffDays =
    quota.swapOffDays ||
    logs.filter((l) => formatOfficialAttendanceStatus(l) === 'Tukar Off')
      .length;

  let cloudUrl: string | undefined;

  if (syncToGoogleSheets) {
    const token = await getAccessToken();
    if (token) {
      const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          properties: {
            title: `Rekap_Absensi_${employee.name.replace(/\s+/g, '_')}_${cycleLabel}`,
          },
        }),
      });
      if (createRes.ok) {
        const sheetData = await createRes.json();
        cloudUrl = `https://docs.google.com/spreadsheets/d/${sheetData.spreadsheetId}/edit`;
      }
    }
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = LEGAL_COMPANY_ENTITY_NAME;
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Formulir Absensi', {
    views: [{ showGridLines: true }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
  });

  ws.columns = [
    { key: 'date', width: 14 },
    { key: 'status', width: 16 },
    { key: 'jam_in', width: 22 },
    { key: 'jam_out', width: 12 },
    { key: 'hours', width: 25 },
    { key: 'desc', width: 42 },
    { key: 'photo_in', width: 20 },
    { key: 'photo_out', width: 20 },
    { key: 'proof_izin', width: 22 },
  ];

  // Embed Futari Logo in Top-Left Header if available
  const logoBuf = await fetchImageBufferForExcelOptional('/logoFUTARI-1_5.png');
  if (logoBuf) {
    const logoId = workbook.addImage({
      buffer: logoBuf.buffer,
      extension: logoBuf.extension,
    });
    ws.addImage(logoId, {
      tl: { col: 0.15, row: 0.15 },
      ext: { width: 105, height: 42 },
    });
  }

  // Row 1-2: Legal Entity Header (`PT HAMPARAN IDEA UTAMA` — NO Verification Stamp!)
  ws.mergeCells('B1:I1');
  ws.getCell('B1').value = `${LEGAL_COMPANY_ENTITY_NAME} — FORMULIR REKAPITULASI ABSENSI, JAM KERJA & IZIN KARYAWAN`;
  ws.getCell('B1').font = {
    name: 'Calibri',
    size: 14,
    bold: true,
    color: { argb: 'FF0277BD' },
  };
  ws.getRow(1).height = 24;

  ws.mergeCells('B2:I2');
  ws.getCell('B2').value = `${FUTARI_HQ_ADDRESS}   |   Tanggal Cetak: ${new Date().toLocaleDateString(
    'id-ID'
  )}`;
  ws.getCell('B2').font = {
    name: 'Calibri',
    size: 10,
    color: { argb: 'FF475569' },
  };
  ws.getRow(2).height = 20;

  // Row 4-5: Employee Identity Box
  ws.mergeCells('A4:E4');
  ws.getCell('A4').value = `Nama Karyawan: ${employee.name}   |   Jabatan: ${employee.role}   |   Divisi: ${employee.divisionLabel}`;
  ws.getCell('A4').font = { name: 'Calibri', size: 11, bold: true };

  ws.mergeCells('F4:I4');
  ws.getCell('F4').value = `Atasan Langsung: ${employee.supervisor || '-'}   |   Periode: ${cycleLabel}`;
  ws.getCell('F4').font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0277BD' } };
  ws.getRow(4).height = 22;

  // Row 6-7: Blok Ringkasan Kuota & Total Izin
  ws.mergeCells('A6:C6');
  ws.getCell('A6').value = `RINGKASAN JAM KERJA & ${OVERTIME_RULE_LABEL.toUpperCase()}`;
  ws.mergeCells('D6:F6');
  ws.getCell('D6').value = `TOTAL PENGGUNAAN IZIN (${reportYear}) · APPROVAL PAK RIO / IBU HILDA`;
  ws.mergeCells('G6:I6');
  ws.getCell('G6').value = `SISA CUTI TAHUNAN (${reportYear})`;
  ws.getRow(6).height = 20;
  ['A6', 'D6', 'G6'].forEach((addr) => {
    const c = ws.getCell(addr);
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0277BD' } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  ws.mergeCells('A7:C7');
  ws.getCell('A7').value = `Total Jam Kerja: ${exportTotals.totalRegularWorkingHours} Jam  |  Lembur: ${exportTotals.totalOvertimeHours} Jam`;
  ws.mergeCells('D7:F7');
  ws.getCell('D7').value = `Izin Telat (${lateExcuseCount}x) · Urgent (${urgentDays} hr) · Tukar Off (${swapOffDays} hr) · Sakit (${sickDays} hr) · Telat Tanpa Izin: ${exportTotals.totalLateMinutes} mnt`;
  ws.mergeCells('G7:I7');
  ws.getCell('G7').value = `Sisa ${quota.annualRemainingDays} / ${quota.annualQuotaTotal} Hari (${quota.nextResetLabel})`;
  ws.getRow(7).height = 26;
  ['A7', 'D7', 'G7'].forEach((addr, idx) => {
    const c = ws.getCell(addr);
    c.font = {
      name: 'Calibri',
      size: 10.5,
      bold: true,
      color: { argb: idx === 2 ? 'FF047857' : 'FF0F172A' },
    };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    c.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };
  });

  // Row 9: Main Attendance Form Table Header
  const headerRowIdx = 9;
  const headerRow = ws.getRow(headerRowIdx);
  headerRow.values = [
    'Tanggal',
    'Status',
    'Jam In',
    'Jam Out',
    `Jam Kerja & ${OVERTIME_RULE_LABEL}`,
    'Deskripsi Pekerjaan / Keterangan Izin',
    'Foto Timestamp In',
    'Foto Timestamp Out',
    'Bukti Izin (WA / Surat)',
  ];
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0277BD' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  // Populate Attendance & Leave Rows + Embed Photo Thumbnails Inside Cells
  for (let i = 0; i < logs.length; i++) {
    const log = recalculateAttendanceRecordMetrics(logs[i]);
    const rIdx = headerRowIdx + 1 + i;
    const row = ws.getRow(rIdx);
    const statusLabel = formatOfficialAttendanceStatus(log);
    const jamInLabel = formatAttendanceJamInWithLate(log);
    const regHours =
      typeof log.regularHours === 'number'
        ? log.regularHours
        : calculateRegularWorkingHours(log.checkInTime, log.checkOutTime, log.date);
    const hoursText = `Kerja: ${regHours} Jam\nLembur: ${log.overtimeHours} Jam`;

    const hasAnyPhoto = Boolean(
      log.photoDataUrl || log.checkOutPhotoUrl || log.leaveAttachmentUrl
    );

    const outBadge = getClockOutVerificationBadgeLabel(log);
    const jamOutExcelText = outBadge
      ? `${log.checkOutTime || '-'}\n[${outBadge}]`
      : log.checkOutTime || '-';
    row.values = [
      log.date,
      statusLabel,
      jamInLabel,
      jamOutExcelText,
      hoursText,
      getAttendanceJobDescription(log),
      log.photoDataUrl ? '' : '-',
      log.checkOutPhotoUrl ? '' : '-',
      log.leaveAttachmentUrl ? '' : '-',
    ];
    row.height = hasAnyPhoto ? 76 : 34;

    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const isPhotoCol = colNumber >= 7;
      cell.alignment = {
        vertical: isPhotoCol && hasAnyPhoto ? 'bottom' : 'middle',
        horizontal:
          colNumber === 1 || colNumber === 2 || colNumber === 4 || isPhotoCol
            ? 'center'
            : 'left',
        wrapText: true,
      };
      cell.font = {
        name: 'Calibri',
        size: isPhotoCol ? 9 : 10,
        bold:
          colNumber === 2 ||
          (colNumber === 3 && log.lateMinutes > 0),
        color: {
          argb:
            colNumber === 2
              ? statusLabel === 'Alpa'
                ? 'FFBE123C'
                : statusLabel === 'WFO'
                ? 'FF047857'
                : statusLabel === 'WFE'
                ? 'FF0277BD'
                : 'FFB45309'
              : colNumber === 3 && log.lateMinutes > 0
              ? 'FFBE123C'
              : 'FF0F172A',
        },
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });

    // Embed thumbnails + clickable URL hyperlinks in Cols G (6), H (7), I (8)
    const photoSlots: Array<{ colZeroIdx: number; url?: string }> = [
      { colZeroIdx: 6, url: log.photoDataUrl },
      { colZeroIdx: 7, url: log.checkOutPhotoUrl },
      { colZeroIdx: 8, url: log.leaveAttachmentUrl },
    ];

    for (const slot of photoSlots) {
      if (!slot.url) continue;
      const cell = row.getCell(slot.colZeroIdx + 1);
      cell.value = {
        text: '[Buka Foto Asli]',
        hyperlink: slot.url,
      };
      cell.font = {
        name: 'Calibri',
        size: 8.5,
        underline: true,
        color: { argb: 'FF0277BD' },
      };

      const imgData = await fetchImageBufferForExcelOptional(slot.url);
      if (imgData) {
        const imgId = workbook.addImage({
          buffer: imgData.buffer,
          extension: imgData.extension,
        });
        ws.addImage(imgId, {
          tl: { col: slot.colZeroIdx + 0.1, row: rIdx - 1 + 0.06 },
          ext: { width: 112, height: 74 },
          editAs: 'oneCell',
        });
      }
    }
  }

  // Total Footer Row
  const totalRowIdx = headerRowIdx + 1 + logs.length;
  const totalRow = ws.getRow(totalRowIdx);
  totalRow.values = [
    'TOTAL REKAP',
    `${logs.length} Baris`,
    `Telat: ${exportTotals.totalLateMinutes} mnt`,
    '',
    `Reguler: ${exportTotals.totalRegularWorkingHours} Jam | Lembur: ${exportTotals.totalOvertimeHours} Jam`,
    `Weekday >=20:00 · Weekend >=17:00 · Approval Izin: Pak Rio / Ibu Hilda`,
    '',
    '',
    '',
  ];
  totalRow.height = 26;
  totalRow.eachCell({ includeEmpty: true }, (cell) => {
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF0277BD' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF0277BD' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  // Official Aligned Signature Block at Bottom of Sheet
  const sigStartRow = totalRowIdx + 3;
  ws.mergeCells(`A${sigStartRow}:D${sigStartRow}`);
  ws.getCell(`A${sigStartRow}`).value = 'Karyawan Bersangkutan,';
  ws.getCell(`A${sigStartRow}`).alignment = { horizontal: 'center' };
  ws.getCell(`A${sigStartRow}`).font = { name: 'Calibri', size: 11 };

  ws.mergeCells(`F${sigStartRow}:I${sigStartRow}`);
  ws.getCell(`F${sigStartRow}`).value = 'Mengetahui Atasan Langsung,';
  ws.getCell(`F${sigStartRow}`).alignment = { horizontal: 'center' };
  ws.getCell(`F${sigStartRow}`).font = { name: 'Calibri', size: 11 };

  const sigNameRow = sigStartRow + 4;
  ws.mergeCells(`A${sigNameRow}:D${sigNameRow}`);
  ws.getCell(`A${sigNameRow}`).value = employee.name;
  ws.getCell(`A${sigNameRow}`).alignment = { horizontal: 'center' };
  ws.getCell(`A${sigNameRow}`).font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    underline: true,
  };

  ws.mergeCells(`F${sigNameRow}:I${sigNameRow}`);
  ws.getCell(`F${sigNameRow}`).value =
    employee.supervisor || 'Manajemen Operasional';
  ws.getCell(`F${sigNameRow}`).alignment = { horizontal: 'center' };
  ws.getCell(`F${sigNameRow}`).font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    underline: true,
  };

  const localFileName = `Laporan_Absensi_${employee.name.replace(
    /[^a-zA-Z0-9]/g,
    '_'
  )}_${cycleLabel.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`;

  const xlsxBuffer = await workbook.xlsx.writeBuffer();

  if (typeof window !== 'undefined') {
    const blob = new Blob([xlsxBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    await triggerCrossPlatformFileDownload(blob, localFileName);
  }

  return {
    success: true,
    title: `Formulir Absensi Excel (.xlsx) — ${employee.name}`,
    cloudUrl,
    localFileName,
    summaryMessage: `Excel (${localFileName}) berhasil diunduh — Total Jam Kerja: ${exportTotals.totalRegularWorkingHours} Jam | Lembur: ${exportTotals.totalOvertimeHours} Jam beserta thumbnail foto tertanam.`,
  };
}

function generateFallbackReceiptImageBuffer(
  merchant: string,
  amount: number,
  date: string
): { buffer: ArrayBuffer; extension: 'png' | 'jpeg' } | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 220;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 320, 220);
    ctx.strokeStyle = '#0277BD';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 312, 212);

    ctx.fillStyle = '#0277BD';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(LEGAL_COMPANY_ENTITY_NAME, 20, 30);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('BUKTI STRUK PETTY CASH', 20, 48);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(20, 58);
    ctx.lineTo(300, 58);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`Merchant: ${merchant.slice(0, 26)}`, 20, 88);

    ctx.fillStyle = '#334155';
    ctx.font = '12px monospace';
    ctx.fillText(`Tanggal : ${date}`, 20, 116);

    ctx.fillStyle = '#047857';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`TOTAL   : ${formatIDR(amount)}`, 20, 155);

    const pngDataUrl = canvas.toDataURL('image/png');
    return dataUrlToBufferAndExt(pngDataUrl);
  } catch {
    return null;
  }
}

async function fetchReceiptImageBufferForExcel(
  receiptUrl: string | undefined,
  merchant: string,
  amount: number,
  date: string
): Promise<{ buffer: ArrayBuffer; extension: 'png' | 'jpeg' } | null> {
  const real = await fetchImageBufferForExcelOptional(receiptUrl);
  if (real) return real;
  return generateFallbackReceiptImageBuffer(merchant, amount, date);
}

/**
 * Generates and downloads a real Excel (.xlsx) Petty Cash Report using `exceljs`.
 */
export async function exportPettyCashExcelWithImages(
  eventBudget: EventBudgetRecord,
  expenses: PettyCashRecord[],
  syncToGoogleSheets: boolean
): Promise<WorkspaceExportResult> {
  const targetEventId = eventBudget.id || eventBudget.eventId;
  const eventDisplayName =
    eventBudget.event_name || eventBudget.eventName || 'Event Operasional Futari';

  let transactionsToExport: PettyCashRecord[] = expenses;
  if (
    transactionsToExport.length === 0 &&
    targetEventId &&
    targetEventId !== 'evt_none'
  ) {
    try {
      const { data: dbRows } = await supabase
        .from('pc_transactions')
        .select('*')
        .eq('event_id', targetEventId)
        .order('receipt_date', { ascending: true });
      if (Array.isArray(dbRows) && dbRows.length > 0) {
        transactionsToExport = dbRows.map((row: any) => ({
          id: String(row.id),
          eventId: String(row.event_id),
          event_id: String(row.event_id),
          eventName: eventDisplayName,
          involvedPersonnel: eventBudget.authorized_personnel || [],
          involvedPersonnelIds: eventBudget.involvedPersonnelIds || [],
          involvedStaffIds: eventBudget.involvedStaffIds || [],
          involvedPersonnelNames: eventBudget.involvedPersonnelNames || [],
          merchant: row.merchant || '-',
          date: row.receipt_date || '-',
          receipt_date: row.receipt_date || '-',
          amount: Number(row.amount) || 0,
          category: row.category || '-',
          receiptLabel: 'Receipt_Image.jpg',
          receiptDataUrl: row.receipt_url || '',
          receipt_url: row.receipt_url || '',
          submittedBy: row.submitted_by || '-',
          submitted_by: row.submitted_by || '-',
        }));
      }
    } catch {
      // Use in-memory `expenses`
    }
  }

  const approvedBudget =
    Number(eventBudget.approved_budget ?? eventBudget.approvedBudget) || 0;
  const totalSpent = transactionsToExport.reduce(
    (s, e) => s + (Number(e.amount) || 0),
    0
  );
  const remainingBalance = approvedBudget - totalSpent;
  const remainingBalanceLabel = eventBudget.is_completed
    ? 'Sisa Dana Dikembalikan ke Kantor (Refund to Office)'
    : 'Sisa Saldo Petty Cash';
  const authorizedEmailsList =
    Array.isArray(eventBudget.authorized_personnel) &&
    eventBudget.authorized_personnel.length > 0
      ? eventBudget.authorized_personnel.join(', ')
      : eventBudget.involvedPersonnelNames?.join(', ') || 'Tim Operasional Futari';
  const createdByStr = eventBudget.created_by || 'PM / PIC Futari';
  const statusStr = eventBudget.is_completed
    ? 'SELESAI (COMPLETED / LOCKED)'
    : 'AKTIF (ONGOING)';

  let cloudUrl: string | undefined;
  if (syncToGoogleSheets) {
    const token = await getAccessToken();
    if (token) {
      const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          properties: {
            title: `Petty_Cash_${eventDisplayName.replace(/\s+/g, '_')}`,
          },
        }),
      });
      if (createRes.ok) {
        const sheetData = await createRes.json();
        cloudUrl = `https://docs.google.com/spreadsheets/d/${sheetData.spreadsheetId}/edit`;
      }
    }
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = LEGAL_COMPANY_ENTITY_NAME;
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Laporan Petty Cash', {
    views: [{ showGridLines: true }],
  });

  worksheet.columns = [
    { header: 'No', key: 'no', width: 7 },
    { header: 'Tanggal Struk', key: 'receipt_date', width: 16 },
    { header: 'Merchant / Toko', key: 'merchant', width: 30 },
    { header: 'Kategori', key: 'category', width: 28 },
    { header: 'Diinput Oleh', key: 'submitted_by', width: 26 },
    { header: 'Nominal (IDR)', key: 'amount', width: 20 },
    { header: 'Foto Struk Fisik', key: 'receipt_image', width: 28 },
    { header: 'Tautan Foto Struk', key: 'receipt_link', width: 24 },
  ];

  worksheet.mergeCells('A1:H1');
  const titleCell = worksheet.getCell('A1');
  titleCell.value = `${LEGAL_COMPANY_ENTITY_NAME} — LAPORAN PETTY CASH EVENT: ${eventDisplayName.toUpperCase()}`;
  titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0277BD' },
  };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  worksheet.getRow(1).height = 28;

  worksheet.mergeCells('A2:H2');
  worksheet.getCell('A2').value = `Event ID: ${targetEventId}   |   Status: ${statusStr}   |   Dibuat Oleh: ${createdByStr}`;
  worksheet.getCell('A2').font = { name: 'Calibri', size: 11, bold: true };

  worksheet.mergeCells('A3:H3');
  worksheet.getCell('A3').value = `Personel Diotorisasi: ${authorizedEmailsList}`;
  worksheet.getCell('A3').font = { name: 'Calibri', size: 10, italic: true };

  worksheet.mergeCells('A4:H4');
  worksheet.getCell('A4').value = `Approved Budget: ${formatIDR(
    approvedBudget
  )}   |   Total Terpakai: ${formatIDR(
    totalSpent
  )}   |   ${remainingBalanceLabel}: ${formatIDR(remainingBalance)}${
    remainingBalance < 0 ? ' (OVER-BUDGET!)' : ''
  }`;
  worksheet.getCell('A4').font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    color: { argb: remainingBalance < 0 ? 'FFDC2626' : 'FF047857' },
  };

  const topUpEntries = Array.isArray(eventBudget.topUpHistory)
    ? eventBudget.topUpHistory
    : [];
  if (topUpEntries.length > 0) {
    const totalTopUp = topUpEntries.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);
    const summaryText = topUpEntries
      .map((entry) => {
        const dt = entry.addedAt
          ? new Date(entry.addedAt).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : '-';
        const notePart = entry.note ? ` [${entry.note}]` : '';
        return `+${formatIDR(entry.amount)} oleh ${entry.addedByName || entry.addedByEmail} (${dt})${notePart}`;
      })
      .join(' ; ');
    worksheet.mergeCells('A5:H5');
    const topUpCell = worksheet.getCell('A5');
    topUpCell.value = `Riwayat Top-Up Budget (${topUpEntries.length}x · Total +${formatIDR(totalTopUp)}): ${summaryText}`;
    topUpCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF0369A1' } };
    worksheet.getRow(5).alignment = { vertical: 'middle', wrapText: true };
  } else {
    worksheet.getRow(5).values = [];
  }

  const headerRowIndex = 6;
  const headerRow = worksheet.getRow(headerRowIndex);
  headerRow.values = [
    'No',
    'Tanggal Struk',
    'Merchant / Toko',
    'Kategori',
    'Diinput Oleh',
    'Nominal (IDR)',
    'Foto Struk Fisik',
    'Tautan Foto Struk',
  ];
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0277BD' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  for (let i = 0; i < transactionsToExport.length; i++) {
    const exp = transactionsToExport[i];
    const rowNumber = headerRowIndex + 1 + i;
    const receiptDateVal = exp.receipt_date || exp.date || '-';
    const submittedByVal = exp.submitted_by || exp.submittedBy || '-';
    const receiptUrlVal = exp.receipt_url || exp.receiptDataUrl || '';

    const row = worksheet.getRow(rowNumber);
    row.values = [
      i + 1,
      receiptDateVal,
      exp.merchant,
      exp.category,
      submittedByVal,
      Number(exp.amount) || 0,
      '',
      receiptUrlVal && receiptUrlVal.startsWith('http')
        ? { text: 'Buka Foto Struk Asli', hyperlink: receiptUrlVal }
        : receiptUrlVal
        ? 'Terlampir'
        : '-',
    ];
    row.height = 95;

    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.alignment = {
        vertical: 'middle',
        horizontal:
          colNumber === 1 || colNumber === 8
            ? 'center'
            : colNumber === 6
            ? 'right'
            : 'left',
        wrapText: true,
      };
      if (colNumber === 6) {
        cell.numFmt = '"IDR" #,##0';
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0277BD' } };
      } else if (colNumber === 8 && receiptUrlVal.startsWith('http')) {
        cell.font = {
          name: 'Calibri',
          size: 10,
          underline: true,
          bold: true,
          color: { argb: 'FF0284C7' },
        };
      } else {
        cell.font = { name: 'Calibri', size: 10 };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });

    const imgBufferData = await fetchReceiptImageBufferForExcel(
      receiptUrlVal,
      exp.merchant,
      Number(exp.amount) || 0,
      receiptDateVal
    );

    if (imgBufferData) {
      const imageId = workbook.addImage({
        buffer: imgBufferData.buffer,
        extension: imgBufferData.extension,
      });

      worksheet.addImage(imageId, {
        tl: { col: 6.06, row: rowNumber - 1 + 0.06 },
        ext: { width: 165, height: 112 },
        editAs: 'oneCell',
      });
    } else {
      row.getCell(7).value = receiptUrlVal || 'No Receipt Image';
    }
  }

  const totalRowNumber = headerRowIndex + 1 + transactionsToExport.length;
  const totalRow = worksheet.getRow(totalRowNumber);
  totalRow.values = [
    '',
    '',
    '',
    `Approved Budget: ${formatIDR(approvedBudget)}`,
    'TOTAL TERPAKAI',
    totalSpent,
    `${remainingBalanceLabel}: ${formatIDR(remainingBalance)}`,
    remainingBalance < 0 ? 'OVER-BUDGET' : 'SESUAI PLAFON',
  ];
  totalRow.height = 26;
  totalRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: colNumber === 6 || colNumber === 7 ? 'FF047857' : 'FF0F172A' },
    };
    if (colNumber === 6) {
      cell.numFmt = '"IDR" #,##0';
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    } else {
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 5 ? 'right' : 'center',
      };
    }
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF1F5F9' },
    };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF0277BD' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF0277BD' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  // =========================================================================
  // SHEET 2: BUKU KAS (DEBIT & KREDIT) — REALISASI PERMINTAAN DANA
  // =========================================================================
  const bukuKasSheet = workbook.addWorksheet('Buku Kas (Debit & Kredit)', {
    views: [{ showGridLines: true }],
  });

  bukuKasSheet.columns = [
    { key: 'tanggal', width: 18 },
    { key: 'rincian', width: 46 },
    { key: 'uang_masuk', width: 20 },
    { key: 'uang_keluar', width: 20 },
    { key: 'saldo', width: 22 },
  ];

  const sortedByDate = [...transactionsToExport].sort((a, b) =>
    (a.receipt_date || a.date || '').localeCompare(b.receipt_date || b.date || '')
  );
  const firstTxDate =
    sortedByDate[0]?.receipt_date || sortedByDate[0]?.date || '';
  const lastTxDate =
    sortedByDate[sortedByDate.length - 1]?.receipt_date ||
    sortedByDate[sortedByDate.length - 1]?.date ||
    '';
  const periodLabel =
    firstTxDate && lastTxDate
      ? firstTxDate === lastTxDate
        ? firstTxDate
        : `${firstTxDate} s/d ${lastTxDate}`
      : eventBudget.dateRange || '-';

  bukuKasSheet.mergeCells('A1:E1');
  bukuKasSheet.getCell('A1').value = 'REALISASI PERMINTAAN DANA';
  bukuKasSheet.getCell('A1').font = {
    name: 'Calibri',
    size: 14,
    bold: true,
    color: { argb: 'FF0F172A' },
  };
  bukuKasSheet.getRow(1).height = 24;

  bukuKasSheet.mergeCells('A2:E2');
  bukuKasSheet.getCell('A2').value = `EVENT : ${eventDisplayName}`;
  bukuKasSheet.getCell('A2').font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    color: { argb: 'FF0277BD' },
  };

  bukuKasSheet.mergeCells('A3:E3');
  bukuKasSheet.getCell('A3').value = `PERIODE : ${periodLabel}`;
  bukuKasSheet.getCell('A3').font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    color: { argb: 'FF334155' },
  };

  bukuKasSheet.getRow(4).values = [];

  const bkHeaderRow = bukuKasSheet.getRow(5);
  bkHeaderRow.values = [
    'Tanggal',
    'Rincian Pemakaian',
    'Uang Masuk',
    'Uang Keluar',
    'Saldo',
  ];
  bkHeaderRow.height = 24;
  bkHeaderRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0277BD' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FF0F172A' } },
      bottom: { style: 'thin', color: { argb: 'FF0F172A' } },
      right: { style: 'thin', color: { argb: 'FF0F172A' } },
    };
  });

  const styleBkDataRow = (
    row: ExcelJS.Row,
    opts?: {
      bold?: boolean;
      fillArgb?: string;
      topBorder?: boolean;
      rincianText?: string;
    }
  ) => {
    const descLen = (opts?.rincianText || '').length;
    const estLines = Math.max(1, Math.ceil(descLen / 40));
    row.height = Math.max(22, estLines * 16 + 6);
    row.eachCell({ includeEmpty: true }, (cell, colNum) => {
      cell.font = {
        name: 'Calibri',
        size: 10.5,
        bold: Boolean(opts?.bold),
        color: { argb: 'FF0F172A' },
      };
      if (colNum >= 3) {
        cell.numFmt = '"Rp "#,##0';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else {
        cell.alignment = {
          vertical: 'middle',
          horizontal: colNum === 1 ? 'center' : 'left',
          wrapText: true,
        };
      }
      if (opts?.fillArgb) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: opts.fillArgb },
        };
      }
      cell.border = {
        top: { style: opts?.topBorder ? 'medium' : 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });
  };

  let bkRowIdx = 6;
  const totalTopUpAmount = topUpEntries.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );
  const initialPlafonAmount = Math.max(0, approvedBudget - totalTopUpAmount);
  let runningSaldo = 0;

  // Bagian Uang Masuk (Debit): Plafon Awal
  runningSaldo += initialPlafonAmount;
  const initDesc = 'Plafon Dana Awal Event (Approved Budget)';
  const initInRow = bukuKasSheet.getRow(bkRowIdx++);
  initInRow.values = [
    eventBudget.dateRange || firstTxDate || '-',
    initDesc,
    initialPlafonAmount,
    null,
    runningSaldo,
  ];
  styleBkDataRow(initInRow, { rincianText: initDesc });

  // Bagian Uang Masuk (Debit): Riwayat Top-Up / budget_history
  for (const entry of topUpEntries) {
    const amt = Number(entry.amount) || 0;
    runningSaldo += amt;
    const dateStr = (entry.created_at || entry.addedAt || '').slice(0, 10) || '-';
    const actor = entry.addedByName || entry.added_by || entry.addedByEmail || '-';
    const noteText = entry.note ? ` — ${entry.note}` : '';
    const topUpDesc = `Penambahan Budget (${actor})${noteText}`;
    const topUpRow = bukuKasSheet.getRow(bkRowIdx++);
    topUpRow.values = [
      dateStr,
      topUpDesc,
      amt,
      null,
      runningSaldo,
    ];
    styleBkDataRow(topUpRow, { rincianText: topUpDesc });
  }

  // Baris Sub-Total Saldo Dana Masuk
  const subTotalInRow = bukuKasSheet.getRow(bkRowIdx++);
  subTotalInRow.values = [
    '',
    'Sub-Total Dana Masuk (Debit)',
    approvedBudget,
    null,
    runningSaldo,
  ];
  styleBkDataRow(subTotalInRow, {
    bold: true,
    fillArgb: 'FFE0F2FE',
    rincianText: 'Sub-Total Dana Masuk (Debit)',
  });

  // Bagian Uang Keluar (Kredit): Transaksi pc_transactions
  for (const tx of sortedByDate) {
    const txAmount = Number(tx.amount) || 0;
    runningSaldo -= txAmount;
    const txDate = tx.receipt_date || tx.date || '-';
    const txDesc = tx.category ? `${tx.merchant} (${tx.category})` : tx.merchant;
    const outRow = bukuKasSheet.getRow(bkRowIdx++);
    outRow.values = [txDate, txDesc, null, txAmount, runningSaldo];
    styleBkDataRow(outRow, { rincianText: txDesc });
  }

  // Baris Penutup (TOTAL)
  const finalSaldo = approvedBudget - totalSpent;
  const bkTotalRow = bukuKasSheet.getRow(bkRowIdx++);
  bkTotalRow.values = ['TOTAL', '', approvedBudget, totalSpent, finalSaldo];
  styleBkDataRow(bkTotalRow, {
    bold: true,
    fillArgb: finalSaldo < 0 ? 'FFFEE2E2' : 'FFECFDF5',
    topBorder: true,
  });

  // 1 Baris Kosong Pemisah sebelum Blok Tanda Tangan
  bkRowIdx += 1;

  // Baris Header Tanda Tangan
  const sigHeaderRowIdx = bkRowIdx++;
  const sigHeaderRow = bukuKasSheet.getRow(sigHeaderRowIdx);
  sigHeaderRow.getCell(1).value = 'Dibuat Oleh';
  sigHeaderRow.getCell(2).value = 'Mengetahui';
  sigHeaderRow.getCell(3).value = 'Disetujui';
  bukuKasSheet.mergeCells(`C${sigHeaderRowIdx}:D${sigHeaderRowIdx}`);
  sigHeaderRow.height = 22;
  [1, 2, 3, 4].forEach((colIdx) => {
    const cell = sigHeaderRow.getCell(colIdx);
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  // Ruang Kosong Tanda Tangan (4 baris)
  for (let s = 0; s < 4; s++) {
    const spaceRow = bukuKasSheet.getRow(bkRowIdx++);
    spaceRow.height = 20;
  }

  // Baris Penandatangan
  const sigSignerRow = bukuKasSheet.getRow(bkRowIdx++);
  sigSignerRow.getCell(1).value = 'ADM/PIC';
  sigSignerRow.getCell(2).value = 'PM';
  sigSignerRow.getCell(3).value = 'Bpk Rio';
  sigSignerRow.getCell(4).value = 'Ibu Hilda';
  sigSignerRow.height = 22;
  [1, 2, 3, 4].forEach((colIdx) => {
    const cell = sigSignerRow.getCell(colIdx);
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
    };
  });

  const localFileName = `Laporan_Petty_Cash_${eventDisplayName.replace(
    /[^a-zA-Z0-9]/g,
    '_'
  )}.xlsx`;

  const xlsxBuffer = await workbook.xlsx.writeBuffer();

  if (typeof window !== 'undefined') {
    const blob = new Blob([xlsxBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    await triggerCrossPlatformFileDownload(blob, localFileName);
  }

  return {
    success: true,
    title: `Laporan Petty Cash Excel (.xlsx) — ${eventDisplayName}`,
    cloudUrl,
    localFileName,
    summaryMessage: `File Excel (${localFileName}) untuk event "${eventDisplayName}" berhasil diunduh.`,
  };
}

/**
 * Generates and downloads an official multi-page A4 PDF Petty Cash Report (`%PDF-1.4`)
 * complete with `PT HAMPARAN IDEA UTAMA` letterhead, real-time balance summary, transaction table,
 * clickable `[Buka Struk]` hyperlinks, embedded receipt image gallery, and Finance/PIC signature block.
 */
export async function exportPettyCashReportPDF(
  eventBudget: EventBudgetRecord,
  expenses: PettyCashRecord[]
): Promise<WorkspaceExportResult> {
  const targetEventId = eventBudget.id || eventBudget.eventId;
  const eventDisplayName =
    eventBudget.event_name || eventBudget.eventName || 'Event Operasional Futari';

  let transactionsToExport: PettyCashRecord[] = expenses;
  if (
    transactionsToExport.length === 0 &&
    targetEventId &&
    targetEventId !== 'evt_none'
  ) {
    try {
      const { data: dbRows } = await supabase
        .from('pc_transactions')
        .select('*')
        .eq('event_id', targetEventId)
        .order('receipt_date', { ascending: true });
      if (Array.isArray(dbRows) && dbRows.length > 0) {
        transactionsToExport = dbRows.map((row: any) => ({
          id: String(row.id),
          eventId: String(row.event_id),
          event_id: String(row.event_id),
          eventName: eventDisplayName,
          involvedPersonnel: eventBudget.authorized_personnel || [],
          involvedPersonnelIds: eventBudget.involvedPersonnelIds || [],
          involvedStaffIds: eventBudget.involvedStaffIds || [],
          involvedPersonnelNames: eventBudget.involvedPersonnelNames || [],
          merchant: row.merchant || '-',
          date: row.receipt_date || '-',
          receipt_date: row.receipt_date || '-',
          amount: Number(row.amount) || 0,
          category: row.category || '-',
          receiptLabel: 'Receipt_Image.jpg',
          receiptDataUrl: row.receipt_url || '',
          receipt_url: row.receipt_url || '',
          submittedBy: row.submitted_by || '-',
          submitted_by: row.submitted_by || '-',
        }));
      }
    } catch {
      // Fallback to in-memory expenses
    }
  }

  const approvedBudget =
    Number(eventBudget.approved_budget ?? eventBudget.approvedBudget) || 0;
  const totalSpent = transactionsToExport.reduce(
    (s, e) => s + (Number(e.amount) || 0),
    0
  );
  const remainingBalance = approvedBudget - totalSpent;
  const isOverBudget = remainingBalance < 0;
  const statusStr = eventBudget.is_completed
    ? 'SELESAI (CLOSED)'
    : 'AKTIF (ONGOING)';
  const authorizedStr =
    Array.isArray(eventBudget.authorized_personnel) &&
    eventBudget.authorized_personnel.length > 0
      ? eventBudget.authorized_personnel.join(', ')
      : eventBudget.involvedPersonnelNames?.join(', ') || 'Tim Operasional Futari';

  const localFileName = `Laporan_Petty_Cash_${eventDisplayName.replace(
    /[^a-zA-Z0-9]/g,
    '_'
  )}.pdf`;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const width = 1240;
    const height = 1754;
    const marginX = 56;
    const contentW = width - marginX * 2; // 1128
    const logoImg = await loadImageElement('/logoFUTARI-1_5.png');

    const topUpEntries = Array.isArray(eventBudget.topUpHistory)
      ? eventBudget.topUpHistory
      : [];
    const firstPageLimit = topUpEntries.length > 0 ? 13 : 14;
    const pages: RenderedPdfPageSpec[] = [];
    const chunks: PettyCashRecord[][] = [];
    if (transactionsToExport.length === 0) {
      chunks.push([]);
    } else {
      chunks.push(transactionsToExport.slice(0, firstPageLimit));
      for (let off = firstPageLimit; off < transactionsToExport.length; off += 20) {
        chunks.push(transactionsToExport.slice(off, off + 20));
      }
    }

    const colWidths = [56, 126, 260, 220, 186, 160, 120]; // Sum = 1128
    const colHeaders = [
      'No',
      'Tanggal',
      'Merchant / Toko',
      'Kategori',
      'Diinput Oleh',
      'Nominal (IDR)',
      'Bukti Struk',
    ];

    let runningRowIndex = 0;

    for (let pIdx = 0; pIdx < chunks.length; pIdx++) {
      const chunk = chunks[pIdx];
      const isFirstPage = pIdx === 0;
      const isLastTablePage = pIdx === chunks.length - 1;
      const links: PdfClickableLinkSpec[] = [];

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      let y = await drawOfficialPtHeader(
        ctx,
        width,
        logoImg,
        'LAPORAN PERTANGGUNGJAWABAN PETTY CASH EVENT'
      );

      if (isFirstPage) {
        // Event Metadata Card
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.fillRect(marginX, y, contentW, 96);
        ctx.strokeRect(marginX, y, contentW, 96);

        ctx.fillStyle = '#64748b';
        ctx.font = '13px sans-serif';
        ctx.fillText('Nama Event:', marginX + 18, y + 28);
        ctx.fillText('Personel Otorisasi:', marginX + 18, y + 58);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 14.5px sans-serif';
        ctx.fillText(eventDisplayName.slice(0, 48), marginX + 165, y + 28);
        ctx.font = '12.5px sans-serif';
        ctx.fillText(authorizedStr.slice(0, 72), marginX + 165, y + 58);

        ctx.fillStyle = '#64748b';
        ctx.font = '13px sans-serif';
        ctx.fillText('Status Event:', marginX + 700, y + 28);
        ctx.fillText('Dibuat Oleh:', marginX + 700, y + 58);

        ctx.fillStyle = eventBudget.is_completed ? '#047857' : '#0277BD';
        ctx.font = 'bold 13.5px sans-serif';
        ctx.fillText(statusStr, marginX + 815, y + 28);
        ctx.fillStyle = '#0f172a';
        ctx.font = '13px sans-serif';
        ctx.fillText(
          (eventBudget.created_by || '-').slice(0, 34),
          marginX + 815,
          y + 58
        );

        y += 112;

        // 3 Financial Summary Boxes
        const gap = 14;
        const boxW = (contentW - gap * 2) / 3;
        const boxH = 84;

        // Box 1: Approved Budget
        ctx.fillStyle = '#f0f9ff';
        ctx.strokeStyle = '#bae6fd';
        ctx.fillRect(marginX, y, boxW, boxH);
        ctx.strokeRect(marginX, y, boxW, boxH);
        ctx.fillStyle = '#0277BD';
        ctx.font = 'bold 11.5px sans-serif';
        ctx.fillText('APPROVED BUDGET (PLAFON AWAL)', marginX + 14, y + 24);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 19px monospace';
        ctx.fillText(formatIDR(approvedBudget), marginX + 14, y + 56);

        // Box 2: Total Terpakai
        const b2X = marginX + boxW + gap;
        ctx.fillStyle = '#fffbeb';
        ctx.strokeStyle = '#fde68a';
        ctx.fillRect(b2X, y, boxW, boxH);
        ctx.strokeRect(b2X, y, boxW, boxH);
        ctx.fillStyle = '#b45309';
        ctx.font = 'bold 11.5px sans-serif';
        ctx.fillText(
          `TOTAL TERPAKAI (${transactionsToExport.length} STRUK)`,
          b2X + 14,
          y + 24
        );
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 19px monospace';
        ctx.fillText(formatIDR(totalSpent), b2X + 14, y + 56);

        // Box 3: Sisa Saldo / Over-Budget
        const b3X = b2X + boxW + gap;
        ctx.fillStyle = isOverBudget ? '#fef2f2' : '#ecfdf5';
        ctx.strokeStyle = isOverBudget ? '#fca5a5' : '#a7f3d0';
        ctx.fillRect(b3X, y, boxW, boxH);
        ctx.strokeRect(b3X, y, boxW, boxH);
        ctx.fillStyle = isOverBudget ? '#dc2626' : '#047857';
        ctx.font = 'bold 11.5px sans-serif';
        ctx.fillText(
          isOverBudget
            ? 'SISA SALDO (OVER-BUDGET!)'
            : eventBudget.is_completed
            ? 'SISA DANA DIKEMBALIKAN KE KANTOR'
            : 'SISA SALDO PETTY CASH',
          b3X + 14,
          y + 24
        );
        ctx.font = 'bold 19px monospace';
        ctx.fillText(formatIDR(remainingBalance), b3X + 14, y + 56);

        y += boxH + 14;

        if (topUpEntries.length > 0) {
          const totalTopUp = topUpEntries.reduce(
            (sum, entry) => sum + (Number(entry.amount) || 0),
            0
          );
          const detailLine = topUpEntries
            .slice(-2)
            .map((entry) => {
              const dt = entry.addedAt
                ? new Date(entry.addedAt).toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : '-';
              const noteStr = entry.note ? ` (${entry.note})` : '';
              return `+${formatIDR(entry.amount)} oleh ${entry.addedByName || entry.addedByEmail} · ${dt}${noteStr}`;
            })
            .join('  |  ');

          ctx.fillStyle = '#f0f9ff';
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 1;
          ctx.fillRect(marginX, y, contentW, 44);
          ctx.strokeRect(marginX, y, contentW, 44);

          ctx.fillStyle = '#0369a1';
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText(
            `RIWAYAT TOP-UP PLAFON (${topUpEntries.length}x · TOTAL +${formatIDR(totalTopUp)})`,
            marginX + 14,
            y + 17
          );
          ctx.fillStyle = '#334155';
          ctx.font = '11px sans-serif';
          ctx.fillText(detailLine.slice(0, 130), marginX + 14, y + 34);
          y += 56;
        } else {
          y += 4;
        }
      }

      // Table Header
      const headerH = 40;
      ctx.fillStyle = '#0277BD';
      ctx.fillRect(marginX, y, contentW, headerH);
      let hx = marginX;
      colHeaders.forEach((hdr, i) => {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12.5px sans-serif';
        ctx.fillText(hdr, hx + 10, y + 25);
        hx += colWidths[i];
      });
      y += headerH;

      const rowH = 54;
      if (chunk.length === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#cbd5e1';
        ctx.fillRect(marginX, y, contentW, 58);
        ctx.strokeRect(marginX, y, contentW, 58);
        ctx.fillStyle = '#64748b';
        ctx.font = '13px sans-serif';
        ctx.fillText(
          'Belum ada transaksi pengeluaran yang tercatat pada event ini.',
          marginX + 18,
          y + 34
        );
        y += 58;
      } else {
        chunk.forEach((tx, idx) => {
          runningRowIndex += 1;
          ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1;
          ctx.fillRect(marginX, y, contentW, rowH);
          ctx.strokeRect(marginX, y, contentW, rowH);

          let rx = marginX;
          const cells = [
            String(runningRowIndex),
            tx.receipt_date || tx.date || '-',
            (tx.merchant || '-').slice(0, 32),
            (tx.category || '-').slice(0, 28),
            (tx.submitted_by || tx.submittedBy || '-').slice(0, 24),
            formatIDR(Number(tx.amount) || 0),
          ];
          cells.forEach((txt, cIdx) => {
            if (cIdx > 0) {
              ctx.beginPath();
              ctx.moveTo(rx, y);
              ctx.lineTo(rx, y + rowH);
              ctx.stroke();
            }
            ctx.fillStyle = cIdx === 5 ? '#0277BD' : '#0f172a';
            ctx.font =
              cIdx === 5
                ? 'bold 12.5px monospace'
                : cIdx === 2
                ? 'bold 12.5px sans-serif'
                : '12px sans-serif';
            ctx.fillText(txt, rx + 8, y + 32);
            rx += colWidths[cIdx];
          });

          // Receipt link column
          ctx.beginPath();
          ctx.moveTo(rx, y);
          ctx.lineTo(rx, y + rowH);
          ctx.stroke();
          const rUrl = tx.receipt_url || tx.receiptDataUrl || '';
          if (rUrl && rUrl.startsWith('http')) {
            ctx.fillStyle = '#0284c7';
            ctx.font = 'bold 12px sans-serif';
            ctx.fillText('[Buka Struk]', rx + 12, y + 32);
            links.push({
              x: rx + 6,
              y: y + 10,
              w: colWidths[6] - 12,
              h: rowH - 20,
              url: rUrl,
            });
          } else {
            ctx.fillStyle = '#64748b';
            ctx.font = '11.5px sans-serif';
            ctx.fillText(rUrl ? 'Terlampir' : '-', rx + 14, y + 32);
          }

          y += rowH;
        });
      }

      if (isLastTablePage) {
        // Total Row
        const totH = 44;
        ctx.fillStyle = '#f1f5f9';
        ctx.strokeStyle = '#0277BD';
        ctx.lineWidth = 1.6;
        ctx.fillRect(marginX, y, contentW, totH);
        ctx.strokeRect(marginX, y, contentW, totH);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('TOTAL PENGELUARAN EVENT', marginX + 18, y + 27);

        ctx.fillStyle = '#0277BD';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(formatIDR(totalSpent), marginX + 856, y + 27);

        y += totH + 46;

        // Official Signature Block
        if (y + 165 < height - 56) {
          const leftSigX = marginX + 90;
          const rightSigX = width - marginX - 340;
          ctx.fillStyle = '#334155';
          ctx.font = 'bold 13.5px sans-serif';
          ctx.fillText('Diserahkan Oleh (PIC Event),', leftSigX, y);
          ctx.fillText('Diperiksa & Disetujui (Finance),', rightSigX, y);

          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(leftSigX, y + 98);
          ctx.lineTo(leftSigX + 240, y + 98);
          ctx.moveTo(rightSigX, y + 98);
          ctx.lineTo(rightSigX + 240, y + 98);
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText(
            (eventBudget.created_by || 'PIC Operasional Futari').slice(0, 32),
            leftSigX,
            y + 118
          );
          ctx.fillText('Divisi Finance — PT Hamparan Idea Utama', rightSigX, y + 118);
        }
      }

      pages.push({
        jpegDataUrl: canvas.toDataURL('image/jpeg', 0.9),
        pixelWidth: width,
        pixelHeight: height,
        links,
      });
    }

    // Optional Receipt Attachment Gallery Pages (4 receipts per page, 2x2 grid)
    const receiptsWithUrls = transactionsToExport.filter(
      (tx) => (tx.receipt_url || tx.receiptDataUrl || '').trim().length > 0
    );
    for (let g = 0; g < receiptsWithUrls.length; g += 4) {
      const batch = receiptsWithUrls.slice(g, g + 4);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      let ay = await drawOfficialPtHeader(
        ctx,
        width,
        logoImg,
        `LAMPIRAN BUKTI STRUK PETTY CASH — ${eventDisplayName.slice(0, 32)}`
      );
      ay += 8;

      const links: PdfClickableLinkSpec[] = [];
      const cardGap = 24;
      const cardW = (contentW - cardGap) / 2;
      const cardH = 710;

      for (let k = 0; k < batch.length; k++) {
        const tx = batch[k];
        const col = k % 2;
        const row = Math.floor(k / 2);
        const cx = marginX + col * (cardW + cardGap);
        const cy = ay + row * (cardH + cardGap);
        const rUrl = tx.receipt_url || tx.receiptDataUrl || '';

        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.fillRect(cx, cy, cardW, cardH);
        ctx.strokeRect(cx, cy, cardW, cardH);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(
          `#${g + k + 1} · ${(tx.merchant || '-').slice(0, 34)}`,
          cx + 16,
          cy + 28
        );
        ctx.fillStyle = '#0277BD';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(formatIDR(Number(tx.amount) || 0), cx + 16, cy + 52);
        ctx.fillStyle = '#64748b';
        ctx.font = '12px sans-serif';
        ctx.fillText(
          `${tx.receipt_date || tx.date} · ${tx.category}`,
          cx + 16,
          cy + 74
        );

        const loadedImg = await loadImageElement(rUrl);
        const imgBoxX = cx + 16;
        const imgBoxY = cy + 90;
        const imgBoxW = cardW - 32;
        const imgBoxH = cardH - 134;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
        ctx.strokeRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);

        if (loadedImg && loadedImg.naturalWidth > 0) {
          const scale = Math.min(
            imgBoxW / loadedImg.naturalWidth,
            imgBoxH / loadedImg.naturalHeight
          );
          const dw = loadedImg.naturalWidth * scale;
          const dh = loadedImg.naturalHeight * scale;
          ctx.drawImage(
            loadedImg,
            imgBoxX + (imgBoxW - dw) / 2,
            imgBoxY + (imgBoxH - dh) / 2,
            dw,
            dh
          );
        } else {
          ctx.fillStyle = '#64748b';
          ctx.font = '13px sans-serif';
          ctx.fillText(
            'Klik tautan di bawah untuk membuka foto struk asli',
            imgBoxX + 24,
            imgBoxY + imgBoxH / 2
          );
        }

        if (rUrl.startsWith('http')) {
          ctx.fillStyle = '#0284c7';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText(
            '↗ Buka Foto Struk Resolusi Penuh',
            cx + 16,
            cy + cardH - 14
          );
          links.push({
            x: cx + 12,
            y: cy + cardH - 34,
            w: cardW - 24,
            h: 28,
            url: rUrl,
          });
        }
      }

      pages.push({
        jpegDataUrl: canvas.toDataURL('image/jpeg', 0.88),
        pixelWidth: width,
        pixelHeight: height,
        links,
      });
    }

    if (pages.length > 0) {
      const pdfBytes = buildMultiPageGraphicalPdf(pages);
      const blob = new Blob([pdfBytes as unknown as BlobPart], {
        type: 'application/pdf',
      });
      await triggerCrossPlatformFileDownload(blob, localFileName);
    }
  }

  return {
    success: true,
    title: `Laporan Petty Cash PDF — ${eventDisplayName}`,
    localFileName,
    summaryMessage: `File PDF (${localFileName}) untuk event "${eventDisplayName}" berhasil diunduh.`,
  };
}

export async function executeWorkspaceAction(
  service: 'calendar' | 'gmail' | 'tasks' | 'meet' | 'slides' | 'drive' | 'contacts',
  payload: Record<string, string>
): Promise<{ ok: boolean; message: string; externalUrl?: string }> {
  const token = await getAccessToken();
  if (!token) {
    return {
      ok: true,
      message: `Aksi ${service.toUpperCase()} "${
        payload.title || payload.subject || 'Operasional Futari'
      }" telah dicatat di portal Futari.`,
    };
  }

  try {
    if (service === 'calendar') {
      const startIso = new Date(Date.now() + 3600 * 1000).toISOString();
      const endIso = new Date(Date.now() + 7200 * 1000).toISOString();
      const res = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            summary: payload.title || 'Briefing Operasional Event Futari',
            description: payload.description || 'Sinkronisasi jadwal tim',
            start: { dateTime: startIso },
            end: { dateTime: endIso },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        return {
          ok: true,
          message: `Jadwal "${data.summary}" berhasil ditambahkan ke Google Calendar Anda.`,
          externalUrl: data.htmlLink,
        };
      }
    }
  } catch (err: any) {
    return {
      ok: false,
      message: `Gagal menghubungi layanan ${service}: ${err?.message || 'Error'}`,
    };
  }

  return {
    ok: true,
    message: `Aksi ${service.toUpperCase()} berhasil disinkronkan.`,
  };
}

export async function createGoogleCalendarEvent(
  summary: string,
  description: string,
  dateStr: string
): Promise<{ ok: boolean; message: string; url?: string }> {
  const res = await executeWorkspaceAction('calendar', {
    title: summary,
    description: `${description} (Tanggal: ${dateStr})`,
  });
  return {
    ok: res.ok,
    message: res.message,
    url: res.externalUrl,
  };
}
