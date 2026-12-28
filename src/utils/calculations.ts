import {
  DailySale,
  DateRange,
  GoalProgressItem,
  MonthlyGoal,
  MonthlySummaryRow,
  PeriodKpis,
} from '../types/sales';
import { WEEKDAY_NAMES_SHORT } from './constants';
import {
  getDaysInMonth,
  getElapsedDaysInMonth,
  getMonthsInRange,
  parseIsoDate,
} from './dateFilters';
import { formatMonthShort } from './formatters';

/** Safe division returning 0 instead of NaN or Infinity. */
export function safeDivide(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return 0;
  }
  const result = numerator / denominator;
  return Number.isFinite(result) ? result : 0;
}

export function getSaleTotalRevenue(sale: Pick<DailySale, 'budgetSalesAmount' | 'storePlusAmount' | 'physicalSalesAmount'>): number {
  return (
    (Number(sale.budgetSalesAmount) || 0) +
    (Number(sale.storePlusAmount) || 0) +
    (Number(sale.physicalSalesAmount) || 0)
  );
}

export function getSaleTotalQuantity(sale: Pick<DailySale, 'budgetsConverted' | 'storePlusQuantity' | 'physicalSalesQuantity'>): number {
  return (
    (Number(sale.budgetsConverted) || 0) +
    (Number(sale.storePlusQuantity) || 0) +
    (Number(sale.physicalSalesQuantity) || 0)
  );
}

export function filterSalesByRange(sales: DailySale[], range: DateRange): DailySale[] {
  return sales
    .filter((s) => s.saleDate >= range.startDate && s.saleDate <= range.endDate)
    .sort((a, b) => a.saleDate.localeCompare(b.saleDate));
}

/**
 * Calculates aggregated commercial KPIs for the filtered sales and corresponding goals.
 * Note: Budgets created are NEVER summed into sales revenue or sales count.
 */
export function computePeriodKpis(
  filteredSales: DailySale[],
  goals: MonthlyGoal[],
  range: DateRange
): PeriodKpis {
  let budgetsCreated = 0;
  let budgetsConverted = 0;
  let budgetSalesAmount = 0;
  let storePlusQuantity = 0;
  let storePlusAmount = 0;
  let physicalSalesQuantity = 0;
  let physicalSalesAmount = 0;

  for (const s of filteredSales) {
    budgetsCreated += Number(s.budgetsCreated) || 0;
    budgetsConverted += Number(s.budgetsConverted) || 0;
    budgetSalesAmount += Number(s.budgetSalesAmount) || 0;
    storePlusQuantity += Number(s.storePlusQuantity) || 0;
    storePlusAmount += Number(s.storePlusAmount) || 0;
    physicalSalesQuantity += Number(s.physicalSalesQuantity) || 0;
    physicalSalesAmount += Number(s.physicalSalesAmount) || 0;
  }

  const totalRevenue = budgetSalesAmount + storePlusAmount + physicalSalesAmount;
  const totalSalesCount = budgetsConverted + storePlusQuantity + physicalSalesQuantity;

  const monthsInRange = new Set(getMonthsInRange(range));
  const matchingGoals = goals.filter((g) => monthsInRange.has(g.referenceMonth));
  const revenueGoal = matchingGoals.reduce((sum, g) => sum + (Number(g.revenueGoal) || 0), 0);
  const hasGoal = revenueGoal > 0;

  return {
    totalRevenue,
    totalSalesCount,
    budgetsCreated,
    budgetsConverted,
    budgetSalesAmount,
    storePlusQuantity,
    storePlusAmount,
    physicalSalesQuantity,
    physicalSalesAmount,
    operationalConversionRate: safeDivide(budgetsConverted, budgetsCreated) * 100,
    averageTicket: safeDivide(totalRevenue, totalSalesCount),
    budgetAverageTicket: safeDivide(budgetSalesAmount, budgetsConverted),
    storePlusAverageTicket: safeDivide(storePlusAmount, storePlusQuantity),
    physicalAverageTicket: safeDivide(physicalSalesAmount, physicalSalesQuantity),
    budgetSharePct: safeDivide(budgetSalesAmount, totalRevenue) * 100,
    storePlusSharePct: safeDivide(storePlusAmount, totalRevenue) * 100,
    physicalSharePct: safeDivide(physicalSalesAmount, totalRevenue) * 100,
    revenueGoal,
    goalAttainmentPct: hasGoal ? safeDivide(totalRevenue, revenueGoal) * 100 : 0,
    hasGoal,
    daysWithRecords: new Set(filteredSales.map((s) => s.saleDate)).size,
  };
}

/** Groups all sales into chronological monthly summary rows with MoM variation. */
export function computeMonthlySummaries(sales: DailySale[]): MonthlySummaryRow[] {
  const map = new Map<string, {
    budgetsCreated: number;
    budgetsConverted: number;
    budgetSalesAmount: number;
    storePlusQuantity: number;
    storePlusAmount: number;
    physicalSalesQuantity: number;
    physicalSalesAmount: number;
  }>();

  for (const s of sales) {
    const month = s.saleDate.slice(0, 7);
    const prev = map.get(month) || {
      budgetsCreated: 0,
      budgetsConverted: 0,
      budgetSalesAmount: 0,
      storePlusQuantity: 0,
      storePlusAmount: 0,
      physicalSalesQuantity: 0,
      physicalSalesAmount: 0,
    };
    prev.budgetsCreated += Number(s.budgetsCreated) || 0;
    prev.budgetsConverted += Number(s.budgetsConverted) || 0;
    prev.budgetSalesAmount += Number(s.budgetSalesAmount) || 0;
    prev.storePlusQuantity += Number(s.storePlusQuantity) || 0;
    prev.storePlusAmount += Number(s.storePlusAmount) || 0;
    prev.physicalSalesQuantity += Number(s.physicalSalesQuantity) || 0;
    prev.physicalSalesAmount += Number(s.physicalSalesAmount) || 0;
    map.set(month, prev);
  }

  const sortedMonths = Array.from(map.keys()).sort();
  const rows: MonthlySummaryRow[] = [];

  for (let i = 0; i < sortedMonths.length; i++) {
    const month = sortedMonths[i];
    const agg = map.get(month)!;
    const totalRevenue = agg.budgetSalesAmount + agg.storePlusAmount + agg.physicalSalesAmount;
    const totalSalesCount = agg.budgetsConverted + agg.storePlusQuantity + agg.physicalSalesQuantity;
    const prevRow = i > 0 ? rows[i - 1] : null;
    const previousMonthRevenue = prevRow ? prevRow.totalRevenue : null;
    const deltaPct =
      previousMonthRevenue !== null && previousMonthRevenue > 0
        ? ((totalRevenue - previousMonthRevenue) / previousMonthRevenue) * 100
        : null;

    rows.push({
      month,
      label: formatMonthShort(month),
      ...agg,
      totalRevenue,
      totalSalesCount,
      operationalConversionRate: safeDivide(agg.budgetsConverted, agg.budgetsCreated) * 100,
      averageTicket: safeDivide(totalRevenue, totalSalesCount),
      previousMonthRevenue,
      deltaPct,
    });
  }

  return rows;
}

/**
 * Computes progress and pace-based linear closing projection for a given month.
 * Note: projection is strictly an estimate based on current period pace.
 */
export function computeGoalProgress(
  referenceMonth: string,
  monthSales: DailySale[],
  goal: MonthlyGoal | null
): GoalProgressItem[] {
  const daysInMonth = getDaysInMonth(referenceMonth);
  const elapsedDays = getElapsedDaysInMonth(referenceMonth);

  const totals = monthSales.reduce(
    (acc, s) => ({
      revenue: acc.revenue + getSaleTotalRevenue(s),
      budgetSales: acc.budgetSales + (Number(s.budgetSalesAmount) || 0),
      storePlus: acc.storePlus + (Number(s.storePlusAmount) || 0),
      physical: acc.physical + (Number(s.physicalSalesAmount) || 0),
      budgetsCreated: acc.budgetsCreated + (Number(s.budgetsCreated) || 0),
    }),
    { revenue: 0, budgetSales: 0, storePlus: 0, physical: 0, budgetsCreated: 0 }
  );

  const project = (actual: number): number => {
    if (elapsedDays <= 0) return 0;
    if (elapsedDays >= daysInMonth) return actual;
    return safeDivide(actual, elapsedDays) * daysInMonth;
  };

  const buildItem = (
    key: string,
    label: string,
    isCurrency: boolean,
    goalVal: number,
    actualVal: number
  ): GoalProgressItem => ({
    key,
    label,
    isCurrency,
    goal: goalVal,
    actual: actualVal,
    remaining: Math.max(0, goalVal - actualVal),
    attainmentPct: goalVal > 0 ? safeDivide(actualVal, goalVal) * 100 : 0,
    projectedClosing: project(actualVal),
  });

  return [
    buildItem('revenueGoal', 'Faturamento total', true, goal?.revenueGoal || 0, totals.revenue),
    buildItem('budgetSalesGoal', 'Vendas de orçamentos', true, goal?.budgetSalesGoal || 0, totals.budgetSales),
    buildItem('storePlusGoal', 'Vendas Store+', true, goal?.storePlusGoal || 0, totals.storePlus),
    buildItem('physicalSalesGoal', 'Vendas loja física', true, goal?.physicalSalesGoal || 0, totals.physical),
    buildItem('budgetsGoal', 'Quantidade de orçamentos', false, goal?.budgetsGoal || 0, totals.budgetsCreated),
  ];
}

/** Weekday breakdown for BI Analytics page. */
export function computeWeekdayBreakdown(sales: DailySale[]) {
  const buckets = WEEKDAY_NAMES_SHORT.map((name, index) => ({
    index,
    day: name,
    revenue: 0,
    salesCount: 0,
    budgetsCreated: 0,
    budgetsConverted: 0,
    daysCount: 0,
  }));

  for (const s of sales) {
    const d = parseIsoDate(s.saleDate).getDay();
    const bucket = buckets[d];
    if (!bucket) continue;
    bucket.revenue += getSaleTotalRevenue(s);
    bucket.salesCount += getSaleTotalQuantity(s);
    bucket.budgetsCreated += Number(s.budgetsCreated) || 0;
    bucket.budgetsConverted += Number(s.budgetsConverted) || 0;
    bucket.daysCount += 1;
  }

  return buckets.map((b) => ({
    day: b.day,
    revenue: b.revenue,
    avgDailyRevenue: safeDivide(b.revenue, b.daysCount),
    salesCount: b.salesCount,
    conversionRate: safeDivide(b.budgetsConverted, b.budgetsCreated) * 100,
    daysCount: b.daysCount,
  }));
}

/** Daily chart points including derived totals & conversion rate. */
export function buildDailySeries(sales: DailySale[]) {
  const sorted = [...sales].sort((a, b) => a.saleDate.localeCompare(b.saleDate));
  return sorted.map((s) => {
    const totalRevenue = getSaleTotalRevenue(s);
    const totalQuantity = getSaleTotalQuantity(s);
    return {
      ...s,
      totalRevenue,
      totalQuantity,
      operationalConversionRate: safeDivide(s.budgetsConverted, s.budgetsCreated) * 100,
      averageTicket: safeDivide(totalRevenue, totalQuantity),
      budgetSharePct: safeDivide(s.budgetSalesAmount, totalRevenue) * 100,
      storePlusSharePct: safeDivide(s.storePlusAmount, totalRevenue) * 100,
      physicalSharePct: safeDivide(s.physicalSalesAmount, totalRevenue) * 100,
    };
  });
}
