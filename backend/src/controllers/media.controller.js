const pool = require('../config/db');

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

// POST /api/media/upload — guarda imagen binaria en PostgreSQL y devuelve URL pública
const uploadMedia = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Debes seleccionar una imagen para subir' });
  }
  const mime = String(req.file.mimetype || '').toLowerCase();
  if (!ALLOWED_MIMES.has(mime)) {
    return res.status(400).json({ error: 'Formato no permitido. Usa JPG, PNG, WebP o GIF.' });
  }
  const size = req.file.size || req.file.buffer?.length || 0;
  if (!req.file.buffer || size === 0) {
    return res.status(400).json({ error: 'El archivo de imagen está vacío' });
  }

  const result = await pool.query(
    `INSERT INTO media_files (user_id, mime_type, size_bytes, data)
     VALUES ($1, $2, $3, $4)
     RETURNING id, mime_type, size_bytes, created_at`,
    [req.user.id, mime, size, req.file.buffer]
  );

  const row = result.rows[0];
  res.status(201).json({
    id: row.id,
    url: `/api/media/${row.id}`,
    mime_type: row.mime_type,
    size_bytes: row.size_bytes,
  });
};

// GET /api/media/:id — sirve la imagen binaria guardada en PostgreSQL
const getMedia = async (req, res) => {
  const { id } = req.params;
  const result = await pool.query(
    'SELECT mime_type, data FROM media_files WHERE id = $1',
    [id]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Imagen no encontrada' });
  }
  const { mime_type, data } = result.rows[0];
  res.setHeader('Content-Type', mime_type);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.send(data);
};

module.exports = { uploadMedia, getMedia };
