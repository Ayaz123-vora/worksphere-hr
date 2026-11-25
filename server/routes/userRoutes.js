const express = require('express');
const router = express.Router();
const { getUsers, updateUser } = require('../controllers/userController');
const { authenticateUser, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateUser, requireRole('admin'));
router.get('/', getUsers);
router.patch('/:id', updateUser);

module.exports = router;
