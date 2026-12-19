import jsQR from 'jsqr';
import { useEffect, useRef, useState } from 'react';
import { extractProductIdFromQrPayload } from '../lib/qrCodeUtils';
import type { PetshopProduct } from '../types/lunea';

interface QrCameraScannerModalProps {
  title?: string;
  subtitle?: string;
  products: PetshopProduct[];
  onDetectedProduct: (product: PetshopProduct, rawPayload: string) => void;
  onClose: () => void;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement | HTMLCanvasElement) => Promise<Array<{ rawValue?: string }>>;
}

export function QrCameraScannerModal({
  title = 'Scan QR Code Produk Kamera',
  subtitle = 'Arahkan kamera ke QR Code produk untuk langsung masuk ke keranjang atau halaman produk.',
  products,
  onDetectedProduct,
  onClose,
}: QrCameraScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastDetectedRef = useRef<{ value: string; time: number }>({ value: '', time: 0 });
  const productsRef = useRef(products);
  productsRef.current = products;
  const onDetectedProductRef = useRef(onDetectedProduct);
  onDetectedProductRef.current = onDetectedProduct;

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [manualInput, setManualInput] = useState('');
  const [scanStatus, setScanStatus] = useState<string>('Menunggu QR Code terdeteksi...');

  const handleDecodedString = (raw: string) => {
    const now = Date.now();
    if (raw === lastDetectedRef.current.value && now - lastDetectedRef.current.time < 1800) {
      return;
    }
    const activeProducts = productsRef.current;
    const productId = extractProductIdFromQrPayload(raw, activeProducts);
    if (!productId) {
      setScanStatus(`QR terbaca (${raw.slice(0, 36)}), tetapi ID produk Lunea tidak dikenali.`);
      return;
    }
    const found = activeProducts.find(
      (p) => p.id === productId || p.id.toLowerCase() === productId.toLowerCase()
    );
    if (!found) {
      setScanStatus(`Produk dengan ID "${productId}" tidak ditemukan di katalog aktif.`);
      return;
    }
    lastDetectedRef.current = { value: raw, time: now };
    setScanStatus(`Terdeteksi: ${found.name}`);
    onDetectedProductRef.current(found, raw);
  };

  useEffect(() => {
    let cancelled = false;
    let rafId: number | null = null;
    let timerId: number | null = null;

    const stopCurrentStream = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };

    const startCamera = async () => {
      setCameraError(null);
      setCameraReady(false);
      stopCurrentStream();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Browser atau perangkat ini belum mendukung akses kamera langsung.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);

        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
          }
        ).BarcodeDetector;
        const nativeDetector = DetectorCtor ? new DetectorCtor({ formats: ['qr_code'] }) : null;

        const scanFrame = async () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && video.readyState >= 2 && video.videoWidth > 0) {
            if (nativeDetector) {
              try {
                const hits = await nativeDetector.detect(video);
                const firstVal = hits.find((h) => Boolean(h.rawValue))?.rawValue;
                if (firstVal) {
                  handleDecodedString(firstVal);
                }
              } catch {
                // Fall back to jsQR below
              }
            }

            if (canvas) {
              const targetW = Math.min(640, video.videoWidth);
              const scale = targetW / video.videoWidth;
              const targetH = Math.round(video.videoHeight * scale);
              if (canvas.width !== targetW) canvas.width = targetW;
              if (canvas.height !== targetH) canvas.height = targetH;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(video, 0, 0, targetW, targetH);
                const imgData = ctx.getImageData(0, 0, targetW, targetH);
                const decoded = jsQR(imgData.data, targetW, targetH, {
                  inversionAttempts: 'attemptBoth',
                });
                if (decoded?.data) {
                  handleDecodedString(decoded.data);
                }
              }
            }
          }
          if (!cancelled) {
            timerId = window.setTimeout(() => {
              rafId = window.requestAnimationFrame(() => {
                void scanFrame();
              });
            }, 140);
          }
        };

        void scanFrame();
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error && err.name === 'NotAllowedError'
              ? 'Izin kamera ditolak oleh perangkat. Aktifkan izin kamera pada pengaturan browser/perangkat, atau gunakan input ID/link produk di bawah.'
              : 'Kamera tidak tersedia saat ini. Gunakan input link/ID produk atau pilih produk manual di bawah.';
          setCameraError(msg);
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
      stopCurrentStream();
    };
  }, [facingMode]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleDecodedString(manualInput.trim());
    setManualInput('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-gutter-md">
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between gap-gutter-sm px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="min-w-0">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
              {title}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center shrink-0"
            aria-label="Tutup scanner"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-gutter-lg space-y-gutter-md overflow-y-auto">
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] border border-light-outline-variant dark:border-dark-outline-variant">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="w-full h-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder frame */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-48 border-2 border-light-primary rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
            </div>

            <button
              type="button"
              onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
              className="absolute top-3 right-3 px-3 py-2 rounded-xl bg-black/65 text-white font-label text-label-sm flex items-center gap-1 min-h-[40px]"
            >
              <span className="material-symbols-outlined text-title-sm">cameraswitch</span>
              {facingMode === 'environment' ? 'Kamera Belakang' : 'Kamera Depan'}
            </button>

            {!cameraReady && !cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-white font-body text-body-md">
                Menghubungkan kamera perangkat...
              </div>
            )}
          </div>

          {cameraError ? (
            <div className="rounded-xl bg-danger-container text-on-danger-container px-gutter-md py-gutter-sm font-body text-body-sm">
              {cameraError}
            </div>
          ) : (
            <div className="rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-light-primary dark:text-dark-primary">
                qr_code_scanner
              </span>
              <span className="truncate">{scanStatus}</span>
            </div>
          )}

          <form onSubmit={handleManualSubmit} className="space-y-gutter-xs">
            <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Atau masukkan ID / Link QR Produk secara manual:
            </label>
            <div className="flex gap-gutter-xs">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Contoh: shop-seed-1 atau https://.../?product=..."
                className="flex-1 min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              />
              <button
                type="submit"
                className="min-h-[44px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap"
              >
                Cari &amp; Pilih
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
