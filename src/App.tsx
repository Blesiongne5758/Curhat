/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged } from 'firebase/auth';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { ChristmasHomeOverlay } from './components/ChristmasHomeDecorations';
import { DesktopSidebar } from './components/DesktopSidebar';
import { EloraBirthdaySplash } from './components/EloraBirthdaySplash';
import { EloraFloatingCompanion } from './components/EloraFloatingCompanion';
import { EloraScheduleReminderBanner } from './components/EloraScheduleReminderBanner';
import {
  GlobalDeviceSettingsModal,
  type GlobalSettingsModalSection,
} from './components/GlobalDeviceSettingsModal';
import { NeonHeartLoader } from './components/NeonHeartLoader';
import {
  ADMIN_USER_LIST,
  INITIAL_ADOPTION_SETTINGS,
  INITIAL_CHRISTMAS_SETTINGS,
  INITIAL_DIARIES,
  INITIAL_ELORA_PODCAST_SETTINGS,
  INITIAL_FAVORITE_LOCATIONS,
  INITIAL_KARAOKE_PLAYLISTS,
  INITIAL_KARAOKE_ROOMS,
  INITIAL_MAP_SETTINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PETS,
  INITIAL_PETSHOP_PRODUCTS,
  INITIAL_PETSHOP_SETTINGS,
  INITIAL_PODCAST_MESSAGES,
  INITIAL_PODCASTS,
  INITIAL_POLL,
  INITIAL_POSTS,
  INITIAL_REPORTS,
  LUNEA_IMAGES,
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
  cancelKaraokeDuetRequestInFirestore,
  cancelPodcastJoinRequestInFirestore,
  clearEloraMessagesInFirestore,
  createCommunityPollInFirestore,
  createCommunityPostInFirestore,
  createDiaryInFirestore,
  createFavoriteLocationInFirestore,
  createKaraokePlaylistInFirestore,
  createKaraokeRoomInFirestore,
  createPersonalScheduleInFirestore,
  createPetInFirestore,
  createPetshopOrderInFirestore,
  createPetshopProductInFirestore,
  createPodcastInFirestore,
  createReportInFirestore,
  deleteCommunityPollInFirestore,
  deleteCommunityPostInFirestore,
  deleteDiaryInFirestore,
  deleteFavoriteLocationInFirestore,
  deleteKaraokePlaylistInFirestore,
  deleteKaraokeRoomInFirestore,
  deletePersonalScheduleInFirestore,
  deletePetInFirestore,
  deletePetshopProductInFirestore,
  deletePodcastInFirestore,
  ensureUserProfileInFirestore,
  loadAdminUsersFromFirestore,
  loadCommunityDataFromFirestore,
  loadEloraMessagesFromFirestore,
  loadPersonalSchedulesFromFirestore,
  loadPostCommentsFromFirestore,
  loadUserAndPublicDiariesFromFirestore,
  sanitizeUsername,
  saveAdoptionSettingsInFirestore,
  saveChristmasSettingsInFirestore,
  saveEloraMessageInFirestore,
  saveEloraPodcastSettingsInFirestore,
  saveMapSettingsInFirestore,
  savePetshopSettingsInFirestore,
  seedStarterDatabaseInFirestore,
  sendPodcastMessageInFirestore,
  submitAdoptionRequestInFirestore,
  submitKaraokeDuetRequestInFirestore,
  submitPodcastJoinRequestInFirestore,
  subscribeToKaraokeDuetRequests,
  subscribeToKaraokeRooms,
  subscribeToPodcastJoinRequests,
  subscribeToPodcastMessages,
  subscribeToPodcasts,
  toggleDiaryFavoriteInFirestore,
  toggleFavoriteLocationLikeInFirestore,
  toggleKaraokePlaylistVisibilityInFirestore,
  togglePodcastLiveInFirestore,
  togglePostLikeInFirestore,
  updateAdoptionRequestStatusInFirestore,
  updateCommunityPostSpotlightInFirestore,
  updateDiaryInFirestore,
  updateDiarySpotlightInFirestore,
  updateKaraokeDuetRequestStatusInFirestore,
  updateKaraokeRoomSettingsInFirestore,
  updatePersonalScheduleInFirestore,
  updatePetInFirestore,
  updatePetshopOrderStatusInFirestore,
  updatePetshopProductInFirestore,
  updatePodcastJoinRequestStatusInFirestore,
  updatePodcastSettingsInFirestore,
  updateReportStatusInFirestore,
  updateUserNotificationPrefsInFirestore,
  updateUserPresenceInFirestore,
  updateUserPrivateInfoInFirestore,
  updateUserProfileInFirestore,
  voteCommunityPollInFirestore,
} from './lib/firestoreService';
import {
  hasSeenBirthdaySplashThisSession,
  isBirthdayCelebrationActive,
  markBirthdaySplashSeenThisSession,
} from './lib/birthdayHelper';
import {
  formatUpcomingSchedulesSummaryForElora,
  getActiveEloraScheduleReminders,
  toLocalIsoDate,
} from './lib/indonesianCalendar';
import {
  getLocalAccountProfileMeta,
  getLocalAccountSchedules,
  saveLocalAccountPassword,
  saveLocalAccountProfileMeta,
  saveLocalAccountSchedules,
  updateAccountPassword,
  verifyLocalAccountPassword,
} from './lib/localAccounts';
import { isEloraOwnedPodcast } from './lib/eloraPodcastHelper';
import {
  moderateEloraText,
  moderateTextViaServer,
  type EloraModerationContext,
} from './lib/eloraModeration';
import { buildWsUrl, Pcm24kPlayer, startMic16kCapture } from './lib/liveAudioClient';
import { IDLE_VOICE_FRAME, type EloraVoiceFrame } from './lib/eloraLipSync';
import {
  CalmingSoundscapeEngine,
  SOUNDSCAPE_PRESETS,
  type SoundscapePresetId,
} from './lib/soundscapeEngine';
import {
  loadGlobalDeviceSettings,
  saveGlobalDeviceSettings,
  type BluetoothDeviceConnection,
  type GlobalDeviceSettings,
} from './lib/deviceSettings';
import { pickRandomSpotlightOffer } from './lib/spotlightGenerator';
import {
  primeWakeLockFromGesture,
  releasePrimedWakeLockIfIdle,
  useWakeLock,
} from './lib/useWakeLock';
import type { EloraMapCommandPayload } from './screens/PetaScreen';
import type {
  EloraAppAction,
  EloraAppContextPayload,
  EloraCompanionController,
  EloraFeatureCommandId,
  EloraHomeChatTurn,
  EloraRichContextSnapshot,
  EloraVoiceName,
} from './types/eloraActions';
import { WelcomeScreen } from './screens/WelcomeScreen';

const AdminScreen = lazy(() =>
  import('./screens/AdminScreen').then((m) => ({ default: m.AdminScreen }))
);
const BerandaScreen = lazy(() =>
  import('./screens/BerandaScreen').then((m) => ({ default: m.BerandaScreen }))
);
const DiaryScreen = lazy(() =>
  import('./screens/DiaryScreen').then((m) => ({ default: m.DiaryScreen }))
);
const EloraScreen = lazy(() =>
  import('./screens/EloraScreen').then((m) => ({ default: m.EloraScreen }))
);
const KaraokeScreen = lazy(() =>
  import('./screens/KaraokeScreen').then((m) => ({ default: m.KaraokeScreen }))
);
const PetsScreen = lazy(() =>
  import('./screens/PetsScreen').then((m) => ({ default: m.PetsScreen }))
);
const PetshopScreen = lazy(() =>
  import('./screens/PetshopScreen').then((m) => ({ default: m.PetshopScreen }))
);
const PetaScreen = lazy(() =>
  import('./screens/PetaScreen').then((m) => ({ default: m.PetaScreen }))
);
const PodcastScreen = lazy(() =>
  import('./screens/PodcastScreen').then((m) => ({ default: m.PodcastScreen }))
);
const ProfilScreen = lazy(() =>
  import('./screens/ProfilScreen').then((m) => ({ default: m.ProfilScreen }))
);
const RegisterScreen = lazy(() =>
  import('./screens/RegisterScreen').then((m) => ({ default: m.RegisterScreen }))
);
const TantanganScreen = lazy(() =>
  import('./screens/TantanganScreen').then((m) => ({ default: m.TantanganScreen }))
);
const VendorPetshopScreen = lazy(() =>
  import('./screens/VendorPetshopScreen').then((m) => ({ default: m.VendorPetshopScreen }))
);
import type {
  AdminAnalyticsSummary,
  AdminUserEntry,
  AdoptionRequest,
  AdoptionSettings,
  AppNotification,
  AvatarId,
  ChristmasThemeSettings,
  CommunityPoll,
  CommunityPost,
  DiaryEntry,
  DiaryEntryType,
  EloraMessage,
  EloraPodcastSettings,
  FavoriteLocationPost,
  KaraokeDuetRequest,
  KaraokePlaylist,
  KaraokeRoom,
  MapSettings,
  ModerationReport,
  MoodCategoryId,
  PersonalScheduleItem,
  PetCategory,
  PetListing,
  PetshopOrder,
  PetshopOrderStatus,
  PetshopPaymentMethod,
  PetshopProduct,
  PetshopSettings,
  PodcastBroadcast,
  PodcastJoinRequest,
  PodcastMessage,
  PodcastRoomConfig,
  RandomSpotlightOffer,
  RandomSpotlightTarget,
  ScreenId,
  SharedQrisConfig,
  StaffAccount,
  StaffRole,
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
  text: 'Hai... aku Elora. Tarik napas pelan dulu ya. Gimana perasaanmu hari ini? Ceritain aja pelan-pelan apa pun yang lagi kamu rasain, aku di sini dengerin dengan tenang.',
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

function getOrCreateVisitorId(): string {
  try {
    const existing = sessionStorage.getItem('lunea_visitor_id_v1');
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `vis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem('lunea_visitor_id_v1', generated);
    return generated;
  } catch {
    return `vis-${Date.now()}`;
  }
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
  petshopProducts: PetshopProduct[];
  petshopSettings: PetshopSettings;
  petshopOrders: PetshopOrder[];
  notifications: AppNotification[];
  eloraMessages: EloraMessage[];
  personalSchedules: PersonalScheduleItem[];
  christmasSettings?: ChristmasThemeSettings;
  mapSettings?: MapSettings;
  eloraPodcastSettings?: EloraPodcastSettings;
  favoriteLocations?: FavoriteLocationPost[];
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

  const [deepLinkProductId, setDeepLinkProductId] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('product');
    } catch {
      return null;
    }
  });

  const [currentScreen, setCurrentScreen] = useState<ScreenId>(() => {
    try {
      const productParam = new URLSearchParams(window.location.search).get('product');
      if (productParam) return 'petshop';
    } catch {
      // Ignore query parse error
    }
    return initialSnapshot.isSignedInLocally && initialSnapshot.currentScreen
      ? initialSnapshot.currentScreen
      : 'welcome';
  });
  const [tantanganTab, setTantanganTab] = useState<'tantangan' | 'polling'>('tantangan');
  const [isSignedInLocally, setIsSignedInLocally] = useState<boolean>(
    Boolean(initialSnapshot.isSignedInLocally)
  );
  const [authLoading, setAuthLoading] = useState(false);
  const [cloudHydrating, setCloudHydrating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [eloraGuardianNotice, setEloraGuardianNotice] = useState<string | null>(null);
  const guardianTimerRef = useRef<number | null>(null);

  const showEloraGuardianNotice = useCallback((reason?: string) => {
    setEloraGuardianNotice(
      reason ||
        'Elora memfilter konten ini karena mengandung kata kasar, kotor, cacian, perundungan, atau ujaran kebencian.'
    );
    if (guardianTimerRef.current) {
      window.clearTimeout(guardianTimerRef.current);
    }
    guardianTimerRef.current = window.setTimeout(() => {
      setEloraGuardianNotice(null);
    }, 6500);
  }, []);

  const ensureSafePublicContent = useCallback(
    async (text: string, context: EloraModerationContext): Promise<boolean> => {
      const check = await moderateTextViaServer(text, context);
      if (!check.allowed) {
        showEloraGuardianNotice(check.reason);
        return false;
      }
      return true;
    },
    [showEloraGuardianNotice]
  );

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
  const [wsJoinRequests, setWsJoinRequests] = useState<PodcastJoinRequest[]>([]);
  const [cloudJoinRequests, setCloudJoinRequests] = useState<PodcastJoinRequest[]>([]);
  const podcastJoinRequests = useMemo(() => {
    const byId = new Map<string, PodcastJoinRequest>();
    cloudJoinRequests.forEach((r) => byId.set(r.id, r));
    wsJoinRequests.forEach((r) => {
      if (!byId.has(r.id)) byId.set(r.id, r);
    });
    return Array.from(byId.values());
  }, [cloudJoinRequests, wsJoinRequests]);
  const [playlists, setPlaylists] = useState<KaraokePlaylist[]>(
    () => mergeById(initialSnapshot.playlists || [], INITIAL_KARAOKE_PLAYLISTS)
  );
  const [activeKaraokePlaylistId, setActiveKaraokePlaylistId] = useState<string | null>(null);
  const [karaokeRooms, setKaraokeRooms] = useState<KaraokeRoom[]>(INITIAL_KARAOKE_ROOMS);
  const [activeKaraokeRoomId, setActiveKaraokeRoomId] = useState<string | null>(null);
  const [wsKaraokeDuetRequests, setWsKaraokeDuetRequests] = useState<KaraokeDuetRequest[]>([]);
  const [cloudKaraokeDuetRequests, setCloudKaraokeDuetRequests] = useState<KaraokeDuetRequest[]>([]);
  const karaokeDuetRequests = useMemo(() => {
    const byId = new Map<string, KaraokeDuetRequest>();
    cloudKaraokeDuetRequests.forEach((r) => byId.set(r.id, r));
    wsKaraokeDuetRequests.forEach((r) => {
      if (!byId.has(r.id)) byId.set(r.id, r);
    });
    return Array.from(byId.values());
  }, [cloudKaraokeDuetRequests, wsKaraokeDuetRequests]);
  const [reports, setReports] = useState<ModerationReport[]>(
    () => initialSnapshot.reports || INITIAL_REPORTS
  );
  const [adminUsers, setAdminUsers] = useState<AdminUserEntry[]>(ADMIN_USER_LIST);
  const [adoptionSettings, setAdoptionSettings] = useState<AdoptionSettings>(
    () => initialSnapshot.adoptionSettings || INITIAL_ADOPTION_SETTINGS
  );
  const [petshopProducts, setPetshopProducts] = useState<PetshopProduct[]>(
    () => initialSnapshot.petshopProducts || INITIAL_PETSHOP_PRODUCTS
  );
  const [petshopSettings, setPetshopSettings] = useState<PetshopSettings>(
    () => initialSnapshot.petshopSettings || INITIAL_PETSHOP_SETTINGS
  );
  const [petshopOrders, setPetshopOrders] = useState<PetshopOrder[]>(
    () => initialSnapshot.petshopOrders || []
  );
  const [christmasSettings, setChristmasSettings] = useState<ChristmasThemeSettings>(
    () => initialSnapshot.christmasSettings || INITIAL_CHRISTMAS_SETTINGS
  );
  const [mapSettings, setMapSettings] = useState<MapSettings>(
    () => initialSnapshot.mapSettings || INITIAL_MAP_SETTINGS
  );
  const [eloraPodcastSettings, setEloraPodcastSettings] = useState<EloraPodcastSettings>(
    () => initialSnapshot.eloraPodcastSettings || INITIAL_ELORA_PODCAST_SETTINGS
  );
  const [favoriteLocations, setFavoriteLocations] = useState<FavoriteLocationPost[]>(
    () => initialSnapshot.favoriteLocations || INITIAL_FAVORITE_LOCATIONS
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(
    () => initialSnapshot.notifications || INITIAL_NOTIFICATIONS
  );

  const [eloraMessages, setEloraMessages] = useState<EloraMessage[]>(
    () => initialSnapshot.eloraMessages || [INITIAL_ELORA_GREETING]
  );
  const [eloraSending, setEloraSending] = useState(false);
  const [eloraError, setEloraError] = useState<string | null>(null);
  const [adminAnalytics, setAdminAnalytics] = useState<AdminAnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>([]);
  const [staffAccountsLoading, setStaffAccountsLoading] = useState(false);
  const [spotlightOffer, setSpotlightOffer] = useState<RandomSpotlightOffer | null>(null);
  const [spotlightFeedback, setSpotlightFeedback] = useState<{
    status: 'accepted' | 'rejected';
    message: string;
  } | null>(null);

  const [showBirthdaySplash, setShowBirthdaySplash] = useState(false);
  const [personalSchedules, setPersonalSchedules] = useState<PersonalScheduleItem[]>(
    () => initialSnapshot.personalSchedules || []
  );
  const [scheduleTickNow, setScheduleTickNow] = useState<Date>(() => new Date());
  const [showScheduleReminderModal, setShowScheduleReminderModal] = useState(false);

  const [eloraVoiceName, setEloraVoiceName] = useState<EloraVoiceName>('Zephyr');
  const [eloraPatientMode, setEloraPatientMode] = useState(true);
  const [eloraCalmCommand, setEloraCalmCommand] = useState<{
    id: number;
    action: 'open_calm_tools' | 'play_soundscape' | 'stop_soundscape' | 'open_breathing';
    soundscapePreset?: SoundscapePresetId;
  } | null>(null);
  const [globalDeviceSettings, setGlobalDeviceSettings] = useState<GlobalDeviceSettings>(() =>
    loadGlobalDeviceSettings()
  );
  const [showGlobalSettingsModal, setShowGlobalSettingsModal] = useState(false);
  const [globalSettingsSection, setGlobalSettingsSection] =
    useState<GlobalSettingsModalSection>('all');
  const [bluetoothConnection, setBluetoothConnection] = useState<BluetoothDeviceConnection | null>(
    null
  );
  const bluetoothRawDeviceRef = useRef<{
    gatt?: { connected?: boolean; disconnect?: () => void };
    addEventListener?: (event: string, listener: () => void) => void;
  } | null>(null);
  const [eloraMapCommand, setEloraMapCommand] = useState<EloraMapCommandPayload | null>(null);
  const [eloraFeatureCommand, setEloraFeatureCommand] = useState<{
    id: number;
    feature: EloraFeatureCommandId;
    subTab?: string;
  } | null>(null);

  const [companionSessionState, setCompanionSessionState] = useState<'idle' | 'connecting' | 'active'>('idle');
  const [companionSpeaking, setCompanionSpeaking] = useState(false);
  const [companionVoiceLevel, setCompanionVoiceLevel] = useState(0);
  const [companionMicReady, setCompanionMicReady] = useState(false);
  const [companionMicDeniedNotice, setCompanionMicDeniedNotice] = useState<string | null>(null);
  const [companionMicMuted, setCompanionMicMuted] = useState(false);
  const [companionMicLevel, setCompanionMicLevel] = useState(0);
  const [companionLiveIn, setCompanionLiveIn] = useState('');
  const [companionLiveOut, setCompanionLiveOut] = useState('');
  const [companionTurns, setCompanionTurns] = useState<EloraHomeChatTurn[]>([]);
  const [companionVoiceError, setCompanionVoiceError] = useState<string | null>(null);
  const [companionActionNotice, setCompanionActionNotice] = useState<string | null>(null);
  const [companionSoundscape, setCompanionSoundscape] = useState<SoundscapePresetId | null>(null);

  const companionWsRef = useRef<WebSocket | null>(null);
  const companionStopMicRef = useRef<(() => void) | null>(null);
  const companionPlayerRef = useRef<Pcm24kPlayer | null>(null);
  const companionVoiceFrameRef = useRef<EloraVoiceFrame>(IDLE_VOICE_FRAME);
  const companionLevelLastEmitRef = useRef(0);
  const companionSoundscapeRef = useRef<CalmingSoundscapeEngine | null>(null);
  const companionMicMutedRef = useRef(false);
  const companionLiveInBufRef = useRef('');
  const companionLiveOutBufRef = useRef('');
  const companionActionTimerRef = useRef<number | null>(null);
  const executeEloraAppActionsRef = useRef<(actions: EloraAppAction[]) => void>(() => {});
  const eloraRichContextRef = useRef<EloraRichContextSnapshot | undefined>(undefined);

  const updateGlobalDeviceSettings = useCallback((patch: Partial<GlobalDeviceSettings>) => {
    setGlobalDeviceSettings((prev) => {
      const next = { ...prev, ...patch };
      saveGlobalDeviceSettings(next);
      return next;
    });
  }, []);

  const openGlobalSettingsModal = useCallback((section: GlobalSettingsModalSection = 'all') => {
    setGlobalSettingsSection(section);
    setShowGlobalSettingsModal(true);
  }, []);

  const handleBluetoothConnected = useCallback(
    (conn: BluetoothDeviceConnection, rawDevice: unknown) => {
      const typed = rawDevice as {
        gatt?: { connected?: boolean; disconnect?: () => void };
        addEventListener?: (event: string, listener: () => void) => void;
      } | null;
      bluetoothRawDeviceRef.current = typed;
      setBluetoothConnection(conn);
      updateGlobalDeviceSettings({
        bluetoothDeviceName: conn.name,
        bluetoothDeviceId: conn.id,
      });
      if (typed?.addEventListener) {
        typed.addEventListener('gattserverdisconnected', () => {
          setBluetoothConnection((prev) =>
            prev ? { ...prev, connected: false } : null
          );
        });
      }
    },
    [updateGlobalDeviceSettings]
  );

  const handleBluetoothDisconnected = useCallback(() => {
    try {
      bluetoothRawDeviceRef.current?.gatt?.disconnect?.();
    } catch {
      // Ignore disconnect errors
    }
    bluetoothRawDeviceRef.current = null;
    setBluetoothConnection(null);
    updateGlobalDeviceSettings({
      bluetoothDeviceName: '',
      bluetoothDeviceId: '',
    });
  }, [updateGlobalDeviceSettings]);

  // Keep screen active globally when enabled, or whenever Elora is active on Beranda or any page
  const isEloraActiveAnywhere =
    companionSessionState !== 'idle' ||
    companionSpeaking ||
    companionSoundscape !== null ||
    currentScreen === 'elora' ||
    eloraSending;

  useWakeLock(globalDeviceSettings.globalWakeLock || isEloraActiveAnywhere);

  const eloraRichContext: EloraRichContextSnapshot = useMemo(() => {
    const recentDiaries = diaries
      .filter((d) => d.authorId === user.uid || d.authorId === 'me' || d.visibility === 'pribadi')
      .slice(0, 3)
      .map((d) => ({ title: d.title, mood: d.mood }));

    const availablePets = pets
      .filter((p) => p.status === 'Tersedia')
      .slice(0, 10)
      .map((p) => ({
        name: p.name,
        category: p.category,
        meta: p.meta,
        location: p.location,
        feeLabel: p.feeLabel,
        description: p.description,
      }));

    const activeProducts = petshopProducts
      .filter((p) => p.status === 'Tersedia')
      .slice(0, 8)
      .map((p) => ({
        name: p.name,
        category: p.category,
        petCategory: p.petCategory,
        priceIdr: p.priceIdr,
        description: p.description,
      }));

    const livePodcasts = podcasts.slice(0, 6).map((p) => ({
      title: p.title,
      hostName: p.hostName,
      category: p.category,
      isLive: p.isLive,
      listenersCount: p.listenersCount,
      allowGuestRequests: p.allowGuestRequests,
    }));

    const karaokeOptions = [
      ...karaokeRooms.slice(0, 2).map((r) => ({
        name: r.title,
        songsCountLabel: `${r.songTitle} · ${r.listenersCount} pendengar`,
        isRoom: true,
        hostName: r.hostName,
      })),
      ...playlists.slice(0, 4).map((pl) => ({
        name: pl.name,
        songsCountLabel: pl.songsCountLabel,
        isRoom: false,
      })),
    ];

    const customKaraokePlaylists = playlists
      .filter((pl) => !pl.id.startsWith('kar-pub-yt-'))
      .slice(0, 80)
      .map((pl) => ({
        id: pl.id,
        name: pl.name,
        visibility: pl.visibility,
        youtubeVideoId: pl.youtubeVideoId,
      }));

    const peerMap = new Map<
      string,
      { displayName: string; roleHint: string; topicHint?: string; isOnline?: boolean }
    >();
    const selfNameLower = user.displayName.trim().toLowerCase();

    for (const pod of podcasts) {
      const name = pod.hostName.trim();
      if (!name || name.toLowerCase() === selfNameLower || name.toLowerCase() === 'anonim') continue;
      peerMap.set(name.toLowerCase(), {
        displayName: name,
        roleHint: pod.isLive ? 'Host Podcast Live' : 'Host Podcast Terjadwal',
        topicHint: `${pod.category} — "${pod.title}"`,
        isOnline: pod.isLive,
      });
    }

    for (const post of posts) {
      for (const c of post.comments || []) {
        const name = c.authorLabel.trim();
        if (!name || name.toLowerCase() === selfNameLower || name.toLowerCase() === 'anonim') continue;
        if (!peerMap.has(name.toLowerCase())) {
          peerMap.set(name.toLowerCase(), {
            displayName: name,
            roleHint: 'Pendengar Suportif Komunitas',
            topicHint: c.content.slice(0, 80),
          });
        }
      }
    }

    for (const u of adminUsers) {
      const name = (u.podcastAlias || u.displayName || '').trim();
      if (!name || name.toLowerCase() === selfNameLower || name.toLowerCase() === 'anonim') continue;
      const existing = peerMap.get(name.toLowerCase());
      peerMap.set(name.toLowerCase(), {
        displayName: name,
        roleHint: existing?.roleHint || u.status || 'Anggota Komunitas',
        topicHint: existing?.topicHint || 'Terbuka untuk dialog santai & saling menguatkan',
        isOnline: existing?.isOnline || Boolean(u.isOnline),
      });
    }

    return {
      userBio: user.bio,
      recentDiaries,
      availablePets,
      petshopProducts: activeProducts,
      livePodcasts,
      karaokeOptions,
      customKaraokePlaylists,
      communityPeers: Array.from(peerMap.values()).slice(0, 8),
    };
  }, [adminUsers, diaries, karaokeRooms, pets, petshopProducts, playlists, podcasts, posts, user.bio, user.displayName, user.uid]);

  eloraRichContextRef.current = eloraRichContext;

  const visitorIdRef = useRef<string>(getOrCreateVisitorId());
  const staffSessionTokenRef = useRef<string | null>(null);

  const pendingRegistrationRef = useRef<{
    username?: string;
    displayName?: string;
    email?: string;
    birthDate?: string;
    avatarId?: AvatarId;
  } | null>(null);

  // Trigger Elora's Happy Birthday splash when opening the app on/after user's birthday in the same month
  useEffect(() => {
    if (!isSignedInLocally || currentScreen === 'welcome' || currentScreen === 'register') {
      return;
    }
    const birthDate = user.birthDate;
    if (!birthDate || !isBirthdayCelebrationActive(birthDate)) {
      return;
    }
    if (hasSeenBirthdaySplashThisSession(user.uid, birthDate)) {
      return;
    }
    markBirthdaySplashSeenThisSession(user.uid, birthDate);
    setShowBirthdaySplash(true);
  }, [isSignedInLocally, currentScreen, user.uid, user.birthDate]);

  // Periodic minute clock tick while signed in so Elora checks upcoming schedules accurately
  useEffect(() => {
    if (!isSignedInLocally) return;
    setScheduleTickNow(new Date());
    const intervalId = window.setInterval(() => {
      setScheduleTickNow(new Date());
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, [isSignedInLocally]);

  const activeScheduleReminders = useMemo(
    () => getActiveEloraScheduleReminders(personalSchedules, scheduleTickNow),
    [personalSchedules, scheduleTickNow]
  );

  // Persist local account schedules whenever personalSchedules changes for local user accounts
  useEffect(() => {
    if (!isSignedInLocally || user.staffRole || !user.username) return;
    saveLocalAccountSchedules(user.username, personalSchedules);
  }, [isSignedInLocally, user.staffRole, user.username, personalSchedules]);

  // Sync due/upcoming personal schedules into Notification Bell & trigger Elora's reminder prompt
  useEffect(() => {
    if (
      !isSignedInLocally ||
      currentScreen === 'welcome' ||
      currentScreen === 'register' ||
      activeScheduleReminders.length === 0
    ) {
      return;
    }
    const todayStr = toLocalIsoDate(scheduleTickNow);

    // Deduplicated notification bell entries for today's active schedule reminders
    setNotifications((prev) => {
      const existingIds = new Set(prev.map((n) => n.id));
      const newNotifs: AppNotification[] = [];
      for (const rem of activeScheduleReminders) {
        const notifId = `sched-rem-${rem.schedule.id}-${todayStr}`;
        if (!existingIds.has(notifId)) {
          newNotifs.push({
            id: notifId,
            title: `Pengingat Elora: ${rem.schedule.title}`,
            body: rem.eloraMessage,
            timeLabel: rem.timingLabel,
            read: false,
            targetScreen: 'profil',
          });
        }
      }
      return newNotifs.length > 0 ? [...newNotifs, ...prev] : prev;
    });

    if (showBirthdaySplash) return;

    const storageKey = `lunea_sched_rem_${user.uid || user.username}_${todayStr}`;
    let seenTokens: string[] = [];
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) seenTokens = JSON.parse(raw) as string[];
    } catch {
      seenTokens = [];
    }
    const seenSet = new Set(seenTokens);
    const hasUnseenTrigger = activeScheduleReminders.some(
      (rem) => !seenSet.has(`${rem.schedule.id}:${rem.urgency}`)
    );

    if (hasUnseenTrigger) {
      const nextSeen = Array.from(
        new Set([
          ...seenTokens,
          ...activeScheduleReminders.map((rem) => `${rem.schedule.id}:${rem.urgency}`),
        ])
      );
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(nextSeen));
      } catch {
        // Ignore storage errors
      }
      setShowScheduleReminderModal(true);
    }
  }, [
    isSignedInLocally,
    currentScreen,
    showBirthdaySplash,
    activeScheduleReminders,
    scheduleTickNow,
    user.uid,
    user.username,
  ]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, String(isDark));
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  const latestSnapshotRef = useRef<PersistedLocalSnapshot | null>(null);

  // Debounced local session snapshot persistence (prevents main-thread JSON.stringify jank on rapid actions)
  useEffect(() => {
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
      petshopProducts,
      petshopSettings,
      petshopOrders,
      notifications,
      eloraMessages: eloraMessages.slice(-40),
      personalSchedules,
      christmasSettings,
      mapSettings,
      eloraPodcastSettings,
      favoriteLocations,
    };
    latestSnapshotRef.current = snapshot;

    const timerId = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // Ignore storage errors
      }
    }, 650);

    return () => window.clearTimeout(timerId);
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
    petshopProducts,
    petshopSettings,
    petshopOrders,
    notifications,
    eloraMessages,
    personalSchedules,
    christmasSettings,
    mapSettings,
    eloraPodcastSettings,
    favoriteLocations,
  ]);

  // Flush latest snapshot synchronously on pagehide & prefetch Beranda chunk during idle time
  useEffect(() => {
    const flushSnapshot = () => {
      if (!latestSnapshotRef.current) return;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(latestSnapshotRef.current));
      } catch {
        // Ignore storage errors
      }
    };
    window.addEventListener('pagehide', flushSnapshot);

    const idleTimer = window.setTimeout(() => {
      void import('./screens/BerandaScreen');
    }, 1200);

    return () => {
      window.removeEventListener('pagehide', flushSnapshot);
      window.clearTimeout(idleTimer);
    };
  }, []);

  // Hydrate shared QRIS images + Petshop POS catalog/orders from backend
  useEffect(() => {
    let cancelled = false;
    fetch('/api/payment-qris')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            qrisConfig?: SharedQrisConfig;
            products?: PetshopProduct[];
            orders?: PetshopOrder[];
            petshopSettings?: Partial<PetshopSettings> | null;
            adoptionSettings?: Partial<AdoptionSettings> | null;
            christmasSettings?: Partial<ChristmasThemeSettings> | null;
            mapSettings?: Partial<MapSettings> | null;
            eloraPodcastSettings?: Partial<EloraPodcastSettings> | null;
          } | null
        ) => {
          if (!data || cancelled) return;
          if (data.qrisConfig || data.petshopSettings) {
            setPetshopSettings((prev) => ({
              ...prev,
              ...(data.petshopSettings || {}),
              adminQrisImageDataUrl:
                data.qrisConfig?.adminPetshopQrisDataUrl ?? prev.adminQrisImageDataUrl,
              vendorQrisImageDataUrl:
                data.qrisConfig?.vendorPetshopQrisDataUrl ?? prev.vendorQrisImageDataUrl,
            }));
          }
          if (data.qrisConfig || data.adoptionSettings) {
            setAdoptionSettings((prev) => ({
              ...prev,
              ...(data.adoptionSettings || {}),
              adminQrisImageDataUrl:
                data.qrisConfig?.adminAdoptionQrisDataUrl ?? prev.adminQrisImageDataUrl,
            }));
          }
          if (data.christmasSettings) {
            setChristmasSettings((prev) => ({
              ...prev,
              ...data.christmasSettings,
            }));
          }
          if (data.mapSettings) {
            setMapSettings((prev) => ({
              ...prev,
              ...data.mapSettings,
            }));
          }
          if (data.eloraPodcastSettings) {
            setEloraPodcastSettings((prev) => ({
              ...prev,
              ...data.eloraPodcastSettings,
            }));
          }
          if (Array.isArray(data.products) && data.products.length > 0) {
            setPetshopProducts((prev) => mergeById(data.products!, prev));
          }
          if (Array.isArray(data.orders) && data.orders.length > 0) {
            setPetshopOrders((prev) => mergeById(data.orders!, prev));
          }
        }
      )
      .catch(() => {});

    fetch('/api/elora-podcast/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            settings?: EloraPodcastSettings;
            liveRoom?: PodcastBroadcast | null;
            upcomingRoom?: PodcastBroadcast | null;
          } | null
        ) => {
          if (!data || cancelled) return;
          if (data.settings) {
            setEloraPodcastSettings(data.settings);
          }
          const incomingEloraRooms = [data.liveRoom, data.upcomingRoom].filter(
            Boolean
          ) as PodcastBroadcast[];
          setPodcasts((prev) => {
            const withoutStaleElora = prev.filter((p) => !p.id.startsWith('pod-elora-'));
            return [...incomingEloraRooms, ...withoutStaleElora];
          });
        }
      )
      .catch(() => {});

    fetch('/api/map/favorites')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            favorites?: FavoriteLocationPost[];
            mapSettings?: Partial<MapSettings> | null;
          } | null
        ) => {
          if (!data || cancelled) return;
          if (data.mapSettings) {
            setMapSettings((prev) => ({ ...prev, ...data.mapSettings }));
          }
          if (Array.isArray(data.favorites) && data.favorites.length > 0) {
            setFavoriteLocations((prev) => mergeById(data.favorites!, prev));
          }
        }
      )
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const ensureAdminOrStaffToken = useCallback(async (): Promise<string | null> => {
    if (staffSessionTokenRef.current) {
      return staffSessionTokenRef.current;
    }
    try {
      const idToken = auth?.currentUser ? await auth.currentUser.getIdToken() : undefined;
      const res = await fetch('/api/staff/admin-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(idToken ? { idToken } : { previewAdminMode: true }),
      });
      if (!res.ok) return null;
      const payload = (await res.json()) as { token?: string };
      if (payload.token) {
        staffSessionTokenRef.current = payload.token;
        return payload.token;
      }
    } catch {
      // Ignore transient auth exchange errors
    }
    return null;
  }, []);

  const handleRefreshStaffAccounts = useCallback(async () => {
    setStaffAccountsLoading(true);
    try {
      const token = await ensureAdminOrStaffToken();
      if (!token) return;
      const res = await fetch('/api/staff/accounts', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const payload = (await res.json()) as { items?: StaffAccount[] };
      if (Array.isArray(payload.items)) {
        setStaffAccounts(payload.items);
      }
    } finally {
      setStaffAccountsLoading(false);
    }
  }, [ensureAdminOrStaffToken]);

  const handleCreateStaffAccount = async (payload: {
    username: string;
    password: string;
    displayName: string;
    divisionName?: string;
    role: StaffRole;
    notes?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const token = await ensureAdminOrStaffToken();
    if (!token) {
      return { ok: false, error: 'Sesi Admin belum terverifikasi. Masuk sebagai Admin terlebih dahulu.' };
    }
    try {
      const res = await fetch('/api/staff/accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { item?: StaffAccount; error?: string };
      if (!res.ok || !data.item) {
        return { ok: false, error: data.error || 'Gagal membuat akun mitra/staf.' };
      }
      setStaffAccounts((prev) => [data.item!, ...prev.filter((a) => a.id !== data.item!.id)]);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menghubungi server.',
      };
    }
  };

  const handleUpdateStaffAccount = async (
    accountId: string,
    updates: {
      isActive?: boolean;
      password?: string;
      displayName?: string;
      divisionName?: string;
      role?: StaffRole;
      notes?: string;
    }
  ): Promise<{ ok: boolean; error?: string }> => {
    const token = await ensureAdminOrStaffToken();
    if (!token) {
      return { ok: false, error: 'Sesi Admin belum terverifikasi.' };
    }
    try {
      const res = await fetch(`/api/staff/accounts/${encodeURIComponent(accountId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      const data = (await res.json()) as { item?: StaffAccount; error?: string };
      if (!res.ok || !data.item) {
        return { ok: false, error: data.error || 'Gagal memperbarui akun mitra/staf.' };
      }
      setStaffAccounts((prev) => prev.map((a) => (a.id === accountId ? data.item! : a)));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menghubungi server.',
      };
    }
  };

  const handleDeleteStaffAccount = async (
    accountId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const token = await ensureAdminOrStaffToken();
    if (!token) {
      return { ok: false, error: 'Sesi Admin belum terverifikasi.' };
    }
    try {
      const res = await fetch(`/api/staff/accounts/${encodeURIComponent(accountId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        return { ok: false, error: data.error || 'Gagal menghapus akun.' };
      }
      setStaffAccounts((prev) => prev.filter((a) => a.id !== accountId));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menghubungi server.',
      };
    }
  };

  const hydrateCloudWorkspace = useCallback(async (uid: string, isAdminUser: boolean) => {
    const [cloudDiaries, cloudElora, communityData, cloudSchedules] = await Promise.all([
      loadUserAndPublicDiariesFromFirestore(uid),
      loadEloraMessagesFromFirestore(uid),
      loadCommunityDataFromFirestore(uid, isAdminUser),
      loadPersonalSchedulesFromFirestore(uid),
    ]);

    if (cloudDiaries.length > 0) {
      setDiaries((prev) => mergeById(cloudDiaries, prev));
    }
    if (cloudElora.length > 0) {
      setEloraMessages([INITIAL_ELORA_GREETING, ...cloudElora]);
    }
    if (cloudSchedules.length > 0) {
      setPersonalSchedules((prev) => mergeById(cloudSchedules, prev));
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
    if (communityData.petshopProducts.length > 0) {
      setPetshopProducts((prev) => mergeById(communityData.petshopProducts, prev));
    }
    if (communityData.petshopSettings) {
      setPetshopSettings(communityData.petshopSettings);
    }
    if (communityData.petshopOrders.length > 0) {
      setPetshopOrders((prev) => mergeById(communityData.petshopOrders, prev));
    }
    if (communityData.christmasSettings) {
      setChristmasSettings(communityData.christmasSettings);
    }
    if (communityData.mapSettings) {
      setMapSettings(communityData.mapSettings);
    }
    if (communityData.eloraPodcastSettings) {
      setEloraPodcastSettings(communityData.eloraPodcastSettings);
    }
    if (communityData.favoriteLocations.length > 0) {
      setFavoriteLocations((prev) => mergeById(communityData.favoriteLocations, prev));
    }
  }, []);

  // Verify Firestore connection once on startup + listen to Auth readiness gate
  useEffect(() => {
    if (!auth) return;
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
        setCloudHydrating(true);

        try {
          await hydrateCloudWorkspace(firebaseUser.uid, isAdminUser);
        } finally {
          setCloudHydrating(false);
        }

        setCurrentScreen((prev) =>
          prev === 'welcome' || prev === 'register' ? 'beranda' : prev
        );
      } catch (err) {
        setCloudHydrating(false);
        console.error('Auth hydration error:', err);
      }
    });

    return () => unsubscribe();
  }, [hydrateCloudWorkspace]);

  // Real-time podcast live chat & guest join requests listeners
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

  // Real-time WebSocket hub for all shared podcast rooms + guest join requests
  useEffect(() => {
    if (currentScreen !== 'podcast') return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/podcast-room?podcastId=all`;
    let ws: WebSocket | null = null;
    let disposed = false;

    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            items?: unknown[];
          };
          if (msg.type === 'podcasts:sync' && Array.isArray(msg.items)) {
            const serverRooms = (msg.items as PodcastBroadcast[]).map((item) => ({
              ...item,
              isMine: item.hostId === user.uid,
            }));
            const activeEloraIds = new Set(
              serverRooms.filter((r) => r.id.startsWith('pod-elora-')).map((r) => r.id)
            );
            setPodcasts((prev) => {
              const filtered = prev.filter(
                (p) => !p.id.startsWith('pod-elora-') || activeEloraIds.has(p.id)
              );
              return mergeById(serverRooms, filtered);
            });
          } else if (msg.type === 'joinRequests:syncAll' && Array.isArray(msg.items)) {
            setWsJoinRequests(msg.items as PodcastJoinRequest[]);
          }
        } catch {
          // Ignore malformed WS packets
        }
      };
    } catch {
      // Non-fatal WS error
    }

    const unsubCloudPodcasts =
      user.isCloudSynced && auth?.currentUser
        ? subscribeToPodcasts(auth?.currentUser.uid, (cloudPods) => {
            setPodcasts((prev) => mergeById(cloudPods, prev));
          })
        : () => {};

    return () => {
      disposed = true;
      unsubCloudPodcasts();
      try {
        ws?.close();
      } catch {
        // Ignore close error
      }
    };
  }, [currentScreen, user.isCloudSynced, user.uid]);

  // Real-time Firestore guest join requests listeners for active room + all rooms owned by host
  const ownedCloudPodcastIdsKey = useMemo(
    () =>
      podcasts
        .filter(
          (p) =>
            (p.hostId === user.uid || p.isMine) &&
            !p.id.startsWith('pod-seed') &&
            !p.id.startsWith('pod-sched') &&
            !p.id.startsWith('pod-mine') &&
            !p.id.startsWith('pod-elora-') &&
            !p.id.includes('-local-')
        )
        .map((p) => p.id)
        .join(','),
    [podcasts, user.uid]
  );

  useEffect(() => {
    if (currentScreen !== 'podcast' || !user.isCloudSynced || !auth?.currentUser) return;

    const uid = auth?.currentUser.uid;
    const roomIds = new Set<string>();
    if (activePodcastId) roomIds.add(activePodcastId);
    ownedCloudPodcastIdsKey
      .split(',')
      .filter(Boolean)
      .forEach((id) => roomIds.add(id));

    const unsubs: Array<() => void> = [];
    for (const roomId of roomIds) {
      const pod = podcasts.find((p) => p.id === roomId);
      const isHostOrAdmin = Boolean(
        pod && (pod.hostId === uid || pod.isMine || user.role === 'admin')
      );
      const unsub = subscribeToPodcastJoinRequests(
        roomId,
        uid,
        isHostOrAdmin,
        (items) => {
          setCloudJoinRequests((prev) => {
            const others = prev.filter((r) => r.podcastId !== roomId);
            return [...items, ...others];
          });
        },
        pod?.hostId
      );
      unsubs.push(unsub);
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [currentScreen, activePodcastId, ownedCloudPodcastIdsKey, user.isCloudSynced, user.role]);

  // Real-time WebSocket + Firestore hub for public/private Karaoke Duet Rooms
  useEffect(() => {
    if (currentScreen !== 'karaoke') return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/karaoke-rooms`;
    let ws: WebSocket | null = null;
    let disposed = false;

    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            items?: unknown[];
          };
          if (msg.type === 'karaokeRooms:sync' && Array.isArray(msg.items)) {
            const serverRooms = (msg.items as KaraokeRoom[]).map((item) => ({
              ...item,
              isMine: item.hostId === user.uid,
            }));
            setKaraokeRooms((prev) =>
              mergeById(
                serverRooms,
                prev.filter((r) => !r.id.startsWith('kar-room-'))
              )
            );
          } else if (msg.type === 'karaokeDuetRequests:syncAll' && Array.isArray(msg.items)) {
            setWsKaraokeDuetRequests(msg.items as KaraokeDuetRequest[]);
          }
        } catch {
          // Ignore malformed WS packets
        }
      };
    } catch {
      // Non-fatal WS error
    }

    const unsubCloudRooms =
      user.isCloudSynced && auth?.currentUser
        ? subscribeToKaraokeRooms(auth?.currentUser.uid, (cloudRooms) => {
            setKaraokeRooms((prev) => mergeById(cloudRooms, prev));
          })
        : () => {};

    return () => {
      disposed = true;
      unsubCloudRooms();
      try {
        ws?.close();
      } catch {
        // Ignore close error
      }
    };
  }, [currentScreen, user.isCloudSynced, user.uid]);

  const ownedCloudKaraokeRoomIdsKey = useMemo(
    () =>
      karaokeRooms
        .filter((r) => (r.hostId === user.uid || r.isMine) && !r.id.startsWith('kar-room-') && !r.id.includes('-local-'))
        .map((r) => r.id)
        .join(','),
    [karaokeRooms, user.uid]
  );

  useEffect(() => {
    if (currentScreen !== 'karaoke' || !user.isCloudSynced || !auth?.currentUser) return;

    const uid = auth?.currentUser.uid;
    const roomIds = new Set<string>();
    if (activeKaraokeRoomId) roomIds.add(activeKaraokeRoomId);
    ownedCloudKaraokeRoomIdsKey
      .split(',')
      .filter(Boolean)
      .forEach((id) => roomIds.add(id));

    const unsubs: Array<() => void> = [];
    for (const roomId of roomIds) {
      const room = karaokeRooms.find((r) => r.id === roomId);
      const isHostOrAdmin = Boolean(
        room && (room.hostId === uid || room.isMine || user.role === 'admin')
      );
      const unsub = subscribeToKaraokeDuetRequests(
        roomId,
        uid,
        isHostOrAdmin,
        (items) => {
          setCloudKaraokeDuetRequests((prev) => {
            const others = prev.filter((r) => r.roomId !== roomId);
            return [...items, ...others];
          });
        },
        room?.hostId
      );
      unsubs.push(unsub);
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [currentScreen, activeKaraokeRoomId, ownedCloudKaraokeRoomIdsKey, user.isCloudSynced, user.role]);

  // Visitor counter once per browser mount + offline beacon
  useEffect(() => {
    const visitorId = visitorIdRef.current;
    void fetch('/api/analytics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId,
        uid: user.uid,
        displayName: isSignedInLocally ? user.displayName : 'Tamu Lunea',
        username: isSignedInLocally ? user.username : 'tamu',
        screen: currentScreen,
        isAuthenticated: Boolean(user.isCloudSynced),
      }),
    }).catch(() => {});

    const handlePageHide = () => {
      try {
        const blob = new Blob([JSON.stringify({ visitorId })], {
          type: 'application/json',
        });
        navigator.sendBeacon('/api/analytics/offline', blob);
      } catch {
        // Ignore beacon failure on unload
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    return () => window.removeEventListener('pagehide', handlePageHide);
  }, []);

  const latestPresenceRef = useRef({
    uid: user.uid,
    displayName: isSignedInLocally ? user.displayName : 'Tamu Lunea',
    username: isSignedInLocally ? user.username : 'tamu',
    screen: currentScreen,
    isAuthenticated: Boolean(user.isCloudSynced),
  });

  latestPresenceRef.current = {
    uid: user.uid,
    displayName: isSignedInLocally ? user.displayName : 'Tamu Lunea',
    username: isSignedInLocally ? user.username : 'tamu',
    screen: currentScreen,
    isAuthenticated: Boolean(user.isCloudSynced),
  };

  // Stable periodic live heartbeat every 25s
  useEffect(() => {
    const sendHeartbeat = () => {
      const p = latestPresenceRef.current;
      void fetch('/api/analytics/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId: visitorIdRef.current,
          ...p,
        }),
      }).catch(() => {});
    };

    sendHeartbeat();
    const intervalId = window.setInterval(sendHeartbeat, 25_000);
    return () => window.clearInterval(intervalId);
  }, []);

  // Debounced screen-change heartbeat & Firestore presence update (prevents rapid tab-switching spam)
  useEffect(() => {
    const timerId = window.setTimeout(() => {
      const p = latestPresenceRef.current;
      void fetch('/api/analytics/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId: visitorIdRef.current,
          ...p,
        }),
      }).catch(() => {});

      if (auth?.currentUser && user.isCloudSynced) {
        void updateUserPresenceInFirestore(auth?.currentUser.uid, true, currentScreen);
      }
    }, 600);

    return () => window.clearTimeout(timerId);
  }, [currentScreen, user.isCloudSynced]);

  const refreshAdminAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const [analyticsRes, cloudUsers] = await Promise.all([
        fetch('/api/analytics/admin').then((r) => (r.ok ? (r.json() as Promise<AdminAnalyticsSummary>) : null)),
        auth?.currentUser && user.role === 'admin'
          ? loadAdminUsersFromFirestore().catch(() => [])
          : Promise.resolve([]),
      ]);
      if (analyticsRes) {
        setAdminAnalytics(analyticsRes);
      }
      if (cloudUsers.length > 0) {
        setAdminUsers(cloudUsers);
      }
    } catch {
      // Non-fatal analytics refresh error
    } finally {
      setAnalyticsLoading(false);
    }
  }, [user.role]);

  const handleNavigate = (
    screen: ScreenId,
    options?: { tantanganTab?: 'tantangan' | 'polling' }
  ) => {
    if (
      isEloraActiveAnywhere ||
      globalDeviceSettings.globalWakeLock ||
      screen === 'elora' ||
      screen === 'peta' ||
      screen === 'karaoke' ||
      screen === 'podcast'
    ) {
      primeWakeLockFromGesture();
    }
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

  const handleUsernameLogin = async (
    rawUsername: string,
    rawPassword: string,
    mode: 'user' | 'staff' = 'user'
  ): Promise<{ ok: boolean; message?: string }> => {
    if (mode === 'staff') {
      try {
        const res = await fetch('/api/staff/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: rawUsername.trim(), password: rawPassword }),
        });
        const data = (await res.json()) as {
          token?: string;
          account?: StaffAccount;
          error?: string;
        };
        if (!res.ok || !data.token || !data.account) {
          return {
            ok: false,
            message: data.error || 'Username atau kata sandi mitra/staf tidak cocok.',
          };
        }
        staffSessionTokenRef.current = data.token;
        setAuthError(null);
        setUser({
          ...DEFAULT_USER,
          uid: data.account.id,
          username: data.account.username,
          displayName: data.account.displayName,
          bio: `${data.account.divisionName}${data.account.notes ? ` · ${data.account.notes}` : ''}`,
          role: 'user',
          staffRole: data.account.role,
          staffAccountId: data.account.id,
          divisionName: data.account.divisionName,
          isCloudSynced: false,
        });
        setIsSignedInLocally(true);
        handleNavigate('vendor');
        return { ok: true };
      } catch {
        return { ok: false, message: 'Gagal terhubung ke server autentikasi mitra.' };
      }
    }

    const clean = sanitizeUsername(rawUsername);
    const valid = await verifyLocalAccountPassword(clean, rawPassword);
    if (!valid) {
      return { ok: false, message: 'Password tidak sesuai untuk username ini.' };
    }
    staffSessionTokenRef.current = null;
    setAuthError(null);
    const localMeta = getLocalAccountProfileMeta(clean);
    setUser((prev) => ({
      ...prev,
      username: clean,
      displayName:
        localMeta?.displayName ||
        (prev.username === clean && prev.displayName
          ? prev.displayName
          : clean.charAt(0).toUpperCase() + clean.slice(1)),
      email: localMeta?.email !== undefined ? localMeta.email || null : prev.email,
      birthDate: localMeta?.birthDate !== undefined ? localMeta.birthDate || undefined : prev.birthDate,
      staffRole: undefined,
      staffAccountId: undefined,
      divisionName: undefined,
      isCloudSynced: Boolean(auth?.currentUser),
    }));
    const savedLocalSchedules = getLocalAccountSchedules(clean);
    if (savedLocalSchedules) {
      setPersonalSchedules(savedLocalSchedules);
    }
    setIsSignedInLocally(true);
    handleNavigate('beranda');
    return { ok: true };
  };

  const handleCompleteRegistration = async (data: {
    username: string;
    password: string;
    displayName: string;
    email?: string;
    birthDate?: string;
    avatarId: AvatarId;
    syncGoogle: boolean;
  }) => {
    setAuthError(null);
    const cleanUsername = sanitizeUsername(data.username);
    const cleanEmail = data.email?.trim() || null;
    const cleanBirthDate = data.birthDate?.trim() || '';

    if (data.password) {
      await saveLocalAccountPassword(cleanUsername, data.password);
    }
    saveLocalAccountProfileMeta(cleanUsername, {
      displayName: data.displayName,
      email: cleanEmail,
      birthDate: cleanBirthDate,
    });

    if (data.syncGoogle) {
      setAuthLoading(true);
      pendingRegistrationRef.current = {
        username: cleanUsername,
        displayName: data.displayName,
        email: cleanEmail || undefined,
        birthDate: cleanBirthDate || undefined,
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
      email: cleanEmail,
      birthDate: cleanBirthDate || undefined,
      avatarId: data.avatarId,
      isCloudSynced: false,
    }));
    setPersonalSchedules([]);
    setIsSignedInLocally(true);
    handleNavigate('beranda');
  };

  const handleCreatePost = async (
    content: string,
    options?: { mood?: MoodCategoryId; imageDataUrl?: string; allowRandomSpotlight?: boolean }
  ) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    if (!(await ensureSafePublicContent(trimmed, 'public_post'))) {
      return;
    }
    const postAuthorLabel = user.postAlias?.trim() || 'Anonim';
    const allowRandom = options?.allowRandomSpotlight !== false;
    const randomStatus = allowRandom ? 'pending' : 'rejected';

    let id = `post-local-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createCommunityPostInFirestore(
          auth?.currentUser.uid,
          postAuthorLabel,
          trimmed,
          {
            mood: options?.mood,
            imageDataUrl: options?.imageDataUrl,
            allowRandomSpotlight: allowRandom,
            randomSpotlightStatus: randomStatus,
          }
        );
        void updateUserProfileInFirestore(auth?.currentUser.uid, {
          postsCount: user.postsCount + 1,
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newPost: CommunityPost = {
      id,
      authorId: auth?.currentUser?.uid || user.uid,
      authorLabel: postAuthorLabel,
      timeLabel: 'Baru saja',
      content: trimmed,
      mood: options?.mood,
      imageKey: 'none',
      imageDataUrl: options?.imageDataUrl,
      likesCount: 0,
      commentsCount: 0,
      isLiked: false,
      isBookmarked: false,
      isChallengeFeatured: false,
      pointsReward: 10,
      allowRandomSpotlight: allowRandom,
      randomSpotlightStatus: randomStatus,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    setUser((prev) => ({ ...prev, postsCount: prev.postsCount + 1 }));
  };

  const handleDeletePost = async (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (spotlightOffer?.sourceType === 'post' && spotlightOffer.sourceId === postId) {
      setSpotlightOffer(null);
    }
    if (target && (target.authorId === user.uid || target.authorId === 'me' || target.authorId === 'local-dreamer')) {
      setUser((prev) => ({ ...prev, postsCount: Math.max(0, prev.postsCount - 1) }));
    }
    if (auth?.currentUser) {
      await deleteCommunityPostInFirestore(postId);
    }
  };

  const handleReportPost = async (postId: string, reason: string) => {
    const id = auth?.currentUser
      ? await createReportInFirestore(auth?.currentUser.uid, 'Postingan Komunitas', `${reason} (ID: ${postId})`)
      : `rep-local-${Date.now()}`;
    const newRep: ModerationReport = {
      id,
      reporterId: auth?.currentUser?.uid || user.uid,
      targetType: 'Postingan Komunitas',
      reason,
      status: 'Menunggu',
      createdAtLabel: 'Baru saja',
    };
    setReports((prev) => [newRep, ...prev]);
  };

  const handleExpandComments = async (postId: string) => {
    if (!auth?.currentUser) return;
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

    if (auth?.currentUser) {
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

  const commitApprovedComment = (postId: string, trimmed: string) => {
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
              authorId: auth?.currentUser?.uid || user.uid,
              authorLabel: user.displayName || 'Dreamer',
              content: trimmed,
              createdAtLabel: 'Baru saja',
            },
          ],
        };
      })
    );

    if (auth?.currentUser) {
      void addPostCommentInFirestore(
        postId,
        auth?.currentUser.uid,
        user.displayName || 'Dreamer',
        trimmed
      );
    }
  };

  const handleAddComment = (postId: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const quickMod = moderateEloraText(trimmed, 'comment');
    if (!quickMod.allowed) {
      showEloraGuardianNotice(quickMod.reason);
      return;
    }
    void (async () => {
      if (!(await ensureSafePublicContent(trimmed, 'comment'))) return;
      commitApprovedComment(postId, trimmed);
    })();
  };

  const handleSubmitChallengeComment = (postId: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const quickMod = moderateEloraText(trimmed, 'comment');
    if (!quickMod.allowed) {
      showEloraGuardianNotice(quickMod.reason);
      return;
    }
    void (async () => {
      if (!(await ensureSafePublicContent(trimmed, 'comment'))) return;
      commitApprovedComment(postId, trimmed);
      const nextPoints = user.kindnessPoints + 15;
      setUser((prev) => ({ ...prev, kindnessPoints: nextPoints }));
      if (auth?.currentUser) {
        void updateUserProfileInFirestore(auth?.currentUser.uid, {
          kindnessPoints: nextPoints,
        });
      }
    })();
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
    if (auth?.currentUser) {
      void voteCommunityPollInFirestore(poll.id, auth?.currentUser.uid, optionId);
      void updateUserProfileInFirestore(auth?.currentUser.uid, {
        kindnessPoints: nextPoints,
      });
    }
  };

  const handleSendEloraMessage = async (text: string, mode: 'chat' | 'voice', mood?: string) => {
    const rawTrimmed = text.trim();
    if (!rawTrimmed || eloraSending) return;

    const localMod = moderateEloraText(rawTrimmed, 'elora_chat');
    const trimmed = localMod.allowed ? rawTrimmed : localMod.sanitizedText;
    if (!localMod.allowed) {
      showEloraGuardianNotice(
        'Elora menyaring kata kasar/cacian pada pesanmu agar ruang konsultasi tetap aman dan tenang.'
      );
    }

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

    if (auth?.currentUser) {
      void saveEloraMessageInFirestore(auth?.currentUser.uid, 'user', trimmed, timeLabel);
    }

    try {
      const appContextPayload: EloraAppContextPayload = {
        userId: user.uid,
        currentScreen,
        isDark,
        userRole: user.role,
        staffRole: user.staffRole,
        voiceName: eloraVoiceName,
        patientListeningMode: eloraPatientMode,
        notifDaily: user.notifDaily,
        notifCommunity: user.notifCommunity,
        globalWakeLock: globalDeviceSettings.globalWakeLock,
        preferredTravelMode: globalDeviceSettings.preferredTravelMode,
        bluetoothDeviceName: bluetoothConnection?.connected
          ? bluetoothConnection.name
          : globalDeviceSettings.bluetoothDeviceName || null,
        todayDate: toLocalIsoDate(new Date()),
        richContext: eloraRichContext,
      };
      const response = await fetch('/api/elora/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot,
          userName: user.displayName,
          mode,
          mood,
          upcomingSchedules: formatUpcomingSchedulesSummaryForElora(personalSchedules),
          appContext: appContextPayload,
        }),
      });
      const payload = (await response.json()) as {
        reply?: string;
        sources?: EloraMessage['sources'];
        appActions?: EloraAppAction[];
        moderationNotice?: boolean;
        error?: string;
      };
      if (!response.ok || !payload.reply) {
        throw new Error(
          payload.error || 'Elora sedang beristirahat sejenak. Coba beberapa saat lagi.'
        );
      }

      if (Array.isArray(payload.appActions) && payload.appActions.length > 0) {
        executeEloraAppActionsRef.current(payload.appActions);
      }

      const replyTime = nowTimeLabel();
      const modelMsg: EloraMessage = {
        id: `elora-m-${Date.now()}`,
        role: 'model',
        text: payload.reply,
        timeLabel: replyTime,
        sources: Array.isArray(payload.sources) ? payload.sources : undefined,
        isModerationNotice: Boolean(payload.moderationNotice),
      };
      setEloraMessages((prev) => [...prev, modelMsg]);

      if (auth?.currentUser) {
        void saveEloraMessageInFirestore(auth?.currentUser.uid, 'model', payload.reply, replyTime);
      }
    } catch (err) {
      setEloraError(
        err instanceof Error ? err.message : 'Gagal terhubung ke Elora AI.'
      );
    } finally {
      setEloraSending(false);
    }
  };

  const handleAppendEloraVoiceTurn = useCallback((role: 'user' | 'model', text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const timeLabel = nowTimeLabel();
    const newMsg: EloraMessage = {
      id: `elora-live-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role,
      text: trimmed,
      timeLabel,
    };
    setEloraMessages((prev) => [...prev, newMsg]);
    if (auth?.currentUser) {
      void saveEloraMessageInFirestore(auth?.currentUser.uid, role, trimmed, timeLabel);
    }
  }, []);

  const handleClearEloraHistory = useCallback(async () => {
    setEloraMessages([INITIAL_ELORA_GREETING]);
    setCompanionTurns([]);
    setEloraError(null);
    if (auth?.currentUser) {
      try {
        await clearEloraMessagesInFirestore(auth.currentUser.uid);
      } catch (err) {
        console.error('Gagal menghapus riwayat chat Elora di Firestore:', err);
      }
    }
  }, []);

  const handleToggleFavoriteDiary = (id: string) => {
    const target = diaries.find((d) => d.id === id);
    const nextFav = target ? !target.isFavorite : true;
    setDiaries((prev) =>
      prev.map((d) => (d.id === id ? { ...d, isFavorite: !d.isFavorite } : d))
    );
    if (auth?.currentUser) {
      void toggleDiaryFavoriteInFirestore(id, nextFav);
    }
  };

  const handleCreateDiary = async (data: {
    title: string;
    content: string;
    entryType?: DiaryEntryType;
    visibility: 'pribadi' | 'publik';
    mood?: MoodCategoryId;
    imageDataUrl?: string;
    allowRandomSpotlight?: boolean;
  }) => {
    if (
      data.visibility === 'publik' &&
      !(await ensureSafePublicContent(`${data.title}\n${data.content}`, 'diary'))
    ) {
      return;
    }
    const entryType: DiaryEntryType = data.entryType === 'ide' ? 'ide' : 'curhat';
    const dateLabel = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const imageKey: DiaryEntry['imageKey'] =
      data.imageDataUrl ? 'none' : data.visibility === 'publik' ? 'lake' : 'sunset';
    const allowRandom = entryType === 'ide' ? false : data.allowRandomSpotlight !== false;
    const randomStatus = allowRandom ? 'pending' : 'rejected';

    let id = `diary-local-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createDiaryInFirestore({
          authorId: auth?.currentUser.uid,
          authorName: user.displayName,
          title: data.title,
          content: data.content,
          entryType,
          visibility: data.visibility,
          isFavorite: false,
          mood: data.mood,
          imageKey,
          imageDataUrl: data.imageDataUrl,
          allowRandomSpotlight: allowRandom,
          randomSpotlightStatus: randomStatus,
          dateLabel,
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newEntry: DiaryEntry = {
      id,
      authorId: auth?.currentUser?.uid || user.uid,
      authorName: user.displayName,
      title: data.title,
      content: data.content,
      entryType,
      visibility: data.visibility,
      isFavorite: false,
      mood: data.mood,
      imageKey,
      imageDataUrl: data.imageDataUrl,
      allowRandomSpotlight: allowRandom,
      randomSpotlightStatus: randomStatus,
      dateLabel,
      createdAtMs: Date.now(),
    };
    setDiaries((prev) => [newEntry, ...prev]);
  };

  const handleUpdateDiary = async (
    id: string,
    data: {
      title: string;
      content: string;
      entryType?: DiaryEntryType;
      visibility: 'pribadi' | 'publik';
      mood?: MoodCategoryId;
      imageDataUrl?: string;
      allowRandomSpotlight?: boolean;
    }
  ) => {
    if (
      data.visibility === 'publik' &&
      !(await ensureSafePublicContent(`${data.title}\n${data.content}`, 'diary'))
    ) {
      return;
    }
    const nextStatus =
      data.allowRandomSpotlight === false
        ? 'rejected'
        : data.allowRandomSpotlight === true
        ? 'pending'
        : undefined;
    setDiaries((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              title: data.title,
              content: data.content,
              entryType: data.entryType ?? d.entryType,
              visibility: data.visibility,
              mood: data.mood ?? d.mood,
              imageDataUrl: data.imageDataUrl !== undefined ? data.imageDataUrl || undefined : d.imageDataUrl,
              allowRandomSpotlight:
                data.allowRandomSpotlight !== undefined ? data.allowRandomSpotlight : d.allowRandomSpotlight,
              randomSpotlightStatus: nextStatus || d.randomSpotlightStatus,
            }
          : d
      )
    );
    if (auth?.currentUser) {
      await updateDiaryInFirestore(id, {
        ...data,
        randomSpotlightStatus: nextStatus,
      });
    }
  };

  const handleDeleteDiary = async (id: string) => {
    setDiaries((prev) => prev.filter((d) => d.id !== id));
    if (spotlightOffer?.sourceType === 'diary' && spotlightOffer.sourceId === id) {
      setSpotlightOffer(null);
    }
    if (auth?.currentUser) {
      await deleteDiaryInFirestore(id);
    }
  };

  const spotlightOfferRef = useRef<RandomSpotlightOffer | null>(spotlightOffer);
  spotlightOfferRef.current = spotlightOffer;

  // Automatically pick a random eligible curhat/diary spotlight proposal if none active
  useEffect(() => {
    if (!isSignedInLocally) return;
    const currentOffer = spotlightOfferRef.current;
    if (currentOffer) {
      const stillExists =
        currentOffer.sourceType === 'diary'
          ? diaries.some(
              (d) =>
                d.id === currentOffer.sourceId &&
                d.randomSpotlightStatus !== 'rejected' &&
                d.randomSpotlightStatus !== 'accepted'
            )
          : posts.some(
              (p) =>
                p.id === currentOffer.sourceId &&
                p.randomSpotlightStatus !== 'rejected' &&
                p.randomSpotlightStatus !== 'accepted'
            );
      if (stillExists) return;
    }

    const nextOffer = pickRandomSpotlightOffer({
      diaries,
      posts,
      userUid: user.uid,
    });
    if (!currentOffer && !nextOffer) return;
    if (
      currentOffer &&
      nextOffer &&
      currentOffer.sourceType === nextOffer.sourceType &&
      currentOffer.sourceId === nextOffer.sourceId
    ) {
      return;
    }
    setSpotlightOffer(nextOffer);
  }, [isSignedInLocally, diaries, posts, user.uid]);

  const handleRerollSpotlightOffer = useCallback(
    (preferredSource?: 'diary' | 'post') => {
      setSpotlightFeedback(null);
      const excludeKey = spotlightOffer
        ? `${spotlightOffer.sourceType}:${spotlightOffer.sourceId}`
        : undefined;
      const next = pickRandomSpotlightOffer({
        diaries,
        posts,
        userUid: user.uid,
        preferredSource,
        excludeKey,
      });
      setSpotlightOffer(next);
      if (!next) {
        setSpotlightFeedback({
          status: 'rejected',
          message: 'Belum ada curhatan atau diary baru yang menunggu persetujuan acak sistem.',
        });
      }
    },
    [diaries, posts, user.uid, spotlightOffer]
  );

  const handlePublishSpotlightEntry = async (params: {
    sourceType: 'diary' | 'post';
    sourceId: string;
    content: string;
    imageDataUrl?: string;
    imageKey?: 'sunset' | 'flowers' | 'lake' | 'none';
    target: RandomSpotlightTarget;
    proposedPollQuestion?: string;
    proposedPollOptions?: [string, string, string];
  }) => {
    const anonAuthor = user.postAlias?.trim() || 'Anonim';
    const uid = auth?.currentUser?.uid || user.uid;

    if (params.sourceType === 'diary') {
      setDiaries((prev) =>
        prev.map((d) =>
          d.id === params.sourceId
            ? {
                ...d,
                allowRandomSpotlight: true,
                randomSpotlightStatus: 'accepted',
                spotlightTarget: params.target,
              }
            : d
        )
      );
      if (auth?.currentUser) {
        void updateDiarySpotlightInFirestore(params.sourceId, {
          allowRandomSpotlight: true,
          randomSpotlightStatus: 'accepted',
          spotlightTarget: params.target,
        });
      }
    } else {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === params.sourceId
            ? {
                ...p,
                allowRandomSpotlight: true,
                randomSpotlightStatus: 'accepted',
                spotlightTarget: params.target,
                isChallengeFeatured: params.target === 'tantangan' ? true : p.isChallengeFeatured,
                pointsReward: params.target === 'tantangan' ? 15 : p.pointsReward,
              }
            : p
        )
      );
      if (auth?.currentUser) {
        void updateCommunityPostSpotlightInFirestore(params.sourceId, {
          allowRandomSpotlight: true,
          randomSpotlightStatus: 'accepted',
          spotlightTarget: params.target,
          isChallengeFeatured: params.target === 'tantangan' ? true : undefined,
        });
      }
    }

    if (params.target === 'tantangan') {
      if (params.sourceType === 'diary') {
        const sourceDiary = diaries.find((d) => d.id === params.sourceId);
        const mappedImageKey: CommunityPost['imageKey'] =
          params.imageKey === 'lake' || params.imageKey === 'sunset' ? params.imageKey : 'none';
        let postId = `post-challenge-local-${Date.now()}`;
        if (auth?.currentUser) {
          try {
            postId = await createCommunityPostInFirestore(
              auth?.currentUser.uid,
              anonAuthor,
              params.content,
              {
                mood: sourceDiary?.mood,
                imageDataUrl: params.imageDataUrl,
                imageKey: mappedImageKey,
                isChallengeFeatured: true,
                pointsReward: 15,
                allowRandomSpotlight: true,
                randomSpotlightStatus: 'accepted',
                spotlightTarget: 'tantangan',
                sourceDiaryId: params.sourceId,
              }
            );
          } catch (err) {
            console.error(err);
          }
        }
        const challengeCreated: CommunityPost = {
          id: postId,
          authorId: uid,
          authorLabel: anonAuthor,
          timeLabel: 'Tantangan Pilihan Acak',
          content: params.content,
          mood: sourceDiary?.mood,
          imageKey: mappedImageKey,
          imageDataUrl: params.imageDataUrl,
          likesCount: 0,
          commentsCount: 0,
          isLiked: false,
          isBookmarked: false,
          isChallengeFeatured: true,
          pointsReward: 15,
          allowRandomSpotlight: true,
          randomSpotlightStatus: 'accepted',
          spotlightTarget: 'tantangan',
          sourceDiaryId: params.sourceId,
          comments: [],
        };
        setPosts((prev) => [challengeCreated, ...prev]);
      } else {
        // Move accepted curhat post to the top as the active featured challenge
        setPosts((prev) => {
          const picked = prev.find((p) => p.id === params.sourceId);
          if (!picked) return prev;
          const updated: CommunityPost = {
            ...picked,
            isChallengeFeatured: true,
            pointsReward: 15,
            randomSpotlightStatus: 'accepted',
            spotlightTarget: 'tantangan',
          };
          return [updated, ...prev.filter((p) => p.id !== params.sourceId)];
        });
      }

      setSpotlightFeedback({
        status: 'accepted',
        message: 'Diterima! Catatanmu sekarang tampil secara anonim di Tantangan Harian (+15 Poin).',
      });
    } else {
      const { buildPollFromText } = await import('./lib/spotlightGenerator');
      const drafted =
        params.proposedPollQuestion && params.proposedPollOptions
          ? { question: params.proposedPollQuestion, options: params.proposedPollOptions }
          : buildPollFromText(params.content);

      let pollId = `poll-local-${Date.now()}`;
      if (auth?.currentUser) {
        try {
          pollId = await createCommunityPollInFirestore({
            authorId: auth?.currentUser.uid,
            sourceLabel: `Dari ${params.sourceType === 'diary' ? 'Diary' : 'Curhat'} Anonim Komunitas`,
            imageDataUrl: params.imageDataUrl,
            question: drafted.question,
            labelA: drafted.options[0],
            labelB: drafted.options[1],
            labelC: drafted.options[2],
          });
        } catch (err) {
          console.error(err);
        }
      }

      setPoll({
        id: pollId,
        authorId: uid,
        sourceLabel: `Dari ${params.sourceType === 'diary' ? 'Diary' : 'Curhat'} Anonim Komunitas`,
        imageDataUrl: params.imageDataUrl,
        question: drafted.question,
        options: [
          { id: 'a', label: drafted.options[0], votes: 0 },
          { id: 'b', label: drafted.options[1], votes: 0 },
          { id: 'c', label: drafted.options[2], votes: 0 },
        ],
        votedOptionId: null,
      });

      setSpotlightFeedback({
        status: 'accepted',
        message: 'Diterima! Curhatanmu telah dijadikan Jejak Pendapat baru untuk komunitas.',
      });
    }
  };

  const handleAcceptSpotlightOffer = async (offer: RandomSpotlightOffer) => {
    await handlePublishSpotlightEntry(offer);
    setSpotlightOffer(null);
  };

  const handleRejectSpotlightOffer = async (offer: RandomSpotlightOffer) => {
    if (offer.sourceType === 'diary') {
      setDiaries((prev) =>
        prev.map((d) =>
          d.id === offer.sourceId
            ? { ...d, allowRandomSpotlight: false, randomSpotlightStatus: 'rejected' }
            : d
        )
      );
      if (auth?.currentUser) {
        void updateDiarySpotlightInFirestore(offer.sourceId, {
          allowRandomSpotlight: false,
          randomSpotlightStatus: 'rejected',
        });
      }
    } else {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === offer.sourceId
            ? { ...p, allowRandomSpotlight: false, randomSpotlightStatus: 'rejected' }
            : p
        )
      );
      if (auth?.currentUser) {
        void updateCommunityPostSpotlightInFirestore(offer.sourceId, {
          allowRandomSpotlight: false,
          randomSpotlightStatus: 'rejected',
        });
      }
    }

    setSpotlightOffer(null);
    setSpotlightFeedback({
      status: 'rejected',
      message: 'Ditolak. Catatan ini tetap aman dan tidak akan diposting ke Tantangan Harian atau Jejak Pendapat.',
    });
  };

  const handleRespondEntrySpotlight = async (
    sourceType: 'diary' | 'post',
    sourceId: string,
    decision: 'accept' | 'reject',
    target: RandomSpotlightTarget = 'tantangan'
  ) => {
    if (decision === 'reject') {
      if (sourceType === 'diary') {
        setDiaries((prev) =>
          prev.map((d) =>
            d.id === sourceId
              ? { ...d, allowRandomSpotlight: false, randomSpotlightStatus: 'rejected' }
              : d
          )
        );
        if (auth?.currentUser) {
          void updateDiarySpotlightInFirestore(sourceId, {
            allowRandomSpotlight: false,
            randomSpotlightStatus: 'rejected',
          });
        }
      } else {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === sourceId
              ? { ...p, allowRandomSpotlight: false, randomSpotlightStatus: 'rejected', isChallengeFeatured: false }
              : p
          )
        );
        if (auth?.currentUser) {
          void updateCommunityPostSpotlightInFirestore(sourceId, {
            allowRandomSpotlight: false,
            randomSpotlightStatus: 'rejected',
            isChallengeFeatured: false,
          });
        }
      }
      if (spotlightOffer?.sourceType === sourceType && spotlightOffer.sourceId === sourceId) {
        setSpotlightOffer(null);
      }
      setSpotlightFeedback({
        status: 'rejected',
        message: 'Pilihan acak untuk catatan ini ditolak. Tetap terjaga privat untukmu.',
      });
      return;
    }

    if (sourceType === 'diary') {
      const entry = diaries.find((d) => d.id === sourceId);
      if (!entry) return;
      await handlePublishSpotlightEntry({
        sourceType: 'diary',
        sourceId,
        content: entry.content,
        imageDataUrl: entry.imageDataUrl,
        imageKey: entry.imageKey,
        target,
      });
    } else {
      const post = posts.find((p) => p.id === sourceId);
      if (!post) return;
      await handlePublishSpotlightEntry({
        sourceType: 'post',
        sourceId,
        content: post.content,
        imageDataUrl: post.imageDataUrl,
        imageKey: post.imageKey,
        target,
      });
    }
  };

  const handleDeletePoll = async (pollId: string) => {
    setPoll(INITIAL_POLL);
    if (auth?.currentUser) {
      await deleteCommunityPollInFirestore(pollId);
    }
  };

  const handleAddKaraokePlaylist = async (
    name: string,
    songsCountLabel: string,
    options?: {
      visibility?: 'saya' | 'publik';
      youtubeUrl?: string;
      youtubeVideoId?: string;
      imageKey?: KaraokePlaylist['imageKey'];
      onCreated?: (createdId: string) => void;
    }
  ): Promise<void> => {
    const visibility = options?.visibility || 'saya';
    if (!(await ensureSafePublicContent(`${name} ${songsCountLabel}`, 'karaoke'))) {
      return;
    }
    const youtubeUrl = options?.youtubeUrl;
    const youtubeVideoId = options?.youtubeVideoId;
    const imageKey = options?.imageKey || 'stage';
    const karaokeOwnerLabel = user.karaokeAlias?.trim() || user.displayName;

    let id = `kar-local-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createKaraokePlaylistInFirestore({
          ownerId: auth?.currentUser.uid,
          ownerLabel: karaokeOwnerLabel,
          name,
          songsCountLabel,
          visibility,
          imageKey,
          youtubeUrl,
          youtubeVideoId,
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newPlaylist: KaraokePlaylist = {
      id,
      ownerId: auth?.currentUser?.uid || user.uid,
      ownerLabel: karaokeOwnerLabel,
      name,
      songsCountLabel,
      visibility,
      imageKey,
      youtubeUrl,
      youtubeVideoId,
      durationSec: 210,
      sampleLyrics: youtubeVideoId
        ? [
            `Memutar lagu YouTube untuk ${name}...`,
            'Nyanyikan dengan mikrofonmu sesuai irama video...',
            'Rekam suaramu kapan saja di Lunea Karaoke Room.',
          ]
        : [
            `Menyanyikan lagu pilihan dari ${name}...`,
            'Lepaskan beban pikiran lewat alunan nada yang hangat...',
            'Lunea selalu menjadi ruang aman untuk suaramu.',
          ],
    };
    setPlaylists((prev) =>
      prev.some(
        (pl) =>
          pl.id === newPlaylist.id ||
          (youtubeVideoId && pl.youtubeVideoId === youtubeVideoId)
      )
        ? prev
        : [newPlaylist, ...prev]
    );
    options?.onCreated?.(id);
  };

  const handleTogglePlaylistVisibility = async (
    playlistId: string,
    nextVis: 'saya' | 'publik'
  ) => {
    setPlaylists((prev) =>
      prev.map((pl) => (pl.id === playlistId ? { ...pl, visibility: nextVis } : pl))
    );
    if (auth?.currentUser) {
      await toggleKaraokePlaylistVisibilityInFirestore(playlistId, nextVis);
    }
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
    if (auth?.currentUser) {
      await deleteKaraokePlaylistInFirestore(playlistId);
    }
  };

  const handleSaveKaraokeRoom = async (config: {
    roomId?: string;
    title: string;
    songTitle: string;
    playlistId?: string;
    privacyMode: 'public' | 'private';
    allowDuetRequests: boolean;
    invitedPartnerName?: string;
  }): Promise<string> => {
    const karaokeHostName = user.karaokeAlias?.trim() || user.displayName;
    const hostId = auth?.currentUser?.uid || user.uid;
    const existing = config.roomId ? karaokeRooms.find((r) => r.id === config.roomId) : undefined;
    const trimmedTitle = config.title.trim() || `Room Duet ${karaokeHostName}`;
    const trimmedSong = config.songTitle.trim() || 'Lagu Pilihan';
    const trimmedInvite = config.invitedPartnerName?.trim() || undefined;
    if (
      !(await ensureSafePublicContent(
        `${trimmedTitle} ${trimmedSong} ${trimmedInvite || ''}`,
        'karaoke'
      ))
    ) {
      return config.roomId || '';
    }

    if (existing) {
      const updatedRoom: KaraokeRoom = {
        ...existing,
        hostName: karaokeHostName,
        hostAvatarId: user.avatarId,
        title: trimmedTitle,
        songTitle: trimmedSong,
        playlistId: config.playlistId ?? existing.playlistId,
        privacyMode: config.privacyMode,
        allowDuetRequests: config.allowDuetRequests,
        invitedPartnerName: trimmedInvite,
        maxDuetGuests: 1,
        isActive: true,
        isMine: true,
      };
      setKaraokeRooms((prev) => prev.map((r) => (r.id === existing.id ? updatedRoom : r)));

      if (auth?.currentUser && !existing.id.startsWith('kar-room-') && !existing.id.includes('-local-')) {
        await updateKaraokeRoomSettingsInFirestore(existing.id, {
          title: trimmedTitle,
          songTitle: trimmedSong,
          playlistId: config.playlistId,
          privacyMode: config.privacyMode,
          allowDuetRequests: config.allowDuetRequests,
          invitedPartnerName: trimmedInvite || '',
          isActive: true,
        });
      } else {
        await fetch(`/api/karaoke-rooms/${encodeURIComponent(existing.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: trimmedTitle,
            songTitle: trimmedSong,
            playlistId: config.playlistId,
            privacyMode: config.privacyMode,
            allowDuetRequests: config.allowDuetRequests,
            invitedPartnerName: trimmedInvite || '',
            isActive: true,
          }),
        }).catch(() => {});
      }
      return existing.id;
    }

    let id = `kar-room-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createKaraokeRoomInFirestore({
          hostId: auth?.currentUser.uid,
          hostName: karaokeHostName,
          hostAvatarId: user.avatarId,
          title: trimmedTitle,
          songTitle: trimmedSong,
          playlistId: config.playlistId,
          privacyMode: config.privacyMode,
          allowDuetRequests: config.allowDuetRequests,
          invitedPartnerName: trimmedInvite,
          maxDuetGuests: 1,
          isActive: true,
          listenersCount: 1,
        });
      } catch (err) {
        console.error(err);
      }
    } else {
      try {
        const res = await fetch('/api/karaoke-rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id,
            hostId,
            hostName: karaokeHostName,
            hostAvatarId: user.avatarId,
            title: trimmedTitle,
            songTitle: trimmedSong,
            playlistId: config.playlistId,
            privacyMode: config.privacyMode,
            allowDuetRequests: config.allowDuetRequests,
            invitedPartnerName: trimmedInvite,
            maxDuetGuests: 1,
            isActive: true,
            listenersCount: 1,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { item?: KaraokeRoom };
          if (data.item?.id) id = data.item.id;
        }
      } catch {
        // Non-fatal server fallback
      }
    }

    const newRoom: KaraokeRoom = {
      id,
      hostId,
      hostName: karaokeHostName,
      hostAvatarId: user.avatarId,
      title: trimmedTitle,
      songTitle: trimmedSong,
      playlistId: config.playlistId,
      privacyMode: config.privacyMode,
      allowDuetRequests: config.allowDuetRequests,
      invitedPartnerName: trimmedInvite,
      maxDuetGuests: 1,
      isActive: true,
      listenersCount: 1,
      isMine: true,
    };
    setKaraokeRooms((prev) => [newRoom, ...prev.filter((r) => r.id !== id)]);
    setActiveKaraokeRoomId(id);
    return id;
  };

  const handleDeleteKaraokeRoom = async (roomId: string) => {
    setKaraokeRooms((prev) => prev.filter((r) => r.id !== roomId));
    setActiveKaraokeRoomId((prev) => (prev === roomId ? null : prev));
    if (auth?.currentUser && !roomId.startsWith('kar-room-') && !roomId.includes('-local-')) {
      await deleteKaraokeRoomInFirestore(roomId);
    } else {
      await fetch(`/api/karaoke-rooms/${encodeURIComponent(roomId)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  };

  const handleRequestKaraokeDuet = async (room: KaraokeRoom, note?: string) => {
    const requesterName = user.karaokeAlias?.trim() || user.displayName;
    if (note && !(await ensureSafePublicContent(`${requesterName} ${note}`, 'karaoke'))) {
      return;
    }
    const requesterId = auth?.currentUser?.uid || user.uid;
    const isServerOnlyRoom = room.id.startsWith('kar-room-') || room.id.includes('-local-');

    const fbUser = auth?.currentUser;
    if (fbUser && !isServerOnlyRoom) {
      const reqId = await submitKaraokeDuetRequestInFirestore({
        roomId: room.id,
        hostId: room.hostId,
        requesterId: fbUser.uid,
        requesterName,
        avatarId: user.avatarId,
        note,
      });
      setCloudKaraokeDuetRequests((prev) => [
        {
          id: reqId,
          roomId: room.id,
          hostId: room.hostId,
          requesterId: fbUser.uid,
          requesterName,
          avatarId: user.avatarId,
          note,
          status: 'Menunggu',
          createdAtLabel: nowTimeLabel(),
        },
        ...prev.filter((r) => !(r.roomId === room.id && r.requesterId === fbUser.uid)),
      ]);
      return;
    }

    try {
      const res = await fetch(`/api/karaoke-rooms/${encodeURIComponent(room.id)}/duet-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostId: room.hostId,
          requesterId,
          requesterName,
          avatarId: user.avatarId,
          note,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { item?: KaraokeDuetRequest };
        if (data.item) {
          setWsKaraokeDuetRequests((prev) => [
            data.item!,
            ...prev.filter((r) => !(r.roomId === room.id && r.requesterId === requesterId)),
          ]);
        }
      }
    } catch {
      setWsKaraokeDuetRequests((prev) => [
        {
          id: `kdr-${Date.now()}`,
          roomId: room.id,
          hostId: room.hostId,
          requesterId,
          requesterName,
          avatarId: user.avatarId,
          note,
          status: 'Menunggu',
          createdAtLabel: nowTimeLabel(),
        },
        ...prev.filter((r) => !(r.roomId === room.id && r.requesterId === requesterId)),
      ]);
    }
  };

  const handleRespondKaraokeDuetRequest = async (
    roomId: string,
    requestId: string,
    status: 'Disetujui' | 'Ditolak' | 'Selesai'
  ) => {
    const targetReq = karaokeDuetRequests.find((r) => r.id === requestId);
    const previousApproved =
      status === 'Disetujui'
        ? karaokeDuetRequests.filter((r) => r.roomId === roomId && r.id !== requestId && r.status === 'Disetujui')
        : [];

    const applyLocalStatus = (list: KaraokeDuetRequest[]) =>
      list.map((r) => {
        if (r.id === requestId) return { ...r, status };
        if (status === 'Disetujui' && r.roomId === roomId && r.status === 'Disetujui') {
          return { ...r, status: 'Selesai' as const };
        }
        return r;
      });

    setCloudKaraokeDuetRequests(applyLocalStatus);
    setWsKaraokeDuetRequests(applyLocalStatus);

    if (targetReq) {
      setKaraokeRooms((prev) =>
        prev.map((room) => {
          if (room.id !== roomId) return room;
          if (status === 'Disetujui') {
            return {
              ...room,
              activePartnerId: targetReq.requesterId,
              activePartnerName: targetReq.requesterName,
            };
          }
          if (room.activePartnerId === targetReq.requesterId) {
            return {
              ...room,
              activePartnerId: undefined,
              activePartnerName: undefined,
            };
          }
          return room;
        })
      );
    }

    if (auth?.currentUser && !requestId.startsWith('kdr-')) {
      for (const old of previousApproved) {
        if (!old.id.startsWith('kdr-')) {
          await updateKaraokeDuetRequestStatusInFirestore(roomId, old.id, 'Selesai');
        }
      }
      await updateKaraokeDuetRequestStatusInFirestore(roomId, requestId, status);
      if (targetReq) {
        await updateKaraokeRoomSettingsInFirestore(
          roomId,
          status === 'Disetujui'
            ? {
                activePartnerId: targetReq.requesterId,
                activePartnerName: targetReq.requesterName,
              }
            : {
                activePartnerId: '',
                activePartnerName: '',
              }
        );
      }
    } else {
      await fetch(
        `/api/karaoke-rooms/${encodeURIComponent(roomId)}/duet-requests/${encodeURIComponent(requestId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        }
      ).catch(() => {});
    }
  };

  const handleCancelKaraokeDuetRequest = async (roomId: string, requestId: string) => {
    const targetReq = karaokeDuetRequests.find((r) => r.id === requestId);
    setCloudKaraokeDuetRequests((prev) => prev.filter((r) => r.id !== requestId));
    setWsKaraokeDuetRequests((prev) => prev.filter((r) => r.id !== requestId));

    if (targetReq) {
      setKaraokeRooms((prev) =>
        prev.map((room) =>
          room.id === roomId && room.activePartnerId === targetReq.requesterId
            ? { ...room, activePartnerId: undefined, activePartnerName: undefined }
            : room
        )
      );
    }

    if (auth?.currentUser && !requestId.startsWith('kdr-')) {
      await cancelKaraokeDuetRequestInFirestore(roomId, requestId);
      if (targetReq && targetReq.status === 'Disetujui') {
        await updateKaraokeRoomSettingsInFirestore(roomId, {
          activePartnerId: '',
          activePartnerName: '',
        });
      }
    } else {
      await fetch(
        `/api/karaoke-rooms/${encodeURIComponent(roomId)}/duet-requests/${encodeURIComponent(requestId)}`,
        { method: 'DELETE' }
      ).catch(() => {});
    }
  };

  const handleTogglePodcastRemind = (id: string) => {
    setPodcasts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isReminded: !p.isReminded } : p))
    );
  };

  const handleCreatePodcast = async (config: PodcastRoomConfig): Promise<string> => {
    const podcastHostName = user.podcastAlias?.trim() || user.displayName;
    if (
      !(await ensureSafePublicContent(
        `${config.title} ${config.theme} ${config.invitedGuests.join(' ')}`,
        'podcast'
      ))
    ) {
      return '';
    }
    const hostId = auth?.currentUser?.uid || user.uid;
    const resolvedSchedule = config.startLiveNow ? 'Sedang Mengudara' : config.scheduleLabel;
    const resolvedTheme = config.theme.trim() || 'Self-Care & Ketenangan';
    let id = `pod-local-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createPodcastInFirestore({
          hostId: auth?.currentUser.uid,
          hostName: podcastHostName,
          title: config.title,
          theme: resolvedTheme,
          category: resolvedTheme,
          durationLabel: '30 mnt',
          scheduleLabel: resolvedSchedule,
          listenersCount: config.startLiveNow ? 1 : 0,
          isLive: config.startLiveNow,
          maxGuests: config.maxGuests,
          allowGuestRequests: config.allowGuestRequests,
          invitedGuests: config.invitedGuests,
          linkedPlaylistId: config.linkedPlaylistId,
          imageKey: config.imageKey,
        });
      } catch (err) {
        console.error(err);
      }
    } else {
      try {
        const res = await fetch('/api/podcasts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id,
            hostId,
            hostName: podcastHostName,
            title: config.title,
            theme: resolvedTheme,
            category: resolvedTheme,
            durationLabel: '30 mnt',
            scheduleLabel: resolvedSchedule,
            listenersCount: config.startLiveNow ? 1 : 0,
            isLive: config.startLiveNow,
            maxGuests: config.maxGuests,
            allowGuestRequests: config.allowGuestRequests,
            invitedGuests: config.invitedGuests,
            linkedPlaylistId: config.linkedPlaylistId,
            imageKey: config.imageKey,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { item?: PodcastBroadcast };
          if (data.item?.id) id = data.item.id;
        }
      } catch {
        // Non-fatal server fallback
      }
    }

    const newPod: PodcastBroadcast = {
      id,
      hostId,
      hostName: podcastHostName,
      title: config.title,
      theme: resolvedTheme,
      category: resolvedTheme,
      durationLabel: '30 mnt',
      scheduleLabel: resolvedSchedule,
      listenersCount: config.startLiveNow ? 1 : 0,
      isLive: config.startLiveNow,
      isMine: true,
      isReminded: true,
      maxGuests: config.maxGuests,
      allowGuestRequests: config.allowGuestRequests,
      invitedGuests: config.invitedGuests,
      linkedPlaylistId: config.linkedPlaylistId,
      imageKey: config.imageKey,
    };
    setPodcasts((prev) => [newPod, ...prev.filter((p) => p.id !== id)]);
    setActivePodcastId(id);
    return id;
  };

  const handleUpdatePodcastSettings = async (
    podcastId: string,
    updates: {
      title?: string;
      theme?: string;
      maxGuests?: number;
      allowGuestRequests?: boolean;
      invitedGuests?: string[];
      linkedPlaylistId?: string;
    }
  ) => {
    if (
      (updates.title || updates.theme) &&
      !(await ensureSafePublicContent(`${updates.title || ''} ${updates.theme || ''}`, 'podcast'))
    ) {
      return;
    }
    setPodcasts((prev) =>
      prev.map((p) =>
        p.id === podcastId
          ? {
              ...p,
              ...updates,
              category: updates.theme || p.category,
            }
          : p
      )
    );
    if (auth?.currentUser && !podcastId.includes('-local-')) {
      await updatePodcastSettingsInFirestore(podcastId, updates);
    } else {
      await fetch(`/api/podcasts/${encodeURIComponent(podcastId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      }).catch(() => {});
    }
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
    if (auth?.currentUser && !podcastId.includes('-local-')) {
      await togglePodcastLiveInFirestore(podcastId, nextLive);
    } else {
      await fetch(`/api/podcasts/${encodeURIComponent(podcastId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isLive: nextLive,
          scheduleLabel: nextLive ? 'Sedang Mengudara' : 'Rekaman Komunitas',
        }),
      }).catch(() => {});
    }
  };

  const handleDeletePodcast = async (podcastId: string) => {
    setPodcasts((prev) => prev.filter((p) => p.id !== podcastId));
    if (auth?.currentUser && !podcastId.includes('-local-')) {
      await deletePodcastInFirestore(podcastId);
    } else {
      await fetch(`/api/podcasts/${encodeURIComponent(podcastId)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  };

  const handleSendLiveMessage = async (
    podcastId: string,
    text: string,
    isHeart: boolean
  ) => {
    if (!isHeart && !(await ensureSafePublicContent(text, 'podcast'))) {
      return;
    }
    const podcastAuthorName = user.podcastAlias?.trim() || user.displayName;
    const newMsg: PodcastMessage = {
      id: `pm-${Date.now()}`,
      podcastId,
      authorId: auth?.currentUser?.uid || user.uid,
      authorName: podcastAuthorName,
      avatarId: user.avatarId,
      text,
      isHeart,
    };
    const targetPod = podcasts.find((p) => p.id === podcastId);
    const isEloraRoom = isEloraOwnedPodcast(targetPod) || podcastId.startsWith('pod-elora-');

    setPodcastMessages((prev) =>
      prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]
    );

    if (auth?.currentUser && !isEloraRoom) {
      void sendPodcastMessageInFirestore({
        podcastId,
        authorId: auth?.currentUser.uid,
        authorName: podcastAuthorName,
        avatarId: user.avatarId,
        text,
        isHeart,
      });
    }
  };

  const handleReceivePodcastChatMessage = useCallback((msg: PodcastMessage) => {
    setPodcastMessages((prev) =>
      prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
    );
  }, []);

  const handleSyncPodcastChatMessages = useCallback(
    (podcastId: string, msgs: PodcastMessage[]) => {
      setPodcastMessages((prev) => {
        const others = prev.filter((m) => m.podcastId !== podcastId);
        const deduped: PodcastMessage[] = [];
        const seen = new Set<string>();
        for (const m of msgs) {
          if (seen.has(m.id)) continue;
          seen.add(m.id);
          deduped.push(m);
        }
        return [...others, ...deduped];
      });
    },
    []
  );

  const handleRequestJoinPodcast = async (podcast: PodcastBroadcast, note?: string) => {
    const requesterName = user.podcastAlias?.trim() || user.displayName;
    if (note && !(await ensureSafePublicContent(`${requesterName} ${note}`, 'podcast'))) {
      return;
    }
    const requesterId = auth?.currentUser?.uid || user.uid;

    const isSeedOrLocalRoom =
      podcast.id.startsWith('pod-seed') ||
      podcast.id.startsWith('pod-sched') ||
      podcast.id.startsWith('pod-mine') ||
      podcast.id.startsWith('pod-elora-') ||
      isEloraOwnedPodcast(podcast) ||
      podcast.id.includes('-local-');

    const fbUser = auth?.currentUser;
    if (fbUser && !isSeedOrLocalRoom) {
      const reqId = await submitPodcastJoinRequestInFirestore({
        podcastId: podcast.id,
        hostId: podcast.hostId,
        requesterId: fbUser.uid,
        requesterName,
        avatarId: user.avatarId,
        note,
      });
      setCloudJoinRequests((prev) => [
        {
          id: reqId,
          podcastId: podcast.id,
          hostId: podcast.hostId,
          requesterId: fbUser.uid,
          requesterName,
          avatarId: user.avatarId,
          note,
          status: 'Menunggu',
          createdAtLabel: nowTimeLabel(),
        },
        ...prev.filter((r) => !(r.podcastId === podcast.id && r.requesterId === fbUser.uid)),
      ]);
      return;
    }

    try {
      const res = await fetch(`/api/podcasts/${encodeURIComponent(podcast.id)}/join-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostId: podcast.hostId,
          requesterId,
          requesterName,
          avatarId: user.avatarId,
          note,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          item?: PodcastJoinRequest;
          autoAccepted?: boolean;
          eloraWelcome?: PodcastMessage;
        };
        if (data.item) {
          setWsJoinRequests((prev) => [
            data.item!,
            ...prev.filter((r) => !(r.podcastId === podcast.id && r.requesterId === requesterId)),
          ]);
        }
        if (data.eloraWelcome) {
          handleReceivePodcastChatMessage(data.eloraWelcome);
        }
      }
    } catch {
      setWsJoinRequests((prev) => [
        {
          id: `pjr-local-${Date.now()}`,
          podcastId: podcast.id,
          hostId: podcast.hostId,
          requesterId,
          requesterName,
          avatarId: user.avatarId,
          note,
          status: 'Menunggu',
          createdAtLabel: nowTimeLabel(),
        },
        ...prev.filter((r) => !(r.podcastId === podcast.id && r.requesterId === requesterId)),
      ]);
    }
  };

  const handleRespondJoinRequest = async (
    podcastId: string,
    requestId: string,
    status: 'Disetujui' | 'Ditolak' | 'Selesai'
  ) => {
    setCloudJoinRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status } : r))
    );
    setWsJoinRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status } : r))
    );

    if (auth?.currentUser && !requestId.startsWith('pjr-')) {
      await updatePodcastJoinRequestStatusInFirestore(podcastId, requestId, status);
    } else {
      await fetch(
        `/api/podcasts/${encodeURIComponent(podcastId)}/join-requests/${encodeURIComponent(requestId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        }
      ).catch(() => {});
    }
  };

  const handleCancelJoinRequest = async (podcastId: string, requestId: string) => {
    setCloudJoinRequests((prev) => prev.filter((r) => r.id !== requestId));
    setWsJoinRequests((prev) => prev.filter((r) => r.id !== requestId));

    if (auth?.currentUser && !requestId.startsWith('pjr-')) {
      await cancelPodcastJoinRequestInFirestore(podcastId, requestId);
    } else {
      await fetch(
        `/api/podcasts/${encodeURIComponent(podcastId)}/join-requests/${encodeURIComponent(requestId)}`,
        { method: 'DELETE' }
      ).catch(() => {});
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
    contact: string,
    qrisProofDataUrl?: string
  ) => {
    if (!(await ensureSafePublicContent(`${applicantName} ${contact}`, 'pet'))) {
      return;
    }
    let reqId = `req-local-${Date.now()}`;
    if (auth?.currentUser) {
      reqId = await submitAdoptionRequestInFirestore(
        pet.id,
        pet.name,
        auth?.currentUser.uid,
        applicantName,
        contact,
        qrisProofDataUrl
      );
    }

    const newReq: AdoptionRequest = {
      id: reqId,
      petId: pet.id,
      petName: pet.name,
      applicantId: auth?.currentUser?.uid || user.uid,
      applicantName,
      contact,
      status: 'Menunggu',
      qrisProofDataUrl,
      paymentStatus: qrisProofDataUrl ? 'Menunggu Verifikasi' : 'Belum Bayar',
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
    status: AdoptionRequest['status'],
    paymentStatus?: AdoptionRequest['paymentStatus']
  ) => {
    const nextPaymentStatus =
      paymentStatus || (status === 'Disetujui' ? 'Terverifikasi' : undefined);
    setAdoptionRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status,
              paymentStatus: nextPaymentStatus || r.paymentStatus,
            }
          : r
      )
    );
    if (status === 'Disetujui') {
      setPets((prev) =>
        prev.map((p) => (p.id === petId ? { ...p, status: 'Diadopsi' } : p))
      );
    }
    if (auth?.currentUser) {
      await updateAdoptionRequestStatusInFirestore(petId, requestId, status, nextPaymentStatus);
    }
  };

  const handleCreatePetOffer = async (data: {
    name: string;
    category: PetCategory;
    gender: 'male' | 'female';
    meta: string;
    location: string;
    feeLabel: string;
    description: string;
    imageKey: PetListing['imageKey'];
    imageDataUrl?: string;
  }) => {
    if (
      !(await ensureSafePublicContent(
        `${data.name} ${data.meta} ${data.location} ${data.description}`,
        'pet'
      ))
    ) {
      return;
    }
    let id = `pet-local-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createPetInFirestore({
          ownerId: auth?.currentUser.uid,
          name: data.name,
          category: data.category,
          gender: data.gender,
          meta: data.meta,
          location: data.location,
          feeLabel: data.feeLabel,
          description: data.description,
          status: 'Tersedia',
          imageKey: data.imageKey,
          imageDataUrl: data.imageDataUrl,
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newPet: PetListing = {
      id,
      ownerId: auth?.currentUser?.uid || user.uid,
      name: data.name,
      category: data.category,
      gender: data.gender,
      meta: data.meta,
      location: data.location,
      feeLabel: data.feeLabel,
      description: data.description,
      status: 'Tersedia',
      imageKey: data.imageKey,
      imageDataUrl: data.imageDataUrl,
      isFavorited: false,
      isMine: true,
    };
    setPets((prev) => [newPet, ...prev]);
  };

  const handleDeletePetOffer = async (petId: string) => {
    setPets((prev) => prev.filter((p) => p.id !== petId));
    if (auth?.currentUser) {
      await deletePetInFirestore(petId);
    }
  };

  const handleReportPet = async (pet: PetListing, reason: string) => {
    const id = auth?.currentUser
      ? await createReportInFirestore(auth?.currentUser.uid, `Listing Adopsi (${pet.name})`, reason)
      : `rep-local-${Date.now()}`;
    const newRep: ModerationReport = {
      id,
      reporterId: auth?.currentUser?.uid || user.uid,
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
    email?: string;
    birthDate?: string;
  }) => {
    if (!(await ensureSafePublicContent(`${updates.displayName} ${updates.bio}`, 'public_post'))) {
      return;
    }
    const cleanEmail = updates.email !== undefined ? updates.email.trim() || null : user.email;
    const cleanBirthDate =
      updates.birthDate !== undefined ? updates.birthDate.trim() : user.birthDate || '';

    setUser((prev) => ({
      ...prev,
      displayName: updates.displayName,
      bio: updates.bio,
      avatarId: updates.avatarId,
      email: cleanEmail,
      birthDate: cleanBirthDate || undefined,
    }));
    saveLocalAccountProfileMeta(user.username, {
      displayName: updates.displayName,
      email: cleanEmail,
      birthDate: cleanBirthDate,
    });
    if (auth?.currentUser) {
      await Promise.all([
        updateUserProfileInFirestore(auth.currentUser.uid, {
          displayName: updates.displayName,
          bio: updates.bio,
          avatarId: updates.avatarId,
        }),
        updateUserPrivateInfoInFirestore(auth.currentUser.uid, {
          email: updates.email,
          birthDate: updates.birthDate,
        }),
      ]);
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
    if (auth?.currentUser) {
      await updateUserNotificationPrefsInFirestore(
        auth?.currentUser.uid,
        daily,
        community
      );
    }
  };

  const handleUpdateAliases = async (aliases: {
    podcastAlias: string;
    karaokeAlias: string;
    postAlias: string;
  }) => {
    if (
      !(await ensureSafePublicContent(
        `${aliases.podcastAlias} ${aliases.karaokeAlias} ${aliases.postAlias}`,
        'public_post'
      ))
    ) {
      return;
    }
    setUser((prev) => ({
      ...prev,
      podcastAlias: aliases.podcastAlias,
      karaokeAlias: aliases.karaokeAlias,
      postAlias: aliases.postAlias,
    }));
    if (auth?.currentUser) {
      await updateUserProfileInFirestore(auth?.currentUser.uid, aliases);
    }
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; message: string }> => {
    return updateAccountPassword({
      username: user.username,
      currentPassword,
      newPassword,
    });
  };

  const handleAddSchedule = async (
    input: Omit<PersonalScheduleItem, 'id' | 'uid' | 'createdAtMs'>
  ) => {
    const uid = auth?.currentUser?.uid || user.uid;
    let id = `sched-local-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createPersonalScheduleInFirestore(auth.currentUser.uid, input);
      } catch (err) {
        console.error(err);
      }
    }
    const created: PersonalScheduleItem = {
      id,
      uid,
      title: input.title,
      date: input.date,
      time: input.time,
      category: input.category,
      note: input.note,
      eloraRemind: input.eloraRemind,
      remindDaysBefore: input.remindDaysBefore,
      isCompleted: Boolean(input.isCompleted),
      createdAtMs: Date.now(),
    };
    setPersonalSchedules((prev) =>
      [created, ...prev].sort(
        (a, b) => a.date.localeCompare(b.date) || (a.time || '23:59').localeCompare(b.time || '23:59')
      )
    );
  };

  const handleToggleScheduleComplete = async (scheduleId: string, nextCompleted: boolean) => {
    setPersonalSchedules((prev) =>
      prev.map((s) => (s.id === scheduleId ? { ...s, isCompleted: nextCompleted } : s))
    );
    if (auth?.currentUser) {
      try {
        await updatePersonalScheduleInFirestore(auth.currentUser.uid, scheduleId, {
          isCompleted: nextCompleted,
        });
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleToggleScheduleReminder = async (scheduleId: string, nextRemind: boolean) => {
    setPersonalSchedules((prev) =>
      prev.map((s) => (s.id === scheduleId ? { ...s, eloraRemind: nextRemind } : s))
    );
    if (auth?.currentUser) {
      try {
        await updatePersonalScheduleInFirestore(auth.currentUser.uid, scheduleId, {
          eloraRemind: nextRemind,
        });
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    setPersonalSchedules((prev) => prev.filter((s) => s.id !== scheduleId));
    if (auth?.currentUser) {
      try {
        await deletePersonalScheduleInFirestore(auth.currentUser.uid, scheduleId);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleAskEloraAboutSchedule = (schedule: PersonalScheduleItem) => {
    setShowScheduleReminderModal(false);
    handleNavigate('elora');
    const timeText = schedule.time ? ` pukul ${schedule.time}` : '';
    const noteText = schedule.note ? ` (${schedule.note})` : '';
    void handleSendEloraMessage(
      `Elora, tolong ingatkan dan bantu aku menyiapkan jadwal "${schedule.title}" pada ${schedule.date}${timeText}${noteText}.`,
      'chat'
    );
  };

  const showCompanionNotice = useCallback((text: string) => {
    setCompanionActionNotice(text);
    if (companionActionTimerRef.current !== null) {
      window.clearTimeout(companionActionTimerRef.current);
    }
    companionActionTimerRef.current = window.setTimeout(() => {
      setCompanionActionNotice(null);
      companionActionTimerRef.current = null;
    }, 5200);
  }, []);

  const stopCompanionSoundscape = useCallback(() => {
    companionSoundscapeRef.current?.stop();
    setCompanionSoundscape(null);
  }, []);

  const stopCompanionSession = useCallback(
    (stopSoundscapeAlso = false) => {
      companionStopMicRef.current?.();
      companionStopMicRef.current = null;
      if (companionWsRef.current) {
        try {
          companionWsRef.current.close();
        } catch {
          // Ignore close errors
        }
        companionWsRef.current = null;
      }
      companionPlayerRef.current?.dispose();
      companionPlayerRef.current = null;

      if (stopSoundscapeAlso) {
        companionSoundscapeRef.current?.stop();
        setCompanionSoundscape(null);
      }

      setCompanionSessionState('idle');
      setCompanionSpeaking(false);
      setCompanionVoiceLevel(0);
      setCompanionMicReady(false);
      setCompanionMicDeniedNotice(null);
      setCompanionMicMuted(false);
      companionMicMutedRef.current = false;
      setCompanionMicLevel(0);
      releasePrimedWakeLockIfIdle();

      const flushed: EloraHomeChatTurn[] = [];
      const inText = companionLiveInBufRef.current.trim();
      if (inText) {
        handleAppendEloraVoiceTurn('user', inText);
        flushed.push({ id: `home-u-${Date.now()}`, role: 'user', text: inText });
        companionLiveInBufRef.current = '';
      }
      const outText = companionLiveOutBufRef.current.trim();
      if (outText) {
        handleAppendEloraVoiceTurn('model', outText);
        flushed.push({ id: `home-m-${Date.now() + 1}`, role: 'model', text: outText });
        companionLiveOutBufRef.current = '';
      }
      if (flushed.length > 0) {
        setCompanionTurns((prev) => [...prev, ...flushed].slice(-8));
      }
      setCompanionLiveIn('');
      setCompanionLiveOut('');
    },
    [handleAppendEloraVoiceTurn]
  );

  const executeEloraAppActions = (actions: EloraAppAction[]) => {
    if (!Array.isArray(actions) || actions.length === 0) return;

    const SCREEN_NAMES: Record<ScreenId, string> = {
      welcome: 'Beranda Masuk',
      register: 'Pendaftaran',
      beranda: 'Beranda',
      elora: 'Ruang Elora',
      diary: 'Diary Tenang',
      tantangan: 'Tantangan & Polling',
      karaoke: 'Karaoke',
      podcast: 'Podcast',
      pets: 'Adopsi Hewan',
      petshop: 'Petshop',
      peta: 'Peta Hati Lunea',
      profil: 'Profil & Kalender',
      vendor: 'Dashboard Vendor',
      admin: 'Dashboard Admin',
    };

    for (const action of actions) {
      if (action.name === 'navigate_to_screen') {
        const target = action.args.screen;
        handleNavigate(
          target,
          action.args.tantanganTab ? { tantanganTab: action.args.tantanganTab } : undefined
        );
        const tabLabel =
          target === 'tantangan' && action.args.tantanganTab === 'polling'
            ? ' (Jejak Pendapat)'
            : '';
        showCompanionNotice(`Elora membuka ${SCREEN_NAMES[target] || target}${tabLabel}`);
      } else if (action.name === 'customize_app_settings') {
        const args = action.args;
        const notes: string[] = [];

        if (args.theme === 'dark' || args.theme === 'light' || args.theme === 'toggle') {
          const nextDark = args.theme === 'toggle' ? !isDark : args.theme === 'dark';
          setIsDark(nextDark);
          notes.push(nextDark ? 'Mode Gelap' : 'Mode Terang');
        }
        if (typeof args.notifDaily === 'boolean' || typeof args.notifCommunity === 'boolean') {
          void handleUpdateNotificationPrefs(
            typeof args.notifDaily === 'boolean' ? args.notifDaily : Boolean(user.notifDaily ?? true),
            typeof args.notifCommunity === 'boolean' ? args.notifCommunity : Boolean(user.notifCommunity ?? true)
          );
          notes.push('Notifikasi');
        }
        if (
          args.displayName !== undefined ||
          args.bio !== undefined ||
          args.avatarId !== undefined ||
          args.birthDate !== undefined
        ) {
          void handleUpdateProfile({
            displayName: args.displayName ?? user.displayName,
            bio: args.bio ?? user.bio,
            avatarId: args.avatarId ?? user.avatarId,
            birthDate: args.birthDate ?? user.birthDate,
          });
          notes.push('Profil');
        }
        if (
          args.postAlias !== undefined ||
          args.podcastAlias !== undefined ||
          args.karaokeAlias !== undefined
        ) {
          void handleUpdateAliases({
            postAlias: args.postAlias ?? user.postAlias ?? 'Jiwa Hangat',
            podcastAlias: args.podcastAlias ?? user.podcastAlias ?? 'Pendengar Tenang',
            karaokeAlias: args.karaokeAlias ?? user.karaokeAlias ?? 'Suara Senja',
          });
          notes.push('Nama Alias');
        }
        if (args.eloraVoice === 'Zephyr' || args.eloraVoice === 'Kore') {
          setEloraVoiceName(args.eloraVoice);
          notes.push(`Suara ${args.eloraVoice}`);
        }
        if (typeof args.patientListeningMode === 'boolean') {
          setEloraPatientMode(args.patientListeningMode);
          notes.push(args.patientListeningMode ? 'Pendengar Sabar' : 'Jawab Langsung');
        }
        if (typeof args.globalWakeLock === 'boolean') {
          updateGlobalDeviceSettings({ globalWakeLock: args.globalWakeLock });
          notes.push(args.globalWakeLock ? 'Layar Tetap Aktif' : 'Layar Normal');
        }
        if (
          args.preferredTravelMode === 'car' ||
          args.preferredTravelMode === 'motorcycle' ||
          args.preferredTravelMode === 'bike' ||
          args.preferredTravelMode === 'foot'
        ) {
          updateGlobalDeviceSettings({ preferredTravelMode: args.preferredTravelMode });
          notes.push(
            args.preferredTravelMode === 'motorcycle'
              ? 'Navigasi Motor'
              : args.preferredTravelMode === 'bike'
              ? 'Navigasi Sepeda'
              : args.preferredTravelMode === 'foot'
              ? 'Navigasi Jalan Kaki'
              : 'Navigasi Mobil'
          );
        }
        if (
          (typeof args.christmasEnabled === 'boolean' || args.christmasEffectStyle) &&
          user.role === 'admin'
        ) {
          void handleSaveChristmasSettings({
            ...christmasSettings,
            ...(typeof args.christmasEnabled === 'boolean'
              ? { enabled: args.christmasEnabled }
              : {}),
            ...(args.christmasEffectStyle
              ? { effectStyle: args.christmasEffectStyle }
              : {}),
          });
          notes.push('Tema Natal');
        }
        if (notes.length > 0) {
          showCompanionNotice(`Elora mengatur: ${notes.join(', ')}`);
        }
      } else if (action.name === 'create_personal_schedule') {
        void handleAddSchedule({
          title: action.args.title,
          date: action.args.date,
          time: action.args.time,
          category: action.args.category || 'aktivitas',
          note: action.args.note,
          eloraRemind: true,
          remindDaysBefore: action.args.remindDaysBefore ?? 0,
          isCompleted: false,
        });
        showCompanionNotice(`Jadwal "${action.args.title}" disimpan (${action.args.date})`);
      } else if (action.name === 'create_diary_entry') {
        const entryType: DiaryEntryType = action.args.entryType === 'ide' ? 'ide' : 'curhat';
        const visibility = action.args.visibility === 'publik' ? 'publik' : 'pribadi';
        void handleCreateDiary({
          title: action.args.title,
          content: action.args.content,
          entryType,
          visibility,
          mood: action.args.mood || (entryType === 'ide' ? 'harapan' : 'tenang'),
          allowRandomSpotlight: entryType === 'curhat' && visibility === 'publik',
        });
        showCompanionNotice(
          entryType === 'ide'
            ? `Elora mencatat ide ke Jurnal Ide: "${action.args.title}"`
            : `Elora mencatat curhatanmu ke Diary: "${action.args.title}"`
        );
      } else if (action.name === 'control_calm_tools') {
        const calmAction = action.args.action;
        if (calmAction === 'play_soundscape') {
          const preset = action.args.soundscapePreset || 'rain_piano';
          if (!companionSoundscapeRef.current) {
            companionSoundscapeRef.current = new CalmingSoundscapeEngine();
          }
          companionSoundscapeRef.current.start(preset);
          setCompanionSoundscape(preset);
          const presetTitle = SOUNDSCAPE_PRESETS.find((p) => p.id === preset)?.title || preset;
          showCompanionNotice(`Memutar musik penenang: ${presetTitle}`);
        } else if (calmAction === 'stop_soundscape') {
          stopCompanionSoundscape();
          showCompanionNotice('Musik penenang dihentikan');
        } else {
          if (currentScreen !== 'elora') {
            handleNavigate('elora');
          }
          setEloraCalmCommand({
            id: Date.now(),
            action: calmAction,
            soundscapePreset: action.args.soundscapePreset,
          });
          showCompanionNotice(
            calmAction === 'open_breathing'
              ? 'Membuka latihan napas tenang 4-7-8'
              : 'Membuka alat ketenangan Elora'
          );
        }
      } else if (action.name === 'trigger_app_feature') {
        const feature = action.args.feature;
        const cmdId = Date.now() + Math.floor(Math.random() * 1000);
        if (feature === 'open_global_settings') {
          openGlobalSettingsModal('all');
          showCompanionNotice('Elora membuka Pengaturan Global Perangkat');
        } else if (feature === 'open_bluetooth_settings') {
          openGlobalSettingsModal('bluetooth');
          showCompanionNotice('Elora membuka Pengaturan Bluetooth Perangkat');
        } else if (feature === 'toggle_wake_lock') {
          const nextWake =
            typeof action.args.enable === 'boolean'
              ? action.args.enable
              : !globalDeviceSettings.globalWakeLock;
          updateGlobalDeviceSettings({ globalWakeLock: nextWake });
          showCompanionNotice(
            nextWake
              ? 'Layar tetap aktif (Wake Lock) diaktifkan oleh Elora'
              : 'Layar tetap aktif global dimatikan'
          );
        } else if (
          feature === 'open_diary_ide' ||
          feature === 'open_diary_tab' ||
          feature === 'open_diary_new'
        ) {
          if (currentScreen !== 'diary') handleNavigate('diary');
          setEloraFeatureCommand({ id: cmdId, feature, subTab: action.args.subTab });
          showCompanionNotice(
            feature === 'open_diary_ide'
              ? 'Elora membuka tab Jurnal Ide'
              : feature === 'open_diary_new'
              ? 'Elora membuka form catatan Diary & Ide'
              : 'Elora membuka tab Diary'
          );
        } else if (
          feature === 'open_profile_calendar' ||
          feature === 'open_profile_music' ||
          feature === 'open_profile_account' ||
          feature === 'open_profile_notifications'
        ) {
          if (currentScreen !== 'profil') handleNavigate('profil');
          setEloraFeatureCommand({ id: cmdId, feature, subTab: action.args.subTab });
          showCompanionNotice(`Elora membuka fitur Profil: ${action.args.label || feature}`);
        } else if (
          feature === 'activate_gps' ||
          feature === 'activate_compass' ||
          feature === 'open_favorite_composer'
        ) {
          if (currentScreen !== 'peta') handleNavigate('peta');
          setEloraFeatureCommand({ id: cmdId, feature, subTab: action.args.subTab });
          showCompanionNotice(
            feature === 'activate_gps'
              ? 'Elora mengaktifkan GPS pada Peta'
              : feature === 'activate_compass'
              ? 'Elora mengaktifkan sensor kompas navigasi'
              : 'Elora membuka form posting lokasi favorit'
          );
        } else if (feature === 'open_admin_map_settings') {
          if (currentScreen !== 'admin') handleNavigate('admin');
          setEloraFeatureCommand({ id: cmdId, feature, subTab: action.args.subTab });
          showCompanionNotice('Elora membuka Pengaturan Peta di Admin');
        } else if (feature === 'open_beranda_post') {
          if (currentScreen !== 'beranda') handleNavigate('beranda');
          setEloraFeatureCommand({ id: cmdId, feature, subTab: action.args.subTab });
          showCompanionNotice('Elora membuka form posting curhat komunitas');
        }
      } else if (action.name === 'map_navigate_or_save') {
        const args = action.args;
        if (args.travelMode) {
          updateGlobalDeviceSettings({ preferredTravelMode: args.travelMode });
        }
        if (args.saveForOthers !== false) {
          const locInput = {
            authorId: user.uid,
            authorName: user.displayName,
            title: args.title,
            category: args.category || 'Rute Favorit',
            description: args.description || `Ditambahkan bersama Elora (${args.title}).`,
            address: args.address,
            lat: args.lat,
            lng: args.lng,
          };
          const alreadyInState = favoriteLocations.some(
            (item) =>
              (args.id && item.id === args.id) ||
              (Math.abs(item.lat - args.lat) < 0.00015 &&
                Math.abs(item.lng - args.lng) < 0.00015 &&
                item.title.toLowerCase() === args.title.toLowerCase())
          );
          if (!alreadyInState) {
            const targetId = args.id || `fav-loc-elora-${Date.now()}`;
            const newItem: FavoriteLocationPost = {
              ...locInput,
              id: targetId,
              likesCount: 0,
              isLiked: false,
              isMine: true,
              createdAtLabel: 'Baru saja',
            };
            setFavoriteLocations((prev) => [newItem, ...prev]);
            if (auth?.currentUser) {
              void createFavoriteLocationInFirestore(locInput);
            }
            if (!args.id) {
              void fetch('/api/map/favorites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newItem),
              }).catch(() => {});
            }
          }
        }
        handleNavigate('peta');
        setEloraMapCommand({
          id: Date.now() + Math.floor(Math.random() * 1000),
          title: args.title,
          address: args.address,
          lat: args.lat,
          lng: args.lng,
          travelMode: args.travelMode || globalDeviceSettings.preferredTravelMode,
          startNavigation: Boolean(args.startNavigation),
        });
        showCompanionNotice(
          args.startNavigation
            ? `Elora memulai navigasi ke ${args.title}`
            : `Elora menambahkan titik "${args.title}" ke Peta${
                args.saveForOthers !== false ? ' & menyimpannya untuk pengguna lain' : ''
              }`
        );
      } else if (action.name === 'add_karaoke_playlist') {
        const args = action.args;
        const existing = playlists.find(
          (pl) =>
            (args.youtubeVideoId && pl.youtubeVideoId === args.youtubeVideoId) ||
            pl.name.trim().toLowerCase() === args.name.trim().toLowerCase()
        );
        if (existing) {
          setActiveKaraokePlaylistId(existing.id);
          if (args.openKaraoke) {
            handleNavigate('karaoke');
          }
          showCompanionNotice(`Lagu "${existing.name}" sudah ada di playlist Karaoke`);
        } else {
          void handleAddKaraokePlaylist(args.name, args.songsCountLabel, {
            visibility: args.visibility,
            youtubeUrl: args.youtubeUrl,
            youtubeVideoId: args.youtubeVideoId,
            imageKey: args.imageKey || 'stage',
            onCreated: (createdId) => setActiveKaraokePlaylistId(createdId),
          });
          if (args.openKaraoke) {
            handleNavigate('karaoke');
          }
          showCompanionNotice(
            `Elora menambahkan "${args.name}" ke playlist ${
              args.visibility === 'publik' ? 'Publik' : 'Saya'
            }`
          );
        }
      }
    }
  };
  executeEloraAppActionsRef.current = executeEloraAppActions;

  useEffect(() => {
    if (companionWsRef.current?.readyState === WebSocket.OPEN) {
      companionWsRef.current.send(
        JSON.stringify({
          type: 'clientState',
          currentScreen,
          isDark,
        })
      );
    }
  }, [currentScreen, isDark]);

  useEffect(() => {
    return () => {
      if (companionActionTimerRef.current !== null) {
        window.clearTimeout(companionActionTimerRef.current);
      }
      stopCompanionSession(true);
    };
  }, [stopCompanionSession]);

  const handleCompanionOutputLevel = useCallback((lvl: number) => {
    const now = performance.now();
    if (lvl === 0 || now - companionLevelLastEmitRef.current >= 95) {
      companionLevelLastEmitRef.current = now;
      setCompanionVoiceLevel(lvl);
    }
  }, []);

  const handleCompanionOutputSpectrum = useCallback((frame: EloraVoiceFrame) => {
    companionVoiceFrameRef.current = frame;
  }, []);

  const primeCompanionAudioFromGesture = useCallback(() => {
    primeWakeLockFromGesture();
    if (!companionPlayerRef.current) {
      companionPlayerRef.current = new Pcm24kPlayer({
        onSpeakingChange: (speaking) => setCompanionSpeaking(speaking),
        onOutputLevel: handleCompanionOutputLevel,
        onOutputSpectrum: handleCompanionOutputSpectrum,
      });
    }
    companionPlayerRef.current.setVolume(0.95);
    companionPlayerRef.current.unlock();
  }, [handleCompanionOutputLevel, handleCompanionOutputSpectrum]);

  const activateCompanionFromHome = useCallback(() => {
    stopCompanionSession(false);
    setCompanionVoiceError(null);
    setCompanionMicDeniedNotice(null);
    setCompanionSessionState('connecting');
    companionLiveInBufRef.current = '';
    companionLiveOutBufRef.current = '';
    setCompanionLiveIn('');
    setCompanionLiveOut('');

    const player =
      companionPlayerRef.current ||
      new Pcm24kPlayer({
        onSpeakingChange: (speaking) => setCompanionSpeaking(speaking),
        onOutputLevel: handleCompanionOutputLevel,
        onOutputSpectrum: handleCompanionOutputSpectrum,
      });
    player.setCallbacks({
      onSpeakingChange: (speaking) => setCompanionSpeaking(speaking),
      onOutputLevel: handleCompanionOutputLevel,
      onOutputSpectrum: handleCompanionOutputSpectrum,
    });
    player.setVolume(0.95);
    player.unlock();
    companionPlayerRef.current = player;

    const hour = new Date().getHours();
    const timeSlot =
      hour < 11
        ? 'pagi yang cerah'
        : hour < 15
        ? 'siang hari'
        : hour < 18
        ? 'sore yang hangat'
        : 'malam yang tenang';
    const nextSched = activeScheduleReminders[0]?.schedule;
    const scheduleHint = nextSched
      ? `${nextSched.title} (${nextSched.date}${nextSched.time ? ` ${nextSched.time}` : ''})`
      : '';

    const todayStr = toLocalIsoDate(new Date());
    const activeBtName = bluetoothConnection?.connected
      ? bluetoothConnection.name
      : globalDeviceSettings.bluetoothDeviceName;
    const query = `/ws/elora-live?voice=${encodeURIComponent(
      eloraVoiceName
    )}&userName=${encodeURIComponent(
      user.displayName
    )}&userId=${encodeURIComponent(
      user.uid
    )}&source=home&autoGreet=1&listenMode=${
      eloraPatientMode ? 'patient' : 'normal'
    }&timeSlot=${encodeURIComponent(timeSlot)}&scheduleHint=${encodeURIComponent(
      scheduleHint
    )}&currentScreen=${encodeURIComponent(currentScreen)}&isDark=${
      isDark ? '1' : '0'
    }&userRole=${encodeURIComponent(user.role)}${
      user.staffRole ? `&staffRole=${encodeURIComponent(user.staffRole)}` : ''
    }&globalWakeLock=${globalDeviceSettings.globalWakeLock ? '1' : '0'}&travelMode=${encodeURIComponent(
      globalDeviceSettings.preferredTravelMode
    )}${activeBtName ? `&btName=${encodeURIComponent(activeBtName)}` : ''}&todayDate=${encodeURIComponent(todayStr)}`;

    try {
      const ws = new WebSocket(buildWsUrl(query));
      companionWsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            data?: string;
            text?: string;
            message?: string;
            action?: EloraAppAction;
          };

          if (msg.type === 'ready') {
            setCompanionSessionState('active');
          } else if (msg.type === 'audio' && msg.data) {
            player.enqueueBase64Pcm(msg.data);
          } else if (msg.type === 'appAction' && msg.action) {
            executeEloraAppActionsRef.current([msg.action]);
          } else if (msg.type === 'interrupted') {
            player.interrupt();
          } else if (msg.type === 'inputTranscript' && msg.text) {
            companionLiveInBufRef.current += msg.text;
            setCompanionLiveIn(companionLiveInBufRef.current);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            companionLiveOutBufRef.current += msg.text;
            setCompanionLiveOut(companionLiveOutBufRef.current);
          } else if (msg.type === 'turnComplete') {
            const addedTurns: EloraHomeChatTurn[] = [];
            const u = companionLiveInBufRef.current.trim();
            if (u) {
              handleAppendEloraVoiceTurn('user', u);
              addedTurns.push({ id: `home-u-${Date.now()}`, role: 'user', text: u });
              companionLiveInBufRef.current = '';
              setCompanionLiveIn('');
            }
            const m = companionLiveOutBufRef.current.trim();
            if (m) {
              handleAppendEloraVoiceTurn('model', m);
              addedTurns.push({ id: `home-m-${Date.now() + 1}`, role: 'model', text: m });
              companionLiveOutBufRef.current = '';
              setCompanionLiveOut('');
            }
            if (addedTurns.length > 0) {
              setCompanionTurns((prev) => [...prev, ...addedTurns].slice(-8));
            }
          } else if (msg.type === 'error' && msg.message) {
            setCompanionVoiceError(msg.message);
            stopCompanionSession(false);
          } else if (msg.type === 'closed') {
            stopCompanionSession(false);
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onerror = () => {
        setCompanionVoiceError('Gagal terhubung ke suara Elora. Periksa koneksi internetmu.');
        stopCompanionSession(false);
      };

      ws.onopen = async () => {
        if (ws.readyState === WebSocket.OPEN && eloraRichContextRef.current) {
          ws.send(
            JSON.stringify({
              type: 'clientState',
              currentScreen,
              isDark,
              richContext: eloraRichContextRef.current,
            })
          );
        }
        try {
          const stopCapture = await startMic16kCapture(
            (base64Audio) => {
              if (!companionMicMutedRef.current && ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ audio: base64Audio }));
              }
            },
            (lvl) => {
              setCompanionMicLevel(companionMicMutedRef.current ? 0 : lvl);
            }
          );
          companionStopMicRef.current = stopCapture;
          setCompanionMicReady(true);
        } catch {
          setCompanionMicReady(false);
          setCompanionMicDeniedNotice(
            'Mikrofon belum diizinkan — Elora tetap standby dan bisa kamu ajak ngobrol lewat teks di bawah foto.'
          );
        }
      };
    } catch (err) {
      setCompanionVoiceError(err instanceof Error ? err.message : 'Gagal menyalakan suara Elora.');
      stopCompanionSession(false);
    }
  }, [
    activeScheduleReminders,
    currentScreen,
    eloraPatientMode,
    eloraVoiceName,
    handleAppendEloraVoiceTurn,
    handleCompanionOutputLevel,
    handleCompanionOutputSpectrum,
    isDark,
    stopCompanionSession,
    user.displayName,
    user.role,
    user.staffRole,
  ]);

  const toggleCompanionMicMute = useCallback(() => {
    setCompanionMicMuted((prev) => {
      const next = !prev;
      companionMicMutedRef.current = next;
      if (next) setCompanionMicLevel(0);
      return next;
    });
  }, []);

  const sendCompanionText = useCallback(
    (rawText: string) => {
      primeWakeLockFromGesture();
      const trimmed = rawText.trim();
      if (!trimmed || companionWsRef.current?.readyState !== WebSocket.OPEN) return;
      const mod = moderateEloraText(trimmed, 'elora_chat');
      const safeText = mod.allowed ? trimmed : mod.sanitizedText;
      companionWsRef.current.send(JSON.stringify({ text: safeText }));
      setCompanionTurns((prev) =>
        [...prev, { id: `home-txt-${Date.now()}`, role: 'user' as const, text: safeText }].slice(-8)
      );
      handleAppendEloraVoiceTurn('user', safeText);
    },
    [handleAppendEloraVoiceTurn]
  );

  const eloraCompanionController: EloraCompanionController = useMemo(
    () => ({
      sessionState: companionSessionState,
      isSpeaking: companionSpeaking,
      voiceLevel: companionVoiceLevel,
      voiceFrameRef: companionVoiceFrameRef,
      micReady: companionMicReady,
      micDeniedNotice: companionMicDeniedNotice,
      isMicMuted: companionMicMuted,
      micLevel: companionMicLevel,
      liveInputTranscript: companionLiveIn,
      liveOutputTranscript: companionLiveOut,
      turns: companionTurns,
      voiceError: companionVoiceError,
      lastActionNotice: companionActionNotice,
      activeSoundscape: companionSoundscape,
      primeAudioFromGesture: primeCompanionAudioFromGesture,
      activateFromHome: activateCompanionFromHome,
      stop: () => stopCompanionSession(false),
      toggleMicMute: toggleCompanionMicMute,
      sendText: sendCompanionText,
      stopSoundscape: stopCompanionSoundscape,
    }),
    [
      activateCompanionFromHome,
      companionActionNotice,
      companionLiveIn,
      companionLiveOut,
      companionMicDeniedNotice,
      companionMicLevel,
      companionMicMuted,
      companionMicReady,
      companionSessionState,
      companionSoundscape,
      companionSpeaking,
      companionTurns,
      companionVoiceError,
      companionVoiceLevel,
      primeCompanionAudioFromGesture,
      sendCompanionText,
      stopCompanionSession,
      stopCompanionSoundscape,
      toggleCompanionMicMute,
    ]
  );

  const handleLogout = async () => {
    stopCompanionSession(true);
    try {
      if (auth?.currentUser) {
        await updateUserPresenceInFirestore(auth?.currentUser.uid, false, 'welcome');
        await signOutFirebase();
      }
    } catch (err) {
      console.error(err);
    }
    staffSessionTokenRef.current = null;
    setIsSignedInLocally(false);
    setShowScheduleReminderModal(false);
    setPersonalSchedules([]);
    setUser(DEFAULT_USER);
    setCurrentScreen('welcome');
  };

  const handleAdminAddPet = async (data: {
    name: string;
    category: PetCategory;
    gender: 'male' | 'female';
    meta: string;
    location: string;
    feeLabel: string;
    description: string;
    status: PetListing['status'];
    imageKey: PetListing['imageKey'];
    imageDataUrl?: string;
  }) => {
    let id = `pet-admin-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createPetInFirestore({
          ownerId: auth?.currentUser.uid,
          name: data.name,
          category: data.category,
          gender: data.gender,
          meta: data.meta,
          location: data.location,
          feeLabel: data.feeLabel,
          description: data.description,
          status: data.status,
          imageKey: data.imageKey,
          imageDataUrl: data.imageDataUrl,
        });
      } catch (err) {
        console.error(err);
      }
    }

    const newPet: PetListing = {
      id,
      ownerId: auth?.currentUser?.uid || user.uid,
      name: data.name,
      category: data.category,
      gender: data.gender,
      meta: data.meta,
      location: data.location,
      feeLabel: data.feeLabel,
      description: data.description,
      status: data.status,
      imageKey: data.imageKey,
      imageDataUrl: data.imageDataUrl,
      isFavorited: false,
      isMine: true,
    };
    setPets((prev) => [newPet, ...prev]);
  };

  const handleAdminUpdatePet = async (
    petId: string,
    data: {
      name: string;
      category: PetCategory;
      gender: 'male' | 'female';
      meta: string;
      location: string;
      feeLabel: string;
      description: string;
      status: PetListing['status'];
      imageKey: PetListing['imageKey'];
      imageDataUrl?: string;
    }
  ) => {
    const resolvedImageDataUrl = data.imageDataUrl ? data.imageDataUrl : undefined;
    setPets((prev) =>
      prev.map((p) =>
        p.id === petId ? { ...p, ...data, imageDataUrl: resolvedImageDataUrl } : p
      )
    );
    if (auth?.currentUser) {
      await updatePetInFirestore(petId, data);
    }
  };

  const handleAdminDeletePet = async (petId: string) => {
    setPets((prev) => prev.filter((p) => p.id !== petId));
    if (auth?.currentUser) {
      await deletePetInFirestore(petId);
    }
  };

  const syncCatalogToBackend = useCallback(
    async (
      nextProducts?: PetshopProduct[],
      nextShopSettings?: PetshopSettings,
      nextAdoptSettings?: AdoptionSettings,
      nextChristmasSettings?: ChristmasThemeSettings,
      nextMapSettings?: MapSettings
    ) => {
      const token = await ensureAdminOrStaffToken();
      if (!token) return;
      await fetch('/api/petshop/sync-catalog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...(nextProducts ? { products: nextProducts } : {}),
          ...(nextShopSettings ? { petshopSettings: nextShopSettings } : {}),
          ...(nextAdoptSettings ? { adoptionSettings: nextAdoptSettings } : {}),
          ...(nextChristmasSettings ? { christmasSettings: nextChristmasSettings } : {}),
          ...(nextMapSettings ? { mapSettings: nextMapSettings } : {}),
        }),
      }).catch(() => {});
    },
    [ensureAdminOrStaffToken]
  );

  const handleSaveAdoptionSettings = async (settings: AdoptionSettings) => {
    setAdoptionSettings(settings);
    if (auth?.currentUser) {
      await saveAdoptionSettingsInFirestore(settings);
    }
    await syncCatalogToBackend(undefined, undefined, settings);
  };

  const handleSaveChristmasSettings = async (settings: ChristmasThemeSettings) => {
    setChristmasSettings(settings);
    if (auth?.currentUser) {
      await saveChristmasSettingsInFirestore(settings);
    }
    await syncCatalogToBackend(undefined, undefined, undefined, settings);
  };

  const handleSaveMapSettings = async (settings: MapSettings) => {
    setMapSettings(settings);
    if (auth?.currentUser) {
      await saveMapSettingsInFirestore(settings);
    }
    const token = await ensureAdminOrStaffToken();
    if (token) {
      await fetch('/api/map/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      }).catch(() => {});
    }
    await syncCatalogToBackend(undefined, undefined, undefined, undefined, settings);
  };

  const refreshEloraPodcastRooms = useCallback(async () => {
    try {
      const res = await fetch('/api/elora-podcast/settings');
      if (!res.ok) return;
      const data = (await res.json()) as {
        settings?: EloraPodcastSettings;
        liveRoom?: PodcastBroadcast | null;
        upcomingRoom?: PodcastBroadcast | null;
      };
      if (data.settings) setEloraPodcastSettings(data.settings);
      const incoming = [data.liveRoom, data.upcomingRoom].filter(Boolean) as PodcastBroadcast[];
      setPodcasts((prev) => {
        const withoutElora = prev.filter((p) => !p.id.startsWith('pod-elora-'));
        return [...incoming, ...withoutElora];
      });
    } catch {
      // Non-fatal
    }
  }, []);

  const handleSaveEloraPodcastSettings = async (settings: EloraPodcastSettings) => {
    setEloraPodcastSettings(settings);
    if (auth?.currentUser) {
      try {
        await saveEloraPodcastSettingsInFirestore(settings);
      } catch (err) {
        console.error('Firestore save eloraPodcastSettings failed:', err);
      }
    }
    const token = await ensureAdminOrStaffToken();
    if (token) {
      const res = await fetch('/api/elora-podcast/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      }).catch(() => null);
      if (res?.ok) {
        const data = (await res.json()) as { settings?: EloraPodcastSettings };
        if (data.settings) setEloraPodcastSettings(data.settings);
      }
    }
    await refreshEloraPodcastRooms();
  };

  const handleStartEloraPodcastNow = async (payload: {
    title: string;
    theme: string;
    durationMinutes: number;
    maxGuests: number;
    autoAcceptGuests: boolean;
  }) => {
    const token = await ensureAdminOrStaffToken();
    if (!token) return;
    const res = await fetch('/api/elora-podcast/start-now', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }).catch(() => null);
    if (res?.ok) {
      const data = (await res.json()) as {
        settings?: EloraPodcastSettings;
        liveRoom?: PodcastBroadcast | null;
      };
      if (data.settings) {
        setEloraPodcastSettings(data.settings);
        if (auth?.currentUser) {
          void saveEloraPodcastSettingsInFirestore(data.settings).catch(() => {});
        }
      }
      if (data.liveRoom) {
        setPodcasts((prev) => [
          data.liveRoom!,
          ...prev.filter((p) => p.id !== data.liveRoom!.id),
        ]);
        setActivePodcastId(data.liveRoom.id);
      }
    }
    await refreshEloraPodcastRooms();
  };

  const handleStopEloraPodcastNow = async () => {
    const token = await ensureAdminOrStaffToken();
    if (!token) return;
    const res = await fetch('/api/elora-podcast/stop-now', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }).catch(() => null);
    if (res?.ok) {
      const data = (await res.json()) as { settings?: EloraPodcastSettings };
      if (data.settings) {
        setEloraPodcastSettings(data.settings);
        if (auth?.currentUser) {
          void saveEloraPodcastSettingsInFirestore(data.settings).catch(() => {});
        }
      }
    }
    await refreshEloraPodcastRooms();
  };

  const handleCreateFavoriteLocation = async (
    loc: Omit<
      FavoriteLocationPost,
      'id' | 'likesCount' | 'isLiked' | 'isMine' | 'createdAtLabel'
    >
  ) => {
    const safeOk = await ensureSafePublicContent(
      `${loc.title} ${loc.description} ${loc.address}`,
      'map_location'
    );
    if (!safeOk) return;

    let id = `fav-loc-local-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createFavoriteLocationInFirestore(loc);
      } catch (err) {
        console.error('Firestore save favorite location failed:', err);
      }
    }

    const newItem: FavoriteLocationPost = {
      ...loc,
      id,
      likesCount: 0,
      isLiked: false,
      isMine: true,
      createdAtLabel: 'Baru saja',
    };

    setFavoriteLocations((prev) => [newItem, ...prev]);

    await fetch('/api/map/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newItem),
    }).catch(() => {});
  };

  const handleToggleFavoriteLocationLike = (locationId: string) => {
    const existing = favoriteLocations.find((item) => item.id === locationId);
    if (!existing) return;
    const delta: 1 | -1 = existing.isLiked ? -1 : 1;

    setFavoriteLocations((prev) =>
      prev.map((item) =>
        item.id === locationId
          ? {
              ...item,
              isLiked: !item.isLiked,
              likesCount: Math.max(0, item.likesCount + delta),
            }
          : item
      )
    );

    if (auth?.currentUser) {
      void toggleFavoriteLocationLikeInFirestore(locationId, delta);
    }
    void fetch(`/api/map/favorites/${encodeURIComponent(locationId)}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta }),
    }).catch(() => {});
  };

  const handleDeleteFavoriteLocation = (locationId: string) => {
    setFavoriteLocations((prev) => prev.filter((item) => item.id !== locationId));
    if (auth?.currentUser) {
      void deleteFavoriteLocationInFirestore(locationId);
    }
    void fetch(
      `/api/map/favorites/${encodeURIComponent(locationId)}?authorId=${encodeURIComponent(user.uid)}`,
      { method: 'DELETE' }
    ).catch(() => {});
  };

  const handleSaveAdminQris = async (target: 'petshop' | 'adoption', dataUrl: string | null) => {
    const token = await ensureAdminOrStaffToken();
    if (target === 'adoption') {
      const next: AdoptionSettings = {
        ...adoptionSettings,
        adminQrisImageDataUrl: dataUrl || undefined,
      };
      setAdoptionSettings(next);
      if (auth?.currentUser) {
        await saveAdoptionSettingsInFirestore(next);
      }
      if (token) {
        await fetch('/api/payment-qris', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ adminAdoptionQrisDataUrl: dataUrl }),
        }).catch(() => {});
      }
      return;
    }

    const nextShop: PetshopSettings = {
      ...petshopSettings,
      adminQrisImageDataUrl: dataUrl || undefined,
    };
    setPetshopSettings(nextShop);
    if (auth?.currentUser) {
      await savePetshopSettingsInFirestore(nextShop);
    }
    if (token) {
      await fetch('/api/payment-qris', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ adminPetshopQrisDataUrl: dataUrl }),
      }).catch(() => {});
    }
  };

  const handleSaveVendorQris = async (dataUrl: string | null) => {
    const token = await ensureAdminOrStaffToken();
    const nextShop: PetshopSettings = {
      ...petshopSettings,
      vendorQrisImageDataUrl: dataUrl || undefined,
    };
    setPetshopSettings(nextShop);
    if (auth?.currentUser) {
      await savePetshopSettingsInFirestore(nextShop);
    }
    if (token) {
      await fetch('/api/payment-qris', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ vendorPetshopQrisDataUrl: dataUrl }),
      }).catch(() => {});
    }
  };

  const handlePlacePetshopOrder = async (payload: {
    buyerName: string;
    contact: string;
    shippingAddress: string;
    note?: string;
    items: { product: PetshopProduct; quantity: number }[];
    subtotalIdr: number;
    shippingFeeIdr: number;
    handlingFeeIdr: number;
    totalIdr: number;
    paymentMethod?: PetshopPaymentMethod;
    qrisProofDataUrl?: string;
    sourceChannel?: 'Katalog' | 'Scan Kasir Vendor';
  }) => {
    const buyerId = auth?.currentUser?.uid || user.uid;
    const totalItemsCount = payload.items.reduce((sum, item) => sum + item.quantity, 0);
    const itemsSummary = payload.items
      .map((item) => `${item.product.name} x${item.quantity}`)
      .join(', ');
    const paymentMethod: PetshopPaymentMethod = payload.paymentMethod || 'QRIS Vendor';
    const paymentStatus: PetshopOrder['paymentStatus'] =
      paymentMethod === 'COD'
        ? 'COD'
        : payload.qrisProofDataUrl && payload.sourceChannel === 'Scan Kasir Vendor'
        ? 'Terverifikasi'
        : 'Menunggu Verifikasi';
    const sourceChannel: PetshopOrder['sourceChannel'] = payload.sourceChannel || 'Katalog';

    let id = `order-local-${Date.now()}`;
    if (auth?.currentUser) {
      id = await createPetshopOrderInFirestore({
        buyerId,
        buyerName: payload.buyerName,
        contact: payload.contact,
        shippingAddress: payload.shippingAddress,
        note: payload.note,
        itemsSummary,
        totalItemsCount,
        subtotalIdr: payload.subtotalIdr,
        shippingFeeIdr: payload.shippingFeeIdr,
        handlingFeeIdr: payload.handlingFeeIdr,
        totalIdr: payload.totalIdr,
        status: 'Menunggu',
        paymentMethod,
        qrisProofDataUrl: payload.qrisProofDataUrl,
        paymentStatus,
        sourceChannel,
      });
    } else {
      try {
        const res = await fetch('/api/petshop/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            buyerId,
            buyerName: payload.buyerName,
            contact: payload.contact,
            shippingAddress: payload.shippingAddress,
            note: payload.note,
            itemsSummary,
            totalItemsCount,
            subtotalIdr: payload.subtotalIdr,
            shippingFeeIdr: payload.shippingFeeIdr,
            handlingFeeIdr: payload.handlingFeeIdr,
            totalIdr: payload.totalIdr,
            status: 'Menunggu',
            paymentMethod,
            qrisProofDataUrl: payload.qrisProofDataUrl,
            paymentStatus,
            sourceChannel,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { item?: PetshopOrder };
          if (data.item?.id) id = data.item.id;
        }
      } catch {
        // Non-fatal server POS order fallback
      }
    }

    const newOrder: PetshopOrder = {
      id,
      buyerId,
      buyerName: payload.buyerName,
      contact: payload.contact,
      shippingAddress: payload.shippingAddress,
      note: payload.note,
      itemsSummary,
      totalItemsCount,
      subtotalIdr: payload.subtotalIdr,
      shippingFeeIdr: payload.shippingFeeIdr,
      handlingFeeIdr: payload.handlingFeeIdr,
      totalIdr: payload.totalIdr,
      status: 'Menunggu',
      paymentMethod,
      qrisProofDataUrl: payload.qrisProofDataUrl,
      paymentStatus,
      sourceChannel,
      createdAtLabel: 'Baru saja',
    };
    setPetshopOrders((prev) => [newOrder, ...prev]);

    const qtyByProductId = new Map(payload.items.map((item) => [item.product.id, item.quantity]));
    const updatedProducts = petshopProducts.map((prod) => {
      const orderedQty = qtyByProductId.get(prod.id);
      if (!orderedQty) return prod;
      const nextStock = Math.max(0, prod.stock - orderedQty);
      return {
        ...prod,
        stock: nextStock,
        status: nextStock === 0 ? ('Habis' as const) : prod.status,
      };
    });
    setPetshopProducts(updatedProducts);
    void syncCatalogToBackend(updatedProducts);
  };

  const handleAdminAddPetshopProduct = async (data: Omit<PetshopProduct, 'id'>) => {
    let id = `shop-local-${Date.now()}`;
    if (auth?.currentUser) {
      try {
        id = await createPetshopProductInFirestore(data);
      } catch (err) {
        console.error(err);
      }
    }
    const nextList = [{ ...data, id }, ...petshopProducts];
    setPetshopProducts(nextList);
    await syncCatalogToBackend(nextList);
  };

  const handleAdminUpdatePetshopProduct = async (
    productId: string,
    updates: Partial<Omit<PetshopProduct, 'id'>>
  ) => {
    const nextList = petshopProducts.map((p) => (p.id === productId ? { ...p, ...updates } : p));
    setPetshopProducts(nextList);
    if (auth?.currentUser) {
      await updatePetshopProductInFirestore(productId, updates);
    }
    await syncCatalogToBackend(nextList);
  };

  const handleAdminDeletePetshopProduct = async (productId: string) => {
    const nextList = petshopProducts.filter((p) => p.id !== productId);
    setPetshopProducts(nextList);
    if (auth?.currentUser) {
      await deletePetshopProductInFirestore(productId);
    }
    await syncCatalogToBackend(nextList);
  };

  const handleSavePetshopSettings = async (settings: PetshopSettings) => {
    setPetshopSettings(settings);
    if (auth?.currentUser) {
      await savePetshopSettingsInFirestore(settings);
    }
    await syncCatalogToBackend(undefined, settings);
  };

  const handleUpdatePetshopOrderStatus = async (
    orderId: string,
    status: PetshopOrderStatus,
    paymentStatus?: PetshopOrder['paymentStatus']
  ) => {
    setPetshopOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              paymentStatus: paymentStatus || o.paymentStatus,
            }
          : o
      )
    );
    if (auth?.currentUser) {
      await updatePetshopOrderStatusInFirestore(orderId, status, paymentStatus);
    }
    const token = await ensureAdminOrStaffToken();
    if (token) {
      await fetch(`/api/petshop/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, ...(paymentStatus ? { paymentStatus } : {}) }),
      }).catch(() => {});
    }
  };

  const handleUpdateReportStatus = (
    reportId: string,
    status: ModerationReport['status']
  ) => {
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status } : r))
    );
    if (auth?.currentUser) {
      void updateReportStatusInFirestore(reportId, status);
    }
  };

  const handleSeedDatabase = async () => {
    if (!auth?.currentUser) return;
    await seedStarterDatabaseInFirestore(auth?.currentUser.uid, user.displayName);
    await hydrateCloudWorkspace(auth?.currentUser.uid, user.role === 'admin');
  };

  const challengePost = useMemo(
    () => posts.find((p) => p.isChallengeFeatured) || posts[0] || INITIAL_POSTS[1],
    [posts]
  );

  const handleClearDeepLinkProduct = useCallback(() => {
    setDeepLinkProductId(null);
  }, []);

  const handleChangePreferredTravelMode = useCallback(
    (mode: GlobalDeviceSettings['preferredTravelMode']) => {
      updateGlobalDeviceSettings({ preferredTravelMode: mode });
    },
    [updateGlobalDeviceSettings]
  );

  const handleShowCompanionToast = useCallback(
    (msg: string) => {
      showCompanionNotice(msg);
    },
    [showCompanionNotice]
  );

  const handleStopExternalCompanion = useCallback(() => {
    stopCompanionSession(false);
  }, [stopCompanionSession]);

  const isAuthScreen = currentScreen === 'welcome' || currentScreen === 'register';
  const isGuestMapScreen = currentScreen === 'peta' && !isSignedInLocally;
  const showMobileBottomNav =
    !isAuthScreen &&
    !isGuestMapScreen &&
    currentScreen !== 'elora' &&
    currentScreen !== 'karaoke' &&
    currentScreen !== 'peta';
  const showChristmasOverlay =
    currentScreen === 'welcome' ||
    currentScreen === 'beranda' ||
    currentScreen === 'elora' ||
    currentScreen === 'diary' ||
    currentScreen === 'profil' ||
    currentScreen === 'petshop' ||
    currentScreen === 'pets';

  if (currentScreen === 'welcome') {
    return (
      <>
        <ChristmasHomeOverlay settings={christmasSettings} />
        <WelcomeScreen
          onNavigate={handleNavigate}
          onGoogleLogin={handleGoogleLogin}
          onUsernameLogin={handleUsernameLogin}
          authLoading={authLoading}
          authError={authError}
        />
        {(authLoading || cloudHydrating) && (
          <NeonHeartLoader
            overlay
            size="lg"
            label={authLoading ? 'Menghubungkan akun...' : 'Menyinkronkan ruang tenang...'}
            sublabel="Sebentar ya, kami sedang menyiapkan ruang amanmu"
          />
        )}
      </>
    );
  }

  if (currentScreen === 'register') {
    return (
      <>
        <Suspense
          fallback={
            <NeonHeartLoader
              fullScreen
              size="lg"
              label="Menyiapkan pendaftaran..."
              sublabel="Memuat formulir ruang aman Lunea"
            />
          }
        >
          <RegisterScreen
            onNavigate={handleNavigate}
            onCompleteRegistration={handleCompleteRegistration}
            authLoading={authLoading}
            authError={authError}
          />
        </Suspense>
        {(authLoading || cloudHydrating) && (
          <NeonHeartLoader
            overlay
            size="lg"
            label={authLoading ? 'Menyimpan akun...' : 'Menyinkronkan ruang tenang...'}
          />
        )}
      </>
    );
  }

  return (
    <div className="relative min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col md:flex-row">
      {/* Clean Welcome-Style Gingham, Clouds & Stars Background (all pages except Welcome & Register) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url('${LUNEA_IMAGES.appSkyBackground}')` }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none bg-light-surface/20 dark:bg-dark-surface/85"
      />
      {showChristmasOverlay && <ChristmasHomeOverlay settings={christmasSettings} />}

      {!isGuestMapScreen && (
        <DesktopSidebar
          currentScreen={currentScreen}
          onNavigate={handleNavigate}
          user={user}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
        />
      )}

      <div className="relative z-10 flex-1 min-w-0">
        <Suspense
          fallback={
            <NeonHeartLoader
              fullScreen
              size="lg"
              label="Memuat ruang tenang..."
              sublabel="Menyiapkan halaman dengan cepat dan lembut"
            />
          }
        >
        {currentScreen === 'beranda' && (
          <BerandaScreen
            user={user}
            posts={posts}
            notifications={notifications}
            spotlightOffer={spotlightOffer}
            spotlightFeedback={spotlightFeedback}
            christmasSettings={christmasSettings}
            companion={eloraCompanionController}
            onNavigate={handleNavigate}
            onToggleLikePost={handleToggleLikePost}
            onToggleBookmarkPost={handleToggleBookmarkPost}
            onAddComment={handleAddComment}
            onCreatePost={handleCreatePost}
            onDeletePost={handleDeletePost}
            onReportPost={handleReportPost}
            onExpandComments={handleExpandComments}
            onAcceptSpotlight={handleAcceptSpotlightOffer}
            onRejectSpotlight={handleRejectSpotlightOffer}
            onRerollSpotlight={() => handleRerollSpotlightOffer('post')}
            onRespondEntrySpotlight={handleRespondEntrySpotlight}
            onMarkNotificationsRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
            onOpenGlobalSettings={openGlobalSettingsModal}
            eloraFeatureCommand={eloraFeatureCommand}
          />
        )}

        {currentScreen === 'elora' && (
          <EloraScreen
            user={user}
            messages={eloraMessages}
            upcomingReminders={activeScheduleReminders}
            isDark={isDark}
            voiceName={eloraVoiceName}
            patientListeningMode={eloraPatientMode}
            calmCommand={eloraCalmCommand}
            richContext={eloraRichContext}
            onChangeVoice={setEloraVoiceName}
            onChangePatientListeningMode={setEloraPatientMode}
            onExecuteAppActions={executeEloraAppActions}
            onStopExternalCompanion={handleStopExternalCompanion}
            onSendMessage={handleSendEloraMessage}
            onAppendVoiceTurn={handleAppendEloraVoiceTurn}
            onClearHistory={handleClearEloraHistory}
            onNavigate={handleNavigate}
            onMarkScheduleComplete={(scheduleId) => handleToggleScheduleComplete(scheduleId, true)}
            globalWakeLock={globalDeviceSettings.globalWakeLock}
            preferredTravelMode={globalDeviceSettings.preferredTravelMode}
            bluetoothDeviceName={
              bluetoothConnection?.connected
                ? bluetoothConnection.name
                : globalDeviceSettings.bluetoothDeviceName || null
            }
            isSending={eloraSending}
            errorMsg={eloraError}
          />
        )}

        {currentScreen === 'diary' && (
          <DiaryScreen
            userUid={user.uid}
            userName={user.displayName}
            diaries={diaries}
            spotlightOffer={spotlightOffer}
            spotlightFeedback={spotlightFeedback}
            onNavigate={handleNavigate}
            onToggleFavorite={handleToggleFavoriteDiary}
            onCreateDiary={handleCreateDiary}
            onUpdateDiary={handleUpdateDiary}
            onDeleteDiary={handleDeleteDiary}
            onAcceptSpotlight={handleAcceptSpotlightOffer}
            onRejectSpotlight={handleRejectSpotlightOffer}
            onRerollSpotlight={() => handleRerollSpotlightOffer('diary')}
            onRespondEntrySpotlight={handleRespondEntrySpotlight}
            eloraFeatureCommand={eloraFeatureCommand}
          />
        )}

        {currentScreen === 'tantangan' && (
          <TantanganScreen
            key={`tantangan-${tantanganTab}`}
            user={user}
            challengePost={challengePost}
            poll={poll}
            spotlightOffer={spotlightOffer}
            spotlightFeedback={spotlightFeedback}
            initialTab={tantanganTab}
            onNavigate={handleNavigate}
            onSubmitChallengeComment={handleSubmitChallengeComment}
            onVotePoll={handleVotePoll}
            onDeleteChallengePost={handleDeletePost}
            onDeletePoll={handleDeletePoll}
            onAcceptSpotlight={handleAcceptSpotlightOffer}
            onRejectSpotlight={handleRejectSpotlightOffer}
            onRerollSpotlight={() => handleRerollSpotlightOffer()}
          />
        )}

        {currentScreen === 'karaoke' && (
          <KaraokeScreen
            user={user}
            userUid={user.uid}
            playlists={playlists}
            initialPlaylistId={activeKaraokePlaylistId}
            karaokeRooms={karaokeRooms}
            activeRoomId={activeKaraokeRoomId}
            duetRequests={karaokeDuetRequests}
            onSelectRoom={(roomId) => setActiveKaraokeRoomId(roomId)}
            onSaveRoom={handleSaveKaraokeRoom}
            onDeleteRoom={handleDeleteKaraokeRoom}
            onRequestDuet={handleRequestKaraokeDuet}
            onRespondDuetRequest={handleRespondKaraokeDuetRequest}
            onCancelDuetRequest={handleCancelKaraokeDuetRequest}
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
            playlists={playlists}
            messages={podcastMessages}
            joinRequests={podcastJoinRequests}
            onNavigate={handleNavigate}
            onSelectPodcast={(pid) => setActivePodcastId(pid)}
            onToggleRemind={handleTogglePodcastRemind}
            onCreatePodcast={handleCreatePodcast}
            onAddPlaylist={handleAddKaraokePlaylist}
            onUpdatePodcastSettings={handleUpdatePodcastSettings}
            onTogglePodcastLive={handleTogglePodcastLive}
            onDeletePodcast={handleDeletePodcast}
            onSendLiveMessage={handleSendLiveMessage}
            onRequestJoinPodcast={handleRequestJoinPodcast}
            onRespondJoinRequest={handleRespondJoinRequest}
            onCancelJoinRequest={handleCancelJoinRequest}
            eloraPodcastSettings={eloraPodcastSettings}
            onReceiveLiveChatMessage={handleReceivePodcastChatMessage}
            onSyncLiveChatMessages={handleSyncPodcastChatMessages}
            onOpenAdminEloraSchedule={
              user.role === 'admin' ? () => handleNavigate('admin') : undefined
            }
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

        {currentScreen === 'petshop' && (
          <PetshopScreen
            user={user}
            products={petshopProducts}
            settings={petshopSettings}
            orders={petshopOrders}
            initialProductId={deepLinkProductId}
            onClearInitialProduct={handleClearDeepLinkProduct}
            onNavigate={handleNavigate}
            onPlaceOrder={handlePlacePetshopOrder}
          />
        )}

        {currentScreen === 'vendor' && (
          <VendorPetshopScreen
            user={user}
            products={petshopProducts}
            petshopSettings={petshopSettings}
            adoptionSettings={adoptionSettings}
            orders={petshopOrders}
            adoptionRequests={adoptionRequests}
            onNavigate={handleNavigate}
            onAddProduct={handleAdminAddPetshopProduct}
            onUpdateProduct={handleAdminUpdatePetshopProduct}
            onDeleteProduct={handleAdminDeletePetshopProduct}
            onSavePetshopSettings={handleSavePetshopSettings}
            onSaveAdoptionSettings={handleSaveAdoptionSettings}
            onSaveVendorQris={handleSaveVendorQris}
            onSaveAdminQris={handleSaveAdminQris}
            onPlacePosOrder={handlePlacePetshopOrder}
            onUpdateOrderStatus={handleUpdatePetshopOrderStatus}
            onUpdateAdoptionStatus={handleUpdateAdoptionStatus}
          />
        )}

        {currentScreen === 'profil' && (
          <ProfilScreen
            user={user}
            diaries={diaries}
            playlists={playlists}
            schedules={personalSchedules}
            bookmarkedPostsCount={posts.filter((p) => p.isBookmarked).length}
            myPetsCount={pets.filter((p) => p.isMine || p.ownerId === user.uid).length}
            petshopOrdersCount={
              petshopOrders.filter(
                (o) =>
                  o.buyerId === user.uid ||
                  o.buyerId === 'local-dreamer' ||
                  o.buyerId === 'me'
              ).length
            }
            isDark={isDark}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            onNavigate={handleNavigate}
            onUpdateProfile={handleUpdateProfile}
            onReplayBirthdaySplash={() => setShowBirthdaySplash(true)}
            onAddSchedule={handleAddSchedule}
            onToggleScheduleComplete={handleToggleScheduleComplete}
            onToggleScheduleReminder={handleToggleScheduleReminder}
            onDeleteSchedule={handleDeleteSchedule}
            onAskEloraAboutSchedule={handleAskEloraAboutSchedule}
            onUpdateNotificationPrefs={handleUpdateNotificationPrefs}
            onAddKaraokePlaylist={handleAddKaraokePlaylist}
            onTogglePlaylistVisibility={handleTogglePlaylistVisibility}
            onDeletePlaylist={handleDeletePlaylist}
            onOpenKaraokePlaylist={(playlistId) => {
              setActiveKaraokePlaylistId(playlistId);
              handleNavigate('karaoke');
            }}
            onUpdateAliases={handleUpdateAliases}
            onChangePassword={handleChangePassword}
            onGoogleSync={handleGoogleLogin}
            onLogout={handleLogout}
            onOpenGlobalSettings={openGlobalSettingsModal}
            eloraFeatureCommand={eloraFeatureCommand}
          />
        )}

        {currentScreen === 'peta' && (
          <PetaScreen
            currentUser={user}
            isAdmin={user.role === 'admin'}
            isGuestMode={isGuestMapScreen}
            mapSettings={mapSettings}
            favoriteLocations={favoriteLocations}
            travelMode={globalDeviceSettings.preferredTravelMode}
            onChangeTravelMode={handleChangePreferredTravelMode}
            autoGpsOnMount={globalDeviceSettings.autoGpsOnMap}
            onOpenGlobalSettings={openGlobalSettingsModal}
            eloraMapCommand={eloraMapCommand}
            eloraFeatureCommand={eloraFeatureCommand}
            onBack={() => handleNavigate(isSignedInLocally ? 'beranda' : 'welcome')}
            onOpenAdminMapSettings={
              user.role === 'admin' ? () => handleNavigate('admin') : undefined
            }
            onCreateFavoriteLocation={handleCreateFavoriteLocation}
            onToggleFavoriteLocationLike={handleToggleFavoriteLocationLike}
            onDeleteFavoriteLocation={handleDeleteFavoriteLocation}
            onShowToast={handleShowCompanionToast}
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
            petshopProducts={petshopProducts}
            petshopSettings={petshopSettings}
            petshopOrders={petshopOrders}
            analytics={adminAnalytics}
            analyticsLoading={analyticsLoading}
            onRefreshAnalytics={refreshAdminAnalytics}
            onNavigate={handleNavigate}
            onAddPet={handleAdminAddPet}
            onUpdatePet={handleAdminUpdatePet}
            onDeletePet={handleAdminDeletePet}
            onUpdateAdoptionStatus={handleUpdateAdoptionStatus}
            onSaveSettings={handleSaveAdoptionSettings}
            onSaveAdminQris={handleSaveAdminQris}
            onAddPetshopProduct={handleAdminAddPetshopProduct}
            onUpdatePetshopProduct={handleAdminUpdatePetshopProduct}
            onDeletePetshopProduct={handleAdminDeletePetshopProduct}
            onSavePetshopSettings={handleSavePetshopSettings}
            onUpdatePetshopOrderStatus={handleUpdatePetshopOrderStatus}
            onUpdateReportStatus={handleUpdateReportStatus}
            onSeedDatabase={handleSeedDatabase}
            staffAccounts={staffAccounts}
            staffAccountsLoading={staffAccountsLoading}
            onRefreshStaffAccounts={handleRefreshStaffAccounts}
            onCreateStaffAccount={handleCreateStaffAccount}
            onUpdateStaffAccount={handleUpdateStaffAccount}
            onDeleteStaffAccount={handleDeleteStaffAccount}
            christmasSettings={christmasSettings}
            onSaveChristmasSettings={handleSaveChristmasSettings}
            mapSettings={mapSettings}
            favoriteLocations={favoriteLocations}
            onSaveMapSettings={handleSaveMapSettings}
            onDeleteFavoriteLocation={handleDeleteFavoriteLocation}
            eloraPodcastSettings={eloraPodcastSettings}
            onSaveEloraPodcastSettings={handleSaveEloraPodcastSettings}
            onStartEloraPodcastNow={handleStartEloraPodcastNow}
            onStopEloraPodcastNow={handleStopEloraPodcastNow}
            eloraFeatureCommand={eloraFeatureCommand}
          />
        )}
        </Suspense>
      </div>

      {!isAuthScreen && !isGuestMapScreen && currentScreen !== 'beranda' && (
        <EloraFloatingCompanion
          companion={eloraCompanionController}
          onOpenEloraRoom={() => handleNavigate('elora')}
        />
      )}

      {showMobileBottomNav && (
        <BottomNav currentScreen={currentScreen} onNavigate={handleNavigate} />
      )}

      {eloraGuardianNotice && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] max-w-md w-[calc(100%-2rem)] rounded-2xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error/40 shadow-xl px-4 py-3 flex items-start gap-3"
        >
          <span className="material-symbols-outlined text-title-lg shrink-0 mt-0.5" aria-hidden="true">
            shield_lock
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-title text-label-lg">Penjaga Ruang Aman Elora</p>
            <p className="font-body text-body-sm mt-0.5">{eloraGuardianNotice}</p>
          </div>
          <button
            type="button"
            onClick={() => setEloraGuardianNotice(null)}
            aria-label="Tutup peringatan moderasi Elora"
            className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {(authLoading || cloudHydrating) && (
        <NeonHeartLoader
          overlay
          size="lg"
          label="Menyinkronkan ruang tenang..."
          sublabel="Memuat pembaruan terbaru untukmu"
        />
      )}

      {showBirthdaySplash && user.birthDate && (
        <EloraBirthdaySplash
          displayName={user.displayName}
          birthDate={user.birthDate}
          onClose={() => setShowBirthdaySplash(false)}
          onTalkToElora={() => {
            setShowBirthdaySplash(false);
            handleNavigate('elora');
          }}
        />
      )}

      {showScheduleReminderModal &&
        !showBirthdaySplash &&
        activeScheduleReminders.length > 0 && (
          <EloraScheduleReminderBanner
            displayName={user.displayName}
            reminders={activeScheduleReminders}
            onDismiss={() => setShowScheduleReminderModal(false)}
            onMarkComplete={async (scheduleId) => {
              await handleToggleScheduleComplete(scheduleId, true);
              setShowScheduleReminderModal(false);
            }}
            onOpenCalendar={() => {
              setShowScheduleReminderModal(false);
              handleNavigate('profil');
            }}
            onTalkToElora={(rem) => handleAskEloraAboutSchedule(rem.schedule)}
          />
        )}

      <GlobalDeviceSettingsModal
        open={showGlobalSettingsModal}
        initialSection={globalSettingsSection}
        settings={globalDeviceSettings}
        onUpdateSettings={updateGlobalDeviceSettings}
        theme={isDark ? 'dark' : 'light'}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        eloraVoiceName={eloraVoiceName}
        onChangeEloraVoiceName={setEloraVoiceName}
        eloraPatientListening={eloraPatientMode}
        onToggleEloraPatientListening={() => setEloraPatientMode((prev) => !prev)}
        notificationsEnabled={Boolean(user.notifDaily ?? true)}
        onToggleNotifications={() => {
          const next = !(user.notifDaily ?? true);
          void handleUpdateNotificationPrefs(next, next);
        }}
        bluetoothConnection={bluetoothConnection}
        onBluetoothConnected={handleBluetoothConnected}
        onBluetoothDisconnected={handleBluetoothDisconnected}
        onClose={() => setShowGlobalSettingsModal(false)}
      />
    </div>
  );
}
