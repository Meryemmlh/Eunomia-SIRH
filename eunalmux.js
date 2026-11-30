/* =====================================================================
   Eunomia HR · Ticket Consultants SAP : ergonomie
   Liste lisible en deux colonnes (titre complet sur deux lignes, statut en
   haut à droite), largeur de la liste réglable à la souris ou au doigt,
   onglets défilants sur tablette, raccourcis clavier (/, j, k, n, r, ?).
   Ne modifie pas le module : se greffe sur #eun-alm.
   ===================================================================== */
(function () {
'use strict';
if (window.__ALMUX) return; window.__ALMUX = true;
const KEY = 'eun_alw';
const root = () => document.getElementById('eun-alm');
const shown = r => !!(r && r.getClientRects().length && getComputedStyle(r).display !== 'none' && getComputedStyle(r).visibility !== 'hidden');
let W = 420; try { W = Math.max(300, Math.min(680, +localStorage.getItem(KEY) || 420)); } catch (e) {}

function css() {
  if (document.getElementById('almux-css')) return; const s = document.createElement('style'); s.id = 'almux-css';
  s.textContent = `
@media (min-width:1101px) and (pointer:fine),(min-width:1401px){html body #eun-alm .f-fcl.two{grid-template-columns:minmax(280px,var(--alw,420px)) 8px minmax(0,1fr)!important}}
html body #eun-alm .f-fcl.two>.ax-rz{cursor:col-resize;position:relative;touch-action:none;background:transparent;border:0;padding:0;width:8px;align-self:stretch}
html body #eun-alm .f-fcl.two>.ax-rz::after{content:"";position:absolute;left:3px;top:0;bottom:0;width:2px;border-radius:2px;background:transparent;transition:background .15s}
html body #eun-alm .f-fcl.two>.ax-rz:hover::after,html body #eun-alm .f-fcl.two>.ax-rz.on::after,html body #eun-alm .f-fcl.two>.ax-rz:focus-visible::after{background:#1F63C6}
html body #eun-alm .f-fcl.two>.ax-rz:focus-visible{outline:none}
html body #eun-alm .f-fcl.two .f-th{display:none!important}
html body #eun-alm .f-fcl.two .f-row{display:grid!important;grid-template-columns:auto minmax(0,1fr) auto!important;grid-template-areas:"id st ch" "ti ti ti"!important;gap:4px 8px!important;padding:12px 14px!important;align-items:center!important;min-height:0!important}
html body #eun-alm .f-fcl.two .f-row>.c-id{grid-area:id;font:700 11.5px/1.2 ui-monospace,Menlo,Consolas,monospace!important;color:#64748B!important;width:auto!important;padding:0!important}
html body #eun-alm .f-fcl.two .f-row>.c-id::before{content:"#"}
html body #eun-alm .f-fcl.two .f-row>.c-st{grid-area:st;display:flex!important;flex-wrap:wrap;gap:4px 6px;justify-content:flex-end;align-items:center;width:auto!important;padding:0!important;min-width:0}
html body #eun-alm .f-fcl.two .f-row>.c-ch{grid-area:ch;width:auto!important}
html body #eun-alm .f-fcl.two .f-row>.c-ti{grid-area:ti;min-width:0;width:auto!important;padding:0!important;display:flex!important;flex-direction:column;gap:2px}
html body #eun-alm .f-fcl.two .f-row .t1{white-space:normal!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden!important;text-overflow:clip!important;font-size:14px!important;line-height:1.35!important;font-weight:650}
html body #eun-alm .f-fcl.two .f-row .t2,html body #eun-alm .f-fcl.two .f-row .t3{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;display:block!important;font-size:12px!important}
html body #eun-alm .f-fcl.two .f-row .t2x{display:inline!important}
html body #eun-alm .f-fcl.two .f-row>.c-st{flex-direction:row!important;flex-wrap:nowrap!important;text-align:right}html body #eun-alm .f-fcl.two .f-row>.c-st>*{display:inline-flex!important;align-items:center;margin:0!important;white-space:nowrap}
html body #eun-alm .f-fcl.two .f-row .t3{display:flex!important;align-items:center;gap:5px}html body #eun-alm .f-fcl.two .f-row .t3>svg{flex:none}html body #eun-alm .f-fcl.two .f-row .t3>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

@media (max-width:1100px),(pointer:coarse) and (max-width:1400px){html body #eun-alm .f-fcl .f-th{display:none!important}html body #eun-alm .f-fcl .f-row{display:grid!important;grid-template-columns:auto minmax(0,1fr) auto!important;grid-template-areas:"id st ch" "ti ti ti"!important;gap:4px 8px!important;padding:12px 14px!important;align-items:center!important;min-height:0!important}html body #eun-alm .f-fcl .f-row>.c-id{grid-area:id;font:700 11.5px/1.2 ui-monospace,Menlo,Consolas,monospace!important;color:#64748B!important;width:auto!important;padding:0!important}html body #eun-alm .f-fcl .f-row>.c-id::before{content:"#"}html body #eun-alm .f-fcl .f-row>.c-st{grid-area:st;display:flex!important;flex-wrap:wrap;gap:4px 6px;justify-content:flex-end;align-items:center;width:auto!important;padding:0!important;min-width:0}html body #eun-alm .f-fcl .f-row>.c-ch{grid-area:ch;width:auto!important}html body #eun-alm .f-fcl .f-row>.c-ti{grid-area:ti;min-width:0;width:auto!important;padding:0!important;display:flex!important;flex-direction:column;gap:2px}html body #eun-alm .f-fcl .f-row .t1{white-space:normal!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden!important;text-overflow:clip!important;font-size:14px!important;line-height:1.35!important;font-weight:650}html body #eun-alm .f-fcl .f-row .t2,html body #eun-alm .f-fcl .f-row .t3{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;display:block!important;font-size:12px!important}html body #eun-alm .f-fcl .f-row .t2x{display:inline!important}html body #eun-alm .f-fcl .f-row>.c-st{flex-direction:row!important;flex-wrap:nowrap!important;text-align:right}html body #eun-alm .f-fcl .f-row>.c-st>*{display:inline-flex!important;align-items:center;margin:0!important;white-space:nowrap}html body #eun-alm .f-fcl .f-row .t3{display:flex!important;align-items:center;gap:5px}html body #eun-alm .f-fcl .f-row .t3>svg{flex:none}html body #eun-alm .f-fcl .f-row .t3>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}html body #eun-alm .f-fcl .f-row>.c-x{display:none!important}}
html body #eun-alm .ax-back{display:none}
@media (max-width:1100px),(pointer:coarse) and (max-width:1400px){html body #eun-alm .ax-back{display:flex;align-items:center;gap:6px;width:100%;border:0;border-bottom:1px solid #E2E8F0;background:#F8FAFC;color:#1F63C6;font:600 14px system-ui,-apple-system,'Segoe UI',sans-serif;padding:12px 16px;cursor:pointer;text-align:left;position:sticky;top:0;z-index:5}}
html body #eun-alm .f-itb{flex-wrap:nowrap!important;overflow-x:auto!important;scrollbar-width:none;scroll-behavior:smooth;-webkit-overflow-scrolling:touch;mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent)}
html body #eun-alm .f-itb::-webkit-scrollbar{display:none}html body #eun-alm .f-itb>*{flex:none!important;white-space:nowrap}
html body #eun-alm .ax-kb{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:8px;border:1px solid #D8E3F0;background:#fff;color:#475569;font:700 12px system-ui,sans-serif;cursor:pointer}
html body #eun-alm .ax-kb:hover{color:#1F63C6;border-color:#9DBCE8}
#ax-help{position:fixed;right:20px;bottom:20px;z-index:10050;background:#102A43;color:#fff;border-radius:14px;padding:14px 16px;width:300px;box-shadow:0 18px 40px rgba(0,0,0,.3);font:13px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}
#ax-help b{display:block;font-size:14px;margin-bottom:6px}#ax-help dl{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;margin:0}#ax-help kbd{display:inline-block;min-width:22px;text-align:center;padding:1px 6px;border-radius:5px;background:rgba(255,255,255,.14);font:700 12px ui-monospace,Menlo,monospace}#ax-help button{position:absolute;top:8px;right:10px;border:0;background:none;color:#fff;font-size:18px;cursor:pointer}
@media (pointer:coarse){html body #eun-alm .f-row,html body #eun-alm .f-itb>button,html body #eun-alm .f-seg>button{min-height:42px}html body #eun-alm .f-fcl.two>.ax-rz{width:14px}}
@media (max-width:1100px),(pointer:coarse) and (max-width:1400px){html body #eun-alm .f-fcl.two>.ax-rz{display:none!important}}`;
  document.head.appendChild(s);
}
function enhance() {
  const r = root(); if (!r) return; css(); r.style.setProperty('--alw', W + 'px');
  const fcl = r.querySelector('.f-fcl.two');
  if (fcl) { const c1 = fcl.querySelector(':scope > .f-col1'); if (c1 && !(c1.nextElementSibling && c1.nextElementSibling.classList.contains('ax-rz'))) c1.insertAdjacentHTML('afterend', '<button type="button" class="ax-rz" role="separator" aria-orientation="vertical" aria-label="Largeur de la liste (flèches gauche et droite)" title="Glisser pour régler la largeur de la liste"></button>'); }
  const c2 = r.querySelector('.f-fcl.two > .f-col2'); if (c2 && !c2.querySelector(':scope > .ax-back')) c2.insertAdjacentHTML('afterbegin', '<button type="button" class="ax-back" data-axback><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>Toutes les demandes</button>');
  const tb = r.querySelector('.f-tbar'); if (tb && !tb.querySelector('.ax-kb')) tb.insertAdjacentHTML('beforeend', '<button type="button" class="ax-kb" data-axkb title="Raccourcis clavier (?)" aria-label="Raccourcis clavier">?</button>');
  const on = r.querySelector('.f-itb .on, .f-itb [aria-selected="true"]'); if (on && on.dataset.axSeen !== '1') { on.dataset.axSeen = '1'; try { on.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (e) {} }
}
let pend = false;
new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; try { enhance(); } catch (e) {} }); }).observe(document.documentElement, { childList: true, subtree: true });

/* largeur réglable */
let drag = null;
const setW = w => { W = Math.round(Math.max(300, Math.min(680, w))); const r = root(); if (r) r.style.setProperty('--alw', W + 'px'); try { localStorage.setItem(KEY, W); } catch (e) {} };
document.addEventListener('pointerdown', e => { const h = e.target.closest && e.target.closest('#eun-alm .ax-rz'); if (!h) return; e.preventDefault(); const c1 = h.previousElementSibling; drag = { x: e.clientX, w: c1 ? c1.getBoundingClientRect().width : W, h }; h.classList.add('on'); try { h.setPointerCapture(e.pointerId); } catch (x) {} });
document.addEventListener('pointermove', e => { if (drag) setW(drag.w + e.clientX - drag.x); });
const end = () => { if (drag) { drag.h.classList.remove('on'); drag = null; } }; document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
document.addEventListener('dblclick', e => { if (e.target.closest && e.target.closest('#eun-alm .ax-rz')) setW(420); });

/* raccourcis clavier */
function help(show) {
  let h = document.getElementById('ax-help'); if (h && show !== true) { h.remove(); return; } if (h) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="ax-help" role="dialog" aria-label="Raccourcis clavier"><button type="button" data-axh aria-label="Fermer">×</button><b>Raccourcis clavier</b><dl><dt><kbd>/</kbd></dt><dd>Rechercher une demande</dd><dt><kbd>j</kbd> <kbd>k</kbd></dt><dd>Demande suivante, précédente</dd><dt><kbd>n</kbd></dt><dd>Créer une demande</dd><dt><kbd>r</kbd></dt><dd>Répondre au consultant</dd><dt><kbd>Ctrl</kbd>+<kbd>Entrée</kbd></dt><dd>Envoyer la réponse</dd><dt><kbd>?</kbd></dt><dd>Afficher ou masquer cette aide</dd></dl></div>`);
}
document.addEventListener('click', e => { const bk = e.target.closest('[data-axback]'); if (bk) { e.preventDefault(); e.stopPropagation(); const x = root() && root().querySelector('[data-al="closedet"]'); if (x) x.click(); return; } if (e.target.closest('[data-axkb]')) { e.preventDefault(); e.stopPropagation(); help(); } else if (e.target.closest('[data-axh]')) help(); }, true);
document.addEventListener('keydown', e => {
  const r = root(); if (!shown(r)) return;
  const h = e.target.closest && e.target.closest('#eun-alm .ax-rz'); if (h && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); setW(W + (e.key === 'ArrowRight' ? 24 : -24)); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); if (typing) return;
  if (document.querySelector('#eun-alm .f-ovl, #eun-alm [role="dialog"]')) return;
  const k = e.key;
  if (k === '/') { const q = r.querySelector('[data-al-q]'); if (q) { e.preventDefault(); q.focus(); q.select(); } }
  else if (k === 'j' || k === 'k') { const rows = [...r.querySelectorAll('.f-rows .f-row')]; if (!rows.length) return; e.preventDefault(); const i = rows.findIndex(x => x.classList.contains('on')), n = rows[Math.max(0, Math.min(rows.length - 1, i < 0 ? 0 : i + (k === 'j' ? 1 : -1)))]; if (n && !n.classList.contains('on')) { n.click(); setTimeout(() => { const m = root() && root().querySelector('.f-rows .f-row.on'); if (m) m.scrollIntoView({ block: 'nearest' }); }, 30); } }
  else if (k === 'n') { const b = r.querySelector('[data-al="new"]'); if (b) { e.preventDefault(); b.click(); } }
  else if (k === 'r') { const ta = r.querySelector('.f-col2 textarea, .f-content textarea'); if (ta) { e.preventDefault(); ta.scrollIntoView({ block: 'center' }); ta.focus(); } }
  else if (k === '?') { e.preventDefault(); help(); }
});
})();
