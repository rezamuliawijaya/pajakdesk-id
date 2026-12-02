import type { JenisWpUmkm, UmkmMonthlyEntry } from '../../types/tax';

export const UMKM_FREE_THRESHOLD_OP = 500_000_000;
export const UMKM_MAX_OMZET_LIMIT = 4_800_000_000;
export const UMKM_RATE = 0.005; // 0,5%

export const BULAN_NAMES = [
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

export interface UmkmMonthCalculation {
  bulanIndex: number;
  bulanNama: string;
  omzet: number;
  akumulasiOmzet: number;
  omzetBebasPajak: number;
  omzetKenaPajak: number;
  pphFinal: number;
}

export interface UmkmSummaryResult {
  rows: UmkmMonthCalculation[];
  totalOmzet: number;
  totalOmzetBebasPajak: number;
  totalOmzetKenaPajak: number;
  totalPphFinal: number;
  persentaseTerhadapPlafon: number;
  statusPlafon: 'aman' | 'mendekati' | 'melebihi';
}

/**
 * Hitung PPh Final UMKM 0,5% sesuai PP 55/2022:
 * - WP Orang Pribadi: akumulasi omzet s.d. Rp 500.000.000 dikenakan tarif 0%; selebihnya 0,5%.
 * - WP Badan: seluruh omzet langsung dikenakan 0,5%.
 */
export function calculateUmkmYear(
  months: UmkmMonthlyEntry[],
  jenisWp: JenisWpUmkm
): UmkmSummaryResult {
  const sorted = [...months].sort((a, b) => a.bulanIndex - b.bulanIndex);
  let cumulative = 0;

  const rows: UmkmMonthCalculation[] = sorted.map((entry) => {
    const omzet = Math.max(0, entry.omzet);
    const prevCumulative = cumulative;
    cumulative += omzet;

    let omzetBebasPajak = 0;
    let omzetKenaPajak = omzet;

    if (jenisWp === 'OP') {
      if (cumulative <= UMKM_FREE_THRESHOLD_OP) {
        omzetBebasPajak = omzet;
        omzetKenaPajak = 0;
      } else if (prevCumulative >= UMKM_FREE_THRESHOLD_OP) {
        omzetBebasPajak = 0;
        omzetKenaPajak = omzet;
      } else {
        omzetBebasPajak = UMKM_FREE_THRESHOLD_OP - prevCumulative;
        omzetKenaPajak = omzet - omzetBebasPajak;
      }
    }

    const pphFinal = Math.round(omzetKenaPajak * UMKM_RATE);

    return {
      bulanIndex: entry.bulanIndex,
      bulanNama: entry.bulanNama,
      omzet,
      akumulasiOmzet: cumulative,
      omzetBebasPajak,
      omzetKenaPajak,
      pphFinal,
    };
  });

  const totalOmzet = cumulative;
  const totalOmzetBebasPajak = rows.reduce((s, r) => s + r.omzetBebasPajak, 0);
  const totalOmzetKenaPajak = rows.reduce((s, r) => s + r.omzetKenaPajak, 0);
  const totalPphFinal = rows.reduce((s, r) => s + r.pphFinal, 0);
  const persentaseTerhadapPlafon = (totalOmzet / UMKM_MAX_OMZET_LIMIT) * 100;

  let statusPlafon: 'aman' | 'mendekati' | 'melebihi' = 'aman';
  if (totalOmzet > UMKM_MAX_OMZET_LIMIT) {
    statusPlafon = 'melebihi';
  } else if (totalOmzet >= UMKM_MAX_OMZET_LIMIT * 0.8) {
    statusPlafon = 'mendekati';
  }

  return {
    rows,
    totalOmzet,
    totalOmzetBebasPajak,
    totalOmzetKenaPajak,
    totalPphFinal,
    persentaseTerhadapPlafon,
    statusPlafon,
  };
}
