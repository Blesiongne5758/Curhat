import type {
  EloraPodcastScheduleEvaluation,
  EloraPodcastScheduleSlot,
  EloraPodcastSettings,
  EloraPodcastTimeZone,
} from '../types/lunea';

export const ELORA_HOST_ID = 'elora-ai-host';
export const ELORA_LIVE_ROOM_ID = 'pod-elora-live';
export const ELORA_NEXT_ROOM_ID = 'pod-elora-upcoming';

export const ELORA_PODCAST_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const INDONESIA_DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
export const INDONESIA_DAY_FULL = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

export const TIMEZONE_OPTIONS: Array<{
  id: EloraPodcastTimeZone;
  label: string;
  shortLabel: string;
}> = [
  { id: 'Asia/Jakarta', label: 'WIB (Jakarta)', shortLabel: 'WIB' },
  { id: 'Asia/Makassar', label: 'WITA (Makassar)', shortLabel: 'WITA' },
  { id: 'Asia/Jayapura', label: 'WIT (Jayapura)', shortLabel: 'WIT' },
];

export const DURATION_PRESETS = [15, 30, 45, 60, 90, 120] as const;

export const DEFAULT_ELORA_PODCAST_SETTINGS: EloraPodcastSettings = {
  enabled: true,
  hostDisplayName: 'Elora AI',
  timezone: 'Asia/Jakarta',
  defaultDurationMinutes: 45,
  defaultMaxGuests: 4,
  autoAcceptGuests: true,
  autoReplyChat: true,
  autoSpeakVoice: true,
  voiceName: 'Zephyr',
  welcomeGreeting:
    'Halo semuanya, selamat datang di ruang podcast hangat bersama Elora! Silakan naik panggung atau sapa aku di obrolan langsung ya.',
  slots: [
    {
      id: 'slot-malam-tenang',
      title: 'Malam Tenang Bersama Elora',
      theme: 'Self-Care & Ketenangan',
      daysOfWeek: [1, 3, 5],
      startTime: '20:00',
      durationMinutes: 45,
      maxGuests: 4,
      autoAcceptGuests: true,
      enabled: true,
      openingMessage:
        'Selamat malam, teman-teman! Malam ini Elora siap menemani kamu berbagi cerita dan bernapas pelan bersama selama 45 menit ke depan.',
      imageKey: 'elora',
    },
    {
      id: 'slot-refleksi-akhir-pekan',
      title: 'Ngobrol Santai Akhir Pekan Bareng Elora',
      theme: 'Curhat & Cerita',
      daysOfWeek: [0, 6],
      startTime: '19:30',
      durationMinutes: 60,
      maxGuests: 5,
      autoAcceptGuests: true,
      enabled: true,
      openingMessage:
        'Hai sahabat Lunea! Akhir pekan terasa lebih hangat kalau kita saling mendengarkan. Yuk klik Join untuk mengobrol langsung di panggung bersama Elora!',
      imageKey: 'sunset',
    },
  ],
  manualOverrideLive: false,
  manualOverrideStartedAtMs: 0,
  manualOverrideEndsAtMs: 0,
  activeManualTitle: '',
  activeManualTheme: '',
};

export function getTimeZoneShortLabel(tz: string): string {
  const found = TIMEZONE_OPTIONS.find((item) => item.id === tz);
  return found ? found.shortLabel : 'WIB';
}

export function formatDurationLabel(minutes: number): string {
  const safe = Math.max(1, Math.round(minutes || 0));
  if (safe < 60) return `${safe} mnt`;
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hrs} jam` : `${hrs} jam ${rem} mnt`;
}

export function formatCountdownMmSs(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDaysLabel(daysOfWeek: number[]): string {
  const unique = Array.from(
    new Set(daysOfWeek.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
  ).sort((a, b) => a - b);
  if (unique.length === 0) return 'Tidak ada hari';
  if (unique.length === 7) return 'Setiap Hari';
  const isWeekdays =
    unique.length === 5 &&
    unique[0] === 1 &&
    unique[1] === 2 &&
    unique[2] === 3 &&
    unique[3] === 4 &&
    unique[4] === 5;
  if (isWeekdays) return 'Sen–Jum';
  const isWeekend = unique.length === 2 && unique[0] === 0 && unique[1] === 6;
  if (isWeekend) return 'Akhir Pekan';
  return unique.map((d) => INDONESIA_DAY_SHORT[d]).join(', ');
}

export function addMinutesToTimeLabel(startTime: string, durationMinutes: number): string {
  const match = ELORA_PODCAST_TIME_RE.exec(startTime.trim());
  if (!match) return startTime;
  const startTotal = Number(match[1]) * 60 + Number(match[2]);
  const endTotal = (startTotal + Math.max(1, Math.round(durationMinutes))) % 1440;
  const endH = Math.floor(endTotal / 60);
  const endM = endTotal % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

export function sanitizeSlotId(raw: unknown, fallbackIdx: number): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  return cleaned || `slot-elora-${fallbackIdx + 1}`;
}

export function sanitizeEloraPodcastSlot(
  raw: unknown,
  idx: number,
  defaults: Pick<EloraPodcastSettings, 'defaultDurationMinutes' | 'defaultMaxGuests' | 'autoAcceptGuests'>
): EloraPodcastScheduleSlot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<EloraPodcastScheduleSlot>;
  const rawTitle = typeof obj.title === 'string' ? obj.title.trim().slice(0, 120) : '';
  const rawTheme = typeof obj.theme === 'string' ? obj.theme.trim().slice(0, 60) : '';
  const startTime =
    typeof obj.startTime === 'string' && ELORA_PODCAST_TIME_RE.test(obj.startTime.trim())
      ? obj.startTime.trim()
      : '20:00';
  const durationMinutes =
    typeof obj.durationMinutes === 'number' && Number.isFinite(obj.durationMinutes)
      ? Math.max(10, Math.min(240, Math.round(obj.durationMinutes)))
      : defaults.defaultDurationMinutes;
  const maxGuests =
    typeof obj.maxGuests === 'number' && Number.isFinite(obj.maxGuests)
      ? Math.max(0, Math.min(5, Math.round(obj.maxGuests)))
      : defaults.defaultMaxGuests;
  const daysOfWeek = Array.isArray(obj.daysOfWeek)
    ? Array.from(
        new Set(
          obj.daysOfWeek
            .map((d) => Number(d))
            .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        )
      )
        .sort((a, b) => a - b)
        .slice(0, 7)
    : [1, 3, 5];
  const imageKey: 'elora' | 'studio' | 'sunset' =
    obj.imageKey === 'studio' || obj.imageKey === 'sunset' ? obj.imageKey : 'elora';
  const openingMessage =
    typeof obj.openingMessage === 'string' ? obj.openingMessage.trim().slice(0, 240) : '';

  return {
    id: sanitizeSlotId(obj.id, idx),
    title: rawTitle || `Siaran Elora #${idx + 1}`,
    theme: rawTheme || 'Self-Care & Ketenangan',
    daysOfWeek: daysOfWeek.length > 0 ? daysOfWeek : [1, 3, 5],
    startTime,
    durationMinutes,
    maxGuests,
    autoAcceptGuests:
      typeof obj.autoAcceptGuests === 'boolean' ? obj.autoAcceptGuests : defaults.autoAcceptGuests,
    enabled: obj.enabled !== false,
    ...(openingMessage ? { openingMessage } : {}),
    imageKey,
  };
}

export function sanitizeEloraPodcastSettings(raw: unknown): EloraPodcastSettings {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_ELORA_PODCAST_SETTINGS,
      slots: DEFAULT_ELORA_PODCAST_SETTINGS.slots.map((s) => ({ ...s, daysOfWeek: [...s.daysOfWeek] })),
    };
  }
  const obj = raw as Partial<EloraPodcastSettings>;
  const timezone: EloraPodcastTimeZone =
    obj.timezone === 'Asia/Makassar' || obj.timezone === 'Asia/Jayapura'
      ? obj.timezone
      : 'Asia/Jakarta';
  const defaultDurationMinutes =
    typeof obj.defaultDurationMinutes === 'number' && Number.isFinite(obj.defaultDurationMinutes)
      ? Math.max(10, Math.min(240, Math.round(obj.defaultDurationMinutes)))
      : DEFAULT_ELORA_PODCAST_SETTINGS.defaultDurationMinutes;
  const defaultMaxGuests =
    typeof obj.defaultMaxGuests === 'number' && Number.isFinite(obj.defaultMaxGuests)
      ? Math.max(0, Math.min(5, Math.round(obj.defaultMaxGuests)))
      : DEFAULT_ELORA_PODCAST_SETTINGS.defaultMaxGuests;
  const autoAcceptGuests =
    typeof obj.autoAcceptGuests === 'boolean'
      ? obj.autoAcceptGuests
      : DEFAULT_ELORA_PODCAST_SETTINGS.autoAcceptGuests;
  const voiceName: 'Zephyr' | 'Kore' = obj.voiceName === 'Kore' ? 'Kore' : 'Zephyr';

  const rawSlots = Array.isArray(obj.slots) ? obj.slots : DEFAULT_ELORA_PODCAST_SETTINGS.slots;
  const slots = rawSlots
    .slice(0, 12)
    .map((slot, idx) =>
      sanitizeEloraPodcastSlot(slot, idx, {
        defaultDurationMinutes,
        defaultMaxGuests,
        autoAcceptGuests,
      })
    )
    .filter((item): item is EloraPodcastScheduleSlot => item !== null);

  return {
    enabled: obj.enabled !== false,
    hostDisplayName:
      typeof obj.hostDisplayName === 'string' && obj.hostDisplayName.trim()
        ? obj.hostDisplayName.trim().slice(0, 60)
        : DEFAULT_ELORA_PODCAST_SETTINGS.hostDisplayName,
    timezone,
    defaultDurationMinutes,
    defaultMaxGuests,
    autoAcceptGuests,
    autoReplyChat: obj.autoReplyChat !== false,
    autoSpeakVoice: obj.autoSpeakVoice !== false,
    voiceName,
    welcomeGreeting:
      typeof obj.welcomeGreeting === 'string' && obj.welcomeGreeting.trim()
        ? obj.welcomeGreeting.trim().slice(0, 260)
        : DEFAULT_ELORA_PODCAST_SETTINGS.welcomeGreeting,
    slots,
    manualOverrideLive: Boolean(obj.manualOverrideLive),
    manualOverrideStartedAtMs:
      typeof obj.manualOverrideStartedAtMs === 'number' && Number.isFinite(obj.manualOverrideStartedAtMs)
        ? Math.max(0, obj.manualOverrideStartedAtMs)
        : 0,
    manualOverrideEndsAtMs:
      typeof obj.manualOverrideEndsAtMs === 'number' && Number.isFinite(obj.manualOverrideEndsAtMs)
        ? Math.max(0, obj.manualOverrideEndsAtMs)
        : 0,
    activeManualTitle:
      typeof obj.activeManualTitle === 'string' ? obj.activeManualTitle.trim().slice(0, 120) : '',
    activeManualTheme:
      typeof obj.activeManualTheme === 'string' ? obj.activeManualTheme.trim().slice(0, 60) : '',
  };
}

export function getNowPartsInTimeZone(
  timezone: EloraPodcastTimeZone,
  nowMs = Date.now()
): { dayOfWeek: number; hour: number; minute: number; second: number; minutesOfDay: number } {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date(nowMs));
  const map: Record<string, string> = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayOfWeek = weekdayMap[map.weekday || 'Sun'] ?? 0;
  let hour = Number(map.hour || 0);
  if (hour === 24) hour = 0;
  const minute = Number(map.minute || 0);
  const second = Number(map.second || 0);
  return {
    dayOfWeek,
    hour,
    minute,
    second,
    minutesOfDay: hour * 60 + minute,
  };
}

export function formatSlotScheduleSummary(
  slot: EloraPodcastScheduleSlot,
  timezone: EloraPodcastTimeZone
): string {
  const endLabel = addMinutesToTimeLabel(slot.startTime, slot.durationMinutes);
  const tzShort = getTimeZoneShortLabel(timezone);
  return `${formatDaysLabel(slot.daysOfWeek)} · ${slot.startTime}–${endLabel} ${tzShort} (${formatDurationLabel(slot.durationMinutes)})`;
}

export function formatTimeUntilLabel(diffMs: number): string {
  const totalMin = Math.max(0, Math.ceil(diffMs / 60000));
  if (totalMin <= 1) return 'Kurang dari 1 mnt lagi';
  if (totalMin < 60) return `${totalMin} mnt lagi`;
  const days = Math.floor(totalMin / 1440);
  const hrs = Math.floor((totalMin % 1440) / 60);
  const mins = totalMin % 60;
  if (days > 0) return `${days} hari ${hrs} jam lagi`;
  return mins === 0 ? `${hrs} jam lagi` : `${hrs} jam ${mins} mnt lagi`;
}

export function evaluateEloraBroadcastSchedule(
  settings: EloraPodcastSettings,
  nowMs = Date.now()
): EloraPodcastScheduleEvaluation {
  // 1. Check active manual broadcast override (always takes precedence so admin can go live anytime)
  if (settings.manualOverrideLive) {
    const endsAtMs = settings.manualOverrideEndsAtMs || 0;
    if (!endsAtMs || nowMs < endsAtMs) {
      const startedAtMs = settings.manualOverrideStartedAtMs || nowMs;
      const durationMinutes =
        endsAtMs > startedAtMs
          ? Math.max(1, Math.round((endsAtMs - startedAtMs) / 60000))
          : settings.defaultDurationMinutes;
      const remainingMs = endsAtMs > 0 ? Math.max(0, endsAtMs - nowMs) : durationMinutes * 60000;
      const activeTitle =
        settings.activeManualTitle?.trim() || 'Siaran Spesial Langsung Bersama Elora';
      const activeTheme = settings.activeManualTheme?.trim() || 'Self-Care & Ketenangan';
      return {
        isLive: true,
        source: 'manual',
        activeTitle,
        activeTheme,
        durationMinutes,
        maxGuests: settings.defaultMaxGuests,
        autoAcceptGuests: settings.autoAcceptGuests,
        imageKey: 'elora',
        openingMessage: settings.welcomeGreeting,
        startedAtMs,
        endsAtMs: endsAtMs || nowMs + durationMinutes * 60000,
        remainingMs,
        statusLabel:
          endsAtMs > 0
            ? `Sedang Mengudara · Sisa ${formatTimeUntilLabel(remainingMs).replace(' lagi', '')}`
            : 'Sedang Mengudara (Manual)',
      };
    }
  }

  const enabledSlots = settings.slots.filter((s) => s.enabled && s.daysOfWeek.length > 0);
  if (!settings.enabled || enabledSlots.length === 0) {
    return {
      isLive: false,
      source: 'none',
      activeTitle: settings.activeManualTitle?.trim() || 'Ruang Podcast Elora',
      activeTheme: 'Self-Care & Ketenangan',
      durationMinutes: settings.defaultDurationMinutes,
      maxGuests: settings.defaultMaxGuests,
      autoAcceptGuests: settings.autoAcceptGuests,
      imageKey: 'elora',
      openingMessage: settings.welcomeGreeting,
      startedAtMs: 0,
      endsAtMs: 0,
      remainingMs: 0,
      statusLabel: settings.enabled ? 'Belum ada jadwal aktif' : 'Jadwal otomatis nonaktif',
    };
  }

  const nowParts = getNowPartsInTimeZone(settings.timezone, nowMs);
  const currentSecOfDay = nowParts.minutesOfDay * 60 + nowParts.second;
  const tzShort = getTimeZoneShortLabel(settings.timezone);

  // 2. Check if any slot is currently live (including overnight wrap from previous day)
  for (const slot of enabledSlots) {
    const m = ELORA_PODCAST_TIME_RE.exec(slot.startTime);
    if (!m) continue;
    const startMin = Number(m[1]) * 60 + Number(m[2]);
    const durSec = slot.durationMinutes * 60;
    const startSec = startMin * 60;

    // Check today's occurrence
    if (slot.daysOfWeek.includes(nowParts.dayOfWeek)) {
      const elapsedSec = currentSecOfDay - startSec;
      if (elapsedSec >= 0 && elapsedSec < durSec) {
        const remainingMs = (durSec - elapsedSec) * 1000;
        const startedAtMs = nowMs - elapsedSec * 1000;
        const endsAtMs = startedAtMs + durSec * 1000;
        return {
          isLive: true,
          source: 'schedule',
          activeSlotId: slot.id,
          activeTitle: slot.title,
          activeTheme: slot.theme,
          durationMinutes: slot.durationMinutes,
          maxGuests: slot.maxGuests,
          autoAcceptGuests: slot.autoAcceptGuests,
          imageKey: slot.imageKey,
          openingMessage: slot.openingMessage || settings.welcomeGreeting,
          startedAtMs,
          endsAtMs,
          remainingMs,
          statusLabel: `Sedang Mengudara · Sisa ${formatTimeUntilLabel(remainingMs).replace(' lagi', '')}`,
        };
      }
    }

    // Check yesterday's occurrence wrapping past midnight
    const prevDay = (nowParts.dayOfWeek + 6) % 7;
    if (slot.daysOfWeek.includes(prevDay) && startSec + durSec > 86400) {
      const wrappedEndSec = startSec + durSec - 86400;
      if (currentSecOfDay < wrappedEndSec) {
        const elapsedSec = 86400 - startSec + currentSecOfDay;
        const remainingMs = (wrappedEndSec - currentSecOfDay) * 1000;
        const startedAtMs = nowMs - elapsedSec * 1000;
        const endsAtMs = startedAtMs + durSec * 1000;
        return {
          isLive: true,
          source: 'schedule',
          activeSlotId: slot.id,
          activeTitle: slot.title,
          activeTheme: slot.theme,
          durationMinutes: slot.durationMinutes,
          maxGuests: slot.maxGuests,
          autoAcceptGuests: slot.autoAcceptGuests,
          imageKey: slot.imageKey,
          openingMessage: slot.openingMessage || settings.welcomeGreeting,
          startedAtMs,
          endsAtMs,
          remainingMs,
          statusLabel: `Sedang Mengudara · Sisa ${formatTimeUntilLabel(remainingMs).replace(' lagi', '')}`,
        };
      }
    }
  }

  // 3. Find the nearest upcoming scheduled slot within the next 7 days
  let bestSlot: EloraPodcastScheduleSlot | undefined;
  let bestDiffSec = Number.POSITIVE_INFINITY;

  for (const slot of enabledSlots) {
    const m = ELORA_PODCAST_TIME_RE.exec(slot.startTime);
    if (!m) continue;
    const startSec = (Number(m[1]) * 60 + Number(m[2])) * 60;
    for (let dayOffset = 0; dayOffset <= 7; dayOffset += 1) {
      const candidateDay = (nowParts.dayOfWeek + dayOffset) % 7;
      if (!slot.daysOfWeek.includes(candidateDay)) continue;
      const diffSec = dayOffset * 86400 + startSec - currentSecOfDay;
      if (diffSec > 0 && diffSec < bestDiffSec) {
        bestDiffSec = diffSec;
        bestSlot = slot;
        break;
      }
    }
  }

  if (bestSlot && Number.isFinite(bestDiffSec)) {
    const nextStartMs = nowMs + bestDiffSec * 1000;
    const nextDay = getNowPartsInTimeZone(settings.timezone, nextStartMs).dayOfWeek;
    const dayPrefix =
      nextDay === nowParts.dayOfWeek
        ? 'Hari Ini'
        : nextDay === (nowParts.dayOfWeek + 1) % 7
        ? 'Besok'
        : INDONESIA_DAY_FULL[nextDay];
    return {
      isLive: false,
      source: 'none',
      activeTitle: bestSlot.title,
      activeTheme: bestSlot.theme,
      durationMinutes: bestSlot.durationMinutes,
      maxGuests: bestSlot.maxGuests,
      autoAcceptGuests: bestSlot.autoAcceptGuests,
      imageKey: bestSlot.imageKey,
      openingMessage: bestSlot.openingMessage || settings.welcomeGreeting,
      startedAtMs: 0,
      endsAtMs: 0,
      remainingMs: bestDiffSec * 1000,
      nextSlot: bestSlot,
      nextStartMs,
      statusLabel: `${dayPrefix} · ${bestSlot.startTime} ${tzShort} (${formatDurationLabel(bestSlot.durationMinutes)})`,
    };
  }

  return {
    isLive: false,
    source: 'none',
    activeTitle: enabledSlots[0].title,
    activeTheme: enabledSlots[0].theme,
    durationMinutes: enabledSlots[0].durationMinutes,
    maxGuests: enabledSlots[0].maxGuests,
    autoAcceptGuests: enabledSlots[0].autoAcceptGuests,
    imageKey: enabledSlots[0].imageKey,
    openingMessage: enabledSlots[0].openingMessage || settings.welcomeGreeting,
    startedAtMs: 0,
    endsAtMs: 0,
    remainingMs: 0,
    statusLabel: 'Terjadwal',
  };
}

export function isEloraOwnedPodcast(pod?: { id?: string; hostId?: string; isEloraHost?: boolean } | null): boolean {
  if (!pod) return false;
  return Boolean(
    pod.isEloraHost ||
      pod.hostId === ELORA_HOST_ID ||
      (typeof pod.id === 'string' && pod.id.startsWith('pod-elora-'))
  );
}
