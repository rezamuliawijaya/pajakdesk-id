# DESIGN.md — Kertas Kerja

Arah visual untuk aplikasi ini. `antislop.md` adalah filter yang dipakai di atas dokumen ini.

---

## 1. Sumber arah (R-37)

Arah ditetapkan dari jawaban operator di sesi 2 Desember 2026: **"Institusional tenang"**, rebrand penuh (nama + identitas visual).

Nama produk **Kertas Kerja** dipilih agen karena pertanyaan pilihan nama tidak dijawab. Ini keputusan yang bisa diveto: seluruh nama, tagline, dan judul dokumen terpusat di `src/config/brand.ts`, jadi menukarnya satu baris, bukan refactor.

> Reading this as: alat kerja pajak lokal-first untuk praktisi pajak Indonesia, dengan bahasa visual dokumen kantor (kertas kerja / ledger), dial ENERGY 1 / RHYTHM 2 / MOTION 1.

## 2. Dial

| Dial | Nilai | Alasan satu baris |
|---|---|---|
| ENERGY | 1 | Ini alat kerja yang dipakai berjam-jam pada jam kantor, bukan halaman pemasaran yang harus menyapa keras. |
| RHYTHM | 2 | Modul masukan data, modul dokumen cetak, dan ringkasan punya komposisi berbeda karena isinya berbeda, jadi variasi datang dari isi, bukan dari template. |
| MOTION | 1 | Pengguna sedang membaca angka; gerakan yang menggeser angka adalah gangguan, bukan bantuan. |

## 3. Kepribadian

Tenang, tertib, dan bisa dipertanggungjawabkan. Kata kuncinya **kertas kerja**: dokumen yang disusun rapi untuk diperiksa orang lain. Aplikasi ini harus terasa seperti lembar kerja yang enak dicetak dan enak diaudit, bukan seperti dasbor konsumen.

## 4. Palet

Dua warna inti (tinta dan tinta-biru) plus satu aksen (kuningan). Netral kertas dan netral abu tidak dihitung sebagai warna inti (R-29).

| Token | Hex | Peran | Alasan satu baris |
|---|---|---|---|
| `meja` | `#EFE9DC` | Latar halaman | Permukaan meja yang lebih gelap dari lembar, sehingga hierarki didapat dari nada kertas, bukan dari bayangan. |
| `kertas` | `#FAF7F0` | Permukaan lembar (kartu, panel, modal) | Off-white hangat yang terbaca sebagai stok kertas dan tidak menyilaukan pada tabel angka yang panjang. |
| `tinta` | `#151A21` | Teks utama | Nyaris hitam dengan sedikit biru, meniru tinta dokumen resmi dan lolos kontras jauh di atas ambang. |
| `tinta-lemah` | `#55606E` | Teks sekunder, label, satuan | Satu-satunya abu untuk teks, sehingga "teks abu di atas abu" tidak mungkin terjadi tanpa sengaja. |
| `garis` | `#D8D2C4` | Garis tabel, pemisah blok | Garis tipis warna kertas tua, bukan abu UI, agar tabel terasa seperti lembar bergaris. |
| `garis-kuat` | `#B9B2A1` | Garis kepala tabel dan bingkai | Satu tingkat lebih tegas dari `garis` untuk memisahkan kepala dari isi. |
| `tinta-biru` | `#1B3A5C` | Warna struktural: sidebar, kepala tabel, garis judul | Biru tinta dokumen instansi, dipakai untuk menandai struktur, bukan sebagai dekorasi. |
| `kuningan` | `#8A6A24` | Aksen: penanda aktif, garis tebal 2px, cincin fokus | Satu aksen yang dipakai hemat (R-13); kuningan adalah warna cap dan pita dokumen resmi. |
| `kuningan-tua` | `#6E5316` | Aksen untuk teks kecil | Versi gelap aksen supaya teks kecil lolos 4,5:1, karena kuningan dasar hanya lolos untuk teks besar. |
| `kuningan-muda` | `#D9B65C` | Aksen di atas permukaan gelap | Satu-satunya aksen yang lolos kontras di atas tinta-biru. |
| `aman` / `aman-lembut` | `#2F6A4F` / `#E3EDE6` | Status: dalam plafon, lunas, tersimpan | Hijau tanah, bukan hijau neon, supaya status terbaca tenang. |
| `awas` / `awas-lembut` | `#8A5A00` / `#F6EBD6` | Status: mendekati batas, jatuh tempo dekat | Oker, sengaja dibuat berbeda dari aksen kuningan agar peringatan tidak tertukar dengan merek. |
| `bahaya` / `bahaya-lembut` | `#9C2E2A` / `#F7E4E2` | Status: melebihi plafon, kurang bayar, hapus | Bata, bukan merah menyala, agar sesuai register institusional. |

### Kontras terukur (R-25)

Diukur dengan skrip WCAG 2.1 pada 2 Desember 2026. **22 dari 22 pasangan lulus.**

| Teks | Latar | Peran | Rasio |
|---|---|---|---|
| `tinta` | `kertas` | normal | 16,33:1 |
| `tinta` | `meja` | normal | 14,45:1 |
| `tinta-lemah` | `kertas` | normal | 5,98:1 |
| `tinta-lemah` | `meja` | normal | 5,29:1 |
| `tinta-biru` | `kertas` | normal | 10,87:1 |
| `tinta-biru` | `meja` | normal | 9,61:1 |
| `kuningan-tua` | `kertas` | normal | 6,74:1 |
| `kuningan-tua` | `meja` | normal | 5,96:1 |
| `kuningan` | `kertas` | besar (18px+) | 4,71:1 |
| `kuningan` | `meja` | besar (18px+) | 4,17:1 |
| `kertas` | `tinta-biru` | normal | 10,87:1 |
| `kuningan-muda` | `tinta-biru` | normal | 5,98:1 |
| `kuningan-muda` | `tinta` | normal | 8,98:1 |
| `aman` | `aman-lembut` | normal | 5,32:1 |
| `awas` | `awas-lembut` | normal | 5,02:1 |
| `bahaya` | `bahaya-lembut` | normal | 6,04:1 |
| `kertas` | `aman` | normal | 5,96:1 |
| `kertas` | `bahaya` | normal | 6,92:1 |

Aturan yang lahir dari pengukuran ini: **`kuningan` dasar tidak boleh dipakai untuk teks di bawah 18px**. Untuk teks kecil pakai `kuningan-tua`.

## 5. Tipografi

| Peran | Susunan huruf | Alasan satu baris |
|---|---|---|
| Judul dan nama dokumen | `Cambria, Charter, Georgia, 'Times New Roman', serif` | Serif dokumen memberi bobot institusional, dan Cambria sudah terpasang di sistem target serta memakai angka lining sehingga "PPh 21" tidak berubah bentuk. |
| Antarmuka, label, isi tabel | `ui-sans-serif, system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif` | Sans sistem paling enak dibaca pada 12 sampai 14px di formulir padat, dan tidak butuh unduhan. |
| NPWP, NITKU, kode billing, kode MAP/KAP, nomor faktur | `ui-monospace, 'Cascadia Mono', Consolas, 'SF Mono', Menlo, monospace` | Ini pengenal lebar tetap: perataan huruf membuat salah ketik satu digit langsung kelihatan. |
| Semua angka rupiah dan persentase | sans atau mono + `font-variant-numeric: tabular-nums` | Kolom rupiah hanya bisa dipindai kalau digitnya rata satu sama lain. |

Tidak ada font yang diunduh dari jaringan. Alasan: aplikasi ini menjanjikan data tidak dikirim ke server eksternal, dan permintaan font ke CDN adalah permintaan ke server eksternal; selain itu ini menghapus satu sumber render-blocking (R-40).

Catatan penting: **angka tidak boleh diset dengan Georgia atau Cambria**, karena keduanya memakai angka old-style yang tidak rata di kolom. Angka selalu di sans atau mono dengan `tabular-nums`.

## 6. Motif identitas

Dua motif yang sama-sama berasal dari kertas kerja, dan keduanya berulang:

1. **Lipatan sudut (dog-ear).** Sudut terlipat pada logo dan pada setiap kartu yang isinya dokumen (bukti potong, faktur, arsip) supaya satu kartu dokumen langsung terbaca jenisnya tanpa membaca judul.
2. **Garis ledger.** Garis 1px warna `garis` di bawah kepala setiap blok, ditambah nomor urut bergaya pasal (`01`, `02`, `03`) di mono pada kepala blok. Ini memberi sidik jari struktural yang khas dan menggantikan dekorasi (R-20).

Motif ini yang menjawab uji R-20: kalau nama dan logo ditukar, tata letak bergaris-ledger dan nomor pasal tetap membuat aplikasi ini hanya mungkin milik alat kerja pajak.

## 7. Bentuk, elevasi, gerak

| Aspek | Keputusan | Alasan satu baris |
|---|---|---|
| Radius | 3px untuk input dan tombol, 4px untuk kartu, 0 untuk tabel dan kepala tabel | Formulir instansi bersudut tegas; bentuk pil adalah bahasa produk konsumen. |
| Elevasi | Nyaris tanpa bayangan. Hanya modal yang boleh naik, dengan satu bayangan: `0 18px 40px -24px rgb(21 26 33 / 0,35)` | Naik berarti "lapisan di atas dokumen", jadi hanya dipakai untuk overlay sungguhan (R-12). |
| Pemisah | Garis 1px, bukan bayangan | Di atas kertas, pemisah adalah garis. |
| Gerak | Transisi 120 sampai 160ms hanya pada keadaan interaktif (hover, fokus, aktif). Tidak ada animasi gulir, tidak ada parallax. | Dial MOTION 1. |
| Fokus | Cincin 2px `kuningan` dengan offset 1px, selalu terlihat | Aksen dipakai di titik yang paling perlu dilihat, dan keyboard jadi jalur utama (R-32, R-39). |
| Ikon | Set sendiri, grid 24, tebal garis 1,5, ujung dan sambungan persegi, di `src/components/ui/icons.tsx` | Ujung persegi memberi kesan gambar teknik, dan tiap ikon dipilih karena isinya, bukan karena gaya pustaka ikon. |

## 8. Token Tailwind v4

Token hidup di `src/index.css`. Salinan ini ada di sini supaya bisa dipulihkan kalau berkas itu ditulis ulang:

```css
@theme {
  --color-meja: #efe9dc;
  --color-kertas: #faf7f0;
  --color-tinta: #151a21;
  --color-tinta-lemah: #55606e;
  --color-garis: #d8d2c4;
  --color-garis-kuat: #b9b2a1;
  --color-tinta-biru: #1b3a5c;
  --color-kuningan: #8a6a24;
  --color-kuningan-tua: #6e5316;
  --color-kuningan-muda: #d9b65c;
  --color-aman: #2f6a4f;
  --color-aman-lembut: #e3ede6;
  --color-awas: #8a5a00;
  --color-awas-lembut: #f6ebd6;
  --color-bahaya: #9c2e2a;
  --color-bahaya-lembut: #f7e4e2;
  --font-judul: Cambria, Charter, Georgia, 'Times New Roman', serif;
  --font-sans: ui-sans-serif, system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  --font-mono: ui-monospace, 'Cascadia Mono', Consolas, 'SF Mono', Menlo, monospace;
  --radius-tombol: 3px;
  --radius-kartu: 4px;
}
```

## 9. Komposisi per modul

Komposisi mengikuti jenis isi, bukan urutan template. Ini yang membuat RHYTHM 2 jujur dan bukan klaim kosong.

| Tab | Jenis isi | Komposisi | Alasan satu baris |
|---|---|---|---|
| Dashboard | Ringkasan | Satu lembar ledger: baris = jenis pajak, kolom = masa pajak, plus selisih dan status; di bawahnya daftar jatuh tempo terdekat dan catatan terakhir | Dasbor yang tugasnya menjawab "apa yang belum beres" adalah tabel, bukan empat kartu KPI identik (R-14, R-05). |
| PPh 21 / 26 | Masukan + daftar | Dua kolom: formulir skema di kiri (pilih skema dulu, karena 5 skema punya bidang berbeda), daftar bukti potong di kanan | Skema menentukan bidang yang muncul, jadi pemilih skema harus mendahului formulir. |
| Potput Unifikasi | Masukan + daftar | Sama seperti PPh 21, tapi objek potput memakai satu daftar pilihan bergrup pasal | Objek potput ada puluhan; daftar bergrup lebih cepat dipindai daripada formulir bercabang. |
| PPN & Faktur | Dokumen + rekap | Daftar faktur sebagai dokumen bergaris dengan lipatan sudut untuk kartu masukan, plus rekap SPT 1111 di kepala | Faktur adalah dokumen, jadi bentuknya dokumen, bukan sel tabel biasa. |
| PPh Badan | Perhitungan berlapis | Satu kolom vertikal berurutan dari peredaran bruto sampai PPh 29, tiap langkah bernomor pasal, plus panel rekonsiliasi fiskal di samping | Rekonsiliasi fiskal adalah urutan langkah; menaruhnya di grid kartu memutus urutannya. |
| UMKM | Deret waktu | Tabel 12 bulan dengan kolom akumulasi dan penanda batas bebas pajak sebagai garis, bukan bilah gradien | Batas bebas pajak adalah angka tetap; garis menunjukkannya tepat, gradien menyamarkannya. |
| e-Billing | Daftar status | Tabel kode billing dengan status sebagai lambang teks dan tanggal jatuh tempo di kolom paling kanan | Kode billing diurutkan dan dicari, jadi bentuknya daftar padat. |
| Kalender Pajak | Deret waktu | Satu kolom kronologis tanggal jatuh tempo, bulan sebagai kepala bergaris | Kepatuhan dibaca sebagai urutan tanggal. |
| Kalkulator | Alat | Formulir ringkas di kiri, hasil di kanan dengan angka besar dan satu baris dasar hukum | Alat hitung cepat: satu masukan, satu hasil. |
| Arsip Dokumen | Katalog | Daftar kartu indeks dengan lipatan sudut, tab kategori di atas | Arsip dibaca seperti kabinet berkas, jadi bentuknya kartu indeks. |
| Profil WP | Formulir | Satu formulir per wajib pajak, NPWP dan NITKU di mono dengan penghitung digit | Panjang digit adalah syarat sah data, jadi ditampilkan sebagai penghitung. |

## 10. Aturan yang berlaku di semua modul

- Setiap permukaan yang menampilkan data punya tiga keadaan: kosong (dengan ajakan tindakan), memuat, dan galat (R-27).
- Tidak ada tombol tanpa tindakan nyata (R-26); tidak ada butir navigasi tanpa tujuan nyata (R-24).
- Setiap kontrol punya nama aksesibel, label terlihat untuk setiap bidang, `cursor: pointer` di lapisan dasar, dan keadaan hover, aktif, nonaktif yang tidak hanya dibedakan warna (R-39).
- Teks tidak memakai em dash (R-02).
- Tidak ada angka tanpa sumber nyata. Data contoh diberi label sebagai contoh, tidak disamarkan sebagai data nyata (R-17, R-38).

## 11. Yang belum selesai di dokumen ini

Lapisan modul belum bisa digarap atau diverifikasi saat DESIGN.md ini ditulis: `App.tsx` sudah menunjuk 14 modul, tetapi 8 modul belum ada dan 5 modul lama masih memakai bentuk data versi 1, sehingga proyek tidak bisa di-build. Rinciannya ada di laporan sesi.
