const express = require('express');
const {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getEmployeeAttendance,
  recordAttendance,
  getEmployeePayroll,
  generatePayroll
} = require('../controllers/employeeController');

const router = express.Router();

const { protect, authorize, logActivity } = require('../middleware/auth');
const {
  validateId
} = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Routes that don't require specific ID validation
router.get('/attendance', getEmployeeAttendance);
router.post('/attendance', authorize('admin', 'manager'), recordAttendance);
router.get('/payroll', authorize('admin', 'manager'), getEmployeePayroll);
router.post('/payroll/generate', authorize('admin', 'manager'), generatePayroll);

// Routes with ID parameter
router
  .route('/:id')
  .get(validateId, getEmployee)
  .put(
    authorize('admin', 'manager'),
    validateId,
    logActivity('update_employee', 'employee'),
    updateEmployee
  )
  .delete(
    authorize('admin', 'manager'),
    validateId,
    logActivity('delete_employee', 'employee'),
    deleteEmployee
  );

// Special routes for employees
router.get('/:id/attendance', validateId, getEmployeeAttendance);
router.get('/:id/payroll', authorize('admin', 'manager'), validateId, getEmployeePayroll);

// Main employee routes
router
  .route('/')
  .get(getEmployees)
  .post(
    authorize('admin', 'manager'),
    logActivity('create_employee', 'employee'),
    createEmployee
  );

module.exports = router;
