const PatientModel = require('../models/patientModel');
const { successResponse, errorResponse, getPagination, getPaginationMeta } = require('../utils/responseUtils');
const { createAuditLog, getClientIp } = require('../utils/auditUtils');

const PatientController = {
  getAll: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const { rows, total } = await PatientModel.getAll({ search: req.query.search, limit, offset });
      return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const patient = await PatientModel.findById(req.params.id);
      if (!patient) return errorResponse(res, 'Patient not found', 404);
      return successResponse(res, patient);
    } catch (error) { next(error); }
  },

  getMyProfile: async (req, res, next) => {
    try {
      const patient = await PatientModel.findByUserId(req.user.id);
      if (!patient) return errorResponse(res, 'Patient profile not found', 404);
      return successResponse(res, patient);
    } catch (error) { next(error); }
  },

  updateMyProfile: async (req, res, next) => {
    try {
      const patient = await PatientModel.findByUserId(req.user.id);
      if (!patient) return errorResponse(res, 'Patient profile not found', 404);
      const { name, phone, gender, date_of_birth, blood_group, allergies, chronic_conditions, emergency_contact_name, emergency_contact_phone, insurance_provider, insurance_number, address } = req.body;
      await PatientModel.update(patient.id, { blood_group, allergies, chronic_conditions, emergency_contact_name, emergency_contact_phone, insurance_provider, insurance_number, address });
      if (name || phone || gender || date_of_birth) {
        const db = require('../config/db');
        await db.execute('UPDATE users SET name=COALESCE(?,name), phone=COALESCE(?,phone), gender=COALESCE(?,gender), date_of_birth=COALESCE(?,date_of_birth) WHERE id=?',
          [name||null, phone||null, gender||null, date_of_birth||null, req.user.id]);
      }
      const updated = await PatientModel.findByUserId(req.user.id);
      return successResponse(res, updated, 'Profile updated successfully');
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const patient = await PatientModel.findById(req.params.id);
      if (!patient) return errorResponse(res, 'Patient not found', 404);
      await PatientModel.update(req.params.id, req.body);
      await createAuditLog({ userId: req.user.id, action: 'UPDATE_PATIENT', tableName: 'patients', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Patient updated successfully');
    } catch (error) { next(error); }
  },

  getAppointmentHistory: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const patientId = req.params.id;
      const rows = await PatientModel.getAppointmentHistory(patientId, limit, offset);
      return successResponse(res, rows);
    } catch (error) { next(error); }
  },

  getMedicalRecords: async (req, res, next) => {
    try {
      const rows = await PatientModel.getMedicalRecords(req.params.id);
      return successResponse(res, rows);
    } catch (error) { next(error); }
  },

  getLabResults: async (req, res, next) => {
    try {
      const rows = await PatientModel.getLabResults(req.params.id);
      return successResponse(res, rows);
    } catch (error) { next(error); }
  },
};

module.exports = PatientController;
