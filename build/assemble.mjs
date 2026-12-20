#!/usr/bin/env node
// Assemble le dossier web de l'application hors ligne :
//   node build/assemble.mjs --data data --out www
// Copie le site, active OFFLINE dans js/config.js, retire ce qui ne sert qu'au site
// (service worker, préconnexions) et ajoute la base de cartes dans www/data/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const DATA = path.resolve(arg('--data', 'data'));
const OUT = path.resolve(arg('--out', 'www'));

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const item of ['index.html', 'manifest.webmanifest', 'css', 'js', 'icons']) {
  fs.cpSync(path.join(ROOT, item), path.join(OUT, item), { recursive: true });
}

// Mode hors ligne
const cfg = path.join(OUT, 'js', 'config.js');
fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace('export const OFFLINE = false;', 'export const OFFLINE = true;'));

// index.html : pas de préconnexion aux serveurs de l'API ni de polices distantes obligatoires
let html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
html = html.replace(/\s*<link rel="preconnect" href="https:\/\/api\.scryfall\.com">/, '')
  .replace(/\s*<link rel="preconnect" href="https:\/\/cards\.scryfall\.io">/, '')
  .replace(/<span data-online>[\s\S]*?<\/span>/g, '')
  .replace(' Données Scryfall.', '');
// Polices embarquées (l'application fonctionne sans connexion)
const FONTS = [['fraunces', 'Fraunces', [500, 700]], ['source-sans-3', 'Source Sans 3', [400, 600, 700]]];
const fontDir = path.join(ROOT, 'build', 'node_modules', '@fontsource');
if (fs.existsSync(fontDir)) {
  fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });
  let css = '';
  for (const [pkg, family, weights] of FONTS) {
    for (const w of weights) {
      for (const [sub, range] of [['latin', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'], ['latin-ext', 'U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF']]) {
        const file = `${pkg}-${sub}-${w}-normal.woff2`;
        const src = path.join(fontDir, pkg, 'files', file);
        if (!fs.existsSync(src)) continue;
        fs.copyFileSync(src, path.join(OUT, 'fonts', file));
        css += `@font-face{font-family:'${family}';font-style:normal;font-weight:${w};font-display:swap;src:url(${file}) format('woff2');unicode-range:${range};}\n`;
      }
    }
  }
  fs.writeFileSync(path.join(OUT, 'fonts', 'fonts.css'), css);
  html = html.replace(/\s*<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/, '')
    .replace(/\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>/, '')
    .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="fonts/fonts.css">');
}
fs.writeFileSync(path.join(OUT, 'index.html'), html);

// Données
if (!fs.existsSync(path.join(DATA, 'cards.json'))) {
  console.error(`Base de cartes introuvable dans ${DATA} : lancez d'abord build/build-data.mjs`);
  process.exit(1);
}
fs.cpSync(DATA, path.join(OUT, 'data'), { recursive: true });

const du = (dir) => fs.readdirSync(dir, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? du(path.join(dir, e.name)) : fs.statSync(path.join(dir, e.name)).size), 0);
console.log(`Application assemblée dans ${OUT} (${(du(OUT) / 1e6).toFixed(0)} Mo)`);
