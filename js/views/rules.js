import { esc, mana, debounce, $ } from '../ui.js';
import { GLOSSARY } from '../glossary.js';

const PLURAL = { ability: 'Capacités mot-clé', action: 'Actions mot-clé', word: 'Mots de capacité' };
import { FORMATS } from '../logic.js';
import { OFFLINE } from '../config.js';
import { getCR } from '../local.js';

const SYNTAX_ALL = [
  ['Foudre', 'Nom de carte (toute langue si aucun résultat en anglais)'],
  ['Contact mortel', 'Mot-clé seul (français ou anglais) : toutes les cartes qui l\u2019ont ou le donnent'],
  ['!"Lightning Bolt"', 'Nom exact'],
  ['c:rg', 'Couleurs : rouge et vert au moins (c=rg exactement, c<=rg au plus)'],
  ['id:wub', 'Identité couleur (Commander)'],
  ['t:creature t:elf', 'Types et sous-types (en anglais)'],
  ['o:"draw a card"', 'Texte de règles Oracle'],
  ['mv=3  mv>=5', 'Valeur de mana'],
  ['pow>=4  tou<3', 'Force et endurance'],
  ['r:mythic', 'Rareté (common, uncommon, rare, mythic)'],
  ['e:mh3', 'Édition (code)'],
  ['f:modern  banned:legacy', 'Légale dans un format, ou bannie'],
  ['keyword:flying', 'Possède un mot-clé'],
  ['a:"Rebecca Guay"', 'Artiste'],
  ['lang:fr  lang:any', 'Langue des impressions', 'online'],
  ['eur<1  usd>=20', 'Prix', 'online'],
  ['year=2024  date>=2020-01-01', 'Date de sortie'],
  ['is:commander  is:fetchland  is:dual', 'Catégories prédéfinies', 'online'],
  ['is:commander', 'Peut être commandant', 'offline'],
  ['exilez toutes les créatures', 'Tous ces mots dans le nom ou le texte (français ou anglais)', 'offline'],
  ['"exilez toutes les créatures"', 'Cette expression exacte', 'offline'],
  ['-t:creature', 'Négation (tout sauf…)'],
  ['t:goblin or t:dwarf', 'Alternative ; parenthèses pour grouper'],
];
const SYNTAX = SYNTAX_ALL.filter(([, , only]) => !only || only === (OFFLINE ? 'offline' : 'online'));

export function rulesView(main, { params: [anchor] }) {
  const formats = Object.entries(FORMATS).filter(([, f]) => f.check !== false);
  main.innerHTML = `
    <div class="page-head"><h1>Règles</h1></div>
    <div class="rules-layout">
      <nav class="toc" aria-label="Sommaire">
        <a href="#/rules#glossaire">Glossaire des mots-clés</a>
        <a href="#/rules#tour">Déroulement d'un tour</a>
        <a href="#/rules#pile">La pile et la priorité</a>
        <a href="#/rules#formats">Construction par format</a>
        <a href="#/rules#syntaxe">Syntaxe de recherche</a>
      </nav>
      <div class="rules-content">
        <div class="notice">
          <p>Les explications ci-dessous sont des résumés en français. En cas de doute, la référence reste le texte officiel :</p>
          <p>${OFFLINE ? '<a class="chip accent" href="#/cr">Règles complètes officielles (anglais), dans l\u2019application</a>' : '<a class="chip" href="https://magic.wizards.com/en/rules" target="_blank" rel="noopener">Règles complètes (Wizards of the Coast) ↗</a>'}
             ${OFFLINE ? '' : '<a class="chip" href="https://scryfall.com/docs/syntax" target="_blank" rel="noopener">Syntaxe Scryfall ↗</a>'}</p>
          <p class="small muted">Sur chaque fiche de carte, la section « Règles et précisions officielles » affiche les décisions publiées pour cette carte.</p>
        </div>

        <section id="glossaire" class="block">
          <h2>Glossaire des mots-clés</h2>
          <input type="search" id="kw-filter" placeholder="Filtrer (français ou anglais)…" aria-label="Filtrer le glossaire">
          <div id="kw-list"></div>
        </section>

        <section id="tour" class="block">
          <h2>Déroulement d'un tour</h2>
          <ol class="phases">
            <li><b>Phase de début</b> : étape de dégagement (vous dégagez vos permanents), étape d'entretien, étape de pioche. En partie à deux, le joueur qui commence ne pioche pas lors de son premier tour.</li>
            <li><b>Première phase principale</b> : vous pouvez jouer un terrain (un seul par tour) et lancer créatures, rituels, artefacts, enchantements, planeswalkers et batailles.</li>
            <li><b>Phase de combat</b> : début du combat, déclaration des attaquants, déclaration des bloqueurs, blessures de combat (avec une étape supplémentaire si une créature a l'initiative ou la double initiative), fin du combat.</li>
            <li><b>Seconde phase principale</b> : mêmes possibilités que la première.</li>
            <li><b>Phase de fin</b> : étape de fin, puis étape de nettoyage : le joueur actif se défausse jusqu'à sept cartes en main, les blessures sont retirées et les effets « jusqu'à la fin du tour » prennent fin.</li>
          </ol>
        </section>

        <section id="pile" class="block">
          <h2>La pile et la priorité</h2>
          <p>Les sorts lancés et les capacités activées ou déclenchées vont sur la <b>pile</b>. Le dernier objet arrivé est le premier résolu.</p>
          <p>Un objet se résout quand tous les joueurs passent successivement la <b>priorité</b> sans rien ajouter. Chacun peut répondre en ajoutant un éphémère, un sort avec le flash ou une capacité.</p>
          <p>Les autres sorts (rituels, créatures, etc.) ne se lancent que pendant l'une de vos phases principales, quand la pile est vide. Jouer un terrain n'utilise pas la pile.</p>
        </section>

        <section id="formats" class="block">
          <h2>Construction par format</h2>
          <div class="table-wrap"><table class="simple">
            <thead><tr><th>Format</th><th>Taille du deck</th><th>Exemplaires max.</th><th>Réserve</th></tr></thead>
            <tbody>${formats.map(([, f]) => `<tr><td>${esc(f.label)}</td>
              <td>${f.exact ? `exactement ${f.exact}${f.commander ? ' (commandant compris)' : ''}` : `au moins ${f.min}`}</td>
              <td>${f.copies === 1 ? '1 (singleton)' : f.copies}</td>
              <td>${f.side ? `jusqu'à ${f.side}` : '—'}</td></tr>`).join('')}</tbody>
          </table></div>
          <p class="small muted">Les terrains de base ne sont pas limités en nombre d'exemplaires, ainsi que les cartes qui le précisent. En Vintage, une carte « restreinte » est limitée à un exemplaire. Dans les formats à commandant, chaque carte doit respecter l'identité couleur du commandant. La liste des cartes bannies évolue : l'éditeur de deck s'appuie sur les légalités ${OFFLINE ? 'de la base de cartes de l\u2019application (mettez-la à jour en installant une nouvelle version)' : 'fournies par Scryfall'}.</p>
        </section>

        <section id="syntaxe" class="block">
          <h2>Syntaxe de recherche</h2>
          <p class="small muted">Utilisable dans la recherche rapide et dans le champ « Recherche libre ». Cliquez sur un exemple pour l'essayer.${OFFLINE ? ' Les accents et les majuscules sont ignorés ; « créature » trouve aussi « créatures ».' : ''}</p>
          <dl class="syntax">${SYNTAX.map(([q, d]) => `<div><dt><a href="#/search?q=${encodeURIComponent(q.split('  ')[0])}"><code>${esc(q)}</code></a></dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
        </section>
      </div>
    </div>`;

  const list = $('#kw-list', main);
  let cr = null;
  const crRef = (en) => {
    const id = cr?.keywordRule.get(en.toLowerCase());
    return id ? ` · <a class="small" href="#/cr/${id.slice(0, 3)}#r-${id}">Règle officielle ${id}</a>` : '';
  };
  const render = (f = '') => {
    const n = f.toLowerCase();
    const items = GLOSSARY.filter((g) => !n || g.en.toLowerCase().includes(n) || (g.fr || '').toLowerCase().includes(n) || g.text.toLowerCase().includes(n));
    const groups = ['ability', 'action', 'word'];
    list.innerHTML = groups.map((k) => {
      const gi = items.filter((g) => g.kind === k).sort((a, b) => (a.fr || a.en).localeCompare(b.fr || b.en, 'fr'));
      if (!gi.length) return '';
      return `<h3>${PLURAL[k]}</h3><dl class="glossary">${gi.map((g) => `<div>
        <dt><b>${esc(g.fr || g.en)}</b>${g.fr && g.fr !== g.en ? ` <span class="muted">${esc(g.en)}</span>` : ''}</dt>
        <dd>${mana(g.text)} <a class="small" href="#/search?q=${encodeURIComponent(`keyword:"${g.en}"`)}">Voir les cartes</a>${crRef(g.en)}</dd></div>`).join('')}</dl>`;
    }).join('') || '<p class="muted">Aucun mot-clé ne correspond.</p>';
  };
  $('#kw-filter', main).addEventListener('input', debounce((e) => render(e.target.value), 120));
  render();
  if (OFFLINE) getCR().then((c) => { if (c) { cr = c; render($('#kw-filter', main).value); } });

  if (anchor) requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}
