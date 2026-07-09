const db = require('../config/db');

const PatientModel = {
  getAll: async ({ search, limit, offset }) => {
    let query = `
      SELECT p.*, u.name, u.email, u.phone, u.profile_image, u.gender, u.date_of_birth, u.is_active
      FROM patients p
      JOIN users u ON p.user_id = u.id
      WHERE 1=1`;
    const params = [];

    if (search) {
      query += ' AND (u.name LIKE ? OR u.email LIKE ? OR p.patient_code LIKE ? OR u.phone LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    const countSQL = `SELECT COUNT(*) as total FROM patients p JOIN users u ON p.user_id = u.id WHERE 1=1${search ? ' AND (u.name LIKE ? OR u.email LIKE ? OR p.patient_code LIKE ? OR u.phone LIKE ?)' : ''}`;
    const [countRows] = await db.execute(countSQL, params);
    const total = countRows[0].total;

    query += ' ORDER BY u.name LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await db.execute(query, params);
    return { rows, total };
  },

  findById: async (id) => {
    const [rows] = await db.execute(
      `SELECT p.*, u.name, u.email, u.phone, u.profile_image, u.gender, u.date_of_birth, u.address
       FROM patients p JOIN users u ON p.user_id = u.id WHERE p.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  findByUserId: async (userId) => {
    const [rows] = await db.execute(
      `SELECT p.*, u.name, u.email, u.phone, u.profile_image, u.gender, u.date_of_birth, u.address
       FROM patients p JOIN users u ON p.user_id = u.id WHERE p.user_id = ?`,
      [userId]
    );
    return rows[0] || null;
  },

  update: async (id, data) => {
    const fields = [];
    const values = [];
    const allowed = ['blood_group', 'allergies', 'chronic_conditions',
                     'emergency_contact_name', 'emergency_contact_phone',
                     'insurance_provider', 'insurance_number'];
    allowed.forEach((field) => {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field]);
      }
    });
    if (!fields.length) return;
    values.push(id);
    await db.execute(`UPDATE patients SET ${fields.join(', ')} WHERE id = ?`, values);
  },

  getAppointmentHistory: async (patientId, limit, offset) => {
    const [rows] = await db.execute(
      `SELECT a.*, u.name as doctor_name, dep.name as department_name
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN users u ON d.user_id = u.id
       LEFT JOIN departments dep ON a.department_id = dep.id
       WHERE a.patient_id = ?
       ORDER BY a.appointment_date DESC, a.appointment_time DESC
       LIMIT ? OFFSET ?`,
      [patientId, limit, offset]
    );
    return rows;
  },

  getMedicalRecords: async (patientId) => {
    const [rows] = await db.execute(
      `SELECT mr.*, u.name as doctor_name, a.appointment_date
       FROM medical_records mr
       JOIN doctors d ON mr.doctor_id = d.id
       JOIN users u ON d.user_id = u.id
       JOIN appointments a ON mr.appointment_id = a.id
       WHERE mr.patient_id = ?
       ORDER BY a.appointment_date DESC`,
      [patientId]
    );
    return rows;
  },

  getLabResults: async (patientId) => {
    const [rows] = await db.execute(
      `SELECT lo.*, lt.name as test_name, lr.result_value, lr.status as result_status,
              lr.result_file, u.name as doctor_name
       FROM lab_orders lo
       JOIN lab_results lr ON lo.id = lr.lab_order_id
       JOIN lab_tests lt ON lr.lab_test_id = lt.id
       JOIN doctors d ON lo.doctor_id = d.id
       JOIN users u ON d.user_id = u.id
       WHERE lo.patient_id = ?
       ORDER BY lo.created_at DESC`,
      [patientId]
    );
    return rows;
  },
};

module.exports = PatientModel;
