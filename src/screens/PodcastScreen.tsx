import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getKaraokeImage, getPodcastImage } from '../data/luneaAssets';
import { AvatarBadge } from '../components/AvatarBadge';
import { AudioSoundSystemPanel, CompactAudioStatusBar } from '../components/AudioSoundSystemPanel';
import {
  PlaylistSearchFilterBar,
  filterPlaylists,
  getPlaylistCounts,
  type PlaylistVisibilityFilter,
} from '../components/PlaylistSearchFilterBar';
import { PreBroadcastSoundCheck } from '../components/PreBroadcastSoundCheck';
import { ResilientImage } from '../components/ResilientImage';
import { CalmingSoundscapeEngine, SOUNDSCAPE_PRESETS } from '../lib/soundscapeEngine';
import { useAudioSystem } from '../lib/useAudioSystem';
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl, parseYouTubeLink } from '../lib/youtube';
import type {
  KaraokePlaylist,
  PodcastBroadcast,
  PodcastJoinRequest,
  PodcastMessage,
  PodcastRoomConfig,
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
}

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
}: PodcastScreenProps) {
  const [activeTab, setActiveTab] = useState<'siaran' | 'jadwal' | 'siaran-saya'>('siaran');
  const [nowPlayingId, setNowPlayingId] = useState<string>(podcasts[0]?.id || '');
  const nowPlaying = podcasts.find((p) => p.id === nowPlayingId) || podcasts[0];
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(495);
  const [chatInput, setChatInput] = useState('');
  const [joinNote, setJoinNote] = useState('');
  const [joinSubmitting, setJoinSubmitting] = useState(false);
  const [showPreBroadcastCheck, setShowPreBroadcastCheck] = useState(false);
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

  const audio = useAudioSystem({ mode: 'podcast' });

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

  const effectiveMusicVolume =
    !audio.speakerEnabled || musicMuted
      ? 0
      : duckMusicOnMic && audio.micStatus === 'active' && audio.micLevel > 15
      ? Math.max(8, Math.round(musicVolume * 0.4))
      : musicVolume;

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
  const siaranList = podcasts.filter(
    (p) => !isOwnedRoom(p) && p.category !== 'Jadwal' && p.id !== nowPlaying?.id
  );
  const jadwalList = podcasts.filter((p) => p.category === 'Jadwal' || isOwnedRoom(p));
  const myList = podcasts.filter((p) => isOwnedRoom(p));
  const totalMyPendingCount = joinRequests.filter(
    (r) => r.status === 'Menunggu' && myList.some((m) => m.id === r.podcastId)
  ).length;
  const roomMessages = nowPlaying ? messages.filter((m) => m.podcastId === nowPlaying.id) : [];

  const isRoomOwner = Boolean(
    nowPlaying && (nowPlaying.hostId === user.uid || nowPlaying.isMine)
  );
  const roomJoinRequests = nowPlaying
    ? joinRequests.filter((r) => r.podcastId === nowPlaying.id)
    : [];
  const maxGuestsAllowed = nowPlaying?.maxGuests ?? 3;
  const approvedGuests = roomJoinRequests.filter((r) => r.status === 'Disetujui');
  const pendingJoinRequests = roomJoinRequests.filter((r) => r.status === 'Menunggu');
  const myJoinRequest = roomJoinRequests.find((r) => r.requesterId === user.uid);
  const allowJoinRequests = nowPlaying?.allowGuestRequests !== false;
  const isGuestSlotsFull =
    maxGuestsAllowed <= 0 || approvedGuests.length >= maxGuestsAllowed;
  const totalActiveScreens = 1 + approvedGuests.length;
  const splitGridClass =
    totalActiveScreens <= 1
      ? 'grid-cols-1'
      : totalActiveScreens === 2 || totalActiveScreens === 4
      ? 'grid-cols-2'
      : 'grid-cols-2 sm:grid-cols-3';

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

  const handleAddInviteChip = () => {
    const clean = inviteDraft.trim().slice(0, 40);
    if (!clean) return;
    if (!newInvitedGuests.some((g) => g.toLowerCase() === clean.toLowerCase())) {
      setNewInvitedGuests((prev) => [...prev, clean].slice(0, 8));
    }
    setInviteDraft('');
  };

  const handleAddLiveInvite = async () => {
    if (!nowPlaying) return;
    const clean = liveInviteDraft.trim().slice(0, 40);
    if (!clean) return;
    const current = nowPlaying.invitedGuests || [];
    if (!current.some((g) => g.toLowerCase() === clean.toLowerCase())) {
      await onUpdatePodcastSettings(nowPlaying.id, {
        invitedGuests: [...current, clean].slice(0, 8),
      });
    }
    setLiveInviteDraft('');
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
    const cap = podcast.maxGuests ?? 3;
    const currentApproved = joinRequests.filter(
      (r) => r.podcastId === podcast.id && r.status === 'Disetujui'
    ).length;
    if (currentApproved >= cap) {
      await onUpdatePodcastSettings(podcast.id, { maxGuests: Math.min(8, currentApproved + 1) });
    }
    await onRespondJoinRequest(podcast.id, requestId, 'Disetujui');
  };

  const handleRequestJoin = async () => {
    if (!nowPlaying || !nowPlaying.isLive || joinSubmitting) return;
    setJoinSubmitting(true);
    try {
      await onRequestJoinPodcast(nowPlaying, joinNote.trim() || undefined);
      setJoinNote('');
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
      setShowPreBroadcastCheck(false);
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
    setActiveTab('siaran-saya');
  };

  const handleSendChat = async (isHeart: boolean) => {
    if (!nowPlaying) return;
    const text = isHeart ? 'Mengirim dukungan hangat untuk siaran ini' : chatInput.trim();
    if (!text) return;
    setChatInput('');
    await onSendLiveMessage(nowPlaying.id, text, isHeart);
  };

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div className="w-full flex flex-col">
      {/* Top Header */}
      <header className="flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            aria-label="Kembali ke Beranda"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Podcast Lunea
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors min-h-[40px]"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            podcasts
          </span>
          <span className="font-label text-label-md whitespace-nowrap">Buat Siaran</span>
        </button>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Column: Featured Live Player + Obrolan Langsung */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {/* Featured Live Card with Dynamic Split-Screen Stage */}
            {nowPlaying && (
              <section
                aria-label="Sedang Diputar"
                className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col"
              >
                <div className="relative min-h-[240px] sm:min-h-[290px] bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden flex flex-col">
                  <ResilientImage
                    src={getPodcastImage(nowPlaying.imageKey)}
                    alt="Studio podcast hangat dengan mikrofon dan headphone"
                    fallbackIcon="podcasts"
                    className="absolute inset-0 w-full h-full object-cover opacity-35"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-gutter-xs p-3">
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary shadow-sm">
                        <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-accent-container animate-pulse' : 'bg-accent-container'}`} />
                        <span className="font-label text-label-md">
                          {nowPlaying.isLive ? 'Sedang Mengudara' : 'Siaran Terjadwal'}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest/90 text-light-on-surface shadow-sm font-label text-label-md">
                        <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                          splitscreen
                        </span>
                        {totalActiveScreens} Layar Aktif · {approvedGuests.length}/{maxGuestsAllowed} Tamu
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest/90 text-light-on-surface shadow-sm shrink-0">
                      <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                        headphones
                      </span>
                      <span className="font-label text-label-md tabular-nums">
                        {nowPlaying.listenersCount + approvedGuests.length}
                      </span>
                    </span>
                  </div>

                  {/* Dynamic Split-Screen Grid matching Host + Joined Guests */}
                  <div className={`relative z-10 flex-1 grid ${splitGridClass} gap-2 px-3 pb-3`}>
                    {/* Screen 1: Host */}
                    <div className="rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-xs border border-light-outline-variant dark:border-dark-outline-variant p-3 flex flex-col items-center justify-center gap-1.5 text-center min-h-[128px]">
                      <AvatarBadge
                        avatarId={isRoomOwner ? user.avatarId : 'cat'}
                        alt={nowPlaying.hostName}
                        sizeClass="w-12 h-12"
                      />
                      <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate max-w-full">
                        {nowPlaying.hostName}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                          Pemilik Room
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-label text-label-md ${
                            isRoomOwner && audio.micStatus === 'active'
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                            {!isRoomOwner || audio.micStatus === 'active' ? 'mic' : 'mic_off'}
                          </span>
                          {!isRoomOwner ? 'Host' : audio.micStatus === 'active' ? 'Live Mic' : 'Mic Off'}
                        </span>
                      </div>
                    </div>

                    {/* Split Screens 2..N: Each Joined Guest */}
                    {approvedGuests.map((guest, idx) => (
                      <div
                        key={guest.id}
                        className="relative rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-xs border border-light-primary/50 dark:border-dark-primary/50 p-3 flex flex-col items-center justify-center gap-1.5 text-center min-h-[128px]"
                      >
                        {isRoomOwner && (
                          <button
                            type="button"
                            aria-label={`Turunkan ${guest.requesterName} dari layar`}
                            onClick={() => void onRespondJoinRequest(nowPlaying.id, guest.id, 'Selesai')}
                            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center"
                          >
                            <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                              close
                            </span>
                          </button>
                        )}
                        <AvatarBadge
                          avatarId={guest.avatarId}
                          alt={guest.requesterName}
                          sizeClass="w-12 h-12"
                        />
                        <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate max-w-full">
                          {guest.requesterName}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                            Tamu #{idx + 1}
                          </span>
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-light-secondary-container/70 text-light-on-secondary-container font-label text-label-md">
                            <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                              {guest.requesterId === user.uid && audio.micStatus !== 'active' ? 'mic_off' : 'mic'}
                            </span>
                            Di Layar
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-gutter-lg flex flex-col gap-gutter-md">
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

                  {/* Quick Mic, Sound System & Pre-Broadcast Voice Check */}
                  <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                    <CompactAudioStatusBar audio={audio} />
                    {nowPlaying.isLive && (
                      <button
                        type="button"
                        onClick={() => setShowPreBroadcastCheck((prev) => !prev)}
                        className={`min-h-[34px] inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label text-label-md border transition-colors ${
                          showPreBroadcastCheck
                            ? 'bg-light-primary text-light-on-primary border-light-primary'
                            : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          settings_voice
                        </span>
                        {showPreBroadcastCheck ? 'Tutup Uji Suara' : 'Uji Suara'}
                      </button>
                    )}
                  </div>

                  {/* Live Broadcast Host Quick Accept Guest & Room Controls */}
                  {isRoomOwner && (
                    <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                        <div className="flex items-center gap-gutter-xs">
                          <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                            person_add
                          </span>
                          <span className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                            Kontrol Tamu Siaran Berlangsung
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-gutter-xs">
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdatePodcastSettings(nowPlaying.id, {
                                allowGuestRequests: !allowJoinRequests,
                              })
                            }
                            className={`px-gutter-sm py-1 rounded-full font-label text-label-md ${
                              allowJoinRequests
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-light-error-container text-light-on-error-container'
                            }`}
                          >
                            {allowJoinRequests ? 'Menerima Tamu: Aktif' : 'Penerimaan Tamu Ditutup'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdatePodcastSettings(nowPlaying.id, {
                                maxGuests: maxGuestsAllowed >= 8 ? 1 : maxGuestsAllowed + 1,
                              })
                            }
                            className="px-gutter-sm py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
                          >
                            Slot: {approvedGuests.length}/{maxGuestsAllowed} (+1)
                          </button>
                          {!nowPlaying.isLive && (
                            <button
                              type="button"
                              onClick={() => {
                                audio.clearVoiceTest();
                                setShowPreBroadcastCheck(false);
                                setIsPlaying(true);
                                void audio.setPlaybackActive(true);
                                void audio.enableMic();
                                void onTogglePodcastLive(nowPlaying.id, true);
                              }}
                              className="px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                            >
                              Mulai Live
                            </button>
                          )}
                        </div>
                      </div>

                      {nowPlaying.isLive && pendingJoinRequests.length > 0 && (
                        <div className="flex flex-col gap-gutter-xs">
                          {pendingJoinRequests.map((req) => (
                            <div
                              key={req.id}
                              className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-primary/40 p-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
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
                              <div className="flex items-center gap-gutter-xs shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void handleAcceptGuestWithCapacity(nowPlaying, req.id)}
                                  className="min-h-[34px] inline-flex items-center gap-1 px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md shadow-xs"
                                >
                                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                    how_to_reg
                                  </span>
                                  Terima Tamu
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onRespondJoinRequest(nowPlaying.id, req.id, 'Ditolak')}
                                  className="min-h-[34px] px-gutter-md py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
                                >
                                  Tolak
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Invite additional guest while room is running */}
                      <div className="flex items-center gap-gutter-xs">
                        <input
                          type="text"
                          maxLength={40}
                          value={liveInviteDraft}
                          onChange={(e) => setLiveInviteDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void handleAddLiveInvite();
                          }}
                          placeholder="Undang tamu baru (@nama atau alias)..."
                          className="flex-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-1.5 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                        />
                        <button
                          type="button"
                          onClick={() => void handleAddLiveInvite()}
                          className="min-h-[34px] px-gutter-md py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0"
                        >
                          Undang Tamu
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {mm}:{ss}
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                      <div
                        className="h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all"
                        style={{ width: `${Math.min(100, Math.round((elapsedSec / 1440) * 100))}%` }}
                      />
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      24:00
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Live Broadcast Music Player (Connected to Owner's Personal Playlist + Volume Control) */}
            <section
              aria-label="Pemutar Musik Siaran"
              className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <div className="w-9 h-9 rounded-full bg-accent-container text-on-accent-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      library_music
                    </span>
                  </div>
                  <div>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Pemutar Musik Siaran (Playlist Musik)
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Cari &amp; pilih dari playlist pribadi maupun publik untuk diputar saat siaran berlangsung
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuickAddMusic((prev) => !prev)}
                  className="px-gutter-sm py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0"
                >
                  {showQuickAddMusic ? 'Tutup' : '+ Lagu YouTube'}
                </button>
              </div>

              {showQuickAddMusic && (
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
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
                    className="self-end min-h-[34px] px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    Simpan ke Playlist Pribadi
                  </button>
                </div>
              )}

              {activeMusicTrack && (
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-md">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <ResilientImage
                        src={
                          getYouTubeThumbnailUrl(activeMusicTrack.youtubeVideoId, activeMusicTrack.youtubeUrl) ||
                          getKaraokeImage(activeMusicTrack.imageKey)
                        }
                        alt={activeMusicTrack.name}
                        fallbackIcon="music_note"
                        className="w-12 h-12 rounded-md object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {activeMusicTrack.name}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {activeMusicTrack.songsCountLabel} ·{' '}
                          {isMusicPlaying ? 'Sedang Diputar di Siaran' : 'Siap Diputar'}
                        </p>
                      </div>
                    </div>

                    {/* Transport Controls: Prev / Play-Pause / Next */}
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <button
                        type="button"
                        aria-label="Lagu sebelumnya"
                        onClick={() => handleStepMusicTrack(-1)}
                        className="w-9 h-9 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          skip_previous
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={isMusicPlaying ? 'Jeda musik siaran' : 'Putar musik siaran'}
                        onClick={() => setIsMusicPlaying((prev) => !prev)}
                        className="w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary flex items-center justify-center shadow-xs"
                      >
                        <span className="material-symbols-outlined material-symbols-filled text-title-lg" aria-hidden="true">
                          {isMusicPlaying ? 'pause' : 'play_arrow'}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label="Lagu berikutnya"
                        onClick={() => handleStepMusicTrack(1)}
                        className="w-9 h-9 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          skip_next
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* YouTube Embed when selected track is a YouTube link */}
                  {musicYtEmbedUrl && (
                    <div className="w-full h-44 rounded-lg overflow-hidden bg-black border border-light-outline-variant dark:border-dark-outline-variant">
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

                  {/* Dedicated Music Player Volume Control */}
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
                        {duckMusicOnMic && audio.micStatus === 'active' && audio.micLevel > 15
                          ? ' (Auto-Ducking)'
                          : ''}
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

                    <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                      <div className="flex items-center gap-1">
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
                            className={`px-2 py-0.5 rounded-full font-label text-label-md ${
                              !musicMuted && musicVolume === preset.val
                                ? 'bg-light-primary text-light-on-primary'
                                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={duckMusicOnMic}
                          onChange={(e) => setDuckMusicOnMic(e.target.checked)}
                          className="h-3.5 w-3.5 accent-light-primary"
                        />
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Pelankan otomatis saat bicara
                        </span>
                      </label>
                    </div>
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

            {/* Pre-Broadcast Voice Test & Listening Studio (Automatically shown before going Live, or toggled anytime) */}
            {((nowPlaying && !nowPlaying.isLive) || showPreBroadcastCheck) && (
              <section aria-label="Uji Suara Sebelum Siaran">
                <PreBroadcastSoundCheck audio={audio} />
              </section>
            )}

            {/* Studio Audio & Microphone Panel */}
            <AudioSoundSystemPanel audio={audio} mode="podcast" />

            {/* Live Chat Room */}
            <section
              aria-label="Obrolan Langsung"
              className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-gutter-xs">
                  <span className="w-2 h-2 rounded-full bg-success" />
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Obrolan Langsung
                  </h2>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  <span className="font-label text-label-md tabular-nums">32 aktif</span>
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm max-h-60 overflow-y-auto">
                {roomMessages.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
                    Belum ada pesan di siaran ini. Jadilah yang pertama menyapa!
                  </p>
                ) : (
                  roomMessages.map((m) => (
                    <div key={m.id} className="flex items-start gap-gutter-sm">
                      <AvatarBadge avatarId={m.avatarId} alt={m.authorName} sizeClass="w-7 h-7 mt-0.5" />
                      <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm flex-1">
                        <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                          {m.authorName}
                        </span>
                        <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          {m.text}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center gap-gutter-sm pt-gutter-xs">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSendChat(false);
                  }}
                  placeholder="Tulis komentar di siaran..."
                  className="flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Kirim reaksi hati"
                  onClick={() => void handleSendChat(true)}
                  className="w-10 h-10 rounded-full bg-accent-container text-on-accent-container flex items-center justify-center shrink-0 hover:bg-light-secondary-container transition-colors"
                >
                  <span className="material-symbols-outlined material-symbols-filled text-title-md" aria-hidden="true">
                    favorite
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Kirim pesan obrolan langsung"
                  onClick={() => void handleSendChat(false)}
                  className="w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0 hover:bg-light-primary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    send
                  </span>
                </button>
              </div>
            </section>

            {/* Listener Guest Stage & Join Request Panel */}
            {nowPlaying && (
              <section
                aria-label="Pendengar & Tamu Siaran"
                className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                      record_voice_over
                    </span>
                    <div>
                      <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        Panggung Pembicara &amp; Pendengar
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {nowPlaying.listenersCount + approvedGuests.length} pendengar di room · {approvedGuests.length} tamu bergabung
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-gutter-sm py-0.5 rounded-full font-label text-label-md ${
                      nowPlaying.isLive
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {nowPlaying.isLive ? 'Siaran Live' : 'Offline'}
                  </span>
                </div>

                {/* Current Stage: Host + Approved Guests */}
                <div className="flex flex-wrap gap-gutter-xs">
                  <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container/70 dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      mic
                    </span>
                    <span className="font-label text-label-md">
                      {nowPlaying.hostName} (Pemilik Room)
                    </span>
                  </div>

                  {approvedGuests.map((guest) => (
                    <div
                      key={guest.id}
                      className="inline-flex items-center gap-gutter-xs pl-1.5 pr-gutter-sm py-1 rounded-full bg-success-container text-on-success-container"
                    >
                      <AvatarBadge avatarId={guest.avatarId} alt={guest.requesterName} sizeClass="w-6 h-6" />
                      <span className="font-label text-label-md">
                        {guest.requesterName} · Tamu
                      </span>
                      {isRoomOwner && (
                        <button
                          type="button"
                          aria-label={`Turunkan ${guest.requesterName} dari siaran`}
                          onClick={() => void onRespondJoinRequest(nowPlaying.id, guest.id, 'Selesai')}
                          className="ml-1 w-5 h-5 rounded-full bg-black/10 hover:bg-black/20 flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                            close
                          </span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Listener View: Request to Join Live Podcast */}
                {!isRoomOwner && (
                  <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                    {!nowPlaying.isLive ? (
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Permintaan bergabung sebagai tamu hanya tersedia saat room podcast sedang berlangsung secara Live.
                      </p>
                    ) : myJoinRequest?.status === 'Menunggu' ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                        <div className="flex items-start gap-gutter-sm">
                          <span className="material-symbols-outlined text-title-lg text-accent mt-0.5" aria-hidden="true">
                            hourglass_top
                          </span>
                          <div>
                            <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                              Menunggu Persetujuan Pemilik Room
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Permintaanmu sebagai <strong>{myJoinRequest.requesterName}</strong> sudah dikirim ke {nowPlaying.hostName}.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void onCancelJoinRequest(nowPlaying.id, myJoinRequest.id)}
                          className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md shrink-0 min-h-[38px]"
                        >
                          Batalkan
                        </button>
                      </div>
                    ) : myJoinRequest?.status === 'Disetujui' ? (
                      <div className="flex flex-col gap-gutter-sm">
                        <div className="flex items-start gap-gutter-sm">
                          <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary mt-0.5" aria-hidden="true">
                            check_circle
                          </span>
                          <div>
                            <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                              Kamu Disetujui Bergabung!
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Pemilik room menyetujui kamu naik ke siaran ({totalActiveScreens} layar aktif). Aktifkan mikrofonmu untuk ikut berbicara.
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-gutter-xs">
                          <button
                            type="button"
                            onClick={() => {
                              if (audio.micStatus === 'active') audio.disableMic();
                              else void audio.enableMic();
                            }}
                            className={`min-h-[40px] inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${
                              audio.micStatus === 'active'
                                ? 'bg-light-primary text-light-on-primary'
                                : 'bg-light-secondary-container text-light-on-secondary-container'
                            }`}
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              {audio.micStatus === 'active' ? 'mic' : 'mic_off'}
                            </span>
                            {audio.micStatus === 'active' ? 'Mikrofon Tamu Aktif' : 'Aktifkan Mikrofon Tamu'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              audio.disableMic();
                              void onCancelJoinRequest(nowPlaying.id, myJoinRequest.id);
                            }}
                            className="min-h-[40px] px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
                          >
                            Keluar dari Panggung
                          </button>
                        </div>
                      </div>
                    ) : !allowJoinRequests && !isCurrentUserInvited ? (
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Pemilik room sedang menutup permintaan tamu baru untuk siaran ini.
                      </p>
                    ) : isGuestSlotsFull ? (
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Kapasitas tamu layar terbagi sedang penuh ({approvedGuests.length}/{maxGuestsAllowed} tamu bergabung).
                      </p>
                    ) : (
                      <>
                        {isCurrentUserInvited && (
                          <div className="rounded-md bg-accent-container/60 text-on-accent-container px-gutter-md py-gutter-xs font-label text-label-md">
                            Kamu termasuk daftar tamu yang diundang oleh {nowPlaying.hostName}!
                          </div>
                        )}
                        {myJoinRequest?.status === 'Ditolak' && (
                          <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                            Permintaan bergabung sebelumnya belum dapat disetujui oleh pemilik room saat ini.
                          </p>
                        )}
                        <div className="flex flex-col gap-gutter-xs">
                          <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                            Ingin ikut berbicara di podcast ini?
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Kirim permintaan bergabung sebagai <strong>{user.podcastAlias?.trim() || user.displayName}</strong> ({approvedGuests.length}/{maxGuestsAllowed} slot tamu terisi).
                          </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-gutter-xs">
                          <input
                            type="text"
                            maxLength={120}
                            value={joinNote}
                            onChange={(e) => setJoinNote(e.target.value)}
                            placeholder="Topik singkat atau sapaan (opsional)..."
                            className="flex-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                          />
                          <button
                            type="button"
                            disabled={joinSubmitting}
                            onClick={() => void handleRequestJoin()}
                            className="min-h-[42px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shadow-sm hover:bg-light-primary-container disabled:opacity-60 shrink-0"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              front_hand
                            </span>
                            {joinSubmitting ? 'Mengirim...' : 'Minta Bergabung'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Host View: Incoming Guest Invitations & Requests Queue */}
                {isRoomOwner && (
                  <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div>
                        <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                          Undangan &amp; Permintaan Tamu Masuk
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Terima atau tolak pengguna lain yang ingin bergabung ke room podcast kamu.
                        </p>
                      </div>
                      <span className="px-gutter-sm py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-md tabular-nums">
                        {pendingJoinRequests.length} menunggu
                      </span>
                    </div>

                    {!nowPlaying.isLive && (
                      <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Room ini masih terjadwal. Mulai siaran Live agar pendengar lain dapat mengirim undangan bergabung.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            audio.clearVoiceTest();
                            setShowPreBroadcastCheck(false);
                            setIsPlaying(true);
                            void audio.setPlaybackActive(true);
                            void audio.enableMic();
                            void onTogglePodcastLive(nowPlaying.id, true);
                          }}
                          className="min-h-[36px] px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md shrink-0"
                        >
                          Mulai Live Sekarang
                        </button>
                      </div>
                    )}

                    {pendingJoinRequests.length === 0 ? (
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Belum ada undangan atau permintaan bergabung dari pendengar saat ini.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-gutter-xs">
                        {pendingJoinRequests.map((req) => (
                          <div
                            key={req.id}
                            className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                          >
                            <div className="flex items-start gap-gutter-sm min-w-0">
                              <AvatarBadge avatarId={req.avatarId} alt={req.requesterName} sizeClass="w-9 h-9 mt-0.5" />
                              <div className="min-w-0">
                                <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                                  {req.requesterName}
                                </p>
                                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                  {req.note ? `"${req.note}" · ${req.createdAtLabel}` : `Mengajukan bergabung pukul ${req.createdAtLabel}`}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-gutter-xs shrink-0 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => void handleAcceptGuestWithCapacity(nowPlaying, req.id)}
                                className="min-h-[36px] px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                              >
                                Terima Tamu
                              </button>
                              <button
                                type="button"
                                onClick={() => void onRespondJoinRequest(nowPlaying.id, req.id, 'Ditolak')}
                                className="min-h-[36px] px-gutter-md py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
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
              </section>
            )}
          </div>

          {/* Right Column: Podcast Tabs */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <div role="tablist" aria-label="Kategori Podcast" className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container">
              {([
                { id: 'siaran', label: 'Siaran' },
                { id: 'jadwal', label: 'Jadwal' },
                {
                  id: 'siaran-saya',
                  label: totalMyPendingCount > 0 ? `Siaran Saya (${totalMyPendingCount})` : 'Siaran Saya',
                },
              ] as const).map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[40px] py-gutter-sm px-gutter-sm rounded-full text-center transition-colors ${
                      selected
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <span className="font-label text-label-md whitespace-nowrap">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'siaran' && (
              <div className="flex flex-col gap-gutter-sm">
                {siaranList.map((pod) => (
                  <article
                    key={pod.id}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <ResilientImage
                        src={getPodcastImage(pod.imageKey)}
                        alt={pod.title}
                        fallbackIcon="podcasts"
                        className="w-12 h-12 rounded-md object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {pod.title}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {pod.hostName} · {pod.durationLabel} · {pod.listenersCount} pendengar
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Dengar siaran ${pod.title}`}
                      onClick={() => {
                        setNowPlayingId(pod.id);
                        onSelectPodcast(pod.id);
                        setIsPlaying(true);
                        setElapsedSec(0);
                        void audio.setPlaybackActive(true);
                      }}
                      className="w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0 hover:bg-light-primary hover:text-light-on-primary transition-colors"
                    >
                      <span className="material-symbols-outlined material-symbols-filled text-title-lg" aria-hidden="true">
                        play_arrow
                      </span>
                    </button>
                  </article>
                ))}
              </div>
            )}

            {activeTab === 'jadwal' && (
              <div className="flex flex-col gap-gutter-sm">
                {jadwalList.map((pod) => (
                  <article
                    key={pod.id}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <span className="inline-block self-start px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container">
                        <span className="font-label text-label-md tabular-nums">{pod.scheduleLabel}</span>
                      </span>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {pod.title}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Host: {pod.hostName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleRemind(pod.id)}
                      className={`px-gutter-md py-gutter-sm rounded-full transition-colors shrink-0 min-h-[40px] ${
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

            {activeTab === 'siaran-saya' && (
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
                      className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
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
                          className={`px-gutter-sm py-gutter-xs rounded-full shrink-0 font-label text-label-md ${
                            pod.isLive
                              ? 'bg-accent-container text-on-accent-container'
                              : 'bg-success-container text-on-success-container'
                          }`}
                        >
                          {pod.isLive ? 'Live' : 'Terjadwal'}
                        </span>
                      </div>

                      {/* Inline Guest Join Invitations on Owner's Created Room Card */}
                      {podPendingRequests.length > 0 && (
                        <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
                          <p className="font-label text-label-md text-light-primary dark:text-dark-primary">
                            {podPendingRequests.length} undangan tamu menunggu keputusanmu:
                          </p>
                          {podPendingRequests.map((req) => (
                            <div
                              key={req.id}
                              className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60"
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
                              <div className="flex items-center gap-gutter-xs shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void handleAcceptGuestWithCapacity(pod, req.id)}
                                  className="min-h-[32px] px-gutter-sm py-0.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md"
                                >
                                  Terima Tamu
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onRespondJoinRequest(pod.id, req.id, 'Ditolak')}
                                  className="min-h-[32px] px-gutter-sm py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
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
                              className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md"
                            >
                              {guest.requesterName} (Tamu Aktif)
                              <button
                                type="button"
                                aria-label={`Turunkan ${guest.requesterName}`}
                                onClick={() => void onRespondJoinRequest(pod.id, guest.id, 'Selesai')}
                                className="ml-0.5 underline text-label-md"
                              >
                                Turunkan
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                        <button
                          type="button"
                          onClick={() => {
                            setNowPlayingId(pod.id);
                            onSelectPodcast(pod.id);
                            setIsPlaying(true);
                            void audio.setPlaybackActive(true);
                          }}
                          className="px-gutter-md py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md min-h-[34px]"
                        >
                          Buka Player
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextLive = !pod.isLive;
                            if (nextLive) {
                              audio.clearVoiceTest();
                              setShowPreBroadcastCheck(false);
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
                          className="px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md min-h-[34px]"
                        >
                          {pod.isLive ? 'Akhiri Live' : 'Mulai Live'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus siaran ${pod.title}`}
                          onClick={() => void onDeletePodcast(pod.id)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container/40"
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
              </div>
            )}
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
                  Pengaturan Room Siaran Podcast
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Atur tema, judul, tamu undangan, serta jumlah tamu &amp; pembagian layar sebelum mulai.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center shrink-0"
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

            {/* Max Guest Count & Split-Screen Preview */}
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Jumlah Maksimal Tamu Bergabung
                </span>
                <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                  Maks. {1 + newMaxGuests} layar terbagi
                </span>
              </div>
              <div className="grid grid-cols-6 gap-gutter-xs">
                {[0, 1, 2, 3, 4, 6].map((count) => (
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
                  : `Layar panggung akan terbagi otomatis (1 Pemilik Room + hingga ${newMaxGuests} Tamu bergabung).`}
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
                  className="flex-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                />
                <button
                  type="button"
                  onClick={handleAddInviteChip}
                  className="min-h-[36px] px-gutter-md rounded-md bg-light-secondary-container text-light-on-secondary-container font-label text-label-md"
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

            {/* Pre-Broadcast Audio & Voice Check right inside Room Setup Modal */}
            <PreBroadcastSoundCheck
              audio={audio}
              compact
              title="Uji Test Suara Sebelum Siaran"
              subtitle="Rekam & dengarkan suaramu atau cek speaker sebelum membuka room siaran."
            />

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
