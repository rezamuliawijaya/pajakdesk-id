import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Copy,
  Check,
  Download,
  Printer,
  FileCode2,
  FileSpreadsheet,
  FileDown,
  Upload,
} from 'lucide-react';
import type { FakturItem, FakturRecord, JenisBarangFaktur } from '../types/tax';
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
  slugifyFilename,
  todayIso,
  validateNitku22,
  validateNpwp16,
} from '../utils/formatters';
import { parseCsv } from '../utils/csv';
import {
  calculateFakturItem,
  generateCoretaxXml,
  generateEfakturCsv,
  KODE_TRANSAKSI_OPTIONS,
  kodeTransaksiPakaiDppNilaiLain,
} from '../utils/tax/fakturPajak';
import { calculatePpnSpt, calculatePpnYear } from '../utils/tax/ppn';
import { MASA_PAJAK_ALL } from '../utils/tax/pph21';

interface PpnModuleProps {
  records: FakturRecord[];
  profileId: string;
  tahun: number;
  masaPajak: string;
  tarifPpn: number;
  onAdd: (record: FakturRecord) => void;
  onDelete: (id: string) => void;
  onToggleKredit: (id: string) => void;
  onClearAll?: () => void;
}

interface DraftItem {
  id: string;
  nama: string;
  hargaSatuan: string;
  kuantitas: string;
  diskon: string;
  jenis: JenisBarangFaktur;
  ppnBm: string;
}

const newDraftItem = (): DraftItem => ({
  id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  nama: '',
  hargaSatuan: '10000000',
  kuantitas: '1',
  diskon: '0',
  jenis: 'umum',
  ppnBm: '0',
});

const SUB_TABS = [
  { id: 'keluaran', label: 'Faktur Keluaran', sub: 'Terbit & XML Coretax' },
  { id: 'masukan', label: 'Faktur Masukan', sub: 'Kredit PPN masukan' },
  { id: 'spt', label: 'SPT Masa PPN 1111', sub: 'Kurang / lebih bayar' },
];

export const PpnModule: React.FC<PpnModuleProps> = ({
  records,
  profileId,
  tahun,
  masaPajak,
  tarifPpn,
  onAdd,
  onDelete,
  onToggleKredit,
  onClearAll,
}) => {
  const [subTab, setSubTab] = useState('keluaran');

  const myFaktur = useMemo(
    () => records.filter((f) => f.profileId === profileId),
    [records, profileId]
  );

  /* ------------------------- Faktur Keluaran: identitas ---------------------- */
  const [npwpPenjual, setNpwpPenjual] = useState('0123456789012000');
  const [nitkuPenjual, setNitkuPenjual] = useState('0123456789012000000001');
  const [kodeTransaksi, setKodeTransaksi] = useState('04');
  const [tanggalFaktur, setTanggalFaktur] = useState<string>(() => todayIso());
  const [nomorFaktur, setNomorFaktur] = useState('010.000-26.00000001');
  const [namaPembeli, setNamaPembeli] = useState('');
  const [npwpPembeli, setNpwpPembeli] = useState('');
  const [nitkuPembeli, setNitkuPembeli] = useState('');
  const [alamatPembeli, setAlamatPembeli] = useState('');
  const [draftItems, setDraftItems] = useState<DraftItem[]>([newDraftItem()]);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedFaktur, setSelectedFaktur] = useState<FakturRecord | null>(null);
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
          ppnBm: Number(d.ppnBm) || 0,
          tarifPpn,
          pakaiDppNilaiLain:
            d.jenis !== 'mewah' && kodeTransaksiPakaiDppNilaiLain(kodeTransaksi),
        })
      ),
    [draftItems, tarifPpn, kodeTransaksi]
  );

  const totals = useMemo(
    () => ({
      dpp: calculatedItems.reduce((s, i) => s + i.dpp, 0),
      dppNilaiLain: calculatedItems.reduce((s, i) => s + i.dppNilaiLain, 0),
      ppn: calculatedItems.reduce((s, i) => s + i.ppn, 0),
      ppnBm: calculatedItems.reduce((s, i) => s + i.ppnBm, 0),
    }),
    [calculatedItems]
  );

  const updateDraft = (id: string, field: keyof DraftItem, value: string) => {
    setDraftItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  const handleSubmitKeluaran = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateNpwp16(npwpPenjual))
      return setFormError('NPWP Penjual harus tepat 16 digit angka.');
    if (!validateNitku22(nitkuPenjual))
      return setFormError('NITKU Penjual harus tepat 22 digit angka.');
    if (!nomorFaktur.trim() || !namaPembeli.trim() || !alamatPembeli.trim())
      return setFormError('Nomor faktur, nama pembeli, dan alamat wajib diisi.');
    if (!validateNpwp16(npwpPembeli))
      return setFormError('NPWP / NIK Pembeli harus tepat 16 digit angka.');
    if (!validateNitku22(nitkuPembeli))
      return setFormError('NITKU Pembeli harus tepat 22 digit angka.');
    if (calculatedItems.some((i) => !i.nama.trim() || i.dpp <= 0))
      return setFormError('Setiap baris wajib punya nama dan DPP lebih dari Rp 0.');

    setFormError(null);
    const record: FakturRecord = {
      id: `faktur-${Date.now()}`,
      profileId,
      createdAt: new Date().toISOString(),
      jenisFaktur: 'KELUARAN',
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
      totalPpnBm: totals.ppnBm,
      dapatDikreditkan: false,
    };
    onAdd(record);
    setSelectedFaktur(record);
    setNamaPembeli('');
    setNpwpPembeli('');
    setNitkuPembeli('');
    setAlamatPembeli('');
    setDraftItems([newDraftItem()]);
  };

  const xmlPreview = useMemo(
    () => (selectedFaktur ? generateCoretaxXml(selectedFaktur) : ''),
    [selectedFaktur]
  );

  const handleCopyXml = async () => {
    if (!xmlPreview) return;
    try {
      await navigator.clipboard.writeText(xmlPreview);
      setCopiedXml(true);
      setTimeout(() => setCopiedXml(false), 2000);
    } catch {
      setFormError('Gagal menyalin XML ke clipboard.');
    }
  };

  const handleDownloadXml = () => {
    if (!selectedFaktur || !xmlPreview) return;
    downloadBlob(
      xmlPreview,
      `Coretax_Faktur_${slugifyFilename(selectedFaktur.nomorFaktur)}.xml`,
      'application/xml;charset=utf-8'
    );
  };

  const handleDownloadCsv = () => {
    const keluaran = myFaktur.filter((f) => f.jenisFaktur === 'KELUARAN');
    if (keluaran.length === 0) {
      setFormError('Belum ada faktur keluaran untuk diekspor.');
      return;
    }
    downloadBlob(generateEfakturCsv(keluaran), 'eFaktur_Keluaran.csv', 'text/csv;charset=utf-8');
  };

  const handleDuplicateFaktur = (f: FakturRecord) => {
    onAdd({
      ...f,
      id: `faktur-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState<string | null>(null);

  const downloadTemplate = () => {
    const header =
      'npwpPenjual,nitkuPenjual,kodeTransaksi,tanggalFaktur,nomorFaktur,namaPembeli,npwpPembeli,nitkuPembeli,alamatPembeli,namaItem,hargaSatuan,kuantitas,diskon,jenis,ppnBm\n';
    const sample =
      '0123456789012000,0123456789012000000001,01,2026-12-01,010.000-26.00000099,PT Contoh,0987654321098000,0987654321098000000001,Jl Melati 1,Barang Demo,10000000,2,0,umum,0\n';
    downloadBlob(header + sample, 'Template_Impor_Faktur.csv', 'text/csv;charset=utf-8');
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
      const groups = new Map<
        string,
        {
          head: {
            npwpPenjual: string;
            nitkuPenjual: string;
            kodeTransaksi: string;
            tanggalFaktur: string;
            nomorFaktur: string;
            namaPembeli: string;
            npwpPembeli: string;
            nitkuPembeli: string;
            alamatPembeli: string;
          };
          items: FakturItem[];
        }
      >();

      for (const row of rows.slice(1)) {
        const namaPembeli = get(row, 'namaPembeli');
        const nomorFaktur = get(row, 'nomorFaktur');
        const namaItem = get(row, 'namaItem');
        const hargaSatuan = Number(get(row, 'hargaSatuan')) || 0;
        const kuantitas = Number(get(row, 'kuantitas')) || 1;
        if (!namaPembeli || !nomorFaktur || !namaItem || hargaSatuan <= 0) {
          fail += 1;
          continue;
        }
        const kodeTransaksi = get(row, 'kodeTransaksi') || '01';
        const jenis = (get(row, 'jenis') === 'mewah' ? 'mewah' : 'umum') as JenisBarangFaktur;
        const item = calculateFakturItem({
          id: `item-${Date.now()}-${ok}-${groups.size}`,
          nama: namaItem,
          hargaSatuan,
          kuantitas,
          diskon: Number(get(row, 'diskon')) || 0,
          jenis,
          ppnBm: Number(get(row, 'ppnBm')) || 0,
          tarifPpn,
          pakaiDppNilaiLain:
            jenis !== 'mewah' && kodeTransaksiPakaiDppNilaiLain(kodeTransaksi),
        });

        const head = {
          npwpPenjual: get(row, 'npwpPenjual') || '0123456789012000',
          nitkuPenjual: get(row, 'nitkuPenjual') || '0123456789012000000001',
          kodeTransaksi,
          tanggalFaktur: get(row, 'tanggalFaktur') || todayIso(),
          nomorFaktur,
          namaPembeli,
          npwpPembeli: get(row, 'npwpPembeli'),
          nitkuPembeli: get(row, 'nitkuPembeli') || '',
          alamatPembeli: get(row, 'alamatPembeli') || '',
        };
        const key = `${nomorFaktur}|${head.npwpPembeli}`;
        const existing = groups.get(key);
        if (existing) {
          existing.items.push(item);
        } else {
          groups.set(key, { head, items: [item] });
        }
        ok += 1;
      }

      let rec = 0;
      groups.forEach((g) => {
        const items = g.items;
        onAdd({
          id: `faktur-${Date.now()}-${rec}`,
          profileId,
          createdAt: new Date().toISOString(),
          jenisFaktur: 'KELUARAN',
          ...g.head,
          items,
          totalDpp: items.reduce((s, i) => s + i.dpp, 0),
          totalDppNilaiLain: items.reduce((s, i) => s + i.dppNilaiLain, 0),
          totalPpn: items.reduce((s, i) => s + i.ppn, 0),
          totalPpnBm: items.reduce((s, i) => s + i.ppnBm, 0),
          dapatDikreditkan: false,
        });
        rec += 1;
      });

      setImportResult(`Impor selesai: ${groups.size} faktur dibuat (${ok} baris item, ${fail} dilewati).`);
    } catch {
      setFormError('Gagal membaca file CSV.');
    }
  };

  /* -------------------------- Faktur Masukan -------------------------------- */
  const [npwpLawan, setNpwpLawan] = useState('');
  const [nitkuLawan, setNitkuLawan] = useState('');
  const [namaLawan, setNamaLawan] = useState('');
  const [nomorMasukan, setNomorMasukan] = useState('011.000-26.00000101');
  const [tanggalMasukan, setTanggalMasukan] = useState<string>(() => todayIso());
  const [dppMasukan, setDppMasukan] = useState('52000000');
  const [ppnMasukan, setPpnMasukan] = useState('5720000');
  const [ppnBmMasukan, setPpnBmMasukan] = useState('0');
  const [dapatDikreditkan, setDapatDikreditkan] = useState(true);
  const [masukanError, setMasukanError] = useState<string | null>(null);

  const handleSubmitMasukan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLawan.trim()) return setMasukanError('Nama penjual / lawan transaksi wajib diisi.');
    if (!validateNpwp16(npwpLawan))
      return setMasukanError('NPWP / NIK lawan transaksi harus tepat 16 digit angka.');
    if (!nomorMasukan.trim()) return setMasukanError('Nomor faktur masukan wajib diisi.');
    const dpp = Number(dppMasukan) || 0;
    if (dpp <= 0) return setMasukanError('DPP harus lebih dari Rp 0.');
    if (Number(ppnMasukan) > dpp)
      return setMasukanError('PPN masukan tidak boleh melebihi DPP.');

    setMasukanError(null);
    const item = calculateFakturItem({
      id: `item-${Date.now()}`,
      nama: 'Faktur masukan',
      hargaSatuan: dpp,
      kuantitas: 1,
      diskon: 0,
      jenis: 'umum',
      ppnBm: Number(ppnBmMasukan) || 0,
      tarifPpn,
    });
    onAdd({
      id: `faktur-${Date.now()}`,
      profileId,
      createdAt: new Date().toISOString(),
      jenisFaktur: 'MASUKAN',
      npwpPenjual: npwpLawan.trim(),
      nitkuPenjual: nitkuLawan.trim(),
      kodeTransaksi: '01',
      tanggalFaktur: tanggalMasukan,
      nomorFaktur: nomorMasukan.trim(),
      namaPembeli: 'Wajib pajak aktif',
      npwpPembeli: '',
      nitkuPembeli: '',
      alamatPembeli: '',
      items: [{ ...item, nama: namaLawan.trim(), ppn: Number(ppnMasukan) || 0 }],
      totalDpp: dpp,
      totalDppNilaiLain: item.dppNilaiLain,
      totalPpn: Number(ppnMasukan) || 0,
      totalPpnBm: Number(ppnBmMasukan) || 0,
      dapatDikreditkan,
    });
    setNamaLawan('');
    setNpwpLawan('');
    setNitkuLawan('');
  };

  /* ---------------------------------- SPT ----------------------------------- */
  const [sptMasa, setSptMasa] = useState<string>(
    (MASA_PAJAK_ALL as readonly string[]).includes(masaPajak) ? masaPajak : 'Januari'
  );
  const [sptTahun, setSptTahun] = useState<string>(String(tahun));

  const sptSummary = useMemo(
    () =>
      calculatePpnSpt({
        profileId,
        tahun: Number(sptTahun) || tahun,
        masaPajak: sptMasa,
        fakturRecords: records,
      }),
    [profileId, sptTahun, sptMasa, records, tahun]
  );

  const handleExportSpt = () => {
    const rows = calculatePpnYear(profileId, Number(sptTahun) || tahun, records).map((s) => ({
      'Masa Pajak': s.masaPajak,
      'PPN Keluaran (Rp)': s.ppnKeluaran,
      'PPN Masukan (Rp)': s.ppnMasukan,
      'Kurang/Lebih Bayar (Rp)': s.ppnKurangLebihBayar,
      'DPP Keluaran (Rp)': s.totalDppKeluaran,
      'DPP Masukan (Rp)': s.totalDppMasukan,
      'Jumlah Faktur Keluaran': s.jumlahFakturKeluaran,
      'Jumlah Faktur Masukan': s.jumlahFakturMasukan,
    }));
    exportToExcel(rows, `PPN ${sptTahun}`, `Rekap_SPT_PPN_${sptTahun}.xlsx`);
  };

  const handleExportMasukan = () => {
    const rows = myFaktur
      .filter((f) => f.jenisFaktur === 'MASUKAN')
      .map((f, idx) => ({
        No: idx + 1,
        Tanggal: f.tanggalFaktur,
        'Nomor Faktur': f.nomorFaktur,
        Penjual: f.namaPembeli === 'Wajib pajak aktif' ? f.npwpPenjual : f.namaPembeli,
        'NPWP Penjual': f.npwpPenjual,
        'DPP (Rp)': f.totalDpp,
        'PPN (Rp)': f.totalPpn,
        'PPnBM (Rp)': f.totalPpnBm,
        'Dapat Dikreditkan': f.dapatDikreditkan ? 'Ya' : 'Tidak',
      }));
    exportToExcel(rows, 'Faktur Masukan', 'Rekap_Faktur_Masukan.xlsx');
  };

  const keluaranList = myFaktur.filter((f) => f.jenisFaktur === 'KELUARAN');
  const masukanList = myFaktur.filter((f) => f.jenisFaktur === 'MASUKAN');
  const totalKeluaran = keluaranList.reduce((s, f) => s + f.totalPpn, 0);
  const totalMasukan = masukanList
    .filter((f) => f.dapatDikreditkan)
    .reduce((s, f) => s + f.totalPpn, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="PPN Keluaran"
          value={formatRupiah(totalKeluaran)}
          sub={`${keluaranList.length} faktur keluaran`}
        />
        <StatCard
          label="PPN Masukan Dikreditkan"
          value={formatRupiah(totalMasukan)}
          sub={`${masukanList.filter((f) => f.dapatDikreditkan).length} dari ${masukanList.length} faktur`}
        />
        <StatCard
          label="Posisi PPN"
          value={formatRupiah(totalKeluaran - totalMasukan)}
          accent={totalKeluaran - totalMasukan > 0 ? 'text-bahaya' : 'text-aman'}
          sub={totalKeluaran - totalMasukan > 0 ? 'Kurang bayar' : 'Lebih bayar / nihil'}
        />
        <StatCard
          label="Tarif PPN Aktif"
          value={formatPercent(tarifPpn)}
          sub={`DPP nilai lain 11/12 = efektif ${formatPercent((tarifPpn * 11) / 12)}`}
        />
      </div>

      <SubTabs items={SUB_TABS} active={subTab} onChange={setSubTab} />

      {subTab === 'keluaran' && (
        <>
          <form onSubmit={handleSubmitKeluaran}>
            <Card
              title="Pembuatan Faktur Pajak Keluaran"
              subtitle={`PPN ${formatPercent(tarifPpn)} — PMK 131/2024. DPP Nilai Lain (11/12) berlaku untuk kode transaksi 04/05/06/10; selain itu memakai DPP penuh.`}
              icon={<FileCode2 className="h-5 w-5 text-aman" />}
            >
              <div className="space-y-5">
                {formError && <ErrorBanner message={formError} />}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <Field label="NPWP Penjual (16 Digit)" hint={`${npwpPenjual.length}/16`}>
                    <input
                      type="text"
                      maxLength={16}
                      value={npwpPenjual}
                      onChange={(e) => setNpwpPenjual(digitsOnly(e.target.value))}
                      className={`${inputClass} font-mono`}
                    />
                  </Field>
                  <Field label="NITKU Penjual (22 Digit)" hint={`${nitkuPenjual.length}/22`}>
                    <input
                      type="text"
                      maxLength={22}
                      value={nitkuPenjual}
                      onChange={(e) => setNitkuPenjual(digitsOnly(e.target.value))}
                      className={`${inputClass} font-mono`}
                    />
                  </Field>
                  <Field label="Kode Transaksi">
                    <select
                      value={kodeTransaksi}
                      onChange={(e) => setKodeTransaksi(e.target.value)}
                      className={inputClass}
                    >
                      {KODE_TRANSAKSI_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Tanggal Faktur">
                      <input
                        type="date"
                        value={tanggalFaktur}
                        onChange={(e) => setTanggalFaktur(e.target.value)}
                        className={`${inputClass} px-2.5`}
                      />
                    </Field>
                    <Field label="No. Referensi">
                      <input
                        type="text"
                        value={nomorFaktur}
                        onChange={(e) => setNomorFaktur(e.target.value)}
                        className={`${inputClass} px-2.5`}
                      />
                    </Field>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <Field label="Nama Pembeli">
                    <input
                      type="text"
                      value={namaPembeli}
                      onChange={(e) => setNamaPembeli(e.target.value)}
                      placeholder="PT Contoh Sejahtera"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="NPWP / NIK Pembeli (16 Digit)" hint={`${npwpPembeli.length}/16`}>
                    <input
                      type="text"
                      maxLength={16}
                      value={npwpPembeli}
                      onChange={(e) => setNpwpPembeli(digitsOnly(e.target.value))}
                      className={`${inputClass} font-mono`}
                    />
                  </Field>
                  <Field label="NITKU Pembeli (22 Digit)" hint={`${nitkuPembeli.length}/22`}>
                    <input
                      type="text"
                      maxLength={22}
                      value={nitkuPembeli}
                      onChange={(e) => setNitkuPembeli(digitsOnly(e.target.value))}
                      className={`${inputClass} font-mono`}
                    />
                  </Field>
                  <Field label="Alamat Pembeli">
                    <input
                      type="text"
                      value={alamatPembeli}
                      onChange={(e) => setAlamatPembeli(e.target.value)}
                      placeholder="Jl. Gatot Subroto Kav. 10, Jakarta"
                      className={inputClass}
                    />
                  </Field>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-xs font-bold text-tinta uppercase">
                      Detail Barang / Jasa Kena Pajak
                    </h4>
                    <button
                      type="button"
                      onClick={() => setDraftItems((prev) => [...prev, newDraftItem()])}
                      className={btnSecondary}
                    >
                      <Plus className="h-3.5 w-3.5" /> Tambah Baris
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-garis">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-meja font-semibold text-tinta-lemah">
                        <tr>
                          <th className="p-2.5">Nama Barang / Jasa</th>
                          <th className="p-2.5">Jenis</th>
                          <th className="p-2.5">Harga Satuan</th>
                          <th className="p-2.5 w-20">Qty</th>
                          <th className="p-2.5">Diskon</th>
                          <th className="p-2.5">PPnBM</th>
                          <th className="p-2.5 text-right">DPP Nilai Lain</th>
                          <th className="p-2.5 text-right">PPN</th>
                          <th className="p-2.5 text-center">Hapus</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-garis">
                        {draftItems.map((draft, idx) => {
                          const calc = calculatedItems[idx];
                          return (
                            <tr key={draft.id}>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={draft.nama}
                                  onChange={(e) => updateDraft(draft.id, 'nama', e.target.value)}
                                  placeholder="Nama barang/jasa"
                                  className="w-full min-w-[150px] rounded-lg border border-garis-kuat px-2.5 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                                />
                              </td>
                              <td className="p-2">
                                <select
                                  value={draft.jenis}
                                  onChange={(e) => updateDraft(draft.id, 'jenis', e.target.value)}
                                  className="w-full min-w-[140px] rounded-lg border border-garis-kuat bg-field px-2 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                                >
                                  <option value="umum">Umum</option>
                                  <option value="mewah">Mewah (penuh)</option>
                                </select>
                              </td>
                              <td className="p-2">
                                <input
                                  type="number"
                                  min={0}
                                  value={draft.hargaSatuan}
                                  onChange={(e) =>
                                    updateDraft(draft.id, 'hargaSatuan', e.target.value)
                                  }
                                  className="w-28 rounded-lg border border-garis-kuat px-2 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="number"
                                  min={1}
                                  value={draft.kuantitas}
                                  onChange={(e) =>
                                    updateDraft(draft.id, 'kuantitas', e.target.value)
                                  }
                                  className="w-16 rounded-lg border border-garis-kuat px-2 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="number"
                                  min={0}
                                  value={draft.diskon}
                                  onChange={(e) => updateDraft(draft.id, 'diskon', e.target.value)}
                                  className="w-24 rounded-lg border border-garis-kuat px-2 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="number"
                                  min={0}
                                  value={draft.ppnBm}
                                  onChange={(e) => updateDraft(draft.id, 'ppnBm', e.target.value)}
                                  className="w-24 rounded-lg border border-garis-kuat px-2 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                                />
                              </td>
                              <td className="p-2 text-right font-medium whitespace-nowrap text-tinta">
                                {formatRupiah(calc.dppNilaiLain)}
                              </td>
                              <td className="p-2 text-right font-bold whitespace-nowrap text-aman">
                                {formatRupiah(calc.ppn)}
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraftItems((prev) =>
                                      prev.length <= 1
                                        ? prev
                                        : prev.filter((it) => it.id !== draft.id)
                                    )
                                  }
                                  disabled={draftItems.length <= 1}
                                  className="rounded-lg p-1 text-bahaya hover:bg-bahaya-lembut disabled:opacity-30"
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

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-meja p-4">
                  <div className="flex flex-wrap gap-6 text-xs">
                    <div>
                      <span className="text-tinta-lemah">Total DPP</span>
                      <p className="text-sm font-bold text-tinta">{formatRupiah(totals.dpp)}</p>
                    </div>
                    <div>
                      <span className="text-tinta-lemah">Total DPP Nilai Lain</span>
                      <p className="text-sm font-bold text-tinta">
                        {formatRupiah(totals.dppNilaiLain)}
                      </p>
                    </div>
                    <div>
                      <span className="text-tinta-lemah">Total PPN</span>
                      <p className="text-base font-bold text-aman">
                        {formatRupiah(totals.ppn)}
                      </p>
                    </div>
                    {totals.ppnBm > 0 && (
                      <div>
                        <span className="text-tinta-lemah">Total PPnBM</span>
                        <p className="text-sm font-bold text-tinta">
                          {formatRupiah(totals.ppnBm)}
                        </p>
                      </div>
                    )}
                  </div>
                  <button type="submit" className={btnPrimary}>
                    <FileCode2 className="h-4 w-4" />
                    Simpan &amp; Buat XML Coretax
                  </button>
                </div>
              </div>
            </Card>
          </form>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-6">
              <Card
                title="Daftar Faktur Keluaran"
                subtitle="Pilih faktur untuk melihat XML atau cetak."
                actions={
                  <>
                    <button type="button" onClick={handleDownloadCsv} className={btnSecondary}>
                      <FileDown className="h-4 w-4 text-aman" />
                      CSV e-Faktur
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
                    {onClearAll && keluaranList.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Hapus SEMUA faktur pajak untuk WP ini?')) onClearAll();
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
                        <th className={thClass}>Faktur</th>
                        <th className={thClass}>Pembeli</th>
                        <th className={thRightClass}>PPN</th>
                        <th className="py-2.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-garis">
                      {keluaranList.length === 0 ? (
                        <EmptyRow colSpan={4} message="Belum ada faktur keluaran." />
                      ) : (
                        keluaranList.map((f) => {
                          const isSelected = selectedFaktur?.id === f.id;
                          return (
                            <tr
                              key={f.id}
                              onClick={() => setSelectedFaktur(f)}
                              className={`cursor-pointer transition ${
                                isSelected ? 'bg-aman-lembut' : 'hover:bg-meja'
                              }`}
                            >
                              <td className="py-3 pr-2">
                                <div className="font-bold text-tinta">{f.nomorFaktur}</div>
                                <div className="text-[11px] text-tinta-lemah">
                                  Kode {f.kodeTransaksi} • {formatDateId(f.tanggalFaktur)}
                                </div>
                              </td>
                              <td className="py-3 pr-2">
                                <div className="font-semibold text-tinta">{f.namaPembeli}</div>
                                <div className="font-mono text-[11px] text-tinta-lemah">
                                  {f.npwpPembeli}
                                </div>
                              </td>
                              <td className="py-3 pr-2 text-right font-bold text-aman">
                                {formatRupiah(f.totalPpn)}
                              </td>
                              <td
                                className="py-3 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateFaktur(f)}
                                  className={`${btnGhost} mr-1`}
                                  title="Duplikat"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPrintFaktur(f)}
                                  className={`${btnGhost} mr-1`}
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDelete(f.id);
                                    if (selectedFaktur?.id === f.id) setSelectedFaktur(null);
                                  }}
                                  className="inline-flex rounded-lg p-1 text-bahaya hover:bg-bahaya-lembut"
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
            </div>

            <div className="xl:col-span-6">
              <Card
                title="Pratinjau XML Coretax DJP"
                subtitle={
                  selectedFaktur
                    ? `Faktur: ${selectedFaktur.nomorFaktur}`
                    : 'Pilih salah satu faktur di samping'
                }
                actions={
                  selectedFaktur ? (
                    <>
                      <button type="button" onClick={handleCopyXml} className={btnGhost}>
                        {copiedXml ? (
                          <Check className="h-3.5 w-3.5 text-aman" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedXml ? 'Tersalin' : 'Salin XML'}
                      </button>
                      <button type="button" onClick={handleDownloadXml} className={btnGhost}>
                        <Download className="h-3.5 w-3.5 text-aman" />
                        Unduh .XML
                      </button>
                    </>
                  ) : null
                }
                className="bg-tinta-biru"
              >
                <pre className="max-h-96 overflow-auto rounded-xl bg-tinta-biru p-3.5 font-mono text-[11px] leading-relaxed text-kuningan-muda">
                  {xmlPreview || '<!-- Belum ada faktur yang dipilih -->'}
                </pre>
              </Card>
            </div>
          </div>
        </>
      )}

      {subTab === 'masukan' && (
        <PageGrid>
          <form onSubmit={handleSubmitMasukan} className="xl:col-span-5">
            <Card title="Catat Faktur Masukan" subtitle="PPN masukan yang dapat dikreditkan.">
              <div className="space-y-3.5">
                {masukanError && <ErrorBanner message={masukanError} />}
                <Field label="Nama Penjual / Lawan Transaksi">
                  <input
                    type="text"
                    value={namaLawan}
                    onChange={(e) => setNamaLawan(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="NPWP / NIK Penjual (16 Digit)" hint={`${npwpLawan.length}/16`}>
                  <input
                    type="text"
                    maxLength={16}
                    value={npwpLawan}
                    onChange={(e) => setNpwpLawan(digitsOnly(e.target.value))}
                    className={`${inputClass} font-mono`}
                  />
                </Field>
                <Field label="NITKU Penjual (22 Digit, opsional)" hint={`${nitkuLawan.length}/22`}>
                  <input
                    type="text"
                    maxLength={22}
                    value={nitkuLawan}
                    onChange={(e) => setNitkuLawan(digitsOnly(e.target.value))}
                    className={`${inputClass} font-mono`}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Nomor Faktur">
                    <input
                      type="text"
                      value={nomorMasukan}
                      onChange={(e) => setNomorMasukan(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Tanggal Faktur">
                    <input
                      type="date"
                      value={tanggalMasukan}
                      onChange={(e) => setTanggalMasukan(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="DPP (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={dppMasukan}
                      onChange={(e) => setDppMasukan(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="PPN (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={ppnMasukan}
                      onChange={(e) => setPpnMasukan(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="PPnBM (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={ppnBmMasukan}
                      onChange={(e) => setPpnBmMasukan(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                </div>
                <Field label="Status Kredit">
                  <select
                    value={dapatDikreditkan ? 'ya' : 'tidak'}
                    onChange={(e) => setDapatDikreditkan(e.target.value === 'ya')}
                    className={inputClass}
                  >
                    <option value="ya">Dapat dikreditkan</option>
                    <option value="tidak">Tidak dapat dikreditkan</option>
                  </select>
                </Field>
                <button type="submit" className={`${btnPrimary} w-full`}>
                  <Plus className="h-4 w-4" />
                  Simpan Faktur Masukan
                </button>
              </div>
            </Card>
          </form>

          <div className="xl:col-span-7">
            <Card
              title="Daftar Faktur Masukan"
              subtitle={`${masukanList.length} faktur tercatat`}
              actions={
                <button type="button" onClick={handleExportMasukan} className={btnSecondary}>
                  <FileSpreadsheet className="h-4 w-4 text-aman" />
                  Excel
                </button>
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={tableHeadClass}>
                      <th className={thClass}>Faktur / Tanggal</th>
                      <th className={thClass}>NPWP Penjual</th>
                      <th className={thRightClass}>DPP</th>
                      <th className={thRightClass}>PPN</th>
                      <th className={thClass}>Kredit</th>
                      <th className="py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-garis">
                    {masukanList.length === 0 ? (
                      <EmptyRow colSpan={6} message="Belum ada faktur masukan." />
                    ) : (
                      masukanList.map((f) => (
                        <tr key={f.id} className="hover:bg-meja">
                          <td className="py-3 pr-3">
                            <div className="font-semibold text-tinta">{f.nomorFaktur}</div>
                            <div className="text-[11px] text-tinta-lemah">
                              {formatDateId(f.tanggalFaktur)}
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="font-medium text-tinta">{f.items[0]?.nama ?? '-'}</div>
                            <div className="font-mono text-[11px] text-tinta-lemah">
                              {f.npwpPenjual}
                            </div>
                          </td>
                          <td className="py-3 pr-3 text-right text-tinta">
                            {formatRupiah(f.totalDpp)}
                          </td>
                          <td className="py-3 pr-3 text-right font-bold text-tinta">
                            {formatRupiah(f.totalPpn)}
                          </td>
                          <td className="py-3 pr-3">
                            <button type="button" onClick={() => onToggleKredit(f.id)}>
                              <Badge tone={f.dapatDikreditkan ? 'emerald' : 'slate'}>
                                {f.dapatDikreditkan ? 'Dikreditkan' : 'Tidak'}
                              </Badge>
                            </button>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onDelete(f.id)}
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
            </Card>
          </div>
        </PageGrid>
      )}

      {subTab === 'spt' && (
        <div className="space-y-6">
          <Card
            title="SPT Masa PPN 1111"
            subtitle="Rekapitulasi PPN Keluaran dikurangi PPN Masukan yang dapat dikreditkan."
            actions={
              <>
                <select
                  value={sptMasa}
                  onChange={(e) => setSptMasa(e.target.value)}
                  className="rounded-lg border border-garis-kuat bg-field px-2.5 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                >
                  {(MASA_PAJAK_ALL as readonly string[]).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={2020}
                  value={sptTahun}
                  onChange={(e) => setSptTahun(e.target.value)}
                  className="w-24 rounded-lg border border-garis-kuat px-2.5 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                />
                <button type="button" onClick={handleExportSpt} className={btnSecondary}>
                  <FileSpreadsheet className="h-4 w-4 text-aman" />
                  Rekap Setahun
                </button>
              </>
            }
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div>
                <KeyValue
                  rows={[
                    {
                      label: 'PPN Keluaran (II.D)',
                      value: formatRupiah(sptSummary.ppnKeluaran),
                    },
                    {
                      label: `PPN Masukan dapat dikreditkan (II.F)`,
                      value: `- ${formatRupiah(sptSummary.ppnMasukan)}`,
                      tone: 'rose',
                    },
                    {
                      label:
                        sptSummary.ppnKurangLebihBayar >= 0
                          ? 'PPN Kurang Bayar'
                          : 'PPN Lebih Bayar',
                      value: formatRupiah(Math.abs(sptSummary.ppnKurangLebihBayar)),
                      strong: true,
                      tone: sptSummary.ppnKurangLebihBayar > 0 ? 'rose' : 'emerald',
                    },
                  ]}
                />

                <div className="mt-4">
                  <Badge
                    tone={
                      sptSummary.ppnKurangLebihBayar > 0
                        ? 'rose'
                        : sptSummary.ppnKurangLebihBayar < 0
                          ? 'emerald'
                          : 'slate'
                    }
                  >
                    {sptSummary.ppnKurangLebihBayar > 0
                      ? 'Status: Kurang Bayar'
                      : sptSummary.ppnKurangLebihBayar < 0
                        ? 'Status: Lebih Bayar'
                        : 'Status: Nihil'}
                  </Badge>
                </div>
              </div>

              <div>
                <KeyValue
                  rows={[
                    {
                      label: 'DPP Keluaran',
                      value: formatRupiah(sptSummary.totalDppKeluaran),
                    },
                    {
                      label: 'DPP Masukan',
                      value: formatRupiah(sptSummary.totalDppMasukan),
                    },
                    {
                      label: 'Jumlah Faktur Keluaran',
                      value: String(sptSummary.jumlahFakturKeluaran),
                    },
                    {
                      label: 'Jumlah Faktur Masukan',
                      value: String(sptSummary.jumlahFakturMasukan),
                    },
                  ]}
                />
              </div>
            </div>

            <div className="mt-5">
              <InfoBanner tone="emerald" title="Dasar perhitungan PPN">
                Untuk barang/jasa umum, DPP Nilai Lain = 11/12 × DPP sehingga PPN terutang setara{' '}
                {formatPercent((tarifPpn * 11) / 12)} dari DPP (PMK 131/2024). Barang mewah memakai
                DPP penuh. SPT 1111: PPN Keluaran (II.D) − PPN Masukan dikreditkan (II.F) = PPN
                kurang/lebih bayar.
              </InfoBanner>
            </div>
          </Card>
        </div>
      )}

      <Modal
        open={printFaktur !== null}
        title="Pratinjau Cetak Faktur Pajak"
        subtitle="Dokumen simulasi PajakDesk ID"
        onClose={() => setPrintFaktur(null)}
        maxWidth="max-w-3xl"
        actions={
          <button type="button" onClick={() => window.print()} className={btnGhost}>
            <Printer className="h-3.5 w-3.5" />
            Cetak / PDF
          </button>
        }
      >
        {printFaktur && (
          <div className="space-y-4 text-xs">
            <div className="border-b-2 border-tinta-biru pb-3 text-center">
              <h4 className="text-base font-bold uppercase">Faktur Pajak</h4>
              <p className="text-tinta-lemah">
                Kode Transaksi {printFaktur.kodeTransaksi} • No. Referensi {printFaktur.nomorFaktur} •
                Tanggal {formatDateId(printFaktur.tanggalFaktur)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl border border-garis p-3">
              <div>
                <p className="font-bold text-tinta uppercase">Pengusaha Kena Pajak (Penjual)</p>
                <p className="mt-1 font-mono">NPWP: {printFaktur.npwpPenjual}</p>
                <p className="font-mono">NITKU: {printFaktur.nitkuPenjual}</p>
              </div>
              <div>
                <p className="font-bold text-tinta uppercase">Pembeli</p>
                <p className="mt-1 font-bold">{printFaktur.namaPembeli}</p>
                <p className="font-mono">NPWP: {printFaktur.npwpPembeli}</p>
                <p className="font-mono">NITKU: {printFaktur.nitkuPembeli}</p>
                <p className="text-tinta-lemah">{printFaktur.alamatPembeli}</p>
              </div>
            </div>

            <table className="w-full border-collapse border border-garis-kuat">
              <thead className="bg-meja">
                <tr>
                  <th className="border border-garis-kuat p-2 text-left">No</th>
                  <th className="border border-garis-kuat p-2 text-left">Nama Barang / Jasa</th>
                  <th className="border border-garis-kuat p-2 text-right">DPP</th>
                  <th className="border border-garis-kuat p-2 text-right">DPP Nilai Lain</th>
                  <th className="border border-garis-kuat p-2 text-right">PPN</th>
                </tr>
              </thead>
              <tbody>
                {printFaktur.items.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="border border-garis-kuat p-2">{idx + 1}</td>
                    <td className="border border-garis-kuat p-2">
                      {item.nama} ({item.kuantitas} × {formatRupiah(item.hargaSatuan)})
                    </td>
                    <td className="border border-garis-kuat p-2 text-right">
                      {formatRupiah(item.dpp)}
                    </td>
                    <td className="border border-garis-kuat p-2 text-right">
                      {formatRupiah(item.dppNilaiLain)}
                    </td>
                    <td className="border border-garis-kuat p-2 text-right font-semibold">
                      {formatRupiah(item.ppn)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-meja font-bold">
                <tr>
                  <td colSpan={2} className="border border-garis-kuat p-2 text-right">
                    TOTAL
                  </td>
                  <td className="border border-garis-kuat p-2 text-right">
                    {formatRupiah(printFaktur.totalDpp)}
                  </td>
                  <td className="border border-garis-kuat p-2 text-right">
                    {formatRupiah(printFaktur.totalDppNilaiLain)}
                  </td>
                  <td className="border border-garis-kuat p-2 text-right">
                    {formatRupiah(printFaktur.totalPpn)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
};
