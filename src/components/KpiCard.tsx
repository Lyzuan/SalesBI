import React from 'react';

interface KpiCardProps {
  label: string;
  value: string;
  subtitle?: string;
  tone?: 'default' | 'positive' | 'negative' | 'warning';
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtitle,
  tone = 'default',
}) => {
  const valueClass =
    tone === 'positive'
      ? 'text-[var(--color-positive)]'
      : tone === 'negative'
        ? 'text-[var(--color-negative)]'
        : tone === 'warning'
          ? 'text-[var(--color-warning)]'
          : 'text-[var(--color-ink)]';

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-4 sm:p-5 flex flex-col justify-between min-w-0">
      <span className="text-xs font-medium text-[var(--color-ink-muted)] truncate">
        {label}
      </span>
      <div className={`mt-2 text-xl sm:text-2xl font-bold font-mono-num tracking-tight truncate ${valueClass}`}>
        {value}
      </div>
      {subtitle && (
        <span className="mt-1.5 text-xs text-[var(--color-ink-secondary)] leading-snug line-clamp-1">
          {subtitle}
        </span>
      )}
    </div>
  );
};
