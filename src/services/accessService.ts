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
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { AccessGrant, AccessGrantInput, UserRole } from '../types/sales';
import {
  PRIMARY_ADMIN_EMAIL,
  PRIMARY_ADMIN_EMAIL_SHA256,
  VALIDATION,
} from '../utils/constants';
import { db, handleFirestoreError, OperationType } from './firebase';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmailKey(email: string): boolean {
  return (
    email.length >= 5 &&
    email.length <= VALIDATION.MAX_EMAIL_LEN &&
    VALIDATION.EMAIL_PATTERN.test(email)
  );
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Checks whether an email matches the bootstrapped primary administrator
 * without embedding the plaintext email address in public source code.
 * Server-side authorization is always enforced by Firestore Security Rules.
 */
export async function isPrimaryAdminEmail(email: string | null | undefined): Promise<boolean> {
  const normalized = normalizeEmail(email || '');
  if (!normalized) return false;
  if (PRIMARY_ADMIN_EMAIL && normalized === PRIMARY_ADMIN_EMAIL) return true;
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const hash = await sha256Hex(normalized);
    return hash === PRIMARY_ADMIN_EMAIL_SHA256;
  }
  return false;
}

/**
 * Resolves the signed-in user's effective access grant from Firestore.
 */
export async function resolveCurrentUserAccess(user: User): Promise<{
  isAuthorized: boolean;
  role: UserRole | null;
  grant: AccessGrant | null;
  isPrimaryAdmin: boolean;
}> {
  const email = normalizeEmail(user.email || '');
  const primary = user.emailVerified && (await isPrimaryAdminEmail(email));

  if (primary) {
    return {
      isAuthorized: true,
      role: UserRole.ADMIN,
      grant: {
        email,
        name: user.displayName || 'Administrador Principal',
        role: UserRole.ADMIN,
        allStores: true,
        storeIds: [],
        isActive: true,
        invitedBy: email,
      },
      isPrimaryAdmin: true,
    };
  }

  if (!user.emailVerified || !isValidEmailKey(email)) {
    return { isAuthorized: false, role: null, grant: null, isPrimaryAdmin: false };
  }

  const path = `access_grants/${email}`;
  try {
    const snap = await getDoc(doc(db, 'access_grants', email));
    if (!snap.exists()) {
      return { isAuthorized: false, role: null, grant: null, isPrimaryAdmin: false };
    }
    const data = snap.data() as AccessGrant;
    if (!data.isActive) {
      return { isAuthorized: false, role: null, grant: data, isPrimaryAdmin: false };
    }
    return {
      isAuthorized: true,
      role: data.role,
      grant: data,
      isPrimaryAdmin: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAccessGrants(): Promise<AccessGrant[]> {
  const path = 'access_grants';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as AccessGrant)
      .sort((a, b) => a.email.localeCompare(b.email));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function sanitizeGrantInput(input: AccessGrantInput) {
  const email = normalizeEmail(input.email);
  if (!isValidEmailKey(email)) {
    throw new Error('Informe um endereço de e-mail Google válido.');
  }
  const name = input.name.trim().slice(0, VALIDATION.MAX_NAME_LEN);
  if (!name) {
    throw new Error('Informe o nome do colaborador ou administrador.');
  }
  if (!Object.values(UserRole).includes(input.role)) {
    throw new Error('Papel de acesso inválido.');
  }
  const uniqueStoreIds = Array.from(
    new Set(
      input.storeIds
        .map((id) => id.trim())
        .filter((id) => id.length > 0 && id.length <= VALIDATION.MAX_ID_LEN && VALIDATION.ID_PATTERN.test(id))
    )
  ).slice(0, VALIDATION.MAX_STORE_IDS);

  const allStores = input.role === UserRole.ADMIN ? true : Boolean(input.allStores);
  if (!allStores && uniqueStoreIds.length === 0) {
    throw new Error('Selecione pelo menos uma loja ou libere acesso a todas as lojas.');
  }

  return {
    email,
    name,
    role: input.role,
    allStores,
    storeIds: allStores ? [] : uniqueStoreIds,
    isActive: Boolean(input.isActive),
  };
}

export async function upsertAccessGrant(
  invitedByEmail: string,
  input: AccessGrantInput
): Promise<AccessGrant> {
  const data = sanitizeGrantInput(input);
  const invitedBy = normalizeEmail(invitedByEmail);
  const path = `access_grants/${data.email}`;

  try {
    const ref = doc(db, 'access_grants', data.email);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as AccessGrant;
      await updateDoc(ref, {
        name: data.name,
        role: data.role,
        allStores: data.allStores,
        storeIds: data.storeIds,
        isActive: data.isActive,
        updatedAt: serverTimestamp(),
      });
      return { ...existing, ...data };
    }

    await setDoc(ref, {
      ...data,
      invitedBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...data, invitedBy };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAccessGrant(email: string): Promise<void> {
  const safeEmail = normalizeEmail(email);
  if (await isPrimaryAdminEmail(safeEmail)) {
    throw new Error('O administrador principal não pode ser removido.');
  }
  if (!isValidEmailKey(safeEmail)) {
    throw new Error('E-mail inválido.');
  }
  const path = `access_grants/${safeEmail}`;
  try {
    await deleteDoc(doc(db, 'access_grants', safeEmail));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
