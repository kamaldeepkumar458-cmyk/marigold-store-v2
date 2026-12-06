import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errMsg } from '../api';

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) err.email = 'Enter a valid email address';
    if (!form.password) err.password = 'Enter your password';
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      const u = await login(form);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}`);
      navigate(u.role === 'admin' && from === '/' ? '/admin' : from, { replace: true });
    } catch (e2) {
      toast.error(errMsg(e2));
      setBusy(false);
    }
  };

  return (
    <div className="container section">
      <div className="auth card pad">
        <h1 className="h2">Log in</h1>
        <form className="form" onSubmit={submit} noValidate>
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" aria-invalid={!!errors.email} />
            {errors.email && <em className="err">{errors.email}</em>}
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" aria-invalid={!!errors.password} />
            {errors.password && <em className="err">{errors.password}</em>}
          </label>
          <button className="btn btn-primary btn-lg block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p className="muted small center-text">New here? <Link to="/register" state={{ from }} className="link">Create an account</Link></p>
      </div>
    </div>
  );
}
