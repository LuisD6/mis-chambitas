const express = require('express');
const router = express.Router();
const { updateApplicationStatus } = require('../controllers/application.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

// Aceptar / rechazar una postulación (solo el cliente dueño de la chamba)
router.patch('/:id', authMiddleware, requireRole('cliente'), asyncHandler(updateApplicationStatus));

module.exports = router;
