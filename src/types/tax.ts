/* ============================================================================
 * PajakDesk ID — Domain model
 * Cakupan: PPh 21 (5 skema), PPh Potong/Pungut Unifikasi (23/26/4(2)/22/15),
 * PPN (keluaran & masukan), PPh Badan (1771 + Pasal 31E), PPh Final UMKM,
 * e-Billing (kode MAP/KAP), kalender kepatuhan, dan arsip dokumen.
 * ==========================================================================*/

export type NavTab =
  | 'dashboard'
  | 'profil'
  | 'pph21'
  | 'potput'
  | 'ppn'
  | 'pphBadan'
  | 'umkm'
  | 'billing'
  | 'kalender'
  | 'kalkulator'
  | 'arsip'
  | 'settings';

export const APP_DATA_VERSION = 2;

/* -------------------------------------------------------------------------- */
/* Profil Wajib Pajak                                                          */
/* --------------------------------------------------------------------------*/

export type JenisWp = 'OP' | 'BADAN';

export interface TaxProfile {
  id: string;
  nama: string;
  jenisWp: JenisWp;
  npwpNik: string; // 16 digit (NPWP 16 / NIK)
  nitku: string; // 22 digit
  alamat: string;
  email: string;
  telepon: string;
  statusPkp: boolean;
  klu: string; // Klasifikasi Lapangan Usaha
  createdAt: string;
}

/* -------------------------------------------------------------------------- */
/* PPh 21                                                                      */
/* --------------------------------------------------------------------------*/

export type PtkpStatus =
  | 'TK/0'
  | 'TK/1'
  | 'TK/2'
  | 'TK/3'
  | 'K/0'
  | 'K/1'
  | 'K/2'
  | 'K/3';

export type TerCategory = 'A' | 'B' | 'C';

export type SkemaPph21 =
  | 'TER_BULANAN' // pegawai tetap, masa Jan–Nov (PP 58/2023)
  | 'PS17_DESEMBER' // pegawai tetap, masa Desember (Pasal 17 UU HPP)
  | 'PESANGON' // uang pesangon / manfaat pensiun (PP 68/2009, final)
  | 'BUKAN_PEGAWAI' // bukan pegawai / tenaga ahli (50% dasar, Pasal 17)
  | 'HARIAN'; // pegawai tidak tetap / harian (PP 58/2023 lampiran)

export interface Pph21Record {
  id: string;
  profileId: string;
  createdAt: string;
  skema: SkemaPph21;
  namaPenerima: string;
  nikNpwp: string;
  masaPajak: string; // Januari..Desember
  tahun: number;
  ptkp: PtkpStatus;
  kategoriTer: TerCategory;
  gajiPokok: number;
  tunjangan: number;
  bonusThr: number;
  penghasilanBruto: number;
  dasarPengenaan: number; // sesudah pengurang sesuai skema
  tarif: number; // persen efektif
  pph21Terutang: number;
  keterangan?: string;
}

export interface AnnualPph21Input {
  brutoSetahun: number;
  iuranPensiunSetahun: number;
  ptkp: PtkpStatus;
  pph21SudahDipotongJanNov: number;
}

export interface Pasal17Breakdown {
  lapisan: string;
  tarif: number;
  dasarPengenaan: number;
  pajak: number;
}

export interface AnnualPph21Result {
  brutoSetahun: number;
  biayaJabatan: number;
  iuranPensiunSetahun: number;
  penghasilanNetoSetahun: number;
  ptkpAmount: number;
  pkp: number;
  pph21Setahun: number;
  pph21SudahDipotongJanNov: number;
  selisihDesember: number;
  breakdown: Pasal17Breakdown[];
}

/* -------------------------------------------------------------------------- */
/* PPh Potong / Pungut Unifikasi (23, 26, 4(2), 22, 15)                        */
/* --------------------------------------------------------------------------*/

export type PotputPasal = 'PPh 23' | 'PPh 26' | 'PPh 4(2)' | 'PPh 22' | 'PPh 15';

export interface PotputRecord {
  id: string;
  profileId: string;
  createdAt: string;
  tanggal: string; // YYYY-MM-DD
  nomorBukti: string;
  pasal: PotputPasal;
  objekKey: string;
  objekLabel: string;
  lawanTransaksi: string;
  npwpNik: string; // 16 digit
  tarif: number; // persen
  nilaiBruto: number;
  pphDipotong: number;
  jumlahBersih: number;
  ppnTerkait: number; // PPN yang dipungut bersamaan (0 bila tidak ada)
  keterangan?: string;
}

/* -------------------------------------------------------------------------- */
/* PPN — Faktur Pajak (keluaran & masukan)                                     */
/* --------------------------------------------------------------------------*/

export type JenisBarangFaktur = 'umum' | 'mewah';
export type JenisFaktur = 'KELUARAN' | 'MASUKAN';

export interface FakturItem {
  id: string;
  nama: string;
  hargaSatuan: number;
  kuantitas: number;
  diskon: number;
  jenis: JenisBarangFaktur;
  dpp: number;
  dppNilaiLain: number;
  ppn: number;
  ppnBm: number;
}

export interface FakturRecord {
  id: string;
  profileId: string;
  createdAt: string;
  jenisFaktur: JenisFaktur;
  npwpPenjual: string;
  nitkuPenjual: string;
  kodeTransaksi: string; // 01 - 10
  tanggalFaktur: string; // YYYY-MM-DD
  nomorFaktur: string;
  namaPembeli: string;
  npwpPembeli: string;
  nitkuPembeli: string;
  alamatPembeli: string;
  items: FakturItem[];
  totalDpp: number;
  totalDppNilaiLain: number;
  totalPpn: number;
  totalPpnBm: number;
  dapatDikreditkan: boolean; // relevan untuk faktur masukan
}

export interface PpnSptSummary {
  tahun: number;
  masaPajak: string;
  ppnKeluaran: number;
  ppnMasukan: number;
  ppnKurangLebihBayar: number; // positif = kurang bayar (PPh 1111 pos 15), negatif = lebih bayar
  totalDppKeluaran: number;
  totalDppMasukan: number;
  jumlahFakturKeluaran: number;
  jumlahFakturMasukan: number;
}

/* -------------------------------------------------------------------------- */
/* PPh Badan — SPT 1771 + fasilitas Pasal 31E                                  */
/* --------------------------------------------------------------------------*/

export interface PphBadanAdjustment {
  id: string;
  label: string;
  nilai: number;
}

export interface PphBadanYearData {
  id: string;
  profileId: string;
  tahun: number;
  peredaranBruto: number;
  biayaFiskal: number; // biaya 3M yang boleh dikurangkan
  koreksiPositif: PphBadanAdjustment[];
  koreksiNegatif: PphBadanAdjustment[];
  penghasilanFinal: number; // penghasilan objek PPh final (dikeluarkan dari PKP)
  penghasilanTidakKenaPajak: number;
  penghasilanNetoLuarNegeri: number; // untuk kredit PPh 24
  kreditPph22: number;
  kreditPph23: number;
  kreditPph24: number;
  kreditPph25: number; // angsuran PPh 25 yang telah disetor
  pphDibayarDimukaLainnya: number;
  ppnMasukanDikreditkan: number;
  ppnKeluaran: number;
  catatan?: string;
}

export interface PphBadanResult {
  peredaranBruto: number;
  penghasilanNetoFiskal: number;
  koreksiPositifTotal: number;
  koreksiNegatifTotal: number;
  penghasilanFinal: number;
  penghasilanTidakKenaPajak: number;
  pkpSebelumFasilitas: number;
  pkpDapatFasilitas: number; // bagian yang mendapat pengurangan 50% (Pasal 31E)
  pkpTidakDapatFasilitas: number;
  pphDapatFasilitas: number;
  pphTidakDapatFasilitas: number;
  pphBadanTerutang: number;
  kreditPajakTotal: number;
  pphKurangLebihBayar: number; // positif = kurang bayar (PPh 29), negatif = lebih bayar (28A)
  angsuranPph25TahunBerikutnya: number;
  eligiblePasal31E: boolean;
  ppnKurangLebihBayar: number;
}

/* -------------------------------------------------------------------------- */
/* PPh Final UMKM                                                              */
/* --------------------------------------------------------------------------*/

export type JenisWpUmkm = 'OP' | 'BADAN';

export interface UmkmProfile {
  namaUsaha: string;
  npwp: string;
  tahunPajak: number;
  jenisWp: JenisWpUmkm;
}

export interface UmkmMonthlyEntry {
  bulanIndex: number; // 0-11
  bulanNama: string;
  omzet: number;
}

export interface UmkmData {
  id: string;
  profileId: string;
  profile: UmkmProfile;
  months: UmkmMonthlyEntry[];
}

export interface UmkmMonthCalculation {
  bulanIndex: number;
  bulanNama: string;
  omzet: number;
  akumulasiOmzet: number;
  omzetBebasPajak: number;
  omzetKenaPajak: number;
  pphFinal: number;
}

export interface UmkmSummaryResult {
  rows: UmkmMonthCalculation[];
  totalOmzet: number;
  totalOmzetBebasPajak: number;
  totalOmzetKenaPajak: number;
  totalPphFinal: number;
  persentaseTerhadapPlafon: number;
  statusPlafon: 'aman' | 'mendekati' | 'melebihi';
}

/* -------------------------------------------------------------------------- */
/* e-Billing                                                                   */
/* --------------------------------------------------------------------------*/

export type BillingStatus = 'DRAFT' | 'TERKIRIM' | 'TERBAYAR';

export interface BillingRecord {
  id: string;
  profileId: string;
  createdAt: string;
  kodeBilling: string; // 15 digit
  jenisSetoranKey: string;
  kodeMap: string;
  kodeKap: string;
  masaPajak: string;
  tahunPajak: number;
  jumlahSetor: number;
  uraian: string;
  status: BillingStatus;
  jatuhTempo: string;
  ntpn?: string; // Nomor Transaksi Penerimaan Negara
}

/* -------------------------------------------------------------------------- */
/* Arsip Dokumen                                                               */
/* --------------------------------------------------------------------------*/

export interface ArchiveDoc {
  id: string;
  profileId: string;
  createdAt: string;
  nama: string;
  kategori: string;
  ukuran: number; // bytes
  tipe: string; // mime
  dataUrl?: string; // hanya untuk berkas kecil
  catatan?: string;
}

/* -------------------------------------------------------------------------- */
/* Pengaturan aplikasi                                                         */
/* --------------------------------------------------------------------------*/

export interface AppSettings {
  activeProfileId: string;
  masaPajakAktif: string;
  tahunPajakAktif: number;
  reminderLeadDays: number;
  tarifPpn: number; // persen, default 12
  tarifPphBadan: number; // persen, default 22
}

export interface AuditEntry {
  id: string;
  at: string; // ISO
  action: 'tambah' | 'ubah' | 'hapus' | 'hapus-semua' | 'restore' | 'reset';
  modul: string;
  detail: string;
}

export interface AppData {
  version: number;
  profiles: TaxProfile[];
  settings: AppSettings;
  pph21Records: Pph21Record[];
  potputRecords: PotputRecord[];
  fakturRecords: FakturRecord[];
  pphBadanYears: PphBadanYearData[];
  umkmList: UmkmData[];
  billingRecords: BillingRecord[];
  documents: ArchiveDoc[];
  auditLog?: AuditEntry[];
}
