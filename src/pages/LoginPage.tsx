import React from 'react';
import { Navigate } from 'react-router-dom';
import { BarChart3, FileSpreadsheet, Lock, Target, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage: React.FC = () => {
  const { user, authReady, signingIn, authError, signInWithGoogle } = useAuth();

  if (authReady && user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] grid lg:grid-cols-12">
      {/* Left Brand / Overview Panel */}
      <div className="hidden lg:flex lg:col-span-7 bg-[var(--color-petrol-800)] text-white flex-col justify-between p-12 xl:p-16">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <span className="font-display text-xl font-bold tracking-tight">Sales BI</span>
        </div>

        <div className="max-w-xl">
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight [text-wrap:balance]">
            Gestão comercial clara para decisões baseadas em dados reais.
          </h1>
          <p className="mt-5 text-base text-slate-200 leading-relaxed">
            Registre diariamente orçamentos, vendas Store+ e loja física. Acompanhe indicadores BI,
            metas mensais e gere planilhas Excel e relatórios executivos em PDF prontos para reuniões.
          </p>

          <div className="mt-10 grid sm:grid-cols-3 gap-6 border-t border-white/15 pt-8">
            <div>
              <TrendingUp className="w-5 h-5 text-sky-300 mb-2" />
              <h2 className="text-sm font-semibold">Indicadores BI</h2>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Faturamento, conversão operacional e ticket médio por modalidade.
              </p>
            </div>
            <div>
              <Target className="w-5 h-5 text-sky-300 mb-2" />
              <h2 className="text-sm font-semibold">Metas e ritmo</h2>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Acompanhamento mensal e projeção estimada de fechamento.
              </p>
            </div>
            <div>
              <FileSpreadsheet className="w-5 h-5 text-sky-300 mb-2" />
              <h2 className="text-sm font-semibold">Excel, CSV e PDF</h2>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Planilha com 7 abas e fórmulas compatíveis com Google Planilhas.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Lock className="w-3.5 h-3.5" />
          <span>Dados protegidos por autenticação individual e regras de acesso por usuário.</span>
        </div>
      </div>

      {/* Right Sign-in Panel */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-8 sm:p-10">
          <div className="flex items-center gap-2.5 lg:hidden mb-8">
            <div className="w-9 h-9 rounded-lg bg-[var(--color-petrol-700)] text-white flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <span className="font-display text-lg font-bold text-[var(--color-ink)]">Sales BI</span>
          </div>

          <h2 className="font-display text-2xl font-bold text-[var(--color-ink)]">
            Acessar painel comercial
          </h2>
          <p className="mt-2 text-sm text-[var(--color-ink-secondary)] leading-relaxed">
            Entre com sua conta Google para acessar seus lançamentos diários, metas e relatórios salvos na nuvem.
          </p>

          {authError && (
            <div className="mt-5 p-3.5 rounded-lg bg-[var(--color-negative-bg)] border border-[var(--color-negative-border)] text-xs text-[var(--color-negative)]">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn || !authReady}
            onClick={signInWithGoogle}
            className="mt-7 w-full h-11 px-4 flex items-center justify-center gap-3 text-sm font-semibold text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] disabled:opacity-60 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
              />
            </svg>
            {signingIn ? 'Conectando...' : 'Entrar com Google'}
          </button>

          <p className="mt-6 text-xs text-[var(--color-ink-muted)] leading-relaxed">
            O acesso aos dados é restrito aos e-mails Google autorizados pelo administrador (perfis Administrador, Lojista e Visualizador).
          </p>
        </div>
      </div>
    </div>
  );
};
