import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import { appointmentAPI, doctorAPI, departmentAPI } from '../../services/api';

const AdminAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ status: '', doctor_id: '', department_id: '', date_from: '', date_to: '', search: '' });
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10, ...filters };
      Object.keys(params).forEach(k => !params[k] && delete params[k]);
      const res = await appointmentAPI.getAll(params);
      setAppointments(res.data.data || []);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load appointments'); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, filters]);
  useEffect(() => {
    doctorAPI.getAll({ limit: 100 }).then(r => setDoctors(r.data.data || [])).catch(() => {});
    departmentAPI.getAll({ limit: 100 }).then(r => setDepartments(r.data.data || [])).catch(() => {});
  }, []);

  const handleStatusUpdate = async (id, status, reason = '') => {
    try {
      await appointmentAPI.updateStatus(id, { status, cancellation_reason: reason });
      toast.success('Status updated');
      setSelected(null);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
  };

  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]: v }));

  const columns = [
    {
      key: 'appointment_code',
      label: 'Code',
      render: (r) => <span className="badge bg-light text-dark">{r.appointment_code}</span>,
    },
    {
      label: 'Patient',
      render: (r) => (
        <div>
          <div className="fw-semibold">{r.patient_name}</div>
          <small className="text-muted">{r.patient_code}</small>
        </div>
      ),
    },
    {
      label: 'Doctor',
      render: (r) => <span>{r.doctor_name}</span>,
    },
    {
      label: 'Date & Time',
      render: (r) => (
        <div>
          <div>{new Date(r.appointment_date).toLocaleDateString()}</div>
          <small className="text-muted">{r.appointment_time?.substring(0, 5)}</small>
        </div>
      ),
    },
    { key: 'appointment_type', label: 'Type', render: (r) => <span className="badge bg-light text-dark text-capitalize">{r.appointment_type?.replace('_',' ')}</span> },
    { label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      label: 'Actions',
      render: (r) => (
        <button className="btn btn-sm btn-outline-primary" onClick={() => setSelected(r)}>
          <i className="bi bi-eye"></i>
        </button>
      ),
    },
  ];

  const STATUS_TRANSITIONS = {
    scheduled: ['confirmed', 'cancelled'],
    confirmed: ['checked_in', 'cancelled'],
    checked_in: ['waiting'],
    waiting: ['consultation'],
    consultation: ['completed', 'laboratory', 'pharmacy', 'billing'],
    laboratory: ['pharmacy', 'billing', 'completed'],
    pharmacy: ['billing', 'completed'],
    billing: ['completed'],
  };

  return (
    <DashboardLayout>
      <PageHeader title="Manage Appointments" subtitle={`${pagination?.total || 0} total appointments`} />
      <div className="content-area">
        {/* Filters */}
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <div className="row g-2">
              <div className="col-md-3">
                <input type="text" className="form-control form-control-sm" placeholder="Search..." value={filters.search}
                  onChange={e => { setFilter('search', e.target.value); setPage(1); }} />
              </div>
              <div className="col-md-2">
                <select className="form-select form-select-sm" value={filters.status} onChange={e => { setFilter('status', e.target.value); setPage(1); }}>
                  <option value="">All Status</option>
                  {['scheduled','confirmed','checked_in','waiting','consultation','laboratory','pharmacy','billing','completed','cancelled'].map(s => (
                    <option key={s} value={s}>{s.replace('_',' ')}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <select className="form-select form-select-sm" value={filters.doctor_id} onChange={e => { setFilter('doctor_id', e.target.value); setPage(1); }}>
                  <option value="">All Doctors</option>
                  {doctors.map(d => <option key={d.id} value={d.id}>Dr. {d.name}</option>)}
                </select>
              </div>
              <div className="col-md-2">
                <input type="date" className="form-control form-control-sm" value={filters.date_from}
                  onChange={e => { setFilter('date_from', e.target.value); setPage(1); }} />
              </div>
              <div className="col-md-2">
                <input type="date" className="form-control form-control-sm" value={filters.date_to}
                  onChange={e => { setFilter('date_to', e.target.value); setPage(1); }} />
              </div>
              <div className="col-md-1">
                <button className="btn btn-sm btn-outline-secondary w-100"
                  onClick={() => { setFilters({ status:'',doctor_id:'',department_id:'',date_from:'',date_to:'',search:'' }); setPage(1); }}>
                  <i className="bi bi-x"></i>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={appointments} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Appointment: {selected.appointment_code}</h5>
                <button className="btn-close btn-close-white" onClick={() => setSelected(null)}></button>
              </div>
              <div className="modal-body">
                <div className="row g-3 mb-3">
                  {[
                    ['Patient', selected.patient_name],
                    ['Patient Code', selected.patient_code],
                    ['Doctor', `${selected.doctor_name}`],
                    ['Department', selected.department_name || '—'],
                    ['Date', new Date(selected.appointment_date).toLocaleDateString()],
                    ['Time', selected.appointment_time?.substring(0,5)],
                    ['Type', selected.appointment_type?.replace('_',' ')],
                    ['Chief Complaint', selected.chief_complaint || '—'],
                  ].map(([l,v]) => (
                    <div key={l} className="col-md-6">
                      <small className="text-muted d-block">{l}</small>
                      <span className="fw-semibold text-capitalize">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="mb-0">
                  <small className="text-muted d-block mb-2">Current Status: <StatusBadge status={selected.status} /></small>
                  {STATUS_TRANSITIONS[selected.status] && (
                    <div>
                      <p className="mb-2 fw-semibold" style={{ fontSize: 13 }}>Update Status:</p>
                      <div className="d-flex flex-wrap gap-2">
                        {STATUS_TRANSITIONS[selected.status].map(s => (
                          <button key={s} className="btn btn-sm btn-outline-primary text-capitalize"
                            onClick={() => {
                              const reason = s === 'cancelled' ? prompt('Cancellation reason (optional):') || '' : '';
                              handleStatusUpdate(selected.id, s, reason);
                            }}>
                            → {s.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminAppointments;
