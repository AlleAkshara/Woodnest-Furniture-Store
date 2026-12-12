#!/usr/bin/env node
/**
 * Replace the illustrated product images with REAL, UNIQUE photos from Unsplash.
 *
 * 1. Get a free key: https://unsplash.com/developers  → "New Application" → copy the *Access Key*.
 * 2. Run (from the project folder):
 *      Windows (PowerShell):  $env:UNSPLASH_ACCESS_KEY="your_key"; node tools/fetch-photos.mjs
 *      Mac / Linux:           UNSPLASH_ACCESS_KEY=your_key node tools/fetch-photos.mjs
 * 3. Restart `npm run server`, refresh the site. (A backup is saved as db.backup.json.)
 *
 * Every product gets its own search (see tools/photo-queries.json — edit a query to change
 * the photo you get) and no photo is ever used twice. The free demo key allows 50 requests/hour
 * and this script uses one per product (44), so run it once.
 *
 * Options:  --dry   show what would change without writing db.json
 *           --all   also re-fetch products that already have a photo
 */
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY = process.env.UNSPLASH_ACCESS_KEY;
const BASE = process.env.UNSPLASH_API_BASE || 'https://api.unsplash.com';
const DRY = process.argv.includes('--dry');
const ALL = process.argv.includes('--all');

if (!KEY) {
  console.error('Missing UNSPLASH_ACCESS_KEY. Get a free key at https://unsplash.com/developers (see the top of this file).');
  process.exit(1);
}

const dbPath = path.join(root, 'db.json');
const db = JSON.parse(readFileSync(dbPath, 'utf8'));
const queries = JSON.parse(readFileSync(path.join(root, 'tools', 'photo-queries.json'), 'utf8'));

// photo ids already used on the site (original products) so we never repeat one
const idOf = (url = '') => (url.match(/photo-([\w-]+)/) || url.match(/\/photos\/([\w-]+)/) || [])[1];
const used = new Set(db.products.filter((p) => /^https?:/.test(p.image || '')).flatMap((p) => [idOf(p.image), ...(p.gallery || []).map(idOf)]).filter(Boolean));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function search(query) {
  const url = `${BASE}/search/photos?query=${encodeURIComponent(query)}&per_page=20&orientation=squarish&content_filter=high`;
  const res = await fetch(url, { headers: { Authorization: `Client-ID ${KEY}`, 'Accept-Version': 'v1' } });
  if (res.status === 401) throw new Error('Unsplash rejected the key (401). Check UNSPLASH_ACCESS_KEY.');
  if (res.status === 403 || res.status === 429) throw new Error('Unsplash rate limit reached (50/hour on a demo key). Wait an hour and run again — finished products are kept.');
  if (!res.ok) throw new Error(`Unsplash error ${res.status}`);
  return (await res.json()).results || [];
}

let changed = 0;
let stopped = '';
try {
for (const product of db.products) {
  const q = queries[String(product.id)];
  const hasPhoto = /^https?:/.test(product.image || '');
  if (!q || (hasPhoto && !ALL)) continue;
  process.stdout.write(`#${product.id} ${product.name} … `);
  const results = (await search(q.query)).filter((r) => !used.has(r.id));
  if (!results.length) { console.log('no unused photo found — kept the current photo'); continue; }
  const picks = results.slice(0, 3);
  picks.forEach((r) => used.add(r.id));
  product.image = picks[0].urls.regular;
  product.gallery = picks.map((r) => r.urls.regular);
  product.credit = `Photo by ${picks[0].user?.name || 'Unsplash contributor'} on Unsplash`;
  changed++;
  console.log('ok');
  await sleep(250);
}
} catch (err) {
  stopped = err.cause?.code === 'ENOTFOUND' || err.message === 'fetch failed' ? 'Could not reach api.unsplash.com — check your internet connection.' : err.message;
  console.log(`\nStopped: ${stopped}`);
}

if (DRY) {
  console.log(`\nDry run: ${changed} products would be updated. Nothing written.`);
} else if (changed) {
  copyFileSync(dbPath, path.join(root, 'db.backup.json'));
  writeFileSync(dbPath, JSON.stringify(db, null, 2));
  console.log(`\nDone. ${changed} products now use real photos. Backup: db.backup.json. Restart "npm run server".`);
} else {
  console.log('\nNothing to update.');
}
if (stopped) process.exitCode = 1;
