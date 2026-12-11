const pool = require('../config/db');

// POST /api/reports — reportar a otro usuario (RF10)
const createReport = async (req, res) => {
  const { reportado_id, job_id, motivo, descripcion } = req.body;
  if (!reportado_id || !motivo || !descripcion) {
    return res.status(400).json({ error: 'reportado_id, motivo y descripcion son requeridos' });
  }
  if (reportado_id === req.user.id) {
    return res.status(400).json({ error: 'No puedes reportarte a ti mismo' });
  }

  const userRes = await pool.query('SELECT id FROM users WHERE id = $1', [reportado_id]);
  if (userRes.rows.length === 0) {
    return res.status(404).json({ error: 'Usuario reportado no encontrado' });
  }

  const result = await pool.query(
    `INSERT INTO user_reports (reportante_id, reportado_id, job_id, motivo, descripcion)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      req.user.id,
      reportado_id,
      job_id || null,
      String(motivo).trim().slice(0, 100),
      String(descripcion).trim().slice(0, 1000),
    ]
  );

  res.status(201).json(result.rows[0]);
};

// GET /api/reports/me — reportes enviados por el usuario actual
const getMyReports = async (req, res) => {
  const result = await pool.query(
    `SELECT r.*, u.nombre AS reportado_nombre, u.rol AS reportado_rol
     FROM user_reports r
     JOIN users u ON r.reportado_id = u.id
     WHERE r.reportante_id = $1
     ORDER BY r.created_at DESC`,
    [req.user.id]
  );
  res.json(result.rows);
};

module.exports = { createReport, getMyReports };
