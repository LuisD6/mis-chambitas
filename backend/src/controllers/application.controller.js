const pool = require('../config/db');

// GET /api/jobs/:id/applications — postulantes de una chamba (solo el dueño)
const getJobApplications = async (req, res) => {
  const client = await pool.connect();
  try {
    const job = await client.query('SELECT cliente_id FROM jobs WHERE id = $1', [req.params.id]);
    if (job.rows.length === 0) return res.status(404).json({ error: 'Trabajo no encontrado' });
    if (job.rows[0].cliente_id !== req.user.id) {
      return res.status(403).json({ error: 'No eres el dueño de esta chamba' });
    }

    const result = await client.query(`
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
    `, [req.params.id]);

    res.json(result.rows);
  } finally {
    client.release();
  }
};

// PATCH /api/applications/:id — aceptar o rechazar una postulación (dueño de la chamba)
const updateApplicationStatus = async (req, res) => {
  const { estado } = req.body;
  if (!['aceptada', 'rechazada'].includes(estado)) {
    return res.status(400).json({ error: "estado debe ser 'aceptada' o 'rechazada'" });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const appRes = await client.query(`
      SELECT a.id, a.job_id, a.worker_id, a.estado AS app_estado, j.cliente_id, j.estado AS job_estado
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE a.id = $1
    `, [req.params.id]);

    if (appRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Postulación no encontrada' });
    }
    const app = appRes.rows[0];
    if (app.cliente_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'No eres el dueño de esta chamba' });
    }
    if (app.job_estado !== 'activa') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'La chamba ya no está activa para gestionar postulaciones' });
    }
    if (app.app_estado !== 'pendiente') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Esta postulación ya fue procesada' });
    }

    if (estado === 'aceptada') {
      // Un trabajo, un asignado: se acepta esta y se rechaza el resto.
      await client.query(
        `UPDATE applications SET estado = 'rechazada' WHERE job_id = $1 AND id <> $2`,
        [app.job_id, app.id]
      );
      await client.query(`UPDATE applications SET estado = 'aceptada' WHERE id = $1`, [app.id]);
      await client.query(
        `UPDATE jobs SET estado = 'en_proceso', updated_at = NOW() WHERE id = $1`,
        [app.job_id]
      );
      await client.query(
        `UPDATE client_profiles SET trabajadores_contratados = trabajadores_contratados + 1
         WHERE user_id = $1`,
        [app.cliente_id]
      );
    } else {
      await client.query(`UPDATE applications SET estado = 'rechazada' WHERE id = $1`, [app.id]);
    }

    await client.query('COMMIT');
    res.json({ message: `Postulación ${estado}`, estado });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = { getJobApplications, updateApplicationStatus };
