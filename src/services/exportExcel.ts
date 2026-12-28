import ExcelJS from 'exceljs';
import { DailySale, DateRange, MonthlyGoal, PeriodKpis, Store } from '../types/sales';
import { computeMonthlySummaries } from '../utils/calculations';
import { formatDateRangeLabel } from '../utils/dateFilters';
import { formatDateBR as brDate, formatMonthShort } from '../utils/formatters';

const PETROL_DARK = 'FF0F3D4F';
const PETROL_MID = 'FF1B627B';
const SUBTLE_BG = 'FFF1F5F9';
const TOTAL_BG = 'FFE2E8F0';
const WHITE = 'FFFFFFFF';
const BORDER_COLOR = 'FFCBD5E1';
const TEXT_DARK = 'FF0F172A';
const TEXT_MUTED = 'FF475569';

const CURRENCY_FMT = '"R$" #,##0.00';
const INT_FMT = '#,##0';
const PCT_FMT = '0.0%';

/** Prevents spreadsheet formula injection on user-supplied text cells. */
function safeExcelText(value: string | null | undefined): string {
  const str = String(value ?? '');
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function applyHeaderStyle(row: ExcelJS.Row, colCount: number, fillHex = PETROL_DARK) {
  row.height = 24;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: WHITE } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillHex } };
    cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: fillHex } },
      bottom: { style: 'thin', color: { argb: fillHex } },
      left: { style: 'thin', color: { argb: 'FF1E566B' } },
      right: { style: 'thin', color: { argb: 'FF1E566B' } },
    };
  }
}

function applyDataBorders(row: ExcelJS.Row, colCount: number, zebra: boolean, isTotal = false) {
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = {
      name: 'Calibri',
      size: 10,
      bold: isTotal,
      color: { argb: TEXT_DARK },
    };
    if (isTotal) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
    } else if (zebra) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUBTLE_BG } };
    }
    cell.border = {
      top: { style: isTotal ? 'medium' : 'thin', color: { argb: isTotal ? PETROL_DARK : BORDER_COLOR } },
      bottom: { style: isTotal ? 'medium' : 'thin', color: { argb: isTotal ? PETROL_DARK : BORDER_COLOR } },
      left: { style: 'thin', color: { argb: BORDER_COLOR } },
      right: { style: 'thin', color: { argb: BORDER_COLOR } },
    };
  }
}

function addSheetTitle(ws: ExcelJS.Worksheet, title: string, subtitle: string, spanCols: number) {
  ws.mergeCells(1, 1, 1, spanCols);
  const tCell = ws.getCell(1, 1);
  tCell.value = title;
  tCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: WHITE } };
  tCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PETROL_DARK } };
  tCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 30;

  ws.mergeCells(2, 1, 2, spanCols);
  const sCell = ws.getCell(2, 1);
  sCell.value = subtitle;
  sCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: TEXT_MUTED } };
  sCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEAF1F5' } };
  sCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 20;
  ws.addRow([]);
}

interface ExportExcelParams {
  sales: DailySale[];
  allSales: DailySale[];
  goals: MonthlyGoal[];
  kpis: PeriodKpis;
  range: DateRange;
  store: Store | null;
  companyName: string;
}

/**
 * Generates a professional 7-tab XLSX workbook compatible with
 * Microsoft Excel and Google Sheets (universal SUM/IFERROR/AVERAGE formulas).
 */
export async function exportSalesWorkbook(params: ExportExcelParams): Promise<void> {
  const { sales, allSales, goals, range, store, companyName } = params;
  const wb = new ExcelJS.Workbook();
  const safeCompany = safeExcelText(companyName || 'Sales BI');
  wb.creator = safeCompany;
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const periodText = formatDateRangeLabel(range);
  const storeText = safeExcelText(
    store ? `${store.name}${store.code ? ` (${store.code})` : ''}` : 'Todas as unidades'
  );
  const subtitle = safeExcelText(
    `${safeCompany} · Unidade: ${storeText} · Período: ${periodText} · Gerado em ${brDate(new Date().toISOString().slice(0, 10))}`
  );

  // Sort sales chronologically
  const sortedSales = [...sales].sort((a, b) => a.saleDate.localeCompare(b.saleDate));
  const lastDataRow = Math.max(5, 4 + sortedSales.length);

  // ---------------------------------------------------------------------------
  // Tab 1: Dashboard (formulas referencing Lançamentos & Metas)
  // ---------------------------------------------------------------------------
  const wsDash = wb.addWorksheet('Dashboard', { views: [{ showGridLines: false }] });
  wsDash.columns = [
    { width: 34 },
    { width: 22 },
    { width: 18 },
    { width: 28 },
    { width: 22 },
  ];
  addSheetTitle(wsDash, 'SALES BI — PAINEL EXECUTIVO', subtitle, 5);

  const dashHeader = wsDash.addRow(['Indicador Principal', 'Valor no Período', 'Participação', 'Fórmula / Critério', 'Referência']);
  applyHeaderStyle(dashHeader, 5);

  const hasEntries = sortedSales.length > 0;
  const revFormula = hasEntries ? { formula: `SUM('Lançamentos'!I5:I${lastDataRow})` } : 0;
  const qtyFormula = hasEntries ? { formula: `SUM('Lançamentos'!C5:C${lastDataRow})+SUM('Lançamentos'!E5:E${lastDataRow})+SUM('Lançamentos'!G5:G${lastDataRow})` } : 0;
  const budCreatedFormula = hasEntries ? { formula: `SUM('Lançamentos'!B5:B${lastDataRow})` } : 0;
  const budConvFormula = hasEntries ? { formula: `SUM('Lançamentos'!C5:C${lastDataRow})` } : 0;
  const budAmtFormula = hasEntries ? { formula: `SUM('Lançamentos'!D5:D${lastDataRow})` } : 0;
  const spAmtFormula = hasEntries ? { formula: `SUM('Lançamentos'!F5:F${lastDataRow})` } : 0;
  const physAmtFormula = hasEntries ? { formula: `SUM('Lançamentos'!H5:H${lastDataRow})` } : 0;
  const goalsLastRow = Math.max(5, 4 + goals.length);
  const goalSumFormula = goals.length > 0 ? { formula: `SUM(Metas!B5:B${goalsLastRow})` } : 0;

  const kpiRows: [string, ExcelJS.CellValue, ExcelJS.CellValue, string, string, string][] = [
    ['Faturamento total', revFormula, hasEntries ? 1 : 0, 'Soma das 3 modalidades', 'Lançamentos!I', CURRENCY_FMT],
    ['Quantidade total de vendas', qtyFormula, '', 'Convertidos + Store+ + Física', 'Lançamentos!C,E,G', INT_FMT],
    ['Total de orçamentos realizados', budCreatedFormula, '', 'Não somado como venda', 'Lançamentos!B', INT_FMT],
    ['Total de orçamentos convertidos', budConvFormula, '', 'Vendas originadas de orçamento', 'Lançamentos!C', INT_FMT],
    ['Taxa de conversão operacional', { formula: 'IFERROR(B8/B7,0)' }, '', 'Conversão operacional por período', 'B8 / B7', PCT_FMT],
    ['Ticket médio geral', { formula: 'IFERROR(B5/B6,0)' }, '', 'Faturamento total / Qtd. vendas', 'B5 / B6', CURRENCY_FMT],
    ['Vendas de orçamentos (R$)', budAmtFormula, { formula: 'IFERROR(B11/B5,0)' }, 'Valor efetivamente vendido', 'Lançamentos!D', CURRENCY_FMT],
    ['Vendas Store+ (R$)', spAmtFormula, { formula: 'IFERROR(B12/B5,0)' }, 'Canal digital Store+', 'Lançamentos!F', CURRENCY_FMT],
    ['Vendas Loja Física (R$)', physAmtFormula, { formula: 'IFERROR(B13/B5,0)' }, 'Balcão / loja física', 'Lançamentos!H', CURRENCY_FMT],
    ['Meta mensal cadastrada', goalSumFormula, '', 'Soma das metas cadastradas', 'Metas!B', CURRENCY_FMT],
    ['Atingimento de meta (%)', { formula: 'IFERROR(B5/B14,0)' }, '', 'Realizado / Meta', 'B5 / B14', PCT_FMT],
  ];

  kpiRows.forEach(([label, val, share, note, ref, fmt], idx) => {
    const r = wsDash.addRow([label, val, share, note, ref]);
    r.height = 22;
    applyDataBorders(r, 5, idx % 2 === 1);
    r.getCell(2).numFmt = fmt;
    r.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
    r.getCell(2).font = { name: 'Calibri', size: 10, bold: true, color: { argb: PETROL_DARK } };
    if (share !== '') {
      r.getCell(3).numFmt = PCT_FMT;
      r.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
    } else {
      r.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };
    }
    r.getCell(4).font = { name: 'Calibri', size: 9, color: { argb: TEXT_MUTED } };
    r.getCell(5).font = { name: 'Calibri', size: 9, color: { argb: TEXT_MUTED } };
    r.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' };
  });

  // Note block about Google Sheets compatibility
  wsDash.addRow([]);
  const noteRow = wsDash.addRow(['Nota: Todas as fórmulas utilizam funções universais (SUM, IFERROR, AVERAGE) compatíveis com Microsoft Excel e Google Planilhas. A conversão apresentada refere-se à conversão operacional agregada por período.']);
  wsDash.mergeCells(noteRow.number, 1, noteRow.number, 5);
  noteRow.getCell(1).font = { name: 'Calibri', size: 9, italic: true, color: { argb: TEXT_MUTED } };
  noteRow.getCell(1).alignment = { wrapText: true, vertical: 'middle' };
  noteRow.height = 28;

  // ---------------------------------------------------------------------------
  // Tab 2: Lançamentos
  // ---------------------------------------------------------------------------
  const wsEntries = wb.addWorksheet('Lançamentos');
  wsEntries.columns = [
    { width: 14 },
    { width: 16 },
    { width: 16 },
    { width: 18 },
    { width: 14 },
    { width: 18 },
    { width: 14 },
    { width: 18 },
    { width: 19 },
    { width: 16 },
    { width: 32 },
  ];
  addSheetTitle(wsEntries, 'HISTÓRICO DE LANÇAMENTOS DIÁRIOS', subtitle, 11);

  const entHeader = wsEntries.addRow([
    'Data',
    'Orç. Realizados',
    'Orç. Convertidos',
    'Valor Orçamentos',
    'Qtd. Store+',
    'Valor Store+',
    'Qtd. Física',
    'Valor Física',
    'Faturamento Total',
    'Conversão Oper.',
    'Observações',
  ]);
  applyHeaderStyle(entHeader, 11);

  sortedSales.forEach((s, idx) => {
    const rowNum = 5 + idx;
    const r = wsEntries.addRow([
      brDate(s.saleDate),
      s.budgetsCreated,
      s.budgetsConverted,
      s.budgetSalesAmount,
      s.storePlusQuantity,
      s.storePlusAmount,
      s.physicalSalesQuantity,
      s.physicalSalesAmount,
      { formula: `D${rowNum}+F${rowNum}+H${rowNum}` },
      { formula: `IFERROR(C${rowNum}/B${rowNum},0)` },
      safeExcelText(s.observations),
    ]);
    r.height = 20;
    applyDataBorders(r, 11, idx % 2 === 1);
    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    [2, 3, 5, 7].forEach((c) => {
      r.getCell(c).numFmt = INT_FMT;
      r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
    });
    [4, 6, 8, 9].forEach((c) => {
      r.getCell(c).numFmt = CURRENCY_FMT;
      r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
    });
    r.getCell(10).numFmt = PCT_FMT;
    r.getCell(10).alignment = { horizontal: 'right', vertical: 'middle' };
    r.getCell(11).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
  });

  if (sortedSales.length > 0) {
    const totalRow = wsEntries.addRow([
      'TOTAL',
      { formula: `SUM(B5:B${lastDataRow})` },
      { formula: `SUM(C5:C${lastDataRow})` },
      { formula: `SUM(D5:D${lastDataRow})` },
      { formula: `SUM(E5:E${lastDataRow})` },
      { formula: `SUM(F5:F${lastDataRow})` },
      { formula: `SUM(G5:G${lastDataRow})` },
      { formula: `SUM(H5:H${lastDataRow})` },
      { formula: `SUM(I5:I${lastDataRow})` },
      { formula: `IFERROR(C${lastDataRow + 1}/B${lastDataRow + 1},0)` },
      '',
    ]);
    totalRow.height = 24;
    applyDataBorders(totalRow, 11, false, true);
    [2, 3, 5, 7].forEach((c) => {
      totalRow.getCell(c).numFmt = INT_FMT;
      totalRow.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
    });
    [4, 6, 8, 9].forEach((c) => {
      totalRow.getCell(c).numFmt = CURRENCY_FMT;
      totalRow.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
    });
    totalRow.getCell(10).numFmt = PCT_FMT;
    totalRow.getCell(10).alignment = { horizontal: 'right', vertical: 'middle' };
    wsEntries.autoFilter = `A4:K${lastDataRow}`;
  }
  wsEntries.views = [{ state: 'frozen', ySplit: 4 }];

  // ---------------------------------------------------------------------------
  // Tab 3: Resumo Mensal
  // ---------------------------------------------------------------------------
  const wsMonthly = wb.addWorksheet('Resumo Mensal');
  wsMonthly.columns = [
    { width: 14 },
    { width: 16 },
    { width: 16 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 19 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
  ];
  addSheetTitle(wsMonthly, 'RESUMO MENSAL CONSOLIDADO', safeExcelText(`Histórico consolidado · ${safeCompany} · ${storeText}`), 10);

  const mHeader = wsMonthly.addRow([
    'Mês',
    'Orç. Realizados',
    'Orç. Convertidos',
    'Vendas Orç.',
    'Vendas Store+',
    'Vendas Física',
    'Faturamento Total',
    'Qtd. Vendas',
    'Conversão Oper.',
    'Ticket Médio',
  ]);
  applyHeaderStyle(mHeader, 10);

  const monthly = computeMonthlySummaries(allSales.length > 0 ? allSales : sortedSales);
  monthly.forEach((m, idx) => {
    const rn = 5 + idx;
    const r = wsMonthly.addRow([
      m.label,
      m.budgetsCreated,
      m.budgetsConverted,
      m.budgetSalesAmount,
      m.storePlusAmount,
      m.physicalSalesAmount,
      { formula: `D${rn}+E${rn}+F${rn}` },
      m.totalSalesCount,
      { formula: `IFERROR(C${rn}/B${rn},0)` },
      { formula: `IFERROR(G${rn}/H${rn},0)` },
    ]);
    r.height = 20;
    applyDataBorders(r, 10, idx % 2 === 1);
    [2, 3, 8].forEach((c) => {
      r.getCell(c).numFmt = INT_FMT;
      r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
    });
    [4, 5, 6, 7, 10].forEach((c) => {
      r.getCell(c).numFmt = CURRENCY_FMT;
      r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
    });
    r.getCell(9).numFmt = PCT_FMT;
    r.getCell(9).alignment = { horizontal: 'right', vertical: 'middle' };
  });

  if (monthly.length > 0) {
    const endM = 4 + monthly.length;
    const tRow = wsMonthly.addRow([
      'TOTAL',
      { formula: `SUM(B5:B${endM})` },
      { formula: `SUM(C5:C${endM})` },
      { formula: `SUM(D5:D${endM})` },
      { formula: `SUM(E5:E${endM})` },
      { formula: `SUM(F5:F${endM})` },
      { formula: `SUM(G5:G${endM})` },
      { formula: `SUM(H5:H${endM})` },
      { formula: `IFERROR(C${endM + 1}/B${endM + 1},0)` },
      { formula: `IFERROR(G${endM + 1}/H${endM + 1},0)` },
    ]);
    tRow.height = 24;
    applyDataBorders(tRow, 10, false, true);
    [2, 3, 8].forEach((c) => {
      tRow.getCell(c).numFmt = INT_FMT;
      tRow.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
    });
    [4, 5, 6, 7, 10].forEach((c) => {
      tRow.getCell(c).numFmt = CURRENCY_FMT;
      tRow.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
    });
    tRow.getCell(9).numFmt = PCT_FMT;
    tRow.getCell(9).alignment = { horizontal: 'right', vertical: 'middle' };
    wsMonthly.autoFilter = `A4:J${endM}`;
  }

  // ---------------------------------------------------------------------------
  // Tab 4: Orçamentos
  // ---------------------------------------------------------------------------
  const wsBud = wb.addWorksheet('Orçamentos');
  wsBud.columns = [{ width: 14 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 20 }, { width: 18 }];
  addSheetTitle(wsBud, 'DETALHAMENTO DE ORÇAMENTOS', subtitle, 6);
  const bh = wsBud.addRow(['Data', 'Orç. Realizados', 'Orç. Convertidos', 'Conversão Oper.', 'Valor Vendido (R$)', 'Ticket Médio']);
  applyHeaderStyle(bh, 6, PETROL_DARK);
  sortedSales.forEach((s, idx) => {
    const rn = 5 + idx;
    const r = wsBud.addRow([
      brDate(s.saleDate),
      s.budgetsCreated,
      s.budgetsConverted,
      { formula: `IFERROR(C${rn}/B${rn},0)` },
      s.budgetSalesAmount,
      { formula: `IFERROR(E${rn}/C${rn},0)` },
    ]);
    r.height = 20;
    applyDataBorders(r, 6, idx % 2 === 1);
    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    [2, 3].forEach((c) => { r.getCell(c).numFmt = INT_FMT; r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
    r.getCell(4).numFmt = PCT_FMT; r.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
    [5, 6].forEach((c) => { r.getCell(c).numFmt = CURRENCY_FMT; r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
  });
  if (sortedSales.length > 0) {
    const tr = wsBud.addRow([
      'TOTAL',
      { formula: `SUM(B5:B${lastDataRow})` },
      { formula: `SUM(C5:C${lastDataRow})` },
      { formula: `IFERROR(C${lastDataRow + 1}/B${lastDataRow + 1},0)` },
      { formula: `SUM(E5:E${lastDataRow})` },
      { formula: `IFERROR(E${lastDataRow + 1}/C${lastDataRow + 1},0)` },
    ]);
    tr.height = 24;
    applyDataBorders(tr, 6, false, true);
    [2, 3].forEach((c) => { tr.getCell(c).numFmt = INT_FMT; tr.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
    tr.getCell(4).numFmt = PCT_FMT; tr.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
    [5, 6].forEach((c) => { tr.getCell(c).numFmt = CURRENCY_FMT; tr.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
    wsBud.autoFilter = `A4:F${lastDataRow}`;
  }

  // ---------------------------------------------------------------------------
  // Tab 5: Store+
  // ---------------------------------------------------------------------------
  const wsSp = wb.addWorksheet('Store+');
  wsSp.columns = [{ width: 14 }, { width: 18 }, { width: 20 }, { width: 18 }];
  addSheetTitle(wsSp, 'DETALHAMENTO STORE+', subtitle, 4);
  const sph = wsSp.addRow(['Data', 'Qtd. Vendas Store+', 'Valor Total (R$)', 'Ticket Médio']);
  applyHeaderStyle(sph, 4, PETROL_MID);
  sortedSales.forEach((s, idx) => {
    const rn = 5 + idx;
    const r = wsSp.addRow([
      brDate(s.saleDate),
      s.storePlusQuantity,
      s.storePlusAmount,
      { formula: `IFERROR(C${rn}/B${rn},0)` },
    ]);
    r.height = 20;
    applyDataBorders(r, 4, idx % 2 === 1);
    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(2).numFmt = INT_FMT; r.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
    [3, 4].forEach((c) => { r.getCell(c).numFmt = CURRENCY_FMT; r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
  });
  if (sortedSales.length > 0) {
    const tr = wsSp.addRow([
      'TOTAL',
      { formula: `SUM(B5:B${lastDataRow})` },
      { formula: `SUM(C5:C${lastDataRow})` },
      { formula: `IFERROR(C${lastDataRow + 1}/B${lastDataRow + 1},0)` },
    ]);
    tr.height = 24;
    applyDataBorders(tr, 4, false, true);
    tr.getCell(2).numFmt = INT_FMT; tr.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
    [3, 4].forEach((c) => { tr.getCell(c).numFmt = CURRENCY_FMT; tr.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
    wsSp.autoFilter = `A4:D${lastDataRow}`;
  }

  // ---------------------------------------------------------------------------
  // Tab 6: Loja Física
  // ---------------------------------------------------------------------------
  const wsPhys = wb.addWorksheet('Loja Física');
  wsPhys.columns = [{ width: 14 }, { width: 18 }, { width: 20 }, { width: 18 }];
  addSheetTitle(wsPhys, 'DETALHAMENTO LOJA FÍSICA', subtitle, 4);
  const ph = wsPhys.addRow(['Data', 'Qtd. Vendas Físicas', 'Valor Total (R$)', 'Ticket Médio']);
  applyHeaderStyle(ph, 4, 'FF475569');
  sortedSales.forEach((s, idx) => {
    const rn = 5 + idx;
    const r = wsPhys.addRow([
      brDate(s.saleDate),
      s.physicalSalesQuantity,
      s.physicalSalesAmount,
      { formula: `IFERROR(C${rn}/B${rn},0)` },
    ]);
    r.height = 20;
    applyDataBorders(r, 4, idx % 2 === 1);
    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(2).numFmt = INT_FMT; r.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
    [3, 4].forEach((c) => { r.getCell(c).numFmt = CURRENCY_FMT; r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
  });
  if (sortedSales.length > 0) {
    const tr = wsPhys.addRow([
      'TOTAL',
      { formula: `SUM(B5:B${lastDataRow})` },
      { formula: `SUM(C5:C${lastDataRow})` },
      { formula: `IFERROR(C${lastDataRow + 1}/B${lastDataRow + 1},0)` },
    ]);
    tr.height = 24;
    applyDataBorders(tr, 4, false, true);
    tr.getCell(2).numFmt = INT_FMT; tr.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
    [3, 4].forEach((c) => { tr.getCell(c).numFmt = CURRENCY_FMT; tr.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
    wsPhys.autoFilter = `A4:D${lastDataRow}`;
  }

  // ---------------------------------------------------------------------------
  // Tab 7: Metas
  // ---------------------------------------------------------------------------
  const wsGoals = wb.addWorksheet('Metas');
  wsGoals.columns = [{ width: 16 }, { width: 20 }, { width: 20 }, { width: 18 }, { width: 18 }, { width: 18 }];
  addSheetTitle(wsGoals, 'METAS COMERCIAIS MENSAIS', safeExcelText(`Unidade: ${storeText} · ${safeCompany}`), 6);
  const gh = wsGoals.addRow(['Mês Referência', 'Meta Faturamento', 'Meta Orçamentos (R$)', 'Meta Store+ (R$)', 'Meta Física (R$)', 'Meta Qtd. Orçamentos']);
  applyHeaderStyle(gh, 6, PETROL_DARK);

  goals.forEach((g, idx) => {
    const r = wsGoals.addRow([
      formatMonthShort(g.referenceMonth),
      g.revenueGoal,
      g.budgetSalesGoal,
      g.storePlusGoal,
      g.physicalSalesGoal,
      g.budgetsGoal,
    ]);
    r.height = 20;
    applyDataBorders(r, 6, idx % 2 === 1);
    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    [2, 3, 4, 5].forEach((c) => { r.getCell(c).numFmt = CURRENCY_FMT; r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
    r.getCell(6).numFmt = INT_FMT; r.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
  });

  if (goals.length > 0) {
    const gEnd = 4 + goals.length;
    const gTotal = wsGoals.addRow([
      'TOTAL',
      { formula: `SUM(B5:B${gEnd})` },
      { formula: `SUM(C5:C${gEnd})` },
      { formula: `SUM(D5:D${gEnd})` },
      { formula: `SUM(E5:E${gEnd})` },
      { formula: `SUM(F5:F${gEnd})` },
    ]);
    gTotal.height = 24;
    applyDataBorders(gTotal, 6, false, true);
    [2, 3, 4, 5].forEach((c) => { gTotal.getCell(c).numFmt = CURRENCY_FMT; gTotal.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
    gTotal.getCell(6).numFmt = INT_FMT; gTotal.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
    wsGoals.autoFilter = `A4:F${gEnd}`;
  }

  // Trigger client-side download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sales-bi-${range.startDate}-a-${range.endDate}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
