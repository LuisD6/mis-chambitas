const express = require('express');
const router = express.Router();
const {
  getWorkerProfile,
  getMyProfile,
  updateMyProfile,
  toggleDisponibilidad,
  changePassword,
  deleteMyAccount,
  addEvidence,
  deleteEvidence,
  getMyApplications,
} = require('../controllers/worker.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

// Rutas privadas del trabajador autenticado
router.get('/me/profile',          authMiddleware, requireRole('trabajador'), asyncHandler(getMyProfile));
router.put('/me/profile',          authMiddleware, requireRole('trabajador'), asyncHandler(updateMyProfile));
router.patch('/me/disponibilidad', authMiddleware, requireRole('trabajador'), asyncHandler(toggleDisponibilidad));
router.put('/me/password',         authMiddleware, requireRole('trabajador'), asyncHandler(changePassword));
router.delete('/me',               authMiddleware, requireRole('trabajador'), asyncHandler(deleteMyAccount));
router.get('/me/applications',     authMiddleware, requireRole('trabajador'), asyncHandler(getMyApplications));
router.post('/me/evidences',       authMiddleware, requireRole('trabajador'), asyncHandler(addEvidence));
router.delete('/me/evidences/:id', authMiddleware, requireRole('trabajador'), asyncHandler(deleteEvidence));

// Perfil público
router.get('/:id', asyncHandler(getWorkerProfile));

module.exports = router;
