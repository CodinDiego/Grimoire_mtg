// Composants partagés : rendu des résultats (grille / liste / texte), ajout à un deck.
import { esc, mana, richText, faceImg, hasBackImage, displayName, cardPrice, openModal, closeModal, toast, $ } from './ui.js';
import { snapshot, RARITY_LABEL, LANG_NAMES, FORMATS, BOARDS } from './logic.js';
import { listDecks, getDeck, saveDeck, createDeck, addToDeck } from './store.js';
import { OFFLINE } from './config.js';

const langBadge = (c) => (c.lang && c.lang !== 'en' ? `<span class="badge lang" title="${esc(LANG_NAMES[c.lang] || c.lang)}">${esc(c.lang.toUpperCase())}</span>` : '');

export function tileHTML(c) {
  const name = displayName(c);
  const back = hasBackImage(c) ? faceImg(c, 'normal', 1) : '';
  return `<article class="tile" data-id="${c.id}">
    <a class="tile-img" href="#/card/${c.id}" aria-label="${esc(name)}">
      <img src="${esc(faceImg(c, 'normal'))}" data-front="${esc(faceImg(c, 'normal'))}" data-back="${esc(back)}"
           alt="${esc(name)}" loading="lazy" decoding="async" width="488" height="680">
    </a>
    <div class="tile-meta">
      <span class="tile-name">${esc(name)}</span>
      <span class="tile-sub">${esc(String(c.set).toUpperCase())} · ${esc(RARITY_LABEL[c.rarity] || c.rarity)} ${langBadge(c)}</span>
      <span class="tile-price">${esc(cardPrice(c))}</span>
    </div>
    <div class="tile-actions">
      ${back ? '<button class="mini-btn" data-flip title="Retourner la carte" aria-label="Retourner la carte">↻</button>' : ''}
      <button class="mini-btn add" data-add="${c.id}" title="Ajouter à un deck" aria-label="Ajouter ${esc(name)} à un deck">+</button>
    </div>
  </article>`;
}

export function rowHTML(c) {
  const name = displayName(c);
  const cost = c.mana_cost ?? c.card_faces?.map((f) => f.mana_cost).filter(Boolean).join(' // ') ?? '';
  return `<tr data-id="${c.id}">
    <td class="c-name"><a href="#/card/${c.id}" data-preview="${esc(faceImg(c, 'normal'))}">${esc(name)}</a>
      ${name !== c.name ? `<small>${esc(c.name)}</small>` : ''} ${langBadge(c)}</td>
    <td class="c-cost">${mana(cost)}</td>
    <td class="c-type">${esc(c.printed_type_line || c.type_line || '')}</td>
    <td class="c-set"><span title="${esc(c.set_name)}">${esc(String(c.set).toUpperCase())}</span> <small>#${esc(c.collector_number)}</small></td>
    <td class="c-rar"><span class="rar ${esc(c.rarity)}">${esc(RARITY_LABEL[c.rarity] || c.rarity)}</span></td>
    ${OFFLINE ? '' : `<td class="c-price">${esc(cardPrice(c))}</td>`}
    <td class="c-add"><button class="mini-btn add" data-add="${c.id}" aria-label="Ajouter à un deck">+</button></td>
  </tr>`;
}

export const tableHead = `<thead><tr><th>Nom</th><th>Coût</th><th class="c-type">Type</th><th class="c-set">Édition</th><th class="c-rar">Rareté</th>${OFFLINE ? '' : '<th>Prix</th>'}<th></th></tr></thead>`;

function faceText(f, lang) {
  const printed = lang !== 'en' && f.printed_text;
  return `<div class="face">
    <h3><a href="#/card/${f._id}">${esc(f.printed_name || f.name)}</a> <span class="cost">${mana(f.mana_cost)}</span></h3>
    <p class="type">${esc(f.printed_type_line || f.type_line || '')}</p>
    <div class="oracle">${richText(printed ? f.printed_text : f.oracle_text)}</div>
    ${f.power != null ? `<p class="pt">${esc(f.power)}/${esc(f.toughness)}</p>` : ''}
    ${f.loyalty != null ? `<p class="pt">Loyauté ${esc(f.loyalty)}</p>` : ''}
  </div>`;
}

export function textItemHTML(c) {
  const faces = c.card_faces && !c.oracle_text ? c.card_faces : [c];
  return `<article class="text-card" data-id="${c.id}">
    <img src="${esc(faceImg(c, 'small'))}" alt="" loading="lazy" width="146" height="204" data-preview="${esc(faceImg(c, 'normal'))}">
    <div>${faces.map((f) => faceText({ ...f, _id: c.id }, c.lang)).join('')}
      <p class="muted small">${esc(c.set_name)} · ${esc(RARITY_LABEL[c.rarity] || c.rarity)}${OFFLINE ? '' : ` · ${esc(cardPrice(c))}`} ${langBadge(c)}</p>
    </div>
    <button class="mini-btn add" data-add="${c.id}" aria-label="Ajouter à un deck">+</button>
  </article>`;
}

/** Rendu d'un lot de cartes dans le conteneur, selon le mode d'affichage. */
export function renderCards(container, cards, view, append = false) {
  if (view === 'list') {
    let tbody = $('tbody', container);
    if (!append || !tbody) {
      container.innerHTML = `<div class="table-wrap"><table class="cards-table">${tableHead}<tbody></tbody></table></div>`;
      tbody = $('tbody', container);
    }
    tbody.insertAdjacentHTML('beforeend', cards.map(rowHTML).join(''));
  } else {
    const cls = view === 'text' ? 'text-list' : 'grid';
    let wrap = $(`.${cls}`, container);
    if (!append || !wrap) {
      container.innerHTML = `<div class="${cls}"></div>`;
      wrap = $(`.${cls}`, container);
    }
    wrap.insertAdjacentHTML('beforeend', cards.map(view === 'text' ? textItemHTML : tileHTML).join(''));
  }
}

/** Délégation d'événements : retourner une carte, ajouter à un deck. */
export function bindCardActions(container, index) {
  container.addEventListener('click', (e) => {
    const flip = e.target.closest('[data-flip]');
    if (flip) {
      const img = flip.closest('.tile').querySelector('img');
      img.src = img.src === img.dataset.back ? img.dataset.front : img.dataset.back;
      return;
    }
    const add = e.target.closest('[data-add]');
    if (add) {
      const card = index.get(add.dataset.add);
      if (card) openAddToDeck(card);
    }
  });
}

// ---------------------------------------------------------------- Ajout à un deck
export function openAddToDeck(card) {
  const decks = listDecks();
  const lastDeck = sessionStorage.getItem('grimoire:lastDeck');
  const name = displayName(card);
  const body = openModal('Ajouter à un deck', `
    <div class="add-deck">
      <img src="${esc(faceImg(card, 'small'))}" alt="" width="146" height="204">
      <form id="add-form" class="stack">
        <p class="strong">${esc(name)}</p>
        <label>Deck
          <select name="deck">
            ${decks.map((d) => `<option value="${d.id}" ${d.id === lastDeck ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
            <option value="__new" ${decks.length ? '' : 'selected'}>+ Nouveau deck…</option>
          </select>
        </label>
        <div class="new-deck-fields" ${decks.length ? 'hidden' : ''}>
          <label>Nom du nouveau deck <input name="newName" value="Nouveau deck"></label>
          <label>Format <select name="newFormat">${Object.entries(FORMATS).map(([k, f]) => `<option value="${k}">${esc(f.label)}</option>`).join('')}</select></label>
        </div>
        <div class="row-2">
          <label>Section <select name="board">${BOARDS.map(([k, l]) => `<option value="${k}" ${k === 'main' ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          <label>Quantité <input name="qty" type="number" min="1" max="99" value="1" inputmode="numeric"></label>
        </div>
        <div class="actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary">Ajouter</button></div>
      </form>
    </div>`);
  const form = $('#add-form', body);
  const sel = form.deck;
  const toggle = () => { $('.new-deck-fields', form).hidden = sel.value !== '__new'; };
  sel.addEventListener('change', toggle);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let deck;
    if (sel.value === '__new') deck = createDeck({ name: form.newName.value.trim() || 'Nouveau deck', format: form.newFormat.value });
    else deck = getDeck(sel.value);
    if (!deck) return;
    const qty = Math.max(1, Math.min(99, parseInt(form.qty.value, 10) || 1));
    addToDeck(deck, snapshot(card), form.board.value, qty);
    if (!saveDeck(deck)) { toast('Stockage du navigateur plein', 'warn'); return; }
    sessionStorage.setItem('grimoire:lastDeck', deck.id);
    closeModal();
    toast(`${qty} × ${name} ajouté à « ${deck.name} »`);
  });
}
