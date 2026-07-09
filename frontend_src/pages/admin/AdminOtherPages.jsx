// ===========================
// Admin Departments Page
// ===========================
import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import { departmentAPI, invoiceAPI, settingsAPI, auditAPI, notificationAPI } from '../../services/api';

export const AdminDepartments = () => {
  const [depts, setDepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });

  const load = async () => {
    setLoading(true);
    try { const r = await departmentAPI.getAll({ limit: 100 }); setDepts(r.data.data || []); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editItem) { await departmentAPI.update(editItem.id, form); toast.success('Updated!'); }
      else { await departmentAPI.create(form); toast.success('Created!'); }
      setShowModal(false); setEditItem(null); setForm({ name:'', description:'' }); load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const columns = [
    { key: 'name', label: 'Department Name' },
    { key: 'description', label: 'Description', render: r => r.description || '—' },
    { key: 'head_doctor_name', label: 'Head Doctor', render: r => r.head_doctor_name ? `Dr. ${r.head_doctor_name}` : '—' },
    { key: 'doctor_count', label: 'Doctors' },
    { label: 'Status', render: r => <span className={`badge-status ${r.is_active ? 'status-confirmed' : 'status-cancelled'}`}>{r.is_active ? 'Active' : 'Inactive'}</span> },
    { label: 'Actions', render: r => (
      <div className="d-flex gap-1">
        <button className="btn btn-sm btn-outline-primary" onClick={() => { setEditItem(r); setForm({ name:r.name, description:r.description||'' }); setShowModal(true); }}><i className="bi bi-pencil"></i></button>
        <button className="btn btn-sm btn-outline-danger" onClick={async () => { if(window.confirm('Delete?')) { await departmentAPI.delete(r.id); load(); } }}><i className="bi bi-trash"></i></button>
      </div>
    )},
  ];

  return (
    <DashboardLayout>
      <PageHeader title="Departments" subtitle={`${depts.length} departments`}
        actions={<button className="btn btn-primary btn-sm" onClick={() => { setEditItem(null); setForm({name:'',description:''}); setShowModal(true); }}><i className="bi bi-plus-circle me-1"></i>Add Department</button>} />
      <div className="content-area">
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={depts} loading={loading} />
        </div>
      </div>
      {showModal && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">{editItem?'Edit':'Add'} Department</h5><button className="btn-close btn-close-white" onClick={()=>setShowModal(false)}></button></div>
            <form onSubmit={handleSave}><div className="modal-body">
              <div className="mb-3"><label className="form-label">Name *</label><input className="form-control" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></div>
              <div className="mb-3"><label className="form-label">Description</label><textarea className="form-control" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} rows={3}/></div>
            </div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={()=>setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Save</button></div></form>
          </div></div>
        </div>
      )}
    </DashboardLayout>
  );
};

// ===========================
// Admin Billing Page
// ===========================

export const AdminBilling = () => {
  const [invoices, setInvoices] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [payForm, setPayForm] = useState({ amount:'', payment_method:'cash', transaction_id:'', notes:'' });

  const load = async () => {
    setLoading(true);
    try {
      const r = await invoiceAPI.getAll({ page, limit:10, payment_status: statusFilter });
      setInvoices(r.data.data || []);
      setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [page, statusFilter]);

  const handlePayment = async (e) => {
    e.preventDefault();
    try {
      await invoiceAPI.recordPayment(selected.id, payForm);
      toast.success('Payment recorded!');
      setSelected(null);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const statusColor = { pending:'status-scheduled', partial:'status-checked_in', paid:'status-confirmed', refunded:'status-waiting', cancelled:'status-cancelled' };

  const columns = [
    { key:'invoice_code', label:'Invoice #', render:r=><span className="badge bg-light text-dark">{r.invoice_code}</span> },
    { key:'patient_name', label:'Patient' },
    { label:'Date', render:r=>new Date(r.created_at).toLocaleDateString() },
    { key:'total_amount', label:'Total', render:r=>`Rs. ${parseFloat(r.total_amount).toFixed(2)}` },
    { key:'paid_amount', label:'Paid', render:r=><span className="text-success fw-semibold">Rs. {parseFloat(r.paid_amount).toFixed(2)}</span> },
    { key:'balance', label:'Balance', render:r=><span className={parseFloat(r.balance)>0?'text-danger fw-semibold':''}>Rs. {parseFloat(r.balance).toFixed(2)}</span> },
    { label:'Status', render:r=><span className={`badge-status ${statusColor[r.payment_status]||'status-scheduled'}`}>{r.payment_status}</span> },
    { label:'Actions', render:r=>(
      <div className="d-flex gap-1">
        <button className="btn btn-sm btn-outline-primary" title="Print Invoice" onClick={()=>window.open(`/admin/invoice/${r.id}/print`,'_blank')}><i className="bi bi-printer"></i></button>
        {r.payment_status !== 'paid' && r.payment_status !== 'cancelled' && (
          <button className="btn btn-sm btn-success" onClick={()=>{setSelected(r);setPayForm({amount:'',payment_method:'cash',transaction_id:'',notes:''});}}><i className="bi bi-cash me-1"></i>Pay</button>
        )}
      </div>
    )},
  ];

  return (
    <DashboardLayout>
      <PageHeader title="Billing & Invoices" subtitle={`${pagination?.total||0} invoices`} />
      <div className="content-area">
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <select className="form-select form-select-sm" style={{maxWidth:200}} value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setPage(1);}}>
              <option value="">All Status</option>
              {['pending','partial','paid','refunded','cancelled'].map(s=><option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={invoices} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>
      {selected && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog"><div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">Record Payment - {selected.invoice_code}</h5><button className="btn-close btn-close-white" onClick={()=>setSelected(null)}></button></div>
            <form onSubmit={handlePayment}><div className="modal-body">
              <div className="alert alert-info py-2 mb-3">Balance: <strong>Rs. {parseFloat(selected.balance).toFixed(2)}</strong></div>
              <div className="mb-3"><label className="form-label">Amount *</label><input type="number" className="form-control" value={payForm.amount} onChange={e=>setPayForm({...payForm,amount:e.target.value})} max={selected.balance} required /></div>
              <div className="mb-3"><label className="form-label">Payment Method</label>
                <select className="form-select" value={payForm.payment_method} onChange={e=>setPayForm({...payForm,payment_method:e.target.value})}>
                  {['cash','card','insurance','online','bank_transfer'].map(m=><option key={m} value={m}>{m.replace('_',' ')}</option>)}
                </select>
              </div>
              <div className="mb-3"><label className="form-label">Transaction ID</label><input className="form-control" value={payForm.transaction_id} onChange={e=>setPayForm({...payForm,transaction_id:e.target.value})} /></div>
              <div className="mb-3"><label className="form-label">Notes</label><input className="form-control" value={payForm.notes} onChange={e=>setPayForm({...payForm,notes:e.target.value})} /></div>
            </div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={()=>setSelected(null)}>Cancel</button><button type="submit" className="btn btn-success">Record Payment</button></div></form>
          </div></div>
        </div>
      )}
    </DashboardLayout>
  );
};

// ===========================
// Admin Settings Page
// ===========================

export const AdminSettings = () => {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editKey, setEditKey] = useState(null);
  const [editVal, setEditVal] = useState('');

  useEffect(() => {
    settingsAPI.getAll().then(r => { setSettings(r.data.data || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const handleSave = async (key) => {
    try {
      await settingsAPI.update(key, editVal);
      toast.success('Setting updated!');
      setEditKey(null);
      setSettings(s => s.map(item => item.setting_key === key ? {...item, setting_value: editVal} : item));
    } catch { toast.error('Update failed'); }
  };

  return (
    <DashboardLayout>
      <PageHeader title="System Settings" subtitle="Configure clinic settings" />
      <div className="content-area">
        <div className="card border-0 shadow-sm">
          {loading ? <div className="p-4 text-center"><div className="spinner-border text-primary"></div></div> : (
            <div className="table-responsive">
              <table className="table table-custom mb-0">
                <thead><tr><th>Setting</th><th>Description</th><th>Value</th><th>Action</th></tr></thead>
                <tbody>
                  {settings.map(s => (
                    <tr key={s.setting_key}>
                      <td><code>{s.setting_key}</code></td>
                      <td className="text-muted" style={{fontSize:13}}>{s.description}</td>
                      <td>
                        {editKey === s.setting_key
                          ? <input className="form-control form-control-sm" value={editVal} onChange={e=>setEditVal(e.target.value)} autoFocus />
                          : <span className="fw-semibold">{s.setting_value}</span>
                        }
                      </td>
                      <td>
                        {editKey === s.setting_key ? (
                          <div className="d-flex gap-1">
                            <button className="btn btn-sm btn-success" onClick={()=>handleSave(s.setting_key)}><i className="bi bi-check"></i></button>
                            <button className="btn btn-sm btn-secondary" onClick={()=>setEditKey(null)}><i className="bi bi-x"></i></button>
                          </div>
                        ) : (
                          <button className="btn btn-sm btn-outline-primary" onClick={()=>{setEditKey(s.setting_key);setEditVal(s.setting_value);}}><i className="bi bi-pencil"></i></button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

// ===========================
// Admin Audit Logs Page
// ===========================

export const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const r = await auditAPI.getLogs({ page, limit:20, action: actionFilter });
      setLogs(r.data.data||[]);
      setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [page, actionFilter]);

  const columns = [
    { label:'Date/Time', render:r=>new Date(r.created_at).toLocaleString() },
    { label:'User', render:r=>(<div><div className="fw-semibold">{r.user_name||'System'}</div><small className="text-muted text-capitalize">{r.role}</small></div>) },
    { key:'action', label:'Action', render:r=><code style={{fontSize:11}}>{r.action}</code> },
    { key:'table_name', label:'Table', render:r=>r.table_name||'—' },
    { key:'record_id', label:'Record ID', render:r=>r.record_id||'—' },
    { key:'ip_address', label:'IP', render:r=><span style={{fontSize:12}}>{r.ip_address||'—'}</span> },
    { label:'Status', render:r=><span className={`badge-status ${r.status==='success'?'status-confirmed':'status-cancelled'}`}>{r.status}</span> },
  ];

  return (
    <DashboardLayout>
      <PageHeader title="Audit Logs" subtitle="All system activity logs" />
      <div className="content-area">
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <input type="text" className="form-control form-control-sm" style={{maxWidth:250}} placeholder="Filter by action..." value={actionFilter} onChange={e=>{setActionFilter(e.target.value);setPage(1);}} />
          </div>
        </div>
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={logs} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>
    </DashboardLayout>
  );
};

// ===========================
// Notifications Page (reusable for all roles)
// ===========================
export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const r = await notificationAPI.getAll({ page, limit:20 });
      setNotifications(r.data.data||[]);
      setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [page]);

  const markRead = async (id) => {
    await notificationAPI.markRead(id);
    load();
  };
  const deleteNotif = async (id) => {
    await notificationAPI.delete(id);
    load();
  };

  const typeIcon = { appointment_reminder:'calendar-check', appointment_cancelled:'x-circle', appointment_confirmed:'check-circle', low_stock:'capsule', lab_result:'flask', billing:'receipt', general:'bell' };

  return (
    <DashboardLayout>
      <PageHeader title="Notifications"
        actions={<button className="btn btn-sm btn-outline-primary" onClick={async()=>{await notificationAPI.markAllRead();load();}}>Mark All Read</button>} />
      <div className="content-area">
        {loading ? <div className="text-center py-5"><div className="spinner-border text-primary"></div></div> :
          notifications.length === 0 ? (
            <div className="text-center py-5"><i className="bi bi-bell-slash" style={{fontSize:48,color:'#cbd5e1'}}></i><p className="text-muted mt-2">No notifications</p></div>
          ) : (
            <div className="card border-0 shadow-sm">
              {notifications.map(n => (
                <div key={n.id} className="d-flex align-items-start gap-3 p-3 border-bottom" style={{background:n.is_read?'#fff':'#eff6ff'}}>
                  <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{width:40,height:40,background:'#dbeafe'}}>
                    <i className={`bi bi-${typeIcon[n.type]||'bell'} text-primary`}></i>
                  </div>
                  <div className="flex-grow-1">
                    <div className="fw-semibold">{n.title}</div>
                    <div className="text-muted" style={{fontSize:13}}>{n.message}</div>
                    <small className="text-muted">{new Date(n.created_at).toLocaleString()}</small>
                  </div>
                  <div className="d-flex gap-1 flex-shrink-0">
                    {!n.is_read && <button className="btn btn-sm btn-outline-primary" onClick={()=>markRead(n.id)}><i className="bi bi-check"></i></button>}
                    <button className="btn btn-sm btn-outline-danger" onClick={()=>deleteNotif(n.id)}><i className="bi bi-trash"></i></button>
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


