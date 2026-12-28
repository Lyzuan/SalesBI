import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { PeriodFilterBar } from '../components/PeriodFilterBar';
import { useData } from '../contexts/DataContext';
import { exportSalesCsv } from '../services/exportCsv';
import { exportSalesWorkbook } from '../services/exportExcel';
import { getFriendlyFirestoreMessage } from '../services/firebase';
import { DailySale } from '../types/sales';
import { getSaleTotalRevenue } from '../utils/calculations';
import { formatCurrency, formatDateBR, formatInteger, normalizeText } from '../utils/formatters';

type SortKey =
  | 'saleDate'
  | 'budgetsCreated'
  | 'budgetsConverted'
  | 'budgetSalesAmount'
  | 'storePlusQuantity'
  | 'storePlusAmount'
  | 'physicalSalesQuantity'
  | 'physicalSalesAmount'
  | 'totalRevenue';

const PAGE_SIZE = 15;

export const HistoryPage: React.FC = () => {
  const {
    filteredSales,
    storeSales,
    storeGoals,
    kpis,
    dateRange,
    activeStore,
    profile,
    canWriteSales,
    canDeleteSales,
    removeDailySale,
    notify,
  } = useData();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('saleDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<DailySale | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
    setPage(1);
  };

  const rows = useMemo(() => {
    const q = normalizeText(search);
    const enriched = filteredSales
      .map((s) => ({
        ...s,
        totalRevenue: getSaleTotalRevenue(s),
      }))
      .filter((s) => {
        if (!q) return true;
        return (
          formatDateBR(s.saleDate).includes(q) ||
          s.saleDate.includes(q) ||
          normalizeText(s.observations || '').includes(q)
        );
      });

    enriched.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      let cmp = 0;
      if (typeof av === 'string' && typeof bv === 'string') {
        cmp = av.localeCompare(bv);
      } else {
        cmp = (Number(av) || 0) - (Number(bv) || 0);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return enriched;
  }, [filteredSales, search, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          budgetsCreated: acc.budgetsCreated + r.budgetsCreated,
          budgetsConverted: acc.budgetsConverted + r.budgetsConverted,
          budgetSalesAmount: acc.budgetSalesAmount + r.budgetSalesAmount,
          storePlusQuantity: acc.storePlusQuantity + r.storePlusQuantity,
          storePlusAmount: acc.storePlusAmount + r.storePlusAmount,
          physicalSalesQuantity: acc.physicalSalesQuantity + r.physicalSalesQuantity,
          physicalSalesAmount: acc.physicalSalesAmount + r.physicalSalesAmount,
          totalRevenue: acc.totalRevenue + r.totalRevenue,
        }),
        {
          budgetsCreated: 0,
          budgetsConverted: 0,
          budgetSalesAmount: 0,
          storePlusQuantity: 0,
          storePlusAmount: 0,
          physicalSalesQuantity: 0,
          physicalSalesAmount: 0,
          totalRevenue: 0,
        }
      ),
    [rows]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeDailySale(deleteTarget.id);
      notify(
        'success',
        'Lançamento excluído',
        `O registro de ${formatDateBR(deleteTarget.saleDate)} foi removido e os indicadores foram recalculados.`
      );
      setDeleteTarget(null);
    } catch (err) {
      notify('error', 'Erro ao excluir', getFriendlyFirestoreMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickExcel = async () => {
    setExportingExcel(true);
    try {
      await exportSalesWorkbook({
        sales: rows,
        allSales: storeSales,
        goals: storeGoals,
        kpis,
        range: dateRange,
        store: activeStore,
        companyName: profile?.companyName || 'Sales BI',
      });
      notify('success', 'Planilha exportada', 'Arquivo Excel gerado com sucesso.');
    } catch {
      notify('error', 'Erro na exportação', 'Não foi possível gerar o arquivo Excel.');
    } finally {
      setExportingExcel(false);
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 inline ml-1" />
    ) : (
      <ArrowDown className="w-3 h-3 inline ml-1" />
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--color-ink)] tracking-tight">
            Histórico de lançamentos
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
            Consulte, pesquise, edite, exclua ou exporte todos os registros diários.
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

      <PeriodFilterBar />

      {storeSales.length === 0 ? (
        <EmptyState
          title="Nenhum registro no histórico"
          description={
            canWriteSales
              ? 'Assim que você cadastrar os lançamentos diários, eles aparecerão nesta tabela para consulta, edição e exportação.'
              : 'Ainda não há lançamentos registrados para esta unidade.'
          }
          actionLabel={canWriteSales ? 'Fazer primeiro lançamento' : undefined}
          onAction={canWriteSales ? () => navigate('/lancamento') : undefined}
        />
      ) : (
        <div className="bg-white border border-[var(--color-border)] rounded-xl overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por data (DD/MM/AAAA) ou observação..."
                className="w-full h-9 pl-9 pr-3 text-xs text-[var(--color-ink)] bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  exportSalesCsv(rows, dateRange);
                  notify('success', 'CSV exportado', 'Download iniciado.');
                }}
                disabled={rows.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--color-ink-secondary)] bg-white border border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => void handleQuickExcel()}
                disabled={rows.length === 0 || exportingExcel}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--color-petrol-700)] bg-[var(--color-petrol-50)] border border-[var(--color-petrol-100)] hover:bg-[var(--color-petrol-100)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {exportingExcel ? 'Gerando...' : 'Excel (.xlsx)'}
              </button>
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--color-surface-subtle)] border-b border-[var(--color-border)] text-[var(--color-ink-secondary)]">
                  <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => toggleSort('saleDate')} className="hover:text-[var(--color-ink)]">
                      Data{renderSortIcon('saleDate')}
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => toggleSort('budgetsCreated')} className="hover:text-[var(--color-ink)]">
                      Orç. Real.{renderSortIcon('budgetsCreated')}
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => toggleSort('budgetsConverted')} className="hover:text-[var(--color-ink)]">
                      Orç. Conv.{renderSortIcon('budgetsConverted')}
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => toggleSort('budgetSalesAmount')} className="hover:text-[var(--color-ink)]">
                      V. Orçamentos{renderSortIcon('budgetSalesAmount')}
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => toggleSort('storePlusQuantity')} className="hover:text-[var(--color-ink)]">
                      Qtd. Store+{renderSortIcon('storePlusQuantity')}
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => toggleSort('storePlusAmount')} className="hover:text-[var(--color-ink)]">
                      V. Store+{renderSortIcon('storePlusAmount')}
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => toggleSort('physicalSalesQuantity')} className="hover:text-[var(--color-ink)]">
                      Qtd. Física{renderSortIcon('physicalSalesQuantity')}
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => toggleSort('physicalSalesAmount')} className="hover:text-[var(--color-ink)]">
                      V. Física{renderSortIcon('physicalSalesAmount')}
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => toggleSort('totalRevenue')} className="hover:text-[var(--color-ink)]">
                      Faturamento{renderSortIcon('totalRevenue')}
                    </button>
                  </th>
                  {(canWriteSales || canDeleteSales) && (
                    <th className="py-3 px-4 text-center font-semibold whitespace-nowrap">Ações</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={canWriteSales || canDeleteSales ? 10 : 9} className="py-10 text-center text-[var(--color-ink-muted)]">
                      Nenhum lançamento encontrado para os filtros aplicados.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-[var(--color-surface-subtle)] transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono-num font-medium text-[var(--color-ink)] whitespace-nowrap">
                        {formatDateBR(row.saleDate)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[var(--color-ink-secondary)]">
                        {formatInteger(row.budgetsCreated)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[var(--color-ink-secondary)]">
                        {formatInteger(row.budgetsConverted)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[var(--color-ink)] whitespace-nowrap">
                        {formatCurrency(row.budgetSalesAmount)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[var(--color-ink-secondary)]">
                        {formatInteger(row.storePlusQuantity)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[var(--color-ink)] whitespace-nowrap">
                        {formatCurrency(row.storePlusAmount)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[var(--color-ink-secondary)]">
                        {formatInteger(row.physicalSalesQuantity)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[var(--color-ink)] whitespace-nowrap">
                        {formatCurrency(row.physicalSalesAmount)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[var(--color-petrol-800)] whitespace-nowrap">
                        {formatCurrency(row.totalRevenue)}
                      </td>
                      {(canWriteSales || canDeleteSales) && (
                        <td className="py-2.5 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {canWriteSales && (
                              <button
                                type="button"
                                onClick={() => navigate(`/lancamento?editar=${encodeURIComponent(row.id)}`)}
                                className="p-1.5 text-[var(--color-ink-secondary)] hover:text-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-50)] rounded-md transition-colors"
                                aria-label={`Editar lançamento de ${formatDateBR(row.saleDate)}`}
                                title="Editar"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDeleteSales && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(row)}
                                className="p-1.5 text-[var(--color-ink-secondary)] hover:text-[var(--color-negative)] hover:bg-[var(--color-negative-bg)] rounded-md transition-colors"
                                aria-label={`Excluir lançamento de ${formatDateBR(row.saleDate)}`}
                                title="Excluir"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 && (
                <tfoot>
                  <tr className="bg-[var(--color-petrol-50)] border-t border-[var(--color-petrol-200)] font-semibold text-[var(--color-ink)]">
                    <td className="py-3 px-4 whitespace-nowrap">Total ({rows.length})</td>
                    <td className="py-3 px-3 text-right font-mono-num">{formatInteger(totals.budgetsCreated)}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{formatInteger(totals.budgetsConverted)}</td>
                    <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">{formatCurrency(totals.budgetSalesAmount)}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{formatInteger(totals.storePlusQuantity)}</td>
                    <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">{formatCurrency(totals.storePlusAmount)}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{formatInteger(totals.physicalSalesQuantity)}</td>
                    <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">{formatCurrency(totals.physicalSalesAmount)}</td>
                    <td className="py-3 px-3 text-right font-mono-num text-[var(--color-petrol-900)] whitespace-nowrap">{formatCurrency(totals.totalRevenue)}</td>
                    {(canWriteSales || canDeleteSales) && <td />}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-ink-secondary)]">
              <span className="font-mono-num">
                Página {currentPage} de {totalPages} · {rows.length} registros
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--color-border)] rounded-md hover:bg-[var(--color-surface-subtle)] disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--color-border)] rounded-md hover:bg-[var(--color-surface-subtle)] disabled:opacity-40"
                >
                  Próxima
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Confirmar exclusão"
        description={
          deleteTarget
            ? `Deseja realmente excluir o lançamento do dia ${formatDateBR(deleteTarget.saleDate)}? Os indicadores e gráficos serão recalculados automaticamente.`
            : ''
        }
        confirmLabel="Excluir lançamento"
        destructive
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
