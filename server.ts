import 'dotenv/config';
import express from 'express';
import { clerkMiddleware, getAuth } from '@clerk/express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

let cachedAi: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequestBody {
  prompt?: string;
  scope?: string;
  scopeLabel?: string;
  history?: ChatHistoryItem[];
  portfolioContext?: string;
}

const app = express();
// Attach verified Clerk session state before parsing or handling protected API requests.
app.use('/api/assistant', clerkMiddleware());
app.use(express.json({ limit: '1mb' }));

app.post('/api/assistant/chat', async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: 'Authentication required. Please sign in and try again.' });
    return;
  }

  const body = (req.body || {}) as ChatRequestBody;
  const rawPrompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

  if (!rawPrompt) {
    res.status(400).json({ error: 'Prompt is required.' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Configure it in Settings > Secrets to enable live AI responses.',
    });
    return;
  }

  const scopeLabel = typeof body.scopeLabel === 'string' && body.scopeLabel.trim()
    ? body.scopeLabel.trim()
    : 'All Repository (142)';

  const portfolioContext = typeof body.portfolioContext === 'string'
    ? body.portfolioContext.slice(0, 18000)
    : '';

  const history = Array.isArray(body.history)
    ? body.history
        .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
        .slice(-8)
    : [];

  const systemInstruction = `You are Asterisk AI, an enterprise legal operations and contract intelligence assistant for Acme Corp Legal Ops.

Active analysis scope: ${scopeLabel}

Rules:
1. Be concise, authoritative, structured, and commercially focused. Use short Markdown headings, bullets, and compact Markdown comparison tables when comparing multiple agreements.
2. ALWAYS cite supporting clauses inline using exact bracketed tokens matching the dataset below, for example:
   [Northstar · p.4 §4.2]
   [Northstar · p.7 §7.1]
   [Northstar · p.9 §9.4]
   [Meridian · p.6 §5.3]
   [Helios DPA · p.7 §6.1]
   [Apex · p.5 §3.2]
   [Cobalt NDA · p.2 §2.1]
   Only emit citation tokens that actually exist in the contract context below.
3. Quantify financial values, notice windows, price caps, renewal dates, and risk scores exactly as provided in the dataset.
4. End every response with a brief 1-line note only if risk escalation or legal counsel review is warranted — do not add generic fluff or greetings.
5. Never invent clauses or claim facts not supported by the provided portfolio context.

Portfolio & Active Contract Grounding Data:
${portfolioContext}`;

  const transcriptParts: string[] = [];
  if (history.length > 0) {
    transcriptParts.push('Conversation history:');
    for (const item of history) {
      const label = item.role === 'user' ? 'User' : 'Asterisk AI';
      transcriptParts.push(`${label}: ${item.content.slice(0, 2000)}`);
    }
    transcriptParts.push('');
  }
  transcriptParts.push(`Current user question: ${rawPrompt}`);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const stream = await ai.interactions.create({
      model: 'gemini-helium',
      input: transcriptParts.join('\n'),
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'low',
      },
      stream: true,
      store: false,
    });

    for await (const event of stream) {
      if (res.writableEnded) break;
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        sendEvent({ type: 'delta', text: event.delta.text });
      }
    }

    if (!res.writableEnded) {
      sendEvent({ type: 'done' });
      res.end();
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reach Gemini AI service.';
    console.error('Asterisk AI error:', err);
    if (!res.writableEnded) {
      let friendly = message;
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        friendly = 'Gemini API key is invalid or unauthorized. Please verify your key in Settings > Secrets.';
      } else if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        friendly = 'Gemini API quota exceeded. Please wait briefly or select a billing-enabled key in Settings > Secrets.';
      }
      sendEvent({ type: 'error', message: friendly });
      res.end();
    }
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(indexPath, 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distIndexPath = path.resolve(distPath, 'index.html');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || path.extname(req.path)) {
        res.status(404).end();
        return;
      }
      if (!fs.existsSync(distIndexPath)) {
        res.status(503).send('Build output not found. Run "npm run build" before starting in production.');
        return;
      }
      res.sendFile(distIndexPath, (err) => {
        if (err) next(err);
      });
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Asterisk server running on http://localhost:${PORT}`);
  });
}

startServer();
