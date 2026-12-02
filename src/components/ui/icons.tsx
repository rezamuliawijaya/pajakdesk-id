import React from 'react';

/**
 * Set ikon "Kertas Kerja".
 *
 * Aturan gambar (alasan lengkap ada di DESIGN.md bagian 7):
 * - grid 24, tebal garis 1,5, ujung dan sambungan persegi, bukan bulat.
 *   Ujung bulat adalah bahasa pustaka ikon umum; ujung persegi memberi kesan
 *   gambar teknik, sesuai sifat aplikasi ini sebagai lembar kerja.
 * - tiap bentuk dipilih karena isi modulnya, bukan karena bentuknya lucu.
 *   Contoh: PPN memakai dua anak panah berlawanan karena inti PPN adalah
 *   keluaran dan masukan, bukan karena "dokumen" terlihat rapi.
 * - ikon selalu dekoratif di samping label teks, jadi semua diberi
 *   aria-hidden dan focusable="false".
 */

interface IconProps {
  className?: string;
}

const Svg: React.FC<IconProps & { children: React.ReactNode }> = ({
  children,
  className = 'h-5 w-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="square"
    strokeLinejoin="miter"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    {children}
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Merek                                                                       */
/* -------------------------------------------------------------------------- */

/** Lembar kerja dengan sudut terlipat. Dipakai di sidebar dan favicon. */
export const IkonMerek: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
    <rect
      x="0.5"
      y="0.5"
      width="23"
      height="23"
      rx="3"
      fill="var(--color-tinta-biru)"
      stroke="var(--color-kuningan)"
      strokeWidth="1"
    />
    <path d="M7 5h6.5L18 9.5V19H7z" fill="var(--color-kertas)" />
    <path d="M13.5 5 18 9.5h-4.5z" fill="var(--color-kuningan)" />
    <path
      d="M9.5 12.5h6M9.5 15.5h4"
      stroke="var(--color-tinta-biru)"
      strokeWidth="1.2"
    />
  </svg>
);

/** Lembar bergaris, lambang kertas kerja tanpa bingkai. */
export const IkonLembar: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M6 3h8l4 4v14H6z" />
    <path d="M14 3v4h4" />
    <path d="M9 11h6M9 15h6M9 19h4" />
  </Svg>
);

/* -------------------------------------------------------------------------- */
/* Navigasi modul                                                              */
/* -------------------------------------------------------------------------- */

/** Ringkasan: lembar ledger dengan kepala dan baris. */
export const IkonRingkasan: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M4 4h16v16H4z" />
    <path d="M4 8.5h16" />
    <path d="M7.5 12h9M7.5 15.5h5" />
  </Svg>
);

/** Profil wajib pajak: kartu identitas dengan foto dan dua baris data. */
export const IkonKartuIdentitas: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M2.5 6h19v12h-19z" />
    <path d="M5 9h4v5H5z" />
    <path d="M11.5 10h7M11.5 13.5h4.5" />
  </Svg>
);

/** PPh 21 / 26: bukti potong, slip dengan garis sobekan di atasnya. */
export const IkonBuktiPotong: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M5 6h14v14H5z" />
    <path d="M5 10h14" strokeDasharray="2 2" />
    <path d="M8 13.5h8M8 17h5" />
  </Svg>
);

/** Potput unifikasi: beberapa bukti potong bertumpuk dalam satu daftar. */
export const IkonTumpukNota: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M8.5 3.5h11v12h-11z" />
    <path d="M4.5 8.5h11v12h-11z" />
    <path d="M7.5 12.5h5M7.5 16.5h5" />
  </Svg>
);

/** PPh Badan: perhitungan bertahap dari peredaran bruto sampai PPh 29. */
export const IkonBertahap: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M3 20.5h18" />
    <path d="M4.5 20.5h3.5v-4h4v-4h4v-4h3.5" />
  </Svg>
);

/** PPN: arah keluaran dan masukan berlawanan. */
export const IkonDuaArah: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M3.5 9h13.5" />
    <path d="M14.5 6 18 9l-3.5 3" />
    <path d="M20.5 15H7" />
    <path d="M9.5 12 6 15l3.5 3" />
  </Svg>
);

/** UMKM: usaha kecil dengan tenda dan pintu. */
export const IkonUsaha: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M4 9.5h16" />
    <path d="M5.5 4.5h13l1.5 5h-16z" />
    <path d="M6.5 9.5v10h11v-10" />
    <path d="M10 19.5v-4.5h4v4.5" />
  </Svg>
);

/** e-Billing: kode setoran dengan pita batang dan baris uraian. */
export const IkonKodeSetoran: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M5 3.5h14v17H5z" />
    <path d="M8 6.5v4M11 6.5v5.5M14 6.5v4" />
    <path d="M8 14h8M8 17h5" />
  </Svg>
);

/** Kalender pajak: tanggal jatuh tempo. */
export const IkonKalender: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M3.5 5.5h17v15h-17z" />
    <path d="M3.5 10h17" />
    <path d="M8 3.5v4M16 3.5v4" />
    <path d="M7.5 13.5h3v3h-3z" />
  </Svg>
);

/** Arsip dokumen: berkas yang disimpan. */
export const IkonBerkas: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M3 6.5h6l2 2.5h10V20.5H3z" />
    <path d="M7 14.5h8" />
  </Svg>
);

/** Kalkulator pajak: alat hitung cepat. */
export const IkonKalkulator: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M5.5 3h13v18h-13z" />
    <path d="M8 6h8v3.5H8z" />
    <path d="M8 12h2v2H8zM11.5 12h2v2h-2zM15 12h2v2h-2zM8 16h2v2H8zM11.5 16h2v2h-2zM15 16h2v2h-2z" />
  </Svg>
);

/* -------------------------------------------------------------------------- */
/* Tindakan                                                                    */
/* -------------------------------------------------------------------------- */

/** Backup: menyimpan berkas keluar. */
export const IkonUnduh: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M12 3.5V13" />
    <path d="M8.5 9.5 12 13l3.5-3.5" />
    <path d="M5 15.5v5h14v-5" />
  </Svg>
);

/** Restore: memuat berkas masuk. */
export const IkonUnggah: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M12 13V3.5" />
    <path d="M8.5 7 12 3.5 15.5 7" />
    <path d="M5 15.5v5h14v-5" />
  </Svg>
);

/** Kembali ke data awal. */
export const IkonKembalikanAwal: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M6 5.5h9.5a4.5 4.5 0 0 1 0 9H6" />
    <path d="M9 2.5 6 5.5 9 8.5" />
  </Svg>
);

/** Menutup panel atau dialog. */
export const IkonTutup: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);

/** Membuka menu di layar sempit. */
export const IkonMenu: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Svg>
);

/** Penanda daftar yang bisa dibuka. */
export const IkonTurunKe: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M6.5 10 12 15.5 17.5 10" />
  </Svg>
);

/** Menambah catatan baru. */
export const IkonTambah: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

/** Menghapus catatan. */
export const IkonHapus: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M4.5 7h15" />
    <path d="M9.5 7V4h5v3" />
    <path d="M6.5 7l1.2 13.5h8.6L17.5 7" />
    <path d="M10.5 10.5v6.5M13.5 10.5v6.5" />
  </Svg>
);

/** Mencetak lembar kerja. */
export const IkonCetak: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M7.5 8V3.5h9V8" />
    <path d="M4 8h16v8.5h-3.5" />
    <path d="M7.5 16.5h9V21h-9z" />
  </Svg>
);

/** Mencari catatan atau dokumen. */
export const IkonCari: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M5.5 11a5.5 5.5 0 1 1 11 0 5.5 5.5 0 1 1-11 0" />
    <path d="M15.2 15.2 20 20" />
  </Svg>
);

/** Peringatan: batas terlampaui atau jatuh tempo dekat. */
export const IkonPeringatan: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M12 3.5 21.5 20H2.5z" />
    <path d="M12 9.5v5M12 17.5v1" />
  </Svg>
);

/** Aman: di dalam plafon, sudah dibayar, sudah tersimpan. */
export const IkonAman: React.FC<IconProps> = ({ className }) => (
  <Svg className={className}>
    <path d="M4.5 4.5h15v15h-15z" />
    <path d="M8.5 12.2 11 14.7l4.5-5.4" />
  </Svg>
);
