import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { patientAPI, doctorAPI, appointmentAPI } from '../../services/api';

const GlobalSearch = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ patients:[], doctors:[], appointments:[] });
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState('all');
  const inputRef = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) { setQuery(''); setResults({ patients:[],doctors:[],appointments:[] }); setTimeout(()=>inputRef.current?.focus(),100); }
  }, [isOpen]);

  useEffect(() => {
    if (!query || query.length < 2) { setResults({ patients:[],doctors:[],appointments:[] }); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [p, d, a] = await Promise.all([
          patientAPI.getAll({ search:query, limit:5 }),
          doctorAPI.getAll({ search:query, limit:5 }),
          appointmentAPI.getAll({ search:query, limit:5 }),
        ]);
        setResults({ patients:p.data.data||[], doctors:d.data.data||[], appointments:a.data.data||[] });
      } catch {}
      setLoading(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const totalResults = results.patients.length + results.doctors.length + results.appointments.length;

  const navigate_to = (path) => { navigate(path); onClose(); };

  if (!isOpen) return null;

  return (
    <div style={{ position:'fixed', inset:0, zIndex:9999, display:'flex', alignItems:'flex-start', justifyContent:'center', paddingTop:80 }}>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(6px)' }}/>

      {/* Search Modal */}
      <div style={{ position:'relative', width:'100%', maxWidth:640, zIndex:1, borderRadius:18, overflow:'hidden', boxShadow:'0 30px 60px rgba(0,0,0,0.5)', border:'1px solid rgba(255,255,255,0.12)' }}>
        {/* Search Input */}
        <div style={{ background:'rgba(15,12,41,0.98)', padding:'18px 20px', display:'flex', alignItems:'center', gap:12, borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
          <i className={`bi bi-${loading?'arrow-repeat':'search'}`} style={{ color:'rgba(255,255,255,0.4)', fontSize:20, animation:loading?'spin 0.8s linear infinite':'' }}></i>
          <input ref={inputRef} type="text" value={query} onChange={e=>setQuery(e.target.value)}
            placeholder="Search patients, doctors, appointments..."
            style={{ flex:1, background:'transparent', border:'none', outline:'none', color:'#fff', fontSize:17, fontFamily:'inherit' }}/>
          <button onClick={onClose} style={{ background:'rgba(255,255,255,0.08)', border:'none', color:'rgba(255,255,255,0.5)', width:30, height:30, borderRadius:8, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <i className="bi bi-x" style={{ fontSize:18 }}></i>
          </button>
        </div>

        {/* Filter Pills */}
        {query.length >= 2 && (
          <div style={{ background:'rgba(15,12,41,0.95)', padding:'10px 20px', display:'flex', gap:8, borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
            {[['all','All','grid'],['patients','Patients','people'],['doctors','Doctors','person-heart'],['appointments','Appointments','calendar-check']].map(([key,label,ic])=>(
              <button key={key} onClick={()=>setActiveSection(key)} style={{ background:activeSection===key?'rgba(99,102,241,0.3)':'rgba(255,255,255,0.05)', color:activeSection===key?'#a5b4fc':'rgba(255,255,255,0.5)', border:`1px solid ${activeSection===key?'rgba(99,102,241,0.4)':'transparent'}`, borderRadius:20, padding:'4px 12px', cursor:'pointer', fontSize:12, fontWeight:600, display:'flex', alignItems:'center', gap:5 }}>
                <i className={`bi bi-${ic}`}></i>{label}
              </button>
            ))}
          </div>
        )}

        {/* Results */}
        <div style={{ background:'rgba(10,8,30,0.97)', maxHeight:420, overflowY:'auto' }}>
          {query.length < 2 ? (
            <div style={{ padding:'40px 20px', textAlign:'center' }}>
              <i className="bi bi-search" style={{ fontSize:40, color:'rgba(255,255,255,0.1)', display:'block', marginBottom:12 }}></i>
              <p style={{ color:'rgba(255,255,255,0.3)', margin:0, fontSize:14 }}>Type at least 2 characters to search</p>
              <p style={{ color:'rgba(255,255,255,0.2)', margin:'8px 0 0', fontSize:12 }}>Search across patients, doctors and appointments</p>
            </div>
          ) : totalResults === 0 && !loading ? (
            <div style={{ padding:'40px 20px', textAlign:'center' }}>
              <i className="bi bi-inbox" style={{ fontSize:40, color:'rgba(255,255,255,0.1)', display:'block', marginBottom:12 }}></i>
              <p style={{ color:'rgba(255,255,255,0.3)', margin:0, fontSize:14 }}>No results for "{query}"</p>
            </div>
          ) : (
            <>
              {/* Patients */}
              {(activeSection==='all'||activeSection==='patients') && results.patients.length > 0 && (
                <div>
                  <div style={{ padding:'10px 20px 6px', fontSize:11, fontWeight:700, color:'rgba(255,255,255,0.3)', textTransform:'uppercase', letterSpacing:'1px' }}>👥 Patients ({results.patients.length})</div>
                  {results.patients.map(p=>(
                    <div key={p.id} onClick={()=>navigate_to(`/admin/patients?search=${encodeURIComponent(p.name)}`)}
                      style={{ padding:'12px 20px', display:'flex', alignItems:'center', gap:12, cursor:'pointer', borderBottom:'1px solid rgba(255,255,255,0.04)', transition:'background 0.15s' }}
                      onMouseOver={e=>e.currentTarget.style.background='rgba(99,102,241,0.1)'}
                      onMouseOut={e=>e.currentTarget.style.background='transparent'}>
                      <div style={{ width:36,height:36,borderRadius:10,background:'linear-gradient(135deg,rgba(59,130,246,0.5),rgba(37,99,235,0.3))',display:'flex',alignItems:'center',justifyContent:'center',color:'#93c5fd',fontWeight:700,fontSize:14,flexShrink:0 }}>
                        {p.name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ color:'#fff', fontWeight:600, fontSize:14 }}>{p.name}</div>
                        <div style={{ color:'rgba(255,255,255,0.4)', fontSize:12 }}>{p.patient_code} • {p.email}</div>
                      </div>
                      {p.blood_group && <span style={{ background:'rgba(239,68,68,0.2)',color:'#fca5a5',padding:'2px 8px',borderRadius:6,fontSize:11 }}>{p.blood_group}</span>}
                      <i className="bi bi-chevron-right" style={{ color:'rgba(255,255,255,0.2)', fontSize:12 }}></i>
                    </div>
                  ))}
                </div>
              )}

              {/* Doctors */}
              {(activeSection==='all'||activeSection==='doctors') && results.doctors.length > 0 && (
                <div>
                  <div style={{ padding:'10px 20px 6px', fontSize:11, fontWeight:700, color:'rgba(255,255,255,0.3)', textTransform:'uppercase', letterSpacing:'1px' }}>👨‍⚕️ Doctors ({results.doctors.length})</div>
                  {results.doctors.map(d=>(
                    <div key={d.id} onClick={()=>navigate_to(`/admin/doctors?search=${encodeURIComponent(d.name)}`)}
                      style={{ padding:'12px 20px', display:'flex', alignItems:'center', gap:12, cursor:'pointer', borderBottom:'1px solid rgba(255,255,255,0.04)', transition:'background 0.15s' }}
                      onMouseOver={e=>e.currentTarget.style.background='rgba(16,185,129,0.1)'}
                      onMouseOut={e=>e.currentTarget.style.background='transparent'}>
                      <div style={{ width:36,height:36,borderRadius:10,background:'linear-gradient(135deg,rgba(16,185,129,0.5),rgba(5,150,105,0.3))',display:'flex',alignItems:'center',justifyContent:'center',color:'#6ee7b7',fontWeight:700,fontSize:14,flexShrink:0 }}>
                        {d.name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ color:'#fff', fontWeight:600, fontSize:14 }}>{d.name}</div>
                        <div style={{ color:'rgba(255,255,255,0.4)', fontSize:12 }}>{d.specialization} • {d.department_name}</div>
                      </div>
                      <span style={{ background:d.is_available?'rgba(16,185,129,0.2)':'rgba(239,68,68,0.2)',color:d.is_available?'#6ee7b7':'#fca5a5',padding:'2px 8px',borderRadius:6,fontSize:11 }}>
                        {d.is_available?'Available':'Unavailable'}
                      </span>
                      <i className="bi bi-chevron-right" style={{ color:'rgba(255,255,255,0.2)', fontSize:12 }}></i>
                    </div>
                  ))}
                </div>
              )}

              {/* Appointments */}
              {(activeSection==='all'||activeSection==='appointments') && results.appointments.length > 0 && (
                <div>
                  <div style={{ padding:'10px 20px 6px', fontSize:11, fontWeight:700, color:'rgba(255,255,255,0.3)', textTransform:'uppercase', letterSpacing:'1px' }}>📅 Appointments ({results.appointments.length})</div>
                  {results.appointments.map(a=>(
                    <div key={a.id} onClick={()=>navigate_to(`/admin/appointments?search=${encodeURIComponent(a.appointment_code)}`)}
                      style={{ padding:'12px 20px', display:'flex', alignItems:'center', gap:12, cursor:'pointer', borderBottom:'1px solid rgba(255,255,255,0.04)', transition:'background 0.15s' }}
                      onMouseOver={e=>e.currentTarget.style.background='rgba(245,158,11,0.1)'}
                      onMouseOut={e=>e.currentTarget.style.background='transparent'}>
                      <div style={{ width:36,height:36,borderRadius:10,background:'linear-gradient(135deg,rgba(245,158,11,0.5),rgba(217,119,6,0.3))',display:'flex',alignItems:'center',justifyContent:'center',color:'#fcd34d',fontSize:16,flexShrink:0 }}>
                        <i className="bi bi-calendar-check"></i>
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ color:'#fff', fontWeight:600, fontSize:14 }}>{a.patient_name} → {a.doctor_name}</div>
                        <div style={{ color:'rgba(255,255,255,0.4)', fontSize:12 }}>{a.appointment_code} • {new Date(a.appointment_date).toLocaleDateString()} {a.appointment_time?.substring(0,5)}</div>
                      </div>
                      <span style={{ background:'rgba(255,255,255,0.08)',color:'rgba(255,255,255,0.6)',padding:'2px 8px',borderRadius:6,fontSize:11,textTransform:'capitalize' }}>{a.status}</span>
                      <i className="bi bi-chevron-right" style={{ color:'rgba(255,255,255,0.2)', fontSize:12 }}></i>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer hint */}
        <div style={{ background:'rgba(10,8,30,0.97)', padding:'10px 20px', borderTop:'1px solid rgba(255,255,255,0.06)', display:'flex', gap:16, fontSize:11, color:'rgba(255,255,255,0.25)' }}>
          <span><kbd style={{background:'rgba(255,255,255,0.1)',padding:'2px 6px',borderRadius:4,color:'rgba(255,255,255,0.4)'}}>↵</kbd> to select</span>
          <span><kbd style={{background:'rgba(255,255,255,0.1)',padding:'2px 6px',borderRadius:4,color:'rgba(255,255,255,0.4)'}}>Esc</kbd> to close</span>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
};

export default GlobalSearch;
