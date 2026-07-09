const bcrypt = require('bcryptjs');
const DoctorModel = require('../models/doctorModel');
const UserModel = require('../models/userModel');
const { successResponse, errorResponse, getPagination, getPaginationMeta } = require('../utils/responseUtils');
const { createAuditLog, getClientIp } = require('../utils/auditUtils');
const db = require('../config/db');

const DoctorController = {
  getAll: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const { rows, total } = await DoctorModel.getAll({
        department_id: req.query.department_id,
        is_available: req.query.is_available,
        search: req.query.search,
        limit, offset,
      });
      return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const doctor = await DoctorModel.findById(req.params.id);
      if (!doctor) return errorResponse(res, 'Doctor not found', 404);
      const schedules = await DoctorModel.getSchedules(req.params.id);
      return successResponse(res, { ...doctor, schedules });
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const { name, email, password, phone, gender, date_of_birth, ...doctorData } = req.body;
      const existing = await UserModel.findByEmail(email);
      if (existing) return errorResponse(res, 'Email already exists', 409);

      const hashedPassword = await bcrypt.hash(password || 'Doctor@123', 12);
      const userId = await UserModel.create({ name, email, password: hashedPassword, role: 'doctor', phone, gender, date_of_birth });
      const doctorId = await DoctorModel.create(userId, doctorData);

      await createAuditLog({ userId: req.user.id, action: 'CREATE_DOCTOR', tableName: 'doctors', recordId: doctorId, ipAddress: getClientIp(req) });
      return successResponse(res, { userId, doctorId }, 'Doctor created successfully', 201);
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const doctor = await DoctorModel.findById(req.params.id);
      if (!doctor) return errorResponse(res, 'Doctor not found', 404);

      const { name, phone, gender, date_of_birth, address, ...doctorData } = req.body;
      if (name || phone || gender || date_of_birth || address) {
        await UserModel.updateProfile(doctor.user_id, { name, phone, gender, date_of_birth, address });
      }
      await DoctorModel.update(req.params.id, doctorData);

      await createAuditLog({ userId: req.user.id, action: 'UPDATE_DOCTOR', tableName: 'doctors', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Doctor updated successfully');
    } catch (error) { next(error); }
  },

  setSchedule: async (req, res, next) => {
    try {
      const { schedules } = req.body;
      const doctor = await DoctorModel.findById(req.params.id);
      if (!doctor) return errorResponse(res, 'Doctor not found', 404);

      for (const schedule of schedules) {
        await DoctorModel.setSchedule(req.params.id, schedule);
      }
      return successResponse(res, null, 'Schedule updated successfully');
    } catch (error) { next(error); }
  },

  getAvailableSlots: async (req, res, next) => {
    try {
      const { date } = req.query;
      if (!date) return errorResponse(res, 'Date is required', 400);
      const slots = await DoctorModel.getAvailableSlots(req.params.id, date);
      return successResponse(res, slots);
    } catch (error) { next(error); }
  },

  getMyProfile: async (req, res, next) => {
    try {
      const doctor = await DoctorModel.findByUserId(req.user.id);
      if (!doctor) return errorResponse(res, 'Doctor profile not found', 404);
      const schedules = await DoctorModel.getSchedules(doctor.id);
      const fullDoctor = await DoctorModel.findById(doctor.id);
      return successResponse(res, { ...fullDoctor, schedules });
    } catch (error) { next(error); }
  },
};

module.exports = DoctorController;
