/* =====================================================================
   Eunomia HR · Retour aux pages précédentes
   Mémorise chaque écran visité (vue, fiche, onglet, sous-écran de la
   Gestion du personnel) et affiche un bouton « Retour » en haut de la
   page. Le bouton « précédent » du navigateur et Alt + flèche gauche
   fonctionnent aussi.
   ===================================================================== */
(function () {
'use strict';
if (window.__EUN_BACK) return;
const E = () => window.__EUN;
let last = null, restoring = false, stack = [];
const PROV = [];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const snap = () => { const S = E().S; return { v: S.view, id: S.id ?? null, tab: S.tab ?? null, gp: (window.__GP_API && window.__GP_API.state && window.__GP_API.state()) || '', x: PROV.map(p => { try { return p.get(); } catch (e) { return null; } }) }; };
const label = s => { try { const n = E().NAV.find(x => x[0] === s.v); if (s.v === 'fiche' && s.id != null) { const c = E().C(+s.id); if (c) return (c.prenom || '') + ' ' + (c.nom || ''); } return n && n[1] ? n[1] : 'page précédente'; } catch (e) { return 'page précédente'; } };
function note() {
  try {
    const S = E() && E().S; if (!S) return;
    if (!S.uid && !S.cmode) { stack = []; last = null; btn(); return; }
    const s = snap(), k = JSON.stringify(s);
    if (k === last) { btn(); return; }
    if (restoring) { last = k; btn(); return; }
    if (last) { stack.push(JSON.parse(last)); if (stack.length > 60) stack.shift(); try { history.pushState({ eunb: Date.now() }, ''); } catch (e) {} }
    last = k; btn();
  } catch (e) {}
}
function back() {
  const s = stack.pop(); if (!s) return; restoring = true;
  try {
    const S = E().S;
    if (window.__GP_API && window.__GP_API.restore && s.gp) window.__GP_API.restore(s.gp);
    (s.x || []).forEach((v, i) => { try { PROV[i] && PROV[i].set(v); } catch (e) {} });
    S.tab = s.tab; E().go(s.v, s.id);
    if (S.tab !== s.tab) { S.tab = s.tab; E().render(); }
    last = JSON.stringify(snap());
  } catch (e) { console.error('[BACK]', e); }
  setTimeout(() => { restoring = false; btn(); try { window.scrollTo({ top: 0 }); } catch (e) {} }, 0);
}
function btn() {
  const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
  let b = document.getElementById('eun-back');
  if (!stack.length) { if (b) b.remove(); return; }
  const prev = stack[stack.length - 1], txt = 'Retour : ' + label(prev);
  if (!b || b.parentNode !== main) { if (b) b.remove(); main.insertAdjacentHTML('afterbegin', `<button type="button" id="eun-back" class="eun-back" aria-label="${esc(txt)}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg><span></span></button>`); b = document.getElementById('eun-back'); }
  else if (main.firstElementChild !== b) main.insertBefore(b, main.firstElementChild);
  b.querySelector('span').textContent = txt; b.setAttribute('aria-label', txt);
}
document.addEventListener('click', e => { if (e.target.closest('#eun-back')) { e.preventDefault(); back(); } });
window.addEventListener('popstate', () => { if (stack.length) back(); });
window.addEventListener('eun:render', () => setTimeout(note, 0));
if (!document.getElementById('eun-back-css')) { const s = document.createElement('style'); s.id = 'eun-back-css'; s.textContent = `.eun-back{display:inline-flex;align-items:center;gap:6px;margin:0 0 12px;padding:6px 12px 6px 8px;border:1px solid #D8E3F0;background:#fff;border-radius:999px;font:600 13px system-ui,-apple-system,'Segoe UI',sans-serif;color:#1F63C6;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.eun-back:hover{background:#F2F7FE;border-color:#9DBCE8}.eun-back:focus-visible{outline:2px solid #1F63C6;outline-offset:2px}`; document.head.appendChild(s); }
window.__EUN_BACK = { note, back, size: () => stack.length, reg: (get, set) => PROV.push({ get, set }) };
})();
