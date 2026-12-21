import { api } from '../api.js';
import { esc, colorPips, toast, $ } from '../ui.js';
import { listDecks, recentCards } from '../store.js';
import { deckColors, boardCount, FORMATS } from '../logic.js';
import { OFFLINE } from '../config.js';

// Exemples de recherche : [catégorie, libellé, requête application, requête site (si différente), tri]
// Le site cherche dans le texte anglais ; l'application aussi dans le texte français.
const EXAMPLES = [
  ['kw', 'Vol', 'Vol'], ['kw', 'Contact mortel', 'Contact mortel'], ['kw', 'Lien de vie', 'Lien de vie'],
  ['kw', 'Piétinement', 'Piétinement'], ['kw', 'Célérité', 'Célérité'], ['kw', 'Défense talismanique', 'Défense talismanique'],
  ['kw', 'Indestructible', 'Indestructible'], ['kw', 'Menace', 'Menace'], ['kw', 'Initiative', 'Initiative'],
  ['kw', 'Double initiative', 'Double initiative'], ['kw', 'Vigilance', 'Vigilance'], ['kw', 'Flash', 'Flash'],
  ['kw', 'Garde', 'Garde'], ['kw', 'Portée', 'Portée'], ['kw', 'Prouesse', 'Prouesse'], ['kw', 'Cascade', 'Cascade'],
  ['kw', 'Déluge', 'Déluge'], ['kw', 'Infection', 'Infection'], ['kw', 'Toxique', 'Toxique'], ['kw', 'Persistance', 'Persistance'],
  ['kw', 'Flashback', 'Flashback'], ['kw', 'Recyclage', 'Recyclage'], ['kw', 'Convocation', 'Convocation'], ['kw', 'Ninjutsu', 'Ninjutsu'],
  ['kw', 'Équipage', 'Équipage'], ['kw', 'Mutation', 'Mutation'], ['kw', 'Accostage', 'Accostage'], ['kw', 'Regard', 'Regard'],
  ['txt', 'exilez toutes les créatures', 'exilez toutes les créatures', 'o:"exile all creatures"'],
  ['txt', 'détruisez toutes les créatures', 'détruisez toutes les créatures', 'o:"destroy all creatures"'],
  ['txt', 'piochez une carte', 'piochez une carte', 'o:"draw a card"'],
  ['txt', 'contrecarrez le sort ciblé', 'contrecarrez le sort ciblé', 'o:"counter target spell"'],
  ['txt', 'jeton Trésor', 'jeton Trésor', 'o:"treasure token"'],
  ['txt', 'chaque adversaire perd', 'chaque adversaire perd', 'o:"each opponent loses"'],
  ['txt', 'cherchez dans votre bibliothèque', 'cherchez dans votre bibliothèque', 'o:"search your library"'],
  ['txt', 'gagnez le contrôle', 'gagnez le contrôle', 'o:"gain control of"'],
  ['txt', 'tour supplémentaire', 'tour supplémentaire', 'o:"extra turn"'],
  ['txt', 'copiez le sort', 'copiez sort', 'o:"copy target"'],
  ['txt', 'mana de n\u2019importe quelle couleur', 'mana de n\u2019importe quelle couleur', 'o:"mana of any color"'],
  ['txt', 'marqueur +1/+1', 'marqueur +1/+1', 'o:"+1/+1 counter"'],
  ['txt', 'sacrifiez une créature', 'sacrifiez une créature', 'o:"sacrifice a creature"'],
  ['txt', 'ne peut pas être contrecarré', 'ne peut pas être contrecarré', 'o:"can\'t be countered"'],
  ['txt', 'vous gagnez la partie', 'vous gagnez la partie', 'o:"you win the game"'],
  ['txt', 'depuis votre cimetière', 'depuis votre cimetière', 'o:"from your graveyard"'],
  ['type', 'Dragons', 't:dragon', null, 'edhrec'], ['type', 'Anges', 't:angel', null, 'edhrec'],
  ['type', 'Elfes', 't:elf', null, 'edhrec'], ['type', 'Gobelins', 't:goblin', null, 'edhrec'],
  ['type', 'Vampires', 't:vampire', null, 'edhrec'], ['type', 'Zombies', 't:zombie', null, 'edhrec'],
  ['type', 'Dinosaures', 't:dinosaur', null, 'edhrec'], ['type', 'Chats', 't:cat', null, 'edhrec'],
  ['type', 'Planeswalkers', 't:planeswalker', null, 'edhrec'], ['type', 'Équipements', 't:equipment', null, 'edhrec'],
  ['type', 'Véhicules', 't:vehicle', null, 'edhrec'], ['type', 'Sagas', 't:saga', null, 'edhrec'],
  ['type', 'Terrains légendaires', 't:legendary t:land', null, 'name'],
  ['filtre', 'Commandants populaires', 'is:commander', null, 'edhrec'],
  ['filtre', 'Créatures à 1 mana', 't:creature mv=1', null, 'edhrec'],
  ['filtre', 'Sorts à 8 manas et plus', 'mv>=8', null, 'cmc'],
  ['filtre', 'Cinq couleurs', 'c=wubrg', null, 'edhrec'],
  ['filtre', 'Artefacts incolores', 't:artifact c:c', null, 'edhrec'],
  ['filtre', 'Rouge et vert', 'c=rg', null, 'edhrec'],
  ['filtre', 'Grosses créatures', 't:creature pow>=8', null, 'power'],
  ['filtre', 'Bannies en Modern', 'banned:modern', null, 'name'],
  ['filtre', 'Pauper', 'f:pauper', null, 'edhrec'],
  ['filtre', 'Cartes de 1993', 'year=1993', null, 'name'],
  ['filtre', 'Mythiques blanches', 'r:mythic c:w', null, 'edhrec'],
  ['filtre', 'Contresorts à 2 manas', 'o:"counter target spell" mv=2', null, 'name'],
];
const CAT_LABEL = { kw: 'Mot-clé', txt: 'Texte', type: 'Type', filtre: 'Filtre' };

function exampleHref([, , offlineQ, onlineQ, order]) {
  const q = OFFLINE ? offlineQ : (onlineQ || offlineQ);
  return `#/search?q=${encodeURIComponent(q)}${order ? `&order=${order}` : ''}`;
}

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
      <div class="examples" role="region" aria-label="Exemples de recherche" tabindex="0">
        <button class="chip accent" id="random-card">Carte au hasard</button>
        ${EXAMPLES.map((e) => `<a class="chip ex-${e[0]}" href="${exampleHref(e)}" title="${CAT_LABEL[e[0]]}"><span class="ex-cat">${CAT_LABEL[e[0]]}</span>${esc(e[1])}</a>`).join('')}
      </div>
      <p class="small muted examples-hint">Faites défiler les exemples vers la droite.</p>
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

