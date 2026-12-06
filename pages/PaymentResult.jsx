import { Link, useSearchParams } from 'react-router-dom';

export default function PaymentResult() {
  const [sp] = useSearchParams();
  const ok = sp.get('status') === 'success';
  const orderId = sp.get('order');

  return (
    <div className="container section">
      <div className="result card pad">
        <div className={`result-icon ${ok ? 'ok' : 'bad'}`} aria-hidden="true">{ok ? '✓' : '!'}</div>
        <h1 className="h2">{ok ? 'Test payment successful' : 'Test payment failed'}</h1>
        <p className="muted">
          {ok
            ? 'Your order has been placed. This was a simulated payment, so nothing was charged.'
            : 'You were not charged and your cart is unchanged. You can try again.'}
        </p>
        <div className="row gap center wrap">
          {ok && orderId ? (
            <>
              <Link to={`/order-confirmation/${orderId}`} className="btn btn-primary">View order confirmation</Link>
              <Link to="/products" className="btn btn-ghost">Keep shopping</Link>
            </>
          ) : (
            <>
              <Link to="/checkout" className="btn btn-primary">Back to checkout</Link>
              <Link to="/cart" className="btn btn-ghost">View cart</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
