import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { appointmentAPI, doctorAPI, departmentAPI, patientAPI, prescriptionAPI, invoiceAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// ===========================
// Patient Dashboard
// ===========================
export const PatientDashboard = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await appointmentAPI.getAll({ limit:5 });
        const all = r.data.data || [];
        setAppointments(all);
        setUpcoming(all.filter(a => ['scheduled','confirmed'].includes(a.status)));
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  return (
    <DashboardLayout>
      <PageHeader title={`Welcome, ${user?.name}`} subtitle="Your health at a glance" />
      <div className="content-area">
        <div className="row g-3 mb-4">
          <div className="col-md-4"><StatCard title="Upcoming Appointments" value={upcoming.length} icon="calendar-check" color="primary" /></div>
          <div className="col-md-4"><StatCard title="Total Visits" value={appointments.length} icon="hospital" color="success" /></div>
          <div className="col-md-4"><StatCard title="Completed Visits" value={appointments.filter(a=>a.status==='completed').length} icon="check-circle" color="info" /></div>
        </div>

        {/* Upcoming */}
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Upcoming Appointments</h6></div>
          <div className="card-body p-0">
            {upcoming.length === 0
              ? <div className="text-center py-4 text-muted"><i className="bi bi-calendar-x me-2"></i>No upcoming appointments</div>
              : upcoming.map(a => (
                <div key={a.id} className="queue-item m-2 d-flex justify-content-between align-items-center">
                  <div>
                    <div className="fw-semibold">{a.doctor_name}</div>
                    <small className="text-muted">{a.department_name} • {new Date(a.appointment_date).toLocaleDateString()} at {a.appointment_time?.substring(0,5)}</small>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))
            }
          </div>
        </div>

        {/* Recent */}
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0"><h6 className="fw-bold mb-0">Recent Appointments</h6></div>
          <div className="table-responsive">
            <table className="table table-custom mb-0">
              <thead><tr><th>Doctor</th><th>Date</th><th>Type</th><th>Status</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={4} className="text-center py-3"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
                  : appointments.map(a => (
                    <tr key={a.id}>
                      <td>{a.doctor_name}</td>
                      <td>{new Date(a.appointment_date).toLocaleDateString()}</td>
                      <td><span className="badge bg-light text-dark text-capitalize">{a.appointment_type?.replace('_',' ')}</span></td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

// ===========================
// Book Appointment
// ===========================
export const BookAppointment = () => {
  const [step, setStep] = useState(1);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ department_id:'', doctor_id:'', appointment_date:'', appointment_time:'', appointment_type:'regular', chief_complaint:'' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    departmentAPI.getAll({ limit: 100 }).then(r => setDepartments(r.data.data || [])).catch(()=>{});
  }, []);

  const loadDoctors = async (deptId) => {
    try {
      const r = await doctorAPI.getAll({ department_id: deptId, is_available: 1, limit:50 });
      setDoctors(r.data.data || []);
    } catch {}
  };

  const loadSlots = async (doctorId, date) => {
    if (!doctorId || !date) return;
    try {
      const r = await doctorAPI.getSlots(doctorId, date);
      setSlots(r.data.data || []);
    } catch {}
  };

  const handleBook = async () => {
    setLoading(true);
    try {
      await appointmentAPI.create(form);
      setSuccess(true);
      toast.success('Appointment booked successfully!');
    } catch (err) { toast.error(err.response?.data?.message || 'Booking failed'); }
    setLoading(false);
  };

  if (success) return (
    <DashboardLayout>
      <div className="content-area text-center py-5">
        <div className="mb-4"><i className="bi bi-check-circle-fill text-success" style={{fontSize:80}}></i></div>
        <h3 className="fw-bold">Appointment Booked!</h3>
        <p className="text-muted">Your appointment has been successfully scheduled.</p>
        <div className="card border-0 shadow-sm d-inline-block text-start p-4 mt-2">
          <p><strong>Doctor:</strong> Dr. {doctors.find(d=>d.id===parseInt(form.doctor_id))?.name}</p>
          <p><strong>Date:</strong> {new Date(form.appointment_date).toLocaleDateString()}</p>
          <p><strong>Time:</strong> {form.appointment_time}</p>
          <p className="mb-0"><strong>Type:</strong> <span className="text-capitalize">{form.appointment_type.replace('_',' ')}</span></p>
        </div>
        <div className="mt-4">
          <button className="btn btn-primary" onClick={() => { setSuccess(false); setStep(1); setForm({ department_id:'', doctor_id:'', appointment_date:'', appointment_time:'', appointment_type:'regular', chief_complaint:'' }); }}>
            Book Another
          </button>
        </div>
      </div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout>
      <PageHeader title="Book Appointment" subtitle="Schedule your visit" />
      <div className="content-area">
        {/* Steps indicator */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body py-3">
            <div className="d-flex justify-content-between position-relative">
              {['Department & Doctor','Date & Time','Confirm'].map((s,i) => (
                <div key={i} className={`text-center ${step > i+1 ? 'text-success' : step === i+1 ? 'text-primary fw-bold' : 'text-muted'}`} style={{flex:1}}>
                  <div className={`rounded-circle d-inline-flex align-items-center justify-content-center mb-1 ${step > i+1 ? 'bg-success text-white' : step === i+1 ? 'bg-primary text-white' : 'bg-light text-muted'}`} style={{width:32,height:32}}>
                    {step > i+1 ? <i className="bi bi-check"></i> : i+1}
                  </div>
                  <div style={{fontSize:12}}>{s}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h6 className="fw-bold mb-3">Select Department & Doctor</h6>
              <div className="mb-3">
                <label className="form-label">Department</label>
                <select className="form-select" value={form.department_id} onChange={e => {
                  const v = e.target.value;
                  setForm(f => ({...f, department_id:v, doctor_id:''}));
                  loadDoctors(v);
                }}>
                  <option value="">Choose a department</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              {doctors.length > 0 && (
                <div className="mb-3">
                  <label className="form-label">Doctor</label>
                  <div className="row g-2">
                    {doctors.map(d => (
                      <div key={d.id} className="col-md-6">
                        <div className={`card cursor-pointer border-2 ${form.doctor_id == d.id ? 'border-primary' : 'border-light'}`}
                          onClick={() => setForm(f => ({...f, doctor_id: d.id}))} style={{cursor:'pointer'}}>
                          <div className="card-body py-2 d-flex align-items-center gap-3">
                            <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center" style={{width:40,height:40}}>
                              {d.name?.charAt(0)}
                            </div>
                            <div>
                              <div className="fw-semibold">Dr. {d.name}</div>
                              <small className="text-muted">{d.specialization} • Rs.{d.consultation_fee}</small>
                            </div>
                            {form.doctor_id == d.id && <i className="bi bi-check-circle-fill text-primary ms-auto"></i>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="mb-3">
                <label className="form-label">Appointment Type</label>
                <div className="d-flex gap-2">
                  {['regular','follow_up','emergency','online'].map(t => (
                    <button key={t} type="button"
                      className={`btn btn-sm ${form.appointment_type === t ? 'btn-primary' : 'btn-outline-secondary'}`}
                      onClick={() => setForm(f => ({...f, appointment_type:t}))}>
                      {t.replace('_',' ')}
                    </button>
                  ))}
                </div>
              </div>
              <button className="btn btn-primary" disabled={!form.department_id || !form.doctor_id} onClick={() => setStep(2)}>
                Next <i className="bi bi-chevron-right ms-1"></i>
              </button>
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h6 className="fw-bold mb-3">Select Date & Time</h6>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Date</label>
                  <input type="date" className="form-control" min={new Date().toISOString().split('T')[0]}
                    value={form.appointment_date} onChange={e => { setForm(f=>({...f,appointment_date:e.target.value,appointment_time:''})); loadSlots(form.doctor_id, e.target.value); }} />
                </div>
                {slots.length > 0 && (
                  <div className="col-12">
                    <label className="form-label">Available Slots</label>
                    <div className="d-flex flex-wrap gap-2">
                      {slots.map(s => (
                        <button key={s} type="button"
                          className={`btn btn-sm ${form.appointment_time === s ? 'btn-primary' : 'btn-outline-secondary'}`}
                          onClick={() => setForm(f => ({...f, appointment_time:s}))}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {form.appointment_date && slots.length === 0 && (
                  <div className="col-12"><div className="alert alert-warning py-2">No slots available for this date. Please select another date.</div></div>
                )}
                <div className="col-12">
                  <label className="form-label">Chief Complaint / Reason</label>
                  <textarea className="form-control" rows={3} value={form.chief_complaint} onChange={e=>setForm(f=>({...f,chief_complaint:e.target.value}))} placeholder="Describe your symptoms or reason for visit..." />
                </div>
              </div>
              <div className="d-flex gap-2 mt-3">
                <button className="btn btn-outline-secondary" onClick={() => setStep(1)}><i className="bi bi-chevron-left me-1"></i>Back</button>
                <button className="btn btn-primary" disabled={!form.appointment_date || !form.appointment_time} onClick={() => setStep(3)}>
                  Next <i className="bi bi-chevron-right ms-1"></i>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3 - Confirm */}
        {step === 3 && (
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h6 className="fw-bold mb-3">Confirm Appointment</h6>
              <div className="row g-3 mb-4">
                {[
                  ['Department', departments.find(d=>d.id==form.department_id)?.name],
                  ['Doctor', `Dr. ${doctors.find(d=>d.id==form.doctor_id)?.name||''}`],
                  ['Specialization', doctors.find(d=>d.id==form.doctor_id)?.specialization],
                  ['Consultation Fee', `Rs. ${doctors.find(d=>d.id==form.doctor_id)?.consultation_fee||0}`],
                  ['Date', new Date(form.appointment_date).toLocaleDateString()],
                  ['Time', form.appointment_time],
                  ['Type', form.appointment_type.replace('_',' ')],
                  ['Complaint', form.chief_complaint || '—'],
                ].map(([l,v]) => (
                  <div key={l} className="col-md-6">
                    <small className="text-muted d-block">{l}</small>
                    <span className="fw-semibold text-capitalize">{v}</span>
                  </div>
                ))}
              </div>
              <div className="alert alert-info py-2 mb-3" style={{fontSize:13}}>
                <i className="bi bi-info-circle me-2"></i>Please arrive 15 minutes before your appointment time.
              </div>
              <div className="d-flex gap-2">
                <button className="btn btn-outline-secondary" onClick={() => setStep(2)}><i className="bi bi-chevron-left me-1"></i>Back</button>
                <button className="btn btn-success" onClick={handleBook} disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm me-2"></span> : <i className="bi bi-calendar-check me-2"></i>}
                  Confirm Booking
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

// ===========================
// Patient Appointments
// ===========================
export const PatientAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await appointmentAPI.getAll({ page, limit:10 });
      setAppointments(r.data.data||[]);
      setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [page]);

  const cancelAppointment = async (id) => {
    const reason = window.prompt('Reason for cancellation:');
    if (reason === null) return;
    try {
      await appointmentAPI.updateStatus(id, { status:'cancelled', cancellation_reason: reason });
      toast.success('Appointment cancelled');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const columns = [
    { label:'Code', render:r=><span className="badge bg-light text-dark">{r.appointment_code}</span> },
    { label:'Doctor', render:r=><div><div className="fw-semibold">{r.doctor_name}</div><small className="text-muted">{r.department_name}</small></div> },
    { label:'Date & Time', render:r=><div>{new Date(r.appointment_date).toLocaleDateString()}<br/><small className="text-muted">{r.appointment_time?.substring(0,5)}</small></div> },
    { key:'appointment_type', label:'Type', render:r=><span className="badge bg-light text-dark text-capitalize">{r.appointment_type?.replace('_',' ')}</span> },
    { label:'Status', render:r=><StatusBadge status={r.status} /> },
    { label:'Actions', render:r=>(
      <div className="d-flex gap-1">
        <button className="btn btn-sm btn-outline-primary" onClick={()=>setSelected(r)}><i className="bi bi-eye"></i></button>
        {['scheduled','confirmed'].includes(r.status) && (
          <button className="btn btn-sm btn-outline-danger" onClick={()=>cancelAppointment(r.id)}><i className="bi bi-x-circle"></i></button>
        )}
      </div>
    )},
  ];

  return (
    <DashboardLayout>
      <PageHeader title="My Appointments" subtitle={`${pagination?.total||0} total appointments`} />
      <div className="content-area">
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={appointments} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>
      {selected && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">Appointment Details</h5><button className="btn-close btn-close-white" onClick={()=>setSelected(null)}></button></div>
            <div className="modal-body">
              <div className="row g-3">
                {[['Code',selected.appointment_code],['Doctor',`${selected.doctor_name}`],['Department',selected.department_name||'—'],['Date',new Date(selected.appointment_date).toLocaleDateString()],['Time',selected.appointment_time?.substring(0,5)],['Type',selected.appointment_type?.replace('_',' ')],['Complaint',selected.chief_complaint||'—'],['Notes',selected.notes||'—']].map(([l,v])=>(
                  <div key={l} className="col-6"><small className="text-muted d-block">{l}</small><span className="fw-semibold text-capitalize">{v}</span></div>
                ))}
              </div>
              <div className="mt-3"><StatusBadge status={selected.status} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={()=>setSelected(null)}>Close</button></div>
          </div></div>
        </div>
      )}
    </DashboardLayout>
  );
};

// ===========================
// Patient Medical Records
// ===========================
export const PatientMedicalRecords = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [patientId, setPatientId] = useState(null);

  useEffect(() => {
    patientAPI.getMe().then(r => {
      const id = r.data.data?.id;
      setPatientId(id);
      return patientAPI.getMedicalRecords(id);
    }).then(r => { setRecords(r.data.data||[]); setLoading(false); }).catch(()=>setLoading(false));
  }, []);

  return (
    <DashboardLayout>
      <PageHeader title="Medical Records" subtitle="Your consultation history" />
      <div className="content-area">
        {loading ? <div className="text-center py-5"><div className="spinner-border text-primary"></div></div> :
          records.length === 0 ? (
            <div className="text-center py-5"><i className="bi bi-file-medical" style={{fontSize:48,color:'#cbd5e1'}}></i><p className="text-muted mt-2">No medical records found</p></div>
          ) : (
            records.map(r => (
              <div key={r.id} className="card border-0 shadow-sm mb-3">
                <div className="card-header bg-light d-flex justify-content-between">
                  <div><span className="fw-bold">{r.doctor_name}</span> <span className="text-muted">• {new Date(r.appointment_date).toLocaleDateString()}</span></div>
                  {r.follow_up_date && <span className="badge bg-warning text-dark">Follow-up: {new Date(r.follow_up_date).toLocaleDateString()}</span>}
                </div>
                <div className="card-body">
                  <div className="row g-3">
                    {[['Symptoms',r.symptoms],['Diagnosis',r.diagnosis],['Treatment Plan',r.treatment_plan],['Notes',r.notes]].map(([l,v])=>v&&(
                      <div key={l} className="col-md-6"><small className="text-muted fw-semibold d-block">{l}</small><p className="mb-0">{v}</p></div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )
        }
      </div>
    </DashboardLayout>
  );
};

import DataTable from '../../components/DataTable';
