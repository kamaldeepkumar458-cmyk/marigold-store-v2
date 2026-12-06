import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import Img from '../components/Img';
import Empty from '../components/Empty';
import { money, variantText } from '../utils/format';

export default function Cart() {
  const { cart, updateQty, removeItem } = useShop();

  if (!cart.items.length) {
    return <div className="container section"><Empty title="Your cart is empty" text="Add a few things and they'll wait for you here." to="/products" action="Start shopping" /></div>;
  }

  return (
    <div className="container section">
      <h1 className="h2">Shopping Cart</h1>
      <div className="two-col">
        <div className="stack">
          {cart.items.map((i) => (
            <div key={i._id} className="card line">
              <Link to={`/products/${i.product._id}`} className="line-img"><Img src={i.product.image} alt={i.product.name} /></Link>
              <div className="line-info">
                <Link to={`/products/${i.product._id}`} className="product-name">{i.product.name}</Link>
                {i.variants.length > 0 && <span className="muted small">{variantText(i.variants)}</span>}
                <span className="muted small">{money(i.product.price)} each</span>
                <button className="link-btn danger small" onClick={() => removeItem(i._id)}>Remove</button>
              </div>
              <div className="stepper">
                <button onClick={() => updateQty(i._id, i.quantity - 1)} disabled={i.quantity <= 1} aria-label="Decrease quantity">−</button>
                <span>{i.quantity}</span>
                <button onClick={() => updateQty(i._id, i.quantity + 1)} disabled={i.quantity >= i.product.stock} aria-label="Increase quantity">+</button>
              </div>
              <strong className="line-total">{money(i.lineTotal)}</strong>
            </div>
          ))}
        </div>

        <aside className="card summary">
          <h3>Order summary</h3>
          <dl>
            <div><dt>Subtotal</dt><dd>{money(cart.itemsTotal)}</dd></div>
            <div><dt>Shipping</dt><dd>{cart.shipping ? money(cart.shipping) : 'Free'}</dd></div>
            <div><dt>Tax (5%)</dt><dd>{money(cart.tax)}</dd></div>
            <div className="total"><dt>Total</dt><dd>{money(cart.total)}</dd></div>
          </dl>
          {cart.shipping > 0 && <p className="muted small">Free shipping on orders of ₹999 and above.</p>}
          <Link to="/checkout" className="btn btn-primary btn-lg block">Proceed to buy</Link>
        </aside>
      </div>
    </div>
  );
}
