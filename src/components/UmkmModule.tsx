import React, { useMemo, useRef, useState } from 'react';
import { Store, FileSpreadsheet, AlertTriangle, CheckCircle2, Upload } from 'lucide-react';
import type { UmkmData, UmkmProfile } from '../types/tax';
import {
  Badge,
  Card,
  ErrorBanner,
  Field,
  InfoBanner,
  PageGrid,
  StatCard,
  btnSecondary,
  inputClass,
  tableHeadClass,
  thClass,
  thRightClass,
} from './ui/primitives';
import {
  digitsOnly,
  downloadBlob,
  exportToExcel,
  formatPercent,
  formatRupiah,
  validateNpwp16,
} from '../utils/formatters';
import { parseCsv } from '../utils/csv';
import {
  BULAN_NAMES,
  calculateUmkmYear,
} from '../utils/tax/umkm';

interface UmkmModuleProps {
  umkmList: UmkmData[];
  profileId: string;
  onSave: (umkm: UmkmData) => void;
}

export const UmkmModule: React.FC<UmkmModuleProps> = ({ umkmList, profileId, onSave }) => {
  const existing = useMemo(
    () => umkmList.find((u) => u.profileId === profileId) ?? null,
    [umkmList, profileId]
  );

  const [draft, setDraft] = useState<UmkmData>(() =>
    existing
      ? { ...existing, months: existing.months.map((m) => ({ ...m })) }
      : {
          id: `umkm-${profileId}`,
          profileId,
          profile: {
            namaUsaha: '',
            npwp: '',
            tahunPajak: new Date().getFullYear(),
            jenisWp: 'OP',
          },
          months: BULAN_NAMES.map((bulanNama, bulanIndex) => ({
            bulanIndex,
            bulanNama,
            omzet: 0,
          })),
        }
  );

  const [formError, setFormError] = useState<string | null>(null);

  const summary = useMemo(
    () => calculateUmkmYear(draft.months, draft.profile.jenisWp),
    [draft.months, draft.profile.jenisWp]
  );

  const updateProfile = <K extends keyof UmkmProfile>(key: K, value: UmkmProfile[K]) => {
    setDraft((prev) => ({ ...prev, profile: { ...prev.profile, [key]: value } }));
  };

  const updateOmzet = (bulanIndex: number, raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    setDraft((prev) => ({
      ...prev,
      months: prev.months.map((m) => (m.bulanIndex === bulanIndex ? { ...m, omzet: val } : m)),
    }));
  };

  const handleSave = () => {
    if (!draft.profile.namaUsaha.trim()) {
      setFormError('Nama usaha wajib diisi.');
      return;
    }
    if (!validateNpwp16(draft.profile.npwp)) {
      setFormError('NPWP / NIK harus tepat 16 digit angka.');
      return;
    }
    setFormError(null);
    onSave({ ...draft, profile: { ...draft.profile } });
  };

  const handleExport = () => {
    const rows = summary.rows.map((r) => ({
      Bulan: r.bulanNama,
      'Peredaran Bruto / Omzet (Rp)': r.omzet,
      'Akumulasi Omzet (Rp)': r.akumulasiOmzet,
      'Omzet Bebas Pajak 0% (Rp)': r.omzetBebasPajak,
      'Omzet Kena Pajak 0,5% (Rp)': r.omzetKenaPajak,
      'PPh Final 0,5% Terutang (Rp)': r.pphFinal,
    }));
    exportToExcel(
      rows,
      `UMKM ${draft.profile.tahunPajak}`,
      `Rekap_UMKM_PP55_${draft.profile.tahunPajak}.xlsx`
    );
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState<string | null>(null);

  const downloadTemplate = () => {
    const header = 'bulan,omzet\n';
    const sample = 'Januari,68000000\nFebruari,74500000\n';
    downloadBlob(header + sample, 'Template_Impor_UMKM.csv', 'text/csv;charset=utf-8');
  };

  const handleImportCsv = async (file: File) => {
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length < 2) {
        setFormError('CSV kosong atau hanya berisi header.');
        return;
      }
      const headers = rows[0].map((h) => h.trim().toLowerCase());
      const iBulan = headers.indexOf('bulan');
      const iOmzet = headers.indexOf('omzet');
      let ok = 0;
      const nextMonths = draft.months.map((m) => ({ ...m }));
      for (const row of rows.slice(1)) {
        const bulanRaw = (iBulan >= 0 ? row[iBulan] ?? '' : '').trim();
        const omzet = Number(iOmzet >= 0 ? row[iOmzet] ?? '' : '0') || 0;
        const idxName = BULAN_NAMES.findIndex((b) => b === bulanRaw);
        const idxNum = Number(bulanRaw) - 1;
        const target =
          idxName >= 0 ? idxName : idxNum >= 0 && idxNum < 12 ? idxNum : -1;
        if (target >= 0) {
          nextMonths[target] = { ...nextMonths[target], omzet };
          ok += 1;
        }
      }
      setDraft((prev) => ({ ...prev, months: nextMonths }));
      onSave({ ...draft, months: nextMonths });
      setImportResult(`Impor selesai: ${ok} bulan diperbarui.`);
    } catch {
      setFormError('Gagal membaca file CSV.');
    }
  };

  const statusTone =
    summary.statusPlafon === 'aman'
      ? 'emerald'
      : summary.statusPlafon === 'mendekati'
        ? 'amber'
        : 'rose';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Omzet Setahun"
          value={formatRupiah(summary.totalOmzet)}
          sub={`Tahun pajak ${draft.profile.tahunPajak}`}
        />
        <StatCard
          label="Omzet Bebas Pajak (0%)"
          value={formatRupiah(summary.totalOmzetBebasPajak)}
          accent="text-aman"
          sub="Fasilitas WP orang pribadi"
        />
        <StatCard
          label="Total PPh Final 0,5%"
          value={formatRupiah(summary.totalPphFinal)}
          accent="text-awas"
          sub="PP 55/2022"
        />
        <StatCard
          label="Status Plafon Rp 4,8 M"
          value={formatPercent(summary.persentaseTerhadapPlafon)}
          accent={statusTone === 'rose' ? 'text-bahaya' : statusTone === 'amber' ? 'text-awas' : 'text-aman'}
          sub={summary.statusPlafon}
        />
      </div>

      <PageGrid>
        <div className="space-y-6 xl:col-span-5">
          <Card
            title="Profil Wajib Pajak UMKM"
            subtitle="PP 55/2022 — PPh Final 0,5%."
            icon={<Store className="h-5 w-5 text-awas" />}
          >
            <div className="space-y-3.5">
              {formError && <ErrorBanner message={formError} />}

              <Field label="Nama Usaha">
                <input
                  type="text"
                  value={draft.profile.namaUsaha}
                  onChange={(e) => updateProfile('namaUsaha', e.target.value)}
                  placeholder="Contoh: UD Berkah Mandiri Digital"
                  className={inputClass}
                />
              </Field>

              <Field label="NPWP / NIK (16 Digit)" hint={`${draft.profile.npwp.length}/16`}>
                <input
                  type="text"
                  maxLength={16}
                  value={draft.profile.npwp}
                  onChange={(e) => updateProfile('npwp', digitsOnly(e.target.value))}
                  className={`${inputClass} font-mono`}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Tahun Pajak">
                  <input
                    type="number"
                    min={2020}
                    value={draft.profile.tahunPajak}
                    onChange={(e) => updateProfile('tahunPajak', Number(e.target.value) || 0)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Jenis Wajib Pajak">
                  <select
                    value={draft.profile.jenisWp}
                    onChange={(e) => updateProfile('jenisWp', e.target.value as 'OP' | 'BADAN')}
                    className={inputClass}
                  >
                    <option value="OP">Orang Pribadi</option>
                    <option value="BADAN">Badan</option>
                  </select>
                </Field>
              </div>

              <div className="rounded-xl border border-awas/30 bg-awas-lembut p-3.5 text-xs">
                {draft.profile.jenisWp === 'OP' ? (
                  <p className="text-awas">
                    WP Orang Pribadi mendapat fasilitas bebas pajak atas peredaran bruto s.d. Rp 500
                    juta. Selebihnya dikenakan tarif final 0,5%.
                  </p>
                ) : (
                  <p className="text-awas">
                    WP Badan dikenakan tarif final 0,5% langsung atas seluruh peredaran bruto.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {summary.statusPlafon === 'aman' ? (
                  <Badge tone="emerald">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Dalam plafon
                  </Badge>
                ) : (
                  <Badge tone={statusTone}>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {summary.statusPlafon === 'melebihi'
                      ? 'Melebihi Rp 4,8 M — wajib pembukuan'
                      : 'Mendekati plafon Rp 4,8 M'}
                  </Badge>
                )}
              </div>

              <button type="button" onClick={handleSave} className={`${btnSecondary} w-full`}>
                Simpan Profil UMKM
              </button>
            </div>
          </Card>

          <Card
            title="Ekspor Rekap"
            subtitle="Rekapitulasi setahun ke Excel / impor omzet per bulan."
            actions={
              <>
                <button type="button" onClick={handleExport} className={btnSecondary}>
                  <FileSpreadsheet className="h-4 w-4 text-aman" />
                  Ekspor Excel
                </button>
                <button type="button" onClick={downloadTemplate} className={btnSecondary}>
                  <FileSpreadsheet className="h-3.5 w-3.5 text-aman" />
                  Template
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={btnSecondary}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Impor CSV
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImportCsv(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                {importResult && (
                  <span className="text-xs font-semibold text-aman">{importResult}</span>
                )}
              </>
            }
          >
            <InfoBanner tone="slate" title="Batas dan ketentuan">
              Omzet di atas Rp 4,8 M dalam satu tahun pajak mewajibkan WP membuat pembukuan dan
              dikenakan tarif PPh umum pada tahun pajak berikutnya.
            </InfoBanner>
          </Card>
        </div>

        <div className="xl:col-span-7">
          <Card
            title="Rekap Omzet 12 Bulan"
            subtitle="Edit omzet per bulan; seluruh angka turunan dihitung otomatis."
            bodyClassName="mt-4 overflow-x-auto"
          >
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={tableHeadClass}>
                  <th className={thClass}>Bulan</th>
                  <th className={thClass}>Omzet (Rp)</th>
                  <th className={thRightClass}>Akumulasi</th>
                  <th className={thRightClass}>Bebas Pajak</th>
                  <th className={thRightClass}>Kena Pajak</th>
                  <th className={thRightClass}>PPh Final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {summary.rows.map((row) => (
                  <tr key={row.bulanIndex} className="hover:bg-meja">
                    <td className="py-2.5 pr-3 font-semibold text-tinta">
                      {row.bulanNama}
                    </td>
                    <td className="py-2.5 pr-3">
                      <input
                        type="number"
                        min={0}
                        value={row.omzet}
                        onChange={(e) => updateOmzet(row.bulanIndex, e.target.value)}
                        className="w-44 rounded-lg border border-garis-kuat px-2.5 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                      />
                    </td>
                    <td className="py-2.5 pr-3 text-right font-medium text-tinta">
                      {formatRupiah(row.akumulasiOmzet)}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-aman">
                      {formatRupiah(row.omzetBebasPajak)}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-tinta">
                      {formatRupiah(row.omzetKenaPajak)}
                    </td>
                    <td className="py-2.5 text-right font-bold text-tinta">
                      {formatRupiah(row.pphFinal)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-garis bg-meja font-bold text-tinta">
                  <td className="py-3 pr-3">TOTAL SETAHUN</td>
                  <td className="py-3 pr-3">{formatRupiah(summary.totalOmzet)}</td>
                  <td className="py-3 pr-3 text-right">-</td>
                  <td className="py-3 pr-3 text-right text-aman">
                    {formatRupiah(summary.totalOmzetBebasPajak)}
                  </td>
                  <td className="py-3 pr-3 text-right">
                    {formatRupiah(summary.totalOmzetKenaPajak)}
                  </td>
                  <td className="py-3 text-right text-awas">
                    {formatRupiah(summary.totalPphFinal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </Card>
        </div>
      </PageGrid>
    </div>
  );
};
