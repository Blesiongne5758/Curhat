import { ADDITIONAL_PUBLIC_YOUTUBE_KARAOKE } from '../data/karaokePublicLibrary.ts';
import { getYouTubeThumbnailUrl, parseYouTubeLink } from './youtube.ts';

export interface KaraokeCatalogEntry {
  id: string;
  name: string;
  visibility: 'saya' | 'publik';
  youtubeVideoId?: string;
}

export interface VerifiedYouTubeKaraokeResult {
  videoId: string;
  youtubeUrl: string;
  title: string;
  author: string;
  thumbnailUrl: string;
  isDuet: boolean;
}

const BASE_SEEDED_KARAOKE_CATALOG: KaraokeCatalogEntry[] = [
  { id: 'kar-hits-lunea', name: 'Hits Indonesia 2026', visibility: 'saya' },
  { id: 'kar-acoustic-malam', name: 'Lagu Akustik Malam', visibility: 'saya' },
  { id: 'kar-galau-moveon', name: 'Galau Tapi Move On', visibility: 'saya' },
  { id: 'kar-duet-senja', name: 'Duet Akustik Senja', visibility: 'saya' },
  { id: 'kar-pub-1', name: 'Mood Booster', visibility: 'publik' },
  { id: 'kar-pub-2', name: 'Lagu Penenang Hati', visibility: 'publik' },
  {
    id: 'kar-pub-yt-1',
    name: 'Tulus - Hati-Hati di Jalan (Karaoke)',
    visibility: 'publik',
    youtubeVideoId: 'GX88xmCm5EE',
  },
  {
    id: 'kar-pub-yt-2',
    name: 'Anggi Marito - Tak Segampang Itu (Karaoke)',
    visibility: 'publik',
    youtubeVideoId: '4NQLCeLf3ws',
  },
  {
    id: 'kar-pub-yt-3',
    name: 'Mahalini - Sisa Rasa (Karaoke Tanpa Vokal)',
    visibility: 'publik',
    youtubeVideoId: 'pA2-QmpSA0s',
  },
  {
    id: 'kar-pub-yt-4',
    name: 'Andmesh Kamaleng - Hanya Rindu (Karaoke Akustik)',
    visibility: 'publik',
    youtubeVideoId: 'ch2sRe4uL2Q',
  },
  {
    id: 'kar-pub-yt-5',
    name: 'Sheila On 7 - Dan (Karaoke Akustik)',
    visibility: 'publik',
    youtubeVideoId: 'eapxW6FU2V0',
  },
  {
    id: 'kar-pub-yt-6',
    name: 'Marion Jola & Rizky Febian - Tak Ingin Pisah Lagi (Karaoke Duet)',
    visibility: 'publik',
    youtubeVideoId: 'TSmMBQ0_tDM',
  },
  {
    id: 'kar-pub-yt-7',
    name: 'Rizky Febian - Hingga Tua Bersama (Official Karaoke)',
    visibility: 'publik',
    youtubeVideoId: 'Itx1quJgpDw',
  },
  {
    id: 'kar-pub-yt-8',
    name: 'ST12 - Cinta Tak Harus Memiliki (Karaoke Akustik)',
    visibility: 'publik',
    youtubeVideoId: 'Qwiicax9KTI',
  },
];

const KARAOKE_STOP_WORDS = new Set([
  'karaoke',
  'ktv',
  'lagu',
  'song',
  'songs',
  'youtube',
  'link',
  'tautan',
  'playlist',
  'daftar',
  'putar',
  'versi',
  'version',
  'akustik',
  'acoustic',
  'tanpa',
  'vokal',
  'vocal',
  'vocals',
  'no',
  'instrumental',
  'lirik',
  'lyric',
  'lyrics',
  'music',
  'musik',
  'video',
  'cover',
  'official',
  'original',
  'key',
  'male',
  'female',
  'nada',
  'pria',
  'wanita',
  'cowok',
  'cewek',
  'piano',
  'pinyin',
  'hd',
  'hq',
  'with',
  'on',
  'screen',
  'by',
  'from',
  'guide',
  'melody',
  'feat',
  'ft',
  'duet',
  'dangdut',
  'pop',
  'barat',
  'indonesia',
  'mandarin',
  'carikan',
  'cariin',
  'cari',
  'tambahkan',
  'tambahin',
  'tambah',
  'masukkan',
  'masukin',
  'tolong',
  'dong',
  'yang',
  'dan',
  'ke',
  'untuk',
  'buat',
  'publik',
  'saya',
  'pribadi',
]);

function stripKaraokeDecorators(raw: string): string {
  return raw
    .replace(/#\S+/g, ' ')
    .replace(/@\S+/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/【[^】]*】/g, ' ')
    .replace(/[🎤🎙️♬🎵🎶•|//–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractSongTokens(raw: string): { latinTokens: string[]; cjkChunks: string[] } {
  const cleaned = stripKaraokeDecorators(raw).toLowerCase();
  const cjkMatches = cleaned.match(/[\u4e00-\u9fff]{2,}/g) || [];
  const latinRaw = cleaned
    .replace(/[\u4e00-\u9fff]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^'+|'+$/g, ''))
    .filter((t) => t.length >= 2 && !KARAOKE_STOP_WORDS.has(t));

  const uniqueLatin = Array.from(new Set(latinRaw));
  const uniqueCjk = Array.from(new Set(cjkMatches));
  return { latinTokens: uniqueLatin, cjkChunks: uniqueCjk };
}

export function cleanYouTubeKaraokeTitle(rawTitle: string): string {
  let t = rawTitle
    .replace(/#\S+/g, '')
    .replace(/@\S+/g, '')
    .replace(/[🎤🎙️♬🎵🎶【】]+/g, ' ')
    .replace(/\s*\/\/\s*/g, ' · ')
    .replace(/\s*\|\s*/g, ' · ');

  const parts = t
    .split(' · ')
    .map((p) => p.trim())
    .filter(Boolean);
  const kept: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const pl = p.toLowerCase();
    if (i === 0) {
      kept.push(p);
    } else if (
      /karaoke|ktv|akustik|acoustic|duet|tanpa vokal|no vocal|instrumental/.test(pl) &&
      kept.length < 2 &&
      !/karaoke|akustik|acoustic|ktv/.test(kept[0].toLowerCase())
    ) {
      kept.push(p);
    }
  }
  t = kept.length > 1 ? kept.join(' - ') : kept[0] || rawTitle;
  t = t
    .replace(/\s*-?\s*Karaoke Version from Zoom Karaoke/gi, ' (Karaoke)')
    .replace(/\s*with Lyrics On Screen/gi, '')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—·]+|[\s\-–—·]+$/g, '')
    .trim();

  if (t && !/karaoke|ktv|akustik|acoustic|no vocal|tanpa vokal|instrumental/i.test(t)) {
    t = `${t} (Karaoke)`;
  }
  return t.slice(0, 100);
}

export function detectIsDuetTitle(title: string): boolean {
  return /\b(duet|feat\.?|ft\.)\b| & /i.test(title);
}

export function inferKaraokeCategoryLabel(
  queryOrTitle: string,
  preferredCategory?: string
): 'Indonesia' | 'Barat' | 'Mandarin' | 'Lainnya' {
  if (
    preferredCategory === 'Indonesia' ||
    preferredCategory === 'Barat' ||
    preferredCategory === 'Mandarin'
  ) {
    return preferredCategory;
  }
  if (/[\u4e00-\u9fff]/.test(queryOrTitle)) {
    return 'Mandarin';
  }
  const lower = queryOrTitle.toLowerCase();
  if (
    /\b(tulus|noah|peterpan|dewa\s*19|sheila\s*on\s*7|ungu|padi|armada|mahalini|tiara\s*andini|lyodra|rais[ae]|afgan|rossa|judika|chrisye|iwan\s*fals|slank|nidji|kahitna|glenn\s*fredly|bernadya|juicy\s*luicy|nadin|pamungkas|virgoun|anji|andmesh|rizky\s*febian|yura|st12|repvblik|naff|samsons|kerispatih|d'masiv|letto|geisha|vierra|fourtwnty|hivi|cinta|rindu|hati|kasih|aku|kamu|kenangan|sempurna)\b/.test(
      lower
    )
  ) {
    return 'Indonesia';
  }
  if (/\b(mandarin|chinese|cpop|jay\s*chou|jj\s*lin|teresa\s*teng|eric\s*chou|eason\s*chan|fish\s*leong|mayday|g\.e\.m)\b/.test(lower)) {
    return 'Mandarin';
  }
  if (/\b(barat|english|adele|bruno\s*mars|taylor\s*swift|ed\s*sheeran|coldplay|westlife|backstreet|beatles|queen|oasis|maroon\s*5|justin\s*bieber|billie\s*eilish|lady\s*gaga|celine\s*dion|whitney\s*houston|sam\s*smith|shawn\s*mendes|dua\s*lipa|ariana|elvis|frank\s*sinatra)\b/.test(lower)) {
    return 'Barat';
  }
  return 'Lainnya';
}

export function buildKaraokeCountLabel(category: string, isDuet: boolean): string {
  const base = isDuet ? '1 lagu · YouTube Karaoke Duet' : '1 lagu · YouTube Karaoke';
  if (category === 'Indonesia' || category === 'Barat' || category === 'Mandarin') {
    const candidate = `${base} ${category}`;
    if (candidate.length <= 40) return candidate;
  }
  return base.slice(0, 40);
}

export function findMatchingKaraokePlaylists(
  songQuery: string,
  customPlaylists: KaraokeCatalogEntry[] = [],
  youtubeVideoId?: string
): KaraokeCatalogEntry[] {
  const combinedMap = new Map<string, KaraokeCatalogEntry>();
  for (const entry of [
    ...customPlaylists,
    ...BASE_SEEDED_KARAOKE_CATALOG,
    ...ADDITIONAL_PUBLIC_YOUTUBE_KARAOKE.map((p) => ({
      id: p.id,
      name: p.name,
      visibility: p.visibility,
      youtubeVideoId: p.youtubeVideoId,
    })),
  ]) {
    if (!combinedMap.has(entry.id)) {
      combinedMap.set(entry.id, entry);
    }
  }
  const catalog = Array.from(combinedMap.values());

  if (youtubeVideoId) {
    const exactVid = catalog.filter((item) => item.youtubeVideoId === youtubeVideoId);
    if (exactVid.length > 0) return exactVid;
  }

  const { latinTokens, cjkChunks } = extractSongTokens(songQuery);
  if (latinTokens.length === 0 && cjkChunks.length === 0) {
    return [];
  }

  const matches: Array<{ entry: KaraokeCatalogEntry; score: number }> = [];
  for (const entry of catalog) {
    const entryParsed = extractSongTokens(entry.name);
    const entryLatinSet = new Set(entryParsed.latinTokens);
    const entryLower = entry.name.toLowerCase();

    let cjkMatched = 0;
    for (const chunk of cjkChunks) {
      if (entryLower.includes(chunk)) cjkMatched++;
    }
    if (cjkChunks.length > 0 && cjkMatched === cjkChunks.length) {
      matches.push({ entry, score: 100 + cjkMatched });
      continue;
    }

    if (latinTokens.length === 0) continue;

    let latinMatched = 0;
    for (const tok of latinTokens) {
      if (entryLatinSet.has(tok) || (tok.length >= 4 && entryParsed.latinTokens.some((et) => et === tok))) {
        latinMatched++;
      }
    }

    const needed =
      latinTokens.length === 1
        ? 1
        : latinTokens.length <= 3
          ? latinTokens.length
          : latinTokens.length - 1;

    // Require strong token match (and for single token, require >= 4 chars so generic short words don't false-match)
    if (latinTokens.length === 1 && latinTokens[0].length < 4) {
      continue;
    }

    if (latinMatched >= needed && (entryParsed.latinTokens.length === 0 || latinMatched >= Math.min(latinTokens.length, entryParsed.latinTokens.length))) {
      matches.push({ entry, score: latinMatched * 10 });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, 5).map((m) => m.entry);
}

export async function verifyYouTubeKaraokeVideo(
  youtubeUrlOrId: string
): Promise<VerifiedYouTubeKaraokeResult | null> {
  const raw = youtubeUrlOrId.trim();
  if (!raw) return null;
  const candidateUrl = /^[a-zA-Z0-9_-]{11}$/.test(raw)
    ? `https://www.youtube.com/watch?v=${raw}`
    : raw;
  const parsed = parseYouTubeLink(candidateUrl);
  if (!parsed || parsed.kind !== 'video') return null;

  try {
    const oembedUrl = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(parsed.canonicalUrl)}`;
    const res = await fetch(oembedUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(6_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string };
    const rawTitle = (data.title || '').trim();
    if (!rawTitle) return null;

    const tl = rawTitle.toLowerCase();
    if (
      /#shorts\b|\bshorts\b|\breaction\b|\btutorial\b|\btrailer\b|\bteaser\b|\b1 hour\b|\bnonstop\b/.test(tl)
    ) {
      return null;
    }

    const cleanTitle = cleanYouTubeKaraokeTitle(rawTitle);
    return {
      videoId: parsed.id,
      youtubeUrl: parsed.canonicalUrl,
      title: cleanTitle,
      author: (data.author_name || 'YouTube Karaoke').trim().slice(0, 80),
      thumbnailUrl:
        getYouTubeThumbnailUrl(parsed.id, parsed.canonicalUrl) ||
        `https://img.youtube.com/vi/${parsed.id}/hqdefault.jpg`,
      isDuet: detectIsDuetTitle(rawTitle),
    };
  } catch {
    return null;
  }
}

export async function searchYouTubeKaraokeVideos(
  rawQuery: string,
  limit = 5
): Promise<VerifiedYouTubeKaraokeResult[]> {
  const trimmed = rawQuery.trim().slice(0, 140);
  if (!trimmed) return [];

  const hasKaraokeKeyword =
    /karaoke|ktv|tanpa vokal|no vocal|instrumental|伴奏|卡拉ok/i.test(trimmed);
  const ytQuery = hasKaraokeKeyword ? trimmed : `${trimmed} karaoke`;

  let candidateIds: string[] = [];
  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(ytQuery)}`;
    const res = await fetch(searchUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];
    const html = await res.text();
    const seen = new Set<string>();
    const regex = /"videoId":"([A-Za-z0-9_-]{11})"/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(html)) !== null) {
      const vid = m[1];
      if (!seen.has(vid)) {
        seen.add(vid);
        candidateIds.push(vid);
        if (candidateIds.length >= 12) break;
      }
    }
  } catch {
    return [];
  }

  if (candidateIds.length === 0) return [];

  const queryTokens = extractSongTokens(trimmed);
  const verified: Array<{ item: VerifiedYouTubeKaraokeResult; score: number }> = [];

  for (let start = 0; start < candidateIds.length; start += 6) {
    const batch = candidateIds.slice(start, start + 6);
    const settled = await Promise.all(batch.map((vid) => verifyYouTubeKaraokeVideo(vid)));
    for (let i = 0; i < settled.length; i++) {
      const item = settled[i];
      if (!item) continue;
      const lower = item.title.toLowerCase();
      const hasKaraokeSignal =
        /karaoke|ktv|akustik|acoustic|tanpa vokal|no vocal|instrumental|lirik|伴奏|卡拉ok/.test(
          lower
        );
      let tokenHits = 0;
      for (const tok of queryTokens.latinTokens) {
        if (lower.includes(tok)) tokenHits++;
      }
      for (const chunk of queryTokens.cjkChunks) {
        if (lower.includes(chunk)) tokenHits += 2;
      }
      const orderBonus = Math.max(0, 12 - (start + i));
      const score = (hasKaraokeSignal ? 40 : 0) + tokenHits * 15 + orderBonus;
      verified.push({ item, score });
    }
    if (verified.length >= limit && verified.some((v) => v.score >= 45)) {
      break;
    }
  }

  verified.sort((a, b) => b.score - a.score);
  return verified.slice(0, limit).map((v) => v.item);
}
