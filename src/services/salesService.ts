import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  AccessGrant,
  DailySale,
  DailySaleInput,
  MonthlyGoal,
  MonthlyGoalInput,
  Profile,
  Store,
  UserRole,
} from '../types/sales';
import { VALIDATION } from '../utils/constants';
import { db, handleFirestoreError, OperationType } from './firebase';

function clampNumber(val: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error('Os valores numéricos não podem ser negativos ou inválidos.');
  }
  return Math.min(num, max);
}

function validateId(id: string, label: string): string {
  const trimmed = id.trim();
  if (!trimmed || trimmed.length > VALIDATION.MAX_ID_LEN || !VALIDATION.ID_PATTERN.test(trimmed)) {
    throw new Error(`${label} inválido.`);
  }
  return trimmed;
}

export function buildDailySaleId(storeId: string, saleDate: string): string {
  return `${storeId}_${saleDate}`;
}

export function buildMonthlyGoalId(storeId: string, referenceMonth: string): string {
  return `${storeId}_${referenceMonth}`;
}

/** Ensures profile exists and loads stores accessible to the user's role/grant. */
export async function ensureUserWorkspace(
  user: User,
  role: UserRole,
  grant: AccessGrant | null
): Promise<{
  profile: Profile;
  stores: Store[];
}> {
  const uid = validateId(user.uid, 'Identificador de usuário');
  const defaultStoreId = `store_${uid.slice(0, 20)}_matriz`;
  const isAdmin = role === UserRole.ADMIN;
  const canListAllStores = isAdmin || Boolean(grant?.allStores);

  // 1. Load accessible stores
  const storesPath = 'stores';
  let stores: Store[] = [];
  if (canListAllStores) {
    try {
      const q = query(collection(db, storesPath), limit(50));
      const snap = await getDocs(q);
      stores = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Store, 'id'>),
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, storesPath);
    }
  } else {
    const allowedIds = (grant?.storeIds || []).slice(0, VALIDATION.MAX_STORE_IDS);
    for (const sid of allowedIds) {
      try {
        const snap = await getDoc(doc(db, storesPath, sid));
        if (snap.exists()) {
          stores.push({ id: snap.id, ...(snap.data() as Omit<Store, 'id'>) });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `${storesPath}/${sid}`);
      }
    }
  }

  // Only Admins automatically bootstrap the default primary store when none exists
  if (stores.length === 0 && isAdmin) {
    const newStorePayload = {
      ownerId: uid,
      name: 'Loja Matriz',
      code: 'LJ-01',
      city: '',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, storesPath, defaultStoreId), newStorePayload);
      stores = [
        {
          id: defaultStoreId,
          ownerId: uid,
          name: 'Loja Matriz',
          code: 'LJ-01',
          city: '',
          isActive: true,
        },
      ];
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${storesPath}/${defaultStoreId}`);
    }
  }

  stores.sort((a, b) => a.name.localeCompare(b.name));

  // 2. Load or create private user profile
  const profilePath = `profiles/${uid}`;
  let profile: Profile | null = null;
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    if (snap.exists()) {
      profile = snap.data() as Profile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!profile) {
    const safeName = (grant?.name || user.displayName || user.email?.split('@')[0] || 'Usuário')
      .trim()
      .slice(0, VALIDATION.MAX_NAME_LEN);
    const safeEmail = (user.email || '').trim().slice(0, VALIDATION.MAX_EMAIL_LEN);
    const primaryStoreId = stores[0]?.id || defaultStoreId;
    const payload = {
      userId: uid,
      name: safeName,
      email: safeEmail,
      companyName: 'Minha Empresa',
      defaultStoreId: primaryStoreId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'profiles', uid), payload);
      profile = {
        userId: uid,
        name: safeName,
        email: safeEmail,
        companyName: 'Minha Empresa',
        defaultStoreId: primaryStoreId,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
  }

  return { profile, stores };
}

export async function updateUserProfile(
  uid: string,
  updates: { name: string; companyName: string; defaultStoreId: string }
): Promise<void> {
  const safeUid = validateId(uid, 'Usuário');
  const safeName = updates.name.trim().slice(0, VALIDATION.MAX_NAME_LEN);
  if (!safeName) throw new Error('O nome do usuário é obrigatório.');
  const safeCompany = updates.companyName.trim().slice(0, VALIDATION.MAX_NAME_LEN);
  const safeStoreId = validateId(updates.defaultStoreId, 'Loja padrão');
  const path = `profiles/${safeUid}`;
  try {
    await updateDoc(doc(db, 'profiles', safeUid), {
      name: safeName,
      companyName: safeCompany,
      defaultStoreId: safeStoreId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createStore(
  uid: string,
  input: { name: string; code: string; city: string }
): Promise<Store> {
  const safeUid = validateId(uid, 'Usuário');
  const name = input.name.trim().slice(0, VALIDATION.MAX_NAME_LEN);
  if (!name) throw new Error('Informe o nome da loja.');
  const code = input.code.trim().slice(0, VALIDATION.MAX_CODE_LEN);
  const city = input.city.trim().slice(0, VALIDATION.MAX_CITY_LEN);
  const storeId = `store_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `stores/${storeId}`;
  try {
    await setDoc(doc(db, 'stores', storeId), {
      ownerId: safeUid,
      name,
      code,
      city,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: storeId, ownerId: safeUid, name, code, city, isActive: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStore(
  storeId: string,
  input: { name: string; code: string; city: string; isActive: boolean }
): Promise<void> {
  const safeStoreId = validateId(storeId, 'Loja');
  const name = input.name.trim().slice(0, VALIDATION.MAX_NAME_LEN);
  if (!name) throw new Error('Informe o nome da loja.');
  const path = `stores/${safeStoreId}`;
  try {
    await updateDoc(doc(db, 'stores', safeStoreId), {
      name,
      code: input.code.trim().slice(0, VALIDATION.MAX_CODE_LEN),
      city: input.city.trim().slice(0, VALIDATION.MAX_CITY_LEN),
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchDailySales(
  role: UserRole,
  grant: AccessGrant | null
): Promise<DailySale[]> {
  const path = 'daily_sales';
  const canReadAll = role === UserRole.ADMIN || Boolean(grant?.allStores);
  const allowedIds = (grant?.storeIds || []).slice(0, VALIDATION.MAX_STORE_IDS);

  if (!canReadAll && allowedIds.length === 0) return [];

  try {
    const q = canReadAll
      ? query(collection(db, path), limit(1500))
      : query(collection(db, path), where('storeId', 'in', allowedIds), limit(1500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<DailySale, 'id'>) }))
      .sort((a, b) => a.saleDate.localeCompare(b.saleDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMonthlyGoals(
  role: UserRole,
  grant: AccessGrant | null
): Promise<MonthlyGoal[]> {
  const path = 'monthly_goals';
  const canReadAll = role === UserRole.ADMIN || Boolean(grant?.allStores);
  const allowedIds = (grant?.storeIds || []).slice(0, VALIDATION.MAX_STORE_IDS);

  if (!canReadAll && allowedIds.length === 0) return [];

  try {
    const q = canReadAll
      ? query(collection(db, path), limit(200))
      : query(collection(db, path), where('storeId', 'in', allowedIds), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<MonthlyGoal, 'id'>) }))
      .sort((a, b) => b.referenceMonth.localeCompare(a.referenceMonth));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function sanitizeDailySaleInput(input: DailySaleInput) {
  const storeId = validateId(input.storeId, 'Loja');
  const saleDate = input.saleDate.trim();
  if (!VALIDATION.DATE_PATTERN.test(saleDate)) {
    throw new Error('Data do lançamento inválida. Use o formato AAAA-MM-DD.');
  }
  return {
    storeId,
    saleDate,
    budgetsCreated: Math.round(clampNumber(input.budgetsCreated, VALIDATION.MAX_COUNT)),
    budgetsConverted: Math.round(clampNumber(input.budgetsConverted, VALIDATION.MAX_COUNT)),
    budgetSalesAmount: Number(clampNumber(input.budgetSalesAmount, VALIDATION.MAX_AMOUNT).toFixed(2)),
    storePlusQuantity: Math.round(clampNumber(input.storePlusQuantity, VALIDATION.MAX_COUNT)),
    storePlusAmount: Number(clampNumber(input.storePlusAmount, VALIDATION.MAX_AMOUNT).toFixed(2)),
    physicalSalesQuantity: Math.round(clampNumber(input.physicalSalesQuantity, VALIDATION.MAX_COUNT)),
    physicalSalesAmount: Number(clampNumber(input.physicalSalesAmount, VALIDATION.MAX_AMOUNT).toFixed(2)),
    observations: input.observations.trim().slice(0, VALIDATION.MAX_OBSERVATIONS_LEN),
  };
}

export async function createDailySale(uid: string, input: DailySaleInput): Promise<DailySale> {
  const safeUid = validateId(uid, 'Usuário');
  const data = sanitizeDailySaleInput(input);
  const saleId = buildDailySaleId(data.storeId, data.saleDate);
  const path = `daily_sales/${saleId}`;

  try {
    // Check uniqueness explicitly so UI gets a clear duplicate message before write
    const existingSnap = await getDoc(doc(db, 'daily_sales', saleId));
    if (existingSnap.exists()) {
      throw new Error('already-exists');
    }
    await setDoc(doc(db, 'daily_sales', saleId), {
      ownerId: safeUid,
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: saleId, ownerId: safeUid, ...data };
  } catch (error) {
    if (error instanceof Error && error.message === 'already-exists') {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDailySale(saleId: string, input: DailySaleInput): Promise<DailySale> {
  const safeSaleId = validateId(saleId, 'Lançamento');
  const data = sanitizeDailySaleInput(input);
  const path = `daily_sales/${safeSaleId}`;
  try {
    await updateDoc(doc(db, 'daily_sales', safeSaleId), {
      budgetsCreated: data.budgetsCreated,
      budgetsConverted: data.budgetsConverted,
      budgetSalesAmount: data.budgetSalesAmount,
      storePlusQuantity: data.storePlusQuantity,
      storePlusAmount: data.storePlusAmount,
      physicalSalesQuantity: data.physicalSalesQuantity,
      physicalSalesAmount: data.physicalSalesAmount,
      observations: data.observations,
      updatedAt: serverTimestamp(),
    });
    return { id: safeSaleId, ownerId: '', ...data };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDailySale(saleId: string): Promise<void> {
  const safeSaleId = validateId(saleId, 'Lançamento');
  const path = `daily_sales/${safeSaleId}`;
  try {
    await deleteDoc(doc(db, 'daily_sales', safeSaleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function sanitizeGoalInput(input: MonthlyGoalInput) {
  const storeId = validateId(input.storeId, 'Loja');
  const referenceMonth = input.referenceMonth.trim();
  if (!VALIDATION.MONTH_PATTERN.test(referenceMonth)) {
    throw new Error('Mês de referência inválido.');
  }
  return {
    storeId,
    referenceMonth,
    revenueGoal: Number(clampNumber(input.revenueGoal, VALIDATION.MAX_AMOUNT).toFixed(2)),
    budgetSalesGoal: Number(clampNumber(input.budgetSalesGoal, VALIDATION.MAX_AMOUNT).toFixed(2)),
    storePlusGoal: Number(clampNumber(input.storePlusGoal, VALIDATION.MAX_AMOUNT).toFixed(2)),
    physicalSalesGoal: Number(clampNumber(input.physicalSalesGoal, VALIDATION.MAX_AMOUNT).toFixed(2)),
    budgetsGoal: Math.round(clampNumber(input.budgetsGoal, VALIDATION.MAX_COUNT)),
  };
}

export async function upsertMonthlyGoal(uid: string, input: MonthlyGoalInput): Promise<MonthlyGoal> {
  const safeUid = validateId(uid, 'Usuário');
  const data = sanitizeGoalInput(input);
  const goalId = buildMonthlyGoalId(data.storeId, data.referenceMonth);
  const path = `monthly_goals/${goalId}`;
  try {
    const existingSnap = await getDoc(doc(db, 'monthly_goals', goalId));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'monthly_goals', goalId), {
        revenueGoal: data.revenueGoal,
        budgetSalesGoal: data.budgetSalesGoal,
        storePlusGoal: data.storePlusGoal,
        physicalSalesGoal: data.physicalSalesGoal,
        budgetsGoal: data.budgetsGoal,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'monthly_goals', goalId), {
        ownerId: safeUid,
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id: goalId, ownerId: safeUid, ...data };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMonthlyGoal(goalId: string): Promise<void> {
  const safeId = validateId(goalId, 'Meta');
  const path = `monthly_goals/${safeId}`;
  try {
    await deleteDoc(doc(db, 'monthly_goals', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
