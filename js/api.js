// Client Scryfall : limitation de débit (≈ 9 requêtes/s), déduplication des requêtes
// en cours et cache (mémoire + localStorage pour les données stables).
// Doc : https://scryfall.com/docs/api

import { OFFLINE } from './config.js';
import * as local from './local.js';

const API = 'https://api.scryfall.com';
const GAP_MS = 110;            // Scryfall demande 50 à 100 ms entre deux requêtes
const DAY = 24 * 3600 * 1000;
const LS_PREFIX = 'grimoire:cache:';
const MEM_MAX = 400;

let nextSlot = 0;
const mem = new Map();
const inflight = new Map();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function throttle() {
  const now = Date.now();
  const slot = Math.max(now, nextSlot);
  nextSlot = slot + GAP_MS;
  if (slot > now) await sleep(slot - now);
}

function lsGet(key, ttl) {
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (Date.now() - o.t > ttl) { localStorage.removeItem(LS_PREFIX + key); return null; }
    return o.d;
  } catch { return null; }
}

export function pruneCache(all = false) {
  try {
    const entries = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LS_PREFIX)) {
        let t = 0;
        try { t = JSON.parse(localStorage.getItem(k)).t; } catch {}
        entries.push([k, t]);
      }
    }
    entries.sort((a, b) => a[1] - b[1]);
    const n = all ? entries.length : Math.ceil(entries.length / 2);
    entries.slice(0, n).forEach(([k]) => localStorage.removeItem(k));
  } catch {}
}

function lsSet(key, d) {
  const v = JSON.stringify({ t: Date.now(), d });
  try { localStorage.setItem(LS_PREFIX + key, v); }
  catch {
    pruneCache();
    try { localStorage.setItem(LS_PREFIX + key, v); } catch {}
  }
}

export class ScryfallError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

/**
 * @param {string} pathOrUrl  chemin ("/cards/search") ou URL complète (next_page…)
 * @param {object} opts  params, method, body, ttl (ms, 0 = pas de cache), persist (localStorage)
 */
export function request(pathOrUrl, { params, method = 'GET', body, ttl = DAY, persist = false } = {}) {
  const url = new URL(pathOrUrl.startsWith('http') ? pathOrUrl : API + pathOrUrl);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    }
  }
  const key = method + ' ' + url.toString() + (body ? ' ' + JSON.stringify(body) : '');

  if (method === 'GET' && ttl > 0) {
    const m = mem.get(key);
    if (m && Date.now() - m.t < ttl) return Promise.resolve(m.d);
    if (persist) {
      const l = lsGet(key, ttl);
      if (l) { mem.set(key, { t: Date.now(), d: l }); return Promise.resolve(l); }
    }
  }
  if (inflight.has(key)) return inflight.get(key);

  const p = (async () => {
    for (let attempt = 0; ; attempt++) {
      await throttle();
      let res;
      try {
        res = await fetch(url, {
          method,
          headers: body ? { Accept: 'application/json', 'Content-Type': 'application/json' } : { Accept: 'application/json' },
          body: body ? JSON.stringify(body) : undefined,
        });
      } catch {
        throw new ScryfallError(0, 'Impossible de joindre Scryfall. Vérifiez votre connexion.');
      }
      if (res.status === 429 && attempt < 2) { await sleep(1000 * (attempt + 1)); continue; }
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.object === 'error') {
        throw new ScryfallError(res.status, data?.details || `Erreur Scryfall (${res.status})`, data);
      }
      if (ttl > 0) {
        mem.set(key, { t: Date.now(), d: data });
        if (mem.size > MEM_MAX) mem.delete(mem.keys().next().value);
        if (persist && method === 'GET') lsSet(key, data);
      }
      return data;
    }
  })();

  inflight.set(key, p);
  p.then(() => inflight.delete(key), () => inflight.delete(key));
  return p;
}

const onlineApi = {
  search: (q, opts = {}) => request('/cards/search', { params: { q, ...opts } }),
  page: (url) => request(url),
  card: (id) => request(`/cards/${encodeURIComponent(id)}`, { persist: true }),
  rulings: (id) => request(`/cards/${encodeURIComponent(id)}/rulings`, { persist: true }),
  random: (q) => request('/cards/random', { params: { q }, ttl: 0 }),
  autocomplete: (q) => request('/cards/autocomplete', { params: { q } }),
  symbology: () => request('/symbology', { persist: true, ttl: 7 * DAY }),
  collection: (identifiers) => request('/cards/collection', { method: 'POST', body: { identifiers }, ttl: 0 }),
};

/** Liste des éditions, allégée puis mise en cache 24 h. */
async function onlineGetSets() {
  const cached = lsGet('sets-lite', DAY);
  if (cached) return cached;
  const r = await request('/sets');
  const lite = r.data.map((s) => ({
    code: s.code, name: s.name, icon: s.icon_svg_uri, released: s.released_at || '',
    type: s.set_type, count: s.card_count, parent: s.parent_set_code || null, digital: !!s.digital,
  }));
  lsSet('sets-lite', lite);
  return lite;
}

/**
 * Recherche avec la même relance que le site Scryfall :
 * si aucun résultat et pas de langue imposée, on réessaie avec lang:any
 * (utile pour taper directement un nom français, allemand, japonais…).
 */
async function onlineSearchWithFallback(q, opts = {}) {
  try {
    return { data: await onlineApi.search(q, opts), fallback: false };
  } catch (e) {
    if (e.status === 404 && !/\blang:/i.test(q)) {
      const data = await onlineApi.search(q + ' lang:any', { ...opts, include_multilingual: 'true' });
      return { data, fallback: true };
    }
    throw e;
  }
}

// Application hors ligne : toutes les fonctions lisent la base locale.
export const api = OFFLINE ? local.api : onlineApi;
export const getSets = OFFLINE ? local.getSets : onlineGetSets;
export const searchWithFallback = OFFLINE ? local.searchWithFallback : onlineSearchWithFallback;
