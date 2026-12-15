import { useCallback, useEffect, useRef, useState } from 'react';
import { NeonHeartLoader } from '../components/NeonHeartLoader';
import { ResilientImage } from '../components/ResilientImage';
import { LUNEA_IMAGES } from '../data/luneaAssets';
import { buildWsUrl, Pcm24kPlayer, startMic16kCapture } from '../lib/liveAudioClient';
import { moderateEloraText } from '../lib/eloraModeration';
import { formatScheduleCategoryLabel, type ActiveEloraReminder } from '../lib/indonesianCalendar';
import {
  CalmingSoundscapeEngine,
  SOUNDSCAPE_PRESETS,
  type SoundscapePresetId,
} from '../lib/soundscapeEngine';
import { useWakeLock } from '../lib/useWakeLock';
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

  // TTS message readout state
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const stopMicRef = useRef<(() => void) | null>(null);
  const playerRef = useRef<Pcm24kPlayer | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const soundscapeRef = useRef<CalmingSoundscapeEngine | null>(null);

  const liveInputBufferRef = useRef('');
  const liveOutputBufferRef = useRef('');
  const onAppendVoiceTurnRef = useRef(onAppendVoiceTurn);
  onAppendVoiceTurnRef.current = onAppendVoiceTurn;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, storyDraftChunks.length, isSending, liveInputTranscript, liveOutputTranscript]);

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
      ttsAudioRef.current?.pause();
      soundscapeRef.current?.stop();
    };
  }, [stopLiveSession]);

  const startLiveSession = async (sessionKind: 'live' | 'translate') => {
    onStopExternalCompanion?.();
    stopLiveSession();
    setLiveError(null);
    setIsLiveConnecting(true);
    liveInputBufferRef.current = '';
    liveOutputBufferRef.current = '';
    setLiveInputTranscript('');
    setLiveOutputTranscript('');

    const player = new Pcm24kPlayer();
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
    // Triggers when user explicitly calls Elora / Elota, asks a question, or signals completion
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
      ttsAudioRef.current?.pause();
      setSpeakingMessageId(null);
      return;
    }
    ttsAudioRef.current?.pause();
    setSpeakingMessageId(msg.id);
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
      audio.onended = () => setSpeakingMessageId(null);
      audio.onerror = () => setSpeakingMessageId(null);
      await audio.play();
    } catch (err) {
      setSpeakingMessageId(null);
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

  const breathLabels = [
    { title: 'Tarik Napas Pelan', hint: 'Rasakan udara segar masuk perlahan lewat hidung' },
    { title: 'Tahan Sebentar', hint: 'Beri ruang tenang di dadamu, lepaskan ketegangan bahu' },
    { title: 'Hembuskan Perlahan', hint: 'Lepaskan semua beban pikiran lewat hembusan napas' },
  ];

  return (
    <div className="w-full min-h-screen md:min-h-[calc(100vh-1rem)] flex flex-col justify-between">
      {/* Top Header */}
      <header className="flex items-center justify-between px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 backdrop-blur-sm">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => {
              stopLiveSession();
              onNavigate('beranda');
            }}
            aria-label="Kembali ke Beranda"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex items-center gap-gutter-sm">
            <ResilientImage
              src={LUNEA_IMAGES.eloraBanner}
              alt="Elora"
              fallbackIcon="smart_toy"
              className="w-10 h-10 rounded-full object-cover object-top border border-light-outline-variant dark:border-dark-outline-variant"
            />
            <div>
              <h1 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Elora · Ruang Aman
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Psikiater Empatik · Suara Sangat Lembut, Tenang &amp; Manusiawi
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowCalmTools((prev) => !prev)}
          className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border transition-colors ${
            showCalmTools || isBreathingActive || playingPreset
              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
              : 'bg-success-container text-on-success-container border-transparent'
          }`}
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            self_improvement
          </span>
          <span className="font-label text-label-md">Napas & Musik</span>
        </button>
      </header>

      {/* Main Comfort & Conversation Area */}
      <main className="flex-1 flex flex-col justify-between px-gutter-lg py-gutter-lg gap-gutter-lg max-w-4xl w-full mx-auto overflow-y-auto">
        <div className="flex flex-col gap-gutter-md">
          {/* Guided Breathing & Calming Music Drawer */}
          {showCalmTools && (
            <section
              aria-label="Ruang Napas dan Musik Penenang"
              className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Tenangkan Diri Sejenak
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Atur napas 4-7-8 sambil mendengarkan suara alam menenangkan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsBreathingActive((prev) => !prev);
                    setBreathStepIndex(0);
                    setBreathCountdown(4);
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                    isBreathingActive
                      ? 'bg-accent text-on-accent'
                      : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {isBreathingActive ? 'pause' : 'air'}
                  </span>
                  {isBreathingActive ? 'Hentikan Napas' : 'Mulai Napas 4-7-8'}
                </button>
              </div>

              {isBreathingActive && (
                <div className="rounded-lg bg-light-secondary-container/50 dark:bg-dark-secondary-container/40 p-gutter-md flex items-center justify-between gap-gutter-md">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {breathLabels[breathStepIndex].title}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {breathLabels[breathStepIndex].hint}
                    </span>
                  </div>
                  <div className="w-14 h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-title-lg tabular-nums shrink-0">
                    {breathCountdown}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Musik Penenang Lunea
                  </span>
                  <div className="flex items-center gap-2 w-36">
                    <span className="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                  {SOUNDSCAPE_PRESETS.map((preset) => {
                    const isPlaying = playingPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleToggleSoundscape(preset.id)}
                        className={`rounded-lg border p-gutter-sm flex items-center justify-between gap-gutter-sm text-left transition-colors ${
                          isPlaying
                            ? 'bg-light-secondary-container/60 dark:bg-dark-secondary-container/60 border-light-primary dark:border-dark-primary'
                            : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant'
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
                        <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">
                          {isPlaying ? 'pause_circle' : 'play_circle'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Emotional Check-in Mood Selector */}
          <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Halo, {user.displayName} — apa yang sedang kamu rasakan?
              </span>
              <span className="material-symbols-outlined material-symbols-filled text-title-md text-accent" aria-hidden="true">
                favorite
              </span>
            </div>
            <div className="flex flex-wrap gap-gutter-xs">
              {MOOD_OPTIONS.map((m) => {
                const active = selectedMood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMood(m.id)}
                    className={`inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md transition-colors ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      {m.icon}
                    </span>
                    {m.label}
                  </button>
                );
              })}
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Kamu tidak harus selalu kuat sendirian. Elora siap mendengarkan ceritamu hingga tuntas, memanggil &ldquo;Elora&rdquo; / bertanya, dan membantumu dengan pendekatan psikiatri berbasis riset jurnal para ahli.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-gutter-xs pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-body-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                  hearing
                </span>
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  Mode Pendengar Sabar: {patientListeningMode ? 'Aktif (Tunggu Selesai / Panggil Elora)' : 'Jawab Langsung'}
                </span>
              </div>
              <button
                type="button"
                disabled={isLiveActive || isSending}
                onClick={() => setPatientListeningMode((prev) => !prev)}
                className={`px-3 py-1 rounded-full font-label text-label-sm border transition-colors ${
                  patientListeningMode
                    ? 'bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary border-light-primary/40'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant border-light-outline-variant'
                }`}
              >
                {patientListeningMode ? 'Ubah ke Jawab Langsung' : 'Aktifkan Pendengar Sabar'}
              </button>
            </div>
          </div>

          {/* Active Schedule Reminders Strip synced from Profile Calendar */}
          {upcomingReminders.length > 0 && mode === 'chat' && (
            <section
              aria-label="Pengingat Jadwal Pribadi dari Elora"
              className="rounded-xl bg-light-secondary-container/45 dark:bg-dark-secondary-container/35 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="material-symbols-outlined text-title-md text-accent shrink-0" aria-hidden="true">
                    event_upcoming
                  </span>
                  <h2 className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                    Jadwal yang Diingatkan Elora ({upcomingReminders.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('profil')}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline shrink-0 min-h-[36px] px-2"
                >
                  Kalender Profil
                </button>
              </div>
              <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
                {upcomingReminders.slice(0, 2).map((rem) => (
                  <div
                    key={rem.schedule.id}
                    className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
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
                          className="min-h-[36px] px-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low"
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
                        className="min-h-[36px] px-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 disabled:opacity-50"
                      >
                        Siapkan Bersama Elora
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Starter Comfort Prompts & Illustration when conversation is fresh */}
          {messages.length <= 1 && mode === 'chat' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-surface-container-low dark:bg-dark-surface-container">
                <ResilientImage
                  src={LUNEA_IMAGES.eloraCompanion}
                  alt="Ilustrasi anime Elora memeluk kucing krem dengan penuh kasih"
                  fallbackIcon="favorite"
                  className="w-full aspect-[4/3] max-h-72 object-cover object-[center_18%]"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Bingung mulai dari mana? Coba ketuk salah satu:
                </span>
                <div className="flex flex-wrap gap-gutter-xs">
                  {COMFORT_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isSending}
                      onClick={() => void onSendMessage(prompt, 'chat', selectedMood)}
                      className="text-left rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs font-body text-body-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors"
                    >
                      “{prompt}”
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Conversation History Turns */}
          {mode !== 'translate' &&
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`max-w-[85%] rounded-xl px-gutter-lg py-gutter-md shadow-sm flex flex-col gap-1.5 ${
                  msg.role === 'user'
                    ? 'self-end bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'self-start bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <p className="font-body text-body-md whitespace-pre-wrap">{msg.text}</p>

                {msg.role === 'model' && msg.sources && msg.sources.length > 0 && (
                  <div className="mt-1 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary dark:text-dark-primary">
                      <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                        menu_book
                      </span>
                      Referensi Riset & Jurnal Psikologi:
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
                          • {src.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-gutter-md">
                  <span
                    className={`font-body text-label-sm ${
                      msg.role === 'user'
                        ? 'text-light-on-primary/80 dark:text-dark-on-primary/80'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {msg.timeLabel}
                  </span>
                  {msg.role === 'model' && (
                    <button
                      type="button"
                      onClick={() => void handleSpeakMessage(msg)}
                      className="inline-flex items-center gap-1 text-label-sm font-label text-light-primary dark:text-dark-primary hover:underline"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        {speakingMessageId === msg.id ? 'stop_circle' : 'volume_up'}
                      </span>
                      {speakingMessageId === msg.id ? 'Hentikan' : 'Dengarkan'}
                    </button>
                  )}
                </div>
              </div>
            ))}

          {/* Buffered patient-listening story chunks waiting for user to finish */}
          {mode === 'chat' && storyDraftChunks.length > 0 && (
            <div className="flex flex-col gap-gutter-sm">
              {storyDraftChunks.map((chunk, idx) => (
                <div
                  key={`draft-chunk-${idx}`}
                  className="max-w-[85%] self-end rounded-xl px-gutter-lg py-gutter-md shadow-sm bg-light-primary/85 dark:bg-dark-primary/85 text-light-on-primary flex flex-col gap-1"
                >
                  <p className="font-body text-body-md whitespace-pre-wrap">{chunk}</p>
                  <span className="font-label text-label-sm opacity-80">
                    Bagian cerita {idx + 1} · Elora mendengarkan...
                  </span>
                </div>
              ))}
              <div className="self-start max-w-[90%] rounded-xl bg-light-secondary-container/50 dark:bg-dark-secondary-container/40 border border-light-primary/30 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  Elora menunggu ceritamu sampai selesai. Lanjutkan mengetik, panggil &ldquo;Elora&rdquo;, ajukan pertanyaan (?), atau ketuk tombol selesai:
                </span>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => void handleFlushStoryToElora()}
                  className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shadow-sm hover:opacity-95"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    psychology
                  </span>
                  Selesai Cerita · Minta Respon Elora
                </button>
              </div>
            </div>
          )}

          {/* Live in-progress captions during Live Voice or Live Translate */}
          {(liveInputTranscript || liveOutputTranscript) && (
            <div className="flex flex-col gap-gutter-sm">
              {liveInputTranscript && (
                <div className="self-end max-w-[85%] rounded-xl bg-light-primary/85 dark:bg-dark-primary/85 text-light-on-primary px-gutter-lg py-gutter-md shadow-sm">
                  <span className="font-label text-label-sm opacity-80 block mb-0.5">
                    {mode === 'translate' ? 'Suara Asli' : 'Kamu (Langsung)'}
                  </span>
                  <p className="font-body text-body-md">{liveInputTranscript}</p>
                </div>
              )}
              {liveOutputTranscript && (
                <div className="self-start max-w-[85%] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-primary/40 px-gutter-lg py-gutter-md shadow-sm">
                  <span className="font-label text-label-sm text-light-primary dark:text-dark-primary block mb-0.5">
                    {mode === 'translate' ? 'Terjemahan Suara' : 'Elora (Langsung)'}
                  </span>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {liveOutputTranscript}
                  </p>
                </div>
              )}
            </div>
          )}

          {isSending && (
            <div className="self-start rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-md shadow-sm flex items-center gap-gutter-sm">
              <NeonHeartLoader size="sm" />
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Elora sedang mendengarkan dengan lembut dan menyiapkan jawaban untukmu...
              </p>
            </div>
          )}

          {moderationNotice && (
            <div className="rounded-lg bg-light-secondary-container/70 dark:bg-dark-secondary-container/60 border border-light-primary/30 text-light-on-surface dark:text-dark-on-surface px-gutter-md py-gutter-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-body-md text-light-primary" aria-hidden="true">
                shield
              </span>
              <p className="font-body text-body-sm">{moderationNotice}</p>
            </div>
          )}

          {(errorMsg || liveError) && (
            <div className="rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-gutter-md py-gutter-sm">
              <p className="font-body text-body-sm">{liveError || errorMsg}</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Mode Switch + Live Controls */}
        <div className="flex flex-col items-center gap-gutter-md pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="grid grid-cols-3 gap-gutter-xs w-full max-w-lg">
            <button
              type="button"
              onClick={() => handleModeSwitch('chat')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 py-gutter-sm px-gutter-sm rounded-full transition-colors ${
                mode === 'chat'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chat_bubble
              </span>
              <span className="font-label text-label-md whitespace-nowrap">Chat Teks</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('live')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 py-gutter-sm px-gutter-sm rounded-full transition-colors ${
                mode === 'live'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                call
              </span>
              <span className="font-label text-label-md whitespace-nowrap">Bicara Langsung</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('translate')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 py-gutter-sm px-gutter-sm rounded-full transition-colors ${
                mode === 'translate'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                translate
              </span>
              <span className="font-label text-label-md whitespace-nowrap">Terjemah Suara</span>
            </button>
          </div>

          {/* Voice / Language Selector & Live Mic Controls */}
          {(mode === 'live' || mode === 'translate') && (
            <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col items-center gap-gutter-md shadow-sm">
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Karakter Suara Elora
                  </span>
                  <select
                    value={selectedVoice}
                    disabled={isLiveActive}
                    onChange={(e) => setSelectedVoice(e.target.value as EloraVoiceName)}
                    className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none"
                  >
                    {ELORA_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>

                {mode === 'translate' && (
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Bahasa Tujuan Terjemahan
                    </span>
                    <select
                      value={targetLang}
                      disabled={isLiveActive}
                      onChange={(e) => setTargetLang(e.target.value)}
                      className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none"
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

              <div className="flex items-center gap-gutter-md py-1">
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

              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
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
                  className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md border border-light-primary/30 hover:bg-light-primary hover:text-light-on-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    psychology
                  </span>
                  Sudah Selesai Cerita · Minta Respon Elora
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Message Input Bar (available in Chat & Live text assist) */}
      {mode !== 'translate' && (
        <footer className="px-gutter-lg py-gutter-md bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 backdrop-blur-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="max-w-4xl mx-auto flex items-center gap-gutter-sm">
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
              className="flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
            />
            <button
              type="button"
              disabled={isSending || !input.trim()}
              onClick={() => void handleSend()}
              aria-label="Kirim pesan"
              className="w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                send
              </span>
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
