const pool = require('../config/db');

// GET /api/favorites — trabajadores favoritos del cliente autenticado
const getFavorites = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT u.id, u.nombre, u.avatar_url, u.telefono, u.verificado,
             wp.categoria, wp.colonia, wp.precio_visita,
             wp.calificacion_promedio, wp.total_resenas, wp.nivel_verificacion,
             f.created_at AS favorito_desde
      FROM favorites f
      JOIN users u ON f.worker_id = u.id
      LEFT JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE f.user_id = $1
      ORDER BY f.created_at DESC
    `, [req.user.id]);
    res.json(result.rows);
  } finally {
    client.release();
  }
};

// POST /api/favorites — agregar favorito (idempotente). Body: { worker_id }
const addFavorite = async (req, res) => {
  const { worker_id } = req.body;
  if (!worker_id) return res.status(400).json({ error: 'worker_id es requerido' });
  if (worker_id === req.user.id) return res.status(400).json({ error: 'No puedes agregarte a ti mismo' });

  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO favorites (user_id, worker_id) VALUES ($1, $2)
       ON CONFLICT (user_id, worker_id) DO NOTHING
       RETURNING *`,
      [req.user.id, worker_id]
    );
    res.status(201).json({ message: 'Agregado a favoritos', favorito: result.rows[0] || null });
  } finally {
    client.release();
  }
};

// DELETE /api/favorites/:workerId — quitar favorito
const removeFavorite = async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query(
      'DELETE FROM favorites WHERE user_id = $1 AND worker_id = $2',
      [req.user.id, req.params.workerId]
    );
    res.json({ message: 'Eliminado de favoritos' });
  } finally {
    client.release();
  }
};

// GET /api/favorites/ids — solo los ids (para marcar corazones en listados)
const getFavoriteIds = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT worker_id FROM favorites WHERE user_id = $1',
      [req.user.id]
    );
    res.json(result.rows.map(r => r.worker_id));
  } finally {
    client.release();
  }
};

module.exports = { getFavorites, addFavorite, removeFavorite, getFavoriteIds };
