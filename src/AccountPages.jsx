import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight, Check, CheckCircle2, ChevronRight, Heart, Minus, PackageCheck, Plus, RotateCcw, Search,
  ShieldCheck, Trash2, X, XCircle,
} from 'lucide-react';
import { useStore } from './store/StoreContext';
import { useAuth } from './AuthContext';
import { useApi, useDocumentTitle, useLifecycle } from './hooks';
import {
  ORDER_STATUSES, ORDER_STEPS, RETURN_STATUSES, calcTotals, formatDate, formatDateTime, money, request, statusTone,
} from './api';
import { EmptyState, ErrorNote, Price, ProductCard, RatingBadge, SafeImg } from './components';

/** Flipkart-style "PRICE DETAILS" box, shared by cart & checkout. */
function PriceDetails({ items, children }) {
  const t = calcTotals(items);
  return (
    <aside className="price-details panel">
      <h2>PRICE DETAILS</h2>
      <div><span>Price ({t.count} item{t.count === 1 ? '' : 's'})</span><span>{money(t.mrp)}</span></div>
      <div><span>Discount</span><span className="green">− {money(t.discount)}</span></div>
      <div>
        <span>Delivery charges</span>
        {t.delivery ? <span>{money(t.delivery)}</span> : <span className="green">FREE</span>}
      </div>
      <div className="total"><span>Total amount</span><span>{money(t.total)}</span></div>
      {t.discount > 0 && <p className="green savings">You will save {money(t.discount)} on this order</p>}
      {children}
      <p className="safe"><ShieldCheck size={16} /> Safe and secure demo checkout — no payment is collected.</p>
    </aside>
  );
}

/* -------------------------------------------------------------- WISHLIST */
export function Wishlist() {
  useLifecycle('Wishlist');
  useDocumentTitle('My Wishlist');
  const { wishlist, toggleWishlist, addToCart } = useStore();
  return (
    <div className="wrap page">
      <div className="panel">
        <h1 className="page-title">My Wishlist <small>({wishlist.length})</small></h1>
        {wishlist.length ? (
          <ul className="wish-list">
            {wishlist.map((p) => (
              <li key={p.id}>
                <Link to={`/product/${p.id}`}><SafeImg src={p.image} alt={p.name} /></Link>
                <div className="wl-info">
                  <Link to={`/product/${p.id}`}><h3>{p.name}</h3></Link>
                  <RatingBadge rating={p.rating || 4.5} count={p.reviewCount || 0} />
                  <Price product={p} />
                  <span className={p.stock ? 'stock-ok' : 'stock-out'}>{p.stock ? 'In stock' : 'Out of stock'}</span>
                </div>
                <button
                  className="btn btn-primary btn-sm" disabled={!p.stock}
                  onClick={() => { addToCart(p); toggleWishlist(p); }}
                >
                  Move to cart
                </button>
                <button className="icon-btn" onClick={() => toggleWishlist(p)} aria-label={`Remove ${p.name}`}>
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<Heart size={34} />} title="Empty Wishlist"
            desc="You have no items in your wishlist. Start adding!" action="Explore furniture" to="/shop"
          />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ CART */
export function Cart() {
  useLifecycle('Cart');
  useDocumentTitle('Shopping Cart');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, updateQty, removeFromCart, moveToWishlist } = useStore();

  if (!cart.length) {
    return (
      <div className="wrap page">
        <div className="panel">
          <EmptyState title="Your cart is empty!" desc="Add items to it now." action="Shop now" to="/shop" />
        </div>
      </div>
    );
  }

  const t = calcTotals(cart);
  return (
    <div className="wrap page cart-layout">
      <div>
        <section className="panel cart-panel">
          <h1 className="page-title">My Cart ({cart.length})</h1>
          {cart.map((p) => (
            <article className="cart-row" key={p.id}>
              <Link to={`/product/${p.id}`} className="cr-img"><SafeImg src={p.image} alt={p.name} /></Link>
              <div className="cr-info">
                <Link to={`/product/${p.id}`}><h3>{p.name}</h3></Link>
                <small>{p.category}</small>
                <Price product={p} large />
                {p.stock <= 3 && <p className="few-left">Only {p.stock} left</p>}
                <div className="cr-actions">
                  <div className="qty" role="group" aria-label="Quantity">
                    <button onClick={() => updateQty(p.id, p.qty - 1)} aria-label="Decrease"><Minus size={14} /></button>
                    <span>{p.qty}</span>
                    <button disabled={p.qty >= p.stock} onClick={() => updateQty(p.id, p.qty + 1)} aria-label="Increase"><Plus size={14} /></button>
                  </div>
                  <button className="link-btn" onClick={() => moveToWishlist(p)}>SAVE FOR LATER</button>
                  <button className="link-btn" onClick={() => removeFromCart(p.id)}>REMOVE</button>
                </div>
              </div>
              <p className="cr-delivery">Delivery in 5–7 days · {p.price * p.qty >= 15000 ? <b className="green">Free</b> : '₹499'}</p>
            </article>
          ))}
          <div className="place-bar">
            <button className="btn btn-buy" onClick={() => navigate(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}>
              PLACE ORDER
            </button>
          </div>
        </section>
      </div>
      <PriceDetails items={cart}>
        {t.delivery > 0 && <p className="hint">Add items worth {money(15000 - t.price)} more for free delivery.</p>}
      </PriceDetails>
    </div>
  );
}

/* -------------------------------------------------------------- CHECKOUT */
export function Checkout() {
  useLifecycle('Checkout');
  useDocumentTitle('Checkout');
  const { cart, clearCart, reloadProducts, notify } = useStore();
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', phone: '', address: '', city: '', pincode: '' });
  const [payment, setPayment] = useState('Cash on Delivery');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(null);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function place(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const now = new Date().toISOString();
    const totals = calcTotals(cart);
    const order = {
      id: 'WN' + Date.now().toString().slice(-8),
      ...form,
      email: user.email, // orders are matched to the logged-in account
      payment,
      items: cart.map(({ id, name, image, price, oldPrice, qty, category }) => ({ id, name, image, price, oldPrice, qty, category })),
      subtotal: totals.price,
      delivery: totals.delivery,
      total: totals.total,
      status: 'Order Placed',
      date: now,
      timeline: [{ status: 'Order Placed', at: now }],
    };
    try {
      await request('/orders', { method: 'POST', body: order });
      // best-effort: reduce stock for each purchased product
      await Promise.allSettled(cart.map((i) => request(`/products/${i.id}`, { method: 'PATCH', body: { stock: Math.max(0, i.stock - i.qty) } })));
      clearCart();
      reloadProducts();
      setPlaced(order);
      notify('Order placed successfully');
    } catch {
      setError('We could not place your order. Please make sure JSON Server is running (npm run server) and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (placed) {
    return (
      <div className="wrap page">
        <div className="panel success">
          <CheckCircle2 size={56} />
          <h1>Order placed successfully!</h1>
          <p>Your order <b>{placed.id}</b> is confirmed. We’ll keep you posted at every step.</p>
          <div className="success-actions">
            <Link className="btn btn-primary" to={`/orders/${placed.id}`}>Track order <ArrowRight size={16} /></Link>
            <Link className="btn btn-outline" to="/shop">Continue shopping</Link>
          </div>
        </div>
      </div>
    );
  }
  if (!cart.length) {
    return (
      <div className="wrap page"><div className="panel">
        <EmptyState title="Nothing to check out" desc="Add something lovely to your cart first." action="Shop furniture" to="/shop" />
      </div></div>
    );
  }

  return (
    <div className="wrap page cart-layout">
      <form className="panel checkout" onSubmit={place}>
        <ol className="steps">
          <li className="done"><Check size={14} /> Login</li>
          <li className="now"><b>2</b> Delivery address</li>
          <li><b>3</b> Payment</li>
        </ol>
        <h2>Delivery address</h2>
        <div className="form-grid">
          <label>Full name<input required name="name" value={form.name} onChange={change} autoComplete="name" /></label>
          <label>10-digit mobile number<input required name="phone" inputMode="numeric" pattern="[0-9]{10}" title="Enter a 10-digit phone number" value={form.phone} onChange={change} autoComplete="tel" /></label>
          <label>Pincode<input required name="pincode" inputMode="numeric" pattern="[0-9]{6}" title="Enter a 6-digit PIN code" value={form.pincode} onChange={change} /></label>
          <label>City<input required name="city" value={form.city} onChange={change} autoComplete="address-level2" /></label>
          <label className="span-2">Address (house no., building, street, area)<textarea required name="address" value={form.address} onChange={change} /></label>
        </div>
        <h2>Payment option</h2>
        <div className="pay-options">
          {['Cash on Delivery', 'UPI (demo)', 'Card (demo)'].map((m) => (
            <label key={m} className={`check pay ${payment === m ? 'on' : ''}`}>
              <input type="radio" name="payment" checked={payment === m} onChange={() => setPayment(m)} />
              <span>{m}</span>
            </label>
          ))}
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
        <button className="btn btn-buy" disabled={busy}>{busy ? 'PLACING ORDER…' : 'PLACE ORDER'}</button>
      </form>
      <PriceDetails items={cart} />
    </div>
  );
}

/* ---------------------------------------------------------------- ORDERS */
const statusLine = (o) =>
  o.status === 'Delivered' ? `Delivered on ${formatDate(o.timeline?.find((s) => s.status === 'Delivered')?.at || o.date)}`
  : o.status === 'Cancelled' ? 'Cancelled'
  : o.status === 'Order Placed' ? `Placed on ${formatDate(o.date)}`
  : `${o.status} · updated ${formatDateTime(o.timeline?.[o.timeline.length - 1]?.at || o.date)}`;

export function Orders() {
  useLifecycle('Orders');
  useDocumentTitle('My Orders');
  const { user } = useAuth();
  // Re-fetches every 15s while this page is mounted → live tracking updates.
  const { data, loading, error } = useApi(`/orders?email=${encodeURIComponent(user.email)}`, { pollMs: 15000 });
  const [search, setSearch] = useState('');
  const [statuses, setStatuses] = useState([]);

  const orders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return [...data]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .filter((o) => !statuses.length || statuses.includes(o.status))
      .filter((o) => !term || o.id.toLowerCase().includes(term) || o.items?.some((i) => i.name.toLowerCase().includes(term)));
  }, [data, search, statuses]);

  const toggle = (s) => setStatuses((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  return (
    <div className="wrap orders-layout">
      <aside className="filters">
        <div className="filters-head"><h2>Filters</h2></div>
        <fieldset>
          <legend>Order status</legend>
          {ORDER_STATUSES.map((s) => (
            <label className="check" key={s}>
              <input type="checkbox" checked={statuses.includes(s)} onChange={() => toggle(s)} />
              <span>{s}</span>
            </label>
          ))}
        </fieldset>
      </aside>
      <section>
        <form className="panel order-search" onSubmit={(e) => e.preventDefault()}>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your orders by name or order ID" aria-label="Search orders" />
          <button className="btn btn-primary"><Search size={16} /> Search orders</button>
        </form>
        {error && <ErrorNote>{error}</ErrorNote>}
        {loading ? <p className="muted pad">Loading your orders…</p> : orders.length ? (
          orders.map((o) => (
            <Link to={`/orders/${o.id}`} className="order-row panel" key={o.id}>
              <SafeImg src={o.items?.[0]?.image} alt="" />
              <div className="or-name">
                <b>{o.items?.[0]?.name}{o.items?.length > 1 && ` + ${o.items.length - 1} more`}</b>
                <small>Order ID: {o.id}</small>
              </div>
              <span className="or-price">{money(o.total)}</span>
              <span className={`or-status ${statusTone(o.status)}`}><i /> {statusLine(o)}</span>
              <ChevronRight size={18} />
            </Link>
          ))
        ) : (
          <div className="panel">
            <EmptyState
              icon={<PackageCheck size={34} />}
              title={data.length ? 'No matching orders' : 'No orders yet'}
              desc={data.length ? 'Try changing the filters or search.' : 'When you place an order, you can track it here.'}
              action="Shop now" to="/shop"
            />
          </div>
        )}
      </section>
    </div>
  );
}

/* -------------------------------------------------------- ORDER TRACKING */
export function OrderTracking() {
  const { id } = useParams();
  useLifecycle(`OrderTracking ${id}`);
  useDocumentTitle(`Order ${id}`);
  const { user } = useAuth();
  const { notify } = useStore();
  const { data, setData, loading, error, reload } = useApi(`/orders/${id}`, { pollMs: 10000 });
  const order = Array.isArray(data) ? null : data;
  const [busy, setBusy] = useState(false);

  // If the status changes while the page is open, tell the customer.
  const [lastStatus, setLastStatus] = useState(null);
  useEffect(() => {
    if (!order) return;
    if (lastStatus && lastStatus !== order.status) notify(`Order status: ${order.status}`);
    setLastStatus(order.status);
  }, [order?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <div className="wrap page"><p className="muted pad">Loading order…</p></div>;
  if (!order || (order.email !== user.email && user.role !== 'admin')) {
    return (
      <div className="wrap page"><div className="panel">
        <EmptyState title="Order not found" desc={error && error !== 'not-found' ? error : "We couldn't find that order on your account."} action="My orders" to="/orders" />
      </div></div>
    );
  }

  const cancelled = order.status === 'Cancelled';
  const stepIndex = ORDER_STEPS.indexOf(order.status);
  const eta = new Date(order.date);
  eta.setDate(eta.getDate() + 7);
  const canCancel = ['Order Placed', 'Confirmed'].includes(order.status);

  async function cancel() {
    if (!window.confirm('Cancel this order?')) return;
    setBusy(true);
    try {
      const timeline = [...(order.timeline || []), { status: 'Cancelled', at: new Date().toISOString() }];
      const updated = await request(`/orders/${order.id}`, { method: 'PATCH', body: { status: 'Cancelled', timeline } });
      setData(updated);
      notify('Order cancelled');
    } catch {
      notify('Could not cancel the order', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap page track-layout">
      <nav className="crumbs wide">
        <Link to="/">Home</Link> <ChevronRight size={13} /> <Link to="/orders">My Orders</Link> <ChevronRight size={13} /> <span>{order.id}</span>
      </nav>
      <section className="panel">
        <h1 className="page-title">Order {order.id}</h1>
        {order.items.map((i) => (
          <div className="track-item" key={i.id}>
            <SafeImg src={i.image} alt={i.name} />
            <div>
              <Link to={`/product/${i.id}`}><b>{i.name}</b></Link>
              <small>{i.category} · Qty {i.qty}</small>
            </div>
            <b>{money(i.price * i.qty)}</b>
          </div>
        ))}
        <h2 className="sub">Track order</h2>
        {cancelled ? (
          <p className="cancelled-note"><XCircle size={20} /> This order was cancelled on {formatDateTime(order.timeline?.at(-1)?.at)}.</p>
        ) : (
          <ol className="timeline">
            {ORDER_STEPS.map((step, i) => {
              const entry = order.timeline?.find((t) => t.status === step);
              const state = i < stepIndex ? 'done' : i === stepIndex ? 'current' : 'todo';
              return (
                <li key={step} className={state}>
                  <span className="dot">{state === 'done' || (state === 'current' && step === 'Delivered') ? <Check size={14} /> : null}</span>
                  <div>
                    <b>{step}</b>
                    <small>{entry ? formatDateTime(entry.at) : i === ORDER_STEPS.length - 1 ? `Expected by ${formatDate(eta.toISOString())}` : 'Pending'}</small>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div className="track-actions">
          <button className="btn btn-outline btn-sm" onClick={reload}>Refresh status</button>
          {canCancel && <button className="btn btn-outline btn-sm danger" disabled={busy} onClick={cancel}>Cancel order</button>}
          {order.status === 'Delivered' && <Link className="btn btn-primary btn-sm" to="/returns"><RotateCcw size={14} /> Request return</Link>}
        </div>
      </section>
      <aside className="panel track-side">
        <h2>Delivery details</h2>
        <p><b>{order.name}</b><br />{order.address}<br />{order.city} – {order.pincode}<br />Phone: {order.phone}</p>
        <h2>Payment</h2>
        <p>{order.payment || 'Cash on Delivery'}</p>
        <h2>Price details</h2>
        <div className="kv"><span>Items total</span><span>{money(order.subtotal ?? order.total)}</span></div>
        <div className="kv"><span>Delivery</span>{order.delivery ? <span>{money(order.delivery)}</span> : <span className="green">FREE</span>}</div>
        <div className="kv total"><span>Order total</span><span>{money(order.total)}</span></div>
      </aside>
    </div>
  );
}

/* --------------------------------------------------------------- RETURNS */
export function Returns() {
  useLifecycle('Returns');
  useDocumentTitle('Returns & support');
  const { user } = useAuth();
  const { notify } = useStore();
  const orders = useApi(`/orders?email=${encodeURIComponent(user.email)}`);
  const returns = useApi(`/returns?email=${encodeURIComponent(user.email)}`, { pollMs: 20000 });
  const [form, setForm] = useState({ orderId: '', reason: 'Changed my mind', details: '' });
  const [busy, setBusy] = useState(false);

  const eligible = orders.data.filter((o) => o.status !== 'Cancelled');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await request('/returns', {
        method: 'POST',
        body: { ...form, email: user.email, status: RETURN_STATUSES[0], date: new Date().toISOString() },
      });
      notify('Return request submitted');
      setForm({ orderId: '', reason: 'Changed my mind', details: '' });
      returns.reload();
    } catch {
      notify('Could not submit the request', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap page two-col">
      <form className="panel form-card" onSubmit={submit}>
        <h1 className="page-title">Return request</h1>
        <label>Order<select required value={form.orderId} onChange={(e) => setForm({ ...form, orderId: e.target.value })}>
          <option value="">Choose an order</option>
          {eligible.map((o) => <option key={o.id} value={o.id}>{o.id} · {money(o.total)}</option>)}
        </select></label>
        <label>Reason<select value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}>
          {['Changed my mind', 'Item arrived damaged', 'Received the wrong item', 'Quality concern'].map((r) => <option key={r}>{r}</option>)}
        </select></label>
        <label>Additional details<textarea value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="Tell us a little more (optional)" /></label>
        <button className="btn btn-primary" disabled={busy || !eligible.length}>{busy ? 'Submitting…' : 'Submit request'}</button>
        {!eligible.length && !orders.loading && <p className="muted">Place an order first to request a return.</p>}
      </form>
      <section className="panel">
        <h2 className="page-title">Your requests</h2>
        {returns.data.length ? (
          [...returns.data].reverse().map((r, i) => (
            <div className="return-row" key={r.id || i}>
              <div><b>{r.orderId}</b><small>{r.reason}</small></div>
              <span className={`chip ${statusTone(r.status)}`}>{r.status}</span>
            </div>
          ))
        ) : <p className="muted">No return requests yet.</p>}
      </section>
    </div>
  );
}
