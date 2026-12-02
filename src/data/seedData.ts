import type {
  AppData,
  ArchiveDoc,
  BillingRecord,
  FakturRecord,
  Pph21Record,
  PphBadanYearData,
  PotputRecord,
  TaxProfile,
  UmkmData,
} from '../types/tax';
import { APP_DATA_VERSION } from '../types/tax';
import { generateKodeBilling, getJenisSetoran } from '../utils/tax/billing';
import { calculateFakturItem } from '../utils/tax/fakturPajak';
import {
  calculateBukanPegawai,
  calculateHarian,
  calculatePesangon,
  calculateTerPph21,
  MASA_PAJAK_ALL,
} from '../utils/tax/pph21';
import { calculatePotput, getPotputOption } from '../utils/tax/potput';

const TAHUN = 2026;

export function createSeedProfiles(): TaxProfile[] {
  return [
    {
      id: 'profil-1',
      nama: 'UD Berkah Mandiri Digital',
      jenisWp: 'OP',
      npwpNik: '3174051208890003',
      nitku: '3174051208890003000001',
      alamat: 'Jl. Kebon Jeruk Raya No. 24, Jakarta Barat',
      email: 'admin@berkahmandiri.id',
      telepon: '0812-3456-7890',
      statusPkp: true,
      klu: '62019 — Aktivitas Pemrograman Komputer Lainnya',
      createdAt: '2026-01-05T02:00:00.000Z',
    },
    {
      id: 'profil-2',
      nama: 'PT Sinar Abadi Logistik',
      jenisWp: 'BADAN',
      npwpNik: '0123456789012000',
      nitku: '0123456789012000000001',
      alamat: 'Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan',
      email: 'finance@sinarabadi.co.id',
      telepon: '021-5150-8899',
      statusPkp: true,
      klu: '52101 — Pergudangan dan Penyimpanan',
      createdAt: '2026-01-08T02:30:00.000Z',
    },
  ];
}

function buildSeedPph21(profileId: string): Pph21Record[] {
  const records: Pph21Record[] = [];

  const terInputs = [
    {
      namaPenerima: 'Budi Santoso',
      nikNpwp: '3174051208890003',
      ptkp: 'K/1' as const,
      gajiPokok: 12_500_000,
      tunjangan: 2_500_000,
      bonusThr: 0,
    },
    {
      namaPenerima: 'Siti Aminah',
      nikNpwp: '3273014506920001',
      ptkp: 'TK/0' as const,
      gajiPokok: 8_000_000,
      tunjangan: 1_200_000,
      bonusThr: 1_500_000,
    },
    {
      namaPenerima: 'Hendra Wijaya',
      nikNpwp: '3578092103850007',
      ptkp: 'K/3' as const,
      gajiPokok: 22_000_000,
      tunjangan: 4_500_000,
      bonusThr: 5_000_000,
    },
  ];

  terInputs.forEach((item, idx) => {
    const bruto = item.gajiPokok + item.tunjangan + item.bonusThr;
    const calc = calculateTerPph21(item.ptkp, bruto);
    records.push({
      id: `pph21-ter-${idx + 1}`,
      profileId,
      createdAt: new Date(Date.UTC(2026, 10, 25 + idx, 2, 15)).toISOString(),
      skema: 'TER_BULANAN',
      namaPenerima: item.namaPenerima,
      nikNpwp: item.nikNpwp,
      masaPajak: 'November',
      tahun: TAHUN,
      ptkp: item.ptkp,
      kategoriTer: calc.category,
      gajiPokok: item.gajiPokok,
      tunjangan: item.tunjangan,
      bonusThr: item.bonusThr,
      penghasilanBruto: bruto,
      dasarPengenaan: bruto,
      tarif: calc.rate,
      pph21Terutang: calc.pph21,
    });
  });

  const pesangon = calculatePesangon(150_000_000);
  records.push({
    id: 'pph21-pesangon-1',
    profileId,
    createdAt: '2026-11-28T03:00:00.000Z',
    skema: 'PESANGON',
    namaPenerima: 'Ahmad Fauzi (mantan karyawan)',
    nikNpwp: '3174021107800005',
    masaPajak: 'November',
    tahun: TAHUN,
    ptkp: 'K/0',
    kategoriTer: 'A',
    gajiPokok: 150_000_000,
    tunjangan: 0,
    bonusThr: 0,
    penghasilanBruto: 150_000_000,
    dasarPengenaan: 150_000_000,
    tarif: pesangon.tarifEfektif,
    pph21Terutang: pesangon.pph,
    keterangan: 'Uang pesangon — PPh final berlapis PP 68/2009',
  });

  const tenagaAhli = calculateBukanPegawai({
    bruto: 60_000_000,
    berkelanjutan: true,
  });
  records.push({
    id: 'pph21-bukanpegawai-1',
    profileId,
    createdAt: '2026-11-29T04:20:00.000Z',
    skema: 'BUKAN_PEGAWAI',
    namaPenerima: 'Dr. Ratna Kusuma (konsultan)',
    nikNpwp: '3175086609850002',
    masaPajak: 'November',
    tahun: TAHUN,
    ptkp: 'TK/0',
    kategoriTer: 'A',
    gajiPokok: 60_000_000,
    tunjangan: 0,
    bonusThr: 0,
    penghasilanBruto: 60_000_000,
    dasarPengenaan: tenagaAhli.dpp,
    tarif: tenagaAhli.tarifEfektif,
    pph21Terutang: tenagaAhli.pph,
    keterangan: 'Tenaga ahli berkelanjutan — DPP 50% bruto',
  });

  const harian = calculateHarian({
    upah: 500_000,
    jumlahHari: 1,
    upahKumulatifSebelumnya: 0,
    ptkp: 'TK/0',
  });
  records.push({
    id: 'pph21-harian-1',
    profileId,
    createdAt: '2026-11-30T05:00:00.000Z',
    skema: 'HARIAN',
    namaPenerima: 'Joko Prasetyo (pekerja harian)',
    nikNpwp: '3174091509930004',
    masaPajak: 'November',
    tahun: TAHUN,
    ptkp: 'TK/0',
    kategoriTer: 'A',
    gajiPokok: 500_000,
    tunjangan: 0,
    bonusThr: 0,
    penghasilanBruto: 500_000,
    dasarPengenaan: 500_000,
    tarif: 5,
    pph21Terutang: harian.pph,
    keterangan: 'Upah harian — skema 5% atas selisih Rp 450.000',
  });

  return records;
}

function buildSeedPotput(profileId: string): PotputRecord[] {
  const raw: {
    tanggal: string;
    nomorBukti: string;
    objekKey: string;
    lawanTransaksi: string;
    npwpNik: string;
    nilaiBruto: number;
    kenaPpn: boolean;
  }[] = [
    {
      tanggal: '2026-11-20',
      nomorBukti: 'BPU-2026-11-011',
      objekKey: 'PPH23_JASA',
      lawanTransaksi: 'KAP Rahmat & Rekan',
      npwpNik: '0234567890123000',
      nilaiBruto: 25_000_000,
      kenaPpn: false,
    },
    {
      tanggal: '2026-11-24',
      nomorBukti: 'BPU-2026-11-012',
      objekKey: 'PPH42_SEWA_TB',
      lawanTransaksi: 'PT Graha Properti Nusantara',
      npwpNik: '0345678901234000',
      nilaiBruto: 60_000_000,
      kenaPpn: true,
    },
    {
      tanggal: '2026-11-26',
      nomorBukti: 'BPU-2026-11-013',
      objekKey: 'PPH42_KONSTRUKSI_MENENGAH',
      lawanTransaksi: 'PT Bangun Kokoh Sentosa',
      npwpNik: '0456789012345000',
      nilaiBruto: 480_000_000,
      kenaPpn: true,
    },
    {
      tanggal: '2026-11-27',
      nomorBukti: 'BPU-2026-11-014',
      objekKey: 'PPH22_IMPOR_API',
      lawanTransaksi: 'Bea Cukai — PIB No. 001234',
      npwpNik: '0567890123456000',
      nilaiBruto: 320_000_000,
      kenaPpn: false,
    },
  ];

  return raw.map((item, idx) => {
    const calc = calculatePotput({
      objekKey: item.objekKey,
      nilaiBruto: item.nilaiBruto,
      kenaPpn: item.kenaPpn,
    });
    const option = getPotputOption(item.objekKey);
    return {
      id: `potput-${idx + 1}`,
      profileId,
      createdAt: new Date(`${item.tanggal}T03:00:00.000Z`).toISOString(),
      tanggal: item.tanggal,
      nomorBukti: item.nomorBukti,
      pasal: option.pasal,
      objekKey: item.objekKey,
      objekLabel: calc.objekLabel,
      lawanTransaksi: item.lawanTransaksi,
      npwpNik: item.npwpNik,
      tarif: calc.tarif,
      nilaiBruto: item.nilaiBruto,
      pphDipotong: calc.pphDipotong,
      jumlahBersih: calc.jumlahBersih,
      ppnTerkait: calc.ppnTerkait,
    };
  });
}

function buildSeedFaktur(profileId: string): FakturRecord[] {
  const item1 = calculateFakturItem({
    id: 'item-101',
    nama: 'Lisensi Software ERP Enterprise (Tahunan)',
    hargaSatuan: 45_000_000,
    kuantitas: 1,
    diskon: 2_000_000,
    jenis: 'umum',
    pakaiDppNilaiLain: true,
  });
  const item2 = calculateFakturItem({
    id: 'item-102',
    nama: 'Jasa Implementasi & Migrasi Coretax',
    hargaSatuan: 15_000_000,
    kuantitas: 1,
    diskon: 0,
    jenis: 'umum',
    pakaiDppNilaiLain: true,
  });
  const item3 = calculateFakturItem({
    id: 'item-201',
    nama: 'Perangkat Server Workstation High-End',
    hargaSatuan: 85_000_000,
    kuantitas: 2,
    diskon: 5_000_000,
    jenis: 'mewah',
    ppnBm: 20_000_000,
  });
  const item4 = calculateFakturItem({
    id: 'item-301',
    nama: 'Sewa Gudang Logistik Desember',
    hargaSatuan: 60_000_000,
    kuantitas: 1,
    diskon: 0,
    jenis: 'umum',
  });

  const keluaran1 = [item1, item2];
  const keluaran2 = [item3];

  const makeTotals = (items: typeof keluaran1) => ({
    totalDpp: items.reduce((s, i) => s + i.dpp, 0),
    totalDppNilaiLain: items.reduce((s, i) => s + i.dppNilaiLain, 0),
    totalPpn: items.reduce((s, i) => s + i.ppn, 0),
    totalPpnBm: items.reduce((s, i) => s + i.ppnBm, 0),
  });

  return [
    {
      id: 'faktur-1',
      profileId,
      createdAt: '2026-11-27T14:20:00.000Z',
      jenisFaktur: 'KELUARAN',
      npwpPenjual: '0123456789012000',
      nitkuPenjual: '0123456789012000000001',
      kodeTransaksi: '04',
      tanggalFaktur: '2026-11-27',
      nomorFaktur: '010.000-26.00000001',
      namaPembeli: 'PT Sinar Abadi Logistik',
      npwpPembeli: '0987654321098000',
      nitkuPembeli: '0987654321098000000001',
      alamatPembeli: 'Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan',
      items: keluaran1,
      ...makeTotals(keluaran1),
      dapatDikreditkan: false,
    },
    {
      id: 'faktur-2',
      profileId,
      createdAt: '2026-11-28T11:05:00.000Z',
      jenisFaktur: 'KELUARAN',
      npwpPenjual: '0123456789012000',
      nitkuPenjual: '0123456789012000000001',
      kodeTransaksi: '01',
      tanggalFaktur: '2026-11-28',
      nomorFaktur: '010.000-26.00000002',
      namaPembeli: 'PT Mega Karya Infrastruktur',
      npwpPembeli: '0771234567891000',
      nitkuPembeli: '0771234567891000000001',
      alamatPembeli: 'Jl. HR Rasuna Said Blok X-5, Jakarta Selatan',
      items: keluaran2,
      ...makeTotals(keluaran2),
      dapatDikreditkan: false,
    },
    {
      id: 'faktur-3',
      profileId,
      createdAt: '2026-11-22T09:40:00.000Z',
      jenisFaktur: 'MASUKAN',
      npwpPenjual: '0345678901234000',
      nitkuPenjual: '0345678901234000000001',
      kodeTransaksi: '01',
      tanggalFaktur: '2026-11-22',
      nomorFaktur: '011.000-26.00000101',
      namaPembeli: 'PT Sinar Abadi Logistik',
      npwpPembeli: '0123456789012000',
      nitkuPembeli: '0123456789012000000001',
      alamatPembeli: 'Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan',
      items: [item4],
      ...makeTotals([item4]),
      dapatDikreditkan: true,
    },
  ];
}

function buildSeedUmkm(profileId: string): UmkmData {
  const omzet = [
    68_000_000, 74_500_000, 82_000_000, 91_000_000, 86_500_000, 98_000_000,
    112_000_000, 105_000_000, 118_000_000, 124_000_000, 131_000_000, 0,
  ];

  return {
    id: 'umkm-1',
    profileId,
    profile: {
      namaUsaha: 'UD Berkah Mandiri Digital',
      npwp: '3174051208890003',
      tahunPajak: TAHUN,
      jenisWp: 'OP',
    },
    months: MASA_PAJAK_ALL.map((bulanNama, bulanIndex) => ({
      bulanIndex,
      bulanNama,
      omzet: omzet[bulanIndex] ?? 0,
    })),
  };
}

function buildSeedPphBadan(profileId: string): PphBadanYearData {
  return {
    id: 'pphbadan-1',
    profileId,
    tahun: TAHUN,
    peredaranBruto: 12_500_000_000,
    biayaFiskal: 10_900_000_000,
    koreksiPositif: [
      { id: 'adj-1', label: 'Biaya entertainment tanpa daftar nominatif', nilai: 45_000_000 },
      { id: 'adj-2', label: 'Sanksi administrasi pajak', nilai: 12_000_000 },
      { id: 'adj-3', label: 'Penyusutan kendaraan tidak sesuai ketentuan', nilai: 28_000_000 },
    ],
    koreksiNegatif: [
      { id: 'adj-4', label: 'Penghasilan bunga deposito (PPh final)', nilai: 30_000_000 },
    ],
    penghasilanFinal: 85_000_000,
    penghasilanTidakKenaPajak: 0,
    penghasilanNetoLuarNegeri: 0,
    kreditPph22: 15_000_000,
    kreditPph23: 42_000_000,
    kreditPph24: 0,
    kreditPph25: 120_000_000,
    pphDibayarDimukaLainnya: 0,
    ppnMasukanDikreditkan: 780_000_000,
    ppnKeluaran: 1_045_000_000,
    catatan: 'Data contoh untuk simulasi SPT 1771.',
  };
}

function buildSeedBilling(profileId: string): BillingRecord[] {
  const rows: {
    jenisSetoranKey: string;
    masaPajak: string;
    tahunPajak: number;
    jumlahSetor: number;
    uraian: string;
    status: BillingRecord['status'];
    jatuhTempo: string;
  }[] = [
    {
      jenisSetoranKey: 'PPH21_MASA',
      masaPajak: 'November',
      tahunPajak: TAHUN,
      jumlahSetor: 4_312_500,
      uraian: 'PPh 21 masa November 2026',
      status: 'TERKIRIM',
      jatuhTempo: '2026-12-10',
    },
    {
      jenisSetoranKey: 'PPN_DALAM_NEGERI',
      masaPajak: 'November',
      tahunPajak: TAHUN,
      jumlahSetor: 200_750_000,
      uraian: 'PPN kurang bayar masa November 2026',
      status: 'DRAFT',
      jatuhTempo: '2026-12-31',
    },
    {
      jenisSetoranKey: 'PPH42_SEWA',
      masaPajak: 'November',
      tahunPajak: TAHUN,
      jumlahSetor: 6_000_000,
      uraian: 'PPh 4(2) sewa tanah/bangunan November 2026',
      status: 'TERBAYAR',
      jatuhTempo: '2026-12-10',
    },
  ];

  return rows.map((row, idx) => {
    const jenis = getJenisSetoran(row.jenisSetoranKey);
    return {
      id: `billing-${idx + 1}`,
      profileId,
      createdAt: new Date(Date.UTC(2026, 11, 1 + idx, 1, 0)).toISOString(),
      kodeBilling: generateKodeBilling({
        kodeMap: jenis.kodeMap,
        kodeKap: jenis.kodeKap,
        sequenceSeed: 100_001 + idx,
      }),
      jenisSetoranKey: row.jenisSetoranKey,
      kodeMap: jenis.kodeMap,
      kodeKap: jenis.kodeKap,
      masaPajak: row.masaPajak,
      tahunPajak: row.tahunPajak,
      jumlahSetor: row.jumlahSetor,
      uraian: row.uraian,
      status: row.status,
      jatuhTempo: row.jatuhTempo,
    };
  });
}

function buildSeedDocuments(profileId: string): ArchiveDoc[] {
  return [
    {
      id: 'doc-1',
      profileId,
      createdAt: '2026-11-28T02:00:00.000Z',
      nama: 'SPT Masa PPN November 2026 (1111)',
      kategori: 'SPT',
      ukuran: 0,
      tipe: 'application/pdf',
      catatan: 'Dilaporkan melalui Coretax DJP.',
    },
    {
      id: 'doc-2',
      profileId,
      createdAt: '2026-11-30T02:00:00.000Z',
      nama: 'Bukti Potong PPh 21 — Budi Santoso',
      kategori: 'Bukti Potong',
      ukuran: 0,
      tipe: 'application/pdf',
      catatan: 'Arsip bukti potong masa November.',
    },
  ];
}

export function createSeedData(): AppData {
  const profiles = createSeedProfiles();
  const activeProfileId = profiles[0].id;

  return {
    version: APP_DATA_VERSION,
    profiles,
    settings: {
      activeProfileId,
      masaPajakAktif: 'November',
      tahunPajakAktif: TAHUN,
      reminderLeadDays: 14,
      tarifPpn: 12,
      tarifPphBadan: 22,
    },
    pph21Records: buildSeedPph21(activeProfileId),
    potputRecords: buildSeedPotput(activeProfileId),
    fakturRecords: buildSeedFaktur('profil-2'),
    pphBadanYears: [buildSeedPphBadan('profil-2')],
    umkmList: [buildSeedUmkm(activeProfileId)],
    billingRecords: buildSeedBilling('profil-2'),
    documents: buildSeedDocuments('profil-2'),
    auditLog: [],
  };
}
