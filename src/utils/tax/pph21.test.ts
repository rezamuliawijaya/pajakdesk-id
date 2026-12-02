import { describe, expect, it } from 'vitest';
import {
  calculatePasal17,
  calculatePesangon,
  calculateTerPph21,
} from './pph21';

describe('calculateTerPph21', () => {
  it('TK/0 masuk kategori TER A', () => {
    expect(calculateTerPph21('TK/0', 5_000_000).category).toBe('A');
  });

  it('bruto di ambang bawah kategori A → tarif 0%', () => {
    expect(calculateTerPph21('TK/0', 5_400_000)).toMatchObject({
      rate: 0,
      pph21: 0,
    });
  });

  it('bruto 8 juta → tarif 1,5% → 120.000', () => {
    expect(calculateTerPph21('TK/0', 8_000_000)).toMatchObject({
      rate: 1.5,
      pph21: 120_000,
    });
  });

  it('bruto 15 juta → tarif 6% → 900.000', () => {
    expect(calculateTerPph21('TK/0', 15_000_000)).toMatchObject({
      rate: 6,
      pph21: 900_000,
    });
  });
});

describe('calculatePasal17', () => {
  it('PKP 60 juta → 5% = 3 juta', () => {
    expect(calculatePasal17(60_000_000).pph).toBe(3_000_000);
  });

  it('PKP 250 juta → 31,5 juta', () => {
    expect(calculatePasal17(250_000_000).pph).toBe(31_500_000);
  });

  it('PKP 500 juta → 94 juta', () => {
    expect(calculatePasal17(500_000_000).pph).toBe(94_000_000);
  });

  it('PKP 10 miliar → 3,194 miliar', () => {
    expect(calculatePasal17(10_000_000_000).pph).toBe(3_194_000_000);
  });

  it('PKP negatif → 0', () => {
    expect(calculatePasal17(-5_000_000).pph).toBe(0);
  });
});

describe('calculatePesangon', () => {
  it('50 juta ke bawah → 0', () => {
    expect(calculatePesangon(50_000_000).pph).toBe(0);
  });

  it('100 juta → 2,5 juta', () => {
    expect(calculatePesangon(100_000_000).pph).toBe(2_500_000);
  });

  it('500 juta → 62,5 juta', () => {
    expect(calculatePesangon(500_000_000).pph).toBe(62_500_000);
  });
});
