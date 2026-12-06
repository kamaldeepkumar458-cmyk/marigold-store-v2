import { Link } from 'react-router-dom';

export default function Empty({ title, text, to, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {to && (
        <Link to={to} className="btn btn-primary">
          {action}
        </Link>
      )}
    </div>
  );
}
