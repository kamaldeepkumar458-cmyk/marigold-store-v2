import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function Footer() {
  const [cats, setCats] = useState([]);
  useEffect(() => { api.get('/categories').then((r) => setCats(r.data.categories)).catch(() => {}); }, []);

  return (
    <footer className="footer">
      <button className="to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top</button>
      <div className="footer-main">
        <div className="container footer-cols">
          <div>
            <h4>Shop</h4>
            {cats.map((c) => <Link key={c._id} to={`/category/${c.slug}`}>{c.name}</Link>)}
          </div>
          <div>
            <h4>Your account</h4>
            <Link to="/orders">Your orders</Link>
            <Link to="/wishlist">Your wishlist</Link>
            <Link to="/cart">Your cart</Link>
            <Link to="/profile">Profile and addresses</Link>
          </div>
          <div>
            <h4>About this store</h4>
            <p>Marigold is a demo store. Payments are simulated and no real card details are collected.</p>
          </div>
        </div>
      </div>
      <div className="footer-base">
        <Link to="/" className="brand"><span className="brand-dot" />Marigold</Link>
        <p>© 2026 Marigold demo store</p>
      </div>
    </footer>
  );
}
