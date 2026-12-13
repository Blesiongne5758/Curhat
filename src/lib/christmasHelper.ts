import type { ChristmasThemeSettings } from '../types/lunea';
import { toLocalIsoDate } from './indonesianCalendar';

export function isChristmasThemeActive(
  settings: ChristmasThemeSettings,
  now: Date = new Date()
): boolean {
  if (!settings.enabled) return false;
  const todayStr = toLocalIsoDate(now);
  const start = settings.startDate?.trim() || '';
  const end = settings.endDate?.trim() || '';
  if (start && todayStr < start) return false;
  if (end && todayStr > end) return false;
  return true;
}

export function getChristmasStatusSummary(
  settings: ChristmasThemeSettings,
  now: Date = new Date()
): { active: boolean; label: string; detail: string } {
  if (!settings.enabled) {
    return {
      active: false,
      label: 'Nonaktif',
      detail: 'Dekorasi Natal sedang dimatikan oleh Admin.',
    };
  }
  const todayStr = toLocalIsoDate(now);
  const start = settings.startDate?.trim() || '';
  const end = settings.endDate?.trim() || '';
  if (start && todayStr < start) {
    return {
      active: false,
      label: 'Terjadwal',
      detail: `Akan aktif otomatis mulai ${start}.`,
    };
  }
  if (end && todayStr > end) {
    return {
      active: false,
      label: 'Periode Selesai',
      detail: `Periode dekorasi berakhir pada ${end}.`,
    };
  }
  if (start || end) {
    return {
      active: true,
      label: 'Aktif (Terjadwal)',
      detail: `Tampil di Beranda${start ? ` dari ${start}` : ''}${end ? ` hingga ${end}` : ''}.`,
    };
  }
  return {
    active: true,
    label: 'Aktif Sekarang',
    detail:
      'Animasi Natal sedang menghiasi Welcome, Beranda, Curhat, Diary, Profil, Petshop, dan Pets Adoption.',
  };
}

/**
 * Plays a gentle music-box celesta rendition of the opening phrase of
 * "We Wish You a Merry Christmas" via Web Audio API. Returns a stop handle.
 */
export function playGentleChristmasChime(onEnded?: () => void): () => void {
  if (typeof window === 'undefined') {
    onEnded?.();
    return () => {};
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    onEnded?.();
    return () => {};
  }

  let closed = false;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.14, ctx.currentTime);
  master.connect(ctx.destination);

  // Notes in Hz (D4..G5)
  const melody: { freq: number; start: number; dur: number }[] = [
    { freq: 392.0, start: 0.0, dur: 0.35 },   // G4
    { freq: 523.25, start: 0.34, dur: 0.35 }, // C5
    { freq: 523.25, start: 0.68, dur: 0.18 }, // C5
    { freq: 587.33, start: 0.86, dur: 0.18 }, // D5
    { freq: 523.25, start: 1.04, dur: 0.18 }, // C5
    { freq: 493.88, start: 1.22, dur: 0.18 }, // B4
    { freq: 440.0, start: 1.4, dur: 0.35 },   // A4
    { freq: 440.0, start: 1.75, dur: 0.35 },  // A4
    { freq: 587.33, start: 2.1, dur: 0.35 },  // D5
    { freq: 587.33, start: 2.44, dur: 0.18 }, // D5
    { freq: 659.25, start: 2.62, dur: 0.18 }, // E5
    { freq: 587.33, start: 2.8, dur: 0.18 },  // D5
    { freq: 523.25, start: 2.98, dur: 0.18 }, // C5
    { freq: 493.88, start: 3.16, dur: 0.35 }, // B4
    { freq: 392.0, start: 3.52, dur: 0.35 },  // G4
    { freq: 659.25, start: 3.88, dur: 0.35 }, // E5
    { freq: 659.25, start: 4.22, dur: 0.18 }, // E5
    { freq: 698.46, start: 4.4, dur: 0.18 },  // F5
    { freq: 659.25, start: 4.58, dur: 0.18 }, // E5
    { freq: 587.33, start: 4.76, dur: 0.18 }, // D5
    { freq: 523.25, start: 4.94, dur: 0.38 }, // C5
    { freq: 440.0, start: 5.32, dur: 0.38 },  // A4
    { freq: 392.0, start: 5.7, dur: 0.24 },   // G4
    { freq: 392.0, start: 5.94, dur: 0.24 },  // G4
    { freq: 440.0, start: 6.18, dur: 0.35 },  // A4
    { freq: 587.33, start: 6.53, dur: 0.35 }, // D5
    { freq: 493.88, start: 6.88, dur: 0.35 }, // B4
    { freq: 523.25, start: 7.23, dur: 0.9 },  // C5
  ];

  const baseTime = ctx.currentTime + 0.05;
  for (const n of melody) {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.freq, baseTime + n.start);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(n.freq * 2, baseTime + n.start);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.18, baseTime + n.start);
    overtone.connect(overGain);
    overGain.connect(env);
    osc.connect(env);
    env.connect(master);

    env.gain.setValueAtTime(0.001, baseTime + n.start);
    env.gain.exponentialRampToValueAtTime(0.95, baseTime + n.start + 0.025);
    env.gain.exponentialRampToValueAtTime(0.001, baseTime + n.start + n.dur + 0.28);

    osc.start(baseTime + n.start);
    overtone.start(baseTime + n.start);
    osc.stop(baseTime + n.start + n.dur + 0.32);
    overtone.stop(baseTime + n.start + n.dur + 0.32);
  }

  const endTimer = window.setTimeout(() => {
    if (!closed) {
      closed = true;
      void ctx.close().catch(() => {});
      onEnded?.();
    }
  }, 8500);

  return () => {
    window.clearTimeout(endTimer);
    if (!closed) {
      closed = true;
      void ctx.close().catch(() => {});
      onEnded?.();
    }
  };
}
