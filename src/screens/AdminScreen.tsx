import { useEffect, useRef, useState } from 'react';
import { AdminChristmasSettingsPanel } from '../components/AdminChristmasSettingsPanel';
import { AdminEloraPodcastPanel } from '../components/AdminEloraPodcastPanel';
import { AdminMapSettingsPanel } from '../components/AdminMapSettingsPanel';
import { NeonHeartLoader } from '../components/NeonHeartLoader';
import { QrProductPrintModal } from '../components/QrProductPrintModal';
import { ResilientImage } from '../components/ResilientImage';
import {
  ADMIN_USER_LIST,
  PET_CATEGORY_OPTIONS,
  PETSHOP_CATEGORY_OPTIONS,
  formatRupiah,
  getPetCategory,
  getPetImage,
  getPetshopProductImage,
} from '../data/luneaAssets';
import { compressImageFileToDataUrl } from '../lib/imageUpload';
import type { EloraFeatureCommandId } from '../types/eloraActions';
import type {
  AdminAnalyticsSummary,
  AdminUserEntry,
  AdoptionRequest,
  AdoptionSettings,
  ChristmasThemeSettings,
  EloraPodcastSettings,
  FavoriteLocationPost,
  MapSettings,
  ModerationReport,
  PetCategory,
  PetListing,
  PetshopOrder,
  PetshopOrderStatus,
  PetshopProduct,
  PetshopProductCategory,
  PetshopProductImageKey,
  PetshopSettings,
  ScreenId,
  StaffAccount,
  StaffRole,
} from '../types/lunea';

interface AdminScreenProps {
  isCloudAdmin: boolean;
  pets: PetListing[];
  adoptionRequests: AdoptionRequest[];
  adminUsers: AdminUserEntry[];
  reports: ModerationReport[];
  adoptionSettings: AdoptionSettings;
  petshopProducts: PetshopProduct[];
  petshopSettings: PetshopSettings;
  petshopOrders: PetshopOrder[];
  analytics: AdminAnalyticsSummary | null;
  analyticsLoading: boolean;
  onRefreshAnalytics: () => Promise<void>;
  onNavigate: (screen: ScreenId) => void;
  onAddPet: (data: {
    name: string;
    category: PetCategory;
    gender: 'male' | 'female';
    meta: string;
    location: string;
    feeLabel: string;
    description: string;
    status: PetListing['status'];
    imageKey: PetListing['imageKey'];
    imageDataUrl?: string;
  }) => Promise<void>;
  onUpdatePet: (
    petId: string,
    data: {
      name: string;
      category: PetCategory;
      gender: 'male' | 'female';
      meta: string;
      location: string;
      feeLabel: string;
      description: string;
      status: PetListing['status'];
      imageKey: PetListing['imageKey'];
      imageDataUrl?: string;
    }
  ) => Promise<void>;
  onDeletePet: (petId: string) => Promise<void>;
  onUpdateAdoptionStatus: (
    petId: string,
    requestId: string,
    status: AdoptionRequest['status'],
    paymentStatus?: AdoptionRequest['paymentStatus']
  ) => Promise<void>;
  onSaveSettings: (settings: AdoptionSettings) => Promise<void>;
  onSaveAdminQris: (target: 'petshop' | 'adoption', dataUrl: string | null) => Promise<void>;
  onAddPetshopProduct: (data: Omit<PetshopProduct, 'id'>) => Promise<void>;
  onUpdatePetshopProduct: (productId: string, updates: Partial<Omit<PetshopProduct, 'id'>>) => Promise<void>;
  onDeletePetshopProduct: (productId: string) => Promise<void>;
  onSavePetshopSettings: (settings: PetshopSettings) => Promise<void>;
  onUpdatePetshopOrderStatus: (
    orderId: string,
    status: PetshopOrderStatus,
    paymentStatus?: PetshopOrder['paymentStatus']
  ) => Promise<void>;
  onUpdateReportStatus: (reportId: string, status: ModerationReport['status']) => void;
  onSeedDatabase: () => Promise<void>;
  staffAccounts: StaffAccount[];
  staffAccountsLoading?: boolean;
  onRefreshStaffAccounts: () => Promise<void>;
  onCreateStaffAccount: (payload: {
    username: string;
    password: string;
    displayName: string;
    divisionName?: string;
    role: StaffRole;
    notes?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onUpdateStaffAccount: (
    accountId: string,
    updates: {
      isActive?: boolean;
      password?: string;
      displayName?: string;
      divisionName?: string;
      role?: StaffRole;
      notes?: string;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteStaffAccount: (accountId: string) => Promise<{ ok: boolean; error?: string }>;
  christmasSettings: ChristmasThemeSettings;
  onSaveChristmasSettings: (settings: ChristmasThemeSettings) => Promise<void>;
  mapSettings: MapSettings;
  favoriteLocations: FavoriteLocationPost[];
  onSaveMapSettings: (settings: MapSettings) => Promise<void>;
  onDeleteFavoriteLocation: (locationId: string) => void;
  eloraPodcastSettings: EloraPodcastSettings;
  onSaveEloraPodcastSettings: (settings: EloraPodcastSettings) => Promise<void>;
  onStartEloraPodcastNow: (payload: {
    title: string;
    theme: string;
    durationMinutes: number;
    maxGuests: number;
    autoAcceptGuests: boolean;
  }) => Promise<void>;
  onStopEloraPodcastNow: () => Promise<void>;
  eloraFeatureCommand?: {
    id: number;
    feature: EloraFeatureCommandId;
    subTab?: string;
  } | null;
}

const FEE_OPTIONS = ['Rp 0', 'Rp 10.000', 'Rp 25.000', 'Rp 50.000'];
const ORDER_STATUS_OPTIONS: PetshopOrderStatus[] = [
  'Menunggu',
  'Diproses',
  'Dikirim',
  'Selesai',
  'Dibatalkan',
];

function getDefaultProductImageKey(category: PetshopProductCategory): PetshopProductImageKey {
  return (
    PETSHOP_CATEGORY_OPTIONS.find((opt) => opt.id === category)?.defaultImageKey || 'food'
  );
}

function getDefaultPetImageKey(category: PetCategory): PetListing['imageKey'] {
  return (
    PET_CATEGORY_OPTIONS.find((opt) => opt.id === category)?.defaultImageKey || 'cat'
  );
}

export function AdminScreen({
  isCloudAdmin,
  pets,
  adoptionRequests,
  adminUsers,
  reports,
  adoptionSettings,
  petshopProducts,
  petshopSettings,
  petshopOrders,
  analytics,
  analyticsLoading,
  onRefreshAnalytics,
  onNavigate,
  onAddPet,
  onUpdatePet,
  onDeletePet,
  onUpdateAdoptionStatus,
  onSaveSettings,
  onAddPetshopProduct,
  onUpdatePetshopProduct,
  onDeletePetshopProduct,
  onSavePetshopSettings,
  onUpdatePetshopOrderStatus,
  onUpdateReportStatus,
  onSeedDatabase,
  staffAccounts,
  staffAccountsLoading,
  onRefreshStaffAccounts,
  onCreateStaffAccount,
  onUpdateStaffAccount,
  onDeleteStaffAccount,
  onSaveAdminQris,
  christmasSettings,
  onSaveChristmasSettings,
  mapSettings,
  favoriteLocations,
  onSaveMapSettings,
  onDeleteFavoriteLocation,
  eloraPodcastSettings,
  onSaveEloraPodcastSettings,
  onStartEloraPodcastNow,
  onStopEloraPodcastNow,
  eloraFeatureCommand,
}: AdminScreenProps) {
  const [activeTab, setActiveTab] = useState<
    | 'analytics'
    | 'pets'
    | 'petshop'
    | 'mitra'
    | 'pengguna'
    | 'laporan'
    | 'natal'
    | 'peta'
    | 'elora_podcast'
  >('analytics');
  const lastFeatureCmdIdRef = useRef<number | null>(null);
  const [adminFeeLabel, setAdminFeeLabel] = useState(adoptionSettings.adminFeeLabel);
  const [waiveDowry, setWaiveDowry] = useState(adoptionSettings.waiveDowry);
  const [savedNotice, setSavedNotice] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedDone, setSeedDone] = useState(false);

  const [editingPet, setEditingPet] = useState<PetListing | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<PetCategory>('Kucing');
  const [editGender, setEditGender] = useState<'male' | 'female'>('male');
  const [editMeta, setEditMeta] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editFee, setEditFee] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStatus, setEditStatus] = useState<PetListing['status']>('Tersedia');
  const [editImageDataUrl, setEditImageDataUrl] = useState<string | undefined>(undefined);
  const [editPetImageError, setEditPetImageError] = useState<string | null>(null);
  const [editPetUploadingImage, setEditPetUploadingImage] = useState(false);
  const editPetFileInputRef = useRef<HTMLInputElement | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newPetName, setNewPetName] = useState('');
  const [newPetCategory, setNewPetCategory] = useState<PetCategory>('Kucing');
  const [newPetGender, setNewPetGender] = useState<'male' | 'female'>('male');
  const [newPetMeta, setNewPetMeta] = useState('Persia · 3 bulan · Sehat');
  const [newPetFee, setNewPetFee] = useState('Rp200.000');
  const [newPetLocation, setNewPetLocation] = useState('Jakarta');
  const [newPetDescription, setNewPetDescription] = useState('');
  const [newPetImageDataUrl, setNewPetImageDataUrl] = useState<string | undefined>(undefined);
  const [newPetImageError, setNewPetImageError] = useState<string | null>(null);
  const [newPetUploadingImage, setNewPetUploadingImage] = useState(false);
  const newPetFileInputRef = useRef<HTMLInputElement | null>(null);

  // Petshop store settings state
  const [shopStoreName, setShopStoreName] = useState(petshopSettings.storeName);
  const [shopIsOpen, setShopIsOpen] = useState(petshopSettings.isOpen);
  const [shopPromoBanner, setShopPromoBanner] = useState(petshopSettings.promoBanner);
  const [shopShippingFee, setShopShippingFee] = useState(String(petshopSettings.shippingFeeIdr));
  const [shopFreeShippingMin, setShopFreeShippingMin] = useState(String(petshopSettings.freeShippingMinIdr));
  const [shopHandlingFee, setShopHandlingFee] = useState(String(petshopSettings.handlingFeeIdr));
  const [petshopSavedNotice, setPetshopSavedNotice] = useState(false);

  // Petshop product modal state (used for both Add and Edit)
  const [productModalMode, setProductModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingProduct, setEditingProduct] = useState<PetshopProduct | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<PetshopProductCategory>('Makanan & Camilan');
  const [prodPetCategory, setProdPetCategory] = useState<PetCategory | 'Semua Hewan'>('Semua Hewan');
  const [prodPrice, setProdPrice] = useState('75000');
  const [prodStock, setProdStock] = useState('15');
  const [prodUnit, setProdUnit] = useState('1 pcs');
  const [prodStatus, setProdStatus] = useState<'Tersedia' | 'Habis'>('Tersedia');
  const [prodFeatured, setProdFeatured] = useState(false);
  const [prodDescription, setProdDescription] = useState('');
  const [prodImageDataUrl, setProdImageDataUrl] = useState<string | undefined>(undefined);
  const [prodImageError, setProdImageError] = useState<string | null>(null);
  const [prodUploadingImage, setProdUploadingImage] = useState(false);
  const prodFileInputRef = useRef<HTMLInputElement | null>(null);

  // Admin QRIS & QR print & proof lightbox
  const adminAdoptionQrisInputRef = useRef<HTMLInputElement | null>(null);
  const adminShopQrisInputRef = useRef<HTMLInputElement | null>(null);
  const [qrisUploading, setQrisUploading] = useState<'adoption' | 'petshop' | null>(null);
  const [qrisNotice, setQrisNotice] = useState<string | null>(null);
  const [qrPrintTargets, setQrPrintTargets] = useState<PetshopProduct[] | null>(null);
  const [proofPreviewSrc, setProofPreviewSrc] = useState<string | null>(null);

  // Mitra / Staff Accounts state
  const [staffRole, setStaffRole] = useState<StaffRole>('vendor_petshop');
  const [staffDisplayName, setStaffDisplayName] = useState('');
  const [staffDivisionName, setStaffDivisionName] = useState('Vendor Supplier Petshop');
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffNotes, setStaffNotes] = useState('');
  const [staffSubmitting, setStaffSubmitting] = useState(false);
  const [staffFeedback, setStaffFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedStaffId, setCopiedStaffId] = useState<string | null>(null);
  const [resetPwdTarget, setResetPwdTarget] = useState<StaffAccount | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');

  useEffect(() => {
    setAdminFeeLabel(adoptionSettings.adminFeeLabel);
    setWaiveDowry(adoptionSettings.waiveDowry);
  }, [adoptionSettings.adminFeeLabel, adoptionSettings.waiveDowry]);

  useEffect(() => {
    setShopStoreName(petshopSettings.storeName);
    setShopIsOpen(petshopSettings.isOpen);
    setShopPromoBanner(petshopSettings.promoBanner);
    setShopShippingFee(String(petshopSettings.shippingFeeIdr));
    setShopFreeShippingMin(String(petshopSettings.freeShippingMinIdr));
    setShopHandlingFee(String(petshopSettings.handlingFeeIdr));
  }, [petshopSettings]);

  useEffect(() => {
    if (!eloraFeatureCommand || eloraFeatureCommand.id === lastFeatureCmdIdRef.current) return;
    lastFeatureCmdIdRef.current = eloraFeatureCommand.id;
    if (eloraFeatureCommand.feature === 'open_admin_map_settings') {
      setActiveTab('peta');
    }
  }, [eloraFeatureCommand]);

  useEffect(() => {
    void onRefreshAnalytics();
    if (activeTab === 'mitra') {
      void onRefreshStaffAccounts();
    }
    if (activeTab !== 'analytics') return;
    const id = window.setInterval(() => {
      void onRefreshAnalytics();
    }, 15_000);
    return () => window.clearInterval(id);
  }, [activeTab, onRefreshAnalytics, onRefreshStaffAccounts]);

  const displayedUsers: AdminUserEntry[] = adminUsers.length > 0 ? adminUsers : ADMIN_USER_LIST;
  const activeVisitors = analytics?.activeVisitors || [];
  const sessionUids = new Set(activeVisitors.map((v) => v.uid).filter(Boolean));
  const cloudOnlyOnlineUsers = displayedUsers.filter((u) => u.isOnline && !sessionUids.has(u.uid));
  const totalOnlineCount = Math.max(analytics?.onlineCount ?? 0, activeVisitors.length + cloudOnlyOnlineUsers.length);
  const screenBreakdown = analytics?.screenBreakdown || [];
  const maxScreenCount = Math.max(1, ...screenBreakdown.map((item) => item.count));

  const handleOpenEdit = (pet: PetListing) => {
    setEditingPet(pet);
    setEditName(pet.name);
    setEditCategory(getPetCategory(pet));
    setEditGender(pet.gender);
    setEditMeta(pet.meta);
    setEditLocation(pet.location);
    setEditFee(pet.feeLabel);
    setEditDescription(pet.description);
    setEditStatus(pet.status);
    setEditImageDataUrl(pet.imageDataUrl);
    setEditPetImageError(null);
  };

  const handleEditPetFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditPetImageError(null);
    setEditPetUploadingImage(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setEditImageDataUrl(compressed);
    } catch (err) {
      setEditPetImageError(err instanceof Error ? err.message : 'Gagal memproses foto hewan.');
    } finally {
      setEditPetUploadingImage(false);
      if (editPetFileInputRef.current) editPetFileInputRef.current.value = '';
    }
  };

  const handleNewPetFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewPetImageError(null);
    setNewPetUploadingImage(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setNewPetImageDataUrl(compressed);
    } catch (err) {
      setNewPetImageError(err instanceof Error ? err.message : 'Gagal memproses foto hewan.');
    } finally {
      setNewPetUploadingImage(false);
      if (newPetFileInputRef.current) newPetFileInputRef.current.value = '';
    }
  };

  const handleSaveEdit = async () => {
    if (!editingPet) return;
    const prevCategory = getPetCategory(editingPet);
    const nextImageKey =
      editCategory !== prevCategory ? getDefaultPetImageKey(editCategory) : editingPet.imageKey;
    await onUpdatePet(editingPet.id, {
      name: editName.trim() || editingPet.name,
      category: editCategory,
      gender: editGender,
      meta: editMeta.trim() || `${editCategory} · Sehat`,
      location: editLocation.trim() || editingPet.location,
      feeLabel: editFee.trim() || editingPet.feeLabel,
      description: editDescription.trim() || editingPet.description,
      status: editStatus,
      imageKey: nextImageKey,
      imageDataUrl: editImageDataUrl || '',
    });
    setEditingPet(null);
  };

  const handleCreatePet = async () => {
    await onAddPet({
      name: newPetName.trim() || 'Mochi',
      category: newPetCategory,
      gender: newPetGender,
      meta: newPetMeta.trim() || `${newPetCategory} · Sehat & Terawat`,
      location: newPetLocation.trim() || 'Jakarta',
      feeLabel: newPetFee.trim() || 'Rp200.000',
      description:
        newPetDescription.trim() || 'Siap menyambut keluarga baru yang penuh kasih sayang.',
      status: 'Tersedia',
      imageKey: getDefaultPetImageKey(newPetCategory),
      imageDataUrl: newPetImageDataUrl,
    });
    setNewPetName('');
    setNewPetCategory('Kucing');
    setNewPetGender('male');
    setNewPetMeta('Persia · 3 bulan · Sehat');
    setNewPetFee('Rp200.000');
    setNewPetLocation('Jakarta');
    setNewPetDescription('');
    setNewPetImageDataUrl(undefined);
    setNewPetImageError(null);
    setShowAddModal(false);
  };

  const handleSaveSettingsClick = async () => {
    await onSaveSettings({ ...adoptionSettings, adminFeeLabel, waiveDowry });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleUploadAdminQris = async (
    target: 'adoption' | 'petshop',
    file: File | undefined
  ) => {
    if (!file) return;
    setQrisUploading(target);
    setQrisNotice(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      await onSaveAdminQris(target, compressed);
      setQrisNotice(
        target === 'adoption'
          ? 'QRIS Pembayaran Adopsi Admin berhasil diperbarui.'
          : 'QRIS Pembayaran Petshop Admin berhasil diperbarui.'
      );
    } catch (err) {
      setQrisNotice(err instanceof Error ? err.message : 'Gagal memproses gambar QRIS.');
    } finally {
      setQrisUploading(null);
    }
  };

  const handleStaffRoleSelect = (role: StaffRole) => {
    setStaffRole(role);
    setStaffDivisionName(
      role === 'vendor_petshop'
        ? 'Vendor Supplier Petshop'
        : role === 'marketing'
        ? 'Divisi Marketing'
        : 'Divisi Keuangan'
    );
  };

  const handleCreateStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (staffSubmitting) return;
    setStaffSubmitting(true);
    setStaffFeedback(null);
    try {
      const res = await onCreateStaffAccount({
        username: staffUsername.trim(),
        password: staffPassword,
        displayName: staffDisplayName.trim(),
        divisionName: staffDivisionName.trim(),
        role: staffRole,
        notes: staffNotes.trim() || undefined,
      });
      if (!res.ok) {
        setStaffFeedback({ type: 'err', text: res.error || 'Gagal membuat akun mitra/staf.' });
      } else {
        setStaffFeedback({
          type: 'ok',
          text: `Akun @${staffUsername.trim().toLowerCase()} berhasil dibuat dan siap dipakai login.`,
        });
        setStaffDisplayName('');
        setStaffUsername('');
        setStaffPassword('');
        setStaffNotes('');
      }
    } finally {
      setStaffSubmitting(false);
    }
  };

  const handleSavePetshopSettingsClick = async () => {
    await onSavePetshopSettings({
      ...petshopSettings,
      storeName: shopStoreName.trim() || 'Lunea Petshop',
      isOpen: shopIsOpen,
      promoBanner:
        shopPromoBanner.trim() || 'Gratis ongkir untuk belanja minimal Rp 150.000 hari ini.',
      shippingFeeIdr: Math.max(0, Number.parseInt(shopShippingFee || '0', 10) || 0),
      freeShippingMinIdr: Math.max(0, Number.parseInt(shopFreeShippingMin || '0', 10) || 0),
      handlingFeeIdr: Math.max(0, Number.parseInt(shopHandlingFee || '0', 10) || 0),
    });
    setPetshopSavedNotice(true);
    window.setTimeout(() => setPetshopSavedNotice(false), 1800);
  };

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProdName('');
    setProdCategory('Makanan & Camilan');
    setProdPetCategory('Semua Hewan');
    setProdPrice('75000');
    setProdStock('15');
    setProdUnit('1 kg');
    setProdStatus('Tersedia');
    setProdFeatured(false);
    setProdDescription('');
    setProdImageDataUrl(undefined);
    setProdImageError(null);
    setProductModalMode('add');
  };

  const handleOpenEditProduct = (product: PetshopProduct) => {
    setEditingProduct(product);
    setProdName(product.name);
    setProdCategory(product.category);
    setProdPetCategory(product.petCategory);
    setProdPrice(String(product.priceIdr));
    setProdStock(String(product.stock));
    setProdUnit(product.unitLabel);
    setProdStatus(product.status);
    setProdFeatured(Boolean(product.isFeatured));
    setProdDescription(product.description);
    setProdImageDataUrl(product.imageDataUrl);
    setProdImageError(null);
    setProductModalMode('edit');
  };

  const handleProductFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProdImageError(null);
    setProdUploadingImage(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setProdImageDataUrl(compressed);
    } catch (err) {
      setProdImageError(
        err instanceof Error ? err.message : 'Gagal memproses foto produk.'
      );
    } finally {
      setProdUploadingImage(false);
      if (prodFileInputRef.current) {
        prodFileInputRef.current.value = '';
      }
    }
  };

  const handleSaveProductModal = async () => {
    const numericPrice = Math.max(0, Number.parseInt(prodPrice || '0', 10) || 0);
    const numericStock = Math.max(0, Number.parseInt(prodStock || '0', 10) || 0);
    const resolvedStatus: 'Tersedia' | 'Habis' = numericStock === 0 ? 'Habis' : prodStatus;
    const payload: Omit<PetshopProduct, 'id'> = {
      name: prodName.trim() || 'Produk Petshop Lunea',
      category: prodCategory,
      petCategory: prodPetCategory,
      priceIdr: numericPrice,
      stock: numericStock,
      unitLabel: prodUnit.trim() || '1 pcs',
      description:
        prodDescription.trim() || 'Produk perawatan dan kebutuhan harian sahabat berbulu.',
      status: resolvedStatus,
      imageKey: getDefaultProductImageKey(prodCategory),
      imageDataUrl: prodImageDataUrl,
      isFeatured: prodFeatured,
    };

    if (productModalMode === 'edit' && editingProduct) {
      await onUpdatePetshopProduct(editingProduct.id, payload);
    } else if (productModalMode === 'add') {
      await onAddPetshopProduct(payload);
    }
    setProductModalMode(null);
    setEditingProduct(null);
  };

  return (
    <div className="w-full flex flex-col">
      {/* Top Header */}
      <header className="flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('profil')}
            aria-label="Kembali ke Profil"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_back</span>
          </button>
          <span className="material-symbols-outlined material-symbols-filled text-headline-md text-accent" aria-hidden="true">
            workspace_premium
          </span>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Admin Dashboard
          </h1>
        </div>
        <button
          type="button"
          aria-label="Notifikasi admin"
          onClick={() => setActiveTab('laporan')}
          className="w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            favorite_border
          </span>
        </button>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full">
        {/* Admin Tabs */}
        <div role="tablist" aria-label="Kategori Admin" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-gutter-xs p-gutter-xs rounded-2xl xl:rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-6xl">
          {([
            { id: 'analytics', label: 'Analytics' },
            { id: 'elora_podcast', label: 'Siaran Elora' },
            { id: 'pets', label: 'Pets Adoption' },
            { id: 'petshop', label: 'Petshop' },
            { id: 'mitra', label: 'Mitra & Staf' },
            { id: 'pengguna', label: 'Pengguna' },
            { id: 'laporan', label: 'Laporan' },
            { id: 'natal', label: 'Tema Natal' },
            { id: 'peta', label: 'Peta Gratis' },
          ] as const).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] py-gutter-sm px-gutter-sm rounded-full text-center transition-colors ${
                  selected
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="font-label text-label-md whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'analytics' && (
          <div className="flex flex-col gap-gutter-lg">
            {/* Top Summary Header + Refresh */}
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Statistik Pengunjung &amp; Kehadiran Langsung
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Pantau jumlah pengunjung dan siapa saja yang sedang aktif membuka Lunea saat ini.
                </p>
              </div>
              <button
                type="button"
                disabled={analyticsLoading}
                onClick={() => void onRefreshAnalytics()}
                className="min-h-[38px] inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-60"
              >
                {analyticsLoading ? (
                  <NeonHeartLoader size="xs" />
                ) : (
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    refresh
                  </span>
                )}
                {analyticsLoading ? 'Memuat...' : 'Perbarui Data'}
              </button>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              <article className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Sedang Online
                  </span>
                  <span className="w-2.5 h-2.5 rounded-full bg-light-primary animate-pulse" aria-hidden="true" />
                </div>
                <p className="font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
                  {totalOnlineCount}
                </p>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Pengguna aktif sekarang
                </p>
              </article>

              <article className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Pengunjung Hari Ini
                </span>
                <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {analytics?.todayVisits ?? 0}
                </p>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Sesi kunjungan hari ini
                </p>
              </article>

              <article className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total Pengunjung
                </span>
                <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {analytics?.totalVisits ?? 0}
                </p>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Akumulasi kunjungan aplikasi
                </p>
              </article>

              <article className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Pengunjung Unik
                </span>
                <p className="font-headline text-headline-lg text-accent tabular-nums">
                  {analytics?.uniqueVisitorsCount ?? 0}
                </p>
                <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Perangkat berbeda tercatat
                </p>
              </article>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              {/* Siapa Saja yang Sedang Online */}
              <section className="lg:col-span-7 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Siapa Saja yang Sedang Online
                  </h3>
                  <span className="px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md tabular-nums">
                    {totalOnlineCount} Online
                  </span>
                </div>

                {totalOnlineCount === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
                    Belum ada pengunjung online yang tercatat saat ini.
                  </p>
                ) : (
                  <div className="flex flex-col gap-gutter-sm">
                    {activeVisitors.map((visitor) => {
                      const matchedUser = visitor.uid
                        ? displayedUsers.find((u) => u.uid === visitor.uid)
                        : undefined;
                      return (
                        <article
                          key={visitor.visitorId}
                          className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                        >
                          <div className="flex items-start gap-gutter-sm min-w-0">
                            <span className="mt-1.5 w-2.5 h-2.5 rounded-full bg-light-primary shrink-0" aria-hidden="true" />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-gutter-xs">
                                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                                  {visitor.displayName}
                                </span>
                                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                  @{visitor.username}
                                </span>
                              </div>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                Halaman: <strong className="text-light-on-surface dark:text-dark-on-surface">{visitor.screen}</strong> ·{' '}
                                {visitor.lastSeenAgoSec <= 10 ? 'Aktif baru saja' : `${visitor.lastSeenAgoSec} dtk lalu`}
                              </p>
                              {matchedUser && (matchedUser.podcastAlias || matchedUser.karaokeAlias || matchedUser.postAlias) && (
                                <p className="font-body text-label-sm text-light-primary dark:text-dark-primary mt-0.5">
                                  Samaran: {[
                                    matchedUser.podcastAlias ? `Podcast: ${matchedUser.podcastAlias}` : null,
                                    matchedUser.karaokeAlias ? `Karaoke: ${matchedUser.karaokeAlias}` : null,
                                    matchedUser.postAlias ? `Curhat: ${matchedUser.postAlias}` : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              )}
                            </div>
                          </div>
                          <span
                            className={`px-gutter-sm py-0.5 rounded-full font-label text-label-md shrink-0 self-start sm:self-center ${
                              visitor.isAuthenticated
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {visitor.isAuthenticated ? 'Terverifikasi' : 'Pengguna'}
                          </span>
                        </article>
                      );
                    })}

                    {cloudOnlyOnlineUsers.map((u) => (
                      <article
                        key={u.uid}
                        className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm"
                      >
                        <div className="flex items-start gap-gutter-sm min-w-0">
                          <span className="mt-1.5 w-2.5 h-2.5 rounded-full bg-light-primary shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-gutter-xs">
                              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                                {u.displayName}
                              </span>
                              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                @{u.username}
                              </span>
                            </div>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {u.currentScreen ? `Halaman: ${u.currentScreen} · ` : ''}
                              {u.lastSeenLabel || 'Online sekarang'}
                            </p>
                          </div>
                        </div>
                        <span className="px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0">
                          Cloud Online
                        </span>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Halaman Terpopuler Saat Ini */}
              <section className="lg:col-span-5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Halaman Sedang Dikunjungi
                </h3>
                {screenBreakdown.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Belum ada aktivitas halaman yang tercatat.
                  </p>
                ) : (
                  <div className="flex flex-col gap-gutter-sm">
                    {screenBreakdown.map((item) => {
                      const widthPct = Math.max(12, Math.round((item.count / maxScreenCount) * 100));
                      return (
                        <div key={item.screen} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                              {item.screen}
                            </span>
                            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                              {item.count} org
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                            <div
                              className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'pets' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Pet Management Table */}
            <section className="lg:col-span-7 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Manajemen Hewan Adopsi
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <th className="py-gutter-sm pr-gutter-sm font-label text-label-md">Nama</th>
                      <th className="py-gutter-sm px-gutter-xs font-label text-label-md">Status</th>
                      <th className="py-gutter-sm px-gutter-xs font-label text-label-md">Biaya Mahar</th>
                      <th className="py-gutter-sm pl-gutter-xs text-right font-label text-label-md">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {pets.map((pet) => (
                      <tr key={pet.id}>
                        <td className="py-gutter-sm pr-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                          <div className="flex items-center gap-gutter-sm">
                            <ResilientImage
                              src={pet.imageDataUrl || getPetImage(pet.imageKey)}
                              alt={pet.name}
                              fallbackIcon="pets"
                              className="w-10 h-10 rounded-md object-cover shrink-0 border border-light-outline-variant dark:border-dark-outline-variant"
                            />
                            <div className="min-w-0">
                              <p className="font-title text-body-md truncate">{pet.name}</p>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                {getPetCategory(pet)} · {pet.location}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-gutter-sm px-gutter-xs">
                          <span
                            className={`inline-block px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                              pet.status === 'Tersedia'
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-warning-container text-on-warning-container'
                            }`}
                          >
                            {pet.status}
                          </span>
                        </td>
                        <td className="py-gutter-sm px-gutter-xs font-body text-body-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                          {pet.feeLabel}
                        </td>
                        <td className="py-gutter-sm pl-gutter-xs text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${pet.name}`}
                            onClick={() => handleOpenEdit(pet)}
                            className="text-light-primary dark:text-dark-primary p-1.5"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">edit</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${pet.name}`}
                            onClick={() => void onDeletePet(pet.id)}
                            className="text-light-error dark:text-dark-error p-1.5"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
                <span className="font-label text-label-lg">Tambah Hewan</span>
              </button>
            </section>

            {/* Adoption Fee Settings */}
            <section className="lg:col-span-5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Pengaturan Biaya Adopsi
              </h2>

              <div className="flex items-center justify-between py-gutter-xs">
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  Biaya Layanan Admin
                </span>
                <select
                  aria-label="Biaya Layanan Admin"
                  value={adminFeeLabel}
                  onChange={(e) => setAdminFeeLabel(e.target.value)}
                  className="px-gutter-md py-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md tabular-nums"
                >
                  {FEE_OPTIONS.map((fee) => (
                    <option key={fee} value={fee}>
                      {fee}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center justify-between py-gutter-xs cursor-pointer">
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  Bebaskan Biaya Mahar
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={waiveDowry}
                  onClick={() => setWaiveDowry((v) => !v)}
                  className={`w-11 h-6 rounded-full relative transition-colors ${
                    waiveDowry ? 'bg-light-primary dark:bg-dark-primary' : 'bg-light-outline-variant'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-4 h-4 rounded-full bg-light-on-primary transition-all ${
                      waiveDowry ? 'right-1' : 'left-1'
                    }`}
                  />
                </button>
              </label>

              <button
                type="button"
                onClick={() => void handleSaveSettingsClick()}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container"
              >
                <span className="font-label text-label-lg">
                  {savedNotice ? 'Pengaturan Tersimpan!' : 'Simpan Pengaturan'}
                </span>
              </button>

              {/* Admin QRIS for Adoption Mahar */}
              <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                <div>
                  <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    QRIS Pembayaran Mahar Adopsi (Admin)
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Ditampilkan ke pengaju adopsi saat membayar mahar / biaya layanan admin.
                  </p>
                </div>

                {adoptionSettings.adminQrisImageDataUrl ? (
                  <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white p-3 flex flex-col items-center gap-2">
                    <img
                      src={adoptionSettings.adminQrisImageDataUrl}
                      alt="QRIS Admin Adopsi"
                      className="max-h-44 object-contain rounded-lg"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Belum ada QRIS Adopsi yang diupload.
                  </div>
                )}

                <input
                  ref={adminAdoptionQrisInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    void handleUploadAdminQris('adoption', f);
                    e.target.value = '';
                  }}
                />

                <div className="flex flex-wrap gap-gutter-xs">
                  <button
                    type="button"
                    disabled={qrisUploading === 'adoption'}
                    onClick={() => adminAdoptionQrisInputRef.current?.click()}
                    className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">qr_code_2</span>
                    {qrisUploading === 'adoption'
                      ? 'Mengunggah...'
                      : adoptionSettings.adminQrisImageDataUrl
                      ? 'Ganti QRIS Adopsi'
                      : 'Upload QRIS Adopsi'}
                  </button>
                  {adoptionSettings.adminQrisImageDataUrl && (
                    <button
                      type="button"
                      onClick={() => void onSaveAdminQris('adoption', null)}
                      className="min-h-[40px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
                    >
                      Hapus
                    </button>
                  )}
                </div>
                {qrisNotice && (
                  <p className="font-body text-body-sm text-light-primary dark:text-dark-primary">{qrisNotice}</p>
                )}
              </div>

              {isCloudAdmin && (
                <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Sinkronkan data awal (hewan, postingan, poling, siaran, laporan) ke Cloud Firestore.
                  </p>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={async () => {
                      setSeeding(true);
                      try {
                        await onSeedDatabase();
                        setSeedDone(true);
                      } finally {
                        setSeeding(false);
                      }
                    }}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">cloud_upload</span>
                    {seeding ? 'Mengisi Database...' : seedDone ? 'Database Awal Terisi!' : 'Isi Data Awal ke Database'}
                  </button>
                </div>
              )}
            </section>

            {/* Incoming Adoption Requests Management */}
            <section className="lg:col-span-12 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Pengajuan Adopsi Terbaru
              </h2>
              {adoptionRequests.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Belum ada pengajuan adopsi yang masuk.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  {adoptionRequests.map((req) => (
                    <article
                      key={req.id}
                      className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-start justify-between gap-gutter-md">
                        <div className="min-w-0">
                          <p className="font-title text-title-md truncate">
                            {req.petName} · {req.applicantName}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            Kontak: {req.contact} · {req.status}
                          </p>
                          {req.paymentStatus && (
                            <p className="font-label text-label-sm text-light-primary dark:text-dark-primary mt-0.5">
                              Pembayaran Mahar: {req.paymentStatus}
                            </p>
                          )}
                        </div>
                        {req.qrisProofDataUrl && (
                          <button
                            type="button"
                            onClick={() => setProofPreviewSrc(req.qrisProofDataUrl || null)}
                            className="shrink-0 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden bg-white p-1"
                            title="Lihat bukti QRIS mahar"
                          >
                            <img
                              src={req.qrisProofDataUrl}
                              alt={`Bukti QRIS ${req.applicantName}`}
                              className="w-12 h-12 object-cover rounded"
                            />
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        {req.qrisProofDataUrl && req.paymentStatus !== 'Terverifikasi' && (
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateAdoptionStatus(req.petId, req.id, req.status, 'Terverifikasi')
                            }
                            className="px-gutter-md py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md min-h-[34px]"
                          >
                            Verifikasi QRIS
                          </button>
                        )}
                        {req.status === 'Menunggu' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateAdoptionStatus(
                                  req.petId,
                                  req.id,
                                  'Disetujui',
                                  req.qrisProofDataUrl ? 'Terverifikasi' : req.paymentStatus
                                )
                              }
                              className="px-gutter-md py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md min-h-[34px]"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              onClick={() => void onUpdateAdoptionStatus(req.petId, req.id, 'Ditolak')}
                              className="px-gutter-md py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md min-h-[34px]"
                            >
                              Tolak
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'petshop' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Petshop Products Management */}
            <section className="lg:col-span-7 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Manajemen Produk Petshop
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Tambah, perbarui stok &amp; harga, atau hapus produk dari katalog Petshop.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setQrPrintTargets(petshopProducts)}
                    className="min-h-[36px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-label text-label-md shrink-0"
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">qr_code_2</span>
                    Cetak QR Produk
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('vendor')}
                    className="min-h-[36px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md shrink-0"
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">qr_code_scanner</span>
                    Portal Vendor
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('petshop')}
                    className="min-h-[36px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-md shrink-0"
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">storefront</span>
                    Buka Toko
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <th className="py-gutter-sm pr-gutter-sm font-label text-label-md">Produk</th>
                      <th className="py-gutter-sm px-gutter-xs font-label text-label-md">Harga</th>
                      <th className="py-gutter-sm px-gutter-xs font-label text-label-md">Stok</th>
                      <th className="py-gutter-sm pl-gutter-xs text-right font-label text-label-md">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {petshopProducts.map((product) => (
                      <tr key={product.id}>
                        <td className="py-gutter-sm pr-gutter-sm">
                          <div className="flex items-center gap-gutter-sm min-w-0">
                            <ResilientImage
                              src={product.imageDataUrl || getPetshopProductImage(product.imageKey)}
                              alt={product.name}
                              fallbackIcon="storefront"
                              className="w-10 h-10 rounded-md object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate max-w-[190px]">
                                {product.name}
                              </p>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                                {product.category} · {product.unitLabel}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-gutter-sm px-gutter-xs font-body text-body-sm tabular-nums whitespace-nowrap">
                          {formatRupiah(product.priceIdr)}
                        </td>
                        <td className="py-gutter-sm px-gutter-xs whitespace-nowrap">
                          <span
                            className={`inline-block px-gutter-sm py-0.5 rounded-full font-label text-label-sm tabular-nums ${
                              product.status === 'Tersedia' && product.stock > 0
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-light-error-container text-light-on-error-container'
                            }`}
                          >
                            {product.status === 'Habis' || product.stock <= 0 ? 'Habis' : `${product.stock} pcs`}
                          </span>
                        </td>
                        <td className="py-gutter-sm pl-gutter-xs text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Cetak QR ${product.name}`}
                            onClick={() => setQrPrintTargets([product])}
                            className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary p-1.5"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">qr_code_2</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit ${product.name}`}
                            onClick={() => handleOpenEditProduct(product)}
                            className="text-light-primary dark:text-dark-primary p-1.5"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">edit</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${product.name}`}
                            onClick={() => void onDeletePetshopProduct(product.id)}
                            className="text-light-error dark:text-dark-error p-1.5"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={handleOpenAddProduct}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
                <span className="font-label text-label-lg">Tambah Produk Petshop</span>
              </button>
            </section>

            {/* Petshop Store Settings */}
            <section className="lg:col-span-5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Pengaturan Toko Petshop
              </h2>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Nama Toko
                </span>
                <input
                  type="text"
                  value={shopStoreName}
                  onChange={(e) => setShopStoreName(e.target.value)}
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                />
              </label>

              <label className="flex items-center justify-between py-gutter-xs cursor-pointer">
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  Toko Aktif Menerima Pesanan
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={shopIsOpen}
                  onClick={() => setShopIsOpen((v) => !v)}
                  className={`w-11 h-6 rounded-full relative transition-colors ${
                    shopIsOpen ? 'bg-light-primary dark:bg-dark-primary' : 'bg-light-outline-variant'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-4 h-4 rounded-full bg-light-on-primary transition-all ${
                      shopIsOpen ? 'right-1' : 'left-1'
                    }`}
                  />
                </button>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Banner Promo Petshop
                </span>
                <textarea
                  rows={2}
                  value={shopPromoBanner}
                  onChange={(e) => setShopPromoBanner(e.target.value)}
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Ongkir (Rp)</span>
                  <input
                    type="number"
                    min={0}
                    value={shopShippingFee}
                    onChange={(e) => setShopShippingFee(e.target.value)}
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Gratis Ongkir Min.</span>
                  <input
                    type="number"
                    min={0}
                    value={shopFreeShippingMin}
                    onChange={(e) => setShopFreeShippingMin(e.target.value)}
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Biaya Kemas (Rp)</span>
                  <input
                    type="number"
                    min={0}
                    value={shopHandlingFee}
                    onChange={(e) => setShopHandlingFee(e.target.value)}
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md tabular-nums"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => void handleSavePetshopSettingsClick()}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container"
              >
                <span className="font-label text-label-lg">
                  {petshopSavedNotice ? 'Pengaturan Petshop Tersimpan!' : 'Simpan Pengaturan Petshop'}
                </span>
              </button>

              {/* Admin QRIS Upload for Petshop Payments */}
              <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                <div>
                  <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    QRIS Pembayaran Petshop (Admin)
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Upload gambar QRIS rekening Lunea Admin untuk opsi bayar QRIS Admin di Petshop.
                  </p>
                </div>

                {petshopSettings.adminQrisImageDataUrl ? (
                  <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white p-3 flex flex-col items-center gap-2">
                    <img
                      src={petshopSettings.adminQrisImageDataUrl}
                      alt="QRIS Admin Petshop"
                      className="max-h-44 object-contain rounded-lg"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Belum ada QRIS Petshop Admin yang diunggah.
                  </div>
                )}

                <input
                  ref={adminShopQrisInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    void handleUploadAdminQris('petshop', f);
                    e.target.value = '';
                  }}
                />

                <div className="flex flex-wrap gap-gutter-xs">
                  <button
                    type="button"
                    disabled={qrisUploading === 'petshop'}
                    onClick={() => adminShopQrisInputRef.current?.click()}
                    className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">qr_code_2</span>
                    {qrisUploading === 'petshop'
                      ? 'Mengunggah...'
                      : petshopSettings.adminQrisImageDataUrl
                      ? 'Ganti QRIS Admin'
                      : 'Upload QRIS Admin'}
                  </button>
                  {petshopSettings.adminQrisImageDataUrl && (
                    <button
                      type="button"
                      onClick={() => void onSaveAdminQris('petshop', null)}
                      className="min-h-[40px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
                    >
                      Hapus
                    </button>
                  )}
                </div>

                {petshopSettings.vendorQrisImageDataUrl && (
                  <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 flex items-center justify-between gap-2">
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      QRIS Vendor Petshop juga sudah aktif
                    </span>
                    <button
                      type="button"
                      onClick={() => setProofPreviewSrc(petshopSettings.vendorQrisImageDataUrl || null)}
                      className="font-label text-label-sm text-light-primary dark:text-dark-primary underline"
                    >
                      Lihat
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Incoming Petshop Orders */}
            <section className="lg:col-span-12 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Pesanan Petshop Masuk ({petshopOrders.length})
              </h2>
              {petshopOrders.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Belum ada pesanan Petshop yang masuk.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  {petshopOrders.map((order) => (
                    <article
                      key={order.id}
                      className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div className="min-w-0">
                          <p className="font-title text-title-md truncate">
                            {order.buyerName} · {formatRupiah(order.totalIdr)}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {order.itemsSummary}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            Kontak: {order.contact} · {order.shippingAddress}
                          </p>
                          <p className="font-label text-label-sm text-light-primary dark:text-dark-primary mt-0.5">
                            {order.paymentMethod || 'COD'} · {order.paymentStatus || 'COD'} · {order.sourceChannel || 'Katalog'}
                          </p>
                        </div>
                        <select
                          aria-label={`Status pesanan ${order.buyerName}`}
                          value={order.status}
                          onChange={(e) =>
                            void onUpdatePetshopOrderStatus(
                              order.id,
                              e.target.value as PetshopOrderStatus
                            )
                          }
                          className="px-gutter-sm py-1.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm shrink-0"
                        >
                          {ORDER_STATUS_OPTIONS.map((statusOpt) => (
                            <option key={statusOpt} value={statusOpt}>
                              {statusOpt}
                            </option>
                          ))}
                        </select>
                      </div>

                      {(order.qrisProofDataUrl || (order.paymentStatus && order.paymentStatus !== 'Terverifikasi' && order.paymentStatus !== 'COD')) && (
                        <div className="flex items-center justify-between gap-gutter-sm pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                          {order.qrisProofDataUrl ? (
                            <button
                              type="button"
                              onClick={() => setProofPreviewSrc(order.qrisProofDataUrl || null)}
                              className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary dark:text-dark-primary underline"
                            >
                              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">receipt_long</span>
                              Lihat Bukti QRIS
                            </button>
                          ) : (
                            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Menunggu bukti QRIS
                            </span>
                          )}
                          {order.paymentStatus !== 'Terverifikasi' && (
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdatePetshopOrderStatus(
                                  order.id,
                                  order.status === 'Menunggu' ? 'Diproses' : order.status,
                                  'Terverifikasi'
                                )
                              }
                              className="min-h-[32px] px-gutter-md rounded-full bg-success-container text-on-success-container font-label text-label-sm"
                            >
                              Verifikasi Bayar
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'mitra' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Create Credential Form */}
            <section className="lg:col-span-5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Buat Akun &amp; Kredensial Mitra / Staf
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tambahkan akun akses terpisah untuk Vendor Supplier Petshop, Marketing, dan Keuangan.
                </p>
              </div>

              <form onSubmit={(e) => void handleCreateStaffSubmit(e)} className="flex flex-col gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Peran / Divisi</span>
                  <select
                    value={staffRole}
                    onChange={(e) => handleStaffRoleSelect(e.target.value as StaffRole)}
                    className="w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                  >
                    <option value="vendor_petshop">Vendor Supplier Petshop</option>
                    <option value="marketing">Marketing</option>
                    <option value="keuangan">Keuangan</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Nama PIC / Penanggung Jawab</span>
                  <input
                    type="text"
                    required
                    value={staffDisplayName}
                    onChange={(e) => setStaffDisplayName(e.target.value)}
                    placeholder="Contoh: Nadia (PawSupply)"
                    className="w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Nama Toko / Divisi</span>
                  <input
                    type="text"
                    value={staffDivisionName}
                    onChange={(e) => setStaffDivisionName(e.target.value)}
                    placeholder="Contoh: PT PawSupply Nusantara"
                    className="w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">Username Login</span>
                    <input
                      type="text"
                      required
                      value={staffUsername}
                      onChange={(e) => setStaffUsername(e.target.value)}
                      placeholder="vendor_paws"
                      className="w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">Kata Sandi Awal</span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Catatan Akses (Opsional)</span>
                  <input
                    type="text"
                    value={staffNotes}
                    onChange={(e) => setStaffNotes(e.target.value)}
                    placeholder="Contoh: Supplier pakan kucing & anjing area Jabodetabek"
                    className="w-full min-h-[42px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
                  />
                </label>

                {staffFeedback && (
                  <p
                    className={`rounded-lg px-3 py-2 font-body text-body-sm ${
                      staffFeedback.type === 'ok'
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    {staffFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={staffSubmitting}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-gutter-xs px-gutter-xl py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">person_add</span>
                  {staffSubmitting ? 'Menyimpan Kredensial...' : 'Buat Akun Mitra / Staf'}
                </button>
              </form>
            </section>

            {/* Existing Staff / Partner Accounts Table */}
            <section className="lg:col-span-7 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Daftar Kredensial Mitra &amp; Staf ({staffAccounts.length})
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Kata sandi tersimpan aman dengan hashing scrypt di server. Mitra dapat masuk via tombol Login Mitra di Welcome Page.
                  </p>
                </div>
                <div className="flex items-center gap-gutter-xs">
                  <button
                    type="button"
                    disabled={staffAccountsLoading}
                    onClick={() => void onRefreshStaffAccounts()}
                    className="min-h-[38px] px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-md inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">refresh</span>
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('vendor')}
                    className="min-h-[38px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">open_in_new</span>
                    Buka Portal Mitra
                  </button>
                </div>
              </div>

              {staffAccounts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Belum ada akun Vendor Supplier, Marketing, atau Keuangan yang dibuat. Gunakan formulir di samping untuk menambahkan akun baru.
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {staffAccounts.map((acc) => {
                    const roleText =
                      acc.role === 'vendor_petshop'
                        ? 'Vendor Supplier Petshop'
                        : acc.role === 'marketing'
                        ? 'Marketing'
                        : 'Keuangan';
                    return (
                      <article
                        key={acc.id}
                        className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-gutter-xs">
                            <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              {acc.displayName}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                              {roleText}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                                acc.isActive
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-light-error-container text-light-on-error-container'
                              }`}
                            >
                              {acc.isActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </div>
                          <p className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                            @{acc.username} · {acc.divisionName}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Dibuat: {acc.createdAtLabel}
                            {acc.lastLoginLabel ? ` · Login terakhir: ${acc.lastLoginLabel}` : ''}
                            {acc.notes ? ` · ${acc.notes}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(acc.username);
                                setCopiedStaffId(acc.id);
                                window.setTimeout(() => setCopiedStaffId(null), 1800);
                              } catch {
                                // Ignore clipboard errors
                              }
                            }}
                            className="min-h-[36px] px-gutter-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm"
                          >
                            {copiedStaffId === acc.id ? 'Tersalin' : 'Salin Username'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetPwdTarget(acc);
                              setResetPwdValue('');
                            }}
                            className="min-h-[36px] px-gutter-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm"
                          >
                            Reset Sandi
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateStaffAccount(acc.id, { isActive: !acc.isActive })
                            }
                            className="min-h-[36px] px-gutter-sm rounded-lg bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm"
                          >
                            {acc.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus akun ${acc.username}`}
                            onClick={() => void onDeleteStaffAccount(acc.id)}
                            className="min-h-[36px] w-9 rounded-lg bg-light-error-container text-light-on-error-container flex items-center justify-center"
                          >
                            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">delete</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'pengguna' && (
          <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Daftar Pengguna &amp; Kehadiran
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th className="py-gutter-sm pr-gutter-sm font-label text-label-md">Nama</th>
                    <th className="py-gutter-sm px-gutter-xs font-label text-label-md">Username</th>
                    <th className="py-gutter-sm px-gutter-xs font-label text-label-md">Poin</th>
                    <th className="py-gutter-sm pl-gutter-xs text-right font-label text-label-md">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {displayedUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-gutter-sm pr-gutter-sm font-body text-body-md">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              u.isOnline ? 'bg-light-primary animate-pulse' : 'bg-light-outline-variant'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{u.displayName}</span>
                        </div>
                      </td>
                      <td className="py-gutter-sm px-gutter-xs font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        @{u.username}
                        {u.lastSeenLabel ? ` · ${u.lastSeenLabel}` : ''}
                      </td>
                      <td className="py-gutter-sm px-gutter-xs font-mono text-mono-sm tabular-nums">{u.points}</td>
                      <td className="py-gutter-sm pl-gutter-xs text-right">
                        <span
                          className={`inline-block px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                            u.isOnline
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {u.isOnline ? 'Online' : u.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'laporan' && (
          <section className="flex flex-col gap-gutter-md">
            {reports.map((rep) => (
              <article
                key={rep.id}
                className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {rep.targetType}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      · {rep.createdAtLabel}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {rep.reason}
                  </p>
                </div>
                <div className="flex items-center gap-gutter-sm shrink-0">
                  <span
                    className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                      rep.status === 'Selesai'
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-warning-container text-on-warning-container'
                    }`}
                  >
                    {rep.status}
                  </span>
                  {rep.status !== 'Selesai' && (
                    <button
                      type="button"
                      onClick={() => onUpdateReportStatus(rep.id, 'Selesai')}
                      className="px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md min-h-[36px]"
                    >
                      Selesaikan
                    </button>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}

        {activeTab === 'natal' && (
          <AdminChristmasSettingsPanel
            settings={christmasSettings}
            onSave={onSaveChristmasSettings}
          />
        )}

        {activeTab === 'peta' && (
          <AdminMapSettingsPanel
            settings={mapSettings}
            favoriteLocations={favoriteLocations}
            onSave={onSaveMapSettings}
            onDeleteFavoriteLocation={onDeleteFavoriteLocation}
            onOpenMapScreen={() => onNavigate('peta')}
          />
        )}

        {activeTab === 'elora_podcast' && (
          <AdminEloraPodcastPanel
            settings={eloraPodcastSettings}
            onSave={onSaveEloraPodcastSettings}
            onStartLiveNow={onStartEloraPodcastNow}
            onStopLiveNow={onStopEloraPodcastNow}
            onOpenPodcastScreen={() => onNavigate('podcast')}
          />
        )}
      </main>

      {/* Edit Pet Modal */}
      {editingPet && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg">Edit {editingPet.name}</h2>
              <button type="button" aria-label="Tutup" onClick={() => setEditingPet(null)} className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Foto Hewan</span>
              <ResilientImage
                src={
                  editImageDataUrl ||
                  getPetImage(
                    editCategory !== getPetCategory(editingPet)
                      ? getDefaultPetImageKey(editCategory)
                      : editingPet.imageKey
                  )
                }
                alt={`Pratinjau ${editName || editingPet.name}`}
                fallbackIcon="pets"
                className="w-full h-40 rounded-lg object-cover border border-light-outline-variant dark:border-dark-outline-variant"
              />
              <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
                <input
                  ref={editPetFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleEditPetFileChange(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={editPetUploadingImage}
                  onClick={() => editPetFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md min-h-[38px]"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">add_photo_alternate</span>
                  <span>{editPetUploadingImage ? 'Mengompres...' : editImageDataUrl ? 'Ganti Foto' : 'Upload Foto'}</span>
                </button>
                {editImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setEditImageDataUrl(undefined)}
                    className="px-gutter-sm py-1.5 rounded-full text-light-error font-label text-label-md min-h-[38px]"
                  >
                    Pakai Foto Default
                  </button>
                )}
              </div>
              {editPetImageError && (
                <p className="font-body text-body-sm text-light-error">{editPetImageError}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Nama</span>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Kategori Hewan</span>
                <select value={editCategory} onChange={(e) => setEditCategory(e.target.value as PetCategory)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md">
                  {PET_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Jenis Kelamin</span>
                <select value={editGender} onChange={(e) => setEditGender(e.target.value as 'male' | 'female')} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md">
                  <option value="male">Jantan</option>
                  <option value="female">Betina</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Status</span>
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as PetListing['status'])} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md">
                  <option value="Tersedia">Tersedia</option>
                  <option value="Proses">Proses</option>
                  <option value="Diadopsi">Diadopsi</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Ras · Umur · Kondisi</span>
              <input type="text" value={editMeta} onChange={(e) => setEditMeta(e.target.value)} placeholder="Contoh: Persia · 4 bulan · Vaksin Lengkap" className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Lokasi</span>
                <input type="text" value={editLocation} onChange={(e) => setEditLocation(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Biaya Mahar</span>
                <input type="text" value={editFee} onChange={(e) => setEditFee(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Deskripsi &amp; Kebiasaan</span>
              <textarea rows={2} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
            </label>

            <button type="button" disabled={editPetUploadingImage} onClick={() => void handleSaveEdit()} className="w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg disabled:opacity-60">
              Simpan Perubahan
            </button>
          </div>
        </div>
      )}

      {/* Add Pet Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg">Tambah Hewan</h2>
              <button type="button" aria-label="Tutup" onClick={() => setShowAddModal(false)} className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Foto Hewan</span>
              <ResilientImage
                src={newPetImageDataUrl || getPetImage(getDefaultPetImageKey(newPetCategory))}
                alt="Pratinjau foto hewan baru"
                fallbackIcon="pets"
                className="w-full h-40 rounded-lg object-cover border border-light-outline-variant dark:border-dark-outline-variant"
              />
              <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
                <input
                  ref={newPetFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleNewPetFileChange(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={newPetUploadingImage}
                  onClick={() => newPetFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md min-h-[38px]"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">add_photo_alternate</span>
                  <span>{newPetUploadingImage ? 'Mengompres...' : newPetImageDataUrl ? 'Ganti Foto' : 'Upload Foto'}</span>
                </button>
                {newPetImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setNewPetImageDataUrl(undefined)}
                    className="px-gutter-sm py-1.5 rounded-full text-light-error font-label text-label-md min-h-[38px]"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
              {newPetImageError && (
                <p className="font-body text-body-sm text-light-error">{newPetImageError}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Nama Hewan</span>
                <input type="text" value={newPetName} onChange={(e) => setNewPetName(e.target.value)} placeholder="Contoh: Mochi" className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Kategori Hewan</span>
                <select value={newPetCategory} onChange={(e) => setNewPetCategory(e.target.value as PetCategory)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md">
                  {PET_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Jenis Kelamin</span>
                <select value={newPetGender} onChange={(e) => setNewPetGender(e.target.value as 'male' | 'female')} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md">
                  <option value="male">Jantan</option>
                  <option value="female">Betina</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Lokasi</span>
                <input type="text" value={newPetLocation} onChange={(e) => setNewPetLocation(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Ras · Umur · Kondisi</span>
                <input type="text" value={newPetMeta} onChange={(e) => setNewPetMeta(e.target.value)} placeholder="Contoh: Persia · 3 bulan · Sehat" className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Biaya Mahar</span>
                <input type="text" value={newPetFee} onChange={(e) => setNewPetFee(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Deskripsi &amp; Kebiasaan</span>
              <textarea rows={2} value={newPetDescription} onChange={(e) => setNewPetDescription(e.target.value)} placeholder="Ceritakan karakter dan kebutuhan hewan..." className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md" />
            </label>

            <button type="button" disabled={newPetUploadingImage} onClick={() => void handleCreatePet()} className="w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg disabled:opacity-60">
              Tambahkan Hewan
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Petshop Product Modal */}
      {productModalMode && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg">
                {productModalMode === 'edit' ? `Edit ${editingProduct?.name}` : 'Tambah Produk Petshop'}
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => {
                  setProductModalMode(null);
                  setEditingProduct(null);
                }}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>

            {/* Product Image Upload */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Foto Produk</span>
              <ResilientImage
                src={prodImageDataUrl || getPetshopProductImage(getDefaultProductImageKey(prodCategory))}
                alt="Pratinjau produk"
                fallbackIcon="storefront"
                className="w-full h-36 rounded-lg object-cover border border-light-outline-variant dark:border-dark-outline-variant"
              />
              <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
                <input
                  ref={prodFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleProductFileChange(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={prodUploadingImage}
                  onClick={() => prodFileInputRef.current?.click()}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">add_a_photo</span>
                  <span>
                    {prodUploadingImage
                      ? 'Memproses...'
                      : prodImageDataUrl
                      ? 'Ganti Foto'
                      : 'Unggah Foto Produk'}
                  </span>
                </button>
                {prodImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setProdImageDataUrl(undefined)}
                    className="min-h-[36px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
                  >
                    Pakai Foto Default
                  </button>
                )}
              </div>
              {prodImageError && (
                <p className="font-body text-body-sm text-light-error">{prodImageError}</p>
              )}
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Nama Produk</span>
              <input
                type="text"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Contoh: Nature Balance Salmon Kibble"
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Kategori Produk</span>
                <select
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value as PetshopProductCategory)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md"
                >
                  {PETSHOP_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.id}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Jenis Hewan</span>
                <select
                  value={prodPetCategory}
                  onChange={(e) =>
                    setProdPetCategory(e.target.value as PetCategory | 'Semua Hewan')
                  }
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md"
                >
                  <option value="Semua Hewan">Semua Hewan</option>
                  {PET_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Harga (Rp)</span>
                <input
                  type="number"
                  min={0}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Stok</span>
                <input
                  type="number"
                  min={0}
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Kemasan</span>
                <input
                  type="text"
                  value={prodUnit}
                  onChange={(e) => setProdUnit(e.target.value)}
                  placeholder="1 kg"
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm items-center">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Status</span>
                <select
                  value={prodStatus}
                  onChange={(e) => setProdStatus(e.target.value as 'Tersedia' | 'Habis')}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md"
                >
                  <option value="Tersedia">Tersedia</option>
                  <option value="Habis">Habis</option>
                </select>
              </label>

              <label className="flex items-center justify-between pt-5 cursor-pointer">
                <span className="font-label text-label-md">Produk Favorit</span>
                <input
                  type="checkbox"
                  checked={prodFeatured}
                  onChange={(e) => setProdFeatured(e.target.checked)}
                  className="w-4 h-4 accent-light-primary"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Deskripsi</span>
              <textarea
                rows={2}
                value={prodDescription}
                onChange={(e) => setProdDescription(e.target.value)}
                placeholder="Manfaat, komposisi, dan cara pakai produk..."
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md"
              />
            </label>

            <button
              type="button"
              onClick={() => void handleSaveProductModal()}
              className="w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
            >
              {productModalMode === 'edit' ? 'Simpan Perubahan Produk' : 'Simpan Produk Baru'}
            </button>
          </div>
        </div>
      )}

      {/* QR Product Label Print Modal */}
      {qrPrintTargets && (
        <QrProductPrintModal
          products={qrPrintTargets}
          onClose={() => setQrPrintTargets(null)}
        />
      )}

      {/* Reset Staff Password Modal */}
      {resetPwdTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg space-y-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md">Reset Sandi @{resetPwdTarget.username}</h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setResetPwdTarget(null)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Kata Sandi Baru (min. 6 karakter)</span>
              <input
                type="password"
                minLength={6}
                value={resetPwdValue}
                onChange={(e) => setResetPwdValue(e.target.value)}
                placeholder="Masukkan sandi baru"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md"
              />
            </label>
            <button
              type="button"
              disabled={resetPwdValue.trim().length < 6}
              onClick={async () => {
                const res = await onUpdateStaffAccount(resetPwdTarget.id, {
                  password: resetPwdValue.trim(),
                });
                if (res.ok) {
                  setStaffFeedback({
                    type: 'ok',
                    text: `Kata sandi untuk @${resetPwdTarget.username} berhasil diperbarui.`,
                  });
                  setResetPwdTarget(null);
                } else {
                  setStaffFeedback({
                    type: 'err',
                    text: res.error || 'Gagal memperbarui kata sandi.',
                  });
                }
              }}
              className="w-full min-h-[42px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50"
            >
              Simpan Sandi Baru
            </button>
          </div>
        </div>
      )}

      {/* Proof / QRIS Lightbox */}
      {proofPreviewSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          onClick={() => setProofPreviewSrc(null)}
        >
          <div className="max-w-md w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container p-gutter-md space-y-gutter-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md">Pratinjau QRIS / Bukti Pembayaran</h3>
              <button
                type="button"
                onClick={() => setProofPreviewSrc(null)}
                className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <img src={proofPreviewSrc} alt="Bukti QRIS" className="w-full max-h-[70vh] object-contain rounded-xl bg-white p-2" />
          </div>
        </div>
      )}
    </div>
  );
}
