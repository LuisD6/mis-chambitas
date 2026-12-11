const express = require('express');
const router = express.Router();
const { createReport, getMyReports } = require('../controllers/report.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

router.get('/me', authMiddleware, asyncHandler(getMyReports));
router.post('/', authMiddleware, requireRole('cliente', 'trabajador'), asyncHandler(createReport));

module.exports = router;
