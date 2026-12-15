import { useEffect, useMemo, useRef, useState } from 'react';
import { getKaraokeImage, LUNEA_IMAGES } from '../data/luneaAssets';
import { AvatarBadge } from '../components/AvatarBadge';
import { LuneaBrand } from '../components/LuneaBrand';
import {
  PlaylistSearchFilterBar,
  filterPlaylists,
  getPlaylistCounts,
  type PlaylistVisibilityFilter,
} from '../components/PlaylistSearchFilterBar';
import { ProfileCalendarSection } from '../components/ProfileCalendarSection';
import { ResilientImage } from '../components/ResilientImage';
import { formatBirthDateIndo, isBirthdayCelebrationActive } from '../lib/birthdayHelper';
import { getYouTubeThumbnailUrl, parseYouTubeLink } from '../lib/youtube';
import type { EloraFeatureCommandId } from '../types/eloraActions';
import type {
  AvatarId,
  DiaryEntry,
  KaraokePlaylist,
  PersonalScheduleItem,
  ScreenId,
  UserProfile,
} from '../types/lunea';

interface ProfilScreenProps {
  user: UserProfile;
  diaries: DiaryEntry[];
  playlists: KaraokePlaylist[];
  schedules: PersonalScheduleItem[];
  bookmarkedPostsCount: number;
  myPetsCount: number;
  petshopOrdersCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (screen: ScreenId) => void;
  onUpdateProfile: (updates: {
    displayName: string;
    bio: string;
    avatarId: AvatarId;
    email?: string;
    birthDate?: string;
  }) => Promise<void>;
  onReplayBirthdaySplash?: () => void;
  onAddSchedule: (input: Omit<PersonalScheduleItem, 'id' | 'uid' | 'createdAtMs'>) => Promise<void>;
  onToggleScheduleComplete: (scheduleId: string, nextCompleted: boolean) => Promise<void>;
  onToggleScheduleReminder: (scheduleId: string, nextRemind: boolean) => Promise<void>;
  onDeleteSchedule: (scheduleId: string) => Promise<void>;
  onAskEloraAboutSchedule?: (schedule: PersonalScheduleItem) => void;
  onUpdateNotificationPrefs: (daily: boolean, community: boolean) => Promise<void>;
  onAddKaraokePlaylist: (
    name: string,
    songsCountLabel: string,
    options?: { visibility?: 'saya' | 'publik'; youtubeUrl?: string; youtubeVideoId?: string }
  ) => Promise<void>;
  onTogglePlaylistVisibility: (playlistId: string, nextVis: 'saya' | 'publik') => Promise<void>;
  onDeletePlaylist: (playlistId: string) => Promise<void>;
  onOpenKaraokePlaylist: (playlistId: string) => void;
  onUpdateAliases: (aliases: {
    podcastAlias: string;
    karaokeAlias: string;
    postAlias: string;
  }) => Promise<void>;
  onChangePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message: string }>;
  onGoogleSync: () => Promise<void>;
  onLogout: () => Promise<void>;
  onOpenGlobalSettings?: (section?: 'all' | 'bluetooth' | 'gps') => void;
  eloraFeatureCommand?: {
    id: number;
    feature: EloraFeatureCommandId;
    subTab?: string;
  } | null;
}

type ProfileSheet = 'edit' | 'music' | 'history' | 'account' | 'notifications' | 'faq' | 'about' | null;

const AVATAR_OPTIONS: { id: AvatarId; label: string; img?: string }[] = [
  { id: 'cat', label: 'Kucing Oranye', img: LUNEA_IMAGES.avatarCat },
  { id: 'calico', label: 'Kucing Calico', img: LUNEA_IMAGES.avatarCalico },
  { id: 'paw', label: 'Jejak Kaki' },
  { id: 'milo', label: 'Kucing Persia', img: LUNEA_IMAGES.petMilo },
];

export function ProfilScreen({
  user,
  diaries,
  playlists,
  schedules,
  bookmarkedPostsCount,
  myPetsCount,
  petshopOrdersCount,
  isDark,
  onToggleTheme,
  onNavigate,
  onUpdateProfile,
  onReplayBirthdaySplash,
  onAddSchedule,
  onToggleScheduleComplete,
  onToggleScheduleReminder,
  onDeleteSchedule,
  onAskEloraAboutSchedule,
  onUpdateNotificationPrefs,
  onAddKaraokePlaylist,
  onTogglePlaylistVisibility,
  onDeletePlaylist,
  onOpenKaraokePlaylist,
  onUpdateAliases,
  onChangePassword,
  onGoogleSync,
  onLogout,
  onOpenGlobalSettings,
  eloraFeatureCommand,
}: ProfilScreenProps) {
  const [activeSheet, setActiveSheet] = useState<ProfileSheet>(null);
  const lastFeatureCmdIdRef = useRef<number | null>(null);
  const calendarSectionRef = useRef<HTMLDivElement | null>(null);
  const [editName, setEditName] = useState(user.displayName);
  const [editBio, setEditBio] = useState(user.bio);
  const [editEmail, setEditEmail] = useState(user.email || '');
  const [editBirthDate, setEditBirthDate] = useState(user.birthDate || '');
  const [editProfileError, setEditProfileError] = useState<string | null>(null);
  const [editAvatar, setEditAvatar] = useState<AvatarId>(user.avatarId);
  const [notifDaily, setNotifDaily] = useState(user.notifDaily !== false);
  const [notifCommunity, setNotifCommunity] = useState(user.notifCommunity !== false);

  // Account settings: aliases & password
  const [podcastAliasInput, setPodcastAliasInput] = useState(user.podcastAlias || '');
  const [karaokeAliasInput, setKaraokeAliasInput] = useState(user.karaokeAlias || '');
  const [postAliasInput, setPostAliasInput] = useState(user.postAlias || '');
  const [aliasSaving, setAliasSaving] = useState(false);
  const [aliasFeedback, setAliasFeedback] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Music & YouTube playlist manager state
  const [ytLinkInput, setYtLinkInput] = useState('');
  const [musicTitle, setMusicTitle] = useState('');
  const [musicMeta, setMusicMeta] = useState('');
  const [musicVisibility, setMusicVisibility] = useState<'saya' | 'publik'>('saya');
  const [musicSubmitting, setMusicSubmitting] = useState(false);
  const [musicFeedback, setMusicFeedback] = useState<string | null>(null);
  const [playlistSearchQuery, setPlaylistSearchQuery] = useState('');
  const [playlistVisibilityFilter, setPlaylistVisibilityFilter] =
    useState<PlaylistVisibilityFilter>('all');

  const parsedYt = ytLinkInput.trim() ? parseYouTubeLink(ytLinkInput) : null;
  const playlistCounts = useMemo(() => getPlaylistCounts(playlists), [playlists]);
  const filteredPlaylists = useMemo(
    () => filterPlaylists(playlists, playlistSearchQuery, playlistVisibilityFilter),
    [playlists, playlistSearchQuery, playlistVisibilityFilter]
  );
  const hasPlaylistFilter =
    playlistVisibilityFilter !== 'all' || playlistSearchQuery.trim().length > 0;

  const openEdit = () => {
    setEditName(user.displayName);
    setEditBio(user.bio);
    setEditEmail(user.email || '');
    setEditBirthDate(user.birthDate || '');
    setEditProfileError(null);
    setEditAvatar(user.avatarId);
    setActiveSheet('edit');
  };

  const openAccountSettings = () => {
    setPodcastAliasInput(user.podcastAlias || '');
    setKaraokeAliasInput(user.karaokeAlias || '');
    setPostAliasInput(user.postAlias || '');
    setAliasFeedback(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPwFeedback(null);
    setActiveSheet('account');
  };

  useEffect(() => {
    if (!eloraFeatureCommand || eloraFeatureCommand.id === lastFeatureCmdIdRef.current) return;
    lastFeatureCmdIdRef.current = eloraFeatureCommand.id;
    if (eloraFeatureCommand.feature === 'open_profile_account') {
      setPodcastAliasInput(user.podcastAlias || '');
      setKaraokeAliasInput(user.karaokeAlias || '');
      setPostAliasInput(user.postAlias || '');
      setAliasFeedback(null);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwFeedback(null);
      setActiveSheet('account');
    } else if (eloraFeatureCommand.feature === 'open_profile_music') {
      setActiveSheet('music');
    } else if (eloraFeatureCommand.feature === 'open_profile_notifications') {
      setActiveSheet('notifications');
    } else if (eloraFeatureCommand.feature === 'open_profile_calendar') {
      setActiveSheet(null);
      calendarSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [eloraFeatureCommand, user.karaokeAlias, user.podcastAlias, user.postAlias]);

  const handleSaveAliases = async () => {
    setAliasSaving(true);
    setAliasFeedback(null);
    try {
      await onUpdateAliases({
        podcastAlias: podcastAliasInput.trim(),
        karaokeAlias: karaokeAliasInput.trim(),
        postAlias: postAliasInput.trim(),
      });
      setAliasFeedback('Nama samaran khusus berhasil disimpan.');
    } finally {
      setAliasSaving(false);
    }
  };

  const handleSaveNewPassword = async () => {
    if (newPassword.length < 6) {
      setPwFeedback({ ok: false, message: 'Password baru minimal 6 karakter.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwFeedback({ ok: false, message: 'Konfirmasi password baru tidak cocok.' });
      return;
    }
    setPwSaving(true);
    setPwFeedback(null);
    try {
      const res = await onChangePassword(currentPassword, newPassword);
      setPwFeedback(res);
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      }
    } finally {
      setPwSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    const cleanEmail = editEmail.trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEditProfileError('Format alamat email belum valid.');
      return;
    }
    setEditProfileError(null);
    await onUpdateProfile({
      displayName: editName.trim() || user.displayName,
      bio: editBio.trim() || 'Terus melangkah...',
      avatarId: editAvatar,
      email: cleanEmail,
      birthDate: editBirthDate.trim(),
    });
    setActiveSheet(null);
  };

  const handleAddYouTubeMusic = async () => {
    const trimmedUrl = ytLinkInput.trim();
    const parsed = parseYouTubeLink(trimmedUrl);
    if (!parsed) {
      setMusicFeedback('Masukkan tautan YouTube yang valid terlebih dahulu.');
      return;
    }

    const title = musicTitle.trim() || (parsed.kind === 'playlist' ? 'Playlist YouTube Saya' : 'Lagu YouTube Pilihan');
    const label = musicMeta.trim() || (parsed.kind === 'playlist' ? 'Playlist · YouTube' : '1 lagu · YouTube');

    setMusicSubmitting(true);
    setMusicFeedback(null);
    try {
      await onAddKaraokePlaylist(title, label, {
        visibility: musicVisibility,
        youtubeUrl: parsed.canonicalUrl,
        youtubeVideoId: parsed.id,
      });
      setYtLinkInput('');
      setMusicTitle('');
      setMusicMeta('');
      setMusicFeedback(`"${title}" berhasil ditambahkan ke playlist karaoke.`);
    } finally {
      setMusicSubmitting(false);
    }
  };

  const menuRows: { id: ProfileSheet; icon: string; label: string; onClick?: () => void }[] = [
    { id: 'edit', icon: 'edit_square', label: 'Edit Profil', onClick: openEdit },
    { id: 'music', icon: 'library_music', label: 'Manajemen Musik & YouTube' },
    { id: 'history', icon: 'history', label: 'Riwayat Aktivitas' },
    { id: 'account', icon: 'manage_accounts', label: 'Pengaturan Akun', onClick: openAccountSettings },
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
          aria-label="Pengaturan Global Perangkat"
          onClick={() => (onOpenGlobalSettings ? onOpenGlobalSettings('all') : openAccountSettings())}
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

          {(user.email || user.birthDate) && (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              {user.email && <span>{user.email}</span>}
              {user.email && user.birthDate && <span aria-hidden="true">·</span>}
              {user.birthDate && <span>Lahir {formatBirthDateIndo(user.birthDate)}</span>}
            </p>
          )}

          {isBirthdayCelebrationActive(user.birthDate) && onReplayBirthdaySplash && (
            <button
              type="button"
              onClick={onReplayBirthdaySplash}
              className="mt-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-gutter-lg py-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-title-md text-accent" aria-hidden="true">
                cake
              </span>
              <span>Putar Ucapan Ulang Tahun Elora</span>
            </button>
          )}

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

        {/* Kalender Hari Libur Nasional, Hari Besar & Jadwal Pribadi */}
        <div ref={calendarSectionRef}>
          <ProfileCalendarSection
            schedules={schedules}
            birthDate={user.birthDate}
            onAddSchedule={onAddSchedule}
            onToggleScheduleComplete={onToggleScheduleComplete}
            onToggleScheduleReminder={onToggleScheduleReminder}
            onDeleteSchedule={onDeleteSchedule}
            onAskEloraAboutSchedule={onAskEloraAboutSchedule}
          />
        </div>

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

          {onOpenGlobalSettings && (
            <>
              <button
                type="button"
                onClick={() => onOpenGlobalSettings('all')}
                className="w-full flex items-center justify-between px-gutter-lg py-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors min-h-[56px]"
              >
                <div className="flex items-center gap-gutter-md">
                  <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                    tune
                  </span>
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    Pengaturan Global, GPS &amp; Layar
                  </span>
                </div>
                <span className="material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  chevron_right
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenGlobalSettings('bluetooth')}
                className="w-full flex items-center justify-between px-gutter-lg py-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors min-h-[56px]"
              >
                <div className="flex items-center gap-gutter-md">
                  <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                    bluetooth
                  </span>
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    Perangkat Bluetooth
                  </span>
                </div>
                <span className="material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onNavigate('petshop')}
            className="w-full flex items-center justify-between px-gutter-lg py-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors min-h-[56px]"
          >
            <div className="flex items-center gap-gutter-md">
              <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                storefront
              </span>
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                Petshop Lunea
              </span>
            </div>
            <span className="material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
          </button>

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
          <div className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {activeSheet === 'edit' && 'Edit Profil'}
                {activeSheet === 'music' && 'Manajemen Musik Karaoke'}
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
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Email</span>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => {
                      setEditEmail(e.target.value);
                      setEditProfileError(null);
                    }}
                    placeholder="contoh@email.com"
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Tanggal Lahir</span>
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={editBirthDate}
                    onChange={(e) => setEditBirthDate(e.target.value)}
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                  />
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Elora akan menyapamu dengan animasi &amp; lagu ulang tahun di hari spesialmu dan sepanjang bulan lahirmu.
                  </span>
                </label>
                {editProfileError && (
                  <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                    {editProfileError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void handleSaveProfile()}
                  className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                >
                  Simpan Profil
                </button>
              </div>
            )}

            {activeSheet === 'music' && (
              <div className="flex flex-col gap-gutter-md">
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tempel tautan video atau playlist YouTube untuk menambah koleksi lagu yang bisa langsung diputar di Karaoke Room.
                </p>

                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Link YouTube
                    </span>
                    <input
                      type="url"
                      value={ytLinkInput}
                      onChange={(e) => {
                        setYtLinkInput(e.target.value);
                        setMusicFeedback(null);
                      }}
                      placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                      className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </label>

                  {ytLinkInput.trim() && (
                    parsedYt ? (
                      <div className="rounded-md bg-success-container text-on-success-container p-gutter-sm flex items-center gap-gutter-sm">
                        {parsedYt.thumbnailUrl ? (
                          <img
                            src={parsedYt.thumbnailUrl}
                            alt="Pratinjau video YouTube"
                            className="w-16 h-10 rounded-sm object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">playlist_play</span>
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-label text-label-md">
                            {parsedYt.kind === 'playlist' ? 'Playlist YouTube terdeteksi' : 'Video YouTube terdeteksi'}
                          </p>
                          <p className="font-mono text-mono-sm truncate opacity-85">
                            ID: {parsedYt.id}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="font-body text-body-sm text-light-error">
                        Format tautan tidak dikenali. Gunakan tautan dari youtube.com, music.youtube.com, atau youtu.be.
                      </p>
                    )
                  )}

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Judul Lagu / Nama Playlist
                    </span>
                    <input
                      type="text"
                      value={musicTitle}
                      onChange={(e) => setMusicTitle(e.target.value)}
                      placeholder="Contoh: Hati-Hati di Jalan (Karaoke)"
                      className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Artis / Keterangan (Opsional)
                    </span>
                    <input
                      type="text"
                      value={musicMeta}
                      onChange={(e) => setMusicMeta(e.target.value)}
                      placeholder="Contoh: Tulus · Karaoke"
                      className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </label>

                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Visibilitas Playlist
                    </span>
                    <div className="grid grid-cols-2 gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => setMusicVisibility('saya')}
                        className={`min-h-[38px] rounded-full font-label text-label-md transition-colors ${
                          musicVisibility === 'saya'
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant'
                        }`}
                      >
                        Playlist Saya
                      </button>
                      <button
                        type="button"
                        onClick={() => setMusicVisibility('publik')}
                        className={`min-h-[38px] rounded-full font-label text-label-md transition-colors ${
                          musicVisibility === 'publik'
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant'
                        }`}
                      >
                        Bagikan Publik
                      </button>
                    </div>
                  </div>

                  {musicFeedback && (
                    <p className="font-body text-body-sm text-light-primary dark:text-dark-primary">
                      {musicFeedback}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={musicSubmitting || !parsedYt}
                    onClick={() => void handleAddYouTubeMusic()}
                    className="w-full min-h-[44px] py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50"
                  >
                    {musicSubmitting ? 'Menyimpan...' : 'Tambah ke Playlist Karaoke'}
                  </button>
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Daftar Playlist Musik
                    </h3>
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {filteredPlaylists.length} item
                    </span>
                  </div>

                  <PlaylistSearchFilterBar
                    compact
                    searchQuery={playlistSearchQuery}
                    onSearchChange={setPlaylistSearchQuery}
                    visibilityFilter={playlistVisibilityFilter}
                    onVisibilityChange={setPlaylistVisibilityFilter}
                    counts={playlistCounts}
                    placeholder="Cari playlist pribadi atau publik..."
                    ariaLabel="Cari daftar playlist pribadi dan publik"
                  />

                  {filteredPlaylists.length === 0 ? (
                    <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col items-center gap-gutter-xs text-center">
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {hasPlaylistFilter
                          ? 'Tidak ada playlist musik yang cocok dengan pencarianmu.'
                          : 'Belum ada playlist musik. Tambahkan tautan YouTube pertamamu di atas.'}
                      </p>
                      {hasPlaylistFilter && (
                        <button
                          type="button"
                          onClick={() => {
                            setPlaylistSearchQuery('');
                            setPlaylistVisibilityFilter('all');
                          }}
                          className="min-h-[38px] px-gutter-md py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"
                        >
                          Reset Filter
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-gutter-xs">
                      {filteredPlaylists.map((pl) => {
                        const isMine = pl.ownerId === user.uid || pl.ownerId === 'me';
                        const ytThumb = getYouTubeThumbnailUrl(pl.youtubeVideoId, pl.youtubeUrl);
                        return (
                          <div
                            key={pl.id}
                            className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex items-center justify-between gap-gutter-sm"
                          >
                            <div className="flex items-center gap-gutter-sm min-w-0">
                              <ResilientImage
                                src={ytThumb || getKaraokeImage(pl.imageKey)}
                                alt={pl.name}
                                fallbackIcon="music_note"
                                className="w-11 h-11 rounded-md object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                                  {pl.name}
                                </p>
                                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                  {pl.visibility === 'publik' ? 'Publik' : 'Pribadi'}
                                  {pl.visibility === 'publik' && pl.ownerLabel ? ` · Oleh ${pl.ownerLabel}` : ''}
                                  {pl.youtubeVideoId ? ' · YouTube' : ''} · {pl.songsCountLabel}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                aria-label={`Putar ${pl.name} di Karaoke`}
                                onClick={() => {
                                  setActiveSheet(null);
                                  onOpenKaraokePlaylist(pl.id);
                                }}
                                className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center"
                              >
                                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                  play_arrow
                                </span>
                              </button>
                              {isMine && (
                                <>
                                  <button
                                    type="button"
                                    aria-label={pl.visibility === 'publik' ? 'Jadikan pribadi' : 'Bagikan publik'}
                                    onClick={() =>
                                      void onTogglePlaylistVisibility(
                                        pl.id,
                                        pl.visibility === 'publik' ? 'saya' : 'publik'
                                      )
                                    }
                                    className="w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-lowest flex items-center justify-center"
                                  >
                                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                      {pl.visibility === 'publik' ? 'public' : 'lock'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Hapus ${pl.name}`}
                                    onClick={() => void onDeletePlaylist(pl.id)}
                                    className="w-8 h-8 rounded-full text-light-error hover:bg-light-error-container/40 flex items-center justify-center"
                                  >
                                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                      delete
                                    </span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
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
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between">
                  <span className="font-body text-body-md">Curhatan Tersimpan</span>
                  <span className="font-label text-label-lg tabular-nums">{bookmarkedPostsCount} Postingan</span>
                </div>
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between">
                  <span className="font-body text-body-md">Tawaran Adopsi Hewan</span>
                  <span className="font-label text-label-lg tabular-nums">{myPetsCount} Hewan</span>
                </div>
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between">
                  <span className="font-body text-body-md">Pesanan Petshop</span>
                  <span className="font-label text-label-lg tabular-nums">{petshopOrdersCount} Pesanan</span>
                </div>
              </div>
            )}

            {activeSheet === 'account' && (
              <div className="flex flex-col gap-gutter-md">
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between">
                  <div>
                    <p className="font-title text-label-lg">Status Sinkronisasi Cloud</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {user.isCloudSynced ? `Terhubung (${user.email || user.username})` : `Akun lokal (@${user.username})`}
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

                {/* Specialized Aliases per Feature */}
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <div>
                    <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      Nama Samaran Khusus per Fitur
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Atur nama samaran berbeda untuk tampil nyaman di tiap ruang Lunea.
                    </p>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Nama Samaran Podcast
                    </span>
                    <input
                      type="text"
                      maxLength={40}
                      value={podcastAliasInput}
                      onChange={(e) => {
                        setPodcastAliasInput(e.target.value);
                        setAliasFeedback(null);
                      }}
                      placeholder={`Default: ${user.displayName}`}
                      className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Nama Samaran Karaoke (Publik)
                    </span>
                    <input
                      type="text"
                      maxLength={40}
                      value={karaokeAliasInput}
                      onChange={(e) => {
                        setKaraokeAliasInput(e.target.value);
                        setAliasFeedback(null);
                      }}
                      placeholder={`Default: ${user.displayName}`}
                      className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Nama Samaran Posting Curhat
                    </span>
                    <input
                      type="text"
                      maxLength={40}
                      value={postAliasInput}
                      onChange={(e) => {
                        setPostAliasInput(e.target.value);
                        setAliasFeedback(null);
                      }}
                      placeholder="Default: Anonim"
                      className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </label>

                  {aliasFeedback && (
                    <p className="font-body text-body-sm text-light-primary dark:text-dark-primary">
                      {aliasFeedback}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={aliasSaving}
                    onClick={() => void handleSaveAliases()}
                    className="w-full min-h-[40px] py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50"
                  >
                    {aliasSaving ? 'Menyimpan...' : 'Simpan Nama Samaran'}
                  </button>
                </div>

                {/* Change Password Card */}
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <div>
                    <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      Ganti Password Baru
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Perbarui password untuk menjaga keamanan akses akunmu.
                    </p>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Password Saat Ini (jika sudah ada)
                    </span>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        setPwFeedback(null);
                      }}
                      placeholder="Masukkan password lama"
                      className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Password Baru
                    </span>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setPwFeedback(null);
                      }}
                      placeholder="Minimal 6 karakter"
                      className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Konfirmasi Password Baru
                    </span>
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => {
                        setConfirmNewPassword(e.target.value);
                        setPwFeedback(null);
                      }}
                      placeholder="Ulangi password baru"
                      className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </label>

                  {pwFeedback && (
                    <p
                      className={`font-body text-body-sm ${
                        pwFeedback.ok
                          ? 'text-light-primary dark:text-dark-primary'
                          : 'text-light-error dark:text-dark-error'
                      }`}
                    >
                      {pwFeedback.message}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={pwSaving || !newPassword}
                    onClick={() => void handleSaveNewPassword()}
                    className="w-full min-h-[40px] py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-50"
                  >
                    {pwSaving ? 'Memperbarui...' : 'Simpan Password Baru'}
                  </button>
                </div>

                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between gap-gutter-sm">
                  <div>
                    <p className="font-title text-label-lg">Manajemen Musik &amp; YouTube</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Tambah link YouTube ke playlist karaoke
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSheet('music')}
                    className="px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md shrink-0"
                  >
                    Kelola
                  </button>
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
              <div className="flex flex-col items-center gap-gutter-md text-center">
                <LuneaBrand
                  variant="crest"
                  onHeartClick={() => {
                    setActiveSheet(null);
                    onNavigate('peta');
                  }}
                />
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Lunea adalah ruang aman untuk refleksi, dukungan komunitas, terapi suara karaoke &amp; podcast, serta adopsi hewan penuh kasih. You Don&apos;t Have to be OK.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
