import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Img from '../components/Img';
import Loader from '../components/Loader';
import Empty from '../components/Empty';
import ConfirmDialog from '../components/ConfirmDialog';
import { StatusBadge, Tracker } from '../components/OrderStatus';
import { fmtDate, money, variantText } from '../utils/format';

export default function OrderDetails({ confirmation = false }) {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [missing, setMissing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/orders/${id}`).then((r) => setOrder(r.data.order)).catch(() => setMissing(true));
  }, [id]);

  if (missing) return <div className="container section"><Empty title="Order not found" to="/orders" action="My orders" /></div>;
  if (!order) return <Loader />;

  const isOwner = order.user?._id === user.id;
  const canCancel = isOwner && ['Placed', 'Confirmed'].includes(order.orderStatus);
  const a = order.addressSnapshot;

  const cancel = async () => {
    setBusy(true);
    try {
      const { data } = await api.put(`/orders/${id}/cancel`);
      setOrder({ ...order, ...data.order, user: order.user });
      toast.success('Order cancelled');
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <div className="container section narrow">
      {confirmation && (
        <div className="banner">
          <h1 className="h2">Thank you, your order is placed</h1>
          <p>We've saved the details below. You can track it any time from My orders.</p>
        </div>
      )}
      <div className="row between wrap">
        <div>
          <h2 className={confirmation ? '' : 'h2'}>Order {order.orderNumber}</h2>
          <p className="muted small">Placed on {fmtDate(order.createdAt)}{!isOwner && order.user ? ` by ${order.user.name}` : ''}</p>
        </div>
        <StatusBadge status={order.orderStatus} />
      </div>

      <Tracker status={order.orderStatus} />

      <section className="card pad">
        <h3>Items</h3>
        <ul className="order-items">
          {order.items.map((i, n) => (
            <li key={n}>
              <Img src={i.image} alt="" />
              <div className="grow">
                <strong>{i.name}</strong>
                {i.variants.length > 0 && <p className="muted small">{variantText(i.variants)}</p>}
                <p className="muted small">{money(i.price)} × {i.quantity}</p>
              </div>
              <strong>{money(i.price * i.quantity)}</strong>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid2 gap-lg">
        <section className="card pad">
          <h3>Delivery address</h3>
          <p>{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
        </section>
        <section className="card pad summary flat">
          <h3>Payment</h3>
          <dl>
            <div><dt>Subtotal</dt><dd>{money(order.itemsTotal)}</dd></div>
            <div><dt>Shipping</dt><dd>{order.shipping ? money(order.shipping) : 'Free'}</dd></div>
            <div><dt>Tax</dt><dd>{money(order.tax)}</dd></div>
            <div className="total"><dt>Total</dt><dd>{money(order.total)}</dd></div>
          </dl>
          <p className="muted small">{order.paymentMethod} · {order.paymentStatus}</p>
        </section>
      </div>

      <div className="row gap wrap">
        <Link to={user.role === 'admin' && !isOwner ? '/admin/orders' : '/orders'} className="btn btn-ghost">
          {user.role === 'admin' && !isOwner ? 'Back to all orders' : 'All my orders'}
        </Link>
        {canCancel && <button className="btn btn-danger-ghost" onClick={() => setConfirm(true)}>Cancel order</button>}
      </div>

      {confirm && (
        <ConfirmDialog
          title="Cancel this order?"
          message="The items go back into stock and your test payment is marked as refunded."
          confirmLabel="Cancel order"
          busy={busy}
          onConfirm={cancel}
          onCancel={() => setConfirm(false)}
        />
      )}
    </div>
  );
}
