const express = require('express');
const router = express.Router();
const {
  getWorkerProfile,
  getMyProfile,
  updateMyProfile,
  toggleDisponibilidad,
  changePassword,
  deleteMyAccount,
} = require('../controllers/worker.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');

// Rutas privadas del trabajador autenticado
router.get('/me/profile',         authMiddleware, requireRole('trabajador'), getMyProfile);
router.put('/me/profile',         authMiddleware, requireRole('trabajador'), updateMyProfile);
router.patch('/me/disponibilidad',authMiddleware, requireRole('trabajador'), toggleDisponibilidad);
router.put('/me/password',        authMiddleware, requireRole('trabajador'), changePassword);
router.delete('/me',              authMiddleware, requireRole('trabajador'), deleteMyAccount);

// Perfil público
router.get('/:id', getWorkerProfile);

module.exports = router;
