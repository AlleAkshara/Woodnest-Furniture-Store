import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee, LayoutDashboard, Package, PackageCheck, Pencil, Plus, RefreshCw, RotateCcw, Search, ShoppingBag, Trash2, X,
} from 'lucide-react';
import { useStore } from './store/StoreContext';
import { useApi, useDocumentTitle, useLifecycle } from './hooks';
import { CATEGORY_NAMES, ORDER_STATUSES, RETURN_STATUSES, formatDate, money, request, statusTone } from './api';
import { SafeImg, ErrorNote } from './components';

const EMPTY = { name: '', category: 'Chairs', price: '', oldPrice: '', stock: '', tag: '', description: '', image: '' };
const TABS = [
  ['overview', 'Dashboard', LayoutDashboard],
  ['products', 'Products', Package],
  ['orders', 'Orders', PackageCheck],
  ['returns', 'Returns', RotateCcw],
];

function Stat({ icon: Icon, label, value, sub }) {
  return (
    <div className="stat">
      <span className="stat-icon"><Icon size={22} /></span>
      <div><small>{label}</small><b>{value}</b>{sub && <em>{sub}</em>}</div>
    </div>
  );
}

function Bars({ rows, format = (v) => v }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar-row" key={r.label}>
          <span>{r.label}</span>
          <div className="bar"><i style={{ width: `${(r.value / max) * 100}%` }} /></div>
          <b>{format(r.value)}</b>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  useLifecycle('AdminDashboard');
  useDocumentTitle('Admin');
  const { notify, reloadProducts } = useStore();
  // All three collections load on mount and re-poll every 20s while the page is open.
  const products = useApi('/products', { pollMs: 20000 });
  const orders = useApi('/orders', { pollMs: 20000 });
  const returns = useApi('/returns', { pollMs: 20000 });

  const [tab, setTab] = useState('overview');
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('All');

  const refreshAll = () => { products.reload(); orders.reload(); returns.reload(); reloadProducts(); };
  const loading = products.loading || orders.loading || returns.loading;
  const error = products.error || orders.error || returns.error;

  const stats = useMemo(() => {
    const live = orders.data.filter((o) => o.status !== 'Cancelled');
    const byStatus = ORDER_STATUSES.map((s) => ({ label: s, value: orders.data.filter((o) => o.status === s).length }));
    const byCategory = CATEGORY_NAMES.map((c) => ({ label: c, value: products.data.filter((p) => p.category === c).reduce((n, p) => n + Number(p.stock || 0), 0) }));
    return {
      revenue: live.reduce((s, o) => s + Number(o.total || 0), 0),
      pending: orders.data.filter((o) => ['Order Placed', 'Confirmed'].includes(o.status)).length,
      openReturns: returns.data.filter((r) => ['Request submitted', 'Under review'].includes(r.status)).length,
      byStatus, byCategory,
      low: products.data.filter((p) => Number(p.stock) <= 3),
    };
  }, [orders.data, products.data, returns.data]);

  // Close the product drawer with the Escape key (listener removed on unmount / close).
  useEffect(() => {
    if (!formOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && closeForm();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [formOpen]);

  function openForm(p) {
    setEditing(p ? p.id : null);
    setForm(p ? { ...EMPTY, ...p } : EMPTY);
    setFormOpen(true);
  }
  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setForm(EMPTY);
  }

  async function saveProduct(e) {
    e.preventDefault();
    const payload = {
      ...form,
      price: Number(form.price),
      oldPrice: Number(form.oldPrice || 0),
      stock: Number(form.stock),
      gallery: form.gallery?.length ? form.gallery : [form.image],
    };
    try {
      await request(editing ? `/products/${editing}` : '/products', { method: editing ? 'PUT' : 'POST', body: payload });
      notify(editing ? 'Product updated' : 'Product added');
      closeForm();
      refreshAll();
    } catch {
      notify('Product could not be saved', 'error');
    }
  }
  async function deleteProduct(p) {
    if (!window.confirm(`Delete “${p.name}”?`)) return;
    try {
      await request(`/products/${p.id}`, { method: 'DELETE' });
      notify('Product deleted');
      refreshAll();
    } catch {
      notify('Could not delete product', 'error');
    }
  }
  async function setOrderStatus(order, status) {
    const timeline = [...(order.timeline || []), { status, at: new Date().toISOString() }];
    try {
      await request(`/orders/${order.id}`, { method: 'PATCH', body: { status, timeline } });
      notify(`Order ${order.id} → ${status}`);
      orders.reload();
    } catch {
      notify('Could not update the order', 'error');
    }
  }
  async function setReturnStatus(ret, status) {
    try {
      await request(`/returns/${ret.id}`, { method: 'PATCH', body: { status } });
      notify('Return updated');
      returns.reload();
    } catch {
      notify('Could not update the request', 'error');
    }
  }

  const term = search.trim().toLowerCase();
  const shownProducts = products.data.filter((p) => !term || p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term));
  const shownOrders = [...orders.data]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .filter((o) => orderFilter === 'All' || o.status === orderFilter)
    .filter((o) => !term || o.id.toLowerCase().includes(term) || (o.name || '').toLowerCase().includes(term) || (o.email || '').toLowerCase().includes(term));

  return (
    <div className="admin">
      <aside className="admin-nav">
        <div className="admin-brand">woodnest<i>.</i><small>Seller Hub</small></div>
        {TABS.map(([id, label, Icon]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => { setTab(id); setSearch(''); }}>
            <Icon size={18} /> {label}
            {id === 'orders' && stats.pending > 0 && <em>{stats.pending}</em>}
            {id === 'returns' && stats.openReturns > 0 && <em>{stats.openReturns}</em>}
          </button>
        ))}
        <Link to="/shop" className="admin-store">← View storefront</Link>
      </aside>

      <section className="admin-main">
        <header className="admin-top">
          <div>
            <h1>{TABS.find((t) => t[0] === tab)[1]}</h1>
            <p>Manage your catalogue, orders and return requests.</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={refreshAll}><RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh</button>
        </header>
        {error && <ErrorNote>{error}</ErrorNote>}

        {tab === 'overview' && (
          <>
            <div className="stats">
              <Stat icon={IndianRupee} label="Revenue" value={money(stats.revenue)} sub="excluding cancelled" />
              <Stat icon={ShoppingBag} label="Orders" value={orders.data.length} sub={`${stats.pending} to process`} />
              <Stat icon={Package} label="Products" value={products.data.length} sub={`${stats.low.length} low on stock`} />
              <Stat icon={RotateCcw} label="Return requests" value={returns.data.length} sub={`${stats.openReturns} open`} />
            </div>
            <div className="admin-grid">
              <div className="panel"><h2>Orders by status</h2><Bars rows={stats.byStatus} /></div>
              <div className="panel"><h2>Units in stock by category</h2><Bars rows={stats.byCategory} /></div>
              <div className="panel">
                <h2>Recent orders</h2>
                {orders.data.length ? [...orders.data].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5).map((o) => (
                  <div className="a-row" key={o.id}>
                    <div><b>{o.id}</b><small>{o.name} · {formatDate(o.date)}</small></div>
                    <b>{money(o.total)}</b>
                    <span className={`chip ${statusTone(o.status)}`}>{o.status}</span>
                  </div>
                )) : <p className="muted">No orders yet.</p>}
              </div>
              <div className="panel">
                <h2>Low stock alerts</h2>
                {stats.low.length ? stats.low.map((p) => (
                  <div className="a-row" key={p.id}>
                    <div><b>{p.name}</b><small>{p.category}</small></div>
                    <span className={`chip ${p.stock === 0 ? 'bad' : 'warn'}`}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</span>
                  </div>
                )) : <p className="muted">All products have healthy stock.</p>}
              </div>
            </div>
          </>
        )}

        {tab === 'products' && (
          <div className="panel">
            <div className="toolbar">
              <div className="mini-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" aria-label="Search products" /></div>
              <button className="btn btn-primary btn-sm" onClick={() => openForm()}><Plus size={15} /> Add product</button>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th /></tr></thead>
                <tbody>
                  {shownProducts.map((p) => (
                    <tr key={p.id}>
                      <td><div className="cell-product"><SafeImg src={p.image} fallback={p.illustration} alt="" /><b>{p.name}</b></div></td>
                      <td>{p.category}</td>
                      <td>{money(p.price)}</td>
                      <td><span className={`chip ${p.stock === 0 ? 'bad' : p.stock <= 3 ? 'warn' : 'ok'}`}>{p.stock}</span></td>
                      <td className="actions">
                        <button className="icon-btn" onClick={() => openForm(p)} aria-label={`Edit ${p.name}`}><Pencil size={16} /></button>
                        <button className="icon-btn danger" onClick={() => deleteProduct(p)} aria-label={`Delete ${p.name}`}><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!shownProducts.length && <p className="muted pad">No products found.</p>}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="panel">
            <div className="toolbar">
              <div className="mini-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by order ID, name or email" aria-label="Search orders" /></div>
              <select value={orderFilter} onChange={(e) => setOrderFilter(e.target.value)} aria-label="Filter by status">
                {['All', ...ORDER_STATUSES].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            {shownOrders.length ? shownOrders.map((o) => (
              <div className="a-order" key={o.id}>
                <div>
                  <b>{o.id}</b>
                  <small>{o.name} · {o.email} · {formatDate(o.date)}</small>
                  <small>{o.items?.map((i) => `${i.name} × ${i.qty}`).join(', ')}</small>
                </div>
                <b>{money(o.total)}</b>
                <select value={o.status} onChange={(e) => setOrderStatus(o, e.target.value)} aria-label={`Status of ${o.id}`}>
                  {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            )) : <p className="muted pad">No orders to show.</p>}
          </div>
        )}

        {tab === 'returns' && (
          <div className="panel">
            {returns.data.length ? [...returns.data].reverse().map((r) => (
              <div className="a-order" key={r.id}>
                <div><b>{r.orderId}</b><small>{r.email} · {r.reason}</small><small>{r.details || 'No additional details'}</small></div>
                <span className={`chip ${statusTone(r.status)}`}>{r.status}</span>
                <select value={r.status} onChange={(e) => setReturnStatus(r, e.target.value)} aria-label={`Status of return ${r.orderId}`}>
                  {RETURN_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            )) : <p className="muted pad">No return requests yet.</p>}
          </div>
        )}
      </section>

      {formOpen && (
        <>
          <div className="scrim" onClick={closeForm} />
          <form className="drawer" onSubmit={saveProduct}>
            <div className="drawer-head"><h2>{editing ? 'Edit product' : 'Add product'}</h2><button type="button" className="icon-btn" onClick={closeForm} aria-label="Close"><X size={20} /></button></div>
            <label>Product name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORY_NAMES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <div className="two">
              <label>Price (₹)<input type="number" min="0" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
              <label>Old price (₹)<input type="number" min="0" value={form.oldPrice} onChange={(e) => setForm({ ...form, oldPrice: e.target.value })} /></label>
            </div>
            <div className="two">
              <label>Stock<input type="number" min="0" required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></label>
              <label>Tag<input value={form.tag} placeholder="Bestseller / New" onChange={(e) => setForm({ ...form, tag: e.target.value })} /></label>
            </div>
            <label>Image URL (e.g. https://images.unsplash.com/… or /products/my-chair.jpg)<input required value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} /></label>
            <label>Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <button className="btn btn-primary full">{editing ? 'Save changes' : 'Add product'}</button>
          </form>
        </>
      )}
    </div>
  );
}
