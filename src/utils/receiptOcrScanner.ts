import { toJakartaDateKey } from './futariLogic';

export type PettyCashCategoryOption =
  | 'Konsumsi & F&B'
  | 'Transportasi & BBM'
  | 'Perlengkapan & Produksi Event'
  | 'Akomodasi'
  | 'Operasional Lainnya';

export const PETTY_CASH_CATEGORIES: PettyCashCategoryOption[] = [
  'Konsumsi & F&B',
  'Transportasi & BBM',
  'Perlengkapan & Produksi Event',
  'Akomodasi',
  'Operasional Lainnya',
];

export interface ScannedReceiptLineItem {
  name: string;
  amount?: number;
  rawLine: string;
}

export interface ParsedIndonesianReceipt {
  merchant: string;
  receiptDate: string; // YYYY-MM-DD
  amount: number; // pure integer IDR
  category: PettyCashCategoryOption;
  items: ScannedReceiptLineItem[];
  rawText: string;
  confidence: number;
  matchedTotalLine?: string;
}

const INDONESIAN_MONTH_MAP: Record<string, string> = {
  jan: '01',
  januari: '01',
  january: '01',
  feb: '02',
  februari: '02',
  february: '02',
  peb: '02',
  mar: '03',
  maret: '03',
  march: '03',
  apr: '04',
  april: '04',
  mei: '05',
  may: '05',
  jun: '06',
  juni: '06',
  june: '06',
  jul: '07',
  juli: '07',
  july: '07',
  agu: '08',
  ags: '08',
  agust: '08',
  agustus: '08',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  okt: '10',
  oktober: '10',
  oct: '10',
  october: '10',
  nov: '11',
  nop: '11',
  november: '11',
  nopember: '11',
  des: '12',
  desember: '12',
  dec: '12',
  december: '12',
};

const KNOWN_INDONESIAN_MERCHANTS: Array<{
  pattern: RegExp;
  displayName: string;
  defaultCategory?: PettyCashCategoryOption;
}> = [
  { pattern: /\bindomaret\b/i, displayName: 'Indomaret', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\balfamart\b/i, displayName: 'Alfamart', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\balfamidi\b/i, displayName: 'Alfamidi', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\blawson\b/i, displayName: 'Lawson', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bfamily\s*mart\b/i, displayName: 'FamilyMart', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bsuper\s*indo\b/i, displayName: 'Super Indo', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bkopi\s*kenangan\b/i, displayName: 'Kopi Kenangan', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bstarbucks\b/i, displayName: 'Starbucks Coffee', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bfore\s*coffee\b/i, displayName: 'Fore Coffee', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bjanji\s*jiwa\b/i, displayName: 'Kopi Janji Jiwa', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bpoint\s*coffee\b/i, displayName: 'Point Coffee', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bsolaria\b/i, displayName: 'Solaria', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bhokben\b|\bhoka\s*hoka\s*bento\b/i, displayName: 'HokBen', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bmcdonald'?s?\b/i, displayName: "McDonald's", defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bkfc\b|\bkentucky\s*fried\b/i, displayName: 'KFC', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bsederhana\b/i, displayName: 'RM Sederhana', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bholland\s*bakery\b/i, displayName: 'Holland Bakery', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bj\.?\s*co\b/i, displayName: 'J.CO Donuts & Coffee', defaultCategory: 'Konsumsi & F&B' },
  { pattern: /\bpertamina\b|\bspbu\b/i, displayName: 'SPBU Pertamina', defaultCategory: 'Transportasi & BBM' },
  { pattern: /\bshell\b/i, displayName: 'Shell Indonesia', defaultCategory: 'Transportasi & BBM' },
  { pattern: /\bvivo\s*energy\b/i, displayName: 'SPBU Vivo', defaultCategory: 'Transportasi & BBM' },
  { pattern: /\bbp\s*akr\b/i, displayName: 'BP AKR', defaultCategory: 'Transportasi & BBM' },
  { pattern: /\bblue\s*bird\b/i, displayName: 'Bluebird Taxi', defaultCategory: 'Transportasi & BBM' },
  { pattern: /\bsecure\s*parking\b|\bcentrepark\b|\bsky\s*parking\b/i, displayName: 'Parkir Operasional', defaultCategory: 'Transportasi & BBM' },
  { pattern: /\bjasa\s*marga\b|\bgerbang\s*tol\b/i, displayName: 'Gerbang Tol / Jasa Marga', defaultCategory: 'Transportasi & BBM' },
  { pattern: /\bace\s*hardware\b|\bahi\b/i, displayName: 'ACE Hardware', defaultCategory: 'Perlengkapan & Produksi Event' },
  { pattern: /\bmitra\s*10\b/i, displayName: 'Mitra10', defaultCategory: 'Perlengkapan & Produksi Event' },
  { pattern: /\bmr\.?\s*d\.?i\.?y\b/i, displayName: 'MR.DIY', defaultCategory: 'Perlengkapan & Produksi Event' },
  { pattern: /\binforma\b/i, displayName: 'Informa', defaultCategory: 'Perlengkapan & Produksi Event' },
  { pattern: /\bgramedia\b/i, displayName: 'Gramedia', defaultCategory: 'Perlengkapan & Produksi Event' },
  { pattern: /\bsnaprint\b|\bwellen\s*print\b|\bbintang\s*sempurna\b/i, displayName: 'Digital Printing Event', defaultCategory: 'Perlengkapan & Produksi Event' },
];

/**
 * Converts a single Indonesian currency/numeric string token (e.g. "Rp 150.000", "150,000.00",
 * "1.250.000,-", "45.500") into a pure integer Rupiah value (`150000`).
 */
export function parseIdrCurrencyAmount(rawToken: string): number {
  if (!rawToken) return 0;
  let cleaned = rawToken
    .replace(/rp\.?|idr/gi, '')
    .replace(/,-|,-\s*$/g, '')
    .trim();

  // Fix common OCR digit confusions inside numeric strings (e.g., "15O.OOO" -> "150.000")
  cleaned = cleaned.replace(/(?<=\d)[oO](?=[\d.,]|$)/g, '0');
  cleaned = cleaned.replace(/(?<=[\d.,])[oO](?=\d)/g, '0');

  // Strip trailing ",00" or ".00" decimal cents ONLY when preceded by thousands separator or >= 4 digits
  cleaned = cleaned.replace(/([.,]\d{3})+([.,]\d{2})$/, (match, _grp, dec) =>
    match.slice(0, match.length - dec.length)
  );
  cleaned = cleaned.replace(/^(\d{4,})[.,]00$/, '$1');

  // Keep digits only
  const digitsOnly = cleaned.replace(/[^0-9]/g, '');
  if (!digitsOnly) return 0;
  const val = Number(digitsOnly);
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.round(val);
}

/**
 * Extracts all plausible Rupiah amounts from a single receipt line.
 */
function extractAmountsFromLine(line: string): number[] {
  // Match formatted currency numbers like "Rp 1.250.000", "150.000", "45,500", "150.000,00", or plain 4-9 digit integers
  const regex =
    /(?:rp\.?\s*|idr\s*)?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2}|,-)?|(?:rp\.?\s*|idr\s*)\d{3,9}|\b\d{4,8}\b/gi;
  const matches = line.match(regex) || [];
  const results: number[] = [];

  for (const m of matches) {
    // Skip 4-digit years like 2024..2030 when no Rp prefix and no thousands separator
    const trimmed = m.trim();
    if (/^202\d$/.test(trimmed)) continue;
    const parsed = parseIdrCurrencyAmount(trimmed);
    // Reasonable IDR receipt bounds: Rp 500 .. Rp 500.000.000
    if (parsed >= 500 && parsed <= 500_000_000) {
      results.push(parsed);
    }
  }
  return results;
}

/**
 * Detects Indonesian & ISO dates in receipt OCR text and normalizes to `YYYY-MM-DD`.
 */
export function parseIndonesianReceiptDate(
  rawText: string,
  fallbackDate: string = toJakartaDateKey(new Date())
): string {
  if (!rawText || !rawText.trim()) return fallbackDate;

  const isValidYmd = (y: number, m: number, d: number): string | null => {
    if (y < 2018 || y > 2035 || m < 1 || m > 12 || d < 1 || d > 31) {
      return null;
    }
    return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(
      d
    ).padStart(2, '0')}`;
  };

  // 1. Named Indonesian/English month: "01 Des 2026", "1 Desember 2026", "01-Des-26", "15 Nov 2026"
  const monthNameRegex =
    /\b(\d{1,2})[\s./-]+([a-zA-Z]{3,9})[\s.,/-]+(\d{2,4})\b/g;
  let mMatch: RegExpExecArray | null;
  while ((mMatch = monthNameRegex.exec(rawText)) !== null) {
    const day = Number(mMatch[1]);
    const monthKey = mMatch[2].toLowerCase();
    const mappedMonth = INDONESIAN_MONTH_MAP[monthKey];
    if (mappedMonth) {
      let year = Number(mMatch[3]);
      if (year < 100) year += 2000;
      const valid = isValidYmd(year, Number(mappedMonth), day);
      if (valid) return valid;
    }
  }

  // 2. ISO format: YYYY-MM-DD or YYYY/MM/DD
  const isoRegex = /\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/g;
  let isoMatch: RegExpExecArray | null;
  while ((isoMatch = isoRegex.exec(rawText)) !== null) {
    const valid = isValidYmd(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3])
    );
    if (valid) return valid;
  }

  // 3. Indonesian numeric format: DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, DD/MM/YY, DD.MM.YY
  const dmyRegex = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/g;
  let dmyMatch: RegExpExecArray | null;
  while ((dmyMatch = dmyRegex.exec(rawText)) !== null) {
    const p1 = Number(dmyMatch[1]);
    const p2 = Number(dmyMatch[2]);
    let year = Number(dmyMatch[3]);
    if (year < 100) year += 2000;
    // Prefer DD/MM/YYYY; if p2 > 12 and p1 <= 12, swap (MM/DD/YYYY)
    const day = p2 > 12 && p1 <= 12 ? p2 : p1;
    const month = p2 > 12 && p1 <= 12 ? p1 : p2;
    const valid = isValidYmd(year, month, day);
    if (valid) return valid;
  }

  return fallbackDate;
}

/**
 * Cleans OCR noise from a merchant header line.
 */
function cleanMerchantLine(raw: string): string {
  return raw
    .replace(/[|~_*#<>[\]{}^`]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9)]+$/g, '')
    .trim();
}

/**
 * Extracts merchant/store name from receipt lines.
 */
export function extractMerchantFromReceiptLines(lines: string[]): {
  merchant: string;
  matchedCategory?: PettyCashCategoryOption;
} {
  const topSlice = lines.slice(0, 12);
  const joinedTop = topSlice.join('\n');

  for (const known of KNOWN_INDONESIAN_MERCHANTS) {
    if (known.pattern.test(joinedTop)) {
      return {
        merchant: known.displayName,
        matchedCategory: known.defaultCategory,
      };
    }
  }

  const skipHeaderPattern =
    /^(struk|nota|receipt|invoice|faktur|copy|duplikat|welcome|selamat\s+datang|terima\s+kasih|thank\s+you|npwp|jl\.?\s|jalan\s|jln\s|telp|tlp|phone|hp\s*:|wa\s*:|kasir|cashier|tanggal|tgl|date|waktu|jam|no\s*[:.]|id\s*[:.]|kec\.|kel\.|kota\s|jakarta|bandung|surabaya|rt\s*\d)/i;

  for (const rawLine of topSlice.slice(0, 8)) {
    const cleaned = cleanMerchantLine(rawLine);
    if (cleaned.length < 3 || cleaned.length > 52) continue;
    if (skipHeaderPattern.test(cleaned)) continue;
    // Must contain at least 3 letters and not be overwhelmingly digits
    const letters = (cleaned.match(/[a-zA-Z]/g) || []).length;
    const digits = (cleaned.match(/[0-9]/g) || []).length;
    if (letters >= 3 && letters >= digits) {
      return { merchant: cleaned };
    }
  }

  return { merchant: '' };
}

/**
 * Automatically classifies a receipt into one of the 5 Petty Cash categories.
 */
export function inferReceiptCategory(
  rawText: string,
  merchant: string = '',
  hintCategory?: PettyCashCategoryOption
): PettyCashCategoryOption {
  if (hintCategory) return hintCategory;
  const combined = `${merchant}\n${rawText}`.toLowerCase();

  if (
    /\b(hotel|resort|villa|inn|homestay|reddoorz|oyo|aston|swiss-bel|ibis|favehotel|mercure|santika|kamar|penginapan|check-?in|check-?out\s+room|akomodasi)\b/i.test(
      combined
    )
  ) {
    return 'Akomodasi';
  }

  if (
    /\b(pertamina|spbu|shell|vivo|pertamax|pertalite|solar|dexlite|bbm|bensin|parkir|parking|tol\b|e-?toll|jasa\s*marga|bluebird|taksi|taxi|grabcar|gocar|gojek|grab\b|kereta|kai\b|whoosh|pesawat|garuda|citilink|lion|batik\s*air|travel|transport)\b/i.test(
      combined
    )
  ) {
    return 'Transportasi & BBM';
  }

  if (
    /\b(ace\s*hardware|mitra\s*10|mr\.?\s*diy|informa|gramedia|kabel|lakban|duct\s*tape|gaffer|baterai|battery|lampu|led|kayu|triplek|cat\b|kuas|baut|sekrup|paku|lem\b|banner|spanduk|backdrop|printing|percetakan|print|fotokopi|jilid|kertas|pulpen|spidol|atk|ht\b|rigging|sound|lighting|sewa\s*alat|produksi|properti)\b/i.test(
      combined
    )
  ) {
    return 'Perlengkapan & Produksi Event';
  }

  if (
    /\b(kopi|coffee|cafe|kafe|resto|restoran|rumah\s*makan|warung|makan|minum|nasi|ayam|bebek|mie|bakso|soto|sate|roti|bakery|kue|snack|air\s*mineral|aqua|le\s*minerale|teh|tea|susu|milk|juice|jus|es\s+|indomaret|alfamart|alfamidi|lawson|familymart|hokben|solaria|kfc|mcd|starbucks|kenangan|fore|janji\s*jiwa|catering|katering|konsumsi|gofood|grabfood)\b/i.test(
      combined
    )
  ) {
    return 'Konsumsi & F&B';
  }

  return 'Operasional Lainnya';
}

/**
 * Extracts total amount (`GRAND TOTAL`, `TOTAL BAYAR`, `TOTAL BELANJA`, `HARGA JUAL`, `TOTAL`, etc.)
 * while ignoring change/cash tendered (`TUNAI`, `CASH`, `KEMBALI`, `CHANGE`, `PPN`, `HEMAT`).
 */
export function extractTotalAmountFromReceiptLines(lines: string[]): {
  amount: number;
  matchedLine?: string;
} {
  const ignoreLineRegex =
    /\b(kembali|kembalian|change|tunai|cash|debit\s*card|kredit|edc|qris\s*tender|uang\s*diterima|dibayar|hemat|anda\s*hemat|diskon|disc\b|potongan|voucher|poin|point|ppn|pajak|tax|pb1|service\s*charge)\b/i;

  // Tier 1: Explicit final total keywords
  const tier1Regex =
    /\b(grand\s*total|total\s*bayar|total\s*pembayaran|total\s*belanja|total\s*tagihan|jml\s*bayar|jumlah\s*bayar|total\s*harga|harga\s*jual|nett?\s*total|total\s*akhir)\b/i;

  // Tier 2: Generic TOTAL / AMOUNT / TAGIHAN (excluding SUBTOTAL)
  const tier2Regex =
    /(?<!sub\s*)(?<!sub)\b(total|amount\s*due|amount|tagihan|jumlah)\b/i;

  // Tier 3: SUBTOTAL fallback if receipt tore off before TOTAL
  const tier3Regex = /\b(sub\s*total|subtotal)\b/i;

  const findBestFromTier = (tierRegex: RegExp, allowNextLineLookahead: boolean) => {
    let bestAmount = 0;
    let bestLine: string | undefined;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!tierRegex.test(line)) continue;
      // Allow "TOTAL BAYAR" even though "dibayar" is in ignore list
      if (
        ignoreLineRegex.test(line) &&
        !/\b(total\s*bayar|jml\s*bayar|jumlah\s*bayar)\b/i.test(line)
      ) {
        continue;
      }

      const lineAmounts = extractAmountsFromLine(line);
      if (lineAmounts.length > 0) {
        // Right-most amount on the total line is almost always the line total
        const candidate = lineAmounts[lineAmounts.length - 1];
        if (candidate > 0) {
          bestAmount = candidate;
          bestLine = line;
        }
      } else if (allowNextLineLookahead && i + 1 < lines.length) {
        // Sometimes OCR splits "TOTAL" and "Rp 150.000" onto adjacent lines
        const nextLine = lines[i + 1];
        if (!ignoreLineRegex.test(nextLine)) {
          const nextAmounts = extractAmountsFromLine(nextLine);
          if (nextAmounts.length > 0) {
            bestAmount = nextAmounts[nextAmounts.length - 1];
            bestLine = `${line} ${nextLine}`.trim();
          }
        }
      }
    }

    return { amount: bestAmount, matchedLine: bestLine };
  };

  const t1 = findBestFromTier(tier1Regex, true);
  if (t1.amount > 0) return t1;

  const t2 = findBestFromTier(tier2Regex, true);
  if (t2.amount > 0) return t2;

  const t3 = findBestFromTier(tier3Regex, true);
  if (t3.amount > 0) return t3;

  // Final fallback: largest plausible amount on non-cash/non-change lines in the bottom half
  let fallbackMax = 0;
  let fallbackLine: string | undefined;
  const startIdx = Math.floor(lines.length * 0.35);
  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i];
    if (ignoreLineRegex.test(line)) continue;
    for (const amt of extractAmountsFromLine(line)) {
      if (amt > fallbackMax) {
        fallbackMax = amt;
        fallbackLine = line;
      }
    }
  }

  return { amount: fallbackMax, matchedLine: fallbackLine };
}

/**
 * Extracts readable purchased item lines from the body of a receipt.
 */
export function extractItemsFromReceiptLines(
  lines: string[]
): ScannedReceiptLineItem[] {
  const stopAtSummaryRegex =
    /\b(sub\s*total|subtotal|grand\s*total|total\s*bayar|total\s*belanja|harga\s*jual|total\s*tagihan|^total\b)\b/i;
  const metaSkipRegex =
    /^(struk|nota|receipt|npwp|jl\.?\s|jalan\s|telp|kasir|cashier|tanggal|tgl|waktu|no\.?\s*transaksi|no\.?\s*bon|member|pelanggan|meja|table|terima\s*kasih|thank|barang\s*yang|layanan\s*konsumen|sms|wa\b|call\s*center)/i;

  const items: ScannedReceiptLineItem[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (stopAtSummaryRegex.test(line)) break;
    if (/^[-=_*.\s]{3,}$/.test(line)) continue;
    if (metaSkipRegex.test(line)) continue;

    const letters = (line.match(/[a-zA-Z]/g) || []).length;
    const amounts = extractAmountsFromLine(line);

    if (letters >= 3 && amounts.length > 0) {
      const itemPrice = amounts[amounts.length - 1];
      const itemName = line
        .replace(
          /(?:rp\.?\s*|idr\s*)?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2}|,-)?$/i,
          ''
        )
        .replace(/\b\d{4,8}\s*$/, '')
        .replace(/[|~_]+/g, ' ')
        .trim();
      if (itemName.length >= 2) {
        items.push({
          name: itemName,
          amount: itemPrice,
          rawLine: line,
        });
      }
    } else if (
      letters >= 4 &&
      i + 1 < lines.length &&
      /\b\d+\s*[xX@]\s*\d/.test(lines[i + 1])
    ) {
      // 2-line thermal format (Indomaret/Alfamart): Line 1 = Product Name, Line 2 = "2 x 15.000   30.000"
      const qtyPriceAmounts = extractAmountsFromLine(lines[i + 1]);
      const lineTotal =
        qtyPriceAmounts.length > 0
          ? qtyPriceAmounts[qtyPriceAmounts.length - 1]
          : undefined;
      items.push({
        name: cleanMerchantLine(line),
        amount: lineTotal,
        rawLine: `${line} (${lines[i + 1].trim()})`,
      });
      i += 1;
    }
  }

  return items.slice(0, 18);
}

/**
 * Full deterministic parser for Indonesian thermal & printed receipts.
 */
export function parseIndonesianReceiptText(
  rawOcrText: string,
  fallbackDate: string = toJakartaDateKey(new Date()),
  confidence: number = 0
): ParsedIndonesianReceipt {
  const normalizedText = (rawOcrText || '').replace(/\r\n/g, '\n');
  const lines = normalizedText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const { merchant, matchedCategory } = extractMerchantFromReceiptLines(lines);
  const receiptDate = parseIndonesianReceiptDate(normalizedText, fallbackDate);
  const { amount, matchedLine } = extractTotalAmountFromReceiptLines(lines);
  const items = extractItemsFromReceiptLines(lines);
  const category = inferReceiptCategory(normalizedText, merchant, matchedCategory);

  return {
    merchant: merchant || '',
    receiptDate,
    amount,
    category,
    items,
    rawText: normalizedText.trim(),
    confidence,
    matchedTotalLine: matchedLine,
  };
}

/**
 * Browser Canvas Image Preprocessing:
 * Converts camera/uploaded receipt image to grayscale, stretches 5th-95th percentile contrast,
 * and applies unsharp-mask sharpening so faded thermal ink becomes sharp for Tesseract OCR.
 */
export async function preprocessReceiptImageForOcr(
  fileOrUrl: File | Blob | string
): Promise<Blob | string> {
  if (typeof document === 'undefined') {
    return typeof fileOrUrl === 'string' ? fileOrUrl : '';
  }

  const objectUrl =
    typeof fileOrUrl === 'string' ? fileOrUrl : URL.createObjectURL(fileOrUrl);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = (err) => reject(err);
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width || 800;
    const srcH = img.naturalHeight || img.height || 1200;

    // Target optimal ~1500px longest/width scale for small thermal receipt characters
    const targetMaxEdge = 1650;
    const maxEdge = Math.max(srcW, srcH);
    const scale =
      maxEdge < 1000
        ? Math.min(2.2, 1400 / Math.max(1, maxEdge))
        : maxEdge > targetMaxEdge
        ? targetMaxEdge / maxEdge
        : 1;

    const w = Math.max(320, Math.round(srcW * scale));
    const h = Math.max(320, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return objectUrl;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const pixelCount = w * h;
    const gray = new Uint8Array(pixelCount);
    const hist = new Uint32Array(256);

    // Step 1: Luminance Grayscale + Histogram
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const lum = Math.round(
        0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      );
      gray[p] = lum;
      hist[lum]++;
    }

    // Step 2: 5th & 92nd Percentile Auto-Contrast Stretching
    let cumulative = 0;
    let lowCut = 25;
    let highCut = 235;
    const lowTarget = pixelCount * 0.04;
    const highTarget = pixelCount * 0.92;
    for (let v = 0; v < 256; v++) {
      cumulative += hist[v];
      if (cumulative <= lowTarget) lowCut = v;
      if (cumulative <= highTarget) highCut = v;
    }
    const span = Math.max(35, highCut - lowCut);
    const contrasted = new Uint8Array(pixelCount);
    for (let p = 0; p < pixelCount; p++) {
      let stretched = ((gray[p] - lowCut) * 255) / span;
      if (stretched < 0) stretched = 0;
      if (stretched > 255) stretched = 255;
      // Whiten paper background slightly to suppress thermal paper grain
      if (stretched > 216) stretched = 255;
      contrasted[p] = Math.round(stretched);
    }

    // Step 3: 3x3 Sharpening Convolution (Unsharp Mask)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        let outVal = contrasted[idx];
        if (y > 0 && y < h - 1 && x > 0 && x < w - 1) {
          const center = contrasted[idx];
          const neighbors =
            contrasted[idx - w] +
            contrasted[idx + w] +
            contrasted[idx - 1] +
            contrasted[idx + 1];
          const sharpened = Math.round(center * 2.6 - neighbors * 0.4);
          outVal = Math.max(0, Math.min(255, sharpened));
        }
        const rgbaIdx = idx * 4;
        data[rgbaIdx] = outVal;
        data[rgbaIdx + 1] = outVal;
        data[rgbaIdx + 2] = outVal;
        data[rgbaIdx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    return blob || canvas.toDataURL('image/png');
  } finally {
    if (typeof fileOrUrl !== 'string') {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export interface ScanReceiptProgress {
  stage: 'preprocessing' | 'loading_ocr' | 'recognizing' | 'parsing';
  percent: number;
  statusLabel: string;
}

/**
 * Runs real client-side OCR (`tesseract.js` `ind+eng`) on a receipt photo with canvas preprocessing
 * and parses Merchant, Receipt Date (`YYYY-MM-DD`), Total IDR Amount, Items, and Category.
 */
export async function scanReceiptImageWithTesseract(
  fileOrUrl: File | Blob | string,
  onProgress?: (progress: ScanReceiptProgress) => void
): Promise<ParsedIndonesianReceipt> {
  onProgress?.({
    stage: 'preprocessing',
    percent: 12,
    statusLabel: 'Mempertajam kontras foto struk (Grayscale + Auto-Contrast)...',
  });

  const preprocessed = await preprocessReceiptImageForOcr(fileOrUrl);

  onProgress?.({
    stage: 'loading_ocr',
    percent: 25,
    statusLabel: 'Memuat mesin OCR Bahasa Indonesia & Inggris...',
  });

  const TesseractModule = await import('tesseract.js');
  const createWorkerFn =
    TesseractModule.createWorker ||
    (TesseractModule.default && TesseractModule.default.createWorker);

  let rawText = '';
  let confidence = 0;

  if (createWorkerFn) {
    let worker: any = null;
    try {
      const loggerFn = (m: any) => {
        if (m && m.status === 'recognizing text' && typeof m.progress === 'number') {
          const pct = Math.min(95, Math.round(30 + m.progress * 65));
          onProgress?.({
            stage: 'recognizing',
            percent: pct,
            statusLabel: `Membaca teks struk (${Math.round(m.progress * 100)}%)...`,
          });
        }
      };

      try {
        worker = await createWorkerFn(['ind', 'eng'], 1, { logger: loggerFn });
      } catch {
        // Fallback to English traineddata if Indonesian pack is unreachable
        worker = await createWorkerFn('eng', 1, { logger: loggerFn });
      }

      const result = await worker.recognize(preprocessed);
      rawText = result?.data?.text || '';
      confidence = Number(result?.data?.confidence) || 0;
    } finally {
      if (worker && typeof worker.terminate === 'function') {
        await worker.terminate().catch(() => {});
      }
    }
  }

  onProgress?.({
    stage: 'parsing',
    percent: 98,
    statusLabel: 'Mengekstrak merchant, tanggal, total IDR & rincian item...',
  });

  return parseIndonesianReceiptText(
    rawText,
    toJakartaDateKey(new Date()),
    confidence
  );
}

/**
 * Compresses & resizes high-resolution mobile camera receipt images before OCR and Supabase Storage upload.
 * Keeps longest side <= 1600px and exports crisp JPEG (~0.82 quality) so uploads never fail on mobile connections.
 */
export async function compressReceiptImageFile(
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<File> {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !file.type.startsWith('image/')
  ) {
    return file;
  }

  return new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;
        const maxSide = Math.max(origW, origH);

        // Skip re-encoding if already compact and within bounds
        if (maxSide <= maxDimension && file.size <= 450 * 1024) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        const scale = maxSide > maxDimension ? maxDimension / maxSide : 1;
        const targetW = Math.max(1, Math.round(origW * scale));
        const targetH = Math.max(1, Math.round(origH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'struk';
            const compressedFile = new File([blob], `${baseName}.jpg`, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            resolve(compressedFile.size <= file.size || maxSide > maxDimension ? compressedFile : file);
          },
          'image/jpeg',
          quality
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}
