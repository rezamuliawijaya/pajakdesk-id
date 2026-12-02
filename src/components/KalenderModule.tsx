import React, { useMemo, useState } from 'react';
import { CalendarClock, FileSpreadsheet, ChevronLeft, ChevronRight } from 'lucide-react';
import type { NavTab } from '../types/tax';
import {
  Badge,
  Card,
  InfoBanner,
  PageGrid,
  StatCard,
  btnSecondary,
  tableHeadClass,
  thClass,
} from './ui/primitives';
import { exportToExcel, formatDateId } from '../utils/formatters';
import {
  daysUntil,
  generateComplianceCalendar,
  getStatusJatuhTempo,
  getUpcomingDeadlines,
} from '../utils/tax/kalender';
import type { JenisKewajiban, StatusJatuhTempo } from '../utils/tax/kalender';

interface KalenderModuleProps {
  tahun: number;
  leadDays: number;
  onNavigate: (tab: NavTab) => void;
}

const JENIS_LIST: JenisKewajiban[] = [
  'PPh 21',
  'PPh 23/26',
  'PPh 4(2)',
  'PPN',
  'Bea Meterai',
  'PPh 25',
  'SPT Tahunan',
];

const STATUS_TONE: Record<StatusJatuhTempo, 'rose' | 'amber' | 'emerald'> = {
  terlambat: 'rose',
  'hari-ini': 'amber',
  segera: 'amber',
  aman: 'emerald',
};

const STATUS_LABEL: Record<StatusJatuhTempo, string> = {
  terlambat: 'Terlambat',
  'hari-ini': 'Hari ini',
  segera: 'Segera',
  aman: 'Aman',
};

const JENIS_TONE: Record<JenisKewajiban, 'blue' | 'violet' | 'amber' | 'emerald' | 'cyan' | 'slate' | 'rose'> = {
  'PPh 21': 'blue',
  'PPh 23/26': 'violet',
  'PPh 4(2)': 'amber',
  PPN: 'emerald',
  'Bea Meterai': 'cyan',
  'PPh 25': 'slate',
  'SPT Tahunan': 'rose',
};

const BULAN_ORDER = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const KalenderModule: React.FC<KalenderModuleProps> = ({
  tahun,
  leadDays,
  onNavigate,
}) => {
  const [tahunAcuan, setTahunAcuan] = useState<number>(tahun);
  const [filter, setFilter] = useState<'Semua' | JenisKewajiban>('Semua');

  const items = useMemo(() => generateComplianceCalendar(tahunAcuan), [tahunAcuan]);
  const upcoming = useMemo(
    () => getUpcomingDeadlines(tahunAcuan, leadDays, undefined, 8),
    [tahunAcuan, leadDays]
  );

  const filtered = useMemo(
    () => (filter === 'Semua' ? items : items.filter((i) => i.jenis === filter)),
    [items, filter]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    filtered.forEach((item) => {
      const key = BULAN_ORDER.includes(item.masaPajak) ? item.masaPajak : 'Tahunan';
      map.set(key, [...(map.get(key) ?? []), item]);
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered]);

  const counts = useMemo(() => {
    const acc: Record<StatusJatuhTempo, number> = {
      terlambat: 0,
      'hari-ini': 0,
      segera: 0,
      aman: 0,
    };
    items.forEach((item) => {
      acc[getStatusJatuhTempo(item.tanggalLapor, leadDays)] += 1;
    });
    return acc;
  }, [items, leadDays]);

  const handleExport = () => {
    const rows = filtered.map((item) => ({
      Kewajiban: item.label,
      Jenis: item.jenis,
      'Masa Pajak': item.masaPajak,
      'Tahun Pajak': item.tahunPajak,
      'Batas Bayar': item.tanggalBayar ?? '-',
      'Batas Lapor': item.tanggalLapor,
      Status: STATUS_LABEL[getStatusJatuhTempo(item.tanggalLapor, leadDays)],
    }));
    exportToExcel(rows, `Kalender ${tahunAcuan}`, `Kalender_Pajak_${tahunAcuan}.xlsx`);
  };

  const monthsShown = BULAN_ORDER.filter((b) => grouped.has(b));
  const hasTahunan = grouped.has('Tahunan');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Terlambat"
          value={String(counts.terlambat)}
          accent="text-bahaya"
          sub="Batas lapor sudah lewat"
        />
        <StatCard
          label="Hari Ini"
          value={String(counts['hari-ini'])}
          accent="text-awas"
          sub="Jatuh tempo hari ini"
        />
        <StatCard
          label={`Segera (≤ ${leadDays} hari)`}
          value={String(counts.segera)}
          accent="text-awas"
          sub="Perlu disiapkan"
        />
        <StatCard
          label="Aman"
          value={String(counts.aman)}
          accent="text-aman"
          sub={`Total ${items.length} kewajiban setahun`}
        />
      </div>

      <Card
        title="Batas Waktu Terdekat"
        subtitle={`Ambang peringatan ${leadDays} hari — tahun acuan ${tahunAcuan}`}
        icon={<CalendarClock className="h-5 w-5 text-awas" />}
        actions={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTahunAcuan((y) => y - 1)}
              className={btnSecondary}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="rounded-lg border border-garis px-3 py-1.5 text-xs font-semibold text-tinta">
              {tahunAcuan}
            </span>
            <button
              type="button"
              onClick={() => setTahunAcuan((y) => y + 1)}
              className={btnSecondary}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {upcoming.length === 0 ? (
            <p className="py-6 text-center text-xs text-tinta-lemah">
              Tidak ada batas waktu dalam rentang ini.
            </p>
          ) : (
            upcoming.map((d) => (
              <div
                key={d.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-garis p-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={JENIS_TONE[d.jenis]}>{d.jenis}</Badge>
                    <span className="text-xs font-semibold text-tinta">{d.label}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-tinta-lemah">
                    {d.masaPajak} • {formatDateId(d.tanggalAcuan)}
                    {d.tanggalBayar ? ` (bayar ${formatDateId(d.tanggalBayar)})` : ''}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge tone={STATUS_TONE[d.status]}>{STATUS_LABEL[d.status]}</Badge>
                  <span className="text-[10px] text-tinta-lemah">
                    {d.sisaHari >= 0
                      ? `${d.sisaHari} hari lagi`
                      : `lewat ${Math.abs(d.sisaHari)} hari`}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card
        title="Kalender Kepatuhan Setahun"
        subtitle={`${filtered.length} kewajiban ditampilkan`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setFilter('Semua')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                filter === 'Semua'
                  ? 'bg-tinta-biru text-kertas'
                  : 'bg-meja text-tinta-lemah hover:bg-garis'
              }`}
            >
              Semua
            </button>
            {JENIS_LIST.map((jenis) => (
              <button
                key={jenis}
                type="button"
                onClick={() => setFilter(jenis)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  filter === jenis
                    ? 'bg-tinta-biru text-kertas'
                    : 'bg-meja text-tinta-lemah hover:bg-garis'
                }`}
              >
                {jenis}
              </button>
            ))}
            <button type="button" onClick={handleExport} className={btnSecondary}>
              <FileSpreadsheet className="h-4 w-4 text-aman" />
              Excel
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {monthsShown.map((bulan) => {
            const rows = grouped.get(bulan) ?? [];
            return (
              <div key={bulan} className="rounded-xl border border-garis">
                <div className="border-b border-garis bg-meja px-3 py-2 text-xs font-bold text-tinta">
                  {bulan}
                </div>
                <div className="divide-y divide-garis">
                  {rows.map((item) => {
                    const status = getStatusJatuhTempo(item.tanggalLapor, leadDays);
                    return (
                      <div key={item.id} className="px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone={JENIS_TONE[item.jenis]}>{item.jenis}</Badge>
                          <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
                        </div>
                        <p className="mt-1 text-[11px] font-medium text-tinta">{item.label}</p>
                        <p className="text-[10px] text-tinta-lemah">
                          Bayar {item.tanggalBayar ? formatDateId(item.tanggalBayar) : '-'} • Lapor{' '}
                          {formatDateId(item.tanggalLapor)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {hasTahunan && (
            <div className="rounded-xl border border-bahaya/30">
              <div className="border-b border-bahaya/20 bg-bahaya-lembut px-3 py-2 text-xs font-bold text-bahaya">
                SPT Tahunan
              </div>
              <div className="divide-y divide-bahaya/20">
                {(grouped.get('Tahunan') ?? []).map((item) => {
                  const status = getStatusJatuhTempo(item.tanggalLapor, leadDays);
                  const sisa = daysUntil(item.tanggalLapor);
                  return (
                    <div key={item.id} className="px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="rose">{item.jenis}</Badge>
                        <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
                      </div>
                      <p className="mt-1 text-[11px] font-medium text-tinta">{item.label}</p>
                      <p className="text-[10px] text-tinta-lemah">
                        Batas {formatDateId(item.tanggalLapor)} •{' '}
                        {sisa >= 0 ? `${sisa} hari lagi` : `lewat ${Math.abs(sisa)} hari`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </Card>

      <PageGrid>
        <div className="xl:col-span-7">
          <Card title="Pintasan Modul Terkait">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['pph21', 'PPh 21 / 26'],
                  ['potput', 'Potput Unifikasi'],
                  ['ppn', 'PPN & Faktur'],
                  ['pphBadan', 'PPh Badan'],
                  ['umkm', 'PPh Final UMKM'],
                  ['billing', 'e-Billing'],
                  ['arsip', 'Arsip Dokumen'],
                ] as [NavTab, string][]
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onNavigate(tab)}
                  className={btnSecondary}
                >
                  {label}
                </button>
              ))}
            </div>
          </Card>
        </div>
        <div className="xl:col-span-5">
          <Card title="Aturan Umum Jatuh Tempo">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={tableHeadClass}>
                  <th className={thClass}>Kewajiban</th>
                  <th className={thClass}>Batas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {[
                  ['PPh 21 / 23 / 26 / 4(2)', 'Setor tgl 10, lapor tgl 20 bulan berikutnya'],
                  ['PPN & PPnBM', 'Setor & lapor akhir bulan berikutnya'],
                  ['Bea Meterai', 'Setor tgl 15, lapor tgl 20 bulan berikutnya'],
                  ['PPh 25', 'Setor tgl 15 bulan berikutnya'],
                  ['SPT Tahunan OP', '31 Maret tahun berikutnya'],
                  ['SPT Tahunan Badan', '30 April tahun berikutnya'],
                ].map(([k, v]) => (
                  <tr key={k}>
                    <td className="py-2 pr-3 font-semibold text-tinta">{k}</td>
                    <td className="py-2 text-tinta-lemah">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3">
              <InfoBanner tone="amber">
                Jika batas waktu jatuh pada hari libur, penyetoran dan pelaporan dapat dilakukan pada
                hari kerja berikutnya. Tanggal di atas adalah acuan umum; verifikasi dengan ketentuan
                DJP terbaru.
              </InfoBanner>
            </div>
          </Card>
        </div>
      </PageGrid>
    </div>
  );
};
