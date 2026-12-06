import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api';
import Loader from '../../components/Loader';
import { StatusBadge } from '../../components/OrderStatus';
import { fmtDate, money } from '../../utils/format';

export default function Dashboard() {
  const [s, setS] = useState(null);

  useEffect(() => {
    api.get('/admin/stats').then((r) => setS(r.data));
  }, []);

  if (!s) return <Loader />;

  const tiles = [
    ['Total orders', s.totalOrders],
    ['Revenue', money(s.revenue)],
    ['Products', s.products],
    ['Customers', s.customers],
  ];

  return (
    <>
      <h1 className="h2">Dashboard</h1>
      <div className="tiles">
        {tiles.map(([label, value]) => (
          <div key={label} className="card tile"><span className="muted small">{label}</span><strong>{value}</strong></div>
        ))}
      </div>

      <div className="grid2 gap-lg">
        <section className="card pad">
          <h3>Orders by status</h3>
          <ul className="plain">
            {Object.entries(s.ordersByStatus).map(([k, v]) => (
              <li key={k} className="row between"><StatusBadge status={k} /><strong>{v}</strong></li>
            ))}
          </ul>
        </section>

        <section className="card pad">
          <h3>Low stock</h3>
          {s.lowStock.length === 0 ? <p className="muted">Every product has healthy stock.</p> : (
            <ul className="plain">
              {s.lowStock.map((p) => (
                <li key={p._id} className="row between">
                  <span>{p.name}</span>
                  <span className={p.stock === 0 ? 'stock out' : 'stock low'}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card pad">
        <div className="row between"><h3>Recent orders</h3><Link to="/admin/orders" className="link small">View all</Link></div>
        {s.recentOrders.length === 0 ? <p className="muted">No orders yet.</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="num">Total</th></tr></thead>
              <tbody>
                {s.recentOrders.map((o) => (
                  <tr key={o._id}>
                    <td><Link to={`/orders/${o._id}`} className="link">{o.orderNumber}</Link></td>
                    <td>{o.user?.name || 'Deleted user'}</td>
                    <td>{fmtDate(o.createdAt)}</td>
                    <td><StatusBadge status={o.orderStatus} /></td>
                    <td className="num">{money(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
