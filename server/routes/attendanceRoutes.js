const express = require('express');
const router = express.Router();
const {
  getAttendance,
  getAttendanceById,
  createAttendance,
  updateAttendance,
  exportAttendance,
} = require('../controllers/attendanceController');
const { authenticateUser, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateUser);

router.get('/export', requireRole('admin', 'hr'), exportAttendance);
router.get('/', getAttendance);
router.get('/:id', getAttendanceById);
router.post('/', requireRole('admin', 'hr'), createAttendance);
router.patch('/:id', requireRole('admin', 'hr'), updateAttendance);

module.exports = router;
