import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Routes, Route, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
  ArrowUp, Bell, ChevronDown, Facebook, Heart, Instagram, LayoutDashboard, LogOut, PackageCheck,
  RotateCcw, Search, ShoppingCart, Store, UserRound, Youtube,
} from 'lucide-react';

import { useStore } from './store/StoreContext';
import { useAuth } from './AuthContext';
import { useDebounce, useOnClickOutside, useScrolled } from './hooks';
import { Toasts, SafeImg } from './components';
import { money } from './api';
import { Home, Shop, ProductDetails, Wishlist, Cart, Checkout, Orders, OrderTracking, Returns } from './pages';
import { Login, Register } from './AuthPages';
import AdminDashboard from './AdminDashboard';

/** Redirects guests to /login (and non-admins away from /admin). */
function RequireAuth({ children, admin = false }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && user.role !== 'admin') return <Navigate to="/shop" replace />;
  return children;
}

/** Search box with live suggestions (debounced) — like Flipkart's header search. */
function SearchBar() {
  const { products } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const debounced = useDebounce(query, 200);

  // Keep the box in sync with the URL (?q=) when you land on /shop?q=...
  useEffect(() => {
    if (location.pathname === '/shop') setQuery(new URLSearchParams(location.search).get('q') || '');
    else setQuery('');
  }, [location.pathname, location.search]);

  const close = useCallback(() => setOpen(false), []);
  useOnClickOutside(wrapRef, close);

  const suggestions = useMemo(() => {
    const term = debounced.trim().toLowerCase();
    if (term.length < 2) return [];
    return products
      .filter((p) => p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term))
      .slice(0, 6);
  }, [debounced, products]);

  function submit(e) {
    e.preventDefault();
    setOpen(false);
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <div className="search-wrap" ref={wrapRef}>
      <form className="search" onSubmit={submit} role="search">
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          placeholder="Search for sofas, beds, chairs and more"
          aria-label="Search furniture"
        />
        <button type="submit" aria-label="Search">
          <Search size={20} />
        </button>
      </form>
      {open && suggestions.length > 0 && (
        <ul className="suggestions">
          {suggestions.map((p) => (
            <li key={p.id}>
              <Link to={`/product/${p.id}`} onClick={() => setOpen(false)}>
                <SafeImg src={p.image} alt="" />
                <span>
                  <b>{p.name}</b>
                  <small>in {p.category}</small>
                </span>
                <em>{money(p.price)}</em>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const SEEN_KEY = 'woodnest-seen-new';
const readSeen = () => {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY)) || [];
  } catch {
    return [];
  }
};

/** Bell with a badge for unseen "New" arrivals + dropdown list (like Flipkart's notifications). */
function NotificationBell() {
  const { products, notify } = useStore();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(readSeen);
  const ref = useRef(null);
  const knownIds = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useOnClickOutside(ref, close);

  const fresh = useMemo(() => products.filter((p) => p.tag === 'New').sort((a, b) => b.id - a.id), [products]);
  const unseen = fresh.filter((p) => !seen.includes(p.id));

  // Remember which notifications were read.
  useEffect(() => localStorage.setItem(SEEN_KEY, JSON.stringify(seen)), [seen]);

  // If a brand-new arrival shows up while the site is open, pop a toast once.
  useEffect(() => {
    if (!products.length) return;
    const ids = fresh.map((p) => p.id);
    if (knownIds.current) {
      fresh.filter((p) => !knownIds.current.includes(p.id)).forEach((p) => notify(`🔔 New arrival: ${p.name}`));
    }
    knownIds.current = ids;
  }, [fresh, products.length, notify]);

  const markRead = (id) => setSeen((old) => (old.includes(id) ? old : [...old, id]));

  return (
    <div className="bell" ref={ref}>
      <button
        className={`hdr-link bell-btn ${unseen.length ? 'ring' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unseen.length ? `, ${unseen.length} new` : ''}`}
        aria-expanded={open}
      >
        <Bell size={21} />
        {unseen.length > 0 && <i>{unseen.length > 9 ? '9+' : unseen.length}</i>}
      </button>
      {open && (
        <div className="notif" role="dialog" aria-label="New arrivals">
          <div className="notif-head">
            <b>🔔 New arrivals</b>
            {unseen.length > 0 && <button onClick={() => setSeen(fresh.map((p) => p.id))}>Mark all as read</button>}
          </div>
          {fresh.length ? (
            <ul>
              {fresh.slice(0, 8).map((p) => (
                <li key={p.id} className={seen.includes(p.id) ? '' : 'unseen'}>
                  <Link to={`/product/${p.id}`} onClick={() => { markRead(p.id); setOpen(false); }}>
                    <SafeImg src={p.image} alt="" />
                    <span>
                      <b>{p.name}</b>
                      <small>Just in · {p.category}</small>
                    </span>
                    <em>{money(p.price)}</em>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="notif-empty">You’re all caught up!</p>
          )}
          <Link className="notif-foot" to="/shop?tag=New" onClick={close}>
            See all new arrivals →
          </Link>
        </div>
      )}
    </div>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useOnClickOutside(ref, close);

  if (!user)
    return (
      <Link className="login-btn" to="/login">
        Login
      </Link>
    );

  return (
    <div className="account" ref={ref}>
      <button className="hdr-link" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <UserRound size={19} />
        <span>{user.name?.split(' ')[0] || 'Account'}</span>
        {user.role === 'admin' && <em className="role-pill">Admin</em>}
        <ChevronDown size={15} className={open ? 'flip' : ''} />
      </button>
      {open && (
        <div className="dropdown" onClick={close}>
          {user.role === 'admin' && (
            <Link to="/admin">
              <LayoutDashboard size={17} /> Admin dashboard
            </Link>
          )}
          <Link to="/orders">
            <PackageCheck size={17} /> My orders &amp; tracking
          </Link>
          <Link to="/wishlist">
            <Heart size={17} /> Wishlist
          </Link>
          <Link to="/returns">
            <RotateCcw size={17} /> Returns
          </Link>
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
          >
            <LogOut size={17} /> Logout
          </button>
        </div>
      )}
    </div>
  );
}

function Header() {
  const { cart, wishlist } = useStore();
  const cartCount = cart.reduce((n, i) => n + i.qty, 0);
  return (
    <header className="hdr">
      <div className="hdr-inner">
        <Link to="/" className="logo" aria-label="Woodnest home">
          <span>
            woodnest<i>.</i>
          </span>
          <small>
            Explore <b>Home</b>
          </small>
        </Link>
        <SearchBar />
        <nav className="hdr-actions" aria-label="Account and shopping">
          <NotificationBell />
          <Link className="hdr-link hide-sm" to="/wishlist">
            <span className="badge-icon">
              <Heart size={20} />
              {wishlist.length > 0 && <i>{wishlist.length}</i>}
            </span>
            <span>Wishlist</span>
          </Link>
          <Link className="hdr-link" to="/orders">
            <PackageCheck size={20} />
            <span className="hide-sm">Orders</span>
          </Link>
          <Link className="hdr-link" to="/cart">
            <span className="badge-icon">
              <ShoppingCart size={20} />
              {cartCount > 0 && <i>{cartCount}</i>}
            </span>
            <span>Cart</span>
          </Link>
          <AccountMenu />
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <b>About</b>
          <Link to="/shop">All furniture</Link>
          <Link to="/shop?category=Sofas">Sofas</Link>
          <Link to="/shop?category=Beds">Beds</Link>
        </div>
        <div>
          <b>Help</b>
          <Link to="/orders">Track your order</Link>
          <Link to="/returns">Returns &amp; refunds</Link>
          <Link to="/cart">Shopping cart</Link>
        </div>
        <div>
          <b>Account</b>
          <Link to="/login">Login</Link>
          <Link to="/register">Create account</Link>
          <Link to="/wishlist">Wishlist</Link>
        </div>
        <div className="footer-brand">
          <Link to="/" className="logo light">
            <span>
              woodnest<i>.</i>
            </span>
          </Link>
          <p>Thoughtfully made furniture for everyday living, delivered to your door.</p>
          <div className="social">
            <Instagram size={18} />
            <Facebook size={18} />
            <Youtube size={18} />
          </div>
        </div>
      </div>
      <div className="wrap copyright">
        <span>
          <Store size={14} /> © 2026 Woodnest Furniture
        </span>
        <span>Secure demo checkout · Easy returns · Free delivery over ₹15,000</span>
      </div>
    </footer>
  );
}

function BackToTop() {
  const show = useScrolled(500);
  if (!show) return null;
  return (
    <button className="to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top">
      <ArrowUp size={20} />
    </button>
  );
}

export default function App() {
  const { pathname } = useLocation();

  // Runs on every route change: scroll to the top like a real page load.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const isAdmin = pathname.startsWith('/admin');

  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
          <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
          <Route path="/orders/:id" element={<RequireAuth><OrderTracking /></RequireAuth>} />
          <Route path="/returns" element={<RequireAuth><Returns /></RequireAuth>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin" element={<RequireAuth admin><AdminDashboard /></RequireAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isAdmin && <Footer />}
      <BackToTop />
      <Toasts />
    </>
  );
}
