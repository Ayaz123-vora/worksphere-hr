const Department = require('../models/Department');
const Employee = require('../models/Employee');

// GET /api/departments
const getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find().sort({ name: 1 });

    // Aggregate employee counts per department
    const counts = await Employee.aggregate([
      {
        $group: {
          _id: '$department',
          totalEmployees: { $sum: 1 },
          activeEmployees: {
            $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] },
          },
        },
      },
    ]);

    const countMap = {};
    counts.forEach((c) => {
      if (c._id) {
        countMap[c._id.toString()] = {
          totalEmployees: c.totalEmployees,
          activeEmployees: c.activeEmployees,
        };
      }
    });

    const data = departments.map((dept) => ({
      ...dept.toObject(),
      employeeCount: countMap[dept._id.toString()]?.totalEmployees || 0,
      activeEmployeeCount: countMap[dept._id.toString()]?.activeEmployees || 0,
    }));

    res.json({ data });
  } catch (error) {
    next(error);
  }
};

// GET /api/departments/:id
const getDepartmentById = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    const employees = await Employee.find({ department: department._id })
      .select('employeeId firstName lastName designation status email')
      .sort({ employeeId: 1 });

    res.json({
      data: {
        ...department.toObject(),
        employeeCount: employees.length,
        employees,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/departments (Admin & HR)
const createDepartment = async (req, res, next) => {
  try {
    const { name, description, manager, location, isActive } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Department name is required' });
    }

    const existing = await Department.findOne({ name: new RegExp(`^${name.trim()}$`, 'i') });
    if (existing) {
      return res.status(400).json({ message: 'Department with this name already exists' });
    }

    const department = await Department.create({
      name: name.trim(),
      description: description || '',
      manager: manager || 'TBD',
      location: location || 'Headquarters',
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({
      message: 'Department created successfully',
      data: { ...department.toObject(), employeeCount: 0, activeEmployeeCount: 0 },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/departments/:id (Admin & HR)
const updateDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    const { name, description, manager, location, isActive } = req.body;

    // Business rule: prevent deactivating a department with active employees
    if (isActive === false && department.isActive === true) {
      const activeCount = await Employee.countDocuments({
        department: department._id,
        status: { $in: ['Active', 'On Leave'] },
      });
      if (activeCount > 0) {
        return res.status(400).json({
          message: `Cannot deactivate department with ${activeCount} active employee(s). Reassign them first.`,
        });
      }
    }

    if (name !== undefined) department.name = name.trim();
    if (description !== undefined) department.description = description;
    if (manager !== undefined) department.manager = manager;
    if (location !== undefined) department.location = location;
    if (typeof isActive === 'boolean') department.isActive = isActive;

    await department.save();
    res.json({
      message: 'Department updated successfully',
      data: department,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/departments/:id (Admin & HR)
const deleteDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    // Business rule: prevent deleting a department that still has active employees
    const activeCount = await Employee.countDocuments({
      department: department._id,
      status: { $in: ['Active', 'On Leave'] },
    });

    if (activeCount > 0) {
      return res.status(400).json({
        message: `Cannot delete department. It still has ${activeCount} active employee(s).`,
      });
    }

    await department.deleteOne();
    res.json({ message: 'Department deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
