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

  const client = await pool.connect();
  try {
    const exists = await client.query('SELECT id FROM users WHERE email = $1', [email]);
    if (exists.rows.length > 0) {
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

    res.status(201).json({ token: generateToken(user), user });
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

// GET /api/auth/me
const me = async (req, res) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT id, nombre, email, rol, telefono, avatar_url, verificado FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(result.rows[0]);
  } finally {
    client.release();
  }
};

module.exports = { registro, login, me };
