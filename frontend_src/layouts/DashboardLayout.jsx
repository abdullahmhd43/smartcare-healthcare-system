import GlobalSearch from '../pages/admin/GlobalSearch';
import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const MENU_CONFIG = {
  admin: [
    { icon: 'speedometer2', label: 'Dashboard', path: '/admin/dashboard' },
    { icon: 'people', label: 'Doctors', path: '/admin/doctors' },
    { icon: 'person-heart', label: 'Patients', path: '/admin/patients' },
    { icon: 'person-badge', label: 'Staff', path: '/admin/staff' },
    { icon: 'hospital', label: 'Departments', path: '/admin/departments' },
    { icon: 'calendar-check', label: 'Appointments', path: '/admin/appointments' },
    { icon: 'capsule', label: 'Medicines', path: '/admin/medicines' },
    { icon: 'flask', label: 'Laboratory', path: '/admin/laboratory' },
    { icon: 'receipt', label: 'Billing', path: '/admin/billing' },
    { icon: 'bar-chart', label: 'Analytics', path: '/admin/analytics' },
    { icon: 'bell', label: 'Notifications', path: '/admin/notifications' },
    { icon: 'shield-check', label: 'Audit Logs', path: '/admin/audit-logs' },
    { icon: 'gear', label: 'Settings', path: '/admin/settings' },
  ],
  doctor: [
    { icon: 'speedometer2', label: 'Dashboard', path: '/doctor/dashboard' },
    { icon: 'calendar-day', label: "Today's Appointments", path: '/doctor/appointments' },
    { icon: 'people', label: 'My Patients', path: '/doctor/patients' },
    { icon: 'file-medical', label: 'Medical Records', path: '/doctor/medical-records' },
    { icon: 'prescription2', label: 'Prescriptions', path: '/doctor/prescriptions' },
    { icon: 'flask', label: 'Lab Orders', path: '/doctor/lab-orders' },
    { icon: 'clock', label: 'My Schedule', path: '/doctor/schedule' },
    { icon: 'person-circle', label: 'My Profile', path: '/doctor/profile' },
    { icon: 'bell', label: 'Notifications', path: '/doctor/notifications' },
  ],
  patient: [
    { icon: 'speedometer2', label: 'Dashboard', path: '/patient/dashboard' },
    { icon: 'calendar-plus', label: 'Book Appointment', path: '/patient/book-appointment' },
    { icon: 'calendar-check', label: 'My Appointments', path: '/patient/appointments' },
    { icon: 'file-medical', label: 'Medical Records', path: '/patient/medical-records' },
    { icon: 'flask', label: 'Lab Results', path: '/patient/lab-results' },
    { icon: 'prescription2', label: 'Prescriptions', path: '/patient/prescriptions' },
    { icon: 'receipt', label: 'Billing History', path: '/patient/billing' },
    { icon: 'person-circle', label: 'My Profile', path: '/patient/profile' },
    { icon: 'bell', label: 'Notifications', path: '/patient/notifications' },
  ],
  receptionist: [
    { icon: 'speedometer2', label: 'Dashboard', path: '/reception/dashboard' },
    { icon: 'person-plus', label: 'Register Patient', path: '/reception/register-patient' },
    { icon: 'calendar-plus', label: 'Book Appointment', path: '/reception/appointments' },
    { icon: 'list-check', label: 'Queue Management', path: '/reception/queue' },
    { icon: 'people', label: 'Patients', path: '/reception/patients' },
    { icon: 'bell', label: 'Notifications', path: '/reception/notifications' },
  ],
  nurse: [
    { icon: 'speedometer2', label: 'Dashboard', path: '/nurse/dashboard' },
    { icon: 'people', label: 'Assigned Patients', path: '/nurse/patients' },
    { icon: 'heart-pulse', label: 'Record Vitals', path: '/nurse/vitals' },
    { icon: 'bell', label: 'Notifications', path: '/nurse/notifications' },
  ],
  lab_staff: [
    { icon: 'speedometer2', label: 'Dashboard', path: '/lab/dashboard' },
    { icon: 'list-check', label: 'Pending Tests', path: '/lab/pending' },
    { icon: 'check-circle', label: 'Completed Tests', path: '/lab/completed' },
    { icon: 'bell', label: 'Notifications', path: '/lab/notifications' },
  ],
  pharmacist: [
    { icon: 'speedometer2', label: 'Dashboard', path: '/pharmacy/dashboard' },
    { icon: 'prescription2', label: 'Prescriptions', path: '/pharmacy/prescriptions' },
    { icon: 'capsule', label: 'Medicine Inventory', path: '/pharmacy/inventory' },
    { icon: 'bell', label: 'Notifications', path: '/pharmacy/notifications' },
  ],
};

const Sidebar = ({ collapsed, onToggle }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const menu = MENU_CONFIG[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <div className={`sidebar bg-dark text-white d-flex flex-column ${collapsed ? 'collapsed' : ''}`}
      style={{ width: collapsed ? '60px' : '250px', minHeight: '100vh', transition: 'width 0.3s', position: 'fixed', zIndex: 1000, overflowY: 'auto' }}>
      
      {/* Header */}
      <div className="p-3 border-bottom border-secondary d-flex align-items-center justify-content-between">
        {!collapsed && (
          <div>
            <i className="bi bi-heart-pulse-fill text-danger me-2"></i>
            <span className="fw-bold">SmartCare</span>
          </div>
        )}
        <button className="btn btn-sm btn-outline-secondary" onClick={onToggle}>
          <i className={`bi bi-${collapsed ? 'chevron-right' : 'chevron-left'}`}></i>
        </button>
      </div>

      {/* User Info */}
      {!collapsed && (
        <div className="p-3 border-bottom border-secondary">
          <div className="d-flex align-items-center">
            <div className="rounded-circle bg-primary d-flex align-items-center justify-content-center me-2"
              style={{ width: 36, height: 36, minWidth: 36 }}>
              <span className="text-white fw-bold" style={{ fontSize: 14 }}>
                {user?.name?.charAt(0)?.toUpperCase()}
              </span>
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div className="fw-semibold text-truncate" style={{ fontSize: 13 }}>{user?.name}</div>
              <div className="text-muted text-capitalize" style={{ fontSize: 11 }}>
                {user?.role?.replace('_', ' ')}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-grow-1 py-2">
        {menu.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `d-flex align-items-center px-3 py-2 text-decoration-none text-white-50 sidebar-link ${isActive ? 'active bg-primary text-white' : 'hover-bg'}`
            }
            style={{ fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden' }}
          >
            <i className={`bi bi-${item.icon} ${collapsed ? '' : 'me-2'}`} style={{ fontSize: 16, minWidth: 20 }}></i>
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-2 border-top border-secondary">
        <button
          onClick={handleLogout}
          className="btn btn-sm w-100 text-white-50 d-flex align-items-center"
          style={{ background: 'transparent' }}
        >
          <i className={`bi bi-box-arrow-left ${collapsed ? '' : 'me-2'}`} style={{ fontSize: 16 }}></i>
          {!collapsed && 'Logout'}
        </button>
      </div>
    </div>
  );
};

const DashboardLayout = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey||e.metaKey) && e.key==='k') { e.preventDefault(); setSearchOpen(true); }
      if (e.key==='Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div style={{ display:'flex' }}>
      <GlobalSearch isOpen={searchOpen} onClose={()=>setSearchOpen(false)}/>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <main style={{ marginLeft: collapsed ? '68px' : '260px', flex: 1, minHeight: '100vh', transition: 'margin-left 0.3s cubic-bezier(0.4,0,0.2,1)', position:'relative', zIndex:1 }}>
        {/* Global Top Bar */}
        <div style={{ position:'sticky', top:0, zIndex:100, background:'rgba(10,8,30,0.9)', backdropFilter:'blur(20px)', borderBottom:'1px solid rgba(255,255,255,0.06)', padding:'10px 24px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:16 }}>
          <div onClick={()=>setSearchOpen(true)} style={{ display:'flex', alignItems:'center', gap:10, background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:10, padding:'8px 14px', cursor:'pointer', flex:1, maxWidth:360, transition:'all 0.2s' }}
            onMouseOver={e=>e.currentTarget.style.background='rgba(255,255,255,0.1)'}
            onMouseOut={e=>e.currentTarget.style.background='rgba(255,255,255,0.06)'}>
            <i className="bi bi-search" style={{ color:'rgba(255,255,255,0.35)', fontSize:14 }}></i>
            <span style={{ color:'rgba(255,255,255,0.3)', fontSize:13, flex:1 }}>Search patients, doctors...</span>
            <span style={{ background:'rgba(255,255,255,0.08)', color:'rgba(255,255,255,0.3)', fontSize:10, padding:'2px 6px', borderRadius:4, whiteSpace:'nowrap' }}>Ctrl+K</span>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
            <div style={{ width:34,height:34,borderRadius:10,background:'linear-gradient(135deg,#6366f1,#8b5cf6)',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontWeight:700,fontSize:15,boxShadow:'0 2px 8px rgba(99,102,241,0.4)' }}>
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <div style={{ color:'#fff', fontSize:13, fontWeight:600, lineHeight:1.2 }}>{user?.name}</div>
              <div style={{ color:'rgba(255,255,255,0.4)', fontSize:10, textTransform:'capitalize' }}>{user?.role?.replace(/_/g,' ')}</div>
            </div>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
};

export default DashboardLayout;
