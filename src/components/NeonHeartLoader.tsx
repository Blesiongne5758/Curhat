import { useId } from 'react';

interface NeonHeartLoaderProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  label?: string;
  sublabel?: string;
  fullScreen?: boolean;
  overlay?: boolean;
  className?: string;
}

const HEART_PATH =
  'M 60 97 C 55 93 20 70 20 44 C 20 29 31.5 19 44.5 19 C 52.5 19 57.5 23.5 60 29 C 62.5 23.5 67.5 19 75.5 19 C 88.5 19 100 29 100 44 C 100 70 65 93 60 97 Z';

const SIZE_MAP: Record<NonNullable<NeonHeartLoaderProps['size']>, number> = {
  xs: 22,
  sm: 32,
  md: 76,
  lg: 112,
};

export function NeonHeartLoader({
  size = 'md',
  label,
  sublabel,
  fullScreen = false,
  overlay = false,
  className = '',
}: NeonHeartLoaderProps) {
  const uid = useId().replace(/:/g, '');
  const px = SIZE_MAP[size];
  const isCompact = size === 'xs' || size === 'sm';

  const pinkGradId = `neon-pink-${uid}`;
  const cyanGradId = `neon-cyan-${uid}`;
  const coreGradId = `neon-core-${uid}`;
  const glowFilterId = `neon-glow-${uid}`;

  const loaderGraphic = (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${
        isCompact ? '' : 'p-2'
      }`}
      style={{ width: px, height: px }}
    >
      {/* Soft dark radial stage behind medium/large loader so neon glow pops in both Light & Dark mode */}
      {!isCompact && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-radial from-[#1a0b2e]/90 via-[#120822]/75 to-transparent dark:from-[#1f0d38]/85 dark:via-[#120722]/65 dark:to-transparent blur-sm"
        />
      )}

      {/* Ambient pulsing neon halo */}
      {!isCompact && (
        <span
          aria-hidden="true"
          className="lunea-neon-heart-beat absolute inset-1 rounded-full bg-gradient-to-tr from-[#ff2e93]/30 via-[#a855f7]/25 to-[#22d3ee]/30 blur-md pointer-events-none"
        />
      )}

      {/* Rotating outer neon orbital arcs around the heart silhouette */}
      {!isCompact && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="lunea-neon-orbit absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke={`url(#${cyanGradId})`}
            strokeWidth="1.6"
            strokeDasharray="48 90 22 180"
            strokeLinecap="round"
            opacity="0.85"
          />
          <circle cx="60" cy="6" r="3" fill="#38bdf8" />
          <circle cx="60" cy="114" r="2.6" fill="#ff3b9a" />
        </svg>
      )}

      {!isCompact && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="lunea-neon-orbit-reverse absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <circle
            cx="60"
            cy="60"
            r="49"
            fill="none"
            stroke={`url(#${pinkGradId})`}
            strokeWidth="1.2"
            strokeDasharray="28 110 18 150"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      )}

      {/* Central Heart Silhouette + Neon Chasing Perimeter Glow */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="relative z-10 w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={pinkGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff2e93" />
            <stop offset="55%" stopColor="#d946ef" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>

          <linearGradient id={cyanGradId} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="50%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#c084fc" />
          </linearGradient>

          <radialGradient id={coreGradId} cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.88" />
            <stop offset="65%" stopColor="#1e1035" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0f071f" stopOpacity="0.98" />
          </radialGradient>

          <filter id={glowFilterId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation={isCompact ? '1.6' : '2.8'} result="blur1" />
            <feGaussianBlur stdDeviation={isCompact ? '3' : '5.5'} result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g className="lunea-neon-heart-beat">
          {/* Dark contrasting heart silhouette */}
          <path
            d={HEART_PATH}
            fill={`url(#${coreGradId})`}
            stroke="rgba(255, 46, 147, 0.28)"
            strokeWidth={isCompact ? '3' : '2.2'}
            strokeLinejoin="round"
          />

          {/* Primary neon magenta-violet arc circling the heart silhouette */}
          <path
            d={HEART_PATH}
            pathLength={100}
            fill="none"
            stroke={`url(#${pinkGradId})`}
            strokeWidth={isCompact ? '5.5' : '4.2'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="34 66"
            filter={`url(#${glowFilterId})`}
            className="lunea-neon-trace"
          />

          {/* Counter electric-cyan neon arc circling the opposite side of the heart */}
          <path
            d={HEART_PATH}
            pathLength={100}
            fill="none"
            stroke={`url(#${cyanGradId})`}
            strokeWidth={isCompact ? '5' : '3.8'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="24 76"
            filter={`url(#${glowFilterId})`}
            className="lunea-neon-trace-offset"
          />

          {/* White-hot neon inner filament for authentic neon tube look */}
          <path
            d={HEART_PATH}
            pathLength={100}
            fill="none"
            stroke="#fff5fb"
            strokeWidth={isCompact ? '1.8' : '1.4'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="12 88"
            className="lunea-neon-trace"
            opacity="0.95"
          />
          <path
            d={HEART_PATH}
            pathLength={100}
            fill="none"
            stroke="#e0faff"
            strokeWidth={isCompact ? '1.5' : '1.2'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="8 92"
            className="lunea-neon-trace-offset"
            opacity="0.9"
          />
        </g>
      </svg>
    </div>
  );

  if (fullScreen || overlay) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label || 'Memuat halaman Lunea...'}
        className={`${
          overlay
            ? 'fixed inset-0 z-50 bg-light-surface/80 dark:bg-dark-surface/85 backdrop-blur-sm'
            : 'w-full min-h-[60vh]'
        } flex flex-col items-center justify-center gap-gutter-md px-gutter-lg py-gutter-xl ${className}`}
      >
        {loaderGraphic}
        {(label || sublabel) && (
          <div className="flex flex-col items-center gap-1 text-center max-w-xs">
            {label && (
              <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {label}
              </p>
            )}
            {sublabel && (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {sublabel}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label || 'Memuat...'}
      className={`inline-flex items-center justify-center gap-gutter-sm ${className}`}
    >
      {loaderGraphic}
      {label && (
        <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
          {label}
        </span>
      )}
    </div>
  );
}
