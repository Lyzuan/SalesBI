import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Edit3, RotateCcw, Save } from 'lucide-react';
import { CurrencyInput } from '../components/CurrencyInput';
import { useData } from '../contexts/DataContext';
import { DailySaleInput } from '../types/sales';
import { getFriendlyFirestoreMessage } from '../services/firebase';
import { safeDivide } from '../utils/calculations';
import { VALIDATION } from '../utils/constants';
import { getTodayIso } from '../utils/dateFilters';
import { formatCurrency, formatDateBR, formatInteger, formatPercent } from '../utils/formatters';

function createInitialForm(storeId: string, saleDate = getTodayIso()): DailySaleInput {
  return {
    storeId,
    saleDate,
    budgetsCreated: 0,
    budgetsConverted: 0,
    budgetSalesAmount: 0,
    storePlusQuantity: 0,
    storePlusAmount: 0,
    physicalSalesQuantity: 0,
    physicalSalesAmount: 0,
    observations: '',
  };
}

export const DailyEntryPage: React.FC = () => {
  const {
    stores,
    activeStoreId,
    allSales,
    saveDailySale,
    notify,
    isDemoMode,
  } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const editIdParam = searchParams.get('editar');

  const [form, setForm] = useState<DailySaleInput>(() =>
    createInitialForm(activeStoreId || stores[0]?.id || '')
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState<string | null>(null);

  // Sync default store when workspace loads
  useEffect(() => {
    if (!editingId && !form.storeId && activeStoreId) {
      setForm((prev) => ({ ...prev, storeId: activeStoreId }));
    }
  }, [activeStoreId, editingId, form.storeId]);

  // Load entry if arriving via ?editar=<saleId>
  useEffect(() => {
    if (!editIdParam) return;
    const found = allSales.find((s) => s.id === editIdParam);
    if (found) {
      setEditingId(found.id);
      setForm({
        storeId: found.storeId,
        saleDate: found.saleDate,
        budgetsCreated: found.budgetsCreated,
        budgetsConverted: found.budgetsConverted,
        budgetSalesAmount: found.budgetSalesAmount,
        storePlusQuantity: found.storePlusQuantity,
        storePlusAmount: found.storePlusAmount,
        physicalSalesQuantity: found.physicalSalesQuantity,
        physicalSalesAmount: found.physicalSalesAmount,
        observations: found.observations || '',
      });
      setFormError(null);
      setSavedSuccess(null);
    }
  }, [editIdParam, allSales]);

  // Detect duplicate entry for the selected store + date when creating new record
  const duplicateEntry = useMemo(() => {
    if (editingId) return null;
    if (!form.storeId || !form.saleDate) return null;
    return (
      allSales.find(
        (s) => s.storeId === form.storeId && s.saleDate === form.saleDate
      ) || null
    );
  }, [allSales, editingId, form.storeId, form.saleDate]);

  // Live preview calculations
  const previewTotalRevenue =
    (form.budgetSalesAmount || 0) +
    (form.storePlusAmount || 0) +
    (form.physicalSalesAmount || 0);
  const previewTotalQty =
    (form.budgetsConverted || 0) +
    (form.storePlusQuantity || 0) +
    (form.physicalSalesQuantity || 0);
  const previewAvgTicket = safeDivide(previewTotalRevenue, previewTotalQty);
  const previewConversion = safeDivide(form.budgetsConverted, form.budgetsCreated) * 100;

  const updateCount = (field: keyof DailySaleInput, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    const num = cleaned ? Math.min(VALIDATION.MAX_COUNT, parseInt(cleaned, 10)) : 0;
    setForm((prev) => ({ ...prev, [field]: Number.isFinite(num) ? num : 0 }));
    setSavedSuccess(null);
  };

  const handleLoadDuplicateForEdit = () => {
    if (!duplicateEntry) return;
    setEditingId(duplicateEntry.id);
    setForm({
      storeId: duplicateEntry.storeId,
      saleDate: duplicateEntry.saleDate,
      budgetsCreated: duplicateEntry.budgetsCreated,
      budgetsConverted: duplicateEntry.budgetsConverted,
      budgetSalesAmount: duplicateEntry.budgetSalesAmount,
      storePlusQuantity: duplicateEntry.storePlusQuantity,
      storePlusAmount: duplicateEntry.storePlusAmount,
      physicalSalesQuantity: duplicateEntry.physicalSalesQuantity,
      physicalSalesAmount: duplicateEntry.physicalSalesAmount,
      observations: duplicateEntry.observations || '',
    });
    setFormError(null);
    setSavedSuccess(null);
  };

  const handleReset = () => {
    setEditingId(null);
    setForm(createInitialForm(activeStoreId || stores[0]?.id || ''));
    setFormError(null);
    if (editIdParam) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedSuccess(null);

    if (!form.saleDate || !VALIDATION.DATE_PATTERN.test(form.saleDate)) {
      setFormError('Informe uma data válida para o lançamento.');
      return;
    }
    if (!form.storeId) {
      setFormError('Selecione a unidade/loja do lançamento.');
      return;
    }
    if (!editingId && duplicateEntry) {
      setFormError(
        `Já existe um lançamento para ${formatDateBR(form.saleDate)} nesta unidade. Clique em "Editar lançamento existente" para atualizá-lo.`
      );
      return;
    }

    const numericFields = [
      form.budgetsCreated,
      form.budgetsConverted,
      form.budgetSalesAmount,
      form.storePlusQuantity,
      form.storePlusAmount,
      form.physicalSalesQuantity,
      form.physicalSalesAmount,
    ];
    if (numericFields.some((n) => !Number.isFinite(n) || n < 0)) {
      setFormError('Nenhum valor ou quantidade pode ser negativo.');
      return;
    }

    setSaving(true);
    try {
      await saveDailySale(form, editingId || undefined);
      const dateText = formatDateBR(form.saleDate);
      const msg = editingId
        ? `Lançamento de ${dateText} atualizado com sucesso.`
        : `Lançamento de ${dateText} salvo com sucesso.`;

      setSavedSuccess(msg);
      notify('success', editingId ? 'Lançamento atualizado' : 'Lançamento salvo', msg);

      // Clear form after successful save
      setEditingId(null);
      setForm(createInitialForm(form.storeId, getTodayIso()));
      if (editIdParam) {
        setSearchParams({}, { replace: true });
      }
    } catch (err) {
      const msg = getFriendlyFirestoreMessage(err);
      setFormError(msg);
      notify('error', 'Erro ao salvar lançamento', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--color-ink)] tracking-tight">
            {editingId ? 'Editar lançamento diário' : 'Lançamento diário'}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
            Registre rapidamente os resultados do dia por modalidade. Valores zerados são permitidos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/historico')}
          className="px-4 py-2 text-sm font-medium text-[var(--color-ink-secondary)] bg-white border border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Ver histórico
        </button>
      </div>

      {/* Live Preview Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[var(--color-petrol-800)] text-white rounded-xl p-4">
          <div className="text-[11px] text-slate-300">Faturamento previsto</div>
          <div className="mt-1 text-lg font-bold font-mono-num">
            {formatCurrency(previewTotalRevenue)}
          </div>
        </div>
        <div className="bg-white border border-[var(--color-border)] rounded-xl p-4">
          <div className="text-[11px] text-[var(--color-ink-muted)]">Qtd. total de vendas</div>
          <div className="mt-1 text-lg font-bold font-mono-num text-[var(--color-ink)]">
            {formatInteger(previewTotalQty)}
          </div>
        </div>
        <div className="bg-white border border-[var(--color-border)] rounded-xl p-4">
          <div className="text-[11px] text-[var(--color-ink-muted)]">Ticket médio do dia</div>
          <div className="mt-1 text-lg font-bold font-mono-num text-[var(--color-ink)]">
            {formatCurrency(previewAvgTicket)}
          </div>
        </div>
        <div className="bg-white border border-[var(--color-border)] rounded-xl p-4">
          <div className="text-[11px] text-[var(--color-ink-muted)]">Conversão operacional</div>
          <div className="mt-1 text-lg font-bold font-mono-num text-[var(--color-ink)]">
            {formatPercent(previewConversion)}
          </div>
        </div>
      </div>

      {/* Duplicate Warning Banner */}
      {duplicateEntry && (
        <div className="bg-[var(--color-warning-bg)] border border-[var(--color-warning-border)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[var(--color-warning)]">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Já existe um lançamento para {formatDateBR(duplicateEntry.saleDate)} nesta unidade.
              </p>
              <p className="text-xs mt-0.5">
                Para evitar duplicidade, edite o registro existente em vez de criar um novo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLoadDuplicateForEdit}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--color-warning)] hover:bg-amber-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Editar lançamento existente
          </button>
        </div>
      )}

      {/* Success / Error Alerts */}
      {savedSuccess && (
        <div className="bg-[var(--color-positive-bg)] border border-[var(--color-positive-border)] rounded-xl p-4 flex items-center gap-2.5 text-sm text-[var(--color-positive)]">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{savedSuccess}</span>
        </div>
      )}
      {formError && (
        <div className="bg-[var(--color-negative-bg)] border border-[var(--color-negative-border)] rounded-xl p-4 flex items-center gap-2.5 text-sm text-[var(--color-negative)]">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* General Data */}
        <section className="bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-[var(--color-ink)] mb-4">
            Dados gerais
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sale-date"
                className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
              >
                Data do lançamento <span className="text-[var(--color-negative)]">*</span>
              </label>
              <input
                id="sale-date"
                type="date"
                required
                disabled={Boolean(editingId)}
                value={form.saleDate}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, saleDate: e.target.value }));
                  setSavedSuccess(null);
                  setFormError(null);
                }}
                className="w-full h-10 px-3 text-sm font-mono-num text-[var(--color-ink)] bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none disabled:bg-[var(--color-surface-subtle)] disabled:text-[var(--color-ink-muted)]"
              />
              {editingId && (
                <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
                  A data e a unidade não podem ser alteradas na edição para preservar a unicidade.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="sale-store"
                className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
              >
                Unidade / Loja <span className="text-[var(--color-negative)]">*</span>
              </label>
              <select
                id="sale-store"
                required
                disabled={Boolean(editingId) || isDemoMode}
                value={form.storeId}
                onChange={(e) => setForm((prev) => ({ ...prev, storeId: e.target.value }))}
                className="w-full h-10 px-3 text-sm text-[var(--color-ink)] bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none disabled:bg-[var(--color-surface-subtle)]"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.code ? ` (${s.code})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* ORÇAMENTOS */}
        <section className="bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">Orçamentos</h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
              Orçamentos realizados não são somados como vendas — apenas convertidos e valor vendido entram no faturamento.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="budgets-created"
                className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
              >
                Orçamentos realizados <span className="text-[var(--color-negative)]">*</span>
              </label>
              <input
                id="budgets-created"
                type="text"
                inputMode="numeric"
                value={form.budgetsCreated}
                onChange={(e) => updateCount('budgetsCreated', e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono-num text-right text-[var(--color-ink)] bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="budgets-converted"
                className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
              >
                Orçamentos convertidos <span className="text-[var(--color-negative)]">*</span>
              </label>
              <input
                id="budgets-converted"
                type="text"
                inputMode="numeric"
                value={form.budgetsConverted}
                onChange={(e) => updateCount('budgetsConverted', e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono-num text-right text-[var(--color-ink)] bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
              />
            </div>

            <CurrencyInput
              id="budget-sales-amount"
              label="Valor das vendas de orçamentos"
              required
              value={form.budgetSalesAmount}
              onChange={(v) => {
                setForm((prev) => ({ ...prev, budgetSalesAmount: v }));
                setSavedSuccess(null);
              }}
            />
          </div>
          {form.budgetsConverted > form.budgetsCreated && (
            <p className="mt-3 text-xs text-[var(--color-ink-secondary)]">
              Observação: a quantidade de convertidos é maior que os realizados hoje. Isso é permitido quando orçamentos de dias anteriores são fechados nesta data.
            </p>
          )}
        </section>

        {/* STORE+ & LOJA FÍSICA side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-[var(--color-ink)] mb-4">Store+</h2>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="store-plus-qty"
                  className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
                >
                  Quantidade de vendas Store+ <span className="text-[var(--color-negative)]">*</span>
                </label>
                <input
                  id="store-plus-qty"
                  type="text"
                  inputMode="numeric"
                  value={form.storePlusQuantity}
                  onChange={(e) => updateCount('storePlusQuantity', e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono-num text-right text-[var(--color-ink)] bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
                />
              </div>

              <CurrencyInput
                id="store-plus-amount"
                label="Valor total das vendas Store+"
                required
                value={form.storePlusAmount}
                onChange={(v) => {
                  setForm((prev) => ({ ...prev, storePlusAmount: v }));
                  setSavedSuccess(null);
                }}
              />
            </div>
          </section>

          <section className="bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-[var(--color-ink)] mb-4">Loja física</h2>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="physical-qty"
                  className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
                >
                  Quantidade de vendas físicas <span className="text-[var(--color-negative)]">*</span>
                </label>
                <input
                  id="physical-qty"
                  type="text"
                  inputMode="numeric"
                  value={form.physicalSalesQuantity}
                  onChange={(e) => updateCount('physicalSalesQuantity', e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono-num text-right text-[var(--color-ink)] bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
                />
              </div>

              <CurrencyInput
                id="physical-amount"
                label="Valor total das vendas físicas"
                required
                value={form.physicalSalesAmount}
                onChange={(v) => {
                  setForm((prev) => ({ ...prev, physicalSalesAmount: v }));
                  setSavedSuccess(null);
                }}
              />
            </div>
          </section>
        </div>

        {/* OBSERVAÇÕES */}
        <section className="bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6">
          <label
            htmlFor="observations"
            className="block text-sm font-semibold text-[var(--color-ink)] mb-1.5"
          >
            Observações (opcional)
          </label>
          <textarea
            id="observations"
            rows={3}
            maxLength={VALIDATION.MAX_OBSERVATIONS_LEN}
            placeholder="Registre promoções, feriados, campanhas ou eventos relevantes do dia..."
            value={form.observations}
            onChange={(e) => setForm((prev) => ({ ...prev, observations: e.target.value }))}
            className="w-full p-3 text-sm text-[var(--color-ink)] bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none resize-y"
          />
          <div className="mt-1 text-right text-[11px] text-[var(--color-ink-muted)] font-mono-num">
            {form.observations.length}/{VALIDATION.MAX_OBSERVATIONS_LEN}
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--color-ink-secondary)] bg-white border border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            {editingId ? 'Cancelar edição' : 'Limpar formulário'}
          </button>

          <button
            type="submit"
            disabled={saving || Boolean(duplicateEntry && !editingId)}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] disabled:opacity-50 rounded-lg transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving
              ? 'Salvando...'
              : editingId
                ? 'Salvar alterações'
                : 'Salvar lançamento'}
          </button>
        </div>
      </form>
    </div>
  );
};
