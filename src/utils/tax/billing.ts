/**
 * e-Billing — katalog jenis setoran (Kode MAP/KAP) dan pembuatan Kode Billing.
 *
 * Catatan: Kode Billing (ID Billing) pada sistem DJP/MPN bersifat 15 digit dan
 * diterbitkan oleh sistem. Aplikasi ini membuat kode referensi lokal 15 digit
 * yang tersusun dari Kode MAP (6) + Kode KAP (3) + nomor urut (6) sehingga dapat
 * dipakai sebagai penanda setoran sebelum disetorkan melalui kanal resmi
 * (DJP Online/Coretax, m-banking, atau teller bank persepsi).
 */

export interface JenisSetoranOption {
  key: string;
  label: string;
  pasal: string;
  kodeMap: string;
  kodeKap: string;
  /** true = masa pajak bulanan; false = tahunan (mis. PPh Badan) */
  bulanan: boolean;
}

export const JENIS_SETORAN_OPTIONS: JenisSetoranOption[] = [
  {
    key: 'PPH21_MASA',
    label: 'PPh Pasal 21 — Masa (pegawai)',
    pasal: 'PPh 21',
    kodeMap: '411121',
    kodeKap: '100',
    bulanan: true,
  },
  {
    key: 'PPH21_FINAL',
    label: 'PPh Pasal 21 — Final (pesangon, dll.)',
    pasal: 'PPh 21',
    kodeMap: '411121',
    kodeKap: '402',
    bulanan: true,
  },
  {
    key: 'PPH23',
    label: 'PPh Pasal 23',
    pasal: 'PPh 23',
    kodeMap: '411124',
    kodeKap: '104',
    bulanan: true,
  },
  {
    key: 'PPH26',
    label: 'PPh Pasal 26',
    pasal: 'PPh 26',
    kodeMap: '411127',
    kodeKap: '104',
    bulanan: true,
  },
  {
    key: 'PPH22_IMPOR',
    label: 'PPh Pasal 22 — Impor',
    pasal: 'PPh 22',
    kodeMap: '411126',
    kodeKap: '900',
    bulanan: true,
  },
  {
    key: 'PPH22_BENDAHARA',
    label: 'PPh Pasal 22 — Bendahara/Pemungut',
    pasal: 'PPh 22',
    kodeMap: '411126',
    kodeKap: '100',
    bulanan: true,
  },
  {
    key: 'PPH42_SEWA',
    label: 'PPh Pasal 4(2) — Sewa Tanah/Bangunan',
    pasal: 'PPh 4(2)',
    kodeMap: '411128',
    kodeKap: '402',
    bulanan: true,
  },
  {
    key: 'PPH42_KONSTRUKSI',
    label: 'PPh Pasal 4(2) — Jasa Konstruksi',
    pasal: 'PPh 4(2)',
    kodeMap: '411128',
    kodeKap: '403',
    bulanan: true,
  },
  {
    key: 'PPH42_PENGALIHAN',
    label: 'PPh Pasal 4(2) — Pengalihan Tanah/Bangunan',
    pasal: 'PPh 4(2)',
    kodeMap: '411128',
    kodeKap: '404',
    bulanan: true,
  },
  {
    key: 'PPH42_BUNGA_DEPOSITO',
    label: 'PPh Pasal 4(2) — Bunga Deposito/Tabungan',
    pasal: 'PPh 4(2)',
    kodeMap: '411128',
    kodeKap: '405',
    bulanan: true,
  },
  {
    key: 'PPH42_HADIAH_UNDIAN',
    label: 'PPh Pasal 4(2) — Hadiah Undian',
    pasal: 'PPh 4(2)',
    kodeMap: '411128',
    kodeKap: '409',
    bulanan: true,
  },
  {
    key: 'PPH_FINAL_UMKM',
    label: 'PPh Final UMKM 0,5% (PP 55/2022)',
    pasal: 'PPh Final UMKM',
    kodeMap: '411128',
    kodeKap: '420',
    bulanan: true,
  },
  {
    key: 'PPH15',
    label: 'PPh Pasal 15',
    pasal: 'PPh 15',
    kodeMap: '411128',
    kodeKap: '104',
    bulanan: true,
  },
  {
    key: 'PPH25_BADAN',
    label: 'PPh Pasal 25 — Angsuran PPh Badan',
    pasal: 'PPh Badan',
    kodeMap: '411126',
    kodeKap: '101',
    bulanan: true,
  },
  {
    key: 'PPH29_BADAN',
    label: 'PPh Pasal 29 — Kurang Bayar PPh Badan',
    pasal: 'PPh Badan',
    kodeMap: '411126',
    kodeKap: '200',
    bulanan: false,
  },
  {
    key: 'PPN_DALAM_NEGERI',
    label: 'PPN Dalam Negeri',
    pasal: 'PPN',
    kodeMap: '411211',
    kodeKap: '900',
    bulanan: true,
  },
  {
    key: 'PPN_IMPOR',
    label: 'PPN Impor',
    pasal: 'PPN',
    kodeMap: '411212',
    kodeKap: '900',
    bulanan: true,
  },
  {
    key: 'PPNBM_DALAM_NEGERI',
    label: 'PPnBM Dalam Negeri',
    pasal: 'PPnBM',
    kodeMap: '411221',
    kodeKap: '900',
    bulanan: true,
  },
  {
    key: 'BEA_METERAI',
    label: 'Bea Meterai',
    pasal: 'Bea Meterai',
    kodeMap: '411611',
    kodeKap: '100',
    bulanan: true,
  },
];

export function getJenisSetoran(key: string): JenisSetoranOption {
  return (
    JENIS_SETORAN_OPTIONS.find((o) => o.key === key) ?? JENIS_SETORAN_OPTIONS[0]
  );
}

export const MASA_PAJAK_BILLING = [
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
  'Tahunan',
] as const;

function pad(value: number, length: number): string {
  return String(Math.abs(Math.trunc(value))).padStart(length, '0').slice(-length);
}

/**
 * Membuat Kode Billing 15 digit: Kode MAP (6) + Kode KAP (3) + nomor urut (6).
 */
export function generateKodeBilling(params: {
  kodeMap: string;
  kodeKap: string;
  sequenceSeed?: number;
}): string {
  const seq = pad(params.sequenceSeed ?? Date.now() % 1_000_000, 6);
  return `${params.kodeMap}${params.kodeKap}${seq}`;
}

/** Tanggal jatuh tempo pembayaran menurut jenis setoran & masa pajak. */
export function hitungJatuhTempoBayar(params: {
  bulanan: boolean;
  masaPajak: string;
  tahunPajak: number;
}): string {
  const monthIndex = MASA_PAJAK_BILLING.indexOf(
    params.masaPajak as (typeof MASA_PAJAK_BILLING)[number]
  );

  if (!params.bulanan || monthIndex < 0 || monthIndex > 11) {
    // Tahunan (mis. PPh Badan): akhir April tahun berikutnya
    return `${params.tahunPajak + 1}-04-30`;
  }

  // Bulan berikutnya, tanggal 10
  const nextMonth = monthIndex + 1; // 1-12
  const year = nextMonth > 11 ? params.tahunPajak + 1 : params.tahunPajak;
  const month = (nextMonth % 12) + 1;
  return `${year}-${pad(month, 2)}-10`;
}

export function generateBillingCsv(
  rows: Record<string, string | number>[]
): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v: string | number) => {
    const t = String(v);
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
}
