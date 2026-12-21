import { api } from '../api.js';
import { esc, mana, richText, faceImg, hasBackImage, displayName, money, fmtDate, loader, errorBox, $, $$ } from '../ui.js';
import { snapshot, LEGALITY_FORMATS, LEGALITY_LABEL, RARITY_LABEL, LANG_NAMES } from '../logic.js';
import { findKeyword, kindLabel } from '../glossary.js';
import { openAddToDeck } from '../components.js';
import { pushRecent } from '../store.js';
import { OFFLINE } from '../config.js';
import { crRuleForKeyword } from '../local.js';

function faceBlock(f, card) {
  const foreign = card.lang !== 'en' && (f.printed_text || f.printed_name);
  const stats = [];
  if (f.power != null) stats.push(`<span class="stat">${esc(f.power)}/${esc(f.toughness)}</span>`);
  if (f.loyalty != null) stats.push(`<span class="stat">Loyauté ${esc(f.loyalty)}</span>`);
  if (f.defense != null) stats.push(`<span class="stat">Défense ${esc(f.defense)}</span>`);
  return `<section class="face-block">
    <div class="face-title">
      <h2>${esc(f.printed_name || f.name)}</h2>
      <span class="cost">${mana(f.mana_cost)}</span>
    </div>
    ${foreign && f.printed_name && f.printed_name !== f.name ? `<p class="muted">${esc(f.name)}</p>` : ''}
    <p class="type">${esc(foreign && f.printed_type_line ? f.printed_type_line : f.type_line || '')}</p>
    ${foreign && f.printed_text ? `
      <div class="tabs" role="tablist">
        <button role="tab" aria-selected="true" data-tab="printed">Texte imprimé (${esc(card.lang.toUpperCase())})</button>
        <button role="tab" aria-selected="false" data-tab="oracle">Oracle (référence, anglais)</button>
      </div>
      <div class="oracle" data-pane="printed">${richText(f.printed_text)}</div>
      <div class="oracle" data-pane="oracle" hidden>${richText(f.oracle_text)}</div>`
    : `<div class="oracle">${richText(f.oracle_text)}</div>`}
    ${f.flavor_text ? `<blockquote class="flavor">${richText(f.flavor_text)}</blockquote>` : ''}
    ${stats.length ? `<p class="stats">${stats.join('')}</p>` : ''}
  </section>`;
}

export async function cardView(main, { params: [id] }, ctx) {
  main.innerHTML = loader('Chargement de la carte…');
  let card;
  try { card = await api.card(id); }
  catch (e) { if (ctx.alive()) main.innerHTML = errorBox(e); return; }
  if (!ctx.alive()) return;

  pushRecent(snapshot(card));
  document.title = `${displayName(card)} — Grimoire`;

  const faces = card.card_faces && !card.oracle_text ? card.card_faces : [card];
  const back = hasBackImage(card);
  const p = card.prices || {};
  const priceRows = [
    ['eur', '€ normal'], ['eur_foil', '€ foil'], ['usd', '$ normal'], ['usd_foil', '$ foil'], ['usd_etched', '$ etched'], ['tix', 'MTGO tix'],
  ].filter(([k]) => p[k]);
  const links = [
    ['Scryfall', card.scryfall_uri], ['Gatherer', card.related_uris?.gatherer], ['EDHREC', card.related_uris?.edhrec],
    ['Cardmarket', card.purchase_uris?.cardmarket], ['TCGplayer', card.purchase_uris?.tcgplayer],
  ].filter(([, u]) => u);

  main.innerHTML = `
  <nav class="crumbs"><button type="button" class="link-btn" id="back">← Retour</button></nav>
  <article class="card-page">
    <div class="card-visual">
      <div class="card-img-wrap">
        <img id="card-img" src="${esc(faceImg(card, 'large'))}" alt="${esc(displayName(card))}" width="672" height="936"
             data-front="${esc(faceImg(card, 'large'))}" data-back="${esc(back ? faceImg(card, 'large', 1) : '')}"
             data-fallback="${esc(faceImg(card, 'small'))}" data-back-fb="${esc(back ? faceImg(card, 'small', 1) : '')}" data-showing="front">
      </div>
      <div class="visual-actions">
        ${back ? '<button class="btn" id="flip">↻ Retourner</button>' : ''}
        <button class="btn primary" id="add-deck">+ Ajouter à un deck</button>
      </div>
      <p class="credit">Illustration : ${esc(card.artist || 'inconnu')} · ${esc(card.set_name)} (${esc(String(card.set).toUpperCase())}) #${esc(card.collector_number)}</p>
    </div>

    <div class="card-info">
      ${faces.map((f) => faceBlock(f, card)).join('')}

      <dl class="facts">
        <div><dt>Édition</dt><dd><a href="#/search?q=${encodeURIComponent('e:' + card.set)}&unique=prints&order=set&dir=asc">${esc(card.set_name)}</a></dd></div>
        <div><dt>Rareté</dt><dd><span class="rar ${esc(card.rarity)}">${esc(RARITY_LABEL[card.rarity] || card.rarity)}</span></dd></div>
        <div><dt>Langue</dt><dd>${esc(LANG_NAMES[card.lang] || card.lang)}</dd></div>
        <div><dt>Sortie</dt><dd>${esc(fmtDate(card.released_at))}</dd></div>
        <div><dt>Artiste</dt><dd><a href="#/search?q=${encodeURIComponent(`a:"${card.artist || ''}"`)}&unique=art">${esc(card.artist || '—')}</a></dd></div>
        ${card.edhrec_rank ? `<div><dt>Rang EDHREC</dt><dd>${card.edhrec_rank.toLocaleString('fr-FR')}</dd></div>` : ''}
      </dl>

      <section class="block">
        <h3>Légalité par format</h3>
        <ul class="legal-grid">
          ${LEGALITY_FORMATS.filter(([k]) => card.legalities?.[k]).map(([k, l]) => {
            const v = card.legalities[k];
            return `<li class="leg ${v}"><span>${esc(l)}</span><b>${esc(LEGALITY_LABEL[v] || v)}</b></li>`;
          }).join('')}
        </ul>
      </section>

      ${priceRows.length || links.length ? `<section class="block">
        <h3>Prix et liens</h3>
        ${priceRows.length ? `<ul class="prices">${priceRows.map(([k, l]) => `<li><span>${l}</span><b>${k === 'tix' ? esc(p[k]) : money(p[k], k.startsWith('usd') ? 'usd' : 'eur')}</b></li>`).join('')}</ul>` : ''}
        <p class="small muted">Prix indicatifs fournis par Scryfall, mis à jour une fois par jour.</p>
        <div class="links">${links.map(([l, u]) => `<a class="chip" href="${esc(u)}" target="_blank" rel="noopener">${l} ↗</a>`).join('')}</div>
      </section>` : ''}

      <section class="block" id="kw-block" hidden>
        <h3>Mots-clés expliqués</h3>
        <div id="keywords"></div>
      </section>

      <section class="block">
        <h3>Règles et précisions officielles</h3>
        <div id="rulings">${loader()}</div>
      </section>

      ${card.all_parts?.length ? `<section class="block">
        <h3>Cartes liées</h3>
        <ul class="parts">${card.all_parts.filter((x) => x.id !== card.id).map((x) => `<li><a href="#/card/${x.id}">${esc(x.name)}</a> <small class="muted">${esc(x.type_line || '')}</small></li>`).join('')}</ul>
      </section>` : ''}
    </div>
  </article>

  ${OFFLINE ? `<section class="block wide">
    <div class="panel-head"><h2>Éditions où la carte a été imprimée</h2></div>
    <ul class="chips">${(card.printed_sets || []).map((s) => `<li><a class="chip" href="#/search?q=${encodeURIComponent('e:' + s.code)}&order=name">${s.icon ? `<img src="${esc(s.icon)}" alt="" width="16" height="16" class="set-ico">` : ''}${esc(s.name)} <small class="muted">${esc((s.released || '').slice(0, 4))}</small></a></li>`).join('')}</ul>
  </section>` : `<section class="block wide">
    <div class="panel-head"><h2>Traductions</h2></div>
    <div id="langs">${loader()}</div>
  </section>

  <section class="block wide">
    <div class="panel-head">
      <h2>Illustrations et impressions</h2>
      <div class="seg" role="group" aria-label="Filtrer les impressions">
        <button type="button" data-prints="art" aria-pressed="true">Une par illustration</button>
        <button type="button" data-prints="prints" aria-pressed="false">Toutes</button>
        <button type="button" data-prints="lang" aria-pressed="false">Cette langue</button>
      </div>
    </div>
    <div id="prints">${loader()}</div>
    <div class="more" id="prints-more"></div>
  </section>`}`;

  // Interactions
  $('#back', main).addEventListener('click', () => { if (history.length > 1) history.back(); else location.hash = '#/search'; });
  $('#add-deck', main).addEventListener('click', () => openAddToDeck(card));
  $('#flip', main)?.addEventListener('click', () => {
    const img = $('#card-img', main);
    const toBack = img.dataset.showing !== 'back';
    img.dataset.showing = toBack ? 'back' : 'front';
    img.src = toBack ? img.dataset.back : img.dataset.front;
    img.closest('.card-img-wrap').classList.toggle('flipped');
  });
  $$('.face-block', main).forEach((block) => {
    $$('[data-tab]', block).forEach((t) => t.addEventListener('click', () => {
      $$('[data-tab]', block).forEach((x) => x.setAttribute('aria-selected', String(x === t)));
      $$('[data-pane]', block).forEach((pane) => { pane.hidden = pane.dataset.pane !== t.dataset.tab; });
    }));
  });

  // Mots-clés
  const kws = card.keywords || [];
  if (kws.length) {
    $('#kw-block', main).hidden = false;
    $('#keywords', main).innerHTML = kws.map((k) => {
      const g = findKeyword(k);
      const q = encodeURIComponent(`keyword:"${k}"`);
      return `<details class="kw">
        <summary><strong>${esc(g?.fr || k)}</strong> ${g?.fr && g.fr !== k ? `<span class="muted">(${esc(k)})</span>` : ''}
          ${g ? `<span class="badge">${esc(kindLabel(g.kind))}</span>` : ''}</summary>
        <p>${g ? mana(g.text) : 'Pas encore d\u2019explication dans le glossaire : consultez les règles complètes.'}</p>
        <p class="small"><a href="#/search?q=${q}">Autres cartes avec ce mot-clé</a> · <a href="#/rules">Glossaire</a><span class="cr-link" data-kw="${esc(g?.en || k)}"></span></p>
      </details>`;
    }).join('');
  }

  // Lien vers la règle officielle de chaque mot-clé (règles complètes intégrées à l'application)
  if (OFFLINE) {
    for (const el of main.querySelectorAll('.cr-link')) {
      crRuleForKeyword(el.dataset.kw).then((id) => {
        if (id) el.innerHTML = ` · <a href="#/cr/${id.slice(0, 3)}#r-${id}">Règle officielle ${id}</a>`;
      });
    }
  }

  // Rulings
  api.rulings(card.id).then((r) => {
    if (!ctx.alive()) return;
    const el = $('#rulings', main);
    if (!r.data.length) { el.innerHTML = '<p class="muted">Aucune précision publiée pour cette carte.</p>'; return; }
    el.innerHTML = `<p class="small muted">${OFFLINE ? 'Textes officiels en anglais. « Wizards » : décision de l\u2019éditeur ; « Note » : précision complémentaire.' : 'Textes officiels en anglais. « Wizards » : décision de l\u2019éditeur ; « Scryfall » : note de l\u2019équipe Scryfall.'}</p>
      <ul class="rulings">${r.data.map((x) => `<li>
        <div class="ruling-meta"><span class="badge ${x.source === 'wotc' ? 'ok' : ''}">${x.source === 'wotc' ? 'Wizards' : OFFLINE ? 'Note' : 'Scryfall'}</span> <time>${esc(fmtDate(x.published_at))}</time></div>
        <p>${mana(x.comment)}</p></li>`).join('')}</ul>`;
  }).catch((e) => { if (ctx.alive()) $('#rulings', main).innerHTML = errorBox(e); });

  if (OFFLINE) return; // une version par carte : pas de traductions ni d'impressions à charger

  // Traductions : une impression par langue
  const oid = card.oracle_id || card.card_faces?.[0]?.oracle_id;
  if (oid) {
    api.search(`oracleid:${oid} -lang:en`, { unique: 'prints', include_multilingual: 'true', order: 'released', dir: 'desc' })
      .then((r) => {
        if (!ctx.alive()) return;
        const seen = new Map();
        for (const c of r.data) if (!seen.has(c.lang)) seen.set(c.lang, c);
        const items = [...seen.values()];
        $('#langs', main).innerHTML = `<ul class="lang-list">
          <li><a href="#/search?q=${encodeURIComponent(`oracleid:${oid} lang:en`)}&unique=prints&lang=en"><span class="badge lang">EN</span> ${esc(card.name)}</a></li>
          ${items.map((c) => `<li><a href="#/card/${c.id}" data-preview="${esc(faceImg(c, 'normal'))}"><span class="badge lang">${esc(c.lang.toUpperCase())}</span> ${esc(displayName(c))} <small class="muted">${esc(LANG_NAMES[c.lang] || c.lang)}</small></a></li>`).join('')}
        </ul>`;
      })
      .catch((e) => {
        if (!ctx.alive()) return;
        $('#langs', main).innerHTML = e.status === 404 ? '<p class="muted">Aucune version traduite référencée par Scryfall.</p>' : errorBox(e);
      });
  }

  // Impressions
  const printsEl = $('#prints', main);
  const moreEl = $('#prints-more', main);
  const loadPrints = async (mode) => {
    printsEl.innerHTML = loader();
    moreEl.innerHTML = '';
    let q = `oracleid:${oid}`;
    const opts = { order: 'released', dir: 'desc', unique: mode === 'art' ? 'art' : 'prints' };
    if (mode === 'lang') { q += ` lang:${card.lang}`; opts.include_multilingual = 'true'; }
    const render = (list, append) => {
      const html = list.data.map((c) => `<a class="print ${c.id === card.id ? 'current' : ''}" href="#/card/${c.id}" title="${esc(c.set_name)}">
        <img src="${esc(faceImg(c, 'normal'))}" alt="${esc(c.set_name)}" loading="lazy" width="488" height="680">
        <span class="print-meta"><b>${esc(String(c.set).toUpperCase())}</b> #${esc(c.collector_number)} · ${esc((c.released_at || '').slice(0, 4))}
        ${c.lang !== 'en' ? `<span class="badge lang">${esc(c.lang.toUpperCase())}</span>` : ''}
        <span class="muted">${esc(c.artist || '')}</span>
        <span>${c.prices?.eur ? money(c.prices.eur) : c.prices?.usd ? money(c.prices.usd, 'usd') : ''}</span></span></a>`).join('');
      if (append) $('.prints-grid', printsEl).insertAdjacentHTML('beforeend', html);
      else printsEl.innerHTML = `<p class="small muted">${list.total_cards} résultat${list.total_cards > 1 ? 's' : ''}</p><div class="prints-grid">${html}</div>`;
      moreEl.innerHTML = list.has_more ? '<button class="btn" id="pm">Afficher plus</button>' : '';
      if (list.has_more) $('#pm', moreEl).addEventListener('click', async () => {
        moreEl.innerHTML = loader();
        try { const n = await api.page(list.next_page); if (ctx.alive()) render(n, true); } catch (e) { moreEl.innerHTML = errorBox(e); }
      });
    };
    try {
      const r = await api.search(q, opts);
      if (ctx.alive()) render(r, false);
    } catch (e) { if (ctx.alive()) printsEl.innerHTML = errorBox(e); }
  };
  $$('[data-prints]', main).forEach((b) => b.addEventListener('click', () => {
    $$('[data-prints]', main).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    loadPrints(b.dataset.prints);
  }));
  if (oid) loadPrints('art'); else printsEl.innerHTML = '<p class="muted">Pas d\u2019autres impressions.</p>';
}
