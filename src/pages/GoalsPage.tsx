import React, { useEffect, useMemo, useState } from 'react';
import { Save, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { CurrencyInput } from '../components/CurrencyInput';
import { useData } from '../contexts/DataContext';
import { getFriendlyFirestoreMessage } from '../services/firebase';
import { computeGoalProgress } from '../utils/calculations';
import { VALIDATION } from '../utils/constants';
import { getCurrentMonthIso, getDaysInMonth, getElapsedDaysInMonth } from '../utils/dateFilters';
import { formatCurrency, formatInteger, formatMonthFull, formatPercent } from '../utils/formatters';

export const GoalsPage: React.FC = () => {
  const {
    activeStoreId,
    activeStore,
    storeSales,
    storeGoals,
    canManageGoals,
    saveMonthlyGoal,
    removeMonthlyGoal,
    notify,
  } = useData();

  const [referenceMonth, setReferenceMonth] = useState(getCurrentMonthIso());
  const [revenueGoal, setRevenueGoal] = useState(0);
  const [budgetSalesGoal, setBudgetSalesGoal] = useState(0);
  const [storePlusGoal, setStorePlusGoal] = useState(0);
  const [physicalSalesGoal, setPhysicalSalesGoal] = useState(0);
  const [budgetsGoal, setBudgetsGoal] = useState(0);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const currentGoal = useMemo(
    () => storeGoals.find((g) => g.referenceMonth === referenceMonth) || null,
    [storeGoals, referenceMonth]
  );

  useEffect(() => {
    setRevenueGoal(currentGoal?.revenueGoal || 0);
    setBudgetSalesGoal(currentGoal?.budgetSalesGoal || 0);
    setStorePlusGoal(currentGoal?.storePlusGoal || 0);
    setPhysicalSalesGoal(currentGoal?.physicalSalesGoal || 0);
    setBudgetsGoal(currentGoal?.budgetsGoal || 0);
  }, [currentGoal, referenceMonth]);

  const monthSales = useMemo(
    () => storeSales.filter((s) => s.saleDate.startsWith(referenceMonth)),
    [storeSales, referenceMonth]
  );

  const progressItems = useMemo(
    () => computeGoalProgress(referenceMonth, monthSales, currentGoal),
    [referenceMonth, monthSales, currentGoal]
  );

  const daysInMonth = getDaysInMonth(referenceMonth);
  const elapsedDays = getElapsedDaysInMonth(referenceMonth);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageGoals) return;
    if (!activeStoreId) {
      notify('error', 'Unidade inválida', 'Selecione uma unidade antes de salvar a meta.');
      return;
    }
    setSaving(true);
    try {
      await saveMonthlyGoal({
        storeId: activeStoreId,
        referenceMonth,
        revenueGoal,
        budgetSalesGoal,
        storePlusGoal,
        physicalSalesGoal,
        budgetsGoal,
      });
      notify(
        'success',
        'Meta salva com sucesso',
        `Metas de ${formatMonthFull(referenceMonth)} atualizadas.`
      );
    } catch (err) {
      notify('error', 'Erro ao salvar meta', getFriendlyFirestoreMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!currentGoal || !canManageGoals) return;
    setDeleting(true);
    try {
      await removeMonthlyGoal(currentGoal.id);
      setConfirmDelete(false);
      notify('success', 'Meta removida', `As metas de ${formatMonthFull(referenceMonth)} foram excluídas.`);
    } catch (err) {
      notify('error', 'Erro ao excluir', getFriendlyFirestoreMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--color-ink)] tracking-tight">
            Metas comerciais
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
            {canManageGoals
              ? `Defina objetivos mensais para ${activeStore?.name || 'sua unidade'} e acompanhe o ritmo de atingimento.`
              : `Acompanhamento mensal de metas e ritmo de atingimento de ${activeStore?.name || 'sua unidade'}.`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="goal-month" className="text-xs font-medium text-[var(--color-ink-secondary)] whitespace-nowrap">
            Mês de referência:
          </label>
          <input
            id="goal-month"
            type="month"
            value={referenceMonth}
            onChange={(e) => setReferenceMonth(e.target.value)}
            className="h-9 px-3 text-xs font-mono-num bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form (Admins only) */}
        {canManageGoals && (
        <form
          onSubmit={handleSave}
          className="xl:col-span-5 bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="border-b border-[var(--color-border)] pb-3">
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Configurar metas — {formatMonthFull(referenceMonth)}
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
              Os valores salvos atualizam automaticamente o dashboard e os relatórios.
            </p>
          </div>

          <CurrencyInput
            id="goal-revenue"
            label="Meta mensal de faturamento total"
            value={revenueGoal}
            onChange={setRevenueGoal}
          />
          <CurrencyInput
            id="goal-budget-sales"
            label="Meta de vendas de orçamentos"
            value={budgetSalesGoal}
            onChange={setBudgetSalesGoal}
          />
          <CurrencyInput
            id="goal-store-plus"
            label="Meta de vendas Store+"
            value={storePlusGoal}
            onChange={setStorePlusGoal}
          />
          <CurrencyInput
            id="goal-physical"
            label="Meta de vendas físicas"
            value={physicalSalesGoal}
            onChange={setPhysicalSalesGoal}
          />

          <div>
            <label
              htmlFor="goal-budgets-count"
              className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
            >
              Meta de quantidade de orçamentos realizados
            </label>
            <input
              id="goal-budgets-count"
              type="text"
              inputMode="numeric"
              value={budgetsGoal}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                const num = digits ? Math.min(VALIDATION.MAX_COUNT, parseInt(digits, 10)) : 0;
                setBudgetsGoal(Number.isFinite(num) ? num : 0);
              }}
              className="w-full h-10 px-3 text-sm font-mono-num text-right text-[var(--color-ink)] bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
            {currentGoal ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--color-negative)] hover:bg-[var(--color-negative-bg)] rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir meta
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] disabled:opacity-50 rounded-lg transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando...' : 'Salvar metas'}
            </button>
          </div>
        </form>
        )}

        {/* Progress Panel */}
        <div className={`${canManageGoals ? 'xl:col-span-7' : 'xl:col-span-12'} space-y-4`}>
          <div className="bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                  Acompanhamento de {formatMonthFull(referenceMonth)}
                </h2>
                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5 font-mono-num">
                  Dia {elapsedDays} de {daysInMonth} do mês · {monthSales.length} lançamentos
                </p>
              </div>
            </div>

            <div className="space-y-5">
              {progressItems.map((item) => {
                const pctBar = Math.min(100, Math.max(0, item.attainmentPct));
                const fmt = (v: number) => (item.isCurrency ? formatCurrency(v) : formatInteger(v));
                const achieved = item.goal > 0 && item.attainmentPct >= 100;

                return (
                  <div key={item.key} className="space-y-2 pb-4 border-b border-[var(--color-border)] last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[var(--color-ink)]">{item.label}</span>
                      <span
                        className={`text-xs font-mono-num font-semibold ${
                          item.goal <= 0
                            ? 'text-[var(--color-ink-muted)]'
                            : achieved
                              ? 'text-[var(--color-positive)]'
                              : 'text-[var(--color-petrol-700)]'
                        }`}
                      >
                        {item.goal > 0 ? formatPercent(item.attainmentPct) : 'Sem meta'}
                      </span>
                    </div>

                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          achieved ? 'bg-[var(--color-positive)]' : 'bg-[var(--color-petrol-600)]'
                        }`}
                        style={{ width: `${item.goal > 0 ? pctBar : 0}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-num">
                      <div>
                        <span className="text-[var(--color-ink-muted)] block font-sans">Meta</span>
                        <span className="text-[var(--color-ink)] font-medium">
                          {item.goal > 0 ? fmt(item.goal) : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--color-ink-muted)] block font-sans">Realizado</span>
                        <span className="text-[var(--color-ink)] font-medium">{fmt(item.actual)}</span>
                      </div>
                      <div>
                        <span className="text-[var(--color-ink-muted)] block font-sans">Faltante</span>
                        <span className="text-[var(--color-ink-secondary)]">
                          {item.goal > 0 ? fmt(item.remaining) : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--color-ink-muted)] block font-sans">Projeção*</span>
                        <span className="text-[var(--color-petrol-800)] font-medium">
                          {fmt(item.projectedClosing)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-5 text-[11px] text-[var(--color-ink-muted)] leading-relaxed bg-[var(--color-surface-subtle)] p-3 rounded-lg">
              <strong>* Estimativa de fechamento:</strong> a projeção é calculada de forma linear com base no ritmo médio diário do mês atual (realizado ÷ dias corridos × dias do mês). Trata-se apenas de uma estimativa gerencial e não garante o resultado final.
            </p>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmDelete}
        title="Excluir meta mensal"
        description={`Deseja remover as metas cadastradas para ${formatMonthFull(referenceMonth)}?`}
        confirmLabel="Excluir"
        destructive
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
};
