import { useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_CHRISTMAS_SETTINGS, LUNEA_IMAGES } from '../data/luneaAssets';
import { MOOD_OPTIONS, getMoodOption } from '../data/moodOptions';
import { ChristmasFestiveBanner } from '../components/ChristmasHomeDecorations';
import { EloraLivingAvatar } from '../components/EloraLivingAvatar';
import { GuidedCalmSessionCard } from '../components/GuidedCalmSessionCard';
import { LuneaBrand } from '../components/LuneaBrand';
import { RandomSpotlightBanner } from '../components/RandomSpotlightBanner';
import { ResilientImage } from '../components/ResilientImage';
import { isChristmasThemeActive } from '../lib/christmasHelper';
import { compressImageFileToDataUrl } from '../lib/imageUpload';
import {
  primeWakeLockFromGesture,
  releasePrimedWakeLockIfIdle,
} from '../lib/useWakeLock';
import type { EloraCompanionController, EloraFeatureCommandId } from '../types/eloraActions';
import type {
  AppNotification,
  ChristmasThemeSettings,
  CommunityPost,
  MoodCategoryId,
  RandomSpotlightOffer,
  RandomSpotlightTarget,
  ScreenId,
  UserProfile,
} from '../types/lunea';

interface BerandaUpcomingSchedule {
  title: string;
  date: string;
  time?: string;
  category: string;
}

interface BerandaScreenProps {
  user: UserProfile;
  posts: CommunityPost[];
  notifications: AppNotification[];
  spotlightOffer: RandomSpotlightOffer | null;
  spotlightFeedback?: { status: 'accepted' | 'rejected'; message: string } | null;
  christmasSettings?: ChristmasThemeSettings;
  companion: EloraCompanionController;
  onNavigate: (screen: ScreenId, options?: { tantanganTab?: 'tantangan' | 'polling' }) => void;
  onToggleLikePost: (postId: string) => void;
  onToggleBookmarkPost: (postId: string) => void;
  onAddComment: (postId: string, content: string) => void;
  onCreatePost: (
    content: string,
    options?: { mood?: MoodCategoryId; imageDataUrl?: string; allowRandomSpotlight?: boolean }
  ) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onReportPost: (postId: string, reason: string) => Promise<void>;
  onExpandComments: (postId: string) => Promise<void>;
  onAcceptSpotlight: (offer: RandomSpotlightOffer) => Promise<void>;
  onRejectSpotlight: (offer: RandomSpotlightOffer) => Promise<void>;
  onRerollSpotlight: () => void;
  onRespondEntrySpotlight: (
    sourceType: 'diary' | 'post',
    sourceId: string,
    decision: 'accept' | 'reject',
    target?: RandomSpotlightTarget
  ) => Promise<void>;
  onMarkNotificationsRead: () => void;
  onOpenGlobalSettings?: (section?: 'all' | 'bluetooth' | 'gps') => void;
  eloraFeatureCommand?: {
    id: number;
    feature: EloraFeatureCommandId;
    subTab?: string;
  } | null;
}

const FEATURE_TILES: {
  label: string;
  icon: string;
  accent?: boolean;
  screen: ScreenId;
  tantanganTab?: 'tantangan' | 'polling';
}[] = [
  { label: 'Diary', icon: 'menu_book', screen: 'diary' },
  { label: 'Curhat Anonim', icon: 'smart_toy', accent: true, screen: 'elora' },
  { label: 'Karaoke', icon: 'music_note', screen: 'karaoke' },
  { label: 'Pets', icon: 'pets', screen: 'pets' },
  { label: 'Petshop', icon: 'storefront', accent: true, screen: 'petshop' },
  { label: 'Tantangan', icon: 'emoji_events', accent: true, screen: 'tantangan', tantanganTab: 'tantangan' },
  { label: 'Jejak Pendapat', icon: 'bar_chart', screen: 'tantangan', tantanganTab: 'polling' },
  { label: 'Komunitas', icon: 'forum', screen: 'beranda' },
  { label: 'Podcast', icon: 'podcasts', accent: true, screen: 'podcast' },
];

export function BerandaScreen({
  user,
  posts,
  notifications,
  spotlightOffer,
  spotlightFeedback,
  christmasSettings = INITIAL_CHRISTMAS_SETTINGS,
  companion,
  onNavigate,
  onToggleLikePost,
  onToggleBookmarkPost,
  onAddComment,
  onCreatePost,
  onDeletePost,
  onReportPost,
  onExpandComments,
  onAcceptSpotlight,
  onRejectSpotlight,
  onRerollSpotlight,
  onRespondEntrySpotlight,
  onMarkNotificationsRead,
  onOpenGlobalSettings,
  eloraFeatureCommand,
}: BerandaScreenProps) {
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [xmasBannerDismissed, setXmasBannerDismissed] = useState(false);
  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodCategoryId | 'all'>('all');
  const [newPostText, setNewPostText] = useState('');
  const [newPostMood, setNewPostMood] = useState<MoodCategoryId>('tenang');
  const [newPostImageUrl, setNewPostImageUrl] = useState<string | undefined>(undefined);
  const [newPostAllowSpotlight, setNewPostAllowSpotlight] = useState(true);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [feedFilter, setFeedFilter] = useState<'semua' | 'tersimpan'>('semua');
  const [previewImage, setPreviewImage] = useState<{ src: string; alt: string; subtitle?: string } | null>(null);
  const postImageInputRef = useRef<HTMLInputElement | null>(null);

  // Elora 3-second press-and-hold timer on Beranda photo frame (delegated to shared companion)
  const [holdProgress, setHoldProgress] = useState(0);
  const [homeChatInput, setHomeChatInput] = useState('');
  const holdStartRef = useRef<number | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const lastFeatureCmdIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!eloraFeatureCommand || eloraFeatureCommand.id === lastFeatureCmdIdRef.current) return;
    lastFeatureCmdIdRef.current = eloraFeatureCommand.id;
    if (eloraFeatureCommand.feature === 'open_beranda_post') {
      setShowNewPostModal(true);
    }
  }, [eloraFeatureCommand]);

  const isChristmasActive = useMemo(
    () => isChristmasThemeActive(christmasSettings),
    [christmasSettings]
  );

  useEffect(() => {
    setXmasBannerDismissed(false);
  }, [christmasSettings.enabled, christmasSettings.showFestiveBanner, christmasSettings.headlineText]);

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
      }
    };
  }, []);

  const handleSendHomeChatText = () => {
    const trimmed = homeChatInput.trim();
    if (!trimmed) return;
    setHomeChatInput('');
    companion.sendText(trimmed);
  };

  const cancelEloraHold = () => {
    const wasHolding = holdStartRef.current !== null;
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    holdStartRef.current = null;
    setHoldProgress(0);
    if (wasHolding) {
      releasePrimedWakeLockIfIdle();
    }
  };

  const handleEloraPhotoPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    companion.primeAudioFromGesture();

    if (companion.sessionState === 'active' || companion.sessionState === 'connecting') {
      companion.stop();
      return;
    }

    const start = performance.now();
    holdStartRef.current = start;
    setHoldProgress(0.02);

    const HOLD_DURATION_MS = 3000;
    const tick = (now: number) => {
      if (holdStartRef.current === null) return;
      const elapsed = now - holdStartRef.current;
      const progress = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(progress);
      if (progress >= 1) {
        holdRafRef.current = null;
        holdStartRef.current = null;
        setHoldProgress(0);
        try {
          navigator.vibrate?.(45);
        } catch {
          // Ignore unsupported vibrate
        }
        companion.activateFromHome();
        return;
      }
      holdRafRef.current = window.requestAnimationFrame(tick);
    };
    holdRafRef.current = window.requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (!previewImage) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewImage(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewImage]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const bookmarkedCount = useMemo(
    () => posts.filter((p) => p.isBookmarked).length,
    [posts]
  );
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasActiveFilter = feedFilter === 'tersimpan' || selectedMood !== 'all' || normalizedQuery.length > 0;
  const filteredPosts = useMemo(
    () =>
      posts.filter((post) => {
        if (feedFilter === 'tersimpan' && !post.isBookmarked) return false;
        const moodMeta = getMoodOption(post.mood, post.content);
        if (selectedMood !== 'all' && moodMeta.id !== selectedMood) return false;
        if (normalizedQuery) {
          const haystack = `${post.content} ${post.authorLabel} ${moodMeta.label} ${moodMeta.emoji}`.toLowerCase();
          if (!haystack.includes(normalizedQuery)) return false;
        }
        return true;
      }),
    [posts, feedFilter, selectedMood, normalizedQuery]
  );

  const handleOpenNotifs = () => {
    setShowNotifDrawer(true);
    onMarkNotificationsRead();
  };

  const handlePostPhotoSelect = async (file: File) => {
    setImageError(null);
    setImageUploading(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setNewPostImageUrl(compressed);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      setImageUploading(false);
    }
  };

  const handlePublishPost = async () => {
    const trimmed = newPostText.trim();
    if (!trimmed) return;
    await onCreatePost(trimmed, {
      mood: newPostMood,
      imageDataUrl: newPostImageUrl,
      allowRandomSpotlight: newPostAllowSpotlight,
    });
    setNewPostText('');
    setNewPostMood('tenang');
    setNewPostImageUrl(undefined);
    setNewPostAllowSpotlight(true);
    setImageError(null);
    setShowNewPostModal(false);
  };

  const handleSendComment = (postId: string) => {
    const trimmed = commentDraft.trim();
    if (!trimmed) return;
    onAddComment(postId, trimmed);
    setCommentDraft('');
  };

  return (
    <div className="w-full flex flex-col relative">
      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="flex items-center md:hidden">
          <LuneaBrand size="sm" onHeartClick={() => onNavigate('peta')} />
        </div>
        <div className="hidden md:flex items-center gap-gutter-sm">
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Beranda
          </h1>
          <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            · Selamat datang kembali, {user.displayName}
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setShowNewPostModal(true)}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shadow-sm hover:bg-light-primary-container transition-colors min-h-[40px]"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              edit_note
            </span>
            <span className="whitespace-nowrap">Curhat</span>
          </button>

          {onOpenGlobalSettings && (
            <button
              type="button"
              aria-label="Pengaturan Global & Bluetooth"
              title="Pengaturan Global, GPS & Bluetooth"
              onClick={() => onOpenGlobalSettings('all')}
              className="w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-low transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg text-light-on-surface dark:text-dark-on-surface" aria-hidden="true">
                tune
              </span>
            </button>
          )}

          <button
            type="button"
            aria-label="Notifikasi"
            onClick={handleOpenNotifs}
            className="relative w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg text-light-on-surface dark:text-dark-on-surface" aria-hidden="true">
              notifications
            </span>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-on-accent font-label text-label-sm flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full">
        {isChristmasActive &&
          christmasSettings.showFestiveBanner &&
          !xmasBannerDismissed && (
            <ChristmasFestiveBanner
              settings={christmasSettings}
              onOpenCalendar={() => onNavigate('profil')}
              onTalkToElora={() => onNavigate('elora')}
              onDismiss={() => setXmasBannerDismissed(true)}
            />
          )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left / Main Column */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {/* Greeting Hero Banner */}
            <section
              aria-label="Sapaan Elora"
              className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="grid grid-cols-12 items-center gap-gutter-md">
                <button
                  type="button"
                  onClick={() => {
                    primeWakeLockFromGesture();
                    onNavigate('elora');
                  }}
                  className="col-span-7 text-left flex flex-col gap-gutter-xs rounded-lg p-1 -m-1 hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container-high/50 transition-colors"
                >
                  <div className="flex items-center gap-gutter-xs">
                    <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Halo, Bestie Elora!
                    </h2>
                    <span
                      className="material-symbols-outlined material-symbols-filled text-title-md text-accent"
                      aria-hidden="true"
                    >
                      favorite
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                    Apa yang sedang kamu rasakan hari ini?
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary">
                    Mulai bercerita
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </span>
                </button>

                <div className="col-span-5 flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={handleEloraPhotoPointerDown}
                    onPointerUp={cancelEloraHold}
                    onPointerCancel={cancelEloraHold}
                    onPointerLeave={cancelEloraHold}
                    onContextMenu={(e) => e.preventDefault()}
                    aria-label={
                      companion.sessionState !== 'idle'
                        ? 'Elora sedang aktif berbicara dan standby mendengar, ketuk untuk menonaktifkan'
                        : 'Tekan dan tahan foto Elora selama 3 detik agar Elora aktif berbicara dan standby mendengar'
                    }
                    className={`relative w-full max-w-[10.5rem] aspect-square rounded-xl p-[3px] touch-none select-none transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E] ${
                      companion.isSpeaking
                        ? 'lunea-elora-neon-green-frame'
                        : companion.sessionState === 'active'
                        ? 'lunea-elora-standby-aura bg-gradient-to-br from-[#22C55E]/75 via-[#10B981]/60 to-[#4ADE80]/75'
                        : companion.sessionState === 'connecting'
                        ? 'ring-2 ring-[#22C55E]/70 shadow-[0_0_16px_rgba(34,197,94,0.45)]'
                        : holdProgress > 0
                        ? 'scale-[0.98]'
                        : 'hover:opacity-95'
                    }`}
                    style={
                      companion.isSpeaking
                        ? {
                            boxShadow: `0 0 ${Math.round(16 + companion.voiceLevel * 28)}px rgba(0, 255, 136, ${(
                              0.68 +
                              companion.voiceLevel * 0.3
                            ).toFixed(2)}), 0 0 ${Math.round(
                              30 + companion.voiceLevel * 42
                            )}px rgba(34, 197, 94, ${(0.42 + companion.voiceLevel * 0.4).toFixed(2)})`,
                          }
                        : undefined
                    }
                  >
                    {/* Animated Neon Green Rotating Halo Rim when Elora is Speaking */}
                    {companion.isSpeaking && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none"
                      >
                        <span className="lunea-elora-neon-green-rim absolute -inset-[45%] block" />
                      </span>
                    )}

                    {/* 3-Second Hold Progress Fill Overlay */}
                    {holdProgress > 0 && companion.sessionState === 'idle' && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl pointer-events-none"
                        style={{
                          background: `conic-gradient(#22C55E ${Math.round(
                            holdProgress * 360
                          )}deg, rgba(34, 197, 94, 0.16) 0deg)`,
                        }}
                      />
                    )}

                    <div className="relative z-10 w-full h-full rounded-[9px] overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                      <EloraLivingAvatar
                        variant="card"
                        isSpeaking={companion.isSpeaking}
                        isListening={companion.sessionState === 'active' && !companion.isMicMuted}
                        isThinking={companion.sessionState === 'connecting'}
                        micLevel={companion.micLevel}
                        spokenText={companion.liveOutputTranscript}
                        voiceLevel={companion.voiceLevel}
                        voiceFrameRef={companion.voiceFrameRef}
                        alt="Ilustrasi animasi hidup Elora dengan headphone yang berkedip dan berbicara"
                      />

                      {holdProgress > 0 && companion.sessionState === 'idle' && (
                        <div className="absolute inset-0 bg-black/35 backdrop-blur-[1px] flex flex-col items-center justify-center text-white px-2 text-center">
                          <span className="font-title text-title-md tabular-nums">
                            {Math.max(1, Math.ceil((1 - holdProgress) * 3))} dtk
                          </span>
                          <span className="font-label text-[11px] leading-tight mt-0.5">
                            Tahan agar Elora aktif
                          </span>
                        </div>
                      )}

                      {companion.sessionState === 'connecting' && (
                        <div className="absolute inset-x-0 bottom-0 bg-black/55 backdrop-blur-xs py-1 px-2 text-center">
                          <span className="font-label text-[11px] text-[#86EFAC]">
                            Elora bersiap...
                          </span>
                        </div>
                      )}

                      {companion.sessionState === 'active' && companion.isSpeaking && (
                        <div className="absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-xs py-1 px-2 flex items-center justify-center gap-1.5">
                          <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                            <span
                              className="w-1 bg-[#4ADE80] rounded-full transition-all duration-75"
                              style={{ height: `${Math.round(5 + companion.voiceLevel * 7)}px` }}
                            />
                            <span
                              className="w-1 bg-[#00FF88] rounded-full transition-all duration-75"
                              style={{ height: `${Math.round(8 + companion.voiceLevel * 4)}px` }}
                            />
                            <span
                              className="w-1 bg-[#4ADE80] rounded-full transition-all duration-75"
                              style={{ height: `${Math.round(6 + companion.voiceLevel * 6)}px` }}
                            />
                          </span>
                          <span className="font-label text-[11px] text-[#86EFAC] whitespace-nowrap">
                            Elora Berbicara
                          </span>
                        </div>
                      )}

                      {companion.sessionState === 'active' && !companion.isSpeaking && (
                        <div className="absolute inset-x-0 bottom-0 bg-black/55 backdrop-blur-xs py-1 px-2 flex items-center justify-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              companion.isMicMuted
                                ? 'bg-amber-400'
                                : 'bg-[#22C55E] animate-pulse'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-label text-[11px] text-[#86EFAC] whitespace-nowrap">
                            {companion.isMicMuted ? 'Mic Dibisukan' : 'Standby · Mendengar'}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>

                  <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-center leading-tight">
                    {companion.sessionState !== 'idle'
                      ? 'Ketuk foto untuk matikan'
                      : 'Tahan foto 3 detik untuk ngobrol'}
                  </span>
                </div>
              </div>

              {(companion.sessionState !== 'idle' ||
                companion.turns.length > 0 ||
                companion.liveInputTranscript ||
                companion.liveOutputTranscript ||
                companion.voiceError ||
                companion.activeSoundscape) && (
                <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      {companion.sessionState === 'active' && (
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            companion.isSpeaking
                              ? 'bg-[#00FF88] shadow-[0_0_8px_#00FF88]'
                              : companion.isMicMuted
                              ? 'bg-amber-500'
                              : 'bg-[#22C55E] animate-pulse'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span className="font-label text-label-sm text-[#15803D] dark:text-[#4ADE80]">
                        {companion.sessionState === 'connecting'
                          ? 'Menghubungkan Elora di Beranda...'
                          : companion.isSpeaking
                          ? 'Elora aktif berbicara'
                          : companion.sessionState === 'active'
                          ? companion.isMicMuted
                            ? 'Elora standby (Mic dibisukan)'
                            : 'Elora aktif & standby — bisa pindah halaman, atur fitur & ngobrol'
                          : companion.activeSoundscape
                          ? 'Musik penenang Elora sedang diputar'
                          : 'Obrolan terakhir dengan Elora'}
                      </span>
                    </div>

                    {companion.sessionState === 'active' &&
                      companion.micReady &&
                      !companion.isMicMuted &&
                      !companion.isSpeaking && (
                        <div className="flex items-center gap-1.5" aria-label="Indikator suara mikrofon">
                          <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Suaramu
                          </span>
                          <div className="w-16 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                            <div
                              className="h-full bg-[#22C55E] transition-all duration-75"
                              style={{ width: `${Math.max(8, companion.micLevel)}%` }}
                            />
                          </div>
                        </div>
                      )}
                  </div>

                  {companion.lastActionNotice && (
                    <p className="font-label text-label-sm text-[#15803D] dark:text-[#4ADE80] bg-[#22C55E]/10 rounded-lg px-3 py-1.5">
                      {companion.lastActionNotice}
                    </p>
                  )}

                  {companion.voiceError && (
                    <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                      {companion.voiceError}
                    </p>
                  )}

                  {companion.micDeniedNotice && companion.sessionState === 'active' && (
                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {companion.micDeniedNotice}
                    </p>
                  )}

                  {(companion.turns.length > 0 ||
                    companion.liveInputTranscript ||
                    companion.liveOutputTranscript) && (
                    <div className="max-h-36 overflow-y-auto flex flex-col gap-1.5 rounded-lg bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/50 p-2.5">
                      {companion.turns.slice(-4).map((turn) => (
                        <p
                          key={turn.id}
                          className={`font-body text-body-sm text-pretty ${
                            turn.role === 'user'
                              ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          <strong className="font-label text-label-sm mr-1">
                            {turn.role === 'user' ? 'Kamu:' : 'Elora:'}
                          </strong>
                          {turn.text}
                        </p>
                      ))}
                      {companion.liveInputTranscript && (
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant italic">
                          <strong className="font-label text-label-sm not-italic mr-1">Kamu:</strong>
                          {companion.liveInputTranscript}
                        </p>
                      )}
                      {companion.liveOutputTranscript && (
                        <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          <strong className="font-label text-label-sm mr-1">Elora:</strong>
                          {companion.liveOutputTranscript}
                        </p>
                      )}
                    </div>
                  )}

                  {companion.sessionState === 'active' && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={homeChatInput}
                        onChange={(e) => setHomeChatInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSendHomeChatText();
                          }
                        }}
                        placeholder="Minta buka halaman, atur fitur, atau ngobrol..."
                        aria-label="Kirim pesan atau perintah ke Elora di beranda"
                        className="flex-1 min-h-[38px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-1.5 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-[#22C55E] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSendHomeChatText}
                        disabled={!homeChatInput.trim()}
                        aria-label="Kirim ke Elora"
                        className="min-h-[38px] px-3.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm disabled:opacity-45"
                      >
                        Kirim
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {companion.sessionState === 'active' && (
                        <button
                          type="button"
                          onClick={companion.toggleMicMute}
                          className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            {!companion.micReady || companion.isMicMuted ? 'mic_off' : 'mic'}
                          </span>
                          <span>
                            {!companion.micReady
                              ? 'Aktifkan Mic'
                              : companion.isMicMuted
                              ? 'Nyalakan Mic'
                              : 'Bisukan Mic'}
                          </span>
                        </button>
                      )}
                      {companion.activeSoundscape && (
                        <button
                          type="button"
                          onClick={companion.stopSoundscape}
                          className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container font-label text-label-sm text-light-on-secondary-container dark:text-dark-on-secondary-container"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            music_off
                          </span>
                          <span>Hentikan Musik</span>
                        </button>
                      )}
                      {companion.sessionState !== 'idle' && (
                        <button
                          type="button"
                          onClick={companion.stop}
                          className="min-h-[36px] px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm"
                        >
                          Matikan
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        primeWakeLockFromGesture();
                        onNavigate('elora');
                      }}
                      className="min-h-[36px] px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm"
                    >
                      Buka Ruang Elora
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* 9-Feature Icon Grid */}
            <section aria-label="Fitur Utama">
              <div className="grid grid-cols-3 gap-gutter-md">
                {FEATURE_TILES.map((tile) => (
                  <button
                    key={tile.label}
                    type="button"
                    onClick={() => {
                      if (tile.label === 'Komunitas') {
                        setShowNewPostModal(true);
                        return;
                      }
                      onNavigate(tile.screen, tile.tantanganTab ? { tantanganTab: tile.tantanganTab } : undefined);
                    }}
                    className="flex flex-col items-center gap-gutter-xs text-center group min-h-[44px]"
                  >
                    <div className="w-12 h-12 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex items-center justify-center group-hover:bg-light-secondary-container dark:group-hover:bg-dark-secondary-container transition-colors duration-state-change">
                      <span
                        className={`material-symbols-outlined text-headline-md ${
                          tile.accent ? 'text-accent' : 'text-light-primary dark:text-dark-primary'
                        }`}
                        aria-hidden="true"
                      >
                        {tile.icon}
                      </span>
                    </div>
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      {tile.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Guided Breathing & Meditation Calm Studio */}
            <GuidedCalmSessionCard />
          </div>

          {/* Right / Community Feed Column */}
          <section className="lg:col-span-5 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Postingan Terbaru
              </h2>
              <div className="flex items-center gap-gutter-xs">
                <div
                  role="tablist"
                  aria-label="Filter tampilan postingan"
                  className="inline-flex items-center rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high p-0.5 border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={feedFilter === 'semua'}
                    onClick={() => setFeedFilter('semua')}
                    className={`min-h-[36px] px-gutter-sm py-1 rounded-full font-label text-label-sm transition-colors ${
                      feedFilter === 'semua'
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={feedFilter === 'tersimpan'}
                    onClick={() => setFeedFilter('tersimpan')}
                    className={`min-h-[36px] inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label text-label-sm transition-colors ${
                      feedFilter === 'tersimpan'
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                      bookmark
                    </span>
                    <span>Tersimpan ({bookmarkedCount})</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('tantangan', { tantanganTab: 'tantangan' })}
                  className="inline-flex items-center gap-0.5 text-light-primary dark:text-dark-primary hover:underline min-h-[40px]"
                >
                  <span className="font-label text-label-md hidden sm:inline">Tantangan</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chevron_right
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <div className="relative">
                <span
                  className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari curhatan komunitas atau kata kunci..."
                  aria-label="Cari curhat komunitas"
                  className="w-full min-h-[44px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-10 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Hapus pencarian curhat"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      close
                    </span>
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Filter curhat berdasarkan emoji atau suasana hati"
                className="flex flex-wrap items-center gap-gutter-xs"
              >
                <button
                  type="button"
                  aria-pressed={selectedMood === 'all'}
                  onClick={() => setSelectedMood('all')}
                  className={`min-h-[40px] px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${
                    selectedMood === 'all'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  Semua
                </button>
                {MOOD_OPTIONS.map((mood) => {
                  const isActive = selectedMood === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedMood((prev) => (prev === mood.id ? 'all' : mood.id))}
                      className={`min-h-[40px] inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      <span aria-hidden="true">{mood.emoji}</span>
                      <span>{mood.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <RandomSpotlightBanner
              offer={spotlightOffer}
              lastFeedback={spotlightFeedback}
              onAccept={onAcceptSpotlight}
              onReject={onRejectSpotlight}
              onReroll={onRerollSpotlight}
              onNavigateToResult={(target) => onNavigate('tantangan', { tantanganTab: target })}
            />

            {filteredPosts.length === 0 ? (
              <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-headline-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                  {hasActiveFilter ? 'search_off' : 'forum'}
                </span>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {feedFilter === 'tersimpan'
                    ? 'Belum ada postingan tersimpan'
                    : hasActiveFilter
                    ? 'Tidak ada curhatan yang cocok'
                    : 'Belum ada curhatan di komunitas'}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {feedFilter === 'tersimpan'
                    ? 'Tekan ikon bookmark pada curhatan yang ingin kamu simpan untuk dibaca lagi nanti.'
                    : hasActiveFilter
                    ? 'Coba ganti kata kunci atau pilih kategori suasana hati yang lain.'
                    : 'Jadilah yang pertama membagikan ceritamu secara anonim hari ini.'}
                </p>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setFeedFilter('semua');
                      setSearchQuery('');
                      setSelectedMood('all');
                    }}
                    className="mt-1 min-h-[44px] px-gutter-lg py-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            ) : (
              filteredPosts.map((post) => {
                const showComments = activeCommentPostId === post.id;
                const postMood = getMoodOption(post.mood, post.content);
                const isOwnPost =
                  post.authorId === user.uid ||
                  post.authorId === 'me' ||
                  post.authorId === 'local-dreamer';
                const canDelete = isOwnPost || user.role === 'admin';
                const resolvedPostImage =
                  post.imageDataUrl ||
                  (post.imageKey === 'lake'
                    ? LUNEA_IMAGES.challengeLake
                    : post.imageKey === 'sunset'
                    ? LUNEA_IMAGES.diarySunset
                    : null);
                return (
                  <article
                    key={post.id}
                    className="w-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                  >
                    <header className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <div className="w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                            person
                          </span>
                        </div>
                        <div>
                          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {post.authorLabel}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {post.timeLabel} · {postMood.emoji} {postMood.label}
                            {post.isChallengeFeatured ? ' · Tantangan Harian' : ''}
                          </p>
                        </div>
                      </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Laporkan postingan"
                        onClick={() => {
                          setReportTargetId(post.id);
                          setReportReason('');
                          setReportSent(false);
                        }}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          flag
                        </span>
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          aria-label="Hapus postingan"
                          onClick={() =>
                            setConfirmDeletePostId((prev) => (prev === post.id ? null : post.id))
                          }
                          className="w-9 h-9 rounded-full flex items-center justify-center text-light-error dark:text-dark-error hover:bg-light-error-container/40"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      )}
                    </div>
                  </header>

                  {confirmDeletePostId === post.id && (
                    <div className="rounded-lg bg-light-error-container/50 text-light-on-error-container p-gutter-sm flex flex-wrap items-center justify-between gap-gutter-xs">
                      <span className="font-body text-body-sm">
                        Hapus postingan curhat ini secara permanen?
                      </span>
                      <div className="flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePostId(null)}
                          className="px-gutter-sm py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeletePost(post.id);
                            setConfirmDeletePostId(null);
                          }}
                          className="px-gutter-md py-1 rounded-full bg-light-error text-white font-label text-label-sm"
                        >
                          Ya, Hapus
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                    {post.content}
                  </p>

                  {resolvedPostImage && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImage({
                          src: resolvedPostImage,
                          alt: `Foto postingan curhat dari ${post.authorLabel}`,
                          subtitle: `${post.authorLabel} · ${postMood.emoji} ${postMood.label}`,
                        })
                      }
                      aria-label={`Lihat foto curhat dari ${post.authorLabel} ke layar penuh`}
                      className="relative w-full rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant cursor-zoom-in group block text-left"
                    >
                      <ResilientImage
                        src={resolvedPostImage}
                        alt={`Foto postingan curhat dari ${post.authorLabel}`}
                        fallbackIcon="image"
                        className="w-full max-h-72 object-cover group-hover:scale-[1.01] transition-transform duration-300"
                      />
                      <span className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-xs">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          fullscreen
                        </span>
                      </span>
                    </button>
                  )}

                  {isOwnPost && (
                    <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-sm py-gutter-xs flex flex-wrap items-center justify-between gap-gutter-xs">
                      <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {post.randomSpotlightStatus === 'accepted'
                          ? `Disetujui untuk ${post.spotlightTarget === 'polling' ? 'Jejak Pendapat' : 'Tantangan Harian'}`
                          : post.randomSpotlightStatus === 'rejected'
                          ? 'Ditolak untuk pemilihan acak sistem'
                          : 'Dapat dipilih acak sistem untuk Tantangan / Polling'}
                      </span>
                      <div className="flex items-center gap-1">
                        {post.randomSpotlightStatus !== 'accepted' && (
                          <button
                            type="button"
                            onClick={() =>
                              void onRespondEntrySpotlight('post', post.id, 'accept', 'tantangan')
                            }
                            className="px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm"
                          >
                            Terima Acak
                          </button>
                        )}
                        {post.randomSpotlightStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => void onRespondEntrySpotlight('post', post.id, 'reject')}
                            className="px-2.5 py-1 rounded-full border border-light-outline-variant text-light-error font-label text-label-sm"
                          >
                            Tolak
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <footer className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="flex items-center gap-gutter-lg">
                      <button
                        type="button"
                        onClick={() => onToggleLikePost(post.id)}
                        className={`inline-flex items-center gap-gutter-xs min-h-[40px] transition-colors ${
                          post.isLiked
                            ? 'text-accent'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-accent'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-title-md ${post.isLiked ? 'material-symbols-filled' : ''}`}
                          aria-hidden="true"
                        >
                          favorite
                        </span>
                        <span className="font-label text-label-md tabular-nums">{post.likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nextId = showComments ? null : post.id;
                          setActiveCommentPostId(nextId);
                          if (nextId) void onExpandComments(nextId);
                        }}
                        className="inline-flex items-center gap-gutter-xs min-h-[40px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          chat_bubble_outline
                        </span>
                        <span className="font-label text-label-md tabular-nums">
                          {post.comments.length || post.commentsCount}
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      aria-label="Simpan postingan"
                      onClick={() => onToggleBookmarkPost(post.id)}
                      className={`min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors ${
                        post.isBookmarked
                          ? 'text-light-primary dark:text-dark-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        {post.isBookmarked ? 'bookmark' : 'bookmark_border'}
                      </span>
                    </button>
                  </footer>

                  {showComments && (
                    <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                      {post.comments.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                              {c.authorLabel}
                            </span>
                            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {c.createdAtLabel}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface mt-0.5">
                            {c.content}
                          </p>
                        </div>
                      ))}
                      <div className="flex items-center gap-gutter-xs pt-1">
                        <input
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSendComment(post.id);
                          }}
                          placeholder="Tulis komentar hangat..."
                          className="flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendComment(post.id)}
                          aria-label="Kirim komentar"
                          className="w-9 h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            send
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            }))}
          </section>
        </div>
      </main>

      {/* Notifications Drawer */}
      {showNotifDrawer && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notif-title"
        >
          <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 id="notif-title" className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Notifikasi
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowNotifDrawer(false)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setShowNotifDrawer(false);
                    if (n.targetScreen) onNavigate(n.targetScreen);
                  }}
                  className="text-left rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md hover:bg-light-secondary-container/50 transition-colors flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {n.title}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {n.timeLabel}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {n.body}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* New Anonymous Post Modal */}
      {showNewPostModal && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-post-title"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 id="new-post-title" className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Bagikan Cerita Anonim
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => {
                  setShowNewPostModal(false);
                  setImageError(null);
                }}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Suasana Hati Saat Ini
              </span>
              <div className="flex flex-wrap gap-gutter-xs">
                {MOOD_OPTIONS.map((mood) => {
                  const isActive = newPostMood === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setNewPostMood(mood.id)}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      <span aria-hidden="true">{mood.emoji}</span>
                      <span>{mood.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={4}
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder="Ceritakan apa yang ada di hatimu secara anonim..."
              className="w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />

            {/* Upload Foto / Gambar Curhat */}
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  disabled={imageUploading}
                  onClick={() => postImageInputRef.current?.click()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    add_photo_alternate
                  </span>
                  {imageUploading ? 'Memproses Foto...' : newPostImageUrl ? 'Ganti Foto' : 'Upload Foto / Gambar'}
                </button>
                {newPostImageUrl && (
                  <button
                    type="button"
                    onClick={() => setNewPostImageUrl(undefined)}
                    className="min-h-[36px] px-gutter-sm py-1 rounded-full text-light-error font-label text-label-sm hover:bg-light-error-container/30"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
              <input
                ref={postImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handlePostPhotoSelect(file);
                }}
              />
              {imageError && (
                <p className="font-body text-body-sm text-light-error">{imageError}</p>
              )}
              {newPostImageUrl && (
                <div className="rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                  <img
                    src={newPostImageUrl}
                    alt="Pratinjau foto curhat"
                    className="w-full max-h-52 object-cover"
                  />
                </div>
              )}
            </div>

            <label className="flex items-start gap-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={newPostAllowSpotlight}
                onChange={(e) => setNewPostAllowSpotlight(e.target.checked)}
                className="mt-1 rounded-sm text-light-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Izinkan sistem mengusulkan postingan ini secara acak untuk Tantangan Harian atau Jejak Pendapat (tetap anonim &amp; menunggu persetujuanmu).
              </span>
            </label>

            <button
              type="button"
              disabled={!newPostText.trim() || imageUploading}
              onClick={() => void handlePublishPost()}
              className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50"
            >
              Bagikan ke Komunitas
            </button>
          </div>
        </div>
      )}

      {/* Report Post Modal */}
      {reportTargetId && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Laporkan Konten
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setReportTargetId(null)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            {reportSent ? (
              <div className="flex flex-col gap-gutter-md text-center">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Terima kasih sudah menjaga keamanan komunitas. Laporanmu telah dikirim ke moderator.
                </p>
                <button
                  type="button"
                  onClick={() => setReportTargetId(null)}
                  className="w-full min-h-[44px] py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-lg"
                >
                  Selesai
                </button>
              </div>
            ) : (
              <>
                <textarea
                  rows={3}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Jelaskan alasan pelaporan..."
                  className="w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await onReportPost(
                      reportTargetId,
                      reportReason.trim() || 'Konten memerlukan peninjauan moderator.'
                    );
                    setReportSent(true);
                  }}
                  className="w-full min-h-[44px] py-2 rounded-full bg-accent text-on-accent font-label text-label-lg"
                >
                  Kirim Laporan
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {/* Fullscreen Post Image Preview Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xs flex flex-col items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto curhat layar penuh"
          onClick={() => setPreviewImage(null)}
        >
          <div className="w-full max-w-4xl flex items-center justify-between gap-4 pb-3">
            <p className="font-title text-title-md text-white truncate">
              {previewImage.subtitle || 'Foto Komunitas Lunea'}
            </p>
            <button
              type="button"
              aria-label="Tutup pratinjau layar penuh"
              onClick={() => setPreviewImage(null)}
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                close
              </span>
            </button>
          </div>
          <div
            className="w-full max-w-4xl max-h-[82vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <ResilientImage
              src={previewImage.src}
              alt={previewImage.alt}
              fallbackIcon="image"
              className="max-w-full max-h-[80vh] w-auto h-auto rounded-lg object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
