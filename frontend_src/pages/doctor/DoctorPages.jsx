import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { appointmentAPI, doctorAPI, medicalRecordAPI, prescriptionAPI, labAPI, medicineAPI, vitalsAPI, patientAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// ===========================
// Doctor Dashboard
// ===========================
export const DoctorDashboard = () => {
  const { user } = useAuth();
  const [queue, setQueue] = useState([]);
  const [stats, setStats] = useState({ today:0, pending:0, completed:0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const q = await appointmentAPI.getQueue();
        const all = await appointmentAPI.getAll({ limit: 100, appointment_date: new Date().toISOString().split('T')[0] });
        const apts = all.data.data || [];
        setQueue(q.data.data || []);
        setStats({
          today: apts.length,
          pending: apts.filter(a => ['scheduled','confirmed','checked_in','waiting'].includes(a.status)).length,
          completed: apts.filter(a => a.status === 'completed').length,
        });
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await appointmentAPI.updateStatus(id, { status });
      toast.success('Status updated');
      const q = await appointmentAPI.getQueue();
      setQueue(q.data.data || []);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const nextStatus = { scheduled:'confirmed', confirmed:'checked_in', checked_in:'waiting', waiting:'consultation', consultation:'completed' };

  return (
    <DashboardLayout>
      <PageHeader title={`Good morning, Dr. ${user?.name}`} subtitle="Here's your schedule today" />
      <div className="content-area">
        <div className="row g-3 mb-4">
          <div className="col-md-4"><StatCard title="Today's Appointments" value={stats.today} icon="calendar-check" color="primary" /></div>
          <div className="col-md-4"><StatCard title="Pending / Waiting" value={stats.pending} icon="clock" color="warning" /></div>
          <div className="col-md-4"><StatCard title="Completed" value={stats.completed} icon="check-circle" color="success" /></div>
        </div>

        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
            <h6 className="fw-bold mb-0">Today's Patient Queue</h6>
            <span className="badge bg-primary">{queue.length} patients</span>
          </div>
          <div className="card-body p-0">
            {loading ? <div className="text-center py-4"><div className="spinner-border text-primary"></div></div> :
              queue.length === 0 ? <div className="text-center py-4 text-muted">No patients in queue</div> :
              queue.map((q, i) => (
                <div key={q.id} className="queue-item m-2 d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-3">
                    <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold" style={{width:36,height:36}}>
                      {i+1}
                    </div>
                    <div>
                      <div className="fw-semibold">{q.patient_name}</div>
                      <small className="text-muted">{q.patient_code} • {q.appointment_time?.substring(0,5)} • {q.appointment_type?.replace('_',' ')}</small>
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <StatusBadge status={q.status} />
                    {nextStatus[q.status] && (
                      <button className="btn btn-sm btn-primary" onClick={() => updateStatus(q.id, nextStatus[q.status])}>
                        → {nextStatus[q.status].replace('_',' ')}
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
// Doctor Appointments
// ===========================
export const DoctorAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [medRecord, setMedRecord] = useState({ symptoms:'', diagnosis:'', treatment_plan:'', notes:'', follow_up_date:'' });
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [showPrescModal, setShowPrescModal] = useState(false);
  const [showLabModal, setShowLabModal] = useState(false);
  const [prescData, setPrescData] = useState({ notes:'', items:[{ medicine_id:'', dosage:'', frequency:'', duration:'', quantity:1 }] });
  const [labData, setLabData] = useState({ tests:[], priority:'normal', notes:'' });
  const [medicines, setMedicines] = useState([]);
  const [labTests, setLabTests] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const r = await appointmentAPI.getAll({ page, limit:10, status:statusFilter });
      setAppointments(r.data.data||[]);
      setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [page, statusFilter]);

  useEffect(() => {
    medicineAPI.getAll({ limit:200 }).then(r=>setMedicines(r.data.data||[])).catch(()=>{});
    labAPI.getTests().then(r=>setLabTests(r.data.data||[])).catch(()=>{});
  }, []);

  const updateApptStatus = async (id, status, reason='') => {
    try {
      await appointmentAPI.updateStatus(id, { status, cancellation_reason: reason });
      toast.success(`✅ Status updated to: ${status.replace(/_/g,' ')}`);
      setSelected(null); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
  };

  const saveMedRecord = async (e) => {
    e.preventDefault();
    try {
      await medicalRecordAPI.create({ ...medRecord, appointment_id: selected.id, patient_id: selected.patient_id });
      toast.success('Medical record saved!');
      setShowRecordModal(false);
      setMedRecord({ symptoms:'', diagnosis:'', treatment_plan:'', notes:'', follow_up_date:'' });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const savePresc = async (e) => {
    e.preventDefault();
    try {
      await prescriptionAPI.create({ ...prescData, appointment_id: selected.id, patient_id: selected.patient_id });
      toast.success('Prescription created!');
      setShowPrescModal(false);
      setPrescData({ notes:'', items:[{ medicine_id:'', dosage:'', frequency:'', duration:'', quantity:1 }] });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const saveLabOrder = async (e) => {
    e.preventDefault();
    if (!labData.tests.length) { toast.error('Select at least one test'); return; }
    try {
      await labAPI.createOrder({ ...labData, appointment_id: selected.id, patient_id: selected.patient_id });
      toast.success('Lab order created!');
      setShowLabModal(false);
      setLabData({ tests:[], priority:'normal', notes:'' });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const addPrescItem = () => setPrescData(p=>({...p, items:[...p.items, {medicine_id:'',dosage:'',frequency:'',duration:'',quantity:1}]}));
  const removePrescItem = (i) => setPrescData(p=>({...p, items:p.items.filter((_,idx)=>idx!==i)}));
  const updatePrescItem = (i,k,v) => setPrescData(p=>({...p, items:p.items.map((item,idx)=>idx===i?{...item,[k]:v}:item)}));

  const columns = [
    { label:'Patient', render:r=>(<div><div className="fw-semibold">{r.patient_name}</div><small className="text-muted">{r.patient_code}</small></div>) },
    { label:'Date & Time', render:r=>(<div>{new Date(r.appointment_date).toLocaleDateString()}<br/><small className="text-muted">{r.appointment_time?.substring(0,5)}</small></div>) },
    { key:'appointment_type', label:'Type', render:r=><span className="badge bg-light text-dark text-capitalize">{r.appointment_type?.replace('_',' ')}</span> },
    { key:'chief_complaint', label:'Complaint', render:r=>r.chief_complaint||'—' },
    { label:'Status', render:r=><StatusBadge status={r.status} /> },
    { label:'Actions', render:r=>(
      <div className="d-flex gap-1 flex-wrap">
        <button className="btn btn-sm btn-outline-primary" title="View" onClick={()=>setSelected(r)}><i className="bi bi-eye"></i></button>
        {r.status==='scheduled' && <button className="btn btn-sm btn-primary" onClick={()=>updateApptStatus(r.id,'confirmed')}>✓ Confirm</button>}
        {r.status==='confirmed' && <button className="btn btn-sm btn-info" onClick={()=>updateApptStatus(r.id,'checked_in')}>Check In</button>}
        {r.status==='checked_in' && <button className="btn btn-sm btn-warning" onClick={()=>updateApptStatus(r.id,'waiting')}>→ Waiting</button>}
        {r.status==='waiting' && <button className="btn btn-sm btn-success" onClick={()=>updateApptStatus(r.id,'consultation')}>→ Consult</button>}
        {r.status==='consultation' && <>
          <button className="btn btn-sm btn-success" title="Medical Record" onClick={()=>{setSelected(r);setShowRecordModal(true);}}><i className="bi bi-file-medical"></i></button>
          <button className="btn btn-sm btn-warning" title="Prescription" onClick={()=>{setSelected(r);setShowPrescModal(true);}}><i className="bi bi-prescription2"></i></button>
          <button className="btn btn-sm btn-info" title="Lab Order" onClick={()=>{setSelected(r);setShowLabModal(true);}}><i className="bi bi-flask"></i></button>
          <button className="btn btn-sm btn-primary" onClick={()=>updateApptStatus(r.id,'completed')}>✓ Done</button>
        </>}
        {['scheduled','confirmed'].includes(r.status) && <button className="btn btn-sm btn-outline-danger" title="Cancel" onClick={()=>{const reason=window.prompt('Reason:');if(reason!==null)updateApptStatus(r.id,'cancelled',reason);}}><i className="bi bi-x"></i></button>}
      </div>
    )},
  ];

  return (
    <DashboardLayout>
      <PageHeader title="My Appointments" subtitle={`${pagination?.total||0} appointments`} />
      <div className="content-area">
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <select className="form-select form-select-sm" style={{maxWidth:200}} value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setPage(1);}}>
              <option value="">All Status</option>
              {['scheduled','confirmed','checked_in','waiting','consultation','completed','cancelled'].map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}
            </select>
          </div>
        </div>
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={appointments} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      {/* Medical Record Modal */}
      {showRecordModal && selected && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-lg"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">Medical Record - {selected.patient_name}</h5><button className="btn-close btn-close-white" onClick={()=>setShowRecordModal(false)}></button></div>
            <form onSubmit={saveMedRecord}><div className="modal-body">
              <div className="row g-3">
                <div className="col-12"><label className="form-label">Symptoms *</label><textarea className="form-control" rows={2} value={medRecord.symptoms} onChange={e=>setMedRecord({...medRecord,symptoms:e.target.value})} required /></div>
                <div className="col-md-8"><label className="form-label">Diagnosis *</label><input className="form-control" value={medRecord.diagnosis} onChange={e=>setMedRecord({...medRecord,diagnosis:e.target.value})} required /></div>
                <div className="col-md-4"><label className="form-label">Diagnosis Code (ICD)</label><input className="form-control" value={medRecord.diagnosis_code} onChange={e=>setMedRecord({...medRecord,diagnosis_code:e.target.value})} /></div>
                <div className="col-12"><label className="form-label">Treatment Plan</label><textarea className="form-control" rows={2} value={medRecord.treatment_plan} onChange={e=>setMedRecord({...medRecord,treatment_plan:e.target.value})} /></div>
                <div className="col-md-8"><label className="form-label">Notes</label><textarea className="form-control" rows={2} value={medRecord.notes} onChange={e=>setMedRecord({...medRecord,notes:e.target.value})} /></div>
                <div className="col-md-4"><label className="form-label">Follow-up Date</label><input type="date" className="form-control" value={medRecord.follow_up_date} onChange={e=>setMedRecord({...medRecord,follow_up_date:e.target.value})} /></div>
              </div>
            </div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={()=>setShowRecordModal(false)}>Cancel</button><button type="submit" className="btn btn-success"><i className="bi bi-check-circle me-1"></i>Save Record</button></div></form>
          </div></div>
        </div>
      )}

      {/* Prescription Modal */}
      {showPrescModal && selected && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.75)'}}>
          <div className="modal-dialog modal-xl"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title"><i className="bi bi-prescription2 me-2"></i>Prescription — {selected.patient_name}</h5><button className="btn-close btn-close-white" onClick={()=>setShowPrescModal(false)}></button></div>
            <form onSubmit={savePresc}><div className="modal-body">
              <div className="mb-3"><label className="form-label">Notes</label><input className="form-control" value={prescData.notes} onChange={e=>setPrescData(p=>({...p,notes:e.target.value}))} placeholder="General notes..."/></div>
              <h6 className="fw-bold mb-2">💊 Medicines</h6>
              {prescData.items.map((item,i)=>(
                <div key={i} className="border rounded p-3 mb-2" style={{background:'rgba(255,255,255,0.03)'}}>
                  <div className="row g-2">
                    <div className="col-md-3"><label className="form-label">Medicine *</label>
                      <select className="form-select" value={item.medicine_id} onChange={e=>updatePrescItem(i,'medicine_id',e.target.value)} required>
                        <option value="">Select</option>
                        {medicines.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="col-md-2"><label className="form-label">Dosage</label><input className="form-control" value={item.dosage} onChange={e=>updatePrescItem(i,'dosage',e.target.value)} placeholder="500mg"/></div>
                    <div className="col-md-2"><label className="form-label">Frequency</label><input className="form-control" value={item.frequency} onChange={e=>updatePrescItem(i,'frequency',e.target.value)} placeholder="3x/day"/></div>
                    <div className="col-md-2"><label className="form-label">Duration</label><input className="form-control" value={item.duration} onChange={e=>updatePrescItem(i,'duration',e.target.value)} placeholder="5 days"/></div>
                    <div className="col-md-1"><label className="form-label">Qty</label><input type="number" className="form-control" value={item.quantity} onChange={e=>updatePrescItem(i,'quantity',e.target.value)} min={1}/></div>
                    <div className="col-md-2 d-flex align-items-end">
                      {prescData.items.length>1 && <button type="button" className="btn btn-sm btn-outline-danger w-100" onClick={()=>removePrescItem(i)}><i className="bi bi-trash"></i></button>}
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={addPrescItem}><i className="bi bi-plus me-1"></i>Add Medicine</button>
            </div><div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={()=>setShowPrescModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary"><i className="bi bi-prescription2 me-1"></i>Create Prescription</button>
            </div></form>
          </div></div>
        </div>
      )}

      {/* Lab Order Modal */}
      {showLabModal && selected && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.75)'}}>
          <div className="modal-dialog"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title"><i className="bi bi-flask me-2"></i>Lab Order — {selected.patient_name}</h5><button className="btn-close btn-close-white" onClick={()=>setShowLabModal(false)}></button></div>
            <form onSubmit={saveLabOrder}><div className="modal-body">
              <div className="mb-3"><label className="form-label">Select Tests *</label>
                <div style={{maxHeight:180,overflowY:'auto',border:'1px solid rgba(255,255,255,0.1)',borderRadius:8,padding:8}}>
                  {labTests.map(t=>(
                    <div key={t.id} className="form-check mb-1">
                      <input type="checkbox" className="form-check-input" id={`t${t.id}`}
                        checked={labData.tests.includes(t.id)}
                        onChange={e=>setLabData(l=>({...l,tests:e.target.checked?[...l.tests,t.id]:l.tests.filter(x=>x!==t.id)}))}/>
                      <label className="form-check-label" htmlFor={`t${t.id}`} style={{color:'#e2e8f0',fontSize:13}}>
                        {t.name} <span style={{color:'rgba(255,255,255,0.4)'}}>Rs. {t.price}</span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mb-3"><label className="form-label">Priority</label>
                <select className="form-select" value={labData.priority} onChange={e=>setLabData(l=>({...l,priority:e.target.value}))}>
                  <option value="normal">Normal</option><option value="urgent">Urgent</option><option value="stat">STAT</option>
                </select>
              </div>
              <div className="mb-3"><label className="form-label">Notes</label><textarea className="form-control" rows={2} value={labData.notes} onChange={e=>setLabData(l=>({...l,notes:e.target.value}))}/></div>
            </div><div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={()=>setShowLabModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-info"><i className="bi bi-flask me-1"></i>Create Lab Order</button>
            </div></form>
          </div></div>
        </div>
      )}
    </DashboardLayout>
  );
};

// ===========================
// Doctor - Create Prescription
// ===========================
export const DoctorPrescriptions = () => {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [medicines, setMedicines] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [form, setForm] = useState({ appointment_id:'', patient_id:'', notes:'', items:[{ medicine_id:'', dosage:'', frequency:'', duration:'', quantity:1, instructions:'' }] });

  useEffect(() => {
    medicineAPI.getAll({ limit:100 }).then(r => setMedicines(r.data.data||[])).catch(()=>{});
    appointmentAPI.getAll({ status:'consultation', limit:50 }).then(r => setAppointments(r.data.data||[])).catch(()=>{});
    loadPrescriptions();
  }, [page]);

  const loadPrescriptions = async () => {
    setLoading(true);
    try {
      const r = await appointmentAPI.getAll({ limit:10, page });
      setPrescriptions(r.data.data||[]); setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { medicine_id:'', dosage:'', frequency:'', duration:'', quantity:1, instructions:'' }] }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_,idx)=>idx!==i) }));
  const updateItem = (i, k, v) => setForm(f => ({ ...f, items: f.items.map((item,idx) => idx===i ? {...item,[k]:v} : item) }));

  const handleSave = async (e) => {
    e.preventDefault();
    const apt = appointments.find(a => a.id === parseInt(form.appointment_id));
    try {
      await prescriptionAPI.create({ ...form, patient_id: apt?.patient_id });
      toast.success('Prescription created!');
      setShowModal(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  return (
    <DashboardLayout>
      <PageHeader title="Prescriptions" actions={
        <button className="btn btn-primary btn-sm" onClick={()=>setShowModal(true)}><i className="bi bi-plus-circle me-1"></i>New Prescription</button>
      } />
      <div className="content-area">
        <div className="card border-0 shadow-sm">
          <div className="text-center py-5 text-muted">
            <i className="bi bi-prescription2" style={{fontSize:40}}></i>
            <p className="mt-2">Select appointment to view prescriptions</p>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-xl"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">Create Prescription</h5><button className="btn-close btn-close-white" onClick={()=>setShowModal(false)}></button></div>
            <form onSubmit={handleSave}><div className="modal-body">
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label">Appointment *</label>
                  <select className="form-select" value={form.appointment_id} onChange={e=>setForm({...form,appointment_id:e.target.value})} required>
                    <option value="">Select appointment</option>
                    {appointments.map(a=><option key={a.id} value={a.id}>{a.patient_name} - {new Date(a.appointment_date).toLocaleDateString()}</option>)}
                  </select>
                </div>
                <div className="col-md-6"><label className="form-label">Notes</label><input className="form-control" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} /></div>
              </div>

              <h6 className="fw-bold mb-3">Medicines</h6>
              {form.items.map((item,i) => (
                <div key={i} className="border rounded p-3 mb-2">
                  <div className="row g-2">
                    <div className="col-md-3">
                      <select className="form-select form-select-sm" value={item.medicine_id} onChange={e=>updateItem(i,'medicine_id',e.target.value)} required>
                        <option value="">Select Medicine</option>
                        {medicines.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Dosage (e.g. 500mg)" value={item.dosage} onChange={e=>updateItem(i,'dosage',e.target.value)} /></div>
                    <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Frequency (e.g. 3x/day)" value={item.frequency} onChange={e=>updateItem(i,'frequency',e.target.value)} /></div>
                    <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Duration (e.g. 5 days)" value={item.duration} onChange={e=>updateItem(i,'duration',e.target.value)} /></div>
                    <div className="col-md-1"><input type="number" className="form-control form-control-sm" placeholder="Qty" value={item.quantity} onChange={e=>updateItem(i,'quantity',e.target.value)} min={1} /></div>
                    <div className="col-md-1">
                      {form.items.length > 1 && <button type="button" className="btn btn-sm btn-outline-danger" onClick={()=>removeItem(i)}><i className="bi bi-x"></i></button>}
                    </div>
                    <div className="col-12"><input className="form-control form-control-sm" placeholder="Special instructions" value={item.instructions} onChange={e=>updateItem(i,'instructions',e.target.value)} /></div>
                  </div>
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={addItem}><i className="bi bi-plus me-1"></i>Add Medicine</button>
            </div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={()=>setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Create Prescription</button></div></form>
          </div></div>
        </div>
      )}
    </DashboardLayout>
  );
};

// ===========================
// Doctor Schedule
// ===========================
export const DoctorSchedule = () => {
  const [doctor, setDoctor] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const DAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];

  useEffect(() => {
    doctorAPI.getMe().then(r => {
      setDoctor(r.data.data);
      setSchedules(r.data.data?.schedules || []);
      setLoading(false);
    }).catch(()=>setLoading(false));
  }, []);

  const getSchedule = (day) => schedules.find(s => s.day_of_week === day);

  const updateSchedule = async (day, start, end, max) => {
    try {
      await doctorAPI.setSchedule(doctor.id, [{ day_of_week:day, start_time:start, end_time:end, max_patients:max }]);
      toast.success(`${day} schedule saved!`);
      const r = await doctorAPI.getMe();
      setSchedules(r.data.data?.schedules || []);
    } catch { toast.error('Failed'); }
  };

  return (
    <DashboardLayout>
      <PageHeader title="My Schedule" subtitle="Manage weekly availability" />
      <div className="content-area">
        {loading ? <div className="text-center py-5"><div className="spinner-border text-primary"></div></div> : (
          <div className="card border-0 shadow-sm">
            <div className="card-body p-0">
              {DAYS.map(day => {
                const s = getSchedule(day);
                return <DayScheduleRow key={day} day={day} schedule={s} onSave={updateSchedule} />;
              })}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

const DayScheduleRow = ({ day, schedule, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [start, setStart] = useState(schedule?.start_time?.substring(0,5) || '09:00');
  const [end, setEnd] = useState(schedule?.end_time?.substring(0,5) || '17:00');
  const [max, setMax] = useState(schedule?.max_patients || 20);

  return (
    <div className="d-flex align-items-center gap-3 p-3 border-bottom" style={{flexWrap:'wrap'}}>
      <div style={{width:120}}>
        <span className="fw-semibold text-capitalize">{day}</span>
        {schedule && <div><small className="badge-status status-confirmed ms-0">Active</small></div>}
      </div>
      {editing ? (
        <div className="d-flex gap-2 align-items-center flex-wrap">
          <input type="time" className="form-control form-control-sm" value={start} onChange={e=>setStart(e.target.value)} style={{width:120}} />
          <span>to</span>
          <input type="time" className="form-control form-control-sm" value={end} onChange={e=>setEnd(e.target.value)} style={{width:120}} />
          <input type="number" className="form-control form-control-sm" value={max} onChange={e=>setMax(e.target.value)} style={{width:80}} placeholder="Max" />
          <button className="btn btn-sm btn-success" onClick={()=>{onSave(day,start,end,max);setEditing(false);}}>Save</button>
          <button className="btn btn-sm btn-secondary" onClick={()=>setEditing(false)}>Cancel</button>
        </div>
      ) : (
        <div className="d-flex align-items-center gap-3">
          {schedule ? <span className="text-muted">{schedule.start_time?.substring(0,5)} — {schedule.end_time?.substring(0,5)} (Max: {schedule.max_patients})</span>
            : <span className="text-muted">Not scheduled</span>}
          <button className="btn btn-sm btn-outline-primary" onClick={()=>setEditing(true)}><i className="bi bi-pencil me-1"></i>Edit</button>
        </div>
      )}
    </div>
  );
};

// ===========================
// Doctor Medical Records Page
// ===========================
export const DoctorMedicalRecords = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [selected, setSelected] = useState(null);
  const [record, setRecord] = useState(null);
  const [loadingRecord, setLoadingRecord] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const r = await appointmentAPI.getAll({ status: 'completed', page, limit: 15 });
        setAppointments(r.data.data || []);
        setPagination(r.data.pagination);
      } catch {}
      setLoading(false);
    };
    load();
  }, [page]);

  const viewRecord = async (apt) => {
    setSelected(apt);
    setLoadingRecord(true);
    try {
      const r = await medicalRecordAPI.getByAppointment(apt.id);
      setRecord(r.data.data || null);
    } catch { setRecord(null); }
    setLoadingRecord(false);
  };

  const columns = [
    { label: 'Patient', render: r => (
      <div>
        <div className="fw-semibold">{r.patient_name}</div>
        <small className="text-muted">{r.patient_code}</small>
      </div>
    )},
    { label: 'Date', render: r => new Date(r.appointment_date).toLocaleDateString() },
    { key: 'appointment_type', label: 'Type', render: r => <span className="badge bg-light text-dark text-capitalize">{r.appointment_type?.replace('_', ' ')}</span> },
    { label: 'Status', render: r => <span className="badge-status status-confirmed">Completed</span> },
    { label: 'Actions', render: r => (
      <button className="btn btn-sm btn-outline-primary" onClick={() => viewRecord(r)}>
        <i className="bi bi-file-medical me-1"></i>View Record
      </button>
    )},
  ];

  return (
    <DashboardLayout>
      <PageHeader title="Medical Records" subtitle="Completed appointments with clinical records" />
      <div className="content-area">
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={appointments} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      {selected && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Medical Record — {selected.patient_name}</h5>
                <button className="btn-close btn-close-white" onClick={() => { setSelected(null); setRecord(null); }}></button>
              </div>
              <div className="modal-body">
                {loadingRecord ? (
                  <div className="text-center py-4"><div className="spinner-border text-primary"></div></div>
                ) : record ? (
                  <div>
                    <div className="row g-3 mb-3">
                      <div className="col-md-6">
                        <div className="mb-2"><span className="text-muted small">Date:</span><br />{new Date(selected.appointment_date).toLocaleDateString()}</div>
                        <div className="mb-2"><span className="text-muted small">Chief Complaint:</span><br />{record.chief_complaint || '—'}</div>
                        <div className="mb-2"><span className="text-muted small">Diagnosis:</span><br />{record.diagnosis || '—'}</div>
                      </div>
                      <div className="col-md-6">
                        <div className="mb-2"><span className="text-muted small">Treatment Plan:</span><br />{record.treatment_plan || '—'}</div>
                        <div className="mb-2"><span className="text-muted small">Follow-up:</span><br />{record.follow_up_date ? new Date(record.follow_up_date).toLocaleDateString() : 'None'}</div>
                        <div className="mb-2"><span className="text-muted small">Notes:</span><br />{record.notes || '—'}</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted">
                    <i className="bi bi-file-earmark-x" style={{ fontSize: 40 }}></i>
                    <p className="mt-2">No medical record found for this appointment.</p>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => { setSelected(null); setRecord(null); }}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
