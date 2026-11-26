const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

const normalizeDate = (dateInput) => {
  const d = new Date(dateInput);
  d.setHours(0, 0, 0, 0);
  return d;
};

const calculateWorkHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  if (Number.isNaN(inH) || Number.isNaN(inM) || Number.isNaN(outH) || Number.isNaN(outM)) {
    return 0;
  }
  const inMins = inH * 60 + inM;
  const outMins = outH * 60 + outM;
  if (outMins <= inMins) return -1;
  return Number(((outMins - inMins) / 60).toFixed(2));
};

// GET /api/attendance
const getAttendance = async (req, res, next) => {
  try {
    const {
      date = '',
      employee = '',
      department = '',
      status = '',
      page = 1,
      limit = 15,
    } = req.query;

    const query = {};

    // Employees can only view their own attendance
    if (req.user.role === 'employee') {
      if (!req.employee) {
        return res.json({
          data: [],
          page: 1,
          limit: 15,
          total: 0,
          totalPages: 0,
          stats: { Present: 0, Absent: 0, Late: 0, 'Half Day': 0, 'Work From Home': 0 },
        });
      }
      query.employee = req.employee._id;
    } else {
      if (employee && mongoose.Types.ObjectId.isValid(employee)) {
        query.employee = new mongoose.Types.ObjectId(employee);
      }
      if (department && mongoose.Types.ObjectId.isValid(department)) {
        const deptEmployees = await Employee.find({ department }).select('_id');
        const empIds = deptEmployees.map((e) => e._id);
        query.employee = query.employee
          ? query.employee
          : { $in: empIds };
      }
    }

    if (date) {
      const start = normalizeDate(date);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      query.date = { $gte: start, $lt: end };
    }

    if (status) {
      query.status = status;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    // Aggregate status totals for current filter (ignoring status filter itself for overview)
    const statsMatch = { ...query };
    delete statsMatch.status;

    const [records, total, statusAgg] = await Promise.all([
      Attendance.find(query)
        .populate({
          path: 'employee',
          select: 'employeeId firstName lastName designation department status',
          populate: { path: 'department', select: 'name' },
        })
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Attendance.countDocuments(query),
      Attendance.aggregate([
        { $match: statsMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const stats = {
      Present: 0,
      Absent: 0,
      Late: 0,
      'Half Day': 0,
      'Work From Home': 0,
    };
    statusAgg.forEach((item) => {
      stats[item._id] = item.count;
    });

    res.json({
      data: records,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      stats,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/attendance/:id
const getAttendanceById = async (req, res, next) => {
  try {
    const record = await Attendance.findById(req.params.id).populate({
      path: 'employee',
      select: 'employeeId firstName lastName designation department',
      populate: { path: 'department', select: 'name' },
    });

    if (!record) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    if (req.user.role === 'employee') {
      if (!req.employee || record.employee._id.toString() !== req.employee._id.toString()) {
        return res.status(403).json({ message: 'Access denied. You can only view your own attendance.' });
      }
    }

    res.json({ data: record });
  } catch (error) {
    next(error);
  }
};

// POST /api/attendance (Admin & HR)
const createAttendance = async (req, res, next) => {
  try {
    const { employee, date, checkIn, checkOut, status, remarks } = req.body;

    if (!employee || !date || !status) {
      return res.status(400).json({ message: 'Employee, date, and status are required' });
    }

    const empDoc = await Employee.findById(employee);
    if (!empDoc) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Business rule: Inactive or Resigned employees should not receive normal attendance records
    if (empDoc.status === 'Inactive' || empDoc.status === 'Resigned') {
      return res.status(400).json({
        message: `Cannot record attendance for ${empDoc.firstName} ${empDoc.lastName} because their status is ${empDoc.status}.`,
      });
    }

    const normalizedDate = normalizeDate(date);

    // Prevent duplicate attendance for the same employee and date
    const existing = await Attendance.findOne({ employee, date: normalizedDate });
    if (existing) {
      return res.status(400).json({
        message: `Attendance record already exists for ${empDoc.firstName} ${empDoc.lastName} on this date.`,
      });
    }

    let workHours = 0;
    if (checkIn && checkOut) {
      workHours = calculateWorkHours(checkIn, checkOut);
      if (workHours < 0) {
        return res.status(400).json({ message: 'Check-out time cannot be before check-in time' });
      }
    }

    const record = await Attendance.create({
      employee,
      date: normalizedDate,
      checkIn: status === 'Absent' ? '' : checkIn || '',
      checkOut: status === 'Absent' ? '' : checkOut || '',
      status,
      workHours: status === 'Absent' ? 0 : workHours,
      remarks: remarks || '',
    });

    const populated = await Attendance.findById(record._id).populate({
      path: 'employee',
      select: 'employeeId firstName lastName designation department',
      populate: { path: 'department', select: 'name' },
    });

    res.status(201).json({
      message: 'Attendance recorded successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/attendance/:id (Admin & HR)
const updateAttendance = async (req, res, next) => {
  try {
    const record = await Attendance.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    const { checkIn, checkOut, status, remarks } = req.body;

    const newCheckIn = checkIn !== undefined ? checkIn : record.checkIn;
    const newCheckOut = checkOut !== undefined ? checkOut : record.checkOut;
    const newStatus = status !== undefined ? status : record.status;

    let workHours = record.workHours;
    if (newStatus === 'Absent') {
      workHours = 0;
    } else if (newCheckIn && newCheckOut) {
      workHours = calculateWorkHours(newCheckIn, newCheckOut);
      if (workHours < 0) {
        return res.status(400).json({ message: 'Check-out time cannot be before check-in time' });
      }
    } else {
      workHours = 0;
    }

    record.checkIn = newStatus === 'Absent' ? '' : newCheckIn;
    record.checkOut = newStatus === 'Absent' ? '' : newCheckOut;
    record.status = newStatus;
    record.workHours = workHours;
    if (remarks !== undefined) record.remarks = remarks;

    await record.save();

    const populated = await Attendance.findById(record._id).populate({
      path: 'employee',
      select: 'employeeId firstName lastName designation department',
      populate: { path: 'department', select: 'name' },
    });

    res.json({
      message: 'Attendance updated successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/attendance/export (Admin & HR - CSV export feature)
const exportAttendance = async (req, res, next) => {
  try {
    const { date = '', status = '' } = req.query;
    const query = {};
    if (date) {
      const start = normalizeDate(date);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      query.date = { $gte: start, $lt: end };
    }
    if (status) query.status = status;

    const records = await Attendance.find(query)
      .populate({
        path: 'employee',
        select: 'employeeId firstName lastName department',
        populate: { path: 'department', select: 'name' },
      })
      .sort({ date: -1 })
      .limit(500);

    const header = 'Employee ID,Name,Department,Date,Check In,Check Out,Status,Work Hours,Remarks\n';
    const rows = records
      .map((r) => {
        const empId = r.employee?.employeeId || '';
        const name = r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : '';
        const dept = r.employee?.department?.name || '';
        const dateStr = new Date(r.date).toISOString().split('T')[0];
        const remarks = (r.remarks || '').replace(/"/g, '""');
        return `"${empId}","${name}","${dept}","${dateStr}","${r.checkIn || ''}","${r.checkOut || ''}","${r.status}","${r.workHours}","${remarks}"`;
      })
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance-report.csv"');
    res.send(header + rows);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAttendance,
  getAttendanceById,
  createAttendance,
  updateAttendance,
  exportAttendance,
};
