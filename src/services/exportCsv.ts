import { DailySale, DateRange } from '../types/sales';
import { getSaleTotalQuantity, getSaleTotalRevenue, safeDivide } from '../utils/calculations';
import { escapeCsvCell, formatDateBR } from '../utils/formatters';

/**
 * Exports sales records as UTF-8 BOM CSV with semicolon delimiter
 * (opens cleanly in PT-BR Excel and Google Sheets).
 */
export function exportSalesCsv(sales: DailySale[], range: DateRange): void {
  const headers = [
    'Data',
    'Orcamentos Realizados',
    'Orcamentos Convertidos',
    'Valor Vendas Orcamentos (R$)',
    'Qtd Vendas Store+',
    'Valor Store+ (R$)',
    'Qtd Vendas Fisica',
    'Valor Fisica (R$)',
    'Qtd Total Vendas',
    'Faturamento Total (R$)',
    'Conversao Operacional (%)',
    'Observacoes',
  ];

  const sorted = [...sales].sort((a, b) => a.saleDate.localeCompare(b.saleDate));
  const lines = [headers.map((h) => escapeCsvCell(h)).join(';')];

  for (const s of sorted) {
    const totalRev = getSaleTotalRevenue(s);
    const totalQty = getSaleTotalQuantity(s);
    const conv = safeDivide(s.budgetsConverted, s.budgetsCreated) * 100;

    lines.push(
      [
        formatDateBR(s.saleDate),
        s.budgetsCreated,
        s.budgetsConverted,
        s.budgetSalesAmount.toFixed(2).replace('.', ','),
        s.storePlusQuantity,
        s.storePlusAmount.toFixed(2).replace('.', ','),
        s.physicalSalesQuantity,
        s.physicalSalesAmount.toFixed(2).replace('.', ','),
        totalQty,
        totalRev.toFixed(2).replace('.', ','),
        conv.toFixed(1).replace('.', ','),
        s.observations || '',
      ]
        .map((cell) => escapeCsvCell(cell))
        .join(';')
    );
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sales-bi-${range.startDate}-a-${range.endDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
