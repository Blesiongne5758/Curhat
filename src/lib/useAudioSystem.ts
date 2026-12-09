import { useCallback, useEffect, useRef, useState } from 'react';

export type MicStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'muted'
  | 'denied'
  | 'unavailable';

export type SoundMode = 'podcast' | 'karaoke';

export interface UseAudioSystemOptions {
  mode: SoundMode;
  initialMicGain?: number;
  initialEchoLevel?: number;
  initialSpeakerVolume?: number;
}

export interface AudioSystemState {
  // Mic state
  micStatus: MicStatus;
  micError: string | null;
  micLevel: number;
  micGain: number;
  micMonitorEnabled: boolean;
  // Speaker / Sound system state
  speakerEnabled: boolean;
  speakerVolume: number;
  speakerLevel: number;
  echoLevel: number;
  audioContextState: AudioContextState | 'uninitialized';
  isLoopPlaying: boolean;
  lastTestPlayedAt: number | null;
  // Pre-broadcast voice test recording & playback
  voiceTestState: 'idle' | 'recording' | 'ready' | 'playing';
  voiceTestDurationSec: number;
  voiceTestUrl: string | null;
  voiceTestError: string | null;
  // Actions
  enableMic: () => Promise<MediaStream | null>;
  disableMic: () => void;
  toggleMic: () => Promise<void>;
  toggleMicMute: () => void;
  setMicGain: (val: number) => void;
  setMicMonitorEnabled: (enabled: boolean) => void;
  toggleSpeaker: () => void;
  setSpeakerEnabled: (enabled: boolean) => void;
  setSpeakerVolume: (val: number) => void;
  setEchoLevel: (val: number) => void;
  playTestSound: () => Promise<void>;
  startVoiceTestRecording: () => Promise<void>;
  stopVoiceTestRecording: () => void;
  toggleVoiceTestPlayback: () => Promise<void>;
  clearVoiceTest: () => void;
  setPlaybackActive: (active: boolean) => Promise<void>;
  getCaptureStream: () => Promise<MediaStream | null>;
}

function computeRmsLevel(analyser: AnalyserNode, buffer: Uint8Array<ArrayBuffer>): number {
  analyser.getByteTimeDomainData(buffer);
  let sumSquares = 0;
  for (let i = 0; i < buffer.length; i++) {
    const normalized = (buffer[i] - 128) / 128;
    sumSquares += normalized * normalized;
  }
  const rms = Math.sqrt(sumSquares / buffer.length);
  // Boost perceptual sensitivity slightly for voice & soft pads
  return Math.min(100, Math.round(rms * 260));
}

export function useAudioSystem(options: UseAudioSystemOptions): AudioSystemState {
  const {
    mode,
    initialMicGain = 80,
    initialEchoLevel = 35,
    initialSpeakerVolume = 75,
  } = options;

  const [micStatus, setMicStatus] = useState<MicStatus>('idle');
  const [micError, setMicError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [micGain, setMicGainState] = useState(initialMicGain);
  const [micMonitorEnabled, setMicMonitorEnabledState] = useState(false);

  const [speakerEnabled, setSpeakerEnabledState] = useState(true);
  const [speakerVolume, setSpeakerVolumeState] = useState(initialSpeakerVolume);
  const [speakerLevel, setSpeakerLevel] = useState(0);
  const [echoLevel, setEchoLevelState] = useState(initialEchoLevel);
  const [audioContextState, setAudioContextState] = useState<AudioContextState | 'uninitialized'>('uninitialized');
  const [isLoopPlaying, setIsLoopPlaying] = useState(false);
  const [lastTestPlayedAt, setLastTestPlayedAt] = useState<number | null>(null);
  const [voiceTestState, setVoiceTestState] = useState<'idle' | 'recording' | 'ready' | 'playing'>('idle');
  const [voiceTestDurationSec, setVoiceTestDurationSec] = useState(0);
  const [voiceTestUrl, setVoiceTestUrl] = useState<string | null>(null);
  const [voiceTestError, setVoiceTestError] = useState<string | null>(null);

  // Refs for Web Audio graph
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const masterAnalyserRef = useRef<AnalyserNode | null>(null);

  // Mic nodes
  const micStreamRef = useRef<MediaStream | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micGainNodeRef = useRef<GainNode | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const monitorDryGainRef = useRef<GainNode | null>(null);
  const echoDelayRef = useRef<DelayNode | null>(null);
  const echoFeedbackRef = useRef<GainNode | null>(null);
  const echoWetGainRef = useRef<GainNode | null>(null);

  // Voice test recording/playback refs
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const voiceRecordTimerRef = useRef<number | null>(null);
  const voiceTestAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceTestUrlRef = useRef<string | null>(null);

  // Loop scheduler refs
  const loopIntervalRef = useRef<number | null>(null);
  const loopStepRef = useRef(0);
  const meterRafRef = useRef<number | null>(null);

  // Latest values in refs for immediate synchronous audio updates
  const speakerEnabledRef = useRef(speakerEnabled);
  const speakerVolumeRef = useRef(speakerVolume);
  const micGainRef = useRef(micGain);
  const echoLevelRef = useRef(echoLevel);
  const micMonitorRef = useRef(micMonitorEnabled);
  const micStatusRef = useRef(micStatus);

  speakerEnabledRef.current = speakerEnabled;
  speakerVolumeRef.current = speakerVolume;
  micGainRef.current = micGain;
  echoLevelRef.current = echoLevel;
  micMonitorRef.current = micMonitorEnabled;
  micStatusRef.current = micStatus;

  const syncGainNodes = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;

    if (masterGainRef.current) {
      const targetMaster = speakerEnabledRef.current
        ? Math.max(0, Math.min(1, speakerVolumeRef.current / 100)) * 0.9
        : 0;
      masterGainRef.current.gain.setTargetAtTime(targetMaster, now, 0.03);
    }

    if (micGainNodeRef.current) {
      const targetMic =
        micStatusRef.current === 'active'
          ? Math.max(0, Math.min(1.6, (micGainRef.current / 100) * 1.4))
          : 0;
      micGainNodeRef.current.gain.setTargetAtTime(targetMic, now, 0.03);
    }

    const monitorActive = micMonitorRef.current && micStatusRef.current === 'active';
    if (monitorDryGainRef.current) {
      monitorDryGainRef.current.gain.setTargetAtTime(monitorActive ? 0.65 : 0, now, 0.03);
    }
    if (echoFeedbackRef.current) {
      const fb = Math.min(0.55, (echoLevelRef.current / 100) * 0.52);
      echoFeedbackRef.current.gain.setTargetAtTime(fb, now, 0.03);
    }
    if (echoWetGainRef.current) {
      const wet = monitorActive ? (echoLevelRef.current / 100) * 0.5 : 0;
      echoWetGainRef.current.gain.setTargetAtTime(wet, now, 0.03);
    }

    if (voiceTestAudioRef.current) {
      voiceTestAudioRef.current.volume = speakerEnabledRef.current
        ? Math.max(0, Math.min(1, speakerVolumeRef.current / 100))
        : 0;
    }
  }, []);

  const ensureAudioContext = useCallback(async (): Promise<AudioContext | null> => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    let ctx = ctxRef.current;
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioCtx();
      ctxRef.current = ctx;

      const masterGain = ctx.createGain();
      const masterAnalyser = ctx.createAnalyser();
      masterAnalyser.fftSize = 256;
      masterAnalyser.smoothingTimeConstant = 0.75;

      masterGain.connect(masterAnalyser);
      masterAnalyser.connect(ctx.destination);

      masterGainRef.current = masterGain;
      masterAnalyserRef.current = masterAnalyser;

      ctx.onstatechange = () => {
        if (ctxRef.current) {
          setAudioContextState(ctxRef.current.state);
        }
      };
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Browser may still require a user gesture
      }
    }

    setAudioContextState(ctx.state);
    syncGainNodes();
    return ctx;
  }, [syncGainNodes]);

  // Real-time VU Meter loop for both Microphone Input & Sound System Output
  useEffect(() => {
    let micBuffer: Uint8Array<ArrayBuffer> | null = null;
    let outBuffer: Uint8Array<ArrayBuffer> | null = null;

    const tick = () => {
      if (micAnalyserRef.current && micStatusRef.current === 'active') {
        if (!micBuffer || micBuffer.length !== micAnalyserRef.current.frequencyBinCount) {
          micBuffer = new Uint8Array(new ArrayBuffer(micAnalyserRef.current.frequencyBinCount));
        }
        setMicLevel(computeRmsLevel(micAnalyserRef.current, micBuffer));
      } else {
        setMicLevel(0);
      }

      if (masterAnalyserRef.current && speakerEnabledRef.current) {
        if (!outBuffer || outBuffer.length !== masterAnalyserRef.current.frequencyBinCount) {
          outBuffer = new Uint8Array(new ArrayBuffer(masterAnalyserRef.current.frequencyBinCount));
        }
        setSpeakerLevel(computeRmsLevel(masterAnalyserRef.current, outBuffer));
      } else {
        setSpeakerLevel(0);
      }

      meterRafRef.current = window.requestAnimationFrame(tick);
    };

    meterRafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (meterRafRef.current !== null) {
        window.cancelAnimationFrame(meterRafRef.current);
      }
    };
  }, []);

  const stopSoundLoop = useCallback(() => {
    if (loopIntervalRef.current !== null) {
      window.clearInterval(loopIntervalRef.current);
      loopIntervalRef.current = null;
    }
    setIsLoopPlaying(false);
  }, []);

  const playSoftNote = useCallback(
    (freq: number, durationSec: number, volume = 0.08, type: OscillatorType = 'sine', delayOffset = 0) => {
      const ctx = ctxRef.current;
      const master = masterGainRef.current;
      if (!ctx || !master || ctx.state !== 'running') return;

      const startAt = ctx.currentTime + delayOffset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startAt);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, startAt);

      env.gain.setValueAtTime(0.0001, startAt);
      env.gain.linearRampToValueAtTime(volume, startAt + Math.min(0.18, durationSec * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

      osc.connect(filter);
      filter.connect(env);
      env.connect(master);

      osc.start(startAt);
      osc.stop(startAt + durationSec + 0.04);
    },
    []
  );

  const playSoundStep = useCallback(() => {
    const step = loopStepRef.current;
    loopStepRef.current += 1;

    if (mode === 'karaoke') {
      // Gentle 4-chord warm lo-fi backing progression: Cmaj7 - Am7 - Fmaj7 - G6
      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 329.63], // G6
      ];
      const chord = chords[step % chords.length];
      chord.forEach((f, idx) => {
        playSoftNote(f, 2.5, 0.048, idx === 0 ? 'triangle' : 'sine', idx * 0.06);
      });
      // Subtle melody bell hint on beat
      const bell = chord[(step + 2) % chord.length] * 2;
      playSoftNote(bell, 1.1, 0.032, 'sine', 0.85);
    } else {
      // Podcast warm studio lounge pad
      const pads = [
        [196.0, 246.94, 293.66], // G warm triad
        [174.61, 220.0, 261.63], // F warm triad
        [164.81, 196.0, 246.94], // Em7 feel
        [146.83, 220.0, 261.63], // Dsus
      ];
      const triad = pads[step % pads.length];
      triad.forEach((f, idx) => {
        playSoftNote(f, 3.3, 0.038, 'sine', idx * 0.12);
      });
    }
  }, [mode, playSoftNote]);

  const setPlaybackActive = useCallback(
    async (active: boolean) => {
      if (!active) {
        stopSoundLoop();
        return;
      }

      const ctx = await ensureAudioContext();
      if (!ctx) return;

      if (loopIntervalRef.current !== null) {
        return;
      }

      setIsLoopPlaying(true);
      playSoundStep();
      const intervalMs = mode === 'karaoke' ? 2400 : 3200;
      loopIntervalRef.current = window.setInterval(() => {
        playSoundStep();
      }, intervalMs);
    },
    [ensureAudioContext, mode, playSoundStep, stopSoundLoop]
  );

  const playTestSound = useCallback(async () => {
    const ctx = await ensureAudioContext();
    if (!ctx) return;
    if (!speakerEnabledRef.current) {
      setSpeakerEnabledState(true);
      speakerEnabledRef.current = true;
      syncGainNodes();
    }
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playSoftNote(freq, 0.45, 0.11, 'sine', idx * 0.11);
    });
    setLastTestPlayedAt(Date.now());
  }, [ensureAudioContext, playSoftNote, syncGainNodes]);

  const cleanupMicNodes = useCallback(() => {
    try {
      micSourceRef.current?.disconnect();
      micGainNodeRef.current?.disconnect();
      micAnalyserRef.current?.disconnect();
      monitorDryGainRef.current?.disconnect();
      echoDelayRef.current?.disconnect();
      echoFeedbackRef.current?.disconnect();
      echoWetGainRef.current?.disconnect();
    } catch {
      // Ignore disconnect errors on already disposed nodes
    }
    micSourceRef.current = null;
    micGainNodeRef.current = null;
    micAnalyserRef.current = null;
    micDestRef.current = null;
    monitorDryGainRef.current = null;
    echoDelayRef.current = null;
    echoFeedbackRef.current = null;
    echoWetGainRef.current = null;

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  }, []);

  const disableMic = useCallback(() => {
    if (voiceRecordTimerRef.current !== null) {
      window.clearInterval(voiceRecordTimerRef.current);
      voiceRecordTimerRef.current = null;
    }
    if (voiceRecorderRef.current && voiceRecorderRef.current.state !== 'inactive') {
      try {
        voiceRecorderRef.current.stop();
      } catch {
        // Ignore already stopped recorder
      }
    }
    cleanupMicNodes();
    setMicStatus('idle');
    micStatusRef.current = 'idle';
    setMicLevel(0);
    setMicError(null);
  }, [cleanupMicNodes]);

  const enableMic = useCallback(async (): Promise<MediaStream | null> => {
    if (micStreamRef.current && (micStatusRef.current === 'active' || micStatusRef.current === 'muted')) {
      micStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
      setMicStatus('active');
      micStatusRef.current = 'active';
      setMicError(null);
      syncGainNodes();
      return micStreamRef.current;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicStatus('unavailable');
      micStatusRef.current = 'unavailable';
      setMicError('Browser atau perangkat tidak mendukung akses mikrofon.');
      return null;
    }

    setMicStatus('requesting');
    micStatusRef.current = 'requesting';
    setMicError(null);

    try {
      const ctx = await ensureAudioContext();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      cleanupMicNodes();
      micStreamRef.current = stream;

      if (ctx && masterGainRef.current) {
        const source = ctx.createMediaStreamSource(stream);
        const micGainNode = ctx.createGain();
        const micAnalyser = ctx.createAnalyser();
        micAnalyser.fftSize = 256;
        micAnalyser.smoothingTimeConstant = 0.65;

        const monitorDry = ctx.createGain();
        const delay = ctx.createDelay(1.0);
        delay.delayTime.value = 0.22;
        const feedback = ctx.createGain();
        const echoWet = ctx.createGain();
        const processedDest = ctx.createMediaStreamDestination();

        source.connect(micGainNode);
        micGainNode.connect(micAnalyser);
        micGainNode.connect(processedDest);

        // Optional headphone monitoring + echo path
        micGainNode.connect(monitorDry);
        monitorDry.connect(masterGainRef.current);

        micGainNode.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(echoWet);
        echoWet.connect(masterGainRef.current);

        micSourceRef.current = source;
        micGainNodeRef.current = micGainNode;
        micAnalyserRef.current = micAnalyser;
        micDestRef.current = processedDest;
        monitorDryGainRef.current = monitorDry;
        echoDelayRef.current = delay;
        echoFeedbackRef.current = feedback;
        echoWetGainRef.current = echoWet;
      }

      // Listen if hardware mic gets unplugged/ended
      stream.getAudioTracks().forEach((track) => {
        track.onended = () => {
          disableMic();
        };
      });

      setMicStatus('active');
      micStatusRef.current = 'active';
      syncGainNodes();
      return stream;
    } catch (err) {
      const domName = err instanceof DOMException ? err.name : '';
      if (domName === 'NotAllowedError' || domName === 'PermissionDeniedError' || domName === 'SecurityError') {
        setMicStatus('denied');
        micStatusRef.current = 'denied';
        setMicError('Izin mikrofon ditolak browser. Izinkan akses mikrofon di ikon gembok/alamat browser.');
      } else if (domName === 'NotFoundError' || domName === 'DevicesNotFoundError') {
        setMicStatus('unavailable');
        micStatusRef.current = 'unavailable';
        setMicError('Perangkat mikrofon tidak ditemukan pada perangkat ini.');
      } else {
        setMicStatus('unavailable');
        micStatusRef.current = 'unavailable';
        setMicError('Tidak dapat mengakses mikrofon saat ini.');
      }
      return null;
    }
  }, [cleanupMicNodes, disableMic, ensureAudioContext, syncGainNodes]);

  const toggleMicMute = useCallback(() => {
    if (!micStreamRef.current) return;
    if (micStatusRef.current === 'active') {
      micStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
      setMicStatus('muted');
      micStatusRef.current = 'muted';
      setMicLevel(0);
    } else if (micStatusRef.current === 'muted') {
      micStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
      setMicStatus('active');
      micStatusRef.current = 'active';
    }
    syncGainNodes();
  }, [syncGainNodes]);

  const toggleMic = useCallback(async () => {
    if (micStatusRef.current === 'active' || micStatusRef.current === 'muted') {
      disableMic();
    } else {
      await enableMic();
    }
  }, [disableMic, enableMic]);

  const getCaptureStream = useCallback(async (): Promise<MediaStream | null> => {
    const rawStream = await enableMic();
    if (!rawStream) return null;
    return micDestRef.current?.stream || rawStream;
  }, [enableMic]);

  const setMicGain = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, val));
      setMicGainState(clamped);
      micGainRef.current = clamped;
      syncGainNodes();
    },
    [syncGainNodes]
  );

  const setMicMonitorEnabled = useCallback(
    (enabled: boolean) => {
      setMicMonitorEnabledState(enabled);
      micMonitorRef.current = enabled;
      void ensureAudioContext().then(() => syncGainNodes());
    },
    [ensureAudioContext, syncGainNodes]
  );

  const setSpeakerEnabled = useCallback(
    (enabled: boolean) => {
      setSpeakerEnabledState(enabled);
      speakerEnabledRef.current = enabled;
      void ensureAudioContext().then(() => syncGainNodes());
    },
    [ensureAudioContext, syncGainNodes]
  );

  const toggleSpeaker = useCallback(() => {
    setSpeakerEnabled(!speakerEnabledRef.current);
  }, [setSpeakerEnabled]);

  const setSpeakerVolume = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, val));
      setSpeakerVolumeState(clamped);
      speakerVolumeRef.current = clamped;
      if (clamped > 0 && !speakerEnabledRef.current) {
        setSpeakerEnabledState(true);
        speakerEnabledRef.current = true;
      }
      syncGainNodes();
    },
    [syncGainNodes]
  );

  const setEchoLevel = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, val));
      setEchoLevelState(clamped);
      echoLevelRef.current = clamped;
      syncGainNodes();
    },
    [syncGainNodes]
  );

  const stopVoiceTestRecording = useCallback(() => {
    if (voiceRecordTimerRef.current !== null) {
      window.clearInterval(voiceRecordTimerRef.current);
      voiceRecordTimerRef.current = null;
    }
    const recorder = voiceRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore already stopped recorder
      }
    }
  }, []);

  const clearVoiceTest = useCallback(() => {
    stopVoiceTestRecording();
    if (voiceTestAudioRef.current) {
      voiceTestAudioRef.current.pause();
      voiceTestAudioRef.current.currentTime = 0;
      voiceTestAudioRef.current = null;
    }
    if (voiceTestUrlRef.current) {
      URL.revokeObjectURL(voiceTestUrlRef.current);
      voiceTestUrlRef.current = null;
    }
    setVoiceTestUrl(null);
    setVoiceTestDurationSec(0);
    setVoiceTestError(null);
    setVoiceTestState('idle');
  }, [stopVoiceTestRecording]);

  const startVoiceTestRecording = useCallback(async () => {
    setVoiceTestError(null);

    if (voiceTestAudioRef.current) {
      voiceTestAudioRef.current.pause();
      voiceTestAudioRef.current.currentTime = 0;
      voiceTestAudioRef.current = null;
    }

    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      setVoiceTestError('Browser ini belum mendukung perekaman uji suara. Gunakan tombol Pantau Suara Mic untuk mendengar langsung.');
      return;
    }

    const stream = await getCaptureStream();
    if (!stream) {
      setVoiceTestError('Aktifkan izin mikrofon terlebih dahulu untuk merekam uji suara.');
      return;
    }

    if (voiceTestUrlRef.current) {
      URL.revokeObjectURL(voiceTestUrlRef.current);
      voiceTestUrlRef.current = null;
      setVoiceTestUrl(null);
    }

    voiceChunksRef.current = [];
    setVoiceTestDurationSec(0);

    const candidateMimeTypes = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
    ];
    const supportedType =
      typeof MediaRecorder.isTypeSupported === 'function'
        ? candidateMimeTypes.find((type) => MediaRecorder.isTypeSupported(type))
        : undefined;

    let recorder: MediaRecorder;
    try {
      recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        setVoiceTestError('Gagal memulai perekam suara di browser ini.');
        return;
      }
    }

    voiceRecorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        voiceChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      if (voiceRecordTimerRef.current !== null) {
        window.clearInterval(voiceRecordTimerRef.current);
        voiceRecordTimerRef.current = null;
      }
      const chunks = voiceChunksRef.current;
      if (chunks.length === 0) {
        setVoiceTestError('Suara tidak terekam. Pastikan mic tidak dimute dan coba lagi.');
        setVoiceTestState('idle');
        return;
      }
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      const nextUrl = URL.createObjectURL(blob);
      if (voiceTestUrlRef.current) {
        URL.revokeObjectURL(voiceTestUrlRef.current);
      }
      voiceTestUrlRef.current = nextUrl;
      setVoiceTestUrl(nextUrl);
      setVoiceTestState('ready');
    };

    recorder.onerror = () => {
      if (voiceRecordTimerRef.current !== null) {
        window.clearInterval(voiceRecordTimerRef.current);
        voiceRecordTimerRef.current = null;
      }
      setVoiceTestError('Terjadi kendala saat merekam suara uji coba.');
      setVoiceTestState('idle');
    };

    recorder.start(200);
    setVoiceTestState('recording');

    let sec = 0;
    voiceRecordTimerRef.current = window.setInterval(() => {
      sec += 1;
      setVoiceTestDurationSec(sec);
      if (sec >= 10) {
        stopVoiceTestRecording();
      }
    }, 1000);
  }, [getCaptureStream, stopVoiceTestRecording]);

  const toggleVoiceTestPlayback = useCallback(async () => {
    if (!voiceTestUrlRef.current) return;
    setVoiceTestError(null);

    if (!speakerEnabledRef.current) {
      setSpeakerEnabledState(true);
      speakerEnabledRef.current = true;
      syncGainNodes();
    }

    if (voiceTestAudioRef.current && !voiceTestAudioRef.current.paused) {
      voiceTestAudioRef.current.pause();
      voiceTestAudioRef.current.currentTime = 0;
      setVoiceTestState('ready');
      return;
    }

    const audioEl = voiceTestAudioRef.current || new Audio(voiceTestUrlRef.current);
    if (audioEl.src !== voiceTestUrlRef.current) {
      audioEl.src = voiceTestUrlRef.current;
    }
    audioEl.volume = speakerEnabledRef.current
      ? Math.max(0, Math.min(1, speakerVolumeRef.current / 100))
      : 0;
    audioEl.onended = () => {
      setVoiceTestState('ready');
    };
    audioEl.onerror = () => {
      setVoiceTestError('Tidak dapat memutar ulang rekaman suara di browser ini.');
      setVoiceTestState('ready');
    };
    voiceTestAudioRef.current = audioEl;

    try {
      audioEl.currentTime = 0;
      await audioEl.play();
      setVoiceTestState('playing');
    } catch {
      setVoiceTestError('Klik Putar lagi untuk mendengarkan rekaman suara Anda.');
      setVoiceTestState('ready');
    }
  }, [syncGainNodes]);

  // Full cleanup when unmounting screen
  useEffect(() => {
    return () => {
      stopVoiceTestRecording();
      if (voiceTestAudioRef.current) {
        voiceTestAudioRef.current.pause();
        voiceTestAudioRef.current = null;
      }
      if (voiceTestUrlRef.current) {
        URL.revokeObjectURL(voiceTestUrlRef.current);
        voiceTestUrlRef.current = null;
      }
      stopSoundLoop();
      cleanupMicNodes();
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        void ctxRef.current.close().catch(() => undefined);
      }
    };
  }, [cleanupMicNodes, stopSoundLoop, stopVoiceTestRecording]);

  return {
    micStatus,
    micError,
    micLevel,
    micGain,
    micMonitorEnabled,
    speakerEnabled,
    speakerVolume,
    speakerLevel,
    echoLevel,
    audioContextState,
    isLoopPlaying,
    lastTestPlayedAt,
    voiceTestState,
    voiceTestDurationSec,
    voiceTestUrl,
    voiceTestError,
    enableMic,
    disableMic,
    toggleMic,
    toggleMicMute,
    setMicGain,
    setMicMonitorEnabled,
    toggleSpeaker,
    setSpeakerEnabled,
    setSpeakerVolume,
    setEchoLevel,
    playTestSound,
    startVoiceTestRecording,
    stopVoiceTestRecording,
    toggleVoiceTestPlayback,
    clearVoiceTest,
    setPlaybackActive,
    getCaptureStream,
  };
}
