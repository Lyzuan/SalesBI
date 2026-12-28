import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardPlus,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { ROLE_LABELS } from '../utils/constants';
import { formatDateRangeLabel } from '../utils/dateFilters';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, requires: 'read' as const },
  { to: '/lancamento', label: 'Lançamento diário', icon: ClipboardPlus, requires: 'write' as const },
  { to: '/historico', label: 'Histórico', icon: History, requires: 'read' as const },
  { to: '/analises', label: 'Análises BI', icon: TrendingUp, requires: 'read' as const },
  { to: '/metas', label: 'Metas', icon: Target, requires: 'read' as const },
  { to: '/relatorios', label: 'Relatórios', icon: FileSpreadsheet, requires: 'read' as const },
  { to: '/configuracoes', label: 'Configurações', icon: Settings, requires: 'admin' as const },
];

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const {
    profile,
    userRole,
    canWriteSales,
    canManageAdmin,
    stores,
    activeStoreId,
    setActiveStoreId,
    dateRange,
    isDemoMode,
    setDemoMode,
  } = useData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const displayName = profile?.name || user?.displayName || user?.email?.split('@')[0] || 'Usuário';
  const roleLabel = userRole ? ROLE_LABELS[userRole] : '';

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.requires === 'admin') return canManageAdmin;
    if (item.requires === 'write') return canWriteSales;
    return true;
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderNav = (onSelect?: () => void) => (
    <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Menu principal">
      {visibleNavItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onSelect}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[var(--color-petrol-700)] text-white'
                  : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]'
              }`
            }
          >
            <Icon className="w-[18px] h-[18px] shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[var(--color-canvas)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[var(--sidebar-width)] lg:fixed lg:inset-y-0 lg:left-0 bg-[var(--color-surface)] border-r border-[var(--color-border)] z-30 no-print">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-[var(--color-border)] shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[var(--color-petrol-700)] text-white flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-[var(--color-ink)] whitespace-nowrap">
            Sales BI
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNav()}</div>

        {/* Store indicator / selector */}
        <div className="p-4 border-t border-[var(--color-border)] space-y-2.5">
          {stores.length > 0 && (
            <div>
              <label
                htmlFor="sidebar-store-select"
                className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--color-ink-muted)] mb-1"
              >
                <Building2 className="w-3.5 h-3.5" />
                Unidade ativa
              </label>
              <select
                id="sidebar-store-select"
                value={activeStoreId}
                onChange={(e) => setActiveStoreId(e.target.value)}
                disabled={isDemoMode}
                className="w-full h-9 px-2.5 text-xs font-medium text-[var(--color-ink)] bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none disabled:opacity-75"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {profile?.companyName && (
            <p className="text-[11px] text-[var(--color-ink-muted)] truncate">
              {profile.companyName}
            </p>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] bg-[var(--color-surface)] h-full flex flex-col border-r border-[var(--color-border)] shadow-xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--color-border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[var(--color-petrol-700)] text-white flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <span className="font-display text-base font-bold text-[var(--color-ink)]">
                  Sales BI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-lg"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNav(() => setMobileOpen(false))}</div>
            {stores.length > 0 && (
              <div className="p-4 border-t border-[var(--color-border)]">
                <label className="block text-[11px] font-medium text-[var(--color-ink-muted)] mb-1">
                  Unidade ativa
                </label>
                <select
                  value={activeStoreId}
                  onChange={(e) => setActiveStoreId(e.target.value)}
                  disabled={isDemoMode}
                  className="w-full h-9 px-2.5 text-xs font-medium bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-lg"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[var(--sidebar-width)]">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] rounded-lg"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <span className="lg:hidden font-display text-sm font-bold text-[var(--color-ink)] mr-2">
                Sales BI
              </span>
              <span className="text-xs text-[var(--color-ink-muted)] font-mono-num whitespace-nowrap">
                Período: <strong className="font-semibold text-[var(--color-ink)]">{formatDateRangeLabel(dateRange)}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex flex-col items-end min-w-0">
              <span className="text-xs font-semibold text-[var(--color-ink)] truncate max-w-[180px]">
                {displayName}
              </span>
              <span className="text-[11px] text-[var(--color-ink-muted)] truncate max-w-[220px]">
                {roleLabel ? `${roleLabel} · ` : ''}{user?.email}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-negative)] border border-[var(--color-border)] hover:border-[var(--color-negative-border)] bg-white rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </header>

        {/* Demo Mode Banner (explicit separation from official records) */}
        {isDemoMode && (
          <div className="bg-[var(--color-warning-bg)] border-b border-[var(--color-warning-border)] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-warning)] no-print">
            <span>
              <strong>Modo demonstração ativo:</strong> os números exibidos são fictícios e isolados da sua base oficial no banco de dados.
            </span>
            <button
              type="button"
              onClick={() => setDemoMode(false)}
              className="font-semibold underline hover:opacity-80 whitespace-nowrap"
            >
              Voltar aos dados reais
            </button>
          </div>
        )}

        {/* Active Page */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
