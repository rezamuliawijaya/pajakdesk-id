/**
 * Kalender kepatuhan pajak — batas waktu pembayaran & pelaporan.
 *
 * Acuan umum:
 * - PPh 21/23/26/4(2): setor tanggal 10, lapor tanggal 20 bulan berikutnya.
 * - PPN & PPnBM: setor dan lapor paling lambat akhir bulan berikutnya.
 * - Bea Meterai: setor tanggal 15, lapor tanggal 20 bulan berikutnya.
 * - PPh 25: setor tanggal 15 bulan berikutnya.
 * - SPT Tahunan OP: 31 Maret; SPT Tahunan Badan: 30 April.
 */

export type JenisKewajiban =
  | 'PPh 21'
  | 'PPh 23/26'
  | 'PPh 4(2)'
  | 'PPN'
  | 'Bea Meterai'
  | 'PPh 25'
  | 'SPT Tahunan';

export interface ComplianceItem {
  id: string;
  jenis: JenisKewajiban;
  label: string;
  masaPajak: string;
  tahunPajak: number;
  tanggalBayar: string | null;
  tanggalLapor: string;
}

const BULAN = [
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
] as const;

function iso(year: number, month1: number, day: number): string {
  const m = String(month1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

/** Bulan & tahun berikutnya dari (bulan1, tahun). */
function nextMonth(month1: number, year: number): { month: number; year: number } {
  return month1 === 12
    ? { month: 1, year: year + 1 }
    : { month: month1 + 1, year };
}

function lastDayOfNextMonth(month1: number, year: number): string {
  const nx = nextMonth(month1, year);
  const lastDay = new Date(nx.year, nx.month, 0).getDate();
  return iso(nx.year, nx.month, lastDay);
}

export function generateComplianceCalendar(tahun: number): ComplianceItem[] {
  const items: ComplianceItem[] = [];

  for (let i = 0; i < 12; i += 1) {
    const bulanNama = BULAN[i];
    const month1 = i + 1;
    const nx = nextMonth(month1, tahun);

    items.push({
      id: `pph21-${tahun}-${month1}`,
      jenis: 'PPh 21',
      label: 'SPT Masa PPh Pasal 21/26',
      masaPajak: bulanNama,
      tahunPajak: tahun,
      tanggalBayar: iso(nx.year, nx.month, 10),
      tanggalLapor: iso(nx.year, nx.month, 20),
    });

    items.push({
      id: `pph23-${tahun}-${month1}`,
      jenis: 'PPh 23/26',
      label: 'SPT Masa PPh Pasal 23/26 (Unifikasi)',
      masaPajak: bulanNama,
      tahunPajak: tahun,
      tanggalBayar: iso(nx.year, nx.month, 10),
      tanggalLapor: iso(nx.year, nx.month, 20),
    });

    items.push({
      id: `pph42-${tahun}-${month1}`,
      jenis: 'PPh 4(2)',
      label: 'SPT Masa PPh Pasal 4 Ayat (2)',
      masaPajak: bulanNama,
      tahunPajak: tahun,
      tanggalBayar: iso(nx.year, nx.month, 10),
      tanggalLapor: iso(nx.year, nx.month, 20),
    });

    items.push({
      id: `ppn-${tahun}-${month1}`,
      jenis: 'PPN',
      label: 'SPT Masa PPN & PPnBM (SPT 1111)',
      masaPajak: bulanNama,
      tahunPajak: tahun,
      tanggalBayar: lastDayOfNextMonth(month1, tahun),
      tanggalLapor: lastDayOfNextMonth(month1, tahun),
    });

    items.push({
      id: `bm-${tahun}-${month1}`,
      jenis: 'Bea Meterai',
      label: 'SPT Masa Bea Meterai',
      masaPajak: bulanNama,
      tahunPajak: tahun,
      tanggalBayar: iso(nx.year, nx.month, 15),
      tanggalLapor: iso(nx.year, nx.month, 20),
    });

    items.push({
      id: `pph25-${tahun}-${month1}`,
      jenis: 'PPh 25',
      label: 'Angsuran PPh Pasal 25',
      masaPajak: bulanNama,
      tahunPajak: tahun,
      tanggalBayar: iso(nx.year, nx.month, 15),
      tanggalLapor: iso(nx.year, nx.month, 15),
    });
  }

  items.push({
    id: `spt-op-${tahun}`,
    jenis: 'SPT Tahunan',
    label: 'SPT Tahunan PPh Orang Pribadi (1770/1770S/1770SS)',
    masaPajak: `Tahun ${tahun}`,
    tahunPajak: tahun,
    tanggalBayar: iso(tahun + 1, 3, 31),
    tanggalLapor: iso(tahun + 1, 3, 31),
  });

  items.push({
    id: `spt-badan-${tahun}`,
    jenis: 'SPT Tahunan',
    label: 'SPT Tahunan PPh Badan (1771)',
    masaPajak: `Tahun ${tahun}`,
    tahunPajak: tahun,
    tanggalBayar: iso(tahun + 1, 4, 30),
    tanggalLapor: iso(tahun + 1, 4, 30),
  });

  return items;
}

export function daysUntil(dateStr: string, today: Date = new Date()): number {
  const target = new Date(`${dateStr}T00:00:00`);
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target.getTime() - base.getTime()) / 86_400_000);
}

export type StatusJatuhTempo = 'terlambat' | 'hari-ini' | 'segera' | 'aman';

export function getStatusJatuhTempo(
  dateStr: string,
  leadDays: number,
  today: Date = new Date()
): StatusJatuhTempo {
  const diff = daysUntil(dateStr, today);
  if (diff < 0) return 'terlambat';
  if (diff === 0) return 'hari-ini';
  if (diff <= leadDays) return 'segera';
  return 'aman';
}

export interface UpcomingDeadline extends ComplianceItem {
  tanggalAcuan: string;
  sisaHari: number;
  status: StatusJatuhTempo;
}

/** Batas waktu terdekat yang belum lewat (atau yang baru saja lewat). */
export function getUpcomingDeadlines(
  tahun: number,
  leadDays: number,
  today: Date = new Date(),
  limit = 8
): UpcomingDeadline[] {
  // Sertakan tahun sebelumnya agar SPT Tahunan & sisa akhir tahun tetap terlihat.
  const items = [
    ...generateComplianceCalendar(tahun - 1),
    ...generateComplianceCalendar(tahun),
    ...generateComplianceCalendar(tahun + 1),
  ];

  return items
    .map((item) => {
      const laporDiff = daysUntil(item.tanggalLapor, today);
      const bayarDiff = item.tanggalBayar
        ? daysUntil(item.tanggalBayar, today)
        : laporDiff;
      // Acuan terdekat yang masih relevan: bayar bila belum lewat, jika tidak lapor.
      const acuan =
        bayarDiff >= 0 ? (item.tanggalBayar as string) : item.tanggalLapor;
      const sisaHari = bayarDiff >= 0 ? bayarDiff : laporDiff;
      return {
        ...item,
        tanggalAcuan: acuan,
        sisaHari,
        status: getStatusJatuhTempo(acuan, leadDays, today),
      };
    })
    .filter((item) => item.sisaHari >= -7)
    .sort((a, b) => a.sisaHari - b.sisaHari)
    .slice(0, limit);
}
