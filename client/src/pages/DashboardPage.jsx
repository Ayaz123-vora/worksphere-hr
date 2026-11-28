import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  Building2,
  CalendarCheck,
  CalendarOff,
  Clock,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { dashboardService, portalService } from '../services/api';
import StatCard from '../components/StatCard';
import SimpleBarChart from '../components/SimpleBarChart';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import { formatDate, formatWorkHours } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        let dashRes;
        if (user.role === 'admin') {
          dashRes = await dashboardService.getAdmin();
        } else if (user.role === 'hr') {
          dashRes = await dashboardService.getHr();
        } else {
          dashRes = await dashboardService.getEmployee();
        }
        setData(dashRes.data);

        const [annRes, holRes] = await Promise.all([
          portalService.getAnnouncements(),
          portalService.getHolidays(),
        ]);
        setAnnouncements(annRes.data.data.slice(0, 3));
        setHolidays(holRes.data.data.slice(0, 4));
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    if (user) fetchDashboard();
  }, [user]);

  if (loading) return <LoadingState message="Loading dashboard..." />;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return null;

  if (user.role === 'admin') {
    const { stats, charts } = data;
    const todayAttChart = [
      { name: 'Present', count: stats.todayAttendance.Present || 0 },
      { name: 'Work From Home', count: stats.todayAttendance['Work From Home'] || 0 },
      { name: 'Late', count: stats.todayAttendance.Late || 0 },
      { name: 'Half Day', count: stats.todayAttendance['Half Day'] || 0 },
      { name: 'Absent', count: stats.todayAttendance.Absent || 0 },
    ];

    return (
      <div>
        <div className="page-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p className="page-subtitle">Company-wide HR overview and live database statistics</p>
          </div>
          <Link to="/employees/new" className="btn btn-primary">
            + Add Employee
          </Link>
        </div>

        <div className="stats-grid">
          <StatCard title="Total Employees" value={stats.totalEmployees} icon={Users} />
          <StatCard title="Active Employees" value={stats.activeEmployees} icon={UserCheck} />
          <StatCard title="Inactive / Resigned" value={stats.inactiveEmployees} icon={UserX} />
          <StatCard title="Departments" value={stats.totalDepartments} icon={Building2} />
          <StatCard
            title="Today's Attendance"
            value={`${stats.attendanceRate}%`}
            subtitle={`${stats.todayAttendance.totalLogged} records today`}
            icon={CalendarCheck}
          />
          <StatCard title="Pending Leaves" value={stats.pendingLeaves} icon={CalendarOff} />
          <StatCard title="Currently On Leave" value={stats.onLeaveEmployees} icon={Clock} />
        </div>

        <div className="grid-2">
          <div className="card">
            <div className="card-title">Employees by Department</div>
            <SimpleBarChart items={charts.employeesByDepartment} />
          </div>

          <div className="card">
            <div className="card-title">Today's Attendance Breakdown</div>
            <SimpleBarChart items={todayAttChart} color="var(--success)" />
          </div>
        </div>

        <div className="grid-2">
          <div className="card">
            <div className="card-title">Leave Requests by Status</div>
            <SimpleBarChart items={charts.leaveByStatus} color="var(--warning)" />
          </div>

          <div className="card">
            <div className="card-title">
              <span>Latest Announcements</span>
              <Link to="/announcements" style={{ fontSize: 12 }}>
                View all
              </Link>
            </div>
            {announcements.length === 0 ? (
              <p className="page-subtitle">No announcements posted yet.</p>
            ) : (
              announcements.map((a) => (
                <div key={a._id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <strong>{a.title}</strong>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {a.content.slice(0, 90)}...
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (user.role === 'hr') {
    const { stats, employeesByDepartment, recentEmployees, recentPendingLeaves } = data;
    return (
      <div>
        <div className="page-header">
          <div>
            <h1>HR Manager Dashboard</h1>
            <p className="page-subtitle">Workforce attendance, pending leave approvals, and recent hires</p>
          </div>
          <Link to="/attendance" className="btn btn-primary">
            Record Attendance
          </Link>
        </div>

        <div className="stats-grid">
          <StatCard title="Total Employees" value={stats.totalEmployees} icon={Users} />
          <StatCard title="Today's Logged" value={stats.todayAttendance.totalLogged} icon={CalendarCheck} />
          <StatCard title="Late Today" value={stats.lateCount} icon={Clock} />
          <StatCard title="Absent Today" value={stats.absentCount} icon={UserX} />
          <StatCard title="Pending Leaves" value={stats.pendingLeaves} icon={CalendarOff} />
        </div>

        <div className="grid-2">
          <div className="card">
            <div className="card-title">Employees by Department</div>
            <SimpleBarChart items={employeesByDepartment} />
          </div>

          <div className="card">
            <div className="card-title">
              <span>Pending Leave Requests</span>
              <Link to="/leaves" style={{ fontSize: 12 }}>
                Manage all
              </Link>
            </div>
            {recentPendingLeaves.length === 0 ? (
              <p className="page-subtitle">No pending leave requests.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Type</th>
                      <th>Days</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPendingLeaves.map((l) => (
                      <tr key={l._id}>
                        <td>
                          {l.employee?.firstName} {l.employee?.lastName}
                        </td>
                        <td>{l.leaveType}</td>
                        <td>{l.totalDays}</td>
                        <td>
                          <StatusBadge status={l.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>Recent Employee Records</span>
            <Link to="/employees" style={{ fontSize: 12 }}>
              View directory
            </Link>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentEmployees.map((emp) => (
                  <tr key={emp._id}>
                    <td>{emp.employeeId}</td>
                    <td>
                      <Link to={`/employees/${emp._id}`}>
                        {emp.firstName} {emp.lastName}
                      </Link>
                    </td>
                    <td>{emp.department?.name || '-'}</td>
                    <td>{emp.designation}</td>
                    <td>
                      <StatusBadge status={emp.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Employee Dashboard
  const { employee, attendanceSummary, recentAttendance, leaveStats } = data;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome, {employee.firstName} {employee.lastName}</h1>
          <p className="page-subtitle">
            {employee.employeeId} • {employee.designation} • {employee.department?.name}
          </p>
        </div>
        <Link to="/leaves" className="btn btn-primary">
          Apply for Leave
        </Link>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Department"
          value={employee.department?.name || '-'}
          subtitle={`Joined ${formatDate(employee.joiningDate)}`}
          icon={Briefcase}
        />
        <StatCard title="Days Present" value={attendanceSummary.Present} icon={CalendarCheck} />
        <StatCard title="Pending Leaves" value={leaveStats.pending} icon={CalendarOff} />
        <StatCard
          title="Leave Balance"
          value={`${(leaveStats.balance?.casual || 0) + (leaveStats.balance?.sick || 0) + (leaveStats.balance?.annual || 0)} days`}
          subtitle={`C:${leaveStats.balance?.casual || 0} S:${leaveStats.balance?.sick || 0} A:${leaveStats.balance?.annual || 0}`}
          icon={Clock}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Recent Attendance</span>
            <Link to="/my-attendance" style={{ fontSize: 12 }}>
              View full history
            </Link>
          </div>
          {recentAttendance.length === 0 ? (
            <p className="page-subtitle">No attendance records yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Status</th>
                    <th>Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAttendance.map((att) => (
                    <tr key={att._id}>
                      <td>{formatDate(att.date)}</td>
                      <td>{att.checkIn || '-'}</td>
                      <td>{att.checkOut || '-'}</td>
                      <td>
                        <StatusBadge status={att.status} />
                      </td>
                      <td>{formatWorkHours(att.workHours)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span>Upcoming Holidays & Notices</span>
            <Link to="/announcements" style={{ fontSize: 12 }}>
              View all
            </Link>
          </div>
          {holidays.map((h) => (
            <div
              key={h._id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '7px 0',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <span>{h.name}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{formatDate(h.date)}</span>
            </div>
          ))}
          {announcements[0] && (
            <div style={{ marginTop: 14 }}>
              <strong style={{ fontSize: 13 }}>Notice: {announcements[0].title}</strong>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                {announcements[0].content}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
