import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { KpiCard } from '../components/KpiCard';
import { PeriodFilterBar } from '../components/PeriodFilterBar';
import {
  BudgetsConversionChart,
  GoalsProgressChart,
  MonthlyComparisonChart,
  RevenueByModalityDonut,
  RevenueEvolutionChart,
  SalesQuantityBarChart,
} from '../components/SalesCharts';
import { useData } from '../contexts/DataContext';
import { computeMonthlySummaries } from '../utils/calculations';
import { formatCurrency, formatInteger, formatPercent } from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const {
    storeSales,
    filteredSales,
    kpis,
    canWriteSales,
    loading,
    error,
    refreshData,
    setDemoMode,
    isDemoMode,
  } = useData();
  const navigate = useNavigate();

  const monthlySummaries = useMemo(
    () => computeMonthlySummaries(storeSales),
    [storeSales]
  );

  const hasAnySales = storeSales.length > 0;

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--color-ink)] tracking-tight">
            Dashboard Comercial
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
            Visão consolidada de faturamento, vendas por modalidade, conversão operacional e metas.
          </p>
        </div>

        {canWriteSales && (
          <button
            type="button"
            onClick={() => navigate('/lancamento')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Novo lançamento
          </button>
        )}
      </div>

      {/* Global Filters */}
      <PeriodFilterBar />

      {/* Error State */}
      {error && (
        <div className="bg-[var(--color-negative-bg)] border border-[var(--color-negative-border)] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--color-negative)]">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refreshData()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[var(--color-negative-border)] rounded-lg hover:bg-red-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !hasAnySales ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-[104px] bg-white border border-[var(--color-border)] rounded-xl p-5 animate-pulse"
            >
              <div className="h-3 w-24 bg-slate-200 rounded mb-4" />
              <div className="h-6 w-32 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      ) : !hasAnySales ? (
        <EmptyState
          title="Nenhum lançamento registrado ainda"
          description={
            canWriteSales
              ? 'Sua base oficial está vazia e pronta para uso. Registre o primeiro dia de vendas ou ative o modo demonstração isolado para visualizar os gráficos com dados de exemplo.'
              : 'Ainda não há lançamentos registrados para esta unidade. Assim que um administrador ou lojista registrar as vendas, os indicadores aparecerão aqui.'
          }
          actionLabel={canWriteSales ? 'Realizar primeiro lançamento' : undefined}
          onAction={canWriteSales ? () => navigate('/lancamento') : undefined}
          secondaryLabel={!isDemoMode ? 'Explorar modo demonstração' : undefined}
          onSecondaryAction={!isDemoMode ? () => setDemoMode(true) : undefined}
        />
      ) : (
        <>
          {/* 8 Main KPI Cards */}
          <section aria-label="Indicadores principais" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              label="Faturamento total"
              value={formatCurrency(kpis.totalRevenue)}
              subtitle={`${kpis.daysWithRecords} ${kpis.daysWithRecords === 1 ? 'dia com registro' : 'dias com registro'}`}
            />
            <KpiCard
              label="Quantidade total de vendas"
              value={formatInteger(kpis.totalSalesCount)}
              subtitle="Convertidos + Store+ + Loja física"
            />
            <KpiCard
              label="Total de orçamentos realizados"
              value={formatInteger(kpis.budgetsCreated)}
              subtitle="Não somado ao faturamento"
            />
            <KpiCard
              label="Total de orçamentos convertidos"
              value={formatInteger(kpis.budgetsConverted)}
              subtitle={formatCurrency(kpis.budgetSalesAmount)}
            />
            <KpiCard
              label="Taxa de conversão operacional"
              value={formatPercent(kpis.operationalConversionRate)}
              subtitle="Conversão operacional por período"
              tone={
                kpis.budgetsCreated === 0
                  ? 'default'
                  : kpis.operationalConversionRate >= 30
                    ? 'positive'
                    : 'default'
              }
            />
            <KpiCard
              label="Ticket médio geral"
              value={formatCurrency(kpis.averageTicket)}
              subtitle="Faturamento total ÷ qtd. vendas"
            />
            <KpiCard
              label="Meta mensal"
              value={kpis.hasGoal ? formatCurrency(kpis.revenueGoal) : 'Não definida'}
              subtitle={kpis.hasGoal ? 'Meta cadastrada no período' : 'Configure em Metas'}
            />
            <KpiCard
              label="Atingimento da meta"
              value={kpis.hasGoal ? formatPercent(kpis.goalAttainmentPct) : '—'}
              subtitle={
                !kpis.hasGoal
                  ? 'Sem meta para comparar'
                  : kpis.goalAttainmentPct >= 100
                    ? 'Meta alcançada'
                    : `Faltam ${formatCurrency(kpis.revenueGoal - kpis.totalRevenue)}`
              }
              tone={
                !kpis.hasGoal
                  ? 'default'
                  : kpis.goalAttainmentPct >= 100
                    ? 'positive'
                    : kpis.goalAttainmentPct >= 70
                      ? 'default'
                      : 'warning'
              }
            />
          </section>

          {/* 6 BI Charts */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <RevenueEvolutionChart sales={filteredSales} />
            <RevenueByModalityDonut kpis={kpis} />
            <SalesQuantityBarChart kpis={kpis} />
            <BudgetsConversionChart sales={filteredSales} />
            <MonthlyComparisonChart summaries={monthlySummaries} />
            <GoalsProgressChart kpis={kpis} />
          </section>
        </>
      )}
    </div>
  );
};
