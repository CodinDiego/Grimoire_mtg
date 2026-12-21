// Aides d'interface : échappement, symboles de mana, images, modale, toast, aperçu au survol.
import { OFFLINE, DATA_BASE } from './config.js';
import { symFile } from './local-search.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function debounce(fn, ms = 300) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export const isTouch = () => matchMedia('(hover: none)').matches;

// ---------------------------------------------------------------- Symboles
let SYM = null;
export function setSymbology(list) { SYM = new Map(list.map((s) => [s.symbol, s])); }

export function symUrl(tok) {
  const s = SYM?.get(`{${tok}}`);
  if (s?.svg_uri) return s.svg_uri;
  if (OFFLINE) return `${DATA_BASE}symbols/${symFile(tok)}.svg`;
  const f = tok === '½' ? 'HALF' : tok === '∞' ? 'INFINITY' : tok.replace(/\//g, '');
  return `https://svgs.scryfall.io/card-symbols/${encodeURIComponent(f)}.svg`;
}

// Le texte reçu est déjà échappé : les accolades ne sont pas touchées par esc().
const symbolize = (s) => s.replace(/\{([^}]+)\}/g, (m, t) => {
  const title = SYM?.get(`{${t}}`)?.english || t;
  return `<img class="ms" src="${symUrl(t)}" alt="{${t}}" title="${esc(title)}" loading="lazy">`;
});

export const mana = (text) => (text ? symbolize(esc(text)) : '');

/** Texte de règles : paragraphes, symboles, texte de rappel en italique. */
export const richText = (text) => (text
  ? text.split('\n').map((l) => `<p>${symbolize(esc(l).replace(/\(([^()]*)\)/g, '<i class="reminder">($1)</i>'))}</p>`).join('')
  : '');

// ---------------------------------------------------------------- Cartes
export function faceImg(card, size = 'normal', face = 0) {
  if (card.image_uris) return card.image_uris[size] || '';
  return card.card_faces?.[face]?.image_uris?.[size] || card.card_faces?.[0]?.image_uris?.[size] || '';
}

export const hasBackImage = (card) => !card.image_uris && !!card.card_faces?.[1]?.image_uris;

export function displayName(card) {
  if (card.printed_name) return card.printed_name;
  if (card.lang && card.lang !== 'en' && card.card_faces) return card.card_faces.map((f) => f.printed_name || f.name).join(' // ');
  return card.name;
}

const fmtEur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const fmtUsd = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD' });
export function money(v, cur = 'eur') {
  const n = typeof v === 'string' ? parseFloat(v) : v;
  if (n == null || !Number.isFinite(n)) return '—';
  return (cur === 'usd' ? fmtUsd : fmtEur).format(n);
}

export function cardPrice(card) {
  if (OFFLINE) return '';
  const p = card.prices || {};
  if (p.eur) return money(p.eur);
  if (p.eur_foil) return money(p.eur_foil) + ' (foil)';
  if (p.usd) return money(p.usd, 'usd');
  return '';
}

export const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }) : '');

export const colorPips = (colors = []) => colors.length
  ? colors.map((c) => `<img class="ms" src="${symUrl(c)}" alt="{${c}}">`).join('')
  : `<img class="ms" src="${symUrl('C')}" alt="{C}">`;

// ---------------------------------------------------------------- États
export const loader = (label = 'Chargement…') => `<div class="loader" role="status"><span class="spinner" aria-hidden="true"></span>${esc(label)}</div>`;

export function errorBox(e, retry = false) {
  const msg = e?.status === 404 ? 'Aucun résultat.' : (e?.message || 'Une erreur est survenue.');
  return `<div class="notice error"><p>${esc(msg)}</p>${retry ? '<button class="btn" data-retry>Réessayer</button>' : ''}</div>`;
}

// ---------------------------------------------------------------- Toast
let toastTimer;
export function toast(msg, kind = '') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, 2800);
}

// ---------------------------------------------------------------- Modale
const modal = () => $('#modal');

export function openModal(title, html, { wide = false, onClose } = {}) {
  const d = modal();
  $('#modal-title').textContent = title;
  const body = $('#modal-body');
  body.innerHTML = html;
  d.classList.toggle('wide', wide);
  d._onClose = onClose;
  if (!d.open) {
    d.showModal();
    // Entrée d'historique : le bouton « retour » (Android, navigateur) ferme la fenêtre
    try { if (!history.state?.modal) history.pushState({ ...(history.state || {}), modal: true }, ''); } catch {}
  }
  body.scrollTop = 0;
  return body;
}

/** Navigation depuis une fenêtre ouverte : la nouvelle page remplace l'entrée d'historique de la fenêtre. */
export function go(hash) {
  const d = modal();
  if (d.open && history.state?.modal) {
    history.replaceState(null, '', hash);
    d.close();
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else location.hash = hash;
}

export function closeModal() {
  const d = modal();
  if (d.open) d.close();
}

export function initModal() {
  const d = modal();
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-close]')) d.close();
  });
  window.addEventListener('popstate', () => { if (d.open && !history.state?.modal) d.close(); });
  d.addEventListener('close', () => {
    if (history.state?.modal) history.back(); // fermeture par la croix : on retire l'entrée ajoutée
    const cb = d._onClose;
    d._onClose = null;
    $('#modal-body').innerHTML = '';
    cb?.();
  });
}

export function confirmModal(title, message, okLabel = 'Confirmer') {
  return new Promise((resolve) => {
    let result = false;
    const body = openModal(title, `<p>${esc(message)}</p>
      <div class="actions"><button class="btn" data-close>Annuler</button><button class="btn danger" id="cm-ok">${esc(okLabel)}</button></div>`,
    { onClose: () => resolve(result) });
    $('#cm-ok', body).addEventListener('click', () => { result = true; closeModal(); });
  });
}

// ---------------------------------------------------------------- Aperçu au survol (souris uniquement)
export function initHoverPreview() {
  const box = $('#hover-preview');
  let current = null;
  document.addEventListener('mouseover', (e) => {
    if (isTouch()) return;
    const t = e.target.closest('[data-preview]');
    if (!t || !t.dataset.preview) { if (current) hidePreview(); return; }
    if (t === current) return;
    current = t;
    box.innerHTML = `<img src="${esc(t.dataset.preview)}" alt="">`;
    box.classList.add('show');
  });
  document.addEventListener('mousemove', (e) => {
    if (!current) return;
    const w = 250, h = 349, pad = 18;
    let x = e.clientX + pad, y = e.clientY - h / 2;
    if (x + w > innerWidth) x = e.clientX - w - pad;
    y = Math.max(8, Math.min(innerHeight - h - 8, y));
    box.style.transform = `translate(${x}px, ${y}px)`;
  });
  document.addEventListener('mouseout', (e) => {
    if (current && !e.relatedTarget?.closest?.('[data-preview]')) hidePreview();
  });
  function hidePreview() { current = null; box.classList.remove('show'); }
  window.addEventListener('scroll', hidePreview, { passive: true });
  window.addEventListener('hashchange', hidePreview);
}

/** Image de secours : si une grande image en ligne ne charge pas (hors connexion), on affiche la miniature. */
export function initImageFallback() {
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    const fb = img.dataset.showing === 'back' ? img.dataset.backFb : img.dataset.fallback;
    if (!fb) return;
    const abs = new URL(fb, location.href).href;
    if (img.src !== abs) img.src = fb;
  }, true);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copié dans le presse-papiers'); }
  catch { toast('Copie impossible : sélectionnez le texte manuellement', 'warn'); }
}

export function download(filename, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

export function slug(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'deck';
}
