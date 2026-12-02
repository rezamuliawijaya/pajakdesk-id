import type { FakturRecord, PpnSptSummary } from '../../types/tax';

export interface PpnSptInput {
  profileId: string;
  tahun: number;
  masaPajak: string; // 'Januari'..'Desember'
  fakturRecords: FakturRecord[];
}

const BULAN_INDEX: Record<string, number> = {
  Januari: 1,
  Februari: 2,
  Maret: 3,
  April: 4,
  Mei: 5,
  Juni: 6,
  Juli: 7,
  Agustus: 8,
  September: 9,
  Oktober: 10,
  November: 11,
  Desember: 12,
};

/**
 * Rekap SPT Masa PPN 1111: PPN Keluaran (II.D) − PPN Masukan yang dapat
 * dikreditkan (II.F) = PPN kurang/lebih bayar (II.F / pos 15).
 */
export function calculatePpnSpt(input: PpnSptInput): PpnSptSummary {
  const targetMonth = BULAN_INDEX[input.masaPajak] ?? 0;

  const inPeriod = input.fakturRecords.filter((f) => {
    if (f.profileId !== input.profileId) return false;
    const [year, month] = f.tanggalFaktur.split('-');
    return Number(year) === input.tahun && Number(month) === targetMonth;
  });

  const keluaran = inPeriod.filter((f) => f.jenisFaktur === 'KELUARAN');
  const masukan = inPeriod.filter((f) => f.jenisFaktur === 'MASUKAN');

  const ppnKeluaran = keluaran.reduce((s, f) => s + f.totalPpn, 0);
  const ppnMasukanKredit = masukan
    .filter((f) => f.dapatDikreditkan)
    .reduce((s, f) => s + f.totalPpn, 0);

  return {
    tahun: input.tahun,
    masaPajak: input.masaPajak,
    ppnKeluaran,
    ppnMasukan: ppnMasukanKredit,
    ppnKurangLebihBayar: ppnKeluaran - ppnMasukanKredit,
    totalDppKeluaran: keluaran.reduce((s, f) => s + f.totalDpp, 0),
    totalDppMasukan: masukan.reduce((s, f) => s + f.totalDpp, 0),
    jumlahFakturKeluaran: keluaran.length,
    jumlahFakturMasukan: masukan.length,
  };
}

/** Rekap PPN setahun per masa pajak (untuk dashboard & rekapitulasi). */
export function calculatePpnYear(
  profileId: string,
  tahun: number,
  fakturRecords: FakturRecord[]
): PpnSptSummary[] {
  return Object.keys(BULAN_INDEX).map((masaPajak) =>
    calculatePpnSpt({ profileId, tahun, masaPajak, fakturRecords })
  );
}
