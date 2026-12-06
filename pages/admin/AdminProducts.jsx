import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../../api';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import Empty from '../../components/Empty';
import Img from '../../components/Img';
import Loader from '../../components/Loader';
import Pagination from '../../components/Pagination';
import { money } from '../../utils/format';

/* "Size: S, M, L" per line  <->  [{ name: 'Size', options: ['S','M','L'] }] */
const parseVariants = (text) =>
  text.split('\n').map((line) => {
    const [name, rest] = line.split(':');
    return { name: (name || '').trim(), options: (rest || '').split(',').map((o) => o.trim()).filter(Boolean) };
  }).filter((v) => v.name && v.options.length);
const variantsToText = (variants = []) => variants.map((v) => `${v.name}: ${v.options.join(', ')}`).join('\n');

function ProductForm({ product, categories, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price ?? '',
    mrp: product?.mrp || '',
    stock: product?.stock ?? '',
    category: product?.category?._id || '',
    status: product?.status || 'active',
    images: (product?.images || []).join('\n'),
    variants: variantsToText(product?.variants),
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (form.name.trim().length < 2) err.name = 'Enter a product name';
    if (form.description.trim().length < 10) err.description = 'Write at least 10 characters';
    if (!(Number(form.price) > 0)) err.price = 'Price must be above 0';
    if (form.mrp !== '' && Number(form.mrp) < Number(form.price)) err.mrp = 'MRP must be at least the price';
    if (form.stock === '' || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) err.stock = 'Stock must be a whole number';
    if (!form.category) err.category = 'Choose a category';
    const images = form.images.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!images.length) err.images = 'Add at least one image URL';
    setErrors(err);
    if (Object.keys(err).length) return;

    setBusy(true);
    const body = { ...form, price: Number(form.price), mrp: form.mrp === '' ? 0 : Number(form.mrp), stock: Number(form.stock), images, variants: parseVariants(form.variants) };
    try {
      if (product) await api.put(`/products/${product._id}`, body);
      else await api.post('/products', body);
      toast.success(product ? 'Product updated' : 'Product added');
      onSaved();
    } catch (e2) {
      toast.error(errMsg(e2));
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="dialog wide-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>{product ? 'Edit product' : 'Add product'}</h3>
        <form className="form grid2" onSubmit={submit} noValidate>
          <label className="field wide">
            <span>Name</span>
            <input value={form.name} onChange={set('name')} aria-invalid={!!errors.name} />
            {errors.name && <em className="err">{errors.name}</em>}
          </label>
          <label className="field wide">
            <span>Description</span>
            <textarea rows="3" value={form.description} onChange={set('description')} aria-invalid={!!errors.description} />
            {errors.description && <em className="err">{errors.description}</em>}
          </label>
          <label className="field">
            <span>Price (₹)</span>
            <input type="number" min="1" value={form.price} onChange={set('price')} aria-invalid={!!errors.price} />
            {errors.price && <em className="err">{errors.price}</em>}
          </label>
          <label className="field">
            <span>MRP (₹, optional, shows the discount)</span>
            <input type="number" min="0" value={form.mrp} onChange={set('mrp')} aria-invalid={!!errors.mrp} />
            {errors.mrp && <em className="err">{errors.mrp}</em>}
          </label>
          <label className="field">
            <span>Stock</span>
            <input type="number" min="0" value={form.stock} onChange={set('stock')} aria-invalid={!!errors.stock} />
            {errors.stock && <em className="err">{errors.stock}</em>}
          </label>
          <label className="field">
            <span>Category</span>
            <select value={form.category} onChange={set('category')} aria-invalid={!!errors.category}>
              <option value="">Choose…</option>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            {errors.category && <em className="err">{errors.category}</em>}
          </label>
          <label className="field">
            <span>Visibility</span>
            <select value={form.status} onChange={set('status')}>
              <option value="active">Visible in store</option>
              <option value="inactive">Hidden</option>
            </select>
          </label>
          <label className="field wide">
            <span>Image URLs (one per line)</span>
            <textarea rows="3" value={form.images} onChange={set('images')} aria-invalid={!!errors.images} />
            {errors.images && <em className="err">{errors.images}</em>}
          </label>
          <label className="field wide">
            <span>Variants (optional, one per line, like “Size: S, M, L”)</span>
            <textarea rows="2" value={form.variants} onChange={set('variants')} />
          </label>
          <div className="row gap end wide">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminProducts() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | 'new' | product
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get('/products/admin/all', { params: { search: query, page, limit: 10 } }).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [query, page]);

  useEffect(load, [load]);
  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data.categories)); }, []);

  const doSearch = (e) => { e.preventDefault(); setPage(1); setQuery(search.trim()); };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/products/${removing._id}`);
      toast.success('Product deleted');
      setRemoving(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="row between wrap">
        <h1 className="h2">Products</h1>
        <button className="btn btn-primary" onClick={() => setForm('new')}>Add product</button>
      </div>

      <form className="row gap" onSubmit={doSearch}>
        <input className="grow" placeholder="Search by name or description" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        <button className="btn btn-ghost">Search</button>
      </form>

      {!data ? <Loader /> : data.products.length === 0 ? (
        <Empty title="No products found" text="Add your first product or change the search." />
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Product</th><th>Category</th><th className="num">Price</th><th className="num">Stock</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.products.map((p) => (
                <tr key={p._id}>
                  <td><div className="cell-product"><Img src={p.images[0]} alt="" /><span>{p.name}</span></div></td>
                  <td>{p.category?.name}</td>
                  <td className="num">{money(p.price)}</td>
                  <td className="num"><span className={p.stock === 0 ? 'stock out' : p.stock <= 5 ? 'stock low' : ''}>{p.stock}</span></td>
                  <td><span className={`badge ${p.status === 'active' ? 'badge-delivered' : 'badge-cancelled'}`}>{p.status === 'active' ? 'Visible' : 'Hidden'}</span></td>
                  <td className="actions">
                    <button className="link-btn small" onClick={() => setForm(p)}>Edit</button>
                    <button className="link-btn danger small" onClick={() => setRemoving(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}

      {form && (
        <ProductForm
          product={form === 'new' ? null : form}
          categories={categories}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); load(); }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Delete this product?"
          message={`“${removing.name}” will be removed from the store. Past orders keep their own copy of the details.`}
          busy={busy}
          onConfirm={remove}
          onCancel={() => setRemoving(null)}
        />
      )}
    </>
  );
}
