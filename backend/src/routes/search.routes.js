const express = require('express');
const router = express.Router();
const { searchWorkers, getFeaturedWorkers, getCategories } = require('../controllers/search.controller');

router.get('/workers', searchWorkers);
router.get('/featured', getFeaturedWorkers);
router.get('/categories', getCategories);

module.exports = router;
