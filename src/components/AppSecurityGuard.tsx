import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Global runtime guard across every Lunea screen:
 * 1. Locks mobile pinch-zoom, double-tap zoom, Safari gesture zoom, and Ctrl/Cmd+wheel zoom.
 * 2. Protects all photos & images from right-click / long-press saving, dragging, or copying.
 * 3. Renders an instant privacy blackout curtain on app/tab switch, focus loss, or screenshot key combinations.
 */
export function AppSecurityGuard() {
  const [privacyShieldReason, setPrivacyShieldReason] = useState<'blur' | 'screenshot' | null>(null);
  const [guardNotice, setGuardNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const screenshotShieldTimerRef = useRef<number | null>(null);
  const blurReleaseTimerRef = useRef<number | null>(null);

  const showGuardNotice = useCallback((message: string) => {
    setGuardNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setGuardNotice(null);
    }, 3000);
  }, []);

  const triggerScreenshotShield = useCallback(
    (message = 'Tangkapan layar dan pengunduhan gambar dinonaktifkan demi keamanan ruang Lunea.') => {
      setPrivacyShieldReason('screenshot');
      showGuardNotice(message);
      try {
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText('').catch(() => {});
        }
      } catch {
        // Ignore clipboard denial
      }
      if (screenshotShieldTimerRef.current !== null) {
        window.clearTimeout(screenshotShieldTimerRef.current);
      }
      screenshotShieldTimerRef.current = window.setTimeout(() => {
        setPrivacyShieldReason((prev) => (prev === 'screenshot' ? null : prev));
      }, 1800);
    },
    [showGuardNotice]
  );

  useEffect(() => {
    // 1. Mobile Pinch, Gesture, & Double-Tap Zoom Lock
    const handleGesture = (e: Event) => {
      e.preventDefault();
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    let lastTouchEnd = 0;
    const handleTouchEnd = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      const now = Date.now();
      if (!isEditable && now - lastTouchEnd <= 300) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    // 2. Media Context Menu, Drag, Copy & Selection Protection
    const isMediaOrProtectedTarget = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      if (
        tag === 'IMG' ||
        tag === 'PICTURE' ||
        tag === 'VIDEO' ||
        tag === 'CANVAS' ||
        el.dataset?.protectedMedia === 'true'
      ) {
        return true;
      }
      if (typeof el.closest === 'function') {
        if (el.closest('[data-protected-media="true"], picture')) {
          return true;
        }
      }
      return false;
    };

    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (!isEditable) {
        e.preventDefault();
        if (isMediaOrProtectedTarget(target) || target?.querySelector?.('img')) {
          showGuardNotice('Foto dan gambar di Lunea dilindungi dan tidak dapat disimpan.');
        }
      }
    };

    const handleDragStart = (e: DragEvent) => {
      if (isMediaOrProtectedTarget(e.target)) {
        e.preventDefault();
        showGuardNotice('Foto dan gambar tidak dapat diseret atau diunduh.');
      } else if ((e.target as HTMLElement | null)?.tagName === 'IMG') {
        e.preventDefault();
      }
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (!isEditable && isMediaOrProtectedTarget(target)) {
        e.preventDefault();
        showGuardNotice('Media dan gambar dilindungi dari penyalinan.');
      }
    };

    // 3. Keyboard Zoom Lock & Screenshot / Print / Save Shortcut Guard
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key?.toLowerCase() || '';
      const mod = e.ctrlKey || e.metaKey;

      // Block browser zoom shortcuts
      if (mod && (key === '+' || key === '=' || key === '-' || key === '_' || key === '0')) {
        e.preventDefault();
        return;
      }

      // Detect PrintScreen or OS screenshot key combos
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        e.preventDefault();
        triggerScreenshotShield();
        return;
      }

      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        (key === '3' || key === '4' || key === '5' || key === 's')
      ) {
        e.preventDefault();
        triggerScreenshotShield();
        return;
      }

      // Block Print (Ctrl/Cmd+P), Save Page (Ctrl/Cmd+S), View Source (Ctrl/Cmd+U)
      if (mod && (key === 'p' || key === 's' || key === 'u')) {
        e.preventDefault();
        triggerScreenshotShield('Pencetakan halaman dan penyimpanan aset gambar dinonaktifkan.');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        triggerScreenshotShield();
      }
    };

    // 4. Visibility / Focus / Print Curtain (protects task switcher & snipping capture)
    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        if (blurReleaseTimerRef.current !== null) {
          window.clearTimeout(blurReleaseTimerRef.current);
          blurReleaseTimerRef.current = null;
        }
        setPrivacyShieldReason('blur');
      } else {
        if (blurReleaseTimerRef.current !== null) {
          window.clearTimeout(blurReleaseTimerRef.current);
        }
        blurReleaseTimerRef.current = window.setTimeout(() => {
          setPrivacyShieldReason((prev) => (prev === 'blur' ? null : prev));
        }, 180);
      }
    };

    const handleWindowBlur = () => {
      if (blurReleaseTimerRef.current !== null) {
        window.clearTimeout(blurReleaseTimerRef.current);
        blurReleaseTimerRef.current = null;
      }
      setPrivacyShieldReason((prev) => prev || 'blur');
    };

    const handleWindowFocus = () => {
      if (blurReleaseTimerRef.current !== null) {
        window.clearTimeout(blurReleaseTimerRef.current);
      }
      blurReleaseTimerRef.current = window.setTimeout(() => {
        setPrivacyShieldReason((prev) => (prev === 'blur' ? null : prev));
      }, 180);
    };

    const handleBeforePrint = () => {
      triggerScreenshotShield('Pencetakan layar tidak diizinkan.');
    };

    // Lock existing inline <img> tags rendered outside ResilientImage as well
    const hardenImgElement = (img: HTMLImageElement) => {
      img.setAttribute('draggable', 'false');
      img.setAttribute('data-protected-media', 'true');
      img.style.setProperty('-webkit-touch-callout', 'none');
      img.style.setProperty('-webkit-user-select', 'none');
      img.style.setProperty('user-select', 'none');
      img.style.setProperty('-webkit-user-drag', 'none');
    };

    document.querySelectorAll('img').forEach(hardenImgElement);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLImageElement) {
            hardenImgElement(node);
          } else if (node instanceof HTMLElement) {
            node.querySelectorAll?.('img').forEach(hardenImgElement);
          }
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener('gesturestart', handleGesture, { passive: false });
    document.addEventListener('gesturechange', handleGesture, { passive: false });
    document.addEventListener('gestureend', handleGesture, { passive: false });
    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd, { passive: false });
    document.addEventListener('wheel', handleWheel, { passive: false });
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('beforeprint', handleBeforePrint);

    return () => {
      observer.disconnect();
      document.removeEventListener('gesturestart', handleGesture);
      document.removeEventListener('gesturechange', handleGesture);
      document.removeEventListener('gestureend', handleGesture);
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('wheel', handleWheel);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('beforeprint', handleBeforePrint);
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (screenshotShieldTimerRef.current !== null) window.clearTimeout(screenshotShieldTimerRef.current);
      if (blurReleaseTimerRef.current !== null) window.clearTimeout(blurReleaseTimerRef.current);
    };
  }, [showGuardNotice, triggerScreenshotShield]);

  return (
    <>
      {privacyShieldReason && (
        <div
          aria-live="assertive"
          className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-center p-gutter-xl text-center text-white select-none"
        >
          <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-gutter-md">
            <span className="material-symbols-outlined text-3xl text-pink-300" aria-hidden="true">
              verified_user
            </span>
          </div>
          <h2 className="font-headline text-headline-md text-white">
            Privasi Layar Lunea Dilindungi
          </h2>
          <p className="font-body text-body-md text-white/75 max-w-sm mt-gutter-xs">
            Tampilan disembunyikan sementara untuk melindungi konten pribadi dan aset foto dari tangkapan layar.
          </p>
        </div>
      )}

      {guardNotice && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[9998] px-gutter-lg py-gutter-sm rounded-2xl bg-neutral-900/95 text-white border border-white/15 shadow-xl flex items-center gap-gutter-sm max-w-[92vw]"
        >
          <span className="material-symbols-outlined text-pink-300 text-lg shrink-0" aria-hidden="true">
            shield_lock
          </span>
          <span className="font-body text-body-sm">{guardNotice}</span>
        </div>
      )}
    </>
  );
}
