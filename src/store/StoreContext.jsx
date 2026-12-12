import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { request } from '../api';
import { useInterval } from '../hooks';

const StoreContext = createContext(null);
const CART_KEY = 'woodnest-cart';
const WISHLIST_KEY = 'woodnest-wishlist';

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

export function StoreProvider({ children }) {
  // ---- state -------------------------------------------------------------
  const [rawCart, setRawCart] = useState(() => read(CART_KEY, []));
  const [rawWishlist, setRawWishlist] = useState(() => read(WISHLIST_KEY, []));
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [toasts, setToasts] = useState([]);
  const loadedOnce = useRef(false);
  const lastJson = useRef('');

  // ---- effects -----------------------------------------------------------
  // MOUNT + whenever reloadKey changes: load the catalogue once for the whole app.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    if (!loadedOnce.current) setProductsLoading(true); // spinner only on the very first load
    request('/products', { signal: controller.signal })
      .then((data) => {
        if (!active) return;
        loadedOnce.current = true;
        const json = JSON.stringify(data);
        if (json !== lastJson.current) {
          lastJson.current = json; // only re-render when the catalogue really changed
          setProducts(data);
        }
        setProductsError('');
      })
      .catch((err) => {
        if (active && err.name !== 'AbortError') {
          setProductsError('Could not load products. Check that JSON Server is running (npm run server).');
        }
      })
      .finally(() => active && setProductsLoading(false));
    // UNMOUNT / re-run: cancel the request so no state is set on a dead component
    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  // Re-check the catalogue every 30s while the app is open (new arrivals appear live).
  useInterval(() => setReloadKey((k) => k + 1), 30000);

  // Persist cart & wishlist whenever they change.
  useEffect(() => localStorage.setItem(CART_KEY, JSON.stringify(rawCart)), [rawCart]);
  useEffect(() => localStorage.setItem(WISHLIST_KEY, JSON.stringify(rawWishlist)), [rawWishlist]);

  // Keep several open tabs in sync (storage event fires in the *other* tabs).
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === CART_KEY) setRawCart(read(CART_KEY, []));
      if (e.key === WISHLIST_KEY) setRawWishlist(read(WISHLIST_KEY, []));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage); // UNMOUNT
  }, []);

  // ---- derived data ------------------------------------------------------
  // Merge live catalogue data (price / stock) into the saved snapshots so the
  // cart never shows stale prices and quantity can't exceed stock.
  const live = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const cart = useMemo(
    () =>
      rawCart
        .map((item) => {
          const fresh = live.get(item.id);
          const merged = fresh ? { ...item, ...fresh } : item;
          return { ...merged, qty: Math.max(1, Math.min(item.qty, merged.stock || item.qty)) };
        })
        .filter((item) => item.stock !== 0 || !live.size),
    [rawCart, live]
  );
  const wishlist = useMemo(() => rawWishlist.map((item) => live.get(item.id) || item), [rawWishlist, live]);

  // ---- actions -----------------------------------------------------------
  const notify = useCallback((message, type = 'success') => {
    const id = crypto.randomUUID();
    setToasts((old) => [...old.slice(-2), { id, message, type }]);
  }, []);
  const dismissToast = useCallback((id) => setToasts((old) => old.filter((t) => t.id !== id)), []);

  const addToCart = useCallback(
    (product, qty = 1) => {
      const existing = rawCart.find((x) => x.id === product.id);
      if (existing && existing.qty >= product.stock) {
        notify(`Only ${product.stock} available in stock`, 'error');
        return false;
      }
      setRawCart((old) =>
        existing
          ? old.map((x) => (x.id === product.id ? { ...x, qty: Math.min(x.qty + qty, product.stock) } : x))
          : [...old, { ...product, qty }]
      );
      notify(`${product.name} added to cart`);
      return true;
    },
    [rawCart, notify]
  );
  const updateQty = useCallback(
    (id, qty) => setRawCart((old) => old.map((x) => (x.id === id ? { ...x, qty } : x)).filter((x) => x.qty > 0)),
    []
  );
  const removeFromCart = useCallback((id) => setRawCart((old) => old.filter((x) => x.id !== id)), []);
  const clearCart = useCallback(() => setRawCart([]), []);

  const toggleWishlist = useCallback(
    (product) => {
      const saved = rawWishlist.some((x) => x.id === product.id);
      setRawWishlist((old) => (saved ? old.filter((x) => x.id !== product.id) : [...old, product]));
      notify(saved ? 'Removed from wishlist' : 'Added to wishlist ♥');
    },
    [rawWishlist, notify]
  );
  const isWished = useCallback((id) => rawWishlist.some((x) => x.id === id), [rawWishlist]);
  const moveToWishlist = useCallback(
    (product) => {
      setRawWishlist((old) => (old.some((x) => x.id === product.id) ? old : [...old, product]));
      removeFromCart(product.id);
      notify('Saved for later in your wishlist');
    },
    [removeFromCart, notify]
  );
  const reloadProducts = useCallback(() => setReloadKey((k) => k + 1), []);

  const value = useMemo(
    () => ({
      products, productsLoading, productsError, reloadProducts,
      cart, wishlist, isWished,
      addToCart, updateQty, removeFromCart, clearCart, toggleWishlist, moveToWishlist,
      toasts, notify, dismissToast,
    }),
    [products, productsLoading, productsError, reloadProducts, cart, wishlist, isWished,
     addToCart, updateQty, removeFromCart, clearCart, toggleWishlist, moveToWishlist, toasts, notify, dismissToast]
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
