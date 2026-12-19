import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AiServiceError,
  generateLiveSketchLesson,
  generateTutorReply,
  getHealthSnapshot,
  synthesizeSpeech,
  transcribeVoiceInput,
} from './server/ai/geminiService';
import type { Lang } from './src/types/lesson';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Minimal security headers to discourage framing leaks and MIME sniffing
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json(getHealthSnapshot());
  });

  app.post('/api/generate-live-sketch', async (req, res) => {
    try {
      const question = typeof req.body?.question === 'string' ? req.body.question : '';
      const language: Lang = req.body?.language === 'en' ? 'en' : 'bn';
      const result = await generateLiveSketchLesson(question, language);
      res.json(result);
    } catch (error) {
      if (error instanceof AiServiceError) {
        res.status(error.status).json({ error: error.message, code: error.code });
        return;
      }
      console.error('[generate-live-sketch] Unexpected error:', error);
      res.status(500).json({ error: 'Unexpected server error.', code: 'INTERNAL_ERROR' });
    }
  });

  app.post('/api/teach', async (req, res) => {
    try {
      const question = typeof req.body?.question === 'string' ? req.body.question : '';
      const language: Lang = req.body?.language === 'en' ? 'en' : 'bn';
      const currentTopic =
        typeof req.body?.currentTopic === 'string' ? req.body.currentTopic : undefined;
      const reply = await generateTutorReply({ question, language, currentTopic });
      res.json(reply);
    } catch (error) {
      if (error instanceof AiServiceError) {
        res.status(error.status).json({ error: error.message, code: error.code });
        return;
      }
      console.error('[teach] Unexpected error:', error);
      res.status(500).json({ error: 'Unexpected server error.', code: 'INTERNAL_ERROR' });
    }
  });

  app.post('/api/tts-speech', async (req, res) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text : '';
      const language: Lang = req.body?.language === 'en' ? 'en' : 'bn';
      const voice = typeof req.body?.voice === 'string' ? req.body.voice : undefined;
      const audio = await synthesizeSpeech({ text, language, voice });
      res.json(audio);
    } catch (error) {
      if (error instanceof AiServiceError) {
        res.status(error.status).json({ error: error.message, code: error.code });
        return;
      }
      console.error('[tts-speech] Unexpected error:', error);
      res.status(500).json({ error: 'Unexpected server error.', code: 'INTERNAL_ERROR' });
    }
  });

  app.post('/api/transcribe', async (req, res) => {
    try {
      const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/webm';
      const language: Lang = req.body?.language === 'en' ? 'en' : 'bn';
      const transcript = await transcribeVoiceInput({ audioBase64, mimeType, language });
      res.json(transcript);
    } catch (error) {
      if (error instanceof AiServiceError) {
        res.status(error.status).json({ error: error.message, code: error.code });
        return;
      }
      console.error('[transcribe] Unexpected error:', error);
      res.status(500).json({ error: 'Unexpected server error.', code: 'INTERNAL_ERROR' });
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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RESTART AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RESTART AI server:', err);
  process.exit(1);
});
