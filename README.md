# Grimoire : cartes et decks Magic: The Gathering

Site statique (HTML, CSS, JavaScript, sans dépendance ni étape de compilation) qui s'appuie sur l'[API Scryfall](https://scryfall.com/docs/api).

## Fonctionnalités

- **Recherche** de cartes par nom dans n'importe quelle langue (« Foudre », « Blitzschlag »…) ou avec la syntaxe Scryfall.
- **Filtres** : couleurs (au moins, exactement, au plus, ou identité Commander), type, sous-type, texte Oracle, valeur de mana, force et endurance, rareté, édition, légalité, prix maximum, artiste et langue.
- **Tri** par nom, date, édition, rareté, couleur, valeur de mana, force, endurance, prix (€, $, tix), popularité EDHREC ou artiste, dans le sens croissant ou décroissant. On peut afficher une carte par nom, une par illustration ou toutes les impressions.
- **Trois affichages** des résultats : images, liste ou texte complet.
- **Fiche de carte** avec :
  - les deux faces des cartes recto verso ;
  - le texte imprimé et le texte Oracle (la référence) ;
  - les légalités, les prix et les liens vers Scryfall, Gatherer, EDHREC et Cardmarket ;
  - toutes les traductions et toutes les illustrations ou impressions.
- **Règles** :
  - sur chaque carte, les décisions officielles (rulings de Wizards et notes de Scryfall) ;
  - sur chaque carte, ses mots-clés expliqués en français ;
  - un glossaire d'environ 90 mots-clés ;
  - le déroulement d'un tour, la pile et la priorité ;
  - les règles de construction par format et un aide-mémoire de la syntaxe de recherche.
- **Decks** :
  - création, renommage, notes, duplication et suppression ;
  - sections Commandant, Principal, Réserve et Peut-être ;
  - changement d'impression d'une carte ;
  - import de listes Arena, MTGO ou Moxfield, y compris avec des noms en français ;
  - export Arena, MTGO, liste lisible ou JSON ;
  - courbe de mana, symboles de couleur, répartition par type et prix total ;
  - **vérification de la légalité** : taille du deck, nombre d'exemplaires, cartes bannies ou restreintes, identité couleur du commandant ;
  - main de départ avec pioche et mulligan, calculateur de probabilité de pioche ;
  - sauvegarde et restauration de tous les decks dans un fichier JSON.
- **Mode jour / nuit** : il suit le réglage du système, et le bouton en haut à droite permet de changer.
- **Adapté au téléphone** :
  - barre d'onglets en bas de l'écran ;
  - filtres dans un tiroir latéral ;
  - fenêtres qui s'ouvrent depuis le bas ;
  - éditeur de deck en deux onglets (Cartes, Analyse et outils) ;
  - boutons assez grands pour le tactile, et prise en compte de l'encoche de l'iPhone.
- **Installable** sur l'écran d'accueil (manifeste et service worker). Les decks restent consultables hors ligne.

Les decks et les préférences sont stockés dans le navigateur (`localStorage`). Il n'y a pas de serveur ni de base de données à gérer. Pour passer d'un appareil à un autre, utilisez **Decks → Sauvegarde**.

## Applications hors ligne (Windows et Android)

Le dépôt construit aussi deux applications qui contiennent toute la base de cartes et fonctionnent **sans connexion** :

- **Windows** : un installateur `Grimoire-Setup-x.y.z.exe` (Electron).
- **Android** : un fichier `Grimoire-x.y.z.apk` (Capacitor).

Contenu des applications :
- une version de chaque carte (environ 35 000 cartes) avec son texte anglais et, quand il existe, son texte français ;
- les règles et précisions officielles, les légalités et la liste des éditions de chaque carte ;
- une miniature par carte. La grande image se charge quand l'appareil est connecté.

Les prix et les mentions de la source des données en sont retirés.

Ils contiennent aussi les **Règles complètes officielles** de Wizards of the Coast (en anglais), téléchargées lors de la construction. On peut les parcourir par chapitre, y faire une recherche et consulter le glossaire officiel. Chaque mot-clé y renvoie à sa règle (par exemple 702.9 pour le vol).

Navigation :
- le bouton « retour » d'Android revient à la page précédente et ferme d'abord une fenêtre ouverte ; l'application ne se ferme que depuis la première page ;
- en revenant d'une carte, on retrouve la liste à l'endroit où on l'avait laissée.

**Recherche par mots-clés et par texte** (français ou anglais, accents ignorés) :
- `Deathtouch` ou `Contact mortel` : toutes les cartes qui ont ce mot-clé ou qui le donnent.
- `exilez toutes les créatures` : les cartes dont le nom ou le texte contient tous ces mots.
- `"exilez toutes les créatures"` : cette expression exacte.
- Les filtres habituels marchent aussi : `t:`, `o:`, `c:`, `id:`, `mv`, `pow`, `tou`, `r:`, `e:`, `f:`, `kw:`, `a:`, la négation `-`, `or` et les parenthèses.

### Fabriquer ou mettre à jour les applications

Tout se passe sur GitHub (GitHub Actions), rien n'est à installer :

1. Onglet **Actions**, puis **Applications Windows et Android**, puis **Run workflow**. On peut aussi pousser un tag : `git tag v1.1.0 && git push origin v1.1.0`.
2. Le workflow télécharge la base de cartes du jour, la compacte, puis construit le `.exe` sur une machine Windows et l'`.apk` sur une machine Linux. Comptez environ 30 à 60 minutes.
3. Les deux fichiers sont publiés dans **Releases**.

Relancez le workflow pour obtenir une base de cartes à jour (nouvelles éditions, cartes bannies).

Pour construire en local, il faut Node 22 :
```bash
cd build && npm install && cd ..
node build/build-data.mjs --out data        # télécharge environ 250 Mo compressés et produit environ 550 Mo
node build/assemble.mjs --data data --out www
cd desktop && npm install && npm run dist   # installateur Windows (sous Windows)
```

## Tester en local

Les modules JavaScript ne se chargent pas en ouvrant `index.html` directement depuis le disque (`file://`). Il faut lancer un petit serveur local :

```bash
cd grimoire
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

ou bien `npx serve .`

Pour tester sur votre téléphone, connectez-le au même Wi-Fi et ouvrez `http://<adresse-IP-de-l-ordinateur>:8000`.

## Déployer

Le dossier se déploie tel quel. Le routage passe par le `#` de l'adresse : aucune règle de réécriture n'est nécessaire.

| Hébergeur | Démarche |
|---|---|
| **Netlify** | Glisser-déposer le dossier sur app.netlify.com/drop |
| **Cloudflare Pages** | Créer un projet, choisir « Direct upload » et envoyer le dossier (ou relier un dépôt Git, sans commande de build, avec `/` comme dossier de sortie) |
| **GitHub Pages** | Pousser le dossier dans un dépôt, puis Settings → Pages → Deploy from branch → `main` / `root` |
| **Vercel** | `npx vercel` dans le dossier, ou import du dépôt avec le preset « Other » |
| **Hébergement classique** | Envoyer les fichiers par FTP dans le dossier public |

Le service worker (installation sur l'écran d'accueil et ouverture hors ligne) ne fonctionne qu'en **HTTPS**, ce que fournissent tous les hébergeurs ci-dessus.

Après une mise à jour du site, augmentez `CACHE = 'grimoire-v1'` dans `sw.js` (par exemple `v2`) pour que les appareils où le site est installé récupèrent la nouvelle version.

## Structure

```
index.html              page unique, en-tête et navigation
manifest.webmanifest    installation sur l'écran d'accueil
sw.js                   service worker (cache du site, pas des données Scryfall)
css/styles.css          thèmes jour/nuit, mise en page mobile d'abord
icons/                  icônes de l'application
js/app.js               routeur, thème, recherche rapide
js/api.js               client Scryfall (limitation de débit, cache 24 h)
js/logic.js             logique sans DOM : requêtes, import, stats, légalité
js/store.js             decks et préférences (localStorage)
js/ui.js                symboles de mana, modale, notifications…
js/components.js        tuiles de cartes, ajout à un deck
js/glossary.js          glossaire des mots-clés en français
js/importer.js          résolution des listes de deck
js/views/*.js           pages : accueil, recherche, carte, decks, deck, éditions, règles, règles complètes (cr.js)
js/config.js            OFFLINE = false pour le site, true dans les applications
js/local.js             base de cartes locale (applications)
js/local-search.js      moteur de recherche hors ligne
build/                  construction de la base de cartes, des règles complètes et assemblage de l'application
desktop/                application Windows (Electron)
mobile/                 application Android (Capacitor)
.github/workflows/      construction automatique des applications
```

## Bon usage de l'API Scryfall

Le site applique les consignes de Scryfall :

- au plus une dizaine de requêtes par seconde ;
- mise en cache des réponses (24 h, 7 jours pour les symboles) ;
- crédit de l'artiste et de la source affiché à côté des images ;
- images non recadrées et non modifiées.

Si vous ajoutez des fonctions, gardez ces règles. Elles sont décrites sur https://scryfall.com/docs/api.

Grimoire est un contenu de fan non officiel, autorisé par la Politique sur le contenu des fans de Wizards of the Coast. Il n'est ni approuvé ni soutenu par Wizards. Une partie des éléments utilisés appartient à Wizards of the Coast. ©Wizards of the Coast LLC.

## Personnaliser

- **Couleurs et polices** : variables CSS au début de `css/styles.css` (`:root` pour le jour, `[data-theme="dark"]` pour la nuit).
- **Formats et règles de construction** : objet `FORMATS` dans `js/logic.js`.
- **Glossaire** : tableau `GLOSSARY` dans `js/glossary.js`. La clé `en` doit correspondre au nom anglais du mot-clé renvoyé par Scryfall.
