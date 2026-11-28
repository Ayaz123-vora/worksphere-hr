import { useState, useEffect } from 'react';
import { Plus, Edit, Power, Trash2 } from 'lucide-react';
import { departmentService } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', manager: '', location: '' });
  const [saving, setSaving] = useState(false);

  const loadDepartments = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await departmentService.getAll();
      setDepartments(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load departments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const openCreateModal = () => {
    setEditingDept(null);
    setForm({ name: '', description: '', manager: '', location: '' });
    setModalOpen(true);
  };

  const openEditModal = (dept) => {
    setEditingDept(dept);
    setForm({
      name: dept.name || '',
      description: dept.description || '',
      manager: dept.manager || '',
      location: dept.location || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!form.name.trim()) {
      setError('Department name is required.');
      return;
    }

    setSaving(true);
    try {
      if (editingDept) {
        await departmentService.update(editingDept._id, form);
        setFeedback('Department updated successfully.');
      } else {
        await departmentService.create(form);
        setFeedback('Department created successfully.');
      }
      setModalOpen(false);
      loadDepartments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save department.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (dept) => {
    setError('');
    setFeedback('');
    try {
      await departmentService.update(dept._id, { isActive: !dept.isActive });
      setFeedback(`Department ${dept.isActive ? 'deactivated' : 'activated'}.`);
      loadDepartments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update department status.');
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"?`)) return;
    setError('');
    setFeedback('');
    try {
      await departmentService.remove(dept._id);
      setFeedback('Department deleted.');
      loadDepartments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete department.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Departments</h1>
          <p className="page-subtitle">Manage company departments, managers, and headcounts</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          <span>Add Department</span>
        </button>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingState message="Loading departments..." />
      ) : departments.length === 0 ? (
        <EmptyState message="No departments found." />
      ) : (
        <div className="grid-2">
          {departments.map((dept) => (
            <div className="card" key={dept._id}>
              <div className="card-title">
                <span>{dept.name}</span>
                <StatusBadge status={dept.isActive ? 'Active' : 'Inactive'} />
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 12 }}>
                {dept.description || 'No description provided.'}
              </p>
              <div style={{ display: 'grid', gap: 5, fontSize: 13, marginBottom: 14 }}>
                <div><strong>Employees:</strong> {dept.employeeCount} ({dept.activeEmployeeCount} active)</div>
                <div><strong>Manager:</strong> {dept.manager || 'TBD'}</div>
                <div><strong>Location:</strong> {dept.location || 'Headquarters'}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(dept)}>
                  <Edit size={13} />
                  <span>Edit</span>
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => handleToggleActive(dept)}>
                  <Power size={13} />
                  <span>{dept.isActive ? 'Deactivate' : 'Activate'}</span>
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(dept)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>{editingDept ? 'Edit Department' : 'Create Department'}</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Department Name *</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Manager</label>
                <input
                  className="input"
                  value={form.manager}
                  onChange={(e) => setForm({ ...form, manager: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input
                  className="input"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Department'}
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
