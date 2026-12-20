import { api, searchWithFallback } from '../api.js';
import { esc, mana, money, colorPips, displayName, faceImg, loader, errorBox, openModal, closeModal, confirmModal,
  toast, copyText, download, slug, debounce, $, $$ } from '../ui.js';
import { FORMATS, BOARDS, BOARD_LABEL, TYPE_GROUPS, primaryType, deckStats, validateDeck, deckColors, exportDeck,
  pAtLeast, shuffle, snapshot, priceOf, boardCount } from '../logic.js';
import { getDeck, saveDeck, addToDeck, prefs } from '../store.js';
import { refreshDeckCards } from '../importer.js';
import { formatOptions } from './decks.js';
import { OFFLINE } from '../config.js';

const SORTS = [['type', 'Type'], ['cmc', 'Valeur de mana'], ['name', 'Nom'], ['color', 'Couleur'], ...(OFFLINE ? [] : [['price', 'Prix']])];
const COLOR_ORDER = { W: 0, U: 1, B: 2, R: 3, G: 4 };
const colorKey = (c) => (c.colors?.length ? (c.colors.length > 1 ? 5 : COLOR_ORDER[c.colors[0]]) : 6);
const keyOf = (e) => `${e.id}|${e.board}`;

export function deckView(main, { params: [id] }, ctx) {
  const deck = getDeck(id);
  if (!deck) {
    main.innerHTML = '<div class="notice"><p>Deck introuvable dans ce navigateur.</p><a class="btn" href="#/decks">Mes decks</a></div>';
    return;
  }
  document.title = `${deck.name} — Grimoire`;
  let sortMode = prefs.get().deckSort;
  let viewMode = prefs.get().deckView;

  const persist = () => {
    if (!saveDeck(deck)) toast('Stockage du navigateur plein : supprimez des decks ou exportez une sauvegarde.', 'warn');
    renderBoards(); renderSide(); renderSummary();
  };

  main.innerHTML = `
  <div class="deck-page">
    <header class="deck-head">
      <div class="deck-title">
        <input class="deck-name" id="deck-name" value="${esc(deck.name)}" aria-label="Nom du deck" maxlength="80">
        <select id="deck-format" aria-label="Format">${formatOptions(deck.format)}</select>
      </div>
      <div id="deck-summary" class="deck-summary"></div>
    </header>

    <div class="mobile-tabs" role="tablist">
      <button role="tab" aria-selected="true" data-mtab="cards">Cartes</button>
      <button role="tab" aria-selected="false" data-mtab="side">Analyse et outils</button>
    </div>

    <div class="deck-layout" id="deck-layout">
      <section class="deck-main">
        <div class="adder">
          <div class="adder-row">
            <input id="adder" type="search" autocomplete="off" enterkeyhint="done" placeholder="Ajouter une carte (toute langue, « 4 Foudre »)…" aria-label="Ajouter une carte" aria-controls="sugg">
            <select id="adder-board" aria-label="Section de destination">${BOARDS.map(([k, l]) => `<option value="${k}" ${k === 'main' ? 'selected' : ''}>${l}</option>`).join('')}</select>
          </div>
          <label class="check small"><input type="checkbox" id="adder-legal" ${deck.format !== 'casual' ? 'checked' : ''}> Seulement les cartes légales dans le format</label>
          <ul class="suggestions" id="sugg" role="listbox" hidden></ul>
        </div>
        <div class="deck-toolbar">
          <label class="tb-field">Trier <select id="deck-sort">${SORTS.map(([k, l]) => `<option value="${k}" ${k === sortMode ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <div class="seg" role="group" aria-label="Affichage du deck">
            <button type="button" data-dview="list" aria-pressed="${viewMode === 'list'}">Liste</button>
            <button type="button" data-dview="visual" aria-pressed="${viewMode === 'visual'}">Visuel</button>
          </div>
        </div>
        <div id="boards"></div>
      </section>
      <aside class="deck-side" id="deck-side"></aside>
    </div>
    <details class="deck-notes">
      <summary>Notes</summary>
      <textarea id="deck-desc" rows="4" placeholder="Stratégie, plan de réserve…">${esc(deck.description || '')}</textarea>
    </details>
  </div>`;

  // ------------------------------------------------ En-tête
  $('#deck-name', main).addEventListener('change', (e) => { deck.name = e.target.value.trim() || 'Sans nom'; document.title = `${deck.name} — Grimoire`; persist(); });
  $('#deck-format', main).addEventListener('change', (e) => { deck.format = e.target.value; persist(); });
  $('#deck-desc', main).addEventListener('change', (e) => { deck.description = e.target.value; saveDeck(deck); });
  $('#deck-sort', main).addEventListener('change', (e) => { sortMode = e.target.value; prefs.set({ deckSort: sortMode }); renderBoards(); });
  $$('[data-dview]', main).forEach((b) => b.addEventListener('click', () => {
    viewMode = b.dataset.dview; prefs.set({ deckView: viewMode });
    $$('[data-dview]', main).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderBoards();
  }));
  $$('[data-mtab]', main).forEach((b) => b.addEventListener('click', () => {
    $$('[data-mtab]', main).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    $('#deck-layout', main).classList.toggle('show-side', b.dataset.mtab === 'side');
  }));

  // ------------------------------------------------ Ajout de cartes
  const adder = $('#adder', main);
  const sugg = $('#sugg', main);
  let suggestions = [];
  let active = -1;
  let reqId = 0;

  const parseAdder = () => {
    const m = adder.value.trim().match(/^(\d+)\s*x?\s+(.+)$/i);
    return m ? { qty: Math.min(99, +m[1]), q: m[2] } : { qty: 1, q: adder.value.trim() };
  };
  const closeSugg = () => { sugg.hidden = true; active = -1; };
  const paintActive = () => $$('li', sugg).forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));

  const search = debounce(async () => {
    const { q } = parseAdder();
    if (q.length < 2) { closeSugg(); return; }
    const my = ++reqId;
    let query = q;
    const lang = prefs.get().lang;
    if (lang) query += ` lang:${lang}`;
    if ($('#adder-legal', main).checked && deck.format !== 'casual') query += ` f:${deck.format}`;
    sugg.hidden = false;
    sugg.innerHTML = `<li class="muted">${loader('Recherche…')}</li>`;
    try {
      const { data } = await searchWithFallback(query, { unique: 'cards', order: 'edhrec', include_multilingual: lang && lang !== 'en' ? 'true' : undefined });
      if (my !== reqId || !ctx.alive()) return;
      suggestions = data.data.slice(0, 12);
      active = -1;
      sugg.innerHTML = suggestions.map((c, i) => `<li role="option" data-i="${i}" aria-selected="false">
        <img src="${esc(faceImg(c, 'small'))}" alt="" width="40" height="56" loading="lazy">
        <span class="s-name">${esc(displayName(c))}${displayName(c) !== c.name ? `<small>${esc(c.name)}</small>` : ''}</span>
        <span class="s-cost">${mana(c.mana_cost ?? c.card_faces?.[0]?.mana_cost)}</span></li>`).join('');
    } catch (e) {
      if (my !== reqId) return;
      sugg.innerHTML = `<li class="muted">${e.status === 404 ? 'Aucune carte trouvée' : esc(e.message)}</li>`;
    }
  }, 320);

  const pick = (i) => {
    const c = suggestions[i];
    if (!c) return;
    const { qty } = parseAdder();
    const board = $('#adder-board', main).value;
    addToDeck(deck, snapshot(c), board, qty);
    persist();
    toast(`${qty} × ${displayName(c)} → ${BOARD_LABEL[board]}`);
    adder.value = '';
    closeSugg();
    adder.focus();
  };

  adder.addEventListener('input', search);
  adder.addEventListener('keydown', (e) => {
    if (sugg.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(suggestions.length - 1, active + 1); paintActive(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); paintActive(); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(active >= 0 ? active : 0); }
    else if (e.key === 'Escape') closeSugg();
  });
  sugg.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) pick(+li.dataset.i); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.adder')) closeSugg(); }, { signal: ctx.signal });

  // ------------------------------------------------ Listes
  function sortEntries(list) {
    const by = {
      cmc: (a, b) => a.card.cmc - b.card.cmc || a.card.name.localeCompare(b.card.name),
      name: (a, b) => a.card.name.localeCompare(b.card.name),
      color: (a, b) => colorKey(a.card) - colorKey(b.card) || a.card.cmc - b.card.cmc || a.card.name.localeCompare(b.card.name),
      price: (a, b) => (priceOf(b.card) || 0) - (priceOf(a.card) || 0),
      type: (a, b) => a.card.cmc - b.card.cmc || a.card.name.localeCompare(b.card.name),
    };
    return list.slice().sort(by[sortMode] || by.type);
  }

  function rowHTML(e) {
    const c = e.card;
    const name = c.printed_name || c.name;
    const p = priceOf(c);
    return `<li class="deck-row" data-key="${esc(keyOf(e))}">
      <div class="qty">
        <button class="mini-btn" data-act="dec" aria-label="Retirer un exemplaire">−</button>
        <span>${e.qty}</span>
        <button class="mini-btn" data-act="inc" aria-label="Ajouter un exemplaire">+</button>
      </div>
      <a class="r-name" href="#/card/${c.id}" data-preview="${esc(c.img_normal)}">${esc(name)}</a>
      <span class="r-cost">${mana((c.mana_cost || '').split(' // ')[0])}</span>
      ${OFFLINE ? `<span class="chip small r-set" title="${esc(c.set_name)}">${esc(String(c.set).toUpperCase())}</span>`
    : `<button class="chip small r-set" data-act="print" title="Changer d'impression : ${esc(c.set_name)}">${esc(String(c.set).toUpperCase())}</button>`}
      ${OFFLINE ? '' : `<span class="r-price">${p != null ? money(p * e.qty) : '—'}</span>`}
      <details class="menu r-menu">
        <summary class="mini-btn" aria-label="Plus d'actions">⋯</summary>
        <div class="menu-pop">
          ${BOARDS.filter(([b]) => b !== e.board).map(([b, l]) => `<button class="link-btn" data-act="move" data-to="${b}">Déplacer vers ${l}</button>`).join('')}
          <button class="link-btn" data-act="cover">Utiliser comme couverture</button>
          <button class="link-btn danger" data-act="del">Retirer du deck</button>
        </div>
      </details>
    </li>`;
  }

  function visualHTML(e) {
    const c = e.card;
    return `<div class="vis-card" data-key="${esc(keyOf(e))}">
      <a href="#/card/${c.id}"><img src="${esc(c.img_normal)}" alt="${esc(c.printed_name || c.name)}" loading="lazy" width="488" height="680"></a>
      <span class="vis-qty">${e.qty}</span>
      <div class="vis-actions"><button class="mini-btn" data-act="dec" aria-label="Retirer">−</button><button class="mini-btn" data-act="inc" aria-label="Ajouter">+</button></div>
    </div>`;
  }

  function renderBoards() {
    const el = $('#boards', main);
    const f = FORMATS[deck.format] || {};
    const html = BOARDS.map(([b, label]) => {
      const list = deck.cards.filter((e) => e.board === b);
      if (!list.length && !(b === 'commander' && f.commander) && b !== 'main') return '';
      const n = list.reduce((s, e) => s + e.qty, 0);
      let inner;
      if (!list.length) inner = `<p class="muted small empty-board">${b === 'commander' ? 'Ajoutez votre commandant ici (section « Commandant » dans le champ d\u2019ajout).' : 'Aucune carte. Utilisez le champ ci-dessus ou la recherche.'}</p>`;
      else if (sortMode === 'type') {
        const groups = new Map(TYPE_GROUPS.map((g) => [g, []]));
        list.forEach((e) => groups.get(primaryType(e.card.type_line)).push(e));
        inner = [...groups].filter(([, es]) => es.length).map(([g, es]) => `
          <div class="type-group"><h4>${g} <span class="muted">${es.reduce((s, e) => s + e.qty, 0)}</span></h4>
          ${viewMode === 'visual' ? `<div class="vis-grid">${sortEntries(es).map(visualHTML).join('')}</div>` : `<ul class="deck-list">${sortEntries(es).map(rowHTML).join('')}</ul>`}</div>`).join('');
      } else {
        inner = viewMode === 'visual' ? `<div class="vis-grid">${sortEntries(list).map(visualHTML).join('')}</div>` : `<ul class="deck-list">${sortEntries(list).map(rowHTML).join('')}</ul>`;
      }
      return `<section class="board" data-board="${b}"><h3>${label} <span class="count">${n}</span></h3>${inner}</section>`;
    }).join('');
    el.innerHTML = html;
  }

  $('#boards', main).addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const holder = btn.closest('[data-key]');
    const e = deck.cards.find((x) => keyOf(x) === holder.dataset.key);
    if (!e) return;
    const act = btn.dataset.act;
    if (act === 'inc') e.qty = Math.min(99, e.qty + 1);
    else if (act === 'dec') { e.qty -= 1; if (e.qty <= 0) deck.cards.splice(deck.cards.indexOf(e), 1); }
    else if (act === 'del') deck.cards.splice(deck.cards.indexOf(e), 1);
    else if (act === 'cover') { deck.coverId = e.id; toast('Couverture mise à jour'); }
    else if (act === 'move') {
      const to = btn.dataset.to;
      const existing = deck.cards.find((x) => x.id === e.id && x.board === to);
      if (existing) { existing.qty += e.qty; deck.cards.splice(deck.cards.indexOf(e), 1); }
      else e.board = to;
    } else if (act === 'print') { choosePrint(e); return; }
    persist();
  });

  // ------------------------------------------------ Changer d'impression
  async function choosePrint(entry) {
    const body = openModal(`Impressions de ${entry.card.printed_name || entry.card.name}`, loader(), { wide: true });
    try {
      const r = await api.search(`oracleid:${entry.card.oracle_id}`, { unique: 'prints', order: 'released', dir: 'desc', include_multilingual: prefs.get().lang ? 'true' : undefined });
      body.innerHTML = `<div id="print-picker"><p class="small muted">Touchez une impression pour la choisir.</p><div class="prints-grid">${r.data.map((c) => `
        <button class="print ${c.id === entry.id ? 'current' : ''}" data-pid="${c.id}">
          <img src="${esc(faceImg(c, 'normal'))}" alt="${esc(c.set_name)}" loading="lazy" width="488" height="680">
          <span class="print-meta"><b>${esc(String(c.set).toUpperCase())}</b> #${esc(c.collector_number)} · ${esc((c.released_at || '').slice(0, 4))}
          ${c.lang !== 'en' ? `<span class="badge lang">${esc(c.lang.toUpperCase())}</span>` : ''}
          <span>${c.prices?.eur ? money(c.prices.eur) : ''}</span></span></button>`).join('')}</div></div>`;
      $('#print-picker', body).addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-pid]');
        if (!b) return;
        const c = r.data.find((x) => x.id === b.dataset.pid);
        const snap = snapshot(c);
        const dup = deck.cards.find((x) => x !== entry && x.id === snap.id && x.board === entry.board);
        if (dup) { dup.qty += entry.qty; deck.cards.splice(deck.cards.indexOf(entry), 1); }
        else { if (deck.coverId === entry.id) deck.coverId = snap.id; entry.id = snap.id; entry.card = snap; }
        closeModal();
        persist();
      });
    } catch (e) { body.innerHTML = errorBox(e); }
  }

  // ------------------------------------------------ Résumé
  function renderSummary() {
    const s = deckStats(deck);
    const v = validateDeck(deck);
    const status = !v.checked ? '<span class="badge">Format libre</span>'
      : v.errors.length ? `<span class="badge bad">${v.errors.length} problème${v.errors.length > 1 ? 's' : ''}</span>`
        : '<span class="badge ok">Deck légal</span>';
    $('#deck-summary', main).innerHTML = `
      <span class="pips">${colorPips(deckColors(deck))}</span>
      <span><b>${s.main + s.commander}</b> cartes${s.side ? ` · ${s.side} en réserve` : ''}</span>
      ${OFFLINE ? '' : `<span>${money(s.eur)}${s.missingPrices ? ' <small class="muted">(prix partiel)</small>' : ''}</span>`}
      ${status}`;
  }

  // ------------------------------------------------ Panneau latéral : stats, validité, outils
  function renderSide() {
    const s = deckStats(deck);
    const v = validateDeck(deck);
    const maxCurve = Math.max(1, ...s.curve);
    const pipTotal = Object.values(s.pips).reduce((a, b) => a + b, 0) || 1;
    const typeEntries = TYPE_GROUPS.filter((t) => s.types[t]).map((t) => [t, s.types[t]]);
    const mainEntries = deck.cards.filter((e) => e.board === 'main');
    $('#deck-side', main).innerHTML = `
      <section class="panel">
        <h3>Validité</h3>
        ${!v.checked ? '<p class="muted small">Choisissez un format pour vérifier la construction du deck.</p>'
          : !v.errors.length && !v.warnings.length ? `<p class="ok-text">Le deck respecte les règles de construction ${esc(FORMATS[deck.format].label)}.</p>`
            : `<ul class="issues">${v.errors.map((x) => `<li class="err">${esc(x)}</li>`).join('')}${v.warnings.map((x) => `<li class="warn">${esc(x)}</li>`).join('')}</ul>`}
        <p class="small muted">${OFFLINE ? 'Légalités de la base de cartes de l\u2019application.' : 'Légalités Scryfall au moment de l\u2019ajout.'} <button class="link-btn" id="refresh">${OFFLINE ? 'Mettre à jour depuis la base de cartes' : 'Mettre à jour prix et légalités'}</button></p>
      </section>

      <section class="panel">
        <h3>Courbe de mana <small class="muted">moyenne ${s.avgMv.toFixed(2).replace('.', ',')}</small></h3>
        <div class="curve" role="img" aria-label="Courbe de mana : ${s.curve.map((n, i) => `${n} carte(s) à ${i}${i === 7 ? '+' : ''}`).join(', ')}">
          ${s.curve.map((n, i) => `<div class="bar"><span class="n">${n || ''}</span><span class="fill" style="height:${(n / maxCurve) * 100}%"></span><span class="lbl">${i === 7 ? '7+' : i}</span></div>`).join('')}
        </div>
        <p class="small muted">${s.nonLand} sorts, ${s.lands} terrains (deck principal et commandant).</p>
      </section>

      <section class="panel">
        <h3>Symboles de mana dans les coûts</h3>
        <ul class="pip-bars">
          ${Object.entries(s.pips).filter(([, n]) => n).map(([c, n]) => `<li><span>${colorPips([c])}</span><span class="track"><span class="fill c-${c}" style="width:${(n / pipTotal) * 100}%"></span></span><b>${n}</b></li>`).join('') || '<li class="muted small">Aucun symbole coloré.</li>'}
        </ul>
      </section>

      <section class="panel">
        <h3>Répartition par type</h3>
        <ul class="type-list">${typeEntries.map(([t, n]) => `<li><span>${t}</span><b>${n}</b></li>`).join('') || '<li class="muted small">Deck vide.</li>'}</ul>
        ${OFFLINE ? '' : `<p class="small"><b>Prix total</b> (hors « peut-être ») : ${money(s.eur)} · ${money(s.usd, 'usd')}</p>`}
      </section>

      <section class="panel">
        <h3>Probabilité de pioche</h3>
        <form id="proba" class="stack small">
          <label>Carte <select name="card">${mainEntries.map((e) => `<option value="${esc(keyOf(e))}">${esc(e.card.printed_name || e.card.name)} (${e.qty})</option>`).join('')}</select></label>
          <div class="row-2">
            <label>Cartes vues <input name="n" type="number" min="1" max="99" value="7" inputmode="numeric"></label>
            <label>Au moins <input name="k" type="number" min="1" max="4" value="1" inputmode="numeric"></label>
          </div>
          <p id="proba-out" class="proba-out"></p>
        </form>
      </section>

      <section class="panel">
        <h3>Outils</h3>
        <div class="tool-buttons">
          <button class="btn" id="hand">Main de départ</button>
          <button class="btn" id="export">Exporter</button>
          <button class="btn danger-outline" id="clear">Vider le deck</button>
        </div>
      </section>`;

    const side = $('#deck-side', main);
    const proba = $('#proba', side);
    const calc = () => {
      const e = deck.cards.find((x) => keyOf(x) === proba.card.value);
      const out = $('#proba-out', side);
      if (!e) { out.textContent = 'Ajoutez des cartes au deck principal.'; return; }
      const N = boardCount(deck, 'main');
      const n = Math.max(1, +proba.n.value || 7);
      const k = Math.max(1, +proba.k.value || 1);
      const p = pAtLeast(N, e.qty, n, k);
      out.innerHTML = `<b>${(p * 100).toFixed(1).replace('.', ',')} %</b> de voir au moins ${k} exemplaire${k > 1 ? 's' : ''} sur ${n} cartes (deck de ${N}).`;
    };
    proba.addEventListener('input', calc);
    calc();
    $('#hand', side).addEventListener('click', sampleHand);
    $('#export', side).addEventListener('click', exportModal);
    $('#clear', side).addEventListener('click', async () => {
      if (await confirmModal('Vider le deck', 'Retirer toutes les cartes de ce deck ?', 'Vider')) { deck.cards = []; persist(); }
    });
    $('#refresh', side).addEventListener('click', async (ev) => {
      ev.target.disabled = true;
      try { await refreshDeckCards(deck, (m) => { ev.target.textContent = `Mise à jour ${m}`; }); persist(); toast(OFFLINE ? 'Deck mis à jour' : 'Prix et légalités mis à jour'); }
      catch (err) { toast(err.message, 'warn'); ev.target.disabled = false; }
    });
  }

  // ------------------------------------------------ Main de départ
  function sampleHand() {
    const library = shuffle(deck.cards.filter((e) => e.board === 'main').flatMap((e) => Array(e.qty).fill(e.card)));
    if (library.length < 7) { toast('Il faut au moins 7 cartes dans le deck principal.', 'warn'); return; }
    let lib = library;
    let drawn = 7;
    let mull = 0;
    const body = openModal('Main de départ', '', { wide: true });
    const draw = () => {
      body.innerHTML = `
        <p class="small muted">${mull ? `Mulligan n°${mull} (règle de Londres) : piochez 7 cartes puis placez-en ${mull} au-dessous de votre bibliothèque.` : 'Main de 7 cartes.'} Bibliothèque restante : ${lib.length - drawn}.</p>
        <div class="hand">${lib.slice(0, drawn).map((c, i) => `<img src="${esc(c.img_normal)}" alt="${esc(c.printed_name || c.name)}" class="${i >= 7 ? 'drawn' : ''}" width="488" height="680">`).join('')}</div>
        <div class="actions">
          <button class="btn" id="h-new">Nouvelle main</button>
          <button class="btn" id="h-mull">Mulligan</button>
          <button class="btn primary" id="h-draw" ${drawn >= lib.length ? 'disabled' : ''}>Piocher une carte</button>
        </div>`;
      $('#h-new', body).onclick = () => { lib = shuffle(library); drawn = 7; mull = 0; draw(); };
      $('#h-mull', body).onclick = () => { lib = shuffle(library); drawn = 7; mull = Math.min(6, mull + 1); draw(); };
      $('#h-draw', body).onclick = () => { drawn += 1; draw(); };
    };
    draw();
  }

  // ------------------------------------------------ Export
  function exportModal() {
    const body = openModal('Exporter le deck', `
      <div class="stack">
        <label>Format
          <select id="ex-style">
            <option value="arena">Arena / Moxfield (avec édition)</option>
            <option value="plain">MTGO / liste simple</option>
            <option value="fr">Liste lisible (noms imprimés)</option>
            <option value="json">JSON (sauvegarde complète)</option>
          </select>
        </label>
        <textarea id="ex-text" rows="14" readonly></textarea>
        <div class="actions"><button class="btn" id="ex-copy">Copier</button><button class="btn primary" id="ex-dl">Télécharger</button></div>
      </div>`, { wide: true });
    const sel = $('#ex-style', body);
    const ta = $('#ex-text', body);
    const upd = () => { ta.value = exportDeck(deck, sel.value); };
    sel.addEventListener('change', upd);
    upd();
    $('#ex-copy', body).addEventListener('click', () => copyText(ta.value));
    $('#ex-dl', body).addEventListener('click', () => download(`${slug(deck.name)}.${sel.value === 'json' ? 'json' : 'txt'}`, ta.value, sel.value === 'json' ? 'application/json' : 'text/plain'));
  }

  renderSummary();
  renderBoards();
  renderSide();

  // Application : rattache les cartes du deck à la base locale (decks importés du site, mise à jour des données)
  if (OFFLINE && deck.cards.length) {
    const before = JSON.stringify(deck.cards.map((e) => e.id));
    refreshDeckCards(deck).then(() => {
      if (ctx.alive() && JSON.stringify(deck.cards.map((e) => e.id)) !== before) persist();
    }).catch(() => {});
  }
}

