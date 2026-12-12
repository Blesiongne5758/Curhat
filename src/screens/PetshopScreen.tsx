import { useEffect, useMemo, useRef, useState } from 'react';
import { QrCameraScannerModal } from '../components/QrCameraScannerModal';
import { QrProductPrintModal } from '../components/QrProductPrintModal';
import { ResilientImage } from '../components/ResilientImage';
import {
  PET_CATEGORY_OPTIONS,
  PETSHOP_CATEGORY_OPTIONS,
  formatRupiah,
  getPetshopProductImage,
} from '../data/luneaAssets';
import { compressImageFileToDataUrl } from '../lib/imageUpload';
import type {
  PetCategory,
  PetshopOrder,
  PetshopPaymentMethod,
  PetshopProduct,
  PetshopProductCategory,
  PetshopSettings,
  ScreenId,
  UserProfile,
} from '../types/lunea';

interface PetshopScreenProps {
  user: UserProfile;
  products: PetshopProduct[];
  settings: PetshopSettings;
  orders: PetshopOrder[];
  initialProductId?: string | null;
  onClearInitialProduct?: () => void;
  onNavigate: (screen: ScreenId) => void;
  onPlaceOrder: (payload: {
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
    sourceChannel?: 'Katalog' | 'Scan Kasir Vendor';
  }) => Promise<void>;
}

interface CartEntry {
  productId: string;
  quantity: number;
}

const ORDER_STATUS_STYLES: Record<PetshopOrder['status'], string> = {
  Menunggu: 'bg-warning-container text-on-warning-container',
  Diproses: 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container',
  Dikirim: 'bg-accent-container text-on-accent-container',
  Selesai: 'bg-success-container text-on-success-container',
  Dibatalkan: 'bg-light-error-container text-light-on-error-container',
};

export function PetshopScreen({
  user,
  products,
  settings,
  orders,
  initialProductId,
  onClearInitialProduct,
  onNavigate,
  onPlaceOrder,
}: PetshopScreenProps) {
  const [activeTab, setActiveTab] = useState<'katalog' | 'pesanan'>('katalog');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | PetshopProductCategory>('Semua');
  const [selectedPetType, setSelectedPetType] = useState<'Semua Hewan' | PetCategory>('Semua Hewan');
  const [searchQuery, setSearchQuery] = useState('');

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [showCartModal, setShowCartModal] = useState(false);
  const [previewProduct, setPreviewProduct] = useState<PetshopProduct | null>(null);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [qrViewProduct, setQrViewProduct] = useState<PetshopProduct | null>(null);

  const [buyerName, setBuyerName] = useState(user.displayName || 'Dreamer');
  const [contact, setContact] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PetshopPaymentMethod>(() =>
    settings.vendorQrisImageDataUrl
      ? 'QRIS Vendor'
      : settings.adminQrisImageDataUrl
      ? 'QRIS Admin'
      : 'COD'
  );
  const [qrisProofDataUrl, setQrisProofDataUrl] = useState<string | undefined>(undefined);
  const [proofError, setProofError] = useState<string | null>(null);
  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccessBanner, setOrderSuccessBanner] = useState(false);

  useEffect(() => {
    setBuyerName((prev) => prev || user.displayName || 'Dreamer');
  }, [user.displayName]);

  useEffect(() => {
    if (!initialProductId) return;
    const found = products.find(
      (p) => p.id === initialProductId || p.id.toLowerCase() === initialProductId.toLowerCase()
    );
    if (found) {
      setActiveTab('katalog');
      setPreviewProduct(found);
      onClearInitialProduct?.();
    }
  }, [initialProductId, products, onClearInitialProduct]);

  useEffect(() => {
    if (!previewProduct) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewProduct(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewProduct]);

  const getProductSrc = (product: PetshopProduct) =>
    product.imageDataUrl || getPetshopProductImage(product.imageKey);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (selectedCategory !== 'Semua' && product.category !== selectedCategory) {
        return false;
      }
      if (
        selectedPetType !== 'Semua Hewan' &&
        product.petCategory !== 'Semua Hewan' &&
        product.petCategory !== selectedPetType
      ) {
        return false;
      }
      if (q) {
        const hay = `${product.name} ${product.description} ${product.category} ${product.petCategory} ${product.unitLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, selectedCategory, selectedPetType, searchQuery]);

  const myOrders = useMemo(
    () => orders.filter((o) => o.buyerId === user.uid || o.buyerId === 'me' || o.buyerId === 'local-dreamer'),
    [orders, user.uid]
  );

  const cartWithProducts = useMemo(() => {
    const list: { product: PetshopProduct; quantity: number }[] = [];
    for (const entry of cart) {
      const product = products.find((p) => p.id === entry.productId);
      if (!product || product.status === 'Habis' || product.stock <= 0) continue;
      list.push({
        product,
        quantity: Math.max(1, Math.min(product.stock, entry.quantity)),
      });
    }
    return list;
  }, [cart, products]);

  const totalCartItems = useMemo(
    () => cartWithProducts.reduce((sum, item) => sum + item.quantity, 0),
    [cartWithProducts]
  );

  const subtotalIdr = useMemo(
    () => cartWithProducts.reduce((sum, item) => sum + item.product.priceIdr * item.quantity, 0),
    [cartWithProducts]
  );

  const isFreeShipping =
    settings.freeShippingMinIdr > 0 && subtotalIdr >= settings.freeShippingMinIdr;

  const shippingFeeIdr =
    cartWithProducts.length === 0 ? 0 : isFreeShipping ? 0 : settings.shippingFeeIdr;
  const handlingFeeIdr = cartWithProducts.length === 0 ? 0 : settings.handlingFeeIdr;
  const grandTotalIdr = subtotalIdr + shippingFeeIdr + handlingFeeIdr;

  const getQtyInCart = (productId: string) =>
    cartWithProducts.find((c) => c.product.id === productId)?.quantity ?? 0;

  const handleAddToCart = (product: PetshopProduct) => {
    if (!settings.isOpen || product.status === 'Habis' || product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: Math.min(product.stock, item.quantity + 1) }
            : item
        );
      }
      return [...prev, { productId: product.id, quantity: 1 }];
    });
  };

  const handleSetQty = (product: PetshopProduct, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== product.id));
      return;
    }
    const clamped = Math.min(product.stock, nextQty);
    setCart((prev) =>
      prev.map((item) =>
        item.productId === product.id ? { ...item, quantity: clamped } : item
      )
    );
  };

  const activeQrisImage =
    paymentMethod === 'QRIS Vendor'
      ? settings.vendorQrisImageDataUrl
      : paymentMethod === 'QRIS Admin'
      ? settings.adminQrisImageDataUrl
      : undefined;

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setQrisProofDataUrl(compressed);
    } catch (err) {
      setProofError(err instanceof Error ? err.message : 'Gagal membaca file bukti pembayaran.');
    } finally {
      if (proofInputRef.current) proofInputRef.current.value = '';
    }
  };

  const handleSubmitOrder = async () => {
    if (!settings.isOpen || cartWithProducts.length === 0) return;
    const trimmedContact = contact.trim();
    const trimmedAddress = shippingAddress.trim();
    if (trimmedContact.length < 4) {
      setOrderError('Masukkan nomor WhatsApp atau kontak aktif minimal 4 karakter.');
      return;
    }
    if (trimmedAddress.length < 6) {
      setOrderError('Masukkan alamat pengiriman lengkap.');
      return;
    }
    setOrderError(null);
    setSubmittingOrder(true);
    try {
      await onPlaceOrder({
        buyerName: buyerName.trim() || user.displayName || 'Dreamer',
        contact: trimmedContact,
        shippingAddress: trimmedAddress,
        note: orderNote.trim() || undefined,
        items: cartWithProducts,
        subtotalIdr,
        shippingFeeIdr,
        handlingFeeIdr,
        totalIdr: grandTotalIdr,
        paymentMethod,
        qrisProofDataUrl,
        sourceChannel: 'Katalog',
      });
      setCart([]);
      setOrderNote('');
      setQrisProofDataUrl(undefined);
      setShowCartModal(false);
      setOrderSuccessBanner(true);
      setActiveTab('pesanan');
      window.setTimeout(() => setOrderSuccessBanner(false), 4000);
    } catch (err) {
      setOrderError(
        err instanceof Error ? err.message : 'Gagal mengirim pesanan. Silakan coba lagi.'
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div className="w-full flex flex-col">
      {/* Top Header */}
      <header className="flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            aria-label="Kembali ke Beranda"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <span
            className="material-symbols-outlined material-symbols-filled text-headline-md text-light-primary dark:text-dark-primary shrink-0"
            aria-hidden="true"
          >
            storefront
          </span>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
            {settings.storeName || 'Lunea Petshop'}
          </h1>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={() => setShowScannerModal(true)}
            aria-label="Scan QR Produk"
            title="Scan QR Produk dari Kamera"
            className="inline-flex items-center gap-1 px-3 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:text-light-primary transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              qr_code_scanner
            </span>
            <span className="hidden sm:inline font-label text-label-md">Scan QR</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('pets')}
            aria-label="Buka Pets Adoption"
            title="Buka Pets Adoption"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary transition-colors"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              pets
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowCartModal(true)}
            aria-label={`Buka Keranjang (${totalCartItems} item)`}
            className="relative inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              shopping_bag
            </span>
            {totalCartItems > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-accent text-on-accent font-label text-label-sm flex items-center justify-center tabular-nums shadow-xs">
                {totalCartItems}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-28 md:pb-gutter-xl max-w-6xl w-full">
        {/* Store Status / Promo Banner */}
        <section
          aria-label="Informasi Toko"
          className={`rounded-xl border p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm ${
            settings.isOpen
              ? 'bg-light-secondary-container/50 dark:bg-dark-secondary-container/40 border-light-outline-variant dark:border-dark-outline-variant'
              : 'bg-light-error-container/60 dark:bg-light-error-container/25 border-light-error/40'
          }`}
        >
          <div className="flex items-start sm:items-center gap-gutter-sm">
            <span
              className={`material-symbols-outlined text-headline-sm shrink-0 ${
                settings.isOpen
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-error'
              }`}
              aria-hidden="true"
            >
              {settings.isOpen ? 'local_shipping' : 'store_mall_directory'}
            </span>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-gutter-xs flex-wrap">
                <span
                  className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                    settings.isOpen
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-error-container text-light-on-error-container'
                  }`}
                >
                  {settings.isOpen ? 'Toko Buka' : 'Toko Tutup Sementara'}
                </span>
                <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {settings.isOpen
                    ? settings.promoBanner
                    : 'Pemesanan ditutup sementara oleh Admin. Kamu tetap dapat melihat katalog produk.'}
                </p>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Ongkir standar {formatRupiah(settings.shippingFeeIdr)}
                {settings.freeShippingMinIdr > 0
                  ? ` · Gratis ongkir min. belanja ${formatRupiah(settings.freeShippingMinIdr)}`
                  : ''}
                {settings.handlingFeeIdr > 0
                  ? ` · Biaya pengemasan ${formatRupiah(settings.handlingFeeIdr)}`
                  : ''}
              </p>
            </div>
          </div>

          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="min-h-[38px] px-gutter-md rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-primary dark:text-dark-primary shrink-0 self-start sm:self-center"
            >
              Kelola di Admin
            </button>
          )}
        </section>

        {orderSuccessBanner && (
          <div
            role="status"
            className="rounded-xl bg-success-container text-on-success-container px-gutter-lg py-gutter-md flex items-center gap-gutter-sm shadow-xs"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              check_circle
            </span>
            <p className="font-body text-body-md">
              Pesanan Petshop berhasil dikirim! Pantau status pesananmu di bawah ini.
            </p>
          </div>
        )}

        {/* Mode Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div
            role="tablist"
            aria-label="Menu Petshop"
            className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-sm w-full"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'katalog'}
              onClick={() => setActiveTab('katalog')}
              className={`min-h-[40px] py-gutter-sm px-gutter-md rounded-full text-center transition-colors ${
                activeTab === 'katalog'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span className="font-label text-label-md">Katalog Produk</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pesanan'}
              onClick={() => setActiveTab('pesanan')}
              className={`min-h-[40px] py-gutter-sm px-gutter-md rounded-full text-center transition-colors ${
                activeTab === 'pesanan'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span className="font-label text-label-md">
                Pesanan Saya{myOrders.length > 0 ? ` (${myOrders.length})` : ''}
              </span>
            </button>
          </div>

          {activeTab === 'katalog' && (
            <div className="relative w-full sm:w-72">
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari pakan, vitamin, mainan..."
                aria-label="Cari produk petshop"
                className="w-full min-h-[42px] pl-10 pr-gutter-md rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>
          )}
        </div>

        {/* Tab 1: Product Catalog */}
        {activeTab === 'katalog' && (
          <div className="flex flex-col gap-gutter-md">
            {/* Product Category Filter */}
            <div
              role="group"
              aria-label="Kategori Produk"
              className="flex items-center gap-gutter-xs overflow-x-auto pb-1"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === 'Semua'}
                onClick={() => setSelectedCategory('Semua')}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full border shrink-0 transition-colors ${
                  selectedCategory === 'Semua'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary shadow-xs'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  apps
                </span>
                <span className="font-label text-label-md whitespace-nowrap">
                  Semua ({products.length})
                </span>
              </button>

              {PETSHOP_CATEGORY_OPTIONS.map((cat) => {
                const selected = selectedCategory === cat.id;
                const count = products.filter((p) => p.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full border shrink-0 transition-colors ${
                      selected
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary shadow-xs'
                        : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                      {cat.icon}
                    </span>
                    <span className="font-label text-label-md whitespace-nowrap">
                      {cat.label}
                      {count > 0 ? ` (${count})` : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Pet Type Sub-Filter */}
            <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 mr-1">
                Untuk:
              </span>
              <button
                type="button"
                aria-pressed={selectedPetType === 'Semua Hewan'}
                onClick={() => setSelectedPetType('Semua Hewan')}
                className={`min-h-[34px] px-gutter-md rounded-full border shrink-0 font-label text-label-sm transition-colors ${
                  selectedPetType === 'Semua Hewan'
                    ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary/30'
                    : 'bg-transparent border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                Semua Hewan
              </button>
              {PET_CATEGORY_OPTIONS.map((petOpt) => (
                <button
                  key={petOpt.id}
                  type="button"
                  aria-pressed={selectedPetType === petOpt.id}
                  onClick={() => setSelectedPetType(petOpt.id)}
                  className={`min-h-[34px] px-gutter-md rounded-full border shrink-0 font-label text-label-sm transition-colors ${
                    selectedPetType === petOpt.id
                      ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary/30'
                      : 'bg-transparent border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {petOpt.label}
                </button>
              ))}
            </div>

            {/* Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  aria-hidden="true"
                >
                  inventory_2
                </span>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Belum ada produk yang cocok dengan filter pencarianmu.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('Semua');
                    setSelectedPetType('Semua Hewan');
                    setSearchQuery('');
                  }}
                  className="min-h-[40px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                {filteredProducts.map((product) => {
                  const qtyInCart = getQtyInCart(product.id);
                  const isUnavailable = product.status === 'Habis' || product.stock <= 0;
                  return (
                    <article
                      key={product.id}
                      className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative group">
                          <button
                            type="button"
                            onClick={() => setPreviewProduct(product)}
                            aria-label={`Lihat foto ${product.name} ke layar penuh`}
                            className="block w-full cursor-zoom-in focus:outline-none"
                          >
                            <ResilientImage
                              src={getProductSrc(product)}
                              alt={product.name}
                              fallbackIcon="storefront"
                              className={`w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                                isUnavailable ? 'grayscale opacity-75' : ''
                              }`}
                            />
                            <span
                              aria-hidden="true"
                              className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-xs shadow-sm"
                            >
                              <span className="material-symbols-outlined text-title-sm">
                                fullscreen
                              </span>
                            </span>
                          </button>

                          <span
                            className={`pointer-events-none absolute top-3 left-3 px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                              isUnavailable
                                ? 'bg-light-error-container text-light-on-error-container'
                                : 'bg-light-surface-container-lowest/90 text-light-on-surface'
                            }`}
                          >
                            {isUnavailable ? 'Stok Habis' : `Stok ${product.stock}`}
                          </span>

                          {product.isFeatured && !isUnavailable && (
                            <span className="pointer-events-none absolute top-3 right-3 px-gutter-sm py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm shadow-xs">
                              Favorit
                            </span>
                          )}
                        </div>

                        <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                          <div className="flex items-center justify-between gap-gutter-xs flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                              {product.category}
                            </span>
                            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {product.petCategory} · {product.unitLabel}
                            </span>
                          </div>

                          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                            {product.name}
                          </h2>

                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty line-clamp-2">
                            {product.description}
                          </p>
                        </div>
                      </div>

                      <footer className="px-gutter-lg pb-gutter-lg pt-gutter-xs flex items-center justify-between gap-gutter-sm">
                        <p className="font-headline text-title-lg text-light-primary dark:text-dark-primary tabular-nums">
                          {formatRupiah(product.priceIdr)}
                        </p>

                        {qtyInCart > 0 ? (
                          <div className="inline-flex items-center gap-gutter-xs bg-light-surface-container dark:bg-dark-surface-container-high rounded-full p-1">
                            <button
                              type="button"
                              aria-label={`Kurangi jumlah ${product.name}`}
                              onClick={() => handleSetQty(product, qtyInCart - 1)}
                              className="w-8 h-8 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface dark:text-dark-on-surface"
                            >
                              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                remove
                              </span>
                            </button>
                            <span className="min-w-[24px] text-center font-label text-label-md tabular-nums">
                              {qtyInCart}
                            </span>
                            <button
                              type="button"
                              disabled={!settings.isOpen || qtyInCart >= product.stock}
                              aria-label={`Tambah jumlah ${product.name}`}
                              onClick={() => handleSetQty(product, qtyInCart + 1)}
                              className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center disabled:opacity-40"
                            >
                              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                add
                              </span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!settings.isOpen || isUnavailable}
                            onClick={() => handleAddToCart(product)}
                            className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-gutter-md rounded-full font-label text-label-md transition-colors ${
                              !settings.isOpen || isUnavailable
                                ? 'bg-light-surface-container-high text-light-on-surface-variant cursor-not-allowed'
                                : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container shadow-xs'
                            }`}
                          >
                            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                              add_shopping_cart
                            </span>
                            <span>{isUnavailable ? 'Habis' : 'Tambah'}</span>
                          </button>
                        )}
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: My Orders */}
        {activeTab === 'pesanan' && (
          <section aria-label="Daftar Pesanan Petshop" className="flex flex-col gap-gutter-md">
            {myOrders.length === 0 ? (
              <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  aria-hidden="true"
                >
                  receipt_long
                </span>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Kamu belum memiliki pesanan Petshop. Yuk pilih kebutuhan terbaik untuk sahabat berbulumu!
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('katalog')}
                  className="min-h-[42px] px-gutter-lg rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                >
                  Jelajahi Katalog
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {myOrders.map((order) => (
                  <article
                    key={order.id}
                    className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div>
                        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {order.createdAtLabel} · {order.totalItemsCount} item
                        </p>
                        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {order.buyerName}
                        </h2>
                      </div>
                      <span
                        className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm shrink-0 ${
                          ORDER_STATUS_STYLES[order.status]
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {order.itemsSummary}
                    </p>

                    <div className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-col gap-0.5">
                      <span>Tujuan: {order.shippingAddress}</span>
                      <span>Kontak: {order.contact}</span>
                      <span>
                        Pembayaran: {order.paymentMethod || 'COD'} · {order.paymentStatus || 'COD'}
                      </span>
                      {order.note && <span>Catatan: {order.note}</span>}
                    </div>

                    <div className="pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
                      <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Total Pembayaran
                      </span>
                      <span className="font-headline text-title-md text-light-primary dark:text-dark-primary tabular-nums">
                        {formatRupiah(order.totalIdr)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Sticky Bottom Cart Bar when items are in cart */}
      {totalCartItems > 0 && activeTab === 'katalog' && !showCartModal && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-2rem)] max-w-md">
          <button
            type="button"
            onClick={() => setShowCartModal(true)}
            className="w-full min-h-[52px] px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-lg flex items-center justify-between gap-gutter-sm hover:bg-light-primary-container transition-colors"
          >
            <span className="inline-flex items-center gap-gutter-xs font-label text-label-lg">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                shopping_bag
              </span>
              {totalCartItems} Produk di Keranjang
            </span>
            <span className="font-headline text-title-md tabular-nums">
              {formatRupiah(subtotalIdr)} →
            </span>
          </button>
        </div>
      )}

      {/* Fullscreen Product Photo Preview Modal */}
      {previewProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex flex-col items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${previewProduct.name}`}
          onClick={() => setPreviewProduct(null)}
        >
          <button
            type="button"
            aria-label="Tutup pratinjau produk"
            onClick={() => setPreviewProduct(null)}
            className="fixed top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              close
            </span>
          </button>

          <div
            className="max-w-4xl w-full flex flex-col items-center gap-gutter-md"
            onClick={(e) => e.stopPropagation()}
          >
            <ResilientImage
              src={getProductSrc(previewProduct)}
              alt={previewProduct.name}
              fallbackIcon="storefront"
              className="max-w-full max-h-[72vh] w-auto h-auto object-contain rounded-xl shadow-2xl"
            />

            <div className="w-full max-w-xl rounded-xl bg-white/10 border border-white/15 backdrop-blur-md px-gutter-lg py-gutter-md text-white flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-headline text-title-lg text-white">
                    {previewProduct.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 font-label text-label-sm">
                    {previewProduct.unitLabel}
                  </span>
                </div>
                <p className="font-body text-body-sm text-white/80 mt-0.5">
                  {previewProduct.description}
                </p>
                <p className="font-headline text-title-md text-emerald-200 mt-1 tabular-nums">
                  {formatRupiah(previewProduct.priceIdr)} · Stok {previewProduct.stock}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                <button
                  type="button"
                  onClick={() => setQrViewProduct(previewProduct)}
                  className="min-h-[42px] px-gutter-md rounded-full bg-white/20 hover:bg-white/30 text-white font-label text-label-md inline-flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">qr_code_2</span>
                  QR Produk
                </button>
                {settings.isOpen &&
                  previewProduct.status === 'Tersedia' &&
                  previewProduct.stock > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        handleAddToCart(previewProduct);
                        setPreviewProduct(null);
                        setShowCartModal(true);
                      }}
                      className="min-h-[42px] px-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-md shrink-0"
                    >
                      + Keranjang
                    </button>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart & Checkout Modal */}
      {showCartModal && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang Belanja Petshop"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                  shopping_bag
                </span>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Keranjang Belanja
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup keranjang"
                onClick={() => setShowCartModal(false)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {cartWithProducts.length === 0 ? (
              <div className="py-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-headline-lg text-light-on-surface-variant" aria-hidden="true">
                  shopping_cart
                </span>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Keranjang belanjamu masih kosong.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-gutter-sm">
                  {cartWithProducts.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm flex items-center justify-between gap-gutter-sm"
                    >
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <ResilientImage
                          src={getProductSrc(product)}
                          alt={product.name}
                          fallbackIcon="storefront"
                          className="w-12 h-12 rounded-md object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                            {product.name}
                          </p>
                          <p className="font-body text-body-sm text-light-primary dark:text-dark-primary tabular-nums">
                            {formatRupiah(product.priceIdr)} · {product.unitLabel}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Kurangi ${product.name}`}
                          onClick={() => handleSetQty(product, quantity - 1)}
                          className="w-7 h-7 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                            remove
                          </span>
                        </button>
                        <span className="min-w-[20px] text-center font-label text-label-md tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          disabled={quantity >= product.stock}
                          aria-label={`Tambah ${product.name}`}
                          onClick={() => handleSetQty(product, quantity + 1)}
                          className="w-7 h-7 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center disabled:opacity-40"
                        >
                          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                            add
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Price Summary */}
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex flex-col gap-1.5 text-body-sm">
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Subtotal ({totalCartItems} item)
                    </span>
                    <span className="tabular-nums">{formatRupiah(subtotalIdr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Ongkos Kirim {isFreeShipping ? '(Gratis Ongkir!)' : ''}
                    </span>
                    <span className="tabular-nums">
                      {isFreeShipping ? 'Rp 0' : formatRupiah(shippingFeeIdr)}
                    </span>
                  </div>
                  {handlingFeeIdr > 0 && (
                    <div className="flex justify-between">
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Biaya Pengemasan
                      </span>
                      <span className="tabular-nums">{formatRupiah(handlingFeeIdr)}</span>
                    </div>
                  )}
                  <div className="pt-1.5 mt-1 border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-between font-title text-title-md">
                    <span>Total Pembayaran</span>
                    <span className="text-light-primary dark:text-dark-primary tabular-nums">
                      {formatRupiah(grandTotalIdr)}
                    </span>
                  </div>
                </div>

                {/* Checkout Shipping Fields */}
                <div className="flex flex-col gap-gutter-sm">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">Nama Penerima</span>
                    <input
                      type="text"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Nama lengkap penerima"
                      className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">Nomor WhatsApp / Kontak</span>
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">Alamat Pengiriman</span>
                    <textarea
                      rows={2}
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="Jalan, nomor rumah, kecamatan, kota..."
                      className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">Catatan (Opsional)</span>
                    <input
                      type="text"
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="Contoh: Titip di pos satpam"
                      className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                    />
                  </label>
                </div>

                {/* Payment Method & QRIS Display + Proof Upload */}
                <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-md">Metode Pembayaran</span>
                  <div className="grid grid-cols-3 gap-gutter-xs">
                    {(['QRIS Vendor', 'QRIS Admin', 'COD'] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`min-h-[38px] px-2 rounded-lg font-label text-label-sm border transition-colors ${
                          paymentMethod === method
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>

                  {paymentMethod !== 'COD' && (
                    <div className="space-y-gutter-xs pt-1">
                      {activeQrisImage ? (
                        <div className="rounded-xl bg-white p-3 border border-light-outline-variant flex flex-col items-center gap-1.5 text-center">
                          <img
                            src={activeQrisImage}
                            alt={`QRIS ${paymentMethod}`}
                            className="max-h-44 object-contain rounded-lg"
                          />
                          <span className="font-body text-body-sm text-neutral-700">
                            Scan {paymentMethod} sebesar {formatRupiah(grandTotalIdr)}, lalu upload bukti bayar di bawah.
                          </span>
                        </div>
                      ) : (
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          QRIS {paymentMethod} belum diunggah. Kamu tetap bisa mengunggah bukti transfer atau memilih COD.
                        </p>
                      )}

                      <input
                        ref={proofInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleProofFileChange(e)}
                        className="hidden"
                      />
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => proofInputRef.current?.click()}
                          className="min-h-[38px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm inline-flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">upload_file</span>
                          {qrisProofDataUrl ? 'Ganti Bukti QRIS' : 'Upload Bukti QRIS'}
                        </button>
                        {qrisProofDataUrl && (
                          <button
                            type="button"
                            onClick={() => setQrisProofDataUrl(undefined)}
                            className="min-h-[38px] px-gutter-sm rounded-full text-light-error font-label text-label-sm"
                          >
                            Hapus Bukti
                          </button>
                        )}
                      </div>
                      {qrisProofDataUrl && (
                        <img
                          src={qrisProofDataUrl}
                          alt="Pratinjau bukti bayar QRIS"
                          className="w-24 h-24 object-cover rounded-lg border border-light-outline-variant"
                        />
                      )}
                      {proofError && (
                        <p className="font-body text-body-sm text-light-error">{proofError}</p>
                      )}
                    </div>
                  )}
                </div>

                {orderError && (
                  <p className="font-body text-body-sm text-light-error">{orderError}</p>
                )}

                <button
                  type="button"
                  disabled={!settings.isOpen || submittingOrder}
                  onClick={() => void handleSubmitOrder()}
                  className="w-full min-h-[46px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50"
                >
                  {submittingOrder
                    ? 'Memproses Pesanan...'
                    : `Buat Pesanan (${formatRupiah(grandTotalIdr)})`}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Camera QR Scanner Modal */}
      {showScannerModal && (
        <QrCameraScannerModal
          products={products}
          onDetectedProduct={(product) => {
            setShowScannerModal(false);
            setActiveTab('katalog');
            setPreviewProduct(product);
          }}
          onClose={() => setShowScannerModal(false)}
        />
      )}

      {/* Single Product QR Label Modal */}
      {qrViewProduct && (
        <QrProductPrintModal
          products={[qrViewProduct]}
          onClose={() => setQrViewProduct(null)}
        />
      )}
    </div>
  );
}
