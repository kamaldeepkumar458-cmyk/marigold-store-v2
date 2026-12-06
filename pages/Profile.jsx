import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AddressForm from '../components/AddressForm';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [addresses, setAddresses] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | address
  const [removing, setRemoving] = useState(null);

  useEffect(() => {
    api.get('/addresses').then((r) => setAddresses(r.data.addresses)).catch(() => setAddresses([]));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    const err = {};
    if (form.name.trim().length < 2) err.name = 'Enter your full name';
    if (form.phone && !/^\d{10}$/.test(form.phone)) err.phone = 'Phone number must be 10 digits';
    setErrors(err);
    if (Object.keys(err).length) return;
    setSaving(true);
    try {
      const { data } = await api.put('/auth/me', form);
      setUser(data.user);
      toast.success('Profile updated');
    } catch (e2) {
      toast.error(errMsg(e2));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/addresses/${removing._id}`);
      setAddresses(addresses.filter((a) => a._id !== removing._id));
      toast.success('Address deleted');
    } catch (e) {
      toast.error(errMsg(e));
    }
    setRemoving(null);
  };

  const onSaved = (a) => {
    setAddresses((list) => (list.some((x) => x._id === a._id) ? list.map((x) => (x._id === a._id ? a : x)) : [a, ...list]));
    setEditing(null);
  };

  return (
    <div className="container section narrow">
      <h1 className="h2">Profile</h1>

      <section className="card pad">
        <h3>Your details</h3>
        <form className="form grid2" onSubmit={save} noValidate>
          <label className="field">
            <span>Full name</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={!!errors.name} />
            {errors.name && <em className="err">{errors.name}</em>}
          </label>
          <label className="field">
            <span>Email</span>
            <input value={user.email} disabled />
          </label>
          <label className="field">
            <span>Phone (10 digits)</span>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-invalid={!!errors.phone} />
            {errors.phone && <em className="err">{errors.phone}</em>}
          </label>
          <div className="row gap wide">
            <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      </section>

      <section className="card pad">
        <div className="row between">
          <h3>Saved addresses</h3>
          {!editing && <button className="btn btn-ghost btn-sm" onClick={() => setEditing('new')}>Add address</button>}
        </div>
        {editing && <AddressForm initial={editing === 'new' ? undefined : editing} onSaved={onSaved} onCancel={() => setEditing(null)} />}
        {!addresses ? <Loader /> : addresses.length === 0 && !editing ? (
          <p className="muted">You haven't saved an address yet.</p>
        ) : (
          <div className="stack-sm">
            {addresses.map((a) => (
              <div key={a._id} className="addr static">
                <span>
                  <strong>{a.fullName}</strong> · {a.phone}<br />
                  {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}
                </span>
                <span className="row gap">
                  <button className="link-btn small" onClick={() => setEditing(a)}>Edit</button>
                  <button className="link-btn danger small" onClick={() => setRemoving(a)}>Delete</button>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <button className="btn btn-ghost" onClick={() => { logout(); navigate('/'); }}>Log out</button>

      {removing && <ConfirmDialog title="Delete this address?" message={`${removing.line1}, ${removing.city} will be removed from your saved addresses.`} onConfirm={remove} onCancel={() => setRemoving(null)} />}
    </div>
  );
}
