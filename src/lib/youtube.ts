export interface ParsedYouTubeLink {
  kind: 'video' | 'playlist';
  id: string;
  canonicalUrl: string;
  thumbnailUrl: string | null;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{6,64}$/;
const YOUTUBE_URL_REGEX = /^https:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\/.+$/;

export function parseYouTubeLink(rawInput: string): ParsedYouTubeLink | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const isYoutubeCom =
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com';
  const isYoutuBe = host === 'youtu.be' || host === 'www.youtu.be';

  if (!isYoutubeCom && !isYoutuBe) {
    return null;
  }

  // Ensure HTTPS for stored canonical URL
  let videoId: string | null = null;
  const pathParts = parsed.pathname.split('/').filter(Boolean);

  if (isYoutuBe && pathParts[0]) {
    videoId = pathParts[0];
  } else if (isYoutubeCom) {
    const vParam = parsed.searchParams.get('v');
    if (vParam) {
      videoId = vParam;
    } else if (
      pathParts.length >= 2 &&
      (pathParts[0] === 'shorts' || pathParts[0] === 'embed' || pathParts[0] === 'live')
    ) {
      videoId = pathParts[1];
    }
  }

  if (videoId && YOUTUBE_ID_REGEX.test(videoId)) {
    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
    if (!YOUTUBE_URL_REGEX.test(canonicalUrl)) return null;
    return {
      kind: 'video',
      id: videoId,
      canonicalUrl,
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    };
  }

  const listId = parsed.searchParams.get('list');
  if (isYoutubeCom && listId && YOUTUBE_ID_REGEX.test(listId)) {
    const canonicalUrl = `https://www.youtube.com/playlist?list=${listId}`;
    if (!YOUTUBE_URL_REGEX.test(canonicalUrl)) return null;
    return {
      kind: 'playlist',
      id: listId,
      canonicalUrl,
      thumbnailUrl: null,
    };
  }

  return null;
}

export function getYouTubeEmbedUrl(
  youtubeVideoId?: string,
  youtubeUrl?: string,
  origin?: string
): string | null {
  if (!youtubeVideoId || !YOUTUBE_ID_REGEX.test(youtubeVideoId)) return null;
  const originQuery = origin ? `&origin=${encodeURIComponent(origin)}` : '';
  const isPlaylistOnly = Boolean(youtubeUrl && youtubeUrl.includes('/playlist?list='));

  if (isPlaylistOnly) {
    return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(youtubeVideoId)}&enablejsapi=1&rel=0${originQuery}`;
  }
  return `https://www.youtube.com/embed/${encodeURIComponent(youtubeVideoId)}?enablejsapi=1&rel=0&modestbranding=1${originQuery}`;
}

export function getYouTubeThumbnailUrl(
  youtubeVideoId?: string,
  youtubeUrl?: string
): string | null {
  if (!youtubeVideoId || !YOUTUBE_ID_REGEX.test(youtubeVideoId)) return null;
  if (youtubeUrl && youtubeUrl.includes('/playlist?list=')) return null;
  return `https://img.youtube.com/vi/${encodeURIComponent(youtubeVideoId)}/hqdefault.jpg`;
}
