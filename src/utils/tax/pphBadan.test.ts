import { describe, expect, it } from 'vitest';
import type { PphBadanYearData } from '../../types/tax';
import { calculatePphBadan } from './pphBadan';

const draft: PphBadanYearData = {
  id: 'y1',
  profileId: 'p1',
  tahun: 2025,
  peredaranBruto: 10_000_000_000,
  biayaFiskal: 4_000_000_000,
  koreksiPositif: [],
  koreksiNegatif: [],
  penghasilanFinal: 0,
  penghasilanTidakKenaPajak: 0,
  penghasilanNetoLuarNegeri: 0,
  kreditPph22: 0,
  kreditPph23: 0,
  kreditPph24: 0,
  kreditPph25: 0,
  pphDibayarDimukaLainnya: 0,
  ppnMasukanDikreditkan: 0,
  ppnKeluaran: 0,
};

describe('calculatePphBadan', () => {
  it('peredaran ≤ 50 M → memenuhi Pasal 31E', () => {
    expect(calculatePphBadan(draft).eligiblePasal31E).toBe(true);
  });

  it('fasilitas 50% atas proporsi 4,8 M / peredaran', () => {
    const res = calculatePphBadan(draft);
    expect(res.pkpSebelumFasilitas).toBe(6_000_000_000);
    expect(res.pkpDapatFasilitas).toBe(2_880_000_000);
    expect(res.pkpTidakDapatFasilitas).toBe(3_120_000_000);
    expect(res.pphBadanTerutang).toBe(1_003_200_000);
  });

  it('kredit PPh mengurangi kurang bayar', () => {
    const res = calculatePphBadan({ ...draft, kreditPph25: 500_000_000 });
    expect(res.pphKurangLebihBayar).toBe(503_200_000);
  });

  it('angsuran PPh 25 tahun berikutnya = terutang / 12', () => {
    expect(calculatePphBadan(draft).angsuranPph25TahunBerikutnya).toBe(83_600_000);
  });
});
