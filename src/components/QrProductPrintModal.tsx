import { useEffect, useState } from 'react';
import { formatRupiah } from '../data/luneaAssets';
import {
  buildProductDeepLink,
  generateQrCodeDataUrl,
  renderPrintableProductLabelPng,
} from '../lib/qrCodeUtils';
import type { PetshopProduct } from '../types/lunea';

interface QrProductPrintModalProps {
  products: PetshopProduct[];
  onClose: () => void;
}

export function QrProductPrintModal({ products, onClose }: QrProductPrintModalProps) {
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all(
      products.map(async (p) => {
        const url = buildProductDeepLink(p.id);
        const qr = await generateQrCodeDataUrl(url, 280);
        return [p.id, qr] as const;
      })
    )
      .then((entries) => {
        if (!cancelled) {
          setQrMap(Object.fromEntries(entries));
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [products]);

  const handlePrintSheet = () => {
    const cardsHtml = products
      .map((p) => {
        const qr = qrMap[p.id] || '';
        const link = buildProductDeepLink(p.id);
        const safeName = p.name.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const safeUnit = p.unitLabel.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const safeId = p.id.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `
          <div style="border:2px solid #E85A99;border-radius:16px;padding:16px;text-align:center;page-break-inside:avoid;background:#fff;">
            <div style="font-size:11px;font-weight:700;color:#B82D6F;letter-spacing:0.08em;text-transform:uppercase;">Lunea Petshop</div>
            <img src="${qr}" alt="QR ${safeName}" style="width:170px;height:170px;margin:8px auto;display:block;" />
            <div style="font-size:14px;font-weight:700;color:#1D1A22;margin-top:4px;">${safeName}</div>
            <div style="font-size:11px;color:#6B5D69;margin-top:2px;">${safeUnit}</div>
            <div style="font-size:18px;font-weight:800;color:#B82D6F;margin-top:6px;">${formatRupiah(p.priceIdr)}</div>
            <div style="font-size:10px;color:#6B5D69;font-family:monospace;margin-top:4px;word-break:break-all;">${link}</div>
            <div style="font-size:10px;color:#8E7D8B;font-family:monospace;margin-top:2px;">ID: ${safeId}</div>
          </div>
        `;
      })
      .join('');

    const html = `<!doctype html>
      <html lang="id">
        <head>
          <meta charset="utf-8" />
          <title>Cetak Label QR Produk Lunea Petshop</title>
          <style>
            body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 20px; background: #fff; color: #1D1A22; }
            .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
            @media print { body { padding: 8px; } .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="no-print" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;">
            <strong>Label Harga & QR Code Produk (${products.length} item)</strong>
            <button onclick="window.print()" style="padding:10px 18px;background:#E85A99;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;">Cetak Sekarang</button>
          </div>
          <div class="grid">${cardsHtml}</div>
          <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
        </body>
      </html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1500);
      }, 300);
    } else {
      window.print();
    }
  };

  const handleDownloadLabelPng = async (product: PetshopProduct) => {
    setDownloadingId(product.id);
    try {
      const dataUrl = await renderPrintableProductLabelPng(product);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `QR-${product.name.replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase()}.png`;
      a.click();
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopyDeepLink = async (productId: string) => {
    const link = buildProductDeepLink(productId);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(productId);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-gutter-md">
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Cetak QR Code &amp; Label Harga Produk
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Scan menggunakan kamera perangkat untuk membuka halaman produk atau masuk ke keranjang kasir.
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              disabled={loading || products.length === 0}
              onClick={handlePrintSheet}
              className="px-gutter-md py-gutter-sm rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md min-h-[44px] flex items-center gap-gutter-xs disabled:opacity-60 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                print
              </span>
              Cetak Semua ({products.length})
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface dark:text-dark-on-surface"
              aria-label="Tutup"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-gutter-lg">
          {loading ? (
            <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Membuat QR Code produk resolusi tinggi...
            </div>
          ) : products.length === 0 ? (
            <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Belum ada produk yang dipilih untuk dicetak.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {products.map((product) => {
                const qrSrc = qrMap[product.id];
                const deepLink = buildProductDeepLink(product.id);
                return (
                  <div
                    key={product.id}
                    className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 p-gutter-md flex flex-col items-center text-center gap-gutter-sm"
                  >
                    <span className="font-label text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary">
                      {product.category}
                    </span>
                    {qrSrc && (
                      <div className="bg-white p-2.5 rounded-xl border border-light-outline-variant shadow-xs">
                        <img
                          src={qrSrc}
                          alt={`QR ${product.name}`}
                          className="w-40 h-40 object-contain"
                        />
                      </div>
                    )}
                    <div className="min-w-0 w-full">
                      <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {product.name}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {product.unitLabel} · ID: <span className="font-mono">{product.id}</span>
                      </p>
                      <p className="font-headline text-title-lg text-light-primary dark:text-dark-primary tabular-nums mt-1">
                        {formatRupiah(product.priceIdr)}
                      </p>
                      <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate mt-1">
                        {deepLink}
                      </p>
                    </div>
                    <div className="flex items-center gap-gutter-xs w-full pt-1">
                      <button
                        type="button"
                        onClick={() => handleDownloadLabelPng(product)}
                        disabled={downloadingId === product.id}
                        className="flex-1 min-h-[40px] px-gutter-sm rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-title-sm">download</span>
                        {downloadingId === product.id ? 'Menyimpan...' : 'Unduh Label'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyDeepLink(product.id)}
                        className="min-h-[40px] px-gutter-sm rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-title-sm">
                          {copiedId === product.id ? 'check' : 'link'}
                        </span>
                        {copiedId === product.id ? 'Tersalin' : 'Link'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
