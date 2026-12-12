import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, Clock, Heart, MapPin, RotateCcw, ShieldCheck,
  ShoppingCart, SlidersHorizontal, Tag, Truck, X, Zap,
} from 'lucide-react';
import { useStore } from './store/StoreContext';
import { useDocumentTitle, useInterval, useLifecycle } from './hooks';
import { CATEGORIES, CATEGORY_NAMES, FREE_DELIVERY_ABOVE, discountPercent, money } from './api';
import {
  ErrorNote, EmptyState, Price, ProductCard, ProductSkeletons, Rail, RatingBadge, SafeImg, SectionHead,
} from './components';

export { Wishlist, Cart, Checkout, Orders, OrderTracking, Returns } from './AccountPages';

const RECENT_KEY = 'woodnest-recent';
const readRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch {
    return [];
  }
};

/* ------------------------------------------------------------------ HOME */
const SLIDES = [
  {
    kicker: 'THE WOODNEST HOME SALE',
    title: 'Sofas that make\nevery evening better',
    sub: 'Up to 40% off on lounge, sectional & two-seater sofas',
    to: '/shop?category=Sofas',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=80',
  },
  {
    kicker: 'BEDROOM EDIT',
    title: 'Sleep better.\nWake up happier.',
    sub: 'Upholstered & king beds with easy delivery',
    to: '/shop?category=Beds',
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80',
  },
  {
    kicker: 'DINE IN STYLE',
    title: 'Tables for long\nconversations',
    sub: 'Oak dining sets, coffee tables & more',
    to: '/shop?category=Tables',
    image: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1400&q=80',
  },
];

function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // MOUNT: start auto-advancing. UNMOUNT (or paused): the interval is cleared.
  useInterval(() => setIndex((i) => (i + 1) % SLIDES.length), paused ? null : 5000);
  const go = (dir) => setIndex((i) => (i + dir + SLIDES.length) % SLIDES.length);
  return (
    <section
      className="hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      <div className="hero-track" style={{ transform: `translateX(-${index * 100}%)` }}>
        {SLIDES.map((s, i) => (
          <div className="hero-slide" key={s.kicker} aria-hidden={i !== index}>
            <div className="hero-copy">
              <span className="kicker">{s.kicker}</span>
              <h1>{s.title}</h1>
              <p>{s.sub}</p>
              <Link className="btn btn-light" to={s.to} tabIndex={i === index ? 0 : -1}>
                Shop now <ArrowRight size={16} />
              </Link>
            </div>
            <SafeImg src={s.image} alt="" className="hero-img" />
          </div>
        ))}
      </div>
      <button className="hero-arrow left" onClick={() => go(-1)} aria-label="Previous slide">
        <ChevronLeft />
      </button>
      <button className="hero-arrow right" onClick={() => go(1)} aria-label="Next slide">
        <ChevronRight />
      </button>
      <div className="hero-dots">
        {SLIDES.map((s, i) => (
          <button key={s.kicker} className={i === index ? 'on' : ''} onClick={() => setIndex(i)} aria-label={`Slide ${i + 1}`} />
        ))}
      </div>
    </section>
  );
}

/** Counts down to local midnight – a classic "Deals of the Day" timer. */
function DealTimer() {
  const secondsToMidnight = () => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(24, 0, 0, 0);
    return Math.max(0, Math.floor((end - now) / 1000));
  };
  const [left, setLeft] = useState(secondsToMidnight);
  useInterval(() => setLeft(secondsToMidnight()), 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return (
    <span className="deal-timer">
      <Clock size={16} /> {pad(Math.floor(left / 3600))}:{pad(Math.floor((left % 3600) / 60))}:{pad(left % 60)} left
    </span>
  );
}

export function Home() {
  useLifecycle('Home');
  useDocumentTitle('');
  const { products, productsLoading, productsError } = useStore();
  const [recentIds, setRecentIds] = useState([]);

  // MOUNT: read "recently viewed" from localStorage
  useEffect(() => setRecentIds(readRecent()), []);

  const deals = useMemo(
    () => [...products].filter((p) => p.stock > 0).sort((a, b) => discountPercent(b) - discountPercent(a)).slice(0, 10),
    [products]
  );
  const topRated = useMemo(
    () => [...products].filter((p) => p.stock > 0).sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 10),
    [products]
  );
  const newArrivals = useMemo(() => products.filter((p) => p.tag === 'New').slice(0, 10), [products]);
  const recent = recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 8);

  return (
    <div className="home">
      <div className="cat-strip">
        <div className="wrap cat-strip-inner">
          {CATEGORIES.map((c) => (
            <Link key={c.name} to={`/shop?category=${encodeURIComponent(c.name)}`} className="cat-chip">
              <SafeImg src={c.image} alt="" />
              <span>{c.name}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="wrap">
        <HeroCarousel />

        {productsError && <ErrorNote>{productsError}</ErrorNote>}

        <section className="panel">
          <SectionHead title="Deals of the Day" right={<DealTimer />} to="/shop?sort=discount" />
          {productsLoading ? (
            <ProductSkeletons count={5} />
          ) : (
            <Rail>
              {deals.map((p) => (
                <div className="rail-item" key={p.id}>
                  <ProductCard p={p} />
                </div>
              ))}
            </Rail>
          )}
        </section>

        {newArrivals.length > 0 && (
          <section className="panel">
            <SectionHead title="New arrivals" sub="Fresh pieces for every room — lighting, rugs, outdoor, kids and more" to="/shop?tag=New" />
            <Rail>
              {newArrivals.map((p) => (
                <div className="rail-item" key={p.id}>
                  <ProductCard p={p} />
                </div>
              ))}
            </Rail>
          </section>
        )}

        <section className="promo-row">
          {CATEGORIES.slice(0, 3).map((c, i) => (
            <Link key={c.name} to={`/shop?category=${c.name}`} className={`promo promo-${i}`}>
              <SafeImg src={c.image.replace('w=300', 'w=700')} alt="" />
              <div>
                <small>{['Min. 25% off', 'Starting ₹9,999', 'New arrivals'][i]}</small>
                <b>{c.name}</b>
                <span>
                  Shop now <ArrowRight size={14} />
                </span>
              </div>
            </Link>
          ))}
        </section>

        <section className="panel">
          <SectionHead title="Top rated by our customers" sub="Loved for comfort and craftsmanship" to="/shop?sort=rating" />
          {productsLoading ? (
            <ProductSkeletons count={5} />
          ) : (
            <Rail>
              {topRated.map((p) => (
                <div className="rail-item" key={p.id}>
                  <ProductCard p={p} />
                </div>
              ))}
            </Rail>
          )}
        </section>

        {recent.length > 0 && (
          <section className="panel">
            <SectionHead title="Recently viewed" />
            <Rail>
              {recent.map((p) => (
                <div className="rail-item" key={p.id}>
                  <ProductCard p={p} />
                </div>
              ))}
            </Rail>
          </section>
        )}

        <section className="panel">
          <SectionHead title="Suggested for you" to="/shop" />
          {productsLoading ? <ProductSkeletons count={8} /> : (
            <div className="product-grid">
              {products.slice(8, 16).map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </section>

        <section className="trust">
          <div><Truck /> <span><b>Free delivery</b> on orders above ₹15,000</span></div>
          <div><RotateCcw /> <span><b>Easy returns</b> raise a request anytime</span></div>
          <div><ShieldCheck /> <span><b>Secure checkout</b> demo — no payment taken</span></div>
          <div><BadgeCheck /> <span><b>Quality picks</b> hand-selected furniture</span></div>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ SHOP */
const SORTS = [
  ['relevance', 'Relevance'],
  ['low', 'Price — Low to High'],
  ['high', 'Price — High to Low'],
  ['rating', 'Top Rated'],
  ['discount', 'Biggest Discount'],
];
const PAGE_SIZE = 8;

export function Shop() {
  useLifecycle('Shop');
  const { products, productsLoading, productsError } = useStore();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || 'All';
  const sort = params.get('sort') || 'relevance';
  const tag = params.get('tag') || '';

  const maxPrice = useMemo(() => Math.max(10000, ...products.map((p) => p.price)), [products]);
  const [priceCap, setPriceCap] = useState(null);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const cap = priceCap ?? maxPrice;

  useDocumentTitle(q ? `Results for “${q}”` : tag === 'New' ? 'New arrivals' : category !== 'All' ? category : 'All furniture');

  // Whenever a filter changes, start again from the first page.
  useEffect(() => setVisible(PAGE_SIZE), [q, category, tag, sort, cap, minRating, inStockOnly]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'All' || value === 'relevance') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };
  const clearAll = () => {
    setParams({}, { replace: true });
    setPriceCap(null);
    setMinRating(0);
    setInStockOnly(false);
  };

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = products.filter(
      (p) =>
        (category === 'All' || p.category === category) &&
        (!tag || p.tag === tag) &&
        (!term || p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term) || (p.description || '').toLowerCase().includes(term)) &&
        p.price <= cap &&
        (p.rating || 0) >= minRating &&
        (!inStockOnly || p.stock > 0)
    );
    const sorters = {
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
      rating: (a, b) => (b.rating || 0) - (a.rating || 0),
      discount: (a, b) => discountPercent(b) - discountPercent(a),
      relevance: () => 0,
    };
    return list.sort(sorters[sort] || sorters.relevance);
  }, [products, q, category, tag, sort, cap, minRating, inStockOnly]);

  const activeCount = (category !== 'All') + (cap < maxPrice) + (minRating > 0) + inStockOnly + Boolean(tag);

  const Filters = (
    <aside className={`filters ${filtersOpen ? 'open' : ''}`}>
      <div className="filters-head">
        <h2>Filters</h2>
        {(activeCount > 0 || q) && (
          <button className="link-btn" onClick={clearAll}>
            CLEAR ALL
          </button>
        )}
        <button className="icon-btn only-mobile" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
          <X size={20} />
        </button>
      </div>
      <fieldset>
        <legend>Category</legend>
        {['All', ...CATEGORY_NAMES].map((c) => (
          <label key={c} className="check">
            <input type="radio" name="category" checked={category === c} onChange={() => setParam('category', c)} />
            <span>{c}</span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Price</legend>
        <input
          type="range" min="1000" max={maxPrice} step="500" value={cap}
          onChange={(e) => setPriceCap(Number(e.target.value))}
          aria-label="Maximum price"
        />
        <div className="range-labels"><span>₹1,000</span><b>Up to {money(cap)}</b></div>
      </fieldset>
      <fieldset>
        <legend>Customer rating</legend>
        {[0, 4, 4.5].map((r) => (
          <label key={r} className="check">
            <input type="radio" name="rating" checked={minRating === r} onChange={() => setMinRating(r)} />
            <span>{r === 0 ? 'Any rating' : `${r}★ & above`}</span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Availability</legend>
        <label className="check">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
          <span>Exclude out of stock</span>
        </label>
      </fieldset>
    </aside>
  );

  return (
    <div className="wrap shop">
      {Filters}
      {filtersOpen && <div className="scrim only-mobile" onClick={() => setFiltersOpen(false)} />}
      <section className="shop-main panel">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link> <ChevronRight size={13} /> <Link to="/shop">Furniture</Link>
          {category !== 'All' && (<><ChevronRight size={13} /> <span>{category}</span></>)}
        </nav>
        <h1>
          {q ? `Results for “${q}”` : tag === 'New' ? 'New arrivals' : category === 'All' ? 'All furniture' : category}
          <small>
            {productsLoading ? ' Loading…' : ` (Showing ${Math.min(visible, filtered.length)} of ${filtered.length} products)`}
          </small>
        </h1>

        <div className="sort-bar">
          <button className="btn btn-outline btn-sm only-mobile" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal size={15} /> Filters {activeCount > 0 && `(${activeCount})`}
          </button>
          <span className="sort-label">Sort by</span>
          {SORTS.map(([id, label]) => (
            <button key={id} className={sort === id ? 'on' : ''} onClick={() => setParam('sort', id)}>
              {label}
            </button>
          ))}
        </div>

        {productsError && <ErrorNote>{productsError}</ErrorNote>}
        {productsLoading ? (
          <ProductSkeletons count={8} />
        ) : filtered.length ? (
          <>
            <div className="product-grid cols-3">
              {filtered.slice(0, visible).map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
            {visible < filtered.length && (
              <div className="center">
                <button className="btn btn-outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                  Load more products
                </button>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            icon={<SlidersHorizontal size={34} />}
            title="Sorry, no results found!"
            desc="Please check the spelling or try searching for something else."
            action="Clear filters" to="/shop"
          />
        )}
      </section>
    </div>
  );
}

/* --------------------------------------------------------- PRODUCT PAGE */
export function ProductDetails() {
  const { id } = useParams();
  useLifecycle(`ProductDetails #${id}`);
  const navigate = useNavigate();
  const { products, productsLoading, productsError, addToCart, isWished, toggleWishlist } = useStore();
  const product = products.find((p) => String(p.id) === id);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState({ on: false, x: 50, y: 50 });
  const [pin, setPin] = useState('');
  const [delivery, setDelivery] = useState(null);
  const imgBox = useRef(null);

  useDocumentTitle(product?.name || 'Product');

  // Whenever we navigate to another product, reset the page-local state.
  useEffect(() => {
    setActive(0);
    setDelivery(null);
    setPin('');
  }, [id]);

  // Save to "Recently viewed" once this product is known (max 12, newest first).
  useEffect(() => {
    if (!product) return;
    const next = [product.id, ...readRecent().filter((x) => x !== product.id)].slice(0, 12);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  }, [product]);

  if (!product) {
    return (
      <div className="wrap page">
        {productsError && <ErrorNote>{productsError}</ErrorNote>}
        <EmptyState
          title={productsLoading ? 'Loading product…' : 'Product unavailable'}
          desc={productsLoading ? 'Hang on a second.' : 'This piece may have been removed.'}
          action="Back to shop" to="/shop"
        />
      </div>
    );
  }

  const images = product.gallery?.length ? product.gallery : [product.image];
  const saved = isWished(product.id);
  const similar = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 8);
  const off = discountPercent(product);

  function checkPin(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setDelivery({ ok: false, text: 'Enter a valid 6-digit PIN code' });
      return;
    }
    const d = new Date();
    d.setDate(d.getDate() + 6);
    setDelivery({
      ok: true,
      text: `Delivery by ${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}`,
      free: product.price >= FREE_DELIVERY_ABOVE,
    });
  }
  function onMove(e) {
    const r = imgBox.current.getBoundingClientRect();
    setZoom({ on: true, x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  }

  return (
    <div className="wrap page">
      <div className="panel pdp">
        <div className="pdp-gallery">
          <div className="pdp-thumbs">
            {images.map((src, i) => (
              <button key={src + i} className={active === i ? 'on' : ''} onMouseEnter={() => setActive(i)} onClick={() => setActive(i)}>
                <SafeImg src={src} alt={`${product.name} view ${i + 1}`} />
              </button>
            ))}
          </div>
          <div className="pdp-stage">
            <div
              className="pdp-image" ref={imgBox}
              onMouseMove={onMove} onMouseLeave={() => setZoom((z) => ({ ...z, on: false }))}
            >
              <SafeImg
                src={images[active]} fallback={product.illustration} alt={product.name}
                style={zoom.on ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              />
              <button
                className={`wish-btn ${saved ? 'saved' : ''}`} onClick={() => toggleWishlist(product)}
                aria-label="Toggle wishlist" aria-pressed={saved}
              >
                <Heart size={20} fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>
            <div className="pdp-cta">
              <button className="btn btn-cart" disabled={!product.stock} onClick={() => addToCart(product)}>
                <ShoppingCart size={18} /> ADD TO CART
              </button>
              <button
                className="btn btn-buy" disabled={!product.stock}
                onClick={() => addToCart(product) && navigate('/checkout')}
              >
                <Zap size={18} /> BUY NOW
              </button>
            </div>
          </div>
        </div>

        <div className="pdp-info">
          <nav className="crumbs">
            <Link to="/">Home</Link> <ChevronRight size={13} /> <Link to={`/shop?category=${product.category}`}>{product.category}</Link>
          </nav>
          <h1>{product.name}</h1>
          <RatingBadge rating={product.rating || 4.5} count={`${product.reviewCount || 0} ratings`} />
          {off > 0 && <p className="special">Special price</p>}
          <Price product={product} large />
          <p className={!product.stock ? 'stock-out' : product.stock <= 5 ? 'stock-low' : 'stock-ok'}>
            {product.stock ? (product.stock <= 5 ? `Hurry, only ${product.stock} left!` : 'In stock') : 'Currently out of stock'}
          </p>

          <div className="offers">
            <h3>Available offers</h3>
            <p><Tag size={16} /> <b>Free delivery</b> on orders above ₹15,000</p>
            <p><Tag size={16} /> <b>Easy returns</b> — raise a return request from My Orders</p>
            <p><Tag size={16} /> <b>Secure demo checkout</b> — no payment information collected</p>
          </div>

          <form className="pin-check" onSubmit={checkPin}>
            <h3>Delivery</h3>
            <div>
              <MapPin size={18} />
              <input
                inputMode="numeric" maxLength={6} placeholder="Enter delivery PIN code"
                value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                aria-label="Delivery PIN code"
              />
              <button className="link-btn">Check</button>
            </div>
            {delivery && (
              <p className={delivery.ok ? 'pin-ok' : 'pin-bad'}>
                {delivery.text}{delivery.ok && (delivery.free ? ' · Free delivery' : ` · ₹499 delivery`)}
              </p>
            )}
          </form>

          <div className="highlights">
            <h3>Description</h3>
            <p>{product.description}</p>
            <p>Thoughtfully selected to bring comfort, function and a timeless feel to your home.</p>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="panel">
          <SectionHead title={`Similar ${product.category.toLowerCase()}`} to={`/shop?category=${product.category}`} />
          <Rail>
            {similar.map((p) => (
              <div className="rail-item" key={p.id}><ProductCard p={p} /></div>
            ))}
          </Rail>
        </section>
      )}
    </div>
  );
}
