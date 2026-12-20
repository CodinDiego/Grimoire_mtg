// Résolution d'une liste texte en cartes Scryfall.
// 1) /cards/collection par lots de 75 (nom, ou édition + numéro)
// 2) nouvel essai sans édition pour ce qui n'a pas été trouvé
// 3) recherche multilingue pour les noms dans une autre langue (« 4 Foudre »)
import { api } from './api.js';
import { parseDeckText, matchesIdentifier, snapshot, normalizeName } from './logic.js';
import { OFFLINE } from './config.js';
import { findByName, expand } from './local.js';

/** Application : chaque nom (anglais ou français) est cherché dans la base locale. */
async function resolveLocal(text, onProgress) {
  const lines = parseDeckText(text);
  const entries = [];
  const missing = [];
  for (const [n, l] of lines.entries()) {
    if (n % 25 === 0) onProgress?.(`Recherche des cartes ${n + 1}/${lines.length}`);
    const r = await findByName(l.name);
    if (!r) { missing.push(l); continue; }
    const snap = snapshot(expand(r));
    const ex = entries.find((e) => e.id === snap.id && e.board === l.board);
    if (ex) ex.qty += l.qty; else entries.push({ id: snap.id, board: l.board, qty: l.qty, card: snap });
  }
  return { entries, missing };
}

const identOf = (l, withSet = true) => {
  if (withSet && l.set && l.number) return { set: l.set, collector_number: l.number };
  if (withSet && l.set) return { name: l.name, set: l.set };
  return { name: l.name };
};

async function resolveBatch(lines, withSet, found, onProgress, label) {
  const todo = lines.map((l, i) => i).filter((i) => !found[i]);
  for (let k = 0; k < todo.length; k += 75) {
    const idx = todo.slice(k, k + 75);
    const idents = idx.map((i) => identOf(lines[i], withSet));
    try {
      const r = await api.collection(idents);
      idx.forEach((i, j) => {
        const c = r.data.find((card) => matchesIdentifier(idents[j], card));
        if (c) found[i] = c;
      });
    } catch { /* on continue avec les étapes suivantes */ }
    onProgress?.(`${label} ${Math.min(k + 75, todo.length)}/${todo.length}`);
  }
}

export async function resolveDeckList(text, onProgress) {
  if (OFFLINE) return resolveLocal(text, onProgress);
  const lines = parseDeckText(text);
  const found = new Array(lines.length).fill(null);
  if (!lines.length) return { entries: [], missing: [] };

  await resolveBatch(lines, true, found, onProgress, 'Recherche des cartes');
  if (lines.some((l, i) => !found[i] && l.set)) await resolveBatch(lines, false, found, onProgress, 'Nouvel essai sans édition');

  // Noms dans une autre langue
  const left = lines.map((l, i) => i).filter((i) => !found[i]);
  for (let n = 0; n < left.length; n++) {
    const l = lines[left[n]];
    onProgress?.(`Recherche multilingue ${n + 1}/${left.length} : ${l.name}`);
    try {
      const r = await api.search(`"${l.name.replace(/"/g, '')}" lang:any`, { include_multilingual: 'true', unique: 'prints', order: 'released' });
      const target = normalizeName(l.name);
      const exact = r.data.find((c) => normalizeName(c.printed_name || '') === target || normalizeName(c.name) === target
        || (c.card_faces || []).some((f) => normalizeName(f.printed_name || '') === target));
      found[left[n]] = exact || (r.data.length === 1 ? r.data[0] : null); // pas de substitution hasardeuse
    } catch { /* introuvable */ }
  }

  const entries = [];
  const missing = [];
  lines.forEach((l, i) => {
    const c = found[i];
    if (!c) { missing.push(l); return; }
    const snap = snapshot(c);
    const ex = entries.find((e) => e.id === snap.id && e.board === l.board);
    if (ex) ex.qty += l.qty;
    else entries.push({ id: snap.id, board: l.board, qty: l.qty, card: snap });
  });
  return { entries, missing };
}

/** Met à jour prix, légalités et images des cartes d'un deck (lots de 75). */
export async function refreshDeckCards(deck, onProgress) {
  if (OFFLINE) {
    // Rattache par identifiant de carte, sinon par oracle_id, sinon par nom ; fusionne les doublons
    const r = await api.collection(deck.cards.map((e) => ({ id: e.id, oracle_id: e.card.oracle_id, name: e.card.name })));
    const found = new Map(r.data.map((c) => [c.id, c]));
    const merged = [];
    for (const e of deck.cards) {
      const c = found.get(e.id) || found.get(e.card.oracle_id) || r.data.find((x) => x.name === e.card.name);
      if (c) { e.id = c.id; e.card = snapshot(c); }
      const ex = merged.find((m) => m.id === e.id && m.board === e.board);
      if (ex) ex.qty += e.qty; else merged.push(e);
    }
    if (deck.coverId && !merged.some((e) => e.id === deck.coverId)) deck.coverId = merged[0]?.id || null;
    deck.cards = merged;
    return deck;
  }
  const ids = [...new Set(deck.cards.map((e) => e.id))];
  const fresh = new Map();
  for (let k = 0; k < ids.length; k += 75) {
    const r = await api.collection(ids.slice(k, k + 75).map((id) => ({ id })));
    r.data.forEach((c) => fresh.set(c.id, snapshot(c)));
    onProgress?.(`${Math.min(k + 75, ids.length)}/${ids.length}`);
  }
  deck.cards.forEach((e) => { if (fresh.has(e.id)) e.card = fresh.get(e.id); });
  return deck;
}
