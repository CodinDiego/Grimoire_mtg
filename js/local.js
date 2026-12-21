// API locale (application hors ligne) : mêmes fonctions que l'API en ligne,
// mais tout est lu dans data/ (cartes, règles, éditions, symboles, miniatures).
import { DATA_BASE } from './config.js';
import { runSearch, indexRecord, decodeLegalities, normWord } from './local-search.js';

const PAGE = 120;
const IMG_ONLINE = 'https://cards.scryfall.io/large/';
const RARITY = { c: 'common', u: 'uncommon', r: 'rare', m: 'mythic', s: 'special', b: 'bonus' };

let db = null;
let loading = null;
let rulingsP = null;
const pages = new Map();

class LocalError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function getJSON(file) {
  const r = await fetch(DATA_BASE + file);
  if (!r.ok) throw new LocalError(r.status, `Fichier de données manquant : ${file}`);
  return r.json();
}

export function load() {
  if (db) return Promise.resolve(db);
  if (!loading) {
    loading = (async () => {
      const [cards, sets, meta] = await Promise.all([getJSON('cards.json'), getJSON('sets.json'), getJSON('meta.json').catch(() => ({}))]);
      const setsMap = new Map(sets.map((s) => [s.code, s]));
      const byId = new Map();
      const byName = new Map();
      const allKeywords = new Set();
      for (const r of cards) {
        if (r.r && r.r.length > 1) r.r = r.r[0];
        indexRecord(r);
        byId.set(r.i, r);
        for (const n of r._names) if (!byName.has(n)) byName.set(n, r);
        (r.k || []).forEach((k) => allKeywords.add(normWord(k)));
      }
      db = { cards, sets, setsMap, byId, byName, allKeywords, meta };
      return db;
    })().catch((e) => { loading = null; throw e; });
  }
  return loading;
}

const thumb = (r, back = false) => `${DATA_BASE}thumbs/${r.i}${back ? '_b' : ''}.jpg`;
const online = (path, fallback) => (path ? IMG_ONLINE + path : fallback);

/** Convertit un enregistrement compact en objet « carte » attendu par l'interface. */
export function expand(r) {
  const fr = r.fr || null;
  const setInfo = db?.setsMap.get(r.s);
  const imgs = (back) => {
    const t = thumb(r, back && r.tb);
    return { small: t, normal: t, large: online(back ? r.ib : r.im, t), art_crop: '' };
  };
  const c = {
    object: 'card', id: r.i, oracle_id: r.i, name: r.n, lang: fr ? 'fr' : 'en', layout: r.l,
    cmc: r.v ?? 0, type_line: r.t, colors: [...(r.c || '')], color_identity: [...(r.ci || '')],
    keywords: r.k || [], set: r.s, set_name: setInfo?.name || String(r.s).toUpperCase(),
    collector_number: r.cn, rarity: RARITY[r.r] || r.r, released_at: r.rel, artist: r.a,
    edhrec_rank: r.e, legalities: decodeLegalities(r.g), prices: {},
    printed_sets: (r.ss || []).map((code) => db?.setsMap.get(code) || { code, name: code.toUpperCase(), released: '' })
      .sort((a, b) => (b.released || '').localeCompare(a.released || '')),
  };
  if (r.m != null) c.mana_cost = r.m;
  if (r.o != null) c.oracle_text = r.o;
  if (r.p != null) { c.power = r.p; c.toughness = r.h; }
  if (r.y != null) c.loyalty = r.y;
  if (r.d != null) c.defense = r.d;
  if (fr) {
    c.printed_name = fr.n;
    if (fr.t) c.printed_type_line = fr.t;
    if (fr.o) c.printed_text = fr.o;
  }
  if (r.f) {
    c.card_faces = r.f.map((f, i) => {
      const face = { object: 'card_face', name: f.n, mana_cost: f.m || '', type_line: f.t || '', oracle_text: f.o || '' };
      if (f.p != null) { face.power = f.p; face.toughness = f.h; }
      if (f.y != null) face.loyalty = f.y;
      if (f.d != null) face.defense = f.d;
      if (f.c != null) face.colors = [...f.c];
      const ff = fr?.f?.[i];
      if (ff) { face.printed_name = ff.n; face.printed_type_line = ff.t; face.printed_text = ff.o; }
      if (r.fi) face.image_uris = imgs(i === 1);
      return face;
    });
  }
  if (!r.fi) c.image_uris = imgs(false);
  return c;
}

function listFrom(results, offset, key, extra = {}) {
  const slice = results.slice(offset, offset + PAGE);
  const has_more = offset + PAGE < results.length;
  return {
    object: 'list', total_cards: results.length, has_more,
    next_page: has_more ? `local:${key}:${offset + PAGE}` : null,
    data: slice.map(expand), ...extra,
  };
}

let pageKey = 0;
async function search(q, opts = {}) {
  const d = await load();
  const { results, warnings, keyword } = runSearch(d.cards, q, { order: opts.order || 'relevance', dir: opts.dir || 'auto', allKeywords: d.allKeywords });
  if (!results.length) throw new LocalError(404, 'Aucune carte ne correspond à cette recherche.');
  const key = String(++pageKey);
  pages.set(key, results);
  if (pages.size > 20) pages.delete(pages.keys().next().value);
  return listFrom(results, 0, key, { warnings, keyword });
}

async function page(url) {
  const [, key, off] = String(url).split(':');
  const results = pages.get(key);
  if (!results) throw new LocalError(410, 'Résultats expirés : relancez la recherche.');
  return listFrom(results, parseInt(off, 10) || 0, key);
}

async function card(id) {
  const d = await load();
  const r = d.byId.get(id);
  if (!r) throw new LocalError(404, 'Carte introuvable dans la base locale.');
  return expand(r);
}

async function rulings(id) {
  if (!rulingsP) rulingsP = getJSON('rulings.json').catch((e) => { rulingsP = null; throw e; });
  const all = await rulingsP;
  return { object: 'list', data: (all[id] || []).map(([date, src, text]) => ({ source: src === 'w' ? 'wotc' : 'note', published_at: date, comment: text })) };
}

async function random() {
  const d = await load();
  return expand(d.cards[Math.floor(Math.random() * d.cards.length)]);
}

async function autocomplete(q) {
  const d = await load();
  const n = normWord(q);
  const starts = [];
  const contains = [];
  for (const r of d.cards) {
    const label = r.fr?.n || r.n;
    for (const name of r._names) {
      if (name.startsWith(n)) { starts.push(label === r.n ? r.n : `${label}`); break; }
      if (name.includes(n)) { contains.push(label); break; }
    }
    if (starts.length >= 12) break;
  }
  return { object: 'catalog', data: [...new Set([...starts, ...contains])].slice(0, 12) };
}

async function symbology() {
  return { object: 'list', data: await getJSON('symbols.json') };
}

/** Recherche d'une carte par nom (anglais ou français, accents ignorés). */
export async function findByName(name) {
  const d = await load();
  const n = normWord(name);
  return d.byName.get(n) || d.byName.get(normWord(name.split('//')[0])) || null;
}

async function collection(identifiers) {
  const d = await load();
  const data = [];
  const not_found = [];
  for (const ident of identifiers) {
    const r = (ident.id && d.byId.get(ident.id)) || (ident.oracle_id && d.byId.get(ident.oracle_id)) || (ident.name && (await findByName(ident.name)));
    if (r) data.push(expand(r)); else not_found.push(ident);
  }
  return { object: 'list', data, not_found };
}

export async function getSets() {
  const d = await load();
  return d.sets;
}

export async function searchWithFallback(q, opts = {}) {
  return { data: await search(q, opts), fallback: false };
}

export const meta = async () => (await load()).meta;

export const api = { search, page, card, rulings, random, autocomplete, symbology, collection };

// ---------------------------------------------------------------- Règles complètes officielles (anglais)
let crP = null;

function prepareCR(cr) {
  const keywordRule = new Map();
  const flat = [];
  for (const [chapter, list] of Object.entries(cr.rules)) {
    for (const r of list) {
      r.ch = chapter;
      r._n = normWord(r.t + ' ' + (r.ex || []).join(' '));
      flat.push(r);
      // « 702.9. Flying » : la règle qui définit un mot-clé
      if ((chapter === '701' || chapter === '702') && /^\d{3}\.\d+$/.test(r.id) && r.t.length < 40 && !/[.:]/.test(r.t)) {
        keywordRule.set(r.t.toLowerCase(), r.id);
      }
    }
  }
  cr.flat = flat;
  cr.keywordRule = keywordRule;
  cr.chapterTitle = new Map(cr.sections.flatMap((s) => s.chapters.map((c) => [c.n, c.title])));
  return cr;
}

/** Règles complètes intégrées à l'application (null si absentes). */
export function getCR() {
  if (!crP) crP = getJSON('rules-cr.json').then(prepareCR).catch(() => { crP = null; return null; });
  return crP;
}

/** Numéro de la règle officielle qui définit un mot-clé (« Flying » → « 702.9 »). */
export async function crRuleForKeyword(name) {
  const cr = await getCR();
  return cr?.keywordRule.get(String(name).toLowerCase()) || null;
}
