import { Link } from 'react-router-dom';
import Img from './Img';
import { useShop } from '../context/ShopContext';
import { discount, money } from '../utils/format';

export default function ProductCard({ product }) {
  const { wishIds, toggleWish } = useShop();
  const saved = wishIds.includes(product._id);
  const soldOut = product.stock === 0;
  const off = discount(product);

  return (
    <article className="card product">
      <Link to={`/products/${product._id}`} className="product-img">
        <Img src={product.images[0]} alt={product.name} />
        {soldOut && <span className="tag tag-out">Out of stock</span>}
      </Link>
      <button
        className={`heart ${saved ? 'on' : ''}`}
        onClick={() => toggleWish(product._id)}
        aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
        aria-pressed={saved}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.7 5 6.2 5c2 0 3.2 1 3.8 2 .6-1 1.8-2 3.8-2 3.5 0 5.3 3.6 3.8 6.9C19.5 16.4 12 21 12 21z" />
        </svg>
      </button>
      <div className="product-body">
        <Link to={`/products/${product._id}`} className="product-name">{product.name}</Link>
        <div className="price-row">
          <strong>{money(product.price)}</strong>
          {off > 0 && <><s className="mrp">{money(product.mrp)}</s><span className="off">{off}% off</span></>}
        </div>
        <span className="muted small">{product.category?.name}</span>
      </div>
    </article>
  );
}
