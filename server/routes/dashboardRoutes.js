const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getHrDashboard,
  getEmployeeDashboard,
} = require('../controllers/dashboardController');
const { authenticateUser, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateUser);

router.get('/admin', requireRole('admin'), getAdminDashboard);
router.get('/hr', requireRole('admin', 'hr'), getHrDashboard);
router.get('/employee', getEmployeeDashboard);

module.exports = router;
