import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { authController } from './src/backend/controllers/authController';
import { systemController } from './src/backend/controllers/systemController';
import { catalogController } from './src/backend/controllers/catalogController';
import { sessionController } from './src/backend/controllers/sessionController';
import { orderController } from './src/backend/controllers/orderController';
import { settingsController } from './src/backend/controllers/settingsController';
import { eventLogController } from './src/backend/controllers/eventLogController';
import { AuthService } from './src/backend/services/authService';
import { SystemService } from './src/backend/services/systemService';
import { CatalogService } from './src/backend/services/catalogService';
import { SettingsService } from './src/backend/services/settingsService';

async function startServer() {
  const app = express();
  const PORT = parseInt(process.env.PORT || '3000', 10);

  app.use(cors());
  app.use(express.json());

  // Seed default data
  await SystemService.seedSystems();
  await CatalogService.seedServices();
  await SettingsService.seedSettings();

  // ==========================================
  // Backend API Routes (Phase 2 & 3 will expand here)
  // ==========================================
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'CyberPark Backend Active' });
  });

  app.use('/api/auth', authController);
  app.use('/api/systems', systemController);
  app.use('/api/services', catalogController);
  app.use('/api/sessions', sessionController);
  app.use('/api/orders', orderController);
  app.use('/api/settings', settingsController);
  app.use('/api/events', eventLogController);

  // Vite middleware for frontend development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production serving
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CyberPark Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
