import { useEffect, useMemo, useRef, useState } from 'react';
import { isChristmasThemeActive, playGentleChristmasChime } from '../lib/christmasHelper';
import type { ChristmasIntensity, ChristmasThemeSettings } from '../types/lunea';

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  swayAmp: number;
  swayPhase: number;
  swaySpeed: number;
  opacity: number;
  isGoldDust: boolean;
}

function getFlakeCount(intensity: ChristmasIntensity, isCompact: boolean): number {
  if (isCompact) {
    if (intensity === 'subtle') return 14;
    if (intensity === 'moderate') return 24;
    return 36;
  }
  if (intensity === 'subtle') return 26;
  if (intensity === 'moderate') return 48;
  return 78;
}

interface ChristmasSnowCanvasProps {
  intensity: ChristmasIntensity;
  containerMode?: 'viewport' | 'contained';
}

function ChristmasSnowCanvas({
  intensity,
  containerMode = 'viewport',
}: ChristmasSnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const measure = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (containerMode === 'contained' && canvas.parentElement) {
        width = canvas.parentElement.clientWidth || 320;
        height = canvas.parentElement.clientHeight || 180;
      } else {
        width = window.innerWidth;
        height = window.innerHeight;
      }
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    measure();
    const count = getFlakeCount(intensity, containerMode === 'contained');
    const flakes: Snowflake[] = Array.from({ length: count }, (_, idx) => {
      const isGoldDust = idx % 5 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: isGoldDust ? 1.4 + Math.random() * 1.8 : 2.1 + Math.random() * 3.1,
        speedY: isGoldDust ? 0.35 + Math.random() * 0.45 : 0.65 + Math.random() * 1.05,
        swayAmp: 0.35 + Math.random() * 0.75,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.01 + Math.random() * 0.015,
        opacity: isGoldDust ? 0.45 + Math.random() * 0.45 : 0.4 + Math.random() * 0.5,
        isGoldDust,
      };
    });

    const renderFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        if (animate) {
          f.y += f.speedY;
          f.swayPhase += f.swaySpeed;
          f.x += Math.sin(f.swayPhase) * f.swayAmp;

          if (f.y > height + 10) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 10) f.x = -10;
          if (f.x < -10) f.x = width + 10;
        }

        ctx.save();
        ctx.globalAlpha = f.opacity;
        if (f.isGoldDust) {
          ctx.fillStyle = '#F6C453';
          ctx.shadowColor = 'rgba(246, 196, 83, 0.75)';
          ctx.shadowBlur = 7;
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.shadowColor = 'rgba(186, 230, 253, 0.65)';
          ctx.shadowBlur = 5;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    if (prefersReduced) {
      renderFrame(false);
    } else {
      const tick = () => {
        renderFrame(true);
        animId = window.requestAnimationFrame(tick);
      };
      animId = window.requestAnimationFrame(tick);
    }

    const handleResize = () => measure();
    window.addEventListener('resize', handleResize);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [intensity, containerMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="w-full h-full pointer-events-none block"
    />
  );
}

const STRING_BULBS = [
  { x: 40, y: 20, color: '#FACC15', cls: 'lunea-xmas-twinkle-a' },
  { x: 115, y: 31, color: '#EF4444', cls: 'lunea-xmas-twinkle-b' },
  { x: 195, y: 25, color: '#34D399', cls: 'lunea-xmas-twinkle-a' },
  { x: 275, y: 34, color: '#FDE68A', cls: 'lunea-xmas-twinkle-b' },
  { x: 355, y: 22, color: '#F87171', cls: 'lunea-xmas-twinkle-a' },
  { x: 440, y: 32, color: '#60A5FA', cls: 'lunea-xmas-twinkle-b' },
  { x: 525, y: 24, color: '#FACC15', cls: 'lunea-xmas-twinkle-a' },
  { x: 610, y: 33, color: '#EF4444', cls: 'lunea-xmas-twinkle-b' },
  { x: 695, y: 23, color: '#34D399', cls: 'lunea-xmas-twinkle-a' },
  { x: 780, y: 32, color: '#FDE68A', cls: 'lunea-xmas-twinkle-b' },
  { x: 865, y: 23, color: '#F87171', cls: 'lunea-xmas-twinkle-a' },
  { x: 950, y: 30, color: '#FACC15', cls: 'lunea-xmas-twinkle-b' },
];

export function ChristmasTopGarland({
  showLights,
  showPine,
}: {
  showLights: boolean;
  showPine: boolean;
}) {
  if (!showLights && !showPine) return null;

  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden pointer-events-none select-none"
    >
      <svg
        viewBox="0 0 1000 54"
        preserveAspectRatio="none"
        className="w-full h-11 sm:h-13 block"
      >
        {showPine && (
          <g>
            {/* Lush scalloped pine boughs */}
            <path
              d="M0,0 Q125,28 250,8 Q375,30 500,9 Q625,30 750,8 Q875,28 1000,0 L1000,0 L0,0 Z"
              fill="#274E2E"
              opacity="0.92"
            />
            <path
              d="M0,0 Q125,20 250,4 Q375,22 500,5 Q625,22 750,4 Q875,20 1000,0 L1000,0 L0,0 Z"
              fill="#3A6B43"
              opacity="0.88"
            />
            {/* Crimson holly berries along the swag */}
            <g fill="#C83232">
              <circle cx="122" cy="14" r="3.4" />
              <circle cx="129" cy="16" r="2.8" />
              <circle cx="372" cy="15" r="3.4" />
              <circle cx="379" cy="17" r="2.8" />
              <circle cx="622" cy="15" r="3.4" />
              <circle cx="629" cy="17" r="2.8" />
              <circle cx="872" cy="14" r="3.4" />
              <circle cx="879" cy="16" r="2.8" />
            </g>
          </g>
        )}

        {showLights && (
          <g>
            {/* Festoon wire */}
            <path
              d="M0,8 Q80,34 165,24 T335,28 T500,24 T665,29 T835,24 T1000,12"
              fill="none"
              stroke="#33412A"
              strokeWidth="2.2"
              opacity="0.72"
            />
            {STRING_BULBS.map((b, i) => (
              <g key={i}>
                <rect x={b.x - 2.5} y={b.y - 6} width="5" height="5" rx="1" fill="#3B4232" />
                <ellipse
                  cx={b.x}
                  cy={b.y + 3}
                  rx="4.8"
                  ry="6.8"
                  fill={b.color}
                  className={b.cls}
                  style={{ animationDelay: `${(i % 4) * 0.35}s` }}
                />
              </g>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}

export function ChristmasHomeOverlay({
  settings,
}: {
  settings: ChristmasThemeSettings;
}) {
  const isActive = useMemo(() => isChristmasThemeActive(settings), [settings]);
  if (!isActive) return null;

  const showSnow =
    settings.effectStyle === 'snowfall' || settings.effectStyle === 'festive_complete';
  const showLights =
    settings.effectStyle === 'twinkle_lights' || settings.effectStyle === 'festive_complete';
  const showSleigh =
    settings.showSantaSleigh && settings.effectStyle === 'festive_complete';

  return (
    <>
      {/* Gentle non-blocking Snowfall & Warm Gold Sparkles Canvas */}
      {showSnow && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[15] pointer-events-none overflow-hidden"
        >
          <ChristmasSnowCanvas intensity={settings.intensity} containerMode="viewport" />
        </div>
      )}

      {/* Top Twinkling Garland */}
      {(showLights || settings.showPineGarland) && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-[18] pointer-events-none"
        >
          <ChristmasTopGarland showLights={showLights} showPine={settings.showPineGarland} />
        </div>
      )}

      {/* Graceful Santa Sleigh drifting across upper sky */}
      {showSleigh && (
        <div
          aria-hidden="true"
          className="fixed top-14 left-0 right-0 z-[16] pointer-events-none overflow-hidden h-14"
        >
          <div className="lunea-xmas-sleigh-glide inline-flex items-center gap-1.5 opacity-85">
            <svg viewBox="0 0 130 38" className="w-28 h-8 drop-shadow-sm">
              {/* Trailing stardust */}
              <circle cx="8" cy="24" r="1.4" fill="#FACC15" opacity="0.55" />
              <circle cx="17" cy="21" r="1.8" fill="#FDE68A" opacity="0.75" />
              <circle cx="27" cy="25" r="2.1" fill="#FACC15" opacity="0.9" />
              {/* Sleigh */}
              <path
                d="M34,26 C40,29 52,29 58,24 L61,15 L41,15 L39,21 L34,21 Z"
                fill="#991B1B"
              />
              <path
                d="M31,29 Q47,33 63,28"
                fill="none"
                stroke="#D99B26"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              {/* Santa silhouette */}
              <circle cx="49" cy="12" r="3.4" fill="#DC2626" />
              <circle cx="50" cy="9" r="1.4" fill="#FFFFFF" />
              {/* Reins */}
              <line x1="61" y1="18" x2="88" y2="17" stroke="#F6C453" strokeWidth="1" opacity="0.8" />
              {/* Reindeer 1 */}
              <path
                d="M84,21 Q90,14 96,19 L98,25 L95,25 L94,21 L88,21 L87,26 L84,26 Z"
                fill="#78350F"
              />
              <path d="M95,14 L98,9 M96,12 L99,11" stroke="#D99B26" strokeWidth="1.2" strokeLinecap="round" />
              {/* Reindeer 2 (lead) */}
              <path
                d="M104,19 Q110,12 116,17 L118,23 L115,23 L114,19 L108,19 L107,24 L104,24 Z"
                fill="#92400E"
              />
              <path d="M115,12 L118,7 M116,10 L119,9" stroke="#D99B26" strokeWidth="1.2" strokeLinecap="round" />
              {/* Bright nose */}
              <circle cx="118.5" cy="17" r="1.6" fill="#EF4444" />
            </svg>
          </div>
        </div>
      )}
    </>
  );
}

interface ChristmasFestiveBannerProps {
  settings: ChristmasThemeSettings;
  compactPreview?: boolean;
  onOpenCalendar?: () => void;
  onTalkToElora?: () => void;
  onDismiss?: () => void;
}

export function ChristmasFestiveBanner({
  settings,
  compactPreview = false,
  onOpenCalendar,
  onTalkToElora,
  onDismiss,
}: ChristmasFestiveBannerProps) {
  const [isPlayingChime, setIsPlayingChime] = useState(false);
  const stopChimeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      stopChimeRef.current?.();
      stopChimeRef.current = null;
    };
  }, []);

  const handleToggleChime = () => {
    if (isPlayingChime) {
      stopChimeRef.current?.();
      stopChimeRef.current = null;
      setIsPlayingChime(false);
      return;
    }
    setIsPlayingChime(true);
    stopChimeRef.current = playGentleChristmasChime(() => {
      stopChimeRef.current = null;
      setIsPlayingChime(false);
    });
  };

  return (
    <section
      aria-label="Ucapan Natal Lunea"
      className="relative overflow-hidden rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant dark:border-dark-outline-variant shadow-sm p-gutter-lg"
    >
      {/* Contained snow preview when rendering inside Admin Preview */}
      {compactPreview && settings.enabled && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden"
        >
          {(settings.effectStyle === 'twinkle_lights' ||
            settings.effectStyle === 'festive_complete') && (
            <ChristmasTopGarland
              showLights={true}
              showPine={settings.showPineGarland}
            />
          )}
          {(settings.effectStyle === 'snowfall' ||
            settings.effectStyle === 'festive_complete') && (
            <ChristmasSnowCanvas intensity={settings.intensity} containerMode="contained" />
          )}
        </div>
      )}

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-gutter-md">
        {/* Animated Pine Tree & Swinging Ornament Illustration */}
        <div className="shrink-0 flex items-center justify-center w-20 h-20 rounded-xl bg-[#274E2E]/10 dark:bg-[#3A6B43]/25 border border-[#3A6B43]/25 mx-auto sm:mx-0">
          <svg
            viewBox="0 0 80 80"
            className="w-16 h-16"
            aria-hidden="true"
          >
            {/* Glowing star topper */}
            <polygon
              points="40,5 43,13 51,13 45,18 47,26 40,21 33,26 35,18 29,13 37,13"
              fill="#F59E0B"
              className="lunea-xmas-star-shimmer"
            />
            {/* Tree tiers */}
            <polygon points="40,18 23,37 57,37" fill="#2F6138" />
            <polygon points="40,29 18,50 62,50" fill="#27522F" />
            <polygon points="40,41 14,64 66,64" fill="#1F4426" />
            {/* Trunk */}
            <rect x="35" y="64" width="10" height="9" rx="2" fill="#6D4C2F" />
            {/* Swinging red bauble */}
            <g className="lunea-xmas-ornament-swing">
              <line x1="32" y1="37" x2="32" y2="44" stroke="#F6C453" strokeWidth="1.4" />
              <circle cx="32" cy="48" r="4.2" fill="#DC2626" />
              <circle cx="30.8" cy="46.6" r="1.1" fill="#FCA5A5" />
            </g>
            {/* Twinkling bulbs on tree */}
            <circle cx="46" cy="34" r="2.3" fill="#FACC15" className="lunea-xmas-twinkle-a" />
            <circle cx="48" cy="51" r="2.5" fill="#F87171" className="lunea-xmas-twinkle-b" />
            <circle cx="27" cy="57" r="2.4" fill="#FDE68A" className="lunea-xmas-twinkle-a" />
            <circle cx="54" cy="59" r="2.2" fill="#60A5FA" className="lunea-xmas-twinkle-b" />
          </svg>
        </div>

        {/* Copy & Actions */}
        <div className="flex-1 min-w-0 flex flex-col gap-1.5 text-center sm:text-left">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="font-label text-label-sm uppercase tracking-wider text-[#9C6500] dark:text-[#F6C453]">
                Edisi Musim Natal Lunea
              </p>
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                {settings.headlineText || 'Damai & Hangatnya Natal Bersama Lunea'}
              </h2>
            </div>

            {onDismiss && !compactPreview && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Sembunyikan banner Natal sesi ini"
                className="w-8 h-8 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>

          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            {settings.subtextText ||
              'Semoga musim liburan ini membawa ketenangan, kehangatan, dan harapan baru untukmu.'}
          </p>

          {!compactPreview && (
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={handleToggleChime}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-label text-label-md transition-colors ${
                  isPlayingChime
                    ? 'bg-[#991B1B] text-white'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90'
                }`}
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  {isPlayingChime ? 'stop_circle' : 'music_note'}
                </span>
                <span>{isPlayingChime ? 'Hentikan Melodi Natal' : 'Putar Melodi Natal'}</span>
              </button>

              {onTalkToElora && (
                <button
                  type="button"
                  onClick={onTalkToElora}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md hover:opacity-90 transition-opacity"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                    forum
                  </span>
                  <span>Cerita Natal ke Elora</span>
                </button>
              )}

              {onOpenCalendar && (
                <button
                  type="button"
                  onClick={onOpenCalendar}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                    calendar_month
                  </span>
                  <span>Kalender Libur</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
