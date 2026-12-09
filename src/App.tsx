/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { DesktopSidebar } from './components/DesktopSidebar';
import {
  ADMIN_USER_LIST,
  INITIAL_ADOPTION_SETTINGS,
  INITIAL_DIARIES,
  INITIAL_KARAOKE_PLAYLISTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PETS,
  INITIAL_PODCAST_MESSAGES,
  INITIAL_PODCASTS,
  INITIAL_POLL,
  INITIAL_POSTS,
  INITIAL_REPORTS,
} from './data/luneaAssets';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  signInWithGoogle,
  signOutFirebase,
  testConnection,
} from './lib/firebase';
import {
  addPostCommentInFirestore,
  createCommunityPostInFirestore,
  createDiaryInFirestore,
  createKaraokePlaylistInFirestore,
  createPetInFirestore,
  createPodcastInFirestore,
  createReportInFirestore,
  deleteCommunityPostInFirestore,
  deleteDiaryInFirestore,
  deleteKaraokePlaylistInFirestore,
  deletePetInFirestore,
  deletePodcastInFirestore,
  ensureUserProfileInFirestore,
  loadCommunityDataFromFirestore,
  loadEloraMessagesFromFirestore,
  loadPostCommentsFromFirestore,
  loadUserAndPublicDiariesFromFirestore,
  sanitizeUsername,
  saveAdoptionSettingsInFirestore,
  saveEloraMessageInFirestore,
  seedStarterDatabaseInFirestore,
  sendPodcastMessageInFirestore,
  submitAdoptionRequestInFirestore,
  subscribeToPodcastMessages,
  toggleDiaryFavoriteInFirestore,
  toggleKaraokePlaylistVisibilityInFirestore,
  togglePodcastLiveInFirestore,
  togglePostLikeInFirestore,
  updateAdoptionRequestStatusInFirestore,
  updateDiaryInFirestore,
  updatePetInFirestore,
  updateReportStatusInFirestore,
  updateUserNotificationPrefsInFirestore,
  updateUserProfileInFirestore,
  voteCommunityPollInFirestore,
} from './lib/firestoreService';
import { AdminScreen } from './screens/AdminScreen';
import { BerandaScreen } from './screens/BerandaScreen';
import { DiaryScreen } from './screens/DiaryScreen';
import { EloraScreen } from './screens/EloraScreen';
import { KaraokeScreen } from './screens/KaraokeScreen';
import { PetsScreen } from './screens/PetsScreen';
import { PodcastScreen } from './screens/PodcastScreen';
import { ProfilScreen } from './screens/ProfilScreen';
import { RegisterScreen } from './screens/RegisterScreen';
import { TantanganScreen } from './screens/TantanganScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import type {
  AdminUserEntry,
  AdoptionRequest,
  AdoptionSettings,
  AppNotification,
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
  ScreenId,
  UserProfile,
} from './types/lunea';

const STORAGE_KEY = 'lunea_app_state_v1';
const THEME_STORAGE_KEY = 'lunea_dark_mode_v1';

const DEFAULT_USER: UserProfile = {
  uid: 'local-dreamer',
  username: 'dreamer123',
  displayName: 'Dreamer',
  bio: 'Terus melangkah...',
  avatarId: 'cat',
  kindnessPoints: 145,
  postsCount: 24,
  followersCount: 428,
  followingCount: 392,
  role: 'user',
  email: null,
  isCloudSynced: false,
  notifDaily: true,
  notifCommunity: true,
};

const INITIAL_ELORA_GREETING: EloraMessage = {
  id: 'elora-welcome-1',
  role: 'model',
  text: 'Hai! Aku Elora. Bagaimana perasaanmu hari ini? Ceritakan apa saja yang sedang ada di pikiranmu, aku di sini untuk mendengarkan tanpa menghakimi.',
  timeLabel: 'Sekarang',
};

function mergeById<T extends { id: string }>(primary: T[], fallback: T[]): T[] {
  const seen = new Set(primary.map((item) => item.id));
  return [...primary, ...fallback.filter((item) => !seen.has(item.id))];
}

function nowTimeLabel(): string {
  const now = new Date();
  return now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

interface PersistedLocalSnapshot {
  isSignedInLocally: boolean;
  currentScreen: ScreenId;
  user: UserProfile;
  diaries: DiaryEntry[];
  posts: CommunityPost[];
  poll: CommunityPoll;
  pets: PetListing[];
  adoptionRequests: AdoptionRequest[];
  podcasts: PodcastBroadcast[];
  podcastMessages: PodcastMessage[];
  playlists: KaraokePlaylist[];
  reports: ModerationReport[];
  adoptionSettings: AdoptionSettings;
  notifications: AppNotification[];
  eloraMessages: EloraMessage[];
}

function loadLocalSnapshot(): Partial<PersistedLocalSnapshot> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedLocalSnapshot>;
  } catch {
    return {};
  }
}

export default function App() {
  const initialSnapshot = useMemo(() => loadLocalSnapshot(), []);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [currentScreen, setCurrentScreen] = useState<ScreenId>(() =>
    initialSnapshot.isSignedInLocally && initialSnapshot.currentScreen
      ? initialSnapshot.currentScreen
      : 'welcome'
  );
  const [tantanganTab, setTantanganTab] = useState<'tantangan' | 'polling'>('tantangan');
  const [isSignedInLocally, setIsSignedInLocally] = useState<boolean>(
    Boolean(initialSnapshot.isSignedInLocally)
  );
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [user, setUser] = useState<UserProfile>(() => initialSnapshot.user || DEFAULT_USER);
  const [diaries, setDiaries] = useState<DiaryEntry[]>(
    () => initialSnapshot.diaries || INITIAL_DIARIES
  );
  const [posts, setPosts] = useState<CommunityPost[]>(
    () => initialSnapshot.posts || INITIAL_POSTS
  );
  const [poll, setPoll] = useState<CommunityPoll>(() => initialSnapshot.poll || INITIAL_POLL);
  const [pets, setPets] = useState<PetListing[]>(() => initialSnapshot.pets || INITIAL_PETS);
  const [adoptionRequests, setAdoptionRequests] = useState<AdoptionRequest[]>(
    () => initialSnapshot.adoptionRequests || []
  );
  const [podcasts, setPodcasts] = useState<PodcastBroadcast[]>(
    () => initialSnapshot.podcasts || INITIAL_PODCASTS
  );
  const [activePodcastId, setActivePodcastId] = useState<string>(
    () => (initialSnapshot.podcasts || INITIAL_PODCASTS)[0]?.id || 'pod-seed-1'
  );
  const [podcastMessages, setPodcastMessages] = useState<PodcastMessage[]>(
    () => initialSnapshot.podcastMessages || INITIAL_PODCAST_MESSAGES
  );
  const [playlists, setPlaylists] = useState<KaraokePlaylist[]>(
    () => initialSnapshot.playlists || INITIAL_KARAOKE_PLAYLISTS
  );
  const [reports, setReports] = useState<ModerationReport[]>(
    () => initialSnapshot.reports || INITIAL_REPORTS
  );
  const [adminUsers, setAdminUsers] = useState<AdminUserEntry[]>(ADMIN_USER_LIST);
  const [adoptionSettings, setAdoptionSettings] = useState<AdoptionSettings>(
    () => initialSnapshot.adoptionSettings || INITIAL_ADOPTION_SETTINGS
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(
    () => initialSnapshot.notifications || INITIAL_NOTIFICATIONS
  );

  const [eloraMessages, setEloraMessages] = useState<EloraMessage[]>(
    () => initialSnapshot.eloraMessages || [INITIAL_ELORA_GREETING]
  );
  const [eloraSending, setEloraSending] = useState(false);
  const [eloraError, setEloraError] = useState<string | null>(null);

  const pendingRegistrationRef = useRef<{
    username?: string;
    displayName?: string;
    avatarId?: AvatarId;
  } | null>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, String(isDark));
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  // Persist local session snapshot
  useEffect(() => {
    try {
      const snapshot: PersistedLocalSnapshot = {
        isSignedInLocally,
        currentScreen,
        user,
        diaries,
        posts,
        poll,
        pets,
        adoptionRequests,
        podcasts,
        podcastMessages,
        playlists,
        reports,
        adoptionSettings,
        notifications,
        eloraMessages: eloraMessages.slice(-40),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage errors
    }
  }, [
    isSignedInLocally,
    currentScreen,
    user,
    diaries,
    posts,
    poll,
    pets,
    adoptionRequests,
    podcasts,
    podcastMessages,
    playlists,
    reports,
    adoptionSettings,
    notifications,
    eloraMessages,
  ]);

  const hydrateCloudWorkspace = useCallback(async (uid: string, isAdminUser: boolean) => {
    const [cloudDiaries, cloudElora, communityData] = await Promise.all([
      loadUserAndPublicDiariesFromFirestore(uid),
      loadEloraMessagesFromFirestore(uid),
      loadCommunityDataFromFirestore(uid, isAdminUser),
    ]);

    if (cloudDiaries.length > 0) {
      setDiaries((prev) => mergeById(cloudDiaries, prev));
    }
    if (cloudElora.length > 0) {
      setEloraMessages([INITIAL_ELORA_GREETING, ...cloudElora]);
    }
    if (communityData.posts.length > 0) {
      setPosts((prev) => mergeById(communityData.posts, prev));
    }
    if (communityData.poll) {
      setPoll(communityData.poll);
    }
    if (communityData.pets.length > 0) {
      setPets((prev) => mergeById(communityData.pets, prev));
    }
    if (communityData.adoptionRequests.length > 0) {
      setAdoptionRequests((prev) => mergeById(communityData.adoptionRequests, prev));
    }
    if (communityData.podcasts.length > 0) {
      setPodcasts((prev) => mergeById(communityData.podcasts, prev));
      setActivePodcastId(communityData.podcasts[0].id);
    }
    if (communityData.playlists.length > 0) {
      setPlaylists((prev) => mergeById(communityData.playlists, prev));
    }
    if (communityData.reports.length > 0) {
      setReports((prev) => mergeById(communityData.reports, prev));
    }
    if (communityData.adminUsers.length > 0) {
      setAdminUsers(communityData.adminUsers);
    }
    if (communityData.settings) {
      setAdoptionSettings(communityData.settings);
    }
  }, []);

  // Verify Firestore connection once on startup + listen to Auth readiness gate
  useEffect(() => {
    void testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        return;
      }

      try {
        const overrides = pendingRegistrationRef.current || undefined;
        pendingRegistrationRef.current = null;

        const profile = await ensureUserProfileInFirestore(
          firebaseUser.uid,
          firebaseUser.email,
          overrides
        );

        const isAdminUser =
          profile.role === 'admin' ||
          Boolean(
            firebaseUser.email &&
              firebaseUser.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
              firebaseUser.emailVerified
          );

        const resolvedProfile: UserProfile = {
          ...profile,
          role: isAdminUser ? 'admin' : profile.role,
          isCloudSynced: true,
        };
        setUser(resolvedProfile);
        setIsSignedInLocally(true);

        await hydrateCloudWorkspace(firebaseUser.uid, isAdminUser);

        setCurrentScreen((prev) =>
          prev === 'welcome' || prev === 'register' ? 'beranda' : prev
        );
      } catch (err) {
        console.error('Auth hydration error:', err);
      }
    });

    return () => unsubscribe();
  }, [hydrateCloudWorkspace]);

  // Real-time podcast live chat listener when active room is a Firestore document
  useEffect(() => {
    if (currentScreen !== 'podcast' || !user.isCloudSynced || !activePodcastId) return;
    const unsub = subscribeToPodcastMessages(activePodcastId, (cloudMsgs) => {
      if (cloudMsgs.length === 0) return;
      setPodcastMessages((prev) => {
        const others = prev.filter((m) => m.podcastId !== activePodcastId);
        return [...others, ...cloudMsgs];
      });
    });
    return () => unsub();
  }, [currentScreen, user.isCloudSynced, activePodcastId]);

  const handleNavigate = (
    screen: ScreenId,
    options?: { tantanganTab?: 'tantangan' | 'polling' }
  ) => {
    if (options?.tantanganTab) {
      setTantanganTab(options.tantanganTab);
    }
    setCurrentScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
      setIsSignedInLocally(true);
      handleNavigate('beranda');
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan Google. Silakan coba lagi.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUsernameLogin = (rawUsername: string) => {
    const clean = sanitizeUsername(rawUsername);
    setAuthError(null);
    setUser((prev) => ({
      ...prev,
      username: clean,
      displayName: clean.charAt(0).toUpperCase() + clean.slice(1),
      isCloudSynced: Boolean(auth.currentUser),
    }));
    setIsSignedInLocally(true);
    handleNavigate('beranda');
  };

  const handleCompleteRegistration = async (data: {
    username: string;
    displayName: string;
    avatarId: AvatarId;
    syncGoogle: boolean;
  }) => {
    setAuthError(null);
    const cleanUsername = sanitizeUsername(data.username);

    if (data.syncGoogle) {
      setAuthLoading(true);
      pendingRegistrationRef.current = {
        username: cleanUsername,
        displayName: data.displayName,
        avatarId: data.avatarId,
      };
      try {
        await signInWithGoogle();
        setIsSignedInLocally(true);
        handleNavigate('beranda');
      } catch (err) {
        pendingRegistrationRef.current = null;
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Gagal menghubungkan akun Google. Kamu tetap bisa lanjut secara lokal.'
        );
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    setUser((prev) => ({
      ...prev,
      username: cleanUsername,
      displayName: data.displayName,
      avatarId: data.avatarId,
      isCloudSynced: false,
    }));
    setIsSignedInLocally(true);
    handleNavigate('beranda');
  };

  const handleCreatePost = async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    let id = `post-local-${Date.now()}`;
    if (auth.currentUser) {
      try {
        id = await createCommunityPostInFirestore(
          auth.currentUser.uid,
          'Anonim',
          trimmed
        );
        void updateUserProfileInFirestore(auth.currentUser.uid, {
          postsCount: user.postsCount + 1,
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newPost: CommunityPost = {
      id,
      authorId: auth.currentUser?.uid || user.uid,
      authorLabel: 'Anonim',
      timeLabel: 'Baru saja',
      content: trimmed,
      imageKey: 'none',
      likesCount: 0,
      commentsCount: 0,
      isLiked: false,
      isBookmarked: false,
      isChallengeFeatured: false,
      pointsReward: 10,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    setUser((prev) => ({ ...prev, postsCount: prev.postsCount + 1 }));
  };

  const handleDeletePost = async (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (auth.currentUser) {
      await deleteCommunityPostInFirestore(postId);
    }
  };

  const handleReportPost = async (postId: string, reason: string) => {
    const id = auth.currentUser
      ? await createReportInFirestore(auth.currentUser.uid, 'Postingan Komunitas', `${reason} (ID: ${postId})`)
      : `rep-local-${Date.now()}`;
    const newRep: ModerationReport = {
      id,
      reporterId: auth.currentUser?.uid || user.uid,
      targetType: 'Postingan Komunitas',
      reason,
      status: 'Menunggu',
      createdAtLabel: 'Baru saja',
    };
    setReports((prev) => [newRep, ...prev]);
  };

  const handleExpandComments = async (postId: string) => {
    if (!auth.currentUser) return;
    try {
      const comments = await loadPostCommentsFromFirestore(postId);
      if (comments.length > 0) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, comments: mergeById(comments, p.comments) }
              : p
          )
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleLikePost = (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    const nextLiked = target ? !target.isLiked : true;
    const delta: 1 | -1 = nextLiked ? 1 : -1;

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          isLiked: nextLiked,
          likesCount: Math.max(0, post.likesCount + delta),
        };
      })
    );

    if (auth.currentUser) {
      void togglePostLikeInFirestore(postId, delta);
    }
  };

  const handleToggleBookmarkPost = (postId: string) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, isBookmarked: !post.isBookmarked } : post
      )
    );
  };

  const handleAddComment = (postId: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const tempId = `c-${Date.now()}`;
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          commentsCount: post.commentsCount + 1,
          comments: [
            ...post.comments,
            {
              id: tempId,
              postId,
              authorId: auth.currentUser?.uid || user.uid,
              authorLabel: user.displayName || 'Dreamer',
              content: trimmed,
              createdAtLabel: 'Baru saja',
            },
          ],
        };
      })
    );

    if (auth.currentUser) {
      void addPostCommentInFirestore(
        postId,
        auth.currentUser.uid,
        user.displayName || 'Dreamer',
        trimmed
      );
    }
  };

  const handleSubmitChallengeComment = (postId: string, content: string) => {
    handleAddComment(postId, content);
    const nextPoints = user.kindnessPoints + 15;
    setUser((prev) => ({ ...prev, kindnessPoints: nextPoints }));
    if (auth.currentUser) {
      void updateUserProfileInFirestore(auth.currentUser.uid, {
        kindnessPoints: nextPoints,
      });
    }
  };

  const handleVotePoll = (optionId: 'a' | 'b' | 'c') => {
    if (poll.votedOptionId) return;
    setPoll((prev) => ({
      ...prev,
      votedOptionId: optionId,
      options: prev.options.map((opt) =>
        opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt
      ),
    }));
    const nextPoints = user.kindnessPoints + 5;
    setUser((prev) => ({ ...prev, kindnessPoints: nextPoints }));
    if (auth.currentUser) {
      void voteCommunityPollInFirestore(poll.id, auth.currentUser.uid, optionId);
      void updateUserProfileInFirestore(auth.currentUser.uid, {
        kindnessPoints: nextPoints,
      });
    }
  };

  const handleSendEloraMessage = async (text: string, mode: 'chat' | 'voice') => {
    const trimmed = text.trim();
    if (!trimmed || eloraSending) return;

    setEloraError(null);
    const timeLabel = nowTimeLabel();
    const userMsg: EloraMessage = {
      id: `elora-u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timeLabel,
    };

    const historySnapshot = eloraMessages.map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setEloraMessages((prev) => [...prev, userMsg]);
    setEloraSending(true);

    if (auth.currentUser) {
      void saveEloraMessageInFirestore(auth.currentUser.uid, 'user', trimmed, timeLabel);
    }

    try {
      const response = await fetch('/api/elora/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot,
          userName: user.displayName,
          mode,
        }),
      });
      const payload = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !payload.reply) {
        throw new Error(
          payload.error || 'Elora sedang beristirahat sejenak. Coba beberapa saat lagi.'
        );
      }

      const replyTime = nowTimeLabel();
      const modelMsg: EloraMessage = {
        id: `elora-m-${Date.now()}`,
        role: 'model',
        text: payload.reply,
        timeLabel: replyTime,
      };
      setEloraMessages((prev) => [...prev, modelMsg]);

      if (auth.currentUser) {
        void saveEloraMessageInFirestore(auth.currentUser.uid, 'model', payload.reply, replyTime);
      }
    } catch (err) {
      setEloraError(
        err instanceof Error ? err.message : 'Gagal terhubung ke Elora AI.'
      );
    } finally {
      setEloraSending(false);
    }
  };

  const handleToggleFavoriteDiary = (id: string) => {
    const target = diaries.find((d) => d.id === id);
    const nextFav = target ? !target.isFavorite : true;
    setDiaries((prev) =>
      prev.map((d) => (d.id === id ? { ...d, isFavorite: !d.isFavorite } : d))
    );
    if (auth.currentUser) {
      void toggleDiaryFavoriteInFirestore(id, nextFav);
    }
  };

  const handleCreateDiary = async (data: {
    title: string;
    content: string;
    visibility: 'pribadi' | 'publik';
  }) => {
    const dateLabel = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const imageKey: DiaryEntry['imageKey'] =
      data.visibility === 'publik' ? 'lake' : 'sunset';

    let id = `diary-local-${Date.now()}`;
    if (auth.currentUser) {
      try {
        id = await createDiaryInFirestore({
          authorId: auth.currentUser.uid,
          authorName: user.displayName,
          title: data.title,
          content: data.content,
          visibility: data.visibility,
          isFavorite: false,
          imageKey,
          dateLabel,
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newEntry: DiaryEntry = {
      id,
      authorId: auth.currentUser?.uid || user.uid,
      authorName: user.displayName,
      title: data.title,
      content: data.content,
      visibility: data.visibility,
      isFavorite: false,
      imageKey,
      dateLabel,
      createdAtMs: Date.now(),
    };
    setDiaries((prev) => [newEntry, ...prev]);
  };

  const handleUpdateDiary = async (
    id: string,
    data: { title: string; content: string; visibility: 'pribadi' | 'publik' }
  ) => {
    setDiaries((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...data } : d))
    );
    if (auth.currentUser) {
      await updateDiaryInFirestore(id, data);
    }
  };

  const handleDeleteDiary = async (id: string) => {
    setDiaries((prev) => prev.filter((d) => d.id !== id));
    if (auth.currentUser) {
      await deleteDiaryInFirestore(id);
    }
  };

  const handleAddKaraokePlaylist = async (name: string, songsCountLabel: string) => {
    let id = `kar-local-${Date.now()}`;
    if (auth.currentUser) {
      try {
        id = await createKaraokePlaylistInFirestore({
          ownerId: auth.currentUser.uid,
          name,
          songsCountLabel,
          visibility: 'saya',
          imageKey: 'stage',
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newPlaylist: KaraokePlaylist = {
      id,
      ownerId: auth.currentUser?.uid || user.uid,
      name,
      songsCountLabel,
      visibility: 'saya',
      imageKey: 'stage',
      durationSec: 210,
      sampleLyrics: [
        `Menyanyikan lagu pilihan dari ${name}...`,
        'Lepaskan beban pikiran lewat alunan nada yang hangat...',
        'Lunea selalu menjadi ruang aman untuk suaramu.',
      ],
    };
    setPlaylists((prev) => [newPlaylist, ...prev]);
  };

  const handleTogglePlaylistVisibility = async (
    playlistId: string,
    nextVis: 'saya' | 'publik'
  ) => {
    setPlaylists((prev) =>
      prev.map((pl) => (pl.id === playlistId ? { ...pl, visibility: nextVis } : pl))
    );
    if (auth.currentUser) {
      await toggleKaraokePlaylistVisibilityInFirestore(playlistId, nextVis);
    }
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
    if (auth.currentUser) {
      await deleteKaraokePlaylistInFirestore(playlistId);
    }
  };

  const handleTogglePodcastRemind = (id: string) => {
    setPodcasts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isReminded: !p.isReminded } : p))
    );
  };

  const handleCreatePodcast = async (title: string, scheduleLabel: string) => {
    let id = `pod-local-${Date.now()}`;
    if (auth.currentUser) {
      try {
        id = await createPodcastInFirestore({
          hostId: auth.currentUser.uid,
          hostName: user.displayName,
          title,
          category: 'Terjadwal',
          durationLabel: '30 mnt',
          scheduleLabel,
          listenersCount: 0,
          isLive: false,
          imageKey: 'studio',
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newPod: PodcastBroadcast = {
      id,
      hostId: auth.currentUser?.uid || user.uid,
      hostName: user.displayName,
      title,
      category: 'Terjadwal',
      durationLabel: '30 mnt',
      scheduleLabel,
      listenersCount: 0,
      isLive: false,
      isMine: true,
      isReminded: true,
      imageKey: 'studio',
    };
    setPodcasts((prev) => [newPod, ...prev]);
  };

  const handleTogglePodcastLive = async (podcastId: string, nextLive: boolean) => {
    setPodcasts((prev) =>
      prev.map((p) =>
        p.id === podcastId
          ? {
              ...p,
              isLive: nextLive,
              scheduleLabel: nextLive ? 'Sedang Mengudara' : 'Rekaman Komunitas',
            }
          : p
      )
    );
    if (auth.currentUser) {
      await togglePodcastLiveInFirestore(podcastId, nextLive);
    }
  };

  const handleDeletePodcast = async (podcastId: string) => {
    setPodcasts((prev) => prev.filter((p) => p.id !== podcastId));
    if (auth.currentUser) {
      await deletePodcastInFirestore(podcastId);
    }
  };

  const handleSendLiveMessage = async (
    podcastId: string,
    text: string,
    isHeart: boolean
  ) => {
    const newMsg: PodcastMessage = {
      id: `pm-${Date.now()}`,
      podcastId,
      authorId: auth.currentUser?.uid || user.uid,
      authorName: user.displayName,
      avatarId: user.avatarId,
      text,
      isHeart,
    };
    setPodcastMessages((prev) => [...prev, newMsg]);

    if (auth.currentUser) {
      void sendPodcastMessageInFirestore({
        podcastId,
        authorId: auth.currentUser.uid,
        authorName: user.displayName,
        avatarId: user.avatarId,
        text,
        isHeart,
      });
    }
  };

  const handleToggleFavoritePet = (petId: string) => {
    setPets((prev) =>
      prev.map((pet) =>
        pet.id === petId ? { ...pet, isFavorited: !pet.isFavorited } : pet
      )
    );
  };

  const handleSubmitAdoption = async (
    pet: PetListing,
    applicantName: string,
    contact: string
  ) => {
    let reqId = `req-local-${Date.now()}`;
    if (auth.currentUser) {
      reqId = await submitAdoptionRequestInFirestore(
        pet.id,
        pet.name,
        auth.currentUser.uid,
        applicantName,
        contact
      );
    }

    const newReq: AdoptionRequest = {
      id: reqId,
      petId: pet.id,
      petName: pet.name,
      applicantId: auth.currentUser?.uid || user.uid,
      applicantName,
      contact,
      status: 'Menunggu',
      createdAtLabel: 'Baru saja',
    };
    setAdoptionRequests((prev) => [newReq, ...prev]);
    setPets((prev) =>
      prev.map((p) => (p.id === pet.id ? { ...p, status: 'Proses' } : p))
    );
  };

  const handleUpdateAdoptionStatus = async (
    petId: string,
    requestId: string,
    status: AdoptionRequest['status']
  ) => {
    setAdoptionRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status } : r))
    );
    if (status === 'Disetujui') {
      setPets((prev) =>
        prev.map((p) => (p.id === petId ? { ...p, status: 'Diadopsi' } : p))
      );
    }
    if (auth.currentUser) {
      await updateAdoptionRequestStatusInFirestore(petId, requestId, status);
    }
  };

  const handleCreatePetOffer = async (data: {
    name: string;
    meta: string;
    location: string;
    feeLabel: string;
    description: string;
  }) => {
    let id = `pet-local-${Date.now()}`;
    if (auth.currentUser) {
      try {
        id = await createPetInFirestore({
          ownerId: auth.currentUser.uid,
          name: data.name,
          gender: 'male',
          meta: data.meta,
          location: data.location,
          feeLabel: data.feeLabel,
          description: data.description,
          status: 'Tersedia',
          imageKey: 'cat',
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newPet: PetListing = {
      id,
      ownerId: auth.currentUser?.uid || user.uid,
      name: data.name,
      gender: 'male',
      meta: data.meta,
      location: data.location,
      feeLabel: data.feeLabel,
      description: data.description,
      status: 'Tersedia',
      imageKey: 'cat',
      isFavorited: false,
      isMine: true,
    };
    setPets((prev) => [newPet, ...prev]);
  };

  const handleDeletePetOffer = async (petId: string) => {
    setPets((prev) => prev.filter((p) => p.id !== petId));
    if (auth.currentUser) {
      await deletePetInFirestore(petId);
    }
  };

  const handleReportPet = async (pet: PetListing, reason: string) => {
    const id = auth.currentUser
      ? await createReportInFirestore(auth.currentUser.uid, `Listing Adopsi (${pet.name})`, reason)
      : `rep-local-${Date.now()}`;
    const newRep: ModerationReport = {
      id,
      reporterId: auth.currentUser?.uid || user.uid,
      targetType: `Listing Adopsi (${pet.name})`,
      reason,
      status: 'Menunggu',
      createdAtLabel: 'Baru saja',
    };
    setReports((prev) => [newRep, ...prev]);
  };

  const handleUpdateProfile = async (updates: {
    displayName: string;
    bio: string;
    avatarId: AvatarId;
  }) => {
    setUser((prev) => ({
      ...prev,
      displayName: updates.displayName,
      bio: updates.bio,
      avatarId: updates.avatarId,
    }));
    if (auth.currentUser) {
      await updateUserProfileInFirestore(auth.currentUser.uid, updates);
    }
  };

  const handleUpdateNotificationPrefs = async (
    daily: boolean,
    community: boolean
  ) => {
    setUser((prev) => ({
      ...prev,
      notifDaily: daily,
      notifCommunity: community,
    }));
    if (auth.currentUser) {
      await updateUserNotificationPrefsInFirestore(
        auth.currentUser.uid,
        daily,
        community
      );
    }
  };

  const handleLogout = async () => {
    try {
      if (auth.currentUser) {
        await signOutFirebase();
      }
    } catch (err) {
      console.error(err);
    }
    setIsSignedInLocally(false);
    setUser(DEFAULT_USER);
    setCurrentScreen('welcome');
  };

  const handleAdminAddPet = async (data: {
    name: string;
    feeLabel: string;
    status: PetListing['status'];
    location: string;
  }) => {
    let id = `pet-admin-${Date.now()}`;
    if (auth.currentUser) {
      try {
        id = await createPetInFirestore({
          ownerId: auth.currentUser.uid,
          name: data.name,
          gender: 'male',
          meta: 'Kucing · 3 bulan · Sehat',
          location: data.location,
          feeLabel: data.feeLabel,
          description: 'Siap menyambut keluarga baru yang penuh kasih.',
          status: data.status,
          imageKey: 'milo',
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newPet: PetListing = {
      id,
      ownerId: auth.currentUser?.uid || user.uid,
      name: data.name,
      gender: 'male',
      meta: 'Kucing · 3 bulan · Sehat',
      location: data.location,
      feeLabel: data.feeLabel,
      description: 'Siap menyambut keluarga baru yang penuh kasih.',
      status: data.status,
      imageKey: 'milo',
      isFavorited: false,
      isMine: true,
    };
    setPets((prev) => [newPet, ...prev]);
  };

  const handleAdminUpdatePet = async (
    petId: string,
    data: { name: string; feeLabel: string; status: PetListing['status'] }
  ) => {
    setPets((prev) =>
      prev.map((p) => (p.id === petId ? { ...p, ...data } : p))
    );
    if (auth.currentUser) {
      await updatePetInFirestore(petId, data);
    }
  };

  const handleAdminDeletePet = async (petId: string) => {
    setPets((prev) => prev.filter((p) => p.id !== petId));
    if (auth.currentUser) {
      await deletePetInFirestore(petId);
    }
  };

  const handleSaveAdoptionSettings = async (settings: AdoptionSettings) => {
    setAdoptionSettings(settings);
    if (auth.currentUser) {
      await saveAdoptionSettingsInFirestore(settings);
    }
  };

  const handleUpdateReportStatus = (
    reportId: string,
    status: ModerationReport['status']
  ) => {
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status } : r))
    );
    if (auth.currentUser) {
      void updateReportStatusInFirestore(reportId, status);
    }
  };

  const handleSeedDatabase = async () => {
    if (!auth.currentUser) return;
    await seedStarterDatabaseInFirestore(auth.currentUser.uid, user.displayName);
    await hydrateCloudWorkspace(auth.currentUser.uid, user.role === 'admin');
  };

  const challengePost = useMemo(
    () => posts.find((p) => p.isChallengeFeatured) || posts[0] || INITIAL_POSTS[1],
    [posts]
  );

  const isAuthScreen = currentScreen === 'welcome' || currentScreen === 'register';
  const showMobileBottomNav =
    !isAuthScreen && currentScreen !== 'elora' && currentScreen !== 'karaoke';

  if (currentScreen === 'welcome') {
    return (
      <WelcomeScreen
        onNavigate={handleNavigate}
        onGoogleLogin={handleGoogleLogin}
        onUsernameLogin={handleUsernameLogin}
        authLoading={authLoading}
        authError={authError}
      />
    );
  }

  if (currentScreen === 'register') {
    return (
      <RegisterScreen
        onNavigate={handleNavigate}
        onCompleteRegistration={handleCompleteRegistration}
        authLoading={authLoading}
        authError={authError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col md:flex-row">
      <DesktopSidebar
        currentScreen={currentScreen}
        onNavigate={handleNavigate}
        user={user}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <div className="flex-1 min-w-0">
        {currentScreen === 'beranda' && (
          <BerandaScreen
            user={user}
            posts={posts}
            notifications={notifications}
            onNavigate={handleNavigate}
            onToggleLikePost={handleToggleLikePost}
            onToggleBookmarkPost={handleToggleBookmarkPost}
            onAddComment={handleAddComment}
            onCreatePost={handleCreatePost}
            onDeletePost={handleDeletePost}
            onReportPost={handleReportPost}
            onExpandComments={handleExpandComments}
            onMarkNotificationsRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
          />
        )}

        {currentScreen === 'elora' && (
          <EloraScreen
            user={user}
            messages={eloraMessages}
            onSendMessage={handleSendEloraMessage}
            onNavigate={handleNavigate}
            isSending={eloraSending}
            errorMsg={eloraError}
          />
        )}

        {currentScreen === 'diary' && (
          <DiaryScreen
            userUid={user.uid}
            diaries={diaries}
            onNavigate={handleNavigate}
            onToggleFavorite={handleToggleFavoriteDiary}
            onCreateDiary={handleCreateDiary}
            onUpdateDiary={handleUpdateDiary}
            onDeleteDiary={handleDeleteDiary}
          />
        )}

        {currentScreen === 'tantangan' && (
          <TantanganScreen
            key={`tantangan-${tantanganTab}`}
            user={user}
            challengePost={challengePost}
            poll={poll}
            initialTab={tantanganTab}
            onNavigate={handleNavigate}
            onSubmitChallengeComment={handleSubmitChallengeComment}
            onVotePoll={handleVotePoll}
          />
        )}

        {currentScreen === 'karaoke' && (
          <KaraokeScreen
            userUid={user.uid}
            playlists={playlists}
            onNavigate={handleNavigate}
            onAddPlaylist={handleAddKaraokePlaylist}
            onTogglePlaylistVisibility={handleTogglePlaylistVisibility}
            onDeletePlaylist={handleDeletePlaylist}
          />
        )}

        {currentScreen === 'podcast' && (
          <PodcastScreen
            user={user}
            podcasts={podcasts}
            messages={podcastMessages}
            onNavigate={handleNavigate}
            onSelectPodcast={(pid) => setActivePodcastId(pid)}
            onToggleRemind={handleTogglePodcastRemind}
            onCreatePodcast={handleCreatePodcast}
            onTogglePodcastLive={handleTogglePodcastLive}
            onDeletePodcast={handleDeletePodcast}
            onSendLiveMessage={handleSendLiveMessage}
          />
        )}

        {currentScreen === 'pets' && (
          <PetsScreen
            pets={pets}
            adoptionRequests={adoptionRequests}
            adoptionSettings={adoptionSettings}
            onNavigate={handleNavigate}
            onToggleFavoritePet={handleToggleFavoritePet}
            onSubmitAdoption={handleSubmitAdoption}
            onUpdateAdoptionStatus={handleUpdateAdoptionStatus}
            onCreatePetOffer={handleCreatePetOffer}
            onDeletePetOffer={handleDeletePetOffer}
            onReportPet={handleReportPet}
          />
        )}

        {currentScreen === 'profil' && (
          <ProfilScreen
            user={user}
            diaries={diaries}
            isDark={isDark}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            onNavigate={handleNavigate}
            onUpdateProfile={handleUpdateProfile}
            onUpdateNotificationPrefs={handleUpdateNotificationPrefs}
            onGoogleSync={handleGoogleLogin}
            onLogout={handleLogout}
          />
        )}

        {currentScreen === 'admin' && (
          <AdminScreen
            isCloudAdmin={Boolean(user.isCloudSynced && user.role === 'admin')}
            pets={pets}
            adoptionRequests={adoptionRequests}
            adminUsers={adminUsers}
            reports={reports}
            adoptionSettings={adoptionSettings}
            onNavigate={handleNavigate}
            onAddPet={handleAdminAddPet}
            onUpdatePet={handleAdminUpdatePet}
            onDeletePet={handleAdminDeletePet}
            onUpdateAdoptionStatus={handleUpdateAdoptionStatus}
            onSaveSettings={handleSaveAdoptionSettings}
            onUpdateReportStatus={handleUpdateReportStatus}
            onSeedDatabase={handleSeedDatabase}
          />
        )}
      </div>

      {showMobileBottomNav && (
        <BottomNav currentScreen={currentScreen} onNavigate={handleNavigate} />
      )}
    </div>
  );
}
