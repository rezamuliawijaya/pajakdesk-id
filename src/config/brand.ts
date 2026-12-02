/**
 * Sumber tunggal identitas merek.
 *
 * Menukar nama produk, tagline, atau judul dokumen cukup diubah di berkas ini;
 * tidak ada nama merek yang ditulis ulang di komponen.
 */
export const BRAND = {
  /** Nama produk yang tampil di antarmuka. */
  nama: 'Kertas Kerja',

  /** Bentuk tanpa spasi, untuk nama berkas dan atribut. */
  namaRapat: 'KertasKerja',

  /** Satu baris pendamping di bawah nama produk. */
  tagline: 'Kertas kerja pajak, lokal',

  /** Judul dokumen untuk <title>. */
  judulDokumen: 'Kertas Kerja: Pengelolaan dan Perhitungan Pajak Indonesia',

  /** Awalan nama berkas backup dan ekspor. */
  awalanBerkas: 'KertasKerja',

  /** Keterangan sifat penyimpanan lokal, dipakai di sidebar dan dokumentasi. */
  catatanLokal:
    'Data tersimpan otomatis di browser (localStorage), tanpa dikirim ke server eksternal.',
} as const;
