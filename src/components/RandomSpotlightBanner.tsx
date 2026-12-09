import { ResilientImage } from './ResilientImage';
import type { RandomSpotlightOffer } from '../types/lunea';

interface RandomSpotlightBannerProps {
  offer: RandomSpotlightOffer | null;
  lastFeedback?: { status: 'accepted' | 'rejected'; message: string } | null;
  onAccept: (offer: RandomSpotlightOffer) => Promise<void> | void;
  onReject: (offer: RandomSpotlightOffer) => Promise<void> | void;
  onReroll: () => void;
  onNavigateToResult?: (target: 'tantangan' | 'polling') => void;
}

export function RandomSpotlightBanner({
  offer,
  lastFeedback,
  onAccept,
  onReject,
  onReroll,
  onNavigateToResult,
}: RandomSpotlightBannerProps) {
  if (!offer && !lastFeedback) {
    return null;
  }

  if (!offer && lastFeedback) {
    return (
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span
            className={`material-symbols-outlined text-title-lg shrink-0 ${
              lastFeedback.status === 'accepted'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
            aria-hidden="true"
          >
            {lastFeedback.status === 'accepted' ? 'check_circle' : 'shield'}
          </span>
          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
            {lastFeedback.message}
          </p>
        </div>
        <div className="flex items-center gap-gutter-xs shrink-0">
          {lastFeedback.status === 'accepted' && onNavigateToResult && (
            <button
              type="button"
              onClick={() => onNavigateToResult('tantangan')}
              className="min-h-[36px] px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
            >
              Lihat Hasilnya
            </button>
          )}
          <button
            type="button"
            onClick={onReroll}
            className="min-h-[36px] px-gutter-md py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            Cek Usulan Acak
          </button>
        </div>
      </section>
    );
  }

  if (!offer) return null;

  const isPoll = offer.target === 'polling';
  const targetTitle = isPoll ? 'Jejak Pendapat Komunitas' : 'Tantangan Harian (+15 Poin)';
  const sourceLabel = offer.sourceType === 'diary' ? 'Diary' : 'Postingan Curhat';

  return (
    <section
      aria-label="Usulan Acak Sistem"
      className="rounded-xl bg-light-secondary-container/45 dark:bg-dark-secondary-container/35 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-gutter-xs">
        <div className="flex items-center gap-gutter-xs">
          <span
            className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary"
            aria-hidden="true"
          >
            {isPoll ? 'poll' : 'emoji_events'}
          </span>
          <div>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Pilihan Acak Sistem · {targetTitle}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sistem memilih secara acak {sourceLabel} milikmu untuk menginspirasi komunitas secara anonim. Kamu boleh menerima atau menolaknya.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReroll}
          className="min-h-[36px] inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            shuffle
          </span>
          Acak Lainnya
        </button>
      </div>

      <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-start gap-gutter-sm">
        {offer.imageDataUrl && (
          <ResilientImage
            src={offer.imageDataUrl}
            alt={offer.title}
            fallbackIcon="image"
            className="w-16 h-16 rounded-md object-cover shrink-0"
          />
        )}
        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
            Sumber: {sourceLabel} · Ditampilkan sebagai Anonim
          </span>
          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface line-clamp-3">
            “{offer.content}”
          </p>
          {isPoll && offer.proposedPollQuestion && (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
              Pertanyaan polling: {offer.proposedPollQuestion}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
        <button
          type="button"
          onClick={() => void onReject(offer)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-dark-error font-label text-label-md hover:bg-light-error-container/30 transition-colors"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            close
          </span>
          Tolak
        </button>
        <button
          type="button"
          onClick={() => void onAccept(offer)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-gutter-lg py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shadow-sm hover:bg-light-primary-container transition-colors"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            check_circle
          </span>
          Terima &amp; Posting ke {isPoll ? 'Jejak Pendapat' : 'Tantangan'}
        </button>
      </div>
    </section>
  );
}
