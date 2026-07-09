const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  changePasswordValidator,
} = require('../validators/authValidator');

// Public routes
router.post('/register', registerValidator, AuthController.register);
router.post('/login', loginValidator, AuthController.login);
router.post('/forgot-password', forgotPasswordValidator, AuthController.forgotPassword);
router.post('/reset-password', resetPasswordValidator, AuthController.resetPassword);
router.post('/refresh-token', AuthController.refreshToken);

// Protected routes
router.post('/logout', authenticate, AuthController.logout);
router.get('/me', authenticate, AuthController.getProfile);
router.put('/profile', authenticate, upload.single('profile_image'), AuthController.updateProfile);
router.put('/change-password', authenticate, changePasswordValidator, AuthController.changePassword);

module.exports = router;
