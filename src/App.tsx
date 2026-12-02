import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Layout } from './components/Layout';
import type {
  AppData,
  AppSettings,
  ArchiveDoc,
  AuditEntry,
  BillingRecord,
  BillingStatus,
  FakturRecord,
  NavTab,
  Pph21Record,
  PphBadanYearData,
  PotputRecord,
  TaxProfile,
  UmkmData,
} from './types/tax';
import { useHistory } from './hooks/useHistory';
import { downloadBlob } from './utils/formatters';
import { calculatePpnSpt } from './utils/tax/ppn';
import {
  loadAppData,
  parseBackupJson,
  resetAppData,
  saveAppData,
} from './utils/storage';

// Modul dimuat lambat (lazy) — hanya diunduh saat tab terkait dibuka.
const DashboardModule = lazy(() =>
  import('./components/DashboardModule').then((m) => ({ default: m.DashboardModule }))
);
const Pph21Module = lazy(() =>
  import('./components/Pph21Module').then((m) => ({ default: m.Pph21Module }))
);
const PotputModule = lazy(() =>
  import('./components/PotputModule').then((m) => ({ default: m.PotputModule }))
);
const PpnModule = lazy(() =>
  import('./components/PpnModule').then((m) => ({ default: m.PpnModule }))
);
const PphBadanModule = lazy(() =>
  import('./components/PphBadanModule').then((m) => ({ default: m.PphBadanModule }))
);
const UmkmModule = lazy(() =>
  import('./components/UmkmModule').then((m) => ({ default: m.UmkmModule }))
);
const BillingModule = lazy(() =>
  import('./components/BillingModule').then((m) => ({ default: m.BillingModule }))
);
const KalenderModule = lazy(() =>
  import('./components/KalenderModule').then((m) => ({ default: m.KalenderModule }))
);
const KalkulatorModule = lazy(() =>
  import('./components/KalkulatorModule').then((m) => ({ default: m.KalkulatorModule }))
);
const ArsipModule = lazy(() =>
  import('./components/ArsipModule').then((m) => ({ default: m.ArsipModule }))
);
const ProfilModule = lazy(() =>
  import('./components/ProfilModule').then((m) => ({ default: m.ProfilModule }))
);
const SettingsModule = lazy(() =>
  import('./components/SettingsModule').then((m) => ({ default: m.SettingsModule }))
);

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

const SAVE_DEBOUNCE_MS = 500;

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [toast, setToast] = useState<ToastState | null>(null);
  const [dark, setDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('pajakdesk_theme');
      if (saved) return saved === 'dark';
    } catch {
      // abaiakan
    }
    try {
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const { undo, redo, flush } = useHistory(data);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('pajakdesk_theme', dark ? 'dark' : 'light');
    } catch {
      // abaiakan
    }
  }, [dark]);

  // Simpan otomatis ter-debounce. Bila kuota penyimpanan gagal, munculkan peringatan.
  useEffect(() => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      if (saveAppData(data)) {
        setLastSavedAt(new Date().toISOString());
        setStorageWarning(false);
      } else {
        setStorageWarning(true);
      }
    }, SAVE_DEBOUNCE_MS);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [data]);

  // Bersihkan timer saat komponen dilepas.
  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    },
    []
  );

  const handleUndo = () => {
    const prev = undo();
    if (!prev) return;
    setData(prev);
    showToast('success', 'Perubahan dibatalkan (undo).');
  };

  const handleRedo = () => {
    const next = redo();
    if (!next) return;
    setData(next);
    showToast('success', 'Perubahan dikembalikan (redo).');
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ type, message });
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  const activeProfile =
    data.profiles.find((p) => p.id === data.settings.activeProfileId) ?? data.profiles[0];

  const searchIndex = useMemo(() => {
    const items: { id: string; label: string; sub: string; tab: NavTab }[] = [];
    data.pph21Records.forEach((r) =>
      items.push({ id: r.id, label: r.namaPenerima, sub: `PPh 21 • ${r.masaPajak} ${r.tahun}`, tab: 'pph21' })
    );
    data.potputRecords.forEach((r) =>
      items.push({ id: r.id, label: r.lawanTransaksi, sub: `${r.pasal} • ${r.nomorBukti}`, tab: 'potput' })
    );
    data.fakturRecords.forEach((f) =>
      items.push({ id: f.id, label: f.namaPembeli, sub: `Faktur ${f.nomorFaktur}`, tab: 'ppn' })
    );
    data.billingRecords.forEach((b) =>
      items.push({ id: b.id, label: b.kodeBilling, sub: b.uraian, tab: 'billing' })
    );
    return items;
  }, [data]);

  const moduleCounts = useMemo(
    () => ({
      pph21: data.pph21Records.filter((r) => r.profileId === activeProfile?.id).length,
      potput: data.potputRecords.filter((r) => r.profileId === activeProfile?.id).length,
      ppn: data.fakturRecords.filter((f) => f.profileId === activeProfile?.id).length,
      billing: data.billingRecords.filter((b) => b.profileId === activeProfile?.id).length,
      arsip: data.documents.filter((d) => d.profileId === activeProfile?.id).length,
    }),
    [data, activeProfile]
  );

  const billingTotals = useMemo(() => {
    const pph21 = data.pph21Records
      .filter((r) => r.profileId === activeProfile?.id)
      .reduce((s, r) => s + r.pph21Terutang, 0);
    const potput = data.potputRecords
      .filter((r) => r.profileId === activeProfile?.id)
      .reduce((s, r) => s + r.pphDipotong, 0);
    const ppn = calculatePpnSpt({
      profileId: activeProfile?.id ?? '',
      tahun: data.settings.tahunPajakAktif,
      masaPajak: data.settings.masaPajakAktif,
      fakturRecords: data.fakturRecords,
    }).ppnKurangLebihBayar;
    return { pph21, potput, ppn };
  }, [data, activeProfile]);

  /* ----------------------------- Backup / restore ---------------------------- */

  const handleBackupJson = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadBlob(
      JSON.stringify(data, null, 2),
      `PajakDeskID_Backup_${dateStamp}.json`,
      'application/json;charset=utf-8'
    );
    setLastBackupAt(new Date().toISOString());
    showToast('success', 'Backup JSON berhasil diunduh.');
  };

  const handleRestoreJson = async (file: File) => {
    try {
      const text = await file.text();
      const restored = parseBackupJson(text);
      flush();
      setData(restored);
      showToast('success', 'Data berhasil dipulihkan dari file backup JSON.');
      pushAudit('restore', 'Sistem', 'Pulihkan dari backup JSON');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal membaca file backup JSON.'
      );
    }
  };

  const handleResetData = () => {
    const confirmed = window.confirm(
      'Reset seluruh data ke contoh awal (seed data)? Perubahan yang belum di-backup akan hilang.'
    );
    if (!confirmed) return;
    flush();
    setData(resetAppData());
    showToast('success', 'Data berhasil direset ke data awal.');
    pushAudit('reset', 'Sistem', 'Reset ke data awal');
  };

  /* --------------------------------- Profil --------------------------------- */

  const handleSelectProfile = (id: string) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, activeProfileId: id } }));
    showToast('success', 'Wajib pajak aktif diperbarui.');
  };

  const handleSaveProfile = (profile: TaxProfile) => {
    setData((prev) => {
      const exists = prev.profiles.some((p) => p.id === profile.id);
      return {
        ...prev,
        profiles: exists
          ? prev.profiles.map((p) => (p.id === profile.id ? profile : p))
          : [...prev.profiles, profile],
        settings: prev.settings.activeProfileId
          ? prev.settings
          : { ...prev.settings, activeProfileId: profile.id },
      };
    });
    showToast('success', `Profil ${profile.nama} disimpan.`);
    pushAudit('ubah', 'Profil', `Simpan profil ${profile.nama}`);
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    showToast('success', 'Pengaturan aplikasi disimpan.');
    pushAudit('ubah', 'Pengaturan', 'Perbarui pengaturan aplikasi');
  };

  const pushAudit = (
    action: AuditEntry['action'],
    modul: string,
    detail: string
  ) => {
    setData((prev) => ({
      ...prev,
      auditLog: [
        { id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), action, modul, detail },
        ...(prev.auditLog ?? []),
      ].slice(0, 200),
    }));
  };

  const handleDeleteProfile = (id: string) => {
    setData((prev) => {
      if (prev.profiles.length <= 1) return prev;
      const profiles = prev.profiles.filter((p) => p.id !== id);
      return {
        ...prev,
        profiles,
        settings: {
          ...prev.settings,
          activeProfileId:
            prev.settings.activeProfileId === id ? profiles[0].id : prev.settings.activeProfileId,
        },
      };
    });
    showToast('success', 'Profil wajib pajak dihapus.');
  };

  /* --------------------------------- PPh 21 --------------------------------- */

  const handleAddPph21 = (record: Pph21Record) => {
    setData((prev) => ({ ...prev, pph21Records: [record, ...prev.pph21Records] }));
    showToast('success', `Pemotongan PPh 21 ${record.namaPenerima} disimpan.`);
    pushAudit('tambah', 'PPh 21', `Pemotongan ${record.namaPenerima}`);
  };

  const handleDeletePph21 = (id: string) => {
    setData((prev) => ({
      ...prev,
      pph21Records: prev.pph21Records.filter((r) => r.id !== id),
    }));
    pushAudit('hapus', 'PPh 21', `Hapus bukti potong ${id}`);
  };

  const handleClearAllPph21 = () => {
    setData((prev) => ({
      ...prev,
      pph21Records: prev.pph21Records.filter((r) => r.profileId !== activeProfile?.id),
    }));
    showToast('success', 'Semua bukti potong PPh 21 dibersihkan.');
    pushAudit('hapus-semua', 'PPh 21', 'Semua data WP aktif');
  };

  /* ------------------------------ Potput Unifikasi --------------------------- */

  const handleAddPotput = (record: PotputRecord) => {
    setData((prev) => ({ ...prev, potputRecords: [record, ...prev.potputRecords] }));
    showToast('success', `Bukti potong ${record.nomorBukti} disimpan.`);
    pushAudit('tambah', 'Potput', `Bukti potong ${record.nomorBukti}`);
  };

  const handleDeletePotput = (id: string) => {
    setData((prev) => ({
      ...prev,
      potputRecords: prev.potputRecords.filter((r) => r.id !== id),
    }));
    pushAudit('hapus', 'Potput', `Hapus bukti potong ${id}`);
  };

  const handleClearAllPotput = () => {
    setData((prev) => ({
      ...prev,
      potputRecords: prev.potputRecords.filter((r) => r.profileId !== activeProfile?.id),
    }));
    showToast('success', 'Semua bukti potong unifikasi dibersihkan.');
    pushAudit('hapus-semua', 'Potput', 'Semua data WP aktif');
  };

  /* ----------------------------------- PPN ---------------------------------- */

  const handleAddFaktur = (record: FakturRecord) => {
    setData((prev) => ({ ...prev, fakturRecords: [record, ...prev.fakturRecords] }));
    showToast('success', `Faktur pajak ${record.nomorFaktur} disimpan.`);
    pushAudit('tambah', 'PPN', `Faktur ${record.nomorFaktur}`);
  };

  const handleDeleteFaktur = (id: string) => {
    setData((prev) => ({
      ...prev,
      fakturRecords: prev.fakturRecords.filter((f) => f.id !== id),
    }));
    pushAudit('hapus', 'PPN', `Hapus faktur ${id}`);
  };

  const handleClearAllFaktur = () => {
    setData((prev) => ({
      ...prev,
      fakturRecords: prev.fakturRecords.filter((f) => f.profileId !== activeProfile?.id),
    }));
    showToast('success', 'Semua faktur pajak dibersihkan.');
    pushAudit('hapus-semua', 'PPN', 'Semua data WP aktif');
  };

  const handleToggleKredit = (id: string) => {
    setData((prev) => ({
      ...prev,
      fakturRecords: prev.fakturRecords.map((f) =>
        f.id === id ? { ...f, dapatDikreditkan: !f.dapatDikreditkan } : f
      ),
    }));
    pushAudit('ubah', 'PPN', `Ubah status kredit faktur ${id}`);
  };

  /* -------------------------------- PPh Badan -------------------------------- */

  const handleSavePphBadan = (year: PphBadanYearData) => {
    setData((prev) => {
      const exists = prev.pphBadanYears.some((y) => y.id === year.id);
      return {
        ...prev,
        pphBadanYears: exists
          ? prev.pphBadanYears.map((y) => (y.id === year.id ? year : y))
          : [...prev.pphBadanYears, year],
      };
    });
    showToast('success', `Data PPh Badan tahun ${year.tahun} disimpan.`);
  };

  const handleDeletePphBadan = (id: string) => {
    setData((prev) => ({
      ...prev,
      pphBadanYears: prev.pphBadanYears.filter((y) => y.id !== id),
    }));
  };

  /* ----------------------------------- UMKM --------------------------------- */

  const handleSaveUmkm = (umkm: UmkmData) => {
    setData((prev) => {
      const exists = prev.umkmList.some((u) => u.id === umkm.id);
      return {
        ...prev,
        umkmList: exists
          ? prev.umkmList.map((u) => (u.id === umkm.id ? umkm : u))
          : [...prev.umkmList, umkm],
      };
    });
  };

  /* --------------------------------- e-Billing ------------------------------- */

  const handleAddBilling = (record: BillingRecord) => {
    setData((prev) => ({ ...prev, billingRecords: [record, ...prev.billingRecords] }));
    showToast('success', `Kode billing ${record.kodeBilling} dibuat.`);
    pushAudit('tambah', 'e-Billing', `Kode billing ${record.kodeBilling}`);
  };

  const handleDeleteBilling = (id: string) => {
    setData((prev) => ({
      ...prev,
      billingRecords: prev.billingRecords.filter((b) => b.id !== id),
    }));
    pushAudit('hapus', 'e-Billing', `Hapus kode billing ${id}`);
  };

  const handleClearAllBilling = () => {
    setData((prev) => ({
      ...prev,
      billingRecords: prev.billingRecords.filter((b) => b.profileId !== activeProfile?.id),
    }));
    showToast('success', 'Semua kode billing dibersihkan.');
    pushAudit('hapus-semua', 'e-Billing', 'Semua data WP aktif');
  };

  const handleUpdateBillingStatus = (id: string, status: BillingStatus) => {
    setData((prev) => ({
      ...prev,
      billingRecords: prev.billingRecords.map((b) => (b.id === id ? { ...b, status } : b)),
    }));
  };

  const handleUpdateNtpn = (id: string, ntpn: string) => {
    setData((prev) => ({
      ...prev,
      billingRecords: prev.billingRecords.map((b) => (b.id === id ? { ...b, ntpn } : b)),
    }));
    pushAudit('ubah', 'e-Billing', `Perbarui NTPN ${id}`);
  };

  /* ---------------------------------- Arsip --------------------------------- */

  const handleAddDocument = (doc: ArchiveDoc) => {
    setData((prev) => ({ ...prev, documents: [doc, ...prev.documents] }));
    showToast('success', `Dokumen ${doc.nama} diarsipkan.`);
  };

  const handleDeleteDocument = (id: string) => {
    setData((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
    }));
    pushAudit('hapus', 'Arsip', `Hapus dokumen ${id}`);
  };

  const handleClearAllDocuments = () => {
    setData((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.profileId !== activeProfile?.id),
    }));
    showToast('success', 'Semua dokumen arsip dibersihkan.');
  };

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackupJson={handleBackupJson}
      onRestoreJson={handleRestoreJson}
      onResetData={handleResetData}
      profiles={data.profiles}
      activeProfileId={activeProfile?.id ?? ''}
      onSelectProfile={handleSelectProfile}
      dark={dark}
      onToggleDark={() => setDark((v) => !v)}
      onUndo={handleUndo}
      onRedo={handleRedo}
      searchIndex={searchIndex}
      moduleCounts={moduleCounts}
      lastSavedAt={lastSavedAt}
      lastBackupAt={lastBackupAt}
    >
      {toast && (
        <div
          className={`no-print fixed right-5 bottom-5 z-50 rounded-xl px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}

      {storageWarning && (
        <div className="no-print mb-4 flex items-start gap-2 rounded-xl border border-awas/40 bg-awas-lembut px-4 py-3 text-xs text-tinta">
          <span className="shrink-0">⚠️</span>
          <span>
            Ruang penyimpanan browser hampir atau sudah penuh — perubahan terbaru mungkin tidak
            tersimpan. Lakukan backup sekarang dan pertimbangkan mengurangi jumlah data.
          </span>
        </div>
      )}

      <Suspense
        fallback={
          <div className="flex items-center justify-center py-20 text-sm text-tinta-lemah">
            Memuat modul…
          </div>
        }
      >
        {activeTab === 'dashboard' && (
          <DashboardModule
            data={data}
            profile={activeProfile}
            onNavigate={setActiveTab}
            onUpdateSettings={handleUpdateSettings}
          />
        )}
        {activeTab === 'profil' && (
          <ProfilModule
            profiles={data.profiles}
            activeProfileId={activeProfile?.id ?? ''}
            onSelectProfile={handleSelectProfile}
            onSaveProfile={handleSaveProfile}
            onDeleteProfile={handleDeleteProfile}
          />
        )}
        {activeTab === 'pph21' && (
          <Pph21Module
            records={data.pph21Records}
            profileId={activeProfile?.id ?? ''}
            tahun={data.settings.tahunPajakAktif}
            masaPajak={data.settings.masaPajakAktif}
            onAdd={handleAddPph21}
            onDelete={handleDeletePph21}
            onClearAll={handleClearAllPph21}
          />
        )}
        {activeTab === 'potput' && (
          <PotputModule
            records={data.potputRecords}
            profileId={activeProfile?.id ?? ''}
            onAdd={handleAddPotput}
            onDelete={handleDeletePotput}
            onClearAll={handleClearAllPotput}
          />
        )}
        {activeTab === 'ppn' && (
          <PpnModule
            records={data.fakturRecords}
            profileId={activeProfile?.id ?? ''}
            tahun={data.settings.tahunPajakAktif}
            masaPajak={data.settings.masaPajakAktif}
            tarifPpn={data.settings.tarifPpn}
            onAdd={handleAddFaktur}
            onDelete={handleDeleteFaktur}
            onToggleKredit={handleToggleKredit}
            onClearAll={handleClearAllFaktur}
          />
        )}
        {activeTab === 'pphBadan' && (
          <PphBadanModule
            years={data.pphBadanYears}
            profiles={data.profiles}
            profileId={activeProfile?.id ?? ''}
            tarifPphBadan={data.settings.tarifPphBadan}
            onSave={handleSavePphBadan}
            onDelete={handleDeletePphBadan}
          />
        )}
        {activeTab === 'umkm' && (
          <UmkmModule
            umkmList={data.umkmList}
            profileId={activeProfile?.id ?? ''}
            onSave={handleSaveUmkm}
          />
        )}
        {activeTab === 'billing' && (
          <BillingModule
            records={data.billingRecords}
            profileId={activeProfile?.id ?? ''}
            onAdd={handleAddBilling}
            onDelete={handleDeleteBilling}
            onUpdateStatus={handleUpdateBillingStatus}
            ppnKurangBayar={billingTotals.ppn}
            totalPph21={billingTotals.pph21}
            totalPotput={billingTotals.potput}
            onUpdateNtpn={handleUpdateNtpn}
            onClearAll={handleClearAllBilling}
          />
        )}
        {activeTab === 'kalender' && (
          <KalenderModule
            tahun={data.settings.tahunPajakAktif}
            leadDays={data.settings.reminderLeadDays}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'kalkulator' && <KalkulatorModule settings={data.settings} />}
        {activeTab === 'arsip' && (
          <ArsipModule
            documents={data.documents}
            profileId={activeProfile?.id ?? ''}
            profiles={data.profiles}
            onAdd={handleAddDocument}
            onDelete={handleDeleteDocument}
            onClearAll={handleClearAllDocuments}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsModule
            settings={data.settings}
            dataVersion={data.version}
            data={data}
            auditLog={data.auditLog}
            onUpdateSettings={handleUpdateSettings}
          />
        )}
      </Suspense>
    </Layout>
  );
}

export default App;
