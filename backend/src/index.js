require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const workerRoutes = require('./routes/worker.routes');
const jobRoutes = require('./routes/job.routes');
const searchRoutes = require('./routes/search.routes');
const applicationRoutes = require('./routes/application.routes');
const reviewRoutes = require('./routes/review.routes');
const favoriteRoutes = require('./routes/favorite.routes');
const chatRoutes = require('./routes/chat.routes');
const verificationRoutes = require('./routes/verification.routes');
const reportRoutes = require('./routes/report.routes');
const adminRoutes = require('./routes/admin.routes');
const mediaRoutes = require('./routes/media.routes');

const app = express();
const PORT = process.env.PORT || 3001;

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'capacitor://localhost',
  'http://localhost',
  'https://localhost',
  process.env.FRONTEND_URL,
  process.env.RENDER_EXTERNAL_URL,
].filter(Boolean);

// Middlewares globales
app.use(cors({
  origin(origin, cb) {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rutas API
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/workers', workerRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/verifications', verificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/media', mediaRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 explícito en JSON para cualquier endpoint /api/* inexistente
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado' });
});

// Servir el frontend compilado en producción
if (process.env.NODE_ENV === 'production') {
  const path = require('path');
  app.use(express.static(path.join(__dirname, '../../frontend/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'));
  });
}

// Manejador de errores global
app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'La imagen es demasiado grande (máximo 4 MB)' });
  }
  if (err.code === '22P02') {
    return res.status(400).json({ error: 'Identificador inválido' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Referencia inválida' });
  }
  console.error(err.stack || err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Error interno del servidor',
  });
});

if (require.main === module) {
  const pool = require('./config/db');
  const { runMigrations } = require('./config/migrate');
  const { runSeed } = require('./config/seed');
  const { ensureExtraReviews } = require('./config/seedExtraReviews');

  async function startServer() {
    try {
      await runMigrations();
    } catch (err) {
      console.error('⚠️ Error ejecutando migraciones al iniciar:', err.message);
    }

    if (process.env.AUTO_SEED_ON_BOOT === 'true') {
      try {
        const { rows } = await pool.query(
          "SELECT 1 FROM users WHERE email = 'cliente@mischambitas.mx' LIMIT 1"
        );
        if (rows.length === 0) {
          await runSeed();
        } else {
          console.log('ℹ️ AUTO_SEED_ON_BOOT: datos base ya presentes, omitiendo seed destructivo.');
          await ensureExtraReviews();
        }
      } catch (err) {
        console.error('⚠️ Error ejecutando AUTO_SEED_ON_BOOT:', err.message);
      }
    }

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });
  }

  startServer();
}

module.exports = app;
