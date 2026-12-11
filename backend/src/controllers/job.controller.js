const pool = require('../config/db');
const { recomputeClientFinalization } = require('../utils/stats');

// GET /api/jobs — lista de chambas (para trabajadores)
const getJobs = async (req, res) => {
  const { categoria, colonia, precio_min, precio_max, urgencia, orden, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  const conditions = ["j.estado = 'activa'"];
  const params = [];

  if (categoria) { params.push(categoria); conditions.push(`j.categoria = $${params.length}`); }
  if (colonia)   { params.push(colonia);   conditions.push(`j.colonia = $${params.length}`); }
  if (urgencia)  { params.push(urgencia);  conditions.push(`j.urgencia = $${params.length}`); }
  if (precio_min){ params.push(precio_min); conditions.push(`(j.presupuesto_max IS NULL OR j.presupuesto_max >= $${params.length})`); }
  if (precio_max){ params.push(precio_max); conditions.push(`(j.presupuesto_min IS NULL OR j.presupuesto_min <= $${params.length})`); }

  const where = conditions.join(' AND ');

  // Orden seguro (lista blanca para evitar inyección).
  const ordenMap = {
    reciente:    "CASE j.urgencia WHEN 'urgente' THEN 1 WHEN 'esta_semana' THEN 2 ELSE 3 END, j.created_at DESC",
    precio_asc:  'j.presupuesto_min ASC NULLS LAST',
    precio_desc: 'j.presupuesto_min DESC NULLS LAST',
  };
  const orderBy = ordenMap[orden] || ordenMap.reciente;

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
      ORDER BY ${orderBy}
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);

    const total = await client.query(`SELECT COUNT(*) FROM jobs j WHERE ${where}`, params.slice(0, -2));
    res.json({ jobs: result.rows, total: parseInt(total.rows[0].count), page: +page });
  } finally {
    client.release();
  }
};

// GET /api/jobs/:id — detalle. Si el solicitante es el dueño incluye los
// postulantes; si es trabajador incluye su propia postulación (si existe).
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

    const job = result.rows[0];
    const esDueno = req.user && req.user.id === job.cliente_id;

    if (esDueno) {
      const [apps, rev] = await Promise.all([
        client.query(`
          SELECT a.id, a.precio, a.tiempo_est, a.mensaje, a.estado, a.created_at,
                 u.id AS worker_id, u.nombre AS worker_nombre, u.avatar_url AS worker_avatar,
                 u.telefono AS worker_telefono, u.verificado AS worker_verificado,
                 wp.categoria, wp.calificacion_promedio, wp.total_resenas,
                 wp.trabajos_completados, wp.nivel_verificacion
          FROM applications a
          JOIN users u ON a.worker_id = u.id
          LEFT JOIN worker_profiles wp ON u.id = wp.user_id
          WHERE a.job_id = $1
          ORDER BY
            CASE a.estado WHEN 'aceptada' THEN 1 WHEN 'pendiente' THEN 2 ELSE 3 END,
            a.created_at DESC
        `, [req.params.id]),
        client.query(
          'SELECT 1 FROM reviews WHERE job_id = $1 AND autor_id = $2 LIMIT 1',
          [req.params.id, req.user.id]
        ),
      ]);
      job.aplicaciones = apps.rows;
      job.ya_resene = rev.rows.length > 0;
    } else if (req.user?.rol === 'trabajador') {
      const mine = await client.query(
        'SELECT id, precio, tiempo_est, mensaje, estado, created_at FROM applications WHERE job_id = $1 AND worker_id = $2',
        [req.params.id, req.user.id]
      );
      job.mi_postulacion = mine.rows[0] || null;
    }

    res.json(job);
  } finally {
    client.release();
  }
};

// POST /api/jobs — crear nueva chamba (solo clientes)
const createJob = async (req, res) => {
  const { titulo, descripcion, categoria, colonia, direccion_ref, presupuesto_min, presupuesto_max, nivel_precio, urgencia, fecha_deseada, imagenes } = req.body;
  if (!titulo || !descripcion || !categoria) {
    return res.status(400).json({ error: 'Título, descripción y categoría son requeridos' });
  }
  const validNiveles = ['economico', 'moderado', 'abierto', 'cotizar', 'whatsapp'];
  const safeNivel = validNiveles.includes(nivel_precio) ? nivel_precio : 'cotizar';
  const toNullableNum = (v) => {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const pMin = toNullableNum(presupuesto_min);
  const pMax = toNullableNum(presupuesto_max);
  const cleanImages = Array.isArray(imagenes)
    ? imagenes.filter((u) => typeof u === 'string' && /^(https?:\/\/|\/api\/media\/)/i.test(u.trim())).slice(0, 5)
    : null;
  const client = await pool.connect();
  try {
    const result = await client.query(`
      INSERT INTO jobs (cliente_id, titulo, descripcion, categoria, colonia, direccion_ref,
                        presupuesto_min, presupuesto_max, nivel_precio, urgencia, fecha_deseada, imagenes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *
    `, [req.user.id, titulo, descripcion, categoria, colonia, direccion_ref, pMin, pMax, safeNivel, urgencia, fecha_deseada, cleanImages]);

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
  const safePrecio =
    precio === '' || precio === null || precio === undefined || !Number.isFinite(Number(precio))
      ? null
      : Number(precio);
  const client = await pool.connect();
  try {
    const jobRes = await client.query('SELECT estado FROM jobs WHERE id = $1', [req.params.id]);
    if (jobRes.rows.length === 0) return res.status(404).json({ error: 'Trabajo no encontrado' });
    if (jobRes.rows[0].estado !== 'activa') {
      return res.status(400).json({ error: 'Esta chamba ya no recibe postulaciones' });
    }

    const result = await client.query(`
      INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `, [req.params.id, req.user.id, safePrecio, tiempo_est, mensaje]);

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

// PATCH /api/jobs/:id/estado — avanzar el ciclo de vida (solo el dueño)
const updateJobEstado = async (req, res) => {
  const { estado } = req.body;
  const validos = ['activa', 'en_proceso', 'finalizada', 'cancelada'];
  if (!validos.includes(estado)) {
    return res.status(400).json({ error: `estado inválido (usa: ${validos.join(', ')})` });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const jobRes = await client.query('SELECT cliente_id, estado FROM jobs WHERE id = $1', [req.params.id]);
    if (jobRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Trabajo no encontrado' });
    }
    const job = jobRes.rows[0];
    if (job.cliente_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'No eres el dueño de esta chamba' });
    }

    const transiciones = {
      activa: ['en_proceso', 'cancelada'],
      en_proceso: ['finalizada', 'cancelada'],
      finalizada: [],
      cancelada: [],
    };
    if (!transiciones[job.estado]?.includes(estado)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `No se puede pasar de '${job.estado}' a '${estado}'` });
    }

    await client.query(
      'UPDATE jobs SET estado = $1, updated_at = NOW() WHERE id = $2',
      [estado, req.params.id]
    );

    // Al finalizar: sube el contador de trabajos completados del worker aceptado.
    if (estado === 'finalizada' && job.estado !== 'finalizada') {
      const aceptada = await client.query(
        "SELECT worker_id FROM applications WHERE job_id = $1 AND estado = 'aceptada' LIMIT 1",
        [req.params.id]
      );
      if (aceptada.rows.length > 0) {
        await client.query(
          'UPDATE worker_profiles SET trabajos_completados = trabajos_completados + 1, updated_at = NOW() WHERE user_id = $1',
          [aceptada.rows[0].worker_id]
        );
      }
    }

    // Cualquier desenlace (finalizada/cancelada) recalcula la tasa del cliente.
    if (['finalizada', 'cancelada'].includes(estado)) {
      await recomputeClientFinalization(client, job.cliente_id);
    }

    await client.query('COMMIT');
    res.json({ message: 'Estado actualizado', estado });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = { getJobs, getJobById, createJob, applyToJob, getMyJobs, updateJobEstado };
