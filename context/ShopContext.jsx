import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

const EMPTY = { items: [], count: 0, itemsTotal: 0, shipping: 0, tax: 0, total: 0 };

export function ShopProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [cart, setCart] = useState(EMPTY);
  const [wishIds, setWishIds] = useState([]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) {
      setCart(EMPTY);
      setWishIds([]);
      return;
    }
    api.get('/cart').then((r) => setCart(r.data)).catch(() => {});
    api.get('/wishlist').then((r) => setWishIds(r.data.products.map((p) => p._id))).catch(() => {});
  }, [userId]);

  const needLogin = () => {
    if (user) return false;
    toast.error('Log in to continue.');
    navigate('/login', { state: { from: location.pathname + location.search } });
    return true;
  };

  const run = async (fn, successMsg) => {
    try {
      const data = await fn();
      if (successMsg) toast.success(successMsg);
      return data;
    } catch (e) {
      toast.error(errMsg(e));
      return null;
    }
  };

  const addToCart = async (productId, quantity, variants) => {
    if (needLogin()) return false;
    const data = await run(() => api.post('/cart', { productId, quantity, variants }).then((r) => r.data), 'Added to cart');
    if (data) setCart(data);
    return !!data;
  };

  const updateQty = async (itemId, quantity) => {
    const data = await run(() => api.put(`/cart/${itemId}`, { quantity }).then((r) => r.data));
    if (data) setCart(data);
  };

  const removeItem = async (itemId) => {
    const data = await run(() => api.delete(`/cart/${itemId}`).then((r) => r.data), 'Removed from cart');
    if (data) setCart(data);
  };

  const reloadCart = () => api.get('/cart').then((r) => setCart(r.data));

  const toggleWish = async (productId) => {
    if (needLogin()) return;
    const has = wishIds.includes(productId);
    const data = await run(
      () => (has ? api.delete(`/wishlist/${productId}`) : api.post(`/wishlist/${productId}`)).then((r) => r.data),
      has ? 'Removed from wishlist' : 'Saved to wishlist'
    );
    if (data) setWishIds(data.products.map((p) => p._id));
  };

  return (
    <ShopContext.Provider value={{ cart, wishIds, addToCart, updateQty, removeItem, reloadCart, toggleWish }}>
      {children}
    </ShopContext.Provider>
  );
}
