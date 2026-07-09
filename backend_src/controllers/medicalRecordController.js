const db = require('../config/db');
const DoctorModel = require('../models/doctorModel');
const { successResponse, errorResponse, getPagination } = require('../utils/responseUtils');
const { createAuditLog, getClientIp } = require('../utils/auditUtils');

const MedicalRecordController = {
  create: async (req, res, next) => {
    try {
      const { appointment_id, patient_id, symptoms, diagnosis, diagnosis_code, treatment_plan, notes, follow_up_date } = req.body;
      const doctor = await DoctorModel.findByUserId(req.user.id);
      const doctor_id = doctor?.id;

      const [result] = await db.execute(
        `INSERT INTO medical_records (appointment_id, patient_id, doctor_id, symptoms, diagnosis, diagnosis_code, treatment_plan, notes, follow_up_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [appointment_id, patient_id, doctor_id, symptoms || null, diagnosis || null, diagnosis_code || null, treatment_plan || null, notes || null, follow_up_date || null]
      );

      await createAuditLog({ userId: req.user.id, action: 'CREATE_MEDICAL_RECORD', tableName: 'medical_records', recordId: result.insertId, ipAddress: getClientIp(req) });
      return successResponse(res, { id: result.insertId }, 'Medical record created', 201);
    } catch (error) { next(error); }
  },

  getByAppointment: async (req, res, next) => {
    try {
      const [rows] = await db.execute(
        `SELECT mr.*, u.name as doctor_name
         FROM medical_records mr
         JOIN doctors d ON mr.doctor_id = d.id
         JOIN users u ON d.user_id = u.id
         WHERE mr.appointment_id = ?`,
        [req.params.appointment_id]
      );
      return successResponse(res, rows[0] || null);
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const { symptoms, diagnosis, diagnosis_code, treatment_plan, notes, follow_up_date } = req.body;
      await db.execute(
        `UPDATE medical_records SET symptoms = ?, diagnosis = ?, diagnosis_code = ?, treatment_plan = ?, notes = ?, follow_up_date = ? WHERE id = ?`,
        [symptoms || null, diagnosis || null, diagnosis_code || null, treatment_plan || null, notes || null, follow_up_date || null, req.params.id]
      );
      await createAuditLog({ userId: req.user.id, action: 'UPDATE_MEDICAL_RECORD', tableName: 'medical_records', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Medical record updated');
    } catch (error) { next(error); }
  },
};

module.exports = MedicalRecordController;
