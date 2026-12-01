/* Eunomia HR · téléchargements : tous les exports passent par la fonction
   de téléchargement de la plateforme, disponible pour toute personne qui
   ouvre le lien (pas seulement les membres), avec repli navigateur. */
(function () {
'use strict';
if (window.__EUN_SAVE) return;
const LG = () => (document.documentElement.lang || 'fr').slice(0, 2);
const T = (fr, en, de) => LG() === 'en' ? en : LG() === 'de' ? de : fr;
const toast = (m, k) => { try { window.__EUN.toast(m, k || 'o'); } catch (e) {} };
let P = null;
const cap = () => P || (P = (window.claude && typeof window.claude.use === 'function') ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : Promise.resolve(null));
cap(); // résolu dès le chargement, pour que le clic n'attende pas
// Les exports de l'application (bouton PowerPoint de chaque page, rapports…) passent par window.__EUN_DL :
// on les redirige vers __EUN_SAVE pour qu'ils gardent leur type (.pptx et non .zip) et la fenêtre adaptée sur tablette et mobile.
const SHIM = { save: o => Promise.resolve(window.__EUN_SAVE(o && o.filename, o && o.data)).then(ok => ({ status: ok ? 'handled' : 'declined' })) };
window.__EUN_DL = Promise.resolve(SHIM);
const viaLink = (name, blob) => { try { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); return true; } catch (e) { return false; } };
const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const viaTop = (name, blob) => { try { const t = window.top, d = t.document; if (!d || !d.body) return false; const u = t.URL.createObjectURL(blob), a = d.createElement('a'); a.href = u; a.download = name; a.rel = 'noopener'; a.style.display = 'none'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(() => { try { t.URL.revokeObjectURL(u); } catch (e) {} }, 15000); return true; } catch (e) { return false; } };
const MIMES = { pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pdf: 'application/pdf', csv: 'text/csv;charset=utf-8', zip: 'application/zip', json: 'application/json', txt: 'text/plain;charset=utf-8', md: 'text/markdown;charset=utf-8' };
// fichier typé d'après son extension : le navigateur garde le nom et l'extension (.pptx, .pdf…) au lieu de le traiter comme une archive .zip
const typed = (name, blob) => { const ext = (String(name).split('.').pop() || '').toLowerCase(), t = MIMES[ext] || blob.type || 'application/octet-stream'; try { return new File([blob], name, { type: t, lastModified: Date.now() }); } catch (e) { return blob.type === t ? blob : new Blob([blob], { type: t }); } };
const isMobile = (() => { try { return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch (e) { return false; } })();
const canShareFile = f => { try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
const helpDlg = (name, file, why) => { try {
  const old = document.getElementById('eun-dlhelp'); if (old) old.remove();
  const u = URL.createObjectURL(file), w = document.createElement('div'); w.id = 'eun-dlhelp';
  const ext = (name.split('.').pop() || '').toLowerCase(), app = ext === 'pptx' ? 'PowerPoint' : ext === 'docx' ? 'Word' : ext === 'xlsx' ? 'Excel' : ext === 'pdf' ? T('votre lecteur PDF', 'your PDF reader', 'Ihrem PDF-Reader') : T('l’application adaptée', 'the right app', 'der passenden App');
  const share = canShareFile(file);
  const btn = 'display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 16px;border-radius:9px;font-weight:600;font-size:14px;text-decoration:none;cursor:pointer;';
  w.setAttribute('style', 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif');
  w.innerHTML = '<div role="dialog" aria-modal="true" style="background:#fff;border-radius:16px;max-width:460px;width:92%;padding:22px 22px 18px;box-shadow:0 20px 50px rgba(0,0,0,.25);color:#1D2D3E"><div style="font-size:17px;font-weight:700;margin-bottom:6px">' + T('Votre fichier est prêt', 'Your file is ready', 'Ihre Datei ist bereit') + '</div><div style="font-size:13px;color:#556B82;margin-bottom:4px;word-break:break-all">' + name.replace(/</g, '') + '</div><div style="font-size:13.5px;line-height:1.5;color:#556B82;margin:10px 0 16px">' + (why === 'mobile' ? T('Touchez « Ouvrir dans ', 'Tap “Open in ', 'Tippen Sie auf „Öffnen in ') + app + T(' » pour l’ouvrir directement, ou « Télécharger » pour l’enregistrer dans vos fichiers.', '” to open it, or “Download” to save it.', '“ oder „Herunterladen“.') : T('Si le téléchargement n’a pas démarré, cliquez sur « Télécharger » ou ouvrez Eunomia dans un nouvel onglet.', 'If the download did not start, click Download or open Eunomia in a new tab.', 'Falls der Download nicht startet, auf „Herunterladen“ klicken.')) + '</div><div style="display:flex;flex-direction:column;gap:8px">' + (share ? '<button type="button" id="eun-dlh-share" style="' + btn + 'border:0;background:#0A6ED1;color:#fff">' + T('Ouvrir dans ', 'Open in ', 'Öffnen in ') + app + '</button>' : '') + '<a id="eun-dlh-get" href="' + u + '" download="' + name.replace(/"/g, '') + '" style="' + btn + (share ? 'border:1px solid #D5DADD;color:#0A6ED1;background:#fff' : 'background:#0A6ED1;color:#fff') + '">' + T('Télécharger', 'Download', 'Herunterladen') + '</a>' + (why === 'frame' ? '<a href="' + location.href.split('#')[0] + '" target="_blank" rel="noopener" style="' + btn + 'border:1px solid #D5DADD;color:#0A6ED1;background:#fff">' + T('Ouvrir Eunomia dans un nouvel onglet', 'Open Eunomia in a new tab', 'Eunomia in neuem Tab öffnen') + '</a>' : '') + '<button type="button" id="eun-dlh-x" style="' + btn + 'border:0;background:transparent;color:#556B82">' + T('Fermer', 'Close', 'Schließen') + '</button></div></div>';
  document.body.appendChild(w);
  const sh = w.querySelector('#eun-dlh-share'); if (sh) sh.addEventListener('click', () => { navigator.share({ files: [file], title: name }).catch(() => {}); });
  w.addEventListener('click', e => { if (e.target === w || e.target.id === 'eun-dlh-x') { w.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } });
} catch (e) {} };
const outside = (name, file) => { if (isMobile) { helpDlg(name, file, 'mobile'); return true; } if (inFrame) { if (viaTop(name, file)) return true; viaLink(name, file); helpDlg(name, file, 'frame'); return true; } viaLink(name, file); return true; };
const clean = n => String(n || 'export').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 200);
window.__EUN_SAVE = function (name, data, mime) {
  name = clean(name);
  const raw = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
  if (!raw.size) { toast(T('Fichier vide : rien à télécharger.', 'Empty file.', 'Leere Datei.'), 'w'); return Promise.resolve(false); }
  const file = typed(name, raw);
  return cap().then(d => {
    if (!d) return outside(name, file);
    return d.save({ filename: name, data: file }).then(r => { if (r && r.status === 'saved') toast(T('Fichier téléchargé : ', 'File downloaded: ', 'Datei geladen: ') + name); return true; }).catch(e => {
      const c = e && e.code;
      if (c === 'declined') return false;
      if (c === 'rate_limited') { toast(T('Une demande de téléchargement est déjà ouverte.', 'A download prompt is already open.', 'Download-Dialog bereits offen.'), 'w'); return false; }
      if (c === 'rejected_extension' || c === 'extension_not_enabled') { toast(T('Ce format ne peut pas être téléchargé depuis cette vue.', 'This format cannot be downloaded here.', 'Format hier nicht verfügbar.'), 'w'); return false; }
      return outside(name, file);
    });
  });
};
})();
/* =====================================================================
   Eunomia HR · Menu principal ☰ (remplace la barre latérale)
   La barre latérale de l'application est masquée ; ses rubriques
   (Général, Personnel, Temps, Talents…) et ses entrées sont reprises dans
   un menu déroulant ouvert depuis le bouton ☰ en haut à gauche, sur le
   modèle des suites SIRH. Les entrées déclenchent les boutons d'origine :
   droits, compteurs et navigation de l'application restent les siens.
   ===================================================================== */
(function () {
'use strict';
if (window.__EUN_MENU) return;
const LG = () => { const l = (document.documentElement.lang || 'fr').slice(0, 2); return ['fr', 'en', 'de'].includes(l) ? l : 'fr'; };
const L3 = (fr, en, de) => ({ fr, en, de })[LG()];
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const E = () => window.__EUN;
const user = () => { try { return E().S.user; } catch (e) { return null; } };
const OURS = '#em-app,#eun-alm,#eun-bi,#eun-oc,#eun-dk,#eun-oc-modal,#eun-dk-m,#eun-oc-det,#eun-acc,.em-panel,#em-app';
const SV = 'viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  chev: `<svg ${SV}><path d="M9 6l6 6-6 6"/></svg>`, down: `<svg ${SV}><path d="M6 9l6 6 6-6"/></svg>`,
  burger: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  dot: `<svg ${SV}><circle cx="12" cy="12" r="2"/></svg>`,
  home: `<svg ${SV}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`
};

/* ---------------- lecture de la barre latérale d'origine ---------------- */
const sidebar = () => { const f = sidebarColumn(); return f ? f.col : ([...document.querySelectorAll('aside,nav')].find(a => !a.closest(OURS) && a.querySelector('button.nv')) || null); };
const cleanLabel = t => String(t || '').replace(/\s+/g, ' ').replace(/\s*\d+\s*$/, '').trim();
function isHeader(e) {
  if (e.closest(OURS) || e.classList.contains('nv') || e.closest('button.nv') || e.querySelector('button.nv')) return false;
  if (!(e.tagName === 'BUTTON' || e.getAttribute('role') === 'button' || e.hasAttribute('aria-expanded') || e.hasAttribute('data-a'))) return false;
  const t = cleanLabel(e.textContent);
  if (t.length < 3 || t.length > 40 || /[()·:]/.test(t) || /eunomia/i.test(t)) return false;
  return /^[\p{L}'’ &\-]+$/u.test(t);
}
const CACHE = new Map(); // libellé de rubrique → entrées vues
let order = [];
let harvested = new Set(), harvesting = false;
function itemOf(b) {
  const sp = [...b.querySelectorAll('span,b,strong')].map(x => x.textContent.trim()).filter(t => t && !/^\d+$/.test(t));
  const label = cleanLabel(sp.length ? sp.sort((a, c) => c.length - a.length)[0] : b.textContent);
  const badge = (b.querySelector('.rx-pill,.dk-badge,.badge,.pill,[class*="badge"]') || {}).textContent || (String(b.textContent).match(/(\d+)\s*$/) || [])[1] || '';
  const svg = b.querySelector('svg');
  return { label, v: b.dataset.v || '', a: b.dataset.a || '', id: b.dataset.id || '', dk: b.hasAttribute('data-eun-dk'), oc: b.hasAttribute('data-eun-oc') || b.dataset.v === 'orga', icon: svg ? svg.outerHTML : '', badge: String(badge).trim(), on: b.classList.contains('on') || b.classList.contains('active') || b.getAttribute('aria-current') === 'page' };
}
function read() {
  const sb = sidebar(); if (!sb) return false;
  let cur = L3('Général', 'General', 'Allgemein'); const seen = new Map();
  const push = (g, it) => { if (!seen.has(g)) seen.set(g, []); if (!seen.get(g).some(x => x.label === it.label && x.v === it.v)) seen.get(g).push(it); };
  sb.querySelectorAll('*').forEach(e => {
    if (e.matches('button.nv')) push(cur, itemOf(e));
    else if (isHeader(e)) { cur = cleanLabel(e.textContent); if (!seen.has(cur)) seen.set(cur, []); }
  });
  if (seen.size) order = [...seen.keys()].concat(order.filter(k => !seen.has(k)));
  seen.forEach((items, g) => { if (items.length || !CACHE.has(g)) CACHE.set(g, items); });
  // l'entrée « Tickets SIRH » n'existe que dans Général et seulement pour les RH
  const isRH = () => { const u = user(); return !!u && u.profil_acces === 'RH_ADMIN'; };
  /* rubriques réservées : HR Future Lab et Administration SIRH pour les RH, Pilotage pour RH et managers */
  { const u = user(), pr = u ? u.profil_acces : ''; CACHE.forEach((items, g) => { const n = String(g).toLowerCase(); if ((/future lab|administration sirh|hris admin|sirh-admin/.test(n) && pr !== 'RH_ADMIN') || (/^pilotage|^steering|^steuerung/.test(n) && pr === 'COLLABORATEUR')) CACHE.delete(g); }); order = order.filter(g => CACHE.has(g)); }
  CACHE.forEach((items, g, i) => { const first = order[0]; CACHE.set(g, items.filter(x => !(x.dk || /tickets sirh|hris tickets|hris-tickets/i.test(x.label)) || (g === first && isRH()))); });
  return true;
}
let lastUid = null;
const isRHu = () => { const u = user(); return !!u && u.profil_acces === 'RH_ADMIN'; };
function harvest() { // ouvre une fois chaque rubrique repliée pour connaître ses entrées
  const sb = sidebar(); if (!sb || harvesting) return;
  { const u = user(), k = u ? u.id + ':' + u.profil_acces : null; if (k !== lastUid) { lastUid = k; CACHE.clear(); order = []; harvested = new Set(); } } /* changement de profil : on repart de zéro */
  harvesting = true;
  try {
    read();
    const labels = [...new Set([...sb.querySelectorAll('*')].filter(isHeader).map(h => cleanLabel(h.textContent)))];
    labels.forEach(g => {
      const key = (user() ? user().id : '') + '|' + LG() + '|' + g;
      if (harvested.has(key)) return; harvested.add(key);
      if ((CACHE.get(g) || []).length) return;
      const cur = sidebar(), h = cur && [...cur.querySelectorAll('*')].find(e => isHeader(e) && cleanLabel(e.textContent) === g); // élément frais après chaque rendu
      if (!h || h.getAttribute('aria-expanded') === 'true') return;
      try { h.click(); } catch (e) {}
      read();
    });
  } finally { harvesting = false; }
}

/* ---------------- menu ---------------- */
const st = { open: false, host: 'app', exp: {}, ocSub: true };
const CSS = `.em-wrap{position:relative;display:inline-flex;align-items:center;gap:8px}
.em-btn{width:36px;height:34px;border:1px solid rgba(255,255,255,.35);border-radius:6px;background:rgba(255,255,255,.12);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0;flex:none}
.em-btn:hover,.em-btn[aria-expanded="true"]{background:rgba(255,255,255,.26)}
.em-btn:focus-visible,.em-logo:focus-visible{outline:3px solid #FFC72C;outline-offset:2px}
.em-app .em-btn{background:#fff;color:#0F2A4C;border:1px solid #C9D6E6;height:40px;width:42px;border-radius:10px}
.em-app .em-btn:hover,.em-app .em-btn[aria-expanded="true"]{background:#EEF4FF}
.em-app{margin-right:12px;flex:none}
.em-logo{display:inline-flex;align-items:center;gap:8px;border:0;background:transparent;cursor:pointer;padding:4px 8px;border-radius:8px;font:800 18px 'IBM Plex Sans',system-ui,sans-serif;color:#0F2A4C;white-space:nowrap}
.em-logo i{width:30px;height:30px;border-radius:8px;background:#1F63C6;color:#FFC72C;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:15px}
.em-logo:hover{background:#EEF4FF}
.em-panel{position:fixed;top:56px;left:8px;z-index:95;width:290px;overflow:auto;background:#fff;border:1px solid #9DB0C8;border-radius:8px;box-shadow:0 18px 44px rgba(15,42,76,.3);padding:6px 0;font-family:'IBM Plex Sans',system-ui,sans-serif;color:#102A43;text-align:left}
.em-tip{position:absolute;left:4px;top:calc(100% + 1px);z-index:96;background:#fff;border:1px solid #475467;color:#102A43;font:11.5px 'IBM Plex Sans',system-ui,sans-serif;padding:1px 6px;border-radius:2px;pointer-events:none}
.em-it{display:flex;align-items:center;gap:12px;width:100%;border:0;background:transparent;padding:8px 16px;font:600 14.5px 'IBM Plex Sans',system-ui,sans-serif;color:#102A43;cursor:pointer;text-align:left}
.em-it svg{flex:none;width:18px;height:18px}
.em-it .lb{flex:1}
.em-it .tr{color:#334E68;display:grid;place-items:center}
.em-it:hover,.em-it:focus-visible{background:#EEF4FF;outline:none}
.em-it.g{font-weight:700;letter-spacing:.01em}
.em-sub{display:flex;align-items:center;gap:10px;width:calc(100% - 16px);margin:1px 8px;border:0;background:transparent;padding:7px 12px 7px 22px;font:400 14px 'IBM Plex Sans',system-ui,sans-serif;color:#102A43;cursor:pointer;text-align:left;border-radius:6px}
.em-sub svg{flex:none;width:17px;height:17px;color:#334E68}
.em-sub .lb{flex:1}
.em-sub.l2{padding-left:50px}
.em-sub:hover,.em-sub:focus-visible{background:#EEF4FF;outline:none}
.em-sub.on{background:#53C1D8;color:#0F2A4C;font-weight:500;box-shadow:inset 4px 0 0 #1F8FA8}
.em-bd{min-width:20px;padding:0 6px;border-radius:999px;background:#D92D20;color:#fff;font-size:11px;font-weight:700;text-align:center;line-height:18px}
.em-ft{display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-top:1px solid #E4EBF5;margin-top:6px;padding:8px 16px 4px;font:12.5px 'IBM Plex Sans',system-ui,sans-serif;color:#52667F}
.em-ft button{border:1px solid #C9D6E6;background:#fff;border-radius:999px;padding:3px 10px;font:600 12.5px 'IBM Plex Sans',system-ui,sans-serif;color:#174C9A;cursor:pointer}
.em-ft button.on{background:#1F63C6;color:#fff;border-color:#1F63C6}`;
function ensureCss() { if (document.getElementById('em-css')) return; const s = document.createElement('style'); s.id = 'em-css'; s.textContent = CSS; document.head.appendChild(s); }
const OC_TABS = () => { const u = window.__EUN && window.__EUN.S && window.__EUN.S.user, L = OC_TABS0(); return u && u.profil_acces === 'COLLABORATEUR' ? L.slice(0, 1) : L; };
const OC_TABS0 = () => [['people', L3('Organigramme', 'Org chart', 'Organigramm')], ['pos', L3('Organigramme des postes', 'Position org chart', 'Stellenorganigramm')], ['struct', L3('Structure de l’entreprise', 'Company structure overview', 'Unternehmensstruktur')], ['dir', L3('Annuaire', 'Directory', 'Verzeichnis')], ['res', L3('Ressources', 'Resources', 'Ressourcen')]];
const titleCase = s => { const t = String(s).toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
function isRH() { try { return !!(window.__PF_API && window.__PF_API.canSee()); } catch (e) { return false; } }
function footerButtons() { // langue et autres réglages placés en bas de l'ancienne barre latérale
  const sb = sidebar(); if (!sb) return [];
  return [...sb.querySelectorAll('button')].filter(b => !b.classList.contains('nv') && !isHeader(b) && /^(fr|en|de)$/i.test(b.textContent.trim())).map(b => ({ t: b.textContent.trim().toUpperCase(), on: b.classList.contains('on') || b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-current') === 'true' || norm(b.textContent) === LG() }));
}
function panelHTML(act) {
  read();
  const ocOpen = !!document.getElementById('eun-oc'), dkOpen = !!document.getElementById('eun-dk');
  const first = order[0];
  const biOk = window.__BI_API && window.__BI_API.canSee(), biOpen = !!document.getElementById('eun-bi');
  const withBI = g => { const items = (CACHE.get(g) || []).map(it => /power ?bi/i.test(it.label) ? Object.assign({}, it, { bi: 1 }) : it); return items; };
  const _pr = (user() || {}).profil_acces || '';
  const roleOK = g => { const n = String(g).toLowerCase(); if (_pr !== 'RH_ADMIN' && /future lab|administration sirh|hris admin|sirh-admin/.test(n)) return false; if (_pr === 'COLLABORATEUR' && /^(pilotage|steering|steuerung)/.test(n)) return false; return true; };
  const visG = order.filter(g => roleOK(g) && (CACHE.get(g) || []).length);
  const biG = visG.find(g => /pilotage|steuerung|analytics|reporting/i.test(g)) || visG[visG.length - 1];
  const groups = visG.map((g, gi) => {
    let items = withBI(g).filter(x => !(x.dk || /tickets sirh|hris tickets|hris-tickets/i.test(x.label)));
    if (gi === 0 && window.__DK_API && window.__DK_API.canSee()) { const wi = items.findIndex(x => x.v === 'wf'); const tk = { label: L3('Tickets SIRH', 'HRIS tickets', 'HRIS-Tickets'), dk: 1, badge: String(window.__DK_API.pending() || ''), icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/></svg>' }; items.splice(wi >= 0 ? wi + 1 : items.length, 0, tk); }
    if (gi === 0 && window.__ALM_API && window.__ALM_API.canSee()) { const ti = items.findIndex(x => x.dk); items.splice(ti >= 0 ? ti + 1 : items.length, 0, { label: L3('Ticket Consultants SAP', 'SAP Consultant Tickets', 'SAP-Berater-Tickets'), alm: 1, badge: String(window.__ALM_API.pending() || ''), icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 6a4 4 0 0 1 8 0v2H8zM6 10h12v6a6 6 0 0 1-12 0zM3 12h3M18 12h3"/></svg>' }); } if (biOk && g === biG && !items.some(x => x.bi)) items = items.concat([{ label: L3('Analytics RH (Power BI)', 'HR analytics (Power BI)', 'HR-Analytics (Power BI)'), bi: 1, icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 20V12M10 20V8M15 20v-5M20 20V4"/></svg>' }]);
    if (gi === 0 && window.__PF_API && window.__PF_API.canSee()) { const ai = items.findIndex(x => x.alm || x.dk); items.splice(ai >= 0 ? ai + 1 : items.length, 0, { label: L3('Dossier collaborateur', 'Employee file', 'Mitarbeiterakte'), pf: 1, icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/></svg>' }); }
    items = items.filter(x => !x.bi || biOk);
    if (_pr === 'RH_ADMIN') { const ci = items.findIndex(x => x.v === 'collabs'); if (ci >= 0 && !items.some(x => x.gpadm)) items.splice(ci + 1, 0, { label: L3('Gestion administrative', 'HR administration', 'Personalverwaltung'), gpadm: 1, icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>' }); }
    if (g === biG && _pr === 'RH_ADMIN') items.push({ label: L3('Présentation COMEX', 'Executive committee deck', 'Vorstandspräsentation'), cx: 1, icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 13l3-3 2 2 4-4"/></svg>' });
    const open = st.exp[g] != null ? st.exp[g] : gi === 0;
    const rows = open ? items.map(it => {
      if (it.oc) { const sub = st.ocSub; return `<button type="button" class="em-sub" data-em="ocsub" aria-expanded="${sub}">${it.icon || I.dot}<span class="lb">${esc(it.label)}</span>${sub ? I.down : I.chev}</button>${sub ? OC_TABS().map(([k, l]) => `<button type="button" class="em-sub l2${ocOpen && act.oc === k ? ' on' : ''}" data-em="oc" data-k="${k}">${esc(l)}</button>`).join('') : ''}`; }
      if (it.pf) return `<button type="button" class="em-sub${document.getElementById('eun-pf') ? ' on' : ''}" data-em="pf">${it.icon}<span class="lb">${esc(it.label)}</span></button>`;
      if (it.alm) return `<button type="button" class="em-sub${document.getElementById('eun-alm') ? ' on' : ''}" data-em="alm">${it.icon}<span class="lb">${esc(it.label)}</span>${it.badge && it.badge !== '0' ? `<span class="em-bd" style="background:#1C5A9A">${esc(it.badge)}</span>` : ''}</button>`;
      if (it.gpadm) return `<button type="button" class="em-sub${E().S.view === 'collabs' && window.__GP_TAB && window.__GP_TAB() === 'adm' ? ' on' : ''}" data-em="gpadm">${it.icon}<span class="lb">${esc(it.label)}</span></button>`;
      if (it.cx) return `<button type="button" class="em-sub" data-em="cx">${it.icon}<span class="lb">${esc(it.label)}</span></button>`;
      if (it.bi) return `<button type="button" class="em-sub${biOpen ? ' on' : ''}" data-em="bi">${it.icon || I.dot}<span class="lb">${esc(it.label)}</span></button>`;
      const on = it.dk ? dkOpen : !ocOpen && !dkOpen && !biOpen && it.on;
      return `<button type="button" class="em-sub${on ? ' on' : ''}" data-em="nv" data-v="${esc(it.v)}" data-l="${esc(it.label)}"${it.dk ? ' data-dk="1"' : ''}>${it.icon || I.dot}<span class="lb">${esc(it.label)}</span>${it.badge ? `<span class="em-bd">${esc(it.badge)}</span>` : ''}</button>`;
    }).join('') : '';
    return `<button type="button" class="em-it g" data-em="grp" data-g="${esc(g)}" aria-expanded="${open}"><span class="lb">${esc(titleCase(g))}</span><span class="tr">${open ? I.down : I.chev}</span></button>${rows}`;
  }).join('');
  const fb = footerButtons();
  return `<div class="em-panel" role="menu" aria-label="${esc(L3('Menu principal', 'Main menu', 'Hauptmenü'))}">${groups || `<button type="button" class="em-it" data-em="home">${I.home}<span class="lb">${esc(L3('Accueil', 'Home', 'Startseite'))}</span></button>`}${fb.length ? `<div class="em-ft">${esc(L3('Langue', 'Language', 'Sprache'))}${fb.map(b => `<button type="button" class="${b.on ? 'on' : ''}" data-em="lang" data-k="${esc(b.t)}">${esc(b.t)}</button>`).join('')}</div>` : ''}</div>`;
}
function html(where, act) {
  ensureCss();
  const open = st.open && st.host === where;
  return `<span class="em-wrap"><button type="button" class="em-btn" data-em="tog" data-h="${where}" aria-haspopup="true" aria-expanded="${open}" aria-label="${esc(L3('Menu', 'Menu', 'Menü'))}" title="${esc(L3('Menu', 'Menu', 'Menü'))}">${I.burger}</button>${open ? `<span class="em-tip">${esc(L3('Menu', 'Menu', 'Menü'))}</span>` + panelHTML(act || {}) : ''}</span>`;
}
const repaint = {};
function place() {
  document.querySelectorAll('.em-panel').forEach(p => { const b = p.parentElement && p.parentElement.querySelector('.em-btn'); if (!b) return; const r = b.getBoundingClientRect(); p.style.left = Math.max(8, r.left - 4) + 'px'; p.style.top = (r.bottom + 6) + 'px'; p.style.maxHeight = Math.max(200, visH() - r.bottom - 16) + 'px'; });
}
/* hauteur réellement visible (tablette et mobile : barre du navigateur déduite) */
function visH() { const v = window.visualViewport; return Math.min(window.innerHeight, v && v.height ? v.height : window.innerHeight); }
['resize', 'orientationchange'].forEach(ev => window.addEventListener(ev, () => requestAnimationFrame(place)));
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => requestAnimationFrame(place));
/* défilement fluide au doigt : menu, tickets SIRH et tickets consultants SAP */
(function touchCss() {
  if (document.getElementById('eun-touch-css')) return;
  const st = document.createElement('style'); st.id = 'eun-touch-css';
  st.textContent = `
.em-panel{overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}
html body #eun-alm,html body #eun-dk{height:100vh;height:100dvh;bottom:auto}
html body #eun-dk .dk-body,html body #eun-alm .f-opsc,html body #eun-alm .f-aside,html body #eun-alm .f-list{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
html body #eun-dk .dk-body{padding-bottom:calc(48px + env(safe-area-inset-bottom,0px))}
@media (max-width:1100px){html body #eun-alm .f-fcl.two{grid-template-columns:1fr!important}}
@media (max-width:1100px),(pointer:coarse) and (max-width:1400px){
 html body #eun-alm{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
 html body #eun-alm .f-shell{position:sticky;top:0;z-index:30}
 html body #eun-alm .f-fcl,html body #eun-alm .f-list,html body #eun-alm .f-op,html body #eun-alm .f-obody,html body #eun-alm .f-opsc,html body #eun-alm .f-aside,html body #eun-alm .f-col1,html body #eun-alm .f-col2{overflow:visible!important;min-height:auto!important;max-height:none!important;flex:none!important}
 html body #eun-alm .f-fcl{padding-bottom:calc(48px + env(safe-area-inset-bottom,0px))!important}
 html body #eun-alm .f-fcl,html body #eun-alm .f-fcl.two{grid-template-columns:minmax(0,1fr)!important}html body #eun-alm .f-col2,html body #eun-alm .f-op,html body #eun-alm .f-obody>*{min-width:0!important;max-width:100%}html body #eun-alm .f-fcl.two .f-col1{display:none!important}
 html body #eun-alm .f-obody{grid-template-columns:minmax(0,1fr)!important}
 html body #eun-alm .f-aside{border-left:0!important;border-top:1px solid var(--fbl2,#E5E9EC)}
}`;
  (document.head || document.documentElement).appendChild(st);
})();
function rp(h) { (repaint[h] || (() => {}))(); requestAnimationFrame(place); }

/* ---------------- navigation ---------------- */
function closeOverlays() { if (window.__OC_API) window.__OC_API.close(); if (window.__DK_API) window.__DK_API.close(); if (window.__BI_API) window.__BI_API.close(); if (window.__ALM_API) window.__ALM_API.close(); if (window.__PF_API) window.__PF_API.close(); }
function clickOriginal(v, label, dk) {
  const sb = sidebar();
  const find = () => sb && [...sb.querySelectorAll('button.nv')].find(b => (dk ? b.hasAttribute('data-eun-dk') : (v ? b.dataset.v === v : true)) && (!label || cleanLabel(itemOf(b).label) === label || dk));
  let b = find();
  if (!b && sb) { // rubrique repliée : on la rouvre pour retrouver l'entrée
    const g = order.find(k => (CACHE.get(k) || []).some(x => x.label === label));
    const h = g && [...sb.querySelectorAll('*')].find(e => isHeader(e) && cleanLabel(e.textContent) === g);
    if (h) { harvesting = true; try { h.click(); } catch (e) {} harvesting = false; b = find(); }
  }
  if (b) { b.click(); return true; }
  if (v) { try { E().go(v); return true; } catch (e) {} }
  return false;
}
function goHome() { st.open = false; closeOverlays(); if (!clickOriginal('accueil', '')) { try { E().go('accueil'); } catch (e) {} } rp('app'); }

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-em]');
  if (!b) { if (st.open && !ev.target.closest('.em-wrap')) { st.open = false; rp(st.host); } return; }
  ev.preventDefault(); ev.stopPropagation();
  const a = b.getAttribute('data-em');
  if (a === 'gpadm') { st.open = false; closeOverlays(); rp(st.host); if (!isRHu()) return; try { E().go('collabs'); } catch (e) {} let n = 0; const t = setInterval(() => { const c = document.querySelector('.gp-tabs [data-gp="tab"][data-id="adm"]'); if (c || ++n > 30) { clearInterval(t); if (c) c.click(); } }, 100); return; }
  if (a === 'cx') { st.open = false; closeOverlays(); rp(st.host); try { E().go('recrut'); } catch (e) {} let n = 0; const t = setInterval(() => { const c = document.querySelector('[data-x="comexOpen"]'); if (c || ++n > 30) { clearInterval(t); if (c) c.click(); } }, 100); return; }
  if (a === 'tog') { const w = b.getAttribute('data-h') || 'app'; const was = st.open && st.host === w; st.open = !was; st.host = w; rp(w); return; }
  if (a === 'grp') { const g = b.getAttribute('data-g'); const cur = st.exp[g] != null ? st.exp[g] : order.filter(x => (CACHE.get(x) || []).length)[0] === g; st.exp[g] = !cur; rp(st.host); return; }
  if (a === 'ocsub') { st.ocSub = !st.ocSub; rp(st.host); return; }
  if (a === 'oc') { st.open = false; if (window.__DK_API) window.__DK_API.close(); if (window.__BI_API) window.__BI_API.close(); if (window.__OC_API) window.__OC_API.open(b.getAttribute('data-k')); rp('app'); return; }
  if (a === 'home') { goHome(); return; }
  if (a === 'pf') { st.open = false; if (window.__PF_API) window.__PF_API.open(); rp('app'); return; }
  if (a === 'alm') { st.open = false; if (window.__ALM_API) window.__ALM_API.open(); rp('app'); return; }
  if (a === 'bi') { st.open = false; if (window.__BI_API) window.__BI_API.open(); rp('app'); return; }
  if (a === 'lang') { const k = b.getAttribute('data-k'); const sb = sidebar(); const o = sb && [...sb.querySelectorAll('button')].find(x => x.textContent.trim().toUpperCase() === k); if (o) o.click(); rp(st.host); return; }
  if (a === 'nv') { const v = b.getAttribute('data-v'), l = b.getAttribute('data-l'), dk = b.hasAttribute('data-dk'); st.open = false; if (dk) { if (window.__OC_API) window.__OC_API.close(); if (window.__BI_API) window.__BI_API.close(); if (window.__DK_API) window.__DK_API.open(); } else { closeOverlays(); clickOriginal(v, l, false); } rp('app'); rp('oc'); rp('dk'); }
}, true);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && st.open) { st.open = false; ev.stopPropagation(); rp(st.host); const b = document.querySelector(`.em-btn[data-h="${st.host}"]`); if (b) b.focus(); } }, true);
window.addEventListener('resize', place);

/* ---------------- intégration dans l'écran principal ---------------- */
/* masquage par feuille de style (stable même quand l'application redessine la barre) */
const cssSel = el => { if (!el || el === document.body) return ''; if (el.id) return '#' + window.CSS.escape(el.id); const cls = [...el.classList].filter(c => !/^eun-|^em-/.test(c)).map(c => '.' + window.CSS.escape(c)).join(''); return el.tagName.toLowerCase() + cls; };
let nosbCss = (document.getElementById('eun-nosb-css') || {}).textContent || '';
function sidebarColumn() {
  const nv = [...document.querySelectorAll('button.nv')].find(b => !b.closest(OURS)); if (!nv) return null;
  const main = document.querySelector('main') || [...document.querySelectorAll('input')].find(i => /recherch|search|such/i.test(i.placeholder || ''));
  if (!main) return null;
  let el = nv; while (el.parentElement && el.parentElement !== document.body && !el.parentElement.contains(main)) el = el.parentElement;
  return el.parentElement && el.parentElement.contains(main) ? { col: el, par: el.parentElement, main: document.querySelector('main') } : null;
}
function hideSidebar() {
  document.documentElement.classList.add('eun-nosb');
  const f = sidebarColumn(); if (!f) return;
  if (f.col.offsetWidth === 0 && nosbCss) return; // déjà masquée
  const sbS = cssSel(f.col), parS = cssSel(f.par), rules = [];
  if (sbS) rules.push(`html.eun-nosb ${parS || 'body'} > ${sbS}{display:none!important}`);
  const pcs = getComputedStyle(f.par);
  if (parS && pcs.display.includes('grid')) rules.push(`html.eun-nosb body ${parS}{grid-template-columns:minmax(0,1fr)!important;grid-template-areas:none!important}`);
  if (f.main) { const ms = cssSel(f.main), mcs = getComputedStyle(f.main); if (parseFloat(mcs.marginLeft) >= 150) rules.push(`html.eun-nosb body ${ms}{margin-left:0!important}`); if (parseFloat(mcs.paddingLeft) >= 150) rules.push(`html.eun-nosb body ${ms}{padding-left:24px!important}`); if (pcs.display.includes('grid')) rules.push(`html.eun-nosb body ${ms}{grid-column:1/-1!important}`); }
  document.querySelectorAll('header,[class*="top"]').forEach(h => { if (h.closest(OURS) || f.col.contains(h)) return; const cs = getComputedStyle(h); if (cs.position === 'fixed' && parseFloat(cs.left) >= 150) { const hs = cssSel(h); if (hs) rules.push(`html.eun-nosb body ${hs}{left:0!important}`); } });
  const css = rules.join('\n'); if (css === nosbCss) return;
  nosbCss = css; let st2 = document.getElementById('eun-nosb-css'); if (!st2) { st2 = document.createElement('style'); st2.id = 'eun-nosb-css'; document.head.appendChild(st2); } st2.textContent = css;
  try { localStorage.setItem('eun_nosb_css', css); } catch (e) {} // réappliqué dès le chargement suivant, avant le premier affichage
}
function paintApp() {
  if (!user()) { const o = document.getElementById('em-app'); if (o) o.remove(); return; }
  const inp = [...document.querySelectorAll('input')].find(i => !i.closest(OURS) && /recherch|search|such/i.test(i.placeholder || '') && i.getBoundingClientRect().top < 140 && i.getBoundingClientRect().width > 0);
  let w = document.getElementById('em-app');
  let box = inp;
  if (!inp) { /* profils sans recherche globale (manager, collaborateur) : le menu se place en tête de la barre du haut */
    const hd = [...document.querySelectorAll('header')].find(h => !h.closest(OURS) && h.getBoundingClientRect().top < 20 && h.getBoundingClientRect().width > 300);
    if (!hd) { if (w && st.open && st.host === 'app') place(); return; }
    box = [...hd.children].find(c => c !== w && c.id !== 'em-app') || null;
    if (!box) { if (!w) { w = document.createElement('span'); w.id = 'em-app'; w.className = 'em-wrap em-app'; } if (!w.isConnected) hd.prepend(w); }
  } else for (let i = 0; i < 3 && box.parentElement; i++) { if (box.parentElement.querySelector('svg') && box.parentElement.getBoundingClientRect().width < 900) box = box.parentElement; else break; }
  if (!w) { w = document.createElement('span'); w.id = 'em-app'; w.className = 'em-wrap em-app'; }
  if (box && (w.nextElementSibling !== box || !w.isConnected)) box.insertAdjacentElement('beforebegin', w);
  const open = st.open && st.host === 'app';
  w.innerHTML = `${html('app', {}).replace(/^<span class="em-wrap">|<\/span>$/g, '')}<button type="button" class="em-logo" data-em="home" title="${esc(L3('Retour à la page d’accueil', 'Back to home page', 'Zur Startseite'))}"><i>E</i>Eunomia</button>`;
  if (open) place();
}
repaint.app = paintApp;
let tick = 0;
function refresh() { if (harvesting) return; hideSidebar(); harvest(); paintApp(); }
function bootApp() {
  if (!window.__EUN) return false;
  window.addEventListener('eun:render', () => { if (!harvesting) { cancelAnimationFrame(tick); tick = requestAnimationFrame(refresh); } });
  new MutationObserver(() => { if (harvesting) return; const w = document.getElementById('em-app'); const sb = sidebar(); if (!w || !w.isConnected || (sb && sb.offsetWidth > 0)) { cancelAnimationFrame(tick); tick = requestAnimationFrame(refresh); } }).observe(document.body, { childList: true, subtree: true });
  refresh();
  return true;
}
if (!bootApp()) { let n = 0; const t = setInterval(() => { if (bootApp() || ++n > 100) clearInterval(t); }, 100); }
window.__EUN_MENU = { html: (w, act) => html(w, act), onRepaint: (where, fn) => { repaint[where] = () => { fn(); requestAnimationFrame(place); }; }, isOpen: () => st.open, place };
})();

/* Fiche collaborateur : sans export PowerPoint, sans Copilot, sans « Outlook (application) »
   (le bouton Outlook avec le logo reste). */
(function () {
'use strict';
if (window.__EUN_NOPPT_FICHE) return; window.__EUN_NOPPT_FICHE = 1;
const RE = /power\s*-?\s*point|\bpptx?\b|copilot/i, OUTLOOK_APP = /^\s*outlook\s*\(\s*(application|app|bureau|desktop)\s*\)\s*$/i;
const inFiche = el => { try { if (window.__EUN && window.__EUN.S && window.__EUN.S.view === 'fiche') return true; } catch (e) {} return !!el.closest('[id*="fiche" i],[class*="fiche" i],[data-v="fiche"]'); };
const OUR = '#eun-bi,#eun-oc,#eun-dk,#eun-alm,#eun-alm-m,#eun-menu,.em-panel,[class^="rx-"]';
const hide = el => { if (el.getAttribute('data-eun-hide') === '1') return; el.style.setProperty('display', 'none', 'important'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-eun-hide', '1'); };
function run() {
  document.querySelectorAll('button,a,[role="button"],[role="menuitem"],[role="tab"],label,option').forEach(el => {
    if (el.closest(OUR) || !inFiche(el)) return;
    const txt = (el.textContent || '').trim(), t = txt + ' ' + (el.getAttribute('title') || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('data-act') || '') + ' ' + (el.getAttribute('onclick') || '');
    if (txt.length > 80) return;
    if (OUTLOOK_APP.test(txt) || RE.test(t)) hide(el);
  });
  // bloc ou panneau Copilot : on masque la carte dont le titre est « Copilot »
  document.querySelectorAll('h1,h2,h3,h4,h5,h6,strong,b,.title,[class*="title" i],[class*="head" i]').forEach(h => {
    if (h.closest(OUR) || !inFiche(h)) return;
    const txt = (h.textContent || '').trim(); if (txt.length > 60 || !/copilot/i.test(txt)) return;
    const box = h.closest('section,aside,article,[class*="card" i],[class*="panel" i],[class*="box" i],[class*="bloc" i],[class*="widget" i]');
    if (box && (box.textContent || '').length < 4000 && !box.querySelector('h1')) hide(box); else hide(h);
  });
}
let tm = 0; const sched = () => { if (tm) return; tm = setTimeout(() => { tm = 0; run(); }, 60); };
document.addEventListener('eun:render', sched);
new MutationObserver(sched).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', sched); sched();
})();

/* Éléments flottants repliables : badge « Données locales », choix de langue, Guide de démo, Aide.
   Chacun se replie dans une barre en bas à gauche et se rouvre d'un clic ; « Tout replier / Tout ouvrir ». */
(function () {
'use strict';
if (window.__EUN_FX) return; window.__EUN_FX = 1;
const LG = () => (document.documentElement.lang || 'fr').slice(0, 2), L3 = (fr, en, de) => LG() === 'en' ? en : LG() === 'de' ? de : fr;
const KEY = 'eun_fx_hidden', get = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }, put = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
const ORDER = ['local', 'lang', 'guide', 'aide'];
const NAME = { local: () => L3('Données', 'Data', 'Daten'), lang: () => L3('Langue', 'Language', 'Sprache'), guide: () => L3('Guide de démo', 'Demo guide', 'Demo-Leitfaden'), aide: () => L3('Aide', 'Help', 'Hilfe') };
const ICO = { local: '<circle cx="12" cy="12" r="4" fill="currentColor"/>', lang: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', guide: '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>', aide: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5V14M12 17h.01"/>' };
const svg = (k, s = 14) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
const OURS = '#eun-pf,#eun-bi,#eun-oc,#eun-dk,#eun-alm,#eun-deck-pv,.em-panel,#eun-menu,.eun-fx-dock,[id^="eun-"][id$="-m"]';
const txt = el => (el.textContent || '').replace(/\s+/g, ' ').trim();
const fixedAnc = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return e; } return null; };
const inZone = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.left < Math.max(460, innerWidth * .4) && r.top > innerHeight * .35; };
const seen = {};
function find() {
  const out = {};
  ORDER.forEach(k => { const el = seen[k]; if (el && el.isConnected) out[k] = el; });
  document.querySelectorAll('button,a,div,span').forEach(el => {
    if (el.closest(OURS) || el.closest('.eun-fx-x') || !fixedAnc(el)) return;
    const t = txt(el); if (t.length > 40) return; const vis = el.getAttribute('data-eun-fxh') === '1' || el.offsetParent !== null || getComputedStyle(el).position === 'fixed';
    if (!out.local && /^[^A-Za-zÀ-ÿ]*(Données locales|Données de démonstration|Local data|Lokale Daten)/i.test(t) && el.children.length <= 3) out.local = el.closest('div,span') || el;
    if (!out.guide && /^[^A-Za-zÀ-ÿ]*(Guide de démo|Demo guide|Demo-Leitfaden|Démo guidée)$/i.test(t) && /BUTTON|A/.test(el.tagName)) out.guide = el;
    if (!out.aide && /^[^A-Za-zÀ-ÿ]*(Aide|Help|Hilfe)$/i.test(t) && /BUTTON|A/.test(el.tagName) && (el.getAttribute('data-eun-fxh') === '1' || inZone(el))) out.aide = el;
    if (!out.lang && /^FR\s?EN\s?DE$/.test(t.replace(/\s+/g, ' ')) && el.querySelectorAll('button,a').length >= 3 && (el.getAttribute('data-eun-fxh') === '1' || inZone(el))) out.lang = el;
  });
  if (out.local && !seen.local) { let e = out.local; while (e.parentElement && txt(e.parentElement) === txt(e) && !e.parentElement.matches('body')) e = e.parentElement; out.local = e; }
  if (out.lang && !seen.lang) { let e = out.lang; while (e.parentElement && txt(e.parentElement).replace(/\s+/g, '') === 'FRENDE' && !e.parentElement.matches('body')) e = e.parentElement; out.lang = e; }
  Object.assign(seen, out); return out;
}
function css() { if (document.getElementById('eun-fx-css')) return; const s = document.createElement('style'); s.id = 'eun-fx-css'; s.textContent = `.eun-fx-x{position:absolute!important;top:-8px!important;right:-8px!important;z-index:2147483000!important;width:22px!important;height:22px!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;border-radius:50%!important;border:1px solid #CBD5E1!important;background:#fff!important;color:#334155!important;cursor:pointer!important;box-shadow:0 2px 6px rgba(15,23,42,.2)!important;display:grid!important;place-items:center!important;opacity:.85}.eun-fx-x:hover{opacity:1;background:#0F2A4C!important;color:#fff!important;border-color:#0F2A4C!important}.eun-fx-x svg{display:block}
.eun-fx-dock{position:fixed!important;left:10px!important;bottom:10px!important;z-index:2147482000!important;display:flex!important;flex-direction:row!important;flex-wrap:wrap;align-items:center;gap:6px;max-width:calc(100vw - 20px);font:600 12px 'IBM Plex Sans',system-ui,sans-serif}
.eun-fx-dock button{display:inline-flex!important;align-items:center;gap:6px;width:auto!important;height:30px!important;padding:0 11px!important;margin:0!important;border-radius:999px!important;border:1px solid #CBD5E1!important;background:rgba(255,255,255,.96)!important;color:#0F2A4C!important;font:inherit!important;cursor:pointer!important;box-shadow:0 4px 12px rgba(15,23,42,.14)!important;white-space:nowrap}
.eun-fx-dock button:hover{background:#0F2A4C!important;color:#fff!important;border-color:#0F2A4C!important}
.eun-fx-dock button.all{background:#0F2A4C!important;color:#fff!important;border-color:#0F2A4C!important}.eun-fx-dock button.all:hover{background:#1F63C6!important}
.eun-fx-dock button.mini{width:30px!important;padding:0!important;justify-content:center;opacity:.75}.eun-fx-dock button.mini:hover{opacity:1}`; document.head.appendChild(s); }
let busy = false;
const MIN = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg>';
function run() {
  if (busy) return; busy = true;
  try {
    css(); const hid = get(), F = find(), found = ORDER.filter(k => F[k]);
    found.forEach(k => { const el = F[k];
      if (hid.includes(k)) { if (el.getAttribute('data-eun-fxh') !== '1') { el.style.setProperty('display', 'none', 'important'); el.setAttribute('data-eun-fxh', '1'); } return; }
      if (el.getAttribute('data-eun-fxh') === '1') { el.style.removeProperty('display'); el.removeAttribute('data-eun-fxh'); }
      const old = el.querySelector(':scope > .eun-fx-x'); if (old && old.getAttribute('data-v') !== '2') old.remove();
      if (!el.querySelector(':scope > .eun-fx-x')) { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; if (getComputedStyle(el).overflow === 'hidden') el.style.overflow = 'visible'; const b = document.createElement('button'); b.type = 'button'; b.className = 'eun-fx-x'; b.setAttribute('data-v', '2'); b.innerHTML = MIN; const t = L3('Replier « ', 'Collapse “', 'Einklappen „') + NAME[k]() + L3(' »', '”', '“'); b.title = t; b.setAttribute('aria-label', t); b.setAttribute('data-fx', k); el.appendChild(b); }
    });
    // barre de repli : un bouton par élément replié, plus « Tout replier / Tout ouvrir »
    let dock = document.querySelector('.eun-fx-dock'); if (!dock) { dock = document.createElement('div'); dock.className = 'eun-fx-dock'; dock.setAttribute('role', 'toolbar'); dock.setAttribute('aria-label', L3('Éléments repliés', 'Collapsed items', 'Eingeklappt')); document.body.appendChild(dock); }
    const closed = found.filter(k => hid.includes(k)), open = found.filter(k => !hid.includes(k));
    const html = !found.length ? '' : (closed.length ? closed.map(k => `<button type="button" data-fxo="${k}" title="${L3('Ouvrir « ', 'Open “', 'Öffnen „') + NAME[k]() + L3(' »', '”', '“')}">${svg(k)}${NAME[k]()}</button>`).join('') + (closed.length > 1 ? `<button type="button" class="all" data-fxo="*">${L3('Tout ouvrir', 'Open all', 'Alle öffnen')}</button>` : '') : '') + (open.length > 1 ? `<button type="button" class="mini" data-fxc="*" title="${L3('Tout replier', 'Collapse all', 'Alle einklappen')}" aria-label="${L3('Tout replier', 'Collapse all', 'Alle einklappen')}">${MIN.replace('width="12" height="12"', 'width="14" height="14"')}</button>` : '');
    if (dock.getAttribute('data-h') !== html) { dock.innerHTML = html; dock.setAttribute('data-h', html); }
    // quand des éléments sont ouverts, la barre se place au-dessus du plus haut d'entre eux pour ne rien masquer
    dock.style.setProperty('display', html ? 'flex' : 'none', 'important');
    if (open.length && !closed.length) { const top = Math.min(...open.map(k => F[k].getBoundingClientRect().top).filter(v => v > 0)); dock.style.setProperty('bottom', Math.max(10, innerHeight - top + 8) + 'px', 'important'); } else dock.style.setProperty('bottom', '10px', 'important');
  } finally { setTimeout(() => { busy = false; }, 0); }
}
document.addEventListener('click', ev => {
  const x = ev.target.closest('.eun-fx-x'); if (x) { ev.preventDefault(); ev.stopPropagation(); const k = x.getAttribute('data-fx'), h = get(); if (!h.includes(k)) h.push(k); put(h); x.remove(); run(); return; }
  const o = ev.target.closest('.eun-fx-dock [data-fxo]'); if (o) { ev.preventDefault(); const k = o.getAttribute('data-fxo'); put(k === '*' ? [] : get().filter(z => z !== k)); run(); return; }
  const c = ev.target.closest('.eun-fx-dock [data-fxc]'); if (c) { ev.preventDefault(); put(ORDER.slice()); run(); }
}, true);
let tm = 0; const sched = () => { if (tm || busy) return; tm = setTimeout(() => { tm = 0; run(); }, 200); };
new MutationObserver(m => { if (m.every(r => r.target.closest && r.target.closest('.eun-fx-dock'))) return; sched(); }).observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener('resize', sched); document.addEventListener('DOMContentLoaded', sched); setTimeout(run, 600);
})();
