import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import Loader from '../../components/Loader';

export default function AdminCategories() {
  const toast = useToast();
  const [cats, setCats] = useState(null);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null); // { _id, name }
  const [removing, setRemoving] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/categories').then((r) => setCats(r.data.categories));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError('Enter a category name');
    setError('');
    try {
      await api.post('/categories', { name });
      toast.success('Category added');
      setName('');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/categories/${editing._id}`, { name: editing.name });
      toast.success('Category updated');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/categories/${removing._id}`);
      toast.success('Category deleted');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
    setRemoving(null);
  };

  return (
    <>
      <h1 className="h2">Categories</h1>
      <form className="row gap align-start" onSubmit={add} noValidate>
        <label className="field grow">
          <span>New category</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="For example, Stationery" aria-invalid={!!error} />
          {error && <em className="err">{error}</em>}
        </label>
        <button className="btn btn-primary self-end">Add category</button>
      </form>

      {!cats ? <Loader /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Slug</th><th className="num">Products</th><th /></tr></thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c._id}>
                  <td>
                    {editing?._id === c._id ? (
                      <form className="row gap" onSubmit={saveEdit}>
                        <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} aria-label="Category name" autoFocus />
                        <button className="btn btn-primary btn-sm">Save</button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Cancel</button>
                      </form>
                    ) : c.name}
                  </td>
                  <td className="muted">{c.slug}</td>
                  <td className="num">{c.productCount}</td>
                  <td className="actions">
                    <button className="link-btn small" onClick={() => setEditing({ _id: c._id, name: c.name })}>Edit</button>
                    <button className="link-btn danger small" onClick={() => setRemoving(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {removing && <ConfirmDialog title="Delete this category?" message={`“${removing.name}” will be removed. Categories that still have products can't be deleted.`} onConfirm={remove} onCancel={() => setRemoving(null)} />}
    </>
  );
}
