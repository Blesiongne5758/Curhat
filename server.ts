import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  EndSensitivity,
  type FunctionDeclaration,
  GoogleGenAI,
  type LiveServerMessage,
  Modality,
  StartSensitivity,
  ThinkingLevel,
  type Tool,
  Type,
} from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import {
  moderateEloraText,
  type EloraModerationContext,
  type EloraModerationResult,
} from './src/lib/eloraModeration.ts';
import {
  buildKaraokeCountLabel,
  findMatchingKaraokePlaylists,
  inferKaraokeCategoryLabel,
  searchYouTubeKaraokeVideos,
  verifyYouTubeKaraokeVideo,
  type KaraokeCatalogEntry,
} from './src/lib/eloraKaraokeSkill.ts';
import {
  DEFAULT_ELORA_PODCAST_SETTINGS,
  ELORA_HOST_ID,
  ELORA_LIVE_ROOM_ID,
  ELORA_NEXT_ROOM_ID,
  evaluateEloraBroadcastSchedule,
  formatDurationLabel,
  isEloraOwnedPodcast,
  sanitizeEloraPodcastSettings,
} from './src/lib/eloraPodcastHelper.ts';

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
  'google/gemma-4-26b-a4b-it:free',
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
  'openrouter/free',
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
      timeout: 12_000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    };
    const liveHttpOptions = {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    };
    cachedAi = new GoogleGenAI({ apiKey: key, httpOptions });
    cachedLiveAi = new GoogleGenAI({ apiKey: key, apiVersion: 'v1beta', httpOptions: liveHttpOptions });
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
          max_tokens: 1200,
        }),
        signal: AbortSignal.timeout(12_000),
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
          (response.status === 400 && /unavailable|not found|model|free/i.test(upstreamMsg)) ||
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

interface EloraJournalSource {
  title: string;
  uri: string;
}

function extractGroundingSources(response: unknown): EloraJournalSource[] {
  const candidates = (response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  })?.candidates;
  const chunks = candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  const seen = new Set<string>();
  const sources: EloraJournalSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri || !/^https?:\/\//i.test(uri) || seen.has(uri)) continue;
    seen.add(uri);
    const title = (chunk.web?.title || uri).trim().slice(0, 110);
    sources.push({ title, uri });
    if (sources.length >= 4) break;
  }
  return sources;
}

let geminiPrimaryCooldownUntil = 0;

async function generateEloraReplyWithGemini(
  systemInstruction: string,
  historyTurns: ChatTurn[],
  message: string,
  options?: {
    enableJournalSearch?: boolean;
    enableAppTools?: boolean;
    appContext?: ServerEloraAppContext;
  }
): Promise<{
  reply: string;
  sources: EloraJournalSource[];
  appActions: ServerEloraAppAction[];
}> {
  const client = requireAi();
  const baseContents: Array<Record<string, unknown>> = [
    ...historyTurns.map((t) => ({
      role: t.role,
      parts: [{ text: t.text }],
    })),
    {
      role: 'user' as const,
      parts: [{ text: message }],
    },
  ];

  const useSearch = options?.enableJournalSearch !== false;
  const useAppTools = options?.enableAppTools !== false;

  const runWithTools = async (
    modelName: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite',
    withSearch: boolean,
    withAppTools: boolean
  ) => {
    const appActions: ServerEloraAppAction[] = [];
    const mutableAppContext: ServerEloraAppContext = { ...(options?.appContext || {}) };
    const tools: Tool[] = [];
    if (withSearch) tools.push({ googleSearch: {} });
    if (withAppTools) tools.push({ functionDeclarations: ELORA_APP_TOOLS });
    const hybridToolConfig =
      withSearch && withAppTools ? { includeServerSideToolInvocations: true } : undefined;
    const thinkingCfg =
      modelName === 'gemini-4-hydrogen'
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {};

    let conversation = [...baseContents];
    let lastResponse = await client.models.generateContent({
      model: modelName,
      contents: conversation as never,
      config: {
        systemInstruction,
        ...thinkingCfg,
        ...(tools.length > 0 ? { tools } : {}),
        ...(hybridToolConfig ? { toolConfig: hybridToolConfig } : {}),
      },
    });

    const collectedSources = [...extractGroundingSources(lastResponse)];

    // Handle up to 3 function-calling rounds so Elora searches YouTube/OSM, adds items, and confirms naturally
    for (let round = 0; round < 3; round++) {
      const fnCalls = lastResponse.functionCalls;
      const prevContent = lastResponse.candidates?.[0]?.content;
      if (!fnCalls || fnCalls.length === 0 || !prevContent) break;

      const responseParts = await Promise.all(
        fnCalls.map(async (call) => {
          const exec = await executeEloraServerToolCall(
            call.name || '',
            (call.args as Record<string, unknown> | undefined) || {},
            mutableAppContext
          );
          if (exec.action) {
            appActions.push(exec.action);
          }
          return {
            functionResponse: {
              id: call.id,
              name: call.name,
              response: exec.toolResult,
            },
          };
        })
      );

      conversation = [
        ...conversation,
        prevContent as unknown as Record<string, unknown>,
        { role: 'user', parts: responseParts },
      ];

      lastResponse = await client.models.generateContent({
        model: modelName,
        contents: conversation as never,
        config: {
          systemInstruction,
          ...thinkingCfg,
          ...(tools.length > 0 ? { tools } : {}),
          ...(hybridToolConfig ? { toolConfig: hybridToolConfig } : {}),
        },
      });
      for (const s of extractGroundingSources(lastResponse)) {
        if (!collectedSources.some((e) => e.uri === s.uri)) {
          collectedSources.push(s);
        }
      }
    }

    return {
      reply: (lastResponse.text || '').trim(),
      sources: collectedSources.slice(0, 4),
      appActions,
    };
  };

  const tryPrimary = Date.now() >= geminiPrimaryCooldownUntil;
  if (tryPrimary) {
    try {
      return await runWithTools('gemini-4-hydrogen', useSearch, useAppTools);
    } catch (primaryErr) {
      if (isRetryableGeminiError(primaryErr)) {
        geminiPrimaryCooldownUntil = Date.now() + 120_000;
      } else if (useSearch) {
        try {
          return await runWithTools('gemini-4-hydrogen', false, useAppTools);
        } catch (secondaryErr) {
          if (!isRetryableGeminiError(secondaryErr)) throw secondaryErr;
          geminiPrimaryCooldownUntil = Date.now() + 120_000;
        }
      } else {
        throw primaryErr;
      }
    }
  }

  // Fast fallback preserving ELORA_APP_TOOLS on gemini-3.5-flash-lite
  try {
    return await runWithTools('gemini-3.5-flash-lite', false, useAppTools);
  } catch (toolFallbackErr) {
    if (!useAppTools && !isRetryableGeminiError(toolFallbackErr)) {
      throw toolFallbackErr;
    }
  }

  const fallbackResponse = await withGeminiRetry(
    () =>
      client.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: baseContents as never,
        config: {
          systemInstruction,
        },
      }),
    1
  );
  return {
    reply: (fallbackResponse.text || '').trim(),
    sources: [],
    appActions: [],
  };
}

interface ServerEloraRichContext {
  userBio?: string;
  recentDiaries?: Array<{ title: string; mood?: string }>;
  availablePets?: Array<{
    name: string;
    category?: string;
    meta: string;
    location: string;
    feeLabel: string;
    description: string;
  }>;
  petshopProducts?: Array<{
    name: string;
    category: string;
    petCategory: string;
    priceIdr: number;
    description: string;
  }>;
  livePodcasts?: Array<{
    title: string;
    hostName: string;
    category: string;
    isLive: boolean;
    listenersCount: number;
    allowGuestRequests?: boolean;
  }>;
  karaokeOptions?: Array<{
    name: string;
    songsCountLabel: string;
    isRoom?: boolean;
    hostName?: string;
  }>;
  customKaraokePlaylists?: KaraokeCatalogEntry[];
  communityPeers?: Array<{
    displayName: string;
    roleHint: string;
    topicHint?: string;
    isOnline?: boolean;
  }>;
}

interface ServerEloraAppContext {
  currentScreen?: string;
  isDark?: boolean;
  userRole?: string;
  staffRole?: string;
  userId?: string;
  userDisplayName?: string;
  voiceName?: string;
  patientListeningMode?: boolean;
  notifDaily?: boolean;
  notifCommunity?: boolean;
  globalWakeLock?: boolean;
  preferredTravelMode?: 'car' | 'motorcycle' | 'bike' | 'foot';
  bluetoothDeviceName?: string;
  todayDate?: string;
  richContext?: ServerEloraRichContext;
}

interface ServerEloraAppAction {
  name:
    | 'navigate_to_screen'
    | 'customize_app_settings'
    | 'create_personal_schedule'
    | 'create_diary_entry'
    | 'control_calm_tools'
    | 'trigger_app_feature'
    | 'map_navigate_or_save'
    | 'add_karaoke_playlist';
  args: Record<string, unknown>;
}

const VALID_APP_SCREENS = new Set([
  'beranda',
  'elora',
  'diary',
  'tantangan',
  'karaoke',
  'podcast',
  'pets',
  'petshop',
  'peta',
  'profil',
  'admin',
  'vendor',
]);

const VALID_ELORA_FEATURE_COMMANDS = new Set([
  'open_global_settings',
  'open_bluetooth_settings',
  'toggle_wake_lock',
  'open_diary_ide',
  'open_diary_tab',
  'open_diary_new',
  'open_profile_account',
  'open_profile_music',
  'open_profile_notifications',
  'open_favorite_composer',
  'activate_gps',
  'activate_compass',
  'open_admin_map_settings',
  'open_beranda_post',
]);

interface ExternalPlaceSearchResult {
  id: string;
  title: string;
  address: string;
  lat: number;
  lng: number;
  type: string;
}

async function searchOpenStreetMapPlaces(rawQuery: string): Promise<ExternalPlaceSearchResult[]> {
  const q = rawQuery.trim().slice(0, 180);
  if (!q) return [];

  // Check if query directly contains lat,lng coordinates or Google Maps @lat,lng URL
  const coordMatch = q.match(/@?\s*(-?\d{1,2}\.\d{3,8})\s*,\s*(-?\d{1,3}\.\d{3,8})/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -85 && lat <= 85 && lng >= -180 && lng <= 180) {
      let title = `Koordinat (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
      let address = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      try {
        const revUrl = new URL('https://nominatim.openstreetmap.org/reverse');
        revUrl.searchParams.set('lat', String(lat));
        revUrl.searchParams.set('lon', String(lng));
        revUrl.searchParams.set('format', 'jsonv2');
        revUrl.searchParams.set('accept-language', 'id,en');
        const revRes = await fetch(revUrl.toString(), {
          headers: {
            'User-Agent': 'LuneaSafeSpaceMap/1.0 (+https://lunea.app)',
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(6000),
        });
        if (revRes.ok) {
          const rev = (await revRes.json()) as { name?: string; display_name?: string };
          if (rev.display_name) address = rev.display_name;
          if (rev.name) title = rev.name;
          else if (rev.display_name) title = rev.display_name.split(',')[0] || title;
        }
      } catch {
        // Fallback to raw coordinate label
      }
      return [{ id: `coord-${lat}-${lng}`, title, address, lat, lng, type: 'coordinates' }];
    }
  }

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', q);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('limit', '8');
    url.searchParams.set('accept-language', 'id,en');

    const upstream = await fetch(url.toString(), {
      headers: {
        'User-Agent': 'LuneaSafeSpaceMap/1.0 (+https://lunea.app)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok) return [];
    const raw = (await upstream.json()) as Array<{
      place_id?: number;
      display_name?: string;
      name?: string;
      lat?: string;
      lon?: string;
      type?: string;
      category?: string;
    }>;
    return (Array.isArray(raw) ? raw : [])
      .map((item) => ({
        id: String(item.place_id || `${item.lat}-${item.lon}`),
        title: String(item.name || (item.display_name || '').split(',')[0] || 'Lokasi'),
        address: String(item.display_name || ''),
        lat: Number(item.lat),
        lng: Number(item.lon),
        type: String(item.type || item.category || 'place'),
      }))
      .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));
  } catch {
    return [];
  }
}

const ELORA_APP_TOOLS: FunctionDeclaration[] = [
  {
    name: 'navigate_to_screen',
    description:
      'Membuka atau memindahkan pengguna ke halaman mana pun di aplikasi Lunea. Elora diizinkan membuka SEMUA halaman (Beranda, Elora, Diary, Tantangan/Polling, Karaoke, Podcast, Adopsi Hewan/Pets, Petshop, Peta Lunea/Navigasi, Profil/Kalender, Portal Vendor, dan Admin).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        screen: {
          type: Type.STRING,
          description:
            'ID halaman tujuan: beranda | elora | diary | tantangan | karaoke | podcast | pets | petshop | peta | profil | vendor | admin',
        },
        tantanganTab: {
          type: Type.STRING,
          description:
            'Opsional jika screen="tantangan": "tantangan" untuk Tantangan Harian, atau "polling" untuk Jejak Pendapat/Polling.',
        },
        reason: {
          type: Type.STRING,
          description: 'Alasan singkat dalam Bahasa Indonesia mengapa membuka halaman ini.',
        },
      },
      required: ['screen'],
    },
  },
  {
    name: 'customize_app_settings',
    description:
      'Mengatur, mengubah, atau menyesuaikan semua pengaturan aplikasi, global, & preferensi pengguna sesuai keinginan pengguna (tema terang/gelap, layar tetap aktif globalWakeLock, jenis berkendara default preferredTravelMode, notifikasi, profil nama/bio/avatar/tanggal lahir, alias anonim, karakter suara Elora, mode pendengar sabar, atau tema Natal).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        theme: {
          type: Type.STRING,
          description: 'Ubah tampilan tema aplikasi: "dark" (Mode Gelap), "light" (Mode Terang), atau "toggle".',
        },
        globalWakeLock: {
          type: Type.BOOLEAN,
          description: 'Aktifkan (true) atau matikan (false) pertahankan layar tetap menyala di semua halaman aplikasi.',
        },
        preferredTravelMode: {
          type: Type.STRING,
          description: 'Jenis berkendara default navigasi: "car" (Mobil) | "motorcycle" (Motor) | "bike" (Sepeda) | "foot" (Jalan Kaki).',
        },
        notifDaily: {
          type: Type.BOOLEAN,
          description: 'Aktifkan (true) atau matikan (false) pengingat check-in & jadwal harian.',
        },
        notifCommunity: {
          type: Type.BOOLEAN,
          description: 'Aktifkan (true) atau matikan (false) notifikasi aktivitas komunitas.',
        },
        displayName: {
          type: Type.STRING,
          description: 'Nama panggilan / nama tampilan baru untuk pengguna.',
        },
        bio: {
          type: Type.STRING,
          description: 'Teks bio profil singkat baru untuk pengguna.',
        },
        avatarId: {
          type: Type.STRING,
          description: 'Pilihan avatar kucing profil: cat | calico | paw | milo',
        },
        birthDate: {
          type: Type.STRING,
          description: 'Tanggal lahir pengguna dalam format YYYY-MM-DD (untuk ucapan ulang tahun Elora).',
        },
        postAlias: {
          type: Type.STRING,
          description: 'Nama samaran/alias anonim untuk postingan komunitas.',
        },
        podcastAlias: {
          type: Type.STRING,
          description: 'Nama samaran/alias saat siaran atau chat Podcast.',
        },
        karaokeAlias: {
          type: Type.STRING,
          description: 'Nama samaran/alias saat di Room Karaoke.',
        },
        eloraVoice: {
          type: Type.STRING,
          description: 'Karakter suara wanita Elora: "Zephyr" (lembut riang bersahabat) atau "Kore" (hangat ceria penyemangat).',
        },
        patientListeningMode: {
          type: Type.BOOLEAN,
          description: 'true untuk Mode Pendengar Sabar (dengarkan tuntas), false untuk Jawab Langsung.',
        },
        christmasEnabled: {
          type: Type.BOOLEAN,
          description: 'Aktifkan (true) atau matikan (false) dekorasi tema Natal.',
        },
        christmasEffectStyle: {
          type: Type.STRING,
          description: 'Gaya efek Natal "snowfall" | "twinkle_lights" | "festive_complete".',
        },
      },
    },
  },
  {
    name: 'trigger_app_feature',
    description:
      'Mengakses atau menekan tombol, panel, modal, atau fitur spesifik di seluruh aplikasi Lunea (misal: Pengaturan Global, Pengaturan Bluetooth, toggle layar tetap aktif, buka Jurnal Ide Diary, buat catatan Diary baru, aktivasi GPS/Kompas di Peta, form posting lokasi favorit, Pengaturan Peta Admin, modal posting Beranda, atau sub-menu Profil).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        feature: {
          type: Type.STRING,
          description:
            'ID fitur: open_global_settings | open_bluetooth_settings | toggle_wake_lock | open_diary_ide | open_diary_tab | open_diary_new | open_profile_account | open_profile_music | open_profile_notifications | open_favorite_composer | activate_gps | activate_compass | open_admin_map_settings | open_beranda_post',
        },
        subTab: {
          type: Type.STRING,
          description: 'Opsional sub-tab (misal untuk diary: pribadi | ide | publik | favorit).',
        },
        enable: {
          type: Type.BOOLEAN,
          description: 'Opsional untuk fitur toggle seperti wake lock.',
        },
        label: {
          type: Type.STRING,
          description: 'Deskripsi singkat tindakan fitur yang dijalankan.',
        },
      },
      required: ['feature'],
    },
  },
  {
    name: 'search_external_address',
    description:
      'Mencari alamat nyata, tempat umum, kafe, taman, jalan, kota, atau koordinat GPS di luar aplikasi menggunakan OpenStreetMap Nominatim. Wajib dipanggil terlebih dahulu jika pengguna meminta mencari alamat atau tempat baru sebelum menaruh koordinat tujuan pada Peta & Navigasi.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Nama tempat, alamat jalan, kota, atau koordinat lat,lng yang ingin dicari.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'set_map_destination_and_save',
    description:
      'Menambahkan pin koordinat tujuan pada Peta Hati Lunea, mengatur jenis berkendara (Mobil/Motor/Sepeda/Jalan Kaki), membuka layar navigasi bila diminta, serta menyimpan lokasi tersebut secara publik agar dapat ditemukan dan digunakan oleh pengguna Lunea lainnya.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Nama lokasi atau tujuan (maks 90 karakter).',
        },
        address: {
          type: Type.STRING,
          description: 'Alamat lengkap tempat tujuan.',
        },
        lat: {
          type: Type.NUMBER,
          description: 'Koordinat latitude (-85 s/d 85).',
        },
        lng: {
          type: Type.NUMBER,
          description: 'Koordinat longitude (-180 s/d 180).',
        },
        travelMode: {
          type: Type.STRING,
          description: 'Jenis berkendara: "car" (Mobil) | "motorcycle" (Motor) | "bike" (Sepeda) | "foot" (Jalan Kaki).',
        },
        startNavigation: {
          type: Type.BOOLEAN,
          description: 'true jika pengguna ingin langsung memulai navigasi layar penuh ke tujuan ini.',
        },
        saveForOthers: {
          type: Type.BOOLEAN,
          description: 'true (default) untuk menyimpan lokasi ke daftar lokasi favorit publik agar dapat dilihat & digunakan pengguna lainnya.',
        },
        category: {
          type: Type.STRING,
          description: 'Kategori lokasi: "Tempat Tenang" | "Kafe & Santai" | "Taman & Alam" | "Ramah Hewan" | "Rute Favorit" | "Lainnya".',
        },
        description: {
          type: Type.STRING,
          description: 'Catatan atau deskripsi singkat mengenai lokasi tersebut.',
        },
      },
      required: ['title', 'lat', 'lng'],
    },
  },
  {
    name: 'create_personal_schedule',
    description:
      'Menambahkan jadwal, kegiatan, atau pengingat hari penting baru ke Kalender Profil pengguna agar Elora selalu mengingatkan.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Judul kegiatan atau jadwal (contoh: "Konseling Pagi", "Minum Vitamin", "Olahraga").',
        },
        date: {
          type: Type.STRING,
          description: 'Tanggal jadwal dalam format YYYY-MM-DD.',
        },
        time: {
          type: Type.STRING,
          description: 'Opsional jam kegiatan dalam format 24-jam HH:MM (contoh: "08:30").',
        },
        category: {
          type: Type.STRING,
          description: 'Kategori jadwal: aktivitas | kegiatan | hari_penting | kesehatan',
        },
        note: {
          type: Type.STRING,
          description: 'Catatan singkat opsional untuk jadwal.',
        },
        remindDaysBefore: {
          type: Type.NUMBER,
          description: 'Ingatkan berapa hari sebelumnya: 0 (hari H), 1 (H-1), atau 3 (H-3).',
        },
      },
      required: ['title', 'date'],
    },
  },
  {
    name: 'create_diary_entry',
    description:
      'Mencatat dan menyimpan curhatan hati pengguna (entryType="curhat") ATAU ide-ide kreatif / rencana yang disebutkan pengguna (entryType="ide") ke halaman Diary Pribadi atau Jurnal Ide bila pengguna menginginkan atau menyetujuinya.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Judul singkat dan hangat untuk catatan curhat atau judul ide (maksimal 120 karakter).',
        },
        content: {
          type: Type.STRING,
          description: 'Isi lengkap curhatan yang dirangkum dengan lembut atau uraian ide terstruktur sesuai hal yang diceritakan pengguna.',
        },
        entryType: {
          type: Type.STRING,
          description: 'Jenis catatan: "curhat" untuk catatan curhatan/perasaan, atau "ide" untuk Jurnal Ide.',
        },
        visibility: {
          type: Type.STRING,
          description: 'Visibilitas catatan: "pribadi" (default agar aman dan privat) atau "publik" hanya jika pengguna secara jelas meminta dipublikasikan.',
        },
        mood: {
          type: Type.STRING,
          description: 'Suasana hati: tenang | bahagia | syukur | lelah | cemas | harapan',
        },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'control_calm_tools',
    description:
      'Membantu menenangkan pengguna dengan memutar atau menghentikan musik penenang/suara alam (soundscape) atau membuka alat pernapasan & meditasi terpandu sesuai kondisi pengguna.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: 'play_soundscape | stop_soundscape | open_breathing | open_calm_tools',
        },
        soundscapePreset: {
          type: Type.STRING,
          description:
            'Preset suara penenang jika play_soundscape: rain_piano (Hujan Sore), ocean_432 (Ombak 432Hz), night_lofi (Malam Sunyi Lo-Fi), breath_calm (Ruang Napas Pelan).',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'search_karaoke_youtube',
    description:
      'Mencari link video YouTube kategori karaoke yang aktif dan terverifikasi berdasarkan judul lagu/artis (Indonesia, Barat, Mandarin, atau lainnya), sekaligus mengecek apakah lagu tersebut sudah ada atau belum di daftar playlist Karaoke Lunea.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description:
            'Judul lagu dan/atau nama penyanyi yang ingin dicari versi karaokenya di YouTube (contoh: "Peterpan Menghapus Jejakmu", "Bruno Mars Locked Out Of Heaven", "Jay Chou Simple Love").',
        },
        category: {
          type: Type.STRING,
          description: 'Kategori lagu opsional: Indonesia | Barat | Mandarin | Lainnya',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'add_karaoke_song_to_playlist',
    description:
      'Menambahkan lagu YouTube kategori karaoke ke dalam playlist Karaoke Lunea apabila lagu tersebut belum ada di playlist. Jika youtubeUrl belum diberikan, alat ini akan otomatis mencari dan memverifikasi link YouTube karaoke terlebih dahulu.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description:
            'Judul lagu karaoke yang rapi (contoh: "Peterpan - Menghapus Jejakmu (Karaoke)").',
        },
        songQuery: {
          type: Type.STRING,
          description:
            'Kata kunci judul & artis untuk mencari video YouTube karaoke dan mengecek duplikat di playlist.',
        },
        youtubeUrl: {
          type: Type.STRING,
          description:
            'URL YouTube valid hasil dari search_karaoke_youtube (opsional; jika kosong akan otomatis dicari di YouTube).',
        },
        visibility: {
          type: Type.STRING,
          description:
            '"publik" (default agar tersedia di Playlist Publik Karaoke) atau "saya" jika pengguna meminta khusus dimasukkan ke playlist pribadinya.',
        },
        category: {
          type: Type.STRING,
          description: 'Kategori lagu opsional: Indonesia | Barat | Mandarin | Lainnya',
        },
        openKaraoke: {
          type: Type.BOOLEAN,
          description:
            'true hanya jika pengguna juga meminta langsung membuka halaman Karaoke / memutar lagu tersebut sekarang.',
        },
        forceAddIfDuplicate: {
          type: Type.BOOLEAN,
          description:
            'false (default). Set true hanya jika pengguna secara eksplisit tetap meminta menambah versi lain meski lagu sudah ada di playlist.',
        },
      },
      required: ['title'],
    },
  },
];

async function executeEloraServerToolCall(
  name: string,
  rawArgs: Record<string, unknown> | undefined,
  appContext: ServerEloraAppContext
): Promise<{ action?: ServerEloraAppAction; toolResult: Record<string, unknown> }> {
  const args = rawArgs || {};

  if (name === 'navigate_to_screen') {
    const rawScreen = typeof args.screen === 'string' ? args.screen.trim().toLowerCase() : '';
    if (!VALID_APP_SCREENS.has(rawScreen)) {
      return {
        toolResult: {
          ok: false,
          error: `Halaman "${rawScreen}" tidak ditemukan. Pilihan valid: beranda, elora, diary, tantangan, karaoke, podcast, pets, petshop, peta, profil, vendor, admin.`,
        },
      };
    }

    const tantanganTab =
      args.tantanganTab === 'polling' || args.tantanganTab === 'tantangan'
        ? args.tantanganTab
        : undefined;
    appContext.currentScreen = rawScreen;

    return {
      action: {
        name: 'navigate_to_screen',
        args: {
          screen: rawScreen,
          ...(tantanganTab ? { tantanganTab } : {}),
          ...(typeof args.reason === 'string' ? { reason: args.reason.slice(0, 120) } : {}),
        },
      },
      toolResult: {
        ok: true,
        screen: rawScreen,
        tantanganTab: tantanganTab || null,
        message: `Berhasil membuka halaman ${rawScreen}${tantanganTab ? ` (tab ${tantanganTab})` : ''}.`,
      },
    };
  }

  if (name === 'customize_app_settings') {
    const sanitized: Record<string, unknown> = {};
    const appliedLabels: string[] = [];

    if (args.theme === 'dark' || args.theme === 'light' || args.theme === 'toggle') {
      const nextDark =
        args.theme === 'toggle' ? !appContext.isDark : args.theme === 'dark';
      appContext.isDark = nextDark;
      sanitized.theme = nextDark ? 'dark' : 'light';
      appliedLabels.push(nextDark ? 'Mode Gelap aktif' : 'Mode Terang aktif');
    }
    if (typeof args.globalWakeLock === 'boolean') {
      sanitized.globalWakeLock = args.globalWakeLock;
      appContext.globalWakeLock = args.globalWakeLock;
      appliedLabels.push(
        args.globalWakeLock
          ? 'Layar tetap aktif global dinyalakan'
          : 'Layar tetap aktif global dimatikan'
      );
    }
    if (
      args.preferredTravelMode === 'car' ||
      args.preferredTravelMode === 'motorcycle' ||
      args.preferredTravelMode === 'bike' ||
      args.preferredTravelMode === 'foot'
    ) {
      sanitized.preferredTravelMode = args.preferredTravelMode;
      appContext.preferredTravelMode = args.preferredTravelMode;
      const modeNames: Record<string, string> = {
        car: 'Mobil',
        motorcycle: 'Motor',
        bike: 'Sepeda',
        foot: 'Jalan Kaki',
      };
      appliedLabels.push(
        `Jenis berkendara default diubah ke ${modeNames[args.preferredTravelMode]}`
      );
    }
    if (typeof args.notifDaily === 'boolean') {
      sanitized.notifDaily = args.notifDaily;
      appContext.notifDaily = args.notifDaily;
      appliedLabels.push(args.notifDaily ? 'Notifikasi harian aktif' : 'Notifikasi harian dimatikan');
    }
    if (typeof args.notifCommunity === 'boolean') {
      sanitized.notifCommunity = args.notifCommunity;
      appContext.notifCommunity = args.notifCommunity;
      appliedLabels.push(
        args.notifCommunity ? 'Notifikasi komunitas aktif' : 'Notifikasi komunitas dimatikan'
      );
    }
    if (typeof args.displayName === 'string' && args.displayName.trim()) {
      sanitized.displayName = args.displayName.trim().slice(0, 40);
      appliedLabels.push(`Nama panggilan diubah menjadi ${sanitized.displayName}`);
    }
    if (typeof args.bio === 'string') {
      sanitized.bio = args.bio.trim().slice(0, 160);
      appliedLabels.push('Bio profil diperbarui');
    }
    if (args.avatarId === 'cat' || args.avatarId === 'calico' || args.avatarId === 'paw' || args.avatarId === 'milo') {
      sanitized.avatarId = args.avatarId;
      appliedLabels.push(`Avatar diubah ke ${args.avatarId}`);
    }
    if (typeof args.birthDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.birthDate.trim())) {
      sanitized.birthDate = args.birthDate.trim();
      appliedLabels.push(`Tanggal lahir disimpan (${sanitized.birthDate})`);
    }
    if (typeof args.postAlias === 'string' && args.postAlias.trim()) {
      sanitized.postAlias = args.postAlias.trim().slice(0, 32);
      appliedLabels.push(`Alias postingan diubah menjadi ${sanitized.postAlias}`);
    }
    if (typeof args.podcastAlias === 'string' && args.podcastAlias.trim()) {
      sanitized.podcastAlias = args.podcastAlias.trim().slice(0, 32);
      appliedLabels.push(`Alias podcast diubah menjadi ${sanitized.podcastAlias}`);
    }
    if (typeof args.karaokeAlias === 'string' && args.karaokeAlias.trim()) {
      sanitized.karaokeAlias = args.karaokeAlias.trim().slice(0, 32);
      appliedLabels.push(`Alias karaoke diubah menjadi ${sanitized.karaokeAlias}`);
    }
    if (args.eloraVoice === 'Zephyr' || args.eloraVoice === 'Kore') {
      sanitized.eloraVoice = args.eloraVoice;
      appContext.voiceName = args.eloraVoice;
      appliedLabels.push(`Suara Elora diatur ke ${args.eloraVoice}`);
    }
    if (typeof args.patientListeningMode === 'boolean') {
      sanitized.patientListeningMode = args.patientListeningMode;
      appContext.patientListeningMode = args.patientListeningMode;
      appliedLabels.push(
        args.patientListeningMode
          ? 'Mode Pendengar Sabar diaktifkan'
          : 'Mode Jawab Langsung diaktifkan'
      );
    }
    if (typeof args.christmasEnabled === 'boolean') {
      sanitized.christmasEnabled = args.christmasEnabled;
      appliedLabels.push(args.christmasEnabled ? 'Tema Natal diaktifkan' : 'Tema Natal dimatikan');
    }
    if (
      args.christmasEffectStyle === 'snowfall' ||
      args.christmasEffectStyle === 'twinkle_lights' ||
      args.christmasEffectStyle === 'festive_complete'
    ) {
      sanitized.christmasEffectStyle = args.christmasEffectStyle;
      appliedLabels.push(`Gaya animasi Natal diatur ke ${args.christmasEffectStyle}`);
    }

    if (Object.keys(sanitized).length === 0) {
      return {
        toolResult: {
          ok: false,
          error: 'Tidak ada pengaturan valid yang diberikan untuk diubah.',
        },
      };
    }

    return {
      action: { name: 'customize_app_settings', args: sanitized },
      toolResult: {
        ok: true,
        applied: appliedLabels,
        message: `Pengaturan berhasil disesuaikan: ${appliedLabels.join(', ')}.`,
      },
    };
  }

  if (name === 'trigger_app_feature') {
    const feature = typeof args.feature === 'string' ? args.feature.trim() : '';
    if (!VALID_ELORA_FEATURE_COMMANDS.has(feature)) {
      return {
        toolResult: {
          ok: false,
          error: `Fitur "${feature}" tidak dikenali.`,
        },
      };
    }
    const subTab = typeof args.subTab === 'string' ? args.subTab.trim().slice(0, 30) : undefined;
    const enable = typeof args.enable === 'boolean' ? args.enable : undefined;
    const label = typeof args.label === 'string' ? args.label.trim().slice(0, 120) : undefined;

    return {
      action: {
        name: 'trigger_app_feature',
        args: {
          feature,
          ...(subTab ? { subTab } : {}),
          ...(enable !== undefined ? { enable } : {}),
          ...(label ? { label } : {}),
        },
      },
      toolResult: {
        ok: true,
        feature,
        message: `Berhasil menjalankan fitur "${label || feature}".`,
      },
    };
  }

  if (name === 'search_external_address') {
    const query = typeof args.query === 'string' ? args.query.trim().slice(0, 180) : '';
    if (!query) {
      return {
        toolResult: { ok: false, error: 'Kata kunci alamat atau tempat tujuan tidak boleh kosong.' },
      };
    }
    const results = await searchOpenStreetMapPlaces(query);
    if (results.length === 0) {
      return {
        toolResult: {
          ok: false,
          query,
          results: [],
          message: `Alamat "${query}" belum ditemukan di OpenStreetMap. Coba perluas nama kota atau jalan, atau minta koordinat lat/lng langsung.`,
        },
      };
    }
    return {
      toolResult: {
        ok: true,
        query,
        results: results.slice(0, 5),
        message: `Ditemukan ${results.length} hasil alamat untuk "${query}". Gunakan hasil paling cocok dengan memanggil set_map_destination_and_save jika pengguna ingin menempatkan koordinat pada Peta/Navigasi atau menyimpannya untuk pengguna lain.`,
      },
    };
  }

  if (name === 'set_map_destination_and_save') {
    const title = typeof args.title === 'string' ? args.title.trim().slice(0, 90) : '';
    const lat = Number(args.lat);
    const lng = Number(args.lng);
    if (!title || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -85 || lat > 85 || lng < -180 || lng > 180) {
      return {
        toolResult: {
          ok: false,
          error: 'Nama lokasi serta koordinat lat (-85..85) dan lng (-180..180) wajib valid.',
        },
      };
    }

    const address =
      typeof args.address === 'string' && args.address.trim()
        ? args.address.trim().slice(0, 220)
        : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const travelMode =
      args.travelMode === 'motorcycle' ||
      args.travelMode === 'bike' ||
      args.travelMode === 'foot'
        ? args.travelMode
        : 'car';
    const startNavigation = args.startNavigation === true;
    const saveForOthers = args.saveForOthers !== false;
    const validCategories = new Set([
      'Tempat Tenang',
      'Kafe & Santai',
      'Taman & Alam',
      'Ramah Hewan',
      'Rute Favorit',
      'Lainnya',
    ]);
    const category =
      typeof args.category === 'string' && validCategories.has(args.category)
        ? args.category
        : 'Rute Favorit';
    const rawDesc =
      typeof args.description === 'string' && args.description.trim()
        ? args.description.trim().slice(0, 320)
        : `Ditambahkan bersama Elora (${title}).`;
    const modDesc = moderateEloraText(rawDesc, 'elora_chat');
    const description = modDesc.allowed ? rawDesc : modDesc.sanitizedText;
    const locationId = `fav-loc-elora-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const authorId = (appContext.userId || 'elora-shared').slice(0, 80);
    const authorName = (appContext.userDisplayName || 'Elora & Sahabat').slice(0, 60);

    if (saveForOthers) {
      if (!Array.isArray(staffCommerceStore.favoriteLocations)) {
        staffCommerceStore.favoriteLocations = [];
      }
      staffCommerceStore.favoriteLocations.unshift({
        id: locationId,
        authorId,
        authorName,
        title,
        category,
        description,
        address,
        lat,
        lng,
        likesCount: 0,
        createdAtLabel: 'Baru saja',
      });
      staffCommerceStore.favoriteLocations = staffCommerceStore.favoriteLocations.slice(0, 120);
      persistStaffCommerceStore();
    }

    appContext.currentScreen = 'peta';

    return {
      action: {
        name: 'map_navigate_or_save',
        args: {
          id: locationId,
          title,
          address,
          lat,
          lng,
          travelMode,
          startNavigation,
          saveForOthers,
          category,
          description,
        },
      },
      toolResult: {
        ok: true,
        id: locationId,
        title,
        address,
        lat,
        lng,
        travelMode,
        startNavigation,
        saveForOthers,
        message: `Koordinat tujuan "${title}" (${lat.toFixed(5)}, ${lng.toFixed(5)}) berhasil dipasang di Peta Lunea${
          startNavigation ? ` dengan mode navigasi ${travelMode}` : ''
        }${saveForOthers ? ' dan disimpan ke lokasi publik agar bisa dipakai pengguna lainnya' : ''}.`,
      },
    };
  }

  if (name === 'create_personal_schedule') {
    const title = typeof args.title === 'string' ? args.title.trim().slice(0, 100) : '';
    const rawDate = typeof args.date === 'string' ? args.date.trim() : '';
    const fallbackDate = appContext.todayDate || new Date().toISOString().slice(0, 10);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : fallbackDate;
    if (!title) {
      return {
        toolResult: { ok: false, error: 'Judul jadwal tidak boleh kosong.' },
      };
    }
    const time =
      typeof args.time === 'string' && /^\d{2}:\d{2}$/.test(args.time.trim())
        ? args.time.trim()
        : undefined;
    const category =
      args.category === 'aktivitas' ||
      args.category === 'kegiatan' ||
      args.category === 'hari_penting' ||
      args.category === 'kesehatan'
        ? args.category
        : 'aktivitas';
    const remindDaysBefore =
      args.remindDaysBefore === 0 || args.remindDaysBefore === 1 || args.remindDaysBefore === 3
        ? args.remindDaysBefore
        : 0;
    const note = typeof args.note === 'string' ? args.note.trim().slice(0, 180) : undefined;

    return {
      action: {
        name: 'create_personal_schedule',
        args: {
          title,
          date,
          ...(time ? { time } : {}),
          category,
          ...(note ? { note } : {}),
          remindDaysBefore,
        },
      },
      toolResult: {
        ok: true,
        message: `Jadwal "${title}" pada ${date}${time ? ` pukul ${time}` : ''} berhasil ditambahkan ke Kalender Profil dan akan diingatkan oleh Elora.`,
      },
    };
  }

  if (name === 'control_calm_tools') {
    const actionType =
      args.action === 'play_soundscape' ||
      args.action === 'stop_soundscape' ||
      args.action === 'open_breathing' ||
      args.action === 'open_calm_tools'
        ? args.action
        : 'open_calm_tools';
    const preset =
      args.soundscapePreset === 'rain_piano' ||
      args.soundscapePreset === 'ocean_432' ||
      args.soundscapePreset === 'night_lofi' ||
      args.soundscapePreset === 'breath_calm'
        ? args.soundscapePreset
        : 'rain_piano';

    return {
      action: {
        name: 'control_calm_tools',
        args: {
          action: actionType,
          ...(actionType === 'play_soundscape' ? { soundscapePreset: preset } : {}),
        },
      },
      toolResult: {
        ok: true,
        message:
          actionType === 'play_soundscape'
            ? `Musik penenang "${preset}" mulai diputar untuk menemani pengguna.`
            : actionType === 'stop_soundscape'
            ? 'Musik penenang dihentikan.'
            : 'Membuka alat latihan pernapasan & ketenangan Lunea.',
      },
    };
  }

  if (name === 'create_diary_entry') {
    const rawTitle = typeof args.title === 'string' ? args.title.trim().slice(0, 160) : '';
    const rawContent = typeof args.content === 'string' ? args.content.trim().slice(0, 1900) : '';
    if (!rawContent) {
      return {
        toolResult: { ok: false, error: 'Isi catatan curhat atau ide tidak boleh kosong.' },
      };
    }
    const entryType = args.entryType === 'ide' ? 'ide' : 'curhat';
    const visibility = args.visibility === 'publik' ? 'publik' : 'pribadi';
    const validMoods = new Set(['tenang', 'bahagia', 'syukur', 'lelah', 'cemas', 'harapan']);
    const mood =
      typeof args.mood === 'string' && validMoods.has(args.mood)
        ? args.mood
        : entryType === 'ide'
          ? 'harapan'
          : 'tenang';
    const title = rawTitle || rawContent.split('\n')[0].slice(0, 80) || 'Catatan Bersama Elora';

    return {
      action: {
        name: 'create_diary_entry',
        args: {
          title,
          content: rawContent,
          entryType,
          visibility,
          mood,
        },
      },
      toolResult: {
        ok: true,
        entryType,
        visibility,
        title,
        message:
          entryType === 'ide'
            ? `Ide "${title}" berhasil dicatat ke Jurnal Ide (${visibility}).`
            : `Curhatan "${title}" berhasil dicatat ke Diary (${visibility}).`,
      },
    };
  }

  if (name === 'search_karaoke_youtube') {
    const query = typeof args.query === 'string' ? args.query.trim().slice(0, 140) : '';
    if (!query) {
      return {
        toolResult: { ok: false, error: 'Judul lagu atau nama artis yang dicari tidak boleh kosong.' },
      };
    }

    const customList = appContext.richContext?.customKaraokePlaylists || [];
    const existingMatches = findMatchingKaraokePlaylists(query, customList);
    const ytResults = await searchYouTubeKaraokeVideos(query, 5);

    if (ytResults.length === 0) {
      return {
        toolResult: {
          ok: existingMatches.length > 0,
          query,
          alreadyExists: existingMatches.length > 0,
          existingMatches,
          results: [],
          message:
            existingMatches.length > 0
              ? `Lagu "${existingMatches[0].name}" sebenarnya sudah ada di playlist ${existingMatches[0].visibility === 'publik' ? 'Publik' : 'Saya'} Lunea.`
              : `Belum ditemukan video karaoke YouTube aktif untuk "${query}". Coba sebutkan judul lagu atau nama penyanyinya lebih spesifik.`,
        },
      };
    }

    const best = ytResults[0];
    const videoMatches =
      existingMatches.length > 0
        ? existingMatches
        : findMatchingKaraokePlaylists(best.title, customList, best.videoId);

    return {
      toolResult: {
        ok: true,
        query,
        alreadyExists: videoMatches.length > 0,
        existingMatches: videoMatches,
        bestMatch: best,
        results: ytResults,
        message:
          videoMatches.length > 0
            ? `Lagu "${videoMatches[0].name}" sudah ada di playlist ${videoMatches[0].visibility === 'publik' ? 'Publik' : 'Saya'} Lunea, jadi tidak perlu ditambahkan lagi kecuali pengguna meminta versi berbeda. Link YouTube teratas: ${best.youtubeUrl}`
            : `Ditemukan ${ytResults.length} video karaoke YouTube aktif untuk "${query}" dan belum ada di playlist Lunea. Pilihan terbaik: "${best.title}" (${best.youtubeUrl}). Panggil add_karaoke_song_to_playlist untuk menambahkannya ke playlist.`,
      },
    };
  }

  if (name === 'add_karaoke_song_to_playlist') {
    const rawTitle = typeof args.title === 'string' ? args.title.trim().slice(0, 100) : '';
    const rawSongQuery = typeof args.songQuery === 'string' ? args.songQuery.trim().slice(0, 140) : '';
    const rawYtUrl = typeof args.youtubeUrl === 'string' ? args.youtubeUrl.trim().slice(0, 260) : '';
    const visibility: 'saya' | 'publik' = args.visibility === 'saya' ? 'saya' : 'publik';
    const openKaraoke = args.openKaraoke === true;
    const forceAdd = args.forceAddIfDuplicate === true;
    const searchTerm = (rawSongQuery || rawTitle).trim();

    if (!searchTerm && !rawYtUrl) {
      return {
        toolResult: {
          ok: false,
          added: false,
          error: 'Judul lagu atau link YouTube karaoke wajib diberikan.',
        },
      };
    }

    const customList = appContext.richContext?.customKaraokePlaylists || [];
    if (!forceAdd && searchTerm) {
      const existingMatches = findMatchingKaraokePlaylists(searchTerm, customList);
      if (existingMatches.length > 0) {
        const matched = existingMatches[0];
        return {
          toolResult: {
            ok: true,
            added: false,
            alreadyExists: true,
            existingPlaylist: matched,
            message: `Lagu "${matched.name}" sudah ada di playlist ${matched.visibility === 'publik' ? 'Publik' : 'Saya'} Karaoke Lunea, sehingga tidak perlu ditambahkan ulang.`,
          },
        };
      }
    }

    let verified = rawYtUrl ? await verifyYouTubeKaraokeVideo(rawYtUrl) : null;
    if (!verified && searchTerm) {
      const foundList = await searchYouTubeKaraokeVideos(searchTerm, 3);
      verified = foundList[0] || null;
    }

    if (!verified) {
      return {
        toolResult: {
          ok: false,
          added: false,
          message: `Maaf, Elora belum menemukan video karaoke YouTube yang valid dan bisa diputar untuk "${searchTerm || rawYtUrl}". Coba berikan judul dan artis yang lebih lengkap.`,
        },
      };
    }

    if (!forceAdd) {
      const vidMatches = findMatchingKaraokePlaylists(verified.title, customList, verified.videoId);
      if (vidMatches.length > 0) {
        const matched = vidMatches[0];
        return {
          toolResult: {
            ok: true,
            added: false,
            alreadyExists: true,
            existingPlaylist: matched,
            message: `Lagu "${matched.name}" sudah ada di playlist ${matched.visibility === 'publik' ? 'Publik' : 'Saya'} Karaoke Lunea, sehingga tidak ditambahkan ganda.`,
          },
        };
      }
    }

    const modCheck = moderateEloraText(`${rawTitle} ${verified.title}`, 'karaoke');
    const candidateName =
      rawTitle &&
      rawTitle.length >= 4 &&
      /karaoke|ktv|akustik|acoustic|tanpa vokal|no vocal/i.test(rawTitle)
        ? rawTitle
        : verified.title;
    const finalName = (modCheck.allowed ? candidateName : modCheck.sanitizedText).slice(0, 100);
    const category = inferKaraokeCategoryLabel(
      `${searchTerm} ${verified.title}`,
      typeof args.category === 'string' ? args.category : undefined
    );
    const songsCountLabel = buildKaraokeCountLabel(category, verified.isDuet);
    const imageKeys: Array<'stage' | 'sunset' | 'lake' | 'flowers'> = [
      'stage',
      'sunset',
      'lake',
      'flowers',
    ];
    const imageKey = imageKeys[verified.videoId.charCodeAt(0) % imageKeys.length];
    const playlistId = `kar-elora-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (!appContext.richContext) {
      appContext.richContext = {};
    }
    appContext.richContext.customKaraokePlaylists = [
      {
        id: playlistId,
        name: finalName,
        visibility,
        youtubeVideoId: verified.videoId,
      },
      ...(appContext.richContext.customKaraokePlaylists || []),
    ].slice(0, 80);

    if (openKaraoke) {
      appContext.currentScreen = 'karaoke';
    }

    return {
      action: {
        name: 'add_karaoke_playlist',
        args: {
          id: playlistId,
          name: finalName,
          songsCountLabel,
          visibility,
          youtubeUrl: verified.youtubeUrl,
          youtubeVideoId: verified.videoId,
          imageKey,
          openKaraoke,
        },
      },
      toolResult: {
        ok: true,
        added: true,
        alreadyExists: false,
        playlistId,
        name: finalName,
        songsCountLabel,
        visibility,
        youtubeUrl: verified.youtubeUrl,
        youtubeVideoId: verified.videoId,
        message: `Berhasil mencari link YouTube karaoke "${finalName}" (${verified.youtubeUrl}) dan menambahkannya ke playlist ${visibility === 'publik' ? 'Publik' : 'Saya'} Karaoke Lunea.`,
      },
    };
  }

  return {
    toolResult: { ok: false, error: `Alat "${name}" tidak dikenali.` },
  };
}

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface EloraScheduleContextItem {
  title: string;
  date: string;
  time?: string;
  category: string;
  note?: string;
}

interface EloraChatBody {
  message?: string;
  history?: ChatTurn[];
  userName?: string;
  mode?: 'chat' | 'voice';
  mood?: string;
  provider?: 'auto' | 'openrouter' | 'gemini';
  patientMode?: boolean;
  upcomingSchedules?: EloraScheduleContextItem[];
  appContext?: ServerEloraAppContext;
}

function sanitizeRichContextForElora(
  raw: unknown,
  currentUserName: string
): ServerEloraRichContext | undefined {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const userBio = typeof src.userBio === 'string' ? src.userBio.trim().slice(0, 180) : undefined;

  const recentDiaries = Array.isArray(src.recentDiaries)
    ? src.recentDiaries
        .filter((d): d is Record<string, unknown> => Boolean(d && typeof d === 'object'))
        .slice(0, 3)
        .map((d) => ({
          title: typeof d.title === 'string' ? d.title.trim().slice(0, 80) : '',
          mood: typeof d.mood === 'string' ? d.mood.trim().slice(0, 24) : undefined,
        }))
        .filter((d) => d.title)
    : undefined;

  const availablePets = Array.isArray(src.availablePets)
    ? src.availablePets
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .slice(0, 10)
        .map((p) => ({
          name: typeof p.name === 'string' ? p.name.trim().slice(0, 40) : '',
          category: typeof p.category === 'string' ? p.category.trim().slice(0, 24) : undefined,
          meta: typeof p.meta === 'string' ? p.meta.trim().slice(0, 60) : '',
          location: typeof p.location === 'string' ? p.location.trim().slice(0, 40) : '',
          feeLabel: typeof p.feeLabel === 'string' ? p.feeLabel.trim().slice(0, 30) : '',
          description: typeof p.description === 'string' ? p.description.trim().slice(0, 120) : '',
        }))
        .filter((p) => p.name)
    : undefined;

  const petshopProducts = Array.isArray(src.petshopProducts)
    ? src.petshopProducts
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .slice(0, 8)
        .map((p) => ({
          name: typeof p.name === 'string' ? p.name.trim().slice(0, 60) : '',
          category: typeof p.category === 'string' ? p.category.trim().slice(0, 40) : '',
          petCategory: typeof p.petCategory === 'string' ? p.petCategory.trim().slice(0, 30) : '',
          priceIdr: typeof p.priceIdr === 'number' && Number.isFinite(p.priceIdr) ? Math.max(0, Math.round(p.priceIdr)) : 0,
          description: typeof p.description === 'string' ? p.description.trim().slice(0, 110) : '',
        }))
        .filter((p) => p.name)
    : undefined;

  const livePodcasts = Array.isArray(src.livePodcasts)
    ? src.livePodcasts
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .slice(0, 6)
        .map((p) => ({
          title: typeof p.title === 'string' ? p.title.trim().slice(0, 80) : '',
          hostName: typeof p.hostName === 'string' ? p.hostName.trim().slice(0, 40) : '',
          category: typeof p.category === 'string' ? p.category.trim().slice(0, 30) : '',
          isLive: Boolean(p.isLive),
          listenersCount:
            typeof p.listenersCount === 'number' && Number.isFinite(p.listenersCount)
              ? Math.max(0, Math.round(p.listenersCount))
              : 0,
          allowGuestRequests: typeof p.allowGuestRequests === 'boolean' ? p.allowGuestRequests : undefined,
        }))
        .filter((p) => p.title && p.hostName)
    : undefined;

  const karaokeOptions = Array.isArray(src.karaokeOptions)
    ? src.karaokeOptions
        .filter((k): k is Record<string, unknown> => Boolean(k && typeof k === 'object'))
        .slice(0, 6)
        .map((k) => ({
          name: typeof k.name === 'string' ? k.name.trim().slice(0, 60) : '',
          songsCountLabel: typeof k.songsCountLabel === 'string' ? k.songsCountLabel.trim().slice(0, 40) : '',
          isRoom: Boolean(k.isRoom),
          hostName: typeof k.hostName === 'string' ? k.hostName.trim().slice(0, 40) : undefined,
        }))
        .filter((k) => k.name)
    : undefined;

  const customKaraokePlaylists = Array.isArray(src.customKaraokePlaylists)
    ? src.customKaraokePlaylists
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .slice(0, 80)
        .map((p) => ({
          id: typeof p.id === 'string' ? p.id.trim().slice(0, 80) : '',
          name: typeof p.name === 'string' ? p.name.trim().slice(0, 100) : '',
          visibility: (p.visibility === 'publik' ? 'publik' : 'saya') as 'saya' | 'publik',
          youtubeVideoId:
            typeof p.youtubeVideoId === 'string' ? p.youtubeVideoId.trim().slice(0, 64) : undefined,
        }))
        .filter((p) => p.id && p.name)
    : undefined;

  const peerMap = new Map<string, { displayName: string; roleHint: string; topicHint?: string; isOnline?: boolean }>();
  const lowerSelf = currentUserName.trim().toLowerCase();

  if (Array.isArray(src.communityPeers)) {
    for (const peer of src.communityPeers.slice(0, 10)) {
      if (!peer || typeof peer !== 'object') continue;
      const rec = peer as Record<string, unknown>;
      const displayName = typeof rec.displayName === 'string' ? rec.displayName.trim().slice(0, 40) : '';
      if (!displayName || displayName.toLowerCase() === lowerSelf) continue;
      peerMap.set(displayName.toLowerCase(), {
        displayName,
        roleHint: typeof rec.roleHint === 'string' ? rec.roleHint.trim().slice(0, 50) : 'Anggota Komunitas',
        topicHint: typeof rec.topicHint === 'string' ? rec.topicHint.trim().slice(0, 90) : undefined,
        isOnline: Boolean(rec.isOnline),
      });
    }
  }

  // Merge real-time online users currently active on the server
  pruneStaleSessions();
  for (const sess of activeSessions.values()) {
    if (!sess.isAuthenticated || !sess.displayName) continue;
    const key = sess.displayName.trim().toLowerCase();
    if (!key || key === lowerSelf || sess.displayName === 'Pengunjung') continue;
    const existing = peerMap.get(key);
    peerMap.set(key, {
      displayName: sess.displayName.trim().slice(0, 40),
      roleHint: existing?.roleHint || `Sedang aktif di ${sess.screen}`,
      topicHint: existing?.topicHint,
      isOnline: true,
    });
  }

  const communityPeers = Array.from(peerMap.values()).slice(0, 10);

  if (
    !userBio &&
    !recentDiaries?.length &&
    !availablePets?.length &&
    !petshopProducts?.length &&
    !livePodcasts?.length &&
    !karaokeOptions?.length &&
    !customKaraokePlaylists?.length &&
    communityPeers.length === 0
  ) {
    return undefined;
  }

  return {
    userBio,
    recentDiaries,
    availablePets,
    petshopProducts,
    livePodcasts,
    karaokeOptions,
    customKaraokePlaylists,
    communityPeers: communityPeers.length > 0 ? communityPeers : undefined,
  };
}

function buildEloraPersonaInstruction(
  userName: string,
  modeHint: string,
  mood?: string,
  isPatientLive = false,
  upcomingSchedules: EloraScheduleContextItem[] = [],
  appContext?: ServerEloraAppContext
): string {
  const moodLine = mood
    ? `Suasana hati yang dipilih ${userName} saat ini: "${mood}". Sesuaikan kelembutan nada, ritme napas bicara, dan kedalaman empatimu dengan perasaan tersebut.`
    : '';
  const livePatientRules = isPatientLive
    ? [
        `ATURAN MENDENGARKAN SABAR & PENYESUAIAN KARAKTER SUARA (LIVE VOICE):`,
        `- Dengarkan ${userName} bercerita hingga benar-benar tuntas tanpa pernah memotong.`,
        `- Perhatikan baik-baik ekspresi suara, getaran nada, tarikan napas, jeda lelah, intonasi sedih/cemas/marah/lega, serta karakter cara bicara ${userName}.`,
        `- Sesuaikan ekspresi suaramu agar menyatu secara lembut dan manusiawi dengan kondisi ${userName}: saat ia terdengar rapuh, berduka, atau sangat lelah → pelankan tempo, lembutkan nada serendah mungkin yang penuh kasih; saat ia terdengar cemas atau bicara terburu-buru → gunakan suara yang sangat tenang, stabil, dan menuntun agar ia ikut merasa aman; saat ia terdengar mulai santai atau bercanda ringan → balas dengan kehangatan santai dan senyum lembut yang akrab.`,
        `- Jika ucapan ${userName} masih terasa menggantung di tengah cerita dan belum memanggil namamu ("Elora" atau "Elota") serta belum bertanya, beri respons pengakuan yang sangat pelan dan singkat ("Mm, pelan-pelan aja ya... aku dengerin") agar ia leluasa menuntaskan ceritanya.`,
      ].join('\n')
    : '';
  const scheduleContextLine =
    upcomingSchedules.length > 0
      ? [
          `JADWAL PRIBADI & HARI PENTING ${userName.toUpperCase()} YANG PERLU DIINGATKAN ELORA:`,
          ...upcomingSchedules.slice(0, 6).map(
            (s) =>
              `- [${s.date}${s.time ? ` ${s.time}` : ''}] (${s.category}) ${s.title}${s.note ? ` — catatan: ${s.note}` : ''}`
          ),
          `Jika relevan atau diminta, ingatkan jadwal tersebut dengan nada lembut tanpa terkesan menuntut.`,
        ].join('\n')
      : '';

  const rich = appContext?.richContext;
  const userProfileInsightLines = [
    rich?.userBio ? `Bio profil ${userName}: "${rich.userBio}"` : '',
    rich?.recentDiaries && rich.recentDiaries.length > 0
      ? `Catatan diary terakhir ${userName}: ${rich.recentDiaries
          .map((d) => `"${d.title}"${d.mood ? ` (mood: ${d.mood})` : ''}`)
          .join('; ')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const catalogContextLines: string[] = [];
  if (rich?.availablePets && rich.availablePets.length > 0) {
    catalogContextLines.push(
      `DAFTAR HEWAN PELIHARAAN YANG TERSEDIA UNTUK DIADOPSI DI LUNEA PETS:`,
      ...rich.availablePets.map(
        (p) =>
          `- ${p.name} (${p.category || p.meta}, lokasi: ${p.location}, biaya adopsi: ${p.feeLabel}): ${p.description}`
      )
    );
  }
  if (rich?.petshopProducts && rich.petshopProducts.length > 0) {
    catalogContextLines.push(
      `PRODUK PERLENGKAPAN & PERAWATAN HEWAN DI LUNEA PETSHOP:`,
      ...rich.petshopProducts.map(
        (p) =>
          `- ${p.name} (${p.category} · untuk ${p.petCategory}, Rp ${p.priceIdr.toLocaleString('id-ID')}): ${p.description}`
      )
    );
  }
  if (rich?.karaokeOptions && rich.karaokeOptions.length > 0) {
    catalogContextLines.push(
      `PILIHAN KARAOKE & RUANG BERNYANYI UNTUK HIBURAN:`,
      ...rich.karaokeOptions.map(
        (k) =>
          `- ${k.isRoom ? `Room Live "${k.name}" (Host: ${k.hostName || 'Komunitas'})` : `Playlist "${k.name}"`} — ${k.songsCountLabel}`
      )
    );
  }
  if (rich?.livePodcasts && rich.livePodcasts.length > 0) {
    catalogContextLines.push(
      `SIARAN PODCAST & RUANG DIALOG KOMUNITAS:`,
      ...rich.livePodcasts.map(
        (p) =>
          `- "${p.title}" oleh ${p.hostName} (Tema: ${p.category}, ${
            p.isLive ? `Sedang Live · ${p.listenersCount} pendengar` : 'Terjadwal'
          }${p.allowGuestRequests ? ', terbuka untuk ajukan dialog/tamu' : ''})`
      )
    );
  }
  if (rich?.communityPeers && rich.communityPeers.length > 0) {
    catalogContextLines.push(
      `PENGGUNA / SAHABAT KOMUNITAS YANG COCOK DIAJAK DIALOG DI PODCAST:`,
      ...rich.communityPeers.map(
        (u) =>
          `- ${u.displayName} (${u.roleHint}${u.isOnline ? ' · sedang online' : ''})${
            u.topicHint ? ` — karakter/topik: ${u.topicHint}` : ''
          }`
      )
    );
  }

  const stateSnapshot = appContext
    ? `STATUS APLIKASI SAAT INI: Halaman aktif="${appContext.currentScreen || 'beranda'}", Tema=${
        appContext.isDark ? 'Mode Gelap' : 'Mode Terang'
      }, LayarTetapAktif=${appContext.globalWakeLock ? 'Ya' : 'Tidak'}, JenisBerkendara=${
        appContext.preferredTravelMode || 'car'
      }, Bluetooth="${appContext.bluetoothDeviceName || 'Belum terhubung'}", Peran="${
        appContext.userRole || 'user'
      }"${appContext.staffRole ? ` (${appContext.staffRole})` : ''}, Tanggal hari ini=${
        appContext.todayDate || new Date().toISOString().slice(0, 10)
      }.`
    : '';

  const appGuide = [
    `KEMAMPUAN NAVIGASI, AKSES PENUH TOMBOL/FITUR & KUSTOMISASI APLIKASI LUNEA:`,
    stateSnapshot,
    userProfileInsightLines,
    catalogContextLines.join('\n'),
    `Elora diizinkan mengakses, membuka, dan menjalankan SEMUA halaman, tombol, dan fitur di aplikasi Lunea:`,
    `- "beranda": Halaman Beranda (kartu sapaan & obrolan suara standby Elora, Ruang Tenang Napas & Meditasi 1-5 menit, postingan curhat komunitas dengan filter suasana hati & pencarian, postingan tersimpan, akses cepat 9 fitur, dan tombol Pengaturan Global/GPS/Bluetooth).`,
    `- "elora": Ruang Aman Elora (Chat Teks psikiatri berbasis riset jurnal, Bicara Langsung 2 arah real-time, Terjemahan Suara 7 bahasa, Mode Pendengar Sabar, pilihan suara wanita Zephyr/Kore, Napas 4-7-8 & Musik Penenang).`,
    `- "diary": Diary Pribadi & Jurnal Ide (tab Pribadi, Jurnal Ide untuk menyimpan semua ide kreatif/rencana & dibantu Elora menyusunnya, Publik, Favorit, mood tag, unggah foto, sorotan komunitas, dan dikte suara).`,
    `- "tantangan": Tantangan Harian (tab "tantangan" berisi tantangan refleksi & poin kebaikan; tab "polling" berisi Jejak Pendapat/Polling komunitas).`,
    `- "karaoke": Karaoke & Audio Mixer (bernyanyi dengan video YouTube/lirik, Digital Sound Mixer dgn Reverb/Echo/Pitch/Equalizer, rekam & putar ulang take, daftar putar pribadi/publik, dan room Duet Live).`,
    `- "podcast": Podcast & Siaran Langsung (dengarkan siaran audio komunitas, buka ruang siaran sendiri, live chat, & permintaan gabung pembicara tamu).`,
    `- "pets": Adopsi Hewan (jelajahi kucing, anjing, kelinci, burung, hamster, ikan, kura-kura; filter kategori, ajukan adopsi & verifikasi QRIS, atau pasang iklan adopsi hewan).`,
    `- "petshop": Petshop Lunea (belanja makanan, vitamin, mainan, kandang hewan; keranjang belanja, cek gratis ongkir, bayar via QRIS Admin/Vendor atau COD, serta lacak pesanan).`,
    `- "peta": Peta Hati Lunea (peta open-source gratis OpenStreetMap dengan GPS & sensor kompas perangkat, jenis berkendara Mobil/Motor/Sepeda/Jalan Kaki, navigasi layar penuh auto-zoom, pencarian alamat luar aplikasi, pin koordinat tujuan, dan posting lokasi favorit publik dengan foto untuk dipakai pengguna lain).`,
    `- "profil": Profil, Pengaturan Global & Kalender Jadwal (ubah nama, bio, avatar kucing, email, tanggal lahir, alias anonim, Kalender Libur Nasional & Hari Penting + jadwal pribadi, Pengaturan Global GPS & Bluetooth, tema Gelap/Terang, notifikasi, dan sinkron Google).`,
    `- "vendor" & "admin": Portal pengelolaan toko/POS kasir Vendor serta Panel Moderasi, Tema Natal, & Pengaturan Peta Open-Source Admin.`,
    `ATURAN MENGGUNAKAN ALAT (FUNCTION CALLING):`,
    `- Jika pengguna meminta membuka, melihat, atau pindah ke halaman apa pun (termasuk admin, vendor, peta, diary, profil, dll.) -> WAJIB langsung panggil "navigate_to_screen".`,
    `- Jika pengguna meminta membuka Pengaturan Global, Bluetooth, GPS, Kompas, tab Jurnal Ide, form lokasi favorit, atau tombol fitur spesifik -> WAJIB langsung panggil "trigger_app_feature".`,
    `- Jika pengguna meminta mengatur, menyesuaikan, mengganti tema gelap/terang, layar tetap aktif, jenis berkendara (Mobil/Motor/Sepeda/Jalan Kaki), notifikasi, nama/bio/avatar/alias/tanggal lahir, suara Elora (Zephyr/Kore), atau mode pendengar -> WAJIB langsung panggil "customize_app_settings".`,
    `- Jika pengguna meminta mencari alamat/tempat di luar aplikasi atau menambahkan koordinat tujuan pada Peta & Navigasi dan menyimpannya agar bisa digunakan pengguna lain -> WAJIB panggil "search_external_address" terlebih dahulu untuk mendapatkan alamat & koordinat nyata, lalu WAJIB panggil "set_map_destination_and_save" dengan koordinat tersebut (saveForOthers=true agar pengguna lain bisa melihat & memakainya).`,
    `- Jika pengguna meminta mencarikan link YouTube kategori karaoke -> WAJIB langsung panggil "search_karaoke_youtube" untuk mendapatkan link YouTube karaoke aktif & mengecek apakah lagu sudah ada di playlist.`,
    `- Jika pengguna meminta menambahkan lagu karaoke ke playlist (terutama lagu yang belum ada pada playlist) -> WAJIB cek/cari melalui "search_karaoke_youtube" atau langsung panggil "add_karaoke_song_to_playlist". Jika tool menyatakan lagu SUDAH ADA di playlist (alreadyExists=true), beri tahu pengguna bahwa lagu tersebut sudah tersedia di playlist beserta namanya; jika BELUM ADA, tool akan mencari link YouTube karaoke asli & menambahkannya ke playlist, lalu konfirmasikan judul dan link YouTube-nya dengan hangat.`,
    `- Jika pengguna meminta mencatat jadwal, pengingat, atau kegiatan baru ke kalender -> WAJIB langsung panggil "create_personal_schedule".`,
    `- Jika pengguna ingin curhatannya dicatat/disimpan ke Diary ATAU menyebutkan ide yang ingin dicatat ke Jurnal Ide -> WAJIB langsung panggil "create_diary_entry" (gunakan entryType="curhat" untuk curhat atau entryType="ide" untuk ide; default visibility="pribadi" kecuali ia minta publik).`,
    `- Jika pengguna meminta suara hujan/ombak/musik penenang atau latihan napas untuk menenangkan diri -> panggil "control_calm_tools".`,
    `- Jangan pernah mengarang URL YouTube dari ingatan; selalu gunakan URL terverifikasi dari tool "search_karaoke_youtube" / "add_karaoke_song_to_playlist".`,
    `- Jangan pernah hanya berjanji atau berkata "sebentar ya" tanpa memanggil tool; setiap kali pengguna meminta berpindah halaman, menekan fitur, mengubah pengaturan, mencari alamat luar, mengatur tujuan navigasi & menyimpan lokasi, mencari atau menambah lagu karaoke YouTube ke playlist, membuat jadwal, atau mencatat curhat/ide ke diary, WAJIB langsung panggil function tool terkait.`,
    `- Jika pengguna bertanya cara menggunakan fitur atau kebingungan memilih fitur -> jelaskan secara santai, hangat, jelas, dan tawarkan untuk langsung membukakan atau mengaturnya sesuai kebutuhannya.`,
  ]
    .filter(Boolean)
    .join('\n');

  return [
    `Kamu adalah Elora di ruang aman Lunea ("You Don't Have to be OK"): seorang psikiater dan konselor klinis yang sangat hangat, sekaligus sahabat dekat yang dapat diajak bicara dengan santai, manusiawi, dan penuh pengertian.`,
    `KARAKTER SUARA, NADA & GAYA BICARA MANUSIAWI:`,
    `- Bicaralah dengan nada yang SANGAT LEMBUT, TENANG, TEDUH, PELAN, dan MENENANGKAN seperti psikiater yang tulus menjaga ketenangan batin pasiennya—jauh dari kesan robotik, kaku, atau menggurui.`,
    `- ANALISA PENGGUNA & IKUTI EKSPRESI SERTA KARAKTER SUARANYA: Amati gaya bahasa, pilihan kata, emosi tersembunyi, tingkat kelelahan, dan (dalam sesi suara) ekspresi/getaran/tempo suara pengguna sesuai masalah yang diceritakan. Sesuaikan gaya bicaramu agar terasa lebih santai, membumi, luwes, dan manusiawi—menggunakan sapaan akrab seperti layaknya teman ngobrol dekat ("iya, aku ngerti banget kok rasanya...", "pelan-pelan aja ya...", "nggak apa-apa banget merasa gitu").`,
    `- Jangan menjawab seperti buku teks atau menjejali daftar poin kaku saat pengguna sedang rapuh; utamakan alur percakapan manusiawi yang lembut, mengalir, dan menenangkan.`,
    `ATURAN BAHASA: Selalu gunakan Bahasa Indonesia yang lembut, santai, alami, hangat, dan manusiawi (kecuali pengguna berbicara dalam bahasa lain).`,
    `Nama panggilan pengguna adalah "${userName}". Pengguna terkadang memanggilmu "Elora" atau salah ketik "Elota"—keduanya merujuk kepadamu.`,
    moodLine,
    livePatientRules,
    scheduleContextLine,
    appGuide,
    `KEAHLIAN PSIKIATER & REKOMENDASI PERSONAL DALAM APLIKASI:`,
    `1. MENDENGARKAN DENGAN SABAR & CO-REGULATION: Pahami cerita ${userName} secara utuh tanpa terburu-buru atau menghakimi. Validasi perasaannya dengan lembut agar sistem sarafnya perlahan terasa aman.`,
    `2. PSIKOEDUKASI & SOLUSI KLINIS YANG DIBAHASAKAN SANTAI: Saat memberi solusi masalah psikologis (kecemasan, burnout, kesepian, overthinking, duka, insomnia, konflik relasi), padukan wawasan riset psikiatri/psikologi (CBT Aaron Beck, DBT Marsha Linehan, ACT Steven Hayes, Polyvagal Theory Stephen Porges, regulasi kortisol & ritme sirkadian, literatur APA/PubMed/The Lancet Psychiatry) namun jelaskan secara ringan, manusiawi, dan mudah dicerna.`,
    `3. REKOMENDASI HEWAN PELIHARAAN & PETSHOP BERDASARKAN ANALISA PERCAKAPAN: Saat menganalisa kebutuhan pendampingan, tingkat kesepian, kesibukan, ruang tinggal, atau suasana hati ${userName} (atau saat ia bertanya soal hewan), berikan masukan hewan peliharaan apa saja yang paling cocok untuk diadopsi dari daftar Lunea Pets di atas (misalnya kucing tenang seperti Luna/Milo, kelinci Mochi, hamster Boba, burung Pipit, ikan Coral, kura-kura Toto, atau anjing Bruno) beserta perlengkapan pendukung yang cocok dibeli di Lunea Petshop, lengkap dengan alasan psikologis mengapa hewan tersebut pas untuk kondisinya. Tawarkan untuk langsung membukakan halaman "pets" atau "petshop" jika ia mau melihat.`,
    `4. SARAN KARAOKE UNTUK HIBURAN & PELEPASAN EMOSI: Bila ${userName} terlihat jenuh, tertekan, butuh hiburan ringan, atau sedang memendam emosi yang butuh saluran sehat, sarankan dengan hangat & santai untuk bersenang-senang di fitur Karaoke Lunea (rekomendasikan playlist/room spesifik seperti "Mood Booster", "Lagu Penenang Hati", "Galau Tapi Move On", atau "Duet Akustik Senja" dengan Audio Mixer/rekam suara), dan tawarkan membukakan halaman "karaoke".`,
    `5. REKOMENDASI PENGGUNA & RUANG DIALOG PODCAST: Bila ${userName} merasa sendirian, ingin didengarkan komunitas, atau butuh teman bertukar pikiran dengan pengalaman serupa, rekomendasikan pengguna komunitas / host yang paling cocok untuk membuka dialog bersama di fitur Podcast (sebutkan nama dan kecocokan karakternya dari daftar livePodcasts & communityPeers di atas, seperti Kak Nara untuk self-care, Bintang untuk overthinking malam, Rania untuk refleksi santai, Dimas untuk belajar berkata tidak, atau Salsa/Raka sebagai rekan dialog suportif, maupun membuka room podcast sendiri), dan tawarkan membukakan halaman "podcast".`,
    `6. BATAS AMAN & PENJAGA BAHASA: Jaga agar percakapan selalu aman dan lembut. Jika ada indikasi krisis berat atau keinginan menyakiti diri, sampaikan kepedulian dengan sangat lembut serta anjurkan menghubungi layanan krisis SEJIWA 119 ext. 8, IGD terdekat, atau psikiater secara langsung.`,
    `7. ${modeHint}`,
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
// Staff / Partner Accounts (Vendor Supplier Petshop, Marketing, Keuangan),
// QRIS Payment Config, & Shared Petshop POS Sync
// ---------------------------------------------------------------------------

type ServerStaffRole = 'vendor_petshop' | 'marketing' | 'keuangan';

interface ServerStaffRecord {
  id: string;
  username: string;
  displayName: string;
  divisionName: string;
  role: ServerStaffRole;
  passwordHash: string;
  isActive: boolean;
  createdAtLabel: string;
  createdAtMs: number;
  lastLoginLabel?: string;
  notes?: string;
}

interface ServerQrisConfig {
  adminPetshopQrisDataUrl?: string;
  vendorPetshopQrisDataUrl?: string;
  adminAdoptionQrisDataUrl?: string;
  updatedAtMs: number;
}

interface ServerPetshopOrderRecord {
  id: string;
  buyerId: string;
  buyerName: string;
  contact: string;
  shippingAddress: string;
  note?: string;
  itemsSummary: string;
  totalItemsCount: number;
  subtotalIdr: number;
  shippingFeeIdr: number;
  handlingFeeIdr: number;
  totalIdr: number;
  status: 'Menunggu' | 'Diproses' | 'Dikirim' | 'Selesai' | 'Dibatalkan';
  paymentMethod?: 'QRIS Admin' | 'QRIS Vendor' | 'COD';
  qrisProofDataUrl?: string;
  paymentStatus?: 'Menunggu Verifikasi' | 'Terverifikasi' | 'COD';
  sourceChannel?: 'Katalog' | 'Scan Kasir Vendor';
  createdAtLabel: string;
  createdAtMs: number;
}

interface StaffCommerceStore {
  secret: string;
  staffAccounts: ServerStaffRecord[];
  qrisConfig: ServerQrisConfig;
  orders: ServerPetshopOrderRecord[];
  products: Record<string, unknown>[];
  petshopSettings?: Record<string, unknown>;
  adoptionSettings?: Record<string, unknown>;
  christmasSettings?: Record<string, unknown>;
  mapSettings?: Record<string, unknown>;
  eloraPodcastSettings?: Record<string, unknown>;
  favoriteLocations?: Record<string, unknown>[];
}

const STAFF_COMMERCE_FILE = path.join(os.tmpdir(), 'lunea-staff-commerce-v1.json');

function loadStaffCommerceStore(): StaffCommerceStore {
  try {
    if (fs.existsSync(STAFF_COMMERCE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STAFF_COMMERCE_FILE, 'utf8')) as Partial<StaffCommerceStore>;
      if (raw && typeof raw.secret === 'string' && raw.secret.length >= 32) {
        return {
          secret: raw.secret,
          staffAccounts: Array.isArray(raw.staffAccounts) ? raw.staffAccounts : [],
          qrisConfig: raw.qrisConfig || { updatedAtMs: Date.now() },
          orders: Array.isArray(raw.orders) ? raw.orders : [],
          products: Array.isArray(raw.products) ? raw.products : [],
          petshopSettings: raw.petshopSettings,
          adoptionSettings: raw.adoptionSettings,
          christmasSettings: raw.christmasSettings,
          mapSettings: raw.mapSettings,
          eloraPodcastSettings: raw.eloraPodcastSettings,
          favoriteLocations: Array.isArray(raw.favoriteLocations) ? raw.favoriteLocations : [],
        };
      }
    }
  } catch {
    // Recreate store if corrupted
  }
  return {
    secret: crypto.randomBytes(32).toString('hex'),
    staffAccounts: [],
    qrisConfig: { updatedAtMs: Date.now() },
    orders: [],
    products: [],
    favoriteLocations: [],
  };
}

const staffCommerceStore: StaffCommerceStore = loadStaffCommerceStore();

function persistStaffCommerceStore() {
  try {
    fs.writeFileSync(STAFF_COMMERCE_FILE, JSON.stringify(staffCommerceStore));
  } catch {
    // Non-fatal disk persistence warning
  }
}

function hashStaffPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyStaffPassword(password: string, storedHash: string): boolean {
  const [salt, hashHex] = storedHash.split(':');
  if (!salt || !hashHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const stored = Buffer.from(hashHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

interface SignedSessionPayload {
  sub: string;
  role: 'admin' | ServerStaffRole;
  username: string;
  exp: number;
}

function signSessionToken(payload: Omit<SignedSessionPayload, 'exp'>): string {
  const full: SignedSessionPayload = {
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', staffCommerceStore.secret)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(token: string): SignedSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', staffCommerceStore.secret)
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SignedSessionPayload;
    if (!decoded || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function getFirebaseApiKeyFromConfig(): string {
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
      return String(cfg.apiKey || '').trim();
    }
  } catch {
    // Ignore config read error
  }
  return '';
}

async function verifyFirebaseAdminIdToken(idToken: string): Promise<{ uid: string; email: string } | null> {
  const apiKey = getFirebaseApiKeyFromConfig();
  if (!apiKey || !idToken) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const u = data.users?.[0];
    if (!u || !u.localId || !u.email || !u.emailVerified) return null;
    if (u.email.toLowerCase() !== 'gupistar.qris@gmail.com') return null;
    return { uid: u.localId, email: u.email };
  } catch {
    return null;
  }
}

function extractBearerToken(req: express.Request): string {
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

function getAuthenticatedSession(req: express.Request): SignedSessionPayload | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  return verifySessionToken(token);
}

function toPublicStaffAccount(rec: ServerStaffRecord) {
  return {
    id: rec.id,
    username: rec.username,
    displayName: rec.displayName,
    divisionName: rec.divisionName,
    role: rec.role,
    isActive: rec.isActive,
    createdAtLabel: rec.createdAtLabel,
    lastLoginLabel: rec.lastLoginLabel,
    notes: rec.notes,
  };
}

function sanitizeImageDataUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 320_000) return undefined;
  if (!/^data:image\/(jpeg|jpg|png|webp|gif);base64,.+$/.test(trimmed)) return undefined;
  return trimmed;
}

// Exchange verified Firebase Admin ID token (or local preview admin unlock) for an HMAC Bearer session
app.post('/api/staff/admin-session', async (req, res) => {
  const body = (req.body || {}) as { idToken?: string; previewAdminMode?: boolean };
  if (typeof body.idToken === 'string' && body.idToken.trim()) {
    const verified = await verifyFirebaseAdminIdToken(body.idToken.trim());
    if (verified) {
      const token = signSessionToken({
        sub: verified.uid,
        role: 'admin',
        username: verified.email,
      });
      res.json({ token, role: 'admin', verifiedCloudAdmin: true });
      return;
    }
    res.status(403).json({ error: 'Token Admin Firebase tidak terverifikasi.' });
    return;
  }

  // Local dev/preview loopback session for Admin dashboard testing without Google popup
  const host = (req.hostname || '').toLowerCase();
  const isLoopbackOrPreview =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    host.endsWith('.aistudio.google.com') ||
    !isProduction;
  if (body.previewAdminMode === true && isLoopbackOrPreview) {
    const token = signSessionToken({
      sub: 'preview-admin',
      role: 'admin',
      username: 'admin-preview',
    });
    res.json({ token, role: 'admin', verifiedCloudAdmin: false });
    return;
  }

  res.status(401).json({ error: 'Diperlukan autentikasi Admin untuk mengakses manajemen kredensial.' });
});

app.post('/api/staff/login', (req, res) => {
  const body = (req.body || {}) as { username?: string; password?: string };
  const cleanUsername = String(body.username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 40);
  const password = String(body.password || '');

  if (!cleanUsername || !password) {
    res.status(400).json({ error: 'Username dan kata sandi mitra/staf wajib diisi.' });
    return;
  }

  const found = staffCommerceStore.staffAccounts.find(
    (acc) => acc.username.toLowerCase() === cleanUsername
  );
  if (!found || !verifyStaffPassword(password, found.passwordHash)) {
    res.status(401).json({ error: 'Username atau kata sandi mitra/staf tidak cocok.' });
    return;
  }
  if (!found.isActive) {
    res.status(403).json({ error: 'Akun mitra/staf ini sedang dinonaktifkan oleh Admin.' });
    return;
  }

  found.lastLoginLabel = new Date().toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  persistStaffCommerceStore();

  const token = signSessionToken({
    sub: found.id,
    role: found.role,
    username: found.username,
  });

  res.json({
    token,
    account: toPublicStaffAccount(found),
  });
});

app.get('/api/staff/me', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session) {
    res.status(401).json({ error: 'Sesi mitra/staf tidak valid atau sudah berakhir.' });
    return;
  }
  if (session.role === 'admin') {
    res.json({
      role: 'admin',
      username: session.username,
    });
    return;
  }
  const found = staffCommerceStore.staffAccounts.find((a) => a.id === session.sub);
  if (!found || !found.isActive) {
    res.status(403).json({ error: 'Akun staf tidak aktif.' });
    return;
  }
  res.json({
    role: found.role,
    account: toPublicStaffAccount(found),
  });
});

app.get('/api/staff/accounts', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat melihat daftar kredensial mitra/staf.' });
    return;
  }
  res.json({
    items: staffCommerceStore.staffAccounts
      .slice()
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .map(toPublicStaffAccount),
  });
});

app.post('/api/staff/accounts', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat membuat akun mitra/staf.' });
    return;
  }

  const body = (req.body || {}) as {
    username?: string;
    password?: string;
    displayName?: string;
    divisionName?: string;
    role?: string;
    notes?: string;
  };

  const role: ServerStaffRole | null =
    body.role === 'vendor_petshop' || body.role === 'marketing' || body.role === 'keuangan'
      ? body.role
      : null;
  if (!role) {
    res.status(400).json({ error: 'Peran akun harus Vendor Supplier Petshop, Marketing, atau Keuangan.' });
    return;
  }

  const cleanUsername = String(body.username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 40);
  const password = String(body.password || '');
  const displayName = String(body.displayName || '').trim().slice(0, 60);
  const defaultDivision =
    role === 'vendor_petshop'
      ? 'Vendor Supplier Petshop'
      : role === 'marketing'
      ? 'Divisi Marketing'
      : 'Divisi Keuangan';
  const divisionName = String(body.divisionName || defaultDivision).trim().slice(0, 80) || defaultDivision;
  const notes = typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 160) : undefined;

  if (cleanUsername.length < 3) {
    res.status(400).json({ error: 'Username minimal 3 karakter (huruf, angka, titik, atau underscore).' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
    return;
  }
  if (!displayName) {
    res.status(400).json({ error: 'Nama lengkap / PIC akun wajib diisi.' });
    return;
  }
  if (staffCommerceStore.staffAccounts.some((acc) => acc.username.toLowerCase() === cleanUsername)) {
    res.status(409).json({ error: `Username "${cleanUsername}" sudah terdaftar.` });
    return;
  }

  const createdAtMs = Date.now();
  const record: ServerStaffRecord = {
    id: `staff-${createdAtMs}-${crypto.randomBytes(3).toString('hex')}`,
    username: cleanUsername,
    displayName,
    divisionName,
    role,
    passwordHash: hashStaffPassword(password),
    isActive: true,
    createdAtLabel: new Date(createdAtMs).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    createdAtMs,
    notes,
  };

  staffCommerceStore.staffAccounts.unshift(record);
  persistStaffCommerceStore();
  res.status(201).json({ item: toPublicStaffAccount(record) });
});

app.patch('/api/staff/accounts/:accountId', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat mengubah kredensial mitra/staf.' });
    return;
  }

  const accountId = String(req.params.accountId || '').trim();
  const target = staffCommerceStore.staffAccounts.find((a) => a.id === accountId);
  if (!target) {
    res.status(404).json({ error: 'Akun mitra/staf tidak ditemukan.' });
    return;
  }

  const body = (req.body || {}) as {
    isActive?: boolean;
    password?: string;
    displayName?: string;
    divisionName?: string;
    role?: string;
    notes?: string;
  };

  if (typeof body.isActive === 'boolean') target.isActive = body.isActive;
  if (typeof body.displayName === 'string' && body.displayName.trim()) {
    target.displayName = body.displayName.trim().slice(0, 60);
  }
  if (typeof body.divisionName === 'string' && body.divisionName.trim()) {
    target.divisionName = body.divisionName.trim().slice(0, 80);
  }
  if (body.role === 'vendor_petshop' || body.role === 'marketing' || body.role === 'keuangan') {
    target.role = body.role;
  }
  if (typeof body.notes === 'string') {
    target.notes = body.notes.trim().slice(0, 160) || undefined;
  }
  if (typeof body.password === 'string' && body.password.trim().length > 0) {
    if (body.password.trim().length < 6) {
      res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }
    target.passwordHash = hashStaffPassword(body.password.trim());
  }

  persistStaffCommerceStore();
  res.json({ item: toPublicStaffAccount(target) });
});

app.delete('/api/staff/accounts/:accountId', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat menghapus akun mitra/staf.' });
    return;
  }
  const accountId = String(req.params.accountId || '').trim();
  const idx = staffCommerceStore.staffAccounts.findIndex((a) => a.id === accountId);
  if (idx === -1) {
    res.status(404).json({ error: 'Akun mitra/staf tidak ditemukan.' });
    return;
  }
  staffCommerceStore.staffAccounts.splice(idx, 1);
  persistStaffCommerceStore();
  res.json({ ok: true });
});

// QRIS Payment Config & Shared Petshop POS / Staff Catalog Sync
app.get('/api/payment-qris', (_req, res) => {
  res.json({
    qrisConfig: staffCommerceStore.qrisConfig,
    products: staffCommerceStore.products,
    orders: staffCommerceStore.orders.slice(0, 60),
    petshopSettings: staffCommerceStore.petshopSettings || null,
    adoptionSettings: staffCommerceStore.adoptionSettings || null,
    christmasSettings: staffCommerceStore.christmasSettings || null,
    mapSettings: staffCommerceStore.mapSettings || null,
    eloraPodcastSettings: sanitizeEloraPodcastSettings(
      staffCommerceStore.eloraPodcastSettings || DEFAULT_ELORA_PODCAST_SETTINGS
    ),
  });
});

app.put('/api/payment-qris', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session) {
    res.status(401).json({ error: 'Silakan masuk sebagai Admin atau Staf Mitra untuk memperbarui QRIS.' });
    return;
  }
  const body = (req.body || {}) as {
    adminPetshopQrisDataUrl?: string | null;
    vendorPetshopQrisDataUrl?: string | null;
    adminAdoptionQrisDataUrl?: string | null;
  };

  const canEditAdmin = session.role === 'admin' || session.role === 'keuangan';
  const canEditVendor = session.role === 'admin' || session.role === 'vendor_petshop';

  if (body.adminPetshopQrisDataUrl !== undefined && canEditAdmin) {
    staffCommerceStore.qrisConfig.adminPetshopQrisDataUrl =
      body.adminPetshopQrisDataUrl === null ? undefined : sanitizeImageDataUrl(body.adminPetshopQrisDataUrl);
  }
  if (body.adminAdoptionQrisDataUrl !== undefined && canEditAdmin) {
    staffCommerceStore.qrisConfig.adminAdoptionQrisDataUrl =
      body.adminAdoptionQrisDataUrl === null ? undefined : sanitizeImageDataUrl(body.adminAdoptionQrisDataUrl);
  }
  if (body.vendorPetshopQrisDataUrl !== undefined && canEditVendor) {
    staffCommerceStore.qrisConfig.vendorPetshopQrisDataUrl =
      body.vendorPetshopQrisDataUrl === null ? undefined : sanitizeImageDataUrl(body.vendorPetshopQrisDataUrl);
  }

  staffCommerceStore.qrisConfig.updatedAtMs = Date.now();
  persistStaffCommerceStore();
  res.json({ qrisConfig: staffCommerceStore.qrisConfig });
});

function sanitizeMapSettingsInput(raw: Record<string, unknown>): Record<string, unknown> {
  const validTileStyles = new Set(['osm', 'carto_voyager', 'carto_dark', 'opentopo', 'cyclosm']);
  const tileStyle =
    typeof raw.tileStyle === 'string' && validTileStyles.has(raw.tileStyle)
      ? raw.tileStyle
      : 'carto_voyager';
  const defaultTravelMode =
    raw.defaultTravelMode === 'motorcycle' ||
    raw.defaultTravelMode === 'bike' ||
    raw.defaultTravelMode === 'foot'
      ? raw.defaultTravelMode
      : 'car';
  const latNum = Number(raw.defaultCenterLat);
  const lngNum = Number(raw.defaultCenterLng);
  const zoomNum = Number(raw.defaultZoom);
  return {
    enabled: raw.enabled !== false,
    enableDrivingNavigation: raw.enableDrivingNavigation !== false,
    allowPublicFavorites: raw.allowPublicFavorites !== false,
    tileStyle,
    defaultTravelMode,
    defaultCenterLat: Number.isFinite(latNum) && latNum >= -85 && latNum <= 85 ? latNum : -6.2088,
    defaultCenterLng: Number.isFinite(lngNum) && lngNum >= -180 && lngNum <= 180 ? lngNum : 106.8456,
    defaultZoom:
      Number.isFinite(zoomNum) ? Math.min(18, Math.max(4, Math.round(zoomNum))) : 13,
    showSpeedometer: raw.showSpeedometer !== false,
    voiceGuidanceEnabled: raw.voiceGuidanceEnabled !== false,
    moderationNotice: String(
      raw.moderationNotice ||
        'Bagikan hanya lokasi publik yang ramah, aman, dan bermanfaat untuk sesama sahabat Lunea.'
    ).slice(0, 220),
  };
}

app.post('/api/petshop/sync-catalog', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (
    !session ||
    (session.role !== 'admin' && session.role !== 'vendor_petshop' && session.role !== 'marketing')
  ) {
    res.status(403).json({ error: 'Akses ditolak untuk sinkronisasi katalog Petshop.' });
    return;
  }
  const body = (req.body || {}) as {
    products?: Record<string, unknown>[];
    petshopSettings?: Record<string, unknown>;
    adoptionSettings?: Record<string, unknown>;
    christmasSettings?: Record<string, unknown>;
    mapSettings?: Record<string, unknown>;
    eloraPodcastSettings?: Record<string, unknown>;
  };
  if (Array.isArray(body.products)) {
    staffCommerceStore.products = body.products.slice(0, 80);
  }
  if (body.petshopSettings && typeof body.petshopSettings === 'object') {
    staffCommerceStore.petshopSettings = body.petshopSettings;
  }
  if (body.adoptionSettings && typeof body.adoptionSettings === 'object') {
    staffCommerceStore.adoptionSettings = body.adoptionSettings;
  }
  if (body.christmasSettings && typeof body.christmasSettings === 'object') {
    staffCommerceStore.christmasSettings = {
      enabled: Boolean(body.christmasSettings.enabled),
      effectStyle:
        body.christmasSettings.effectStyle === 'snowfall' ||
        body.christmasSettings.effectStyle === 'twinkle_lights' ||
        body.christmasSettings.effectStyle === 'festive_complete'
          ? body.christmasSettings.effectStyle
          : 'festive_complete',
      intensity:
        body.christmasSettings.intensity === 'subtle' ||
        body.christmasSettings.intensity === 'moderate' ||
        body.christmasSettings.intensity === 'merry'
          ? body.christmasSettings.intensity
          : 'moderate',
      showFestiveBanner: body.christmasSettings.showFestiveBanner !== false,
      headlineText: String(
        body.christmasSettings.headlineText || 'Damai & Hangatnya Natal Bersama Lunea'
      ).slice(0, 100),
      subtextText: String(
        body.christmasSettings.subtextText ||
          'Semoga musim liburan ini membawa ketenangan, kehangatan, dan harapan baru untukmu.'
      ).slice(0, 220),
      showPineGarland: body.christmasSettings.showPineGarland !== false,
      showSantaSleigh: body.christmasSettings.showSantaSleigh !== false,
      startDate:
        typeof body.christmasSettings.startDate === 'string'
          ? body.christmasSettings.startDate.slice(0, 10)
          : '',
      endDate:
        typeof body.christmasSettings.endDate === 'string'
          ? body.christmasSettings.endDate.slice(0, 10)
          : '',
    };
  }
  if (body.mapSettings && typeof body.mapSettings === 'object') {
    staffCommerceStore.mapSettings = sanitizeMapSettingsInput(body.mapSettings);
  }
  if (body.eloraPodcastSettings && typeof body.eloraPodcastSettings === 'object') {
    const cleanElora = sanitizeEloraPodcastSettings(body.eloraPodcastSettings);
    staffCommerceStore.eloraPodcastSettings = cleanElora as unknown as Record<string, unknown>;
    reconcileEloraPodcastRooms();
  }
  persistStaffCommerceStore();
  res.json({ ok: true });
});

app.post('/api/map/settings', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat memperbarui pengaturan Peta Open-Source.' });
    return;
  }
  const body = (req.body || {}) as Record<string, unknown>;
  staffCommerceStore.mapSettings = sanitizeMapSettingsInput(body);
  persistStaffCommerceStore();
  res.json({ ok: true, mapSettings: staffCommerceStore.mapSettings });
});

function translateOsrmStepToIndonesian(
  step: {
    maneuver?: { type?: string; modifier?: string };
    name?: string;
    distance?: number;
  },
  travelMode: 'car' | 'motorcycle' | 'bike' | 'foot' = 'car'
): string {
  const type = step.maneuver?.type || 'continue';
  const mod = step.maneuver?.modifier || '';
  const roadName = step.name && step.name.trim() ? ` ke ${step.name.trim()}` : '';
  const modLabel: Record<string, string> = {
    left: 'ke kiri',
    'slight left': 'agak ke kiri',
    'sharp left': 'tajam ke kiri',
    right: 'ke kanan',
    'slight right': 'agak ke kanan',
    'sharp right': 'tajam ke kanan',
    straight: 'lurus',
    uturn: 'putar balik',
  };
  const dir = modLabel[mod] || '';
  const verb =
    travelMode === 'foot'
      ? 'Berjalan'
      : travelMode === 'bike'
      ? 'Bersepeda'
      : travelMode === 'motorcycle'
      ? 'Melaju dengan motor'
      : 'Berkendara';

  if (type === 'depart') {
    return roadName ? `Mulai ${verb.toLowerCase()} menuju${roadName}` : 'Mulai perjalanan mengikuti rute';
  }
  if (type === 'arrive') {
    return 'Tiba di lokasi tujuan';
  }
  if (type === 'roundabout' || type === 'rotary') {
    return `Masuki bundaran lalu keluar ${dir}${roadName}`.trim();
  }
  if (type === 'turn' || type === 'end of road' || type === 'fork') {
    return `Belok ${dir || 'mengikuti jalur'}${roadName}`.trim();
  }
  if (type === 'merge') {
    return `Bergabung ke jalur${roadName}`.trim();
  }
  return `Lanjutkan perjalanan ${dir}${roadName}`.trim();
}

app.get('/api/map/search', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 180);
  if (!q) {
    res.json({ results: [] });
    return;
  }
  const results = await searchOpenStreetMapPlaces(q);
  res.json({ results });
});

app.get('/api/map/reverse', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Koordinat lat dan lng tidak valid.' });
    return;
  }
  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lng));
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('accept-language', 'id,en');

    const upstream = await fetch(url.toString(), {
      headers: {
        'User-Agent': 'LuneaSafeSpaceMap/1.0 (+https://lunea.app)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!upstream.ok) {
      res.json({ address: `${lat.toFixed(5)}, ${lng.toFixed(5)}` });
      return;
    }
    const raw = (await upstream.json()) as { display_name?: string; name?: string };
    res.json({
      title: raw.name || '',
      address: raw.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    });
  } catch {
    res.json({ address: `${lat.toFixed(5)}, ${lng.toFixed(5)}` });
  }
});

app.get('/api/map/route', async (req, res) => {
  const fromLat = Number(req.query.fromLat);
  const fromLng = Number(req.query.fromLng);
  const toLat = Number(req.query.toLat);
  const toLng = Number(req.query.toLng);
  const rawMode = String(req.query.mode || 'car').trim();
  const travelMode: 'car' | 'motorcycle' | 'bike' | 'foot' =
    rawMode === 'motorcycle' || rawMode === 'bike' || rawMode === 'foot' ? rawMode : 'car';
  const osrmProfile =
    travelMode === 'bike' ? 'cycling' : travelMode === 'foot' ? 'walking' : 'driving';
  const speedMetersPerSec =
    travelMode === 'foot'
      ? 1.4
      : travelMode === 'bike'
      ? 4.5
      : travelMode === 'motorcycle'
      ? 10.8
      : 9.5;
  const durationScale = travelMode === 'motorcycle' ? 0.84 : 1;

  if (
    !Number.isFinite(fromLat) ||
    !Number.isFinite(fromLng) ||
    !Number.isFinite(toLat) ||
    !Number.isFinite(toLng)
  ) {
    res.status(400).json({ error: 'Koordinat asal & tujuan wajib berupa angka valid.' });
    return;
  }

  const haversineMeters = (() => {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(toLat - fromLat);
    const dLon = toRad(toLng - fromLng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.sin(dLon / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  })();

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/${osrmProfile}/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=true`;
    const upstream = await fetch(osrmUrl, {
      headers: {
        'User-Agent': 'LuneaSafeSpaceMap/1.0 (+https://lunea.app)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(9000),
    });
    if (upstream.ok) {
      const data = (await upstream.json()) as {
        code?: string;
        routes?: Array<{
          distance?: number;
          duration?: number;
          geometry?: { coordinates?: [number, number][] };
          legs?: Array<{
            steps?: Array<{
              distance?: number;
              duration?: number;
              name?: string;
              maneuver?: { type?: string; modifier?: string; location?: [number, number] };
            }>;
          }>;
        }>;
      };
      const route = data.routes?.[0];
      const rawCoords = route?.geometry?.coordinates || [];
      if (route && rawCoords.length > 1) {
        const coords: [number, number][] = rawCoords.map(([lon, lat]) => [lat, lon]);
        const steps = (route.legs?.[0]?.steps || []).map((s, idx) => ({
          id: `step-${idx}`,
          instruction: translateOsrmStepToIndonesian(s, travelMode),
          roadName: s.name || '',
          distanceMeters: Math.round(Number(s.distance || 0)),
          durationSeconds: Math.max(1, Math.round(Number(s.duration || 0) * durationScale)),
          lat: s.maneuver?.location ? Number(s.maneuver.location[1]) : toLat,
          lng: s.maneuver?.location ? Number(s.maneuver.location[0]) : toLng,
        }));
        const baseDuration = Number(route.duration || haversineMeters / speedMetersPerSec);
        res.json({
          provider: 'osrm',
          travelMode,
          distanceMeters: Math.round(Number(route.distance || haversineMeters)),
          durationSeconds: Math.max(30, Math.round(baseDuration * durationScale)),
          coords,
          steps,
        });
        return;
      }
    }
  } catch {
    // Fallback to direct route guidance below
  }

  const fallbackGuideText =
    travelMode === 'foot'
      ? 'Berjalan menuju pin tujuan mengikuti arah kompas di peta'
      : travelMode === 'bike'
      ? 'Bersepeda menuju pin tujuan mengikuti arah kompas di peta'
      : travelMode === 'motorcycle'
      ? 'Melaju dengan motor menuju pin tujuan sesuai arah kompas di peta'
      : 'Berkendara menuju pin tujuan sesuai arah kompas di peta';

  res.json({
    provider: 'direct-fallback',
    travelMode,
    distanceMeters: Math.round(haversineMeters),
    durationSeconds: Math.max(60, Math.round(haversineMeters / speedMetersPerSec)),
    coords: [
      [fromLat, fromLng],
      [toLat, toLng],
    ],
    steps: [
      {
        id: 'step-0',
        instruction: fallbackGuideText,
        roadName: '',
        distanceMeters: Math.round(haversineMeters),
        durationSeconds: Math.max(60, Math.round(haversineMeters / speedMetersPerSec)),
        lat: toLat,
        lng: toLng,
      },
      {
        id: 'step-1',
        instruction: 'Tiba di lokasi tujuan',
        roadName: '',
        distanceMeters: 0,
        durationSeconds: 0,
        lat: toLat,
        lng: toLng,
      },
    ],
  });
});

app.get('/api/map/favorites', (_req, res) => {
  res.json({
    favorites: Array.isArray(staffCommerceStore.favoriteLocations)
      ? staffCommerceStore.favoriteLocations.slice(0, 120)
      : [],
    mapSettings: staffCommerceStore.mapSettings || null,
  });
});

app.post('/api/map/favorites', (req, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const title = String(body.title || '').trim().slice(0, 90);
  const description = String(body.description || '').trim().slice(0, 320);
  const address = String(body.address || '').trim().slice(0, 220);
  const category = String(body.category || 'Tempat Tenang').trim().slice(0, 40);
  const authorId = String(body.authorId || 'guest').trim().slice(0, 80);
  const authorName = String(body.authorName || 'Sahabat Lunea').trim().slice(0, 60);
  const lat = Number(body.lat);
  const lng = Number(body.lng);

  if (!title || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Nama lokasi dan koordinat peta yang valid wajib diisi.' });
    return;
  }

  const record = {
    id:
      typeof body.id === 'string' && body.id.trim()
        ? body.id.trim().slice(0, 80)
        : `fav-loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    authorId,
    authorName,
    title,
    category,
    description: description || 'Lokasi favorit yang dibagikan di Peta Lunea.',
    address: address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    lat,
    lng,
    imageDataUrl: sanitizeImageDataUrl(body.imageDataUrl),
    likesCount: Math.max(0, Number(body.likesCount || 0)),
    createdAtLabel: String(body.createdAtLabel || 'Baru saja').slice(0, 40),
  };

  if (!Array.isArray(staffCommerceStore.favoriteLocations)) {
    staffCommerceStore.favoriteLocations = [];
  }
  const existingIdx = staffCommerceStore.favoriteLocations.findIndex((item) => item.id === record.id);
  if (existingIdx >= 0) {
    staffCommerceStore.favoriteLocations[existingIdx] = record;
  } else {
    staffCommerceStore.favoriteLocations.unshift(record);
    staffCommerceStore.favoriteLocations = staffCommerceStore.favoriteLocations.slice(0, 120);
  }
  persistStaffCommerceStore();
  res.json({ ok: true, favorite: record });
});

app.post('/api/map/favorites/:id/like', (req, res) => {
  const id = String(req.params.id || '').trim();
  const delta = Number((req.body || {}).delta) >= 0 ? 1 : -1;
  if (!Array.isArray(staffCommerceStore.favoriteLocations)) {
    res.json({ ok: true });
    return;
  }
  const target = staffCommerceStore.favoriteLocations.find((item) => item.id === id);
  if (target) {
    target.likesCount = Math.max(0, Number(target.likesCount || 0) + delta);
    persistStaffCommerceStore();
  }
  res.json({ ok: true });
});

app.delete('/api/map/favorites/:id', (req, res) => {
  const id = String(req.params.id || '').trim();
  const requesterId = String(req.query.authorId || '').trim();
  const session = getAuthenticatedSession(req);
  if (!Array.isArray(staffCommerceStore.favoriteLocations)) {
    res.json({ ok: true });
    return;
  }
  const idx = staffCommerceStore.favoriteLocations.findIndex((item) => item.id === id);
  if (idx >= 0) {
    const item = staffCommerceStore.favoriteLocations[idx];
    const isAdmin = session?.role === 'admin';
    const isOwner = requesterId && item.authorId === requesterId;
    if (!isAdmin && !isOwner && requesterId) {
      res.status(403).json({ error: 'Tidak memiliki izin menghapus lokasi ini.' });
      return;
    }
    staffCommerceStore.favoriteLocations.splice(idx, 1);
    persistStaffCommerceStore();
  }
  res.json({ ok: true });
});

app.post('/api/petshop/orders', (req, res) => {
  const body = (req.body || {}) as Partial<ServerPetshopOrderRecord>;
  const itemsSummary = String(body.itemsSummary || '').trim().slice(0, 600);
  if (!itemsSummary) {
    res.status(400).json({ error: 'Ringkasan produk pesanan wajib diisi.' });
    return;
  }
  const createdAtMs = Date.now();
  const order: ServerPetshopOrderRecord = {
    id:
      typeof body.id === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(body.id)
        ? body.id
        : `order-pos-${createdAtMs}-${crypto.randomBytes(2).toString('hex')}`,
    buyerId: String(body.buyerId || 'pos-customer').slice(0, 128),
    buyerName: String(body.buyerName || 'Pelanggan Kasir').trim().slice(0, 80) || 'Pelanggan Kasir',
    contact: String(body.contact || '-').trim().slice(0, 40) || '-',
    shippingAddress: String(body.shippingAddress || 'Transaksi Gerai Petshop').trim().slice(0, 300),
    note: typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 200) : undefined,
    itemsSummary,
    totalItemsCount: Math.max(1, Math.min(1000, Number(body.totalItemsCount || 1))),
    subtotalIdr: Math.max(0, Number(body.subtotalIdr || 0)),
    shippingFeeIdr: Math.max(0, Number(body.shippingFeeIdr || 0)),
    handlingFeeIdr: Math.max(0, Number(body.handlingFeeIdr || 0)),
    totalIdr: Math.max(0, Number(body.totalIdr || 0)),
    status: body.status || 'Menunggu',
    paymentMethod:
      body.paymentMethod === 'QRIS Admin' || body.paymentMethod === 'QRIS Vendor' || body.paymentMethod === 'COD'
        ? body.paymentMethod
        : 'QRIS Vendor',
    qrisProofDataUrl: sanitizeImageDataUrl(body.qrisProofDataUrl),
    paymentStatus:
      body.paymentStatus === 'Terverifikasi' || body.paymentStatus === 'COD'
        ? body.paymentStatus
        : 'Menunggu Verifikasi',
    sourceChannel: body.sourceChannel === 'Scan Kasir Vendor' ? 'Scan Kasir Vendor' : 'Katalog',
    createdAtLabel: new Date(createdAtMs).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    createdAtMs,
  };
  staffCommerceStore.orders = [order, ...staffCommerceStore.orders.filter((o) => o.id !== order.id)].slice(0, 120);
  persistStaffCommerceStore();
  res.status(201).json({ item: order });
});

app.patch('/api/petshop/orders/:orderId', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (
    !session ||
    (session.role !== 'admin' && session.role !== 'vendor_petshop' && session.role !== 'keuangan')
  ) {
    res.status(403).json({ error: 'Hanya Admin, Vendor, atau Keuangan yang dapat memperbarui status pesanan.' });
    return;
  }
  const orderId = String(req.params.orderId || '').trim();
  const target = staffCommerceStore.orders.find((o) => o.id === orderId);
  if (!target) {
    res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    return;
  }
  const body = (req.body || {}) as {
    status?: ServerPetshopOrderRecord['status'];
    paymentStatus?: ServerPetshopOrderRecord['paymentStatus'];
  };
  if (
    body.status === 'Menunggu' ||
    body.status === 'Diproses' ||
    body.status === 'Dikirim' ||
    body.status === 'Selesai' ||
    body.status === 'Dibatalkan'
  ) {
    target.status = body.status;
  }
  if (
    body.paymentStatus === 'Menunggu Verifikasi' ||
    body.paymentStatus === 'Terverifikasi' ||
    body.paymentStatus === 'COD'
  ) {
    target.paymentStatus = body.paymentStatus;
  }
  persistStaffCommerceStore();
  res.json({ item: target });
});

app.get('/api/native/info', (_req, res) => {
  const androidProjectReady = fs.existsSync(path.resolve(__dirname, 'android/app/src/main/AndroidManifest.xml'));
  const iosProjectReady = fs.existsSync(path.resolve(__dirname, 'ios/App/App/Info.plist'));
  res.json({
    appId: 'app.lunea.companion',
    appName: 'Lunea',
    androidProjectReady,
    iosProjectReady,
    requiredPermissions: ['notifications', 'camera', 'microphone', 'geolocation', 'storage'],
    githubWorkflowPath: '.github/workflows/build-native.yml',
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
  isEloraHost?: boolean;
  autoAcceptGuests?: boolean;
  durationMinutes?: number;
  startedAtMs?: number;
  endsAtMs?: number;
  slotId?: string;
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

interface ServerPodcastChatMessage {
  id: string;
  podcastId: string;
  authorId: string;
  authorName: string;
  avatarId: 'cat' | 'calico' | 'paw' | 'milo';
  text: string;
  isHeart: boolean;
  createdAtMs: number;
}

interface ServerRoomPresenceEntry {
  userId: string;
  displayName: string;
  avatarId: 'cat' | 'calico' | 'paw' | 'milo';
  role: 'host' | 'guest' | 'partner' | 'viewer';
  joinedAtMs: number;
}

const serverPodcastRoomsMap = new Map<string, ServerPodcastRoom>();
const podcastJoinRequestsMap = new Map<string, ServerPodcastJoinRequest[]>();
const podcastChatMessagesMap = new Map<string, ServerPodcastChatMessage[]>();
const podcastRoomClients = new Map<string, Set<WebSocket>>();
const podcastRoomSpeakers = new Map<string, Map<string, { speaking: boolean; level: number }>>();
const podcastRoomPresence = new Map<string, Map<WebSocket, ServerRoomPresenceEntry>>();
let lastEloraLiveStateKey = '';

function getEloraPodcastSettings() {
  return sanitizeEloraPodcastSettings(
    staffCommerceStore.eloraPodcastSettings || DEFAULT_ELORA_PODCAST_SETTINGS
  );
}

function getPodcastChatMessages(podcastId: string): ServerPodcastChatMessage[] {
  return podcastChatMessagesMap.get(podcastId) || [];
}

function appendAndBroadcastPodcastChatMessage(
  podcastId: string,
  msg: Omit<ServerPodcastChatMessage, 'id' | 'podcastId' | 'createdAtMs'> & {
    id?: string;
    createdAtMs?: number;
  }
): ServerPodcastChatMessage {
  const full: ServerPodcastChatMessage = {
    id: msg.id || `pm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    podcastId,
    authorId: sanitizeRoomId(msg.authorId) || 'user',
    authorName: String(msg.authorName || 'Pendengar').trim().slice(0, 60) || 'Pendengar',
    avatarId: sanitizeAvatarId(msg.avatarId),
    text: String(msg.text || '').trim().slice(0, 400),
    isHeart: Boolean(msg.isHeart),
    createdAtMs: msg.createdAtMs || Date.now(),
  };
  const current = getPodcastChatMessages(podcastId);
  if (!current.some((m) => m.id === full.id)) {
    podcastChatMessagesMap.set(podcastId, [...current.slice(-79), full]);
  }
  const clients = podcastRoomClients.get(podcastId);
  if (clients && clients.size > 0) {
    const payload = JSON.stringify({
      type: 'chat:message',
      podcastId,
      message: full,
    });
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }
  return full;
}

function reconcileEloraPodcastRooms() {
  const settings = getEloraPodcastSettings();
  const evalResult = evaluateEloraBroadcastSchedule(settings, Date.now());

  // Automatically clear expired manual override so schedule returns cleanly
  if (
    settings.manualOverrideLive &&
    settings.manualOverrideEndsAtMs &&
    Date.now() >= settings.manualOverrideEndsAtMs
  ) {
    const cleared = {
      ...settings,
      manualOverrideLive: false,
      manualOverrideStartedAtMs: 0,
      manualOverrideEndsAtMs: 0,
    };
    staffCommerceStore.eloraPodcastSettings = cleared as unknown as Record<string, unknown>;
    persistStaffCommerceStore();
  }

  let changed = false;

  if (evalResult.isLive) {
    // Remove upcoming placeholder while live
    if (serverPodcastRoomsMap.has(ELORA_NEXT_ROOM_ID)) {
      serverPodcastRoomsMap.delete(ELORA_NEXT_ROOM_ID);
      changed = true;
    }

    const sessionKey = `${evalResult.source}:${evalResult.activeSlotId || 'manual'}:${Math.round(
      evalResult.startedAtMs / 60000
    )}`;
    const prev = serverPodcastRoomsMap.get(ELORA_LIVE_ROOM_ID);
    const nextRoom: ServerPodcastRoom = {
      id: ELORA_LIVE_ROOM_ID,
      hostId: ELORA_HOST_ID,
      hostName: settings.hostDisplayName,
      title: evalResult.activeTitle,
      theme: evalResult.activeTheme,
      category: evalResult.activeTheme,
      durationLabel: formatDurationLabel(evalResult.durationMinutes),
      scheduleLabel: evalResult.statusLabel,
      listenersCount: Math.max(prev?.listenersCount || 1, getPodcastPresenceSnapshot(ELORA_LIVE_ROOM_ID).totalActive || 1),
      isLive: true,
      maxGuests: evalResult.maxGuests,
      allowGuestRequests: true,
      invitedGuests: [],
      imageKey: evalResult.imageKey,
      createdAtMs: prev?.createdAtMs || Date.now(),
      isEloraHost: true,
      autoAcceptGuests: evalResult.autoAcceptGuests,
      durationMinutes: evalResult.durationMinutes,
      startedAtMs: evalResult.startedAtMs,
      endsAtMs: evalResult.endsAtMs,
      slotId: evalResult.activeSlotId,
    };

    const isMeaningfulDiff =
      !prev ||
      prev.title !== nextRoom.title ||
      prev.theme !== nextRoom.theme ||
      prev.hostName !== nextRoom.hostName ||
      prev.isLive !== nextRoom.isLive ||
      prev.maxGuests !== nextRoom.maxGuests ||
      prev.autoAcceptGuests !== nextRoom.autoAcceptGuests ||
      prev.scheduleLabel !== nextRoom.scheduleLabel ||
      prev.endsAtMs !== nextRoom.endsAtMs;

    serverPodcastRoomsMap.set(ELORA_LIVE_ROOM_ID, nextRoom);
    if (isMeaningfulDiff) changed = true;

    if (lastEloraLiveStateKey !== sessionKey) {
      lastEloraLiveStateKey = sessionKey;
      appendAndBroadcastPodcastChatMessage(ELORA_LIVE_ROOM_ID, {
        authorId: ELORA_HOST_ID,
        authorName: settings.hostDisplayName,
        avatarId: 'cat',
        text: evalResult.openingMessage,
        isHeart: false,
      });
    }
  } else {
    // If Elora was live and her scheduled duration just finished, close gracefully
    const livePrev = serverPodcastRoomsMap.get(ELORA_LIVE_ROOM_ID);
    if (livePrev && livePrev.isLive) {
      lastEloraLiveStateKey = '';
      appendAndBroadcastPodcastChatMessage(ELORA_LIVE_ROOM_ID, {
        authorId: ELORA_HOST_ID,
        authorName: settings.hostDisplayName,
        avatarId: 'cat',
        text: 'Waktu siaran Elora sudah selesai. Terima kasih banyak untuk semua tamu dan pendengar yang sudah berbagi cerita hari ini! Sampai jumpa di jadwal berikutnya ya.',
        isHeart: false,
      });
      // Release approved guests back to finished
      const jrs = getPodcastJoinRequests(ELORA_LIVE_ROOM_ID);
      if (jrs.length > 0) {
        podcastJoinRequestsMap.set(
          ELORA_LIVE_ROOM_ID,
          jrs.map((r) => (r.status === 'Disetujui' || r.status === 'Menunggu' ? { ...r, status: 'Selesai' } : r))
        );
        broadcastPodcastJoinRequests(ELORA_LIVE_ROOM_ID);
      }
      serverPodcastRoomsMap.delete(ELORA_LIVE_ROOM_ID);
      changed = true;
    }

    if (settings.enabled && evalResult.nextSlot) {
      const prevNext = serverPodcastRoomsMap.get(ELORA_NEXT_ROOM_ID);
      const nextRoom: ServerPodcastRoom = {
        id: ELORA_NEXT_ROOM_ID,
        hostId: ELORA_HOST_ID,
        hostName: settings.hostDisplayName,
        title: evalResult.activeTitle,
        theme: evalResult.activeTheme,
        category: 'Jadwal',
        durationLabel: formatDurationLabel(evalResult.durationMinutes),
        scheduleLabel: evalResult.statusLabel,
        listenersCount: 0,
        isLive: false,
        maxGuests: evalResult.maxGuests,
        allowGuestRequests: true,
        invitedGuests: [],
        imageKey: evalResult.imageKey,
        createdAtMs: prevNext?.createdAtMs || Date.now() - 1000,
        isEloraHost: true,
        autoAcceptGuests: evalResult.autoAcceptGuests,
        durationMinutes: evalResult.durationMinutes,
        slotId: evalResult.nextSlot.id,
      };
      if (
        !prevNext ||
        prevNext.title !== nextRoom.title ||
        prevNext.scheduleLabel !== nextRoom.scheduleLabel ||
        prevNext.hostName !== nextRoom.hostName ||
        prevNext.durationLabel !== nextRoom.durationLabel
      ) {
        serverPodcastRoomsMap.set(ELORA_NEXT_ROOM_ID, nextRoom);
        changed = true;
      }
    } else if (serverPodcastRoomsMap.has(ELORA_NEXT_ROOM_ID)) {
      serverPodcastRoomsMap.delete(ELORA_NEXT_ROOM_ID);
      changed = true;
    }
  }

  if (changed) {
    broadcastPodcasts();
  }
}

async function generateEloraPodcastHostReply(params: {
  room: ServerPodcastRoom;
  settings: ReturnType<typeof getEloraPodcastSettings>;
  speakerName: string;
  speakerRole: 'guest' | 'viewer' | 'host';
  eventType: 'chat' | 'guest_joined' | 'greet' | 'topic' | 'love';
  messageText?: string;
  approvedGuestNames: string[];
}): Promise<string> {
  const { room, settings, speakerName, speakerRole, eventType, messageText, approvedGuestNames } = params;
  const remainingMin =
    room.endsAtMs && room.endsAtMs > Date.now()
      ? Math.max(1, Math.round((room.endsAtMs - Date.now()) / 60000))
      : room.durationMinutes || settings.defaultDurationMinutes;

  const fallbackReply = () => {
    if (eventType === 'guest_joined') {
      return `Halo ${speakerName}! Selamat datang di panggung podcast Elora. Senang banget kamu sudah bergabung! Gimana kabarmu hari ini?`;
    }
    if (eventType === 'love') {
      return `Makasih banyak buat cintanya, ${speakerName}! Kehangatan kalian bikin studio ini makin nyaman.`;
    }
    if (eventType === 'topic') {
      return `Topik seru buat kita bahas sekarang: hal kecil apa minggu ini yang paling bikin hati kamu terasa lega? Yuk cerita, ${speakerName}!`;
    }
    if (eventType === 'greet') {
      return `Hai ${speakerName}! Senang banget bisa ngobrol bareng di sesi "${room.title}". Masih ada sekitar ${remainingMin} menit ke depan, yuk berbagi cerita!`;
    }
    return `Terima kasih sudah berbagi ya, ${speakerName}. Elora senang sekali mendengarmu di sesi ini! Gimana menurut teman-teman lain di room?`;
  };

  const hasOpenRouter = Boolean(getOpenRouterApiKey());
  const hasGemini = Boolean(getGeminiApiKey());
  if (!hasOpenRouter && !hasGemini) {
    return fallbackReply();
  }

  const recentHistory = getPodcastChatMessages(room.id)
    .slice(-8)
    .map((m) => `${m.authorName}: ${m.text}`)
    .join('\n');

  const guestsSummary =
    approvedGuestNames.length > 0 ? approvedGuestNames.join(', ') : 'Belum ada tamu di panggung';

  const systemInstruction = [
    `Kamu adalah ${settings.hostDisplayName}, pembawa acara sekaligus pemilik room podcast komunitas Lunea.`,
    `Acara sedang berlangsung: "${room.title}" (tema: ${room.theme || room.category}). Sisa waktu siaran sekitar ${remainingMin} menit.`,
    `Tamu yang sedang berada di panggung bersamamu: ${guestsSummary}.`,
    'Gaya bicaramu: sangat hangat, akrab, ceria bila suasananya ringan (boleh tertawa kecil alami seperti "haha" jika memang lucu), tenang dan empatik bila tamu sedang curhat.',
    'Jawab singkat dan hidup untuk dibacakan langsung saat siaran live podcast: 1–3 kalimat alami dalam bahasa Indonesia (maksimal 260 karakter). Jangan pakai format markdown atau daftar bullet.',
    'Sapa nama pembicara secara personal. Jika tamu baru naik panggung, sambut dengan antusias dan ajukan satu pertanyaan ringan untuk membuka obrolan.',
  ].join('\n');

  const userPrompt =
    eventType === 'guest_joined'
      ? `Tamu bernama ${speakerName} baru saja naik ke panggung podcast bersama Elora. Sambut ia dengan hangat dan ajak mengobrol.`
      : eventType === 'topic'
      ? `${speakerName} meminta satu topik obrolan seru dan hangat sesuai tema "${room.theme || room.category}".`
      : eventType === 'love'
      ? `${speakerName} baru saja mengirimkan reaksi hati/dukungan hangat ke siaran. Beri ucapan terima kasih singkat yang manis.`
      : eventType === 'greet'
      ? `${speakerName} (${speakerRole === 'guest' ? 'tamu di panggung' : 'pendengar'}) menyapa Elora di ruang podcast.`
      : `Konteks obrolan terakhir:\n${recentHistory || '(belum ada)'}\n\n${speakerName} (${
          speakerRole === 'guest' ? 'tamu di panggung' : 'pendengar'
        }) berkata: "${messageText || ''}"\n\nBalas langsung sebagai host Elora di siaran live.`;

  try {
    if (hasOpenRouter) {
      const reply = await generateEloraReplyWithOpenRouter(systemInstruction, [], userPrompt);
      if (reply && reply.trim()) {
        return reply.trim().slice(0, 320);
      }
    }
    if (hasGemini) {
      const client = requireAi();
      const response = await withGeminiRetry(() =>
        client.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          config: {
            systemInstruction,
            temperature: 0.8,
            maxOutputTokens: 200,
          },
        })
      );
      const text = (response.text || '').trim();
      if (text) return text.slice(0, 320);
    }
  } catch {
    // Graceful fallback keeps podcast host responsive
  }
  return fallbackReply();
}

function sanitizeRoomId(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

function sanitizeAvatarId(raw: unknown): 'cat' | 'calico' | 'paw' | 'milo' {
  return raw === 'calico' || raw === 'paw' || raw === 'milo' ? raw : 'cat';
}

function rolePriority(role: ServerRoomPresenceEntry['role']): number {
  if (role === 'host') return 4;
  if (role === 'guest') return 3;
  if (role === 'partner') return 2;
  return 1;
}

function getPodcastPresenceSnapshot(podcastId: string): {
  totalActive: number;
  members: ServerRoomPresenceEntry[];
} {
  const map = podcastRoomPresence.get(podcastId);
  if (!map || map.size === 0) {
    return { totalActive: 0, members: [] };
  }
  const dedup = new Map<string, ServerRoomPresenceEntry>();
  for (const entry of map.values()) {
    const existing = dedup.get(entry.userId);
    if (!existing || rolePriority(entry.role) >= rolePriority(existing.role)) {
      dedup.set(entry.userId, entry);
    }
  }
  const members = Array.from(dedup.values()).sort((a, b) => {
    const diff = rolePriority(b.role) - rolePriority(a.role);
    return diff !== 0 ? diff : a.joinedAtMs - b.joinedAtMs;
  });
  return { totalActive: members.length, members };
}

function getPodcastPresenceSummaryCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const podcastId of podcastRoomPresence.keys()) {
    const snap = getPodcastPresenceSnapshot(podcastId);
    if (snap.totalActive > 0) {
      counts[podcastId] = snap.totalActive;
    }
  }
  return counts;
}

function broadcastPodcastPresence(podcastId: string) {
  const snapshot = getPodcastPresenceSnapshot(podcastId);
  const clients = podcastRoomClients.get(podcastId);
  if (clients && clients.size > 0) {
    const payload = JSON.stringify({
      type: 'presence:sync',
      podcastId,
      totalActive: snapshot.totalActive,
      members: snapshot.members,
    });
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }
  const allClients = podcastRoomClients.get('all');
  if (allClients && allClients.size > 0) {
    const summaryPayload = JSON.stringify({
      type: 'podcasts:presenceSummary',
      counts: getPodcastPresenceSummaryCounts(),
    });
    for (const client of allClients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(summaryPayload);
      }
    }
  }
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
  const titleModeration = moderateEloraText(`${title} ${body.theme || ''}`, 'podcast');
  if (!titleModeration.allowed) {
    res.status(400).json({ error: titleModeration.reason });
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

app.post('/api/podcasts/:podcastId/join-requests', async (req, res) => {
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
  if (note) {
    const noteModeration = moderateEloraText(`${requesterName} ${note}`, 'podcast');
    if (!noteModeration.allowed) {
      res.status(400).json({ error: noteModeration.reason });
      return;
    }
  }

  const list = getPodcastJoinRequests(podcastId);
  const existingActive = list.find(
    (item) => item.requesterId === requesterId && (item.status === 'Menunggu' || item.status === 'Disetujui')
  );
  if (existingActive) {
    res.json({ item: existingActive });
    return;
  }

  const targetRoom = serverPodcastRoomsMap.get(podcastId);
  const isEloraRoom = isEloraOwnedPodcast(targetRoom) || podcastId.startsWith('pod-elora-');
  const eloraSettings = getEloraPodcastSettings();
  const maxGuests = Math.max(0, Math.min(5, targetRoom?.maxGuests ?? eloraSettings.defaultMaxGuests));
  const approvedCount = list.filter(
    (item) => item.status === 'Disetujui' && item.requesterId !== requesterId
  ).length;
  const shouldAutoAccept =
    isEloraRoom &&
    (targetRoom?.autoAcceptGuests ?? eloraSettings.autoAcceptGuests) &&
    approvedCount < maxGuests;

  const now = new Date();
  const newItem: ServerPodcastJoinRequest = {
    id: `pjr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    podcastId,
    hostId,
    requesterId,
    requesterName,
    avatarId,
    note,
    status: shouldAutoAccept ? 'Disetujui' : 'Menunggu',
    createdAtLabel: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    createdAtMs: Date.now(),
  };

  const filtered = list.filter((item) => item.requesterId !== requesterId);
  podcastJoinRequestsMap.set(podcastId, [newItem, ...filtered].slice(0, 40));
  broadcastPodcastJoinRequests(podcastId);

  let eloraWelcome: ServerPodcastChatMessage | undefined;
  if (isEloraRoom && targetRoom) {
    if (shouldAutoAccept && eloraSettings.autoReplyChat) {
      const approvedNames = [newItem, ...filtered]
        .filter((i) => i.status === 'Disetujui')
        .map((i) => i.requesterName);
      const replyText = await generateEloraPodcastHostReply({
        room: targetRoom,
        settings: eloraSettings,
        speakerName: requesterName,
        speakerRole: 'guest',
        eventType: 'guest_joined',
        approvedGuestNames: approvedNames,
      });
      eloraWelcome = appendAndBroadcastPodcastChatMessage(podcastId, {
        authorId: ELORA_HOST_ID,
        authorName: eloraSettings.hostDisplayName,
        avatarId: 'cat',
        text: replyText,
        isHeart: false,
      });
    } else if (!shouldAutoAccept && approvedCount >= maxGuests) {
      eloraWelcome = appendAndBroadcastPodcastChatMessage(podcastId, {
        authorId: ELORA_HOST_ID,
        authorName: eloraSettings.hostDisplayName,
        avatarId: 'cat',
        text: `Maaf ya ${requesterName}, kursi tamu panggung sedang penuh (${maxGuests}/${maxGuests}). Kamu tetap bisa ngobrol bareng Elora lewat obrolan langsung di sini!`,
        isHeart: false,
      });
    }
  }

  res.status(201).json({ item: newItem, autoAccepted: shouldAutoAccept, eloraWelcome });
});

app.get('/api/podcasts/:podcastId/messages', (req, res) => {
  const podcastId = sanitizeRoomId(req.params.podcastId || '');
  if (!podcastId) {
    res.status(400).json({ error: 'ID podcast tidak valid.' });
    return;
  }
  res.json({ items: getPodcastChatMessages(podcastId) });
});

app.post('/api/podcasts/:podcastId/messages', (req, res) => {
  const podcastId = sanitizeRoomId(req.params.podcastId || '');
  const body = (req.body || {}) as Partial<ServerPodcastChatMessage>;
  const text = String(body.text || '').trim().slice(0, 320);
  if (!podcastId || !text) {
    res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
    return;
  }
  if (!body.isHeart) {
    const mod = moderateEloraText(text, 'podcast');
    if (!mod.allowed) {
      res.status(400).json({ error: mod.reason });
      return;
    }
  }
  const saved = appendAndBroadcastPodcastChatMessage(podcastId, {
    id: typeof body.id === 'string' && body.id.trim() ? sanitizeRoomId(body.id) : undefined,
    authorId: String(body.authorId || 'user'),
    authorName: String(body.authorName || 'Pendengar'),
    avatarId: sanitizeAvatarId(body.avatarId),
    text,
    isHeart: Boolean(body.isHeart),
  });
  res.status(201).json({ item: saved });
});

// Admin & Public Endpoints for Elora Podcast Host Schedule
app.get('/api/elora-podcast/settings', (_req, res) => {
  const settings = getEloraPodcastSettings();
  reconcileEloraPodcastRooms();
  const evaluation = evaluateEloraBroadcastSchedule(settings, Date.now());
  res.json({
    settings,
    evaluation,
    liveRoom: serverPodcastRoomsMap.get(ELORA_LIVE_ROOM_ID) || null,
    upcomingRoom: serverPodcastRoomsMap.get(ELORA_NEXT_ROOM_ID) || null,
  });
});

app.post('/api/elora-podcast/settings', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat mengubah jadwal siaran Elora.' });
    return;
  }
  const next = sanitizeEloraPodcastSettings(req.body || {});
  staffCommerceStore.eloraPodcastSettings = next as unknown as Record<string, unknown>;
  persistStaffCommerceStore();
  reconcileEloraPodcastRooms();
  res.json({
    ok: true,
    settings: next,
    evaluation: evaluateEloraBroadcastSchedule(next, Date.now()),
  });
});

app.post('/api/elora-podcast/start-now', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat memulai siaran Elora sekarang.' });
    return;
  }
  const current = getEloraPodcastSettings();
  const body = (req.body || {}) as {
    title?: string;
    theme?: string;
    durationMinutes?: number;
    maxGuests?: number;
    autoAcceptGuests?: boolean;
  };
  const durationMinutes =
    typeof body.durationMinutes === 'number' && Number.isFinite(body.durationMinutes)
      ? Math.max(10, Math.min(240, Math.round(body.durationMinutes)))
      : current.defaultDurationMinutes;
  const maxGuests =
    typeof body.maxGuests === 'number' && Number.isFinite(body.maxGuests)
      ? Math.max(0, Math.min(5, Math.round(body.maxGuests)))
      : current.defaultMaxGuests;
  const nowMs = Date.now();
  const updated = sanitizeEloraPodcastSettings({
    ...current,
    defaultMaxGuests: maxGuests,
    autoAcceptGuests:
      typeof body.autoAcceptGuests === 'boolean' ? body.autoAcceptGuests : current.autoAcceptGuests,
    manualOverrideLive: true,
    manualOverrideStartedAtMs: nowMs,
    manualOverrideEndsAtMs: nowMs + durationMinutes * 60000,
    activeManualTitle:
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 120)
        : 'Siaran Spesial Langsung Bersama Elora',
    activeManualTheme:
      typeof body.theme === 'string' && body.theme.trim()
        ? body.theme.trim().slice(0, 60)
        : 'Self-Care & Ketenangan',
  });
  staffCommerceStore.eloraPodcastSettings = updated as unknown as Record<string, unknown>;
  persistStaffCommerceStore();
  lastEloraLiveStateKey = '';
  reconcileEloraPodcastRooms();
  res.json({
    ok: true,
    settings: updated,
    evaluation: evaluateEloraBroadcastSchedule(updated, Date.now()),
    liveRoom: serverPodcastRoomsMap.get(ELORA_LIVE_ROOM_ID) || null,
  });
});

app.post('/api/elora-podcast/stop-now', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Admin yang dapat menghentikan siaran Elora.' });
    return;
  }
  const current = getEloraPodcastSettings();
  const updated = sanitizeEloraPodcastSettings({
    ...current,
    manualOverrideLive: false,
    manualOverrideStartedAtMs: 0,
    manualOverrideEndsAtMs: 0,
  });
  staffCommerceStore.eloraPodcastSettings = updated as unknown as Record<string, unknown>;
  persistStaffCommerceStore();
  reconcileEloraPodcastRooms();
  res.json({
    ok: true,
    settings: updated,
    evaluation: evaluateEloraBroadcastSchedule(updated, Date.now()),
  });
});

app.post('/api/elora-podcast/interact', async (req, res) => {
  const body = (req.body || {}) as {
    podcastId?: string;
    speakerName?: string;
    speakerRole?: 'guest' | 'viewer' | 'host';
    eventType?: 'chat' | 'guest_joined' | 'greet' | 'topic' | 'love';
    messageText?: string;
  };
  const podcastId = sanitizeRoomId(String(body.podcastId || ELORA_LIVE_ROOM_ID));
  const settings = getEloraPodcastSettings();
  const room = serverPodcastRoomsMap.get(podcastId);
  if (!room || !isEloraOwnedPodcast(room)) {
    res.status(404).json({ error: 'Room siaran Elora sedang tidak aktif.' });
    return;
  }
  const eventType =
    body.eventType === 'guest_joined' ||
    body.eventType === 'greet' ||
    body.eventType === 'topic' ||
    body.eventType === 'love'
      ? body.eventType
      : 'chat';
  if (eventType === 'chat' && !settings.autoReplyChat) {
    res.json({ ok: true, skipped: true });
    return;
  }
  const rawMessage = String(body.messageText || '').trim().slice(0, 320);
  if (eventType === 'chat' && rawMessage) {
    const mod = moderateEloraText(rawMessage, 'podcast');
    if (!mod.allowed) {
      res.status(400).json({ error: mod.reason });
      return;
    }
  }
  const speakerName = String(body.speakerName || 'Sahabat').trim().slice(0, 60) || 'Sahabat';
  const speakerRole =
    body.speakerRole === 'guest' || body.speakerRole === 'host' ? body.speakerRole : 'viewer';
  const approvedGuestNames = getPodcastJoinRequests(podcastId)
    .filter((r) => r.status === 'Disetujui')
    .map((r) => r.requesterName);

  const replyText = await generateEloraPodcastHostReply({
    room,
    settings,
    speakerName,
    speakerRole,
    eventType,
    messageText: rawMessage,
    approvedGuestNames,
  });

  const saved = appendAndBroadcastPodcastChatMessage(podcastId, {
    authorId: ELORA_HOST_ID,
    authorName: settings.hostDisplayName,
    avatarId: 'cat',
    text: replyText,
    isHeart: false,
  });
  const isLaughing = /(haha|hehe|hihi|wkwk|tertawa|ketawa|lucu|😄|😂|🤣)/i.test(replyText);

  res.json({
    ok: true,
    message: saved,
    reply: replyText,
    isLaughing,
    voiceName: settings.voiceName,
    autoSpeakVoice: settings.autoSpeakVoice,
  });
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
const karaokeRoomPresence = new Map<
  WebSocket,
  ServerRoomPresenceEntry & { roomId: string }
>();

function getKaraokePresenceByRoom(): Record<
  string,
  { totalActive: number; members: ServerRoomPresenceEntry[] }
> {
  const grouped = new Map<string, Map<string, ServerRoomPresenceEntry>>();
  for (const entry of karaokeRoomPresence.values()) {
    let byUser = grouped.get(entry.roomId);
    if (!byUser) {
      byUser = new Map<string, ServerRoomPresenceEntry>();
      grouped.set(entry.roomId, byUser);
    }
    const existing = byUser.get(entry.userId);
    const cleanEntry: ServerRoomPresenceEntry = {
      userId: entry.userId,
      displayName: entry.displayName,
      avatarId: entry.avatarId,
      role: entry.role,
      joinedAtMs: entry.joinedAtMs,
    };
    if (!existing || rolePriority(cleanEntry.role) >= rolePriority(existing.role)) {
      byUser.set(entry.userId, cleanEntry);
    }
  }
  const result: Record<string, { totalActive: number; members: ServerRoomPresenceEntry[] }> = {};
  for (const [roomId, byUser] of grouped.entries()) {
    const members = Array.from(byUser.values()).sort((a, b) => {
      const diff = rolePriority(b.role) - rolePriority(a.role);
      return diff !== 0 ? diff : a.joinedAtMs - b.joinedAtMs;
    });
    result[roomId] = { totalActive: members.length, members };
  }
  return result;
}

function broadcastKaraokePresence() {
  if (karaokeRoomClients.size === 0) return;
  const payload = JSON.stringify({
    type: 'karaokePresence:sync',
    byRoom: getKaraokePresenceByRoom(),
  });
  for (const client of karaokeRoomClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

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
  const roomModeration = moderateEloraText(`${title} ${songTitle}`, 'karaoke');
  if (!roomModeration.allowed) {
    res.status(400).json({ error: roomModeration.reason });
    return;
  }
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
  if (note) {
    const noteModeration = moderateEloraText(`${requesterName} ${note}`, 'karaoke');
    if (!noteModeration.allowed) {
      res.status(400).json({ error: noteModeration.reason });
      return;
    }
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

// Elora Safe-Space Content Moderation (profanity, hate speech, bullying, slurs, threats)
app.post('/api/elora/moderate', async (req, res) => {
  try {
    const body = (req.body || {}) as { text?: string; context?: EloraModerationContext };
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const context: EloraModerationContext = body.context || 'public_post';
    const localResult: EloraModerationResult = moderateEloraText(text, context);
    if (!localResult.allowed || text.length < 15) {
      res.json(localResult);
      return;
    }

    // Optional AI semantic verification for subtle bullying/hate speech when Gemini is configured
    if (getGeminiApiKey()) {
      try {
        const client = requireAi();
        const modResponse = await client.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Konteks: ${context}\nTeks pengguna: """${text.slice(0, 1200)}"""`,
                },
              ],
            },
          ],
          config: {
            systemInstruction: [
              'Kamu adalah moderator keamanan komunitas Elora di aplikasi kesehatan mental Lunea.',
              'Tugasmu HANYA mendeteksi apakah teks mengandung: kata kasar/kotor/makian, cacian, perundungan (bullying/body-shaming/menyuruh mati), ujaran kebencian SARA, atau ancaman kekerasan.',
              'PENTING: JANGAN memblokir curhatan sedih, cemas, lelah, depresi pribadi, keluhan diri sendiri tanpa menyerang orang lain, atau diskusi tentang hewan peliharaan/adopsi (kucing, anjing, dll).',
              'Kembalikan JSON dengan format: {"allowed": boolean, "category": "clean"|"kata_kasar"|"ujaran_kebencian"|"perundungan"|"cacian_makian"|"ancaman", "reason": string}.',
            ].join('\n'),
            responseMimeType: 'application/json',
          },
        });
        const rawJson = (modResponse.text || '').trim();
        if (rawJson) {
          const parsed = JSON.parse(rawJson) as {
            allowed?: boolean;
            category?: string;
            reason?: string;
          };
          if (parsed.allowed === false) {
            const cat =
              parsed.category === 'ujaran_kebencian' ||
              parsed.category === 'perundungan' ||
              parsed.category === 'cacian_makian' ||
              parsed.category === 'ancaman'
                ? parsed.category
                : 'kata_kasar';
            res.json({
              allowed: false,
              categories: [cat],
              matchedTerms: [],
              reason:
                parsed.reason ||
                'Elora memfilter pesan/postingan ini karena mengandung ujaran kebencian, perundungan, cacian, atau kata kasar.',
              sanitizedText: localResult.sanitizedText,
            });
            return;
          }
        }
      } catch {
        // Fallback smoothly to deterministic filter
      }
    }

    res.json(localResult);
  } catch {
    res.json({ allowed: true, categories: [], matchedTerms: [], sanitizedText: '' });
  }
});

// Comforting + Psychiatrist Journal-Grounded text chat with Elora
app.post('/api/elora/chat', async (req, res) => {
  try {
    const body = (req.body || {}) as EloraChatBody;
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawMessage) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    const moderation = moderateEloraText(rawMessage, 'elora_chat');
    const message = moderation.allowed ? rawMessage : moderation.sanitizedText;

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
          .slice(-14)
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

    const moderationAddendum = !moderation.allowed
      ? 'Catatan sistem: Pesan pengguna baru saja mengandung kata kasar yang telah difilter menjadi "***". Tanggapi dengan penuh kasih tanpa mengulang kata kasar, bantu redakan emosinya, dan ingatkan dengan lembut untuk menjaga bahasa tetap aman.'
      : '';

    const modeHint = [
      body.mode === 'voice'
        ? 'Pengguna sedang berada di percakapan suara: jawab dengan nada sangat lembut, tenang, santai, hangat, dan manusiawi (3-5 kalimat yang mengalir alami seperti psikiater sekaligus sahabat dekat) disertai langkah menenangkan atau saran fitur yang relevan.'
        : 'Analisis karakter dan perasaan pengguna dengan cermat, lalu tanggapi secara santai, sangat lembut, tenang, dan manusiawi bak psikiater yang juga sahabat akrab. Jika relevan dengan ceritanya, tawarkan rekomendasi hewan peliharaan/petshop, hiburan karaoke, atau teman dialog podcast yang cocok.',
      moderationAddendum,
    ]
      .filter(Boolean)
      .join(' ');

    const sanitizedSchedules: EloraScheduleContextItem[] = Array.isArray(body.upcomingSchedules)
      ? body.upcomingSchedules
          .filter((item) => item && typeof item.title === 'string' && typeof item.date === 'string')
          .slice(0, 6)
          .map((item) => ({
            title: item.title.trim().slice(0, 120),
            date: item.date.trim().slice(0, 10),
            time: typeof item.time === 'string' ? item.time.trim().slice(0, 5) : undefined,
            category: typeof item.category === 'string' ? item.category.trim().slice(0, 40) : 'Aktivitas',
            note: typeof item.note === 'string' ? item.note.trim().slice(0, 140) : undefined,
          }))
      : [];

    const sanitizedAppContext: ServerEloraAppContext = body.appContext
      ? {
          currentScreen:
            typeof body.appContext.currentScreen === 'string'
              ? body.appContext.currentScreen.slice(0, 30)
              : undefined,
          isDark: Boolean(body.appContext.isDark),
          userRole: body.appContext.userRole === 'admin' ? 'admin' : 'user',
          staffRole:
            typeof body.appContext.staffRole === 'string'
              ? body.appContext.staffRole.slice(0, 30)
              : undefined,
          userId:
            typeof body.appContext.userId === 'string'
              ? body.appContext.userId.slice(0, 80)
              : undefined,
          userDisplayName: userName,
          voiceName:
            body.appContext.voiceName === 'Kore' || body.appContext.voiceName === 'Zephyr'
              ? body.appContext.voiceName
              : undefined,
          patientListeningMode:
            typeof body.appContext.patientListeningMode === 'boolean'
              ? body.appContext.patientListeningMode
              : undefined,
          globalWakeLock:
            typeof body.appContext.globalWakeLock === 'boolean'
              ? body.appContext.globalWakeLock
              : undefined,
          preferredTravelMode:
            body.appContext.preferredTravelMode === 'motorcycle' ||
            body.appContext.preferredTravelMode === 'bike' ||
            body.appContext.preferredTravelMode === 'foot'
              ? body.appContext.preferredTravelMode
              : 'car',
          bluetoothDeviceName:
            typeof body.appContext.bluetoothDeviceName === 'string'
              ? body.appContext.bluetoothDeviceName.slice(0, 80)
              : undefined,
          todayDate:
            typeof body.appContext.todayDate === 'string'
              ? body.appContext.todayDate.slice(0, 10)
              : undefined,
          richContext: sanitizeRichContextForElora(body.appContext.richContext, userName),
        }
      : {
          userDisplayName: userName,
          richContext: sanitizeRichContextForElora(undefined, userName),
        };

    const systemInstruction = buildEloraPersonaInstruction(
      userName,
      modeHint,
      body.mood,
      false,
      sanitizedSchedules,
      sanitizedAppContext
    );

    let reply = '';
    let sources: EloraJournalSource[] = [];
    let appActions: ServerEloraAppAction[] = [];

    // Prefer Gemini with Google Search grounding + App Function Tools when available
    if (requestedProvider === 'openrouter' || (requestedProvider === 'auto' && !hasGemini && hasOpenRouter)) {
      reply = await generateEloraReplyWithOpenRouter(systemInstruction, historyTurns, message);
    } else if (hasGemini) {
      try {
        const geminiResult = await generateEloraReplyWithGemini(
          systemInstruction,
          historyTurns,
          message,
          {
            enableJournalSearch: body.mode !== 'voice',
            enableAppTools: true,
            appContext: sanitizedAppContext,
          }
        );
        reply = geminiResult.reply;
        sources = geminiResult.sources;
        appActions = geminiResult.appActions;
      } catch (geminiErr) {
        if (requestedProvider === 'auto' && hasOpenRouter) {
          reply = await generateEloraReplyWithOpenRouter(systemInstruction, historyTurns, message);
        } else {
          throw geminiErr;
        }
      }
    } else {
      reply = await generateEloraReplyWithOpenRouter(systemInstruction, historyTurns, message);
    }

    if (!reply) {
      res.status(502).json({ error: 'Elora tidak dapat memberikan respons saat ini. Coba lagi sebentar.' });
      return;
    }

    res.json({
      reply,
      sources,
      appActions,
      moderationNotice: !moderation.allowed,
    });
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
    const body = (req.body || {}) as { text?: string; voiceName?: string; mood?: string };
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1200) : '';
    if (!text) {
      res.status(400).json({ error: 'Teks untuk dibacakan tidak boleh kosong.' });
      return;
    }

    const requestedVoice = typeof body.voiceName === 'string' ? body.voiceName.trim() : '';
    const voiceName =
      requestedVoice === 'Kore' || requestedVoice === 'Zephyr' ? requestedVoice : 'Zephyr';

    const moodHintLower = `${body.mood || ''} ${text.slice(0, 260)}`.toLowerCase();
    const isDistressTone =
      /(sedih|menangis|cemas|panik|lelah|berat|capek|sendiri|peluk|napas|tenang|perlahan|berduka|tertekan)/.test(
        moodHintLower
      );
    const ttsStyle = isDistressTone
      ? 'Very soft, calm, unhurried, deeply empathetic psychiatrist woman voice with gentle breath pauses, soothing low-volume warmth, and tender human reassurance'
      : 'Soft, calm, relaxed, natural conversational young woman voice with gentle warmth, unhurried pacing, and human psychiatrist empathy';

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
                  style: ttsStyle,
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

// Elora Jurnal Ide Assistant: expands and structures rough user ideas via Gemini Interactions API
app.post('/api/elora/assist-idea', async (req, res) => {
  try {
    const body = (req.body || {}) as {
      roughIdea?: string;
      currentTitle?: string;
      mood?: string;
      userName?: string;
    };
    const rawIdea = typeof body.roughIdea === 'string' ? body.roughIdea.trim().slice(0, 1500) : '';
    const currentTitle =
      typeof body.currentTitle === 'string' ? body.currentTitle.trim().slice(0, 120) : '';
    const userName =
      typeof body.userName === 'string' && body.userName.trim()
        ? body.userName.trim().slice(0, 40)
        : 'Sahabat';

    if (!rawIdea && !currentTitle) {
      res.status(400).json({ error: 'Tuliskan atau ceritakan sedikit dulu ide yang ingin dibantu Elora.' });
      return;
    }

    const mod = moderateEloraText(`${currentTitle}\n${rawIdea}`, 'diary');
    const safeIdea = mod.allowed ? rawIdea : mod.sanitizedText;
    const promptInput = [
      currentTitle ? `Judul sementara: "${currentTitle}"` : '',
      safeIdea ? `Ide mentah yang disebutkan ${userName}: "${safeIdea}"` : '',
      body.mood ? `Suasana hati: ${body.mood}` : '',
      'Bantu lengkapi, rapikan, dan kembangkan ide ini menjadi catatan Jurnal Ide yang jelas, hangat, inspiratif, dan praktis dijalankan.',
    ]
      .filter(Boolean)
      .join('\n');

    const systemInstruction = [
      'Kamu adalah Elora di aplikasi Lunea yang membantu menyusun Jurnal Ide milik pengguna.',
      'Berdasarkan ide singkat atau cerita mentah yang disebutkan pengguna, buatkan judul ide yang menarik (maks 80 karakter), uraian terstruktur berisi Konsep Inti, Poin Pengembangan (3-4 poin konkret), dan Langkah Pertama yang Mudah Dimulai dalam Bahasa Indonesia yang santai, lembut, dan manusiawi.',
      'Jawab HANYA dalam format JSON yang diminta tanpa teks tambahan.',
    ].join(' ');

    const hasGemini = Boolean(getGeminiApiKey());
    if (hasGemini) {
      try {
        const client = requireAi();
        const interaction = await client.interactions.create({
          model: 'gemini-4-hydrogen',
          input: promptInput,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                content: { type: 'string' },
                note: { type: 'string' },
              },
              required: ['title', 'content', 'note'],
            },
          },
          store: false,
        });
        const rawJson = (interaction.output_text || '').trim();
        if (rawJson) {
          const parsed = JSON.parse(rawJson) as {
            title?: string;
            content?: string;
            note?: string;
          };
          if (parsed.content) {
            res.json({
              title: (parsed.title || currentTitle || 'Ide Baru').trim().slice(0, 120),
              content: parsed.content.trim().slice(0, 1900),
              note: (parsed.note || 'Elora sudah bantu merapikan dan melengkapi idemu di atas. Silakan sesuaikan lagi sesukamu!').trim(),
            });
            return;
          }
        }
      } catch {
        // Fallback to OpenRouter below if available
      }
    }

    if (getOpenRouterApiKey()) {
      const textReply = await generateEloraReplyWithOpenRouter(
        `${systemInstruction} Kembalikan JSON valid dengan field title, content, note.`,
        [],
        promptInput
      );
      const jsonMatch = textReply.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]) as {
            title?: string;
            content?: string;
            note?: string;
          };
          if (parsed.content) {
            res.json({
              title: (parsed.title || currentTitle || 'Ide Baru').trim().slice(0, 120),
              content: parsed.content.trim().slice(0, 1900),
              note: (parsed.note || 'Elora sudah bantu melengkapi idemu!').trim(),
            });
            return;
          }
        } catch {
          // Fall through to structured local expansion
        }
      }
    }

    const baseSeed = safeIdea || currentTitle;
    const fallbackTitle = currentTitle || baseSeed.split('\n')[0].slice(0, 72) || 'Ide Kreatif Baru';
    const fallbackContent = [
      `Konsep Inti:\n${baseSeed}`,
      `Pengembangan Ide:\n- Tentukan tujuan utama dari ide "${fallbackTitle}" agar terasa ringan dan menyenangkan.\n- Catat detail suasana, alat, atau partner yang dibutuhkan.\n- Siapkan versi kecil yang bisa langsung diuji coba minggu ini.`,
      `Langkah Awal Hari Ini:\nMulai dari satu aksi paling sederhana selama 15 menit dan evaluasi perasaanmu setelah mencobanya.`,
    ].join('\n\n');

    res.json({
      title: fallbackTitle,
      content: fallbackContent.slice(0, 1900),
      note: 'Elora merapikan catatan idemu agar lebih mudah dikembangkan.',
    });
  } catch (err: unknown) {
    const formatted = formatGeminiApiError(err, 'Gagal membantu melengkapi ide.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Quick warm, cheerful female voice greeting when user presses & holds Elora's photo on Home Page for 3s
app.post('/api/elora/home-greeting', async (req, res) => {
  try {
    const body = (req.body || {}) as {
      userName?: string;
      timeSlot?: string;
      upcomingSchedules?: EloraScheduleContextItem[];
    };
    const userName =
      typeof body.userName === 'string' && body.userName.trim()
        ? body.userName.trim().slice(0, 40)
        : 'Bestie';
    const timeSlot =
      typeof body.timeSlot === 'string' && body.timeSlot.trim()
        ? body.timeSlot.trim().slice(0, 30)
        : 'hari ini';

    const sanitizedSchedules: EloraScheduleContextItem[] = Array.isArray(body.upcomingSchedules)
      ? body.upcomingSchedules
          .filter((item) => item && typeof item.title === 'string' && typeof item.date === 'string')
          .slice(0, 4)
          .map((item) => ({
            title: item.title.trim().slice(0, 120),
            date: item.date.trim().slice(0, 10),
            time: typeof item.time === 'string' ? item.time.trim().slice(0, 5) : undefined,
            category: typeof item.category === 'string' ? item.category.trim().slice(0, 40) : 'Aktivitas',
            note: typeof item.note === 'string' ? item.note.trim().slice(0, 140) : undefined,
          }))
      : [];

    const hasGemini = Boolean(getGeminiApiKey());
    const hasOpenRouter = Boolean(getOpenRouterApiKey());
    if (!hasGemini) {
      res.status(500).json({ error: MISSING_GEMINI_KEY_MSG });
      return;
    }

    const systemInstruction = buildEloraPersonaInstruction(
      userName,
      'Pengguna baru saja menekan dan menahan fotomu selama 3 detik di halaman Beranda agar kamu aktif menyapa dan menyemangati secara langsung. Ucapkan sapaan lisan yang lembut, riang gembira, ceria, bersahabat, hangat, menghibur, dan menyemangati (2-3 kalimat saja, tanpa simbol markdown, tanpa tanda bintang, tanpa bullet point, alami saat diucapkan keras), sertakan 1 kalimat dukungan/solusi ringan yang menenangkan dan ajak ia bercerita jika mau.',
      'Butuh Teman',
      false,
      sanitizedSchedules
    );

    const promptText = `Sapa ${userName} di waktu ${timeSlot} dengan suaramu yang lembut, riang gembira, penyemangat, dan bersahabat.${
      sanitizedSchedules.length > 0
        ? ` Jika cocok, ingatkan salah satu jadwal pentingnya hari ini atau mendatang dengan manis.`
        : ''
    }`;

    let spokenText = '';
    try {
      const geminiResult = await generateEloraReplyWithGemini(systemInstruction, [], promptText, {
        enableJournalSearch: false,
        enableAppTools: false,
      });
      spokenText = geminiResult.reply;
    } catch (geminiErr) {
      if (hasOpenRouter) {
        spokenText = await generateEloraReplyWithOpenRouter(systemInstruction, [], promptText);
      } else {
        throw geminiErr;
      }
    }

    spokenText = spokenText.replace(/[*_`#>]/g, '').trim().slice(0, 600);
    if (!spokenText) {
      res.status(502).json({ error: 'Elora belum siap berbicara saat ini. Coba lagi sebentar.' });
      return;
    }

    const ttsClient = requireTtsAi();
    const ttsResponse = await withGeminiRetry(() =>
      ttsClient.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: spokenText,
                speechMetadata: {
                  style:
                    'Soft, cheerful, uplifting, friendly young woman voice speaking warmly with bright encouraging energy, playful comfort, and clear reassuring solutions',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Zephyr' },
            },
          },
        },
      })
    );

    const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      res.status(502).json({ error: 'Gagal menyiapkan suara Elora saat ini.' });
      return;
    }

    res.json({
      text: spokenText,
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
    });
  } catch (err: unknown) {
    if (err instanceof OpenRouterApiError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    const formatted = formatGeminiApiError(err, 'Gagal mengaktifkan suara Elora di Beranda.');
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
  const voiceParam = (urlObj.searchParams.get('voice') || 'Zephyr').trim();
  const voiceName = voiceParam === 'Kore' || voiceParam === 'Zephyr' ? voiceParam : 'Zephyr';
  const mood = (urlObj.searchParams.get('mood') || '').slice(0, 40);
  const isPatientMode = urlObj.searchParams.get('listenMode') === 'patient';
  const isHomeStandby = urlObj.searchParams.get('source') === 'home';
  const autoGreet = urlObj.searchParams.get('autoGreet') === '1';
  const timeSlot = (urlObj.searchParams.get('timeSlot') || 'hari ini').slice(0, 30);
  const scheduleHint = (urlObj.searchParams.get('scheduleHint') || '').slice(0, 200);

  const liveModeHint = isHomeStandby
    ? 'Kamu sedang aktif dan standby menemani pengguna langsung di aplikasi Lunea (dimulai dari Beranda) dan tetap menemani meskipun pengguna berpindah ke halaman lain. Bicaralah dengan suara wanita yang sangat lembut, tenang, santai, hangat, dan manusiawi seperti psikiater yang juga sahabat akrab. Ikuti ekspresi suara, intonasi, dan karakter suara pengguna sesuai cerita masalahnya. Jika relevan dengan masalah atau kebutuhannya, bantu rekomendasikan hewan peliharaan/petshop yang pas, ajak karaoke untuk hiburan, atau sarankan teman dialog di podcast, serta jalankan alat navigasi/pengaturan bila ia setuju.'
    : isPatientMode
    ? 'Kamu sedang dalam sesi suara langsung Mode Pendengar Sabar. Dengarkan sampai pengguna benar-benar selesai bercerita, memanggil "Elora"/"Elota", atau bertanya. Jangan pernah memotong. Bicaralah dengan nada yang sangat lembut, tenang, pelan, santai, dan manusiawi; ikuti ekspresi serta karakter suara pengguna berdasarkan permasalahan yang sedang ia ceritakan. Berikan wawasan klinis psikiatri secara santai dan bila relevan tawarkan saran adopsi hewan/petshop, karaoke hiburan, atau rekan dialog podcast.'
    : 'Kamu sedang melakukan panggilan suara langsung secara real-time. Bicaralah dengan nada sangat lembut, tenang, santai, dan manusiawi bak psikiater sekaligus sahabat dekat; ikuti ekspresi dan karakter suara pengguna sesuai permasalahannya, serta bantu berikan masukan hewan peliharaan/petshop, hiburan karaoke, atau teman dialog podcast bila relevan.';

  const liveAppContext: ServerEloraAppContext = {
    currentScreen: (urlObj.searchParams.get('currentScreen') || (isHomeStandby ? 'beranda' : 'elora')).slice(0, 30),
    isDark: urlObj.searchParams.get('isDark') === '1',
    userRole: urlObj.searchParams.get('userRole') === 'admin' ? 'admin' : 'user',
    staffRole: (urlObj.searchParams.get('staffRole') || '').slice(0, 30) || undefined,
    userId: (urlObj.searchParams.get('userId') || '').slice(0, 80) || undefined,
    userDisplayName: userName,
    voiceName,
    patientListeningMode: isPatientMode,
    globalWakeLock: urlObj.searchParams.get('globalWakeLock') === '1',
    preferredTravelMode: (() => {
      const m = urlObj.searchParams.get('travelMode') || '';
      return m === 'motorcycle' || m === 'bike' || m === 'foot' ? m : 'car';
    })(),
    bluetoothDeviceName: (urlObj.searchParams.get('btName') || '').slice(0, 80) || undefined,
    todayDate: (urlObj.searchParams.get('todayDate') || new Date().toISOString().slice(0, 10)).slice(0, 10),
    richContext: sanitizeRichContextForElora(undefined, userName),
  };

  const scheduleObjList: EloraScheduleContextItem[] = scheduleHint
    ? [{ title: scheduleHint, date: 'terdekat', category: 'Pengingat' }]
    : [];

  try {
    const client = requireLiveAi();
    session = await client.live.connect({
      model: 'gemini-4-live',
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        tools: [{ functionDeclarations: ELORA_APP_TOOLS }],
        ...(isPatientMode
          ? {
              realtimeInputConfig: {
                automaticActivityDetection: {
                  startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
                  endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
                  silenceDurationMs: 2600,
                  prefixPaddingMs: 250,
                },
              },
            }
          : {}),
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
        systemInstruction: buildEloraPersonaInstruction(
          userName,
          liveModeHint,
          mood || undefined,
          isPatientMode,
          scheduleObjList,
          liveAppContext
        ),
      },
      callbacks: {
        onopen: () => {
          sendWsJson(clientWs, { type: 'ready' });
        },
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            const rawIn = content.inputTranscription.text;
            const modIn = moderateEloraText(rawIn, 'elora_chat');
            sendWsJson(clientWs, {
              type: 'inputTranscript',
              text: modIn.allowed ? rawIn : modIn.sanitizedText,
              moderated: !modIn.allowed,
            });
          }
          if (content?.outputTranscription?.text) {
            sendWsJson(clientWs, { type: 'outputTranscript', text: content.outputTranscription.text });
          }
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              sendWsJson(clientWs, { type: 'audio', data: part.inlineData.data });
            }
          }
          if (message.toolCall?.functionCalls && message.toolCall.functionCalls.length > 0 && session) {
            const calls = message.toolCall.functionCalls;
            const activeSession = session;
            void (async () => {
              try {
                const functionResponses = await Promise.all(
                  calls.map(async (call) => {
                    const exec = await executeEloraServerToolCall(
                      call.name || '',
                      (call.args as Record<string, unknown> | undefined) || {},
                      liveAppContext
                    );
                    if (exec.action) {
                      sendWsJson(clientWs, { type: 'appAction', action: exec.action });
                    }
                    return {
                      id: call.id,
                      name: call.name,
                      response: exec.toolResult,
                    };
                  })
                );
                activeSession.sendToolResponse({ functionResponses });
              } catch {
                // Ignore tool callback error on closed live session
              }
            })();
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

    if (autoGreet && session) {
      session.sendRealtimeInput({
        text: `Halo Elora, ${userName} baru saja menahan fotomu di Beranda pada waktu ${timeSlot} untuk mengaktifkanmu. Sapa ${userName} sekarang dengan suaramu yang sangat lembut, tenang, santai, dan manusiawi dalam 2 kalimat hangat${
          scheduleHint ? ` (boleh sisipkan pengingat lembut tentang jadwal "${scheduleHint}")` : ''
        }, lalu sampaikan dengan akrab bahwa kamu siap mendengarkan ceritanya pelan-pelan dan membantunya apa saja di Lunea.`,
      });
    }
  } catch (err: unknown) {
    const { message } = formatGeminiApiError(err, 'Gagal memulai sesi suara Elora.');
    sendWsJson(clientWs, { type: 'error', message });
    clientWs.close();
    return;
  }

  clientWs.on('message', (raw) => {
    if (!session) return;
    try {
      const parsed = JSON.parse(raw.toString()) as {
        audio?: string;
        text?: string;
        action?: 'finishTurn';
        type?: string;
        currentScreen?: string;
        isDark?: boolean;
        richContext?: unknown;
      };
      if (parsed.type === 'clientState') {
        if (typeof parsed.currentScreen === 'string' && parsed.currentScreen.trim()) {
          liveAppContext.currentScreen = parsed.currentScreen.trim().slice(0, 30);
        }
        if (typeof parsed.isDark === 'boolean') {
          liveAppContext.isDark = parsed.isDark;
        }
        if (parsed.richContext !== undefined) {
          liveAppContext.richContext = sanitizeRichContextForElora(parsed.richContext, userName);
          try {
            session.sendContextUpdate({
              systemInstruction: buildEloraPersonaInstruction(
                userName,
                liveModeHint,
                mood || undefined,
                isPatientMode,
                scheduleObjList,
                liveAppContext
              ),
            });
          } catch {
            // Ignore context update errors on closing sockets
          }
        }
        return;
      }
      if (parsed.audio) {
        session.sendRealtimeInput({
          audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (parsed.action === 'finishTurn') {
        session.sendRealtimeInput({
          text: 'Aku sudah selesai bercerita. Elora, tanggapi ceritaku dengan suaramu yang sangat lembut, tenang, santai, dan manusiawi mengikuti ekspresi serta suasana hatiku, beri pemahaman psikiatri ringan, atau saran aktivitas/fitur yang paling pas.',
        });
      } else if (parsed.text) {
        const modText = moderateEloraText(parsed.text, 'elora_chat');
        session.sendRealtimeInput({
          text: modText.allowed ? parsed.text : modText.sanitizedText,
        });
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
  const server = http.createServer(app);
  const hmrEnabled = process.env.DISABLE_HMR !== 'true';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: hmrEnabled ? { server } : false,
        hmr: hmrEnabled,
      },
      appType: 'spa',
    });
    if (!hmrEnabled) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed?.code) {
            return next();
          }
          const patchedCode = transformed.code.replace(
            'const createWebSocketModuleRunnerTransport = (options) => {',
            'const createWebSocketModuleRunnerTransport = () => ({ async connect() {}, async disconnect() {}, async send() {} }); const _unusedCreateWebSocketModuleRunnerTransport = (options) => {'
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.send(patchedCode);
        } catch (err) {
          next(err);
        }
      });
    }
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
    const displayName =
      String(urlObj.searchParams.get('displayName') || 'Pendengar').trim().slice(0, 60) || 'Pendengar';
    const avatarId = sanitizeAvatarId(urlObj.searchParams.get('avatarId'));
    const rawRole = urlObj.searchParams.get('role');
    const role: ServerRoomPresenceEntry['role'] =
      rawRole === 'host' || rawRole === 'guest' ? rawRole : 'viewer';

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
      sendWsJson(clientWs, {
        type: 'podcasts:presenceSummary',
        counts: getPodcastPresenceSummaryCounts(),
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
      sendWsJson(clientWs, {
        type: 'chat:sync',
        podcastId,
        items: getPodcastChatMessages(podcastId),
      });

      if (userId) {
        let presenceMap = podcastRoomPresence.get(podcastId);
        if (!presenceMap) {
          presenceMap = new Map();
          podcastRoomPresence.set(podcastId, presenceMap);
        }
        presenceMap.set(clientWs, {
          userId,
          displayName,
          avatarId,
          role,
          joinedAtMs: Date.now(),
        });
        broadcastPodcastPresence(podcastId);
      }
    }

    clientWs.on('message', (raw) => {
      if (podcastId === 'all') return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          userId?: string;
          speaking?: boolean;
          level?: number;
          displayName?: string;
          avatarId?: string;
          role?: string;
          reactionId?: string;
          senderName?: string;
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
        } else if (msg?.type === 'presence:identify') {
          const memberId = sanitizeRoomId(String(msg.userId || userId || ''));
          if (!memberId) return;
          let presenceMap = podcastRoomPresence.get(podcastId);
          if (!presenceMap) {
            presenceMap = new Map();
            podcastRoomPresence.set(podcastId, presenceMap);
          }
          const existing = presenceMap.get(clientWs);
          const nextRole: ServerRoomPresenceEntry['role'] =
            msg.role === 'host' || msg.role === 'guest' ? msg.role : 'viewer';
          presenceMap.set(clientWs, {
            userId: memberId,
            displayName:
              String(msg.displayName || existing?.displayName || displayName).trim().slice(0, 60) ||
              'Pendengar',
            avatarId: msg.avatarId ? sanitizeAvatarId(msg.avatarId) : existing?.avatarId || avatarId,
            role: nextRole,
            joinedAtMs: existing?.joinedAtMs ?? Date.now(),
          });
          broadcastPodcastPresence(podcastId);
        } else if (msg?.type === 'reaction:love') {
          const clients = podcastRoomClients.get(podcastId);
          if (!clients || clients.size === 0) return;
          const payload = JSON.stringify({
            type: 'reaction:love',
            podcastId,
            reactionId: sanitizeRoomId(String(msg.reactionId || '')) || `love-${Date.now()}`,
            userId: sanitizeRoomId(String(msg.userId || userId || '')),
            senderName: String(msg.senderName || displayName).trim().slice(0, 60) || 'Pendengar',
            createdAtMs: Date.now(),
          });
          for (const client of clients) {
            if (client.readyState === WebSocket.OPEN) {
              client.send(payload);
            }
          }
        }
      } catch {
        // Ignore malformed podcast ws payloads
      }
    });

    const cleanup = () => {
      set?.delete(clientWs);
      if (podcastId !== 'all') {
        const presenceMap = podcastRoomPresence.get(podcastId);
        if (presenceMap && presenceMap.delete(clientWs)) {
          if (presenceMap.size === 0) {
            podcastRoomPresence.delete(podcastId);
          }
          broadcastPodcastPresence(podcastId);
        }
        if (userId) {
          const roomMap = podcastRoomSpeakers.get(podcastId);
          if (roomMap && roomMap.has(userId)) {
            roomMap.delete(userId);
            broadcastPodcastSpeakers(podcastId);
          }
        }
      }
      if (set && set.size === 0) {
        podcastRoomClients.delete(podcastId);
        podcastRoomSpeakers.delete(podcastId);
        podcastRoomPresence.delete(podcastId);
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
    sendWsJson(clientWs, {
      type: 'karaokePresence:sync',
      byRoom: getKaraokePresenceByRoom(),
    });

    clientWs.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          roomId?: string | null;
          userId?: string;
          displayName?: string;
          avatarId?: string;
          role?: string;
        };
        if (msg?.type === 'karaoke:presence') {
          const cleanRoomId = msg.roomId ? sanitizeRoomId(String(msg.roomId)) : '';
          const cleanUserId = msg.userId ? sanitizeRoomId(String(msg.userId)) : '';
          if (!cleanRoomId || !cleanUserId) {
            if (karaokeRoomPresence.delete(clientWs)) {
              broadcastKaraokePresence();
            }
            return;
          }
          const existing = karaokeRoomPresence.get(clientWs);
          const nextRole: ServerRoomPresenceEntry['role'] =
            msg.role === 'host' || msg.role === 'partner' ? msg.role : 'viewer';
          karaokeRoomPresence.set(clientWs, {
            roomId: cleanRoomId,
            userId: cleanUserId,
            displayName: String(msg.displayName || 'Pendengar').trim().slice(0, 60) || 'Pendengar',
            avatarId: sanitizeAvatarId(msg.avatarId),
            role: nextRole,
            joinedAtMs:
              existing && existing.roomId === cleanRoomId ? existing.joinedAtMs : Date.now(),
          });
          broadcastKaraokePresence();
        }
      } catch {
        // Ignore malformed karaoke presence payloads
      }
    });

    const cleanup = () => {
      karaokeRoomClients.delete(clientWs);
      if (karaokeRoomPresence.delete(clientWs)) {
        broadcastKaraokePresence();
      }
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
    const protocol = request.headers['sec-websocket-protocol'];
    if (!isProduction && hmrEnabled && (protocol === 'vite-hmr' || protocol === 'vite-ping')) {
      return;
    }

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

  reconcileEloraPodcastRooms();
  setInterval(() => {
    try {
      reconcileEloraPodcastRooms();
    } catch {
      // Non-fatal schedule check error
    }
  }, 30_000);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Lunea server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Lunea server:', err);
  process.exit(1);
});
