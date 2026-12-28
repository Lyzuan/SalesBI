import type { Timestamp } from 'firebase/firestore';

export enum UserRole {
  ADMIN = 'admin',
  LOJISTA = 'lojista',
  VIEWER = 'viewer',
}

export interface AccessGrant {
  email: string; // Lowercase email, also used as Firestore doc ID
  name: string;
  role: UserRole;
  allStores: boolean;
  storeIds: string[];
  isActive: boolean;
  invitedBy: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface AccessGrantInput {
  email: string;
  name: string;
  role: UserRole;
  allStores: boolean;
  storeIds: string[];
  isActive: boolean;
}

export enum PeriodPreset {
  TODAY = 'today',
  YESTERDAY = 'yesterday',
  CURRENT_WEEK = 'current_week',
  CURRENT_MONTH = 'current_month',
  PREVIOUS_MONTH = 'previous_month',
  LAST_30_DAYS = 'last_30_days',
  CURRENT_YEAR = 'current_year',
  CUSTOM = 'custom',
}

export interface DateRange {
  preset: PeriodPreset;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

export interface Profile {
  userId: string;
  name: string;
  email: string;
  companyName: string;
  defaultStoreId: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface Store {
  id: string;
  ownerId: string;
  name: string;
  code: string;
  city: string;
  isActive: boolean;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface DailySale {
  id: string; // Deterministic: `${storeId}_${saleDate}`
  ownerId: string;
  storeId: string;
  saleDate: string; // YYYY-MM-DD
  budgetsCreated: number;
  budgetsConverted: number;
  budgetSalesAmount: number;
  storePlusQuantity: number;
  storePlusAmount: number;
  physicalSalesQuantity: number;
  physicalSalesAmount: number;
  observations: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface DailySaleInput {
  storeId: string;
  saleDate: string;
  budgetsCreated: number;
  budgetsConverted: number;
  budgetSalesAmount: number;
  storePlusQuantity: number;
  storePlusAmount: number;
  physicalSalesQuantity: number;
  physicalSalesAmount: number;
  observations: string;
}

export interface MonthlyGoal {
  id: string; // Deterministic: `${storeId}_${referenceMonth}`
  ownerId: string;
  storeId: string;
  referenceMonth: string; // YYYY-MM
  revenueGoal: number;
  budgetSalesGoal: number;
  storePlusGoal: number;
  physicalSalesGoal: number;
  budgetsGoal: number;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface MonthlyGoalInput {
  storeId: string;
  referenceMonth: string;
  revenueGoal: number;
  budgetSalesGoal: number;
  storePlusGoal: number;
  physicalSalesGoal: number;
  budgetsGoal: number;
}

export interface PeriodKpis {
  totalRevenue: number;
  totalSalesCount: number;
  budgetsCreated: number;
  budgetsConverted: number;
  budgetSalesAmount: number;
  storePlusQuantity: number;
  storePlusAmount: number;
  physicalSalesQuantity: number;
  physicalSalesAmount: number;
  /** Conversão operacional por período = convertidos / realizados * 100 */
  operationalConversionRate: number;
  averageTicket: number;
  budgetAverageTicket: number;
  storePlusAverageTicket: number;
  physicalAverageTicket: number;
  budgetSharePct: number;
  storePlusSharePct: number;
  physicalSharePct: number;
  revenueGoal: number;
  goalAttainmentPct: number;
  hasGoal: boolean;
  daysWithRecords: number;
}

export interface MonthlySummaryRow {
  month: string; // YYYY-MM
  label: string; // e.g., Dez/2026
  budgetsCreated: number;
  budgetsConverted: number;
  budgetSalesAmount: number;
  storePlusQuantity: number;
  storePlusAmount: number;
  physicalSalesQuantity: number;
  physicalSalesAmount: number;
  totalRevenue: number;
  totalSalesCount: number;
  operationalConversionRate: number;
  averageTicket: number;
  previousMonthRevenue: number | null;
  deltaPct: number | null;
}

export interface GoalProgressItem {
  key: string;
  label: string;
  isCurrency: boolean;
  goal: number;
  actual: number;
  remaining: number;
  attainmentPct: number;
  projectedClosing: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}
