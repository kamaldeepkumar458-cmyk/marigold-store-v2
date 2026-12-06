import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart, wishIds } = useShop();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [cats, setCats] = useState([]);
  const [menu, setMenu] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    api.get('/categories').then((r) => setCats(r.data.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const search = (e) => {
    e.preventDefault();
    const base = cat ? `/category/${cat}` : '/products';
    navigate(q.trim() ? `${base}?search=${encodeURIComponent(q.trim())}` : base);
  };

  return (
    <header className="nav">
      <div className="nav-top">
        <div className="container nav-row">
          <Link to="/" className="brand"><span className="brand-dot" />Marigold</Link>

          <form className="nav-search" onSubmit={search} role="search">
            <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Search in category">
              <option value="">All</option>
              {cats.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
            </select>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for products, brands and more" aria-label="Search products" />
            <button aria-label="Search">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#131921" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            </button>
          </form>

          <div className="nav-actions">
            {user ? (
              <div className="account" ref={ref}>
                <button className="nav-item" onClick={() => setMenu(!menu)} aria-expanded={menu}>
                  <small>Hello, {user.name.split(' ')[0]}</small><b>Account ▾</b>
                </button>
                {menu && (
                  <div className="menu" onClick={() => setMenu(false)}>
                    <Link to="/orders">My orders</Link>
                    <Link to="/wishlist">Wishlist</Link>
                    <Link to="/profile">Profile and addresses</Link>
                    {user.role === 'admin' && <Link to="/admin">Admin dashboard</Link>}
                    <button onClick={() => { logout(); navigate('/'); }}>Log out</button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="nav-item"><small>Hello, sign in</small><b>Account</b></Link>
            )}
            <Link to="/orders" className="nav-item hide-sm"><small>Returns</small><b>and Orders</b></Link>
            <Link to="/wishlist" className="nav-item hide-sm"><small>Your</small><b>Wishlist{wishIds.length > 0 ? ` (${wishIds.length})` : ''}</b></Link>
            <Link to="/cart" className="nav-cart" aria-label={`Cart, ${cart.count} items`}>
              <svg viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3 5h4l3 14h14l3-10H9" /><circle cx="12" cy="25" r="1.8" /><circle cx="23" cy="25" r="1.8" /></svg>
              <b>Cart</b>
              <span className="cart-count">{cart.count}</span>
              </Link>
          </div>
        </div>
      </div>

      <div className="nav-sub">
        <div className="container nav-sub-row">
          <NavLink to="/products" end>All products</NavLink>
          {cats.map((c) => <NavLink key={c._id} to={`/category/${c.slug}`}>{c.name}</NavLink>)}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </div>
      </div>
    </header>
  );
}
