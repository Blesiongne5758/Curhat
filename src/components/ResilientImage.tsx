import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackSrc?: string;
  fallbackIcon?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackSrc,
  fallbackIcon = 'image',
  fallbackLabel,
  loading = 'lazy',
  fetchPriority = 'auto',
}: ResilientImageProps) {
  const [failedStage, setFailedStage] = useState<{
    src: string;
    usedFallback: boolean;
  } | null>(null);

  const primaryFailed = failedStage?.src === src;
  const activeSrc = primaryFailed && fallbackSrc ? fallbackSrc : src;
  const failed =
    !activeSrc || (primaryFailed && (!fallbackSrc || failedStage?.usedFallback));

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-light-secondary-container via-light-surface-container-low to-accent-container/40 dark:from-dark-secondary-container dark:via-dark-surface-container dark:to-dark-surface-container-high text-light-primary dark:text-dark-primary ${className}`}
      >
        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
          {fallbackIcon}
        </span>
        {fallbackLabel && (
          <span className="font-label text-label-sm px-2 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      draggable={false}
      data-protected-media="true"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onError={() => {
        if (!primaryFailed && fallbackSrc && fallbackSrc !== src) {
          setFailedStage({ src, usedFallback: false });
        } else {
          setFailedStage({ src, usedFallback: true });
        }
      }}
      className={`select-none pointer-events-none ${className}`}
    />
  );
}
