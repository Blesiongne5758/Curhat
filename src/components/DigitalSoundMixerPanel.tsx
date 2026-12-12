import { useState } from 'react';
import type {
  AudioSystemState,
  MixerSceneId,
  SoundMode,
  VoiceChangerPresetId,
  VoiceFilterPresetId,
} from '../lib/useAudioSystem';

interface DigitalSoundMixerPanelProps {
  audio: AudioSystemState;
  mode: SoundMode;
  compact?: boolean;
}

type MixerSectionTab = 'mixer' | 'filter' | 'changer';

const MIXER_SCENES: ReadonlyArray<{ id: MixerSceneId; label: string; desc: string }> = [
  { id: 'warm-broadcast', label: 'Siaran Hangat', desc: 'Bass penuh · Kompresi halus' },
  { id: 'karaoke-concert', label: 'Konser Panggung', desc: 'Reverb luas · Gema vokal' },
  { id: 'crisp-podcast', label: 'Podcast Jernih', desc: 'Vokal depan · Minim noise' },
  { id: 'natural', label: 'Alami (Flat)', desc: 'Respons netral tanpa warna' },
];

const VOICE_FILTERS: ReadonlyArray<{
  id: VoiceFilterPresetId;
  label: string;
  desc: string;
  icon: string;
}> = [
  { id: 'studio-clear', label: 'Studio Jernih', desc: 'Potong desis rendah · Kejernihan vokal', icon: 'mic' },
  { id: 'warm-radio', label: 'Radio Hangat', desc: 'Karakter penyiar FM yang tebal', icon: 'radio' },
  { id: 'whisper-soft', label: 'Lembut / ASMR', desc: 'Udara halus & nyaman di telinga', icon: 'spa' },
  { id: 'telephone-lofi', label: 'Telepon Lo-Fi', desc: 'Bandpass klasik 380–3200 Hz', icon: 'call' },
  { id: 'megaphone-stage', label: 'Megafon Panggung', desc: 'Fokus vokal tengah & dorongan drive', icon: 'campaign' },
  { id: 'bypass', label: 'Tanpa Filter', desc: 'Sinyal mikrofon langsung tanpa filter', icon: 'horizontal_rule' },
];

const VOICE_CHANGERS: ReadonlyArray<{
  id: VoiceChangerPresetId;
  label: string;
  meta: string;
  icon: string;
}> = [
  { id: 'normal', label: 'Suara Asli', meta: '0 st · Natural', icon: 'record_voice_over' },
  { id: 'deep-baritone', label: 'Penyiar Berat', meta: '-4 st · Bass dalam', icon: 'graphic_eq' },
  { id: 'bright-anime', label: 'Cerah / Anime', meta: '+5 st · Ringan', icon: 'music_note' },
  { id: 'chipmunk', label: 'Imut / Tupai', meta: '+9 st · Nada tinggi', icon: 'pets' },
  { id: 'robot', label: 'Robot Digital', meta: 'Modulasi 58 Hz', icon: 'smart_toy' },
  { id: 'echo-ghost', label: 'Gaung Mistis', meta: '-2 st · Reverb & gema', icon: 'nights_stay' },
  { id: 'radio-retro', label: 'Radio Antik', meta: '+1 st · Pita klasik', icon: 'podcasts' },
  { id: 'custom', label: 'Atur Kustom', meta: 'Pitch & formant bebas', icon: 'tune' },
];

const HPF_OPTIONS = [
  { hz: 20, label: 'Mati (20 Hz)' },
  { hz: 80, label: '80 Hz' },
  { hz: 100, label: '100 Hz' },
  { hz: 120, label: '120 Hz' },
  { hz: 180, label: '180 Hz' },
] as const;

function formatSignedDb(val: number): string {
  if (val > 0) return `+${val} dB`;
  return `${val} dB`;
}

function formatSemitone(val: number): string {
  if (val > 0) return `+${val} st`;
  return `${val} st`;
}

export function DigitalSoundMixerPanel({
  audio,
  mode,
  compact = false,
}: DigitalSoundMixerPanelProps) {
  const [section, setSection] = useState<MixerSectionTab>('mixer');
  const { dsp } = audio;
  const micConnected = audio.micStatus === 'active' || audio.micStatus === 'muted';
  const activeVoiceChanger =
    VOICE_CHANGERS.find((v) => v.id === dsp.voiceChangerPreset) || VOICE_CHANGERS[0];
  const activeFilter =
    VOICE_FILTERS.find((f) => f.id === dsp.voiceFilterPreset) || VOICE_FILTERS[0];

  return (
    <section
      aria-label="Digital Sound Engineering Mixer dan Pengubah Suara"
      className={`rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant ${
        compact ? 'p-gutter-md' : 'p-gutter-lg'
      } shadow-sm flex flex-col gap-gutter-md`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
        <div className="flex items-start gap-gutter-sm min-w-0">
          <div className="w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              equalizer
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Digital Sound Mixer &amp; Pengubah Suara
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {mode === 'podcast'
                ? 'Atur equalizer siaran, filter kejernihan vokal, dan efek suara digital secara langsung.'
                : 'Seimbangkan vokal karaoke & musik pengiring dengan filter digital dan pengubah suara.'}
            </p>
            <p className="font-body text-label-sm text-light-primary dark:text-dark-primary mt-0.5 tabular-nums">
              {activeFilter.label}
              {' · '}
              {activeVoiceChanger.label}
              {dsp.pitchSemitones !== 0 ? ` (${formatSemitone(dsp.pitchSemitones)})` : ''}
              {' · '}
              {`Reverb ${dsp.reverbLevel}%`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => audio.resetDsp()}
          className="min-h-[40px] inline-flex items-center gap-1 px-gutter-md py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container transition-colors font-label text-label-md whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            restart_alt
          </span>
          <span>Reset Standar</span>
        </button>
      </div>

      {/* Quick Live Audio Control & Real-Time Signal Meters */}
      <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-label-sm font-label">
              <span className="text-light-on-surface dark:text-dark-on-surface">Sinyal Mic</span>
              <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {audio.micLevel}%
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden"
              role="progressbar"
              aria-label="Level sinyal input mikrofon mixer"
              aria-valuenow={audio.micLevel}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  audio.micLevel > 80
                    ? 'bg-warning'
                    : audio.micStatus === 'active'
                      ? 'bg-success'
                      : 'bg-light-outline-variant'
                }`}
                style={{ width: `${audio.micLevel}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-label-sm font-label">
              <span className="text-light-on-surface dark:text-dark-on-surface">Output Master</span>
              <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {audio.speakerEnabled ? `${audio.speakerLevel}%` : 'Mute'}
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden"
              role="progressbar"
              aria-label="Level sinyal output master mixer"
              aria-valuenow={audio.speakerLevel}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  audio.speakerEnabled ? 'bg-light-primary dark:bg-dark-primary' : 'bg-light-outline-variant'
                }`}
                style={{ width: `${audio.speakerLevel}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs">
          {!micConnected ? (
            <button
              type="button"
              disabled={audio.micStatus === 'requesting'}
              onClick={() => void audio.enableMic()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                mic
              </span>
              <span>Aktifkan Mic</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => audio.toggleMicMute()}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-lg font-label text-label-md whitespace-nowrap ${
                audio.micStatus === 'active'
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                {audio.micStatus === 'active' ? 'mic' : 'mic_off'}
              </span>
              <span>{audio.micStatus === 'active' ? 'Mic Aktif (Klik Mute)' : 'Mic Dimute'}</span>
            </button>
          )}

          <button
            type="button"
            aria-pressed={audio.micMonitorEnabled}
            onClick={() => {
              const next = !audio.micMonitorEnabled;
              if (next && !micConnected) {
                void audio.enableMic();
              }
              audio.setMicMonitorEnabled(next);
            }}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-lg border font-label text-label-md whitespace-nowrap transition-colors ${
              audio.micMonitorEnabled
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              headphones
            </span>
            <span>{audio.micMonitorEnabled ? 'Monitor Efek: Aktif' : 'Dengar Efek Langsung'}</span>
          </button>
        </div>

        {audio.micError && (
          <p className="font-body text-body-sm text-light-error dark:text-dark-error">
            {audio.micError}
          </p>
        )}
      </div>

      {/* Console Section Switcher */}
      <div
        role="tablist"
        aria-label="Modul Pengolahan Audio Digital"
        className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high"
      >
        {(
          [
            { id: 'mixer', label: 'Mixer & EQ', icon: 'tune' },
            { id: 'filter', label: 'Filter Suara', icon: 'graphic_eq' },
            { id: 'changer', label: 'Pengubah Suara', icon: 'record_voice_over' },
          ] as const
        ).map((tab) => {
          const selected = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSection(tab.id)}
              className={`min-h-[42px] px-gutter-xs py-1.5 rounded-md inline-flex items-center justify-center gap-1.5 font-label text-label-md transition-colors whitespace-nowrap ${
                selected
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary shadow-xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-title-sm shrink-0" aria-hidden="true">
                {tab.icon}
              </span>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* MODULE 1: DIGITAL SOUND ENGINEERING MIXER */}
      {section === 'mixer' && (
        <div className="flex flex-col gap-gutter-md">
          {/* Quick Scene Presets */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Profil Skenario Mixer
            </span>
            <div className="grid grid-cols-2 gap-gutter-xs">
              {MIXER_SCENES.map((scene) => {
                const active = dsp.mixerScene === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => audio.applyMixerScene(scene.id)}
                    className={`min-h-[54px] rounded-lg border p-gutter-sm text-left transition-colors flex flex-col justify-center ${
                      active
                        ? 'bg-light-secondary-container dark:bg-dark-secondary-container border-light-primary dark:border-dark-primary text-light-on-secondary-container dark:text-dark-on-secondary-container'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    <span className="font-title text-body-md leading-tight">{scene.label}</span>
                    <span className="font-body text-label-sm opacity-80 truncate">{scene.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Channel Faders */}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
            <span className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
              Channel Console Fader
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-light-on-surface dark:text-dark-on-surface">Channel Vokal / Mic</span>
                  <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {audio.micGain}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={audio.micGain}
                  onChange={(e) => audio.setMicGain(Number(e.target.value))}
                  className="w-full accent-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-light-on-surface dark:text-dark-on-surface">Channel Musik Latar</span>
                  <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {dsp.musicLevel}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={dsp.musicLevel}
                  onChange={(e) => audio.updateDsp({ musicLevel: Number(e.target.value) })}
                  className="w-full accent-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-light-on-surface dark:text-dark-on-surface">Ruang Reverb Studio</span>
                  <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {dsp.reverbLevel}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={dsp.reverbLevel}
                  onChange={(e) => audio.updateDsp({ reverbLevel: Number(e.target.value) })}
                  className="w-full accent-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-light-on-surface dark:text-dark-on-surface">Pantulan Gema (Echo)</span>
                  <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {audio.echoLevel}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={audio.echoLevel}
                  onChange={(e) => audio.setEchoLevel(Number(e.target.value))}
                  className="w-full accent-light-primary"
                />
              </label>
            </div>
          </div>

          {/* 3-Band Parametric Equalizer */}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                3-Band Voice Equalizer
              </span>
              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                120 Hz · 1.2 kHz · 4.8 kHz
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-light-on-surface dark:text-dark-on-surface">Low (Bass)</span>
                  <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                    {formatSignedDb(dsp.eqLowDb)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={dsp.eqLowDb}
                  onChange={(e) => audio.updateDsp({ eqLowDb: Number(e.target.value) })}
                  className="w-full accent-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-light-on-surface dark:text-dark-on-surface">Mid (Vokal)</span>
                  <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                    {formatSignedDb(dsp.eqMidDb)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={dsp.eqMidDb}
                  onChange={(e) => audio.updateDsp({ eqMidDb: Number(e.target.value) })}
                  className="w-full accent-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-light-on-surface dark:text-dark-on-surface">High (Jernih)</span>
                  <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                    {formatSignedDb(dsp.eqHighDb)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={dsp.eqHighDb}
                  onChange={(e) => audio.updateDsp({ eqHighDb: Number(e.target.value) })}
                  className="w-full accent-light-primary"
                />
              </label>
            </div>
          </div>

          {/* Dynamics Compressor */}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
            <label className="flex items-center justify-between gap-gutter-sm cursor-pointer">
              <div>
                <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                  Kompresor Dinamika Studio
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Menjaga volume suara tetap stabil dan padat saat berbisik maupun bernada tinggi
                </p>
              </div>
              <input
                type="checkbox"
                checked={dsp.compressorEnabled}
                onChange={(e) => audio.updateDsp({ compressorEnabled: e.target.checked })}
                className="w-4 h-4 rounded-sm accent-light-primary shrink-0"
              />
            </label>

            {dsp.compressorEnabled && (
              <label className="flex flex-col gap-1 pt-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-light-on-surface dark:text-dark-on-surface">Intensitas Kompresi</span>
                  <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {dsp.compressorAmount}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={dsp.compressorAmount}
                  onChange={(e) => audio.updateDsp({ compressorAmount: Number(e.target.value) })}
                  className="w-full accent-light-primary"
                />
              </label>
            )}
          </div>
        </div>
      )}

      {/* MODULE 2: VOICE DIGITAL SOUND FILTER */}
      {section === 'filter' && (
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Filter Akustik Vokal Digital
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
              {VOICE_FILTERS.map((flt) => {
                const active = dsp.voiceFilterPreset === flt.id;
                return (
                  <button
                    key={flt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => audio.applyVoiceFilterPreset(flt.id)}
                    className={`min-h-[56px] rounded-lg border p-gutter-sm text-left transition-colors flex items-center gap-gutter-sm ${
                      active
                        ? 'bg-light-secondary-container dark:bg-dark-secondary-container border-light-primary dark:border-dark-primary text-light-on-secondary-container dark:text-dark-on-secondary-container'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                      {flt.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-body-md leading-tight truncate">{flt.label}</p>
                      <p className="font-body text-label-sm opacity-80 truncate">{flt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* High-Pass Rumble Filter */}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div>
                <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                  Low-Cut / Anti-Pop Filter
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Meredam suara embusan napas, letupan P/B, dan dengung ruangan rendah
                </p>
              </div>
              <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                {dsp.highPassHz} Hz
              </span>
            </div>

            <div className="flex flex-wrap gap-gutter-xs">
              {HPF_OPTIONS.map((opt) => {
                const active = dsp.highPassHz === opt.hz;
                return (
                  <button
                    key={opt.hz}
                    type="button"
                    aria-pressed={active}
                    onClick={() => audio.updateDsp({ highPassHz: opt.hz })}
                    className={`min-h-[40px] px-gutter-md py-1.5 rounded-lg border font-label text-label-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                        : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* De-Esser Slider */}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-1">
            <div className="flex justify-between font-label text-label-md">
              <span className="text-light-on-surface dark:text-dark-on-surface">
                Pelembut Desis Sibilance (De-Esser 6.5 kHz)
              </span>
              <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                {dsp.deEsserAmount}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={dsp.deEsserAmount}
              onChange={(e) => audio.updateDsp({ deEsserAmount: Number(e.target.value) })}
              className="w-full accent-light-primary"
            />
            <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Mengurangi ketajaman huruf “S” atau “T” saat bernyanyi maupun berbicara dekat mikrofon
            </span>
          </div>
        </div>
      )}

      {/* MODULE 3: FILTER PENGUBAH SUARA DIGITAL */}
      {section === 'changer' && (
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Karakter Pengubah Suara Digital (Real-Time)
            </span>
            <div className="grid grid-cols-2 gap-gutter-xs">
              {VOICE_CHANGERS.map((preset) => {
                const active = dsp.voiceChangerPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => audio.applyVoiceChangerPreset(preset.id)}
                    className={`min-h-[56px] rounded-lg border p-gutter-sm text-left transition-colors flex items-center gap-gutter-sm ${
                      active
                        ? 'bg-light-secondary-container dark:bg-dark-secondary-container border-light-primary dark:border-dark-primary text-light-on-secondary-container dark:text-dark-on-secondary-container'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                      {preset.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-body-md leading-tight truncate">{preset.label}</p>
                      <p className="font-body text-label-sm opacity-80 truncate tabular-nums">{preset.meta}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fine-Tune Pitch, Formant & Robot Modulation */}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                Penyelarasan Nada &amp; Karakter Digital
              </span>
              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {formatSemitone(dsp.pitchSemitones)}
              </span>
            </div>

            <label className="flex flex-col gap-1">
              <div className="flex justify-between font-label text-label-md">
                <span className="text-light-on-surface dark:text-dark-on-surface">
                  Pergeseran Nada (Pitch Shift)
                </span>
                <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                  {formatSemitone(dsp.pitchSemitones)}
                </span>
              </div>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                value={dsp.pitchSemitones}
                onChange={(e) =>
                  audio.updateDsp({
                    voiceChangerPreset: 'custom',
                    pitchSemitones: Number(e.target.value),
                  })
                }
                className="w-full accent-light-primary"
              />
              <div className="flex justify-between font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>Berat (-12)</span>
                <span>Asli (0)</span>
                <span>Tinggi (+12)</span>
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex justify-between font-label text-label-md">
                <span className="text-light-on-surface dark:text-dark-on-surface">
                  Warna Timbre / Formant
                </span>
                <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                  {dsp.formantBrightness > 0 ? `+${dsp.formantBrightness}` : dsp.formantBrightness}
                </span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                step={5}
                value={dsp.formantBrightness}
                onChange={(e) =>
                  audio.updateDsp({
                    voiceChangerPreset: 'custom',
                    formantBrightness: Number(e.target.value),
                  })
                }
                className="w-full accent-light-primary"
              />
              <div className="flex justify-between font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>Tebal / Dalam</span>
                <span>Netral</span>
                <span>Cerah / Ringan</span>
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex justify-between font-label text-label-md">
                <span className="text-light-on-surface dark:text-dark-on-surface">
                  Modulasi Robot / Synth
                </span>
                <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                  {dsp.robotModHz === 0 ? 'Nonaktif' : `${dsp.robotModHz} Hz`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={120}
                step={2}
                value={dsp.robotModHz}
                onChange={(e) =>
                  audio.updateDsp({
                    voiceChangerPreset: 'custom',
                    robotModHz: Number(e.target.value),
                  })
                }
                className="w-full accent-light-primary"
              />
            </label>

            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Efek suara diterapkan langsung ke monitor earphone, rekaman uji suara, rekaman karaoke, dan duet live.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
