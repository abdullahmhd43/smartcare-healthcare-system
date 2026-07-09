const DepartmentModel = require('../models/departmentModel');
const { successResponse, errorResponse, getPagination, getPaginationMeta } = require('../utils/responseUtils');
const { createAuditLog, getClientIp } = require('../utils/auditUtils');

const DepartmentController = {
  getAll: async (req, res, next) => {
    try {
      const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
      const { rows, total } = await DepartmentModel.getAll({
        search: req.query.search,
        is_active: req.query.is_active !== undefined ? req.query.is_active : undefined,
        limit, offset,
      });
      return res.json({ success: true, data: rows, pagination: getPaginationMeta(total, page, limit) });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const dept = await DepartmentModel.findById(req.params.id);
      if (!dept) return errorResponse(res, 'Department not found', 404);
      return successResponse(res, dept);
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const id = await DepartmentModel.create(req.body);
      await createAuditLog({ userId: req.user.id, action: 'CREATE_DEPARTMENT', tableName: 'departments', recordId: id, ipAddress: getClientIp(req) });
      return successResponse(res, { id }, 'Department created successfully', 201);
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const dept = await DepartmentModel.findById(req.params.id);
      if (!dept) return errorResponse(res, 'Department not found', 404);
      await DepartmentModel.update(req.params.id, req.body);
      await createAuditLog({ userId: req.user.id, action: 'UPDATE_DEPARTMENT', tableName: 'departments', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Department updated successfully');
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try {
      const dept = await DepartmentModel.findById(req.params.id);
      if (!dept) return errorResponse(res, 'Department not found', 404);
      await DepartmentModel.delete(req.params.id);
      await createAuditLog({ userId: req.user.id, action: 'DELETE_DEPARTMENT', tableName: 'departments', recordId: req.params.id, ipAddress: getClientIp(req) });
      return successResponse(res, null, 'Department deleted successfully');
    } catch (error) { next(error); }
  },
};

module.exports = DepartmentController;
