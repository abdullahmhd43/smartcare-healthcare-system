import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import { patientAPI, authAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const PatientProfile = () => {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [profile, setProfile] = useState({
    name: '', email: '', phone: '', gender: '', date_of_birth: '',
    blood_group: '', allergies: '', chronic_conditions: '',
    emergency_contact_name: '', emergency_contact_phone: '',
    insurance_provider: '', insurance_number: '', address: '',
  });
  const [pwdForm, setPwdForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [pwdLoading, setPwdLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await patientAPI.getMe();
        const d = r.data.data;
        setProfile({
          name: d.name || '',
          email: d.email || '',
          phone: d.phone || '',
          gender: d.gender || '',
          date_of_birth: d.date_of_birth ? d.date_of_birth.split('T')[0] : '',
          blood_group: d.blood_group || '',
          allergies: d.allergies || '',
          chronic_conditions: d.chronic_conditions || '',
          emergency_contact_name: d.emergency_contact_name || '',
          emergency_contact_phone: d.emergency_contact_phone || '',
          insurance_provider: d.insurance_provider || '',
          insurance_number: d.insurance_number || '',
          address: d.address || '',
        });
      } catch { toast.error('Failed to load profile'); }
      setLoading(false);
    };
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await patientAPI.updateMe(profile);
      toast.success('✅ Profile updated successfully!');
      if (r.data.data?.name) {
        setUser(u => ({ ...u, name: r.data.data.name }));
      }
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    setSaving(false);
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.new_password !== pwdForm.confirm_password) { toast.error('Passwords do not match'); return; }
    if (pwdForm.new_password.length < 8) { toast.error('Password min 8 characters'); return; }
    setPwdLoading(true);
    try {
      await authAPI.changePassword({ current_password: pwdForm.current_password, new_password: pwdForm.new_password });
      toast.success('✅ Password changed!');
      setPwdForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    setPwdLoading(false);
  };

  const set = k => e => setProfile(p => ({ ...p, [k]: e.target.value }));
  const glassCard = { background:'rgba(255,255,255,0.06)', backdropFilter:'blur(20px)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:16, padding:24, marginBottom:20 };
  const inputStyle = { background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:10, color:'#fff', padding:'11px 14px', width:'100%', fontSize:14, outline:'none', boxSizing:'border-box' };
  const labelStyle = { color:'rgba(255,255,255,0.65)', fontSize:12, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:6, display:'block' };

  if (loading) return <DashboardLayout><div className="d-flex justify-content-center align-items-center" style={{height:'60vh'}}><div className="spinner-border" style={{color:'#6366f1'}}></div></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <PageHeader title="My Profile" subtitle="Manage your personal information and account settings" />
      <div className="content-area">
        <div className="row g-4">
          {/* Left - Avatar */}
          <div className="col-md-3">
            <div style={glassCard}>
              <div className="text-center">
                <div style={{ width:100,height:100,borderRadius:'50%',background:'linear-gradient(135deg,#6366f1,#8b5cf6)',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:40,color:'#fff',fontWeight:800,marginBottom:16,boxShadow:'0 8px 32px rgba(99,102,241,0.4)' }}>
                  {profile.name?.charAt(0)?.toUpperCase() || 'P'}
                </div>
                <h5 style={{color:'#fff',fontWeight:700,marginBottom:4}}>{profile.name || 'Patient'}</h5>
                <div style={{background:'rgba(59,130,246,0.2)',color:'#93c5fd',fontSize:11,padding:'3px 12px',borderRadius:20,display:'inline-block',border:'1px solid rgba(59,130,246,0.3)',marginBottom:16}}>PATIENT</div>
                <div style={{borderTop:'1px solid rgba(255,255,255,0.08)',paddingTop:16}}>
                  {[
                    ['bi-envelope', profile.email],
                    ['bi-phone', profile.phone || 'Not set'],
                    ['bi-droplet', profile.blood_group || 'Not set'],
                  ].map(([ic,val]) => (
                    <div key={ic} style={{display:'flex',alignItems:'center',gap:8,marginBottom:8,fontSize:13}}>
                      <i className={`bi ${ic}`} style={{color:'rgba(255,255,255,0.4)',fontSize:14,width:16}}></i>
                      <span style={{color:'rgba(255,255,255,0.6)',fontSize:12,textOverflow:'ellipsis',overflow:'hidden',whiteSpace:'nowrap'}}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tab Nav */}
            <div style={glassCard}>
              {[
                ['profile','person-circle','Personal Info'],
                ['medical','heart-pulse','Medical Info'],
                ['emergency','telephone','Emergency'],
                ['insurance','shield-check','Insurance'],
                ['password','lock','Change Password'],
              ].map(([tab,ic,label]) => (
                <button key={tab} onClick={()=>setActiveTab(tab)} style={{
                  width:'100%',padding:'10px 14px',borderRadius:10,border:'none',cursor:'pointer',
                  display:'flex',alignItems:'center',gap:10,marginBottom:4,textAlign:'left',fontSize:13,fontWeight:500,
                  background:activeTab===tab?'rgba(99,102,241,0.3)':'transparent',
                  color:activeTab===tab?'#a5b4fc':'rgba(255,255,255,0.55)',
                  transition:'all 0.2s',
                }}>
                  <i className={`bi bi-${ic}`}></i>{label}
                </button>
              ))}
            </div>
          </div>

          {/* Right - Form */}
          <div className="col-md-9">
            {activeTab !== 'password' ? (
              <form onSubmit={handleSave}>
                {/* Personal Info */}
                {activeTab === 'profile' && (
                  <div style={glassCard}>
                    <h6 style={{color:'#fff',fontWeight:700,marginBottom:20}}>👤 Personal Information</h6>
                    <div className="row g-3">
                      <div className="col-md-6"><label style={labelStyle}>Full Name *</label><input style={inputStyle} value={profile.name} onChange={set('name')} required/></div>
                      <div className="col-md-6"><label style={labelStyle}>Email *</label><input type="email" style={inputStyle} value={profile.email} onChange={set('email')} required/></div>
                      <div className="col-md-6"><label style={labelStyle}>Phone</label><input style={inputStyle} value={profile.phone} onChange={set('phone')} placeholder="+1-555-0000"/></div>
                      <div className="col-md-6"><label style={labelStyle}>Date of Birth</label><input type="date" style={inputStyle} value={profile.date_of_birth} onChange={set('date_of_birth')}/></div>
                      <div className="col-md-6"><label style={labelStyle}>Gender</label>
                        <select style={inputStyle} value={profile.gender} onChange={set('gender')}>
                          <option value="">Select Gender</option>
                          <option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
                        </select>
                      </div>
                      <div className="col-md-6"><label style={labelStyle}>Address</label><input style={inputStyle} value={profile.address} onChange={set('address')} placeholder="Your address..."/></div>
                    </div>
                  </div>
                )}

                {/* Medical Info */}
                {activeTab === 'medical' && (
                  <div style={glassCard}>
                    <h6 style={{color:'#fff',fontWeight:700,marginBottom:20}}>🩺 Medical Information</h6>
                    <div className="row g-3">
                      <div className="col-md-6"><label style={labelStyle}>Blood Group</label>
                        <select style={inputStyle} value={profile.blood_group} onChange={set('blood_group')}>
                          <option value="">Select Blood Group</option>
                          {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b=><option key={b} value={b}>{b}</option>)}
                        </select>
                      </div>
                      <div className="col-md-6"><label style={labelStyle}>Known Allergies</label><input style={inputStyle} value={profile.allergies} onChange={set('allergies')} placeholder="e.g. Penicillin, Peanuts"/></div>
                      <div className="col-12"><label style={labelStyle}>Chronic Conditions</label><textarea style={{...inputStyle,resize:'vertical'}} rows={3} value={profile.chronic_conditions} onChange={set('chronic_conditions')} placeholder="e.g. Diabetes Type 2, Hypertension..."/></div>
                    </div>
                  </div>
                )}

                {/* Emergency */}
                {activeTab === 'emergency' && (
                  <div style={glassCard}>
                    <h6 style={{color:'#fff',fontWeight:700,marginBottom:20}}>📞 Emergency Contact</h6>
                    <div className="row g-3">
                      <div className="col-md-6"><label style={labelStyle}>Contact Name</label><input style={inputStyle} value={profile.emergency_contact_name} onChange={set('emergency_contact_name')} placeholder="Full name"/></div>
                      <div className="col-md-6"><label style={labelStyle}>Contact Phone</label><input style={inputStyle} value={profile.emergency_contact_phone} onChange={set('emergency_contact_phone')} placeholder="+1-555-0000"/></div>
                    </div>
                  </div>
                )}

                {/* Insurance */}
                {activeTab === 'insurance' && (
                  <div style={glassCard}>
                    <h6 style={{color:'#fff',fontWeight:700,marginBottom:20}}>🛡️ Insurance Information</h6>
                    <div className="row g-3">
                      <div className="col-md-6"><label style={labelStyle}>Insurance Provider</label><input style={inputStyle} value={profile.insurance_provider} onChange={set('insurance_provider')} placeholder="e.g. BlueCross"/></div>
                      <div className="col-md-6"><label style={labelStyle}>Insurance Number</label><input style={inputStyle} value={profile.insurance_number} onChange={set('insurance_number')} placeholder="Policy number"/></div>
                    </div>
                  </div>
                )}

                <button type="submit" disabled={saving} style={{ background:'linear-gradient(135deg,#6366f1,#4f46e5)', color:'#fff', border:'none', borderRadius:11, padding:'12px 28px', fontWeight:700, fontSize:14, cursor:saving?'not-allowed':'pointer', display:'flex', alignItems:'center', gap:8, boxShadow:'0 4px 15px rgba(99,102,241,0.4)' }}>
                  {saving ? <><span className="spinner-border spinner-border-sm me-1"></span>Saving...</> : <><i className="bi bi-check-circle me-1"></i>Save Changes</>}
                </button>
              </form>
            ) : (
              <div style={glassCard}>
                <h6 style={{color:'#fff',fontWeight:700,marginBottom:20}}>🔒 Change Password</h6>
                <form onSubmit={handlePassword}>
                  <div className="row g-3">
                    <div className="col-12"><label style={labelStyle}>Current Password *</label><input type="password" style={inputStyle} value={pwdForm.current_password} onChange={e=>setPwdForm(p=>({...p,current_password:e.target.value}))} required/></div>
                    <div className="col-md-6"><label style={labelStyle}>New Password *</label><input type="password" style={inputStyle} value={pwdForm.new_password} onChange={e=>setPwdForm(p=>({...p,new_password:e.target.value}))} required minLength={8} placeholder="Min 8 characters"/></div>
                    <div className="col-md-6"><label style={labelStyle}>Confirm New Password *</label><input type="password" style={inputStyle} value={pwdForm.confirm_password} onChange={e=>setPwdForm(p=>({...p,confirm_password:e.target.value}))} required/></div>
                    <div className="col-12">
                      <div style={{background:'rgba(99,102,241,0.1)',border:'1px solid rgba(99,102,241,0.2)',borderRadius:10,padding:'10px 14px',fontSize:12,color:'rgba(255,255,255,0.5)'}}>
                        <i className="bi bi-shield-check me-2 text-primary"></i>
                        Password must be at least 8 characters with uppercase, lowercase, number and special character (@$!%*?&)
                      </div>
                    </div>
                    <div className="col-12">
                      <button type="submit" disabled={pwdLoading} style={{ background:'linear-gradient(135deg,#ef4444,#dc2626)', color:'#fff', border:'none', borderRadius:11, padding:'12px 28px', fontWeight:700, fontSize:14, cursor:pwdLoading?'not-allowed':'pointer', display:'flex', alignItems:'center', gap:8, boxShadow:'0 4px 15px rgba(239,68,68,0.3)' }}>
                        {pwdLoading ? <><span className="spinner-border spinner-border-sm me-1"></span>Changing...</> : <><i className="bi bi-lock me-1"></i>Change Password</>}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PatientProfile;
