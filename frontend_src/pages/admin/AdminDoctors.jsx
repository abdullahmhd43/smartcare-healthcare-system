import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import { doctorAPI, departmentAPI } from '../../services/api';

const AdminDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '', gender: '',
    department_id: '', specialization: '', qualification: '',
    license_number: '', experience_years: '', consultation_fee: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await doctorAPI.getAll({ page, limit: 10, search, department_id: deptFilter });
      setDoctors(res.data.data || []);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load doctors'); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, search, deptFilter]);
  useEffect(() => {
    departmentAPI.getAll({ limit: 100 }).then(r => setDepartments(r.data.data || [])).catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await doctorAPI.create(form);
      toast.success('Doctor created successfully!');
      setShowModal(false);
      setForm({ name:'',email:'',password:'',phone:'',gender:'',department_id:'',specialization:'',qualification:'',license_number:'',experience_years:'',consultation_fee:'' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to create doctor'); }
  };

  const columns = [
    {
      label: 'Doctor',
      render: (r) => (
        <div className="d-flex align-items-center gap-2">
          <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center"
            style={{ width: 36, height: 36, fontSize: 14 }}>
            {r.name?.charAt(0)}
          </div>
          <div>
            <div className="fw-semibold">Dr. {r.name}</div>
            <small className="text-muted">{r.email}</small>
          </div>
        </div>
      ),
    },
    { key: 'specialization', label: 'Specialization' },
    { key: 'department_name', label: 'Department' },
    { key: 'experience_years', label: 'Experience', render: (r) => `${r.experience_years || 0} yrs` },
    { key: 'consultation_fee', label: 'Fee', render: (r) => `Rs. ${r.consultation_fee || 0}` },
    {
      label: 'Status',
      render: (r) => (
        <span className={`badge-status ${r.is_available ? 'status-confirmed' : 'status-cancelled'}`}>
          {r.is_available ? 'Available' : 'Unavailable'}
        </span>
      ),
    },
    {
      label: 'Actions',
      render: (r) => (
        <div className="d-flex gap-1">
          <button className="btn btn-sm btn-outline-primary"><i className="bi bi-eye"></i></button>
          <button className="btn btn-sm btn-outline-secondary"><i className="bi bi-pencil"></i></button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader
        title="Manage Doctors"
        subtitle={`${pagination?.total || 0} doctors registered`}
        actions={
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <i className="bi bi-plus-circle me-1"></i>Add Doctor
          </button>
        }
      />
      <div className="content-area">
        {/* Filters */}
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <div className="row g-2">
              <div className="col-md-6">
                <div className="input-group input-group-sm">
                  <span className="input-group-text"><i className="bi bi-search"></i></span>
                  <input type="text" className="form-control" placeholder="Search doctors..."
                    value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                </div>
              </div>
              <div className="col-md-3">
                <select className="form-select form-select-sm" value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}>
                  <option value="">All Departments</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <button className="btn btn-sm btn-outline-secondary" onClick={() => { setSearch(''); setDeptFilter(''); setPage(1); }}>
                  <i className="bi bi-x-circle me-1"></i>Clear
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={doctors} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add New Doctor</h5>
                <button className="btn-close btn-close-white" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleCreate}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Full Name *</label>
                      <input className="form-control" value={form.name} onChange={e => setForm({...form,name:e.target.value})} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Email *</label>
                      <input type="email" className="form-control" value={form.email} onChange={e => setForm({...form,email:e.target.value})} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Password</label>
                      <input type="password" className="form-control" placeholder="Default: Doctor@123" value={form.password} onChange={e => setForm({...form,password:e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Phone</label>
                      <input className="form-control" value={form.phone} onChange={e => setForm({...form,phone:e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Department</label>
                      <select className="form-select" value={form.department_id} onChange={e => setForm({...form,department_id:e.target.value})}>
                        <option value="">Select Department</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Specialization</label>
                      <input className="form-control" value={form.specialization} onChange={e => setForm({...form,specialization:e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Qualification</label>
                      <input className="form-control" placeholder="MBBS, MD, etc." value={form.qualification} onChange={e => setForm({...form,qualification:e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">License Number</label>
                      <input className="form-control" value={form.license_number} onChange={e => setForm({...form,license_number:e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Experience (Years)</label>
                      <input type="number" className="form-control" value={form.experience_years} onChange={e => setForm({...form,experience_years:e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Consultation Fee (Rs.)</label>
                      <input type="number" className="form-control" value={form.consultation_fee} onChange={e => setForm({...form,consultation_fee:e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Gender</label>
                      <select className="form-select" value={form.gender} onChange={e => setForm({...form,gender:e.target.value})}>
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary"><i className="bi bi-check-circle me-1"></i>Create Doctor</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminDoctors;
