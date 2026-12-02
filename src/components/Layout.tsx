import React, { useRef, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  FileCode2,
  Store,
  ReceiptText,
  Download,
  Upload,
  RotateCcw,
  Menu,
  X,
  ShieldCheck,
  Building2,
  Landmark,
  CalendarClock,
  Calculator,
  FolderOpen,
  FileSpreadsheet,
  ChevronDown,
  Settings2,
  Sun,
  Moon,
  Search,
  Undo2,
} from 'lucide-react';
import type { NavTab, TaxProfile } from '../types/tax';
import { BRAND } from '../config/brand';

interface LayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onBackupJson: () => void;
  onRestoreJson: (file: File) => void;
  onResetData: () => void;
  profiles: TaxProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  dark: boolean;
  onToggleDark: () => void;
  onUndo: () => void;
  onRedo: () => void;
  searchIndex?: { id: string; label: string; sub: string; tab: NavTab }[];
  moduleCounts?: Partial<Record<NavTab, number>>;
  lastSavedAt?: string | null;
  lastBackupAt?: string | null;
  children: React.ReactNode;
}

interface NavItem {
  id: NavTab;
  label: string;
  sub: string;
  icon: React.ElementType;
}

const NAV_GROUPS: { group: string; items: NavItem[] }[] = [
  {
    group: 'Ringkasan',
    items: [
      { id: 'dashboard', label: 'Dashboard', sub: 'Ikhtisar & kepatuhan', icon: LayoutDashboard },
    ],
  },
  {
    group: 'Pajak Penghasilan',
    items: [
      { id: 'pph21', label: 'PPh 21 / 26', sub: 'TER, Pasal 17, pesangon', icon: Users },
      { id: 'potput', label: 'Potput Unifikasi', sub: 'PPh 23, 26, 4(2), 22, 15', icon: ReceiptText },
      { id: 'pphBadan', label: 'PPh Badan', sub: 'SPT 1771 & Pasal 31E', icon: Landmark },
      { id: 'umkm', label: 'PPh Final UMKM', sub: 'PP 55/2022 — 0,5%', icon: Store },
    ],
  },
  {
    group: 'Pajak Pertambahan Nilai',
    items: [
      { id: 'ppn', label: 'PPN & Faktur', sub: 'Keluaran, masukan, SPT 1111', icon: FileCode2 },
    ],
  },
  {
    group: 'Administrasi',
    items: [
      { id: 'billing', label: 'e-Billing', sub: 'Kode setoran & MAP/KAP', icon: FileSpreadsheet },
      { id: 'kalender', label: 'Kalender Pajak', sub: 'Jatuh tempo & reminder', icon: CalendarClock },
      { id: 'arsip', label: 'Arsip Dokumen', sub: 'Penyimpanan berkas pajak', icon: FolderOpen },
      { id: 'profil', label: 'Profil Wajib Pajak', sub: 'NPWP, NITKU, PKP', icon: Building2 },
      { id: 'settings', label: 'Pengaturan Aplikasi', sub: 'Periode & tarif aktif', icon: Settings2 },
    ],
  },
  {
    group: 'Alat Bantu',
    items: [
      { id: 'kalkulator', label: 'Kalkulator Pajak', sub: 'Simulasi cepat multi-jenis', icon: Calculator },
    ],
  },
];

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  onBackupJson,
  onRestoreJson,
  onResetData,
  profiles,
  activeProfileId,
  onSelectProfile,
  dark,
  onToggleDark,
  onUndo,
  onRedo,
  searchIndex = [],
  moduleCounts = {},
  lastSavedAt,
  lastBackupAt,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [q, setQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onRestoreJson(file);
    e.target.value = '';
  };

  const allItems = NAV_GROUPS.flatMap((g) => g.items);
  const activeNav = allItems.find((n) => n.id === activeTab) ?? allItems[0];
  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? profiles[0];

  const trimmedQ = q.trim().toLowerCase();
  const searchResults = trimmedQ
    ? searchIndex
        .filter(
          (r) =>
            r.label.toLowerCase().includes(trimmedQ) ||
            r.sub.toLowerCase().includes(trimmedQ)
        )
        .slice(0, 8)
    : [];

  const SidebarContent = (
    <div className="flex h-full flex-col bg-kertas">
      <div className="flex shrink-0 items-center gap-3 border-b border-garis px-4 py-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-tinta-biru text-white">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="min-w-0 leading-tight">
          <h1 className="text-sm font-bold whitespace-nowrap text-tinta-biru">{BRAND.nama}</h1>
          <p className="text-[11px] font-medium whitespace-nowrap text-tinta-lemah">
            {BRAND.tagline}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="ml-auto rounded-[4px] p-1.5 text-tinta-lemah hover:bg-meja lg:hidden"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-2">
        {NAV_GROUPS.map((group) => (
          <div key={group.group} className="space-y-0.5">
            <p className="px-3 pb-0.5 text-[10px] font-semibold tracking-wider text-tinta-lemah uppercase">
              {group.group}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`relative flex w-full items-center gap-2.5 rounded-[4px] px-3 py-1.5 text-left transition ${
                    isActive
                      ? 'bg-tinta-biru/10 text-tinta-biru'
                      : 'text-tinta-lemah hover:bg-meja hover:text-tinta'
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-4 w-1 -translate-y-1/2 rounded-r bg-tinta-biru" />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-tinta-biru' : 'text-tinta-lemah'
                    }`}
                  />
                  <span className={`text-xs ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                  {moduleCounts[item.id] !== undefined && (moduleCounts[item.id] ?? 0) > 0 && (
                    <span className="ml-auto rounded-full bg-meja px-2 py-0.5 text-[10px] font-semibold text-tinta">
                      {moduleCounts[item.id]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-meja text-tinta">
      <aside className="no-print hidden w-72 shrink-0 border-r border-garis lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-tinta/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-garis shadow-naik">
            {SidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-garis bg-kertas">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-[4px] border border-garis-kuat p-2 text-tinta hover:bg-meja lg:hidden"
                aria-label="Buka menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h2 className="font-judul text-lg font-bold text-tinta">{activeNav.label}</h2>
                <p className="text-xs text-tinta-lemah">{activeNav.sub}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative hidden md:block">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-tinta-lemah" />
                <input
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setSearchOpen(true);
                  }}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
                  placeholder="Cari…"
                  className="w-56 rounded-[12px] border border-garis-kuat bg-field py-1.5 pl-8 pr-3 text-xs text-tinta placeholder:text-tinta-lemah focus:border-kuningan focus:outline-none"
                />
                {searchOpen && trimmedQ && (
                  <div className="absolute right-0 z-40 mt-1 w-80 overflow-hidden rounded-xl border border-garis bg-kertas shadow-naik">
                    {searchResults.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-tinta-lemah">Tidak ada hasil.</p>
                    ) : (
                      searchResults.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            onSelectTab(r.tab);
                            setQ('');
                            setSearchOpen(false);
                          }}
                          className="flex w-full flex-col items-start px-3 py-2 text-left hover:bg-meja"
                        >
                          <span className="text-xs font-semibold text-tinta">{r.label}</span>
                          <span className="text-[11px] text-tinta-lemah">{r.sub}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {lastSavedAt && (
                <span className="hidden text-[11px] whitespace-nowrap text-tinta-lemah lg:inline">
                  Tersimpan{' '}
                  {new Date(lastSavedAt).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
              {lastBackupAt && (
                <span className="hidden text-[11px] whitespace-nowrap text-aman lg:inline">
                  Backup {new Date(lastBackupAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}

              <button
                type="button"
                onClick={onUndo}
                className="inline-flex items-center justify-center rounded-[12px] border border-garis-kuat bg-field p-2 text-tinta transition hover:bg-meja"
                aria-label="Undo perubahan terakhir"
              >
                <Undo2 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onRedo}
                className="inline-flex items-center justify-center rounded-[12px] border border-garis-kuat bg-field p-2 text-tinta transition hover:bg-meja"
                aria-label="Redo perubahan"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onToggleDark}
                className="inline-flex items-center justify-center rounded-[12px] border border-garis-kuat bg-field p-2 text-tinta transition hover:bg-meja"
                aria-label="Ganti tema terang/gelap"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  className="inline-flex max-w-[240px] items-center gap-2 rounded-[4px] border border-garis-kuat bg-field px-3 py-1.5 text-xs font-semibold text-tinta transition hover:bg-meja"
                >
                  <Building2 className="h-3.5 w-3.5 text-tinta-biru" />
                  <span className="truncate">{activeProfile?.nama ?? 'Pilih WP'}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-tinta-lemah" />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 z-40 mt-1 w-72 overflow-hidden rounded-[6px] border border-garis bg-field shadow-naik">
                    <p className="border-b border-garis px-3 py-2 text-[11px] font-semibold tracking-wide text-tinta-lemah uppercase">
                      Wajib Pajak Aktif
                    </p>
                    {profiles.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onSelectProfile(p.id);
                          setProfileOpen(false);
                        }}
                        className={`flex w-full flex-col items-start border-b border-garis/60 px-3 py-2.5 text-left transition last:border-0 hover:bg-meja ${
                          p.id === activeProfileId ? 'bg-tinta-biru/10' : ''
                        }`}
                      >
                        <span className="text-xs font-semibold text-tinta">{p.nama}</span>
                        <span className="font-mono text-[10px] text-tinta-lemah">
                          {p.npwpNik} • {p.jenisWp === 'OP' ? 'Orang Pribadi' : 'Badan'}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTab('profil');
                        setProfileOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-[11px] font-semibold text-tinta-biru hover:bg-meja"
                    >
                      Kelola profil wajib pajak
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onBackupJson}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-garis-kuat bg-field px-3 py-1.5 text-xs font-semibold text-tinta transition hover:bg-meja"
              >
                <Download className="h-3.5 w-3.5 text-aman" />
                Backup
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-garis-kuat bg-field px-3 py-1.5 text-xs font-semibold text-tinta transition hover:bg-meja"
              >
                <Upload className="h-3.5 w-3.5 text-tinta-biru" />
                Restore
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={onResetData}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-bahaya/30 bg-bahaya-lembut px-3 py-1.5 text-xs font-semibold text-bahaya transition hover:bg-bahaya/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-4 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
};
