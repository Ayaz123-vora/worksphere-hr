const express = require('express');
const router = express.Router();
const {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  getLeaveById,
  approveLeave,
  rejectLeave,
  cancelLeave,
} = require('../controllers/leaveController');
const { authenticateUser, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateUser);

router.post('/', applyLeave);
router.get('/my', getMyLeaves);
router.get('/', requireRole('admin', 'hr'), getAllLeaves);
router.get('/:id', getLeaveById);
router.patch('/:id/approve', requireRole('admin', 'hr'), approveLeave);
router.patch('/:id/reject', requireRole('admin', 'hr'), rejectLeave);
router.patch('/:id/cancel', cancelLeave);

module.exports = router;
