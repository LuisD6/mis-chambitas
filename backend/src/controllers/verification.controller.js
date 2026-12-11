const pool = require('../config/db');

// POST /api/verifications — enviar solicitud de verificación de identidad
const submitVerification = async (req, res) => {
  const { tipo_documento, numero_documento, documento_frontal_url, documento_posterior_url } = req.body;
  if (!tipo_documento || !documento_frontal_url) {
    return res.status(400).json({ error: 'tipo_documento y documento_frontal_url son requeridos' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const pending = await client.query(
      "SELECT id FROM identity_verifications WHERE user_id = $1 AND estado = 'pendiente'",
      [req.user.id]
    );
    if (pending.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Ya tienes una solicitud de verificación pendiente de revisión' });
    }

    const result = await client.query(
      `INSERT INTO identity_verifications
         (user_id, tipo_documento, numero_documento, documento_frontal_url, documento_posterior_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        req.user.id,
        String(tipo_documento).trim().slice(0, 50),
        numero_documento ? String(numero_documento).trim().slice(0, 100) : null,
        String(documento_frontal_url).trim().slice(0, 500),
        documento_posterior_url ? String(documento_posterior_url).trim().slice(0, 500) : null,
      ]
    );

    if (req.user.rol === 'trabajador') {
      await client.query(
        "UPDATE worker_profiles SET nivel_verificacion = 'en_proceso', updated_at = NOW() WHERE user_id = $1",
        [req.user.id]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(result.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// GET /api/verifications/me — historial de solicitudes del usuario actual
const getMyVerifications = async (req, res) => {
  const result = await pool.query(
    `SELECT iv.*, a.nombre AS admin_nombre
     FROM identity_verifications iv
     LEFT JOIN users a ON iv.admin_id = a.id
     WHERE iv.user_id = $1
     ORDER BY iv.created_at DESC`,
    [req.user.id]
  );
  res.json(result.rows);
};

module.exports = { submitVerification, getMyVerifications };
