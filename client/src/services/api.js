import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('worksphere_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (
      err.response?.status === 401 &&
      !err.config?.url?.includes('/auth/login') &&
      !err.config?.url?.includes('/auth/register')
    ) {
      localStorage.removeItem('worksphere_token');
      localStorage.removeItem('worksphere_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  getPublicDepartments: () => api.get('/auth/departments'),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.patch('/auth/change-password', data),
};

export const userService = {
  getAll: () => api.get('/users'),
  update: (id, data) => api.patch(`/users/${id}`, data),
};

export const employeeService = {
  getAll: (params) => api.get('/employees', { params }),
  getById: (id) => api.get(`/employees/${id}`),
  create: (data) => api.post('/employees', data),
  update: (id, data) => api.patch(`/employees/${id}`, data),
  deactivate: (id) => api.delete(`/employees/${id}`),
};

export const departmentService = {
  getAll: () => api.get('/departments'),
  getById: (id) => api.get(`/departments/${id}`),
  create: (data) => api.post('/departments', data),
  update: (id, data) => api.patch(`/departments/${id}`, data),
  remove: (id) => api.delete(`/departments/${id}`),
};

export const attendanceService = {
  getAll: (params) => api.get('/attendance', { params }),
  create: (data) => api.post('/attendance', data),
  update: (id, data) => api.patch(`/attendance/${id}`, data),
  exportCsv: (params) => api.get('/attendance/export', { params, responseType: 'blob' }),
};

export const leaveService = {
  apply: (data) => api.post('/leaves', data),
  getMy: () => api.get('/leaves/my'),
  getAll: (params) => api.get('/leaves', { params }),
  approve: (id, reviewComment) => api.patch(`/leaves/${id}/approve`, { reviewComment }),
  reject: (id, reviewComment) => api.patch(`/leaves/${id}/reject`, { reviewComment }),
  cancel: (id) => api.patch(`/leaves/${id}/cancel`),
};

export const dashboardService = {
  getAdmin: () => api.get('/dashboard/admin'),
  getHr: () => api.get('/dashboard/hr'),
  getEmployee: () => api.get('/dashboard/employee'),
};

export const portalService = {
  getHolidays: () => api.get('/portal/holidays'),
  createHoliday: (data) => api.post('/portal/holidays', data),
  deleteHoliday: (id) => api.delete(`/portal/holidays/${id}`),
  getAnnouncements: () => api.get('/portal/announcements'),
  createAnnouncement: (data) => api.post('/portal/announcements', data),
  deleteAnnouncement: (id) => api.delete(`/portal/announcements/${id}`),
};

export default api;
