import type { FakturItem, FakturRecord, JenisBarangFaktur } from '../../types/tax';

export const KODE_TRANSAKSI_OPTIONS = [
  { code: '01', label: '01 — Kepada Pihak yang Bukan Pemungut PPN' },
  { code: '02', label: '02 — Kepada Pemungut PPN Instansi Pemerintah' },
  { code: '03', label: '03 — Kepada Pemungut PPN Selain Instansi Pemerintah' },
  { code: '04', label: '04 — DPP Nilai Lain' },
  { code: '05', label: '05 — Besaran Tertentu' },
  { code: '06', label: '06 — Penyerahan Lainnya / Turis Asing' },
  { code: '07', label: '07 — PPN Tidak Dipungut / Ditanggung Pemerintah' },
  { code: '08', label: '08 — PPN Dibebaskan' },
  { code: '09', label: '09 — Penyerahan Aktiva (Pasal 16D)' },
  { code: '10', label: '10 — Penyerahan Lainnya (Non-DPP Nilai Lain)' },
] as const;

/** Kode transaksi yang memakai DPP Nilai Lain (11/12) sesuai PMK 131/2024. */
const KODE_DPP_NILAI_LAIN = new Set(['04', '05', '06', '10']);

/**
 * Perhitungan PPN sesuai PMK 131/2024:
 * - Barang/Jasa Umum dengan kode transaksi DPP Nilai Lain (04/05/06/10):
 *   DPP Nilai Lain = (11/12) × DPP; PPN = 12% × DPP Nilai Lain (efektif 11%).
 * - Sementara lainnya (umum biasa / barang mewah): DPP penuh; PPN = 12% × DPP.
 */
export function calculateFakturItem(params: {
  id: string;
  nama: string;
  hargaSatuan: number;
  kuantitas: number;
  diskon: number;
  jenis: JenisBarangFaktur;
  ppnBm?: number;
  tarifPpn?: number;
  pakaiDppNilaiLain?: boolean;
}): FakturItem {
  const hargaSatuan = Math.max(0, params.hargaSatuan);
  const kuantitas = Math.max(0, params.kuantitas);
  const diskon = Math.max(0, params.diskon);
  const tarifPpn = params.tarifPpn ?? 12;

  const dpp = Math.max(0, Math.round(hargaSatuan * kuantitas - diskon));
  const dppNilaiLain =
    params.jenis === 'mewah' || !params.pakaiDppNilaiLain
      ? dpp
      : Math.round((11 / 12) * dpp);
  const ppn = Math.round((tarifPpn / 100) * dppNilaiLain);
  const ppnBm = Math.max(0, Math.round(params.ppnBm ?? 0));

  return {
    id: params.id,
    nama: params.nama,
    hargaSatuan,
    kuantitas,
    diskon,
    jenis: params.jenis,
    dpp,
    dppNilaiLain,
    ppn,
    ppnBm,
  };
}

export function kodeTransaksiPakaiDppNilaiLain(kode: string): boolean {
  return KODE_DPP_NILAI_LAIN.has(kode);
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generator XML Coretax DJP untuk Faktur Pajak Keluaran (<TaxInvoiceBulk>)
 */
export function generateCoretaxXml(faktur: FakturRecord): string {
  const goodServicesXml = faktur.items
    .map(
      (item, idx) => `        <GoodService>
          <Opt>A</Opt>
          <Code>${String(idx + 1).padStart(4, '0')}00</Code>
          <Name>${escapeXml(item.nama || 'Barang/Jasa Kena Pajak')}</Name>
          <Unit>UM.0018</Unit>
          <Price>${item.hargaSatuan}</Price>
          <Qty>${item.kuantitas}</Qty>
          <TotalDiscount>${item.diskon}</TotalDiscount>
          <TaxBase>${item.dpp}</TaxBase>
          <OtherTaxBase>${item.dppNilaiLain}</OtherTaxBase>
          <VATRate>12</VATRate>
          <VAT>${item.ppn}</VAT>
          <STLGRate>0</STLGRate>
          <STLG>${item.ppnBm}</STLG>
        </GoodService>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>
<TaxInvoiceBulk xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <TIN>${escapeXml(faktur.npwpPenjual)}</TIN>
  <ListOfTaxInvoice>
    <TaxInvoice>
      <TaxInvoiceDate>${escapeXml(faktur.tanggalFaktur)}</TaxInvoiceDate>
      <TaxInvoiceOpt>Normal</TaxInvoiceOpt>
      <TrxCode>${escapeXml(faktur.kodeTransaksi)}</TrxCode>
      <AddInfo />
      <CustomDoc />
      <RefDesc>${escapeXml(faktur.nomorFaktur)}</RefDesc>
      <FacilityStamp />
      <SellerIDTKU>${escapeXml(faktur.nitkuPenjual)}</SellerIDTKU>
      <BuyerTin>${escapeXml(faktur.npwpPembeli)}</BuyerTin>
      <BuyerDocument>TIN</BuyerDocument>
      <BuyerCountry>IDN</BuyerCountry>
      <BuyerDocumentNumber />
      <BuyerName>${escapeXml(faktur.namaPembeli)}</BuyerName>
      <BuyerAdress>${escapeXml(faktur.alamatPembeli)}</BuyerAdress>
      <BuyerEmail />
      <BuyerIdPlaceOfBusinessActivity>${escapeXml(faktur.nitkuPembeli)}</BuyerIdPlaceOfBusinessActivity>
      <ListOfGoodService>
${goodServicesXml}
      </ListOfGoodService>
    </TaxInvoice>
  </ListOfTaxInvoice>
</TaxInvoiceBulk>`;
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Ekspor CSV impor e-Faktur (header FK + baris OF per item), sesuai skema
 * impor e-Faktur DJP untuk faktur pajak keluaran.
 */
export function generateEfakturCsv(records: FakturRecord[]): string {
  const header = [
    'FK',
    'KD_JENIS_TRANSAKSI',
    'FG_PENGGANTI',
    'NOMOR_FAKTUR',
    'MASA_PAJAK',
    'TAHUN_PAJAK',
    'TANGGAL_FAKTUR',
    'NPWP',
    'NAMA',
    'ALAMAT_LENGKAP',
    'JUMLAH_DPP',
    'JUMLAH_PPN',
    'JUMLAH_PPNBM',
    'ID_KETERANGAN_TAMBAHAN',
    'FG_UANG_MUKA',
    'UANG_MUKA_DPP',
    'UANG_MUKA_PPN',
    'UANG_MUKA_PPNBM',
    'REFERENSI',
  ];

  const lines: string[] = [header.join(',')];

  records.forEach((f) => {
    const [, month, year] = f.tanggalFaktur.split('-');
    lines.push(
      [
        'FK',
        f.kodeTransaksi,
        '0',
        f.nomorFaktur,
        Number(month),
        year,
        f.tanggalFaktur.replace(/-/g, ''),
        f.npwpPembeli,
        f.namaPembeli,
        f.alamatPembeli,
        f.totalDpp,
        f.totalPpn,
        f.totalPpnBm,
        '',
        '0',
        0,
        0,
        0,
        f.nomorFaktur,
      ]
        .map(csvCell)
        .join(',')
    );

    f.items.forEach((item, idx) => {
      lines.push(
        [
          'OF',
          `00${String(idx + 1).padStart(2, '0')}`,
          item.nama,
          item.hargaSatuan,
          item.kuantitas,
          Math.round(item.hargaSatuan * item.kuantitas),
          item.diskon,
          item.dpp,
          item.ppn,
          item.ppnBm,
        ]
          .map(csvCell)
          .join(',')
      );
    });
  });

  return lines.join('\n');
}
