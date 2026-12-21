// Règles complètes officielles (Comprehensive Rules, en anglais), intégrées à l'application.
import { esc, loader, debounce, $ } from '../ui.js';
import { OFFLINE } from '../config.js';
import { getCR } from '../local.js';
import { normWord } from '../local-search.js';

const OFFICIAL = 'https://magic.wizards.com/en/rules';

/** Texte d'une règle : échappé, renvois « 702.9b » transformés en liens. */
function ruleText(s) {
  return esc(s)
    .replace(/\b(\d{3})\.(\d+)([a-z]?)\b/g, '<a href="#/cr/$1#r-$1.$2$3">$&</a>')
    .split('\n').map((l) => `<p>${l}</p>`).join('');
}

function highlight(html, words) {
  if (!words.length) return html;
  // surligne seulement dans le texte (pas dans les balises)
  return html.replace(/>([^<]+)</g, (m, t) => '>' + t.replace(new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi'), '<mark>$1</mark>') + '<');
}

function ruleHTML(r, words = []) {
  const sub = /[a-z]$/.test(r.id);
  return `<article class="cr-rule ${sub ? 'sub' : ''}" id="r-${esc(r.id)}">
    <a class="cr-id" href="#/cr/${r.ch}#r-${esc(r.id)}">${esc(r.id)}</a>
    <div class="cr-text">${highlight(ruleText(r.t), words)}
      ${(r.ex || []).map((x) => `<div class="cr-example"><b>Exemple</b>${highlight(ruleText(x), words)}</div>`).join('')}
    </div>
  </article>`;
}

function unavailable(main) {
  main.innerHTML = `<div class="page-head"><h1>Règles complètes</h1></div>
    <div class="notice"><p>Les règles complètes officielles (en anglais) sont publiées par Wizards of the Coast.</p>
    <p><a class="chip" href="${OFFICIAL}" target="_blank" rel="noopener">Ouvrir les règles complètes ↗</a></p></div>`;
}

export async function crView(main, { params: [chapter, anchor], qs }, ctx) {
  if (!OFFLINE) { unavailable(main); return; }
  main.innerHTML = loader('Chargement des règles…');
  const cr = await getCR();
  if (!ctx.alive()) return;
  if (!cr) { unavailable(main); return; }

  const q = new URLSearchParams(qs).get('q') || '';
  const head = `
    <div class="page-head">
      <h1>Règles complètes</h1>
      <div class="head-actions"><a class="btn" href="#/cr">Sommaire</a><a class="btn" href="#/cr/glossaire">Glossaire</a><a class="btn" href="#/rules">Résumés en français</a></div>
    </div>
    <p class="muted small">Texte officiel de Wizards of the Coast, en anglais${cr.effective ? `, en vigueur au ${esc(cr.effective)}` : ''}. Touchez un numéro de règle pour y aller.</p>
    <form class="cr-search" id="cr-search" role="search">
      <input type="search" name="q" value="${esc(q)}" placeholder="Chercher dans les règles (ex. : trample, priority, 702.19)…" aria-label="Chercher dans les règles" enterkeyhint="search">
      <button class="btn primary">Chercher</button>
    </form>`;

  let body = '';
  if (q) {
    const idMatch = q.trim().match(/^(\d{3})(?:\.(\d+[a-z]?))?\.?$/);
    if (idMatch) { location.replace(`#/cr/${idMatch[1]}${idMatch[2] ? `#r-${idMatch[1]}.${idMatch[2]}` : ''}`); return; }
    const words = normWord(q).split(' ').filter(Boolean);
    const hits = cr.flat.filter((r) => words.every((w) => (' ' + r._n).includes(' ' + w)));
    const shown = hits.slice(0, 300);
    body = `<p class="query-line"><strong>${hits.length}</strong> règle${hits.length > 1 ? 's' : ''}${hits.length > shown.length ? ` (300 premières affichées)` : ''}</p>
      <div class="cr-list">${shown.map((r) => `<div class="cr-hit"><a class="small muted" href="#/cr/${r.ch}">${esc(r.ch)}. ${esc(cr.chapterTitle.get(r.ch) || '')}</a>${ruleHTML(r, q.split(/\s+/).filter((w) => w.length > 1))}</div>`).join('') || '<p class="muted">Aucune règle ne correspond.</p>'}</div>`;
  } else if (chapter === 'glossaire') {
    body = `<section class="block"><h2>Glossaire officiel</h2>
      <input type="search" id="gl-filter" placeholder="Filtrer les termes…" aria-label="Filtrer le glossaire">
      <dl class="glossary cr-glossary" id="gl-list">${cr.glossary.map((g) => `<div data-term="${esc(normWord(g.term))}"><dt><b>${esc(g.term)}</b></dt><dd>${ruleText(g.def)}</dd></div>`).join('')}</dl></section>`;
  } else if (chapter && cr.rules[chapter]) {
    const chapters = cr.sections.flatMap((s) => s.chapters);
    const i = chapters.findIndex((c) => c.n === chapter);
    const prev = chapters[i - 1];
    const next = chapters[i + 1];
    const nav = `<nav class="cr-nav">${prev ? `<a class="btn" href="#/cr/${prev.n}">← ${esc(prev.n)}. ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/cr/${next.n}">${esc(next.n)}. ${esc(next.title)} →</a>` : ''}</nav>`;
    body = `<section class="block"><h2>${esc(chapter)}. ${esc(cr.chapterTitle.get(chapter) || '')}</h2>
      <div class="cr-list">${cr.rules[chapter].map((r) => ruleHTML(r)).join('')}</div>${nav}</section>`;
  } else {
    body = `${cr.sections.map((s) => `<section class="block cr-toc"><h2>${esc(s.n)}. ${esc(s.title)}</h2>
      <ul>${s.chapters.map((c) => `<li><a href="#/cr/${c.n}"><span class="cr-num">${esc(c.n)}</span> ${esc(c.title)}</a></li>`).join('')}</ul></section>`).join('')}
      <section class="block cr-toc"><h2>Glossaire</h2><ul><li><a href="#/cr/glossaire">${cr.glossary.length} termes définis</a></li></ul></section>`;
  }

  main.innerHTML = head + body;
  $('#cr-search', main).addEventListener('submit', (e) => {
    e.preventDefault();
    const v = e.target.q.value.trim();
    location.hash = v ? `#/cr?q=${encodeURIComponent(v)}` : '#/cr';
  });
  const filter = $('#gl-filter', main);
  if (filter) {
    filter.addEventListener('input', debounce(() => {
      const n = normWord(filter.value);
      for (const el of $('#gl-list', main).children) el.hidden = !!n && !el.dataset.term.includes(n);
    }, 120));
  }
  if (anchor) {
    requestAnimationFrame(() => {
      const el = document.getElementById(anchor);
      if (!el) return;
      el.classList.add('target');
      el.scrollIntoView({ block: 'center' });
    });
  }
}
