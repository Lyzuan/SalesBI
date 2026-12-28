import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Info } from 'lucide-react';
import { PeriodFilterBar } from '../components/PeriodFilterBar';
import { useData } from '../contexts/DataContext';
import { exportSalesCsv } from '../services/exportCsv';
import { exportSalesWorkbook } from '../services/exportExcel';
import { exportExecutivePdf } from '../services/exportPdf';
import { GOOGLE_SHEETS_FUTURE_STATUS } from '../services/sheetsIntegration';
import { computeGoalProgress } from '../utils/calculations';
import { formatDateRangeLabel, getCurrentMonthIso } from '../utils/dateFilters';
import { formatCurrency, formatInteger, formatPercent } from '../utils/formatters';

export const ReportsPage: React.FC = () => {
  const {
    filteredSales,
    storeSales,
    storeGoals,
    kpis,
    dateRange,
    activeStore,
    profile,
    notify,
  } = useData();

  const [generatingExcel, setGeneratingExcel] = useState(false);

  const currentMonth = getCurrentMonthIso();
  const currentMonthSales = useMemo(
    () => storeSales.filter((s) => s.saleDate.startsWith(currentMonth)),
    [storeSales, currentMonth]
  );
  const currentGoal = useMemo(
    () => storeGoals.find((g) => g.referenceMonth === currentMonth) || null,
    [storeGoals, currentMonth]
  );
  const goalItems = useMemo(
    () => computeGoalProgress(currentMonth, currentMonthSales, currentGoal),
    [currentMonth, currentMonthSales, currentGoal]
  );

  const companyName = profile?.companyName || 'Sales BI';

  const handleExcel = async () => {
    setGeneratingExcel(true);
    try {
      await exportSalesWorkbook({
        sales: filteredSales,
        allSales: storeSales,
        goals: storeGoals,
        kpis,
        range: dateRange,
        store: activeStore,
        companyName,
      });
      notify(
        'success',
        'Excel gerado com sucesso',
        'Planilha com 7 abas e fórmulas pronta para Excel e Google Planilhas.'
      );
    } catch {
      notify('error', 'Erro ao exportar Excel', 'Não foi possível gerar o arquivo .xlsx.');
    } finally {
      setGeneratingExcel(false);
    }
  };

  const handleCsv = () => {
    exportSalesCsv(filteredSales, dateRange);
    notify('success', 'CSV gerado com sucesso', 'Arquivo pronto para importação em planilhas.');
  };

  const handlePdf = () => {
    try {
      exportExecutivePdf({
        sales: filteredSales,
        kpis,
        goalItems,
        range: dateRange,
        store: activeStore,
        companyName,
      });
      notify('success', 'PDF gerencial gerado', 'Relatório pronto para apresentação em reuniões.');
    } catch {
      notify('error', 'Erro ao gerar PDF', 'Não foi possível gerar o relatório em PDF.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--color-ink)] tracking-tight">
          Relatórios e exportação
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
          Exporte seus dados reais filtrados para Excel, CSV ou relatório executivo em PDF.
        </p>
      </div>

      <PeriodFilterBar />

      {/* Export Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[var(--color-border)] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-[var(--color-petrol-50)] text-[var(--color-petrol-700)] flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Planilha Excel (.xlsx)
            </h2>
            <p className="mt-1.5 text-xs text-[var(--color-ink-secondary)] leading-relaxed">
              7 abas completas: Dashboard, Lançamentos, Resumo Mensal, Orçamentos, Store+, Loja Física e Metas. Contém cabeçalhos, filtros, totais e fórmulas universais compatíveis com Excel e Google Planilhas.
            </p>
          </div>
          <button
            type="button"
            disabled={generatingExcel}
            onClick={() => void handleExcel()}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] disabled:opacity-50 rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            {generatingExcel ? 'Gerando planilha...' : 'Baixar Excel (.xlsx)'}
          </button>
        </div>

        <div className="bg-white border border-[var(--color-border)] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-[var(--color-ink)] flex items-center justify-center mb-3">
              <Download className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Arquivo CSV (.csv)
            </h2>
            <p className="mt-1.5 text-xs text-[var(--color-ink-secondary)] leading-relaxed">
              Exportação leve em UTF-8 com ponto e vírgula, ideal para importar no Google Planilhas, Excel ou ferramentas de análise externas.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCsv}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--color-ink)] bg-white border border-[var(--color-border-strong)] hover:bg-[var(--color-surface-subtle)] rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            Baixar CSV (.csv)
          </button>
        </div>

        <div className="bg-white border border-[var(--color-border)] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-[var(--color-petrol-50)] text-[var(--color-petrol-700)] flex items-center justify-center mb-3">
              <FileText className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Relatório executivo PDF
            </h2>
            <p className="mt-1.5 text-xs text-[var(--color-ink-secondary)] leading-relaxed">
              Documento formatado para reuniões gerenciais com indicadores principais, gráfico vetorial por modalidade, resumo executivo, metas e detalhamento diário.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePdf}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[var(--color-petrol-600)] hover:bg-[var(--color-petrol-700)] rounded-lg transition-colors"
          >
            <FileText className="w-4 h-4" />
            Baixar PDF Gerencial
          </button>
        </div>
      </div>

      {/* Executive Summary Preview */}
      <div className="bg-white border border-[var(--color-border)] rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Prévia do resumo gerencial
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
              {companyName} · {activeStore?.name || 'Todas as unidades'} · {formatDateRangeLabel(dateRange)}
            </p>
          </div>
          <span className="text-xs font-mono-num text-[var(--color-ink-muted)]">
            {filteredSales.length} {filteredSales.length === 1 ? 'registro' : 'registros'} no período
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
          <div>
            <div className="text-xs text-[var(--color-ink-muted)]">Faturamento total</div>
            <div className="text-lg font-bold font-mono-num text-[var(--color-ink)] mt-0.5">
              {formatCurrency(kpis.totalRevenue)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--color-ink-muted)]">Vendas efetivas</div>
            <div className="text-lg font-bold font-mono-num text-[var(--color-ink)] mt-0.5">
              {formatInteger(kpis.totalSalesCount)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--color-ink-muted)]">Conversão operacional</div>
            <div className="text-lg font-bold font-mono-num text-[var(--color-ink)] mt-0.5">
              {formatPercent(kpis.operationalConversionRate)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--color-ink-muted)]">Ticket médio</div>
            <div className="text-lg font-bold font-mono-num text-[var(--color-ink)] mt-0.5">
              {formatCurrency(kpis.averageTicket)}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 border-t border-[var(--color-border)] pt-4 text-xs">
          <div>
            <span className="text-[var(--color-ink-muted)] block">Orçamentos convertidos</span>
            <span className="font-mono-num font-semibold text-[var(--color-ink)]">
              {formatCurrency(kpis.budgetSalesAmount)} ({formatPercent(kpis.budgetSharePct)})
            </span>
          </div>
          <div>
            <span className="text-[var(--color-ink-muted)] block">Store+</span>
            <span className="font-mono-num font-semibold text-[var(--color-ink)]">
              {formatCurrency(kpis.storePlusAmount)} ({formatPercent(kpis.storePlusSharePct)})
            </span>
          </div>
          <div>
            <span className="text-[var(--color-ink-muted)] block">Loja Física</span>
            <span className="font-mono-num font-semibold text-[var(--color-ink)]">
              {formatCurrency(kpis.physicalSalesAmount)} ({formatPercent(kpis.physicalSharePct)})
            </span>
          </div>
        </div>
      </div>

      {/* Honest Google Sheets integration status */}
      <div className="bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-xl p-5 flex items-start gap-3">
        <Info className="w-5 h-5 text-[var(--color-petrol-600)] shrink-0 mt-0.5" />
        <div className="text-xs text-[var(--color-ink-secondary)] leading-relaxed space-y-1">
          <p className="font-semibold text-[var(--color-ink)]">Compatibilidade com Google Planilhas</p>
          <p>
            Nesta versão, utilize os botões acima para baixar o arquivo <strong>.xlsx</strong> ou <strong>.csv</strong> e importá-lo diretamente no Google Planilhas — todas as fórmulas utilizam funções universais (SUM, IFERROR, AVERAGE).
          </p>
          <p className="text-[var(--color-ink-muted)]">
            Arquitetura preparada para sincronização automática futura via {GOOGLE_SHEETS_FUTURE_STATUS.plannedMechanism}.
          </p>
        </div>
      </div>
    </div>
  );
};
