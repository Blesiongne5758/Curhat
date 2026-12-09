import type { AudioSystemState } from '../lib/useAudioSystem';

interface PreBroadcastSoundCheckProps {
  audio: AudioSystemState;
  compact?: boolean;
  title?: string;
  subtitle?: string;
}

export function PreBroadcastSoundCheck({
  audio,
  compact = false,
  title = 'Uji Suara Sebelum Siaran',
  subtitle = 'Cek kejernihan mikrofon, dengar rekaman suaramu, dan tes output audio sebelum mulai mengudara.',
}: PreBroadcastSoundCheckProps) {
  const micConnected = audio.micStatus === 'active' || audio.micStatus === 'muted';
  const isRecording = audio.voiceTestState === 'recording';
  const hasRecording = Boolean(audio.voiceTestUrl);
  const isPlayingBack = audio.voiceTestState === 'playing';

  const formattedSec = `00:${String(audio.voiceTestDurationSec).padStart(2, '0')}`;

  return (
    <div
      className={`rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant ${
        compact ? 'p-gutter-md gap-gutter-sm' : 'p-gutter-lg gap-gutter-md'
      } flex flex-col`}
    >
      {/* Header & Clean Metadata Summary */}
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
        <div className="flex items-start gap-gutter-sm min-w-0">
          <div className="w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              settings_voice
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {title}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {subtitle}
            </p>
            <p className="font-body text-body-sm text-light-primary dark:text-dark-primary mt-0.5 tabular-nums">
              {audio.micStatus === 'active'
                ? `Mic aktif (${audio.micLevel}%)`
                : audio.micStatus === 'muted'
                  ? 'Mic dimute'
                  : 'Mic belum aktif'}
              {' · '}
              {audio.speakerEnabled ? `Speaker ${audio.speakerVolume}%` : 'Speaker dimute'}
              {' · '}
              {isRecording
                ? `Merekam ${formattedSec}`
                : hasRecording
                  ? `Sampel suara siap (${audio.voiceTestDurationSec} dtk)`
                  : 'Belum ada sampel suara'}
            </p>
          </div>
        </div>
      </div>

      {/* Live Mic Input Level & Mic Activation */}
      <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            Tes Input Mikrofon
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Sinyal {audio.micLevel}%
          </span>
        </div>

        <div
          className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
          role="progressbar"
          aria-label="Level suara uji mikrofon pra-siaran"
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

        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {audio.micStatus === 'active'
            ? audio.micLevel > 6
              ? 'Suaramu terdengar jernih dan tertangkap dengan baik.'
              : 'Coba berbicara dekat mikrofon untuk melihat pergerakan level suara.'
            : audio.micStatus === 'muted'
              ? 'Mikrofon sedang dimute. Klik Unmute untuk mulai mengetes suara.'
              : 'Klik Aktifkan Mic atau langsung Rekam Uji Suara untuk mengecek mikrofon.'}
        </p>

        {audio.micError && (
          <p className="font-body text-body-sm text-light-error dark:text-dark-error">
            {audio.micError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
          {!micConnected ? (
            <button
              type="button"
              disabled={audio.micStatus === 'requesting'}
              onClick={() => void audio.enableMic()}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md whitespace-nowrap disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                mic
              </span>
              Aktifkan Mic
            </button>
          ) : (
            <button
              type="button"
              onClick={() => audio.toggleMicMute()}
              className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md whitespace-nowrap ${
                audio.micStatus === 'active'
                  ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {audio.micStatus === 'active' ? 'mic_off' : 'mic'}
              </span>
              {audio.micStatus === 'active' ? 'Mute Mic' : 'Unmute Mic'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const next = !audio.micMonitorEnabled;
              if (next && !micConnected) {
                void audio.enableMic();
              }
              audio.setMicMonitorEnabled(next);
            }}
            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md whitespace-nowrap border transition-colors ${
              audio.micMonitorEnabled
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              headphones
            </span>
            {audio.micMonitorEnabled ? 'Monitor Suara: Aktif' : 'Dengar Langsung (Monitor)'}
          </button>

          <button
            type="button"
            onClick={() => void audio.playTestSound()}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              graphic_eq
            </span>
            Tes Speaker
          </button>
        </div>
      </div>

      {/* Record & Listen Back to Your Own Voice Before Broadcast */}
      <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
        <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
          <div>
            <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Rekam &amp; Dengarkan Suaramu (Maks. 10 Detik)
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Ucapkan beberapa kalimat tes lalu putar ulang agar yakin suaramu terdengar nyaman sebelum siaran.
            </p>
          </div>
          {isRecording && (
            <span className="font-mono text-mono-sm text-light-error tabular-nums shrink-0">
              Merekam {formattedSec} / 00:10
            </span>
          )}
        </div>

        {audio.voiceTestError && (
          <p className="font-body text-body-sm text-light-error dark:text-dark-error">
            {audio.voiceTestError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
          {!isRecording ? (
            <button
              type="button"
              onClick={() => void audio.startVoiceTestRecording()}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap shadow-xs"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                fiber_manual_record
              </span>
              {hasRecording ? 'Rekam Ulang Uji Suara' : 'Rekam Uji Suara'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => audio.stopVoiceTestRecording()}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-error text-light-on-error font-label text-label-md whitespace-nowrap shadow-xs"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                stop
              </span>
              Selesai Merekam ({formattedSec})
            </button>
          )}

          {hasRecording && !isRecording && (
            <>
              <button
                type="button"
                onClick={() => void audio.toggleVoiceTestPlayback()}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md whitespace-nowrap"
              >
                <span className="material-symbols-outlined material-symbols-filled text-title-md" aria-hidden="true">
                  {isPlayingBack ? 'pause' : 'play_arrow'}
                </span>
                {isPlayingBack ? 'Jeda Rekaman' : 'Dengar Suara Saya'}
              </button>
              <button
                type="button"
                onClick={() => audio.clearVoiceTest()}
                className="min-h-[42px] inline-flex items-center justify-center gap-1 px-gutter-md py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant font-label text-label-md whitespace-nowrap"
              >
                Hapus Sampel
              </button>
            </>
          )}
        </div>
      </div>

      {/* Quick Mic Gain & Speaker Volume Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
        <label className="flex flex-col gap-1">
          <div className="flex justify-between">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Sensitivitas Mic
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

        <label className="flex flex-col gap-1">
          <div className="flex justify-between">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Volume Dengar / Speaker
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {audio.speakerEnabled ? `${audio.speakerVolume}%` : 'Mute'}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={audio.speakerEnabled ? audio.speakerVolume : 0}
            onChange={(e) => audio.setSpeakerVolume(Number(e.target.value))}
            className="w-full accent-light-primary"
          />
        </label>
      </div>
    </div>
  );
}
