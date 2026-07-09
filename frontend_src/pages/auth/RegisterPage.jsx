import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../../services/api';
import { toast } from 'react-toastify';

const RegisterPage = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm_password: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    try {
      await authAPI.register({ ...form, role: 'patient' });
      toast.success('Account created! Please login.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="login-page d-flex align-items-center justify-content-center p-3">
      <div style={{ width: '100%', maxWidth: 480 }}>
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-white mb-3"
            style={{ width: 64, height: 64 }}>
            <i className="bi bi-heart-pulse-fill text-danger" style={{ fontSize: 30 }}></i>
          </div>
          <h2 className="text-white fw-bold mb-1">SmartCare</h2>
          <p className="text-white-50 mb-0">Create your patient account</p>
        </div>

        <div className="card login-card">
          <div className="card-body p-4">
            <h5 className="fw-bold mb-4">Patient Registration</h5>
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">Full Name *</label>
                  <input type="text" className="form-control" placeholder="John Doe" value={form.name} onChange={set('name')} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Email *</label>
                  <input type="email" className="form-control" placeholder="john@example.com" value={form.email} onChange={set('email')} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone</label>
                  <input type="tel" className="form-control" placeholder="+1-555-0000" value={form.phone} onChange={set('phone')} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Password *</label>
                  <input type="password" className="form-control" placeholder="Min 8 chars" value={form.password} onChange={set('password')} required minLength={8} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Confirm Password *</label>
                  <input type="password" className="form-control" placeholder="Repeat password" value={form.confirm_password} onChange={set('confirm_password')} required />
                </div>
                <div className="col-12">
                  <div className="alert alert-info py-2 mb-0" style={{ fontSize: 12 }}>
                    <i className="bi bi-info-circle me-1"></i>
                    Password must contain uppercase, lowercase, number & special character
                  </div>
                </div>
                <div className="col-12">
                  <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                    {loading ? <span className="spinner-border spinner-border-sm me-2"></span> : null}
                    Create Account
                  </button>
                </div>
              </div>
            </form>
            <hr />
            <p className="text-center text-muted mb-0" style={{ fontSize: 13 }}>
              Already have an account? <Link to="/login" className="text-primary fw-semibold">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
