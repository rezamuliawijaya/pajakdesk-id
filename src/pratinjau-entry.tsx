import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { BRAND } from './config/brand';
import {
  IkonMerek,
  IkonLembar,
  IkonRingkasan,
  IkonKartuIdentitas,
  IkonBuktiPotong,
  IkonTumpukNota,
  IkonBertahap,
  IkonDuaArah,
  IkonUsaha,
  IkonKodeSetoran,
  IkonKalender,
  IkonBerkas,
  IkonKalkulator,
  IkonUnduh,
  IkonUnggah,
  IkonKembalikanAwal,
  IkonTutup,
  IkonMenu,
  IkonTurunKe,
  IkonTambah,
  IkonHapus,
  IkonCetak,
  IkonCari,
  IkonPeringatan,
  IkonAman,
} from './components/ui/icons';

const IKON: [string, React.FC<{ className?: string }>][] = [
  ['IkonRingkasan', IkonRingkasan],
  ['IkonKartuIdentitas', IkonKartuIdentitas],
  ['IkonBuktiPotong', IkonBuktiPotong],
  ['IkonTumpukNota', IkonTumpukNota],
  ['IkonBertahap', IkonBertahap],
  ['IkonDuaArah', IkonDuaArah],
  ['IkonUsaha', IkonUsaha],
  ['IkonKodeSetoran', IkonKodeSetoran],
  ['IkonKalender', IkonKalender],
  ['IkonBerkas', IkonBerkas],
  ['IkonKalkulator', IkonKalkulator],
  ['IkonLembar', IkonLembar],
  ['IkonUnduh', IkonUnduh],
  ['IkonUnggah', IkonUnggah],
  ['IkonKembalikanAwal', IkonKembalikanAwal],
  ['IkonTutup', IkonTutup],
  ['IkonMenu', IkonMenu],
  ['IkonTurunKe', IkonTurunKe],
  ['IkonTambah', IkonTambah],
  ['IkonHapus', IkonHapus],
  ['IkonCetak', IkonCetak],
  ['IkonCari', IkonCari],
  ['IkonPeringatan', IkonPeringatan],
  ['IkonAman', IkonAman],
];

const PALET: [string, string][] = [
  ['meja', 'var(--color-meja)'],
  ['kertas', 'var(--color-kertas)'],
  ['tinta', 'var(--color-tinta)'],
  ['tinta-lemah', 'var(--color-tinta-lemah)'],
  ['garis', 'var(--color-garis)'],
  ['garis-kuat', 'var(--color-garis-kuat)'],
  ['tinta-biru', 'var(--color-tinta-biru)'],
  ['kuningan', 'var(--color-kuningan)'],
  ['kuningan-tua', 'var(--color-kuningan-tua)'],
  ['kuningan-muda', 'var(--color-kuningan-muda)'],
  ['aman', 'var(--color-aman)'],
  ['aman-lembut', 'var(--color-aman-lembut)'],
  ['awas', 'var(--color-awas)'],
  ['awas-lembut', 'var(--color-awas-lembut)'],
  ['bahaya', 'var(--color-bahaya)'],
  ['bahaya-lembut', 'var(--color-bahaya-lembut)'],
];

function Pratinjau() {
  return (
    <div className="min-h-screen bg-meja p-6 sm:p-10">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Merek */}
        <header className="flex items-center gap-4 rounded-kartu border border-garis bg-kertas p-5">
          <IkonMerek className="h-14 w-14" />
          <div>
            <h1 className="text-2xl font-bold text-tinta">{BRAND.nama}</h1>
            <p className="text-sm text-tinta-lemah">{BRAND.tagline}</p>
          </div>
        </header>

        {/* Ikon */}
        <section className="rounded-kartu border border-garis bg-kertas p-5">
          <h2 className="mb-1 text-lg font-bold text-tinta">Set ikon</h2>
          <p className="mb-5 text-xs text-tinta-lemah">
            Ujung persegi, tebal 1,5, grid 24. Dianjurkan pada 20px di navigasi.
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {IKON.map(([nama, Ikon]) => (
              <div
                key={nama}
                className="flex flex-col items-center gap-2 rounded-kartu border border-garis px-2 py-3 text-center"
              >
                <div className="flex items-end gap-2 text-tinta">
                  <Ikon className="h-8 w-8" />
                  <Ikon className="h-5 w-5" />
                  <Ikon className="h-4 w-4" />
                </div>
                <code className="font-mono text-[10px] text-tinta-lemah">{nama}</code>
              </div>
            ))}
          </div>
        </section>

        {/* Palet */}
        <section className="rounded-kartu border border-garis bg-kertas p-5">
          <h2 className="mb-4 text-lg font-bold text-tinta">Palet</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PALET.map(([nama, nilai]) => (
              <div key={nama}>
                <div
                  className="h-14 rounded-kartu border border-garis-kuat"
                  style={{ background: nilai }}
                />
                <code className="mt-1 block font-mono text-[10px] text-tinta-lemah">
                  {nama}
                </code>
              </div>
            ))}
          </div>
        </section>

        {/* Tipografi dan angka */}
        <section className="rounded-kartu border border-garis bg-kertas p-5">
          <h2 className="mb-4 text-lg font-bold text-tinta">Tipografi</h2>
          <p className="font-judul text-2xl text-tinta">
            PPh 21 masa November 2026, Pasal 17
          </p>
          <p className="mt-2 text-sm text-tinta">
            Isi tabel dan label memakai sans sistem pada 12 sampai 14px supaya
            formulir padat tetap terbaca.
          </p>
          <p className="mt-2 font-mono text-sm text-tinta">
            NPWP 0123456789012000 &middot; NITKU 0123456789012000000001
          </p>
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="border-b border-garis-kuat text-left text-xs text-tinta-lemah">
                <th className="py-2 pr-3 font-semibold">Uraian</th>
                <th className="py-2 text-right font-semibold">Nilai</th>
              </tr>
            </thead>
            <tbody className="text-tinta">
              <tr className="border-b border-garis">
                <td className="py-2 pr-3">Penghasilan bruto</td>
                <td className="py-2 text-right">18.000.000</td>
              </tr>
              <tr>
                <td className="py-2 pr-3">PPh 21 terutang</td>
                <td className="py-2 text-right">987.500</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Komponen arah */}
        <section className="space-y-4">
          <div className="rounded-kartu border border-garis bg-kertas">
            <div className="flex items-center gap-3 border-b border-garis px-5 py-3">
              <code className="font-mono text-xs text-kuningan-tua">01</code>
              <h3 className="flex-1 text-base font-bold text-tinta">
                Bukti potong PPh 21
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-tombol bg-aman-lembut px-2 py-0.5 text-xs font-semibold text-aman">
                <IkonAman className="h-3.5 w-3.5" /> Tersimpan
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-tombol bg-awas-lembut px-2 py-0.5 text-xs font-semibold text-awas">
                <IkonPeringatan className="h-3.5 w-3.5" /> Jatuh tempo 9 hari
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-tombol bg-bahaya-lembut px-2 py-0.5 text-xs font-semibold text-bahaya">
                Melebihi plafon
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 px-5 py-4">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-tombol bg-tinta-biru px-4 py-2 text-sm font-semibold text-kertas hover:bg-tinta"
              >
                <IkonTambah className="h-4 w-4" /> Catat pemotongan
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-tombol border border-garis-kuat px-3 py-2 text-sm font-semibold text-tinta hover:bg-meja"
              >
                <IkonCetak className="h-4 w-4" /> Cetak bukti potong
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-tombol border border-bahaya px-3 py-2 text-sm font-semibold text-bahaya hover:bg-bahaya-lembut"
              >
                <IkonHapus className="h-4 w-4" /> Hapus
              </button>
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-2 rounded-tombol border border-garis px-3 py-2 text-sm font-semibold text-tinta-lemah"
              >
                Nonaktif
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-kartu border border-garis bg-kertas p-4">
            <input
              aria-label="Contoh bidang teks"
              placeholder="0123456789012000"
              className="w-64 rounded-tombol border border-garis-kuat bg-kertas px-3 py-2 font-mono text-sm text-tinta placeholder:text-tinta-lemah"
            />
            <span className="text-xs text-tinta-lemah">
              Fokus bidang ini dengan Tab untuk melihat cincin kuningan.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Pratinjau;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Pratinjau />
  </StrictMode>
);
