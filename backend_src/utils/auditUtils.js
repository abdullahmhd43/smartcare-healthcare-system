const db = require('../config/db');
const logger = require('./logger');

/**
 * Create audit log entry
 */
const createAuditLog = async ({
  userId = null,
  action,
  tableName = null,
  recordId = null,
  oldValues = null,
  newValues = null,
  ipAddress = null,
  userAgent = null,
  status = 'success',
}) => {
  try {
    await db.execute(
      `INSERT INTO audit_logs 
        (user_id, action, table_name, record_id, old_values, new_values, ip_address, user_agent, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        action,
        tableName,
        recordId,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        ipAddress,
        userAgent,
        status,
      ]
    );
  } catch (error) {
    logger.error('Audit log creation failed:', error.message);
  }
};

/**
 * Get client IP address
 */
const getClientIp = (req) => {
  return (
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.headers['x-real-ip'] ||
    req.connection?.remoteAddress ||
    req.ip ||
    'unknown'
  );
};

module.exports = { createAuditLog, getClientIp };
