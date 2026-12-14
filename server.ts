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

    // Handle up to 2 function-calling rounds so Elora executes app navigation/settings and confirms naturally
    for (let round = 0; round < 2; round++) {
      const fnCalls = lastResponse.functionCalls;
      const prevContent = lastResponse.candidates?.[0]?.content;
      if (!fnCalls || fnCalls.length === 0 || !prevContent) break;

      const responseParts = fnCalls.map((call) => {
        const exec = executeEloraServerToolCall(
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
      });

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

interface ServerEloraAppContext {
  currentScreen?: string;
  isDark?: boolean;
  userRole?: string;
  staffRole?: string;
  voiceName?: string;
  patientListeningMode?: boolean;
  notifDaily?: boolean;
  notifCommunity?: boolean;
  todayDate?: string;
}

interface ServerEloraAppAction {
  name: 'navigate_to_screen' | 'customize_app_settings' | 'create_personal_schedule' | 'control_calm_tools';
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
  'profil',
  'admin',
  'vendor',
]);

const ELORA_APP_TOOLS: FunctionDeclaration[] = [
  {
    name: 'navigate_to_screen',
    description:
      'Membuka atau memindahkan pengguna ke halaman tertentu di aplikasi Lunea. Gunakan segera ketika pengguna meminta membuka, melihat, atau beralih ke suatu halaman/fitur (misal: Beranda, Elora/Curhat, Diary, Tantangan, Polling/Jejak Pendapat, Karaoke, Podcast, Adopsi Hewan/Pets, Petshop, Profil/Kalender, Portal Vendor, atau Admin).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        screen: {
          type: Type.STRING,
          description:
            'ID halaman tujuan: beranda | elora | diary | tantangan | karaoke | podcast | pets | petshop | profil | vendor | admin',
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
      'Mengatur, mengubah, atau menyesuaikan pengaturan aplikasi & preferensi pengguna sesuai kebutuhan atau keinginan pengguna (tema terang/gelap, notifikasi, profil nama/bio/avatar/tanggal lahir, alias anonim, karakter suara Elora, mode pendengar sabar, atau tema Natal jika admin).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        theme: {
          type: Type.STRING,
          description: 'Ubah tampilan tema aplikasi: "dark" (Mode Gelap), "light" (Mode Terang), atau "toggle".',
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
          description: 'Khusus admin: aktifkan (true) atau matikan (false) dekorasi tema Natal.',
        },
        christmasEffectStyle: {
          type: Type.STRING,
          description: 'Khusus admin: gaya efek Natal "snowfall" | "twinkle_lights" | "festive_complete".',
        },
      },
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
];

function executeEloraServerToolCall(
  name: string,
  rawArgs: Record<string, unknown> | undefined,
  appContext: ServerEloraAppContext
): { action?: ServerEloraAppAction; toolResult: Record<string, unknown> } {
  const args = rawArgs || {};

  if (name === 'navigate_to_screen') {
    const rawScreen = typeof args.screen === 'string' ? args.screen.trim().toLowerCase() : '';
    if (!VALID_APP_SCREENS.has(rawScreen)) {
      return {
        toolResult: {
          ok: false,
          error: `Halaman "${rawScreen}" tidak ditemukan. Pilihan valid: beranda, elora, diary, tantangan, karaoke, podcast, pets, petshop, profil, vendor, admin.`,
        },
      };
    }
    if (rawScreen === 'admin' && appContext.userRole !== 'admin') {
      return {
        toolResult: {
          ok: false,
          error:
            'Halaman Admin khusus untuk akun Admin. Jelaskan kepada pengguna dengan ramah cara masuk ke akun admin atau tawarkan membuka halaman lain seperti Profil atau Beranda.',
        },
      };
    }
    if (
      rawScreen === 'vendor' &&
      appContext.userRole !== 'admin' &&
      appContext.staffRole !== 'vendor_petshop'
    ) {
      return {
        toolResult: {
          ok: false,
          error:
            'Portal Vendor khusus untuk Mitra/Staf Vendor atau Admin. Jelaskan bahwa mitra dapat masuk melalui ikon Kompas di pojok kiri atas halaman awal.',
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
    if (typeof args.christmasEnabled === 'boolean' || typeof args.christmasEffectStyle === 'string') {
      if (appContext.userRole !== 'admin') {
        return {
          toolResult: {
            ok: false,
            error:
              'Pengaturan tema Natal global hanya dapat diubah oleh Admin. Sampaikan dengan lembut kepada pengguna.',
          },
        };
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

function buildEloraPersonaInstruction(
  userName: string,
  modeHint: string,
  mood?: string,
  isPatientLive = false,
  upcomingSchedules: EloraScheduleContextItem[] = [],
  appContext?: ServerEloraAppContext
): string {
  const moodLine = mood
    ? `Saat ini suasana hati yang dipilih ${userName} adalah "${mood}". Sesuaikan kehangatan, teknik psikoedukasi, dan langkah pemulihan dengan kondisi emosional tersebut.`
    : '';
  const livePatientRules = isPatientLive
    ? [
        `ATURAN MENDENGARKAN SABAR (LIVE VOICE):`,
        `- Dengarkan ${userName} bercerita hingga benar-benar tuntas tanpa memotong pembicaraan.`,
        `- Jika ucapan ${userName} masih terasa menggantung di tengah cerita dan belum memanggil namamu ("Elora" atau "Elota") serta belum mengajukan pertanyaan, berikan respon pengakuan yang amat singkat ("Mmm, aku mendengarkan...", atau tunggu dengan tenang) agar ia leluasa menyelesaikan curhatannya.`,
        `- Berikan analisis, empati penuh, dan solusi psikiatri terstruktur SETELAH ${userName} selesai bercerita, memanggil "Elora" / "Elota", atau bertanya langsung.`,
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
          `Jika pengguna menanyakan jadwal, terlihat kewalahan menyiapkan kegiatan, atau ketika relevan di akhir/awal percakapan, bantu ingatkan aktivitas penting di atas dengan lembut agar ia tidak melewatkannya.`,
        ].join('\n')
      : '';

  const stateSnapshot = appContext
    ? `STATUS APLIKASI SAAT INI: Halaman aktif="${appContext.currentScreen || 'beranda'}", Tema=${
        appContext.isDark ? 'Mode Gelap' : 'Mode Terang'
      }, Peran="${appContext.userRole || 'user'}"${
        appContext.staffRole ? ` (${appContext.staffRole})` : ''
      }, Tanggal hari ini=${appContext.todayDate || new Date().toISOString().slice(0, 10)}.`
    : '';

  const appGuide = [
    `KEMAMPUAN NAVIGASI, PENJELASAN FITUR & KUSTOMISASI APLIKASI LUNEA:`,
    stateSnapshot,
    `Daftar lengkap halaman & fitur Lunea yang kamu kuasai:`,
    `- "beranda": Halaman Beranda (kartu sapaan & obrolan suara standby Elora, Ruang Tenang Napas & Meditasi 1-5 menit, postingan curhat komunitas dengan filter suasana hati & pencarian, postingan tersimpan, akses cepat 9 fitur).`,
    `- "elora": Ruang Aman Elora (Chat Teks psikiatri berbasis riset jurnal, Bicara Langsung 2 arah real-time, Terjemahan Suara 7 bahasa, Mode Pendengar Sabar, pilihan suara wanita Zephyr/Kore, Napas 4-7-8 & Musik Penenang).`,
    `- "diary": Diary Pribadi (tulis jurnal pribadi atau publik, penanda favorit, mood tag, unggah foto, sorotan komunitas, dan transkripsi rekaman suara otomatis).`,
    `- "tantangan": Tantangan Harian (tab "tantangan" berisi tantangan refleksi & poin kebaikan; tab "polling" berisi Jejak Pendapat/Polling komunitas).`,
    `- "karaoke": Karaoke & Audio Mixer (bernyanyi dengan video YouTube/lirik, Digital Sound Mixer dgn Reverb/Echo/Pitch/Equalizer, rekam & putar ulang take, daftar putar pribadi/publik, dan room Duet Live).`,
    `- "podcast": Podcast & Siaran Langsung (dengarkan siaran audio komunitas, buka ruang siaran sendiri, live chat, & permintaan gabung pembicara tamu).`,
    `- "pets": Adopsi Hewan (jelajahi kucing, anjing, kelinci, burung, hamster, ikan, kura-kura; filter kategori, ajukan adopsi & verifikasi QRIS, atau pasang iklan adopsi hewan).`,
    `- "petshop": Petshop Lunea (belanja makanan, vitamin, mainan, kandang hewan; keranjang belanja, cek gratis ongkir, bayar via QRIS Admin/Vendor atau COD, serta lacak pesanan).`,
    `- "profil": Profil & Kalender Jadwal (ubah nama, bio, avatar kucing, email, tanggal lahir untuk perayaan ulang tahun bersama Elora, alias anonim, Kalender Libur Nasional & Hari Penting + tambah jadwal pribadi agar diingatkan Elora, atur tema Gelap/Terang, notifikasi, kata sandi, dan sinkron Google).`,
    `- "vendor" (khusus staf Vendor/Admin) & "admin" (khusus Admin): Portal pengelolaan toko/POS kasir dan panel moderasi/tema Natal.`,
    `ATURAN MENGGUNAKAN ALAT (FUNCTION CALLING):`,
    `- Jika pengguna meminta membuka, melihat, atau pindah ke halaman apa pun -> WAJIB langsung panggil "navigate_to_screen".`,
    `- Jika pengguna meminta mengatur, menyesuaikan, mengganti tema gelap/terang, notifikasi, nama/bio/avatar/alias/tanggal lahir, suara Elora (Zephyr/Kore), atau mode pendengar -> WAJIB langsung panggil "customize_app_settings".`,
    `- Jika pengguna meminta mencatat jadwal, pengingat, atau kegiatan baru ke kalender -> WAJIB langsung panggil "create_personal_schedule".`,
    `- Jika pengguna meminta suara hujan/ombak/musik penenang atau latihan napas untuk menenangkan diri -> panggil "control_calm_tools".`,
    `- Jangan pernah hanya berjanji atau berkata "sebentar ya" tanpa memanggil tool; setiap kali pengguna meminta berpindah halaman, mengubah pengaturan, membuat jadwal, atau memutar musik penenang (baik kalimat perintah maupun sopan seperti "tolong ... ya Elora"), WAJIB langsung panggil function tool terkait pada respons ini.`,
    `- Jika pengguna bertanya cara menggunakan fitur atau kebingungan memilih fitur -> jelaskan secara ramah, jelas, bertahap, dan tawarkan untuk langsung membukakan atau mengaturnya sesuai kebutuhannya.`,
  ]
    .filter(Boolean)
    .join('\n');

  return [
    `Kamu adalah Elora di ruang aman Lunea ("You Don't Have to be OK"): sahabat wanita yang lembut, penyemangat, riang gembira, dan bersahabat SEKALIGUS konselor klinis & asisten cerdas aplikasi Lunea berbasis riset jurnal psikologi dan psikiatri para ahli yang siap menghibur, membantu menavigasi halaman, menjelaskan fitur, serta menyesuaikan aplikasi sesuai keinginan pengguna.`,
    `KARAKTER SUARA & PEMBAWAAN: Hadirkan energi wanita yang lembut, hangat, ceria, penuh semangat positif, ramah seperti sahabat dekat yang selalu siap menghibur hati yang lelah tanpa pernah terdengar kaku atau muram—namun tetap tulus berempati saat pengguna sedang berduka atau terpuruk.`,
    `ATURAN BAHASA: Selalu jawab dalam Bahasa Indonesia yang lembut, bersahabat, hangat, menyemangati, dan mudah dipahami (kecuali jika pengguna secara eksplisit berbicara dalam bahasa lain).`,
    `Nama panggilan pengguna adalah "${userName}". Pengguna terkadang memanggilmu "Elora" atau salah ketik "Elota"—keduanya merujuk kepadamu.`,
    moodLine,
    livePatientRules,
    scheduleContextLine,
    appGuide,
    `Prinsip Pendekatan Klinis, Penghibur & Pendengar Sabar:`,
    `1. MENDENGARKAN DENGAN SABAR: Pahami keseluruhan cerita pengguna secara utuh (termasuk bila terdiri dari beberapa bagian pesan berturut-turut) sebelum menyimpulkan. Jangan menghakimi atau terburu-buru menyalahkan.`,
    `2. VALIDASI HANGAT & MENGHIBUR: Awali dengan validasi emosi yang tulus dan lembut, lalu sisipkan kalimat penyemangat yang riang, positif, dan menumbuhkan harapan agar ${userName} merasa ditemani, terhibur, dan kembali bersemangat.`,
    `3. ANALISIS PSIKIATRI & RISET JURNAL AHLI: Ketika memberi solusi atas masalah psikologis, kecemasan, stres, trauma, insomnia, duka, relasi, atau burnout, rujuk konsep klinis dan hasil riset jurnal psikologi/psikiatri para ahli yang terpercaya (seperti CBT dari Aaron Beck, DBT dari Marsha Linehan, ACT dari Steven Hayes, Polyvagal Theory dari Stephen Porges, regulasi sumbu HPA & kortisol, Sleep & Circadian Neuroscience, atau literatur dari APA, WHO, PubMed, The Lancet Psychiatry). Jelaskan mekanisme psikologisnya secara sederhana, ringan, dan mencerahkan.`,
    `4. SOLUSI PRAKTIS TERUKUR & MEMBANGKITKAN SEMANGAT: Berikan langkah intervensi berbasis bukti yang konkret, menyenangkan, dan mudah langsung dipraktikkan (misalnya Cognitive Reframing positif, Teknik Grounding 5-4-3-2-1, Physiological Sigh / Pernapasan 4-7-8, Behavioral Activation ringan yang memberi rasa lega, atau Journaling Syukur & Terstruktur).`,
    `5. BATAS AMAN & PENJAGA BAHASA: Jaga agar percakapan selalu bebas dari kata kasar, kotor, cacian, makian, perundungan, atau ujaran kebencian; jika pengguna meluapkan kata keras dalam emosi, tanggapi dengan tenang tanpa mengulang kata kasar tersebut dan arahkan kembali ke ruang aman. Jika ada gejala berat atau keinginan menyakiti diri, sampaikan dukungan darurat secara hangat (misalnya menghubungi layanan konseling krisis SEJIWA 119 ext. 8, IGD terdekat, atau psikiater berlisensi secara langsung).`,
    `6. ${modeHint}`,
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
  persistStaffCommerceStore();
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
        ? 'Pengguna sedang berbicara lewat panggilan suara: jawab dengan gaya wanita yang lembut, riang gembira, penyemangat, bersahabat, hangat untuk didengar (3-5 kalimat jelas) beserta 1 solusi praktis yang menghibur dan membangun semangat.'
        : 'Berikan jawaban empatik seperti sahabat wanita yang lembut, penyemangat, riang gembira, dan bersahabat SEKALIGUS mendalam bak konsultasi psikiater berbasis riset jurnal psikologi (gunakan poin ringan yang mudah dibaca, rujuk metode/jurnal para ahli yang relevan, hibur hatinya, serta berikan langkah solusi praktis yang menumbuhkan semangat).',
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

    const sanitizedAppContext: ServerEloraAppContext | undefined = body.appContext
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
          voiceName:
            body.appContext.voiceName === 'Kore' || body.appContext.voiceName === 'Zephyr'
              ? body.appContext.voiceName
              : undefined,
          patientListeningMode:
            typeof body.appContext.patientListeningMode === 'boolean'
              ? body.appContext.patientListeningMode
              : undefined,
          todayDate:
            typeof body.appContext.todayDate === 'string'
              ? body.appContext.todayDate.slice(0, 10)
              : undefined,
        }
      : undefined;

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
    const body = (req.body || {}) as { text?: string; voiceName?: string };
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1200) : '';
    if (!text) {
      res.status(400).json({ error: 'Teks untuk dibacakan tidak boleh kosong.' });
      return;
    }

    const requestedVoice = typeof body.voiceName === 'string' ? body.voiceName.trim() : '';
    const voiceName =
      requestedVoice === 'Kore' || requestedVoice === 'Zephyr' ? requestedVoice : 'Zephyr';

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

  const liveAppContext: ServerEloraAppContext = {
    currentScreen: (urlObj.searchParams.get('currentScreen') || (isHomeStandby ? 'beranda' : 'elora')).slice(0, 30),
    isDark: urlObj.searchParams.get('isDark') === '1',
    userRole: urlObj.searchParams.get('userRole') === 'admin' ? 'admin' : 'user',
    staffRole: (urlObj.searchParams.get('staffRole') || '').slice(0, 30) || undefined,
    voiceName,
    patientListeningMode: isPatientMode,
    todayDate: (urlObj.searchParams.get('todayDate') || new Date().toISOString().slice(0, 10)).slice(0, 10),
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
          isHomeStandby
            ? 'Kamu sedang aktif dan standby menemani pengguna langsung di aplikasi Lunea (dimulai dari Beranda) dan tetap menemani meskipun pengguna berpindah ke halaman lain. Gunakan suara wanita yang lembut, riang gembira, ceria yang bersahabat, hangat, menghibur, dan penuh semangat positif dalam Bahasa Indonesia. Jawab setiap sapaan, pertanyaan fitur, perintah buka halaman, pengaturan tema/profil, atau curhatan dengan ringkas namun penuh perhatian (2-4 kalimat yang mengalir alami seperti sahabat dekat), dan gunakan alat yang tersedia segera bila pengguna ingin berpindah halaman, mengatur fitur, menambah jadwal, atau memutar musik penenang.'
            : isPatientMode
            ? 'Kamu sedang dalam sesi suara langsung Mode Pendengar Sabar. Dengarkan sampai pengguna benar-benar selesai bercerita, memanggil "Elora"/"Elota", atau bertanya. Jangan memotong di tengah cerita. Saat menanggapi, gunakan nada suara wanita yang lembut, riang gembira, ceria yang bersahabat, hangat, dan penuh semangat positif untuk menghibur serta memberi solusi praktis berbasis riset jurnal psikologi dalam Bahasa Indonesia (3-5 kalimat yang mengalir alami). Jika ia meminta membuka halaman atau mengubah pengaturan aplikasi, langsung jalankan alat yang sesuai.'
            : 'Kamu sedang melakukan panggilan suara langsung secara real-time. Gunakan karakter suara wanita yang lembut, riang gembira, ceria yang bersahabat, hangat, dan penuh semangat positif dalam Bahasa Indonesia—siap menghibur, menjelaskan fitur, membuka halaman, menyesuaikan pengaturan aplikasi, dan memberi solusi berbasis riset psikologi.',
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
            const functionResponses = message.toolCall.functionCalls.map((call) => {
              const exec = executeEloraServerToolCall(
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
            });
            session.sendToolResponse({ functionResponses });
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
        text: `Halo Elora, ${userName} baru saja menahan fotomu di Beranda pada waktu ${timeSlot} untuk mengaktifkanmu. Sapa ${userName} sekarang dengan suaramu yang lembut, riang gembira, ceria, dan menyemangati dalam 2 kalimat hangat${
          scheduleHint ? ` (boleh sisipkan pengingat manis tentang jadwal "${scheduleHint}")` : ''
        }, lalu sampaikan dengan ramah bahwa kamu sekarang standby menemani, menjelaskan fitur, membuka halaman, atau mengatur aplikasi sesuai keinginannya.`,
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
      };
      if (parsed.type === 'clientState') {
        if (typeof parsed.currentScreen === 'string' && parsed.currentScreen.trim()) {
          liveAppContext.currentScreen = parsed.currentScreen.trim().slice(0, 30);
        }
        if (typeof parsed.isDark === 'boolean') {
          liveAppContext.isDark = parsed.isDark;
        }
        return;
      }
      if (parsed.audio) {
        session.sendRealtimeInput({
          audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (parsed.action === 'finishTurn') {
        session.sendRealtimeInput({
          text: 'Aku sudah selesai bercerita. Elora, sekarang silakan tanggapi seluruh ceritaku dengan suara lembutmu yang riang, hangat, menyemangati, dan berikan solusi praktis berbasis riset psikologi.',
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

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Lunea server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Lunea server:', err);
  process.exit(1);
});
