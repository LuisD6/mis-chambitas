const pool = require('../config/db');

// GET /api/search/workers
const searchWorkers = async (req, res) => {
  const { q, colonia, calificacion_min, solo_verificados, solo_disponibles, precio_max, page = 1, limit = 10, orden = 'calificacion' } = req.query;
  const offset = (page - 1) * limit;
  const conditions = ['u.activo = true', "u.rol = 'trabajador'"];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(wp.categoria ILIKE $${params.length} OR u.nombre ILIKE $${params.length} OR wp.descripcion ILIKE $${params.length} OR array_to_string(wp.especialidades, ' ') ILIKE $${params.length})`);
  }
  if (colonia) {
    params.push(colonia);
    conditions.push(`wp.colonia = $${params.length}`);
  }
  if (calificacion_min) {
    params.push(parseFloat(calificacion_min));
    conditions.push(`wp.calificacion_promedio >= $${params.length}`);
  }
  if (solo_verificados === 'true') {
    conditions.push(`wp.nivel_verificacion = 'verificado'`);
  }
  if (solo_disponibles === 'true') {
    conditions.push('wp.disponible = true');
  }
  if (precio_max) {
    params.push(parseFloat(precio_max));
    conditions.push(`wp.precio_visita <= $${params.length}`);
  }

  const ordenMap = {
    calificacion: 'wp.calificacion_promedio DESC',
    precio_asc: 'wp.precio_visita ASC',
    trabajos: 'wp.trabajos_completados DESC',
  };
  const orderBy = ordenMap[orden] || ordenMap.calificacion;

  const where = conditions.join(' AND ');
  params.push(limit); params.push(offset);

  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT
        u.id, u.nombre, u.avatar_url, u.verificado, u.telefono,
        wp.categoria, wp.especialidades, wp.descripcion,
        wp.municipio, wp.colonia, wp.disponible,
        wp.precio_visita, wp.nivel_verificacion,
        wp.calificacion_promedio, wp.total_resenas, wp.trabajos_completados
      FROM users u
      JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE ${where}
      ORDER BY ${orderBy}
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);

    const total = await client.query(`
      SELECT COUNT(*) FROM users u
      JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE ${where}
    `, params.slice(0, -2));

    res.json({ workers: result.rows, total: parseInt(total.rows[0].count), page: +page });
  } finally {
    client.release();
  }
};

// GET /api/search/featured — trabajadores destacados para el home
const getFeaturedWorkers = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT u.id, u.nombre, u.avatar_url, u.verificado, u.telefono,
             wp.categoria, wp.colonia, wp.precio_visita,
             wp.calificacion_promedio, wp.total_resenas, wp.nivel_verificacion
      FROM users u
      JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE u.activo = true AND wp.disponible = true AND u.rol = 'trabajador'
      ORDER BY wp.calificacion_promedio DESC, wp.total_resenas DESC
      LIMIT 6
    `);
    res.json(result.rows);
  } finally {
    client.release();
  }
};

// GET /api/search/categories
const getCategories = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query('SELECT * FROM categories ORDER BY nombre');
    res.json(result.rows);
  } finally {
    client.release();
  }
};

module.exports = { searchWorkers, getFeaturedWorkers, getCategories };
