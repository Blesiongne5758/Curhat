import { useMemo, useRef, useState } from 'react';
import { QrCameraScannerModal } from '../components/QrCameraScannerModal';
import { QrProductPrintModal } from '../components/QrProductPrintModal';
import { ResilientImage } from '../components/ResilientImage';
import {
  PETSHOP_CATEGORY_OPTIONS,
  PET_CATEGORY_OPTIONS,
  formatRupiah,
  getPetshopProductImage,
} from '../data/luneaAssets';
import { compressImageFileToDataUrl } from '../lib/imageUpload';
import type {
  AdoptionRequest,
  AdoptionSettings,
  PetCategory,
  PetshopOrder,
  PetshopOrderStatus,
  PetshopPaymentMethod,
  PetshopProduct,
  PetshopProductCategory,
  PetshopSettings,
  ScreenId,
  UserProfile,
} from '../types/lunea';

interface VendorPetshopScreenProps {
  user: UserProfile;
  products: PetshopProduct[];
  petshopSettings: PetshopSettings;
  adoptionSettings: AdoptionSettings;
  orders: PetshopOrder[];
  adoptionRequests: AdoptionRequest[];
  onNavigate: (screen: ScreenId) => void;
  onAddProduct: (data: Omit<PetshopProduct, 'id'>) => Promise<void>;
  onUpdateProduct: (productId: string, updates: Partial<Omit<PetshopProduct, 'id'>>) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSavePetshopSettings: (settings: PetshopSettings) => Promise<void>;
  onSaveAdoptionSettings: (settings: AdoptionSettings) => Promise<void>;
  onSaveVendorQris: (dataUrl: string | null) => Promise<void>;
  onSaveAdminQris: (target: 'petshop' | 'adoption', dataUrl: string | null) => Promise<void>;
  onPlacePosOrder: (payload: {
    buyerName: string;
    contact: string;
    shippingAddress: string;
    note?: string;
    items: { product: PetshopProduct; quantity: number }[];
    subtotalIdr: number;
    shippingFeeIdr: number;
    handlingFeeIdr: number;
    totalIdr: number;
    paymentMethod: PetshopPaymentMethod;
    qrisProofDataUrl?: string;
    sourceChannel: 'Scan Kasir Vendor';
  }) => Promise<void>;
  onUpdateOrderStatus: (
    orderId: string,
    status: PetshopOrderStatus,
    paymentStatus?: PetshopOrder['paymentStatus']
  ) => Promise<void>;
  onUpdateAdoptionStatus: (
    petId: string,
    requestId: string,
    status: AdoptionRequest['status'],
    paymentStatus?: AdoptionRequest['paymentStatus']
  ) => Promise<void>;
}

type PortalTab = 'vendor' | 'marketing' | 'keuangan';

export function VendorPetshopScreen({
  user,
  products,
  petshopSettings,
  adoptionSettings,
  orders,
  adoptionRequests,
  onNavigate,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onSavePetshopSettings,
  onSaveVendorQris,
  onSaveAdminQris,
  onPlacePosOrder,
  onUpdateOrderStatus,
  onUpdateAdoptionStatus,
}: VendorPetshopScreenProps) {
  const defaultTab: PortalTab =
    user.staffRole === 'marketing'
      ? 'marketing'
      : user.staffRole === 'keuangan'
      ? 'keuangan'
      : 'vendor';

  const [activeTab, setActiveTab] = useState<PortalTab>(defaultTab);
  const [notice, setNotice] = useState<string | null>(null);

  // Vendor QRIS upload
  const vendorQrisInputRef = useRef<HTMLInputElement | null>(null);
  const adminShopQrisInputRef = useRef<HTMLInputElement | null>(null);
  const adminAdoptQrisInputRef = useRef<HTMLInputElement | null>(null);
  const posProofInputRef = useRef<HTMLInputElement | null>(null);

  // Camera Scanner & QR Print modals
  const [showCameraScanner, setShowCameraScanner] = useState(false);
  const [printProducts, setPrintProducts] = useState<PetshopProduct[] | null>(null);

  // Vendor POS Cart
  const [posCart, setPosCart] = useState<{ product: PetshopProduct; quantity: number }[]>([]);
  const [posBuyerName, setPosBuyerName] = useState('Pelanggan Gerai');
  const [posContact, setPosContact] = useState('');
  const [posPaymentMethod, setPosPaymentMethod] = useState<PetshopPaymentMethod>('QRIS Vendor');
  const [posProofDataUrl, setPosProofDataUrl] = useState<string | undefined>(undefined);
  const [posSubmitting, setPosSubmitting] = useState(false);

  // New Product Quick Form (Vendor)
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<PetshopProductCategory>('Makanan & Camilan');
  const [newPetCategory, setNewPetCategory] = useState<PetCategory | 'Semua Hewan'>('Kucing');
  const [newPrice, setNewPrice] = useState('45000');
  const [newStock, setNewStock] = useState('25');
  const [newUnit, setNewUnit] = useState('1 kg');
  const [newDesc, setNewDesc] = useState('');
  const [newProductImage, setNewProductImage] = useState<string | undefined>(undefined);
  const newProductFileRef = useRef<HTMLInputElement | null>(null);

  // Marketing Promo Editor
  const [promoDraft, setPromoDraft] = useState(petshopSettings.promoBanner);
  const [storeNameDraft, setStoreNameDraft] = useState(petshopSettings.storeName);

  // Keuangan Proof Preview
  const [previewProofImg, setPreviewProofImg] = useState<string | null>(null);

  const canAccessTab = (tab: PortalTab) => {
    if (user.role === 'admin') return true;
    if (tab === 'vendor') return user.staffRole === 'vendor_petshop' || !user.staffRole;
    if (tab === 'marketing') return user.staffRole === 'marketing';
    if (tab === 'keuangan') return user.staffRole === 'keuangan';
    return false;
  };

  const handleUploadQrisImage = async (
    file: File | undefined,
    handler: (dataUrl: string) => Promise<void>
  ) => {
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file);
      await handler(compressed);
      setNotice('Gambar QRIS pembayaran berhasil disimpan dan disinkronkan.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal memproses gambar QRIS.');
    }
  };

  const addProductToPosCart = (product: PetshopProduct) => {
    setPosCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx !== -1) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: Math.min(99, item.quantity + 1) } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setNotice(`"${product.name}" ditambahkan ke keranjang kasir.`);
  };

  const posSubtotal = useMemo(
    () => posCart.reduce((sum, item) => sum + item.product.priceIdr * item.quantity, 0),
    [posCart]
  );

  const activePosQrisImage =
    posPaymentMethod === 'QRIS Vendor'
      ? petshopSettings.vendorQrisImageDataUrl
      : posPaymentMethod === 'QRIS Admin'
      ? petshopSettings.adminQrisImageDataUrl
      : undefined;

  const handleCheckoutPos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (posCart.length === 0 || posSubmitting) return;
    setPosSubmitting(true);
    try {
      await onPlacePosOrder({
        buyerName: posBuyerName.trim() || 'Pelanggan Gerai',
        contact: posContact.trim() || 'Kasir Langsung',
        shippingAddress: 'Pembelian Langsung Gerai Petshop (Scan QR)',
        items: posCart,
        subtotalIdr: posSubtotal,
        shippingFeeIdr: 0,
        handlingFeeIdr: 0,
        totalIdr: posSubtotal,
        paymentMethod: posPaymentMethod,
        qrisProofDataUrl: posProofDataUrl,
        sourceChannel: 'Scan Kasir Vendor',
      });
      setPosCart([]);
      setPosProofDataUrl(undefined);
      setPosContact('');
      setNotice('Transaksi kasir QR berhasil dicatat dan stok produk diperbarui.');
    } finally {
      setPosSubmitting(false);
    }
  };

  const handleCreateProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const catOpt = PETSHOP_CATEGORY_OPTIONS.find((c) => c.id === newCategory);
    const parsedPrice = Math.max(0, Number(newPrice) || 0);
    const parsedStock = Math.max(0, Number(newStock) || 0);

    await onAddProduct({
      name: newName.trim(),
      category: newCategory,
      petCategory: newPetCategory,
      priceIdr: parsedPrice,
      stock: parsedStock,
      unitLabel: newUnit.trim() || '1 pcs',
      description: newDesc.trim() || 'Produk berkualitas dari mitra supplier Lunea Petshop.',
      status: parsedStock > 0 ? 'Tersedia' : 'Habis',
      imageKey: catOpt?.defaultImageKey || 'food',
      imageDataUrl: newProductImage,
      isFeatured: false,
    });

    setNewName('');
    setNewDesc('');
    setNewProductImage(undefined);
    setShowAddForm(false);
    setNotice('Produk baru supplier berhasil ditambahkan ke katalog.');
  };

  const financeMetrics = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.status !== 'Dibatalkan')
      .reduce((sum, o) => sum + (o.totalIdr || 0), 0);
    const verifiedCount = orders.filter((o) => o.paymentStatus === 'Terverifikasi' || o.status === 'Selesai').length;
    const pendingQrisOrders = orders.filter(
      (o) => (o.paymentMethod === 'QRIS Admin' || o.paymentMethod === 'QRIS Vendor') && o.paymentStatus !== 'Terverifikasi'
    ).length;
    const adoptionProofs = adoptionRequests.filter((r) => Boolean(r.qrisProofDataUrl)).length;
    return { totalRevenue, verifiedCount, pendingQrisOrders, adoptionProofs };
  }, [orders, adoptionRequests]);

  const handleExportFinanceCsv = () => {
    const header = 'ID Pesanan,Tanggal,Pembeli,Kanal,Metode Pembayaran,Status Pembayaran,Status Pesanan,Total IDR,Ringkasan\n';
    const rows = orders
      .map((o) =>
        [
          o.id,
          `"${o.createdAtLabel}"`,
          `"${o.buyerName.replace(/"/g, '""')}"`,
          `"${o.sourceChannel || 'Katalog'}"`,
          `"${o.paymentMethod || 'COD'}"`,
          `"${o.paymentStatus || '-'}"`,
          `"${o.status}"`,
          o.totalIdr,
          `"${o.itemsSummary.replace(/"/g, '""')}"`,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-keuangan-lunea-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen pb-28 md:pb-10 px-gutter-md md:px-gutter-xl pt-gutter-lg max-w-6xl mx-auto space-y-gutter-lg">
      {/* Header */}
      <header className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <div className="flex items-center gap-gutter-xs text-light-primary dark:text-dark-primary font-label text-label-sm uppercase tracking-wider">
            <span className="material-symbols-outlined text-title-md">store</span>
            <span>
              {user.divisionName ||
                (user.staffRole === 'marketing'
                  ? 'Divisi Marketing'
                  : user.staffRole === 'keuangan'
                  ? 'Divisi Keuangan'
                  : 'Portal Mitra Vendor Petshop')}
            </span>
          </div>
          <h1 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface mt-1">
            Workspace Operasional Mitra &amp; Staf
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Masuk sebagai {user.displayName} (@{user.username}) · Kelola QRIS pembayaran, QR label produk, scan kasir kamera, promo, dan verifikasi keuangan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('petshop')}
            className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md flex items-center gap-1 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md">storefront</span>
            Lihat Petshop
          </button>
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="min-h-[44px] px-gutter-md rounded-xl bg-accent text-on-accent font-label text-label-md flex items-center gap-1 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md">admin_panel_settings</span>
              Admin Dashboard
            </button>
          )}
        </div>
      </header>

      {/* Role Workspace Tabs */}
      <div className="flex flex-wrap gap-gutter-xs">
        {canAccessTab('vendor') && (
          <button
            type="button"
            onClick={() => setActiveTab('vendor')}
            className={`min-h-[44px] px-gutter-lg rounded-xl font-label text-label-md flex items-center gap-gutter-xs whitespace-nowrap transition-colors ${
              activeTab === 'vendor'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                : 'bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md">qr_code_scanner</span>
            Vendor Supplier · QR &amp; Kasir
          </button>
        )}
        {canAccessTab('marketing') && (
          <button
            type="button"
            onClick={() => setActiveTab('marketing')}
            className={`min-h-[44px] px-gutter-lg rounded-xl font-label text-label-md flex items-center gap-gutter-xs whitespace-nowrap transition-colors ${
              activeTab === 'marketing'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                : 'bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md">campaign</span>
            Marketing &amp; Promo
          </button>
        )}
        {canAccessTab('keuangan') && (
          <button
            type="button"
            onClick={() => setActiveTab('keuangan')}
            className={`min-h-[44px] px-gutter-lg rounded-xl font-label text-label-md flex items-center gap-gutter-xs whitespace-nowrap transition-colors ${
              activeTab === 'keuangan'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                : 'bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md">account_balance_wallet</span>
            Keuangan &amp; Verifikasi QRIS
          </button>
        )}
      </div>

      {notice && (
        <div className="rounded-xl bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container px-gutter-md py-gutter-sm font-body text-body-md flex items-center justify-between gap-gutter-sm">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-label text-label-sm underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* TAB 1: VENDOR SUPPLIER PETSHOP */}
      {activeTab === 'vendor' && (
        <div className="space-y-gutter-lg">
          {/* Top Grid: Vendor QRIS Upload + Camera QR POS Cart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            {/* Vendor QRIS Card */}
            <section className="lg:col-span-5 rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md">
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  QRIS Pembayaran Vendor Petshop
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Upload gambar QRIS rekening/gerai vendor untuk pembayaran produk di kasir maupun checkout pembeli.
                </p>
              </div>

              <div className="rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 p-gutter-md flex flex-col items-center justify-center text-center min-h-[220px]">
                {petshopSettings.vendorQrisImageDataUrl ? (
                  <img
                    src={petshopSettings.vendorQrisImageDataUrl}
                    alt="QRIS Vendor Petshop"
                    className="max-h-52 rounded-xl object-contain bg-white p-2 border border-light-outline-variant"
                  />
                ) : (
                  <div className="space-y-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="material-symbols-outlined text-4xl">qr_code_2</span>
                    <p className="font-body text-body-sm">Belum ada QRIS Vendor yang diunggah.</p>
                  </div>
                )}
              </div>

              <input
                ref={vendorQrisInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  void handleUploadQrisImage(f, async (dataUrl) => {
                    await onSaveVendorQris(dataUrl);
                  });
                  e.target.value = '';
                }}
              />

              <div className="flex flex-wrap gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => vendorQrisInputRef.current?.click()}
                  className="flex-1 min-h-[44px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md">upload</span>
                  {petshopSettings.vendorQrisImageDataUrl ? 'Ganti Gambar QRIS' : 'Upload QRIS Vendor'}
                </button>
                {petshopSettings.vendorQrisImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => void onSaveVendorQris(null)}
                    className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-dark-error font-label text-label-md"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </section>

            {/* Camera Scan QR POS Checkout Card */}
            <section className="lg:col-span-7 rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Kasir Scan QR Kamera &amp; Keranjang POS
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Scan QR Code produk menggunakan kamera perangkat untuk otomatis masuk ke keranjang dan bayar via QRIS.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCameraScanner(true)}
                  className="min-h-[44px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md">photo_camera</span>
                  Scan QR Kamera
                </button>
              </div>

              {posCart.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center space-y-2">
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Keranjang kasir kosong. Tekan <strong>Scan QR Kamera</strong> atau tombol <strong>+ Keranjang</strong> pada daftar produk di bawah.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleCheckoutPos} className="space-y-gutter-md">
                  <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
                    {posCart.map((item) => (
                      <div
                        key={item.product.id}
                        className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                            {item.product.name}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {formatRupiah(item.product.priceIdr)} × {item.quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-gutter-xs shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setPosCart((prev) =>
                                prev
                                  .map((entry) =>
                                    entry.product.id === item.product.id
                                      ? { ...entry, quantity: entry.quantity - 1 }
                                      : entry
                                  )
                                  .filter((entry) => entry.quantity > 0)
                              )
                            }
                            className="w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high font-title"
                          >
                            -
                          </button>
                          <span className="w-7 text-center font-mono tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => addProductToPosCart(item.product)}
                            className="w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high font-title"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                    <input
                      type="text"
                      value={posBuyerName}
                      onChange={(e) => setPosBuyerName(e.target.value)}
                      placeholder="Nama Pembeli"
                      className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-body-md"
                    />
                    <input
                      type="text"
                      value={posContact}
                      onChange={(e) => setPosContact(e.target.value)}
                      placeholder="No. HP / WhatsApp"
                      className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-body-md"
                    />
                    <select
                      value={posPaymentMethod}
                      onChange={(e) => setPosPaymentMethod(e.target.value as PetshopPaymentMethod)}
                      className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-body-md"
                    >
                      <option value="QRIS Vendor">QRIS Vendor Petshop</option>
                      <option value="QRIS Admin">QRIS Admin Lunea</option>
                      <option value="COD">Tunai / COD</option>
                    </select>
                  </div>

                  {activePosQrisImage && (
                    <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex flex-col sm:flex-row items-center gap-gutter-md">
                      <img
                        src={activePosQrisImage}
                        alt={posPaymentMethod}
                        className="w-36 h-36 object-contain bg-white p-1.5 rounded-xl border border-light-outline-variant shrink-0"
                      />
                      <div className="space-y-gutter-xs">
                        <p className="font-title text-label-lg">
                          Tunjukkan {posPaymentMethod} kepada Pembeli
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Total tagihan: <strong className="tabular-nums">{formatRupiah(posSubtotal)}</strong>
                        </p>
                        <input
                          ref={posProofInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              void compressImageFileToDataUrl(f).then(setPosProofDataUrl);
                            }
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => posProofInputRef.current?.click()}
                          className="min-h-[40px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm"
                        >
                          {posProofDataUrl ? 'Bukti QRIS Terlampir ✓' : 'Lampirkan Bukti QRIS (Opsional)'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-gutter-md pt-1">
                    <div>
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Total Pembayaran
                      </span>
                      <p className="font-headline text-title-lg text-light-primary dark:text-dark-primary tabular-nums">
                        {formatRupiah(posSubtotal)}
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={posSubmitting}
                      className="min-h-[48px] px-gutter-xl rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap"
                    >
                      {posSubmitting ? 'Memproses...' : 'Proses Pembayaran Kasir'}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>

          {/* Supplier Product Catalog + QR Label Printer */}
          <section className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Produk Petshop &amp; Cetak QR Code Harga
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Cetak label QR Code berisi nama produk, harga, dan link langsung ke halaman produk Petshop.
                </p>
              </div>
              <div className="flex flex-wrap gap-gutter-sm shrink-0">
                <button
                  type="button"
                  onClick={() => setPrintProducts(products)}
                  disabled={products.length === 0}
                  className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md flex items-center gap-1 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md">print</span>
                  Cetak Semua QR ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="min-h-[44px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md flex items-center gap-1 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md">add</span>
                  Tambah Produk Supplier
                </button>
              </div>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleCreateProductSubmit}
                className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/40 p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm"
              >
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama Produk"
                  className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as PetshopProductCategory)}
                  className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
                >
                  {PETSHOP_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <select
                  value={newPetCategory}
                  onChange={(e) => setNewPetCategory(e.target.value as PetCategory | 'Semua Hewan')}
                  className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
                >
                  <option value="Semua Hewan">Semua Hewan</option>
                  {PET_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Harga (Rp)"
                  className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
                />
                <input
                  type="number"
                  min={0}
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  placeholder="Stok"
                  className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
                />
                <input
                  type="text"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  placeholder="Satuan (mis. 1 kg)"
                  className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
                />
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Deskripsi singkat produk"
                  className="sm:col-span-2 min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container"
                />
                <div className="flex gap-gutter-xs">
                  <input
                    ref={newProductFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        void compressImageFileToDataUrl(f).then(setNewProductImage);
                      }
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => newProductFileRef.current?.click()}
                    className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                  >
                    {newProductImage ? 'Foto Siap ✓' : 'Foto Produk'}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 min-h-[44px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container-high/40 p-gutter-md flex flex-col justify-between gap-gutter-sm"
                >
                  <div className="flex items-start gap-gutter-sm">
                    <ResilientImage
                      src={product.imageDataUrl || getPetshopProductImage(product.imageKey)}
                      alt={product.name}
                      fallbackIcon="inventory_2"
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {product.category}
                      </p>
                      <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {product.name}
                      </h3>
                      <p className="font-headline text-title-md text-light-primary dark:text-dark-primary tabular-nums">
                        {formatRupiah(product.priceIdr)}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        Stok: {product.stock} · {product.unitLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-gutter-xs pt-1">
                    <button
                      type="button"
                      onClick={() => setPrintProducts([product])}
                      className="flex-1 min-h-[40px] px-gutter-sm rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-sm">qr_code_2</span>
                      Cetak QR
                    </button>
                    <button
                      type="button"
                      onClick={() => addProductToPosCart(product)}
                      className="flex-1 min-h-[40px] px-gutter-sm rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-sm">add_shopping_cart</span>
                      + Kasir
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteProduct(product.id)}
                      className="min-h-[40px] px-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-dark-error"
                      aria-label={`Hapus ${product.name}`}
                    >
                      <span className="material-symbols-outlined text-title-sm">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: MARKETING */}
      {activeTab === 'marketing' && (
        <div className="space-y-gutter-lg">
          <section className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md">
            <h2 className="font-title text-title-md">Pengaturan Kampanye &amp; Promo Banner Petshop</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="space-y-1">
                <span className="font-label text-label-sm">Nama Etalase Toko</span>
                <input
                  type="text"
                  value={storeNameDraft}
                  onChange={(e) => setStoreNameDraft(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high"
                />
              </label>
              <label className="space-y-1">
                <span className="font-label text-label-sm">Banner Promo Utama</span>
                <input
                  type="text"
                  value={promoDraft}
                  onChange={(e) => setPromoDraft(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                void onSavePetshopSettings({
                  ...petshopSettings,
                  storeName: storeNameDraft.trim() || petshopSettings.storeName,
                  promoBanner: promoDraft.trim() || petshopSettings.promoBanner,
                });
                setNotice('Promo & nama etalase Petshop berhasil diperbarui.');
              }}
              className="min-h-[44px] px-gutter-lg rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
            >
              Simpan Kampanye Promo
            </button>
          </section>

          <section className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md">Produk Unggulan &amp; Materi QR Promosi</h2>
              <button
                type="button"
                onClick={() => setPrintProducts(products)}
                className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
              >
                Cetak Materi QR Katalog
              </button>
            </div>
            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                >
                  <div>
                    <p className="font-title text-label-lg">{product.name}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {formatRupiah(product.priceIdr)} · {product.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateProduct(product.id, { isFeatured: !product.isFeatured })
                      }
                      className={`min-h-[40px] px-gutter-md rounded-xl font-label text-label-sm ${
                        product.isFeatured
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      {product.isFeatured ? 'Unggulan Aktif ✓' : 'Jadikan Unggulan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintProducts([product])}
                      className="min-h-[40px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                    >
                      QR Promo
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: KEUANGAN */}
      {activeTab === 'keuangan' && (
        <div className="space-y-gutter-lg">
          {/* Summary Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Omzet Petshop Tercatat
              </p>
              <p className="font-headline text-headline-sm text-light-primary dark:text-dark-primary tabular-nums mt-1">
                {formatRupiah(financeMetrics.totalRevenue)}
              </p>
            </div>
            <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Transaksi Terverifikasi
              </p>
              <p className="font-headline text-headline-sm tabular-nums mt-1">
                {financeMetrics.verifiedCount}
              </p>
            </div>
            <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Menunggu Verifikasi QRIS
              </p>
              <p className="font-headline text-headline-sm tabular-nums mt-1">
                {financeMetrics.pendingQrisOrders}
              </p>
            </div>
            <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Bukti Mahar Adopsi Masuk
              </p>
              <p className="font-headline text-headline-sm tabular-nums mt-1">
                {financeMetrics.adoptionProofs}
              </p>
            </div>
          </div>

          {/* Admin QRIS Settlement Config */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <section className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-sm">
              <h3 className="font-title text-title-sm">QRIS Pembayaran Admin (Petshop)</h3>
              <div className="min-h-[160px] rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center p-3">
                {petshopSettings.adminQrisImageDataUrl ? (
                  <img
                    src={petshopSettings.adminQrisImageDataUrl}
                    alt="QRIS Admin Petshop"
                    className="max-h-36 object-contain bg-white p-1.5 rounded-lg"
                  />
                ) : (
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Belum ada QRIS Admin Petshop
                  </span>
                )}
              </div>
              <input
                ref={adminShopQrisInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  void handleUploadQrisImage(f, async (dataUrl) => {
                    await onSaveAdminQris('petshop', dataUrl);
                  });
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => adminShopQrisInputRef.current?.click()}
                className="w-full min-h-[44px] rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
              >
                Upload / Perbarui QRIS Admin Petshop
              </button>
            </section>

            <section className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-sm">
              <h3 className="font-title text-title-sm">QRIS Mahar &amp; Admin (Pets Adoption)</h3>
              <div className="min-h-[160px] rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center p-3">
                {adoptionSettings.adminQrisImageDataUrl ? (
                  <img
                    src={adoptionSettings.adminQrisImageDataUrl}
                    alt="QRIS Admin Adopsi"
                    className="max-h-36 object-contain bg-white p-1.5 rounded-lg"
                  />
                ) : (
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Belum ada QRIS Mahar Adopsi
                  </span>
                )}
              </div>
              <input
                ref={adminAdoptQrisInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  void handleUploadQrisImage(f, async (dataUrl) => {
                    await onSaveAdminQris('adoption', dataUrl);
                  });
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => adminAdoptQrisInputRef.current?.click()}
                className="w-full min-h-[44px] rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
              >
                Upload / Perbarui QRIS Mahar Adopsi
              </button>
            </section>
          </div>

          {/* Orders & QRIS Proof Ledger */}
          <section className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h3 className="font-title text-title-md">Verifikasi Pembayaran Pesanan Petshop</h3>
              <button
                type="button"
                onClick={handleExportFinanceCsv}
                className="min-h-[44px] px-gutter-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-title-md">download</span>
                Ekspor CSV Keuangan
              </button>
            </div>

            {orders.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Belum ada transaksi pesanan masuk.
              </p>
            ) : (
              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="py-gutter-sm flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm"
                  >
                    <div className="space-y-0.5">
                      <p className="font-title text-label-lg">
                        {order.buyerName} ·{' '}
                        <span className="text-light-primary dark:text-dark-primary tabular-nums">
                          {formatRupiah(order.totalIdr)}
                        </span>
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {order.itemsSummary}
                      </p>
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {order.createdAtLabel} · {order.sourceChannel || 'Katalog'} · {order.paymentMethod || 'COD'} ·{' '}
                        {order.paymentStatus || 'Menunggu Verifikasi'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                      {order.qrisProofDataUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewProofImg(order.qrisProofDataUrl || null)}
                          className="min-h-[40px] px-gutter-sm rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                        >
                          Lihat Bukti QRIS
                        </button>
                      )}
                      {order.paymentStatus !== 'Terverifikasi' && (
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateOrderStatus(order.id, 'Diproses', 'Terverifikasi')
                          }
                          className="min-h-[40px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
                        >
                          Verifikasi Lunas
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Adoption QRIS Proofs */}
          {adoptionRequests.some((r) => Boolean(r.qrisProofDataUrl)) && (
            <section className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-sm">
              <h3 className="font-title text-title-md">Verifikasi QRIS Mahar Adopsi Hewan</h3>
              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {adoptionRequests
                  .filter((r) => Boolean(r.qrisProofDataUrl))
                  .map((req) => (
                    <div
                      key={req.id}
                      className="py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                    >
                      <div>
                        <p className="font-title text-label-lg">
                          Adopsi {req.petName} — {req.applicantName}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Status Pembayaran: {req.paymentStatus || 'Menunggu Verifikasi'} · Status Adopsi: {req.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-gutter-xs shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewProofImg(req.qrisProofDataUrl || null)}
                          className="min-h-[40px] px-gutter-sm rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                        >
                          Bukti QRIS
                        </button>
                        {req.paymentStatus !== 'Terverifikasi' && (
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateAdoptionStatus(req.petId, req.id, req.status, 'Terverifikasi')
                            }
                            className="min-h-[40px] px-gutter-md rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
                          >
                            Verifikasi Mahar
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>
      )}

      {showCameraScanner && (
        <QrCameraScannerModal
          title="Scan QR Produk ke Keranjang Kasir"
          subtitle="Scan label QR Code produk Petshop untuk langsung masuk ke keranjang POS."
          products={products}
          onDetectedProduct={(product) => {
            addProductToPosCart(product);
          }}
          onClose={() => setShowCameraScanner(false)}
        />
      )}

      {printProducts && (
        <QrProductPrintModal
          products={printProducts}
          onClose={() => setPrintProducts(null)}
        />
      )}

      {previewProofImg && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-gutter-md"
          onClick={() => setPreviewProofImg(null)}
        >
          <div
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-2xl p-gutter-md max-w-md w-full space-y-gutter-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-sm">Bukti Pembayaran QRIS</h3>
              <button
                type="button"
                onClick={() => setPreviewProofImg(null)}
                className="w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <img
              src={previewProofImg}
              alt="Bukti Pembayaran QRIS"
              className="w-full max-h-[65vh] object-contain rounded-xl bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
