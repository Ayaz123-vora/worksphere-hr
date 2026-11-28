import { useState, useEffect } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { portalService } from '../services/api';
import LoadingState from '../components/LoadingState';
import StatusBadge from '../components/StatusBadge';
import { formatDate } from '../utils/formatters';

export default function PortalExtrasPage() {
  const { user } = useAuth();
  const isHrOrAdmin = user?.role === 'admin' || user?.role === 'hr';

  const [holidays, setHolidays] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [holidayForm, setHolidayForm] = useState({ name: '', date: '', type: 'Public', description: '' });
  const [annForm, setAnnForm] = useState({ title: '', content: '', category: 'General' });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [hRes, aRes] = await Promise.all([
        portalService.getHolidays(),
        portalService.getAnnouncements(),
      ]);
      setHolidays(hRes.data.data);
      setAnnouncements(aRes.data.data);
    } catch {
      setError('Failed to load holidays and announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addHoliday = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await portalService.createHoliday(holidayForm);
      setHolidayForm({ name: '', date: '', type: 'Public', description: '' });
      setFeedback('Holiday added.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add holiday.');
    }
  };

  const addAnnouncement = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await portalService.createAnnouncement(annForm);
      setAnnForm({ title: '', content: '', category: 'General' });
      setFeedback('Announcement posted.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post announcement.');
    }
  };

  if (loading) return <LoadingState message="Loading company notices and holidays..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Holidays & Announcements</h1>
          <p className="page-subtitle">Company-wide holiday calendar and HR announcements</p>
        </div>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Holiday Calendar</div>
          {isHrOrAdmin && (
            <form onSubmit={addHoliday} style={{ marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
              <div className="form-grid">
                <input
                  className="input"
                  placeholder="Holiday Name"
                  value={holidayForm.name}
                  onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
                  required
                />
                <input
                  type="date"
                  className="input"
                  value={holidayForm.date}
                  onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <select
                  className="select"
                  value={holidayForm.type}
                  onChange={(e) => setHolidayForm({ ...holidayForm, type: e.target.value })}
                >
                  <option value="Public">Public</option>
                  <option value="Company">Company</option>
                  <option value="Optional">Optional</option>
                </select>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={14} /> Add Holiday
                </button>
              </div>
            </form>
          )}

          {holidays.map((h) => (
            <div
              key={h._id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 0',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div>
                <strong>{h.name}</strong>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {formatDate(h.date)} • {h.type}
                </div>
              </div>
              {isHrOrAdmin && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    await portalService.deleteHoliday(h._id);
                    loadData();
                  }}
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-title">Company Announcements</div>
          {isHrOrAdmin && (
            <form onSubmit={addAnnouncement} style={{ marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
              <div className="form-group">
                <input
                  className="input"
                  placeholder="Announcement Title"
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Announcement details..."
                  value={annForm.content}
                  onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  className="select"
                  value={annForm.category}
                  onChange={(e) => setAnnForm({ ...annForm, category: e.target.value })}
                >
                  <option value="General">General</option>
                  <option value="HR Policy">HR Policy</option>
                  <option value="Event">Event</option>
                  <option value="Urgent">Urgent</option>
                </select>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={14} /> Post Notice
                </button>
              </div>
            </form>
          )}

          {announcements.map((a) => (
            <div key={a._id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{a.title}</strong>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <StatusBadge status={a.category} />
                  {isHrOrAdmin && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        await portalService.deleteAnnouncement(a._id);
                        loadData();
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
              <p style={{ fontSize: 13, marginTop: 4 }}>{a.content}</p>
              <small style={{ color: 'var(--text-muted)' }}>
                Posted by {a.postedBy?.name || 'HR'} on {formatDate(a.createdAt)}
              </small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
