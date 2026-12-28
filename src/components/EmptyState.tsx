import React from 'react';
import { BarChart3, Plus, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
}) => {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-6 py-12 text-center">
      <div className="w-12 h-12 rounded-xl bg-[var(--color-petrol-50)] text-[var(--color-petrol-700)] flex items-center justify-center mx-auto mb-4">
        <BarChart3 className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-[var(--color-ink)] mb-1.5">{title}</h3>
      <p className="text-sm text-[var(--color-ink-secondary)] max-w-md mx-auto leading-relaxed mb-6">
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--color-petrol-700)] bg-[var(--color-petrol-50)] hover:bg-[var(--color-petrol-100)] rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
