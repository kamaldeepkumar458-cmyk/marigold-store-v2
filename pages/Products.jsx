import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useToast } from '../context/ToastContext';
import Loader from '../components/Loader';
import Empty from '../components/Empty';
import Pagination from '../components/Pagination';
import ProductCard from '../components/ProductCard';

const SORTS = [
  ['newest', 'Newest'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['name', 'Name'],
];

export default function Products() {
  const { slug } = useParams();
  const [sp, setSp] = useSearchParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);

  const search = sp.get('search') || '';
  const sort = sp.get('sort') || 'newest';
  const page = Number(sp.get('page') || 1);
  const minPrice = sp.get('minPrice') || '';
  const maxPrice = sp.get('maxPrice') || '';
  const inStock = sp.get('inStock') === 'true';
  const category = slug || '';

  const [range, setRange] = useState({ min: minPrice, max: maxPrice });

  useEffect(() => {
    api.get('/categories').then((r) => setCats(r.data.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get('/products', { params: { search, category, sort, page, minPrice, maxPrice, inStock: inStock || undefined, limit: 12 } })
      .then((r) => setData(r.data))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, [search, category, sort, page, minPrice, maxPrice, inStock]);

  const setParam = (updates) => {
    const next = new URLSearchParams(sp);
    Object.entries(updates).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in updates)) next.delete('page');
    setSp(next);
  };

  const applyPrice = (e) => {
    e.preventDefault();
    setParam({ minPrice: range.min, maxPrice: range.max });
  };

  const activeCat = cats.find((c) => c.slug === slug);

  return (
    <div className="container section">
      <div className="listing">
        <aside className="filters card pad">
          <h3>Categories</h3>
          <ul className="cat-list">
            <li><Link to="/products" className={!slug ? 'active' : ''}>All products</Link></li>
            {cats.map((c) => (
              <li key={c._id}><Link to={`/category/${c.slug}`} className={slug === c.slug ? 'active' : ''}>{c.name}</Link></li>
            ))}
          </ul>

          <h3>Price</h3>
          <form className="price-form" onSubmit={applyPrice}>
            <input type="number" min="0" placeholder="Min" value={range.min} onChange={(e) => setRange({ ...range, min: e.target.value })} aria-label="Minimum price" />
            <input type="number" min="0" placeholder="Max" value={range.max} onChange={(e) => setRange({ ...range, max: e.target.value })} aria-label="Maximum price" />
            <button className="btn btn-ghost btn-sm">Apply</button>
          </form>

          <h3>Availability</h3>
          <label className="check">
            <input type="checkbox" checked={inStock} onChange={(e) => setParam({ inStock: e.target.checked ? 'true' : '' })} />
            In stock only
          </label>
        </aside>

        <section className="results">
          <div className="card pad results-head">
            <p className="crumbs small"><Link to="/">Home</Link> / <Link to="/products">Shop</Link>{activeCat && <> / {activeCat.name}</>}</p>
            <h1 className="h2">
              {activeCat ? activeCat.name : 'All products'}
              {search && <span className="muted"> – results for “{search}”</span>}
            </h1>
            {data && <p className="muted small">{data.total} {data.total === 1 ? 'product' : 'products'} found</p>}
          </div>

          <div className="card sortbar">
            <strong>Sort by</strong>
            {SORTS.map(([value, label]) => (
              <button key={value} className={sort === value ? 'on' : ''} onClick={() => setParam({ sort: value })}>{label}</button>
            ))}
          </div>

          {loading ? <Loader /> : !data || data.products.length === 0 ? (
            <Empty title="No products match" text="Try removing a filter or searching for something else." to="/products" action="Clear filters" />
          ) : (
            <>
              <div className="grid">{data.products.map((p) => <ProductCard key={p._id} product={p} />)}</div>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => { setParam({ page: String(p) }); window.scrollTo({ top: 0 }); }} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
