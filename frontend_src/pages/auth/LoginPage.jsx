import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ROLE_DASHBOARDS = {
  admin: '/admin/dashboard', doctor: '/doctor/dashboard', patient: '/patient/dashboard',
  receptionist: '/reception/dashboard', nurse: '/nurse/dashboard',
  lab_staff: '/lab/dashboard', pharmacist: '/pharmacy/dashboard',
};

const DEMO_ACCOUNTS = [
  { role: 'Admin',       email: 'admin@healthcare.com',  password: 'Admin@123',   color: '#f59e0b' },
  { role: 'Doctor',      email: 'sarah@healthcare.com',  password: 'Admin@123',   color: '#10b981' },
  { role: 'Patient',     email: 'patient@test.com',      password: 'Patient@123', color: '#3b82f6' },
  { role: 'Reception',   email: 'reception@test.com',    password: 'Admin@123',   color: '#8b5cf6' },
  { role: 'Nurse',       email: 'nurse@test.com',        password: 'Admin@123',   color: '#ec4899' },
  { role: 'Lab',         email: 'lab@test.com',          password: 'Admin@123',   color: '#06b6d4' },
  { role: 'Pharmacy',    email: 'pharmacy@test.com',     password: 'Admin@123',   color: '#f97316' },
];

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login({ email, password });
      navigate(ROLE_DASHBOARDS[user.role] || '/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password');
    } finally { setLoading(false); }
  };

  const fillDemo = (acc) => { setEmail(acc.email); setPassword(acc.password); setError(''); };

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#0f0c29,#302b63,#24243e)', display:'flex', alignItems:'center', justifyContent:'center', padding:20, fontFamily:"'Segoe UI',sans-serif" }}>
      {/* BG orbs */}
      <div style={{ position:'fixed', inset:0, overflow:'hidden', pointerEvents:'none' }}>
        <div style={{ position:'absolute', top:'-20%', right:'-10%', width:600, height:600, borderRadius:'50%', background:'rgba(99,102,241,0.12)', filter:'blur(80px)' }}/>
        <div style={{ position:'absolute', bottom:'-20%', left:'-10%', width:500, height:500, borderRadius:'50%', background:'rgba(139,92,246,0.1)', filter:'blur(80px)' }}/>
      </div>

      <div style={{ width:'100%', maxWidth:460, position:'relative', zIndex:1 }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ width:76, height:76, background:'linear-gradient(135deg,#6366f1,#8b5cf6)', borderRadius:20, display:'inline-flex', alignItems:'center', justifyContent:'center', marginBottom:14, boxShadow:'0 8px 32px rgba(99,102,241,0.4)' }}>
            <i className="bi bi-heart-pulse-fill" style={{ fontSize:36, color:'#fff' }}></i>
          </div>
          <h1 style={{ color:'#fff', fontWeight:800, fontSize:30, margin:0 }}>SmartCare</h1>
          <p style={{ color:'rgba(255,255,255,0.5)', margin:'4px 0 0', fontSize:14 }}>Healthcare Management System</p>
        </div>

        {/* Card */}
        <div style={{ background:'rgba(255,255,255,0.06)', backdropFilter:'blur(20px)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:20, padding:32, boxShadow:'0 25px 50px rgba(0,0,0,0.35)' }}>
          <h2 style={{ color:'#fff', fontWeight:700, fontSize:20, margin:'0 0 4px' }}>Welcome back 👋</h2>
          <p style={{ color:'rgba(255,255,255,0.45)', fontSize:13, margin:'0 0 24px' }}>Sign in to your account to continue</p>

          {error && (
            <div style={{ background:'rgba(239,68,68,0.15)', border:'1px solid rgba(239,68,68,0.3)', color:'#fca5a5', padding:'10px 14px', borderRadius:10, marginBottom:18, fontSize:13, display:'flex', alignItems:'center', gap:8 }}>
              <i className="bi bi-exclamation-circle"></i>{error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom:16 }}>
              <label style={{ display:'block', color:'rgba(255,255,255,0.65)', fontSize:12, fontWeight:600, marginBottom:6, textTransform:'uppercase', letterSpacing:'0.5px' }}>Email Address</label>
              <div style={{ position:'relative' }}>
                <i className="bi bi-envelope" style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:'rgba(255,255,255,0.35)', fontSize:15 }}></i>
                <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="Enter your email"
                  style={{ width:'100%', padding:'12px 14px 12px 40px', background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:11, color:'#fff', fontSize:14, outline:'none', boxSizing:'border-box' }}
                  onFocus={e=>e.target.style.borderColor='rgba(99,102,241,0.6)'} onBlur={e=>e.target.style.borderColor='rgba(255,255,255,0.12)'}/>
              </div>
            </div>

            <div style={{ marginBottom:22 }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                <label style={{ color:'rgba(255,255,255,0.65)', fontSize:12, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px' }}>Password</label>
                <Link to="/forgot-password" style={{ color:'#a5b4fc', fontSize:12, textDecoration:'none' }}>Forgot password?</Link>
              </div>
              <div style={{ position:'relative' }}>
                <i className="bi bi-lock" style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:'rgba(255,255,255,0.35)', fontSize:15 }}></i>
                <input type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Enter your password"
                  style={{ width:'100%', padding:'12px 40px 12px 40px', background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:11, color:'#fff', fontSize:14, outline:'none', boxSizing:'border-box' }}
                  onFocus={e=>e.target.style.borderColor='rgba(99,102,241,0.6)'} onBlur={e=>e.target.style.borderColor='rgba(255,255,255,0.12)'}/>
                <button type="button" onClick={()=>setShowPassword(!showPassword)} style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'rgba(255,255,255,0.4)', cursor:'pointer', padding:0 }}>
                  <i className={`bi bi-eye${showPassword?'-slash':''}`} style={{ fontSize:15 }}></i>
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} style={{ width:'100%', padding:'13px', background:loading?'rgba(99,102,241,0.5)':'linear-gradient(135deg,#6366f1,#4f46e5)', color:'#fff', border:'none', borderRadius:11, fontWeight:700, fontSize:15, cursor:loading?'not-allowed':'pointer', boxShadow:'0 4px 15px rgba(99,102,241,0.4)', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
              {loading ? (<><span style={{ width:17,height:17,border:'2px solid rgba(255,255,255,0.3)',borderTop:'2px solid #fff',borderRadius:'50%',display:'inline-block',animation:'spin 0.8s linear infinite' }}></span>Signing in...</>) : (<><i className="bi bi-box-arrow-in-right"></i>Sign In</>)}
            </button>
          </form>

          <div style={{ textAlign:'center', marginTop:18, color:'rgba(255,255,255,0.45)', fontSize:13 }}>
            New patient? <Link to="/register" style={{ color:'#a5b4fc', fontWeight:600, textDecoration:'none' }}>Create account</Link>
          </div>
        </div>

        {/* Demo Credentials */}
        <div style={{ marginTop:16, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:16, padding:14 }}>
          <p style={{ color:'rgba(255,255,255,0.4)', fontSize:11, margin:'0 0 10px', textTransform:'uppercase', letterSpacing:'1px', fontWeight:600 }}>
            <i className="bi bi-info-circle me-1"></i>Demo Accounts — Click to auto-fill
          </p>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6 }}>
            {DEMO_ACCOUNTS.map(acc => (
              <div key={acc.role} onClick={()=>fillDemo(acc)} style={{ background:'rgba(255,255,255,0.04)', border:`1px solid ${acc.color}25`, borderRadius:9, padding:'7px 8px', cursor:'pointer', transition:'all 0.2s', textAlign:'center' }}
                onMouseOver={e=>e.currentTarget.style.background='rgba(255,255,255,0.09)'}
                onMouseOut={e=>e.currentTarget.style.background='rgba(255,255,255,0.04)'}>
                <div style={{ color:acc.color, fontSize:10, fontWeight:700 }}>{acc.role}</div>
                <div style={{ color:'rgba(255,255,255,0.35)', fontSize:9, marginTop:1 }}>{acc.password}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`input::placeholder{color:rgba(255,255,255,0.25)}@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
};

export default LoginPage;
