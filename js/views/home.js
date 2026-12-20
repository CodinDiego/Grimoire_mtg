import { api } from '../api.js';
import { esc, colorPips, toast, $ } from '../ui.js';
import { listDecks, recentCards } from '../store.js';
import { deckColors, boardCount, FORMATS } from '../logic.js';
import { OFFLINE } from '../config.js';

const QUICK_OFFLINE = [
  ['Contact mortel', 'Contact mortel', 'relevance'],
  ['« exilez toutes les créatures »', 'exilez toutes les créatures', 'relevance'],
  ['Commandants populaires', 'is:commander', 'edhrec'],
  ['Dragons rouges', 't:dragon c:r', 'cmc'],
  ['Contresorts à 2 manas', 'o:"counter target spell" mv=2', 'name'],
  ['Vol et lien de vie', 'kw:flying kw:lifelink', 'edhrec'],
];
const QUICK_ONLINE = [
  ['Commandants populaires', 'is:commander', 'edhrec'],
  ['Cartes en français', 'lang:fr', 'released'],
  ['Terrains doubles', 'is:dual', 'name'],
  ['Dragons rouges', 't:dragon c:r', 'cmc'],
  ['Contresorts à 2 manas', 'o:"counter target spell" mv=2', 'name'],
  ['Cartes full art', 'is:full', 'released'],
];
const QUICK = OFFLINE ? QUICK_OFFLINE : QUICK_ONLINE;

export async function homeView(main) {
  const decks = listDecks().slice(0, 4);
  const recent = recentCards().slice(0, 12);
  main.innerHTML = `
    <section class="hero">
      <h1>Votre grimoire de cartes Magic</h1>
      <p class="lead">Cherchez dans toutes les cartes, en français ou dans une autre langue, comparez leurs illustrations, lisez les règles qui les concernent et construisez vos decks.</p>
      <form class="hero-search" id="hero-search" role="search">
        <input type="search" name="q" placeholder="${OFFLINE ? 'Nom, mot-clé (Contact mortel) ou texte (exilez toutes les créatures)…' : 'Nom de carte, mot-clé, ou syntaxe Scryfall (o:draw t:elf)…'}" aria-label="Recherche" enterkeyhint="search">
        <button class="btn primary">Rechercher</button>
      </form>
      <div class="chips">
        ${QUICK.map(([l, q, o]) => `<a class="chip" href="#/search?q=${encodeURIComponent(q)}&order=${o}">${esc(l)}</a>`).join('')}
        <button class="chip accent" id="random-card">Carte au hasard</button>
      </div>
    </section>

    <section class="home-grid">
      <div class="panel">
        <div class="panel-head"><h2>Vos decks</h2><a href="#/decks" class="link">Tout voir</a></div>
        ${decks.length ? `<ul class="deck-mini">${decks.map((d) => `
          <li><a href="#/deck/${d.id}">
            <span class="name">${esc(d.name)}</span>
            <span class="meta">${colorPips(deckColors(d))} ${esc(FORMATS[d.format]?.label || d.format)} · ${boardCount(d, 'main') + boardCount(d, 'commander')} cartes</span>
          </a></li>`).join('')}</ul>`
        : `<p class="muted">Aucun deck pour l'instant.</p><a class="btn" href="#/decks">Créer un deck</a>`}
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Comment ça marche</h2></div>
        <ul class="how">
          <li><strong>Recherche ${OFFLINE ? 'en français et en anglais' : 'multilingue'}</strong> : tapez « Foudre » ou « Lightning Bolt », un mot-clé (« Contact mortel ») ou une phrase${OFFLINE ? ' (« exilez toutes les créatures »)' : ''}.</li>
          ${OFFLINE ? '<li><strong>Hors ligne</strong> : toutes les cartes, leurs textes et leurs règles sont dans l\u2019application.</li>' : '<li><strong>Illustrations</strong> : chaque fiche liste toutes les impressions et les traductions.</li>'}
          <li><strong>Règles</strong> : décisions officielles (rulings) et mots-clés expliqués en français.</li>
          <li><strong>Decks</strong> : import/export Arena ou MTGO, courbe de mana, légalité, main de départ.</li>
        </ul>
      </div>
    </section>

    ${recent.length ? `<section class="panel">
      <div class="panel-head"><h2>Consultées récemment</h2></div>
      <div class="strip">${recent.map((c) => `<a href="#/card/${c.id}" title="${esc(c.printed_name || c.name)}"><img src="${esc(c.img_small)}" alt="${esc(c.printed_name || c.name)}" loading="lazy" width="146" height="204"></a>`).join('')}</div>
    </section>` : ''}`;

  $('#hero-search', main).addEventListener('submit', (e) => {
    e.preventDefault();
    const q = e.target.q.value.trim();
    if (q) location.hash = '#/search?q=' + encodeURIComponent(q);
  });
  $('#random-card', main).addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const c = await api.random('-is:digital');
      location.hash = '#/card/' + c.id;
    } catch (err) { toast(err.message, 'warn'); e.target.disabled = false; }
  });
}

