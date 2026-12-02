<div align="center">

# Kertas Kerja

**Kertas kerja pajak Indonesia — lokal, rapi, tanpa server.**

[![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-All%20rights%20reserved-6b7280)](./)

Aplikasi web *local-first* untuk perhitungan, pencatatan, dan administrasi perpajakan Indonesia. Seluruh data tersimpan di browser Anda — tidak ada server, tidak ada akun, tidak ada data yang dikirim ke pihak ketiga.

[Fitur](#fitur) · [Menjalankan](#menjalankan) · [Struktur Proyek](#struktur-proyek) · [Ketentuan Tarif](#ketentuan-tarif-yang-dipakai) · [Batasan](#batasan)

</div>

---

## Tentang

**Kertas Kerja** adalah kertas kerja digital untuk wajib pajak Indonesia: menghitung kewajiban pajak, mencatat bukti potong dan faktur, menyusun rekap SPT, hingga mengingatkan jatuh tempo — semuanya dalam satu aplikasi yang berjalan sepenuhnya di browser.

Dibangun dengan **React 19 + TypeScript + Vite + Tailwind CSS v4**, ikon `lucide-react`, dan ekspor spreadsheet melalui `xlsx`. Tanpa backend, tanpa router, tanpa koneksi ke sistem DJP.

### Prinsip desain

| Prinsip | Penerapan |
|---|---|
| **Lokal & privat** | Data disimpan di `localStorage`; tidak ada permintaan jaringan setelah aplikasi dimuat |
| **Multi-wajib pajak** | Satu instalasi dapat mengelola beberapa WP (orang pribadi / badan) dengan pemfilteran otomatis |
| **Berdasarkan regulasi** | Setiap modul mencantumkan dasar hukum yang dipakai; tarif mengikuti ketentuan terbaru (UU HPP, PP 58/2023, PMK 131/2024, dll.) |
| **Dapat diaudit** | Riwayat aktivitas, bukti potong cetak, ekspor JSON/XLSX/CSV |

---

## Fitur

### Ringkasan

| Modul | Cakupan |
|---|---|
| **Dashboard** | KPI per wajib pajak, agregat beban pajak, monitoring omzet UMKM, batas waktu terdekat, aktivitas terbaru, checklist kepatuhan |

### Pajak Penghasilan

| Modul | Cakupan | Dasar hukum |
|---|---|---|
| **PPh 21 / 26** | 5 skema: TER bulanan, Pasal 17 Desember, pesangon, bukan pegawai/tenaga ahli, pegawai harian; bukti potong siap cetak | PP 58/2023, PMK 168/2023, PP 68/2009, UU HPP |
| **Potput Unifikasi** | PPh 23, PPh 26 (termasuk treaty), PPh 4(2) lengkap, PPh 22, PPh 15 — 30+ objek pajak dengan tarif otomatis | UU PPh, PMK 141/2015, PP 9/2022, PP 34/2016, PP 34/2017, PP 131/2000, PP 91/2021, PP 132/2000 |
| **PPh Badan** | Kertas kerja SPT 1771: koreksi fiskal, fasilitas Pasal 31E, kredit pajak, PPh 29/28A, angsuran PPh 25 | UU PPh, UU HPP, Pasal 31E |
| **PPh Final UMKM** | Tarif 0,5%, fasilitas bebas pajak Rp 500 juta (OP), plafon Rp 4,8 M, rekap 12 bulan | PP 55/2022 |

### Pajak Pertambahan Nilai

| Modul | Cakupan | Dasar hukum |
|---|---|---|
| **PPN & Faktur** | Faktur keluaran & masukan, DPP Nilai Lain (11/12), PPnBM, XML Coretax `<TaxInvoiceBulk>`, CSV impor e-Faktur, rekap SPT Masa PPN 1111 | PMK 131/2024, UU HPP |

### Administrasi

| Modul | Cakupan |
|---|---|
| **e-Billing** | Katalog 19 jenis setoran (Kode MAP/KAP), pembentukan Kode Billing 15 digit, jatuh tempo otomatis, pelacakan status, ekspor CSV |
| **Kalender Pajak** | Batas waktu bayar & lapor setahun penuh, status keterlambatan, pintasan ke modul terkait |
| **Arsip Dokumen** | Penyimpanan dokumen pajak beserta metadata, filter, unduh, ekspor daftar |
| **Profil Wajib Pajak** | Multi-WP (OP/Badan), NPWP/NIK 16 digit, NITKU 22 digit, status PKP, KLU |

### Alat bantu

| Modul | Cakupan |
|---|---|
| **Kalkulator Pajak** | 7 simulator: PPh 21 (5 sub-mode), Potput, PPN, PPh Badan, UMKM, Bea Meterai, PBB |

---

## Menjalankan

Prasyarat: **Node.js 20+** dan npm.

```bash
git clone https://github.com/rezamuliawijaya/pajakdesk-id.git
cd pajakdesk-id
npm install
npm run dev        # server pengembangan
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan dengan hot reload |
| `npm run build` | Pemeriksaan tipe (`tsc -b`) + bundel produksi ke `dist/` |
| `npm run preview` | Pratinjau hasil build produksi |
| `npm run lint` | Pemeriksaan kualitas kode (oxlint) |
| `npm test` | Unit test formula pajak (vitest) |

Hasil build di `dist/` adalah situs statis dan dapat di-hosting di layanan apa pun (GitHub Pages, Netlify, Vercel, atau server lokal).

---

## Struktur proyek

```
src/
  main.tsx                    entry point
  App.tsx                     state pusat (AppData), handler CRUD, navigasi tab, toast
  index.css                   Tailwind + aturan cetak (@media print)
  config/
    brand.ts                  identitas merek (nama, tagline, judul dokumen)
  hooks/
    useHistory.ts             riwayat undo/redo
  types/
    tax.ts                    seluruh model domain
  data/
    seedData.ts               data contoh awal
  utils/
    formatters.ts             format Rupiah/persen/tanggal, validasi NPWP & NITKU, unduh berkas
    storage.ts                load/save/reset + migrasi skema v1 → v2
    exports.ts                ekspor seluruh modul ke satu buku kerja Excel
    csv.ts                    utilitas CSV
    tax/
      pph21.ts                tabel TER A/B/C, Pasal 17, pesangon, bukan pegawai, harian, PTKP
      potput.ts               katalog objek PPh 23/26/4(2)/22/15 + kalkulator
      ppn.ts                  rekap SPT Masa PPN 1111 (keluaran − masukan)
      pphBadan.ts             SPT 1771 + fasilitas Pasal 31E
      umkm.ts                 PPh Final 0,5% (PP 55/2022)
      fakturPajak.ts          PPN 12% DPP Nilai Lain, XML Coretax, CSV e-Faktur
      billing.ts              katalog MAP/KAP, Kode Billing, jatuh tempo, CSV
      kalender.ts             generator kewajiban & status jatuh tempo
      *.test.ts               unit test nilai acuan (golden values) per formula
  components/
    Layout.tsx                sidebar, header, pemilih WP, backup/restore/reset
    ui/                       ikon kustom dan komponen primitif bersama
    *Module.tsx               satu komponen per modul fitur (dimuat lambat / lazy)
```

---

## Model data

Seluruh state berada dalam satu objek `AppData` yang disimpan di `localStorage` dan ditulis otomatis (dengan *debounce*) setiap kali data berubah:

```ts
interface AppData {
  version: number;
  profiles: TaxProfile[];          // multi wajib pajak
  settings: AppSettings;           // WP aktif, periode aktif, tarif
  pph21Records: Pph21Record[];
  potputRecords: PotputRecord[];
  fakturRecords: FakturRecord[];   // keluaran & masukan
  pphBadanYears: PphBadanYearData[];
  umkmList: UmkmData[];
  billingRecords: BillingRecord[];
  documents: ArchiveDoc[];
  auditLog?: AuditEntry[];
}
```

Setiap catatan transaksi menyimpan `profileId`, sehingga data beberapa wajib pajak dapat dikelola dalam satu instalasi dan difilter otomatis.

**Backup & restore.** Seluruh data dapat diekspor ke satu berkas JSON dan dipulihkan kapan saja. Backup dari skema lama (v1) otomatis dimigrasikan saat dipulihkan.

---

## Ketentuan tarif yang dipakai

- **PPh 21** — tabel TER bulanan kategori A/B/C (PP 58/2023); tarif progresif Pasal 17 UU HPP (5% / 15% / 25% / 30% / 35%); PTKP TK/0 Rp 54 juta s.d. K/3 Rp 72 juta; biaya jabatan 5% maks Rp 6 juta; pesangon berlapis PP 68/2009 (0% / 5% / 15% / 25% / 30%); bukan pegawai DPP 50%.
- **PPh 23** — 2% jasa & sewa harta selain tanah/bangunan; 15% dividen, royalti, bunga, hadiah.
- **PPh 26** — 20% (atau tarif P3B).
- **PPh 4(2)** — sewa tanah/bangunan 10%; jasa konstruksi 1,75% / 2,65% / 4% / 3,5% / 4,25% / 6% (PP 9/2022); pengalihan tanah/bangunan 2,5% (RSH 1%); bunga deposito 20%; obligasi 10%; hadiah undian 25%; saham bursa 0,1%; dividen dikecualikan 0%.
- **PPh 22** — impor 2,5% / 7,5% / 10%; pemungutan pemerintah & BUMN 1,5%; barang sangat mewah 5%.
- **PPh 15** — pelayaran 1,2% / 2,64%; penerbangan 1,8% / 2,64%.
- **PPh Badan** — 22%; fasilitas Pasal 31E (pengurangan 50% atas bagian PKP s.d. Rp 4,8 M bila peredaran bruto ≤ Rp 50 M); 19% untuk perusahaan terbuka tertentu.
- **PPh Final UMKM** — 0,5%; bebas pajak s.d. Rp 500 juta untuk WP OP; plafon Rp 4,8 M.
- **PPN** — 12% dengan DPP Nilai Lain (11/12 × DPP) sehingga efektif 11% untuk barang/jasa umum; barang mewah memakai DPP penuh (PMK 131/2024).
- **Bea Meterai** — Rp 10.000 per dokumen (UU 10/2020).
- **PBB** — 0,5% × NJKP (NJKP 20% atau 40%), NJOPTKP Rp 10 juta.

---

## Batasan

- Aplikasi ini adalah **alat bantu perhitungan dan administrasi**, bukan pengganti sistem resmi DJP. Pelaporan dan penyetoran tetap dilakukan melalui **Coretax DJP** dan kanal resmi (bank persepsi / MPN G3-G4-G5).
- **Kode Billing** yang dibentuk di sini adalah referensi lokal 15 digit (Kode MAP + Kode KAP + nomor urut), bukan ID Billing yang diterbitkan sistem DJP.
- **Kode MAP/KAP** mengikuti daftar yang umum dipakai; verifikasi dengan ketentuan DJP terbaru sebelum penyetoran.
- Ekspor XML Coretax dan CSV e-Faktur mengikuti struktur umum; sesuaikan dengan skema impor terbaru bila DJP mengubah format.
- Arsip dokumen memakai `localStorage` (kuota ± 5 MB) sehingga berkas besar hanya disimpan sebagai metadata — unduh dan simpan berkas besar di luar aplikasi.
- Perhitungan mengikuti ketentuan yang berlaku pada saat penulisan; perubahan peraturan setelahnya tidak otomatis tercermin.

---

## Lisensi

Hak cipta dilindungi. Belum ada lisensi sumber terbuka yang ditetapkan untuk proyek ini; penggunaan, distribusi, atau modifikasi di luar repositori ini memerlukan izin pemilik.

---

<div align="center">
<sub>Dibuat untuk wajib pajak Indonesia. Data Anda tetap di komputer Anda.</sub>
</div>
