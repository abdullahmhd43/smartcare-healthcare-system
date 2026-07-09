import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import { medicineAPI } from '../../services/api';

const AdminMedicines = () => {
  const [medicines, setMedicines] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name:'', generic_name:'', category:'', manufacturer:'', unit:'Tablet', price:'', stock_quantity:'', reorder_level:'10', expiry_date:'', description:'' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await medicineAPI.getAll({ page, limit: 10, search, low_stock: lowStock ? 'true' : '' });
      setMedicines(res.data.data || []);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load medicines'); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, search, lowStock]);

  const openEdit = (item) => {
    setEditItem(item);
    setForm({ name:item.name, generic_name:item.generic_name||'', category:item.category||'', manufacturer:item.manufacturer||'', unit:item.unit||'Tablet', price:item.price||'', stock_quantity:item.stock_quantity||'', reorder_level:item.reorder_level||'10', expiry_date:item.expiry_date?.substring(0,10)||'', description:item.description||'' });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editItem) {
        await medicineAPI.update(editItem.id, form);
        toast.success('Medicine updated!');
      } else {
        await medicineAPI.create(form);
        toast.success('Medicine added!');
      }
      setShowModal(false); setEditItem(null);
      setForm({ name:'', generic_name:'', category:'', manufacturer:'', unit:'Tablet', price:'', stock_quantity:'', reorder_level:'10', expiry_date:'', description:'' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this medicine?')) return;
    try { await medicineAPI.delete(id); toast.success('Deleted'); load(); } catch { toast.error('Delete failed'); }
  };

  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const columns = [
    { label: 'Medicine', render: r => (<div><div className="fw-semibold">{r.name}</div><small className="text-muted">{r.generic_name}</small></div>) },
    { key: 'category', label: 'Category' },
    { key: 'unit', label: 'Unit' },
    { key: 'price', label: 'Price', render: r => `Rs. ${r.price}` },
    { label: 'Stock', render: r => (<span className={`fw-bold ${r.stock_quantity <= r.reorder_level ? 'text-danger' : 'text-success'}`}>{r.stock_quantity} {r.stock_quantity <= r.reorder_level ? '⚠️' : ''}</span>) },
    { key: 'reorder_level', label: 'Min Stock' },
    { label: 'Expiry', render: r => r.expiry_date ? new Date(r.expiry_date).toLocaleDateString() : '—' },
    { label: 'Actions', render: r => (
      <div className="d-flex gap-1">
        <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(r)}><i className="bi bi-pencil"></i></button>
        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(r.id)}><i className="bi bi-trash"></i></button>
      </div>
    )},
  ];

  return (
    <DashboardLayout>
      <PageHeader title="Medicine Inventory" subtitle={`${pagination?.total || 0} medicines`}
        actions={
          <div className="d-flex gap-2">
            <div className="form-check form-switch mb-0 d-flex align-items-center">
              <input className="form-check-input me-2" type="checkbox" checked={lowStock} onChange={e => setLowStock(e.target.checked)} id="lowStockToggle" />
              <label className="form-check-label text-danger fw-semibold" htmlFor="lowStockToggle" style={{fontSize:13}}>Low Stock Only</label>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => { setEditItem(null); setShowModal(true); }}>
              <i className="bi bi-plus-circle me-1"></i>Add Medicine
            </button>
          </div>
        }
      />
      <div className="content-area">
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <div className="input-group input-group-sm" style={{maxWidth:320}}>
              <span className="input-group-text"><i className="bi bi-search"></i></span>
              <input type="text" className="form-control" placeholder="Search medicines..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
          </div>
        </div>
        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={medicines} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      {showModal && (
        <div className="modal show d-block" style={{background:'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{editItem ? 'Edit' : 'Add'} Medicine</h5>
                <button className="btn-close btn-close-white" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6"><label className="form-label">Medicine Name *</label><input className="form-control" value={form.name} onChange={f('name')} required /></div>
                    <div className="col-md-6"><label className="form-label">Generic Name</label><input className="form-control" value={form.generic_name} onChange={f('generic_name')} /></div>
                    <div className="col-md-4"><label className="form-label">Category</label><input className="form-control" value={form.category} onChange={f('category')} /></div>
                    <div className="col-md-4"><label className="form-label">Manufacturer</label><input className="form-control" value={form.manufacturer} onChange={f('manufacturer')} /></div>
                    <div className="col-md-4"><label className="form-label">Unit</label>
                      <select className="form-select" value={form.unit} onChange={f('unit')}>
                        {['Tablet','Capsule','Syrup','Injection','Cream','Drops','Inhaler','Patch'].map(u => <option key={u}>{u}</option>)}
                      </select>
                    </div>
                    <div className="col-md-4"><label className="form-label">Price (Rs.) *</label><input type="number" className="form-control" value={form.price} onChange={f('price')} required /></div>
                    <div className="col-md-4"><label className="form-label">Stock Quantity</label><input type="number" className="form-control" value={form.stock_quantity} onChange={f('stock_quantity')} /></div>
                    <div className="col-md-4"><label className="form-label">Reorder Level</label><input type="number" className="form-control" value={form.reorder_level} onChange={f('reorder_level')} /></div>
                    <div className="col-md-6"><label className="form-label">Expiry Date</label><input type="date" className="form-control" value={form.expiry_date} onChange={f('expiry_date')} /></div>
                    <div className="col-md-6"><label className="form-label">Description</label><input className="form-control" value={form.description} onChange={f('description')} /></div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Add'} Medicine</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminMedicines;
