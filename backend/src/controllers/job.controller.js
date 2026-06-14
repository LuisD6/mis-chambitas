const pool = require('../config/db');

// GET /api/jobs — lista de chambas (para trabajadores)
const getJobs = async (req, res) => {
  const { categoria, colonia, precio_min, precio_max, urgencia, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  const conditions = ["j.estado = 'activa'"];
  const params = [];

  if (categoria) { params.push(categoria); conditions.push(`j.categoria = $${params.length}`); }
  if (colonia)   { params.push(colonia);   conditions.push(`j.colonia = $${params.length}`); }
  if (urgencia)  { params.push(urgencia);  conditions.push(`j.urgencia = $${params.length}`); }
  if (precio_min){ params.push(precio_min);conditions.push(`j.presupuesto_max >= $${params.length}`); }
  if (precio_max){ params.push(precio_max);conditions.push(`j.presupuesto_min <= $${params.length}`); }

  const where = conditions.join(' AND ');
  params.push(limit); params.push(offset);

  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT j.*, u.nombre AS cliente_nombre, u.avatar_url AS cliente_avatar,
             cp.calificacion_promedio AS cliente_calificacion,
             u.verificado AS cliente_verificado
      FROM jobs j
      JOIN users u ON j.cliente_id = u.id
      LEFT JOIN client_profiles cp ON u.id = cp.user_id
      WHERE ${where}
      ORDER BY
        CASE j.urgencia WHEN 'urgente' THEN 1 WHEN 'esta_semana' THEN 2 ELSE 3 END,
        j.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);

    const total = await client.query(`SELECT COUNT(*) FROM jobs j WHERE ${where}`, params.slice(0, -2));
    res.json({ jobs: result.rows, total: parseInt(total.rows[0].count), page: +page });
  } finally {
    client.release();
  }
};

// GET /api/jobs/:id
const getJobById = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT j.*, u.nombre AS cliente_nombre, u.avatar_url AS cliente_avatar, u.verificado AS cliente_verificado,
             cp.calificacion_promedio AS cliente_calificacion, cp.trabajos_publicados, cp.tasa_finalizacion
      FROM jobs j
      JOIN users u ON j.cliente_id = u.id
      LEFT JOIN client_profiles cp ON u.id = cp.user_id
      WHERE j.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Trabajo no encontrado' });
    res.json(result.rows[0]);
  } finally {
    client.release();
  }
};

// POST /api/jobs — crear nueva chamba (solo clientes)
const createJob = async (req, res) => {
  const { titulo, descripcion, categoria, colonia, direccion_ref, presupuesto_min, presupuesto_max, nivel_precio, urgencia, fecha_deseada } = req.body;
  if (!titulo || !descripcion || !categoria) {
    return res.status(400).json({ error: 'Título, descripción y categoría son requeridos' });
  }
  const client = await pool.connect();
  try {
    const result = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, direccion_ref,
                        presupuesto_min, presupuesto_max, nivel_precio, urgencia, fecha_deseada)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *
    `, [req.user.id, titulo, descripcion, categoria, colonia, direccion_ref, presupuesto_min, presupuesto_max, nivel_precio, urgencia, fecha_deseada]);

    // Actualizar contador en perfil cliente
    await client.query('UPDATE client_profiles SET trabajos_publicados = trabajos_publicados + 1 WHERE user_id = $1', [req.user.id]);
    res.status(201).json(result.rows[0]);
  } finally {
    client.release();
  }
};

// POST /api/jobs/:id/apply — postularse (solo trabajadores)
const applyToJob = async (req, res) => {
  const { precio, tiempo_est, mensaje } = req.body;
  const client = await pool.connect();
  try {
    const result = await client.query(`
      INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `, [req.params.id, req.user.id, precio, tiempo_est, mensaje]);

    await client.query('UPDATE jobs SET postulaciones = postulaciones + 1 WHERE id = $1', [req.params.id]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya te postulaste a este trabajo' });
    throw err;
  } finally {
    client.release();
  }
};

// GET /api/jobs/my — chambas del cliente autenticado
const getMyJobs = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT * FROM jobs WHERE cliente_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } finally {
    client.release();
  }
};

module.exports = { getJobs, getJobById, createJob, applyToJob, getMyJobs };
