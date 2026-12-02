/**
 * Format angka ke format mata uang Rupiah standar Indonesia: Rp 1.250.000
 */
export function formatRupiah(value: number, withDecimals = false): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  const isNegative = safeVal < 0;
  const absVal = Math.abs(safeVal);

  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: withDecimals ? 2 : 0,
    maximumFractionDigits: withDecimals ? 2 : 0,
  }).format(withDecimals ? absVal : Math.round(absVal));

  return `${isNegative ? '-' : ''}Rp ${formatted}`;
}

/**
 * Format angka standar Indonesia dengan pemisah ribuan titik dan desimal koma
 */
export function formatNumber(value: number, decimals = 0): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeVal);
}

/**
 * Format persentase dengan koma desimal (misal: 0,5% atau 1,75%)
 */
export function formatPercent(rate: number): string {
  const safeVal = Number.isFinite(rate) ? rate : 0;
  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safeVal);
  return `${formatted}%`;
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function validateNpwp16(value: string): boolean {
  return /^\d{16}$/.test(value.trim());
}

/**
 * Terangan pola untuk NPWP/NIK 16 digit. Ini bukan checksum resmi (DJP tidak
 * memublikasikan algoritmanya), hanya mendeteksi pola mencurigakan: semua nol,
 * semua digit sama, atau deret berurutan — untuk menangkap data contoh/placeholder.
 */
export function npwpPatternWarning(value: string): string | null {
  const v = value.trim();
  if (!/^\d{16}$/.test(v)) return null;
  if (/^0+$/.test(v)) return 'Semua nol — terlihat seperti placeholder.';
  if (/^(\d)\1{15}$/.test(v)) return 'Semua digit sama — periksa kembali.';
  let seq = true;
  for (let i = 1; i < v.length; i += 1) {
    if (Number(v[i]) !== (Number(v[0]) + i) % 10) {
      seq = false;
      break;
    }
  }
  if (seq) return 'Digit berurutan — kemungkinan data contoh.';
  return null;
}

export function validateNitku22(value: string): boolean {
  return /^\d{22}$/.test(value.trim());
}

export function formatDateId(isoDate: string): string {
  if (!isoDate) return '-';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function downloadBlob(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function exportToExcel(
  rows: Record<string, string | number>[],
  sheetName: string,
  filename: string
): Promise<void> {
  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function slugifyFilename(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
}

/** Parse input angka yang toleran terhadap pemisah ribuan/desimal gaya Indonesia. */
export function parseNumberInput(value: string): number {
  if (!value) return 0;
  const cleaned = value.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

