import { useState } from 'react';
import { getPetImage } from '../data/luneaAssets';
import { ResilientImage } from '../components/ResilientImage';
import type { AdoptionRequest, AdoptionSettings, PetListing, ScreenId } from '../types/lunea';

interface PetsScreenProps {
  pets: PetListing[];
  adoptionRequests: AdoptionRequest[];
  adoptionSettings: AdoptionSettings;
  onNavigate: (screen: ScreenId) => void;
  onToggleFavoritePet: (petId: string) => void;
  onSubmitAdoption: (pet: PetListing, applicantName: string, contact: string) => Promise<void>;
  onUpdateAdoptionStatus: (petId: string, requestId: string, status: AdoptionRequest['status']) => Promise<void>;
  onCreatePetOffer: (data: {
    name: string;
    meta: string;
    location: string;
    feeLabel: string;
    description: string;
  }) => Promise<void>;
  onDeletePetOffer: (petId: string) => Promise<void>;
  onReportPet: (pet: PetListing, reason: string) => Promise<void>;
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
  const [adoptTarget, setAdoptTarget] = useState<PetListing | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [contact, setContact] = useState('');
  const [adoptSubmitted, setAdoptSubmitted] = useState(false);
  const [reportPetTarget, setReportPetTarget] = useState<PetListing | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);

  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerName, setOfferName] = useState('');
  const [offerMeta, setOfferMeta] = useState('');
  const [offerLoc, setOfferLoc] = useState('');
  const [offerFee, setOfferFee] = useState('');
  const [offerDesc, setOfferDesc] = useState('');

  const myOffers = pets.filter((p) => p.isMine);

  const handleOpenAdopt = (pet: PetListing) => {
    setAdoptTarget(pet);
    setAdoptSubmitted(false);
    setApplicantName('');
    setContact('');
  };

  const handleConfirmAdopt = async () => {
    if (!adoptTarget) return;
    await onSubmitAdoption(
      adoptTarget,
      applicantName.trim() || 'Dreamer',
      contact.trim() || '0812xxxx'
    );
    setAdoptSubmitted(true);
  };

  const handlePublishOffer = async () => {
    await onCreatePetOffer({
      name: offerName.trim() || 'Luna',
      meta: offerMeta.trim() || 'Kucing · 3 bulan · Sehat',
      location: offerLoc.trim() || 'Jakarta',
      feeLabel: offerFee.trim() || 'Rp200.000',
      description: offerDesc.trim() || 'Hewan sehat, ramah, dan siap menjadi teman baru di rumahmu.',
    });
    setOfferName('');
    setOfferMeta('');
    setOfferLoc('');
    setOfferFee('');
    setOfferDesc('');
    setShowOfferModal(false);
    setActiveTab('tawaran-saya');
  };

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
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_back</span>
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
        <button
          type="button"
          onClick={() => setShowOfferModal(true)}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors min-h-[40px]"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-md">Tawarkan</span>
        </button>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full">
        {/* Mode Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
          <div role="tablist" aria-label="Menu Adopsi" className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-sm w-full">
            {([
              { id: 'cari-adopsi', label: 'Cari Adopsi' },
              { id: 'tawaran-saya', label: 'Tawaran Saya' },
            ] as const).map((tab) => {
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {pets.map((pet) => (
              <article
                key={pet.id}
                className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative">
                    <ResilientImage
                      src={getPetImage(pet.imageKey)}
                      alt={`${pet.name}, siap diadopsi`}
                      fallbackIcon="pets"
                      className="w-full aspect-[4/3] object-cover"
                    />
                    <span className="absolute bottom-3 left-3 px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary">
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
                      <div className="flex items-center gap-gutter-xs">
                        <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                          {pet.name}
                        </h2>
                        <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                          {pet.gender}
                        </span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {pet.meta}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-gutter-md">
                      <div className="inline-flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary" aria-hidden="true">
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
            ))}
          </div>
        )}

        {/* Panel 2: Tawaran Saya */}
        {activeTab === 'tawaran-saya' && (
          <div className="flex flex-col gap-gutter-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {myOffers.map((pet) => (
                <article
                  key={pet.id}
                  className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex items-center justify-between gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <ResilientImage
                      src={getPetImage(pet.imageKey)}
                      alt={pet.name}
                      fallbackIcon="pets"
                      className="w-14 h-14 rounded-md object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {pet.name}
                      </h3>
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
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>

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
                          </p>
                        </div>
                        <span className="px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-label text-label-md">
                          {req.status}
                        </span>
                      </div>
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
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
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
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Nama Hewan</span>
              <input
                type="text"
                value={offerName}
                onChange={(e) => setOfferName(e.target.value)}
                placeholder="Contoh: Luna"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Jenis &amp; Usia</span>
              <input
                type="text"
                value={offerMeta}
                onChange={(e) => setOfferMeta(e.target.value)}
                placeholder="Contoh: Kucing · 3 bulan · Sehat"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Lokasi</span>
                <input
                  type="text"
                  value={offerLoc}
                  onChange={(e) => setOfferLoc(e.target.value)}
                  placeholder="Jakarta"
                  className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Biaya Mahar</span>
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
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Deskripsi</span>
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

      {/* Apply Adoption Modal */}
      {adoptTarget && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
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
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>

            {!adoptSubmitted ? (
              <div className="flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Nama Pengaju</span>
                  <input
                    type="text"
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Nama lengkapmu"
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Kontak / WhatsApp</span>
                  <input
                    type="tel"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="0812xxxx"
                    className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                  />
                </label>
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
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">check_circle</span>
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
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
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
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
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
