import { useCallback, useEffect, useRef, useState } from 'react';
import { getDiaryImage } from '../data/luneaAssets';
import { MOOD_OPTIONS, getMoodOption } from '../data/moodOptions';
import { RandomSpotlightBanner } from '../components/RandomSpotlightBanner';
import { ResilientImage } from '../components/ResilientImage';
import { compressImageFileToDataUrl } from '../lib/imageUpload';
import { buildWsUrl, startMic16kCapture } from '../lib/liveAudioClient';
import type { EloraFeatureCommandId } from '../types/eloraActions';
import type {
  DiaryEntry,
  DiaryEntryType,
  MoodCategoryId,
  RandomSpotlightOffer,
  RandomSpotlightTarget,
  ScreenId,
} from '../types/lunea';

interface DiaryScreenProps {
  userUid: string;
  userName?: string;
  diaries: DiaryEntry[];
  spotlightOffer: RandomSpotlightOffer | null;
  spotlightFeedback?: { status: 'accepted' | 'rejected'; message: string } | null;
  onNavigate: (screen: ScreenId, options?: { tantanganTab?: 'tantangan' | 'polling' }) => void;
  onToggleFavorite: (id: string) => void;
  onCreateDiary: (data: {
    title: string;
    content: string;
    entryType?: DiaryEntryType;
    visibility: 'pribadi' | 'publik';
    mood?: MoodCategoryId;
    imageDataUrl?: string;
    allowRandomSpotlight?: boolean;
  }) => Promise<void>;
  onUpdateDiary: (
    id: string,
    data: {
      title: string;
      content: string;
      entryType?: DiaryEntryType;
      visibility: 'pribadi' | 'publik';
      mood?: MoodCategoryId;
      imageDataUrl?: string;
      allowRandomSpotlight?: boolean;
    }
  ) => Promise<void>;
  onDeleteDiary: (id: string) => Promise<void>;
  onAcceptSpotlight: (offer: RandomSpotlightOffer) => Promise<void>;
  onRejectSpotlight: (offer: RandomSpotlightOffer) => Promise<void>;
  onRerollSpotlight: () => void;
  onRespondEntrySpotlight: (
    sourceType: 'diary' | 'post',
    sourceId: string,
    decision: 'accept' | 'reject',
    target?: RandomSpotlightTarget
  ) => Promise<void>;
  eloraFeatureCommand?: {
    id: number;
    feature: EloraFeatureCommandId;
    subTab?: string;
  } | null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas audio.'));
    reader.readAsDataURL(file);
  });
}

export function DiaryScreen({
  userUid,
  userName,
  diaries,
  spotlightOffer,
  spotlightFeedback,
  onNavigate,
  onToggleFavorite,
  onCreateDiary,
  onUpdateDiary,
  onDeleteDiary,
  onAcceptSpotlight,
  onRejectSpotlight,
  onRerollSpotlight,
  onRespondEntrySpotlight,
  eloraFeatureCommand,
}: DiaryScreenProps) {
  const [activeTab, setActiveTab] = useState<'pribadi' | 'ide' | 'publik' | 'favorit'>('pribadi');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodCategoryId | 'all'>('all');
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);
  const [isEditingSelected, setIsEditingSelected] = useState(false);
  const [editDraftTitle, setEditDraftTitle] = useState('');
  const [editDraftContent, setEditDraftContent] = useState('');
  const [editDraftType, setEditDraftType] = useState<DiaryEntryType>('curhat');
  const [editDraftVis, setEditDraftVis] = useState<'pribadi' | 'publik'>('pribadi');
  const [editDraftMood, setEditDraftMood] = useState<MoodCategoryId>('tenang');
  const [editDraftImageUrl, setEditDraftImageUrl] = useState<string | undefined>(undefined);
  const [editDraftAllowSpotlight, setEditDraftAllowSpotlight] = useState(true);
  const [newEntryType, setNewEntryType] = useState<DiaryEntryType>('curhat');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newVisibility, setNewVisibility] = useState<'pribadi' | 'publik'>('pribadi');
  const [newMood, setNewMood] = useState<MoodCategoryId>('tenang');
  const [newImageUrl, setNewImageUrl] = useState<string | undefined>(undefined);
  const [newAllowSpotlight, setNewAllowSpotlight] = useState(true);
  const [isAssistingIdea, setIsAssistingIdea] = useState(false);
  const [ideaAssistNote, setIdeaAssistNote] = useState<string | null>(null);
  const [ideaAssistError, setIdeaAssistError] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [confirmDeleteDiaryId, setConfirmDeleteDiaryId] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ src: string; title: string } | null>(null);

  // Voice transcription (live streaming & uploaded audio)
  const [isLiveDictating, setIsLiveDictating] = useState(false);
  const [isConnectingDictation, setIsConnectingDictation] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const stopMicRef = useRef<(() => void) | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const newPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const editPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const lastFeatureCmdIdRef = useRef<number | null>(null);

  const stopLiveDictation = useCallback(() => {
    stopMicRef.current?.();
    stopMicRef.current = null;
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    setIsLiveDictating(false);
    setIsConnectingDictation(false);
    setInterimText('');
  }, []);

  useEffect(() => {
    return () => {
      stopLiveDictation();
    };
  }, [stopLiveDictation]);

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

  useEffect(() => {
    if (!eloraFeatureCommand || eloraFeatureCommand.id === lastFeatureCmdIdRef.current) return;
    lastFeatureCmdIdRef.current = eloraFeatureCommand.id;

    if (eloraFeatureCommand.feature === 'open_diary_ide') {
      setActiveTab('ide');
    } else if (eloraFeatureCommand.feature === 'open_diary_tab') {
      const targetTab = eloraFeatureCommand.subTab;
      if (
        targetTab === 'pribadi' ||
        targetTab === 'ide' ||
        targetTab === 'publik' ||
        targetTab === 'favorit'
      ) {
        setActiveTab(targetTab);
      }
    } else if (eloraFeatureCommand.feature === 'open_diary_new') {
      const kind: DiaryEntryType = eloraFeatureCommand.subTab === 'ide' ? 'ide' : 'curhat';
      setNewEntryType(kind);
      setNewMood(kind === 'ide' ? 'harapan' : 'tenang');
      setNewVisibility('pribadi');
      setNewAllowSpotlight(kind === 'curhat');
      setIdeaAssistNote(null);
      setIdeaAssistError(null);
      setImageError(null);
      setShowNewModal(true);
    }
  }, [eloraFeatureCommand]);

  const startLiveDictation = async () => {
    stopLiveDictation();
    setTranscribeError(null);
    setIsConnectingDictation(true);

    try {
      const ws = new WebSocket(buildWsUrl('/ws/transcribe-live'));
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            text?: string;
            message?: string;
          };
          if (msg.type === 'ready') {
            setIsConnectingDictation(false);
            setIsLiveDictating(true);
          } else if (msg.type === 'interimTranscript' && msg.text) {
            setInterimText(msg.text);
          } else if (msg.type === 'transcript' && msg.text) {
            setInterimText('');
            setNewContent((prev) => {
              const spacer = prev.trim().length > 0 && !prev.endsWith(' ') && !prev.endsWith('\n') ? ' ' : '';
              return `${prev}${spacer}${msg.text}`;
            });
          } else if (msg.type === 'error' && msg.message) {
            setTranscribeError(msg.message);
            stopLiveDictation();
          } else if (msg.type === 'closed') {
            stopLiveDictation();
          }
        } catch {
          // Ignore invalid JSON frames
        }
      };

      ws.onerror = () => {
        setTranscribeError('Gagal menghubungkan transkripsi suara langsung.');
        stopLiveDictation();
      };

      ws.onopen = async () => {
        try {
          const stopCapture = await startMic16kCapture((base64Audio) => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ audio: base64Audio }));
            }
          });
          stopMicRef.current = stopCapture;
        } catch (err) {
          setTranscribeError(
            err instanceof Error
              ? err.message
              : 'Tidak dapat mengakses mikrofon. Pastikan izin mikrofon aktif.'
          );
          stopLiveDictation();
        }
      };
    } catch (err) {
      setTranscribeError(err instanceof Error ? err.message : 'Gagal memulai dikte suara.');
      stopLiveDictation();
    }
  };

  const handleAudioFileUpload = async (file: File) => {
    setTranscribeError(null);
    setIsUploadingAudio(true);
    try {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('Ukuran berkas audio maksimal 10 MB.');
      }
      const audioBase64 = await fileToBase64(file);
      const mimeType = file.type && file.type.startsWith('audio/') ? file.type : 'audio/mpeg';
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64, mimeType }),
      });
      const payload = (await response.json()) as { transcript?: string; error?: string };
      if (!response.ok || !payload.transcript) {
        throw new Error(payload.error || 'Gagal mengubah rekaman suara menjadi teks.');
      }
      setNewContent((prev) => {
        const spacer = prev.trim().length > 0 ? '\n' : '';
        return `${prev}${spacer}${payload.transcript}`;
      });
    } catch (err) {
      setTranscribeError(err instanceof Error ? err.message : 'Gagal membaca berkas audio.');
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const isEntryOwnedByUser = (entry: DiaryEntry) =>
    entry.authorId === userUid ||
    entry.authorId === 'me' ||
    entry.authorId === 'local-dreamer' ||
    entry.authorId === 'seed';

  const handleDiaryPhotoSelect = async (file: File, target: 'new' | 'edit') => {
    setImageError(null);
    setImageUploading(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      if (target === 'new') {
        setNewImageUrl(dataUrl);
      } else {
        setEditDraftImageUrl(dataUrl);
      }
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      setImageUploading(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasActiveFilter = selectedMood !== 'all' || normalizedQuery.length > 0;

  const filtered = diaries.filter((d) => {
    const type: DiaryEntryType = d.entryType === 'ide' ? 'ide' : 'curhat';
    const matchesTab =
      activeTab === 'ide'
        ? type === 'ide'
        : activeTab === 'pribadi'
        ? type === 'curhat' && d.visibility === 'pribadi'
        : activeTab === 'publik'
        ? d.visibility === 'publik'
        : d.isFavorite;
    if (!matchesTab) return false;

    const moodMeta = getMoodOption(d.mood, `${d.title} ${d.content}`);
    if (selectedMood !== 'all' && moodMeta.id !== selectedMood) return false;

    if (normalizedQuery) {
      const haystack = `${d.title} ${d.content} ${d.authorName} ${moodMeta.label} ${moodMeta.emoji}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }

    return true;
  });

  const featuredEntry = filtered.find((d) => d.imageDataUrl || d.imageKey === 'sunset') || filtered[0];
  const secondaryEntries = filtered.filter((d) => d.id !== featuredEntry?.id);
  const featuredMood = featuredEntry
    ? getMoodOption(featuredEntry.mood, `${featuredEntry.title} ${featuredEntry.content}`)
    : null;

  const openNewModalFor = (entryType: DiaryEntryType) => {
    setNewEntryType(entryType);
    setNewMood(entryType === 'ide' ? 'harapan' : 'tenang');
    setNewVisibility('pribadi');
    setNewAllowSpotlight(entryType === 'curhat');
    setIdeaAssistNote(null);
    setIdeaAssistError(null);
    setImageError(null);
    setShowNewModal(true);
  };

  const handleAssistIdeaWithElora = async () => {
    const rough = `${newTitle ? `${newTitle}\n` : ''}${newContent}`.trim();
    if (!rough) {
      setIdeaAssistError('Tulis atau diktekan dulu poin ide singkatmu agar Elora bisa melengkapinya.');
      return;
    }
    setIdeaAssistError(null);
    setIdeaAssistNote(null);
    setIsAssistingIdea(true);
    try {
      const res = await fetch('/api/elora/assist-idea', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roughIdea: newContent.trim() || newTitle.trim(),
          currentTitle: newTitle.trim(),
          mood: newMood,
          userName,
        }),
      });
      const payload = (await res.json()) as {
        title?: string;
        content?: string;
        note?: string;
        error?: string;
      };
      if (!res.ok || !payload.content) {
        throw new Error(payload.error || 'Elora belum bisa melengkapi ide saat ini.');
      }
      if (payload.title) setNewTitle(payload.title);
      setNewContent(payload.content);
      setIdeaAssistNote(payload.note || 'Elora sudah melengkapi catatan idemu!');
    } catch (err) {
      setIdeaAssistError(err instanceof Error ? err.message : 'Gagal menghubungi Elora.');
    } finally {
      setIsAssistingIdea(false);
    }
  };

  const handleSave = async () => {
    stopLiveDictation();
    const trimmed = newContent.trim();
    if (!trimmed) return;
    const computedTitle =
      newTitle.trim().slice(0, 120) || trimmed.split('\n')[0].slice(0, 80);
    await onCreateDiary({
      title: computedTitle,
      content: trimmed,
      entryType: newEntryType,
      visibility: newVisibility,
      mood: newMood,
      imageDataUrl: newImageUrl,
      allowRandomSpotlight: newEntryType === 'curhat' ? newAllowSpotlight : false,
    });
    setNewTitle('');
    setNewContent('');
    setNewMood('tenang');
    setNewImageUrl(undefined);
    setNewAllowSpotlight(true);
    setIdeaAssistNote(null);
    setIdeaAssistError(null);
    setImageError(null);
    setShowNewModal(false);
    setActiveTab(newEntryType === 'ide' ? 'ide' : newVisibility);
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
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Diary &amp; Jurnal Ide
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Tulis curhatan, dikte lewat suara, atau catat ide dibantu Elora
            </p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              openNewModalFor('curhat');
              void startLiveDictation();
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md shadow-sm hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              mic
            </span>
            Curhat Suara
          </button>
          <button
            type="button"
            onClick={() => openNewModalFor('ide')}
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-md shadow-sm hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              lightbulb
            </span>
            Jurnal Ide
          </button>
          <button
            type="button"
            onClick={() => openNewModalFor(activeTab === 'ide' ? 'ide' : 'curhat')}
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shadow-sm hover:bg-light-primary-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            {activeTab === 'ide' ? 'Tulis Ide' : 'Tulis Diary'}
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-5xl w-full">
        <RandomSpotlightBanner
          offer={spotlightOffer}
          lastFeedback={spotlightFeedback}
          onAccept={onAcceptSpotlight}
          onReject={onRejectSpotlight}
          onReroll={onRerollSpotlight}
          onNavigateToResult={(target) => onNavigate('tantangan', { tantanganTab: target })}
        />

        {/* Filter Tabs */}
        <div role="tablist" aria-label="Filter Diary" className="grid grid-cols-4 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-xl">
          {(
            [
              { id: 'pribadi', label: 'Pribadi' },
              { id: 'ide', label: 'Jurnal Ide' },
              { id: 'publik', label: 'Publik' },
              { id: 'favorit', label: 'Favorit' },
            ] as const
          ).map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] py-gutter-sm px-gutter-sm rounded-full text-center transition-colors ${
                  isSelected
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="font-label text-label-md whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'ide' && (
          <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span className="w-10 h-10 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  lightbulb
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  Jurnal Ide Kreatif Bersama Elora
                </p>
                <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tulis atau sebutkan idemu, lalu minta Elora merapikan &amp; melengkapinya otomatis.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openNewModalFor('ide')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md shrink-0"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                auto_awesome
              </span>
              <span>Catat Ide Baru</span>
            </button>
          </div>
        )}

        {/* Search & Mood Category Filter */}
        <section aria-label="Pencarian dan Filter Suasana Hati" className="flex flex-col gap-gutter-sm">
          <div className="relative max-w-xl">
            <span
              className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, isi catatan, atau suasana hati..."
              aria-label="Cari catatan diary"
              className="w-full min-h-[44px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-10 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter kategori emoji dan suasana hati"
            className="flex flex-wrap items-center gap-gutter-xs"
          >
            <button
              type="button"
              aria-pressed={selectedMood === 'all'}
              onClick={() => setSelectedMood('all')}
              className={`min-h-[40px] px-gutter-md py-1.5 rounded-full font-label text-label-md whitespace-nowrap transition-colors ${
                selectedMood === 'all'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Semua Mood
            </button>
            {MOOD_OPTIONS.map((mood) => {
              const isActive = selectedMood === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedMood((prev) => (prev === mood.id ? 'all' : mood.id))}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span aria-hidden="true">{mood.emoji}</span>
                  <span>{mood.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {filtered.length === 0 ? (
          <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-headline-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
              {hasActiveFilter ? 'search_off' : 'menu_book'}
            </span>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {hasActiveFilter ? 'Tidak ada diary yang cocok' : 'Belum ada catatan di kategori ini'}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {hasActiveFilter
                ? 'Coba ubah kata kunci pencarian atau pilih kategori suasana hati lainnya.'
                : 'Mulai tulis atau rekam suaramu hari ini untuk menyimpannya dengan aman di sini.'}
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedMood('all');
                }}
                className="mt-1 min-h-[44px] px-gutter-lg py-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Featured Diary Card */}
            {featuredEntry && (
              <article className="lg:col-span-6 relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-inverse-surface">
                {featuredEntry.imageDataUrl || getDiaryImage(featuredEntry.imageKey) ? (
                  <ResilientImage
                    src={(featuredEntry.imageDataUrl || getDiaryImage(featuredEntry.imageKey))!}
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
                  <div className="flex items-center justify-between pt-gutter-xs gap-2">
                    <span className="font-body text-body-sm text-white/90 tabular-nums">
                      {featuredMood ? `${featuredMood.emoji} ${featuredMood.label} · ` : ''}
                      {featuredEntry.dateLabel}
                      {featuredEntry.randomSpotlightStatus === 'accepted'
                        ? ' · Tampil di Komunitas'
                        : featuredEntry.randomSpotlightStatus === 'rejected'
                        ? ' · Privat Tetap'
                        : ''}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isEntryOwnedByUser(featuredEntry) && (
                        <button
                          type="button"
                          aria-label="Hapus catatan diary"
                          onClick={() =>
                            setConfirmDeleteDiaryId((prev) =>
                              prev === featuredEntry.id ? null : featuredEntry.id
                            )
                          }
                          className="w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-red-500/70 transition-colors"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      )}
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
                  {confirmDeleteDiaryId === featuredEntry.id && (
                    <div className="rounded-md bg-black/80 px-gutter-sm py-gutter-xs flex items-center justify-between gap-2">
                      <span className="font-body text-body-sm text-white">Hapus diary ini?</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDiaryId(null)}
                          className="px-2.5 py-1 rounded-full bg-white/20 text-white font-label text-label-sm"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteDiary(featuredEntry.id);
                            setConfirmDeleteDiaryId(null);
                          }}
                          className="px-2.5 py-1 rounded-full bg-red-600 text-white font-label text-label-sm"
                        >
                          Ya, Hapus
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            )}

            {/* Secondary Diary Cards */}
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              {secondaryEntries.map((entry) => {
                const imgUrl = entry.imageDataUrl || getDiaryImage(entry.imageKey);
                const entryMood = getMoodOption(entry.mood, `${entry.title} ${entry.content}`);
                return (
                  <article
                    key={entry.id}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-center gap-gutter-md">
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
                            {entryMood.emoji} {entryMood.label} · {entry.dateLabel}
                            {entry.randomSpotlightStatus === 'accepted'
                              ? ' · Disetujui Komunitas'
                              : entry.randomSpotlightStatus === 'rejected'
                              ? ' · Acak Ditolak'
                              : ''}
                          </span>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        {isEntryOwnedByUser(entry) && (
                          <button
                            type="button"
                            aria-label="Hapus catatan"
                            onClick={() =>
                              setConfirmDeleteDiaryId((prev) => (prev === entry.id ? null : entry.id))
                            }
                            className="w-10 h-10 rounded-full flex items-center justify-center text-light-error dark:text-dark-error hover:bg-light-error-container/40"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Sukai catatan"
                          onClick={() => onToggleFavorite(entry.id)}
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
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
                      </div>
                    </div>

                    {confirmDeleteDiaryId === entry.id && (
                      <div className="rounded-md bg-light-error-container/50 text-light-on-error-container px-gutter-sm py-gutter-xs flex items-center justify-between gap-2">
                        <span className="font-body text-body-sm">Hapus catatan diary ini?</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDiaryId(null)}
                            className="px-2.5 py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteDiary(entry.id);
                              setConfirmDeleteDiaryId(null);
                            }}
                            className="px-2.5 py-1 rounded-full bg-light-error text-white font-label text-label-sm"
                          >
                            Ya, Hapus
                          </button>
                        </div>
                      </div>
                    )}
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
        aria-label={activeTab === 'ide' ? 'Catat ide baru' : 'Tulis diary baru'}
        onClick={() => openNewModalFor(activeTab === 'ide' ? 'ide' : 'curhat')}
        className="md:hidden fixed bottom-20 right-4 z-20 w-14 h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-md flex items-center justify-center hover:bg-light-primary-container transition-colors duration-state-change"
      >
        <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
          {activeTab === 'ide' ? 'lightbulb' : 'add'}
        </span>
      </button>

      {/* New Diary / Jurnal Ide Modal (with Live Voice Dictation, Audio Upload, Photo Upload & Elora Idea Helper) */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="diary-modal-title"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 id="diary-modal-title" className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {newEntryType === 'ide' ? 'Catat di Jurnal Ide' : 'Tulis Diary Baru'}
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => {
                  stopLiveDictation();
                  setImageError(null);
                  setIdeaAssistError(null);
                  setShowNewModal(false);
                }}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-gutter-xs p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high">
              {(
                [
                  { id: 'curhat', label: 'Diary Curhat' },
                  { id: 'ide', label: 'Jurnal Ide' },
                ] as const
              ).map((kind) => (
                <button
                  key={kind.id}
                  type="button"
                  onClick={() => {
                    setNewEntryType(kind.id);
                    if (kind.id === 'ide') {
                      setNewAllowSpotlight(false);
                      setNewMood('harapan');
                    }
                  }}
                  className={`py-1.5 rounded-full font-label text-label-md transition-colors ${
                    newEntryType === kind.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {kind.label}
                </button>
              ))}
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

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Suasana Hati
              </span>
              <div className="flex flex-wrap gap-gutter-xs">
                {MOOD_OPTIONS.map((mood) => {
                  const isActive = newMood === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setNewMood(mood.id)}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      <span aria-hidden="true">{mood.emoji}</span>
                      <span>{mood.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Voice-to-Diary & Photo Upload Controls */}
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <button
                type="button"
                disabled={isConnectingDictation}
                onClick={() => {
                  if (isLiveDictating) {
                    stopLiveDictation();
                  } else {
                    void startLiveDictation();
                  }
                }}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md transition-colors ${
                  isLiveDictating
                    ? 'bg-accent text-on-accent'
                    : 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {isLiveDictating ? 'stop_circle' : 'mic'}
                </span>
                {isConnectingDictation
                  ? 'Menghubungkan...'
                  : isLiveDictating
                  ? 'Berhenti Dikte'
                  : 'Dikte Suara'}
              </button>

              <button
                type="button"
                disabled={isUploadingAudio}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  audio_file
                </span>
                {isUploadingAudio ? 'Mentranskripsi...' : 'Audio'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleAudioFileUpload(file);
                }}
              />

              <button
                type="button"
                disabled={imageUploading}
                onClick={() => newPhotoInputRef.current?.click()}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  add_photo_alternate
                </span>
                {imageUploading ? 'Memproses...' : newImageUrl ? 'Ganti Foto' : 'Upload Foto'}
              </button>
              <input
                ref={newPhotoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleDiaryPhotoSelect(file, 'new');
                }}
              />
            </div>

            {interimText && (
              <p className="font-body text-body-sm italic text-light-primary dark:text-dark-primary px-1">
                Mendengarkan: “{interimText}”
              </p>
            )}

            {(transcribeError || imageError) && (
              <div className="rounded-lg bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-xs">
                <p className="font-body text-body-sm">{transcribeError || imageError}</p>
              </div>
            )}

            {newImageUrl && (
              <div className="relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                <img
                  src={newImageUrl}
                  alt="Pratinjau foto diary"
                  className="w-full max-h-48 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setNewImageUrl(undefined)}
                  className="absolute top-2 right-2 px-gutter-sm py-1 rounded-full bg-black/70 text-white font-label text-label-sm"
                >
                  Hapus Foto
                </button>
              </div>
            )}

            {newEntryType === 'ide' && (
              <input
                type="text"
                maxLength={120}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Judul ide (opsional, contoh: Kafe Kucing Tenang)..."
                className="w-full min-h-[42px] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
              />
            )}

            <textarea
              rows={5}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder={
                newEntryType === 'ide'
                  ? 'Tuliskan semua idemu di sini atau diktekan lewat suara, lalu tekan Bantu Elora Lengkapi Ide...'
                  : 'Ceritakan perasaanmu hari ini, atau ketuk Dikte Suara untuk berbicara...'
              }
              className="w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
            />

            {newEntryType === 'ide' && (
              <div className="flex flex-col gap-gutter-xs">
                <button
                  type="button"
                  disabled={isAssistingIdea}
                  onClick={() => void handleAssistIdeaWithElora()}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md border border-light-primary/30 disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span>
                    {isAssistingIdea
                      ? 'Elora sedang menyusun idemu...'
                      : 'Bantu Elora Lengkapi Ide'}
                  </span>
                </button>
                {ideaAssistNote && (
                  <p className="font-body text-body-xs text-light-primary dark:text-dark-primary px-1">
                    {ideaAssistNote}
                  </p>
                )}
                {ideaAssistError && (
                  <p className="font-body text-body-xs text-light-error px-1">
                    {ideaAssistError}
                  </p>
                )}
              </div>
            )}

            {newEntryType === 'curhat' && (
              <label className="flex items-start gap-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAllowSpotlight}
                  onChange={(e) => setNewAllowSpotlight(e.target.checked)}
                  className="mt-1 rounded-sm text-light-primary"
                />
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Izinkan sistem mengusulkan isi diary ini secara acak untuk Tantangan Harian atau Jejak Pendapat (anonim &amp; menunggu persetujuanmu).
                </span>
              </label>
            )}

            <button
              type="button"
              disabled={!newContent.trim() || imageUploading}
              onClick={() => void handleSave()}
              className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50"
            >
              {newEntryType === 'ide' ? 'Simpan ke Jurnal Ide' : 'Simpan Catatan'}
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
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {(() => {
                  const selectedMoodMeta = getMoodOption(
                    selectedEntry.mood,
                    `${selectedEntry.title} ${selectedEntry.content}`
                  );
                  return `${selectedMoodMeta.emoji} ${selectedMoodMeta.label} · ${selectedEntry.dateLabel} · ${selectedEntry.visibility === 'pribadi' ? 'Pribadi' : 'Publik'} · ${selectedEntry.authorName}`;
                })()}
              </span>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => {
                  setSelectedEntry(null);
                  setIsEditingSelected(false);
                  setImageError(null);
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

                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Suasana Hati
                  </span>
                  <div className="flex flex-wrap gap-gutter-xs">
                    {MOOD_OPTIONS.map((mood) => {
                      const isActive = editDraftMood === mood.id;
                      return (
                        <button
                          key={mood.id}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => setEditDraftMood(mood.id)}
                          className={`min-h-[40px] inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${
                            isActive
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                              : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          <span aria-hidden="true">{mood.emoji}</span>
                          <span>{mood.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={imageUploading}
                    onClick={() => editPhotoInputRef.current?.click()}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      add_photo_alternate
                    </span>
                    {imageUploading ? 'Memproses...' : editDraftImageUrl ? 'Ganti Foto' : 'Upload Foto'}
                  </button>
                  {editDraftImageUrl && (
                    <button
                      type="button"
                      onClick={() => setEditDraftImageUrl('')}
                      className="px-gutter-sm py-1 rounded-full text-light-error font-label text-label-sm"
                    >
                      Hapus Foto
                    </button>
                  )}
                  <input
                    ref={editPhotoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) void handleDiaryPhotoSelect(file, 'edit');
                    }}
                  />
                </div>

                {editDraftImageUrl && (
                  <div className="rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                    <img
                      src={editDraftImageUrl}
                      alt="Foto diary"
                      className="w-full max-h-48 object-cover"
                    />
                  </div>
                )}

                <input
                  type="text"
                  maxLength={120}
                  value={editDraftTitle}
                  onChange={(e) => setEditDraftTitle(e.target.value)}
                  placeholder="Judul catatan..."
                  className="w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2 text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                />

                <textarea
                  rows={5}
                  value={editDraftContent}
                  onChange={(e) => setEditDraftContent(e.target.value)}
                  className="w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                />

                <label className="flex items-start gap-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editDraftAllowSpotlight}
                    onChange={(e) => setEditDraftAllowSpotlight(e.target.checked)}
                    className="mt-1 rounded-sm text-light-primary"
                  />
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Izinkan dipilih acak sistem untuk Tantangan Harian / Jejak Pendapat
                  </span>
                </label>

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
                      const finalTitle =
                        editDraftTitle.trim().slice(0, 120) || trimmed.split('\n')[0].slice(0, 80);
                      await onUpdateDiary(selectedEntry.id, {
                        title: finalTitle,
                        content: trimmed,
                        entryType: editDraftType,
                        visibility: editDraftVis,
                        mood: editDraftMood,
                        imageDataUrl: editDraftImageUrl,
                        allowRandomSpotlight: editDraftAllowSpotlight,
                      });
                      setSelectedEntry({
                        ...selectedEntry,
                        title: finalTitle,
                        content: trimmed,
                        entryType: editDraftType,
                        visibility: editDraftVis,
                        mood: editDraftMood,
                        imageDataUrl: editDraftImageUrl || undefined,
                        allowRandomSpotlight: editDraftAllowSpotlight,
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
                {(selectedEntry.imageDataUrl || getDiaryImage(selectedEntry.imageKey)) && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewPhoto({
                        src: (selectedEntry.imageDataUrl || getDiaryImage(selectedEntry.imageKey))!,
                        title: selectedEntry.title,
                      })
                    }
                    aria-label={`Lihat foto ${selectedEntry.title} ke layar penuh`}
                    className="relative w-full rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant cursor-zoom-in group block text-left"
                  >
                    <ResilientImage
                      src={(selectedEntry.imageDataUrl || getDiaryImage(selectedEntry.imageKey))!}
                      alt={selectedEntry.title}
                      fallbackIcon="image"
                      className="w-full max-h-60 object-cover group-hover:scale-[1.01] transition-transform duration-300"
                    />
                    <span className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-xs">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        fullscreen
                      </span>
                    </span>
                  </button>
                )}

                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {selectedEntry.title}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-pre-wrap">
                  {selectedEntry.content}
                </p>

                {isEntryOwnedByUser(selectedEntry) && (
                  <>
                    <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        Pilihan Acak Sistem (Tantangan Harian / Jejak Pendapat)
                      </span>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {selectedEntry.randomSpotlightStatus === 'accepted'
                          ? `Sudah diterima untuk ${selectedEntry.spotlightTarget === 'polling' ? 'Jejak Pendapat' : 'Tantangan Harian'} (anonim).`
                          : selectedEntry.randomSpotlightStatus === 'rejected'
                          ? 'Saat ini ditolak agar tetap privat untukmu sendiri.'
                          : 'Belum diputuskan. Kamu dapat menerima atau menolak isi diary ini diposting acak oleh sistem.'}
                      </p>
                      <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onRespondEntrySpotlight('diary', selectedEntry.id, 'accept', 'tantangan');
                            setSelectedEntry({
                              ...selectedEntry,
                              allowRandomSpotlight: true,
                              randomSpotlightStatus: 'accepted',
                              spotlightTarget: 'tantangan',
                            });
                          }}
                          className="px-gutter-sm py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm"
                        >
                          Terima ke Tantangan
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onRespondEntrySpotlight('diary', selectedEntry.id, 'accept', 'polling');
                            setSelectedEntry({
                              ...selectedEntry,
                              allowRandomSpotlight: true,
                              randomSpotlightStatus: 'accepted',
                              spotlightTarget: 'polling',
                            });
                          }}
                          className="px-gutter-sm py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"
                        >
                          Terima ke Polling
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onRespondEntrySpotlight('diary', selectedEntry.id, 'reject');
                            setSelectedEntry({
                              ...selectedEntry,
                              allowRandomSpotlight: false,
                              randomSpotlightStatus: 'rejected',
                            });
                          }}
                          className="px-gutter-sm py-1.5 rounded-full border border-light-outline-variant text-light-error font-label text-label-sm"
                        >
                          Tolak
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                      <button
                        type="button"
                        onClick={() => {
                          setEditDraftTitle(selectedEntry.title);
                          setEditDraftContent(selectedEntry.content);
                          setEditDraftType(selectedEntry.entryType === 'ide' ? 'ide' : 'curhat');
                          setEditDraftVis(selectedEntry.visibility);
                          setEditDraftMood(
                            getMoodOption(selectedEntry.mood, `${selectedEntry.title} ${selectedEntry.content}`).id
                          );
                          setEditDraftImageUrl(selectedEntry.imageDataUrl);
                          setEditDraftAllowSpotlight(selectedEntry.allowRandomSpotlight !== false);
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
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {/* Fullscreen Diary Photo Lightbox */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xs flex flex-col items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto diary layar penuh"
          onClick={() => setPreviewPhoto(null)}
        >
          <div className="w-full max-w-4xl flex items-center justify-between gap-4 pb-3">
            <p className="font-title text-title-md text-white truncate">
              {previewPhoto.title}
            </p>
            <button
              type="button"
              aria-label="Tutup pratinjau layar penuh"
              onClick={() => setPreviewPhoto(null)}
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                close
              </span>
            </button>
          </div>
          <div
            className="w-full max-w-4xl max-h-[82vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <ResilientImage
              src={previewPhoto.src}
              alt={previewPhoto.title}
              fallbackIcon="image"
              className="max-w-full max-h-[80vh] w-auto h-auto rounded-lg object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
