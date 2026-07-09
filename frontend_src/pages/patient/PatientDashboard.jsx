import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { appointmentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const PatientDashboard = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await appointmentAPI.getAll({ limit: 10 });
        const all = r.data.data || [];
        setAppointments(all);
        setUpcoming(all.filter(a => ['scheduled', 'confirmed'].includes(a.status)));
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  return (
    <DashboardLayout>
      {/* Page Header */}
      <div style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', padding: '28px 32px', color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h4 style={{ margin: 0, fontWeight: 800, fontSize: 24 }}>
              Welcome back, {user?.name?.split(' ')[0]}! 👋
            </h4>
            <p style={{ margin: '4px 0 0', opacity: 0.8, fontSize: 14 }}>Your health dashboard — stay on top of your care</p>
          </div>
          <Link to="/patient/book-appointment" style={{
            background: '#fff',
            color: '#4f46e5',
            padding: '10px 20px',
            borderRadius: 10,
            textDecoration: 'none',
            fontWeight: 700,
            fontSize: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}>
            <i className="bi bi-calendar-plus"></i>
            Book Appointment
          </Link>
        </div>
      </div>

      <div className="content-area">
        {/* Stat Cards */}
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <StatCard title="Upcoming Appointments" value={upcoming.length} icon="calendar-check" color="primary" subtitle="Scheduled visits" />
          </div>
          <div className="col-md-4">
            <StatCard title="Total Visits" value={appointments.length} icon="hospital" color="success" subtitle="All time visits" />
          </div>
          <div className="col-md-4">
            <StatCard title="Completed Visits" value={appointments.filter(a => a.status === 'completed').length} icon="check-circle" color="info" subtitle="Successfully completed" />
          </div>
        </div>

        <div className="row g-3">
          {/* Upcoming Appointments */}
          <div className="col-lg-5">
            <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 16 }}>
              <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center pt-3">
                <h6 className="fw-bold mb-0">
                  <i className="bi bi-calendar-event text-primary me-2"></i>
                  Upcoming Appointments
                </h6>
                <Link to="/patient/appointments" style={{ fontSize: 13, color: '#6366f1' }}>View all</Link>
              </div>
              <div className="card-body p-0">
                {upcoming.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <div style={{ width: 64, height: 64, background: '#f1f5f9', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                      <i className="bi bi-calendar-x" style={{ fontSize: 28, color: '#cbd5e1' }}></i>
                    </div>
                    <p style={{ color: '#94a3b8', margin: 0, fontSize: 14 }}>No upcoming appointments</p>
                    <Link to="/patient/book-appointment" style={{ color: '#6366f1', fontSize: 13, fontWeight: 600 }}>Book one now →</Link>
                  </div>
                ) : (
                  upcoming.map((a, i) => (
                    <div key={a.id} style={{ padding: '14px 20px', borderBottom: i < upcoming.length - 1 ? '1px solid #f1f5f9' : 'none', display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 44, height: 44, background: 'linear-gradient(135deg, #6366f120, #4f46e520)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <i className="bi bi-calendar-check" style={{ color: '#6366f1', fontSize: 18 }}></i>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{a.doctor_name}</div>
                        <div style={{ color: '#64748b', fontSize: 12 }}>
                          {new Date(a.appointment_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} at {a.appointment_time?.substring(0, 5)}
                        </div>
                        <div style={{ color: '#94a3b8', fontSize: 11 }}>{a.department_name}</div>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="col-lg-7">
            <div className="card border-0 shadow-sm" style={{ borderRadius: 16, marginBottom: 16 }}>
              <div className="card-header bg-white border-0 pt-3">
                <h6 className="fw-bold mb-0">
                  <i className="bi bi-lightning-charge text-warning me-2"></i>
                  Quick Actions
                </h6>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  {[
                    { label: 'Book Appointment', icon: 'calendar-plus', path: '/patient/book-appointment', color: '#6366f1', bg: '#ede9fe' },
                    { label: 'My Appointments', icon: 'calendar-check', path: '/patient/appointments', color: '#10b981', bg: '#d1fae5' },
                    { label: 'Medical Records', icon: 'file-medical', path: '/patient/medical-records', color: '#3b82f6', bg: '#dbeafe' },
                    { label: 'Lab Results', icon: 'flask', path: '/patient/lab-results', color: '#f59e0b', bg: '#fef3c7' },
                    { label: 'Prescriptions', icon: 'prescription2', path: '/patient/prescriptions', color: '#ec4899', bg: '#fce7f3' },
                    { label: 'Billing History', icon: 'receipt', path: '/patient/billing', color: '#06b6d4', bg: '#e0f2fe' },
                  ].map(action => (
                    <div key={action.label} className="col-md-4 col-6">
                      <Link to={action.path} style={{ textDecoration: 'none' }}>
                        <div style={{
                          background: action.bg,
                          borderRadius: 14,
                          padding: '16px 14px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          transition: 'transform 0.2s, box-shadow 0.2s',
                          border: `1px solid ${action.color}20`,
                        }}
                          onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 20px ${action.color}25`; }}
                          onMouseOut={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
                        >
                          <div style={{ width: 40, height: 40, background: '#fff', borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8, boxShadow: `0 2px 8px ${action.color}30` }}>
                            <i className={`bi bi-${action.icon}`} style={{ color: action.color, fontSize: 18 }}></i>
                          </div>
                          <div style={{ color: '#374151', fontWeight: 600, fontSize: 12 }}>{action.label}</div>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Appointments */}
            <div className="card border-0 shadow-sm" style={{ borderRadius: 16 }}>
              <div className="card-header bg-white border-0 pt-3">
                <h6 className="fw-bold mb-0">
                  <i className="bi bi-clock-history text-info me-2"></i>
                  Recent Appointments
                </h6>
              </div>
              <div className="card-body p-0">
                {loading ? (
                  <div style={{ textAlign: 'center', padding: '24px' }}>
                    <div className="spinner-border spinner-border-sm text-primary"></div>
                  </div>
                ) : appointments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px', color: '#94a3b8', fontSize: 14 }}>No appointment history</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-custom mb-0">
                      <thead>
                        <tr>
                          <th>Doctor</th>
                          <th>Date</th>
                          <th>Type</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {appointments.slice(0, 5).map(a => (
                          <tr key={a.id}>
                            <td>
                              <div style={{ fontWeight: 600, fontSize: 13 }}>{a.doctor_name}</div>
                              <div style={{ color: '#94a3b8', fontSize: 11 }}>{a.department_name}</div>
                            </td>
                            <td style={{ fontSize: 13 }}>{new Date(a.appointment_date).toLocaleDateString()}</td>
                            <td><span className="badge bg-light text-dark text-capitalize" style={{ fontSize: 11 }}>{a.appointment_type?.replace('_', ' ')}</span></td>
                            <td><StatusBadge status={a.status} /></td>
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

export default PatientDashboard;
