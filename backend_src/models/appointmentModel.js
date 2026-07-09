const db = require('../config/db');

const AppointmentModel = {
  getAll: async ({ patient_id, doctor_id, department_id, status, date_from, date_to, appointment_type, search, limit, offset }) => {
    let query = `
      SELECT a.*, 
             u_p.name as patient_name, p.patient_code,
             u_d.name as doctor_name, d.specialization,
             dep.name as department_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u_p ON p.user_id = u_p.id
      JOIN doctors d ON a.doctor_id = d.id
      JOIN users u_d ON d.user_id = u_d.id
      LEFT JOIN departments dep ON a.department_id = dep.id
      WHERE 1=1`;
    const params = [];

    if (patient_id) { query += ' AND a.patient_id = ?'; params.push(patient_id); }
    if (doctor_id) { query += ' AND a.doctor_id = ?'; params.push(doctor_id); }
    if (department_id) { query += ' AND a.department_id = ?'; params.push(department_id); }
    if (status) { query += ' AND a.status = ?'; params.push(status); }
    if (appointment_type) { query += ' AND a.appointment_type = ?'; params.push(appointment_type); }
    if (date_from) { query += ' AND a.appointment_date >= ?'; params.push(date_from); }
    if (date_to) { query += ' AND a.appointment_date <= ?'; params.push(date_to); }
    if (search) {
      query += ' AND (u_p.name LIKE ? OR p.patient_code LIKE ? OR a.appointment_code LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    const countSQL = query.replace(/SELECT[\s\S]+?FROM/, 'SELECT COUNT(*) as total FROM').replace(/ORDER BY[\s\S]+/, '');
    const [countRows] = await db.execute(countSQL, params);
    const total = countRows[0]?.total || 0;

    query += ' ORDER BY a.appointment_date DESC, a.appointment_time DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await db.execute(query, params);
    return { rows, total };
  },

  findById: async (id) => {
    const [rows] = await db.execute(
      `SELECT a.*, 
              u_p.name as patient_name, u_p.phone as patient_phone, p.patient_code,
              u_d.name as doctor_name, d.specialization, d.consultation_fee,
              dep.name as department_name
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN users u_p ON p.user_id = u_p.id
       JOIN doctors d ON a.doctor_id = d.id
       JOIN users u_d ON d.user_id = u_d.id
       LEFT JOIN departments dep ON a.department_id = dep.id
       WHERE a.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  create: async (data) => {
    const aptCode = `APT${Date.now().toString().slice(-8)}`;
    const [result] = await db.execute(
      `INSERT INTO appointments 
        (appointment_code, patient_id, doctor_id, department_id, appointment_date, appointment_time, 
         appointment_type, chief_complaint, notes, booked_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [aptCode, data.patient_id, data.doctor_id, data.department_id || null,
       data.appointment_date, data.appointment_time, data.appointment_type || 'regular',
       data.chief_complaint || null, data.notes || null, data.booked_by || null]
    );
    return result.insertId;
  },

  updateStatus: async (id, status, extra = {}) => {
    const fields = ['status = ?'];
    const values = [status];

    if (status === 'checked_in') { fields.push('check_in_time = NOW()'); }
    if (status === 'consultation') { fields.push('consultation_start = NOW()'); }
    if (status === 'completed') { fields.push('consultation_end = NOW()'); }
    if (extra.cancellation_reason) { fields.push('cancellation_reason = ?'); values.push(extra.cancellation_reason); }
    if (extra.notes) { fields.push('notes = ?'); values.push(extra.notes); }

    values.push(id);
    await db.execute(`UPDATE appointments SET ${fields.join(', ')} WHERE id = ?`, values);
  },

  reschedule: async (id, { appointment_date, appointment_time }) => {
    await db.execute(
      'UPDATE appointments SET appointment_date = ?, appointment_time = ?, status = "scheduled" WHERE id = ?',
      [appointment_date, appointment_time, id]
    );
  },

  getTodayQueue: async (doctorId = null) => {
    let query = `
      SELECT a.*, u_p.name as patient_name, p.patient_code,
             u_d.name as doctor_name, d.specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u_p ON p.user_id = u_p.id
      JOIN doctors d ON a.doctor_id = d.id
      JOIN users u_d ON d.user_id = u_d.id
      WHERE a.appointment_date = CURDATE() 
        AND a.status NOT IN ('cancelled', 'no_show', 'completed')`;
    const params = [];
    if (doctorId) { query += ' AND a.doctor_id = ?'; params.push(doctorId); }
    query += ' ORDER BY a.appointment_time ASC';
    const [rows] = await db.execute(query, params);
    return rows;
  },

  checkConflict: async (doctor_id, appointment_date, appointment_time, excludeId = null) => {
    let query = `SELECT id FROM appointments 
                 WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? 
                   AND status NOT IN ('cancelled','no_show')`;
    const params = [doctor_id, appointment_date, appointment_time];
    if (excludeId) { query += ' AND id != ?'; params.push(excludeId); }
    const [rows] = await db.execute(query, params);
    return rows.length > 0;
  },
};

module.exports = AppointmentModel;
