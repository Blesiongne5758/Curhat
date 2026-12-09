import { useEffect, useState } from 'react';
import { ADMIN_USER_LIST } from '../data/luneaAssets';
import type {
  AdminUserEntry,
  AdoptionRequest,
  AdoptionSettings,
  ModerationReport,
  PetListing,
  ScreenId,
} from '../types/lunea';

interface AdminScreenProps {
  isCloudAdmin: boolean;
  pets: PetListing[];
  adoptionRequests: AdoptionRequest[];
  adminUsers: AdminUserEntry[];
  reports: ModerationReport[];
  adoptionSettings: AdoptionSettings;
  onNavigate: (screen: ScreenId) => void;
  onAddPet: (data: { name: string; feeLabel: string; status: PetListing['status']; location: string }) => Promise<void>;
  onUpdatePet: (petId: string, data: { name: string; feeLabel: string; status: PetListing['status'] }) => Promise<void>;
  onDeletePet: (petId: string) => Promise<void>;
  onUpdateAdoptionStatus: (petId: string, requestId: string, status: AdoptionRequest['status']) => Promise<void>;
  onSaveSettings: (settings: AdoptionSettings) => Promise<void>;
  onUpdateReportStatus: (reportId: string, status: ModerationReport['status']) => void;
  onSeedDatabase: () => Promise<void>;
}

const FEE_OPTIONS = ['Rp 0', 'Rp 10.000', 'Rp 25.000', 'Rp 50.000'];

export function AdminScreen({
  isCloudAdmin,
  pets,
  adoptionRequests,
  adminUsers,
  reports,
  adoptionSettings,
  onNavigate,
  onAddPet,
  onUpdatePet,
  onDeletePet,
  onUpdateAdoptionStatus,
  onSaveSettings,
  onUpdateReportStatus,
  onSeedDatabase,
}: AdminScreenProps) {
  const [activeTab, setActiveTab] = useState<'pets' | 'pengguna' | 'laporan'>('pets');
  const [adminFeeLabel, setAdminFeeLabel] = useState(adoptionSettings.adminFeeLabel);
  const [waiveDowry, setWaiveDowry] = useState(adoptionSettings.waiveDowry);
  const [savedNotice, setSavedNotice] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedDone, setSeedDone] = useState(false);

  const [editingPet, setEditingPet] = useState<PetListing | null>(null);
  const [editName, setEditName] = useState('');
  const [editFee, setEditFee] = useState('');
  const [editStatus, setEditStatus] = useState<PetListing['status']>('Tersedia');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newPetName, setNewPetName] = useState('');
  const [newPetFee, setNewPetFee] = useState('Rp200.000');
  const [newPetLocation, setNewPetLocation] = useState('Jakarta');

  useEffect(() => {
    setAdminFeeLabel(adoptionSettings.adminFeeLabel);
    setWaiveDowry(adoptionSettings.waiveDowry);
  }, [adoptionSettings.adminFeeLabel, adoptionSettings.waiveDowry]);

  const displayedUsers = adminUsers.length > 0 ? adminUsers : ADMIN_USER_LIST;

  const handleOpenEdit = (pet: PetListing) => {
    setEditingPet(pet);
    setEditName(pet.name);
    setEditFee(pet.feeLabel);
    setEditStatus(pet.status);
  };

  const handleSaveEdit = async () => {
    if (!editingPet) return;
    await onUpdatePet(editingPet.id, {
      name: editName.trim() || editingPet.name,
      feeLabel: editFee.trim() || editingPet.feeLabel,
      status: editStatus,
    });
    setEditingPet(null);
  };

  const handleCreatePet = async () => {
    await onAddPet({
      name: newPetName.trim() || 'Mochi',
      feeLabel: newPetFee.trim() || 'Rp200.000',
      status: 'Tersedia',
      location: newPetLocation.trim() || 'Jakarta',
    });
    setNewPetName('');
    setShowAddModal(false);
  };

  const handleSaveSettingsClick = async () => {
    await onSaveSettings({ adminFeeLabel, waiveDowry });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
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
        <div role="tablist" aria-label="Kategori Admin" className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-md">
          {([
            { id: 'pets', label: 'Pets Adoption' },
            { id: 'pengguna', label: 'Pengguna' },
            { id: 'laporan', label: 'Laporan' },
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
                          {pet.name}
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
                      className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-md flex items-center justify-between gap-gutter-md"
                    >
                      <div className="min-w-0">
                        <p className="font-title text-title-md truncate">
                          {req.petName} · {req.applicantName}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          Kontak: {req.contact} · {req.status}
                        </p>
                      </div>
                      {req.status === 'Menunggu' && (
                        <div className="flex items-center gap-gutter-xs shrink-0">
                          <button
                            type="button"
                            onClick={() => void onUpdateAdoptionStatus(req.petId, req.id, 'Disetujui')}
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
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'pengguna' && (
          <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Daftar Pengguna Aktif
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
                      <td className="py-gutter-sm pr-gutter-sm font-body text-body-md">{u.displayName}</td>
                      <td className="py-gutter-sm px-gutter-xs font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {u.username}
                      </td>
                      <td className="py-gutter-sm px-gutter-xs font-mono text-mono-sm tabular-nums">{u.points}</td>
                      <td className="py-gutter-sm pl-gutter-xs text-right">
                        <span className="inline-block px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md">
                          {u.status}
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
      </main>

      {/* Edit Pet Modal */}
      {editingPet && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg">Edit {editingPet.name}</h2>
              <button type="button" aria-label="Tutup" onClick={() => setEditingPet(null)} className="w-8 h-8 rounded-full bg-light-surface-container-low flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Nama</span>
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Biaya Mahar</span>
              <input type="text" value={editFee} onChange={(e) => setEditFee(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Status</span>
              <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as PetListing['status'])} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md">
                <option value="Tersedia">Tersedia</option>
                <option value="Proses">Proses</option>
                <option value="Diadopsi">Diadopsi</option>
              </select>
            </label>
            <button type="button" onClick={() => void handleSaveEdit()} className="w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg">
              Simpan Perubahan
            </button>
          </div>
        </div>
      )}

      {/* Add Pet Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg">Tambah Hewan</h2>
              <button type="button" aria-label="Tutup" onClick={() => setShowAddModal(false)} className="w-8 h-8 rounded-full bg-light-surface-container-low flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Nama Hewan</span>
              <input type="text" value={newPetName} onChange={(e) => setNewPetName(e.target.value)} placeholder="Contoh: Mochi" className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Lokasi</span>
              <input type="text" value={newPetLocation} onChange={(e) => setNewPetLocation(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Biaya Mahar</span>
              <input type="text" value={newPetFee} onChange={(e) => setNewPetFee(e.target.value)} className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-body-md" />
            </label>
            <button type="button" onClick={() => void handleCreatePet()} className="w-full min-h-[44px] py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg">
              Tambahkan Hewan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
