const pool = require('../config/db');

// GET /api/users/client/dashboard
const getClientDashboard = async (req, res) => {
  const client = await pool.connect();
  try {
    const profile = await client.query(`
      SELECT u.id, u.nombre, u.email, u.telefono, u.avatar_url, u.verificado,
             cp.colonia, cp.trabajos_publicados, cp.tasa_finalizacion,
             cp.trabajadores_contratados, cp.calificacion_promedio, cp.total_resenas
      FROM users u JOIN client_profiles cp ON u.id = cp.user_id
      WHERE u.id = $1
    `, [req.user.id]);

    const solicitudesActivas = await client.query(
      "SELECT COUNT(*) FROM jobs WHERE cliente_id = $1 AND estado = 'activa'", [req.user.id]
    );
    const enProceso = await client.query(
      "SELECT COUNT(*) FROM jobs WHERE cliente_id = $1 AND estado = 'en_proceso'", [req.user.id]
    );
    const finalizadas = await client.query(
      "SELECT COUNT(*) FROM jobs WHERE cliente_id = $1 AND estado = 'finalizada'", [req.user.id]
    );

    const solicitudesRecientes = await client.query(`
      SELECT j.id, j.titulo, j.estado, j.postulaciones, j.presupuesto_min, j.presupuesto_max, j.colonia, j.created_at
      FROM jobs j WHERE j.cliente_id = $1 ORDER BY j.created_at DESC LIMIT 5
    `, [req.user.id]);

    const postulacionesRecientes = await client.query(`
      SELECT a.id, a.precio, a.estado, a.created_at,
             j.titulo AS job_titulo, j.id AS job_id,
             u.id AS worker_id, u.nombre AS worker_nombre, u.avatar_url AS worker_avatar,
             wp.categoria, wp.calificacion_promedio, wp.trabajos_completados
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN users u ON a.worker_id = u.id
      JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE j.cliente_id = $1 AND j.estado = 'activa'
      ORDER BY a.created_at DESC LIMIT 5
    `, [req.user.id]);

    const favoritos = await client.query(`
      SELECT u.id, u.nombre, u.avatar_url, wp.categoria, wp.calificacion_promedio
      FROM favorites f
      JOIN users u ON f.worker_id = u.id
      JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE f.user_id = $1 LIMIT 4
    `, [req.user.id]);

    const resenasPendientes = await client.query(`
      SELECT j.id AS job_id, j.titulo,
             u.id AS worker_id, u.nombre AS worker_nombre, u.avatar_url AS worker_avatar
      FROM jobs j
      JOIN applications a ON j.id = a.job_id AND a.estado = 'aceptada'
      JOIN users u ON a.worker_id = u.id
      WHERE j.cliente_id = $1 AND j.estado = 'finalizada'
        AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.job_id = j.id AND r.autor_id = $1)
      LIMIT 3
    `, [req.user.id]);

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
  } finally {
    client.release();
  }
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
      WHERE r.receptor_id = $1 ORDER BY r.created_at DESC LIMIT 4
    `, [id]);

    res.json({ ...result.rows[0], resenas: resenas.rows });
  } finally {
    client.release();
  }
};

module.exports = { getClientDashboard, getClientProfile };
