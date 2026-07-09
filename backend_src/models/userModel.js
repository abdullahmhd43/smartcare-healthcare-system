const db = require('../config/db');

const UserModel = {
  /**
   * Find user by email
   */
  findByEmail: async (email) => {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
      [email]
    );
    return rows[0] || null;
  },

  /**
   * Find user by ID
   */
  findById: async (id) => {
    const [rows] = await db.execute(
      'SELECT id, name, email, role, phone, gender, date_of_birth, address, profile_image, is_active, email_verified, last_login, created_at FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] || null;
  },

  /**
   * Create new user
   */
  create: async ({ name, email, password, role, phone, gender, date_of_birth, address }) => {
    const [result] = await db.execute(
      `INSERT INTO users (name, email, password, role, phone, gender, date_of_birth, address) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, password, role || 'patient', phone || null, gender || null, date_of_birth || null, address || null]
    );
    return result.insertId;
  },

  /**
   * Update last login
   */
  updateLastLogin: async (id) => {
    await db.execute(
      'UPDATE users SET last_login = NOW() WHERE id = ?',
      [id]
    );
  },

  /**
   * Update reset token
   */
  setResetToken: async (email, token, expires) => {
    await db.execute(
      'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE email = ?',
      [token, expires, email]
    );
  },

  /**
   * Find user by reset token
   */
  findByResetToken: async (token) => {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE reset_token = ? AND reset_token_expires > NOW() LIMIT 1',
      [token]
    );
    return rows[0] || null;
  },

  /**
   * Update password and clear reset token
   */
  updatePassword: async (id, hashedPassword) => {
    await db.execute(
      'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
      [hashedPassword, id]
    );
  },

  /**
   * Update profile
   */
  updateProfile: async (id, data) => {
    const fields = [];
    const values = [];
    const allowed = ['name', 'phone', 'gender', 'date_of_birth', 'address', 'profile_image'];
    
    allowed.forEach((field) => {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field]);
      }
    });

    if (!fields.length) return false;
    values.push(id);
    await db.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    return true;
  },

  /**
   * Get all users with pagination
   */
  getAll: async ({ role, is_active, search, limit, offset }) => {
    let query = `SELECT id, name, email, role, phone, is_active, last_login, created_at FROM users WHERE 1=1`;
    const params = [];

    if (role) { query += ' AND role = ?'; params.push(role); }
    if (is_active !== undefined) { query += ' AND is_active = ?'; params.push(is_active); }
    if (search) {
      query += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    const [countRows] = await db.execute(
      query.replace('SELECT id, name, email, role, phone, is_active, last_login, created_at', 'SELECT COUNT(*) as total'),
      params
    );
    const total = countRows[0].total;

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await db.execute(query, params);
    return { rows, total };
  },

  /**
   * Toggle user active status
   */
  toggleActive: async (id, status) => {
    await db.execute('UPDATE users SET is_active = ? WHERE id = ?', [status, id]);
  },

  /**
   * Delete user
   */
  delete: async (id) => {
    await db.execute('DELETE FROM users WHERE id = ?', [id]);
  },
};

module.exports = UserModel;
