const AppointmentModel = require('../models/appointmentModel');
const PatientModel = require('../models/patientModel');
const DoctorModel = require('../models/doctorModel');
const NotificationModel = require('../models/notificationModel');
const db = require('../config/db');
const { successResponse, errorResponse, getPagination, getPaginationMeta } = require('../utils/responseUtils');
const { createAuditLog, getClientIp } = require('../utils/auditUtils');

const AppointmentController = {
  getAll: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const filters = {
        patient_id: req.query.patient_id,
        doctor_id: req.query.doctor_id,
        department_id: req.query.department_id,
        status: req.query.status,
        appointment_type: req.query.appointment_type,
        date_from: req.query.date_from,
        date_to: req.query.date_to,
        search: req.query.search,
        limit, offset,
      };

      // Restrict to own appointments for patient/doctor
      if (req.user.role === 'patient') {
        const patient = await PatientModel.findByUserId(req.user.id);
        filters.patient_id = patient?.id;
      } else if (req.user.role === 'doctor') {
        const doctor = await DoctorModel.findByUserId(req.user.id);
        filters.doctor_id = doctor?.id;
      }

      const { rows, total } = await AppointmentModel.getAll(filters);
      return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const apt = await AppointmentModel.findById(req.params.id);
      if (!apt) return errorResponse(res, 'Appointment not found', 404);
      return successResponse(res, apt);
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      let { patient_id, doctor_id, department_id, appointment_date, appointment_time, appointment_type, chief_complaint, notes } = req.body;

      // If patient is booking their own appointment
      if (req.user.role === 'patient') {
        const patient = await PatientModel.findByUserId(req.user.id);
        patient_id = patient?.id;
      }

      // Check conflict
      const hasConflict = await AppointmentModel.checkConflict(doctor_id, appointment_date, appointment_time);
      if (hasConflict) return errorResponse(res, 'This time slot is already booked.', 409);

      // Get department from doctor if not provided
      if (!department_id) {
        const doctor = await DoctorModel.findById(doctor_id);
        department_id = doctor?.department_id;
      }

      const id = await AppointmentModel.create({
        patient_id, doctor_id, department_id, appointment_date, appointment_time,
        appointment_type, chief_complaint, notes, booked_by: req.user.id,
      });

      // Get patient user for notification
      const [patientData] = await db.execute('SELECT u.id as user_id FROM patients p JOIN users u ON p.user_id = u.id WHERE p.id = ?', [patient_id]);
      if (patientData.length) {
        await NotificationModel.create({
          user_id: patientData[0].user_id,
          title: 'Appointment Confirmed',
          message: `Your appointment on ${appointment_date} at ${appointment_time} has been booked.`,
          type: 'appointment_confirmed',
          related_id: id,
          related_type: 'appointment',
        });
      }

      await createAuditLog({ userId: req.user.id, action: 'CREATE_APPOINTMENT', tableName: 'appointments', recordId: id, ipAddress: getClientIp(req) });
      return successResponse(res, { id }, 'Appointment booked successfully', 201);
    } catch (error) { next(error); }
  },

  updateStatus: async (req, res, next) => {
    try {
      const { status, cancellation_reason, notes } = req.body;
      const apt = await AppointmentModel.findById(req.params.id);
      if (!apt) return errorResponse(res, 'Appointment not found', 404);

      const validTransitions = {
        scheduled: ['confirmed', 'cancelled'],
        confirmed: ['checked_in', 'cancelled'],
        checked_in: ['waiting'],
        waiting: ['consultation'],
        consultation: ['laboratory', 'pharmacy', 'billing', 'completed'],
        laboratory: ['pharmacy', 'billing', 'completed'],
        pharmacy: ['billing', 'completed'],
        billing: ['completed'],
      };

      if (validTransitions[apt.status] && !validTransitions[apt.status].includes(status)) {
        return errorResponse(res, `Cannot transition from ${apt.status} to ${status}`, 400);
      }

      await AppointmentModel.updateStatus(req.params.id, status, { cancellation_reason, notes });

      // Send notification on cancel
      if (status === 'cancelled') {
        const [patientData] = await db.execute('SELECT u.id as user_id FROM patients p JOIN users u ON p.user_id = u.id WHERE p.id = ?', [apt.patient_id]);
        if (patientData.length) {
          await NotificationModel.create({
            user_id: patientData[0].user_id,
            title: 'Appointment Cancelled',
            message: `Your appointment on ${apt.appointment_date} has been cancelled. ${cancellation_reason ? 'Reason: ' + cancellation_reason : ''}`,
            type: 'appointment_cancelled',
            related_id: apt.id,
            related_type: 'appointment',
          });
        }
      }

      await createAuditLog({ userId: req.user.id, action: `APPOINTMENT_${status.toUpperCase()}`, tableName: 'appointments', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, `Appointment status updated to ${status}`);
    } catch (error) { next(error); }
  },

  reschedule: async (req, res, next) => {
    try {
      const { appointment_date, appointment_time } = req.body;
      const apt = await AppointmentModel.findById(req.params.id);
      if (!apt) return errorResponse(res, 'Appointment not found', 404);
      if (['completed', 'cancelled'].includes(apt.status)) {
        return errorResponse(res, 'Cannot reschedule completed or cancelled appointments', 400);
      }

      const hasConflict = await AppointmentModel.checkConflict(apt.doctor_id, appointment_date, appointment_time, req.params.id);
      if (hasConflict) return errorResponse(res, 'This time slot is already booked.', 409);

      await AppointmentModel.reschedule(req.params.id, { appointment_date, appointment_time });
      await createAuditLog({ userId: req.user.id, action: 'RESCHEDULE_APPOINTMENT', tableName: 'appointments', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Appointment rescheduled successfully');
    } catch (error) { next(error); }
  },

  getTodayQueue: async (req, res, next) => {
    try {
      let doctorId = null;
      if (req.user.role === 'doctor') {
        const doctor = await DoctorModel.findByUserId(req.user.id);
        doctorId = doctor?.id;
      } else if (req.query.doctor_id) {
        doctorId = req.query.doctor_id;
      }
      const queue = await AppointmentModel.getTodayQueue(doctorId);
      return successResponse(res, queue);
    } catch (error) { next(error); }
  },
};

module.exports = AppointmentController;
