const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Controllers
const DepartmentController = require('../controllers/departmentController');
const DoctorController = require('../controllers/doctorController');
const PatientController = require('../controllers/patientController');
const AppointmentController = require('../controllers/appointmentController');
const MedicineController = require('../controllers/medicineController');
const MedicalRecordController = require('../controllers/medicalRecordController');
const {
  PrescriptionController, LabController, InvoiceController,
  NotificationController, AnalyticsController, AuditController, VitalsController,
} = require('../controllers/multiControllers');

// =====================================================
// DEPARTMENTS
// =====================================================
router.get('/departments', authenticate, DepartmentController.getAll);
router.get('/departments/:id', authenticate, DepartmentController.getById);
router.post('/departments', authenticate, authorize('admin'), DepartmentController.create);
router.put('/departments/:id', authenticate, authorize('admin'), DepartmentController.update);
router.delete('/departments/:id', authenticate, authorize('admin'), DepartmentController.delete);

// =====================================================
// DOCTORS
// =====================================================
router.get('/doctors', authenticate, DoctorController.getAll);
router.get('/doctors/me', authenticate, authorize('doctor'), DoctorController.getMyProfile);
router.get('/doctors/:id', authenticate, DoctorController.getById);
router.get('/doctors/:id/slots', authenticate, DoctorController.getAvailableSlots);
router.post('/doctors', authenticate, authorize('admin'), DoctorController.create);
router.put('/doctors/:id', authenticate, authorize('admin', 'doctor'), DoctorController.update);
router.post('/doctors/:id/schedule', authenticate, authorize('admin', 'doctor'), DoctorController.setSchedule);

// =====================================================
// PATIENTS
// =====================================================
router.get('/patients', authenticate, authorize('admin', 'doctor', 'receptionist', 'nurse'), PatientController.getAll);
router.get('/patients/me', authenticate, authorize('patient'), PatientController.getMyProfile);
router.put('/patients/me', authenticate, authorize('patient'), PatientController.updateMyProfile);
router.get('/patients/:id', authenticate, PatientController.getById);
router.put('/patients/:id', authenticate, PatientController.update);
router.get('/patients/:id/appointments', authenticate, PatientController.getAppointmentHistory);
router.get('/patients/:id/medical-records', authenticate, PatientController.getMedicalRecords);
router.get('/patients/:id/lab-results', authenticate, PatientController.getLabResults);

// =====================================================
// APPOINTMENTS
// =====================================================
router.get('/appointments', authenticate, AppointmentController.getAll);
router.get('/appointments/queue', authenticate, AppointmentController.getTodayQueue);
router.get('/appointments/:id', authenticate, AppointmentController.getById);
router.post('/appointments', authenticate, AppointmentController.create);
router.patch('/appointments/:id/status', authenticate, AppointmentController.updateStatus);
router.patch('/appointments/:id/reschedule', authenticate, AppointmentController.reschedule);

// =====================================================
// MEDICAL RECORDS
// =====================================================
router.post('/medical-records', authenticate, authorize('doctor'), MedicalRecordController.create);
router.get('/medical-records/appointment/:appointment_id', authenticate, MedicalRecordController.getByAppointment);
router.put('/medical-records/:id', authenticate, authorize('doctor'), MedicalRecordController.update);

// =====================================================
// VITALS
// =====================================================
router.post('/vitals', authenticate, authorize('nurse', 'doctor'), VitalsController.create);
router.get('/vitals/appointment/:appointment_id', authenticate, VitalsController.getByAppointment);
router.get('/vitals/patient/:patient_id', authenticate, VitalsController.getByPatient);

// =====================================================
// MEDICINES
// =====================================================
router.get('/medicines', authenticate, MedicineController.getAll);
router.get('/medicines/low-stock', authenticate, authorize('admin', 'pharmacist'), MedicineController.getLowStock);
router.get('/medicines/:id', authenticate, MedicineController.getById);
router.post('/medicines', authenticate, authorize('admin', 'pharmacist'), MedicineController.create);
router.put('/medicines/:id', authenticate, authorize('admin', 'pharmacist'), MedicineController.update);
router.patch('/medicines/:id/stock', authenticate, authorize('admin', 'pharmacist'), MedicineController.updateStock);
router.delete('/medicines/:id', authenticate, authorize('admin'), MedicineController.delete);

// =====================================================
// PRESCRIPTIONS
// =====================================================
router.post('/prescriptions', authenticate, authorize('doctor'), PrescriptionController.create);
router.get('/prescriptions/pending', authenticate, authorize('pharmacist', 'admin'), PrescriptionController.getPending);
router.get('/prescriptions/:id', authenticate, PrescriptionController.getById);
router.get('/prescriptions/patient/:patient_id', authenticate, PrescriptionController.getByPatient);
router.patch('/prescriptions/:id/dispense', authenticate, authorize('pharmacist'), PrescriptionController.dispense);

// =====================================================
// LABORATORY
// =====================================================
router.get('/lab/tests', authenticate, LabController.getAllTests);
router.post('/lab/orders', authenticate, authorize('doctor'), LabController.createOrder);
router.get('/lab/orders', authenticate, LabController.getOrders);
router.get('/lab/orders/:id', authenticate, LabController.getOrderById);
router.patch('/lab/orders/:id/results/:result_id', authenticate, authorize('lab_staff', 'admin'), upload.single('result_file'), LabController.updateResult);

// =====================================================
// INVOICES & BILLING
// =====================================================
router.post('/invoices', authenticate, authorize('admin', 'receptionist'), InvoiceController.create);
router.get('/invoices', authenticate, authorize('admin', 'receptionist'), InvoiceController.getAll);
router.get('/invoices/revenue-stats', authenticate, authorize('admin'), InvoiceController.getRevenueStats);
router.get('/invoices/my', authenticate, authorize('patient'), InvoiceController.getMyInvoices);
router.get('/invoices/:id', authenticate, InvoiceController.getById);
router.post('/invoices/:id/payment', authenticate, authorize('admin', 'receptionist'), InvoiceController.recordPayment);

// =====================================================
// NOTIFICATIONS
// =====================================================
router.get('/notifications', authenticate, NotificationController.getMyNotifications);
router.patch('/notifications/mark-all-read', authenticate, NotificationController.markAllRead);
router.patch('/notifications/:id/read', authenticate, NotificationController.markRead);
router.delete('/notifications/:id', authenticate, NotificationController.delete);

// =====================================================
// ANALYTICS
// =====================================================
router.get('/analytics/dashboard', authenticate, authorize('admin'), AnalyticsController.getDashboardStats);
router.get('/analytics/appointment-demand', authenticate, authorize('admin'), AnalyticsController.getAppointmentDemand);
router.get('/analytics/disease-trends', authenticate, authorize('admin', 'doctor'), AnalyticsController.getDiseaseTrends);
router.get('/analytics/doctor-utilization', authenticate, authorize('admin'), AnalyticsController.getDoctorUtilization);
router.get('/analytics/patient-analytics', authenticate, authorize('admin'), AnalyticsController.getPatientAnalytics);
router.get('/analytics/waiting-time', authenticate, authorize('admin'), AnalyticsController.getWaitingTimeAnalytics);
router.get('/analytics/operational-insights', authenticate, authorize('admin'), AnalyticsController.getOperationalInsights);
router.get('/analytics/revenue', authenticate, authorize('admin'), AnalyticsController.getRevenueAnalytics);

// =====================================================
// AUDIT LOGS
// =====================================================
router.get('/audit-logs', authenticate, authorize('admin'), AuditController.getLogs);

// =====================================================
// USERS (Admin management)
// =====================================================
const UserModel = require('../models/userModel');
const { successResponse, errorResponse, getPagination, getPaginationMeta } = require('../utils/responseUtils');

router.get('/users', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
    const { rows, total } = await UserModel.getAll({
      role: req.query.role, is_active: req.query.is_active,
      search: req.query.search, limit, offset,
    });
    return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
  } catch (error) { next(error); }
});

router.patch('/users/:id/toggle-active', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return errorResponse(res, 'User not found', 404);
    await UserModel.toggleActive(req.params.id, !user.is_active ? 1 : 0);
    return successResponse(res, null, `User ${user.is_active ? 'deactivated' : 'activated'}`);
  } catch (error) { next(error); }
});

router.delete('/users/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    if (parseInt(req.params.id) === req.user.id) return errorResponse(res, 'Cannot delete your own account', 400);
    await UserModel.delete(req.params.id);
    return successResponse(res, null, 'User deleted');
  } catch (error) { next(error); }
});

// System Settings
router.get('/settings', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const [rows] = await require('../config/db').execute('SELECT * FROM system_settings ORDER BY setting_key');
    return successResponse(res, rows);
  } catch (error) { next(error); }
});

router.put('/settings/:key', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { setting_value } = req.body;
    await require('../config/db').execute(
      'UPDATE system_settings SET setting_value = ?, updated_by = ? WHERE setting_key = ?',
      [setting_value, req.user.id, req.params.key]
    );
    return successResponse(res, null, 'Setting updated');
  } catch (error) { next(error); }
});

module.exports = router;
