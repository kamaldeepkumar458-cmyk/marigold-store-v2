import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';
import Img from '../components/Img';
import Loader from '../components/Loader';
import Empty from '../components/Empty';
import { FREE_SHIPPING_ABOVE, SHIPPING_FEE, discount, money } from '../utils/format';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, wishIds, toggleWish } = useShop();
  const toast = useToast();
  const [product, setProduct] = useState(null);
  const [missing, setMissing] = useState(false);
  const [selected, setSelected] = useState({});
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setProduct(null);
    setMissing(false);
    setSelected({});
    setQty(1);
    setActive(0);
    api.get(`/products/${id}`).then((r) => setProduct(r.data.product)).catch(() => setMissing(true));
  }, [id]);

  if (missing) return <div className="container section"><Empty title="Product not found" text="It may have been removed." to="/products" action="Browse products" /></div>;
  if (!product) return <Loader />;

  const soldOut = product.stock === 0;
  const saved = wishIds.includes(product._id);
  const off = discount(product);
  const stockText = soldOut ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left in stock` : 'In stock';

  const submit = async (buyNow) => {
    const unpicked = product.variants.filter((v) => !selected[v.name]);
    if (unpicked.length) return toast.error(`Select a ${unpicked.map((v) => v.name.toLowerCase()).join(' and ')} first.`);
    setBusy(true);
    const ok = await addToCart(product._id, qty, Object.entries(selected).map(([name, value]) => ({ name, value })));
    setBusy(false);
    if (ok && buyNow) navigate('/checkout');
  };

  return (
    <div className="container section">
      <p className="crumbs small">
        <Link to="/">Home</Link> / <Link to={`/category/${product.category?.slug}`}>{product.category?.name}</Link> / {product.name}
      </p>
      <div className="detail card pad">
        <div className="gallery">
          <div className="gallery-main"><Img src={product.images[active]} alt={product.name} /></div>
          {product.images.length > 1 && (
            <div className="thumbs">
              {product.images.map((src, i) => (
                <button key={i} className={i === active ? 'on' : ''} onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} aria-label={`Show image ${i + 1}`}>
                  <Img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-info">
          <h1 className="h2">{product.name}</h1>
          <Link to={`/category/${product.category?.slug}`} className="link small">More in {product.category?.name}</Link>
          <hr />
          <div className="price-row big">
            {off > 0 && <span className="off">−{off}%</span>}
            <span className="price">{money(product.price)}</span>
          </div>
          {off > 0 && <p className="muted small">M.R.P.: <s>{money(product.mrp)}</s></p>}

          {product.variants.map((v) => (
            <div key={v.name} className="variant">
              <span className="label">{v.name}{selected[v.name] ? `: ${selected[v.name]}` : ''}</span>
              <div className="chips">
                {v.options.map((o) => (
                  <button key={o} className={`chip ${selected[v.name] === o ? 'on' : ''}`} onClick={() => setSelected({ ...selected, [v.name]: o })} aria-pressed={selected[v.name] === o}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <h3 className="mt">About this item</h3>
          <p className="desc">{product.description}</p>
        </div>

        <aside className="buybox">
          <p className="price">{money(product.price)}</p>
          <p className="small">
            <strong className="free">FREE delivery</strong> on orders of {money(FREE_SHIPPING_ABOVE)} and above. Otherwise {money(SHIPPING_FEE)}.
          </p>
          <p className={`stock ${soldOut ? 'out' : product.stock <= 5 ? 'low' : 'in'}`}>{stockText}</p>
          {!soldOut && (
            <label className="qty">
              <span>Quantity</span>
              <select value={qty} onChange={(e) => setQty(Number(e.target.value))}>
                {Array.from({ length: Math.min(product.stock, 10) }, (_, n) => n + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          )}
          <button className="btn btn-primary btn-lg block" disabled={soldOut || busy} onClick={() => submit(false)}>Add to Cart</button>
          <button className="btn btn-accent btn-lg block" disabled={soldOut || busy} onClick={() => submit(true)}>Buy Now</button>
          <button className={`btn btn-ghost block ${saved ? 'saved' : ''}`} onClick={() => toggleWish(product._id)} aria-pressed={saved}>
            {saved ? 'Saved to wishlist' : 'Add to wishlist'}
          </button>
        </aside>
      </div>
    </div>
  );
}
