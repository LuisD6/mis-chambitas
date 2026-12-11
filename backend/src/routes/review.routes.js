const express = require('express');
const router = express.Router();
const { createReview, replyToReview } = require('../controllers/review.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

// Cualquier participante (cliente o trabajador) puede reseñar una chamba finalizada.
router.post('/', authMiddleware, asyncHandler(createReview));
router.post('/:id/respuesta', authMiddleware, asyncHandler(replyToReview));

module.exports = router;
