import { useState, useEffect } from 'react';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend,
} from 'chart.js';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { analyticsAPI, appointmentAPI } from '../../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' } },
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [demand, setDemand] = useState(null);
  const [queue, setQueue] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, d, q, r] = await Promise.all([
          analyticsAPI.getDashboard(),
          analyticsAPI.getAppointmentDemand(),
          appointmentAPI.getQueue(),
          analyticsAPI.getRevenue(),
        ]);
        setStats(s.data.data);
        setDemand(d.data.data);
        setQueue(q.data.data || []);
        setRevenue(r.data.data);
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const appointmentChartData = demand ? {
    labels: demand.monthlyTrend?.map(m => m.month) || [],
    datasets: [{
      label: 'Appointments',
      data: demand.monthlyTrend?.map(m => m.count) || [],
      backgroundColor: 'rgba(37,99,235,0.1)',
      borderColor: '#2563eb',
      borderWidth: 2,
      fill: true,
      tension: 0.4,
    }],
  } : null;

  const revenueChartData = revenue ? {
    labels: revenue.monthly?.slice().reverse().map(m => m.month) || [],
    datasets: [
      {
        label: 'Total Revenue',
        data: revenue.monthly?.slice().reverse().map(m => parseFloat(m.total_revenue)) || [],
        backgroundColor: 'rgba(22,163,74,0.7)',
      },
      {
        label: 'Collected',
        data: revenue.monthly?.slice().reverse().map(m => parseFloat(m.collected_revenue)) || [],
        backgroundColor: 'rgba(37,99,235,0.7)',
      },
    ],
  } : null;

  const peakHoursData = demand ? {
    labels: demand.peakHours?.map(h => `${h.hour}:00`) || [],
    datasets: [{
      label: 'Appointments',
      data: demand.peakHours?.map(h => h.count) || [],
      backgroundColor: 'rgba(124,58,237,0.7)',
    }],
  } : null;

  const busyDaysData = demand ? {
    labels: demand.busyDays?.map(d => d.day) || [],
    datasets: [{
      data: demand.busyDays?.map(d => d.count) || [],
      backgroundColor: ['#2563eb','#16a34a','#d97706','#dc2626','#7c3aed','#0891b2','#db2777'],
    }],
  } : null;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="d-flex justify-content-center align-items-center" style={{ height: '60vh' }}>
          <div className="spinner-border text-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <PageHeader title="Admin Dashboard" subtitle="Welcome to SmartCare Management System" />
      <div className="content-area">

        {/* Stat Cards */}
        <div className="row g-3 mb-4">
          {[
            { title: "Today's Appointments", value: stats?.today_appointments, icon: 'calendar-check', color: 'primary' },
            { title: 'Total Patients', value: stats?.total_patients, icon: 'people', color: 'success' },
            { title: 'Active Doctors', value: stats?.active_doctors, icon: 'person-heart', color: 'info' },
            { title: "Today's Revenue", value: `Rs. ${(stats?.today_revenue || 0).toFixed(0)}`, icon: 'cash-stack', color: 'warning' },
            { title: 'Pending Appointments', value: stats?.pending_appointments, icon: 'clock', color: 'danger' },
            { title: 'Pending Lab Orders', value: stats?.pending_lab_orders, icon: 'flask', color: 'purple' },
            { title: 'Low Stock Medicines', value: stats?.low_stock_medicines, icon: 'capsule', color: 'danger' },
            { title: 'Month Revenue', value: `Rs. ${(stats?.month_revenue || 0).toFixed(0)}`, icon: 'graph-up', color: 'success' },
          ].map((s) => (
            <div key={s.title} className="col-lg-3 col-md-6">
              <StatCard {...s} />
            </div>
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="row g-3 mb-4">
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-0 pb-0">
                <h6 className="fw-bold mb-0">Monthly Appointment Trend</h6>
              </div>
              <div className="card-body">
                <div className="chart-container">
                  {appointmentChartData ? <Line data={appointmentChartData} options={chartOptions} /> : <p className="text-muted text-center py-5">No data</p>}
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-0 pb-0">
                <h6 className="fw-bold mb-0">Appointments by Day</h6>
              </div>
              <div className="card-body">
                <div className="chart-container">
                  {busyDaysData ? <Doughnut data={busyDaysData} options={chartOptions} /> : <p className="text-muted text-center py-5">No data</p>}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="row g-3 mb-4">
          <div className="col-lg-6">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-0 pb-0">
                <h6 className="fw-bold mb-0">Revenue Overview (Last 6 Months)</h6>
              </div>
              <div className="card-body">
                <div className="chart-container">
                  {revenueChartData ? <Bar data={revenueChartData} options={chartOptions} /> : <p className="text-muted text-center py-5">No data</p>}
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-0 pb-0">
                <h6 className="fw-bold mb-0">Peak Consultation Hours</h6>
              </div>
              <div className="card-body">
                <div className="chart-container">
                  {peakHoursData ? <Bar data={peakHoursData} options={chartOptions} /> : <p className="text-muted text-center py-5">No data</p>}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Today's Queue */}
        <div className="row g-3">
          <div className="col-12">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
                <h6 className="fw-bold mb-0">Today's Patient Queue</h6>
                <span className="badge bg-primary">{queue.length} patients</span>
              </div>
              <div className="card-body p-0">
                {queue.length === 0 ? (
                  <div className="text-center py-4 text-muted">No patients in queue today</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-custom mb-0">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Patient</th>
                          <th>Doctor</th>
                          <th>Time</th>
                          <th>Type</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {queue.slice(0, 10).map((q, i) => (
                          <tr key={q.id}>
                            <td>{i + 1}</td>
                            <td>
                              <div className="fw-semibold">{q.patient_name}</div>
                              <small className="text-muted">{q.patient_code}</small>
                            </td>
                            <td>{q.doctor_name}</td>
                            <td>{q.appointment_time?.substring(0, 5)}</td>
                            <td><span className="badge bg-light text-dark text-capitalize">{q.appointment_type?.replace('_', ' ')}</span></td>
                            <td><StatusBadge status={q.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
