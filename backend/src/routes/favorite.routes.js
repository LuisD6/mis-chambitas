const express = require('express');
const router = express.Router();
const { getFavorites, addFavorite, removeFavorite, getFavoriteIds } = require('../controllers/favorite.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

// Favoritos: exclusivo de clientes.
router.get('/', authMiddleware, requireRole('cliente'), asyncHandler(getFavorites));
router.get('/ids', authMiddleware, requireRole('cliente'), asyncHandler(getFavoriteIds));
router.post('/', authMiddleware, requireRole('cliente'), asyncHandler(addFavorite));
router.delete('/:workerId', authMiddleware, requireRole('cliente'), asyncHandler(removeFavorite));

module.exports = router;
