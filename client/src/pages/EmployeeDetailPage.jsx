import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit } from 'lucide-react';
import { employeeService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import { formatDate, formatCurrency, formatWorkHours } from '../utils/formatters';

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    employeeService
      .getById(id)
      .then((res) => setDetail(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load employee profile.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState message="Loading employee profile..." />;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!detail) return null;

  const { data: emp, attendanceSummary, recentAttendance, leaveSummary } = detail;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>
            {emp.firstName} {emp.lastName} ({emp.employeeId})
          </h1>
          <p className="page-subtitle">
            {emp.designation} • {emp.department?.name} • Tenure: {emp.tenure}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {(user?.role === 'admin' || user?.role === 'hr') && (
            <>
              <Link to={`/employees/${emp._id}/edit`} className="btn btn-primary">
                <Edit size={15} />
                <span>Edit</span>
              </Link>
              <Link to="/employees" className="btn btn-secondary">
                <ArrowLeft size={15} />
                <span>Back</span>
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Personal & Contact Information</span>
            <StatusBadge status={emp.status} />
          </div>
          <div style={{ display: 'grid', gap: 8, fontSize: 13 }}>
            <div><strong>Email:</strong> {emp.email}</div>
            <div><strong>Phone:</strong> {emp.phone}</div>
            <div><strong>Date of Birth:</strong> {formatDate(emp.dateOfBirth)}</div>
            <div><strong>Gender:</strong> {emp.gender}</div>
            <div>
              <strong>Address:</strong>{' '}
              {[emp.address, emp.city, emp.state, emp.postalCode].filter(Boolean).join(', ') || '-'}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Employment Details</div>
          <div style={{ display: 'grid', gap: 8, fontSize: 13 }}>
            <div><strong>Department:</strong> {emp.department?.name || '-'} ({emp.department?.location})</div>
            <div><strong>Designation:</strong> {emp.designation}</div>
            <div><strong>Employment Type:</strong> {emp.employmentType}</div>
            <div><strong>Joining Date:</strong> {formatDate(emp.joiningDate)}</div>
            <div><strong>Tenure:</strong> {emp.tenure}</div>
            <div><strong>Reporting Manager:</strong> {emp.manager || '-'}</div>
            <div><strong>Monthly Salary:</strong> {formatCurrency(emp.salary)}</div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Attendance Summary</div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 14 }}>
            <div>Total: <strong>{attendanceSummary.totalRecords}</strong></div>
            <div>Present: <strong>{attendanceSummary.present}</strong></div>
            <div>WFH: <strong>{attendanceSummary.wfh}</strong></div>
            <div>Late: <strong>{attendanceSummary.late}</strong></div>
            <div>Absent: <strong>{attendanceSummary.absent}</strong></div>
          </div>
          {recentAttendance.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAttendance.slice(0, 5).map((r) => (
                    <tr key={r._id}>
                      <td>{formatDate(r.date)}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td>{formatWorkHours(r.workHours)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">Leave Summary & Balances</div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 14 }}>
            <div>Total Requests: <strong>{leaveSummary.total}</strong></div>
            <div>Pending: <strong>{leaveSummary.pending}</strong></div>
            <div>Approved: <strong>{leaveSummary.approved}</strong></div>
            <div>Rejected: <strong>{leaveSummary.rejected}</strong></div>
          </div>
          <div style={{ background: '#f8fafc', padding: 12, borderRadius: 6, fontSize: 13 }}>
            <strong>Remaining Leave Balance:</strong>
            <div style={{ display: 'flex', gap: 16, marginTop: 6 }}>
              <span>Casual: <strong>{emp.leaveBalance?.casual ?? 0}</strong></span>
              <span>Sick: <strong>{emp.leaveBalance?.sick ?? 0}</strong></span>
              <span>Annual: <strong>{emp.leaveBalance?.annual ?? 0}</strong></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
