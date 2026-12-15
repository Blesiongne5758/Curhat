import { useEffect, useState } from 'react';
import {
  INITIAL_MAP_SETTINGS,
  MAP_TILE_PROVIDERS,
  TRAVEL_MODE_OPTIONS,
} from '../data/luneaAssets';
import type {
  FavoriteLocationPost,
  MapSettings,
  OpenSourceMapTileStyle,
} from '../types/lunea';

interface AdminMapSettingsPanelProps {
  settings: MapSettings;
  favoriteLocations: FavoriteLocationPost[];
  onSave: (next: MapSettings) => Promise<void>;
  onDeleteFavoriteLocation: (locationId: string) => void;
  onOpenMapScreen: () => void;
}

const CITY_PRESETS: { label: string; lat: number; lng: number; zoom: number }[] = [
  { label: 'Jakarta Pusat', lat: -6.2088, lng: 106.8456, zoom: 13 },
  { label: 'Bandung', lat: -6.9175, lng: 107.6191, zoom: 13 },
  { label: 'Yogyakarta', lat: -7.7956, lng: 110.3695, zoom: 13 },
  { label: 'Surabaya', lat: -7.2575, lng: 112.7521, zoom: 13 },
  { label: 'Denpasar, Bali', lat: -8.6705, lng: 115.2126, zoom: 13 },
  { label: 'Indonesia (Nasional)', lat: -2.5489, lng: 118.0149, zoom: 5 },
];

export function AdminMapSettingsPanel({
  settings,
  favoriteLocations,
  onSave,
  onDeleteFavoriteLocation,
  onOpenMapScreen,
}: AdminMapSettingsPanelProps) {
  const [draft, setDraft] = useState<MapSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      const lat = Number.isFinite(Number(draft.defaultCenterLat))
        ? Math.max(-85, Math.min(85, Number(draft.defaultCenterLat)))
        : INITIAL_MAP_SETTINGS.defaultCenterLat;
      const lng = Number.isFinite(Number(draft.defaultCenterLng))
        ? Math.max(-180, Math.min(180, Number(draft.defaultCenterLng)))
        : INITIAL_MAP_SETTINGS.defaultCenterLng;
      const zoom = Number.isFinite(Number(draft.defaultZoom))
        ? Math.max(4, Math.min(18, Math.round(Number(draft.defaultZoom))))
        : INITIAL_MAP_SETTINGS.defaultZoom;

      await onSave({
        ...draft,
        defaultCenterLat: lat,
        defaultCenterLng: lng,
        defaultZoom: zoom,
        moderationNotice:
          draft.moderationNotice.trim() || INITIAL_MAP_SETTINGS.moderationNotice,
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Status Header */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex items-start gap-gutter-md">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              draft.enabled
                ? 'bg-sky-500/15 text-sky-700 dark:bg-sky-500/25 dark:text-sky-300'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              map
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Pengaturan Peta Open-Source Gratis (Leaflet &amp; OSM)
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                  draft.enabled
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {draft.enabled ? 'Aktif (Tanpa Biaya API)' : 'Nonaktif'}
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Terbuka otomatis saat pengguna mengetuk logo hati Lunea. Menggunakan tile gratis OpenStreetMap/CARTO, pencarian Nominatim, &amp; rute berkendara OSRM.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenMapScreen}
            className="min-h-[44px] px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              open_in_new
            </span>
            <span>Buka Peta</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={draft.enabled}
            onClick={() => setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))}
            className={`min-h-[44px] px-gutter-lg py-2 rounded-full font-label text-label-md inline-flex items-center justify-center gap-2 transition-colors ${
              draft.enabled
                ? 'bg-sky-600 text-white'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {draft.enabled ? 'toggle_on' : 'toggle_off'}
            </span>
            <span>{draft.enabled ? 'Peta Aktif' : 'Peta Nonaktif'}</span>
          </button>
        </div>
      </section>

      {/* Tile Provider & Navigation Toggles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Sumber Tile Peta Open-Source Gratis
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Pilih jenis peta yang otomatis digunakan pada Peta Hati Lunea dan Peta Navigasi Berkendara.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs" role="radiogroup" aria-label="Pilih Gaya Tile Peta">
            {(Object.keys(MAP_TILE_PROVIDERS) as OpenSourceMapTileStyle[]).map((styleId) => {
              const provider = MAP_TILE_PROVIDERS[styleId];
              const selected = draft.tileStyle === styleId;
              return (
                <button
                  key={styleId}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setDraft((prev) => ({ ...prev, tileStyle: styleId }))}
                  className={`min-h-[44px] w-full text-left rounded-xl p-3 border transition-colors flex items-start gap-3 ${
                    selected
                      ? 'border-sky-600 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/35'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-title-lg mt-0.5 ${
                      selected
                        ? 'text-sky-600 dark:text-sky-300'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    {selected ? 'radio_button_checked' : 'radio_button_unchecked'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {provider.label}
                    </p>
                    <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {provider.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Fitur Navigasi Berkendara &amp; Lokasi Publik
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Atur fitur navigasi GPS layar penuh, speedometer, suara petunjuk arah, dan posting lokasi publik.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Aktifkan Navigasi Berkendara Layar Penuh + GPS
                </span>
                <span className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Rute berkendara OSRM turn-by-turn dengan permintaan izin GPS perangkat.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draft.enableDrivingNavigation}
                onChange={() =>
                  setDraft((prev) => ({
                    ...prev,
                    enableDrivingNavigation: !prev.enableDrivingNavigation,
                  }))
                }
                className="w-5 h-5 accent-sky-600 shrink-0"
              />
            </label>

            <label className="min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Izinkan Pengguna Posting Lokasi Favorit Publik
                </span>
                <span className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Semua pengguna dapat menyematkan dan membagikan lokasi favorit ke publik.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draft.allowPublicFavorites}
                onChange={() =>
                  setDraft((prev) => ({
                    ...prev,
                    allowPublicFavorites: !prev.allowPublicFavorites,
                  }))
                }
                className="w-5 h-5 accent-sky-600 shrink-0"
              />
            </label>

            <label className="min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Tampilkan Speedometer (km/jam)
                </span>
                <span className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Menampilkan kecepatan berkendara dari sensor GPS perangkat.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draft.showSpeedometer}
                onChange={() =>
                  setDraft((prev) => ({ ...prev, showSpeedometer: !prev.showSpeedometer }))
                }
                className="w-5 h-5 accent-sky-600 shrink-0"
              />
            </label>

            <label className="min-h-[44px] flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-high cursor-pointer">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Panduan Suara Bahasa Indonesia (Web Speech)
                </span>
                <span className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Membacakan instruksi belokan saat navigasi layar penuh dimulai.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draft.voiceGuidanceEnabled}
                onChange={() =>
                  setDraft((prev) => ({
                    ...prev,
                    voiceGuidanceEnabled: !prev.voiceGuidanceEnabled,
                  }))
                }
                className="w-5 h-5 accent-sky-600 shrink-0"
              />
            </label>
          </div>

          {/* Default Driving Mode */}
          <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Jenis Berkendara Default Navigasi
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TRAVEL_MODE_OPTIONS.map((modeOpt) => {
                const selected = (draft.defaultTravelMode ?? 'car') === modeOpt.id;
                return (
                  <button
                    key={modeOpt.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, defaultTravelMode: modeOpt.id }))
                    }
                    className={`min-h-[44px] rounded-xl px-2.5 py-2 border flex items-center justify-center gap-1.5 font-label text-label-sm transition-colors ${
                      selected
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-200'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {modeOpt.icon}
                    </span>
                    <span>{modeOpt.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Default Coordinates + Presets */}
          <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Pusat Peta Awal (Preset Kota)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CITY_PRESETS.map((city) => (
                <button
                  key={city.label}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultCenterLat: city.lat,
                      defaultCenterLng: city.lng,
                      defaultZoom: city.zoom,
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-sm hover:border-sky-600"
                >
                  {city.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Latitude</span>
                <input
                  type="number"
                  step="0.0001"
                  value={draft.defaultCenterLat}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultCenterLat: Number(e.target.value),
                    }))
                  }
                  className="min-h-[40px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-2.5 text-body-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Longitude</span>
                <input
                  type="number"
                  step="0.0001"
                  value={draft.defaultCenterLng}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultCenterLng: Number(e.target.value),
                    }))
                  }
                  className="min-h-[40px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-2.5 text-body-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Zoom (4-18)</span>
                <input
                  type="number"
                  min={4}
                  max={18}
                  value={draft.defaultZoom}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultZoom: Number(e.target.value),
                    }))
                  }
                  className="min-h-[40px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-2.5 text-body-sm tabular-nums"
                />
              </label>
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Pesan Moderasi Posting Lokasi Publik
            </span>
            <textarea
              rows={2}
              maxLength={220}
              value={draft.moderationNotice}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, moderationNotice: e.target.value }))
              }
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setDraft({ ...INITIAL_MAP_SETTINGS });
                setSavedNotice(false);
              }}
              className="min-h-[44px] px-4 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
            >
              Reset Default
            </button>

            <div className="flex items-center gap-3">
              {savedNotice && (
                <span role="status" className="font-label text-label-md text-sky-600 dark:text-sky-300">
                  Pengaturan Peta tersimpan!
                </span>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="min-h-[44px] px-6 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Pengaturan Peta'}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Moderation List of Public Favorite Locations */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Moderasi Lokasi Favorit Publik ({favoriteLocations.length})
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Pantau atau hapus lokasi publik yang kurang sesuai dari Peta Hati Lunea.
            </p>
          </div>
        </div>

        {favoriteLocations.length === 0 ? (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Belum ada lokasi favorit publik yang diposting.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
            {favoriteLocations.map((loc) => (
              <article
                key={loc.id}
                className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                    {loc.title}
                  </p>
                  <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {loc.category} · Oleh {loc.authorName} · {loc.likesCount} suka
                  </p>
                  <p className="mt-1 line-clamp-2 font-body text-body-xs text-light-on-surface dark:text-dark-on-surface">
                    {loc.address}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteFavoriteLocation(loc.id)}
                  className="h-9 px-3 rounded-lg bg-rose-600/10 text-rose-700 dark:text-rose-300 font-label text-label-sm shrink-0 hover:bg-rose-600/20"
                >
                  Hapus
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
