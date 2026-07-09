import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { doctorAPI, authAPI, appointmentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const DoctorProfile = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [doctor, setDoctor] = useState(null);
  const [stats, setStats] = useState({ total:0, completed:0, pending:0, cancelled:0 });
  const [recentAppts, setRecentAppts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ phone:'', bio:'', consultation_fee:'', experience_years:'' });
  const [pwdForm, setPwdForm] = useState({ current_password:'', new_password:'', confirm_password:'' });
  const [pwdLoading, setPwdLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [dr, apts] = await Promise.all([
          doctorAPI.getMe(),
          appointmentAPI.getAll({ limit:100 }),
        ]);
        const d = dr.data.data;
        setDoctor(d);
        setForm({ phone:d.phone||'', bio:d.bio||'', consultation_fee:d.consultation_fee||'', experience_years:d.experience_years||'' });
        const all = apts.data.data || [];
        setStats({
          total: all.length,
          completed: all.filter(a=>a.status==='completed').length,
          pending: all.filter(a=>['scheduled','confirmed','checked_in','waiting','consultation'].includes(a.status)).length,
          cancelled: all.filter(a=>a.status==='cancelled').length,
        });
        setRecentAppts(all.slice(0,5));
      } catch { toast.error('Failed to load profile'); }
      setLoading(false);
    };
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await doctorAPI.update(doctor.id, form);
      toast.success('✅ Profile updated!');
      setDoctor(d => ({ ...d, ...form }));
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    setSaving(false);
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.new_password !== pwdForm.confirm_password) { toast.error('Passwords do not match'); return; }
    setPwdLoading(true);
    try {
      await authAPI.changePassword({ current_password:pwdForm.current_password, new_password:pwdForm.new_password });
      toast.success('✅ Password changed!');
      setPwdForm({ current_password:'', new_password:'', confirm_password:'' });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    setPwdLoading(false);
  };

  const glassCard = { background:'rgba(255,255,255,0.06)', backdropFilter:'blur(20px)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:16, padding:24, marginBottom:20 };
  const inputStyle = { background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:10, color:'#fff', padding:'11px 14px', width:'100%', fontSize:14, outline:'none', boxSizing:'border-box' };
  const labelStyle = { color:'rgba(255,255,255,0.65)', fontSize:12, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:6, display:'block' };

  if (loading) return <DashboardLayout><div className="d-flex justify-content-center align-items-center" style={{height:'60vh'}}><div className="spinner-border" style={{color:'#6366f1'}}></div></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <PageHeader title="My Profile" subtitle="View and update your doctor profile"/>
      <div className="content-area">
        {/* Hero Banner */}
        <div style={{background:'linear-gradient(135deg,rgba(99,102,241,0.7),rgba(139,92,246,0.5))',borderRadius:16,padding:'28px 32px',marginBottom:24,backdropFilter:'blur(20px)',border:'1px solid rgba(255,255,255,0.12)'}}>
          <div className="d-flex align-items-center gap-4 flex-wrap">
            <div style={{width:80,height:80,borderRadius:'50%',background:'rgba(255,255,255,0.2)',border:'3px solid rgba(255,255,255,0.4)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:32,color:'#fff',fontWeight:800,flexShrink:0}}>
              {doctor?.name?.charAt(0)?.toUpperCase()}
            </div>
            <div style={{flex:1}}>
              <h3 style={{color:'#fff',fontWeight:800,margin:0}}>{doctor?.name}</h3>
              <p style={{color:'rgba(255,255,255,0.7)',margin:'4px 0 8px',fontSize:14}}>{doctor?.specialization} • {doctor?.department_name}</p>
              <div className="d-flex gap-2 flex-wrap">
                {[
                  [doctor?.qualification, 'mortarboard'],
                  [`${doctor?.experience_years||0} years exp`, 'calendar-check'],
                  [`Rs. ${doctor?.consultation_fee||0} fee`, 'cash'],
                  [doctor?.is_available?'Available':'Unavailable', 'circle-fill'],
                ].map(([val,ic]) => val && (
                  <span key={ic} style={{background:'rgba(255,255,255,0.15)',color:'#fff',padding:'3px 12px',borderRadius:20,fontSize:12,display:'flex',alignItems:'center',gap:5}}>
                    <i className={`bi bi-${ic}`}></i>{val}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="row g-3 mb-4">
          <div className="col-md-3"><StatCard title="Total Appointments" value={stats.total} icon="calendar-check" color="primary"/></div>
          <div className="col-md-3"><StatCard title="Completed" value={stats.completed} icon="check-circle" color="success"/></div>
          <div className="col-md-3"><StatCard title="Pending" value={stats.pending} icon="clock" color="warning"/></div>
          <div className="col-md-3"><StatCard title="Cancelled" value={stats.cancelled} icon="x-circle" color="danger"/></div>
        </div>

        {/* Tabs */}
        <div className="d-flex gap-2 mb-4 flex-wrap">
          {[['overview','eye','Overview'],['edit','pencil','Edit Profile'],['password','lock','Password']].map(([tab,ic,label])=>(
            <button key={tab} onClick={()=>setActiveTab(tab)} className="btn btn-sm" style={{
              background:activeTab===tab?'linear-gradient(135deg,#6366f1,#4f46e5)':'rgba(255,255,255,0.07)',
              color:'#fff', border:`1px solid ${activeTab===tab?'rgba(99,102,241,0.5)':'rgba(255,255,255,0.12)'}`,
              borderRadius:10, padding:'8px 18px', fontWeight:600,
            }}>
              <i className={`bi bi-${ic} me-1`}></i>{label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            <div style={glassCard}>
              <h6 style={{color:'#fff',fontWeight:700,marginBottom:16}}>👨‍⚕️ Doctor Information</h6>
              <div className="row g-3">
                {[
                  ['Email', doctor?.email], ['Phone', doctor?.phone||'Not set'],
                  ['Department', doctor?.department_name||'—'], ['Specialization', doctor?.specialization||'—'],
                  ['Qualification', doctor?.qualification||'—'], ['License #', doctor?.license_number||'—'],
                  ['Experience', `${doctor?.experience_years||0} years`], ['Consultation Fee', `Rs. ${doctor?.consultation_fee||0}`],
                  ['Status', doctor?.is_available?'✅ Available':'❌ Unavailable'],
                ].map(([l,v])=>(
                  <div key={l} className="col-md-4">
                    <small style={{color:'rgba(255,255,255,0.4)',fontSize:11,textTransform:'uppercase',letterSpacing:'0.5px'}}>{l}</small>
                    <div style={{color:'#e2e8f0',fontWeight:600,fontSize:13,marginTop:2}}>{v}</div>
                  </div>
                ))}
                {doctor?.bio && (
                  <div className="col-12">
                    <small style={{color:'rgba(255,255,255,0.4)',fontSize:11,textTransform:'uppercase',letterSpacing:'0.5px'}}>Bio</small>
                    <div style={{color:'#e2e8f0',fontSize:13,marginTop:2,lineHeight:1.6}}>{doctor.bio}</div>
                  </div>
                )}
              </div>
            </div>

            <div style={glassCard}>
              <h6 style={{color:'#fff',fontWeight:700,marginBottom:16}}>📅 Recent Appointments</h6>
              {recentAppts.length === 0 ? (
                <p style={{color:'rgba(255,255,255,0.35)',textAlign:'center',padding:'20px 0'}}>No appointments yet</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-custom mb-0">
                    <thead><tr><th>Patient</th><th>Date</th><th>Type</th><th>Status</th></tr></thead>
                    <tbody>
                      {recentAppts.map(a=>(
                        <tr key={a.id}>
                          <td style={{color:'#fff',fontWeight:600,fontSize:13}}>{a.patient_name}</td>
                          <td style={{fontSize:13}}>{new Date(a.appointment_date).toLocaleDateString()}</td>
                          <td><span style={{background:'rgba(255,255,255,0.1)',color:'#e2e8f0',padding:'2px 8px',borderRadius:6,fontSize:11,textTransform:'capitalize'}}>{a.appointment_type?.replace('_',' ')}</span></td>
                          <td><StatusBadge status={a.status}/></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* Edit Tab */}
        {activeTab === 'edit' && (
          <div style={glassCard}>
            <h6 style={{color:'#fff',fontWeight:700,marginBottom:20}}>✏️ Edit Profile</h6>
            <form onSubmit={handleSave}>
              <div className="row g-3">
                <div className="col-md-6"><label style={labelStyle}>Phone</label><input style={inputStyle} value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="+1-555-0000"/></div>
                <div className="col-md-3"><label style={labelStyle}>Experience (Years)</label><input type="number" style={inputStyle} value={form.experience_years} onChange={e=>setForm(f=>({...f,experience_years:e.target.value}))} min={0}/></div>
                <div className="col-md-3"><label style={labelStyle}>Consultation Fee (Rs.)</label><input type="number" style={inputStyle} value={form.consultation_fee} onChange={e=>setForm(f=>({...f,consultation_fee:e.target.value}))} min={0}/></div>
                <div className="col-12"><label style={labelStyle}>Bio / About</label><textarea style={{...inputStyle,resize:'vertical'}} rows={4} value={form.bio} onChange={e=>setForm(f=>({...f,bio:e.target.value}))} placeholder="Brief description about yourself, expertise, etc."/></div>
                <div className="col-12">
                  <button type="submit" disabled={saving} style={{background:'linear-gradient(135deg,#6366f1,#4f46e5)',color:'#fff',border:'none',borderRadius:11,padding:'12px 28px',fontWeight:700,fontSize:14,cursor:saving?'not-allowed':'pointer',display:'flex',alignItems:'center',gap:8,boxShadow:'0 4px 15px rgba(99,102,241,0.4)'}}>
                    {saving?<><span className="spinner-border spinner-border-sm me-1"></span>Saving...</>:<><i className="bi bi-check-circle me-1"></i>Save Changes</>}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Password Tab */}
        {activeTab === 'password' && (
          <div style={glassCard}>
            <h6 style={{color:'#fff',fontWeight:700,marginBottom:20}}>🔒 Change Password</h6>
            <form onSubmit={handlePassword}>
              <div className="row g-3">
                <div className="col-12"><label style={labelStyle}>Current Password</label><input type="password" style={inputStyle} value={pwdForm.current_password} onChange={e=>setPwdForm(p=>({...p,current_password:e.target.value}))} required/></div>
                <div className="col-md-6"><label style={labelStyle}>New Password</label><input type="password" style={inputStyle} value={pwdForm.new_password} onChange={e=>setPwdForm(p=>({...p,new_password:e.target.value}))} required minLength={8}/></div>
                <div className="col-md-6"><label style={labelStyle}>Confirm Password</label><input type="password" style={inputStyle} value={pwdForm.confirm_password} onChange={e=>setPwdForm(p=>({...p,confirm_password:e.target.value}))} required/></div>
                <div className="col-12">
                  <button type="submit" disabled={pwdLoading} style={{background:'linear-gradient(135deg,#ef4444,#dc2626)',color:'#fff',border:'none',borderRadius:11,padding:'12px 28px',fontWeight:700,fontSize:14,cursor:pwdLoading?'not-allowed':'pointer',display:'flex',alignItems:'center',gap:8}}>
                    {pwdLoading?<><span className="spinner-border spinner-border-sm me-1"></span>Changing...</>:<><i className="bi bi-lock me-1"></i>Change Password</>}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default DoctorProfile;
