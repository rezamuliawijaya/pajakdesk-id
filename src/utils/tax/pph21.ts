import type {
  AnnualPph21Input,
  AnnualPph21Result,
  Pasal17Breakdown,
  PtkpStatus,
  SkemaPph21,
  TerCategory,
} from '../../types/tax';

export interface TerBracket {
  max: number; // inclusive upper bound in IDR, Infinity for last bracket
  rate: number; // percentage, e.g. 0.25 means 0.25%
}

export const MASA_PAJAK_ALL = [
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

export const MASA_PAJAK_JAN_NOV = MASA_PAJAK_ALL.slice(0, 11) as unknown as readonly string[];

export const SKEMA_PPH21_OPTIONS: {
  value: SkemaPph21;
  label: string;
  sub: string;
}[] = [
  {
    value: 'TER_BULANAN',
    label: 'Pegawai Tetap — TER Bulanan',
    sub: 'Masa Januari–November, PP 58/2023',
  },
  {
    value: 'PS17_DESEMBER',
    label: 'Pegawai Tetap — Desember (Pasal 17)',
    sub: 'Perhitungan setahun & selisih masa Desember',
  },
  {
    value: 'PESANGON',
    label: 'Uang Pesangon / Manfaat Pensiun',
    sub: 'PPh final berlapis, PP 68/2009',
  },
  {
    value: 'BUKAN_PEGAWAI',
    label: 'Bukan Pegawai / Tenaga Ahli',
    sub: 'DPP 50% dari bruto, tarif Pasal 17',
  },
  {
    value: 'HARIAN',
    label: 'Pegawai Tidak Tetap / Harian',
    sub: 'Upah harian & satuan, PP 58/2023',
  },
];

export const PTKP_OPTIONS: { value: PtkpStatus; label: string; annualAmount: number }[] = [
  { value: 'TK/0', label: 'TK/0 — Tidak Kawin, 0 Tanggungan', annualAmount: 54_000_000 },
  { value: 'TK/1', label: 'TK/1 — Tidak Kawin, 1 Tanggungan', annualAmount: 58_500_000 },
  { value: 'TK/2', label: 'TK/2 — Tidak Kawin, 2 Tanggungan', annualAmount: 63_000_000 },
  { value: 'TK/3', label: 'TK/3 — Tidak Kawin, 3 Tanggungan', annualAmount: 67_500_000 },
  { value: 'K/0', label: 'K/0 — Kawin, 0 Tanggungan', annualAmount: 58_500_000 },
  { value: 'K/1', label: 'K/1 — Kawin, 1 Tanggungan', annualAmount: 63_000_000 },
  { value: 'K/2', label: 'K/2 — Kawin, 2 Tanggungan', annualAmount: 67_500_000 },
  { value: 'K/3', label: 'K/3 — Kawin, 3 Tanggungan', annualAmount: 72_000_000 },
];

/**
 * Pemetaan status PTKP ke Kategori TER sesuai PP 58/2023 & PMK 168/2023:
 * - Kategori A: TK/0, TK/1, K/0
 * - Kategori B: TK/2, TK/3, K/1, K/2
 * - Kategori C: K/3
 */
export function getTerCategory(ptkp: PtkpStatus): TerCategory {
  if (ptkp === 'TK/0' || ptkp === 'TK/1' || ptkp === 'K/0') return 'A';
  if (ptkp === 'K/3') return 'C';
  return 'B';
}

/** Tabel TER Bulanan Lampiran PP 58/2023 — Kategori A */
export const TER_TABLE_A: TerBracket[] = [
  { max: 5_400_000, rate: 0 },
  { max: 5_650_000, rate: 0.25 },
  { max: 5_950_000, rate: 0.5 },
  { max: 6_300_000, rate: 0.75 },
  { max: 6_750_000, rate: 1 },
  { max: 7_500_000, rate: 1.25 },
  { max: 8_550_000, rate: 1.5 },
  { max: 9_650_000, rate: 1.75 },
  { max: 10_050_000, rate: 2 },
  { max: 10_350_000, rate: 2.25 },
  { max: 10_700_000, rate: 2.5 },
  { max: 11_050_000, rate: 3 },
  { max: 11_600_000, rate: 3.5 },
  { max: 12_500_000, rate: 4 },
  { max: 13_750_000, rate: 5 },
  { max: 15_100_000, rate: 6 },
  { max: 16_950_000, rate: 7 },
  { max: 19_750_000, rate: 8 },
  { max: 24_150_000, rate: 9 },
  { max: 26_450_000, rate: 10 },
  { max: 28_000_000, rate: 11 },
  { max: 30_050_000, rate: 12 },
  { max: 32_400_000, rate: 13 },
  { max: 35_400_000, rate: 14 },
  { max: 39_100_000, rate: 15 },
  { max: 43_850_000, rate: 16 },
  { max: 47_800_000, rate: 17 },
  { max: 51_400_000, rate: 18 },
  { max: 56_300_000, rate: 19 },
  { max: 62_200_000, rate: 20 },
  { max: 68_600_000, rate: 21 },
  { max: 77_500_000, rate: 22 },
  { max: 89_000_000, rate: 23 },
  { max: 103_000_000, rate: 24 },
  { max: 125_000_000, rate: 25 },
  { max: 157_000_000, rate: 26 },
  { max: 206_000_000, rate: 27 },
  { max: 337_000_000, rate: 28 },
  { max: 454_000_000, rate: 29 },
  { max: 550_000_000, rate: 30 },
  { max: 695_000_000, rate: 31 },
  { max: 910_000_000, rate: 32 },
  { max: 1_400_000_000, rate: 33 },
  { max: Infinity, rate: 34 },
];

/** Tabel TER Bulanan Lampiran PP 58/2023 — Kategori B */
export const TER_TABLE_B: TerBracket[] = [
  { max: 6_200_000, rate: 0 },
  { max: 6_500_000, rate: 0.25 },
  { max: 6_850_000, rate: 0.5 },
  { max: 7_300_000, rate: 0.75 },
  { max: 9_200_000, rate: 1 },
  { max: 10_750_000, rate: 1.5 },
  { max: 11_250_000, rate: 2 },
  { max: 11_600_000, rate: 2.5 },
  { max: 12_600_000, rate: 3 },
  { max: 13_600_000, rate: 4 },
  { max: 14_950_000, rate: 5 },
  { max: 16_400_000, rate: 6 },
  { max: 18_450_000, rate: 7 },
  { max: 21_850_000, rate: 8 },
  { max: 26_000_000, rate: 9 },
  { max: 27_700_000, rate: 10 },
  { max: 29_350_000, rate: 11 },
  { max: 31_450_000, rate: 12 },
  { max: 33_950_000, rate: 13 },
  { max: 37_100_000, rate: 14 },
  { max: 41_100_000, rate: 15 },
  { max: 45_800_000, rate: 16 },
  { max: 49_500_000, rate: 17 },
  { max: 53_800_000, rate: 18 },
  { max: 58_500_000, rate: 19 },
  { max: 64_000_000, rate: 20 },
  { max: 71_000_000, rate: 21 },
  { max: 80_000_000, rate: 22 },
  { max: 93_000_000, rate: 23 },
  { max: 109_000_000, rate: 24 },
  { max: 129_000_000, rate: 25 },
  { max: 163_000_000, rate: 26 },
  { max: 211_000_000, rate: 27 },
  { max: 374_000_000, rate: 28 },
  { max: 459_000_000, rate: 29 },
  { max: 555_000_000, rate: 30 },
  { max: 704_000_000, rate: 31 },
  { max: 957_000_000, rate: 32 },
  { max: 1_405_000_000, rate: 33 },
  { max: Infinity, rate: 34 },
];

/** Tabel TER Bulanan Lampiran PP 58/2023 — Kategori C */
export const TER_TABLE_C: TerBracket[] = [
  { max: 6_600_000, rate: 0 },
  { max: 6_950_000, rate: 0.25 },
  { max: 7_350_000, rate: 0.5 },
  { max: 7_800_000, rate: 0.75 },
  { max: 8_850_000, rate: 1 },
  { max: 9_800_000, rate: 1.25 },
  { max: 10_950_000, rate: 1.5 },
  { max: 11_200_000, rate: 1.75 },
  { max: 12_050_000, rate: 2 },
  { max: 12_950_000, rate: 3 },
  { max: 14_150_000, rate: 4 },
  { max: 15_550_000, rate: 5 },
  { max: 17_050_000, rate: 6 },
  { max: 19_500_000, rate: 7 },
  { max: 22_700_000, rate: 8 },
  { max: 26_600_000, rate: 9 },
  { max: 28_100_000, rate: 10 },
  { max: 30_100_000, rate: 11 },
  { max: 32_600_000, rate: 12 },
  { max: 35_400_000, rate: 13 },
  { max: 38_900_000, rate: 14 },
  { max: 43_000_000, rate: 15 },
  { max: 47_400_000, rate: 16 },
  { max: 51_200_000, rate: 17 },
  { max: 55_800_000, rate: 18 },
  { max: 60_400_000, rate: 19 },
  { max: 66_700_000, rate: 20 },
  { max: 74_500_000, rate: 21 },
  { max: 83_200_000, rate: 22 },
  { max: 95_600_000, rate: 23 },
  { max: 110_400_000, rate: 24 },
  { max: 134_000_000, rate: 25 },
  { max: 169_000_000, rate: 26 },
  { max: 221_000_000, rate: 27 },
  { max: 390_000_000, rate: 28 },
  { max: 463_000_000, rate: 29 },
  { max: 561_000_000, rate: 30 },
  { max: 709_000_000, rate: 31 },
  { max: 965_000_000, rate: 32 },
  { max: 1_419_000_000, rate: 33 },
  { max: Infinity, rate: 34 },
];

const TER_TABLES: Record<TerCategory, TerBracket[]> = {
  A: TER_TABLE_A,
  B: TER_TABLE_B,
  C: TER_TABLE_C,
};

export function getTerRate(category: TerCategory, grossMonthly: number): number {
  const safeGross = Math.max(0, grossMonthly);
  for (const bracket of TER_TABLES[category]) {
    if (safeGross <= bracket.max) return bracket.rate;
  }
  return 34;
}

export function calculateTerPph21(
  ptkp: PtkpStatus,
  grossMonthly: number
): { category: TerCategory; rate: number; pph21: number } {
  const category = getTerCategory(ptkp);
  const rate = getTerRate(category, grossMonthly);
  const pph21 = Math.round((Math.max(0, grossMonthly) * rate) / 100);
  return { category, rate, pph21 };
}

export function getPtkpAmount(ptkp: PtkpStatus): number {
  const found = PTKP_OPTIONS.find((opt) => opt.value === ptkp);
  return found ? found.annualAmount : 54_000_000;
}

/* -------------------------------------------------------------------------- */
/* Tarif Pasal 17 UU HPP                                                       */
/* -------------------------------------------------------------------------- */

export const PASAL_17_BRACKETS = [
  { label: 'Lapisan 1 (s.d. Rp 60 jt)', limit: 60_000_000, rate: 0.05 },
  { label: 'Lapisan 2 (> Rp 60 jt – Rp 250 jt)', limit: 190_000_000, rate: 0.15 },
  { label: 'Lapisan 3 (> Rp 250 jt – Rp 500 jt)', limit: 250_000_000, rate: 0.25 },
  { label: 'Lapisan 4 (> Rp 500 jt – Rp 5 M)', limit: 4_500_000_000, rate: 0.3 },
  { label: 'Lapisan 5 (> Rp 5 M)', limit: Infinity, rate: 0.35 },
];

export function calculatePasal17(pkp: number): {
  pph: number;
  breakdown: Pasal17Breakdown[];
} {
  let remaining = Math.max(0, Math.floor(pkp / 1000) * 1000);
  let pph = 0;
  const breakdown: Pasal17Breakdown[] = [];

  for (const bracket of PASAL_17_BRACKETS) {
    if (remaining <= 0) break;
    const slice = Math.min(remaining, bracket.limit);
    const tax = Math.round(slice * bracket.rate);
    pph += tax;
    breakdown.push({
      lapisan: bracket.label,
      tarif: bracket.rate * 100,
      dasarPengenaan: slice,
      pajak: tax,
    });
    remaining -= slice;
  }

  return { pph, breakdown };
}

/* -------------------------------------------------------------------------- */
/* Pegawai tetap — perhitungan setahun (Pasal 17 UU HPP & PMK 168/2023)        */
/* -------------------------------------------------------------------------- */

export function calculateAnnualPph21(input: AnnualPph21Input): AnnualPph21Result {
  const brutoSetahun = Math.max(0, input.brutoSetahun);
  const biayaJabatan = Math.min(6_000_000, Math.round(brutoSetahun * 0.05));
  const iuranPensiunSetahun = Math.max(0, input.iuranPensiunSetahun);
  const penghasilanNetoSetahun = Math.max(
    0,
    brutoSetahun - biayaJabatan - iuranPensiunSetahun
  );
  const ptkpAmount = getPtkpAmount(input.ptkp);
  const rawPkp = Math.max(0, penghasilanNetoSetahun - ptkpAmount);
  const pkp = Math.floor(rawPkp / 1000) * 1000;
  const { pph: pph21Setahun, breakdown } = calculatePasal17(pkp);

  const pph21SudahDipotongJanNov = Math.max(0, input.pph21SudahDipotongJanNov);
  const selisihDesember = pph21Setahun - pph21SudahDipotongJanNov;

  return {
    brutoSetahun,
    biayaJabatan,
    iuranPensiunSetahun,
    penghasilanNetoSetahun,
    ptkpAmount,
    pkp,
    pph21Setahun,
    pph21SudahDipotongJanNov,
    selisihDesember,
    breakdown,
  };
}

/* -------------------------------------------------------------------------- */
/* Skema 3 — Uang Pesangon / Manfaat Pensiun (PP 68/2009, final)               */
/* -------------------------------------------------------------------------- */

export const PESANGON_BRACKETS = [
  { label: 's.d. Rp 50 juta (0%)', limit: 50_000_000, rate: 0 },
  { label: '> Rp 50 jt – Rp 100 jt (5%)', limit: 50_000_000, rate: 0.05 },
  { label: '> Rp 100 jt – Rp 500 jt (15%)', limit: 400_000_000, rate: 0.15 },
  { label: '> Rp 500 jt – Rp 1 M (25%)', limit: 500_000_000, rate: 0.25 },
  { label: '> Rp 1 M (30%)', limit: Infinity, rate: 0.3 },
];

export interface PesangonResult {
  bruto: number;
  pph: number;
  tarifEfektif: number;
  breakdown: Pasal17Breakdown[];
}

export function calculatePesangon(bruto: number): PesangonResult {
  let remaining = Math.max(0, bruto);
  let pph = 0;
  const breakdown: Pasal17Breakdown[] = [];

  for (const bracket of PESANGON_BRACKETS) {
    if (remaining <= 0) break;
    const slice = Math.min(remaining, bracket.limit);
    const tax = Math.round(slice * bracket.rate);
    pph += tax;
    breakdown.push({
      lapisan: bracket.label,
      tarif: bracket.rate * 100,
      dasarPengenaan: slice,
      pajak: tax,
    });
    remaining -= slice;
  }

  return {
    bruto: Math.max(0, bruto),
    pph,
    tarifEfektif: bruto > 0 ? (pph / bruto) * 100 : 0,
    breakdown,
  };
}

/* -------------------------------------------------------------------------- */
/* Skema 4 — Bukan Pegawai / Tenaga Ahli (DPP 50%, tarif Pasal 17)             */
/* -------------------------------------------------------------------------- */

export interface BukanPegawaiResult {
  bruto: number;
  dpp: number; // 50% bruto (berkelanjutan) atau bruto − pengurang (tidak berkelanjutan)
  pengurangDpp: number;
  pkp: number;
  pph: number;
  tarifEfektif: number;
  breakdown: Pasal17Breakdown[];
}

/**
 * PMK 168/2023 — Bukan pegawai:
 * - Berkelanjutan (tenaga ahli berkelanjutan): DPP = 50% × penghasilan bruto.
 * - Tidak berkelanjutan: DPP = penghasilan bruto dikurangi pengurang yang
 *   diperbolehkan (opsional), lalu tidak lagi dikurangi 50% bila pengurang dipakai.
 */
export function calculateBukanPegawai(params: {
  bruto: number;
  berkelanjutan: boolean;
  pengurang?: number;
}): BukanPegawaiResult {
  const bruto = Math.max(0, params.bruto);
  const pengurang = Math.max(0, params.pengurang ?? 0);

  const dpp = params.berkelanjutan
    ? bruto * 0.5
    : Math.max(0, bruto - pengurang);

  const pkp = Math.floor(dpp / 1000) * 1000;
  const { pph, breakdown } = calculatePasal17(pkp);

  return {
    bruto,
    dpp,
    pengurangDpp: params.berkelanjutan ? bruto * 0.5 : pengurang,
    pkp,
    pph,
    tarifEfektif: bruto > 0 ? (pph / bruto) * 100 : 0,
    breakdown,
  };
}

/* -------------------------------------------------------------------------- */
/* Skema 5 — Pegawai Tidak Tetap / Harian & Satuan (PP 58/2023)                */
/* -------------------------------------------------------------------------- */

export interface HarianResult {
  upahHarian: number;
  upahKumulatif: number;
  jumlahHari: number;
  pph: number;
  cara: 'bebas' | '5%_selisih_450rb' | 'pasal17_harian';
  ptkpHarian: number;
  breakdown: Pasal17Breakdown[];
}

export const HARIAN_BEBAS_UPAH = 450_000;
export const HARIAN_BEBAS_KUMULATIF = 4_500_000;
export const HARIAN_BATAS_TARIF5 = 2_500_000;

export function calculateHarian(params: {
  upah: number; // upah harian (atau satuan per unit)
  jumlahHari: number;
  upahKumulatifSebelumnya?: number;
  ptkp: PtkpStatus;
  borongan?: boolean; // satuan/borongan: menggunakan tarif Pasal 17 atas kumulatif
}): HarianResult {
  const upahHarian = Math.max(0, params.upah);
  const jumlahHari = Math.max(0, params.jumlahHari);
  const sebelumnya = Math.max(0, params.upahKumulatifSebelumnya ?? 0);
  const upahKumulatif = sebelumnya + upahHarian * (params.borongan ? 0 : jumlahHari);

  // Upah satuan/borongan: langsung Pasal 17 atas (kumulatif − PTKP harian)
  if (params.borongan) {
    const ptkpHarian =
      (getPtkpAmount(params.ptkp) / 360) * Math.max(1, jumlahHari);
    const pkp = Math.floor(Math.max(0, upahKumulatif - ptkpHarian) / 1000) * 1000;
    const { pph, breakdown } = calculatePasal17(pkp);
    return {
      upahHarian,
      upahKumulatif,
      jumlahHari,
      pph,
      cara: 'pasal17_harian',
      ptkpHarian,
      breakdown,
    };
  }

  if (upahHarian <= HARIAN_BEBAS_UPAH && upahKumulatif <= HARIAN_BEBAS_KUMULATIF) {
    return {
      upahHarian,
      upahKumulatif,
      jumlahHari,
      pph: 0,
      cara: 'bebas',
      ptkpHarian: 0,
      breakdown: [],
    };
  }

  if (upahHarian <= HARIAN_BATAS_TARIF5 && upahKumulatif <= HARIAN_BEBAS_KUMULATIF) {
    const pph = Math.round(0.05 * Math.max(0, upahHarian - HARIAN_BEBAS_UPAH));
    return {
      upahHarian,
      upahKumulatif,
      jumlahHari,
      pph,
      cara: '5%_selisih_450rb',
      ptkpHarian: 0,
      breakdown: [
        {
          lapisan: '5% × (upah harian − Rp 450.000)',
          tarif: 5,
          dasarPengenaan: Math.max(0, upahHarian - HARIAN_BEBAS_UPAH),
          pajak: pph,
        },
      ],
    };
  }

  const ptkpHarian = (getPtkpAmount(params.ptkp) / 360) * Math.max(1, jumlahHari);
  const pkp = Math.floor(Math.max(0, upahKumulatif - ptkpHarian) / 1000) * 1000;
  const { pph, breakdown } = calculatePasal17(pkp);
  return {
    upahHarian,
    upahKumulatif,
    jumlahHari,
    pph,
    cara: 'pasal17_harian',
    ptkpHarian,
    breakdown,
  };
}
