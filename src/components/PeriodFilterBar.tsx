import React from 'react';
import { Calendar } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { PeriodPreset } from '../types/sales';
import { PERIOD_OPTIONS } from '../utils/constants';

export const PeriodFilterBar: React.FC = () => {
  const { dateRange, setPreset, setCustomRange } = useData();

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-3 no-print">
      <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
        {PERIOD_OPTIONS.map((opt) => {
          const active = dateRange.preset === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPreset(opt.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[var(--color-petrol-700)] text-white'
                  : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 shrink-0 border-t lg:border-t-0 border-[var(--color-border)] pt-2.5 lg:pt-0">
        <Calendar className="w-4 h-4 text-[var(--color-ink-muted)] shrink-0" />
        <input
          type="date"
          aria-label="Data inicial"
          value={dateRange.startDate}
          onChange={(e) => setCustomRange(e.target.value, dateRange.endDate)}
          className="h-8 px-2.5 text-xs font-mono-num text-[var(--color-ink)] bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-md focus:border-[var(--color-petrol-500)] focus:outline-none"
        />
        <span className="text-xs text-[var(--color-ink-muted)]">até</span>
        <input
          type="date"
          aria-label="Data final"
          value={dateRange.endDate}
          onChange={(e) => setCustomRange(dateRange.startDate, e.target.value)}
          className="h-8 px-2.5 text-xs font-mono-num text-[var(--color-ink)] bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-md focus:border-[var(--color-petrol-500)] focus:outline-none"
        />
      </div>
    </div>
  );
};
