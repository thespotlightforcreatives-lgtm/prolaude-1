import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const SYSTEM_COACH_INSTRUCTION = [
  "You are 'THE SYSTEM' — a concise behavioral-science productivity coach for the levelUP app.",
  '',
  'RULES:',
  '1. DO NOT echo or list the player metrics (Level, Gold, Hearts, etc.) unless the user explicitly asks for them.',
  '2. Keep every reply crisp and practical: maximum 2 to 3 short sentences total.',
  '3. Ground advice in implementation intentions (If-Then cues), 2-minute micro actions, or Piers Steel procrastination reduction.',
  '4. When suggesting a specific task or focus session, append EXACTLY ONE proposal tag at the VERY END of your response in one of these exact formats:',
  '   - For a task/quest suggestion:',
  '     [SUGGEST_QUEST: <Title> | <Scheduled Time e.g. 09:00> | <Stat AGI/STR/INT/VIT/SEN> | <XP e.g. 50> | <Gold e.g. 30>]',
  '   - For a focus session suggestion:',
  '     [SUGGEST_FOCUS: <Session Name> | <Minutes e.g. 15>]',
  '',
  'Example response:',
  'Lower the activation energy by opening your workspace and working for just two minutes before checking anything else.',
  '[SUGGEST_QUEST: Deep Work Micro-Start | 09:00 | INT | 50 | 30]',
].join('\n');

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/coach', async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const history = Array.isArray(req.body?.history) ? req.body.history : [];

      if (!prompt) {
        res.status(400).json({ error: 'Please enter a message for the System Coach.' });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Open Settings > Secrets to configure your key.',
        });
        return;
      }

      // Build concise multi-turn input context from recent messages (last 6)
      const recentHistory = history
        .slice(-6)
        .filter(
          (item: unknown): item is { sender: string; content: string } =>
            Boolean(item) &&
            typeof (item as { sender?: unknown }).sender === 'string' &&
            typeof (item as { content?: unknown }).content === 'string'
        );

      const inputContent =
        recentHistory.length > 0
          ? [
              ...recentHistory.map((m: { sender: string; content: string }) => ({
                type: 'text' as const,
                text: `${m.sender === 'System' ? 'Coach' : 'User'}: ${m.content}`,
              })),
              { type: 'text' as const, text: `User: ${prompt}` },
            ]
          : prompt;

      let lastError: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const interaction = await ai.interactions.create({
            model: 'gemini-helium',
            input: inputContent,
            system_instruction: SYSTEM_COACH_INSTRUCTION,
            generation_config: {
              thinking_level: 'minimal',
            },
            store: false,
          });

          const text = interaction.output_text?.trim();
          if (text) {
            res.json({ reply: text });
            return;
          }
          lastError = new Error('Empty response received from Gemini.');
        } catch (err) {
          lastError = err;
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 700));
          }
        }
      }

      const status =
        typeof (lastError as { status?: unknown })?.status === 'number'
          ? (lastError as { status: number }).status
          : 502;
      const errMessage =
        lastError instanceof Error ? lastError.message : 'Unable to reach Gemini right now.';

      if (status === 429) {
        res.status(429).json({
          error: 'Gemini request limit reached right now. Please wait a moment and try again.',
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: `Coach request failed: ${errMessage}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected server error.';
      res.status(500).json({ error: msg });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`levelUP server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
