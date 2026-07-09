const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const UserModel = require('../models/userModel');
const db = require('../config/db');
const { generateTokens, verifyRefreshToken } = require('../utils/jwtUtils');
const { sendPasswordResetEmail, sendWelcomeEmail } = require('../utils/emailUtils');
const { successResponse, errorResponse } = require('../utils/responseUtils');
const { createAuditLog, getClientIp } = require('../utils/auditUtils');
const logger = require('../utils/logger');

const AuthController = {
  /**
   * POST /api/auth/register
   */
  register: async (req, res, next) => {
    try {
      const { name, email, password, role, phone, gender, date_of_birth } = req.body;

      // Check if email already exists
      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return errorResponse(res, 'An account with this email already exists.', 409);
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user
      const userId = await UserModel.create({
        name,
        email,
        password: hashedPassword,
        role: role || 'patient',
        phone,
        gender,
        date_of_birth,
      });

      // Create patient profile if role is patient
      if ((role || 'patient') === 'patient') {
        const patientCode = `PAT${String(userId).padStart(6, '0')}`;
        await db.execute(
          'INSERT INTO patients (user_id, patient_code) VALUES (?, ?)',
          [userId, patientCode]
        );
      }

      // Create staff record for other roles
      if (['receptionist', 'nurse', 'lab_staff', 'pharmacist'].includes(role)) {
        const employeeId = `EMP${String(userId).padStart(6, '0')}`;
        await db.execute(
          'INSERT INTO staff (user_id, employee_id) VALUES (?, ?)',
          [userId, employeeId]
        );
      }

      // Audit log
      await createAuditLog({
        userId,
        action: 'REGISTER',
        tableName: 'users',
        recordId: userId,
        newValues: { name, email, role },
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent'],
      });

      // Send welcome email (non-blocking)
      sendWelcomeEmail(email, name).catch(() => {});

      return successResponse(
        res,
        { userId, role: role || 'patient' },
        'Account created successfully.',
        201
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/login
   */
  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;

      // Find user
      const user = await UserModel.findByEmail(email);
      if (!user) {
        await createAuditLog({
          action: 'LOGIN_FAILED',
          newValues: { email },
          ipAddress: getClientIp(req),
          status: 'failed',
        });
        return errorResponse(res, 'Invalid email or password.', 401);
      }

      // Check if active
      if (!user.is_active) {
        return errorResponse(res, 'Your account has been deactivated. Please contact admin.', 403);
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        await createAuditLog({
          userId: user.id,
          action: 'LOGIN_FAILED',
          ipAddress: getClientIp(req),
          status: 'failed',
        });
        return errorResponse(res, 'Invalid email or password.', 401);
      }

      // Generate tokens
      const { accessToken, refreshToken } = generateTokens(user);

      // Update last login
      await UserModel.updateLastLogin(user.id);

      // Audit log
      await createAuditLog({
        userId: user.id,
        action: 'LOGIN',
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent'],
      });

      return successResponse(res, {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          profile_image: user.profile_image,
        },
        accessToken,
        refreshToken,
      }, 'Login successful.');
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/logout
   */
  logout: async (req, res, next) => {
    try {
      await createAuditLog({
        userId: req.user.id,
        action: 'LOGOUT',
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent'],
      });
      return successResponse(res, null, 'Logged out successfully.');
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/refresh-token
   */
  refreshToken: async (req, res, next) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return errorResponse(res, 'Refresh token required.', 400);
      }

      const decoded = verifyRefreshToken(refreshToken);
      if (!decoded) {
        return errorResponse(res, 'Invalid or expired refresh token.', 401);
      }

      const user = await UserModel.findById(decoded.id);
      if (!user || !user.is_active) {
        return errorResponse(res, 'User not found or inactive.', 401);
      }

      const { accessToken, refreshToken: newRefreshToken } = generateTokens(user);
      return successResponse(res, { accessToken, refreshToken: newRefreshToken }, 'Token refreshed.');
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/forgot-password
   */
  forgotPassword: async (req, res, next) => {
    try {
      const { email } = req.body;
      const user = await UserModel.findByEmail(email);

      // Always return success to prevent email enumeration
      if (!user) {
        return successResponse(res, null, 'If an account exists, a reset link has been sent.');
      }

      const resetToken = uuidv4();
      const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await UserModel.setResetToken(email, resetToken, resetExpires);

      await sendPasswordResetEmail(email, user.name, resetToken);

      await createAuditLog({
        userId: user.id,
        action: 'FORGOT_PASSWORD',
        ipAddress: getClientIp(req),
      });

      return successResponse(res, null, 'If an account exists, a reset link has been sent.');
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/reset-password
   */
  resetPassword: async (req, res, next) => {
    try {
      const { token, password } = req.body;
      const user = await UserModel.findByResetToken(token);

      if (!user) {
        return errorResponse(res, 'Invalid or expired reset token.', 400);
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      await UserModel.updatePassword(user.id, hashedPassword);

      await createAuditLog({
        userId: user.id,
        action: 'RESET_PASSWORD',
        ipAddress: getClientIp(req),
      });

      return successResponse(res, null, 'Password reset successfully. Please login.');
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /api/auth/change-password
   */
  changePassword: async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;

      const user = await UserModel.findByEmail(req.user.email);
      const isValid = await bcrypt.compare(currentPassword, user.password);

      if (!isValid) {
        return errorResponse(res, 'Current password is incorrect.', 400);
      }

      if (currentPassword === newPassword) {
        return errorResponse(res, 'New password must be different from current password.', 400);
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await UserModel.updatePassword(req.user.id, hashedPassword);

      await createAuditLog({
        userId: req.user.id,
        action: 'CHANGE_PASSWORD',
        ipAddress: getClientIp(req),
      });

      return successResponse(res, null, 'Password changed successfully.');
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/auth/me
   */
  getProfile: async (req, res, next) => {
    try {
      const user = await UserModel.findById(req.user.id);
      if (!user) return errorResponse(res, 'User not found.', 404);

      // Get role-specific profile
      let roleProfile = null;
      if (req.user.role === 'patient') {
        const [rows] = await db.execute(
          'SELECT * FROM patients WHERE user_id = ?',
          [req.user.id]
        );
        roleProfile = rows[0] || null;
      } else if (req.user.role === 'doctor') {
        const [rows] = await db.execute(
          `SELECT d.*, dep.name as department_name 
           FROM doctors d 
           LEFT JOIN departments dep ON d.department_id = dep.id 
           WHERE d.user_id = ?`,
          [req.user.id]
        );
        roleProfile = rows[0] || null;
      }

      return successResponse(res, { ...user, roleProfile }, 'Profile retrieved.');
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /api/auth/profile
   */
  updateProfile: async (req, res, next) => {
    try {
      const { name, phone, gender, date_of_birth, address } = req.body;
      const updateData = { name, phone, gender, date_of_birth, address };

      if (req.file) {
        updateData.profile_image = req.file.filename;
      }

      await UserModel.updateProfile(req.user.id, updateData);

      await createAuditLog({
        userId: req.user.id,
        action: 'UPDATE_PROFILE',
        tableName: 'users',
        recordId: req.user.id,
        ipAddress: getClientIp(req),
      });

      const updatedUser = await UserModel.findById(req.user.id);
      return successResponse(res, updatedUser, 'Profile updated successfully.');
    } catch (error) {
      next(error);
    }
  },
};

module.exports = AuthController;
