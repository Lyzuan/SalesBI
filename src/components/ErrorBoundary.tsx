import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Ocorreu um erro inesperado ao exibir esta tela.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error?.includes('permission')) {
        message = 'Erro de permissão ao acessar os dados. Verifique sua sessão e tente novamente.';
      }
    } catch {
      if (error.message?.includes('Configuração do Firebase ausente')) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled UI Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--color-canvas)] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[var(--color-border)] rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-[var(--color-negative-bg)] text-[var(--color-negative)] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold text-[var(--color-ink)] mb-2">
              Algo deu errado
            </h1>
            <p className="text-sm text-[var(--color-ink-secondary)] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Recarregar aplicação
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
