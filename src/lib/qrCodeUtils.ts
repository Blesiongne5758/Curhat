import QRCode from 'qrcode';
import { formatRupiah } from '../data/luneaAssets';
import type { PetshopProduct } from '../types/lunea';

export function buildProductDeepLink(productId: string, originOverride?: string): string {
  const origin =
    originOverride ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://lunea.app');
  return `${origin}/?product=${encodeURIComponent(productId)}`;
}

export function extractProductIdFromQrPayload(
  rawText: string,
  knownProducts?: PetshopProduct[]
): string | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('lunea:product:')) {
    const id = trimmed.slice('lunea:product:'.length).trim();
    return id || null;
  }

  try {
    const parsed = new URL(trimmed);
    const paramId = parsed.searchParams.get('product') || parsed.searchParams.get('id');
    if (paramId && paramId.trim()) {
      return paramId.trim();
    }
    const parts = parsed.pathname.split('/').filter(Boolean);
    const productIdx = parts.indexOf('product');
    if (productIdx !== -1 && parts[productIdx + 1]) {
      return decodeURIComponent(parts[productIdx + 1]);
    }
  } catch {
    // Not a full URL; check query pattern or raw product ID
  }

  const queryMatch = trimmed.match(/[?&]product=([^&#\s]+)/i);
  if (queryMatch && queryMatch[1]) {
    try {
      return decodeURIComponent(queryMatch[1]);
    } catch {
      return queryMatch[1];
    }
  }

  if (knownProducts && knownProducts.length > 0) {
    const exactMatch = knownProducts.find(
      (p) => p.id === trimmed || p.id.toLowerCase() === trimmed.toLowerCase()
    );
    if (exactMatch) return exactMatch.id;
  }

  if (/^[a-zA-Z0-9_-]{3,128}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export async function generateQrCodeDataUrl(payload: string, size = 320): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1D1A22',
      light: '#FFFFFF',
    },
  });
}

export async function renderPrintableProductLabelPng(product: PetshopProduct): Promise<string> {
  const deepLink = buildProductDeepLink(product.id);
  const qrDataUrl = await generateQrCodeDataUrl(deepLink, 340);

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  if (!ctx) return qrDataUrl;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Soft outer border
  ctx.strokeStyle = '#E85A99';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // Brand header
  ctx.fillStyle = '#E85A99';
  ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LUNEA PETSHOP', canvas.width / 2, 74);

  ctx.fillStyle = '#6B5D69';
  ctx.font = '18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(product.category, canvas.width / 2, 106);

  // QR Image
  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = qrDataUrl;
  });
  ctx.drawImage(qrImg, (canvas.width - 360) / 2, 130, 360, 360);

  // Product Name (wrapped max 2 lines)
  ctx.fillStyle = '#1D1A22';
  ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
  const words = product.name.split(/\s+/);
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= 26) {
      line1 = (line1 + ' ' + w).trim();
    } else {
      line2 = (line2 + ' ' + w).trim();
    }
  }
  ctx.fillText(line1, canvas.width / 2, 540);
  if (line2) {
    ctx.fillText(line2.slice(0, 28), canvas.width / 2, 578);
  }

  // Price Box
  ctx.fillStyle = '#FCEBF3';
  ctx.fillRect(60, 610, canvas.width - 120, 90);
  ctx.fillStyle = '#B82D6F';
  ctx.font = 'bold 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(formatRupiah(product.priceIdr), canvas.width / 2, 668);

  // Unit & SKU footer
  ctx.fillStyle = '#6B5D69';
  ctx.font = '20px monospace';
  ctx.fillText(`${product.unitLabel} · ID: ${product.id}`, canvas.width / 2, 738);

  ctx.font = '15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Scan QR untuk buka halaman produk & masuk keranjang', canvas.width / 2, 772);

  return canvas.toDataURL('image/png');
}
