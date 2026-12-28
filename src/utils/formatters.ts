import { MONTH_NAMES_FULL, MONTH_NAMES_SHORT } from './constants';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const brlCompactFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const intFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
});

const pctFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return brlFormatter.format(safe);
}

export function formatCurrencyCompact(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return brlCompactFormatter.format(safe);
}

export function formatInteger(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return intFormatter.format(safe);
}

export function formatPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${pctFormatter.format(safe)}%`;
}

/** Converts YYYY-MM-DD to DD/MM/YYYY safely without timezone drift. */
export function formatDateBR(isoDate: string): string {
  if (!isoDate || isoDate.length < 10) return isoDate;
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

/** Converts YYYY-MM-DD to DD/MM for compact chart axes. */
export function formatShortDateBR(isoDate: string): string {
  if (!isoDate || isoDate.length < 10) return isoDate;
  const [, m, d] = isoDate.slice(0, 10).split('-');
  if (!m || !d) return isoDate;
  return `${d}/${m}`;
}

/** Converts YYYY-MM to "Dez/2026". */
export function formatMonthShort(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (!y || idx < 0 || idx > 11) return ym;
  return `${MONTH_NAMES_SHORT[idx]}/${y}`;
}

/** Converts YYYY-MM to "Dezembro de 2026". */
export function formatMonthFull(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (!y || idx < 0 || idx > 11) return ym;
  return `${MONTH_NAMES_FULL[idx]} de ${y}`;
}

/** Sanitizes a CSV cell to prevent formula injection and properly escape quotes/semicolons. */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
