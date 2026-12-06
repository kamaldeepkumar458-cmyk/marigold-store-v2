import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';
import AddressForm from '../components/AddressForm';
import Empty from '../components/Empty';
import Loader from '../components/Loader';
import { money, variantText } from '../utils/format';

export default function Checkout() {
  const { cart, reloadCart } = useShop();
  const toast = useToast();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState(null);
  const [selected, setSelected] = useState('');
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    api.get('/addresses').then((r) => {
      setAddresses(r.data.addresses);
      if (r.data.addresses[0]) setSelected(r.data.addresses[0]._id);
      else setAdding(true);
    });
  }, []);

  if (!addresses) return <Loader />;
  if (!cart.items.length) {
    return <div className="container section"><Empty title="Your cart is empty" text="Add something before checking out." to="/products" action="Browse products" /></div>;
  }

  const pay = async (paymentResult) => {
    if (!selected) return toast.error('Choose a delivery address first.');
    setPaying(true);
    try {
      const { data } = await api.post('/orders', { addressId: selected, paymentResult });
      await reloadCart();
      navigate(`/payment-result?status=success&order=${data.order._id}`, { replace: true });
    } catch (e) {
      if (e.response?.status === 402) navigate('/payment-result?status=failed', { replace: true });
      else {
        toast.error(errMsg(e));
        reloadCart();
        setPaying(false);
      }
    }
  };

  return (
    <div className="container section">
      <h1 className="h2">Checkout</h1>
      <div className="two-col">
        <div className="stack">
          <section className="card pad">
            <h3><span className="step-no">1</span>Delivery address</h3>
            <div className="stack-sm">
              {addresses.map((a) => (
                <label key={a._id} className={`addr ${selected === a._id ? 'on' : ''}`}>
                  <input type="radio" name="address" checked={selected === a._id} onChange={() => setSelected(a._id)} />
                  <span>
                    <strong>{a.fullName}</strong> · {a.phone}<br />
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}
                  </span>
                </label>
              ))}
            </div>
            {adding ? (
              <div className="mt">
                <AddressForm
                  onSaved={(a) => { setAddresses([a, ...addresses]); setSelected(a._id); setAdding(false); }}
                  onCancel={() => setAdding(false)}
                />
              </div>
            ) : (
              <button className="btn btn-ghost mt" onClick={() => setAdding(true)}>Add a new address</button>
            )}
          </section>

          <section className="card pad">
            <h3><span className="step-no">2</span>Payment</h3>
            <p className="notice">This is a test payment. No card details are collected and no money moves.</p>
            <div className="row gap wrap">
              <button className="btn btn-primary btn-lg" disabled={paying} onClick={() => pay('success')}>
                {paying ? 'Processing…' : `Pay ${money(cart.total)} (test)`}
              </button>
              <button className="btn btn-ghost btn-lg" disabled={paying} onClick={() => pay('failed')}>Simulate a failed payment</button>
            </div>
          </section>
        </div>

        <aside className="card summary">
          <h3>Order summary</h3>
          <ul className="mini">
            {cart.items.map((i) => (
              <li key={i._id}>
                <span>{i.product.name} × {i.quantity}{i.variants.length > 0 && <small className="muted"> ({variantText(i.variants)})</small>}</span>
                <span>{money(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl>
            <div><dt>Subtotal</dt><dd>{money(cart.itemsTotal)}</dd></div>
            <div><dt>Shipping</dt><dd>{cart.shipping ? money(cart.shipping) : 'Free'}</dd></div>
            <div><dt>Tax (5%)</dt><dd>{money(cart.tax)}</dd></div>
            <div className="total"><dt>Total</dt><dd>{money(cart.total)}</dd></div>
          </dl>
          <Link to="/cart" className="link small">Edit cart</Link>
        </aside>
      </div>
    </div>
  );
}
