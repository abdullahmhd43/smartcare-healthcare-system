const db = require('../config/db');

const InvoiceModel = {
  create: async ({ appointment_id, patient_id, consultation_fee, lab_fee, medicine_fee, other_charges, discount, tax, insurance_provider, insurance_claim_number, notes }) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const total_amount = (parseFloat(consultation_fee || 0) + parseFloat(lab_fee || 0) +
        parseFloat(medicine_fee || 0) + parseFloat(other_charges || 0) +
        parseFloat(tax || 0)) - parseFloat(discount || 0);

      const invoiceCode = `INV${Date.now().toString().slice(-8)}`;
      const [result] = await connection.execute(
        `INSERT INTO invoices 
          (invoice_code, appointment_id, patient_id, consultation_fee, lab_fee, medicine_fee, 
           other_charges, discount, tax, total_amount, balance, insurance_provider, insurance_claim_number, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [invoiceCode, appointment_id, patient_id, consultation_fee || 0, lab_fee || 0,
         medicine_fee || 0, other_charges || 0, discount || 0, tax || 0,
         total_amount, total_amount, insurance_provider || null,
         insurance_claim_number || null, notes || null]
      );
      await connection.commit();
      return result.insertId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  findById: async (id) => {
    const [rows] = await db.execute(
      `SELECT inv.*, u_p.name as patient_name, u_p.email as patient_email, u_p.phone as patient_phone,
              a.appointment_date, a.appointment_time
       FROM invoices inv
       JOIN patients p ON inv.patient_id = p.id
       JOIN users u_p ON p.user_id = u_p.id
       JOIN appointments a ON inv.appointment_id = a.id
       WHERE inv.id = ?`,
      [id]
    );
    if (!rows.length) return null;

    const [payments] = await db.execute(
      'SELECT * FROM payments WHERE invoice_id = ? ORDER BY payment_date DESC',
      [id]
    );
    return { ...rows[0], payments };
  },

  getAll: async ({ patient_id, payment_status, date_from, date_to, limit, offset }) => {
    let query = `
      SELECT inv.*, u_p.name as patient_name, a.appointment_date
      FROM invoices inv
      JOIN patients p ON inv.patient_id = p.id
      JOIN users u_p ON p.user_id = u_p.id
      JOIN appointments a ON inv.appointment_id = a.id
      WHERE 1=1`;
    const params = [];

    if (patient_id) { query += ' AND inv.patient_id = ?'; params.push(patient_id); }
    if (payment_status) { query += ' AND inv.payment_status = ?'; params.push(payment_status); }
    if (date_from) { query += ' AND inv.created_at >= ?'; params.push(date_from); }
    if (date_to) { query += ' AND inv.created_at <= ?'; params.push(date_to); }

    const [countRows] = await db.execute(
      query.replace(/SELECT[\s\S]+?FROM/, 'SELECT COUNT(*) as total FROM').replace(/ORDER BY[\s\S]+/, ''),
      params
    );
    const total = countRows[0]?.total || 0;

    query += ' ORDER BY inv.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await db.execute(query, params);
    return { rows, total };
  },

  recordPayment: async (invoiceId, { amount, payment_method, transaction_id, received_by, notes }) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      await connection.execute(
        'INSERT INTO payments (invoice_id, amount, payment_method, transaction_id, received_by, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [invoiceId, amount, payment_method, transaction_id || null, received_by || null, notes || null]
      );

      const [invoice] = await connection.execute('SELECT * FROM invoices WHERE id = ? FOR UPDATE', [invoiceId]);
      const newPaid = parseFloat(invoice[0].paid_amount) + parseFloat(amount);
      const newBalance = parseFloat(invoice[0].total_amount) - newPaid;
      const newStatus = newBalance <= 0 ? 'paid' : newPaid > 0 ? 'partial' : 'pending';

      await connection.execute(
        'UPDATE invoices SET paid_amount = ?, balance = ?, payment_status = ?, payment_method = ? WHERE id = ?',
        [newPaid, Math.max(0, newBalance), newStatus, payment_method, invoiceId]
      );

      await connection.commit();
      return { paid: newPaid, balance: Math.max(0, newBalance), status: newStatus };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  getRevenueStats: async (period = 'monthly') => {
    let groupBy, dateFormat;
    if (period === 'daily') { groupBy = 'DATE(created_at)'; dateFormat = '%Y-%m-%d'; }
    else if (period === 'weekly') { groupBy = 'YEARWEEK(created_at)'; dateFormat = '%Y-%u'; }
    else { groupBy = 'DATE_FORMAT(created_at, "%Y-%m")'; dateFormat = '%Y-%m'; }

    const [rows] = await db.execute(
      `SELECT DATE_FORMAT(created_at, '${dateFormat}') as period,
              COUNT(*) as total_invoices,
              SUM(total_amount) as total_revenue,
              SUM(paid_amount) as collected_revenue,
              SUM(balance) as pending_revenue
       FROM invoices
       WHERE payment_status != 'cancelled'
       GROUP BY ${groupBy}
       ORDER BY period DESC
       LIMIT 12`
    );
    return rows;
  },
};

module.exports = InvoiceModel;
