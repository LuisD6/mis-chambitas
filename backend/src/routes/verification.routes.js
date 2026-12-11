const express = require('express');
const router = express.Router();
const { submitVerification, getMyVerifications } = require('../controllers/verification.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

router.get('/me', authMiddleware, asyncHandler(getMyVerifications));
router.post('/', authMiddleware, requireRole('cliente', 'trabajador'), asyncHandler(submitVerification));

module.exports = router;
