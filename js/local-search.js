// Moteur de recherche hors ligne (pur, sans DOM) : utilisé par l'application
// Windows / Android et par le script de construction des données.
//
// Syntaxe prise en charge (proche de celle du site) :
//   mots libres            tous les mots doivent apparaître (nom ou texte, FR ou EN)
//   "expression exacte"    l'expression doit apparaître telle quelle
//   !"Nom exact"           nom exact (FR ou EN)
//   t: o: c: id: mv: pow: tou: loy: r: e: f: banned: kw: a: year: is:commander name:
//   -terme (négation), "or", parenthèses
import { GLOSSARY } from './glossary.js';

// Ordre des formats dans la chaîne compacte des légalités (doit rester identique
// entre la construction des données et l'application).
export const LEG_KEYS = ['standard', 'future', 'historic', 'timeless', 'gladiator', 'pioneer', 'modern', 'legacy',
  'pauper', 'vintage', 'penny', 'commander', 'oathbreaker', 'standardbrawl', 'brawl', 'alchemy',
  'paupercommander', 'duel', 'oldschool', 'premodern', 'predh'];
const LEG_CODE = { legal: 'l', not_legal: 'n', banned: 'b', restricted: 'r' };
const LEG_NAME = { l: 'legal', n: 'not_legal', b: 'banned', r: 'restricted' };
export const encodeLegalities = (leg = {}) => LEG_KEYS.map((k) => LEG_CODE[leg[k]] || 'n').join('');
export const decodeLegalities = (s = '') => Object.fromEntries(LEG_KEYS.map((k, i) => [k, LEG_NAME[s[i]] || 'not_legal']));

/** Nom de fichier local d'un symbole de mana ("W/U" → "WU", "½" → "HALF"). */
export function symFile(tok) {
  const t = tok === '½' ? 'HALF' : tok === '∞' ? 'INFINITY' : tok.replace(/\//g, '');
  return t.replace(/[^A-Za-z0-9]/g, '_');
}

/** Normalisation pour la recherche : minuscules, sans accents ni ponctuation, entourée d'espaces. */
export function norm(s = '') {
  return ' ' + String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[’'`]/g, ' ')
    .replace(/[^\p{L}\p{N}{}+\-/*]+/gu, ' ')
    .replace(/\s+/g, ' ').trim() + ' ';
}
export const normWord = (s) => norm(s).trim();

// ---------------------------------------------------------------- Mots-clés
const GLOSS_BY_NAME = new Map();
for (const g of GLOSSARY) {
  GLOSS_BY_NAME.set(normWord(g.en), g);
  if (g.fr) GLOSS_BY_NAME.set(normWord(g.fr), g);
}

/** Si la requête est juste un nom de mot-clé (FR ou EN), renvoie { en, fr }. */
export function detectKeyword(q, allKeywords) {
  if (!q || /[:<>=!"()]/.test(q)) return null;
  const n = normWord(q);
  if (!n) return null;
  const g = GLOSS_BY_NAME.get(n);
  if (g) return { en: g.en, fr: g.fr || null };
  if (allKeywords?.has(n)) return { en: q.trim(), fr: null };
  return null;
}

// ---------------------------------------------------------------- Analyse de la requête
export function tokenize(q) {
  const toks = [];
  let i = 0;
  while (i < q.length) {
    const ch = q[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '(' || ch === ')') { toks.push({ type: ch }); i++; continue; }
    if (ch === '-' && q[i + 1] === '(') { toks.push({ type: 'neg' }); i++; continue; }
    let neg = false;
    if (ch === '-' && i + 1 < q.length && !/\s/.test(q[i + 1])) { neg = true; i++; }
    let exact = false;
    if (q[i] === '!') { exact = true; i++; }
    let key = null;
    let op = null;
    const m = q.slice(i).match(/^([a-zA-Z]+)(>=|<=|!=|:|=|>|<)/);
    if (m) { key = m[1].toLowerCase(); op = m[2]; i += m[0].length; }
    let val = '';
    let quoted = false;
    if (q[i] === '"') {
      const end = q.indexOf('"', i + 1);
      val = end < 0 ? q.slice(i + 1) : q.slice(i + 1, end);
      i = end < 0 ? q.length : end + 1;
      quoted = true;
    } else {
      val = q.slice(i).match(/^[^\s()]*/)[0];
      i += val.length;
    }
    if (!key && !quoted && !neg && !exact && val.toLowerCase() === 'or') { toks.push({ type: 'or' }); continue; }
    if (!key && !quoted && !neg && !exact && val.toLowerCase() === 'and') continue;
    if (!key && !quoted && !val) continue;
    toks.push({ type: 'term', key, op, val, neg, exact, quoted });
  }
  return toks;
}

export function parse(toks) {
  let pos = 0;
  function parseOr() {
    const items = [parseAnd()];
    while (toks[pos]?.type === 'or') { pos++; items.push(parseAnd()); }
    return items.length === 1 ? items[0] : { type: 'or', items };
  }
  function parseAtom() {
    const t = toks[pos];
    if (t.type === '(') {
      pos++;
      const e = parseOr();
      if (toks[pos]?.type === ')') pos++;
      return e;
    }
    if (t.type === 'neg') { pos++; return pos < toks.length ? { type: 'not', item: parseAtom() } : { type: 'and', items: [] }; }
    pos++;
    return t;
  }
  function parseAnd() {
    const items = [];
    while (pos < toks.length && toks[pos].type !== 'or' && toks[pos].type !== ')') items.push(parseAtom());
    return items.length === 1 ? items[0] : { type: 'and', items };
  }
  const tree = parseOr();
  while (pos < toks.length) { pos++; } // parenthèses fermantes en trop : ignorées
  return tree;
}

// ---------------------------------------------------------------- Évaluation
const COLOR_WORDS = {
  w: 'W', u: 'U', b: 'B', r: 'R', g: 'G', white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G',
  blanc: 'W', bleu: 'U', noir: 'B', rouge: 'R', vert: 'G',
};
function parseColorValue(v) {
  const s = v.toLowerCase();
  if (['c', 'colorless', 'incolore'].includes(s)) return { colorless: true, set: new Set() };
  if (['m', 'multicolor', 'multicolore'].includes(s)) return { multi: true, set: new Set() };
  if (COLOR_WORDS[s] && s.length > 1) return { set: new Set([COLOR_WORDS[s]]) };
  return { set: new Set([...s].map((ch) => COLOR_WORDS[ch]).filter(Boolean)) };
}
function compareSets(card, op, want) {
  const sup = [...want].every((x) => card.has(x));
  const sub = [...card].every((x) => want.has(x));
  switch (op) {
    case ':': case '>=': return sup;
    case '=': return sup && sub;
    case '<=': return sub;
    case '>': return sup && card.size > want.size;
    case '<': return sub && card.size < want.size;
    case '!=': return !(sup && sub);
    default: return sup;
  }
}
function cmpNum(a, op, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  switch (op) {
    case ':': case '=': return a === b;
    case '>=': return a >= b;
    case '<=': return a <= b;
    case '>': return a > b;
    case '<': return a < b;
    case '!=': return a !== b;
    default: return a === b;
  }
}
const RARITY_RANK = { c: 0, common: 0, u: 1, uncommon: 1, r: 2, rare: 2, m: 3, mythic: 3, s: 4, special: 4, b: 4, bonus: 4 };
const rarityRank = (r) => RARITY_RANK[r] ?? 0;

const hasWord = (field, w) => field.includes(' ' + w); // début de mot : « creature » trouve « creatures »
const hasPhrase = (field, p) => field.includes(' ' + p); // l'expression doit commencer en début de mot

/** Construit un prédicat (rec) => bool à partir d'un terme. */
function termPredicate(t, ctx) {
  const v = normWord(t.val);
  const key = t.key;
  if (!key) {
    if (!v) return () => true;
    if (t.exact) return (r) => r._names.includes(v);
    if (t.quoted) { if (!t.neg) ctx.phrases.push(v); return (r) => hasPhrase(r._n, v) || hasPhrase(r._t, v); }
    if (!t.neg) ctx.words.push(v);
    return (r) => hasWord(r._n, v) || hasWord(r._t, v);
  }
  switch (key) {
    case 'name': case 'n':
      return t.exact ? (r) => r._names.includes(v) : (r) => hasPhrase(r._n, v);
    case 't': case 'type':
      return (r) => hasPhrase(r._ty, v);
    case 'o': case 'oracle': case 'fo': case 'text': case 'texte':
      return (r) => hasPhrase(r._t, v);
    case 'c': case 'color': case 'colors': case 'couleur': {
      const cv = parseColorValue(t.val);
      if (cv.colorless) return (r) => (t.op === '!=' ? r._c.size > 0 : r._c.size === 0);
      if (cv.multi) return (r) => r._c.size > 1;
      return (r) => compareSets(r._c, t.op, cv.set);
    }
    case 'id': case 'identity': case 'ci': case 'commander': {
      const cv = parseColorValue(t.val);
      if (cv.colorless) return (r) => r._ci.size === 0;
      const op = t.op === ':' ? '<=' : t.op; // id: = « tient dans l'identité »
      return (r) => compareSets(r._ci, op, cv.set);
    }
    case 'mv': case 'cmc': case 'manavalue': {
      const b = parseFloat(t.val);
      return (r) => cmpNum(r.v ?? 0, t.op, b);
    }
    case 'pow': case 'power': case 'force': {
      const b = parseFloat(t.val);
      return (r) => cmpNum(parseFloat(r.p ?? r.f?.[0]?.p), t.op, b);
    }
    case 'tou': case 'toughness': case 'endurance': {
      const b = parseFloat(t.val);
      return (r) => cmpNum(parseFloat(r.h ?? r.f?.[0]?.h), t.op, b);
    }
    case 'loy': case 'loyalty': {
      const b = parseFloat(t.val);
      return (r) => cmpNum(parseFloat(r.y ?? r.f?.[0]?.y), t.op, b);
    }
    case 'r': case 'rarity': case 'rarete': {
      const want = rarityRank(t.val.toLowerCase());
      return (r) => cmpNum(rarityRank(r.r), t.op === ':' ? '=' : t.op, want);
    }
    case 'e': case 's': case 'set': case 'edition': {
      const code = t.val.toLowerCase();
      return (r) => r.s === code || (r.ss || []).includes(code);
    }
    case 'f': case 'format': case 'legal': {
      const i = LEG_KEYS.indexOf(t.val.toLowerCase());
      if (i < 0) { ctx.warnings.push(`Format inconnu : ${t.val}`); return () => true; }
      return (r) => r.g?.[i] === 'l' || r.g?.[i] === 'r';
    }
    case 'banned': case 'restricted': {
      const i = LEG_KEYS.indexOf(t.val.toLowerCase());
      if (i < 0) { ctx.warnings.push(`Format inconnu : ${t.val}`); return () => true; }
      const code = key === 'banned' ? 'b' : 'r';
      return (r) => r.g?.[i] === code;
    }
    case 'kw': case 'keyword': case 'motcle': {
      const g = GLOSS_BY_NAME.get(v);
      const k = g ? g.en.toLowerCase() : t.val.toLowerCase();
      return (r) => r._kw.has(k);
    }
    case 'a': case 'artist': case 'artiste':
      return (r) => hasPhrase(r._a, v);
    case 'year': case 'annee': {
      const b = parseInt(t.val, 10);
      return (r) => cmpNum(parseInt((r.rel || '').slice(0, 4), 10), t.op, b);
    }
    case 'date':
      return (r) => {
        const a = r.rel || '';
        switch (t.op) { case '>=': return a >= t.val; case '<=': return a <= t.val; case '>': return a > t.val; case '<': return a < t.val; default: return a.startsWith(t.val); }
      };
    case 'is': case 'has': {
      const x = t.val.toLowerCase();
      if (x === 'commander') return (r) => (/\bLegendary\b/.test(r._front) && /\bCreature\b/.test(r._front)) || /can be your commander/i.test(r.o || '');
      if (x === 'permanent') return (r) => !/\b(Instant|Sorcery)\b/.test(r._front);
      if (x === 'spell') return (r) => !/\bLand\b/.test(r._front);
      if (x === 'dfc' || x === 'transform' || x === 'mdfc') return (r) => !!r.fi;
      if (x === 'split') return (r) => r.l === 'split';
      ctx.warnings.push(`Filtre non disponible hors ligne : ${key}:${t.val}`);
      return () => true;
    }
    case 'lang': case 'unique': case 'order': case 'include': case 'game': case 'prefer': case 'dir':
      return () => true;
    case 'eur': case 'usd': case 'tix': case 'price':
      ctx.warnings.push('Les prix ne sont pas disponibles dans l\u2019application.');
      return () => true;
    default:
      ctx.warnings.push(`Filtre non reconnu : ${key}${t.op}${t.val}`);
      return () => true;
  }
}

function compile(node, ctx) {
  if (node.type === 'term') {
    const p = termPredicate(node, ctx);
    return node.neg ? (r) => !p(r) : p;
  }
  if (node.type === 'not') { const p = compile(node.item, { ...ctx, words: [], phrases: [] }); return (r) => !p(r); }
  const ps = node.items.map((n) => compile(n, ctx));
  if (node.type === 'or') return (r) => ps.some((p) => p(r));
  return (r) => ps.every((p) => p(r));
}

// ---------------------------------------------------------------- Index et tri
/** Ajoute à un enregistrement compact les champs normalisés utilisés par la recherche. */
export function indexRecord(r) {
  const names = [r.n, r.fr?.n, ...(r.f || []).map((f) => f.n), ...(r.fr?.f || []).map((f) => f.n)].filter(Boolean);
  r._names = [...new Set(names.map(normWord))];
  r._n = norm(names.join(' | '));
  r._t = norm([r.o, ...(r.f || []).map((f) => f.o), r.fr?.o, ...(r.fr?.f || []).map((f) => f.o)].filter(Boolean).join(' | '));
  r._ty = norm([r.t, r.fr?.t].filter(Boolean).join(' | '));
  r._front = (r.t || '').split(' // ')[0];
  r._kw = new Set((r.k || []).map((k) => k.toLowerCase()));
  r._c = new Set(r.c || '');
  r._ci = new Set(r.ci || '');
  r._a = norm(r.a || '');
  r._sort = (r.fr?.n || r.n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return r;
}

const COLOR_ORDER = { W: 0, U: 1, B: 2, R: 3, G: 4 };
const colorKey = (r) => (r._c.size === 0 ? 7 : r._c.size > 1 ? 5 + r._c.size / 10 : COLOR_ORDER[[...r._c][0]]);
const num = (x) => { const n = parseFloat(x); return Number.isFinite(n) ? n : -1; };

const SORTERS = {
  name: (a, b) => a._sort.localeCompare(b._sort),
  cmc: (a, b) => (a.v ?? 0) - (b.v ?? 0),
  color: (a, b) => colorKey(a) - colorKey(b),
  rarity: (a, b) => rarityRank(a.r) - rarityRank(b.r),
  released: (a, b) => (a.rel || '').localeCompare(b.rel || ''),
  power: (a, b) => num(a.p ?? a.f?.[0]?.p) - num(b.p ?? b.f?.[0]?.p),
  toughness: (a, b) => num(a.h ?? a.f?.[0]?.h) - num(b.h ?? b.f?.[0]?.h),
  edhrec: (a, b) => (a.e ?? 1e9) - (b.e ?? 1e9),
  artist: (a, b) => (a.a || '').localeCompare(b.a || ''),
  set: (a, b) => (a.s || '').localeCompare(b.s || '') || String(a.cn).localeCompare(String(b.cn), undefined, { numeric: true }),
};
const DESC_BY_DEFAULT = new Set(['released', 'power', 'toughness']);

/**
 * Recherche dans les enregistrements indexés.
 * @returns {{ results: object[], warnings: string[], keyword: {en, fr}|null }}
 */
export function runSearch(records, q, { order = 'relevance', dir = 'auto', allKeywords } = {}) {
  const query = String(q || '').trim();
  const ctx = { words: [], phrases: [], warnings: [] };
  let pred;
  let keyword = detectKeyword(query, allKeywords);
  if (keyword) {
    const k = keyword.en.toLowerCase();
    const pe = normWord(keyword.en);
    const pf = keyword.fr ? normWord(keyword.fr) : null;
    pred = (r) => r._kw.has(k) || hasPhrase(r._t, pe) || (pf && hasPhrase(r._t, pf));
  } else {
    pred = compile(parse(tokenize(query)), ctx);
  }
  let results = records.filter(pred);

  // Pertinence : nom exact, nom contenant, mot-clé, expression exacte, reste
  const phrase = keyword ? null : normWord([...ctx.words].join(' '));
  const score = (r) => {
    if (keyword) return r._kw.has(keyword.en.toLowerCase()) ? 0 : 1;
    if (!phrase && !ctx.phrases.length) return 0;
    if (phrase && r._names.includes(phrase)) return 0;
    if (phrase && hasPhrase(r._n, phrase)) return 1;
    if (phrase && ctx.words.length > 1 && hasPhrase(r._t, phrase)) return 2;
    if (ctx.phrases.some((p) => hasPhrase(r._n, p))) return 2;
    return 3;
  };
  const sorter = SORTERS[order];
  const desc = dir === 'desc' || (dir === 'auto' && DESC_BY_DEFAULT.has(order));
  if (!sorter) {
    const s = new Map(results.map((r) => [r, score(r)]));
    results.sort((a, b) => s.get(a) - s.get(b) || (a.e ?? 1e9) - (b.e ?? 1e9) || a._sort.localeCompare(b._sort));
  } else {
    results.sort((a, b) => {
      const d = sorter(a, b) || SORTERS.name(a, b);
      return desc ? -d : d;
    });
  }
  return { results, warnings: [...new Set(ctx.warnings)], keyword };
}
