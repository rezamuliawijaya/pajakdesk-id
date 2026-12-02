import type { AppData } from '../types/tax';
import { getJenisSetoran } from './tax/billing';

type XlsxModule = typeof import('xlsx');
type XlsxWorkBook = import('xlsx').WorkBook;

function pushSheet(
  xlsx: XlsxModule,
  book: XlsxWorkBook,
  name: string,
  rows: Record<string, string | number>[]
) {
  const ws = xlsx.utils.json_to_sheet(rows);
  xlsx.utils.book_append_sheet(book, ws, name.slice(0, 31));
}

/** Ekspor seluruh modul ke satu buku kerja Excel (xlsx dimuat on-demand). */
export async function exportAppWorkbook(data: AppData): Promise<void> {
  const XLSX = await import('xlsx');
  const book = XLSX.utils.book_new();

  pushSheet(
    XLSX,
    book,
    'Profil WP',
    data.profiles.map((p) => ({
      Nama: p.nama,
      'Jenis WP': p.jenisWp === 'OP' ? 'Orang Pribadi' : 'Badan',
      'NPWP/NIK': p.npwpNik,
      NITKU: p.nitku,
      PKP: p.statusPkp ? 'Ya' : 'Tidak',
      KLU: p.klu,
      Alamat: p.alamat,
      Email: p.email,
    }))
  );

  pushSheet(
    XLSX,
    book,
    'PPh 21',
    data.pph21Records.map((r) => ({
      Penerima: r.namaPenerima,
      'NIK/NPWP': r.nikNpwp,
      Skema: r.skema,
      Masa: r.masaPajak,
      Tahun: r.tahun,
      PTKP: r.ptkp,
      'Kategori TER': r.kategoriTer,
      Bruto: r.penghasilanBruto,
      Dasar: r.dasarPengenaan,
      Tarif: r.tarif,
      'PPh Terutang': r.pph21Terutang,
    }))
  );

  pushSheet(
    XLSX,
    book,
    'Potput',
    data.potputRecords.map((r) => ({
      Tanggal: r.tanggal,
      'Nomor Bukti': r.nomorBukti,
      Pasal: r.pasal,
      Objek: r.objekLabel,
      Lawan: r.lawanTransaksi,
      'NPWP/NIK': r.npwpNik,
      Tarif: r.tarif,
      Bruto: r.nilaiBruto,
      'PPh Dipotong': r.pphDipotong,
      PPN: r.ppnTerkait,
      Bersih: r.jumlahBersih,
    }))
  );

  pushSheet(
    XLSX,
    book,
    'Faktur',
    data.fakturRecords.map((f) => ({
      Jenis: f.jenisFaktur,
      Tanggal: f.tanggalFaktur,
      Nomor: f.nomorFaktur,
      Kode: f.kodeTransaksi,
      'NPWP Penjual': f.npwpPenjual,
      Pembeli: f.namaPembeli,
      'NPWP Pembeli': f.npwpPembeli,
      DPP: f.totalDpp,
      'DPP Nilai Lain': f.totalDppNilaiLain,
      PPN: f.totalPpn,
      PPnBM: f.totalPpnBm,
      Kredit: f.dapatDikreditkan ? 'Ya' : 'Tidak',
    }))
  );

  pushSheet(
    XLSX,
    book,
    'PPh Badan',
    data.pphBadanYears.map((y) => ({
      Tahun: y.tahun,
      'Peredaran Bruto': y.peredaranBruto,
      'Biaya Fiskal': y.biayaFiskal,
      'Penghasilan Final': y.penghasilanFinal,
      'Kredit PPh 22': y.kreditPph22,
      'Kredit PPh 23': y.kreditPph23,
      'Kredit PPh 24': y.kreditPph24,
      'Kredit PPh 25': y.kreditPph25,
      'PPN Masukan': y.ppnMasukanDikreditkan,
      'PPN Keluaran': y.ppnKeluaran,
      'Catatan': y.catatan ?? '',
    }))
  );

  pushSheet(
    XLSX,
    book,
    'UMKM',
    data.umkmList.flatMap((u) =>
      u.months.map((m) => ({
        Usaha: u.profile.namaUsaha,
        'NPWP': u.profile.npwp,
        Tahun: u.profile.tahunPajak,
        Bulan: m.bulanNama,
        Omzet: m.omzet,
      }))
    )
  );

  pushSheet(
    XLSX,
    book,
    'e-Billing',
    data.billingRecords.map((b) => ({
      'Kode Billing': b.kodeBilling,
      'Jenis Setoran': getJenisSetoran(b.jenisSetoranKey).label,
      'Kode MAP': b.kodeMap,
      'Kode KAP': b.kodeKap,
      Masa: b.masaPajak,
      Tahun: b.tahunPajak,
      Jumlah: b.jumlahSetor,
      'Jatuh Tempo': b.jatuhTempo,
      Status: b.status,
      NTPN: b.ntpn ?? '',
      Uraian: b.uraian,
    }))
  );

  pushSheet(
    XLSX,
    book,
    'Dokumen',
    data.documents.map((d) => ({
      Nama: d.nama,
      Kategori: d.kategori,
      Ukuran: d.ukuran,
      Tipe: d.tipe,
      Tanggal: d.createdAt.slice(0, 10),
      Catatan: d.catatan ?? '',
    }))
  );

  XLSX.writeFile(book, 'PajakDeskID_SemuaModul.xlsx');
}
