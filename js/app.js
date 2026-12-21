// Point d'entrée : routeur (hash), thème jour/nuit, recherche rapide.
import { api } from './api.js';
import { setSymbology, initModal, initHoverPreview, initImageFallback, errorBox, debounce, esc, $, $$ } from './ui.js';
import { OFFLINE } from './config.js';
import { load as loadLocal, meta as localMeta } from './local.js';
import { homeView } from './views/home.js';
import { searchView } from './views/search.js';
import { cardView } from './views/card.js';
import { decksView } from './views/decks.js';
import { deckView } from './views/deck.js';
import { setsView } from './views/sets.js';
import { rulesView } from './views/rules.js';
import { crView } from './views/cr.js';

const routes = [
  [/^#?\/?$/, homeView, '', 'Grimoire — cartes et decks Magic: The Gathering'],
  [/^#\/search$/, searchView, 'search', 'Recherche — Grimoire'],
  [/^#\/card\/([\w-]+)$/, cardView, 'search', null],
  [/^#\/decks$/, decksView, 'decks', 'Mes decks — Grimoire'],
  [/^#\/deck\/([\w-]+)$/, deckView, 'decks', null],
  [/^#\/sets$/, setsView, 'sets', 'Éditions — Grimoire'],
  [/^#\/rules(?:#([\w-]+))?$/, rulesView, 'rules', 'Règles — Grimoire'],
  [/^#\/cr(?:\/([\w-]+))?(?:#(r-[\w.-]+))?$/, crView, 'rules', 'Règles complètes — Grimoire'],
];

// Pages gardées en mémoire quand on les quitte : au retour, on retrouve la liste
// telle qu'on l'a laissée (cartes déjà chargées, position de défilement).
const CACHEABLE = new Set([searchView, cardView, setsView, crView]);
const MAX_CACHED = 8;

let tokenSeq = 0;
let navToken = 0;
let navAbort = null;
let current = null;            // page affichée
const pageCache = new Map();   // identifiant d'entrée d'historique → page mise de côté
const scrollPos = new Map();   // identifiant d'entrée d'historique → position de défilement
let gidSeq = Date.now();

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/** Identifiant de l'entrée d'historique courante (nouveau si on vient de naviguer). */
function historyId() {
  const st = history.state;
  if (st && st.gid) return { gid: st.gid, isNew: false };
  const gid = String(++gidSeq);
  try { history.replaceState({ ...(st || {}), gid }, ''); } catch {}
  return { gid, isNew: true };
}

function dropCached(gid) {
  const c = pageCache.get(gid);
  if (!c) return;
  pageCache.delete(gid);
  if (c.abort !== navAbort) c.abort?.abort();
}

function restoreScroll(y) {
  window.scrollTo(0, y);
  requestAnimationFrame(() => window.scrollTo(0, y));
}

async function route() {
  const hash = location.hash || '#/';
  const qIndex = hash.indexOf('?');
  const path = qIndex >= 0 ? hash.slice(0, qIndex) : hash;
  const qs = qIndex >= 0 ? hash.slice(qIndex + 1) : '';
  const main = $('#main');

  // 1. On quitte la page affichée : position mémorisée, page mise de côté si possible
  if (current) {
    scrollPos.set(current.gid, window.scrollY);
    if (current.cacheable && main.childNodes.length) {
      dropCached(current.gid);
      pageCache.set(current.gid, { ...current, nodes: [...main.childNodes], scrollY: window.scrollY, title: document.title });
      while (pageCache.size > MAX_CACHED) dropCached(pageCache.keys().next().value);
    } else navAbort?.abort();
  }

  const { gid, isNew } = historyId();
  document.body.classList.remove('no-scroll');
  if ($('#modal').open) $('#modal').close();

  // 2. Retour sur une page gardée en mémoire : on la remet telle quelle
  const cached = !isNew && pageCache.get(gid);
  if (cached && cached.hash === hash) {
    pageCache.delete(gid);
    main.replaceChildren(...cached.nodes);
    navToken = cached.token;
    navAbort = cached.abort;
    current = { ...cached, gid };
    delete current.nodes;
    document.title = cached.title;
    $$('.mainnav a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === cached.nav));
    if (matchMedia('(max-width: 900px)').matches) main.querySelector('.search-layout')?.classList.remove('filters-open');
    restoreScroll(cached.scrollY);
    return;
  }

  // 3. Nouvel affichage
  const token = ++tokenSeq;
  navToken = token;
  navAbort = new AbortController();
  const ctx = { alive: () => token === navToken, signal: navAbort.signal };
  const savedY = !isNew ? scrollPos.get(gid) : undefined;
  main.replaceChildren();
  window.scrollTo(0, 0);

  for (const [re, view, nav, title] of routes) {
    const m = path.match(re);
    if (!m) continue;
    current = { gid, hash, token, abort: navAbort, nav, cacheable: CACHEABLE.has(view) };
    $$('.mainnav a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === nav));
    if (title) document.title = title;
    try {
      await view(main, { params: m.slice(1), qs }, ctx);
    } catch (e) {
      console.error(e);
      if (ctx.alive()) main.innerHTML = errorBox(e);
    }
    if (savedY && ctx.alive()) restoreScroll(savedY);
    return;
  }
  current = { gid, hash, token, abort: navAbort, nav: '', cacheable: false };
  main.innerHTML = `<div class="notice"><p>Page introuvable.</p><a class="btn" href="#/">Accueil</a></div>`;
}

// ---------------------------------------------------------------- Thème jour / nuit
function initTheme() {
  const btn = $('#theme-toggle');
  const apply = (t) => {
    document.documentElement.dataset.theme = t;
    btn.setAttribute('aria-pressed', String(t === 'dark'));
    btn.title = t === 'dark' ? 'Passer en mode jour' : 'Passer en mode nuit';
  };
  apply(document.documentElement.dataset.theme || 'light');
  btn.addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('grimoire:theme', t); } catch {}
    apply(t);
  });
  // Suit le système tant que l'utilisateur n'a pas choisi
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let saved = null;
    try { saved = localStorage.getItem('grimoire:theme'); } catch {}
    if (!saved) apply(e.matches ? 'dark' : 'light');
  });
}

// ---------------------------------------------------------------- Recherche rapide
function initQuickSearch() {
  const form = $('#quicksearch');
  const input = $('#qs-input');
  const list = $('#qs-list');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.blur();
    location.hash = '#/search?q=' + encodeURIComponent(q);
  });
  input.addEventListener('input', debounce(async () => {
    const q = input.value.trim();
    if (q.length < 2 || /[:<>=]/.test(q)) { list.innerHTML = ''; return; }
    try {
      const r = await api.autocomplete(q);
      list.innerHTML = r.data.slice(0, 12).map((n) => `<option value="${esc(n)}"></option>`).join('');
    } catch { list.innerHTML = ''; }
  }, 250));
}

// ---------------------------------------------------------------- Démarrage
if (OFFLINE) {
  document.documentElement.classList.add('offline-app');
  $$('[data-online]').forEach((el) => el.remove());
  loadLocal().catch((e) => console.error(e)); // charge la base de cartes en arrière-plan
  localMeta().then((m) => {
    if (m?.built) $('#data-date').textContent = ` Base de cartes du ${new Date(m.built).toLocaleDateString('fr-FR')} (${(m.cards || 0).toLocaleString('fr-FR')} cartes).`;
  }).catch(() => {});
}
initTheme();
initImageFallback();
initModal();
initHoverPreview();
initQuickSearch();
api.symbology().then((r) => setSymbology(r.data)).catch(() => {});
window.addEventListener('hashchange', route);
route();

// Installation sur l'écran d'accueil et ouverture hors ligne (HTTPS ou localhost uniquement)
if (!OFFLINE && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
