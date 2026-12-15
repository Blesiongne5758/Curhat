import type { ScreenId, UserProfile } from '../types/lunea';
import { AvatarBadge } from './AvatarBadge';
import { LuneaBrand } from './LuneaBrand';

interface DesktopSidebarProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  user: UserProfile;
  isDark: boolean;
  onToggleTheme: () => void;
}

const PRIMARY_LINKS: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'beranda', label: 'Beranda', icon: 'home' },
  { id: 'elora', label: 'Elora AI Care', icon: 'smart_toy' },
  { id: 'diary', label: 'Diary Pribadi', icon: 'menu_book' },
  { id: 'tantangan', label: 'Tantangan & Poling', icon: 'emoji_events' },
  { id: 'karaoke', label: 'Karaoke Room', icon: 'mic' },
  { id: 'podcast', label: 'Podcast & Siaran', icon: 'podcasts' },
  { id: 'pets', label: 'Pets Adoption', icon: 'pets' },
  { id: 'petshop', label: 'Petshop', icon: 'storefront' },
  { id: 'profil', label: 'Profil', icon: 'person' },
];

export function DesktopSidebar({
  currentScreen,
  onNavigate,
  user,
  isDark,
  onToggleTheme,
}: DesktopSidebarProps) {
  return (
    <aside className="relative z-10 hidden md:flex md:flex-col md:w-64 lg:w-72 shrink-0 border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-low/90 backdrop-blur-sm min-h-screen sticky top-0 h-screen justify-between p-gutter-lg">
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex items-center px-gutter-sm py-gutter-xs text-left">
          <LuneaBrand
            size="md"
            showTagline
            onHeartClick={() => onNavigate('peta')}
            onWordmarkClick={() => onNavigate('beranda')}
          />
        </div>

        <nav aria-label="Navigasi Desktop" className="flex flex-col gap-1">
          {PRIMARY_LINKS.map((item) => {
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-lg text-left transition-colors duration-state-change min-h-[44px] ${
                  isActive
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${isActive ? 'material-symbols-filled' : ''}`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span className="font-label text-label-lg whitespace-nowrap truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="my-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant" />

          {(user.role === 'admin' || Boolean(user.staffRole)) && (
            <button
              type="button"
              onClick={() => onNavigate('vendor')}
              className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-lg text-left transition-colors duration-state-change min-h-[44px] ${
                currentScreen === 'vendor'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
              }`}
            >
              <span
                className={`material-symbols-outlined text-title-lg ${currentScreen === 'vendor' ? 'material-symbols-filled' : ''}`}
                aria-hidden="true"
              >
                qr_code_scanner
              </span>
              <span className="font-label text-label-lg whitespace-nowrap truncate">
                {user.staffRole === 'marketing'
                  ? 'Portal Marketing'
                  : user.staffRole === 'keuangan'
                  ? 'Portal Keuangan'
                  : 'Portal Vendor & Kasir'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-lg text-left transition-colors duration-state-change min-h-[44px] ${
              currentScreen === 'admin'
                ? 'bg-accent text-on-accent shadow-sm'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
            }`}
          >
            <span
              className={`material-symbols-outlined text-title-lg ${currentScreen === 'admin' ? 'material-symbols-filled' : ''}`}
              aria-hidden="true"
            >
              workspace_premium
            </span>
            <span className="font-label text-label-lg whitespace-nowrap truncate">Admin Dashboard</span>
          </button>
        </nav>
      </div>

      <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex items-center justify-between px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors min-h-[44px]"
        >
          <span className="flex items-center gap-gutter-sm font-label text-label-md">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
            {isDark ? 'Mode Terang' : 'Mode Tenang Gelap'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profil')}
          className="flex items-center gap-gutter-sm p-gutter-sm rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors text-left"
        >
          <AvatarBadge avatarId={user.avatarId} alt={user.displayName} sizeClass="w-10 h-10" />
          <div className="min-w-0 flex-1">
            <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
              {user.displayName}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate tabular-nums">
              {user.kindnessPoints} Poin kebaikan
            </p>
          </div>
        </button>
      </div>
    </aside>
  );
}
