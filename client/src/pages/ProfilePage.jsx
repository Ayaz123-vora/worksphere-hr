import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { employeeService, authService } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import { formatDate, formatCurrency } from '../utils/formatters';

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    if (!user?.employeeDocId) {
      setLoading(false);
      return;
    }
    employeeService
      .getById(user.employeeDocId)
      .then((res) => setProfile(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load profile.'))
      .finally(() => setLoading(false));
  }, [user]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await authService.changePassword(pwForm);
      setFeedback(res.data.message);
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password.');
    }
  };

  if (loading) return <LoadingState message="Loading your profile..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p className="page-subtitle">Your personal and employment details at WorkSphere</p>
        </div>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {profile ? (
        <div className="grid-2">
          <div className="card">
            <div className="card-title">
              <span>{profile.firstName} {profile.lastName} ({profile.employeeId})</span>
              <StatusBadge status={profile.status} />
            </div>
            <div style={{ display: 'grid', gap: 8, fontSize: 13 }}>
              <div><strong>Email:</strong> {profile.email}</div>
              <div><strong>Phone:</strong> {profile.phone}</div>
              <div><strong>Department:</strong> {profile.department?.name}</div>
              <div><strong>Designation:</strong> {profile.designation}</div>
              <div><strong>Employment Type:</strong> {profile.employmentType}</div>
              <div><strong>Joining Date:</strong> {formatDate(profile.joiningDate)} ({profile.tenure})</div>
              <div><strong>Manager:</strong> {profile.manager || '-'}</div>
              <div><strong>Monthly Salary:</strong> {formatCurrency(profile.salary)}</div>
              <div>
                <strong>Address:</strong>{' '}
                {[profile.address, profile.city, profile.state, profile.postalCode].filter(Boolean).join(', ') || '-'}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Change Password</div>
            <form onSubmit={handlePasswordChange}>
              <div className="form-group">
                <label>Current Password</label>
                <input
                  type="password"
                  className="input"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input
                  type="password"
                  className="input"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Update Password
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="card">
          <p>No employee profile is linked to this account ({user?.email}).</p>
        </div>
      )}
    </div>
  );
}
