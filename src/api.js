// Shared constants + helpers used across the whole app.
export const API = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

export const discountPercent = (p) =>
  p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

export const FREE_DELIVERY_ABOVE = 15000;
export const DELIVERY_FEE = 499;

export const CATEGORIES = [
  { name: 'Sofas',   image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=300&q=80' },
  { name: 'Beds',    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=300&q=80' },
  { name: 'Chairs',  image: 'https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?auto=format&fit=crop&w=300&q=80' },
  { name: 'Tables',  image: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=300&q=80' },
  { name: 'Storage', image: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=300&q=80' },
  { name: 'Décor',   image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=300&q=80' },
  { name: 'Lighting', image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=300&q=85' },
  { name: 'Office',   image: 'https://images.unsplash.com/photo-1499933374294-4584851497cc?auto=format&fit=crop&w=300&q=85' },
  { name: 'Rugs',     image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=300&q=85' },
  { name: 'Outdoor',  image: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=300&q=85' },
  { name: 'Kids',     image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=300&q=85' },
];
export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

// Order tracking steps (a cancelled order is handled separately).
export const ORDER_STEPS = ['Order Placed', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];
export const ORDER_STATUSES = [...ORDER_STEPS, 'Cancelled'];
export const RETURN_STATUSES = ['Request submitted', 'Under review', 'Approved', 'Rejected', 'Refunded'];

export const formatDate = (iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', opts) : '';
export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

// Thin fetch wrapper: throws a readable error for non-2xx responses.
export async function request(path, { method = 'GET', body, signal } = {}) {
  const res = await fetch(API + path, {
    method,
    signal,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = new Error(`Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

/** Flipkart-style price details for a list of cart/order items. */
export function calcTotals(items) {
  const mrp = items.reduce((s, i) => s + (i.oldPrice > i.price ? i.oldPrice : i.price) * i.qty, 0);
  const price = items.reduce((s, i) => s + i.price * i.qty, 0);
  const delivery = !items.length || price >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  return { mrp, price, discount: mrp - price, delivery, total: price + delivery, count: items.reduce((s, i) => s + i.qty, 0) };
}

/** Colour family for a status chip. */
export const statusTone = (status = '') =>
  ['Delivered', 'Refunded', 'Approved'].includes(status)
    ? 'ok'
    : ['Cancelled', 'Rejected'].includes(status)
    ? 'bad'
    : 'warn';
