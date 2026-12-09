import { useState } from 'react';
import { LUNEA_IMAGES } from '../data/luneaAssets';
import { RandomSpotlightBanner } from '../components/RandomSpotlightBanner';
import { ResilientImage } from '../components/ResilientImage';
import type {
  CommunityPoll,
  CommunityPost,
  RandomSpotlightOffer,
  ScreenId,
  UserProfile,
} from '../types/lunea';

interface TantanganScreenProps {
  user: UserProfile;
  challengePost: CommunityPost;
  poll: CommunityPoll;
  spotlightOffer: RandomSpotlightOffer | null;
  spotlightFeedback?: { status: 'accepted' | 'rejected'; message: string } | null;
  initialTab?: 'tantangan' | 'polling';
  onNavigate: (screen: ScreenId, options?: { tantanganTab?: 'tantangan' | 'polling' }) => void;
  onSubmitChallengeComment: (postId: string, content: string) => void;
  onVotePoll: (optionId: 'a' | 'b' | 'c') => void;
  onDeleteChallengePost: (postId: string) => Promise<void>;
  onDeletePoll: (pollId: string) => Promise<void>;
  onAcceptSpotlight: (offer: RandomSpotlightOffer) => Promise<void>;
  onRejectSpotlight: (offer: RandomSpotlightOffer) => Promise<void>;
  onRerollSpotlight: () => void;
}

export function TantanganScreen({
  user,
  challengePost,
  poll,
  spotlightOffer,
  spotlightFeedback,
  initialTab = 'tantangan',
  onNavigate,
  onSubmitChallengeComment,
  onVotePoll,
  onDeleteChallengePost,
  onDeletePoll,
  onAcceptSpotlight,
  onRejectSpotlight,
  onRerollSpotlight,
}: TantanganScreenProps) {
  const [activeTab, setActiveTab] = useState<'tantangan' | 'polling'>(initialTab);
  const [commentText, setCommentText] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const totalVotes = poll.options.reduce((acc, opt) => acc + opt.votes, 0);
  const canDeleteChallenge =
    challengePost.authorId === user.uid ||
    challengePost.authorId === 'me' ||
    challengePost.authorId === 'local-dreamer' ||
    user.role === 'admin';
  const canDeletePoll =
    poll.id !== 'poll-daily-1' &&
    (poll.authorId === user.uid ||
      poll.authorId === 'me' ||
      poll.authorId === 'local-dreamer' ||
      user.role === 'admin');
  const challengeImageSrc =
    challengePost.imageDataUrl ||
    (challengePost.imageKey === 'sunset'
      ? LUNEA_IMAGES.diarySunset
      : LUNEA_IMAGES.challengeLake);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onSubmitChallengeComment(challengePost.id, trimmed);
    setCommentText('');
    setSubmittedSuccess(true);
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
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <span
            className="material-symbols-outlined material-symbols-filled text-headline-md text-accent"
            aria-hidden="true"
          >
            star
          </span>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Tantangan Hari Ini
          </h1>
        </div>
        <div
          aria-label="Poin kebaikan"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
        >
          <span className="material-symbols-outlined material-symbols-filled text-title-md text-accent" aria-hidden="true">
            favorite
          </span>
          <span className="font-label text-label-md tabular-nums">{user.kindnessPoints} Poin</span>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-4xl w-full">
        <RandomSpotlightBanner
          offer={spotlightOffer}
          lastFeedback={spotlightFeedback}
          onAccept={onAcceptSpotlight}
          onReject={onRejectSpotlight}
          onReroll={onRerollSpotlight}
          onNavigateToResult={(target) => setActiveTab(target)}
        />

        {/* Sub-navigation: Tantangan vs Jejak Pendapat */}
        <div role="tablist" aria-label="Menu Tantangan" className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container max-w-sm">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tantangan'}
            onClick={() => setActiveTab('tantangan')}
            className={`min-h-[40px] py-gutter-sm px-gutter-md rounded-full font-label text-label-md transition-colors ${
              activeTab === 'tantangan'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Tantangan Harian
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'polling'}
            onClick={() => setActiveTab('polling')}
            className={`min-h-[40px] py-gutter-sm px-gutter-md rounded-full font-label text-label-md transition-colors ${
              activeTab === 'polling'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Jejak Pendapat
          </button>
        </div>

        {activeTab === 'tantangan' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            <div className="lg:col-span-7 flex flex-col gap-gutter-md">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                Berikan komentar membangun untuk postingan berikut:
              </p>

              {/* Post to Support */}
              <article className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <div className="w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container flex items-center justify-center">
                      <span className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">
                        person
                      </span>
                    </div>
                    <div>
                      <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {challengePost.authorLabel}
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {challengePost.timeLabel}
                      </p>
                    </div>
                  </div>
                  {canDeleteChallenge && (
                    <button
                      type="button"
                      aria-label="Hapus postingan tantangan"
                      onClick={() => void onDeleteChallengePost(challengePost.id)}
                      className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full text-light-error hover:bg-light-error-container/40 font-label text-label-sm"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        delete
                      </span>
                      Hapus
                    </button>
                  )}
                </header>

                <p className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface text-pretty">
                  {challengePost.content}
                </p>

                <div className="relative rounded-lg overflow-hidden">
                  <ResilientImage
                    src={challengeImageSrc}
                    alt="Ilustrasi tantangan kebaikan hari ini"
                    fallbackIcon="landscape"
                    className="w-full aspect-video object-cover"
                  />
                  <span className="absolute bottom-3 right-3 px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm">
                    <span className="font-label text-label-md tabular-nums">
                      + {challengePost.pointsReward} Poin
                    </span>
                  </span>
                </div>
              </article>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-gutter-md">
              {submittedSuccess ? (
                <div className="rounded-lg bg-success-container text-on-success-container p-gutter-md flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="font-body text-body-md">
                    Komentar positif terkirim! Kamu mendapatkan +15 Poin kebaikan.
                  </span>
                </div>
              ) : (
                <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Tuliskan dukungan positif
                    </span>
                    <textarea
                      rows={3}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Tuliskan dukungan atau perspektif positif..."
                      className="w-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-md text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
                    />
                  </label>

                  <button
                    type="submit"
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-state-change"
                  >
                    <span className="font-label text-label-lg">Kirim Komentar</span>
                  </button>
                </form>
              )}

              {/* Supportive Comments Feed */}
              <div className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Dukungan Komunitas ({challengePost.comments.length})
                </h3>
                {challengePost.comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                        {c.authorLabel}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {c.createdAtLabel}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {c.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Jejak Pendapat (Community Poll) */
          <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md max-w-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-label text-label-md text-accent">Jejak Pendapat Komunitas</span>
                {poll.sourceLabel && (
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    · {poll.sourceLabel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {totalVotes} suara
                </span>
                {canDeletePoll && (
                  <button
                    type="button"
                    aria-label="Hapus jejak pendapat"
                    onClick={() => void onDeletePoll(poll.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-light-error hover:bg-light-error-container/40 font-label text-label-sm"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                    Hapus
                  </button>
                )}
              </div>
            </div>
            {poll.imageDataUrl && (
              <div className="rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                <ResilientImage
                  src={poll.imageDataUrl}
                  alt="Foto pendukung jejak pendapat"
                  fallbackIcon="image"
                  className="w-full max-h-56 object-cover"
                />
              </div>
            )}
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface text-pretty">
              {poll.question}
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              {poll.options.map((opt) => {
                const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                const isSelected = poll.votedOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onVotePoll(opt.id)}
                    className={`relative overflow-hidden rounded-lg border p-gutter-md text-left transition-colors min-h-[48px] ${
                      isSelected
                        ? 'border-light-primary dark:border-dark-primary bg-light-secondary-container/40 dark:bg-dark-secondary-container/40'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high hover:border-light-primary'
                    }`}
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-light-secondary-container/50 dark:bg-dark-secondary-container/50 transition-all"
                      style={{ width: poll.votedOptionId ? `${pct}%` : '0%' }}
                    />
                    <div className="relative flex items-center justify-between gap-2">
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        {opt.label}
                      </span>
                      {poll.votedOptionId && (
                        <span className="font-label text-label-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                          {pct}%
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            {poll.votedOptionId && (
              <p className="font-body text-body-sm text-success dark:text-dark-primary">
                Terima kasih sudah berpartisipasi dalam jejak pendapat hari ini!
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
