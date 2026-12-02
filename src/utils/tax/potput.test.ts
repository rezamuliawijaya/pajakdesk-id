import { describe, expect, it } from 'vitest';
import { calculatePotput } from './potput';

describe('calculatePotput', () => {
  it('PPh 23 jasa → tarif 2% dari bruto', () => {
    const r = calculatePotput({ objekKey: 'PPH23_JASA', nilaiBruto: 10_000_000 });
    expect(r.pasal).toBe('PPh 23');
    expect(r.tarif).toBe(2);
    expect(r.final).toBe(false);
    expect(r.pphDipotong).toBe(200_000);
    expect(r.jumlahBersih).toBe(9_800_000);
  });

  it('PPh 26 default → tarif 20% dan final', () => {
    const r = calculatePotput({
      objekKey: 'PPH26_DEFAULT',
      nilaiBruto: 100_000_000,
    });
    expect(r.tarif).toBe(20);
    expect(r.final).toBe(true);
    expect(r.pphDipotong).toBe(20_000_000);
  });

  it('tarifOverride mengalahkan tarif bawaan', () => {
    const r = calculatePotput({
      objekKey: 'PPH23_JASA',
      nilaiBruto: 1_000_000,
      tarifOverride: 0,
    });
    expect(r.pphDipotong).toBe(0);
  });

  it('kena PPN 12% → PPN dari DPP nilai lain (11/12 bruto)', () => {
    const r = calculatePotput({
      objekKey: 'PPH23_JASA',
      nilaiBruto: 10_000_000,
      kenaPpn: true,
    });
    // DPP nilai lain = 11/12 × 10jt ≈ 9.166.666,67; 12% ≈ 1.100.000
    expect(r.ppnTerkait).toBe(1_100_000);
  });
});
