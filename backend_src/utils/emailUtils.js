const nodemailer = require('nodemailer');
const logger = require('./logger');

const isEmailConfigured = () =>
  !!(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send password reset email
 */
const sendPasswordResetEmail = async (email, name, resetToken) => {
  if (!isEmailConfigured()) {
    logger.warn('⚠️  Email not configured — skipping password reset email. Set EMAIL_HOST, EMAIL_USER, EMAIL_PASS in .env');
    // In dev, log the reset token so you can test without email
    if (process.env.NODE_ENV !== 'production') {
      logger.info(`[DEV] Password reset token for ${email}: ${resetToken}`);
    }
    return;
  }
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: 'Password Reset - Healthcare System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Password Reset Request</h2>
          <p>Hello ${name},</p>
          <p>You requested a password reset. Click the button below to reset your password:</p>
          <a href="${resetUrl}" style="background:#2563eb;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin:16px 0;">
            Reset Password
          </a>
          <p>This link expires in <strong>1 hour</strong>.</p>
          <p>If you didn't request this, please ignore this email.</p>
          <hr/>
          <small>SmartCare Healthcare System</small>
        </div>
      `,
    });
    logger.info(`Password reset email sent to ${email}`);
  } catch (error) {
    logger.error('Email send failed:', error.message);
    throw new Error('Failed to send email');
  }
};

/**
 * Send appointment reminder email
 */
const sendAppointmentReminderEmail = async (email, name, appointmentDetails) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: 'Appointment Reminder - Healthcare System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #16a34a;">Appointment Reminder</h2>
          <p>Hello ${name},</p>
          <p>This is a reminder for your upcoming appointment:</p>
          <div style="background:#f0fdf4;padding:16px;border-radius:8px;border-left:4px solid #16a34a;">
            <p><strong>Doctor:</strong> ${appointmentDetails.doctor}</p>
            <p><strong>Date:</strong> ${appointmentDetails.date}</p>
            <p><strong>Time:</strong> ${appointmentDetails.time}</p>
            <p><strong>Department:</strong> ${appointmentDetails.department}</p>
            <p><strong>Appointment Code:</strong> ${appointmentDetails.code}</p>
          </div>
          <p>Please arrive 15 minutes early.</p>
          <hr/>
          <small>SmartCare Healthcare System</small>
        </div>
      `,
    });
  } catch (error) {
    logger.error('Appointment reminder email failed:', error.message);
  }
};

/**
 * Send welcome email
 */
const sendWelcomeEmail = async (email, name) => {
  if (!isEmailConfigured()) {
    logger.warn('⚠️  Email not configured — skipping welcome email. Set EMAIL_HOST, EMAIL_USER, EMAIL_PASS in .env');
    return;
  }
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: 'Welcome to SmartCare Healthcare System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Welcome to SmartCare!</h2>
          <p>Hello ${name},</p>
          <p>Your account has been successfully created. You can now log in and book appointments.</p>
          <a href="${process.env.FRONTEND_URL}/login" style="background:#2563eb;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin:16px 0;">
            Login Now
          </a>
          <hr/>
          <small>SmartCare Healthcare System</small>
        </div>
      `,
    });
  } catch (error) {
    logger.error('Welcome email failed:', error.message);
  }
};

module.exports = {
  sendPasswordResetEmail,
  sendAppointmentReminderEmail,
  sendWelcomeEmail,
};
