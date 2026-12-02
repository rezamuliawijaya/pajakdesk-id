import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

/* ============================================================================
 * Primitif UI — gaya FreeBuff (tema terang).
 * Brand hijau #6DA34D, latar #F5F5F7, kartu putih, tinta #2C2C33,
 * garis #E3E3E8. Radius kontrol 12px, kartu 16px. Status hijau/amber/merah.
 * ==========================================================================*/

export const inputClass =
  'w-full rounded-[12px] border border-garis-kuat bg-field px-3 py-2 text-sm text-tinta placeholder:text-tinta-lemah/60 transition focus:border-kuningan focus:outline-none focus:ring-2 focus:ring-kuningan/25';

export const inputSmClass =
  'w-full rounded-[10px] border border-garis-kuat bg-field px-2.5 py-1.5 text-xs text-tinta placeholder:text-tinta-lemah/60 focus:border-kuningan focus:outline-none focus:ring-2 focus:ring-kuningan/25';

export const monoInputClass = `${inputClass} font-mono`;

export const labelClass = 'mb-1.5 block text-xs font-semibold text-tinta';

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-[12px] bg-tinta-biru px-4 py-2 text-sm font-semibold text-white shadow-kartu transition hover:bg-kuningan focus:outline-none focus-visible:ring-2 focus-visible:ring-kuningan focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50';

export const btnSecondary =
  'inline-flex items-center gap-1.5 rounded-[12px] border border-garis-kuat bg-field px-3 py-1.5 text-xs font-semibold text-tinta transition hover:bg-meja focus:outline-none focus-visible:ring-2 focus-visible:ring-kuningan';

export const btnGhost =
  'inline-flex items-center gap-1.5 rounded-[10px] border border-garis bg-transparent px-2.5 py-1.5 text-xs font-semibold text-tinta transition hover:bg-meja focus:outline-none focus-visible:ring-2 focus-visible:ring-kuningan';

export const btnDangerIcon =
  'inline-flex rounded-[8px] p-1 text-bahaya transition hover:bg-bahaya-lembut';

export const tableHeadClass =
  'border-b border-garis-kuat text-left text-xs font-semibold text-tinta-lemah uppercase tracking-wide';

export const thClass = 'py-2 pr-3';
export const thRightClass = 'py-2 pr-3 text-right';

/* -------------------------------------------------------------------------- */
/* Badge                                                                       */
/* --------------------------------------------------------------------------*/

type Tone = 'slate' | 'emerald' | 'blue' | 'amber' | 'rose' | 'violet' | 'cyan';

const TONE_BADGE: Record<Tone, string> = {
  slate: 'bg-meja text-tinta',
  emerald: 'bg-aman-lembut text-aman',
  blue: 'bg-tinta-biru/10 text-kuningan-tua',
  amber: 'bg-awas-lembut text-awas',
  rose: 'bg-bahaya-lembut text-bahaya',
  violet: 'bg-tinta-biru/10 text-kuningan-tua',
  cyan: 'bg-tinta-biru/10 text-kuningan-tua',
};

export const Badge: React.FC<{ tone?: Tone; children: React.ReactNode; className?: string }> = ({
  tone = 'slate',
  children,
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${TONE_BADGE[tone]} ${className}`}
  >
    {children}
  </span>
);

/* -------------------------------------------------------------------------- */
/* Kartu                                                                       */
/* --------------------------------------------------------------------------*/

interface CardProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  actions,
  icon,
  children,
  className = '',
  bodyClassName = 'mt-4',
}) => (
  <section className={`print-card rounded-2xl border border-garis bg-kertas p-5 shadow-kartu ${className}`}>
    {(title || actions) && (
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-garis pb-3">
        <div className="flex items-start gap-2.5">
          {icon}
          <div>
            {title && <h3 className="text-sm font-bold tracking-tight text-tinta">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-xs text-tinta-lemah">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    )}
    <div className={bodyClassName}>{children}</div>
  </section>
);

export const StatCard: React.FC<{
  label: string;
  value: string;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  iconClass?: string;
  accent?: string;
}> = ({ label, value, sub, icon, iconClass = 'bg-tinta-biru/10 text-kuningan-tua', accent }) => (
  <div className="rounded-2xl border border-garis bg-kertas p-4 shadow-kartu">
    <div className="flex items-center justify-between">
      <span className="text-xs font-semibold text-tinta-lemah uppercase">{label}</span>
      {icon && <span className={`rounded-xl p-2 ${iconClass}`}>{icon}</span>}
    </div>
    <p className={`angka mt-2 text-xl font-bold tracking-tight ${accent ?? 'text-tinta'}`}>{value}</p>
    {sub && <div className="mt-1.5 text-xs text-tinta-lemah">{sub}</div>}
  </div>
);

/* -------------------------------------------------------------------------- */
/* Bidang                                                                      */
/* --------------------------------------------------------------------------*/

export const Field: React.FC<{
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}> = ({ label, hint, error, children, className = '' }) => (
  <div className={className}>
    <div className="mb-1 flex items-center justify-between">
      <label className="text-xs font-semibold text-tinta">{label}</label>
      {hint && <span className="text-[11px] text-tinta-lemah">{hint}</span>}
    </div>
    {children}
    {error && <p className="mt-1 text-[11px] font-medium text-bahaya">{error}</p>}
  </div>
);

export const ErrorBanner: React.FC<{ message: string | null }> = ({ message }) =>
  message ? (
    <div className="flex items-center gap-2 rounded-xl border border-bahaya/30 bg-bahaya-lembut px-3.5 py-2.5 text-xs font-medium text-bahaya">
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  ) : null;

const TONE_BANNER: Record<Tone, string> = {
  slate: 'border-garis bg-meja text-tinta',
  emerald: 'border-aman/30 bg-aman-lembut text-aman',
  blue: 'border-tinta-biru/30 bg-tinta-biru/10 text-kuningan-tua',
  amber: 'border-awas/30 bg-awas-lembut text-awas',
  rose: 'border-bahaya/30 bg-bahaya-lembut text-bahaya',
  violet: 'border-tinta-biru/30 bg-tinta-biru/10 text-kuningan-tua',
  cyan: 'border-tinta-biru/30 bg-tinta-biru/10 text-kuningan-tua',
};

export const InfoBanner: React.FC<{
  tone?: Tone;
  title?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}> = ({ tone = 'emerald', title, icon, children }) => (
  <div className={`flex items-start gap-3 rounded-xl border p-4 text-xs ${TONE_BANNER[tone]}`}>
    {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
    <div>
      {title && <p className="font-bold">{title}</p>}
      <div className={title ? 'mt-0.5 opacity-90' : ''}>{children}</div>
    </div>
  </div>
);

export const EmptyRow: React.FC<{ colSpan: number; message: string }> = ({
  colSpan,
  message,
}) => (
  <tr>
    <td colSpan={colSpan} className="py-8 text-center text-xs text-tinta-lemah">
      {message}
    </td>
  </tr>
);

export const Modal: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
  actions?: React.ReactNode;
}> = ({ open, title, subtitle, onClose, children, maxWidth = 'max-w-3xl', actions }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/50 p-4 print:static print:bg-transparent print:p-0">
      <div
        className={`print-card w-full ${maxWidth} max-h-[92vh] overflow-y-auto rounded-2xl bg-kertas p-5 shadow-naik`}
      >
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-garis pb-3">
          <div>
            <span className="text-sm font-bold text-tinta">{title}</span>
            {subtitle && <p className="text-[11px] text-tinta-lemah">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            {actions}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-tinta-lemah hover:bg-meja"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
};

export const PageGrid: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <div className={`grid grid-cols-1 gap-6 xl:grid-cols-12 ${className}`}>{children}</div>;

export const SubTabs: React.FC<{
  items: { id: string; label: string; sub?: string }[];
  active: string;
  onChange: (id: string) => void;
}> = ({ items, active, onChange }) => (
  <div className="no-print flex flex-wrap gap-2 border-b border-garis pb-3">
    {items.map((item) => (
      <button
        key={item.id}
        type="button"
        onClick={() => onChange(item.id)}
        className={`rounded-full px-4 py-2 text-left text-sm font-semibold transition ${
          active === item.id
            ? 'bg-tinta-biru text-white shadow-kartu'
            : 'text-tinta-lemah hover:bg-meja hover:text-tinta'
        }`}
      >
        <span className="block">{item.label}</span>
        {item.sub && (
          <span
            className={`block text-[10px] font-normal ${
              active === item.id ? 'text-white/80' : 'text-tinta-lemah'
            }`}
          >
            {item.sub}
          </span>
        )}
      </button>
    ))}
  </div>
);

export const KeyValue: React.FC<{
  rows: { label: string; value: React.ReactNode; strong?: boolean; tone?: 'rose' | 'emerald' | 'slate' }[];
  className?: string;
}> = ({ rows, className = '' }) => (
  <div className={`divide-y divide-garis text-sm ${className}`}>
    {rows.map((row) => (
      <div
        key={row.label}
        className={`flex items-start justify-between gap-4 py-2 ${
          row.strong ? 'bg-meja px-2 font-bold' : ''
        }`}
      >
        <span className={row.strong ? 'text-tinta' : 'text-tinta-lemah'}>{row.label}</span>
        <span
          className={`angka ${
            row.tone === 'rose'
              ? 'text-bahaya'
              : row.tone === 'emerald'
                ? 'font-semibold text-aman'
                : 'font-semibold text-tinta'
          }`}
        >
          {row.value}
        </span>
      </div>
    ))}
  </div>
);
