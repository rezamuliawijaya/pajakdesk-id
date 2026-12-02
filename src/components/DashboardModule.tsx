import React, { useMemo } from 'react';
import {
  Users,
  ReceiptText,
  FileCode2,
  Store,
  Landmark,
  TrendingUp,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  CalendarClock,
  Wallet,
  FileSpreadsheet,
} from 'lucide-react';
import type { AppData, AppSettings, NavTab, TaxProfile } from '../types/tax';
import {
  Badge,
  Card,
  EmptyRow,
  InfoBanner,
  KeyValue,
  StatCard,
  tableHeadClass,
  thClass,
  thRightClass,
} from './ui/primitives';
import { formatDateId, formatPercent, formatRupiah, exportToExcel } from '../utils/formatters';
import { calculatePphBadan } from '../utils/tax/pphBadan';
import { calculatePpnSpt, calculatePpnYear } from '../utils/tax/ppn';
import {
  calculateUmkmYear,
  UMKM_FREE_THRESHOLD_OP,
  UMKM_MAX_OMZET_LIMIT,
} from '../utils/tax/umkm';
import { getUpcomingDeadlines } from '../utils/tax/kalender';
import { MASA_PAJAK_ALL } from '../utils/tax/pph21';

interface DashboardModuleProps {
  data: AppData;
  profile: TaxProfile;
  onNavigate: (tab: NavTab) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

interface ActivityItem {
  id: string;
  createdAt: string;
  modul: string;
  deskripsi: string;
  nilai: number;
  targetTab: NavTab;
}

const STATUS_TONE: Record<string, 'rose' | 'amber' | 'emerald'> = {
  terlambat: 'rose',
  'hari-ini': 'amber',
  segera: 'amber',
  aman: 'emerald',
};

const STATUS_LABEL: Record<string, string> = {
  terlambat: 'Terlambat',
  'hari-ini': 'Hari ini',
  segera: 'Segera',
  aman: 'Aman',
};

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  data,
  profile,
  onNavigate,
  onUpdateSettings,
}) => {
  const { tahunPajakAktif, masaPajakAktif, tarifPphBadan, reminderLeadDays } = data.settings;

  const myPph21 = useMemo(
    () => data.pph21Records.filter((r) => r.profileId === profile.id),
    [data.pph21Records, profile.id]
  );
  const myPotput = useMemo(
    () => data.potputRecords.filter((r) => r.profileId === profile.id),
    [data.potputRecords, profile.id]
  );
  const myFaktur = useMemo(
    () => data.fakturRecords.filter((f) => f.profileId === profile.id),
    [data.fakturRecords, profile.id]
  );
  const myBilling = useMemo(
    () => data.billingRecords.filter((b) => b.profileId === profile.id),
    [data.billingRecords, profile.id]
  );
  const myUmkm = useMemo(
    () => data.umkmList.find((u) => u.profileId === profile.id) ?? null,
    [data.umkmList, profile.id]
  );
  const myBadan = useMemo(
    () =>
      data.pphBadanYears.find(
        (y) => y.profileId === profile.id && y.tahun === tahunPajakAktif
      ) ?? null,
    [data.pphBadanYears, profile.id, tahunPajakAktif]
  );

  const totalPph21 = myPph21.reduce((s, r) => s + r.pph21Terutang, 0);
  const totalPotput = myPotput.reduce((s, r) => s + r.pphDipotong, 0);

  const ppnSpt = useMemo(
    () =>
      calculatePpnSpt({
        profileId: profile.id,
        tahun: tahunPajakAktif,
        masaPajak: masaPajakAktif,
        fakturRecords: data.fakturRecords,
      }),
    [data.fakturRecords, profile.id, tahunPajakAktif, masaPajakAktif]
  );

  const umkmSummary = useMemo(
    () => (myUmkm ? calculateUmkmYear(myUmkm.months, myUmkm.profile.jenisWp) : null),
    [myUmkm]
  );

  const badanResult = useMemo(
    () => (myBadan ? calculatePphBadan(myBadan, tarifPphBadan) : null),
    [myBadan, tarifPphBadan]
  );

  const totalUmkm = umkmSummary?.totalPphFinal ?? 0;
  const totalBadan = badanResult?.pphBadanTerutang ?? 0;
  const ppnKurangBayar = Math.max(0, ppnSpt.ppnKurangLebihBayar);

  const chartCategories = [
    { label: 'PPh 21 (TER & skema lain)', value: totalPph21, color: 'bg-tinta-biru', tab: 'pph21' as NavTab },
    { label: 'PPh Potput (23/26/4(2)/22/15)', value: totalPotput, color: 'bg-tinta-biru', tab: 'potput' as NavTab },
    { label: 'PPN Kurang Bayar', value: ppnKurangBayar, color: 'bg-aman', tab: 'ppn' as NavTab },
    { label: 'PPh Badan', value: totalBadan, color: 'bg-tinta-biru', tab: 'pphBadan' as NavTab },
    { label: 'PPh Final UMKM', value: totalUmkm, color: 'bg-awas-lembut0', tab: 'umkm' as NavTab },
  ];

  const totalSemuaPajak = chartCategories.reduce((s, c) => s + c.value, 0);
  const maxChartValue = Math.max(...chartCategories.map((c) => c.value), 1);

  const activities = useMemo<ActivityItem[]>(() => {
    const items: ActivityItem[] = [];

    myPph21.forEach((r) =>
      items.push({
        id: r.id,
        createdAt: r.createdAt,
        modul: 'PPh 21',
        deskripsi: `Pemotongan ${r.namaPenerima} (${r.masaPajak})`,
        nilai: r.pph21Terutang,
        targetTab: 'pph21',
      })
    );
    myPotput.forEach((r) =>
      items.push({
        id: r.id,
        createdAt: r.createdAt,
        modul: r.pasal,
        deskripsi: `${r.nomorBukti} — ${r.lawanTransaksi}`,
        nilai: r.pphDipotong,
        targetTab: 'potput',
      })
    );
    myFaktur.forEach((f) =>
      items.push({
        id: f.id,
        createdAt: f.createdAt,
        modul: f.jenisFaktur === 'KELUARAN' ? 'Faktur Keluaran' : 'Faktur Masukan',
        deskripsi: `${f.nomorFaktur} — ${f.namaPembeli}`,
        nilai: f.totalPpn,
        targetTab: 'ppn',
      })
    );
    myBilling.forEach((b) =>
      items.push({
        id: b.id,
        createdAt: b.createdAt,
        modul: 'e-Billing',
        deskripsi: `${b.kodeBilling} — ${b.uraian}`,
        nilai: b.jumlahSetor,
        targetTab: 'billing',
      })
    );

    return items
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [myPph21, myPotput, myFaktur, myBilling]);

  const deadlines = useMemo(
    () => getUpcomingDeadlines(tahunPajakAktif, reminderLeadDays, undefined, 6),
    [tahunPajakAktif, reminderLeadDays]
  );

  const omzetPercent = umkmSummary
    ? Math.min(100, (umkmSummary.totalOmzet / UMKM_MAX_OMZET_LIMIT) * 100)
    : 0;
  const freeMarkerPercent = (UMKM_FREE_THRESHOLD_OP / UMKM_MAX_OMZET_LIMIT) * 100;

  const billingBelumBayar = myBilling.filter((b) => b.status !== 'TERBAYAR');
  const billingTerbayar = myBilling.filter((b) => b.status === 'TERBAYAR');
  const billingDenganNtpn = myBilling.filter((b) => b.ntpn && b.ntpn.trim() !== '');
  const deadlineMendesak = deadlines.filter(
    (d) => d.status === 'terlambat' || d.status === 'hari-ini' || d.status === 'segera'
  );

  const checklist = [
    {
      ok: ppnSpt.jumlahFakturKeluaran > 0,
      label: `Faktur PPN masa ${masaPajakAktif} tercatat (${ppnSpt.jumlahFakturKeluaran} keluaran, ${ppnSpt.jumlahFakturMasukan} masukan)`,
      tab: 'ppn' as NavTab,
    },
    {
      ok: billingBelumBayar.length === 0,
      label:
        billingBelumBayar.length === 0
          ? 'Semua kode billing sudah berstatus terbayar'
          : `${billingBelumBayar.length} kode billing belum terbayar`,
      tab: 'billing' as NavTab,
    },
    {
      ok: billingTerbayar.length === 0 || billingDenganNtpn.length === billingTerbayar.length,
      label:
        billingTerbayar.length === 0
          ? 'Belum ada kode billing terbayar'
          : `${billingDenganNtpn.length}/${billingTerbayar.length} terbayar sudah ber-NTPN`,
      tab: 'billing' as NavTab,
    },
    {
      ok: deadlineMendesak.length === 0,
      label:
        deadlineMendesak.length === 0
          ? 'Tidak ada kewajiban yang mendekati jatuh tempo'
          : `${deadlineMendesak.length} kewajiban mendekati/melewati jatuh tempo`,
      tab: 'kalender' as NavTab,
    },
  ];

  const ppnTahun = useMemo(
    () => calculatePpnYear(profile.id, tahunPajakAktif, data.fakturRecords),
    [profile.id, tahunPajakAktif, data.fakturRecords]
  );
  const totalPph21Thn = myPph21.reduce((s, r) => s + r.pph21Terutang, 0);
  const totalPotputThn = myPotput.reduce((s, r) => s + r.pphDipotong, 0);

  const handleExportTahunan = () => {
    const rows = ppnTahun.map((s) => ({
      'Masa Pajak': s.masaPajak,
      'DPP Keluaran (Rp)': s.totalDppKeluaran,
      'PPN Keluaran (Rp)': s.ppnKeluaran,
      'PPN Masukan (Rp)': s.ppnMasukan,
      'Kurang/Lebih Bayar (Rp)': s.ppnKurangLebihBayar,
    }));
    rows.push({
      'Masa Pajak': 'TOTAL TAHUNAN',
      'DPP Keluaran (Rp)': ppnTahun.reduce((s, x) => s + x.totalDppKeluaran, 0),
      'PPN Keluaran (Rp)': ppnTahun.reduce((s, x) => s + x.ppnKeluaran, 0),
      'PPN Masukan (Rp)': ppnTahun.reduce((s, x) => s + x.ppnMasukan, 0),
      'Kurang/Lebih Bayar (Rp)': ppnTahun.reduce((s, x) => s + x.ppnKurangLebihBayar, 0),
    });
    exportToExcel(rows, `Rekap Tahun ${tahunPajakAktif}`, `Rekap_Tahunan_${tahunPajakAktif}.xlsx`);
  };

  const wpSummary = useMemo(
    () =>
      data.profiles.map((p) => {
        const pph21 = data.pph21Records
          .filter((r) => r.profileId === p.id)
          .reduce((s, r) => s + r.pph21Terutang, 0);
        const potput = data.potputRecords
          .filter((r) => r.profileId === p.id)
          .reduce((s, r) => s + r.pphDipotong, 0);
        const umkm = data.umkmList.find((u) => u.profileId === p.id);
        const umkmTotal = umkm
          ? calculateUmkmYear(umkm.months, umkm.profile.jenisWp).totalPphFinal
          : 0;
        return { id: p.id, nama: p.nama, jenisWp: p.jenisWp, pph21, potput, umkmTotal };
      }),
    [data]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-garis bg-kertas p-3 shadow-kartu">
        <div>
          <p className="text-xs font-semibold text-tinta">Periode Aktif</p>
          <p className="text-[11px] text-tinta-lemah">Mengubah default seluruh modul</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={masaPajakAktif}
            onChange={(e) => onUpdateSettings({ masaPajakAktif: e.target.value })}
            className="rounded-[10px] border border-garis-kuat bg-field px-2.5 py-1.5 text-xs text-tinta focus:border-kuningan focus:outline-none"
          >
            {(MASA_PAJAK_ALL as readonly string[]).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={2000}
            max={2100}
            value={tahunPajakAktif}
            onChange={(e) =>
              onUpdateSettings({ tahunPajakAktif: Number(e.target.value) || tahunPajakAktif })
            }
            className="w-24 rounded-[10px] border border-garis-kuat bg-field px-2.5 py-1.5 text-xs font-mono text-tinta focus:border-kuningan focus:outline-none"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total PPh 21"
          value={formatRupiah(totalPph21)}
          sub={
            <button
              type="button"
              onClick={() => onNavigate('pph21')}
              className="inline-flex items-center font-semibold text-tinta-biru hover:underline"
            >
              {myPph21.length} bukti potong <ArrowUpRight className="ml-0.5 h-3.5 w-3.5" />
            </button>
          }
          icon={<Users className="h-4 w-4" />}
          iconClass="bg-tinta-biru/10 text-tinta-biru"
        />
        <StatCard
          label="Total PPh Potput"
          value={formatRupiah(totalPotput)}
          sub={
            <button
              type="button"
              onClick={() => onNavigate('potput')}
              className="inline-flex items-center font-semibold text-tinta-biru hover:underline"
            >
              {myPotput.length} bukti potong <ArrowUpRight className="ml-0.5 h-3.5 w-3.5" />
            </button>
          }
          icon={<ReceiptText className="h-4 w-4" />}
          iconClass="bg-tinta-biru/10 text-tinta-biru"
        />
        <StatCard
          label={`PPN ${masaPajakAktif}`}
          value={formatRupiah(ppnSpt.ppnKurangLebihBayar)}
          accent={ppnSpt.ppnKurangLebihBayar > 0 ? 'text-bahaya' : 'text-aman'}
          sub={
            <button
              type="button"
              onClick={() => onNavigate('ppn')}
              className="inline-flex items-center font-semibold text-aman hover:underline"
            >
              {ppnSpt.ppnKurangLebihBayar > 0 ? 'Kurang bayar' : 'Lebih bayar / nihil'}{' '}
              <ArrowUpRight className="ml-0.5 h-3.5 w-3.5" />
            </button>
          }
          icon={<FileCode2 className="h-4 w-4" />}
          iconClass="bg-aman-lembut text-aman"
        />
        <StatCard
          label="PPh Final UMKM"
          value={myUmkm ? formatRupiah(totalUmkm) : '—'}
          sub={
            <button
              type="button"
              onClick={() => onNavigate('umkm')}
              className="inline-flex items-center font-semibold text-awas hover:underline"
            >
              {myUmkm
                ? `WP ${myUmkm.profile.jenisWp === 'OP' ? 'Orang Pribadi' : 'Badan'}`
                : 'Belum ada data UMKM'}{' '}
              <ArrowUpRight className="ml-0.5 h-3.5 w-3.5" />
            </button>
          }
          icon={<Store className="h-4 w-4" />}
          iconClass="bg-awas-lembut text-awas"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card
            title="Estimasi Beban Pajak Tahunan"
            subtitle={`Agregat seluruh modul untuk ${profile.nama} — total ${formatRupiah(totalSemuaPajak)}`}
            icon={<TrendingUp className="h-5 w-5 text-tinta-lemah" />}
          >
            <div className="space-y-4">
              {chartCategories.map((cat) => {
                const widthPct = Math.max(cat.value > 0 ? 4 : 0, (cat.value / maxChartValue) * 100);
                const sharePct = totalSemuaPajak > 0 ? (cat.value / totalSemuaPajak) * 100 : 0;
                return (
                  <div key={cat.label}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => onNavigate(cat.tab)}
                        className="font-semibold text-tinta hover:text-tinta hover:underline"
                      >
                        {cat.label}
                      </button>
                      <span className="font-bold text-tinta">
                        {formatRupiah(cat.value)}{' '}
                        <span className="font-normal text-tinta-lemah">
                          ({formatPercent(sharePct)})
                        </span>
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-meja">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${cat.color}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {badanResult && (
              <div className="mt-5">
                <KeyValue
                  rows={[
                    {
                      label: 'PPh Badan terutang',
                      value: formatRupiah(badanResult.pphBadanTerutang),
                    },
                    {
                      label: 'Status PPh Badan',
                      value:
                        badanResult.pphKurangLebihBayar >= 0
                          ? `Kurang bayar ${formatRupiah(badanResult.pphKurangLebihBayar)}`
                          : `Lebih bayar ${formatRupiah(Math.abs(badanResult.pphKurangLebihBayar))}`,
                      tone: badanResult.pphKurangLebihBayar >= 0 ? 'rose' : 'emerald',
                    },
                  ]}
                />
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card
            title="Batas Waktu Terdekat"
            subtitle={`Ambang peringatan ${reminderLeadDays} hari`}
            icon={<CalendarClock className="h-5 w-5 text-awas" />}
            actions={
              <button
                type="button"
                onClick={() => onNavigate('kalender')}
                className="text-xs font-semibold text-aman hover:underline"
              >
                Kalender lengkap
              </button>
            }
          >
            <div className="space-y-2">
              {deadlines.length === 0 ? (
                <p className="py-6 text-center text-xs text-tinta-lemah">
                  Tidak ada batas waktu dalam rentang ini.
                </p>
              ) : (
                deadlines.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onNavigate('kalender')}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-garis px-3 py-2.5 text-left transition hover:bg-meja"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-tinta">{d.label}</div>
                      <div className="text-[11px] text-tinta-lemah">
                        {d.jenis} • {d.masaPajak} • {formatDateId(d.tanggalAcuan)}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge tone={STATUS_TONE[d.status]}>{STATUS_LABEL[d.status]}</Badge>
                      <span className="text-[10px] text-tinta-lemah">
                        {d.sisaHari >= 0 ? `${d.sisaHari} hari lagi` : `lewat ${Math.abs(d.sisaHari)} hari`}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      {myUmkm && umkmSummary && (
        <Card
          title="Monitoring Omzet Tahunan UMKM (PP 55/2022)"
          subtitle={`${myUmkm.profile.namaUsaha} • Tahun Pajak ${myUmkm.profile.tahunPajak}`}
          actions={
            <button
              type="button"
              onClick={() => onNavigate('umkm')}
              className="text-xs font-semibold text-awas hover:underline"
            >
              Update omzet bulanan
            </button>
          }
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="text-xs text-tinta-lemah">
              Akumulasi omzet:{' '}
              <strong className="text-tinta">{formatRupiah(umkmSummary.totalOmzet)}</strong> (
              {formatPercent(umkmSummary.persentaseTerhadapPlafon)} dari Rp 4,8 M)
            </div>
            {umkmSummary.statusPlafon === 'aman' ? (
              <Badge tone="emerald">
                <CheckCircle2 className="h-3.5 w-3.5" /> Dalam plafon
              </Badge>
            ) : (
              <Badge tone="amber">
                <AlertTriangle className="h-3.5 w-3.5" />
                {umkmSummary.statusPlafon === 'melebihi'
                  ? 'Melebihi Rp 4,8 M'
                  : 'Mendekati plafon Rp 4,8 M'}
              </Badge>
            )}
          </div>

          <div className="relative mt-5">
            <div className="h-4 w-full overflow-hidden rounded-full bg-meja">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  umkmSummary.statusPlafon === 'melebihi'
                    ? 'bg-bahaya-lembut0'
                    : umkmSummary.statusPlafon === 'mendekati'
                      ? 'bg-awas-lembut0'
                      : 'bg-aman-lembut0'
                }`}
                style={{ width: `${omzetPercent}%` }}
              />
            </div>
            <div
              className="absolute top-0 h-4 border-r-2 border-dashed border-tinta"
              style={{ left: `${freeMarkerPercent}%` }}
              title="Batas bebas pajak WP OP: Rp 500.000.000"
            />
            <div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-tinta-lemah">
              <span>Rp 0</span>
              <span className="font-medium text-tinta">
                Bebas pajak WP OP: {formatRupiah(UMKM_FREE_THRESHOLD_OP)}
              </span>
              <span className="font-semibold text-tinta">
                Plafon: {formatRupiah(UMKM_MAX_OMZET_LIMIT)}
              </span>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card
            title="5 Aktivitas Pencatatan Terbaru"
            subtitle="Riwayat pemotongan, faktur, dan kode billing terakhir"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-garis text-xs font-semibold text-tinta-lemah uppercase">
                    <th className="py-2.5 pr-3">Tanggal</th>
                    <th className="py-2.5 pr-3">Modul</th>
                    <th className="py-2.5 pr-3">Keterangan</th>
                    <th className="py-2.5 text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {activities.length === 0 ? (
                    <EmptyRow colSpan={4} message="Belum ada aktivitas pencatatan pajak." />
                  ) : (
                    activities.map((act) => (
                      <tr
                        key={act.id}
                        onClick={() => onNavigate(act.targetTab)}
                        className="cursor-pointer transition hover:bg-meja"
                      >
                        <td className="py-3 pr-3 text-xs whitespace-nowrap text-tinta-lemah">
                          {formatDateId(act.createdAt)}
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <Badge tone="slate">{act.modul}</Badge>
                        </td>
                        <td className="py-3 pr-3 text-xs font-medium text-tinta">
                          {act.deskripsi}
                        </td>
                        <td className="py-3 text-right text-xs font-bold whitespace-nowrap text-tinta">
                          {formatRupiah(act.nilai)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card
            title="Checklist Kepatuhan"
            subtitle="Ringkasan status administrasi wajib pajak aktif"
            icon={<Wallet className="h-5 w-5 text-tinta-lemah" />}
          >
            <div className="space-y-3">
              {checklist.map((item) => (
                <div
                  key={item.label}
                  className="flex items-start justify-between gap-3 rounded-xl border border-garis p-3"
                >
                  <div className="flex items-start gap-2">
                    {item.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-aman" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-awas" />
                    )}
                    <span className="text-xs text-tinta">{item.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.tab)}
                    className="shrink-0 text-[11px] font-semibold text-aman hover:underline"
                  >
                    Buka
                  </button>
                </div>
              ))}

              <InfoBanner tone="slate" title="Kewajiban pajak" icon={<Landmark className="h-4 w-4" />}>
                Pelaporan dan penyetoran resmi dilakukan melalui Coretax DJP. Dashboard ini
                merangkum data yang Anda catat di aplikasi.
              </InfoBanner>
            </div>
          </Card>
        </div>
      </div>

      <Card
        title="Rekap Tahunan"
        subtitle={`PPN per masa + akumulasi PPh ${tahunPajakAktif}`}
        actions={
          <button type="button" onClick={handleExportTahunan} className="inline-flex items-center gap-1.5 rounded-[12px] border border-garis-kuat bg-field px-3 py-1.5 text-xs font-semibold text-tinta transition hover:bg-meja">
            <FileSpreadsheet className="h-4 w-4 text-kuningan-tua" />
            Ekspor Excel
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="lg:col-span-3">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={tableHeadClass}>
                    <th className={thClass}>Masa</th>
                    <th className={thRightClass}>PPN Keluaran</th>
                    <th className={thRightClass}>PPN Masukan</th>
                    <th className={thRightClass}>Kurang/Lebih Bayar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {ppnTahun.map((s) => (
                    <tr key={s.masaPajak} className="hover:bg-meja">
                      <td className="py-2 pr-3 font-medium text-tinta">{s.masaPajak}</td>
                      <td className="py-2 pr-3 text-right text-tinta">{formatRupiah(s.ppnKeluaran)}</td>
                      <td className="py-2 pr-3 text-right text-tinta">{formatRupiah(s.ppnMasukan)}</td>
                      <td className={`py-2 text-right font-semibold ${s.ppnKurangLebihBayar > 0 ? 'text-bahaya' : 'text-aman'}`}>
                        {formatRupiah(s.ppnKurangLebihBayar)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-garis-kuat bg-meja font-bold">
                    <td className="py-2 pr-3">TOTAL</td>
                    <td className="py-2 pr-3 text-right">{formatRupiah(ppnTahun.reduce((s, x) => s + x.ppnKeluaran, 0))}</td>
                    <td className="py-2 pr-3 text-right">{formatRupiah(ppnTahun.reduce((s, x) => s + x.ppnMasukan, 0))}</td>
                    <td className="py-2 text-right">{formatRupiah(ppnTahun.reduce((s, x) => s + x.ppnKurangLebihBayar, 0))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl border border-garis bg-meja p-3 text-xs">
              <span className="text-tinta-lemah">Akumulasi PPh 21</span>
              <p className="mt-0.5 font-bold text-tinta">{formatRupiah(totalPph21Thn)}</p>
            </div>
            <div className="rounded-xl border border-garis bg-meja p-3 text-xs">
              <span className="text-tinta-lemah">Akumulasi Potput</span>
              <p className="mt-0.5 font-bold text-tinta">{formatRupiah(totalPotputThn)}</p>
            </div>
            <div className="rounded-xl border border-garis bg-meja p-3 text-xs">
              <span className="text-tinta-lemah">PPN Masukan (gabungan)</span>
              <p className="mt-0.5 font-bold text-tinta">
                {formatRupiah(ppnTahun.reduce((s, x) => s + x.ppnMasukan, 0))}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Perbandingan Wajib Pajak" subtitle="Akumulasi per WP (tahun aktif)">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={tableHeadClass}>
                <th className={thClass}>Wajib Pajak</th>
                <th className={thRightClass}>PPh 21</th>
                <th className={thRightClass}>Potput</th>
                <th className={thRightClass}>UMKM</th>
                <th className={thRightClass}>Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-garis">
              {wpSummary.map((w) => (
                <tr key={w.id} className="hover:bg-meja">
                  <td className="py-2 pr-3">
                    <div className="font-semibold text-tinta">{w.nama}</div>
                    <div className="text-[11px] text-tinta-lemah">
                      {w.jenisWp === 'OP' ? 'Orang Pribadi' : 'Badan'}
                    </div>
                  </td>
                  <td className="py-2 pr-3 text-right text-tinta">{formatRupiah(w.pph21)}</td>
                  <td className="py-2 pr-3 text-right text-tinta">{formatRupiah(w.potput)}</td>
                  <td className="py-2 pr-3 text-right text-tinta">{formatRupiah(w.umkmTotal)}</td>
                  <td className="py-2 text-right font-bold text-tinta">
                    {formatRupiah(w.pph21 + w.potput + w.umkmTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
