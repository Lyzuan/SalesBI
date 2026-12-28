import { DailySale, MonthlyGoal, Store } from '../types/sales';
import { DEMO_STORE_ID } from './constants';
import { toIsoDate, toIsoMonth } from './dateFilters';

/**
 * Isolated demonstration dataset stored strictly in memory.
 * Never written to the official Firestore database.
 */
export function buildDemoStore(): Store {
  return {
    id: DEMO_STORE_ID,
    ownerId: 'demo',
    name: 'Loja Matriz (Demonstração)',
    code: 'DEMO-01',
    city: 'São Paulo - SP',
    isActive: true,
  };
}

function deterministicValue(seed: number, min: number, max: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  const frac = x - Math.floor(x);
  return Math.round(min + frac * (max - min));
}

export function buildDemoSales(): DailySale[] {
  const sales: DailySale[] = [];
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - 2, 1);
  const cursor = new Date(start);
  let seed = 101;

  while (cursor <= today) {
    const dayOfWeek = cursor.getDay();
    // Skip Sundays to reflect realistic retail schedule
    if (dayOfWeek !== 0) {
      const iso = toIsoDate(cursor);
      const isWeekendBoost = dayOfWeek === 6 ? 1.25 : 1.0;

      const budgetsCreated = deterministicValue(seed++, 14, 34);
      const conversionFactor = 0.28 + (deterministicValue(seed++, 0, 18) / 100);
      const budgetsConverted = Math.min(budgetsCreated, Math.max(2, Math.round(budgetsCreated * conversionFactor)));
      const budgetAvg = deterministicValue(seed++, 780, 1450);
      const budgetSalesAmount = Math.round(budgetsConverted * budgetAvg * isWeekendBoost);

      const storePlusQuantity = deterministicValue(seed++, 4, 15);
      const storePlusAvg = deterministicValue(seed++, 290, 620);
      const storePlusAmount = Math.round(storePlusQuantity * storePlusAvg * isWeekendBoost);

      const physicalSalesQuantity = deterministicValue(seed++, 9, 28);
      const physicalAvg = deterministicValue(seed++, 180, 410);
      const physicalSalesAmount = Math.round(physicalSalesQuantity * physicalAvg * isWeekendBoost);

      sales.push({
        id: `${DEMO_STORE_ID}_${iso}`,
        ownerId: 'demo',
        storeId: DEMO_STORE_ID,
        saleDate: iso,
        budgetsCreated,
        budgetsConverted,
        budgetSalesAmount,
        storePlusQuantity,
        storePlusAmount,
        physicalSalesQuantity,
        physicalSalesAmount,
        observations: dayOfWeek === 6 ? 'Movimento intensificado de sábado.' : '',
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return sales;
}

export function buildDemoGoals(): MonthlyGoal[] {
  const today = new Date();
  const goals: MonthlyGoal[] = [];

  for (let offset = -2; offset <= 0; offset++) {
    const d = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const ref = toIsoMonth(d);
    const revenueGoal = offset === 0 ? 480000 : offset === -1 ? 450000 : 420000;
    goals.push({
      id: `${DEMO_STORE_ID}_${ref}`,
      ownerId: 'demo',
      storeId: DEMO_STORE_ID,
      referenceMonth: ref,
      revenueGoal,
      budgetSalesGoal: Math.round(revenueGoal * 0.48),
      storePlusGoal: Math.round(revenueGoal * 0.24),
      physicalSalesGoal: Math.round(revenueGoal * 0.28),
      budgetsGoal: offset === 0 ? 600 : 560,
    });
  }

  return goals;
}
