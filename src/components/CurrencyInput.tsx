import React from 'react';

interface CurrencyInputProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
}

/**
 * Formats integer cents cleanly as Brazilian Real (R$) as the user types,
 * keeping keyboard input fast and preventing negative or NaN values.
 */
export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  id,
  label,
  value,
  onChange,
  required = false,
  disabled = false,
  hint,
}) => {
  const safeValue = Number.isFinite(value) && value >= 0 ? value : 0;
  const formatted = safeValue.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) {
      onChange(0);
      return;
    }
    const cents = parseInt(digits, 10);
    if (!Number.isFinite(cents)) return;
    onChange(Number((cents / 100).toFixed(2)));
  };

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
      >
        {label}
        {required && <span className="text-[var(--color-negative)] ml-0.5">*</span>}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--color-ink-muted)]">
          R$
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          disabled={disabled}
          value={formatted}
          onChange={handleChange}
          className="w-full h-10 pl-9 pr-3 text-sm font-mono-num text-right text-[var(--color-ink)] bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none disabled:bg-[var(--color-surface-subtle)] disabled:text-[var(--color-ink-muted)] transition-colors"
        />
      </div>
      {hint && <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">{hint}</p>}
    </div>
  );
};
