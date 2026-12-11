const express = require('express');
const router = express.Router();
const { registro, login, me, forgotPassword, resetPassword, changeMyPassword } = require('../controllers/auth.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

router.post('/registro', asyncHandler(registro));
router.post('/login', asyncHandler(login));
router.post('/forgot-password', asyncHandler(forgotPassword));
router.post('/reset-password', asyncHandler(resetPassword));
router.put('/password', authMiddleware, asyncHandler(changeMyPassword));
router.get('/me', authMiddleware, asyncHandler(me));

module.exports = router;
