import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import { patientAPI } from '../../services/api';

const AdminPatients = () => {
  const [patients, setPatients] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await patientAPI.getAll({ page, limit: 10, search });
      setPatients(res.data.data || []);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load patients'); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, search]);

  const columns = [
    {
      label: 'Patient',
      render: (r) => (
        <div>
          <div className="fw-semibold">{r.name}</div>
          <small className="text-muted">{r.patient_code}</small>
        </div>
      ),
    },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'gender', label: 'Gender', render: (r) => <span className="text-capitalize">{r.gender || '—'}</span> },
    { key: 'blood_group', label: 'Blood Group', render: (r) => r.blood_group || '—' },
    {
      label: 'Status',
      render: (r) => (
        <span className={`badge-status ${r.is_active ? 'status-confirmed' : 'status-cancelled'}`}>
          {r.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      label: 'Actions',
      render: (r) => (
        <button className="btn btn-sm btn-outline-primary" onClick={() => setSelected(r)}>
          <i className="bi bi-eye me-1"></i>View
        </button>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader
        title="Manage Patients"
        subtitle={`${pagination?.total || 0} total patients`}
      />
      <div className="content-area">
        {/* Search */}
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <div className="row g-2">
              <div className="col-md-6">
                <div className="input-group input-group-sm">
                  <span className="input-group-text"><i className="bi bi-search"></i></span>
                  <input type="text" className="form-control" placeholder="Search by name, email, code, phone..."
                    value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                </div>
              </div>
              {search && (
                <div className="col-auto">
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => { setSearch(''); setPage(1); }}>
                    <i className="bi bi-x"></i> Clear
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={patients} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      {/* View Patient Modal */}
      {selected && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Patient Details</h5>
                <button className="btn-close btn-close-white" onClick={() => setSelected(null)}></button>
              </div>
              <div className="modal-body">
                <div className="row g-2">
                  {[
                    ['Patient Code', selected.patient_code],
                    ['Full Name', selected.name],
                    ['Email', selected.email],
                    ['Phone', selected.phone || '—'],
                    ['Gender', selected.gender || '—'],
                    ['Date of Birth', selected.date_of_birth ? new Date(selected.date_of_birth).toLocaleDateString() : '—'],
                    ['Blood Group', selected.blood_group || '—'],
                    ['Allergies', selected.allergies || '—'],
                    ['Emergency Contact', selected.emergency_contact_name || '—'],
                    ['Emergency Phone', selected.emergency_contact_phone || '—'],
                    ['Insurance', selected.insurance_provider || '—'],
                  ].map(([label, value]) => (
                    <div key={label} className="col-6">
                      <small className="text-muted d-block">{label}</small>
                      <span className="fw-semibold">{value}</span>
                    </div>
                  ))}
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

export default AdminPatients;
