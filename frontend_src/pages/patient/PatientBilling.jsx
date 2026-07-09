import { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import { invoiceAPI } from '../../services/api';

const PatientBilling = () => {
  const [invoices, setInvoices] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await invoiceAPI.getMyInvoices({ page, limit: 10, payment_status: statusFilter });
      setInvoices(r.data.data || []);
      setPagination(r.data.pagination);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, statusFilter]);

  const statusColor = {
    pending: 'status-scheduled',
    partial: 'status-checked_in',
    paid: 'status-confirmed',
    refunded: 'status-waiting',
    cancelled: 'status-cancelled',
  };

  const columns = [
    { key: 'invoice_code', label: 'Invoice #', render: r => <span className="badge bg-light text-dark">{r.invoice_code}</span> },
    { label: 'Date', render: r => new Date(r.created_at).toLocaleDateString() },
    { key: 'total_amount', label: 'Total', render: r => `Rs. ${parseFloat(r.total_amount).toFixed(2)}` },
    { key: 'paid_amount', label: 'Paid', render: r => <span className="text-success fw-semibold">Rs. {parseFloat(r.paid_amount).toFixed(2)}</span> },
    { key: 'balance', label: 'Balance', render: r => <span className={parseFloat(r.balance) > 0 ? 'text-danger fw-semibold' : ''}>Rs. {parseFloat(r.balance).toFixed(2)}</span> },
    { label: 'Status', render: r => <span className={`badge-status ${statusColor[r.payment_status] || 'status-scheduled'}`}>{r.payment_status}</span> },
    {
      label: 'Actions', render: r => (
        <div className="d-flex gap-1">
          <button className="btn btn-sm btn-outline-primary" title="View Details" onClick={() => setSelected(r)}>
            <i className="bi bi-eye"></i>
          </button>
          <button className="btn btn-sm btn-outline-secondary" title="Print Invoice" onClick={() => window.open(`/admin/invoice/${r.id}/print`, '_blank')}>
            <i className="bi bi-printer"></i>
          </button>
        </div>
      ),
    },
  ];

  const totalPaid = invoices.reduce((sum, inv) => sum + parseFloat(inv.paid_amount || 0), 0);
  const totalBalance = invoices.reduce((sum, inv) => sum + parseFloat(inv.balance || 0), 0);

  return (
    <DashboardLayout>
      <PageHeader title="My Billing" subtitle="Your invoices and payment history" />
      <div className="content-area">

        {/* Summary Cards */}
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <div className="text-muted small">Total Invoices</div>
                <div className="fs-4 fw-bold">{pagination?.total || invoices.length}</div>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <div className="text-muted small">Total Paid (this page)</div>
                <div className="fs-4 fw-bold text-success">Rs. {totalPaid.toFixed(2)}</div>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <div className="text-muted small">Outstanding Balance</div>
                <div className={`fs-4 fw-bold ${totalBalance > 0 ? 'text-danger' : 'text-success'}`}>
                  Rs. {totalBalance.toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body py-2">
            <select className="form-select form-select-sm" style={{ maxWidth: 200 }} value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">All Status</option>
              {['pending', 'partial', 'paid', 'refunded', 'cancelled'].map(s => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="card border-0 shadow-sm">
          <DataTable columns={columns} data={invoices} loading={loading} pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      {/* Invoice Detail Modal */}
      {selected && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Invoice {selected.invoice_code}</h5>
                <button className="btn-close btn-close-white" onClick={() => setSelected(null)}></button>
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <div className="mb-2"><span className="text-muted small">Date:</span><br />{new Date(selected.created_at).toLocaleString()}</div>
                    <div className="mb-2"><span className="text-muted small">Status:</span><br /><span className={`badge-status ${statusColor[selected.payment_status] || ''}`}>{selected.payment_status}</span></div>
                  </div>
                  <div className="col-md-6">
                    <div className="mb-2"><span className="text-muted small">Consultation Fee:</span><br />Rs. {parseFloat(selected.consultation_fee || 0).toFixed(2)}</div>
                    <div className="mb-2"><span className="text-muted small">Lab Fee:</span><br />Rs. {parseFloat(selected.lab_fee || 0).toFixed(2)}</div>
                    <div className="mb-2"><span className="text-muted small">Medicine Fee:</span><br />Rs. {parseFloat(selected.medicine_fee || 0).toFixed(2)}</div>
                    {parseFloat(selected.discount || 0) > 0 && <div className="mb-2"><span className="text-muted small">Discount:</span><br /><span className="text-success">- Rs. {parseFloat(selected.discount).toFixed(2)}</span></div>}
                  </div>
                </div>
                <hr />
                <div className="d-flex justify-content-between">
                  <span className="fw-semibold">Total:</span>
                  <span className="fw-bold">Rs. {parseFloat(selected.total_amount).toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between text-success">
                  <span>Paid:</span>
                  <span>Rs. {parseFloat(selected.paid_amount).toFixed(2)}</span>
                </div>
                {parseFloat(selected.balance) > 0 && (
                  <div className="d-flex justify-content-between text-danger fw-semibold">
                    <span>Balance Due:</span>
                    <span>Rs. {parseFloat(selected.balance).toFixed(2)}</span>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => window.open(`/admin/invoice/${selected.id}/print`, '_blank')}>
                  <i className="bi bi-printer me-1"></i>Print
                </button>
                <button className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default PatientBilling;
