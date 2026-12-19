import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getKaraokeImage, getPodcastImage } from '../data/luneaAssets';
import { AvatarBadge } from '../components/AvatarBadge';
import { AudioSoundSystemPanel } from '../components/AudioSoundSystemPanel';
import { DigitalSoundMixerPanel } from '../components/DigitalSoundMixerPanel';
import {
  PlaylistSearchFilterBar,
  filterPlaylists,
  getPlaylistCounts,
  type PlaylistVisibilityFilter,
} from '../components/PlaylistSearchFilterBar';
import { PreBroadcastSoundCheck } from '../components/PreBroadcastSoundCheck';
import { ResilientImage } from '../components/ResilientImage';
import { EloraLivingAvatar } from '../components/EloraLivingAvatar';
import { createAudioElementLipSync, IDLE_VOICE_FRAME, type EloraVoiceFrame } from '../lib/eloraLipSync';
import {
  ELORA_HOST_ID,
  formatCountdownMmSs,
  formatDurationLabel,
  isEloraOwnedPodcast,
} from '../lib/eloraPodcastHelper';
import { CalmingSoundscapeEngine, SOUNDSCAPE_PRESETS } from '../lib/soundscapeEngine';
import { useAudioSystem } from '../lib/useAudioSystem';
import { useWakeLock } from '../lib/useWakeLock';
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl, parseYouTubeLink } from '../lib/youtube';
import type {
  EloraPodcastSettings,
  KaraokePlaylist,
  PodcastBroadcast,
  PodcastJoinRequest,
  PodcastMessage,
  PodcastRoomConfig,
  RoomPresenceMember,
  RoomPresenceSnapshot,
  ScreenId,
  UserProfile,
} from '../types/lunea';

const PODCAST_THEME_PRESETS = [
  'Self-Care & Ketenangan',
  'Curhat & Cerita',
  'Refleksi Malam',
  'Musik & Puisi',
  'Teman Tidur',
] as const;

const MAX_PODCAST_GUESTS = 5;
const MAX_STAGE_SCREENS = 6;

interface PodcastScreenProps {
  user: UserProfile;
  podcasts: PodcastBroadcast[];
  playlists: KaraokePlaylist[];
  messages: PodcastMessage[];
  joinRequests: PodcastJoinRequest[];
  onNavigate: (screen: ScreenId) => void;
  onSelectPodcast: (podcastId: string) => void;
  onToggleRemind: (id: string) => void;
  onCreatePodcast: (config: PodcastRoomConfig) => Promise<string | void>;
  onAddPlaylist: (
    name: string,
    songsCountLabel: string,
    options?: { visibility?: 'saya' | 'publik'; youtubeUrl?: string; youtubeVideoId?: string }
  ) => Promise<void>;
  onUpdatePodcastSettings: (
    podcastId: string,
    updates: {
      title?: string;
      theme?: string;
      maxGuests?: number;
      allowGuestRequests?: boolean;
      invitedGuests?: string[];
      linkedPlaylistId?: string;
    }
  ) => Promise<void>;
  onTogglePodcastLive: (podcastId: string, nextLive: boolean) => Promise<void>;
  onDeletePodcast: (podcastId: string) => Promise<void>;
  onSendLiveMessage: (podcastId: string, text: string, isHeart: boolean) => Promise<void>;
  onRequestJoinPodcast: (podcast: PodcastBroadcast, note?: string) => Promise<void>;
  onRespondJoinRequest: (
    podcastId: string,
    requestId: string,
    status: 'Disetujui' | 'Ditolak' | 'Selesai'
  ) => Promise<void>;
  onCancelJoinRequest: (podcastId: string, requestId: string) => Promise<void>;
  eloraPodcastSettings?: EloraPodcastSettings;
  onReceiveLiveChatMessage?: (msg: PodcastMessage) => void;
  onSyncLiveChatMessages?: (podcastId: string, msgs: PodcastMessage[]) => void;
  onOpenAdminEloraSchedule?: () => void;
}

type PodcastTabId = 'siaran' | 'jadwal' | 'siaran-saya' | 'mixer' | 'pengaturan';

export function PodcastScreen({
  user,
  podcasts,
  playlists,
  messages,
  joinRequests,
  onNavigate,
  onSelectPodcast,
  onToggleRemind,
  onCreatePodcast,
  onAddPlaylist,
  onUpdatePodcastSettings,
  onTogglePodcastLive,
  onDeletePodcast,
  onSendLiveMessage,
  onRequestJoinPodcast,
  onRespondJoinRequest,
  onCancelJoinRequest,
  eloraPodcastSettings,
  onReceiveLiveChatMessage,
  onSyncLiveChatMessages,
  onOpenAdminEloraSchedule,
}: PodcastScreenProps) {
  useWakeLock(true);
  const [activeTab, setActiveTab] = useState<PodcastTabId | null>(null);
  const [closingTab, setClosingTab] = useState<PodcastTabId | null>(null);
  const [tabExpanded, setTabExpanded] = useState(false);
  const closeTabTimerRef = useRef<number | null>(null);
  const openTabRafRef = useRef<number | null>(null);
  const renderedTab = activeTab ?? closingTab;
  const [hasTriggeredCreateBroadcast, setHasTriggeredCreateBroadcast] = useState(false);
  const [nowPlayingId, setNowPlayingId] = useState<string>(podcasts[0]?.id || '');
  const nowPlaying = podcasts.find((p) => p.id === nowPlayingId) || podcasts[0];
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(495);
  const [chatInput, setChatInput] = useState('');
  const [joinSubmitting, setJoinSubmitting] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTheme, setNewTheme] = useState<string>(PODCAST_THEME_PRESETS[0]);
  const [newImageKey, setNewImageKey] = useState<'studio' | 'elora' | 'sunset'>('studio');
  const [newSchedule, setNewSchedule] = useState('');
  const [startLiveNow, setStartLiveNow] = useState(true);
  const [newMaxGuests, setNewMaxGuests] = useState<number>(2);
  const [newAllowGuestRequests, setNewAllowGuestRequests] = useState<boolean>(true);
  const [newInvitedGuests, setNewInvitedGuests] = useState<string[]>([]);
  const [inviteDraft, setInviteDraft] = useState('');
  const [liveInviteDraft, setLiveInviteDraft] = useState('');
  const [managedRoomId, setManagedRoomId] = useState<string>('');
  const [editRoomTitle, setEditRoomTitle] = useState('');
  const [editRoomTheme, setEditRoomTheme] = useState('');
  const [roomSettingsFeedback, setRoomSettingsFeedback] = useState('');

  // Personal & public playlist search/filter state for live broadcast music player
  const personalPlaylists = playlists.filter(
    (p) => p.ownerId === user.uid || p.visibility === 'saya'
  );
  const availableMusicPlaylists =
    personalPlaylists.length > 0 ? personalPlaylists : playlists;
  const playlistCounts = useMemo(() => getPlaylistCounts(playlists), [playlists]);
  const [musicSearchQuery, setMusicSearchQuery] = useState('');
  const [musicVisibilityFilter, setMusicVisibilityFilter] =
    useState<PlaylistVisibilityFilter>('all');
  const filteredPodcastPlaylists = useMemo(
    () => filterPlaylists(playlists, musicSearchQuery, musicVisibilityFilter),
    [playlists, musicSearchQuery, musicVisibilityFilter]
  );

  const [createPlaylistSearch, setCreatePlaylistSearch] = useState('');
  const [createPlaylistFilter, setCreatePlaylistFilter] =
    useState<PlaylistVisibilityFilter>('all');
  const filteredCreatePlaylists = useMemo(
    () => filterPlaylists(playlists, createPlaylistSearch, createPlaylistFilter),
    [playlists, createPlaylistSearch, createPlaylistFilter]
  );

  const [newLinkedPlaylistId, setNewLinkedPlaylistId] = useState<string>(
    () => availableMusicPlaylists[0]?.id || ''
  );
  const [selectedMusicId, setSelectedMusicId] = useState<string>(
    () => nowPlaying?.linkedPlaylistId || availableMusicPlaylists[0]?.id || ''
  );
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolume] = useState(45);
  const [musicMuted, setMusicMuted] = useState(false);
  const [duckMusicOnMic, setDuckMusicOnMic] = useState(true);
  const [showQuickAddMusic, setShowQuickAddMusic] = useState(false);
  const [quickMusicTitle, setQuickMusicTitle] = useState('');
  const [quickMusicYtUrl, setQuickMusicYtUrl] = useState('');

  const musicEngineRef = useRef<CalmingSoundscapeEngine | null>(null);
  const musicYtIframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const rightPanelRef = useRef<HTMLDivElement | null>(null);
  const roomWsRef = useRef<WebSocket | null>(null);

  const audio = useAudioSystem({ mode: 'podcast' });
  const rawLocalSpeaking = audio.micStatus === 'active' && audio.micLevel > 5;
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const localSpeakingHoldRef = useRef<number | null>(null);
  const [remoteSpeakingMap, setRemoteSpeakingMap] = useState<Record<string, boolean>>({});
  const [roomPresence, setRoomPresence] = useState<RoomPresenceSnapshot>({
    totalActive: 0,
    members: [],
  });
  const [showPresenceMonitor, setShowPresenceMonitor] = useState(true);
  const [flyingHearts, setFlyingHearts] = useState<
    Array<{ id: string; variant: 0 | 1 | 2; offsetPx: number }>
  >([]);
  const [loveReactionCount, setLoveReactionCount] = useState(0);
  const seenLoveIdsRef = useRef<Set<string>>(new Set());
  const lastLoveChatSentAtRef = useRef<number>(0);
  const [simulatedSpeakerIdx, setSimulatedSpeakerIdx] = useState(0);

  // Elora live AI podcast host voice, word-by-word lip-sync & countdown state
  const eloraVoiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const eloraStopLipSyncRef = useRef<(() => void) | null>(null);
  const eloraVoiceFrameRef = useRef<EloraVoiceFrame>(IDLE_VOICE_FRAME);
  const eloraSpeakFallbackTimerRef = useRef<number | null>(null);
  const lastSpokenEloraMsgIdsRef = useRef<Set<string>>(new Set());
  const lastEloraLoveReplyAtRef = useRef<number>(0);
  const [eloraSpokenText, setEloraSpokenText] = useState('');
  const [eloraIsSpeaking, setEloraIsSpeaking] = useState(false);
  const [eloraIsLaughing, setEloraIsLaughing] = useState(false);
  const [eloraReplyPending, setEloraReplyPending] = useState(false);
  const [eloraVoiceEnabled, setEloraVoiceEnabled] = useState<boolean>(
    eloraPodcastSettings?.autoSpeakVoice !== false
  );
  const [nowClockMs, setNowClockMs] = useState<number>(() => Date.now());
  const onReceiveLiveChatMessageRef = useRef(onReceiveLiveChatMessage);
  const onSyncLiveChatMessagesRef = useRef(onSyncLiveChatMessages);
  useEffect(() => {
    onReceiveLiveChatMessageRef.current = onReceiveLiveChatMessage;
  }, [onReceiveLiveChatMessage]);
  useEffect(() => {
    onSyncLiveChatMessagesRef.current = onSyncLiveChatMessages;
  }, [onSyncLiveChatMessages]);

  useEffect(() => {
    if (rawLocalSpeaking) {
      if (localSpeakingHoldRef.current !== null) {
        window.clearTimeout(localSpeakingHoldRef.current);
        localSpeakingHoldRef.current = null;
      }
      setLocalSpeaking((prev) => (prev ? prev : true));
    } else if (localSpeaking) {
      localSpeakingHoldRef.current = window.setTimeout(() => {
        setLocalSpeaking(false);
        localSpeakingHoldRef.current = null;
      }, 420);
    }
    return () => {
      if (localSpeakingHoldRef.current !== null) {
        window.clearTimeout(localSpeakingHoldRef.current);
        localSpeakingHoldRef.current = null;
      }
    };
  }, [rawLocalSpeaking, localSpeaking]);

  const activeMusicTrack =
    playlists.find((p) => p.id === selectedMusicId) ||
    filteredPodcastPlaylists[0] ||
    availableMusicPlaylists[0];
  const musicYtEmbedUrl = activeMusicTrack
    ? getYouTubeEmbedUrl(
        activeMusicTrack.youtubeVideoId,
        activeMusicTrack.youtubeUrl,
        typeof window !== 'undefined' ? window.location.origin : undefined
      )
    : null;

  const sendMusicYouTubeCommand = useCallback((func: string, args: unknown[] = []) => {
    const win = musicYtIframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube.com');
  }, []);

  const musicFaderScale = Math.max(0, Math.min(1, audio.dsp.musicLevel / 100));
  const scaledMusicVolume = Math.round(musicVolume * musicFaderScale);

  const effectiveMusicVolume =
    !audio.speakerEnabled || musicMuted
      ? 0
      : duckMusicOnMic && audio.micStatus === 'active' && audio.micLevel > 15
      ? Math.max(8, Math.round(scaledMusicVolume * 0.4))
      : scaledMusicVolume;

  // Keep selectedMusicId synced with room's linkedPlaylistId when room switches
  useEffect(() => {
    if (nowPlaying?.linkedPlaylistId) {
      setSelectedMusicId(nowPlaying.linkedPlaylistId);
    } else if (availableMusicPlaylists[0]?.id && !selectedMusicId) {
      setSelectedMusicId(availableMusicPlaylists[0].id);
    }
  }, [nowPlaying?.id, nowPlaying?.linkedPlaylistId]);

  // Real-time music engine playback & volume control
  useEffect(() => {
    if (!isMusicPlaying || !activeMusicTrack || musicYtEmbedUrl) {
      musicEngineRef.current?.stop();
      return;
    }
    if (!musicEngineRef.current) {
      musicEngineRef.current = new CalmingSoundscapeEngine();
    }
    const trackIdx = Math.max(
      0,
      availableMusicPlaylists.findIndex((p) => p.id === activeMusicTrack.id)
    );
    const preset = SOUNDSCAPE_PRESETS[trackIdx % SOUNDSCAPE_PRESETS.length];
    musicEngineRef.current.setVolume(effectiveMusicVolume);
    musicEngineRef.current.start(preset.id);
    return () => {
      musicEngineRef.current?.stop();
    };
  }, [isMusicPlaying, activeMusicTrack?.id, Boolean(musicYtEmbedUrl)]);

  // Update music volume in real time for both Web Audio and YouTube iframe
  useEffect(() => {
    musicEngineRef.current?.setVolume(effectiveMusicVolume);
    if (musicYtEmbedUrl) {
      sendMusicYouTubeCommand(effectiveMusicVolume === 0 ? 'mute' : 'unMute');
      sendMusicYouTubeCommand('setVolume', [effectiveMusicVolume]);
    }
  }, [effectiveMusicVolume, musicYtEmbedUrl, sendMusicYouTubeCommand]);

  // Sync YouTube play/pause button state
  useEffect(() => {
    if (!musicYtEmbedUrl) return;
    sendMusicYouTubeCommand(isMusicPlaying ? 'playVideo' : 'pauseVideo');
  }, [isMusicPlaying, musicYtEmbedUrl, sendMusicYouTubeCommand]);

  useEffect(() => {
    return () => {
      musicEngineRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    void audio.setPlaybackActive(isPlaying);
  }, [isPlaying, audio.setPlaybackActive]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => (prev >= 1440 ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const isOwnedRoom = (p: PodcastBroadcast) => p.isMine || p.hostId === user.uid;
  const siaranList = podcasts.filter((p) => !isOwnedRoom(p) && p.isLive);
  const jadwalList = podcasts.filter((p) => p.category === 'Jadwal' || isOwnedRoom(p));
  const myList = podcasts.filter((p) => isOwnedRoom(p));
  const managedOwnedRoom =
    (nowPlaying && isOwnedRoom(nowPlaying)
      ? nowPlaying
      : myList.find((m) => m.id === managedRoomId) || myList[0]) || null;

  useEffect(() => {
    if (!managedOwnedRoom) {
      setEditRoomTitle('');
      setEditRoomTheme('');
      return;
    }
    setManagedRoomId(managedOwnedRoom.id);
    setEditRoomTitle(managedOwnedRoom.title);
    setEditRoomTheme(managedOwnedRoom.theme || managedOwnedRoom.category || '');
  }, [managedOwnedRoom?.id, managedOwnedRoom?.title, managedOwnedRoom?.theme]);

  const totalMyPendingCount = joinRequests.filter(
    (r) => r.status === 'Menunggu' && myList.some((m) => m.id === r.podcastId)
  ).length;
  const roomMessages = nowPlaying ? messages.filter((m) => m.podcastId === nowPlaying.id) : [];

  const isEloraHostRoom = isEloraOwnedPodcast(nowPlaying);
  const isRoomOwner = Boolean(
    nowPlaying && (nowPlaying.hostId === user.uid || nowPlaying.isMine)
  );
  const canManageRoom = Boolean(
    isRoomOwner || (isEloraHostRoom && user.role === 'admin')
  );
  const canAccessCreatorMenus = isRoomOwner || hasTriggeredCreateBroadcast;

  const stopEloraVoicePlayback = useCallback(() => {
    if (eloraSpeakFallbackTimerRef.current !== null) {
      window.clearTimeout(eloraSpeakFallbackTimerRef.current);
      eloraSpeakFallbackTimerRef.current = null;
    }
    eloraStopLipSyncRef.current?.();
    eloraStopLipSyncRef.current = null;
    if (eloraVoiceAudioRef.current) {
      eloraVoiceAudioRef.current.onended = null;
      eloraVoiceAudioRef.current.onerror = null;
      eloraVoiceAudioRef.current.pause();
      eloraVoiceAudioRef.current = null;
    }
    eloraVoiceFrameRef.current = IDLE_VOICE_FRAME;
    setEloraIsSpeaking(false);
    setEloraIsLaughing(false);
    setEloraSpokenText('');
  }, []);

  const speakAsElora = useCallback(
    async (text: string, isLaughingHint = false) => {
      const clean = text.trim();
      if (!clean) return;
      stopEloraVoicePlayback();
      const laughing =
        isLaughingHint || /(haha|hehe|hihi|wkwk|tertawa|ketawa|lucu|😄|😂|🤣)/i.test(clean);
      setEloraSpokenText(clean);
      setEloraIsLaughing(laughing);
      setEloraIsSpeaking(true);

      const startSilentFallback = () => {
        const estimatedMs = Math.max(2200, Math.min(9000, clean.length * 68));
        eloraSpeakFallbackTimerRef.current = window.setTimeout(() => {
          eloraSpeakFallbackTimerRef.current = null;
          eloraVoiceFrameRef.current = IDLE_VOICE_FRAME;
          setEloraIsSpeaking(false);
          setEloraIsLaughing(false);
          setEloraSpokenText('');
        }, estimatedMs);
      };

      const canSpeakAudio =
        eloraVoiceEnabled && eloraPodcastSettings?.autoSpeakVoice !== false;
      if (!canSpeakAudio) {
        startSilentFallback();
        return;
      }

      try {
        const res = await fetch('/api/elora/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: clean,
            voiceName: eloraPodcastSettings?.voiceName || 'Zephyr',
            mood: 'Tenang',
          }),
        });
        const payload = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
        };
        if (!res.ok || !payload.audioBase64) {
          startSilentFallback();
          return;
        }
        const audioEl = new Audio(
          `data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`
        );
        eloraVoiceAudioRef.current = audioEl;
        const stopLipSync = createAudioElementLipSync(
          audioEl,
          (frame) => {
            eloraVoiceFrameRef.current = frame;
          },
          clean
        );
        eloraStopLipSyncRef.current = stopLipSync;
        const finish = () => {
          if (eloraStopLipSyncRef.current === stopLipSync) {
            stopLipSync();
            eloraStopLipSyncRef.current = null;
          }
          if (eloraVoiceAudioRef.current === audioEl) {
            eloraVoiceAudioRef.current = null;
          }
          eloraVoiceFrameRef.current = IDLE_VOICE_FRAME;
          setEloraIsSpeaking(false);
          setEloraIsLaughing(false);
          setEloraSpokenText('');
        };
        audioEl.onended = finish;
        audioEl.onerror = finish;
        await audioEl.play();
      } catch {
        startSilentFallback();
      }
    },
    [eloraVoiceEnabled, eloraPodcastSettings?.autoSpeakVoice, eloraPodcastSettings?.voiceName, stopEloraVoicePlayback]
  );

  const speakAsEloraRef = useRef(speakAsElora);
  useEffect(() => {
    speakAsEloraRef.current = speakAsElora;
  }, [speakAsElora]);

  // Cleanup Elora voice on room switch or unmount
  useEffect(() => {
    stopEloraVoicePlayback();
    return () => {
      stopEloraVoicePlayback();
    };
  }, [nowPlaying?.id, stopEloraVoicePlayback]);

  // Sync voice toggle when admin changes autoSpeakVoice
  useEffect(() => {
    if (typeof eloraPodcastSettings?.autoSpeakVoice === 'boolean') {
      setEloraVoiceEnabled(eloraPodcastSettings.autoSpeakVoice);
    }
  }, [eloraPodcastSettings?.autoSpeakVoice]);

  // Live countdown timer for Elora's scheduled/manual broadcast room
  useEffect(() => {
    if (!isEloraHostRoom || !nowPlaying?.isLive || !nowPlaying?.endsAtMs) return;
    setNowClockMs(Date.now());
    const id = window.setInterval(() => {
      setNowClockMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [isEloraHostRoom, nowPlaying?.isLive, nowPlaying?.endsAtMs]);

  useEffect(() => {
    if (canAccessCreatorMenus) return;
    if (activeTab === 'siaran-saya' || activeTab === 'pengaturan') {
      setActiveTab(null);
      setTabExpanded(false);
    }
    if (closingTab === 'siaran-saya' || closingTab === 'pengaturan') {
      setClosingTab(null);
    }
  }, [canAccessCreatorMenus, activeTab, closingTab]);
  const roomJoinRequests = nowPlaying
    ? joinRequests.filter((r) => r.podcastId === nowPlaying.id)
    : [];
  const maxGuestsAllowed = Math.max(
    0,
    Math.min(MAX_PODCAST_GUESTS, nowPlaying?.maxGuests ?? 3)
  );
  const approvedGuests = roomJoinRequests.filter((r) => r.status === 'Disetujui');
  const visibleStageGuests = approvedGuests.slice(0, maxGuestsAllowed);
  const pendingJoinRequests = roomJoinRequests.filter((r) => r.status === 'Menunggu');
  const myJoinRequest = roomJoinRequests.find((r) => r.requesterId === user.uid);
  const allowJoinRequests = nowPlaying?.allowGuestRequests !== false;
  const isGuestSlotsFull =
    maxGuestsAllowed <= 0 || approvedGuests.length >= maxGuestsAllowed;
  const totalActiveScreens = Math.min(MAX_STAGE_SCREENS, 1 + visibleStageGuests.length);
  const splitGridClass =
    totalActiveScreens <= 1
      ? 'grid-cols-1'
      : totalActiveScreens === 2 || totalActiveScreens === 4
      ? 'grid-cols-2'
      : totalActiveScreens === 5
      ? 'grid-cols-2 sm:grid-cols-6'
      : 'grid-cols-2 sm:grid-cols-3';

  const getTileSpanClass = (screenIndex: number) => {
    if (totalActiveScreens === 3 && screenIndex === 0) {
      return 'col-span-2 sm:col-span-1';
    }
    if (totalActiveScreens === 5) {
      if (screenIndex === 0) return 'col-span-2 sm:col-span-3';
      if (screenIndex === 1) return 'col-span-1 sm:col-span-3';
      return 'col-span-1 sm:col-span-2';
    }
    return '';
  };

  const myPresenceName = user.podcastAlias?.trim() || user.displayName;
  const myPresenceRole: 'host' | 'guest' | 'viewer' = isRoomOwner
    ? 'host'
    : myJoinRequest?.status === 'Disetujui'
    ? 'guest'
    : 'viewer';

  const spawnFlyingHearts = useCallback((burstCount = 2) => {
    const batch: Array<{ id: string; variant: 0 | 1 | 2; offsetPx: number }> = [];
    for (let i = 0; i < burstCount; i += 1) {
      batch.push({
        id: `fh-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${i}`,
        variant: ((Math.floor(Math.random() * 3) + i) % 3) as 0 | 1 | 2,
        offsetPx: Math.round((Math.random() - 0.5) * 26),
      });
    }
    setFlyingHearts((prev) => [...prev.slice(-24), ...batch]);
    const batchIds = new Set(batch.map((item) => item.id));
    window.setTimeout(() => {
      setFlyingHearts((prev) => prev.filter((item) => !batchIds.has(item.id)));
    }, 1800);
  }, []);

  // Real-time multi-user speaking status, viewer/listener presence & love reactions WebSocket
  useEffect(() => {
    const roomId = nowPlaying?.id;
    if (!roomId || typeof window === 'undefined') return;

    setRemoteSpeakingMap({});
    setRoomPresence({ totalActive: 0, members: [] });
    setLoveReactionCount(0);
    seenLoveIdsRef.current.clear();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/podcast-room?podcastId=${encodeURIComponent(
      roomId
    )}&userId=${encodeURIComponent(user.uid)}&displayName=${encodeURIComponent(
      myPresenceName
    )}&avatarId=${encodeURIComponent(user.avatarId)}&role=${encodeURIComponent(myPresenceRole)}`;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(wsUrl);
      roomWsRef.current = ws;
      ws.onopen = () => {
        ws?.send(
          JSON.stringify({
            type: 'speaking:update',
            userId: user.uid,
            speaking: localSpeaking,
            level: audio.micLevel,
          })
        );
        ws?.send(
          JSON.stringify({
            type: 'presence:identify',
            userId: user.uid,
            displayName: myPresenceName,
            avatarId: user.avatarId,
            role: myPresenceRole,
          })
        );
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data || '{}')) as {
            type?: string;
            podcastId?: string;
            speakers?: Record<string, boolean>;
            totalActive?: number;
            members?: RoomPresenceMember[];
            reactionId?: string;
            userId?: string;
            items?: PodcastMessage[];
            item?: PodcastMessage;
          };
          if (msg.type === 'speaking:sync' && msg.podcastId === roomId && msg.speakers) {
            const incoming = msg.speakers;
            setRemoteSpeakingMap((prev) => {
              const prevKeys = Object.keys(prev);
              const nextKeys = Object.keys(incoming);
              if (
                prevKeys.length === nextKeys.length &&
                nextKeys.every((k) => Boolean(prev[k]) === Boolean(incoming[k]))
              ) {
                return prev;
              }
              return incoming;
            });
          } else if (
            msg.type === 'presence:sync' &&
            msg.podcastId === roomId &&
            Array.isArray(msg.members)
          ) {
            setRoomPresence({
              totalActive:
                typeof msg.totalActive === 'number' ? msg.totalActive : msg.members.length,
              members: msg.members,
            });
          } else if (msg.type === 'reaction:love' && msg.podcastId === roomId) {
            const rId = msg.reactionId || `ws-love-${Date.now()}`;
            if (!seenLoveIdsRef.current.has(rId)) {
              seenLoveIdsRef.current.add(rId);
              if (seenLoveIdsRef.current.size > 120) {
                seenLoveIdsRef.current.clear();
              }
              setLoveReactionCount((prev) => prev + 1);
              spawnFlyingHearts(2);
            }
          } else if (
            msg.type === 'chat:sync' &&
            msg.podcastId === roomId &&
            Array.isArray(msg.items)
          ) {
            // Seed already-seen Elora message IDs so historical messages don't auto-speak on enter
            for (const existing of msg.items) {
              if (existing.authorId === ELORA_HOST_ID && existing.id) {
                lastSpokenEloraMsgIdsRef.current.add(existing.id);
              }
            }
            onSyncLiveChatMessagesRef.current?.(roomId, msg.items);
          } else if (msg.type === 'chat:message' && msg.podcastId === roomId && msg.item) {
            const incomingMsg = msg.item;
            onReceiveLiveChatMessageRef.current?.(incomingMsg);
            if (
              incomingMsg.authorId === ELORA_HOST_ID &&
              incomingMsg.id &&
              !lastSpokenEloraMsgIdsRef.current.has(incomingMsg.id)
            ) {
              lastSpokenEloraMsgIdsRef.current.add(incomingMsg.id);
              void speakAsEloraRef.current(incomingMsg.text);
            }
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };
    } catch {
      // Ignore WS connection failures on static environments
    }

    return () => {
      if (roomWsRef.current === ws) {
        roomWsRef.current = null;
      }
      try {
        ws?.close();
      } catch {
        // Ignore close errors
      }
    };
  }, [nowPlaying?.id, user.uid]);

  useEffect(() => {
    const ws = roomWsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || !nowPlaying?.id) return;
    ws.send(
      JSON.stringify({
        type: 'presence:identify',
        userId: user.uid,
        displayName: myPresenceName,
        avatarId: user.avatarId,
        role: myPresenceRole,
      })
    );
  }, [nowPlaying?.id, user.uid, myPresenceName, user.avatarId, myPresenceRole]);

  const lastWsSpeakingSentRef = useRef<{ speaking: boolean; time: number }>({
    speaking: false,
    time: 0,
  });

  useEffect(() => {
    const ws = roomWsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const now = Date.now();
    const stateChanged = lastWsSpeakingSentRef.current.speaking !== localSpeaking;
    if (!stateChanged && (!localSpeaking || now - lastWsSpeakingSentRef.current.time < 250)) {
      return;
    }
    lastWsSpeakingSentRef.current = { speaking: localSpeaking, time: now };
    ws.send(
      JSON.stringify({
        type: 'speaking:update',
        userId: user.uid,
        speaking: localSpeaking,
        level: audio.micLevel,
      })
    );
  }, [localSpeaking, audio.micLevel, user.uid]);

  const remoteStageParticipantIds = useMemo(() => {
    if (!nowPlaying) return [] as string[];
    const ids: string[] = [];
    if (!isRoomOwner) {
      ids.push(nowPlaying.hostId);
    }
    for (const guest of visibleStageGuests) {
      if (guest.requesterId !== user.uid) {
        ids.push(guest.requesterId);
      }
    }
    return ids;
  }, [nowPlaying, isRoomOwner, visibleStageGuests, user.uid]);

  const hasActiveRemoteWsSpeaker = useMemo(
    () =>
      remoteStageParticipantIds.some((pid) => Boolean(remoteSpeakingMap[pid])),
    [remoteStageParticipantIds, remoteSpeakingMap]
  );

  useEffect(() => {
    if (
      !nowPlaying?.isLive ||
      !isPlaying ||
      hasActiveRemoteWsSpeaker ||
      localSpeaking ||
      remoteStageParticipantIds.length === 0
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setSimulatedSpeakerIdx((prev) => (prev + 1) % remoteStageParticipantIds.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [nowPlaying?.isLive, isPlaying, hasActiveRemoteWsSpeaker, localSpeaking, remoteStageParticipantIds.length]);

  const simulatedActiveSpeakerId =
    nowPlaying?.isLive &&
    isPlaying &&
    !hasActiveRemoteWsSpeaker &&
    !localSpeaking &&
    remoteStageParticipantIds.length > 0
      ? remoteStageParticipantIds[simulatedSpeakerIdx % remoteStageParticipantIds.length]
      : null;

  const isHostSpeaking = isEloraHostRoom
    ? eloraIsSpeaking
    : isRoomOwner
    ? localSpeaking
    : Boolean(nowPlaying && (remoteSpeakingMap[nowPlaying.hostId] || simulatedActiveSpeakerId === nowPlaying.hostId));

  const isGuestSpeaking = (guestRequesterId: string) =>
    guestRequesterId === user.uid
      ? localSpeaking
      : Boolean(remoteSpeakingMap[guestRequesterId] || simulatedActiveSpeakerId === guestRequesterId);

  const normalizedUserNames = [
    user.displayName,
    user.username,
    user.podcastAlias || '',
  ]
    .map((v) => v.trim().toLowerCase().replace(/^@/, ''))
    .filter(Boolean);
  const isCurrentUserInvited = Boolean(
    nowPlaying?.invitedGuests?.some((inv) =>
      normalizedUserNames.includes(inv.trim().toLowerCase().replace(/^@/, ''))
    )
  );

  useEffect(() => {
    return () => {
      if (closeTabTimerRef.current !== null) {
        window.clearTimeout(closeTabTimerRef.current);
      }
      if (openTabRafRef.current !== null) {
        window.cancelAnimationFrame(openTabRafRef.current);
      }
    };
  }, []);

  const selectPodcastTab = (nextTab: PodcastTabId | null) => {
    if (closeTabTimerRef.current !== null) {
      window.clearTimeout(closeTabTimerRef.current);
      closeTabTimerRef.current = null;
    }
    if (openTabRafRef.current !== null) {
      window.cancelAnimationFrame(openTabRafRef.current);
      openTabRafRef.current = null;
    }
    if (nextTab === null) {
      if (activeTab !== null) {
        setClosingTab(activeTab);
        setTabExpanded(false);
        closeTabTimerRef.current = window.setTimeout(() => {
          setClosingTab(null);
          closeTabTimerRef.current = null;
        }, 340);
      } else {
        setTabExpanded(false);
      }
      setActiveTab(null);
      return;
    }
    const wasClosed = activeTab === null && closingTab === null;
    setClosingTab(null);
    setActiveTab(nextTab);
    if (wasClosed) {
      setTabExpanded(false);
      openTabRafRef.current = window.requestAnimationFrame(() => {
        openTabRafRef.current = window.requestAnimationFrame(() => {
          setTabExpanded(true);
          openTabRafRef.current = null;
        });
      });
    } else {
      setTabExpanded(true);
    }
  };

  const handleOpenSettingsMenu = () => {
    selectPodcastTab('pengaturan');
    rightPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSaveOwnedRoomMeta = async () => {
    if (!managedOwnedRoom) return;
    const cleanTitle = editRoomTitle.trim();
    if (!cleanTitle) return;
    const cleanTheme = editRoomTheme.trim() || PODCAST_THEME_PRESETS[0];
    await onUpdatePodcastSettings(managedOwnedRoom.id, {
      title: cleanTitle,
      theme: cleanTheme,
    });
    setRoomSettingsFeedback('Pengaturan room tersimpan.');
    window.setTimeout(() => setRoomSettingsFeedback(''), 2500);
  };

  const handleAddInviteChip = () => {
    const clean = inviteDraft.trim().slice(0, 40);
    if (!clean) return;
    if (!newInvitedGuests.some((g) => g.toLowerCase() === clean.toLowerCase())) {
      setNewInvitedGuests((prev) => [...prev, clean].slice(0, 8));
    }
    setInviteDraft('');
  };

  const handleAddLiveInvite = async (targetRoom: PodcastBroadcast | null = managedOwnedRoom) => {
    if (!targetRoom) return;
    const clean = liveInviteDraft.trim().slice(0, 40);
    if (!clean) return;
    const current = targetRoom.invitedGuests || [];
    if (!current.some((g) => g.toLowerCase() === clean.toLowerCase())) {
      await onUpdatePodcastSettings(targetRoom.id, {
        invitedGuests: [...current, clean].slice(0, 8),
      });
    }
    setLiveInviteDraft('');
  };

  const handleRemoveInvitedGuest = async (targetRoom: PodcastBroadcast, guestName: string) => {
    const current = targetRoom.invitedGuests || [];
    await onUpdatePodcastSettings(targetRoom.id, {
      invitedGuests: current.filter((g) => g !== guestName),
    });
  };

  const handleSelectMusicTrack = (playlistId: string, autoPlay = true) => {
    setSelectedMusicId(playlistId);
    if (autoPlay) setIsMusicPlaying(true);
    if (nowPlaying && isRoomOwner) {
      void onUpdatePodcastSettings(nowPlaying.id, { linkedPlaylistId: playlistId });
    }
  };

  const handleStepMusicTrack = (delta: number) => {
    const pool = filteredPodcastPlaylists.length > 0 ? filteredPodcastPlaylists : playlists;
    if (pool.length === 0) return;
    const idx = pool.findIndex((p) => p.id === activeMusicTrack?.id);
    const nextIdx = (idx === -1 ? 0 : idx + delta + pool.length) % pool.length;
    handleSelectMusicTrack(pool[nextIdx].id, isMusicPlaying);
  };

  const handleQuickAddMusic = async () => {
    const parsedYt = quickMusicYtUrl.trim() ? parseYouTubeLink(quickMusicYtUrl) : null;
    const name = quickMusicTitle.trim() || (parsedYt ? 'Lagu Podcast Pilihan' : '');
    if (!name) return;
    await onAddPlaylist(
      name,
      parsedYt ? '1 lagu · YouTube' : 'Playlist Pribadi',
      parsedYt
        ? {
            visibility: 'saya',
            youtubeUrl: parsedYt.canonicalUrl,
            youtubeVideoId: parsedYt.id,
          }
        : { visibility: 'saya' }
    );
    setQuickMusicTitle('');
    setQuickMusicYtUrl('');
    setShowQuickAddMusic(false);
  };

  const handleAcceptGuestWithCapacity = async (podcast: PodcastBroadcast, requestId: string) => {
    const cap = Math.min(MAX_PODCAST_GUESTS, podcast.maxGuests ?? 3);
    const currentApproved = joinRequests.filter(
      (r) => r.podcastId === podcast.id && r.status === 'Disetujui'
    ).length;
    if (currentApproved >= MAX_PODCAST_GUESTS) {
      return;
    }
    if (currentApproved >= cap) {
      await onUpdatePodcastSettings(podcast.id, {
        maxGuests: Math.min(MAX_PODCAST_GUESTS, currentApproved + 1),
      });
    }
    await onRespondJoinRequest(podcast.id, requestId, 'Disetujui');
  };

  const handleRequestJoin = async () => {
    if (!nowPlaying || !nowPlaying.isLive || joinSubmitting) return;
    setJoinSubmitting(true);
    try {
      await onRequestJoinPodcast(nowPlaying);
    } finally {
      setJoinSubmitting(false);
    }
  };

  const handlePublish = async () => {
    const title = newTitle.trim();
    if (!title) return;
    const schedule = newSchedule.trim() || 'Malam ini · 21:00 WIB';
    const resolvedLinkedPlaylistId =
      (filteredCreatePlaylists.some((pl) => pl.id === newLinkedPlaylistId)
        ? newLinkedPlaylistId
        : filteredCreatePlaylists[0]?.id) ||
      newLinkedPlaylistId ||
      availableMusicPlaylists[0]?.id;
    const createdId = await onCreatePodcast({
      title,
      theme: newTheme.trim() || PODCAST_THEME_PRESETS[0],
      scheduleLabel: schedule,
      startLiveNow,
      maxGuests: newMaxGuests,
      allowGuestRequests: newAllowGuestRequests,
      invitedGuests: newInvitedGuests,
      linkedPlaylistId: resolvedLinkedPlaylistId,
      imageKey: newImageKey,
    });
    if (typeof createdId === 'string' && createdId) {
      setNowPlayingId(createdId);
      onSelectPodcast(createdId);
    }
    if (resolvedLinkedPlaylistId) {
      setSelectedMusicId(resolvedLinkedPlaylistId);
    }
    if (startLiveNow) {
      audio.clearVoiceTest();
      setIsPlaying(true);
      void audio.setPlaybackActive(true);
      void audio.enableMic();
    }
    setNewTitle('');
    setNewTheme(PODCAST_THEME_PRESETS[0]);
    setNewImageKey('studio');
    setNewSchedule('');
    setStartLiveNow(true);
    setNewMaxGuests(2);
    setNewAllowGuestRequests(true);
    setNewInvitedGuests([]);
    setInviteDraft('');
    setShowCreateModal(false);
    selectPodcastTab('siaran-saya');
  };

  const triggerEloraInteraction = useCallback(
    async (
      eventType: 'chat' | 'guest_joined' | 'greet' | 'topic' | 'love',
      messageText?: string
    ) => {
      if (!nowPlaying || !isEloraOwnedPodcast(nowPlaying) || !nowPlaying.isLive) return;
      if (eventType === 'chat' && eloraPodcastSettings?.autoReplyChat === false) return;
      setEloraReplyPending(true);
      try {
        const res = await fetch('/api/elora-podcast/interact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            podcastId: nowPlaying.id,
            speakerName: myPresenceName,
            speakerRole: myPresenceRole,
            eventType,
            messageText: messageText || '',
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          message?: PodcastMessage;
          reply?: string;
          isLaughing?: boolean;
          skipped?: boolean;
        };
        if (data.skipped) return;
        if (data.message?.id) {
          lastSpokenEloraMsgIdsRef.current.add(data.message.id);
          onReceiveLiveChatMessage?.(data.message);
        }
        if (data.reply) {
          void speakAsElora(data.reply, Boolean(data.isLaughing));
        }
      } catch {
        // Non-fatal AI host interaction failure
      } finally {
        setEloraReplyPending(false);
      }
    },
    [nowPlaying, eloraPodcastSettings?.autoReplyChat, myPresenceName, myPresenceRole, onReceiveLiveChatMessage, speakAsElora]
  );

  const handleSendChat = async (isHeart: boolean) => {
    if (!nowPlaying) return;
    if (isHeart) {
      const reactionId = `love-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      seenLoveIdsRef.current.add(reactionId);
      setLoveReactionCount((prev) => prev + 1);
      spawnFlyingHearts(3);

      const ws = roomWsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'reaction:love',
            podcastId: nowPlaying.id,
            reactionId,
            userId: user.uid,
            senderName: myPresenceName,
          })
        );
      }

      const now = Date.now();
      if (now - lastLoveChatSentAtRef.current > 15000) {
        lastLoveChatSentAtRef.current = now;
        if (isEloraHostRoom) {
          try {
            const res = await fetch(`/api/podcasts/${encodeURIComponent(nowPlaying.id)}/messages`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                authorId: user.uid,
                authorName: myPresenceName,
                avatarId: user.avatarId,
                text: 'Mengirim dukungan hangat untuk siaran ini',
                isHeart: true,
              }),
            });
            if (res.ok) {
              const data = (await res.json()) as { item?: PodcastMessage };
              if (data.item) onReceiveLiveChatMessage?.(data.item);
            }
          } catch {
            // Non-fatal
          }
          if (now - lastEloraLoveReplyAtRef.current > 30000) {
            lastEloraLoveReplyAtRef.current = now;
            void triggerEloraInteraction('love', 'Mengirim dukungan hati');
          }
        } else {
          await onSendLiveMessage(nowPlaying.id, 'Mengirim dukungan hangat untuk siaran ini', true);
        }
      }
      return;
    }

    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    if (isEloraHostRoom) {
      try {
        const res = await fetch(`/api/podcasts/${encodeURIComponent(nowPlaying.id)}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            authorId: user.uid,
            authorName: myPresenceName,
            avatarId: user.avatarId,
            text,
            isHeart: false,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { item?: PodcastMessage };
        if (data.item) onReceiveLiveChatMessage?.(data.item);
        if (nowPlaying.isLive && eloraPodcastSettings?.autoReplyChat !== false) {
          void triggerEloraInteraction('chat', text);
        }
      } catch {
        // Non-fatal
      }
      return;
    }
    await onSendLiveMessage(nowPlaying.id, text, false);
  };

  const livePresenceMembers: RoomPresenceMember[] = useMemo(() => {
    if (roomPresence.members.length > 0) return roomPresence.members;
    return [
      {
        userId: user.uid,
        displayName: myPresenceName,
        avatarId: user.avatarId,
        role: myPresenceRole,
        joinedAtMs: Date.now(),
      },
    ];
  }, [roomPresence.members, user.uid, myPresenceName, user.avatarId, myPresenceRole]);

  const liveViewerCount = Math.max(roomPresence.totalActive, livePresenceMembers.length);
  const activeGuestPresenceCount = livePresenceMembers.filter((m) => m.role === 'guest').length;
  const activeListenerOnlyCount = livePresenceMembers.filter((m) => m.role === 'viewer').length;

  const eloraDurationMs =
    isEloraHostRoom && nowPlaying?.endsAtMs && nowPlaying?.startedAtMs
      ? Math.max(60000, nowPlaying.endsAtMs - nowPlaying.startedAtMs)
      : (nowPlaying?.durationMinutes || 24) * 60000;
  const eloraElapsedMs =
    isEloraHostRoom && nowPlaying?.isLive && nowPlaying?.startedAtMs
      ? Math.max(0, Math.min(eloraDurationMs, nowClockMs - nowPlaying.startedAtMs))
      : 0;
  const eloraRemainingMs =
    isEloraHostRoom && nowPlaying?.isLive && nowPlaying?.endsAtMs
      ? Math.max(0, nowPlaying.endsAtMs - nowClockMs)
      : 0;
  const progressElapsedSec =
    isEloraHostRoom && nowPlaying?.isLive && nowPlaying?.startedAtMs
      ? Math.floor(eloraElapsedMs / 1000)
      : elapsedSec;
  const progressTotalSec =
    isEloraHostRoom && nowPlaying?.endsAtMs && nowPlaying?.startedAtMs
      ? Math.max(60, Math.floor(eloraDurationMs / 1000))
      : 1440;

  const mm = String(Math.floor(progressElapsedSec / 60)).padStart(2, '0');
  const ss = String(progressElapsedSec % 60).padStart(2, '0');
  const totalMm = String(Math.floor(progressTotalSec / 60)).padStart(2, '0');
  const totalSs = String(progressTotalSec % 60).padStart(2, '0');

  return (
    <div className="w-full flex flex-col">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-2 px-4 sm:px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            aria-label="Kembali ke Beranda"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
            Podcast Lunea
          </h1>
        </div>
        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={() => {
              selectPodcastTab(activeTab === 'mixer' ? null : 'mixer');
              if (activeTab !== 'mixer') {
                rightPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
            aria-label="Mixer & Pengubah Suara Digital"
            aria-expanded={activeTab === 'mixer'}
            title="Mixer & Pengubah Suara Digital"
            className={`inline-flex items-center justify-center w-11 h-11 rounded-full border transition-colors shrink-0 ${
              activeTab === 'mixer'
                ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              equalizer
            </span>
          </button>
          {canAccessCreatorMenus && (
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'pengaturan') {
                  selectPodcastTab(null);
                } else {
                  handleOpenSettingsMenu();
                }
              }}
              aria-label="Pengaturan Podcast"
              aria-expanded={activeTab === 'pengaturan'}
              title="Pengaturan Podcast"
              className={`inline-flex items-center justify-center w-11 h-11 rounded-full border transition-colors shrink-0 ${
                activeTab === 'pengaturan'
                  ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                tune
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setHasTriggeredCreateBroadcast(true);
              setShowCreateModal(true);
            }}
            aria-label="Buat Siaran Podcast"
            title="Buat Siaran Podcast"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              podcasts
            </span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-4 sm:px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Column: Featured Live Player + Obrolan Langsung */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg min-w-0">
            {/* Featured Live Card with Dynamic Split-Screen Stage */}
            {nowPlaying && (
              <section
                ref={stageRef}
                aria-label="Sedang Diputar"
                className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col"
              >
                <div className="relative min-h-[260px] sm:min-h-[340px] bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden flex flex-col">
                  <ResilientImage
                    src={getPodcastImage(nowPlaying.imageKey)}
                    alt="Studio podcast hangat dengan mikrofon dan headphone"
                    fallbackIcon="podcasts"
                    className="absolute inset-0 w-full h-full object-cover opacity-35"
                  />
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-2.5 sm:p-3">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-gutter-xs min-w-0">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-primary text-light-on-primary shadow-sm whitespace-nowrap ${
                          nowPlaying.isLive ? 'lunea-live-badge-glow' : ''
                        }`}
                      >
                        {nowPlaying.isLive ? (
                          <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                            <span className="lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" />
                            <span className="material-symbols-outlined text-title-sm relative text-emerald-300 lunea-live-icon-glow">
                              sensors
                            </span>
                          </span>
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-accent-container" />
                        )}
                        <span className="font-label text-label-sm sm:text-label-md">
                          {nowPlaying.isLive ? 'Sedang Mengudara' : 'Siaran Terjadwal'}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container-lowest/90 text-light-on-surface shadow-sm font-label text-label-sm sm:text-label-md tabular-nums whitespace-nowrap">
                        <span className="material-symbols-outlined text-title-sm text-light-primary" aria-hidden="true">
                          splitscreen
                        </span>
                        {totalActiveScreens}/{MAX_STAGE_SCREENS} Layar · {visibleStageGuests.length}/{maxGuestsAllowed} Tamu
                      </span>
                      {isEloraHostRoom && nowPlaying.isLive && nowPlaying.endsAtMs && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 dark:bg-amber-400/20 text-amber-800 dark:text-amber-200 border border-amber-500/30 font-label text-label-sm tabular-nums whitespace-nowrap">
                          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                            schedule
                          </span>
                          Sisa {formatCountdownMmSs(eloraRemainingMs)}
                        </span>
                      )}
                    </div>
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-lowest/95 text-light-on-surface shadow-sm shrink-0 whitespace-nowrap"
                      title="Penonton & pendengar aktif real-time"
                    >
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                      <span className="material-symbols-outlined text-title-sm text-light-primary" aria-hidden="true">
                        visibility
                      </span>
                      <span className="font-label text-label-sm sm:text-label-md tabular-nums">
                        {liveViewerCount} aktif
                      </span>
                    </span>
                  </div>

                  {/* Dynamic Split-Screen Grid (1 Host + up to 5 Guests = max 6 screens in 1 frame) */}
                  <div className={`relative z-10 flex-1 grid ${splitGridClass} auto-rows-fr gap-2 px-3 pb-3`}>
                    {/* Screen 1: Host */}
                    <div
                      data-speaking={isHostSpeaking ? 'true' : 'false'}
                      className={`${getTileSpanClass(0)} relative overflow-hidden rounded-lg backdrop-blur-xs p-3 flex flex-col items-center justify-center gap-1.5 text-center min-h-[120px] transition-all duration-200 ${
                        isHostSpeaking
                          ? 'lunea-speaker-frame-glow border-2 border-emerald-400 dark:border-emerald-300 bg-emerald-50/95 dark:bg-emerald-950/70'
                          : 'border-2 border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85'
                      }`}
                    >
                      {isHostSpeaking && (
                        <div
                          aria-hidden="true"
                          className="lunea-speaker-frame-aura pointer-events-none absolute inset-0 rounded-lg bg-[radial-gradient(circle_at_50%_38%,rgba(16,185,129,0.28),transparent_72%)] dark:bg-[radial-gradient(circle_at_50%_38%,rgba(52,211,153,0.32),transparent_72%)]"
                        />
                      )}
                      {isEloraHostRoom ? (
                        <div className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-md ring-2 ring-light-primary/30 bg-light-surface-container-lowest dark:bg-dark-surface-container">
                          <EloraLivingAvatar
                            variant="card"
                            interactive
                            isSpeaking={eloraIsSpeaking}
                            isThinking={eloraReplyPending}
                            isLaughing={eloraIsLaughing}
                            spokenText={eloraSpokenText}
                            voiceFrameRef={eloraVoiceFrameRef}
                            onInteract={(whisper) => void triggerEloraInteraction('greet', whisper)}
                            className="w-full h-full"
                          />
                        </div>
                      ) : (
                        <div className="relative z-10 inline-flex items-center justify-center rounded-full p-[3px]">
                          {isHostSpeaking && (
                            <span
                              aria-hidden="true"
                              className="lunea-speaker-avatar-rim pointer-events-none absolute inset-0 rounded-full"
                            />
                          )}
                          <div className="relative rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container p-0.5">
                            <AvatarBadge
                              avatarId={isRoomOwner ? user.avatarId : 'cat'}
                              alt={nowPlaying.hostName}
                              sizeClass="w-12 h-12"
                            />
                          </div>
                        </div>
                      )}
                      <p className="relative z-10 font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate max-w-full">
                        {nowPlaying.hostName}
                      </p>
                      <div className="relative z-10 flex flex-wrap items-center justify-center gap-1">
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                          {isEloraHostRoom ? 'Pemilik Room · Host AI' : 'Pemilik Room'}
                        </span>
                        {isEloraHostRoom ? (
                          <button
                            type="button"
                            onClick={() => {
                              const next = !eloraVoiceEnabled;
                              setEloraVoiceEnabled(next);
                              if (!next) stopEloraVoicePlayback();
                            }}
                            aria-label={eloraVoiceEnabled ? 'Bisukan suara Elora' : 'Aktifkan suara Elora'}
                            className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors ${
                              eloraIsSpeaking
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : eloraVoiceEnabled
                                ? 'bg-light-primary/15 text-light-primary dark:text-dark-primary'
                                : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {eloraIsSpeaking ? (
                              <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                                <span className="lunea-eq-bar w-0.5 h-3 rounded-full bg-white" />
                                <span className="lunea-eq-bar lunea-eq-bar-delay-1 w-0.5 h-3 rounded-full bg-white" />
                                <span className="lunea-eq-bar lunea-eq-bar-delay-2 w-0.5 h-3 rounded-full bg-white" />
                              </span>
                            ) : (
                              <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                                {eloraVoiceEnabled ? 'volume_up' : 'volume_off'}
                              </span>
                            )}
                            {eloraIsSpeaking ? 'Berbicara' : eloraVoiceEnabled ? 'Suara Elora' : 'Mute'}
                          </button>
                        ) : isRoomOwner ? (
                          <button
                            type="button"
                            onClick={() => void audio.toggleMic()}
                            aria-label={audio.micStatus === 'active' ? 'Matikan mikrofon host' : 'Aktifkan mikrofon host'}
                            className={`inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-[32px] px-3 py-1 rounded-full font-label text-label-sm sm:text-label-md whitespace-nowrap shrink-0 transition-colors ${
                              isHostSpeaking
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : audio.micStatus === 'active'
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {isHostSpeaking ? (
                              <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                                <span className="lunea-eq-bar w-0.5 h-3 rounded-full bg-white" />
                                <span className="lunea-eq-bar lunea-eq-bar-delay-1 w-0.5 h-3 rounded-full bg-white" />
                                <span className="lunea-eq-bar lunea-eq-bar-delay-2 w-0.5 h-3 rounded-full bg-white" />
                              </span>
                            ) : (
                              <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                                {audio.micStatus === 'active' ? 'mic' : 'mic_off'}
                              </span>
                            )}
                            {isHostSpeaking ? 'Bicara' : audio.micStatus === 'active' ? 'Mic Aktif' : 'Mic Off'}
                          </button>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-md whitespace-nowrap shrink-0 transition-colors ${
                              isHostSpeaking
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {isHostSpeaking ? (
                              <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                                <span className="lunea-eq-bar w-0.5 h-3 rounded-full bg-white" />
                                <span className="lunea-eq-bar lunea-eq-bar-delay-1 w-0.5 h-3 rounded-full bg-white" />
                                <span className="lunea-eq-bar lunea-eq-bar-delay-2 w-0.5 h-3 rounded-full bg-white" />
                              </span>
                            ) : (
                              <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                                mic
                              </span>
                            )}
                            {isHostSpeaking ? 'Bicara' : 'Host'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Split Screens 2..6: Each Joined Guest (Max 5 Guests) */}
                    {visibleStageGuests.map((guest, idx) => {
                      const guestSpeaking = isGuestSpeaking(guest.requesterId);
                      const isSelfGuest = guest.requesterId === user.uid;
                      return (
                        <div
                          key={guest.id}
                          data-speaking={guestSpeaking ? 'true' : 'false'}
                          className={`${getTileSpanClass(idx + 1)} relative overflow-hidden rounded-lg backdrop-blur-xs p-2.5 sm:p-3 flex flex-col items-center justify-center gap-1.5 text-center min-h-[120px] transition-all duration-200 ${
                            guestSpeaking
                              ? 'lunea-speaker-frame-glow border-2 border-emerald-400 dark:border-emerald-300 bg-emerald-50/95 dark:bg-emerald-950/70'
                              : 'border-2 border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85'
                          }`}
                        >
                          {guestSpeaking && (
                            <div
                              aria-hidden="true"
                              className="lunea-speaker-frame-aura pointer-events-none absolute inset-0 rounded-lg bg-[radial-gradient(circle_at_50%_38%,rgba(16,185,129,0.28),transparent_72%)] dark:bg-[radial-gradient(circle_at_50%_38%,rgba(52,211,153,0.32),transparent_72%)]"
                            />
                          )}
                          {canManageRoom && (
                            <button
                              type="button"
                              aria-label={`Turunkan ${guest.requesterName} dari layar`}
                              onClick={() => void onRespondJoinRequest(nowPlaying.id, guest.id, 'Selesai')}
                              className="absolute top-1.5 right-1.5 z-20 w-9 h-9 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center shadow-xs"
                            >
                              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                close
                              </span>
                            </button>
                          )}
                          <div className="relative z-10 inline-flex items-center justify-center rounded-full p-[3px]">
                            {guestSpeaking && (
                              <span
                                aria-hidden="true"
                                className="lunea-speaker-avatar-rim pointer-events-none absolute inset-0 rounded-full"
                              />
                            )}
                            <div className="relative rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container p-0.5">
                              <AvatarBadge
                                avatarId={guest.avatarId}
                                alt={guest.requesterName}
                                sizeClass="w-12 h-12"
                              />
                            </div>
                          </div>
                          <p className="relative z-10 font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate max-w-full">
                            {guest.requesterName}
                          </p>
                          <div className="relative z-10 flex flex-wrap items-center justify-center gap-1">
                            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                              Tamu #{idx + 1}
                            </span>
                            {isSelfGuest ? (
                              <button
                                type="button"
                                onClick={() => void audio.toggleMic()}
                                aria-label={audio.micStatus === 'active' ? 'Matikan mikrofon kamu' : 'Aktifkan mikrofon kamu'}
                                className={`inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-[32px] px-3 py-1 rounded-full font-label text-label-sm sm:text-label-md whitespace-nowrap shrink-0 transition-colors ${
                                  guestSpeaking
                                    ? 'bg-emerald-600 text-white shadow-sm'
                                    : audio.micStatus === 'active'
                                    ? 'bg-success-container text-on-success-container'
                                    : 'bg-light-secondary-container/70 text-light-on-secondary-container'
                                }`}
                              >
                                {guestSpeaking ? (
                                  <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                                    <span className="lunea-eq-bar w-0.5 h-3 rounded-full bg-white" />
                                    <span className="lunea-eq-bar lunea-eq-bar-delay-1 w-0.5 h-3 rounded-full bg-white" />
                                    <span className="lunea-eq-bar lunea-eq-bar-delay-2 w-0.5 h-3 rounded-full bg-white" />
                                  </span>
                                ) : (
                                  <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                                    {audio.micStatus === 'active' ? 'mic' : 'mic_off'}
                                  </span>
                                )}
                                {guestSpeaking ? 'Bicara' : audio.micStatus === 'active' ? 'Mic Aktif' : 'Mic Off'}
                              </button>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-md whitespace-nowrap shrink-0 transition-colors ${
                                  guestSpeaking
                                    ? 'bg-emerald-600 text-white shadow-sm'
                                    : 'bg-light-secondary-container/70 text-light-on-secondary-container'
                                }`}
                              >
                                {guestSpeaking ? (
                                  <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                                    <span className="lunea-eq-bar w-0.5 h-3 rounded-full bg-white" />
                                    <span className="lunea-eq-bar lunea-eq-bar-delay-1 w-0.5 h-3 rounded-full bg-white" />
                                    <span className="lunea-eq-bar lunea-eq-bar-delay-2 w-0.5 h-3 rounded-full bg-white" />
                                  </span>
                                ) : (
                                  <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                                    mic
                                  </span>
                                )}
                                {guestSpeaking ? 'Bicara' : 'Di Layar'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="flex items-start justify-between gap-gutter-md">
                    <div className="min-w-0">
                      <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                        {nowPlaying.title}
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Oleh {nowPlaying.hostName} · Tema: {nowPlaying.theme || nowPlaying.category} · Maks. {maxGuestsAllowed} Tamu
                      </p>
                      {nowPlaying.invitedGuests && nowPlaying.invitedGuests.length > 0 && (
                        <p className="font-body text-body-sm text-light-primary dark:text-dark-primary mt-0.5">
                          Tamu diundang: {nowPlaying.invitedGuests.join(', ')}
                        </p>
                      )}
                      {isEloraHostRoom && (
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-primary/12 text-light-primary dark:text-dark-primary font-label text-label-sm">
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              auto_awesome
                            </span>
                            {nowPlaying.autoAcceptGuests !== false
                              ? 'Terima tamu otomatis aktif'
                              : 'Persetujuan tamu oleh Admin'}
                          </span>
                          {user.role === 'admin' && onOpenAdminEloraSchedule && (
                            <button
                              type="button"
                              onClick={onOpenAdminEloraSchedule}
                              className="inline-flex items-center gap-1 min-h-[32px] px-3 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm hover:opacity-90"
                            >
                              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                edit_calendar
                              </span>
                              Atur Jadwal Elora
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Putar atau jeda siaran"
                      onClick={() => {
                        const next = !isPlaying;
                        setIsPlaying(next);
                        void audio.setPlaybackActive(next);
                      }}
                      className="w-12 h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm flex items-center justify-center shrink-0 hover:bg-light-primary-container transition-colors"
                    >
                      <span className="material-symbols-outlined material-symbols-filled text-headline-md" aria-hidden="true">
                        {isPlaying ? 'pause' : 'play_arrow'}
                      </span>
                    </button>
                  </div>

                  {/* Real-Time Monitor Viewer & Guest Listener Aktif */}
                  <div
                    aria-label="Monitor Viewer dan Guest Listener Aktif"
                    className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-3 sm:p-gutter-sm flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                            Monitor Viewer &amp; Guest Aktif ({liveViewerCount})
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {activeGuestPresenceCount} tamu panggung · {activeListenerOnlyCount} guest listener
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPresenceMonitor((prev) => !prev)}
                        className="min-h-[36px] px-3 py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0"
                      >
                        {showPresenceMonitor ? 'Sembunyikan' : 'Lihat Daftar'}
                      </button>
                    </div>

                    {showPresenceMonitor && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                        {livePresenceMembers.map((member) => {
                          const isSelf = member.userId === user.uid;
                          const roleLabel =
                            member.role === 'host'
                              ? 'Host'
                              : member.role === 'guest'
                              ? 'Tamu'
                              : 'Pendengar';
                          return (
                            <div
                              key={`${member.userId}-${member.role}`}
                              className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/70 dark:border-dark-outline-variant/70 px-2.5 py-2 flex items-center justify-between gap-2 min-w-0"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <AvatarBadge
                                  avatarId={member.avatarId}
                                  alt={member.displayName}
                                  sizeClass="w-7 h-7"
                                />
                                <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                                  {member.displayName}
                                  {isSelf ? ' (Kamu)' : ''}
                                </span>
                              </div>
                              <span
                                className={`px-2 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 ${
                                  member.role === 'host'
                                    ? 'bg-light-primary/15 text-light-primary dark:text-dark-primary'
                                    : member.role === 'guest'
                                    ? 'bg-success-container text-on-success-container'
                                    : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                }`}
                              >
                                {roleLabel}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Host / Admin Live Actions: Start Broadcast or Accept/Decline Incoming Guest Requests */}
                  {canManageRoom && ((!nowPlaying.isLive && isRoomOwner) || pendingJoinRequests.length > 0) && (
                    <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-3 sm:p-gutter-md flex flex-col gap-gutter-sm">
                      {!nowPlaying.isLive && isRoomOwner && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Room siap mengudara. Uji suara &amp; konfigurasi room tersedia di menu Pengaturan.
                          </p>
                          <div className="flex items-center gap-gutter-xs w-full sm:w-auto shrink-0">
                            <button
                              type="button"
                              onClick={handleOpenSettingsMenu}
                              className="flex-1 sm:flex-initial min-h-[44px] px-gutter-md py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md whitespace-nowrap"
                            >
                              Pengaturan
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                audio.clearVoiceTest();
                                setIsPlaying(true);
                                void audio.setPlaybackActive(true);
                                void audio.enableMic();
                                void onTogglePodcastLive(nowPlaying.id, true);
                              }}
                              className="flex-1 sm:flex-initial min-h-[44px] px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md whitespace-nowrap"
                            >
                              Mulai Live
                            </button>
                          </div>
                        </div>
                      )}

                      {nowPlaying.isLive && pendingJoinRequests.length > 0 && (
                        <div className="flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                              Permintaan Tamu Masuk ({pendingJoinRequests.length})
                            </span>
                            <button
                              type="button"
                              onClick={handleOpenSettingsMenu}
                              className="min-h-[36px] font-label text-label-md text-light-primary dark:text-dark-primary underline whitespace-nowrap"
                            >
                              Atur Tamu
                            </button>
                          </div>
                          {pendingJoinRequests.map((req) => (
                            <div
                              key={req.id}
                              className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-primary/40 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                            >
                              <div className="flex items-center gap-gutter-xs min-w-0">
                                <AvatarBadge avatarId={req.avatarId} alt={req.requesterName} sizeClass="w-8 h-8" />
                                <div className="min-w-0">
                                  <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                                    {req.requesterName} ingin bergabung ke layar
                                  </p>
                                  {req.note && (
                                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                      &ldquo;{req.note}&rdquo;
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-gutter-xs w-full sm:w-auto shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void handleAcceptGuestWithCapacity(nowPlaying, req.id)}
                                  className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md shadow-xs whitespace-nowrap"
                                >
                                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                    how_to_reg
                                  </span>
                                  Terima Tamu
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onRespondJoinRequest(nowPlaying.id, req.id, 'Ditolak')}
                                  className="min-h-[44px] px-gutter-md py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md whitespace-nowrap"
                                >
                                  Tolak
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {mm}:{ss}
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                      <div
                        className="h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.round((progressElapsedSec / progressTotalSec) * 100))}%`,
                        }}
                      />
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {totalMm}:{totalSs}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Live Chat Room with Flying Love Hearts */}
            <section
              aria-label="Obrolan Langsung"
              className="relative overflow-hidden rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-gutter-xs min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                    Obrolan Langsung
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {loveReactionCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/12 dark:bg-rose-400/15 text-rose-600 dark:text-rose-300 font-label text-label-sm tabular-nums whitespace-nowrap">
                      <span className="material-symbols-outlined material-symbols-filled text-[15px]" aria-hidden="true">
                        favorite
                      </span>
                      {loveReactionCount}
                    </span>
                  )}
                  <span className="px-gutter-sm py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container whitespace-nowrap">
                    <span className="font-label text-label-md tabular-nums">
                      {liveViewerCount} aktif
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm max-h-60 overflow-y-auto pr-0.5">
                {roomMessages.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
                    Belum ada pesan di siaran ini. Jadilah yang pertama menyapa!
                  </p>
                ) : (
                  roomMessages.map((m) => (
                    <div key={m.id} className="flex items-start gap-gutter-sm">
                      <AvatarBadge avatarId={m.avatarId} alt={m.authorName} sizeClass="w-7 h-7 mt-0.5" />
                      <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm flex-1 min-w-0">
                        <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                          {m.authorName}
                        </span>
                        <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface break-words">
                          {m.text}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {isEloraHostRoom && nowPlaying?.isLive && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={eloraReplyPending}
                    onClick={() => void triggerEloraInteraction('greet')}
                    className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm hover:opacity-90 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      waving_hand
                    </span>
                    Sapa Elora
                  </button>
                  <button
                    type="button"
                    disabled={eloraReplyPending}
                    onClick={() => void triggerEloraInteraction('topic')}
                    className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm hover:opacity-90 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      forum
                    </span>
                    Minta Topik
                  </button>
                  {eloraReplyPending && (
                    <span className="font-body text-label-sm text-light-primary dark:text-dark-primary italic">
                      Elora sedang membalas...
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2 sm:gap-gutter-sm pt-gutter-xs">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSendChat(false);
                  }}
                  placeholder="Tulis komentar di siaran..."
                  className="min-w-0 flex-1 min-h-[44px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
                />
                <div className="relative shrink-0">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1/2 left-1/2 -translate-x-1/2 w-24 h-[340px] z-20 overflow-visible"
                  >
                    {flyingHearts.map((heart) => (
                      <span
                        key={heart.id}
                        style={{ marginLeft: `${heart.offsetPx}px` }}
                        className={`lunea-love-heart-${heart.variant} material-symbols-outlined material-symbols-filled absolute bottom-0 left-1/2 -translate-x-1/2 text-[26px] text-rose-500 dark:text-rose-400 drop-shadow-[0_2px_6px_rgba(244,63,94,0.45)] select-none`}
                      >
                        favorite
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Kirim reaksi hati"
                    title="Kirim Love"
                    onClick={() => void handleSendChat(true)}
                    className="relative z-10 w-11 h-11 rounded-full bg-rose-500/15 dark:bg-rose-400/20 text-rose-600 dark:text-rose-300 border border-rose-500/25 flex items-center justify-center shrink-0 hover:bg-rose-500/25 active:scale-90 transition-all"
                  >
                    <span className="material-symbols-outlined material-symbols-filled text-title-md" aria-hidden="true">
                      favorite
                    </span>
                  </button>
                </div>
                <button
                  type="button"
                  aria-label="Kirim pesan obrolan langsung"
                  onClick={() => void handleSendChat(false)}
                  className="w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0 hover:bg-light-primary-container active:scale-95 transition-all"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    send
                  </span>
                </button>
              </div>
            </section>

            {/* Join Button directly below Obrolan Langsung */}
            {nowPlaying && (
              <button
                type="button"
                disabled={
                  joinSubmitting ||
                  (!myJoinRequest?.status ||
                  myJoinRequest.status === 'Ditolak' ||
                  myJoinRequest.status === 'Selesai'
                    ? !nowPlaying.isLive ||
                      isRoomOwner ||
                      (!allowJoinRequests && !isCurrentUserInvited) ||
                      isGuestSlotsFull
                    : false)
                }
                onClick={() => {
                  if (myJoinRequest?.status === 'Menunggu') {
                    void onCancelJoinRequest(nowPlaying.id, myJoinRequest.id);
                    return;
                  }
                  if (myJoinRequest?.status === 'Disetujui') {
                    audio.disableMic();
                    void onCancelJoinRequest(nowPlaying.id, myJoinRequest.id);
                    return;
                  }
                  void handleRequestJoin();
                }}
                title={
                  isRoomOwner
                    ? 'Kamu pemilik room ini'
                    : !nowPlaying.isLive
                    ? 'Tersedia saat siaran berlangsung Live'
                    : myJoinRequest?.status === 'Menunggu'
                    ? 'Klik untuk membatalkan permintaan bergabung'
                    : myJoinRequest?.status === 'Disetujui'
                    ? 'Klik untuk keluar dari siaran'
                    : !allowJoinRequests && !isCurrentUserInvited
                    ? 'Permintaan tamu sedang ditutup pemilik room'
                    : isGuestSlotsFull
                    ? 'Slot tamu sudah penuh'
                    : 'Bergabung ke siaran langsung'
                }
                className={`w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-xl py-gutter-sm rounded-full font-label text-label-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  myJoinRequest?.status === 'Disetujui'
                    ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container hover:opacity-90'
                    : myJoinRequest?.status === 'Menunggu'
                    ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container hover:opacity-90'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {myJoinRequest?.status === 'Disetujui'
                    ? 'logout'
                    : myJoinRequest?.status === 'Menunggu'
                    ? 'hourglass_top'
                    : 'front_hand'}
                </span>
                {joinSubmitting
                  ? 'Mengirim...'
                  : myJoinRequest?.status === 'Menunggu'
                  ? 'Menunggu · Batalkan'
                  : myJoinRequest?.status === 'Disetujui'
                  ? 'Keluar Panggung'
                  : 'Join'}
              </button>
            )}
          </div>

          {/* Right Column: Podcast Menu Tabs */}
          <div ref={rightPanelRef} className="lg:col-span-5 flex flex-col">
            {(() => {
              const visibleTabs: ReadonlyArray<{ id: PodcastTabId; icon: string; label: string }> =
                canAccessCreatorMenus
                  ? [
                      {
                        id: 'siaran',
                        icon: 'sensors',
                        label: siaranList.length > 0 ? `Siaran (${siaranList.length})` : 'Siaran',
                      },
                      { id: 'jadwal', icon: 'calendar_month', label: 'Jadwal' },
                      {
                        id: 'siaran-saya',
                        icon: 'mic',
                        label:
                          totalMyPendingCount > 0
                            ? `Siaran Saya (${totalMyPendingCount})`
                            : 'Siaran Saya',
                      },
                      { id: 'mixer', icon: 'equalizer', label: 'Mixer & Pengubah Suara' },
                      { id: 'pengaturan', icon: 'tune', label: 'Pengaturan' },
                    ]
                  : [
                      {
                        id: 'siaran',
                        icon: 'sensors',
                        label: siaranList.length > 0 ? `Siaran (${siaranList.length})` : 'Siaran',
                      },
                      { id: 'jadwal', icon: 'calendar_month', label: 'Jadwal' },
                      { id: 'mixer', icon: 'equalizer', label: 'Mixer & Pengubah Suara' },
                    ];
              return (
                <div
                  role="tablist"
                  aria-label="Kategori Podcast"
                  className={`grid ${
                    visibleTabs.length === 3 ? 'grid-cols-3' : 'grid-cols-5'
                  } gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container`}
                >
                  {visibleTabs.map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-expanded={selected}
                        aria-label={tab.label}
                        title={tab.label}
                        onClick={() => selectPodcastTab(activeTab === tab.id ? null : tab.id)}
                        className={`relative min-h-[44px] py-gutter-xs px-gutter-sm rounded-full transition-colors flex items-center justify-center ${
                          selected
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                        }`}
                      >
                        {tab.id === 'siaran' && siaranList.length > 0 ? (
                          <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                            <span className="lunea-live-aura absolute -inset-1.5 rounded-full bg-emerald-400/45 blur-[2px]" />
                            <span
                              className={`material-symbols-outlined text-title-lg relative lunea-live-icon-glow ${
                                selected
                                  ? 'text-emerald-200 dark:text-emerald-800'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {tab.icon}
                            </span>
                          </span>
                        ) : (
                          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                            {tab.icon}
                          </span>
                        )}
                        {tab.id === 'siaran' && siaranList.length > 0 && (
                          <span
                            className="absolute top-2 right-3 flex h-2.5 w-2.5"
                            aria-hidden="true"
                          >
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 animate-pulse ring-2 ring-light-surface-container dark:ring-dark-surface-container" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            <div
              aria-hidden={!tabExpanded}
              className={`grid transition-[grid-template-rows,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                tabExpanded
                  ? 'grid-rows-[1fr] opacity-100 translate-y-0'
                  : 'grid-rows-[0fr] opacity-0 -translate-y-3 pointer-events-none'
              }`}
            >
              <div className="overflow-hidden">
                {renderedTab && (
                  <div
                    key={renderedTab}
                    className={`pt-gutter-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      tabExpanded ? 'translate-y-0' : '-translate-y-3'
                    }`}
                  >
                    {renderedTab === 'siaran' && (
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between px-1">
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Pilih room podcast yang sedang live untuk langsung masuk
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-400/15 font-label text-label-md text-emerald-700 dark:text-emerald-300 ${
                      siaranList.length > 0 ? 'lunea-live-badge-glow' : ''
                    }`}
                  >
                    <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                      {siaranList.length > 0 && (
                        <span className="lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" />
                      )}
                      <span
                        className={`material-symbols-outlined text-title-sm relative ${
                          siaranList.length > 0 ? 'lunea-live-icon-glow text-emerald-600 dark:text-emerald-300' : ''
                        }`}
                      >
                        sensors
                      </span>
                    </span>
                    <span>{siaranList.length} Live</span>
                  </span>
                </div>

                {siaranList.length === 0 ? (
                  <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center">
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Belum ada pengguna lain yang sedang live saat ini.
                    </p>
                  </div>
                ) : (
                  siaranList.map((pod) => {
                    const isCurrentRoom = nowPlaying?.id === pod.id;
                    const roomGuestCount = joinRequests.filter(
                      (r) => r.podcastId === pod.id && r.status === 'Disetujui'
                    ).length;
                    const enterRoom = () => {
                      setHasTriggeredCreateBroadcast(false);
                      setNowPlayingId(pod.id);
                      onSelectPodcast(pod.id);
                      setIsPlaying(true);
                      setElapsedSec(0);
                      void audio.setPlaybackActive(true);
                      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    };
                    return (
                      <article
                        key={pod.id}
                        className={`rounded-lg p-gutter-md shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md border transition-colors ${
                          isCurrentRoom
                            ? 'bg-light-primary-container/35 dark:bg-dark-primary-container/25 border-light-primary dark:border-dark-primary'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant'
                        }`}
                      >
                        <div className="flex items-center gap-gutter-md min-w-0">
                          <div className="relative shrink-0">
                            <ResilientImage
                              src={getPodcastImage(pod.imageKey)}
                              alt={pod.title}
                              fallbackIcon="podcasts"
                              className="w-12 h-12 rounded-md object-cover"
                            />
                            <span
                              className="absolute -top-1 -right-1 flex h-3 w-3"
                              aria-hidden="true"
                            >
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-light-surface-container-lowest dark:border-dark-surface-container animate-pulse" />
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-gutter-xs flex-wrap">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-400/20 font-label text-label-md text-emerald-700 dark:text-emerald-300 lunea-live-badge-glow">
                                <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                                  <span className="lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" />
                                  <span className="material-symbols-outlined text-[15px] relative lunea-live-icon-glow text-emerald-600 dark:text-emerald-300">
                                    sensors
                                  </span>
                                </span>
                                LIVE
                              </span>
                                {isEloraOwnedPodcast(pod) && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm">
                                    Elora Host
                                  </span>
                                )}
                                {pod.theme && (
                                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                    · {pod.theme}
                                  </span>
                                )}
                              </div>
                              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                                {pod.title}
                              </h3>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                {pod.hostName} · {pod.listenersCount} pendengar · {roomGuestCount}/{Math.min(MAX_PODCAST_GUESTS, pod.maxGuests ?? 3)} tamu
                                {pod.durationMinutes ? ` · ${formatDurationLabel(pod.durationMinutes)}` : ''}
                              </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Masuk ke room podcast ${pod.title}`}
                          onClick={enterRoom}
                          className={`min-h-[44px] px-gutter-md py-gutter-xs rounded-full flex items-center justify-center gap-1.5 shrink-0 font-label text-label-md transition-colors ${
                            isCurrentRoom
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                              : 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container hover:bg-light-primary hover:text-light-on-primary'
                          }`}
                        >
                          <span className="material-symbols-outlined material-symbols-filled text-title-md" aria-hidden="true">
                            {isCurrentRoom ? 'graphic_eq' : 'login'}
                          </span>
                          <span>{isCurrentRoom ? 'Sedang Masuk' : 'Masuk Room'}</span>
                        </button>
                      </article>
                    );
                  })
                )}
              </div>
            )}

            {renderedTab === 'jadwal' && (
              <div className="flex flex-col gap-gutter-sm">
                {jadwalList.map((pod) => (
                  <article
                    key={pod.id}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3.5 sm:p-gutter-md shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-block px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container">
                          <span className="font-label text-label-md tabular-nums">{pod.scheduleLabel}</span>
                        </span>
                        {isEloraOwnedPodcast(pod) && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm">
                            Elora Host
                          </span>
                        )}
                      </div>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {pod.title}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Host: {pod.hostName}
                        {pod.durationMinutes ? ` · Durasi ${formatDurationLabel(pod.durationMinutes)}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleRemind(pod.id)}
                      className={`w-full sm:w-auto px-gutter-md py-gutter-sm rounded-full transition-colors shrink-0 min-h-[44px] whitespace-nowrap ${
                        pod.isReminded
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <span className="font-label text-label-md">
                        {pod.isReminded ? 'Diingatkan' : 'Ingatkan'}
                      </span>
                    </button>
                  </article>
                ))}
              </div>
            )}

            {renderedTab === 'siaran-saya' && canAccessCreatorMenus && (
              <div className="flex flex-col gap-gutter-sm">
                {myList.length === 0 ? (
                  <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center">
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Kamu belum memiliki siaran. Ketuk &ldquo;Buat Siaran&rdquo; untuk menjadwalkan!
                    </p>
                  </div>
                ) : (
                  myList.map((pod) => {
                    const podPendingRequests = joinRequests.filter(
                      (r) => r.podcastId === pod.id && r.status === 'Menunggu'
                    );
                    const podApprovedGuests = joinRequests.filter(
                      (r) => r.podcastId === pod.id && r.status === 'Disetujui'
                    );
                    return (
                    <article
                      key={pod.id}
                      className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3.5 sm:p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div className="min-w-0">
                          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {pod.title}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {pod.isLive ? 'Sedang Mengudara' : 'Terjadwal'} · {pod.scheduleLabel} · {pod.hostName}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full shrink-0 font-label text-label-md whitespace-nowrap ${
                            pod.isLive
                              ? 'bg-emerald-500/15 dark:bg-emerald-400/20 text-emerald-700 dark:text-emerald-300 lunea-live-badge-glow'
                              : 'bg-success-container text-on-success-container'
                          }`}
                        >
                          {pod.isLive && (
                            <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                              <span className="lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" />
                              <span className="material-symbols-outlined text-[14px] relative lunea-live-icon-glow text-emerald-600 dark:text-emerald-300">
                                sensors
                              </span>
                            </span>
                          )}
                          <span>{pod.isLive ? 'Live' : 'Terjadwal'}</span>
                        </span>
                      </div>

                      {/* Inline Guest Join Invitations on Owner's Created Room Card */}
                      {podPendingRequests.length > 0 && (
                        <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-3 flex flex-col gap-gutter-xs">
                          <p className="font-label text-label-md text-light-primary dark:text-dark-primary">
                            {podPendingRequests.length} undangan tamu menunggu keputusanmu:
                          </p>
                          {podPendingRequests.map((req) => (
                            <div
                              key={req.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60"
                            >
                              <div className="flex items-center gap-gutter-xs min-w-0">
                                <AvatarBadge avatarId={req.avatarId} alt={req.requesterName} sizeClass="w-7 h-7" />
                                <div className="min-w-0">
                                  <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                                    {req.requesterName}
                                  </p>
                                  {req.note && (
                                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                      &ldquo;{req.note}&rdquo;
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-gutter-xs w-full sm:w-auto shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void handleAcceptGuestWithCapacity(pod, req.id)}
                                  className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-[36px] px-gutter-sm py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md whitespace-nowrap"
                                >
                                  Terima Tamu
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onRespondJoinRequest(pod.id, req.id, 'Ditolak')}
                                  className="min-h-[44px] sm:min-h-[36px] px-gutter-sm py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md whitespace-nowrap"
                                >
                                  Tolak
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {podApprovedGuests.length > 0 && (
                        <div className="flex flex-wrap items-center gap-gutter-xs">
                          {podApprovedGuests.map((guest) => (
                            <span
                              key={guest.id}
                              className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md"
                            >
                              {guest.requesterName} (Tamu Aktif)
                              <button
                                type="button"
                                aria-label={`Turunkan ${guest.requesterName}`}
                                onClick={() => void onRespondJoinRequest(pod.id, guest.id, 'Selesai')}
                                className="ml-1 underline text-label-md min-h-[28px] px-1"
                              >
                                Turunkan
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                        <button
                          type="button"
                          onClick={() => {
                            setNowPlayingId(pod.id);
                            onSelectPodcast(pod.id);
                            setIsPlaying(true);
                            void audio.setPlaybackActive(true);
                            stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className="flex-1 sm:flex-initial min-h-[44px] px-gutter-md py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md whitespace-nowrap"
                        >
                          Buka Player
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextLive = !pod.isLive;
                            if (nextLive) {
                              audio.clearVoiceTest();
                              setNowPlayingId(pod.id);
                              onSelectPodcast(pod.id);
                              setIsPlaying(true);
                              void audio.setPlaybackActive(true);
                              void audio.enableMic();
                            } else {
                              audio.disableMic();
                            }
                            void onTogglePodcastLive(pod.id, nextLive);
                          }}
                          className="flex-1 sm:flex-initial min-h-[44px] px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md whitespace-nowrap"
                        >
                          {pod.isLive ? 'Akhiri Live' : 'Mulai Live'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus siaran ${pod.title}`}
                          onClick={() => void onDeletePodcast(pod.id)}
                          className="w-11 h-11 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container/40 shrink-0"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </article>
                    );
                  })
                )}

                {/* Live Broadcast Music Player & Playlist (Moved to Siaran Saya tab) */}
                <section
                  aria-label="Pemutar Musik Siaran"
                  className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md mt-gutter-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <div className="w-9 h-9 rounded-full bg-accent-container text-on-accent-container flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          library_music
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          Pemutar Musik Siaran
                        </h2>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Playlist pribadi maupun publik untuk latar siaranmu
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQuickAddMusic((prev) => !prev)}
                      className="min-h-[36px] px-gutter-sm py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0"
                    >
                      {showQuickAddMusic ? 'Tutup' : '+ Lagu YouTube'}
                    </button>
                  </div>

                  {showQuickAddMusic && (
                    <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
                      <div className="grid grid-cols-1 gap-gutter-xs">
                        <input
                          type="text"
                          value={quickMusicTitle}
                          onChange={(e) => setQuickMusicTitle(e.target.value)}
                          placeholder="Judul lagu / musik latar..."
                          className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-1.5 text-body-sm focus:outline-none focus:border-light-primary"
                        />
                        <input
                          type="url"
                          value={quickMusicYtUrl}
                          onChange={(e) => setQuickMusicYtUrl(e.target.value)}
                          placeholder="Link YouTube (opsional)..."
                          className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-1.5 text-body-sm focus:outline-none focus:border-light-primary"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleQuickAddMusic()}
                        className="self-end min-h-[36px] px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                      >
                        Simpan ke Playlist Pribadi
                      </button>
                    </div>
                  )}

                  {activeMusicTrack && (
                    <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-3 flex flex-col gap-gutter-sm">
                      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-gutter-sm min-w-0 flex-1">
                          <ResilientImage
                            src={
                              getYouTubeThumbnailUrl(activeMusicTrack.youtubeVideoId, activeMusicTrack.youtubeUrl) ||
                              getKaraokeImage(activeMusicTrack.imageKey)
                            }
                            alt={activeMusicTrack.name}
                            fallbackIcon="music_note"
                            className="w-11 h-11 rounded-md object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                              {activeMusicTrack.name}
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                              {activeMusicTrack.songsCountLabel} ·{' '}
                              {isMusicPlaying ? 'Sedang Diputar' : 'Siap Diputar'}
                            </p>
                          </div>
                        </div>

                        {/* Transport Controls: Prev / Play-Pause / Next */}
                        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                          <button
                            type="button"
                            aria-label="Lagu sebelumnya"
                            onClick={() => handleStepMusicTrack(-1)}
                            className="w-11 h-11 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              skip_previous
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={isMusicPlaying ? 'Jeda musik siaran' : 'Putar musik siaran'}
                            onClick={() => setIsMusicPlaying((prev) => !prev)}
                            className="w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary flex items-center justify-center shadow-xs"
                          >
                            <span className="material-symbols-outlined material-symbols-filled text-title-lg" aria-hidden="true">
                              {isMusicPlaying ? 'pause' : 'play_arrow'}
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label="Lagu berikutnya"
                            onClick={() => handleStepMusicTrack(1)}
                            className="w-11 h-11 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              skip_next
                            </span>
                          </button>
                        </div>
                      </div>

                      {musicYtEmbedUrl && (
                        <div className="w-full h-40 rounded-lg overflow-hidden bg-black border border-light-outline-variant dark:border-dark-outline-variant">
                          <iframe
                            ref={musicYtIframeRef}
                            src={musicYtEmbedUrl}
                            title={`Pemutar Musik Podcast: ${activeMusicTrack.name}`}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            onLoad={() => {
                              sendMusicYouTubeCommand(effectiveMusicVolume === 0 ? 'mute' : 'unMute');
                              sendMusicYouTubeCommand('setVolume', [effectiveMusicVolume]);
                              if (isMusicPlaying) {
                                sendMusicYouTubeCommand('playVideo');
                              }
                            }}
                            className="w-full h-full border-0"
                          />
                        </div>
                      )}

                      <div className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <button
                            type="button"
                            onClick={() => setMusicMuted((prev) => !prev)}
                            className={`inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full font-label text-label-md ${
                              musicMuted || effectiveMusicVolume === 0
                                ? 'bg-warning-container text-on-warning-container'
                                : 'bg-light-secondary-container text-light-on-secondary-container'
                            }`}
                          >
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              {musicMuted || effectiveMusicVolume === 0 ? 'volume_off' : 'volume_up'}
                            </span>
                            {musicMuted ? 'Musik Dimute' : 'Volume Musik'}
                          </button>
                          <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                            {musicMuted ? '0%' : `${musicVolume}%`}
                          </span>
                        </div>

                        <input
                          type="range"
                          aria-label="Pengatur volume suara pemutar musik podcast"
                          min={0}
                          max={100}
                          value={musicMuted ? 0 : musicVolume}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setMusicVolume(val);
                            if (val > 0 && musicMuted) setMusicMuted(false);
                          }}
                          className="w-full accent-light-primary"
                        />
                      </div>
                    </div>
                  )}

                  {/* Connected Playlist Search & Filter Selector */}
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        Daftar Lagu &amp; Playlist ({filteredPodcastPlaylists.length})
                      </span>
                    </div>

                    <PlaylistSearchFilterBar
                      compact
                      searchQuery={musicSearchQuery}
                      onSearchChange={setMusicSearchQuery}
                      visibilityFilter={musicVisibilityFilter}
                      onVisibilityChange={setMusicVisibilityFilter}
                      counts={playlistCounts}
                      placeholder="Cari playlist musik pribadi/publik..."
                      ariaLabel="Cari playlist musik untuk siaran podcast"
                    />

                    {filteredPodcastPlaylists.length === 0 ? (
                      <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Tidak ada playlist musik yang cocok dengan filter pencarian.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setMusicSearchQuery('');
                            setMusicVisibilityFilter('all');
                          }}
                          className="min-h-[36px] px-gutter-md py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"
                        >
                          Reset Filter
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-gutter-xs overflow-x-auto pb-1">
                        {filteredPodcastPlaylists.map((pl) => {
                          const selected = activeMusicTrack?.id === pl.id;
                          return (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => handleSelectMusicTrack(pl.id, true)}
                              className={`shrink-0 min-h-[40px] px-gutter-md py-gutter-xs rounded-full border font-label text-label-md whitespace-nowrap transition-colors ${
                                selected
                                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary border-light-primary'
                                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                              }`}
                            >
                              {pl.youtubeVideoId ? '▶ ' : '♪ '}
                              {pl.name} · {pl.visibility === 'publik' ? 'Publik' : 'Pribadi'}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}

            {renderedTab === 'pengaturan' && canAccessCreatorMenus && (
              <div className="flex flex-col gap-gutter-md">
                {/* 1. Pengaturan Room & Tamu Siaran */}
                <section
                  aria-label="Pengaturan Room & Tamu Siaran"
                  className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <div className="w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          tune
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          Pengaturan Room &amp; Tamu
                        </h2>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Kelola judul, tema, batas tamu, undangan, &amp; izin bergabung
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(true)}
                      className="min-h-[36px] px-gutter-sm py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md shrink-0 whitespace-nowrap"
                    >
                      + Room Baru
                    </button>
                  </div>

                  {!managedOwnedRoom ? (
                    <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm items-start">
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Kamu belum memiliki room siaran milikmu sendiri. Buat room baru untuk mengatur tema, batas tamu, dan undangan siaran.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="min-h-[40px] px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md"
                      >
                        Buat Room Siaran
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-gutter-md">
                      {myList.length > 1 && (
                        <label className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                            Pilih Room yang Diatur
                          </span>
                          <select
                            aria-label="Pilih room siaran yang diatur"
                            value={managedOwnedRoom.id}
                            onChange={(e) => setManagedRoomId(e.target.value)}
                            className="w-full min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                          >
                            {myList.map((room) => (
                              <option key={room.id} value={room.id}>
                                {room.title} ({room.isLive ? 'Live' : 'Terjadwal'})
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <div className="flex flex-col gap-gutter-xs">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                            Judul Siaran
                          </span>
                          <input
                            type="text"
                            maxLength={140}
                            value={editRoomTitle}
                            onChange={(e) => setEditRoomTitle(e.target.value)}
                            placeholder="Judul room siaranmu..."
                            className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                            Tema Siaran
                          </span>
                          <input
                            type="text"
                            maxLength={60}
                            value={editRoomTheme}
                            onChange={(e) => setEditRoomTheme(e.target.value)}
                            placeholder="Tema siaran..."
                            className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                          />
                        </label>
                        <div className="flex items-center justify-between gap-gutter-xs pt-1">
                          <span className="font-body text-body-sm text-light-primary dark:text-dark-primary">
                            {roomSettingsFeedback}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleSaveOwnedRoomMeta()}
                            className="min-h-[38px] px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md whitespace-nowrap"
                          >
                            Simpan Info Room
                          </button>
                        </div>
                      </div>

                      <div className="h-px bg-light-outline-variant/70 dark:bg-dark-outline-variant/70" />

                      {/* Guest Acceptance & Max Capacity */}
                      <div className="flex flex-col gap-gutter-sm">
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <div className="min-w-0">
                            <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                              Penerimaan Tamu Siaran
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {managedOwnedRoom.allowGuestRequests !== false
                                ? 'Pendengar dapat mengajukan permintaan naik ke layar'
                                : 'Permintaan tamu baru sedang ditutup'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdatePodcastSettings(managedOwnedRoom.id, {
                                allowGuestRequests: managedOwnedRoom.allowGuestRequests === false,
                              })
                            }
                            className={`min-h-[40px] px-gutter-md py-1 rounded-full font-label text-label-md shrink-0 whitespace-nowrap ${
                              managedOwnedRoom.allowGuestRequests !== false
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-light-error-container text-light-on-error-container'
                            }`}
                          >
                            {managedOwnedRoom.allowGuestRequests !== false ? 'Aktif' : 'Ditutup'}
                          </button>
                        </div>

                        <div className="flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                              Maksimal Tamu &amp; Layar Terbagi (Maks. 5 Tamu)
                            </span>
                            <span className="font-label text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                              Maks. {1 + Math.min(MAX_PODCAST_GUESTS, managedOwnedRoom.maxGuests ?? 3)} layar
                            </span>
                          </div>
                          <div className="grid grid-cols-6 gap-gutter-xs">
                            {[0, 1, 2, 3, 4, 5].map((count) => {
                              const selected = Math.min(MAX_PODCAST_GUESTS, managedOwnedRoom.maxGuests ?? 3) === count;
                              return (
                                <button
                                  key={count}
                                  type="button"
                                  onClick={() =>
                                    void onUpdatePodcastSettings(managedOwnedRoom.id, {
                                      maxGuests: count,
                                    })
                                  }
                                  className={`min-h-[40px] rounded-lg font-label text-label-md border transition-colors ${
                                    selected
                                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary border-light-primary'
                                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                                  }`}
                                >
                                  {count === 0 ? 'Solo' : `${count}`}
                                </button>
                              );
                            })}
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {(managedOwnedRoom.maxGuests ?? 3) === 0
                              ? 'Mode solo: 1 layar penuh hanya untuk pemilik room.'
                              : `Layar terbagi otomatis sesuai jumlah tamu yang bergabung (1 Pemilik Room + hingga ${Math.min(
                                  MAX_PODCAST_GUESTS,
                                  managedOwnedRoom.maxGuests ?? 3
                                )} Tamu, maksimal 6 layar dalam 1 frame).`}
                          </p>
                        </div>

                        {/* Invite Guests */}
                        <div className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                            Undang Tamu Khusus
                          </span>
                          <div className="flex items-center gap-gutter-xs">
                            <input
                              type="text"
                              maxLength={40}
                              value={liveInviteDraft}
                              onChange={(e) => setLiveInviteDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void handleAddLiveInvite(managedOwnedRoom);
                              }}
                              placeholder="Undang tamu (@nama atau alias)..."
                              className="min-w-0 flex-1 min-h-[44px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-1.5 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                            />
                            <button
                              type="button"
                              onClick={() => void handleAddLiveInvite(managedOwnedRoom)}
                              className="min-h-[44px] px-gutter-md py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0 whitespace-nowrap"
                            >
                              Undang
                            </button>
                          </div>
                          {managedOwnedRoom.invitedGuests && managedOwnedRoom.invitedGuests.length > 0 && (
                            <div className="flex flex-wrap gap-gutter-xs pt-1">
                              {managedOwnedRoom.invitedGuests.map((guestName) => (
                                <span
                                  key={guestName}
                                  className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-md"
                                >
                                  {guestName}
                                  <button
                                    type="button"
                                    aria-label={`Hapus undangan ${guestName}`}
                                    onClick={() => void handleRemoveInvitedGuest(managedOwnedRoom, guestName)}
                                    className="ml-0.5 font-bold"
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Connected Playlist */}
                        <label className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                            Playlist Musik Latar Default
                          </span>
                          <select
                            aria-label="Playlist musik latar room"
                            value={managedOwnedRoom.linkedPlaylistId || playlists[0]?.id || ''}
                            onChange={(e) => {
                              const nextPlaylistId = e.target.value;
                              setSelectedMusicId(nextPlaylistId);
                              void onUpdatePodcastSettings(managedOwnedRoom.id, {
                                linkedPlaylistId: nextPlaylistId,
                              });
                            }}
                            className="w-full min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                          >
                            {playlists.map((pl) => (
                              <option key={pl.id} value={pl.id}>
                                {pl.name} · {pl.visibility === 'publik' ? 'Publik' : 'Pribadi'}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  )}
                </section>

                {/* 2. Uji Suara Sebelum Siaran */}
                <section aria-label="Uji Suara Sebelum Siaran">
                  <PreBroadcastSoundCheck audio={audio} />
                </section>

                {/* 3. Studio Audio & Mikrofon + Sound System */}
                <AudioSoundSystemPanel audio={audio} mode="podcast" singleColumn />

                {/* 4. Pengaturan Musik Latar & Mixing Audio */}
                <section
                  aria-label="Pengaturan Musik Latar Siaran"
                  className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        Pengaturan Audio Musik Latar
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Atur keseimbangan suara musik latar dan mikrofon pembicara
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {musicMuted ? '0%' : `${musicVolume}%`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    {[
                      { label: 'Latar 25%', val: 25 },
                      { label: 'Sedang 50%', val: 50 },
                      { label: 'Penuh 85%', val: 85 },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => {
                          setMusicMuted(false);
                          setMusicVolume(preset.val);
                        }}
                        className={`min-h-[36px] px-gutter-sm py-1 rounded-full font-label text-label-md transition-colors ${
                          !musicMuted && musicVolume === preset.val
                            ? 'bg-light-primary text-light-on-primary'
                            : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-gutter-xs cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={duckMusicOnMic}
                      onChange={(e) => setDuckMusicOnMic(e.target.checked)}
                      className="h-4 w-4 accent-light-primary"
                    />
                    <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                      Pelankan musik latar otomatis saat mikrofon aktif berbicara (Auto-Ducking)
                    </span>
                  </label>
                </section>
              </div>
            )}

            {renderedTab === 'mixer' && (
              <DigitalSoundMixerPanel audio={audio} mode="podcast" compact />
            )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Create Podcast Room & Full Settings Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Buat Room Siaran Podcast
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tentukan judul, tema, batas tamu, serta jadwal room siaran barumu.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowCreateModal(false)}
                className="w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Judul Siaran
              </span>
              <input
                type="text"
                maxLength={140}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Ruang Tenang Malam Ini"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>

            {/* Theme Selection + Studio Backdrop */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Tema Siaran
              </span>
              <div className="flex flex-wrap gap-gutter-xs">
                {PODCAST_THEME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNewTheme(preset)}
                    className={`px-gutter-sm py-1 rounded-full font-label text-label-md transition-colors ${
                      newTheme === preset
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={60}
                value={newTheme}
                onChange={(e) => setNewTheme(e.target.value)}
                placeholder="Atau tulis tema siaran khusus..."
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Nuansa Visual Studio
              </span>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {([
                  { key: 'studio', label: 'Studio Hangat' },
                  { key: 'elora', label: 'Teman Elora' },
                  { key: 'sunset', label: 'Senja Tenang' },
                ] as const).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setNewImageKey(opt.key)}
                    className={`py-2 px-gutter-sm rounded-lg font-label text-label-md border transition-colors ${
                      newImageKey === opt.key
                        ? 'bg-light-secondary-container border-light-primary text-light-on-secondary-container'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Guest Count & Split-Screen Preview (Max 5 Guests / 6 Screens) */}
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Jumlah Maksimal Tamu (Maks. 5)
                </span>
                <span className="font-label text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                  Maks. {1 + Math.min(MAX_PODCAST_GUESTS, newMaxGuests)} layar terbagi
                </span>
              </div>
              <div className="grid grid-cols-6 gap-gutter-xs">
                {[0, 1, 2, 3, 4, 5].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setNewMaxGuests(count)}
                    className={`min-h-[38px] rounded-lg font-label text-label-md border transition-colors ${
                      newMaxGuests === count
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {count === 0 ? 'Solo' : `${count}`}
                  </button>
                ))}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {newMaxGuests === 0
                  ? 'Mode solo: 1 layar penuh hanya untuk pemilik room.'
                  : `Layar panggung akan terbagi otomatis sesuai tamu yang bergabung (1 Pemilik Room + hingga ${newMaxGuests} Tamu, maks. 6 layar dalam 1 frame).`}
              </p>
            </div>

            {/* Invite Guests Section */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Mengundang Tamu (Opsional)
              </span>
              <div className="flex items-center gap-gutter-xs">
                <input
                  type="text"
                  maxLength={40}
                  value={inviteDraft}
                  onChange={(e) => setInviteDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddInviteChip();
                    }
                  }}
                  placeholder="Ketik nama atau @username tamu..."
                  className="min-w-0 flex-1 min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                />
                <button
                  type="button"
                  onClick={handleAddInviteChip}
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0 whitespace-nowrap"
                >
                  Undang
                </button>
              </div>
              {newInvitedGuests.length > 0 && (
                <div className="flex flex-wrap gap-gutter-xs pt-1">
                  {newInvitedGuests.map((guestName) => (
                    <span
                      key={guestName}
                      className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-md"
                    >
                      {guestName}
                      <button
                        type="button"
                        aria-label={`Hapus undangan ${guestName}`}
                        onClick={() =>
                          setNewInvitedGuests((prev) => prev.filter((g) => g !== guestName))
                        }
                        className="ml-0.5"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Connected Playlist Search & Selector */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Hubungkan Playlist Lagu (Pribadi / Publik)
              </span>
              <PlaylistSearchFilterBar
                compact
                searchQuery={createPlaylistSearch}
                onSearchChange={setCreatePlaylistSearch}
                visibilityFilter={createPlaylistFilter}
                onVisibilityChange={setCreatePlaylistFilter}
                counts={playlistCounts}
                placeholder="Cari playlist untuk room podcast..."
                ariaLabel="Filter playlist musik saat membuat podcast"
              />
              {filteredCreatePlaylists.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-1">
                  Tidak ada playlist yang cocok dengan kata kunci atau filter tersebut.
                </p>
              ) : (
                <select
                  aria-label="Pilih playlist lagu podcast"
                  value={
                    filteredCreatePlaylists.some((pl) => pl.id === newLinkedPlaylistId)
                      ? newLinkedPlaylistId
                      : filteredCreatePlaylists[0]?.id || ''
                  }
                  onChange={(e) => setNewLinkedPlaylistId(e.target.value)}
                  className="w-full min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                >
                  {filteredCreatePlaylists.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name} · {pl.visibility === 'publik' ? 'Publik' : 'Pribadi'} ({pl.songsCountLabel})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Guest Acceptance & Live Options */}
            <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm flex flex-col gap-gutter-xs">
              <label className="flex items-start gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAllowGuestRequests}
                  onChange={(e) => setNewAllowGuestRequests(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-light-primary"
                />
                <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  Izinkan &amp; terima tamu pengguna lain untuk meminta bergabung ke layar saat siaran berlangsung
                </span>
              </label>
              <label className="flex items-start gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={startLiveNow}
                  onChange={(e) => setStartLiveNow(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-light-primary"
                />
                <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  Langsung mulai siaran Live sekarang setelah room dibuat
                </span>
              </label>
            </div>

            {!startLiveNow && (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Jadwal Siaran
                </span>
                <input
                  type="text"
                  value={newSchedule}
                  onChange={(e) => setNewSchedule(e.target.value)}
                  placeholder="Contoh: Malam ini · 21:00 WIB"
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                />
              </label>
            )}

            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Uji suara mikrofon, sound system, dan kontrol tamu lanjutan dapat diakses kapan saja melalui menu <strong>Pengaturan</strong>.
            </p>

            <button
              type="button"
              onClick={() => void handlePublish()}
              className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              {startLiveNow ? 'Buat Room & Mulai Live' : 'Jadwalkan & Publikasikan'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
