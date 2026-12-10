import type { ScreenId } from '../types/lunea';

interface BottomNavProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

const NAV_ITEMS: { id: ScreenId; label: string; icon: string; matchScreens: ScreenId[] }[] = [
  { id: 'beranda', label: 'Beranda', icon: 'home', matchScreens: ['beranda', 'tantangan', 'podcast', 'elora', 'petshop'] },
  { id: 'diary', label: 'Diary', icon: 'menu_book', matchScreens: ['diary'] },
  { id: 'karaoke', label: 'Karaoke', icon: 'mic', matchScreens: ['karaoke'] },
  { id: 'pets', label: 'Pets', icon: 'pets', matchScreens: ['pets'] },
  { id: 'profil', label: 'Profil', icon: 'person', matchScreens: ['profil', 'admin'] },
];

export function BottomNav({ currentScreen, onNavigate }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi Utama"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-sm"
    >
      <div className="grid grid-cols-5 items-center">
        {NAV_ITEMS.map((item) => {
          const isActive = item.matchScreens.includes(currentScreen);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-gutter-xs min-h-[44px] transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary'
              }`}
            >
              <span
                className={`material-symbols-outlined text-headline-md ${isActive ? 'material-symbols-filled' : ''}`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="font-label text-label-md whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
