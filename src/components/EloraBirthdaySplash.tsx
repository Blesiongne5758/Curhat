import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ResilientImage } from './ResilientImage';
import { LUNEA_IMAGES } from '../data/luneaAssets';
import { BirthdayMusicPlayer, type BirthdayAudioStatus } from '../lib/birthdayAudio';
import {
  computeTurningAge,
  formatBirthdayDayMonthIndo,
  isExactBirthdayToday,
} from '../lib/birthdayHelper';

interface EloraBirthdaySplashProps {
  displayName: string;
  birthDate: string;
  onClose: () => void;
  onTalkToElora: () => void;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  shape: 'circle' | 'ribbon';
  angle: number;
  spin: number;
}

const BURST_COLORS = [
  '#E07A8E', // coral rose
  '#F5B041', // warm gold
  '#F9D56E', // soft champagne
  '#81C784', // sage mint
  '#9FA8DA', // periwinkle
  '#FF8A80', // peach coral
  '#F48FB1', // blossom pink
];

export function EloraBirthdaySplash({
  displayName,
  birthDate,
  onClose,
  onTalkToElora,
}: EloraBirthdaySplashProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const playerRef = useRef<BirthdayMusicPlayer | null>(null);
  const [audioStatus, setAudioStatus] = useState<BirthdayAudioStatus>('idle');

  const exactToday = useMemo(() => isExactBirthdayToday(birthDate), [birthDate]);
  const turningAge = useMemo(() => computeTurningAge(birthDate), [birthDate]);
  const dayMonthLabel = useMemo(() => formatBirthdayDayMonthIndo(birthDate), [birthDate]);

  const spawnFireworkBurst = useCallback((cx: number, cy: number, count = 44) => {
    const palette = BURST_COLORS;
    const list = particlesRef.current;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 2.4 + Math.random() * 6.2;
      list.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        size: 3 + Math.random() * 4.5,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        decay: 0.011 + Math.random() * 0.012,
        gravity: 0.085 + Math.random() * 0.04,
        shape: i % 3 === 0 ? 'ribbon' : 'circle',
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.22,
      });
    }
    if (list.length > 420) {
      particlesRef.current = list.slice(-420);
    }
  }, []);

  // Initialize & auto-attempt Happy Birthday melody
  useEffect(() => {
    const player = new BirthdayMusicPlayer((status) => {
      setAudioStatus(status);
    });
    playerRef.current = player;

    void player.play();

    return () => {
      player.dispose();
      playerRef.current = null;
    };
  }, []);

  // Fireworks / confetti burst canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    if (prefersReducedMotion) {
      // Render gentle static celebration sparkles
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = BURST_COLORS[i % BURST_COLORS.length];
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(
          Math.random() * window.innerWidth,
          Math.random() * window.innerHeight * 0.65,
          3 + Math.random() * 4,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    const w = () => window.innerWidth;
    const h = () => window.innerHeight;

    // Initial celebratory volley ("letupan" bursts)
    const burstTimers: number[] = [];
    spawnFireworkBurst(w() * 0.25, h() * 0.26, 48);
    burstTimers.push(
      window.setTimeout(() => spawnFireworkBurst(w() * 0.76, h() * 0.24, 48), 220),
      window.setTimeout(() => spawnFireworkBurst(w() * 0.5, h() * 0.18, 56), 480),
      window.setTimeout(() => spawnFireworkBurst(w() * 0.2, h() * 0.42, 40), 900),
      window.setTimeout(() => spawnFireworkBurst(w() * 0.82, h() * 0.42, 40), 1180)
    );

    const periodicBurstId = window.setInterval(() => {
      const rx = w() * (0.15 + Math.random() * 0.7);
      const ry = h() * (0.12 + Math.random() * 0.36);
      spawnFireworkBurst(rx, ry, 42);
    }, 1450);

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, w(), h());
      const next: BurstParticle[] = [];

      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.985;
        p.alpha -= p.decay;
        p.angle += p.spin;

        if (p.alpha <= 0.02) continue;
        next.push(p);

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        if (p.shape === 'ribbon') {
          ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      particlesRef.current = next;
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
      window.clearInterval(periodicBurstId);
      burstTimers.forEach((t) => window.clearTimeout(t));
    };
  }, [spawnFireworkBurst]);

  const handleToggleAudio = async () => {
    const player = playerRef.current;
    if (!player) return;
    if (audioStatus === 'playing') {
      player.mute();
    } else {
      await player.play();
    }
  };

  const handleReplayMusic = async () => {
    const player = playerRef.current;
    if (!player) return;
    spawnFireworkBurst(window.innerWidth * 0.5, window.innerHeight * 0.25, 56);
    await player.play();
  };

  const handleBackdropTap = (e: React.MouseEvent<HTMLDivElement>) => {
    // Let users tap anywhere around the card to spawn a firework burst AND unlock audio if blocked
    if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.burstZone === 'true') {
      spawnFireworkBurst(e.clientX, e.clientY, 46);
      if (audioStatus === 'blocked' && playerRef.current) {
        void playerRef.current.play();
      } else {
        playerRef.current?.triggerSparklePop();
      }
    }
  };

  const safeName = displayName.trim() || 'Sahabat Lunea';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="elora-birthday-heading"
      onClick={handleBackdropTap}
      className="fixed inset-0 z-[130] flex items-center justify-center p-gutter-lg bg-light-surface/92 dark:bg-dark-surface/94 backdrop-blur-md overflow-y-auto"
    >
      {/* Ambient celebratory glow */}
      <div
        aria-hidden="true"
        data-burst-zone="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_28%,rgba(224,122,142,0.22),transparent_60%),radial-gradient(circle_at_20%_75%,rgba(245,176,65,0.16),transparent_55%)]"
      />

      {/* Firework & Confetti Particle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10"
      />

      {/* Main Birthday Greeting Card */}
      <div className="relative z-20 w-full max-w-md rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-gutter-xl flex flex-col items-center text-center gap-gutter-md my-auto animate-[fadeIn_0.35s_ease-out]">
        {/* Close button */}
        <button
          type="button"
          onClick={() => {
            playerRef.current?.dispose();
            onClose();
          }}
          aria-label="Tutup ucapan ulang tahun"
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface flex items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            close
          </span>
        </button>

        {/* Elora Portrait + Cake Halo */}
        <div className="relative mt-2">
          <div className="w-28 h-28 rounded-full p-1 bg-gradient-to-tr from-accent via-light-primary to-amber-400 shadow-lg">
            <ResilientImage
              src={LUNEA_IMAGES.eloraCompanion}
              alt="Elora merayakan ulang tahunmu"
              fallbackIcon="cake"
              className="w-full h-full object-cover rounded-full bg-light-surface-container-low"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-2 border-light-surface-container-lowest dark:border-dark-surface-container flex items-center justify-center shadow-md"
          >
            <span className="material-symbols-outlined material-symbols-filled text-title-md">
              cake
            </span>
          </div>
        </div>

        {/* Clean Unboxed Typographic Metadata (No Pill Enclosures) */}
        <p className="font-label text-label-md uppercase tracking-wider text-accent">
          Ucapan Spesial Elora · {dayMonthLabel}
          {turningAge ? ` · Usia ke-${turningAge}` : ''}
        </p>

        {/* Headline */}
        <h1
          id="elora-birthday-heading"
          className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface leading-tight text-balance"
        >
          Selamat Ulang Tahun, {safeName}!
        </h1>

        {/* Personalized Message */}
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed text-pretty">
          {exactToday
            ? `Hari ini adalah hari kelahiranmu yang istimewa. Elora sangat bersyukur kamu sudah bertahan, bertumbuh, dan terus melangkah hingga titik ini. Semoga tahun baru dalam hidupmu dipenuhi kesehatan, ketenangan hati, dan kehangatan yang tulus.`
            : `Meskipun hari ulang tahunmu baru saja berlalu di bulan ini, Elora tetap ingin merayakan kehadiranmu yang berharga! Semoga sepanjang bulan kelahiranmu dan hari-hari ke depan selalu dipenuhi senyuman lembut dan kedamaian.`}
        </p>

        {/* Happy Birthday Audio Player Controls */}
        <div className="w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0 text-left">
              <span
                className={`material-symbols-outlined text-title-lg shrink-0 ${
                  audioStatus === 'playing'
                    ? 'text-accent animate-pulse'
                    : 'text-light-primary dark:text-dark-primary'
                }`}
                aria-hidden="true"
              >
                {audioStatus === 'muted' ? 'volume_off' : 'music_note'}
              </span>
              <div className="min-w-0">
                <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                  Lagu Happy Birthday
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {audioStatus === 'playing' && 'Sedang diputar untukmu...'}
                  {audioStatus === 'blocked' && 'Ketuk tombol putar untuk mendengarkan'}
                  {audioStatus === 'finished' && 'Selesai diputar · Ketuk untuk ulang'}
                  {audioStatus === 'muted' && 'Audio dibisukan'}
                  {audioStatus === 'idle' && 'Menyiapkan melodi...'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleReplayMusic()}
                aria-label="Putar ulang lagu Happy Birthday"
                className="min-h-[40px] min-w-[40px] px-3 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center justify-center gap-1"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {audioStatus === 'blocked' ? 'play_arrow' : 'replay'}
                </span>
                <span>{audioStatus === 'blocked' ? 'Putar' : 'Ulangi'}</span>
              </button>
              {audioStatus === 'playing' && (
                <button
                  type="button"
                  onClick={() => void handleToggleAudio()}
                  aria-label="Bisukan lagu ulang tahun"
                  className="min-h-[40px] w-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    volume_off
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-gutter-xs pt-gutter-xs">
          <button
            type="button"
            onClick={() => {
              playerRef.current?.dispose();
              onClose();
            }}
            className="w-full min-h-[48px] px-gutter-xl py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm hover:opacity-95 transition-opacity"
          >
            Terima Kasih, Elora
          </button>
          <button
            type="button"
            onClick={() => {
              playerRef.current?.dispose();
              onTalkToElora();
            }}
            className="w-full min-h-[44px] px-gutter-lg py-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container transition-colors"
          >
            Ngobrol dengan Elora Sekarang
          </button>
        </div>

        <p className="font-body text-body-sm text-light-on-surface-variant/80 dark:text-dark-on-surface-variant/80">
          Ketuk area mana saja di layar untuk menyalakan letupan kembang api!
        </p>
      </div>
    </div>
  );
}
