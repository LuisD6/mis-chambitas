const express = require('express');
const router = express.Router();
const {
  getStats,
  listUsers,
  toggleUserEstado,
  listJobs,
  moderateJob,
  deleteJob,
  listVerifications,
  reviewVerification,
  listReports,
  reviewReport,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/admin.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const asyncHandler = require('../middleware/asyncHandler');

router.use(authMiddleware, requireRole('admin'));

router.get('/stats', asyncHandler(getStats));

router.get('/users', asyncHandler(listUsers));
router.patch('/users/:id/estado', asyncHandler(toggleUserEstado));

router.get('/jobs', asyncHandler(listJobs));
router.patch('/jobs/:id', asyncHandler(moderateJob));
router.delete('/jobs/:id', asyncHandler(deleteJob));

router.get('/verifications', asyncHandler(listVerifications));
router.patch('/verifications/:id', asyncHandler(reviewVerification));

router.get('/reports', asyncHandler(listReports));
router.patch('/reports/:id', asyncHandler(reviewReport));

router.get('/categories', asyncHandler(listCategories));
router.post('/categories', asyncHandler(createCategory));
router.put('/categories/:id', asyncHandler(updateCategory));
router.delete('/categories/:id', asyncHandler(deleteCategory));

module.exports = router;
