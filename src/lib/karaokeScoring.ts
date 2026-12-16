import type { AvatarId } from '../types/lunea';

export type KaraokeScoreMode = 'single' | 'duet';
export type KaraokeScoreGrade = 'S' | 'A' | 'B' | 'C';

export interface KaraokeSingerScoreSummary {
  name: string;
  avatarId: AvatarId;
  roleLabel: string;
  score: number;
  vocalAccuracy: number;
  avgEnergy: number;
}

export interface KaraokeLiveScoreResult {
  id: string;
  mode: KaraokeScoreMode;
  songTitle: string;
  totalScore: number;
  grade: KaraokeScoreGrade;
  headline: string;
  feedback: string;
  vocalScore: number;
  rhythmScore: number;
  harmonyScore?: number;
  durationSec: number;
  completionPct: number;
  micVerified: boolean;
  singers: KaraokeSingerScoreSummary[];
  recordedAtLabel: string;
}

export interface ComputeKaraokeScoreInput {
  mode: KaraokeScoreMode;
  songTitle: string;
  songDurationSec: number;
  stageSeconds: number;
  elapsedSingSec: number;
  hostName: string;
  hostAvatarId: AvatarId;
  hostSamples: number[];
  hostMicWasActive: boolean;
  partnerName?: string;
  partnerAvatarId?: AvatarId;
  partnerSamples?: number[];
  partnerConnected?: boolean;
  duetOverlapTicks?: number;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function evaluateVocalSamples(samples: number[], micActive: boolean, durationSec: number): {
  score: number;
  accuracy: number;
  avgEnergy: number;
} {
  if (!micActive || samples.length === 0) {
    // Fallback when mic permission wasn't active during session
    const base = 74 + Math.min(12, Math.round(durationSec / 10));
    return {
      score: clamp(base, 72, 86),
      accuracy: clamp(base - 2, 70, 84),
      avgEnergy: 0,
    };
  }

  let activeCount = 0;
  let sweetSpotCount = 0;
  let energySum = 0;
  let deltaSum = 0;

  for (let i = 0; i < samples.length; i++) {
    const val = samples[i];
    energySum += val;
    if (val >= 7) {
      activeCount++;
    }
    if (val >= 10 && val <= 88) {
      sweetSpotCount++;
    }
    if (i > 0 && val >= 7 && samples[i - 1] >= 7) {
      deltaSum += Math.abs(val - samples[i - 1]);
    }
  }

  const total = samples.length;
  const avgEnergy = Math.round(energySum / total);
  const activityRatio = activeCount / total;
  const sweetSpotRatio = activeCount > 0 ? sweetSpotCount / activeCount : 0;
  const avgDelta = activeCount > 1 ? deltaSum / Math.max(1, activeCount - 1) : 12;
  const stabilityFactor = clamp(1 - avgDelta / 42, 0.35, 1);

  if (activeCount === 0) {
    return {
      score: clamp(66 + Math.min(8, Math.round(durationSec / 12)), 66, 75),
      accuracy: 68,
      avgEnergy: 0,
    };
  }

  // Reward authentic singing projection, phrase engagement, and smooth pitch/dynamic stability
  const engagementScore = clamp(activityRatio * 105, 0.25, 1) * 34;
  const controlScore = sweetSpotRatio * 34;
  const stabilityScore = stabilityFactor * 30;
  const accuracy = clamp(Math.round(52 + sweetSpotRatio * 24 + stabilityFactor * 22), 62, 99);
  const rawScore = Math.round(28 + engagementScore * 0.72 + controlScore * 0.72 + stabilityScore * 0.72);

  return {
    score: clamp(rawScore, 64, 99),
    accuracy,
    avgEnergy,
  };
}

export function resolveGradeMeta(score: number): {
  grade: KaraokeScoreGrade;
  headline: string;
  feedback: string;
} {
  if (score >= 93) {
    return {
      grade: 'S',
      headline: 'Penampilan Spektakuler!',
      feedback: 'Kontrol vokal, tempo, dan penghayatanmu terasa sangat selaras sepanjang lagu.',
    };
  }
  if (score >= 85) {
    return {
      grade: 'A',
      headline: 'Luar Biasa & Penuh Rasa!',
      feedback: 'Energi suaramu stabil dan ekspresif, cocok untuk rekaman atau tampil live lagi.',
    };
  }
  if (score >= 75) {
    return {
      grade: 'B',
      headline: 'Harmoni Hangat & Bagus!',
      feedback: 'Ritme sudah terjaga rapi. Tingkatkan sedikit sustain nada di bagian puncak lagu.',
    };
  }
  return {
    grade: 'C',
    headline: 'Sesi Selesai, Terus Bersinar!',
    feedback: 'Langkah awal yang hangat. Aktifkan mikrofon dan ikuti lirik untuk skor lebih tinggi.',
  };
}

export function computeKaraokeLiveScore(input: ComputeKaraokeScoreInput): KaraokeLiveScoreResult {
  const durationSec = Math.max(1, Math.round(input.elapsedSingSec));
  const safeSongDur = Math.max(30, input.songDurationSec || 180);
  const progressRatio = clamp(Math.max(input.stageSeconds, durationSec) / safeSongDur, 0.1, 1);
  const completionPct = Math.round(progressRatio * 100);

  const hostEval = evaluateVocalSamples(input.hostSamples, input.hostMicWasActive, durationSec);
  const rhythmScore = clamp(
    Math.round(68 + progressRatio * 22 + Math.min(9, durationSec / 14)),
    68,
    99
  );

  const singers: KaraokeSingerScoreSummary[] = [
    {
      name: input.hostName,
      avatarId: input.hostAvatarId,
      roleLabel: input.mode === 'duet' ? 'Host Duet' : 'Penyanyi Solo',
      score: Math.round(hostEval.score * 0.65 + rhythmScore * 0.35),
      vocalAccuracy: hostEval.accuracy,
      avgEnergy: hostEval.avgEnergy,
    },
  ];

  let harmonyScore: number | undefined;
  let totalScore: number;
  let vocalScore = hostEval.accuracy;
  let micVerified = input.hostMicWasActive;

  if (input.mode === 'duet' && input.partnerName) {
    const partnerSamples = input.partnerSamples || [];
    const partnerMicActive = Boolean(input.partnerConnected || partnerSamples.some((s) => s > 6));
    const partnerEval = evaluateVocalSamples(partnerSamples, partnerMicActive, durationSec);
    const partnerTotal = Math.round(partnerEval.score * 0.65 + rhythmScore * 0.35);

    singers.push({
      name: input.partnerName,
      avatarId: input.partnerAvatarId || 'calico',
      roleLabel: 'Partner Duet',
      score: partnerTotal,
      vocalAccuracy: partnerEval.accuracy,
      avgEnergy: partnerEval.avgEnergy,
    });

    const totalTicks = Math.max(1, Math.max(input.hostSamples.length, partnerSamples.length));
    const overlapRatio = clamp((input.duetOverlapTicks || 0) / totalTicks, 0, 1);
    const balanceDiff = Math.abs(singers[0].score - partnerTotal);
    const balanceBonus = clamp(18 - balanceDiff * 0.6, 4, 18);

    harmonyScore = clamp(
      Math.round(70 + overlapRatio * 18 + balanceBonus * 0.65),
      72,
      99
    );

    const avgSingers = (singers[0].score + partnerTotal) / 2;
    totalScore = clamp(Math.round(avgSingers * 0.62 + harmonyScore * 0.24 + rhythmScore * 0.14), 66, 99);
    vocalScore = Math.round((hostEval.accuracy + partnerEval.accuracy) / 2);
    micVerified = input.hostMicWasActive || partnerMicActive;
  } else {
    totalScore = clamp(Math.round(hostEval.score * 0.62 + rhythmScore * 0.38), 64, 99);
  }

  const gradeMeta = resolveGradeMeta(totalScore);
  const now = new Date();
  const recordedAtLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return {
    id: `kscore-${Date.now()}`,
    mode: input.mode,
    songTitle: input.songTitle,
    totalScore,
    grade: gradeMeta.grade,
    headline: gradeMeta.headline,
    feedback:
      !micVerified && input.mode === 'single'
        ? 'Skor dihitung dari tempo dan durasi lagu. Aktifkan mikrofon saat bernyanyi untuk penilaian vokal penuh.'
        : gradeMeta.feedback,
    vocalScore,
    rhythmScore,
    harmonyScore,
    durationSec,
    completionPct,
    micVerified,
    singers,
    recordedAtLabel,
  };
}
