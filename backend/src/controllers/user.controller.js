const pool = require('../config/db');

// GET /api/users/client/dashboard
const getClientDashboard = async (req, res) => {
  const [
    profile,
    solicitudesActivas,
    enProceso,
    finalizadas,
    solicitudesRecientes,
    postulacionesRecientes,
    favoritos,
    resenasPendientes,
  ] = await Promise.all([
    pool.query(`
      SELECT u.id, u.nombre, u.email, u.telefono, u.avatar_url, u.verificado,
             cp.colonia, cp.trabajos_publicados, cp.tasa_finalizacion,
             cp.trabajadores_contratados, cp.calificacion_promedio, cp.total_resenas
      FROM users u JOIN client_profiles cp ON u.id = cp.user_id
      WHERE u.id = $1
    `, [req.user.id]),
    pool.query("SELECT COUNT(*) FROM jobs WHERE cliente_id = $1 AND estado = 'activa'", [req.user.id]),
    pool.query("SELECT COUNT(*) FROM jobs WHERE cliente_id = $1 AND estado = 'en_proceso'", [req.user.id]),
    pool.query("SELECT COUNT(*) FROM jobs WHERE cliente_id = $1 AND estado = 'finalizada'", [req.user.id]),
    pool.query(`
      SELECT j.id, j.titulo, j.estado, j.postulaciones, j.presupuesto_min, j.presupuesto_max, j.nivel_precio, j.colonia, j.created_at
      FROM jobs j WHERE j.cliente_id = $1 ORDER BY j.created_at DESC LIMIT 10
    `, [req.user.id]),
    pool.query(`
      SELECT a.id, a.precio, a.estado, a.created_at,
             j.titulo AS job_titulo, j.id AS job_id,
             u.id AS worker_id, u.nombre AS worker_nombre, u.avatar_url AS worker_avatar,
             wp.categoria, wp.calificacion_promedio, wp.trabajos_completados
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN users u ON a.worker_id = u.id
      JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE j.cliente_id = $1 AND j.estado = 'activa' AND a.estado = 'pendiente'
      ORDER BY a.created_at DESC LIMIT 8
    `, [req.user.id]),
    pool.query(`
      SELECT u.id, u.nombre, u.avatar_url, u.telefono, wp.categoria, wp.calificacion_promedio
      FROM favorites f
      JOIN users u ON f.worker_id = u.id
      JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE f.user_id = $1 AND u.activo = true
      ORDER BY f.created_at DESC LIMIT 8
    `, [req.user.id]),
    pool.query(`
      SELECT j.id AS job_id, j.titulo,
             u.id AS worker_id, u.nombre AS worker_nombre, u.avatar_url AS worker_avatar
      FROM jobs j
      JOIN applications a ON j.id = a.job_id AND a.estado = 'aceptada'
      JOIN users u ON a.worker_id = u.id
      WHERE j.cliente_id = $1 AND j.estado = 'finalizada'
        AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.job_id = j.id AND r.autor_id = $1)
      LIMIT 5
    `, [req.user.id]),
  ]);

  res.json({
    perfil: profile.rows[0],
    stats: {
      activas: parseInt(solicitudesActivas.rows[0].count),
      enProceso: parseInt(enProceso.rows[0].count),
      finalizadas: parseInt(finalizadas.rows[0].count),
    },
    solicitudesRecientes: solicitudesRecientes.rows,
    postulacionesRecientes: postulacionesRecientes.rows,
    favoritos: favoritos.rows,
    resenasPendientes: resenasPendientes.rows,
  });
};

// GET /api/users/client/:id — perfil público del cliente (para trabajadores)
const getClientProfile = async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT u.id, u.nombre, u.avatar_url, u.verificado, u.created_at,
             cp.colonia, cp.trabajos_publicados, cp.tasa_finalizacion,
             cp.trabajadores_contratados, cp.calificacion_promedio, cp.total_resenas
      FROM users u JOIN client_profiles cp ON u.id = cp.user_id
      WHERE u.id = $1 AND u.activo = true
    `, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Cliente no encontrado' });

    const resenas = await client.query(`
      SELECT r.calificacion, r.comentario, r.respuesta, r.created_at,
             u.nombre AS autor_nombre, u.avatar_url AS autor_avatar, wp.categoria AS autor_oficio
      FROM reviews r
      JOIN users u ON r.autor_id = u.id
      LEFT JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE r.receptor_id = $1 ORDER BY r.created_at DESC LIMIT 12
    `, [id]);

    res.json({ ...result.rows[0], resenas: resenas.rows });
  } finally {
    client.release();
  }
};

// PUT /api/users/client/me — actualizar datos del cliente autenticado
const updateClientProfile = async (req, res) => {
  const { nombre, telefono, colonia, avatar_url } = req.body;
  let hasAvatarUpdate = false;
  let cleanAvatar = null;
  if (avatar_url !== undefined) {
    hasAvatarUpdate = true;
    const raw = typeof avatar_url === 'string' ? avatar_url.trim() : '';
    if (raw) {
      if (!/^(https?:\/\/|\/api\/media\/)/i.test(raw)) {
        return res.status(400).json({ error: 'La URL de la foto de perfil no es válida' });
      }
      cleanAvatar = raw.slice(0, 500);
    }
  }

  const client = await pool.connect();
  try {
    await client.query(
      `UPDATE users SET
         nombre = COALESCE($1, nombre),
         telefono = COALESCE($2, telefono),
         avatar_url = CASE WHEN $3 THEN $4 ELSE avatar_url END,
         updated_at = NOW()
       WHERE id = $5`,
      [nombre || null, telefono || null, hasAvatarUpdate, cleanAvatar, req.user.id]
    );
    await client.query(
      `UPDATE client_profiles SET colonia = COALESCE($1, colonia) WHERE user_id = $2`,
      [colonia || null, req.user.id]
    );
    const updated = await client.query(`
      SELECT u.id, u.nombre, u.email, u.telefono, u.avatar_url, u.verificado, cp.colonia
      FROM users u JOIN client_profiles cp ON u.id = cp.user_id WHERE u.id = $1
    `, [req.user.id]);
    res.json({ message: 'Perfil actualizado', perfil: updated.rows[0] });
  } finally {
    client.release();
  }
};

module.exports = { getClientDashboard, getClientProfile, updateClientProfile };
