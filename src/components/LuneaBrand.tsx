import { LUNEA_IMAGES } from '../data/luneaAssets';
import { ResilientImage } from './ResilientImage';

interface LuneaBrandProps {
  variant?: 'inline' | 'crest';
  size?: 'sm' | 'md';
  showTagline?: boolean;
  className?: string;
  onHeartClick?: () => void;
  onWordmarkClick?: () => void;
}

function TinyOutlineHeart({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 20.5C12 20.5 4.2 14.8 4.2 9.2C4.2 6.4 6.3 4.5 8.8 4.5C10.5 4.5 11.5 5.4 12 6.6C12.5 5.4 13.5 4.5 15.2 4.5C17.7 4.5 19.8 6.4 19.8 9.2C19.8 14.8 12 20.5 12 20.5Z" />
    </svg>
  );
}

export function LuneaBrand({
  variant = 'inline',
  size = 'md',
  showTagline = false,
  className = '',
  onHeartClick,
  onWordmarkClick,
}: LuneaBrandProps) {
  if (variant === 'crest') {
    const crestCard = (
      <div className="w-52 sm:w-56 rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-[#F3F2EA]">
        <ResilientImage
          src={LUNEA_IMAGES.luneaCrest}
          alt="Logo Hati Duri & Rajutan Lunea — You Don't Have to be OK."
          fallbackIcon="favorite"
          fallbackLabel="Lunea"
          loading="eager"
          className="w-full h-auto object-cover"
        />
      </div>
    );

    if (onHeartClick) {
      return (
        <button
          type="button"
          onClick={onHeartClick}
          title="Ketuk Logo Hati Lunea untuk membuka Peta Open-Source & Navigasi"
          aria-label="Buka Peta Hati Lunea dan Navigasi Berkendara"
          className={`inline-flex flex-col items-center justify-center select-none rounded-xl transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${className}`}
        >
          {crestCard}
        </button>
      );
    }

    return (
      <div
        className={`inline-flex flex-col items-center justify-center select-none ${className}`}
      >
        {crestCard}
      </div>
    );
  }

  const badgeSize = size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';
  const titleSize = size === 'sm' ? 'text-[22px]' : 'text-[26px]';
  const heartSize = size === 'sm' ? 'w-3.5 h-3.5 -mt-2' : 'w-4 h-4 -mt-2.5';

  const heartImage = (
    <ResilientImage
      src={LUNEA_IMAGES.luneaLogo}
      alt="Logo Hati Lunea"
      fallbackIcon="favorite"
      loading="eager"
      className={`${badgeSize} shrink-0 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shadow-2xs bg-[#EEF2E9]`}
    />
  );

  const wordmarkBody = (
    <div className="flex flex-col min-w-0 text-left">
      <span className="inline-flex items-start gap-0.5 text-[#516638] dark:text-dark-primary">
        <span
          className={`font-brand-script ${titleSize} leading-none tracking-[-0.01em] whitespace-nowrap drop-shadow-[0_1px_0_rgba(255,255,255,0.6)] dark:drop-shadow-none`}
        >
          Lunea
        </span>
        <TinyOutlineHeart
          className={`${heartSize} shrink-0 rotate-[12deg] text-[#516638] dark:text-dark-primary`}
        />
      </span>
      {showTagline && (
        <span className="mt-0.5 font-hand text-[14px] leading-none font-semibold text-[#4E6137] dark:text-dark-secondary whitespace-nowrap">
          You Don&apos;t Have to be OK.
        </span>
      )}
    </div>
  );

  return (
    <div className={`inline-flex items-center gap-gutter-sm ${className}`}>
      {onHeartClick ? (
        <button
          type="button"
          onClick={onHeartClick}
          title="Ketuk Logo Hati Lunea untuk membuka Peta & Navigasi"
          aria-label="Buka Peta Hati Lunea dan Navigasi Berkendara"
          className="shrink-0 rounded-full transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
        >
          {heartImage}
        </button>
      ) : (
        heartImage
      )}

      {onWordmarkClick ? (
        <button
          type="button"
          onClick={onWordmarkClick}
          className="min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
        >
          {wordmarkBody}
        </button>
      ) : (
        wordmarkBody
      )}
    </div>
  );
}
