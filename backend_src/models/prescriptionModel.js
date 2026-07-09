const db = require('../config/db');

const PrescriptionModel = {
  create: async ({ appointment_id, patient_id, doctor_id, notes, items }) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      
      const prescriptionCode = `PRE${Date.now().toString().slice(-8)}`;
      const [result] = await connection.execute(
        'INSERT INTO prescriptions (prescription_code, appointment_id, patient_id, doctor_id, notes) VALUES (?, ?, ?, ?, ?)',
        [prescriptionCode, appointment_id, patient_id, doctor_id, notes || null]
      );
      const prescriptionId = result.insertId;

      if (items && items.length) {
        const itemValues = items.map(() => '(?, ?, ?, ?, ?, ?, ?)').join(', ');
        const itemParams = items.flatMap(item => [
          prescriptionId, item.medicine_id, item.dosage || null,
          item.frequency || null, item.duration || null,
          item.instructions || null, item.quantity || 1,
        ]);
        await connection.execute(
          `INSERT INTO prescription_items (prescription_id, medicine_id, dosage, frequency, duration, instructions, quantity) VALUES ${itemValues}`,
          itemParams
        );
      }

      await connection.commit();
      return prescriptionId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  findById: async (id) => {
    const [prescriptions] = await db.execute(
      `SELECT pr.*, u_p.name as patient_name, u_d.name as doctor_name, a.appointment_date
       FROM prescriptions pr
       JOIN patients p ON pr.patient_id = p.id
       JOIN users u_p ON p.user_id = u_p.id
       JOIN doctors d ON pr.doctor_id = d.id
       JOIN users u_d ON d.user_id = u_d.id
       JOIN appointments a ON pr.appointment_id = a.id
       WHERE pr.id = ?`,
      [id]
    );
    if (!prescriptions.length) return null;

    const [items] = await db.execute(
      `SELECT pi.*, m.name as medicine_name, m.unit
       FROM prescription_items pi
       JOIN medicines m ON pi.medicine_id = m.id
       WHERE pi.prescription_id = ?`,
      [id]
    );
    return { ...prescriptions[0], items };
  },

  getByPatient: async (patientId, { limit, offset }) => {
    const [rows] = await db.execute(
      `SELECT pr.*, u_d.name as doctor_name, a.appointment_date
       FROM prescriptions pr
       JOIN doctors d ON pr.doctor_id = d.id
       JOIN users u_d ON d.user_id = u_d.id
       JOIN appointments a ON pr.appointment_id = a.id
       WHERE pr.patient_id = ?
       ORDER BY pr.created_at DESC LIMIT ? OFFSET ?`,
      [patientId, limit, offset]
    );
    return rows;
  },

  getPending: async ({ limit, offset }) => {
    const [rows] = await db.execute(
      `SELECT pr.*, u_p.name as patient_name, u_d.name as doctor_name, a.appointment_date
       FROM prescriptions pr
       JOIN patients p ON pr.patient_id = p.id
       JOIN users u_p ON p.user_id = u_p.id
       JOIN doctors d ON pr.doctor_id = d.id
       JOIN users u_d ON d.user_id = u_d.id
       JOIN appointments a ON pr.appointment_id = a.id
       WHERE pr.status = 'pending'
       ORDER BY pr.created_at ASC LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    return rows;
  },

  dispense: async (prescriptionId, items) => {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      for (const item of items) {
        await connection.execute(
          'UPDATE prescription_items SET dispensed_quantity = ?, is_dispensed = ? WHERE id = ? AND prescription_id = ?',
          [item.dispensed_quantity, item.is_dispensed ? 1 : 0, item.id, prescriptionId]
        );
        // Deduct from stock
        await connection.execute(
          'UPDATE medicines SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?',
          [item.dispensed_quantity, item.medicine_id, item.dispensed_quantity]
        );
      }

      const [itemRows] = await connection.execute(
        'SELECT COUNT(*) as total, SUM(is_dispensed) as dispensed FROM prescription_items WHERE prescription_id = ?',
        [prescriptionId]
      );
      const { total, dispensed } = itemRows[0];
      const newStatus = dispensed >= total ? 'dispensed' : 'partially_dispensed';
      await connection.execute('UPDATE prescriptions SET status = ? WHERE id = ?', [newStatus, prescriptionId]);

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },
};

module.exports = PrescriptionModel;
