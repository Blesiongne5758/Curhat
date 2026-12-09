import { useEffect, useRef, useState } from 'react';
import { getKaraokeImage, LUNEA_IMAGES } from '../data/luneaAssets';
import { ResilientImage } from '../components/ResilientImage';
import type { KaraokePlaylist, KaraokeTake, ScreenId } from '../types/lunea';

interface KaraokeScreenProps {
  userUid: string;
  playlists: KaraokePlaylist[];
  onNavigate: (screen: ScreenId) => void;
  onAddPlaylist: (name: string, songsCountLabel: string) => Promise<void>;
  onTogglePlaylistVisibility: (playlistId: string, nextVis: 'saya' | 'publik') => Promise<void>;
  onDeletePlaylist: (playlistId: string) => Promise<void>;
}

function formatTime(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function KaraokeScreen({
  userUid,
  playlists,
  onNavigate,
  onAddPlaylist,
  onTogglePlaylistVisibility,
  onDeletePlaylist,
}: KaraokeScreenProps) {
  const [activePlaylist, setActivePlaylist] = useState<KaraokePlaylist>(playlists[0]);
  const [isPlayingStage, setIsPlayingStage] = useState(false);
  const [stageSeconds, setStageSeconds] = useState(84);
  const [privacyMode, setPrivacyMode] = useState<'public' | 'private'>('public');
  const [playlistTab, setPlaylistTab] = useState<'saya' | 'publik'>('saya');

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [takes, setTakes] = useState<KaraokeTake[]>([
    { id: 'take-1', title: 'Take #1 · Lagu Hits Indonesia', durationLabel: '01:24' },
  ]);
  const [playingTakeId, setPlayingTakeId] = useState<string | null>(null);
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);

  // Modals & settings
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistCount, setNewPlaylistCount] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [micVolume, setMicVolume] = useState(80);
  const [echoLevel, setEchoLevel] = useState(40);
  const [showLyrics, setShowLyrics] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Stage playback timer
  useEffect(() => {
    if (!isPlayingStage) return;
    const id = window.setInterval(() => {
      setStageSeconds((prev) => {
        if (prev + 1 >= activePlaylist.durationSec) return 0;
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlayingStage, activePlaylist.durationSec]);

  // Recording timer
  useEffect(() => {
    if (!isRecording || isPaused) return;
    const id = window.setInterval(() => {
      setRecSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording, isPaused]);

  const startRecording = async () => {
    setRecSeconds(0);
    setIsPaused(false);
    setIsRecording(true);
    audioChunksRef.current = [];

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
      }
    } catch {
      // Graceful fallback timer-only take when microphone permission is unavailable
      mediaRecorderRef.current = null;
    }
  };

  const stopRecording = () => {
    const duration = formatTime(Math.max(recSeconds, 5));
    const takeNum = takes.length + 1;

    let audioUrl: string | undefined;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      const recorder = mediaRecorderRef.current;
      recorder.addEventListener(
        'stop',
        () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const url = blob.size > 0 ? URL.createObjectURL(blob) : undefined;
          setTakes((prev) => [
            { id: `take-${Date.now()}`, title: `Take #${takeNum} · ${activePlaylist.name}`, durationLabel: duration, audioUrl: url },
            ...prev,
          ]);
        },
        { once: true }
      );
      recorder.stop();
    } else {
      setTakes((prev) => [
        { id: `take-${Date.now()}`, title: `Take #${takeNum} · ${activePlaylist.name}`, durationLabel: duration, audioUrl },
        ...prev,
      ]);
    }

    setIsRecording(false);
    setIsPaused(false);
    setRecSeconds(0);
  };

  const togglePlayTake = (take: KaraokeTake) => {
    if (playingTakeId === take.id) {
      audioPlayerRef.current?.pause();
      setPlayingTakeId(null);
      return;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    setPlayingTakeId(take.id);
    if (take.audioUrl) {
      const audio = new Audio(take.audioUrl);
      audioPlayerRef.current = audio;
      audio.onended = () => setPlayingTakeId(null);
      void audio.play().catch(() => setPlayingTakeId(null));
    }
  };

  const handleDownloadTake = (take: KaraokeTake) => {
    if (take.audioUrl) {
      const a = document.createElement('a');
      a.href = take.audioUrl;
      a.download = `${take.title.replace(/[^a-zA-Z0-9]/g, '_')}.webm`;
      a.click();
    }
    setDownloadFeedback(`Rekaman sementara "${take.title}" siap disimpan ke perangkatmu.`);
  };

  const handleSavePlaylist = async () => {
    const name = newPlaylistName.trim() || 'Playlist Baru';
    const count = newPlaylistCount.trim() || '10 lagu';
    await onAddPlaylist(name, count);
    setNewPlaylistName('');
    setNewPlaylistCount('');
    setShowAddModal(false);
    setPlaylistTab('saya');
  };

  const displayedPlaylists = playlists.filter((p) => p.visibility === playlistTab);
  const progressPct = Math.min(100, Math.round((stageSeconds / activePlaylist.durationSec) * 100));
  const lyricIndex = Math.floor((stageSeconds / 15) % activePlaylist.sampleLyrics.length);

  return (
    <div className="w-full flex flex-col">
      {/* Top Header */}
      <header className="flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            aria-label="Kembali"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Karaoke Room
          </h1>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <span
            className="material-symbols-outlined material-symbols-filled text-headline-md text-accent"
            aria-hidden="true"
          >
            workspace_premium
          </span>
          <button
            type="button"
            aria-label="Pengaturan Karaoke"
            onClick={() => setShowSettingsModal(true)}
            className="w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              settings
            </span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Column: Stage, Privacy, Recorder */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {/* Video Stage Player */}
            <div className="relative rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-inverse-surface">
              <ResilientImage
                src={getKaraokeImage(activePlaylist.imageKey)}
                alt="Panggung karaoke hangat dengan mikrofon dan cahaya keemasan"
                fallbackIcon="mic"
                className="w-full aspect-video object-cover opacity-90"
              />
              <div className="absolute top-3 left-3 inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-light-inverse-surface/80 text-light-inverse-on-surface">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isRecording && !isPaused ? 'bg-light-error animate-pulse' : 'bg-light-outline-variant'
                  }`}
                />
                <span className="font-label text-label-md">
                  {isRecording ? (isPaused ? 'Dijeda' : 'Merekam') : 'Siap Merekam'}
                </span>
              </div>

              <div
                className={`absolute top-3 right-3 inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full ${
                  privacyMode === 'public'
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-light-inverse-surface/80 text-light-inverse-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  {privacyMode === 'public' ? 'public' : 'lock'}
                </span>
                <span className="font-label text-label-md">
                  {privacyMode === 'public' ? 'Publik' : 'Private'}
                </span>
              </div>

              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 bg-black/20">
                <button
                  type="button"
                  aria-label="Putar lagu karaoke"
                  onClick={() => setIsPlayingStage((p) => !p)}
                  className="w-14 h-14 rounded-full bg-light-primary text-light-on-primary shadow-md flex items-center justify-center hover:bg-light-primary-container"
                >
                  <span className="material-symbols-outlined material-symbols-filled text-headline-lg" aria-hidden="true">
                    {isPlayingStage ? 'pause' : 'play_arrow'}
                  </span>
                </button>
                {showLyrics && (
                  <p className="px-4 py-1.5 rounded-lg bg-black/60 text-white font-body text-body-sm text-center max-w-md">
                    {activePlaylist.sampleLyrics[lyricIndex]}
                  </p>
                )}
              </div>

              <div className="absolute bottom-0 left-0 right-0 bg-light-inverse-surface/85 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
                <div className="flex-1 h-1.5 rounded-full bg-light-surface-container-highest overflow-hidden">
                  <div
                    className="h-full bg-accent-container rounded-full transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="font-mono text-mono-sm text-light-inverse-on-surface tabular-nums">
                  {formatTime(stageSeconds)} / {formatTime(activePlaylist.durationSec)}
                </span>
              </div>
            </div>

            {/* Privacy Mode Toggle */}
            <section
              aria-label="Privasi Sesi Karaoke"
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Privasi Ruang Karaoke
                </h2>
                <span
                  className={`font-label text-label-md px-gutter-sm py-0.5 rounded-full ${
                    privacyMode === 'public'
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {privacyMode === 'public' ? 'Dapat Didengar' : 'Hanya Kamu'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  aria-pressed={privacyMode === 'public'}
                  onClick={() => setPrivacyMode('public')}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full transition-colors ${
                    privacyMode === 'public'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    public
                  </span>
                  <span className="font-label text-label-lg">Publik</span>
                </button>
                <button
                  type="button"
                  aria-pressed={privacyMode === 'private'}
                  onClick={() => setPrivacyMode('private')}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full transition-colors ${
                    privacyMode === 'private'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    lock
                  </span>
                  <span className="font-label text-label-lg">Private</span>
                </button>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {privacyMode === 'public'
                  ? 'Pengguna lain dapat masuk dan mendengarkan kamu yang sedang berkaraoke.'
                  : 'Mode Private aktif — pengguna lain tidak dapat mendengarkan sesi karaokemu.'}
              </p>
            </section>

            {/* Recording Control Card */}
            <section
              aria-label="Perekam Karaoke"
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md shadow-sm"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <div className="w-10 h-10 rounded-full bg-accent-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined material-symbols-filled text-title-lg text-on-accent-container" aria-hidden="true">
                      mic
                    </span>
                  </div>
                  <div>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Rekam Suara Karaoke
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Tersimpan sementara selama di halaman ini
                    </p>
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums px-gutter-sm py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high">
                  {formatTime(recSeconds)}
                </span>
              </div>

              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    if (isRecording) stopRecording();
                    else void startRecording();
                  }}
                  className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full shadow-sm transition-colors ${
                    isRecording
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {isRecording ? 'stop_circle' : 'fiber_manual_record'}
                  </span>
                  <span className="font-label text-label-lg">
                    {isRecording ? 'Berhenti Rekam' : 'Mulai Rekam'}
                  </span>
                </button>
                {isRecording && (
                  <button
                    type="button"
                    aria-label="Jeda rekaman"
                    onClick={() => setIsPaused((p) => !p)}
                    className="w-12 h-12 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      {isPaused ? 'play_arrow' : 'pause'}
                    </span>
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Temporary Recordings & Playlists */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            {/* Temporary Recordings List */}
            <section aria-label="Rekaman Sementara" className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Rekaman Sementara
                </h2>
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {takes.length} rekaman
                </span>
              </div>

              {downloadFeedback && (
                <div className="rounded-md bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="font-body text-body-sm">{downloadFeedback}</span>
                </div>
              )}

              <div className="flex flex-col gap-gutter-sm">
                {takes.map((take) => (
                  <article
                    key={take.id}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <button
                        type="button"
                        aria-label="Putar rekaman sementara"
                        onClick={() => togglePlayTake(take)}
                        className="w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0 hover:bg-light-primary-container hover:text-light-on-primary transition-colors"
                      >
                        <span className="material-symbols-outlined material-symbols-filled text-title-lg" aria-hidden="true">
                          {playingTakeId === take.id ? 'pause' : 'play_arrow'}
                        </span>
                      </button>
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {take.title}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {take.durationLabel} · Sementara
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadTake(take)}
                        className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors min-h-[36px]"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          download
                        </span>
                        <span className="font-label text-label-md">Unduh</span>
                      </button>
                      <button
                        type="button"
                        aria-label="Hapus rekaman sementara"
                        onClick={() => setTakes((prev) => prev.filter((t) => t.id !== take.id))}
                        className="w-9 h-9 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Playlist Tabs */}
            <div className="flex flex-col gap-gutter-md">
              <div role="tablist" aria-label="Playlist Karaoke" className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container">
                {(['saya', 'publik'] as const).map((tab) => {
                  const selected = playlistTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setPlaylistTab(tab)}
                      className={`min-h-[40px] py-gutter-sm px-gutter-md rounded-full text-center transition-colors ${
                        selected
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      <span className="font-label text-label-md">
                        {tab === 'saya' ? 'Playlist Saya' : 'Playlist Publik'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {displayedPlaylists.map((pl) => {
                  const isCurrent = activePlaylist.id === pl.id;
                  const isMine = pl.ownerId === userUid || pl.ownerId === 'me';
                  return (
                    <div
                      key={pl.id}
                      className={`w-full rounded-lg border p-gutter-md flex items-center justify-between gap-gutter-sm transition-colors ${
                        isCurrent
                          ? 'bg-light-secondary-container/40 dark:bg-dark-secondary-container/40 border-light-primary dark:border-dark-primary'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActivePlaylist(pl);
                          setStageSeconds(0);
                          setIsPlayingStage(true);
                        }}
                        className="flex-1 flex items-center gap-gutter-md min-w-0 text-left"
                      >
                        <ResilientImage
                          src={getKaraokeImage(pl.imageKey)}
                          alt={pl.name}
                          fallbackIcon="music_note"
                          className="w-12 h-12 rounded-md object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {pl.name}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {pl.songsCountLabel}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        {isMine && (
                          <>
                            <button
                              type="button"
                              aria-label={pl.visibility === 'publik' ? 'Ubah ke pribadi' : 'Bagikan ke publik'}
                              onClick={() =>
                                void onTogglePlaylistVisibility(
                                  pl.id,
                                  pl.visibility === 'publik' ? 'saya' : 'publik'
                                )
                              }
                              className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                {pl.visibility === 'publik' ? 'public' : 'lock'}
                              </span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${pl.name}`}
                              onClick={() => void onDeletePlaylist(pl.id)}
                              className="w-8 h-8 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container/40"
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                delete
                              </span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          aria-label={`Putar ${pl.name}`}
                          onClick={() => {
                            setActivePlaylist(pl);
                            setStageSeconds(0);
                            setIsPlayingStage((p) => (isCurrent ? !p : true));
                          }}
                          className="w-9 h-9 rounded-full flex items-center justify-center text-light-primary dark:text-dark-primary"
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            {isCurrent && isPlayingStage ? 'pause' : 'play_arrow'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  add
                </span>
                <span className="font-label text-label-lg">Tambah Playlist</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlayingStage(true);
                  if (!isRecording) void startRecording();
                }}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  mic
                </span>
                <span className="font-label text-label-lg">Mulai Karaoke</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Add Playlist Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">Tambah Playlist</h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Nama Playlist</span>
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="Contoh: Lagu Akustik Favorit"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Jumlah Lagu</span>
              <input
                type="text"
                value={newPlaylistCount}
                onChange={(e) => setNewPlaylistCount(e.target.value)}
                placeholder="Contoh: 15 lagu"
                className="w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleSavePlaylist()}
              className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Simpan Playlist
            </button>
          </div>
        </div>
      )}

      {/* Karaoke Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">Pengaturan Karaoke</h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowSettingsModal(false)}
                className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Volume Mikrofon</span>
                <span className="font-mono text-mono-sm tabular-nums">{micVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={micVolume}
                onChange={(e) => setMicVolume(Number(e.target.value))}
                className="w-full accent-light-primary"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Efek Gema (Echo)</span>
                <span className="font-mono text-mono-sm tabular-nums">{echoLevel}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={echoLevel}
                onChange={(e) => setEchoLevel(Number(e.target.value))}
                className="w-full accent-light-primary"
              />
            </label>
            <label className="flex items-center justify-between py-gutter-xs cursor-pointer">
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">Tampilkan Lirik Otomatis</span>
              <input
                type="checkbox"
                checked={showLyrics}
                onChange={(e) => setShowLyrics(e.target.checked)}
                className="rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowSettingsModal(false)}
              className="w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Terapkan Pengaturan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
