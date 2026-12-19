import { useEffect, useMemo, useState } from 'react';
import { ELORA_ANIMATION_FRAMES } from '../data/luneaAssets';
import {
  DEFAULT_ELORA_PODCAST_SETTINGS,
  DURATION_PRESETS,
  INDONESIA_DAY_SHORT,
  TIMEZONE_OPTIONS,
  evaluateEloraBroadcastSchedule,
  formatCountdownMmSs,
  formatDurationLabel,
  formatSlotScheduleSummary,
  formatTimeUntilLabel,
} from '../lib/eloraPodcastHelper';
import type {
  EloraPodcastScheduleSlot,
  EloraPodcastSettings,
  EloraPodcastTimeZone,
} from '../types/lunea';

interface AdminEloraPodcastPanelProps {
  settings: EloraPodcastSettings;
  onSave: (next: EloraPodcastSettings) => Promise<void>;
  onStartLiveNow: (payload: {
    title: string;
    theme: string;
    durationMinutes: number;
    maxGuests: number;
    autoAcceptGuests: boolean;
  }) => Promise<void>;
  onStopLiveNow: () => Promise<void>;
  onOpenPodcastScreen: () => void;
}

const THEME_PRESETS = [
  'Self-Care & Ketenangan',
  'Curhat & Cerita',
  'Refleksi Malam',
  'Musik & Puisi',
  'Teman Tidur',
  'Tips Sehat Mental',
] as const;

const COVER_OPTIONS: Array<{ id: 'elora' | 'studio' | 'sunset'; label: string }> = [
  { id: 'elora', label: 'Elora' },
  { id: 'studio', label: 'Studio' },
  { id: 'sunset', label: 'Senja' },
];

export function AdminEloraPodcastPanel({
  settings,
  onSave,
  onStartLiveNow,
  onStopLiveNow,
  onOpenPodcastScreen,
}: AdminEloraPodcastPanelProps) {
  const [draft, setDraft] = useState<EloraPodcastSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [instantBusy, setInstantBusy] = useState(false);
  const [showInstantForm, setShowInstantForm] = useState(false);
  const [instantTitle, setInstantTitle] = useState(
    settings.activeManualTitle || 'Siaran Spesial Langsung Bersama Elora'
  );
  const [instantTheme, setInstantTheme] = useState(
    settings.activeManualTheme || 'Self-Care & Ketenangan'
  );
  const [instantDuration, setInstantDuration] = useState(settings.defaultDurationMinutes || 45);
  const [instantMaxGuests, setInstantMaxGuests] = useState(settings.defaultMaxGuests ?? 4);
  const [instantAutoAccept, setInstantAutoAccept] = useState(settings.autoAcceptGuests !== false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(
    settings.slots[0]?.id || null
  );

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const evaluation = useMemo(() => evaluateEloraBroadcastSchedule(draft, nowMs), [draft, nowMs]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      const normalized: EloraPodcastSettings = {
        ...draft,
        hostDisplayName: draft.hostDisplayName.trim() || 'Elora AI',
        defaultDurationMinutes: Math.max(
          10,
          Math.min(240, Math.round(Number(draft.defaultDurationMinutes) || 45))
        ),
        defaultMaxGuests: Math.max(0, Math.min(5, Math.round(Number(draft.defaultMaxGuests) || 4))),
        welcomeGreeting:
          draft.welcomeGreeting.trim() || DEFAULT_ELORA_PODCAST_SETTINGS.welcomeGreeting,
        slots: draft.slots.slice(0, 12).map((slot, idx) => ({
          ...slot,
          title: slot.title.trim() || `Siaran Elora #${idx + 1}`,
          theme: slot.theme.trim() || 'Self-Care & Ketenangan',
          durationMinutes: Math.max(10, Math.min(240, Math.round(slot.durationMinutes || 45))),
          maxGuests: Math.max(0, Math.min(5, Math.round(slot.maxGuests ?? 4))),
          daysOfWeek: slot.daysOfWeek.length > 0 ? slot.daysOfWeek : [1, 3, 5],
        })),
      };
      await onSave(normalized);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSlot = () => {
    if (draft.slots.length >= 12) return;
    const newId = `slot-${Date.now().toString(36)}`;
    const nextSlot: EloraPodcastScheduleSlot = {
      id: newId,
      title: `Sesi Podcast Elora #${draft.slots.length + 1}`,
      theme: 'Self-Care & Ketenangan',
      daysOfWeek: [1, 3, 5],
      startTime: '20:00',
      durationMinutes: draft.defaultDurationMinutes || 45,
      maxGuests: draft.defaultMaxGuests ?? 4,
      autoAcceptGuests: draft.autoAcceptGuests,
      enabled: true,
      openingMessage: '',
      imageKey: 'elora',
    };
    setDraft((prev) => ({ ...prev, slots: [...prev.slots, nextSlot] }));
    setExpandedSlotId(newId);
  };

  const updateSlot = (slotId: string, patch: Partial<EloraPodcastScheduleSlot>) => {
    setDraft((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => (s.id === slotId ? { ...s, ...patch } : s)),
    }));
  };

  const toggleSlotDay = (slotId: string, dayIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => {
        if (s.id !== slotId) return s;
        const hasDay = s.daysOfWeek.includes(dayIdx);
        const nextDays = hasDay
          ? s.daysOfWeek.filter((d) => d !== dayIdx)
          : [...s.daysOfWeek, dayIdx].sort((a, b) => a - b);
        return { ...s, daysOfWeek: nextDays };
      }),
    }));
  };

  const removeSlot = (slotId: string) => {
    setDraft((prev) => ({
      ...prev,
      slots: prev.slots.filter((s) => s.id !== slotId),
    }));
    if (expandedSlotId === slotId) setExpandedSlotId(null);
  };

  const handleStartManual = async () => {
    if (instantBusy) return;
    setInstantBusy(true);
    try {
      await onStartLiveNow({
        title: instantTitle.trim() || 'Siaran Spesial Langsung Bersama Elora',
        theme: instantTheme.trim() || 'Self-Care & Ketenangan',
        durationMinutes: Math.max(10, Math.min(240, Math.round(Number(instantDuration) || 45))),
        maxGuests: Math.max(0, Math.min(5, Math.round(Number(instantMaxGuests) || 4))),
        autoAcceptGuests: instantAutoAccept,
      });
      setShowInstantForm(false);
    } finally {
      setInstantBusy(false);
    }
  };

  const handleStopManual = async () => {
    if (instantBusy) return;
    setInstantBusy(true);
    try {
      await onStopLiveNow();
    } finally {
      setInstantBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Live Status & Master Switch */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div className="flex items-start gap-3 min-w-0">
            <img
              src={ELORA_ANIMATION_FRAMES.idle}
              alt="Elora Host Podcast"
              className="w-14 h-14 rounded-2xl object-cover border-2 border-light-primary/35 shrink-0"
            />
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Jadwal Siaran Podcast Elora
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                    evaluation.isLive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : draft.enabled
                      ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                      : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {evaluation.isLive && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                  )}
                  {evaluation.isLive
                    ? `Live · Sisa ${formatCountdownMmSs(evaluation.remainingMs)}`
                    : draft.enabled
                    ? 'Siap Terjadwal'
                    : 'Nonaktif'}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {evaluation.isLive
                  ? `Sedang mengudara: "${evaluation.activeTitle}" (${evaluation.source === 'manual' ? 'Siaran Manual' : 'Otomatis Sesuai Jadwal'})`
                  : evaluation.nextSlot
                  ? `Jadwal berikutnya: ${evaluation.statusLabel} (${formatTimeUntilLabel(evaluation.remainingMs)})`
                  : evaluation.statusLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenPodcastScreen}
              className="min-h-[42px] px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                podcasts
              </span>
              Buka Room
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={draft.enabled}
              onClick={() => setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))}
              className={`min-h-[42px] px-4 py-2 rounded-full font-label text-label-md inline-flex items-center gap-1.5 transition-colors ${
                draft.enabled
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {draft.enabled ? 'toggle_on' : 'toggle_off'}
              </span>
              {draft.enabled ? 'Otomatis Aktif' : 'Nonaktif'}
            </button>
          </div>
        </div>

        {/* Quick Live Broadcast Control */}
        <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-wrap items-center justify-between gap-2">
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Ingin Elora langsung membuka room podcast di luar jadwal rutin?
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {evaluation.isLive && evaluation.source === 'manual' ? (
              <button
                type="button"
                disabled={instantBusy}
                onClick={() => void handleStopManual()}
                className="min-h-[40px] px-4 py-1.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  stop_circle
                </span>
                {instantBusy ? 'Menghentikan...' : 'Hentikan Siaran Sekarang'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowInstantForm((prev) => !prev)}
                className="min-h-[40px] px-4 py-1.5 rounded-full bg-emerald-600 text-white font-label text-label-md inline-flex items-center gap-1.5 hover:opacity-95"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  sensors
                </span>
                {showInstantForm ? 'Tutup Form Siaran' : 'Mulai Siaran Sekarang'}
              </button>
            )}
          </div>
        </div>

        {showInstantForm && (
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-emerald-500/30 p-4 flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Judul Siaran Instan</span>
                <input
                  type="text"
                  maxLength={120}
                  value={instantTitle}
                  onChange={(e) => setInstantTitle(e.target.value)}
                  placeholder="Siaran Spesial Langsung Bersama Elora"
                  className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Tema Obrolan</span>
                <select
                  value={instantTheme}
                  onChange={(e) => setInstantTheme(e.target.value)}
                  className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
                >
                  {THEME_PRESETS.map((theme) => (
                    <option key={theme} value={theme}>
                      {theme}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Durasi Siaran (menit)</span>
                <input
                  type="number"
                  min={10}
                  max={240}
                  value={instantDuration}
                  onChange={(e) => setInstantDuration(Number(e.target.value))}
                  className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Maks. Tamu Panggung</span>
                <select
                  value={instantMaxGuests}
                  onChange={(e) => setInstantMaxGuests(Number(e.target.value))}
                  className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
                >
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n === 0 ? 'Tanpa tamu' : `${n} tamu`}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-h-[42px] flex items-center justify-between gap-2 rounded-lg px-3 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <span className="font-label text-label-sm">Terima Tamu Otomatis</span>
                <input
                  type="checkbox"
                  checked={instantAutoAccept}
                  onChange={(e) => setInstantAutoAccept(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={instantBusy}
                onClick={() => void handleStartManual()}
                className="min-h-[42px] px-5 py-2 rounded-full bg-emerald-600 text-white font-label text-label-md inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  play_arrow
                </span>
                {instantBusy
                  ? 'Membuka Room...'
                  : `Mulai Live ${formatDurationLabel(instantDuration)}`}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Host & Guest Interaction Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Identitas Pengisi &amp; Durasi Default
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Atur nama pemilik room Elora, zona waktu jadwal, dan berapa lama default setiap sesi siaran.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Nama Pengisi / Pemilik Room</span>
              <input
                type="text"
                maxLength={60}
                value={draft.hostDisplayName}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, hostDisplayName: e.target.value }))
                }
                placeholder="Elora AI"
                className="min-h-[42px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Zona Waktu</span>
              <select
                value={draft.timezone}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    timezone: e.target.value as EloraPodcastTimeZone,
                  }))
                }
                className="min-h-[42px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz.id} value={tz.id}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm">Durasi Default Siaran</span>
            <div className="flex flex-wrap gap-1.5">
              {DURATION_PRESETS.map((min) => {
                const selected = draft.defaultDurationMinutes === min;
                return (
                  <button
                    key={min}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, defaultDurationMinutes: min }))
                    }
                    className={`min-h-[36px] px-3 rounded-full font-label text-label-sm border transition-colors ${
                      selected
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {formatDurationLabel(min)}
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-2 mt-1">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Kustom (10–240 mnt):
              </span>
              <input
                type="number"
                min={10}
                max={240}
                value={draft.defaultDurationMinutes}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultDurationMinutes: Math.max(10, Math.min(240, Number(e.target.value) || 45)),
                  }))
                }
                className="w-24 min-h-[38px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-2.5 text-body-sm tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Maks. Tamu di Panggung</span>
              <select
                value={draft.defaultMaxGuests}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, defaultMaxGuests: Number(e.target.value) }))
                }
                className="min-h-[42px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
              >
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? 'Tanpa tamu (Solo)' : `${n} tamu aktif`}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Karakter Suara Elora</span>
              <select
                value={draft.voiceName}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    voiceName: e.target.value === 'Kore' ? 'Kore' : 'Zephyr',
                  }))
                }
                className="min-h-[42px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
              >
                <option value="Zephyr">Zephyr (Hangat &amp; Lembut)</option>
                <option value="Kore">Kore (Tenang &amp; Jernih)</option>
              </select>
            </label>
          </div>
        </section>

        <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Penerimaan Tamu &amp; Interaksi Aktif
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Atur bagaimana Elora menerima tamu yang naik panggung dan membalas obrolan secara langsung.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label className="min-h-[48px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="min-w-0">
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Terima Tamu Otomatis
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Elora langsung menyetujui tamu naik panggung selama kursi masih tersedia.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.autoAcceptGuests}
                onChange={() =>
                  setDraft((prev) => ({ ...prev, autoAcceptGuests: !prev.autoAcceptGuests }))
                }
                className="w-5 h-5 accent-light-primary shrink-0"
              />
            </label>

            <label className="min-h-[48px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="min-w-0">
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Interaksi Obrolan Langsung
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Elora menyapa tamu baru dan membalas pesan di room secara aktif &amp; hangat.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.autoReplyChat}
                onChange={() =>
                  setDraft((prev) => ({ ...prev, autoReplyChat: !prev.autoReplyChat }))
                }
                className="w-5 h-5 accent-light-primary shrink-0"
              />
            </label>

            <label className="min-h-[48px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="min-w-0">
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Suara Asli &amp; Animasi Bibir Hidup
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Elora berbicara membacakan balasannya di panggung dengan gerakan bibir kata demi kata.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.autoSpeakVoice}
                onChange={() =>
                  setDraft((prev) => ({ ...prev, autoSpeakVoice: !prev.autoSpeakVoice }))
                }
                className="w-5 h-5 accent-light-primary shrink-0"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">
              Sapaan Pembuka Default (maks. 260 karakter)
            </span>
            <textarea
              rows={2}
              maxLength={260}
              value={draft.welcomeGreeting}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, welcomeGreeting: e.target.value }))
              }
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-sm"
            />
          </label>
        </section>
      </div>

      {/* Recurring Broadcast Schedule Slots */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Daftar Jadwal Siaran Rutin ({draft.slots.length}/12)
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Saat waktu tiba, Elora otomatis membuka room podcast sebagai pemilik &amp; menutupnya setelah durasi habis.
            </p>
          </div>
          <button
            type="button"
            disabled={draft.slots.length >= 12}
            onClick={handleAddSlot}
            className="min-h-[40px] px-4 py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            Tambah Jadwal
          </button>
        </div>

        {draft.slots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-6 text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Belum ada jadwal rutin. Tekan &ldquo;Tambah Jadwal&rdquo; untuk mengatur jam &amp; durasi siaran Elora.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {draft.slots.map((slot) => {
              const isExpanded = expandedSlotId === slot.id;
              return (
                <article
                  key={slot.id}
                  className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 overflow-hidden"
                >
                  <div className="p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedSlotId(isExpanded ? null : slot.id)}
                      className="flex-1 min-w-0 text-left flex items-start gap-2.5"
                    >
                      <span
                        className={`material-symbols-outlined text-title-lg mt-0.5 shrink-0 ${
                          slot.enabled
                            ? 'text-light-primary dark:text-dark-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                        aria-hidden="true"
                      >
                        {slot.enabled ? 'schedule' : 'event_busy'}
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                          {slot.title}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {formatSlotScheduleSummary(slot, draft.timezone)} · Maks. {slot.maxGuests} tamu
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateSlot(slot.id, { enabled: !slot.enabled })}
                        className={`min-h-[34px] px-3 rounded-full font-label text-label-sm ${
                          slot.enabled
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {slot.enabled ? 'Aktif' : 'Jeda'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${slot.title}`}
                        onClick={() => setExpandedSlotId(isExpanded ? null : slot.id)}
                        className="w-9 h-9 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          {isExpanded ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${slot.title}`}
                        onClick={() => removeSlot(slot.id)}
                        className="w-9 h-9 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-3 sm:px-4 pb-4 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm">Judul Acara Podcast</span>
                          <input
                            type="text"
                            maxLength={120}
                            value={slot.title}
                            onChange={(e) => updateSlot(slot.id, { title: e.target.value })}
                            className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm">Tema Siaran</span>
                          <select
                            value={slot.theme}
                            onChange={(e) => updateSlot(slot.id, { theme: e.target.value })}
                            className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
                          >
                            {THEME_PRESETS.map((theme) => (
                              <option key={theme} value={theme}>
                                {theme}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-label text-label-sm">Hari Siaran</span>
                          <div className="flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() => updateSlot(slot.id, { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] })}
                              className="px-2.5 py-0.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                            >
                              Setiap Hari
                            </button>
                            <button
                              type="button"
                              onClick={() => updateSlot(slot.id, { daysOfWeek: [1, 2, 3, 4, 5] })}
                              className="px-2.5 py-0.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                            >
                              Sen–Jum
                            </button>
                            <button
                              type="button"
                              onClick={() => updateSlot(slot.id, { daysOfWeek: [0, 6] })}
                              className="px-2.5 py-0.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                            >
                              Akhir Pekan
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-7 gap-1.5">
                          {INDONESIA_DAY_SHORT.map((dayLabel, dayIdx) => {
                            const selected = slot.daysOfWeek.includes(dayIdx);
                            return (
                              <button
                                key={dayLabel}
                                type="button"
                                onClick={() => toggleSlotDay(slot.id, dayIdx)}
                                className={`min-h-[38px] rounded-lg font-label text-label-sm border transition-colors ${
                                  selected
                                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                }`}
                              >
                                {dayLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm">Jam Mulai</span>
                          <input
                            type="time"
                            value={slot.startTime}
                            onChange={(e) => updateSlot(slot.id, { startTime: e.target.value })}
                            className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm tabular-nums"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm">Durasi (menit)</span>
                          <input
                            type="number"
                            min={10}
                            max={240}
                            value={slot.durationMinutes}
                            onChange={(e) =>
                              updateSlot(slot.id, {
                                durationMinutes: Math.max(10, Math.min(240, Number(e.target.value) || 45)),
                              })
                            }
                            className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm tabular-nums"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm">Maks. Tamu</span>
                          <select
                            value={slot.maxGuests}
                            onChange={(e) =>
                              updateSlot(slot.id, { maxGuests: Number(e.target.value) })
                            }
                            className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
                          >
                            {[0, 1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>
                                {n === 0 ? 'Solo' : `${n} tamu`}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm">Sampul Room</span>
                          <select
                            value={slot.imageKey}
                            onChange={(e) =>
                              updateSlot(slot.id, {
                                imageKey: e.target.value as 'elora' | 'studio' | 'sunset',
                              })
                            }
                            className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
                          >
                            {COVER_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="min-h-[40px] flex items-center gap-2 rounded-lg px-3 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                          <input
                            type="checkbox"
                            checked={slot.autoAcceptGuests}
                            onChange={(e) =>
                              updateSlot(slot.id, { autoAcceptGuests: e.target.checked })
                            }
                            className="w-4 h-4 accent-light-primary"
                          />
                          <span className="font-label text-label-sm">
                            Elora otomatis terima tamu pada sesi ini
                          </span>
                        </label>
                      </div>

                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm">
                          Pesan Pembuka Khusus (opsional)
                        </span>
                        <input
                          type="text"
                          maxLength={240}
                          value={slot.openingMessage || ''}
                          onChange={(e) =>
                            updateSlot(slot.id, { openingMessage: e.target.value })
                          }
                          placeholder="Kosongkan untuk memakai sapaan pembuka default"
                          className="min-h-[42px] rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 text-body-sm"
                        />
                      </label>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Save Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...DEFAULT_ELORA_PODCAST_SETTINGS,
                slots: DEFAULT_ELORA_PODCAST_SETTINGS.slots.map((s) => ({
                  ...s,
                  daysOfWeek: [...s.daysOfWeek],
                })),
              })
            }
            className="min-h-[42px] px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            Reset Default
          </button>

          <div className="flex flex-wrap items-center gap-3">
            {savedNotice && (
              <span
                role="status"
                className="font-label text-label-md text-light-primary dark:text-dark-primary"
              >
                Jadwal siaran Elora tersimpan!
              </span>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="min-h-[44px] px-6 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan Siaran Elora'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
