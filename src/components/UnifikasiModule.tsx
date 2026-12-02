import React, { useMemo, useState } from 'react';
import {
  Plus,
  FileSpreadsheet,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import type { UnifikasiObjectKey, UnifikasiRecord } from '../types/tax';
import {
  digitsOnly,
  exportToExcel,
  formatDateId,
  formatPercent,
  formatRupiah,
  validateNpwp16,
} from '../utils/formatters';
import {
  calculateUnifikasi,
  UNIFIKASI_OBJECT_OPTIONS,
} from '../utils/tax/unifikasi';

interface UnifikasiModuleProps {
  records: UnifikasiRecord[];
  onAddRecord: (record: UnifikasiRecord) => void;
  onDeleteRecord: (id: string) => void;
}

export const UnifikasiModule: React.FC<UnifikasiModuleProps> = ({
  records,
  onAddRecord,
  onDeleteRecord,
}) => {
  const [tanggal, setTanggal] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [nomorBukti, setNomorBukti] = useState('BPU-2026-12-001');
  const [namaLawan, setNamaLawan] = useState('');
  const [npwpNik, setNpwpNik] = useState('');
  const [objekKey, setObjekKey] = useState<UnifikasiObjectKey>('PPH23_JASA');
  const [nilaiBruto, setNilaiBruto] = useState('15000000');
  const [formError, setFormError] = useState<string | null>(null);

  const numBruto = Number(nilaiBruto) || 0;
  const liveCalc = useMemo(
    () => calculateUnifikasi(objekKey, numBruto),
    [objekKey, numBruto]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!nomorBukti.trim() || !namaLawan.trim()) {
      setFormError('Nomor Bukti dan Nama Lawan Transaksi wajib diisi.');
      return;
    }
    if (!validateNpwp16(npwpNik)) {
      setFormError('NPWP / NIK harus tepat 16 digit angka.');
      return;
    }
    if (numBruto <= 0) {
      setFormError('Nilai Bruto Transaksi harus lebih dari Rp 0.');
      return;
    }

    const newRecord: UnifikasiRecord = {
      id: `unif-${Date.now()}`,
      createdAt: new Date().toISOString(),
      tanggal,
      nomorBukti: nomorBukti.trim(),
      namaLawanTransaksi: namaLawan.trim(),
      npwpNik: npwpNik.trim(),
      objekKey,
      objekLabel: liveCalc.objekLabel,
      tarif: liveCalc.tarif,
      nilaiBruto: numBruto,
      pphDipotong: liveCalc.pphDipotong,
      jumlahBersih: liveCalc.jumlahBersih,
    };

    onAddRecord(newRecord);
    setNamaLawan('');
    setNpwpNik('');
  };

  const handleExportExcel = () => {
    const rows = records.map((r, idx) => ({
      No: idx + 1,
      Tanggal: r.tanggal,
      'Nomor Bukti': r.nomorBukti,
      'Nama Lawan Transaksi': r.namaLawanTransaksi,
      'NPWP / NIK': r.npwpNik,
      'Objek Pajak': r.objekLabel,
      'Tarif (%)': r.tarif,
      'Nilai Bruto (Rp)': r.nilaiBruto,
      'PPh Dipotong (Rp)': r.pphDipotong,
      'Jumlah Bersih Dibayar (Rp)': r.jumlahBersih,
    }));
    exportToExcel(
      rows,
      'PPh Unifikasi',
      'Rekap_PPh_Unifikasi_PajakDeskID.xlsx'
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Form Input */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs xl:col-span-5"
      >
        <h3 className="text-base font-bold text-slate-900">
          Catat Transaksi PPh Unifikasi
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Pemotongan / pemungutan PPh Pasal 23 dan PPh Pasal 4 Ayat 2 dengan tarif otomatis.
        </p>

        {formError && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="mt-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tanggal Transaksi
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nomor Bukti Potong
              </label>
              <input
                type="text"
                value={nomorBukti}
                onChange={(e) => setNomorBukti(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nama Lawan Transaksi
            </label>
            <input
              type="text"
              value={namaLawan}
              onChange={(e) => setNamaLawan(e.target.value)}
              placeholder="Contoh: PT Konsultan Digital Indonesia"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between">
              <label className="text-xs font-semibold text-slate-700">
                NPWP / NIK (16 Digit)
              </label>
              <span
                className={`text-[11px] ${
                  validateNpwp16(npwpNik)
                    ? 'text-emerald-600'
                    : 'text-slate-400'
                }`}
              >
                {npwpNik.length}/16 digit
              </span>
            </div>
            <input
              type="text"
              maxLength={16}
              value={npwpNik}
              onChange={(e) => setNpwpNik(digitsOnly(e.target.value))}
              placeholder="0234567890123000"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Objek Pajak (Tarif Otomatis)
            </label>
            <select
              value={objekKey}
              onChange={(e) =>
                setObjekKey(e.target.value as UnifikasiObjectKey)
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            >
              {UNIFIKASI_OBJECT_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nilai Bruto Transaksi (Rp)
            </label>
            <input
              type="number"
              min={0}
              value={nilaiBruto}
              onChange={(e) => setNilaiBruto(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Tarif Pemotongan:</span>
              <strong className="text-violet-700">
                {formatPercent(liveCalc.tarif)}
              </strong>
            </div>
            <div className="mt-1 flex justify-between text-slate-600">
              <span>PPh Dipotong:</span>
              <strong className="text-slate-900">
                {formatRupiah(liveCalc.pphDipotong)}
              </strong>
            </div>
            <div className="mt-2 flex justify-between border-t border-violet-200 pt-2 text-sm font-bold text-violet-900">
              <span>Jumlah Bersih Dibayarkan:</span>
              <span>{formatRupiah(liveCalc.jumlahBersih)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-violet-700"
          >
            <Plus className="h-4 w-4" />
            Simpan Bukti Potong Unifikasi
          </button>
        </div>
      </form>

      {/* Daftar Riwayat */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Daftar Pemotongan PPh Unifikasi
            </h3>
            <p className="text-xs text-slate-500">
              Total {records.length} bukti potong tercatat
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Ekspor Excel (.xlsx)
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-semibold text-slate-500 uppercase">
                <th className="py-2.5 pr-3">Bukti / Tanggal</th>
                <th className="py-2.5 pr-3">Lawan Transaksi</th>
                <th className="py-2.5 pr-3">Objek Pajak</th>
                <th className="py-2.5 pr-3 text-right">Bruto</th>
                <th className="py-2.5 pr-3 text-right">PPh</th>
                <th className="py-2.5 pr-3 text-right">Bersih</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Belum ada transaksi PPh Unifikasi.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-900">
                        {r.nomorBukti}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatDateId(r.tanggal)}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-800">
                        {r.namaLawanTransaksi}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {r.npwpNik}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <span className="inline-block max-w-[190px] text-[11px] font-medium text-slate-700">
                        {r.objekLabel}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-right text-slate-700">
                      {formatRupiah(r.nilaiBruto)}
                    </td>
                    <td className="py-3 pr-3 text-right font-bold text-violet-700">
                      {formatRupiah(r.pphDipotong)}
                    </td>
                    <td className="py-3 pr-3 text-right font-semibold text-slate-900">
                      {formatRupiah(r.jumlahBersih)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(r.id)}
                        className="inline-flex rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                        title="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
