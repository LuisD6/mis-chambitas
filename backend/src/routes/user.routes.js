const express = require('express');
const router = express.Router();
const { getClientDashboard, getClientProfile } = require('../controllers/user.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');

router.get('/client/dashboard', authMiddleware, requireRole('cliente'), getClientDashboard);
router.get('/client/:id', authMiddleware, getClientProfile);

module.exports = router;
