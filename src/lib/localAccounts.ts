import {
  EmailAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import { auth } from './firebase';
import type { PersonalScheduleItem } from '../types/lunea';

const LOCAL_ACCOUNTS_KEY = 'lunea_local_accounts_v1';

interface LocalAccountRecord {
  username: string;
  passwordHash: string;
  displayName?: string;
  email?: string;
  birthDate?: string;
  schedules?: PersonalScheduleItem[];
  updatedAt: number;
}

async function sha256Hex(text: string): Promise<string> {
  const encoded = new TextEncoder().encode(`lunea-salt-v1:${text}`);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readLocalAccounts(): Record<string, LocalAccountRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, LocalAccountRecord>;
  } catch {
    return {};
  }
}

function writeLocalAccounts(map: Record<string, LocalAccountRecord>) {
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveLocalAccountPassword(username: string, password: string): Promise<void> {
  const key = username.trim().toLowerCase();
  if (!key || !password) return;
  const hash = await sha256Hex(password);
  const map = readLocalAccounts();
  map[key] = {
    ...map[key],
    username: key,
    passwordHash: hash,
    updatedAt: Date.now(),
  };
  writeLocalAccounts(map);
}

export function saveLocalAccountProfileMeta(
  username: string,
  meta: { displayName?: string; email?: string | null; birthDate?: string }
): void {
  const key = username.trim().toLowerCase();
  if (!key) return;
  const map = readLocalAccounts();
  const prev = map[key];
  map[key] = {
    username: key,
    passwordHash: prev?.passwordHash || '',
    displayName: meta.displayName !== undefined ? meta.displayName : prev?.displayName,
    email: meta.email !== undefined ? meta.email || '' : prev?.email,
    birthDate: meta.birthDate !== undefined ? meta.birthDate : prev?.birthDate,
    schedules: prev?.schedules,
    updatedAt: Date.now(),
  };
  writeLocalAccounts(map);
}

export function getLocalAccountProfileMeta(username: string): {
  displayName?: string;
  email?: string;
  birthDate?: string;
} | null {
  const key = username.trim().toLowerCase();
  if (!key) return null;
  const map = readLocalAccounts();
  const rec = map[key];
  if (!rec) return null;
  return {
    displayName: rec.displayName,
    email: rec.email,
    birthDate: rec.birthDate,
  };
}

export function saveLocalAccountSchedules(
  username: string,
  schedules: PersonalScheduleItem[]
): void {
  const key = username.trim().toLowerCase();
  if (!key) return;
  const map = readLocalAccounts();
  const prev = map[key];
  map[key] = {
    username: key,
    passwordHash: prev?.passwordHash || '',
    displayName: prev?.displayName,
    email: prev?.email,
    birthDate: prev?.birthDate,
    schedules: schedules.slice(0, 120),
    updatedAt: Date.now(),
  };
  writeLocalAccounts(map);
}

export function getLocalAccountSchedules(username: string): PersonalScheduleItem[] | null {
  const key = username.trim().toLowerCase();
  if (!key) return null;
  const map = readLocalAccounts();
  const rec = map[key];
  if (!rec || !Array.isArray(rec.schedules)) return null;
  return rec.schedules;
}

export async function verifyLocalAccountPassword(username: string, password: string): Promise<boolean> {
  const key = username.trim().toLowerCase();
  const map = readLocalAccounts();
  const record = map[key];
  // If user never registered a password locally before, allow first username sign-in smoothly
  if (!record || !record.passwordHash) return true;
  if (!password) return false;
  const hash = await sha256Hex(password);
  return hash === record.passwordHash;
}

export function hasLocalPasswordRegistered(username: string): boolean {
  const key = username.trim().toLowerCase();
  const map = readLocalAccounts();
  return Boolean(map[key]?.passwordHash);
}

export async function updateAccountPassword(params: {
  username: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  const { username, currentPassword, newPassword } = params;
  if (newPassword.length < 6) {
    return { ok: false, message: 'Password baru minimal 6 karakter.' };
  }

  const firebaseUser = auth?.currentUser ?? null;

  if (firebaseUser) {
    const hasPasswordProvider = firebaseUser.providerData.some((p) => p.providerId === 'password');
    try {
      if (hasPasswordProvider && firebaseUser.email) {
        if (!currentPassword) {
          return { ok: false, message: 'Masukkan password saat ini terlebih dahulu.' };
        }
        const cred = EmailAuthProvider.credential(firebaseUser.email, currentPassword);
        await reauthenticateWithCredential(firebaseUser, cred);
        await updatePassword(firebaseUser, newPassword);
        await saveLocalAccountPassword(username, newPassword);
        return { ok: true, message: 'Password akun cloud berhasil diperbarui.' };
      }

      if (firebaseUser.email) {
        const cred = EmailAuthProvider.credential(firebaseUser.email, newPassword);
        await linkWithCredential(firebaseUser, cred);
        await saveLocalAccountPassword(username, newPassword);
        return { ok: true, message: 'Password baru berhasil ditautkan dan disimpan ke akunmu.' };
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        return { ok: false, message: 'Password saat ini tidak sesuai.' };
      }
      if (code === 'auth/requires-recent-login') {
        return {
          ok: false,
          message: 'Demi keamanan, silakan keluar lalu masuk kembali dengan Google sebelum mengganti password cloud.',
        };
      }
      if (code === 'auth/operation-not-allowed') {
        // Fallback smoothly to device/username password storage and explain optional Console step clearly
        await saveLocalAccountPassword(username, newPassword);
        return {
          ok: true,
          message:
            'Password akses username berhasil diperbarui di perangkat ini. Untuk login email+password lintas perangkat, aktifkan provider Email/Password di Firebase Console > Authentication > Sign-in method.',
        };
      }
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal memperbarui password.',
      };
    }
  }

  // Local / Username session password update
  if (hasLocalPasswordRegistered(username)) {
    const matches = await verifyLocalAccountPassword(username, currentPassword);
    if (!matches) {
      return { ok: false, message: 'Password lama tidak sesuai.' };
    }
  }

  await saveLocalAccountPassword(username, newPassword);
  return { ok: true, message: 'Password baru berhasil disimpan. Gunakan password ini saat masuk kembali.' };
}
