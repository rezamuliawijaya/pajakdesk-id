import React, { useMemo, useRef, useState } from 'react';
import { Plus, Printer, FileSpreadsheet, Trash2, CheckCircle2, Copy, Upload } from 'lucide-react';
import type { Pph21Record, PtkpStatus, SkemaPph21 } from '../types/tax';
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
  SubTabs,
  btnGhost,
  btnPrimary,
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
  formatDateId,
  formatPercent,
  formatRupiah,
  parseNumberInput,
  validateNpwp16,
} from '../utils/formatters';
import { parseCsv } from '../utils/csv';
import {
  calculateAnnualPph21,
  calculateBukanPegawai,
  calculateHarian,
  calculatePesangon,
  calculateTerPph21,
  getTerCategory,
  MASA_PAJAK_JAN_NOV,
  PTKP_OPTIONS,
} from '../utils/tax/pph21';

interface Pph21ModuleProps {
  records: Pph21Record[];
  profileId: string;
  tahun: number;
  masaPajak: string;
  onAdd: (record: Pph21Record) => void;
  onDelete: (id: string) => void;
  onClearAll?: () => void;
}

const SKEMA_LABEL: Record<SkemaPph21, string> = {
  TER_BULANAN: 'TER Bulanan',
  PS17_DESEMBER: 'Pasal 17 Desember',
  PESANGON: 'Pesangon',
  BUKAN_PEGAWAI: 'Bukan Pegawai',
  HARIAN: 'Harian',
};

const SKEMA_TONE: Record<SkemaPph21, 'emerald' | 'blue' | 'amber' | 'violet' | 'cyan'> = {
  TER_BULANAN: 'emerald',
  PS17_DESEMBER: 'blue',
  PESANGON: 'amber',
  BUKAN_PEGAWAI: 'violet',
  HARIAN: 'cyan',
};

const SUB_TABS = [
  { id: 'ter', label: 'TER Bulanan', sub: 'Pegawai tetap Jan–Nov' },
  { id: 'desember', label: 'Pasal 17 Desember', sub: 'Setahun & selisih Des' },
  { id: 'pesangon', label: 'Pesangon', sub: 'PPh final PP 68/2009' },
  { id: 'bukanpegawai', label: 'Bukan Pegawai', sub: 'DPP 50% tenaga ahli' },
  { id: 'harian', label: 'Harian', sub: 'Pegawai tidak tetap' },
];

const numOrZero = (value: string): number => {
  const parsed = parseNumberInput(value);
  return parsed > 0 ? parsed : 0;
};

export const Pph21Module: React.FC<Pph21ModuleProps> = ({
  records,
  profileId,
  tahun,
  masaPajak,
  onAdd,
  onDelete,
  onClearAll,
}) => {
  const [subTab, setSubTab] = useState<string>('ter');
  const [formError, setFormError] = useState<string | null>(null);
  const [slipRecord, setSlipRecord] = useState<Pph21Record | null>(null);
  const [printAllOpen, setPrintAllOpen] = useState(false);

  const myRecords = useMemo(
    () => records.filter((r) => r.profileId === profileId),
    [records, profileId]
  );

  /* ------------------------------- Skema 1 TER ------------------------------ */
  const [namaTer, setNamaTer] = useState('');
  const [nikTer, setNikTer] = useState('');
  const [masaTer, setMasaTer] = useState<string>(
    (MASA_PAJAK_JAN_NOV as readonly string[]).includes(masaPajak) ? masaPajak : 'Januari'
  );
  const [ptkpTer, setPtkpTer] = useState<PtkpStatus>('TK/0');
  const [gajiTer, setGajiTer] = useState('10000000');
  const [tunjanganTer, setTunjanganTer] = useState('2000000');
  const [bonusTer, setBonusTer] = useState('0');

  const brutoTer = numOrZero(gajiTer) + numOrZero(tunjanganTer) + numOrZero(bonusTer);
  const terResult = useMemo(
    () => calculateTerPph21(ptkpTer, brutoTer),
    [ptkpTer, brutoTer]
  );

  /* --------------------------- Skema 2 Pasal 17 Des -------------------------- */
  const [namaDes, setNamaDes] = useState('');
  const [nikDes, setNikDes] = useState('');
  const [brutoSetahun, setBrutoSetahun] = useState('180000000');
  const [iuranPensiun, setIuranPensiun] = useState('3600000');
  const [ptkpDes, setPtkpDes] = useState<PtkpStatus>('K/1');
  const [pphJanNov, setPphJanNov] = useState('7200000');

  const annualResult = useMemo(
    () =>
      calculateAnnualPph21({
        brutoSetahun: numOrZero(brutoSetahun),
        iuranPensiunSetahun: numOrZero(iuranPensiun),
        ptkp: ptkpDes,
        pph21SudahDipotongJanNov: numOrZero(pphJanNov),
      }),
    [brutoSetahun, iuranPensiun, ptkpDes, pphJanNov]
  );

  /* ------------------------------ Skema 3 Pesangon --------------------------- */
  const [namaPes, setNamaPes] = useState('');
  const [nikPes, setNikPes] = useState('');
  const [brutoPesangon, setBrutoPesangon] = useState('150000000');
  const pesangonResult = useMemo(
    () => calculatePesangon(numOrZero(brutoPesangon)),
    [brutoPesangon]
  );

  /* --------------------------- Skema 4 Bukan Pegawai -------------------------- */
  const [namaBp, setNamaBp] = useState('');
  const [nikBp, setNikBp] = useState('');
  const [berkelanjutan, setBerkelanjutan] = useState(true);
  const [brutoBp, setBrutoBp] = useState('60000000');
  const [pengurangBp, setPengurangBp] = useState('0');
  const bpResult = useMemo(
    () =>
      calculateBukanPegawai({
        bruto: numOrZero(brutoBp),
        berkelanjutan,
        pengurang: numOrZero(pengurangBp),
      }),
    [brutoBp, berkelanjutan, pengurangBp]
  );

  /* ------------------------------- Skema 5 Harian ---------------------------- */
  const [namaHar, setNamaHar] = useState('');
  const [nikHar, setNikHar] = useState('');
  const [upahHarian, setUpahHarian] = useState('500000');
  const [jumlahHari, setJumlahHari] = useState('1');
  const [kumulatifHar, setKumulatifHar] = useState('0');
  const [ptkpHarian, setPtkpHarian] = useState<PtkpStatus>('TK/0');
  const [borongan, setBorongan] = useState(false);
  const harianResult = useMemo(
    () =>
      calculateHarian({
        upah: numOrZero(upahHarian),
        jumlahHari: Math.max(1, numOrZero(jumlahHari) || 1),
        upahKumulatifSebelumnya: numOrZero(kumulatifHar),
        ptkp: ptkpHarian,
        borongan,
      }),
    [upahHarian, jumlahHari, kumulatifHar, ptkpHarian, borongan]
  );

  /* --------------------------------- Penyimpanan ---------------------------- */

  const buildRecord = (partial: {
    skema: SkemaPph21;
    nama: string;
    nik: string;
    masa: string;
    ptkp: PtkpStatus;
    gaji: number;
    tunjangan: number;
    bonus: number;
    bruto: number;
    dasar: number;
    tarif: number;
    pph: number;
    keterangan?: string;
  }): Pph21Record => ({
    id: `pph21-${Date.now()}`,
    profileId,
    createdAt: new Date().toISOString(),
    skema: partial.skema,
    namaPenerima: partial.nama.trim(),
    nikNpwp: partial.nik.trim(),
    masaPajak: partial.masa,
    tahun,
    ptkp: partial.ptkp,
    kategoriTer: getTerCategory(partial.ptkp),
    gajiPokok: partial.gaji,
    tunjangan: partial.tunjangan,
    bonusThr: partial.bonus,
    penghasilanBruto: partial.bruto,
    dasarPengenaan: partial.dasar,
    tarif: partial.tarif,
    pph21Terutang: partial.pph,
    keterangan: partial.keterangan,
  });

  const guard = (nama: string, nik: string, bruto: number): string | null => {
    if (!nama.trim()) return 'Nama penerima penghasilan wajib diisi.';
    if (!validateNpwp16(nik)) return 'NIK / NPWP harus tepat 16 digit angka.';
    if (bruto <= 0) return 'Penghasilan bruto harus lebih dari Rp 0.';
    return null;
  };

  const submitTer = (e: React.FormEvent) => {
    e.preventDefault();
    const err = guard(namaTer, nikTer, brutoTer);
    if (err) return setFormError(err);
    setFormError(null);
    onAdd(
      buildRecord({
        skema: 'TER_BULANAN',
        nama: namaTer,
        nik: nikTer,
        masa: masaTer,
        ptkp: ptkpTer,
        gaji: numOrZero(gajiTer),
        tunjangan: numOrZero(tunjanganTer),
        bonus: numOrZero(bonusTer),
        bruto: brutoTer,
        dasar: brutoTer,
        tarif: terResult.rate,
        pph: terResult.pph21,
      })
    );
    setNamaTer('');
    setNikTer('');
  };

  const submitDesember = () => {
    const err = guard(namaDes, nikDes, annualResult.brutoSetahun);
    if (err) return setFormError(err);
    setFormError(null);
    onAdd(
      buildRecord({
        skema: 'PS17_DESEMBER',
        nama: namaDes,
        nik: nikDes,
        masa: 'Desember',
        ptkp: ptkpDes,
        gaji: annualResult.brutoSetahun,
        tunjangan: 0,
        bonus: 0,
        bruto: annualResult.brutoSetahun,
        dasar: annualResult.pkp,
        tarif:
          annualResult.brutoSetahun > 0
            ? (annualResult.pph21Setahun / annualResult.brutoSetahun) * 100
            : 0,
        pph: annualResult.selisihDesember,
        keterangan: `PPh 21 setahun ${formatRupiah(
          annualResult.pph21Setahun
        )}; sudah dipotong Jan–Nov ${formatRupiah(annualResult.pph21SudahDipotongJanNov)}`,
      })
    );
    setNamaDes('');
    setNikDes('');
  };

  const submitPesangon = () => {
    const err = guard(namaPes, nikPes, pesangonResult.bruto);
    if (err) return setFormError(err);
    setFormError(null);
    onAdd(
      buildRecord({
        skema: 'PESANGON',
        nama: namaPes,
        nik: nikPes,
        masa: masaPajak,
        ptkp: 'K/0',
        gaji: pesangonResult.bruto,
        tunjangan: 0,
        bonus: 0,
        bruto: pesangonResult.bruto,
        dasar: pesangonResult.bruto,
        tarif: pesangonResult.tarifEfektif,
        pph: pesangonResult.pph,
        keterangan: 'Uang pesangon/manfaat pensiun — PPh final PP 68/2009',
      })
    );
    setNamaPes('');
    setNikPes('');
  };

  const submitBukanPegawai = () => {
    const err = guard(namaBp, nikBp, bpResult.bruto);
    if (err) return setFormError(err);
    setFormError(null);
    onAdd(
      buildRecord({
        skema: 'BUKAN_PEGAWAI',
        nama: namaBp,
        nik: nikBp,
        masa: masaPajak,
        ptkp: 'TK/0',
        gaji: bpResult.bruto,
        tunjangan: 0,
        bonus: 0,
        bruto: bpResult.bruto,
        dasar: bpResult.dpp,
        tarif: bpResult.tarifEfektif,
        pph: bpResult.pph,
        keterangan: berkelanjutan
          ? 'Bukan pegawai berkelanjutan — DPP 50% bruto'
          : `Bukan pegawai tidak berkelanjutan — pengurang ${formatRupiah(bpResult.pengurangDpp)}`,
      })
    );
    setNamaBp('');
    setNikBp('');
  };

  const submitHarian = () => {
    const err = guard(namaHar, nikHar, harianResult.upahKumulatif);
    if (err) return setFormError(err);
    setFormError(null);
    const tarif =
      harianResult.upahKumulatif > 0
        ? (harianResult.pph / harianResult.upahKumulatif) * 100
        : 0;
    onAdd(
      buildRecord({
        skema: 'HARIAN',
        nama: namaHar,
        nik: nikHar,
        masa: masaPajak,
        ptkp: ptkpHarian,
        gaji: harianResult.upahKumulatif,
        tunjangan: 0,
        bonus: 0,
        bruto: harianResult.upahKumulatif,
        dasar: harianResult.upahKumulatif,
        tarif,
        pph: harianResult.pph,
        keterangan:
          harianResult.cara === 'bebas'
            ? 'Upah harian di bawah batas — tidak dipotong'
            : harianResult.cara === '5%_selisih_450rb'
              ? 'Skema 5% atas selisih Rp 450.000'
              : 'Skema Pasal 17 atas upah kumulatif dikurangi PTKP harian',
      })
    );
    setNamaHar('');
    setNikHar('');
  };

  /* --------------------------------- Ekspor --------------------------------- */

  const handleExport = () => {
    const rows = myRecords.map((r, idx) => ({
      No: idx + 1,
      'Nama Penerima': r.namaPenerima,
      'NIK / NPWP': r.nikNpwp,
      Skema: SKEMA_LABEL[r.skema],
      'Masa Pajak': r.masaPajak,
      Tahun: r.tahun,
      'Status PTKP': r.ptkp,
      'Kategori TER': r.kategoriTer,
      'Gaji Pokok (Rp)': r.gajiPokok,
      'Tunjangan (Rp)': r.tunjangan,
      'Bonus/THR (Rp)': r.bonusThr,
      'Penghasilan Bruto (Rp)': r.penghasilanBruto,
      'Dasar Pengenaan (Rp)': r.dasarPengenaan,
      'Tarif (%)': Number(r.tarif.toFixed(2)),
      'PPh 21 Terutang (Rp)': r.pph21Terutang,
      Keterangan: r.keterangan ?? '',
    }));
    exportToExcel(rows, 'Rekap PPh 21', `Rekap_PPh21_${tahun}_PajakDeskID.xlsx`);
  };

  const handleDuplicate = (r: Pph21Record) => {
    onAdd({
      ...r,
      id: `pph21-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState<string | null>(null);

  const downloadTemplate = () => {
    const header =
      'namaPenerima,nikNpwp,masaPajak,tahun,ptkp,gajiPokok,tunjangan,bonusThr\n';
    const sample =
      'Contoh Karyawan,3174051208890003,November,2026,TK/0,10000000,2000000,0\n';
    downloadBlob(header + sample, 'Template_Impor_PPh21.csv', 'text/csv;charset=utf-8');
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
        const nama = get(row, 'namaPenerima');
        const nik = get(row, 'nikNpwp');
        const gaji = Number(get(row, 'gajiPokok')) || 0;
        const tunjangan = Number(get(row, 'tunjangan')) || 0;
        const bonus = Number(get(row, 'bonusThr')) || 0;
        const bruto = gaji + tunjangan + bonus;
        if (!nama || !/^\d{16}$/.test(nik) || bruto <= 0) {
          fail += 1;
          continue;
        }
        const ptkp = (get(row, 'ptkp') as PtkpStatus) || 'TK/0';
        const calc = calculateTerPph21(ptkp, bruto);
        onAdd({
          id: `pph21-${Date.now()}-${ok}`,
          profileId,
          createdAt: new Date().toISOString(),
          skema: 'TER_BULANAN',
          namaPenerima: nama,
          nikNpwp: nik,
          masaPajak: get(row, 'masaPajak') || masaPajak,
          tahun: Number(get(row, 'tahun')) || tahun,
          ptkp,
          kategoriTer: calc.category,
          gajiPokok: gaji,
          tunjangan,
          bonusThr: bonus,
          penghasilanBruto: bruto,
          dasarPengenaan: bruto,
          tarif: calc.rate,
          pph21Terutang: calc.pph21,
        });
        ok += 1;
      }
      setImportResult(`Impor selesai: ${ok} berhasil, ${fail} dilewati.`);
    } catch {
      setFormError('Gagal membaca file CSV.');
    }
  };

  const totalPph = myRecords.reduce((s, r) => s + r.pph21Terutang, 0);
  const totalBruto = myRecords.reduce((s, r) => s + r.penghasilanBruto, 0);
  const uniquePenerima = new Set(myRecords.map((r) => r.nikNpwp)).size;

  const sortedRecords = [...myRecords].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total PPh 21 Terutang"
          value={formatRupiah(totalPph)}
          sub={`${myRecords.length} bukti potong tercatat`}
        />
        <StatCard
          label="Total Penghasilan Bruto"
          value={formatRupiah(totalBruto)}
          sub="Akumulasi seluruh skema"
        />
        <StatCard
          label="Penerima Terdaftar"
          value={String(uniquePenerima)}
          sub="Berdasarkan NIK/NPWP unik"
        />
        <StatCard
          label="Tarif Efektif Rata-rata"
          value={totalBruto > 0 ? formatPercent((totalPph / totalBruto) * 100) : '0%'}
          sub={`Tahun pajak ${tahun}`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-tinta-lemah">
          {myRecords.length} bukti potong tercatat untuk {profileId}
        </p>
        {onClearAll && myRecords.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Hapus SEMUA bukti potong PPh 21 untuk WP ini?')) {
                onClearAll();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-bahaya/30 bg-bahaya-lembut px-3 py-1.5 text-xs font-semibold text-bahaya transition hover:bg-bahaya/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus Semua
          </button>
        )}
        {myRecords.length > 0 && (
          <button
            type="button"
            onClick={() => setPrintAllOpen(true)}
            className={btnSecondary}
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Semua Slip
          </button>
        )}
        <button type="button" onClick={downloadTemplate} className={btnSecondary}>
          <FileSpreadsheet className="h-3.5 w-3.5 text-aman" />
          Template CSV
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
      </div>

      <SubTabs items={SUB_TABS} active={subTab} onChange={setSubTab} />

      {formError && <ErrorBanner message={formError} />}

      {subTab === 'ter' && (
        <PageGrid>
          <form onSubmit={submitTer} className="xl:col-span-5">
            <Card
              title="Pemotongan PPh 21 — TER Bulanan"
              subtitle="PP 58/2023 & PMK 168/2023. Kategori TER dihitung otomatis dari PTKP."
            >
              <div className="space-y-3.5">
                <Field label="Nama Penerima Penghasilan">
                  <input
                    type="text"
                    value={namaTer}
                    onChange={(e) => setNamaTer(e.target.value)}
                    placeholder="Contoh: Andi Pratama"
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="NIK / NPWP (16 Digit)"
                  hint={`${nikTer.length}/16 digit`}
                >
                  <input
                    type="text"
                    maxLength={16}
                    value={nikTer}
                    onChange={(e) => setNikTer(digitsOnly(e.target.value))}
                    placeholder="3174051208890003"
                    className={`${inputClass} font-mono`}
                  />
                </Field>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Masa Pajak">
                    <select
                      value={masaTer}
                      onChange={(e) => setMasaTer(e.target.value)}
                      className={inputClass}
                    >
                      {(MASA_PAJAK_JAN_NOV as readonly string[]).map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Status PTKP">
                    <select
                      value={ptkpTer}
                      onChange={(e) => setPtkpTer(e.target.value as PtkpStatus)}
                      className={inputClass}
                    >
                      {PTKP_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Gaji Pokok (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={gajiTer}
                      onChange={(e) => setGajiTer(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Tunjangan (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={tunjanganTer}
                      onChange={(e) => setTunjanganTer(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Bonus / THR (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={bonusTer}
                      onChange={(e) => setBonusTer(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                </div>

                <div className="rounded-xl border border-aman/30 bg-aman-lembut p-3.5 text-xs">
                  <div className="flex justify-between text-tinta-lemah">
                    <span>Penghasilan Bruto:</span>
                    <strong className="text-tinta">{formatRupiah(brutoTer)}</strong>
                  </div>
                  <div className="mt-1 flex justify-between text-tinta-lemah">
                    <span>Kategori & Tarif TER:</span>
                    <strong className="text-aman">
                      Kategori {terResult.category} ({formatPercent(terResult.rate)})
                    </strong>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-aman/30 pt-2">
                    <span className="font-semibold text-tinta">PPh 21 Terutang:</span>
                    <strong className="text-base text-aman">
                      {formatRupiah(terResult.pph21)}
                    </strong>
                  </div>
                </div>

                <button type="submit" className={`${btnPrimary} w-full`}>
                  <Plus className="h-4 w-4" />
                  Simpan Pemotongan
                </button>
              </div>
            </Card>
          </form>

          <div className="xl:col-span-7">
            <Card
              title="Riwayat Pemotongan PPh 21"
              subtitle={`${myRecords.length} data tersimpan untuk wajib pajak aktif`}
              actions={
                <button type="button" onClick={handleExport} className={btnSecondary}>
                  <FileSpreadsheet className="h-4 w-4 text-aman" />
                  Ekspor Excel
                </button>
              }
            >
              <HistoryTable
                records={sortedRecords}
                onPrint={setSlipRecord}
                onDelete={onDelete}
                onDuplicate={handleDuplicate}
              />
            </Card>
          </div>
        </PageGrid>
      )}

      {subTab === 'desember' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card
              title="Parameter Penghitungan Tahunan"
              subtitle="Menentukan kurang/lebih bayar masa pajak Desember."
            >
              <div className="space-y-3.5">
                <Field label="Nama Penerima Penghasilan">
                  <input
                    type="text"
                    value={namaDes}
                    onChange={(e) => setNamaDes(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className={inputClass}
                  />
                </Field>
                <Field label="NIK / NPWP (16 Digit)" hint={`${nikDes.length}/16 digit`}>
                  <input
                    type="text"
                    maxLength={16}
                    value={nikDes}
                    onChange={(e) => setNikDes(digitsOnly(e.target.value))}
                    className={`${inputClass} font-mono`}
                  />
                </Field>
                <Field label="Penghasilan Bruto Setahun (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={brutoSetahun}
                    onChange={(e) => setBrutoSetahun(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Iuran Pensiun / JHT Dibayar Sendiri Setahun (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={iuranPensiun}
                    onChange={(e) => setIuranPensiun(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Status PTKP">
                  <select
                    value={ptkpDes}
                    onChange={(e) => setPtkpDes(e.target.value as PtkpStatus)}
                    className={inputClass}
                  >
                    {PTKP_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({formatRupiah(opt.annualAmount)})
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Total PPh 21 Sudah Dipotong Jan–Nov (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={pphJanNov}
                    onChange={(e) => setPphJanNov(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <button type="button" onClick={submitDesember} className={`${btnPrimary} w-full`}>
                  <Plus className="h-4 w-4" />
                  Simpan Simulasi Desember
                </button>
              </div>
            </Card>
          </div>

          <div className="space-y-5 xl:col-span-7">
            <Card title="Kertas Kerja PPh 21 Pasal 17 UU HPP">
              <KeyValue
                rows={[
                  {
                    label: 'Penghasilan Bruto Setahun',
                    value: formatRupiah(annualResult.brutoSetahun),
                  },
                  {
                    label: 'Biaya Jabatan (5%, maks Rp 6.000.000)',
                    value: `- ${formatRupiah(annualResult.biayaJabatan)}`,
                    tone: 'rose',
                  },
                  {
                    label: 'Iuran Pensiun / JHT Setahun',
                    value: `- ${formatRupiah(annualResult.iuranPensiunSetahun)}`,
                    tone: 'rose',
                  },
                  {
                    label: 'Penghasilan Neto Setahun',
                    value: formatRupiah(annualResult.penghasilanNetoSetahun),
                  },
                  {
                    label: `PTKP (${ptkpDes})`,
                    value: `- ${formatRupiah(annualResult.ptkpAmount)}`,
                    tone: 'rose',
                  },
                  {
                    label: 'Penghasilan Kena Pajak (dibulatkan ribuan ke bawah)',
                    value: formatRupiah(annualResult.pkp),
                    strong: true,
                  },
                ]}
              />

              {annualResult.breakdown.length > 0 && (
                <div className="mt-4 rounded-xl border border-garis p-3">
                  <p className="mb-2 text-xs font-semibold text-tinta uppercase">
                    Rincian Tarif Progresif Pasal 17
                  </p>
                  <div className="space-y-1.5 text-xs">
                    {annualResult.breakdown.map((b) => (
                      <div
                        key={b.lapisan}
                        className="flex items-center justify-between text-tinta-lemah"
                      >
                        <span>
                          {b.lapisan} • {formatPercent(b.tarif)} × {formatRupiah(b.dasarPengenaan)}
                        </span>
                        <span className="font-semibold text-tinta">
                          {formatRupiah(b.pajak)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-2 rounded-xl bg-tinta-biru p-4 text-kertas">
                <div className="flex justify-between text-xs text-kertas/60">
                  <span>PPh 21 Terutang Setahun</span>
                  <span className="font-semibold text-kertas">
                    {formatRupiah(annualResult.pph21Setahun)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-kertas/60">
                  <span>PPh 21 Sudah Dipotong (Jan–Nov)</span>
                  <span className="font-semibold text-kertas">
                    - {formatRupiah(annualResult.pph21SudahDipotongJanNov)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-tinta pt-2.5">
                  <span className="text-sm font-bold">
                    {annualResult.selisihDesember >= 0
                      ? 'Kurang Bayar — dipotong Desember'
                      : 'Lebih Bayar — dikembalikan ke karyawan'}
                  </span>
                  <span
                    className={`text-lg font-bold ${
                      annualResult.selisihDesember >= 0 ? 'text-kuningan-muda' : 'text-awas'
                    }`}
                  >
                    {formatRupiah(Math.abs(annualResult.selisihDesember))}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </PageGrid>
      )}

      {subTab === 'pesangon' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card
              title="Uang Pesangon / Manfaat Pensiun"
              subtitle="PPh final berlapis sesuai PP 68/2009."
            >
              <div className="space-y-3.5">
                <Field label="Nama Penerima">
                  <input
                    type="text"
                    value={namaPes}
                    onChange={(e) => setNamaPes(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="NIK / NPWP (16 Digit)" hint={`${nikPes.length}/16 digit`}>
                  <input
                    type="text"
                    maxLength={16}
                    value={nikPes}
                    onChange={(e) => setNikPes(digitsOnly(e.target.value))}
                    className={`${inputClass} font-mono`}
                  />
                </Field>
                <Field label="Jumlah Bruto Pesangon (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={brutoPesangon}
                    onChange={(e) => setBrutoPesangon(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <div className="rounded-xl border border-awas/30 bg-awas-lembut p-3.5 text-xs">
                  <div className="flex justify-between text-tinta-lemah">
                    <span>PPh Final Dipotong:</span>
                    <strong className="text-awas">
                      {formatRupiah(pesangonResult.pph)}
                    </strong>
                  </div>
                  <div className="mt-1 flex justify-between text-tinta-lemah">
                    <span>Tarif Efektif:</span>
                    <strong className="text-tinta">
                      {formatPercent(pesangonResult.tarifEfektif)}
                    </strong>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-awas/30 pt-2">
                    <span className="font-semibold text-tinta">Diterima Bersih:</span>
                    <strong className="text-base text-awas">
                      {formatRupiah(pesangonResult.bruto - pesangonResult.pph)}
                    </strong>
                  </div>
                </div>
                <button type="button" onClick={submitPesangon} className={`${btnPrimary} w-full`}>
                  <Plus className="h-4 w-4" />
                  Simpan Pemotongan
                </button>
              </div>
            </Card>
          </div>
          <div className="xl:col-span-7">
            <Card title="Rincian Lapisan Tarif Pesangon">
              {pesangonResult.breakdown.length === 0 ? (
                <InfoBanner tone="slate">Masukkan jumlah bruto pesangon.</InfoBanner>
              ) : (
                <KeyValue
                  rows={pesangonResult.breakdown.map((b) => ({
                    label: `${b.lapisan} × ${formatRupiah(b.dasarPengenaan)}`,
                    value: formatRupiah(b.pajak),
                  }))}
                />
              )}
            </Card>
          </div>
        </PageGrid>
      )}

      {subTab === 'bukanpegawai' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card
              title="Bukan Pegawai / Tenaga Ahli"
              subtitle="DPP 50% dari penghasilan bruto untuk bukan pegawai berkelanjutan."
            >
              <div className="space-y-3.5">
                <Field label="Nama Penerima">
                  <input
                    type="text"
                    value={namaBp}
                    onChange={(e) => setNamaBp(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="NIK / NPWP (16 Digit)" hint={`${nikBp.length}/16 digit`}>
                  <input
                    type="text"
                    maxLength={16}
                    value={nikBp}
                    onChange={(e) => setNikBp(digitsOnly(e.target.value))}
                    className={`${inputClass} font-mono`}
                  />
                </Field>
                <Field label="Jenis Hubungan">
                  <select
                    value={berkelanjutan ? 'ya' : 'tidak'}
                    onChange={(e) => setBerkelanjutan(e.target.value === 'ya')}
                    className={inputClass}
                  >
                    <option value="ya">Berkelanjutan — DPP 50% bruto</option>
                    <option value="tidak">Tidak berkelanjutan — dikurangi pengurang</option>
                  </select>
                </Field>
                <Field label="Penghasilan Bruto (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={brutoBp}
                    onChange={(e) => setBrutoBp(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                {!berkelanjutan && (
                  <Field label="Pengurang yang Diperbolehkan (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={pengurangBp}
                      onChange={(e) => setPengurangBp(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                )}
                <div className="rounded-xl border border-tinta-biru/25 bg-tinta-biru/10 p-3.5 text-xs">
                  <div className="flex justify-between text-tinta-lemah">
                    <span>Dasar Pengenaan Pajak:</span>
                    <strong className="text-tinta">{formatRupiah(bpResult.dpp)}</strong>
                  </div>
                  <div className="mt-1 flex justify-between text-tinta-lemah">
                    <span>PKP (dibulatkan):</span>
                    <strong className="text-tinta">{formatRupiah(bpResult.pkp)}</strong>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-tinta-biru/25 pt-2">
                    <span className="font-semibold text-tinta">PPh 21 Terutang:</span>
                    <strong className="text-base text-tinta-biru">
                      {formatRupiah(bpResult.pph)}
                    </strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={submitBukanPegawai}
                  className={`${btnPrimary} w-full`}
                >
                  <Plus className="h-4 w-4" />
                  Simpan Pemotongan
                </button>
              </div>
            </Card>
          </div>
          <div className="xl:col-span-7">
            <Card title="Rincian Tarif Pasal 17">
              {bpResult.breakdown.length === 0 ? (
                <InfoBanner tone="slate">PKP nihil — tidak ada PPh terutang.</InfoBanner>
              ) : (
                <KeyValue
                  rows={bpResult.breakdown.map((b) => ({
                    label: `${b.lapisan} × ${formatRupiah(b.dasarPengenaan)}`,
                    value: formatRupiah(b.pajak),
                  }))}
                />
              )}
            </Card>
          </div>
        </PageGrid>
      )}

      {subTab === 'harian' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card
              title="Pegawai Tidak Tetap / Harian"
              subtitle="PP 58/2023 — batas bebas Rp 450.000/hari dan Rp 4.500.000 kumulatif sebulan."
            >
              <div className="space-y-3.5">
                <Field label="Nama Penerima">
                  <input
                    type="text"
                    value={namaHar}
                    onChange={(e) => setNamaHar(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="NIK / NPWP (16 Digit)" hint={`${nikHar.length}/16 digit`}>
                  <input
                    type="text"
                    maxLength={16}
                    value={nikHar}
                    onChange={(e) => setNikHar(digitsOnly(e.target.value))}
                    className={`${inputClass} font-mono`}
                  />
                </Field>
                <Field label="Jenis Upah">
                  <select
                    value={borongan ? 'borongan' : 'harian'}
                    onChange={(e) => setBorongan(e.target.value === 'borongan')}
                    className={inputClass}
                  >
                    <option value="harian">Upah harian</option>
                    <option value="borongan">Upah satuan / borongan</option>
                  </select>
                </Field>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Upah per Hari / Satuan (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={upahHarian}
                      onChange={(e) => setUpahHarian(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Jumlah Hari / Satuan">
                    <input
                      type="number"
                      min={1}
                      value={jumlahHari}
                      onChange={(e) => setJumlahHari(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                </div>
                <Field label="Upah Kumulatif Sebelumnya (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={kumulatifHar}
                    onChange={(e) => setKumulatifHar(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Status PTKP">
                  <select
                    value={ptkpHarian}
                    onChange={(e) => setPtkpHarian(e.target.value as PtkpStatus)}
                    className={inputClass}
                  >
                    {PTKP_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.value}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="rounded-xl border border-tinta-biru/25 bg-tinta-biru/10 p-3.5 text-xs">
                  <div className="flex justify-between text-tinta-lemah">
                    <span>Upah Kumulatif:</span>
                    <strong className="text-tinta">
                      {formatRupiah(harianResult.upahKumulatif)}
                    </strong>
                  </div>
                  <div className="mt-1 flex justify-between text-tinta-lemah">
                    <span>Metode:</span>
                    <strong className="text-tinta-biru">
                      {harianResult.cara === 'bebas'
                        ? 'Tidak dipotong'
                        : harianResult.cara === '5%_selisih_450rb'
                          ? '5% × selisih Rp 450.000'
                          : 'Pasal 17 atas upah kumulatif'}
                    </strong>
                  </div>
                  {harianResult.ptkpHarian > 0 && (
                    <div className="mt-1 flex justify-between text-tinta-lemah">
                      <span>PTKP Harian:</span>
                      <strong className="text-tinta">
                        {formatRupiah(harianResult.ptkpHarian)}
                      </strong>
                    </div>
                  )}
                  <div className="mt-2 flex justify-between border-t border-tinta-biru/25 pt-2">
                    <span className="font-semibold text-tinta">PPh 21 Terutang:</span>
                    <strong className="text-base text-tinta-biru">
                      {formatRupiah(harianResult.pph)}
                    </strong>
                  </div>
                </div>

                <button type="button" onClick={submitHarian} className={`${btnPrimary} w-full`}>
                  <Plus className="h-4 w-4" />
                  Simpan Pemotongan
                </button>
              </div>
            </Card>
          </div>
          <div className="xl:col-span-7">
            <Card title="Rincian Perhitungan Harian">
              {harianResult.breakdown.length === 0 ? (
                <InfoBanner tone="emerald" icon={<CheckCircle2 className="h-4 w-4" />}>
                  Upah berada di bawah batas bebas pajak harian maupun kumulatif sebulan, sehingga
                  tidak ada PPh 21 yang dipotong.
                </InfoBanner>
              ) : (
                <KeyValue
                  rows={harianResult.breakdown.map((b) => ({
                    label: `${b.lapisan} × ${formatRupiah(b.dasarPengenaan)}`,
                    value: formatRupiah(b.pajak),
                  }))}
                />
              )}
            </Card>
          </div>
        </PageGrid>
      )}

      {subTab !== 'ter' && (
        <Card
          title="Riwayat Pemotongan PPh 21"
          subtitle={`${myRecords.length} data tersimpan untuk wajib pajak aktif`}
          actions={
            <button type="button" onClick={handleExport} className={btnSecondary}>
              <FileSpreadsheet className="h-4 w-4 text-aman" />
              Ekspor Excel
            </button>
          }
        >
          <HistoryTable
            records={sortedRecords}
            onPrint={setSlipRecord}
            onDelete={onDelete}
            onDuplicate={handleDuplicate}
          />
        </Card>
      )}

      <Modal
        open={slipRecord !== null}
        title="Bukti Pemotongan PPh Pasal 21"
        subtitle="Pratinjau cetak — dokumen simulasi PajakDesk ID"
        onClose={() => setSlipRecord(null)}
        maxWidth="max-w-2xl"
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className={btnGhost}
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / Simpan PDF
          </button>
        }
      >
        {slipRecord && (
          <div className="space-y-4 text-sm">
            <div className="border-b-2 border-tinta-biru pb-3 text-center">
              <h4 className="text-base font-bold uppercase">
                Bukti Pemotongan PPh Pasal 21
              </h4>
              <p className="text-xs text-tinta-lemah">
                Skema {SKEMA_LABEL[slipRecord.skema]} • Masa Pajak {slipRecord.masaPajak}{' '}
                {slipRecord.tahun}
              </p>
              <p className="mt-1 font-mono text-[11px] text-tinta">
                Nomor: BUKPOT-{slipRecord.tahun}-
                {String(sortedRecords.findIndex((r) => r.id === slipRecord.id) + 1).padStart(4, '0')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-meja p-3 text-xs">
              <div>
                <span className="text-tinta-lemah">Nama Penerima:</span>
                <p className="font-bold text-tinta">{slipRecord.namaPenerima}</p>
              </div>
              <div>
                <span className="text-tinta-lemah">NIK / NPWP (16 Digit):</span>
                <p className="font-mono font-bold text-tinta">{slipRecord.nikNpwp}</p>
              </div>
              <div>
                <span className="text-tinta-lemah">Status PTKP:</span>
                <p className="font-bold text-tinta">
                  {slipRecord.ptkp} (Kategori TER {slipRecord.kategoriTer})
                </p>
              </div>
              <div>
                <span className="text-tinta-lemah">Masa Pajak:</span>
                <p className="font-bold text-tinta">
                  {slipRecord.masaPajak} {slipRecord.tahun}
                </p>
              </div>
            </div>

            <KeyValue
              rows={[
                { label: 'Gaji Pokok', value: formatRupiah(slipRecord.gajiPokok) },
                { label: 'Tunjangan', value: formatRupiah(slipRecord.tunjangan) },
                { label: 'Bonus / THR', value: formatRupiah(slipRecord.bonusThr) },
                {
                  label: 'Total Penghasilan Bruto',
                  value: formatRupiah(slipRecord.penghasilanBruto),
                  strong: true,
                },
                {
                  label: 'Dasar Pengenaan Pajak',
                  value: formatRupiah(slipRecord.dasarPengenaan),
                },
                {
                  label: 'Tarif Efektif Rata-rata',
                  value: formatPercent(slipRecord.tarif),
                },
              ]}
            />

            {slipRecord.keterangan && (
              <p className="rounded-xl bg-meja p-3 text-xs text-tinta-lemah">
                {slipRecord.keterangan}
              </p>
            )}

            <div className="flex items-center justify-between rounded-xl bg-aman-lembut p-3.5 text-sm font-bold text-aman">
              <span>PPh Pasal 21 Dipotong</span>
              <span className="text-lg">{formatRupiah(slipRecord.pph21Terutang)}</span>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={printAllOpen}
        title="Cetak Semua Bukti Potong"
        subtitle={`${sortedRecords.length} bukti potong • PPh 21`}
        onClose={() => setPrintAllOpen(false)}
        maxWidth="max-w-2xl"
        actions={
          <button type="button" onClick={() => window.print()} className={btnGhost}>
            <Printer className="h-3.5 w-3.5" />
            Cetak / PDF
          </button>
        }
      >
        <div className="space-y-5">
          {sortedRecords.length === 0 ? (
            <p className="py-6 text-center text-xs text-tinta-lemah">Belum ada bukti potong.</p>
          ) : (
            sortedRecords.map((r, idx) => (
              <div key={r.id} className="break-inside-avoid rounded-xl border border-garis p-4">
                <div className="border-b-2 border-tinta pb-2 text-center">
                  <p className="text-sm font-bold uppercase text-tinta">
                    Bukti Pemotongan PPh 21
                  </p>
                  <p className="text-[11px] text-tinta-lemah">
                    {idx + 1} • {SKEMA_LABEL[r.skema]} • {r.masaPajak} {r.tahun}
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-tinta-lemah">Nama:</span>
                    <p className="font-bold text-tinta">{r.namaPenerima}</p>
                  </div>
                  <div>
                    <span className="text-tinta-lemah">NIK/NPWP:</span>
                    <p className="font-mono font-bold text-tinta">{r.nikNpwp}</p>
                  </div>
                </div>
                <KeyValue
                  className="mt-2 text-xs"
                  rows={[
                    { label: 'Bruto', value: formatRupiah(r.penghasilanBruto) },
                    { label: 'Dasar Pengenaan', value: formatRupiah(r.dasarPengenaan) },
                    { label: 'Tarif', value: formatPercent(r.tarif) },
                    {
                      label: 'PPh 21 Dipotong',
                      value: formatRupiah(r.pph21Terutang),
                      strong: true,
                      tone: 'emerald',
                    },
                  ]}
                />
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
};

const HistoryTable: React.FC<{
  records: Pph21Record[];
  onPrint: (record: Pph21Record) => void;
  onDelete: (id: string) => void;
  onDuplicate: (record: Pph21Record) => void;
}> = ({ records, onPrint, onDelete, onDuplicate }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-xs">
      <thead>
        <tr className={tableHeadClass}>
          <th className={thClass}>Penerima</th>
          <th className={thClass}>Skema</th>
          <th className={thClass}>Masa</th>
          <th className={thClass}>PTKP / TER</th>
          <th className={thRightClass}>Bruto</th>
          <th className={thRightClass}>Tarif</th>
          <th className={thRightClass}>PPh 21</th>
          <th className="py-2.5 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-garis">
        {records.length === 0 ? (
          <EmptyRow colSpan={8} message="Belum ada data pemotongan PPh 21." />
        ) : (
          records.map((r) => (
            <tr key={r.id} className="hover:bg-meja">
              <td className="py-3 pr-3">
                <div className="font-semibold text-tinta">{r.namaPenerima}</div>
                <div className="font-mono text-[11px] text-tinta-lemah">{r.nikNpwp}</div>
              </td>
              <td className="py-3 pr-3">
                <Badge tone={SKEMA_TONE[r.skema]}>{SKEMA_LABEL[r.skema]}</Badge>
              </td>
              <td className="py-3 pr-3 text-tinta">
                {r.masaPajak}
                <div className="text-[11px] text-tinta-lemah">{formatDateId(r.createdAt)}</div>
              </td>
              <td className="py-3 pr-3">
                <span className="rounded-md bg-meja px-2 py-0.5 font-semibold text-tinta">
                  {r.ptkp} • {r.kategoriTer}
                </span>
              </td>
              <td className="py-3 pr-3 text-right font-medium text-tinta">
                {formatRupiah(r.penghasilanBruto)}
              </td>
              <td className="py-3 pr-3 text-right font-semibold text-tinta-biru">
                {formatPercent(r.tarif)}
              </td>
              <td className="py-3 pr-3 text-right font-bold text-tinta">
                {formatRupiah(r.pph21Terutang)}
              </td>
              <td className="py-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onDuplicate(r)}
                  className={`${btnGhost} mr-1`}
                  title="Duplikat"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onPrint(r)}
                  className={`${btnGhost} mr-1`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Slip
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(r.id)}
                  title="Hapus"
                  className="inline-flex rounded-lg p-1 text-bahaya hover:bg-bahaya-lembut"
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
);
