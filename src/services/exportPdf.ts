import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DailySale, DateRange, GoalProgressItem, PeriodKpis, Store } from '../types/sales';
import { getSaleTotalRevenue } from '../utils/calculations';
import { formatDateRangeLabel } from '../utils/dateFilters';
import { formatCurrency, formatDateBR, formatInteger, formatPercent } from '../utils/formatters';

interface ExportPdfParams {
  sales: DailySale[];
  kpis: PeriodKpis;
  goalItems: GoalProgressItem[];
  range: DateRange;
  store: Store | null;
  companyName: string;
}

const PETROL_RGB: [number, number, number] = [15, 61, 79];
const PETROL_LIGHT_RGB: [number, number, number] = [42, 127, 158];
const SLATE_RGB: [number, number, number] = [100, 116, 139];
const INK_RGB: [number, number, number] = [15, 23, 42];
const MUTED_RGB: [number, number, number] = [71, 85, 105];
const BORDER_RGB: [number, number, number] = [226, 232, 240];
const GREEN_RGB: [number, number, number] = [21, 128, 61];
const AMBER_RGB: [number, number, number] = [180, 83, 9];

/**
 * Generates an executive boardroom PDF report with native vector charts,
 * KPI summary cards, modality breakdown, goals progress, and daily table.
 */
export function exportExecutivePdf(params: ExportPdfParams): void {
  const { sales, kpis, goalItems, range, store, companyName } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentW = pageW - margin * 2;

  // Header band
  doc.setFillColor(...PETROL_RGB);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Sales BI — Relatório Gerencial Comercial', margin, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const storeName = store ? store.name : 'Todas as unidades';
  doc.text(
    `${companyName || 'Empresa'}  |  Unidade: ${storeName}  |  Período: ${formatDateRangeLabel(range)}`,
    margin,
    21
  );

  let y = 36;

  // Section 1: KPI Cards (2 rows x 4 cols)
  doc.setTextColor(...INK_RGB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Indicadores Principais', margin, y);
  y += 4;

  const cards = [
    { label: 'Faturamento Total', value: formatCurrency(kpis.totalRevenue) },
    { label: 'Qtd. Total de Vendas', value: formatInteger(kpis.totalSalesCount) },
    { label: 'Orçamentos Realizados', value: formatInteger(kpis.budgetsCreated) },
    { label: 'Orçamentos Convertidos', value: formatInteger(kpis.budgetsConverted) },
    { label: 'Conversão Operacional', value: formatPercent(kpis.operationalConversionRate) },
    { label: 'Ticket Médio Geral', value: formatCurrency(kpis.averageTicket) },
    { label: 'Meta Mensal', value: kpis.hasGoal ? formatCurrency(kpis.revenueGoal) : 'Não definida' },
    { label: 'Atingimento da Meta', value: kpis.hasGoal ? formatPercent(kpis.goalAttainmentPct) : '—' },
  ];

  const cardGap = 3;
  const cardW = (contentW - cardGap * 3) / 4;
  const cardH = 16;

  cards.forEach((card, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = margin + col * (cardW + cardGap);
    const cy = y + row * (cardH + cardGap);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(...BORDER_RGB);
    doc.roundedRect(cx, cy, cardW, cardH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...MUTED_RGB);
    doc.text(card.label, cx + 2.5, cy + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...INK_RGB);
    doc.text(card.value, cx + 2.5, cy + 12.2);
  });

  y += cardH * 2 + cardGap + 8;

  // Section 2: Native Vector Bar Comparison by Modality
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...INK_RGB);
  doc.text('Participação por Modalidade', margin, y);
  y += 5;

  const modalities = [
    { label: 'Orçamentos', amount: kpis.budgetSalesAmount, share: kpis.budgetSharePct, color: PETROL_RGB },
    { label: 'Store+', amount: kpis.storePlusAmount, share: kpis.storePlusSharePct, color: PETROL_LIGHT_RGB },
    { label: 'Loja Física', amount: kpis.physicalSalesAmount, share: kpis.physicalSharePct, color: SLATE_RGB },
  ];
  const barMaxW = contentW - 65;

  modalities.forEach((m) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK_RGB);
    doc.text(m.label, margin, y + 4.5);

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin + 28, y + 1, barMaxW, 5, 1, 1, 'F');

    const fillW = Math.max(0, (Math.min(100, m.share) / 100) * barMaxW);
    if (fillW > 0) {
      doc.setFillColor(...m.color);
      doc.roundedRect(margin + 28, y + 1, fillW, 5, 1, 1, 'F');
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED_RGB);
    doc.text(
      `${formatCurrency(m.amount)} (${formatPercent(m.share)})`,
      margin + 28 + barMaxW + 3,
      y + 4.6
    );
    y += 9;
  });

  y += 4;

  // Section 3: Executive Management Summary
  doc.setFillColor(244, 246, 248);
  doc.setDrawColor(...BORDER_RGB);
  doc.roundedRect(margin, y, contentW, 24, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...PETROL_RGB);
  doc.text('Resumo Gerencial', margin + 3.5, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...INK_RGB);

  const leader = [...modalities].sort((a, b) => b.amount - a.amount)[0];
  const summaryLines =
    sales.length === 0
      ? 'Nenhum lançamento registrado no período selecionado.'
      : `No período de ${formatDateRangeLabel(range)} (${kpis.daysWithRecords} dias com registro), o faturamento consolidado foi de ${formatCurrency(kpis.totalRevenue)} em ${formatInteger(kpis.totalSalesCount)} vendas efetivas (ticket médio de ${formatCurrency(kpis.averageTicket)}). A modalidade com maior participação foi ${leader.label} (${formatPercent(leader.share)}). A conversão operacional do período foi de ${formatPercent(kpis.operationalConversionRate)}.`;

  const splitText = doc.splitTextToSize(summaryLines, contentW - 7);
  doc.text(splitText, margin + 3.5, y + 11.5);
  y += 30;

  // Section 4: Modality Detailed Table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Modalidade', 'Qtd. Vendas', 'Faturamento (R$)', 'Participação', 'Ticket Médio']],
    body: [
      [
        'Orçamentos Convertidos',
        formatInteger(kpis.budgetsConverted),
        formatCurrency(kpis.budgetSalesAmount),
        formatPercent(kpis.budgetSharePct),
        formatCurrency(kpis.budgetAverageTicket),
      ],
      [
        'Store+',
        formatInteger(kpis.storePlusQuantity),
        formatCurrency(kpis.storePlusAmount),
        formatPercent(kpis.storePlusSharePct),
        formatCurrency(kpis.storePlusAverageTicket),
      ],
      [
        'Loja Física',
        formatInteger(kpis.physicalSalesQuantity),
        formatCurrency(kpis.physicalSalesAmount),
        formatPercent(kpis.physicalSharePct),
        formatCurrency(kpis.physicalAverageTicket),
      ],
      [
        'Total Consolidado',
        formatInteger(kpis.totalSalesCount),
        formatCurrency(kpis.totalRevenue),
        kpis.totalRevenue > 0 ? '100,0%' : '0,0%',
        formatCurrency(kpis.averageTicket),
      ],
    ],
    headStyles: { fillColor: PETROL_RGB, textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.2, textColor: INK_RGB },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didParseCell(hookData) {
      if (hookData.section === 'body' && hookData.row.index === 3) {
        hookData.cell.styles.fontStyle = 'bold';
        hookData.cell.styles.fillColor = [226, 232, 240];
      }
      if (hookData.column.index >= 1) {
        hookData.cell.styles.halign = 'right';
      }
    },
  });

  // @ts-expect-error lastAutoTable added by jspdf-autotable
  y = (doc.lastAutoTable?.finalY || y + 35) + 8;

  // Section 5: Goals table (if any)
  if (goalItems.some((g) => g.goal > 0)) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...INK_RGB);
    doc.text('Acompanhamento de Metas (Mês Atual / Referência)', margin, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Meta', 'Objetivo', 'Realizado', 'Faltante', 'Atingimento', 'Projeção Estimada']],
      body: goalItems.map((g) => [
        g.label,
        g.isCurrency ? formatCurrency(g.goal) : formatInteger(g.goal),
        g.isCurrency ? formatCurrency(g.actual) : formatInteger(g.actual),
        g.isCurrency ? formatCurrency(g.remaining) : formatInteger(g.remaining),
        g.goal > 0 ? formatPercent(g.attainmentPct) : '—',
        g.isCurrency ? formatCurrency(g.projectedClosing) : formatInteger(g.projectedClosing),
      ]),
      headStyles: { fillColor: PETROL_LIGHT_RGB, textColor: 255, fontSize: 8.2 },
      bodyStyles: { fontSize: 8, textColor: INK_RGB },
      didParseCell(hookData) {
        if (hookData.column.index >= 1) hookData.cell.styles.halign = 'right';
        if (hookData.section === 'body' && hookData.column.index === 4) {
          const item = goalItems[hookData.row.index];
          if (item && item.goal > 0) {
            hookData.cell.styles.textColor = item.attainmentPct >= 100 ? GREEN_RGB : AMBER_RGB;
            hookData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });
    // @ts-expect-error lastAutoTable added by jspdf-autotable
    y = (doc.lastAutoTable?.finalY || y + 35) + 4;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.2);
    doc.setTextColor(...MUTED_RGB);
    doc.text(
      '* A projeção de fechamento é uma estimativa linear baseada no ritmo de vendas do período, não constituindo resultado garantido.',
      margin,
      y
    );
    y += 8;
  }

  // Page 2: Daily Breakdown Table (if records exist)
  if (sales.length > 0) {
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...PETROL_RGB);
    doc.text(`Detalhamento Diário (${formatDateRangeLabel(range)})`, margin, 16);

    const sorted = [...sales].sort((a, b) => a.saleDate.localeCompare(b.saleDate));
    autoTable(doc, {
      startY: 22,
      margin: { left: margin, right: margin },
      head: [['Data', 'Orç. R.', 'Orç. C.', 'V. Orçamentos', 'St.+ Qtd', 'V. Store+', 'Fís. Qtd', 'V. Física', 'Total']],
      body: sorted.map((s) => [
        formatDateBR(s.saleDate),
        formatInteger(s.budgetsCreated),
        formatInteger(s.budgetsConverted),
        formatCurrency(s.budgetSalesAmount),
        formatInteger(s.storePlusQuantity),
        formatCurrency(s.storePlusAmount),
        formatInteger(s.physicalSalesQuantity),
        formatCurrency(s.physicalSalesAmount),
        formatCurrency(getSaleTotalRevenue(s)),
      ]),
      headStyles: { fillColor: PETROL_RGB, textColor: 255, fontSize: 7.5 },
      bodyStyles: { fontSize: 7.3, textColor: INK_RGB },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      didParseCell(hookData) {
        if (hookData.column.index >= 1) hookData.cell.styles.halign = 'right';
      },
    });
  }

  // Footer with page numbers on every page
  const totalPages = doc.getNumberOfPages();
  const generatedAt = new Date().toLocaleString('pt-BR');
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED_RGB);
    doc.text(
      `Sales BI · Emitido em ${generatedAt} · Conversão operacional agregada por período`,
      margin,
      doc.internal.pageSize.getHeight() - 8
    );
    doc.text(
      `Página ${p} de ${totalPages}`,
      pageW - margin,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'right' }
    );
  }

  doc.save(`sales-bi-relatorio-${range.startDate}-a-${range.endDate}.pdf`);
}
