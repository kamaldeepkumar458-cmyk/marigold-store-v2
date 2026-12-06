import { useState } from 'react';
import api, { errMsg } from '../api';
import { useToast } from '../context/ToastContext';

const FIELDS = [
  ['fullName', 'Full name', 'wide'],
  ['phone', 'Phone (10 digits)', ''],
  ['pincode', 'Pincode (6 digits)', ''],
  ['line1', 'Address line 1', 'wide'],
  ['line2', 'Address line 2 (optional)', 'wide'],
  ['city', 'City', ''],
  ['state', 'State', ''],
];

export default function AddressForm({ initial, onSaved, onCancel }) {
  const toast = useToast();
  const [form, setForm] = useState({ fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', ...initial });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const validate = () => {
    const e = {};
    if (form.fullName.trim().length < 2) e.fullName = 'Enter the recipient name';
    if (!/^\d{10}$/.test(form.phone)) e.phone = 'Enter a 10 digit phone number';
    if (!form.line1.trim()) e.line1 = 'Enter the address';
    if (!form.city.trim()) e.city = 'Enter the city';
    if (!form.state.trim()) e.state = 'Enter the state';
    if (!/^\d{6}$/.test(form.pincode)) e.pincode = 'Enter a 6 digit pincode';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const { data } = initial?._id
        ? await api.put(`/addresses/${initial._id}`, form)
        : await api.post('/addresses', form);
      toast.success('Address saved');
      onSaved(data.address);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form grid2" onSubmit={submit} noValidate>
      {FIELDS.map(([key, label, wide]) => (
        <label key={key} className={`field ${wide}`}>
          <span>{label}</span>
          <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} aria-invalid={!!errors[key]} />
          {errors[key] && <em className="err">{errors[key]}</em>}
        </label>
      ))}
      <div className="row gap wide">
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save address'}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
