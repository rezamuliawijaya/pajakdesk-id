import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HardDrive,
  Upload,
} from 'lucide-react';
import type { ArchiveDoc, TaxProfile } from '../types/tax';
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
import {
  exportToExcel,
  formatBytes,
  formatDateId,
  slugifyFilename,
} from '../utils/formatters';

interface ArsipModuleProps {
  documents: ArchiveDoc[];
  profileId: string;
  profiles: TaxProfile[];
  onAdd: (doc: ArchiveDoc) => void;
  onDelete: (id: string) => void;
  onClearAll?: () => void;
}

const KATEGORI_OPTIONS = [
  'SPT',
  'Faktur Pajak',
  'Bukti Potong',
  'Kode Billing',
  'Bukti Bayar',
  'Laporan Keuangan',
  'Lainnya',
] as const;

type KategoriTone = 'slate' | 'emerald' | 'blue' | 'amber' | 'rose' | 'violet' | 'cyan';

const KATEGORI_TONE: Record<string, KategoriTone> = {
  SPT: 'emerald',
  'Faktur Pajak': 'blue',
  'Bukti Potong': 'violet',
  'Kode Billing': 'cyan',
  'Bukti Bayar': 'amber',
  'Laporan Keuangan': 'rose',
  Lainnya: 'slate',
};

const MIME_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/json': 'json',
  'application/zip': 'zip',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
};

const MIME_LABEL: Record<string, string> = {
  'application/pdf': 'PDF',
  'image/png': 'PNG',
  'image/jpeg': 'JPEG',
  'image/webp': 'WEBP',
  'image/gif': 'GIF',
  'text/plain': 'TXT',
  'text/csv': 'CSV',
  'application/json': 'JSON',
  'application/zip': 'ZIP',
};

/** Batas ukuran berkas yang masih disimpan sebagai Data URL di localStorage. */
const MAX_DATA_URL_BYTES = 1_500_000;

interface FileMeta {
  nama: string;
  ukuran: number;
  tipe: string;
  dataUrl?: string;
}

const ALL_WP = '__aktif__';

function stripExtension(name: string): string {
  return name.replace(/\.[a-zA-Z0-9]{1,6}$/, '');
}

function tipeLabel(tipe: string): string {
  if (MIME_LABEL[tipe]) return MIME_LABEL[tipe];
  const ext = MIME_EXT[tipe];
  if (ext) return ext.toUpperCase();
  return tipe || 'Berkas';
}

function buildDownloadName(doc: ArchiveDoc): string {
  const base = slugifyFilename(stripExtension(doc.nama)) || 'dokumen';
  const ext = MIME_EXT[doc.tipe] ?? doc.nama.match(/\.([a-zA-Z0-9]{1,6})$/)?.[1] ?? 'bin';
  return `${base}.${ext}`;
}

/** Ubah Data URL (base64 maupun teks) menjadi Blob agar dapat diunduh utuh. */
function dataUrlToBlob(dataUrl: string): Blob | null {
  const match = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(dataUrl);
  if (!match) return null;
  const mime = match[1] || 'application/octet-stream';
  const isBase64 = Boolean(match[2]);
  const payload = match[3];
  if (isBase64) {
    try {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: mime });
    } catch {
      return null;
    }
  }
  try {
    return new Blob([decodeURIComponent(payload)], { type: mime });
  } catch {
    return null;
  }
}

export const ArsipModule: React.FC<ArsipModuleProps> = (props) => {
  const { documents, profileId, profiles, onAdd, onDelete, onClearAll } = props;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [namaDokumen, setNamaDokumen] = useState('');
  const [kategori, setKategori] = useState<string>(KATEGORI_OPTIONS[0]);
  const [catatan, setCatatan] = useState('');
  const [fileMeta, setFileMeta] = useState<FileMeta | null>(null);
  const [fileWarning, setFileWarning] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [filterKategori, setFilterKategori] = useState<string>('SEMUA');
  const [filterWp, setFilterWp] = useState<string>(ALL_WP);

  const effectiveProfileId = filterWp === ALL_WP ? profileId : filterWp;

  const wpName =
    profiles.find((p) => p.id === effectiveProfileId)?.nama ?? 'Wajib Pajak';

  const scopeDocs = useMemo(
    () => documents.filter((d) => d.profileId === effectiveProfileId),
    [documents, effectiveProfileId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopeDocs
      .filter((d) => (filterKategori === 'SEMUA' ? true : d.kategori === filterKategori))
      .filter((d) =>
        q ? `${d.nama} ${d.catatan ?? ''}`.toLowerCase().includes(q) : true
      )
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [scopeDocs, filterKategori, search]);

  const totalUkuran = useMemo(
    () => scopeDocs.reduce((sum, d) => sum + (Number.isFinite(d.ukuran) ? d.ukuran : 0), 0),
    [scopeDocs]
  );

  const metadataOnlyCount = useMemo(
    () => scopeDocs.filter((d) => !d.dataUrl).length,
    [scopeDocs]
  );

  const kategoriCount = useMemo(() => {
    const counts = new Map<string, number>();
    scopeDocs.forEach((d) => {
      counts.set(d.kategori, (counts.get(d.kategori) ?? 0) + 1);
    });
    return KATEGORI_OPTIONS.filter((k) => (counts.get(k) ?? 0) > 0).map((k) => ({
      kategori: k,
      jumlah: counts.get(k) ?? 0,
    }));
  }, [scopeDocs]);

  const resetForm = () => {
    setNamaDokumen('');
    setKategori(KATEGORI_OPTIONS[0]);
    setCatatan('');
    setFileMeta(null);
    setFileWarning(null);
    setFormError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const tipe = file.type || 'application/octet-stream';
    setFormError(null);
    setFileWarning(null);
    setFileMeta({ nama: file.name, ukuran: file.size, tipe });
    if (!namaDokumen.trim()) {
      setNamaDokumen(stripExtension(file.name));
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (file.size <= MAX_DATA_URL_BYTES && result) {
        setFileMeta({ nama: file.name, ukuran: file.size, tipe, dataUrl: result });
        setFileWarning(null);
      } else {
        setFileMeta({ nama: file.name, ukuran: file.size, tipe });
        setFileWarning(
          `Berkas berukuran ${formatBytes(file.size)} melebihi batas 1,5 MB untuk penyimpanan Data URL di localStorage. Hanya metadata dokumen yang akan dicatat; unduh dan simpan berkas aslinya secara terpisah.`
        );
      }
    };
    reader.onerror = () => {
      setFormError('Gagal membaca berkas. Silakan coba pilih ulang.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileMeta) {
      setFormError('Pilih berkas yang akan diarsipkan terlebih dahulu.');
      return;
    }
    const nama =
      namaDokumen.trim() || stripExtension(fileMeta.nama) || 'Dokumen tanpa nama';
    const doc: ArchiveDoc = {
      id: `doc-${Date.now()}`,
      profileId,
      createdAt: new Date().toISOString(),
      nama,
      kategori,
      ukuran: fileMeta.ukuran,
      tipe: fileMeta.tipe,
      ...(fileMeta.dataUrl ? { dataUrl: fileMeta.dataUrl } : {}),
      ...(catatan.trim() ? { catatan: catatan.trim() } : {}),
    };
    onAdd(doc);
    resetForm();
  };

  const handleDownload = (doc: ArchiveDoc) => {
    if (!doc.dataUrl) return;
    const filename = buildDownloadName(doc);
    const blob = dataUrlToBlob(doc.dataUrl);
    if (!blob) {
      const anchor = document.createElement('a');
      anchor.href = doc.dataUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      return;
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    const rows = filtered.map((d) => ({
      Nama: d.nama,
      Kategori: d.kategori,
      'Ukuran (bytes)': d.ukuran,
      Tipe: d.tipe,
      Tanggal: formatDateId(d.createdAt),
      Catatan: d.catatan ?? '',
    }));
    exportToExcel(
      rows,
      'Arsip Dokumen',
      `Arsip_Dokumen_${slugifyFilename(wpName) || 'WP'}.xlsx`
    );
  };

  return (
    <div className="space-y-6">
      <InfoBanner tone="amber" title="Penyimpanan lokal di browser" icon={<HardDrive className="h-5 w-5" />}>
        Arsip dokumen disimpan pada <strong>localStorage</strong> browser, bukan dikirim ke server
        mana pun. Kuota localStorage umumnya hanya sekitar <strong>±5 MB</strong> per domain, sehingga
        hanya berkas kecil (≤ 1,5 MB) yang ikut tersimpan sebagai Data URL. Untuk berkas besar
        (scan SPT, bukti bayar, laporan keuangan), simpan salinan aslinya di komputer atau
        penyimpanan awan Anda dan gunakan modul ini sebagai pencatat metadata saja.
      </InfoBanner>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Jumlah Dokumen"
          value={String(scopeDocs.length)}
          sub={`Milik ${wpName}`}
          icon={<FolderOpen className="h-4 w-4" />}
          iconClass="bg-meja text-tinta-lemah"
        />
        <StatCard
          label="Total Ukuran"
          value={formatBytes(totalUkuran)}
          sub={`Rata-rata ${scopeDocs.length > 0 ? formatBytes(Math.round(totalUkuran / scopeDocs.length)) : '0 B'} per dokumen`}
          icon={<HardDrive className="h-4 w-4" />}
          iconClass="bg-tinta-biru/10 text-tinta-biru"
        />
        <StatCard
          label="Metadata Saja"
          value={String(metadataOnlyCount)}
          sub="Berkas > 1,5 MB tanpa Data URL"
          accent="text-awas"
          icon={<AlertTriangle className="h-4 w-4" />}
          iconClass="bg-awas-lembut text-awas"
        />
      </div>

      {kategoriCount.length > 0 && (
        <div className="rounded-2xl border border-garis bg-field p-5 shadow-2xs">
          <span className="text-xs font-semibold text-tinta-lemah uppercase">
            Jumlah per Kategori
          </span>
          <div className="mt-3 flex flex-wrap gap-2">
            {kategoriCount.map((k) => (
              <Badge key={k.kategori} tone={KATEGORI_TONE[k.kategori] ?? 'slate'}>
                {k.kategori}: {k.jumlah}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <PageGrid>
        <form onSubmit={handleSubmit} className="xl:col-span-5">
          <Card
            title="Unggah / Catat Dokumen"
            subtitle="Berkas disimpan lokal di browser (localStorage), tidak dikirim ke server."
            icon={<Upload className="h-5 w-5 text-tinta-lemah" />}
          >
            <div className="space-y-3.5">
              {formError && <ErrorBanner message={formError} />}

              <Field label="Berkas" hint="PDF, gambar, atau dokumen lain">
                <input
                  ref={fileInputRef}
                  id="arsip-file-input"
                  type="file"
                  className="sr-only"
                  onChange={handleFileChange}
                />
                <label
                  htmlFor="arsip-file-input"
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-garis-kuat bg-meja px-3 py-3 text-sm transition hover:border-garis-kuat hover:bg-meja"
                >
                  <span className="flex items-center gap-2 text-tinta-lemah">
                    <Upload className="h-4 w-4 text-tinta-lemah" />
                    {fileMeta ? 'Ganti berkas' : 'Pilih berkas dari perangkat'}
                  </span>
                  <span className={`${btnSecondary} shrink-0`}>Telusuri</span>
                </label>
              </Field>

              {fileMeta && (
                <div className="rounded-xl border border-garis bg-field px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 font-medium text-tinta">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-tinta-lemah" />
                    <span className="truncate">{fileMeta.nama}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-tinta-lemah">
                    <span>{formatBytes(fileMeta.ukuran)}</span>
                    <span>•</span>
                    <span>{tipeLabel(fileMeta.tipe)}</span>
                    {fileMeta.dataUrl ? (
                      <Badge tone="emerald" className="ml-auto">
                        <CheckCircle2 className="h-3 w-3" />
                        Tersimpan
                      </Badge>
                    ) : (
                      <Badge tone="slate" className="ml-auto">
                        Metadata
                      </Badge>
                    )}
                  </div>
                </div>
              )}

              {fileWarning && (
                <InfoBanner
                  tone="amber"
                  title="Berkas terlalu besar"
                  icon={<AlertTriangle className="h-4 w-4" />}
                >
                  {fileWarning}
                </InfoBanner>
              )}

              <Field label="Nama Dokumen">
                <input
                  type="text"
                  value={namaDokumen}
                  onChange={(e) => setNamaDokumen(e.target.value)}
                  placeholder="Terisi otomatis dari nama berkas"
                  className={inputClass}
                />
              </Field>

              <Field label="Kategori">
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  className={`${inputClass} bg-field`}
                >
                  {KATEGORI_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Catatan" hint="Opsional">
                <textarea
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  rows={3}
                  placeholder="Deskripsi singkat, nomor bukti, atau keterangan lain"
                  className={`${inputClass} resize-y`}
                />
              </Field>

              <div className="flex items-center gap-2">
                <button type="submit" className={`${btnPrimary} flex-1`}>
                  <Upload className="h-4 w-4" />
                  Simpan ke Arsip
                </button>
                <button type="button" onClick={resetForm} className={btnSecondary}>
                  Batal
                </button>
              </div>

              <p className="text-[11px] leading-relaxed text-tinta-lemah">
                Berkas dibaca sebagai Data URL dan disimpan di browser Anda. Aplikasi ini tidak
                memiliki server, sehingga dokumen tetap berada di perangkat ini.
              </p>
            </div>
          </Card>
        </form>

        <div className="space-y-6 xl:col-span-7">
          <Card
            title="Daftar Arsip Dokumen"
            subtitle={`${filtered.length} dari ${scopeDocs.length} dokumen — ${wpName}`}
            icon={<FolderOpen className="h-5 w-5 text-tinta-lemah" />}
            actions={
              <>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama / catatan..."
                  className="w-40 rounded-lg border border-garis-kuat px-2.5 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                />
                <select
                  value={filterKategori}
                  onChange={(e) => setFilterKategori(e.target.value)}
                  className="rounded-lg border border-garis-kuat bg-field px-2.5 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                >
                  <option value="SEMUA">Semua kategori</option>
                  {KATEGORI_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {profiles.length > 1 && (
                  <select
                    value={filterWp}
                    onChange={(e) => setFilterWp(e.target.value)}
                    className="rounded-lg border border-garis-kuat bg-field px-2.5 py-1.5 text-xs focus:border-kuningan focus:outline-none"
                    title="Filter wajib pajak"
                  >
                    <option value={ALL_WP}>
                      WP Aktif — {profiles.find((p) => p.id === profileId)?.nama ?? 'Wajib Pajak'}
                    </option>
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={filtered.length === 0}
                  className={`${btnSecondary} disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <FileSpreadsheet className="h-4 w-4 text-aman" />
                  Ekspor Excel
                </button>
                {onClearAll && documents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Hapus SEMUA dokumen arsip untuk WP ini?')) onClearAll();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[10px] border border-bahaya/30 bg-bahaya-lembut px-3 py-1.5 text-xs font-semibold text-bahaya transition hover:bg-bahaya/10"
                  >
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
                    <th className={thClass}>Nama Dokumen</th>
                    <th className={thClass}>Kategori</th>
                    <th className={thRightClass}>Ukuran</th>
                    <th className={thClass}>Tipe</th>
                    <th className={thClass}>Tanggal</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {filtered.length === 0 ? (
                    <EmptyRow
                      colSpan={6}
                      message="Belum ada dokumen pada arsip. Unggah berkas atau catat metadata di panel kiri."
                    />
                  ) : (
                    filtered.map((doc) => (
                      <tr key={doc.id} className="align-top hover:bg-meja">
                        <td className="py-3 pr-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-tinta">{doc.nama}</span>
                            {!doc.dataUrl && <Badge tone="slate">Metadata</Badge>}
                          </div>
                          {doc.catatan && (
                            <p className="mt-0.5 text-[11px] text-tinta-lemah">{doc.catatan}</p>
                          )}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge tone={KATEGORI_TONE[doc.kategori] ?? 'slate'}>
                            {doc.kategori}
                          </Badge>
                        </td>
                        <td className="py-3 pr-3 text-right font-medium text-tinta">
                          {formatBytes(doc.ukuran)}
                        </td>
                        <td className="py-3 pr-3">
                          <span className="font-mono text-[11px] text-tinta-lemah" title={doc.tipe}>
                            {tipeLabel(doc.tipe)}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-tinta">
                          {formatDateId(doc.createdAt)}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            disabled={!doc.dataUrl}
                            className={`${btnGhost} mr-1 disabled:cursor-not-allowed disabled:opacity-40`}
                            title={
                              doc.dataUrl
                                ? 'Unduh berkas'
                                : 'Data berkas tidak tersimpan (melebihi 1,5 MB)'
                            }
                          >
                            <Download className="h-3.5 w-3.5" />
                            Unduh
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(doc.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-bahaya/30 px-2.5 py-1.5 text-xs font-semibold text-bahaya transition hover:bg-bahaya-lembut"
                            title="Hapus dari arsip"
                          >
                            Hapus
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
    </div>
  );
};
