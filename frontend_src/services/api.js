import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle 401 and token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh-token`, { refreshToken });
          const { accessToken, refreshToken: newRefreshToken } = response.data.data;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', newRefreshToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          localStorage.clear();
          window.location.href = '/login';
        }
      } else {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

// Departments
export const departmentAPI = {
  getAll: (params) => api.get('/departments', { params }),
  getById: (id) => api.get(`/departments/${id}`),
  create: (data) => api.post('/departments', data),
  update: (id, data) => api.put(`/departments/${id}`, data),
  delete: (id) => api.delete(`/departments/${id}`),
};

// Doctors
export const doctorAPI = {
  getAll: (params) => api.get('/doctors', { params }),
  getById: (id) => api.get(`/doctors/${id}`),
  getMe: () => api.get('/doctors/me'),
  getSlots: (id, date) => api.get(`/doctors/${id}/slots`, { params: { date } }),
  create: (data) => api.post('/doctors', data),
  update: (id, data) => api.put(`/doctors/${id}`, data),
  setSchedule: (id, schedules) => api.post(`/doctors/${id}/schedule`, { schedules }),
};

// Patients
export const patientAPI = {
  getAll: (params) => api.get('/patients', { params }),
  getById: (id) => api.get(`/patients/${id}`),
  getMe: () => api.get('/patients/me'),
  update: (id, data) => api.put(`/patients/${id}`, data),
  updateMe: (data) => api.put('/patients/me', data),
  getAppointments: (id, params) => api.get(`/patients/${id}/appointments`, { params }),
  getMedicalRecords: (id) => api.get(`/patients/${id}/medical-records`),
  getLabResults: (id) => api.get(`/patients/${id}/lab-results`),
};

// Appointments
export const appointmentAPI = {
  getAll: (params) => api.get('/appointments', { params }),
  getById: (id) => api.get(`/appointments/${id}`),
  getQueue: (params) => api.get('/appointments/queue', { params }),
  create: (data) => api.post('/appointments', data),
  updateStatus: (id, data) => api.patch(`/appointments/${id}/status`, data),
  reschedule: (id, data) => api.patch(`/appointments/${id}/reschedule`, data),
};

// Medical Records
export const medicalRecordAPI = {
  create: (data) => api.post('/medical-records', data),
  getByAppointment: (id) => api.get(`/medical-records/appointment/${id}`),
  update: (id, data) => api.put(`/medical-records/${id}`, data),
};

// Vitals
export const vitalsAPI = {
  create: (data) => api.post('/vitals', data),
  getByAppointment: (id) => api.get(`/vitals/appointment/${id}`),
  getByPatient: (id) => api.get(`/vitals/patient/${id}`),
};

// Medicines
export const medicineAPI = {
  getAll: (params) => api.get('/medicines', { params }),
  getById: (id) => api.get(`/medicines/${id}`),
  getLowStock: () => api.get('/medicines/low-stock'),
  create: (data) => api.post('/medicines', data),
  update: (id, data) => api.put(`/medicines/${id}`, data),
  updateStock: (id, data) => api.patch(`/medicines/${id}/stock`, data),
  delete: (id) => api.delete(`/medicines/${id}`),
};

// Prescriptions
export const prescriptionAPI = {
  create: (data) => api.post('/prescriptions', data),
  getById: (id) => api.get(`/prescriptions/${id}`),
  getPending: (params) => api.get('/prescriptions/pending', { params }),
  getByPatient: (id, params) => api.get(`/prescriptions/patient/${id}`, { params }),
  dispense: (id, items) => api.patch(`/prescriptions/${id}/dispense`, { items }),
};

// Lab
export const labAPI = {
  getTests: () => api.get('/lab/tests'),
  createOrder: (data) => api.post('/lab/orders', data),
  getOrders: (params) => api.get('/lab/orders', { params }),
  getOrderById: (id) => api.get(`/lab/orders/${id}`),
  updateResult: (orderId, resultId, data) =>
    api.patch(`/lab/orders/${orderId}/results/${resultId}`, data),
};

// Invoices
export const invoiceAPI = {
  create: (data) => api.post('/invoices', data),
  getAll: (params) => api.get('/invoices', { params }),
  getById: (id) => api.get(`/invoices/${id}`),
  getMyInvoices: (params) => api.get('/invoices/my', { params }),
  recordPayment: (id, data) => api.post(`/invoices/${id}/payment`, data),
  getRevenueStats: (params) => api.get('/invoices/revenue-stats', { params }),
};

// Notifications
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/mark-all-read'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

// Analytics
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getAppointmentDemand: () => api.get('/analytics/appointment-demand'),
  getDiseaseTrends: () => api.get('/analytics/disease-trends'),
  getDoctorUtilization: () => api.get('/analytics/doctor-utilization'),
  getPatientAnalytics: () => api.get('/analytics/patient-analytics'),
  getWaitingTime: () => api.get('/analytics/waiting-time'),
  getOperationalInsights: () => api.get('/analytics/operational-insights'),
  getRevenue: () => api.get('/analytics/revenue'),
};

// Users (Admin)
export const userAPI = {
  getAll: (params) => api.get('/users', { params }),
  toggleActive: (id) => api.patch(`/users/${id}/toggle-active`),
  delete: (id) => api.delete(`/users/${id}`),
};

// Settings
export const settingsAPI = {
  getAll: () => api.get('/settings'),
  update: (key, value) => api.put(`/settings/${key}`, { setting_value: value }),
};

// Audit Logs
export const auditAPI = {
  getLogs: (params) => api.get('/audit-logs', { params }),
};

export default api;
