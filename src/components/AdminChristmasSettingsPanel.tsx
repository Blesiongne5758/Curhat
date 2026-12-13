import { useEffect, useMemo, useState } from 'react';
import { INITIAL_CHRISTMAS_SETTINGS } from '../data/luneaAssets';
import { getChristmasStatusSummary } from '../lib/christmasHelper';
import type {
  ChristmasEffectStyle,
  ChristmasIntensity,
  ChristmasThemeSettings,
} from '../types/lunea';
import { ChristmasFestiveBanner } from './ChristmasHomeDecorations';

interface AdminChristmasSettingsPanelProps {
  settings: ChristmasThemeSettings;
  onSave: (next: ChristmasThemeSettings) => Promise<void>;
}

const EFFECT_STYLE_OPTIONS: {
  id: ChristmasEffectStyle;
  label: string;
  desc: string;
  icon: string;
}[] = [
  {
    id: 'snowfall',
    label: 'Hujan Salju',
    desc: 'Butiran salju lembut & debu emas di seluruh Beranda.',
    icon: 'ac_unit',
  },
  {
    id: 'twinkle_lights',
    label: 'Lampu Berkelip',
    desc: 'Untaian lampu Natal & ranting cemara di bagian atas.',
    icon: 'wb_twilight',
  },
  {
    id: 'festive_complete',
    label: 'Paket Lengkap',
    desc: 'Salju lembut, lampu berkelip, cemara, & kereta Santa.',
    icon: 'park',
  },
];

const INTENSITY_OPTIONS: {
  id: ChristmasIntensity;
  label: string;
  desc: string;
}[] = [
  { id: 'subtle', label: 'Lembut', desc: 'Tenang & minimalis' },
  { id: 'moderate', label: 'Sedang', desc: 'Seimbang & hangat' },
  { id: 'merry', label: 'Meriah', desc: 'Salju lebih lebat' },
];

export function AdminChristmasSettingsPanel({
  settings,
  onSave,
}: AdminChristmasSettingsPanelProps) {
  const [draft, setDraft] = useState<ChristmasThemeSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const statusSummary = useMemo(() => getChristmasStatusSummary(draft), [draft]);

  const handleSaveClick = async () => {
    if (saving) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      const normalized: ChristmasThemeSettings = {
        ...draft,
        headlineText:
          draft.headlineText.trim() || INITIAL_CHRISTMAS_SETTINGS.headlineText,
        subtextText:
          draft.subtextText.trim() || INITIAL_CHRISTMAS_SETTINGS.subtextText,
        startDate: draft.startDate?.trim() || '',
        endDate: draft.endDate?.trim() || '',
      };
      await onSave(normalized);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    setDraft({ ...INITIAL_CHRISTMAS_SETTINGS });
    setSavedNotice(false);
  };

  const toggleField = (
    key: 'enabled' | 'showFestiveBanner' | 'showPineGarland' | 'showSantaSleigh'
  ) => {
    setDraft((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Status Banner */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex items-start gap-gutter-md">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              statusSummary.active
                ? 'bg-[#274E2E]/15 text-[#274E2E] dark:bg-[#3A6B43]/30 dark:text-[#A7F3D0]'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              park
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Pengaturan Animasi Tema Christmas
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                  statusSummary.active
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {statusSummary.label}
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {statusSummary.detail}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={draft.enabled}
          onClick={() => toggleField('enabled')}
          className={`min-h-[44px] px-gutter-lg py-2 rounded-full font-label text-label-md inline-flex items-center justify-center gap-2 shrink-0 transition-colors ${
            draft.enabled
              ? 'bg-[#274E2E] text-white dark:bg-[#3A6B43]'
              : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            {draft.enabled ? 'toggle_on' : 'toggle_off'}
          </span>
          <span>{draft.enabled ? 'Tema Natal Aktif' : 'Tema Natal Nonaktif'}</span>
        </button>
      </section>

      {/* Live Preview */}
      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Pratinjau Langsung di Beranda
          </h3>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {draft.enabled
              ? draft.showSantaSleigh && draft.effectStyle === 'festive_complete'
                ? 'Termasuk untaian lampu & kereta Santa'
                : 'Sesuai gaya efek yang dipilih'
              : 'Dekorasi sedang dimatikan'}
          </span>
        </div>
        {draft.enabled ? (
          <ChristmasFestiveBanner settings={draft} compactPreview />
        ) : (
          <div className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-sm">
            Aktifkan sakelar "Tema Natal Aktif" di atas untuk melihat pratinjau animasi Natal dan banner Beranda.
          </div>
        )}
      </section>

      {/* Style & Intensity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        {/* Effect Style */}
        <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Gaya Animasi Dekorasi
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Menghiasi Welcome, Beranda, Curhat, Diary, Profil, Petshop, dan Pets Adoption.
            </p>
          </div>
          <div className="flex flex-col gap-gutter-sm" role="radiogroup" aria-label="Gaya animasi Natal">
            {EFFECT_STYLE_OPTIONS.map((opt) => {
              const selected = draft.effectStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setDraft((prev) => ({ ...prev, effectStyle: opt.id }))}
                  className={`min-h-[44px] w-full text-left rounded-xl p-gutter-md border transition-colors flex items-start gap-gutter-sm ${
                    selected
                      ? 'border-light-primary dark:border-dark-primary bg-light-secondary-container/40 dark:bg-dark-secondary-container/35'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-title-lg mt-0.5 ${
                      selected
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    {opt.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {opt.label}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {opt.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Intensity & Element Switches */}
        <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Intensitas &amp; Elemen Tambahan
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Atur kepadatan salju serta ornamen pendukung agar tetap nyaman dibaca.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Intensitas Salju &amp; Kilau
            </span>
            <div className="grid grid-cols-3 gap-gutter-xs" role="radiogroup" aria-label="Intensitas animasi Natal">
              {INTENSITY_OPTIONS.map((item) => {
                const selected = draft.intensity === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setDraft((prev) => ({ ...prev, intensity: item.id }))}
                    className={`min-h-[48px] px-gutter-sm py-2 rounded-xl border text-center transition-colors flex flex-col items-center justify-center ${
                      selected
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <span className="font-label text-label-md">{item.label}</span>
                    <span className="font-body text-[11px] opacity-85">{item.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs pt-1">
            <label className="min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Tampilkan Kartu Ucapan Natal (Beranda)
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Pohon Natal animasi, pemutar melodi lembut, dan pintasan Elora di Beranda saja.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draft.showFestiveBanner}
                onChange={() => toggleField('showFestiveBanner')}
                className="w-5 h-5 accent-light-primary shrink-0"
              />
            </label>

            <label className="min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Ranting Cemara &amp; Buah Holly
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Hiasan daun pinus di bagian paling atas halaman Beranda.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draft.showPineGarland}
                onChange={() => toggleField('showPineGarland')}
                className="w-5 h-5 accent-light-primary shrink-0"
              />
            </label>

            <label className="min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Siluet Kereta Santa Melintas
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Muncul perlahan di langit Beranda saat memakai Paket Lengkap.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draft.showSantaSleigh}
                onChange={() => toggleField('showSantaSleigh')}
                className="w-5 h-5 accent-light-primary shrink-0"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Headline, Subtext & Schedule */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Pesan Ucapan &amp; Penjadwalan Otomatis
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Sesuaikan teks salam Natal dan rentang tanggal tampil (opsional — kosongkan tanggal jika ingin selalu aktif saat sakelar menyala).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Judul Ucapan Natal (maks. 100 karakter)
            </span>
            <input
              type="text"
              maxLength={100}
              value={draft.headlineText}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, headlineText: e.target.value }))
              }
              placeholder={INITIAL_CHRISTMAS_SETTINGS.headlineText}
              className="min-h-[44px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </label>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Mulai Tanggal
              </span>
              <input
                type="date"
                value={draft.startDate || ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, startDate: e.target.value }))
                }
                className="min-h-[44px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Sampai Tanggal
              </span>
              <input
                type="date"
                value={draft.endDate || ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, endDate: e.target.value }))
                }
                className="min-h-[44px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
          </div>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            Subteks Hangat (maks. 220 karakter)
          </span>
          <textarea
            rows={2}
            maxLength={220}
            value={draft.subtextText}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, subtextText: e.target.value }))
            }
            placeholder={INITIAL_CHRISTMAS_SETTINGS.subtextText}
            className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-1">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={handleResetDefault}
              className="min-h-[44px] px-gutter-md py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
            >
              Reset Default
            </button>
            {(draft.startDate || draft.endDate) && (
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, startDate: '', endDate: '' }))
                }
                className="min-h-[44px] px-gutter-md py-2 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
              >
                Hapus Batas Tanggal
              </button>
            )}
          </div>

          <div className="flex items-center gap-gutter-sm">
            {savedNotice && (
              <span
                role="status"
                className="font-label text-label-md text-light-primary dark:text-dark-primary"
              >
                Pengaturan Natal tersimpan!
              </span>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveClick()}
              className="min-h-[44px] px-gutter-xl py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan Natal'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
