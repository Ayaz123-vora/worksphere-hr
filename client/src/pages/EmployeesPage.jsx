import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Eye, Edit, UserX } from 'lucide-react';
import { employeeService, departmentService } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  const [department, setDepartment] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('employeeId');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  useEffect(() => {
    departmentService
      .getAll()
      .then((res) => setDepartments(res.data.data))
      .catch(() => {});
  }, []);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await employeeService.getAll({
        search: debouncedSearch,
        department,
        employmentType,
        status,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      });
      setEmployees(res.data.data);
      setPagination({
        total: res.data.total,
        totalPages: res.data.totalPages,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load employees.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, department, employmentType, status, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleDeactivate = async (emp) => {
    if (!window.confirm(`Deactivate ${emp.firstName} ${emp.lastName} (${emp.employeeId})?`)) {
      return;
    }
    try {
      const res = await employeeService.deactivate(emp._id);
      setFeedback(res.data.message);
      fetchEmployees();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to deactivate employee.');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setDepartment('');
    setEmploymentType('');
    setStatus('');
    setSortBy('employeeId');
    setSortOrder('asc');
    setPage(1);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Employee Directory</h1>
          <p className="page-subtitle">Search, filter, and manage WorkSphere employees</p>
        </div>
        <Link to="/employees/new" className="btn btn-primary">
          <Plus size={16} />
          <span>Add Employee</span>
        </Link>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="filters-bar">
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              className="input"
              style={{ width: '100%', paddingLeft: 32 }}
              placeholder="Search name, ID, email, designation..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="select"
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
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

          <select
            className="select"
            value={employmentType}
            onChange={(e) => {
              setEmploymentType(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Types</option>
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Contract">Contract</option>
            <option value="Intern">Intern</option>
          </select>

          <select
            className="select"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
            <option value="Resigned">Resigned</option>
          </select>

          <select
            className="select"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [f, o] = e.target.value.split(':');
              setSortBy(f);
              setSortOrder(o);
            }}
          >
            <option value="employeeId:asc">Sort: ID (Asc)</option>
            <option value="employeeId:desc">Sort: ID (Desc)</option>
            <option value="firstName:asc">Sort: Name (A-Z)</option>
            <option value="joiningDate:desc">Sort: Newest Joined</option>
          </select>

          <button className="btn btn-secondary btn-sm" onClick={resetFilters}>
            Reset
          </button>
        </div>

        {loading ? (
          <LoadingState message="Loading employees..." />
        ) : employees.length === 0 ? (
          <EmptyState message="No employees found matching your search criteria." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Emp ID</th>
                    <th>Name</th>
                    <th>Department</th>
                    <th>Designation</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <strong>{emp.employeeId}</strong>
                      </td>
                      <td>
                        <div>
                          {emp.firstName} {emp.lastName}
                        </div>
                        <small style={{ color: 'var(--text-muted)' }}>{emp.email}</small>
                      </td>
                      <td>{emp.department?.name || '-'}</td>
                      <td>{emp.designation}</td>
                      <td>{emp.employmentType}</td>
                      <td>
                        <StatusBadge status={emp.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Link
                            to={`/employees/${emp._id}`}
                            className="btn btn-secondary btn-sm"
                            title="View Details"
                          >
                            <Eye size={14} />
                          </Link>
                          <Link
                            to={`/employees/${emp._id}/edit`}
                            className="btn btn-secondary btn-sm"
                            title="Edit Employee"
                          >
                            <Edit size={14} />
                          </Link>
                          {emp.status !== 'Inactive' && (
                            <button
                              className="btn btn-danger btn-sm"
                              title="Deactivate"
                              onClick={() => handleDeactivate(emp)}
                            >
                              <UserX size={14} />
                            </button>
                          )}
                        </div>
                      </td>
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
    </div>
  );
}
