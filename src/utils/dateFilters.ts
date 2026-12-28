import { DateRange, PeriodPreset } from '../types/sales';
import { formatDateBR } from './formatters';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toIsoMonth(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function parseIsoDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function getCurrentMonthIso(): string {
  return toIsoMonth(new Date());
}

export function getDateRangeForPreset(preset: PeriodPreset, customStart?: string, customEnd?: string): DateRange {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (preset) {
    case PeriodPreset.TODAY: {
      const iso = toIsoDate(today);
      return { preset, startDate: iso, endDate: iso };
    }
    case PeriodPreset.YESTERDAY: {
      const y = new Date(today);
      y.setDate(y.getDate() - 1);
      const iso = toIsoDate(y);
      return { preset, startDate: iso, endDate: iso };
    }
    case PeriodPreset.CURRENT_WEEK: {
      // Monday-based business week
      const day = today.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(today);
      monday.setDate(today.getDate() + diffToMonday);
      return { preset, startDate: toIsoDate(monday), endDate: toIsoDate(today) };
    }
    case PeriodPreset.CURRENT_MONTH: {
      const first = new Date(today.getFullYear(), today.getMonth(), 1);
      const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return { preset, startDate: toIsoDate(first), endDate: toIsoDate(last) };
    }
    case PeriodPreset.PREVIOUS_MONTH: {
      const first = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const last = new Date(today.getFullYear(), today.getMonth(), 0);
      return { preset, startDate: toIsoDate(first), endDate: toIsoDate(last) };
    }
    case PeriodPreset.LAST_30_DAYS: {
      const start = new Date(today);
      start.setDate(today.getDate() - 29);
      return { preset, startDate: toIsoDate(start), endDate: toIsoDate(today) };
    }
    case PeriodPreset.CURRENT_YEAR: {
      const first = new Date(today.getFullYear(), 0, 1);
      const last = new Date(today.getFullYear(), 11, 31);
      return { preset, startDate: toIsoDate(first), endDate: toIsoDate(last) };
    }
    case PeriodPreset.CUSTOM: {
      const fallbackStart = toIsoDate(new Date(today.getFullYear(), today.getMonth(), 1));
      const fallbackEnd = toIsoDate(today);
      const startDate = customStart || fallbackStart;
      const endDate = customEnd || fallbackEnd;
      if (startDate > endDate) {
        return { preset, startDate: endDate, endDate: startDate };
      }
      return { preset, startDate, endDate };
    }
  }
}

export function getDaysInMonth(referenceMonth: string): number {
  const [y, m] = referenceMonth.split('-').map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate();
}

export function getElapsedDaysInMonth(referenceMonth: string): number {
  const totalDays = getDaysInMonth(referenceMonth);
  const currentMonth = getCurrentMonthIso();
  if (referenceMonth < currentMonth) return totalDays;
  if (referenceMonth > currentMonth) return 0;
  return new Date().getDate();
}

/** Returns all unique YYYY-MM months touched by a DateRange (inclusive). */
export function getMonthsInRange(range: DateRange): string[] {
  const months: string[] = [];
  const start = parseIsoDate(range.startDate);
  const end = parseIsoDate(range.endDate);
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const limit = new Date(end.getFullYear(), end.getMonth(), 1);
  while (cursor <= limit) {
    months.push(toIsoMonth(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return months;
}

export function formatDateRangeLabel(range: DateRange): string {
  if (range.startDate === range.endDate) {
    return formatDateBR(range.startDate);
  }
  return `${formatDateBR(range.startDate)} – ${formatDateBR(range.endDate)}`;
}

export function getPreviousMonthIso(referenceMonth: string): string {
  const [y, m] = referenceMonth.split('-').map(Number);
  const d = new Date(y, (m || 1) - 2, 1);
  return toIsoMonth(d);
}
