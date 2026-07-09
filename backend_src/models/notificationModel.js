const db = require('../config/db');

const NotificationModel = {
  create: async ({ user_id, title, message, type, related_id, related_type }) => {
    const [result] = await db.execute(
      `INSERT INTO notifications (user_id, title, message, type, related_id, related_type)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user_id, title, message, type || 'general', related_id || null, related_type || null]
    );
    return result.insertId;
  },

  createBulk: async (notifications) => {
    if (!notifications.length) return;
    const values = notifications.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
    const params = notifications.flatMap(n => [n.user_id, n.title, n.message, n.type || 'general', n.related_id || null, n.related_type || null]);
    await db.execute(
      `INSERT INTO notifications (user_id, title, message, type, related_id, related_type) VALUES ${values}`,
      params
    );
  },

  getByUser: async (userId, { is_read, limit, offset }) => {
    let query = 'SELECT * FROM notifications WHERE user_id = ?';
    const params = [userId];
    if (is_read !== undefined) { query += ' AND is_read = ?'; params.push(is_read); }
    
    const [countRows] = await db.execute(query.replace('SELECT *', 'SELECT COUNT(*) as total'), params);
    const total = countRows[0].total;

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await db.execute(query, params);
    return { rows, total };
  },

  markRead: async (id, userId) => {
    await db.execute('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]);
  },

  markAllRead: async (userId) => {
    await db.execute('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
  },

  getUnreadCount: async (userId) => {
    const [rows] = await db.execute(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
      [userId]
    );
    return rows[0].count;
  },

  delete: async (id, userId) => {
    await db.execute('DELETE FROM notifications WHERE id = ? AND user_id = ?', [id, userId]);
  },
};

module.exports = NotificationModel;
