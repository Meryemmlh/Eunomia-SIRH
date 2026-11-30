/* =====================================================================
   Eunomia HR · Rapport analytique façon Power BI
   Pages : Synthèse, Mouvements, Démographie, Absentéisme, Rémunération,
   Recrutement. Segments (période, département, site, contrat, genre),
   filtrage croisé au clic, volet Filtres, export des données par visuel,
   mode focus. Calculs en direct sur les données du SIRH (DB.collabs,
   DB.abs, DB.offres, DB.cands). RH : tout le périmètre ; manager : son
   équipe ; collaborateur : pas d'accès.
   ===================================================================== */
(function () {
'use strict';
if (window.__BI_LOADED) return; window.__BI_LOADED = true;

const LG = () => { const l = (document.documentElement.lang || 'fr').slice(0, 2); return ['fr', 'en', 'de'].includes(l) ? l : 'fr'; };
const L3 = (fr, en, de) => ({ fr, en, de })[LG()];
const LOC = () => ({ fr: 'fr-FR', en: 'en-GB', de: 'de-DE' })[LG()];
const E = () => window.__EUN;
const DB = () => E().DB;
const user = () => { try { return E().S.user; } catch (e) { return null; } };
const isRH = () => { const u = user(); return !!u && u.profil_acces === 'RH_ADMIN'; };
const isMgr = () => { const u = user(); return !!u && u.profil_acces === 'MANAGER'; };
const canSee = () => isRH() || isMgr();
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const p2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const TODAY = () => iso(new Date());
const D = s => new Date(s + 'T12:00:00');
const addM = (s, n) => { const d = D(s); d.setDate(1); d.setMonth(d.getMonth() + n); return iso(d); };
const monthEnd = ym => { const d = D(ym + '-01'); d.setMonth(d.getMonth() + 1); d.setDate(0); return iso(d); };
const num = (n, d = 0) => n == null || isNaN(n) ? '—' : Number(n).toLocaleString(LOC(), { maximumFractionDigits: d, minimumFractionDigits: 0 });
const pct = (n, d = 1) => n == null || isNaN(n) || !isFinite(n) ? '—' : num(n, d) + ' %';
const eur = n => n == null || isNaN(n) ? '—' : Number(n).toLocaleString(LOC(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const median = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const yearsBetween = (a, b) => (D(b) - D(a)) / (365.25 * 864e5);
const SVN = { RH: ['Ressources humaines', 'HR', 'Personal'], IT: ['Informatique', 'IT', 'IT'], COMPTA: ['Finance', 'Finance', 'Finanzen'], VENTES: ['Ventes', 'Sales', 'Vertrieb'], LOG: ['Logistique', 'Logistics', 'Logistik'], DG: ['Direction générale', 'Management', 'Geschäftsleitung'], MKT: ['Marketing', 'Marketing', 'Marketing'], JUR: ['Juridique', 'Legal', 'Recht'], ACHAT: ['Achats', 'Purchasing', 'Einkauf'] };
const svc = k => (SVN[k] || [k || '—', k || '—', k || '—'])[['fr', 'en', 'de'].indexOf(LG())];
const genre = g => { const n = norm(g); return n === 'f' || n.startsWith('fem') ? L3('Femmes', 'Women', 'Frauen') : n === 'h' || n === 'm' || n.startsWith('hom') || n.startsWith('mal') ? L3('Hommes', 'Men', 'Männer') : L3('Non communiqué', 'Not stated', 'Keine Angabe'); };
const salary = c => { const v = parseFloat(String(c.salaire_brut_mensuel ?? '').replace(',', '.')); return isNaN(v) ? null : v; };
const fte = c => { const v = parseFloat(String(c.taux_temps_travail ?? 1).replace(',', '.')); return isNaN(v) ? 1 : (v > 1.5 ? v / 100 : v); };
const isNonWorkAbs = a => !/^(cp|rtt)$/i.test(String(a.type || '').trim()) && !/conge pay|congé payé/i.test(norm(a.type));
const absOk = a => !/annul|refus/i.test(norm(a.statut));

/* palette (contrastée, lisible en clair) */
const PAL = ['#1F63C6', '#E8A33D', '#2BA39B', '#8A5CD1', '#D94F70', '#5B7083', '#7DB3E8', '#F3C969', '#77C9C2', '#B89BE6'];
const ACC = '#F2C811';

/* ---------------- état ---------------- */
const st = { open: false, page: 'syn', per: '12m', from: '', to: '', f: { svc: [], site: [], ctr: [], gen: [] }, focus: null, menu: null, pane: true, refreshed: new Date(), tableOf: {} };
const PAGES = () => [['syn', L3('Synthèse', 'Overview', 'Übersicht')], ['mov', L3('Mouvements', 'Movements', 'Bewegungen')], ['demo', L3('Démographie', 'Demographics', 'Demografie')], ['abs', L3('Absentéisme', 'Absenteeism', 'Fehlzeiten')], ['pay', L3('Rémunération', 'Compensation', 'Vergütung'), 'rh'], ['rec', L3('Recrutement', 'Recruiting', 'Recruiting')], ['itf', L3('Monitoring Interface paie', 'Payroll interface monitoring', 'Monitoring Lohnschnittstelle'), 'rh']].filter(p => !p[2] || isRH());

/* ---------------- périmètre et filtres ---------------- */
function scopeIds() {
  const all = DB().collabs || [];
  if (isRH()) return null;
  const me = user(); if (!me) return new Set();
  const out = new Set(), stack = [me.id];
  while (stack.length) { const x = stack.pop(); all.filter(c => c.id_manager == x).forEach(c => { if (!out.has(c.id)) { out.add(c.id); stack.push(c.id); } }); }
  return out;
}
function range() {
  const T = TODAY();
  if (st.per === 'ytd') return { from: T.slice(0, 4) + '-01-01', to: T, label: L3('Année en cours', 'Year to date', 'Laufendes Jahr') };
  if (st.per === 'y1') { const y = +T.slice(0, 4) - 1; return { from: y + '-01-01', to: y + '-12-31', label: String(y) }; }
  if (st.per === '24m') return { from: addM(T.slice(0, 7) + '-01', -23), to: T, label: L3('24 derniers mois', 'Last 24 months', 'Letzte 24 Monate') };
  if (st.per === 'cus' && st.from && st.to && st.from <= st.to) return { from: st.from, to: st.to, label: st.from + ' → ' + st.to };
  return { from: addM(T.slice(0, 7) + '-01', -11), to: T, label: L3('12 derniers mois', 'Last 12 months', 'Letzte 12 Monate') };
}
const months = r => { const out = []; let m = r.from.slice(0, 7); const end = r.to.slice(0, 7); while (m <= end && out.length < 60) { out.push(m); m = addM(m + '-01', 1).slice(0, 7); } return out; };
const mLabel = ym => D(ym + '-01').toLocaleDateString(LOC(), { month: 'short', year: '2-digit' });
function base() { // collaborateurs dans le périmètre et les segments (hors période)
  const ids = scopeIds(), f = st.f;
  return (DB().collabs || []).filter(c => (!ids || ids.has(c.id)) && (!f.svc.length || f.svc.includes(c.code_service)) && (!f.site.length || f.site.includes(c.site || '—')) && (!f.ctr.length || f.ctr.includes(c.type_contrat || '—')) && (!f.gen.length || f.gen.includes(genre(c.genre))));
}
const exitDate = c => c.date_sortie || (c.statut && norm(c.statut) !== 'actif' ? c.date_fin_contrat : '') || '';
const activeOn = (c, d) => (!c.date_embauche || c.date_embauche <= d) && (!exitDate(c) || exitDate(c) > d);
function data() {
  const r = range(), ms = months(r), B = base(), T = TODAY(), asOf = r.to < T ? r.to : T;
  const act = B.filter(c => activeOn(c, asOf));
  const head = ms.map(m => B.filter(c => activeOn(c, monthEnd(m) < T ? monthEnd(m) : T)).length);
  const ent = B.filter(c => c.date_embauche && c.date_embauche >= r.from && c.date_embauche <= r.to);
  const sor = B.filter(c => exitDate(c) && exitDate(c) >= r.from && exitDate(c) <= r.to && exitDate(c) <= T);
  const avgHead = avg(head) || act.length || 1;
  const ids = new Set(B.map(c => c.id));
  const abs = (DB().abs || []).filter(a => ids.has(a.collabId) && absOk(a) && a.debut <= r.to && a.fin >= r.from);
  const absNW = abs.filter(isNonWorkAbs);
  const workDays = ms.length * 21.7 * avgHead;
  const absDays = absNW.reduce((s, a) => s + (+a.jours || 0), 0);
  return { r, ms, B, act, head, ent, sor, avgHead, abs, absNW, absDays, workDays, asOf };
}

/* ---------------- styles ---------------- */
const CSS = `#eun-bi{position:fixed;inset:0;z-index:77;display:flex;flex-direction:column;background:#EAEAEA;font-family:'Segoe UI','IBM Plex Sans',system-ui,sans-serif;color:#252423;font-size:13px}
#eun-bi *{box-sizing:border-box}#eun-bi button,#eun-bi select,#eun-bi input{font-family:inherit}
#eun-bi .bi-top{display:flex;align-items:center;gap:12px;height:48px;padding:0 14px;background:#252423;color:#fff;flex:none}
#eun-bi .bi-top .lg{display:flex;align-items:center;gap:8px;border:0;background:transparent;color:#fff;font-weight:700;font-size:15px;cursor:pointer;padding:4px 6px;border-radius:6px}
#eun-bi .bi-top .lg:hover{background:rgba(255,255,255,.1)}
#eun-bi .bi-top .lg i{width:24px;height:24px;border-radius:5px;background:${ACC};color:#252423;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:13px}
#eun-bi .bi-top .sep{width:1px;height:22px;background:#605E5C}
#eun-bi .bi-top h1{margin:0;font-size:14px;font-weight:600}
#eun-bi .bi-top small{color:#C8C6C4;font-size:12px}
#eun-bi .bi-top .sp{flex:1}
#eun-bi .bi-top .tb{border:0;background:transparent;color:#fff;padding:6px 10px;border-radius:4px;cursor:pointer;font-size:13px;display:inline-flex;gap:6px;align-items:center}
#eun-bi .bi-top .tb:hover{background:#3B3A39}
#eun-bi .bi-top .pm{position:relative}#eun-bi .pmenu{position:absolute;right:0;top:calc(100% + 6px);z-index:20;background:#fff;color:#252423;border:1px solid #C8C6C4;box-shadow:0 8px 20px rgba(0,0,0,.25);min-width:280px;padding:4px 0}#eun-bi .pmenu button{display:block!important;width:100%!important;text-align:left;border:0;background:transparent;padding:9px 14px;font-size:13px;cursor:pointer;color:#252423}#eun-bi .pmenu button:hover{background:#F3F2F1}#eun-bi .pmenu small{display:block;padding:4px 14px 8px;color:#605E5C;font-size:11.5px}
#eun-bi .bi-top .tb svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2}
#eun-bi .bi-main{flex:1;min-height:0;display:flex}
#eun-bi .bi-canvas{flex:1;overflow:auto;padding:14px 16px 20px}
#eun-bi .bi-head{display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;background:#fff;padding:12px 16px;border-radius:2px;margin-bottom:12px;box-shadow:0 1px 2px rgba(0,0,0,.08)}
#eun-bi .bi-head h2{margin:0 auto 0 0;font-size:20px;font-weight:600;color:#252423}
#eun-bi .bi-head h2 small{display:block;font-size:12px;font-weight:400;color:#605E5C;margin-top:2px}
#eun-bi .bi-sl{display:flex;flex-direction:column;gap:3px;font-size:11.5px;color:#605E5C;font-weight:600}
#eun-bi .bi-sl select,#eun-bi .bi-sl input{border:1px solid #C8C6C4;border-radius:2px;padding:5px 7px;font-size:12.5px;color:#252423;background:#fff;min-width:130px}
#eun-bi .bi-sl .ms{position:relative}
#eun-bi .bi-sl .ms>button{border:1px solid #C8C6C4;border-radius:2px;padding:5px 26px 5px 8px;font-size:12.5px;background:#fff;color:#252423;cursor:pointer;min-width:150px;text-align:left;position:relative;white-space:nowrap;max-width:200px;overflow:hidden;text-overflow:ellipsis}
#eun-bi .bi-sl .ms>button::after{content:'⌄';position:absolute;right:8px;top:2px;font-size:14px}
#eun-bi .bi-dd{position:absolute;top:calc(100% + 2px);left:0;z-index:6;min-width:220px;max-height:300px;overflow:auto;background:#fff;border:1px solid #C8C6C4;box-shadow:0 6px 16px rgba(0,0,0,.18);padding:6px}
#eun-bi .bi-dd label{display:flex;gap:8px;align-items:center;padding:5px 4px;font-size:12.5px;color:#252423;font-weight:400;cursor:pointer}
#eun-bi .bi-dd .ft{display:flex;justify-content:space-between;border-top:1px solid #EDEBE9;margin-top:4px;padding-top:4px}
#eun-bi .bi-dd .ft button{border:0;background:transparent;color:#106EBE;cursor:pointer;font-size:12px;font-weight:600}
#eun-bi .bi-clr{border:1px solid #C8C6C4;background:#fff;border-radius:2px;padding:6px 10px;font-size:12.5px;cursor:pointer;color:#252423}
#eun-bi .bi-clr:hover{background:#F3F2F1}
#eun-bi .bi-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px}
#eun-bi .bi-v{background:#fff;border-radius:2px;box-shadow:0 1px 2px rgba(0,0,0,.08);padding:10px 12px 12px;position:relative;min-width:0;display:flex;flex-direction:column}
#eun-bi .bi-v:hover{box-shadow:0 2px 8px rgba(0,0,0,.14)}
#eun-bi .bi-v .vh{display:flex;align-items:center;gap:6px;margin-bottom:6px}
#eun-bi .bi-v .vh h3{flex:1;margin:0;font-size:13.5px;font-weight:600;color:#252423}
#eun-bi .bi-v .vh button{border:0;background:transparent;color:#605E5C;cursor:pointer;width:24px;height:22px;border-radius:2px;opacity:.15;font-size:13px}
#eun-bi .bi-v:hover .vh button,#eun-bi .bi-v .vh button:focus-visible,#eun-bi .bi-v .vh button[aria-expanded="true"]{opacity:1}
#eun-bi .bi-v .vh button:hover{background:#F3F2F1}
#eun-bi .bi-v .vm{position:absolute;right:10px;top:34px;z-index:5;background:#fff;border:1px solid #C8C6C4;box-shadow:0 6px 16px rgba(0,0,0,.18);min-width:210px;padding:4px 0}
#eun-bi .bi-v .vm button{display:block;width:100%;text-align:left;border:0;background:transparent;padding:7px 12px;font-size:12.5px;cursor:pointer;color:#252423}
#eun-bi .bi-v .vm button:hover{background:#F3F2F1}
#eun-bi .bi-v .sub{font-size:11.5px;color:#605E5C;margin:-4px 0 6px}
#eun-bi .bi-v svg.ch{width:100%;height:auto;display:block;overflow:visible;max-height:340px}
#eun-bi .bi-v svg.ch .hit{cursor:pointer}
#eun-bi .bi-v svg.ch .hit:hover{opacity:.82}
#eun-bi .bi-v svg.ch .dim{opacity:.3}
#eun-bi .bi-k{display:flex;flex-direction:column;justify-content:center;min-height:104px}
#eun-bi .bi-k b{font-size:30px;font-weight:600;color:#252423;line-height:1.1}
#eun-bi .bi-k span{font-size:12.5px;color:#605E5C;margin-top:4px}
#eun-bi .bi-k em{font-style:normal;font-size:11.5px;font-weight:600;margin-top:6px}
#eun-bi .bi-k em.up{color:#107C10}#eun-bi .bi-k em.dn{color:#A4262C}#eun-bi .bi-k em.nt{color:#605E5C}
#eun-bi .bi-k svg{margin-top:6px}
#eun-bi .bi-lg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11.5px;color:#605E5C;margin-bottom:4px}
#eun-bi .bi-lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:-1px}
#eun-bi table.bi-t{width:100%;border-collapse:collapse;font-size:12.5px}
#eun-bi .bi-t th{text-align:left;font-weight:600;color:#252423;padding:6px 8px;border-bottom:2px solid #252423;white-space:nowrap}
#eun-bi .bi-t th.r,#eun-bi .bi-t td.r{text-align:right}
#eun-bi .bi-t td{padding:5px 8px;border-bottom:1px solid #EDEBE9;white-space:nowrap}
#eun-bi .bi-t tr.tot td{font-weight:700;border-top:2px solid #252423;border-bottom:0}
#eun-bi .bi-t .db{display:flex;align-items:center;gap:6px;justify-content:flex-end}
#eun-bi .bi-t .db i{display:inline-block;height:12px;background:#9CC3EF;border-radius:1px}
#eun-bi .bi-t td.hm{text-align:center;color:#252423}
#eun-bi .bi-empty{color:#605E5C;text-align:center;padding:30px 10px;font-size:12.5px}
#eun-bi .bi-pane{width:250px;flex:none;background:#fff;border-left:1px solid #E1DFDD;overflow:auto;padding:12px 14px}
#eun-bi .bi-pane h3{margin:0 0 10px;font-size:14px;display:flex;justify-content:space-between;align-items:center}
#eun-bi .bi-pane h3 button{border:0;background:transparent;cursor:pointer;color:#605E5C;font-size:16px}
#eun-bi .bi-pane h4{margin:14px 0 6px;font-size:11.5px;text-transform:uppercase;color:#605E5C;letter-spacing:.03em}
#eun-bi .bi-fc{border:1px solid #E1DFDD;border-radius:2px;padding:7px 9px;margin-bottom:6px;font-size:12.5px}
#eun-bi .bi-fc b{display:block;font-size:12px}
#eun-bi .bi-fc span{color:#605E5C}
#eun-bi .bi-fc.on{border-color:#F2C811;background:#FFFBE6}
#eun-bi .bi-fc button{float:right;border:0;background:transparent;cursor:pointer;color:#605E5C}
#eun-bi .bi-tabs{display:flex;align-items:stretch;gap:0;background:#fff;border-top:1px solid #E1DFDD;padding:0 10px;flex:none;overflow:auto}
#eun-bi .bi-tabs button{border:0;background:transparent;padding:9px 16px;font-size:12.5px;color:#252423;cursor:pointer;border-top:3px solid transparent;white-space:nowrap}
#eun-bi .bi-tabs button.on{border-top-color:${ACC};font-weight:600;background:#F3F2F1}
#eun-bi .bi-tabs button:hover{background:#F3F2F1}
#eun-bi .bi-tabs .info{margin-left:auto;padding:9px 6px;color:#605E5C;font-size:11.5px;white-space:nowrap}
#eun-bi-tip{position:fixed;z-index:99;pointer-events:none;background:#252423;color:#fff;font:12px 'Segoe UI',system-ui,sans-serif;padding:6px 9px;border-radius:2px;box-shadow:0 4px 12px rgba(0,0,0,.3);max-width:260px;display:none;line-height:1.45}
#eun-bi-focus{position:fixed;inset:88px 0 0 0;z-index:80;background:rgba(234,234,234,.96);padding:20px;display:flex;flex-direction:column}
#eun-bi-focus .bi-v{flex:1}
#eun-bi-focus .bk{align-self:flex-start;border:0;background:transparent;color:#106EBE;font:600 13px 'Segoe UI',system-ui,sans-serif;cursor:pointer;margin-bottom:8px}
#eun-bi .bi-tabs{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:stretch!important;border-top:0!important;border-bottom:1px solid #E1DFDD;position:relative;z-index:2}
#eun-bi .bi-tabs>button{display:inline-block!important;width:auto!important;flex:none!important;margin:0!important;border-top:0!important;border-bottom:3px solid transparent!important;text-align:center!important;padding:10px 18px!important}
#eun-bi .bi-tabs>button.on{border-bottom-color:${ACC}!important}
#eun-bi .bi-top .tb{display:inline-flex!important;flex-direction:row!important;width:auto!important}
#eun-bi .bi-v .vh h3{text-transform:none!important;letter-spacing:0!important}
#eun-bi .bi-pane h3,#eun-bi .bi-pane h4{letter-spacing:.02em}
@media(max-width:1100px){#eun-bi .bi-pane{display:none}#eun-bi .bi-grid{grid-template-columns:repeat(6,minmax(0,1fr))}#eun-bi .bi-v{grid-column:1/-1!important}}
@media print{body>*:not(#eun-bi){display:none!important}#eun-bi{position:static}#eun-bi .bi-top,#eun-bi .bi-pane,#eun-bi .bi-tabs,#eun-bi .vh button{display:none!important}#eun-bi .bi-canvas{overflow:visible}}`;
function ensureCss() { if (document.getElementById('eun-bi-css')) return; const s = document.createElement('style'); s.id = 'eun-bi-css'; s.textContent = CSS; document.head.appendChild(s); }

/* ---------------- graphiques SVG ---------------- */
const tipAttr = t => ` data-tip="${esc(t)}"`;
const hit = (dim, key, val) => key ? ` class="hit${dim ? ' dim' : ''}" data-bix="${esc(key)}" data-biv="${esc(val)}"` : '';
function lineChart(cats, series, o = {}) {
  const W = o.W || CW, H = o.h || 220, L = 36, R = 12, T = 12, Bm = 26, w = W - L - R, h = H - T - Bm;
  const max = Math.max(1, ...series.flatMap(s => s.v.filter(v => v != null))) * 1.1, min = o.zero === false ? Math.min(...series.flatMap(s => s.v.filter(v => v != null))) * .9 : 0;
  const x = i => L + (cats.length < 2 ? w / 2 : i * w / (cats.length - 1)), y = v => T + h - (v - min) / (max - min || 1) * h;
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = min + (max - min) * k / 4; g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#EDEBE9"/><text x="${L - 6}" y="${y(v) + 3.5}" text-anchor="end" font-size="10" fill="#605E5C">${num(v, max < 10 ? 1 : 0)}</text>`; }
  const step = Math.ceil(cats.length / 12);
  cats.forEach((c, i) => { if (i % step === 0 || i === cats.length - 1) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#605E5C">${esc(c)}</text>`; });
  series.forEach((s, si) => {
    const pts = s.v.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
    if (s.area) g += `<path d="M${pts[0][0]},${T + h} ${pts.map(p => 'L' + p.join(',')).join(' ')} L${pts[pts.length - 1][0]},${T + h}Z" fill="${s.c}" opacity=".12"/>`;
    g += `<polyline fill="none" stroke="${s.c}" stroke-width="2.2" points="${pts.map(p => p.join(',')).join(' ')}"${s.dash ? ' stroke-dasharray="5 4"' : ''}/>`;
    s.v.forEach((v, i) => { if (v == null) return; g += `<circle cx="${x(i)}" cy="${y(v)}" r="${cats.length > 18 ? 2.5 : 3.5}" fill="#fff" stroke="${s.c}" stroke-width="2"${tipAttr(s.n + ' · ' + cats[i] + ' : ' + (s.fmt ? s.fmt(v) : num(v, 1)))}/>`; });
  });
  return legend(series) + `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || '')}">${g}</svg>`;
}
function colChart(cats, series, o = {}) {
  const W = o.W || CW, H = o.h || 230, L = 36, R = 8, T = 14, Bm = o.rot ? 48 : 28, w = W - L - R, h = H - T - Bm, stack = !!o.stack;
  const tot = cats.map((_, i) => series.reduce((s, x) => s + (x.v[i] || 0), 0));
  const max = Math.max(1, ...(stack ? tot : series.flatMap(s => s.v.map(v => v || 0)))) * 1.12;
  const gw = w / Math.max(1, cats.length), bw = stack ? Math.min(40, gw * .62) : Math.min(26, gw * .78 / series.length);
  const y = v => T + h - v / max * h;
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#EDEBE9"/><text x="${L - 6}" y="${y(v) + 3.5}" text-anchor="end" font-size="10" fill="#605E5C">${num(v, max < 10 ? 1 : 0)}</text>`; }
  cats.forEach((c, i) => {
    const cx = L + i * gw + gw / 2, sel = o.sel && o.sel.length && !o.sel.includes(o.keys ? o.keys[i] : c);
    let acc = 0;
    series.forEach((s, j) => { const v = s.v[i] || 0, bh = v / max * h, x0 = stack ? cx - bw / 2 : cx - bw * series.length / 2 + j * bw, y0 = stack ? y(acc + v) : y(v); g += `<rect x="${x0}" y="${y0}" width="${stack ? bw : bw - 2}" height="${Math.max(bh, v ? 1 : 0)}" fill="${s.c}"${hit(sel, o.key, o.keys ? o.keys[i] : c) || (sel ? ' class="dim"' : '')}${tipAttr(c + ' · ' + s.n + ' : ' + (s.fmt ? s.fmt(v) : num(v, 1)))}/>`; if (!stack && o.labels !== false && v) g += `<text x="${x0 + (bw - 2) / 2}" y="${y0 - 4}" text-anchor="middle" font-size="9.5" fill="#252423">${s.fmt ? s.fmt(v) : num(v, 1)}</text>`; acc += v; });
    if (stack && o.labels !== false && tot[i]) g += `<text x="${cx}" y="${y(tot[i]) - 4}" text-anchor="middle" font-size="9.5" fill="#252423" font-weight="600">${num(tot[i], 1)}</text>`;
    g += o.rot ? `<text transform="translate(${cx},${H - Bm + 12}) rotate(-35)" text-anchor="end" font-size="10" fill="#605E5C">${esc(c)}</text>` : `<text x="${cx}" y="${H - 9}" text-anchor="middle" font-size="10" fill="#605E5C">${esc(c)}</text>`;
  });
  return (series.length > 1 || o.legend ? legend(series) : '') + `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
function barChart(rows, o = {}) { // rows: [{l, v, k}]
  const W = o.W || CW, rh = o.rh || 24, L = o.lw || 150, R = 56, H = Math.max(40, rows.length * rh + 8), w = W - L - R, max = Math.max(1e-9, ...rows.map(r => r.v || 0));
  let g = '';
  rows.forEach((r, i) => { const y0 = 4 + i * rh, bw = (r.v || 0) / max * w, sel = o.sel && o.sel.length && !o.sel.includes(r.k ?? r.l); g += `<text x="${L - 8}" y="${y0 + rh / 2 + 3.5}" text-anchor="end" font-size="11" fill="#252423">${esc(String(r.l).length > 24 ? String(r.l).slice(0, 23) + '…' : r.l)}</text><rect x="${L}" y="${y0 + 3}" width="${Math.max(bw, r.v ? 1 : 0)}" height="${rh - 7}" fill="${r.c || o.c || PAL[0]}"${hit(sel, o.key, r.k ?? r.l) || (sel ? ' class="dim"' : '')}${tipAttr(r.l + ' : ' + (o.fmt ? o.fmt(r.v) : num(r.v, 1)) + (r.t ? ' · ' + r.t : ''))}/><text x="${L + bw + 5}" y="${y0 + rh / 2 + 3.5}" font-size="10.5" fill="#252423">${o.fmt ? o.fmt(r.v) : num(r.v, 1)}</text>`; });
  return rows.length ? `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>` : `<div class="bi-empty">${esc(L3('Aucune donnée pour cette sélection.', 'No data for this selection.', 'Keine Daten für diese Auswahl.'))}</div>`;
}
function donut(rows, o = {}) {
  const tot = rows.reduce((s, r) => s + r.v, 0); if (!tot) return `<div class="bi-empty">${esc(L3('Aucune donnée.', 'No data.', 'Keine Daten.'))}</div>`;
  const W = 340, H = 190, cx = 95, cy = 95, R = 78, r0 = 48; let a = -Math.PI / 2, g = '';
  rows.forEach((r, i) => { const da = r.v / tot * Math.PI * 2, a2 = a + da, big = da > Math.PI ? 1 : 0, c = r.c || PAL[i % PAL.length], sel = o.sel && o.sel.length && !o.sel.includes(r.k ?? r.l);
    const P = (rad, ang) => [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
    const [x1, y1] = P(R, a), [x2, y2] = P(R, a2 - 1e-6), [x3, y3] = P(r0, a2 - 1e-6), [x4, y4] = P(r0, a);
    g += `<path d="M${x1},${y1} A${R},${R} 0 ${big} 1 ${x2},${y2} L${x3},${y3} A${r0},${r0} 0 ${big} 0 ${x4},${y4}Z" fill="${c}" stroke="#fff" stroke-width="1.5"${hit(sel, o.key, r.k ?? r.l) || (sel ? ' class="dim"' : '')}${tipAttr(r.l + ' : ' + num(r.v, 1) + ' (' + pct(r.v / tot * 100) + ')')}/>`; a = a2; });
  g += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="20" font-weight="600" fill="#252423">${num(tot, 0)}</text><text x="${cx}" y="${cy + 15}" text-anchor="middle" font-size="10.5" fill="#605E5C">${esc(o.center || L3('total', 'total', 'gesamt'))}</text>`;
  rows.slice(0, 8).forEach((r, i) => { const y0 = 18 + i * 21; g += `<circle cx="196" cy="${y0}" r="5" fill="${r.c || PAL[i % PAL.length]}"/><text x="207" y="${y0 + 4}" font-size="11" fill="#252423">${esc(String(r.l).length > 15 ? String(r.l).slice(0, 14) + '…' : r.l)}</text><text x="336" y="${y0 + 4}" font-size="11" text-anchor="end" fill="#605E5C">${pct(r.v / tot * 100, 0)}</text>`; });
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
function pyramid(bands, o = {}) { // bands: [{l, a, b}] a = gauche (femmes), b = droite (hommes)
  const W = o.W || CW, rh = 22, H = bands.length * rh + 34, mid = W / 2, half = mid - 60, max = Math.max(1, ...bands.flatMap(x => [x.a, x.b]));
  let g = `<text x="${mid - 34}" y="12" text-anchor="end" font-size="11" font-weight="600" fill="${PAL[4]}">${esc(o.la)}</text><text x="${mid + 34}" y="12" font-size="11" font-weight="600" fill="${PAL[0]}">${esc(o.lb)}</text>`;
  bands.forEach((x, i) => { const y0 = 20 + i * rh, wa = x.a / max * half, wb = x.b / max * half; g += `<rect x="${mid - 30 - wa}" y="${y0}" width="${wa}" height="${rh - 5}" fill="${PAL[4]}"${tipAttr(o.la + ' · ' + x.l + ' : ' + x.a)}/><rect x="${mid + 30}" y="${y0}" width="${wb}" height="${rh - 5}" fill="${PAL[0]}"${tipAttr(o.lb + ' · ' + x.l + ' : ' + x.b)}/><text x="${mid}" y="${y0 + 12}" text-anchor="middle" font-size="10.5" fill="#252423">${esc(x.l)}</text>${x.a ? `<text x="${mid - 34 - wa}" y="${y0 + 12}" text-anchor="end" font-size="10" fill="#605E5C">${x.a}</text>` : ''}${x.b ? `<text x="${mid + 34 + wb}" y="${y0 + 12}" font-size="10" fill="#605E5C">${x.b}</text>` : ''}`; });
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
function funnel(steps) {
  const W = CW, rh = 34, H = steps.length * rh + 6, max = Math.max(1, steps[0] ? steps[0].v : 1), L = 150, R = 70, aw = W - L - R;
  let g = ''; steps.forEach((s, i) => { const w = Math.max(4, s.v / max * aw), x0 = L + (aw - w) / 2, y0 = 3 + i * rh, conv = i && steps[i - 1].v ? s.v / steps[i - 1].v * 100 : null; g += `<text x="${L - 10}" y="${y0 + 18}" text-anchor="end" font-size="11.5" fill="#252423">${esc(s.l)}</text><rect x="${x0}" y="${y0}" width="${w}" height="${rh - 6}" fill="${PAL[i % PAL.length]}" rx="2"${tipAttr(s.l + ' : ' + s.v + (conv != null ? ' · ' + pct(conv, 0) + L3(' de l’étape précédente', ' of previous step', ' der vorherigen Stufe') : ''))}/><text x="${x0 + w / 2}" y="${y0 + 18}" text-anchor="middle" font-size="11.5" fill="${w > 34 ? '#fff' : '#252423'}" font-weight="600">${w > 34 ? s.v : ''}</text>${w <= 34 ? `<text x="${x0 + w + 6}" y="${y0 + 18}" font-size="11.5" fill="#252423" font-weight="600">${s.v}</text>` : ''}${conv != null ? `<text x="${W - 4}" y="${y0 + 18}" text-anchor="end" font-size="10.5" fill="#605E5C">${pct(conv, 0)}</text>` : ''}`; });
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
const legend = series => `<div class="bi-lg">${series.map(s => `<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('')}</div>`;
const spark = (v, c = PAL[0]) => { if (v.length < 2) return ''; const W = 150, H = 26, max = Math.max(...v), min = Math.min(...v); return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline fill="none" stroke="${c}" stroke-width="1.8" points="${v.map((x, i) => (i * W / (v.length - 1)).toFixed(1) + ',' + (H - 3 - (x - min) / (max - min || 1) * (H - 6)).toFixed(1)).join(' ')}"/></svg>`; };

/* ---------------- visuels (définition + données exportables) ---------------- */
let EXPORT = {};
let CW = 560; const sp = n => { CW = { 3: 420, 4: 470, 5: 520, 6: 640, 7: 720, 8: 840, 12: 1260 }[n] || 560; return n; };
function V(id, span, title, body, rows, o = {}) {
  EXPORT[id] = { title, rows: rows || [] };
  const menu = st.menu === id ? `<div class="vm" role="menu"><button type="button" data-bi="vcsv" data-id="${id}">⤓ ${esc(L3('Exporter les données (CSV)', 'Export data (CSV)', 'Daten exportieren (CSV)'))}</button><button type="button" data-bi="vtab" data-id="${id}">▦ ${esc(st.tableOf[id] ? L3('Afficher le visuel', 'Show visual', 'Visual anzeigen') : L3('Afficher sous forme de tableau', 'Show as a table', 'Als Tabelle anzeigen'))}</button><button type="button" data-bi="vfocus" data-id="${id}">⤢ ${esc(L3('Mode focus', 'Focus mode', 'Fokusmodus'))}</button></div>` : '';
  const content = st.tableOf[id] && rows && rows.length ? tableOf(rows) : body;
  return `<section class="bi-v" style="grid-column:span ${span}" data-vid="${id}"><div class="vh"><h3>${esc(title)}</h3>${o.kpi ? '' : `<button type="button" data-bi="vfocus" data-id="${id}" title="${esc(L3('Mode focus', 'Focus mode', 'Fokusmodus'))}" aria-label="${esc(L3('Mode focus', 'Focus mode', 'Fokusmodus'))}">⤢</button>`}<button type="button" data-bi="vmenu" data-id="${id}" aria-haspopup="true" aria-expanded="${st.menu === id}" aria-label="${esc(L3('Plus d’options', 'More options', 'Weitere Optionen'))}">⋯</button></div>${o.sub ? `<div class="sub">${esc(o.sub)}</div>` : ''}${menu}${content}</section>`;
}
const tableOf = rows => `<div style="overflow:auto;max-height:420px"><table class="bi-t"><thead><tr>${Object.keys(rows[0]).map((k, i) => `<th${i ? ' class="r"' : ''}>${esc(k)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${Object.values(r).map((v, i) => `<td${i ? ' class="r"' : ''}>${esc(typeof v === 'number' ? num(v, 1) : v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function K(id, title, val, sub, delta, sp) {
  EXPORT[id] = { title, rows: [{ [L3('Indicateur', 'Measure', 'Kennzahl')]: title, [L3('Valeur', 'Value', 'Wert')]: val }] };
  return `<section class="bi-v bi-k" style="grid-column:span 3" data-vid="${id}"><div class="vh" style="position:absolute;right:8px;top:6px"><button type="button" data-bi="vmenu" data-id="${id}" aria-label="${esc(L3('Plus d’options', 'More options', 'Weitere Optionen'))}">⋯</button></div>${st.menu === id ? `<div class="vm" role="menu" style="top:28px"><button type="button" data-bi="vcsv" data-id="${id}">⤓ ${esc(L3('Exporter les données (CSV)', 'Export data (CSV)', 'Daten exportieren (CSV)'))}</button></div>` : ''}<b>${val}</b><span>${esc(title)}</span>${delta ? `<em class="${delta.k}">${esc(delta.t)}</em>` : sub ? `<em class="nt">${esc(sub)}</em>` : ''}${sp || ''}</section>`;
}
const delta = (cur, prev, unit, goodUp = true, d = 0) => { if (cur == null || prev == null || isNaN(cur) || isNaN(prev)) return { k: 'nt', t: L3('Pas de comparaison', 'No comparison', 'Kein Vergleich') }; const x = cur - prev; if (Math.abs(x) < 1e-9) return { k: 'nt', t: L3('= stable vs période précédente', '= flat vs previous period', '= stabil zur Vorperiode') }; const good = goodUp ? x > 0 : x < 0; return { k: good ? 'up' : 'dn', t: (x > 0 ? '▲ +' : '▼ ') + num(x, d) + unit + ' ' + L3('vs période précédente', 'vs previous period', 'zur Vorperiode') }; };
function prevData(dd) { const len = dd.ms.length, from = addM(dd.r.from.slice(0, 7) + '-01', -len), to = addM(dd.r.from.slice(0, 7) + '-01', 0); const B = dd.B; const toD = iso(new Date(D(to).getTime() - 864e5)); return { ent: B.filter(c => c.date_embauche >= from && c.date_embauche <= toD).length, sor: B.filter(c => exitDate(c) && exitDate(c) >= from && exitDate(c) <= toD).length, head: B.filter(c => activeOn(c, toD)).length }; }

/* ---------------- pages ---------------- */
const crossSel = k => st.f[k];
function pageSyn(dd) {
  const act = dd.act, pv = prevData(dd), turn = dd.sor.length / dd.avgHead * 100 * (12 / Math.max(1, dd.ms.length));
  const ages = act.filter(c => c.date_naissance).map(c => yearsBetween(c.date_naissance, dd.asOf)), sen = act.filter(c => c.date_embauche).map(c => yearsBetween(c.date_embauche, dd.asOf));
  const women = act.filter(c => genre(c.genre) === L3('Femmes', 'Women', 'Frauen')).length;
  const absRate = dd.workDays ? dd.absDays / dd.workDays * 100 : null;
  const bySvc = {}; act.forEach(c => { bySvc[c.code_service] = (bySvc[c.code_service] || 0) + 1; });
  const bySite = {}; act.forEach(c => { const k = c.site || '—'; bySite[k] = (bySite[k] || 0) + 1; });
  const byCtr = {}; act.forEach(c => { const k = c.type_contrat || '—'; byCtr[k] = (byCtr[k] || 0) + 1; });
  const svcRows = Object.entries(bySvc).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: svc(k), k, v }));
  return `<div class="bi-grid">
  ${K('k1', L3('Effectif actif', 'Active headcount', 'Aktive Belegschaft'), num(act.length), '', delta(act.length, pv.head, '', true), spark(dd.head))}
  ${K('k2', L3('ETP', 'FTE', 'VZÄ'), num(act.reduce((s, c) => s + fte(c), 0), 1), L3('équivalents temps plein', 'full-time equivalents', 'Vollzeitäquivalente'))}
  ${K('k3', L3('Entrées', 'Hires', 'Eintritte'), num(dd.ent.length), '', delta(dd.ent.length, pv.ent, '', true))}
  ${K('k4', L3('Sorties', 'Leavers', 'Austritte'), num(dd.sor.length), '', delta(dd.sor.length, pv.sor, '', false))}
  ${K('k5', L3('Turnover annualisé', 'Annualised turnover', 'Fluktuation (p. a.)'), pct(turn), L3('sorties / effectif moyen', 'leavers / average headcount', 'Austritte / Ø Belegschaft'))}
  ${K('k6', L3('Taux d’absentéisme', 'Absence rate', 'Fehlzeitenquote'), pct(absRate, 2), L3('hors congés payés et RTT', 'excluding paid leave', 'ohne Urlaub'))}
  ${K('k7', L3('Âge moyen', 'Average age', 'Durchschnittsalter'), ages.length ? num(avg(ages), 1) + ' ' + L3('ans', 'yrs', 'J.') : '—', L3('collaborateurs actifs', 'active employees', 'aktive Mitarbeitende'))}
  ${K('k8', L3('Part des femmes', 'Share of women', 'Frauenanteil'), pct(act.length ? women / act.length * 100 : null, 0), L3('ancienneté moyenne ', 'average tenure ', 'Ø Betriebszugehörigkeit ') + (sen.length ? num(avg(sen), 1) + L3(' ans', ' yrs', ' J.') : '—'))}
  ${V('v1', sp(8), L3('Évolution de l’effectif', 'Headcount trend', 'Entwicklung der Belegschaft'), lineChart(dd.ms.map(mLabel), [{ n: L3('Effectif fin de mois', 'Month-end headcount', 'Belegschaft Monatsende'), v: dd.head, c: PAL[0], area: true }]), dd.ms.map((m, i) => ({ [L3('Mois', 'Month', 'Monat')]: m, [L3('Effectif', 'Headcount', 'Belegschaft')]: dd.head[i] })), { sub: dd.r.label })}
  ${V('v2', sp(4), L3('Répartition par contrat', 'By contract type', 'Nach Vertragsart'), donut(Object.entries(byCtr).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: k, k, v })), { key: 'ctr', sel: crossSel('ctr'), center: L3('collaborateurs', 'employees', 'Mitarbeitende') }), Object.entries(byCtr).map(([k, v]) => ({ [L3('Contrat', 'Contract', 'Vertrag')]: k, [L3('Effectif', 'Headcount', 'Belegschaft')]: v })), { sub: L3('Cliquez une part pour filtrer le rapport', 'Click a slice to filter the report', 'Segment anklicken zum Filtern') })}
  ${V('v3', sp(6), L3('Effectif par département', 'Headcount by department', 'Belegschaft nach Abteilung'), barChart(svcRows, { key: 'svc', sel: crossSel('svc') }), svcRows.map(r => ({ [L3('Département', 'Department', 'Abteilung')]: r.l, [L3('Effectif', 'Headcount', 'Belegschaft')]: r.v })), { sub: L3('Cliquez une barre pour filtrer', 'Click a bar to filter', 'Balken anklicken zum Filtern') })}
  ${V('v4', sp(6), L3('Effectif par site', 'Headcount by location', 'Belegschaft nach Standort'), barChart(Object.entries(bySite).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: k, k, v, c: PAL[2] })), { key: 'site', sel: crossSel('site') }), Object.entries(bySite).map(([k, v]) => ({ [L3('Site', 'Location', 'Standort')]: k, [L3('Effectif', 'Headcount', 'Belegschaft')]: v })))}
  </div>`;
}
function pageMov(dd) {
  const ent = dd.ms.map(m => dd.ent.filter(c => c.date_embauche.slice(0, 7) === m).length), sor = dd.ms.map(m => dd.sor.filter(c => exitDate(c).slice(0, 7) === m).length);
  const mot = {}; dd.sor.forEach(c => { const k = c.motif_sortie || L3('Non renseigné', 'Not stated', 'Keine Angabe'); mot[k] = (mot[k] || 0) + 1; });
  const svcs = [...new Set(dd.B.map(c => c.code_service))];
  const tsv = svcs.map(k => { const B = dd.B.filter(c => c.code_service === k), avgH = avg(dd.ms.map(m => B.filter(c => activeOn(c, monthEnd(m) < TODAY() ? monthEnd(m) : TODAY())).length)) || 0, s = dd.sor.filter(c => c.code_service === k).length; return { l: svc(k), k, v: avgH ? s / avgH * 100 * (12 / Math.max(1, dd.ms.length)) : 0, t: s + L3(' sortie(s)', ' leaver(s)', ' Austritt(e)') }; }).sort((a, b) => b.v - a.v);
  const tenure = dd.sor.filter(c => c.date_embauche).map(c => yearsBetween(c.date_embauche, exitDate(c)));
  const bands = [[0, .5, L3('< 6 mois', '< 6 months', '< 6 Mon.')], [.5, 1, '6-12 ' + L3('mois', 'months', 'Mon.')], [1, 3, '1-3 ' + L3('ans', 'yrs', 'J.')], [3, 5, '3-5 ' + L3('ans', 'yrs', 'J.')], [5, 99, '> 5 ' + L3('ans', 'yrs', 'J.')]].map(([a, b, l]) => ({ l, v: tenure.filter(t => t >= a && t < b).length, c: PAL[1] }));
  const net = ent.map((e, i) => e - sor[i]);
  const tab = svcs.map(k => ({ k, e: dd.ent.filter(c => c.code_service === k).length, s: dd.sor.filter(c => c.code_service === k).length })).sort((a, b) => (b.e - b.s) - (a.e - a.s));
  const maxAbs = Math.max(1, ...tab.map(x => Math.abs(x.e - x.s)));
  return `<div class="bi-grid">
  ${V('m1', sp(8), L3('Entrées et sorties par mois', 'Hires and leavers by month', 'Ein- und Austritte pro Monat'), colChart(dd.ms.map(mLabel), [{ n: L3('Entrées', 'Hires', 'Eintritte'), v: ent, c: PAL[0] }, { n: L3('Sorties', 'Leavers', 'Austritte'), v: sor, c: PAL[4] }]), dd.ms.map((m, i) => ({ [L3('Mois', 'Month', 'Monat')]: m, [L3('Entrées', 'Hires', 'Eintritte')]: ent[i], [L3('Sorties', 'Leavers', 'Austritte')]: sor[i], [L3('Solde', 'Net', 'Saldo')]: net[i] })), { sub: dd.r.label })}
  ${V('m2', sp(4), L3('Motifs de sortie', 'Reasons for leaving', 'Austrittsgründe'), donut(Object.entries(mot).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: k, v })), { center: L3('sorties', 'leavers', 'Austritte') }), Object.entries(mot).map(([k, v]) => ({ [L3('Motif', 'Reason', 'Grund')]: k, [L3('Sorties', 'Leavers', 'Austritte')]: v })))}
  ${V('m3', sp(6), L3('Turnover annualisé par département', 'Annualised turnover by department', 'Fluktuation nach Abteilung'), barChart(tsv, { key: 'svc', sel: crossSel('svc'), fmt: v => pct(v), c: PAL[4] }), tsv.map(r => ({ [L3('Département', 'Department', 'Abteilung')]: r.l, [L3('Turnover %', 'Turnover %', 'Fluktuation %')]: Math.round(r.v * 10) / 10 })))}
  ${V('m4', sp(6), L3('Ancienneté au moment du départ', 'Tenure at exit', 'Betriebszugehörigkeit beim Austritt'), barChart(bands, { lw: 90 }), bands.map(b => ({ [L3('Ancienneté', 'Tenure', 'Zugehörigkeit')]: b.l, [L3('Sorties', 'Leavers', 'Austritte')]: b.v })), { sub: L3('Les départs avant 1 an signalent souvent un problème d’intégration', 'Exits before 1 year often signal onboarding issues', 'Austritte vor 1 Jahr deuten oft auf Einarbeitungsprobleme hin') })}
  ${V('m5', sp(12), L3('Solde des mouvements par département', 'Net movements by department', 'Saldo nach Abteilung'), `<table class="bi-t"><thead><tr><th>${esc(L3('Département', 'Department', 'Abteilung'))}</th><th class="r">${esc(L3('Entrées', 'Hires', 'Eintritte'))}</th><th class="r">${esc(L3('Sorties', 'Leavers', 'Austritte'))}</th><th class="r">${esc(L3('Solde', 'Net', 'Saldo'))}</th><th style="width:40%"></th></tr></thead><tbody>${tab.map(x => { const n = x.e - x.s; return `<tr><td>${esc(svc(x.k))}</td><td class="r">${x.e}</td><td class="r">${x.s}</td><td class="r" style="color:${n < 0 ? '#A4262C' : n > 0 ? '#107C10' : '#252423'};font-weight:600">${n > 0 ? '+' : ''}${n}</td><td><div style="display:flex;align-items:center;height:14px"><div style="width:50%;display:flex;justify-content:flex-end">${n < 0 ? `<i style="display:block;height:12px;width:${Math.abs(n) / maxAbs * 100}%;background:#E8A0A6"></i>` : ''}</div><div style="width:1px;height:16px;background:#605E5C"></div><div style="width:50%">${n > 0 ? `<i style="display:block;height:12px;width:${n / maxAbs * 100}%;background:#9BD29B"></i>` : ''}</div></div></td></tr>`; }).join('')}<tr class="tot"><td>Total</td><td class="r">${dd.ent.length}</td><td class="r">${dd.sor.length}</td><td class="r">${dd.ent.length - dd.sor.length}</td><td></td></tr></tbody></table>`, tab.map(x => ({ [L3('Département', 'Department', 'Abteilung')]: svc(x.k), [L3('Entrées', 'Hires', 'Eintritte')]: x.e, [L3('Sorties', 'Leavers', 'Austritte')]: x.s, [L3('Solde', 'Net', 'Saldo')]: x.e - x.s })))}
  </div>`;
}
function pageDemo(dd) {
  const act = dd.act, F = L3('Femmes', 'Women', 'Frauen'), H = L3('Hommes', 'Men', 'Männer');
  const bands = [[0, 25, '< 25'], [25, 30, '25-29'], [30, 35, '30-34'], [35, 40, '35-39'], [40, 45, '40-44'], [45, 50, '45-49'], [50, 55, '50-54'], [55, 60, '55-59'], [60, 99, '60 +']].reverse();
  const age = c => c.date_naissance ? yearsBetween(c.date_naissance, dd.asOf) : null;
  const pyr = bands.map(([a, b, l]) => ({ l, a: act.filter(c => genre(c.genre) === F && age(c) >= a && age(c) < b).length, b: act.filter(c => genre(c.genre) === H && age(c) >= a && age(c) < b).length }));
  const sen = [[0, 1, '< 1 ' + L3('an', 'yr', 'J.')], [1, 3, '1-3'], [3, 5, '3-5'], [5, 10, '5-10'], [10, 20, '10-20'], [20, 99, '20 +']].map(([a, b, l]) => ({ l, v: act.filter(c => c.date_embauche && yearsBetween(c.date_embauche, dd.asOf) >= a && yearsBetween(c.date_embauche, dd.asOf) < b).length, c: PAL[2] }));
  const edu = {}; act.forEach(c => { const k = c.niveau_formation || '—'; edu[k] = (edu[k] || 0) + 1; });
  const cls = {}; act.forEach(c => { const k = c.niveau_classification || '—'; cls[k] = (cls[k] || 0) + 1; });
  const gen = {}; act.forEach(c => { const k = genre(c.genre); gen[k] = (gen[k] || 0) + 1; });
  const svcs = [...new Set(act.map(c => c.code_service))];
  return `<div class="bi-grid">
  ${V('d1', sp(7), L3('Pyramide des âges', 'Age pyramid', 'Alterspyramide'), pyramid(pyr, { la: F, lb: H }), pyr.map(x => ({ [L3('Tranche d’âge', 'Age band', 'Altersgruppe')]: x.l, [F]: x.a, [H]: x.b })), { sub: L3('Collaborateurs actifs au ', 'Active employees as of ', 'Aktive Mitarbeitende zum ') + D(dd.asOf).toLocaleDateString(LOC()) })}
  ${V('d2', sp(5), L3('Répartition femmes / hommes', 'Gender split', 'Geschlechterverteilung'), donut(Object.entries(gen).map(([k, v]) => ({ l: k, k, v, c: k === F ? PAL[4] : k === H ? PAL[0] : PAL[5] })), { key: 'gen', sel: crossSel('gen'), center: L3('collaborateurs', 'employees', 'Mitarbeitende') }), Object.entries(gen).map(([k, v]) => ({ [L3('Genre', 'Gender', 'Geschlecht')]: k, [L3('Effectif', 'Headcount', 'Belegschaft')]: v })))}
  ${V('d3', sp(4), L3('Ancienneté (années)', 'Tenure (years)', 'Betriebszugehörigkeit (Jahre)'), barChart(sen, { lw: 70 }), sen.map(x => ({ [L3('Ancienneté', 'Tenure', 'Zugehörigkeit')]: x.l, [L3('Effectif', 'Headcount', 'Belegschaft')]: x.v })))}
  ${V('d4', sp(4), L3('Niveau de formation', 'Education level', 'Bildungsniveau'), barChart(Object.entries(edu).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: k, v, c: PAL[3] })), { lw: 90 }), Object.entries(edu).map(([k, v]) => ({ [L3('Niveau', 'Level', 'Niveau')]: k, [L3('Effectif', 'Headcount', 'Belegschaft')]: v })))}
  ${V('d5', sp(4), L3('Classification', 'Grade', 'Einstufung'), barChart(Object.entries(cls).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: k, v, c: PAL[1] })), { lw: 110 }), Object.entries(cls).map(([k, v]) => ({ [L3('Classification', 'Grade', 'Einstufung')]: k, [L3('Effectif', 'Headcount', 'Belegschaft')]: v })))}
  ${V('d6', sp(12), L3('Indicateurs par département', 'Indicators by department', 'Kennzahlen nach Abteilung'), `<table class="bi-t"><thead><tr><th>${esc(L3('Département', 'Department', 'Abteilung'))}</th><th class="r">${esc(L3('Effectif', 'Headcount', 'Belegschaft'))}</th><th class="r">${esc(L3('Âge moyen', 'Avg age', 'Ø Alter'))}</th><th class="r">${esc(L3('Ancienneté moy.', 'Avg tenure', 'Ø Zugehörigkeit'))}</th><th class="r">${esc(L3('% femmes', '% women', '% Frauen'))}</th><th class="r">${esc(L3('% temps partiel', '% part-time', '% Teilzeit'))}</th><th class="r">${esc(L3('% CDI', '% permanent', '% unbefristet'))}</th></tr></thead><tbody>${svcs.map(k => { const A = act.filter(c => c.code_service === k), ag = A.map(age).filter(x => x != null), se = A.filter(c => c.date_embauche).map(c => yearsBetween(c.date_embauche, dd.asOf)); const w = A.filter(c => genre(c.genre) === F).length / (A.length || 1) * 100; return `<tr><td>${esc(svc(k))}</td><td class="r"><span class="db"><i style="width:${A.length / Math.max(...svcs.map(x => act.filter(c => c.code_service === x).length)) * 60}px"></i>${A.length}</span></td><td class="r">${num(avg(ag), 1)}</td><td class="r">${num(avg(se), 1)}</td><td class="r" style="background:rgba(217,79,112,${(w / 100 * .35).toFixed(2)})">${pct(w, 0)}</td><td class="r">${pct(A.filter(c => fte(c) < 1).length / (A.length || 1) * 100, 0)}</td><td class="r">${pct(A.filter(c => norm(c.type_contrat) === 'cdi').length / (A.length || 1) * 100, 0)}</td></tr>`; }).join('')}</tbody></table>`, svcs.map(k => { const A = act.filter(c => c.code_service === k); return { [L3('Département', 'Department', 'Abteilung')]: svc(k), [L3('Effectif', 'Headcount', 'Belegschaft')]: A.length }; }))}
  </div>`;
}
function pageAbs(dd) {
  const types = [...new Set(dd.abs.map(a => a.type || '—'))];
  const byM = types.map((t, i) => ({ n: t, c: PAL[i % PAL.length], v: dd.ms.map(m => dd.abs.filter(a => (a.type || '—') === t && String(a.debut).slice(0, 7) === m).reduce((s, a) => s + (+a.jours || 0), 0)) }));
  const svcs = [...new Set(dd.B.map(c => c.code_service))];
  const rateSvc = svcs.map(k => { const ids = new Set(dd.B.filter(c => c.code_service === k).map(c => c.id)), hc = avg(dd.ms.map(m => dd.B.filter(c => c.code_service === k && activeOn(c, monthEnd(m) < TODAY() ? monthEnd(m) : TODAY())).length)) || 0, days = dd.absNW.filter(a => ids.has(a.collabId)).reduce((s, a) => s + (+a.jours || 0), 0); return { l: svc(k), k, v: hc ? days / (hc * dd.ms.length * 21.7) * 100 : 0, t: num(days) + L3(' jours', ' days', ' Tage') }; }).sort((a, b) => b.v - a.v);
  const spells = {}; dd.absNW.forEach(a => { spells[a.collabId] = (spells[a.collabId] || { n: 0, d: 0 }); spells[a.collabId].n++; spells[a.collabId].d += (+a.jours || 0); });
  const brad = Object.values(spells).map(s => s.n * s.n * s.d);
  const dow = [0, 0, 0, 0, 0]; dd.absNW.forEach(a => { const d = D(a.debut).getDay(); if (d >= 1 && d <= 5) dow[d - 1]++; });
  const dl = [L3('Lun', 'Mon', 'Mo'), L3('Mar', 'Tue', 'Di'), L3('Mer', 'Wed', 'Mi'), L3('Jeu', 'Thu', 'Do'), L3('Ven', 'Fri', 'Fr')];
  const typeRows = types.map((t, i) => ({ l: t, v: dd.abs.filter(a => (a.type || '—') === t).reduce((s, a) => s + (+a.jours || 0), 0), c: PAL[i % PAL.length] })).sort((a, b) => b.v - a.v);
  const rate = dd.workDays ? dd.absDays / dd.workDays * 100 : null;
  return `<div class="bi-grid">
  ${K('a1', L3('Taux d’absentéisme', 'Absence rate', 'Fehlzeitenquote'), pct(rate, 2), L3('jours d’absence (hors CP/RTT) / jours théoriques', 'absence days (excl. leave) / theoretical days', 'Fehltage / Solltage'))}
  ${K('a2', L3('Jours d’absence', 'Absence days', 'Fehltage'), num(dd.absDays), L3('hors congés payés et RTT', 'excluding paid leave', 'ohne Urlaub'))}
  ${K('a3', L3('Arrêts déclarés', 'Absence spells', 'Abwesenheitsfälle'), num(dd.absNW.length), L3('durée moyenne ', 'average length ', 'Ø Dauer ') + num(avg(dd.absNW.map(a => +a.jours || 0)), 1) + L3(' j', ' d', ' T'))}
  ${K('a4', L3('Facteur de Bradford moyen', 'Average Bradford factor', 'Ø Bradford-Faktor'), num(avg(brad), 0), L3('arrêts courts et répétés pondérés', 'weights short, frequent spells', 'gewichtet kurze, häufige Fälle'))}
  ${V('a5', sp(8), L3('Jours d’absence par mois et par type', 'Absence days by month and type', 'Fehltage nach Monat und Art'), colChart(dd.ms.map(mLabel), byM, { stack: true, legend: true }), dd.ms.map((m, i) => Object.assign({ [L3('Mois', 'Month', 'Monat')]: m }, Object.fromEntries(byM.map(s => [s.n, s.v[i]])))), { sub: L3('Toutes absences validées, y compris congés', 'All approved absences, including leave', 'Alle genehmigten Abwesenheiten') })}
  ${V('a6', sp(4), L3('Jours par type d’absence', 'Days by absence type', 'Tage nach Art'), donut(typeRows, { center: L3('jours', 'days', 'Tage') }), typeRows.map(r => ({ Type: r.l, [L3('Jours', 'Days', 'Tage')]: r.v })))}
  ${V('a7', sp(7), L3('Taux d’absentéisme par département', 'Absence rate by department', 'Fehlzeitenquote nach Abteilung'), barChart(rateSvc, { key: 'svc', sel: crossSel('svc'), fmt: v => pct(v, 2), c: PAL[1] }), rateSvc.map(r => ({ [L3('Département', 'Department', 'Abteilung')]: r.l, [L3('Taux %', 'Rate %', 'Quote %')]: Math.round(r.v * 100) / 100 })))}
  ${V('a8', sp(5), L3('Début des arrêts par jour de semaine', 'Absence starts by weekday', 'Beginn nach Wochentag'), colChart(dl, [{ n: L3('Arrêts', 'Spells', 'Fälle'), v: dow, c: PAL[3] }]), dl.map((d, i) => ({ [L3('Jour', 'Day', 'Tag')]: d, [L3('Arrêts', 'Spells', 'Fälle')]: dow[i] })), { sub: L3('Un pic le lundi ou le vendredi mérite une analyse', 'A Monday or Friday peak deserves a closer look', 'Montags- oder Freitagsspitzen prüfen') })}
  </div>`;
}
function pagePay(dd) {
  if (!isRH()) return `<div class="bi-empty">${esc(L3('Page réservée aux RH.', 'HR only.', 'Nur für HR.'))}</div>`;
  const act = dd.act.filter(c => salary(c) != null), F = L3('Femmes', 'Women', 'Frauen'), H = L3('Hommes', 'Men', 'Männer');
  const mass = dd.ms.map(m => dd.B.filter(c => activeOn(c, monthEnd(m) < TODAY() ? monthEnd(m) : TODAY()) && salary(c) != null).reduce((s, c) => s + salary(c), 0));
  const full = c => salary(c) / Math.max(.1, fte(c)); // salaire ramené à un temps plein
  const cls = [...new Set(act.map(c => c.niveau_classification || '—'))];
  const byCls = cls.map(k => { const A = act.filter(c => (c.niveau_classification || '—') === k), f = A.filter(c => genre(c.genre) === F).map(full), h = A.filter(c => genre(c.genre) === H).map(full); return { k, n: A.length, med: median(A.map(full)), min: Math.min(...A.map(full)), max: Math.max(...A.map(full)), f: median(f), h: median(h), gap: f.length && h.length ? (median(h) - median(f)) / median(h) * 100 : null }; }).sort((a, b) => (b.med || 0) - (a.med || 0));
  const fAll = act.filter(c => genre(c.genre) === F).map(full), hAll = act.filter(c => genre(c.genre) === H).map(full), gapAll = fAll.length && hAll.length ? (median(hAll) - median(fAll)) / median(hAll) * 100 : null;
  const svcs = [...new Set(act.map(c => c.code_service))].map(k => ({ l: svc(k), k, v: act.filter(c => c.code_service === k).reduce((s, c) => s + salary(c), 0) * 12, c: PAL[0] })).sort((a, b) => b.v - a.v);
  const maxS = Math.max(...byCls.map(x => x.max || 0), 1);
  return `<div class="bi-grid">
  ${K('p1', L3('Masse salariale mensuelle', 'Monthly payroll', 'Monatliche Lohnsumme'), eur(mass[mass.length - 1]), L3('salaires bruts, hors charges', 'gross salaries, excl. charges', 'Bruttogehälter'), '', spark(mass, PAL[1]))}
  ${K('p2', L3('Masse salariale annuelle', 'Annual payroll', 'Jährliche Lohnsumme'), eur(act.reduce((s, c) => s + salary(c), 0) * 12), L3('projection sur 12 mois', '12-month projection', 'Hochrechnung 12 Monate'))}
  ${K('p3', L3('Salaire médian (temps plein)', 'Median salary (FTE)', 'Mediangehalt (VZ)'), eur(median(act.map(full))), L3('brut mensuel', 'gross monthly', 'brutto monatlich'))}
  ${K('p4', L3('Écart médian femmes / hommes', 'Median gender pay gap', 'Medianer Gender Pay Gap'), gapAll == null ? '—' : pct(gapAll, 1), L3('à temps plein, toutes classifications', 'FTE, all grades', 'VZ, alle Stufen'))}
  ${V('p5', sp(7), L3('Masse salariale mensuelle', 'Monthly payroll', 'Monatliche Lohnsumme'), lineChart(dd.ms.map(mLabel), [{ n: L3('Masse salariale brute', 'Gross payroll', 'Bruttolohnsumme'), v: mass, c: PAL[1], area: true, fmt: eur }], { zero: false }), dd.ms.map((m, i) => ({ [L3('Mois', 'Month', 'Monat')]: m, [L3('Masse salariale (€)', 'Payroll (€)', 'Lohnsumme (€)')]: Math.round(mass[i]) })))}
  ${V('p6', sp(5), L3('Masse salariale annuelle par département', 'Annual payroll by department', 'Jahreslohnsumme nach Abteilung'), barChart(svcs, { key: 'svc', sel: crossSel('svc'), fmt: eur, lw: 130 }), svcs.map(r => ({ [L3('Département', 'Department', 'Abteilung')]: r.l, [L3('Masse annuelle (€)', 'Annual payroll (€)', 'Jahreslohnsumme (€)')]: Math.round(r.v) })))}
  ${V('p7', sp(12), L3('Salaires par classification et écart femmes / hommes', 'Pay by grade and gender gap', 'Gehälter nach Stufe und Gender Gap'), `<table class="bi-t"><thead><tr><th>${esc(L3('Classification', 'Grade', 'Einstufung'))}</th><th class="r">${esc(L3('Effectif', 'Headcount', 'Belegschaft'))}</th><th style="width:30%">${esc(L3('Fourchette (min · médiane · max)', 'Range (min · median · max)', 'Spanne'))}</th><th class="r">${esc(L3('Médiane', 'Median', 'Median'))}</th><th class="r">${esc(L3('Médiane femmes', 'Median women', 'Median Frauen'))}</th><th class="r">${esc(L3('Médiane hommes', 'Median men', 'Median Männer'))}</th><th class="r">${esc(L3('Écart', 'Gap', 'Lücke'))}</th></tr></thead><tbody>${byCls.map(x => `<tr><td>${esc(x.k)}</td><td class="r">${x.n}</td><td><svg width="100%" height="14" viewBox="0 0 300 14" preserveAspectRatio="none"><line x1="${x.min / maxS * 300}" x2="${x.max / maxS * 300}" y1="7" y2="7" stroke="#9CC3EF" stroke-width="6"/><line x1="${x.med / maxS * 300}" x2="${x.med / maxS * 300}" y1="0" y2="14" stroke="#1F63C6" stroke-width="2.5"/></svg></td><td class="r">${eur(x.med)}</td><td class="r">${eur(x.f)}</td><td class="r">${eur(x.h)}</td><td class="r" style="font-weight:600;color:${x.gap == null ? '#605E5C' : Math.abs(x.gap) > 5 ? '#A4262C' : '#107C10'}">${x.gap == null ? '—' : pct(x.gap, 1)}</td></tr>`).join('')}</tbody></table><p style="font-size:11.5px;color:#605E5C;margin:8px 0 0">${esc(L3('Salaires ramenés à un temps plein. Un écart supérieur à 5 % au sein d’une même classification est à justifier (directive européenne 2023/970 sur la transparence salariale).', 'Salaries converted to full-time. A gap above 5% within a grade must be justified (EU Pay Transparency Directive 2023/970).', 'Auf Vollzeit umgerechnet. Eine Lücke über 5 % innerhalb einer Stufe ist zu begründen (EU-Richtlinie 2023/970).'))}</p>`, byCls.map(x => ({ [L3('Classification', 'Grade', 'Einstufung')]: x.k, [L3('Effectif', 'Headcount', 'Belegschaft')]: x.n, [L3('Médiane (€)', 'Median (€)', 'Median (€)')]: Math.round(x.med || 0), [L3('Écart F/H %', 'Gap %', 'Lücke %')]: x.gap == null ? '' : Math.round(x.gap * 10) / 10 })))}
  </div>`;
}
function pageRec(dd) {
  const ids = new Set(dd.B.map(c => c.id)), svcF = st.f.svc, siteF = st.f.site;
  const offs = (DB().offres || []).filter(o => (!svcF.length || svcF.includes(o.service)) && (!siteF.length || siteF.includes(o.lieu || '—')) && (isRH() || ids.has(o.managerId) || (user() && o.managerId == user().id)));
  const oid = new Set(offs.map(o => o.id)), cands = (DB().cands || []).filter(c => oid.has(c.offreId) && c.dateCand >= dd.r.from && c.dateCand <= dd.r.to);
  const STG = ['Nouvelle candidature', 'Préqualification', 'Entretien RH', 'Entretien manager', 'Offre', 'Recruté'];
  const reached = (c, s) => c.stage === s || (c.history || []).some(h => h.stage === s);
  const fun = STG.map(s => ({ l: s, v: cands.filter(c => reached(c, s)).length }));
  const hired = cands.filter(c => c.stage === 'Recruté'), tth = hired.map(c => { const h = (c.history || []).find(x => x.stage === 'Recruté'); return h ? (D(String(h.at).slice(0, 10)) - D(c.dateCand)) / 864e5 : null; }).filter(x => x != null && x >= 0);
  const src = {}; cands.forEach(c => { const k = c.source || L3('Non renseigné', 'Not stated', 'Keine Angabe'); src[k] = src[k] || { n: 0, h: 0 }; src[k].n++; if (c.stage === 'Recruté') src[k].h++; });
  const appsM = dd.ms.map(m => cands.filter(c => String(c.dateCand).slice(0, 7) === m).length), hireM = dd.ms.map(m => hired.filter(c => { const h = (c.history || []).find(x => x.stage === 'Recruté'); return h && String(h.at).slice(0, 7) === m; }).length);
  const open = offs.filter(o => o.statut === 'Ouverte');
  return `<div class="bi-grid">
  ${K('r1', L3('Offres ouvertes', 'Open requisitions', 'Offene Stellen'), num(open.length), L3('à date', 'today', 'aktuell'))}
  ${K('r2', L3('Candidatures', 'Applications', 'Bewerbungen'), num(cands.length), dd.r.label)}
  ${K('r3', L3('Recrutements', 'Hires', 'Einstellungen'), num(hired.length), L3('taux de transformation ', 'conversion ', 'Konversion ') + pct(cands.length ? hired.length / cands.length * 100 : null, 1))}
  ${K('r4', L3('Délai moyen de recrutement', 'Average time to hire', 'Ø Time to Hire'), tth.length ? num(avg(tth), 0) + L3(' j', ' d', ' T') : '—', L3('de la candidature à l’embauche', 'application to hire', 'Bewerbung bis Einstellung'))}
  ${V('r5', sp(6), L3('Entonnoir de recrutement', 'Recruiting funnel', 'Recruiting-Trichter'), funnel(fun), fun.map(f => ({ [L3('Étape', 'Stage', 'Stufe')]: f.l, [L3('Candidats', 'Candidates', 'Kandidaten')]: f.v })), { sub: L3('Candidatures de la période ayant atteint chaque étape', 'Applications that reached each stage', 'Bewerbungen je erreichter Stufe') })}
  ${V('r6', sp(6), L3('Candidatures et recrutements par mois', 'Applications and hires by month', 'Bewerbungen und Einstellungen'), colChart(dd.ms.map(mLabel), [{ n: L3('Candidatures', 'Applications', 'Bewerbungen'), v: appsM, c: PAL[6] }, { n: L3('Recrutements', 'Hires', 'Einstellungen'), v: hireM, c: PAL[0] }], { labels: false }), dd.ms.map((m, i) => ({ [L3('Mois', 'Month', 'Monat')]: m, [L3('Candidatures', 'Applications', 'Bewerbungen')]: appsM[i], [L3('Recrutements', 'Hires', 'Einstellungen')]: hireM[i] })))}
  ${V('r7', sp(12), L3('Performance des canaux de sourcing', 'Sourcing channel performance', 'Leistung der Kanäle'), `<table class="bi-t"><thead><tr><th>${esc(L3('Canal', 'Channel', 'Kanal'))}</th><th class="r">${esc(L3('Candidatures', 'Applications', 'Bewerbungen'))}</th><th class="r">${esc(L3('Part', 'Share', 'Anteil'))}</th><th class="r">${esc(L3('Recrutements', 'Hires', 'Einstellungen'))}</th><th class="r">${esc(L3('Taux de transformation', 'Conversion', 'Konversion'))}</th></tr></thead><tbody>${Object.entries(src).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r"><span class="db"><i style="width:${v.n / Math.max(...Object.values(src).map(x => x.n)) * 80}px"></i>${v.n}</span></td><td class="r">${pct(v.n / cands.length * 100, 0)}</td><td class="r">${v.h}</td><td class="r" style="background:rgba(16,124,16,${Math.min(.35, v.h / v.n).toFixed(2)})">${pct(v.h / v.n * 100, 1)}</td></tr>`).join('') || `<tr><td colspan="5" class="bi-empty">${esc(L3('Aucune candidature sur la période.', 'No applications in this period.', 'Keine Bewerbungen im Zeitraum.'))}</td></tr>`}</tbody></table>`, Object.entries(src).map(([k, v]) => ({ [L3('Canal', 'Channel', 'Kanal')]: k, [L3('Candidatures', 'Applications', 'Bewerbungen')]: v.n, [L3('Recrutements', 'Hires', 'Einstellungen')]: v.h })))}
  </div>`;
}

/* ---------------- segments et volet Filtres ---------------- */
function options() { const ids = scopeIds(), all = (DB().collabs || []).filter(c => !ids || ids.has(c.id)); const u = (f) => [...new Set(all.map(f))].sort(); return { svc: u(c => c.code_service).filter(Boolean), site: u(c => c.site || '—'), ctr: u(c => c.type_contrat || '—'), gen: u(c => genre(c.genre)) }; }
const FL = () => ({ svc: L3('Département', 'Department', 'Abteilung'), site: L3('Site', 'Location', 'Standort'), ctr: L3('Contrat', 'Contract', 'Vertrag'), gen: L3('Genre', 'Gender', 'Geschlecht') });
const lab = (k, v) => k === 'svc' ? svc(v) : v;
function slicer(k) {
  const O = options()[k], sel = st.f[k], open = st.menu === 'sl-' + k;
  return `<div class="bi-sl">${esc(FL()[k])}<span class="ms"><button type="button" data-bi="slopen" data-id="${k}" aria-haspopup="true" aria-expanded="${open}">${sel.length ? esc(sel.map(v => lab(k, v)).join(', ')) : esc(L3('Tout', 'All', 'Alle'))}</button>${open ? `<div class="bi-dd" role="listbox">${O.map(v => `<label><input type="checkbox" data-bif="${k}" value="${esc(v)}"${sel.includes(v) ? ' checked' : ''}> ${esc(lab(k, v))}</label>`).join('')}<div class="ft"><button type="button" data-bi="slall" data-id="${k}">${esc(L3('Effacer', 'Clear', 'Zurücksetzen'))}</button><button type="button" data-bi="slclose">${esc(L3('OK', 'OK', 'OK'))}</button></div></div>` : ''}</span></div>`;
}
function pane() {
  if (!st.pane) return '';
  const r = range(), any = Object.values(st.f).some(a => a.length);
  return `<div class="bi-pane" aria-label="${esc(L3('Filtres', 'Filters', 'Filter'))}"><h3>${esc(L3('Filtres', 'Filters', 'Filter'))}<button type="button" data-bi="pane" aria-label="${esc(L3('Masquer le volet', 'Hide pane', 'Bereich ausblenden'))}">»</button></h3>
  <h4>${esc(L3('Filtres de cette page', 'Filters on this page', 'Filter dieser Seite'))}</h4>
  <div class="bi-fc on"><b>${esc(L3('Période', 'Period', 'Zeitraum'))}</b><span>${esc(r.label)}</span></div>
  ${Object.keys(st.f).map(k => `<div class="bi-fc${st.f[k].length ? ' on' : ''}">${st.f[k].length ? `<button type="button" data-bi="slall" data-id="${k}" aria-label="${esc(L3('Effacer', 'Clear', 'Zurücksetzen'))}">✕</button>` : ''}<b>${esc(FL()[k])}</b><span>${st.f[k].length ? esc(st.f[k].map(v => lab(k, v)).join(', ')) : esc(L3('est (Tout)', 'is (All)', 'ist (Alle)'))}</span></div>`).join('')}
  <h4>${esc(L3('Périmètre', 'Scope', 'Umfang'))}</h4><div class="bi-fc"><span>${esc(isRH() ? L3('Toute l’entreprise (profil RH)', 'Whole company (HR profile)', 'Gesamtes Unternehmen (HR)') : L3('Votre équipe (directs et indirects)', 'Your team (direct and indirect)', 'Ihr Team'))}</span></div>
  ${any ? `<button type="button" class="bi-clr" data-bi="clear" style="width:100%;margin-top:8px">${esc(L3('Effacer tous les filtres', 'Clear all filters', 'Alle Filter löschen'))}</button>` : ''}
  <h4>${esc(L3('Définitions', 'Definitions', 'Definitionen'))}</h4><p style="font-size:11.5px;color:#605E5C;line-height:1.5;margin:0">${esc(L3('Effectif : collaborateurs présents en fin de mois. Turnover : sorties de la période / effectif moyen, ramené à 12 mois. Absentéisme : jours d’absence validés hors congés payés et RTT / (effectif moyen × 21,7 jours ouvrés par mois).', 'Headcount: employees present at month end. Turnover: period leavers / average headcount, annualised. Absence rate: approved absence days excluding paid leave / (average headcount × 21.7 working days per month).', 'Belegschaft: am Monatsende anwesend. Fluktuation: Austritte / Ø Belegschaft, annualisiert. Fehlzeitenquote: Fehltage ohne Urlaub / (Ø Belegschaft × 21,7 Arbeitstage).'))}</p></div>`;
}

/* ---------------- page ---------------- */
/* ---------------- page « Monitoring Interface paie » : flux SAP → ADP et passage en paie ---------------- */
const hsh = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const ITF_CONN = { adp: 'Logiciel de paie (ADP)', dsn: 'DSN (net-entreprises)', bank: 'Banque (SEPA)', sf: 'Core HR groupe (SuccessFactors)', entra: 'Annuaire (Entra ID)', lms: 'Plateforme de formation', mut: 'Mutuelle et prévoyance', badge: 'Badgeuse (pointages)' };
const CAT = { rib: ['RIB / coordonnées bancaires', '#D13438'], adm: ['Données administratives', '#8A5CD1'], org: ['Organisation et transcodage', '#5B7083'], ctr: ['Contrat de travail', '#2BA39B'], rem: ['Rémunération', '#E8A33D'], tps: ['Temps et absences', '#1F63C6'], fis: ['Fiscalité (prélèvement à la source)', '#D94F70'] };
const FLUX = [
  { id: 'F1', from: 'SAP SuccessFactors', to: 'ADP Paie', l: 'Données salariés', d: 'Embauches, sorties, contrat, poste, rémunération, adresse, RIB', dir: 'out' },
  { id: 'F2', from: 'SAP SuccessFactors (temps)', to: 'ADP Paie', l: 'Temps et absences', d: 'Congés, RTT, maladie, heures supplémentaires', dir: 'out' },
  { id: 'F3', from: 'ADP Paie', to: 'SAP S/4HANA (FI)', l: 'Écritures comptables de paie', d: 'Journal de paie par compte et centre de coût', dir: 'ret' },
  { id: 'F4', from: 'ADP Paie', to: 'SAP SuccessFactors', l: 'Résultats de paie', d: 'Brut, net, coût réel, mise à disposition des bulletins', dir: 'ret' },
  { id: 'F5', from: 'ADP Paie', to: 'Organismes sociaux', l: 'Déclarations sociales', d: 'DSN (FR), Beitragsnachweis (DE), remises ARC/RQ (CA), CPF (SG)', dir: 'ext' },
  { id: 'F6', from: 'ADP Paie', to: 'Banques', l: 'Paiement des salaires', d: 'SEPA (FR, DE), dépôt direct (CA), GIRO (SG)', dir: 'ext' }
];
const CTY = {
  FR: { n: 'France', iso3: 'FRA', ent: 'Eunomia SAS', sites: ['Paris', 'Lyon', 'Nantes'], prov: 'ADP Decidium (France)', cur: 'EUR', fx: 1, freq: 'Mensuelle', decl: 'DSN mensuelle (net-entreprises)', tax: 'Prélèvement à la source (DGFiP)', nid: 'NIR, 15 caractères', due: 'DSN le 5 ou le 15 du mois suivant', ret: 'DSN', bank: 'SEPA (EBICS)' },
  DE: { n: 'Allemagne', iso3: 'DEU', ent: 'Eunomia GmbH', sites: ['Berlin'], prov: 'ADP GlobalView (Allemagne)', cur: 'EUR', fx: 1, freq: 'Mensuelle', decl: 'Beitragsnachweis et DEÜV (Krankenkassen), Lohnsteuer-Anmeldung (Finanzamt)', tax: 'Lohnsteuer via ELStAM', nid: 'Steuer-ID (11 chiffres) et Sozialversicherungsnummer (12 caractères)', due: 'Lohnsteuer-Anmeldung le 10 du mois suivant', ret: 'Beitragsnachweis', bank: 'SEPA (EBICS)', sal: 20.9, pat: 21.0, it: 15, stage: 3 },
  CA: { n: 'Canada (Québec)', iso3: 'CAN', sub: 'CA-QC', ent: 'Eunomia Canada Inc.', sites: ['Montréal'], prov: 'ADP Workforce Now (Canada)', cur: 'CAD', fx: 1.6, freq: 'Aux deux semaines', decl: 'Remises de retenues à l’ARC et à Revenu Québec ; relevés T4 et RL-1 en fin d’année', tax: 'Impôt fédéral et provincial retenu à la source', nid: 'NAS, 9 chiffres', due: 'Remises le 15 du mois suivant', ret: 'Remises ARC / RQ', bank: 'Dépôt direct (Paiements Canada)', sal: 11.9, pat: 13.4, it: 19, stage: 2 },
  SG: { n: 'Singapour', iso3: 'SGP', ent: 'Eunomia Asia Pte. Ltd.', sites: ['Singapour'], prov: 'ADP Celergo (Singapour)', cur: 'SGD', fx: 1.5, freq: 'Mensuelle', decl: 'Cotisations CPF (CPF Board) ; formulaire IR8A en fin d’année (IRAS)', tax: 'Pas de retenue mensuelle (impôt annuel IRAS)', nid: 'NRIC ou FIN', due: 'CPF le 14 du mois suivant', ret: 'CPF', bank: 'GIRO / FAST', sal: 20, pat: 17, it: 0, stage: 4 }
};
const ctyOf = c => Object.keys(CTY).find(k => CTY[k].sites.includes(c && c.site)) || 'FR';
const money = (v, cur) => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('fr-FR', { style: 'currency', currency: cur, maximumFractionDigits: 0 });
const ENT = { per: 'PerPersonal (identité)', adr: 'PerAddress (adresse)', pay: 'PaymentInformation (RIB)', job: 'EmpJob (poste et organisation)', emp: 'EmpEmployment (embauche, sortie)', cmp: 'EmpCompensation (rémunération)', tim: 'EmployeeTime (absence)', var: 'Variable de paie' };
function itfData(dd) {
  const P = window.__PAY_API; if (!P) return null;
  try { if (window.__IX_API) window.__IX_API.ensure(); } catch (e) {}
  const ym = st.payYm && P.periods().includes(st.payYm) ? st.payYm : P.cur(), ids = new Set(dd.B.map(c => c.id)), C = id => DB().collabs.find(c => c.id == id);
  const fC0 = st.itfCty || '', endM = ym + '-31', inC = c => !fC0 || ctyOf(c) === fC0;
  const frScope = P.inScope().filter(id => ids.has(id)), frPop = P.population(ym).filter(id => ids.has(id)), abroadAll = P.abroad().filter(id => ids.has(id));
  const abPop = abroadAll.filter(id => { const c = C(id); return c && (!c.date_embauche || c.date_embauche <= endM); });
  const scope = frScope.concat(abroadAll).filter(id => inC(C(id))), popIds = frPop.concat(abPop).filter(id => inC(C(id))), abroad = [];
  const steps = P.steps(ym), stepOf = k => steps.find(s => s.k === k), next = steps.find(s => !s.done), rej = (DB().ixp && DB().ixp.rej) || {};
  const pay = DB().pay || {}, ibanOf = id => (pay.iban || {})[id] || null, smic = (pay.params && pay.params.smicM) || 1867.02;
  const curM = P.cur();
  const calc = id => { const c = C(id), k = ctyOf(c); if (k === 'FR') { try { return P.calc(id, ym); } catch (e) { return null; } } const T = CTY[k], b = (+c.salaire_brut_mensuel || 0) * T.fx, cs = b * T.sal / 100, it = b * T.it / 100, cp = b * T.pat / 100; return { brut: b, base: b, cotS: cs, redHS: 0, cotP: cp, netAvant: b - cs, pas: it, netPaye: b - cs - it, cout: b + cp, v: {}, A: {}, local: true }; };
  const cstep = k => { if (k === 'FR') return steps.filter(s => s.done).length; return ym < curM ? 7 : CTY[k].stage; };
  const day = (id, salt, lo, hi) => ym + '-' + String(lo + hsh(ym + salt + id) % (hi - lo + 1)).padStart(2, '0');
  const rows = [], msgs = [];
  let seq = 0; const mid = (f, d) => f + '-' + ym.replace('-', '') + '-' + String(++seq).padStart(4, '0');
  const addMsg = (o) => { msgs.push(Object.assign({ id: mid(o.flux === 'F2' ? 'TIM' : 'EC', ym), at: o.at || day(o.c.id, o.ent, 2, 19) + 'T' + String(6 + hsh(o.ent + o.c.id) % 12).padStart(2, '0') + ':' + String(hsh(o.c.id + o.ent) % 60).padStart(2, '0') }, o)); };
  // ---- anomalies issues des contrôles de paie, enrichies (catégorie, champ, valeur, règle, action)
  P.anomalies(ym).filter(a => ids.has(a.cid) && inC(C(a.cid))).forEach(a => {
    const c = C(a.cid), s = calc(a.cid), k = a.key.split(':')[0], ib = ibanOf(a.cid);
    const map = {
      iban: { cat: 'rib', field: 'IBAN / BIC', val: ib ? ib.iban + ' · ' + ib.bic : 'absent', rule: 'IBAN valide (clé de contrôle ISO 13616), BIC cohérent avec la banque, titulaire = salarié', act: 'Demander un nouveau RIB au salarié (portail), le saisir dans SAP SuccessFactors (Informations de paiement) : renvoi automatique vers ADP par le flux F1', code: 'ADP-PAY-102', step: 'Paiement', owner: 'Salarié et gestionnaire paie' },
      smic: { cat: 'rem', field: 'Salaire de base', val: s ? s.base.toLocaleString(LOC(), { maximumFractionDigits: 2 }) + ' €' : '—', rule: 'Salaire de base ≥ SMIC proratisé (' + smic.toLocaleString(LOC()) + ' € à temps plein)', act: 'Revaloriser le salaire dans SAP SuccessFactors (EmpCompensation) avec date d’effet, ou justifier (minimum conventionnel)', code: 'CTL-SMIC', step: 'Contrôles', owner: 'Responsable rémunération' },
      neg: { cat: 'rem', field: 'Net à payer', val: s ? s.netPaye.toLocaleString(LOC(), { maximumFractionDigits: 2 }) + ' €' : '—', rule: 'Net à payer ≥ 0', act: 'Vérifier l’acompte et les absences non rémunérées ; étaler la retenue sur plusieurs mois', code: 'CTL-NET', step: 'Contrôles', owner: 'Gestionnaire paie' },
      var: { cat: 'rem', field: 'Salaire brut', val: s ? s.brut.toLocaleString(LOC(), { maximumFractionDigits: 2 }) + ' €' : '—', rule: 'Écart de brut ≤ 15 % par rapport au mois précédent', act: 'Contrôler les primes et les absences du mois, puis valider l’écart', code: 'CTL-VAR', step: 'Contrôles', owner: 'Gestionnaire paie' },
      hs: { cat: 'tps', field: 'Heures supplémentaires', val: s ? ((+s.v.hs25 || 0) + (+s.v.hs50 || 0)) + ' h' : '—', rule: '≤ 20 h par mois (contingent annuel : 220 h)', act: 'Faire confirmer les heures par le manager dans SAP SuccessFactors (temps)', code: 'CTL-HS', step: 'Contrôles', owner: 'Manager' },
      mal: { cat: 'tps', field: 'Arrêt de travail', val: s ? s.A.Maladie + ' jour(s)' : '—', rule: 'Signalement d’arrêt en DSN événementielle sous 5 jours', act: 'Transmettre le signalement d’arrêt de travail et vérifier la subrogation', code: 'DSN-EVT', step: 'DSN', owner: 'Gestionnaire paie' },
      pas: { cat: 'fis', field: 'Taux de prélèvement à la source', val: '0 %', rule: 'Taux transmis par la DGFiP (compte rendu métier) appliqué', act: 'Vérifier le dernier CRM de la DGFiP ; à défaut, appliquer le taux non personnalisé', code: 'PAS-CRM', step: 'Contrôles', owner: 'Gestionnaire paie' },
      fin: { cat: 'ctr', field: 'Date de fin de contrat', val: c.date_fin_contrat || '—', rule: 'Solde de tout compte calculé le mois de la fin du CDD', act: 'Saisir la sortie dans SAP SuccessFactors (EmpEmployment) : indemnité de fin de contrat et congés payés', code: 'CTL-FIN', step: 'Contrôles', owner: 'Gestionnaire RH' }
    }[k] || { cat: 'rem', field: '—', val: '—', rule: '—', act: '—', code: 'CTL', step: 'Contrôles', owner: 'Gestionnaire paie' };
    rows.push(Object.assign({ key: a.key, c, sev: a.lvl, src: 'Contrôle de paie (ADP)', motif: a.t, det: a.d, done: a.done, since: ym + '-20' }, map));
  });
  // ---- flux F1 / F2 : messages SAP SuccessFactors → ADP, construits à partir des données du SIRH
  popIds.forEach(id => {
    const c = C(id); if (!c || ctyOf(c) !== 'FR') return; const h = hsh(ym + ':itf:' + id), ib = ibanOf(id);
    if (c.date_embauche && c.date_embauche.slice(0, 7) === ym) addMsg({ flux: 'F1', ent: 'emp', c, ev: 'Embauche au ' + c.date_embauche.split('-').reverse().join('/'), st: 'Intégré' });
    (c.compHist || []).filter(x => String(x.start || '').slice(0, 7) === ym).forEach(x => addMsg({ flux: 'F1', ent: 'cmp', c, ev: (x.ev || 'Changement de rémunération') + (x.val ? ' · ' + Number(x.val).toLocaleString(LOC()) + ' ' + (x.cur || '€') : ''), st: 'Intégré' }));
    (DB().abs || []).filter(a => a.collabId == id && a.statut === 'Approuvée' && String(a.debut).slice(0, 7) <= ym && String(a.fin).slice(0, 7) >= ym).forEach(a => addMsg({ flux: 'F2', ent: 'tim', c, ev: a.type + ' du ' + String(a.debut).split('-').reverse().join('/') + ' au ' + String(a.fin).split('-').reverse().join('/'), st: 'Intégré', at: String(a.debut).slice(0, 7) === ym ? a.debut + 'T08:15' : ym + '-01T06:05' }));
    if (ib && !ib.ok) { const k = 'iban:' + id; addMsg({ flux: 'F1', ent: 'pay', c, ev: 'Nouvelles coordonnées bancaires', st: rej[k] ? 'Intégré' : 'Rejeté', stage: 'ADP', err: 'ADP-PAY-102 · IBAN refusé : clé de contrôle invalide', key: k }); }
    else if (h % 11 === 0) addMsg({ flux: 'F1', ent: 'pay', c, ev: 'Changement de RIB', st: 'Intégré' });
    if (h % 5 === 0) addMsg({ flux: 'F1', ent: 'adr', c, ev: 'Changement d’adresse', st: 'Intégré' });
    const miss = [['date_naissance', 'date de naissance'], ['adresse', 'adresse'], ['ville', 'commune'], ['niveau_classification', 'classification'], ['code_service', 'service']].filter(([k]) => !c[k]).map(x => x[1]);
    if (miss.length) { const k = 'dq:' + id; addMsg({ flux: 'F1', ent: 'per', c, ev: 'Mise à jour du dossier', st: rej[k] ? 'Intégré' : 'Rejeté', stage: 'CPI', err: 'MAP-001 · Champ obligatoire vide : ' + miss.join(', '), key: k }); rows.push({ key: k, c, sev: 'bloq', src: 'Flux F1 SAP → ADP (mapping)', motif: 'Donnée obligatoire manquante', det: 'Le message est arrêté dans SAP Integration Suite : champ(s) vide(s) ' + miss.join(', ') + '.', cat: 'adm', field: miss.join(', '), val: 'vide', rule: 'Champs obligatoires du format ADP renseignés', act: 'Compléter le dossier dans SAP SuccessFactors : le message est renvoyé automatiquement', code: 'MAP-001', step: 'Intégration', owner: 'Gestionnaire RH', done: rej[k] || null, since: TODAY() }); }
    if (h % 19 === 0) {
      const k = 'rj:' + ym + ':' + id, v = h % 3, R = [
        { ent: 'job', ev: 'Mutation : nouveau centre de coût', err: 'ADP-ORG-214 · Section analytique inconnue dans le référentiel paie', cat: 'org', field: 'Centre de coût / section analytique', val: 'DEP-' + c.code_service, rule: 'Code présent dans la table de transcodage SAP → ADP', act: 'Ajouter la correspondance dans Transcodage (Centre d’intégration), puis rejouer le message', motif: 'Section analytique inconnue' },
        { ent: 'emp', ev: 'Avenant au contrat', err: 'ADP-CTR-031 · Date d’effet absente', cat: 'ctr', field: 'Date d’effet de l’avenant', val: 'vide', rule: 'Toute modification de contrat porte une date d’effet', act: 'Renseigner la date d’effet dans SAP SuccessFactors (EmpEmployment), puis rejouer', motif: 'Changement de contrat sans date d’effet' },
        { ent: 'job', ev: 'Changement d’établissement', err: 'ADP-ETB-007 · SIRET de l’établissement absent du référentiel', cat: 'org', field: 'Établissement (SIRET)', val: c.site || '—', rule: 'Établissement déclaré dans ADP (référentiel des SIRET)', act: 'Créer l’établissement dans ADP ou corriger la table de transcodage des sites', motif: 'Établissement inconnu de la paie' }][v];
      addMsg({ flux: 'F1', ent: R.ent, c, ev: R.ev, st: rej[k] ? 'Intégré' : 'Rejeté', stage: 'ADP', err: R.err, key: k });
      rows.push({ key: k, c, sev: 'bloq', src: 'Flux F1 SAP → ADP (accusé de rejet)', motif: R.motif, det: R.err, cat: R.cat, field: R.field, val: R.val, rule: R.rule, act: R.act, code: R.err.split(' ')[0], step: 'Intégration', owner: 'SIRH (interfaces)', done: rej[k] || null, since: ym + '-' + String(10 + h % 9) });
    }
    if (h % 13 === 5) { const k = 'lt:' + ym + ':' + id; addMsg({ flux: 'F2', ent: 'var', c, ev: 'Heures supplémentaires saisies le 21', st: rej[k] ? 'Intégré' : 'En attente', stage: 'ADP', err: 'ADP-CAL-020 · Reçu après la date limite du 20 : en attente de validation', key: k, at: ym + '-21T09:40' }); rows.push({ key: k, c, sev: 'warn', src: 'Flux F2 temps → ADP (calendrier)', motif: 'Variable reçue après la date limite', det: 'Élément variable transmis après le 20 : en attente de validation du gestionnaire paie.', cat: 'tps', field: 'Heures supplémentaires', val: 'reçues le 21', rule: 'Variables transmises au plus tard le 20 du mois', act: 'Valider l’intégration tardive dans ADP ou reporter sur la paie suivante', code: 'ADP-CAL-020', step: 'Collecte des variables', owner: 'Manager', done: rej[k] || null, since: ym + '-21' }); }
  });
  // ---- paie hors de France : messages et contrôles selon la nomenclature locale
  popIds.filter(id => ctyOf(C(id)) !== 'FR').forEach(id => {
    const c = C(id), k = ctyOf(c), T = CTY[k], h = hsh(ym + ':' + k + ':' + id);
    if (c.date_embauche && c.date_embauche.slice(0, 7) === ym) addMsg({ flux: 'F1', ent: 'emp', c, ev: 'Embauche (' + T.n + ')', st: 'Intégré' });
    (DB().abs || []).filter(a => a.collabId == id && a.statut === 'Approuvée' && String(a.debut).slice(0, 7) <= ym && String(a.fin).slice(0, 7) >= ym).forEach(a => addMsg({ flux: 'F2', ent: 'tim', c, ev: a.type + ' (' + k + ')', st: 'Intégré', at: String(a.debut).slice(0, 7) === ym ? a.debut + 'T08:15' : ym + '-01T06:05' }));
    addMsg({ flux: 'F1', ent: 'cmp', c, ev: 'Rémunération de base ' + money(c.salaire_brut_mensuel * T.fx, T.cur) + ' (' + T.cur + ')', st: 'Intégré' });
    const R2 = k === 'DE' && h % 2 === 0 ? { sev: 'bloq', cat: 'fis', code: 'ADP-DE-311', motif: 'Steuer-ID manquante', field: 'Steuer-ID (identifiant fiscal allemand)', val: 'vide', rule: 'Steuer-ID à 11 chiffres pour interroger ELStAM (classe d’impôt Lohnsteuerklasse)', act: 'Saisir la Steuer-ID dans SAP SuccessFactors (National ID, type DE) : ADP récupère la classe d’impôt au flux suivant', ent: 'per', err: 'ADP-DE-311 · Steuer-ID absente : Lohnsteuerklasse non récupérée (ELStAM)' }
      : k === 'DE' ? { sev: 'warn', cat: 'adm', code: 'ADP-DE-120', motif: 'Caisse d’assurance maladie à confirmer', field: 'Krankenkasse (caisse maladie)', val: 'non renseignée', rule: 'Caisse maladie obligatoire pour les déclarations DEÜV', act: 'Demander au salarié son attestation de caisse (Mitgliedsbescheinigung) et la saisir', ent: 'per', err: 'ADP-DE-120 · Krankenkasse non renseignée' }
      : k === 'CA' ? { sev: 'warn', cat: 'fis', code: 'ADP-CA-118', motif: 'Formulaires TD1 et TP-1015.3 non reçus', field: 'Déclarations des crédits d’impôt', val: 'non reçues', rule: 'Formulaires fédéral (TD1) et Québec (TP-1015.3) déposés à l’embauche', act: 'Faire remplir les formulaires : en attendant, les retenues sont calculées au montant personnel de base', ent: 'per', err: 'ADP-CA-118 · TD1 / TP-1015.3 absents : retenues au montant de base' }
      : k === 'SG' ? { sev: 'bloq', cat: 'adm', code: 'ADP-SG-042', motif: 'NRIC / FIN invalide', field: 'NRIC / FIN', val: 'S••••••• (somme de contrôle fausse)', rule: 'Identifiant valide pour l’ouverture des cotisations CPF', act: 'Vérifier la pièce d’identité et corriger l’identifiant dans SAP SuccessFactors', ent: 'per', err: 'ADP-SG-042 · NRIC/FIN invalide : cotisations CPF impossibles' } : null;
    if (R2 && ym === curM) { const key = 'x' + k + ':' + ym + ':' + id; addMsg({ flux: 'F1', ent: R2.ent, c, ev: 'Mise à jour du dossier (' + k + ')', st: rej[key] ? 'Intégré' : R2.sev === 'bloq' ? 'Rejeté' : 'En attente', stage: 'ADP', err: R2.err, key }); rows.push(Object.assign({ key, c, src: 'Flux F1 SAP → ' + T.prov, det: R2.err, step: 'Intégration', owner: 'Gestionnaire paie ' + T.n, done: rej[key] || null, since: ym + '-12' }, R2)); }
  });
  // ---- flux retour F3 à F6, selon l'avancement du cycle
  const SI = { val: 3, pay: 4, dsn: 5, clo: 6 };
  Object.keys(CTY).filter(k => !fC0 || fC0 === k).forEach(k => {
    const n = popIds.filter(id => ctyOf(C(id)) === k).length; if (!n) return; const T = CTY[k], done = cstep(k);
    const ret = (f, stepK, ev) => { const dn = done > SI[stepK], fr = k === 'FR' ? stepOf(stepK).done : null; msgs.push({ id: f + '-' + k + '-' + ym.replace('-', ''), flux: f, cty: k, ent: null, c: null, ev: ev + ' · ' + k, n, st: dn ? 'Intégré' : 'En attente', at: dn ? (fr ? fr.at.slice(0, 16) : ym + '-' + (k === 'CA' ? '15' : '27') + 'T18:00') : '', err: dn ? '' : 'En attente de l’étape « ' + steps[SI[stepK]].l + ' » (' + T.n + ')' }); };
    ret('F3', 'val', 'Écriture de paie ' + P.label(ym)); ret('F4', 'clo', 'Résultats de paie et bulletins'); ret('F5', 'dsn', T.ret + ' ' + P.label(ym)); ret('F6', 'pay', 'Paiement des salaires (' + T.bank + ')');
  });
  msgs.forEach(m => { if (!m.cty) m.cty = m.c ? ctyOf(m.c) : 'FR'; });
  rows.forEach(r => { const s = calc(r.c.id); r.brut = s ? s.brut / CTY[ctyOf(r.c)].fx : 0; });
  msgs.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const open = rows.filter(r => !r.done), blockedIds = new Set(open.filter(r => r.sev === 'bloq').map(r => r.c.id)), itfBlocked = new Set(open.filter(r => r.sev === 'bloq' && r.step === 'Intégration').map(r => r.c.id)), integrated = popIds.filter(id => !blockedIds.has(id));
  const X = (DB().ixp && DB().ixp.runs) || [];
  const byC = Object.keys(CTY).map(k => { const T = CTY[k], L = popIds.filter(id => ctyOf(C(id)) === k); if (!L.length && fC0) return null; const S = L.map(calc).filter(Boolean), sum = f => S.reduce((a, s) => a + (s[f] || 0), 0), bl = L.filter(id => blockedIds.has(id)).length; return { k, T, n: L.length, brut: sum('brut'), cotS: sum('cotS') - sum('redHS'), cotP: sum('cotP'), net: sum('netPaye'), cout: sum('cout'), bl, rate: L.length ? (L.length - bl) / L.length * 100 : null, step: cstep(k), open: open.filter(r => ctyOf(r.c) === k).length }; }).filter(Boolean);
  return { P, ym, C, scope, popIds, abroad, steps, stepOf, next, rows, open, blockedIds, itfBlocked, integrated, X, msgs, byC, cstep, curM };
}
const fluxStat = (msgs, f) => { const L = msgs.filter(m => m.flux === f), n = L.reduce((s, m) => s + (m.n || 1), 0), ok = L.filter(m => m.st === 'Intégré').reduce((s, m) => s + (m.n || 1), 0), ko = L.filter(m => m.st === 'Rejeté').length, wt = L.filter(m => m.st === 'En attente').reduce((s, m) => s + (m.n || 1), 0); return { L, n, ok, ko, wt, last: L.filter(m => m.at).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0] }; };
function pageItf(dd) {
  if (!isRH()) return `<div class="bi-empty">${esc(L3('Page réservée aux RH.', 'HR only.', 'Nur für HR.'))}</div>`;
  const z = itfData(dd); if (!z) return `<div class="bi-empty">Module de paie indisponible.</div>`;
  const { P, ym, scope, popIds, abroad, steps, next, rows, open, blockedIds, itfBlocked, integrated, msgs, byC, cstep } = z;
  const rate = popIds.length ? integrated.length / popIds.length * 100 : null, brutBlk = [...blockedIds].reduce((s, id) => { const r = rows.find(x => x.c.id === id); return s + (r ? r.brut : 0); }, 0);
  const SEV = { bloq: ['Bloquant', '#D13438'], warn: ['À vérifier', '#E8A33D'], info: ['Information', '#1F63C6'] }, STC = { 'Intégré': '#107C10', 'Rejeté': '#D13438', 'En attente': '#E8A33D' };
  const pill = (t, c) => `<span style="display:inline-block;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:9px;background:${c}1f;color:${c};white-space:nowrap">${esc(t)}</span>`;
  const sel = (k, opts, v) => `<select data-biv2="${k}" style="height:30px;border:1px solid #8A8886;border-radius:2px;padding:0 6px;font:inherit;font-size:12px">${opts.map(([a, b]) => `<option value="${a}"${a === (v || '') ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  const FS = Object.fromEntries(FLUX.map(f => [f.id, fluxStat(msgs, f.id)])), f12 = { n: FS.F1.n + FS.F2.n, ok: FS.F1.ok + FS.F2.ok, ko: FS.F1.ko + FS.F2.ko, wt: FS.F1.wt + FS.F2.wt };
  const node = (t, s, c, x) => `<div style="border:1px solid ${c};border-top:4px solid ${c};border-radius:4px;background:#fff;padding:8px 10px;min-width:0"><b style="display:block;font-size:13px;color:#252423">${esc(t)}</b><small style="font-size:11px;color:#605E5C">${esc(s)}</small>${x || ''}</div>`;
  const edge = (f, lbl) => { const s = FS[f], c = s.ko ? '#D13438' : s.wt ? '#E8A33D' : '#107C10'; return `<button type="button" data-bi="itfflux" data-id="${f}" title="Voir les messages du flux ${f}" style="border:0;background:none;cursor:pointer;padding:0;display:flex;flex-direction:column;align-items:center;gap:2px;font:inherit;min-width:0"><small style="font-size:10.5px;font-weight:700;color:#605E5C">${f} · ${esc(lbl)}</small><span style="display:block;width:100%;height:3px;background:${c};position:relative"><i style="position:absolute;right:-2px;top:-4px;border-left:8px solid ${c};border-top:5.5px solid transparent;border-bottom:5.5px solid transparent"></i></span><small style="font-size:10.5px;color:#252423;white-space:nowrap">${s.n} · <b style="color:#107C10">${s.ok} ✓</b>${s.ko ? ` · <b style="color:#D13438">${s.ko} ✗</b>` : ''}${s.wt ? ` · <b style="color:#B4690E">${s.wt} ⏳</b>` : ''}</small></button>`; };
  const diag = `<div style="display:grid;grid-template-columns:minmax(0,1.1fr) minmax(70px,.8fr) minmax(0,1fr) minmax(70px,.8fr) minmax(0,1fr) minmax(70px,.75fr) minmax(0,1.1fr);gap:6px;align-items:center;padding:6px 2px 2px">
    <div style="display:flex;flex-direction:column;gap:8px">${node('SAP SuccessFactors', 'Employee Central · Time', '#0A6ED1')}</div>
    <div style="display:flex;flex-direction:column;gap:18px">${edge('F1', 'salariés')}${edge('F2', 'temps')}</div>
    ${node('SAP Integration Suite', 'mapping, transcodage, contrôles', '#5B7083', `<small style="display:block;margin-top:4px;font-size:10.5px;color:${msgs.some(m => m.stage === 'CPI' && m.st === 'Rejeté') ? '#D13438' : '#107C10'}">${msgs.filter(m => m.stage === 'CPI' && m.st === 'Rejeté').length} message(s) arrêté(s)</small>`)}
    <div style="display:flex;flex-direction:column;gap:2px;align-items:center"><span style="display:block;width:100%;height:3px;background:${f12.ko ? '#D13438' : '#107C10'};position:relative"><i style="position:absolute;right:-2px;top:-4px;border-left:8px solid ${f12.ko ? '#D13438' : '#107C10'};border-top:5.5px solid transparent;border-bottom:5.5px solid transparent"></i></span><small style="font-size:10.5px;color:#605E5C">fichier ADP (SFTP)</small></div>
    ${node('ADP Paie', 'FR · DE · CA · SG', '#D13438', `<small style="display:block;margin-top:4px;font-size:10.5px;color:#252423">${integrated.length}/${popIds.length} salariés prêts</small>`)}
    <div style="display:flex;flex-direction:column;gap:6px">${edge('F3', 'compta')}${edge('F4', 'résultats')}${edge('F5', 'déclarations')}${edge('F6', 'paiements')}</div>
    <div style="display:flex;flex-direction:column;gap:6px">${node('SAP S/4HANA', 'comptabilité', '#0A6ED1')}${node('SAP SuccessFactors', 'résultats de paie', '#0A6ED1')}${node('Organismes sociaux', 'DSN, Krankenkassen, ARC/RQ, CPF', '#2BA39B')}${node('Banques', 'SEPA, dépôt direct, GIRO', '#2BA39B')}</div></div>`;
  // filtres de la liste des messages
  const fF = st.itfFlux || '', fS = st.itfSt || '', fC = st.itfCat || '';
  const ML = msgs.filter(m => (!fF || m.flux === fF) && (!fS || m.st === fS));
  const catRows = Object.entries(CAT).map(([k, [l, c]]) => ({ l, k, v: open.filter(r => r.cat === k).length, c })).filter(r => r.v);
  const detRows = (fC ? rows.filter(r => r.cat === fC) : rows).slice().sort((a, b) => (!!a.done - !!b.done) || ['bloq', 'warn', 'info'].indexOf(a.sev) - ['bloq', 'warn', 'info'].indexOf(b.sev) || b.brut - a.brut);
  const exportRows = detRows.map(r => ({ 'Pays': ctyOf(r.c), 'Gravité': SEV[r.sev][0], 'Catégorie': CAT[r.cat][0], 'Salarié': (r.c.prenom || '') + ' ' + (r.c.nom || ''), 'Matricule': r.c.matricule || '', 'Service': svc(r.c.code_service), 'Source': r.src, 'Motif': r.motif, 'Champ concerné': r.field, 'Valeur actuelle': r.val, 'Règle de contrôle': r.rule, 'Code': r.code, 'Action corrective': r.act, 'Étape bloquée': r.step, 'Brut concerné (€)': Math.round(r.brut), 'Responsable': r.owner, 'Statut': r.done ? 'Traité' : 'Ouvert' }));
  const per = `<div style="grid-column:span 12;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;background:#fff;border:1px solid #E1DFDD;border-radius:4px;padding:10px 14px;font-size:12.5px;font-weight:600;color:#252423">Période de paie<select data-biv2="payYm" style="height:32px;border:1px solid #8A8886;border-radius:2px;padding:0 8px;font:inherit;font-weight:600">${P.periods().map(p => `<option value="${p}"${p === ym ? ' selected' : ''}>${esc(P.label(p))}</option>`).join('')}</select>Pays${sel('itfCty', [['', 'Tous les pays (' + Object.keys(CTY).length + ')']].concat(Object.entries(CTY).map(([k, T]) => [k, k + ' · ' + T.n + ' · ' + T.cur])), st.itfCty)}<span style="font-size:12px;font-weight:400;color:#605E5C">Cycle France : <b style="color:#252423">${esc(next ? next.l : 'période clôturée')}</b> · nomenclatures ISO 3166-1 (pays) et ISO 4217 (devises)</span><button type="button" class="bi-clr" style="margin-left:auto" data-bi="gopaie" data-id="cyc">Ouvrir le cycle de paie ↗</button></div>`;
  const ribKo = open.filter(r => r.cat === 'rib').length;
  return `<div class="bi-grid">${per}
  ${K('i1', 'Taux de passage en paie', pct(rate, 1), integrated.length + ' / ' + popIds.length + ' salariés sans blocage', rate == null ? null : { k: rate >= 95 ? 'up' : 'dn', t: rate >= 95 ? '▲ objectif 95 % atteint' : '▼ sous l’objectif de 95 %' })}
  ${K('i2', 'Salariés bloqués', num(blockedIds.size), eur(brutBlk) + ' de brut en attente', blockedIds.size ? { k: 'dn', t: itfBlocked.size + ' bloqué(s) dans le flux · ' + (blockedIds.size - itfBlocked.size) + ' aux contrôles' } : { k: 'up', t: 'aucun blocage' })}
  ${K('i3', 'Messages SAP → ADP', num(f12.n), f12.ok + ' intégré(s) · ' + f12.ko + ' rejeté(s) · ' + f12.wt + ' en attente', f12.ko ? { k: 'dn', t: '▼ ' + pct(f12.n ? f12.ko / f12.n * 100 : 0, 1) + ' de rejets' } : { k: 'up', t: '▲ aucun rejet' })}
  ${K('i4', 'Blocages liés au RIB', num(ribKo), ribKo ? 'virement impossible sans RIB valide' : 'tous les RIB sont valides', ribKo ? { k: 'dn', t: '▼ à corriger avant le virement' } : null)}
  ${V('i0', 12, 'Monitoring des flux SAP ↔ ADP', diag, FLUX.map(f => ({ 'Flux': f.id, 'Source': f.from, 'Cible': f.to, 'Objet': f.l, 'Messages': FS[f.id].n, 'Intégrés': FS[f.id].ok, 'Rejetés': FS[f.id].ko, 'En attente': FS[f.id].wt })), { sub: 'Cliquer sur un flux pour afficher ses messages · ✓ intégré · ✗ rejeté · ⏳ en attente' })}
  ${V('i20', 12, 'Paie par pays', `<div style="overflow:auto"><table class="bi-t"><thead><tr><th>Pays (ISO 3166-1)</th><th>Entité légale</th><th>Prestataire de paie</th><th>Devise (ISO 4217)</th><th>Fréquence</th><th class="r">Salariés payés</th><th class="r">Brut (devise locale)</th><th class="r">Brut (EUR)</th><th class="r">Net estimé (EUR)</th><th class="r">Coût employeur (EUR)</th><th class="r">Charges sal. / pat.</th><th class="r">Passage en paie</th><th>Étape du cycle</th><th>Déclarations locales</th><th>Identifiant national</th></tr></thead><tbody>${byC.map(x => { const T = x.T, fx = T.fx, eurv = v => v / fx; return `<tr style="cursor:pointer${st.itfCty === x.k ? ';background:#F3F2F1' : ''}" data-bi="itfcty" data-id="${x.k}"><td><b>${x.k}</b> <small style="color:#605E5C">${T.iso3}${T.sub ? ' · ' + T.sub : ''}</small><br>${esc(T.n)}</td><td><small>${esc(T.ent)}</small></td><td><small>${esc(T.prov)}</small></td><td><b>${T.cur}</b>${fx !== 1 ? `<br><small style="color:#605E5C">1 EUR = ${String(fx).replace('.', ',')} ${T.cur}</small>` : ''}</td><td><small>${esc(T.freq)}</small></td><td class="r">${x.n}</td><td class="r">${money(x.brut, T.cur)}</td><td class="r">${eur(eurv(x.brut))}</td><td class="r">${eur(eurv(x.net))}</td><td class="r">${eur(eurv(x.cout))}</td><td class="r">${x.brut ? pct(x.cotS / x.brut * 100, 1) + ' / ' + pct(x.cotP / x.brut * 100, 1) : '—'}</td><td class="r"><b style="color:${x.rate == null ? '#605E5C' : x.rate >= 95 ? '#107C10' : '#D13438'}">${pct(x.rate, 0)}</b>${x.bl ? `<br><small style="color:#D13438">${x.bl} bloqué(s)</small>` : ''}</td><td><small>${x.step >= 7 ? '✓ Clôturée' : esc(steps[x.step].l)} (${Math.min(7, x.step)}/7)</small></td><td><small>${esc(T.decl)}<br><span style="color:#605E5C">${esc(T.due)}</span></small></td><td><small>${esc(T.nid)}</small></td></tr>`; }).join('')}</tbody></table></div><p style="margin:8px 0 0;font-size:11.5px;color:#605E5C">Hors France : brut issu du SIRH converti au taux de change indicatif ; charges et retenues estimées par des taux moyens indicatifs par pays (calcul réel par le prestataire local). Cliquer sur un pays pour filtrer la page.</p>`, byC.map(x => ({ 'Code ISO': x.k, 'Pays': x.T.n, 'Entité': x.T.ent, 'Prestataire': x.T.prov, 'Devise': x.T.cur, 'Salariés': x.n, ['Brut (devise locale)']: Math.round(x.brut), 'Brut (EUR)': Math.round(x.brut / x.T.fx), 'Coût employeur (EUR)': Math.round(x.cout / x.T.fx), 'Taux de passage (%)': x.rate == null ? '' : Math.round(x.rate), 'Étape': x.step >= 7 ? 'Clôturée' : steps[x.step].l, 'Déclarations': x.T.decl })), { sub: P.label(ym) + ' · ' + byC.reduce((a, x) => a + x.n, 0) + ' salariés dans ' + byC.filter(x => x.n).length + ' pays' })}
  ${V('i21', sp(7), 'Coût employeur par pays (EUR)', colChart(byC.map(x => x.k + ' · ' + x.T.cur), [{ n: 'Salaire brut', v: byC.map(x => Math.round(x.brut / x.T.fx)), c: '#0A6ED1', fmt: eur }, { n: 'Charges patronales', v: byC.map(x => Math.round(x.cotP / x.T.fx)), c: '#E8A33D', fmt: eur }], { stack: true }), byC.map(x => ({ 'Pays': x.k, 'Brut (EUR)': Math.round(x.brut / x.T.fx), 'Charges patronales (EUR)': Math.round(x.cotP / x.T.fx) })))}
  ${V('i22', sp(5), 'Taux de passage en paie par pays', barChart(byC.map(x => ({ l: x.k + ' · ' + x.T.n, k: x.k, v: x.rate || 0, c: x.rate >= 95 ? '#107C10' : '#D13438', t: x.bl + ' bloqué(s) sur ' + x.n })), { lw: 140, fmt: v => pct(v, 0) }), byC.map(x => ({ 'Pays': x.k, 'Taux (%)': x.rate == null ? '' : Math.round(x.rate), 'Bloqués': x.bl, 'Salariés': x.n })))}
  ${V('i14', sp(7), 'État des flux', `<table class="bi-t"><thead><tr><th>Flux</th><th>Source → cible</th><th class="r">Messages</th><th class="r">Intégrés</th><th class="r">Rejetés</th><th class="r">En attente</th><th>Dernier message</th></tr></thead><tbody>${FLUX.map(f => { const s = FS[f.id], c = s.ko ? '#D13438' : s.wt ? '#E8A33D' : '#107C10'; return `<tr style="cursor:pointer${fF === f.id ? ';background:#F3F2F1' : ''}" data-bi="itfflux" data-id="${f.id}"><td><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${c};margin-right:7px"></span><b>${f.id}</b> ${esc(f.l)}</td><td>${esc(f.from)} → ${esc(f.to)}</td><td class="r">${s.n}</td><td class="r">${s.ok}</td><td class="r"${s.ko ? ' style="color:#D13438;font-weight:700"' : ''}>${s.ko}</td><td class="r"${s.wt ? ' style="color:#B4690E;font-weight:600"' : ''}>${s.wt}</td><td>${s.last && s.last.at ? esc(s.last.at.replace('T', ' ')) : '—'}</td></tr>`; }).join('')}</tbody></table>`, FLUX.map(f => ({ 'Flux': f.id + ' ' + f.l, 'Messages': FS[f.id].n, 'Intégrés': FS[f.id].ok, 'Rejetés': FS[f.id].ko, 'En attente': FS[f.id].wt })))}
  ${V('i10', sp(5), 'Raisons des blocages par catégorie', donut(catRows, { center: 'ouvertes', key: 'cat', sel: fC ? [fC] : [] }) + `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${catRows.map(r => `<button type="button" class="bi-clr" data-bi="itfcat" data-id="${r.k}" style="${fC === r.k ? 'background:#252423;color:#fff' : ''}">${esc(r.l)} · ${r.v}</button>`).join('')}${fC ? '<button type="button" class="bi-clr" data-bi="itfcat" data-id="">✕ toutes</button>' : ''}</div>`, catRows.map(r => ({ 'Catégorie': r.l, 'Anomalies ouvertes': r.v })))}
  ${V('i13', 12, 'Raison détaillée de chaque blocage' + (fC ? ' · ' + CAT[fC][0] : ''), detRows.length ? `<div style="overflow:auto;max-height:520px"><table class="bi-t"><thead><tr><th>Gravité</th><th>Catégorie</th><th>Salarié</th><th>Ce qui bloque</th><th>Champ · valeur actuelle</th><th>Règle de contrôle</th><th>Action corrective</th><th>Étape</th><th class="r">Brut</th><th>Responsable</th><th></th></tr></thead><tbody>${detRows.map(r => `<tr style="${r.done ? 'opacity:.5' : ''}"><td>${pill(SEV[r.sev][0], SEV[r.sev][1])}</td><td>${pill(CAT[r.cat][0], CAT[r.cat][1])}</td><td><b>${esc((r.c.prenom || '') + ' ' + (r.c.nom || ''))}</b><br><small style="color:#605E5C">${esc(ctyOf(r.c))} · ${esc(r.c.matricule || '')} · ${esc(svc(r.c.code_service))}</small></td><td><b>${esc(r.motif)}</b><br><small style="color:#605E5C">${esc(r.src)} · code ${esc(r.code)}</small></td><td><b>${esc(r.field)}</b><br><small style="color:#605E5C">${esc(r.val)}</small></td><td><small>${esc(r.rule)}</small></td><td><small>${esc(r.act)}</small></td><td>${esc(r.step)}</td><td class="r">${eur(r.brut)}</td><td><small>${esc(r.owner)}</small></td><td>${r.done ? pill('Traité', '#107C10') : r.step === 'Intégration' || r.src.startsWith('Flux') ? `<button type="button" class="bi-clr" data-bi="itfok" data-id="${esc(r.key)}">Corrigé, rejouer</button>` : r.cat === 'rib' ? `<button type="button" class="bi-clr" data-bi="gopaie" data-id="sepa">Corriger le RIB ↗</button>` : `<button type="button" class="bi-clr" data-bi="gopaie" data-id="ctl">Traiter ↗</button>`}</td></tr>`).join('')}</tbody></table></div>` : `<div class="bi-empty">Aucun blocage : tous les salariés de la période passent en paie.</div>`, exportRows, { sub: open.length + ' ouvert(s) · ' + (rows.length - open.length) + ' traité(s) · filtrer par catégorie avec l’anneau ci-dessus' })}
  ${V('i15', 12, 'Journal des messages', `<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px;font-size:12px">Flux ${sel('itfFlux', [['', 'Tous les flux']].concat(FLUX.map(f => [f.id, f.id + ' · ' + f.l])), fF)} Statut ${sel('itfSt', [['', 'Tous'], ['Intégré', 'Intégré'], ['Rejeté', 'Rejeté'], ['En attente', 'En attente']], fS)}<span style="color:#605E5C">${ML.length} message(s)</span></div><div style="overflow:auto;max-height:420px"><table class="bi-t"><thead><tr><th>Identifiant</th><th>Pays</th><th>Flux</th><th>Horodatage</th><th>Salarié</th><th>Objet SAP</th><th>Événement</th><th>Parcours</th><th>Statut</th><th>Erreur</th></tr></thead><tbody>${ML.slice(0, 200).map(m => { const stg = ['SAP', 'CPI', 'ADP', 'Intégré'], stop = m.st === 'Intégré' ? 4 : m.stage === 'CPI' ? 1 : m.st === 'En attente' ? 3 : 2; return `<tr><td><code style="font-size:11px">${esc(m.id)}</code></td><td><b>${esc(m.cty || '')}</b></td><td>${esc(m.flux)}</td><td>${m.at ? esc(m.at.replace('T', ' ')) : '—'}</td><td>${m.c ? esc((m.c.prenom || '') + ' ' + (m.c.nom || '')) : '<small style="color:#605E5C">' + (m.n || 0) + ' salariés</small>'}</td><td><small>${m.ent ? esc(ENT[m.ent]) : '—'}</small></td><td><small>${esc(m.ev)}</small></td><td style="white-space:nowrap">${stg.map((s, i) => `<span title="${s}" style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:3px;background:${i < stop ? '#107C10' : i === stop && m.st !== 'Intégré' ? STC[m.st] : '#E1DFDD'}"></span>`).join('')}</td><td>${pill(m.st, STC[m.st])}</td><td><small style="color:${m.st === 'Rejeté' ? '#D13438' : '#605E5C'}">${esc(m.err || '')}</small></td></tr>`; }).join('')}</tbody></table></div>`, ML.map(m => ({ 'Identifiant': m.id, 'Pays': m.cty, 'Flux': m.flux, 'Horodatage': m.at || '', 'Salarié': m.c ? (m.c.prenom || '') + ' ' + (m.c.nom || '') : (m.n || 0) + ' salariés', 'Objet SAP': m.ent ? ENT[m.ent] : '', 'Événement': m.ev, 'Statut': m.st, 'Erreur': m.err || '' })), { sub: 'Parcours : SAP SuccessFactors → SAP Integration Suite → ADP → intégré en paie' })}
  ${V('i9', sp(6), 'Du SIRH à la paie : où les salariés s’arrêtent', funnel([{ l: 'Salariés actifs (périmètre)', v: scope.length }, { l: 'Dans la période de paie', v: popIds.length }, { l: 'Intégrés par le flux SAP → ADP', v: popIds.length - itfBlocked.size }, { l: 'Sans blocage de contrôle', v: integrated.length }, { l: 'Bulletins calculés', v: integrated.filter(id => cstep(ctyOf(z.C(id))) > 2).length }, { l: 'Salaires payés', v: integrated.filter(id => cstep(ctyOf(z.C(id))) > 4).length }]), [], { sub: P.label(ym) })}
  ${V('i16', sp(6), 'Avancement du cycle de paie par pays', `<table class="bi-t"><thead><tr><th>Étape</th>${byC.map(x => `<th class="r">${x.k}</th>`).join('')}</tr></thead><tbody>${steps.map((s, i) => `<tr><td>${esc(s.l)}</td>${byC.map(x => `<td class="r">${x.step > i ? '<span style="color:#107C10;font-weight:700">✓</span>' : x.step === i ? '<span style="color:#E8A33D;font-weight:700" title="en cours">●</span>' : '<span style="color:#A19F9D">○</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table><p style="margin:8px 0 0;font-size:11.5px;color:#605E5C">✓ validée · ● en cours · ○ à venir · ${esc(P.label(ym))}</p>`, steps.map((s, i) => Object.assign({ 'Étape': s.l }, Object.fromEntries(byC.map(x => [x.k, x.step > i ? 'Validée' : x.step === i ? 'En cours' : 'À venir'])))))}
  </div>`;
}
function deckItf() {
  const X = window.__EUN_DECK, z = itfData(data()); if (!X || !X.Deck || !z) return null;
  const { C: Cc, nf, pc } = X, { P, ym, popIds, integrated, open, blockedIds, msgs } = z;
  const Dk = X.Deck({ L: L3, accent: '#0A6ED1', accent2: '#D13438', module: 'Monitoring Interface paie', sections: [{ key: 'itf', t: 'Flux SAP ↔ ADP et passage en paie', d: P.label(ym) }], source: 'Source : SIRH Eunomia, flux SAP SuccessFactors → ADP et module Paie · ' + P.label(ym) });
  const rate = popIds.length ? integrated.length / popIds.length * 100 : 0, cat = {}; open.forEach(r => { cat[r.cat] = (cat[r.cat] || 0) + 1; });
  const F = FLUX.map(f => [f.id + ' ' + f.l, fluxStat(msgs, f.id)]);
  Dk.slide('itf', pc(rate, 1) + ' des salariés passent en paie en ' + P.label(ym).toLowerCase() + ', ' + blockedIds.size + ' sont bloqués', 'Flux SAP ↔ ADP, raisons des blocages et actions correctives', els => {
    els.push(...X.card(36, 106, 430, 180, { title: 'État des flux', sub: 'messages intégrés, rejetés, en attente' }), ...X.table(44, 140, 414, ['Flux', 'Msg', 'OK', 'Rejets', 'Attente'], F.map(([l, s]) => [l, s.n, s.ok, s.ko ? { t: String(s.ko), pill: Cc.NEG } : '0', s.wt]), { cw: [.48, .13, .13, .13, .13], rh: 22, s: 7 }));
    els.push(...X.card(36, 298, 430, 202, { title: 'Raisons des blocages', sub: open.length + ' ouvert(s)' }), ...X.hbar(52, 332, 398, 160, Object.entries(cat).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: CAT[k][0], v, c: Cc.NEG })), { lw: 170, fmt: v => nf(v, 0) }));
    els.push(...X.card(478, 106, 446, 394, { title: 'Blocages à traiter en priorité', sub: 'raison et action corrective' }), ...X.table(486, 144, 430, ['Salarié', 'Raison', 'Action'], open.filter(r => r.sev === 'bloq').sort((a, b) => b.brut - a.brut).slice(0, 8).map(r => [(r.c.prenom || '') + ' ' + (r.c.nom || ''), CAT[r.cat][0] + ' : ' + r.motif, r.act.length > 70 ? r.act.slice(0, 69) + '…' : r.act]), { cw: [.24, .36, .4], rh: 40, s: 6.6 }));
  }, 'Taux de passage en paie : salariés de la période sans anomalie bloquante ouverte, rapportés aux salariés à payer. Les flux F1 et F2 transportent les données de SAP SuccessFactors vers ADP via SAP Integration Suite.');
  return Dk.finish();
}

function render(keep) {
  if (!st.open) return;
  if (!canSee()) { closeBI(); return; }
  ensureCss();
  let o = document.getElementById('eun-bi');
  if (!o) { o = document.createElement('div'); o.id = 'eun-bi'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', L3('Rapport analytique RH', 'HR analytics report', 'HR-Analysebericht')); document.body.appendChild(o); }
  const cv = o.querySelector('.bi-canvas'), sy = cv ? cv.scrollTop : 0;
  if (!PAGES().some(p => p[0] === st.page)) st.page = 'syn';
  EXPORT = {};
  const dd = data(), P = { syn: pageSyn, mov: pageMov, demo: pageDemo, abs: pageAbs, pay: pagePay, rec: pageRec, itf: pageItf }[st.page];
  const pg = PAGES().find(p => p[0] === st.page);
  o.innerHTML = `<div class="bi-top">${window.__EUN_MENU ? window.__EUN_MENU.html('bi', {}) : ''}<button type="button" class="lg" data-bi="home" title="${esc(L3('Retour à la page d’accueil', 'Back to home page', 'Zur Startseite'))}"><i>E</i>Eunomia</button><span class="sep"></span><h1>${esc(L3('Analytics RH', 'HR analytics', 'HR-Analytics'))}</h1><small>${esc(L3('Rapport', 'Report', 'Bericht'))} · ${esc(pg[1])}</small><span class="sp"></span>
    <button type="button" class="tb" data-bi="refresh" title="${esc(L3('Actualiser les données', 'Refresh data', 'Daten aktualisieren'))}"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></svg>${esc(L3('Actualiser', 'Refresh', 'Aktualisieren'))}</button>
    <button type="button" class="tb" data-bi="csvall"><svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>${esc(L3('Exporter la page', 'Export page', 'Seite exportieren'))}</button>
    <span class="pm"><button type="button" class="tb" data-bi="pptm" aria-haspopup="true" aria-expanded="${st.menu === 'ppt'}"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="13" rx="1"/><path d="M8 21h8M12 17v4M7 13l3-3 2 2 4-4"/></svg>PowerPoint ▾</button>${st.menu === 'ppt' ? `<div class="pmenu" role="menu"><button type="button" data-bi="ppt" data-id="">${esc(L3('Rapport complet (toutes les pages)', 'Full report (all pages)', 'Gesamtbericht (alle Seiten)'))}</button><button type="button" data-bi="ppt" data-id="${st.page}">${esc(L3('Page actuelle : ', 'Current page: ', 'Aktuelle Seite: ') + pg[1])}</button><small>${esc(L3('Diapositives modifiables, filtres et période appliqués', 'Editable slides, filters and period applied', 'Bearbeitbare Folien, Filter angewendet'))}</small></div>` : ''}</span>
    <button type="button" class="tb" data-bi="print"><svg viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg>PDF</button>
    <button type="button" class="tb" data-bi="pane"><svg viewBox="0 0 24 24"><path d="M4 5h16l-6 8v5l-4 2v-7z"/></svg>${esc(L3('Filtres', 'Filters', 'Filter'))}</button></div>
  <div class="bi-tabs" role="tablist" aria-label="${esc(L3('Pages du rapport', 'Report pages', 'Berichtsseiten'))}">${PAGES().map(([k, l]) => `<button type="button" role="tab" aria-selected="${st.page === k}" class="${st.page === k ? 'on' : ''}" data-bi="page" data-id="${k}">${esc(l)}</button>`).join('')}<span class="info">${esc(L3('Données actualisées à ', 'Data refreshed at ', 'Daten aktualisiert um '))}${st.refreshed.toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' })}</span></div>
  <div class="bi-main"><div class="bi-canvas">
    <div class="bi-head"><h2>${esc(pg[1])}<small>${esc(dd.r.label)} · ${num(dd.act.length)} ${esc(L3('collaborateurs actifs dans la sélection', 'active employees in selection', 'aktive Mitarbeitende in der Auswahl'))}</small></h2>
      <div class="bi-sl">${esc(L3('Période', 'Period', 'Zeitraum'))}<select data-biv2="per">${[['12m', L3('12 derniers mois', 'Last 12 months', 'Letzte 12 Monate')], ['24m', L3('24 derniers mois', 'Last 24 months', 'Letzte 24 Monate')], ['ytd', L3('Année en cours', 'Year to date', 'Laufendes Jahr')], ['y1', L3('Année précédente', 'Previous year', 'Vorjahr')], ['cus', L3('Personnalisée…', 'Custom…', 'Benutzerdefiniert…')]].map(([k, l]) => `<option value="${k}"${st.per === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      ${st.per === 'cus' ? `<div class="bi-sl">${esc(L3('Du', 'From', 'Von'))}<input type="date" data-biv2="from" value="${esc(st.from)}"></div><div class="bi-sl">${esc(L3('Au', 'To', 'Bis'))}<input type="date" data-biv2="to" value="${esc(st.to)}"></div>` : ''}
      ${slicer('svc')}${slicer('site')}${slicer('ctr')}${slicer('gen')}
      ${Object.values(st.f).some(a => a.length) ? `<button type="button" class="bi-clr" data-bi="clear">✕ ${esc(L3('Effacer les filtres', 'Clear filters', 'Filter löschen'))}</button>` : ''}
    </div>
    ${P(dd)}
  </div>${pane()}</div>`;
  const ncv = o.querySelector('.bi-canvas'); if (ncv && keep) ncv.scrollTop = sy;
  paintFocus();
  if (window.__EUN_MENU && window.__EUN_MENU.place) window.__EUN_MENU.place();
}
function paintFocus() {
  let f = document.getElementById('eun-bi-focus');
  if (!st.focus || !st.open) { if (f) f.remove(); return; }
  const v = document.querySelector(`#eun-bi .bi-canvas [data-vid="${st.focus}"]`); if (!v) { st.focus = null; if (f) f.remove(); return; }
  if (!f) { f = document.createElement('div'); f.id = 'eun-bi-focus'; document.getElementById('eun-bi').appendChild(f); }
  f.innerHTML = `<button type="button" class="bk" data-bi="unfocus">← ${esc(L3('Revenir au rapport', 'Back to report', 'Zurück zum Bericht'))}</button>` + v.outerHTML.replace(/grid-column:span \d+/, '');
}
function csv(rows, name) {
  if (!rows || !rows.length) return;
  const keys = Object.keys(rows[0]);
  const s = '﻿' + [keys].concat(rows.map(r => keys.map(k => r[k]))).map(r => r.map(v => { v = String(v ?? ''); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\r\n');
  window.__EUN_SAVE(name.replace(/[^\w\-àâçéèêëîïôûùüÿ ]+/gi, '').trim().replace(/\s+/g, '-') + '.csv', new Blob([s], { type: 'text/csv;charset=utf-8' }));
}
function openBI(page) { if (!canSee()) return; if (page) st.page = page; st.open = true; st.focus = null; st.menu = null; st.refreshed = new Date(); if (window.__OC_API) window.__OC_API.close(); if (window.__DK_API) window.__DK_API.close(); render(); }
function closeBI() { st.open = false; st.focus = null; const o = document.getElementById('eun-bi'); if (o) o.remove(); const t = document.getElementById('eun-bi-tip'); if (t) t.style.display = 'none'; }

/* ---------------- écriture PowerPoint (repris du module Recrutement) ---------------- */
const enc = new TextEncoder();
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) { // [{name, data:string|Uint8Array}] — méthode « stored »
  const parts = [], cen = []; let off = 0; const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  files.forEach(f => {
    const nb = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, c = crc32(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true); h.setUint32(14, c, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), nb, data);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true); ch.setUint32(16, c, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
    cen.push(new Uint8Array(ch.buffer), nb); off += 30 + nb.length + data.length;
  });
  const cs = cen.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/zip' });
}
const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const EMU = 12700;
function pptxSlides(slides, meta) {
  const hx = c => String(c || '#000000').replace('#', '').toUpperCase();
  const shapeXml = (e, id) => {
    const xf = `<a:xfrm><a:off x="${Math.round(e.x * EMU)}" y="${Math.round(e.y * EMU)}"/><a:ext cx="${Math.max(1, Math.round(e.w * EMU))}" cy="${Math.max(1, Math.round(e.h * EMU))}"/></a:xfrm>`;
    if (e.k === 'r') return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Forme ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${xf}<a:prstGeom prst="${e.rx ? 'roundRect' : 'rect'}"><a:avLst/></a:prstGeom>${e.f ? `<a:solidFill><a:srgbClr val="${hx(e.f)}"/></a:solidFill>` : '<a:noFill/>'}${e.l ? `<a:ln w="${Math.round((e.lw || 1) * EMU)}"><a:solidFill><a:srgbClr val="${hx(e.l)}"/></a:solidFill></a:ln>` : '<a:ln><a:noFill/></a:ln>'}</p:spPr></p:sp>`;
    const paras = (e.p || [{ t: e.t }]).map(pp => { const s = pp.s || e.s || 14, b = pp.b ?? e.b, c = pp.c || e.c || '#1D2939';
      const lines = String(pp.t ?? '').split('\n');
      return lines.map(t => `<a:p><a:pPr algn="${e.a === 'c' ? 'ctr' : e.a === 'r' ? 'r' : 'l'}"${pp.bul ? ` marL="${Math.round(s * 1.1 * EMU)}" indent="-${Math.round(s * 1.1 * EMU)}"` : ''}><a:lnSpc><a:spcPct val="${Math.round((e.lh || 1.22) * 83000)}"/></a:lnSpc>${pp.gap ? `<a:spcAft><a:spcPts val="${Math.round(pp.gap * 100)}"/></a:spcAft>` : ''}${pp.bul ? `<a:buFont typeface="Arial"/><a:buChar char="•"/>` : '<a:buNone/>'}</a:pPr>${t ? `<a:r><a:rPr lang="fr-FR" sz="${Math.round(s * 100)}" b="${b ? 1 : 0}" dirty="0"><a:solidFill><a:srgbClr val="${hx(c)}"/></a:solidFill><a:latin typeface="Arial"/><a:cs typeface="Arial"/></a:rPr><a:t>${xe(t)}</a:t></a:r>` : ''}<a:endParaRPr lang="fr-FR" sz="${Math.round(s * 100)}" dirty="0"/></a:p>`).join(''); }).join('');
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Texte ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xf}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="${e.v === 'm' ? 'ctr' : e.v === 'b' ? 'b' : 't'}" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>${paras}</p:txBody></p:sp>`;
  };
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const grp = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
  const files = [];
  const n = slides.length;
  files.push({ name: '[Content_Types].xml', data: H + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/><Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/><Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>${slides.map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')}</Types>` });
  files.push({ name: '_rels/.rels', data: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>' });
  files.push({ name: 'docProps/core.xml', data: H + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(meta.title)}</dc:title><dc:creator>${xe(meta.author)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>` });
  files.push({ name: 'docProps/app.xml', data: H + `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Eunomia HR</Application><Slides>${n}</Slides></Properties>` });
  files.push({ name: 'ppt/presentation.xml', data: H + `<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:lvl1pPr><a:defRPr lang="fr-FR"/></a:lvl1pPr></p:defaultTextStyle></p:presentation>` });
  files.push({ name: 'ppt/_rels/presentation.xml.rels', data: H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>${slides.map((_, i) => `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`).join('')}<Relationship Id="rId${n + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/><Relationship Id="rId${n + 3}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps" Target="viewProps.xml"/><Relationship Id="rId${n + 4}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/><Relationship Id="rId${n + 5}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles" Target="tableStyles.xml"/></Relationships>` });
  files.push({ name: 'ppt/presProps.xml', data: H + `<p:presentationPr ${NS}/>` });
  files.push({ name: 'ppt/viewProps.xml', data: H + `<p:viewPr ${NS}><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>` });
  files.push({ name: 'ppt/tableStyles.xml', data: H + '<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>' });
  files.push({ name: 'ppt/slideMasters/slideMaster1.xml', data: H + `<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${grp}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="3200"><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="1800"><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>` });
  files.push({ name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>' });
  files.push({ name: 'ppt/slideLayouts/slideLayout1.xml', data: H + `<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Vide"><p:spTree>${grp}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>` });
  files.push({ name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>' });
  const fill = c => `<a:solidFill><a:srgbClr val="${c}"/></a:solidFill>`;
  files.push({ name: 'ppt/theme/theme1.xml', data: H + `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Eunomia"><a:themeElements><a:clrScheme name="Eunomia"><a:dk1><a:srgbClr val="102A43"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="0F2A4C"/></a:dk2><a:lt2><a:srgbClr val="EEF3F9"/></a:lt2><a:accent1><a:srgbClr val="1F63C6"/></a:accent1><a:accent2><a:srgbClr val="E0A800"/></a:accent2><a:accent3><a:srgbClr val="12B76A"/></a:accent3><a:accent4><a:srgbClr val="7A9CC6"/></a:accent4><a:accent5><a:srgbClr val="B42318"/></a:accent5><a:accent6><a:srgbClr val="52667F"/></a:accent6><a:hlink><a:srgbClr val="1F63C6"/></a:hlink><a:folHlink><a:srgbClr val="174C9A"/></a:folHlink></a:clrScheme><a:fontScheme name="Eunomia"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Eunomia"><a:fillStyleLst>${fill('FFFFFF')}${fill('EEF3F9')}${fill('1F63C6')}</a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>` });
  slides.forEach((sl, i) => {
    let id = 2; const body = sl.els.map(e => shapeXml(e, id++)).join('');
    files.push({ name: `ppt/slides/slide${i + 1}.xml`, data: H + `<p:sld ${NS}><p:cSld><p:spTree>${grp}${body}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>` });
    files.push({ name: `ppt/slides/_rels/slide${i + 1}.xml.rels`, data: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/></Relationships>' });
  });
  return zip(files);
}

/* ---------------- export PowerPoint du rapport : charte « finance corporate » ---------------- */
const NAVY = '#0B1F3A', BLUE = '#1F4E79', YEL = '#B8913A', INK = '#14213D', MUT = '#5F6B7A', LINE = '#C9D2DD', SOFT = '#F3F5F8', GRID = '#E4E9EF', STEEL = '#5B84B1', POS = '#0E7A4B', NEG = '#B3261E', AMB = '#C77700', ROSE = '#9E3B5A', GOLD = '#B8913A';
const PALF = ['#0B1F3A', '#1F4E79', '#5B84B1', '#B8913A', '#8FA9C7', '#4A6274', '#C9D6E3', '#7A5C2E', '#2E6F95', '#A7B4C2'];
const T_ = (x, y, w, h, t, o = {}) => Object.assign({ k: 't', x, y, w, h, p: Array.isArray(t) ? t : [{ t: String(t ?? '') }] }, o);
const R_ = (x, y, w, h, f, o = {}) => Object.assign({ k: 'r', x, y, w, h, f }, o);
let TRACK = [], FIG = 0;
function pFrame(n, sec, title, dd) {
  const els = [R_(0, 0, 960, 540, '#FFFFFF'), R_(0, 0, 960, 4, NAVY), R_(0, 4, 960, 1.2, GOLD)];
  // fil d'Ariane des sections, façon banque d'affaires
  let tx = 920; const tr = TRACK.slice().reverse();
  tr.forEach(s => { const w = Math.max(44, s.length * 4.7 + 14); tx -= w; const on = s === sec; els.push(T_(tx, 15, w, 12, s.toUpperCase(), { s: 6.5, b: on, c: on ? NAVY : '#8A96A6', a: 'c' })); if (on) els.push(R_(tx + 6, 29, w - 12, 1.6, GOLD)); });
  const si = TRACK.indexOf(sec); if (si >= 0) els.push(R_(40, 14, 14, 14, NAVY), T_(40, 14, 14, 14, String(si + 1), { s: 7, b: true, c: '#FFFFFF', a: 'c', v: 'm' }));
  els.push(T_(si >= 0 ? 60 : 40, 15, 260, 12, sec.toUpperCase(), { s: 8, b: true, c: NAVY }),
    T_(40, 40, 880, 44, title, { s: 19, b: true, c: NAVY, lh: 1.08 }), R_(40, 86, 880, 1, NAVY),
    R_(40, 506, 880, 0.5, LINE),
    T_(40, 511, 640, 20, [{ t: L3('Source : SIRH Eunomia, données au ', 'Source: Eunomia HRIS, data as of ', 'Quelle: Eunomia HRIS, Stand ') + D(dd.asOf).toLocaleDateString(LOC()) + L3(' ; période ', '; period ', '; Zeitraum ') + dd.r.label + L3(' ; périmètre : ', '; scope: ', '; Umfang: ') + filtersLabel() + '.' }], { s: 6.5, c: MUT, lh: 1.15 }),
    T_(690, 511, 200, 12, 'Eunomia HR  |  ' + L3('Strictement confidentiel', 'Strictly confidential', 'Streng vertraulich'), { s: 6.5, b: true, c: NAVY, a: 'r' }),
    T_(896, 511, 24, 12, String(n), { s: 7.5, b: true, c: NAVY, a: 'r' }));
  return els;
}
const filtersLabel = () => { const F = FL(), parts = Object.keys(st.f).filter(k => st.f[k].length).map(k => F[k] + ' : ' + st.f[k].map(v => lab(k, v)).join(', ')); return parts.length ? parts.join(' · ') : (isRH() ? L3('Toute l’entreprise', 'Whole company', 'Gesamtunternehmen') : L3('Équipe du manager', 'Manager’s team', 'Team')); };
function pTile(x, y, w, h, label, val, sub, tone) {
  const c = tone === 'up' ? POS : tone === 'dn' ? NEG : MUT;
  return [R_(x, y, w, 1.8, NAVY), R_(x + w + 5.5, y + 10, .5, h - 14, LINE), T_(x, y + 8, w - 8, 18, String(label).toUpperCase(), { s: 6.8, b: true, c: MUT, lh: 1.1 }), T_(x, y + 24, w - 8, 28, val, { s: 22, b: true, c: NAVY }), T_(x, y + h - 16, w - 8, 12, sub || '', { s: 7, b: tone === 'up' || tone === 'dn', c })];
}
function pBox(x, y, w, h, lines, label) {
  const L = lines.filter(Boolean), els = [R_(x, y, w, h, SOFT), R_(x, y, 2.5, h, GOLD), T_(x + 16, y + 12, w - 30, 12, String(label || L3('Messages clés', 'Key messages', 'Kernaussagen')).toUpperCase(), { s: 7.5, b: true, c: NAVY }), R_(x + 16, y + 28, 26, 1.2, GOLD)];
  let yy = y + 38; const per = Math.max(30, Math.min(46, (h - 46) / Math.max(1, L.length)));
  L.forEach((t, i) => { els.push(R_(x + 16, yy + 1, 13, 13, NAVY), T_(x + 16, yy + 1, 13, 13, String(i + 1), { s: 7, b: true, c: '#FFFFFF', a: 'c', v: 'm' }), T_(x + 36, yy, w - 50, per - 4, t, { s: 8.8, c: INK, lh: 1.22 })); yy += per; });
  return els;
}
function pLegend(x, y, series) { const out = []; let lx = x; series.forEach(s => { out.push(R_(lx, y + 3, 7, 7, s.c), T_(lx + 11, y, 160, 12, s.n, { s: 7.5, c: MUT })); lx += 20 + String(s.n).length * 4.3 + 10; }); return out; }
function pCols(x, y, w, h, cats, series, o = {}) {
  const els = series.length > 1 || o.legend ? pLegend(x, y, series) : [], top = y + (els.length ? 20 : 6), ph = h - (top - y) - 20, base = top + ph, stack = !!o.stack, single = series.length === 1 && !stack;
  const tot = cats.map((_, i) => series.reduce((s, z) => s + (z.v[i] || 0), 0)), max = Math.max(1, ...(stack ? tot : series.flatMap(s => s.v.map(v => v || 0)))) * 1.14;
  const gw = w / Math.max(1, cats.length), bw = stack ? Math.min(24, gw * .52) : Math.min(18, gw * .6 / series.length);
  for (let g = 1; g <= 3; g++) els.push(R_(x, base - ph * g / 3, w, 0.35, GRID));
  els.push(R_(x, base, w, 0.9, INK));
  const step = Math.ceil(cats.length / 12);
  cats.forEach((c, i) => { const cx = x + i * gw + gw / 2; let acc = 0; const last = i === cats.length - 1;
    series.forEach((s, j) => { const v = s.v[i] || 0, bh = v / max * ph, x0 = stack ? cx - bw / 2 : cx - bw * series.length / 2 + j * bw, y0 = stack ? base - (acc + v) / max * ph : base - bh; const col = single ? (last ? GOLD : ([BLUE, GOLD].includes(s.c) || !s.c ? NAVY : s.c)) : s.c; els.push(R_(x0, y0, stack ? bw : bw - 1.5, Math.max(bh, v ? .8 : 0), col)); if (!stack && o.labels !== false && v && cats.length <= 14) els.push(T_(x0 - 8, y0 - 11, bw + 14, 10, o.fmt ? o.fmt(v) : num(v, 1), { s: 6.8, b: single && last, c: INK, a: 'c' })); acc += v; });
    if (stack && o.labels !== false && tot[i] && cats.length <= 14) els.push(T_(cx - 20, base - tot[i] / max * ph - 11, 40, 10, num(tot[i], 0), { s: 6.8, b: true, c: INK, a: 'c' }));
    if (i % step === 0) els.push(T_(x + i * gw - 6, base + 5, gw + 12, 10, c, { s: 6.5, c: MUT, a: 'c' })); });
  return els;
}
function pBars(x, y, w, h, rows, o = {}) {
  const els = [], lw = o.lw || 130, rh = Math.min(o.rmax || 24, h / Math.max(1, rows.length)), bh = Math.min(11, rh - 8), aw = w - lw - 48, max = Math.max(1e-9, ...rows.map(r => r.v || 0));
  rows.forEach((r, i) => { const ry = y + i * rh, bw = (r.v || 0) / max * aw, col = r.c || (i === 0 && o.hl !== false ? GOLD : (o.c && ![BLUE, GOLD].includes(o.c) ? o.c : NAVY)); els.push(T_(x, ry, lw - 8, rh, r.l, { s: 8, c: INK, v: 'm', b: i === 0 && o.hl !== false }), R_(x + lw, ry + (rh - bh) / 2, Math.max(bw, r.v ? .8 : 0), bh, col), T_(x + lw + bw + 5, ry, 60, rh, o.fmt ? o.fmt(r.v) : num(r.v, 1), { s: 7.8, b: true, c: INK, v: 'm' }), R_(x, ry + rh - .3, w, .3, GRID)); });
  els.push(R_(x + lw, y, .7, rows.length * rh, INK));
  return els;
}
function pTable(x, y, w, head, rows, cw, o = {}) {
  const els = [], rh = o.rh || 20, s = o.s || 8.2; let cx = x; const ws = cw.map(p => p * w);
  els.push(R_(x, y, w, rh, NAVY));
  head.forEach((hd, i) => { els.push(T_(cx + 6, y, ws[i] - 10, rh, String(hd).toUpperCase(), { s: s - 1.6, b: true, c: '#FFFFFF', v: 'm', a: i && !o.left ? 'r' : 'l' })); cx += ws[i]; });
  rows.forEach((r, ri) => { const yy = y + rh * (ri + 1); cx = x; if (ri % 2) els.push(R_(x, yy, w, rh, SOFT)); r.forEach((v, i) => { const t = typeof v === 'object' && v ? v : { t: v }; els.push(T_(cx + 6, yy, ws[i] - 10, rh, String(t.t ?? ''), { s, c: t.c || INK, v: 'm', a: i && !o.left ? 'r' : 'l', b: !i || t.b })); cx += ws[i]; }); });
  els.push(R_(x, y + rh * (rows.length + 1), w, .9, NAVY));
  return els;
}
function pStack100(x, y, w, h, rows) {
  const tot = rows.reduce((s, r) => s + r.v, 0) || 1, els = []; let ax = x;
  rows.forEach((r, i) => { const ww = r.v / tot * w, col = r.c || PALF[i % PALF.length]; els.push(R_(ax, y, Math.max(ww - 1, 0), h, col)); if (ww > 34) els.push(T_(ax, y, ww, h, pct(r.v / tot * 100, 0), { s: 8.5, b: true, c: ['#C9D6E3', '#A7B4C2', '#8FA9C7'].includes(col) ? NAVY : '#FFFFFF', a: 'c', v: 'm' })); ax += ww; });
  els.push(...pLegend(x, y + h + 7, rows.map((r, i) => ({ n: r.l + ' (' + num(r.v) + ')', c: r.c || PALF[i % PALF.length] }))));
  return els;
}
function pBridge(x, y, w, h, steps) { // pont en cascade : [{l, v, kind:'tot'|'pos'|'neg'}]
  const els = [], top = y + 14, ph = h - 34, base = top + ph; let run = 0; const lv = []; steps.forEach(s => { if (s.kind === 'tot') run = s.v; else run += s.kind === 'neg' ? -s.v : s.v; lv.push(run); });
  const lo = Math.min(...steps.map((s, i) => s.kind === 'tot' ? s.v : Math.min(lv[i], lv[i - 1] ?? lv[i]))), hi = Math.max(...lv, ...steps.filter(s => s.kind === 'tot').map(s => s.v));
  const floor = Math.max(0, lo - (hi - lo) * 1.2 - 1), sc = v => base - (v - floor) / ((hi - floor) * 1.08 || 1) * ph, gw = w / steps.length, bw = Math.min(40, gw * .62);
  els.push(R_(x, base, w, .9, INK));
  steps.forEach((s, i) => { const cx = x + i * gw + (gw - bw) / 2; let y0, y1, col;
    if (s.kind === 'tot') { y0 = sc(s.v); y1 = base; col = NAVY; } else { const a = lv[i - 1], b = lv[i]; y0 = sc(Math.max(a, b)); y1 = sc(Math.min(a, b)); col = s.kind === 'neg' ? NEG : POS; }
    els.push(R_(cx, y0, bw, Math.max(1, y1 - y0), col), T_(cx - 10, y0 - 12, bw + 20, 10, (s.kind === 'pos' ? '+' : s.kind === 'neg' ? '-' : '') + num(s.v), { s: 7.5, b: true, c: s.kind === 'tot' ? NAVY : col, a: 'c' }), T_(x + i * gw, base + 4, gw, 18, s.l, { s: 6.8, c: MUT, a: 'c', lh: 1.05 }));
    if (i < steps.length - 1) els.push(R_(cx + bw, sc(lv[i]) - .3, gw - bw, .6, '#8A96A6')); });
  if (floor > 0) els.push(T_(x, base + 22, w, 9, L3('Axe tronqué à ', 'Axis starts at ', 'Achse ab ') + num(Math.round(floor)), { s: 6, c: '#8A96A6' }));
  return els;
}
const rag = (st2) => st2 === 'g' ? POS : st2 === 'r' ? NEG : AMB;
function deckSlides(only) {
  const dd = data(), pv = prevData(dd), act = dd.act, F = L3('Femmes', 'Women', 'Frauen'), H = L3('Hommes', 'Men', 'Männer');
  const turn = dd.sor.length / dd.avgHead * 100 * (12 / Math.max(1, dd.ms.length)), absRate = dd.workDays ? dd.absDays / dd.workDays * 100 : null;
  const ages = act.filter(c => c.date_naissance).map(c => yearsBetween(c.date_naissance, dd.asOf)), sen = act.filter(c => c.date_embauche).map(c => yearsBetween(c.date_embauche, dd.asOf));
  const svcs = [...new Set(dd.B.map(c => c.code_service))], cats = dd.ms.map(mLabel);
  const slides = []; let n = 0;
  const push = (id, title, els) => { els.slice().forEach(e => { if (e.k === 't' && e.s === 10 && e.b && e.c === NAVY && e.p && e.p.length === 1) { FIG++; e.p = [{ t: L3('FIG. ', 'EXHIBIT ', 'ABB. ') + FIG + '   ' + String(e.p[0].t).toUpperCase() }]; e.s = 7.5; e.c = NAVY; els.push(R_(e.x, e.y + 13, Math.min(e.w, 420), .5, LINE)); } }); slides.push({ id, title, els }); };
  FIG = 0; const SECN = { syn: L3('Synthèse', 'Overview', 'Übersicht'), mov: L3('Mouvements', 'Movements', 'Bewegungen'), demo: L3('Démographie', 'Demographics', 'Demografie'), abs: L3('Absentéisme', 'Absenteeism', 'Fehlzeiten'), pay: L3('Rémunération', 'Compensation', 'Vergütung'), rec: L3('Recrutement', 'Recruiting', 'Recruiting') };
  const SECS = ['syn', 'mov', 'demo', 'abs', 'pay', 'rec'].filter(k => (!only || only === k) && (k !== 'pay' || isRH()));
  TRACK = (only ? [] : [L3('Synthèse exécutive', 'Executive summary', 'Management Summary')]).concat(SECS.map(k => SECN[k])).concat(only ? [] : [L3('Annexe', 'Appendix', 'Anhang')]);
  const want = k => !only || only === k;
  // couverture
  if (!only) { n++; const els = [R_(0, 0, 960, 540, NAVY), R_(0, 0, 18, 540, GOLD)];
    [62, 96, 84, 128, 150, 186, 220].forEach((hh, i) => els.push(R_(610 + i * 44, 400 - hh, 30, hh, i === 6 ? GOLD : ['#16325C', '#1C3D6E', '#234A80', '#2B5892', '#3767A3', '#4677B3'][i])));
    els.push(R_(600, 400, 330, .8, '#5B84B1'), R_(600, 132, 330, .5, '#2B4A72'), R_(600, 206, 330, .5, '#2B4A72'), R_(600, 280, 330, .5, '#2B4A72'),
      T_(60, 52, 500, 12, 'EUNOMIA HR', { s: 10, b: true, c: GOLD }), T_(60, 68, 500, 12, L3('Direction des ressources humaines', 'Human Resources', 'Personalwesen'), { s: 8.5, c: '#A7B4C2' }),
      T_(60, 160, 520, 14, L3('REVUE DE PERFORMANCE RH', 'HR PERFORMANCE REVIEW', 'HR-PERFORMANCE-REVIEW'), { s: 9.5, b: true, c: GOLD }), R_(60, 180, 60, 1.6, GOLD),
      T_(60, 192, 520, 96, L3('Capital humain : indicateurs clés et points d’attention', 'Human capital: key indicators and watch points', 'Humankapital: Kennzahlen und Handlungsfelder'), { s: 30, b: true, c: '#FFFFFF', lh: 1.06 }),
      T_(60, 300, 520, 40, dd.r.label + '  ·  ' + filtersLabel(), { s: 12, c: '#C9D6E3' }),
      R_(60, 430, 500, .5, '#2B4A72'),
      T_(60, 442, 150, 10, L3('PRÉPARÉ POUR', 'PREPARED FOR', 'FÜR'), { s: 6.5, b: true, c: '#8FA9C7' }), T_(60, 455, 170, 26, L3('Comité de direction', 'Executive committee', 'Geschäftsleitung'), { s: 9.5, b: true, c: '#FFFFFF' }),
      T_(240, 442, 150, 10, L3('PRÉPARÉ PAR', 'PREPARED BY', 'ERSTELLT VON'), { s: 6.5, b: true, c: '#8FA9C7' }), T_(240, 455, 170, 26, user() ? user().prenom + ' ' + user().nom : 'Eunomia', { s: 9.5, b: true, c: '#FFFFFF' }),
      T_(420, 442, 150, 10, L3('DATE', 'DATE', 'DATUM'), { s: 6.5, b: true, c: '#8FA9C7' }), T_(420, 455, 150, 26, new Date().toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' }), { s: 9.5, b: true, c: '#FFFFFF' }),
      T_(60, 506, 600, 12, L3('STRICTEMENT CONFIDENTIEL · Diffusion restreinte aux destinataires · Indicateurs agrégés, aucune donnée individuelle', 'STRICTLY CONFIDENTIAL · Restricted distribution · Aggregated indicators only', 'STRENG VERTRAULICH · Nur aggregierte Kennzahlen'), { s: 6.5, b: true, c: '#8FA9C7' }));
    push('cover', L3('Analytics RH', 'HR analytics', 'HR-Analytics'), els); }
  // sommaire
  if (!only) { n++; const els = pFrame(n, L3('Sommaire', 'Contents', 'Inhalt'), L3('Sommaire', 'Contents', 'Inhalt'), dd);
    const DESC = { syn: L3('Effectif, ETP, mouvements et indicateurs de structure', 'Headcount, FTE, movements and structure', 'Belegschaft und Struktur'), mov: L3('Pont d’effectif, turnover et motifs de départ', 'Headcount bridge, turnover and exit reasons', 'Brücke, Fluktuation, Gründe'), demo: L3('Pyramide des âges, mixité, contrats, profils par département', 'Age pyramid, gender mix, contracts', 'Alter, Geschlecht, Verträge'), abs: L3('Taux, volumes et concentration de l’absentéisme', 'Absence rate, volumes and concentration', 'Quote und Volumen'), pay: L3('Masse salariale, médianes et égalité professionnelle', 'Payroll, medians and pay equity', 'Lohnsumme und Entgeltgleichheit'), rec: L3('Entonnoir, délais et performance des canaux', 'Funnel, time to hire and channels', 'Trichter und Kanäle') };
    const L = [[L3('Synthèse exécutive', 'Executive summary', 'Management Summary'), L3('Messages clés et tableau de bord des indicateurs', 'Key messages and KPI scorecard', 'Kernaussagen und Scorecard')]].concat(SECS.map(k => [SECN[k], DESC[k]])).concat([[L3('Annexe', 'Appendix', 'Anhang'), L3('Définitions et méthode de calcul', 'Definitions and method', 'Definitionen')]]);
    L.forEach(([t, dsc], i) => { const yy = 110 + i * 46; els.push(T_(40, yy, 60, 36, p2(i + 1), { s: 24, b: true, c: GOLD, v: 'm' }), T_(110, yy + 2, 420, 18, t, { s: 13, b: true, c: NAVY }), T_(110, yy + 20, 520, 14, dsc, { s: 8.5, c: MUT }), T_(860, yy, 60, 36, String(i + 3), { s: 10.5, b: true, c: NAVY, a: 'r', v: 'm' }), R_(40, yy + 41, 880, .5, LINE)); });
    push('toc', 'Sommaire', els); }
  // synthèse exécutive
  if (!only) { n++;
    const prevTurn = pv.head ? pv.sor / pv.head * 100 * (12 / Math.max(1, dd.ms.length)) : null, women = act.filter(c => genre(c.genre) === F).length;
    const A2 = act.filter(c => salary(c) != null), full = c => salary(c) / Math.max(.1, fte(c)), fA = A2.filter(c => genre(c.genre) === F).map(full), hA = A2.filter(c => genre(c.genre) === H).map(full), gap = fA.length && hA.length ? (median(hA) - median(fA)) / median(hA) * 100 : null;
    const dH = act.length - pv.head, fmtD = (v, d = 0, u = '') => v == null || isNaN(v) ? '—' : (v > 0 ? '+' : v < 0 ? '-' : '') + num(Math.abs(v), d) + u;
    const SC = [[L3('Effectif actif', 'Active headcount', 'Belegschaft'), num(act.length), num(pv.head), fmtD(dH), dH >= 0 ? 'g' : 'a'], [L3('Entrées', 'Hires', 'Eintritte'), num(dd.ent.length), num(pv.ent), fmtD(dd.ent.length - pv.ent), dd.ent.length >= pv.ent ? 'g' : 'a'], [L3('Sorties', 'Leavers', 'Austritte'), num(dd.sor.length), num(pv.sor), fmtD(dd.sor.length - pv.sor), dd.sor.length <= pv.sor ? 'g' : 'r'], [L3('Turnover annualisé', 'Annualised turnover', 'Fluktuation'), pct(turn), pct(prevTurn), prevTurn == null ? '—' : fmtD(turn - prevTurn, 1, ' pt'), turn <= 10 ? 'g' : turn <= 15 ? 'a' : 'r'], [L3('Absentéisme', 'Absence rate', 'Fehlzeiten'), pct(absRate, 2), '—', L3('seuil 5 %', 'threshold 5%', 'Schwelle 5 %'), absRate == null ? 'a' : absRate < 4 ? 'g' : absRate < 5 ? 'a' : 'r'], [L3('Part des femmes', 'Share of women', 'Frauenanteil'), pct(act.length ? women / act.length * 100 : null, 0), '—', L3('cible 40-60 %', 'target 40-60%', 'Ziel 40-60 %'), act.length && women / act.length >= .4 && women / act.length <= .6 ? 'g' : 'a']].concat(isRH() ? [[L3('Écart salarial F/H', 'Gender pay gap', 'Gender Pay Gap'), gap == null ? '—' : pct(gap, 1), '—', L3('seuil 5 %', 'threshold 5%', 'Schwelle 5 %'), gap == null ? 'a' : Math.abs(gap) <= 5 ? 'g' : 'r']] : []);
    const msgs = [[L3('Effectif ', 'Headcount ', 'Belegschaft ') + (dH > 0 ? L3('en hausse', 'up', 'steigend') : dH < 0 ? L3('en baisse', 'down', 'sinkend') : L3('stable', 'stable', 'stabil')) + ' : ' + num(act.length) + L3(' collaborateurs', ' employees', ' MA'), L3('Variation de ', 'Change of ', 'Veränderung ') + fmtD(dH) + L3(' sur la période, ', ' over the period, ', ' im Zeitraum, ') + num(dd.ent.length) + L3(' entrées pour ', ' hires for ', ' Eintritte, ') + num(dd.sor.length) + L3(' sorties.', ' leavers.', ' Austritte.')],
      [L3('Turnover annualisé de ', 'Annualised turnover of ', 'Fluktuation ') + pct(turn), prevTurn == null ? L3('Pas de base de comparaison sur la période précédente.', 'No prior-period baseline.', 'Keine Vergleichsbasis.') : L3('Contre ', 'Versus ', 'Gegenüber ') + pct(prevTurn) + L3(' sur la période précédente (', ' in the prior period (', ' in der Vorperiode (') + fmtD(turn - prevTurn, 1, ' pt') + ').'],
      [L3('Absentéisme à ', 'Absence rate at ', 'Fehlzeiten bei ') + pct(absRate, 2), num(dd.absDays) + L3(' jours d’absence hors congés ; ', ' absence days excl. leave; ', ' Fehltage; ') + (absRate != null && absRate >= 5 ? L3('au-dessus du seuil d’alerte de 5 %, plan d’action à engager.', 'above the 5% alert threshold, action plan required.', 'über 5 %, Maßnahmen nötig.') : L3('sous le seuil d’alerte de 5 %.', 'below the 5% alert threshold.', 'unter 5 %.'))],
      isRH() && gap != null ? [L3('Écart salarial médian F/H de ', 'Median gender pay gap of ', 'Gender Pay Gap ') + pct(gap, 1), Math.abs(gap) > 5 ? L3('Supérieur au seuil de 5 % de la directive (UE) 2023/970 : justification par classification à documenter.', 'Above the 5% EU Directive 2023/970 threshold: justification required.', 'Über 5 %: Begründung nötig.') : L3('Dans le seuil de 5 % de la directive (UE) 2023/970.', 'Within the 5% EU threshold.', 'Innerhalb 5 %.')] : [L3('Part des femmes : ', 'Share of women: ', 'Frauenanteil: ') + pct(act.length ? women / act.length * 100 : null, 0), L3('Mixité mesurée sur l’effectif actif à fin de période.', 'Gender mix measured on active headcount.', 'Gemessen am aktiven Bestand.')]];
    const els = pFrame(n, TRACK[0], msgs[0][0] + L3(', turnover à ', ', turnover at ', ', Fluktuation ') + pct(turn) + L3(' et absentéisme à ', ' and absence rate at ', ' und Fehlzeiten ') + pct(absRate, 2), dd);
    els.push(T_(40, 100, 480, 12, L3('MESSAGES CLÉS', 'KEY MESSAGES', 'KERNAUSSAGEN'), { s: 7.5, b: true, c: NAVY }), R_(40, 114, 480, .5, LINE));
    msgs.forEach(([h1, t], i) => { const yy = 124 + i * 92; els.push(R_(40, yy, 26, 26, NAVY), T_(40, yy, 26, 26, String(i + 1), { s: 12, b: true, c: '#FFFFFF', a: 'c', v: 'm' }), T_(78, yy - 1, 440, 32, h1, { s: 11.5, b: true, c: NAVY, lh: 1.12 }), T_(78, yy + 32, 440, 48, t, { s: 9, c: INK, lh: 1.3 }), i < msgs.length - 1 ? R_(78, yy + 82, 440, .5, GRID) : R_(0, 0, 0, 0, '#FFFFFF')); });
    els.push(T_(550, 100, 370, 12, L3('TABLEAU DE BORD', 'KPI SCORECARD', 'SCORECARD'), { s: 7.5, b: true, c: NAVY }), ...pTable(550, 116, 370, [L3('Indicateur', 'Measure', 'Kennzahl'), L3('Actuel', 'Current', 'Aktuell'), L3('Préc.', 'Prior', 'Vorher'), L3('Écart', 'Var.', 'Abw.'), ''], SC.map(r => [r[0], { t: r[1], b: true }, { t: r[2], c: MUT }, { t: r[3], c: /^\+/.test(r[3]) ? POS : /^-/.test(r[3]) ? NEG : MUT }, '']), [.38, .18, .14, .2, .1], { rh: 26, s: 8 }));
    SC.forEach((r, i) => els.push(R_(550 + 370 * .9 + 9, 116 + 26 * (i + 1) + 8, 10, 10, rag(r[4]))));
    const ly = 116 + 26 * (SC.length + 1) + 12; [['g', L3('Conforme', 'On track', 'Im Plan')], ['a', L3('À surveiller', 'Watch', 'Beobachten')], ['r', L3('Action requise', 'Action required', 'Handeln')]].forEach(([k, l], i) => els.push(R_(550 + i * 110, ly + 2, 7, 7, rag(k)), T_(561 + i * 110, ly, 96, 10, l, { s: 7, c: MUT })));
    els.push(T_(550, ly + 18, 370, 30, L3('Préc. : période de même durée immédiatement antérieure. Seuils internes indicatifs.', 'Prior: preceding period of equal length. Indicative internal thresholds.', 'Vorher: gleich lange Vorperiode.'), { s: 6.5, c: MUT, lh: 1.2 }));
    push('exec', 'Synthèse exécutive', els); }
  // synthèse
  if (want('syn')) { n++;
    const dHead = act.length - pv.head, svcRows = svcs.map(k => ({ l: svc(k), v: act.filter(c => c.code_service === k).length })).sort((a, b) => b.v - a.v);
    const women = act.filter(c => genre(c.genre) === F).length;
    const els = pFrame(n, L3('Synthèse', 'Overview', 'Übersicht'), L3('Effectif de ', 'Headcount of ', 'Belegschaft von ') + num(act.length) + L3(' collaborateurs', ' employees', ' Mitarbeitenden') + (dHead ? ' (' + (dHead > 0 ? '+' : '') + dHead + L3(' sur la période)', ' over the period)', ' im Zeitraum)') : L3(', stable sur la période', ', stable over the period', ', stabil')), dd);
    [[L3('Effectif actif', 'Active headcount', 'Belegschaft'), num(act.length), (dHead >= 0 ? '▲ +' : '▼ ') + dHead + L3(' vs période préc.', ' vs prev. period', ' vs Vorperiode'), dHead >= 0 ? 'up' : 'dn'], [L3('ETP', 'FTE', 'VZÄ'), num(act.reduce((s, c) => s + fte(c), 0), 1), L3('équivalents temps plein', 'full-time equivalents', 'Vollzeitäquivalente')], [L3('Entrées / sorties', 'Hires / leavers', 'Ein-/Austritte'), dd.ent.length + ' / ' + dd.sor.length, L3('solde ', 'net ', 'Saldo ') + (dd.ent.length - dd.sor.length > 0 ? '+' : '') + (dd.ent.length - dd.sor.length)], [L3('Turnover annualisé', 'Annualised turnover', 'Fluktuation'), pct(turn), L3('sorties / effectif moyen', 'leavers / avg headcount', 'Austritte / Ø')], [L3('Absentéisme', 'Absence rate', 'Fehlzeiten'), pct(absRate, 2), L3('hors CP et RTT', 'excl. paid leave', 'ohne Urlaub')], [L3('Âge moyen', 'Average age', 'Ø Alter'), ages.length ? num(avg(ages), 1) + L3(' ans', ' yrs', ' J.') : '—', L3('ancienneté ', 'tenure ', 'Zugehörigkeit ') + (sen.length ? num(avg(sen), 1) + L3(' ans', ' yrs', ' J.') : '—')], [L3('Part des femmes', 'Share of women', 'Frauenanteil'), pct(act.length ? women / act.length * 100 : null, 0), L3('effectif actif', 'active headcount', 'aktiv')], [L3('Temps partiel', 'Part-time', 'Teilzeit'), pct(act.length ? act.filter(c => fte(c) < 1).length / act.length * 100 : null, 0), L3('des collaborateurs', 'of employees', 'der Mitarbeitenden')]].forEach((t, i) => els.push(...pTile(40 + (i % 4) * 222, 96 + Math.floor(i / 4) * 82, 210, 72, t[0], t[1], t[2], t[3])));
    els.push(T_(40, 268, 420, 14, L3('Évolution de l’effectif (fin de mois)', 'Headcount trend (month end)', 'Entwicklung der Belegschaft'), { s: 10, b: true, c: NAVY }), ...pCols(40, 286, 420, 214, cats, [{ n: L3('Effectif', 'Headcount', 'Belegschaft'), v: dd.head, c: BLUE }], { labels: cats.length <= 12 }));
    els.push(T_(480, 268, 200, 14, L3('Effectif par département', 'Headcount by department', 'Nach Abteilung'), { s: 10, b: true, c: NAVY }), ...pBars(480, 288, 210, 212, svcRows.slice(0, 9), { lw: 100, rmax: 23 }));
    const maxS = svcRows[0];
    els.push(...pBox(706, 268, 214, 232, [L3('Effectif : ', 'Headcount: ', 'Belegschaft: ') + num(act.length) + (dHead ? ' (' + (dHead > 0 ? '+' : '') + dHead + ')' : ''), L3('Turnover annualisé : ', 'Annualised turnover: ', 'Fluktuation: ') + pct(turn), L3('Absentéisme : ', 'Absence rate: ', 'Fehlzeiten: ') + pct(absRate, 2), maxS ? L3('Premier département : ', 'Largest department: ', 'Größte Abteilung: ') + maxS.l + ' (' + maxS.v + ')' : '', L3('Part des femmes : ', 'Share of women: ', 'Frauenanteil: ') + pct(act.length ? women / act.length * 100 : null, 0)]));
    push('syn', 'Synthèse', els); }
  // mouvements
  if (want('mov')) { n++;
    const ent = dd.ms.map(m => dd.ent.filter(c => c.date_embauche.slice(0, 7) === m).length), sor = dd.ms.map(m => dd.sor.filter(c => exitDate(c).slice(0, 7) === m).length);
    const tsv = svcs.map(k => { const B = dd.B.filter(c => c.code_service === k), avgH = avg(dd.ms.map(m => B.filter(c => activeOn(c, monthEnd(m) < TODAY() ? monthEnd(m) : TODAY())).length)) || 0, s2 = dd.sor.filter(c => c.code_service === k).length; return { l: svc(k), v: avgH ? s2 / avgH * 100 * (12 / Math.max(1, dd.ms.length)) : 0, s: s2, e: dd.ent.filter(c => c.code_service === k).length }; }).sort((a, b) => b.v - a.v);
    const mot = {}; dd.sor.forEach(c => { const k = c.motif_sortie || L3('Non renseigné', 'Not stated', 'Keine Angabe'); mot[k] = (mot[k] || 0) + 1; });
    const early = dd.sor.filter(c => c.date_embauche && yearsBetween(c.date_embauche, exitDate(c)) < 1).length;
    const els = pFrame(n, L3('Mouvements', 'Movements', 'Bewegungen'), num(dd.ent.length) + L3(' entrées et ', ' hires and ', ' Eintritte und ') + num(dd.sor.length) + L3(' sorties : turnover annualisé de ', ' leavers: annualised turnover of ', ' Austritte: Fluktuation ') + pct(turn), dd);
    const h0 = dd.head.length ? Math.max(0, dd.head[dd.head.length - 1] - dd.ent.length + dd.sor.length) : pv.head;
    els.push(T_(40, 98, 250, 14, L3('Pont d’effectif sur la période', 'Headcount bridge', 'Belegschaftsbrücke'), { s: 10, b: true, c: NAVY }), ...pBridge(40, 118, 250, 188, [{ l: L3('Début de période', 'Opening', 'Anfang'), v: h0, kind: 'tot' }, { l: L3('Entrées', 'Hires', 'Eintritte'), v: dd.ent.length, kind: 'pos' }, { l: L3('Sorties', 'Leavers', 'Austritte'), v: dd.sor.length, kind: 'neg' }, { l: L3('Fin de période', 'Closing', 'Ende'), v: h0 + dd.ent.length - dd.sor.length, kind: 'tot' }]));
    els.push(T_(310, 98, 290, 14, L3('Entrées et sorties par mois', 'Hires and leavers by month', 'Ein- und Austritte pro Monat'), { s: 10, b: true, c: NAVY }), ...pCols(310, 116, 290, 190, cats, [{ n: L3('Entrées', 'Hires', 'Eintritte'), v: ent, c: NAVY }, { n: L3('Sorties', 'Leavers', 'Austritte'), v: sor, c: GOLD }], { labels: false }));
    els.push(T_(40, 322, 300, 14, L3('Turnover annualisé par département', 'Annualised turnover by department', 'Fluktuation nach Abteilung'), { s: 10, b: true, c: NAVY }), ...pBars(40, 340, 300, 160, tsv.slice(0, 7), { lw: 110, fmt: v => pct(v), c: ROSE, rmax: 22 }));
    els.push(T_(360, 322, 240, 14, L3('Motifs de sortie', 'Reasons for leaving', 'Austrittsgründe'), { s: 10, b: true, c: NAVY }), ...pTable(360, 340, 240, [L3('Motif', 'Reason', 'Grund'), L3('Sorties', 'Leavers', 'Austritte'), '%'], Object.entries(mot).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => [k, v, pct(v / (dd.sor.length || 1) * 100, 0)]), [.55, .22, .23], { rh: 19 }));
    els.push(...pBox(620, 98, 300, 402, [L3('Solde net : ', 'Net movement: ', 'Saldo: ') + ((dd.ent.length - dd.sor.length) > 0 ? '+' : '') + (dd.ent.length - dd.sor.length), tsv[0] && tsv[0].v ? L3('Turnover le plus élevé : ', 'Highest turnover: ', 'Höchste Fluktuation: ') + tsv[0].l + ' (' + pct(tsv[0].v) + ')' : '', L3('Départs avant 1 an d’ancienneté : ', 'Exits within the first year: ', 'Austritte im 1. Jahr: ') + early + (dd.sor.length ? ' (' + pct(early / dd.sor.length * 100, 0) + ')' : ''), Object.keys(mot).length ? L3('Premier motif : ', 'Main reason: ', 'Hauptgrund: ') + Object.entries(mot).sort((a, b) => b[1] - a[1])[0][0] : '', L3('À suivre : intégration des nouveaux arrivants et fidélisation dans les départements les plus exposés.', 'Watch: onboarding of new hires and retention in the most exposed departments.', 'Beobachten: Einarbeitung und Bindung.')]));
    push('mov', 'Mouvements', els); }
  // démographie
  if (want('demo')) { n++;
    const bands = [[0, 25, '< 25'], [25, 35, '25-34'], [35, 45, '35-44'], [45, 55, '45-54'], [55, 99, '55 +']], age = c => c.date_naissance ? yearsBetween(c.date_naissance, dd.asOf) : null;
    const pyr = bands.map(([a, b, l]) => ({ l, f: act.filter(c => genre(c.genre) === F && age(c) >= a && age(c) < b).length, h: act.filter(c => genre(c.genre) === H && age(c) >= a && age(c) < b).length }));
    const mx = Math.max(1, ...pyr.flatMap(x => [x.f, x.h]));
    const els = pFrame(n, L3('Démographie', 'Demographics', 'Demografie'), L3('Âge moyen de ', 'Average age of ', 'Durchschnittsalter ') + (ages.length ? num(avg(ages), 1) : '—') + L3(' ans, ancienneté moyenne de ', ' years, average tenure of ', ' Jahre, Ø Zugehörigkeit ') + (sen.length ? num(avg(sen), 1) : '—') + L3(' ans', ' years', ' Jahre'), dd);
    els.push(T_(40, 98, 420, 14, L3('Pyramide des âges', 'Age pyramid', 'Alterspyramide'), { s: 10, b: true, c: NAVY }), T_(40, 116, 190, 12, F, { s: 8.5, b: true, c: ROSE, a: 'r' }), T_(270, 116, 190, 12, H, { s: 8.5, b: true, c: BLUE }));
    pyr.slice().reverse().forEach((x, i) => { const yy = 136 + i * 34, wf = x.f / mx * 170, wh = x.h / mx * 170; els.push(R_(230 - wf, yy, wf, 24, ROSE), R_(270, yy, wh, 24, BLUE), T_(230, yy, 40, 24, x.l, { s: 8, b: true, c: INK, a: 'c', v: 'm' }), T_(230 - wf - 34, yy, 30, 24, String(x.f), { s: 8, c: MUT, a: 'r', v: 'm' }), T_(274 + wh, yy, 30, 24, String(x.h), { s: 8, c: MUT, v: 'm' })); });
    const gen = {}; act.forEach(c => { const k = genre(c.genre); gen[k] = (gen[k] || 0) + 1; });
    els.push(T_(480, 98, 440, 14, L3('Répartition femmes / hommes', 'Gender split', 'Geschlechterverteilung'), { s: 10, b: true, c: NAVY }), ...pStack100(480, 118, 440, 26, Object.entries(gen).map(([k, v]) => ({ l: k, v, c: k === F ? ROSE : k === H ? BLUE : '#5B7083' }))));
    const ctr = {}; act.forEach(c => { const k = c.type_contrat || '—'; ctr[k] = (ctr[k] || 0) + 1; });
    els.push(T_(480, 178, 440, 14, L3('Répartition par contrat', 'By contract type', 'Nach Vertragsart'), { s: 10, b: true, c: NAVY }), ...pStack100(480, 198, 440, 26, Object.entries(ctr).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: k, v }))));
    const rows = svcs.map(k => { const A = act.filter(c => c.code_service === k), ag = A.map(age).filter(x => x != null), se = A.filter(c => c.date_embauche).map(c => yearsBetween(c.date_embauche, dd.asOf)); return [svc(k), A.length, num(avg(ag), 1), num(avg(se), 1), pct(A.filter(c => genre(c.genre) === F).length / (A.length || 1) * 100, 0)]; }).sort((a, b) => b[1] - a[1]).slice(0, 8);
    els.push(T_(480, 258, 440, 14, L3('Indicateurs par département', 'Indicators by department', 'Kennzahlen nach Abteilung'), { s: 10, b: true, c: NAVY }), ...pTable(480, 276, 440, [L3('Département', 'Department', 'Abteilung'), L3('Effectif', 'Headcount', 'Kopfzahl'), L3('Âge moy.', 'Avg age', 'Ø Alter'), L3('Ancienneté', 'Tenure', 'Zugehörigkeit'), L3('% femmes', '% women', '% Frauen')], rows, [.36, .16, .16, .16, .16], { rh: 23 }));
    push('demo', 'Démographie', els); }
  // absentéisme
  if (want('abs')) { n++;
    const types = [...new Set(dd.abs.map(a => a.type || '—'))], byM = types.map((t, i) => ({ n: t, c: PALF[i % PAL.length], v: dd.ms.map(m => dd.abs.filter(a => (a.type || '—') === t && String(a.debut).slice(0, 7) === m).reduce((s, a) => s + (+a.jours || 0), 0)) }));
    const rateSvc = svcs.map(k => { const ids = new Set(dd.B.filter(c => c.code_service === k).map(c => c.id)), hc = avg(dd.ms.map(m => dd.B.filter(c => c.code_service === k && activeOn(c, monthEnd(m) < TODAY() ? monthEnd(m) : TODAY())).length)) || 0, days = dd.absNW.filter(a => ids.has(a.collabId)).reduce((s, a) => s + (+a.jours || 0), 0); return { l: svc(k), v: hc ? days / (hc * dd.ms.length * 21.7) * 100 : 0 }; }).sort((a, b) => b.v - a.v);
    const els = pFrame(n, L3('Absentéisme', 'Absenteeism', 'Fehlzeiten'), L3('Taux d’absentéisme de ', 'Absence rate of ', 'Fehlzeitenquote ') + pct(absRate, 2) + L3(' pour ', ' for ', ' bei ') + num(dd.absDays) + L3(' jours d’absence', ' absence days', ' Fehltagen'), dd);
    [[L3('Taux d’absentéisme', 'Absence rate', 'Fehlzeitenquote'), pct(absRate, 2), L3('hors CP et RTT', 'excl. paid leave', 'ohne Urlaub')], [L3('Jours d’absence', 'Absence days', 'Fehltage'), num(dd.absDays), L3('hors CP et RTT', 'excl. paid leave', 'ohne Urlaub')], [L3('Arrêts', 'Spells', 'Fälle'), num(dd.absNW.length), L3('durée moyenne ', 'average ', 'Ø ') + num(avg(dd.absNW.map(a => +a.jours || 0)), 1) + L3(' j', ' d', ' T')]].forEach((t, i) => els.push(...pTile(40 + i * 192, 96, 178, 72, t[0], t[1], t[2])));
    els.push(T_(40, 184, 560, 14, L3('Jours d’absence par mois et par type', 'Absence days by month and type', 'Fehltage nach Monat und Art'), { s: 10, b: true, c: NAVY }), ...pCols(40, 202, 560, 298, cats, byM, { stack: true, legend: true }));
    els.push(T_(620, 96, 300, 14, L3('Taux par département', 'Rate by department', 'Quote nach Abteilung'), { s: 10, b: true, c: NAVY }), ...pBars(620, 114, 300, 200, rateSvc.slice(0, 8), { lw: 110, fmt: v => pct(v, 2), c: YEL, rmax: 24 }));
    els.push(...pBox(620, 330, 300, 170, [rateSvc[0] ? L3('Département le plus touché : ', 'Most affected department: ', 'Am stärksten betroffen: ') + rateSvc[0].l + ' (' + pct(rateSvc[0].v, 2) + ')' : '', L3('Repère : un taux supérieur à 5 % appelle un plan d’action (santé, organisation, management).', 'Benchmark: a rate above 5% calls for an action plan.', 'Richtwert: über 5 % Maßnahmenplan.')]));
    push('abs', 'Absentéisme', els); }
  // rémunération
  if (want('pay') && isRH()) { n++;
    const A2 = act.filter(c => salary(c) != null), full = c => salary(c) / Math.max(.1, fte(c));
    const mass = dd.ms.map(m => dd.B.filter(c => activeOn(c, monthEnd(m) < TODAY() ? monthEnd(m) : TODAY()) && salary(c) != null).reduce((s, c) => s + salary(c), 0));
    const cls = [...new Set(A2.map(c => c.niveau_classification || '—'))].map(k => { const X = A2.filter(c => (c.niveau_classification || '—') === k), f = X.filter(c => genre(c.genre) === F).map(full), h = X.filter(c => genre(c.genre) === H).map(full), gap = f.length && h.length ? (median(h) - median(f)) / median(h) * 100 : null; return [k, X.length, eur(median(X.map(full))), eur(median(f)), eur(median(h)), { t: gap == null ? '—' : pct(gap, 1), c: gap == null ? MUT : Math.abs(gap) > 5 ? '#B42318' : '#067647', b: true }]; }).sort((a, b) => b[1] - a[1]).slice(0, 9);
    const fAll = A2.filter(c => genre(c.genre) === F).map(full), hAll = A2.filter(c => genre(c.genre) === H).map(full), gapAll = fAll.length && hAll.length ? (median(hAll) - median(fAll)) / median(hAll) * 100 : null;
    const els = pFrame(n, L3('Rémunération', 'Compensation', 'Vergütung'), L3('Masse salariale annuelle de ', 'Annual payroll of ', 'Jahreslohnsumme ') + eur(A2.reduce((s, c) => s + salary(c), 0) * 12) + L3(', écart médian F/H de ', ', median gender gap of ', ', Gender Gap ') + (gapAll == null ? '—' : pct(gapAll, 1)), dd);
    [[L3('Masse mensuelle', 'Monthly payroll', 'Monatlich'), eur(mass[mass.length - 1]), L3('brut, hors charges', 'gross', 'brutto')], [L3('Masse annuelle', 'Annual payroll', 'Jährlich'), eur(A2.reduce((s, c) => s + salary(c), 0) * 12), L3('projection 12 mois', '12-month projection', 'Hochrechnung')], [L3('Salaire médian', 'Median salary', 'Mediangehalt'), eur(median(A2.map(full))), L3('à temps plein', 'full-time', 'Vollzeit')], [L3('Écart médian F/H', 'Median gender gap', 'Gender Gap'), gapAll == null ? '—' : pct(gapAll, 1), L3('toutes classifications', 'all grades', 'alle Stufen'), gapAll != null && Math.abs(gapAll) > 5 ? 'dn' : 'up']].forEach((t, i) => els.push(...pTile(40 + i * 222, 96, 210, 72, t[0], t[1], t[2], t[3])));
    els.push(T_(40, 184, 330, 14, L3('Masse salariale mensuelle (k€)', 'Monthly payroll (k€)', 'Monatliche Lohnsumme (T€)'), { s: 10, b: true, c: NAVY }), ...pCols(40, 202, 330, 298, cats, [{ n: 'k€', v: mass.map(v => Math.round(v / 100) / 10), c: GOLD }], { fmt: v => num(v, 0) }));
    els.push(T_(390, 184, 530, 14, L3('Salaires médians par classification et écart femmes / hommes', 'Median pay by grade and gender gap', 'Mediangehälter nach Stufe'), { s: 10, b: true, c: NAVY }), ...pTable(390, 202, 530, [L3('Classification', 'Grade', 'Einstufung'), L3('Effectif', 'Headcount', 'Kopfzahl'), L3('Médiane', 'Median', 'Median'), L3('Femmes', 'Women', 'Frauen'), L3('Hommes', 'Men', 'Männer'), L3('Écart', 'Gap', 'Lücke')], cls, [.26, .12, .16, .16, .16, .14], { rh: 25 }));
    els.push(T_(390, 470, 530, 28, L3('Salaires ramenés à un temps plein. Un écart supérieur à 5 % dans une même classification doit être justifié (directive (UE) 2023/970).', 'Full-time equivalent salaries. A gap above 5% within a grade must be justified (EU Directive 2023/970).', 'Auf Vollzeit umgerechnet. Lücken über 5 % sind zu begründen (EU-Richtlinie 2023/970).'), { s: 8, c: MUT }));
    push('pay', 'Rémunération', els); }
  // recrutement
  if (want('rec')) { n++;
    const ids = new Set(dd.B.map(c => c.id)), offs = (DB().offres || []).filter(o => (!st.f.svc.length || st.f.svc.includes(o.service)) && (isRH() || ids.has(o.managerId) || (user() && o.managerId == user().id)));
    const oid = new Set(offs.map(o => o.id)), cands = (DB().cands || []).filter(c => oid.has(c.offreId) && c.dateCand >= dd.r.from && c.dateCand <= dd.r.to);
    const STG = ['Nouvelle candidature', 'Préqualification', 'Entretien RH', 'Entretien manager', 'Offre', 'Recruté'], reached = (c, s) => c.stage === s || (c.history || []).some(h => h.stage === s);
    const fun = STG.map(s => ({ l: s, v: cands.filter(c => reached(c, s)).length })), hired = cands.filter(c => c.stage === 'Recruté');
    const tth = hired.map(c => { const h = (c.history || []).find(x => x.stage === 'Recruté'); return h ? (D(String(h.at).slice(0, 10)) - D(c.dateCand)) / 864e5 : null; }).filter(x => x != null && x >= 0);
    const src = {}; cands.forEach(c => { const k = c.source || '—'; src[k] = src[k] || { n: 0, h: 0 }; src[k].n++; if (c.stage === 'Recruté') src[k].h++; });
    const els = pFrame(n, L3('Recrutement', 'Recruiting', 'Recruiting'), num(cands.length) + L3(' candidatures pour ', ' applications for ', ' Bewerbungen für ') + num(hired.length) + L3(' recrutements', ' hires', ' Einstellungen') + (tth.length ? L3(', délai moyen de ', ', average time to hire of ', ', Ø ') + num(avg(tth), 0) + L3(' jours', ' days', ' Tage') : ''), dd);
    [[L3('Offres ouvertes', 'Open requisitions', 'Offene Stellen'), num(offs.filter(o => o.statut === 'Ouverte').length), L3('à date', 'today', 'aktuell')], [L3('Candidatures', 'Applications', 'Bewerbungen'), num(cands.length), dd.r.label], [L3('Recrutements', 'Hires', 'Einstellungen'), num(hired.length), L3('transformation ', 'conversion ', 'Konversion ') + pct(cands.length ? hired.length / cands.length * 100 : null, 1)], [L3('Délai moyen', 'Time to hire', 'Time to Hire'), tth.length ? num(avg(tth), 0) + L3(' j', ' d', ' T') : '—', L3('candidature → embauche', 'application → hire', 'Bewerbung → Einstellung')]].forEach((t, i) => els.push(...pTile(40 + i * 222, 96, 210, 72, t[0], t[1], t[2])));
    els.push(T_(40, 184, 420, 14, L3('Entonnoir de recrutement', 'Recruiting funnel', 'Recruiting-Trichter'), { s: 10, b: true, c: NAVY }));
    const mx = Math.max(1, fun[0].v); fun.forEach((f, i) => { const w = Math.max(6, f.v / mx * 280), yy = 206 + i * 48, cv = i && fun[i - 1].v ? f.v / fun[i - 1].v * 100 : null; els.push(T_(40, yy, 110, 36, f.l, { s: 8.5, c: INK, v: 'm', a: 'r' }), R_(160 + (280 - w) / 2, yy, w, 36, PALF[i % PAL.length]), T_(160 + (280 - w) / 2, yy, Math.max(w, 40), 36, String(f.v), { s: 10, b: true, c: w > 30 ? '#FFFFFF' : INK, a: 'c', v: 'm' }), T_(446, yy, 40, 36, cv == null ? '' : pct(cv, 0), { s: 8, c: MUT, v: 'm' })); });
    els.push(T_(500, 184, 420, 14, L3('Performance des canaux de sourcing', 'Sourcing channel performance', 'Kanalleistung'), { s: 10, b: true, c: NAVY }), ...pTable(500, 202, 420, [L3('Canal', 'Channel', 'Kanal'), L3('Candidatures', 'Applications', 'Bewerbungen'), L3('Part', 'Share', 'Anteil'), L3('Recrutés', 'Hired', 'Eingestellt'), L3('Transfo.', 'Conv.', 'Konv.')], Object.entries(src).sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, v]) => [k, v.n, pct(v.n / (cands.length || 1) * 100, 0), v.h, pct(v.h / v.n * 100, 1)]), [.34, .18, .14, .16, .18], { rh: 26 }));
    const topSrc = Object.entries(src).sort((a, b) => b[1].n - a[1].n)[0], drop = fun.slice(1).map((f, i) => ({ l: f.l, r: fun[i].v ? f.v / fun[i].v * 100 : null })).filter(x => x.r != null).sort((a, b) => a.r - b.r)[0];
    els.push(...pBox(500, 372, 420, 128, [topSrc ? L3('Premier canal : ', 'Top channel: ', 'Top-Kanal: ') + topSrc[0] + ' (' + pct(topSrc[1].n / (cands.length || 1) * 100, 0) + L3(' des candidatures)', ' of applications)', ')') : '', drop ? L3('Étape la plus sélective : ', 'Most selective stage: ', 'Selektivste Stufe: ') + drop.l + ' (' + pct(drop.r, 0) + L3(' de passage)', ' pass rate)', ')') : '', L3('Transformation globale : ', 'Overall conversion: ', 'Gesamtkonversion: ') + pct(cands.length ? hired.length / cands.length * 100 : null, 1)]));
    push('rec', 'Recrutement', els); }
  // annexe
  if (!only) { n++; const els = pFrame(n, L3('Annexe', 'Appendix', 'Anhang'), L3('Définitions et méthode de calcul', 'Definitions and calculation method', 'Definitionen und Methodik'), dd);
    els.push(...pTable(40, 100, 880, [L3('Indicateur', 'Measure', 'Kennzahl'), L3('Définition', 'Definition', 'Definition')], [[L3('Effectif', 'Headcount', 'Belegschaft'), L3('Collaborateurs présents en fin de mois (entrée ≤ date et sans sortie à cette date)', 'Employees present at month end', 'Am Monatsende anwesend')], [L3('ETP', 'FTE', 'VZÄ'), L3('Somme des taux de temps de travail des collaborateurs actifs', 'Sum of working-time rates', 'Summe der Arbeitszeitquoten')], [L3('Turnover', 'Turnover', 'Fluktuation'), L3('Sorties de la période / effectif moyen, ramené à 12 mois', 'Leavers / average headcount, annualised', 'Austritte / Ø Belegschaft, annualisiert')], [L3('Absentéisme', 'Absence rate', 'Fehlzeitenquote'), L3('Jours d’absence validés hors CP et RTT / (effectif moyen × 21,7 jours ouvrés × nombre de mois)', 'Approved absence days excl. paid leave / (avg headcount × 21.7 × months)', 'Fehltage / (Ø Belegschaft × 21,7 × Monate)')], [L3('Écart F/H', 'Gender gap', 'Gender Gap'), L3('(Médiane hommes - médiane femmes) / médiane hommes, salaires à temps plein', '(Median men - median women) / median men, FTE salaries', '(Median M - Median F) / Median M')], [L3('Délai de recrutement', 'Time to hire', 'Time to Hire'), L3('Jours entre la candidature et le passage au statut « Recruté »', 'Days from application to hire', 'Tage bis zur Einstellung')], [L3('Périmètre', 'Scope', 'Umfang'), filtersLabel() + ' · ' + dd.r.label]].map(r => [r[0], { t: r[1] }]), [.22, .78], { rh: 34, s: 9, left: true }));
    push('annex', 'Annexe', els); }
  return slides;
}
/* ---------------- présentation « Aurora » (moteur commun __EUN_DECK) ---------------- */
function deckBuild(only) {
  const X = window.__EUN_DECK; if (!X || !X.Deck) return null;
  const { E, C, nf, pc } = X, dd = data(), pv = prevData(dd), act = dd.act, F = L3('Femmes', 'Women', 'Frauen'), Hm = L3('Hommes', 'Men', 'Männer');
  const turn = dd.sor.length / dd.avgHead * 100 * (12 / Math.max(1, dd.ms.length)), absRate = dd.workDays ? dd.absDays / dd.workDays * 100 : null, prevTurn = pv.head ? pv.sor / pv.head * 100 * (12 / Math.max(1, dd.ms.length)) : null;
  const ages = act.filter(c => c.date_naissance).map(c => yearsBetween(c.date_naissance, dd.asOf)), sen = act.filter(c => c.date_embauche).map(c => yearsBetween(c.date_embauche, dd.asOf));
  const svcs = [...new Set(dd.B.map(c => c.code_service))], cats = dd.ms.map(mLabel), women = act.filter(c => genre(c.genre) === F).length, dH = act.length - pv.head;
  const ent = dd.ms.map(m => dd.ent.filter(c => c.date_embauche.slice(0, 7) === m).length), sor = dd.ms.map(m => dd.sor.filter(c => exitDate(c).slice(0, 7) === m).length);
  const absM = dd.ms.map(m => dd.absNW.filter(a => String(a.debut).slice(0, 7) === m).reduce((s, a) => s + (+a.jours || 0), 0));
  const A2 = act.filter(c => salary(c) != null), full = c => salary(c) / Math.max(.1, fte(c)), fA = A2.filter(c => genre(c.genre) === F).map(full), hA = A2.filter(c => genre(c.genre) === Hm).map(full), gap = fA.length && hA.length ? (median(hA) - median(fA)) / median(hA) * 100 : null;
  const mass = dd.ms.map(m => dd.B.filter(c => activeOn(c, monthEnd(m) < TODAY() ? monthEnd(m) : TODAY()) && salary(c) != null).reduce((s, c) => s + salary(c), 0));
  const ids = new Set(dd.B.map(c => c.id)), offs = (DB().offres || []).filter(o => (!st.f.svc.length || st.f.svc.includes(o.service)) && (isRH() || ids.has(o.managerId) || (user() && o.managerId == user().id)));
  const oid = new Set(offs.map(o => o.id)), cands = (DB().cands || []).filter(c => oid.has(c.offreId) && c.dateCand >= dd.r.from && c.dateCand <= dd.r.to);
  const STG = ['Nouvelle candidature', 'Préqualification', 'Entretien RH', 'Entretien manager', 'Offre', 'Recruté'], reached = (c, s) => c.stage === s || (c.history || []).some(h => h.stage === s);
  const fun = STG.map(s => ({ l: s, v: cands.filter(c => reached(c, s)).length })), hired = cands.filter(c => c.stage === 'Recruté');
  const tth = hired.map(c => { const h = (c.history || []).find(x => x.stage === 'Recruté'); return h ? (D(String(h.at).slice(0, 10)) - D(c.dateCand)) / 864e5 : null; }).filter(x => x != null && x >= 0);
  const candM = dd.ms.map(m => cands.filter(c => String(c.dateCand).slice(0, 7) === m).length);
  const fmtD = (v, d = 0, u = '') => v == null || isNaN(v) ? '—' : (v > 0 ? '+' : v < 0 ? '-' : '') + nf(Math.abs(v), d) + u;
  const SECS = [['syn', L3('Effectifs', 'Headcount', 'Belegschaft'), L3('Taille, structure et tendance', 'Size, structure and trend', 'Größe und Trend')], ['mov', L3('Mouvements', 'Movements', 'Bewegungen'), L3('Pont d’effectif, turnover et départs', 'Bridge, turnover and exits', 'Brücke und Fluktuation')], ['demo', L3('Démographie', 'Demographics', 'Demografie'), L3('Âges, mixité et ancienneté', 'Age, gender and tenure', 'Alter und Geschlecht')], ['abs', L3('Absentéisme', 'Absenteeism', 'Fehlzeiten'), L3('Taux, saisonnalité et concentration', 'Rate, seasonality, concentration', 'Quote und Saisonalität')], ['pay', L3('Rémunération', 'Compensation', 'Vergütung'), L3('Masse salariale et égalité professionnelle', 'Payroll and pay equity', 'Lohnsumme und Gleichheit')], ['rec', L3('Recrutement', 'Recruiting', 'Recruiting'), L3('Entonnoir, délais et canaux', 'Funnel, time to hire, channels', 'Trichter und Kanäle')], ['act', L3('Plan d’action', 'Action plan', 'Maßnahmenplan'), L3('Priorités et prochaines étapes', 'Priorities and next steps', 'Prioritäten')]].filter(s => (s[0] !== 'pay' || isRH()) && (!only || s[0] === only)).map(([key, t, d]) => ({ key, t, d }));
  const has = k => SECS.some(s => s.key === k);
  const Dk = X.Deck({ L: L3, accent: '#5B5BF6', accent2: '#06B6D4', module: L3('Analytics RH', 'HR analytics', 'HR-Analytics'), sections: SECS, source: L3('Source : SIRH Eunomia, données au ', 'Source: Eunomia HRIS, data as of ', 'Quelle: Eunomia HRIS, Stand ') + D(dd.asOf).toLocaleDateString(LOC()) + ' · ' + dd.r.label + ' · ' + filtersLabel() });
  const A = Dk.acc, A2c = Dk.acc2, P = X.PAL;
  const rag = (k) => k === 'g' ? C.POS : k === 'r' ? C.NEG : C.AMB;
  const svcRows = svcs.map(k => ({ l: svc(k), v: act.filter(c => c.code_service === k).length })).sort((a, b) => b.v - a.v);
  const tsv = svcs.map(k => { const B = dd.B.filter(c => c.code_service === k), avgH = avg(dd.ms.map(m => B.filter(c => activeOn(c, monthEnd(m) < TODAY() ? monthEnd(m) : TODAY())).length)) || 0, s2 = dd.sor.filter(c => c.code_service === k).length; return { l: svc(k), v: avgH ? s2 / avgH * 100 * (12 / Math.max(1, dd.ms.length)) : 0 }; }).sort((a, b) => b.v - a.v);
  const rateSvc = svcs.map(k => { const ids2 = new Set(dd.B.filter(c => c.code_service === k).map(c => c.id)), hc = avg(dd.ms.map(m => dd.B.filter(c => c.code_service === k && activeOn(c, monthEnd(m) < TODAY() ? monthEnd(m) : TODAY())).length)) || 0, days = dd.absNW.filter(a => ids2.has(a.collabId)).reduce((s, a) => s + (+a.jours || 0), 0); return { k, l: svc(k), v: hc ? days / (hc * dd.ms.length * 21.7) * 100 : 0 }; }).sort((a, b) => b.v - a.v);
  // ---- couverture et sommaire
  if (!only) {
    Dk.cover({ title: L3('Capital humain : ', 'Human capital: ', 'Humankapital: ') + nf(act.length) + L3(' collaborateurs, turnover à ', ' employees, turnover at ', ' MA, Fluktuation ') + pc(turn), sub: dd.r.label + '  ·  ' + filtersLabel(), by: user() ? user().prenom + ' ' + user().nom : 'Eunomia HR', kpis: [{ l: L3('Effectif actif', 'Active headcount', 'Belegschaft'), v: nf(act.length), s: fmtD(dH) + L3(' vs période préc.', ' vs prior period', ' vs Vorperiode'), sc: dH >= 0 ? '#6EE7B7' : '#FDA4AF', link: 'sec-syn' }, { l: L3('Turnover annualisé', 'Annualised turnover', 'Fluktuation'), v: pc(turn), s: prevTurn == null ? '' : fmtD(turn - prevTurn, 1, ' pt'), link: 'sec-mov' }, { l: L3('Absentéisme', 'Absence rate', 'Fehlzeiten'), v: pc(absRate, 2), s: absRate != null && absRate >= 5 ? L3('au-dessus du seuil de 5 %', 'above the 5% threshold', 'über 5 %') : L3('sous le seuil de 5 %', 'below the 5% threshold', 'unter 5 %'), sc: absRate != null && absRate >= 5 ? '#FDA4AF' : '#6EE7B7', link: 'sec-abs' }], notes: L3('Revue de performance RH. Message clé : ', 'HR performance review. Key message: ', 'HR-Review: ') + nf(act.length) + L3(' collaborateurs actifs, turnover annualisé de ', ' active employees, annualised turnover of ', ' MA, Fluktuation ') + pc(turn) + L3(', absentéisme de ', ', absence rate of ', ', Fehlzeiten ') + pc(absRate, 2) + '.' });
    Dk.agenda({ title: L3('Revue de performance RH', 'HR performance review', 'HR-Performance-Review') });
  }
  // ---- synthèse exécutive (dans la section Effectifs)
  if (has('syn')) {
    Dk.divider('syn', { sub: L3('Où en est l’effectif, et comment il évolue', 'Where headcount stands and how it moves', 'Stand und Entwicklung'), kpis: [{ l: L3('Effectif actif', 'Active headcount', 'Belegschaft'), v: nf(act.length), d: dH, spark: dd.head }, { l: L3('ETP', 'FTE', 'VZÄ'), v: nf(act.reduce((s, c) => s + fte(c), 0), 1), s: L3('équivalents temps plein', 'full-time equivalents', 'Vollzeitäquivalente') }, { l: L3('Part des femmes', 'Share of women', 'Frauenanteil'), v: pc(act.length ? women / act.length * 100 : null, 0), s: L3('cible de mixité 40-60 %', 'gender target 40-60%', 'Ziel 40-60 %') }] });
    const SC = [[L3('Effectif actif', 'Active headcount', 'Belegschaft'), nf(act.length), nf(pv.head), fmtD(dH), dH >= 0 ? 'g' : 'a', 'sec-syn'], [L3('Entrées', 'Hires', 'Eintritte'), nf(dd.ent.length), nf(pv.ent), fmtD(dd.ent.length - pv.ent), dd.ent.length >= pv.ent ? 'g' : 'a', 'sec-mov'], [L3('Sorties', 'Leavers', 'Austritte'), nf(dd.sor.length), nf(pv.sor), fmtD(dd.sor.length - pv.sor), dd.sor.length <= pv.sor ? 'g' : 'r', 'sec-mov'], [L3('Turnover annualisé', 'Annualised turnover', 'Fluktuation'), pc(turn), pc(prevTurn), prevTurn == null ? '—' : fmtD(turn - prevTurn, 1, ' pt'), turn <= 10 ? 'g' : turn <= 15 ? 'a' : 'r', 'sec-mov'], [L3('Absentéisme', 'Absence rate', 'Fehlzeiten'), pc(absRate, 2), '—', L3('seuil 5 %', '5% threshold', 'Schwelle 5 %'), absRate == null ? 'a' : absRate < 4 ? 'g' : absRate < 5 ? 'a' : 'r', 'sec-abs'], [L3('Part des femmes', 'Share of women', 'Frauenanteil'), pc(act.length ? women / act.length * 100 : null, 0), '—', L3('cible 40-60 %', 'target 40-60%', 'Ziel 40-60 %'), act.length && women / act.length >= .4 && women / act.length <= .6 ? 'g' : 'a', 'sec-demo']].concat(isRH() ? [[L3('Écart salarial F/H', 'Gender pay gap', 'Gender Pay Gap'), pc(gap, 1), '—', L3('seuil 5 %', '5% threshold', 'Schwelle 5 %'), gap == null ? 'a' : Math.abs(gap) <= 5 ? 'g' : 'r', 'sec-pay']] : []).concat([[L3('Recrutements', 'Hires (recruiting)', 'Einstellungen'), nf(hired.length), '—', pc(cands.length ? hired.length / cands.length * 100 : null, 1) + L3(' de transfo.', ' conv.', ' Konv.'), hired.length ? 'g' : 'a', 'sec-rec']]);
    Dk.slide('syn', L3('Synthèse exécutive : ', 'Executive summary: ', 'Management Summary: ') + (dH > 0 ? L3('un effectif en croissance', 'headcount growing', 'Belegschaft wächst') : dH < 0 ? L3('un effectif en léger repli', 'headcount slightly down', 'Belegschaft leicht rückläufig') : L3('un effectif stable', 'stable headcount', 'stabile Belegschaft')) + L3(', des signaux à surveiller', ', signals to watch', ', Signale beobachten'), L3('Indicateurs clés comparés à la période précédente et aux seuils internes', 'Each card links to its detailed analysis', 'Jede Karte verlinkt zur Analyse'), els => {
      [[L3('Effectif', 'Headcount', 'Belegschaft'), nf(act.length), dH, dd.head, 'sec-syn', {}], [L3('Turnover annualisé', 'Annualised turnover', 'Fluktuation'), pc(turn), prevTurn == null ? null : turn - prevTurn, sor, 'sec-mov', { inverse: true, d: 1, unit: ' pt' }], [L3('Absentéisme', 'Absence rate', 'Fehlzeiten'), pc(absRate, 2), null, absM, 'sec-abs', {}], [L3('Candidatures', 'Applications', 'Bewerbungen'), nf(cands.length), null, candM, 'sec-rec', {}]].forEach((k, i) => els.push(...X.kpi(36 + i * 226, 106, 214, 112, { label: k[0], value: k[1], delta: k[2], deltaOpt: k[5], vs2: k[2] != null ? L3('vs préc.', 'vs prior', 'vs vorher') : L3('sur 12 mois', 'last 12 months', '12 Monate'), spark: k[3], c: P[i % 4 === 0 ? 0 : i === 1 ? 4 : i === 2 ? 3 : 1], link: k[4] })));
      els.push(...X.card(36, 230, 520, 270, { title: L3('Tableau de bord des indicateurs', 'KPI scorecard', 'Scorecard'), sub: L3('Comparé à la période précédente de même durée · statut selon les seuils internes', 'Compared with the prior period · status vs internal thresholds', 'Vergleich zur Vorperiode') }));
      els.push(...X.table(48, 268, 496, [L3('Indicateur', 'Measure', 'Kennzahl'), L3('Actuel', 'Current', 'Aktuell'), L3('Préc.', 'Prior', 'Vorher'), L3('Écart', 'Var.', 'Abw.'), L3('Statut', 'Status', 'Status')], SC.map(r => [r[0], { t: r[1], b: true }, { t: r[2], c: C.MUT }, { t: r[3], c: /^\+/.test(r[3]) ? C.POS : /^-/.test(r[3]) ? C.NEG : C.MUT }, { t: r[4] === 'g' ? L3('Conforme', 'On track', 'Im Plan') : r[4] === 'r' ? L3('Action', 'Action', 'Handeln') : L3('À suivre', 'Watch', 'Beobachten'), pill: rag(r[4]) }]), { cw: [.36, .15, .13, .19, .17], rh: Math.min(26, 220 / (SC.length + 1)), al: ['l', 'r', 'r', 'r', 'r'] }));
      els.push(...X.insight(568, 230, 356, 270, { c: A, c2: A2c, items: [{ h: L3('Effectif.', 'Headcount.', 'Belegschaft.'), t: nf(act.length) + L3(' collaborateurs (', ' employees (', ' MA (') + fmtD(dH) + L3('), ', '), ', '), ') + nf(dd.ent.length) + L3(' entrées pour ', ' hires for ', ' Eintritte, ') + nf(dd.sor.length) + L3(' sorties.', ' leavers.', ' Austritte.') }, { h: L3('Turnover.', 'Turnover.', 'Fluktuation.'), t: pc(turn) + (prevTurn == null ? '' : L3(' contre ', ' versus ', ' gegenüber ') + pc(prevTurn) + L3(' sur la période précédente.', ' in the prior period.', ' zuvor.')) }, { h: L3('Absentéisme.', 'Absence.', 'Fehlzeiten.'), t: pc(absRate, 2) + (absRate != null && absRate >= 5 ? L3(' : au-dessus du seuil d’alerte, plan d’action à engager.', ': above the alert threshold.', ': über der Schwelle.') : L3(' : sous le seuil d’alerte de 5 %.', ': below the 5% alert threshold.', ': unter 5 %.')) }, isRH() && gap != null ? { h: L3('Égalité salariale.', 'Pay equity.', 'Entgeltgleichheit.'), t: L3('écart médian F/H de ', 'median gender gap of ', 'Lücke ') + pc(gap, 1) + (Math.abs(gap) > 5 ? L3(', à justifier (directive UE 2023/970).', ', to be justified (EU 2023/970).', ', zu begründen.') : '.') } : { h: L3('Recrutement.', 'Recruiting.', 'Recruiting.'), t: nf(cands.length) + L3(' candidatures, ', ' applications, ', ' Bewerbungen, ') + nf(hired.length) + L3(' recrutements.', ' hires.', ' Einstellungen.') }], per: 56 }));
    }, L3('Synthèse exécutive. Lire le tableau de bord de haut en bas, puis les quatre messages clés à droite. En mode diaporama, chaque carte du haut ouvre la section détaillée.', 'Executive summary.', 'Management Summary.'), { id: 'exec' });
    Dk.slide('syn', L3('Effectif de ', 'Headcount of ', 'Belegschaft von ') + nf(act.length) + L3(' collaborateurs, ', ' employees, ', ' MA, ') + (svcRows[0] ? svcRows[0].l + L3(' en tête', ' the largest', ' am größten') : ''), L3('Tendance en fin de mois et répartition par département et par contrat', 'Month-end trend, split by department and contract', 'Trend und Verteilung'), els => {
      els.push(...X.card(36, 106, 560, 230, { title: L3('Évolution de l’effectif', 'Headcount trend', 'Entwicklung'), sub: L3('Collaborateurs actifs en fin de mois', 'Active employees at month end', 'Aktive MA am Monatsende'), tag: fmtD(dH) + L3(' sur la période', ' over the period', ' im Zeitraum'), acc: dH >= 0 ? C.POS : C.NEG }), ...X.lineChart(52, 148, 528, 178, { cats, series: [{ n: L3('Effectif', 'Headcount', 'Belegschaft'), v: dd.head, c: A }], zero: false, peak: true }));
      els.push(...X.card(608, 106, 316, 230, { title: L3('Par département', 'By department', 'Nach Abteilung'), sub: L3('Effectif actif', 'Active headcount', 'Aktiv') }), ...X.hbar(624, 146, 284, 182, svcRows.slice(0, 8), { lw: 104, rank: true, c: A, c2: A2c, rmax: 22 }));
      const ctr = {}; act.forEach(c => { const k = c.type_contrat || '—'; ctr[k] = (ctr[k] || 0) + 1; });
      els.push(...X.card(36, 348, 330, 152, { title: L3('Par type de contrat', 'By contract type', 'Nach Vertragsart') }), ...X.donut(52, 380, 108, Object.entries(ctr).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([l, v], i) => ({ l, v, c: P[i] })), { center: { v: nf(act.length), l: L3('actifs', 'active', 'aktiv') }, lw: 170 }));
      const tp = act.filter(c => fte(c) < 1).length;
      els.push(...X.kpi(378, 348, 168, 152, { label: L3('Temps partiel', 'Part-time', 'Teilzeit'), value: pc(act.length ? tp / act.length * 100 : null, 0), vs2: nf(tp) + L3(' collaborateurs', ' employees', ' MA'), bar: act.length ? tp / act.length : 0, c: A, c2: A2c }), ...X.kpi(556, 348, 168, 152, { label: L3('Âge moyen', 'Average age', 'Ø Alter'), value: ages.length ? nf(avg(ages), 1) : '—', unit: L3('ans', 'yrs', 'J.'), vs2: L3('ancienneté ', 'tenure ', 'Zugehörigkeit ') + (sen.length ? nf(avg(sen), 1) : '—') + L3(' ans', ' yrs', ' J.'), bar: ages.length ? avg(ages) / 65 : 0, c: P[5], c2: P[4], link: 'sec-demo' }), ...X.kpi(734, 348, 190, 152, { label: L3('ETP', 'FTE', 'VZÄ'), value: nf(act.reduce((s, c) => s + fte(c), 0), 1), vs2: L3('pour ', 'for ', 'für ') + nf(act.length) + L3(' personnes', ' people', ' Personen'), bar: act.length ? act.reduce((s, c) => s + fte(c), 0) / act.length : 0, c: P[2], c2: P[1] }));
    }, L3('Effectif : tendance mensuelle, poids des départements et structure contractuelle.', 'Headcount detail.', 'Belegschaft im Detail.'));
  }
  if (has('mov')) {
    const h0 = dd.head.length ? Math.max(0, dd.head[dd.head.length - 1] - dd.ent.length + dd.sor.length) : pv.head, mot = {}; dd.sor.forEach(c => { const k = c.motif_sortie || L3('Non renseigné', 'Not stated', 'Keine Angabe'); mot[k] = (mot[k] || 0) + 1; });
    const early = dd.sor.filter(c => c.date_embauche && yearsBetween(c.date_embauche, exitDate(c)) < 1).length;
    Dk.divider('mov', { kpis: [{ l: L3('Entrées', 'Hires', 'Eintritte'), v: nf(dd.ent.length), d: dd.ent.length - pv.ent, spark: ent }, { l: L3('Sorties', 'Leavers', 'Austritte'), v: nf(dd.sor.length), d: dd.sor.length - pv.sor, dOpt: { inverse: true }, spark: sor }, { l: L3('Turnover annualisé', 'Annualised turnover', 'Fluktuation'), v: pc(turn), s: prevTurn == null ? '' : L3('préc. ', 'prior ', 'vorher ') + pc(prevTurn) }] });
    Dk.slide('mov', nf(dd.ent.length) + L3(' entrées, ', ' hires, ', ' Eintritte, ') + nf(dd.sor.length) + L3(' sorties : turnover annualisé de ', ' leavers: annualised turnover of ', ' Austritte: Fluktuation ') + pc(turn), L3('Du début à la fin de période, puis le rythme mensuel des mouvements', 'From opening to closing headcount, then the monthly rhythm', 'Von Anfang bis Ende, dann monatlich'), els => {
      els.push(...X.card(36, 106, 340, 236, { title: L3('Pont d’effectif', 'Headcount bridge', 'Belegschaftsbrücke'), sub: L3('Début de période → fin de période', 'Opening → closing', 'Anfang → Ende') }), ...X.waterfall(56, 146, 300, 186, [{ l: L3('Début', 'Opening', 'Anfang'), v: h0, kind: 'tot' }, { l: L3('Entrées', 'Hires', 'Eintritte'), v: dd.ent.length, kind: 'pos' }, { l: L3('Sorties', 'Leavers', 'Austritte'), v: dd.sor.length, kind: 'neg' }, { l: L3('Fin', 'Closing', 'Ende'), v: h0 + dd.ent.length - dd.sor.length, kind: 'tot' }], { c: A, c2: A2c }));
      els.push(...X.card(388, 106, 536, 236, { title: L3('Entrées et sorties par mois', 'Hires and leavers by month', 'Ein- und Austritte'), sub: L3('Nombre de mouvements', 'Number of movements', 'Anzahl') }), ...X.colChart(404, 146, 504, 186, { cats, series: [{ n: L3('Entrées', 'Hires', 'Eintritte'), v: ent, c: A }, { n: L3('Sorties', 'Leavers', 'Austritte'), v: sor, c: P[4] }], labels: false }));
      els.push(...X.card(36, 354, 340, 146, { title: L3('Turnover par département', 'Turnover by department', 'Fluktuation je Abteilung'), sub: L3('annualisé · trait rouge = moyenne', 'annualised · red line = average', 'annualisiert') }), ...X.hbar(52, 388, 308, 104, tsv.slice(0, 5), { lw: 104, fmt: v => pc(v), c: P[4], c2: P[3], mark: turn, rmax: 20 }));
      els.push(...X.card(388, 354, 270, 146, { title: L3('Motifs de sortie', 'Reasons for leaving', 'Austrittsgründe') }), ...X.donut(404, 386, 96, Object.entries(mot).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([l, v], i) => ({ l, v, c: P[[4, 3, 5, 9][i]] })), { center: { v: nf(dd.sor.length), l: L3('sorties', 'exits', 'Austr.') }, lw: 140 }));
      els.push(...X.insight(670, 354, 254, 146, { c: A, c2: A2c, per: 32, items: [L3('Solde net : ', 'Net: ', 'Saldo: ') + fmtD(dd.ent.length - dd.sor.length), tsv[0] && tsv[0].v ? L3('Plus exposé : ', 'Most exposed: ', 'Am stärksten: ') + tsv[0].l + ' (' + pc(tsv[0].v) + ')' : '', L3('Départs < 1 an : ', 'Exits < 1 yr: ', 'Austritte < 1 J.: ') + nf(early)] }));
    }, L3('Le pont d’effectif explique la variation : entrées moins sorties. Les départements au-dessus de la ligne rouge ont un turnover supérieur à la moyenne.', 'Bridge and turnover.', 'Brücke und Fluktuation.'));
  }
  if (has('demo')) {
    const bands = [[55, 99, '55 +'], [45, 55, '45-54'], [35, 45, '35-44'], [25, 35, '25-34'], [0, 25, '< 25']], age = c => c.date_naissance ? yearsBetween(c.date_naissance, dd.asOf) : null;
    const pyr = bands.map(([a, b, l]) => ({ l, a: act.filter(c => genre(c.genre) === F && age(c) >= a && age(c) < b).length, b: act.filter(c => genre(c.genre) === Hm && age(c) >= a && age(c) < b).length }));
    const gen = {}; act.forEach(c => { const k = genre(c.genre); gen[k] = (gen[k] || 0) + 1; });
    const over55 = act.filter(c => age(c) >= 55).length;
    Dk.divider('demo', { kpis: [{ l: L3('Âge moyen', 'Average age', 'Ø Alter'), v: ages.length ? nf(avg(ages), 1) + L3(' ans', ' yrs', ' J.') : '—', s: L3('ancienneté moyenne ', 'average tenure ', 'Ø Zugehörigkeit ') + (sen.length ? nf(avg(sen), 1) + L3(' ans', ' yrs', ' J.') : '—') }, { l: L3('Part des femmes', 'Share of women', 'Frauenanteil'), v: pc(act.length ? women / act.length * 100 : null, 0), s: nf(women) + L3(' collaboratrices', ' women', ' Frauen') }, { l: L3('55 ans et plus', 'Aged 55+', '55+'), v: nf(over55), s: pc(act.length ? over55 / act.length * 100 : null, 0) + L3(' de l’effectif, enjeu de transmission', ' of headcount, succession issue', ' der Belegschaft') }] });
    Dk.slide('demo', L3('Âge moyen de ', 'Average age of ', 'Durchschnittsalter ') + (ages.length ? nf(avg(ages), 1) : '—') + L3(' ans et ', ' years and ', ' Jahre, ') + pc(act.length ? women / act.length * 100 : null, 0) + L3(' de femmes', ' women', ' Frauen'), L3('Pyramide des âges, mixité et profils par département', 'Age pyramid, gender mix and department profiles', 'Alterspyramide und Profile'), els => {
      els.push(...X.card(36, 106, 380, 260, { title: L3('Pyramide des âges', 'Age pyramid', 'Alterspyramide'), sub: F + '  ·  ' + Hm }), ...X.pyramid(52, 150, 348, 204, pyr, { ca: P[4], cb: A }), ...X.legend(240, 120, [{ n: F, c: P[4] }, { n: Hm, c: A }]));
      els.push(...X.card(428, 106, 230, 260, { title: L3('Mixité', 'Gender mix', 'Geschlecht') }), ...X.donut(468, 140, 150, Object.entries(gen).map(([l, v]) => ({ l, v, c: l === F ? P[4] : l === Hm ? A : P[9] })), { center: { v: pc(act.length ? women / act.length * 100 : null, 0), l: L3('femmes', 'women', 'Frauen') }, legend: 'below', lw: 160 }));
      const rows = svcs.map(k => { const Aa = act.filter(c => c.code_service === k), ag = Aa.map(age).filter(x => x != null), se = Aa.filter(c => c.date_embauche).map(c => yearsBetween(c.date_embauche, dd.asOf)), fw = Aa.filter(c => genre(c.genre) === F).length / (Aa.length || 1); return [svc(k), Aa.length, nf(avg(ag), 1), nf(avg(se), 1), { t: pc(fw * 100, 0), bar: fw, c: P[4], c2: P[5] }]; }).sort((a, b) => b[1] - a[1]).slice(0, 9);
      els.push(...X.card(670, 106, 254, 394, { title: L3('Profils par département', 'Department profiles', 'Profile'), sub: L3('effectif · âge · ancienneté · % femmes', 'headcount · age · tenure · % women', 'Kopfzahl · Alter · % Frauen') }), ...X.table(678, 142, 238, ['', 'N', L3('Âge', 'Age', 'Alter'), L3('Anc.', 'Ten.', 'Zug.'), '% F'], rows, { cw: [.3, .1, .14, .14, .32], rh: 26, s: 7.2 }));
      els.push(...X.insight(36, 378, 622, 122, { c: A, c2: A2c, per: 26, items: [{ h: L3('Transmission.', 'Succession.', 'Nachfolge.'), t: nf(over55) + L3(' collaborateurs de 55 ans et plus : anticiper les départs et le transfert des savoirs.', ' employees aged 55+: anticipate retirements and knowledge transfer.', ' MA ab 55.') }, { h: L3('Mixité.', 'Gender mix.', 'Geschlecht.'), t: pc(act.length ? women / act.length * 100 : null, 0) + L3(' de femmes dans l’effectif actif.', ' women in active headcount.', ' Frauen.') }] }));
    }, L3('Lecture de la pyramide : barres de gauche pour les femmes, de droite pour les hommes.', 'Age pyramid.', 'Alterspyramide.'));
  }
  if (has('abs')) {
    const types = [...new Set(dd.abs.map(a => a.type || '—'))], byM = types.map((t, i) => ({ n: t, c: P[[0, 1, 5, 3, 4, 2][i % 6]], v: dd.ms.map(m => dd.abs.filter(a => (a.type || '—') === t && String(a.debut).slice(0, 7) === m).reduce((s, a) => s + (+a.jours || 0), 0)) }));
    const top = rateSvc.slice(0, 6), hv = top.map(r => { const ids2 = new Set(dd.B.filter(c => c.code_service === r.k).map(c => c.id)); return dd.ms.map(m => dd.absNW.filter(a => ids2.has(a.collabId) && String(a.debut).slice(0, 7) === m).reduce((s, a) => s + (+a.jours || 0), 0)); });
    Dk.divider('abs', { kpis: [{ l: L3('Taux d’absentéisme', 'Absence rate', 'Fehlzeitenquote'), v: pc(absRate, 2), s: L3('hors congés payés et RTT', 'excl. paid leave', 'ohne Urlaub') }, { l: L3('Jours d’absence', 'Absence days', 'Fehltage'), v: nf(dd.absDays), spark: absM, s: ' ' }, { l: L3('Arrêts', 'Spells', 'Fälle'), v: nf(dd.absNW.length), s: L3('durée moyenne ', 'average ', 'Ø ') + nf(avg(dd.absNW.map(a => +a.jours || 0)), 1) + L3(' jours', ' days', ' Tage') }] });
    Dk.slide('abs', L3('Absentéisme de ', 'Absence rate of ', 'Fehlzeiten ') + pc(absRate, 2) + L3(', concentré sur ', ', concentrated in ', ', konzentriert auf ') + (rateSvc[0] ? rateSvc[0].l : '—'), L3('Niveau global face au seuil d’alerte, saisonnalité et départements les plus touchés', 'Overall level vs alert threshold, seasonality and most affected departments', 'Niveau, Saisonalität, Abteilungen'), els => {
      els.push(...X.card(36, 106, 250, 190, { title: L3('Taux global', 'Overall rate', 'Gesamtquote'), sub: L3('seuil d’alerte : 5 %', 'alert threshold: 5%', 'Schwelle 5 %') }), ...X.gauge(66, 150, 190, { value: absRate || 0, max: Math.max(8, Math.ceil((absRate || 0) * 1.3)), th: 5, fmt: v => pc(v, 1), label: L3('absentéisme', 'absence', 'Fehlzeiten') }));
      els.push(...X.card(298, 106, 626, 190, { title: L3('Jours d’absence par mois et par motif', 'Absence days by month and reason', 'Fehltage je Monat'), sub: L3('hors congés payés et RTT pour le taux', 'paid leave excluded from the rate', 'ohne Urlaub') }), ...X.colChart(314, 146, 594, 142, { cats, series: byM, stack: true, legend: true }));
      els.push(...X.card(36, 308, 330, 192, { title: L3('Taux par département', 'Rate by department', 'Quote je Abteilung'), sub: L3('trait rouge = seuil de 5 %', 'red line = 5% threshold', 'rote Linie = 5 %') }), ...X.hbar(52, 344, 298, 148, rateSvc.slice(0, 6), { lw: 104, fmt: v => pc(v, 2), c: P[3], c2: P[4], mark: 5, max: Math.max(6, ...rateSvc.map(r => r.v)) * 1.05, rmax: 24 }));
      els.push(...X.card(378, 308, 546, 192, { title: L3('Carte de chaleur : jours d’absence par département et par mois', 'Heatmap: absence days by department and month', 'Heatmap: Fehltage'), sub: L3('plus la case est foncée, plus l’absentéisme est élevé', 'darker = more absence', 'dunkler = mehr') }), ...X.heat(394, 344, 514, 148, { rows: top.map(r => r.l), cols: dd.ms.map(m => mLabel(m).replace('.', '')), vals: hv, c: P[4], rl: 92, chMax: 22 }));
    }, L3('La jauge compare le taux au seuil de 5 %. La carte de chaleur révèle les mois et les équipes où l’absentéisme se concentre.', 'Absence detail.', 'Fehlzeiten.'));
  }
  if (has('pay')) {
    const cls = [...new Set(A2.map(c => c.niveau_classification || '—'))].map(k => { const Xs = A2.filter(c => (c.niveau_classification || '—') === k), f = Xs.filter(c => genre(c.genre) === F).map(full), h = Xs.filter(c => genre(c.genre) === Hm).map(full), g = f.length && h.length ? (median(h) - median(f)) / median(h) * 100 : null; return { k, n: Xs.length, med: median(Xs.map(full)), f: median(f), h: median(h), g }; }).sort((a, b) => (b.med || 0) - (a.med || 0)).slice(0, 9);
    Dk.divider('pay', { kpis: [{ l: L3('Masse salariale annuelle', 'Annual payroll', 'Jahreslohnsumme'), v: eur(A2.reduce((s, c) => s + salary(c), 0) * 12), spark: mass, s: ' ' }, { l: L3('Salaire médian', 'Median salary', 'Mediangehalt'), v: eur(median(A2.map(full))), s: L3('ramené à un temps plein', 'full-time equivalent', 'Vollzeit') }, { l: L3('Écart médian F/H', 'Median gender gap', 'Gender Gap'), v: pc(gap, 1), s: gap != null && Math.abs(gap) > 5 ? L3('au-delà du seuil de 5 %', 'beyond the 5% threshold', 'über 5 %') : L3('dans le seuil de 5 %', 'within 5%', 'innerhalb 5 %') }] });
    Dk.slide('pay', L3('Masse salariale de ', 'Payroll of ', 'Lohnsumme ') + eur(A2.reduce((s, c) => s + salary(c), 0) * 12) + L3(' par an, écart médian F/H de ', ' a year, median gender gap of ', ' p. a., Gender Gap ') + pc(gap, 1), L3('Trajectoire mensuelle et égalité professionnelle par classification', 'Monthly trajectory and pay equity by grade', 'Verlauf und Gleichheit'), els => {
      els.push(...X.card(36, 106, 430, 220, { title: L3('Masse salariale mensuelle', 'Monthly payroll', 'Monatliche Lohnsumme'), sub: L3('brut, hors charges, en milliers d’euros', 'gross, k€', 'brutto, T€') }), ...X.lineChart(52, 146, 398, 172, { cats, series: [{ n: 'k€', v: mass.map(v => Math.round(v / 100) / 10), c: P[5] }], zero: false, fmt: v => nf(v, 0) + ' k' }));
      els.push(...X.card(36, 338, 430, 162, { title: L3('Écart F/H par classification', 'Gender gap by grade', 'Lücke je Stufe'), sub: L3('trait rouge = seuil de 5 % (directive UE 2023/970)', 'red line = 5% (EU 2023/970)', 'rote Linie = 5 %') }), ...X.hbar(52, 372, 398, 120, cls.filter(c => c.g != null).sort((a, b) => Math.abs(b.g) - Math.abs(a.g)).slice(0, 5).map(c => ({ l: c.k, v: Math.abs(c.g), c: Math.abs(c.g) > 5 ? C.NEG : C.POS })), { lw: 110, fmt: v => pc(v, 1), mark: 5, max: Math.max(8, ...cls.map(c => Math.abs(c.g || 0))) * 1.05, rmax: 22 }));
      els.push(...X.card(478, 106, 446, 394, { title: L3('Salaires médians par classification', 'Median pay by grade', 'Mediangehälter je Stufe'), sub: L3('temps plein · femmes, hommes et écart', 'FTE · women, men and gap', 'Vollzeit') }), ...X.table(486, 144, 430, [L3('Classification', 'Grade', 'Stufe'), 'N', L3('Médiane', 'Median', 'Median'), L3('Femmes', 'Women', 'Frauen'), L3('Hommes', 'Men', 'Männer'), L3('Écart', 'Gap', 'Lücke')], cls.map(c => [c.k, c.n, eur(c.med), eur(c.f), eur(c.h), c.g == null ? '—' : { t: pc(c.g, 1), pill: Math.abs(c.g) > 5 ? C.NEG : C.POS }]), { cw: [.24, .07, .18, .17, .17, .17], rh: 34, s: 7.4 }));
    }, L3('Rémunération : salaires ramenés à un temps plein. Tout écart supérieur à 5 % dans une même classification doit être justifié par des critères objectifs.', 'Compensation.', 'Vergütung.'));
  }
  if (has('rec')) {
    const src = {}; cands.forEach(c => { const k = c.source || '—'; src[k] = src[k] || { n: 0, h: 0 }; src[k].n++; if (c.stage === 'Recruté') src[k].h++; });
    const drop = fun.slice(1).map((f, i) => ({ l: f.l, r: fun[i].v ? f.v / fun[i].v * 100 : null })).filter(x => x.r != null).sort((a, b) => a.r - b.r)[0];
    Dk.divider('rec', { kpis: [{ l: L3('Offres ouvertes', 'Open requisitions', 'Offene Stellen'), v: nf(offs.filter(o => o.statut === 'Ouverte').length), s: L3('à date', 'today', 'aktuell') }, { l: L3('Candidatures', 'Applications', 'Bewerbungen'), v: nf(cands.length), spark: candM, s: ' ' }, { l: L3('Délai moyen', 'Time to hire', 'Time to Hire'), v: tth.length ? nf(avg(tth), 0) + L3(' j', ' d', ' T') : '—', s: L3('de la candidature à l’embauche', 'application to hire', 'Bewerbung bis Einstellung') }] });
    Dk.slide('rec', nf(cands.length) + L3(' candidatures pour ', ' applications for ', ' Bewerbungen, ') + nf(hired.length) + L3(' recrutements : ', ' hires: ', ' Einstellungen: ') + (drop ? drop.l + L3(' est l’étape la plus sélective', ' is the most selective stage', ' ist am selektivsten') : L3('entonnoir à alimenter', 'funnel to feed', 'Trichter füllen')), L3('Conversion d’étape en étape et performance des canaux de sourcing', 'Stage-to-stage conversion and sourcing performance', 'Konversion und Kanäle'), els => {
      els.push(...X.card(36, 106, 470, 300, { title: L3('Entonnoir de recrutement', 'Recruiting funnel', 'Recruiting-Trichter'), sub: L3('les pastilles indiquent le taux de passage depuis l’étape précédente', 'chips show pass rate from previous stage', 'Konversionsraten') }), ...X.funnel(52, 146, 438, 250, fun, { c: A, c2: A2c, lw: 112 }));
      const so = Object.entries(src).sort((a, b) => b[1].n - a[1].n).slice(0, 6);
      els.push(...X.card(518, 106, 406, 184, { title: L3('Canaux de sourcing', 'Sourcing channels', 'Kanäle'), sub: L3('part des candidatures', 'share of applications', 'Anteil') }), ...X.donut(534, 148, 112, so.map(([l, v], i) => ({ l, v: v.n, c: X.PAL[i] })), { center: { v: nf(cands.length), l: L3('candidatures', 'applications', 'Bew.') }, lw: 220 }));
      els.push(...X.card(518, 302, 406, 104, { title: L3('Transformation par canal', 'Conversion by channel', 'Konversion je Kanal') }), ...X.table(526, 326, 390, [L3('Canal', 'Channel', 'Kanal'), L3('Cand.', 'Appl.', 'Bew.'), L3('Recrutés', 'Hired', 'Eingest.'), L3('Transfo.', 'Conv.', 'Konv.')], so.slice(0, 3).map(([k, v]) => [k, v.n, v.h, { t: pc(v.h / v.n * 100, 1), bar: v.h / Math.max(1, v.n) * 5, c: A, c2: A2c }]), { cw: [.32, .18, .18, .32], rh: 18, s: 7 }));
      els.push(...X.insight(36, 418, 888, 82, { c: A, c2: A2c, per: 22, items: [{ h: L3('Conversion globale ', 'Overall conversion ', 'Gesamtkonversion ') + pc(cands.length ? hired.length / cands.length * 100 : null, 1) + '.', t: (so[0] ? L3('Premier canal : ', 'Top channel: ', 'Top-Kanal: ') + so[0][0] + ' (' + pc(so[0][1].n / Math.max(1, cands.length) * 100, 0) + '). ' : '') + (drop ? L3('Étape la plus sélective : ', 'Most selective stage: ', 'Selektivste Stufe: ') + drop.l + ' (' + pc(drop.r, 0) + ').' : '') }] }));
    }, L3('Recrutement : lire l’entonnoir de haut en bas ; une pastille rouge signale une étape où moins de 30 % des candidats passent.', 'Recruiting.', 'Recruiting.'));
  }
  if (has('act')) {
    const acts = [];
    if (absRate != null && absRate >= 4) acts.push([L3('Absentéisme', 'Absence', 'Fehlzeiten'), pc(absRate, 2) + (rateSvc[0] ? ', ' + rateSvc[0].l + ' ' + pc(rateSvc[0].v, 1) : ''), L3('Entretiens de retour, revue de la charge et des conditions de travail', 'Return-to-work interviews, workload review', 'Rückkehrgespräche'), L3('RH de proximité', 'HRBP', 'HRBP'), absRate >= 5 ? 'r' : 'a']);
    if (turn > 10 || (tsv[0] && tsv[0].v > 15)) acts.push([L3('Turnover', 'Turnover', 'Fluktuation'), pc(turn) + (tsv[0] ? ', ' + tsv[0].l + ' ' + pc(tsv[0].v) : ''), L3('Entretiens de départ systématiques et plan de fidélisation ciblé', 'Exit interviews and targeted retention plan', 'Austrittsgespräche'), L3('Managers et RH', 'Managers and HR', 'Manager und HR'), turn > 15 ? 'r' : 'a']);
    if (isRH() && gap != null && Math.abs(gap) > 5) acts.push([L3('Égalité salariale', 'Pay equity', 'Entgeltgleichheit'), L3('écart médian ', 'median gap ', 'Lücke ') + pc(gap, 1), L3('Analyse par classification et enveloppe de rattrapage', 'Grade-level analysis and catch-up budget', 'Analyse und Budget'), L3('Rémunération', 'Compensation', 'Vergütung'), 'r']);
    const o55 = act.filter(c => c.date_naissance && yearsBetween(c.date_naissance, dd.asOf) >= 55).length;
    if (o55) acts.push([L3('Transmission des savoirs', 'Knowledge transfer', 'Wissenstransfer'), nf(o55) + L3(' collaborateurs de 55 ans et plus', ' employees aged 55+', ' MA ab 55'), L3('Cartographie des compétences critiques et binômes de transmission', 'Map critical skills and set up mentoring pairs', 'Kompetenzkarte'), L3('Développement RH', 'Talent', 'Talent'), 'a']);
    if (cands.length && hired.length / cands.length < .05) acts.push([L3('Recrutement', 'Recruiting', 'Recruiting'), L3('conversion ', 'conversion ', 'Konversion ') + pc(hired.length / cands.length * 100, 1), L3('Mieux qualifier les annonces et accélérer les retours aux candidats', 'Sharper job ads and faster feedback', 'Bessere Anzeigen'), L3('Recrutement', 'Recruiting', 'Recruiting'), 'a']);
    if (!acts.length) acts.push([L3('Pilotage', 'Steering', 'Steuerung'), L3('indicateurs dans les seuils', 'KPIs within thresholds', 'im Plan'), L3('Maintenir le suivi mensuel', 'Keep monthly monitoring', 'Monatlich beobachten'), 'DRH', 'g']);
    const due = k => { const d = new Date(); d.setDate(d.getDate() + (k === 'r' ? 30 : 60)); return d.toLocaleDateString(LOC(), { day: 'numeric', month: 'short' }); };
    const nr = acts.filter(a => a[4] === 'r').length, na = acts.length - nr;
    Dk.slide('act', (nr ? nf(nr) + L3(nr > 1 ? ' priorités immédiates' : ' priorité immédiate', nr > 1 ? ' immediate priorities' : ' immediate priority', ' Priorität(en)') + (na ? L3(' et ', ' and ', ' und ') : '') : '') + (na ? nf(na) + L3(na > 1 ? ' chantiers à lancer' : ' chantier à lancer', na > 1 ? ' workstreams to launch' : ' workstream to launch', ' Vorhaben') : ''), L3('Actions proposées à partir des seuils d’alerte · échéances indicatives', 'Actions derived from alert thresholds · indicative dates', 'Maßnahmen aus Schwellen'), els => {
      els.push(...X.card(36, 106, 888, 394, { title: L3('Plan d’action proposé', 'Proposed action plan', 'Maßnahmenplan'), sub: L3('à valider en comité de direction', 'to be approved by the executive committee', 'zur Freigabe') }));
      els.push(...X.table(52, 144, 856, [L3('Sujet', 'Topic', 'Thema'), L3('Constat', 'Finding', 'Befund'), L3('Action proposée', 'Proposed action', 'Maßnahme'), L3('Porteur', 'Owner', 'Verantwortlich'), L3('Échéance', 'Due', 'Fällig'), L3('Priorité', 'Priority', 'Priorität')], acts.map(a => ({ hl: a[4] === 'r' ? C.NEG : null, cells: [a[0], { t: a[1], b: false }, { t: a[2], b: false, s: 7.4 }, { t: a[3], b: false, c: C.MUT }, { t: due(a[4]), b: true }, { t: a[4] === 'r' ? L3('Haute', 'High', 'Hoch') : a[4] === 'a' ? L3('Moyenne', 'Medium', 'Mittel') : L3('Suivi', 'Monitor', 'Beobachten'), pill: a[4] === 'r' ? C.NEG : a[4] === 'a' ? C.AMB : C.POS }] })), { cw: [.15, .2, .33, .13, .09, .1], rh: Math.min(52, 330 / (acts.length + 1)), al: ['l', 'l', 'l', 'l', 'r', 'r'] }));
    }, L3('Plan d’action généré à partir des seuils : à amender et valider en séance.', 'Action plan.', 'Maßnahmenplan.'));
  }
  if (!only) Dk.slide('act', L3('Définitions et méthode de calcul', 'Definitions and calculation method', 'Definitionen und Methodik'), L3('Annexe', 'Appendix', 'Anhang'), els => {
    els.push(...X.card(36, 106, 888, 394, {}), ...X.table(52, 118, 856, [L3('Indicateur', 'Measure', 'Kennzahl'), L3('Définition', 'Definition', 'Definition')], [[L3('Effectif', 'Headcount', 'Belegschaft'), { t: L3('Collaborateurs présents en fin de mois (entrée avant la date et sans sortie à cette date)', 'Employees present at month end', 'Am Monatsende anwesend'), b: false }], [L3('ETP', 'FTE', 'VZÄ'), { t: L3('Somme des taux de temps de travail des collaborateurs actifs', 'Sum of working-time rates', 'Summe der Arbeitszeitquoten'), b: false }], [L3('Turnover', 'Turnover', 'Fluktuation'), { t: L3('Sorties de la période / effectif moyen, ramené à 12 mois', 'Leavers / average headcount, annualised', 'Austritte / Ø Belegschaft, annualisiert'), b: false }], [L3('Absentéisme', 'Absence rate', 'Fehlzeitenquote'), { t: L3('Jours d’absence validés hors CP et RTT / (effectif moyen x 21,7 jours ouvrés x nombre de mois)', 'Approved absence days excl. paid leave / (avg headcount x 21.7 x months)', 'Fehltage / (Ø Belegschaft x 21,7 x Monate)'), b: false }], [L3('Écart F/H', 'Gender gap', 'Gender Gap'), { t: L3('(Médiane hommes - médiane femmes) / médiane hommes, salaires ramenés à un temps plein', '(Median men - median women) / median men, FTE salaries', '(Median M - Median F) / Median M'), b: false }], [L3('Délai de recrutement', 'Time to hire', 'Time to Hire'), { t: L3('Jours entre la candidature et le passage au statut « Recruté »', 'Days from application to hire', 'Tage bis Einstellung'), b: false }], [L3('Périmètre', 'Scope', 'Umfang'), { t: filtersLabel() + ' · ' + dd.r.label, b: false }]], { cw: [.22, .78], rh: 40, al: ['l', 'l'] }));
  }, '', { id: 'annex' });
  return Dk.finish();
}

const PAGE2SEC = { syn: 'syn', mov: 'mov', demo: 'demo', abs: 'abs', pay: 'pay', rec: 'rec' };
function exportDeck(only, fmt) {
  try {
    const X = window.__EUN_DECK, sec = only ? PAGE2SEC[only] || null : null, name = 'Analytics-RH-' + (only || L3('rapport-complet', 'full-report', 'Gesamtbericht')) + '-' + TODAY();
    let slides = X && X.Deck ? (only === 'itf' ? deckItf() : deckBuild(sec)) : null;
    const meta = { title: L3('Analytics RH', 'HR analytics', 'HR-Analytics') + ' — ' + range().label, author: user() ? user().prenom + ' ' + user().nom : 'Eunomia', accent: '#5B5BF6', accent2: '#06B6D4' };
    if (slides && slides.length && fmt === 'preview' && X.preview) { X.preview(slides, { title: meta.title, accent: meta.accent, accent2: meta.accent2, onExport: f => exportDeck(only, f) }); return; }
    if (slides && slides.length) X.save(name, slides, meta, fmt);
    else { slides = deckSlides(only); if (!slides.length) return; if (fmt === 'pdf') { const R = window.__RX_API; if (R && R.pdfSlides) window.__EUN_SAVE(name + '.pdf', R.pdfSlides(slides)); else setTimeout(() => window.print(), 50); } else window.__EUN_SAVE(name + '.pptx', pptxSlides(slides, { title: 'Analytics RH', author: 'Eunomia' })); }
    try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: user() ? user().prenom + ' ' + user().nom : '', a: 'Export ' + (fmt === 'pdf' ? 'PDF' : 'PowerPoint') + ' Analytics RH : ' + (only || 'rapport complet') + ' (' + range().label + ')' }); E().save(); } catch (e) {}
    try { E().toast(L3('Présentation générée : ', 'Deck created: ', 'Präsentation erstellt: ') + slides.length + L3(' diapositive(s), navigation cliquable.', ' slide(s), clickable navigation.', ' Folie(n).'), 'o'); } catch (e) {}
  } catch (e) { console.error('[BI deck]', e); try { E().toast(L3('Export impossible.', 'Export failed.', 'Export fehlgeschlagen.'), 'w'); } catch (x) {} }
}
function exportPptx(only) { exportDeck(only, 'pptx'); }
function exportPdf(only) { exportDeck(only, 'pdf'); }

/* ---------------- événements ---------------- */
document.addEventListener('click', ev => {
  const nav = ev.target.closest('[data-eun-bi]');
  if (nav) { ev.preventDefault(); ev.stopPropagation(); openBI(); return; }
  if (!st.open) return;
  const x = ev.target.closest('#eun-bi [data-bix]');
  if (x) { const k = x.getAttribute('data-bix'), v = x.getAttribute('data-biv'); const a = st.f[k]; const i = a.indexOf(v); if (ev.ctrlKey || ev.metaKey) { if (i >= 0) a.splice(i, 1); else a.push(v); } else st.f[k] = i >= 0 && a.length === 1 ? [] : [v]; st.menu = null; render(true); return; }
  const b = ev.target.closest('#eun-bi [data-bi]');
  if (!b) { if (st.menu && !ev.target.closest('.bi-dd,.vm,.pmenu')) { st.menu = null; render(true); } return; }
  const act = b.getAttribute('data-bi'), id = b.getAttribute('data-id');
  switch (act) {
    case 'gopaie': closeBI(); if (window.__PAY_API) window.__PAY_API.open(id || 'ctl', st.payYm); break;
    case 'itfflux': st.itfFlux = st.itfFlux === id ? '' : id; render(true); setTimeout(() => { const v = document.querySelector('#eun-bi [data-vid="i15"]'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); break;
    case 'itfcty': st.itfCty = st.itfCty === id ? '' : id; render(true); break;
    case 'itfcat': st.itfCat = st.itfCat === id ? '' : id; render(true); break;
    case 'goimp': closeBI(); try { E().go('imp'); } catch (e) {} break;
    case 'itfok': { const d = DB(); d.ixp = d.ixp || {}; d.ixp.rej = d.ixp.rej || {}; d.ixp.rej[id] = { at: new Date().toISOString(), by: user() ? user().prenom + ' ' + user().nom : '' }; try { d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: user() ? user().prenom + ' ' + user().nom : '', a: 'Monitoring paie : blocage d’interface corrigé (' + id + ')' }); E().save(); } catch (e) {} render(true); break; }
    case 'home': closeBI(); try { E().go('accueil'); } catch (e) {} break;
    case 'page': st.page = id; st.menu = null; st.focus = null; render(); { const c = document.querySelector('#eun-bi .bi-canvas'); if (c) c.scrollTop = 0; } break;
    case 'refresh': st.refreshed = new Date(); render(true); try { E().toast(L3('Données actualisées.', 'Data refreshed.', 'Daten aktualisiert.'), 'o'); } catch (e) {} break;
    case 'pane': st.pane = !st.pane; render(true); break;
    case 'print': render(true); setTimeout(() => exportPdf(null), 30); break;
    case 'pptm': st.menu = st.menu === 'ppt' ? null : 'ppt'; render(true); break;
    case 'ppt': st.menu = null; render(true); setTimeout(() => exportDeck(id || null, window.__EUN_DECK && window.__EUN_DECK.preview ? 'preview' : 'pptx'), 30); break;
    case 'csvall': Object.values(EXPORT).forEach((e, i) => setTimeout(() => csv(e.rows, 'analytics-' + st.page + '-' + e.title), i * 250)); break;
    case 'clear': st.f = { svc: [], site: [], ctr: [], gen: [] }; st.menu = null; render(true); break;
    case 'slopen': st.menu = st.menu === 'sl-' + id ? null : 'sl-' + id; render(true); break;
    case 'slclose': st.menu = null; render(true); break;
    case 'slall': st.f[id] = []; st.menu = null; render(true); break;
    case 'vmenu': st.menu = st.menu === id ? null : id; render(true); break;
    case 'vcsv': { const e = EXPORT[id]; st.menu = null; if (e) csv(e.rows, 'analytics-' + e.title); render(true); break; }
    case 'vtab': st.tableOf[id] = !st.tableOf[id]; st.menu = null; render(true); break;
    case 'vfocus': st.focus = id; st.menu = null; render(true); break;
    case 'unfocus': st.focus = null; paintFocus(); break;
  }
}, true);
document.addEventListener('change', ev => {
  if (!st.open) return;
  const f = ev.target.closest('#eun-bi [data-bif]'); if (f) { const k = f.getAttribute('data-bif'), a = st.f[k], v = f.value; if (f.checked) { if (!a.includes(v)) a.push(v); } else st.f[k] = a.filter(x => x !== v); render(true); return; }
  const s = ev.target.closest('#eun-bi [data-biv2]'); if (s) { const k = s.getAttribute('data-biv2'); st[k] = s.value; if (k === 'per' && s.value === 'cus' && !st.from) { st.from = addM(TODAY().slice(0, 7) + '-01', -5); st.to = TODAY(); } render(true); }
});
document.addEventListener('keydown', ev => { if (!st.open || ev.key !== 'Escape') return; if (st.focus) { st.focus = null; paintFocus(); } else if (st.menu) { st.menu = null; render(true); } else { closeBI(); try { E().go('accueil'); } catch (e) {} } });
// info-bulles
document.addEventListener('mousemove', ev => {
  if (!st.open) return; const t = ev.target.closest && ev.target.closest('#eun-bi [data-tip], #eun-bi-focus [data-tip]');
  let tip = document.getElementById('eun-bi-tip');
  if (!t) { if (tip) tip.style.display = 'none'; return; }
  if (!tip) { tip = document.createElement('div'); tip.id = 'eun-bi-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  tip.textContent = t.getAttribute('data-tip'); tip.style.display = 'block';
  const x = Math.min(window.innerWidth - tip.offsetWidth - 10, ev.clientX + 14), y = Math.min(window.innerHeight - tip.offsetHeight - 10, ev.clientY + 14); tip.style.left = x + 'px'; tip.style.top = y + 'px';
});

/* ---------------- accès ---------------- */
function boot() {
  if (!window.__EUN) return false;
  if (window.__EUN_MENU) window.__EUN_MENU.onRepaint('bi', () => render(true));
  window.addEventListener('eun:render', () => { if (st.open) { if (!canSee()) closeBI(); else render(true); } });
  new MutationObserver(() => { if (st.open) render(true); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  return true;
}
if (!boot()) { let n = 0; const t = setInterval(() => { if (boot() || ++n > 100) clearInterval(t); }, 100); }
window.__BI_API = { open: openBI, close: closeBI, canSee, version: '1.0', deck: o => deckBuild(o) };
})();
