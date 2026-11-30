/* =====================================================================
   Eunomia HR · Import et export des données : présentation professionnelle
   Regroupe les fonctions en quatre espaces logiques (Importer, Exporter,
   Intégrations, Pilotage et conformité), affiche les indicateurs clés des
   flux et un fil d'Ariane, et francise les libellés. Aucune fonction
   existante n'est modifiée : les boutons d'origine sont seulement rangés.
   ===================================================================== */
(function () {
'use strict';
if (window.__IXP_LOADED) return; window.__IXP_LOADED = true;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const isRH = () => !!(S().user && S().user.profil_acces === 'RH_ADMIN');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fr = d => d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—';
const frT = d => d ? new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
const nf = n => (+n || 0).toLocaleString('fr-FR');
const LAB = {
  imp: ['Importer des données', 'Fichier CSV ou Excel : contrôle, rejets, puis mise à jour datée des dossiers'],
  exp: ['Exporter des données', 'Extraction au format des modèles d’import'],
  qual: ['Qualité des données', 'Anomalies, doublons et champs manquants à corriger'],
  mon: ['Suivi des traitements', 'Historique des imports et exports, rejets, relances'],
  dash: ['Tableau de bord des flux', 'Volumes, statuts et incidents de toutes les interfaces'],
  xp: ['Export avancé', 'Choix des champs, filtres, Excel, JSON, anonymisation'],
  int: ['Interfaces', 'Paie ADP, DSN, banque, SuccessFactors, annuaire, LMS, mutuelle'],
  sch: ['Planification', 'Exports automatiques, destinataires et chiffrement'],
  map: ['Transcodage', 'Correspondance des codes entre le SIRH et les autres systèmes'],
  rgpd: ['RGPD et archivage', 'Durées de conservation, purge, droit d’accès']
};
const GROUPS = [
  ['imp', 'Importer', 'Alimenter le SIRH', ['imp', 'qual'], 'M12 16V4M7 9l5-5 5 5M4 20h16'],
  ['exp', 'Exporter', 'Extraire et diffuser', ['exp', 'xp', 'sch'], 'M12 4v12M7 11l5 5 5-5M4 20h16'],
  ['int', 'Intégrations', 'Échanger avec les autres systèmes', ['dash', 'int', 'map'], 'M7 7h11l-3-3M17 17H6l3 3'],
  ['gov', 'Pilotage et conformité', 'Tracer, contrôler, protéger', ['mon', 'rgpd'], 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z']
];
const svg = (d, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const keyOf = b => b.classList.contains('ix-tabx') ? b.dataset.id : b.dataset.v;

function kpis() {
  const X = DB().ixp || {}, now = Date.now(), d30 = now - 30 * 864e5, runs = (X.runs || []).filter(r => new Date(r.at).getTime() >= d30), jobs = (X.jobs || []).filter(j => new Date(j.at || j.date || 0).getTime() >= d30);
  const all = runs.length + jobs.length, ok = runs.filter(r => r.st === 'Succès').length + jobs.filter(j => /succ|termin/i.test(j.st || j.status || '')).length;
  const lines = runs.reduce((a, r) => a + (+r.n || 0), 0), ko = runs.reduce((a, r) => a + (+r.ko || 0), 0);
  const C = (DB().collabs || []).filter(c => c.statut !== 'Sorti'), F = ['email', 'adresse', 'ville', 'date_naissance', 'date_embauche', 'intitule_poste', 'code_service', 'salaire_brut_mensuel', 'type_contrat', 'id_manager'];
  const q = C.length ? Math.round(C.reduce((a, c) => a + F.filter(f => c[f] !== undefined && c[f] !== null && c[f] !== '').length / F.length, 0) / C.length * 100) : 100;
  const next = (X.sched || []).filter(s => s.on).map(s => ({ s, t: nextRun(s) })).filter(x => x.t).sort((a, b) => a.t - b.t)[0];
  const last = (X.runs || []).slice().sort((a, b) => new Date(b.at) - new Date(a.at))[0];
  return [
    ['Traitements sur 30 jours', nf(all), all ? Math.round(ok / all * 100) + ' % réussis' : 'aucun traitement', all && ok / all < .9 ? 'w' : 'o', 'mon'],
    ['Lignes échangées', nf(lines), 'sur 30 jours, toutes interfaces', 'i', 'dash'],
    ['Rejets à traiter', nf(ko), ko ? 'lignes en anomalie dans les flux' : 'aucun rejet en attente', ko ? 'n' : 'o', 'dash'],
    ['Qualité du référentiel', q + ' %', 'complétude des 10 champs clés', q < 90 ? 'w' : 'o', 'qual'],
    ['Prochain export planifié', next ? frT(next.t) : '—', next ? next.s.name : 'aucun export actif', 'i', 'sch'],
    ['Dernier flux', last ? frT(last.at) : '—', last ? (last.conn || '').toUpperCase() + ' · ' + last.st : 'aucun flux', last && last.st !== 'Succès' ? 'w' : 'o', 'dash']
  ];
}
function nextRun(s) {
  const [h, m] = String(s.hour || '07:00').split(':').map(Number), n = new Date(); let d = new Date(n.getFullYear(), n.getMonth(), n.getDate(), h || 0, m || 0);
  if (s.freq === 'daily') { if (d <= n) d.setDate(d.getDate() + 1); return d; }
  if (s.freq === 'weekly') { const w = +s.day || 1; while (d.getDay() !== w % 7 || d <= n) d.setDate(d.getDate() + 1); return d; }
  if (s.freq === 'monthly') { d = new Date(n.getFullYear(), n.getMonth(), +s.day || 1, h || 0, m || 0); if (d <= n) d = new Date(n.getFullYear(), n.getMonth() + 1, +s.day || 1, h || 0, m || 0); return d; }
  if (s.freq === 'quarterly') { const mm = Math.floor(n.getMonth() / 3) * 3; d = new Date(n.getFullYear(), mm, +s.day || 1, h || 0, m || 0); while (d <= n) d.setMonth(d.getMonth() + 3); return d; }
  return null;
}
function go(k) {
  const nav = document.querySelector('main nav.sf-acts'); if (!nav) return;
  const b = nav.querySelector(`.ix-tabx[data-id="${k}"]`) || nav.querySelector(`.sf-act[data-v="${k}"]`); if (b) b.click();
  setTimeout(() => { const c = document.querySelector('main .ixp-crumb'); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
}
function onRender() {
  try {
    try { const n = E().NAV.find(x => x[0] === 'imp'); if (n && /Import and Export/i.test(n[1] || '')) { n[1] = 'Import et export des données'; document.querySelectorAll('aside nav [data-v="imp"]').forEach(b => b.childNodes.forEach(t => { if (t.nodeType === 3 && /Import and Export/i.test(t.textContent)) t.textContent = t.textContent.replace(/Import and Export Data/i, 'Import et export des données'); })); } } catch (e) {}
    if (!E() || !S() || !S().user || S().view !== 'imp' || !isRH()) return;
    const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
    const nav = main.querySelector('nav.sf-acts'); if (!nav) return; css();
    /* titre et libellés en français */
    const h1 = main.querySelector('.pa-hero h1, .pa-hero h2'); if (h1 && /Import and Export Data/i.test(h1.textContent)) h1.childNodes.forEach(n => { if (n.nodeType === 3) n.textContent = n.textContent.replace(/Import and Export Data/i, 'Import et export des données'); });
    const conf = main.querySelector('.gt-conf'); if (conf) conf.classList.add('ixp-conf');
    const btns = [...nav.querySelectorAll('button.sf-act')];
    btns.forEach(b => { const k = keyOf(b), L = LAB[k]; if (!L) return; const bb = b.querySelector('b'), sm = b.querySelector('small'); if (bb && bb.textContent !== L[0]) bb.textContent = L[0]; if (sm && sm.textContent !== L[1]) sm.textContent = L[1]; });
    /* regroupement en quatre espaces */
    nav.classList.add('ixp-nav'); nav.querySelectorAll(':scope > .ix-sepl').forEach(x => x.remove());
    let wrap = nav.querySelector('.ixp-groups');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'ixp-groups'; wrap.innerHTML = GROUPS.map(([g, t, d, , ic]) => `<section class="ixp-g" data-g="${g}"><header><span class="ixp-gi">${svg(ic, 18)}</span><div><b>${esc(t)}</b><small>${esc(d)}</small></div></header><div class="ixp-gl"></div></section>`).join(''); nav.appendChild(wrap); }
    GROUPS.forEach(([g, , , keys]) => { const box = wrap.querySelector(`[data-g="${g}"] .ixp-gl`); keys.forEach(k => { const b = btns.find(x => keyOf(x) === k); if (b && b.parentNode !== box) box.appendChild(b); }); });
    const active = btns.find(b => b.classList.contains('on')), ak = active ? keyOf(active) : 'imp';
    wrap.querySelectorAll('.ixp-g').forEach(s => s.classList.toggle('on', !!s.querySelector('.sf-act.on')));
    /* indicateurs */
    main.querySelectorAll('.ixp-kpi, .ixp-crumb').forEach(x => x.remove());
    nav.insertAdjacentHTML('beforebegin', `<section class="ixp-kpi" aria-label="Indicateurs des flux">${kpis().map(([l, v, s, k, to]) => `<button type="button" class="ixp-k ${k}" data-ixp="${to}"><small>${esc(l)}</small><b>${esc(v)}</b><span>${esc(s)}</span></button>`).join('')}</section>`);
    /* fil d'Ariane de la section ouverte */
    const g = GROUPS.find(x => x[3].includes(ak)), L = LAB[ak] || ['', ''];
    nav.insertAdjacentHTML('afterend', `<div class="ixp-crumb"><span>${esc(g ? g[1] : '')}</span>${svg('M9 6l6 6-6 6', 14)}<b>${esc(L[0])}</b><small>${esc(L[1])}</small></div>`);
  } catch (err) { console.error('[IXP]', err); }
}
document.addEventListener('click', e => { const t = e.target.closest('[data-ixp]'); if (!t) return; e.preventDefault(); go(t.getAttribute('data-ixp')); });
window.addEventListener('eun:render', () => setTimeout(onRender, 0));
/* mémorise la section ouverte pour le bouton Retour */
const regBack = () => { if (!window.__EUN_BACK || !window.__EUN_BACK.reg) return setTimeout(regBack, 200); window.__EUN_BACK.reg(() => S().view === 'imp' ? [S().sf && S().sf.act, window.__IX_API && window.__IX_API.tab ? window.__IX_API.tab() : null] : null, v => { if (!v) return; if (S().sf && v[0]) S().sf.act = v[0]; if (window.__IX_API && window.__IX_API.setTab) window.__IX_API.setTab(v[1]); }); };
regBack();
if (window.__EUN) setTimeout(onRender, 0);
function css() {
  if (document.getElementById('ixp-css')) return; const s = document.createElement('style'); s.id = 'ixp-css';
  s.textContent = `
main .ixp-conf{padding:8px 12px!important;font-size:12.5px!important;margin-bottom:14px!important}
main .ixp-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;margin:0 0 16px}
main .ixp-k{display:flex;flex-direction:column;gap:3px;text-align:left;background:#fff;border:1px solid #D8E3F0;border-left:4px solid #1F63C6;border-radius:12px;padding:12px 14px;cursor:pointer;font:inherit;color:#102A43;min-width:0}
main .ixp-k:hover{box-shadow:0 6px 18px rgba(16,42,67,.08);border-color:#9DBCE8}main .ixp-k small{font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#52667F}main .ixp-k b{font-size:21px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}main .ixp-k span{font-size:12px;color:#52667F;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
main .ixp-k.o{border-left-color:#15803D}main .ixp-k.w{border-left-color:#D97706}main .ixp-k.n{border-left-color:#B42318}main .ixp-k.n b{color:#B42318}
main nav.sf-acts.ixp-nav{display:block!important;margin-bottom:14px}
main .ixp-groups{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
main .ixp-g{background:#fff;border:1px solid #D8E3F0;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}main .ixp-g.on{border-color:#1F63C6;box-shadow:0 0 0 3px #E3EDFB}
main .ixp-g header{display:flex;gap:10px;align-items:center;padding:2px 4px 8px;border-bottom:1px solid #EEF2F7}main .ixp-g header>div{display:flex;flex-direction:column;min-width:0}main .ixp-g header b{font-size:14.5px;color:#102A43}main .ixp-g header small{font-size:11.5px;color:#52667F}
main .ixp-gi{flex:none;width:32px;height:32px;border-radius:9px;background:#102A43;color:#fff;display:grid;place-items:center}main .ixp-g.on .ixp-gi{background:#1F63C6}
main .ixp-gl{display:flex;flex-direction:column;gap:4px}
main .ixp-gl .sf-act{display:flex!important;align-items:flex-start!important;gap:10px!important;width:100%!important;min-height:0!important;padding:9px 10px!important;border:1px solid transparent!important;border-radius:10px!important;background:transparent!important;box-shadow:none!important;text-align:left!important;margin:0!important}
main .ixp-gl .sf-act:hover{background:#F5F8FD!important}main .ixp-gl .sf-act.on{background:#EEF4FD!important;border-color:#9DBCE8!important}
main .ixp-gl .sf-act .sf-ai{flex:none;width:28px!important;height:28px!important;border-radius:8px!important;display:grid!important;place-items:center!important;background:#F1F5FA!important;color:#1F63C6!important}main .ixp-gl .sf-act .sf-ai svg{width:16px;height:16px}main .ixp-gl .sf-act.on .sf-ai{background:#1F63C6!important;color:#fff!important}
main .ixp-gl .sf-act b{font-size:13.5px!important;display:block}main .ixp-gl .sf-act small{font-size:11.5px!important;line-height:1.35!important;display:block;color:#52667F!important}
main .ixp-crumb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:4px 0 12px;padding:10px 14px;background:#F5F8FD;border:1px solid #E1EAF6;border-radius:10px;color:#52667F;font-size:13px;scroll-margin-top:80px}main .ixp-crumb b{color:#102A43;font-size:14px}main .ixp-crumb small{flex-basis:100%;font-size:12px}
@media (min-width:700px){main .ixp-crumb small{flex-basis:auto;margin-left:6px}main .ixp-crumb small::before{content:"·";margin-right:8px}}
@media (max-width:1180px){main .ixp-groups{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:640px){main .ixp-groups{grid-template-columns:1fr}}`;
  document.head.appendChild(s);
}
})();
