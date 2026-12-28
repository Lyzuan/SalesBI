import React from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DailySale, MonthlySummaryRow, PeriodKpis } from '../types/sales';
import { buildDailySeries } from '../utils/calculations';
import { CHART_COLORS } from '../utils/constants';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDateBR,
  formatInteger,
  formatPercent,
  formatShortDateBR,
} from '../utils/formatters';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const ChartCard: React.FC<ChartCardProps> = ({ title, subtitle, children }) => (
  <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 flex flex-col min-w-0">
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-[var(--color-ink)]">{title}</h3>
      {subtitle && (
        <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">{subtitle}</p>
      )}
    </div>
    <div className="w-full h-[260px] min-w-0">{children}</div>
  </div>
);

function NoChartData({ label = 'Sem dados no período selecionado' }: { label?: string }) {
  return (
    <div className="h-full flex items-center justify-center text-xs text-[var(--color-ink-muted)] bg-[var(--color-surface-subtle)] rounded-lg">
      {label}
    </div>
  );
}

/** Gráfico 1 — Evolução do faturamento diário */
export const RevenueEvolutionChart: React.FC<{ sales: DailySale[] }> = ({ sales }) => {
  const data = buildDailySeries(sales).map((d) => ({
    date: d.saleDate,
    shortDate: formatShortDateBR(d.saleDate),
    totalRevenue: d.totalRevenue,
  }));

  return (
    <ChartCard
      title="Evolução do faturamento"
      subtitle="Faturamento diário efetivamente vendido no período"
    >
      {data.length === 0 ? (
        <NoChartData />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="shortDate"
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={{ stroke: CHART_COLORS.grid }}
            />
            <YAxis
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={false}
              width={68}
            />
            <Tooltip
              labelFormatter={(_label, payload) => {
                const iso = payload?.[0]?.payload?.date;
                return iso ? formatDateBR(String(iso)) : '';
              }}
              formatter={(value) => [formatCurrency(Number(value) || 0), 'Faturamento']}
              contentStyle={{
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                fontSize: 12,
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
              }}
            />
            <Line
              type="monotone"
              dataKey="totalRevenue"
              stroke={CHART_COLORS.budgets}
              strokeWidth={2.5}
              dot={{ r: data.length <= 20 ? 3.5 : 0, fill: CHART_COLORS.budgets }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
};

/** Gráfico 2 — Vendas por modalidade (Rosca) */
export const RevenueByModalityDonut: React.FC<{ kpis: PeriodKpis }> = ({ kpis }) => {
  const data = [
    { name: 'Orçamentos', value: kpis.budgetSalesAmount, color: CHART_COLORS.budgets, share: kpis.budgetSharePct },
    { name: 'Store+', value: kpis.storePlusAmount, color: CHART_COLORS.storePlus, share: kpis.storePlusSharePct },
    { name: 'Loja Física', value: kpis.physicalSalesAmount, color: CHART_COLORS.physical, share: kpis.physicalSharePct },
  ];
  const hasValue = kpis.totalRevenue > 0;

  return (
    <ChartCard
      title="Vendas por modalidade"
      subtitle="Distribuição financeira entre Orçamentos, Store+ e Loja Física"
    >
      {!hasValue ? (
        <NoChartData />
      ) : (
        <div className="h-full flex flex-col sm:flex-row items-center gap-4">
          <div className="w-full sm:w-[56%] h-[210px] sm:h-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="58%"
                  outerRadius="84%"
                  paddingAngle={2}
                >
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value) || 0), 'Faturamento']}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="w-full sm:w-[44%] flex flex-col gap-3">
            {data.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[var(--color-ink-secondary)] truncate">{item.name}</span>
                </div>
                <div className="text-right font-mono-num shrink-0">
                  <div className="font-semibold text-[var(--color-ink)]">
                    {formatPercent(item.share)}
                  </div>
                  <div className="text-[11px] text-[var(--color-ink-muted)]">
                    {formatCurrencyCompact(item.value)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ChartCard>
  );
};

/** Gráfico 3 — Quantidade de vendas por modalidade (Barras) */
export const SalesQuantityBarChart: React.FC<{ kpis: PeriodKpis }> = ({ kpis }) => {
  const data = [
    { modalidade: 'Orçamentos', quantidade: kpis.budgetsConverted, fill: CHART_COLORS.budgets },
    { modalidade: 'Store+', quantidade: kpis.storePlusQuantity, fill: CHART_COLORS.storePlus },
    { modalidade: 'Loja Física', quantidade: kpis.physicalSalesQuantity, fill: CHART_COLORS.physical },
  ];

  return (
    <ChartCard
      title="Quantidade de vendas"
      subtitle="Comparação do volume de vendas efetivas por modalidade"
    >
      {kpis.totalSalesCount === 0 ? (
        <NoChartData />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="modalidade"
              tick={{ fontSize: 12, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={{ stroke: CHART_COLORS.grid }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={false}
              width={46}
            />
            <Tooltip
              formatter={(value) => [formatInteger(Number(value) || 0), 'Vendas']}
              contentStyle={{
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                fontSize: 12,
              }}
            />
            <Bar dataKey="quantidade" radius={[6, 6, 0, 0]} maxBarSize={64}>
              {data.map((entry) => (
                <Cell key={entry.modalidade} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
};

/** Gráfico 4 — Orçamentos realizados x convertidos e evolução da conversão operacional */
export const BudgetsConversionChart: React.FC<{ sales: DailySale[] }> = ({ sales }) => {
  const data = buildDailySeries(sales).map((d) => ({
    date: d.saleDate,
    shortDate: formatShortDateBR(d.saleDate),
    realizados: d.budgetsCreated,
    convertidos: d.budgetsConverted,
    conversao: Number(d.operationalConversionRate.toFixed(1)),
  }));

  return (
    <ChartCard
      title="Orçamentos e conversões"
      subtitle="Comparação diária e taxa de conversão operacional por período (%)"
    >
      {data.length === 0 ? (
        <NoChartData />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="shortDate"
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={{ stroke: CHART_COLORS.grid }}
            />
            <YAxis
              yAxisId="left"
              allowDecimals={false}
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tickFormatter={(v: number) => `${v}%`}
              tick={{ fontSize: 11, fill: CHART_COLORS.conversion }}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              labelFormatter={(_label, payload) => {
                const iso = payload?.[0]?.payload?.date;
                return iso ? formatDateBR(String(iso)) : '';
              }}
              formatter={(value, name) => {
                if (name === 'Conversão (%)') return [formatPercent(Number(value) || 0), name];
                return [formatInteger(Number(value) || 0), name];
              }}
              contentStyle={{
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar
              yAxisId="left"
              dataKey="realizados"
              name="Realizados"
              fill="#cbd5e1"
              radius={[4, 4, 0, 0]}
              maxBarSize={22}
            />
            <Bar
              yAxisId="left"
              dataKey="convertidos"
              name="Convertidos"
              fill={CHART_COLORS.budgets}
              radius={[4, 4, 0, 0]}
              maxBarSize={22}
            />
            <Area
              yAxisId="right"
              type="monotone"
              dataKey="conversao"
              name="Conversão (%)"
              stroke={CHART_COLORS.conversion}
              fill="rgba(21, 128, 61, 0.08)"
              strokeWidth={2}
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
};

/** Gráfico 5 — Comparativo mensal de faturamento */
export const MonthlyComparisonChart: React.FC<{ summaries: MonthlySummaryRow[] }> = ({ summaries }) => {
  const recent = summaries.slice(-12);

  return (
    <ChartCard
      title="Comparativo mensal"
      subtitle="Faturamento mensal consolidado e evolução em relação ao mês anterior"
    >
      {recent.length === 0 ? (
        <NoChartData label="Nenhum histórico mensal disponível" />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={recent} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={{ stroke: CHART_COLORS.grid }}
            />
            <YAxis
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
              tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
              tickLine={false}
              axisLine={false}
              width={68}
            />
            <Tooltip
              formatter={(value, name) => {
                if (name === 'Variação vs. anterior') {
                  return value === null ? ['—', name] : [formatPercent(Number(value)), name];
                }
                return [formatCurrency(Number(value) || 0), name];
              }}
              contentStyle={{
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar
              dataKey="totalRevenue"
              name="Faturamento"
              fill={CHART_COLORS.budgets}
              radius={[6, 6, 0, 0]}
              maxBarSize={48}
            />
            <Bar
              dataKey="previousMonthRevenue"
              name="Mês anterior"
              fill="#cbd5e1"
              radius={[6, 6, 0, 0]}
              maxBarSize={48}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
};

/** Gráfico 6 — Meta estabelecida x resultado alcançado */
export const GoalsProgressChart: React.FC<{ kpis: PeriodKpis }> = ({ kpis }) => {
  const pct = Math.min(100, Math.max(0, kpis.goalAttainmentPct));
  const data = [
    {
      name: 'Faturamento',
      meta: kpis.revenueGoal,
      realizado: kpis.totalRevenue,
    },
  ];

  return (
    <ChartCard
      title="Acompanhamento da meta"
      subtitle="Comparação entre meta cadastrada e resultado alcançado no período"
    >
      {!kpis.hasGoal ? (
        <NoChartData label="Nenhuma meta mensal cadastrada para este período" />
      ) : (
        <div className="h-full flex flex-col justify-between">
          <div className="h-[175px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => formatCurrencyCompact(v)}
                  tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
                  tickLine={false}
                  axisLine={{ stroke: CHART_COLORS.grid }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  hide
                />
                <Tooltip
                  formatter={(value, name) => [formatCurrency(Number(value) || 0), name]}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="meta" name="Meta estabelecida" fill="#cbd5e1" radius={[0, 6, 6, 0]} barSize={32} />
                <Bar
                  dataKey="realizado"
                  name="Realizado"
                  fill={kpis.goalAttainmentPct >= 100 ? CHART_COLORS.conversion : CHART_COLORS.storePlus}
                  radius={[0, 6, 6, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="border-t border-[var(--color-border)] pt-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[var(--color-ink-secondary)]">Percentual de atingimento</span>
              <span
                className={`font-mono-num font-semibold ${
                  kpis.goalAttainmentPct >= 100
                    ? 'text-[var(--color-positive)]'
                    : 'text-[var(--color-petrol-700)]'
                }`}
              >
                {formatPercent(kpis.goalAttainmentPct)}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  kpis.goalAttainmentPct >= 100
                    ? 'bg-[var(--color-positive)]'
                    : 'bg-[var(--color-petrol-600)]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono-num text-[var(--color-ink-muted)]">
              <span>{formatCurrency(kpis.totalRevenue)}</span>
              <span>
                {kpis.revenueGoal > kpis.totalRevenue
                  ? `Faltam ${formatCurrency(kpis.revenueGoal - kpis.totalRevenue)}`
                  : 'Meta superada'}
              </span>
            </div>
          </div>
        </div>
      )}
    </ChartCard>
  );
};
