const express = require('express');
const router = express.Router();
const { getJobs, getJobById, createJob, applyToJob, getMyJobs } = require('../controllers/job.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');

router.get('/', getJobs);
router.get('/my', authMiddleware, requireRole('cliente'), getMyJobs);
router.get('/:id', getJobById);
router.post('/', authMiddleware, requireRole('cliente'), createJob);
router.post('/:id/apply', authMiddleware, requireRole('trabajador'), applyToJob);

module.exports = router;
