import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errMsg } from '../api';

export default function Register() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (form.name.trim().length < 2) err.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) err.email = 'Enter a valid email address';
    if (form.password.length < 6) err.password = 'Use at least 6 characters';
    if (form.confirm !== form.password) err.confirm = 'Passwords do not match';
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      toast.success('Account created');
      navigate(from, { replace: true });
    } catch (e2) {
      toast.error(errMsg(e2));
      setBusy(false);
    }
  };

  const Field = ({ k, label, type = 'text', auto }) => (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={form[k]} onChange={set(k)} autoComplete={auto} aria-invalid={!!errors[k]} />
      {errors[k] && <em className="err">{errors[k]}</em>}
    </label>
  );

  return (
    <div className="container section">
      <div className="auth card pad">
        <h1 className="h2">Create your account</h1>
        <form className="form" onSubmit={submit} noValidate>
          {Field({ k: 'name', label: 'Full name', auto: 'name' })}
          {Field({ k: 'email', label: 'Email', type: 'email', auto: 'email' })}
          {Field({ k: 'password', label: 'Password', type: 'password', auto: 'new-password' })}
          {Field({ k: 'confirm', label: 'Confirm password', type: 'password', auto: 'new-password' })}
          <button className="btn btn-primary btn-lg block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        </form>
        <p className="muted small center-text">Already registered? <Link to="/login" state={{ from }} className="link">Log in</Link></p>
      </div>
    </div>
  );
}
