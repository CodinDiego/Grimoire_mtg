#!/usr/bin/env node
// Construit la base de cartes hors ligne de l'application à partir des fichiers
// « bulk data » de Scryfall (https://scryfall.com/docs/api/bulk-data).
//
//   node build/build-data.mjs --out data            (téléchargement complet)
//   node build/build-data.mjs --out data --local dir --no-images   (test avec des fichiers locaux)
//
// Sortie (dossier --out) :
//   cards.json    une entrée compacte par carte (texte anglais + français, légalités, éditions…)
//   rulings.json  décisions officielles par carte
//   sets.json     éditions (+ icônes dans sets/)
//   symbols.json  symboles de mana (+ SVG dans symbols/)
//   thumbs/       une miniature par carte (et par face arrière)
//   meta.json     date de construction et nombre de cartes
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { createRequire } from 'node:module';
import { encodeLegalities, symFile } from '../js/local-search.js';

const require = createRequire(import.meta.url);
const { parser } = require('stream-json');
const { streamArray } = require('stream-json/streamers/StreamArray');
const { chain } = require('stream-chain');

const args = process.argv.slice(2);
const arg = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const OUT = path.resolve(arg('--out', 'data'));
const LOCAL = arg('--local', null);
const NO_IMAGES = args.includes('--no-images');
const CONCURRENCY = Number(arg('--concurrency', 12));

const HEADERS = { 'User-Agent': 'GrimoireBuild/1.0 (+https://github.com/CodinDiego/Grimoire_mtg)', Accept: 'application/json;q=0.9,*/*;q=0.8' };
const SKIP_LAYOUTS = new Set(['art_series', 'token', 'double_faced_token', 'emblem', 'vanguard', 'planar', 'scheme']);
const SKIP_SET_TYPES = new Set(['memorabilia', 'token']);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function fetchRetry(url, opts = {}, tries = 4) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: HEADERS, ...opts });
      if (r.status === 429 || r.status >= 500) throw new Error(`HTTP ${r.status}`);
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status} ${url}`), { fatal: true });
      return r;
    } catch (e) {
      if (e.fatal || i >= tries - 1) throw e;
      await sleep(1000 * 2 ** i);
    }
  }
}
const getJSON = async (url) => (await fetchRetry(url)).json();

/** Parcourt un tableau JSON énorme sans le charger en mémoire. */
async function* streamItems(source) {
  let input;
  if (LOCAL) {
    input = fs.createReadStream(path.join(LOCAL, source));
    if (source.endsWith('.gz')) input = input.pipe(zlib.createGunzip());
  }
  else {
    const res = await fetchRetry(source);
    input = Readable.fromWeb(res.body);
    // Fichier compressé servi tel quel (sans Content-Encoding) : on le décompresse
    const gz = /\.gz(\?|$)/.test(source) || /gzip/.test(res.headers.get('content-type') || '');
    if (gz && !res.headers.get('content-encoding')) input = input.pipe(zlib.createGunzip());
  }
  // JSON Lines (un objet par ligne, format actuel des fichiers bulk) ou tableau JSON classique
  if (/\.jsonl(\.gz)?(\?|$)/.test(source)) {
    const rl = readline.createInterface({ input, crlfDelay: Infinity });
    for await (const line of rl) {
      const t = line.trim();
      if (t) yield JSON.parse(t);
    }
    return;
  }
  const pipeline = chain([input, parser(), streamArray()]);
  for await (const { value } of pipeline) yield value;
}

const strip = (o) => { for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === null || o[k] === '') delete o[k]; return o; };
const shortImg = (u) => (u ? u.replace(/^https:\/\/cards\.scryfall\.io\/[a-z_]+\//, '').replace(/\?.*$/, '') : undefined);

function makeRecord(c) {
  const faces = c.card_faces;
  const faceImages = !c.image_uris && faces?.[0]?.image_uris;
  const img0 = c.image_uris || faces?.[0]?.image_uris || {};
  const img1 = faceImages ? faces[1]?.image_uris : null;
  const r = {
    i: c.oracle_id || faces?.[0]?.oracle_id,
    n: c.name, l: c.layout, m: c.mana_cost, v: c.cmc ?? 0, t: c.type_line || faces?.map((f) => f.type_line).join(' // '),
    o: c.oracle_text, c: (c.colors || faces?.[0]?.colors || []).join(''), ci: (c.color_identity || []).join(''),
    k: c.keywords?.length ? c.keywords : undefined, p: c.power, h: c.toughness, y: c.loyalty, d: c.defense,
    r: (c.rarity || 'c')[0], s: c.set, cn: c.collector_number, rel: c.released_at,
    a: c.artist || faces?.[0]?.artist, e: c.edhrec_rank, g: encodeLegalities(c.legalities),
  };
  if (faces) {
    r.f = faces.map((f) => strip({ n: f.name, m: f.mana_cost, t: f.type_line, o: f.oracle_text, p: f.power, h: f.toughness, y: f.loyalty, d: f.defense, c: f.colors ? f.colors.join('') : undefined }));
  }
  if (faceImages) r.fi = 1;
  r.im = shortImg(img0.normal);
  if (img1) r.ib = shortImg(img1.normal);
  Object.defineProperty(r, '_thumbs', { value: [img0.small, img1?.small], enumerable: false });
  return strip(r);
}

function frenchOf(c) {
  const faces = c.card_faces;
  const fr = strip({
    n: c.printed_name || (faces ? faces.map((f) => f.printed_name || f.name).join(' // ') : undefined),
    t: c.printed_type_line || (faces ? faces.map((f) => f.printed_type_line).filter(Boolean).join(' // ') : undefined),
    o: c.printed_text,
  });
  if (faces) fr.f = faces.map((f) => strip({ n: f.printed_name, t: f.printed_type_line, o: f.printed_text }));
  const hasText = !!(c.printed_text || faces?.some((f) => f.printed_text));
  return { fr, hasText, rel: c.released_at || '' };
}

async function pool(items, n, worker) {
  let i = 0;
  let done = 0;
  const run = async () => {
    while (i < items.length) {
      const k = i++;
      await worker(items[k], k);
      if (++done % 2000 === 0) log(`  ${done}/${items.length}`);
    }
  };
  await Promise.all(Array.from({ length: n }, run));
}

async function download(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return true;
  try {
    const r = await fetchRetry(url, { headers: { 'User-Agent': HEADERS['User-Agent'] } });
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    return true;
  } catch (e) {
    console.warn('Échec du téléchargement', url, e.message);
    return false;
  }
}

async function main() {
  fs.mkdirSync(path.join(OUT, 'thumbs'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'symbols'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'sets'), { recursive: true });

  // 1. Index des fichiers bulk
  let src;
  if (LOCAL) src = fs.existsSync(path.join(LOCAL, 'oracle.jsonl.gz')) ? { oracle: 'oracle.jsonl.gz', all: 'all.jsonl.gz', rulings: 'rulings.jsonl.gz' } : { oracle: 'oracle.json', all: 'all.json', rulings: 'rulings.json' };
  else {
    log('Index des fichiers bulk…');
    const bulk = await getJSON('https://api.scryfall.com/bulk-data');
    const items = bulk.data || bulk;
    const linkOf = (b) => b.jsonl_download_uri || b.download_uri || b.download_url || b.uri_download || b.url
      || Object.values(b).find((v) => typeof v === 'string' && /^https:\/\/.*\.jsonl?(\.gz)?(\?.*)?$/.test(v));
    const uri = (type) => {
      const b = items.find((x) => x.type === type);
      const u = b && linkOf(b);
      if (!u) throw new Error(`Lien de téléchargement introuvable pour « ${type} » : ${JSON.stringify(b).slice(0, 400)}`);
      return u;
    };
    src = { oracle: uri('oracle_cards'), all: uri('all_cards'), rulings: uri('rulings') };
    for (const b of items) log(`  ${b.type}: ${((b.compressed_size ?? b.size ?? 0) / 1e6).toFixed(0)} Mo compressés → ${linkOf(b)}`);
  }

  // 2. Une carte par oracle_id
  log('Cartes (une version par carte)…');
  const cards = new Map();
  for await (const c of streamItems(src.oracle)) {
    if (SKIP_LAYOUTS.has(c.layout) || SKIP_SET_TYPES.has(c.set_type)) continue;
    const r = makeRecord(c);
    if (r.i) cards.set(r.i, r);
  }
  log(`  ${cards.size} cartes`);

  // 3. Toutes les impressions : textes français + liste des éditions
  log('Textes français et éditions (toutes les impressions)…');
  const frBest = new Map();
  const setsOf = new Map();
  let seen = 0;
  for await (const c of streamItems(src.all)) {
    if (++seen % 100000 === 0) log(`  ${seen} impressions lues`);
    const oid = c.oracle_id || c.card_faces?.[0]?.oracle_id;
    if (!oid || !cards.has(oid)) continue;
    if (!setsOf.has(oid)) setsOf.set(oid, new Set());
    setsOf.get(oid).add(c.set);
    if (c.lang === 'fr') {
      const cand = frenchOf(c);
      const cur = frBest.get(oid);
      if (!cur || (cand.hasText && !cur.hasText) || (cand.hasText === cur.hasText && cand.rel > cur.rel)) frBest.set(oid, cand);
    }
  }
  for (const [oid, r] of cards) {
    const fr = frBest.get(oid)?.fr;
    if (fr && (fr.n || fr.o)) r.fr = fr;
    const ss = setsOf.get(oid);
    if (ss) r.ss = [...ss];
  }
  log(`  ${frBest.size} cartes avec un texte français`);

  // 4. Décisions officielles
  log('Décisions officielles…');
  const rulings = {};
  for await (const x of streamItems(src.rulings)) {
    if (!cards.has(x.oracle_id)) continue;
    (rulings[x.oracle_id] ||= []).push([x.published_at, x.source === 'wotc' ? 'w' : 'n', x.comment]);
  }

  // 5. Éditions et icônes
  log('Éditions…');
  const setsRaw = LOCAL ? JSON.parse(fs.readFileSync(path.join(LOCAL, 'sets.json'), 'utf8')) : await getJSON('https://api.scryfall.com/sets');
  const icons = new Map();
  const sets = (setsRaw.data || setsRaw).map((s) => {
    const base = s.icon_svg_uri ? path.basename(new URL(s.icon_svg_uri).pathname) : null;
    if (base) icons.set(base, s.icon_svg_uri);
    return strip({ code: s.code, name: s.name, icon: base ? `data/sets/${base}` : undefined, released: s.released_at, type: s.set_type, count: s.card_count, parent: s.parent_set_code, digital: s.digital || undefined });
  });

  // 6. Symboles de mana
  log('Symboles…');
  if (!LOCAL) await sleep(120);
  const symRaw = LOCAL ? JSON.parse(fs.readFileSync(path.join(LOCAL, 'symbology.json'), 'utf8')) : await getJSON('https://api.scryfall.com/symbology');
  const symbols = [];
  const symDownloads = [];
  for (const s of (symRaw.data || symRaw)) {
    if (!s.svg_uri) continue;
    const file = `${symFile(s.symbol.slice(1, -1))}.svg`;
    symbols.push({ symbol: s.symbol, svg_uri: `data/symbols/${file}`, english: s.english });
    symDownloads.push([s.svg_uri, path.join(OUT, 'symbols', file)]);
  }

  // 7. Images (miniatures, icônes, symboles)
  if (!NO_IMAGES) {
    log(`Icônes (${icons.size}) et symboles (${symDownloads.length})…`);
    await pool([...icons].map(([b, u]) => [u, path.join(OUT, 'sets', b)]).concat(symDownloads), 6, ([u, f]) => download(u, f));
    const jobs = [];
    for (const r of cards.values()) {
      const [front, back] = r._thumbs;
      if (front) jobs.push([front, path.join(OUT, 'thumbs', `${r.i}.jpg`), r, false]);
      if (back) jobs.push([back, path.join(OUT, 'thumbs', `${r.i}_b.jpg`), r, true]);
    }
    log(`Miniatures (${jobs.length})…`);
    await pool(jobs, CONCURRENCY, async ([u, f, r, back]) => {
      const ok = await download(u, f);
      if (ok && back) r.tb = 1;
    });
  }

  // 8. Écriture
  const list = [...cards.values()].sort((a, b) => a.n.localeCompare(b.n));
  const write = (f, data) => { fs.writeFileSync(path.join(OUT, f), JSON.stringify(data)); return fs.statSync(path.join(OUT, f)).size; };
  const sizes = {
    cards: write('cards.json', list),
    rulings: write('rulings.json', rulings),
    sets: write('sets.json', sets),
    symbols: write('symbols.json', symbols),
  };
  write('meta.json', { built: new Date().toISOString(), cards: list.length, french: frBest.size });
  log('Terminé :', Object.entries(sizes).map(([k, v]) => `${k} ${(v / 1e6).toFixed(1)} Mo`).join(', '));
}

main().catch((e) => { console.error(e); process.exit(1); });
