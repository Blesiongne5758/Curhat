import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PET_CATEGORY_OPTIONS,
  getPetCategory,
  getPetImage,
} from '../data/luneaAssets';
import { ResilientImage } from '../components/ResilientImage';
import { compressImageFileToDataUrl } from '../lib/imageUpload';
import type {
  AdoptionRequest,
  AdoptionSettings,
  PetCategory,
  PetListing,
  ScreenId,
} from '../types/lunea';

interface PetsScreenProps {
  pets: PetListing[];
  adoptionRequests: AdoptionRequest[];
  adoptionSettings: AdoptionSettings;
  onNavigate: (screen: ScreenId) => void;
  onToggleFavoritePet: (petId: string) => void;
  onSubmitAdoption: (
    pet: PetListing,
    applicantName: string,
    contact: string,
    qrisProofDataUrl?: string
  ) => Promise<void>;
  onUpdateAdoptionStatus: (
    petId: string,
    requestId: string,
    status: AdoptionRequest['status'],
    paymentStatus?: AdoptionRequest['paymentStatus']
  ) => Promise<void>;
  onCreatePetOffer: (data: {
    name: string;
    category: PetCategory;
    gender: 'male' | 'female';
    meta: string;
    location: string;
    feeLabel: string;
    description: string;
    imageKey: PetListing['imageKey'];
    imageDataUrl?: string;
  }) => Promise<void>;
  onDeletePetOffer: (petId: string) => Promise<void>;
  onReportPet: (pet: PetListing, reason: string) => Promise<void>;
}

interface PhotoPreviewState {
  src: string;
  title: string;
  category: PetCategory;
  subtitle: string;
  location?: string;
  status?: PetListing['status'];
  pet?: PetListing;
}

export function PetsScreen({
  pets,
  adoptionRequests,
  adoptionSettings,
  onNavigate,
  onToggleFavoritePet,
  onSubmitAdoption,
  onUpdateAdoptionStatus,
  onCreatePetOffer,
  onDeletePetOffer,
  onReportPet,
}: PetsScreenProps) {
  const [activeTab, setActiveTab] = useState<'cari-adopsi' | 'tawaran-saya'>('cari-adopsi');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | PetCategory>('Semua');
  const [previewPhoto, setPreviewPhoto] = useState<PhotoPreviewState | null>(null);

  const [adoptTarget, setAdoptTarget] = useState<PetListing | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [contact, setContact] = useState('');
  const [adoptQrisProofDataUrl, setAdoptQrisProofDataUrl] = useState<string | undefined>(undefined);
  const [adoptProofError, setAdoptProofError] = useState<string | null>(null);
  const adoptProofInputRef = useRef<HTMLInputElement | null>(null);
  const [adoptSubmitted, setAdoptSubmitted] = useState(false);
  const [reportPetTarget, setReportPetTarget] = useState<PetListing | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);

  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerName, setOfferName] = useState('');
  const [offerCategory, setOfferCategory] = useState<PetCategory>('Kucing');
  const [offerGender, setOfferGender] = useState<'male' | 'female'>('male');
  const [offerMeta, setOfferMeta] = useState('');
  const [offerLoc, setOfferLoc] = useState('');
  const [offerFee, setOfferFee] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerImageDataUrl, setOfferImageDataUrl] = useState<string | undefined>(undefined);
  const [offerImageError, setOfferImageError] = useState<string | null>(null);
  const [offerUploadingImage, setOfferUploadingImage] = useState(false);
  const offerFileInputRef = useRef<HTMLInputElement | null>(null);

  const myOffers = pets.filter((p) => p.isMine);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Semua: pets.length };
    for (const opt of PET_CATEGORY_OPTIONS) {
      counts[opt.id] = 0;
    }
    for (const pet of pets) {
      const cat = getPetCategory(pet);
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [pets]);

  const filteredPets = useMemo(() => {
    if (selectedCategory === 'Semua') return pets;
    return pets.filter((pet) => getPetCategory(pet) === selectedCategory);
  }, [pets, selectedCategory]);

  useEffect(() => {
    if (!previewPhoto) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewPhoto(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewPhoto]);

  const getCategoryDefaultImageKey = (category: PetCategory): PetListing['imageKey'] => {
    return (
      PET_CATEGORY_OPTIONS.find((opt) => opt.id === category)?.defaultImageKey || 'cat'
    );
  };

  const getPetDisplaySrc = (pet: PetListing) =>
    pet.imageDataUrl || getPetImage(pet.imageKey);

  const handleOpenPetPreview = (pet: PetListing) => {
    setPreviewPhoto({
      src: getPetDisplaySrc(pet),
      title: pet.name,
      category: getPetCategory(pet),
      subtitle: pet.meta,
      location: pet.location,
      status: pet.status,
      pet,
    });
  };

  const handleOfferFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOfferImageError(null);
    setOfferUploadingImage(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setOfferImageDataUrl(compressed);
    } catch (err) {
      setOfferImageError(
        err instanceof Error ? err.message : 'Gagal memproses foto hewan.'
      );
    } finally {
      setOfferUploadingImage(false);
      if (offerFileInputRef.current) {
        offerFileInputRef.current.value = '';
      }
    }
  };

  const handleOpenAdopt = (pet: PetListing) => {
    setAdoptTarget(pet);
    setAdoptSubmitted(false);
    setApplicantName('');
    setContact('');
    setAdoptQrisProofDataUrl(undefined);
    setAdoptProofError(null);
  };

  const handleAdoptProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAdoptProofError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setAdoptQrisProofDataUrl(compressed);
    } catch (err) {
      setAdoptProofError(err instanceof Error ? err.message : 'Gagal membaca file bukti QRIS.');
    } finally {
      if (adoptProofInputRef.current) adoptProofInputRef.current.value = '';
    }
  };

  const handleConfirmAdopt = async () => {
    if (!adoptTarget) return;
    await onSubmitAdoption(
      adoptTarget,
      applicantName.trim() || 'Dreamer',
      contact.trim() || '0812xxxx',
      adoptQrisProofDataUrl
    );
    setAdoptSubmitted(true);
  };

  const handlePublishOffer = async () => {
    const defaultMetaByCategory = `${offerCategory} · 3 bulan · Sehat`;
    const imageKey = getCategoryDefaultImageKey(offerCategory);
    await onCreatePetOffer({
      name: offerName.trim() || 'Luna',
      category: offerCategory,
      gender: offerGender,
      meta: offerMeta.trim() || defaultMetaByCategory,
      location: offerLoc.trim() || 'Jakarta',
      feeLabel: offerFee.trim() || 'Rp200.000',
      description:
        offerDesc.trim() || 'Hewan sehat, ramah, dan siap menjadi teman baru di rumahmu.',
      imageKey,
      imageDataUrl: offerImageDataUrl,
    });
    setOfferName('');
    setOfferCategory('Kucing');
    setOfferGender('male');
    setOfferMeta('');
    setOfferLoc('');
    setOfferFee('');
    setOfferDesc('');
    setOfferImageDataUrl(undefined);
    setOfferImageError(null);
    setShowOfferModal(false);
    setActiveTab('tawaran-saya');
  };

  const offerPreviewSrc =
    offerImageDataUrl || getPetImage(getCategoryDefaultImageKey(offerCategory));

  return (
    <div className="w-full flex flex-col">
      {/* Top Header */}
      <header className="flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            aria-label="Kembali ke Beranda"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <span
            className="material-symbols-outlined material-symbols-filled text-headline-md text-light-primary dark:text-dark-primary"
            aria-hidden="true"
          >
            pets
          </span>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Pets Adoption
          </h1>
        </div>
        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('petshop')}
            aria-label="Buka Petshop"
            title="Buka Petshop"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm hover:opacity-90 transition-opacity shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              storefront
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowOfferModal(true)}
            aria-label="Tawarkan Hewan Adopsi"
            title="Tawarkan Hewan Adopsi"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              add
            </span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full">
        {/* Mode Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
          <div
            role="tablist"
            aria-label="Menu Adopsi"
            className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-sm w-full"
          >
            {(
              [
                { id: 'cari-adopsi', label: 'Cari Adopsi' },
                { id: 'tawaran-saya', label: 'Tawaran Saya' },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] py-gutter-sm px-gutter-md rounded-full text-center transition-colors ${
                    selected
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span className="font-label text-label-md">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {adoptionSettings.waiveDowry
              ? `Bebas biaya mahar · Biaya layanan ${adoptionSettings.adminFeeLabel}`
              : `Biaya layanan ${adoptionSettings.adminFeeLabel}`}
          </p>
        </div>

        {/* Panel 1: Cari Adopsi */}
        {activeTab === 'cari-adopsi' && (
          <div className="flex flex-col gap-gutter-md">
            {/* Pet Category Filter (All Types of Pets) */}
            <div
              role="group"
              aria-label="Kategori Jenis Hewan Peliharaan"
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
                  Semua ({categoryCounts.Semua || 0})
                </span>
              </button>

              {PET_CATEGORY_OPTIONS.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const count = categoryCounts[cat.id] || 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full border shrink-0 transition-colors ${
                      isSelected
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

            {filteredPets.length === 0 ? (
              <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  aria-hidden="true"
                >
                  pets
                </span>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Belum ada hewan peliharaan kategori {selectedCategory} yang ditawarkan saat ini.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('Semua')}
                    className="min-h-[40px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
                  >
                    Tampilkan Semua Hewan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedCategory !== 'Semua') {
                        setOfferCategory(selectedCategory);
                      }
                      setShowOfferModal(true);
                    }}
                    className="min-h-[40px] px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                  >
                    Tawarkan {selectedCategory}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                {filteredPets.map((pet) => {
                  const petCategory = getPetCategory(pet);
                  return (
                    <article
                      key={pet.id}
                      className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative group">
                          <button
                            type="button"
                            onClick={() => handleOpenPetPreview(pet)}
                            aria-label={`Lihat foto ${pet.name} ke layar penuh`}
                            className="block w-full text-left cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                          >
                            <ResilientImage
                              src={getPetDisplaySrc(pet)}
                              alt={`${pet.name}, siap diadopsi`}
                              fallbackIcon="pets"
                              className="w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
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
                          <span className="pointer-events-none absolute bottom-3 left-3 px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary">
                            <span className="font-label text-label-md">
                              {pet.status === 'Tersedia' ? 'Siap Diadopsi' : pet.status}
                            </span>
                          </span>
                          <button
                            type="button"
                            aria-label={`Laporkan ${pet.name}`}
                            onClick={() => {
                              setReportPetTarget(pet);
                              setReportReason('');
                              setReportSent(false);
                            }}
                            className="absolute top-3 left-3 w-9 h-9 rounded-full bg-light-surface-container-lowest/90 flex items-center justify-center text-light-on-surface-variant shadow-sm"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              flag
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Simpan ${pet.name} ke favorit`}
                            onClick={() => onToggleFavoritePet(pet.id)}
                            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-light-surface-container-lowest/90 flex items-center justify-center text-accent shadow-sm"
                          >
                            <span
                              className={`material-symbols-outlined text-title-lg ${
                                pet.isFavorited ? 'material-symbols-filled' : ''
                              }`}
                              aria-hidden="true"
                            >
                              {pet.isFavorited ? 'favorite' : 'favorite_border'}
                            </span>
                          </button>
                        </div>

                        <div className="p-gutter-lg flex flex-col gap-gutter-md">
                          <div>
                            <div className="flex items-center justify-between gap-gutter-xs">
                              <div className="flex items-center gap-gutter-xs min-w-0">
                                <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface truncate">
                                  {pet.name}
                                </h2>
                                <span
                                  className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary shrink-0"
                                  aria-hidden="true"
                                >
                                  {pet.gender}
                                </span>
                              </div>
                              <span className="px-gutter-sm py-0.5 rounded-full bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm shrink-0">
                                {petCategory}
                              </span>
                            </div>
                            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {pet.meta}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-gutter-md">
                            <div className="inline-flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              <span
                                className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary"
                                aria-hidden="true"
                              >
                                location_on
                              </span>
                              <span className="font-body text-body-md">{pet.location}</span>
                            </div>
                            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-accent-container text-on-accent-container">
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                payments
                              </span>
                              <span className="font-label text-label-lg tabular-nums">
                                {adoptionSettings.waiveDowry ? 'Gratis Mahar' : pet.feeLabel}
                              </span>
                            </span>
                          </div>

                          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                            {pet.description}
                          </p>
                        </div>
                      </div>

                      <footer className="px-gutter-lg pb-gutter-lg pt-gutter-xs">
                        <button
                          type="button"
                          disabled={pet.status === 'Diadopsi'}
                          onClick={() => handleOpenAdopt(pet)}
                          className={`w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full shadow-sm transition-colors duration-state-change ${
                            pet.status === 'Diadopsi'
                              ? 'bg-light-surface-container-high text-light-on-surface-variant cursor-not-allowed'
                              : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                          }`}
                        >
                          <span className="font-label text-label-lg">
                            {pet.status === 'Diadopsi' ? 'Sudah Diadopsi' : 'Ajukan Adopsi'}
                          </span>
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Panel 2: Tawaran Saya */}
        {activeTab === 'tawaran-saya' && (
          <div className="flex flex-col gap-gutter-lg">
            {myOffers.length === 0 ? (
              <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm shadow-sm">
                <span
                  className="material-symbols-outlined text-headline-lg text-light-primary dark:text-dark-primary"
                  aria-hidden="true"
                >
                  pets
                </span>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Belum ada tawaran adopsi darimu
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
                  Kamu bisa menawarkan kucing, anjing, kelinci, burung, hamster, ikan, atau hewan peliharaan lainnya agar menemukan rumah penuh kasih.
                </p>
                <button
                  type="button"
                  onClick={() => setShowOfferModal(true)}
                  className="mt-1 inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-lg py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    add
                  </span>
                  Tawarkan Hewan
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {myOffers.map((pet) => (
                  <article
                    key={pet.id}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <button
                        type="button"
                        onClick={() => handleOpenPetPreview(pet)}
                        aria-label={`Lihat foto ${pet.name} ke layar penuh`}
                        className="relative shrink-0 rounded-md overflow-hidden cursor-zoom-in group"
                      >
                        <ResilientImage
                          src={getPetDisplaySrc(pet)}
                          alt={pet.name}
                          fallbackIcon="pets"
                          className="w-14 h-14 rounded-md object-cover"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                        >
                          <span className="material-symbols-outlined text-title-sm">fullscreen</span>
                        </span>
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {pet.name}
                          </h3>
                          <span className="px-1.5 py-0.5 rounded-full bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm shrink-0">
                            {getPetCategory(pet)}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {pet.meta} · {pet.location}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container">
                        <span className="font-label text-label-md">{pet.status}</span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Hapus tawaran ${pet.name}`}
                        onClick={() => void onDeletePetOffer(pet.id)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container/40"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {adoptionRequests.length > 0 && (
              <section className="flex flex-col gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Pengajuan Adopsi Masuk
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  {adoptionRequests.map((req) => (
                    <article
                      key={req.id}
                      className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {req.petName} · {req.applicantName}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Kontak: {req.contact}
                            {req.paymentStatus ? ` · Mahar: ${req.paymentStatus}` : ''}
                          </p>
                        </div>
                        <span className="px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-label text-label-md">
                          {req.status}
                        </span>
                      </div>
                      {req.qrisProofDataUrl && (
                        <div className="flex items-center gap-gutter-sm">
                          <img
                            src={req.qrisProofDataUrl}
                            alt={`Bukti QRIS mahar ${req.petName}`}
                            className="w-16 h-16 rounded-lg object-cover border border-light-outline-variant bg-white"
                          />
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Bukti pembayaran QRIS mahar telah diunggah
                          </span>
                        </div>
                      )}
                      {req.status === 'Menunggu' && (
                        <div className="flex items-center gap-gutter-xs pt-1">
                          <button
                            type="button"
                            onClick={() => void onUpdateAdoptionStatus(req.petId, req.id, 'Disetujui')}
                            className="flex-1 min-h-[36px] rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            onClick={() => void onUpdateAdoptionStatus(req.petId, req.id, 'Ditolak')}
                            className="flex-1 min-h-[36px] rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
                          >
                            Tolak
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Offer Pet Modal */}
      {showOfferModal && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Tawarkan Hewan Adopsi
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowOfferModal(false)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {/* Pet Photo Upload + Fullscreen Preview */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Foto Hewan
              </span>
              <div className="relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewPhoto({
                      src: offerPreviewSrc,
                      title: offerName.trim() || `Foto ${offerCategory}`,
                      category: offerCategory,
                      subtitle: offerMeta.trim() || `${offerCategory} · Siap Diadopsi`,
                      location: offerLoc.trim() || undefined,
                    })
                  }
                  aria-label="Lihat foto pratinjau layar penuh"
                  className="block w-full cursor-zoom-in"
                >
                  <ResilientImage
                    src={offerPreviewSrc}
                    alt={`Pratinjau foto ${offerCategory}`}
                    fallbackIcon="pets"
                    className="w-full h-40 object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-title-sm">fullscreen</span>
                  </span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
                <input
                  ref={offerFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleOfferFileChange(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={offerUploadingImage}
                  onClick={() => offerFileInputRef.current?.click()}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                    add_a_photo
                  </span>
                  <span>
                    {offerUploadingImage
                      ? 'Memproses...'
                      : offerImageDataUrl
                      ? 'Ganti Foto'
                      : 'Unggah Foto Hewan'}
                  </span>
                </button>
                {offerImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setOfferImageDataUrl(undefined)}
                    className="min-h-[36px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
              {offerImageError && (
                <p className="font-body text-body-sm text-light-error">{offerImageError}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Kategori Hewan
                </span>
                <select
                  value={offerCategory}
                  onChange={(e) => setOfferCategory(e.target.value as PetCategory)}
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                >
                  {PET_CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Jenis Kelamin
                </span>
                <select
                  value={offerGender}
                  onChange={(e) => setOfferGender(e.target.value as 'male' | 'female')}
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value="male">Jantan</option>
                  <option value="female">Betina</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Nama Hewan
              </span>
              <input
                type="text"
                value={offerName}
                onChange={(e) => setOfferName(e.target.value)}
                placeholder="Contoh: Luna / Bruno / Mochi"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Ras, Usia &amp; Kondisi
              </span>
              <input
                type="text"
                value={offerMeta}
                onChange={(e) => setOfferMeta(e.target.value)}
                placeholder={`Contoh: ${offerCategory} · 3 bulan · Sehat`}
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Lokasi
                </span>
                <input
                  type="text"
                  value={offerLoc}
                  onChange={(e) => setOfferLoc(e.target.value)}
                  placeholder="Jakarta"
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Biaya Mahar
                </span>
                <input
                  type="text"
                  value={offerFee}
                  onChange={(e) => setOfferFee(e.target.value)}
                  placeholder="Rp200.000"
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                />
              </label>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Deskripsi
              </span>
              <textarea
                rows={2}
                value={offerDesc}
                onChange={(e) => setOfferDesc(e.target.value)}
                placeholder="Ceritakan sifat dan kebiasaan hewan..."
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <button
              type="button"
              onClick={() => void handlePublishOffer()}
              className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Publikasikan Tawaran
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Photo Preview Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex flex-col items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau foto ${previewPhoto.title}`}
          onClick={() => setPreviewPhoto(null)}
        >
          <button
            type="button"
            aria-label="Tutup pratinjau foto"
            onClick={() => setPreviewPhoto(null)}
            className="fixed top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              close
            </span>
          </button>

          <div
            className="max-w-5xl w-full flex flex-col items-center gap-gutter-md"
            onClick={(e) => e.stopPropagation()}
          >
            <ResilientImage
              src={previewPhoto.src}
              alt={previewPhoto.title}
              fallbackIcon="pets"
              className="max-w-full max-h-[76vh] w-auto h-auto object-contain rounded-xl shadow-2xl"
            />

            <div className="w-full max-w-xl rounded-xl bg-white/10 border border-white/15 backdrop-blur-md px-gutter-lg py-gutter-md text-white flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="min-w-0">
                <div className="flex items-center gap-gutter-xs flex-wrap">
                  <h2 className="font-headline text-title-lg text-white">
                    {previewPhoto.title}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 font-label text-label-sm text-white">
                    {previewPhoto.category}
                  </span>
                  {previewPhoto.status && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 font-label text-label-sm text-emerald-200">
                      {previewPhoto.status === 'Tersedia' ? 'Siap Diadopsi' : previewPhoto.status}
                    </span>
                  )}
                </div>
                <p className="font-body text-body-sm text-white/80">
                  {previewPhoto.subtitle}
                  {previewPhoto.location ? ` · ${previewPhoto.location}` : ''}
                </p>
              </div>

              {previewPhoto.pet &&
                previewPhoto.pet.status !== 'Diadopsi' &&
                !previewPhoto.pet.isMine && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewPhoto.pet!;
                      setPreviewPhoto(null);
                      handleOpenAdopt(target);
                    }}
                    className="min-h-[40px] px-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-md shrink-0"
                  >
                    Ajukan Adopsi
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Apply Adoption Modal */}
      {adoptTarget && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Ajukan Adopsi {adoptTarget.name}
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setAdoptTarget(null)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {!adoptSubmitted ? (
              <div className="flex flex-col gap-gutter-md">
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-body-sm">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Mahar Adopsi · Admin {adoptionSettings.adminFeeLabel}
                  </span>
                  <span className="font-title text-title-sm text-light-primary dark:text-dark-primary tabular-nums">
                    {adoptionSettings.waiveDowry ? 'Gratis Mahar' : adoptTarget.feeLabel}
                  </span>
                </div>

                {adoptionSettings.adminQrisImageDataUrl && (
                  <div className="rounded-xl bg-white p-3 border border-light-outline-variant flex flex-col items-center gap-1.5 text-center">
                    <img
                      src={adoptionSettings.adminQrisImageDataUrl}
                      alt="QRIS Pembayaran Mahar Adopsi Lunea"
                      className="max-h-44 object-contain rounded-lg"
                    />
                    <span className="font-body text-body-sm text-neutral-700">
                      Scan QRIS untuk pembayaran mahar adopsi, lalu upload bukti bayar di bawah.
                    </span>
                  </div>
                )}

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Nama Pengaju
                  </span>
                  <input
                    type="text"
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Nama lengkapmu"
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Kontak / WhatsApp
                  </span>
                  <input
                    type="tel"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                  />
                </label>

                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Upload Bukti QRIS Pembayaran Mahar
                  </span>
                  <input
                    ref={adoptProofInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleAdoptProofFileChange(e)}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => adoptProofInputRef.current?.click()}
                      className="min-h-[38px] px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md inline-flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">qr_code_2</span>
                      {adoptQrisProofDataUrl ? 'Ganti Bukti QRIS' : 'Upload Bukti QRIS'}
                    </button>
                    {adoptQrisProofDataUrl && (
                      <button
                        type="button"
                        onClick={() => setAdoptQrisProofDataUrl(undefined)}
                        className="min-h-[38px] px-gutter-sm rounded-full text-light-error font-label text-label-md"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  {adoptQrisProofDataUrl && (
                    <img
                      src={adoptQrisProofDataUrl}
                      alt="Pratinjau bukti bayar mahar QRIS"
                      className="w-24 h-24 object-cover rounded-lg border border-light-outline-variant mt-1 bg-white"
                    />
                  )}
                  {adoptProofError && (
                    <p className="font-body text-body-sm text-light-error">{adoptProofError}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleConfirmAdopt()}
                  className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                >
                  Kirim Pengajuan
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md text-center">
                <div className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center mx-auto">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    check_circle
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  Pengajuan adopsi terkirim! Pengasuh hewan akan segera menghubungimu.
                </p>
                <button
                  type="button"
                  onClick={() => setAdoptTarget(null)}
                  className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                >
                  Selesai
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Report Pet Listing Modal */}
      {reportPetTarget && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Laporkan Listing {reportPetTarget.name}
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setReportPetTarget(null)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            {reportSent ? (
              <div className="flex flex-col gap-gutter-md text-center">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Laporan untuk {reportPetTarget.name} telah dikirim ke tim moderasi Lunea.
                </p>
                <button
                  type="button"
                  onClick={() => setReportPetTarget(null)}
                  className="w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
                >
                  Selesai
                </button>
              </div>
            ) : (
              <>
                <textarea
                  rows={3}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Alasan pelaporan (misal: informasi tidak sesuai)..."
                  className="w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant p-gutter-md text-body-md"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await onReportPet(
                      reportPetTarget,
                      reportReason.trim() || `Verifikasi listing ${reportPetTarget.name}`
                    );
                    setReportSent(true);
                  }}
                  className="w-full min-h-[44px] py-2 rounded-full bg-accent text-on-accent font-label text-label-lg"
                >
                  Kirim Laporan
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
