const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const generateToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, rol: user.rol, nombre: user.nombre },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

// POST /api/auth/registro
const registro = async (req, res) => {
  const { nombre, email, password, rol, telefono } = req.body;
  if (!nombre || !email || !password || !rol) {
    return res.status(400).json({ error: 'Campos requeridos: nombre, email, password, rol' });
  }
  if (!['cliente', 'trabajador'].includes(rol)) {
    return res.status(400).json({ error: 'Rol inválido' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const exists = await client.query('SELECT id FROM users WHERE email = $1', [email]);
    if (exists.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'El correo ya está registrado' });
    }

    const hash = await bcrypt.hash(password, 10);
    const result = await client.query(
      `INSERT INTO users (nombre, email, password_hash, rol, telefono)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, nombre, email, rol`,
      [nombre, email, hash, rol, telefono || null]
    );
    const user = result.rows[0];

    // Crear perfil extendido según rol
    if (rol === 'trabajador') {
      await client.query(
        'INSERT INTO worker_profiles (user_id) VALUES ($1)', [user.id]
      );
    } else {
      await client.query(
        'INSERT INTO client_profiles (user_id) VALUES ($1)', [user.id]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ token: generateToken(user), user });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email y contraseña requeridos' });
  }

  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT id, nombre, email, password_hash, rol, avatar_url FROM users WHERE email = $1 AND activo = true',
      [email]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const { password_hash, ...userSafe } = user;
    res.json({ token: generateToken(userSafe), user: userSafe });
  } finally {
    client.release();
  }
};

// POST /api/auth/forgot-password — genera un token de reseteo de corta duración.
// Sin servicio de correo, en desarrollo el token se devuelve en la respuesta para
// poder continuar el flujo; en producción debería enviarse por email (ver README).
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'El correo es requerido' });

  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT id, password_hash FROM users WHERE email = $1 AND activo = true',
      [email]
    );
    // Respuesta genérica para no revelar si el correo existe.
    const generic = { message: 'Si el correo está registrado, te enviaremos instrucciones para restablecer tu contraseña.' };
    if (result.rows.length === 0) return res.json(generic);

    const user = result.rows[0];
    // El token incluye un fragmento del hash actual: al cambiar la contraseña
    // queda invalidado automáticamente (un solo uso efectivo).
    const resetToken = jwt.sign(
      { id: user.id, purpose: 'reset', v: user.password_hash.slice(-10) },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    if (process.env.NODE_ENV === 'production') return res.json(generic);
    // Modo demo/desarrollo: devolvemos el token para continuar el flujo sin email.
    res.json({ ...generic, resetToken });
  } finally {
    client.release();
  }
};

// POST /api/auth/reset-password — restablece la contraseña con el token.
const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) {
    return res.status(400).json({ error: 'Token y nueva contraseña son requeridos' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(400).json({ error: 'El enlace de recuperación es inválido o expiró' });
  }
  if (payload.purpose !== 'reset') {
    return res.status(400).json({ error: 'Token inválido' });
  }

  const client = await pool.connect();
  try {
    const result = await client.query('SELECT password_hash FROM users WHERE id = $1', [payload.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });

    // Si el hash ya cambió respecto al del token, el enlace ya fue usado.
    if (result.rows[0].password_hash.slice(-10) !== payload.v) {
      return res.status(400).json({ error: 'Este enlace ya fue utilizado. Solicita uno nuevo.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await client.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, payload.id]);
    res.json({ message: 'Contraseña restablecida correctamente. Ya puedes iniciar sesión.' });
  } finally {
    client.release();
  }
};

// PUT /api/auth/password — cambiar contraseña (cualquier usuario autenticado)
const changeMyPassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Se requiere la contraseña actual y la nueva' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres' });
  }
  const client = await pool.connect();
  try {
    const result = await client.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'La contraseña actual es incorrecta' });

    const newHash = await bcrypt.hash(newPassword, 10);
    await client.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, req.user.id]);
    res.json({ message: 'Contraseña actualizada correctamente' });
  } finally {
    client.release();
  }
};

// GET /api/auth/me
const me = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT id, nombre, email, rol, telefono, avatar_url, verificado FROM users WHERE id = $1 AND activo = true',
      [req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(result.rows[0]);
  } finally {
    client.release();
  }
};

module.exports = { registro, login, me, forgotPassword, resetPassword, changeMyPassword };
