import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { runSupabaseKeepAlive } from './api/keep-alive';
import { runReminderCheckout } from './api/reminder-checkout';
import { runReminderOvertime } from './api/reminder-overtime';
import { runAutoEndOvertime } from './api/auto-end-overtime';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Supabase Keep-Alive Endpoint (prevents Supabase free-tier database from auto-pausing due to inactivity)
  app.get('/api/keep-alive', async (_req, res) => {
    try {
      const payload = await runSupabaseKeepAlive();
      res.status(200).json(payload);
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        message: error?.message || 'Supabase keep-alive failed',
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Disabled Checkout Email Reminder Endpoint (Zero Email Notification Policy)
  app.all('/api/reminder-checkout', async (_req, res) => {
    try {
      const payload = await runReminderCheckout();
      res.status(200).json(payload);
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        message: error?.message || 'Failed to execute checkout reminder status endpoint',
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Disabled Overtime Email Reminder Endpoint (Zero Email Notification Policy)
  app.all('/api/reminder-overtime', async (_req, res) => {
    try {
      const payload = await runReminderOvertime();
      res.status(200).json(payload);
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        message: error?.message || 'Failed to execute overtime reminder status endpoint',
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Disabled Auto-End Overtime Endpoint (Check-Out must ALWAYS be manual with mandatory job description)
  app.all('/api/auto-end-overtime', async (_req, res) => {
    try {
      const payload = await runAutoEndOvertime();
      res.status(200).json(payload);
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        message: error?.message || 'Failed to execute auto-end overtime status endpoint',
        timestamp: new Date().toISOString(),
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use((req, _res, next) => {
      if (req.url && (req.url.includes('/src/') || req.url === '/')) {
        vite.moduleGraph.invalidateAll();
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Futari Portal Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
