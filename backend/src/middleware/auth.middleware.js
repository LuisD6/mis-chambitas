const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de acceso requerido' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await pool.query(
      'SELECT id, nombre, email, rol, activo FROM users WHERE id = $1',
      [decoded.id]
    );
    if (result.rows.length === 0 || !result.rows[0].activo) {
      return res.status(401).json({ error: 'Cuenta inactiva o suspendida' });
    }
    req.user = { ...decoded, ...result.rows[0] };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.rol)) {
    return res.status(403).json({ error: 'Sin permisos para esta acción' });
  }
  next();
};

// Auth opcional: si hay un token válido y activo pobla req.user; si no, continúa como
// anónimo. Útil para endpoints públicos que muestran datos extra al dueño.
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
      const result = await pool.query(
        'SELECT id, nombre, email, rol, activo FROM users WHERE id = $1',
        [decoded.id]
      );
      if (result.rows.length > 0 && result.rows[0].activo) {
        req.user = { ...decoded, ...result.rows[0] };
      }
    } catch { /* token inválido → seguimos como anónimo */ }
  }
  next();
};

module.exports = { authMiddleware, requireRole, optionalAuth };
