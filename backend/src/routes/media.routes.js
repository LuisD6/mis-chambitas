const router = require('express').Router();
const multer = require('multer');
const asyncHandler = require('../middleware/asyncHandler');
const { authMiddleware } = require('../middleware/auth.middleware');
const { uploadMedia, getMedia } = require('../controllers/media.controller');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
});

router.post('/upload', authMiddleware, upload.single('file'), asyncHandler(uploadMedia));
router.get('/:id', asyncHandler(getMedia));

module.exports = router;
