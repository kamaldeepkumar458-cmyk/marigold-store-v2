import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Img from '../components/Img';
import Loader from '../components/Loader';
import ProductCard from '../components/ProductCard';

const ICONS = { Kitchen: '🍳', 'Home Decor': '🪴', 'Bags & Accessories': '👜', Clothing: '👕' };
const THEMES = ['t1', 't2', 't3'];

function Carousel({ rows }) {
  const slides = rows.slice(0, 3);
  const [i, setI] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (!slides.length) return null;
  const { cat, products } = slides[i % slides.length];
  const go = (d) => setI((i + d + slides.length) % slides.length);

  return (
    <section className={`carousel ${THEMES[i % 3]}`} aria-roledescription="carousel">
      <div className="carousel-copy">
        <h1>Refresh your {cat.name.toLowerCase()}</h1>
        <p>{cat.productCount} products picked for everyday living, delivered to your door.</p>
        <Link to={`/category/${cat.slug}`} className="btn btn-primary btn-lg">Shop {cat.name}</Link>
      </div>
      <div className="carousel-art">
        {products.slice(0, 3).map((p) => (
          <Link key={p._id} to={`/products/${p._id}`} aria-label={p.name}><Img src={p.images[0]} alt={p.name} /></Link>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <button className="car-btn prev" onClick={() => go(-1)} aria-label="Previous slide">‹</button>
          <button className="car-btn next" onClick={() => go(1)} aria-label="Next slide">›</button>
          <div className="dots">
            {slides.map((_, n) => <button key={n} className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`} />)}
          </div>
        </>
      )}
    </section>
  );
}

function ProductRow({ title, to, products }) {
  return (
    <section className="card row-card">
      <div className="row between">
        <h2>{title}</h2>
        <Link to={to} className="btn btn-ghost btn-sm">View all</Link>
      </div>
      <div className="hscroll">
        {products.map((p) => <div key={p._id} className="hitem"><ProductCard product={p} /></div>)}
      </div>
    </section>
  );
}

export default function Home() {
  const [rows, setRows] = useState(null);
  const [latest, setLatest] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [cr, lr] = await Promise.all([
          api.get('/categories'),
          api.get('/products', { params: { limit: 10, sort: 'newest' } }),
        ]);
        const rs = await Promise.all(
          cr.data.categories.map((c) =>
            api.get('/products', { params: { category: c.slug, limit: 8 } }).then((r) => ({ cat: c, products: r.data.products }))
          )
        );
        setRows(rs.filter((r) => r.products.length));
        setLatest(lr.data.products);
      } catch {
        setRows([]);
      }
    })();
  }, []);

  if (!rows) return <Loader />;

  return (
    <>
      <div className="hero-band"><div className="container"><Carousel rows={rows} /></div></div>
      <div className="container home-stack">
        {rows.length > 0 && (
          <section className="card cat-strip">
            {rows.map(({ cat }) => (
              <Link key={cat._id} to={`/category/${cat.slug}`} className="cat-icon">
                <span>{ICONS[cat.name] || '🛍️'}</span>
                {cat.name}
              </Link>
            ))}
          </section>
        )}
        {latest.length > 0 && <ProductRow title="New arrivals" to="/products" products={latest} />}
        {rows.map(({ cat, products }) => (
          <ProductRow key={cat._id} title={`Best of ${cat.name}`} to={`/category/${cat.slug}`} products={products} />
        ))}
      </div>
    </>
  );
}
