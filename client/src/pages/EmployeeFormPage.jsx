import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { employeeService, departmentService } from '../services/api';
import { formatInputDate } from '../utils/formatters';
import LoadingState from '../components/LoadingState';

const initialForm = {
  employeeId: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: 'Prefer not to say',
  department: '',
  designation: '',
  joiningDate: '',
  employmentType: 'Full-time',
  salary: '',
  manager: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  status: 'Active',
};

export default function EmployeeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    departmentService
      .getAll()
      .then((res) => setDepartments(res.data.data))
      .catch(() => {});

    if (isEdit) {
      employeeService
        .getById(id)
        .then((res) => {
          const emp = res.data.data;
          setForm({
            employeeId: emp.employeeId || '',
            firstName: emp.firstName || '',
            lastName: emp.lastName || '',
            email: emp.email || '',
            phone: emp.phone || '',
            dateOfBirth: formatInputDate(emp.dateOfBirth),
            gender: emp.gender || 'Prefer not to say',
            department: emp.department?._id || '',
            designation: emp.designation || '',
            joiningDate: formatInputDate(emp.joiningDate),
            employmentType: emp.employmentType || 'Full-time',
            salary: emp.salary ?? '',
            manager: emp.manager || '',
            address: emp.address || '',
            city: emp.city || '',
            state: emp.state || '',
            postalCode: emp.postalCode || '',
            status: emp.status || 'Active',
          });
        })
        .catch((err) => setError(err.response?.data?.message || 'Failed to load employee details.'))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.department ||
      !form.designation.trim() ||
      !form.joiningDate ||
      form.salary === ''
    ) {
      setError('Please fill in all required fields marked with *.');
      return;
    }

    if (Number(form.salary) < 0) {
      setError('Salary cannot be negative.');
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await employeeService.update(id, form);
        setSuccess('Employee updated successfully!');
        setTimeout(() => navigate(`/employees/${id}`), 800);
      } else {
        await employeeService.create(form);
        setSuccess('Employee created successfully!');
        setTimeout(() => navigate('/employees'), 800);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save employee.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading employee record..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{isEdit ? 'Edit Employee' : 'Add New Employee'}</h1>
          <p className="page-subtitle">
            {isEdit ? 'Update employee record and job details' : 'Create a new employee profile and login account'}
          </p>
        </div>
        <Link to="/employees" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Back to List</span>
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Employee ID (leave blank to auto-generate)</label>
              <input
                name="employeeId"
                className="input"
                placeholder="e.g. EMP026"
                value={form.employeeId}
                onChange={handleChange}
                disabled={isEdit}
              />
            </div>

            <div className="form-group">
              <label>First Name *</label>
              <input name="firstName" className="input" value={form.firstName} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Last Name *</label>
              <input name="lastName" className="input" value={form.lastName} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Email *</label>
              <input type="email" name="email" className="input" value={form.email} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Phone *</label>
              <input name="phone" className="input" value={form.phone} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Date of Birth</label>
              <input type="date" name="dateOfBirth" className="input" value={form.dateOfBirth} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Gender</label>
              <select name="gender" className="select" value={form.gender} onChange={handleChange}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div className="form-group">
              <label>Department *</label>
              <select name="department" className="select" value={form.department} onChange={handleChange}>
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Designation *</label>
              <input name="designation" className="input" value={form.designation} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Joining Date *</label>
              <input type="date" name="joiningDate" className="input" value={form.joiningDate} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Employment Type</label>
              <select name="employmentType" className="select" value={form.employmentType} onChange={handleChange}>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Intern">Intern</option>
              </select>
            </div>

            <div className="form-group">
              <label>Salary (Monthly INR) *</label>
              <input type="number" name="salary" className="input" value={form.salary} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Reporting Manager</label>
              <input name="manager" className="input" value={form.manager} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Status</label>
              <select name="status" className="select" value={form.status} onChange={handleChange}>
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
                <option value="Resigned">Resigned</option>
              </select>
            </div>

            <div className="form-group">
              <label>Address</label>
              <input name="address" className="input" value={form.address} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>City</label>
              <input name="city" className="input" value={form.city} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>State</label>
              <input name="state" className="input" value={form.state} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Postal Code</label>
              <input name="postalCode" className="input" value={form.postalCode} onChange={handleChange} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Update Employee' : 'Create Employee'}
            </button>
            <Link to="/employees" className="btn btn-secondary">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
