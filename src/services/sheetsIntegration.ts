/**
 * Architectural contract for optional future Google Sheets API v4 automatic sync.
 *
 * In v1, Sales BI delivers full compatibility via direct XLSX (7 tabs with
 * universal formulas) and UTF-8 CSV exports that import cleanly into Google Sheets.
 *
 * Automatic sync is intentionally NOT active in v1 because it requires an OAuth 2.0
 * client consent flow for `https://www.googleapis.com/auth/spreadsheets`.
 * Credentials must never be exposed in frontend code.
 */
export interface GoogleSheetsSyncConfig {
  spreadsheetId: string;
  autoSyncEnabled: false;
  lastExportedAt: string | null;
}

export const GOOGLE_SHEETS_FUTURE_STATUS = {
  availableInV1: false,
  supportedNow: ['Exportação XLSX (7 abas com fórmulas universais)', 'Exportação CSV UTF-8'],
  plannedMechanism: 'Google OAuth 2.0 + Google Sheets API v4 (sem expor chaves privadas no frontend)',
} as const;
