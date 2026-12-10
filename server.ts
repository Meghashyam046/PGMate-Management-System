import fs from 'fs';
import path from 'path';
import express from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { connectDatabase, isMongoConnected } from './server/config/db.js';
import authRoutes from './server/routes/auth.routes.js';
import roomRoutes from './server/routes/room.routes.js';
import tenantRoutes from './server/routes/tenant.routes.js';
import complaintRoutes from './server/routes/complaint.routes.js';
import noticeRoutes from './server/routes/notice.routes.js';
import dashboardRoutes from './server/routes/dashboard.routes.js';
import photoRoutes from './server/routes/photo.routes.js';
import menuRoutes from './server/routes/menu.routes.js';
import paymentRoutes from './server/routes/payment.routes.js';
import locationRoutes from './server/routes/location.routes.js';
import { notFound, errorHandler } from './server/middleware/error.middleware.js';

dotenv.config();

async function startServer() {
  await connectDatabase();

  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  // Basic security headers compatible with iframe previews
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Strict same-origin / configured APP_URL CORS (never wildcard '*' on authenticated endpoints)
  const allowedOrigins = new Set(
    [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      process.env.APP_URL?.trim(),
    ].filter((v): v is string => Boolean(v))
  );

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'PGMate API',
      storage: isMongoConnected() ? 'mongodb' : 'local-store',
      timestamp: new Date().toISOString(),
    });
  });

  // Downloadable complete source code export
  app.get('/downloads/PGMate_Complete_Source_Code.zip', (_req, res) => {
    const zipPath = path.resolve(
      process.cwd(),
      'public/downloads/PGMate_Complete_Source_Code.zip'
    );
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ success: false, message: 'Export archive not found' });
      return;
    }
    res.download(zipPath, 'PGMate_Complete_Source_Code.zip');
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/rooms', roomRoutes);
  app.use('/api/tenants', tenantRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/notices', noticeRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/photos', photoRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/location', locationRoutes);

  // Return JSON 404 for unknown API paths before SPA fallback
  app.use('/api', notFound);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.use(errorHandler);

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PGMate full-stack server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PGMate server:', err);
  process.exit(1);
});
