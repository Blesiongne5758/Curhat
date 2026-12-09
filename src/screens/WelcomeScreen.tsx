import { useState } from 'react';
import { LUNEA_IMAGES } from '../data/luneaAssets';
import { ResilientImage } from '../components/ResilientImage';
import type { ScreenId } from '../types/lunea';

interface WelcomeScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onGoogleLogin: () => Promise<void>;
  onUsernameLogin: (
    username: string,
    password: string
  ) => Promise<{ ok: boolean; message?: string }> | void;
  authLoading: boolean;
  authError: string | null;
}

export function WelcomeScreen({
  onNavigate,
  onGoogleLogin,
  onUsernameLogin,
  authLoading,
  authError,
}: WelcomeScreenProps) {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setLocalError('Silakan masukkan username kamu.');
      return;
    }
    setLocalError(null);
    const result = await onUsernameLogin(username.trim(), password);
    if (result && !result.ok) {
      setLocalError(result.message || 'Username atau password tidak sesuai.');
      return;
    }
    setShowLoginModal(false);
  };

  return (
    <div className="w-full min-h-screen bg-light-surface dark:bg-dark-surface flex flex-col md:grid md:grid-cols-12">
      {/* Top / Left Sky Hero: Exact Lunea Logo, Wordmark & Cat Illustration */}
      <main className="flex-1 flex flex-col md:col-span-7 lg:col-span-7 md:min-h-screen">
        <h1 className="sr-only font-display text-display-lg-mobile">
          Lunea — You Don&apos;t Have to be OK.
        </h1>
        <ResilientImage
          src={LUNEA_IMAGES.welcomeHero}
          alt="Lunea — You Don't Have to be OK. Ilustrasi logo hati, langit kotak-kotak pastel berawan, dan kucing persia krem di atas selimut rajut"
          fallbackIcon="favorite"
          fallbackLabel="Lunea — You Don't Have to be OK."
          className="w-full flex-1 min-h-[380px] md:h-full object-cover"
        />
      </main>

      {/* Warm Cream Bottom / Right Auth Panel */}
      <footer className="-mt-6 md:mt-0 relative z-10 md:col-span-5 lg:col-span-5 bg-light-surface dark:bg-dark-surface rounded-t-xl md:rounded-none border-t md:border-t-0 md:border-l border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg md:px-gutter-xl pt-gutter-lg pb-gutter-xl flex flex-col justify-center gap-gutter-md shadow-sm md:shadow-none">
        <div className="w-full max-w-sm mx-auto flex flex-col gap-gutter-md">
          <div className="hidden md:flex items-center gap-gutter-sm mb-2">
            <ResilientImage
              src={LUNEA_IMAGES.luneaLogo}
              alt="Logo Lunea"
              fallbackIcon="favorite"
              className="w-10 h-10 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant"
            />
            <span className="font-display text-headline-lg text-light-primary dark:text-dark-primary font-bold">
              Lunea
            </span>
          </div>

          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-center md:text-left text-pretty max-w-xs md:max-w-none mx-auto md:mx-0">
            Selamat datang di Lunea. Tempat aman untuk bercerita, berbagi, dan menemukan ketenangan bersama.
          </p>

          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
          >
            <span className="font-label text-label-lg whitespace-nowrap">Daftar dengan Username</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLoginModal(true)}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change ease-state-change"
          >
            <span className="font-label text-label-lg whitespace-nowrap">Login</span>
          </button>

          <button
            type="button"
            disabled={authLoading}
            onClick={() => {
              void onGoogleLogin();
            }}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-secondary-container/70 dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container hover:bg-light-secondary-container transition-colors duration-state-change disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              account_circle
            </span>
            <span className="font-label text-label-md whitespace-nowrap">
              {authLoading ? 'Menghubungkan...' : 'Masuk Cepat dengan Google'}
            </span>
          </button>

          {authError && (
            <p className="font-body text-body-sm text-light-error dark:text-dark-error text-center">
              {authError}
            </p>
          )}
        </div>
      </footer>

      {/* Login Modal */}
      {showLoginModal && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-modal-title"
        >
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 id="login-modal-title" className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Masuk ke Lunea
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowLoginModal(false)}
                className="w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleUsernameSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Username
                </span>
                <div className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm">
                  <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-lg" aria-hidden="true">
                    person
                  </span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: dreamer123"
                    className="w-full border-0 bg-transparent p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Password
                </span>
                <div className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm">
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

              {(localError || authError) && (
                <p className="font-body text-body-sm text-light-error dark:text-dark-error">
                  {localError || authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm hover:bg-light-primary-container transition-colors"
              >
                Masuk
              </button>
            </form>

            <div className="flex items-center gap-gutter-sm">
              <div className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                atau
              </span>
              <div className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
            </div>

            <button
              type="button"
              disabled={authLoading}
              onClick={() => {
                void onGoogleLogin().then(() => setShowLoginModal(false));
              }}
              className="w-full min-h-[44px] py-gutter-sm px-gutter-lg rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md inline-flex items-center justify-center gap-gutter-sm hover:bg-light-secondary-container transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                account_circle
              </span>
              {authLoading ? 'Menghubungkan...' : 'Masuk dengan Google (Sinkron Cloud)'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
