const express = require('express');
const router = express.Router();
const {
  getHolidays,
  createHoliday,
  deleteHoliday,
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
} = require('../controllers/portalController');
const { authenticateUser, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateUser);

router.get('/holidays', getHolidays);
router.post('/holidays', requireRole('admin', 'hr'), createHoliday);
router.delete('/holidays/:id', requireRole('admin', 'hr'), deleteHoliday);

router.get('/announcements', getAnnouncements);
router.post('/announcements', requireRole('admin', 'hr'), createAnnouncement);
router.delete('/announcements/:id', requireRole('admin', 'hr'), deleteAnnouncement);

module.exports = router;
