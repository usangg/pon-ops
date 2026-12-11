import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildData } from './data.js';
import { createModel } from './model.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '..', 'public');

export function createApp({ data = buildData(), model = createModel(data) } = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self' data:",
        "connect-src 'self'",
      ].join('; '),
    });
    next();
  });

  app.get('/api/health', (req, res) => {
    res.json(model.health());
  });

  app.get('/api/overview', (req, res) => {
    res.json(model.overview());
  });

  app.get('/api/olts', (req, res) => {
    const items = model.listOlts();
    res.json({ items, total: items.length });
  });

  app.get('/api/olts/:id', (req, res) => {
    const olt = model.getOlt(req.params.id);
    if (!olt) return res.status(404).json({ error: 'olt_not_found' });
    return res.json(olt);
  });

  app.get('/api/ports', (req, res) => {
    res.json(model.listPorts(req.query));
  });

  app.get('/api/ports/:id', (req, res) => {
    const port = model.getPort(req.params.id);
    if (!port) return res.status(404).json({ error: 'port_not_found' });
    return res.json(port);
  });

  app.get('/api/onts', (req, res) => {
    res.json(model.listOnts(req.query));
  });

  app.get('/api/onts/:id', (req, res) => {
    const ont = model.getOnt(req.params.id);
    if (!ont) return res.status(404).json({ error: 'ont_not_found' });
    return res.json(ont);
  });

  app.get('/api/search', (req, res) => {
    res.json(model.search(req.query.q));
  });

  app.get('/api/mac', (req, res) => {
    res.json(model.macSearch(req.query.q || req.query.mac));
  });

  app.get('/api/mac/:mac', (req, res) => {
    res.json(model.macSearch(req.params.mac));
  });

  app.get('/api/offline', (req, res) => {
    res.json(model.offline());
  });

  app.get('/api/duplicates', (req, res) => {
    res.json(model.duplicates());
  });

  app.get('/api/stats', (req, res) => {
    res.json(model.stats());
  });

  app.get('/api/events', (req, res) => {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    res.json({ items: model.events(limit) });
  });

  app.get('/api/stream', (req, res) => {
    res.set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders?.();

    const send = () => {
      const payload = JSON.stringify(model.overview());
      res.write(`event: overview\ndata: ${payload}\n\n`);
    };
    send();
    const timer = setInterval(() => {
      res.write(`: heartbeat ${Date.now()}\n\n`);
      send();
    }, 10000);
    req.on('close', () => clearInterval(timer));
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'not_found', path: req.originalUrl });
  });

  app.use(express.static(publicDir, { etag: true, maxAge: '1h' }));

  app.get(/.*/, (req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) return next(err);
    return res.status(500).json({ error: 'internal_error' });
  });

  return app;
}
