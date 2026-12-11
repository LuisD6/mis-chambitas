require('dotenv').config();
const pool = require('./db');

const schema = `
-- Extensión para UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla de usuarios base
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre        VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rol           VARCHAR(20) NOT NULL CHECK (rol IN ('cliente','trabajador','admin')),
  telefono      VARCHAR(20),
  avatar_url    VARCHAR(500),
  verificado    BOOLEAN DEFAULT FALSE,
  activo        BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Perfil extendido del trabajador
CREATE TABLE IF NOT EXISTS worker_profiles (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  categoria         VARCHAR(100),
  especialidades    TEXT[],
  descripcion       TEXT,
  municipio         VARCHAR(100) DEFAULT 'Tlapa de Comonfort',
  colonia           VARCHAR(100),
  radio_km          INTEGER DEFAULT 30,
  disponible        BOOLEAN DEFAULT TRUE,
  precio_visita     NUMERIC(10,2),
  precio_hora       NUMERIC(10,2),
  nivel_verificacion VARCHAR(30) DEFAULT 'pendiente'
    CHECK (nivel_verificacion IN ('pendiente','en_proceso','verificado')),
  anios_experiencia INTEGER DEFAULT 0,
  trabajos_completados INTEGER DEFAULT 0,
  calificacion_promedio NUMERIC(3,2) DEFAULT 0,
  total_resenas     INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Perfil extendido del cliente
CREATE TABLE IF NOT EXISTS client_profiles (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  municipio         VARCHAR(100) DEFAULT 'Tlapa de Comonfort',
  colonia           VARCHAR(100),
  trabajos_publicados INTEGER DEFAULT 0,
  tasa_finalizacion NUMERIC(5,2) DEFAULT 0,
  trabajadores_contratados INTEGER DEFAULT 0,
  calificacion_promedio NUMERIC(3,2) DEFAULT 0,
  total_resenas     INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Categorías / oficios
CREATE TABLE IF NOT EXISTS categories (
  id          SERIAL PRIMARY KEY,
  nombre      VARCHAR(100) UNIQUE NOT NULL,
  icono       VARCHAR(50),
  descripcion VARCHAR(200)
);

-- Evidencias / portafolio del trabajador
CREATE TABLE IF NOT EXISTS evidences (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  worker_id   UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  titulo      VARCHAR(200),
  descripcion TEXT,
  imagen_url  VARCHAR(500) NOT NULL,
  categoria   VARCHAR(100),
  fecha       DATE DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Publicaciones de trabajo (chambaS)
CREATE TABLE IF NOT EXISTS jobs (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cliente_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  titulo          VARCHAR(200) NOT NULL,
  descripcion     TEXT NOT NULL,
  categoria       VARCHAR(100) NOT NULL,
  colonia         VARCHAR(100),
  direccion_ref   VARCHAR(300),
  presupuesto_min NUMERIC(10,2),
  presupuesto_max NUMERIC(10,2),
  nivel_precio    VARCHAR(30) CHECK (nivel_precio IS NULL OR nivel_precio IN ('economico','moderado','abierto','cotizar','whatsapp')),
  urgencia        VARCHAR(30) CHECK (urgencia IN ('urgente','esta_semana','programada')),
  fecha_deseada   DATE,
  estado          VARCHAR(30) DEFAULT 'activa'
    CHECK (estado IN ('activa','en_proceso','finalizada','cancelada')),
  imagenes        TEXT[],
  postulaciones   INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Postulaciones de trabajadores a chambaS
CREATE TABLE IF NOT EXISTS applications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  precio      NUMERIC(10,2),
  tiempo_est  VARCHAR(100),
  mensaje     TEXT,
  estado      VARCHAR(30) DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente','aceptada','rechazada')),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(job_id, worker_id)
);

-- Reseñas bidireccionales
CREATE TABLE IF NOT EXISTS reviews (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id      UUID REFERENCES jobs(id),
  autor_id    UUID NOT NULL REFERENCES users(id),
  receptor_id UUID NOT NULL REFERENCES users(id),
  calificacion INTEGER NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
  comentario  TEXT,
  respuesta   TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Favoritos
CREATE TABLE IF NOT EXISTS favorites (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  worker_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, worker_id)
);

-- Verificaciones de identidad (ERS)
CREATE TABLE IF NOT EXISTS identity_verifications (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tipo_documento          VARCHAR(50) NOT NULL,
  numero_documento        VARCHAR(100),
  documento_frontal_url   VARCHAR(500) NOT NULL,
  documento_posterior_url VARCHAR(500),
  estado                  VARCHAR(20) NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente','aprobada','rechazada')),
  observaciones           TEXT,
  admin_id                UUID REFERENCES users(id),
  created_at              TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at             TIMESTAMPTZ
);

-- Reportes / quejas entre usuarios (ERS)
CREATE TABLE IF NOT EXISTS user_reports (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reportante_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reportado_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id        UUID REFERENCES jobs(id) ON DELETE SET NULL,
  motivo        VARCHAR(100) NOT NULL,
  descripcion   TEXT NOT NULL,
  estado        VARCHAR(20) NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente','en_revision','resuelto','descartado')),
  resolucion    TEXT,
  admin_id      UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  resolved_at   TIMESTAMPTZ
);

-- Imágenes subidas desde dispositivo (persistentes en PostgreSQL)
CREATE TABLE IF NOT EXISTS media_files (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  mime_type  VARCHAR(50) NOT NULL,
  size_bytes INTEGER NOT NULL,
  data       BYTEA NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para búsquedas frecuentes
CREATE INDEX IF NOT EXISTS idx_jobs_estado ON jobs(estado);
CREATE INDEX IF NOT EXISTS idx_jobs_categoria ON jobs(categoria);
CREATE INDEX IF NOT EXISTS idx_jobs_cliente ON jobs(cliente_id);
CREATE INDEX IF NOT EXISTS idx_worker_categoria ON worker_profiles(categoria);
CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_worker ON applications(worker_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_receptor ON reviews(receptor_id);
CREATE INDEX IF NOT EXISTS idx_reviews_job_autor ON reviews(job_id, autor_id);
CREATE INDEX IF NOT EXISTS idx_verifications_estado ON identity_verifications(estado);
CREATE INDEX IF NOT EXISTS idx_reports_estado ON user_reports(estado);
CREATE INDEX IF NOT EXISTS idx_media_files_user ON media_files(user_id);

ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_nivel_precio_check;
ALTER TABLE jobs ADD CONSTRAINT jobs_nivel_precio_check
  CHECK (nivel_precio IS NULL OR nivel_precio IN ('economico','moderado','abierto','cotizar','whatsapp'));
`;

async function runMigrations({ closePool = false } = {}) {
  const client = await pool.connect();
  try {
    console.log('🔄 Ejecutando migraciones...');
    await client.query(schema);
    console.log('✅ Migraciones completadas correctamente.');
  } catch (err) {
    console.error('❌ Error en migraciones:', err.message);
    throw err;
  } finally {
    client.release();
    if (closePool) {
      await pool.end();
    }
  }
}

if (require.main === module) {
  runMigrations({ closePool: true }).catch(() => process.exit(1));
}

module.exports = { runMigrations };
