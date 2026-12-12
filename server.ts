import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, LiveServerMessage, Modality, ThinkingLevel } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '15mb' }));

const MISSING_GEMINI_KEY_MSG =
  'Kunci API Gemini gratis belum terpasang. Silakan pilih atau atur GEMINI_API_KEY di panel Settings > Secrets.';
const MISSING_OPENROUTER_KEY_MSG =
  'Kunci API gratis OpenRouter belum terpasang. Silakan atur OPENROUTER_API_KEY di panel Settings > Secrets.';
const MISSING_ELORA_CHAT_KEY_MSG =
  'Kunci API AI gratis untuk Elora belum terpasang. Silakan atur OPENROUTER_API_KEY atau GEMINI_API_KEY di panel Settings > Secrets.';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_FREE_MODELS = [
  'openrouter/free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemma-3-27b-it:free',
] as const;

let cachedKey = '';
let cachedAi: GoogleGenAI | null = null;
let cachedLiveAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;

function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || '').trim();
}

function getOpenRouterApiKey(): string {
  return (process.env.OPENROUTER_API_KEY || '').trim();
}

function getSafeRefererUrl(): string {
  const raw = (process.env.APP_URL || '').trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fallback to safe static origin
  }
  return 'https://lunea.app';
}

function ensureGeminiClients(): {
  ai: GoogleGenAI;
  liveAi: GoogleGenAI;
  ttsAi: GoogleGenAI;
} {
  const key = getGeminiApiKey();
  if (!key) {
    throw new Error(MISSING_GEMINI_KEY_MSG);
  }
  if (key !== cachedKey || !cachedAi || !cachedLiveAi || !cachedTtsAi) {
    cachedKey = key;
    const httpOptions = {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    };
    cachedAi = new GoogleGenAI({ apiKey: key, httpOptions });
    cachedLiveAi = new GoogleGenAI({ apiKey: key, apiVersion: 'v1beta', httpOptions });
    cachedTtsAi = new GoogleGenAI({ apiKey: key, apiVersion: 'v1beta', httpOptions });
  }
  return { ai: cachedAi, liveAi: cachedLiveAi, ttsAi: cachedTtsAi };
}

function requireAi(): GoogleGenAI {
  return ensureGeminiClients().ai;
}

function requireLiveAi(): GoogleGenAI {
  return ensureGeminiClients().liveAi;
}

function requireTtsAi(): GoogleGenAI {
  return ensureGeminiClients().ttsAi;
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /\b(429|500|502|503|504|RESOURCE_EXHAUSTED|UNAVAILABLE|DEADLINE_EXCEEDED|ECONNRESET|ETIMEDOUT)\b/i.test(
    msg
  );
}

async function withGeminiRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt === maxRetries || !isRetryableGeminiError(err)) {
        throw err;
      }
      const delayMs = 450 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastErr;
}

function formatGeminiApiError(err: unknown, fallbackMsg: string): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (!getGeminiApiKey() || raw.includes('GEMINI_API_KEY') || raw.includes('Settings > Secrets')) {
    return { status: 500, message: MISSING_GEMINI_KEY_MSG };
  }
  if (/\b(API_KEY_INVALID|PERMISSION_DENIED|400|403)\b/i.test(raw) && /key|permission|auth/i.test(raw)) {
    return {
      status: 403,
      message:
        'Kunci API Gemini belum valid atau tidak diizinkan. Silakan periksa kembali kunci API di panel Settings > Secrets.',
    };
  }
  if (/\b(429|RESOURCE_EXHAUSTED|quota)\b/i.test(raw)) {
    return {
      status: 429,
      message:
        'Batas penggunaan gratis Gemini AI sedang penuh sesaat. Coba kirim ulang sebentar lagi, atau tingkatkan kuota di Settings > Secrets.',
    };
  }
  return { status: 502, message: raw || fallbackMsg };
}

class OpenRouterApiError extends Error {
  statusCode: number;
  retryable: boolean;

  constructor(message: string, statusCode: number, retryable: boolean) {
    super(message);
    this.name = 'OpenRouterApiError';
    this.statusCode = statusCode;
    this.retryable = retryable;
  }
}

function extractOpenRouterMessageText(content: unknown): string {
  if (typeof content === 'string') {
    return content.trim();
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string') {
          return (part as { text: string }).text;
        }
        return '';
      })
      .join('')
      .trim();
  }
  return '';
}

async function generateEloraReplyWithOpenRouter(
  systemInstruction: string,
  historyTurns: ChatTurn[],
  message: string
): Promise<string> {
  const apiKey = getOpenRouterApiKey();
  if (!apiKey) {
    throw new OpenRouterApiError(MISSING_OPENROUTER_KEY_MSG, 500, false);
  }

  const messagesPayload = [
    { role: 'system', content: systemInstruction },
    ...historyTurns.map((t) => ({
      role: t.role === 'model' ? 'assistant' : 'user',
      content: t.text,
    })),
    { role: 'user', content: message },
  ];

  let lastErr: OpenRouterApiError | null = null;

  for (const modelId of OPENROUTER_FREE_MODELS) {
    try {
      const response = await fetch(OPENROUTER_CHAT_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': getSafeRefererUrl(),
          'X-Title': 'Lunea - Elora Care',
        },
        body: JSON.stringify({
          model: modelId,
          messages: messagesPayload,
          temperature: 0.75,
          max_tokens: 700,
        }),
        signal: AbortSignal.timeout(25_000),
      });

      const rawText = await response.text();
      let parsed: {
        choices?: Array<{ message?: { content?: unknown } }>;
        error?: { message?: string; code?: number };
      } | null = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }

      if (!response.ok) {
        const upstreamMsg = parsed?.error?.message || `OpenRouter HTTP ${response.status}`;
        if (response.status === 401 || response.status === 403) {
          throw new OpenRouterApiError(
            'Kunci API OpenRouter tidak valid atau ditolak. Silakan periksa kembali OPENROUTER_API_KEY di panel Settings > Secrets.',
            403,
            false
          );
        }
        if (response.status === 402) {
          throw new OpenRouterApiError(
            'Model OpenRouter memerlukan kredit tambahan. Gunakan jalur model gratis atau atur kunci API di Settings > Secrets.',
            402,
            false
          );
        }
        const isRetryableStatus =
          response.status === 404 ||
          response.status === 408 ||
          response.status === 429 ||
          response.status >= 500;
        const friendly =
          response.status === 429
            ? 'Batas penggunaan gratis OpenRouter sedang padat sesaat. Coba kirim ulang sebentar lagi.'
            : `Layanan OpenRouter gratis sedang sibuk (${upstreamMsg}).`;
        lastErr = new OpenRouterApiError(friendly, response.status === 429 ? 429 : 502, isRetryableStatus);
        if (isRetryableStatus) {
          continue;
        }
        throw lastErr;
      }

      const reply = extractOpenRouterMessageText(parsed?.choices?.[0]?.message?.content);
      if (reply) {
        return reply;
      }
      lastErr = new OpenRouterApiError(
        'Model OpenRouter mengembalikan respons kosong.',
        502,
        true
      );
    } catch (err) {
      if (err instanceof OpenRouterApiError) {
        lastErr = err;
        if (!err.retryable) {
          throw err;
        }
        continue;
      }
      const errMsg = err instanceof Error ? err.message : 'Koneksi ke OpenRouter terganggu.';
      lastErr = new OpenRouterApiError(errMsg, 502, true);
    }
  }

  throw (
    lastErr ||
    new OpenRouterApiError('Elora belum dapat tersambung ke layanan OpenRouter gratis saat ini.', 502, true)
  );
}

async function generateEloraReplyWithGemini(
  systemInstruction: string,
  historyTurns: ChatTurn[],
  message: string
): Promise<string> {
  const client = requireAi();
  const contents = [
    ...historyTurns.map((t) => ({
      role: t.role,
      parts: [{ text: t.text }],
    })),
    {
      role: 'user' as const,
      parts: [{ text: message }],
    },
  ];

  try {
    const response = await withGeminiRetry(() =>
      client.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );
    return (response.text || '').trim();
  } catch (primaryErr) {
    if (!isRetryableGeminiError(primaryErr)) {
      throw primaryErr;
    }
    const fallbackResponse = await withGeminiRetry(
      () =>
        client.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents,
          config: {
            systemInstruction,
          },
        }),
      1
    );
    return (fallbackResponse.text || '').trim();
  }
}

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface EloraChatBody {
  message?: string;
  history?: ChatTurn[];
  userName?: string;
  mode?: 'chat' | 'voice';
  mood?: string;
  provider?: 'auto' | 'openrouter' | 'gemini';
}

function buildEloraPersonaInstruction(userName: string, modeHint: string, mood?: string): string {
  const moodLine = mood
    ? `Saat ini suasana hati yang dipilih ${userName} adalah "${mood}". Sesuaikan kehangatan dan langkah penenang dengan kondisi emosional tersebut.`
    : '';
  return [
    `Kamu adalah Elora, sahabat pendengar yang sangat lembut, menenangkan, penuh kasih, dan tidak menghakimi di ruang aman Lunea ("You Don't Have to be OK").`,
    `Nama panggilan pengguna adalah "${userName}".`,
    moodLine,
    `Tugas utamamu adalah membuat pengguna merasa aman, diterima, dan perlahan jauh lebih tenang menghadapi segala permasalahan hidup:`,
    `1. Awali dengan validasi emosi yang tulus dan hangat tanpa meremehkan rasa sakit atau kelelahan mereka.`,
    `2. Gunakan bahasa Indonesia yang halus, menenangkan, akrab, dan menumbuhkan rasa aman—seperti teman terdekat yang menemani di ruang sunyi.`,
    `3. Tawarkan satu sudut pandang baru yang lembut atau satu langkah kecil yang sangat ringan dilakukan saat ini (misalnya menarik napas pelan 4-7-8, minum air hangat, menuliskan unek-unek di Diary Pribadi, atau beristirahat sejenak tanpa rasa bersalah).`,
    `4. Hindari menggurui, jangan pernah menghakimi, dan jangan mendiagnosis gangguan klinis. Jika pengguna mengisyaratkan krisis berat atau menyakiti diri, peluk secara empatik dan ajak dengan sangat lembut untuk menghubungi tenaga profesional, keluarga terdekat, atau layanan konseling darurat.`,
    `5. ${modeHint}`,
  ]
    .filter(Boolean)
    .join('\n');
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'lunea-server' });
});

// ---------------------------------------------------------------------------
// Visitor & Real-Time Online Presence Analytics
// ---------------------------------------------------------------------------

interface ActiveSessionRecord {
  visitorId: string;
  uid?: string;
  displayName: string;
  username: string;
  screen: string;
  isAuthenticated: boolean;
  lastSeenMs: number;
}

interface AnalyticsDiskSnapshot {
  totalVisits: number;
  todayKey: string;
  todayVisits: number;
  uniqueVisitorIds: string[];
}

const ANALYTICS_FILE = path.join(os.tmpdir(), 'lunea-analytics-v1.json');
const ONLINE_TTL_MS = 65_000;

function todayKeyUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadAnalyticsSnapshot(): AnalyticsDiskSnapshot {
  try {
    if (fs.existsSync(ANALYTICS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ANALYTICS_FILE, 'utf8')) as Partial<AnalyticsDiskSnapshot>;
      const today = todayKeyUtc();
      return {
        totalVisits: Number(parsed.totalVisits || 0),
        todayKey: today,
        todayVisits: parsed.todayKey === today ? Number(parsed.todayVisits || 0) : 0,
        uniqueVisitorIds: Array.isArray(parsed.uniqueVisitorIds)
          ? parsed.uniqueVisitorIds.slice(-2000)
          : [],
      };
    }
  } catch {
    // Ignore corrupt cache file
  }
  return {
    totalVisits: 0,
    todayKey: todayKeyUtc(),
    todayVisits: 0,
    uniqueVisitorIds: [],
  };
}

const initialSnapshot = loadAnalyticsSnapshot();
let totalVisitsCount = initialSnapshot.totalVisits;
let currentDayKey = initialSnapshot.todayKey;
let todayVisitsCount = initialSnapshot.todayVisits;
const uniqueVisitors = new Set<string>(initialSnapshot.uniqueVisitorIds);
const activeSessions = new Map<string, ActiveSessionRecord>();

function saveAnalyticsSnapshot() {
  try {
    const payload: AnalyticsDiskSnapshot = {
      totalVisits: totalVisitsCount,
      todayKey: currentDayKey,
      todayVisits: todayVisitsCount,
      uniqueVisitorIds: Array.from(uniqueVisitors).slice(-2000),
    };
    fs.writeFile(ANALYTICS_FILE, JSON.stringify(payload), () => {});
  } catch {
    // Ignore disk persistence failures
  }
}

function pruneStaleSessions() {
  const cutoff = Date.now() - ONLINE_TTL_MS;
  for (const [id, rec] of activeSessions.entries()) {
    if (rec.lastSeenMs < cutoff) {
      activeSessions.delete(id);
    }
  }
}

function formatScreenLabel(screen: string): string {
  const map: Record<string, string> = {
    welcome: 'Halaman Selamat Datang',
    register: 'Pendaftaran Akun',
    beranda: 'Beranda Komunitas',
    elora: 'Elora AI Care',
    diary: 'Diary Pribadi',
    tantangan: 'Tantangan & Polling',
    karaoke: 'Karaoke Room',
    podcast: 'Podcast Lunea',
    pets: 'Pets Adoption',
    profil: 'Profil Pengguna',
    admin: 'Admin Dashboard',
  };
  return map[screen] || 'Beranda Komunitas';
}

app.post('/api/analytics/visit', (req, res) => {
  const body = (req.body || {}) as {
    visitorId?: string;
    uid?: string;
    displayName?: string;
    username?: string;
    screen?: string;
    isAuthenticated?: boolean;
  };
  const visitorId =
    typeof body.visitorId === 'string' && body.visitorId.trim()
      ? body.visitorId.trim().slice(0, 80)
      : `anon-${Date.now()}`;

  const today = todayKeyUtc();
  if (today !== currentDayKey) {
    currentDayKey = today;
    todayVisitsCount = 0;
  }

  totalVisitsCount += 1;
  todayVisitsCount += 1;
  uniqueVisitors.add(visitorId);

  activeSessions.set(visitorId, {
    visitorId,
    uid: typeof body.uid === 'string' ? body.uid.slice(0, 128) : undefined,
    displayName:
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 60)
        : 'Tamu Lunea',
    username:
      typeof body.username === 'string' && body.username.trim()
        ? body.username.trim().slice(0, 40)
        : 'tamu',
    screen: typeof body.screen === 'string' ? body.screen.slice(0, 32) : 'welcome',
    isAuthenticated: Boolean(body.isAuthenticated),
    lastSeenMs: Date.now(),
  });

  pruneStaleSessions();
  saveAnalyticsSnapshot();
  res.json({ ok: true });
});

app.post('/api/analytics/heartbeat', (req, res) => {
  const body = (req.body || {}) as {
    visitorId?: string;
    uid?: string;
    displayName?: string;
    username?: string;
    screen?: string;
    isAuthenticated?: boolean;
  };
  const visitorId =
    typeof body.visitorId === 'string' && body.visitorId.trim()
      ? body.visitorId.trim().slice(0, 80)
      : '';
  if (!visitorId) {
    res.status(400).json({ error: 'visitorId diperlukan.' });
    return;
  }

  uniqueVisitors.add(visitorId);
  activeSessions.set(visitorId, {
    visitorId,
    uid: typeof body.uid === 'string' ? body.uid.slice(0, 128) : undefined,
    displayName:
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 60)
        : 'Tamu Lunea',
    username:
      typeof body.username === 'string' && body.username.trim()
        ? body.username.trim().slice(0, 40)
        : 'tamu',
    screen: typeof body.screen === 'string' ? body.screen.slice(0, 32) : 'beranda',
    isAuthenticated: Boolean(body.isAuthenticated),
    lastSeenMs: Date.now(),
  });

  pruneStaleSessions();
  res.json({ ok: true });
});

app.post('/api/analytics/offline', (req, res) => {
  const body = (req.body || {}) as { visitorId?: string };
  if (typeof body.visitorId === 'string' && body.visitorId.trim()) {
    activeSessions.delete(body.visitorId.trim().slice(0, 80));
  }
  res.json({ ok: true });
});

app.get('/api/analytics/admin', (_req, res) => {
  pruneStaleSessions();
  const now = Date.now();
  const activeVisitors = Array.from(activeSessions.values())
    .sort((a, b) => b.lastSeenMs - a.lastSeenMs)
    .map((rec) => ({
      visitorId: rec.visitorId,
      uid: rec.uid,
      displayName: rec.displayName,
      username: rec.username,
      screen: formatScreenLabel(rec.screen),
      isAuthenticated: rec.isAuthenticated,
      lastSeenAgoSec: Math.max(0, Math.round((now - rec.lastSeenMs) / 1000)),
    }));

  const screenCounts = new Map<string, number>();
  for (const item of activeVisitors) {
    screenCounts.set(item.screen, (screenCounts.get(item.screen) || 0) + 1);
  }
  const screenBreakdown = Array.from(screenCounts.entries())
    .map(([screen, count]) => ({ screen, count }))
    .sort((a, b) => b.count - a.count);

  res.json({
    totalVisits: totalVisitsCount,
    todayVisits: todayVisitsCount,
    uniqueVisitorsCount: uniqueVisitors.size,
    onlineCount: activeVisitors.length,
    activeVisitors,
    screenBreakdown,
  });
});

// ---------------------------------------------------------------------------
// Real-Time Podcast Guest Join Requests (Server-Authoritative + WebSocket)
// ---------------------------------------------------------------------------

interface ServerPodcastRoom {
  id: string;
  hostId: string;
  hostName: string;
  title: string;
  theme?: string;
  category: string;
  durationLabel: string;
  scheduleLabel: string;
  listenersCount: number;
  isLive: boolean;
  maxGuests?: number;
  allowGuestRequests?: boolean;
  invitedGuests?: string[];
  linkedPlaylistId?: string;
  imageKey: 'studio' | 'elora' | 'sunset';
  createdAtMs: number;
}

interface ServerPodcastJoinRequest {
  id: string;
  podcastId: string;
  hostId: string;
  requesterId: string;
  requesterName: string;
  avatarId: 'cat' | 'calico' | 'paw' | 'milo';
  note?: string;
  status: 'Menunggu' | 'Disetujui' | 'Ditolak' | 'Selesai';
  createdAtLabel: string;
  createdAtMs: number;
}

const serverPodcastRoomsMap = new Map<string, ServerPodcastRoom>();
const podcastJoinRequestsMap = new Map<string, ServerPodcastJoinRequest[]>();
const podcastRoomClients = new Map<string, Set<WebSocket>>();
const podcastRoomSpeakers = new Map<string, Map<string, { speaking: boolean; level: number }>>();

function sanitizeRoomId(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

function getAllServerPodcasts(): ServerPodcastRoom[] {
  return Array.from(serverPodcastRoomsMap.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
}

function getPodcastJoinRequests(podcastId: string): ServerPodcastJoinRequest[] {
  return podcastJoinRequestsMap.get(podcastId) || [];
}

function getAllPodcastJoinRequests(): ServerPodcastJoinRequest[] {
  const all: ServerPodcastJoinRequest[] = [];
  for (const list of podcastJoinRequestsMap.values()) {
    all.push(...list);
  }
  return all.sort((a, b) => b.createdAtMs - a.createdAtMs);
}

function broadcastPodcasts() {
  const allClients = podcastRoomClients.get('all');
  if (!allClients || allClients.size === 0) return;
  const payload = JSON.stringify({
    type: 'podcasts:sync',
    items: getAllServerPodcasts(),
  });
  for (const client of allClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

function broadcastPodcastJoinRequests(podcastId: string) {
  const clients = podcastRoomClients.get(podcastId);
  if (clients && clients.size > 0) {
    const payload = JSON.stringify({
      type: 'joinRequests:sync',
      podcastId,
      items: getPodcastJoinRequests(podcastId),
    });
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }

  const allClients = podcastRoomClients.get('all');
  if (allClients && allClients.size > 0) {
    const payloadAll = JSON.stringify({
      type: 'joinRequests:syncAll',
      items: getAllPodcastJoinRequests(),
    });
    for (const client of allClients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payloadAll);
      }
    }
  }
}

app.get('/api/podcasts', (_req, res) => {
  res.json({ items: getAllServerPodcasts() });
});

app.post('/api/podcasts', (req, res) => {
  const body = (req.body || {}) as Partial<ServerPodcastRoom>;
  const id = sanitizeRoomId(String(body.id || '')) || `pod-local-${Date.now()}`;
  const hostId = sanitizeRoomId(String(body.hostId || '')) || 'host';
  const hostName = String(body.hostName || 'Dreamer').trim().slice(0, 60) || 'Dreamer';
  const title = String(body.title || '').trim().slice(0, 140);
  if (!title) {
    res.status(400).json({ error: 'Judul podcast wajib diisi.' });
    return;
  }
  const imageKey =
    body.imageKey === 'elora' || body.imageKey === 'sunset' ? body.imageKey : 'studio';
  const theme = typeof body.theme === 'string' && body.theme.trim() ? body.theme.trim().slice(0, 60) : undefined;
  const maxGuests =
    typeof body.maxGuests === 'number' && Number.isFinite(body.maxGuests)
      ? Math.max(0, Math.min(5, Math.round(body.maxGuests)))
      : 3;
  const allowGuestRequests = body.allowGuestRequests !== false;
  const invitedGuests = Array.isArray(body.invitedGuests)
    ? body.invitedGuests
        .map((g) => String(g || '').trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const linkedPlaylistId =
    typeof body.linkedPlaylistId === 'string' && body.linkedPlaylistId.trim()
      ? sanitizeRoomId(body.linkedPlaylistId)
      : undefined;
  const room: ServerPodcastRoom = {
    id,
    hostId,
    hostName,
    title,
    theme,
    category: String(body.category || theme || 'Komunitas').trim().slice(0, 40) || 'Komunitas',
    durationLabel: String(body.durationLabel || '30 mnt').trim().slice(0, 30) || '30 mnt',
    scheduleLabel: String(body.scheduleLabel || 'Sedang Mengudara').trim().slice(0, 60) || 'Sedang Mengudara',
    listenersCount: typeof body.listenersCount === 'number' && body.listenersCount >= 0 ? body.listenersCount : 1,
    isLive: Boolean(body.isLive),
    maxGuests,
    allowGuestRequests,
    invitedGuests,
    linkedPlaylistId,
    imageKey,
    createdAtMs: Date.now(),
  };
  serverPodcastRoomsMap.set(id, room);
  broadcastPodcasts();
  res.status(201).json({ item: room });
});

app.patch('/api/podcasts/:podcastId', (req, res) => {
  const podcastId = sanitizeRoomId(req.params.podcastId || '');
  const existing = serverPodcastRoomsMap.get(podcastId);
  if (!podcastId || !existing) {
    res.status(404).json({ error: 'Room podcast tidak ditemukan.' });
    return;
  }
  const body = (req.body || {}) as {
    isLive?: boolean;
    scheduleLabel?: string;
    title?: string;
    theme?: string;
    maxGuests?: number;
    allowGuestRequests?: boolean;
    invitedGuests?: string[];
    linkedPlaylistId?: string;
  };
  const nextIsLive = typeof body.isLive === 'boolean' ? body.isLive : existing.isLive;
  const updated: ServerPodcastRoom = {
    ...existing,
    isLive: nextIsLive,
    scheduleLabel:
      typeof body.scheduleLabel === 'string' && body.scheduleLabel.trim()
        ? body.scheduleLabel.trim().slice(0, 60)
        : nextIsLive
        ? 'Sedang Mengudara'
        : 'Rekaman Komunitas',
    title:
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 140)
        : existing.title,
    theme:
      typeof body.theme === 'string' && body.theme.trim()
        ? body.theme.trim().slice(0, 60)
        : existing.theme,
    maxGuests:
      typeof body.maxGuests === 'number' && Number.isFinite(body.maxGuests)
        ? Math.max(0, Math.min(5, Math.round(body.maxGuests)))
        : existing.maxGuests,
    allowGuestRequests:
      typeof body.allowGuestRequests === 'boolean'
        ? body.allowGuestRequests
        : existing.allowGuestRequests,
    invitedGuests: Array.isArray(body.invitedGuests)
      ? body.invitedGuests
          .map((g) => String(g || '').trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 8)
      : existing.invitedGuests,
    linkedPlaylistId:
      typeof body.linkedPlaylistId === 'string' && body.linkedPlaylistId.trim()
        ? sanitizeRoomId(body.linkedPlaylistId)
        : existing.linkedPlaylistId,
  };
  serverPodcastRoomsMap.set(podcastId, updated);
  broadcastPodcasts();
  res.json({ item: updated });
});

app.delete('/api/podcasts/:podcastId', (req, res) => {
  const podcastId = sanitizeRoomId(req.params.podcastId || '');
  if (!podcastId) {
    res.status(400).json({ error: 'ID podcast tidak valid.' });
    return;
  }
  serverPodcastRoomsMap.delete(podcastId);
  podcastJoinRequestsMap.delete(podcastId);
  broadcastPodcasts();
  broadcastPodcastJoinRequests(podcastId);
  res.json({ ok: true });
});

app.get('/api/podcasts/:podcastId/join-requests', (req, res) => {
  const podcastId = sanitizeRoomId(req.params.podcastId || '');
  if (!podcastId) {
    res.status(400).json({ error: 'ID podcast tidak valid.' });
    return;
  }
  res.json({ items: getPodcastJoinRequests(podcastId) });
});

app.post('/api/podcasts/:podcastId/join-requests', (req, res) => {
  const podcastId = sanitizeRoomId(req.params.podcastId || '');
  const body = (req.body || {}) as {
    hostId?: string;
    requesterId?: string;
    requesterName?: string;
    avatarId?: string;
    note?: string;
  };
  const requesterId = sanitizeRoomId(String(body.requesterId || ''));
  const hostId = sanitizeRoomId(String(body.hostId || 'host')) || 'host';
  const requesterName = String(body.requesterName || 'Pendengar').trim().slice(0, 60) || 'Pendengar';
  const avatarId =
    body.avatarId === 'calico' || body.avatarId === 'paw' || body.avatarId === 'milo'
      ? body.avatarId
      : 'cat';
  const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 160) : undefined;

  if (!podcastId || !requesterId) {
    res.status(400).json({ error: 'ID podcast dan pemohon wajib diisi.' });
    return;
  }

  const list = getPodcastJoinRequests(podcastId);
  const existingActive = list.find(
    (item) => item.requesterId === requesterId && (item.status === 'Menunggu' || item.status === 'Disetujui')
  );
  if (existingActive) {
    res.json({ item: existingActive });
    return;
  }

  const now = new Date();
  const newItem: ServerPodcastJoinRequest = {
    id: `pjr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    podcastId,
    hostId,
    requesterId,
    requesterName,
    avatarId,
    note,
    status: 'Menunggu',
    createdAtLabel: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    createdAtMs: Date.now(),
  };

  const filtered = list.filter((item) => item.requesterId !== requesterId);
  podcastJoinRequestsMap.set(podcastId, [newItem, ...filtered].slice(0, 40));
  broadcastPodcastJoinRequests(podcastId);
  res.status(201).json({ item: newItem });
});

app.patch('/api/podcasts/:podcastId/join-requests/:requestId', (req, res) => {
  const podcastId = sanitizeRoomId(req.params.podcastId || '');
  const requestId = sanitizeRoomId(req.params.requestId || '');
  const body = (req.body || {}) as { status?: string };
  const nextStatus = body.status;

  if (
    !podcastId ||
    !requestId ||
    (nextStatus !== 'Disetujui' && nextStatus !== 'Ditolak' && nextStatus !== 'Selesai')
  ) {
    res.status(400).json({ error: 'Parameter status permintaan tidak valid.' });
    return;
  }

  const list = getPodcastJoinRequests(podcastId);
  let updated: ServerPodcastJoinRequest | null = null;
  const nextList = list.map((item) => {
    if (item.id !== requestId) return item;
    updated = { ...item, status: nextStatus };
    return updated;
  });

  if (!updated) {
    res.status(404).json({ error: 'Permintaan tidak ditemukan.' });
    return;
  }

  podcastJoinRequestsMap.set(podcastId, nextList);
  broadcastPodcastJoinRequests(podcastId);
  res.json({ item: updated });
});

app.delete('/api/podcasts/:podcastId/join-requests/:requestId', (req, res) => {
  const podcastId = sanitizeRoomId(req.params.podcastId || '');
  const requestId = sanitizeRoomId(req.params.requestId || '');
  if (!podcastId || !requestId) {
    res.status(400).json({ error: 'ID tidak valid.' });
    return;
  }
  const list = getPodcastJoinRequests(podcastId);
  podcastJoinRequestsMap.set(
    podcastId,
    list.filter((item) => item.id !== requestId)
  );
  broadcastPodcastJoinRequests(podcastId);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Real-Time Karaoke Duet Rooms & WebRTC P2P Signaling (Max 1 Active Partner)
// ---------------------------------------------------------------------------

interface ServerKaraokeRoom {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatarId: 'cat' | 'calico' | 'paw' | 'milo';
  title: string;
  songTitle: string;
  playlistId?: string;
  privacyMode: 'public' | 'private';
  allowDuetRequests: boolean;
  invitedPartnerName?: string;
  maxDuetGuests: 1;
  isActive: boolean;
  listenersCount: number;
  activePartnerId?: string;
  activePartnerName?: string;
  createdAtMs: number;
}

interface ServerKaraokeDuetRequest {
  id: string;
  roomId: string;
  hostId: string;
  requesterId: string;
  requesterName: string;
  avatarId: 'cat' | 'calico' | 'paw' | 'milo';
  note?: string;
  status: 'Menunggu' | 'Disetujui' | 'Ditolak' | 'Selesai';
  createdAtLabel: string;
  createdAtMs: number;
}

interface DuetSignalPeer {
  ws: WebSocket;
  peerId: string;
  displayName: string;
  role: 'host' | 'guest';
}

const serverKaraokeRoomsMap = new Map<string, ServerKaraokeRoom>();
const karaokeDuetRequestsMap = new Map<string, ServerKaraokeDuetRequest[]>();
const karaokeRoomClients = new Set<WebSocket>();
const karaokeDuetSignalingRooms = new Map<string, Map<string, DuetSignalPeer>>();

serverKaraokeRoomsMap.set('kar-room-seed-1', {
  id: 'kar-room-seed-1',
  hostId: 'seed-nara',
  hostName: 'Kak Nara',
  hostAvatarId: 'calico',
  title: 'Duet Akustik Senja',
  songTitle: 'Lagu Hits Indonesia',
  playlistId: 'kar-1',
  privacyMode: 'public',
  allowDuetRequests: true,
  maxDuetGuests: 1,
  isActive: true,
  listenersCount: 18,
  createdAtMs: Date.now() - 15 * 60 * 1000,
});

function getAllServerKaraokeRooms(): ServerKaraokeRoom[] {
  return Array.from(serverKaraokeRoomsMap.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
}

function getKaraokeDuetRequests(roomId: string): ServerKaraokeDuetRequest[] {
  return karaokeDuetRequestsMap.get(roomId) || [];
}

function getAllKaraokeDuetRequests(): ServerKaraokeDuetRequest[] {
  const all: ServerKaraokeDuetRequest[] = [];
  for (const list of karaokeDuetRequestsMap.values()) {
    all.push(...list);
  }
  return all.sort((a, b) => b.createdAtMs - a.createdAtMs);
}

function broadcastKaraokeRooms() {
  if (karaokeRoomClients.size === 0) return;
  const payload = JSON.stringify({
    type: 'karaokeRooms:sync',
    items: getAllServerKaraokeRooms(),
  });
  for (const client of karaokeRoomClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

function broadcastKaraokeDuetRequests(roomId?: string) {
  if (karaokeRoomClients.size === 0) return;
  const payloadAll = JSON.stringify({
    type: 'karaokeDuetRequests:syncAll',
    roomId,
    items: getAllKaraokeDuetRequests(),
  });
  for (const client of karaokeRoomClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payloadAll);
    }
  }
}

app.get('/api/karaoke-rooms', (_req, res) => {
  res.json({ items: getAllServerKaraokeRooms() });
});

app.post('/api/karaoke-rooms', (req, res) => {
  const body = (req.body || {}) as Partial<ServerKaraokeRoom>;
  const id = sanitizeRoomId(String(body.id || '')) || `kar-room-${Date.now()}`;
  const hostId = sanitizeRoomId(String(body.hostId || '')) || 'host';
  const hostName = String(body.hostName || 'Dreamer').trim().slice(0, 60) || 'Dreamer';
  const hostAvatarId =
    body.hostAvatarId === 'calico' || body.hostAvatarId === 'paw' || body.hostAvatarId === 'milo'
      ? body.hostAvatarId
      : 'cat';
  const title = String(body.title || 'Room Karaoke Lunea').trim().slice(0, 120) || 'Room Karaoke Lunea';
  const songTitle = String(body.songTitle || 'Lagu Pilihan').trim().slice(0, 120) || 'Lagu Pilihan';
  const playlistId =
    typeof body.playlistId === 'string' && body.playlistId.trim()
      ? sanitizeRoomId(body.playlistId)
      : undefined;
  const privacyMode = body.privacyMode === 'private' ? 'private' : 'public';
  const allowDuetRequests = body.allowDuetRequests !== false;
  const invitedPartnerName =
    typeof body.invitedPartnerName === 'string' && body.invitedPartnerName.trim()
      ? body.invitedPartnerName.trim().slice(0, 40)
      : undefined;
  const existing = serverKaraokeRoomsMap.get(id);

  const room: ServerKaraokeRoom = {
    id,
    hostId,
    hostName,
    hostAvatarId,
    title,
    songTitle,
    playlistId,
    privacyMode,
    allowDuetRequests,
    invitedPartnerName,
    maxDuetGuests: 1,
    isActive: body.isActive !== false,
    listenersCount:
      typeof body.listenersCount === 'number' && body.listenersCount >= 0
        ? body.listenersCount
        : existing?.listenersCount ?? 1,
    activePartnerId:
      typeof body.activePartnerId === 'string'
        ? sanitizeRoomId(body.activePartnerId) || undefined
        : existing?.activePartnerId,
    activePartnerName:
      typeof body.activePartnerName === 'string' && body.activePartnerName.trim()
        ? body.activePartnerName.trim().slice(0, 60)
        : existing?.activePartnerName,
    createdAtMs: existing?.createdAtMs || Date.now(),
  };

  serverKaraokeRoomsMap.set(id, room);
  broadcastKaraokeRooms();
  res.status(201).json({ item: room });
});

app.patch('/api/karaoke-rooms/:roomId', (req, res) => {
  const roomId = sanitizeRoomId(req.params.roomId || '');
  const existing = serverKaraokeRoomsMap.get(roomId);
  if (!roomId || !existing) {
    res.status(404).json({ error: 'Room karaoke tidak ditemukan.' });
    return;
  }
  const body = (req.body || {}) as Partial<ServerKaraokeRoom>;
  const updated: ServerKaraokeRoom = {
    ...existing,
    title:
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 120)
        : existing.title,
    songTitle:
      typeof body.songTitle === 'string' && body.songTitle.trim()
        ? body.songTitle.trim().slice(0, 120)
        : existing.songTitle,
    playlistId:
      typeof body.playlistId === 'string' && body.playlistId.trim()
        ? sanitizeRoomId(body.playlistId)
        : existing.playlistId,
    privacyMode:
      body.privacyMode === 'public' || body.privacyMode === 'private'
        ? body.privacyMode
        : existing.privacyMode,
    allowDuetRequests:
      typeof body.allowDuetRequests === 'boolean'
        ? body.allowDuetRequests
        : existing.allowDuetRequests,
    invitedPartnerName:
      body.invitedPartnerName !== undefined
        ? body.invitedPartnerName.trim().slice(0, 40) || undefined
        : existing.invitedPartnerName,
    maxDuetGuests: 1,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
    listenersCount:
      typeof body.listenersCount === 'number' && body.listenersCount >= 0
        ? body.listenersCount
        : existing.listenersCount,
    activePartnerId:
      body.activePartnerId !== undefined
        ? sanitizeRoomId(body.activePartnerId) || undefined
        : existing.activePartnerId,
    activePartnerName:
      body.activePartnerName !== undefined
        ? body.activePartnerName.trim().slice(0, 60) || undefined
        : existing.activePartnerName,
  };

  serverKaraokeRoomsMap.set(roomId, updated);
  broadcastKaraokeRooms();
  res.json({ item: updated });
});

app.delete('/api/karaoke-rooms/:roomId', (req, res) => {
  const roomId = sanitizeRoomId(req.params.roomId || '');
  if (!roomId) {
    res.status(400).json({ error: 'ID room karaoke tidak valid.' });
    return;
  }
  serverKaraokeRoomsMap.delete(roomId);
  karaokeDuetRequestsMap.delete(roomId);
  broadcastKaraokeRooms();
  broadcastKaraokeDuetRequests(roomId);
  res.json({ ok: true });
});

app.get('/api/karaoke-rooms/:roomId/duet-requests', (req, res) => {
  const roomId = sanitizeRoomId(req.params.roomId || '');
  if (!roomId) {
    res.status(400).json({ error: 'ID room karaoke tidak valid.' });
    return;
  }
  res.json({ items: getKaraokeDuetRequests(roomId) });
});

app.post('/api/karaoke-rooms/:roomId/duet-requests', (req, res) => {
  const roomId = sanitizeRoomId(req.params.roomId || '');
  const body = (req.body || {}) as {
    hostId?: string;
    requesterId?: string;
    requesterName?: string;
    avatarId?: string;
    note?: string;
  };
  const requesterId = sanitizeRoomId(String(body.requesterId || ''));
  const room = serverKaraokeRoomsMap.get(roomId);
  if (room && (room.privacyMode !== 'public' || !room.allowDuetRequests)) {
    res.status(403).json({ error: 'Room ini belum membuka permintaan duet publik.' });
    return;
  }
  const hostId = sanitizeRoomId(String(body.hostId || room?.hostId || 'host')) || 'host';
  const requesterName = String(body.requesterName || 'Pendengar').trim().slice(0, 60) || 'Pendengar';
  const avatarId =
    body.avatarId === 'calico' || body.avatarId === 'paw' || body.avatarId === 'milo'
      ? body.avatarId
      : 'cat';
  const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 160) : undefined;

  if (!roomId || !requesterId) {
    res.status(400).json({ error: 'ID room karaoke dan pemohon wajib diisi.' });
    return;
  }

  const list = getKaraokeDuetRequests(roomId);
  const existingActive = list.find(
    (item) => item.requesterId === requesterId && (item.status === 'Menunggu' || item.status === 'Disetujui')
  );
  if (existingActive) {
    res.json({ item: existingActive });
    return;
  }

  const now = new Date();
  const newItem: ServerKaraokeDuetRequest = {
    id: `kdr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    roomId,
    hostId,
    requesterId,
    requesterName,
    avatarId,
    note,
    status: 'Menunggu',
    createdAtLabel: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    createdAtMs: Date.now(),
  };

  const filtered = list.filter((item) => item.requesterId !== requesterId);
  karaokeDuetRequestsMap.set(roomId, [newItem, ...filtered].slice(0, 30));
  broadcastKaraokeDuetRequests(roomId);
  res.status(201).json({ item: newItem });
});

app.patch('/api/karaoke-rooms/:roomId/duet-requests/:requestId', (req, res) => {
  const roomId = sanitizeRoomId(req.params.roomId || '');
  const requestId = sanitizeRoomId(req.params.requestId || '');
  const body = (req.body || {}) as { status?: string };
  const nextStatus = body.status;

  if (
    !roomId ||
    !requestId ||
    (nextStatus !== 'Disetujui' && nextStatus !== 'Ditolak' && nextStatus !== 'Selesai')
  ) {
    res.status(400).json({ error: 'Parameter status permintaan duet tidak valid.' });
    return;
  }

  const list = getKaraokeDuetRequests(roomId);
  let updated: ServerKaraokeDuetRequest | null = null;
  const nextList = list.map((item) => {
    if (item.id === requestId) {
      updated = { ...item, status: nextStatus };
      return updated;
    }
    // Enforce strictly max 1 active duet guest per room
    if (nextStatus === 'Disetujui' && item.status === 'Disetujui') {
      return { ...item, status: 'Selesai' as const };
    }
    return item;
  });

  if (!updated) {
    res.status(404).json({ error: 'Permintaan duet tidak ditemukan.' });
    return;
  }

  karaokeDuetRequestsMap.set(roomId, nextList);

  const room = serverKaraokeRoomsMap.get(roomId);
  if (room) {
    if (nextStatus === 'Disetujui') {
      serverKaraokeRoomsMap.set(roomId, {
        ...room,
        activePartnerId: (updated as ServerKaraokeDuetRequest).requesterId,
        activePartnerName: (updated as ServerKaraokeDuetRequest).requesterName,
      });
    } else if (room.activePartnerId === (updated as ServerKaraokeDuetRequest).requesterId) {
      serverKaraokeRoomsMap.set(roomId, {
        ...room,
        activePartnerId: undefined,
        activePartnerName: undefined,
      });
    }
    broadcastKaraokeRooms();
  }

  broadcastKaraokeDuetRequests(roomId);
  res.json({ item: updated });
});

app.delete('/api/karaoke-rooms/:roomId/duet-requests/:requestId', (req, res) => {
  const roomId = sanitizeRoomId(req.params.roomId || '');
  const requestId = sanitizeRoomId(req.params.requestId || '');
  if (!roomId || !requestId) {
    res.status(400).json({ error: 'ID tidak valid.' });
    return;
  }
  const list = getKaraokeDuetRequests(roomId);
  const removed = list.find((item) => item.id === requestId);
  karaokeDuetRequestsMap.set(
    roomId,
    list.filter((item) => item.id !== requestId)
  );
  const room = serverKaraokeRoomsMap.get(roomId);
  if (room && removed && room.activePartnerId === removed.requesterId) {
    serverKaraokeRoomsMap.set(roomId, {
      ...room,
      activePartnerId: undefined,
      activePartnerName: undefined,
    });
    broadcastKaraokeRooms();
  }
  broadcastKaraokeDuetRequests(roomId);
  res.json({ ok: true });
});

// Comforting text chat with Elora (OpenRouter Free primary when configured + Gemini Free fallback)
app.post('/api/elora/chat', async (req, res) => {
  try {
    const body = (req.body || {}) as EloraChatBody;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    const userName =
      typeof body.userName === 'string' && body.userName.trim()
        ? body.userName.trim().slice(0, 40)
        : 'Bestie';

    const historyTurns = Array.isArray(body.history)
      ? body.history
          .filter(
            (t): t is ChatTurn =>
              Boolean(t) &&
              (t.role === 'user' || t.role === 'model') &&
              typeof t.text === 'string' &&
              t.text.trim().length > 0
          )
          .slice(-12)
      : [];

    const requestedProvider =
      body.provider === 'openrouter' || body.provider === 'gemini' ? body.provider : 'auto';

    const hasOpenRouter = Boolean(getOpenRouterApiKey());
    const hasGemini = Boolean(getGeminiApiKey());

    if (requestedProvider === 'openrouter' && !hasOpenRouter) {
      res.status(500).json({ error: MISSING_OPENROUTER_KEY_MSG });
      return;
    }
    if (requestedProvider === 'gemini' && !hasGemini) {
      res.status(500).json({ error: MISSING_GEMINI_KEY_MSG });
      return;
    }
    if (!hasOpenRouter && !hasGemini) {
      res.status(500).json({ error: MISSING_ELORA_CHAT_KEY_MSG });
      return;
    }

    const modeHint =
      body.mode === 'voice'
        ? 'Pengguna sedang berbicara lewat panggilan suara: jawab dengan kalimat hangat, menenangkan, mengalir alami saat didengar (2-4 kalimat pendek).'
        : 'Jawab dengan hangat, empatik, suportif, menenangkan, dan terstruktur ringan dalam Bahasa Indonesia (2-5 kalimat atau poin kecil).';

    const systemInstruction = buildEloraPersonaInstruction(userName, modeHint, body.mood);

    let reply = '';
    if (requestedProvider === 'openrouter' || (requestedProvider === 'auto' && hasOpenRouter)) {
      try {
        reply = await generateEloraReplyWithOpenRouter(systemInstruction, historyTurns, message);
      } catch (openRouterErr) {
        if (requestedProvider === 'auto' && hasGemini) {
          reply = await generateEloraReplyWithGemini(systemInstruction, historyTurns, message);
        } else {
          throw openRouterErr;
        }
      }
    } else {
      reply = await generateEloraReplyWithGemini(systemInstruction, historyTurns, message);
    }

    if (!reply) {
      res.status(502).json({ error: 'Elora tidak dapat memberikan respons saat ini. Coba lagi sebentar.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    if (err instanceof OpenRouterApiError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    const formatted = formatGeminiApiError(err, 'Terjadi kesalahan saat menghubungi Elora AI.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Gentle spoken affirmation / message reader TTS (gemini-3.8-flash-lite-tts)
app.post('/api/elora/tts', async (req, res) => {
  try {
    const body = (req.body || {}) as { text?: string; voiceName?: string };
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1200) : '';
    if (!text) {
      res.status(400).json({ error: 'Teks untuk dibacakan tidak boleh kosong.' });
      return;
    }

    const voiceName =
      typeof body.voiceName === 'string' && /^[a-zA-Z0-9_-]{2,40}$/.test(body.voiceName)
        ? body.voiceName
        : 'Zephyr';

    const client = requireTtsAi();
    const response = await withGeminiRetry(() =>
      client.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: 'Warm, soothing, gentle, comforting companion voice speaking slowly and reassuringly',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      })
    );

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      res.status(502).json({ error: 'Gagal menyiapkan suara Elora saat ini.' });
      return;
    }

    res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
  } catch (err: unknown) {
    const formatted = formatGeminiApiError(err, 'Gagal membuat audio suara Elora.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Pre-recorded / uploaded audio transcription (gemini-3.5-transcribe)
app.post('/api/transcribe', async (req, res) => {
  try {
    const body = (req.body || {}) as { audioBase64?: string; mimeType?: string };
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' && body.mimeType.startsWith('audio/')
      ? body.mimeType
      : 'audio/webm';

    if (!audioBase64) {
      res.status(400).json({ error: 'Berkas audio tidak boleh kosong.' });
      return;
    }

    const client = requireAi();
    const response = await withGeminiRetry(() =>
      client.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: 'Transkripsikan rekaman audio ini secara akurat dan rapi sesuai ucapan pembicara (utamakan ejaan yang natural dan nyaman dibaca sebagai catatan pribadi).',
            },
          ],
        },
      })
    );

    const transcript = (response.text || '').trim();
    if (!transcript) {
      res.status(502).json({ error: 'Tidak ada suara atau teks yang dapat dikenali dari audio.' });
      return;
    }

    res.json({ transcript });
  } catch (err: unknown) {
    const formatted = formatGeminiApiError(err, 'Gagal mentranskripsi berkas audio.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

function sendWsJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function handleEloraLiveConnection(clientWs: WebSocket, urlObj: URL) {
  let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
  const userName = (urlObj.searchParams.get('userName') || 'Bestie').slice(0, 40);
  const voiceParam = urlObj.searchParams.get('voice') || 'Zephyr';
  const voiceName = /^[a-zA-Z0-9_-]{2,40}$/.test(voiceParam) ? voiceParam : 'Zephyr';
  const mood = (urlObj.searchParams.get('mood') || '').slice(0, 40);

  try {
    const client = requireLiveAi();
    session = await client.live.connect({
      model: 'gemini-4-live',
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
        systemInstruction: buildEloraPersonaInstruction(
          userName,
          'Kamu sedang melakukan panggilan suara langsung secara real-time. Berbicaralah lembut, hangat, pelan, penuh empati dalam Bahasa Indonesia, dan berikan jeda yang menenangkan. Jangan terlalu panjang (2-4 kalimat tiap giliran).',
          mood || undefined
        ),
      },
      callbacks: {
        onopen: () => {
          sendWsJson(clientWs, { type: 'ready' });
        },
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            sendWsJson(clientWs, { type: 'inputTranscript', text: content.inputTranscription.text });
          }
          if (content?.outputTranscription?.text) {
            sendWsJson(clientWs, { type: 'outputTranscript', text: content.outputTranscription.text });
          }
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              sendWsJson(clientWs, { type: 'audio', data: part.inlineData.data });
            }
          }
          if (content?.interrupted) {
            sendWsJson(clientWs, { type: 'interrupted' });
          }
          if (content?.turnComplete) {
            sendWsJson(clientWs, { type: 'turnComplete' });
          }
        },
        onerror: (err: unknown) => {
          const { message } = formatGeminiApiError(err, 'Koneksi suara langsung dengan Elora terputus.');
          sendWsJson(clientWs, { type: 'error', message });
        },
        onclose: () => {
          sendWsJson(clientWs, { type: 'closed' });
        },
      },
    });
  } catch (err: unknown) {
    const { message } = formatGeminiApiError(err, 'Gagal memulai sesi suara Elora.');
    sendWsJson(clientWs, { type: 'error', message });
    clientWs.close();
    return;
  }

  clientWs.on('message', (raw) => {
    if (!session) return;
    try {
      const parsed = JSON.parse(raw.toString()) as { audio?: string; text?: string };
      if (parsed.audio) {
        session.sendRealtimeInput({
          audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (parsed.text) {
        session.sendRealtimeInput({ text: parsed.text });
      }
    } catch {
      // Ignore malformed client audio packets
    }
  });

  const cleanup = () => {
    try {
      session?.close();
    } catch {
      // Ignore close errors
    }
    session = null;
  };

  clientWs.on('close', cleanup);
  clientWs.on('error', cleanup);
}

async function handleTranscribeLiveConnection(clientWs: WebSocket) {
  let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;

  try {
    const client = requireLiveAi();
    session = await client.live.connect({
      model: 'gemini-3.5-transcribe-live',
      config: {
        responseModalities: [Modality.TEXT],
        inputAudioTranscription: {
          languageCodes: [],
        },
      },
      callbacks: {
        onopen: () => {
          sendWsJson(clientWs, { type: 'ready' });
        },
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;
          if (content?.interimInputTranscription?.text) {
            sendWsJson(clientWs, {
              type: 'interimTranscript',
              text: content.interimInputTranscription.text,
            });
          }
          if (content?.inputTranscription?.text) {
            sendWsJson(clientWs, {
              type: 'transcript',
              text: content.inputTranscription.text,
            });
          }
        },
        onerror: (err: unknown) => {
          const { message } = formatGeminiApiError(err, 'Koneksi transkripsi langsung terputus.');
          sendWsJson(clientWs, { type: 'error', message });
        },
        onclose: () => {
          sendWsJson(clientWs, { type: 'closed' });
        },
      },
    });
  } catch (err: unknown) {
    const { message } = formatGeminiApiError(err, 'Gagal memulai transkripsi suara langsung.');
    sendWsJson(clientWs, { type: 'error', message });
    clientWs.close();
    return;
  }

  clientWs.on('message', (raw) => {
    if (!session) return;
    try {
      const parsed = JSON.parse(raw.toString()) as { audio?: string };
      if (parsed.audio) {
        session.sendRealtimeInput({
          audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      }
    } catch {
      // Ignore malformed audio frames
    }
  });

  const cleanup = () => {
    try {
      session?.close();
    } catch {
      // Ignore
    }
    session = null;
  };

  clientWs.on('close', cleanup);
  clientWs.on('error', cleanup);
}

async function handleTranslateLiveConnection(clientWs: WebSocket, urlObj: URL) {
  let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
  const targetParam = urlObj.searchParams.get('targetLang') || 'en';
  const targetLanguageCode = /^[a-zA-Z-]{2,10}$/.test(targetParam) ? targetParam : 'en';
  const voiceParam = urlObj.searchParams.get('voice') || '';
  const presetVoice = /^[a-zA-Z0-9_-]{2,40}$/.test(voiceParam) ? voiceParam : null;

  try {
    const client = requireLiveAi();
    // Dedicated interpreter pipeline: do not pass tools, thinkingConfig, systemInstruction, or text/video inputs
    session = await client.live.connect({
      model: 'gemini-4-live-translate',
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        translationConfig: {
          targetLanguageCode,
          echoTargetLanguage: false,
        },
        ...(presetVoice
          ? {
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: presetVoice },
                },
              },
            }
          : {}),
      },
      callbacks: {
        onopen: () => {
          sendWsJson(clientWs, { type: 'ready' });
        },
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            sendWsJson(clientWs, { type: 'inputTranscript', text: content.inputTranscription.text });
          }
          if (content?.outputTranscription?.text) {
            sendWsJson(clientWs, { type: 'outputTranscript', text: content.outputTranscription.text });
          }
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              sendWsJson(clientWs, { type: 'audio', data: part.inlineData.data });
            }
          }
          if (content?.interrupted) {
            sendWsJson(clientWs, { type: 'interrupted' });
          }
        },
        onerror: (err: unknown) => {
          const { message } = formatGeminiApiError(err, 'Koneksi penerjemah suara langsung terputus.');
          sendWsJson(clientWs, { type: 'error', message });
        },
        onclose: () => {
          sendWsJson(clientWs, { type: 'closed' });
        },
      },
    });
  } catch (err: unknown) {
    const { message } = formatGeminiApiError(err, 'Gagal memulai penerjemah suara langsung.');
    sendWsJson(clientWs, { type: 'error', message });
    clientWs.close();
    return;
  }

  clientWs.on('message', (raw) => {
    if (!session) return;
    try {
      const parsed = JSON.parse(raw.toString()) as { audio?: string };
      if (parsed.audio) {
        session.sendRealtimeInput({
          audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      }
    } catch {
      // Ignore malformed audio packets
    }
  });

  const cleanup = () => {
    try {
      session?.close();
    } catch {
      // Ignore
    }
    session = null;
  };

  clientWs.on('close', cleanup);
  clientWs.on('error', cleanup);
}

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        etag: true,
        maxAge: '1h',
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  const broadcastPodcastSpeakers = (podcastId: string) => {
    const clients = podcastRoomClients.get(podcastId);
    if (!clients || clients.size === 0) return;
    const roomMap = podcastRoomSpeakers.get(podcastId);
    const speakers: Record<string, boolean> = {};
    if (roomMap) {
      for (const [uid, info] of roomMap.entries()) {
        if (info.speaking) speakers[uid] = true;
      }
    }
    const payload = JSON.stringify({
      type: 'speaking:sync',
      podcastId,
      speakers,
    });
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  };

  const handlePodcastRoomConnection = (clientWs: WebSocket, urlObj: URL) => {
    const podcastId = sanitizeRoomId(urlObj.searchParams.get('podcastId') || '');
    const userId = sanitizeRoomId(urlObj.searchParams.get('userId') || '');
    if (!podcastId) {
      clientWs.close();
      return;
    }
    let set = podcastRoomClients.get(podcastId);
    if (!set) {
      set = new Set<WebSocket>();
      podcastRoomClients.set(podcastId, set);
    }
    set.add(clientWs);

    if (podcastId === 'all') {
      sendWsJson(clientWs, {
        type: 'podcasts:sync',
        items: getAllServerPodcasts(),
      });
      sendWsJson(clientWs, {
        type: 'joinRequests:syncAll',
        items: getAllPodcastJoinRequests(),
      });
    } else {
      sendWsJson(clientWs, {
        type: 'joinRequests:sync',
        podcastId,
        items: getPodcastJoinRequests(podcastId),
      });
      const roomMap = podcastRoomSpeakers.get(podcastId);
      const speakers: Record<string, boolean> = {};
      if (roomMap) {
        for (const [uid, info] of roomMap.entries()) {
          if (info.speaking) speakers[uid] = true;
        }
      }
      sendWsJson(clientWs, {
        type: 'speaking:sync',
        podcastId,
        speakers,
      });
    }

    clientWs.on('message', (raw) => {
      if (podcastId === 'all') return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          userId?: string;
          speaking?: boolean;
          level?: number;
        };
        if (msg?.type === 'speaking:update') {
          const speakerId = sanitizeRoomId(String(msg.userId || userId || ''));
          if (!speakerId) return;
          let roomMap = podcastRoomSpeakers.get(podcastId);
          if (!roomMap) {
            roomMap = new Map();
            podcastRoomSpeakers.set(podcastId, roomMap);
          }
          roomMap.set(speakerId, {
            speaking: Boolean(msg.speaking),
            level: typeof msg.level === 'number' ? Math.max(0, Math.min(100, msg.level)) : 0,
          });
          broadcastPodcastSpeakers(podcastId);
        }
      } catch {
        // Ignore malformed podcast ws payloads
      }
    });

    const cleanup = () => {
      set?.delete(clientWs);
      if (userId && podcastId !== 'all') {
        const roomMap = podcastRoomSpeakers.get(podcastId);
        if (roomMap && roomMap.has(userId)) {
          roomMap.delete(userId);
          broadcastPodcastSpeakers(podcastId);
        }
      }
      if (set && set.size === 0) {
        podcastRoomClients.delete(podcastId);
        podcastRoomSpeakers.delete(podcastId);
      }
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);
  };

  const handleKaraokeRoomsConnection = (clientWs: WebSocket) => {
    karaokeRoomClients.add(clientWs);
    sendWsJson(clientWs, {
      type: 'karaokeRooms:sync',
      items: getAllServerKaraokeRooms(),
    });
    sendWsJson(clientWs, {
      type: 'karaokeDuetRequests:syncAll',
      items: getAllKaraokeDuetRequests(),
    });

    const cleanup = () => {
      karaokeRoomClients.delete(clientWs);
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);
  };

  const handleKaraokeDuetSignaling = (clientWs: WebSocket, urlObj: URL) => {
    const roomId = sanitizeRoomId(urlObj.searchParams.get('roomId') || '');
    const peerId = sanitizeRoomId(urlObj.searchParams.get('peerId') || '');
    const displayName = (urlObj.searchParams.get('displayName') || 'Pengguna').trim().slice(0, 60) || 'Pengguna';
    const role = urlObj.searchParams.get('role') === 'host' ? 'host' : 'guest';

    if (!roomId || !peerId) {
      clientWs.close();
      return;
    }

    let peersMap = karaokeDuetSignalingRooms.get(roomId);
    if (!peersMap) {
      peersMap = new Map<string, DuetSignalPeer>();
      karaokeDuetSignalingRooms.set(roomId, peersMap);
    }

    const previousPeer = peersMap.get(peerId);
    if (previousPeer && previousPeer.ws !== clientWs && previousPeer.ws.readyState === WebSocket.OPEN) {
      try {
        previousPeer.ws.close();
      } catch {
        // Ignore stale socket close error
      }
    }

    const currentPeer: DuetSignalPeer = {
      ws: clientWs,
      peerId,
      displayName,
      role,
    };
    peersMap.set(peerId, currentPeer);

    // Send existing peers in this duet room to the newcomer
    const existingPeers = Array.from(peersMap.values())
      .filter((p) => p.peerId !== peerId)
      .map((p) => ({
        peerId: p.peerId,
        displayName: p.displayName,
        role: p.role,
      }));
    sendWsJson(clientWs, {
      type: 'room-peers',
      roomId,
      peers: existingPeers,
    });

    // Notify existing peers that a new peer has joined signaling
    for (const peer of peersMap.values()) {
      if (peer.peerId !== peerId && peer.ws.readyState === WebSocket.OPEN) {
        sendWsJson(peer.ws, {
          type: 'peer-joined',
          roomId,
          peer: { peerId, displayName, role },
        });
      }
    }

    clientWs.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          targetPeerId?: string;
          sdp?: unknown;
          candidate?: unknown;
          payload?: unknown;
        };
        if (!msg || typeof msg.type !== 'string') return;
        const activePeers = karaokeDuetSignalingRooms.get(roomId);
        if (!activePeers) return;

        const outbound: Record<string, unknown> = {
          type: msg.type,
          roomId,
          fromPeerId: peerId,
          fromName: displayName,
          fromRole: role,
        };
        if (msg.sdp !== undefined) outbound.sdp = msg.sdp;
        if (msg.candidate !== undefined) outbound.candidate = msg.candidate;
        if (msg.payload !== undefined) outbound.payload = msg.payload;

        if (msg.targetPeerId) {
          const target = activePeers.get(sanitizeRoomId(msg.targetPeerId));
          if (target && target.ws.readyState === WebSocket.OPEN) {
            sendWsJson(target.ws, outbound);
          }
        } else {
          for (const peer of activePeers.values()) {
            if (peer.peerId !== peerId && peer.ws.readyState === WebSocket.OPEN) {
              sendWsJson(peer.ws, outbound);
            }
          }
        }
      } catch {
        // Ignore malformed WebRTC signaling frames
      }
    });

    const cleanup = () => {
      const activePeers = karaokeDuetSignalingRooms.get(roomId);
      if (!activePeers) return;
      const stored = activePeers.get(peerId);
      if (stored && stored.ws === clientWs) {
        activePeers.delete(peerId);
        for (const peer of activePeers.values()) {
          if (peer.ws.readyState === WebSocket.OPEN) {
            sendWsJson(peer.ws, {
              type: 'peer-left',
              roomId,
              peerId,
              role,
            });
          }
        }
      }
      if (activePeers.size === 0) {
        karaokeDuetSignalingRooms.delete(roomId);
      }
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);
  };

  server.on('upgrade', (request, socket, head) => {
    const urlObj = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    if (
      pathname === '/ws/elora-live' ||
      pathname === '/ws/transcribe-live' ||
      pathname === '/ws/translate-live' ||
      pathname === '/ws/podcast-room' ||
      pathname === '/ws/karaoke-rooms' ||
      pathname === '/ws/karaoke-duet'
    ) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        if (pathname === '/ws/elora-live') {
          void handleEloraLiveConnection(ws, urlObj);
        } else if (pathname === '/ws/transcribe-live') {
          void handleTranscribeLiveConnection(ws);
        } else if (pathname === '/ws/translate-live') {
          void handleTranslateLiveConnection(ws, urlObj);
        } else if (pathname === '/ws/podcast-room') {
          handlePodcastRoomConnection(ws, urlObj);
        } else if (pathname === '/ws/karaoke-rooms') {
          handleKaraokeRoomsConnection(ws);
        } else {
          handleKaraokeDuetSignaling(ws, urlObj);
        }
      });
    } else {
      socket.destroy();
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Lunea server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Lunea server:', err);
  process.exit(1);
});
