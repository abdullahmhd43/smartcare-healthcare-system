import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { appointmentAPI, patientAPI, doctorAPI, departmentAPI, vitalsAPI, labAPI, prescriptionAPI, medicineAPI } from '../../services/api';

// ===========================
// Reception Dashboard
// ===========================
export const ReceptionDashboard = () => {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { const r = await appointmentAPI.getQueue(); setQueue(r.data.data||[]); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);

  const checkIn = async (id) => {
    try { await appointmentAPI.updateStatus(id, { status:'checked_in' }); toast.success('Patient checked in!'); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  return (
    <DashboardLayout>
      <PageHeader title="Reception Dashboard" subtitle="Today's patient queue" />
      <div className="content-area">
        <div className="row g-3 mb-4">
          <div className="col-md-4"><StatCard title="Total in Queue" value={queue.length} icon="list-check" color="primary" /></div>
          <div className="col-md-4"><StatCard title="Checked In" value={queue.filter(q=>q.status==='checked_in').length} icon="person-check" color="success" /></div>
          <div className="col-md-4"><StatCard title="Waiting" value={queue.filter(q=>q.status==='waiting').length} icon="clock" color="warning" /></div>
        </div>
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
            <h6 className="fw-bold mb-0">Live Patient Queue</h6>
            <button className="btn btn-sm btn-outline-primary" onClick={load}><i className="bi bi-arrow-clockwise me-1"></i>Refresh</button>
          </div>
          <div className="card-body p-0">
            {loading ? <div className="text-center py-4"><div className="spinner-border text-primary"></div></div> :
              queue.length === 0 ? <div className="text-center py-4 text-muted">No patients in queue</div> :
              queue.map((q, i) => (
                <div key={q.id} className="queue-item m-2 d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-3">
                    <span className="badge bg-primary rounded-pill">{i+1}</span>
                    <div>
                      <div className="fw-semibold">{q.patient_name} <small className="text-muted">({q.patient_code})</small></div>
                      <small className="text-muted">{q.doctor_name} • {q.appointment_time?.substring(0,5)}</small>
                    </div>
                  </div>
                  <div className="d-flex gap-2 align-items-center">
                    <StatusBadge status={q.status} />
                    {q.status === 'confirmed' && (
                      <button className="btn btn-sm btn-success" onClick={() => checkIn(q.id)}>
                        <i className="bi bi-person-check me-1"></i>Check In
                      </button>
                    )}
                  </div>
                </div>
              ))
            }
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

// ===========================
// Reception - Book Appointment
// ===========================
export const ReceptionAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ patient_code:'', doctor_id:'', department_id:'', appointment_date:'', appointment_time:'', appointment_type:'regular', chief_complaint:'' });
  const [patientFound, setPatientFound] = useState(null);

  const load = async () => {
    setLoading(true);
    try { const r = await appointmentAPI.getAll({ page, limit:10 }); setAppointments(r.data.data||[]); setPagination(r.data.pagination); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [page]);
  useEffect(() => {
    doctorAPI.getAll({ limit:100 }).then(r=>setDoctors(r.data.data||[])).catch(()=>{});
    departmentAPI.getAll({ limit: 100 }).then(r=>setDepartments(r.data.data||[])).catch(()=>{});
  }, []);

  const searchPatient = async () => {
    try {
      const r = await patientAPI.getAll({ search: form.patient_code });
      if (r.data.data?.length) { setPatientFound(r.data.data[0]); toast.success(`Patient found: ${r.data.data[0].name}`); }
      else toast.warning('Patient not found');
    } catch { toast.error('Search failed'); }
  };

  const loadSlots = async (doctorId, date) => {
    if (!doctorId || !date) return;
    try { const r = await doctorAPI.getSlots(doctorId, date); setSlots(r.data.data||[]); } catch {}
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!patientFound) { toast.error('Please search and select a patient first'); return; }
    try {
      await appointmentAPI.create({ ...form, patient_id: patientFound.id });
      toast.success('Appointment booked!');
      setShowModal(false); setPatientFound(null); setForm({ patient_code:'', doctor_id:'', department_id:'', appointment_date:'', appointment_time:'', appointment_type:'regular', chief_complaint:'' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const columns = [
    { label:'Code', render:r=><span className="badge bg-light text-dark">{r.appointment_code}</span> },
    { label:'Patient', render:r=><div><div className="fw-semibold">{r.patient_name}</div><small>{r.patient_code}</small></div> },
    { label:'Doctor', render:r=>`${r.doctor_name}` },
    { label:'Date/Time', render:r=><div>{new Date(r.appointment_date).toLocaleDateString()}<br/><small>{r.appointment_time?.substring(0,5)}</small></div> },
    { label:'Status', render:r=><StatusBadge status={r.status} /> },
    { label:'Actions', render:r=>(
      r.status === 'confirmed' && <button className="btn btn-sm btn-success" onClick={async()=>{await appointmentAPI.updateStatus(r.id,{status:'checked_in'});toast.success('Checked in!');load();}}>
        Check In
      </button>
    )},
  ];

  return (
    <DashboardLayout>
      <PageHeader title="Appointments" actions={
        <button className="btn btn-primary btn-sm" onClick={()=>setShowModal(true)}><i className="bi bi-plus-circle me-1"></i>Book Appointment</button>
      } />
      <div className="content-area">
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={appointments} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>
      {showModal && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-lg"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">Book Appointment</h5><button className="btn-close btn-close-white" onClick={()=>setShowModal(false)}></button></div>
            <form onSubmit={handleBook}><div className="modal-body">
              {/* Patient search */}
              <div className="mb-3 p-3 bg-light rounded">
                <label className="form-label fw-bold">Search Patient</label>
                <div className="input-group">
                  <input className="form-control" placeholder="Patient code, name, or email..." value={form.patient_code} onChange={e=>setForm({...form,patient_code:e.target.value})} />
                  <button type="button" className="btn btn-outline-primary" onClick={searchPatient}><i className="bi bi-search"></i></button>
                </div>
                {patientFound && <div className="alert alert-success py-2 mt-2 mb-0"><strong>{patientFound.name}</strong> • {patientFound.patient_code} • {patientFound.phone}</div>}
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Department</label>
                  <select className="form-select" value={form.department_id} onChange={e=>{ setForm(f=>({...f,department_id:e.target.value,doctor_id:''})); }}>
                    <option value="">Select</option>
                    {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Doctor</label>
                  <select className="form-select" value={form.doctor_id} onChange={e=>setForm(f=>({...f,doctor_id:e.target.value}))} required>
                    <option value="">Select</option>
                    {doctors.filter(d=>!form.department_id||d.department_id==form.department_id).map(d=><option key={d.id} value={d.id}>Dr. {d.name}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Date</label>
                  <input type="date" className="form-control" value={form.appointment_date} min={new Date().toISOString().split('T')[0]}
                    onChange={e=>{setForm(f=>({...f,appointment_date:e.target.value,appointment_time:''}));loadSlots(form.doctor_id,e.target.value);}} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Time Slot</label>
                  <select className="form-select" value={form.appointment_time} onChange={e=>setForm(f=>({...f,appointment_time:e.target.value}))} required>
                    <option value="">Select slot</option>
                    {slots.map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={form.appointment_type} onChange={e=>setForm(f=>({...f,appointment_type:e.target.value}))}>
                    {['regular','follow_up','emergency','online'].map(t=><option key={t} value={t}>{t.replace('_',' ')}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Chief Complaint</label>
                  <input className="form-control" value={form.chief_complaint} onChange={e=>setForm(f=>({...f,chief_complaint:e.target.value}))} />
                </div>
              </div>
            </div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={()=>setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Book Appointment</button></div></form>
          </div></div>
        </div>
      )}
    </DashboardLayout>
  );
};

// ===========================
// Nurse Dashboard & Vitals
// ===========================
export const NurseDashboard = () => {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showVitals, setShowVitals] = useState(null);
  const [vitals, setVitals] = useState({ temperature:'', blood_pressure_systolic:'', blood_pressure_diastolic:'', pulse_rate:'', respiratory_rate:'', oxygen_saturation:'', weight:'', height:'', notes:'' });

  const load = async () => {
    setLoading(true);
    try { const r = await appointmentAPI.getQueue(); setQueue(r.data.data||[]); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const saveVitals = async (e) => {
    e.preventDefault();
    try {
      await vitalsAPI.create({ ...vitals, appointment_id: showVitals.id, patient_id: showVitals.patient_id });
      toast.success('Vitals recorded!');
      setShowVitals(null);
      setVitals({ temperature:'', blood_pressure_systolic:'', blood_pressure_diastolic:'', pulse_rate:'', respiratory_rate:'', oxygen_saturation:'', weight:'', height:'', notes:'' });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  return (
    <DashboardLayout>
      <PageHeader title="Nurse Dashboard" />
      <div className="content-area">
        <div className="row g-3 mb-4">
          <div className="col-md-4"><StatCard title="In Queue" value={queue.length} icon="people" color="primary" /></div>
          <div className="col-md-4"><StatCard title="Waiting for Vitals" value={queue.filter(q=>['checked_in'].includes(q.status)).length} icon="heart-pulse" color="warning" /></div>
          <div className="col-md-4"><StatCard title="In Consultation" value={queue.filter(q=>q.status==='consultation').length} icon="person-hearts" color="success" /></div>
        </div>
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Patient List</h6></div>
          <div className="card-body p-0">
            {queue.map((q,i) => (
              <div key={q.id} className="queue-item m-2 d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-3">
                  <span className="badge bg-primary rounded-pill">{i+1}</span>
                  <div><div className="fw-semibold">{q.patient_name}</div><small className="text-muted">{q.doctor_name}</small></div>
                </div>
                <div className="d-flex gap-2 align-items-center">
                  <StatusBadge status={q.status} />
                  {['checked_in','waiting'].includes(q.status) && (
                    <button className="btn btn-sm btn-outline-primary" onClick={() => setShowVitals(q)}>
                      <i className="bi bi-heart-pulse me-1"></i>Record Vitals
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showVitals && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-lg"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">Record Vitals - {showVitals.patient_name}</h5><button className="btn-close btn-close-white" onClick={()=>setShowVitals(null)}></button></div>
            <form onSubmit={saveVitals}><div className="modal-body">
              <div className="row g-3">
                {[['Temperature (°C)','temperature','number'],['BP Systolic','blood_pressure_systolic','number'],['BP Diastolic','blood_pressure_diastolic','number'],['Pulse Rate (bpm)','pulse_rate','number'],['Respiratory Rate','respiratory_rate','number'],['O2 Saturation (%)','oxygen_saturation','number'],['Weight (kg)','weight','number'],['Height (cm)','height','number']].map(([l,k,t]) => (
                  <div key={k} className="col-md-3">
                    <label className="form-label">{l}</label>
                    <input type={t} className="form-control" value={vitals[k]} onChange={e=>setVitals(v=>({...v,[k]:e.target.value}))} step="0.01" />
                  </div>
                ))}
                <div className="col-12"><label className="form-label">Notes</label><textarea className="form-control" rows={2} value={vitals.notes} onChange={e=>setVitals(v=>({...v,notes:e.target.value}))} /></div>
              </div>
            </div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={()=>setShowVitals(null)}>Cancel</button><button type="submit" className="btn btn-primary"><i className="bi bi-heart-pulse me-1"></i>Save Vitals</button></div></form>
          </div></div>
        </div>
      )}
    </DashboardLayout>
  );
};

// ===========================
// Lab Dashboard
// ===========================
export const LabDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const r = await labAPI.getOrders({ page, limit:10, status:statusFilter });
      setOrders(r.data.data||[]); setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [page, statusFilter]);

  const loadOrder = async (id) => {
    try { const r = await labAPI.getOrderById(id); setSelected(r.data.data); setResults({}); } catch {}
  };

  const saveResult = async (orderId, resultId) => {
    const r = results[resultId];
    if (!r) return;
    try {
      await labAPI.updateResult(orderId, resultId, r);
      toast.success('Result saved!');
      loadOrder(orderId);
    } catch { toast.error('Failed'); }
  };

  const columns = [
    { key:'order_code', label:'Order Code', render:r=><span className="badge bg-light text-dark">{r.order_code}</span> },
    { label:'Patient', render:r=><div><div className="fw-semibold">{r.patient_name}</div><small>{r.patient_code}</small></div> },
    { label:'Doctor', render:r=>`${r.doctor_name}` },
    { label:'Date', render:r=>new Date(r.created_at).toLocaleDateString() },
    { key:'priority', label:'Priority', render:r=><span className={`badge-status ${r.priority==='stat'?'status-cancelled':r.priority==='urgent'?'status-checked_in':'status-confirmed'}`}>{r.priority}</span> },
    { label:'Status', render:r=><StatusBadge status={r.status} /> },
    { label:'Actions', render:r=><button className="btn btn-sm btn-primary" onClick={()=>loadOrder(r.id)}><i className="bi bi-flask me-1"></i>Enter Results</button> },
  ];

  return (
    <DashboardLayout>
      <PageHeader title="Laboratory" subtitle="Manage test orders and results" />
      <div className="content-area">
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <div className="d-flex gap-2">
              {['pending','in_progress','completed'].map(s => (
                <button key={s} className={`btn btn-sm ${statusFilter===s?'btn-primary':'btn-outline-secondary'}`} onClick={()=>{setStatusFilter(s);setPage(1);}}>
                  {s.replace('_',' ')}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={orders} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      {selected && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-xl"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">Lab Order: {selected.order_code} — {selected.patient_name}</h5><button className="btn-close btn-close-white" onClick={()=>setSelected(null)}></button></div>
            <div className="modal-body">
              <div className="table-responsive">
                <table className="table table-custom mb-0">
                  <thead><tr><th>Test</th><th>Normal Range</th><th>Result Value</th><th>Unit</th><th>Status</th><th>Remarks</th><th></th></tr></thead>
                  <tbody>
                    {selected.results?.map(r => (
                      <tr key={r.id}>
                        <td className="fw-semibold">{r.test_name}</td>
                        <td className="text-muted">{r.normal_range||'—'}</td>
                        <td><input className="form-control form-control-sm" style={{width:120}} placeholder="Value" value={results[r.id]?.result_value||r.result_value||''} onChange={e=>setResults(rs=>({...rs,[r.id]:{...(rs[r.id]||{}),result_value:e.target.value}}))} /></td>
                        <td><input className="form-control form-control-sm" style={{width:80}} placeholder="Unit" value={results[r.id]?.result_unit||r.result_unit||''} onChange={e=>setResults(rs=>({...rs,[r.id]:{...(rs[r.id]||{}),result_unit:e.target.value}}))} /></td>
                        <td>
                          <select className="form-select form-select-sm" style={{width:110}} value={results[r.id]?.status||r.status||'normal'} onChange={e=>setResults(rs=>({...rs,[r.id]:{...(rs[r.id]||{}),status:e.target.value}}))}>
                            <option value="normal">Normal</option>
                            <option value="abnormal">Abnormal</option>
                            <option value="critical">Critical</option>
                          </select>
                        </td>
                        <td><input className="form-control form-control-sm" style={{width:150}} placeholder="Remarks" value={results[r.id]?.remarks||r.remarks||''} onChange={e=>setResults(rs=>({...rs,[r.id]:{...(rs[r.id]||{}),remarks:e.target.value}}))} /></td>
                        <td><button className="btn btn-sm btn-success" onClick={()=>saveResult(selected.id,r.id)}><i className="bi bi-check"></i></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={()=>setSelected(null)}>Close</button></div>
          </div></div>
        </div>
      )}
    </DashboardLayout>
  );
};

// ===========================
// Pharmacy Dashboard
// ===========================
export const PharmacyDashboard = () => {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [selected, setSelected] = useState(null);
  const [dispensing, setDispensing] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const r = await prescriptionAPI.getPending({ page, limit:10 });
      setPrescriptions(r.data.data||[]); setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [page]);

  const loadPrescription = async (id) => {
    try { const r = await prescriptionAPI.getById(id); setSelected(r.data.data); setDispensing({}); } catch {}
  };

  const dispense = async () => {
    const items = selected.items.map(item => ({
      id: item.id,
      medicine_id: item.medicine_id,
      dispensed_quantity: parseInt(dispensing[item.id] ?? item.quantity),
      is_dispensed: parseInt(dispensing[item.id] ?? item.quantity) >= item.quantity,
    }));
    try {
      await prescriptionAPI.dispense(selected.id, items);
      toast.success('Medicines dispensed successfully!');
      setSelected(null); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const columns = [
    { key:'prescription_code', label:'Code', render:r=><span className="badge bg-light text-dark">{r.prescription_code}</span> },
    { label:'Patient', render:r=>r.patient_name },
    { label:'Doctor', render:r=>`${r.doctor_name}` },
    { label:'Date', render:r=>new Date(r.appointment_date).toLocaleDateString() },
    { label:'Status', render:r=><StatusBadge status={r.status} /> },
    { label:'Actions', render:r=><button className="btn btn-sm btn-primary" onClick={()=>loadPrescription(r.id)}><i className="bi bi-capsule me-1"></i>Dispense</button> },
  ];

  return (
    <DashboardLayout>
      <PageHeader title="Pharmacy" subtitle="Pending prescriptions to dispense" />
      <div className="content-area">
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={prescriptions} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      {selected && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-lg"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">Dispense: {selected.prescription_code}</h5><button className="btn-close btn-close-white" onClick={()=>setSelected(null)}></button></div>
            <div className="modal-body">
              <div className="alert alert-info py-2 mb-3">Patient: <strong>{selected.patient_name}</strong> • Doctor: <strong>{selected.doctor_name}</strong></div>
              <table className="table table-custom mb-0">
                <thead><tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Prescribed Qty</th><th>Dispense Qty</th></tr></thead>
                <tbody>
                  {selected.items?.map(item => (
                    <tr key={item.id}>
                      <td className="fw-semibold">{item.medicine_name}</td>
                      <td>{item.dosage||'—'}</td>
                      <td>{item.frequency||'—'}</td>
                      <td>{item.duration||'—'}</td>
                      <td>{item.quantity}</td>
                      <td>
                        <input type="number" className="form-control form-control-sm" style={{width:80}}
                          value={dispensing[item.id] ?? item.quantity}
                          max={item.quantity} min={0}
                          onChange={e=>setDispensing(d=>({...d,[item.id]:e.target.value}))} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {selected.notes && <div className="mt-3 alert alert-light"><small><strong>Doctor's Notes:</strong> {selected.notes}</small></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={()=>setSelected(null)}>Cancel</button>
              <button className="btn btn-success" onClick={dispense}><i className="bi bi-capsule me-2"></i>Confirm Dispense</button>
            </div>
          </div></div>
        </div>
      )}
    </DashboardLayout>
  );
};


// ===========================
// Notifications Page (Shared)
// ===========================
export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { const r = await notificationAPI.getAll({ limit:30 }); setNotifications(r.data.data||[]); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const markRead = async (id) => { try { await notificationAPI.markRead(id); load(); } catch {} };
  const del = async (id) => { try { await notificationAPI.delete(id); load(); } catch {} };

  const iconMap = { appointment_confirmed:'check-circle', appointment_cancelled:'x-circle', low_stock:'capsule', lab_result:'flask', billing:'receipt', general:'bell', appointment_reminder:'calendar-check' };

  return (
    <DashboardLayout>
      <PageHeader title="Notifications" actions={
        <button className="btn btn-sm btn-outline-primary" onClick={async()=>{await notificationAPI.markAllRead();load();}}>
          <i className="bi bi-check-all me-1"></i>Mark All Read
        </button>
      }/>
      <div className="content-area">
        {loading ? <div className="text-center py-5"><div className="spinner-border text-primary"></div></div> :
          notifications.length === 0 ? (
            <div className="text-center py-5" style={{color:'rgba(255,255,255,0.3)'}}>
              <i className="bi bi-bell-slash" style={{fontSize:48}}></i>
              <p className="mt-2">No notifications</p>
            </div>
          ) : (
            <div className="card border-0 shadow-sm">
              {notifications.map(n=>(
                <div key={n.id} className="d-flex align-items-start gap-3 p-3" style={{borderBottom:'1px solid rgba(255,255,255,0.06)',background:n.is_read?'transparent':'rgba(99,102,241,0.05)'}}>
                  <div style={{width:42,height:42,borderRadius:12,background:'rgba(99,102,241,0.2)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                    <i className={`bi bi-${iconMap[n.type]||'bell'}`} style={{color:'#a5b4fc',fontSize:17}}></i>
                  </div>
                  <div className="flex-grow-1">
                    <div className="fw-semibold" style={{color:'#fff',fontSize:14}}>{n.title}</div>
                    <div style={{color:'rgba(255,255,255,0.55)',fontSize:13,marginTop:2}}>{n.message}</div>
                    <small style={{color:'rgba(255,255,255,0.3)'}}>{new Date(n.created_at).toLocaleString()}</small>
                  </div>
                  <div className="d-flex gap-1 flex-shrink-0">
                    {!n.is_read && <button className="btn btn-sm btn-outline-primary" onClick={()=>markRead(n.id)}><i className="bi bi-check"></i></button>}
                    <button className="btn btn-sm btn-outline-danger" onClick={()=>del(n.id)}><i className="bi bi-trash"></i></button>
                  </div>
                </div>
              ))}
            </div>
          )
        }
      </div>
    </DashboardLayout>
  );
};
