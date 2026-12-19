import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { ELORA_ANIMATION_FRAMES } from '../data/luneaAssets';
import {
  buildWordVisemeQueue,
  detectAcousticLaughter,
  detectLaughterInText,
  getLaughMouthState,
  getSyllableFallbackFrame,
  IDLE_VOICE_FRAME,
  type EloraViseme,
  type EloraVoiceFrame,
  type WordVisemeCue,
} from '../lib/eloraLipSync';

export type EloraAvatarVariant = 'hero' | 'card' | 'mini';

const ELORA_INTERACTION_WHISPERS = [
  'Haha, hai! Aku di sini siap mendengarkanmu.',
  'Tarik napas pelan ya, kamu aman di sini.',
  'Kamu sudah berusaha sangat hebat hari ini.',
  'Ceritakan apa saja, aku tidak akan menghakimi.',
  'Senang sekali bisa menemanimu lagi.',
];

interface EloraLivingAvatarProps {
  /** Whether Elora is currently producing voice audio (live WebSocket or TTS) */
  isSpeaking?: boolean;
  /** Whether live microphone/session is actively listening */
  isListening?: boolean;
  /** Whether Elora is preparing a reply or connecting */
  isThinking?: boolean;
  /** User microphone level 0..100 */
  micLevel?: number;
  /** Live streaming spoken transcript or active TTS sentence for word-by-word lip-sync */
  spokenText?: string;
  /** Optional explicit laughter trigger/state */
  isLaughing?: boolean;
  /** Live vocal frequency frame ref updated at 60fps without React re-renders */
  voiceFrameRef?: MutableRefObject<EloraVoiceFrame>;
  /** Fallback scalar voice level 0..1 if no voiceFrameRef is supplied */
  voiceLevel?: number;
  /** Display preset */
  variant?: EloraAvatarVariant;
  /** Enables interactive click/tap smiling eyes & active laughing mouth */
  interactive?: boolean;
  /** Optional external trigger counter to show a warm smiling/laughing reaction */
  happyTrigger?: number;
  /** Optional callback fired when user interacts directly with Elora */
  onInteract?: (whisper: string) => void;
  /** Optional alt text */
  alt?: string;
  /** Optional extra wrapper className */
  className?: string;
}

const VISEME_LIST: Exclude<EloraViseme, 'closed'>[] = ['small', 'mid', 'open', 'round', 'happy'];

/**
 * Pixel-locked animated Elora portrait that animates ONLY her eyes (natural blinking
 * and curved smiling eyes when laughing/greeting) and her mouth/lips (active word-by-word
 * lip-sync when speaking and lively laughing mouth pulses when laughing).
 * Head, hair, shoulders, and background remain 100% still.
 */
export function EloraLivingAvatar({
  isSpeaking = false,
  isListening = false,
  isThinking = false,
  micLevel = 0,
  spokenText = '',
  isLaughing: explicitLaughing = false,
  voiceFrameRef,
  voiceLevel = 0,
  variant = 'hero',
  interactive = false,
  happyTrigger = 0,
  onInteract,
  alt = 'Elora dengan animasi kedipan mata dan gerakan bibir mengikuti kata demi kata',
  className = '',
}: EloraLivingAvatarProps) {
  const mouthWrapRefs = useRef<Record<Exclude<EloraViseme, 'closed'>, HTMLDivElement | null>>({
    small: null,
    mid: null,
    open: null,
    round: null,
    happy: null,
  });
  const mouthImgRefs = useRef<Record<Exclude<EloraViseme, 'closed'>, HTMLImageElement | null>>({
    small: null,
    mid: null,
    open: null,
    round: null,
    happy: null,
  });
  const blinkImgRef = useRef<HTMLImageElement | null>(null);
  const smileEyesRef = useRef<HTMLImageElement | null>(null);
  const glowRingRef = useRef<HTMLDivElement | null>(null);

  const smoothEnergyRef = useRef(0);
  const smoothOpennessRef = useRef(0);
  const lastVisemeRef = useRef<EloraViseme>('closed');
  const lastVisemeChangedAtRef = useRef(0);
  const visemeHoldUntilRef = useRef(0);
  const coArticulationStepRef = useRef(0);
  const whisperIdxRef = useRef(0);

  // Word-by-word streaming transcript cue queue
  const prevSpokenTextRef = useRef('');
  const wordQueueRef = useRef<WordVisemeCue[]>([]);
  const currentCueRef = useRef<WordVisemeCue | null>(null);
  const cueStartedAtRef = useRef(0);
  const levelHistoryRef = useRef<Array<{ t: number; level: number }>>([]);
  const laughHoldUntilRef = useRef(0);

  const [isHappy, setIsHappy] = useState(false);
  const happyTimerRef = useRef<number | null>(null);
  const propsRef = useRef({
    isSpeaking,
    isListening,
    isThinking,
    micLevel,
    voiceLevel,
    isHappy,
    spokenText,
    explicitLaughing,
  });
  propsRef.current = {
    isSpeaking,
    isListening,
    isThinking,
    micLevel,
    voiceLevel,
    isHappy,
    spokenText,
    explicitLaughing,
  };

  // Preload all pixel-locked frames once on mount so the first syllable never flickers
  useEffect(() => {
    Object.values(ELORA_ANIMATION_FRAMES).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Push newly streamed words into the word-by-word viseme queue
  useEffect(() => {
    const next = spokenText || '';
    const prev = prevSpokenTextRef.current;
    if (!next) {
      prevSpokenTextRef.current = '';
      wordQueueRef.current = [];
      currentCueRef.current = null;
      return;
    }

    if (next.startsWith(prev)) {
      const added = next.slice(prev.length);
      if (added) {
        const cues = buildWordVisemeQueue(added);
        wordQueueRef.current.push(...cues);
        // Prevent runaway backlog if a huge paragraph arrives at once
        if (wordQueueRef.current.length > 180) {
          wordQueueRef.current = wordQueueRef.current.slice(-120);
        }
      }
    } else {
      // Fresh sentence / new TTS message
      wordQueueRef.current = buildWordVisemeQueue(next);
      currentCueRef.current = null;
    }
    prevSpokenTextRef.current = next;

    if (detectLaughterInText(next)) {
      laughHoldUntilRef.current = Math.max(laughHoldUntilRef.current, performance.now() + 1300);
    }
  }, [spokenText]);

  const triggerHappyReaction = useCallback(
    (emitWhisper: boolean) => {
      setIsHappy(true);
      laughHoldUntilRef.current = performance.now() + 1450;
      if (happyTimerRef.current !== null) {
        window.clearTimeout(happyTimerRef.current);
      }
      happyTimerRef.current = window.setTimeout(() => {
        setIsHappy(false);
      }, 1700);

      if (emitWhisper) {
        const msg =
          ELORA_INTERACTION_WHISPERS[whisperIdxRef.current % ELORA_INTERACTION_WHISPERS.length];
        whisperIdxRef.current += 1;
        onInteract?.(msg);
      }
    },
    [onInteract]
  );

  // React to external happy trigger counter (e.g. "Sapa Elora" button)
  const prevHappyTriggerRef = useRef(happyTrigger);
  useEffect(() => {
    if (happyTrigger !== prevHappyTriggerRef.current) {
      prevHappyTriggerRef.current = happyTrigger;
      triggerHappyReaction(false);
    }
  }, [happyTrigger, triggerHappyReaction]);

  // Autonomous natural eye-blink loop (works smoothly even while speaking)
  useEffect(() => {
    let disposed = false;
    let timerId: number | null = null;
    let reopenId: number | null = null;

    const setBlinkOpacity = (val: string) => {
      if (blinkImgRef.current) {
        blinkImgRef.current.style.opacity = val;
      }
    };

    const scheduleBlink = (delayMs: number) => {
      timerId = window.setTimeout(() => {
        if (disposed) return;
        const smileEyesVisible = smileEyesRef.current?.style.opacity === '1';
        if (!propsRef.current.isHappy && !smileEyesVisible) {
          setBlinkOpacity('1');
        }
        const closeDuration = 120 + Math.random() * 45;
        reopenId = window.setTimeout(() => {
          if (disposed) return;
          setBlinkOpacity('0');
          if (Math.random() < 0.2 && !propsRef.current.isHappy) {
            scheduleBlink(180);
          } else {
            const pace = propsRef.current.isSpeaking ? 0.78 : 1;
            scheduleBlink((2500 + Math.random() * 2400) * pace);
          }
        }, closeDuration);
      }, delayMs);
    };

    scheduleBlink(1400 + Math.random() * 1600);

    return () => {
      disposed = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (reopenId !== null) window.clearTimeout(reopenId);
    };
  }, []);

  // 60fps word-by-word & laughter animation loop (strictly eyes & mouth only)
  useEffect(() => {
    let rafId: number | null = null;
    const startMs = performance.now();

    const applyMouthViseme = (next: EloraViseme) => {
      for (const v of VISEME_LIST) {
        const wrap = mouthWrapRefs.current[v];
        if (!wrap) continue;
        wrap.style.opacity = v === next ? '1' : '0';
      }
    };

    const resetMouthTransforms = () => {
      for (const v of VISEME_LIST) {
        const img = mouthImgRefs.current[v];
        if (img) {
          img.style.transform = 'scale(1, 1)';
        }
      }
    };

    const tick = (nowMs: number) => {
      const p = propsRef.current;
      const tSec = (nowMs - startMs) / 1000;

      // 1. Sample live audio energy / formant frame
      let frame: EloraVoiceFrame = IDLE_VOICE_FRAME;
      if (p.isSpeaking) {
        const refFrame = voiceFrameRef?.current;
        if (refFrame && (refFrame.level > 0.02 || refFrame.viseme !== 'closed')) {
          frame = refFrame;
        } else if (p.voiceLevel > 0.04) {
          const fallback = getSyllableFallbackFrame(tSec, 0.7);
          const blended = Math.min(1, Math.max(p.voiceLevel, fallback.level));
          frame = {
            ...fallback,
            level: blended,
            openness: Math.min(1, Math.max(fallback.openness, blended)),
            viseme:
              blended >= 0.52
                ? 'open'
                : blended >= 0.28
                ? 'mid'
                : fallback.viseme === 'closed'
                ? 'small'
                : fallback.viseme,
          };
        } else {
          frame = getSyllableFallbackFrame(tSec, 0.4);
        }
      }

      // 2. Track recent audio envelope for acoustic laughter burst detection
      if (p.isSpeaking) {
        levelHistoryRef.current.push({ t: nowMs, level: frame.level });
        if (levelHistoryRef.current.length > 65) {
          levelHistoryRef.current.shift();
        }
        if (detectAcousticLaughter(levelHistoryRef.current)) {
          laughHoldUntilRef.current = Math.max(laughHoldUntilRef.current, nowMs + 850);
        }
      } else if (levelHistoryRef.current.length > 0) {
        levelHistoryRef.current = [];
      }

      // 3. Step word-by-word cue queue while speaking
      let queuedCue: WordVisemeCue | null = null;
      if (p.isSpeaking) {
        let cue = currentCueRef.current;
        if (!cue || nowMs - cueStartedAtRef.current >= cue.durationMs) {
          if (wordQueueRef.current.length > 0) {
            cue = wordQueueRef.current.shift() || null;
            currentCueRef.current = cue;
            cueStartedAtRef.current = nowMs;
          } else {
            currentCueRef.current = null;
            cue = null;
          }
        }
        queuedCue = cue;
        if (queuedCue?.isLaugh) {
          laughHoldUntilRef.current = Math.max(laughHoldUntilRef.current, nowMs + 650);
        }
      } else {
        currentCueRef.current = null;
      }

      // 4. Determine active laughter/happy state (smiling eyes + active laughing mouth!)
      const isCurrentlyLaughing =
        p.explicitLaughing ||
        p.isHappy ||
        nowMs < laughHoldUntilRef.current ||
        Boolean(queuedCue?.isLaugh);

      // Smile eyes smoothly during laughter or greeting
      if (smileEyesRef.current) {
        smileEyesRef.current.style.opacity = isCurrentlyLaughing ? '1' : '0';
      }
      if (isCurrentlyLaughing && blinkImgRef.current) {
        blinkImgRef.current.style.opacity = '0';
      }

      // 5. Select target mouth viseme
      let targetViseme: EloraViseme = 'closed';

      if (isCurrentlyLaughing) {
        // Active joyful laughing mouth movement (NEVER static when laughing or greeting!)
        if (p.isSpeaking) {
          targetViseme = getLaughMouthState(tSec, Math.max(0.25, frame.level));
        } else {
          // On tap / "Sapa Elora" greeting smile -> gentle joyful chuckle cycle!
          const greetStep = Math.floor(tSec * 6.5) % 4;
          targetViseme =
            greetStep === 0 ? 'happy' : greetStep === 1 ? 'mid' : greetStep === 2 ? 'happy' : 'small';
        }
      } else if (p.isSpeaking) {
        // Combine real audio pause gating with exact word-by-word text viseme!
        if (frame.viseme === 'happy') {
          targetViseme = 'happy';
        } else if (frame.level < 0.085) {
          targetViseme = 'closed';
        } else if (queuedCue) {
          // Follow exact Indonesian word/vowel/consonant shape, boosted on loud syllables
          targetViseme =
            queuedCue.viseme === 'mid' && frame.level >= 0.56 ? 'open' : queuedCue.viseme;
        } else {
          targetViseme = frame.viseme;
        }

        // Anti-freeze co-articulation if audio holds steady on one non-closed mouth shape
        if (
          targetViseme !== 'closed' &&
          targetViseme === lastVisemeRef.current &&
          nowMs - lastVisemeChangedAtRef.current > 135
        ) {
          const cycle = coArticulationStepRef.current % 3;
          coArticulationStepRef.current += 1;
          if (targetViseme === 'open') {
            targetViseme = cycle === 0 ? 'mid' : cycle === 1 ? 'round' : 'small';
          } else if (targetViseme === 'mid') {
            targetViseme = cycle === 0 ? 'open' : cycle === 1 ? 'small' : 'round';
          } else if (targetViseme === 'round') {
            targetViseme = cycle === 0 ? 'mid' : cycle === 1 ? 'small' : 'open';
          } else {
            targetViseme = cycle === 0 ? 'mid' : cycle === 1 ? 'round' : 'open';
          }
        }
      }

      if (targetViseme !== lastVisemeRef.current) {
        const minHoldMs =
          !p.isSpeaking && !isCurrentlyLaughing
            ? 0
            : isCurrentlyLaughing
            ? 48
            : targetViseme === 'closed'
            ? 38
            : 34;
        if (
          nowMs >= visemeHoldUntilRef.current ||
          targetViseme === 'open' ||
          (!p.isSpeaking && !isCurrentlyLaughing)
        ) {
          lastVisemeRef.current = targetViseme;
          lastVisemeChangedAtRef.current = nowMs;
          visemeHoldUntilRef.current = nowMs + minHoldMs;
          applyMouthViseme(targetViseme);
        }
      }

      // 6. Subtle organic lower-lip movement strictly inside the stationary mouth mask
      const targetOpen = isCurrentlyLaughing
        ? p.isSpeaking
          ? Math.max(0.62, frame.openness)
          : 0.55 + Math.abs(Math.sin(tSec * 9.5)) * 0.25
        : p.isSpeaking
        ? frame.openness
        : 0;
      smoothOpennessRef.current += (targetOpen - smoothOpennessRef.current) * 0.36;
      const op = smoothOpennessRef.current;

      const activeViseme = lastVisemeRef.current;
      if ((p.isSpeaking || isCurrentlyLaughing) && activeViseme !== 'closed') {
        const activeImg = mouthImgRefs.current[activeViseme];
        if (activeImg) {
          const flutter =
            Math.sin(tSec * (isCurrentlyLaughing ? 26 : 21.5)) *
            (isCurrentlyLaughing ? 0.04 : 0.025) *
            Math.max(0.3, op);
          let sx = 1;
          let sy = 1;
          if (activeViseme === 'small') {
            sx = 0.99 + op * 0.025;
            sy = 0.94 + op * 0.14 + flutter;
          } else if (activeViseme === 'round') {
            sx = 0.95 + op * 0.03;
            sy = 0.98 + op * 0.14 + flutter;
          } else if (activeViseme === 'mid') {
            sx = 0.99 + op * 0.02;
            sy = 0.98 + op * 0.15 + flutter;
          } else if (activeViseme === 'happy') {
            sx = 1.0 + op * 0.03;
            sy = 1.02 + op * 0.14 + flutter;
          } else {
            // 'open' — fuller laughing/speaking jaw drop
            sx = 1.01 + op * 0.03;
            sy = (isCurrentlyLaughing ? 1.11 : 1.07) + op * 0.13 + flutter;
          }
          activeImg.style.transform = `scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        }
      } else if (op < 0.01) {
        resetMouthTransforms();
      }

      // 7. Subtle edge glow synced to voice level (portrait itself stays 100% still)
      const targetEnergy = p.isSpeaking
        ? frame.level
        : p.isListening
        ? Math.min(1, p.micLevel / 100)
        : 0;
      smoothEnergyRef.current += (targetEnergy - smoothEnergyRef.current) * 0.24;
      const energy = smoothEnergyRef.current;

      if (glowRingRef.current) {
        const glowOpacity = p.isSpeaking
          ? 0.4 + energy * 0.55
          : isCurrentlyLaughing
          ? 0.36
          : p.isListening
          ? 0.24 + energy * 0.4
          : p.isThinking
          ? 0.28
          : 0;
        glowRingRef.current.style.opacity = glowOpacity.toFixed(2);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [voiceFrameRef]);

  useEffect(() => {
    return () => {
      if (happyTimerRef.current !== null) window.clearTimeout(happyTimerRef.current);
    };
  }, []);

  const layerImgClass =
    'absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none';

  const content = (
    <div
      className={`relative w-full h-full overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-high ${
        variant === 'hero' ? 'rounded-2xl' : ''
      } ${className}`}
    >
      {/* Subtle audio-reactive inner glow along edges (does not move the portrait) */}
      <div
        ref={glowRingRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
        style={{
          opacity: 0,
          boxShadow: isSpeaking
            ? 'inset 0 0 20px rgba(0, 255, 136, 0.5)'
            : 'inset 0 0 16px rgba(34, 197, 94, 0.38)',
        }}
      />

      {/* Completely stationary 1:1 square stage so eye & mouth masks stay pixel-locked */}
      <div className="w-full h-full flex items-center justify-center">
        <div className="relative w-full h-full aspect-square shrink-0">
          {/* Base static portrait (open eyes, gentle closed smile) */}
          <img
            src={ELORA_ANIMATION_FRAMES.idle}
            alt={alt}
            draggable={false}
            referrerPolicy="no-referrer"
            className={layerImgClass}
          />

          {/* Masked eye-blink layer (only eyes animate) */}
          <img
            ref={blinkImgRef}
            src={ELORA_ANIMATION_FRAMES.blink}
            alt=""
            aria-hidden="true"
            draggable={false}
            referrerPolicy="no-referrer"
            className={`${layerImgClass} lunea-elora-eyes-mask transition-opacity duration-75`}
            style={{ opacity: 0 }}
          />

          {/* Masked joyful smiling-eyes layer (shown while laughing or greeted) */}
          <img
            ref={smileEyesRef}
            src={ELORA_ANIMATION_FRAMES.happy}
            alt=""
            aria-hidden="true"
            draggable={false}
            referrerPolicy="no-referrer"
            className={`${layerImgClass} lunea-elora-eyes-mask transition-opacity duration-150 ease-out`}
            style={{ opacity: 0 }}
          />

          {/* Stationary feathered mouth masks wrapping individually articulated lip layers */}
          {VISEME_LIST.map((v) => (
            <div
              key={v}
              ref={(el) => {
                mouthWrapRefs.current[v] = el;
              }}
              aria-hidden="true"
              className="absolute inset-0 lunea-elora-mouth-mask transition-opacity duration-[42ms] ease-out"
              style={{ opacity: 0 }}
            >
              <img
                ref={(el) => {
                  mouthImgRefs.current[v] = el;
                }}
                src={ELORA_ANIMATION_FRAMES[v]}
                alt=""
                draggable={false}
                referrerPolicy="no-referrer"
                className={`${layerImgClass} will-change-transform`}
                style={{ transformOrigin: '49.5% 50.8%' }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (interactive) {
    return (
      <button
        type="button"
        onClick={() => triggerHappyReaction(true)}
        aria-label="Sapa Elora agar mata dan senyumnya menyapa"
        className="relative block w-full h-full aspect-square cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-2xl"
      >
        {content}
      </button>
    );
  }

  return content;
}
