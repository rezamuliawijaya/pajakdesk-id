import React, { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import type { AppSettings, PphBadanYearData, PtkpStatus } from '../types/tax';
import {
  Card,
  Field,
  InfoBanner,
  KeyValue,
  PageGrid,
  StatCard,
  SubTabs,
  inputClass,
} from './ui/primitives';
import { formatPercent, formatRupiah } from '../utils/formatters';
import {
  calculateAnnualPph21,
  calculateBukanPegawai,
  calculateHarian,
  calculatePesangon,
  calculateTerPph21,
  MASA_PAJAK_ALL,
  PTKP_OPTIONS,
} from '../utils/tax/pph21';
import { calculatePotput, POTPUT_OBJECT_OPTIONS, POTPUT_PASAL_OPTIONS } from '../utils/tax/potput';
import { calculateFakturItem } from '../utils/tax/fakturPajak';
import { calculatePphBadan } from '../utils/tax/pphBadan';
import { calculateUmkmYear, UMKM_MAX_OMZET_LIMIT } from '../utils/tax/umkm';
import { formatNumber } from '../utils/formatters';

interface KalkulatorModuleProps {
  settings: AppSettings;
}

const TABS = [
  { id: 'pph21', label: 'PPh 21', sub: 'TER, Pasal 17, pesangon' },
  { id: 'potput', label: 'PPh Potput', sub: '23/26/4(2)/22/15' },
  { id: 'ppn', label: 'PPN', sub: 'DPP nilai lain' },
  { id: 'pphBadan', label: 'PPh Badan', sub: '1771 & Pasal 31E' },
  { id: 'umkm', label: 'UMKM', sub: 'Final 0,5%' },
  { id: 'meterai', label: 'Bea Meterai', sub: 'Rp 10.000' },
  { id: 'pbb', label: 'PBB', sub: '0,5% × NJKP' },
];

const n = (value: string): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

const PPH21_MODES = [
  { id: 'ter', label: 'TER Bulanan' },
  { id: 'ps17', label: 'Pasal 17 Tahunan' },
  { id: 'pesangon', label: 'Pesangon' },
  { id: 'bukanPegawai', label: 'Bukan Pegawai' },
  { id: 'harian', label: 'Harian' },
];

export const KalkulatorModule: React.FC<KalkulatorModuleProps> = ({ settings }) => {
  const [tab, setTab] = useState('pph21');
  const [pph21Mode, setPph21Mode] = useState('ter');

  /* ---------------------------------- PPh 21 -------------------------------- */
  const [ptkp, setPtkp] = useState<PtkpStatus>('TK/0');
  const [brutoBulanan, setBrutoBulanan] = useState('10000000');
  const [brutoSetahun, setBrutoSetahun] = useState('180000000');
  const [iuranPensiun, setIuranPensiun] = useState('3600000');
  const [pphJanNov, setPphJanNov] = useState('7200000');
  const [brutoPesangon, setBrutoPesangon] = useState('150000000');
  const [brutoBp, setBrutoBp] = useState('60000000');
  const [berkelanjutan, setBerkelanjutan] = useState(true);
  const [upahHarian, setUpahHarian] = useState('500000');
  const [jumlahHari, setJumlahHari] = useState('1');

  const terResult = useMemo(() => calculateTerPph21(ptkp, n(brutoBulanan)), [ptkp, brutoBulanan]);
  const annualResult = useMemo(
    () =>
      calculateAnnualPph21({
        brutoSetahun: n(brutoSetahun),
        iuranPensiunSetahun: n(iuranPensiun),
        ptkp,
        pph21SudahDipotongJanNov: n(pphJanNov),
      }),
    [brutoSetahun, iuranPensiun, ptkp, pphJanNov]
  );
  const pesangonResult = useMemo(() => calculatePesangon(n(brutoPesangon)), [brutoPesangon]);
  const bpResult = useMemo(
    () => calculateBukanPegawai({ bruto: n(brutoBp), berkelanjutan }),
    [brutoBp, berkelanjutan]
  );
  const harianResult = useMemo(
    () =>
      calculateHarian({
        upah: n(upahHarian),
        jumlahHari: Math.max(1, n(jumlahHari) || 1),
        ptkp,
      }),
    [upahHarian, jumlahHari, ptkp]
  );

  /* ---------------------------------- Potput -------------------------------- */
  const [pasalFilter, setPasalFilter] = useState<string>('Semua');
  const [objekKey, setObjekKey] = useState(POTPUT_OBJECT_OPTIONS[0].key);
  const [brutoPotput, setBrutoPotput] = useState('100000000');
  const [kenaPpn, setKenaPpn] = useState(false);

  const objekOptions = useMemo(
    () =>
      pasalFilter === 'Semua'
        ? POTPUT_OBJECT_OPTIONS
        : POTPUT_OBJECT_OPTIONS.filter((o) => o.pasal === pasalFilter),
    [pasalFilter]
  );
  const potputResult = useMemo(
    () =>
      calculatePotput({
        objekKey,
        nilaiBruto: n(brutoPotput),
        kenaPpn,
        tarifPpn: settings.tarifPpn,
      }),
    [objekKey, brutoPotput, kenaPpn, settings.tarifPpn]
  );

  /* ------------------------------------ PPN --------------------------------- */
  const [dppPpn, setDppPpn] = useState('100000000');
  const [jenisPpn, setJenisPpn] = useState<'umum' | 'mewah'>('umum');
  const [ppnBm, setPpnBm] = useState('0');
  const ppnItem = useMemo(
    () =>
      calculateFakturItem({
        id: 'kalk-ppn',
        nama: 'Simulasi',
        hargaSatuan: n(dppPpn),
        kuantitas: 1,
        diskon: 0,
        jenis: jenisPpn,
        ppnBm: n(ppnBm),
        tarifPpn: settings.tarifPpn,
      }),
    [dppPpn, jenisPpn, ppnBm, settings.tarifPpn]
  );

  /* -------------------------------- PPh Badan -------------------------------- */
  const [peredaranBruto, setPeredaranBruto] = useState('12500000000');
  const [biayaFiskal, setBiayaFiskal] = useState('10900000000');
  const [koreksiPositif, setKoreksiPositif] = useState('85000000');
  const [koreksiNegatif, setKoreksiNegatif] = useState('30000000');
  const [penghasilanFinal, setPenghasilanFinal] = useState('85000000');
  const [kreditPajak, setKreditPajak] = useState('177000000');

  const badanResult = useMemo(() => {
    const data: PphBadanYearData = {
      id: 'kalkulasi-badan',
      profileId: 'kalkulasi',
      tahun: settings.tahunPajakAktif,
      peredaranBruto: n(peredaranBruto),
      biayaFiskal: n(biayaFiskal),
      koreksiPositif: n(koreksiPositif)
        ? [{ id: 'kp', label: 'Koreksi positif', nilai: n(koreksiPositif) }]
        : [],
      koreksiNegatif: n(koreksiNegatif)
        ? [{ id: 'kn', label: 'Koreksi negatif', nilai: n(koreksiNegatif) }]
        : [],
      penghasilanFinal: n(penghasilanFinal),
      penghasilanTidakKenaPajak: 0,
      penghasilanNetoLuarNegeri: 0,
      kreditPph22: 0,
      kreditPph23: 0,
      kreditPph24: 0,
      kreditPph25: n(kreditPajak),
      pphDibayarDimukaLainnya: 0,
      ppnMasukanDikreditkan: 0,
      ppnKeluaran: 0,
    };
    return calculatePphBadan(data, settings.tarifPphBadan);
  }, [
    peredaranBruto,
    biayaFiskal,
    koreksiPositif,
    koreksiNegatif,
    penghasilanFinal,
    kreditPajak,
    settings.tarifPphBadan,
    settings.tahunPajakAktif,
  ]);

  /* ----------------------------------- UMKM --------------------------------- */
  const [omzetSetahun, setOmzetSetahun] = useState('1200000000');
  const [jenisWpUmkm, setJenisWpUmkm] = useState<'OP' | 'BADAN'>('OP');
  const umkmResult = useMemo(() => {
    const total = n(omzetSetahun);
    const perBulan = Math.round(total / 12);
    return calculateUmkmYear(
      MASA_PAJAK_ALL.map((bulanNama, bulanIndex) => ({
        bulanIndex,
        bulanNama,
        omzet: perBulan,
      })),
      jenisWpUmkm
    );
  }, [omzetSetahun, jenisWpUmkm]);

  /* -------------------------------- Bea Meterai ----------------------------- */
  const [jumlahDokumen, setJumlahDokumen] = useState('10');
  const [jenisDokumen, setJenisDokumen] = useState('Perjanjian / akta notaris');
  const totalMeterai = 10_000 * (n(jumlahDokumen) || 0);

  /* ------------------------------------ PBB --------------------------------- */
  const [njopBumi, setNjopBumi] = useState('500000000');
  const [njopBangunan, setNjopBangunan] = useState('300000000');
  const [njoptkp, setNjoptkp] = useState('10000000');
  const [persenNjkp, setPersenNjkp] = useState('20');
  const njopTotal = n(njopBumi) + n(njopBangunan);
  const njopKena = Math.max(0, njopTotal - n(njoptkp));
  const njkp = (njopKena * (Number(persenNjkp) || 0)) / 100;
  const pbbTerutang = Math.round(njkp * 0.005);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Tarif PPN Aktif"
          value={formatPercent(settings.tarifPpn)}
          sub={`DPP nilai lain 11/12 = efektif ${formatPercent((settings.tarifPpn * 11) / 12)}`}
        />
        <StatCard
          label="Tarif PPh Badan"
          value={formatPercent(settings.tarifPphBadan)}
          sub="Fasilitas Pasal 31E 50% untuk peredaran ≤ Rp 50 M"
        />
        <StatCard
          label="Tahun Pajak Acuan"
          value={String(settings.tahunPajakAktif)}
          sub="Dapat diubah dari profil/settings backup JSON"
        />
      </div>

      <SubTabs items={TABS} active={tab} onChange={setTab} />

      {tab === 'pph21' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card
              title="Kalkulator PPh 21"
              subtitle="Pilih skema perhitungan."
              icon={<Calculator className="h-5 w-5 text-aman" />}
            >
              <div className="mb-4 flex flex-wrap gap-1.5">
                {PPH21_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPph21Mode(m.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      pph21Mode === m.id
                        ? 'bg-tinta-biru text-kertas'
                        : 'bg-meja text-tinta-lemah hover:bg-garis'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="space-y-3.5">
                <Field label="Status PTKP">
                  <select
                    value={ptkp}
                    onChange={(e) => setPtkp(e.target.value as PtkpStatus)}
                    className={inputClass}
                  >
                    {PTKP_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </Field>

                {pph21Mode === 'ter' && (
                  <Field label="Penghasilan Bruto Bulanan (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={brutoBulanan}
                      onChange={(e) => setBrutoBulanan(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                )}

                {pph21Mode === 'ps17' && (
                  <>
                    <Field label="Penghasilan Bruto Setahun (Rp)">
                      <input
                        type="number"
                        min={0}
                        value={brutoSetahun}
                        onChange={(e) => setBrutoSetahun(e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Iuran Pensiun Setahun (Rp)">
                      <input
                        type="number"
                        min={0}
                        value={iuranPensiun}
                        onChange={(e) => setIuranPensiun(e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="PPh 21 Sudah Dipotong Jan–Nov (Rp)">
                      <input
                        type="number"
                        min={0}
                        value={pphJanNov}
                        onChange={(e) => setPphJanNov(e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                  </>
                )}

                {pph21Mode === 'pesangon' && (
                  <Field label="Jumlah Bruto Pesangon (Rp)">
                    <input
                      type="number"
                      min={0}
                      value={brutoPesangon}
                      onChange={(e) => setBrutoPesangon(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                )}

                {pph21Mode === 'bukanPegawai' && (
                  <>
                    <Field label="Penghasilan Bruto (Rp)">
                      <input
                        type="number"
                        min={0}
                        value={brutoBp}
                        onChange={(e) => setBrutoBp(e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Jenis Hubungan">
                      <select
                        value={berkelanjutan ? 'ya' : 'tidak'}
                        onChange={(e) => setBerkelanjutan(e.target.value === 'ya')}
                        className={inputClass}
                      >
                        <option value="ya">Berkelanjutan (DPP 50%)</option>
                        <option value="tidak">Tidak berkelanjutan (pengurang)</option>
                      </select>
                    </Field>
                  </>
                )}

                {pph21Mode === 'harian' && (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Upah per Hari (Rp)">
                      <input
                        type="number"
                        min={0}
                        value={upahHarian}
                        onChange={(e) => setUpahHarian(e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Jumlah Hari">
                      <input
                        type="number"
                        min={1}
                        value={jumlahHari}
                        onChange={(e) => setJumlahHari(e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                )}
              </div>
            </Card>
          </div>

          <div className="space-y-5 xl:col-span-7">
            {pph21Mode === 'ter' && (
              <Card title="Hasil — TER Bulanan">
                <KeyValue
                  rows={[
                    { label: 'Penghasilan Bruto', value: formatRupiah(n(brutoBulanan)) },
                    { label: 'Kategori TER', value: `Kategori ${terResult.category}` },
                    { label: 'Tarif Efektif', value: formatPercent(terResult.rate) },
                    {
                      label: 'PPh 21 Terutang',
                      value: formatRupiah(terResult.pph21),
                      strong: true,
                      tone: 'emerald',
                    },
                  ]}
                />
              </Card>
            )}

            {pph21Mode === 'ps17' && (
              <Card title="Kertas Kerja Pasal 17 UU HPP">
                <KeyValue
                  rows={[
                    { label: 'Penghasilan Bruto Setahun', value: formatRupiah(annualResult.brutoSetahun) },
                    { label: 'Biaya Jabatan (5%, maks Rp 6 jt)', value: `- ${formatRupiah(annualResult.biayaJabatan)}`, tone: 'rose' },
                    { label: 'Iuran Pensiun', value: `- ${formatRupiah(annualResult.iuranPensiunSetahun)}`, tone: 'rose' },
                    { label: 'Penghasilan Neto', value: formatRupiah(annualResult.penghasilanNetoSetahun) },
                    { label: `PTKP ${ptkp}`, value: `- ${formatRupiah(annualResult.ptkpAmount)}`, tone: 'rose' },
                    { label: 'Penghasilan Kena Pajak', value: formatRupiah(annualResult.pkp), strong: true },
                    { label: 'PPh 21 Setahun', value: formatRupiah(annualResult.pph21Setahun), tone: 'emerald' },
                    {
                      label: annualResult.selisihDesember >= 0 ? 'Kurang Bayar Desember' : 'Lebih Bayar Desember',
                      value: formatRupiah(Math.abs(annualResult.selisihDesember)),
                      strong: true,
                    },
                  ]}
                />
                {annualResult.breakdown.length > 0 && (
                  <div className="mt-4 rounded-xl border border-garis p-3 text-xs">
                    {annualResult.breakdown.map((b) => (
                      <div key={b.lapisan} className="flex justify-between py-1 text-tinta-lemah">
                        <span>
                          {b.lapisan} • {formatPercent(b.tarif)} × {formatRupiah(b.dasarPengenaan)}
                        </span>
                        <span className="font-semibold text-tinta">{formatRupiah(b.pajak)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}

            {pph21Mode === 'pesangon' && (
              <Card title="Hasil — Pesangon (PP 68/2009)">
                <KeyValue
                  rows={[
                    { label: 'Bruto Pesangon', value: formatRupiah(pesangonResult.bruto) },
                    { label: 'Tarif Efektif', value: formatPercent(pesangonResult.tarifEfektif) },
                    { label: 'PPh Final Terutang', value: formatRupiah(pesangonResult.pph), strong: true, tone: 'emerald' },
                    { label: 'Diterima Bersih', value: formatRupiah(pesangonResult.bruto - pesangonResult.pph) },
                  ]}
                />
              </Card>
            )}

            {pph21Mode === 'bukanPegawai' && (
              <Card title="Hasil — Bukan Pegawai / Tenaga Ahli">
                <KeyValue
                  rows={[
                    { label: 'Penghasilan Bruto', value: formatRupiah(bpResult.bruto) },
                    { label: 'Dasar Pengenaan Pajak', value: formatRupiah(bpResult.dpp) },
                    { label: 'PKP (dibulatkan)', value: formatRupiah(bpResult.pkp) },
                    { label: 'Tarif Efektif', value: formatPercent(bpResult.tarifEfektif) },
                    { label: 'PPh 21 Terutang', value: formatRupiah(bpResult.pph), strong: true, tone: 'emerald' },
                  ]}
                />
              </Card>
            )}

            {pph21Mode === 'harian' && (
              <Card title="Hasil — Pegawai Harian">
                <KeyValue
                  rows={[
                    { label: 'Upah Kumulatif', value: formatRupiah(harianResult.upahKumulatif) },
                    {
                      label: 'Metode',
                      value:
                        harianResult.cara === 'bebas'
                          ? 'Tidak dipotong'
                          : harianResult.cara === '5%_selisih_450rb'
                            ? '5% × selisih Rp 450.000'
                            : 'Pasal 17 atas upah kumulatif',
                    },
                    { label: 'PTKP Harian', value: formatRupiah(harianResult.ptkpHarian) },
                    { label: 'PPh 21 Terutang', value: formatRupiah(harianResult.pph), strong: true, tone: 'emerald' },
                  ]}
                />
              </Card>
            )}

            <InfoBanner tone="slate">
              Acuan: PP 58/2023 & PMK 168/2023 (TER), UU HPP (Pasal 17), PP 68/2009 (pesangon).
            </InfoBanner>
          </div>
        </PageGrid>
      )}

      {tab === 'potput' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card title="Kalkulator PPh Potong/Pungut" subtitle="Objek unifikasi lintas pasal.">
              <div className="space-y-3.5">
                <Field label="Filter Pasal">
                  <select
                    value={pasalFilter}
                    onChange={(e) => setPasalFilter(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Semua">Semua pasal</option>
                    {POTPUT_PASAL_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Objek Pajak">
                  <select
                    value={objekOptions.some((o) => o.key === objekKey) ? objekKey : objekOptions[0].key}
                    onChange={(e) => setObjekKey(e.target.value)}
                    className={inputClass}
                  >
                    {objekOptions.map((o) => (
                      <option key={o.key} value={o.key}>
                        [{o.pasal}] {o.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Nilai Bruto (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={brutoPotput}
                    onChange={(e) => setBrutoPotput(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Transaksi Juga Dikenai PPN?">
                  <select
                    value={kenaPpn ? 'ya' : 'tidak'}
                    onChange={(e) => setKenaPpn(e.target.value === 'ya')}
                    className={inputClass}
                  >
                    <option value="tidak">Tidak</option>
                    <option value="ya">Ya (PPN 12% DPP nilai lain)</option>
                  </select>
                </Field>
              </div>
            </Card>
          </div>
          <div className="space-y-5 xl:col-span-7">
            <Card title="Hasil Perhitungan">
              <KeyValue
                rows={[
                  { label: 'Pasal', value: potputResult.pasal },
                  { label: 'Objek Pajak', value: potputResult.objekLabel },
                  { label: 'Sifat', value: potputResult.final ? 'PPh Final' : 'Tidak Final (dapat dikreditkan)' },
                  { label: 'Tarif', value: formatPercent(potputResult.tarif) },
                  { label: 'Nilai Bruto', value: formatRupiah(n(brutoPotput)) },
                  { label: 'PPh Dipotong', value: formatRupiah(potputResult.pphDipotong), strong: true, tone: 'emerald' },
                  { label: 'PPN Terkait', value: formatRupiah(potputResult.ppnTerkait) },
                  { label: 'Jumlah Bersih Dibayar', value: formatRupiah(potputResult.jumlahBersih) },
                ]}
              />
            </Card>
          </div>
        </PageGrid>
      )}

      {tab === 'ppn' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card title="Kalkulator PPN" subtitle="PMK 131/2024 — DPP Nilai Lain 11/12.">
              <div className="space-y-3.5">
                <Field label="DPP / Harga Jual (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={dppPpn}
                    onChange={(e) => setDppPpn(e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Jenis Barang/Jasa">
                  <select
                    value={jenisPpn}
                    onChange={(e) => setJenisPpn(e.target.value as 'umum' | 'mewah')}
                    className={inputClass}
                  >
                    <option value="umum">Umum — DPP Nilai Lain (11/12)</option>
                    <option value="mewah">Mewah — DPP penuh</option>
                  </select>
                </Field>
                <Field label="PPnBM (Rp, opsional)">
                  <input
                    type="number"
                    min={0}
                    value={ppnBm}
                    onChange={(e) => setPpnBm(e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>
            </Card>
          </div>
          <div className="space-y-5 xl:col-span-7">
            <Card title="Hasil Perhitungan PPN">
              <KeyValue
                rows={[
                  { label: 'DPP', value: formatRupiah(ppnItem.dpp) },
                  { label: 'DPP Nilai Lain', value: formatRupiah(ppnItem.dppNilaiLain) },
                  { label: `PPN ${formatPercent(settings.tarifPpn)}`, value: formatRupiah(ppnItem.ppn), strong: true, tone: 'emerald' },
                  { label: 'PPnBM', value: formatRupiah(ppnItem.ppnBm) },
                  {
                    label: 'Total Dibayar Pembeli',
                    value: formatRupiah(ppnItem.dpp + ppnItem.ppn + ppnItem.ppnBm),
                  },
                ]}
              />
            </Card>
            <InfoBanner tone="emerald" title="Dasar perhitungan">
              Untuk barang/jasa umum, DPP Nilai Lain = 11/12 × DPP sehingga PPN terutang setara{' '}
              {formatPercent((settings.tarifPpn * 11) / 12)} dari DPP. Barang mewah memakai DPP penuh.
            </InfoBanner>
          </div>
        </PageGrid>
      )}

      {tab === 'pphBadan' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card title="Kalkulator PPh Badan" subtitle="SPT 1771 & fasilitas Pasal 31E.">
              <div className="space-y-3.5">
                <Field label="Peredaran Bruto (Rp)">
                  <input type="number" min={0} value={peredaranBruto} onChange={(e) => setPeredaranBruto(e.target.value)} className={inputClass} />
                </Field>
                <Field label="Biaya Fiskal (Rp)">
                  <input type="number" min={0} value={biayaFiskal} onChange={(e) => setBiayaFiskal(e.target.value)} className={inputClass} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Koreksi Positif (Rp)">
                    <input type="number" min={0} value={koreksiPositif} onChange={(e) => setKoreksiPositif(e.target.value)} className={inputClass} />
                  </Field>
                  <Field label="Koreksi Negatif (Rp)">
                    <input type="number" min={0} value={koreksiNegatif} onChange={(e) => setKoreksiNegatif(e.target.value)} className={inputClass} />
                  </Field>
                </div>
                <Field label="Penghasilan Objek PPh Final (Rp)">
                  <input type="number" min={0} value={penghasilanFinal} onChange={(e) => setPenghasilanFinal(e.target.value)} className={inputClass} />
                </Field>
                <Field label="Total Kredit Pajak / PPh 25 Dibayar (Rp)">
                  <input type="number" min={0} value={kreditPajak} onChange={(e) => setKreditPajak(e.target.value)} className={inputClass} />
                </Field>
              </div>
            </Card>
          </div>
          <div className="space-y-5 xl:col-span-7">
            <Card title="Hasil Perhitungan">
              <KeyValue
                rows={[
                  { label: 'Peredaran Bruto', value: formatRupiah(badanResult.peredaranBruto) },
                  { label: 'Penghasilan Neto Fiskal', value: formatRupiah(badanResult.penghasilanNetoFiskal) },
                  { label: 'PKP Sebelum Fasilitas', value: formatRupiah(badanResult.pkpSebelumFasilitas) },
                  { label: 'PKP Dapat Fasilitas 31E', value: formatRupiah(badanResult.pkpDapatFasilitas) },
                  { label: 'PKP Tidak Dapat Fasilitas', value: formatRupiah(badanResult.pkpTidakDapatFasilitas) },
                  { label: 'PPh Badan Terutang', value: formatRupiah(badanResult.pphBadanTerutang), strong: true, tone: 'emerald' },
                  { label: 'Kredit Pajak', value: `- ${formatRupiah(badanResult.kreditPajakTotal)}`, tone: 'rose' },
                  {
                    label: badanResult.pphKurangLebihBayar >= 0 ? 'PPh 29 Kurang Bayar' : 'PPh 28A Lebih Bayar',
                    value: formatRupiah(Math.abs(badanResult.pphKurangLebihBayar)),
                    strong: true,
                  },
                  { label: 'Angsuran PPh 25 per Bulan', value: formatRupiah(badanResult.angsuranPph25TahunBerikutnya) },
                ]}
              />
            </Card>
            <InfoBanner tone="blue" title="Fasilitas Pasal 31E">
              WP badan dengan peredaran bruto s.d. Rp 50 M mendapat pengurangan tarif 50% atas bagian
              PKP dari peredaran bruto sampai Rp 4,8 M. Status:{' '}
              <strong>{badanResult.eligiblePasal31E ? 'memenuhi syarat' : 'tidak memenuhi syarat'}</strong>.
            </InfoBanner>
          </div>
        </PageGrid>
      )}

      {tab === 'umkm' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card title="Kalkulator PPh Final UMKM" subtitle="PP 55/2022 — 0,5%.">
              <div className="space-y-3.5">
                <Field label="Omzet Setahun (Rp)">
                  <input type="number" min={0} value={omzetSetahun} onChange={(e) => setOmzetSetahun(e.target.value)} className={inputClass} />
                </Field>
                <Field label="Jenis Wajib Pajak">
                  <select
                    value={jenisWpUmkm}
                    onChange={(e) => setJenisWpUmkm(e.target.value as 'OP' | 'BADAN')}
                    className={inputClass}
                  >
                    <option value="OP">Orang Pribadi (bebas s.d. Rp 500 jt)</option>
                    <option value="BADAN">Badan (langsung 0,5%)</option>
                  </select>
                </Field>
              </div>
            </Card>
          </div>
          <div className="space-y-5 xl:col-span-7">
            <Card title="Hasil Perhitungan">
              <KeyValue
                rows={[
                  { label: 'Total Omzet', value: formatRupiah(umkmResult.totalOmzet) },
                  { label: 'Omzet Bebas Pajak (0%)', value: formatRupiah(umkmResult.totalOmzetBebasPajak) },
                  { label: 'Omzet Kena Pajak', value: formatRupiah(umkmResult.totalOmzetKenaPajak) },
                  { label: 'PPh Final 0,5%', value: formatRupiah(umkmResult.totalPphFinal), strong: true, tone: 'emerald' },
                  {
                    label: 'Status Plafon Rp 4,8 M',
                    value: `${formatPercent(umkmResult.persentaseTerhadapPlafon)} — ${umkmResult.statusPlafon}`,
                  },
                  {
                    label: 'Sisa Plafon',
                    value: formatRupiah(Math.max(0, UMKM_MAX_OMZET_LIMIT - umkmResult.totalOmzet)),
                  },
                ]}
              />
            </Card>
          </div>
        </PageGrid>
      )}

      {tab === 'meterai' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card title="Kalkulator Bea Meterai" subtitle="UU 10/2020 — Rp 10.000 per dokumen.">
              <div className="space-y-3.5">
                <Field label="Jenis Dokumen">
                  <select
                    value={jenisDokumen}
                    onChange={(e) => setJenisDokumen(e.target.value)}
                    className={inputClass}
                  >
                    <option>Perjanjian / akta notaris</option>
                    <option>Surat pernyataan / keterangan</option>
                    <option>Dokumen lelang</option>
                    <option>Efek dengan nominal &gt; Rp 5 juta</option>
                    <option>Dokumen lain yang menyebut nilai uang</option>
                  </select>
                </Field>
                <Field label="Jumlah Dokumen">
                  <input
                    type="number"
                    min={0}
                    value={jumlahDokumen}
                    onChange={(e) => setJumlahDokumen(e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>
            </Card>
          </div>
          <div className="space-y-5 xl:col-span-7">
            <Card title="Hasil Perhitungan">
              <KeyValue
                rows={[
                  { label: 'Jenis Dokumen', value: jenisDokumen },
                  { label: 'Tarif per Dokumen', value: formatRupiah(10_000) },
                  { label: 'Jumlah Dokumen', value: formatNumber(n(jumlahDokumen)) },
                  { label: 'Total Bea Meterai', value: formatRupiah(totalMeterai), strong: true, tone: 'emerald' },
                ]}
              />
            </Card>
            <InfoBanner tone="slate">
              Bea meterai Rp 10.000 dikenakan atas dokumen yang menyebut nilai uang &gt; Rp 5 juta,
              perjanjian, akta notaris, dan dokumen lelang. Satu dokumen dapat dikenai lebih dari satu
              meterai bila nilai uangnya sangat besar.
            </InfoBanner>
          </div>
        </PageGrid>
      )}

      {tab === 'pbb' && (
        <PageGrid>
          <div className="xl:col-span-5">
            <Card title="Kalkulator PBB" subtitle="0,5% × NJKP.">
              <div className="space-y-3.5">
                <Field label="NJOP Bumi (Rp)">
                  <input type="number" min={0} value={njopBumi} onChange={(e) => setNjopBumi(e.target.value)} className={inputClass} />
                </Field>
                <Field label="NJOP Bangunan (Rp)">
                  <input type="number" min={0} value={njopBangunan} onChange={(e) => setNjopBangunan(e.target.value)} className={inputClass} />
                </Field>
                <Field label="NJOPTKP (Rp)">
                  <input type="number" min={0} value={njoptkp} onChange={(e) => setNjoptkp(e.target.value)} className={inputClass} />
                </Field>
                <Field label="Persentase NJKP">
                  <select
                    value={persenNjkp}
                    onChange={(e) => setPersenNjkp(e.target.value)}
                    className={inputClass}
                  >
                    <option value="20">20% — NJOP s.d. Rp 1 miliar</option>
                    <option value="40">40% — NJOP &gt; Rp 1 miliar</option>
                  </select>
                </Field>
              </div>
            </Card>
          </div>
          <div className="space-y-5 xl:col-span-7">
            <Card title="Hasil Perhitungan">
              <KeyValue
                rows={[
                  { label: 'NJOP Bumi', value: formatRupiah(n(njopBumi)) },
                  { label: 'NJOP Bangunan', value: formatRupiah(n(njopBangunan)) },
                  { label: 'NJOP Total', value: formatRupiah(njopTotal) },
                  { label: 'NJOPTKP', value: `- ${formatRupiah(n(njoptkp))}`, tone: 'rose' },
                  { label: 'NJOP Kena Pajak', value: formatRupiah(njopKena) },
                  { label: `NJKP (${persenNjkp}%)`, value: formatRupiah(njkp) },
                  { label: 'PBB Terutang (0,5%)', value: formatRupiah(pbbTerutang), strong: true, tone: 'emerald' },
                ]}
              />
            </Card>
          </div>
        </PageGrid>
      )}
    </div>
  );
};
