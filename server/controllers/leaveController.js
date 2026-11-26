const mongoose = require('mongoose');
const LeaveRequest = require('../models/LeaveRequest');
const Employee = require('../models/Employee');

const normalizeDate = (d) => {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
};

const getBalanceKey = (leaveType) => {
  if (leaveType === 'Casual Leave') return 'casual';
  if (leaveType === 'Sick Leave') return 'sick';
  if (leaveType === 'Annual Leave') return 'annual';
  return null;
};

// POST /api/leaves
const applyLeave = async (req, res, next) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;

    if (!req.employee) {
      return res.status(400).json({ message: 'No employee profile is linked to your user account' });
    }

    if (!leaveType || !startDate || !endDate || !reason || !reason.trim()) {
      return res.status(400).json({ message: 'Leave type, start date, end date, and reason are required' });
    }

    const start = normalizeDate(startDate);
    const end = normalizeDate(endDate);
    const today = normalizeDate(new Date());

    if (end < start) {
      return res.status(400).json({ message: 'End date cannot be before start date' });
    }

    // Business rule: prevent applying for leave far in the past (allow today or future)
    if (start < today) {
      return res.status(400).json({ message: 'Cannot submit leave request for past dates' });
    }

    const diffTime = end.getTime() - start.getTime();
    const totalDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

    // Check leave balance for Casual/Sick/Annual leave
    const balanceKey = getBalanceKey(leaveType);
    if (balanceKey && req.employee.leaveBalance) {
      const available = req.employee.leaveBalance[balanceKey] ?? 0;
      if (totalDays > available) {
        return res.status(400).json({
          message: `Insufficient ${leaveType} balance. Available: ${available} day(s), Requested: ${totalDays} day(s).`,
        });
      }
    }

    // Business rule: detect overlapping leave requests (Pending or Approved)
    const overlapping = await LeaveRequest.findOne({
      employee: req.employee._id,
      status: { $in: ['Pending', 'Approved'] },
      startDate: { $lte: end },
      endDate: { $gte: start },
    });

    if (overlapping) {
      return res.status(400).json({
        message: 'You already have a pending or approved leave request overlapping with these dates.',
      });
    }

    const leave = await LeaveRequest.create({
      employee: req.employee._id,
      leaveType,
      startDate: start,
      endDate: end,
      totalDays,
      reason: reason.trim(),
      status: 'Pending',
    });

    const populated = await LeaveRequest.findById(leave._id).populate({
      path: 'employee',
      select: 'employeeId firstName lastName department',
      populate: { path: 'department', select: 'name' },
    });

    res.status(201).json({
      message: 'Leave request submitted successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/leaves/my
const getMyLeaves = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.json({ data: [], leaveBalance: { casual: 0, sick: 0, annual: 0 } });
    }

    const leaves = await LeaveRequest.find({ employee: req.employee._id })
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      data: leaves,
      leaveBalance: req.employee.leaveBalance,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/leaves (Admin & HR)
const getAllLeaves = async (req, res, next) => {
  try {
    const {
      employee = '',
      department = '',
      leaveType = '',
      status = '',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 15,
    } = req.query;

    const query = {};

    if (employee && mongoose.Types.ObjectId.isValid(employee)) {
      query.employee = employee;
    }

    if (department && mongoose.Types.ObjectId.isValid(department)) {
      const deptEmps = await Employee.find({ department }).select('_id');
      query.employee = { $in: deptEmps.map((e) => e._id) };
    }

    if (leaveType) query.leaveType = leaveType;
    if (status) query.status = status;

    if (startDate || endDate) {
      query.startDate = {};
      if (startDate) query.startDate.$gte = normalizeDate(startDate);
      if (endDate) query.startDate.$lte = normalizeDate(endDate);
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [leaves, total] = await Promise.all([
      LeaveRequest.find(query)
        .populate({
          path: 'employee',
          select: 'employeeId firstName lastName designation department',
          populate: { path: 'department', select: 'name' },
        })
        .populate('reviewedBy', 'name role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      LeaveRequest.countDocuments(query),
    ]);

    res.json({
      data: leaves,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/leaves/:id
const getLeaveById = async (req, res, next) => {
  try {
    const leave = await LeaveRequest.findById(req.params.id)
      .populate({
        path: 'employee',
        select: 'employeeId firstName lastName department',
        populate: { path: 'department', select: 'name' },
      })
      .populate('reviewedBy', 'name role');

    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    if (req.user.role === 'employee') {
      if (!req.employee || leave.employee._id.toString() !== req.employee._id.toString()) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    res.json({ data: leave });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/leaves/:id/approve (Admin & HR)
const approveLeave = async (req, res, next) => {
  try {
    const leave = await LeaveRequest.findById(req.params.id).populate('employee');
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    // Business rule: prevent an employee/HR from approving their own leave request
    if (req.employee && leave.employee._id.toString() === req.employee._id.toString()) {
      return res.status(403).json({ message: 'You cannot approve your own leave request' });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({ message: `Cannot approve a leave request that is already ${leave.status}` });
    }

    leave.status = 'Approved';
    leave.reviewedBy = req.user._id;
    leave.reviewComment = req.body.reviewComment || 'Approved';
    leave.reviewedAt = new Date();
    await leave.save();

    // Deduct from employee's leave balance
    const balanceKey = getBalanceKey(leave.leaveType);
    if (balanceKey && leave.employee) {
      const emp = await Employee.findById(leave.employee._id);
      if (emp && emp.leaveBalance) {
        emp.leaveBalance[balanceKey] = Math.max(0, (emp.leaveBalance[balanceKey] || 0) - leave.totalDays);
        await emp.save();
      }
    }

    const updated = await LeaveRequest.findById(leave._id)
      .populate({
        path: 'employee',
        select: 'employeeId firstName lastName department',
        populate: { path: 'department', select: 'name' },
      })
      .populate('reviewedBy', 'name role');

    res.json({
      message: 'Leave request approved',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/leaves/:id/reject (Admin & HR)
const rejectLeave = async (req, res, next) => {
  try {
    const leave = await LeaveRequest.findById(req.params.id).populate('employee');
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    if (req.employee && leave.employee._id.toString() === req.employee._id.toString()) {
      return res.status(403).json({ message: 'You cannot reject your own leave request' });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({ message: `Cannot reject a leave request that is already ${leave.status}` });
    }

    leave.status = 'Rejected';
    leave.reviewedBy = req.user._id;
    leave.reviewComment = req.body.reviewComment || 'Rejected';
    leave.reviewedAt = new Date();
    await leave.save();

    const updated = await LeaveRequest.findById(leave._id)
      .populate({
        path: 'employee',
        select: 'employeeId firstName lastName department',
        populate: { path: 'department', select: 'name' },
      })
      .populate('reviewedBy', 'name role');

    res.json({
      message: 'Leave request rejected',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/leaves/:id/cancel
const cancelLeave = async (req, res, next) => {
  try {
    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    // Only the owner (or admin) can cancel
    const isOwner = req.employee && leave.employee.toString() === req.employee._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only cancel your own leave requests' });
    }

    if (leave.status === 'Rejected' || leave.status === 'Cancelled') {
      return res.status(400).json({ message: `Leave request is already ${leave.status}` });
    }

    // Restore leave balance if it was previously approved
    if (leave.status === 'Approved') {
      const balanceKey = getBalanceKey(leave.leaveType);
      if (balanceKey) {
        const emp = await Employee.findById(leave.employee);
        if (emp && emp.leaveBalance) {
          emp.leaveBalance[balanceKey] = (emp.leaveBalance[balanceKey] || 0) + leave.totalDays;
          await emp.save();
        }
      }
    }

    leave.status = 'Cancelled';
    await leave.save();

    res.json({
      message: 'Leave request cancelled successfully',
      data: leave,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  getLeaveById,
  approveLeave,
  rejectLeave,
  cancelLeave,
};
