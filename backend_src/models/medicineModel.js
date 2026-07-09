const db = require('../config/db');

const MedicineModel = {
  getAll: async ({ search, category, low_stock, limit, offset }) => {
    let query = `SELECT * FROM medicines WHERE 1=1`;
    const params = [];

    if (search) {
      query += ' AND (name LIKE ? OR generic_name LIKE ? OR category LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (category) { query += ' AND category = ?'; params.push(category); }
    if (low_stock === 'true') { query += ' AND stock_quantity <= reorder_level'; }

    const [countRows] = await db.execute(
      query.replace('SELECT *', 'SELECT COUNT(*) as total'),
      params
    );
    const total = countRows[0].total;

    query += ' ORDER BY name LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await db.execute(query, params);
    return { rows, total };
  },

  findById: async (id) => {
    const [rows] = await db.execute('SELECT * FROM medicines WHERE id = ?', [id]);
    return rows[0] || null;
  },

  create: async (data) => {
    const [result] = await db.execute(
      `INSERT INTO medicines (name, generic_name, category, manufacturer, unit, price, stock_quantity, reorder_level, expiry_date, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.name, data.generic_name || null, data.category || null, data.manufacturer || null,
       data.unit || 'Tablet', data.price || 0, data.stock_quantity || 0, data.reorder_level || 10,
       data.expiry_date || null, data.description || null]
    );
    return result.insertId;
  },

  update: async (id, data) => {
    const fields = [];
    const values = [];
    const allowed = ['name','generic_name','category','manufacturer','unit','price','stock_quantity','reorder_level','expiry_date','description','is_active'];
    allowed.forEach(f => { if (data[f] !== undefined) { fields.push(`${f} = ?`); values.push(data[f]); } });
    if (!fields.length) return;
    values.push(id);
    await db.execute(`UPDATE medicines SET ${fields.join(', ')} WHERE id = ?`, values);
  },

  updateStock: async (id, quantity, operation = 'add') => {
    const op = operation === 'add' ? '+' : '-';
    await db.execute(
      `UPDATE medicines SET stock_quantity = stock_quantity ${op} ? WHERE id = ?`,
      [quantity, id]
    );
  },

  getLowStock: async () => {
    const [rows] = await db.execute(
      'SELECT * FROM medicines WHERE stock_quantity <= reorder_level AND is_active = 1 ORDER BY stock_quantity ASC'
    );
    return rows;
  },

  delete: async (id) => {
    await db.execute('DELETE FROM medicines WHERE id = ?', [id]);
  },
};

module.exports = MedicineModel;
