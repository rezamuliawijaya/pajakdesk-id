import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calculator,
  CheckCircle2,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  Info,
  Plus,
  Printer,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  PphBadanAdjustment,
  PphBadanYearData,
  TaxProfile,
} from '../types/tax';
import {
  calculatePphBadan,
  PASAL_31E_BATAS_PEREDARAN,
  TARIF_PPH_BADAN,
} from '../utils/tax/pphBadan';
import {
  Badge,
  Card,
  EmptyRow,
  ErrorBanner,
  Field,
  InfoBanner,
  KeyValue,
  Modal,
  PageGrid,
  StatCard,
  btnDangerIcon,
  btnGhost,
  btnPrimary,
  btnSecondary,
  inputClass,
  labelClass,
  monoInputClass,
  tableHeadClass,
  thClass,
  thRightClass,
} from './ui/primitives';
import {
  exportToExcel,
  formatPercent,
  formatRupiah,
  slugifyFilename,
} from '../utils/formatters';

interface PphBadanModuleProps {
  years: PphBadanYearData[];
  profiles: TaxProfile[];
  profileId: string;
  tarifPphBadan: number;
  onSave: (year: PphBadanYearData) => void;
  onDelete: (id: string) => void;
}

type AdjKey = 'koreksiPositif' | 'koreksiNegatif';

type NumericField =
  | 'peredaranBruto'
  | 'biayaFiskal'
  | 'penghasilanFinal'
  | 'penghasilanTidakKenaPajak'
  | 'penghasilanNetoLuarNegeri'
  | 'kreditPph22'
  | 'kreditPph23'
  | 'kreditPph24'
  | 'kreditPph25'
  | 'pphDibayarDimukaLainnya'
  | 'ppnMasukanDikreditkan'
  | 'ppnKeluaran';

const BASE_YEARS = [2023, 2024, 2025, 2026, 2027];

const createAdjustment = (): PphBadanAdjustment => ({
  id: `adj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
  label: '',
  nilai: 0,
});

const createBlankYear = (
  profileId: string,
  tahun: number
): PphBadanYearData => ({
  id: `pphbadan-${profileId}-${tahun}`,
  profileId,
  tahun,
  peredaranBruto: 0,
  biayaFiskal: 0,
  koreksiPositif: [],
  koreksiNegatif: [],
  penghasilanFinal: 0,
  penghasilanTidakKenaPajak: 0,
  penghasilanNetoLuarNegeri: 0,
  kreditPph22: 0,
  kreditPph23: 0,
  kreditPph24: 0,
  kreditPph25: 0,
  pphDibayarDimukaLainnya: 0,
  ppnMasukanDikreditkan: 0,
  ppnKeluaran: 0,
  catatan: '',
});

const withAdjustments = (
  data: PphBadanYearData,
  jenis: AdjKey,
  next: PphBadanAdjustment[]
): PphBadanYearData =>
  jenis === 'koreksiPositif'
    ? { ...data, koreksiPositif: next }
    : { ...data, koreksiNegatif: next };

interface KertasKerjaRow {
  label: string;
  value: React.ReactNode;
  strong?: boolean;
  tone?: 'rose' | 'emerald' | 'slate';
}

export const PphBadanModule: React.FC<PphBadanModuleProps> = (props) => {
  const { years, profiles, profileId, tarifPphBadan, onSave, onDelete } = props;

  const badanProfiles = useMemo(
    () => profiles.filter((p) => p.jenisWp === 'BADAN'),
    [profiles]
  );

  const initialProfileId = badanProfiles.some((p) => p.id === profileId)
    ? profileId
    : badanProfiles[0]?.id ?? profileId;

  const [selectedProfileId, setSelectedProfileId] = useState(initialProfileId);

  const [tahun, setTahun] = useState(() => new Date().getFullYear());
  const [draft, setDraft] = useState<PphBadanYearData>(
    () =>
      years.find((y) => y.profileId === initialProfileId) ??
      createBlankYear(initialProfileId, new Date().getFullYear())
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  const tarif = tarifPphBadan || TARIF_PPH_BADAN;

  const findSaved = (pid: string, thn: number): PphBadanYearData | null =>
    years.find((y) => y.profileId === pid && y.tahun === thn) ?? null;

  // Resinkronkan draft saat pilihan profil/tahun berubah (pola terarah React),
  // tanpa efek yang memicu setState sinkron.
  const selectionKey = `${selectedProfileId}|${tahun}`;
  const [prevSelectionKey, setPrevSelectionKey] = useState(selectionKey);
  if (prevSelectionKey !== selectionKey) {
    setPrevSelectionKey(selectionKey);
    const saved = findSaved(selectedProfileId, tahun);
    setDraft(saved ? { ...saved } : createBlankYear(selectedProfileId, tahun));
  }

  const tahunOptions = useMemo(() => {
    const set = new Set<number>(BASE_YEARS);
    years
      .filter((y) => y.profileId === selectedProfileId)
      .forEach((y) => set.add(y.tahun));
    set.add(tahun);
    return [...set].sort((a, b) => a - b);
  }, [years, selectedProfileId, tahun]);

  const result = useMemo(
    () => calculatePphBadan(draft, tarif),
    [draft, tarif]
  );

  const historyRows = useMemo(
    () =>
      years
        .filter((y) => y.profileId === selectedProfileId)
        .sort((a, b) => b.tahun - a.tahun)
        .map((y) => ({ data: y, res: calculatePphBadan(y, tarif) })),
    [years, selectedProfileId, tarif]
  );

  const selectedProfile =
    badanProfiles.find((p) => p.id === selectedProfileId) ?? null;

  const isSaved = findSaved(selectedProfileId, tahun) !== null;

  /* ------------------------------- Mutations ------------------------------- */

  const setNum = (key: NumericField, raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    setDraft((d) => ({ ...d, [key]: val }) as PphBadanYearData);
  };

  const addAdjustment = (jenis: AdjKey) =>
    setDraft((d) =>
      withAdjustments(d, jenis, [...d[jenis], createAdjustment()])
    );

  const updateAdjustment = (
    jenis: AdjKey,
    id: string,
    patch: Partial<PphBadanAdjustment>
  ) =>
    setDraft((d) =>
      withAdjustments(
        d,
        jenis,
        d[jenis].map((a) => (a.id === id ? { ...a, ...patch } : a))
      )
    );

  const removeAdjustment = (jenis: AdjKey, id: string) =>
    setDraft((d) =>
      withAdjustments(
        d,
        jenis,
        d[jenis].filter((a) => a.id !== id)
      )
    );

  /* -------------------------------- Actions -------------------------------- */

  const handleLoadSaved = () => {
    const saved = findSaved(selectedProfileId, tahun);
    setDraft(saved ? { ...saved } : createBlankYear(selectedProfileId, tahun));
  };

  const handleNewBlank = () => {
    setFormError(null);
    setDraft(createBlankYear(selectedProfileId, tahun));
  };

  const handleLoadYear = (data: PphBadanYearData) => {
    setSelectedProfileId(data.profileId);
    setTahun(data.tahun);
    setDraft({ ...data });
  };

  const handleSave = () => {
    setFormError(null);
    const hasEmptyLabel = [
      ...draft.koreksiPositif,
      ...draft.koreksiNegatif,
    ].some((a) => !a.label.trim());
    if (hasEmptyLabel) {
      setFormError(
        'Setiap baris koreksi fiskal wajib memiliki label sebelum data disimpan.'
      );
      return;
    }

    const cleaned: PphBadanYearData = {
      ...draft,
      id: draft.id || `pphbadan-${selectedProfileId}-${tahun}`,
      profileId: selectedProfileId,
      tahun,
      catatan: draft.catatan?.trim() ?? '',
    };
    onSave(cleaned);
    setDraft(cleaned);
  };

  const handleExport = () => {
    const rows: Record<string, string | number>[] = [
      { Uraian: 'Wajib Pajak', Nilai: selectedProfile?.nama ?? '-' },
      { Uraian: 'NPWP/NIK', Nilai: selectedProfile?.npwpNik ?? '-' },
      { Uraian: 'Tahun Pajak', Nilai: tahun },
      { Uraian: 'Tarif PPh Badan (%)', Nilai: tarif },
      { Uraian: 'Peredaran Bruto (Rp)', Nilai: result.peredaranBruto },
      { Uraian: 'Biaya Fiskal 3M (Rp)', Nilai: draft.biayaFiskal },
      {
        Uraian: 'Koreksi Fiskal Positif (Rp)',
        Nilai: result.koreksiPositifTotal,
      },
      {
        Uraian: 'Koreksi Fiskal Negatif (Rp)',
        Nilai: result.koreksiNegatifTotal,
      },
      {
        Uraian: 'Penghasilan Neto Fiskal (Rp)',
        Nilai: result.penghasilanNetoFiskal,
      },
      {
        Uraian: 'Penghasilan Objek PPh Final (Rp)',
        Nilai: result.penghasilanFinal,
      },
      {
        Uraian: 'Penghasilan Tidak Kena Pajak (Rp)',
        Nilai: result.penghasilanTidakKenaPajak,
      },
      {
        Uraian: 'Penghasilan Kena Pajak (Rp)',
        Nilai: result.pkpSebelumFasilitas,
      },
      {
        Uraian: 'PKP Dapat Fasilitas Pasal 31E (Rp)',
        Nilai: result.pkpDapatFasilitas,
      },
      { Uraian: 'PKP Tanpa Fasilitas (Rp)', Nilai: result.pkpTidakDapatFasilitas },
      { Uraian: 'PPh Badan Terutang (Rp)', Nilai: result.pphBadanTerutang },
      { Uraian: 'Kredit Pajak Total (Rp)', Nilai: result.kreditPajakTotal },
      {
        Uraian: 'PPh Kurang/Lebih Bayar (Rp)',
        Nilai: result.pphKurangLebihBayar,
      },
      {
        Uraian: 'Angsuran PPh 25 per Bulan (Rp)',
        Nilai: result.angsuranPph25TahunBerikutnya,
      },
      {
        Uraian: 'PPN Kurang/Lebih Bayar (Rp)',
        Nilai: result.ppnKurangLebihBayar,
      },
    ];
    exportToExcel(
      rows,
      `PPh Badan ${tahun}`,
      `Rekap_PPh_Badan_${slugifyFilename(
        selectedProfile?.nama ?? 'WP'
      )}_${tahun}.xlsx`
    );
  };

  /* ------------------------------ Derived UI ------------------------------- */

  const kurangLebihBayar = result.pphKurangLebihBayar;
  const kbLabel =
    kurangLebihBayar >= 0
      ? 'PPh Pasal 29 (Kurang Bayar)'
      : 'PPh Pasal 28A (Lebih Bayar)';
  const kbTone: 'rose' | 'emerald' = kurangLebihBayar >= 0 ? 'rose' : 'emerald';

  const ppnKurangLebihBayar = result.ppnKurangLebihBayar;
  const ppnLabel =
    ppnKurangLebihBayar >= 0 ? 'PPN Kurang Bayar' : 'PPN Lebih Bayar';

  const kertasKerjaRows: KertasKerjaRow[] = [
    {
      label: 'Peredaran Bruto (omzet)',
      value: formatRupiah(result.peredaranBruto),
    },
    {
      label: '(-) Biaya Fiskal 3M yang boleh dikurangkan',
      value: formatRupiah(draft.biayaFiskal),
    },
    {
      label: '(+) Koreksi fiskal positif',
      value: formatRupiah(result.koreksiPositifTotal),
    },
    {
      label: '(-) Koreksi fiskal negatif',
      value: formatRupiah(result.koreksiNegatifTotal),
    },
    {
      label: 'Penghasilan Neto Fiskal',
      value: formatRupiah(result.penghasilanNetoFiskal),
      strong: true,
    },
    {
      label: '(-) Penghasilan objek PPh final',
      value: formatRupiah(result.penghasilanFinal),
    },
    {
      label: '(-) Penghasilan tidak kena pajak',
      value: formatRupiah(result.penghasilanTidakKenaPajak),
    },
    {
      label: 'Penghasilan Kena Pajak (PKP)',
      value: formatRupiah(result.pkpSebelumFasilitas),
      strong: true,
    },
    ...(result.eligiblePasal31E && result.pkpSebelumFasilitas > 0
      ? [
          {
            label: `PKP dapat fasilitas Pasal 31E (efektif ${formatPercent(
              tarif / 2
            )})`,
            value: formatRupiah(result.pkpDapatFasilitas),
          },
          {
            label: 'PPh atas PKP dapat fasilitas',
            value: formatRupiah(result.pphDapatFasilitas),
          },
          {
            label: `PKP tidak dapat fasilitas (${formatPercent(tarif)})`,
            value: formatRupiah(result.pkpTidakDapatFasilitas),
          },
          {
            label: 'PPh atas PKP tidak dapat fasilitas',
            value: formatRupiah(result.pphTidakDapatFasilitas),
          },
        ]
      : []),
    {
      label: 'PPh Badan Terutang',
      value: formatRupiah(result.pphBadanTerutang),
      strong: true,
    },
    {
      label: '(-) Kredit pajak total',
      value: formatRupiah(result.kreditPajakTotal),
    },
    {
      label: kbLabel,
      value: formatRupiah(Math.abs(kurangLebihBayar)),
      strong: true,
      tone: kbTone,
    },
    {
      label: 'Angsuran PPh Pasal 25 tahun berikutnya (per bulan)',
      value: formatRupiah(result.angsuranPph25TahunBerikutnya),
    },
  ];

  const ppnRows: KertasKerjaRow[] = [
    { label: 'PPN Keluaran', value: formatRupiah(draft.ppnKeluaran) },
    {
      label: '(-) PPN Masukan dikreditkan',
      value: formatRupiah(draft.ppnMasukanDikreditkan),
    },
    {
      label: ppnLabel,
      value: formatRupiah(Math.abs(ppnKurangLebihBayar)),
      strong: true,
      tone: ppnKurangLebihBayar >= 0 ? 'rose' : 'emerald',
    },
  ];

  const renderNumberField = (key: NumericField, label: string) => (
    <Field label={label} hint="Rp">
      <input
        type="number"
        min={0}
        step={1000000}
        inputMode="numeric"
        value={draft[key]}
        onChange={(e) => setNum(key, e.target.value)}
        className={`${monoInputClass} text-right tabular-nums`}
      />
    </Field>
  );

  const renderAdjustmentList = (
    jenis: AdjKey,
    title: string,
    desc: string
  ) => {
    const items = draft[jenis];
    return (
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-tinta uppercase">
              {title}
            </h4>
            <p className="text-[11px] text-tinta-lemah">{desc}</p>
          </div>
          <button
            type="button"
            onClick={() => addAdjustment(jenis)}
            className={btnGhost}
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Baris
          </button>
        </div>

        <div className="mt-2 overflow-x-auto rounded-xl border border-garis">
          <table className="w-full text-left text-xs">
            <thead className="bg-meja">
              <tr>
                <th className="px-2.5 py-2 font-semibold text-tinta-lemah">
                  Label Koreksi
                </th>
                <th className="w-44 px-2.5 py-2 text-right font-semibold text-tinta-lemah">
                  Nilai (Rp)
                </th>
                <th className="w-10 px-2.5 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-garis">
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="py-4 text-center text-xs text-tinta-lemah"
                  >
                    Belum ada baris koreksi.
                  </td>
                </tr>
              ) : (
                items.map((a) => (
                  <tr key={a.id}>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={a.label}
                        placeholder="contoh: biaya entertainment tanpa daftar nominatif"
                        onChange={(e) =>
                          updateAdjustment(jenis, a.id, {
                            label: e.target.value,
                          })
                        }
                        className={inputClass}
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="number"
                        min={0}
                        step={1000000}
                        inputMode="numeric"
                        value={a.nilai}
                        onChange={(e) =>
                          updateAdjustment(jenis, a.id, {
                            nilai: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className={`${monoInputClass} text-right tabular-nums`}
                      />
                    </td>
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeAdjustment(jenis, a.id)}
                        className={btnDangerIcon}
                        aria-label="Hapus baris koreksi"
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
    );
  };

  return (
    <div className="space-y-6">
      {/* Pemilih tahun pajak & WP badan */}
      <Card
        title="Pemilih Tahun Pajak & Wajib Pajak Badan"
        subtitle="Kertas kerja SPT 1771 dan fasilitas Pasal 31E UU PPh"
        icon={<Building2 className="h-5 w-5 text-tinta-biru" />}
        actions={
          <>
            <button
              type="button"
              onClick={handleLoadSaved}
              disabled={!isSaved}
              className={`${btnSecondary} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <FolderOpen className="h-3.5 w-3.5 text-tinta-biru" />
              Muat Data Tersimpan
            </button>
            <button
              type="button"
              onClick={handleNewBlank}
              className={btnSecondary}
            >
              <FilePlus2 className="h-3.5 w-3.5 text-tinta-biru" />
              Buat Data Baru
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Field label="Wajib Pajak Badan" className="md:col-span-2">
            <select
              value={selectedProfileId}
              onChange={(e) => setSelectedProfileId(e.target.value)}
              className={inputClass}
            >
              {badanProfiles.length === 0 ? (
                <option value={selectedProfileId}>
                  Belum ada wajib pajak badan terdaftar
                </option>
              ) : (
                badanProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} • {p.npwpNik}
                  </option>
                ))
              )}
            </select>
          </Field>

          <Field label="Tahun Pajak">
            <select
              value={tahun}
              onChange={(e) => setTahun(Number(e.target.value))}
              className={inputClass}
            >
              {tahunOptions.map((thn) => (
                <option key={thn} value={thn}>
                  {thn}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Status Data">
            <div className="flex h-full items-center gap-2 rounded-xl border border-garis bg-meja px-3 py-2 text-xs">
              {isSaved ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-aman" />
                  <span className="font-semibold break-all text-tinta">
                    Tersimpan (id: {draft.id})
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 shrink-0 text-awas" />
                  <span className="font-semibold text-tinta">
                    Belum ada data tersimpan
                  </span>
                </>
              )}
            </div>
          </Field>
        </div>
      </Card>

      {/* InfoBanner tarif & Pasal 31E */}
      <InfoBanner
        tone="blue"
        title="Tarif PPh Badan & Fasilitas Pasal 31E"
        icon={<Info className="h-4 w-4 text-tinta-biru" />}
      >
        Tarif umum PPh Badan {formatPercent(tarif)} (Pasal 17 UU PPh s.t.d.t.d.
        UU HPP). Fasilitas Pasal 31E: WP badan dengan{' '}
        <strong>peredaran bruto sampai Rp 50 M</strong> mendapat pengurangan
        tarif 50% atas bagian PKP dari peredaran bruto sampai{' '}
        <strong>Rp 4,8 M</strong> (tarif efektif {formatPercent(tarif / 2)}).
        Perseroan terbuka (Tbk) dengan syarat kepemilikan publik tertentu dapat
        menggunakan tarif 19%.
      </InfoBanner>

      {/* Ringkasan angka kunci */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Peredaran Bruto"
          value={formatRupiah(result.peredaranBruto)}
          icon={<FileSpreadsheet className="h-4 w-4" />}
          iconClass="bg-tinta-biru/10 text-tinta-biru"
          sub={`Tahun pajak ${tahun}`}
        />
        <StatCard
          label="Penghasilan Kena Pajak"
          value={formatRupiah(result.pkpSebelumFasilitas)}
          icon={<Calculator className="h-4 w-4" />}
          iconClass="bg-tinta-biru/10 text-tinta-biru"
          accent="text-tinta-biru"
          sub={
            result.eligiblePasal31E ? (
              <Badge tone="emerald">
                <CheckCircle2 className="h-3 w-3" /> Fasilitas Pasal 31E aktif
              </Badge>
            ) : (
              <Badge tone="slate">Tanpa fasilitas Pasal 31E</Badge>
            )
          }
        />
        <StatCard
          label="PPh Badan Terutang"
          value={formatRupiah(result.pphBadanTerutang)}
          icon={<Calculator className="h-4 w-4" />}
          iconClass="bg-tinta-biru/10 text-tinta-biru"
          accent="text-tinta-biru"
          sub={
            kurangLebihBayar >= 0
              ? `Kurang bayar ${formatRupiah(kurangLebihBayar)}`
              : `Lebih bayar ${formatRupiah(Math.abs(kurangLebihBayar))}`
          }
        />
      </div>

      {formError && <ErrorBanner message={formError} />}

      <PageGrid>
        {/* Form kertas kerja */}
        <div className="xl:col-span-7">
          <Card
            title="Kertas Kerja Rekonsiliasi Fiskal"
            subtitle="Seluruh nilai dalam Rupiah. Pratinjau hasil terhitung otomatis."
            icon={<Calculator className="h-5 w-5 text-tinta-biru" />}
            actions={
              <button type="button" onClick={handleSave} className={btnPrimary}>
                <Save className="h-4 w-4" /> Simpan Data
              </button>
            }
          >
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {renderNumberField('peredaranBruto', 'Peredaran Bruto (omzet)')}
                {renderNumberField(
                  'biayaFiskal',
                  'Biaya Fiskal (biaya 3M yang boleh dikurangkan)'
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {renderNumberField(
                  'penghasilanFinal',
                  'Penghasilan objek PPh final'
                )}
                {renderNumberField(
                  'penghasilanTidakKenaPajak',
                  'Penghasilan tidak kena pajak'
                )}
                {renderNumberField(
                  'penghasilanNetoLuarNegeri',
                  'Penghasilan neto luar negeri'
                )}
              </div>

              {renderAdjustmentList(
                'koreksiPositif',
                'Koreksi Fiskal Positif',
                'Biaya/penghasilan yang menambah penghasilan neto fiskal.'
              )}
              {renderAdjustmentList(
                'koreksiNegatif',
                'Koreksi Fiskal Negatif',
                'Penghasilan yang mengurangi penghasilan neto fiskal.'
              )}

              <div>
                <h4 className="mb-2 text-xs font-bold text-tinta uppercase">
                  Kredit Pajak
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {renderNumberField('kreditPph22', 'Kredit PPh 22')}
                  {renderNumberField('kreditPph23', 'Kredit PPh 23')}
                  {renderNumberField('kreditPph24', 'Kredit PPh 24')}
                  {renderNumberField('kreditPph25', 'Kredit PPh 25 (disetor)')}
                  {renderNumberField(
                    'pphDibayarDimukaLainnya',
                    'PPh dibayar di muka lainnya'
                  )}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold text-tinta uppercase">
                  Pajak Pertambahan Nilai
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {renderNumberField('ppnKeluaran', 'PPN Keluaran')}
                  {renderNumberField(
                    'ppnMasukanDikreditkan',
                    'PPN Masukan dikreditkan'
                  )}
                </div>
              </div>

              <div>
                <label className={labelClass} htmlFor="pphbadan-catatan">
                  Catatan
                </label>
                <textarea
                  id="pphbadan-catatan"
                  rows={3}
                  value={draft.catatan ?? ''}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, catatan: e.target.value }))
                  }
                  placeholder="Catatan kertas kerja, dasar koreksi, atau keterangan lain."
                  className={inputClass}
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-garis pt-4">
                <button
                  type="button"
                  onClick={handleNewBlank}
                  className={btnSecondary}
                >
                  <FilePlus2 className="h-3.5 w-3.5 text-tinta-biru" /> Reset Form
                </button>
                <button
                  type="button"
                  onClick={handleExport}
                  className={btnSecondary}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-tinta-biru" />
                  Ekspor Excel
                </button>
                <button type="button" onClick={handleSave} className={btnPrimary}>
                  <Save className="h-4 w-4" /> Simpan Data
                </button>
              </div>
            </div>
          </Card>
        </div>

        {/* Hasil kertas kerja */}
        <div className="xl:col-span-5">
          <Card
            title="Kertas Kerja Hasil (SPT 1771)"
            subtitle={`Alur perhitungan PPh Badan tahun ${tahun}`}
            actions={
              <button
                type="button"
                onClick={() => setPrintOpen(true)}
                className={btnSecondary}
              >
                <Printer className="h-3.5 w-3.5 text-tinta-biru" /> Cetak
              </button>
            }
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {result.eligiblePasal31E ? (
                  <Badge tone="emerald">
                    <CheckCircle2 className="h-3 w-3" /> Fasilitas Pasal 31E
                    aktif
                  </Badge>
                ) : (
                  <Badge tone="slate">Tidak memenuhi Pasal 31E</Badge>
                )}
                <Badge tone="blue">Tarif {formatPercent(tarif)}</Badge>
              </div>

              {result.peredaranBruto > PASAL_31E_BATAS_PEREDARAN && (
                <div className="flex items-start gap-2 rounded-xl border border-awas/30 bg-awas-lembut px-3 py-2 text-[11px] text-awas">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-awas" />
                  <span>
                    Peredaran bruto melebihi Rp 50 M, sehingga fasilitas Pasal
                    31E tidak berlaku dan seluruh PKP dikenakan tarif penuh{' '}
                    {formatPercent(tarif)}.
                  </span>
                </div>
              )}

              <KeyValue rows={kertasKerjaRows} />

              <div>
                <h4 className="mb-1 text-xs font-bold text-tinta uppercase">
                  Pajak Pertambahan Nilai
                </h4>
                <KeyValue rows={ppnRows} />
              </div>

              <p className="rounded-xl bg-tinta-biru/10 px-3 py-2 text-[11px] text-tinta-biru">
                Angsuran PPh Pasal 25 tahun berikutnya dihitung dari PPh Badan
                terutang dikurangi kredit PPh 22, 23, dan 24, lalu dibagi 12
                bulan.
              </p>
            </div>
          </Card>
        </div>
      </PageGrid>

      {/* Riwayat data per WP */}
      <Card
        title="Riwayat Kertas Kerja PPh Badan"
        subtitle={
          selectedProfile
            ? `Wajib pajak: ${selectedProfile.nama}`
            : 'Belum ada wajib pajak badan terpilih'
        }
        icon={<FolderOpen className="h-5 w-5 text-tinta-biru" />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={tableHeadClass}>
                <th className={thClass}>Tahun</th>
                <th className={thRightClass}>Peredaran Bruto</th>
                <th className={thRightClass}>PKP</th>
                <th className={thRightClass}>PPh Terutang</th>
                <th className={thClass}>Status</th>
                <th className={thRightClass}>Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-garis">
              {historyRows.length === 0 ? (
                <EmptyRow
                  colSpan={6}
                  message="Belum ada data PPh Badan tersimpan untuk wajib pajak ini."
                />
              ) : (
                historyRows.map(({ data, res }) => {
                  const status: {
                    label: string;
                    tone: 'rose' | 'emerald' | 'slate';
                  } =
                    res.pphKurangLebihBayar > 0
                      ? { label: 'Kurang Bayar', tone: 'rose' }
                      : res.pphKurangLebihBayar < 0
                        ? { label: 'Lebih Bayar', tone: 'emerald' }
                        : { label: 'Nihil', tone: 'slate' };
                  return (
                    <tr key={data.id} className="hover:bg-meja">
                      <td className="py-2.5 pr-3 font-bold text-tinta">
                        {data.tahun}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-medium tabular-nums text-tinta">
                        {formatRupiah(res.peredaranBruto)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-medium tabular-nums text-tinta">
                        {formatRupiah(res.pkpSebelumFasilitas)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold tabular-nums text-tinta-biru">
                        {formatRupiah(res.pphBadanTerutang)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge tone={status.tone}>
                          {status.tone === 'emerald' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : status.tone === 'rose' ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : null}
                          {status.label}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleLoadYear(data)}
                          className={`${btnGhost} mr-1`}
                        >
                          Muat
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(data.id)}
                          className={btnDangerIcon}
                          aria-label={`Hapus data tahun ${data.tahun}`}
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
      </Card>

      {/* Modal cetak kertas kerja */}
      <Modal
        open={printOpen}
        title="Pratinjau Cetak Kertas Kerja PPh Badan"
        subtitle={
          selectedProfile
            ? `${selectedProfile.nama} • NPWP/NIK ${selectedProfile.npwpNik} • Tahun ${tahun}`
            : `Tahun pajak ${tahun}`
        }
        onClose={() => setPrintOpen(false)}
        maxWidth="max-w-3xl"
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className={btnPrimary}
          >
            <Printer className="h-4 w-4" /> Cetak / PDF
          </button>
        }
      >
        <div className="space-y-4 text-sm">
          <div className="border-b-2 border-tinta-biru pb-3">
            <h4 className="text-base font-bold uppercase">
              Kertas Kerja PPh Badan (SPT 1771)
            </h4>
            <p className="text-xs text-tinta-lemah">
              {selectedProfile?.nama ?? 'Wajib pajak badan'} • NPWP/NIK:{' '}
              {selectedProfile?.npwpNik ?? '-'} • Tahun Pajak: {tahun} • Tarif:{' '}
              {formatPercent(tarif)}
            </p>
          </div>

          <KeyValue rows={kertasKerjaRows} />

          {(draft.koreksiPositif.length > 0 ||
            draft.koreksiNegatif.length > 0) && (
            <div>
              <h4 className="mb-1 text-xs font-bold text-tinta uppercase">
                Rincian Koreksi Fiskal
              </h4>
              <table className="w-full border-collapse border border-garis-kuat text-xs">
                <thead className="bg-meja">
                  <tr>
                    <th className="border border-garis-kuat p-2 text-left">
                      Jenis
                    </th>
                    <th className="border border-garis-kuat p-2 text-left">
                      Label
                    </th>
                    <th className="border border-garis-kuat p-2 text-right">
                      Nilai (Rp)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {draft.koreksiPositif.map((a) => (
                    <tr key={a.id}>
                      <td className="border border-garis-kuat p-2">Positif</td>
                      <td className="border border-garis-kuat p-2">{a.label}</td>
                      <td className="border border-garis-kuat p-2 text-right tabular-nums">
                        {formatRupiah(a.nilai)}
                      </td>
                    </tr>
                  ))}
                  {draft.koreksiNegatif.map((a) => (
                    <tr key={a.id}>
                      <td className="border border-garis-kuat p-2">Negatif</td>
                      <td className="border border-garis-kuat p-2">{a.label}</td>
                      <td className="border border-garis-kuat p-2 text-right tabular-nums">
                        {formatRupiah(a.nilai)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <h4 className="mb-1 text-xs font-bold text-tinta uppercase">
              Pajak Pertambahan Nilai
            </h4>
            <KeyValue rows={ppnRows} />
          </div>

          {draft.catatan && (
            <div className="rounded-xl border border-garis bg-meja p-3 text-xs">
              <p className="font-bold text-tinta">Catatan</p>
              <p className="mt-1 whitespace-pre-wrap text-tinta-lemah">
                {draft.catatan}
              </p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
