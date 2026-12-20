// Logique pure (sans DOM) : constantes, construction des requêtes, parsing des listes,
// statistiques et validation des decks. Testable avec Node.

export const LANGS = [
  { code: '', label: 'Par défaut (anglais)' },
  { code: 'any', label: 'Toutes les langues' },
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'Anglais uniquement' },
  { code: 'de', label: 'Allemand' },
  { code: 'it', label: 'Italien' },
  { code: 'es', label: 'Espagnol' },
  { code: 'pt', label: 'Portugais' },
  { code: 'ja', label: 'Japonais' },
  { code: 'ko', label: 'Coréen' },
  { code: 'ru', label: 'Russe' },
  { code: 'zhs', label: 'Chinois simplifié' },
  { code: 'zht', label: 'Chinois traditionnel' },
  { code: 'ph', label: 'Phyrexian' },
];

export const LANG_NAMES = {
  en: 'Anglais', fr: 'Français', de: 'Allemand', it: 'Italien', es: 'Espagnol', pt: 'Portugais',
  ja: 'Japonais', ko: 'Coréen', ru: 'Russe', zhs: 'Chinois simplifié', zht: 'Chinois traditionnel',
  he: 'Hébreu', la: 'Latin', grc: 'Grec ancien', ar: 'Arabe', sa: 'Sanskrit', ph: 'Phyrexian', qya: 'Quenya',
};

export const ORDERS = [
  ['name', 'Nom'], ['released', 'Date de sortie'], ['set', 'Édition et numéro'], ['rarity', 'Rareté'],
  ['color', 'Couleur'], ['cmc', 'Valeur de mana'], ['power', 'Force'], ['toughness', 'Endurance'],
  ['eur', 'Prix (€)'], ['usd', 'Prix ($)'], ['tix', 'Prix MTGO (tix)'], ['edhrec', 'Popularité EDHREC'],
  ['penny', 'Popularité Penny Dreadful'], ['artist', 'Artiste'],
];

export const DIRS = [['auto', 'Auto'], ['asc', 'Croissant'], ['desc', 'Décroissant']];

export const UNIQUES = [
  ['cards', 'Une par carte'], ['art', 'Une par illustration'], ['prints', 'Toutes les impressions'],
];

export const RARITIES = [
  ['common', 'Commune'], ['uncommon', 'Peu commune'], ['rare', 'Rare'], ['mythic', 'Mythique'], ['special', 'Spéciale'],
];

export const RARITY_LABEL = Object.fromEntries([...RARITIES, ['bonus', 'Bonus']]);

export const CARD_TYPES = [
  ['', 'Tous les types'], ['creature', 'Créature'], ['instant', 'Éphémère'], ['sorcery', 'Rituel'],
  ['artifact', 'Artefact'], ['enchantment', 'Enchantement'], ['planeswalker', 'Planeswalker'],
  ['land', 'Terrain'], ['battle', 'Bataille'], ['legendary', 'Légendaire'], ['kindred', 'Kindred (tribal)'],
];

export const COLORS = [
  ['w', 'Blanc'], ['u', 'Bleu'], ['b', 'Noir'], ['r', 'Rouge'], ['g', 'Vert'], ['c', 'Incolore'],
];

export const COLOR_MODES = [['>=', 'Contient au moins'], ['=', 'Exactement'], ['<=', 'Au plus']];

// Règles de construction (source : règles de chaque format publiées par Wizards / comité Commander)
export const FORMATS = {
  casual: { label: 'Libre (pas de contrôle)', check: false },
  standard: { label: 'Standard', min: 60, side: 15, copies: 4 },
  pioneer: { label: 'Pioneer', min: 60, side: 15, copies: 4 },
  modern: { label: 'Modern', min: 60, side: 15, copies: 4 },
  legacy: { label: 'Legacy', min: 60, side: 15, copies: 4 },
  vintage: { label: 'Vintage', min: 60, side: 15, copies: 4 },
  pauper: { label: 'Pauper', min: 60, side: 15, copies: 4 },
  premodern: { label: 'Premodern', min: 60, side: 15, copies: 4 },
  historic: { label: 'Historic (Arena)', min: 60, side: 15, copies: 4 },
  timeless: { label: 'Timeless (Arena)', min: 60, side: 15, copies: 4 },
  alchemy: { label: 'Alchemy (Arena)', min: 60, side: 15, copies: 4 },
  penny: { label: 'Penny Dreadful', min: 60, side: 15, copies: 4 },
  commander: { label: 'Commander', exact: 100, copies: 1, commander: true, cmdType: 'creature' },
  duel: { label: 'Duel Commander', exact: 100, copies: 1, commander: true, cmdType: 'creature' },
  paupercommander: { label: 'Pauper Commander', exact: 100, copies: 1, commander: true },
  brawl: { label: 'Brawl', exact: 100, copies: 1, commander: true, cmdType: 'creature-pw' },
  standardbrawl: { label: 'Standard Brawl', exact: 60, copies: 1, commander: true, cmdType: 'creature-pw' },
  oathbreaker: { label: 'Oathbreaker', exact: 60, copies: 1, commander: true },
};

export const LEGALITY_FORMATS = [
  ['standard', 'Standard'], ['pioneer', 'Pioneer'], ['modern', 'Modern'], ['legacy', 'Legacy'],
  ['vintage', 'Vintage'], ['pauper', 'Pauper'], ['commander', 'Commander'], ['duel', 'Duel Commander'],
  ['paupercommander', 'Pauper Cmdr'], ['brawl', 'Brawl'], ['standardbrawl', 'Std Brawl'], ['oathbreaker', 'Oathbreaker'],
  ['historic', 'Historic'], ['timeless', 'Timeless'], ['alchemy', 'Alchemy'], ['penny', 'Penny'],
  ['premodern', 'Premodern'], ['oldschool', 'Old School'], ['predh', 'PreDH'], ['gladiator', 'Gladiator'], ['future', 'Futur'],
];

export const LEGALITY_LABEL = { legal: 'Légale', not_legal: 'Non légale', banned: 'Bannie', restricted: 'Restreinte' };

export const BOARDS = [
  ['commander', 'Commandant'], ['main', 'Deck principal'], ['side', 'Réserve'], ['maybe', 'Peut-être'],
];
export const BOARD_LABEL = Object.fromEntries(BOARDS);

export const TYPE_GROUPS = ['Créatures', 'Planeswalkers', 'Batailles', 'Éphémères', 'Rituels', 'Artefacts', 'Enchantements', 'Terrains', 'Autres'];

const FRONT_ONLY_LAYOUTS = new Set(['transform', 'modal_dfc', 'flip', 'adventure', 'meld', 'reversible_card']);

// ---------------------------------------------------------------- Requêtes

const quote = (s) => (/[\s:"()]/.test(s) ? `"${s.replace(/"/g, '')}"` : s);

/** Transforme les paramètres du formulaire de recherche en requête Scryfall. */
export function buildQuery(p) {
  const parts = [];
  if (p.q && p.q.trim()) parts.push(p.q.trim());

  if (p.colors) {
    const key = p.cid === '1' ? 'id' : 'c';
    const op = ['>=', '=', '<='].includes(p.cmode) ? p.cmode : '>=';
    const v = p.colors.toLowerCase();
    if (v.includes('c')) parts.push(`${key}:c`);
    else parts.push(`${key}${op}${v}`);
  }
  if (p.ctype) parts.push(`t:${p.ctype}`);
  if (p.type) {
    for (const t of p.type.trim().split(/\s+/).filter(Boolean)) {
      parts.push(t.startsWith('-') ? `-t:${quote(t.slice(1))}` : `t:${quote(t)}`);
    }
  }
  if (p.text && p.text.trim()) parts.push(`o:${quote(p.text.trim())}`);
  if (p.mvmin !== undefined && p.mvmin !== '') parts.push(`mv>=${Number(p.mvmin)}`);
  if (p.mvmax !== undefined && p.mvmax !== '') parts.push(`mv<=${Number(p.mvmax)}`);
  if (p.rarity) {
    const rs = p.rarity.split(',').filter(Boolean);
    if (rs.length === 1) parts.push(`r:${rs[0]}`);
    else if (rs.length > 1) parts.push('(' + rs.map((r) => `r:${r}`).join(' or ') + ')');
  }
  if (p.set && p.set.trim()) parts.push(`e:${p.set.trim().toLowerCase()}`);
  if (p.format) parts.push(`f:${p.format}`);
  if (p.powmin !== undefined && p.powmin !== '') parts.push(`pow>=${Number(p.powmin)}`);
  if (p.toumin !== undefined && p.toumin !== '') parts.push(`tou>=${Number(p.toumin)}`);
  if (p.eurmax !== undefined && p.eurmax !== '') parts.push(`eur<=${Number(p.eurmax)}`);
  if (p.artist && p.artist.trim()) parts.push(`a:${quote(p.artist.trim())}`);
  if (p.lang) parts.push(`lang:${p.lang}`);
  return parts.join(' ');
}

// ---------------------------------------------------------------- Cartes

export function frontTypeLine(typeLine = '') {
  return typeLine.split(' // ')[0];
}

export function primaryType(typeLine = '') {
  const t = frontTypeLine(typeLine);
  if (/\bCreature\b/.test(t)) return 'Créatures';
  if (/\bPlaneswalker\b/.test(t)) return 'Planeswalkers';
  if (/\bBattle\b/.test(t)) return 'Batailles';
  if (/\bLand\b/.test(t)) return 'Terrains';
  if (/\bInstant\b/.test(t)) return 'Éphémères';
  if (/\bSorcery\b/.test(t)) return 'Rituels';
  if (/\bArtifact\b/.test(t)) return 'Artefacts';
  if (/\bEnchantment\b/.test(t)) return 'Enchantements';
  return 'Autres';
}

const WORD_NUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

/** Version compacte d'une carte Scryfall, stockée dans les decks. */
export function snapshot(c) {
  const f0 = c.card_faces?.[0] || {};
  const f1 = c.card_faces?.[1];
  const img = c.image_uris || f0.image_uris || {};
  const oracle = c.oracle_text ?? (c.card_faces || []).map((f) => f.oracle_text || '').join('\n');
  const limitMatch = oracle.match(/up to (\w+) cards named/i);
  const printedName = c.printed_name || (c.lang !== 'en' && c.card_faces ? c.card_faces.map((f) => f.printed_name || f.name).join(' // ') : null);
  return {
    id: c.id,
    oracle_id: c.oracle_id || f0.oracle_id || null,
    name: c.name,
    printed_name: printedName && printedName !== c.name ? printedName : null,
    lang: c.lang || 'en',
    layout: c.layout,
    mana_cost: c.mana_cost ?? f0.mana_cost ?? '',
    cmc: c.cmc ?? 0,
    type_line: c.type_line || f0.type_line || '',
    colors: c.colors || f0.colors || [],
    color_identity: c.color_identity || [],
    set: c.set,
    set_name: c.set_name,
    collector_number: c.collector_number,
    rarity: c.rarity,
    img_small: img.small || '',
    img_normal: img.normal || '',
    img_art: img.art_crop || '',
    img_back: (!c.image_uris && f1?.image_uris?.normal) || '',
    artist: c.artist || f0.artist || '',
    prices: {
      eur: c.prices?.eur ?? null, eur_foil: c.prices?.eur_foil ?? null,
      usd: c.prices?.usd ?? null, usd_foil: c.prices?.usd_foil ?? null,
    },
    legalities: c.legalities || {},
    anyNumber: /any number of cards named/i.test(oracle),
    limit: limitMatch ? (WORD_NUM[limitMatch[1].toLowerCase()] || Number(limitMatch[1]) || null) : null,
    canBeCommander: /can be your commander/i.test(oracle),
  };
}

export const isBasic = (c) => /\bBasic\b/.test(frontTypeLine(c.type_line));

export const exportName = (c) => (FRONT_ONLY_LAYOUTS.has(c.layout) ? c.name.split(' // ')[0] : c.name);

export function normalizeName(s = '') {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Une carte renvoyée par /cards/collection correspond-elle à l'identifiant demandé ? */
export function matchesIdentifier(ident, card) {
  if (ident.collector_number) {
    return card.set === ident.set && String(card.collector_number).toLowerCase() === String(ident.collector_number).toLowerCase();
  }
  if (ident.set && card.set !== ident.set) return false;
  const n = normalizeName(ident.name);
  return normalizeName(card.name) === n
    || normalizeName(card.name.split(' // ')[0]) === n
    || (card.card_faces || []).some((f) => normalizeName(f.name) === n)
    || normalizeName(card.printed_name || '') === n;
}

// ---------------------------------------------------------------- Listes de decks

const HEADER_RE = {
  main: /^(deck|main|maindeck|main deck|mainboard|deck principal|principal)$/,
  side: /^(sideboard|side|reserve|réserve|companion|compagnon)$/,
  commander: /^(commander|commanders|commandant|commandants)$/,
  maybe: /^(maybeboard|maybe|considering|peut-etre|peut-être)$/,
  skip: /^(about|tokens|jetons)$/,
};

/**
 * Lit une liste texte (Arena, MTGO, Moxfield, Archidekt simple…)
 * "4 Lightning Bolt", "4x Foudre", "1 Sol Ring (C21) 263 *F*", "SB: 2 Duress"
 */
export function parseDeckText(text) {
  const out = [];
  let board = 'main';
  let explicit = false;
  let sawCards = false;
  for (const raw of String(text).replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) {
      if (sawCards && !explicit && board === 'main') board = 'side';
      continue;
    }
    if (line.startsWith('//') || line.startsWith('#')) continue;
    const header = line.toLowerCase().replace(/[:\s]+$/, '').replace(/\s*\(\d+\)$/, '');
    let matchedHeader = false;
    for (const [b, re] of Object.entries(HEADER_RE)) {
      if (re.test(header)) { board = b; explicit = true; matchedHeader = true; break; }
    }
    if (matchedHeader) continue;
    if (board === 'skip') continue;

    let rest = line;
    let sb = false;
    if (/^SB:\s*/i.test(rest)) { sb = true; rest = rest.replace(/^SB:\s*/i, ''); }
    let qty = 1;
    const m = rest.match(/^(\d+)\s*[xX]?\s+(.+)$/);
    if (m) { qty = parseInt(m[1], 10); rest = m[2]; }
    let foil = false;
    rest = rest.replace(/\s+\*[A-Za-z]+\*\s*$/, () => { foil = true; return ''; });
    let set = null;
    let number = null;
    const sm = rest.match(/^(.*?)\s+[([]([A-Za-z0-9]{2,6})[)\]](?:\s+([A-Za-z0-9★\-]+))?\s*$/);
    if (sm) { rest = sm[1]; set = sm[2].toLowerCase(); number = sm[3] || null; }
    const name = rest.trim();
    if (!name || qty <= 0) continue;
    out.push({ qty, name, set, number, foil, board: sb ? 'side' : board });
    sawCards = true;
  }
  return out;
}

export function exportDeck(deck, style = 'arena') {
  const order = [['commander', 'Commander'], ['main', 'Deck'], ['side', 'Sideboard'], ['maybe', 'Maybeboard']];
  const by = (b) => deck.cards.filter((e) => e.board === b);
  if (style === 'json') return JSON.stringify(deck, null, 2);
  if (style === 'plain') {
    const top = [...by('commander'), ...by('main')].map((e) => `${e.qty} ${exportName(e.card)}`);
    const side = by('side').map((e) => `${e.qty} ${exportName(e.card)}`);
    return side.length ? `${top.join('\n')}\n\n${side.join('\n')}` : top.join('\n');
  }
  if (style === 'fr') {
    return order.map(([b]) => {
      const es = by(b);
      if (!es.length) return '';
      return `${BOARD_LABEL[b]}\n` + es.map((e) => `${e.qty} ${e.card.printed_name || exportName(e.card)}`).join('\n');
    }).filter(Boolean).join('\n\n');
  }
  return order.map(([b, h]) => {
    const es = by(b);
    if (!es.length) return '';
    return `${h}\n` + es.map((e) => `${e.qty} ${exportName(e.card)} (${String(e.card.set).toUpperCase()}) ${e.card.collector_number}`).join('\n');
  }).filter(Boolean).join('\n\n');
}

// ---------------------------------------------------------------- Statistiques

export const boardCount = (deck, b) => deck.cards.filter((e) => e.board === b).reduce((s, e) => s + e.qty, 0);

export function priceOf(card, cur = 'eur') {
  const p = card.prices || {};
  const v = parseFloat(p[cur] ?? p[`${cur}_foil`]);
  return Number.isFinite(v) ? v : null;
}

export function deckStats(deck) {
  const playable = deck.cards.filter((e) => e.board === 'main' || e.board === 'commander');
  const curve = Array(8).fill(0);
  const pips = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0 };
  const types = {};
  let lands = 0, mvSum = 0, nonLand = 0;
  for (const e of playable) {
    const c = e.card;
    const t = primaryType(c.type_line);
    types[t] = (types[t] || 0) + e.qty;
    if (t === 'Terrains') lands += e.qty;
    else {
      curve[Math.min(7, Math.floor(c.cmc || 0))] += e.qty;
      mvSum += (c.cmc || 0) * e.qty;
      nonLand += e.qty;
    }
    const cost = (c.mana_cost || '').split(' // ')[0];
    for (const m of cost.matchAll(/\{([^}]+)\}/g)) {
      const parts = m[1].split('/');
      for (const col of ['W', 'U', 'B', 'R', 'G']) if (parts.includes(col)) pips[col] += e.qty;
      if (m[1] === 'C') pips.C += e.qty;
    }
  }
  let eur = 0, usd = 0, missing = 0;
  for (const e of deck.cards) {
    if (e.board === 'maybe') continue;
    const pe = priceOf(e.card, 'eur');
    const pu = priceOf(e.card, 'usd');
    if (pe == null) missing += e.qty; else eur += pe * e.qty;
    if (pu != null) usd += pu * e.qty;
  }
  return {
    main: boardCount(deck, 'main'), side: boardCount(deck, 'side'),
    commander: boardCount(deck, 'commander'), maybe: boardCount(deck, 'maybe'),
    curve, pips, types, lands, nonLand, avgMv: nonLand ? mvSum / nonLand : 0,
    eur, usd, missingPrices: missing,
  };
}

export function deckColors(deck) {
  const s = new Set();
  for (const e of deck.cards) {
    if (e.board === 'maybe' || e.board === 'side') continue;
    (e.card.color_identity || []).forEach((c) => s.add(c));
  }
  return ['W', 'U', 'B', 'R', 'G'].filter((c) => s.has(c));
}

// ---------------------------------------------------------------- Validation

export function validateDeck(deck) {
  const f = FORMATS[deck.format];
  const errors = [];
  const warnings = [];
  if (!f || f.check === false) return { errors, warnings, checked: false };

  const main = boardCount(deck, 'main');
  const side = boardCount(deck, 'side');
  const cmd = boardCount(deck, 'commander');

  if (f.exact) {
    const total = main + cmd;
    if (total !== f.exact) errors.push(`Le deck doit contenir exactement ${f.exact} cartes, commandant compris (${total} actuellement).`);
    if (cmd === 0) errors.push('Aucun commandant désigné : placez-le dans la section « Commandant ».');
    else if (cmd > 2) errors.push('Trop de cartes dans la section « Commandant » (2 au maximum).');
  } else {
    if (main < f.min) errors.push(`Il faut au moins ${f.min} cartes dans le deck principal (${main} actuellement).`);
    if (side > f.side) errors.push(`La réserve est limitée à ${f.side} cartes (${side} actuellement).`);
  }

  const byCard = new Map();
  for (const e of deck.cards) {
    if (e.board === 'maybe') continue;
    if (f.exact && e.board === 'side') continue;
    const k = e.card.oracle_id || e.card.name;
    const o = byCard.get(k) || { card: e.card, qty: 0 };
    o.qty += e.qty;
    byCard.set(k, o);
  }
  for (const { card, qty } of byCard.values()) {
    const leg = card.legalities?.[deck.format];
    if (leg === 'banned') errors.push(`${card.name} est bannie en ${f.label}.`);
    else if (leg === 'not_legal') errors.push(`${card.name} n'est pas légale en ${f.label}.`);
    let limit = f.copies;
    if (leg === 'restricted') limit = 1;
    if (isBasic(card) || card.anyNumber) limit = Infinity;
    else if (card.limit) limit = card.limit;
    if (qty > limit) errors.push(`${card.name} : ${qty} exemplaires, ${limit} au maximum.`);
  }

  if (f.commander && cmd > 0) {
    const commanders = deck.cards.filter((e) => e.board === 'commander');
    const identity = new Set(commanders.flatMap((e) => e.card.color_identity || []));
    for (const e of deck.cards) {
      if (e.board !== 'main') continue;
      const outside = (e.card.color_identity || []).filter((c) => !identity.has(c));
      if (outside.length) errors.push(`${e.card.name} sort de l'identité couleur du commandant (${outside.join('')}).`);
    }
    for (const e of commanders) {
      const t = frontTypeLine(e.card.type_line);
      const legendary = /\bLegendary\b/.test(t);
      const okCreature = legendary && /\bCreature\b/.test(t);
      const okPw = legendary && /\bPlaneswalker\b/.test(t);
      if (f.cmdType === 'creature' && !okCreature && !e.card.canBeCommander) {
        warnings.push(`${e.card.name} n'est normalement pas un commandant valide (créature légendaire attendue).`);
      }
      if (f.cmdType === 'creature-pw' && !okCreature && !okPw && !e.card.canBeCommander) {
        warnings.push(`${e.card.name} n'est normalement pas un commandant valide (créature ou planeswalker légendaire attendu).`);
      }
    }
  }
  return { errors: [...new Set(errors)], warnings: [...new Set(warnings)], checked: true };
}

// ---------------------------------------------------------------- Probabilités

function lnC(n, k) {
  if (k < 0 || k > n) return -Infinity;
  let s = 0;
  for (let i = 1; i <= k; i++) s += Math.log((n - k + i) / i);
  return s;
}

/** Probabilité (loi hypergéométrique) de piocher au moins k exemplaires parmi K dans un deck de N, en n cartes. */
export function pAtLeast(N, K, n, k = 1) {
  if (N <= 0 || K <= 0) return 0;
  n = Math.min(n, N);
  K = Math.min(K, N);
  let p = 0;
  const denom = lnC(N, n);
  for (let x = k; x <= Math.min(K, n); x++) {
    const t = lnC(K, x) + lnC(N - K, n - x) - denom;
    if (t > -Infinity) p += Math.exp(t);
  }
  return Math.max(0, Math.min(1, p));
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
