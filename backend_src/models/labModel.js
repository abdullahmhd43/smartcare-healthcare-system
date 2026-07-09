const db = require('../config/db');

const LabModel = {
  getAllTests: async () => {
    const [rows] = await db.execute('SELECT * FROM lab_tests WHERE is_active = 1 ORDER BY name');
    return rows;
  },

  createOrder: async ({ appointment_id, patient_id, doctor_id, tests, priority, notes }) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const orderCode = `LAB${Date.now().toString().slice(-8)}`;
      const [result] = await connection.execute(
        'INSERT INTO lab_orders (order_code, appointment_id, patient_id, doctor_id, priority, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [orderCode, appointment_id, patient_id, doctor_id, priority || 'normal', notes || null]
      );
      const orderId = result.insertId;

      // Create result slots for each test
      if (tests && tests.length) {
        const values = tests.map(() => '(?, ?)').join(', ');
        await connection.execute(
          `INSERT INTO lab_results (lab_order_id, lab_test_id) VALUES ${values}`,
          tests.flatMap(t => [orderId, t])
        );
      }

      await connection.commit();
      return orderId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  getOrders: async ({ patient_id, doctor_id, status, priority, limit, offset }) => {
    let query = `
      SELECT lo.*, u_p.name as patient_name, p.patient_code, u_d.name as doctor_name,
             a.appointment_date
      FROM lab_orders lo
      JOIN patients p ON lo.patient_id = p.id
      JOIN users u_p ON p.user_id = u_p.id
      JOIN doctors d ON lo.doctor_id = d.id
      JOIN users u_d ON d.user_id = u_d.id
      JOIN appointments a ON lo.appointment_id = a.id
      WHERE 1=1`;
    const params = [];

    if (patient_id) { query += ' AND lo.patient_id = ?'; params.push(patient_id); }
    if (doctor_id) { query += ' AND lo.doctor_id = ?'; params.push(doctor_id); }
    if (status) { query += ' AND lo.status = ?'; params.push(status); }
    if (priority) { query += ' AND lo.priority = ?'; params.push(priority); }

    const [countRows] = await db.execute(
      query.replace(/SELECT[\s\S]+?FROM/, 'SELECT COUNT(*) as total FROM').replace(/ORDER BY[\s\S]+/, ''),
      params
    );
    const total = countRows[0]?.total || 0;

    query += ' ORDER BY lo.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await db.execute(query, params);
    return { rows, total };
  },

  findOrderById: async (id) => {
    const [orders] = await db.execute(
      `SELECT lo.*, u_p.name as patient_name, u_d.name as doctor_name
       FROM lab_orders lo
       JOIN patients p ON lo.patient_id = p.id
       JOIN users u_p ON p.user_id = u_p.id
       JOIN doctors d ON lo.doctor_id = d.id
       JOIN users u_d ON d.user_id = u_d.id
       WHERE lo.id = ?`,
      [id]
    );
    if (!orders.length) return null;

    const [results] = await db.execute(
      `SELECT lr.*, lt.name as test_name, lt.normal_range, lt.unit as test_unit
       FROM lab_results lr
       JOIN lab_tests lt ON lr.lab_test_id = lt.id
       WHERE lr.lab_order_id = ?`,
      [id]
    );
    return { ...orders[0], results };
  },

  updateResult: async (resultId, { result_value, result_unit, status, remarks, result_file, tested_by }) => {
    await db.execute(
      `UPDATE lab_results SET result_value = ?, result_unit = ?, status = ?, remarks = ?, 
       result_file = ?, tested_by = ?, tested_at = NOW() WHERE id = ?`,
      [result_value, result_unit || null, status || 'normal', remarks || null,
       result_file || null, tested_by, resultId]
    );
  },

  updateOrderStatus: async (orderId, status, staffId = null) => {
    await db.execute(
      'UPDATE lab_orders SET status = ?, lab_staff_id = COALESCE(?, lab_staff_id) WHERE id = ?',
      [status, staffId, orderId]
    );
  },
};

module.exports = LabModel;
