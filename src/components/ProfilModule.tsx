import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Pencil,
  Save,
  ShieldCheck,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { JenisWp, TaxProfile } from '../types/tax';
import {
  digitsOnly,
  exportToExcel,
  formatDateId,
  validateNitku22,
  validateNpwp16,
  npwpPatternWarning,
} from '../utils/formatters';
import {
  Badge,
  Card,
  ErrorBanner,
  Field,
  InfoBanner,
  PageGrid,
  StatCard,
  btnDangerIcon,
  btnGhost,
  btnPrimary,
  btnSecondary,
  inputClass,
  monoInputClass,
} from './ui/primitives';

interface ProfilModuleProps {
  profiles: TaxProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onSaveProfile: (profile: TaxProfile) => void;
  onDeleteProfile: (id: string) => void;
}

interface FormState {
  id: string | null;
  nama: string;
  jenisWp: JenisWp;
  npwpNik: string;
  nitku: string;
  alamat: string;
  email: string;
  telepon: string;
  statusPkp: boolean;
  klu: string;
  createdAt: string | null;
}

const emptyForm = (): FormState => ({
  id: null,
  nama: '',
  jenisWp: 'OP',
  npwpNik: '',
  nitku: '',
  alamat: '',
  email: '',
  telepon: '',
  statusPkp: false,
  klu: '',
  createdAt: null,
});

const toFormState = (profile: TaxProfile): FormState => ({
  id: profile.id,
  nama: profile.nama,
  jenisWp: profile.jenisWp,
  npwpNik: profile.npwpNik,
  nitku: profile.nitku,
  alamat: profile.alamat,
  email: profile.email,
  telepon: profile.telepon,
  statusPkp: profile.statusPkp,
  klu: profile.klu,
  createdAt: profile.createdAt,
});

const jenisWpLabel = (jenis: JenisWp): string =>
  jenis === 'OP' ? 'Orang Pribadi (OP)' : 'Badan';

export const ProfilModule: React.FC<ProfilModuleProps> = (props) => {
  const {
    profiles,
    activeProfileId,
    onSelectProfile,
    onSaveProfile,
    onDeleteProfile,
  } = props;

  const [form, setForm] = useState<FormState>(() => emptyForm());
  const [error, setError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      total: profiles.length,
      op: profiles.filter((p) => p.jenisWp === 'OP').length,
      badan: profiles.filter((p) => p.jenisWp === 'BADAN').length,
      pkp: profiles.filter((p) => p.statusPkp).length,
    }),
    [profiles]
  );

  const isEditing = form.id !== null;
  const canDelete = profiles.length > 1;

  const updateForm = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleStartNew = () => {
    setForm(emptyForm());
    setError(null);
    setSavedOk(null);
  };

  const handleEdit = (profile: TaxProfile) => {
    setForm(toFormState(profile));
    setError(null);
    setSavedOk(null);
  };

  const validateForm = (): string | null => {
    if (!form.nama.trim()) {
      return 'Nama Wajib Pajak wajib diisi.';
    }
    if (!validateNpwp16(form.npwpNik)) {
      return 'NPWP/NIK harus terdiri dari tepat 16 digit angka.';
    }
    if (form.nitku.trim() !== '' && !validateNitku22(form.nitku)) {
      return 'NITKU harus terdiri dari tepat 22 digit angka (boleh dikosongkan).';
    }
    return null;
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = validateForm();
    if (message) {
      setError(message);
      setSavedOk(null);
      return;
    }

    const profile: TaxProfile = {
      id: form.id ?? `profil-${Date.now()}`,
      nama: form.nama.trim(),
      jenisWp: form.jenisWp,
      npwpNik: form.npwpNik.trim(),
      nitku: form.nitku.trim(),
      alamat: form.alamat.trim(),
      email: form.email.trim(),
      telepon: form.telepon.trim(),
      statusPkp: form.statusPkp,
      klu: form.klu.trim(),
      createdAt: form.createdAt ?? new Date().toISOString(),
    };

    onSaveProfile(profile);
    setForm(toFormState(profile));
    setError(null);
    setSavedOk(`Profil "${profile.nama}" berhasil disimpan.`);
  };

  const handleDelete = (profile: TaxProfile) => {
    if (!canDelete) return;
    const confirmed = window.confirm(
      `Hapus profil "${profile.nama}"? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;
    onDeleteProfile(profile.id);
    if (form.id === profile.id) {
      setForm(emptyForm());
    }
    setError(null);
    setSavedOk(null);
  };

  const handleExportExcel = () => {
    const rows = profiles.map((p) => ({
      Nama: p.nama,
      'Jenis WP': jenisWpLabel(p.jenisWp),
      'NPWP/NIK': p.npwpNik,
      NITKU: p.nitku || '-',
      'Status PKP': p.statusPkp ? 'PKP' : 'Non-PKP',
      KLU: p.klu || '-',
      Alamat: p.alamat || '-',
      Email: p.email || '-',
      Telepon: p.telepon || '-',
    }));
    exportToExcel(rows, 'Profil WP', 'Daftar_Profil_Wajib_Pajak.xlsx');
  };

  return (
    <div className="space-y-6">
      {/* Ringkasan jumlah wajib pajak */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="WP Terdaftar"
          value={String(counts.total)}
          icon={<Users className="h-4 w-4" />}
          iconClass="bg-meja text-tinta-lemah"
        />
        <StatCard
          label="Orang Pribadi"
          value={String(counts.op)}
          icon={<User className="h-4 w-4" />}
          iconClass="bg-tinta-biru/10 text-tinta-biru"
        />
        <StatCard
          label="Badan"
          value={String(counts.badan)}
          icon={<Building2 className="h-4 w-4" />}
          iconClass="bg-tinta-biru/10 text-tinta-biru"
        />
        <StatCard
          label="Pengusaha Kena Pajak"
          value={String(counts.pkp)}
          icon={<ShieldCheck className="h-4 w-4" />}
          iconClass="bg-aman-lembut text-aman"
          sub={`${counts.total - counts.pkp} non-PKP`}
        />
      </div>

      {/* Penjelasan dasar hukum identitas WP */}
      <InfoBanner
        tone="emerald"
        title="Identitas Wajib Pajak Terbaru"
        icon={<Info className="h-4 w-4 text-aman" />}
      >
        Sejak 2024, NPWP menggunakan format <strong>16 digit</strong> — bagi orang
        pribadi digit tersebut adalah NIK. <strong>NITKU 22 digit</strong> dipakai
        sebagai identitas tempat kegiatan usaha, sedangkan status{' '}
        <strong>PKP (Pengusaha Kena Pajak)</strong> menentukan kewajiban
        pemungutan dan pelaporan PPN.
      </InfoBanner>

      <PageGrid>
        {/* Daftar profil (kiri) */}
        <div className="xl:col-span-5">
          <Card
            title="Daftar Wajib Pajak"
            subtitle={`${counts.total} profil tersimpan di perangkat ini`}
            icon={<Users className="h-5 w-5 text-tinta-lemah" />}
            actions={
              <>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className={btnSecondary}
                  disabled={profiles.length === 0}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-aman" />
                  Ekspor
                </button>
                <button type="button" onClick={handleStartNew} className={btnPrimary}>
                  <UserPlus className="h-4 w-4" />
                  Tambah Wajib Pajak
                </button>
              </>
            }
          >
            {profiles.length === 0 ? (
              <p className="rounded-xl border border-dashed border-garis-kuat bg-meja px-4 py-8 text-center text-xs text-tinta-lemah">
                Belum ada profil wajib pajak. Gunakan tombol “Tambah Wajib Pajak”.
              </p>
            ) : (
              <div className="space-y-3">
                {profiles.map((profile) => {
                  const isActive = profile.id === activeProfileId;
                  return (
                    <div
                      key={profile.id}
                      className={`rounded-xl border p-4 transition ${
                        isActive
                          ? 'border-aman/40 bg-aman-lembut/40'
                          : 'border-garis bg-field hover:border-garis-kuat'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-tinta">
                            {profile.nama || '(tanpa nama)'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-tinta-lemah">
                            Dibuat {formatDateId(profile.createdAt)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={profile.jenisWp === 'OP' ? 'blue' : 'violet'}>
                            {profile.jenisWp === 'OP'
                              ? 'OP'
                              : 'Badan'}
                          </Badge>
                          {isActive && (
                            <Badge tone="emerald">
                              <UserCheck className="h-3 w-3" />
                              Aktif
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                        <div>
                          <span className="block text-[10px] font-semibold text-tinta-lemah uppercase">
                            NPWP / NIK
                          </span>
                          <span className="font-mono text-tinta">
                            {profile.npwpNik || '-'}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold text-tinta-lemah uppercase">
                            NITKU
                          </span>
                          <span className="font-mono text-tinta">
                            {profile.nitku || '-'}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold text-tinta-lemah uppercase">
                            Status PKP
                          </span>
                          <Badge tone={profile.statusPkp ? 'emerald' : 'slate'}>
                            {profile.statusPkp ? 'PKP' : 'Non-PKP'}
                          </Badge>
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold text-tinta-lemah uppercase">
                            KLU
                          </span>
                          <span className="text-tinta">{profile.klu || '-'}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="block text-[10px] font-semibold text-tinta-lemah uppercase">
                            Alamat
                          </span>
                          <span className="text-tinta">{profile.alamat || '-'}</span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-garis pt-3">
                        <button
                          type="button"
                          onClick={() => onSelectProfile(profile.id)}
                          disabled={isActive}
                          className={btnSecondary}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Jadikan Aktif
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(profile)}
                          className={btnGhost}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(profile)}
                          disabled={!canDelete}
                          className={`${btnDangerIcon} ml-auto disabled:cursor-not-allowed disabled:opacity-40`}
                          title={
                            canDelete
                              ? 'Hapus profil'
                              : 'Minimal satu profil wajib tetap tersimpan'
                          }
                          aria-label="Hapus profil"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Form entri / edit (kanan) */}
        <div className="xl:col-span-7">
          <Card
            title={isEditing ? 'Ubah Profil Wajib Pajak' : 'Tambah Wajib Pajak Baru'}
            subtitle={
              isEditing
                ? 'Perubahan akan memperbarui profil yang dipilih.'
                : 'Lengkapi identitas wajib pajak, lalu simpan.'
            }
            icon={<UserPlus className="h-5 w-5 text-aman" />}
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <ErrorBanner message={error} />}
              {savedOk && !error && (
                <InfoBanner
                  tone="emerald"
                  icon={<CheckCircle2 className="h-4 w-4 text-aman" />}
                >
                  {savedOk}
                </InfoBanner>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Nama Wajib Pajak" className="md:col-span-2">
                  <input
                    type="text"
                    value={form.nama}
                    onChange={(e) => updateForm('nama', e.target.value)}
                    placeholder="Contoh: PT Nusantara Digital atau Budi Santoso"
                    className={inputClass}
                  />
                </Field>

                <Field label="Jenis Wajib Pajak">
                  <select
                    value={form.jenisWp}
                    onChange={(e) => updateForm('jenisWp', e.target.value as JenisWp)}
                    className={inputClass}
                  >
                    <option value="OP">Orang Pribadi (OP)</option>
                    <option value="BADAN">Badan</option>
                  </select>
                </Field>

                <Field label="Status PKP">
                  <label className="flex h-full cursor-pointer items-center gap-2 rounded-xl border border-garis-kuat bg-field px-3 py-2 text-sm text-tinta">
                    <input
                      type="checkbox"
                      checked={form.statusPkp}
                      onChange={(e) => updateForm('statusPkp', e.target.checked)}
                      className="h-4 w-4 rounded border-garis-kuat text-aman focus:ring-kuningan"
                    />
                    Pengusaha Kena Pajak (PKP)
                  </label>
                </Field>

                <Field
                  label="NPWP / NIK"
                  hint={`${form.npwpNik.length}/16 digit`}
                  error={
                    form.npwpNik.length > 0 && !validateNpwp16(form.npwpNik)
                      ? 'Belum 16 digit.'
                      : npwpPatternWarning(form.npwpNik)
                  }
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={16}
                    value={form.npwpNik}
                    onChange={(e) => updateForm('npwpNik', digitsOnly(e.target.value))}
                    placeholder="16 digit angka"
                    className={monoInputClass}
                  />
                </Field>

                <Field
                  label="NITKU (opsional)"
                  hint={`${form.nitku.length}/22 digit`}
                  error={
                    form.nitku.length > 0 && !validateNitku22(form.nitku)
                      ? 'Harus tepat 22 digit bila diisi.'
                      : null
                  }
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={22}
                    value={form.nitku}
                    onChange={(e) => updateForm('nitku', digitsOnly(e.target.value))}
                    placeholder="22 digit angka (boleh kosong)"
                    className={monoInputClass}
                  />
                </Field>

                <Field
                  label="KLU (Klasifikasi Lapangan Usaha)"
                  hint="Opsional"
                  className="md:col-span-2"
                >
                  <input
                    type="text"
                    value={form.klu}
                    onChange={(e) => updateForm('klu', e.target.value)}
                    placeholder="62019 — Aktivitas Pemrograman Komputer Lainnya"
                    className={inputClass}
                  />
                </Field>

                <Field label="Alamat" className="md:col-span-2">
                  <textarea
                    rows={2}
                    value={form.alamat}
                    onChange={(e) => updateForm('alamat', e.target.value)}
                    placeholder="Alamat lengkap tempat kegiatan usaha"
                    className={inputClass}
                  />
                </Field>

                <Field label="Email">
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateForm('email', e.target.value)}
                    placeholder="nama@email.com"
                    className={inputClass}
                  />
                </Field>

                <Field label="Telepon">
                  <input
                    type="tel"
                    value={form.telepon}
                    onChange={(e) => updateForm('telepon', e.target.value)}
                    placeholder="08xx xxxx xxxx"
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-garis pt-4">
                <button type="submit" className={btnPrimary}>
                  <Save className="h-4 w-4" />
                  {isEditing ? 'Simpan Perubahan' : 'Simpan Profil'}
                </button>
                <button type="button" onClick={handleStartNew} className={btnSecondary}>
                  {isEditing ? 'Batal' : 'Bersihkan Form'}
                </button>
              </div>
            </form>
          </Card>
        </div>
      </PageGrid>
    </div>
  );
};
