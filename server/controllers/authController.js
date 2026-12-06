const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Department = require('../models/Department');

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated. Please contact HR or Admin.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const employee = await Employee.findOne({ user: user._id }).populate('department', 'name');
    const token = generateToken(user);

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        employeeId: employee ? employee.employeeId : null,
        employeeDocId: employee ? employee._id : null,
        department: employee?.department?.name || null,
        designation: employee?.designation || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/departments (public list for registration dropdown)
const getPublicDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find({ isActive: true })
      .select('_id name')
      .sort({ name: 1 });
    res.json({ data: departments });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/register
const register = async (req, res, next) => {
  let createdUser = null;
  try {
    const { name, email, password, role, phone, department, designation } = req.body;

    if (!name || !name.trim() || !email || !email.trim() || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const allowedRoles = ['admin', 'hr', 'employee'];
    const selectedRole = allowedRoles.includes(role) ? role : 'employee';
    const cleanEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'Email is already registered' });
    }

    createdUser = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password,
      role: selectedRole,
    });

    let employee = null;

    // Create a linked Employee profile for employee and hr accounts so dashboards, attendance, and leaves work right away
    if (selectedRole === 'employee' || selectedRole === 'hr') {
      const existingEmp = await Employee.findOne({ email: cleanEmail });
      if (existingEmp) {
        existingEmp.user = createdUser._id;
        await existingEmp.save();
        employee = await Employee.findById(existingEmp._id).populate('department', 'name');
      } else {
        let deptDoc = null;
        if (department) {
          deptDoc = await Department.findById(department);
        }
        if (!deptDoc) {
          const preferredName = selectedRole === 'hr' ? 'Human Resources' : 'Engineering';
          deptDoc =
            (await Department.findOne({ name: preferredName, isActive: true })) ||
            (await Department.findOne({ isActive: true }));
        }

        if (deptDoc) {
          const nameParts = name.trim().split(/\s+/);
          const firstName = nameParts[0];
          const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '-';

          const empCount = await Employee.countDocuments();
          let nextEmpId = `EMP${String(empCount + 1).padStart(3, '0')}`;
          while (await Employee.findOne({ employeeId: nextEmpId })) {
            nextEmpId = `EMP${String(Math.floor(100 + Math.random() * 900))}`;
          }

          const newEmp = await Employee.create({
            employeeId: nextEmpId,
            user: createdUser._id,
            firstName,
            lastName,
            email: cleanEmail,
            phone: phone && phone.trim() ? phone.trim() : '+91 9000000000',
            department: deptDoc._id,
            designation:
              designation && designation.trim()
                ? designation.trim()
                : selectedRole === 'hr'
                ? 'HR Manager'
                : 'Employee',
            joiningDate: new Date(),
            employmentType: 'Full-time',
            salary: selectedRole === 'hr' ? 65000 : 50000,
            status: 'Active',
          });

          employee = await Employee.findById(newEmp._id).populate('department', 'name');
        }
      }
    }

    const token = generateToken(createdUser);
    res.status(201).json({
      token,
      user: {
        id: createdUser._id,
        name: createdUser.name,
        email: createdUser.email,
        role: createdUser.role,
        isActive: createdUser.isActive,
        employeeId: employee ? employee.employeeId : null,
        employeeDocId: employee ? employee._id : null,
        department: employee?.department?.name || null,
        designation: employee?.designation || null,
      },
    });
  } catch (error) {
    if (createdUser) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }
    next(error);
  }
};

// GET /api/auth/me
const getMe = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ user: req.user._id }).populate('department', 'name location');
    res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        isActive: req.user.isActive,
        employee,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/auth/change-password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, register, getPublicDepartments, getMe, changePassword };
