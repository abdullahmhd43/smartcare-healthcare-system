import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import { userAPI } from '../../services/api';

const STAFF_ROLES = ['receptionist', 'nurse', 'lab_staff', 'pharmacist'];

const AdminStaff = () => {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15, search };
      if (roleFilter) params.role = roleFilter;
      else params.roles = STAFF_ROLES.join(',');
      const r = await userAPI.getAll(params);
      const allUsers = r.data.data || [];
      // Filter client-side to only staff roles if no specific role is selected
      const staffOnly = roleFilter
        ? allUsers
        : allUsers.filter(u => STAFF_ROLES.includes(u.role));
      setUsers(staffOnly);
      setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, roleFilter, search]);

  const handleToggle = async (user) => {
    try {
      await userAPI.toggleActive(user.id);
      toast.success(`${user.name} ${user.is_active ? 'deactivated' : 'activated'}`);
      load();
    } catch { toast.error('Failed to update status'); }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const roleLabel = {
    receptionist: { label: 'Receptionist', color: 'primary' },
    nurse: { label: 'Nurse', color: 'success' },
    lab_staff: { label: 'Lab Staff', color: 'info' },
    pharmacist: { label: 'Pharmacist', color: 'warning' },
  };

  const columns = [
    {
      label: 'Staff Member', render: r => (
        <div className="d-flex align-items-center gap-2">
          <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 36, height: 36, fontSize: 14, fontWeight: 600 }}>
            {r.name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <div className="fw-semibold">{r.name}</div>
            <small className="text-muted">{r.email}</small>
          </div>
        </div>
      ),
    },
    {
      key: 'role', label: 'Role', render: r => {
        const rl = roleLabel[r.role] || { label: r.role, color: 'secondary' };
        return <span className={`badge bg-${rl.color} bg-opacity-10 text-${rl.color} border border-${rl.color} border-opacity-25`}>{rl.label}</span>;
      },
    },
    { key: 'phone', label: 'Phone', render: r => r.phone || '—' },
    { label: 'Last Login', render: r => r.last_login ? new Date(r.last_login).toLocaleDateString() : 'Never' },
    {
      label: 'Status', render: r => (
        <span className={`badge-status ${r.is_active ? 'status-confirmed' : 'status-cancelled'}`}>
          {r.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      label: 'Actions', render: r => (
        <button
          className={`btn btn-sm ${r.is_active ? 'btn-outline-danger' : 'btn-outline-success'}`}
          onClick={() => handleToggle(r)}
          title={r.is_active ? 'Deactivate' : 'Activate'}
        >
          <i className={`bi bi-${r.is_active ? 'person-x' : 'person-check'}`}></i>
          <span className="ms-1">{r.is_active ? 'Deactivate' : 'Activate'}</span>
        </button>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader
        title="Staff Management"
        subtitle={`${pagination?.total || users.length} staff members`}
      />
      <div className="content-area">
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <div className="d-flex gap-2 flex-wrap align-items-center">
              <select
                className="form-select form-select-sm"
                style={{ maxWidth: 180 }}
                value={roleFilter}
                onChange={e => { setRoleFilter(e.target.value); setPage(1); }}
              >
                <option value="">All Staff Roles</option>
                {STAFF_ROLES.map(r => (
                  <option key={r} value={r}>{roleLabel[r]?.label || r}</option>
                ))}
              </select>
              <form className="d-flex gap-2" onSubmit={handleSearch}>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  style={{ maxWidth: 220 }}
                  placeholder="Search by name or email..."
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                />
                <button type="submit" className="btn btn-sm btn-outline-primary">
                  <i className="bi bi-search"></i>
                </button>
                {search && (
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { setSearch(''); setSearchInput(''); setPage(1); }}>
                    <i className="bi bi-x"></i>
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={users} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminStaff;
