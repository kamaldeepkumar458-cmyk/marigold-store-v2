import { useEffect, useState } from 'react';
import api from '../api';
import { useShop } from '../context/ShopContext';
import Loader from '../components/Loader';
import Empty from '../components/Empty';
import ProductCard from '../components/ProductCard';

export default function Wishlist() {
  const { wishIds } = useShop();
  const [products, setProducts] = useState(null);

  useEffect(() => {
    api.get('/wishlist').then((r) => setProducts(r.data.products)).catch(() => setProducts([]));
  }, []);

  if (!products) return <Loader />;
  // hearts toggled on this page drop the item from the grid straight away
  const shown = products.filter((p) => wishIds.includes(p._id));

  return (
    <div className="container section">
      <h1 className="h2">Your wishlist</h1>
      {shown.length === 0 ? (
        <Empty title="Nothing saved yet" text="Tap the heart on any product to keep it here." to="/products" action="Browse products" />
      ) : (
        <div className="grid">{shown.map((p) => <ProductCard key={p._id} product={p} />)}</div>
      )}
    </div>
  );
}
