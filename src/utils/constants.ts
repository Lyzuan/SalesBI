import { PeriodPreset, UserRole } from '../types/sales';

export const PRIMARY_ADMIN_EMAIL = (
  (import.meta.env.VITE_PRIMARY_ADMIN_EMAIL as string | undefined) || ''
).trim().toLowerCase();

export const PRIMARY_ADMIN_EMAIL_SHA256 =
  'babaf62f86287c96decf1f78c2fb8ed245ef6d04ff80cfebdac4d4ff3f3da2f3';

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'Administrador',
  [UserRole.LOJISTA]: 'Lojista',
  [UserRole.VIEWER]: 'Visualizador',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'Acesso total: todas as lojas, vendas, metas, exclusões e gestão de usuários.',
  [UserRole.LOJISTA]: 'Visualiza vendas/metas e lança ou edita vendas diárias da(s) loja(s) vinculada(s).',
  [UserRole.VIEWER]: 'Somente leitura: acompanha dashboard, análises BI, metas e relatórios.',
};

/**
 * Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const VALIDATION = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  EMAIL_PATTERN: /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  MONTH_PATTERN: /^[0-9]{4}-[0-9]{2}$/,
  MAX_ID_LEN: 128,
  MAX_NAME_LEN: 120,
  MAX_CODE_LEN: 40,
  MAX_CITY_LEN: 100,
  MAX_EMAIL_LEN: 200,
  MAX_STORE_IDS: 20,
  MAX_OBSERVATIONS_LEN: 1000,
  MAX_COUNT: 10_000_000,
  MAX_AMOUNT: 10_000_000_000,
} as const;

export const PERIOD_OPTIONS: { value: PeriodPreset; label: string }[] = [
  { value: PeriodPreset.TODAY, label: 'Hoje' },
  { value: PeriodPreset.YESTERDAY, label: 'Ontem' },
  { value: PeriodPreset.CURRENT_WEEK, label: 'Semana atual' },
  { value: PeriodPreset.CURRENT_MONTH, label: 'Mês atual' },
  { value: PeriodPreset.PREVIOUS_MONTH, label: 'Mês anterior' },
  { value: PeriodPreset.LAST_30_DAYS, label: 'Últimos 30 dias' },
  { value: PeriodPreset.CURRENT_YEAR, label: 'Ano atual' },
  { value: PeriodPreset.CUSTOM, label: 'Personalizado' },
];

export const MONTH_NAMES_SHORT = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
] as const;

export const MONTH_NAMES_FULL = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
] as const;

export const WEEKDAY_NAMES_SHORT = [
  'Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb',
] as const;

export const CHART_COLORS = {
  budgets: '#0f3d4f',
  storePlus: '#2a7f9e',
  physical: '#64748b',
  conversion: '#15803d',
  goal: '#b45309',
  negative: '#b91c1c',
  grid: '#e2e8f0',
  axis: '#64748b',
} as const;

export const DEMO_STORE_ID = 'demo_store_matriz';
