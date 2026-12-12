# Woodnest — Flipkart-style furniture store (burlywood theme, beige cards)

React + Vite + JSON Server. Theme: **Burlywood** `#DEB887` for header/buttons/footer, **Beige** `#F5F0DC` for product cards (`--brand*` / `--beige` in `src/styles.css`).
The 🔔 bell in the header lists products tagged `New` (tag a product “New” in the admin panel and it appears live within 30s).

## Run
```bash
npm install
npm run server   # JSON Server on http://localhost:3001  (terminal 1)
npm run dev      # Vite on http://localhost:5173        (terminal 2)
```
**Login is one form for everyone.** The role comes from the email: `@admin.com` opens the admin dashboard
(demo: `admin@admin.com` / `Admin@123`), any other email (e.g. `name@gmail.com`) is a customer. There is no admin button on the login page.

**Catalogue:** 64 products in 11 categories, all with real photos (Unsplash). Every product has its own unique photo (no image is repeated across products or galleries).

## Structure
- `src/hooks.js` – custom hooks: useLifecycle (logs mount/unmount), useApi (fetch + polling + abort), useInterval, useDebounce, useOnClickOutside, useScrolled, useDocumentTitle
- `src/store/StoreContext.jsx` – products, cart, wishlist, toasts (useState/useEffect/useMemo/useCallback/Context)
- `src/pages.jsx` – Home, Shop (filters/sort), Product page
- `src/AccountPages.jsx` – Cart, Checkout, Orders, Order tracking, Wishlist, Returns
- `src/AdminDashboard.jsx` – sidebar admin: stats, products CRUD, order & return status
- `src/AuthPages.jsx`, `src/AuthContext.jsx` – login / register

## Unique photo for every product (optional)
1. Create a free key at https://unsplash.com/developers (New Application → copy the **Access Key**).
2. Run once:
   - Windows PowerShell: `$env:UNSPLASH_ACCESS_KEY="your_key"; node tools/fetch-photos.mjs --all`
   - Mac / Linux: `UNSPLASH_ACCESS_KEY=your_key node tools/fetch-photos.mjs --all`
3. Restart `npm run server`. Edit a phrase in `tools/photo-queries.json` to change a photo.
