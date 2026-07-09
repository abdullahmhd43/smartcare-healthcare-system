const db = require('../config/db');

const DoctorModel = {
  getAll: async ({ department_id, is_available, search, limit, offset }) => {
    let query = `
      SELECT d.*, u.name, u.email, u.phone, u.profile_image, u.is_active, u.gender,
             dep.name as department_name
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      LEFT JOIN departments dep ON d.department_id = dep.id
      WHERE u.is_active = 1`;
    const params = [];

    if (department_id) { query += ' AND d.department_id = ?'; params.push(department_id); }
    if (is_available !== undefined) { query += ' AND d.is_available = ?'; params.push(is_available); }
    if (search) {
      query += ' AND (u.name LIKE ? OR d.specialization LIKE ? OR dep.name LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    const countQuery = `SELECT COUNT(*) as total FROM doctors d JOIN users u ON d.user_id = u.id LEFT JOIN departments dep ON d.department_id = dep.id WHERE u.is_active = 1${department_id ? ' AND d.department_id = ?' : ''}${is_available !== undefined ? ' AND d.is_available = ?' : ''}${search ? ' AND (u.name LIKE ? OR d.specialization LIKE ? OR dep.name LIKE ?)' : ''}`;
    const [countRows] = await db.execute(countQuery, params);
    const total = countRows[0].total;

    query += ' ORDER BY u.name LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await db.execute(query, params);
    return { rows, total };
  },

  findById: async (id) => {
    const [rows] = await db.execute(
      `SELECT d.*, u.name, u.email, u.phone, u.profile_image, u.gender, u.date_of_birth,
              dep.name as department_name
       FROM doctors d
       JOIN users u ON d.user_id = u.id
       LEFT JOIN departments dep ON d.department_id = dep.id
       WHERE d.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  findByUserId: async (userId) => {
    const [rows] = await db.execute('SELECT * FROM doctors WHERE user_id = ?', [userId]);
    return rows[0] || null;
  },

  create: async (userId, { department_id, specialization, qualification, license_number, experience_years, consultation_fee, consultation_duration, bio, available_days }) => {
    const [result] = await db.execute(
      `INSERT INTO doctors (user_id, department_id, specialization, qualification, license_number, experience_years, consultation_fee, consultation_duration, bio, available_days)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, department_id || null, specialization || null, qualification || null, license_number || null,
       experience_years || 0, consultation_fee || 0, consultation_duration || 30, bio || null,
       available_days ? JSON.stringify(available_days) : null]
    );
    return result.insertId;
  },

  update: async (id, data) => {
    const fields = [];
    const values = [];
    const allowed = ['department_id', 'specialization', 'qualification', 'license_number',
                     'experience_years', 'consultation_fee', 'consultation_duration', 'bio', 'is_available'];
    
    allowed.forEach((field) => {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field]);
      }
    });

    if (data.available_days) {
      fields.push('available_days = ?');
      values.push(JSON.stringify(data.available_days));
    }

    if (!fields.length) return;
    values.push(id);
    await db.execute(`UPDATE doctors SET ${fields.join(', ')} WHERE id = ?`, values);
  },

  getSchedules: async (doctorId) => {
    const [rows] = await db.execute(
      'SELECT * FROM doctor_schedules WHERE doctor_id = ? AND is_active = 1 ORDER BY FIELD(day_of_week,"monday","tuesday","wednesday","thursday","friday","saturday","sunday")',
      [doctorId]
    );
    return rows;
  },

  setSchedule: async (doctorId, { day_of_week, start_time, end_time, max_patients }) => {
    await db.execute(
      `INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time, max_patients)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE start_time = ?, end_time = ?, max_patients = ?, is_active = 1`,
      [doctorId, day_of_week, start_time, end_time, max_patients || 20,
       start_time, end_time, max_patients || 20]
    );
  },

  getAvailableSlots: async (doctorId, date) => {
    const dayOfWeek = new Date(date).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const [schedules] = await db.execute(
      'SELECT * FROM doctor_schedules WHERE doctor_id = ? AND day_of_week = ? AND is_active = 1',
      [doctorId, dayOfWeek]
    );
    if (!schedules.length) return [];

    const schedule = schedules[0];
    const [bookedSlots] = await db.execute(
      `SELECT appointment_time FROM appointments 
       WHERE doctor_id = ? AND appointment_date = ? AND status NOT IN ('cancelled','no_show')`,
      [doctorId, date]
    );

    const bookedTimes = bookedSlots.map(s => s.appointment_time.substring(0, 5));
    const slots = [];
    let current = schedule.start_time.substring(0, 5);
    const end = schedule.end_time.substring(0, 5);
    const duration = 30; // minutes

    while (current < end) {
      if (!bookedTimes.includes(current)) {
        slots.push(current);
      }
      const [h, m] = current.split(':').map(Number);
      const totalMinutes = h * 60 + m + duration;
      current = `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;
    }

    return slots;
  },
};

module.exports = DoctorModel;
