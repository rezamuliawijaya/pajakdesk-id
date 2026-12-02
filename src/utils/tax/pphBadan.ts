import type { PphBadanResult, PphBadanYearData } from '../../types/tax';

export const TARIF_PPH_BADAN = 22; // persen
export const TARIF_PPH_BADAN_TBK = 19; // persen, syarat tambahan (Tbk)
export const PASAL_31E_BATAS_PEREDARAN = 50_000_000_000;
export const PASAL_31E_BATAS_PKP_FASILITAS = 4_800_000_000;

function sumAdjustments(items: { nilai: number }[]): number {
  return items.reduce((s, i) => s + Math.max(0, i.nilai), 0);
}

/**
 * Perhitungan PPh Badan (SPT 1771) termasuk fasilitas Pasal 31E UU PPh:
 * WP badan dengan peredaran bruto s.d. Rp 50 M mendapat pengurangan tarif 50%
 * atas bagian PKP dari peredaran bruto sampai Rp 4,8 M.
 */
export function calculatePphBadan(
  data: PphBadanYearData,
  tarif: number = TARIF_PPH_BADAN
): PphBadanResult {
  const peredaranBruto = Math.max(0, data.peredaranBruto);
  const biayaFiskal = Math.max(0, data.biayaFiskal);
  const koreksiPositifTotal = sumAdjustments(data.koreksiPositif);
  const koreksiNegatifTotal = sumAdjustments(data.koreksiNegatif);

  const penghasilanNetoFiskal =
    peredaranBruto - biayaFiskal + koreksiPositifTotal - koreksiNegatifTotal;

  const penghasilanFinal = Math.max(0, data.penghasilanFinal);
  const penghasilanTidakKenaPajak = Math.max(0, data.penghasilanTidakKenaPajak);

  const rawPkp =
    penghasilanNetoFiskal - penghasilanFinal - penghasilanTidakKenaPajak;
  const pkpSebelumFasilitas = Math.max(0, Math.floor(rawPkp / 1000) * 1000);

  const eligiblePasal31E =
    peredaranBruto > 0 && peredaranBruto <= PASAL_31E_BATAS_PEREDARAN;

  let pkpDapatFasilitas = 0;
  let pkpTidakDapatFasilitas = pkpSebelumFasilitas;

  if (eligiblePasal31E && pkpSebelumFasilitas > 0) {
    const proporsi = Math.min(1, PASAL_31E_BATAS_PKP_FASILITAS / peredaranBruto);
    pkpDapatFasilitas = Math.floor(pkpSebelumFasilitas * proporsi);
    pkpTidakDapatFasilitas = pkpSebelumFasilitas - pkpDapatFasilitas;
  }

  const pphDapatFasilitas = Math.round(
    pkpDapatFasilitas * (0.5 * (tarif / 100))
  );
  const pphTidakDapatFasilitas = Math.round(pkpTidakDapatFasilitas * (tarif / 100));
  const pphBadanTerutang = pphDapatFasilitas + pphTidakDapatFasilitas;

  const kreditPajakTotal =
    Math.max(0, data.kreditPph22) +
    Math.max(0, data.kreditPph23) +
    Math.max(0, data.kreditPph24) +
    Math.max(0, data.kreditPph25) +
    Math.max(0, data.pphDibayarDimukaLainnya);

  const pphKurangLebihBayar = pphBadanTerutang - kreditPajakTotal;

  const kreditUntukAngsuran =
    Math.max(0, data.kreditPph22) +
    Math.max(0, data.kreditPph23) +
    Math.max(0, data.kreditPph24);
  const angsuranPph25TahunBerikutnya = Math.max(
    0,
    Math.round((pphBadanTerutang - kreditUntukAngsuran) / 12)
  );

  const ppnKurangLebihBayar =
    Math.max(0, data.ppnKeluaran) - Math.max(0, data.ppnMasukanDikreditkan);

  return {
    peredaranBruto,
    penghasilanNetoFiskal,
    koreksiPositifTotal,
    koreksiNegatifTotal,
    penghasilanFinal,
    penghasilanTidakKenaPajak,
    pkpSebelumFasilitas,
    pkpDapatFasilitas,
    pkpTidakDapatFasilitas,
    pphDapatFasilitas,
    pphTidakDapatFasilitas,
    pphBadanTerutang,
    kreditPajakTotal,
    pphKurangLebihBayar,
    angsuranPph25TahunBerikutnya,
    eligiblePasal31E,
    ppnKurangLebihBayar,
  };
}
