import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, BOOTSTRAP_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './firebase';
import { isValidMoodId } from '../data/moodOptions';
import { sanitizeEloraPodcastSettings } from './eloraPodcastHelper';
import type {
  AdminUserEntry,
  AdoptionRequest,
  AdoptionSettings,
  AvatarId,
  ChristmasEffectStyle,
  ChristmasIntensity,
  ChristmasThemeSettings,
  CommunityPoll,
  CommunityPost,
  DiaryEntry,
  EloraMessage,
  EloraPodcastSettings,
  FavoriteLocationCategory,
  FavoriteLocationPost,
  KaraokeDuetRequest,
  KaraokeDuetRequestStatus,
  KaraokePlaylist,
  KaraokeRoom,
  MapSettings,
  ModerationReport,
  MoodCategoryId,
  OpenSourceMapTileStyle,
  PersonalScheduleItem,
  PetCategory,
  PetListing,
  PetshopOrder,
  PetshopOrderStatus,
  PetshopProduct,
  PetshopProductCategory,
  PetshopProductImageKey,
  PetshopSettings,
  PodcastBroadcast,
  PodcastJoinRequest,
  PodcastJoinRequestStatus,
  PodcastMessage,
  PostComment,
  ScheduleCategory,
  UserProfile,
} from '../types/lunea';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

export function sanitizeUsername(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 40);
  if (cleaned.length >= 2 && USERNAME_REGEX.test(cleaned)) {
    return cleaned;
  }
  return 'dreamer_lunea';
}

export function isValidDocId(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && SAFE_ID_REGEX.test(id);
}

function isLocalSeedId(id: string): boolean {
  return (
    id.startsWith('diary-seed') ||
    id.startsWith('post-seed') ||
    id.startsWith('pet-seed') ||
    id.startsWith('pod-seed') ||
    id.startsWith('pod-sched') ||
    id.startsWith('pod-mine') ||
    id.startsWith('kar-1') ||
    id.startsWith('kar-2') ||
    id.startsWith('kar-3') ||
    id.startsWith('kar-4') ||
    id.startsWith('kar-pub') ||
    id.startsWith('kar-room-') ||
    id.startsWith('kdr-') ||
    id.startsWith('shop-seed') ||
    id.startsWith('order-local-') ||
    id.startsWith('fav-loc-seed') ||
    id.startsWith('rep-1') ||
    id.startsWith('rep-2') ||
    id.includes('-local-')
  );
}

// ---------------------------------------------------------------------------
// 1. User Profile, Private Preferences & Admin User List
// ---------------------------------------------------------------------------

const BIRTH_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function sanitizeBirthDate(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  return BIRTH_DATE_REGEX.test(trimmed) ? trimmed : '';
}

export function sanitizeEmail(raw?: string | null): string {
  return (raw || '').trim().slice(0, 160);
}

export async function ensureUserProfileInFirestore(
  uid: string,
  email: string | null,
  overrides?: Partial<Pick<UserProfile, 'username' | 'displayName' | 'bio' | 'avatarId' | 'email' | 'birthDate'>>
): Promise<UserProfile> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) {
    throw new Error('User belum terautentikasi.');
  }

  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  const isBootstrappedAdmin = Boolean(
    email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && auth.currentUser.emailVerified
  );

  try {
    const [snap, privSnap] = await Promise.all([
      getDoc(ref),
      getDoc(privateRef).catch(() => null),
    ]);
    let notifDaily = true;
    let notifCommunity = true;
    let storedEmail = sanitizeEmail(email);
    let storedBirthDate = '';
    if (privSnap && privSnap.exists()) {
      const priv = privSnap.data();
      notifDaily = priv.notificationsEnabled !== false;
      notifCommunity = priv.communityNotificationsEnabled !== false;
      if (typeof priv.email === 'string' && priv.email.trim()) {
        storedEmail = sanitizeEmail(priv.email);
      }
      if (typeof priv.birthDate === 'string') {
        storedBirthDate = sanitizeBirthDate(priv.birthDate);
      }
    }

    const hasOverrideEmail = overrides?.email !== undefined;
    const hasOverrideBirthDate = overrides?.birthDate !== undefined;
    const nextEmail = hasOverrideEmail ? sanitizeEmail(overrides?.email) : storedEmail;
    const nextBirthDate = hasOverrideBirthDate
      ? sanitizeBirthDate(overrides?.birthDate)
      : storedBirthDate;

    if (snap.exists()) {
      if (hasOverrideEmail || hasOverrideBirthDate || !privSnap?.exists()) {
        await setDoc(
          privateRef,
          {
            uid,
            email: nextEmail,
            birthDate: nextBirthDate,
            notificationsEnabled: notifDaily,
            communityNotificationsEnabled: notifCommunity,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }

      const data = snap.data();
      if (overrides && (overrides.username || overrides.displayName || overrides.bio !== undefined || overrides.avatarId)) {
        const nextUsername = sanitizeUsername(overrides.username || String(data.username || 'dreamer'));
        const nextDisplayName =
          (overrides.displayName || String(data.displayName || 'Dreamer')).trim().slice(0, 60) || 'Dreamer';
        const nextBio = (overrides.bio !== undefined ? overrides.bio : String(data.bio || 'Terus melangkah...'))
          .trim()
          .slice(0, 200);
        const nextAvatar: AvatarId = overrides.avatarId || (data.avatarId as AvatarId) || 'cat';

        await updateDoc(ref, {
          username: nextUsername,
          displayName: nextDisplayName,
          bio: nextBio,
          avatarId: nextAvatar,
          updatedAt: serverTimestamp(),
        });

        return {
          uid,
          username: nextUsername,
          displayName: nextDisplayName,
          bio: nextBio,
          avatarId: nextAvatar,
          kindnessPoints: Number(data.kindnessPoints ?? 0),
          postsCount: Number(data.postsCount ?? 0),
          followersCount: Number(data.followersCount ?? 428),
          followingCount: Number(data.followingCount ?? 392),
          role: isBootstrappedAdmin || data.role === 'admin' ? 'admin' : 'user',
          email: nextEmail || email,
          birthDate: nextBirthDate,
          isCloudSynced: true,
          notifDaily,
          notifCommunity,
          podcastAlias: typeof data.podcastAlias === 'string' ? data.podcastAlias : '',
          karaokeAlias: typeof data.karaokeAlias === 'string' ? data.karaokeAlias : '',
          postAlias: typeof data.postAlias === 'string' ? data.postAlias : '',
        };
      }

      return {
        uid,
        username: String(data.username || 'dreamer'),
        displayName: String(data.displayName || 'Dreamer'),
        bio: String(data.bio || 'Terus melangkah...'),
        avatarId: (data.avatarId as AvatarId) || 'cat',
        kindnessPoints: Number(data.kindnessPoints ?? 0),
        postsCount: Number(data.postsCount ?? 0),
        followersCount: Number(data.followersCount ?? 428),
        followingCount: Number(data.followingCount ?? 392),
        role: isBootstrappedAdmin || data.role === 'admin' ? 'admin' : 'user',
        email: nextEmail || email,
        birthDate: nextBirthDate,
        isCloudSynced: true,
        notifDaily,
        notifCommunity,
        podcastAlias: typeof data.podcastAlias === 'string' ? data.podcastAlias : '',
        karaokeAlias: typeof data.karaokeAlias === 'string' ? data.karaokeAlias : '',
        postAlias: typeof data.postAlias === 'string' ? data.postAlias : '',
      };
    }

    const username = sanitizeUsername(overrides?.username || (email ? email.split('@')[0] : 'dreamer'));
    const displayName = (overrides?.displayName || 'Dreamer').trim().slice(0, 60) || 'Dreamer';
    const bio = (overrides?.bio || 'Terus melangkah...').trim().slice(0, 200);
    const avatarId: AvatarId = overrides?.avatarId || 'cat';

    await setDoc(ref, {
      uid,
      username,
      displayName,
      bio,
      avatarId,
      kindnessPoints: 15,
      postsCount: 0,
      followersCount: 428,
      followingCount: 392,
      role: 'user',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(privateRef, {
      uid,
      email: nextEmail,
      birthDate: nextBirthDate,
      notificationsEnabled: true,
      communityNotificationsEnabled: true,
      updatedAt: serverTimestamp(),
    });

    return {
      uid,
      username,
      displayName,
      bio,
      avatarId,
      kindnessPoints: 15,
      postsCount: 0,
      followersCount: 428,
      followingCount: 392,
      role: isBootstrappedAdmin ? 'admin' : 'user',
      email: nextEmail || email,
      birthDate: nextBirthDate,
      isCloudSynced: true,
      notifDaily: true,
      notifCommunity: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export async function updateUserProfileInFirestore(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'username'
      | 'displayName'
      | 'bio'
      | 'avatarId'
      | 'kindnessPoints'
      | 'postsCount'
      | 'podcastAlias'
      | 'karaokeAlias'
      | 'postAlias'
    >
  >
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) return;
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.username !== undefined) payload.username = sanitizeUsername(updates.username);
    if (updates.displayName !== undefined) payload.displayName = updates.displayName.trim().slice(0, 60) || 'Dreamer';
    if (updates.bio !== undefined) payload.bio = updates.bio.trim().slice(0, 200);
    if (updates.avatarId !== undefined) payload.avatarId = updates.avatarId;
    if (updates.kindnessPoints !== undefined) payload.kindnessPoints = Math.max(0, Math.min(1000000, updates.kindnessPoints));
    if (updates.postsCount !== undefined) payload.postsCount = Math.max(0, updates.postsCount);
    if (updates.podcastAlias !== undefined) payload.podcastAlias = updates.podcastAlias.trim().slice(0, 40);
    if (updates.karaokeAlias !== undefined) payload.karaokeAlias = updates.karaokeAlias.trim().slice(0, 40);
    if (updates.postAlias !== undefined) payload.postAlias = updates.postAlias.trim().slice(0, 40);
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserPrivateInfoInFirestore(
  uid: string,
  updates: { email?: string | null; birthDate?: string }
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) return;
  const path = `users/${uid}/private/info`;
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  try {
    const existingSnap = await getDoc(privateRef).catch(() => null);
    if (existingSnap && existingSnap.exists()) {
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (updates.email !== undefined) payload.email = sanitizeEmail(updates.email);
      if (updates.birthDate !== undefined) payload.birthDate = sanitizeBirthDate(updates.birthDate);
      await updateDoc(privateRef, payload);
      return;
    }

    await setDoc(privateRef, {
      uid,
      email: sanitizeEmail(updates.email ?? auth.currentUser.email),
      birthDate: sanitizeBirthDate(updates.birthDate),
      notificationsEnabled: true,
      communityNotificationsEnabled: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserPresenceInFirestore(
  uid: string,
  isOnline: boolean,
  currentScreen: string
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) return;
  try {
    await updateDoc(doc(db, 'users', uid), {
      isOnline: Boolean(isOnline),
      currentScreen: currentScreen.slice(0, 32),
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking presence update
  }
}

export async function updateUserNotificationPrefsInFirestore(
  uid: string,
  notificationsEnabled: boolean,
  communityNotificationsEnabled: boolean
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) return;
  const path = `users/${uid}/private/info`;
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  try {
    const existingSnap = await getDoc(privateRef).catch(() => null);
    if (existingSnap && existingSnap.exists()) {
      await updateDoc(privateRef, {
        notificationsEnabled: Boolean(notificationsEnabled),
        communityNotificationsEnabled: Boolean(communityNotificationsEnabled),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    await setDoc(privateRef, {
      uid,
      email: sanitizeEmail(auth.currentUser.email),
      notificationsEnabled: Boolean(notificationsEnabled),
      communityNotificationsEnabled: Boolean(communityNotificationsEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadAdminUsersFromFirestore(): Promise<AdminUserEntry[]> {
  if (!db || !auth?.currentUser) return [];
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(30)));
    const now = Date.now();
    return snap.docs.map((d) => {
      const data = d.data();
      const lastSeenMs = data.lastSeenAt?.toMillis?.() || data.updatedAt?.toMillis?.() || 0;
      const recentlySeen = lastSeenMs > 0 && now - lastSeenMs <= 120_000;
      const isOnline = Boolean(data.isOnline) && recentlySeen;
      return {
        uid: d.id,
        displayName: String(data.displayName || 'Dreamer'),
        username: String(data.username || 'dreamer'),
        points: Number(data.kindnessPoints ?? 0),
        status: data.role === 'admin' ? 'Admin' : 'Aktif',
        isOnline,
        currentScreen: typeof data.currentScreen === 'string' ? data.currentScreen : undefined,
        lastSeenLabel: lastSeenMs
          ? isOnline
            ? 'Online sekarang'
            : new Date(lastSeenMs).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
          : 'Tersimpan',
        podcastAlias: typeof data.podcastAlias === 'string' ? data.podcastAlias : undefined,
        karaokeAlias: typeof data.karaokeAlias === 'string' ? data.karaokeAlias : undefined,
        postAlias: typeof data.postAlias === 'string' ? data.postAlias : undefined,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// 2. Elora AI Care Private Chat History
// ---------------------------------------------------------------------------

export async function loadEloraMessagesFromFirestore(uid: string): Promise<EloraMessage[]> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) return [];
  const path = `users/${uid}/eloraMessages`;
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'eloraMessages'), orderBy('createdAt', 'asc'), limit(40))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        role: data.role === 'user' ? 'user' : 'model',
        text: String(data.text || ''),
        timeLabel: String(data.timeLabel || 'Tersimpan'),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveEloraMessageInFirestore(
  uid: string,
  role: 'user' | 'model',
  text: string,
  timeLabel: string
): Promise<string> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) return `elora-local-${Date.now()}`;
  const path = `users/${uid}/eloraMessages`;
  try {
    const ref = await addDoc(collection(db, 'users', uid, 'eloraMessages'), {
      uid,
      role,
      text: text.trim().slice(0, 3000) || '...',
      timeLabel: timeLabel.trim().slice(0, 24) || 'Sekarang',
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function clearEloraMessagesInFirestore(uid: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) return;
  const path = `users/${uid}/eloraMessages`;
  try {
    while (true) {
      const snap = await getDocs(
        query(collection(db, 'users', uid, 'eloraMessages'), where('uid', '==', uid), limit(100))
      );
      if (snap.empty) break;
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      if (snap.size < 100) break;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 2b. Personal Calendar Schedules (Private per User)
// ---------------------------------------------------------------------------

const SCHEDULE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SCHEDULE_TIME_RE = /^\d{2}:\d{2}$/;
const VALID_SCHEDULE_CATEGORIES = new Set<ScheduleCategory>([
  'aktivitas',
  'kegiatan',
  'hari_penting',
  'kesehatan',
]);

function normalizeScheduleCategory(raw: unknown): ScheduleCategory {
  if (typeof raw === 'string' && VALID_SCHEDULE_CATEGORIES.has(raw as ScheduleCategory)) {
    return raw as ScheduleCategory;
  }
  return 'aktivitas';
}

function normalizeRemindDaysBefore(raw: unknown): 0 | 1 | 3 {
  const num = Number(raw);
  if (num === 0 || num === 1 || num === 3) return num;
  return 1;
}

export async function loadPersonalSchedulesFromFirestore(
  uid: string
): Promise<PersonalScheduleItem[]> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) return [];
  const path = `users/${uid}/schedules`;
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'schedules'), orderBy('date', 'asc'), limit(80))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      const rawDate = typeof data.date === 'string' && SCHEDULE_DATE_RE.test(data.date) ? data.date : '2026-01-01';
      const rawTime = typeof data.time === 'string' && SCHEDULE_TIME_RE.test(data.time) ? data.time : '';
      return {
        id: d.id,
        uid: String(data.uid || uid),
        title: String(data.title || 'Jadwal Pribadi'),
        date: rawDate,
        time: rawTime || undefined,
        category: normalizeScheduleCategory(data.category),
        note: typeof data.note === 'string' && data.note ? data.note : undefined,
        eloraRemind: data.eloraRemind !== false,
        remindDaysBefore: normalizeRemindDaysBefore(data.remindDaysBefore),
        isCompleted: Boolean(data.isCompleted),
        createdAtMs: data.createdAt?.toMillis?.() || Date.now(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createPersonalScheduleInFirestore(
  uid: string,
  input: Omit<PersonalScheduleItem, 'id' | 'uid' | 'createdAtMs'>
): Promise<string> {
  if (!db || !auth?.currentUser || !isValidDocId(uid)) {
    return `sched-local-${Date.now()}`;
  }
  const path = `users/${uid}/schedules`;
  const cleanTitle = input.title.trim().slice(0, 120) || 'Jadwal Pribadi';
  const cleanDate = SCHEDULE_DATE_RE.test(input.date) ? input.date : new Date().toISOString().slice(0, 10);
  const cleanTime = input.time && SCHEDULE_TIME_RE.test(input.time.trim()) ? input.time.trim() : '';
  const cleanNote = (input.note || '').trim().slice(0, 300);

  try {
    const ref = await addDoc(collection(db, 'users', uid, 'schedules'), {
      uid,
      title: cleanTitle,
      date: cleanDate,
      time: cleanTime,
      category: normalizeScheduleCategory(input.category),
      note: cleanNote,
      eloraRemind: Boolean(input.eloraRemind),
      remindDaysBefore: normalizeRemindDaysBefore(input.remindDaysBefore),
      isCompleted: Boolean(input.isCompleted),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePersonalScheduleInFirestore(
  uid: string,
  scheduleId: string,
  updates: Partial<
    Pick<
      PersonalScheduleItem,
      'title' | 'date' | 'time' | 'category' | 'note' | 'eloraRemind' | 'remindDaysBefore' | 'isCompleted'
    >
  >
): Promise<void> {
  if (
    !db ||
    !auth?.currentUser ||
    !isValidDocId(uid) ||
    !isValidDocId(scheduleId) ||
    scheduleId.startsWith('sched-local-')
  ) {
    return;
  }
  const path = `users/${uid}/schedules/${scheduleId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) {
      payload.title = updates.title.trim().slice(0, 120) || 'Jadwal Pribadi';
    }
    if (updates.date !== undefined && SCHEDULE_DATE_RE.test(updates.date)) {
      payload.date = updates.date;
    }
    if (updates.time !== undefined) {
      const t = updates.time.trim();
      payload.time = SCHEDULE_TIME_RE.test(t) ? t : '';
    }
    if (updates.category !== undefined) {
      payload.category = normalizeScheduleCategory(updates.category);
    }
    if (updates.note !== undefined) {
      payload.note = updates.note.trim().slice(0, 300);
    }
    if (updates.eloraRemind !== undefined) {
      payload.eloraRemind = Boolean(updates.eloraRemind);
    }
    if (updates.remindDaysBefore !== undefined) {
      payload.remindDaysBefore = normalizeRemindDaysBefore(updates.remindDaysBefore);
    }
    if (updates.isCompleted !== undefined) {
      payload.isCompleted = Boolean(updates.isCompleted);
    }
    await updateDoc(doc(db, 'users', uid, 'schedules', scheduleId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePersonalScheduleInFirestore(
  uid: string,
  scheduleId: string
): Promise<void> {
  if (
    !db ||
    !auth?.currentUser ||
    !isValidDocId(uid) ||
    !isValidDocId(scheduleId) ||
    scheduleId.startsWith('sched-local-')
  ) {
    return;
  }
  const path = `users/${uid}/schedules/${scheduleId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'schedules', scheduleId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 3. Diaries (Personal & Public)
// ---------------------------------------------------------------------------

export async function loadUserAndPublicDiariesFromFirestore(uid: string): Promise<DiaryEntry[]> {
  if (!db || !auth?.currentUser) return [];
  const path = 'diaries';
  try {
    const [mineSnap, pubSnap] = await Promise.all([
      getDocs(query(collection(db, 'diaries'), where('authorId', '==', uid), limit(30))),
      getDocs(query(collection(db, 'diaries'), where('visibility', '==', 'publik'), limit(20))),
    ]);

    const mapDoc = (d: (typeof mineSnap.docs)[number]): DiaryEntry => {
      const data = d.data();
      return {
        id: d.id,
        authorId: String(data.authorId),
        authorName: String(data.authorName || 'Dreamer'),
        title: String(data.title || ''),
        content: String(data.content || ''),
        entryType: data.entryType === 'ide' ? 'ide' : 'curhat',
        visibility: data.visibility === 'publik' ? 'publik' : 'pribadi',
        isFavorite: Boolean(data.isFavorite),
        mood: isValidMoodId(data.mood) ? data.mood : undefined,
        imageKey: (data.imageKey as DiaryEntry['imageKey']) || 'none',
        imageDataUrl: typeof data.imageDataUrl === 'string' && data.imageDataUrl ? data.imageDataUrl : undefined,
        allowRandomSpotlight: data.allowRandomSpotlight !== false,
        randomSpotlightStatus:
          data.randomSpotlightStatus === 'accepted' || data.randomSpotlightStatus === 'rejected'
            ? data.randomSpotlightStatus
            : 'pending',
        spotlightTarget:
          data.spotlightTarget === 'tantangan' || data.spotlightTarget === 'polling'
            ? data.spotlightTarget
            : undefined,
        dateLabel: String(data.dateLabel || 'Hari ini'),
        createdAtMs: data.createdAt?.toMillis?.() || Date.now(),
      };
    };

    const byId = new Map<string, DiaryEntry>();
    mineSnap.docs.forEach((d) => byId.set(d.id, mapDoc(d)));
    pubSnap.docs.forEach((d) => {
      if (!byId.has(d.id)) byId.set(d.id, mapDoc(d));
    });

    return Array.from(byId.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createDiaryInFirestore(
  entry: Omit<DiaryEntry, 'id' | 'createdAtMs'>
): Promise<string> {
  if (!db || !auth?.currentUser) return `diary-local-${Date.now()}`;
  const path = 'diaries';
  try {
    const payload: Record<string, unknown> = {
      authorId: entry.authorId,
      authorName: entry.authorName.trim().slice(0, 60) || 'Dreamer',
      title: entry.title.trim().slice(0, 200) || 'Catatan Baru',
      content: entry.content.trim().slice(0, 2000),
      entryType: entry.entryType === 'ide' ? 'ide' : 'curhat',
      visibility: entry.visibility,
      isFavorite: Boolean(entry.isFavorite),
      imageKey: entry.imageKey,
      allowRandomSpotlight: entry.allowRandomSpotlight !== false,
      randomSpotlightStatus: entry.randomSpotlightStatus || 'pending',
      dateLabel: entry.dateLabel.slice(0, 32),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (isValidMoodId(entry.mood)) {
      payload.mood = entry.mood;
    }
    if (entry.imageDataUrl && entry.imageDataUrl.length <= 300_000) {
      payload.imageDataUrl = entry.imageDataUrl;
    }
    if (entry.spotlightTarget) {
      payload.spotlightTarget = entry.spotlightTarget;
    }
    const docRef = await addDoc(collection(db, 'diaries'), payload);
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateDiaryInFirestore(
  diaryId: string,
  updates: {
    title: string;
    content: string;
    entryType?: 'curhat' | 'ide';
    visibility: 'pribadi' | 'publik';
    mood?: MoodCategoryId;
    imageDataUrl?: string;
    allowRandomSpotlight?: boolean;
    randomSpotlightStatus?: 'pending' | 'accepted' | 'rejected';
  }
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
  const path = `diaries/${diaryId}`;
  try {
    const payload: Record<string, unknown> = {
      title: updates.title.trim().slice(0, 200) || 'Catatan',
      content: updates.content.trim().slice(0, 2000) || '...',
      visibility: updates.visibility,
      updatedAt: serverTimestamp(),
    };
    if (updates.entryType === 'curhat' || updates.entryType === 'ide') {
      payload.entryType = updates.entryType;
    }
    if (isValidMoodId(updates.mood)) {
      payload.mood = updates.mood;
    }
    if (updates.imageDataUrl !== undefined) {
      payload.imageDataUrl = updates.imageDataUrl.slice(0, 300_000);
    }
    if (updates.allowRandomSpotlight !== undefined) {
      payload.allowRandomSpotlight = updates.allowRandomSpotlight;
    }
    if (updates.randomSpotlightStatus !== undefined) {
      payload.randomSpotlightStatus = updates.randomSpotlightStatus;
    }
    await updateDoc(doc(db, 'diaries', diaryId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateDiarySpotlightInFirestore(
  diaryId: string,
  updates: {
    allowRandomSpotlight: boolean;
    randomSpotlightStatus: 'pending' | 'accepted' | 'rejected';
    spotlightTarget?: 'tantangan' | 'polling';
  }
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
  const path = `diaries/${diaryId}`;
  try {
    const payload: Record<string, unknown> = {
      allowRandomSpotlight: updates.allowRandomSpotlight,
      randomSpotlightStatus: updates.randomSpotlightStatus,
      updatedAt: serverTimestamp(),
    };
    if (updates.spotlightTarget) {
      payload.spotlightTarget = updates.spotlightTarget;
    }
    await updateDoc(doc(db, 'diaries', diaryId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function toggleDiaryFavoriteInFirestore(diaryId: string, isFavorite: boolean): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
  const path = `diaries/${diaryId}`;
  try {
    await updateDoc(doc(db, 'diaries', diaryId), {
      isFavorite,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteDiaryInFirestore(diaryId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
  const path = `diaries/${diaryId}`;
  try {
    await deleteDoc(doc(db, 'diaries', diaryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 4. Community Posts, Comments, Polls & Feeds
// ---------------------------------------------------------------------------

export async function loadCommunityDataFromFirestore(uid: string, isAdmin: boolean): Promise<{
  posts: CommunityPost[];
  poll: CommunityPoll | null;
  pets: PetListing[];
  adoptionRequests: AdoptionRequest[];
  podcasts: PodcastBroadcast[];
  playlists: KaraokePlaylist[];
  reports: ModerationReport[];
  settings: AdoptionSettings | null;
  christmasSettings: ChristmasThemeSettings | null;
  mapSettings: MapSettings | null;
  eloraPodcastSettings: EloraPodcastSettings | null;
  favoriteLocations: FavoriteLocationPost[];
  petshopProducts: PetshopProduct[];
  petshopSettings: PetshopSettings | null;
  petshopOrders: PetshopOrder[];
  adminUsers: AdminUserEntry[];
}> {
  if (!db || !auth?.currentUser) {
    return {
      posts: [],
      poll: null,
      pets: [],
      adoptionRequests: [],
      podcasts: [],
      playlists: [],
      reports: [],
      settings: null,
      christmasSettings: null,
      mapSettings: null,
      eloraPodcastSettings: null,
      favoriteLocations: [],
      petshopProducts: [],
      petshopSettings: null,
      petshopOrders: [],
      adminUsers: [],
    };
  }

  try {
    const [
      postsSnap,
      poll,
      petsSnap,
      podcastsSnap,
      playlists,
      settingsSnap,
      christmasSnap,
      mapSettingsSnap,
      eloraPodcastSnap,
      favoriteLocationsSnap,
      shopSnap,
      shopSettingsSnap,
      ordersSnap,
      adminData,
    ] = await Promise.all([
      getDocs(query(collection(db, 'communityPosts'), orderBy('createdAt', 'desc'), limit(20))),
      loadCommunityPollFromFirestore(uid).catch(() => null),
      getDocs(
        query(collection(db, 'pets'), where('status', 'in', ['Tersedia', 'Proses', 'Diadopsi']), limit(30))
      ),
      getDocs(query(collection(db, 'podcasts'), orderBy('createdAt', 'desc'), limit(20))),
      loadKaraokePlaylistsFromFirestore(uid).catch(() => [] as KaraokePlaylist[]),
      getDoc(doc(db, 'appSettings', 'adoption')).catch(() => null),
      getDoc(doc(db, 'appSettings', 'christmas')).catch(() => null),
      getDoc(doc(db, 'appSettings', 'map')).catch(() => null),
      getDoc(doc(db, 'appSettings', 'eloraPodcast')).catch(() => null),
      getDocs(
        query(collection(db, 'favoriteLocations'), orderBy('createdAt', 'desc'), limit(60))
      ).catch(() => null),
      getDocs(
        query(collection(db, 'petshopProducts'), where('status', 'in', ['Tersedia', 'Habis']), limit(40))
      ).catch(() => null),
      getDoc(doc(db, 'appSettings', 'petshop')).catch(() => null),
      getDocs(
        isAdmin
          ? query(collection(db, 'petshopOrders'), orderBy('createdAt', 'desc'), limit(30))
          : query(collection(db, 'petshopOrders'), where('buyerId', '==', uid), limit(20))
      ).catch(() => null),
      isAdmin
        ? Promise.all([
            getDocs(query(collection(db, 'reports'), limit(30))).catch(() => null),
            loadAdminUsersFromFirestore().catch(() => [] as AdminUserEntry[]),
          ])
        : Promise.resolve<[null, AdminUserEntry[]]>([null, []]),
    ]);

    const pets: PetListing[] = petsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId),
        name: String(data.name),
        category: typeof data.category === 'string' ? (data.category as PetCategory) : undefined,
        gender: data.gender === 'female' ? 'female' : 'male',
        meta: String(data.meta),
        location: String(data.location),
        feeLabel: String(data.feeLabel),
        description: String(data.description),
        status: (data.status as PetListing['status']) || 'Tersedia',
        imageKey: (data.imageKey as PetListing['imageKey']) || 'cat',
        imageDataUrl: typeof data.imageDataUrl === 'string' && data.imageDataUrl ? data.imageDataUrl : undefined,
        isMine: data.ownerId === uid,
      };
    });

    const featuredPostDoc =
      postsSnap.docs.find((d) => Boolean(d.data().isChallengeFeatured)) || postsSnap.docs[0];

    const [adoptionRequests, featuredComments] = await Promise.all([
      loadAdoptionRequestsForPets(pets, uid, isAdmin),
      featuredPostDoc
        ? loadPostCommentsFromFirestore(featuredPostDoc.id).catch(() => [] as PostComment[])
        : Promise.resolve([] as PostComment[]),
    ]);

    const posts: CommunityPost[] = postsSnap.docs.map((d) => {
      const data = d.data();
      const comments = featuredPostDoc && d.id === featuredPostDoc.id ? featuredComments : [];
      return {
        id: d.id,
        authorId: String(data.authorId),
        authorLabel: String(data.authorLabel || 'Anonim'),
        timeLabel: 'Tersimpan',
        content: String(data.content || ''),
        mood: isValidMoodId(data.mood) ? data.mood : undefined,
        imageKey: (data.imageKey as CommunityPost['imageKey']) || 'none',
        imageDataUrl: typeof data.imageDataUrl === 'string' && data.imageDataUrl ? data.imageDataUrl : undefined,
        likesCount: Number(data.likesCount ?? 0),
        commentsCount: Number(data.commentsCount ?? comments.length),
        isChallengeFeatured: Boolean(data.isChallengeFeatured),
        pointsReward: Number(data.pointsReward ?? 10),
        allowRandomSpotlight: data.allowRandomSpotlight !== false,
        randomSpotlightStatus:
          data.randomSpotlightStatus === 'accepted' || data.randomSpotlightStatus === 'rejected'
            ? data.randomSpotlightStatus
            : 'pending',
        spotlightTarget:
          data.spotlightTarget === 'tantangan' || data.spotlightTarget === 'polling'
            ? data.spotlightTarget
            : undefined,
        sourceDiaryId: typeof data.sourceDiaryId === 'string' ? data.sourceDiaryId : undefined,
        comments,
      };
    });

    const podcasts: PodcastBroadcast[] = podcastsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        hostId: String(data.hostId),
        hostName: String(data.hostName),
        title: String(data.title),
        theme: typeof data.theme === 'string' ? data.theme : undefined,
        category: String(data.category),
        durationLabel: String(data.durationLabel),
        scheduleLabel: String(data.scheduleLabel),
        listenersCount: Number(data.listenersCount ?? 0),
        isLive: Boolean(data.isLive),
        isMine: data.hostId === uid,
        maxGuests: typeof data.maxGuests === 'number' ? Math.max(0, Math.min(5, data.maxGuests)) : 3,
        allowGuestRequests: data.allowGuestRequests !== false,
        invitedGuests: Array.isArray(data.invitedGuests)
          ? data.invitedGuests.map((g: unknown) => String(g))
          : [],
        linkedPlaylistId: typeof data.linkedPlaylistId === 'string' ? data.linkedPlaylistId : undefined,
        imageKey: (data.imageKey as PodcastBroadcast['imageKey']) || 'studio',
      };
    });

    const [repSnap, adminUsers] = adminData;
    const reports: ModerationReport[] = repSnap
      ? repSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            reporterId: String(data.reporterId),
            targetType: String(data.targetType),
            reason: String(data.reason),
            status: (data.status as ModerationReport['status']) || 'Menunggu',
            createdAtLabel: 'Tersimpan',
          };
        })
      : [];

    let settings: AdoptionSettings | null = null;
    if (settingsSnap && settingsSnap.exists()) {
      const s = settingsSnap.data();
      settings = {
        adminFeeLabel: String(s.adminFeeLabel || 'Rp 10.000'),
        waiveDowry: Boolean(s.waiveDowry),
        adminQrisImageDataUrl:
          typeof s.adminQrisImageDataUrl === 'string' && s.adminQrisImageDataUrl
            ? s.adminQrisImageDataUrl
            : undefined,
      };
    }

    let christmasSettings: ChristmasThemeSettings | null = null;
    if (christmasSnap && christmasSnap.exists()) {
      const cs = christmasSnap.data();
      const rawStyle = String(cs.effectStyle || 'festive_complete');
      const effectStyle: ChristmasEffectStyle =
        rawStyle === 'snowfall' || rawStyle === 'twinkle_lights' || rawStyle === 'festive_complete'
          ? rawStyle
          : 'festive_complete';
      const rawIntensity = String(cs.intensity || 'moderate');
      const intensity: ChristmasIntensity =
        rawIntensity === 'subtle' || rawIntensity === 'moderate' || rawIntensity === 'merry'
          ? rawIntensity
          : 'moderate';
      christmasSettings = {
        enabled: cs.enabled !== false,
        effectStyle,
        intensity,
        showFestiveBanner: cs.showFestiveBanner !== false,
        headlineText: String(cs.headlineText || 'Damai & Hangatnya Natal Bersama Lunea'),
        subtextText: String(
          cs.subtextText ||
            'Semoga musim liburan ini membawa ketenangan, kehangatan, dan harapan baru untukmu.'
        ),
        showPineGarland: cs.showPineGarland !== false,
        showSantaSleigh: cs.showSantaSleigh !== false,
        startDate: typeof cs.startDate === 'string' ? cs.startDate : '',
        endDate: typeof cs.endDate === 'string' ? cs.endDate : '',
      };
    }

    const petshopProducts: PetshopProduct[] = shopSnap
      ? shopSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || 'Produk Petshop'),
            category: (data.category as PetshopProductCategory) || 'Makanan & Camilan',
            petCategory: (data.petCategory as PetCategory | 'Semua Hewan') || 'Semua Hewan',
            priceIdr: Number(data.priceIdr ?? 0),
            stock: Number(data.stock ?? 0),
            unitLabel: String(data.unitLabel || '1 pcs'),
            description: String(data.description || ''),
            status: data.status === 'Habis' ? 'Habis' : 'Tersedia',
            imageKey: (data.imageKey as PetshopProductImageKey) || 'food',
            imageDataUrl:
              typeof data.imageDataUrl === 'string' && data.imageDataUrl
                ? data.imageDataUrl
                : undefined,
            isFeatured: Boolean(data.isFeatured),
          };
        })
      : [];

    let petshopSettings: PetshopSettings | null = null;
    if (shopSettingsSnap && shopSettingsSnap.exists()) {
      const ps = shopSettingsSnap.data();
      petshopSettings = {
        storeName: String(ps.storeName || 'Lunea Petshop'),
        isOpen: ps.isOpen !== false,
        promoBanner: String(ps.promoBanner || ''),
        shippingFeeIdr: Number(ps.shippingFeeIdr ?? 12000),
        freeShippingMinIdr: Number(ps.freeShippingMinIdr ?? 150000),
        handlingFeeIdr: Number(ps.handlingFeeIdr ?? 2000),
        adminQrisImageDataUrl:
          typeof ps.adminQrisImageDataUrl === 'string' && ps.adminQrisImageDataUrl
            ? ps.adminQrisImageDataUrl
            : undefined,
        vendorQrisImageDataUrl:
          typeof ps.vendorQrisImageDataUrl === 'string' && ps.vendorQrisImageDataUrl
            ? ps.vendorQrisImageDataUrl
            : undefined,
      };
    }

    const petshopOrders: PetshopOrder[] = ordersSnap
      ? ordersSnap.docs.map((d) => {
          const data = d.data();
          const createdMs =
            (data.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ||
            Date.now();
          return {
            id: d.id,
            buyerId: String(data.buyerId || ''),
            buyerName: String(data.buyerName || 'Dreamer'),
            contact: String(data.contact || ''),
            shippingAddress: String(data.shippingAddress || ''),
            note: typeof data.note === 'string' && data.note ? data.note : undefined,
            itemsSummary: String(data.itemsSummary || ''),
            totalItemsCount: Number(data.totalItemsCount ?? 1),
            subtotalIdr: Number(data.subtotalIdr ?? 0),
            shippingFeeIdr: Number(data.shippingFeeIdr ?? 0),
            handlingFeeIdr: Number(data.handlingFeeIdr ?? 0),
            totalIdr: Number(data.totalIdr ?? 0),
            status: (data.status as PetshopOrderStatus) || 'Menunggu',
            paymentMethod:
              data.paymentMethod === 'QRIS Admin' ||
              data.paymentMethod === 'QRIS Vendor' ||
              data.paymentMethod === 'COD'
                ? data.paymentMethod
                : undefined,
            qrisProofDataUrl:
              typeof data.qrisProofDataUrl === 'string' && data.qrisProofDataUrl
                ? data.qrisProofDataUrl
                : undefined,
            paymentStatus:
              data.paymentStatus === 'Menunggu Verifikasi' ||
              data.paymentStatus === 'Terverifikasi' ||
              data.paymentStatus === 'COD'
                ? data.paymentStatus
                : undefined,
            sourceChannel:
              data.sourceChannel === 'Scan Kasir Vendor' ? 'Scan Kasir Vendor' : 'Katalog',
            createdAtLabel: new Date(createdMs).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            }),
          };
        })
      : [];

    let mapSettings: MapSettings | null = null;
    if (mapSettingsSnap && mapSettingsSnap.exists()) {
      const ms = mapSettingsSnap.data();
      const rawTile = String(ms.tileStyle || 'carto_voyager');
      const tileStyle: OpenSourceMapTileStyle =
        rawTile === 'osm' ||
        rawTile === 'carto_voyager' ||
        rawTile === 'carto_dark' ||
        rawTile === 'opentopo' ||
        rawTile === 'cyclosm'
          ? rawTile
          : 'carto_voyager';
      const rawMode = String(ms.defaultTravelMode || 'car');
      const defaultTravelMode =
        rawMode === 'car' ||
        rawMode === 'motorcycle' ||
        rawMode === 'bike' ||
        rawMode === 'foot'
          ? rawMode
          : 'car';
      mapSettings = {
        enabled: ms.enabled !== false,
        enableDrivingNavigation: ms.enableDrivingNavigation !== false,
        allowPublicFavorites: ms.allowPublicFavorites !== false,
        tileStyle,
        defaultTravelMode,
        defaultCenterLat: Number.isFinite(Number(ms.defaultCenterLat))
          ? Number(ms.defaultCenterLat)
          : -6.2088,
        defaultCenterLng: Number.isFinite(Number(ms.defaultCenterLng))
          ? Number(ms.defaultCenterLng)
          : 106.8456,
        defaultZoom: Number.isFinite(Number(ms.defaultZoom)) ? Number(ms.defaultZoom) : 13,
        showSpeedometer: ms.showSpeedometer !== false,
        voiceGuidanceEnabled: ms.voiceGuidanceEnabled !== false,
        moderationNotice: String(
          ms.moderationNotice ||
            'Bagikan hanya lokasi publik yang ramah, aman, dan bermanfaat untuk sesama sahabat Lunea.'
        ),
      };
    }

    const favoriteLocations: FavoriteLocationPost[] = favoriteLocationsSnap
      ? favoriteLocationsSnap.docs.map((d) => {
          const data = d.data();
          const createdMs =
            (data.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ||
            Date.now();
          return {
            id: d.id,
            authorId: String(data.authorId || ''),
            authorName: String(data.authorName || 'Sahabat Lunea'),
            title: String(data.title || 'Lokasi Favorit'),
            category:
              (data.category as FavoriteLocationCategory) || 'Tempat Tenang',
            description: String(data.description || ''),
            address: String(data.address || ''),
            lat: Number(data.lat ?? -6.2088),
            lng: Number(data.lng ?? 106.8456),
            imageDataUrl:
              typeof data.imageDataUrl === 'string' && data.imageDataUrl
                ? data.imageDataUrl
                : undefined,
            likesCount: Number(data.likesCount ?? 0),
            isMine: data.authorId === uid,
            createdAtLabel: new Date(createdMs).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            }),
          };
        })
      : [];

    const eloraPodcastSettings: EloraPodcastSettings | null =
      eloraPodcastSnap && eloraPodcastSnap.exists()
        ? sanitizeEloraPodcastSettings(eloraPodcastSnap.data())
        : null;

    return {
      posts,
      poll,
      pets,
      adoptionRequests,
      podcasts,
      playlists,
      reports,
      settings,
      christmasSettings,
      mapSettings,
      eloraPodcastSettings,
      favoriteLocations,
      petshopProducts,
      petshopSettings,
      petshopOrders,
      adminUsers,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'community');
  }
}

export async function createCommunityPostInFirestore(
  authorId: string,
  authorLabel: string,
  content: string,
  options?: {
    mood?: MoodCategoryId;
    imageDataUrl?: string;
    imageKey?: CommunityPost['imageKey'];
    isChallengeFeatured?: boolean;
    pointsReward?: number;
    allowRandomSpotlight?: boolean;
    randomSpotlightStatus?: 'pending' | 'accepted' | 'rejected';
    spotlightTarget?: 'tantangan' | 'polling';
    sourceDiaryId?: string;
  }
): Promise<string> {
  if (!db || !auth?.currentUser) return `post-local-${Date.now()}`;
  const path = 'communityPosts';
  try {
    const payload: Record<string, unknown> = {
      authorId,
      authorLabel: authorLabel.trim().slice(0, 40) || 'Anonim',
      content: content.trim().slice(0, 1000),
      imageKey: options?.imageKey || 'none',
      likesCount: 0,
      commentsCount: 0,
      isChallengeFeatured: Boolean(options?.isChallengeFeatured),
      pointsReward: options?.pointsReward ?? (options?.isChallengeFeatured ? 15 : 10),
      allowRandomSpotlight: options?.allowRandomSpotlight !== false,
      randomSpotlightStatus: options?.randomSpotlightStatus || 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (isValidMoodId(options?.mood)) {
      payload.mood = options.mood;
    }
    if (options?.imageDataUrl && options.imageDataUrl.length <= 300_000) {
      payload.imageDataUrl = options.imageDataUrl;
    }
    if (options?.spotlightTarget) {
      payload.spotlightTarget = options.spotlightTarget;
    }
    if (options?.sourceDiaryId && isValidDocId(options.sourceDiaryId)) {
      payload.sourceDiaryId = options.sourceDiaryId;
    }
    const ref = await addDoc(collection(db, 'communityPosts'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCommunityPostSpotlightInFirestore(
  postId: string,
  updates: {
    allowRandomSpotlight?: boolean;
    randomSpotlightStatus?: 'pending' | 'accepted' | 'rejected';
    spotlightTarget?: 'tantangan' | 'polling';
    isChallengeFeatured?: boolean;
  }
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return;
  const path = `communityPosts/${postId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.allowRandomSpotlight !== undefined) {
      payload.allowRandomSpotlight = updates.allowRandomSpotlight;
    }
    if (updates.randomSpotlightStatus !== undefined) {
      payload.randomSpotlightStatus = updates.randomSpotlightStatus;
    }
    if (updates.spotlightTarget !== undefined) {
      payload.spotlightTarget = updates.spotlightTarget;
    }
    if (updates.isChallengeFeatured !== undefined) {
      payload.isChallengeFeatured = updates.isChallengeFeatured;
    }
    await updateDoc(doc(db, 'communityPosts', postId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function togglePostLikeInFirestore(postId: string, delta: 1 | -1): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return;
  const path = `communityPosts/${postId}`;
  try {
    await updateDoc(doc(db, 'communityPosts', postId), {
      likesCount: increment(delta),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function loadPostCommentsFromFirestore(postId: string): Promise<PostComment[]> {
  if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return [];
  const path = `communityPosts/${postId}/comments`;
  try {
    const snap = await getDocs(
      query(collection(db, 'communityPosts', postId, 'comments'), orderBy('createdAt', 'asc'), limit(30))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        postId,
        authorId: String(data.authorId),
        authorLabel: String(data.authorLabel || 'Dreamer'),
        content: String(data.content || ''),
        createdAtLabel: 'Tersimpan',
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addPostCommentInFirestore(
  postId: string,
  authorId: string,
  authorLabel: string,
  content: string
): Promise<string> {
  if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) {
    return `c-local-${Date.now()}`;
  }
  const path = `communityPosts/${postId}/comments`;
  try {
    const batch = writeBatch(db);
    const commentRef = doc(collection(db, 'communityPosts', postId, 'comments'));
    batch.set(commentRef, {
      postId,
      authorId,
      authorLabel: authorLabel.trim().slice(0, 40) || 'Dreamer',
      content: content.trim().slice(0, 600),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'communityPosts', postId), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return commentRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCommunityPostInFirestore(postId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return;
  const path = `communityPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'communityPosts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadCommunityPollFromFirestore(uid: string): Promise<CommunityPoll | null> {
  if (!db || !auth?.currentUser) return null;
  const path = 'communityPolls';
  try {
    const snap = await getDocs(query(collection(db, 'communityPolls'), orderBy('updatedAt', 'desc'), limit(1)));
    const pollDoc = snap.docs[0];
    if (!pollDoc) return null;
    const pollId = pollDoc.id;
    const data = pollDoc.data();

    let votedOptionId: 'a' | 'b' | 'c' | null = null;
    try {
      const voteSnap = await getDoc(doc(db, 'communityPolls', pollId, 'votes', uid));
      if (voteSnap.exists()) {
        const opt = voteSnap.data().optionId;
        if (opt === 'a' || opt === 'b' || opt === 'c') votedOptionId = opt;
      }
    } catch {
      votedOptionId = null;
    }

    return {
      id: pollId,
      authorId: typeof data.authorId === 'string' ? data.authorId : undefined,
      sourceLabel: typeof data.sourceLabel === 'string' ? data.sourceLabel : undefined,
      imageDataUrl: typeof data.imageDataUrl === 'string' && data.imageDataUrl ? data.imageDataUrl : undefined,
      question: String(data.question),
      options: [
        { id: 'a', label: String(data.labelA), votes: Number(data.votesA ?? 0) },
        { id: 'b', label: String(data.labelB), votes: Number(data.votesB ?? 0) },
        { id: 'c', label: String(data.labelC), votes: Number(data.votesC ?? 0) },
      ],
      votedOptionId,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createCommunityPollInFirestore(params: {
  authorId: string;
  sourceLabel: string;
  imageDataUrl?: string;
  question: string;
  labelA: string;
  labelB: string;
  labelC: string;
}): Promise<string> {
  if (!db || !auth?.currentUser) return `poll-local-${Date.now()}`;
  const path = 'communityPolls';
  try {
    const payload: Record<string, unknown> = {
      authorId: params.authorId,
      sourceLabel: params.sourceLabel.trim().slice(0, 80) || 'Jejak Pendapat Komunitas',
      question: params.question.trim().slice(0, 240),
      labelA: params.labelA.trim().slice(0, 120),
      labelB: params.labelB.trim().slice(0, 120),
      labelC: params.labelC.trim().slice(0, 120),
      votesA: 0,
      votesB: 0,
      votesC: 0,
      updatedAt: serverTimestamp(),
    };
    if (params.imageDataUrl && params.imageDataUrl.length <= 300_000) {
      payload.imageDataUrl = params.imageDataUrl;
    }
    const ref = await addDoc(collection(db, 'communityPolls'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCommunityPollInFirestore(pollId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(pollId) || pollId === 'poll-daily-1' || isLocalSeedId(pollId)) return;
  const path = `communityPolls/${pollId}`;
  try {
    await deleteDoc(doc(db, 'communityPolls', pollId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function voteCommunityPollInFirestore(
  pollId: string,
  uid: string,
  optionId: 'a' | 'b' | 'c'
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(pollId) || !isValidDocId(uid)) return;
  const path = `communityPolls/${pollId}`;
  try {
    const pollSnap = await getDoc(doc(db, 'communityPolls', pollId));
    if (!pollSnap.exists()) return;

    const batch = writeBatch(db);
    const voteRef = doc(db, 'communityPolls', pollId, 'votes', uid);
    batch.set(voteRef, {
      pollId,
      voterId: uid,
      optionId,
      createdAt: serverTimestamp(),
    });
    const fieldName = optionId === 'a' ? 'votesA' : optionId === 'b' ? 'votesB' : 'votesC';
    batch.update(doc(db, 'communityPolls', pollId), {
      [fieldName]: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// 5. Pets Adoption & Isolated Adoption Requests
// ---------------------------------------------------------------------------

export async function createPetInFirestore(pet: Omit<PetListing, 'id' | 'isFavorited' | 'isMine'>): Promise<string> {
  if (!db || !auth?.currentUser) return `pet-local-${Date.now()}`;
  const path = 'pets';
  try {
    const payload: Record<string, unknown> = {
      ownerId: pet.ownerId,
      name: pet.name.trim().slice(0, 60) || 'Milo',
      gender: pet.gender,
      meta: pet.meta.trim().slice(0, 120) || 'Kucing · Sehat',
      location: pet.location.trim().slice(0, 80) || 'Jakarta',
      feeLabel: pet.feeLabel.trim().slice(0, 40) || 'Rp200.000',
      description: pet.description.trim().slice(0, 600) || 'Siap diadopsi.',
      status: 'Tersedia',
      imageKey: pet.imageKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (pet.category) {
      payload.category = pet.category;
    }
    if (pet.imageDataUrl && pet.imageDataUrl.length <= 300_000) {
      payload.imageDataUrl = pet.imageDataUrl;
    }
    const ref = await addDoc(collection(db, 'pets'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePetInFirestore(
  petId: string,
  updates: Partial<
    Pick<
      PetListing,
      'name' | 'category' | 'gender' | 'meta' | 'location' | 'feeLabel' | 'description' | 'status' | 'imageKey' | 'imageDataUrl'
    >
  >
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(petId) || isLocalSeedId(petId)) return;
  const path = `pets/${petId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 60);
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.gender !== undefined) payload.gender = updates.gender === 'female' ? 'female' : 'male';
    if (updates.meta !== undefined) payload.meta = updates.meta.trim().slice(0, 120);
    if (updates.location !== undefined) payload.location = updates.location.trim().slice(0, 80);
    if (updates.feeLabel !== undefined) payload.feeLabel = updates.feeLabel.trim().slice(0, 40);
    if (updates.description !== undefined) payload.description = updates.description.trim().slice(0, 600);
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.imageKey !== undefined) payload.imageKey = updates.imageKey;
    if (updates.imageDataUrl !== undefined) {
      payload.imageDataUrl = updates.imageDataUrl
        ? updates.imageDataUrl.slice(0, 300_000)
        : deleteField();
    }
    await updateDoc(doc(db, 'pets', petId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePetInFirestore(petId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(petId) || isLocalSeedId(petId)) return;
  const path = `pets/${petId}`;
  try {
    await deleteDoc(doc(db, 'pets', petId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function submitAdoptionRequestInFirestore(
  petId: string,
  petName: string,
  applicantId: string,
  applicantName: string,
  contact: string,
  qrisProofDataUrl?: string
): Promise<string> {
  if (!db || !auth?.currentUser || !isValidDocId(petId) || isLocalSeedId(petId)) {
    return `req-local-${Date.now()}`;
  }
  const path = `pets/${petId}/adoptionRequests`;
  try {
    const safeContact = contact.trim().slice(0, 40);
    const payload: Record<string, unknown> = {
      petId,
      petName: petName.trim().slice(0, 60) || 'Hewan',
      applicantId,
      applicantName: applicantName.trim().slice(0, 80) || 'Dreamer',
      contact: safeContact.length >= 4 ? safeContact : '08120000',
      status: 'Menunggu',
      paymentStatus: qrisProofDataUrl ? 'Menunggu Verifikasi' : 'Belum Bayar',
      createdAt: serverTimestamp(),
    };
    if (qrisProofDataUrl && qrisProofDataUrl.length <= 300_000) {
      payload.qrisProofDataUrl = qrisProofDataUrl;
    }
    const ref = await addDoc(collection(db, 'pets', petId, 'adoptionRequests'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function loadAdoptionRequestsForPets(
  pets: PetListing[],
  uid: string,
  isAdmin: boolean
): Promise<AdoptionRequest[]> {
  const firestore = db;
  if (!firestore || !auth?.currentUser) return [];
  const targetPets = (isAdmin ? pets.slice(0, 15) : pets.filter((p) => p.ownerId === uid).slice(0, 10)).filter(
    (p) => !isLocalSeedId(p.id)
  );
  if (targetPets.length === 0) return [];

  const perPetResults = await Promise.all(
    targetPets.map(async (pet) => {
      try {
        const snap = await getDocs(query(collection(firestore, 'pets', pet.id, 'adoptionRequests'), limit(20)));
        return snap.docs.map((d): AdoptionRequest => {
          const data = d.data();
          return {
            id: d.id,
            petId: String(data.petId),
            petName: String(data.petName || pet.name),
            applicantId: String(data.applicantId),
            applicantName: String(data.applicantName || 'Dreamer'),
            contact: String(data.contact || ''),
            status: (data.status as AdoptionRequest['status']) || 'Menunggu',
            qrisProofDataUrl:
              typeof data.qrisProofDataUrl === 'string' && data.qrisProofDataUrl
                ? data.qrisProofDataUrl
                : undefined,
            paymentStatus:
              data.paymentStatus === 'Terverifikasi' ||
              data.paymentStatus === 'Menunggu Verifikasi' ||
              data.paymentStatus === 'Belum Bayar'
                ? data.paymentStatus
                : undefined,
            createdAtLabel: 'Baru saja',
          };
        });
      } catch {
        return [] as AdoptionRequest[];
      }
    })
  );

  return perPetResults.flat();
}

export async function updateAdoptionRequestStatusInFirestore(
  petId: string,
  requestId: string,
  status: AdoptionRequest['status'],
  paymentStatus?: AdoptionRequest['paymentStatus']
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(petId) || !isValidDocId(requestId) || isLocalSeedId(petId)) return;
  const path = `pets/${petId}/adoptionRequests/${requestId}`;
  try {
    const payload: Record<string, unknown> = { status };
    if (paymentStatus) {
      payload.paymentStatus = paymentStatus;
    } else if (status === 'Disetujui') {
      payload.paymentStatus = 'Terverifikasi';
    }
    await updateDoc(doc(db, 'pets', petId, 'adoptionRequests', requestId), payload);
    if (status === 'Disetujui') {
      await updateDoc(doc(db, 'pets', petId), {
        status: 'Diadopsi',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 6. Podcasts & Real-Time Live Chat
// ---------------------------------------------------------------------------

export async function createPodcastInFirestore(
  pod: Omit<PodcastBroadcast, 'id' | 'isMine' | 'isReminded'>
): Promise<string> {
  if (!db || !auth?.currentUser) return `pod-local-${Date.now()}`;
  const path = 'podcasts';
  try {
    const payload: Record<string, unknown> = {
      hostId: pod.hostId,
      hostName: pod.hostName.trim().slice(0, 60) || 'Dreamer',
      title: pod.title.trim().slice(0, 140),
      category: pod.category.trim().slice(0, 40),
      durationLabel: pod.durationLabel.trim().slice(0, 30),
      scheduleLabel: pod.scheduleLabel.trim().slice(0, 60),
      listenersCount: pod.listenersCount,
      isLive: pod.isLive,
      imageKey: pod.imageKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (pod.theme && pod.theme.trim()) {
      payload.theme = pod.theme.trim().slice(0, 60);
    }
    if (typeof pod.maxGuests === 'number') {
      payload.maxGuests = Math.max(0, Math.min(5, Math.round(pod.maxGuests)));
    }
    if (typeof pod.allowGuestRequests === 'boolean') {
      payload.allowGuestRequests = pod.allowGuestRequests;
    }
    if (Array.isArray(pod.invitedGuests) && pod.invitedGuests.length > 0) {
      payload.invitedGuests = pod.invitedGuests
        .map((g) => g.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 8);
    }
    if (pod.linkedPlaylistId && isValidDocId(pod.linkedPlaylistId)) {
      payload.linkedPlaylistId = pod.linkedPlaylistId;
    }
    const ref = await addDoc(collection(db, 'podcasts'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function togglePodcastLiveInFirestore(podcastId: string, isLive: boolean): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return;
  const path = `podcasts/${podcastId}`;
  try {
    await updateDoc(doc(db, 'podcasts', podcastId), {
      isLive,
      scheduleLabel: isLive ? 'Sedang Mengudara' : 'Rekaman Komunitas',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updatePodcastSettingsInFirestore(
  podcastId: string,
  updates: {
    title?: string;
    theme?: string;
    maxGuests?: number;
    allowGuestRequests?: boolean;
    invitedGuests?: string[];
    linkedPlaylistId?: string;
  }
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return;
  const path = `podcasts/${podcastId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.title === 'string' && updates.title.trim()) {
      payload.title = updates.title.trim().slice(0, 140);
    }
    if (typeof updates.theme === 'string' && updates.theme.trim()) {
      payload.theme = updates.theme.trim().slice(0, 60);
    }
    if (typeof updates.maxGuests === 'number') {
      payload.maxGuests = Math.max(0, Math.min(5, Math.round(updates.maxGuests)));
    }
    if (typeof updates.allowGuestRequests === 'boolean') {
      payload.allowGuestRequests = updates.allowGuestRequests;
    }
    if (Array.isArray(updates.invitedGuests)) {
      payload.invitedGuests = updates.invitedGuests
        .map((g) => g.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 8);
    }
    if (updates.linkedPlaylistId && isValidDocId(updates.linkedPlaylistId)) {
      payload.linkedPlaylistId = updates.linkedPlaylistId;
    }
    await updateDoc(doc(db, 'podcasts', podcastId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePodcastInFirestore(podcastId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return;
  const path = `podcasts/${podcastId}`;
  try {
    await deleteDoc(doc(db, 'podcasts', podcastId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeToPodcasts(
  uid: string,
  onPodcasts: (items: PodcastBroadcast[]) => void
): Unsubscribe {
  if (!db || !auth?.currentUser) {
    return () => {};
  }
  const path = 'podcasts';
  const q = query(collection(db, 'podcasts'), orderBy('createdAt', 'desc'), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const items: PodcastBroadcast[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          hostId: String(data.hostId),
          hostName: String(data.hostName || 'Dreamer'),
          title: String(data.title || 'Siaran Lunea'),
          theme: typeof data.theme === 'string' ? data.theme : undefined,
          category: String(data.category || 'Komunitas'),
          durationLabel: String(data.durationLabel || '30 mnt'),
          scheduleLabel: String(data.scheduleLabel || 'Terjadwal'),
          listenersCount: Number(data.listenersCount ?? 0),
          isLive: Boolean(data.isLive),
          isMine: data.hostId === uid,
          maxGuests: typeof data.maxGuests === 'number' ? Math.max(0, Math.min(5, data.maxGuests)) : 3,
          allowGuestRequests: data.allowGuestRequests !== false,
          invitedGuests: Array.isArray(data.invitedGuests)
            ? data.invitedGuests.map((g: unknown) => String(g))
            : [],
          linkedPlaylistId: typeof data.linkedPlaylistId === 'string' ? data.linkedPlaylistId : undefined,
          imageKey: (data.imageKey as PodcastBroadcast['imageKey']) || 'studio',
        };
      });
      onPodcasts(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeToPodcastMessages(
  podcastId: string,
  onMessages: (msgs: PodcastMessage[]) => void
): Unsubscribe {
  if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) {
    return () => {};
  }
  const path = `podcasts/${podcastId}/messages`;
  const q = query(collection(db, 'podcasts', podcastId, 'messages'), orderBy('createdAt', 'asc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const msgs: PodcastMessage[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          podcastId: String(data.podcastId),
          authorId: String(data.authorId),
          authorName: String(data.authorName || 'Dreamer'),
          avatarId: (data.avatarId as AvatarId) || 'cat',
          text: String(data.text || ''),
          isHeart: Boolean(data.isHeart),
        };
      });
      onMessages(msgs);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function sendPodcastMessageInFirestore(msg: Omit<PodcastMessage, 'id'>): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(msg.podcastId) || isLocalSeedId(msg.podcastId)) return;
  const path = `podcasts/${msg.podcastId}/messages`;
  try {
    await addDoc(collection(db, 'podcasts', msg.podcastId, 'messages'), {
      podcastId: msg.podcastId,
      authorId: msg.authorId,
      authorName: msg.authorName.trim().slice(0, 60) || 'Dreamer',
      avatarId: msg.avatarId,
      text: msg.text.trim().slice(0, 300),
      isHeart: msg.isHeart,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeToPodcastJoinRequests(
  podcastId: string,
  uid: string,
  isHostOrAdmin: boolean,
  onRequests: (requests: PodcastJoinRequest[]) => void,
  hostIdForRoom?: string
): Unsubscribe {
  if (!db || !auth?.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) {
    return () => {};
  }
  const path = `podcasts/${podcastId}/joinRequests`;
  const colRef = collection(db, 'podcasts', podcastId, 'joinRequests');

  const mapDoc = (d: { id: string; data: () => Record<string, unknown> }): PodcastJoinRequest => {
    const data = d.data();
    const createdAtMs = (data.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() || Date.now();
    return {
      id: d.id,
      podcastId: String(data.podcastId || podcastId),
      hostId: String(data.hostId || ''),
      requesterId: String(data.requesterId || ''),
      requesterName: String(data.requesterName || 'Pendengar'),
      avatarId: (data.avatarId as AvatarId) || 'cat',
      note: typeof data.note === 'string' ? data.note : undefined,
      status: (data.status as PodcastJoinRequestStatus) || 'Menunggu',
      createdAtLabel: new Date(createdAtMs).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  };

  const isTrueHost = !hostIdForRoom || hostIdForRoom === uid;
  if (isHostOrAdmin) {
    const q = isTrueHost ? query(colRef, where('hostId', '==', uid), limit(30)) : query(colRef, limit(30));
    return onSnapshot(
      q,
      (snap) => {
        onRequests(snap.docs.map((d) => mapDoc(d)));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
  }

  let mineItems: PodcastJoinRequest[] = [];
  let approvedItems: PodcastJoinRequest[] = [];
  const emitMerged = () => {
    const byId = new Map<string, PodcastJoinRequest>();
    mineItems.forEach((item) => byId.set(item.id, item));
    approvedItems.forEach((item) => byId.set(item.id, item));
    onRequests(Array.from(byId.values()));
  };

  const unsubMine = onSnapshot(
    query(colRef, where('requesterId', '==', uid), limit(5)),
    (snap) => {
      mineItems = snap.docs.map((d) => mapDoc(d));
      emitMerged();
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );

  const unsubApproved = onSnapshot(
    query(colRef, where('status', '==', 'Disetujui'), limit(15)),
    (snap) => {
      approvedItems = snap.docs.map((d) => mapDoc(d));
      emitMerged();
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );

  return () => {
    unsubMine();
    unsubApproved();
  };
}

export async function submitPodcastJoinRequestInFirestore(params: {
  podcastId: string;
  hostId: string;
  requesterId: string;
  requesterName: string;
  avatarId: AvatarId;
  note?: string;
}): Promise<string> {
  if (!db || !auth?.currentUser || !isValidDocId(params.podcastId) || isLocalSeedId(params.podcastId)) {
    return `pjr-local-${Date.now()}`;
  }
  const path = `podcasts/${params.podcastId}/joinRequests`;
  try {
    const payload: Record<string, unknown> = {
      podcastId: params.podcastId,
      hostId: params.hostId,
      requesterId: params.requesterId,
      requesterName: params.requesterName.trim().slice(0, 60) || 'Pendengar',
      avatarId: params.avatarId,
      status: 'Menunggu',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.note && params.note.trim()) {
      payload.note = params.note.trim().slice(0, 160);
    }
    const ref = await addDoc(collection(db, 'podcasts', params.podcastId, 'joinRequests'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePodcastJoinRequestStatusInFirestore(
  podcastId: string,
  requestId: string,
  status: 'Disetujui' | 'Ditolak' | 'Selesai'
): Promise<void> {
  if (
    !db ||
    !auth?.currentUser ||
    !isValidDocId(podcastId) ||
    !isValidDocId(requestId) ||
    isLocalSeedId(podcastId) ||
    requestId.startsWith('pjr-')
  ) {
    return;
  }
  const path = `podcasts/${podcastId}/joinRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'podcasts', podcastId, 'joinRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cancelPodcastJoinRequestInFirestore(
  podcastId: string,
  requestId: string
): Promise<void> {
  if (
    !db ||
    !auth?.currentUser ||
    !isValidDocId(podcastId) ||
    !isValidDocId(requestId) ||
    isLocalSeedId(podcastId) ||
    requestId.startsWith('pjr-')
  ) {
    return;
  }
  const path = `podcasts/${podcastId}/joinRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'podcasts', podcastId, 'joinRequests', requestId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 7. Karaoke Playlists
// ---------------------------------------------------------------------------

export async function loadKaraokePlaylistsFromFirestore(uid: string): Promise<KaraokePlaylist[]> {
  if (!db || !auth?.currentUser) return [];
  const path = 'karaokePlaylists';
  try {
    const [mineSnap, pubSnap] = await Promise.all([
      getDocs(query(collection(db, 'karaokePlaylists'), where('ownerId', '==', uid), limit(20))),
      getDocs(query(collection(db, 'karaokePlaylists'), where('visibility', '==', 'publik'), limit(20))),
    ]);
    const mapDoc = (d: (typeof mineSnap.docs)[number]): KaraokePlaylist => {
      const data = d.data();
      const youtubeUrl = typeof data.youtubeUrl === 'string' ? data.youtubeUrl : undefined;
      const youtubeVideoId = typeof data.youtubeVideoId === 'string' ? data.youtubeVideoId : undefined;
      return {
        id: d.id,
        ownerId: String(data.ownerId),
        ownerLabel: typeof data.ownerLabel === 'string' ? data.ownerLabel : undefined,
        name: String(data.name),
        songsCountLabel: String(data.songsCountLabel),
        visibility: data.visibility === 'publik' ? 'publik' : 'saya',
        imageKey: (data.imageKey as KaraokePlaylist['imageKey']) || 'stage',
        youtubeUrl,
        youtubeVideoId,
        durationSec: 210,
        sampleLyrics: youtubeVideoId
          ? [
              `Memutar lagu YouTube untuk ${String(data.name)}...`,
              'Nyanyikan dengan mikrofonmu sesuai irama video...',
              'Rekam suaramu kapan saja di Lunea Karaoke Room.',
            ]
          : [
              'Bernyanyi pelan untuk menenangkan hati...',
              'Biarkan melodi membawa ketenangan baru...',
              'Kamu aman di ruang hangat Lunea.',
            ],
      };
    };
    const byId = new Map<string, KaraokePlaylist>();
    mineSnap.docs.forEach((d) => byId.set(d.id, mapDoc(d)));
    pubSnap.docs.forEach((d) => {
      if (!byId.has(d.id)) byId.set(d.id, mapDoc(d));
    });
    return Array.from(byId.values());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createKaraokePlaylistInFirestore(
  pl: Omit<KaraokePlaylist, 'id' | 'sampleLyrics' | 'durationSec'>
): Promise<string> {
  if (!db || !auth?.currentUser) return `kar-local-${Date.now()}`;
  const path = 'karaokePlaylists';
  try {
    const docPayload: Record<string, unknown> = {
      ownerId: pl.ownerId,
      name: pl.name.trim().slice(0, 100),
      songsCountLabel: pl.songsCountLabel.trim().slice(0, 40),
      visibility: pl.visibility,
      imageKey: pl.imageKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (pl.ownerLabel) {
      docPayload.ownerLabel = pl.ownerLabel.trim().slice(0, 40);
    }
    if (pl.youtubeUrl && pl.youtubeVideoId) {
      docPayload.youtubeUrl = pl.youtubeUrl.trim().slice(0, 300);
      docPayload.youtubeVideoId = pl.youtubeVideoId.trim().slice(0, 64);
    }
    const ref = await addDoc(collection(db, 'karaokePlaylists'), docPayload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleKaraokePlaylistVisibilityInFirestore(
  playlistId: string,
  visibility: 'saya' | 'publik'
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(playlistId) || isLocalSeedId(playlistId)) return;
  const path = `karaokePlaylists/${playlistId}`;
  try {
    await updateDoc(doc(db, 'karaokePlaylists', playlistId), {
      visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteKaraokePlaylistInFirestore(playlistId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(playlistId) || isLocalSeedId(playlistId)) return;
  const path = `karaokePlaylists/${playlistId}`;
  try {
    await deleteDoc(doc(db, 'karaokePlaylists', playlistId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 7b. Karaoke Duet Rooms & 1-on-1 Duet Requests
// ---------------------------------------------------------------------------

export async function createKaraokeRoomInFirestore(
  room: Omit<KaraokeRoom, 'id' | 'isMine'>
): Promise<string> {
  if (!db || !auth?.currentUser) return `kar-room-local-${Date.now()}`;
  const path = 'karaokeRooms';
  try {
    const payload: Record<string, unknown> = {
      hostId: room.hostId,
      hostName: room.hostName.trim().slice(0, 60) || 'Dreamer',
      hostAvatarId: room.hostAvatarId,
      title: room.title.trim().slice(0, 120) || 'Room Karaoke Lunea',
      songTitle: room.songTitle.trim().slice(0, 120) || 'Lagu Pilihan',
      privacyMode: room.privacyMode === 'private' ? 'private' : 'public',
      allowDuetRequests: room.allowDuetRequests !== false,
      maxDuetGuests: 1,
      isActive: room.isActive !== false,
      listenersCount: Math.max(0, Math.round(room.listenersCount || 1)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (room.playlistId && isValidDocId(room.playlistId)) {
      payload.playlistId = room.playlistId;
    }
    if (room.invitedPartnerName && room.invitedPartnerName.trim()) {
      payload.invitedPartnerName = room.invitedPartnerName.trim().slice(0, 40);
    }
    const ref = await addDoc(collection(db, 'karaokeRooms'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateKaraokeRoomSettingsInFirestore(
  roomId: string,
  updates: Partial<
    Pick<
      KaraokeRoom,
      | 'title'
      | 'songTitle'
      | 'playlistId'
      | 'privacyMode'
      | 'allowDuetRequests'
      | 'invitedPartnerName'
      | 'isActive'
      | 'listenersCount'
      | 'activePartnerId'
      | 'activePartnerName'
    >
  >
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(roomId) || isLocalSeedId(roomId)) return;
  const path = `karaokeRooms/${roomId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.title === 'string' && updates.title.trim()) {
      payload.title = updates.title.trim().slice(0, 120);
    }
    if (typeof updates.songTitle === 'string' && updates.songTitle.trim()) {
      payload.songTitle = updates.songTitle.trim().slice(0, 120);
    }
    if (updates.playlistId && isValidDocId(updates.playlistId)) {
      payload.playlistId = updates.playlistId;
    }
    if (updates.privacyMode === 'public' || updates.privacyMode === 'private') {
      payload.privacyMode = updates.privacyMode;
    }
    if (typeof updates.allowDuetRequests === 'boolean') {
      payload.allowDuetRequests = updates.allowDuetRequests;
    }
    if (updates.invitedPartnerName !== undefined) {
      payload.invitedPartnerName = updates.invitedPartnerName.trim().slice(0, 40);
    }
    if (typeof updates.isActive === 'boolean') {
      payload.isActive = updates.isActive;
    }
    if (typeof updates.listenersCount === 'number') {
      payload.listenersCount = Math.max(0, Math.round(updates.listenersCount));
    }
    if (updates.activePartnerId !== undefined) {
      payload.activePartnerId = isValidDocId(updates.activePartnerId) ? updates.activePartnerId : '';
    }
    if (updates.activePartnerName !== undefined) {
      payload.activePartnerName = updates.activePartnerName.trim().slice(0, 60);
    }
    await updateDoc(doc(db, 'karaokeRooms', roomId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteKaraokeRoomInFirestore(roomId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(roomId) || isLocalSeedId(roomId)) return;
  const path = `karaokeRooms/${roomId}`;
  try {
    await deleteDoc(doc(db, 'karaokeRooms', roomId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeToKaraokeRooms(
  uid: string,
  onRooms: (rooms: KaraokeRoom[]) => void
): Unsubscribe {
  if (!db || !auth?.currentUser) {
    return () => {};
  }
  const path = 'karaokeRooms';
  const mapDoc = (d: { id: string; data: () => Record<string, unknown> }): KaraokeRoom => {
    const data = d.data();
    return {
      id: d.id,
      hostId: String(data.hostId || ''),
      hostName: String(data.hostName || 'Dreamer'),
      hostAvatarId: (data.hostAvatarId as AvatarId) || 'cat',
      title: String(data.title || 'Room Karaoke Lunea'),
      songTitle: String(data.songTitle || 'Lagu Pilihan'),
      playlistId: typeof data.playlistId === 'string' ? data.playlistId : undefined,
      privacyMode: data.privacyMode === 'private' ? 'private' : 'public',
      allowDuetRequests: data.allowDuetRequests !== false,
      invitedPartnerName:
        typeof data.invitedPartnerName === 'string' && data.invitedPartnerName
          ? data.invitedPartnerName
          : undefined,
      maxDuetGuests: 1,
      isActive: data.isActive !== false,
      listenersCount: Number(data.listenersCount ?? 1),
      activePartnerId:
        typeof data.activePartnerId === 'string' && data.activePartnerId ? data.activePartnerId : undefined,
      activePartnerName:
        typeof data.activePartnerName === 'string' && data.activePartnerName ? data.activePartnerName : undefined,
      isMine: data.hostId === uid,
    };
  };

  let publicItems: KaraokeRoom[] = [];
  let mineItems: KaraokeRoom[] = [];
  const emitMerged = () => {
    const byId = new Map<string, KaraokeRoom>();
    mineItems.forEach((r) => byId.set(r.id, r));
    publicItems.forEach((r) => {
      if (!byId.has(r.id)) byId.set(r.id, r);
    });
    onRooms(Array.from(byId.values()));
  };

  const unsubPub = onSnapshot(
    query(collection(db, 'karaokeRooms'), where('privacyMode', '==', 'public'), limit(25)),
    (snap) => {
      publicItems = snap.docs.map((d) => mapDoc(d));
      emitMerged();
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );

  const unsubMine = onSnapshot(
    query(collection(db, 'karaokeRooms'), where('hostId', '==', uid), limit(15)),
    (snap) => {
      mineItems = snap.docs.map((d) => mapDoc(d));
      emitMerged();
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );

  return () => {
    unsubPub();
    unsubMine();
  };
}

export function subscribeToKaraokeDuetRequests(
  roomId: string,
  uid: string,
  isHostOrAdmin: boolean,
  onRequests: (requests: KaraokeDuetRequest[]) => void,
  hostIdForRoom?: string
): Unsubscribe {
  if (!db || !auth?.currentUser || !isValidDocId(roomId) || isLocalSeedId(roomId)) {
    return () => {};
  }
  const path = `karaokeRooms/${roomId}/duetRequests`;
  const colRef = collection(db, 'karaokeRooms', roomId, 'duetRequests');

  const mapDoc = (d: { id: string; data: () => Record<string, unknown> }): KaraokeDuetRequest => {
    const data = d.data();
    const createdAtMs = (data.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() || Date.now();
    return {
      id: d.id,
      roomId: String(data.roomId || roomId),
      hostId: String(data.hostId || ''),
      requesterId: String(data.requesterId || ''),
      requesterName: String(data.requesterName || 'Pendengar'),
      avatarId: (data.avatarId as AvatarId) || 'cat',
      note: typeof data.note === 'string' ? data.note : undefined,
      status: (data.status as KaraokeDuetRequestStatus) || 'Menunggu',
      createdAtLabel: new Date(createdAtMs).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  };

  const isTrueHost = !hostIdForRoom || hostIdForRoom === uid;
  if (isHostOrAdmin) {
    const q = isTrueHost ? query(colRef, where('hostId', '==', uid), limit(25)) : query(colRef, limit(25));
    return onSnapshot(
      q,
      (snap) => {
        onRequests(snap.docs.map((d) => mapDoc(d)));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
  }

  let mineItems: KaraokeDuetRequest[] = [];
  let approvedItems: KaraokeDuetRequest[] = [];
  const emitMerged = () => {
    const byId = new Map<string, KaraokeDuetRequest>();
    mineItems.forEach((item) => byId.set(item.id, item));
    approvedItems.forEach((item) => byId.set(item.id, item));
    onRequests(Array.from(byId.values()));
  };

  const unsubMine = onSnapshot(
    query(colRef, where('requesterId', '==', uid), limit(5)),
    (snap) => {
      mineItems = snap.docs.map((d) => mapDoc(d));
      emitMerged();
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );

  const unsubApproved = onSnapshot(
    query(colRef, where('status', '==', 'Disetujui'), limit(5)),
    (snap) => {
      approvedItems = snap.docs.map((d) => mapDoc(d));
      emitMerged();
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );

  return () => {
    unsubMine();
    unsubApproved();
  };
}

export async function submitKaraokeDuetRequestInFirestore(params: {
  roomId: string;
  hostId: string;
  requesterId: string;
  requesterName: string;
  avatarId: AvatarId;
  note?: string;
}): Promise<string> {
  if (!db || !auth?.currentUser || !isValidDocId(params.roomId) || isLocalSeedId(params.roomId)) {
    return `kdr-${Date.now()}`;
  }
  const path = `karaokeRooms/${params.roomId}/duetRequests`;
  try {
    const payload: Record<string, unknown> = {
      roomId: params.roomId,
      hostId: params.hostId,
      requesterId: params.requesterId,
      requesterName: params.requesterName.trim().slice(0, 60) || 'Pendengar',
      avatarId: params.avatarId,
      status: 'Menunggu',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.note && params.note.trim()) {
      payload.note = params.note.trim().slice(0, 160);
    }
    const ref = await addDoc(collection(db, 'karaokeRooms', params.roomId, 'duetRequests'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateKaraokeDuetRequestStatusInFirestore(
  roomId: string,
  requestId: string,
  status: 'Disetujui' | 'Ditolak' | 'Selesai'
): Promise<void> {
  if (
    !db ||
    !auth?.currentUser ||
    !isValidDocId(roomId) ||
    !isValidDocId(requestId) ||
    isLocalSeedId(roomId) ||
    requestId.startsWith('kdr-')
  ) {
    return;
  }
  const path = `karaokeRooms/${roomId}/duetRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'karaokeRooms', roomId, 'duetRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cancelKaraokeDuetRequestInFirestore(
  roomId: string,
  requestId: string
): Promise<void> {
  if (
    !db ||
    !auth?.currentUser ||
    !isValidDocId(roomId) ||
    !isValidDocId(requestId) ||
    isLocalSeedId(roomId) ||
    requestId.startsWith('kdr-')
  ) {
    return;
  }
  const path = `karaokeRooms/${roomId}/duetRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'karaokeRooms', roomId, 'duetRequests', requestId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 8. Moderation Reports & Global App Settings
// ---------------------------------------------------------------------------

export async function createReportInFirestore(
  reporterId: string,
  targetType: string,
  reason: string
): Promise<string> {
  if (!db || !auth?.currentUser) return `rep-local-${Date.now()}`;
  const path = 'reports';
  try {
    const ref = await addDoc(collection(db, 'reports'), {
      reporterId,
      targetType: targetType.trim().slice(0, 40) || 'Konten Komunitas',
      reason: reason.trim().slice(0, 400) || 'Perlu peninjauan moderator.',
      status: 'Menunggu',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateReportStatusInFirestore(
  reportId: string,
  status: ModerationReport['status']
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(reportId) || isLocalSeedId(reportId)) return;
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveAdoptionSettingsInFirestore(settings: AdoptionSettings): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = 'appSettings/adoption';
  try {
    const payload: Record<string, unknown> = {
      adminFeeLabel: settings.adminFeeLabel.trim().slice(0, 40),
      waiveDowry: Boolean(settings.waiveDowry),
      updatedAt: serverTimestamp(),
    };
    if (settings.adminQrisImageDataUrl && settings.adminQrisImageDataUrl.length <= 300_000) {
      payload.adminQrisImageDataUrl = settings.adminQrisImageDataUrl;
    }
    await setDoc(doc(db, 'appSettings', 'adoption'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

const CHRISTMAS_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function saveChristmasSettingsInFirestore(
  settings: ChristmasThemeSettings
): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = 'appSettings/christmas';
  try {
    const cleanStart =
      settings.startDate && CHRISTMAS_DATE_RE.test(settings.startDate.trim())
        ? settings.startDate.trim()
        : '';
    const cleanEnd =
      settings.endDate && CHRISTMAS_DATE_RE.test(settings.endDate.trim())
        ? settings.endDate.trim()
        : '';
    const effectStyle: ChristmasEffectStyle =
      settings.effectStyle === 'snowfall' ||
      settings.effectStyle === 'twinkle_lights' ||
      settings.effectStyle === 'festive_complete'
        ? settings.effectStyle
        : 'festive_complete';
    const intensity: ChristmasIntensity =
      settings.intensity === 'subtle' ||
      settings.intensity === 'moderate' ||
      settings.intensity === 'merry'
        ? settings.intensity
        : 'moderate';

    const payload = {
      enabled: Boolean(settings.enabled),
      effectStyle,
      intensity,
      showFestiveBanner: Boolean(settings.showFestiveBanner),
      headlineText:
        settings.headlineText.trim().slice(0, 100) || 'Damai & Hangatnya Natal Bersama Lunea',
      subtextText:
        settings.subtextText.trim().slice(0, 220) ||
        'Semoga musim liburan ini membawa ketenangan, kehangatan, dan harapan baru untukmu.',
      showPineGarland: Boolean(settings.showPineGarland),
      showSantaSleigh: Boolean(settings.showSantaSleigh),
      startDate: cleanStart,
      endDate: cleanEnd,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'appSettings', 'christmas'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveMapSettingsInFirestore(settings: MapSettings): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = 'appSettings/map';
  try {
    const validTiles = new Set<OpenSourceMapTileStyle>([
      'osm',
      'carto_voyager',
      'carto_dark',
      'opentopo',
      'cyclosm',
    ]);
    const tileStyle: OpenSourceMapTileStyle = validTiles.has(settings.tileStyle)
      ? settings.tileStyle
      : 'carto_voyager';
    const lat = Number.isFinite(settings.defaultCenterLat)
      ? Math.max(-85, Math.min(85, settings.defaultCenterLat))
      : -6.2088;
    const lng = Number.isFinite(settings.defaultCenterLng)
      ? Math.max(-180, Math.min(180, settings.defaultCenterLng))
      : 106.8456;
    const zoom = Number.isFinite(settings.defaultZoom)
      ? Math.max(4, Math.min(18, Math.round(settings.defaultZoom)))
      : 13;

    const defaultTravelMode =
      settings.defaultTravelMode === 'motorcycle' ||
      settings.defaultTravelMode === 'bike' ||
      settings.defaultTravelMode === 'foot'
        ? settings.defaultTravelMode
        : 'car';

    await setDoc(doc(db, 'appSettings', 'map'), {
      enabled: Boolean(settings.enabled),
      enableDrivingNavigation: Boolean(settings.enableDrivingNavigation),
      allowPublicFavorites: Boolean(settings.allowPublicFavorites),
      tileStyle,
      defaultTravelMode,
      defaultCenterLat: lat,
      defaultCenterLng: lng,
      defaultZoom: zoom,
      showSpeedometer: Boolean(settings.showSpeedometer),
      voiceGuidanceEnabled: Boolean(settings.voiceGuidanceEnabled),
      moderationNotice:
        settings.moderationNotice.trim().slice(0, 220) ||
        'Bagikan hanya lokasi publik yang ramah, aman, dan bermanfaat untuk sesama sahabat Lunea.',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveEloraPodcastSettingsInFirestore(
  settings: EloraPodcastSettings
): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = 'appSettings/eloraPodcast';
  try {
    const clean = sanitizeEloraPodcastSettings(settings);
    await setDoc(doc(db, 'appSettings', 'eloraPodcast'), {
      enabled: clean.enabled,
      hostDisplayName: clean.hostDisplayName,
      timezone: clean.timezone,
      defaultDurationMinutes: clean.defaultDurationMinutes,
      defaultMaxGuests: clean.defaultMaxGuests,
      autoAcceptGuests: clean.autoAcceptGuests,
      autoReplyChat: clean.autoReplyChat,
      autoSpeakVoice: clean.autoSpeakVoice,
      voiceName: clean.voiceName,
      welcomeGreeting: clean.welcomeGreeting,
      slots: clean.slots,
      manualOverrideLive: Boolean(clean.manualOverrideLive),
      manualOverrideStartedAtMs: clean.manualOverrideStartedAtMs || 0,
      manualOverrideEndsAtMs: clean.manualOverrideEndsAtMs || 0,
      activeManualTitle: clean.activeManualTitle || '',
      activeManualTheme: clean.activeManualTheme || '',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createFavoriteLocationInFirestore(
  loc: Omit<FavoriteLocationPost, 'id' | 'likesCount' | 'isLiked' | 'isMine' | 'createdAtLabel'>
): Promise<string> {
  if (!db || !auth?.currentUser || !isValidDocId(loc.authorId)) {
    return `fav-loc-local-${Date.now()}`;
  }
  const path = 'favoriteLocations';
  try {
    const payload: Record<string, unknown> = {
      authorId: loc.authorId,
      authorName: loc.authorName.trim().slice(0, 60) || 'Sahabat Lunea',
      title: loc.title.trim().slice(0, 90) || 'Lokasi Favorit',
      category: loc.category,
      description: loc.description.trim().slice(0, 320) || 'Lokasi favorit di Peta Lunea.',
      address: loc.address.trim().slice(0, 220) || `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`,
      lat: Math.max(-85, Math.min(85, Number(loc.lat))),
      lng: Math.max(-180, Math.min(180, Number(loc.lng))),
      likesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (loc.imageDataUrl && loc.imageDataUrl.length <= 300_000) {
      payload.imageDataUrl = loc.imageDataUrl;
    }
    const ref = await addDoc(collection(db, 'favoriteLocations'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleFavoriteLocationLikeInFirestore(
  locationId: string,
  delta: 1 | -1
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(locationId) || isLocalSeedId(locationId)) return;
  const path = `favoriteLocations/${locationId}`;
  try {
    await updateDoc(doc(db, 'favoriteLocations', locationId), {
      likesCount: increment(delta),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteFavoriteLocationInFirestore(locationId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(locationId) || isLocalSeedId(locationId)) return;
  const path = `favoriteLocations/${locationId}`;
  try {
    await deleteDoc(doc(db, 'favoriteLocations', locationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 8b. Petshop Products, Store Settings & Orders
// ---------------------------------------------------------------------------

export async function createPetshopProductInFirestore(
  product: Omit<PetshopProduct, 'id'>
): Promise<string> {
  if (!db || !auth?.currentUser) return `shop-local-${Date.now()}`;
  const path = 'petshopProducts';
  try {
    const payload: Record<string, unknown> = {
      name: product.name.trim().slice(0, 100) || 'Produk Petshop',
      category: product.category,
      petCategory: product.petCategory,
      priceIdr: Math.max(0, Math.min(100_000_000, Math.round(product.priceIdr))),
      stock: Math.max(0, Math.min(100_000, Math.round(product.stock))),
      unitLabel: product.unitLabel.trim().slice(0, 40) || '1 pcs',
      description: product.description.trim().slice(0, 600) || 'Kebutuhan hewan peliharaan.',
      status: product.status === 'Habis' || product.stock <= 0 ? 'Habis' : 'Tersedia',
      imageKey: product.imageKey,
      isFeatured: Boolean(product.isFeatured),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (product.imageDataUrl && product.imageDataUrl.length <= 300_000) {
      payload.imageDataUrl = product.imageDataUrl;
    }
    const ref = await addDoc(collection(db, 'petshopProducts'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePetshopProductInFirestore(
  productId: string,
  updates: Partial<Omit<PetshopProduct, 'id'>>
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(productId) || isLocalSeedId(productId)) return;
  const path = `petshopProducts/${productId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 100);
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.petCategory !== undefined) payload.petCategory = updates.petCategory;
    if (updates.priceIdr !== undefined) {
      payload.priceIdr = Math.max(0, Math.min(100_000_000, Math.round(updates.priceIdr)));
    }
    if (updates.stock !== undefined) {
      payload.stock = Math.max(0, Math.min(100_000, Math.round(updates.stock)));
    }
    if (updates.unitLabel !== undefined) payload.unitLabel = updates.unitLabel.trim().slice(0, 40);
    if (updates.description !== undefined) payload.description = updates.description.trim().slice(0, 600);
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.imageKey !== undefined) payload.imageKey = updates.imageKey;
    if (updates.isFeatured !== undefined) payload.isFeatured = Boolean(updates.isFeatured);
    if (updates.imageDataUrl !== undefined) {
      payload.imageDataUrl = updates.imageDataUrl.slice(0, 300_000);
    }
    await updateDoc(doc(db, 'petshopProducts', productId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePetshopProductInFirestore(productId: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(productId) || isLocalSeedId(productId)) return;
  const path = `petshopProducts/${productId}`;
  try {
    await deleteDoc(doc(db, 'petshopProducts', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function savePetshopSettingsInFirestore(settings: PetshopSettings): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = 'appSettings/petshop';
  try {
    const payload: Record<string, unknown> = {
      storeName: settings.storeName.trim().slice(0, 60) || 'Lunea Petshop',
      isOpen: Boolean(settings.isOpen),
      promoBanner: settings.promoBanner.trim().slice(0, 200) || 'Belanja nyaman untuk sahabat berbulu.',
      shippingFeeIdr: Math.max(0, Math.min(1_000_000, Math.round(settings.shippingFeeIdr))),
      freeShippingMinIdr: Math.max(0, Math.min(100_000_000, Math.round(settings.freeShippingMinIdr))),
      handlingFeeIdr: Math.max(0, Math.min(1_000_000, Math.round(settings.handlingFeeIdr))),
      updatedAt: serverTimestamp(),
    };
    if (settings.adminQrisImageDataUrl && settings.adminQrisImageDataUrl.length <= 300_000) {
      payload.adminQrisImageDataUrl = settings.adminQrisImageDataUrl;
    }
    if (settings.vendorQrisImageDataUrl && settings.vendorQrisImageDataUrl.length <= 300_000) {
      payload.vendorQrisImageDataUrl = settings.vendorQrisImageDataUrl;
    }
    await setDoc(doc(db, 'appSettings', 'petshop'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createPetshopOrderInFirestore(
  order: Omit<PetshopOrder, 'id' | 'createdAtLabel'>
): Promise<string> {
  if (!db || !auth?.currentUser) return `order-local-${Date.now()}`;
  const path = 'petshopOrders';
  try {
    const payload: Record<string, unknown> = {
      buyerId: order.buyerId,
      buyerName: order.buyerName.trim().slice(0, 80) || 'Dreamer',
      contact: order.contact.trim().slice(0, 40),
      shippingAddress: order.shippingAddress.trim().slice(0, 300),
      itemsSummary: order.itemsSummary.trim().slice(0, 600),
      totalItemsCount: Math.max(1, Math.min(1000, Math.round(order.totalItemsCount))),
      subtotalIdr: Math.max(0, Math.min(100_000_000, Math.round(order.subtotalIdr))),
      shippingFeeIdr: Math.max(0, Math.min(1_000_000, Math.round(order.shippingFeeIdr))),
      handlingFeeIdr: Math.max(0, Math.min(1_000_000, Math.round(order.handlingFeeIdr))),
      totalIdr: Math.max(0, Math.min(100_000_000, Math.round(order.totalIdr))),
      status: 'Menunggu',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (order.note && order.note.trim()) {
      payload.note = order.note.trim().slice(0, 200);
    }
    if (order.paymentMethod) {
      payload.paymentMethod = order.paymentMethod;
    }
    if (order.qrisProofDataUrl && order.qrisProofDataUrl.length <= 300_000) {
      payload.qrisProofDataUrl = order.qrisProofDataUrl;
    }
    if (order.paymentStatus) {
      payload.paymentStatus = order.paymentStatus;
    }
    if (order.sourceChannel) {
      payload.sourceChannel = order.sourceChannel;
    }
    const ref = await addDoc(collection(db, 'petshopOrders'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePetshopOrderStatusInFirestore(
  orderId: string,
  status: PetshopOrderStatus,
  paymentStatus?: PetshopOrder['paymentStatus']
): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(orderId) || isLocalSeedId(orderId)) return;
  const path = `petshopOrders/${orderId}`;
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (paymentStatus) {
      payload.paymentStatus = paymentStatus;
    }
    await updateDoc(doc(db, 'petshopOrders', orderId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 9. Admin Explicit One-Click Starter Database Seeding (<= 10 docs)
// ---------------------------------------------------------------------------

export async function seedStarterDatabaseInFirestore(adminUid: string, adminName: string): Promise<void> {
  if (!db || !auth?.currentUser || !isValidDocId(adminUid)) {
    throw new Error('Silakan masuk sebagai Admin dengan Google terlebih dahulu.');
  }
  const path = 'seedBatch';
  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'appSettings', 'adoption'), {
      adminFeeLabel: 'Rp 10.000',
      waiveDowry: true,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'communityPolls', 'poll-daily-1'), {
      question: 'Hal kecil apa yang paling membantumu merasa lebih tenang minggu ini?',
      labelA: 'Menulis diary sebelum tidur',
      labelB: 'Mendengarkan podcast atau musik lembut',
      labelC: 'Berjalan sebentar dan menghirup udara pagi',
      votesA: 148,
      votesB: 112,
      votesC: 94,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'communityPosts', 'post-curhat-1'), {
      authorId: adminUid,
      authorLabel: 'Anonim',
      content: 'Kadang aku merasa lelah menghadapi ekspektasi orang lain...',
      imageKey: 'none',
      likesCount: 0,
      commentsCount: 0,
      isChallengeFeatured: false,
      pointsReward: 10,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'communityPosts', 'post-challenge-1'), {
      authorId: adminUid,
      authorLabel: 'Anonim',
      content: 'Aku merasa gagal... Apa yang harus aku lakukan?',
      imageKey: 'lake',
      likesCount: 0,
      commentsCount: 0,
      isChallengeFeatured: true,
      pointsReward: 15,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'pets', 'pet-milo-1'), {
      ownerId: adminUid,
      name: 'Milo',
      gender: 'male',
      meta: 'Kucing · 2 bulan · Sehat',
      location: 'Depok',
      feeLabel: 'Rp250.000',
      description: 'Anak kucing lucu, aktif dan penuh kasih, siap menjadi teman hidupmu.',
      status: 'Tersedia',
      imageKey: 'milo',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'pets', 'pet-luna-1'), {
      ownerId: adminUid,
      name: 'Luna',
      gender: 'female',
      meta: 'Kucing · 5 bulan · Vaksin',
      location: 'Bandung',
      feeLabel: 'Rp200.000',
      description: 'Kucing lembut yang suka duduk di dekat jendela dan menemani waktu membaca.',
      status: 'Tersedia',
      imageKey: 'cat',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'podcasts', 'pod-malam-tenang'), {
      hostId: adminUid,
      hostName: 'Kak Nara',
      title: 'Malam Tenang: Berdamai dengan Diri',
      category: 'Self-Care',
      durationLabel: '24 mnt',
      scheduleLabel: 'Sedang Mengudara',
      listenersCount: 142,
      isLive: true,
      imageKey: 'studio',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'podcasts', 'pod-jadwal-napas'), {
      hostId: adminUid,
      hostName: 'Kak Nara & Elora',
      title: 'Sesi Curhat & Napas Sadar',
      category: 'Jadwal',
      durationLabel: '45 mnt',
      scheduleLabel: 'Hari Ini · 20:00 WIB',
      listenersCount: 0,
      isLive: false,
      imageKey: 'elora',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'karaokePlaylists', 'kar-hits-lunea'), {
      ownerId: adminUid,
      name: 'Lagu Penenang Lunea',
      songsCountLabel: '35 lagu · Komunitas',
      visibility: 'publik',
      imageKey: 'stage',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'reports', 'rep-initial-1'), {
      reporterId: adminUid,
      targetType: 'Komentar Komunitas',
      reason: `Laporan contoh oleh ${adminName.slice(0, 30)} untuk verifikasi moderasi.`,
      status: 'Menunggu',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
