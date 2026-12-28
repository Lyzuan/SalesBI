import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ToastContainer';
import { AuthProvider } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import { AppLayout } from './layouts/AppLayout';
import { BiAnalyticsPage } from './pages/BiAnalyticsPage';
import { DailyEntryPage } from './pages/DailyEntryPage';
import { DashboardPage } from './pages/DashboardPage';
import { GoalsPage } from './pages/GoalsPage';
import { HistoryPage } from './pages/HistoryPage';
import { LoginPage } from './pages/LoginPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { isFirebaseConfigured } from './services/firebase';
import { UserRole } from './types/sales';

const REQUIRED_ENV_VARS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_DATABASE_ID',
];

export default function App() {
  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen bg-[var(--color-canvas)] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-[var(--color-border)] rounded-xl p-8 space-y-4">
          <h1 className="text-lg font-semibold text-[var(--color-ink)]">
            Configuração do Firebase pendente
          </h1>
          <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
            Para proteger o repositório público, os dados de conexão do Firebase não ficam gravados no código. Adicione as variáveis abaixo nas configurações de ambiente da sua hospedagem (ex.: Vercel → Settings → Environment Variables) e faça um novo deploy:
          </p>
          <ul className="bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-lg p-4 space-y-1.5 font-mono text-xs text-[var(--color-ink)]">
            {REQUIRED_ENV_VARS.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
            Depois, adicione o domínio publicado em Firebase Console → Authentication → Settings → Authorized domains.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <AuthProvider>
        <DataProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route
                  path="/lancamento"
                  element={
                    <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.LOJISTA]}>
                      <DailyEntryPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/historico" element={<HistoryPage />} />
                <Route path="/analises" element={<BiAnalyticsPage />} />
                <Route path="/metas" element={<GoalsPage />} />
                <Route path="/relatorios" element={<ReportsPage />} />
                <Route
                  path="/configuracoes"
                  element={
                    <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <ToastContainer />
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
