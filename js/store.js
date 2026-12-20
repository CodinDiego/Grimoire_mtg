// Stockage local (navigateur) : decks, préférences, cartes consultées récemment.
import { pruneCache } from './api.js';

const DECKS_KEY = 'grimoire:decks';
const PREFS_KEY = 'grimoire:prefs';
const RECENT_KEY = 'grimoire:recent';

const PREF_DEFAULTS = { lang: '', view: 'grid', deckView: 'list', deckSort: 'type', filtersOpen: true };

function read(key, def) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : def;
  } catch { return def; }
}

function write(key, value) {
  const s = JSON.stringify(value);
  try { localStorage.setItem(key, s); return true; }
  catch {
    pruneCache(true); // on libère le cache de l'API avant d'abandonner
    try { localStorage.setItem(key, s); return true; } catch { return false; }
  }
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Date.now().toString(36) + Math.random().toString(36).slice(2, 6));

// ---------------------------------------------------------------- Préférences
export const prefs = {
  get: () => ({ ...PREF_DEFAULTS, ...read(PREFS_KEY, {}) }),
  set: (patch) => write(PREFS_KEY, { ...prefs.get(), ...patch }),
};

// ---------------------------------------------------------------- Decks
export const listDecks = () => read(DECKS_KEY, []);
const saveAll = (decks) => write(DECKS_KEY, decks);

export const getDeck = (id) => listDecks().find((d) => d.id === id) || null;

export function saveDeck(deck) {
  deck.updated = Date.now();
  const decks = listDecks();
  const i = decks.findIndex((d) => d.id === deck.id);
  if (i >= 0) decks[i] = deck; else decks.unshift(deck);
  return saveAll(decks);
}

export function createDeck({ name = 'Nouveau deck', format = 'casual', cards = [], description = '' } = {}) {
  const deck = { id: uid(), name, format, description, cards, coverId: cards[0]?.id || null, created: Date.now(), updated: Date.now() };
  saveDeck(deck);
  return deck;
}

export function deleteDeck(id) {
  return saveAll(listDecks().filter((d) => d.id !== id));
}

export function duplicateDeck(id) {
  const d = getDeck(id);
  if (!d) return null;
  return createDeck({ ...structuredClone(d), name: `${d.name} (copie)` });
}

/** Ajoute (ou fusionne) une carte dans un deck. */
export function addToDeck(deck, snap, board = 'main', qty = 1) {
  const existing = deck.cards.find((e) => e.id === snap.id && e.board === board);
  if (existing) existing.qty += qty;
  else deck.cards.push({ id: snap.id, board, qty, card: snap });
  if (!deck.coverId) deck.coverId = snap.id;
  return deck;
}

export function exportBackup() {
  return JSON.stringify({ app: 'grimoire', version: 1, exported: new Date().toISOString(), decks: listDecks() }, null, 2);
}

export function importBackup(json) {
  const data = JSON.parse(json);
  const incoming = Array.isArray(data) ? data : data.decks;
  if (!Array.isArray(incoming)) throw new Error('Fichier de sauvegarde invalide.');
  const decks = listDecks();
  let n = 0;
  for (const d of incoming) {
    if (!d || !Array.isArray(d.cards)) continue;
    const copy = { ...d, id: decks.some((x) => x.id === d.id) ? uid() : d.id || uid() };
    decks.unshift(copy);
    n++;
  }
  if (!saveAll(decks)) throw new Error('Stockage du navigateur plein.');
  return n;
}

// ---------------------------------------------------------------- Récents
export const recentCards = () => read(RECENT_KEY, []);
export function pushRecent(snap) {
  const list = recentCards().filter((c) => c.oracle_id !== snap.oracle_id);
  list.unshift({ id: snap.id, oracle_id: snap.oracle_id, name: snap.name, printed_name: snap.printed_name, img_small: snap.img_small, img_normal: snap.img_normal });
  write(RECENT_KEY, list.slice(0, 18));
}
