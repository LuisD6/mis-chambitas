const pool = require('../config/db');

// GET /api/admin/stats — resumen general de la plataforma
const getStats = async (req, res) => {
  const [users, jobs, verif, reports, cats, reviews] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE activo = true)::int AS activos,
        COUNT(*) FILTER (WHERE activo = false)::int AS suspendidos,
        COUNT(*) FILTER (WHERE rol = 'cliente')::int AS clientes,
        COUNT(*) FILTER (WHERE rol = 'trabajador')::int AS trabajadores
      FROM users
    `),
    pool.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE estado = 'activa')::int AS activas,
        COUNT(*) FILTER (WHERE estado = 'en_proceso')::int AS en_proceso,
        COUNT(*) FILTER (WHERE estado = 'finalizada')::int AS finalizadas,
        COUNT(*) FILTER (WHERE estado = 'cancelada')::int AS canceladas
      FROM jobs
    `),
    pool.query("SELECT COUNT(*)::int AS pendientes FROM identity_verifications WHERE estado = 'pendiente'"),
    pool.query("SELECT COUNT(*)::int AS pendientes FROM user_reports WHERE estado IN ('pendiente','en_revision')"),
    pool.query('SELECT COUNT(*)::int AS total FROM categories'),
    pool.query('SELECT COUNT(*)::int AS total FROM reviews'),
  ]);

  res.json({
    usuarios: users.rows[0],
    chambas: jobs.rows[0],
    verificacionesPendientes: verif.rows[0].pendientes,
    reportesPendientes: reports.rows[0].pendientes,
    categorias: cats.rows[0].total,
    resenas: reviews.rows[0].total,
  });
};

// GET /api/admin/users
const listUsers = async (req, res) => {
  const { q, rol, activo } = req.query;
  const conditions = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(u.nombre ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }
  if (rol && ['cliente', 'trabajador', 'admin'].includes(rol)) {
    params.push(rol);
    conditions.push(`u.rol = $${params.length}`);
  }
  if (activo === 'true' || activo === 'false') {
    params.push(activo === 'true');
    conditions.push(`u.activo = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(`
    SELECT u.id, u.nombre, u.email, u.rol, u.telefono, u.verificado, u.activo, u.created_at,
           wp.categoria, wp.nivel_verificacion
    FROM users u
    LEFT JOIN worker_profiles wp ON u.id = wp.user_id
    ${where}
    ORDER BY u.created_at DESC
    LIMIT 100
  `, params);

  res.json(result.rows);
};

// PATCH /api/admin/users/:id/estado — suspender o reactivar cuenta (RF15)
const toggleUserEstado = async (req, res) => {
  const { activo } = req.body;
  if (typeof activo !== 'boolean') {
    return res.status(400).json({ error: 'activo debe ser booleano' });
  }
  if (req.params.id === req.user.id && !activo) {
    return res.status(400).json({ error: 'No puedes suspender tu propia cuenta de administrador' });
  }

  const result = await pool.query(
    'UPDATE users SET activo = $1, updated_at = NOW() WHERE id = $2 RETURNING id, nombre, email, rol, activo',
    [activo, req.params.id]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });

  res.json({ message: activo ? 'Usuario reactivado' : 'Usuario suspendido', user: result.rows[0] });
};

// GET /api/admin/jobs — listar publicaciones para moderación (RF13)
const listJobs = async (req, res) => {
  const { estado, categoria, q } = req.query;
  const conditions = [];
  const params = [];

  if (estado) {
    params.push(estado);
    conditions.push(`j.estado = $${params.length}`);
  }
  if (categoria) {
    params.push(categoria);
    conditions.push(`j.categoria = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(j.titulo ILIKE $${params.length} OR j.descripcion ILIKE $${params.length})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(`
    SELECT j.*, u.nombre AS cliente_nombre, u.email AS cliente_email
    FROM jobs j
    JOIN users u ON j.cliente_id = u.id
    ${where}
    ORDER BY j.created_at DESC
    LIMIT 100
  `, params);

  res.json(result.rows);
};

// PATCH /api/admin/jobs/:id — moderar estado de publicación
const moderateJob = async (req, res) => {
  const { estado } = req.body;
  if (!['activa', 'cancelada'].includes(estado)) {
    return res.status(400).json({ error: "estado debe ser 'activa' o 'cancelada'" });
  }

  const result = await pool.query(
    'UPDATE jobs SET estado = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
    [estado, req.params.id]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Publicación no encontrada' });

  res.json({ message: `Publicación ${estado === 'activa' ? 'reactivada' : 'cancelada'}`, job: result.rows[0] });
};

// DELETE /api/admin/jobs/:id — eliminar publicación inapropiada
const deleteJob = async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Desvincular posibles reseñas que referencien la chamba antes de borrar.
    await client.query('UPDATE reviews SET job_id = NULL WHERE job_id = $1', [req.params.id]);
    const result = await client.query('DELETE FROM jobs WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }
    await client.query('COMMIT');
    res.json({ message: 'Publicación eliminada' });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// GET /api/admin/verifications — listar verificaciones (RF12)
const listVerifications = async (req, res) => {
  const { estado } = req.query;
  const params = [];
  const where = estado ? (params.push(estado), 'WHERE iv.estado = $1') : '';

  const result = await pool.query(`
    SELECT iv.*, u.nombre AS usuario_nombre, u.email AS usuario_email, u.rol AS usuario_rol,
           a.nombre AS admin_nombre
    FROM identity_verifications iv
    JOIN users u ON iv.user_id = u.id
    LEFT JOIN users a ON iv.admin_id = a.id
    ${where}
    ORDER BY
      CASE iv.estado WHEN 'pendiente' THEN 1 WHEN 'aprobada' THEN 2 ELSE 3 END,
      iv.created_at DESC
  `, params);

  res.json(result.rows);
};

// PATCH /api/admin/verifications/:id — aprobar o rechazar verificación
const reviewVerification = async (req, res) => {
  const { estado, observaciones } = req.body;
  if (!['aprobada', 'rechazada'].includes(estado)) {
    return res.status(400).json({ error: "estado debe ser 'aprobada' o 'rechazada'" });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const cur = await client.query(
      'SELECT iv.*, u.rol FROM identity_verifications iv JOIN users u ON iv.user_id = u.id WHERE iv.id = $1',
      [req.params.id]
    );
    if (cur.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Solicitud de verificación no encontrada' });
    }
    const verif = cur.rows[0];

    const updated = await client.query(`
      UPDATE identity_verifications
      SET estado = $1, observaciones = $2, admin_id = $3, reviewed_at = NOW()
      WHERE id = $4
      RETURNING *
    `, [estado, observaciones || null, req.user.id, req.params.id]);

    const approved = estado === 'aprobada';
    await client.query(
      'UPDATE users SET verificado = $1, updated_at = NOW() WHERE id = $2',
      [approved, verif.user_id]
    );

    if (verif.rol === 'trabajador') {
      await client.query(
        'UPDATE worker_profiles SET nivel_verificacion = $1, updated_at = NOW() WHERE user_id = $2',
        [approved ? 'verificado' : 'pendiente', verif.user_id]
      );
    }

    await client.query('COMMIT');
    res.json({ message: `Verificación ${estado}`, verification: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// GET /api/admin/reports — listar reportes / quejas (RF16)
const listReports = async (req, res) => {
  const { estado } = req.query;
  const params = [];
  const where = estado ? (params.push(estado), 'WHERE r.estado = $1') : '';

  const result = await pool.query(`
    SELECT r.*,
           rep.nombre AS reportante_nombre, rep.email AS reportante_email,
           den.nombre AS reportado_nombre, den.email AS reportado_email, den.rol AS reportado_rol, den.activo AS reportado_activo,
           j.titulo AS job_titulo,
           a.nombre AS admin_nombre
    FROM user_reports r
    JOIN users rep ON r.reportante_id = rep.id
    JOIN users den ON r.reportado_id = den.id
    LEFT JOIN jobs j ON r.job_id = j.id
    LEFT JOIN users a ON r.admin_id = a.id
    ${where}
    ORDER BY
      CASE r.estado WHEN 'pendiente' THEN 1 WHEN 'en_revision' THEN 2 ELSE 3 END,
      r.created_at DESC
  `, params);

  res.json(result.rows);
};

// PATCH /api/admin/reports/:id — atender reporte (y opcionalmente suspender usuario)
const reviewReport = async (req, res) => {
  const { estado, resolucion, suspender_usuario } = req.body;
  if (!['en_revision', 'resuelto', 'descartado'].includes(estado)) {
    return res.status(400).json({ error: "estado debe ser 'en_revision', 'resuelto' o 'descartado'" });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const cur = await client.query('SELECT * FROM user_reports WHERE id = $1', [req.params.id]);
    if (cur.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Reporte no encontrado' });
    }
    const report = cur.rows[0];

    const updated = await client.query(`
      UPDATE user_reports
      SET estado = $1::varchar,
          resolucion = COALESCE($2, resolucion),
          admin_id = $3,
          resolved_at = CASE WHEN $1::text IN ('resuelto','descartado') THEN NOW() ELSE resolved_at END
      WHERE id = $4
      RETURNING *
    `, [estado, resolucion || null, req.user.id, req.params.id]);

    if (suspender_usuario === true) {
      if (report.reportado_id === req.user.id) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'No puedes suspenderte a ti mismo' });
      }
      await client.query(
        'UPDATE users SET activo = false, updated_at = NOW() WHERE id = $1',
        [report.reportado_id]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Reporte actualizado', report: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// CRUD de categorías (RF14)
const listCategories = async (req, res) => {
  const result = await pool.query(`
    SELECT c.*,
           (SELECT COUNT(*)::int FROM worker_profiles wp WHERE wp.categoria = c.nombre) AS total_trabajadores,
           (SELECT COUNT(*)::int FROM jobs j WHERE j.categoria = c.nombre) AS total_chambas
    FROM categories c
    ORDER BY c.nombre
  `);
  res.json(result.rows);
};

const createCategory = async (req, res) => {
  const { nombre, icono, descripcion } = req.body;
  if (!nombre || !nombre.trim()) {
    return res.status(400).json({ error: 'El nombre de la categoría es requerido' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO categories (nombre, icono, descripcion) VALUES ($1, $2, $3) RETURNING *',
      [nombre.trim().slice(0, 100), icono ? icono.trim().slice(0, 50) : '🔧', descripcion ? descripcion.trim().slice(0, 200) : null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
    throw err;
  }
};

const updateCategory = async (req, res) => {
  const { nombre, icono, descripcion } = req.body;
  if (!nombre || !nombre.trim()) {
    return res.status(400).json({ error: 'El nombre es requerido' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const prev = await client.query('SELECT nombre FROM categories WHERE id = $1', [req.params.id]);
    if (prev.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }
    const oldName = prev.rows[0].nombre;
    const newName = nombre.trim().slice(0, 100);

    const updated = await client.query(
      `UPDATE categories
       SET nombre = $1, icono = COALESCE($2, icono), descripcion = COALESCE($3, descripcion)
       WHERE id = $4
       RETURNING *`,
      [newName, icono || null, descripcion || null, req.params.id]
    );

    if (oldName !== newName) {
      await client.query('UPDATE worker_profiles SET categoria = $1 WHERE categoria = $2', [newName, oldName]);
      await client.query('UPDATE jobs SET categoria = $1 WHERE categoria = $2', [newName, oldName]);
    }

    await client.query('COMMIT');
    res.json(updated.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
    throw err;
  } finally {
    client.release();
  }
};

const deleteCategory = async (req, res) => {
  const cur = await pool.query('SELECT nombre FROM categories WHERE id = $1', [req.params.id]);
  if (cur.rows.length === 0) return res.status(404).json({ error: 'Categoría no encontrada' });

  const name = cur.rows[0].nombre;
  const [wpCount, jobCount] = await Promise.all([
    pool.query('SELECT COUNT(*)::int AS total FROM worker_profiles WHERE categoria = $1', [name]),
    pool.query('SELECT COUNT(*)::int AS total FROM jobs WHERE categoria = $1', [name]),
  ]);

  if (wpCount.rows[0].total > 0 || jobCount.rows[0].total > 0) {
    return res.status(409).json({
      error: 'No se puede eliminar la categoría porque tiene trabajadores o chambas asociadas',
    });
  }

  await pool.query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  res.json({ message: 'Categoría eliminada' });
};

module.exports = {
  getStats,
  listUsers,
  toggleUserEstado,
  listJobs,
  moderateJob,
  deleteJob,
  listVerifications,
  reviewVerification,
  listReports,
  reviewReport,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
