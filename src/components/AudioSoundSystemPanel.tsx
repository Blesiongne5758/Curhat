import { useEffect, useState } from 'react';
import type { AudioSystemState, MicStatus, SoundMode } from '../lib/useAudioSystem';

interface AudioSoundSystemPanelProps {
  audio: AudioSystemState;
  mode: SoundMode;
  singleColumn?: boolean;
}

function getMicStatusMeta(status: MicStatus): {
  label: string;
  dotClass: string;
  badgeClass: string;
  icon: string;
} {
  switch (status) {
    case 'active':
      return {
        label: 'Mikrofon Aktif',
        dotClass: 'bg-success animate-pulse',
        badgeClass: 'bg-success-container text-on-success-container',
        icon: 'mic',
      };
    case 'muted':
      return {
        label: 'Mikrofon Dimute',
        dotClass: 'bg-warning',
        badgeClass: 'bg-warning-container text-on-warning-container',
        icon: 'mic_off',
      };
    case 'requesting':
      return {
        label: 'Meminta Izin Mic...',
        dotClass: 'bg-accent animate-pulse',
        badgeClass: 'bg-accent-container text-on-accent-container',
        icon: 'mic',
      };
    case 'denied':
      return {
        label: 'Izin Mic Ditolak',
        dotClass: 'bg-light-error',
        badgeClass: 'bg-light-error-container text-light-on-error-container',
        icon: 'mic_off',
      };
    case 'unavailable':
      return {
        label: 'Mic Tidak Tersedia',
        dotClass: 'bg-light-error',
        badgeClass: 'bg-light-error-container text-light-on-error-container',
        icon: 'mic_off',
      };
    default:
      return {
        label: 'Mikrofon Nonaktif',
        dotClass: 'bg-light-outline',
        badgeClass:
          'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant',
        icon: 'mic_none',
      };
  }
}

export function CompactAudioStatusBar({ audio }: { audio: AudioSystemState }) {
  const micMeta = getMicStatusMeta(audio.micStatus);
  const micIsOn = audio.micStatus === 'active' || audio.micStatus === 'muted';

  return (
    <div className="flex flex-wrap items-center gap-gutter-xs">
      <button
        type="button"
        onClick={() => {
          if (micIsOn) {
            audio.toggleMicMute();
          } else {
            void audio.enableMic();
          }
        }}
        title={micIsOn ? 'Klik untuk mute/unmute mikrofon' : 'Klik untuk mengaktifkan mikrofon'}
        className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full transition-colors ${micMeta.badgeClass}`}
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${micMeta.dotClass}`} />
        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
          {micMeta.icon}
        </span>
        <span className="font-label text-label-md whitespace-nowrap">{micMeta.label}</span>
        {audio.micStatus === 'active' && (
          <span className="font-mono text-mono-sm tabular-nums opacity-85">
            {audio.micLevel}%
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => audio.toggleSpeaker()}
        title={audio.speakerEnabled ? 'Mute sound system' : 'Aktifkan sound system'}
        className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full transition-colors ${
          audio.speakerEnabled
            ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
            : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
        }`}
      >
        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
          {audio.speakerEnabled ? 'volume_up' : 'volume_off'}
        </span>
        <span className="font-label text-label-md whitespace-nowrap tabular-nums">
          {audio.speakerEnabled ? `Speaker ${audio.speakerVolume}%` : 'Speaker Muted'}
        </span>
      </button>
    </div>
  );
}

export function AudioSoundSystemPanel({ audio, mode, singleColumn = false }: AudioSoundSystemPanelProps) {
  const micMeta = getMicStatusMeta(audio.micStatus);
  const micIsConnected = audio.micStatus === 'active' || audio.micStatus === 'muted';
  const [testToastVisible, setTestToastVisible] = useState(false);

  useEffect(() => {
    if (!audio.lastTestPlayedAt) return;
    setTestToastVisible(true);
    const id = window.setTimeout(() => setTestToastVisible(false), 2400);
    return () => window.clearTimeout(id);
  }, [audio.lastTestPlayedAt]);

  return (
    <section
      aria-label="Kontrol Mikrofon dan Sound System"
      className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              tune
            </span>
          </div>
          <div>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Studio Audio &amp; Mikrofon
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {mode === 'podcast'
                ? 'Pantau status mic siaran dan atur sound system audio aplikasi'
                : 'Pantau status mic vokal, echo, dan sound system pengiring karaoke'}
            </p>
          </div>
        </div>

        <span className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full ${micMeta.badgeClass}`}>
          <span className={`w-2 h-2 rounded-full ${micMeta.dotClass}`} />
          <span className="font-label text-label-md">{micMeta.label}</span>
        </span>
      </div>

      <div className={`grid grid-cols-1 ${singleColumn ? '' : 'md:grid-cols-2'} gap-gutter-md`}>
        {/* Column 1: Microphone Status & Input Level */}
        <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                {micMeta.icon}
              </span>
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Mikrofon
              </span>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Input: {audio.micLevel}%
            </span>
          </div>

          {/* Live Microphone VU Meter */}
          <div className="flex flex-col gap-1">
            <div
              className="w-full h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden"
              role="progressbar"
              aria-label="Level sinyal mikrofon"
              aria-valuenow={audio.micLevel}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  audio.micLevel > 78
                    ? 'bg-warning'
                    : audio.micStatus === 'active'
                      ? 'bg-success'
                      : 'bg-light-outline-variant'
                }`}
                style={{ width: `${audio.micLevel}%` }}
              />
            </div>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {audio.micStatus === 'active'
                ? audio.micLevel > 4
                  ? 'Suara terdeteksi — mikrofon berfungsi normal.'
                  : 'Mikrofon aktif dan siap menangkap suara.'
                : audio.micStatus === 'muted'
                  ? 'Mikrofon sedang dimute sementara.'
                  : 'Aktifkan mic untuk mengecek input suara secara langsung.'}
            </span>
          </div>

          {audio.micError && (
            <div className="rounded-md bg-light-error-container text-light-on-error-container px-gutter-sm py-gutter-xs flex items-start gap-gutter-xs">
              <span className="material-symbols-outlined text-body-lg shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <span className="font-body text-body-sm">{audio.micError}</span>
            </div>
          )}

          {/* Mic Action Buttons */}
          <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs">
            {!micIsConnected ? (
              <button
                type="button"
                disabled={audio.micStatus === 'requesting'}
                onClick={() => void audio.enableMic()}
                className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  mic
                </span>
                <span className="font-label text-label-md">
                  {audio.micStatus === 'denied' || audio.micStatus === 'unavailable'
                    ? 'Coba Aktifkan Mic'
                    : 'Aktifkan Mic'}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => audio.toggleMicMute()}
                  className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full transition-colors ${
                    audio.micStatus === 'active'
                      ? 'bg-warning-container text-on-warning-container'
                      : 'bg-success-container text-on-success-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {audio.micStatus === 'active' ? 'mic_off' : 'mic'}
                  </span>
                  <span className="font-label text-label-md">
                    {audio.micStatus === 'active' ? 'Mute Mic' : 'Unmute Mic'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => audio.disableMic()}
                  className="min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-error-container hover:text-light-on-error-container transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    power_settings_new
                  </span>
                  <span className="font-label text-label-md">Matikan</span>
                </button>
              </>
            )}
          </div>

          {/* Mic Gain Slider */}
          <label className="flex flex-col gap-1 pt-gutter-xs">
            <div className="flex justify-between">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Sensitivitas Mic (Gain)
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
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

          {/* Mic Monitor Toggle */}
          <label className="flex items-center justify-between gap-gutter-sm pt-1 cursor-pointer">
            <div className="flex flex-col">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Pantau Suara Mic (Monitor)
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Gunakan earphone agar tidak feedback
              </span>
            </div>
            <input
              type="checkbox"
              checked={audio.micMonitorEnabled}
              onChange={(e) => audio.setMicMonitorEnabled(e.target.checked)}
              className="w-4 h-4 rounded-sm border-light-outline text-light-primary focus:ring-light-primary shrink-0"
            />
          </label>
        </div>

        {/* Column 2: Sound System (Speaker & Audio Output) */}
        <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                {audio.speakerEnabled ? 'speaker' : 'volume_off'}
              </span>
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Sound System
              </span>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Output: {audio.speakerLevel}%
            </span>
          </div>

          {/* Live Output VU Meter */}
          <div className="flex flex-col gap-1">
            <div
              className="w-full h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden"
              role="progressbar"
              aria-label="Level output sound system"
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
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {testToastVisible
                ? 'Nada uji sound system sedang berbunyi!'
                : audio.isLoopPlaying
                  ? audio.speakerEnabled
                    ? mode === 'podcast'
                      ? 'Audio studio siaran sedang mengalir ke speaker.'
                      : 'Musik pengiring karaoke sedang aktif di speaker.'
                    : 'Playback aktif tetapi speaker sedang dimute.'
                  : audio.speakerEnabled
                    ? 'Speaker siap — klik Tes Suara atau Putar untuk mendengar.'
                    : 'Speaker sedang dimute.'}
            </span>
          </div>

          {/* Speaker Action Buttons */}
          <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs">
            <button
              type="button"
              onClick={() => audio.toggleSpeaker()}
              className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full transition-colors ${
                audio.speakerEnabled
                  ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {audio.speakerEnabled ? 'volume_up' : 'volume_off'}
              </span>
              <span className="font-label text-label-md">
                {audio.speakerEnabled ? 'Mute Speaker' : 'Aktifkan Speaker'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void audio.playTestSound()}
              className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                graphic_eq
              </span>
              <span className="font-label text-label-md">Tes Suara</span>
            </button>
          </div>

          {/* Master Speaker Volume Slider */}
          <label className="flex flex-col gap-1 pt-gutter-xs">
            <div className="flex justify-between">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Volume Utama Speaker
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {audio.speakerVolume}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={audio.speakerVolume}
              onChange={(e) => audio.setSpeakerVolume(Number(e.target.value))}
              className="w-full accent-light-primary"
            />
          </label>

          {/* Echo Effect Slider */}
          <label className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Efek Gema (Echo)
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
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
    </section>
  );
}
