#!/usr/bin/env node
// Télécharge les Règles complètes officielles (texte, en anglais) depuis le site de Wizards of the Coast
// et les enregistre dans data/rules-cr.json pour l'application.
//   node build/build-rules.mjs --out data
//   node build/build-rules.mjs --out data --file MagicCompRules.txt   (fichier local)
// En cas d'échec, l'application garde simplement un lien vers le site officiel.
import fs from 'node:fs';
import path from 'node:path';
import { parseCR } from './cr-parse.mjs';

const args = process.argv.slice(2);
const arg = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const OUT = path.resolve(arg('--out', 'data'));
const FILE = arg('--file', null);
const PAGE = 'https://magic.wizards.com/en/rules';
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (GrimoireBuild/1.0; +https://github.com/CodinDiego/Grimoire_mtg)' };

function decode(buf) {
  const utf8 = new TextDecoder('utf-8').decode(buf);
  const bad = (utf8.match(/\uFFFD/g) || []).length;
  return bad > 20 ? new TextDecoder('windows-1252').decode(buf) : utf8;
}

async function findTxtUrl() {
  const html = await (await fetch(PAGE, { headers: HEADERS })).text();
  // Le nom du fichier contient une espace (« MagicCompRules 20261106.txt ») : on l'accepte dans le lien
  const links = [...html.matchAll(/https?:\/\/[^"'<>\n]*?\.txt/gi)].map((m) => m[0].replace(/&amp;/g, '&').trim());
  const cr = links.find((u) => /comp[^/]*rules/i.test(u)) || links[0];
  if (!cr) throw new Error('Lien vers le fichier texte des règles introuvable sur ' + PAGE);
  return cr.replace(/ /g, '%20');
}

async function main() {
  let raw;
  let source = FILE;
  if (FILE) raw = decode(fs.readFileSync(FILE));
  else {
    source = await findTxtUrl();
    console.log('Règles complètes :', source);
    const r = await fetch(source, { headers: HEADERS });
    if (!r.ok) throw new Error(`HTTP ${r.status} sur ${source}`);
    raw = decode(Buffer.from(await r.arrayBuffer()));
  }
  const cr = parseCR(raw);
  console.log(`  en vigueur au ${cr.effective} — ${cr.sections.length} sections, ${Object.keys(cr.rules).length} chapitres, ${cr.count} règles, ${cr.glossary.length} entrées de glossaire`);
  if (cr.count < 500 || cr.glossary.length < 100) throw new Error('Analyse incomplète : fichier ignoré.');
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'rules-cr.json'), JSON.stringify({ ...cr, source }));
  console.log(`  écrit : ${(fs.statSync(path.join(OUT, 'rules-cr.json')).size / 1e6).toFixed(1)} Mo`);
}

main().catch((e) => {
  console.warn('Règles complètes non intégrées :', e.message);
  process.exit(0); // non bloquant
});
