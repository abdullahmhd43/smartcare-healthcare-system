const db = require('../config/db');

const AnalyticsModel = {
  /**
   * Admin dashboard stats
   */
  getDashboardStats: async () => {
    const [[todayApts]] = await db.execute(
      "SELECT COUNT(*) as total FROM appointments WHERE appointment_date = CURDATE()"
    );
    const [[pendingApts]] = await db.execute(
      "SELECT COUNT(*) as total FROM appointments WHERE appointment_date = CURDATE() AND status NOT IN ('completed','cancelled','no_show')"
    );
    const [[totalPatients]] = await db.execute("SELECT COUNT(*) as total FROM patients");
    const [[totalDoctors]] = await db.execute("SELECT COUNT(*) as total FROM doctors WHERE is_available = 1");
    const [[todayRevenue]] = await db.execute(
      "SELECT COALESCE(SUM(paid_amount), 0) as total FROM invoices WHERE DATE(created_at) = CURDATE()"
    );
    const [[monthRevenue]] = await db.execute(
      "SELECT COALESCE(SUM(paid_amount), 0) as total FROM invoices WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())"
    );
    const [lowStock] = await db.execute(
      "SELECT COUNT(*) as total FROM medicines WHERE stock_quantity <= reorder_level AND is_active = 1"
    );
    const [[pendingLab]] = await db.execute(
      "SELECT COUNT(*) as total FROM lab_orders WHERE status = 'pending'"
    );
    const [[unreadNotifications]] = await db.execute(
      "SELECT COUNT(*) as total FROM notifications WHERE is_read = 0"
    );

    return {
      today_appointments: todayApts.total,
      pending_appointments: pendingApts.total,
      total_patients: totalPatients.total,
      active_doctors: totalDoctors.total,
      today_revenue: parseFloat(todayRevenue.total),
      month_revenue: parseFloat(monthRevenue.total),
      low_stock_medicines: lowStock[0].total,
      pending_lab_orders: pendingLab.total,
      unread_notifications: unreadNotifications.total,
    };
  },

  /**
   * Appointment demand prediction (rule-based)
   */
  getAppointmentDemand: async () => {
    // Peak hours analysis
    const [peakHours] = await db.execute(
      `SELECT HOUR(appointment_time) as hour, COUNT(*) as count
       FROM appointments WHERE status != 'cancelled'
       GROUP BY HOUR(appointment_time)
       ORDER BY count DESC`
    );

    // Busy days analysis
    const [busyDays] = await db.execute(
      `SELECT DAYNAME(appointment_date) as day, COUNT(*) as count
       FROM appointments WHERE status != 'cancelled'
       GROUP BY DAYNAME(appointment_date)
       ORDER BY count DESC`
    );

    // Monthly trend (last 6 months)
    const [monthlyTrend] = await db.execute(
      `SELECT DATE_FORMAT(appointment_date, '%Y-%m') as month, COUNT(*) as count
       FROM appointments WHERE appointment_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY DATE_FORMAT(appointment_date, '%Y-%m')
       ORDER BY month ASC`
    );

    // Predict next week demand based on last 4 weeks same days
    const [nextWeekPrediction] = await db.execute(
      `SELECT DAYNAME(appointment_date) as day, AVG(daily_count) as predicted_count
       FROM (
         SELECT appointment_date, DAYNAME(appointment_date) as day_name, COUNT(*) as daily_count
         FROM appointments
         WHERE appointment_date >= DATE_SUB(CURDATE(), INTERVAL 28 DAY)
           AND status != 'cancelled'
         GROUP BY appointment_date
       ) as daily_stats
       GROUP BY DAYNAME(appointment_date)
       ORDER BY FIELD(DAYNAME(appointment_date), 'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')`
    );

    return { peakHours, busyDays, monthlyTrend, nextWeekPrediction };
  },

  /**
   * Disease trend analysis
   */
  getDiseaseTrends: async () => {
    const [commonDiseases] = await db.execute(
      `SELECT diagnosis, COUNT(*) as count
       FROM medical_records
       WHERE diagnosis IS NOT NULL AND diagnosis != ''
       GROUP BY diagnosis ORDER BY count DESC LIMIT 10`
    );

    const [monthlyDisease] = await db.execute(
      `SELECT DATE_FORMAT(a.appointment_date, '%Y-%m') as month, mr.diagnosis, COUNT(*) as count
       FROM medical_records mr
       JOIN appointments a ON mr.appointment_id = a.id
       WHERE a.appointment_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
         AND mr.diagnosis IS NOT NULL
       GROUP BY DATE_FORMAT(a.appointment_date, '%Y-%m'), mr.diagnosis
       ORDER BY month ASC, count DESC`
    );

    return { commonDiseases, monthlyDisease };
  },

  /**
   * Doctor utilization analysis
   */
  getDoctorUtilization: async () => {
    const [utilization] = await db.execute(
      `SELECT u.name as doctor_name, d.specialization, dep.name as department,
              COUNT(a.id) as total_appointments,
              SUM(CASE WHEN a.status = 'completed' THEN 1 ELSE 0 END) as completed,
              SUM(CASE WHEN a.status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
              SUM(CASE WHEN a.status = 'no_show' THEN 1 ELSE 0 END) as no_show,
              ROUND(SUM(CASE WHEN a.status = 'completed' THEN 1 ELSE 0 END) * 100.0 / COUNT(a.id), 2) as completion_rate,
              AVG(TIMESTAMPDIFF(MINUTE, a.consultation_start, a.consultation_end)) as avg_consultation_minutes
       FROM doctors d
       JOIN users u ON d.user_id = u.id
       LEFT JOIN departments dep ON d.department_id = dep.id
       LEFT JOIN appointments a ON d.id = a.doctor_id 
         AND a.appointment_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY d.id, u.name, d.specialization, dep.name
       ORDER BY completion_rate DESC`
    );
    return utilization;
  },

  /**
   * Patient visit analytics
   */
  getPatientAnalytics: async () => {
    const [visitFrequency] = await db.execute(
      `SELECT u.name as patient_name, p.patient_code, COUNT(a.id) as visit_count
       FROM patients p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN appointments a ON p.id = a.patient_id
         AND a.appointment_date >= DATE_SUB(CURDATE(), INTERVAL 90 DAY)
         AND a.status != 'cancelled'
       GROUP BY p.id ORDER BY visit_count DESC LIMIT 10`
    );

    const [demographics] = await db.execute(
      `SELECT 
         CASE WHEN TIMESTAMPDIFF(YEAR, u.date_of_birth, CURDATE()) < 18 THEN '0-17'
              WHEN TIMESTAMPDIFF(YEAR, u.date_of_birth, CURDATE()) BETWEEN 18 AND 35 THEN '18-35'
              WHEN TIMESTAMPDIFF(YEAR, u.date_of_birth, CURDATE()) BETWEEN 36 AND 60 THEN '36-60'
              ELSE '60+' END as age_group,
         COUNT(*) as count,
         u.gender
       FROM patients p
       JOIN users u ON p.user_id = u.id
       WHERE u.date_of_birth IS NOT NULL
       GROUP BY age_group, u.gender ORDER BY age_group`
    );

    const [monthlyVisits] = await db.execute(
      `SELECT DATE_FORMAT(appointment_date, '%Y-%m') as month, COUNT(*) as visits
       FROM appointments
       WHERE appointment_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
         AND status != 'cancelled'
       GROUP BY DATE_FORMAT(appointment_date, '%Y-%m')
       ORDER BY month ASC`
    );

    return { visitFrequency, demographics, monthlyVisits };
  },

  /**
   * Waiting time analytics
   */
  getWaitingTimeAnalytics: async () => {
    const [avgWaiting] = await db.execute(
      `SELECT 
         AVG(TIMESTAMPDIFF(MINUTE, check_in_time, consultation_start)) as avg_wait_minutes,
         MAX(TIMESTAMPDIFF(MINUTE, check_in_time, consultation_start)) as max_wait_minutes,
         MIN(TIMESTAMPDIFF(MINUTE, check_in_time, consultation_start)) as min_wait_minutes
       FROM appointments
       WHERE check_in_time IS NOT NULL AND consultation_start IS NOT NULL
         AND appointment_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`
    );

    const [waitByDepartment] = await db.execute(
      `SELECT dep.name as department, 
              AVG(TIMESTAMPDIFF(MINUTE, a.check_in_time, a.consultation_start)) as avg_wait
       FROM appointments a
       LEFT JOIN departments dep ON a.department_id = dep.id
       WHERE a.check_in_time IS NOT NULL AND a.consultation_start IS NOT NULL
       GROUP BY dep.name ORDER BY avg_wait DESC`
    );

    return { avgWaiting: avgWaiting[0], waitByDepartment };
  },

  /**
   * Operational insights
   */
  getOperationalInsights: async () => {
    const [overcrowded] = await db.execute(
      `SELECT appointment_date, COUNT(*) as appointment_count
       FROM appointments WHERE status != 'cancelled'
       GROUP BY appointment_date
       HAVING appointment_count > 40
       ORDER BY appointment_count DESC LIMIT 5`
    );

    const [cancelledRate] = await db.execute(
      `SELECT DAYNAME(appointment_date) as day,
              SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
              COUNT(*) as total,
              ROUND(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) as cancel_rate
       FROM appointments
       WHERE appointment_date >= DATE_SUB(CURDATE(), INTERVAL 90 DAY)
       GROUP BY DAYNAME(appointment_date)
       ORDER BY cancel_rate DESC`
    );

    const [highDemandDepts] = await db.execute(
      `SELECT dep.name, COUNT(a.id) as appointment_count
       FROM appointments a
       JOIN departments dep ON a.department_id = dep.id
       WHERE a.appointment_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         AND a.status != 'cancelled'
       GROUP BY dep.name ORDER BY appointment_count DESC LIMIT 5`
    );

    return { overcrowded, cancelledRate, highDemandDepts };
  },

  /**
   * Revenue analytics
   */
  getRevenueAnalytics: async () => {
    const [monthly] = await db.execute(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') as month,
              SUM(total_amount) as total, SUM(paid_amount) as collected,
              COUNT(*) as invoices
       FROM invoices WHERE payment_status != 'cancelled'
       GROUP BY DATE_FORMAT(created_at, '%Y-%m')
       ORDER BY month DESC LIMIT 12`
    );

    const [byDept] = await db.execute(
      `SELECT dep.name as department, SUM(inv.total_amount) as revenue
       FROM invoices inv
       JOIN appointments a ON inv.appointment_id = a.id
       JOIN departments dep ON a.department_id = dep.id
       WHERE inv.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
       GROUP BY dep.name ORDER BY revenue DESC`
    );

    return { monthly, byDept };
  },
};

module.exports = AnalyticsModel;
