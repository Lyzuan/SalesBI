import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AccessGrant,
  AccessGrantInput,
  DailySale,
  DailySaleInput,
  DateRange,
  MonthlyGoal,
  MonthlyGoalInput,
  PeriodKpis,
  PeriodPreset,
  Profile,
  Store,
  ToastMessage,
  UserRole,
} from '../types/sales';
import { computePeriodKpis, filterSalesByRange } from '../utils/calculations';
import { DEMO_STORE_ID } from '../utils/constants';
import { getDateRangeForPreset } from '../utils/dateFilters';
import { buildDemoGoals, buildDemoSales, buildDemoStore } from '../utils/demoData';
import { getFriendlyFirestoreMessage } from '../services/firebase';
import {
  deleteAccessGrant,
  fetchAccessGrants,
  resolveCurrentUserAccess,
  upsertAccessGrant,
} from '../services/accessService';
import {
  createDailySale,
  createStore as createStoreApi,
  deleteDailySale,
  deleteMonthlyGoal,
  ensureUserWorkspace,
  fetchDailySales,
  fetchMonthlyGoals,
  updateDailySale,
  updateStore as updateStoreApi,
  updateUserProfile,
  upsertMonthlyGoal,
} from '../services/salesService';
import { useAuth } from './AuthContext';

interface DataContextValue {
  // Access Control (RBAC)
  accessChecked: boolean;
  isAuthorized: boolean;
  userRole: UserRole | null;
  accessGrant: AccessGrant | null;
  isPrimaryAdmin: boolean;
  canWriteSales: boolean;
  canDeleteSales: boolean;
  canManageGoals: boolean;
  canManageAdmin: boolean;
  accessGrants: AccessGrant[];
  saveAccessGrant: (input: AccessGrantInput) => Promise<AccessGrant>;
  removeAccessGrant: (email: string) => Promise<void>;

  // Real + active view data
  profile: Profile | null;
  stores: Store[];
  activeStoreId: string;
  activeStore: Store | null;
  allSales: DailySale[];
  storeSales: DailySale[];
  filteredSales: DailySale[];
  allGoals: MonthlyGoal[];
  storeGoals: MonthlyGoal[];
  kpis: PeriodKpis;

  // Global period filter
  dateRange: DateRange;
  setPreset: (preset: PeriodPreset) => void;
  setCustomRange: (startDate: string, endDate: string) => void;
  setActiveStoreId: (storeId: string) => void;

  // Demo mode (isolated in-memory sandbox, never persisted to Firestore)
  isDemoMode: boolean;
  setDemoMode: (enabled: boolean) => void;

  // Status
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;

  // Mutations
  saveDailySale: (input: DailySaleInput, existingId?: string) => Promise<DailySale>;
  removeDailySale: (saleId: string) => Promise<void>;
  saveMonthlyGoal: (input: MonthlyGoalInput) => Promise<MonthlyGoal>;
  removeMonthlyGoal: (goalId: string) => Promise<void>;
  addStore: (input: { name: string; code: string; city: string }) => Promise<Store>;
  editStore: (storeId: string, input: { name: string; code: string; city: string; isActive: boolean }) => Promise<void>;
  saveProfile: (input: { name: string; companyName: string; defaultStoreId: string }) => Promise<void>;

  // Toast notifications
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();

  const [accessChecked, setAccessChecked] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [accessGrant, setAccessGrant] = useState<AccessGrant | null>(null);
  const [isPrimaryAdmin, setIsPrimaryAdmin] = useState(false);
  const [accessGrants, setAccessGrants] = useState<AccessGrant[]>([]);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [realStores, setRealStores] = useState<Store[]>([]);
  const [realSales, setRealSales] = useState<DailySale[]>([]);
  const [realGoals, setRealGoals] = useState<MonthlyGoal[]>([]);
  const [activeStoreId, setActiveStoreIdState] = useState<string>('');
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [demoSales, setDemoSales] = useState<DailySale[]>(() => buildDemoSales());
  const [demoGoals, setDemoGoals] = useState<MonthlyGoal[]>(() => buildDemoGoals());
  const demoStore = useMemo(() => buildDemoStore(), []);

  const [dateRange, setDateRange] = useState<DateRange>(() =>
    getDateRangeForPreset(PeriodPreset.CURRENT_MONTH)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, message?: string) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const loadWorkspace = useCallback(async () => {
    if (!user) {
      setAccessChecked(true);
      setIsAuthorized(false);
      setUserRole(null);
      setAccessGrant(null);
      setIsPrimaryAdmin(false);
      setAccessGrants([]);
      setProfile(null);
      setRealStores([]);
      setRealSales([]);
      setRealGoals([]);
      setActiveStoreIdState('');
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const access = await resolveCurrentUserAccess(user);
      setIsAuthorized(access.isAuthorized);
      setUserRole(access.role);
      setAccessGrant(access.grant);
      setIsPrimaryAdmin(access.isPrimaryAdmin);

      if (!access.isAuthorized || !access.role) {
        setRealStores([]);
        setRealSales([]);
        setRealGoals([]);
        setAccessGrants([]);
        setAccessChecked(true);
        return;
      }

      const [workspace, sales, goals, grants] = await Promise.all([
        ensureUserWorkspace(user, access.role, access.grant),
        fetchDailySales(access.role, access.grant),
        fetchMonthlyGoals(access.role, access.grant),
        access.role === UserRole.ADMIN ? fetchAccessGrants() : Promise.resolve([]),
      ]);

      setProfile(workspace.profile);
      setRealStores(workspace.stores);
      setRealSales(sales);
      setRealGoals(goals);
      setAccessGrants(grants);
      setActiveStoreIdState((prev) => {
        if (prev && workspace.stores.some((s) => s.id === prev)) return prev;
        if (workspace.stores.some((s) => s.id === workspace.profile.defaultStoreId)) {
          return workspace.profile.defaultStoreId;
        }
        return workspace.stores[0]?.id || '';
      });
      setAccessChecked(true);
    } catch (err) {
      const friendly = getFriendlyFirestoreMessage(err);
      setError(friendly);
      setAccessChecked(true);
      notify('error', 'Erro ao carregar dados', friendly);
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    if (!authReady) return;
    setAccessChecked(false);
    void loadWorkspace();
  }, [authReady, user?.uid, loadWorkspace]);

  const canManageAdmin = userRole === UserRole.ADMIN;
  const canManageGoals = userRole === UserRole.ADMIN;
  const canDeleteSales = userRole === UserRole.ADMIN;
  const canWriteSales = userRole === UserRole.ADMIN || userRole === UserRole.LOJISTA;

  const setDemoMode = useCallback(
    (enabled: boolean) => {
      setIsDemoMode(enabled);
      if (enabled) {
        setDemoSales(buildDemoSales());
        setDemoGoals(buildDemoGoals());
        notify(
          'info',
          'Modo demonstração ativado',
          'Os dados exibidos agora são isolados e não afetam a base oficial.'
        );
      } else {
        notify('info', 'Base oficial ativa', 'Exibindo exclusivamente os registros reais do banco de dados.');
      }
    },
    [notify]
  );

  const stores = useMemo(() => (isDemoMode ? [demoStore] : realStores), [isDemoMode, demoStore, realStores]);
  const currentStoreId = isDemoMode ? DEMO_STORE_ID : activeStoreId || realStores[0]?.id || '';
  const activeStore = useMemo(
    () => stores.find((s) => s.id === currentStoreId) || stores[0] || null,
    [stores, currentStoreId]
  );

  const allSales = isDemoMode ? demoSales : realSales;
  const allGoals = isDemoMode ? demoGoals : realGoals;

  const storeSales = useMemo(
    () => (currentStoreId ? allSales.filter((s) => s.storeId === currentStoreId) : allSales),
    [allSales, currentStoreId]
  );

  const storeGoals = useMemo(
    () => (currentStoreId ? allGoals.filter((g) => g.storeId === currentStoreId) : allGoals),
    [allGoals, currentStoreId]
  );

  const filteredSales = useMemo(
    () => filterSalesByRange(storeSales, dateRange),
    [storeSales, dateRange]
  );

  const kpis = useMemo(
    () => computePeriodKpis(filteredSales, storeGoals, dateRange),
    [filteredSales, storeGoals, dateRange]
  );

  const setPreset = useCallback((preset: PeriodPreset) => {
    setDateRange((prev) => getDateRangeForPreset(preset, prev.startDate, prev.endDate));
  }, []);

  const setCustomRange = useCallback((startDate: string, endDate: string) => {
    setDateRange(getDateRangeForPreset(PeriodPreset.CUSTOM, startDate, endDate));
  }, []);

  const setActiveStoreId = useCallback((storeId: string) => {
    setActiveStoreIdState(storeId);
  }, []);

  const saveDailySale = useCallback(
    async (input: DailySaleInput, existingId?: string): Promise<DailySale> => {
      if (isDemoMode) {
        const id = existingId || `${DEMO_STORE_ID}_${input.saleDate}`;
        const saved: DailySale = {
          id,
          ownerId: 'demo',
          ...input,
          storeId: DEMO_STORE_ID,
        };
        setDemoSales((prev) => {
          const exists = prev.some((s) => s.id === id);
          if (!existingId && exists) {
            throw new Error('already-exists');
          }
          const next = exists ? prev.map((s) => (s.id === id ? saved : s)) : [...prev, saved];
          return next.sort((a, b) => a.saleDate.localeCompare(b.saleDate));
        });
        return saved;
      }

      if (!user) throw new Error('Usuário não autenticado.');
      if (!canWriteSales) throw new Error('Seu perfil possui acesso apenas de visualização.');
      const saved = existingId
        ? await updateDailySale(existingId, input)
        : await createDailySale(user.uid, input);

      setRealSales((prev) => {
        const normalized: DailySale = {
          ...saved,
          ownerId: existingId ? prev.find((s) => s.id === existingId)?.ownerId || user.uid : user.uid,
        };
        const exists = prev.some((s) => s.id === normalized.id);
        const next = exists
          ? prev.map((s) => (s.id === normalized.id ? normalized : s))
          : [...prev, normalized];
        return next.sort((a, b) => a.saleDate.localeCompare(b.saleDate));
      });
      return saved;
    },
    [isDemoMode, user, canWriteSales]
  );

  const removeDailySale = useCallback(
    async (saleId: string): Promise<void> => {
      if (isDemoMode) {
        setDemoSales((prev) => prev.filter((s) => s.id !== saleId));
        return;
      }
      if (!canDeleteSales) throw new Error('Apenas administradores podem excluir lançamentos.');
      await deleteDailySale(saleId);
      setRealSales((prev) => prev.filter((s) => s.id !== saleId));
    },
    [isDemoMode, canDeleteSales]
  );

  const saveMonthlyGoal = useCallback(
    async (input: MonthlyGoalInput): Promise<MonthlyGoal> => {
      if (isDemoMode) {
        const id = `${DEMO_STORE_ID}_${input.referenceMonth}`;
        const saved: MonthlyGoal = {
          id,
          ownerId: 'demo',
          ...input,
          storeId: DEMO_STORE_ID,
        };
        setDemoGoals((prev) => {
          const exists = prev.some((g) => g.id === id);
          const next = exists ? prev.map((g) => (g.id === id ? saved : g)) : [...prev, saved];
          return next.sort((a, b) => b.referenceMonth.localeCompare(a.referenceMonth));
        });
        return saved;
      }
      if (!user) throw new Error('Usuário não autenticado.');
      if (!canManageGoals) throw new Error('Apenas administradores podem alterar metas.');
      const saved = await upsertMonthlyGoal(user.uid, input);
      setRealGoals((prev) => {
        const exists = prev.some((g) => g.id === saved.id);
        const next = exists ? prev.map((g) => (g.id === saved.id ? saved : g)) : [...prev, saved];
        return next.sort((a, b) => b.referenceMonth.localeCompare(a.referenceMonth));
      });
      return saved;
    },
    [isDemoMode, user, canManageGoals]
  );

  const removeMonthlyGoal = useCallback(
    async (goalId: string): Promise<void> => {
      if (isDemoMode) {
        setDemoGoals((prev) => prev.filter((g) => g.id !== goalId));
        return;
      }
      if (!canManageGoals) throw new Error('Apenas administradores podem excluir metas.');
      await deleteMonthlyGoal(goalId);
      setRealGoals((prev) => prev.filter((g) => g.id !== goalId));
    },
    [isDemoMode, canManageGoals]
  );

  const addStore = useCallback(
    async (input: { name: string; code: string; city: string }): Promise<Store> => {
      if (isDemoMode) throw new Error('Desative o modo demonstração para cadastrar lojas reais.');
      if (!user) throw new Error('Usuário não autenticado.');
      if (!canManageAdmin) throw new Error('Apenas administradores podem cadastrar lojas.');
      const created = await createStoreApi(user.uid, input);
      setRealStores((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      return created;
    },
    [isDemoMode, user, canManageAdmin]
  );

  const editStore = useCallback(
    async (storeId: string, input: { name: string; code: string; city: string; isActive: boolean }) => {
      if (isDemoMode) throw new Error('Desative o modo demonstração para editar lojas reais.');
      if (!canManageAdmin) throw new Error('Apenas administradores podem editar lojas.');
      await updateStoreApi(storeId, input);
      setRealStores((prev) => prev.map((s) => (s.id === storeId ? { ...s, ...input } : s)));
    },
    [isDemoMode, canManageAdmin]
  );

  const saveProfile = useCallback(
    async (input: { name: string; companyName: string; defaultStoreId: string }) => {
      if (!user) throw new Error('Usuário não autenticado.');
      await updateUserProfile(user.uid, input);
      setProfile((prev) => (prev ? { ...prev, ...input } : null));
    },
    [user]
  );

  const saveAccessGrant = useCallback(
    async (input: AccessGrantInput): Promise<AccessGrant> => {
      if (!user?.email) throw new Error('Usuário não autenticado.');
      if (!canManageAdmin) throw new Error('Apenas administradores podem gerenciar acessos.');
      const saved = await upsertAccessGrant(user.email, input);
      setAccessGrants((prev) => {
        const exists = prev.some((g) => g.email === saved.email);
        const next = exists ? prev.map((g) => (g.email === saved.email ? saved : g)) : [...prev, saved];
        return next.sort((a, b) => a.email.localeCompare(b.email));
      });
      return saved;
    },
    [user, canManageAdmin]
  );

  const removeAccessGrant = useCallback(
    async (email: string): Promise<void> => {
      if (!canManageAdmin) throw new Error('Apenas administradores podem remover acessos.');
      await deleteAccessGrant(email);
      setAccessGrants((prev) => prev.filter((g) => g.email !== email.toLowerCase()));
    },
    [canManageAdmin]
  );

  return (
    <DataContext.Provider
      value={{
        accessChecked,
        isAuthorized,
        userRole,
        accessGrant,
        isPrimaryAdmin,
        canWriteSales,
        canDeleteSales,
        canManageGoals,
        canManageAdmin,
        accessGrants,
        saveAccessGrant,
        removeAccessGrant,
        profile,
        stores,
        activeStoreId: currentStoreId,
        activeStore,
        allSales,
        storeSales,
        filteredSales,
        allGoals,
        storeGoals,
        kpis,
        dateRange,
        setPreset,
        setCustomRange,
        setActiveStoreId,
        isDemoMode,
        setDemoMode,
        loading,
        error,
        refreshData: loadWorkspace,
        saveDailySale,
        removeDailySale,
        saveMonthlyGoal,
        removeMonthlyGoal,
        addStore,
        editStore,
        saveProfile,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
