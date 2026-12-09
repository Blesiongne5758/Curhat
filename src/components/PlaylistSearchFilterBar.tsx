import type { KaraokePlaylist } from '../types/lunea';

export type PlaylistVisibilityFilter = 'all' | 'saya' | 'publik';

export function filterPlaylists(
  playlists: KaraokePlaylist[],
  searchQuery: string,
  visibilityFilter: PlaylistVisibilityFilter
): KaraokePlaylist[] {
  const normalized = searchQuery.trim().toLowerCase();
  return playlists.filter((pl) => {
    if (visibilityFilter !== 'all' && pl.visibility !== visibilityFilter) {
      return false;
    }
    if (!normalized) return true;
    const visText = pl.visibility === 'publik' ? 'publik komunitas public' : 'pribadi saya private';
    const sourceText = pl.youtubeVideoId ? 'youtube yt video' : 'musik lunea';
    const haystack = `${pl.name} ${pl.songsCountLabel} ${pl.ownerLabel || ''} ${visText} ${sourceText}`.toLowerCase();
    return haystack.includes(normalized);
  });
}

export function getPlaylistCounts(playlists: KaraokePlaylist[]): {
  all: number;
  saya: number;
  publik: number;
} {
  let saya = 0;
  let publik = 0;
  for (const pl of playlists) {
    if (pl.visibility === 'publik') publik += 1;
    else saya += 1;
  }
  return { all: playlists.length, saya, publik };
}

interface PlaylistSearchFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  visibilityFilter: PlaylistVisibilityFilter;
  onVisibilityChange: (value: PlaylistVisibilityFilter) => void;
  counts?: { all: number; saya: number; publik: number };
  placeholder?: string;
  ariaLabel?: string;
  compact?: boolean;
}

export function PlaylistSearchFilterBar({
  searchQuery,
  onSearchChange,
  visibilityFilter,
  onVisibilityChange,
  counts,
  placeholder = 'Cari playlist musik, lagu, atau kreator...',
  ariaLabel = 'Filter pencarian playlist musik',
  compact = false,
}: PlaylistSearchFilterBarProps) {
  const tabs: { id: PlaylistVisibilityFilter; label: string; count?: number }[] = [
    { id: 'all', label: 'Semua', count: counts?.all },
    { id: 'saya', label: 'Playlist Pribadi', count: counts?.saya },
    { id: 'publik', label: 'Playlist Publik', count: counts?.publik },
  ];

  return (
    <div className="flex flex-col gap-gutter-xs" aria-label={ariaLabel}>
      <div className="relative">
        <span
          className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        >
          search
        </span>
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className={`w-full ${
            compact ? 'min-h-[40px]' : 'min-h-[44px]'
          } rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-10 py-1.5 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none`}
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Hapus pencarian playlist"
            onClick={() => onSearchChange('')}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="Filter visibilitas playlist musik"
        className="flex flex-wrap items-center gap-gutter-xs"
      >
        {tabs.map((tab) => {
          const isActive = visibilityFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onVisibilityChange(tab.id)}
              className={`min-h-[40px] px-gutter-md py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab.label}
              {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
