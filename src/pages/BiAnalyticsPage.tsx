import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../components/EmptyState';
import { KpiCard } from '../components/KpiCard';
import { PeriodFilterBar } from '../components/PeriodFilterBar';
import { ChartCard } from '../components/SalesCharts';
import { useData } from '../contexts/DataContext';
import {
  buildDailySeries,
  computeMonthlySummaries,
  computeWeekdayBreakdown,
} from '../utils/calculations';
import { CHART_COLORS } from '../utils/constants';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatInteger,
  formatPercent,
  formatShortDateBR,
} from '../utils/formatters';

export const BiAnalyticsPage: React.FC = () => {
  const { storeSales, filteredSales, kpis, canWriteSales } = useData();
  const navigate = useNavigate();

  const dailySeries = useMemo(
    () =>
      buildDailySeries(filteredSales).map((d) => ({
        date: formatShortDateBR(d.saleDate),
        orcamentos: d.budgetSalesAmount,
        storePlus: d.storePlusAmount,
        fisica: d.physicalSalesAmount,
      })),
    [filteredSales]
  );

  const weekdayData = useMemo(
    () => computeWeekdayBreakdown(filteredSales),
    [filteredSales]
  );

  const monthlySummaries = useMemo(
    () => computeMonthlySummaries(storeSales).slice().reverse(),
    [storeSales]
  );

  const avgTicketByModality = useMemo(
    () => [
      { modalidade: 'Orçamentos', ticket: Number(kpis.budgetAverageTicket.toFixed(2)) },
      { modalidade: 'Store+', ticket: Number(kpis.storePlusAverageTicket.toFixed(2)) },
      { modalidade: 'Loja Física', ticket: Number(kpis.physicalAverageTicket.toFixed(2)) },
    ],
    [kpis]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--color-ink)] tracking-tight">
          Análises BI
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
          Análise aprofundada de ticket médio, mix de modalidades, desempenho por dia da semana e evolução mensal.
        </p>
      </div>

      <PeriodFilterBar />

      {storeSales.length === 0 ? (
        <EmptyState
          title="Sem dados para análise BI"
          description={
            canWriteSales
              ? 'Cadastre lançamentos diários para desbloquear comparativos de ticket médio, mix por modalidade e sazonalidade semanal.'
              : 'Assim que um administrador ou lojista registrar as vendas, os comparativos aparecerão aqui.'
          }
          actionLabel={canWriteSales ? 'Realizar primeiro lançamento' : undefined}
          onAction={canWriteSales ? () => navigate('/lancamento') : undefined}
        />
      ) : (
        <>
          {/* Ticket Médio por Modalidade */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              label="Ticket médio geral"
              value={formatCurrency(kpis.averageTicket)}
              subtitle={`${formatInteger(kpis.totalSalesCount)} vendas efetivas`}
            />
            <KpiCard
              label="Ticket médio — Orçamentos"
              value={formatCurrency(kpis.budgetAverageTicket)}
              subtitle={`${formatPercent(kpis.budgetSharePct)} do faturamento`}
            />
            <KpiCard
              label="Ticket médio — Store+"
              value={formatCurrency(kpis.storePlusAverageTicket)}
              subtitle={`${formatPercent(kpis.storePlusSharePct)} do faturamento`}
            />
            <KpiCard
              label="Ticket médio — Loja Física"
              value={formatCurrency(kpis.physicalAverageTicket)}
              subtitle={`${formatPercent(kpis.physicalSharePct)} do faturamento`}
            />
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Stacked revenue mix by day */}
            <ChartCard
              title="Composição diária por modalidade"
              subtitle="Contribuição financeira de cada canal no período"
            >
              {dailySeries.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[var(--color-ink-muted)] bg-[var(--color-surface-subtle)] rounded-lg">
                  Sem dados no período selecionado
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: CHART_COLORS.axis }} tickLine={false} />
                    <YAxis
                      tickFormatter={(v: number) => formatCurrencyCompact(v)}
                      tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
                      tickLine={false}
                      axisLine={false}
                      width={66}
                    />
                    <Tooltip
                      formatter={(value, name) => [formatCurrency(Number(value) || 0), name]}
                      contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="orcamentos" name="Orçamentos" stackId="a" fill={CHART_COLORS.budgets} />
                    <Bar dataKey="storePlus" name="Store+" stackId="a" fill={CHART_COLORS.storePlus} />
                    <Bar dataKey="fisica" name="Loja Física" stackId="a" fill={CHART_COLORS.physical} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            {/* Average ticket comparison */}
            <ChartCard
              title="Ticket médio por modalidade"
              subtitle="Valor médio por venda efetiva em cada canal"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={avgTicketByModality} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="modalidade" tick={{ fontSize: 12, fill: CHART_COLORS.axis }} tickLine={false} />
                  <YAxis
                    tickFormatter={(v: number) => formatCurrencyCompact(v)}
                    tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
                    tickLine={false}
                    axisLine={false}
                    width={66}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(Number(value) || 0), 'Ticket médio']}
                    contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                  />
                  <Bar dataKey="ticket" fill={CHART_COLORS.storePlus} radius={[6, 6, 0, 0]} maxBarSize={64} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Weekday revenue average */}
            <ChartCard
              title="Faturamento médio por dia da semana"
              subtitle="Identificação de dias com maior demanda comercial no período"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekdayData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: CHART_COLORS.axis }} tickLine={false} />
                  <YAxis
                    tickFormatter={(v: number) => formatCurrencyCompact(v)}
                    tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
                    tickLine={false}
                    axisLine={false}
                    width={66}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(Number(value) || 0), 'Média diária']}
                    contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                  />
                  <Bar dataKey="avgDailyRevenue" fill={CHART_COLORS.budgets} radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Modality breakdown table */}
            <div className="bg-white border border-[var(--color-border)] rounded-xl p-5 flex flex-col">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-[var(--color-ink)]">
                  Resumo por modalidade
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                  Participação percentual e ticket médio no período selecionado
                </p>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-[var(--color-ink-muted)]">
                      <th className="py-2.5 text-left font-semibold">Modalidade</th>
                      <th className="py-2.5 text-right font-semibold">Qtd.</th>
                      <th className="py-2.5 text-right font-semibold">Faturamento</th>
                      <th className="py-2.5 text-right font-semibold">Partic.</th>
                      <th className="py-2.5 text-right font-semibold">Ticket</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    <tr>
                      <td className="py-3 font-medium text-[var(--color-ink)]">Orçamentos convertidos</td>
                      <td className="py-3 text-right font-mono-num">{formatInteger(kpis.budgetsConverted)}</td>
                      <td className="py-3 text-right font-mono-num">{formatCurrency(kpis.budgetSalesAmount)}</td>
                      <td className="py-3 text-right font-mono-num">{formatPercent(kpis.budgetSharePct)}</td>
                      <td className="py-3 text-right font-mono-num">{formatCurrency(kpis.budgetAverageTicket)}</td>
                    </tr>
                    <tr>
                      <td className="py-3 font-medium text-[var(--color-ink)]">Store+</td>
                      <td className="py-3 text-right font-mono-num">{formatInteger(kpis.storePlusQuantity)}</td>
                      <td className="py-3 text-right font-mono-num">{formatCurrency(kpis.storePlusAmount)}</td>
                      <td className="py-3 text-right font-mono-num">{formatPercent(kpis.storePlusSharePct)}</td>
                      <td className="py-3 text-right font-mono-num">{formatCurrency(kpis.storePlusAverageTicket)}</td>
                    </tr>
                    <tr>
                      <td className="py-3 font-medium text-[var(--color-ink)]">Loja Física</td>
                      <td className="py-3 text-right font-mono-num">{formatInteger(kpis.physicalSalesQuantity)}</td>
                      <td className="py-3 text-right font-mono-num">{formatCurrency(kpis.physicalSalesAmount)}</td>
                      <td className="py-3 text-right font-mono-num">{formatPercent(kpis.physicalSharePct)}</td>
                      <td className="py-3 text-right font-mono-num">{formatCurrency(kpis.physicalAverageTicket)}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[var(--color-border-strong)] font-semibold text-[var(--color-ink)]">
                      <td className="py-3">Total consolidado</td>
                      <td className="py-3 text-right font-mono-num">{formatInteger(kpis.totalSalesCount)}</td>
                      <td className="py-3 text-right font-mono-num">{formatCurrency(kpis.totalRevenue)}</td>
                      <td className="py-3 text-right font-mono-num">{kpis.totalRevenue > 0 ? '100,0%' : '0,0%'}</td>
                      <td className="py-3 text-right font-mono-num">{formatCurrency(kpis.averageTicket)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="mt-3 text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                Nota: a conversão operacional ({formatPercent(kpis.operationalConversionRate)}) divide
                orçamentos convertidos pelos realizados no mesmo período agregado.
              </p>
            </div>
          </div>

          {/* Monthly Consolidated Comparison Table */}
          <div className="bg-white border border-[var(--color-border)] rounded-xl overflow-hidden">
            <div className="p-5 border-b border-[var(--color-border)]">
              <h3 className="text-sm font-semibold text-[var(--color-ink)]">
                Comparativo mensal histórico
              </h3>
              <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                Evolução consolidada mês a mês com variação percentual em relação ao mês anterior
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--color-surface-subtle)] border-b border-[var(--color-border)] text-[var(--color-ink-secondary)]">
                    <th className="py-3 px-4 text-left font-semibold">Mês</th>
                    <th className="py-3 px-3 text-right font-semibold">Faturamento</th>
                    <th className="py-3 px-3 text-right font-semibold">Variação MoM</th>
                    <th className="py-3 px-3 text-right font-semibold">Vendas</th>
                    <th className="py-3 px-3 text-right font-semibold">Orç. Real.</th>
                    <th className="py-3 px-3 text-right font-semibold">Conversão Oper.</th>
                    <th className="py-3 px-4 text-right font-semibold">Ticket Médio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {monthlySummaries.map((m) => (
                    <tr key={m.month} className="hover:bg-[var(--color-surface-subtle)]">
                      <td className="py-2.5 px-4 font-medium text-[var(--color-ink)] whitespace-nowrap">{m.label}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[var(--color-ink)]">{formatCurrency(m.totalRevenue)}</td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-num font-medium ${
                          m.deltaPct === null
                            ? 'text-[var(--color-ink-muted)]'
                            : m.deltaPct >= 0
                              ? 'text-[var(--color-positive)]'
                              : 'text-[var(--color-negative)]'
                        }`}
                      >
                        {m.deltaPct === null ? '—' : `${m.deltaPct >= 0 ? '+' : ''}${formatPercent(m.deltaPct)}`}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num">{formatInteger(m.totalSalesCount)}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num">{formatInteger(m.budgetsCreated)}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num">{formatPercent(m.operationalConversionRate)}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num">{formatCurrency(m.averageTicket)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
