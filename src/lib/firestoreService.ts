import {
  addDoc,
  collection,
  deleteDoc,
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
import type {
  AdminUserEntry,
  AdoptionRequest,
  AdoptionSettings,
  AvatarId,
  CommunityPoll,
  CommunityPost,
  DiaryEntry,
  EloraMessage,
  KaraokePlaylist,
  ModerationReport,
  PetListing,
  PodcastBroadcast,
  PodcastMessage,
  PostComment,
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
    id.startsWith('rep-1') ||
    id.startsWith('rep-2') ||
    id.includes('-local-')
  );
}

// ---------------------------------------------------------------------------
// 1. User Profile, Private Preferences & Admin User List
// ---------------------------------------------------------------------------

export async function ensureUserProfileInFirestore(
  uid: string,
  email: string | null,
  overrides?: Partial<Pick<UserProfile, 'username' | 'displayName' | 'bio' | 'avatarId'>>
): Promise<UserProfile> {
  if (!auth.currentUser || !isValidDocId(uid)) {
    throw new Error('User belum terautentikasi.');
  }

  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  const isBootstrappedAdmin = Boolean(
    email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && auth.currentUser.emailVerified
  );

  try {
    const snap = await getDoc(ref);
    let notifDaily = true;
    let notifCommunity = true;
    try {
      const privSnap = await getDoc(privateRef);
      if (privSnap.exists()) {
        const priv = privSnap.data();
        notifDaily = priv.notificationsEnabled !== false;
        notifCommunity = priv.communityNotificationsEnabled !== false;
      }
    } catch {
      // Ignore optional private read issues
    }

    if (snap.exists()) {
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
          email,
          isCloudSynced: true,
          notifDaily,
          notifCommunity,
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
        email,
        isCloudSynced: true,
        notifDaily,
        notifCommunity,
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
      email: (email || '').slice(0, 160),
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
      email,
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
  updates: Partial<Pick<UserProfile, 'username' | 'displayName' | 'bio' | 'avatarId' | 'kindnessPoints' | 'postsCount'>>
): Promise<void> {
  if (!auth.currentUser || !isValidDocId(uid)) return;
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.username !== undefined) payload.username = sanitizeUsername(updates.username);
    if (updates.displayName !== undefined) payload.displayName = updates.displayName.trim().slice(0, 60) || 'Dreamer';
    if (updates.bio !== undefined) payload.bio = updates.bio.trim().slice(0, 200);
    if (updates.avatarId !== undefined) payload.avatarId = updates.avatarId;
    if (updates.kindnessPoints !== undefined) payload.kindnessPoints = Math.max(0, Math.min(1000000, updates.kindnessPoints));
    if (updates.postsCount !== undefined) payload.postsCount = Math.max(0, updates.postsCount);
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserNotificationPrefsInFirestore(
  uid: string,
  notificationsEnabled: boolean,
  communityNotificationsEnabled: boolean
): Promise<void> {
  if (!auth.currentUser || !isValidDocId(uid)) return;
  const path = `users/${uid}/private/info`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'private', 'info'),
      {
        uid,
        email: (auth.currentUser.email || '').slice(0, 160),
        notificationsEnabled: Boolean(notificationsEnabled),
        communityNotificationsEnabled: Boolean(communityNotificationsEnabled),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadAdminUsersFromFirestore(): Promise<AdminUserEntry[]> {
  if (!auth.currentUser) return [];
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(30)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        displayName: String(data.displayName || 'Dreamer'),
        username: String(data.username || 'dreamer'),
        points: Number(data.kindnessPoints ?? 0),
        status: data.role === 'admin' ? 'Admin' : 'Aktif',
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
  if (!auth.currentUser || !isValidDocId(uid)) return [];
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
  if (!auth.currentUser || !isValidDocId(uid)) return `elora-local-${Date.now()}`;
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

// ---------------------------------------------------------------------------
// 3. Diaries (Personal & Public)
// ---------------------------------------------------------------------------

export async function loadUserAndPublicDiariesFromFirestore(uid: string): Promise<DiaryEntry[]> {
  if (!auth.currentUser) return [];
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
        visibility: data.visibility === 'publik' ? 'publik' : 'pribadi',
        isFavorite: Boolean(data.isFavorite),
        imageKey: (data.imageKey as DiaryEntry['imageKey']) || 'none',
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
  const path = 'diaries';
  try {
    const docRef = await addDoc(collection(db, 'diaries'), {
      authorId: entry.authorId,
      authorName: entry.authorName.trim().slice(0, 60) || 'Dreamer',
      title: entry.title.trim().slice(0, 200) || 'Catatan Baru',
      content: entry.content.trim().slice(0, 2000),
      visibility: entry.visibility,
      isFavorite: Boolean(entry.isFavorite),
      imageKey: entry.imageKey,
      dateLabel: entry.dateLabel.slice(0, 32),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateDiaryInFirestore(
  diaryId: string,
  updates: { title: string; content: string; visibility: 'pribadi' | 'publik' }
): Promise<void> {
  if (!auth.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
  const path = `diaries/${diaryId}`;
  try {
    await updateDoc(doc(db, 'diaries', diaryId), {
      title: updates.title.trim().slice(0, 200) || 'Catatan',
      content: updates.content.trim().slice(0, 2000) || '...',
      visibility: updates.visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function toggleDiaryFavoriteInFirestore(diaryId: string, isFavorite: boolean): Promise<void> {
  if (!auth.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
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
  if (!auth.currentUser || !isValidDocId(diaryId) || isLocalSeedId(diaryId)) return;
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
  adminUsers: AdminUserEntry[];
}> {
  if (!auth.currentUser) {
    return {
      posts: [],
      poll: null,
      pets: [],
      adoptionRequests: [],
      podcasts: [],
      playlists: [],
      reports: [],
      settings: null,
      adminUsers: [],
    };
  }

  try {
    const postsSnap = await getDocs(query(collection(db, 'communityPosts'), orderBy('createdAt', 'desc'), limit(20)));
    const posts: CommunityPost[] = await Promise.all(
      postsSnap.docs.map(async (d) => {
        const data = d.data();
        let comments: PostComment[] = [];
        try {
          comments = await loadPostCommentsFromFirestore(d.id);
        } catch {
          comments = [];
        }
        return {
          id: d.id,
          authorId: String(data.authorId),
          authorLabel: String(data.authorLabel || 'Anonim'),
          timeLabel: 'Tersimpan',
          content: String(data.content || ''),
          imageKey: (data.imageKey as CommunityPost['imageKey']) || 'none',
          likesCount: Number(data.likesCount ?? 0),
          commentsCount: Number(data.commentsCount ?? comments.length),
          isChallengeFeatured: Boolean(data.isChallengeFeatured),
          pointsReward: Number(data.pointsReward ?? 10),
          comments,
        };
      })
    );

    const poll = await loadCommunityPollFromFirestore(uid);

    const petsSnap = await getDocs(
      query(collection(db, 'pets'), where('status', 'in', ['Tersedia', 'Proses', 'Diadopsi']), limit(30))
    );
    const pets: PetListing[] = petsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId),
        name: String(data.name),
        gender: data.gender === 'female' ? 'female' : 'male',
        meta: String(data.meta),
        location: String(data.location),
        feeLabel: String(data.feeLabel),
        description: String(data.description),
        status: (data.status as PetListing['status']) || 'Tersedia',
        imageKey: (data.imageKey as PetListing['imageKey']) || 'cat',
        isMine: data.ownerId === uid,
      };
    });

    const adoptionRequests = await loadAdoptionRequestsForPets(pets, uid, isAdmin);

    const podcastsSnap = await getDocs(query(collection(db, 'podcasts'), orderBy('createdAt', 'desc'), limit(20)));
    const podcasts: PodcastBroadcast[] = podcastsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        hostId: String(data.hostId),
        hostName: String(data.hostName),
        title: String(data.title),
        category: String(data.category),
        durationLabel: String(data.durationLabel),
        scheduleLabel: String(data.scheduleLabel),
        listenersCount: Number(data.listenersCount ?? 0),
        isLive: Boolean(data.isLive),
        isMine: data.hostId === uid,
        imageKey: (data.imageKey as PodcastBroadcast['imageKey']) || 'studio',
      };
    });

    const playlists = await loadKaraokePlaylistsFromFirestore(uid);

    let reports: ModerationReport[] = [];
    let adminUsers: AdminUserEntry[] = [];
    if (isAdmin) {
      const [repSnap, usersList] = await Promise.all([
        getDocs(query(collection(db, 'reports'), limit(30))),
        loadAdminUsersFromFirestore(),
      ]);
      reports = repSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          reporterId: String(data.reporterId),
          targetType: String(data.targetType),
          reason: String(data.reason),
          status: (data.status as ModerationReport['status']) || 'Menunggu',
          createdAtLabel: 'Tersimpan',
        };
      });
      adminUsers = usersList;
    }

    let settings: AdoptionSettings | null = null;
    try {
      const settingsSnap = await getDoc(doc(db, 'appSettings', 'adoption'));
      if (settingsSnap.exists()) {
        const s = settingsSnap.data();
        settings = {
          adminFeeLabel: String(s.adminFeeLabel || 'Rp 10.000'),
          waiveDowry: Boolean(s.waiveDowry),
        };
      }
    } catch {
      settings = null;
    }

    return {
      posts,
      poll,
      pets,
      adoptionRequests,
      podcasts,
      playlists,
      reports,
      settings,
      adminUsers,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'community');
  }
}

export async function createCommunityPostInFirestore(
  authorId: string,
  authorLabel: string,
  content: string
): Promise<string> {
  const path = 'communityPosts';
  try {
    const ref = await addDoc(collection(db, 'communityPosts'), {
      authorId,
      authorLabel: authorLabel.trim().slice(0, 40) || 'Anonim',
      content: content.trim().slice(0, 1000),
      imageKey: 'none',
      likesCount: 0,
      commentsCount: 0,
      isChallengeFeatured: false,
      pointsReward: 10,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function togglePostLikeInFirestore(postId: string, delta: 1 | -1): Promise<void> {
  if (!auth.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return;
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
  if (!auth.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return [];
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
  if (!auth.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) {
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
  if (!auth.currentUser || !isValidDocId(postId) || isLocalSeedId(postId)) return;
  const path = `communityPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'communityPosts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadCommunityPollFromFirestore(uid: string): Promise<CommunityPoll | null> {
  if (!auth.currentUser) return null;
  const pollId = 'poll-daily-1';
  const path = `communityPolls/${pollId}`;
  try {
    const pollSnap = await getDoc(doc(db, 'communityPolls', pollId));
    if (!pollSnap.exists()) return null;
    const data = pollSnap.data();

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

export async function voteCommunityPollInFirestore(
  pollId: string,
  uid: string,
  optionId: 'a' | 'b' | 'c'
): Promise<void> {
  if (!auth.currentUser || !isValidDocId(pollId) || !isValidDocId(uid)) return;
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
  const path = 'pets';
  try {
    const ref = await addDoc(collection(db, 'pets'), {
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
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePetInFirestore(
  petId: string,
  updates: Partial<Pick<PetListing, 'name' | 'meta' | 'location' | 'feeLabel' | 'description' | 'status'>>
): Promise<void> {
  if (!auth.currentUser || !isValidDocId(petId) || isLocalSeedId(petId)) return;
  const path = `pets/${petId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 60);
    if (updates.meta !== undefined) payload.meta = updates.meta.trim().slice(0, 120);
    if (updates.location !== undefined) payload.location = updates.location.trim().slice(0, 80);
    if (updates.feeLabel !== undefined) payload.feeLabel = updates.feeLabel.trim().slice(0, 40);
    if (updates.description !== undefined) payload.description = updates.description.trim().slice(0, 600);
    if (updates.status !== undefined) payload.status = updates.status;
    await updateDoc(doc(db, 'pets', petId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePetInFirestore(petId: string): Promise<void> {
  if (!auth.currentUser || !isValidDocId(petId) || isLocalSeedId(petId)) return;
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
  contact: string
): Promise<string> {
  if (!auth.currentUser || !isValidDocId(petId) || isLocalSeedId(petId)) {
    return `req-local-${Date.now()}`;
  }
  const path = `pets/${petId}/adoptionRequests`;
  try {
    const safeContact = contact.trim().slice(0, 40);
    const ref = await addDoc(collection(db, 'pets', petId, 'adoptionRequests'), {
      petId,
      petName: petName.trim().slice(0, 60) || 'Hewan',
      applicantId,
      applicantName: applicantName.trim().slice(0, 80) || 'Dreamer',
      contact: safeContact.length >= 4 ? safeContact : '08120000',
      status: 'Menunggu',
      createdAt: serverTimestamp(),
    });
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
  if (!auth.currentUser) return [];
  const targetPets = isAdmin ? pets.slice(0, 15) : pets.filter((p) => p.ownerId === uid).slice(0, 10);
  const all: AdoptionRequest[] = [];
  for (const pet of targetPets) {
    if (isLocalSeedId(pet.id)) continue;
    try {
      const snap = await getDocs(query(collection(db, 'pets', pet.id, 'adoptionRequests'), limit(20)));
      snap.docs.forEach((d) => {
        const data = d.data();
        all.push({
          id: d.id,
          petId: String(data.petId),
          petName: String(data.petName || pet.name),
          applicantId: String(data.applicantId),
          applicantName: String(data.applicantName || 'Dreamer'),
          contact: String(data.contact || ''),
          status: (data.status as AdoptionRequest['status']) || 'Menunggu',
          createdAtLabel: 'Baru saja',
        });
      });
    } catch {
      // Skip pets where current user isn't owner/admin
    }
  }
  return all;
}

export async function updateAdoptionRequestStatusInFirestore(
  petId: string,
  requestId: string,
  status: AdoptionRequest['status']
): Promise<void> {
  if (!auth.currentUser || !isValidDocId(petId) || !isValidDocId(requestId) || isLocalSeedId(petId)) return;
  const path = `pets/${petId}/adoptionRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'pets', petId, 'adoptionRequests', requestId), { status });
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
  const path = 'podcasts';
  try {
    const ref = await addDoc(collection(db, 'podcasts'), {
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
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function togglePodcastLiveInFirestore(podcastId: string, isLive: boolean): Promise<void> {
  if (!auth.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return;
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

export async function deletePodcastInFirestore(podcastId: string): Promise<void> {
  if (!auth.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) return;
  const path = `podcasts/${podcastId}`;
  try {
    await deleteDoc(doc(db, 'podcasts', podcastId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeToPodcastMessages(
  podcastId: string,
  onMessages: (msgs: PodcastMessage[]) => void
): Unsubscribe {
  if (!auth.currentUser || !isValidDocId(podcastId) || isLocalSeedId(podcastId)) {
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
  if (!auth.currentUser || !isValidDocId(msg.podcastId) || isLocalSeedId(msg.podcastId)) return;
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

// ---------------------------------------------------------------------------
// 7. Karaoke Playlists
// ---------------------------------------------------------------------------

export async function loadKaraokePlaylistsFromFirestore(uid: string): Promise<KaraokePlaylist[]> {
  if (!auth.currentUser) return [];
  const path = 'karaokePlaylists';
  try {
    const [mineSnap, pubSnap] = await Promise.all([
      getDocs(query(collection(db, 'karaokePlaylists'), where('ownerId', '==', uid), limit(20))),
      getDocs(query(collection(db, 'karaokePlaylists'), where('visibility', '==', 'publik'), limit(20))),
    ]);
    const mapDoc = (d: (typeof mineSnap.docs)[number]): KaraokePlaylist => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId),
        name: String(data.name),
        songsCountLabel: String(data.songsCountLabel),
        visibility: data.visibility === 'publik' ? 'publik' : 'saya',
        imageKey: (data.imageKey as KaraokePlaylist['imageKey']) || 'stage',
        durationSec: 210,
        sampleLyrics: [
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
  const path = 'karaokePlaylists';
  try {
    const ref = await addDoc(collection(db, 'karaokePlaylists'), {
      ownerId: pl.ownerId,
      name: pl.name.trim().slice(0, 100),
      songsCountLabel: pl.songsCountLabel.trim().slice(0, 40),
      visibility: pl.visibility,
      imageKey: pl.imageKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleKaraokePlaylistVisibilityInFirestore(
  playlistId: string,
  visibility: 'saya' | 'publik'
): Promise<void> {
  if (!auth.currentUser || !isValidDocId(playlistId) || isLocalSeedId(playlistId)) return;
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
  if (!auth.currentUser || !isValidDocId(playlistId) || isLocalSeedId(playlistId)) return;
  const path = `karaokePlaylists/${playlistId}`;
  try {
    await deleteDoc(doc(db, 'karaokePlaylists', playlistId));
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
  if (!auth.currentUser) return `rep-local-${Date.now()}`;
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
  if (!auth.currentUser || !isValidDocId(reportId) || isLocalSeedId(reportId)) return;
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
  if (!auth.currentUser) return;
  const path = 'appSettings/adoption';
  try {
    await setDoc(doc(db, 'appSettings', 'adoption'), {
      adminFeeLabel: settings.adminFeeLabel.trim().slice(0, 40),
      waiveDowry: Boolean(settings.waiveDowry),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// 9. Admin Explicit One-Click Starter Database Seeding (<= 10 docs)
// ---------------------------------------------------------------------------

export async function seedStarterDatabaseInFirestore(adminUid: string, adminName: string): Promise<void> {
  if (!auth.currentUser || !isValidDocId(adminUid)) {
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
