import { useState } from 'react';
import { getDiaryImage } from '../data/luneaAssets';
import { ResilientImage } from '../components/ResilientImage';
import type { DiaryEntry, ScreenId } from '../types/lunea';

interface DiaryScreenProps {
  userUid: string;
  diaries: DiaryEntry[];
  onNavigate: (screen: ScreenId) => void;
  onToggleFavorite: (id: string) => void;
  onCreateDiary: (data: { title: string; content: string; visibility: 'pribadi' | 'publik' }) => Promise<void>;
  onUpdateDiary: (id: string, data: { title: string; content: string; visibility: 'pribadi' | 'publik' }) => Promise<void>;
  onDeleteDiary: (id: string) => Promise<void>;
}

export function DiaryScreen({
  userUid,
  diaries,
  onNavigate,
  onToggleFavorite,
  onCreateDiary,
  onUpdateDiary,
  onDeleteDiary,
}: DiaryScreenProps) {
  const [activeTab, setActiveTab] = useState<'pribadi' | 'publik' | 'favorit'>('pribadi');
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);
  const [isEditingSelected, setIsEditingSelected] = useState(false);
  const [editDraftContent, setEditDraftContent] = useState('');
  const [editDraftVis, setEditDraftVis] = useState<'pribadi' | 'publik'>('pribadi');
  const [newContent, setNewContent] = useState('');
  const [newVisibility, setNewVisibility] = useState<'pribadi' | 'publik'>('pribadi');

  const filtered = diaries.filter((d) => {
    if (activeTab === 'pribadi') return d.visibility === 'pribadi';
    if (activeTab === 'publik') return d.visibility === 'publik';
    return d.isFavorite;
  });

  const featuredEntry = filtered.find((d) => d.imageKey === 'sunset') || filtered[0];
  const secondaryEntries = filtered.filter((d) => d.id !== featuredEntry?.id);

  const handleSave = async () => {
    const trimmed = newContent.trim();
    if (!trimmed) return;
    const firstSentence = trimmed.split('\n')[0].slice(0, 80);
    await onCreateDiary({
      title: firstSentence,
      content: trimmed,
      visibility: newVisibility,
    });
    setNewContent('');
    setShowNewModal(false);
    setActiveTab(newVisibility);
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
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Diary Pribadi
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="hidden md:inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shadow-sm hover:bg-light-primary-container"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          Tulis Diary
        </button>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-5xl w-full">
        {/* Filter Tabs */}
        <div role="tablist" aria-label="Filter Diary" className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-md">
          {(['pribadi', 'publik', 'favorit'] as const).map((tab) => {
            const isSelected = activeTab === tab;
            const label = tab === 'pribadi' ? 'Pribadi' : tab === 'publik' ? 'Publik' : 'Favorit';
            return (
              <button
                key={tab}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab)}
                className={`min-h-[40px] py-gutter-sm px-gutter-md rounded-full text-center transition-colors ${
                  isSelected
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="font-label text-label-md whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-headline-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
              menu_book
            </span>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Belum ada catatan di kategori ini
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Mulai tulis perasaanmu hari ini untuk menyimpannya di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Featured Diary Card */}
            {featuredEntry && (
              <article className="lg:col-span-6 relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-inverse-surface">
                {getDiaryImage(featuredEntry.imageKey) ? (
                  <ResilientImage
                    src={getDiaryImage(featuredEntry.imageKey)!}
                    alt={featuredEntry.title}
                    fallbackIcon="wb_twilight"
                    className="w-full h-56 md:h-64 object-cover"
                  />
                ) : (
                  <div className="w-full h-56 md:h-64 bg-gradient-to-br from-light-primary to-light-primary-container" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex flex-col justify-end p-gutter-lg gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedEntry(featuredEntry)}
                    className="text-left font-title text-title-md text-white text-pretty hover:underline"
                  >
                    {featuredEntry.title}
                  </button>
                  <div className="flex items-center justify-between pt-gutter-xs">
                    <span className="font-body text-body-sm text-white/90 tabular-nums">
                      {featuredEntry.dateLabel}
                    </span>
                    <button
                      type="button"
                      aria-label="Sukai catatan diary"
                      onClick={() => onToggleFavorite(featuredEntry.id)}
                      className={`w-10 h-10 rounded-full bg-white/20 flex items-center justify-center transition-colors ${
                        featuredEntry.isFavorite ? 'text-accent-container' : 'text-white'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-title-md ${
                          featuredEntry.isFavorite ? 'material-symbols-filled' : ''
                        }`}
                        aria-hidden="true"
                      >
                        {featuredEntry.isFavorite ? 'favorite' : 'favorite_border'}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            )}

            {/* Secondary Diary Cards */}
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              {secondaryEntries.map((entry) => {
                const imgUrl = getDiaryImage(entry.imageKey);
                return (
                  <article
                    key={entry.id}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex items-center gap-gutter-md"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(entry)}
                      className="flex-1 flex items-center gap-gutter-md text-left min-w-0"
                    >
                      {imgUrl ? (
                        <ResilientImage
                          src={imgUrl}
                          alt={entry.title}
                          fallbackIcon="edit_note"
                          className="w-20 h-20 rounded-md object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-headline-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                            edit_note
                          </span>
                        </div>
                      )}
                      <div className="flex-1 flex flex-col gap-gutter-xs min-w-0">
                        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface text-pretty line-clamp-2">
                          {entry.title}
                        </h2>
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {entry.dateLabel}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label="Sukai catatan"
                      onClick={() => onToggleFavorite(entry.id)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        entry.isFavorite
                          ? 'text-accent'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-title-md ${
                          entry.isFavorite ? 'material-symbols-filled' : ''
                        }`}
                        aria-hidden="true"
                      >
                        {entry.isFavorite ? 'favorite' : 'favorite_border'}
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Floating Add Diary Button (Mobile) */}
      <button
        type="button"
        aria-label="Tulis diary baru"
        onClick={() => setShowNewModal(true)}
        className="md:hidden fixed bottom-20 right-4 z-20 w-14 h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-md flex items-center justify-center hover:bg-light-primary-container transition-colors duration-state-change"
      >
        <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
          add
        </span>
      </button>

      {/* New Diary Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="diary-modal-title"
        >
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 id="diary-modal-title" className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Tulis Diary Baru
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowNewModal(false)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-gutter-xs p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high">
              {(['pribadi', 'publik'] as const).map((vis) => (
                <button
                  key={vis}
                  type="button"
                  onClick={() => setNewVisibility(vis)}
                  className={`py-1.5 rounded-full font-label text-label-md transition-colors ${
                    newVisibility === vis
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {vis === 'pribadi' ? 'Pribadi' : 'Publik'}
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Ceritakan perasaanmu hari ini..."
              className="w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleSave()}
              className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Simpan Catatan
            </button>
          </div>
        </div>
      )}

      {/* Entry Reader & Editor Modal */}
      {selectedEntry && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {selectedEntry.dateLabel} · {selectedEntry.visibility === 'pribadi' ? 'Pribadi' : 'Publik'} · {selectedEntry.authorName}
              </span>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => {
                  setSelectedEntry(null);
                  setIsEditingSelected(false);
                }}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {isEditingSelected ? (
              <div className="flex flex-col gap-gutter-md">
                <div className="grid grid-cols-2 gap-gutter-xs p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high">
                  {(['pribadi', 'publik'] as const).map((vis) => (
                    <button
                      key={vis}
                      type="button"
                      onClick={() => setEditDraftVis(vis)}
                      className={`py-1.5 rounded-full font-label text-label-md transition-colors ${
                        editDraftVis === vis
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {vis === 'pribadi' ? 'Pribadi' : 'Publik'}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={5}
                  value={editDraftContent}
                  onChange={(e) => setEditDraftContent(e.target.value)}
                  className="w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                />
                <div className="flex gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setIsEditingSelected(false)}
                    className="flex-1 min-h-[44px] py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const trimmed = editDraftContent.trim();
                      if (!trimmed) return;
                      const firstLine = trimmed.split('\n')[0].slice(0, 80);
                      await onUpdateDiary(selectedEntry.id, {
                        title: firstLine,
                        content: trimmed,
                        visibility: editDraftVis,
                      });
                      setSelectedEntry({
                        ...selectedEntry,
                        title: firstLine,
                        content: trimmed,
                        visibility: editDraftVis,
                      });
                      setIsEditingSelected(false);
                    }}
                    className="flex-1 min-h-[44px] py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {selectedEntry.title}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-pre-wrap">
                  {selectedEntry.content}
                </p>
                {(selectedEntry.authorId === userUid || selectedEntry.authorId === 'seed') && (
                  <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <button
                      type="button"
                      onClick={() => {
                        setEditDraftContent(selectedEntry.content);
                        setEditDraftVis(selectedEntry.visibility);
                        setIsEditingSelected(true);
                      }}
                      className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md min-h-[36px]"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">edit</span>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteDiary(selectedEntry.id);
                        setSelectedEntry(null);
                      }}
                      className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md min-h-[36px]"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
                      Hapus
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
