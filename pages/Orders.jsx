import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Img from '../components/Img';
import Loader from '../components/Loader';
import Empty from '../components/Empty';
import { StatusBadge } from '../components/OrderStatus';
import { fmtDate, money } from '../utils/format';

export default function Orders() {
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    api.get('/orders/my').then((r) => setOrders(r.data.orders)).catch(() => setOrders([]));
  }, []);

  if (!orders) return <Loader />;

  return (
    <div className="container section narrow">
      <h1 className="h2">My orders</h1>
      {orders.length === 0 ? (
        <Empty title="No orders yet" text="Once you place an order it will show up here." to="/products" action="Start shopping" />
      ) : (
        <div className="stack">
          {orders.map((o) => (
            <Link key={o._id} to={`/orders/${o._id}`} className="card order-row">
              <div className="thumbs-row">
                {o.items.slice(0, 3).map((i, n) => <Img key={n} src={i.image} alt="" />)}
              </div>
              <div className="grow">
                <strong>{o.orderNumber}</strong>
                <p className="muted small">{fmtDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.quantity, 0)} items</p>
              </div>
              <StatusBadge status={o.orderStatus} />
              <strong>{money(o.total)}</strong>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
