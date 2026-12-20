import { searchWithFallback, api, getSets } from '../api.js';
import { esc, loader, errorBox, symUrl, $, $$ } from '../ui.js';
import { OFFLINE } from '../config.js';
import { detectKeyword } from '../local-search.js';
import { buildQuery, LANGS, ORDERS, DIRS, UNIQUES, RARITIES, CARD_TYPES, COLORS, COLOR_MODES, LEGALITY_FORMATS } from '../logic.js';
import { renderCards, bindCardActions } from '../components.js';
import { prefs } from '../store.js';

const FIELDS = ['q', 'colors', 'cmode', 'cid', 'ctype', 'type', 'text', 'mvmin', 'mvmax', 'rarity', 'set', 'format',
  'powmin', 'toumin', 'eurmax', 'artist', 'lang', 'unique', 'order', 'dir', 'view'];
const DEFAULTS = { cmode: '>=', unique: 'cards', order: OFFLINE ? 'relevance' : 'name', dir: 'auto' };
const ORDER_LIST = OFFLINE
  ? [['relevance', 'Pertinence'], ...ORDERS.filter(([k]) => !['eur', 'usd', 'tix', 'penny'].includes(k))]
  : ORDERS;
const QUERY_HINT = OFFLINE
  ? 'Nom, mot-clé (Contact mortel) ou texte (exilez toutes les créatures)'
  : 'Nom (toute langue), mot-clé ou syntaxe Scryfall';

const opt = (list, value) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('');

function readParams(qs) {
  const sp = new URLSearchParams(qs);
  const p = { ...DEFAULTS };
  for (const f of FIELDS) if (sp.has(f)) p[f] = sp.get(f);
  if (!sp.has('lang')) p.lang = prefs.get().lang;
  return p;
}

function toHash(p) {
  const sp = new URLSearchParams();
  for (const f of FIELDS) {
    const v = p[f];
    if (v !== undefined && v !== null && v !== '' && v !== DEFAULTS[f]) sp.set(f, v);
  }
  if (!sp.has('lang') && p.lang === '') sp.set('lang', '');
  return '#/search?' + sp.toString();
}

const activeFilterCount = (p) => ['colors', 'ctype', 'type', 'text', 'mvmin', 'mvmax', 'rarity', 'set', 'format', 'powmin', 'toumin', 'eurmax', 'artist', 'lang']
  .filter((k) => p[k]).length;

export async function searchView(main, { qs }, ctx) {
  const p = readParams(qs);
  const view = p.view || prefs.get().view || 'grid';
  const colors = new Set((p.colors || '').split(''));
  const rarities = new Set((p.rarity || '').split(',').filter(Boolean));
  const nFilters = activeFilterCount(p);

  main.innerHTML = `
  <div class="search-layout ${prefs.get().filtersOpen ? 'filters-open' : ''}">
    <form class="filters" id="filters" aria-label="Filtres de recherche">
      <div class="filters-head">
        <h2>Filtres</h2>
        <button type="button" class="icon-btn" data-toggle-filters aria-label="Fermer les filtres">✕</button>
      </div>
      <label>Recherche libre
        <input name="q" value="${esc(p.q || '')}" placeholder="${esc(QUERY_HINT)}" enterkeyhint="search">
      </label>
      ${OFFLINE ? '' : `<label>Langue des cartes
        <select name="lang">${opt(LANGS.map((l) => [l.code, l.label]), p.lang || '')}</select>
      </label>`}

      <fieldset><legend>Couleurs</legend>
        <div class="color-picks">
          ${COLORS.map(([c, l]) => `<label class="pick" title="${l}"><input type="checkbox" name="color" value="${c}" ${colors.has(c) ? 'checked' : ''}>
            <img class="ms" src="${symUrl(c.toUpperCase())}" alt="${l}"></label>`).join('')}
        </div>
        <select name="cmode" aria-label="Mode de comparaison des couleurs">${opt(COLOR_MODES, p.cmode)}</select>
        <label class="check"><input type="checkbox" name="cid" value="1" ${p.cid === '1' ? 'checked' : ''}> Identité couleur (Commander)</label>
      </fieldset>

      <label>Type
        <select name="ctype">${opt(CARD_TYPES, p.ctype || '')}</select>
      </label>
      <label>Sous-type ou autre type <small>(en anglais, « -elf » pour exclure)</small>
        <input name="type" value="${esc(p.type || '')}" placeholder="dragon, equipment…">
      </label>
      <label>Texte de règles <small>${OFFLINE ? '(français ou anglais)' : '(Oracle, en anglais)'}</small>
        <input name="text" value="${esc(p.text || '')}" placeholder="draw a card">
      </label>

      <fieldset><legend>Valeur de mana</legend>
        <div class="row-2">
          <input name="mvmin" type="number" min="0" max="20" inputmode="numeric" value="${esc(p.mvmin || '')}" placeholder="min" aria-label="Valeur de mana minimale">
          <input name="mvmax" type="number" min="0" max="20" inputmode="numeric" value="${esc(p.mvmax || '')}" placeholder="max" aria-label="Valeur de mana maximale">
        </div>
      </fieldset>
      <fieldset><legend>Force / endurance minimales</legend>
        <div class="row-2">
          <input name="powmin" type="number" min="0" max="20" inputmode="numeric" value="${esc(p.powmin || '')}" placeholder="force" aria-label="Force minimale">
          <input name="toumin" type="number" min="0" max="20" inputmode="numeric" value="${esc(p.toumin || '')}" placeholder="endurance" aria-label="Endurance minimale">
        </div>
      </fieldset>

      <fieldset><legend>Rareté</legend>
        <div class="checks">${RARITIES.map(([r, l]) => `<label class="check"><input type="checkbox" name="rarity" value="${r}" ${rarities.has(r) ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      </fieldset>

      <label>Édition <small>(code ou nom)</small>
        <input name="set" value="${esc(p.set || '')}" list="set-list" placeholder="ex. dsk, mh3" autocomplete="off">
        <datalist id="set-list"></datalist>
      </label>
      <label>Légale en
        <select name="format"><option value="">Peu importe</option>${opt(LEGALITY_FORMATS, p.format || '')}</select>
      </label>
      ${OFFLINE ? '' : `<label>Prix maximum (€)
        <input name="eurmax" type="number" min="0" step="0.5" inputmode="decimal" value="${esc(p.eurmax || '')}">
      </label>`}
      <label>Artiste
        <input name="artist" value="${esc(p.artist || '')}" placeholder="Rebecca Guay">
      </label>

      <input type="hidden" name="order" value="${esc(p.order)}">
      <input type="hidden" name="dir" value="${esc(p.dir)}">
      <input type="hidden" name="unique" value="${esc(p.unique)}">
      <input type="hidden" name="view" value="${esc(view)}">

      <div class="filters-actions">
        <a class="btn" href="#/search">Réinitialiser</a>
        <button class="btn primary">Appliquer</button>
      </div>
      <p class="small muted">Syntaxe avancée : <a href="#/rules#syntaxe">aide</a>${OFFLINE ? '' : ' · <a href="https://scryfall.com/docs/syntax" target="_blank" rel="noopener">guide Scryfall</a>'}</p>
    </form>
    <div class="filters-backdrop" data-toggle-filters></div>

    <section class="results">
      <div class="toolbar">
        <button type="button" class="btn filter-btn" data-toggle-filters>
          Filtres${nFilters ? ` <span class="count">${nFilters}</span>` : ''}
        </button>
        <label class="tb-field">Trier par <select data-param="order">${opt(ORDER_LIST, p.order)}</select></label>
        <label class="tb-field">Sens <select data-param="dir">${opt(DIRS, p.dir)}</select></label>
        ${OFFLINE ? '' : `<label class="tb-field">Afficher <select data-param="unique">${opt(UNIQUES, p.unique)}</select></label>`}
        <div class="seg" role="group" aria-label="Mode d'affichage">
          ${[['grid', 'Images'], ['list', 'Liste'], ['text', 'Texte']].map(([v, l]) => `<button type="button" data-view="${v}" aria-pressed="${v === view}">${l}</button>`).join('')}
        </div>
      </div>
      <p class="query-line" id="query-line"></p>
      <div id="results"></div>
      <div class="more" id="more"></div>
    </section>
  </div>`;

  const form = $('#filters', main);
  const layout = $('.search-layout', main);

  const submit = (patch = {}) => {
    const fd = new FormData(form);
    const np = {};
    for (const f of FIELDS) if (fd.has(f)) np[f] = fd.get(f);
    np.colors = fd.getAll('color').join('');
    np.rarity = fd.getAll('rarity').join(',');
    np.cid = fd.get('cid') || '';
    Object.assign(np, patch);
    prefs.set({ lang: np.lang || '' });
    location.hash = toHash(np);
  };

  form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  $$('[data-param]', main).forEach((s) => s.addEventListener('change', () => submit({ [s.dataset.param]: s.value })));
  $$('[data-view]', main).forEach((b) => b.addEventListener('click', () => { prefs.set({ view: b.dataset.view }); submit({ view: b.dataset.view }); }));
  $$('[data-toggle-filters]', main).forEach((b) => b.addEventListener('click', () => {
    const open = !layout.classList.contains('filters-open');
    const mobile = matchMedia('(max-width: 900px)').matches;
    layout.classList.toggle('filters-open', open);
    document.body.classList.toggle('no-scroll', open && mobile);
    if (!mobile) prefs.set({ filtersOpen: open });
  }));
  if (layout.classList.contains('filters-open') && matchMedia('(max-width: 900px)').matches) {
    layout.classList.remove('filters-open'); // sur téléphone, le tiroir s'ouvre à la demande
  }

  getSets().then((sets) => {
    if (!ctx.alive()) return;
    $('#set-list', main).innerHTML = sets.filter((s) => !s.digital && s.type !== 'token' && s.type !== 'memorabilia')
      .map((s) => `<option value="${esc(s.code)}">${esc(s.name)}</option>`).join('');
  }).catch(() => {});

  // Un nom de mot-clé seul (« Deathtouch », « Contact mortel ») liste les cartes qui ont ce mot-clé.
  // Hors ligne, le moteur local s'en charge lui-même.
  const kwHit = !OFFLINE ? detectKeyword(p.q || '') : null;
  const query = buildQuery(kwHit ? { ...p, q: `(keyword:"${kwHit.en}" or o:"${kwHit.en}")` } : p);
  const resultsEl = $('#results', main);
  const moreEl = $('#more', main);
  const qLine = $('#query-line', main);

  if (!query.trim()) {
    resultsEl.innerHTML = `<div class="notice"><p>Tapez un nom de carte, un mot-clé ou un bout de texte, ou utilisez les filtres.</p>
      <p class="small muted">Exemples : <a href="#/search?q=Foudre">Foudre</a>, <a href="#/search?q=Contact%20mortel">Contact mortel</a>, <a href="#/search?q=${encodeURIComponent(OFFLINE ? 'exilez toutes les créatures' : 'o:"exile all creatures"')}">${OFFLINE ? 'exilez toutes les créatures' : 'exile all creatures'}</a>, <a href="#/search?q=t%3Aangel%20c%3Aw&order=edhrec">anges blancs</a>.</p></div>`;
    return;
  }

  resultsEl.innerHTML = loader('Recherche en cours…');
  const index = new Map();
  bindCardActions(resultsEl, index);

  const opts = { order: p.order, dir: p.dir, unique: p.unique };
  if (p.lang && p.lang !== 'en') opts.include_multilingual = 'true';

  const show = (list, append) => {
    list.data.forEach((c) => index.set(c.id, c));
    renderCards(resultsEl, list.data, view, append);
    moreEl.innerHTML = list.has_more ? '<button class="btn" id="load-more">Afficher plus de cartes</button>' : '';
    if (list.has_more) {
      $('#load-more', moreEl).addEventListener('click', async (e) => {
        e.target.disabled = true;
        e.target.textContent = 'Chargement…';
        try {
          const next = await api.page(list.next_page);
          if (ctx.alive()) show(next, true);
        } catch (err) { moreEl.innerHTML = errorBox(err); }
      });
    }
  };

  try {
    const { data, fallback } = await searchWithFallback(query, opts);
    if (!ctx.alive()) return;
    const warn = (data.warnings || []).map((w) => `<span class="warn-text">${esc(w)}</span>`).join(' ');
    const kw = data.keyword || kwHit;
    qLine.innerHTML = `<strong>${data.total_cards.toLocaleString('fr-FR')}</strong> résultat${data.total_cards > 1 ? 's' : ''}
      ${fallback ? ' <span class="badge">toutes langues</span>' : ''}
      ${kw ? ` <span class="badge ok">Mot-clé : ${esc(kw.fr || kw.en)}${kw.fr && kw.fr !== kw.en ? ` (${esc(kw.en)})` : ''}</span>` : ''}
      ${OFFLINE ? '' : `<code>${esc(query)}${fallback ? ' lang:any' : ''}</code>`} ${warn}`;
    show(data, false);
  } catch (e) {
    if (!ctx.alive()) return;
    qLine.innerHTML = `<code>${esc(query)}</code>`;
    resultsEl.innerHTML = e.status === 404
      ? `<div class="notice"><p>Aucune carte ne correspond.</p><p class="small muted">${esc(e.message)}</p></div>`
      : errorBox(e);
  }
}
