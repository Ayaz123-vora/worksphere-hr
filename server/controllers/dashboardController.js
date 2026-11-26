const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const LeaveRequest = require('../models/LeaveRequest');

const getTodayRange = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
};

// GET /api/dashboard/admin
const getAdminDashboard = async (req, res, next) => {
  try {
    const { start, end } = getTodayRange();

    const [
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      onLeaveEmployees,
      totalDepartments,
      pendingLeaves,
      todayAttendanceAgg,
      deptAgg,
      employmentTypeAgg,
      leaveStatusAgg,
    ] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ status: 'Active' }),
      Employee.countDocuments({ status: { $in: ['Inactive', 'Resigned'] } }),
      Employee.countDocuments({ status: 'On Leave' }),
      Department.countDocuments({ isActive: true }),
      LeaveRequest.countDocuments({ status: 'Pending' }),
      Attendance.aggregate([
        { $match: { date: { $gte: start, $lt: end } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Employee.aggregate([
        {
          $lookup: {
            from: 'departments',
            localField: 'department',
            foreignField: '_id',
            as: 'dept',
          },
        },
        { $unwind: '$dept' },
        {
          $group: {
            _id: '$dept.name',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),
      Employee.aggregate([
        { $group: { _id: '$employmentType', count: { $sum: 1 } } },
      ]),
      LeaveRequest.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const todayAttendance = {
      Present: 0,
      Absent: 0,
      Late: 0,
      'Half Day': 0,
      'Work From Home': 0,
      totalLogged: 0,
    };
    todayAttendanceAgg.forEach((item) => {
      todayAttendance[item._id] = item.count;
      todayAttendance.totalLogged += item.count;
    });

    const presentEquivalent =
      todayAttendance.Present +
      todayAttendance.Late +
      todayAttendance['Half Day'] +
      todayAttendance['Work From Home'];
    const attendanceRate =
      activeEmployees > 0 ? Math.round((presentEquivalent / activeEmployees) * 100) : 0;

    res.json({
      stats: {
        totalEmployees,
        activeEmployees,
        inactiveEmployees,
        onLeaveEmployees,
        totalDepartments,
        pendingLeaves,
        attendanceRate,
        todayAttendance,
      },
      charts: {
        employeesByDepartment: deptAgg.map((d) => ({ name: d._id, count: d.count })),
        employeesByType: employmentTypeAgg.map((t) => ({ name: t._id, count: t.count })),
        leaveByStatus: leaveStatusAgg.map((l) => ({ name: l._id, count: l.count })),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/hr
const getHrDashboard = async (req, res, next) => {
  try {
    const { start, end } = getTodayRange();

    const [
      totalEmployees,
      pendingLeaves,
      todayAttendanceAgg,
      deptAgg,
      recentEmployees,
      recentPendingLeaves,
    ] = await Promise.all([
      Employee.countDocuments(),
      LeaveRequest.countDocuments({ status: 'Pending' }),
      Attendance.aggregate([
        { $match: { date: { $gte: start, $lt: end } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Employee.aggregate([
        {
          $lookup: {
            from: 'departments',
            localField: 'department',
            foreignField: '_id',
            as: 'dept',
          },
        },
        { $unwind: '$dept' },
        { $group: { _id: '$dept.name', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Employee.find()
        .populate('department', 'name')
        .sort({ createdAt: -1 })
        .limit(6),
      LeaveRequest.find({ status: 'Pending' })
        .populate({
          path: 'employee',
          select: 'employeeId firstName lastName department',
          populate: { path: 'department', select: 'name' },
        })
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const todayAttendance = {
      Present: 0,
      Absent: 0,
      Late: 0,
      'Half Day': 0,
      'Work From Home': 0,
      totalLogged: 0,
    };
    todayAttendanceAgg.forEach((item) => {
      todayAttendance[item._id] = item.count;
      todayAttendance.totalLogged += item.count;
    });

    res.json({
      stats: {
        totalEmployees,
        pendingLeaves,
        todayAttendance,
        lateCount: todayAttendance.Late,
        absentCount: todayAttendance.Absent,
      },
      employeesByDepartment: deptAgg.map((d) => ({ name: d._id, count: d.count })),
      recentEmployees,
      recentPendingLeaves,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/employee
const getEmployeeDashboard = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.status(404).json({ message: 'Employee profile not found for this user' });
    }

    const empId = req.employee._id;

    const [
      attendanceAgg,
      recentAttendance,
      pendingLeavesCount,
      approvedLeavesCount,
      recentLeaves,
    ] = await Promise.all([
      Attendance.aggregate([
        { $match: { employee: empId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Attendance.find({ employee: empId }).sort({ date: -1 }).limit(7),
      LeaveRequest.countDocuments({ employee: empId, status: 'Pending' }),
      LeaveRequest.countDocuments({ employee: empId, status: 'Approved' }),
      LeaveRequest.find({ employee: empId }).sort({ createdAt: -1 }).limit(5),
    ]);

    const attendanceSummary = {
      Present: 0,
      Absent: 0,
      Late: 0,
      'Half Day': 0,
      'Work From Home': 0,
    };
    attendanceAgg.forEach((item) => {
      attendanceSummary[item._id] = item.count;
    });

    res.json({
      employee: req.employee,
      attendanceSummary,
      recentAttendance,
      leaveStats: {
        pending: pendingLeavesCount,
        approved: approvedLeavesCount,
        balance: req.employee.leaveBalance,
      },
      recentLeaves,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboard,
  getHrDashboard,
  getEmployeeDashboard,
};
