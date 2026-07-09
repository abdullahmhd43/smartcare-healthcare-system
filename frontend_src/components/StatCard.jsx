const StatCard = ({ title, value, icon, color = 'primary', subtitle, trend }) => {
  const C = {
    primary: { grad:'linear-gradient(135deg,rgba(99,102,241,0.6),rgba(79,70,229,0.4))', border:'rgba(99,102,241,0.4)', ic:'#a5b4fc', glow:'rgba(99,102,241,0.3)' },
    success: { grad:'linear-gradient(135deg,rgba(16,185,129,0.6),rgba(5,150,105,0.4))', border:'rgba(16,185,129,0.4)', ic:'#6ee7b7', glow:'rgba(16,185,129,0.3)' },
    warning: { grad:'linear-gradient(135deg,rgba(245,158,11,0.6),rgba(217,119,6,0.4))', border:'rgba(245,158,11,0.4)', ic:'#fcd34d', glow:'rgba(245,158,11,0.3)' },
    danger:  { grad:'linear-gradient(135deg,rgba(239,68,68,0.6),rgba(220,38,38,0.4))', border:'rgba(239,68,68,0.4)', ic:'#fca5a5', glow:'rgba(239,68,68,0.3)' },
    info:    { grad:'linear-gradient(135deg,rgba(59,130,246,0.6),rgba(37,99,235,0.4))', border:'rgba(59,130,246,0.4)', ic:'#93c5fd', glow:'rgba(59,130,246,0.3)' },
    purple:  { grad:'linear-gradient(135deg,rgba(139,92,246,0.6),rgba(124,58,237,0.4))', border:'rgba(139,92,246,0.4)', ic:'#c4b5fd', glow:'rgba(139,92,246,0.3)' },
  };
  const c = C[color] || C.primary;
  return (
    <div style={{ background:'rgba(255,255,255,0.07)', backdropFilter:'blur(20px)', WebkitBackdropFilter:'blur(20px)', border:`1px solid ${c.border}`, borderRadius:16, padding:20, boxShadow:`0 8px 32px rgba(0,0,0,0.25),inset 0 1px 0 rgba(255,255,255,0.1)`, transition:'all 0.3s ease', position:'relative', overflow:'hidden', height:'100%' }}
      onMouseOver={e=>{e.currentTarget.style.transform='translateY(-3px)';e.currentTarget.style.boxShadow=`0 16px 40px rgba(0,0,0,0.35),inset 0 1px 0 rgba(255,255,255,0.1)`;}}
      onMouseOut={e=>{e.currentTarget.style.transform='none';e.currentTarget.style.boxShadow=`0 8px 32px rgba(0,0,0,0.25),inset 0 1px 0 rgba(255,255,255,0.1)`;}}
    >
      <div style={{ position:'absolute', top:-30, right:-30, width:110, height:110, borderRadius:'50%', background:c.glow, filter:'blur(28px)', pointerEvents:'none' }}/>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', position:'relative', zIndex:1 }}>
        <div>
          <p style={{ color:'rgba(255,255,255,0.5)', marginBottom:4, fontSize:'0.7rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1px' }}>{title}</p>
          <h3 style={{ color:'#fff', fontWeight:800, fontSize:'1.9rem', marginBottom:2, textShadow:`0 0 20px ${c.glow}` }}>{value ?? 0}</h3>
          {subtitle && <small style={{ color:'rgba(255,255,255,0.35)', fontSize:'0.72rem' }}>{subtitle}</small>}
          {trend !== undefined && <div style={{ fontSize:'0.72rem', color:trend>=0?'#6ee7b7':'#fca5a5', marginTop:2 }}><i className={`bi bi-arrow-${trend>=0?'up':'down'} me-1`}></i>{Math.abs(trend)}%</div>}
        </div>
        <div style={{ width:50, height:50, background:c.grad, borderRadius:13, display:'flex', alignItems:'center', justifyContent:'center', border:`1px solid ${c.border}`, boxShadow:`0 4px 15px ${c.glow}`, flexShrink:0 }}>
          <i className={`bi bi-${icon}`} style={{ fontSize:21, color:c.ic }}></i>
        </div>
      </div>
    </div>
  );
};
export default StatCard;
