export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];
export const NEXT = { Placed: ['Confirmed', 'Cancelled'], Confirmed: ['Shipped', 'Cancelled'], Shipped: ['Delivered'], Delivered: [], Cancelled: [] };

export const variantText = (variants) => (variants || []).map((v) => `${v.name}: ${v.value}`).join(', ');

export const FREE_SHIPPING_ABOVE = 999;
export const SHIPPING_FEE = 49;
export const discount = (p) => (p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0);
