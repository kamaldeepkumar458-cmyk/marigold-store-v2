import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../../api';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import Empty from '../../components/Empty';
import Loader from '../../components/Loader';
import Pagination from '../../components/Pagination';
import { StatusBadge } from '../../components/OrderStatus';
import { NEXT, fmtDate, money } from '../../utils/format';

function StatusControl({ order, onUpdated }) {
  const toast = useToast();
  const options = NEXT[order.orderStatus];
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!options.length) return <span className="muted small">No further changes</span>;

  const apply = async () => {
    setBusy(true);
    try {
      await api.put(`/orders/${order._id}/status`, { status: next });
      toast.success(`Order marked ${next.toLowerCase()}`);
      setNext('');
      onUpdated();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <div className="row gap">
      <select value={next} onChange={(e) => setNext(e.target.value)} aria-label={`Change status of ${order.orderNumber}`}>
        <option value="">Change to…</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      <button className="btn btn-ghost btn-sm" disabled={!next || busy} onClick={() => (next === 'Cancelled' ? setConfirm(true) : apply())}>Update</button>
      {confirm && (
        <ConfirmDialog
          title="Cancel this order?"
          message={`${order.orderNumber} will be cancelled, its items return to stock and the payment is marked refunded.`}
          confirmLabel="Cancel order"
          busy={busy}
          onConfirm={apply}
          onCancel={() => setConfirm(false)}
        />
      )}
    </div>
  );
}

export default function AdminOrders() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    api.get('/orders/admin/all', { params: { status, search: query, page } }).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [status, query, page]);
  useEffect(load, [load]);

  return (
    <>
      <h1 className="h2">Orders</h1>
      <div className="row gap wrap">
        <form className="row gap grow" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search.trim()); }}>
          <input className="grow" placeholder="Search by order number" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search orders" />
          <button className="btn btn-ghost">Search</button>
        </form>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="">All statuses</option>
          {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {!data ? <Loader /> : data.orders.length === 0 ? <Empty title="No orders found" text="Try a different status or order number." /> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="num">Total</th><th>Update status</th></tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o._id}>
                  <td><Link to={`/orders/${o._id}`} className="link">{o.orderNumber}</Link></td>
                  <td>{o.user?.name || 'Deleted user'}<br /><span className="muted small">{o.user?.email}</span></td>
                  <td>{fmtDate(o.createdAt)}</td>
                  <td><StatusBadge status={o.orderStatus} /></td>
                  <td className="num">{money(o.total)}</td>
                  <td><StatusControl order={o} onUpdated={load} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </>
  );
}
