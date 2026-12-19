/**
 * Real-time adaptive frequency-band + word-by-word + laughter lip-sync engine
 * for Elora's pixel-locked anime avatar.
 */

export type EloraViseme = 'closed' | 'small' | 'mid' | 'open' | 'round' | 'happy';

export interface EloraVoiceFrame {
  /** Normalized overall speaking energy 0..1 */
  level: number;
  /** Low vocal band (~160–620 Hz, strong in O/U vowels) 0..1 */
  low: number;
  /** Mid vocal band (~620–2100 Hz, strong in A/E vowels) 0..1 */
  mid: number;
  /** High vocal band (~2100–5200 Hz, strong in I/S/T/C consonants) 0..1 */
  high: number;
  /** Continuous jaw-openness amount 0..1 for subtle organic lip shaping */
  openness: number;
  /** Selected mouth viseme */
  viseme: EloraViseme;
}

export const IDLE_VOICE_FRAME: EloraVoiceFrame = {
  level: 0,
  low: 0,
  mid: 0,
  high: 0,
  openness: 0,
  viseme: 'closed',
};

/**
 * Rolling adaptive loudness tracker so soft voices never stay stuck on "closed/small".
 */
export interface AdaptiveSpeechMeter {
  peak: number;
  prevLevel: number;
  dipFrames: number;
}

export function createAdaptiveSpeechMeter(): AdaptiveSpeechMeter {
  return { peak: 0.16, prevLevel: 0, dipFrames: 0 };
}

/**
 * Map a single Indonesian/English character to its approximate lip viseme
 * for word-by-word lip synchronization.
 */
export function mapCharToViseme(ch: string, energy = 0.6): EloraViseme {
  const c = ch.toLowerCase();
  if (c === ' ' || c === ',' || c === '.' || c === ';' || c === ':' || c === '!' || c === '?') {
    return 'closed';
  }
  // Bilabial closures (lips touch together briefly)
  if (c === 'p' || c === 'b' || c === 'm') {
    return 'closed';
  }
  // Rounded vowels & semi-vowels
  if (c === 'o' || c === 'u' || c === 'w') {
    return 'round';
  }
  // Open vowel
  if (c === 'a') {
    return energy >= 0.42 ? 'open' : 'mid';
  }
  // Spread / bright vowels & sibilants
  if (c === 'i' || c === 'e' || c === 'y' || c === 's' || c === 'c' || c === 'j' || c === 'z' || c === 'f' || c === 'v') {
    return 'small';
  }
  // Other voiced consonants open gently to mid/small depending on voice energy
  if (c === 'h' || c === 'r' || c === 'l' || c === 'n' || c === 'd' || c === 't' || c === 'k' || c === 'g') {
    return energy >= 0.5 ? 'mid' : 'small';
  }
  return energy >= 0.35 ? 'small' : 'closed';
}

export interface WordVisemeCue {
  viseme: EloraViseme;
  durationMs: number;
  isLaugh: boolean;
}

const LAUGH_WORD_REGEX =
  /^(?:h+a+h+a+[ha]*|h+e+h+e+[he]*|h+i+h+i+[hi]*|h+u+h+u+[hu]*|w+k+w+k+[wk]*|x+i+x+i+[xi]*|a+h+a+[ha]*|e+h+e+[he]*|kekeh|terkekeh|tertawa|ketawa|ngakak|giggle\w*|chuckle\w*|laugh\w*|lol|lmao)$/i;

const LAUGH_TEXT_REGEX =
  /(?:\b(?:h+a+h+a+[ha]*|h+e+h+e+[he]*|h+i+h+i+[hi]*|h+u+h+u+[hu]*|w+k+w+k+[wk]*|x+i+x+i+[xi]*|terkekeh|tertawa|ketawa|ngakak|giggle\w*|chuckle\w*|laugh\w*)\b|[😂🤣😆😄😃😁🤭])/i;

/**
 * Check whether the trailing active phrase of spoken text contains laughter.
 */
export function detectLaughterInText(text: string): boolean {
  if (!text) return false;
  const tail = text.slice(-55);
  return LAUGH_TEXT_REGEX.test(tail);
}

/**
 * Convert a chunk of Indonesian/English text into a paced word-by-word viseme cue list.
 */
export function buildWordVisemeQueue(text: string): WordVisemeCue[] {
  const cues: WordVisemeCue[] = [];
  if (!text) return cues;

  const tokens = text.split(/(\s+)/);
  for (const token of tokens) {
    if (!token) continue;
    if (/^\s+$/.test(token)) {
      cues.push({ viseme: 'closed', durationMs: 52, isLaugh: false });
      continue;
    }

    const stripped = token.replace(/[^a-zA-Z0-9\u00C0-\u024F]/g, '');
    const tokenIsLaugh =
      LAUGH_WORD_REGEX.test(stripped) || /[😂🤣😆😄😃😁🤭]/.test(token);

    if (tokenIsLaugh) {
      // Lively repeating chuckle bursts for laughing words (haha, hehe, wkwk, etc.)
      const pattern: EloraViseme[] = ['open', 'happy', 'mid', 'happy', 'open', 'small', 'happy'];
      for (const v of pattern) {
        cues.push({ viseme: v, durationMs: v === 'happy' ? 68 : 74, isLaugh: true });
      }
      continue;
    }

    for (let i = 0; i < token.length; i++) {
      const ch = token[i];
      const lower = ch.toLowerCase();
      if (lower === 'a' || lower === 'e' || lower === 'i' || lower === 'o' || lower === 'u') {
        const next = token[i + 1]?.toLowerCase() ?? '';
        const isDiphthong = next === 'i' || next === 'u' || next === 'a' || next === 'o';
        cues.push({
          viseme: mapCharToViseme(lower, 0.72),
          durationMs: isDiphthong ? 90 : 102,
          isLaugh: false,
        });
      } else if (/[.,!?;:]/.test(ch)) {
        cues.push({
          viseme: 'closed',
          durationMs: ch === '.' || ch === '?' || ch === '!' ? 160 : 95,
          isLaugh: false,
        });
      } else if (/[a-zA-Z]/.test(ch)) {
        const v = mapCharToViseme(lower, 0.5);
        cues.push({
          viseme: v,
          durationMs: v === 'closed' ? 54 : 46,
          isLaugh: false,
        });
      }
    }
  }
  return cues;
}

/**
 * Sample the exact viseme at a normalized playback progress (0..1) inside a text string.
 * Ideal for TTS audio playback where exact currentTime / duration is known.
 */
export function sampleVisemeFromTextProgress(
  text: string,
  progress01: number,
  energy = 0.65
): { viseme: EloraViseme; isLaugh: boolean } {
  const cues = buildWordVisemeQueue(text);
  if (cues.length === 0) return { viseme: 'closed', isLaugh: false };

  const totalMs = cues.reduce((sum, c) => sum + c.durationMs, 0);
  const targetMs = Math.max(0, Math.min(totalMs, totalMs * Math.max(0, Math.min(1, progress01))));
  let acc = 0;
  for (const cue of cues) {
    acc += cue.durationMs;
    if (targetMs <= acc) {
      return {
        viseme: cue.viseme === 'mid' && energy >= 0.62 ? 'open' : cue.viseme,
        isLaugh: cue.isLaugh,
      };
    }
  }
  const last = cues[cues.length - 1];
  return { viseme: last.viseme, isLaugh: last.isLaugh };
}

/**
 * Detect rhythmic staccato chuckle bursts in recent audio envelope samples
 * (3–7 energy peaks within ~0.9 seconds with crisp valleys between bursts).
 */
export function detectAcousticLaughter(samples: Array<{ t: number; level: number }>): boolean {
  if (samples.length < 14) return false;
  const now = samples[samples.length - 1].t;
  const recent = samples.filter((s) => now - s.t <= 950);
  if (recent.length < 12) return false;

  let peaks = 0;
  let wasHigh = false;
  for (const s of recent) {
    if (!wasHigh && s.level > 0.42) {
      peaks += 1;
      wasHigh = true;
    } else if (wasHigh && s.level < 0.24) {
      wasHigh = false;
    }
  }
  return peaks >= 3;
}

/**
 * Brisk, joyful laughing mouth alternation synced to audio energy.
 */
export function getLaughMouthState(timeSec: number, level = 0.65): EloraViseme {
  const cycle = Math.floor(timeSec * 8.5) % 4;
  if (cycle === 0) return level >= 0.22 ? 'open' : 'happy';
  if (cycle === 1) return 'happy';
  if (cycle === 2) return level >= 0.18 ? 'mid' : 'small';
  return 'happy';
}

/**
 * Classify normalized vocal frequency bands + energy delta into a natural, active viseme.
 */
export function classifyVisemeFromBands(
  level: number,
  low: number,
  mid: number,
  high: number,
  delta = 0
): EloraViseme {
  if (level < 0.09) return 'closed';
  if (delta < -0.22 && level < 0.34) {
    return level < 0.16 ? 'closed' : 'small';
  }
  if (low > mid * 1.06 && low > high * 1.15 && level >= 0.16) {
    return level >= 0.72 ? 'open' : 'round';
  }
  if (high > mid * 1.04 && level < 0.48) {
    return 'small';
  }
  if (level >= 0.56 || (mid >= 0.58 && level >= 0.44)) return 'open';
  if (level >= 0.30 || (mid >= 0.34 && level >= 0.22)) return 'mid';
  return 'small';
}

/**
 * Analyze Web Audio frequency bins (from an AnalyserNode) into an adaptive EloraVoiceFrame.
 */
export function analyzeFrequencyBins(
  freqData: Uint8Array,
  sampleRate: number,
  fftSize: number,
  meter?: AdaptiveSpeechMeter
): EloraVoiceFrame {
  const binCount = freqData.length;
  if (binCount === 0) return IDLE_VOICE_FRAME;

  const hzPerBin = sampleRate / fftSize;

  const bandEnergy = (minHz: number, maxHz: number): number => {
    const start = Math.max(1, Math.floor(minHz / hzPerBin));
    const end = Math.min(binCount - 1, Math.ceil(maxHz / hzPerBin));
    if (end < start) return 0;
    let sum = 0;
    let maxVal = 0;
    let count = 0;
    for (let i = start; i <= end; i++) {
      const v = freqData[i];
      sum += v;
      if (v > maxVal) maxVal = v;
      count++;
    }
    if (count === 0) return 0;
    const avg = sum / (count * 255);
    const peak = maxVal / 255;
    return avg * 0.52 + peak * 0.48;
  };

  const rawLow = bandEnergy(160, 620);
  const rawMid = bandEnergy(620, 2100);
  const rawHigh = bandEnergy(2100, 5200);
  const rawCombined = rawLow * 0.34 + rawMid * 0.46 + rawHigh * 0.2;

  if (rawCombined < 0.016) {
    if (meter) {
      meter.prevLevel *= 0.65;
      meter.peak = Math.max(0.14, meter.peak * 0.996);
    }
    return IDLE_VOICE_FRAME;
  }

  let gain = 3.2;
  let delta = 0;
  if (meter) {
    if (rawCombined > meter.peak) {
      meter.peak = meter.peak * 0.45 + rawCombined * 0.55;
    } else {
      meter.peak = Math.max(0.14, meter.peak * 0.993);
    }
    gain = Math.min(5.2, Math.max(2.2, 0.88 / Math.max(0.14, meter.peak)));
  }

  const low = Math.min(1, rawLow * gain * 0.95);
  const mid = Math.min(1, rawMid * gain * 1.05);
  const high = Math.min(1, rawHigh * gain * 1.18);
  const level = Math.min(1, Math.pow(Math.min(1, rawCombined * gain), 0.9));

  if (meter) {
    delta = level - meter.prevLevel;
    meter.prevLevel = level;
  }

  const viseme = classifyVisemeFromBands(level, low, mid, high, delta);
  const openness =
    viseme === 'closed'
      ? 0
      : viseme === 'small'
      ? Math.min(0.42, Math.max(0.16, level * 0.55))
      : viseme === 'round'
      ? Math.min(0.75, Math.max(0.38, level * 0.82))
      : viseme === 'mid'
      ? Math.min(0.82, Math.max(0.46, level * 0.88))
      : Math.min(1, Math.max(0.72, level * 1.05));

  return {
    level,
    low,
    mid,
    high,
    openness,
    viseme,
  };
}

/**
 * Lively natural Indonesian-cadence syllable fallback when an audio element
 * cannot expose Web Audio bins (e.g. suspended context after async fetch).
 */
export function getSyllableFallbackFrame(timeSec: number, seed = 0): EloraVoiceFrame {
  const t = timeSec + seed * 1.37;
  const phraseWave = Math.sin(t * 1.15) * 0.5 + 0.5;
  if (phraseWave < 0.11) {
    return IDLE_VOICE_FRAME;
  }

  const sylA = Math.max(0, Math.sin(t * 16.5));
  const sylB = Math.max(0, Math.sin(t * 10.7 + 1.4));
  const env = Math.min(1, sylA * 0.7 + sylB * 0.55) * (0.48 + 0.52 * phraseWave);

  if (env < 0.14) {
    return IDLE_VOICE_FRAME;
  }

  const vowelCycle = (t * 2.9 + Math.sin(t * 1.7) * 0.8) % 5;
  const normalizedVowel = vowelCycle < 0 ? vowelCycle + 5 : vowelCycle;

  let viseme: EloraViseme = 'mid';
  let low = env * 0.65;
  let mid = env * 0.9;
  let high = env * 0.55;

  if (normalizedVowel < 1.15) {
    viseme = env >= 0.46 ? 'open' : 'mid';
    mid = env;
  } else if (normalizedVowel < 2.2) {
    viseme = 'round';
    low = env * 1.05;
    mid = env * 0.65;
  } else if (normalizedVowel < 3.1) {
    viseme = 'small';
    high = env;
    mid = env * 0.7;
  } else if (normalizedVowel < 4.2) {
    viseme = env >= 0.34 ? 'mid' : 'small';
  } else {
    viseme = env >= 0.62 ? 'open' : 'round';
    low = env * 0.95;
  }

  const openness =
    viseme === 'small'
      ? Math.min(0.42, env * 0.55)
      : viseme === 'round'
      ? Math.min(0.75, Math.max(0.42, env * 0.8))
      : viseme === 'mid'
      ? Math.min(0.84, Math.max(0.48, env * 0.9))
      : Math.min(1, Math.max(0.74, env * 1.05));

  return {
    level: env,
    low: Math.min(1, low),
    mid: Math.min(1, mid),
    high: Math.min(1, high),
    openness,
    viseme,
  };
}

/**
 * Attach real-time Web Audio AnalyserNode + exact word-by-word text progress lip-sync
 * to an HTMLAudioElement (e.g. data-URI WAV returned by /api/elora/tts).
 */
export function createAudioElementLipSync(
  audioEl: HTMLAudioElement,
  onFrame: (frame: EloraVoiceFrame) => void,
  spokenText?: string
): () => void {
  let disposed = false;
  let rafId: number | null = null;
  let audioCtx: AudioContext | null = null;
  let sourceNode: MediaElementAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;
  let freqData: Uint8Array<ArrayBuffer> | null = null;
  let useFallback = false;
  const meter = createAdaptiveSpeechMeter();

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    if (audioCtx.state === 'running') {
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.34;
      freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      sourceNode = audioCtx.createMediaElementSource(audioEl);
      sourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
    } else {
      useFallback = true;
    }
  } catch {
    useFallback = true;
  }

  const startMs = performance.now();
  const tick = () => {
    if (disposed) return;
    if (audioEl.paused || audioEl.ended) {
      onFrame(IDLE_VOICE_FRAME);
      rafId = window.requestAnimationFrame(tick);
      return;
    }

    const baseFrame =
      !useFallback && analyser && freqData && audioCtx && audioCtx.state === 'running'
        ? (() => {
            analyser.getByteFrequencyData(freqData);
            return analyzeFrequencyBins(freqData, audioCtx.sampleRate, analyser.fftSize, meter);
          })()
        : getSyllableFallbackFrame((performance.now() - startMs) / 1000, 1.3);

    // Override mouth shape with exact word-by-word text cue when duration is known
    if (spokenText && Number.isFinite(audioEl.duration) && audioEl.duration > 0.15) {
      const progress = audioEl.currentTime / audioEl.duration;
      const cue = sampleVisemeFromTextProgress(spokenText, progress, baseFrame.level);
      const tSec = (performance.now() - startMs) / 1000;
      const viseme = cue.isLaugh
        ? getLaughMouthState(tSec, baseFrame.level)
        : baseFrame.level < 0.08
        ? 'closed'
        : cue.viseme;
      onFrame({
        ...baseFrame,
        viseme,
        openness: cue.isLaugh ? Math.max(0.62, baseFrame.openness) : baseFrame.openness,
      });
    } else {
      onFrame(baseFrame);
    }

    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    onFrame(IDLE_VOICE_FRAME);
    try {
      sourceNode?.disconnect();
      analyser?.disconnect();
    } catch {
      // Ignore cleanup errors
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      void audioCtx.close().catch(() => {});
    }
  };
}
