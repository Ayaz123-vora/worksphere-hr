const express = require('express');
const router = express.Router();
const {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');
const { authenticateUser, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateUser);

router.get('/', getDepartments);
router.get('/:id', getDepartmentById);
router.post('/', requireRole('admin', 'hr'), createDepartment);
router.patch('/:id', requireRole('admin', 'hr'), updateDepartment);
router.delete('/:id', requireRole('admin', 'hr'), deleteDepartment);

module.exports = router;
