import { useState } from 'react';
import type { EloraCompanionController } from '../types/eloraActions';
import { primeWakeLockFromGesture } from '../lib/useWakeLock';
import { EloraLivingAvatar } from './EloraLivingAvatar';

interface EloraFloatingCompanionProps {
  companion: EloraCompanionController;
  onOpenEloraRoom: () => void;
}

export function EloraFloatingCompanion({
  companion,
  onOpenEloraRoom,
}: EloraFloatingCompanionProps) {
  const [expanded, setExpanded] = useState(false);
  const [draftText, setDraftText] = useState('');

  if (companion.sessionState === 'idle' && !companion.activeSoundscape) {
    return null;
  }

  const latestTurn = companion.turns[companion.turns.length - 1];
  const livePreviewText =
    companion.liveOutputTranscript ||
    companion.liveInputTranscript ||
    latestTurn?.text ||
    companion.lastActionNotice;

  const handleSubmit = () => {
    const trimmed = draftText.trim();
    if (!trimmed) return;
    setDraftText('');
    companion.sendText(trimmed);
  };

  return (
    <aside
      aria-label="Asisten Suara Standby Elora"
      className="fixed bottom-20 md:bottom-5 right-3 sm:right-5 z-[95] w-[calc(100vw-1.5rem)] max-w-xs rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-3 flex flex-col gap-2.5"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            primeWakeLockFromGesture();
            setExpanded((prev) => !prev);
          }}
          aria-label={expanded ? 'Perkecil panel Elora' : 'Perluas panel Elora'}
          className={`relative w-12 h-12 rounded-full p-[2.5px] shrink-0 transition-all ${
            companion.isSpeaking
              ? 'lunea-elora-neon-green-frame'
              : companion.sessionState === 'active'
              ? 'lunea-elora-standby-aura bg-gradient-to-br from-[#22C55E]/80 to-[#10B981]/80'
              : 'ring-2 ring-[#22C55E]/60'
          }`}
          style={
            companion.isSpeaking
              ? {
                  boxShadow: `0 0 ${Math.round(12 + companion.voiceLevel * 20)}px rgba(0, 255, 136, 0.72)`,
                }
              : undefined
          }
        >
          {companion.isSpeaking && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full overflow-hidden pointer-events-none"
            >
              <span className="lunea-elora-neon-green-rim absolute -inset-[45%] block" />
            </span>
          )}
          <div className="relative z-10 w-full h-full rounded-full overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-high">
            <EloraLivingAvatar
              variant="mini"
              isSpeaking={companion.isSpeaking}
              isListening={companion.sessionState === 'active' && !companion.isMicMuted}
              isThinking={companion.sessionState === 'connecting'}
              micLevel={companion.micLevel}
              spokenText={companion.liveOutputTranscript}
              voiceLevel={companion.voiceLevel}
              voiceFrameRef={companion.voiceFrameRef}
              alt="Elora Standby"
            />
          </div>
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                companion.isSpeaking
                  ? 'bg-[#00FF88] shadow-[0_0_6px_#00FF88]'
                  : companion.sessionState === 'active'
                  ? companion.isMicMuted
                    ? 'bg-amber-500'
                    : 'bg-[#22C55E] animate-pulse'
                  : 'bg-[#22C55E]'
              }`}
              aria-hidden="true"
            />
            <span className="font-title text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
              {companion.sessionState === 'connecting'
                ? 'Elora bersiap...'
                : companion.isSpeaking
                ? 'Elora Berbicara'
                : companion.sessionState === 'active'
                ? companion.isMicMuted
                  ? 'Elora Standby (Bisukan)'
                  : 'Elora Standby · Mendengar'
                : 'Musik Penenang Elora'}
            </span>
          </div>
          {livePreviewText && (
            <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate mt-0.5">
              {livePreviewText}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-label={expanded ? 'Tutup detail Elora' : 'Buka obrolan cepat Elora'}
          className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            {expanded ? 'expand_more' : 'expand_less'}
          </span>
        </button>
      </div>

      {companion.lastActionNotice && (
        <p className="font-label text-[11px] text-[#15803D] dark:text-[#4ADE80] bg-[#22C55E]/10 rounded-lg px-2.5 py-1">
          {companion.lastActionNotice}
        </p>
      )}

      {companion.voiceError && (
        <p className="font-body text-label-sm text-light-error dark:text-dark-error">
          {companion.voiceError}
        </p>
      )}

      {expanded && companion.sessionState === 'active' && (
        <div className="flex flex-col gap-2 pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          {companion.turns.length > 0 && (
            <div className="max-h-28 overflow-y-auto flex flex-col gap-1 text-label-sm">
              {companion.turns.slice(-3).map((turn) => (
                <p
                  key={turn.id}
                  className="font-body text-label-sm text-light-on-surface dark:text-dark-on-surface text-pretty"
                >
                  <strong className="font-label mr-1">
                    {turn.role === 'user' ? 'Kamu:' : 'Elora:'}
                  </strong>
                  {turn.text}
                </p>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Minta buka halaman, atur tema, dll..."
              aria-label="Perintah atau obrolan untuk Elora"
              className="flex-1 min-h-[36px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1 font-body text-label-md text-light-on-surface dark:text-dark-on-surface focus:border-[#22C55E] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!draftText.trim()}
              className="min-h-[36px] px-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm disabled:opacity-45"
            >
              Kirim
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          {companion.sessionState === 'active' && (
            <button
              type="button"
              onClick={() => {
                primeWakeLockFromGesture();
                companion.toggleMicMute();
              }}
              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {!companion.micReady || companion.isMicMuted ? 'mic_off' : 'mic'}
              </span>
              <span>
                {!companion.micReady ? 'Mic' : companion.isMicMuted ? 'Nyalakan' : 'Bisukan'}
              </span>
            </button>
          )}
          {companion.activeSoundscape && (
            <button
              type="button"
              onClick={companion.stopSoundscape}
              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container font-label text-label-sm text-light-on-secondary-container dark:text-dark-on-secondary-container"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                music_off
              </span>
              <span>Henti Musik</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              primeWakeLockFromGesture();
              onOpenEloraRoom();
            }}
            className="min-h-[34px] px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm"
          >
            Ruang Elora
          </button>
          {companion.sessionState !== 'idle' && (
            <button
              type="button"
              onClick={companion.stop}
              className="min-h-[34px] px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm"
            >
              Matikan
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
