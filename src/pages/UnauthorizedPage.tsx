import React from 'react';
import { Lock, LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';

export const UnauthorizedPage: React.FC = () => {
  const { user, logout } = useAuth();
  const { accessGrant, refreshData, loading } = useData();

  const isSuspended = Boolean(accessGrant && !accessGrant.isActive);

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[var(--color-border)] rounded-2xl p-8 text-center">
        <div className="w-12 h-12 rounded-xl bg-[var(--color-warning-bg)] text-[var(--color-warning)] flex items-center justify-center mx-auto mb-4">
          <Lock className="w-6 h-6" />
        </div>

        <h1 className="font-display text-xl font-bold text-[var(--color-ink)]">
          {isSuspended ? 'Acesso suspenso' : 'Acesso aguardando liberação'}
        </h1>

        <p className="mt-2.5 text-sm text-[var(--color-ink-secondary)] leading-relaxed">
          {isSuspended
            ? 'O seu acesso ao Sales BI está temporariamente desativado. Entre em contato com um administrador para reativação.'
            : 'Sua conta Google está autenticada, mas ainda não foi autorizada para visualizar os dados comerciais desta empresa.'}
        </p>

        <div className="mt-5 p-3 rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-border)] text-xs text-[var(--color-ink)] font-mono-num">
          {user?.email}
        </div>

        <p className="mt-3 text-xs text-[var(--color-ink-muted)] leading-relaxed">
          Solicite ao administrador que autorize este e-mail em <strong>Configurações → Acessos</strong> e clique em verificar novamente.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void refreshData()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Verificar novamente
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--color-ink-secondary)] bg-white border border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </div>
    </div>
  );
};
