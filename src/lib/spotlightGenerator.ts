import type {
  CommunityPost,
  DiaryEntry,
  RandomSpotlightOffer,
  RandomSpotlightTarget,
} from '../types/lunea';

export function buildPollFromText(content: string): {
  question: string;
  options: [string, string, string];
} {
  const lower = content.toLowerCase();

  if (lower.includes('lelah') || lower.includes('capek') || lower.includes('istirahat') || lower.includes('burnout')) {
    return {
      question:
        'Saat merasa lelah menghadapi hari yang berat seperti curhatan sahabat Lunea ini, apa yang paling membantumu pulih?',
      options: [
        'Memberi diri izin istirahat tanpa rasa bersalah',
        'Menulis atau bercerita pelan ke teman terpercaya',
        'Minum hangat dan menjauh sejenak dari layar',
      ],
    };
  }

  if (lower.includes('gagal') || lower.includes('takut') || lower.includes('ragu') || lower.includes('khawatir') || lower.includes('overthinking')) {
    return {
      question:
        'Ketika pikiran penuh keraguan atau takut gagal, langkah kecil mana yang paling sering menenangkanmu?',
      options: [
        'Mengakui perasaan tanpa menghakimi diri sendiri',
        'Membagi masalah jadi satu langkah kecil hari ini',
        'Mendengarkan kata-kata penguat atau musik lembut',
      ],
    };
  }

  if (lower.includes('ekspektasi') || lower.includes('orang') || lower.includes('kerja') || lower.includes('teman') || lower.includes('keluarga')) {
    return {
      question:
        'Bagaimana caramu menjaga ketenangan diri saat tekanan dan ekspektasi sekitar terasa terlalu berat?',
      options: [
        'Menetapkan batasan sehat dengan lembut',
        'Mengingat bahwa progres kecil tetap berharga',
        'Mengambil napas sadar dan menyendiri sejenak',
      ],
    };
  }

  const snippet = content.trim().replace(/\s+/g, ' ').slice(0, 88);
  const suffix = content.trim().length > 88 ? '...' : '';
  return {
    question: `Terinspirasi curhatan komunitas: "${snippet}${suffix}" — dukungan atau langkah apa yang paling relevan untuk situasi ini?`,
    options: [
      'Validasi perasaanmu dulu, kamu tidak sendirian',
      'Ambil jeda sebentar dan fokus ke satu hal tenang',
      'Bagikan ceritamu agar beban terasa lebih ringan',
    ],
  };
}

export function pickRandomSpotlightOffer(params: {
  diaries: DiaryEntry[];
  posts: CommunityPost[];
  userUid: string;
  preferredSource?: 'diary' | 'post';
  excludeKey?: string;
}): RandomSpotlightOffer | null {
  const { diaries, posts, userUid, preferredSource, excludeKey } = params;

  const isOwnedByUser = (authorId: string) =>
    authorId === userUid || authorId === 'me' || authorId === 'local-dreamer';

  const diaryCandidates = diaries
    .filter(
      (d) =>
        isOwnedByUser(d.authorId) &&
        d.allowRandomSpotlight !== false &&
        d.randomSpotlightStatus !== 'rejected' &&
        d.randomSpotlightStatus !== 'accepted' &&
        d.content.trim().length >= 8
    )
    .map((d) => ({
      sourceType: 'diary' as const,
      sourceId: d.id,
      title: d.title,
      content: d.content,
      imageDataUrl: d.imageDataUrl,
      imageKey: d.imageKey,
      existingTarget: d.spotlightTarget,
    }));

  const postCandidates = posts
    .filter(
      (p) =>
        isOwnedByUser(p.authorId) &&
        !p.isChallengeFeatured &&
        p.allowRandomSpotlight !== false &&
        p.randomSpotlightStatus !== 'rejected' &&
        p.randomSpotlightStatus !== 'accepted' &&
        p.content.trim().length >= 8
    )
    .map((p) => ({
      sourceType: 'post' as const,
      sourceId: p.id,
      title: p.content.slice(0, 72),
      content: p.content,
      imageDataUrl: p.imageDataUrl,
      imageKey: p.imageKey,
      existingTarget: p.spotlightTarget,
    }));

  let pool =
    preferredSource === 'diary' && diaryCandidates.length > 0
      ? diaryCandidates
      : preferredSource === 'post' && postCandidates.length > 0
      ? postCandidates
      : [...diaryCandidates, ...postCandidates];

  if (pool.length === 0) return null;

  if (excludeKey && pool.length > 1) {
    const filtered = pool.filter((c) => `${c.sourceType}:${c.sourceId}` !== excludeKey);
    if (filtered.length > 0) pool = filtered;
  }

  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const target: RandomSpotlightTarget =
    chosen.existingTarget || (Math.random() < 0.5 ? 'tantangan' : 'polling');
  const pollDraft = buildPollFromText(chosen.content);

  return {
    sourceType: chosen.sourceType,
    sourceId: chosen.sourceId,
    title: chosen.title,
    content: chosen.content,
    imageDataUrl: chosen.imageDataUrl,
    imageKey: chosen.imageKey,
    target,
    proposedPollQuestion: pollDraft.question,
    proposedPollOptions: pollDraft.options,
  };
}
