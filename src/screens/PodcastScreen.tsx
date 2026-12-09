import { useEffect, useState } from 'react';
import { getPodcastImage } from '../data/luneaAssets';
import { AvatarBadge } from '../components/AvatarBadge';
import { ResilientImage } from '../components/ResilientImage';
import type { PodcastBroadcast, PodcastMessage, ScreenId, UserProfile } from '../types/lunea';

interface PodcastScreenProps {
  user: UserProfile;
  podcasts: PodcastBroadcast[];
  messages: PodcastMessage[];
  onNavigate: (screen: ScreenId) => void;
  onSelectPodcast: (podcastId: string) => void;
  onToggleRemind: (id: string) => void;
  onCreatePodcast: (title: string, scheduleLabel: string) => Promise<void>;
  onTogglePodcastLive: (podcastId: string, nextLive: boolean) => Promise<void>;
  onDeletePodcast: (podcastId: string) => Promise<void>;
  onSendLiveMessage: (podcastId: string, text: string, isHeart: boolean) => Promise<void>;
}

export function PodcastScreen({
  user,
  podcasts,
  messages,
  onNavigate,
  onSelectPodcast,
  onToggleRemind,
  onCreatePodcast,
  onTogglePodcastLive,
  onDeletePodcast,
  onSendLiveMessage,
}: PodcastScreenProps) {
  const [activeTab, setActiveTab] = useState<'siaran' | 'jadwal' | 'siaran-saya'>('siaran');
  const [nowPlayingId, setNowPlayingId] = useState<string>(podcasts[0]?.id || '');
  const nowPlaying = podcasts.find((p) => p.id === nowPlayingId) || podcasts[0];
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(495);
  const [chatInput, setChatInput] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSchedule, setNewSchedule] = useState('');

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => (prev >= 1440 ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const siaranList = podcasts.filter((p) => !p.isMine && p.category !== 'Jadwal' && p.id !== nowPlaying.id);
  const jadwalList = podcasts.filter((p) => p.category === 'Jadwal' || p.isMine);
  const myList = podcasts.filter((p) => p.isMine);
  const roomMessages = messages.filter((m) => m.podcastId === nowPlaying.id);

  const handlePublish = async () => {
    const title = newTitle.trim();
    if (!title) return;
    const schedule = newSchedule.trim() || 'Malam ini · 21:00 WIB';
    await onCreatePodcast(title, schedule);
    setNewTitle('');
    setNewSchedule('');
    setShowCreateModal(false);
    setActiveTab('siaran-saya');
  };

  const handleSendChat = async (isHeart: boolean) => {
    const text = isHeart ? 'Mengirim dukungan hangat untuk siaran ini' : chatInput.trim();
    if (!text) return;
    setChatInput('');
    await onSendLiveMessage(nowPlaying.id, text, isHeart);
  };

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div className="w-full flex flex-col">
      {/* Top Header */}
      <header className="flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            aria-label="Kembali ke Beranda"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Podcast Lunea
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors min-h-[40px]"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            podcasts
          </span>
          <span className="font-label text-label-md whitespace-nowrap">Buat Siaran</span>
        </button>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Column: Featured Live Player + Obrolan Langsung */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {/* Featured Live Card */}
            <section
              aria-label="Sedang Diputar"
              className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden flex flex-col"
            >
              <div className="relative">
                <ResilientImage
                  src={getPodcastImage(nowPlaying.imageKey)}
                  alt="Studio podcast hangat dengan mikrofon dan headphone"
                  fallbackIcon="podcasts"
                  className="w-full aspect-video object-cover"
                />
                <span className="absolute top-3 left-3 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-accent-container" />
                  <span className="font-label text-label-md">Sedang Mengudara</span>
                </span>
                <span className="absolute top-3 right-3 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest/90 text-light-on-surface shadow-sm">
                  <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                    headphones
                  </span>
                  <span className="font-label text-label-md tabular-nums">
                    {nowPlaying.listenersCount}
                  </span>
                </span>
              </div>

              <div className="p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-start justify-between gap-gutter-md">
                  <div>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                      {nowPlaying.title}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Oleh {nowPlaying.hostName} · {nowPlaying.category} · {nowPlaying.durationLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Putar atau jeda siaran"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="w-12 h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm flex items-center justify-center shrink-0 hover:bg-light-primary-container transition-colors"
                  >
                    <span className="material-symbols-outlined material-symbols-filled text-headline-md" aria-hidden="true">
                      {isPlaying ? 'pause' : 'play_arrow'}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-gutter-sm">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {mm}:{ss}
                  </span>
                  <div className="flex-1 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.round((elapsedSec / 1440) * 100))}%` }}
                    />
                  </div>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    24:00
                  </span>
                </div>
              </div>
            </section>

            {/* Live Chat Room */}
            <section
              aria-label="Obrolan Langsung"
              className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-gutter-xs">
                  <span className="w-2 h-2 rounded-full bg-success" />
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Obrolan Langsung
                  </h2>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  <span className="font-label text-label-md tabular-nums">32 aktif</span>
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm max-h-60 overflow-y-auto">
                {roomMessages.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
                    Belum ada pesan di siaran ini. Jadilah yang pertama menyapa!
                  </p>
                ) : (
                  roomMessages.map((m) => (
                    <div key={m.id} className="flex items-start gap-gutter-sm">
                      <AvatarBadge avatarId={m.avatarId} alt={m.authorName} sizeClass="w-7 h-7 mt-0.5" />
                      <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm flex-1">
                        <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                          {m.authorName}
                        </span>
                        <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          {m.text}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center gap-gutter-sm pt-gutter-xs">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSendChat(false);
                  }}
                  placeholder="Tulis komentar di siaran..."
                  className="flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Kirim reaksi hati"
                  onClick={() => void handleSendChat(true)}
                  className="w-10 h-10 rounded-full bg-accent-container text-on-accent-container flex items-center justify-center shrink-0 hover:bg-light-secondary-container transition-colors"
                >
                  <span className="material-symbols-outlined material-symbols-filled text-title-md" aria-hidden="true">
                    favorite
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Kirim pesan obrolan langsung"
                  onClick={() => void handleSendChat(false)}
                  className="w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0 hover:bg-light-primary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    send
                  </span>
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Podcast Tabs */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <div role="tablist" aria-label="Kategori Podcast" className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container">
              {([
                { id: 'siaran', label: 'Siaran' },
                { id: 'jadwal', label: 'Jadwal' },
                { id: 'siaran-saya', label: 'Siaran Saya' },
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

            {activeTab === 'siaran' && (
              <div className="flex flex-col gap-gutter-sm">
                {siaranList.map((pod) => (
                  <article
                    key={pod.id}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <ResilientImage
                        src={getPodcastImage(pod.imageKey)}
                        alt={pod.title}
                        fallbackIcon="podcasts"
                        className="w-12 h-12 rounded-md object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {pod.title}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {pod.hostName} · {pod.durationLabel} · {pod.listenersCount} pendengar
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Dengar siaran ${pod.title}`}
                      onClick={() => {
                        setNowPlayingId(pod.id);
                        onSelectPodcast(pod.id);
                        setIsPlaying(true);
                        setElapsedSec(0);
                      }}
                      className="w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0 hover:bg-light-primary hover:text-light-on-primary transition-colors"
                    >
                      <span className="material-symbols-outlined material-symbols-filled text-title-lg" aria-hidden="true">
                        play_arrow
                      </span>
                    </button>
                  </article>
                ))}
              </div>
            )}

            {activeTab === 'jadwal' && (
              <div className="flex flex-col gap-gutter-sm">
                {jadwalList.map((pod) => (
                  <article
                    key={pod.id}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <span className="inline-block self-start px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container">
                        <span className="font-label text-label-md tabular-nums">{pod.scheduleLabel}</span>
                      </span>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {pod.title}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Host: {pod.hostName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleRemind(pod.id)}
                      className={`px-gutter-md py-gutter-sm rounded-full transition-colors shrink-0 min-h-[40px] ${
                        pod.isReminded
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <span className="font-label text-label-md">
                        {pod.isReminded ? 'Diingatkan' : 'Ingatkan'}
                      </span>
                    </button>
                  </article>
                ))}
              </div>
            )}

            {activeTab === 'siaran-saya' && (
              <div className="flex flex-col gap-gutter-sm">
                {myList.length === 0 ? (
                  <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center">
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Kamu belum memiliki siaran. Ketuk &ldquo;Buat Siaran&rdquo; untuk menjadwalkan!
                    </p>
                  </div>
                ) : (
                  myList.map((pod) => (
                    <article
                      key={pod.id}
                      className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div className="min-w-0">
                          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {pod.title}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {pod.isLive ? 'Sedang Mengudara' : 'Terjadwal'} · {pod.scheduleLabel} · {user.displayName}
                          </p>
                        </div>
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-full shrink-0 font-label text-label-md ${
                            pod.isLive
                              ? 'bg-accent-container text-on-accent-container'
                              : 'bg-success-container text-on-success-container'
                          }`}
                        >
                          {pod.isLive ? 'Live' : 'Terjadwal'}
                        </span>
                      </div>
                      <div className="flex items-center justify-end gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                        <button
                          type="button"
                          onClick={() => {
                            setNowPlayingId(pod.id);
                            onSelectPodcast(pod.id);
                            setIsPlaying(true);
                          }}
                          className="px-gutter-md py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-md min-h-[34px]"
                        >
                          Buka Player
                        </button>
                        <button
                          type="button"
                          onClick={() => void onTogglePodcastLive(pod.id, !pod.isLive)}
                          className="px-gutter-md py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary font-label text-label-md min-h-[34px]"
                        >
                          {pod.isLive ? 'Akhiri Live' : 'Mulai Live'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus siaran ${pod.title}`}
                          onClick={() => void onDeletePodcast(pod.id)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container/40"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Create Podcast Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Buat Siaran Podcast
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Judul Siaran</span>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Ruang Tenang Malam Ini"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Jadwal Siaran</span>
              <input
                type="text"
                value={newSchedule}
                onChange={(e) => setNewSchedule(e.target.value)}
                placeholder="Contoh: Malam ini · 21:00 WIB"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>
            <button
              type="button"
              onClick={() => void handlePublish()}
              className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Jadwalkan &amp; Publikasikan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
