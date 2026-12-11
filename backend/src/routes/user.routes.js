const express = require('express');
const router = express.Router();
const { getClientDashboard, getClientProfile, updateClientProfile } = require('../controllers/user.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

router.get('/client/dashboard', authMiddleware, requireRole('cliente'), asyncHandler(getClientDashboard));
router.put('/client/me', authMiddleware, requireRole('cliente'), asyncHandler(updateClientProfile));
router.get('/client/:id', authMiddleware, asyncHandler(getClientProfile));

module.exports = router;
