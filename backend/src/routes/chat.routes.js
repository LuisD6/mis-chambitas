const express = require('express');
const router = express.Router();
const { getChatStatus, handleChat } = require('../controllers/chat.controller');
const { optionalAuth } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

router.get('/status', asyncHandler(getChatStatus));
router.post('/', optionalAuth, asyncHandler(handleChat));

module.exports = router;
