const express = require('express');
const router = express.Router();
const { searchWorkers, getFeaturedWorkers, getCategories } = require('../controllers/search.controller');
const asyncHandler = require('../middleware/asyncHandler');

router.get('/workers', asyncHandler(searchWorkers));
router.get('/featured', asyncHandler(getFeaturedWorkers));
router.get('/categories', asyncHandler(getCategories));

module.exports = router;
