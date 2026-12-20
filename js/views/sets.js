import { getSets } from '../api.js';
import { esc, loader, errorBox, debounce, $, $$ } from '../ui.js';

const SET_TYPES = {
  expansion: 'Extension', core: 'Édition de base', masters: 'Masters', draft_innovation: 'Draft spécial',
  commander: 'Commander', funny: 'Humoristique', starter: 'Initiation', box: 'Coffret', promo: 'Promo',
  token: 'Jetons', memorabilia: 'Objets de collection', masterpiece: 'Masterpiece', alchemy: 'Alchemy',
  arsenal: 'Arsenal', from_the_vault: 'From the Vault', spellbook: 'Spellbook', premium_deck: 'Premium Deck',
  duel_deck: 'Duel Deck', planechase: 'Planechase', archenemy: 'Archenemy', vanguard: 'Vanguard',
  treasure_chest: 'Treasure Chest', minigame: 'Mini-jeu', eternal: 'Eternal',
};

export async function setsView(main, _args, ctx) {
  main.innerHTML = `
    <div class="page-head"><h1>Éditions</h1></div>
    <div class="toolbar sets-toolbar">
      <input type="search" id="set-q" placeholder="Filtrer par nom ou code…" aria-label="Filtrer les éditions">
      <select id="set-type" aria-label="Type d'édition">
        <option value="main">Extensions et éditions de base</option>
        <option value="">Tous les types</option>
        ${Object.entries(SET_TYPES).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}
      </select>
      <label class="check"><input type="checkbox" id="set-digital"> Inclure le numérique</label>
    </div>
    <div id="sets">${loader('Chargement des éditions…')}</div>`;

  let sets;
  try { sets = await getSets(); }
  catch (e) { if (ctx.alive()) $('#sets', main).innerHTML = errorBox(e); return; }
  if (!ctx.alive()) return;

  const render = () => {
    const q = $('#set-q', main).value.trim().toLowerCase();
    const type = $('#set-type', main).value;
    const digital = $('#set-digital', main).checked;
    const list = sets.filter((s) => (digital || !s.digital)
      && (type === 'main' ? ['expansion', 'core'].includes(s.type) : !type || s.type === type)
      && (!q || s.name.toLowerCase().includes(q) || s.code.includes(q)));
    const byYear = new Map();
    for (const s of list) {
      const y = s.released.slice(0, 4) || '—';
      if (!byYear.has(y)) byYear.set(y, []);
      byYear.get(y).push(s);
    }
    $('#sets', main).innerHTML = list.length ? [...byYear].map(([y, ss]) => `
      <section class="year"><h2>${esc(y)}</h2>
        <ul class="set-list">${ss.map((s) => `<li><a href="#/search?q=${encodeURIComponent('e:' + s.code)}&unique=prints&order=set&dir=asc&lang=">
          <img src="${esc(s.icon)}" alt="" width="28" height="28" loading="lazy">
          <span class="set-name">${esc(s.name)}<small>${esc(s.code.toUpperCase())} · ${esc(SET_TYPES[s.type] || s.type)} · ${s.count} cartes</small></span>
          <time>${esc(s.released)}</time></a></li>`).join('')}</ul>
      </section>`).join('') : '<p class="muted">Aucune édition.</p>';
  };
  $('#set-q', main).addEventListener('input', debounce(render, 150));
  $$('#set-type, #set-digital', main).forEach((el) => el.addEventListener('change', render));
  render();
}
