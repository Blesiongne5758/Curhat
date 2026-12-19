import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioSoundSystemPanel, CompactAudioStatusBar } from '../components/AudioSoundSystemPanel';
import { AvatarBadge } from '../components/AvatarBadge';
import { DigitalSoundMixerPanel } from '../components/DigitalSoundMixerPanel';
import {
  PlaylistSearchFilterBar,
  filterPlaylists,
  getPlaylistCounts,
  type PlaylistVisibilityFilter,
} from '../components/PlaylistSearchFilterBar';
import { ResilientImage } from '../components/ResilientImage';
import { getKaraokeImage } from '../data/luneaAssets';
import {
  computeKaraokeLiveScore,
  type KaraokeLiveScoreResult,
} from '../lib/karaokeScoring';
import {
  CalmingSoundscapeEngine,
  SOUNDSCAPE_PRESETS,
  type SoundscapePresetId,
} from '../lib/soundscapeEngine';
import { useAudioSystem } from '../lib/useAudioSystem';
import { useWakeLock } from '../lib/useWakeLock';
import { useWebRtcDuet, type DuetTrackSyncPayload } from '../lib/useWebRtcDuet';
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl, parseYouTubeLink } from '../lib/youtube';
import type {
  KaraokeDuetRequest,
  KaraokePlaylist,
  KaraokeRoom,
  KaraokeTake,
  RoomPresenceMember,
  RoomPresenceSnapshot,
  ScreenId,
  UserProfile,
} from '../types/lunea';

interface KaraokeScreenProps {
  user: UserProfile;
  userUid: string;
  playlists: KaraokePlaylist[];
  initialPlaylistId?: string | null;
  karaokeRooms: KaraokeRoom[];
  activeRoomId: string | null;
  duetRequests: KaraokeDuetRequest[];
  onSelectRoom: (roomId: string | null) => void;
  onSaveRoom: (config: {
    roomId?: string;
    title: string;
    songTitle: string;
    playlistId?: string;
    privacyMode: 'public' | 'private';
    allowDuetRequests: boolean;
    invitedPartnerName?: string;
  }) => Promise<string>;
  onDeleteRoom: (roomId: string) => Promise<void>;
  onRequestDuet: (room: KaraokeRoom, note?: string) => Promise<void>;
  onRespondDuetRequest: (
    roomId: string,
    requestId: string,
    status: 'Disetujui' | 'Ditolak' | 'Selesai'
  ) => Promise<void>;
  onCancelDuetRequest: (roomId: string, requestId: string) => Promise<void>;
  onNavigate: (screen: ScreenId) => void;
  onAddPlaylist: (
    name: string,
    songsCountLabel: string,
    options?: { visibility?: 'saya' | 'publik'; youtubeUrl?: string; youtubeVideoId?: string }
  ) => Promise<void>;
  onTogglePlaylistVisibility: (playlistId: string, nextVis: 'saya' | 'publik') => Promise<void>;
  onDeletePlaylist: (playlistId: string) => Promise<void>;
}

type KaraokeMenuTabId = 'room' | 'mixer' | 'pengaturan' | 'musik' | 'live';

function formatTime(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function KaraokeScreen({
  user,
  userUid,
  playlists,
  initialPlaylistId,
  karaokeRooms,
  activeRoomId,
  duetRequests,
  onSelectRoom,
  onSaveRoom,
  onDeleteRoom,
  onRequestDuet,
  onRespondDuetRequest,
  onCancelDuetRequest,
  onNavigate,
  onAddPlaylist,
  onTogglePlaylistVisibility,
  onDeletePlaylist,
}: KaraokeScreenProps) {
  useWakeLock(true);
  const karaokeDisplayName = user.karaokeAlias?.trim() || user.displayName;

  const [selectedPlaylist, setSelectedPlaylist] = useState<KaraokePlaylist>(
    () => (initialPlaylistId ? playlists.find((p) => p.id === initialPlaylistId) : undefined) || playlists[0]
  );
  const activePlaylist = playlists.find((p) => p.id === selectedPlaylist?.id) || playlists[0];
  const [isPlayingStage, setIsPlayingStage] = useState(false);
  const [stageSeconds, setStageSeconds] = useState(84);
  const [playlistTab, setPlaylistTab] = useState<PlaylistVisibilityFilter>('all');
  const [playlistSearchQuery, setPlaylistSearchQuery] = useState('');

  // Room & 1-on-1 Duet configuration state
  const myHostedRoom = useMemo(
    () => karaokeRooms.find((r) => r.hostId === userUid || r.isMine) || null,
    [karaokeRooms, userUid]
  );
  const activeRoom = useMemo(() => {
    if (activeRoomId) {
      return karaokeRooms.find((r) => r.id === activeRoomId) || myHostedRoom;
    }
    return myHostedRoom;
  }, [activeRoomId, karaokeRooms, myHostedRoom]);

  const isRoomHost = !activeRoom || activeRoom.hostId === userUid || Boolean(activeRoom.isMine);

  const [roomTitleInput, setRoomTitleInput] = useState(
    () => myHostedRoom?.title || `Room Duet ${karaokeDisplayName}`
  );
  const [privacyMode, setPrivacyMode] = useState<'public' | 'private'>(
    () => myHostedRoom?.privacyMode || 'public'
  );
  const [allowDuetRequests, setAllowDuetRequests] = useState<boolean>(
    () => myHostedRoom?.allowDuetRequests ?? true
  );
  const [invitedPartnerInput, setInvitedPartnerInput] = useState(
    () => myHostedRoom?.invitedPartnerName || ''
  );
  const [duetNoteInput, setDuetNoteInput] = useState('');
  const [roomSaving, setRoomSaving] = useState(false);
  const [roomFeedback, setRoomFeedback] = useState<string | null>(null);

  // Sync local form fields when myHostedRoom updates
  useEffect(() => {
    if (!myHostedRoom) return;
    setRoomTitleInput(myHostedRoom.title);
    setPrivacyMode(myHostedRoom.privacyMode);
    setAllowDuetRequests(myHostedRoom.allowDuetRequests);
    setInvitedPartnerInput(myHostedRoom.invitedPartnerName || '');
  }, [myHostedRoom?.id]);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [takes, setTakes] = useState<KaraokeTake[]>([
    { id: 'take-1', title: 'Take #1 · Lagu Hits Indonesia', durationLabel: '01:24' },
  ]);
  const [playingTakeId, setPlayingTakeId] = useState<string | null>(null);
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);

  // Live Score tracking state (Single & Duet)
  const [ytIsPlaying, setYtIsPlaying] = useState(false);
  const [singingElapsedSec, setSingingElapsedSec] = useState(0);
  const [liveRunningScore, setLiveRunningScore] = useState<KaraokeLiveScoreResult | null>(null);
  const [finalScoreResult, setFinalScoreResult] = useState<KaraokeLiveScoreResult | null>(null);
  const [lastCompletedScore, setLastCompletedScore] = useState<KaraokeLiveScoreResult | null>(null);
  const [animatedScoreDisplay, setAnimatedScoreDisplay] = useState(0);
  const sessionMetricsRef = useRef<{
    hostSamples: number[];
    partnerSamples: number[];
    hostMicWasActive: boolean;
    partnerConnected: boolean;
    overlapTicks: number;
    elapsedMs: number;
  }>({
    hostSamples: [],
    partnerSamples: [],
    hostMicWasActive: false,
    partnerConnected: false,
    overlapTicks: 0,
    elapsedMs: 0,
  });
  const lastFinishedAtRef = useRef<number>(0);

  // Modals & categorized menu tabs
  const [activeMenuTab, setActiveMenuTab] = useState<KaraokeMenuTabId | null>(null);
  const [closingMenuTab, setClosingMenuTab] = useState<KaraokeMenuTabId | null>(null);
  const [menuExpanded, setMenuExpanded] = useState(false);
  const closeMenuTabTimerRef = useRef<number | null>(null);
  const openMenuRafRef = useRef<number | null>(null);
  const renderedMenuTab = activeMenuTab ?? closingMenuTab;
  const rightPanelRef = useRef<HTMLDivElement | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistCount, setNewPlaylistCount] = useState('');
  const [newPlaylistYtUrl, setNewPlaylistYtUrl] = useState('');
  const [newPlaylistVisibility, setNewPlaylistVisibility] = useState<'saya' | 'publik'>('saya');
  const [showLyrics, setShowLyrics] = useState(true);

  const selectMenuTab = useCallback(
    (nextTab: KaraokeMenuTabId | null) => {
      if (closeMenuTabTimerRef.current !== null) {
        window.clearTimeout(closeMenuTabTimerRef.current);
        closeMenuTabTimerRef.current = null;
      }
      if (openMenuRafRef.current !== null) {
        window.cancelAnimationFrame(openMenuRafRef.current);
        openMenuRafRef.current = null;
      }
      if (nextTab === null) {
        if (activeMenuTab !== null) {
          setClosingMenuTab(activeMenuTab);
          setMenuExpanded(false);
          closeMenuTabTimerRef.current = window.setTimeout(() => {
            setClosingMenuTab(null);
            closeMenuTabTimerRef.current = null;
          }, 340);
        } else {
          setMenuExpanded(false);
        }
        setActiveMenuTab(null);
        return;
      }
      const wasClosed = activeMenuTab === null && closingMenuTab === null;
      setClosingMenuTab(null);
      setActiveMenuTab(nextTab);
      if (wasClosed) {
        setMenuExpanded(false);
        openMenuRafRef.current = window.requestAnimationFrame(() => {
          openMenuRafRef.current = window.requestAnimationFrame(() => {
            setMenuExpanded(true);
            openMenuRafRef.current = null;
          });
        });
      } else {
        setMenuExpanded(true);
      }
    },
    [activeMenuTab, closingMenuTab]
  );

  useEffect(() => {
    if (!isRoomHost) {
      if (activeMenuTab === 'pengaturan' || activeMenuTab === 'musik') {
        setActiveMenuTab('room');
        setMenuExpanded(true);
      }
      if (closingMenuTab === 'pengaturan' || closingMenuTab === 'musik') {
        setClosingMenuTab(null);
      }
    }
  }, [isRoomHost, activeMenuTab, closingMenuTab]);

  useEffect(() => {
    return () => {
      if (closeMenuTabTimerRef.current !== null) {
        window.clearTimeout(closeMenuTabTimerRef.current);
      }
      if (openMenuRafRef.current !== null) {
        window.cancelAnimationFrame(openMenuRafRef.current);
      }
    };
  }, []);

  const audio = useAudioSystem({
    mode: 'karaoke',
    initialMicGain: 80,
    initialEchoLevel: 40,
    initialSpeakerVolume: 75,
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const ytStageSentinelRef = useRef<HTMLDivElement | null>(null);
  const [isYtScrolledPast, setIsYtScrolledPast] = useState(false);
  const [ytFloatDismissed, setYtFloatDismissed] = useState(false);
  const soundscapeRef = useRef<CalmingSoundscapeEngine | null>(null);
  const [activeSoundscape, setActiveSoundscape] = useState<SoundscapePresetId | null>(null);

  // Duet requests for activeRoom (strictly max 1 approved partner)
  const roomRequests = useMemo(() => {
    if (!activeRoom) return [];
    return duetRequests.filter((r) => r.roomId === activeRoom.id);
  }, [activeRoom, duetRequests]);

  const pendingDuetRequests = useMemo(
    () => roomRequests.filter((r) => r.status === 'Menunggu'),
    [roomRequests]
  );

  const approvedDuetRequest = useMemo(
    () => roomRequests.find((r) => r.status === 'Disetujui') || null,
    [roomRequests]
  );

  const myDuetRequest = useMemo(
    () => roomRequests.find((r) => r.requesterId === userUid) || null,
    [roomRequests, userUid]
  );

  const activePartnerId = approvedDuetRequest?.requesterId || activeRoom?.activePartnerId;
  const activePartnerName = approvedDuetRequest?.requesterName || activeRoom?.activePartnerName;
  const hasActiveDuetPartner = Boolean(activePartnerId || activePartnerName);
  const amIApprovedPartner =
    !isRoomHost &&
    Boolean(
      (myDuetRequest && myDuetRequest.status === 'Disetujui') ||
        (activeRoom?.activePartnerId && activeRoom.activePartnerId === userUid)
    );

  const shouldEnableWebRtcDuet = Boolean(
    activeRoom &&
      activeRoom.isActive &&
      ((isRoomHost && hasActiveDuetPartner) || amIApprovedPartner)
  );

  const [karaokePresenceByRoom, setKaraokePresenceByRoom] = useState<
    Record<string, RoomPresenceSnapshot>
  >({});
  const [showPublicViewerMonitor, setShowPublicViewerMonitor] = useState(true);
  const karaokePresenceWsRef = useRef<WebSocket | null>(null);

  const effectivePrivacyMode = activeRoom?.privacyMode || privacyMode;
  const isPublicKaraokeRoom = effectivePrivacyMode === 'public';
  const trackedPublicRoomId =
    isPublicKaraokeRoom && activeRoom?.isActive ? activeRoom.id : null;
  const myKaraokePresenceRole: 'host' | 'partner' | 'viewer' = isRoomHost
    ? 'host'
    : amIApprovedPartner
    ? 'partner'
    : 'viewer';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/karaoke-rooms`;
    let ws: WebSocket | null = null;
    let disposed = false;

    try {
      ws = new WebSocket(wsUrl);
      karaokePresenceWsRef.current = ws;
      ws.onopen = () => {
        if (disposed || !ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(
          JSON.stringify({
            type: 'karaoke:presence',
            roomId: trackedPublicRoomId,
            userId: userUid,
            displayName: karaokeDisplayName,
            avatarId: user.avatarId,
            role: myKaraokePresenceRole,
          })
        );
      };
      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const msg = JSON.parse(String(event.data || '{}')) as {
            type?: string;
            byRoom?: Record<string, RoomPresenceSnapshot>;
          };
          if (msg.type === 'karaokePresence:sync' && msg.byRoom && typeof msg.byRoom === 'object') {
            setKaraokePresenceByRoom(msg.byRoom);
          }
        } catch {
          // Ignore malformed karaoke presence payloads
        }
      };
    } catch {
      // Ignore WS connection failures on static environments
    }

    return () => {
      disposed = true;
      if (karaokePresenceWsRef.current === ws) {
        karaokePresenceWsRef.current = null;
      }
      try {
        ws?.close();
      } catch {
        // Ignore close errors
      }
    };
  }, [userUid]);

  useEffect(() => {
    const ws = karaokePresenceWsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'karaoke:presence',
        roomId: trackedPublicRoomId,
        userId: userUid,
        displayName: karaokeDisplayName,
        avatarId: user.avatarId,
        role: myKaraokePresenceRole,
      })
    );
  }, [trackedPublicRoomId, userUid, karaokeDisplayName, user.avatarId, myKaraokePresenceRole]);

  const activeKaraokePresenceMembers: RoomPresenceMember[] = useMemo(() => {
    if (!trackedPublicRoomId) return [];
    const snap = karaokePresenceByRoom[trackedPublicRoomId];
    if (snap && snap.members.length > 0) return snap.members;
    return [
      {
        userId: userUid,
        displayName: karaokeDisplayName,
        avatarId: user.avatarId,
        role: myKaraokePresenceRole,
        joinedAtMs: Date.now(),
      },
    ];
  }, [
    trackedPublicRoomId,
    karaokePresenceByRoom,
    userUid,
    karaokeDisplayName,
    user.avatarId,
    myKaraokePresenceRole,
  ]);

  const activeKaraokeViewerCount = trackedPublicRoomId
    ? Math.max(
        karaokePresenceByRoom[trackedPublicRoomId]?.totalActive ?? 0,
        activeKaraokePresenceMembers.length
      )
    : 0;
  const activeKaraokeListenerOnlyCount = activeKaraokePresenceMembers.filter(
    (m) => m.role === 'viewer'
  ).length;

  const handleRemoteTrackSync = useCallback(
    (payload: DuetTrackSyncPayload) => {
      if (payload.liveScore) {
        setFinalScoreResult(payload.liveScore);
        setLastCompletedScore(payload.liveScore);
        setLiveRunningScore(null);
        setIsPlayingStage(false);
        setYtIsPlaying(false);
        sessionMetricsRef.current = {
          hostSamples: [],
          partnerSamples: [],
          hostMicWasActive: false,
          partnerConnected: false,
          overlapTicks: 0,
          elapsedMs: 0,
        };
        setSingingElapsedSec(0);
      }
      if (isRoomHost) return;
      if (payload.playlistId) {
        const matched = playlists.find((p) => p.id === payload.playlistId);
        if (matched) setSelectedPlaylist(matched);
      }
      if (typeof payload.isPlaying === 'boolean') {
        setIsPlayingStage(payload.isPlaying);
      }
      if (typeof payload.stageSeconds === 'number') {
        setStageSeconds(payload.stageSeconds);
      }
    },
    [isRoomHost, playlists]
  );

  const webrtc = useWebRtcDuet({
    enabled: shouldEnableWebRtcDuet,
    roomId: activeRoom?.id || null,
    peerId: userUid,
    displayName: karaokeDisplayName,
    role: isRoomHost ? 'host' : 'guest',
    partnerId: isRoomHost ? activePartnerId : activeRoom?.hostId,
    speakerEnabled: audio.speakerEnabled,
    speakerVolume: audio.speakerVolume,
    getLocalStream: audio.getCaptureStream,
    onRemoteTrackSync: handleRemoteTrackSync,
  });

  const webrtcRef = useRef(webrtc);
  webrtcRef.current = webrtc;

  // Broadcast track playback state from host to duet partner in real time
  useEffect(() => {
    if (!isRoomHost || !webrtc.peerConnected) return;
    webrtcRef.current.sendTrackSync({
      playlistId: activePlaylist?.id,
      songTitle: activePlaylist?.name,
      isPlaying: isPlayingStage,
      stageSeconds,
    });
  }, [isRoomHost, webrtc.peerConnected, activePlaylist?.id, activePlaylist?.name, isPlayingStage]);

  const ytEmbedUrl = activePlaylist
    ? getYouTubeEmbedUrl(
        activePlaylist.youtubeVideoId,
        activePlaylist.youtubeUrl,
        typeof window !== 'undefined' ? window.location.origin : undefined
      )
    : null;
  const isYouTubeTrack = Boolean(ytEmbedUrl);
  const isYtFloating = Boolean(ytEmbedUrl) && isYtScrolledPast && !ytFloatDismissed;

  useEffect(() => {
    setYtFloatDismissed(false);
  }, [activePlaylist?.id]);

  useEffect(() => {
    if (!ytEmbedUrl || typeof window === 'undefined') {
      setIsYtScrolledPast(false);
      setYtFloatDismissed(false);
      return;
    }
    let rafId: number | null = null;
    const evaluateStagePosition = () => {
      rafId = null;
      const sentinel = ytStageSentinelRef.current;
      if (!sentinel) return;
      const rect = sentinel.getBoundingClientRect();
      setIsYtScrolledPast((prev) => {
        if (!prev && rect.bottom < 72) {
          return true;
        }
        if (prev && rect.bottom > 150) {
          setYtFloatDismissed(false);
          return false;
        }
        return prev;
      });
    };

    const handleScrollOrResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(evaluateStagePosition);
    };

    evaluateStagePosition();
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    document.addEventListener('scroll', handleScrollOrResize, { passive: true, capture: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize);
      document.removeEventListener('scroll', handleScrollOrResize, { capture: true });
      window.removeEventListener('resize', handleScrollOrResize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [ytEmbedUrl]);

  const handleScrollBackToStage = useCallback(() => {
    setYtFloatDismissed(false);
    ytStageSentinelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const sendYouTubeCommand = useCallback((func: string, args: unknown[] = []) => {
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube.com');
  }, []);

  const lastAppliedInitialPlaylistIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!initialPlaylistId) {
      lastAppliedInitialPlaylistIdRef.current = null;
      return;
    }
    if (lastAppliedInitialPlaylistIdRef.current === initialPlaylistId) return;
    const found = playlists.find((p) => p.id === initialPlaylistId);
    if (found) {
      lastAppliedInitialPlaylistIdRef.current = initialPlaylistId;
      setSelectedPlaylist(found);
      setStageSeconds(0);
      setPlaylistTab(found.visibility);
    }
  }, [initialPlaylistId, playlists]);

  // Sync stage playback with real Web Audio accompaniment sound system (only for non-YouTube backing tracks)
  useEffect(() => {
    void audio.setPlaybackActive(isPlayingStage && !isYouTubeTrack);
  }, [isPlayingStage, isYouTubeTrack, audio.setPlaybackActive]);

  // Sync recorded take player volume & YouTube player volume with Sound System master speaker & mixer music bus setting
  const effectiveKaraokeMusicVolume = audio.speakerEnabled
    ? Math.round(audio.speakerVolume * Math.max(0, Math.min(1, audio.dsp.musicLevel / 100)))
    : 0;

  useEffect(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.volume = audio.speakerEnabled ? audio.speakerVolume / 100 : 0;
    }
    if (isYouTubeTrack) {
      sendYouTubeCommand(effectiveKaraokeMusicVolume > 0 ? 'unMute' : 'mute');
      sendYouTubeCommand('setVolume', [effectiveKaraokeMusicVolume]);
    }
    soundscapeRef.current?.setVolume(effectiveKaraokeMusicVolume);
  }, [audio.speakerEnabled, audio.speakerVolume, effectiveKaraokeMusicVolume, isYouTubeTrack, sendYouTubeCommand]);

  useEffect(() => {
    return () => {
      soundscapeRef.current?.stop();
    };
  }, []);

  const hostSlotLevel = isRoomHost
    ? audio.micStatus === 'active'
      ? audio.micLevel
      : 0
    : webrtc.peerConnected
    ? webrtc.remoteAudioLevel
    : 0;

  const partnerSlotLevel = !isRoomHost
    ? audio.micStatus === 'active'
      ? audio.micLevel
      : 0
    : webrtc.peerConnected
    ? webrtc.remoteAudioLevel
    : 0;

  const resetSingingMetrics = useCallback(() => {
    sessionMetricsRef.current = {
      hostSamples: [],
      partnerSamples: [],
      hostMicWasActive: false,
      partnerConnected: false,
      overlapTicks: 0,
      elapsedMs: 0,
    };
    setSingingElapsedSec(0);
    setLiveRunningScore(null);
  }, []);

  const buildCurrentScoreSnapshot = useCallback(
    (overrideElapsedSec?: number): KaraokeLiveScoreResult => {
      const m = sessionMetricsRef.current;
      const elapsedSec = Math.max(
        1,
        overrideElapsedSec ?? Math.round(m.elapsedMs / 1000),
        recSeconds,
        isYouTubeTrack ? 0 : stageSeconds
      );
      const isDuetSession = Boolean(hasActiveDuetPartner);
      return computeKaraokeLiveScore({
        mode: isDuetSession ? 'duet' : 'single',
        songTitle: activePlaylist?.name || activeRoom?.songTitle || 'Karaoke Lunea',
        songDurationSec: activePlaylist?.durationSec || 180,
        stageSeconds: isYouTubeTrack ? elapsedSec : stageSeconds,
        elapsedSingSec: elapsedSec,
        hostName: activeRoom?.hostName || karaokeDisplayName,
        hostAvatarId: activeRoom?.hostAvatarId || user.avatarId,
        hostSamples: m.hostSamples,
        hostMicWasActive: m.hostMicWasActive || (isRoomHost && audio.micStatus === 'active'),
        partnerName: isDuetSession
          ? activePartnerName || webrtc.peerName || 'Partner Duet'
          : undefined,
        partnerAvatarId: isDuetSession
          ? approvedDuetRequest?.avatarId || (amIApprovedPartner ? user.avatarId : 'calico')
          : undefined,
        partnerSamples: isDuetSession ? m.partnerSamples : undefined,
        partnerConnected: isDuetSession
          ? m.partnerConnected || webrtc.peerConnected || (!isRoomHost && audio.micStatus === 'active')
          : false,
        duetOverlapTicks: m.overlapTicks,
      });
    },
    [
      activePlaylist?.durationSec,
      activePlaylist?.name,
      activeRoom?.hostAvatarId,
      activeRoom?.hostName,
      activeRoom?.songTitle,
      activePartnerName,
      amIApprovedPartner,
      approvedDuetRequest?.avatarId,
      audio.micStatus,
      hasActiveDuetPartner,
      isRoomHost,
      isYouTubeTrack,
      karaokeDisplayName,
      recSeconds,
      stageSeconds,
      user.avatarId,
      webrtc.peerConnected,
      webrtc.peerName,
    ]
  );

  const finishContextRef = useRef({
    activePlaylist,
    setPlaybackActive: audio.setPlaybackActive,
    buildCurrentScoreSnapshot,
    isRecording,
    isYouTubeTrack,
    recSeconds,
    stageSeconds,
    takesCount: takes.length,
  });
  finishContextRef.current = {
    activePlaylist,
    setPlaybackActive: audio.setPlaybackActive,
    buildCurrentScoreSnapshot,
    isRecording,
    isYouTubeTrack,
    recSeconds,
    stageSeconds,
    takesCount: takes.length,
  };

  const finishSingingWithScore = useCallback(
    (options?: { skipRecordingStop?: boolean; minSec?: number }) => {
      const now = Date.now();
      if (now - lastFinishedAtRef.current < 1200) {
        return;
      }
      const ctx = finishContextRef.current;
      const m = sessionMetricsRef.current;
      const elapsedSec = Math.max(
        Math.round(m.elapsedMs / 1000),
        ctx.recSeconds,
        ctx.isYouTubeTrack ? 0 : ctx.stageSeconds
      );
      if (typeof options?.minSec === 'number' && elapsedSec < options.minSec) {
        return;
      }
      lastFinishedAtRef.current = now;

      const result = ctx.buildCurrentScoreSnapshot(Math.max(1, elapsedSec));
      setFinalScoreResult(result);
      setLastCompletedScore(result);
      setIsPlayingStage(false);
      setYtIsPlaying(false);
      void ctx.setPlaybackActive(false);

      if (ctx.isYouTubeTrack) {
        sendYouTubeCommand('pauseVideo');
      }

      if (!options?.skipRecordingStop && ctx.isRecording) {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          const recorder = mediaRecorderRef.current;
          const duration = formatTime(Math.max(ctx.recSeconds, 5));
          const takeNum = ctx.takesCount + 1;
          const playlistName = ctx.activePlaylist?.name || 'Karaoke';
          recorder.addEventListener(
            'stop',
            () => {
              const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
              const url = blob.size > 0 ? URL.createObjectURL(blob) : undefined;
              setTakes((prev) => [
                {
                  id: `take-${Date.now()}`,
                  title: `Take #${takeNum} · ${playlistName} (Skor ${result.totalScore})`,
                  durationLabel: duration,
                  audioUrl: url,
                },
                ...prev,
              ]);
            },
            { once: true }
          );
          recorder.stop();
        }
        setIsRecording(false);
        setIsPaused(false);
        setRecSeconds(0);
      }

      if (webrtcRef.current.peerConnected) {
        webrtcRef.current.sendTrackSync({
          playlistId: ctx.activePlaylist?.id,
          songTitle: ctx.activePlaylist?.name,
          isPlaying: false,
          stageSeconds: 0,
          liveScore: result,
        });
      }

      resetSingingMetrics();
    },
    [resetSingingMetrics, sendYouTubeCommand]
  );

  // Listen to YouTube IFrame API playback state (play, pause, ended -> auto show Live Score)
  useEffect(() => {
    if (!isYouTubeTrack) {
      setYtIsPlaying(false);
      return;
    }
    const handleYtMessage = (event: MessageEvent) => {
      if (
        event.origin !== 'https://www.youtube.com' &&
        event.origin !== 'https://www.youtube-nocookie.com'
      ) {
        return;
      }
      if (typeof event.data !== 'string') return;
      try {
        const payload = JSON.parse(event.data) as {
          event?: string;
          info?: number | { playerState?: number };
        };
        let stateCode: number | undefined;
        if (payload.event === 'onStateChange' && typeof payload.info === 'number') {
          stateCode = payload.info;
        } else if (
          payload.event === 'infoDelivery' &&
          payload.info &&
          typeof payload.info === 'object' &&
          typeof payload.info.playerState === 'number'
        ) {
          stateCode = payload.info.playerState;
        }
        if (stateCode === 1) {
          setYtIsPlaying(true);
        } else if (stateCode === 2) {
          setYtIsPlaying(false);
        } else if (stateCode === 0) {
          setYtIsPlaying(false);
          finishSingingWithScore({ minSec: 2 });
        }
      } catch {
        // Ignore non-JSON cross-origin iframe messages
      }
    };
    window.addEventListener('message', handleYtMessage);
    return () => window.removeEventListener('message', handleYtMessage);
  }, [isYouTubeTrack, finishSingingWithScore]);

  const isSingingSessionActive =
    isPlayingStage ||
    ytIsPlaying ||
    (isRecording && !isPaused) ||
    (audio.micStatus === 'active' && audio.micLevel > 7) ||
    (shouldEnableWebRtcDuet && webrtc.peerConnected && (hostSlotLevel > 7 || partnerSlotLevel > 7));

  const liveSampleRef = useRef({
    hostSlotLevel,
    partnerSlotLevel,
    micStatus: audio.micStatus,
    peerConnected: webrtc.peerConnected,
    hasActiveDuetPartner,
    buildSnapshot: buildCurrentScoreSnapshot,
  });
  liveSampleRef.current = {
    hostSlotLevel,
    partnerSlotLevel,
    micStatus: audio.micStatus,
    peerConnected: webrtc.peerConnected,
    hasActiveDuetPartner,
    buildSnapshot: buildCurrentScoreSnapshot,
  };

  // Real-time 250ms vocal & harmony sampler for live karaoke scoring
  useEffect(() => {
    if (!isSingingSessionActive) return;
    const id = window.setInterval(() => {
      const snap = liveSampleRef.current;
      const m = sessionMetricsRef.current;
      m.elapsedMs += 250;
      if (snap.micStatus === 'active') {
        m.hostMicWasActive = true;
      }
      if (snap.peerConnected) {
        m.partnerConnected = true;
      }
      m.hostSamples.push(snap.hostSlotLevel);
      if (m.hostSamples.length > 1800) m.hostSamples.shift();

      if (snap.hasActiveDuetPartner) {
        m.partnerSamples.push(snap.partnerSlotLevel);
        if (m.partnerSamples.length > 1800) m.partnerSamples.shift();
        if (snap.hostSlotLevel >= 7 && snap.partnerSlotLevel >= 7) {
          m.overlapTicks++;
        }
      }

      if (m.elapsedMs % 1000 === 0) {
        const nextSec = Math.round(m.elapsedMs / 1000);
        setSingingElapsedSec(nextSec);
        if (nextSec >= 2) {
          setLiveRunningScore(snap.buildSnapshot(nextSec));
        }
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isSingingSessionActive]);

  // Animated count-up when finalScoreResult modal appears
  useEffect(() => {
    if (!finalScoreResult) {
      setAnimatedScoreDisplay(0);
      return;
    }
    const target = finalScoreResult.totalScore;
    let rafId = 0;
    const start = performance.now();
    const duration = 680;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScoreDisplay(Math.round(target * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [finalScoreResult]);

  // Stage playback timer (for non-YouTube local backing tracks; auto-scores on song finish)
  useEffect(() => {
    if (!isPlayingStage || isYouTubeTrack || !activePlaylist) return;
    const id = window.setInterval(() => {
      setStageSeconds((prev) => {
        if (prev + 1 >= activePlaylist.durationSec) {
          window.setTimeout(() => {
            finishSingingWithScore();
          }, 0);
          return activePlaylist.durationSec;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlayingStage, isYouTubeTrack, activePlaylist, finishSingingWithScore]);

  // Recording timer
  useEffect(() => {
    if (!isRecording || isPaused) return;
    const id = window.setInterval(() => {
      setRecSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording, isPaused]);

  const startRecording = async () => {
    setRecSeconds(0);
    setIsPaused(false);
    setIsRecording(true);
    audioChunksRef.current = [];

    try {
      const stream = await audio.getCaptureStream();
      if (stream && typeof MediaRecorder !== 'undefined') {
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
      } else {
        mediaRecorderRef.current = null;
      }
    } catch {
      mediaRecorderRef.current = null;
    }
  };

  const stopRecording = () => {
    const hadEnoughSingTime = recSeconds >= 3 || singingElapsedSec >= 3;
    const duration = formatTime(Math.max(recSeconds, 5));
    const takeNum = takes.length + 1;
    const playlistName = activePlaylist?.name || 'Karaoke';
    const snapshot = hadEnoughSingTime ? buildCurrentScoreSnapshot() : null;
    const titleSuffix = snapshot ? ` (Skor ${snapshot.totalScore})` : '';

    let audioUrl: string | undefined;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      const recorder = mediaRecorderRef.current;
      recorder.addEventListener(
        'stop',
        () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const url = blob.size > 0 ? URL.createObjectURL(blob) : undefined;
          setTakes((prev) => [
            { id: `take-${Date.now()}`, title: `Take #${takeNum} · ${playlistName}${titleSuffix}`, durationLabel: duration, audioUrl: url },
            ...prev,
          ]);
        },
        { once: true }
      );
      recorder.stop();
    } else {
      setTakes((prev) => [
        { id: `take-${Date.now()}`, title: `Take #${takeNum} · ${playlistName}${titleSuffix}`, durationLabel: duration, audioUrl },
        ...prev,
      ]);
    }

    setIsRecording(false);
    setIsPaused(false);
    setRecSeconds(0);

    if (hadEnoughSingTime) {
      finishSingingWithScore({ skipRecordingStop: true, minSec: 2 });
    }
  };

  const togglePauseRecording = () => {
    setIsPaused((prev) => {
      const next = !prev;
      try {
        if (mediaRecorderRef.current) {
          if (next && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.pause();
          } else if (!next && mediaRecorderRef.current.state === 'paused') {
            mediaRecorderRef.current.resume();
          }
        }
      } catch {
        // Some browsers disallow pause/resume on MediaRecorder
      }
      return next;
    });
  };

  const togglePlayTake = (take: KaraokeTake) => {
    if (playingTakeId === take.id) {
      audioPlayerRef.current?.pause();
      setPlayingTakeId(null);
      return;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    setPlayingTakeId(take.id);
    if (take.audioUrl) {
      const audioEl = new Audio(take.audioUrl);
      audioEl.volume = audio.speakerEnabled ? audio.speakerVolume / 100 : 0;
      audioPlayerRef.current = audioEl;
      audioEl.onended = () => setPlayingTakeId(null);
      void audioEl.play().catch(() => setPlayingTakeId(null));
    } else {
      void audio.playTestSound();
      window.setTimeout(() => setPlayingTakeId(null), 900);
    }
  };

  const handleDownloadTake = (take: KaraokeTake) => {
    if (take.audioUrl) {
      const a = document.createElement('a');
      a.href = take.audioUrl;
      a.download = `${take.title.replace(/[^a-zA-Z0-9]/g, '_')}.webm`;
      a.click();
    }
    setDownloadFeedback(`Rekaman sementara "${take.title}" siap disimpan ke perangkatmu.`);
  };

  const handleSavePlaylist = async () => {
    const parsedYt = newPlaylistYtUrl.trim() ? parseYouTubeLink(newPlaylistYtUrl) : null;
    const name = newPlaylistName.trim() || (parsedYt ? 'Lagu YouTube Pilihan' : 'Playlist Baru');
    const count = newPlaylistCount.trim() || (parsedYt ? '1 lagu · YouTube' : '10 lagu');
    await onAddPlaylist(name, count, {
      visibility: newPlaylistVisibility,
      youtubeUrl: parsedYt?.canonicalUrl,
      youtubeVideoId: parsedYt?.id,
    });
    setNewPlaylistName('');
    setNewPlaylistCount('');
    setNewPlaylistYtUrl('');
    setShowAddModal(false);
    setPlaylistTab(newPlaylistVisibility);
  };

  const handleSaveHostRoomSettings = async (overridePrivacy?: 'public' | 'private') => {
    const resolvedPrivacy = overridePrivacy ?? privacyMode;
    setRoomSaving(true);
    setRoomFeedback(null);
    try {
      const savedId = await onSaveRoom({
        roomId: myHostedRoom?.id,
        title: roomTitleInput.trim() || `Room Duet ${karaokeDisplayName}`,
        songTitle: activePlaylist?.name || 'Lagu Pilihan Lunea',
        playlistId: activePlaylist?.id,
        privacyMode: resolvedPrivacy,
        allowDuetRequests: resolvedPrivacy === 'public' ? allowDuetRequests : false,
        invitedPartnerName: invitedPartnerInput.trim() || undefined,
      });
      onSelectRoom(savedId);
      setRoomFeedback(
        resolvedPrivacy === 'public'
          ? 'Room publik aktif! Kamu dapat menerima atau mengundang maksimal 1 teman untuk berduet.'
          : 'Room diatur Private. Hanya kamu yang berada di ruang karaoke ini.'
      );
    } finally {
      setRoomSaving(false);
    }
  };

  const handleEndActiveDuet = async () => {
    if (!activeRoom) return;
    if (singingElapsedSec >= 3 || recSeconds >= 3) {
      finishSingingWithScore({ minSec: 2 });
    }
    if (approvedDuetRequest) {
      await onRespondDuetRequest(activeRoom.id, approvedDuetRequest.id, 'Selesai');
    } else if (myDuetRequest && myDuetRequest.status === 'Disetujui') {
      await onCancelDuetRequest(activeRoom.id, myDuetRequest.id);
    }
  };

  const publicLiveRooms = useMemo(
    () =>
      karaokeRooms.filter(
        (r) => r.isActive && r.privacyMode === 'public'
      ),
    [karaokeRooms]
  );

  const playlistCounts = useMemo(() => getPlaylistCounts(playlists), [playlists]);
  const displayedPlaylists = useMemo(
    () => filterPlaylists(playlists, playlistSearchQuery, playlistTab),
    [playlists, playlistSearchQuery, playlistTab]
  );
  const hasPlaylistFilter = playlistTab !== 'all' || playlistSearchQuery.trim().length > 0;
  const progressPct = activePlaylist
    ? Math.min(100, Math.round((stageSeconds / activePlaylist.durationSec) * 100))
    : 0;
  const lyricIndex = activePlaylist
    ? Math.floor((stageSeconds / 15) % activePlaylist.sampleLyrics.length)
    : 0;

  return (
    <div className="w-full flex flex-col">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-2 px-4 sm:px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            aria-label="Kembali"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
              Karaoke Room
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              Alias panggungmu: {karaokeDisplayName}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-gutter-sm shrink-0">
          {!isRoomHost && activeRoom && (
            <button
              type="button"
              onClick={() => onSelectRoom(myHostedRoom?.id || null)}
              className="min-h-[44px] inline-flex items-center gap-1 px-3 sm:px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm sm:text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                home
              </span>
              <span>Room Saya</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Mixer & Pengubah Suara Digital"
            aria-expanded={activeMenuTab === 'mixer'}
            title="Mixer & Pengubah Suara Digital"
            onClick={() => {
              if (activeMenuTab === 'mixer') {
                selectMenuTab(null);
              } else {
                selectMenuTab('mixer');
                rightPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
            className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
              activeMenuTab === 'mixer'
                ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              equalizer
            </span>
          </button>
          {isRoomHost && (
            <button
              type="button"
              aria-label="Pengaturan Karaoke"
              aria-expanded={activeMenuTab === 'pengaturan'}
              title="Pengaturan Karaoke"
              onClick={() => {
                if (activeMenuTab === 'pengaturan') {
                  selectMenuTab(null);
                } else {
                  selectMenuTab('pengaturan');
                  rightPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                activeMenuTab === 'pengaturan'
                  ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                settings
              </span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-4 sm:px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Column: Stage, Active Duet Display, Room & Duet Settings, Audio, Recorder */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg min-w-0">
            {/* Video Stage Player */}
            {activePlaylist && (
              <div className="flex flex-col gap-gutter-sm">
                {ytEmbedUrl ? (
                  <div ref={ytStageSentinelRef} className="relative w-full">
                    {/* Docked inline placeholder keeps stage height intact when floating (zero CLS) */}
                    <div
                      aria-hidden={!isYtFloating}
                      className={
                        isYtFloating
                          ? 'rounded-xl overflow-hidden border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/85 dark:bg-dark-surface-container-low/85 flex flex-col'
                          : 'hidden'
                      }
                    >
                      <div className="px-3 sm:px-gutter-md py-gutter-sm bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-between gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <div className="flex items-center gap-gutter-xs min-w-0 flex-1">
                          <span className="material-symbols-outlined text-title-sm text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">
                            picture_in_picture_alt
                          </span>
                          <span className="font-label text-label-md truncate">
                            {activePlaylist.name} · Mode Mengambang
                          </span>
                        </div>
                      </div>
                      <div className="w-full aspect-video flex flex-col items-center justify-center gap-2.5 px-4 py-6 text-center">
                        <span className="material-symbols-outlined text-headline-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                          smart_display
                        </span>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs">
                          Pemutar YouTube mengambang aktif agar lagu tetap terlihat saat kamu scroll.
                        </p>
                        <button
                          type="button"
                          onClick={handleScrollBackToStage}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shadow-xs"
                        >
                          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                            vertical_align_top
                          </span>
                          <span>Kembalikan ke Panggung</span>
                        </button>
                      </div>
                    </div>

                    {/* Single persistent YouTube player card (moves seamlessly between inline & floating without reloading iframe) */}
                    <div
                      role={isYtFloating ? 'region' : undefined}
                      aria-label={isYtFloating ? `Pemutar mengambang: ${activePlaylist.name}` : undefined}
                      className={
                        isYtFloating
                          ? 'fixed top-3 right-3 sm:top-auto sm:bottom-5 sm:right-5 z-40 w-[232px] sm:w-[320px] md:w-[348px] rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col'
                          : 'rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col'
                      }
                    >
                      {isYtFloating ? (
                        <div className="px-2.5 py-1.5 bg-light-inverse-surface text-light-inverse-on-surface flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <span
                              className={`material-symbols-outlined text-[16px] shrink-0 ${
                                isRecording && !isPaused ? 'text-light-error' : 'text-accent-container'
                              }`}
                              aria-hidden="true"
                            >
                              {isRecording && !isPaused ? 'fiber_manual_record' : 'music_note'}
                            </span>
                            <span className="font-label text-label-sm truncate">
                              {activePlaylist.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={handleScrollBackToStage}
                              aria-label="Kembalikan ke panggung"
                              title="Kembalikan ke panggung"
                              className="min-h-[36px] min-w-[36px] rounded-full hover:bg-white/15 flex items-center justify-center text-light-inverse-on-surface"
                            >
                              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                vertical_align_top
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setYtFloatDismissed(true)}
                              aria-label="Tutup pemutar mengambang"
                              title="Tutup pemutar mengambang"
                              className="min-h-[36px] min-w-[36px] rounded-full hover:bg-white/15 flex items-center justify-center text-light-inverse-on-surface"
                            >
                              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                close
                              </span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="px-3 sm:px-gutter-md py-gutter-sm bg-light-inverse-surface text-light-inverse-on-surface flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-gutter-xs min-w-0 flex-1">
                            <span
                              className={`material-symbols-outlined text-title-sm shrink-0 ${
                                isRecording && !isPaused ? 'text-light-error' : 'text-accent-container'
                              }`}
                              aria-hidden="true"
                            >
                              {isRecording && !isPaused ? 'fiber_manual_record' : 'music_note'}
                            </span>
                            <span className="font-label text-label-md truncate">
                              {activePlaylist.name} · YouTube
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <span className="font-label text-label-sm sm:text-label-md px-2.5 py-0.5 rounded-full bg-light-surface-container-lowest/15 whitespace-nowrap">
                              {isRecording ? (isPaused ? 'Dijeda' : 'Merekam') : 'Siap Merekam'}
                            </span>
                            {trackedPublicRoomId && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 font-label text-label-sm sm:text-label-md tabular-nums whitespace-nowrap">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                                {activeKaraokeViewerCount} aktif
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm sm:text-label-md whitespace-nowrap ${
                                isPublicKaraokeRoom
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-light-surface-container-lowest/15 text-light-inverse-on-surface'
                              }`}
                            >
                              <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                                {isPublicKaraokeRoom ? 'public' : 'lock'}
                              </span>
                              {isPublicKaraokeRoom ? 'Publik' : 'Private'}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="w-full aspect-video bg-black">
                        <iframe
                          ref={ytIframeRef}
                          src={ytEmbedUrl}
                          title={`Pemutar YouTube Karaoke: ${activePlaylist.name}`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          onLoad={() => {
                            try {
                              ytIframeRef.current?.contentWindow?.postMessage(
                                JSON.stringify({ event: 'listening', id: 1 }),
                                'https://www.youtube.com'
                              );
                            } catch {
                              // Ignore postMessage handshake errors
                            }
                            sendYouTubeCommand(audio.speakerEnabled ? 'unMute' : 'mute');
                            sendYouTubeCommand('setVolume', [audio.speakerVolume]);
                          }}
                          className="w-full h-full border-0"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="relative rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-inverse-surface">
                    <ResilientImage
                      src={getKaraokeImage(activePlaylist.imageKey)}
                      alt="Panggung karaoke hangat dengan mikrofon dan cahaya keemasan"
                      fallbackIcon="mic"
                      className="w-full aspect-video object-cover opacity-90"
                    />
                    <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-gutter-xs px-2.5 py-1 rounded-full bg-light-inverse-surface/80 text-light-inverse-on-surface whitespace-nowrap">
                      <span
                        className={`material-symbols-outlined text-body-sm ${
                          isRecording && !isPaused ? 'text-light-error' : 'text-light-outline-variant'
                        }`}
                        aria-hidden="true"
                      >
                        {isRecording && !isPaused ? 'fiber_manual_record' : 'mic'}
                      </span>
                      <span className="font-label text-label-sm sm:text-label-md">
                        {isRecording ? (isPaused ? 'Dijeda' : 'Merekam') : 'Siap Merekam'}
                      </span>
                    </div>

                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                      {trackedPublicRoomId && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-inverse-surface/85 text-emerald-300 font-label text-label-sm sm:text-label-md tabular-nums whitespace-nowrap">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                          {activeKaraokeViewerCount} aktif
                        </span>
                      )}
                      <div
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full whitespace-nowrap ${
                          isPublicKaraokeRoom
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-light-inverse-surface/80 text-light-inverse-on-surface'
                        }`}
                      >
                        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                          {isPublicKaraokeRoom ? 'public' : 'lock'}
                        </span>
                        <span className="font-label text-label-sm sm:text-label-md">
                          {isPublicKaraokeRoom ? 'Publik' : 'Private'}
                        </span>
                      </div>
                    </div>

                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 bg-black/20">
                      <button
                        type="button"
                        aria-label="Putar lagu karaoke"
                        onClick={() => {
                          const next = !isPlayingStage;
                          if (next && stageSeconds >= activePlaylist.durationSec) {
                            setStageSeconds(0);
                          }
                          setIsPlayingStage(next);
                          void audio.setPlaybackActive(next);
                        }}
                        className="w-14 h-14 rounded-full bg-light-primary text-light-on-primary shadow-md flex items-center justify-center hover:bg-light-primary-container"
                      >
                        <span className="material-symbols-outlined material-symbols-filled text-headline-lg" aria-hidden="true">
                          {isPlayingStage ? 'pause' : 'play_arrow'}
                        </span>
                      </button>
                      {showLyrics && (
                        <p className="px-4 py-1.5 rounded-lg bg-black/60 text-white font-body text-body-sm text-center max-w-md">
                          {activePlaylist.sampleLyrics[lyricIndex]}
                        </p>
                      )}
                    </div>

                    <div className="absolute bottom-0 left-0 right-0 bg-light-inverse-surface/85 px-3 sm:px-gutter-md py-2 flex items-center gap-gutter-sm">
                      <div className="flex-1 h-1.5 rounded-full bg-light-surface-container-highest overflow-hidden">
                        <div
                          className="h-full bg-accent-container rounded-full transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-mono-sm text-light-inverse-on-surface tabular-nums whitespace-nowrap">
                        {formatTime(stageSeconds)} / {formatTime(activePlaylist.durationSec)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Live Singing Score HUD & Finish Button (Single & Duet) */}
                <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3.5 sm:px-gutter-md sm:py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        liveRunningScore
                          ? 'bg-emerald-500/15 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-accent-container text-on-accent-container'
                      }`}
                    >
                      <span className="material-symbols-outlined material-symbols-filled text-title-md" aria-hidden="true">
                        emoji_events
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                          {liveRunningScore
                            ? `Live Score (${hasActiveDuetPartner ? 'Duet' : 'Single'})`
                            : lastCompletedScore
                            ? `Skor Terakhir (${lastCompletedScore.mode === 'duet' ? 'Duet' : 'Single'})`
                            : `Live Score (${hasActiveDuetPartner ? 'Duet' : 'Single'})`}
                        </span>
                        <span className="font-mono text-title-md font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {liveRunningScore
                            ? `${liveRunningScore.totalScore}/100 · ${liveRunningScore.grade}`
                            : lastCompletedScore
                            ? `${lastCompletedScore.totalScore}/100 · ${lastCompletedScore.grade}`
                            : 'Siap'}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {liveRunningScore
                          ? `Vokal ${liveRunningScore.vocalScore}% · Tempo ${liveRunningScore.rhythmScore}%${
                              typeof liveRunningScore.harmonyScore === 'number'
                                ? ` · Harmoni ${liveRunningScore.harmonyScore}%`
                                : ''
                            } · ${formatTime(singingElapsedSec)}`
                          : lastCompletedScore
                          ? `${lastCompletedScore.headline} · ${lastCompletedScore.songTitle}`
                          : 'Putar lagu atau rekam, lalu tekan Selesai Bernyanyi untuk lihat skor'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                    {lastCompletedScore && !liveRunningScore && (
                      <button
                        type="button"
                        onClick={() => setFinalScoreResult(lastCompletedScore)}
                        className="flex-1 sm:flex-initial min-h-[44px] px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md whitespace-nowrap"
                      >
                        Lihat Skor
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => finishSingingWithScore()}
                      disabled={!isSingingSessionActive && singingElapsedSec < 1 && stageSeconds < 1 && !isYouTubeTrack}
                      className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap hover:bg-light-primary-container transition-colors disabled:opacity-45"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        verified
                      </span>
                      <span>Selesai Bernyanyi</span>
                    </button>
                  </div>
                </div>

                {/* Live Mic & Sound System Status Bar */}
                <CompactAudioStatusBar audio={audio} />
              </div>
            )}

            {/* Active 2-Singer WebRTC P2P Duet Stage Display */}
            <section
              aria-label="Display Duet Aktif"
              className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3.5 sm:p-gutter-md flex flex-col gap-gutter-md shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  {(() => {
                    const isStageLive = Boolean(activeRoom ? activeRoom.isActive : myHostedRoom?.isActive);
                    return (
                      <div
                        className={`relative w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          isStageLive
                            ? 'bg-emerald-500/15 dark:bg-emerald-400/15 lunea-live-badge-glow'
                            : 'bg-light-primary-container/25'
                        }`}
                      >
                        {isStageLive && (
                          <span
                            className="lunea-live-aura absolute inset-0 rounded-full bg-emerald-400/40 blur-[2px]"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`material-symbols-outlined text-title-md relative ${
                            isStageLive
                              ? 'lunea-live-icon-glow text-emerald-600 dark:text-emerald-400'
                              : 'text-light-primary dark:text-dark-primary'
                          }`}
                          aria-hidden="true"
                        >
                          {isStageLive ? 'sensors' : 'group'}
                        </span>
                      </div>
                    );
                  })()}
                  <div className="min-w-0">
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      Panggung Duet Live · {activeRoom?.title || roomTitleInput}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Audio langsung WebRTC Peer-to-Peer (maks. 2 penyanyi bersamaan tanpa jeda)
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label text-label-md shrink-0 ${
                    webrtc.peerConnected
                      ? 'bg-success-container text-on-success-container'
                      : shouldEnableWebRtcDuet
                      ? 'bg-accent-container text-on-accent-container'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                    {webrtc.peerConnected ? 'graphic_eq' : shouldEnableWebRtcDuet ? 'sync' : 'person_add'}
                  </span>
                  {webrtc.peerConnected
                    ? 'P2P Aktif'
                    : webrtc.connectionState === 'connecting'
                    ? 'Menghubungkan P2P'
                    : shouldEnableWebRtcDuet
                    ? 'Menunggu Partner'
                    : hasActiveDuetPartner
                    ? '2/2 Terisi'
                    : '1/2 Menunggu Tamu'}
                </span>
              </div>

              {/* Two Active Duet Singer Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                {/* Slot 1: Host */}
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <AvatarBadge
                      avatarId={activeRoom?.hostAvatarId || user.avatarId}
                      alt={activeRoom?.hostName || karaokeDisplayName}
                      sizeClass="w-11 h-11"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {activeRoom?.hostName || karaokeDisplayName}
                        {isRoomHost ? ' (Kamu)' : ''}
                      </p>
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Host Room · Bernyanyi Langsung
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-body-sm text-light-primary dark:text-dark-primary" aria-hidden="true">
                      mic
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden">
                      <div
                        className="h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all duration-75"
                        style={{ width: `${Math.max(4, hostSlotLevel)}%` }}
                      />
                    </div>
                    <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {hostSlotLevel}%
                    </span>
                  </div>
                </div>

                {/* Slot 2: Single Duet Partner (Max 1 Guest) */}
                <div
                  className={`rounded-lg border p-gutter-md flex flex-col gap-gutter-sm ${
                    hasActiveDuetPartner
                      ? 'bg-light-secondary-container/35 dark:bg-dark-secondary-container/35 border-light-primary dark:border-dark-primary'
                      : 'bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/60 border-dashed border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {hasActiveDuetPartner ? (
                    <>
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <AvatarBadge
                          avatarId={approvedDuetRequest?.avatarId || (amIApprovedPartner ? user.avatarId : 'calico')}
                          alt={activePartnerName || 'Partner Duet'}
                          sizeClass="w-11 h-11"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {activePartnerName || webrtc.peerName || 'Partner Duet'}
                            {amIApprovedPartner ? ' (Kamu)' : ''}
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {webrtc.peerConnected
                              ? 'Partner Duet · Suara P2P Tersambung'
                              : 'Partner Duet Disetujui (1/1)'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-gutter-xs">
                        <span className="material-symbols-outlined text-body-sm text-light-primary dark:text-dark-primary" aria-hidden="true">
                          volume_up
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden">
                          <div
                            className="h-full bg-accent rounded-full transition-all duration-75"
                            style={{ width: `${Math.max(4, partnerSlotLevel)}%` }}
                          />
                        </div>
                        <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {partnerSlotLevel}%
                        </span>
                      </div>
                    </>
                  ) : !isRoomHost && activeRoom ? (
                    <div className="flex flex-col gap-gutter-sm justify-between h-full">
                      <div className="flex items-center gap-gutter-sm">
                        <div className="w-10 h-10 rounded-full bg-light-primary-container/25 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                            mic
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                            Slot Partner Duet (0/1)
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {myDuetRequest?.status === 'Menunggu'
                              ? `Menunggu persetujuan ${activeRoom.hostName}`
                              : myDuetRequest?.status === 'Ditolak'
                              ? 'Permintaan duet sebelumnya ditolak pemilik room'
                              : activeRoom.privacyMode === 'public' && activeRoom.allowDuetRequests
                              ? 'Ajukan diri untuk bernyanyi duet di room ini'
                              : 'Room ini belum membuka permintaan duet'}
                          </p>
                        </div>
                      </div>

                      {activeRoom.privacyMode === 'public' && activeRoom.allowDuetRequests && (
                        myDuetRequest?.status === 'Menunggu' ? (
                          <button
                            type="button"
                            onClick={() => void onCancelDuetRequest(activeRoom.id, myDuetRequest.id)}
                            className="w-full min-h-[44px] px-gutter-md rounded-full bg-accent-container text-on-accent-container font-label text-label-md"
                          >
                            Menunggu Persetujuan · Batalkan
                          </button>
                        ) : (
                          <div className="flex flex-col gap-gutter-xs">
                            <input
                              type="text"
                              value={duetNoteInput}
                              onChange={(e) => setDuetNoteInput(e.target.value)}
                              placeholder="Sapaan singkat untuk host (opsional)..."
                              maxLength={120}
                              className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                            />
                            <button
                              type="button"
                              onClick={() => void onRequestDuet(activeRoom, duetNoteInput.trim() || undefined)}
                              className="w-full min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                            >
                              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                front_hand
                              </span>
                              <span>
                                {myDuetRequest?.status === 'Ditolak'
                                  ? 'Ajukan Duet Lagi'
                                  : 'Ajukan Duet Bersama'}
                              </span>
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-gutter-sm justify-between h-full">
                      <div className="flex items-center gap-gutter-sm">
                        <div className="w-10 h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">
                            person_add
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            Slot Partner Duet (0/1)
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {activeRoom?.invitedPartnerName || invitedPartnerInput.trim()
                              ? `Undangan aktif: ${activeRoom?.invitedPartnerName || invitedPartnerInput.trim()}`
                              : myHostedRoom
                              ? 'Menunggu 1 pendengar mengajukan duet'
                              : 'Buka room publikmu atau pilih room di sebelah untuk duet'}
                          </p>
                        </div>
                      </div>
                      {!myHostedRoom && (
                        <button
                          type="button"
                          disabled={roomSaving}
                          onClick={() => void handleSaveHostRoomSettings('public')}
                          className="w-full min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50"
                        >
                          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                            sensors
                          </span>
                          <span>Buka Room Publik untuk Duet</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Inline Host Approval Prompt directly inside Live Duet Stage */}
              {isRoomHost && activeRoom && pendingDuetRequests.length > 0 && (
                <div className="rounded-lg bg-light-secondary-container/35 dark:bg-dark-secondary-container/35 border border-light-primary/40 dark:border-dark-primary/40 p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                      Permintaan Duet Masuk ({pendingDuetRequests.length})
                    </p>
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Maks. 1 tamu
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    {pendingDuetRequests.map((req) => (
                      <div
                        key={`stage-req-${req.id}`}
                        className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <AvatarBadge avatarId={req.avatarId} alt={req.requesterName} sizeClass="w-9 h-9" />
                          <div className="min-w-0">
                            <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                              {req.requesterName}
                            </p>
                            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                              {req.note || 'Mengajukan duet bersama'} · {req.createdAtLabel}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-gutter-xs w-full sm:w-auto shrink-0">
                          <button
                            type="button"
                            disabled={hasActiveDuetPartner}
                            onClick={() => void onRespondDuetRequest(activeRoom.id, req.id, 'Disetujui')}
                            className="flex-1 sm:flex-initial min-h-[44px] px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap disabled:opacity-45"
                          >
                            {hasActiveDuetPartner ? 'Slot Penuh' : 'Setujui Duet'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onRespondDuetRequest(activeRoom.id, req.id, 'Ditolak')}
                            className="min-h-[44px] px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Real-Time Monitor Viewer & Listener Aktif (Public Karaoke) */}
              {isPublicKaraokeRoom && (
                <div
                  aria-label="Monitor Penonton dan Pendengar Aktif Karaoke Publik"
                  className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-3 flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          Monitor Penonton &amp; Pendengar Publik ({activeKaraokeViewerCount})
                        </p>
                        <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {trackedPublicRoomId
                            ? `${activeKaraokeListenerOnlyCount} pendengar aktif menyimak room ini`
                            : 'Buka room publik live untuk sinkronisasi penonton langsung'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPublicViewerMonitor((prev) => !prev)}
                      className="min-h-[36px] px-3 py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0"
                    >
                      {showPublicViewerMonitor ? 'Sembunyikan' : 'Lihat Daftar'}
                    </button>
                  </div>

                  {showPublicViewerMonitor && activeKaraokePresenceMembers.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                      {activeKaraokePresenceMembers.map((member) => {
                        const isSelf = member.userId === userUid;
                        const roleLabel =
                          member.role === 'host'
                            ? 'Host'
                            : member.role === 'partner'
                            ? 'Duet'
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
                                  : member.role === 'partner'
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
              )}

              {/* WebRTC Live Duet Controls */}
              {shouldEnableWebRtcDuet && (
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <div className="flex flex-wrap items-center gap-2">
                    {audio.micStatus !== 'active' && (
                      <button
                        type="button"
                        onClick={() => void audio.enableMic()}
                        className="min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                          mic
                        </span>
                        <span>Aktifkan Mic Duet</span>
                      </button>
                    )}

                    {webrtc.needsAudioUnlock && (
                      <button
                        type="button"
                        onClick={() => void webrtc.unlockRemoteAudio()}
                        className="min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-accent-container text-on-accent-container font-label text-label-md whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                          volume_up
                        </span>
                        <span>Dengar Suara Partner</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={webrtc.toggleRemoteMute}
                      className="min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        {webrtc.isRemoteMuted ? 'volume_off' : 'hearing'}
                      </span>
                      <span>{webrtc.isRemoteMuted ? 'Suara Partner Mati' : 'Bisukan Partner'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={webrtc.reconnectDuet}
                      className="min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        refresh
                      </span>
                      <span>Sinkron P2P</span>
                    </button>
                  </div>

                  {(isRoomHost || amIApprovedPartner) && (
                    <button
                      type="button"
                      onClick={() => void handleEndActiveDuet()}
                      className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        call_end
                      </span>
                      <span>{isRoomHost ? 'Akhiri Duet' : 'Keluar Duet'}</span>
                    </button>
                  )}
                </div>
              )}

              {webrtc.error && (
                <p className="font-body text-body-sm text-light-error" role="status">
                  {webrtc.error}
                </p>
              )}
            </section>
          </div>

          {/* Right Column: Categorized Menu Tabs */}
          <div ref={rightPanelRef} className="lg:col-span-5 flex flex-col min-w-0">
            {(() => {
              const visibleTabs: ReadonlyArray<{
                id: KaraokeMenuTabId;
                icon: string;
                label: string;
                badge: number;
                isLivePulse?: boolean;
              }> = isRoomHost
                ? [
                    {
                      id: 'room',
                      icon: 'meeting_room',
                      label: 'Room',
                      badge: pendingDuetRequests.length,
                    },
                    { id: 'mixer', icon: 'equalizer', label: 'Mixer', badge: 0 },
                    { id: 'pengaturan', icon: 'tune', label: 'Atur', badge: 0 },
                    { id: 'musik', icon: 'library_music', label: 'Musik', badge: 0 },
                    {
                      id: 'live',
                      icon: 'sensors',
                      label: 'Live',
                      badge: publicLiveRooms.length,
                      isLivePulse: publicLiveRooms.length > 0,
                    },
                  ]
                : [
                    {
                      id: 'room',
                      icon: 'meeting_room',
                      label: 'Room',
                      badge: 0,
                    },
                    { id: 'mixer', icon: 'equalizer', label: 'Mixer', badge: 0 },
                    {
                      id: 'live',
                      icon: 'sensors',
                      label: 'Live',
                      badge: publicLiveRooms.length,
                      isLivePulse: publicLiveRooms.length > 0,
                    },
                  ];
              return (
                <div
                  role="tablist"
                  aria-label="Menu Karaoke Room"
                  className={`grid ${
                    visibleTabs.length === 3 ? 'grid-cols-3' : 'grid-cols-5'
                  } gap-1 sm:gap-gutter-xs p-1.5 sm:p-gutter-xs rounded-2xl sm:rounded-full bg-light-surface-container dark:bg-dark-surface-container`}
                >
                  {visibleTabs.map((tab) => {
                    const selected = activeMenuTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-expanded={selected}
                        aria-label={tab.badge > 0 ? `${tab.label} (${tab.badge})` : tab.label}
                        title={tab.badge > 0 ? `${tab.label} (${tab.badge})` : tab.label}
                        onClick={() => selectMenuTab(activeMenuTab === tab.id ? null : tab.id)}
                        className={`relative min-h-[44px] py-1.5 px-1 sm:px-gutter-xs rounded-xl sm:rounded-full transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
                          selected
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                        }`}
                      >
                        {tab.isLivePulse ? (
                          <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                            <span className="lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" />
                            <span
                              className={`material-symbols-outlined ${
                                tab.id === 'live' ? 'text-title-lg' : 'text-title-md'
                              } relative lunea-live-icon-glow ${
                                selected
                                  ? 'text-emerald-200 dark:text-emerald-800'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {tab.icon}
                            </span>
                          </span>
                        ) : (
                          <span
                            className={`material-symbols-outlined ${
                              tab.id === 'live' ? 'text-title-lg' : 'text-title-md'
                            }`}
                            aria-hidden="true"
                          >
                            {tab.icon}
                          </span>
                        )}
                        {tab.id !== 'live' && (
                          <span className="font-label text-[11px] sm:text-label-md leading-tight whitespace-nowrap">
                            {tab.label}
                          </span>
                        )}
                        {tab.badge > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full font-label text-[10px] sm:text-label-sm tabular-nums leading-none ${
                              tab.id === 'live' ? 'absolute top-1 right-1.5 sm:top-1.5 sm:right-2' : 'absolute top-1 right-1 sm:static'
                            } ${
                              selected
                                ? 'bg-light-on-primary/20 text-light-on-primary dark:bg-dark-on-primary/20 dark:text-dark-on-primary'
                                : 'bg-accent-container text-on-accent-container'
                            }`}
                          >
                            {tab.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            <div
              aria-hidden={!menuExpanded}
              className={`grid transition-[grid-template-rows,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                menuExpanded
                  ? 'grid-rows-[1fr] opacity-100 translate-y-0'
                  : 'grid-rows-[0fr] opacity-0 -translate-y-3 pointer-events-none'
              }`}
            >
              <div className="overflow-hidden">
                {renderedMenuTab && (
                  <div
                    key={renderedMenuTab}
                    className={`pt-gutter-md flex flex-col gap-gutter-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      menuExpanded ? 'translate-y-0' : '-translate-y-3'
                    }`}
                  >
                    {/* TAB 1: ROOM */}
                    {renderedMenuTab === 'room' && (
                      <div className="flex flex-col gap-gutter-md">
                        <section
                          aria-label="Informasi Room Karaoke Aktif"
                          className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <div className="min-w-0">
                              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                                {activeRoom?.title || roomTitleInput}
                              </h2>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                Host: {activeRoom?.hostName || karaokeDisplayName} · {activePlaylist?.name || activeRoom?.songTitle || 'Lagu Pilihan'}
                              </p>
                            </div>
                            <span
                              className={`font-label text-label-md px-gutter-sm py-0.5 rounded-full shrink-0 ${
                                (activeRoom?.privacyMode || privacyMode) === 'public'
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                              }`}
                            >
                              {(activeRoom?.privacyMode || privacyMode) === 'public' ? 'Publik' : 'Private'}
                            </span>
                          </div>

                          {isRoomHost ? (
                            <div className="flex flex-wrap items-center gap-2 pt-gutter-xs">
                              {!myHostedRoom ? (
                                <button
                                  type="button"
                                  disabled={roomSaving}
                                  onClick={() => void handleSaveHostRoomSettings('public')}
                                  className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap disabled:opacity-50"
                                >
                                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                    sensors
                                  </span>
                                  <span>Buka Room Publik Saya</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => selectMenuTab('pengaturan')}
                                  className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md whitespace-nowrap"
                                >
                                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                    tune
                                  </span>
                                  <span>Kelola Room</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => selectMenuTab('live')}
                                className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-1.5 px-gutter-md rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
                              >
                                <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                                  {publicLiveRooms.length > 0 && (
                                    <span className="lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/40 blur-[2px]" />
                                  )}
                                  <span
                                    className={`material-symbols-outlined text-title-sm relative ${
                                      publicLiveRooms.length > 0
                                        ? 'lunea-live-icon-glow text-emerald-600 dark:text-emerald-400'
                                        : ''
                                    }`}
                                  >
                                    sensors
                                  </span>
                                </span>
                                <span>Lihat Room Live ({publicLiveRooms.length})</span>
                              </button>
                            </div>
                          ) : activeRoom ? (
                            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                              {amIApprovedPartner ? (
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="px-gutter-sm py-1.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                                    Kamu partner duet aktif di room ini
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void handleEndActiveDuet()}
                                    className="min-h-[44px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md whitespace-nowrap"
                                  >
                                    Keluar Duet
                                  </button>
                                </div>
                              ) : myDuetRequest?.status === 'Menunggu' ? (
                                <button
                                  type="button"
                                  onClick={() => void onCancelDuetRequest(activeRoom.id, myDuetRequest.id)}
                                  className="w-full min-h-[44px] px-gutter-md rounded-full bg-accent-container text-on-accent-container font-label text-label-md"
                                >
                                  Menunggu Persetujuan · Batalkan
                                </button>
                              ) : activeRoom.privacyMode === 'public' && activeRoom.allowDuetRequests && !hasActiveDuetPartner ? (
                                <div className="flex flex-col gap-gutter-xs">
                                  <input
                                    type="text"
                                    value={duetNoteInput}
                                    onChange={(e) => setDuetNoteInput(e.target.value)}
                                    placeholder="Sapaan singkat untuk host saat ajukan duet (opsional)..."
                                    maxLength={120}
                                    className="w-full min-h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => void onRequestDuet(activeRoom, duetNoteInput.trim() || undefined)}
                                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                                  >
                                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                      front_hand
                                    </span>
                                    <span>
                                      {myDuetRequest?.status === 'Ditolak'
                                        ? 'Ajukan Duet Lagi'
                                        : 'Ajukan Duet Bersama'}
                                    </span>
                                  </button>
                                </div>
                              ) : (
                                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                  {hasActiveDuetPartner
                                    ? 'Slot duet di room ini sudah terisi (1/1).'
                                    : 'Room ini sedang tidak membuka permintaan duet.'}
                                </p>
                              )}

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onSelectRoom(myHostedRoom?.id || null)}
                                  className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md whitespace-nowrap"
                                >
                                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                    home
                                  </span>
                                  <span>Kembali ke Room Saya</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => selectMenuTab('live')}
                                  className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-1.5 px-gutter-md rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
                                >
                                  <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                                    {publicLiveRooms.length > 0 && (
                                      <span className="lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/40 blur-[2px]" />
                                    )}
                                    <span
                                      className={`material-symbols-outlined text-title-sm relative ${
                                        publicLiveRooms.length > 0
                                          ? 'lunea-live-icon-glow text-emerald-600 dark:text-emerald-400'
                                          : ''
                                      }`}
                                    >
                                      sensors
                                    </span>
                                  </span>
                                  <span>Cari Room Live Lain</span>
                                </button>
                              </div>
                            </div>
                          ) : null}
                        </section>

                        {/* Host View: Antrean & Status Duet */}
                        {isRoomHost && activeRoom && (
                          <section
                            aria-label="Permintaan Duet Masuk"
                            className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm"
                          >
                            <div className="flex items-center justify-between gap-gutter-sm">
                              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                                Antrean Tamu Duet
                              </h2>
                              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {hasActiveDuetPartner ? '1/1 Slot Terisi' : '0/1 Slot Kosong'}
                              </span>
                            </div>

                            {hasActiveDuetPartner && (
                              <div className="rounded-md bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
                                <span className="font-body text-body-sm truncate">
                                  Sedang berduet dengan <strong>{activePartnerName}</strong> (maks. 1 tamu).
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void handleEndActiveDuet()}
                                  className="px-gutter-sm py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-label-md shrink-0"
                                >
                                  Akhiri
                                </button>
                              </div>
                            )}

                            {pendingDuetRequests.length === 0 ? (
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                Belum ada pendengar yang meminta naik ke panggung duet saat ini.
                              </p>
                            ) : (
                              <div className="flex flex-col gap-gutter-xs">
                                {pendingDuetRequests.map((req) => (
                                  <div
                                    key={req.id}
                                    className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs"
                                  >
                                    <div className="flex items-center gap-gutter-sm min-w-0">
                                      <AvatarBadge avatarId={req.avatarId} alt={req.requesterName} sizeClass="w-9 h-9" />
                                      <div className="min-w-0 flex-1">
                                        <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                                          {req.requesterName}
                                        </p>
                                        <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                          {req.note || 'Ingin bernyanyi duet bersamamu'} · {req.createdAtLabel}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-gutter-xs">
                                      <button
                                        type="button"
                                        disabled={hasActiveDuetPartner}
                                        onClick={() => void onRespondDuetRequest(activeRoom.id, req.id, 'Disetujui')}
                                        className="flex-1 min-h-[44px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-45"
                                      >
                                        {hasActiveDuetPartner ? 'Slot Duet Penuh (1/1)' : 'Setujui Duet'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => void onRespondDuetRequest(activeRoom.id, req.id, 'Ditolak')}
                                        className="min-h-[44px] px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
                                      >
                                        Tolak
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </section>
                        )}
                      </div>
                    )}

                    {/* TAB 2: PENGATURAN (Hanya pemilik room) */}
                    {renderedMenuTab === 'pengaturan' && isRoomHost && (
                      <div className="flex flex-col gap-gutter-md">
                        {/* Room Karaoke & 1-User Duet Settings Card */}
                        <section
                          aria-label="Pengaturan Room & Duet Karaoke"
                          className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <div className="min-w-0">
                              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                                Pengaturan Room & Duet (Maks. 1 Tamu)
                              </h2>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                Atur room publik untuk menerima permintaan duet atau mengundang 1 pengguna lainnya
                              </p>
                            </div>
                            <span
                              className={`font-label text-label-md px-gutter-sm py-0.5 rounded-full shrink-0 ${
                                privacyMode === 'public'
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                              }`}
                            >
                              {privacyMode === 'public' ? 'Publik · Terbuka' : 'Private'}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-gutter-sm">
                            <button
                              type="button"
                              aria-pressed={privacyMode === 'public'}
                              onClick={() => {
                                setPrivacyMode('public');
                                if (myHostedRoom) {
                                  void handleSaveHostRoomSettings('public');
                                }
                              }}
                              className={`min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full transition-colors ${
                                privacyMode === 'public'
                                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                                  : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'
                              }`}
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                public
                              </span>
                              <span className="font-label text-label-lg">Publik</span>
                            </button>
                            <button
                              type="button"
                              aria-pressed={privacyMode === 'private'}
                              onClick={() => {
                                setPrivacyMode('private');
                                if (myHostedRoom) {
                                  void handleSaveHostRoomSettings('private');
                                }
                              }}
                              className={`min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full transition-colors ${
                                privacyMode === 'private'
                                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                                  : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'
                              }`}
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                lock
                              </span>
                              <span className="font-label text-label-lg">Private</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-gutter-sm">
                            <label className="flex flex-col gap-gutter-xs">
                              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                                Judul Room Karaoke
                              </span>
                              <input
                                type="text"
                                value={roomTitleInput}
                                onChange={(e) => setRoomTitleInput(e.target.value)}
                                placeholder="Contoh: Karaoke Malam Santai"
                                maxLength={80}
                                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                              />
                            </label>

                            <label className="flex flex-col gap-gutter-xs">
                              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                                Undang 1 Pengguna Lainnya
                              </span>
                              <input
                                type="text"
                                value={invitedPartnerInput}
                                onChange={(e) => setInvitedPartnerInput(e.target.value)}
                                placeholder="Masukkan 1 nama / alias partner"
                                maxLength={40}
                                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                              />
                            </label>
                          </div>

                          <label className="flex items-center justify-between gap-gutter-sm py-gutter-xs cursor-pointer">
                            <div className="min-w-0">
                              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                                Terima permintaan duet dari pendengar
                              </p>
                              <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                Dibatasi maksimal 1 pengguna duet aktif agar audio tetap sinkron
                              </p>
                            </div>
                            <input
                              type="checkbox"
                              disabled={privacyMode === 'private'}
                              checked={privacyMode === 'public' && allowDuetRequests}
                              onChange={(e) => setAllowDuetRequests(e.target.checked)}
                              className="w-5 h-5 rounded-sm border-light-outline text-light-primary focus:ring-light-primary disabled:opacity-40"
                            />
                          </label>

                          <label className="flex items-center justify-between gap-gutter-sm py-gutter-xs cursor-pointer border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-gutter-sm">
                            <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                              Tampilkan Lirik Otomatis di Panggung
                            </span>
                            <input
                              type="checkbox"
                              checked={showLyrics}
                              onChange={(e) => setShowLyrics(e.target.checked)}
                              className="w-5 h-5 rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
                            />
                          </label>

                          {roomFeedback && (
                            <p className="font-body text-body-sm text-on-success-container bg-success-container px-gutter-md py-gutter-sm rounded-md" role="status">
                              {roomFeedback}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <button
                              type="button"
                              disabled={roomSaving}
                              onClick={() => void handleSaveHostRoomSettings()}
                              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50"
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                {myHostedRoom ? 'save' : 'sensors'}
                              </span>
                              <span>
                                {roomSaving
                                  ? 'Menyimpan...'
                                  : myHostedRoom
                                  ? 'Perbarui Pengaturan Room'
                                  : 'Buka Room Karaoke Duet'}
                              </span>
                            </button>
                            {myHostedRoom && (
                              <button
                                type="button"
                                onClick={() => void onDeleteRoom(myHostedRoom.id)}
                                className="min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
                              >
                                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                  close
                                </span>
                                <span>Tutup Room</span>
                              </button>
                            )}
                          </div>
                        </section>

                        {/* Studio Audio & Microphone Panel */}
                        <AudioSoundSystemPanel audio={audio} mode="karaoke" />
                      </div>
                    )}

                    {/* TAB MIXER: Digital Sound Engineering Mixer, Voice Filter & Pengubah Suara */}
                    {renderedMenuTab === 'mixer' && (
                      <DigitalSoundMixerPanel audio={audio} mode="karaoke" compact />
                    )}

                    {/* TAB 3: MUSIK (Hanya pemilik room) */}
                    {renderedMenuTab === 'musik' && isRoomHost && (
                      <div className="flex flex-col gap-gutter-md">
                        {/* Playlist Search & Private/Public Filter */}
                        <section aria-label="Playlist Musik Karaoke" className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md shadow-sm">
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              Playlist Musik
                            </h2>
                            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {displayedPlaylists.length} playlist
                            </span>
                          </div>

                          <PlaylistSearchFilterBar
                            searchQuery={playlistSearchQuery}
                            onSearchChange={setPlaylistSearchQuery}
                            visibilityFilter={playlistTab}
                            onVisibilityChange={setPlaylistTab}
                            counts={playlistCounts}
                            placeholder="Cari playlist musik, lagu, atau YouTube..."
                            ariaLabel="Filter pencarian playlist musik karaoke"
                          />

                          {displayedPlaylists.length === 0 ? (
                            <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
                              <span className="material-symbols-outlined text-headline-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                                music_off
                              </span>
                              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                                Tidak ada playlist musik yang cocok
                              </p>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                Ubah kata kunci pencarian atau pilih kategori Playlist Pribadi / Publik lainnya.
                              </p>
                              {hasPlaylistFilter && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPlaylistSearchQuery('');
                                    setPlaylistTab('all');
                                  }}
                                  className="min-h-[40px] px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
                                >
                                  Reset Filter
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-col gap-gutter-sm">
                              {displayedPlaylists.map((pl) => {
                                const isCurrent = activePlaylist?.id === pl.id;
                                const isMine = pl.ownerId === userUid || pl.ownerId === 'me';
                                const ytThumb = getYouTubeThumbnailUrl(pl.youtubeVideoId, pl.youtubeUrl);
                                return (
                                  <div
                                    key={pl.id}
                                    className={`w-full rounded-lg border p-3 sm:p-gutter-md flex items-center justify-between gap-2 transition-colors ${
                                      isCurrent
                                        ? 'bg-light-secondary-container/40 dark:bg-dark-secondary-container/40 border-light-primary dark:border-dark-primary'
                                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedPlaylist(pl);
                                        setStageSeconds(0);
                                        const hasYt = Boolean(pl.youtubeVideoId);
                                        setIsPlayingStage(!hasYt);
                                        void audio.setPlaybackActive(!hasYt);
                                      }}
                                      className="flex-1 flex items-center gap-gutter-sm min-w-0 text-left min-h-[44px]"
                                    >
                                      <ResilientImage
                                        src={ytThumb || getKaraokeImage(pl.imageKey)}
                                        alt={pl.name}
                                        fallbackIcon="music_note"
                                        className="w-12 h-12 rounded-md object-cover shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                                          {pl.name}
                                        </h3>
                                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                          {pl.visibility === 'publik' ? 'Publik' : 'Pribadi'}
                                          {pl.visibility === 'publik' && pl.ownerLabel ? ` · Oleh ${pl.ownerLabel}` : ''}
                                          {pl.youtubeVideoId ? ' · YouTube' : ''} · {pl.songsCountLabel}
                                        </p>
                                      </div>
                                    </button>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {isMine && (
                                        <>
                                          <button
                                            type="button"
                                            aria-label={pl.visibility === 'publik' ? 'Ubah ke pribadi' : 'Bagikan ke publik'}
                                            onClick={() =>
                                              void onTogglePlaylistVisibility(
                                                pl.id,
                                                pl.visibility === 'publik' ? 'saya' : 'publik'
                                              )
                                            }
                                            className="w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
                                          >
                                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                              {pl.visibility === 'publik' ? 'public' : 'lock'}
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            aria-label={`Hapus ${pl.name}`}
                                            onClick={() => void onDeletePlaylist(pl.id)}
                                            className="w-10 h-10 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container/40"
                                          >
                                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                              delete
                                            </span>
                                          </button>
                                        </>
                                      )}
                                      <button
                                        type="button"
                                        aria-label={`Putar ${pl.name}`}
                                        onClick={() => {
                                          const hasYt = Boolean(pl.youtubeVideoId);
                                          const nextPlaying = isCurrent ? !isPlayingStage : true;
                                          setSelectedPlaylist(pl);
                                          setStageSeconds(0);
                                          setIsPlayingStage(nextPlaying);
                                          void audio.setPlaybackActive(nextPlaying && !hasYt);
                                          if (hasYt && isCurrent) {
                                            sendYouTubeCommand(nextPlaying ? 'playVideo' : 'pauseVideo');
                                          }
                                        }}
                                        className="w-11 h-11 rounded-full flex items-center justify-center text-light-primary dark:text-dark-primary"
                                      >
                                        <span className="material-symbols-outlined" aria-hidden="true">
                                          {isCurrent && isPlayingStage ? 'pause' : 'play_arrow'}
                                        </span>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                            <button
                              type="button"
                              onClick={() => setShowAddModal(true)}
                              className="w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container"
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                add
                              </span>
                              <span className="font-label text-label-lg">Tambah Playlist</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setIsPlayingStage(true);
                                void audio.setPlaybackActive(!isYouTubeTrack);
                                if (isYouTubeTrack) {
                                  sendYouTubeCommand('playVideo');
                                }
                                if (!isRecording) void startRecording();
                              }}
                              className="w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container"
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                mic
                              </span>
                              <span className="font-label text-label-lg">Mulai Karaoke</span>
                            </button>
                          </div>
                        </section>

                        {/* Ambient Calming Soundscape Therapy Card */}
                        <section
                          aria-label="Musik Penenang Hati"
                          className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm"
                        >
                          <div className="flex items-center gap-gutter-sm">
                            <div className="w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container flex items-center justify-center shrink-0">
                              <span className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                                spa
                              </span>
                            </div>
                            <div>
                              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                                Musik Penenang Hati
                              </h2>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                Pilih suara alam & melodi lembut untuk menemani waktu tenangmu
                              </p>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                            {SOUNDSCAPE_PRESETS.map((preset) => {
                              const isActive = activeSoundscape === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => {
                                    if (!soundscapeRef.current) {
                                      soundscapeRef.current = new CalmingSoundscapeEngine();
                                    }
                                    soundscapeRef.current.setVolume(audio.speakerEnabled ? audio.speakerVolume : 0);
                                    if (isActive) {
                                      soundscapeRef.current.stop();
                                      setActiveSoundscape(null);
                                    } else {
                                      soundscapeRef.current.start(preset.id);
                                      setActiveSoundscape(preset.id);
                                    }
                                  }}
                                  className={`rounded-lg border p-gutter-sm flex items-center justify-between gap-gutter-sm text-left transition-colors ${
                                    isActive
                                      ? 'bg-light-secondary-container/50 dark:bg-dark-secondary-container/50 border-light-primary dark:border-dark-primary'
                                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                                      {preset.title}
                                    </p>
                                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                      {preset.moodLabel}
                                    </p>
                                  </div>
                                  <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">
                                    {isActive ? 'pause_circle' : 'play_circle'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </section>

                        {/* Recording Control & Temporary Recordings List */}
                        <section
                          aria-label="Perekam Karaoke"
                          className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <div className="flex items-center gap-gutter-sm">
                              <div className="w-10 h-10 rounded-full bg-accent-container flex items-center justify-center shrink-0">
                                <span className="material-symbols-outlined material-symbols-filled text-title-lg text-on-accent-container" aria-hidden="true">
                                  mic
                                </span>
                              </div>
                              <div>
                                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                                  Rekam Suara Karaoke
                                </h2>
                                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                  Tersimpan sementara selama di halaman ini
                                </p>
                              </div>
                            </div>
                            <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums px-gutter-sm py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high">
                              {formatTime(recSeconds)}
                            </span>
                          </div>

                          <div className="flex items-center gap-gutter-sm">
                            <button
                              type="button"
                              onClick={() => {
                                if (isRecording) stopRecording();
                                else void startRecording();
                              }}
                              className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full shadow-sm transition-colors ${
                                isRecording
                                  ? 'bg-light-error-container text-light-on-error-container'
                                  : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                              }`}
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                {isRecording ? 'stop_circle' : 'fiber_manual_record'}
                              </span>
                              <span className="font-label text-label-lg">
                                {isRecording ? 'Berhenti Rekam' : 'Mulai Rekam'}
                              </span>
                            </button>
                            {isRecording && (
                              <button
                                type="button"
                                aria-label="Jeda rekaman"
                                onClick={togglePauseRecording}
                                className="w-11 h-11 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center justify-center"
                              >
                                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                                  {isPaused ? 'play_arrow' : 'pause'}
                                </span>
                              </button>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                            <h3 className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                              Rekaman Sementara
                            </h3>
                            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {takes.length} rekaman
                            </span>
                          </div>

                          {downloadFeedback && (
                            <div className="rounded-md bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                check_circle
                              </span>
                              <span className="font-body text-body-sm">{downloadFeedback}</span>
                            </div>
                          )}

                          <div className="flex flex-col gap-gutter-sm">
                            {takes.map((take) => (
                              <article
                                key={take.id}
                                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex items-center justify-between gap-gutter-sm"
                              >
                                <div className="flex items-center gap-gutter-sm min-w-0">
                                  <button
                                    type="button"
                                    aria-label="Putar rekaman sementara"
                                    onClick={() => togglePlayTake(take)}
                                    className="w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0 hover:bg-light-primary-container hover:text-light-on-primary transition-colors"
                                  >
                                    <span className="material-symbols-outlined material-symbols-filled text-title-lg" aria-hidden="true">
                                      {playingTakeId === take.id ? 'pause' : 'play_arrow'}
                                    </span>
                                  </button>
                                  <div className="min-w-0">
                                    <h4 className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                                      {take.title}
                                    </h4>
                                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                                      {take.durationLabel} · Sementara
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-gutter-xs shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadTake(take)}
                                    className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors min-h-[36px]"
                                  >
                                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                      download
                                    </span>
                                    <span className="font-label text-label-md">Unduh</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Hapus rekaman sementara"
                                    onClick={() => setTakes((prev) => prev.filter((t) => t.id !== take.id))}
                                    className="w-9 h-9 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container flex items-center justify-center"
                                  >
                                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                      delete
                                    </span>
                                  </button>
                                </div>
                              </article>
                            ))}
                          </div>
                        </section>
                      </div>
                    )}

                    {/* TAB 4: LIVE (Daftar Pengguna yang Sedang Live Membuka Room Karaoke Publik) */}
                    {renderedMenuTab === 'live' && (
                      <section
                        aria-label="Room Karaoke Publik Live"
                        className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <div className="min-w-0">
                            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              Pengguna Sedang Live Karaoke
                            </h2>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Pilih room karaoke publik yang sedang live untuk bergabung atau berduet
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-400/15 font-label text-label-md text-emerald-700 dark:text-emerald-300 shrink-0 ${
                              publicLiveRooms.length > 0 ? 'lunea-live-badge-glow' : ''
                            }`}
                          >
                            <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                              {publicLiveRooms.length > 0 && (
                                <span className="lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" />
                              )}
                              <span
                                className={`material-symbols-outlined text-title-sm relative ${
                                  publicLiveRooms.length > 0
                                    ? 'lunea-live-icon-glow text-emerald-600 dark:text-emerald-300'
                                    : ''
                                }`}
                              >
                                sensors
                              </span>
                            </span>
                            <span>{publicLiveRooms.length} Live</span>
                          </span>
                        </div>

                        {publicLiveRooms.length === 0 ? (
                          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-center flex flex-col items-center gap-gutter-sm">
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Belum ada pengguna yang sedang live membuka room karaoke publik saat ini.
                            </p>
                            {isRoomHost && !myHostedRoom && (
                              <button
                                type="button"
                                disabled={roomSaving}
                                onClick={() => void handleSaveHostRoomSettings('public')}
                                className="min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50"
                              >
                                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                  sensors
                                </span>
                                <span>Mulai Live Room Publik</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col gap-gutter-sm">
                            {publicLiveRooms.map((room) => {
                              const isMine = room.hostId === userUid || Boolean(room.isMine);
                              const isSelected = activeRoom?.id === room.id;
                              const reqForRoom = duetRequests.find(
                                (r) => r.roomId === room.id && r.requesterId === userUid
                              );
                              const slotOccupied = Boolean(
                                room.activePartnerId && room.activePartnerId !== userUid
                              );
                              const isInvitedUser = Boolean(
                                room.invitedPartnerName &&
                                  (room.invitedPartnerName.toLowerCase() === karaokeDisplayName.toLowerCase() ||
                                    room.invitedPartnerName.toLowerCase() === user.username.toLowerCase())
                              );

                              const liveSnap = karaokePresenceByRoom[room.id];
                              const liveViewerCountForRoom =
                                liveSnap?.totalActive ??
                                (isSelected && room.privacyMode === 'public' ? 1 : 0);

                              return (
                                <article
                                  key={room.id}
                                  className={`rounded-lg border p-3.5 sm:p-gutter-sm flex flex-col gap-gutter-sm transition-colors ${
                                    isSelected
                                      ? 'bg-light-secondary-container/35 dark:bg-dark-secondary-container/35 border-light-primary dark:border-dark-primary'
                                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-gutter-sm min-w-0">
                                      <div className="relative shrink-0">
                                        <AvatarBadge avatarId={room.hostAvatarId} alt={room.hostName} sizeClass="w-10 h-10" />
                                        <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3" aria-hidden="true">
                                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-light-surface-container-lowest dark:border-dark-surface-container animate-pulse" />
                                        </span>
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-gutter-xs flex-wrap">
                                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-400/20 font-label text-label-sm text-emerald-700 dark:text-emerald-300 lunea-live-badge-glow">
                                            <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                                              <span className="lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" />
                                              <span className="material-symbols-outlined text-[14px] relative lunea-live-icon-glow text-emerald-600 dark:text-emerald-300">
                                                sensors
                                              </span>
                                            </span>
                                            LIVE
                                          </span>
                                          <h3 className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                                            {room.title}
                                          </h3>
                                        </div>
                                        <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                          Host: {room.hostName}{isMine ? ' (Kamu)' : ''} · {room.songTitle}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                      <span className="font-label text-label-sm sm:text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                                        {room.activePartnerName ? '2/2 Duet' : '1/2 Terbuka'}
                                      </span>
                                      <span className="inline-flex items-center gap-1 font-label text-label-sm text-emerald-700 dark:text-emerald-300 tabular-nums whitespace-nowrap">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                                        {liveViewerCountForRoom > 0
                                          ? `${liveViewerCountForRoom} aktif live`
                                          : 'Siap disimak'}
                                      </span>
                                    </div>
                                  </div>

                                  {liveSnap && liveSnap.members.length > 0 && (
                                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                      Sedang aktif: {liveSnap.members.map((m) => m.displayName).join(', ')}
                                    </p>
                                  )}

                                  {room.activePartnerName && (
                                    <p className="font-body text-label-sm text-on-success-container bg-success-container/70 px-gutter-sm py-1 rounded-md">
                                      Sedang duet bersama: {room.activePartnerName}
                                    </p>
                                  )}

                                  {!isMine && isInvitedUser && !room.activePartnerId && (
                                    <p className="font-body text-label-sm text-light-primary dark:text-dark-primary">
                                      Kamu diundang khusus oleh host untuk berduet di room ini.
                                    </p>
                                  )}

                                  {!isMine && reqForRoom?.status === 'Ditolak' && !room.activePartnerId && (
                                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                      Permintaan duet sebelumnya ditolak pemilik room.
                                    </p>
                                  )}

                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onSelectRoom(room.id);
                                        if (room.playlistId) {
                                          const matchedPl = playlists.find((p) => p.id === room.playlistId);
                                          if (matchedPl) setSelectedPlaylist(matchedPl);
                                        }
                                      }}
                                      className="flex-1 sm:flex-initial min-h-[44px] px-gutter-md rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
                                    >
                                      {isSelected ? 'Sedang Masuk' : 'Dengarkan Room'}
                                    </button>

                                    {!isMine && room.allowDuetRequests && (
                                      <>
                                        {reqForRoom?.status === 'Menunggu' ? (
                                          <button
                                            type="button"
                                            onClick={() => void onCancelDuetRequest(room.id, reqForRoom.id)}
                                            className="flex-1 sm:flex-initial min-h-[44px] px-gutter-md rounded-full bg-accent-container text-on-accent-container font-label text-label-md whitespace-nowrap"
                                          >
                                            Menunggu · Batalkan
                                          </button>
                                        ) : reqForRoom?.status === 'Disetujui' || room.activePartnerId === userUid ? (
                                          <button
                                            type="button"
                                            onClick={() => onSelectRoom(room.id)}
                                            className="flex-1 sm:flex-initial min-h-[44px] px-gutter-md rounded-full bg-success-container text-on-success-container font-label text-label-md whitespace-nowrap"
                                          >
                                            Disetujui · Duet P2P
                                          </button>
                                        ) : slotOccupied ? (
                                          <span className="font-label text-label-md text-light-on-surface-variant px-gutter-sm">
                                            Slot Duet Terisi (1/1)
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              onSelectRoom(room.id);
                                              if (room.playlistId) {
                                                const matchedPl = playlists.find((p) => p.id === room.playlistId);
                                                if (matchedPl) setSelectedPlaylist(matchedPl);
                                              }
                                              void onRequestDuet(room, duetNoteInput.trim() || undefined);
                                            }}
                                            className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap"
                                          >
                                            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                              front_hand
                                            </span>
                                            <span>
                                              {reqForRoom?.status === 'Ditolak'
                                                ? 'Ajukan Duet Lagi'
                                                : 'Ajukan Duet'}
                                            </span>
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Add Playlist Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">Tambah Playlist</h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Link YouTube (Opsional)
              </span>
              <input
                type="url"
                value={newPlaylistYtUrl}
                onChange={(e) => setNewPlaylistYtUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
              {newPlaylistYtUrl.trim() && !parseYouTubeLink(newPlaylistYtUrl) && (
                <span className="font-body text-body-sm text-light-error">
                  Tautan YouTube belum valid (gunakan youtube.com atau youtu.be).
                </span>
              )}
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Nama Playlist</span>
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="Contoh: Lagu Akustik Favorit"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Jumlah Lagu / Keterangan</span>
              <input
                type="text"
                value={newPlaylistCount}
                onChange={(e) => setNewPlaylistCount(e.target.value)}
                placeholder="Contoh: 15 lagu atau 1 lagu · YouTube"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Visibilitas Playlist
              </span>
              <div className="grid grid-cols-2 gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => setNewPlaylistVisibility('saya')}
                  className={`min-h-[40px] rounded-full font-label text-label-md transition-colors ${
                    newPlaylistVisibility === 'saya'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  Playlist Pribadi
                </button>
                <button
                  type="button"
                  onClick={() => setNewPlaylistVisibility('publik')}
                  className={`min-h-[40px] rounded-full font-label text-label-md transition-colors ${
                    newPlaylistVisibility === 'publik'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  Playlist Publik
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={Boolean(newPlaylistYtUrl.trim() && !parseYouTubeLink(newPlaylistYtUrl))}
              onClick={() => void handleSavePlaylist()}
              className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50"
            >
              Simpan Playlist
            </button>
          </div>
        </div>
      )}

      {/* Karaoke Live Score Result Modal (Single & Duet) */}
      {finalScoreResult && (
        <div
          className="fixed inset-0 z-50 bg-light-inverse-surface/60 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="karaoke-live-score-title"
        >
          <div className="lunea-score-reveal w-full max-w-md rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-xl flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="min-w-0">
                <p className="font-label text-label-md text-emerald-700 dark:text-emerald-300">
                  {finalScoreResult.mode === 'duet' ? 'Live Score Duet' : 'Live Score Single'} · {finalScoreResult.recordedAtLabel}
                </p>
                <h2
                  id="karaoke-live-score-title"
                  className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate"
                >
                  {finalScoreResult.headline}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {finalScoreResult.songTitle}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup skor karaoke"
                onClick={() => setFinalScoreResult(null)}
                className="w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {/* Animated Total Live Score Ring */}
            <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
              <div className="relative w-24 h-24 rounded-full flex flex-col items-center justify-center shrink-0 bg-light-surface-container-lowest dark:bg-dark-surface-container border-2 border-emerald-500 dark:border-emerald-400 lunea-speaker-frame-glow">
                <span className="font-mono text-headline-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400 leading-none">
                  {animatedScoreDisplay}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  dari 100
                </span>
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Predikat
                  </span>
                  <span className="font-headline text-title-lg font-bold text-light-primary dark:text-dark-primary">
                    Grade {finalScoreResult.grade}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Ketepatan Vokal
                  </span>
                  <span className="font-mono text-mono-sm font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {finalScoreResult.vocalScore}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Tempo &amp; Penghayatan
                  </span>
                  <span className="font-mono text-mono-sm font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {finalScoreResult.rhythmScore}%
                  </span>
                </div>
                {typeof finalScoreResult.harmonyScore === 'number' && (
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Harmoni Duet
                    </span>
                    <span className="font-mono text-mono-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {finalScoreResult.harmonyScore}%
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Individual Singer Breakdown (1 card for Single, 2 cards for Duet) */}
            <div
              className={`grid gap-gutter-sm ${
                finalScoreResult.singers.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {finalScoreResult.singers.map((singer, idx) => (
                <div
                  key={`${singer.name}-${idx}`}
                  className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex items-center gap-gutter-sm"
                >
                  <AvatarBadge avatarId={singer.avatarId} alt={singer.name} sizeClass="w-10 h-10" />
                  <div className="min-w-0 flex-1">
                    <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {singer.name}
                    </p>
                    <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {singer.roleLabel}
                    </p>
                  </div>
                  <span className="font-mono text-title-md font-bold tabular-nums text-light-primary dark:text-dark-primary shrink-0">
                    {singer.score}
                  </span>
                </div>
              ))}
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {finalScoreResult.feedback} · Durasi bernyanyi {formatTime(finalScoreResult.durationSec)}
            </p>

            <div className="flex items-center gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  setFinalScoreResult(null);
                  setStageSeconds(0);
                  resetSingingMetrics();
                  setIsPlayingStage(!isYouTubeTrack);
                  void audio.setPlaybackActive(!isYouTubeTrack);
                  if (isYouTubeTrack) {
                    sendYouTubeCommand('seekTo', [0, true]);
                    sendYouTubeCommand('playVideo');
                  }
                }}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  replay
                </span>
                <span>Nyanyi Lagi</span>
              </button>
              <button
                type="button"
                onClick={() => setFinalScoreResult(null)}
                className="min-h-[44px] px-gutter-lg rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
