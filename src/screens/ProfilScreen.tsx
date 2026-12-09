import { useState } from 'react';
import { LUNEA_IMAGES } from '../data/luneaAssets';
import { AvatarBadge } from '../components/AvatarBadge';
import { ResilientImage } from '../components/ResilientImage';
import type { AvatarId, DiaryEntry, ScreenId, UserProfile } from '../types/lunea';

interface ProfilScreenProps {
  user: UserProfile;
  diaries: DiaryEntry[];
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (screen: ScreenId) => void;
  onUpdateProfile: (updates: { displayName: string; bio: string; avatarId: AvatarId }) => Promise<void>;
  onUpdateNotificationPrefs: (daily: boolean, community: boolean) => Promise<void>;
  onGoogleSync: () => Promise<void>;
  onLogout: () => Promise<void>;
}

type ProfileSheet = 'edit' | 'history' | 'account' | 'notifications' | 'faq' | 'about' | null;

const AVATAR_OPTIONS: { id: AvatarId; label: string; img?: string }[] = [
  { id: 'cat', label: 'Kucing Oranye', img: LUNEA_IMAGES.avatarCat },
  { id: 'calico', label: 'Kucing Calico', img: LUNEA_IMAGES.avatarCalico },
  { id: 'paw', label: 'Jejak Kaki' },
  { id: 'milo', label: 'Kucing Persia', img: LUNEA_IMAGES.petMilo },
];

export function ProfilScreen({
  user,
  diaries,
  isDark,
  onToggleTheme,
  onNavigate,
  onUpdateProfile,
  onUpdateNotificationPrefs,
  onGoogleSync,
  onLogout,
}: ProfilScreenProps) {
  const [activeSheet, setActiveSheet] = useState<ProfileSheet>(null);
  const [editName, setEditName] = useState(user.displayName);
  const [editBio, setEditBio] = useState(user.bio);
  const [editAvatar, setEditAvatar] = useState<AvatarId>(user.avatarId);
  const [notifDaily, setNotifDaily] = useState(user.notifDaily !== false);
  const [notifCommunity, setNotifCommunity] = useState(user.notifCommunity !== false);

  const openEdit = () => {
    setEditName(user.displayName);
    setEditBio(user.bio);
    setEditAvatar(user.avatarId);
    setActiveSheet('edit');
  };

  const handleSaveProfile = async () => {
    await onUpdateProfile({
      displayName: editName.trim() || user.displayName,
      bio: editBio.trim() || 'Terus melangkah...',
      avatarId: editAvatar,
    });
    setActiveSheet(null);
  };

  const menuRows: { id: ProfileSheet; icon: string; label: string; onClick?: () => void }[] = [
    { id: 'edit', icon: 'edit_square', label: 'Edit Profil', onClick: openEdit },
    { id: 'history', icon: 'history', label: 'Riwayat Aktivitas' },
    { id: 'account', icon: 'manage_accounts', label: 'Pengaturan Akun' },
    { id: 'notifications', icon: 'notifications', label: 'Notifikasi' },
    { id: 'faq', icon: 'help', label: 'Bantuan & FAQ' },
    { id: 'about', icon: 'info', label: 'Tentang Lunea' },
  ];

  return (
    <div className="w-full flex flex-col">
      {/* Top Header */}
      <header className="flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md">
        <button
          type="button"
          onClick={() => onNavigate('beranda')}
          aria-label="Kembali ke Beranda"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <button
          type="button"
          aria-label="Pengaturan"
          onClick={() => setActiveSheet('account')}
          className="w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-primary dark:text-dark-primary"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            settings
          </span>
        </button>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-4xl w-full mx-auto">
        {/* Profile Identity & Stats */}
        <section className="flex flex-col items-center text-center gap-gutter-sm">
          <div className="w-24 h-24 rounded-full p-1 bg-light-surface-container-lowest dark:bg-dark-surface-container border-2 border-light-primary dark:border-dark-primary shadow-sm">
            <AvatarBadge avatarId={user.avatarId} alt={`Avatar ${user.displayName}`} sizeClass="w-full h-full" />
          </div>
          <div className="flex items-center gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {user.displayName}
            </h1>
            <span className="material-symbols-outlined material-symbols-filled text-title-lg text-accent" aria-hidden="true">
              favorite
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {user.bio}
          </p>

          <div className="grid grid-cols-3 gap-gutter-md w-full max-w-md pt-gutter-sm">
            <div className="flex flex-col items-center">
              <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {user.postsCount + diaries.length}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Postingan
              </span>
            </div>
            <div className="flex flex-col items-center border-x border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {user.followersCount}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Pengikut
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {user.followingCount}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Mengikuti
              </span>
            </div>
          </div>
        </section>

        {/* Profile Menu List */}
        <section
          aria-label="Menu Profil"
          className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant shadow-sm overflow-hidden"
        >
          {menuRows.map((row) => (
            <button
              key={row.label}
              type="button"
              onClick={row.onClick || (() => setActiveSheet(row.id))}
              className="w-full flex items-center justify-between px-gutter-lg py-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors min-h-[56px]"
            >
              <div className="flex items-center gap-gutter-md">
                <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                  {row.icon}
                </span>
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {row.label}
                </span>
              </div>
              <span className="material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="w-full flex items-center justify-between px-gutter-lg py-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors min-h-[56px]"
          >
            <div className="flex items-center gap-gutter-md">
              <span className="material-symbols-outlined material-symbols-filled text-title-lg text-accent" aria-hidden="true">
                workspace_premium
              </span>
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                Admin Dashboard
              </span>
            </div>
            <span className="material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </section>
      </main>

      {/* Modals for Profile Menu Actions */}
      {activeSheet && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {activeSheet === 'edit' && 'Edit Profil'}
                {activeSheet === 'history' && 'Riwayat Aktivitas'}
                {activeSheet === 'account' && 'Pengaturan Akun'}
                {activeSheet === 'notifications' && 'Preferensi Notifikasi'}
                {activeSheet === 'faq' && 'Bantuan & FAQ'}
                {activeSheet === 'about' && 'Tentang Lunea'}
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setActiveSheet(null)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>

            {activeSheet === 'edit' && (
              <div className="flex flex-col gap-gutter-md">
                <div className="grid grid-cols-4 gap-gutter-sm">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setEditAvatar(av.id)}
                      className={`aspect-square rounded-full overflow-hidden p-0.5 flex items-center justify-center ${
                        av.id === 'paw' ? 'bg-accent-container' : 'bg-light-surface-container-low'
                      } ${editAvatar === av.id ? 'border-2 border-light-primary ring-2 ring-light-secondary-container' : 'border border-light-outline-variant'}`}
                    >
                      {av.img ? (
                        <ResilientImage src={av.img} alt={av.label} fallbackIcon="pets" className="w-full h-full object-cover rounded-full" />
                      ) : (
                        <span className="material-symbols-outlined material-symbols-filled text-headline-md text-on-accent-container" aria-hidden="true">pets</span>
                      )}
                    </button>
                  ))}
                </div>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Nama Samaran</span>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Bio Singkat</span>
                  <textarea
                    rows={2}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void handleSaveProfile()}
                  className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                >
                  Simpan Profil
                </button>
              </div>
            )}

            {activeSheet === 'history' && (
              <div className="flex flex-col gap-gutter-sm">
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between">
                  <span className="font-body text-body-md">Poin Kebaikan Terkumpul</span>
                  <span className="font-label text-label-lg text-accent tabular-nums">{user.kindnessPoints} Poin</span>
                </div>
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between">
                  <span className="font-body text-body-md">Catatan Diary Tersimpan</span>
                  <span className="font-label text-label-lg tabular-nums">{diaries.length} Catatan</span>
                </div>
              </div>
            )}

            {activeSheet === 'account' && (
              <div className="flex flex-col gap-gutter-md">
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between">
                  <div>
                    <p className="font-title text-label-lg">Status Sinkronisasi Cloud</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {user.isCloudSynced ? `Terhubung (${user.email || user.username})` : 'Mode sesi lokal'}
                    </p>
                  </div>
                  {!user.isCloudSynced && (
                    <button
                      type="button"
                      onClick={() => void onGoogleSync()}
                      className="px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                    >
                      Hubungkan
                    </button>
                  )}
                </div>

                <label className="flex items-center justify-between py-1 cursor-pointer">
                  <span className="font-body text-body-md">Tampilan Gelap Tenang</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isDark}
                    onClick={onToggleTheme}
                    className={`w-12 h-7 rounded-full relative transition-colors ${isDark ? 'bg-light-primary' : 'bg-light-outline-variant'}`}
                  >
                    <span className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${isDark ? 'right-1' : 'left-1'}`} />
                  </button>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSheet(null);
                    void onLogout();
                  }}
                  className="w-full min-h-[44px] py-gutter-sm rounded-full bg-light-error-container text-light-on-error-container font-label text-label-lg"
                >
                  Keluar dari Akun
                </button>
              </div>
            )}

            {activeSheet === 'notifications' && (
              <div className="flex flex-col gap-gutter-sm">
                <label className="flex items-center justify-between py-2 cursor-pointer">
                  <span className="font-body text-body-md">Pengingat Tantangan Harian</span>
                  <input
                    type="checkbox"
                    checked={notifDaily}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setNotifDaily(next);
                      void onUpdateNotificationPrefs(next, notifCommunity);
                    }}
                    className="rounded-sm text-light-primary"
                  />
                </label>
                <label className="flex items-center justify-between py-2 cursor-pointer">
                  <span className="font-body text-body-md">Aktivitas Siaran &amp; Komunitas</span>
                  <input
                    type="checkbox"
                    checked={notifCommunity}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setNotifCommunity(next);
                      void onUpdateNotificationPrefs(notifDaily, next);
                    }}
                    className="rounded-sm text-light-primary"
                  />
                </label>
              </div>
            )}

            {activeSheet === 'faq' && (
              <div className="flex flex-col gap-gutter-sm text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <p><strong className="text-light-on-surface dark:text-dark-on-surface">Apakah curhat dengan Elora aman?</strong> Ya, percakapanmu bersifat pribadi dan tidak dibagikan ke linimasa publik.</p>
                <p><strong className="text-light-on-surface dark:text-dark-on-surface">Bagaimana cara mendapat Poin Kebaikan?</strong> Berikan komentar suportif pada Tantangan Hari Ini.</p>
              </div>
            )}

            {activeSheet === 'about' && (
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Lunea adalah ruang aman untuk refleksi, dukungan komunitas, terapi suara karaoke &amp; podcast, serta adopsi hewan penuh kasih. You Don&apos;t Have to be OK.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
