import { getAvatarImage } from '../data/luneaAssets';
import type { AvatarId } from '../types/lunea';
import { ResilientImage } from './ResilientImage';

interface AvatarBadgeProps {
  avatarId: AvatarId;
  alt: string;
  sizeClass?: string;
}

export function AvatarBadge({ avatarId, alt, sizeClass = 'w-10 h-10' }: AvatarBadgeProps) {
  const imgUrl = getAvatarImage(avatarId);

  if (!imgUrl) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${sizeClass} rounded-full bg-accent-container flex items-center justify-center shrink-0`}
      >
        <span
          className="material-symbols-outlined material-symbols-filled text-title-lg text-on-accent-container"
          aria-hidden="true"
        >
          pets
        </span>
      </div>
    );
  }

  return (
    <ResilientImage
      src={imgUrl}
      alt={alt}
      fallbackIcon="pets"
      className={`${sizeClass} rounded-full object-cover shrink-0`}
    />
  );
}
