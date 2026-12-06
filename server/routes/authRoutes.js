const express = require('express');
const router = express.Router();
const {
  login,
  register,
  getPublicDepartments,
  getMe,
  changePassword,
} = require('../controllers/authController');
const { authenticateUser } = require('../middleware/authMiddleware');

router.post('/login', login);
router.post('/register', register);
router.get('/departments', getPublicDepartments);
router.get('/me', authenticateUser, getMe);
router.patch('/change-password', authenticateUser, changePassword);

module.exports = router;
