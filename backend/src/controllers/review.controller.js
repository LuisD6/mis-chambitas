const pool = require('../config/db');
const { recomputeUserRating } = require('../utils/stats');

// POST /api/reviews — crear reseña sobre una chamba finalizada.
// Body: { job_id, receptor_id, calificacion, comentario }
const createReview = async (req, res) => {
  const { job_id, receptor_id, calificacion, comentario } = req.body;
  const cal = parseInt(calificacion, 10);
  if (!job_id || !receptor_id || !cal) {
    return res.status(400).json({ error: 'job_id, receptor_id y calificacion son requeridos' });
  }
  if (cal < 1 || cal > 5) {
    return res.status(400).json({ error: 'La calificación debe estar entre 1 y 5' });
  }
  if (receptor_id === req.user.id) {
    return res.status(400).json({ error: 'No puedes reseñarte a ti mismo' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // La chamba debe existir y estar finalizada.
    const jobRes = await client.query('SELECT cliente_id, estado FROM jobs WHERE id = $1', [job_id]);
    if (jobRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Trabajo no encontrado' });
    }
    const job = jobRes.rows[0];
    if (job.estado !== 'finalizada') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Solo puedes reseñar chambas finalizadas' });
    }

    // El trabajador aceptado en esa chamba.
    const acc = await client.query(
      "SELECT worker_id FROM applications WHERE job_id = $1 AND estado = 'aceptada' LIMIT 1",
      [job_id]
    );
    const workerId = acc.rows[0]?.worker_id;

    // El autor debe ser participante (cliente o worker aceptado) y el receptor la contraparte.
    const esCliente = req.user.id === job.cliente_id;
    const esWorker = req.user.id === workerId;
    if (!esCliente && !esWorker) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'No participaste en esta chamba' });
    }
    const contraparte = esCliente ? workerId : job.cliente_id;
    if (!contraparte || receptor_id !== contraparte) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'El receptor no corresponde a esta chamba' });
    }

    // Insertar (UNIQUE lógico: un autor reseña una chamba una sola vez).
    const dup = await client.query(
      'SELECT id FROM reviews WHERE job_id = $1 AND autor_id = $2',
      [job_id, req.user.id]
    );
    if (dup.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Ya dejaste una reseña para esta chamba' });
    }

    const result = await client.query(
      `INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [job_id, req.user.id, receptor_id, cal, comentario || null]
    );

    await recomputeUserRating(client, receptor_id);

    await client.query('COMMIT');
    res.status(201).json(result.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// POST /api/reviews/:id/respuesta — el receptor responde a una reseña recibida
const replyToReview = async (req, res) => {
  const { respuesta } = req.body;
  if (!respuesta) return res.status(400).json({ error: 'La respuesta no puede estar vacía' });

  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE reviews SET respuesta = $1
       WHERE id = $2 AND receptor_id = $3
       RETURNING *`,
      [respuesta, req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reseña no encontrada o no eres el receptor' });
    }
    res.json(result.rows[0]);
  } finally {
    client.release();
  }
};

module.exports = { createReview, replyToReview };
