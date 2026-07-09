import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { invoiceAPI } from '../../services/api';

const PrintInvoice = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const printRef = useRef();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    invoiceAPI.getById(id)
      .then(r => setInvoice(r.data.data))
      .catch(() => toast.error('Invoice not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePrint = () => {
    const content = printRef.current.innerHTML;
    const w = window.open('', '_blank');
    w.document.write(`
      <html><head><title>Invoice ${invoice?.invoice_code}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Segoe UI', sans-serif; color: #1a1a2e; background: #fff; }
        .invoice-wrap { max-width: 800px; margin: 0 auto; padding: 40px; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; padding-bottom: 24px; border-bottom: 3px solid #6366f1; }
        .logo { font-size: 26px; font-weight: 800; color: #6366f1; }
        .logo small { display: block; font-size: 13px; font-weight: 400; color: #666; }
        .invoice-title { text-align: right; }
        .invoice-title h2 { font-size: 28px; font-weight: 800; color: #1a1a2e; letter-spacing: -0.5px; }
        .invoice-title .code { color: #6366f1; font-size: 16px; font-weight: 700; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-bottom: 32px; }
        .info-section h4 { font-size: 11px; font-weight: 700; color: #6366f1; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; }
        .info-section p { font-size: 14px; color: #374151; line-height: 1.8; }
        .info-section p strong { color: #1a1a2e; }
        .status-badge { display: inline-block; padding: 4px 14px; border-radius: 20px; font-size: 12px; font-weight: 700; }
        .status-paid { background: #d1fae5; color: #065f46; }
        .status-pending { background: #dbeafe; color: #1e40af; }
        .status-partial { background: #fef3c7; color: #92400e; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
        thead th { background: #f8fafc; padding: 12px 16px; text-align: left; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; border-bottom: 2px solid #e2e8f0; }
        tbody td { padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #374151; }
        .totals { background: #f8fafc; border-radius: 12px; padding: 20px; margin-left: auto; width: 320px; margin-bottom: 32px; }
        .total-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; color: #374151; }
        .total-row.grand { font-size: 18px; font-weight: 800; color: #1a1a2e; border-top: 2px solid #e2e8f0; padding-top: 12px; margin-top: 8px; }
        .total-row.paid { color: #065f46; }
        .total-row.balance { color: #991b1b; font-weight: 700; }
        .footer { text-align: center; color: #94a3b8; font-size: 12px; border-top: 1px solid #e2e8f0; padding-top: 24px; }
        @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      </style></head><body>${content}</body></html>
    `);
    w.document.close();
    setTimeout(() => { w.print(); w.close(); }, 500);
  };

  if (loading) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'#0f0c29'}}><div style={{color:'#fff'}}>Loading invoice...</div></div>;
  if (!invoice) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'#0f0c29'}}><div style={{color:'#fff'}}>Invoice not found</div></div>;

  const statusColors = { paid:'#d1fae5', pending:'#dbeafe', partial:'#fef3c7', cancelled:'#fee2e2' };
  const statusText = { paid:'#065f46', pending:'#1e40af', partial:'#92400e', cancelled:'#991b1b' };

  return (
    <div style={{minHeight:'100vh',background:'linear-gradient(135deg,#0f0c29,#302b63)',padding:20}}>
      {/* Action Bar */}
      <div style={{maxWidth:860,margin:'0 auto 20px',display:'flex',gap:10,justifyContent:'flex-end'}}>
        <button onClick={()=>navigate(-1)} style={{background:'rgba(255,255,255,0.1)',color:'#fff',border:'1px solid rgba(255,255,255,0.2)',borderRadius:10,padding:'10px 20px',cursor:'pointer',fontWeight:600,display:'flex',alignItems:'center',gap:8}}>
          <i className="bi bi-arrow-left"></i>Back
        </button>
        <button onClick={handlePrint} style={{background:'linear-gradient(135deg,#6366f1,#4f46e5)',color:'#fff',border:'none',borderRadius:10,padding:'10px 24px',cursor:'pointer',fontWeight:700,display:'flex',alignItems:'center',gap:8,boxShadow:'0 4px 15px rgba(99,102,241,0.4)'}}>
          <i className="bi bi-printer-fill"></i>Print Invoice
        </button>
      </div>

      {/* Invoice Preview */}
      <div style={{maxWidth:860,margin:'0 auto',background:'#fff',borderRadius:16,boxShadow:'0 25px 60px rgba(0,0,0,0.4)',overflow:'hidden'}}>
        <div ref={printRef}>
          <div className="invoice-wrap" style={{padding:'40px'}}>
            {/* Header */}
            <div className="header" style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:36,paddingBottom:24,borderBottom:'3px solid #6366f1'}}>
              <div>
                <div style={{fontSize:26,fontWeight:800,color:'#6366f1'}}>🏥 SmartCare</div>
                <div style={{fontSize:13,color:'#666',marginTop:2}}>Healthcare Management System</div>
                <div style={{fontSize:12,color:'#94a3b8',marginTop:8,lineHeight:1.6}}>
                  Main Hospital Road, Kandy<br/>Tel: +94 81 000 0000<br/>Email: info@smartcare.lk
                </div>
              </div>
              <div style={{textAlign:'right'}}>
                <h2 style={{fontSize:28,fontWeight:800,color:'#1a1a2e',letterSpacing:'-0.5px'}}>INVOICE</h2>
                <div style={{color:'#6366f1',fontSize:16,fontWeight:700}}>{invoice.invoice_code}</div>
                <div style={{marginTop:10}}>
                  <span style={{background:statusColors[invoice.payment_status]||'#dbeafe',color:statusText[invoice.payment_status]||'#1e40af',padding:'4px 14px',borderRadius:20,fontSize:12,fontWeight:700,textTransform:'uppercase'}}>
                    {invoice.payment_status}
                  </span>
                </div>
              </div>
            </div>

            {/* Bill To / Info Grid */}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:32,marginBottom:32}}>
              <div>
                <div style={{fontSize:11,fontWeight:700,color:'#6366f1',textTransform:'uppercase',letterSpacing:'1px',marginBottom:10}}>Bill To</div>
                <div style={{fontSize:15,fontWeight:700,color:'#1a1a2e'}}>{invoice.patient_name}</div>
                <div style={{fontSize:13,color:'#374151',lineHeight:1.8}}>
                  {invoice.patient_code && <div>{invoice.patient_code}</div>}
                  {invoice.patient_phone && <div>{invoice.patient_phone}</div>}
                  {invoice.patient_email && <div>{invoice.patient_email}</div>}
                </div>
              </div>
              <div>
                <div style={{fontSize:11,fontWeight:700,color:'#6366f1',textTransform:'uppercase',letterSpacing:'1px',marginBottom:10}}>Invoice Details</div>
                <div style={{fontSize:13,color:'#374151',lineHeight:2}}>
                  <div><strong>Date:</strong> {new Date(invoice.created_at).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}</div>
                  <div><strong>Doctor:</strong> {invoice.doctor_name}</div>
                  <div><strong>Appointment:</strong> {invoice.appointment_code}</div>
                  {invoice.insurance_provider && <div><strong>Insurance:</strong> {invoice.insurance_provider}</div>}
                </div>
              </div>
            </div>

            {/* Items Table */}
            <table style={{width:'100%',borderCollapse:'collapse',marginBottom:24}}>
              <thead>
                <tr style={{background:'#f8fafc'}}>
                  {['Description','Amount (Rs.)'].map(h=>(
                    <th key={h} style={{padding:'12px 16px',textAlign:h.includes('Amount')?'right':'left',fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.5px',color:'#64748b',borderBottom:'2px solid #e2e8f0'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['Consultation Fee', invoice.consultation_fee],
                  ['Laboratory Charges', invoice.lab_fee],
                  ['Medicine Charges', invoice.medicine_fee],
                  ['Other Charges', invoice.other_charges],
                ].filter(([,v])=>parseFloat(v||0)>0).map(([l,v])=>(
                  <tr key={l}>
                    <td style={{padding:'12px 16px',borderBottom:'1px solid #f1f5f9',fontSize:14,color:'#374151'}}>{l}</td>
                    <td style={{padding:'12px 16px',borderBottom:'1px solid #f1f5f9',fontSize:14,color:'#374151',textAlign:'right'}}>Rs. {parseFloat(v).toFixed(2)}</td>
                  </tr>
                ))}
                {parseFloat(invoice.discount||0) > 0 && (
                  <tr>
                    <td style={{padding:'12px 16px',borderBottom:'1px solid #f1f5f9',fontSize:14,color:'#065f46'}}>Discount</td>
                    <td style={{padding:'12px 16px',borderBottom:'1px solid #f1f5f9',fontSize:14,color:'#065f46',textAlign:'right'}}>- Rs. {parseFloat(invoice.discount).toFixed(2)}</td>
                  </tr>
                )}
                {parseFloat(invoice.tax||0) > 0 && (
                  <tr>
                    <td style={{padding:'12px 16px',borderBottom:'1px solid #f1f5f9',fontSize:14,color:'#374151'}}>Tax</td>
                    <td style={{padding:'12px 16px',borderBottom:'1px solid #f1f5f9',fontSize:14,color:'#374151',textAlign:'right'}}>Rs. {parseFloat(invoice.tax).toFixed(2)}</td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Totals */}
            <div style={{marginLeft:'auto',width:320,marginBottom:32}}>
              <div style={{background:'#f8fafc',borderRadius:12,padding:20}}>
                {[
                  ['Total Amount', `Rs. ${parseFloat(invoice.total_amount||0).toFixed(2)}`, false, false],
                  ['Amount Paid', `Rs. ${parseFloat(invoice.paid_amount||0).toFixed(2)}`, true, false],
                  ['Balance Due', `Rs. ${parseFloat(invoice.balance||0).toFixed(2)}`, false, parseFloat(invoice.balance||0) > 0],
                ].map(([l,v,isPaid,isBalance])=>(
                  <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',fontSize:l==='Total Amount'?'17px':'14px',fontWeight:l==='Total Amount'?800:600,color:isPaid?'#065f46':isBalance?'#991b1b':'#1a1a2e',borderTop:l==='Total Amount'?'2px solid #e2e8f0':'none',paddingTop:l==='Total Amount'?12:6,marginTop:l==='Total Amount'?8:0}}>
                    <span>{l}</span><span>{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            {invoice.notes && (
              <div style={{background:'#f8fafc',borderRadius:10,padding:'14px 18px',marginBottom:24,fontSize:13,color:'#374151'}}>
                <strong>Notes:</strong> {invoice.notes}
              </div>
            )}

            {/* Footer */}
            <div style={{textAlign:'center',color:'#94a3b8',fontSize:12,borderTop:'1px solid #e2e8f0',paddingTop:24}}>
              <p style={{marginBottom:4}}>Thank you for choosing SmartCare Healthcare System</p>
              <p>This is a computer-generated invoice. No signature required.</p>
              <p style={{marginTop:8,color:'#6366f1',fontWeight:600}}>SmartCare | Kandy, Sri Lanka | +94 81 000 0000</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrintInvoice;
