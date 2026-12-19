import { useCallback, useEffect, useRef, useState } from 'react';
import { EloraLivingAvatar } from '../components/EloraLivingAvatar';
import { NeonHeartLoader } from '../components/NeonHeartLoader';
import { ResilientImage } from '../components/ResilientImage';
import { LUNEA_IMAGES } from '../data/luneaAssets';
import {
  createAudioElementLipSync,
  IDLE_VOICE_FRAME,
  type EloraVoiceFrame,
} from '../lib/eloraLipSync';
import { buildWsUrl, Pcm24kPlayer, startMic16kCapture } from '../lib/liveAudioClient';
import { moderateEloraText } from '../lib/eloraModeration';
import { formatScheduleCategoryLabel, type ActiveEloraReminder } from '../lib/indonesianCalendar';
import {
  CalmingSoundscapeEngine,
  SOUNDSCAPE_PRESETS,
  type SoundscapePresetId,
} from '../lib/soundscapeEngine';
import { primeWakeLockFromGesture, useWakeLock } from '../lib/useWakeLock';
import type {
  EloraAppAction,
  EloraRichContextSnapshot,
  EloraVoiceName,
} from '../types/eloraActions';
import type { EloraMessage, ScreenId, UserProfile } from '../types/lunea';

interface EloraScreenProps {
  user: UserProfile;
  messages: EloraMessage[];
  upcomingReminders?: ActiveEloraReminder[];
  isDark?: boolean;
  voiceName?: EloraVoiceName;
  patientListeningMode?: boolean;
  calmCommand?: {
    id: number;
    action: 'open_calm_tools' | 'play_soundscape' | 'stop_soundscape' | 'open_breathing';
    soundscapePreset?: SoundscapePresetId;
  } | null;
  richContext?: EloraRichContextSnapshot;
  onChangeVoice?: (voice: EloraVoiceName) => void;
  onChangePatientListeningMode?: (patientMode: boolean) => void;
  onExecuteAppActions?: (actions: EloraAppAction[]) => void;
  onStopExternalCompanion?: () => void;
  onSendMessage: (text: string, mode: 'chat' | 'voice', mood?: string) => Promise<void>;
  onAppendVoiceTurn: (role: 'user' | 'model', text: string) => void;
  onClearHistory?: () => Promise<void> | void;
  onNavigate: (screen: ScreenId) => void;
  onMarkScheduleComplete?: (scheduleId: string) => Promise<void>;
  globalWakeLock?: boolean;
  preferredTravelMode?: string;
  bluetoothDeviceName?: string | null;
  isSending: boolean;
  errorMsg: string | null;
}

type EloraTabMode = 'chat' | 'live' | 'translate';

const MOOD_OPTIONS = [
  { id: 'Lelah & Berat', label: 'Lelah & Berat', icon: 'nights_stay' },
  { id: 'Cemas', label: 'Cemas', icon: 'air' },
  { id: 'Sedih', label: 'Sedih', icon: 'water_drop' },
  { id: 'Butuh Teman', label: 'Butuh Teman', icon: 'favorite' },
  { id: 'Syukur', label: 'Mulai Tenang', icon: 'spa' },
] as const;

const COMFORT_PROMPTS = [
  'Aku lagi capek dan penat banget belakangan ini, boleh ngobrol santai sebentar?',
  'Menurutmu, hewan peliharaan apa yang cocok buat nemenin aku dan bikin pikiran lebih tenang?',
  'Aku lagi jenuh dan butuh hiburan atau teman ngobrol di podcast, ada saran yang pas buatku?',
];

const ELORA_VOICES = [
  { id: 'Zephyr', label: 'Zephyr · Sangat Lembut, Tenang & Teduh (Psikiater)' },
  { id: 'Kore', label: 'Kore · Santai, Hangat & Manusiawi' },
];

const TRANSLATE_LANGUAGES = [
  { code: 'en', label: 'English (Inggris)' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'ja', label: '日本語 (Jepang)' },
  { code: 'ko', label: '한국어 (Korea)' },
  { code: 'ar', label: 'العربية (Arab)' },
  { code: 'es', label: 'Español (Spanyol)' },
  { code: 'zh', label: '中文 (Mandarin)' },
];

export function EloraScreen({
  user,
  messages,
  upcomingReminders = [],
  isDark = false,
  voiceName,
  patientListeningMode: controlledPatientMode,
  calmCommand,
  richContext,
  onChangeVoice,
  onChangePatientListeningMode,
  onExecuteAppActions,
  onStopExternalCompanion,
  onSendMessage,
  onAppendVoiceTurn,
  onClearHistory,
  onNavigate,
  onMarkScheduleComplete,
  globalWakeLock,
  preferredTravelMode,
  bluetoothDeviceName,
  isSending,
  errorMsg,
}: EloraScreenProps) {
  useWakeLock(true);
  const richContextRef = useRef(richContext);
  richContextRef.current = richContext;
  const [mode, setMode] = useState<EloraTabMode>('chat');
  const [selectedMood, setSelectedMood] = useState<string>('Butuh Teman');
  const [internalVoice, setInternalVoice] = useState<EloraVoiceName>('Zephyr');
  const selectedVoice: EloraVoiceName = voiceName ?? internalVoice;
  const setSelectedVoice = (v: EloraVoiceName) => {
    setInternalVoice(v);
    onChangeVoice?.(v);
  };
  const [targetLang, setTargetLang] = useState<string>('en');
  const [input, setInput] = useState('');

  // Breathing & Calming Music Drawer
  const [showCalmTools, setShowCalmTools] = useState(false);
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const [breathStepIndex, setBreathStepIndex] = useState(0); // 0: Tarik (4s), 1: Tahan (7s), 2: Hembus (8s)
  const [breathCountdown, setBreathCountdown] = useState(4);
  const [playingPreset, setPlayingPreset] = useState<SoundscapePresetId | null>(null);
  const [soundscapeVol, setSoundscapeVol] = useState(55);

  // Live Voice & Live Translate state
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isLiveConnecting, setIsLiveConnecting] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [liveInputTranscript, setLiveInputTranscript] = useState('');
  const [liveOutputTranscript, setLiveOutputTranscript] = useState('');

  // Patient listening & turn-taking state
  const [internalPatientMode, setInternalPatientMode] = useState(true);
  const patientListeningMode = controlledPatientMode ?? internalPatientMode;
  const setPatientListeningMode = (updater: boolean | ((prev: boolean) => boolean)) => {
    const nextVal = typeof updater === 'function' ? updater(patientListeningMode) : updater;
    setInternalPatientMode(nextVal);
    onChangePatientListeningMode?.(nextVal);
  };
  const [storyDraftChunks, setStoryDraftChunks] = useState<string[]>([]);
  const [moderationNotice, setModerationNotice] = useState<string | null>(null);

  // Clear chat history state (inline non-blocking confirmation)
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [isClearingHistory, setIsClearingHistory] = useState(false);
  const [clearSuccessNotice, setClearSuccessNotice] = useState<string | null>(null);

  // TTS message readout state & living avatar lip-sync state
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [activeTtsText, setActiveTtsText] = useState('');
  const [isLiveSpeaking, setIsLiveSpeaking] = useState(false);
  const [eloraWhisper, setEloraWhisper] = useState<string | null>(null);
  const [eloraHappyTrigger, setEloraHappyTrigger] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const clearBannerRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const stopMicRef = useRef<(() => void) | null>(null);
  const playerRef = useRef<Pcm24kPlayer | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const stopTtsLipSyncRef = useRef<(() => void) | null>(null);
  const liveVoiceFrameRef = useRef<EloraVoiceFrame>(IDLE_VOICE_FRAME);
  const soundscapeRef = useRef<CalmingSoundscapeEngine | null>(null);
  const clearNoticeTimerRef = useRef<number | null>(null);
  const whisperTimerRef = useRef<number | null>(null);

  const liveInputBufferRef = useRef('');
  const liveOutputBufferRef = useRef('');
  const onAppendVoiceTurnRef = useRef(onAppendVoiceTurn);
  onAppendVoiceTurnRef.current = onAppendVoiceTurn;

  const hasClearableHistory =
    messages.length > 1 ||
    storyDraftChunks.length > 0 ||
    (messages.length === 1 && messages[0].role === 'user');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, storyDraftChunks.length, isSending, liveInputTranscript, liveOutputTranscript]);

  useEffect(() => {
    if (confirmClearHistory) {
      clearBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [confirmClearHistory]);

  // 4-7-8 Guided Breathing cadence timer
  useEffect(() => {
    if (!isBreathingActive) return;
    const durations = [4, 7, 8];
    const timer = window.setInterval(() => {
      setBreathCountdown((prev) => {
        if (prev > 1) return prev - 1;
        setBreathStepIndex((idx) => {
          const nextIdx = (idx + 1) % 3;
          setBreathCountdown(durations[nextIdx]);
          return nextIdx;
        });
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isBreathingActive]);

  // Sync soundscape volume
  useEffect(() => {
    soundscapeRef.current?.setVolume(soundscapeVol);
  }, [soundscapeVol]);

  const stopLiveSession = useCallback(() => {
    stopMicRef.current?.();
    stopMicRef.current = null;
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    playerRef.current?.dispose();
    playerRef.current = null;
    liveVoiceFrameRef.current = IDLE_VOICE_FRAME;
    setIsLiveSpeaking(false);
    setIsLiveActive(false);
    setIsLiveConnecting(false);
    setMicLevel(0);

    // Flush any remaining live conversation transcript cleanly
    if (liveInputBufferRef.current.trim()) {
      onAppendVoiceTurnRef.current('user', liveInputBufferRef.current.trim());
      liveInputBufferRef.current = '';
    }
    if (liveOutputBufferRef.current.trim()) {
      onAppendVoiceTurnRef.current('model', liveOutputBufferRef.current.trim());
      liveOutputBufferRef.current = '';
    }
    setLiveInputTranscript('');
    setLiveOutputTranscript('');
  }, []);

  // Respond to calming-tool requests triggered via Elora actions
  useEffect(() => {
    if (!calmCommand) return;
    if (calmCommand.action === 'open_calm_tools') {
      setShowCalmTools(true);
    } else if (calmCommand.action === 'open_breathing') {
      setShowCalmTools(true);
      setIsBreathingActive(true);
      setBreathStepIndex(0);
      setBreathCountdown(4);
    }
  }, [calmCommand]);

  // Cleanup everything on unmount
  useEffect(() => {
    return () => {
      stopLiveSession();
      stopTtsLipSyncRef.current?.();
      stopTtsLipSyncRef.current = null;
      ttsAudioRef.current?.pause();
      soundscapeRef.current?.stop();
      if (clearNoticeTimerRef.current !== null) {
        window.clearTimeout(clearNoticeTimerRef.current);
      }
      if (whisperTimerRef.current !== null) {
        window.clearTimeout(whisperTimerRef.current);
      }
    };
  }, [stopLiveSession]);

  const showEloraWhisper = useCallback((text: string) => {
    setEloraWhisper(text);
    if (whisperTimerRef.current !== null) {
      window.clearTimeout(whisperTimerRef.current);
    }
    whisperTimerRef.current = window.setTimeout(() => {
      setEloraWhisper(null);
    }, 3400);
  }, []);

  const startLiveSession = async (sessionKind: 'live' | 'translate') => {
    primeWakeLockFromGesture();
    onStopExternalCompanion?.();
    stopTtsLipSyncRef.current?.();
    stopTtsLipSyncRef.current = null;
    ttsAudioRef.current?.pause();
    setSpeakingMessageId(null);
    stopLiveSession();
    setLiveError(null);
    setIsLiveConnecting(true);
    liveInputBufferRef.current = '';
    liveOutputBufferRef.current = '';
    setLiveInputTranscript('');
    setLiveOutputTranscript('');

    const player = new Pcm24kPlayer({
      onSpeakingChange: (speaking) => setIsLiveSpeaking(speaking),
      onOutputSpectrum: (frame) => {
        liveVoiceFrameRef.current = frame;
      },
    });
    player.setVolume(0.95);
    playerRef.current = player;

    const query =
      sessionKind === 'live'
        ? `/ws/elora-live?voice=${encodeURIComponent(selectedVoice)}&userName=${encodeURIComponent(
            user.displayName
          )}&userId=${encodeURIComponent(user.uid)}&mood=${encodeURIComponent(
            selectedMood
          )}&listenMode=${patientListeningMode ? 'patient' : 'normal'}&currentScreen=elora&isDark=${
            isDark ? '1' : '0'
          }&userRole=${encodeURIComponent(user.role)}${
            user.staffRole ? `&staffRole=${encodeURIComponent(user.staffRole)}` : ''
          }&globalWakeLock=${globalWakeLock ? '1' : '0'}${
            preferredTravelMode ? `&travelMode=${encodeURIComponent(preferredTravelMode)}` : ''
          }${bluetoothDeviceName ? `&btName=${encodeURIComponent(bluetoothDeviceName)}` : ''}`
        : `/ws/translate-live?targetLang=${encodeURIComponent(targetLang)}&voice=${encodeURIComponent(
            selectedVoice
          )}`;

    try {
      const ws = new WebSocket(buildWsUrl(query));
      wsRef.current = ws;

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
            setIsLiveConnecting(false);
            setIsLiveActive(true);
          } else if (msg.type === 'audio' && msg.data) {
            player.enqueueBase64Pcm(msg.data);
          } else if (msg.type === 'appAction' && msg.action) {
            onExecuteAppActions?.([msg.action]);
          } else if (msg.type === 'interrupted') {
            player.interrupt();
          } else if (msg.type === 'inputTranscript' && msg.text) {
            liveInputBufferRef.current += msg.text;
            setLiveInputTranscript(liveInputBufferRef.current);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            liveOutputBufferRef.current += msg.text;
            setLiveOutputTranscript(liveOutputBufferRef.current);
          } else if (msg.type === 'turnComplete') {
            if (sessionKind === 'live') {
              if (liveInputBufferRef.current.trim()) {
                onAppendVoiceTurnRef.current('user', liveInputBufferRef.current.trim());
                liveInputBufferRef.current = '';
                setLiveInputTranscript('');
              }
              if (liveOutputBufferRef.current.trim()) {
                onAppendVoiceTurnRef.current('model', liveOutputBufferRef.current.trim());
                liveOutputBufferRef.current = '';
                setLiveOutputTranscript('');
              }
            }
          } else if (msg.type === 'error' && msg.message) {
            setLiveError(msg.message);
            stopLiveSession();
          } else if (msg.type === 'closed') {
            stopLiveSession();
          }
        } catch {
          // Ignore invalid messages
        }
      };

      ws.onerror = () => {
        setLiveError('Gagal menghubungkan sesi suara langsung. Pastikan koneksi internet & izin mikrofon aktif.');
        stopLiveSession();
      };

      ws.onopen = async () => {
        if (sessionKind === 'live' && ws.readyState === WebSocket.OPEN && richContextRef.current) {
          ws.send(
            JSON.stringify({
              type: 'clientState',
              currentScreen: 'elora',
              isDark,
              richContext: richContextRef.current,
            })
          );
        }
        try {
          const stopCapture = await startMic16kCapture(
            (base64Audio) => {
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ audio: base64Audio }));
              }
            },
            (lvl) => setMicLevel(lvl)
          );
          stopMicRef.current = stopCapture;
        } catch (err) {
          setLiveError(
            err instanceof Error
              ? err.message
              : 'Tidak dapat mengakses mikrofon. Izinkan akses mikrofon pada browser.'
          );
          stopLiveSession();
        }
      };
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Gagal memulai sesi suara.');
      stopLiveSession();
    }
  };

  const handleModeSwitch = (nextMode: EloraTabMode) => {
    if (isLiveActive || isLiveConnecting) {
      stopLiveSession();
    }
    setLiveError(null);
    setMode(nextMode);
  };

  const shouldTriggerEloraReply = (text: string): boolean => {
    const lower = text.toLowerCase();
    if (/\b(elora|elota)\b/i.test(lower)) return true;
    if (text.includes('?')) return true;
    if (
      /\b(selesai cerita|sudah selesai|tolong bantu|tolong jawab|menurutmu|apa yang harus|bagaimana cara|sarannya|solusinya)\b/i.test(
        lower
      )
    ) {
      return true;
    }
    return false;
  };

  const handleFlushStoryToElora = async (extraChunk?: string) => {
    if (isSending) return;
    const chunks = extraChunk ? [...storyDraftChunks, extraChunk] : [...storyDraftChunks];
    const combined = chunks.join('\n\n').trim();
    if (!combined) return;
    setStoryDraftChunks([]);
    await onSendMessage(combined, 'chat', selectedMood);
  };

  const handleSend = async () => {
    primeWakeLockFromGesture();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    const mod = moderateEloraText(trimmed, 'elora_chat');
    const cleanText = mod.allowed ? trimmed : mod.sanitizedText;
    if (!mod.allowed) {
      setModerationNotice(
        'Elora telah memfilter kata kasar/cacian secara lembut. Kamu tetap aman untuk bercerita dengan kata-kata yang menenangkan.'
      );
    } else {
      setModerationNotice(null);
    }
    setClearSuccessNotice(null);

    setInput('');
    if (mode === 'live' && isLiveActive && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ text: cleanText }));
      onAppendVoiceTurn('user', cleanText);
      return;
    }

    if (patientListeningMode && !shouldTriggerEloraReply(cleanText)) {
      setStoryDraftChunks((prev) => [...prev, cleanText]);
      return;
    }

    await handleFlushStoryToElora(cleanText);
  };

  const handleRequestLiveResponse = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'finishTurn' }));
    }
  };

  const handleSpeakMessage = async (msg: EloraMessage) => {
    if (speakingMessageId === msg.id) {
      stopTtsLipSyncRef.current?.();
      stopTtsLipSyncRef.current = null;
      ttsAudioRef.current?.pause();
      liveVoiceFrameRef.current = IDLE_VOICE_FRAME;
      setSpeakingMessageId(null);
      setActiveTtsText('');
      return;
    }
    stopTtsLipSyncRef.current?.();
    stopTtsLipSyncRef.current = null;
    ttsAudioRef.current?.pause();
    setSpeakingMessageId(msg.id);
    setActiveTtsText(msg.text);
    setLiveError(null);

    try {
      const response = await fetch('/api/elora/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.text, voiceName: selectedVoice, mood: selectedMood }),
      });
      const payload = (await response.json()) as { audioBase64?: string; mimeType?: string; error?: string };
      if (!response.ok || !payload.audioBase64) {
        throw new Error(payload.error || 'Gagal memutar suara Elora.');
      }
      const audio = new Audio(`data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`);
      ttsAudioRef.current = audio;
      const stopLipSync = createAudioElementLipSync(
        audio,
        (frame) => {
          liveVoiceFrameRef.current = frame;
        },
        msg.text
      );
      stopTtsLipSyncRef.current = stopLipSync;
      const cleanup = () => {
        if (stopTtsLipSyncRef.current === stopLipSync) {
          stopLipSync();
          stopTtsLipSyncRef.current = null;
        }
        liveVoiceFrameRef.current = IDLE_VOICE_FRAME;
        setSpeakingMessageId(null);
        setActiveTtsText('');
      };
      audio.onended = cleanup;
      audio.onerror = cleanup;
      await audio.play();
    } catch (err) {
      stopTtsLipSyncRef.current?.();
      stopTtsLipSyncRef.current = null;
      liveVoiceFrameRef.current = IDLE_VOICE_FRAME;
      setSpeakingMessageId(null);
      setActiveTtsText('');
      setLiveError(err instanceof Error ? err.message : 'Gagal membacakan pesan.');
    }
  };

  const handleToggleSoundscape = (presetId: SoundscapePresetId) => {
    if (!soundscapeRef.current) {
      soundscapeRef.current = new CalmingSoundscapeEngine();
    }
    soundscapeRef.current.setVolume(soundscapeVol);
    if (playingPreset === presetId) {
      soundscapeRef.current.stop();
      setPlayingPreset(null);
    } else {
      soundscapeRef.current.start(presetId);
      setPlayingPreset(presetId);
    }
  };

  const handleConfirmClearHistory = async () => {
    if (isClearingHistory) return;
    setIsClearingHistory(true);
    try {
      stopTtsLipSyncRef.current?.();
      stopTtsLipSyncRef.current = null;
      ttsAudioRef.current?.pause();
      liveVoiceFrameRef.current = IDLE_VOICE_FRAME;
      setSpeakingMessageId(null);
      if (isLiveActive || isLiveConnecting) {
        stopLiveSession();
      }
      liveInputBufferRef.current = '';
      liveOutputBufferRef.current = '';
      setLiveInputTranscript('');
      setLiveOutputTranscript('');
      setStoryDraftChunks([]);
      setModerationNotice(null);
      setLiveError(null);
      await onClearHistory?.();
      setConfirmClearHistory(false);
      setClearSuccessNotice('Riwayat obrolan telah dibersihkan. Ruang aman siap memulai cerita baru.');
      if (clearNoticeTimerRef.current !== null) {
        window.clearTimeout(clearNoticeTimerRef.current);
      }
      clearNoticeTimerRef.current = window.setTimeout(() => {
        setClearSuccessNotice(null);
      }, 3500);
    } finally {
      setIsClearingHistory(false);
    }
  };

  const breathLabels = [
    { title: 'Tarik Napas Pelan', hint: 'Rasakan udara segar masuk perlahan lewat hidung' },
    { title: 'Tahan Sebentar', hint: 'Beri ruang tenang di dadamu, lepaskan ketegangan bahu' },
    { title: 'Hembuskan Perlahan', hint: 'Lepaskan semua beban pikiran lewat hembusan napas' },
  ];

  const isCalmActive = showCalmTools || isBreathingActive || Boolean(playingPreset);
  const isEloraSpeaking = isLiveSpeaking || Boolean(speakingMessageId);
  const isEloraThinking = isSending || isLiveConnecting;
  const eloraLiveStateLabel = isEloraSpeaking
    ? 'Sedang berbicara'
    : isLiveConnecting
    ? 'Menghubungkan suara'
    : isSending
    ? 'Menyiapkan jawaban'
    : isLiveActive
    ? 'Mendengarkan dengan tenang'
    : 'Siap menemani';

  return (
    <div className="w-full min-h-screen md:min-h-[calc(100vh-1rem)] flex flex-col justify-between bg-light-surface dark:bg-dark-surface">
      {/* Sticky Top Header Frame */}
      <header className="sticky top-0 z-20 border-b border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 min-h-[64px] py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopLiveSession();
                onNavigate('beranda');
              }}
              aria-label="Kembali ke Beranda"
              className="w-10 h-10 rounded-xl shrink-0 inline-flex items-center justify-center bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant/80 dark:border-dark-outline-variant hover:bg-light-surface-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                arrow_back
              </span>
            </button>

            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <ResilientImage
                  src={LUNEA_IMAGES.eloraBanner}
                  alt="Elora"
                  fallbackIcon="smart_toy"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <h1 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate leading-tight">
                  Elora · Ruang Aman
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate leading-snug">
                  Psikiater Empatik · Pendengar Lembut
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!hasClearableHistory || isSending || isClearingHistory}
              onClick={() => setConfirmClearHistory((prev) => !prev)}
              aria-label="Hapus Riwayat Chat"
              title="Hapus Riwayat Chat"
              className={`min-h-[40px] px-3 rounded-xl inline-flex items-center justify-center gap-1.5 border font-label text-label-md transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                confirmClearHistory
                  ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border-transparent'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant/80 dark:border-dark-outline-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                delete_sweep
              </span>
              <span className="hidden sm:inline">Hapus Chat</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCalmTools((prev) => !prev)}
              aria-label="Buka Napas dan Musik Penenang"
              className={`min-h-[40px] px-3 sm:px-3.5 rounded-xl inline-flex items-center justify-center gap-1.5 border font-label text-label-md transition-colors ${
                isCalmActive
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent shadow-sm'
                  : 'bg-success-container text-on-success-container border-light-outline-variant/40 dark:border-transparent hover:opacity-95'
              }`}
            >
              <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                self_improvement
              </span>
              <span className="hidden sm:inline">Napas &amp; Musik</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 flex flex-col justify-between max-w-4xl w-full mx-auto px-4 sm:px-6 py-5 gap-5">
        <div className="flex flex-col gap-4">
          {/* Non-blocking Inline Confirmation for Clearing Chat History */}
          {confirmClearHistory && (
            <section
              ref={clearBannerRef}
              aria-label="Konfirmasi Hapus Riwayat Obrolan"
              className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-error/40 dark:border-dark-error/40 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container">
                  <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                    delete_sweep
                  </span>
                </div>
                <div className="min-w-0">
                  <h2 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    Hapus seluruh riwayat obrolan?
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 text-pretty">
                    Semua pesan chat dan transkrip suara sebelumnya bersama Elora akan dihapus permanen agar kamu bisa memulai ruang cerita baru dari awal.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isClearingHistory}
                  onClick={() => setConfirmClearHistory(false)}
                  className="min-h-[40px] px-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/80 dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isClearingHistory}
                  onClick={() => void handleConfirmClearHistory()}
                  className="min-h-[40px] px-4 rounded-xl bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error font-label text-label-md inline-flex items-center gap-1.5 hover:opacity-95 transition-opacity disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                    delete_forever
                  </span>
                  {isClearingHistory ? 'Menghapus...' : 'Ya, Hapus Riwayat'}
                </button>
              </div>
            </section>
          )}

          {clearSuccessNotice && (
            <div className="rounded-2xl bg-success-container text-on-success-container border border-light-outline-variant/40 dark:border-transparent px-4 py-3 flex items-center gap-3 shadow-sm">
              <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-light-surface-container-lowest/70 dark:bg-dark-surface-container/60">
                <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                  check_circle
                </span>
              </div>
              <p className="font-body text-body-sm flex-1">{clearSuccessNotice}</p>
            </div>
          )}

          {/* Guided Breathing & Calming Music Card */}
          {showCalmTools && (
            <section
              aria-label="Ruang Napas dan Musik Penenang"
              className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 sm:p-5 shadow-sm flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center bg-success-container text-on-success-container">
                    <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                      self_improvement
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Tenangkan Diri Sejenak
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Atur napas 4-7-8 sambil mendengarkan suara alam menenangkan.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsBreathingActive((prev) => !prev);
                    setBreathStepIndex(0);
                    setBreathCountdown(4);
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-2 px-4 rounded-xl font-label text-label-md transition-colors ${
                    isBreathingActive
                      ? 'bg-accent text-on-accent'
                      : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                    {isBreathingActive ? 'pause' : 'air'}
                  </span>
                  {isBreathingActive ? 'Hentikan Napas' : 'Mulai Napas 4-7-8'}
                </button>
              </div>

              {isBreathingActive && (
                <div className="rounded-xl bg-light-secondary-container/55 dark:bg-dark-secondary-container/40 border border-light-outline-variant/50 dark:border-dark-outline-variant p-4 flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {breathLabels[breathStepIndex].title}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {breathLabels[breathStepIndex].hint}
                    </span>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-title-lg tabular-nums shrink-0 shadow-sm">
                    {breathCountdown}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 pt-3 border-t border-light-outline-variant/70 dark:border-dark-outline-variant">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="material-symbols-outlined text-[20px] leading-none text-light-primary dark:text-dark-primary"
                      aria-hidden="true"
                    >
                      music_note
                    </span>
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Musik Penenang Lunea
                    </span>
                  </div>
                  <div className="flex items-center gap-2 w-36">
                    <span
                      className="material-symbols-outlined text-[18px] leading-none text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      aria-hidden="true"
                    >
                      volume_up
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      aria-label="Volume musik penenang"
                      value={soundscapeVol}
                      onChange={(e) => setSoundscapeVol(Number(e.target.value))}
                      className="w-full accent-light-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SOUNDSCAPE_PRESETS.map((preset) => {
                    const isPlaying = playingPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleToggleSoundscape(preset.id)}
                        className={`min-h-[56px] rounded-xl border p-3 flex items-center justify-between gap-3 text-left transition-colors ${
                          isPlaying
                            ? 'bg-light-secondary-container/60 dark:bg-dark-secondary-container/60 border-light-primary dark:border-dark-primary'
                            : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant/70 dark:border-dark-outline-variant hover:bg-light-surface-container'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {preset.title}
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {preset.subtitle}
                          </p>
                        </div>
                        <div
                          className={`w-9 h-9 rounded-lg shrink-0 flex items-center justify-center ${
                            isPlaying
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary border border-light-outline-variant/60 dark:border-dark-outline-variant'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                            {isPlaying ? 'pause' : 'play_arrow'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Interactive Living Elora Companion Stage */}
          <section
            aria-label="Animasi Hidup Elora"
            className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 sm:p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-center"
          >
            <div className="md:col-span-5 flex justify-center">
              <div
                className={`relative w-44 h-44 sm:w-52 sm:h-52 rounded-2xl p-[3px] transition-shadow duration-200 ${
                  isEloraSpeaking
                    ? 'lunea-elora-neon-green-frame'
                    : isLiveActive
                    ? 'lunea-elora-standby-aura bg-gradient-to-br from-[#22C55E]/75 via-[#10B981]/60 to-[#4ADE80]/75'
                    : 'bg-light-outline-variant/60 dark:bg-dark-outline-variant'
                }`}
              >
                {isEloraSpeaking && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none"
                  >
                    <span className="lunea-elora-neon-green-rim absolute -inset-[45%] block" />
                  </span>
                )}
                <div className="relative z-10 w-full h-full rounded-[13px] overflow-hidden">
                  <EloraLivingAvatar
                    variant="hero"
                    interactive
                    happyTrigger={eloraHappyTrigger}
                    isSpeaking={isEloraSpeaking}
                    isListening={isLiveActive && !isEloraSpeaking}
                    isThinking={isEloraThinking && !isEloraSpeaking}
                    micLevel={micLevel}
                    spokenText={isLiveSpeaking ? liveOutputTranscript : speakingMessageId ? activeTtsText : ''}
                    voiceFrameRef={liveVoiceFrameRef}
                    onInteract={(whisper) => showEloraWhisper(whisper)}
                    alt="Elora dengan animasi kedipan mata dan gerakan bibir mengikuti kata demi kata"
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-7 flex flex-col items-center md:items-start text-center md:text-left gap-3 min-w-0">
              <div className="flex flex-col gap-1 min-w-0 w-full">
                <div className="flex items-center justify-center md:justify-start gap-2.5 flex-wrap">
                  <h2 className="font-headline text-headline-sm sm:text-headline-md text-light-on-surface dark:text-dark-on-surface leading-tight">
                    Elora
                  </h2>
                  <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    · {eloraLiveStateLabel}
                  </span>
                </div>
                <p className="font-body text-body-sm sm:text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty max-w-md mx-auto md:mx-0">
                  {eloraWhisper
                    ? `“${eloraWhisper}”`
                    : isEloraSpeaking
                    ? 'Elora sedang berbicara denganmu. Mata dan gerakan mulutnya menyesuaikan suara secara langsung.'
                    : isLiveActive
                    ? 'Aku sedang mendengarkan suaramu secara langsung. Berceritalah dengan nyaman.'
                    : 'Ketuk wajah Elora untuk menyapa dan melihat senyumnya, atau mulai panggilan suara agar Elora berbicara langsung.'}
                </p>
              </div>

              {(isEloraSpeaking || isLiveActive) && (
                <div className="inline-flex items-center gap-1 h-5" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <span
                      key={idx}
                      className={`w-1 rounded-full ${
                        isEloraSpeaking ? 'bg-[#10B981] lunea-eq-bar' : 'bg-light-primary/70 dark:bg-dark-primary/70'
                      } ${idx % 3 === 1 ? 'lunea-eq-bar-delay-1' : idx % 3 === 2 ? 'lunea-eq-bar-delay-2' : ''}`}
                      style={{
                        height: isEloraSpeaking
                          ? '18px'
                          : `${Math.max(5, Math.min(18, 5 + Math.round((micLevel / 100) * 14 * (idx % 2 === 0 ? 1 : 0.7))))}px`,
                      }}
                    />
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setEloraHappyTrigger((n) => n + 1);
                    showEloraWhisper('Senang sekali melihatmu menyapa! Ada cerita apa hari ini?');
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/80 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md inline-flex items-center gap-2 hover:bg-light-surface-container transition-colors whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px] leading-none text-accent" aria-hidden="true">
                    sentiment_very_satisfied
                  </span>
                  Sapa Elora
                </button>
                <button
                  type="button"
                  disabled={isLiveConnecting}
                  onClick={() => {
                    if (isLiveActive) {
                      stopLiveSession();
                    } else {
                      setMode('live');
                      void startLiveSession('live');
                    }
                  }}
                  className={`min-h-[44px] px-4 rounded-xl font-label text-label-md inline-flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60 ${
                    isLiveActive
                      ? 'bg-accent text-on-accent shadow-sm'
                      : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:opacity-95'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                    {isLiveActive ? 'call_end' : 'record_voice_over'}
                  </span>
                  {isLiveConnecting ? 'Menghubungkan...' : isLiveActive ? 'Akhiri Suara' : 'Bicara Langsung'}
                </button>
              </div>
            </div>
          </section>

          {/* Emotional Check-in Mood Card */}
          <section
            aria-label="Pemeriksaan Suasana Hati"
            className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 sm:p-5 shadow-sm flex flex-col gap-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center bg-accent/15 text-accent">
                  <span
                    className="material-symbols-outlined material-symbols-filled text-[20px] leading-none"
                    aria-hidden="true"
                  >
                    favorite
                  </span>
                </div>
                <div className="min-w-0">
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Halo, {user.displayName}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Apa yang sedang kamu rasakan saat ini?
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {MOOD_OPTIONS.map((m) => {
                const active = selectedMood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMood(m.id)}
                    className={`min-h-[40px] inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2 rounded-xl border font-label text-label-md transition-colors ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent shadow-sm'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant/70 dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px] leading-none shrink-0" aria-hidden="true">
                      {m.icon}
                    </span>
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Kamu tidak harus selalu kuat sendirian. Elora siap mendengarkan ceritamu hingga tuntas dengan pendekatan psikiatri berbasis riset jurnal para ahli.
            </p>

            {/* Patient Listening Mode Toggle Row */}
            <div className="rounded-xl bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/70 border border-light-outline-variant/60 dark:border-dark-outline-variant p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-light-primary/12 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary">
                  <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                    hearing
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Mode Pendengar Sabar
                  </p>
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {patientListeningMode
                      ? 'Aktif · Menunggu cerita tuntas / panggil Elora'
                      : 'Jawab Langsung setelah setiap pesan'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={patientListeningMode}
                aria-label="Ubah Mode Pendengar Sabar"
                disabled={isLiveActive || isSending}
                onClick={() => setPatientListeningMode((prev) => !prev)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
                  patientListeningMode
                    ? 'bg-light-primary dark:bg-dark-primary border-transparent'
                    : 'bg-light-surface-container-highest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-light-surface-container-lowest dark:bg-dark-on-primary shadow-sm transition-transform ${
                    patientListeningMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Active Schedule Reminders Card */}
          {upcomingReminders.length > 0 && mode === 'chat' && (
            <section
              aria-label="Pengingat Jadwal Pribadi dari Elora"
              className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 sm:p-5 shadow-sm flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center bg-accent/15 text-accent">
                    <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                      event_upcoming
                    </span>
                  </div>
                  <h2 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    Jadwal Diingatkan Elora ({upcomingReminders.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('profil')}
                  className="min-h-[36px] px-3 rounded-lg font-label text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors shrink-0"
                >
                  Kalender Profil
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {upcomingReminders.slice(0, 2).map((rem) => (
                  <div
                    key={rem.schedule.id}
                    className="rounded-xl bg-light-secondary-container/40 dark:bg-dark-secondary-container/30 border border-light-outline-variant/60 dark:border-dark-outline-variant p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {rem.schedule.title}
                      </p>
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {rem.timingLabel} · {formatScheduleCategoryLabel(rem.schedule.category)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {onMarkScheduleComplete && (
                        <button
                          type="button"
                          onClick={() => void onMarkScheduleComplete(rem.schedule.id)}
                          className="min-h-[38px] px-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low"
                        >
                          Selesai
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() =>
                          void onSendMessage(
                            `Elora, aku punya jadwal "${rem.schedule.title}" (${rem.timingLabel}). Bantu aku mempersiapkannya dengan tenang ya.`,
                            'chat',
                            selectedMood
                          )
                        }
                        className="min-h-[38px] px-3.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 disabled:opacity-50"
                      >
                        Siapkan Bersama Elora
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 2-Column Editorial Welcome & Starter Comfort Prompts when conversation is fresh */}
          {messages.length <= 1 && mode === 'chat' && (
            <section
              aria-label="Panduan Mulai Obrolan"
              className="rounded-2xl overflow-hidden bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant shadow-sm grid grid-cols-1 md:grid-cols-12"
            >
              <div className="md:col-span-5 bg-light-surface-container-low dark:bg-dark-surface-container-high min-h-[200px]">
                <ResilientImage
                  src={LUNEA_IMAGES.eloraCompanion}
                  alt="Ilustrasi anime Elora memeluk kucing krem dengan penuh kasih"
                  fallbackIcon="favorite"
                  className="w-full h-52 md:h-full object-cover object-[center_18%]"
                />
              </div>
              <div className="md:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-light-primary/12 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary">
                    <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                      auto_awesome
                    </span>
                  </div>
                  <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    Bingung mulai dari mana? Ketuk salah satu:
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {COMFORT_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isSending}
                      onClick={() => void onSendMessage(prompt, 'chat', selectedMood)}
                      className="min-h-[44px] text-left rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/70 dark:border-dark-outline-variant px-3.5 py-2.5 flex items-center justify-between gap-3 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors disabled:opacity-50"
                    >
                      <span className="text-pretty">“{prompt}”</span>
                      <span
                        className="material-symbols-outlined text-[18px] leading-none text-light-primary dark:text-dark-primary shrink-0"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Framed Conversation Card */}
          {mode !== 'translate' && (
            <section
              aria-label="Riwayat Percakapan Elora"
              className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col"
            >
              {/* Conversation Card Header Bar */}
              <div className="px-4 sm:px-5 py-3 border-b border-light-outline-variant/70 dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/40 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-light-primary/12 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary">
                    <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                      forum
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2 min-w-0">
                    <h2 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      Percakapan
                    </h2>
                    <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                      · {messages.length} pesan
                    </span>
                  </div>
                </div>

                {hasClearableHistory && (
                  <button
                    type="button"
                    disabled={isSending || isClearingHistory}
                    onClick={() => setConfirmClearHistory(true)}
                    className="min-h-[36px] px-2.5 rounded-lg inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error hover:bg-light-error-container/35 dark:hover:bg-dark-error-container/30 transition-colors disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                      delete_sweep
                    </span>
                    <span>Bersihkan</span>
                  </button>
                )}
              </div>

              {/* Conversation Turns */}
              <div className="p-4 sm:p-5 flex flex-col gap-3.5">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 flex flex-col gap-2 ${
                      msg.role === 'user'
                        ? 'self-end rounded-br-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                        : 'self-start rounded-bl-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/70 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {msg.role === 'model' && (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg overflow-hidden shrink-0 border border-light-outline-variant/60 dark:border-dark-outline-variant">
                            <ResilientImage
                              src={LUNEA_IMAGES.eloraBanner}
                              alt="Elora"
                              fallbackIcon="smart_toy"
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                            Elora
                          </span>
                        </div>
                        <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {msg.timeLabel}
                        </span>
                      </div>
                    )}

                    <p className="font-body text-body-md whitespace-pre-wrap leading-relaxed">{msg.text}</p>

                    {msg.role === 'model' && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-1 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3 flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary dark:text-dark-primary">
                          <span className="material-symbols-outlined text-[16px] leading-none" aria-hidden="true">
                            menu_book
                          </span>
                          Referensi Riset &amp; Jurnal Psikologi
                        </span>
                        <div className="flex flex-col gap-1">
                          {msg.sources.map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary underline truncate"
                            >
                              · {src.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      {msg.role === 'user' ? (
                        <span className="font-body text-label-sm text-light-on-primary/80 dark:text-dark-on-primary/80 ml-auto">
                          {msg.timeLabel}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleSpeakMessage(msg)}
                          className="min-h-[34px] px-2.5 -ml-1 rounded-lg inline-flex items-center gap-1.5 text-label-sm font-label text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                            {speakingMessageId === msg.id ? 'stop_circle' : 'volume_up'}
                          </span>
                          {speakingMessageId === msg.id ? 'Hentikan' : 'Dengarkan'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {/* Buffered patient-listening story chunks */}
                {mode === 'chat' && storyDraftChunks.length > 0 && (
                  <div className="flex flex-col gap-3">
                    {storyDraftChunks.map((chunk, idx) => (
                      <div
                        key={`draft-chunk-${idx}`}
                        className="max-w-[85%] self-end rounded-2xl rounded-br-md px-4 py-3 shadow-sm bg-light-primary/85 dark:bg-dark-primary/85 text-light-on-primary flex flex-col gap-1"
                      >
                        <p className="font-body text-body-md whitespace-pre-wrap">{chunk}</p>
                        <span className="font-label text-label-sm opacity-80">
                          Bagian cerita {idx + 1} · Elora mendengarkan...
                        </span>
                      </div>
                    ))}
                    <div className="self-start max-w-[92%] rounded-xl bg-light-secondary-container/50 dark:bg-dark-secondary-container/40 border border-light-primary/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                        Elora menunggu ceritamu sampai selesai. Lanjutkan mengetik, panggil &ldquo;Elora&rdquo;, atau ketuk tombol selesai:
                      </span>
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() => void handleFlushStoryToElora()}
                        className="min-h-[40px] inline-flex items-center gap-2 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shadow-sm hover:opacity-95"
                      >
                        <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                          psychology
                        </span>
                        Selesai Cerita · Minta Respon Elora
                      </button>
                    </div>
                  </div>
                )}

                {/* Live in-progress captions */}
                {(liveInputTranscript || liveOutputTranscript) && (
                  <div className="flex flex-col gap-3">
                    {liveInputTranscript && (
                      <div className="self-end max-w-[85%] rounded-2xl rounded-br-md bg-light-primary/85 dark:bg-dark-primary/85 text-light-on-primary px-4 py-3 shadow-sm">
                        <span className="font-label text-label-sm opacity-80 block mb-0.5">
                          Kamu (Langsung)
                        </span>
                        <p className="font-body text-body-md">{liveInputTranscript}</p>
                      </div>
                    )}
                    {liveOutputTranscript && (
                      <div className="self-start max-w-[85%] rounded-2xl rounded-bl-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-primary/40 px-4 py-3">
                        <span className="font-label text-label-sm text-light-primary dark:text-dark-primary block mb-0.5">
                          Elora (Langsung)
                        </span>
                        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                          {liveOutputTranscript}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {isSending && (
                  <div className="self-start rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/70 dark:border-dark-outline-variant px-4 py-3 flex items-center gap-3">
                    <NeonHeartLoader size="sm" />
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Elora sedang mendengarkan dengan lembut dan menyiapkan jawaban...
                    </p>
                  </div>
                )}

                {moderationNotice && (
                  <div className="rounded-xl bg-light-secondary-container/70 dark:bg-dark-secondary-container/60 border border-light-primary/30 text-light-on-surface dark:text-dark-on-surface px-4 py-3 flex items-center gap-2.5">
                    <span
                      className="material-symbols-outlined text-[18px] leading-none text-light-primary shrink-0"
                      aria-hidden="true"
                    >
                      shield
                    </span>
                    <p className="font-body text-body-sm">{moderationNotice}</p>
                  </div>
                )}

                {(errorMsg || liveError) && (
                  <div className="rounded-xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-4 py-3 flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[18px] leading-none shrink-0" aria-hidden="true">
                      error_outline
                    </span>
                    <p className="font-body text-body-sm">{liveError || errorMsg}</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </section>
          )}

          {/* Live Translate Captions Card when in translate mode */}
          {mode === 'translate' && (liveInputTranscript || liveOutputTranscript || liveError) && (
            <section
              aria-label="Hasil Terjemahan Suara"
              className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 flex flex-col gap-3 shadow-sm"
            >
              {liveInputTranscript && (
                <div className="self-end max-w-[85%] rounded-2xl bg-light-primary/85 dark:bg-dark-primary/85 text-light-on-primary px-4 py-3">
                  <span className="font-label text-label-sm opacity-80 block mb-0.5">Suara Asli</span>
                  <p className="font-body text-body-md">{liveInputTranscript}</p>
                </div>
              )}
              {liveOutputTranscript && (
                <div className="self-start max-w-[85%] rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-primary/40 px-4 py-3">
                  <span className="font-label text-label-sm text-light-primary dark:text-dark-primary block mb-0.5">
                    Terjemahan Suara
                  </span>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {liveOutputTranscript}
                  </p>
                </div>
              )}
              {liveError && (
                <div className="rounded-xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-4 py-3">
                  <p className="font-body text-body-sm">{liveError}</p>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Segmented Mode Control + Voice/Translate Deck */}
        <div className="flex flex-col items-center gap-4 pt-2">
          <div className="w-full max-w-xl rounded-xl p-1 bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/80 dark:border-dark-outline-variant grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => handleModeSwitch('chat')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 py-2 px-2 rounded-lg transition-colors ${
                mode === 'chat'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                chat_bubble
              </span>
              <span className="font-label text-label-md whitespace-nowrap">Chat Teks</span>
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch('live')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 py-2 px-2 rounded-lg transition-colors ${
                mode === 'live'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                call
              </span>
              <span className="font-label text-label-md whitespace-nowrap">Bicara</span>
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch('translate')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 py-2 px-2 rounded-lg transition-colors ${
                mode === 'translate'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                translate
              </span>
              <span className="font-label text-label-md whitespace-nowrap">Terjemah</span>
            </button>
          </div>

          {/* Voice / Language Selector & Live Mic Card */}
          {(mode === 'live' || mode === 'translate') && (
            <div className="w-full max-w-xl rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 sm:p-5 flex flex-col items-center gap-4 shadow-sm">
              <div className="w-full flex items-center gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
                <div className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center bg-light-primary/12 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary">
                  <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                    {mode === 'translate' ? 'translate' : 'graphic_eq'}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    {mode === 'translate' ? 'Penerjemah Suara Langsung' : 'Sesi Suara Empatik Elora'}
                  </h3>
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {mode === 'translate'
                      ? 'Terjemahan real-time dengan suara lembut'
                      : 'Berbicara bebas dua arah seperti panggilan pribadi'}
                  </p>
                </div>
              </div>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Karakter Suara Elora
                  </span>
                  <select
                    value={selectedVoice}
                    disabled={isLiveActive}
                    onChange={(e) => setSelectedVoice(e.target.value as EloraVoiceName)}
                    className="min-h-[42px] rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/80 dark:border-dark-outline-variant px-3 py-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                  >
                    {ELORA_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>

                {mode === 'translate' && (
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Bahasa Tujuan Terjemahan
                    </span>
                    <select
                      value={targetLang}
                      disabled={isLiveActive}
                      onChange={(e) => setTargetLang(e.target.value)}
                      className="min-h-[42px] rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/80 dark:border-dark-outline-variant px-3 py-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                    >
                      {TRANSLATE_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <div className="flex items-center gap-4 py-1">
                <div className="flex items-center gap-1" aria-hidden="true">
                  {[14, 22, 28, 18].map((baseH, idx) => (
                    <span
                      key={idx}
                      className={`w-1.5 rounded-full transition-all ${
                        isLiveActive ? 'bg-accent' : 'bg-light-outline-variant'
                      }`}
                      style={{
                        height: `${isLiveActive ? Math.max(8, Math.min(36, baseH * (0.5 + micLevel / 65))) : baseH * 0.6}px`,
                      }}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isLiveConnecting}
                  onClick={() => {
                    if (isLiveActive) {
                      stopLiveSession();
                    } else {
                      void startLiveSession(mode === 'translate' ? 'translate' : 'live');
                    }
                  }}
                  aria-label={isLiveActive ? 'Akhiri sesi suara' : 'Mulai bicara langsung'}
                  className={`w-16 h-16 rounded-full shadow-md flex items-center justify-center transition-colors duration-state-change disabled:opacity-60 ${
                    isLiveActive
                      ? 'bg-accent text-on-accent'
                      : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                  }`}
                >
                  {isLiveConnecting ? (
                    <NeonHeartLoader size="sm" />
                  ) : (
                    <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                      {isLiveActive ? 'call_end' : 'mic'}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-1" aria-hidden="true">
                  {[18, 28, 22, 14].map((baseH, idx) => (
                    <span
                      key={idx}
                      className={`w-1.5 rounded-full transition-all ${
                        isLiveActive ? 'bg-accent' : 'bg-light-outline-variant'
                      }`}
                      style={{
                        height: `${isLiveActive ? Math.max(8, Math.min(36, baseH * (0.5 + micLevel / 65))) : baseH * 0.6}px`,
                      }}
                    />
                  ))}
                </div>
              </div>

              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center text-pretty">
                {isLiveConnecting
                  ? 'Menghubungkan ruang suara tenang...'
                  : isLiveActive
                  ? mode === 'translate'
                    ? 'Penerjemah suara aktif — berbicaralah dengan nyaman'
                    : patientListeningMode
                    ? 'Elora mendengarkan dengan sabar — ceritakan sampai tuntas, panggil "Elora", atau bertanya'
                    : 'Elora mendengarkan secara langsung — ceritakan apa saja'
                  : mode === 'translate'
                  ? 'Ketuk mikrofon untuk menerjemahkan ucapanmu secara real-time ke bahasa pilihan'
                  : 'Ketuk mikrofon untuk mengobrol dua arah secara langsung dengan Elora'}
              </p>

              {isLiveActive && mode === 'live' && (
                <button
                  type="button"
                  onClick={handleRequestLiveResponse}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md border border-light-primary/30 hover:bg-light-primary hover:text-light-on-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
                    psychology
                  </span>
                  Sudah Selesai Cerita · Minta Respon Elora
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Message Composer Footer */}
      {mode !== 'translate' && (
        <footer className="sticky bottom-0 z-10 px-4 sm:px-6 py-3 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 backdrop-blur-md border-t border-light-outline-variant/80 dark:border-dark-outline-variant">
          <div className="max-w-4xl mx-auto flex items-center gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSend();
              }}
              placeholder={
                mode === 'live' && isLiveActive
                  ? 'Atau ketik pesan tambahan ke sesi suara...'
                  : patientListeningMode
                  ? 'Ceritakan pelan-pelan... (akhiri dgn ?, panggil "Elora", atau ketuk Selesai Cerita)'
                  : 'Ceritakan apa yang ada di hatimu...'
              }
              className="flex-1 min-h-[44px] rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/80 dark:border-dark-outline-variant px-4 py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
            />
            <button
              type="button"
              disabled={isSending || !input.trim()}
              onClick={() => void handleSend()}
              aria-label="Kirim pesan"
              className="w-11 h-11 rounded-xl shrink-0 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-45"
            >
              <span className="material-symbols-outlined text-[20px] leading-none" aria-hidden="true">
                send
              </span>
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
