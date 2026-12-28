import React, { useEffect, useState } from 'react';
import { Building2, Download, Plus, Save, ShieldCheck } from 'lucide-react';
import { AccessManagementSection } from '../components/AccessManagementSection';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { getFriendlyFirestoreMessage } from '../services/firebase';
import { VALIDATION } from '../utils/constants';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const {
    profile,
    stores,
    allSales,
    allGoals,
    isDemoMode,
    setDemoMode,
    saveProfile,
    addStore,
    notify,
  } = useData();

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [defaultStoreId, setDefaultStoreId] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreCode, setNewStoreCode] = useState('');
  const [newStoreCity, setNewStoreCity] = useState('');
  const [addingStore, setAddingStore] = useState(false);

  useEffect(() => {
    setName(profile?.name || user?.displayName || '');
    setCompanyName(profile?.companyName || '');
    setDefaultStoreId(profile?.defaultStoreId || stores[0]?.id || '');
  }, [profile, user, stores]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notify('error', 'Campo obrigatório', 'Informe seu nome.');
      return;
    }
    setSavingProfile(true);
    try {
      await saveProfile({
        name: name.trim(),
        companyName: companyName.trim(),
        defaultStoreId: defaultStoreId || stores[0]?.id || '',
      });
      notify('success', 'Perfil atualizado', 'Suas preferências foram salvas.');
    } catch (err) {
      notify('error', 'Erro ao atualizar perfil', getFriendlyFirestoreMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStoreName.trim()) {
      notify('error', 'Campo obrigatório', 'Informe o nome da nova unidade.');
      return;
    }
    setAddingStore(true);
    try {
      await addStore({
        name: newStoreName.trim(),
        code: newStoreCode.trim(),
        city: newStoreCity.trim(),
      });
      setNewStoreName('');
      setNewStoreCode('');
      setNewStoreCity('');
      notify('success', 'Unidade cadastrada', 'Nova loja adicionada com sucesso.');
    } catch (err) {
      notify('error', 'Erro ao cadastrar loja', getFriendlyFirestoreMessage(err));
    } finally {
      setAddingStore(false);
    }
  };

  const handleJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: isDemoMode ? 'demonstracao_isolada' : 'base_oficial',
      companyName: profile?.companyName || '',
      stores,
      dailySales: allSales,
      monthlyGoals: allGoals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-bi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('success', 'Backup gerado', 'Arquivo JSON salvo no seu dispositivo.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--color-ink)] tracking-tight">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
          Gerencie acessos autorizados, perfil da empresa, unidades comerciais e backup de dados.
        </p>
      </div>

      {/* Authorized Emails & Admin/Lojista/Viewer RBAC */}
      <AccessManagementSection />

      {/* User & Company Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <h2 className="text-sm font-semibold text-[var(--color-ink)]">Perfil e empresa</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5">
              Nome do usuário
            </label>
            <input
              id="profile-name"
              type="text"
              maxLength={VALIDATION.MAX_NAME_LEN}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="profile-company" className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5">
              Nome da empresa (exibido nos relatórios)
            </label>
            <input
              id="profile-company"
              type="text"
              maxLength={VALIDATION.MAX_NAME_LEN}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5">
              E-mail autenticado
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full h-10 px-3 text-sm bg-[var(--color-surface-subtle)] text-[var(--color-ink-muted)] border border-[var(--color-border)] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="profile-store" className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5">
              Unidade padrão
            </label>
            <select
              id="profile-store"
              disabled={isDemoMode}
              value={defaultStoreId}
              onChange={(e) => setDefaultStoreId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none disabled:bg-[var(--color-surface-subtle)]"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile || isDemoMode}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] disabled:opacity-50 rounded-lg transition-colors"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Salvando...' : 'Salvar perfil'}
          </button>
        </div>
      </form>

      {/* Store Units Management */}
      <section className="bg-white border border-[var(--color-border)] rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-ink)]">Unidades / Lojas</h2>
          <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
            A operação inicia com uma única loja, mas você já pode adicionar novas unidades quando precisar.
          </p>
        </div>

        <div className="divide-y divide-[var(--color-border)] border border-[var(--color-border)] rounded-lg">
          {stores.map((s) => (
            <div key={s.id} className="p-3.5 flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <Building2 className="w-4 h-4 text-[var(--color-petrol-600)] shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-[var(--color-ink)] truncate">{s.name}</div>
                  <div className="text-xs text-[var(--color-ink-muted)]">
                    {[s.code, s.city].filter(Boolean).join(' · ') || 'Unidade cadastrada'}
                  </div>
                </div>
              </div>
              <span className="text-xs font-medium text-[var(--color-positive)] shrink-0">
                {s.isActive ? 'Ativa' : 'Inativa'}
              </span>
            </div>
          ))}
        </div>

        {!isDemoMode && (
          <form onSubmit={handleAddStore} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
            <input
              type="text"
              placeholder="Nome da nova loja"
              maxLength={VALIDATION.MAX_NAME_LEN}
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.target.value)}
              className="sm:col-span-2 h-10 px-3 text-xs bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
            />
            <input
              type="text"
              placeholder="Código (ex: LJ-02)"
              maxLength={VALIDATION.MAX_CODE_LEN}
              value={newStoreCode}
              onChange={(e) => setNewStoreCode(e.target.value)}
              className="h-10 px-3 text-xs bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={addingStore}
              className="h-10 inline-flex items-center justify-center gap-1.5 px-4 text-xs font-semibold text-white bg-[var(--color-petrol-700)] hover:bg-[var(--color-petrol-800)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {addingStore ? 'Adicionando...' : 'Adicionar loja'}
            </button>
            <input
              type="text"
              placeholder="Cidade / UF (opcional)"
              maxLength={VALIDATION.MAX_CITY_LEN}
              value={newStoreCity}
              onChange={(e) => setNewStoreCity(e.target.value)}
              className="sm:col-span-2 h-9 px-3 text-xs bg-white border border-[var(--color-border)] rounded-lg focus:border-[var(--color-petrol-500)] focus:outline-none"
            />
          </form>
        )}
      </section>

      {/* Isolated Demo Mode & Backup */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white border border-[var(--color-border)] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Dados demonstrativos isolados
            </h2>
            <p className="mt-1.5 text-xs text-[var(--color-ink-secondary)] leading-relaxed">
              Permite testar gráficos, metas e exportações com números de exemplo sem gravar nada na sua base oficial do banco de dados.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDemoMode(!isDemoMode)}
            className={`mt-4 w-full px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors ${
              isDemoMode
                ? 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning-border)]'
                : 'bg-white text-[var(--color-petrol-700)] border-[var(--color-petrol-200)] hover:bg-[var(--color-petrol-50)]'
            }`}
          >
            {isDemoMode ? 'Desativar modo demonstração' : 'Ativar modo demonstração'}
          </button>
        </section>

        <section className="bg-white border border-[var(--color-border)] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Backup de segurança (JSON)
            </h2>
            <p className="mt-1.5 text-xs text-[var(--color-ink-secondary)] leading-relaxed">
              Baixe uma cópia completa das suas lojas, lançamentos diários e metas mensais para arquivamento periódico.
            </p>
          </div>
          <button
            type="button"
            onClick={handleJsonBackup}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--color-ink)] bg-white border border-[var(--color-border-strong)] hover:bg-[var(--color-surface-subtle)] rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Baixar backup completo (.json)
          </button>
        </section>
      </div>

      {/* Security info */}
      <div className="bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-xl p-4 flex items-center gap-3 text-xs text-[var(--color-ink-secondary)]">
        <ShieldCheck className="w-5 h-5 text-[var(--color-positive)] shrink-0" />
        <span>
          Os registros oficiais são isolados por usuário autenticado e protegidos por regras de validação no banco de dados em nuvem.
        </span>
      </div>
    </div>
  );
};
