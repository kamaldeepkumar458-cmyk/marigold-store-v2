import { STEPS } from '../utils/format';

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
}

export function Tracker({ status }) {
  if (status === 'Cancelled') return <p className="notice notice-danger">This order was cancelled. Any payment is refunded.</p>;
  const current = STEPS.indexOf(status);
  return (
    <ol className="tracker">
      {STEPS.map((s, i) => (
        <li key={s} className={i <= current ? 'done' : ''}>
          <span className="tick">{i < current ? '✓' : ''}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}
