import { describe, expect, it } from 'vitest';
import type { UmkmMonthlyEntry } from '../../types/tax';
import { calculateUmkmYear } from './umkm';

const bulan = (idx: number, nama: string, omzet: number): UmkmMonthlyEntry => ({
  bulanIndex: idx,
  bulanNama: nama,
  omzet,
});

describe('calculateUmkmYear', () => {
  it('OP: 500 jt pertama bebas pajak, sisanya 0,5%', () => {
    const res = calculateUmkmYear(
      [bulan(0, 'Januari', 300_000_000), bulan(1, 'Februari', 300_000_000)],
      'OP'
    );
    expect(res.totalOmzet).toBe(600_000_000);
    expect(res.totalOmzetBebasPajak).toBe(500_000_000);
    expect(res.totalOmzetKenaPajak).toBe(100_000_000);
    expect(res.totalPphFinal).toBe(500_000);
  });

  it('BADAN: tanpa ambang bebas pajak', () => {
    const res = calculateUmkmYear([bulan(0, 'Januari', 100_000_000)], 'BADAN');
    expect(res.totalOmzetBebasPajak).toBe(0);
    expect(res.totalPphFinal).toBe(500_000);
  });

  it('omzet ≤ ambang OP → seluruhnya bebas', () => {
    const res = calculateUmkmYear(
      [bulan(0, 'Januari', 200_000_000), bulan(1, 'Februari', 200_000_000)],
      'OP'
    );
    expect(res.totalPphFinal).toBe(0);
  });
});
