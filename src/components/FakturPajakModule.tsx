import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  FileCode2,
  Copy,
  Check,
  Download,
  Printer,
  AlertCircle,
  X,
} from 'lucide-react';
import type {
  FakturItem,
  FakturRecord,
  JenisBarangFaktur,
} from '../types/tax';
import {
  digitsOnly,
  downloadBlob,
  formatDateId,
  formatRupiah,
  validateNitku22,
  validateNpwp16,
} from '../utils/formatters';
import {
  calculateFakturItem,
  generateCoretaxXml,
  KODE_TRANSAKSI_OPTIONS,
} from '../utils/tax/fakturPajak';

interface FakturPajakModuleProps {
  records: FakturRecord[];
  onAddRecord: (record: FakturRecord) => void;
  onDeleteRecord: (id: string) => void;
}

interface DraftItem {
  id: string;
  nama: string;
  hargaSatuan: string;
  kuantitas: string;
  diskon: string;
  jenis: JenisBarangFaktur;
}

const createEmptyItem = (): DraftItem => ({
  id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  nama: '',
  hargaSatuan: '10000000',
  kuantitas: '1',
  diskon: '0',
  jenis: 'umum',
});

export const FakturPajakModule: React.FC<FakturPajakModuleProps> = ({
  records,
  onAddRecord,
  onDeleteRecord,
}) => {
  const [npwpPenjual, setNpwpPenjual] = useState('0123456789012000');
  const [nitkuPenjual, setNitkuPenjual] = useState('0123456789012000000001');
  const [kodeTransaksi, setKodeTransaksi] = useState('04');
  const [tanggalFaktur, setTanggalFaktur] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [nomorFaktur, setNomorFaktur] = useState('INV-2026-12-0001');
  const [namaPembeli, setNamaPembeli] = useState('');
  const [npwpPembeli, setNpwpPembeli] = useState('');
  const [nitkuPembeli, setNitkuPembeli] = useState('');
  const [alamatPembeli, setAlamatPembeli] = useState('');

  const [draftItems, setDraftItems] = useState<DraftItem[]>([
    createEmptyItem(),
  ]);
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedFaktur, setSelectedFaktur] = useState<FakturRecord | null>(
    records[0] ?? null
  );
  const [copiedXml, setCopiedXml] = useState(false);
  const [printFaktur, setPrintFaktur] = useState<FakturRecord | null>(null);

  const calculatedItems: FakturItem[] = useMemo(
    () =>
      draftItems.map((d) =>
        calculateFakturItem({
          id: d.id,
          nama: d.nama,
          hargaSatuan: Number(d.hargaSatuan) || 0,
          kuantitas: Number(d.kuantitas) || 0,
          diskon: Number(d.diskon) || 0,
          jenis: d.jenis,
        })
      ),
    [draftItems]
  );

  const totals = useMemo(
    () => ({
      dpp: calculatedItems.reduce((s, i) => s + i.dpp, 0),
      dppNilaiLain: calculatedItems.reduce((s, i) => s + i.dppNilaiLain, 0),
      ppn: calculatedItems.reduce((s, i) => s + i.ppn, 0),
    }),
    [calculatedItems]
  );

  const handleUpdateDraftItem = (
    id: string,
    field: keyof DraftItem,
    value: string
  ) => {
    setDraftItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleAddRow = () => {
    setDraftItems((prev) => [...prev, createEmptyItem()]);
  };

  const handleRemoveRow = (id: string) => {
    if (draftItems.length <= 1) return;
    setDraftItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmitFaktur = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validateNpwp16(npwpPenjual)) {
      setFormError('NPWP Penjual harus tepat 16 digit angka.');
      return;
    }
    if (!validateNitku22(nitkuPenjual)) {
      setFormError('NITKU Penjual harus tepat 22 digit angka.');
      return;
    }
    if (!nomorFaktur.trim() || !namaPembeli.trim() || !alamatPembeli.trim()) {
      setFormError('Nomor Faktur, Nama Lawan Transaksi, dan Alamat Pembeli wajib diisi.');
      return;
    }
    if (!validateNpwp16(npwpPembeli)) {
      setFormError('NPWP/NIK Pembeli harus tepat 16 digit angka.');
      return;
    }
    if (!validateNitku22(nitkuPembeli)) {
      setFormError('NITKU Pembeli harus tepat 22 digit angka.');
      return;
    }
    if (calculatedItems.some((i) => !i.nama.trim() || i.dpp <= 0)) {
      setFormError('Setiap baris barang/jasa wajib memiliki nama dan nilai DPP > Rp 0.');
      return;
    }

    const newFaktur: FakturRecord = {
      id: `faktur-${Date.now()}`,
      createdAt: new Date().toISOString(),
      npwpPenjual: npwpPenjual.trim(),
      nitkuPenjual: nitkuPenjual.trim(),
      kodeTransaksi,
      tanggalFaktur,
      nomorFaktur: nomorFaktur.trim(),
      namaPembeli: namaPembeli.trim(),
      npwpPembeli: npwpPembeli.trim(),
      nitkuPembeli: nitkuPembeli.trim(),
      alamatPembeli: alamatPembeli.trim(),
      items: calculatedItems,
      totalDpp: totals.dpp,
      totalDppNilaiLain: totals.dppNilaiLain,
      totalPpn: totals.ppn,
    };

    onAddRecord(newFaktur);
    setSelectedFaktur(newFaktur);
    setNamaPembeli('');
    setNpwpPembeli('');
    setNitkuPembeli('');
    setAlamatPembeli('');
    setDraftItems([createEmptyItem()]);
  };

  const xmlPreview = useMemo(
    () => (selectedFaktur ? generateCoretaxXml(selectedFaktur) : ''),
    [selectedFaktur]
  );

  const handleCopyXml = async () => {
    if (!xmlPreview) return;
    await navigator.clipboard.writeText(xmlPreview);
    setCopiedXml(true);
    setTimeout(() => setCopiedXml(false), 2000);
  };

  const handleDownloadXml = () => {
    if (!selectedFaktur || !xmlPreview) return;
    const safeNo = selectedFaktur.nomorFaktur.replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadBlob(
      xmlPreview,
      `Coretax_Faktur_${safeNo}.xml`,
      'application/xml;charset=utf-8'
    );
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmitFaktur}
        className="no-print space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Pembuatan Faktur Pajak Keluaran (PPN 12% — PMK 131/2024)
            </h3>
            <p className="text-xs text-slate-500">
              Barang/Jasa Umum otomatis menggunakan DPP Nilai Lain (11/12 × DPP) dengan PPN 12% (tarif efektif 11%).
            </p>
          </div>
        </div>

        {formError && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Identitas Penjual & Transaksi */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <div className="mb-1 flex justify-between">
              <label className="text-xs font-semibold text-slate-700">
                NPWP Penjual (16 Digit)
              </label>
              <span
                className={`text-[11px] ${
                  validateNpwp16(npwpPenjual)
                    ? 'text-emerald-600'
                    : 'text-slate-400'
                }`}
              >
                {npwpPenjual.length}/16
              </span>
            </div>
            <input
              type="text"
              maxLength={16}
              value={npwpPenjual}
              onChange={(e) => setNpwpPenjual(digitsOnly(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between">
              <label className="text-xs font-semibold text-slate-700">
                NITKU Penjual (22 Digit)
              </label>
              <span
                className={`text-[11px] ${
                  validateNitku22(nitkuPenjual)
                    ? 'text-emerald-600'
                    : 'text-slate-400'
                }`}
              >
                {nitkuPenjual.length}/22
              </span>
            </div>
            <input
              type="text"
              maxLength={22}
              value={nitkuPenjual}
              onChange={(e) => setNitkuPenjual(digitsOnly(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kode Transaksi
            </label>
            <select
              value={kodeTransaksi}
              onChange={(e) => setKodeTransaksi(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            >
              {KODE_TRANSAKSI_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tanggal Faktur
              </label>
              <input
                type="date"
                value={tanggalFaktur}
                onChange={(e) => setTanggalFaktur(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                No. Referensi
              </label>
              <input
                type="text"
                value={nomorFaktur}
                onChange={(e) => setNomorFaktur(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Identitas Pembeli */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nama Lawan Transaksi (Pembeli)
            </label>
            <input
              type="text"
              value={namaPembeli}
              onChange={(e) => setNamaPembeli(e.target.value)}
              placeholder="PT Contoh Sejahtera"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between">
              <label className="text-xs font-semibold text-slate-700">
                NPWP / NIK Pembeli (16 Digit)
              </label>
              <span
                className={`text-[11px] ${
                  validateNpwp16(npwpPembeli)
                    ? 'text-emerald-600'
                    : 'text-slate-400'
                }`}
              >
                {npwpPembeli.length}/16
              </span>
            </div>
            <input
              type="text"
              maxLength={16}
              value={npwpPembeli}
              onChange={(e) => setNpwpPembeli(digitsOnly(e.target.value))}
              placeholder="0987654321098000"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between">
              <label className="text-xs font-semibold text-slate-700">
                NITKU Pembeli (22 Digit)
              </label>
              <span
                className={`text-[11px] ${
                  validateNitku22(nitkuPembeli)
                    ? 'text-emerald-600'
                    : 'text-slate-400'
                }`}
              >
                {nitkuPembeli.length}/22
              </span>
            </div>
            <input
              type="text"
              maxLength={22}
              value={nitkuPembeli}
              onChange={(e) => setNitkuPembeli(digitsOnly(e.target.value))}
              placeholder="0987654321098000000001"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Alamat Pembeli
            </label>
            <input
              type="text"
              value={alamatPembeli}
              onChange={(e) => setAlamatPembeli(e.target.value)}
              placeholder="Jl. Gatot Subroto Kav. 10, Jakarta"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Tabel Item Dinamis */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-700 uppercase">
              Detail Barang / Jasa Kena Pajak
            </h4>
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Baris
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="p-2.5">Nama Barang / Jasa</th>
                  <th className="p-2.5">Jenis (PMK 131/2024)</th>
                  <th className="p-2.5">Harga Satuan</th>
                  <th className="p-2.5 w-20">Qty</th>
                  <th className="p-2.5">Diskon</th>
                  <th className="p-2.5 text-right">DPP Nilai Lain</th>
                  <th className="p-2.5 text-right">PPN 12%</th>
                  <th className="p-2.5 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {draftItems.map((draft, idx) => {
                  const calc = calculatedItems[idx];
                  return (
                    <tr key={draft.id}>
                      <td className="p-2">
                        <input
                          type="text"
                          value={draft.nama}
                          onChange={(e) =>
                            handleUpdateDraftItem(draft.id, 'nama', e.target.value)
                          }
                          placeholder="Nama barang/jasa"
                          className="w-full min-w-[160px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2">
                        <select
                          value={draft.jenis}
                          onChange={(e) =>
                            handleUpdateDraftItem(
                              draft.id,
                              'jenis',
                              e.target.value
                            )
                          }
                          className="w-full min-w-[145px] rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                        >
                          <option value="umum">Barang/Jasa Umum (11/12)</option>
                          <option value="mewah">Barang Mewah (Full 12%)</option>
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={0}
                          value={draft.hargaSatuan}
                          onChange={(e) =>
                            handleUpdateDraftItem(
                              draft.id,
                              'hargaSatuan',
                              e.target.value
                            )
                          }
                          className="w-28 rounded-lg border border-slate-300 px-2 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={1}
                          value={draft.kuantitas}
                          onChange={(e) =>
                            handleUpdateDraftItem(
                              draft.id,
                              'kuantitas',
                              e.target.value
                            )
                          }
                          className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={0}
                          value={draft.diskon}
                          onChange={(e) =>
                            handleUpdateDraftItem(
                              draft.id,
                              'diskon',
                              e.target.value
                            )
                          }
                          className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2 text-right font-medium whitespace-nowrap text-slate-700">
                        {formatRupiah(calc.dppNilaiLain)}
                      </td>
                      <td className="p-2 text-right font-bold whitespace-nowrap text-emerald-700">
                        {formatRupiah(calc.ppn)}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(draft.id)}
                          disabled={draftItems.length <= 1}
                          className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">
          <div className="flex flex-wrap gap-6 text-xs">
            <div>
              <span className="text-slate-500">Total DPP:</span>
              <p className="text-sm font-bold text-slate-900">
                {formatRupiah(totals.dpp)}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Total DPP Nilai Lain:</span>
              <p className="text-sm font-bold text-slate-900">
                {formatRupiah(totals.dppNilaiLain)}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Total PPN Keluaran (12%):</span>
              <p className="text-base font-bold text-emerald-700">
                {formatRupiah(totals.ppn)}
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
          >
            <FileCode2 className="h-4 w-4" />
            Simpan & Generate XML Coretax
          </button>
        </div>
      </form>

      {/* Daftar Faktur & Pratinjau XML Coretax */}
      <div className="no-print grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs xl:col-span-6">
          <h3 className="text-base font-bold text-slate-900">
            Daftar Faktur Pajak Keluaran
          </h3>
          <p className="text-xs text-slate-500">
            Pilih faktur untuk melihat pratinjau XML Coretax atau cetak ke PDF.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-2">Faktur</th>
                  <th className="py-2.5 pr-2">Lawan Transaksi</th>
                  <th className="py-2.5 pr-2 text-right">PPN</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      Belum ada faktur pajak tersimpan.
                    </td>
                  </tr>
                ) : (
                  records.map((f) => {
                    const isSelected = selectedFaktur?.id === f.id;
                    return (
                      <tr
                        key={f.id}
                        onClick={() => setSelectedFaktur(f)}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 pr-2">
                          <div className="font-bold text-slate-900">
                            {f.nomorFaktur}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Kode {f.kodeTransaksi} • {formatDateId(f.tanggalFaktur)}
                          </div>
                        </td>
                        <td className="py-3 pr-2">
                          <div className="font-semibold text-slate-800">
                            {f.namaPembeli}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {f.npwpPembeli}
                          </div>
                        </td>
                        <td className="py-3 pr-2 text-right font-bold text-emerald-700">
                          {formatRupiah(f.totalPpn)}
                        </td>
                        <td
                          className="py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setPrintFaktur(f)}
                            className="mr-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Printer className="h-3 w-3" /> Cetak
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRecord(f.id);
                              if (selectedFaktur?.id === f.id) {
                                setSelectedFaktur(null);
                              }
                            }}
                            className="inline-flex rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* XML Preview */}
        <div className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-slate-100 shadow-2xs xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Pratinjau XML Coretax DJP (&lt;TaxInvoiceBulk&gt;)
              </h3>
              <p className="text-[11px] text-slate-400">
                {selectedFaktur
                  ? `Faktur: ${selectedFaktur.nomorFaktur}`
                  : 'Pilih salah satu faktur di samping'}
              </p>
            </div>
            {selectedFaktur && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyXml}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  {copiedXml ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedXml ? 'Tersalin' : 'Salin XML'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadXml}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh .XML
                </button>
              </div>
            )}
          </div>

          <pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300">
            {xmlPreview || '<!-- Belum ada faktur yang dipilih -->'}
          </pre>
        </div>
      </div>

      {/* Modal Print Faktur Pajak */}
      {printFaktur && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 print:static print:bg-transparent print:p-0">
          <div className="print-card w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="no-print mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-sm font-bold text-slate-800">
                Pratinjau Cetak Faktur Pajak
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Printer className="h-3.5 w-3.5" /> Cetak / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPrintFaktur(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="border-b-2 border-slate-900 pb-3 text-center">
                <h4 className="text-base font-bold uppercase">Faktur Pajak</h4>
                <p className="text-slate-600">
                  Kode Transaksi: {printFaktur.kodeTransaksi} • No. Referensi:{' '}
                  {printFaktur.nomorFaktur} • Tanggal:{' '}
                  {formatDateId(printFaktur.tanggalFaktur)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="font-bold text-slate-700 uppercase">
                    Pengusaha Kena Pajak (Penjual)
                  </p>
                  <p className="mt-1 font-mono">NPWP: {printFaktur.npwpPenjual}</p>
                  <p className="font-mono">NITKU: {printFaktur.nitkuPenjual}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-700 uppercase">
                    Pembeli Barang / Penerima Jasa
                  </p>
                  <p className="mt-1 font-bold">{printFaktur.namaPembeli}</p>
                  <p className="font-mono">NPWP: {printFaktur.npwpPembeli}</p>
                  <p className="font-mono">NITKU: {printFaktur.nitkuPembeli}</p>
                  <p className="text-slate-600">{printFaktur.alamatPembeli}</p>
                </div>
              </div>

              <table className="w-full border-collapse border border-slate-300">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border border-slate-300 p-2 text-left">No</th>
                    <th className="border border-slate-300 p-2 text-left">
                      Nama Barang / Jasa
                    </th>
                    <th className="border border-slate-300 p-2 text-right">
                      DPP
                    </th>
                    <th className="border border-slate-300 p-2 text-right">
                      DPP Nilai Lain
                    </th>
                    <th className="border border-slate-300 p-2 text-right">
                      PPN 12%
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {printFaktur.items.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="border border-slate-300 p-2">{idx + 1}</td>
                      <td className="border border-slate-300 p-2">
                        {item.nama} ({item.kuantitas} ×{' '}
                        {formatRupiah(item.hargaSatuan)})
                      </td>
                      <td className="border border-slate-300 p-2 text-right">
                        {formatRupiah(item.dpp)}
                      </td>
                      <td className="border border-slate-300 p-2 text-right">
                        {formatRupiah(item.dppNilaiLain)}
                      </td>
                      <td className="border border-slate-300 p-2 text-right font-semibold">
                        {formatRupiah(item.ppn)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 font-bold">
                  <tr>
                    <td
                      colSpan={2}
                      className="border border-slate-300 p-2 text-right"
                    >
                      TOTAL
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {formatRupiah(printFaktur.totalDpp)}
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {formatRupiah(printFaktur.totalDppNilaiLain)}
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {formatRupiah(printFaktur.totalPpn)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
