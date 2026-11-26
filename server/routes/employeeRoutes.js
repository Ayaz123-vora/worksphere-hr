const express = require('express');
const router = express.Router();
const {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
} = require('../controllers/employeeController');
const { authenticateUser, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateUser);

router.get('/', requireRole('admin', 'hr'), getEmployees);
router.get('/:id', getEmployeeById); // Ownership checked inside controller for 'employee' role
router.post('/', requireRole('admin', 'hr'), createEmployee);
router.patch('/:id', requireRole('admin', 'hr'), updateEmployee);
router.delete('/:id', requireRole('admin', 'hr'), deactivateEmployee);

module.exports = router;
