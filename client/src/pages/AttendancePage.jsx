import { useState, useEffect, useCallback } from 'react';
import { Plus, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { attendanceService, employeeService, departmentService } from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { formatDate, formatWorkHours } from '../utils/formatters';

export default function AttendancePage() {
  const { user } = useAuth();
  const isHrOrAdmin = user?.role === 'admin' || user?.role === 'hr';

  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({ Present: 0, Absent: 0, Late: 0, 'Half Day': 0, 'Work From Home': 0 });
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Filters
  const [dateFilter, setDateFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  // Add Attendance Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    employee: '',
    date: new Date().toISOString().split('T')[0],
    checkIn: '09:30',
    checkOut: '18:15',
    status: 'Present',
    remarks: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isHrOrAdmin) {
      employeeService
        .getAll({ limit: 100 })
        .then((res) => setEmployees(res.data.data))
        .catch(() => {});
      departmentService
        .getAll()
        .then((res) => setDepartments(res.data.data))
        .catch(() => {});
    }
  }, [isHrOrAdmin]);

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await attendanceService.getAll({
        date: dateFilter,
        employee: employeeFilter,
        department: departmentFilter,
        status: statusFilter,
        page,
        limit: 15,
      });
      setRecords(res.data.data);
      setStats(res.data.stats);
      setPagination({
        total: res.data.total,
        totalPages: res.data.totalPages,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance records.');
    } finally {
      setLoading(false);
    }
  }, [dateFilter, employeeFilter, departmentFilter, statusFilter, page]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!form.employee || !form.date || !form.status) {
      setError('Please select employee, date, and status.');
      return;
    }

    setSaving(true);
    try {
      const res = await attendanceService.create(form);
      setFeedback(res.data.message);
      setModalOpen(false);
      fetchAttendance();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record attendance.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await attendanceService.exportCsv({ date: dateFilter, status: statusFilter });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'attendance-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setError('Failed to export attendance CSV.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{isHrOrAdmin ? 'Attendance Management' : 'My Attendance'}</h1>
          <p className="page-subtitle">
            {isHrOrAdmin
              ? 'Record daily attendance, track work hours, and review team presence'
              : 'View your personal attendance history and logged work hours'}
          </p>
        </div>
        {isHrOrAdmin && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={handleExport}>
              <Download size={15} />
              <span>Export CSV</span>
            </button>
            <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
              <Plus size={16} />
              <span>Record Attendance</span>
            </button>
          </div>
        )}
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <StatCard title="Present" value={stats.Present || 0} />
        <StatCard title="Work From Home" value={stats['Work From Home'] || 0} />
        <StatCard title="Late" value={stats.Late || 0} />
        <StatCard title="Half Day" value={stats['Half Day'] || 0} />
        <StatCard title="Absent" value={stats.Absent || 0} />
      </div>

      <div className="card">
        <div className="filters-bar">
          <input
            type="date"
            className="input"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
          />

          {isHrOrAdmin && (
            <>
              <select
                className="select"
                value={employeeFilter}
                onChange={(e) => {
                  setEmployeeFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Employees</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.employeeId} - {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>

              <select
                className="select"
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </>
          )}

          <select
            className="select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="Present">Present</option>
            <option value="Work From Home">Work From Home</option>
            <option value="Late">Late</option>
            <option value="Half Day">Half Day</option>
            <option value="Absent">Absent</option>
          </select>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setDateFilter('');
              setEmployeeFilter('');
              setDepartmentFilter('');
              setStatusFilter('');
              setPage(1);
            }}
          >
            Reset
          </button>
        </div>

        {loading ? (
          <LoadingState message="Loading attendance records..." />
        ) : records.length === 0 ? (
          <EmptyState message="No attendance records found for the selected filters." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    {isHrOrAdmin && <th>Employee</th>}
                    {isHrOrAdmin && <th>Department</th>}
                    <th>Date</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Status</th>
                    <th>Work Hours</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => (
                    <tr key={rec._id}>
                      {isHrOrAdmin && (
                        <td>
                          <strong>{rec.employee?.employeeId}</strong> - {rec.employee?.firstName}{' '}
                          {rec.employee?.lastName}
                        </td>
                      )}
                      {isHrOrAdmin && <td>{rec.employee?.department?.name || '-'}</td>}
                      <td>{formatDate(rec.date)}</td>
                      <td>{rec.checkIn || '-'}</td>
                      <td>{rec.checkOut || '-'}</td>
                      <td>
                        <StatusBadge status={rec.status} />
                      </td>
                      <td>{formatWorkHours(rec.workHours)}</td>
                      <td>{rec.remarks || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Record Attendance</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Employee *</label>
                <select
                  className="select"
                  value={form.employee}
                  onChange={(e) => setForm({ ...form, employee: e.target.value })}
                >
                  <option value="">Select Employee</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.employeeId} - {emp.firstName} {emp.lastName} ({emp.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label>Date *</label>
                  <input
                    type="date"
                    className="input"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Status *</label>
                  <select
                    className="select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="Present">Present</option>
                    <option value="Work From Home">Work From Home</option>
                    <option value="Late">Late</option>
                    <option value="Half Day">Half Day</option>
                    <option value="Absent">Absent</option>
                  </select>
                </div>
              </div>
              {form.status !== 'Absent' && (
                <div className="form-grid">
                  <div className="form-group">
                    <label>Check In</label>
                    <input
                      type="time"
                      className="input"
                      value={form.checkIn}
                      onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Check Out</label>
                    <input
                      type="time"
                      className="input"
                      value={form.checkOut}
                      onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
                    />
                  </div>
                </div>
              )}
              <div className="form-group">
                <label>Remarks</label>
                <input
                  className="input"
                  value={form.remarks}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  placeholder="Optional remarks"
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Attendance'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
