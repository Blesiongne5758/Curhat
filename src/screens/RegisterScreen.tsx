import { useState } from 'react';
import { NeonHeartLoader } from '../components/NeonHeartLoader';
import { ResilientImage } from '../components/ResilientImage';
import { LUNEA_IMAGES } from '../data/luneaAssets';
import type { AvatarId, ScreenId } from '../types/lunea';

interface RegisterScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onCompleteRegistration: (data: {
    username: string;
    password: string;
    displayName: string;
    email?: string;
    birthDate?: string;
    avatarId: AvatarId;
    syncGoogle: boolean;
  }) => Promise<void>;
  authLoading: boolean;
  authError: string | null;
}

const AVATAR_CHOICES: { id: AvatarId; label: string; img?: string }[] = [
  { id: 'cat', label: 'Pilih avatar kucing oranye', img: LUNEA_IMAGES.avatarCat },
  { id: 'calico', label: 'Pilih avatar kucing belang', img: LUNEA_IMAGES.avatarCalico },
  { id: 'paw', label: 'Pilih avatar jejak kaki' },
  { id: 'milo', label: 'Pilih avatar kucing persia', img: LUNEA_IMAGES.petMilo },
];

export function RegisterScreen({
  onNavigate,
  onCompleteRegistration,
  authLoading,
  authError,
}: RegisterScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarId>('cat');
  const [agreed, setAgreed] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoModal, setInfoModal] = useState<'terms' | 'privacy' | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  const handleSubmit = async (syncGoogle: boolean) => {
    const cleanUser = username.trim();
    const cleanDisplay = displayName.trim() || cleanUser || 'Dreamer';
    const cleanEmail = email.trim();
    const cleanBirthDate = birthDate.trim();

    if (!syncGoogle) {
      if (cleanUser.length < 2) {
        setFormError('Username minimal 2 karakter.');
        return;
      }
      if (password && password.length < 4) {
        setFormError('Password minimal 4 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setFormError('Konfirmasi password tidak cocok.');
        return;
      }
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Format alamat email belum valid.');
      return;
    }
    if (!agreed) {
      setFormError('Mohon setujui Syarat & Ketentuan terlebih dahulu.');
      return;
    }

    setFormError(null);
    await onCompleteRegistration({
      username: cleanUser || 'dreamer_lunea',
      password,
      displayName: cleanDisplay,
      email: cleanEmail || undefined,
      birthDate: cleanBirthDate || undefined,
      avatarId: selectedAvatar,
      syncGoogle,
    });
  };

  return (
    <div
      className="w-full min-h-screen bg-light-surface dark:bg-dark-surface flex flex-col px-gutter-lg py-gutter-lg gap-gutter-lg bg-cover bg-center"
      style={{ backgroundImage: `url('${LUNEA_IMAGES.bgGingham}')` }}
    >
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col gap-gutter-lg md:my-auto md:rounded-xl md:bg-light-surface/95 dark:md:bg-dark-surface/95 md:p-gutter-xl md:border md:border-light-outline-variant dark:md:border-dark-outline-variant md:shadow-md">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={() => onNavigate('welcome')}
            aria-label="Kembali ke Welcome"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Daftar Akun
          </h1>
          <div className="w-11" />
        </header>

        <main className="flex-1 flex flex-col gap-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center text-pretty">
            Buat akun untuk memulai perjalanan menemukan versi dirimu yang lebih tenang.
          </p>

          <form
            className="flex flex-col gap-gutter-md"
            onSubmit={(e) => {
              e.preventDefault();
              void handleSubmit(false);
            }}
          >
            {/* Username */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="sr-only">Username</span>
              <div className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
                <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg" aria-hidden="true">
                  person
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username (contoh: lunae123)"
                  className="w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
                />
              </div>
            </label>

            {/* Password */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="sr-only">Password</span>
              <div className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
                <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg" aria-hidden="true">
                  lock
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
                />
              </div>
            </label>

            {/* Confirm Password */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="sr-only">Konfirmasi Password</span>
              <div className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
                <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg" aria-hidden="true">
                  lock_reset
                </span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Konfirmasi Password"
                  className="w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
                />
              </div>
            </label>

            {/* Nama Samaran */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="sr-only">Nama Samaran</span>
              <div className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
                <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg" aria-hidden="true">
                  badge
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nama Samaran (contoh: Dreamer)"
                  className="w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
                />
              </div>
            </label>

            {/* Email */}
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="sr-only">Alamat Email</span>
              <div className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
                <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg" aria-hidden="true">
                  mail
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email (opsional, contoh: kamu@email.com)"
                  className="w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
                />
              </div>
            </label>

            {/* Tanggal Lahir */}
            <label className="flex flex-col gap-1 w-full">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant px-1">
                Tanggal Lahir (untuk ucapan spesial Elora)
              </span>
              <div className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
                <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg" aria-hidden="true">
                  cake
                </span>
                <input
                  type="date"
                  max={todayIso}
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface focus:ring-0 focus:outline-none"
                />
              </div>
            </label>

            {/* Avatar Picker */}
            <section className="flex flex-col items-center gap-gutter-md pt-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Pilih Avatar
              </h2>
              <div className="grid grid-cols-4 gap-gutter-md w-full max-w-xs">
                {AVATAR_CHOICES.map((av) => {
                  const isSelected = selectedAvatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      aria-label={av.label}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedAvatar(av.id)}
                      className={`aspect-square rounded-full overflow-hidden p-0.5 transition-all ${
                        av.id === 'paw' ? 'bg-accent-container flex items-center justify-center' : 'bg-light-surface-container-lowest dark:bg-dark-surface-container'
                      } ${
                        isSelected
                          ? 'border-2 border-light-primary dark:border-dark-primary ring-2 ring-light-secondary-container'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary'
                      }`}
                    >
                      {av.img ? (
                        <ResilientImage
                          src={av.img}
                          alt={av.label}
                          fallbackIcon="pets"
                          className="w-full h-full object-cover rounded-full"
                        />
                      ) : (
                        <span
                          className="material-symbols-outlined material-symbols-filled text-headline-md text-on-accent-container"
                          aria-hidden="true"
                        >
                          pets
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Terms Checkbox */}
            <label className="flex items-start gap-gutter-sm pt-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Saya setuju dengan{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setInfoModal('terms');
                  }}
                  className="text-light-primary dark:text-dark-primary font-medium underline"
                >
                  Syarat &amp; Ketentuan
                </button>{' '}
                dan{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setInfoModal('privacy');
                  }}
                  className="text-light-primary dark:text-dark-primary font-medium underline"
                >
                  Kebijakan Privasi
                </button>
              </span>
            </label>

            {(formError || authError) && (
              <p className="font-body text-body-sm text-light-error dark:text-dark-error text-center">
                {formError || authError}
              </p>
            )}

            {/* Submit Buttons */}
            <div className="pt-gutter-sm flex flex-col gap-gutter-sm">
              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-state-change ease-state-change disabled:opacity-60"
              >
                <span className="font-label text-label-lg">Daftar Sekarang</span>
              </button>

              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleSubmit(true)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change disabled:opacity-60"
              >
                {authLoading ? (
                  <NeonHeartLoader size="xs" />
                ) : (
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    cloud_sync
                  </span>
                )}
                <span className="font-label text-label-md">
                  {authLoading ? 'Menyimpan...' : 'Daftar & Sinkron dengan Google'}
                </span>
              </button>
            </div>
          </form>
        </main>
      </div>

      {/* Terms / Privacy Info Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {infoModal === 'terms' ? 'Syarat & Ketentuan' : 'Kebijakan Privasi'}
              </h2>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {infoModal === 'terms'
                ? 'Lunea adalah ruang komunitas saling mendukung. Pengguna diharapkan menjaga bahasa yang hangat, menghormati privasi sesama, dan tidak menyebarkan ujaran kebencian.'
                : 'Diary pribadimu hanya dapat diakses olehmu. Informasi kontak adopsi hewan hanya dibagikan kepada pemilik hewan saat kamu mengajukan adopsi.'}
            </p>
            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
