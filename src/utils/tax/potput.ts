import type { PotputPasal } from '../../types/tax';

export interface PotputObjectOption {
  key: string;
  pasal: PotputPasal;
  label: string;
  tarif: number; // persen
  dasarHukum: string;
  final: boolean; // true = PPh final (tidak dapat dikreditkan)
}

/**
 * Katalog objek pemotongan/pemungutan untuk e-Bupot Unifikasi.
 * PPh 21 dipisahkan pada modulnya sendiri; PPN dihitung pada modul PPN.
 */
export const POTPUT_OBJECT_OPTIONS: PotputObjectOption[] = [
  /* ----------------------------- PPh Pasal 23 ----------------------------- */
  {
    key: 'PPH23_JASA',
    pasal: 'PPh 23',
    label: 'Jasa teknik, manajemen, konsultan, dan jasa lain (PMK 141/2015)',
    tarif: 2,
    dasarHukum: 'PPh Pasal 23 ayat (1) huruf c — tarif 2% dari jumlah bruto',
    final: false,
  },
  {
    key: 'PPH23_SEWA_HARTA',
    pasal: 'PPh 23',
    label: 'Sewa harta selain tanah dan/atau bangunan',
    tarif: 2,
    dasarHukum: 'PPh Pasal 23 ayat (1) huruf c — tarif 2% dari jumlah bruto',
    final: false,
  },
  {
    key: 'PPH23_DIVIDEN',
    pasal: 'PPh 23',
    label: 'Dividen',
    tarif: 15,
    dasarHukum: 'PPh Pasal 23 ayat (1) huruf a — tarif 15%',
    final: false,
  },
  {
    key: 'PPH23_ROYALTI',
    pasal: 'PPh 23',
    label: 'Royalti',
    tarif: 15,
    dasarHukum: 'PPh Pasal 23 ayat (1) huruf a — tarif 15%',
    final: false,
  },
  {
    key: 'PPH23_BUNGA',
    pasal: 'PPh 23',
    label: 'Bunga (selain bunga bank dan bunga obligasi)',
    tarif: 15,
    dasarHukum: 'PPh Pasal 23 ayat (1) huruf a — tarif 15%',
    final: false,
  },
  {
    key: 'PPH23_HADIAH',
    pasal: 'PPh 23',
    label: 'Hadiah, penghargaan, bonus, dan sejenisnya',
    tarif: 15,
    dasarHukum: 'PPh Pasal 23 ayat (1) huruf a — tarif 15%',
    final: false,
  },

  /* ----------------------------- PPh Pasal 26 ----------------------------- */
  {
    key: 'PPH26_DEFAULT',
    pasal: 'PPh 26',
    label: 'Penghasilan WP luar negeri (tarif umum)',
    tarif: 20,
    dasarHukum: 'PPh Pasal 26 ayat (1) — tarif 20% dari jumlah bruto',
    final: true,
  },
  {
    key: 'PPH26_TREATY',
    pasal: 'PPh 26',
    label: 'Penghasilan WP luar negeri (tarif P3B / tax treaty)',
    tarif: 10,
    dasarHukum: 'P3B (tax treaty) — tarif disesuaikan per negara mitra',
    final: true,
  },

  /* ---------------------------- PPh Pasal 4(2) ---------------------------- */
  {
    key: 'PPH42_SEWA_TB',
    pasal: 'PPh 4(2)',
    label: 'Sewa tanah dan/atau bangunan',
    tarif: 10,
    dasarHukum: 'PP 34/2017 — tarif 10% dari jumlah bruto',
    final: true,
  },
  {
    key: 'PPH42_KONSTRUKSI_KECIL',
    pasal: 'PPh 4(2)',
    label: 'Jasa konstruksi — kualifikasi usaha kecil',
    tarif: 1.75,
    dasarHukum: 'PP 9/2022 — tarif 1,75%',
    final: true,
  },
  {
    key: 'PPH42_KONSTRUKSI_MENENGAH',
    pasal: 'PPh 4(2)',
    label: 'Jasa konstruksi — kualifikasi menengah',
    tarif: 2.65,
    dasarHukum: 'PP 9/2022 — tarif 2,65%',
    final: true,
  },
  {
    key: 'PPH42_KONSTRUKSI_BESAR',
    pasal: 'PPh 4(2)',
    label: 'Jasa konstruksi — kualifikasi besar',
    tarif: 4,
    dasarHukum: 'PP 9/2022 — tarif 4%',
    final: true,
  },
  {
    key: 'PPH42_KONSTRUKSI_TANPA_KUALIFIKASI',
    pasal: 'PPh 4(2)',
    label: 'Jasa konstruksi — tanpa kualifikasi usaha',
    tarif: 4,
    dasarHukum: 'PP 9/2022 — tarif 4%',
    final: true,
  },
  {
    key: 'PPH42_KONSTRUKSI_PERENCANAAN_KECIL',
    pasal: 'PPh 4(2)',
    label: 'Jasa konsultansi konstruksi — kualifikasi kecil',
    tarif: 3.5,
    dasarHukum: 'PP 9/2022 — tarif 3,5%',
    final: true,
  },
  {
    key: 'PPH42_KONSTRUKSI_PERENCANAAN_MENENGAH',
    pasal: 'PPh 4(2)',
    label: 'Jasa konsultansi konstruksi — kualifikasi menengah',
    tarif: 4.25,
    dasarHukum: 'PP 9/2022 — tarif 4,25%',
    final: true,
  },
  {
    key: 'PPH42_KONSTRUKSI_PERENCANAAN_BESAR',
    pasal: 'PPh 4(2)',
    label: 'Jasa konsultansi konstruksi — kualifikasi besar',
    tarif: 6,
    dasarHukum: 'PP 9/2022 — tarif 6%',
    final: true,
  },
  {
    key: 'PPH42_PENGALIHAN_TB',
    pasal: 'PPh 4(2)',
    label: 'Pengalihan hak atas tanah dan/atau bangunan',
    tarif: 2.5,
    dasarHukum: 'PP 34/2016 — tarif 2,5% dari nilai pengalihan',
    final: true,
  },
  {
    key: 'PPH42_PENGALIHAN_RSH',
    pasal: 'PPh 4(2)',
    label: 'Pengalihan rumah sederhana / rumah susun sederhana',
    tarif: 1,
    dasarHukum: 'PP 34/2016 — tarif 1% dari nilai pengalihan',
    final: true,
  },
  {
    key: 'PPH42_DIVIDEN',
    pasal: 'PPh 4(2)',
    label: 'Dividen (dikecualikan / diinvestasikan)',
    tarif: 0,
    dasarHukum: 'UU HPP & PP 9/2021 — dikecualikan dari objek pajak bila diinvestasikan',
    final: true,
  },
  {
    key: 'PPH42_BUNGA_DEPOSITO',
    pasal: 'PPh 4(2)',
    label: 'Bunga deposito, tabungan, dan diskonto SBI',
    tarif: 20,
    dasarHukum: 'PP 131/2000 — tarif 20%',
    final: true,
  },
  {
    key: 'PPH42_BUNGA_OBLIGASI',
    pasal: 'PPh 4(2)',
    label: 'Bunga dan diskonto obligasi',
    tarif: 10,
    dasarHukum: 'PP 91/2021 — tarif 10%',
    final: true,
  },
  {
    key: 'PPH42_HADIAH_UNDIAN',
    pasal: 'PPh 4(2)',
    label: 'Hadiah undian',
    tarif: 25,
    dasarHukum: 'PP 132/2000 — tarif 25%',
    final: true,
  },
  {
    key: 'PPH42_SAHAM_BURSA',
    pasal: 'PPh 4(2)',
    label: 'Transaksi penjualan saham di bursa efek',
    tarif: 0.1,
    dasarHukum: 'PP 41/1994 jo. PP 14/1997 — tarif 0,1%',
    final: true,
  },

  /* ----------------------------- PPh Pasal 22 ----------------------------- */
  {
    key: 'PPH22_IMPOR_API',
    pasal: 'PPh 22',
    label: 'PPh 22 impor — importir memiliki API',
    tarif: 2.5,
    dasarHukum: 'PPh Pasal 22 — tarif 2,5% dari nilai impor',
    final: false,
  },
  {
    key: 'PPH22_IMPOR_NON_API',
    pasal: 'PPh 22',
    label: 'PPh 22 impor — importir tanpa API',
    tarif: 7.5,
    dasarHukum: 'PPh Pasal 22 — tarif 7,5% dari nilai impor',
    final: false,
  },
  {
    key: 'PPH22_IMPOR_BARANG_TERTENTU',
    pasal: 'PPh 22',
    label: 'PPh 22 impor — barang tertentu',
    tarif: 10,
    dasarHukum: 'PPh Pasal 22 — tarif 10% dari nilai impor',
    final: false,
  },
  {
    key: 'PPH22_PEMERINTAH',
    pasal: 'PPh 22',
    label: 'Pemungutan oleh instansi pemerintah (bendahara)',
    tarif: 1.5,
    dasarHukum: 'PPh Pasal 22 — tarif 1,5% dari harga pembelian',
    final: false,
  },
  {
    key: 'PPH22_BUMN',
    pasal: 'PPh 22',
    label: 'Pemungutan oleh BUMN / BUMD',
    tarif: 1.5,
    dasarHukum: 'PPh Pasal 22 — tarif 1,5% dari harga pembelian',
    final: false,
  },
  {
    key: 'PPH22_BARANG_SANGAT_MEWAH',
    pasal: 'PPh 22',
    label: 'Penjualan barang sangat mewah',
    tarif: 5,
    dasarHukum: 'PMK 96/2023 — tarif 5%',
    final: false,
  },

  /* ----------------------------- PPh Pasal 15 ----------------------------- */
  {
    key: 'PPH15_PELAYARAN_DN',
    pasal: 'PPh 15',
    label: 'Pelayaran dalam negeri (PPh final)',
    tarif: 1.2,
    dasarHukum: 'KMK 416/1996 — norma 4% × tarif 30% = 1,2%',
    final: true,
  },
  {
    key: 'PPH15_PELAYARAN_LN',
    pasal: 'PPh 15',
    label: 'Pelayaran luar negeri (PPh final)',
    tarif: 2.64,
    dasarHukum: 'KMK 417/1996 — 2,64% dari peredaran bruto',
    final: true,
  },
  {
    key: 'PPH15_PENERBANGAN_DN',
    pasal: 'PPh 15',
    label: 'Penerbangan dalam negeri (PPh final)',
    tarif: 1.8,
    dasarHukum: 'KMK 475/1996 — 1,8% dari peredaran bruto',
    final: true,
  },
  {
    key: 'PPH15_PENERBANGAN_LN',
    pasal: 'PPh 15',
    label: 'Penerbangan luar negeri (PPh final)',
    tarif: 2.64,
    dasarHukum: 'KMK 475/1996 — 2,64% dari peredaran bruto',
    final: true,
  },
];

export const POTPUT_PASAL_OPTIONS: PotputPasal[] = [
  'PPh 23',
  'PPh 26',
  'PPh 4(2)',
  'PPh 22',
  'PPh 15',
];

export function getPotputOption(key: string): PotputObjectOption {
  return (
    POTPUT_OBJECT_OPTIONS.find((o) => o.key === key) ?? POTPUT_OBJECT_OPTIONS[0]
  );
}

export interface PotputCalcResult {
  objekLabel: string;
  pasal: PotputPasal;
  tarif: number;
  final: boolean;
  pphDipotong: number;
  jumlahBersih: number;
  ppnTerkait: number;
}

/**
 * Menghitung pemotongan PPh serta PPN terkait (opsional).
 * PPN default memakai skema PMK 131/2024: 12% × (11/12 × DPP) = efektif 11%.
 */
export function calculatePotput(params: {
  objekKey: string;
  nilaiBruto: number;
  tarifOverride?: number;
  kenaPpn?: boolean;
  tarifPpn?: number; // persen, default 12
}): PotputCalcResult {
  const option = getPotputOption(params.objekKey);
  const tarif =
    typeof params.tarifOverride === 'number' && params.tarifOverride >= 0
      ? params.tarifOverride
      : option.tarif;

  const bruto = Math.max(0, params.nilaiBruto);
  const pphDipotong = Math.round((bruto * tarif) / 100);
  const jumlahBersih = Math.max(0, bruto - pphDipotong);

  let ppnTerkait = 0;
  if (params.kenaPpn) {
    const tarifPpn = params.tarifPpn ?? 12;
    const dppNilaiLain = (11 / 12) * bruto;
    ppnTerkait = Math.round((dppNilaiLain * tarifPpn) / 100);
  }

  return {
    objekLabel: option.label,
    pasal: option.pasal,
    tarif,
    final: option.final,
    pphDipotong,
    jumlahBersih,
    ppnTerkait,
  };
}
