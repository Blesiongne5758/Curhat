import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalmingSoundscapeEngine } from '../lib/soundscapeEngine';

type SessionMode = 'breathing' | 'meditation';
type BreathPhaseKey = 'inhale' | 'hold' | 'exhale' | 'rest';

interface BreathPhase {
  key: BreathPhaseKey;
  label: string;
  hint: string;
  seconds: number;
}

interface BreathingPattern {
  id: string;
  name: string;
  cadenceLabel: string;
  benefit: string;
  phases: BreathPhase[];
}

interface MeditationStep {
  title: string;
  prompt: string;
  durationSec: number;
}

interface MeditationProgram {
  id: string;
  name: string;
  durationLabel: string;
  focusLabel: string;
  steps: MeditationStep[];
}

const BREATHING_PATTERNS: BreathingPattern[] = [
  {
    id: '4-7-8',
    name: 'Napas 4-7-8',
    cadenceLabel: '4s Tarik · 7s Tahan · 8s Hembus',
    benefit: 'Membantu meredakan cemas dan menurunkan ketegangan tubuh',
    phases: [
      { key: 'inhale', label: 'Tarik Napas', hint: 'Hirup perlahan lewat hidung', seconds: 4 },
      { key: 'hold', label: 'Tahan Lembut', hint: 'Rasakan dada mengembang tenang', seconds: 7 },
      { key: 'exhale', label: 'Hembuskan', hint: 'Keluarkan napas pelan lewat mulut', seconds: 8 },
    ],
  },
  {
    id: 'box',
    name: 'Box Breathing',
    cadenceLabel: '4s Tarik · 4s Tahan · 4s Hembus · 4s Jeda',
    benefit: 'Menyeimbangkan fokus saat pikiran terasa penuh',
    phases: [
      { key: 'inhale', label: 'Tarik Napas', hint: 'Isi paru-paru dengan lembut', seconds: 4 },
      { key: 'hold', label: 'Tahan', hint: 'Jaga bahu tetap rileks', seconds: 4 },
      { key: 'exhale', label: 'Hembuskan', hint: 'Lepaskan ketegangan perlahan', seconds: 4 },
      { key: 'rest', label: 'Jeda Tenang', hint: 'Nikmati hening sejenak', seconds: 4 },
    ],
  },
  {
    id: 'coherent',
    name: 'Napas Koheren',
    cadenceLabel: '5s Tarik · 5s Hembus',
    benefit: 'Ritme halus untuk menenangkan detak jantung sepanjang hari',
    phases: [
      { key: 'inhale', label: 'Tarik Napas', hint: 'Tarik napas dalam dan teratur', seconds: 5 },
      { key: 'exhale', label: 'Hembuskan', hint: 'Hembuskan perlahan hingga tuntas', seconds: 5 },
    ],
  },
];

const MEDITATION_PROGRAMS: MeditationProgram[] = [
  {
    id: 'grounding',
    name: 'Jeda Grounding',
    durationLabel: '3 menit · 4 tahap',
    focusLabel: 'Mengembalikan rasa aman ke momen saat ini',
    steps: [
      {
        title: 'Duduk Nyaman & Rasakan Pijakan',
        prompt: 'Sandarkan punggung dengan rileks. Rasakan telapak kakimu menyentuh lantai atau alas dengan stabil.',
        durationSec: 40,
      },
      {
        title: 'Kendurkan Bahu & Rahang',
        prompt: 'Tarik napas pelan, lalu turunkan kedua bahumu menjauh dari telinga. Lemaskan rahang dan otot dahimu.',
        durationSec: 45,
      },
      {
        title: 'Amati Sekitar Tanpa Menghakimi',
        prompt: 'Sadari suara lembut di sekitarmu dan suhu udara di kulit. Biarkan pikiran datang dan pergi seperti awan.',
        durationSec: 50,
      },
      {
        title: 'Niat Lembut untuk Hari Ini',
        prompt: 'Katakan dalam hati: aku aman di detik ini, dan aku berhak mengambil langkah pelan-pelan.',
        durationSec: 45,
      },
    ],
  },
  {
    id: 'body-scan',
    name: 'Body Scan Relaksasi',
    durationLabel: '4 menit · 4 tahap',
    focusLabel: 'Melepas lelah fisik dari kepala hingga kaki',
    steps: [
      {
        title: 'Kesadaran Kepala & Wajah',
        prompt: 'Pejamkan mata sejenak jika nyaman. Lemaskan kelopak mata, pipi, dan bagian belakang lehermu.',
        durationSec: 55,
      },
      {
        title: 'Dada & Punggung Atas',
        prompt: 'Arahkan perhatian ke detak napas di dada. Setiap kali menghembuskan napas, bayangkan beban ikut luruh.',
        durationSec: 65,
      },
      {
        title: 'Perut & Kedua Tangan',
        prompt: 'Lemaskan perut agar napas bergerak bebas. Biarkan kedua telapak tangan terbuka ringan di pangkuan.',
        durationSec: 60,
      },
      {
        title: 'Tungkai Hingga Ujung Kaki',
        prompt: 'Rasakan rasa hangat menjalar lembut ke lutut, betis, hingga jari kaki. Tubuhmu kini jauh lebih ringan.',
        durationSec: 60,
      },
    ],
  },
  {
    id: 'self-compassion',
    name: 'Kasih Diri',
    durationLabel: '2 menit · 3 tahap',
    focusLabel: 'Menenangkan suara kritik di dalam pikiran',
    steps: [
      {
        title: 'Letakkan Tangan di Dada',
        prompt: 'Sentuhkan telapak tangan dengan lembut di dada atau bahu. Rasakan kehangatan sentuhanmu sendiri.',
        durationSec: 40,
      },
      {
        title: 'Terima Perasaan yang Hadir',
        prompt: 'Apa pun yang sedang terasa berat hari ini wajar terjadi. Kamu tidak harus sempurna untuk tetap berharga.',
        durationSec: 45,
      },
      {
        title: 'Pelukan Tenang Penutup',
        prompt: 'Tarik satu napas hangat, lalu hembuskan dengan senyum tipis. Terima kasih sudah bertahan hingga detik ini.',
        durationSec: 35,
      },
    ],
  },
];

const BREATH_DURATION_OPTIONS = [
  { label: '1 mnt', seconds: 60 },
  { label: '3 mnt', seconds: 180 },
  { label: '5 mnt', seconds: 300 },
];

const COMPLETION_MOODS = ['Lebih Tenang', 'Rileks', 'Lega'];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function playSoftPhaseChime(ctx: AudioContext | null, phase: BreathPhaseKey | 'done') {
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const freqMap: Record<BreathPhaseKey | 'done', number> = {
      inhale: 392.0,
      hold: 440.0,
      exhale: 329.63,
      rest: 293.66,
      done: 523.25,
    };
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqMap[phase], now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.95);
  } catch {
    // Ignore non-fatal Web Audio playback errors
  }
}

function CalmingWaterWaves({
  active,
  tideLevel = 0.5,
}: {
  active: boolean;
  tideLevel?: number;
}) {
  const tideOffsetY = Math.round((1 - tideLevel) * 14);
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 overflow-hidden transition-opacity duration-700 ${
        active ? 'opacity-100' : 'opacity-45'
      }`}
    >
      {/* Back slow wave layer */}
      <div
        className="absolute inset-x-0 bottom-0 h-24 transition-transform duration-1000 ease-out"
        style={{ transform: `translate3d(0, ${tideOffsetY}px, 0)` }}
      >
        <div
          className="lunea-wave-track-slow flex w-[200%] h-full text-light-secondary-container/75 dark:text-dark-secondary-container/55"
          style={{ animationPlayState: active ? 'running' : 'paused' }}
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 600 120"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                fill="currentColor"
                d="M0,48 C75,18 150,76 225,48 C300,20 375,74 450,48 C525,22 562,62 600,48 L600,120 L0,120 Z"
              />
            </svg>
          ))}
        </div>
      </div>

      {/* Middle gentle wave layer */}
      <div
        className="absolute inset-x-0 bottom-0 h-20 transition-transform duration-1000 ease-out"
        style={{ transform: `translate3d(0, ${Math.round(tideOffsetY * 0.65)}px, 0)` }}
      >
        <div
          className="lunea-wave-track flex w-[200%] h-full text-light-primary/15 dark:text-dark-primary/18"
          style={{ animationPlayState: active ? 'running' : 'paused' }}
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 600 120"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                fill="currentColor"
                d="M0,56 C100,82 200,24 300,56 C400,88 500,26 600,56 L600,120 L0,120 Z"
              />
            </svg>
          ))}
        </div>
      </div>

      {/* Front serene crest layer */}
      <div className="absolute inset-x-0 bottom-0 h-14">
        <div
          className="lunea-wave-track-slow flex w-[200%] h-full text-light-primary/10 dark:text-dark-primary/12"
          style={{ animationPlayState: active ? 'running' : 'paused' }}
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 600 120"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                fill="currentColor"
                d="M0,62 C120,36 220,86 340,58 C440,34 520,82 600,62 L600,120 L0,120 Z"
              />
            </svg>
          ))}
        </div>
      </div>
    </div>
  );
}

export function GuidedCalmSessionCard() {
  const [mode, setMode] = useState<SessionMode | null>(null);
  const [closingMode, setClosingMode] = useState<SessionMode | null>(null);
  const [lastMode, setLastMode] = useState<SessionMode>('breathing');
  const [panelExpanded, setPanelExpanded] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const openRafRef = useRef<number | null>(null);
  const renderedMode = mode ?? closingMode;

  // Breathing session unified state
  const [patternId, setPatternId] = useState<string>(BREATHING_PATTERNS[0].id);
  const [breathTargetSec, setBreathTargetSec] = useState<number>(BREATH_DURATION_OPTIONS[0].seconds);
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathState, setBreathState] = useState({
    elapsedSec: 0,
    phaseIndex: 0,
    phaseRemainingSec: BREATHING_PATTERNS[0].phases[0].seconds,
    cyclesCompleted: 0,
    finished: false,
  });

  // Meditation session unified state
  const [meditationId, setMeditationId] = useState<string>(MEDITATION_PROGRAMS[0].id);
  const [meditationRunning, setMeditationRunning] = useState(false);
  const [meditationState, setMeditationState] = useState({
    stepIndex: 0,
    stepRemainingSec: MEDITATION_PROGRAMS[0].steps[0].durationSec,
    finished: false,
  });

  // Shared calming audio & completion state
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [chimeEnabled, setChimeEnabled] = useState(true);
  const [selectedPostMood, setSelectedPostMood] = useState<string | null>(null);
  const [completedSessionsCount, setCompletedSessionsCount] = useState(0);

  const chimeCtxRef = useRef<AudioContext | null>(null);
  const soundscapeRef = useRef<CalmingSoundscapeEngine | null>(null);
  const breathCountedRef = useRef(false);
  const meditationCountedRef = useRef(false);

  const activePattern = useMemo(
    () => BREATHING_PATTERNS.find((p) => p.id === patternId) || BREATHING_PATTERNS[0],
    [patternId]
  );
  const activePhase = activePattern.phases[breathState.phaseIndex] || activePattern.phases[0];

  const activeMeditation = useMemo(
    () => MEDITATION_PROGRAMS.find((m) => m.id === meditationId) || MEDITATION_PROGRAMS[0],
    [meditationId]
  );
  const activeMeditationStep =
    activeMeditation.steps[meditationState.stepIndex] || activeMeditation.steps[0];

  const totalMeditationSeconds = useMemo(
    () => activeMeditation.steps.reduce((acc, s) => acc + s.durationSec, 0),
    [activeMeditation]
  );

  const remainingMeditationSeconds = useMemo(() => {
    const laterStepsSec = activeMeditation.steps
      .slice(meditationState.stepIndex + 1)
      .reduce((acc, s) => acc + s.durationSec, 0);
    return laterStepsSec + meditationState.stepRemainingSec;
  }, [activeMeditation, meditationState.stepIndex, meditationState.stepRemainingSec]);

  const ensureChimeCtx = useCallback(() => {
    if (!chimeCtxRef.current || chimeCtxRef.current.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        chimeCtxRef.current = new AudioCtx();
      }
    }
    return chimeCtxRef.current;
  }, []);

  const syncAmbientSoundscape = useCallback(
    (shouldPlay: boolean, targetMode: SessionMode) => {
      if (!shouldPlay || !ambientEnabled) {
        soundscapeRef.current?.stop();
        return;
      }
      if (!soundscapeRef.current) {
        soundscapeRef.current = new CalmingSoundscapeEngine();
      }
      soundscapeRef.current.setVolume(45);
      soundscapeRef.current.start(targetMode === 'breathing' ? 'breath_calm' : 'ocean_432');
    },
    [ambientEnabled]
  );

  const isAnyRunning =
    mode === 'breathing' ? breathRunning : mode === 'meditation' ? meditationRunning : false;

  useEffect(() => {
    syncAmbientSoundscape(isAnyRunning, mode ?? lastMode);
  }, [isAnyRunning, mode, lastMode, syncAmbientSoundscape]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
      if (openRafRef.current !== null) {
        window.cancelAnimationFrame(openRafRef.current);
      }
      soundscapeRef.current?.stop();
      if (chimeCtxRef.current && chimeCtxRef.current.state !== 'closed') {
        void chimeCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Breathing timer tick (1s pure functional transition)
  useEffect(() => {
    if (!breathRunning) return;
    const id = window.setInterval(() => {
      setBreathState((prev) => {
        const nextElapsed = prev.elapsedSec + 1;
        if (nextElapsed >= breathTargetSec) {
          return {
            ...prev,
            elapsedSec: breathTargetSec,
            phaseRemainingSec: 0,
            finished: true,
          };
        }
        if (prev.phaseRemainingSec > 1) {
          return {
            ...prev,
            elapsedSec: nextElapsed,
            phaseRemainingSec: prev.phaseRemainingSec - 1,
          };
        }
        const nextIdx = (prev.phaseIndex + 1) % activePattern.phases.length;
        const nextPhase = activePattern.phases[nextIdx];
        return {
          elapsedSec: nextElapsed,
          phaseIndex: nextIdx,
          phaseRemainingSec: nextPhase.seconds,
          cyclesCompleted: nextIdx === 0 ? prev.cyclesCompleted + 1 : prev.cyclesCompleted,
          finished: false,
        };
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [breathRunning, breathTargetSec, activePattern]);

  // Trigger phase chime & completion side effects cleanly when breathing phase or completion changes
  useEffect(() => {
    if (breathState.finished) {
      setBreathRunning(false);
      if (!breathCountedRef.current) {
        breathCountedRef.current = true;
        setCompletedSessionsCount((c) => c + 1);
        if (chimeEnabled) {
          playSoftPhaseChime(ensureChimeCtx(), 'done');
        }
      }
      return;
    }
    if (breathRunning && breathState.elapsedSec > 0 && chimeEnabled) {
      playSoftPhaseChime(ensureChimeCtx(), activePhase.key);
    }
  }, [breathState.phaseIndex, breathState.finished, chimeEnabled, ensureChimeCtx]);

  // Meditation timer tick (1s pure functional transition)
  useEffect(() => {
    if (!meditationRunning) return;
    const id = window.setInterval(() => {
      setMeditationState((prev) => {
        if (prev.stepRemainingSec > 1) {
          return {
            ...prev,
            stepRemainingSec: prev.stepRemainingSec - 1,
          };
        }
        if (prev.stepIndex + 1 < activeMeditation.steps.length) {
          const nextIdx = prev.stepIndex + 1;
          return {
            stepIndex: nextIdx,
            stepRemainingSec: activeMeditation.steps[nextIdx].durationSec,
            finished: false,
          };
        }
        return {
          ...prev,
          stepRemainingSec: 0,
          finished: true,
        };
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [meditationRunning, activeMeditation]);

  // Trigger meditation step chime & completion side effects cleanly
  useEffect(() => {
    if (meditationState.finished) {
      setMeditationRunning(false);
      if (!meditationCountedRef.current) {
        meditationCountedRef.current = true;
        setCompletedSessionsCount((c) => c + 1);
        if (chimeEnabled) {
          playSoftPhaseChime(ensureChimeCtx(), 'done');
        }
      }
      return;
    }
    if (meditationRunning && meditationState.stepIndex > 0 && chimeEnabled) {
      playSoftPhaseChime(ensureChimeCtx(), 'hold');
    }
  }, [meditationState.stepIndex, meditationState.finished, chimeEnabled, ensureChimeCtx]);

  const resetBreathing = (nextPatternId = patternId) => {
    const targetPattern =
      BREATHING_PATTERNS.find((p) => p.id === nextPatternId) || BREATHING_PATTERNS[0];
    breathCountedRef.current = false;
    setBreathRunning(false);
    setBreathState({
      elapsedSec: 0,
      phaseIndex: 0,
      phaseRemainingSec: targetPattern.phases[0].seconds,
      cyclesCompleted: 0,
      finished: false,
    });
    setSelectedPostMood(null);
  };

  const resetMeditation = (nextMeditationId = meditationId) => {
    const targetProgram =
      MEDITATION_PROGRAMS.find((m) => m.id === nextMeditationId) || MEDITATION_PROGRAMS[0];
    meditationCountedRef.current = false;
    setMeditationRunning(false);
    setMeditationState({
      stepIndex: 0,
      stepRemainingSec: targetProgram.steps[0].durationSec,
      finished: false,
    });
    setSelectedPostMood(null);
  };

  const handleSelectMode = (nextMode: SessionMode | null) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openRafRef.current !== null) {
      window.cancelAnimationFrame(openRafRef.current);
      openRafRef.current = null;
    }
    const targetMode = nextMode !== null && nextMode === mode ? null : nextMode;
    setBreathRunning(false);
    setMeditationRunning(false);

    if (targetMode === null) {
      if (mode !== null) {
        setClosingMode(mode);
        setPanelExpanded(false);
        closeTimerRef.current = window.setTimeout(() => {
          setClosingMode(null);
          closeTimerRef.current = null;
        }, 340);
      } else {
        setPanelExpanded(false);
      }
      setMode(null);
      return;
    }

    const wasClosed = mode === null && closingMode === null;
    setLastMode(targetMode);
    setClosingMode(null);
    setMode(targetMode);
    if (wasClosed) {
      setPanelExpanded(false);
      openRafRef.current = window.requestAnimationFrame(() => {
        openRafRef.current = window.requestAnimationFrame(() => {
          setPanelExpanded(true);
          openRafRef.current = null;
        });
      });
    } else {
      setPanelExpanded(true);
    }
  };

  const handleToggleBreathing = () => {
    if (breathState.finished) {
      breathCountedRef.current = false;
      setBreathState({
        elapsedSec: 0,
        phaseIndex: 0,
        phaseRemainingSec: activePattern.phases[0].seconds,
        cyclesCompleted: 0,
        finished: false,
      });
      setSelectedPostMood(null);
      setBreathRunning(true);
      if (chimeEnabled) {
        playSoftPhaseChime(ensureChimeCtx(), activePattern.phases[0].key);
      }
      return;
    }
    const next = !breathRunning;
    setBreathRunning(next);
    if (next && chimeEnabled) {
      playSoftPhaseChime(ensureChimeCtx(), activePhase.key);
    }
  };

  const handleToggleMeditation = () => {
    if (meditationState.finished) {
      meditationCountedRef.current = false;
      setMeditationState({
        stepIndex: 0,
        stepRemainingSec: activeMeditation.steps[0].durationSec,
        finished: false,
      });
      setSelectedPostMood(null);
      setMeditationRunning(true);
      if (chimeEnabled) {
        playSoftPhaseChime(ensureChimeCtx(), 'inhale');
      }
      return;
    }
    const next = !meditationRunning;
    setMeditationRunning(next);
    if (next && chimeEnabled) {
      playSoftPhaseChime(ensureChimeCtx(), 'inhale');
    }
  };

  const breathOrbScale = useMemo(() => {
    if (!breathRunning) return 0.86;
    if (activePhase.key === 'inhale' || activePhase.key === 'hold') return 1.12;
    return 0.78;
  }, [breathRunning, activePhase.key]);

  const breathOrbDurationMs = breathRunning ? Math.max(600, activePhase.seconds * 900) : 350;
  const breathRemainingTotal = Math.max(0, breathTargetSec - breathState.elapsedSec);

  const meditationElapsedSec = totalMeditationSeconds - remainingMeditationSeconds;
  const meditationProgressPct = totalMeditationSeconds
    ? Math.min(100, Math.round((meditationElapsedSec / totalMeditationSeconds) * 100))
    : 0;

  return (
    <section
      aria-label="Latihan Pernapasan dan Meditasi Terpandu"
      className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col"
    >
      {/* Card Header + Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
        <div className="min-w-0">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Ruang Tenang · Napas & Meditasi
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {completedSessionsCount > 0
              ? `${completedSessionsCount} sesi selesai hari ini · Ambil jeda sejenak untuk menenangkan pikiran`
              : 'Ambil jeda 1–5 menit untuk meredakan cemas dan menenangkan diri'}
          </p>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0 self-start sm:self-auto">
          <div
            role="tablist"
            aria-label="Pilih mode ketenangan"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'breathing'}
              aria-expanded={mode === 'breathing'}
              onClick={() => handleSelectMode('breathing')}
              className={`min-h-[40px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${
                mode === 'breathing'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Pernapasan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'meditation'}
              aria-expanded={mode === 'meditation'}
              onClick={() => handleSelectMode('meditation')}
              className={`min-h-[40px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${
                mode === 'meditation'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Meditasi
            </button>
          </div>
          <button
            type="button"
            aria-label={panelExpanded ? 'Tutup Ruang Meditasi' : 'Buka Ruang Meditasi'}
            aria-expanded={panelExpanded}
            title={panelExpanded ? 'Tutup Ruang Meditasi' : 'Buka Ruang Meditasi'}
            onClick={() => handleSelectMode(mode !== null ? null : lastMode)}
            className="w-10 h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface flex items-center justify-center transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {panelExpanded ? 'expand_less' : 'expand_more'}
            </span>
          </button>
        </div>
      </div>

      <div
        aria-hidden={!panelExpanded}
        className={`grid transition-[grid-template-rows,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          panelExpanded
            ? 'grid-rows-[1fr] opacity-100 translate-y-0'
            : 'grid-rows-[0fr] opacity-0 -translate-y-3 pointer-events-none'
        }`}
      >
        <div className="overflow-hidden">
          {renderedMode && (
            <div
              key={renderedMode}
              className={`pt-gutter-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                panelExpanded ? 'translate-y-0' : '-translate-y-3'
              }`}
            >
              {renderedMode === 'breathing' ? (
        <div className="flex flex-col gap-gutter-md">
          {/* Technique Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xs">
            {BREATHING_PATTERNS.map((pattern) => {
              const selected = pattern.id === activePattern.id;
              return (
                <button
                  key={pattern.id}
                  type="button"
                  onClick={() => {
                    setPatternId(pattern.id);
                    resetBreathing(pattern.id);
                  }}
                  className={`min-h-[48px] text-left rounded-lg border px-gutter-md py-gutter-sm transition-colors ${
                    selected
                      ? 'bg-light-secondary-container/60 dark:bg-dark-secondary-container/60 border-light-primary dark:border-dark-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {pattern.name}
                  </p>
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {pattern.cadenceLabel}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Interactive Guided Breathing Stage */}
          <div className="relative overflow-hidden rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-lg flex flex-col sm:flex-row items-center gap-gutter-lg">
            <CalmingWaterWaves
              active={breathRunning}
              tideLevel={
                !breathRunning
                  ? 0.45
                  : activePhase.key === 'inhale' || activePhase.key === 'hold'
                  ? 0.92
                  : 0.32
              }
            />

            {/* Compositor-only Animated Breathing Circle with Water Ripples */}
            <div className="relative z-10 w-36 h-36 flex items-center justify-center shrink-0">
              {breathRunning && (
                <>
                  <div
                    aria-hidden="true"
                    className="lunea-ripple-ring absolute inset-2 rounded-full border border-light-primary/35 dark:border-dark-primary/40"
                  />
                  <div
                    aria-hidden="true"
                    className="lunea-ripple-ring absolute inset-2 rounded-full border border-light-primary/25 dark:border-dark-primary/30"
                    style={{ animationDelay: '2.25s' }}
                  />
                </>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-3 rounded-full bg-light-secondary-container/80 dark:bg-dark-secondary-container/80"
                style={{
                  transform: `scale(${breathOrbScale})`,
                  opacity: breathRunning ? 0.92 : 0.65,
                  transition: `transform ${breathOrbDurationMs}ms cubic-bezier(0.4, 0, 0.2, 1), opacity 300ms ease`,
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-7 rounded-full bg-light-primary/20 dark:bg-dark-primary/20 border border-light-primary/35 dark:border-dark-primary/35"
                style={{
                  transform: `scale(${breathOrbScale})`,
                  transition: `transform ${breathOrbDurationMs}ms cubic-bezier(0.4, 0, 0.2, 1)`,
                }}
              />
              <div className="relative z-10 flex flex-col items-center justify-center text-center px-2">
                <span className="font-mono text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {breathState.finished ? '0' : breathState.phaseRemainingSec}
                </span>
                <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                  {breathState.finished ? 'Selesai' : activePhase.label}
                </span>
              </div>
            </div>

            {/* Phase Guidance & Timer Metadata */}
            <div className="relative z-10 flex-1 flex flex-col gap-gutter-sm text-center sm:text-left min-w-0 w-full">
              <div>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {breathState.finished
                    ? 'Sesi pernapasan selesai dengan tenang'
                    : breathRunning
                    ? activePhase.hint
                    : `${activePattern.name} · Siap dimulai`}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {activePattern.benefit}
                </p>
              </div>

              <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Sisa waktu {formatClock(breathRemainingTotal)} · {breathState.cyclesCompleted} siklus selesai
              </p>

              {/* Session Duration Selector */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-gutter-xs">
                {BREATH_DURATION_OPTIONS.map((opt) => {
                  const active = breathTargetSec === opt.seconds;
                  return (
                    <button
                      key={opt.seconds}
                      type="button"
                      onClick={() => {
                        setBreathTargetSec(opt.seconds);
                        resetBreathing();
                      }}
                      className={`min-h-[40px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Breathing Action Controls */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <button
                type="button"
                onClick={handleToggleBreathing}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-gutter-lg rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {breathRunning ? 'pause' : breathState.finished ? 'replay' : 'play_arrow'}
                </span>
                <span>
                  {breathRunning
                    ? 'Jeda'
                    : breathState.finished
                    ? 'Ulangi Sesi'
                    : breathState.elapsedSec > 0
                    ? 'Lanjutkan'
                    : 'Mulai Napas'}
                </span>
              </button>

              {(breathState.elapsedSec > 0 || breathState.finished) && (
                <button
                  type="button"
                  onClick={() => resetBreathing()}
                  className="min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                    restart_alt
                  </span>
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                aria-pressed={ambientEnabled}
                onClick={() => setAmbientEnabled((prev) => !prev)}
                className={`min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full border font-label text-label-md whitespace-nowrap transition-colors ${
                  ambientEnabled
                    ? 'bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 border-light-primary/40 text-light-on-secondary-container dark:text-dark-on-secondary-container'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  {ambientEnabled ? 'spa' : 'volume_off'}
                </span>
                <span>Musik Tenang</span>
              </button>

              <button
                type="button"
                aria-pressed={chimeEnabled}
                onClick={() => setChimeEnabled((prev) => !prev)}
                aria-label="Bunyi tanda pergantian fase napas"
                className={`min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full border font-label text-label-md whitespace-nowrap transition-colors ${
                  chimeEnabled
                    ? 'bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 border-light-primary/40 text-light-on-secondary-container dark:text-dark-on-secondary-container'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  {chimeEnabled ? 'notifications_active' : 'notifications_off'}
                </span>
                <span>Bel Fase</span>
              </button>
            </div>
          </div>

          {breathState.finished && (
            <div className="rounded-lg bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm">
                Bagus sekali! Bagaimana perasaanmu setelah latihan napas?
              </span>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {COMPLETION_MOODS.map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => setSelectedPostMood(mood)}
                    className={`min-h-[36px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${
                      selectedPostMood === mood
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface'
                    }`}
                  >
                    {mood}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-md">
          {/* Guided Meditation Programs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xs">
            {MEDITATION_PROGRAMS.map((program) => {
              const selected = program.id === activeMeditation.id;
              return (
                <button
                  key={program.id}
                  type="button"
                  onClick={() => {
                    setMeditationId(program.id);
                    resetMeditation(program.id);
                  }}
                  className={`min-h-[48px] text-left rounded-lg border px-gutter-md py-gutter-sm transition-colors ${
                    selected
                      ? 'bg-light-secondary-container/60 dark:bg-dark-secondary-container/60 border-light-primary dark:border-dark-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {program.name}
                  </p>
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {program.durationLabel}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Guided Step Stage */}
          <div className="relative overflow-hidden rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-lg pb-10 flex flex-col gap-gutter-md">
            <CalmingWaterWaves
              active={meditationRunning}
              tideLevel={meditationRunning ? 0.72 : 0.4}
            />

            <div className="relative z-10 flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                Tahap {meditationState.stepIndex + 1} dari {activeMeditation.steps.length} ·{' '}
                {activeMeditation.focusLabel}
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
                {formatClock(remainingMeditationSeconds)}
              </span>
            </div>

            <div className="relative z-10 flex flex-col gap-gutter-xs">
              <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {meditationState.finished ? 'Meditasi Selesai dengan Damai' : activeMeditationStep.title}
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                {meditationState.finished
                  ? 'Buka matamu perlahan jika sebelumnya terpejam. Bawa ketenangan ini ke aktivitasmu berikutnya.'
                  : activeMeditationStep.prompt}
              </p>
            </div>

            <div className="relative z-10 flex flex-col gap-1">
              <div className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden">
                <div
                  className="h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all duration-300"
                  style={{ width: `${meditationState.finished ? 100 : meditationProgressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                <span>Tahap ini: {formatClock(meditationState.stepRemainingSec)}</span>
                <span>{meditationState.finished ? 100 : meditationProgressPct}% selesai</span>
              </div>
            </div>
          </div>

          {/* Meditation Controls */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <button
                type="button"
                onClick={handleToggleMeditation}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-gutter-lg rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {meditationRunning ? 'pause' : meditationState.finished ? 'replay' : 'self_improvement'}
                </span>
                <span>
                  {meditationRunning
                    ? 'Jeda'
                    : meditationState.finished
                    ? 'Ulangi Meditasi'
                    : meditationState.stepIndex > 0 ||
                      meditationState.stepRemainingSec < activeMeditation.steps[0].durationSec
                    ? 'Lanjutkan'
                    : 'Mulai Meditasi'}
                </span>
              </button>

              {!meditationState.finished &&
                meditationState.stepIndex + 1 < activeMeditation.steps.length && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = meditationState.stepIndex + 1;
                      setMeditationState({
                        stepIndex: nextIdx,
                        stepRemainingSec: activeMeditation.steps[nextIdx].durationSec,
                        finished: false,
                      });
                      if (chimeEnabled) {
                        playSoftPhaseChime(ensureChimeCtx(), 'hold');
                      }
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
                  >
                    <span>Tahap Berikutnya</span>
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                      skip_next
                    </span>
                  </button>
                )}

              {(meditationState.stepIndex > 0 ||
                meditationState.stepRemainingSec < activeMeditation.steps[0].durationSec ||
                meditationState.finished) && (
                <button
                  type="button"
                  onClick={() => resetMeditation()}
                  className="min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                    restart_alt
                  </span>
                  <span>Reset</span>
                </button>
              )}
            </div>

            <button
              type="button"
              aria-pressed={ambientEnabled}
              onClick={() => setAmbientEnabled((prev) => !prev)}
              className={`min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full border font-label text-label-md whitespace-nowrap transition-colors ${
                ambientEnabled
                  ? 'bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 border-light-primary/40 text-light-on-secondary-container dark:text-dark-on-secondary-container'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                {ambientEnabled ? 'spa' : 'volume_off'}
              </span>
              <span>Ombak 432Hz</span>
            </button>
          </div>

          {meditationState.finished && (
            <div className="rounded-lg bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm">
                Terima kasih sudah meluangkan waktu untuk dirimu. Apa yang kamu rasakan?
              </span>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {COMPLETION_MOODS.map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => setSelectedPostMood(mood)}
                    className={`min-h-[36px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${
                      selectedPostMood === mood
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface'
                    }`}
                  >
                    {mood}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
