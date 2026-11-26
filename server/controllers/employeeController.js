const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const LeaveRequest = require('../models/LeaveRequest');

// GET /api/employees (Admin & HR)
const getEmployees = async (req, res, next) => {
  try {
    const {
      search = '',
      department = '',
      employmentType = '',
      status = '',
      designation = '',
      sortBy = 'employeeId',
      sortOrder = 'asc',
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};

    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { firstName: regex },
        { lastName: regex },
        { employeeId: regex },
        { email: regex },
        { designation: regex },
      ];
    }

    if (department) {
      if (mongoose.Types.ObjectId.isValid(department)) {
        query.department = department;
      } else {
        const deptDoc = await Department.findOne({ name: new RegExp(`^${department}$`, 'i') });
        if (deptDoc) {
          query.department = deptDoc._id;
        } else {
          return res.json({ data: [], page: 1, limit: Number(limit), total: 0, totalPages: 0 });
        }
      }
    }

    if (employmentType) query.employmentType = employmentType;
    if (status) query.status = status;
    if (designation) query.designation = new RegExp(designation.trim(), 'i');

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const allowedSortFields = ['employeeId', 'firstName', 'joiningDate', 'salary', 'createdAt', 'status'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'employeeId';
    const sortDir = sortOrder === 'desc' ? -1 : 1;

    const [employees, total] = await Promise.all([
      Employee.find(query)
        .populate('department', 'name location')
        .populate('user', 'role isActive')
        .sort({ [sortField]: sortDir })
        .skip(skip)
        .limit(limitNum),
      Employee.countDocuments(query),
    ]);

    res.json({
      data: employees,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/employees/:id (Admin, HR, or own Employee)
const getEmployeeById = async (req, res, next) => {
  try {
    const { id } = req.params;
    let employee = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      employee = await Employee.findById(id)
        .populate('department', 'name location manager')
        .populate('user', 'role isActive email');
    }

    if (!employee) {
      employee = await Employee.findOne({ employeeId: id.toUpperCase() })
        .populate('department', 'name location manager')
        .populate('user', 'role isActive email');
    }

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Ownership check: regular employees can only view their own profile
    if (req.user.role === 'employee') {
      const ownId = req.employee?._id?.toString();
      if (!ownId || ownId !== employee._id.toString()) {
        return res.status(403).json({
          message: 'Access denied. You can only view your own employee profile.',
        });
      }
    }

    // Fetch attendance & leave summaries for profile view
    const [attendanceRecords, leaveRequests] = await Promise.all([
      Attendance.find({ employee: employee._id }).sort({ date: -1 }).limit(10),
      LeaveRequest.find({ employee: employee._id }).sort({ createdAt: -1 }).limit(10),
    ]);

    const attendanceSummary = {
      totalRecords: await Attendance.countDocuments({ employee: employee._id }),
      present: await Attendance.countDocuments({ employee: employee._id, status: 'Present' }),
      late: await Attendance.countDocuments({ employee: employee._id, status: 'Late' }),
      absent: await Attendance.countDocuments({ employee: employee._id, status: 'Absent' }),
      wfh: await Attendance.countDocuments({ employee: employee._id, status: 'Work From Home' }),
    };

    const leaveSummary = {
      total: await LeaveRequest.countDocuments({ employee: employee._id }),
      pending: await LeaveRequest.countDocuments({ employee: employee._id, status: 'Pending' }),
      approved: await LeaveRequest.countDocuments({ employee: employee._id, status: 'Approved' }),
      rejected: await LeaveRequest.countDocuments({ employee: employee._id, status: 'Rejected' }),
    };

    res.json({
      data: employee,
      attendanceSummary,
      recentAttendance: attendanceRecords,
      leaveSummary,
      recentLeaves: leaveRequests,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/employees (Admin & HR)
const createEmployee = async (req, res, next) => {
  try {
    const {
      employeeId,
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      gender,
      department,
      designation,
      joiningDate,
      employmentType,
      salary,
      manager,
      address,
      city,
      state,
      postalCode,
      status,
      role,
      password,
    } = req.body;

    if (!firstName || !lastName || !email || !phone || !department || !designation || !joiningDate || salary === undefined) {
      return res.status(400).json({ message: 'Please fill in all required employee fields' });
    }

    const deptExists = await Department.findById(department);
    if (!deptExists) {
      return res.status(400).json({ message: 'Selected department does not exist' });
    }

    const existingEmail = await Employee.findOne({ email: email.toLowerCase().trim() });
    if (existingEmail) {
      return res.status(400).json({ message: 'An employee with this email already exists' });
    }

    // Generate next employeeId if omitted
    let finalEmpId = employeeId ? employeeId.toUpperCase().trim() : '';
    if (!finalEmpId) {
      const count = await Employee.countDocuments();
      finalEmpId = `EMP${String(count + 1).padStart(3, '0')}`;
      while (await Employee.findOne({ employeeId: finalEmpId })) {
        finalEmpId = `EMP${String(Math.floor(100 + Math.random() * 900))}`;
      }
    }

    // HR cannot create admin users
    let assignedRole = 'employee';
    if (role && ['employee', 'hr', 'admin'].includes(role)) {
      if (role === 'admin' && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Only Admin can assign the admin role' });
      }
      assignedRole = role;
    }

    // Create linked User account if email isn't already in User collection
    let userDoc = await User.findOne({ email: email.toLowerCase().trim() });
    if (!userDoc) {
      userDoc = await User.create({
        name: `${firstName.trim()} ${lastName.trim()}`,
        email: email.toLowerCase().trim(),
        password: password || 'password123',
        role: assignedRole,
        isActive: status !== 'Inactive' && status !== 'Resigned',
      });
    }

    const employee = await Employee.create({
      employeeId: finalEmpId,
      user: userDoc._id,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      dateOfBirth: dateOfBirth || undefined,
      gender: gender || 'Prefer not to say',
      department,
      designation: designation.trim(),
      joiningDate,
      employmentType: employmentType || 'Full-time',
      salary: Number(salary),
      manager: manager || '',
      address: address || '',
      city: city || '',
      state: state || '',
      postalCode: postalCode || '',
      status: status || 'Active',
    });

    const populated = await Employee.findById(employee._id).populate('department', 'name');
    res.status(201).json({
      message: 'Employee created successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/employees/:id (Admin & HR)
const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id).populate('user');
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Prevent HR from modifying an employee linked to an admin account
    if (req.user.role !== 'admin' && employee.user && employee.user.role === 'admin') {
      return res.status(403).json({ message: 'HR users cannot modify administrator accounts' });
    }

    const allowedFields = [
      'firstName',
      'lastName',
      'email',
      'phone',
      'dateOfBirth',
      'gender',
      'department',
      'designation',
      'joiningDate',
      'employmentType',
      'salary',
      'manager',
      'address',
      'city',
      'state',
      'postalCode',
      'status',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        employee[field] = req.body[field];
      }
    });

    await employee.save();

    // Sync linked user name/email/active status
    if (employee.user) {
      const userDoc = await User.findById(employee.user._id || employee.user);
      if (userDoc) {
        userDoc.name = `${employee.firstName} ${employee.lastName}`;
        userDoc.email = employee.email;
        userDoc.isActive = employee.status !== 'Inactive' && employee.status !== 'Resigned';
        await userDoc.save();
      }
    }

    const updated = await Employee.findById(employee._id)
      .populate('department', 'name location')
      .populate('user', 'role isActive');

    res.json({
      message: 'Employee updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/employees/:id (Admin & HR -> deactivates employee)
const deactivateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id).populate('user');
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    if (req.user.role !== 'admin' && employee.user && employee.user.role === 'admin') {
      return res.status(403).json({ message: 'HR users cannot deactivate administrator accounts' });
    }

    employee.status = 'Inactive';
    await employee.save();

    if (employee.user) {
      await User.findByIdAndUpdate(employee.user._id || employee.user, { isActive: false });
    }

    res.json({
      message: `${employee.firstName} ${employee.lastName} has been deactivated`,
      data: employee,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
};
