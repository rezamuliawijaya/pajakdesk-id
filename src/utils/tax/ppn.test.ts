import { describe, expect, it } from 'vitest';
import type { FakturRecord } from '../../types/tax';
import { calculatePpnSpt } from './ppn';

type FakturPatch = Partial<FakturRecord> & {
  tanggalFaktur: string;
  jenisFaktur: 'KELUARAN' | 'MASUKAN';
  totalPpn: number;
  totalDpp: number;
};

const faktur = (patch: FakturPatch): FakturRecord => ({
  id: patch.id ?? 'f',
  profileId: 'p1',
  createdAt: '2025-11-01T00:00:00.000Z',
  npwpPenjual: '0123456789012000',
  nitkuPenjual: '',
  kodeTransaksi: '01',
  nomorFaktur: '010.000-25.00000001',
  namaPembeli: 'PT ABC',
  npwpPembeli: '0123456789012000',
  nitkuPembeli: '',
  alamatPembeli: '',
  items: [],
  totalDppNilaiLain: 0,
  totalPpnBm: 0,
  dapatDikreditkan: false,
  ...patch,
});

const records: FakturRecord[] = [
  faktur({
    id: 'k1',
    tanggalFaktur: '2025-11-05',
    jenisFaktur: 'KELUARAN',
    totalPpn: 11_000_000,
    totalDpp: 100_000_000,
  }),
  faktur({
    id: 'm1',
    tanggalFaktur: '2025-11-10',
    jenisFaktur: 'MASUKAN',
    totalPpn: 3_300_000,
    totalDpp: 30_000_000,
    dapatDikreditkan: true,
  }),
  faktur({
    id: 'm2',
    tanggalFaktur: '2025-11-12',
    jenisFaktur: 'MASUKAN',
    totalPpn: 9_900_000,
    totalDpp: 90_000_000,
    dapatDikreditkan: false,
  }),
  // Di luar masa pajak November — harus ikut terfilter.
  faktur({
    id: 'k0',
    tanggalFaktur: '2025-10-20',
    jenisFaktur: 'KELUARAN',
    totalPpn: 50_000_000,
    totalDpp: 500_000_000,
  }),
];

describe('calculatePpnSpt', () => {
  const summary = calculatePpnSpt({
    profileId: 'p1',
    tahun: 2025,
    masaPajak: 'November',
    fakturRecords: records,
  });

  it('mengakumulasi PPN keluaran masa berjalan', () => {
    expect(summary.ppnKeluaran).toBe(11_000_000);
    expect(summary.jumlahFakturKeluaran).toBe(1);
    expect(summary.totalDppKeluaran).toBe(100_000_000);
  });

  it('hanya PPN masukan yang dapat dikreditkan dihitung', () => {
    expect(summary.ppnMasukan).toBe(3_300_000);
    expect(summary.jumlahFakturMasukan).toBe(2);
    expect(summary.totalDppMasukan).toBe(120_000_000);
  });

  it('kurang/lebih bayar = keluaran − masukan kredit', () => {
    expect(summary.ppnKurangLebihBayar).toBe(7_700_000);
  });

  it('mengabaikan faktur di luar masa pajak', () => {
    expect(summary.jumlahFakturKeluaran).toBe(1);
  });
});
