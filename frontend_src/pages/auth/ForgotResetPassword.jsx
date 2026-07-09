import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../../services/api';
import { toast } from 'react-toastify';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.forgotPassword({ email });
      setSent(true);
      toast.success('Reset link sent to your email!');
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page d-flex align-items-center justify-content-center p-3">
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div className="card login-card">
          <div className="card-body p-4">
            <div className="text-center mb-4">
              <i className="bi bi-lock-fill text-primary" style={{ fontSize: 40 }}></i>
              <h5 className="fw-bold mt-2">Forgot Password?</h5>
              <p className="text-muted" style={{ fontSize: 14 }}>Enter your email to receive a reset link</p>
            </div>
            {sent ? (
              <div className="text-center">
                <i className="bi bi-envelope-check text-success" style={{ fontSize: 48 }}></i>
                <p className="mt-2">Reset link sent! Check your inbox.</p>
                <Link to="/login" className="btn btn-primary w-100">Back to Login</Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label">Email Address</label>
                  <input type="email" className="form-control" placeholder="your@email.com"
                    value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm me-2"></span> : null}
                  Send Reset Link
                </button>
                <div className="text-center mt-3">
                  <Link to="/login" className="text-muted" style={{ fontSize: 13 }}>Back to Login</Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ResetPasswordPage = () => {
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const token = new URLSearchParams(window.location.search).get('token');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    try {
      await authAPI.resetPassword({ token, password: form.password });
      setDone(true);
      toast.success('Password reset successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page d-flex align-items-center justify-content-center p-3">
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div className="card login-card">
          <div className="card-body p-4">
            <div className="text-center mb-4">
              <i className="bi bi-shield-lock text-primary" style={{ fontSize: 40 }}></i>
              <h5 className="fw-bold mt-2">Reset Password</h5>
            </div>
            {done ? (
              <div className="text-center">
                <i className="bi bi-check-circle text-success" style={{ fontSize: 48 }}></i>
                <p className="mt-2">Password reset successfully!</p>
                <Link to="/login" className="btn btn-primary w-100">Login Now</Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label">New Password</label>
                  <input type="password" className="form-control" value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} />
                </div>
                <div className="mb-3">
                  <label className="form-label">Confirm Password</label>
                  <input type="password" className="form-control" value={form.confirm}
                    onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
                </div>
                <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm me-2"></span> : null}
                  Reset Password
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
