import React, { useState } from 'react';
import { Edit3, Shield, Trash2, UserPlus, X } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { getFriendlyFirestoreMessage } from '../services/firebase';
import { AccessGrant, UserRole } from '../types/sales';
import {
  PRIMARY_ADMIN_EMAIL,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  VALIDATION,
} from '../utils/constants';

export const AccessManagementSection: React.FC = () => {
  const { user } = useAuth();
  const {
    stores,
    isPrimaryAdmin,
    accessGrants,
    saveAccessGrant,
    removeAccessGrant,
    isDemoMode,
    notify,
  } = useData();

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.VIEWER);
  const [allStores, setAllStores] = useState(true);
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [editingEmail, setEditingEmail] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AccessGrant | null>(null);
  const [deleting, setDeleting] = useState(false);

  const currentUserEmail = (user?.email || '').trim().toLowerCase();

  const resetForm = () => {
    setEmail('');
    setName('');
    setRole(UserRole.VIEWER);
    setAllStores(true);
    setSelectedStoreIds([]);
    setIsActive(true);
    setEditingEmail(null);
  };

  const handleEdit = (grant: AccessGrant) => {
    setEditingEmail(grant.email);
    setEmail(grant.email);
    setName(grant.name);
    setRole(grant.role);
    setAllStores(grant.role === UserRole.ADMIN ? true : grant.allStores);
    setSelectedStoreIds(grant.storeIds || []);
    setIsActive(grant.isActive);
  };

  const toggleStore = (storeId: string) => {
    setSelectedStoreIds((prev) =>
      prev.includes(storeId) ? prev.filter((id) => id !== storeId) : [...prev, storeId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!VALIDATION.EMAIL_PATTERN.test(cleanEmail)) {
      notify('error', 'E-mail inválido', 'Informe um endereço de e-mail Google válido.');
      return;
    }
    if (!name.trim()) {
      notify('error', 'Nome obrigatório', 'Informe o nome do colaborador.');
      return;
    }
    if (role !== UserRole.ADMIN && !allStores && selectedStoreIds.length === 0) {
      notify('error', 'Selecione uma loja', 'Escolha ao menos uma loja ou libere todas as lojas.');
      return;
    }

    setSaving(true);
    try {
      await saveAccessGrant({
        email: cleanEmail,
        name: name.trim(),
        role,
        allStores: role === UserRole.ADMIN ? true : allStores,
        storeIds: role === UserRole.ADMIN || allStores ? [] : selectedStoreIds,
        isActive,
      });
      notify(
        'success',
        editingEmail ? 'Acesso atualizado' : 'Acesso autorizado',
        `${cleanEmail} configurado como ${ROLE_LABELS[role]}.`
      );
      resetForm();
    } catch (err) {
      notify('error', 'Erro ao salvar acesso', getFriendlyFirestoreMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (grant: AccessGrant) => {
    if (grant.email === currentUserEmail && grant.isActive) {
      notify('error', 'Ação bloqueada', 'Você não pode desativar seu próprio acesso atual.');
      return;
    }
    try {
      await saveAccessGrant({
        email: grant.email,
        name: grant.name,
        role: grant.role,
        allStores: grant.allStores,
        storeIds: grant.storeIds,
        isActive: !grant.isActive,
      });
      notify(
        'success',
        !grant.isActive ? 'Acesso reativado' : 'Acesso suspenso',
        `${grant.email} ${!grant.isActive ? 'voltou a ter acesso.' : 'teve o acesso bloqueado imediatamente.'}`
      );
    } catch (err) {
      notify('error', 'Erro ao atualizar status', getFriendlyFirestoreMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeAccessGrant(deleteTarget.email);
      notify('success', 'Acesso removido', `${deleteTarget.email} foi removido da lista autorizada.`);
      if (editingEmail === deleteTarget.email) resetForm();
      setDeleteTarget(null);
    } catch (err) {
      notify('error', 'Erro ao remover acesso', getFriendlyFirestoreMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const formatStoreScope = (grant: AccessGrant) => {
    if (grant.role === UserRole.ADMIN || grant.allStores) return 'Todas as lojas';
    const names = grant.storeIds
      .map((id) => stores.find((s) => s.id === id)?.name || id)
      .join(', ');
    return names || 'Nenhuma loja';
  };

  return (
    <section className="bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6 space-y-5">
      <div>
        <h2 className="text-sm font-semibold text-[var(--color-ink)]">
          Acessos e permissões (e-mails autorizados)
        </h2>
        <p className="text-xs text-[var(--color-ink-muted)] mt-0.5 leading-relaxed">
          Autorize contas Google de outros administradores, lojistas ou colaboradores para acompanhar vendas e metas com segurança. A validação acontece diretamente no banco de dados.
        </p>
      </div>

      {/* Primary Admin info row */}
      <div className="bg-[var(--color-petrol-50)] border border-[var(--color-petrol-100)] rounded-lg p-3.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <Shield className="w-4 h-4 text-[var(--color-petrol-700)] shrink-0" />
          <div className="min-w-0">
            <span className="font-semibold text-[var(--color-ink)] block truncate">
              {PRIMARY_ADMIN_EMAIL || (isPrimaryAdmin && currentUserEmail ? currentUserEmail : 'Administrador principal')}
            </span>
            <span className="text-[var(--color-ink-secondary)]">
              Administrador principal · Todas as lojas · Permanente
            </span>
          </div>
        </div>
        <span className="font-medium text-[var(--color-positive)] shrink-0">Ativo</span>
      </div>

      {/* Authorize / Edit Form */}
      {!isDemoMode && (
        <form onSubmit={handleSubmit} className="bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[var(--color-ink)]">
              {editingEmail ? `Editar acesso: ${editingEmail}` : 'Autorizar novo e-mail Google'}
            </h3>
            {editingEmail && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              >
                <X className="w-3.5 h-3.5" />
                Cancelar edição
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="grant-email" className="block text-[11px] font-medium text-[var(--color-ink-secondary)] mb-1">
                E-mail Google <span className="text-[var(--color-negative)]">*</span>
              </label>
              <input
                id="grant-email"
                type="email"
                required
                disabled={Boolean(editingEmail)}
                placeholder="colaborador@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none disabled:bg-slate-100 disabled:text-[var(--color-ink-muted)]"
              />
            </div>

            <div>
              <label htmlFor="grant-name" className="block text-[11px] font-medium text-[var(--color-ink-secondary)] mb-1">
                Nome <span className="text-[var(--color-negative)]">*</span>
              </label>
              <input
                id="grant-name"
                type="text"
                required
                maxLength={VALIDATION.MAX_NAME_LEN}
                placeholder="Ex: Maria Souza"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="grant-role" className="block text-[11px] font-medium text-[var(--color-ink-secondary)] mb-1">
                Papel / Permissão
              </label>
              <select
                id="grant-role"
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value as UserRole;
                  setRole(nextRole);
                  if (nextRole === UserRole.ADMIN) setAllStores(true);
                }}
                className="w-full h-9 px-2.5 text-xs bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
              >
                <option value={UserRole.ADMIN}>{ROLE_LABELS[UserRole.ADMIN]}</option>
                <option value={UserRole.LOJISTA}>{ROLE_LABELS[UserRole.LOJISTA]}</option>
                <option value={UserRole.VIEWER}>{ROLE_LABELS[UserRole.VIEWER]}</option>
              </select>
            </div>
          </div>

          <p className="text-[11px] text-[var(--color-ink-muted)]">
            {ROLE_DESCRIPTIONS[role]}
          </p>

          {/* Store scope selector (for Lojista & Viewer) */}
          {role !== UserRole.ADMIN && (
            <div className="space-y-2 pt-1 border-t border-[var(--color-border)]">
              <label className="inline-flex items-center gap-2 text-xs text-[var(--color-ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allStores}
                  onChange={(e) => setAllStores(e.target.checked)}
                  className="rounded border-slate-300 accent-[var(--color-petrol-700)]"
                />
                Liberar acesso a todas as lojas
              </label>

              {!allStores && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {stores.map((s) => {
                    const checked = selectedStoreIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[var(--color-petrol-50)] border-[var(--color-petrol-200)] text-[var(--color-petrol-900)] font-medium'
                            : 'bg-white border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStore(s.id)}
                          className="accent-[var(--color-petrol-700)]"
                        />
                        {s.name}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--color-ink-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[var(--color-petrol-700)]"
              />
              Acesso ativo
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {saving ? 'Salvando...' : editingEmail ? 'Atualizar acesso' : 'Autorizar e-mail'}
            </button>
          </div>
        </form>
      )}

      {/* List of Authorized Emails */}
      <div className="border border-[var(--color-border)] rounded-lg overflow-x-auto">
        {accessGrants.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--color-ink-muted)]">
            Nenhum colaborador adicional autorizado ainda. Use o formulário acima para liberar outros administradores, lojistas ou visualizadores.
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[var(--color-surface-subtle)] border-b border-[var(--color-border)] text-[var(--color-ink-secondary)]">
                <th className="py-2.5 px-4 text-left font-semibold">Usuário</th>
                <th className="py-2.5 px-3 text-left font-semibold">Papel</th>
                <th className="py-2.5 px-3 text-left font-semibold">Escopo</th>
                <th className="py-2.5 px-3 text-center font-semibold">Status</th>
                {!isDemoMode && <th className="py-2.5 px-4 text-right font-semibold">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {accessGrants.map((g) => (
                <tr key={g.email} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-[var(--color-ink)]">{g.name}</div>
                    <div className="text-[11px] text-[var(--color-ink-muted)]">{g.email}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[var(--color-ink-secondary)] whitespace-nowrap">
                    {ROLE_LABELS[g.role]}
                  </td>
                  <td className="py-2.5 px-3 text-[var(--color-ink-secondary)]">
                    {formatStoreScope(g)}
                  </td>
                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
                    {isDemoMode ? (
                      <span className={g.isActive ? 'text-[var(--color-positive)] font-medium' : 'text-[var(--color-negative)] font-medium'}>
                        {g.isActive ? 'Ativo' : 'Bloqueado'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(g)}
                        className={`text-xs font-medium underline ${
                          g.isActive ? 'text-[var(--color-positive)]' : 'text-[var(--color-negative)]'
                        }`}
                      >
                        {g.isActive ? 'Ativo' : 'Bloqueado'}
                      </button>
                    )}
                  </td>
                  {!isDemoMode && (
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEdit(g)}
                          className="p-1.5 text-[var(--color-ink-secondary)] hover:text-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-50)] rounded-md transition-colors"
                          aria-label={`Editar acesso de ${g.email}`}
                          title="Editar"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {g.email !== currentUserEmail && (!PRIMARY_ADMIN_EMAIL || g.email !== PRIMARY_ADMIN_EMAIL) && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(g)}
                            className="p-1.5 text-[var(--color-ink-secondary)] hover:text-[var(--color-negative)] hover:bg-[var(--color-negative-bg)] rounded-md transition-colors"
                            aria-label={`Remover acesso de ${g.email}`}
                            title="Remover"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remover acesso autorizado"
        description={
          deleteTarget
            ? `Deseja revogar permanentemente o acesso de ${deleteTarget.email}? Essa conta não conseguirá mais visualizar ou editar dados no Sales BI.`
            : ''
        }
        confirmLabel="Revogar acesso"
        destructive
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
};
