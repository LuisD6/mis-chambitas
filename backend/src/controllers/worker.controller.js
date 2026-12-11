const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// GET /api/workers/:id  — perfil público del trabajador
const getWorkerProfile = async (req, res) => {
  const { id } = req.params;
  const [result, evidencias, resenas] = await Promise.all([
    pool.query(`
      SELECT
        u.id, u.nombre, u.email, u.telefono, u.avatar_url, u.verificado,
        wp.categoria, wp.especialidades, wp.descripcion,
        wp.municipio, wp.colonia, wp.radio_km, wp.disponible,
        wp.precio_visita, wp.precio_hora, wp.nivel_verificacion,
        wp.anios_experiencia, wp.trabajos_completados,
        wp.calificacion_promedio, wp.total_resenas
      FROM users u
      JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE u.id = $1 AND u.activo = true AND u.rol = 'trabajador'
    `, [id]),
    pool.query(
      'SELECT * FROM evidences WHERE worker_id = (SELECT id FROM worker_profiles WHERE user_id = $1) ORDER BY fecha DESC LIMIT 12',
      [id]
    ),
    pool.query(`
      SELECT r.calificacion, r.comentario, r.respuesta, r.created_at,
             u.nombre AS autor_nombre, u.avatar_url AS autor_avatar,
             COALESCE(cp.colonia, wp.colonia) AS autor_colonia
      FROM reviews r
      JOIN users u ON r.autor_id = u.id
      LEFT JOIN client_profiles cp ON u.id = cp.user_id
      LEFT JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE r.receptor_id = $1
      ORDER BY r.created_at DESC LIMIT 12
    `, [id]),
  ]);

  if (result.rows.length === 0) return res.status(404).json({ error: 'Trabajador no encontrado' });

  res.json({
    ...result.rows[0],
    evidencias: evidencias.rows,
    resenas: resenas.rows,
  });
};

// GET /api/workers/me/profile — perfil propio (dashboard trabajador)
const getMyProfile = async (req, res) => {
  // wp.* va primero y u.id después para que el `id` resultante sea el del
  // usuario (no el del perfil); así el front puede enlazar al perfil público.
  const [result, evidencias, resenas] = await Promise.all([
    pool.query(`
      SELECT
        wp.*,
        u.id, u.nombre, u.email, u.telefono, u.avatar_url, u.verificado
      FROM users u
      JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE u.id = $1
    `, [req.user.id]),
    pool.query(
      'SELECT * FROM evidences WHERE worker_id = (SELECT id FROM worker_profiles WHERE user_id = $1) ORDER BY fecha DESC',
      [req.user.id]
    ),
    pool.query(`
      SELECT r.calificacion, r.comentario, r.respuesta, r.created_at,
             u.nombre AS autor_nombre, u.avatar_url AS autor_avatar
      FROM reviews r
      JOIN users u ON r.autor_id = u.id
      WHERE r.receptor_id = $1
      ORDER BY r.created_at DESC LIMIT 15
    `, [req.user.id]),
  ]);

  if (result.rows.length === 0) return res.status(404).json({ error: 'Perfil no encontrado' });

  const profile = result.rows[0];
  const solicitudesRecientes = profile.categoria
    ? await pool.query(`
        SELECT j.*, u.nombre AS cliente_nombre, u.avatar_url AS cliente_avatar
        FROM jobs j
        JOIN users u ON j.cliente_id = u.id
        WHERE j.estado = 'activa'
          AND j.categoria = $1
        ORDER BY j.created_at DESC LIMIT 5
      `, [profile.categoria])
    : { rows: [] };

  res.json({
    ...profile,
    especialidades: profile.especialidades ?? [],
    evidencias: evidencias.rows,
    solicitudesRecientes: solicitudesRecientes.rows,
    resenas: resenas.rows,
  });
};

const IMAGE_URL_REGEX = /^(https?:\/\/|\/api\/media\/)/i;

// PUT /api/workers/me/profile — actualizar datos personales + perfil de trabajador
const updateMyProfile = async (req, res) => {
  const {
    nombre, telefono, avatar_url, categoria, especialidades,
    descripcion, colonia, municipio, radio_km, disponible,
    precio_visita, precio_hora, anios_experiencia
  } = req.body;

  let hasAvatarUpdate = false;
  let cleanAvatar = null;
  if (avatar_url !== undefined) {
    hasAvatarUpdate = true;
    const raw = typeof avatar_url === 'string' ? avatar_url.trim() : '';
    if (raw) {
      if (!IMAGE_URL_REGEX.test(raw)) {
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
      [nombre, telefono, hasAvatarUpdate, cleanAvatar, req.user.id]
    );
    await client.query(
      `UPDATE worker_profiles SET
        categoria = COALESCE($1, categoria),
        especialidades = COALESCE($2, especialidades),
        descripcion = COALESCE($3, descripcion),
        colonia = COALESCE($4, colonia),
        municipio = COALESCE($5, municipio),
        radio_km = COALESCE($6, radio_km),
        disponible = COALESCE($7, disponible),
        precio_visita = COALESCE($8, precio_visita),
        precio_hora = COALESCE($9, precio_hora),
        anios_experiencia = COALESCE($10, anios_experiencia),
        updated_at = NOW()
       WHERE user_id = $11`,
      [categoria, especialidades, descripcion, colonia, municipio, radio_km,
       disponible, precio_visita, precio_hora, anios_experiencia, req.user.id]
    );

    // Devolver perfil actualizado (wp.* primero para preservar u.id)
    const updated = await client.query(`
      SELECT wp.*, u.id, u.nombre, u.email, u.telefono, u.avatar_url, u.verificado
      FROM users u JOIN worker_profiles wp ON u.id = wp.user_id
      WHERE u.id = $1
    `, [req.user.id]);

    res.json({ message: 'Perfil actualizado', perfil: updated.rows[0] });
  } finally {
    client.release();
  }
};

// PATCH /api/workers/me/disponibilidad — toggle rápido de disponibilidad
const toggleDisponibilidad = async (req, res) => {
  const { disponible } = req.body;
  if (typeof disponible !== 'boolean') {
    return res.status(400).json({ error: 'El campo disponible debe ser booleano' });
  }
  const client = await pool.connect();
  try {
    await client.query(
      'UPDATE worker_profiles SET disponible = $1, updated_at = NOW() WHERE user_id = $2',
      [disponible, req.user.id]
    );
    res.json({ message: 'Disponibilidad actualizada', disponible });
  } finally {
    client.release();
  }
};

// PUT /api/workers/me/password — cambiar contraseña
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Se requiere la contraseña actual y la nueva' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres' });
  }

  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [req.user.id]
    );
    const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'La contraseña actual es incorrecta' });

    const newHash = await bcrypt.hash(newPassword, 10);
    await client.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [newHash, req.user.id]
    );
    res.json({ message: 'Contraseña actualizada correctamente' });
  } finally {
    client.release();
  }
};

// DELETE /api/workers/me — eliminar cuenta del trabajador
const deleteMyAccount = async (req, res) => {
  const { password } = req.body;
  if (!password) return res.status(400).json({ error: 'Se requiere la contraseña para confirmar' });

  const client = await pool.connect();
  try {
    const result = await client.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await bcrypt.compare(password, result.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'Contraseña incorrecta' });

    // Soft delete: marcar como inactivo
    await client.query('UPDATE users SET activo = false, updated_at = NOW() WHERE id = $1', [req.user.id]);
    res.json({ message: 'Cuenta eliminada correctamente' });
  } finally {
    client.release();
  }
};

// POST /api/workers/me/evidences — agregar evidencia (portafolio) por URL o /api/media
const addEvidence = async (req, res) => {
  const { titulo, descripcion, imagen_url, categoria } = req.body;
  const cleanImg = typeof imagen_url === 'string' ? imagen_url.trim() : '';
  if (!cleanImg) return res.status(400).json({ error: 'La imagen es requerida' });
  if (!IMAGE_URL_REGEX.test(cleanImg)) {
    return res.status(400).json({ error: 'La URL de la imagen debe ser http(s) o subida desde la app' });
  }

  const client = await pool.connect();
  try {
    const wp = await client.query('SELECT id, categoria FROM worker_profiles WHERE user_id = $1', [req.user.id]);
    if (wp.rows.length === 0) return res.status(404).json({ error: 'Perfil no encontrado' });

    const result = await client.query(`
      INSERT INTO evidences (worker_id, titulo, descripcion, imagen_url, categoria)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `, [wp.rows[0].id, titulo || null, descripcion || null, cleanImg.slice(0, 500), categoria || wp.rows[0].categoria]);

    res.status(201).json(result.rows[0]);
  } finally {
    client.release();
  }
};

// DELETE /api/workers/me/evidences/:id — eliminar evidencia propia
const deleteEvidence = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      DELETE FROM evidences
      WHERE id = $1
        AND worker_id = (SELECT id FROM worker_profiles WHERE user_id = $2)
      RETURNING id
    `, [req.params.id, req.user.id]);

    if (result.rows.length === 0) return res.status(404).json({ error: 'Evidencia no encontrada' });
    res.json({ message: 'Evidencia eliminada' });
  } finally {
    client.release();
  }
};

// GET /api/workers/me/applications — postulaciones del trabajador autenticado
const getMyApplications = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT a.id, a.precio, a.tiempo_est, a.mensaje, a.estado, a.created_at,
             j.id AS job_id, j.titulo, j.categoria, j.colonia, j.estado AS job_estado,
             j.presupuesto_min, j.presupuesto_max, j.urgencia,
             u.id AS cliente_id, u.nombre AS cliente_nombre, u.avatar_url AS cliente_avatar,
             EXISTS (
               SELECT 1 FROM reviews r WHERE r.job_id = j.id AND r.autor_id = $1
             ) AS ya_resene
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN users u ON j.cliente_id = u.id
      WHERE a.worker_id = $1
      ORDER BY a.created_at DESC
    `, [req.user.id]);
    res.json(result.rows);
  } finally {
    client.release();
  }
};

module.exports = {
  getWorkerProfile,
  getMyProfile,
  updateMyProfile,
  toggleDisponibilidad,
  changePassword,
  deleteMyAccount,
  addEvidence,
  deleteEvidence,
  getMyApplications,
};
