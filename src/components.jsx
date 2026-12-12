import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Heart, ShoppingBag, Star, X, AlertCircle } from 'lucide-react';
import { useStore } from './store/StoreContext';
import { discountPercent, money, FREE_DELIVERY_ABOVE } from './api';

/** <img> that falls back to `fallback` (e.g. the illustration), then to a tan placeholder. */
export function SafeImg({ src, fallback, alt = '', className = '', ...rest }) {
  const [stage, setStage] = useState(0); // 0 = src, 1 = fallback, 2 = placeholder
  useEffect(() => setStage(0), [src]); // reset when the source changes
  const current = stage === 0 ? src : stage === 1 ? fallback : null;
  if (!current) return <div className={`img-fallback ${className}`} role="img" aria-label={alt} />;
  return <img src={current} alt={alt} className={className} loading="lazy" onError={() => setStage((s) => (s === 0 && fallback ? 1 : 2))} {...rest} />;
}

/** Flipkart-style green rating pill. */
export function RatingBadge({ rating = 4.5, count }) {
  return (
    <span className="rating-wrap">
      <span className="rating-badge">
        {Number(rating).toFixed(1)} <Star size={11} fill="currentColor" />
      </span>
      {count != null && <small>({count})</small>}
    </span>
  );
}

export function Price({ product, large = false }) {
  const off = discountPercent(product);
  return (
    <div className={`price-line ${large ? 'large' : ''}`}>
      <b>{money(product.price)}</b>
      {off > 0 && <del>{money(product.oldPrice)}</del>}
      {off > 0 && <span className="off">{off}% off</span>}
    </div>
  );
}

export function ProductCard({ p }) {
  const { isWished, toggleWishlist, addToCart } = useStore();
  const saved = isWished(p.id);
  return (
    <article className="product-card">
      <div className="pc-photo">
        <Link to={`/product/${p.id}`} aria-label={p.name}>
          <SafeImg src={p.image} fallback={p.illustration} alt={p.name} />
        </Link>
        <button
          className={`wish-btn ${saved ? 'saved' : ''}`}
          onClick={() => toggleWishlist(p)}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={saved}
        >
          <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
        </button>
        {p.tag && p.stock > 0 && <span className="pc-tag">{p.tag}</span>}
        {p.stock === 0 && <div className="sold-overlay">Currently unavailable</div>}
      </div>
      <div className="pc-body">
        <small className="pc-cat">{p.category}</small>
        <h3>
          <Link to={`/product/${p.id}`}>{p.name}</Link>
        </h3>
        <RatingBadge rating={p.rating || 4.5} count={p.reviewCount || 0} />
        <Price product={p} />
        <p className="few-left">{p.stock > 0 && p.stock <= 3 ? `Only ${p.stock} left` : ''}</p>
        <p className="free-del">{p.price >= FREE_DELIVERY_ABOVE && p.stock > 0 ? 'Free delivery' : ''}</p>
        <button className="btn btn-outline btn-sm pc-add" disabled={!p.stock} onClick={() => addToCart(p)}>
          <ShoppingBag size={14} /> {p.stock ? 'Add to cart' : 'Out of stock'}
        </button>
      </div>
    </article>
  );
}

export function ProductSkeletons({ count = 8 }) {
  return (
    <div className="product-grid">
      {Array.from({ length: count }, (_, i) => (
        <div className="product-card skeleton" key={i}>
          <div className="pc-photo" />
          <div className="pc-body">
            <span /> <span /> <span />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SectionHead({ title, sub, to, right }) {
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {to && (
        <Link className="btn btn-primary btn-sm" to={to}>
          View all <ArrowRight size={14} />
        </Link>
      )}
      {right}
    </div>
  );
}

/** Horizontal product rail with prev/next arrows (Flipkart style). */
export function Rail({ children }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <div className="rail-wrap">
      <button className="rail-arrow left" onClick={() => scroll(-1)} aria-label="Scroll left">
        <ChevronLeft />
      </button>
      <div className="rail" ref={ref}>
        {children}
      </div>
      <button className="rail-arrow right" onClick={() => scroll(1)} aria-label="Scroll right">
        <ChevronRight />
      </button>
    </div>
  );
}

export function EmptyState({ title, desc, action, to, icon }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon || <ShoppingBag size={34} />}</div>
      <h2>{title}</h2>
      <p>{desc}</p>
      {to && (
        <Link className="btn btn-primary" to={to}>
          {action} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}

export function ErrorNote({ children }) {
  return (
    <div className="notice error" role="alert">
      <AlertCircle size={18} /> {children}
    </div>
  );
}

// ---- toasts ---------------------------------------------------------------
function Toast({ toast, onClose }) {
  // MOUNT: start an auto-dismiss timer. UNMOUNT: clear it.
  useEffect(() => {
    const timer = setTimeout(() => onClose(toast.id), 2800);
    return () => clearTimeout(timer);
  }, [toast.id, onClose]);
  return (
    <div className={`toast ${toast.type}`} role="status">
      {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
      <span>{toast.message}</span>
      <button onClick={() => onClose(toast.id)} aria-label="Dismiss">
        <X size={15} />
      </button>
    </div>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onClose={dismissToast} />
      ))}
    </div>
  );
}
