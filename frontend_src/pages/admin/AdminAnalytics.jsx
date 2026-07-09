import { useState, useEffect } from 'react';
import { Bar, Line, Doughnut, Radar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, RadialLinearScale, Title, Tooltip, Legend } from 'chart.js';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import { analyticsAPI } from '../../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, RadialLinearScale, Title, Tooltip, Legend);

const opts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } };

const AdminAnalytics = () => {
  const [demand, setDemand] = useState(null);
  const [disease, setDisease] = useState(null);
  const [doctors, setDoctors] = useState(null);
  const [patients, setPatients] = useState(null);
  const [waiting, setWaiting] = useState(null);
  const [operational, setOperational] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('appointments');

  useEffect(() => {
    const load = async () => {
      try {
        const [d, di, doc, p, w, o, r] = await Promise.all([
          analyticsAPI.getAppointmentDemand(),
          analyticsAPI.getDiseaseTrends(),
          analyticsAPI.getDoctorUtilization(),
          analyticsAPI.getPatientAnalytics(),
          analyticsAPI.getWaitingTime(),
          analyticsAPI.getOperationalInsights(),
          analyticsAPI.getRevenue(),
        ]);
        setDemand(d.data.data); setDisease(di.data.data); setDoctors(doc.data.data);
        setPatients(p.data.data); setWaiting(w.data.data); setOperational(o.data.data);
        setRevenue(r.data.data);
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const TABS = [
    { id: 'appointments', label: 'Appointments', icon: 'calendar-check' },
    { id: 'revenue', label: 'Revenue', icon: 'cash-stack' },
    { id: 'diseases', label: 'Diseases', icon: 'clipboard-pulse' },
    { id: 'doctors', label: 'Doctors', icon: 'people' },
    { id: 'patients', label: 'Patients', icon: 'person-heart' },
    { id: 'waiting', label: 'Waiting Time', icon: 'clock' },
    { id: 'operational', label: 'Insights', icon: 'lightbulb' },
  ];

  if (loading) return (
    <DashboardLayout>
      <div className="d-flex justify-content-center align-items-center" style={{ height: '60vh' }}>
        <div className="spinner-border text-primary"></div>
      </div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout>
      <PageHeader title="Analytics & Reports" subtitle="Smart Healthcare Insights" />
      <div className="content-area">
        {/* Tab Nav */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body py-2">
            <div className="d-flex gap-1 flex-wrap">
              {TABS.map(t => (
                <button key={t.id} className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setTab(t.id)}>
                  <i className={`bi bi-${t.icon} me-1`}></i>{t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Appointments Tab */}
        {tab === 'appointments' && demand && (
          <div className="row g-3">
            <div className="col-lg-8">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Monthly Appointment Trend (Last 6 Months)</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Line data={{ labels: demand.monthlyTrend?.map(m => m.month)||[], datasets:[{ label:'Appointments', data: demand.monthlyTrend?.map(m=>m.count)||[], borderColor:'#2563eb', backgroundColor:'rgba(37,99,235,0.1)', fill:true, tension:0.4 }] }} options={opts} />
                </div></div>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Busy Days of Week</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Doughnut data={{ labels: demand.busyDays?.map(d=>d.day)||[], datasets:[{ data: demand.busyDays?.map(d=>d.count)||[], backgroundColor:['#2563eb','#16a34a','#d97706','#dc2626','#7c3aed','#0891b2','#db2777'] }] }} options={opts} />
                </div></div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Peak Consultation Hours</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Bar data={{ labels: demand.peakHours?.map(h=>`${h.hour}:00`)||[], datasets:[{ label:'Patients', data: demand.peakHours?.map(h=>h.count)||[], backgroundColor:'rgba(124,58,237,0.7)' }] }} options={opts} />
                </div></div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Next Week Demand Prediction</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Bar data={{ labels: demand.nextWeekPrediction?.map(d=>d.day)||[], datasets:[{ label:'Predicted Patients', data: demand.nextWeekPrediction?.map(d=>Math.round(d.predicted_count))||[], backgroundColor:'rgba(22,163,74,0.7)' }] }} options={opts} />
                </div></div>
              </div>
            </div>
          </div>
        )}

        {/* Revenue Tab */}
        {tab === 'revenue' && revenue && (
          <div className="row g-3">
            <div className="col-lg-8">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Monthly Revenue (Last 12 Months)</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Bar data={{
                    labels: revenue.monthly?.slice().reverse().map(m=>m.month)||[],
                    datasets:[
                      { label:'Total Revenue', data: revenue.monthly?.slice().reverse().map(m=>parseFloat(m.total_revenue))||[], backgroundColor:'rgba(37,99,235,0.7)' },
                      { label:'Collected', data: revenue.monthly?.slice().reverse().map(m=>parseFloat(m.collected_revenue))||[], backgroundColor:'rgba(22,163,74,0.7)' },
                    ]
                  }} options={opts} />
                </div></div>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Revenue by Department</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Doughnut data={{ labels: revenue.byDept?.map(d=>d.department)||[], datasets:[{ data: revenue.byDept?.map(d=>parseFloat(d.revenue))||[], backgroundColor:['#2563eb','#16a34a','#d97706','#dc2626','#7c3aed','#0891b2'] }] }} options={opts} />
                </div></div>
              </div>
            </div>
            <div className="col-12">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Revenue Summary Table</h6></div>
                <div className="table-responsive">
                  <table className="table table-custom mb-0">
                    <thead><tr><th>Month</th><th>Invoices</th><th>Total Revenue</th><th>Collected</th><th>Pending</th></tr></thead>
                    <tbody>
                      {revenue.monthly?.map(m => (
                        <tr key={m.month}>
                          <td>{m.month}</td><td>{m.invoices}</td>
                          <td className="fw-semibold">Rs. {parseFloat(m.total_revenue).toFixed(2)}</td>
                          <td className="text-success">Rs. {parseFloat(m.collected_revenue).toFixed(2)}</td>
                          <td className="text-warning">Rs. {(parseFloat(m.total_revenue) - parseFloat(m.collected_revenue)).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Diseases Tab */}
        {tab === 'diseases' && disease && (
          <div className="row g-3">
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Top 10 Common Diseases</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Bar data={{ labels: disease.commonDiseases?.map(d=>d.diagnosis)||[], datasets:[{ label:'Cases', data: disease.commonDiseases?.map(d=>d.count)||[], backgroundColor:'rgba(220,38,38,0.7)' }] }} options={{...opts, indexAxis:'y'}} />
                </div></div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Disease Distribution</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Doughnut data={{ labels: disease.commonDiseases?.slice(0,6).map(d=>d.diagnosis)||[], datasets:[{ data: disease.commonDiseases?.slice(0,6).map(d=>d.count)||[], backgroundColor:['#dc2626','#d97706','#2563eb','#16a34a','#7c3aed','#0891b2'] }] }} options={opts} />
                </div></div>
              </div>
            </div>
          </div>
        )}

        {/* Doctors Tab */}
        {tab === 'doctors' && doctors && (
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Doctor Performance & Utilization</h6></div>
            <div className="table-responsive">
              <table className="table table-custom mb-0">
                <thead><tr><th>Doctor</th><th>Department</th><th>Total Apts</th><th>Completed</th><th>Cancelled</th><th>No Show</th><th>Completion Rate</th><th>Avg Duration</th></tr></thead>
                <tbody>
                  {doctors.map((d,i) => (
                    <tr key={i}>
                      <td><div className="fw-semibold">{d.doctor_name}</div><small className="text-muted">{d.specialization}</small></td>
                      <td>{d.department || '—'}</td>
                      <td>{d.total_appointments || 0}</td>
                      <td className="text-success fw-semibold">{d.completed || 0}</td>
                      <td className="text-danger">{d.cancelled || 0}</td>
                      <td className="text-warning">{d.no_show || 0}</td>
                      <td>
                        <div className="progress" style={{height:6, minWidth:80}}>
                          <div className="progress-bar bg-success" style={{width:`${d.completion_rate||0}%`}}></div>
                        </div>
                        <small>{d.completion_rate || 0}%</small>
                      </td>
                      <td>{d.avg_consultation_minutes ? `${Math.round(d.avg_consultation_minutes)} min` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Patients Tab */}
        {tab === 'patients' && patients && (
          <div className="row g-3">
            <div className="col-lg-8">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Monthly Patient Visits (Last 12 Months)</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Line data={{ labels: patients.monthlyVisits?.map(m=>m.month)||[], datasets:[{ label:'Visits', data: patients.monthlyVisits?.map(m=>m.visits)||[], borderColor:'#16a34a', backgroundColor:'rgba(22,163,74,0.1)', fill:true, tension:0.4 }] }} options={opts} />
                </div></div>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Top Frequent Patients</h6></div>
                <div className="card-body p-0">
                  {patients.visitFrequency?.map((p,i) => (
                    <div key={i} className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
                      <div>
                        <div className="fw-semibold" style={{fontSize:13}}>{p.patient_name}</div>
                        <small className="text-muted">{p.patient_code}</small>
                      </div>
                      <span className="badge bg-primary">{p.visit_count} visits</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Waiting Time Tab */}
        {tab === 'waiting' && waiting && (
          <div className="row g-3">
            <div className="col-md-4">
              <div className="card border-0 shadow-sm text-center p-3">
                <div className="display-4 fw-bold text-primary">{Math.round(waiting.avgWaiting?.avg_wait_minutes || 0)}</div>
                <div className="text-muted">Avg Wait (minutes)</div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card border-0 shadow-sm text-center p-3">
                <div className="display-4 fw-bold text-danger">{Math.round(waiting.avgWaiting?.max_wait_minutes || 0)}</div>
                <div className="text-muted">Max Wait (minutes)</div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card border-0 shadow-sm text-center p-3">
                <div className="display-4 fw-bold text-success">{Math.round(waiting.avgWaiting?.min_wait_minutes || 0)}</div>
                <div className="text-muted">Min Wait (minutes)</div>
              </div>
            </div>
            <div className="col-12">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Average Wait Time by Department</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Bar data={{ labels: waiting.waitByDepartment?.map(d=>d.department)||[], datasets:[{ label:'Avg Wait (min)', data: waiting.waitByDepartment?.map(d=>Math.round(d.avg_wait))||[], backgroundColor:'rgba(8,145,178,0.7)' }] }} options={opts} />
                </div></div>
              </div>
            </div>
          </div>
        )}

        {/* Operational Insights Tab */}
        {tab === 'operational' && operational && (
          <div className="row g-3">
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">High-Demand Departments</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Bar data={{ labels: operational.highDemandDepts?.map(d=>d.name)||[], datasets:[{ label:'Appointments', data: operational.highDemandDepts?.map(d=>d.appointment_count)||[], backgroundColor:'rgba(37,99,235,0.7)' }] }} options={opts} />
                </div></div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Cancellation Rate by Day</h6></div>
                <div className="card-body"><div className="chart-container">
                  <Bar data={{ labels: operational.cancelledRate?.map(d=>d.day)||[], datasets:[{ label:'Cancel Rate (%)', data: operational.cancelledRate?.map(d=>d.cancel_rate)||[], backgroundColor:'rgba(220,38,38,0.7)' }] }} options={opts} />
                </div></div>
              </div>
            </div>
            {operational.overcrowded?.length > 0 && (
              <div className="col-12">
                <div className="alert alert-warning">
                  <h6 className="fw-bold"><i className="bi bi-exclamation-triangle me-2"></i>Overcrowded Days Alert</h6>
                  <ul className="mb-0">
                    {operational.overcrowded.map((o,i) => (
                      <li key={i}>{new Date(o.appointment_date).toLocaleDateString()} — <strong>{o.appointment_count} appointments</strong></li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminAnalytics;
