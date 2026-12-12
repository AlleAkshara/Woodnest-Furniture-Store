import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from './api';

/**
 * useLifecycle — logs MOUNT and UNMOUNT of a component in the dev console.
 * Handy for seeing exactly when pages appear/disappear (React StrictMode
 * mounts twice in dev on purpose, so you will see mount → unmount → mount).
 */
export function useLifecycle(name) {
  useEffect(() => {
    if (import.meta.env.DEV) console.log(`%c[mount] ${name}`, 'color:#5E7160');
    return () => {
      if (import.meta.env.DEV) console.log(`%c[unmount] ${name}`, 'color:#a45d54');
    };
  }, [name]);
}

/** Sets document.title while the component is mounted; restores it on unmount. */
export function useDocumentTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} | Woodnest` : 'Woodnest | Furniture for Living';
    return () => {
      document.title = previous;
    };
  }, [title]);
}

/** Returns `value` only after it has stopped changing for `delay` ms. */
export function useDebounce(value, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id); // cleanup on change / unmount
  }, [value, delay]);
  return debounced;
}

/** Runs `callback` every `delay` ms while mounted. Pass delay=null to pause. */
export function useInterval(callback, delay) {
  const saved = useRef(callback);
  useEffect(() => {
    saved.current = callback;
  }, [callback]);
  useEffect(() => {
    if (delay == null) return undefined;
    const id = setInterval(() => saved.current(), delay);
    return () => clearInterval(id); // UNMOUNT: stop the timer
  }, [delay]);
}

/** Calls `handler` when the user clicks/taps outside of the referenced element. */
export function useOnClickOutside(ref, handler) {
  useEffect(() => {
    const listener = (event) => {
      if (!ref.current || ref.current.contains(event.target)) return;
      handler(event);
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

/** True once the page has been scrolled past `offset` pixels. */
export function useScrolled(offset = 400) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > offset);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [offset]);
  return scrolled;
}

/**
 * useApi — loads JSON from the json-server on mount (and whenever `path`
 * changes), optionally re-polls every `pollMs`, aborts in-flight requests
 * on unmount and exposes `reload()` for manual refresh.
 */
export function useApi(path, { enabled = true, pollMs = null } = {}) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(Boolean(enabled && path));
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const loadedFor = useRef(null);

  useEffect(() => {
    if (!enabled || !path) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    let active = true;
    if (loadedFor.current !== path) setLoading(true); // only show spinner on first load of a path

    request(path, { signal: controller.signal })
      .then((json) => {
        if (!active) return;
        loadedFor.current = path;
        setData(json);
        setError('');
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        setError(err.status === 404 ? 'not-found' : 'Could not reach the server. Is JSON Server running on port 3001?');
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
      controller.abort();
    };
  }, [path, enabled, tick]);

  useInterval(() => setTick((t) => t + 1), enabled ? pollMs : null);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, setData, loading, error, reload };
}
