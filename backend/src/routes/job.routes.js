const express = require('express');
const router = express.Router();
const { getJobs, getJobById, createJob, applyToJob, getMyJobs, updateJobEstado } = require('../controllers/job.controller');
const { getJobApplications } = require('../controllers/application.controller');
const { authMiddleware, requireRole, optionalAuth } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

router.get('/', asyncHandler(getJobs));
router.get('/my', authMiddleware, requireRole('cliente'), asyncHandler(getMyJobs));
router.get('/:id', optionalAuth, asyncHandler(getJobById));
router.get('/:id/applications', authMiddleware, requireRole('cliente'), asyncHandler(getJobApplications));
router.post('/', authMiddleware, requireRole('cliente'), asyncHandler(createJob));
router.post('/:id/apply', authMiddleware, requireRole('trabajador'), asyncHandler(applyToJob));
router.patch('/:id/estado', authMiddleware, requireRole('cliente'), asyncHandler(updateJobEstado));

module.exports = router;
