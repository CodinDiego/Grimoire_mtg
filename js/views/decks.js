import { esc, colorPips, money, openModal, closeModal, confirmModal, toast, download, $, $$ } from '../ui.js';
import { listDecks, createDeck, deleteDeck, duplicateDeck, exportBackup, importBackup } from '../store.js';
import { FORMATS, deckColors, deckStats } from '../logic.js';
import { resolveDeckList } from '../importer.js';
import { OFFLINE } from '../config.js';

const formatOptions = (sel = 'casual') => Object.entries(FORMATS).map(([k, f]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(f.label)}</option>`).join('');

function deckCard(d) {
  const s = deckStats(d);
  const cover = d.cards.find((e) => e.id === d.coverId)?.card || d.cards[0]?.card;
  return `<article class="deck-card">
    <a href="#/deck/${d.id}" class="deck-cover" style="${cover?.img_art || cover?.img_normal ? `background-image:url('${esc(cover.img_art || cover.img_normal)}')` : ''}" aria-label="Ouvrir ${esc(d.name)}">
      <span class="pips">${colorPips(deckColors(d))}</span>
    </a>
    <div class="deck-body">
      <h3><a href="#/deck/${d.id}">${esc(d.name)}</a></h3>
      <p class="muted small">${esc(FORMATS[d.format]?.label || d.format)} · ${s.main + s.commander} cartes${s.side ? ` + ${s.side} en réserve` : ''}${OFFLINE ? '' : ` · ${money(s.eur)}`}</p>
      <p class="muted small">Modifié le ${new Date(d.updated).toLocaleDateString('fr-FR')}</p>
    </div>
    <div class="deck-actions">
      <button class="mini-btn" data-dup="${d.id}" title="Dupliquer" aria-label="Dupliquer ${esc(d.name)}">⧉</button>
      <button class="mini-btn danger" data-del="${d.id}" title="Supprimer" aria-label="Supprimer ${esc(d.name)}">🗑</button>
    </div>
  </article>`;
}

export function decksView(main) {
  const render = () => {
    const decks = listDecks();
    main.innerHTML = `
      <div class="page-head">
        <h1>Mes decks</h1>
        <div class="head-actions">
          <button class="btn primary" id="new-deck">+ Nouveau deck</button>
          <button class="btn" id="import-deck">Importer une liste</button>
          <details class="menu">
            <summary class="btn">Sauvegarde</summary>
            <div class="menu-pop">
              <button class="link-btn" id="backup-out">Exporter tous les decks (.json)</button>
              <label class="link-btn">Importer une sauvegarde<input type="file" id="backup-in" accept="application/json,.json" hidden></label>
            </div>
          </details>
        </div>
      </div>
      <p class="muted small">Les decks sont enregistrés ${OFFLINE ? 'sur cet appareil' : 'dans ce navigateur'}. Exportez une sauvegarde pour les transférer sur un autre appareil.</p>
      ${decks.length ? `<div class="deck-grid">${decks.map(deckCard).join('')}</div>`
        : `<div class="notice"><p>Aucun deck. Créez-en un ou importez une liste (Arena, MTGO, Moxfield…).</p></div>`}`;

    $('#new-deck', main).addEventListener('click', newDeckModal);
    $('#import-deck', main).addEventListener('click', importModal);
    $('#backup-out', main).addEventListener('click', () => download(`grimoire-decks-${new Date().toISOString().slice(0, 10)}.json`, exportBackup(), 'application/json'));
    $('#backup-in', main).addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try { const n = importBackup(await f.text()); toast(`${n} deck(s) importé(s)`); render(); }
      catch (err) { toast(err.message, 'warn'); }
    });
    $$('[data-del]', main).forEach((b) => b.addEventListener('click', async () => {
      const d = decks.find((x) => x.id === b.dataset.del);
      if (await confirmModal('Supprimer le deck', `Supprimer définitivement « ${d.name} » de ce navigateur ? Cette action est irréversible.`, 'Supprimer')) {
        deleteDeck(d.id); toast('Deck supprimé'); render();
      }
    }));
    $$('[data-dup]', main).forEach((b) => b.addEventListener('click', () => { duplicateDeck(b.dataset.dup); toast('Deck dupliqué'); render(); }));
  };

  function newDeckModal() {
    const body = openModal('Nouveau deck', `
      <form id="nd" class="stack">
        <label>Nom <input name="name" required value="Nouveau deck" autofocus></label>
        <label>Format <select name="format">${formatOptions()}</select></label>
        <div class="actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary">Créer</button></div>
      </form>`);
    $('#nd', body).addEventListener('submit', (e) => {
      e.preventDefault();
      const d = createDeck({ name: e.target.name.value.trim() || 'Nouveau deck', format: e.target.format.value });
      closeModal();
      location.hash = '#/deck/' + d.id;
    });
  }

  function importModal() {
    const body = openModal('Importer une liste', `
      <form id="imp" class="stack">
        <label>Nom du deck <input name="name" value="Deck importé"></label>
        <label>Format <select name="format">${formatOptions()}</select></label>
        <label>Liste
          <textarea name="list" rows="12" placeholder="4 Lightning Bolt&#10;4 Foudre&#10;1 Sol Ring (C21) 263&#10;&#10;Sideboard&#10;2 Duress"></textarea>
        </label>
        <p class="small muted">Formats acceptés : Arena, MTGO, Moxfield, liste simple. Sections reconnues : Commander, Deck, Sideboard, Maybeboard. Les noms en français ou dans une autre langue sont recherchés automatiquement.</p>
        <p class="small" id="imp-status" role="status"></p>
        <div class="actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary">Importer</button></div>
      </form>`, { wide: true });
    const form = $('#imp', body);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('.primary');
      const status = $('#imp-status', body);
      btn.disabled = true;
      try {
        const { entries, missing } = await resolveDeckList(form.list.value, (m) => { status.textContent = m; });
        if (!entries.length) { status.textContent = 'Aucune carte reconnue.'; btn.disabled = false; return; }
        const d = createDeck({ name: form.name.value.trim() || 'Deck importé', format: form.format.value, cards: entries });
        closeModal();
        toast(missing.length ? `Import terminé, ${missing.length} ligne(s) non reconnue(s) : ${missing.map((m) => m.name).slice(0, 5).join(', ')}` : 'Import terminé', missing.length ? 'warn' : '');
        location.hash = '#/deck/' + d.id;
      } catch (err) { status.textContent = err.message; btn.disabled = false; }
    });
  }

  render();
}

export { formatOptions };
