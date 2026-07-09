// =====================================================
// PRESCRIPTION CONTROLLER
// =====================================================
const PrescriptionModel = require('../models/prescriptionModel');
const LabModel = require('../models/labModel');
const InvoiceModel = require('../models/invoiceModel');
const NotificationModel = require('../models/notificationModel');
const AnalyticsModel = require('../models/analyticsModel');
const db = require('../config/db');
const { successResponse, errorResponse, getPagination, getPaginationMeta } = require('../utils/responseUtils');
const { createAuditLog, getClientIp } = require('../utils/auditUtils');

// =====================================================
const PrescriptionController = {
  create: async (req, res, next) => {
    try {
      let { doctor_id } = req.body;
      // If doctor_id not sent from frontend, resolve from logged-in doctor user
      if (!doctor_id) {
        const db = require('../config/db');
        const [rows] = await db.execute('SELECT id FROM doctors WHERE user_id = ?', [req.user.id]);
        if (!rows.length) return errorResponse(res, 'Doctor profile not found', 404);
        doctor_id = rows[0].id;
      }
      const id = await PrescriptionModel.create({ ...req.body, doctor_id });
      await createAuditLog({ userId: req.user.id, action: 'CREATE_PRESCRIPTION', tableName: 'prescriptions', recordId: id, ipAddress: getClientIp(req) });
      return successResponse(res, { id }, 'Prescription created', 201);
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const prescription = await PrescriptionModel.findById(req.params.id);
      if (!prescription) return errorResponse(res, 'Prescription not found', 404);
      return successResponse(res, prescription);
    } catch (error) { next(error); }
  },

  getByPatient: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const rows = await PrescriptionModel.getByPatient(req.params.patient_id, { limit, offset });
      return successResponse(res, rows);
    } catch (error) { next(error); }
  },

  getPending: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const rows = await PrescriptionModel.getPending({ limit, offset });
      return successResponse(res, rows);
    } catch (error) { next(error); }
  },

  dispense: async (req, res, next) => {
    try {
      await PrescriptionModel.dispense(req.params.id, req.body.items);
      await createAuditLog({ userId: req.user.id, action: 'DISPENSE_PRESCRIPTION', tableName: 'prescriptions', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Medicines dispensed successfully');
    } catch (error) { next(error); }
  },
};

// =====================================================
const LabController = {
  getAllTests: async (req, res, next) => {
    try {
      const tests = await LabModel.getAllTests();
      return successResponse(res, tests);
    } catch (error) { next(error); }
  },

  createOrder: async (req, res, next) => {
    try {
      let { doctor_id } = req.body;
      // If doctor_id not sent from frontend, resolve from logged-in doctor user
      if (!doctor_id) {
        const db = require('../config/db');
        const [rows] = await db.execute('SELECT id FROM doctors WHERE user_id = ?', [req.user.id]);
        if (!rows.length) return errorResponse(res, 'Doctor profile not found', 404);
        doctor_id = rows[0].id;
      }
      const id = await LabModel.createOrder({ ...req.body, doctor_id });
      await createAuditLog({ userId: req.user.id, action: 'CREATE_LAB_ORDER', tableName: 'lab_orders', recordId: id, ipAddress: getClientIp(req) });
      return successResponse(res, { id }, 'Lab order created', 201);
    } catch (error) { next(error); }
  },

  getOrders: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const { rows, total } = await LabModel.getOrders({
        patient_id: req.query.patient_id, doctor_id: req.query.doctor_id,
        status: req.query.status, priority: req.query.priority, limit, offset,
      });
      return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },

  getOrderById: async (req, res, next) => {
    try {
      const order = await LabModel.findOrderById(req.params.id);
      if (!order) return errorResponse(res, 'Lab order not found', 404);
      return successResponse(res, order);
    } catch (error) { next(error); }
  },

  updateResult: async (req, res, next) => {
    try {
      const resultData = { ...req.body, tested_by: req.user.id };
      if (req.file) resultData.result_file = req.file.filename;
      await LabModel.updateResult(req.params.result_id, resultData);

      // Check if all results uploaded, update order status
      const [results] = await db.execute(
        'SELECT COUNT(*) as total, SUM(CASE WHEN tested_at IS NOT NULL THEN 1 ELSE 0 END) as done FROM lab_results WHERE lab_order_id = ?',
        [req.params.id]
      );
      if (results[0].done >= results[0].total) {
        await LabModel.updateOrderStatus(req.params.id, 'completed', req.user.id);
      } else {
        await LabModel.updateOrderStatus(req.params.id, 'in_progress', req.user.id);
      }

      await createAuditLog({ userId: req.user.id, action: 'UPDATE_LAB_RESULT', tableName: 'lab_results', recordId: req.params.result_id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Lab result updated');
    } catch (error) { next(error); }
  },
};

// =====================================================
const InvoiceController = {
  create: async (req, res, next) => {
    try {
      const id = await InvoiceModel.create(req.body);
      await createAuditLog({ userId: req.user.id, action: 'CREATE_INVOICE', tableName: 'invoices', recordId: id, ipAddress: getClientIp(req) });
      return successResponse(res, { id }, 'Invoice created', 201);
    } catch (error) { next(error); }
  },

  getAll: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const { rows, total } = await InvoiceModel.getAll({
        patient_id: req.query.patient_id, payment_status: req.query.payment_status,
        date_from: req.query.date_from, date_to: req.query.date_to, limit, offset,
      });
      return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },

  getMyInvoices: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const db = require('../config/db');
      const [patientRows] = await db.execute('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
      if (!patientRows.length) return errorResponse(res, 'Patient profile not found', 404);
      const { rows, total } = await InvoiceModel.getAll({
        patient_id: patientRows[0].id, payment_status: req.query.payment_status, limit, offset,
      });
      return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const invoice = await InvoiceModel.findById(req.params.id);
      if (!invoice) return errorResponse(res, 'Invoice not found', 404);
      return successResponse(res, invoice);
    } catch (error) { next(error); }
  },

  recordPayment: async (req, res, next) => {
    try {
      const result = await InvoiceModel.recordPayment(req.params.id, { ...req.body, received_by: req.user.id });
      await createAuditLog({ userId: req.user.id, action: 'RECORD_PAYMENT', tableName: 'invoices', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, result, 'Payment recorded');
    } catch (error) { next(error); }
  },

  getRevenueStats: async (req, res, next) => {
    try {
      const stats = await InvoiceModel.getRevenueStats(req.query.period);
      return successResponse(res, stats);
    } catch (error) { next(error); }
  },
};

// =====================================================
const NotificationController = {
  getMyNotifications: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const { rows, total } = await NotificationModel.getByUser(req.user.id, {
        is_read: req.query.is_read !== undefined ? req.query.is_read : undefined,
        limit, offset,
      });
      const unreadCount = await NotificationModel.getUnreadCount(req.user.id);
      return res.json({ success: true, data: rows, unreadCount, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },

  markRead: async (req, res, next) => {
    try {
      await NotificationModel.markRead(req.params.id, req.user.id);
      return successResponse(res, null, 'Notification marked as read');
    } catch (error) { next(error); }
  },

  markAllRead: async (req, res, next) => {
    try {
      await NotificationModel.markAllRead(req.user.id);
      return successResponse(res, null, 'All notifications marked as read');
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try {
      await NotificationModel.delete(req.params.id, req.user.id);
      return successResponse(res, null, 'Notification deleted');
    } catch (error) { next(error); }
  },
};

// =====================================================
const AnalyticsController = {
  getDashboardStats: async (req, res, next) => {
    try {
      const stats = await AnalyticsModel.getDashboardStats();
      return successResponse(res, stats);
    } catch (error) { next(error); }
  },

  getAppointmentDemand: async (req, res, next) => {
    try {
      const data = await AnalyticsModel.getAppointmentDemand();
      return successResponse(res, data);
    } catch (error) { next(error); }
  },

  getDiseaseTrends: async (req, res, next) => {
    try {
      const data = await AnalyticsModel.getDiseaseTrends();
      return successResponse(res, data);
    } catch (error) { next(error); }
  },

  getDoctorUtilization: async (req, res, next) => {
    try {
      const data = await AnalyticsModel.getDoctorUtilization();
      return successResponse(res, data);
    } catch (error) { next(error); }
  },

  getPatientAnalytics: async (req, res, next) => {
    try {
      const data = await AnalyticsModel.getPatientAnalytics();
      return successResponse(res, data);
    } catch (error) { next(error); }
  },

  getWaitingTimeAnalytics: async (req, res, next) => {
    try {
      const data = await AnalyticsModel.getWaitingTimeAnalytics();
      return successResponse(res, data);
    } catch (error) { next(error); }
  },

  getOperationalInsights: async (req, res, next) => {
    try {
      const data = await AnalyticsModel.getOperationalInsights();
      return successResponse(res, data);
    } catch (error) { next(error); }
  },

  getRevenueAnalytics: async (req, res, next) => {
    try {
      const data = await AnalyticsModel.getRevenueAnalytics();
      return successResponse(res, data);
    } catch (error) { next(error); }
  },
};

// =====================================================
const AuditController = {
  getLogs: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      let query = 'SELECT al.*, u.name as user_name, u.role FROM audit_logs al LEFT JOIN users u ON al.user_id = u.id WHERE 1=1';
      const params = [];
      if (req.query.action) { query += ' AND al.action = ?'; params.push(req.query.action); }
      if (req.query.user_id) { query += ' AND al.user_id = ?'; params.push(req.query.user_id); }
      if (req.query.date_from) { query += ' AND al.created_at >= ?'; params.push(req.query.date_from); }
      if (req.query.date_to) { query += ' AND al.created_at <= ?'; params.push(req.query.date_to); }

      const [countRows] = await db.execute(query.replace('SELECT al.*, u.name as user_name, u.role', 'SELECT COUNT(*) as total'), params);
      const total = countRows[0].total;
      query += ' ORDER BY al.created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);
      const [rows] = await db.execute(query, params);
      return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },
};

// =====================================================
const VitalsController = {
  create: async (req, res, next) => {
    try {
      const { appointment_id, patient_id, temperature, blood_pressure_systolic, blood_pressure_diastolic,
              pulse_rate, respiratory_rate, oxygen_saturation, weight, height, notes } = req.body;
      let bmi = null;
      if (weight && height) bmi = (weight / ((height / 100) ** 2)).toFixed(2);

      const [result] = await db.execute(
        `INSERT INTO patient_vitals (appointment_id, patient_id, recorded_by, temperature, blood_pressure_systolic, blood_pressure_diastolic, pulse_rate, respiratory_rate, oxygen_saturation, weight, height, bmi, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [appointment_id, patient_id, req.user.id, temperature || null, blood_pressure_systolic || null,
         blood_pressure_diastolic || null, pulse_rate || null, respiratory_rate || null,
         oxygen_saturation || null, weight || null, height || null, bmi, notes || null]
      );
      return successResponse(res, { id: result.insertId }, 'Vitals recorded', 201);
    } catch (error) { next(error); }
  },

  getByAppointment: async (req, res, next) => {
    try {
      const [rows] = await db.execute('SELECT * FROM patient_vitals WHERE appointment_id = ? ORDER BY recorded_at DESC', [req.params.appointment_id]);
      return successResponse(res, rows);
    } catch (error) { next(error); }
  },

  getByPatient: async (req, res, next) => {
    try {
      const [rows] = await db.execute(
        `SELECT pv.*, a.appointment_date FROM patient_vitals pv 
         JOIN appointments a ON pv.appointment_id = a.id 
         WHERE pv.patient_id = ? ORDER BY pv.recorded_at DESC LIMIT 20`,
        [req.params.patient_id]
      );
      return successResponse(res, rows);
    } catch (error) { next(error); }
  },
};

module.exports = {
  PrescriptionController,
  LabController,
  InvoiceController,
  NotificationController,
  AnalyticsController,
  AuditController,
  VitalsController,
};
