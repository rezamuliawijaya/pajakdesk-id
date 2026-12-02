import React, { useMemo, useRef, useState } from 'react';
import { Plus, Trash2, Copy, Check, FileSpreadsheet, Receipt, Upload } from 'lucide-react';
import type { BillingRecord, BillingStatus } from '../types/tax';
import {
  Badge,
  Card,
  EmptyRow,
  ErrorBanner,
  Field,
  InfoBanner,
  PageGrid,
  StatCard,
  btnGhost,
  btnPrimary,
  btnSecondary,
  inputClass,
  tableHeadClass,
  thClass,
  thRightClass,
} from './ui/primitives';
import { formatDateId, formatRupiah, downloadBlob } from '../utils/formatters';
import { parseCsv } from '../utils/csv';
import {
  generateBillingCsv,
  generateKodeBilling,
  getJenisSetoran,
  hitungJatuhTempoBayar,
  JENIS_SETORAN_OPTIONS,
  MASA_PAJAK_BILLING,
} from '../utils/tax/billing';

interface BillingModuleProps {
  records: BillingRecord[];
  profileId: string;
  onAdd: (record: BillingRecord) => void;
  onDelete: (id: string) => void;
  onUpdateStatus: (id: string, status: BillingStatus) => void;
  ppnKurangBayar: number;
  totalPph21: number;
  totalPotput: number;
  onUpdateNtpn: (id: string, ntpn: string) => void;
  onClearAll?: () => void;
}

const STATUS_TONE: Record<BillingStatus, 'slate' | 'amber' | 'emerald'> = {
  DRAFT: 'slate',
  TERKIRIM: 'amber',
  TERBAYAR: 'emerald',
};

const STATUS_LABEL: Record<BillingStatus, string> = {
  DRAFT: 'Draft',
  TERKIRIM: 'Terkirim',
  TERBAYAR: 'Terbayar',
};

const nextStatus = (status: BillingStatus): BillingStatus => {
  if (status === 'DRAFT') return 'TERKIRIM';
  if (status === 'TERKIRIM') return 'TERBAYAR';
  return 'DRAFT';
};

/** Tahun berjalan dibekukan saat modul dimuat (bersih & stabil untuk render). */
const CURRENT_YEAR = new Date().getFullYear();

export const BillingModule: React.FC<BillingModuleProps> = ({
  records,
  profileId,
  onAdd,
  onDelete,
  onUpdateStatus,
  ppnKurangBayar,
  totalPph21,
  totalPotput,
  onUpdateNtpn,
  onClearAll,
}) => {
  const [jenisKey, setJenisKey] = useState(JENIS_SETORAN_OPTIONS[0].key);
  const [masaPajak, setMasaPajak] = useState<string>('November');
  const [tahunPajak, setTahunPajak] = useState<string>(String(CURRENT_YEAR));
  const [jumlahSetor, setJumlahSetor] = useState('1000000');
  const [uraian, setUraian] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [filterStatus, setFilterStatus] = useState<'SEMUA' | BillingStatus>('SEMUA');
  const [search, setSearch] = useState('');

  const applyPrefill = (kind: 'ppn' | 'pph21' | 'potput') => {
    if (kind === 'ppn') {
      setJenisKey('PPN_DALAM_NEGERI');
      setJumlahSetor(String(Math.max(0, Math.round(ppnKurangBayar))));
      setMasaPajak(masaPajak);
      setTahunPajak(String(tahunPajak));
      setUraian(`PPN kurang bayar masa ${masaPajak}`);
    } else if (kind === 'pph21') {
      setJenisKey('PPH21_MASA');
      setJumlahSetor(String(Math.max(0, Math.round(totalPph21))));
      setUraian('Rekap PPh 21 terutang');
    } else {
      setJenisKey('PPH23');
      setJumlahSetor(String(Math.max(0, Math.round(totalPotput))));
      setUraian('Rekap PPh potput dipotong');
    }
  };

  const jenis = getJenisSetoran(jenisKey);
  const tahunNum = Number(tahunPajak) || CURRENT_YEAR;

  // Nomor urut otomatis per jenis setoran (MAP/KAP) per tahun.
  const nextSeq = useMemo(() => {
    const same = records.filter(
      (b) =>
        b.kodeMap === jenis.kodeMap &&
        b.kodeKap === jenis.kodeKap &&
        b.tahunPajak === tahunNum
    );
    return (same.length % 999_999) + 1;
  }, [records, jenis.kodeMap, jenis.kodeKap, tahunNum]);

  const kodeBillingPreview = useMemo(
    () =>
      generateKodeBilling({
        kodeMap: jenis.kodeMap,
        kodeKap: jenis.kodeKap,
        sequenceSeed: nextSeq,
      }),
    [jenis.kodeMap, jenis.kodeKap, nextSeq]
  );

  const jatuhTempo = useMemo(
    () => hitungJatuhTempoBayar({ bulanan: jenis.bulanan, masaPajak, tahunPajak: tahunNum }),
    [jenis.bulanan, masaPajak, tahunNum]
  );

  const myRecords = useMemo(
    () => records.filter((r) => r.profileId === profileId),
    [records, profileId]
  );

  const filtered = useMemo(
    () =>
      myRecords
        .filter((r) => (filterStatus === 'SEMUA' ? true : r.status === filterStatus))
        .filter((r) =>
          search.trim()
            ? `${r.kodeBilling} ${r.uraian} ${r.jenisSetoranKey}`
                .toLowerCase()
                .includes(search.trim().toLowerCase())
            : true
        )
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [myRecords, filterStatus, search]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const jumlah = Number(jumlahSetor) || 0;
    if (jumlah <= 0) {
      setFormError('Jumlah setor harus lebih dari Rp 0.');
      return;
    }
    if (!uraian.trim()) {
      setFormError('Uraian setoran wajib diisi.');
      return;
    }
    setFormError(null);

    onAdd({
      id: `billing-${Date.now()}`,
      profileId,
      createdAt: new Date().toISOString(),
      kodeBilling: generateKodeBilling({
        kodeMap: jenis.kodeMap,
        kodeKap: jenis.kodeKap,
        sequenceSeed: nextSeq,
      }),
      jenisSetoranKey: jenis.key,
      kodeMap: jenis.kodeMap,
      kodeKap: jenis.kodeKap,
      masaPajak,
      tahunPajak: tahunNum,
      jumlahSetor: jumlah,
      uraian: uraian.trim(),
      status: 'DRAFT',
      jatuhTempo,
    });
    setUraian('');
  };

  const handleCopy = async (kode: string, id: string) => {
    try {
      await navigator.clipboard.writeText(kode);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setFormError('Gagal menyalin kode billing ke clipboard.');
    }
  };

  const handleExportCsv = () => {
    const rows = filtered.map((r) => ({
      'Kode Billing': r.kodeBilling,
      'Jenis Setoran': getJenisSetoran(r.jenisSetoranKey).label,
      'Kode MAP': r.kodeMap,
      'Kode KAP': r.kodeKap,
      'Masa Pajak': r.masaPajak,
      'Tahun Pajak': r.tahunPajak,
      'Jumlah Setor': r.jumlahSetor,
      Uraian: r.uraian,
      Status: STATUS_LABEL[r.status],
      'Jatuh Tempo': r.jatuhTempo,
    }));
    downloadBlob(
      generateBillingCsv(rows),
      'Kode_Billing_PajakDeskID.csv',
      'text/csv;charset=utf-8'
    );
  };

  const handleDuplicate = (b: BillingRecord) => {
    onAdd({
      ...b,
      id: `billing-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'DRAFT',
      ntpn: undefined,
    });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState<string | null>(null);

  const downloadTemplate = () => {
    const header = 'jenisSetoranKey,masaPajak,tahunPajak,jumlahSetor,uraian\n';
    const sample = 'PPN_DALAM_NEGERI,November,2026,12000000,PPN masa November\n';
    downloadBlob(header + sample, 'Template_Impor_Billing.csv', 'text/csv;charset=utf-8');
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
      const idx = (name: string) => headers.indexOf(name);
      const get = (row: string[], name: string) =>
        idx(name) >= 0 ? (row[idx(name)] ?? '').trim() : '';

      let ok = 0;
      let fail = 0;
      for (const row of rows.slice(1)) {
        const jenisKey = get(row, 'jenisSetoranKey');
        const jumlah = Number(get(row, 'jumlahSetor')) || 0;
        const jenis = getJenisSetoran(jenisKey);
        const tahunNum = Number(get(row, 'tahunPajak')) || new Date().getFullYear();
        if (jumlah <= 0) {
          fail += 1;
          continue;
        }
        const masa = get(row, 'masaPajak') || 'Januari';
        const same = records.filter(
          (b) => b.kodeMap === jenis.kodeMap && b.kodeKap === jenis.kodeKap && b.tahunPajak === tahunNum
        );
        const seq = (same.length % 999_999) + 1;
        onAdd({
          id: `billing-${Date.now()}-${ok}`,
          profileId,
          createdAt: new Date().toISOString(),
          kodeBilling: generateKodeBilling({ kodeMap: jenis.kodeMap, kodeKap: jenis.kodeKap, sequenceSeed: seq }),
          jenisSetoranKey: jenis.key,
          kodeMap: jenis.kodeMap,
          kodeKap: jenis.kodeKap,
          masaPajak: masa,
          tahunPajak: tahunNum,
          jumlahSetor: jumlah,
          uraian: get(row, 'uraian') || `${jenis.label} ${masa}`,
          status: 'DRAFT',
          jatuhTempo: hitungJatuhTempoBayar({ bulanan: jenis.bulanan, masaPajak: masa, tahunPajak: tahunNum }),
        });
        ok += 1;
      }
      setImportResult(`Impor selesai: ${ok} berhasil, ${fail} dilewati.`);
    } catch {
      setFormError('Gagal membaca file CSV.');
    }
  };

  const totalSetoran = myRecords.reduce((s, r) => s + r.jumlahSetor, 0);
  const belumBayar = myRecords.filter((r) => r.status !== 'TERBAYAR');
  const totalBelumBayar = belumBayar.reduce((s, r) => s + r.jumlahSetor, 0);
  const dueSoon = myRecords.filter((r) => {
    if (r.status === 'TERBAYAR') return false;
    const diff =
      (new Date(`${r.jatuhTempo}T00:00:00`).getTime() -
        new Date(new Date().toDateString()).getTime()) /
      86_400_000;
    return diff >= 0 && diff <= 30;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Nilai Setoran"
          value={formatRupiah(totalSetoran)}
          sub={`${myRecords.length} kode billing`}
        />
        <StatCard
          label="Belum Terbayar"
          value={formatRupiah(totalBelumBayar)}
          sub={`${belumBayar.length} kode billing`}
          accent="text-awas"
        />
        <StatCard
          label="Jatuh Tempo ≤ 30 Hari"
          value={String(dueSoon.length)}
          sub="Perlu segera disetorkan"
          accent="text-bahaya"
        />
        <StatCard
          label="Sudah Terbayar"
          value={String(myRecords.filter((r) => r.status === 'TERBAYAR').length)}
          sub="Status terverifikasi"
          accent="text-aman"
        />
      </div>

      <Card
        title="Buat Cepat dari Data Tersimpan"
        subtitle="Isi otomatis ke formulir di bawah."
        bodyClassName="mt-3 flex flex-wrap items-center gap-3"
      >
        <button
          type="button"
          disabled={Math.round(ppnKurangBayar) <= 0}
          onClick={() => applyPrefill('ppn')}
          className={`${btnSecondary} disabled:opacity-40`}
        >
          <FileSpreadsheet className="h-4 w-4 text-kuningan-tua" />
          PPN Kurang Bayar ({formatRupiah(Math.max(0, ppnKurangBayar))})
        </button>
        <button
          type="button"
          disabled={totalPph21 <= 0}
          onClick={() => applyPrefill('pph21')}
          className={`${btnSecondary} disabled:opacity-40`}
        >
          <Receipt className="h-4 w-4 text-kuningan-tua" />
          PPh 21 ({formatRupiah(totalPph21)})
        </button>
        <button
          type="button"
          disabled={totalPotput <= 0}
          onClick={() => applyPrefill('potput')}
          className={`${btnSecondary} disabled:opacity-40`}
        >
          <Receipt className="h-4 w-4 text-kuningan-tua" />
          Potput ({formatRupiah(totalPotput)})
        </button>
      </Card>

      <PageGrid>
        <form onSubmit={handleSubmit} className="xl:col-span-5">
          <Card
            title="Terbitkan Kode Billing"
            subtitle="Pilih jenis setoran; Kode MAP/KAP dan jatuh tempo terisi otomatis."
            icon={<Receipt className="h-5 w-5 text-tinta-biru" />}
          >
            <div className="space-y-3.5">
              {formError && <ErrorBanner message={formError} />}

              <Field label="Jenis Setoran">
                <select
                  value={jenisKey}
                  onChange={(e) => setJenisKey(e.target.value)}
                  className={inputClass}
                >
                  {JENIS_SETORAN_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Kode MAP">
                  <input readOnly value={jenis.kodeMap} className={`${inputClass} font-mono`} />
                </Field>
                <Field label="Kode KAP">
                  <input readOnly value={jenis.kodeKap} className={`${inputClass} font-mono`} />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Masa Pajak">
                  <select
                    value={masaPajak}
                    onChange={(e) => setMasaPajak(e.target.value)}
                    className={inputClass}
                  >
                    {MASA_PAJAK_BILLING.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Tahun Pajak">
                  <input
                    type="number"
                    min={2020}
                    value={tahunPajak}
                    onChange={(e) => setTahunPajak(e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field label="Jumlah Setor (Rp)">
                <input
                  type="number"
                  min={0}
                  value={jumlahSetor}
                  onChange={(e) => setJumlahSetor(e.target.value)}
                  className={inputClass}
                />
              </Field>

              <Field label="Uraian Setoran">
                <input
                  type="text"
                  value={uraian}
                  onChange={(e) => setUraian(e.target.value)}
                  placeholder={`${jenis.label} masa ${masaPajak} ${tahunNum}`}
                  className={inputClass}
                />
              </Field>

              <div className="rounded-xl border border-tinta-biru/25 bg-tinta-biru/10 p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-tinta-lemah">Kode Billing (15 digit):</span>
                  <span className="font-mono font-bold text-tinta-biru">{kodeBillingPreview}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-tinta-lemah">Jatuh Tempo Pembayaran:</span>
                  <strong className="text-tinta">{formatDateId(jatuhTempo)}</strong>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-tinta-lemah">Jumlah Setor:</span>
                  <strong className="text-tinta">
                    {formatRupiah(Number(jumlahSetor) || 0)}
                  </strong>
                </div>
              </div>

              <button type="submit" className={`${btnPrimary} w-full`}>
                <Plus className="h-4 w-4" />
                Terbitkan Kode Billing
              </button>
            </div>
          </Card>
        </form>

        <div className="space-y-6 xl:col-span-7">
          <Card
            title="Daftar Kode Billing"
            subtitle={`${filtered.length} dari ${myRecords.length} kode billing`}
            actions={
              <>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kode / uraian…"
                  className="w-44 rounded-lg border border-garis-kuat px-2.5 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as 'SEMUA' | BillingStatus)}
                  className="rounded-lg border border-garis-kuat bg-field px-2.5 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                >
                  <option value="SEMUA">Semua status</option>
                  <option value="DRAFT">Draft</option>
                  <option value="TERKIRIM">Terkirim</option>
                  <option value="TERBAYAR">Terbayar</option>
                </select>
                <button type="button" onClick={handleExportCsv} className={btnSecondary}>
                  <FileSpreadsheet className="h-4 w-4 text-aman" />
                  CSV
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
                {onClearAll && myRecords.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Hapus SEMUA kode billing untuk WP ini?')) onClearAll();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[10px] border border-bahaya/30 bg-bahaya-lembut px-3 py-1.5 text-xs font-semibold text-bahaya transition hover:bg-bahaya/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Semua
                  </button>
                )}
              </>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={tableHeadClass}>
                    <th className={thClass}>Kode Billing</th>
                    <th className={thClass}>Jenis / MAP-KAP</th>
                    <th className={thClass}>Masa</th>
                    <th className={thRightClass}>Jumlah</th>
                    <th className={thClass}>Jatuh Tempo</th>
                    <th className={thClass}>NTPN</th>
                    <th className={thClass}>Status</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {filtered.length === 0 ? (
                    <EmptyRow colSpan={8} message="Belum ada kode billing tercatat." />
                  ) : (
                    filtered.map((r) => (
                      <tr key={r.id} className="hover:bg-meja">
                        <td className="py-3 pr-3">
                          <div className="font-mono font-semibold text-tinta">
                            {r.kodeBilling}
                          </div>
                          <div className="text-[11px] text-tinta-lemah">
                            {formatDateId(r.createdAt)}
                          </div>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-medium text-tinta">
                            {getJenisSetoran(r.jenisSetoranKey).pasal}
                          </div>
                          <div className="font-mono text-[11px] text-tinta-lemah">
                            {r.kodeMap}-{r.kodeKap}
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-tinta">
                          {r.masaPajak}
                          <div className="text-[11px] text-tinta-lemah">{r.tahunPajak}</div>
                        </td>
                        <td className="py-3 pr-3 text-right font-bold text-tinta">
                          {formatRupiah(r.jumlahSetor)}
                        </td>
                        <td className="py-3 pr-3 text-tinta">{formatDateId(r.jatuhTempo)}</td>
                        <td className="py-3 pr-3">
                          <input
                            value={r.ntpn ?? ''}
                            onChange={(e) => onUpdateNtpn(r.id, e.target.value)}
                            placeholder="NTPN"
                            className="w-32 rounded-lg border border-garis-kuat bg-field px-2 py-1 text-[11px] font-mono text-tinta placeholder:text-tinta-lemah focus:border-kuningan focus:outline-none"
                          />
                        </td>
                        <td className="py-3 pr-3">
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(r.id, nextStatus(r.status))}
                            title="Klik untuk ubah status"
                          >
                            <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                          </button>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleDuplicate(r)}
                            className={`${btnGhost} mr-1`}
                            title="Duplikat"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(r.kodeBilling, r.id)}
                            className={`${btnGhost} mr-1`}
                            title="Salin kode billing"
                          >
                            {copiedId === r.id ? (
                              <Check className="h-3.5 w-3.5 text-aman" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(r.id)}
                            className="inline-flex rounded-lg p-1 text-bahaya hover:bg-bahaya-lembut"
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

            <div className="mt-4">
              <InfoBanner tone="cyan" title="Cara kerja Kode Billing">
                Kode Billing resmi 15 digit diterbitkan oleh sistem DJP. Pada aplikasi ini kode
                dibentuk dari <strong>Kode MAP (6)</strong> + <strong>Kode KAP (3)</strong> + nomor
                urut (6) sebagai referensi lokal. Penyetoran dilakukan melalui Coretax/DJP Online,
                m-banking, atau bank persepsI dengan MPN G3/G4/G5. Verifikasi kode MAP/KAP dengan
                ketentuan DJP terbaru sebelum menyetor.
              </InfoBanner>
            </div>
          </Card>
        </div>
      </PageGrid>
    </div>
  );
};
