import React, { useState } from 'react';
import { Settings2, Save, Info, FileSpreadsheet } from 'lucide-react';
import type { AppData, AppSettings, AuditEntry } from '../types/tax';
import {
  Card,
  ErrorBanner,
  Field,
  InfoBanner,
  PageGrid,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputClass,
} from './ui/primitives';
import { exportAppWorkbook } from '../utils/exports';
import { MASA_PAJAK_ALL } from '../utils/tax/pph21';

interface SettingsModuleProps {
  settings: AppSettings;
  dataVersion: number;
  data: AppData;
  auditLog?: AuditEntry[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({
  settings,
  dataVersion,
  data,
  auditLog = [],
  onUpdateSettings,
}) => {
  const [tahun, setTahun] = useState(String(settings.tahunPajakAktif));
  const [masa, setMasa] = useState(settings.masaPajakAktif);
  const [tarifPpn, setTarifPpn] = useState(String(settings.tarifPpn));
  const [tarifBadan, setTarifBadan] = useState(String(settings.tarifPphBadan));
  const [leadDays, setLeadDays] = useState(String(settings.reminderLeadDays));
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    const tahunNum = Number(tahun);
    const ppnNum = Number(tarifPpn);
    const badanNum = Number(tarifBadan);
    const leadNum = Number(leadDays);

    if (!Number.isInteger(tahunNum) || tahunNum < 2000 || tahunNum > 2100) {
      setError('Tahun pajak aktif harus berupa bilangan bulat 2000–2100.');
      return;
    }
    if (!Number.isFinite(ppnNum) || ppnNum < 0 || ppnNum > 100) {
      setError('Tarif PPN harus antara 0 dan 100%.');
      return;
    }
    if (!Number.isFinite(badanNum) || badanNum < 0 || badanNum > 100) {
      setError('Tarif PPh Badan harus antara 0 dan 100%.');
      return;
    }
    if (!Number.isInteger(leadNum) || leadNum < 0 || leadNum > 90) {
      setError('Ambang pengingat harus bilangan bulat 0–90 hari.');
      return;
    }
    setError(null);

    onUpdateSettings({
      tahunPajakAktif: tahunNum,
      masaPajakAktif: masa,
      tarifPpn: ppnNum,
      tarifPphBadan: badanNum,
      reminderLeadDays: leadNum,
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tahun Pajak Aktif" value={String(settings.tahunPajakAktif)} sub="Periode default seluruh modul" />
        <StatCard label="Masa Pajak Aktif" value={settings.masaPajakAktif} sub="Default SPT & dashboard" />
        <StatCard label="Tarif PPN" value={`${settings.tarifPpn}%`} sub={`Efektif ${((settings.tarifPpn * 11) / 12).toFixed(1)}%`} />
        <StatCard label="Tarif PPh Badan" value={`${settings.tarifPphBadan}%`} sub="Digunakan kalkulator & 1771" />
      </div>

      <PageGrid>
        <div className="xl:col-span-7">
          <Card
            title="Pengaturan Aplikasi"
            subtitle="Nilai ini dipakai sebagai default di seluruh modul dan dashboard."
            icon={<Settings2 className="h-5 w-5 text-kuningan-tua" />}
          >
            <div className="space-y-4">
              {error && <ErrorBanner message={error} />}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Tahun Pajak Aktif">
                  <input
                    type="number"
                    min={2000}
                    max={2100}
                    value={tahun}
                    onChange={(e) => setTahun(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Masa Pajak Aktif">
                  <select
                    value={masa}
                    onChange={(e) => setMasa(e.target.value)}
                    className={inputClass}
                  >
                    {(MASA_PAJAK_ALL as readonly string[]).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Tarif PPN (%)" hint="Digunakan hitung PPN & DPP nilai lain">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.1}
                    value={tarifPpn}
                    onChange={(e) => setTarifPpn(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Tarif PPh Badan (%)" hint="Termasuk fasilitas Pasal 31E">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.1}
                    value={tarifBadan}
                    onChange={(e) => setTarifBadan(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Ambang Pengingat Kalender (hari)" hint="Status 'segera' di kalender">
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={leadDays}
                    onChange={(e) => setLeadDays(e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={handleSave} className={btnPrimary}>
                  <Save className="h-4 w-4" />
                  Simpan Pengaturan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTahun(String(settings.tahunPajakAktif));
                    setMasa(settings.masaPajakAktif);
                    setTarifPpn(String(settings.tarifPpn));
                    setTarifBadan(String(settings.tarifPphBadan));
                    setLeadDays(String(settings.reminderLeadDays));
                    setError(null);
                  }}
                  className={btnSecondary}
                >
                  Batal / Muat Ulang
                </button>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-5">
          <Card title="Info Aplikasi" actions={<button type="button" onClick={() => exportAppWorkbook(data)} className={btnSecondary}><FileSpreadsheet className="h-4 w-4 text-kuningan-tua" /> Ekspor Semua Modul</button>}>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-garis pb-2">
                <span className="text-tinta-lemah">Versi data</span>
                <span className="font-semibold text-tinta">v{dataVersion}</span>
              </div>
              <div className="flex items-center justify-between border-b border-garis pb-2">
                <span className="text-tinta-lemah">Penyimpanan</span>
                <span className="font-semibold text-tinta">LocalStorage (lokal)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-tinta-lemah">Mode</span>
                <span className="font-semibold text-tinta">Offline / tanpa server</span>
              </div>

              <div className="border-t border-garis pt-2">
                <p className="mb-2 text-[11px] font-semibold text-tinta-lemah uppercase">
                  Riwayat Audit (terbaru)
                </p>
                {auditLog.length === 0 ? (
                  <p className="text-xs text-tinta-lemah">Belum ada aktivitas tercatat.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {auditLog.slice(0, 5).map((a) => (
                      <li key={a.id} className="flex items-start justify-between gap-2 text-xs">
                        <span className="text-tinta">{a.modul} • {a.detail}</span>
                        <span className="shrink-0 text-tinta-lemah">
                          {new Date(a.at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </Card>

          <InfoBanner tone="blue" title="Relevansi pengaturan" icon={<Info className="h-4 w-4" />}>
            Nilai ini mengubah default: Dashboard memakai masa/tahun aktif untuk posisi PPN dan
            batas waktu; kalkulator &amp; SPT memakai tarif PPN/PPh Badan. Ubah hanya bila Anda
            yakin, karena berpengaruh ke seluruh perhitungan.
          </InfoBanner>
        </div>
      </PageGrid>
    </div>
  );
};
