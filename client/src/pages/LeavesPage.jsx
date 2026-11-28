import { useState, useEffect, useCallback } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { leaveService, departmentService } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { formatDate } from '../utils/formatters';

export default function LeavesPage() {
  const { user } = useAuth();
  const isHrOrAdmin = user?.role === 'admin' || user?.role === 'hr';

  const [tab, setTab] = useState(isHrOrAdmin ? 'all' : 'my');
  const [myLeaves, setMyLeaves] = useState([]);
  const [leaveBalance, setLeaveBalance] = useState({ casual: 0, sick: 0, annual: 0 });
  const [allLeaves, setAllLeaves] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // HR Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  // Apply Leave Modal
  const [applyOpen, setApplyOpen] = useState(false);
  const [form, setForm] = useState({
    leaveType: 'Casual Leave',
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isHrOrAdmin) {
      departmentService
        .getAll()
        .then((res) => setDepartments(res.data.data))
        .catch(() => {});
    }
  }, [isHrOrAdmin]);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'my') {
        const res = await leaveService.getMy();
        setMyLeaves(res.data.data);
        setLeaveBalance(res.data.leaveBalance || { casual: 0, sick: 0, annual: 0 });
      } else {
        const res = await leaveService.getAll({
          status: statusFilter,
          leaveType: typeFilter,
          department: deptFilter,
          page,
          limit: 15,
        });
        setAllLeaves(res.data.data);
        setPagination({
          total: res.data.total,
          totalPages: res.data.totalPages,
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leave requests.');
    } finally {
      setLoading(false);
    }
  }, [tab, statusFilter, typeFilter, deptFilter, page]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const calcRequestedDays = () => {
    if (!form.startDate || !form.endDate) return 0;
    const s = new Date(form.startDate);
    const e = new Date(form.endDate);
    if (e < s) return 0;
    return Math.floor((e - s) / (1000 * 60 * 60 * 24)) + 1;
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!form.startDate || !form.endDate || !form.reason.trim()) {
      setError('Leave type, start date, end date, and reason are required.');
      return;
    }

    setSaving(true);
    try {
      const res = await leaveService.apply(form);
      setFeedback(res.data.message);
      setApplyOpen(false);
      setForm({ leaveType: 'Casual Leave', startDate: '', endDate: '', reason: '' });
      setTab('my');
      fetchLeaves();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit leave request.');
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (id, decision) => {
    const comment = window.prompt(`Enter ${decision} comment (optional):`, decision === 'approve' ? 'Approved' : 'Rejected');
    if (comment === null) return;
    setError('');
    setFeedback('');
    try {
      const res =
        decision === 'approve'
          ? await leaveService.approve(id, comment)
          : await leaveService.reject(id, comment);
      setFeedback(res.data.message);
      fetchLeaves();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${decision} leave request.`);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this leave request?')) return;
    setError('');
    setFeedback('');
    try {
      const res = await leaveService.cancel(id);
      setFeedback(res.data.message);
      fetchLeaves();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel leave request.');
    }
  };

  const activeList = tab === 'my' ? myLeaves : allLeaves;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Leave Management</h1>
          <p className="page-subtitle">
            {isHrOrAdmin ? 'Review employee leave requests and manage your own leaves' : 'Apply for leave and track approval status'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {user?.employeeDocId && (
            <button className="btn btn-primary" onClick={() => setApplyOpen(true)}>
              <Plus size={16} />
              <span>Apply for Leave</span>
            </button>
          )}
        </div>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {isHrOrAdmin && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            className={`btn ${tab === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('all')}
          >
            All Team Requests
          </button>
          {user?.employeeDocId && (
            <button
              className={`btn ${tab === 'my' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab('my')}
            >
              My Leave Requests
            </button>
          )}
        </div>
      )}

      {tab === 'my' && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', fontSize: 13 }}>
            <span><strong>Casual Leave Balance:</strong> {leaveBalance.casual} days</span>
            <span><strong>Sick Leave Balance:</strong> {leaveBalance.sick} days</span>
            <span><strong>Annual Leave Balance:</strong> {leaveBalance.annual} days</span>
          </div>
        </div>
      )}

      <div className="card">
        {tab === 'all' && (
          <div className="filters-bar">
            <select
              className="select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <select
              className="select"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Leave Types</option>
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Annual Leave">Annual Leave</option>
              <option value="Emergency Leave">Emergency Leave</option>
              <option value="Unpaid Leave">Unpaid Leave</option>
            </select>

            <select
              className="select"
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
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
          </div>
        )}

        {loading ? (
          <LoadingState message="Loading leave requests..." />
        ) : activeList.length === 0 ? (
          <EmptyState message="No leave requests found." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    {tab === 'all' && <th>Employee</th>}
                    <th>Leave Type</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Days</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {activeList.map((leave) => (
                    <tr key={leave._id}>
                      {tab === 'all' && (
                        <td>
                          <strong>{leave.employee?.employeeId}</strong> - {leave.employee?.firstName}{' '}
                          {leave.employee?.lastName}
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {leave.employee?.department?.name}
                          </div>
                        </td>
                      )}
                      <td>{leave.leaveType}</td>
                      <td>{formatDate(leave.startDate)}</td>
                      <td>{formatDate(leave.endDate)}</td>
                      <td>{leave.totalDays}</td>
                      <td style={{ maxWidth: 220 }}>
                        <div>{leave.reason}</div>
                        {leave.reviewComment && (
                          <small style={{ color: 'var(--text-muted)' }}>
                            Note: {leave.reviewComment}
                          </small>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={leave.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {tab === 'all' && leave.status === 'Pending' && (
                            <>
                              <button
                                className="btn btn-success btn-sm"
                                title="Approve"
                                onClick={() => handleReview(leave._id, 'approve')}
                              >
                                <Check size={13} />
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                title="Reject"
                                onClick={() => handleReview(leave._id, 'reject')}
                              >
                                <X size={13} />
                              </button>
                            </>
                          )}
                          {tab === 'my' && (leave.status === 'Pending' || leave.status === 'Approved') && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleCancel(leave._id)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {tab === 'all' && (
              <Pagination
                page={page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>

      {applyOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Apply for Leave</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setApplyOpen(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleApply}>
              <div className="form-group">
                <label>Leave Type *</label>
                <select
                  className="select"
                  value={form.leaveType}
                  onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                >
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Annual Leave">Annual Leave</option>
                  <option value="Emergency Leave">Emergency Leave</option>
                  <option value="Unpaid Leave">Unpaid Leave</option>
                </select>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label>Start Date *</label>
                  <input
                    type="date"
                    className="input"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>End Date *</label>
                  <input
                    type="date"
                    className="input"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  />
                </div>
              </div>
              {calcRequestedDays() > 0 && (
                <p style={{ fontSize: 13, marginBottom: 12, color: 'var(--primary)' }}>
                  Requested Leave: <strong>{calcRequestedDays()} day(s)</strong>
                </p>
              )}
              <div className="form-group">
                <label>Reason *</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Briefly explain your reason for leave..."
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Submitting...' : 'Submit Request'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setApplyOpen(false)}>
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
