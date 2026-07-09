const db = require('../config/db');

const DepartmentModel = {
  getAll: async ({ search, is_active, limit, offset }) => {
    let query = `
      SELECT d.*, u.name as head_doctor_name, COUNT(doc.id) as doctor_count
      FROM departments d
      LEFT JOIN doctors doc ON doc.department_id = d.id
      LEFT JOIN doctors hd ON d.head_doctor_id = hd.id
      LEFT JOIN users u ON hd.user_id = u.id
      WHERE 1=1`;
    const params = [];

    if (is_active !== undefined) { query += ' AND d.is_active = ?'; params.push(is_active); }
    if (search) {
      query += ' AND d.name LIKE ?';
      params.push(`%${search}%`);
    }
    query += ' GROUP BY d.id ORDER BY d.name';

    const [countRows] = await db.execute(
      `SELECT COUNT(*) as total FROM departments WHERE 1=1${is_active !== undefined ? ' AND is_active = ?' : ''}${search ? ' AND name LIKE ?' : ''}`,
      params.slice(0, -2).concat(params.slice(-2, params.length - (limit !== undefined ? 2 : 0)))
    );

    if (limit !== undefined) {
      query += ' LIMIT ? OFFSET ?';
      params.push(limit, offset);
    }

    const [rows] = await db.execute(query, params);
    return { rows, total: rows.length };
  },

  findById: async (id) => {
    const [rows] = await db.execute(
      `SELECT d.*, u.name as head_doctor_name 
       FROM departments d
       LEFT JOIN doctors hd ON d.head_doctor_id = hd.id
       LEFT JOIN users u ON hd.user_id = u.id
       WHERE d.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  create: async ({ name, description }) => {
    const [result] = await db.execute(
      'INSERT INTO departments (name, description) VALUES (?, ?)',
      [name, description || null]
    );
    return result.insertId;
  },

  update: async (id, { name, description, head_doctor_id, is_active }) => {
    await db.execute(
      'UPDATE departments SET name = ?, description = ?, head_doctor_id = ?, is_active = ? WHERE id = ?',
      [name, description || null, head_doctor_id || null, is_active, id]
    );
  },

  delete: async (id) => {
    await db.execute('DELETE FROM departments WHERE id = ?', [id]);
  },
};

module.exports = DepartmentModel;
