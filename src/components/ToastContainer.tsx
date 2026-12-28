import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useData } from '../contexts/DataContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useData();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === 'success'
            ? 'border-[var(--color-positive-border)] bg-white text-[var(--color-ink)]'
            : toast.type === 'error'
              ? 'border-[var(--color-negative-border)] bg-white text-[var(--color-ink)]'
              : 'border-[var(--color-petrol-200)] bg-white text-[var(--color-ink)]';

        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-[var(--color-positive)] shrink-0 mt-0.5" />
          ) : toast.type === 'error' ? (
            <XCircle className="w-5 h-5 text-[var(--color-negative)] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-5 h-5 text-[var(--color-petrol-500)] shrink-0 mt-0.5" />
          );

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-sm transition-all ${styles}`}
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.message && (
                <p className="text-xs text-[var(--color-ink-secondary)] mt-0.5 leading-relaxed">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] p-0.5 rounded"
              aria-label="Fechar notificação"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
