import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '1mb' }));

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface EloraChatBody {
  message?: string;
  history?: ChatTurn[];
  userName?: string;
  mode?: 'chat' | 'voice';
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'lunea-server' });
});

app.post('/api/elora/chat', async (req, res) => {
  try {
    const body = (req.body || {}) as EloraChatBody;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    const userName = typeof body.userName === 'string' && body.userName.trim()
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
          .slice(-10)
      : [];

    const ai = createGeminiClient();

    const modeHint =
      body.mode === 'voice'
        ? 'Pengguna sedang berbicara lewat mode panggilan suara (Voice Call), jadi jawab dengan kalimat hangat, ringkas, dan natural saat dibacakan (2-4 kalimat).'
        : 'Jawab dengan hangat, empatik, suportif, tidak menghakimi, dan ringkas (2-5 kalimat) dalam Bahasa Indonesia.';

    const systemInstruction = [
      `Kamu adalah Elora, AI Care Companion yang hangat, lembut, dan penuh empati di platform kesehatan mental Lunea.`,
      `Nama panggilan pengguna adalah "${userName}".`,
      `Prinsipmu:`,
      `- Dengarkan dengan tulus, validasi perasaan pengguna tanpa menghakimi.`,
      `- Berikan ruang aman ("You Don't Have to be OK") dan langkah kecil yang menenangkan (misalnya tarik napas perlahan, menulis diary, atau beristirahat).`,
      `- Jangan pernah mendiagnosis kondisi medis/klinis; bila pengguna menunjukkan krisis berat atau menyakiti diri, dorong dengan lembut untuk menghubungi profesional atau layanan darurat terdekat.`,
      `- ${modeHint}`,
    ].join('\n');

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

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
      },
    });

    const reply = (response.text || '').trim();
    if (!reply) {
      res.status(502).json({ error: 'Elora tidak dapat memberikan respons saat ini. Coba lagi sebentar.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungi Elora AI.';
    const status = message.includes('GEMINI_API_KEY') ? 500 : 502;
    res.status(status).json({ error: message });
  }
});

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
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lunea server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Lunea server:', err);
  process.exit(1);
});
