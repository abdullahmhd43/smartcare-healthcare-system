import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/global.css';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';

// Auth
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import { ForgotPasswordPage, ResetPasswordPage } from './pages/auth/ForgotResetPassword';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminDoctors from './pages/admin/AdminDoctors';
import AdminPatients from './pages/admin/AdminPatients';
import AdminAppointments from './pages/admin/AdminAppointments';
import AdminMedicines from './pages/admin/AdminMedicines';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminStaff from './pages/admin/AdminStaff';
import { AdminDepartments, AdminBilling, AdminSettings, AdminAuditLogs, NotificationsPage as AdminNotifications } from './pages/admin/AdminOtherPages';

// Doctor
import { DoctorDashboard, DoctorAppointments, DoctorPrescriptions, DoctorSchedule, DoctorMedicalRecords } from './pages/doctor/DoctorPages';

// Patient
import { BookAppointment, PatientAppointments, PatientMedicalRecords, PatientDashboard } from './pages/patient/PatientPages';
import PatientBilling from './pages/patient/PatientBilling';

// Shared
import { ReceptionDashboard, ReceptionAppointments, NurseDashboard, LabDashboard, PharmacyDashboard, NotificationsPage } from './pages/shared/SharedPages';

// New Feature Pages
import PatientProfile from './pages/patient/PatientProfile';
import DoctorProfile from './pages/doctor/DoctorProfile';
import PrintInvoice from './pages/admin/PrintInvoice';

const Unauthorized = () => (
  <div className="d-flex flex-column align-items-center justify-content-center vh-100">
    <i className="bi bi-shield-x" style={{fontSize:64,color:'#ef4444'}}></i>
    <h3 style={{color:'#fff',marginTop:16}}>Access Denied</h3>
    <p style={{color:'rgba(255,255,255,0.5)'}}>You don't have permission to view this page.</p>
    <a href="/login" className="btn btn-primary mt-2">Go to Login</a>
  </div>
);

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <ToastContainer position="top-right" autoClose={3000} theme="dark" newestOnTop closeOnClick pauseOnHover/>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Admin */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/doctors" element={<AdminDoctors />} />
          <Route path="/admin/patients" element={<AdminPatients />} />
          <Route path="/admin/staff" element={<AdminStaff />} />
          <Route path="/admin/departments" element={<AdminDepartments />} />
          <Route path="/admin/appointments" element={<AdminAppointments />} />
          <Route path="/admin/medicines" element={<AdminMedicines />} />
          <Route path="/admin/laboratory" element={<LabDashboard />} />
          <Route path="/admin/billing" element={<AdminBilling />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/notifications" element={<AdminNotifications />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/invoice/:id/print" element={<PrintInvoice />} />
        </Route>

        {/* Doctor */}
        <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
          <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
          <Route path="/doctor/appointments" element={<DoctorAppointments />} />
          <Route path="/doctor/patients" element={<AdminPatients />} />
          <Route path="/doctor/medical-records" element={<DoctorMedicalRecords />} />
          <Route path="/doctor/prescriptions" element={<DoctorPrescriptions />} />
          <Route path="/doctor/lab-orders" element={<LabDashboard />} />
          <Route path="/doctor/schedule" element={<DoctorSchedule />} />
          <Route path="/doctor/profile" element={<DoctorProfile />} />
          <Route path="/doctor/notifications" element={<NotificationsPage />} />
        </Route>

        {/* Patient */}
        <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
          <Route path="/patient/dashboard" element={<PatientDashboard />} />
          <Route path="/patient/book-appointment" element={<BookAppointment />} />
          <Route path="/patient/appointments" element={<PatientAppointments />} />
          <Route path="/patient/medical-records" element={<PatientMedicalRecords />} />
          <Route path="/patient/lab-results" element={<PatientMedicalRecords />} />
          <Route path="/patient/prescriptions" element={<PatientAppointments />} />
          <Route path="/patient/billing" element={<PatientBilling />} />
          <Route path="/patient/profile" element={<PatientProfile />} />
          <Route path="/patient/notifications" element={<NotificationsPage />} />
        </Route>

        {/* Receptionist */}
        <Route element={<ProtectedRoute allowedRoles={['receptionist']} />}>
          <Route path="/reception/dashboard" element={<ReceptionDashboard />} />
          <Route path="/reception/appointments" element={<ReceptionAppointments />} />
          <Route path="/reception/queue" element={<ReceptionDashboard />} />
          <Route path="/reception/patients" element={<AdminPatients />} />
          <Route path="/reception/register-patient" element={<RegisterPage />} />
          <Route path="/reception/notifications" element={<NotificationsPage />} />
        </Route>

        {/* Nurse */}
        <Route element={<ProtectedRoute allowedRoles={['nurse']} />}>
          <Route path="/nurse/dashboard" element={<NurseDashboard />} />
          <Route path="/nurse/patients" element={<AdminPatients />} />
          <Route path="/nurse/vitals" element={<NurseDashboard />} />
          <Route path="/nurse/notifications" element={<NotificationsPage />} />
        </Route>

        {/* Lab */}
        <Route element={<ProtectedRoute allowedRoles={['lab_staff']} />}>
          <Route path="/lab/dashboard" element={<LabDashboard />} />
          <Route path="/lab/pending" element={<LabDashboard />} />
          <Route path="/lab/completed" element={<LabDashboard />} />
          <Route path="/lab/notifications" element={<NotificationsPage />} />
        </Route>

        {/* Pharmacy */}
        <Route element={<ProtectedRoute allowedRoles={['pharmacist']} />}>
          <Route path="/pharmacy/dashboard" element={<PharmacyDashboard />} />
          <Route path="/pharmacy/prescriptions" element={<PharmacyDashboard />} />
          <Route path="/pharmacy/inventory" element={<AdminMedicines />} />
          <Route path="/pharmacy/notifications" element={<NotificationsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
