const express = require('express');
const router = express.Router();
const { login, register, getMe, changePassword } = require('../controllers/authController');
const { authenticateUser } = require('../middleware/authMiddleware');

router.post('/login', login);
router.post('/register', register);
router.get('/me', authenticateUser, getMe);
router.patch('/change-password', authenticateUser, changePassword);

module.exports = router;
