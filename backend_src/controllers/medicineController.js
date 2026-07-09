const MedicineModel = require('../models/medicineModel');
const { successResponse, errorResponse, getPagination, getPaginationMeta } = require('../utils/responseUtils');
const { createAuditLog, getClientIp } = require('../utils/auditUtils');

const MedicineController = {
  getAll: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const { rows, total } = await MedicineModel.getAll({
        search: req.query.search, category: req.query.category,
        low_stock: req.query.low_stock, limit, offset,
      });
      return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const med = await MedicineModel.findById(req.params.id);
      if (!med) return errorResponse(res, 'Medicine not found', 404);
      return successResponse(res, med);
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const id = await MedicineModel.create(req.body);
      await createAuditLog({ userId: req.user.id, action: 'CREATE_MEDICINE', tableName: 'medicines', recordId: id, ipAddress: getClientIp(req) });
      return successResponse(res, { id }, 'Medicine added successfully', 201);
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const med = await MedicineModel.findById(req.params.id);
      if (!med) return errorResponse(res, 'Medicine not found', 404);
      await MedicineModel.update(req.params.id, req.body);
      await createAuditLog({ userId: req.user.id, action: 'UPDATE_MEDICINE', tableName: 'medicines', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Medicine updated successfully');
    } catch (error) { next(error); }
  },

  updateStock: async (req, res, next) => {
    try {
      const { quantity, operation } = req.body;
      const med = await MedicineModel.findById(req.params.id);
      if (!med) return errorResponse(res, 'Medicine not found', 404);
      await MedicineModel.updateStock(req.params.id, quantity, operation);
      await createAuditLog({ userId: req.user.id, action: 'UPDATE_STOCK', tableName: 'medicines', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Stock updated successfully');
    } catch (error) { next(error); }
  },

  getLowStock: async (req, res, next) => {
    try {
      const meds = await MedicineModel.getLowStock();
      return successResponse(res, meds);
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try {
      await MedicineModel.delete(req.params.id);
      await createAuditLog({ userId: req.user.id, action: 'DELETE_MEDICINE', tableName: 'medicines', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Medicine deleted');
    } catch (error) { next(error); }
  },
};

module.exports = MedicineController;
