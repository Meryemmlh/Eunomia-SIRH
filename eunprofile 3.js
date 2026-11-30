/* Eunomia HR · Dossier collaborateur (réservé aux RH)
   Cartes de données datées, historique des occurrences (horloge), saisie,
   correction, suppression et mise à jour par fichier Excel ou CSV avec fichier de test. */
(function () {
'use strict';
if (window.__PF_API) return;
const E = () => window.__EUN, DB = () => E().DB, S = () => E().S;
const LG = () => (document.documentElement.lang || 'fr').slice(0, 2);
const L3 = (fr, en, de) => LG() === 'en' ? en : LG() === 'de' ? de : fr;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = d => { const x = new Date(d); return isNaN(x) ? '' : x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const TODAY = () => iso(new Date());
const frD = s => s ? new Date(s + 'T12:00').toLocaleDateString(LG() === 'en' ? 'en-GB' : LG() === 'de' ? 'de-DE' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const collabs = () => (DB() && DB().collabs) || [];
const CB = id => collabs().find(c => String(c.id) === String(id));
const nm = c => c ? (c.prenom || '') + ' ' + String(c.nom || '').toUpperCase() : '—';
const me = () => { try { return S().user; } catch (e) { return null; } };
const isRH = () => { const u = me(); return !!u && (u.profil_acces === 'RH_ADMIN' || u.code_service === 'RH'); };
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: nm(me()), a }); } catch (e) {} };
const SVN = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Finance', VENTES: 'Ventes', LOG: 'Logistique', DG: 'Direction générale', MKT: 'Marketing', JUR: 'Juridique', ACHAT: 'Achats' };
const svcs = () => { const set = new Set(Object.keys(SVN)); collabs().forEach(c => c.code_service && set.add(c.code_service)); return [...set]; };
const sites = () => [...new Set(collabs().map(c => c.site).filter(Boolean))].sort();
const ctrs = () => [...new Set(['CDI', 'CDD', 'Alternance', 'Stage', 'Intérim', 'Freelance'].concat(collabs().map(c => c.type_contrat).filter(Boolean)))];
const grades = () => [...new Set(collabs().map(c => c.niveau_classification).filter(Boolean))].sort();

/* ---------------- référentiel des blocs ---------------- */
const BLOCKS = () => [
  { k: 'poste', t: L3('Poste et organisation', 'Position and organisation', 'Stelle und Organisation'), ic: 'org', c: '#1F63C6', f: [['intitule_poste', L3('Poste', 'Position', 'Stelle'), 'text'], ['code_service', L3('Service', 'Department', 'Abteilung'), 'svc'], ['site', L3('Site', 'Location', 'Standort'), 'site'], ['id_manager', L3('Manager', 'Manager', 'Vorgesetzte(r)'), 'mgr'], ['niveau_classification', L3('Classification', 'Grade', 'Einstufung'), 'grade']], ev: ['Changement de poste', 'Mutation', 'Promotion', 'Réorganisation', 'Changement de manager', 'Correction'] },
  { k: 'emploi', t: L3('Contrat et temps de travail', 'Contract and working time', 'Vertrag und Arbeitszeit'), ic: 'job', c: '#0E7C86', f: [['type_contrat', L3('Type de contrat', 'Contract type', 'Vertragsart'), 'ctr'], ['taux_temps_travail', L3('Taux d’activité', 'Activity rate', 'Beschäftigungsgrad'), 'rate'], ['date_fin_contrat', L3('Fin de contrat', 'Contract end', 'Vertragsende'), 'date']], ev: ['Changement de contrat', 'Changement de temps de travail', 'Prolongation', 'Correction'] },
  { k: 'remu', t: L3('Rémunération', 'Compensation', 'Vergütung'), ic: 'pay', c: '#7C3AED', f: [['salaire_brut_mensuel', L3('Salaire brut mensuel', 'Monthly gross salary', 'Bruttomonatsgehalt'), 'money']], ev: ['Augmentation individuelle', 'Augmentation générale', 'Promotion', 'Changement de temps de travail', 'Correction'] }
];
const MOTIFS = { 'Changement de poste': ['Évolution interne', 'Mobilité choisie', 'Besoin de l’organisation'], 'Mutation': ['Mobilité géographique', 'Rapprochement familial', 'Fermeture de site'], 'Promotion': ['Évolution de carrière', 'Prise de responsabilités'], 'Réorganisation': ['Nouvelle organisation', 'Fusion de services'], 'Changement de manager': ['Départ du manager', 'Réorganisation d’équipe'], 'Changement de contrat': ['Titularisation', 'Fin de période d’essai', 'Transformation en CDI'], 'Changement de temps de travail': ['Temps partiel choisi', 'Retour à temps plein', 'Congé parental'], 'Prolongation': ['Renouvellement', 'Avenant'], 'Augmentation individuelle': ['Mérite', 'Revue annuelle', 'Rattrapage égalité F/H'], 'Augmentation générale': ['NAO', 'Accord d’entreprise'], 'Correction': ['Erreur de saisie', 'Régularisation'], 'Embauche': ['Arrivée'] };
const FIELD = () => { const m = {}; BLOCKS().forEach(b => b.f.forEach(f => { m[f[0]] = { k: f[0], l: f[1], ty: f[2], b: b.k }; })); return m; };
const fmtV = (ty, v) => { if (v == null || v === '') return '—'; if (ty === 'svc') return SVN[v] ? SVN[v] + ' (' + v + ')' : v; if (ty === 'mgr') { const m = CB(v); return m ? nm(m) : String(v); } if (ty === 'rate') { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? v : (n > 1.5 ? n : n * 100).toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' %'; } if (ty === 'money') { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? v : n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }); } if (ty === 'date') return frD(v); return String(v); };

/* ---------------- stockage des occurrences ---------------- */
function store() { const d = DB(); d.empRec = d.empRec || {}; d.empImports = d.empImports || []; return d.empRec; }
function recs(cid, bk) { const s = store(), c = CB(cid); if (!c) return []; s[cid] = s[cid] || {};
  if (!s[cid][bk]) { const b = BLOCKS().find(x => x.k === bk), v = {}; b.f.forEach(f => { v[f[0]] = c[f[0]] ?? ''; }); s[cid][bk] = [{ id: 'o' + Date.now().toString(36) + bk, du: c.date_embauche || '2020-01-01', ev: 'Embauche', mo: 'Arrivée', v, by: 'Reprise SIRH', at: new Date().toISOString(), src: 'initial' }]; }
  return s[cid][bk].sort((a, b) => a.du.localeCompare(b.du) || String(a.at).localeCompare(String(b.at))); }
const asOf = (cid, bk, d) => { const L = recs(cid, bk).filter(o => o.du <= d); return L[L.length - 1] || null; };
const valsAt = (cid, bk, d) => { const L = recs(cid, bk).filter(o => o.du <= d), v = {}; L.forEach(o => Object.assign(v, Object.fromEntries(Object.entries(o.v).filter(([, x]) => x !== undefined)))); return v; };
function sync(cid) { // reporte dans la fiche les valeurs en vigueur aujourd'hui
  const c = CB(cid); if (!c) return; BLOCKS().forEach(b => { const v = valsAt(cid, b.k, TODAY()); b.f.forEach(f => { if (v[f[0]] !== undefined && v[f[0]] !== '' && String(c[f[0]] ?? '') !== String(v[f[0]])) c[f[0]] = v[f[0]]; }); }); }
const snapBefore = (cid, bk, o) => { const v = {}; for (const x of recs(cid, bk)) { if (x === o) break; Object.assign(v, x.v); } return v; };
const snapAt = (cid, bk, o) => Object.assign(snapBefore(cid, bk, o), o.v);
const changed = (cid, bk, o) => { const L = recs(cid, bk), i = L.indexOf(o), prev = snapBefore(cid, bk, o); return Object.keys(o.v).filter(k => o.v[k] !== undefined && (i === 0 || String(o.v[k] ?? '') !== String(prev[k] ?? ''))).map(k => ({ k, a: i > 0 ? prev[k] : null, b: o.v[k] })); };

/* ---------------- état ---------------- */
const st = { open: false, cid: null, d: TODAY(), sec: 'emploi', hist: null, hf: 'all', only: false, modal: null, imp: null, q: '' };
const ICON = { clock: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', org: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-2h12v2"/>', job: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>', pay: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5a3 3 0 1 0 0 5M8 11h5M8 13h5"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', up: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', down: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>' };
const ic = (k, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

const CSS = `#eun-pf{position:fixed;inset:0;z-index:76;display:flex;flex-direction:column;background:#F3F6FB;font-family:'IBM Plex Sans',system-ui,sans-serif;font-size:14px;color:#0F172A}
#eun-pf *{box-sizing:border-box}#eun-pf b,#eun-pf-m b,#eun-pf strong{font-weight:700!important}#eun-pf button,#eun-pf input,#eun-pf select,#eun-pf textarea{font-family:inherit;font-size:inherit}
#eun-pf .pf-hd{display:flex!important;flex-direction:row!important;align-items:center;gap:12px;padding:10px 18px;background:#fff;border-bottom:1px solid #E2E8F0;flex:none}
#eun-pf .pf-logo{display:flex;align-items:center;gap:9px;border:0;background:transparent;cursor:pointer;font-weight:800;font-size:17px;color:#0F2A4C;padding:4px 8px;border-radius:10px}#eun-pf .pf-logo i{width:30px;height:30px;border-radius:9px;background:#1F63C6;color:#FFC72C;display:grid;place-items:center;font-style:normal}
#eun-pf .pf-tt{border-left:1px solid #E2E8F0;padding-left:12px;line-height:1.2}#eun-pf .pf-tt b{display:block;font-size:15px}#eun-pf .pf-tt small{color:#64748B;font-size:12px}
#eun-pf .sp{flex:1}#eun-pf .pf-hd .em-btn{background:#fff;color:#0F2A4C;border:1px solid #CBD5E1;border-radius:10px;width:40px;height:40px}
#eun-pf .pf-pick{position:relative}#eun-pf .pf-pick input{width:300px;border:1px solid #CBD5E1;border-radius:10px;padding:8px 12px;background:#F8FAFC}
#eun-pf .pf-pick ul{position:absolute;top:100%;left:0;right:0;margin:4px 0 0;padding:4px;list-style:none;background:#fff;border:1px solid #E2E8F0;border-radius:12px;box-shadow:0 14px 34px rgba(15,23,42,.16);max-height:300px;overflow:auto;z-index:5}
#eun-pf .pf-pick li button{display:block!important;width:100%!important;text-align:left!important;border:0!important;background:transparent!important;padding:7px 10px!important;border-radius:8px!important;cursor:pointer;margin:0!important}#eun-pf .pf-pick li button:hover{background:#F1F5F9!important}#eun-pf .pf-pick li small{color:#64748B}
#eun-pf .pf-asof{display:flex;align-items:center;gap:6px;border:1px solid #CBD5E1;border-radius:999px;padding:4px 6px 4px 12px;background:#fff;color:#334155;font-size:13px}#eun-pf .pf-asof input{border:0;background:#EEF4FF;border-radius:999px;padding:4px 8px;color:#1F63C6;font-weight:700}
#eun-pf .btn{display:inline-flex!important;align-items:center;gap:6px;width:auto!important;border:1px solid #CBD5E1;background:#fff;color:#0F2A4C;border-radius:10px;padding:7px 12px;cursor:pointer;font-weight:600;font-size:13px;margin:0!important}
#eun-pf .btn:hover{background:#F1F5F9}#eun-pf .btn.pri{background:#1F63C6;border-color:#1F63C6;color:#fff}#eun-pf .btn.pri:hover{background:#174C9A}#eun-pf .btn.dn{color:#B42318;border-color:#FECACA}
#eun-pf .pf-bd{flex:1!important;min-height:0;display:grid!important;grid-template-columns:270px minmax(0,1fr)!important;width:auto!important}
#eun-pf .pf-side{display:flex!important;width:auto!important;height:auto!important;position:static!important;background:#fff;border-right:1px solid #E2E8F0;overflow:auto;display:flex;flex-direction:column}
#eun-pf .pf-id{padding:18px 18px 14px;border-bottom:1px solid #EEF2F7;background:linear-gradient(160deg,#0F2A4C 0%,#1F63C6 100%);color:#fff}
#eun-pf .pf-av{width:62px;height:62px;border-radius:18px;background:rgba(255,255,255,.14);display:grid;place-items:center;font-size:22px;font-weight:800;color:#FFC72C;border:2px solid rgba(255,255,255,.25)}
#eun-pf .pf-id .h2{margin:10px 0 2px;font-size:18px;font-weight:800}#eun-pf .pf-id p{margin:0;font-size:12.5px;color:#D6E4FF;line-height:1.45}
#eun-pf .pf-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}#eun-pf .pf-chips span{font-size:11px;font-weight:700;background:rgba(255,255,255,.16);border-radius:999px;padding:2px 9px}
#eun-pf .pf-nav{padding:10px}#eun-pf .pf-nav button{display:flex!important;align-items:center;gap:10px;width:100%!important;text-align:left!important;border:0!important;background:transparent!important;padding:10px 12px!important;border-radius:10px!important;cursor:pointer;color:#334155;font-weight:600;margin:0 0 2px!important}
#eun-pf .pf-nav button:hover{background:#F1F5F9!important}#eun-pf .pf-nav button.on{background:#EEF4FF!important;color:#1F63C6;box-shadow:inset 3px 0 0 #1F63C6}#eun-pf .pf-nav .n{margin-left:auto;background:#E2E8F0;border-radius:999px;padding:0 7px;font-size:11px;color:#334155}
#eun-pf .pf-main{display:block!important;min-width:0;overflow:auto;padding:20px 22px 30px;position:relative}
#eun-pf .pf-h1{display:flex;align-items:flex-end;gap:12px;margin:0 0 16px}#eun-pf .pf-h1 .h1{margin:0;font-size:22px;font-weight:800;color:#0F2A4C}#eun-pf .pf-h1 small{color:#64748B}
#eun-pf .pf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}
#eun-pf .pf-card{background:#fff;border:1px solid #E2E8F0;border-radius:16px;display:flex;flex-direction:column;min-height:230px;box-shadow:0 1px 2px rgba(15,23,42,.05);overflow:hidden}
#eun-pf .pf-card .ch{display:flex;align-items:center;gap:10px;padding:14px 14px 10px 16px}
#eun-pf .pf-card .ci{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;flex:none}
#eun-pf .pf-card .ch b{font-size:14.5px;flex:1}
#eun-pf .pf-card .ib{display:inline-grid!important;place-items:center;width:32px!important;height:32px;border:1px solid transparent!important;background:transparent!important;border-radius:9px!important;cursor:pointer;color:#475569;margin:0!important;padding:0!important;position:relative}
#eun-pf .pf-card .ib:hover{background:#F1F5F9!important;border-color:#E2E8F0!important;color:#1F63C6}
#eun-pf .pf-card .ib em{position:absolute;top:-3px;right:-4px;font-style:normal;font-size:9.5px;font-weight:800;background:#1F63C6;color:#fff;border-radius:999px;padding:0 5px;line-height:15px}
#eun-pf .pf-card dl{margin:0;padding:4px 16px 12px;display:grid;grid-template-columns:1fr;gap:9px;flex:1}
#eun-pf .pf-card dt{font-size:11.5px;color:#64748B;font-weight:600}#eun-pf .pf-card dd{margin:1px 0 0;font-weight:600;color:#0F172A}
#eun-pf .pf-card dd.chg{color:#1F63C6}#eun-pf .pf-card dd.chg::after{content:'modifié';margin-left:6px;font-size:10px;font-weight:800;color:#fff;background:#1F63C6;border-radius:999px;padding:1px 6px;vertical-align:1px}
#eun-pf .pf-card .cf{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 16px;border-top:1px solid #F1F5F9;background:#FBFCFE;font-size:12px;color:#64748B}
#eun-pf .tag{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;border-radius:999px;padding:2px 9px;background:#EEF4FF;color:#1F63C6}
#eun-pf .tag.fut{background:#FFF4D6;color:#8A5B00}#eun-pf .tag.imp{background:#E7F6EE;color:#067647}#eun-pf .tag.ini{background:#F1F5F9;color:#475569}
#eun-pf .pf-card .lk{border:0;background:transparent;color:#1F63C6;font-weight:700;cursor:pointer;padding:0;margin-left:auto;font-size:12.5px}
#eun-pf .pf-mgr{display:flex;align-items:center;gap:10px}#eun-pf .pf-mgr i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:11px;background:#EEF4FF;color:#1F63C6}
#eun-pf .pf-drw{position:fixed;top:61px;right:0;bottom:0;width:min(520px,100%);background:#fff;border-left:1px solid #E2E8F0;box-shadow:-20px 0 50px rgba(15,23,42,.14);display:flex;flex-direction:column;z-index:3}
#eun-pf .pf-drw .dh{padding:18px 20px 12px;border-bottom:1px solid #EEF2F7}#eun-pf .pf-drw .dh .h2{margin:0;font-size:19px;font-weight:800;display:flex;align-items:center;gap:8px;color:#0F2A4C}#eun-pf .pf-drw .dh p{margin:3px 0 0;color:#64748B;font-size:12.5px}
#eun-pf .pf-drw .db{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 20px;border-bottom:1px solid #EEF2F7;background:#FBFCFE}
#eun-pf .seg{display:inline-flex;background:#F1F5F9;border-radius:10px;padding:3px}#eun-pf .seg button{border:0;background:transparent;border-radius:8px;padding:5px 10px;cursor:pointer;font-weight:600;font-size:12.5px;color:#475569}#eun-pf .seg button.on{background:#fff;color:#0F2A4C;box-shadow:0 1px 2px rgba(15,23,42,.12)}
#eun-pf .pf-drw .dl{flex:1;overflow:auto;padding:12px 20px 20px}
#eun-pf .tl{position:relative;margin:0;padding:0 0 0 22px;list-style:none}#eun-pf .tl::before{content:'';position:absolute;left:7px;top:6px;bottom:6px;width:2px;background:#E2E8F0}
#eun-pf .tl>li{position:relative;padding:0 0 16px}#eun-pf .tl>li::before{content:'';position:absolute;left:-20px;top:5px;width:12px;height:12px;border-radius:50%;background:#fff;border:3px solid #1F63C6}
#eun-pf .tl>li.fut::before{border-color:#E0A800}#eun-pf .tl>li.cur::before{background:#1F63C6}#eun-pf .tl>li.ini::before{border-color:#94A3B8}
#eun-pf .oc{border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;background:#fff}#eun-pf .tl>li.cur .oc{border-color:#1F63C6;box-shadow:0 0 0 3px #EEF4FF}
#eun-pf .oc .t{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#eun-pf .oc .t .dt{font-size:14px;font-weight:800;color:#0F172A}#eun-pf .oc .t span.m{color:#64748B;font-size:12.5px}
#eun-pf .oc ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:4px}#eun-pf .oc li{font-size:12.5px;color:#334155}#eun-pf .oc li s{color:#94A3B8}#eun-pf .oc li b{color:#0F172A}
#eun-pf .oc .a{display:flex;gap:10px;margin-top:8px;font-size:12px;color:#94A3B8;align-items:center}#eun-pf .oc .a button{border:0;background:transparent;color:#1F63C6;font-weight:700;cursor:pointer;padding:0}#eun-pf .oc .a button.dn{color:#B42318}
#eun-pf .pf-empty{padding:30px;text-align:center;color:#64748B}
#eun-pf table.pf-t{width:100%;border-collapse:collapse;font-size:13px;background:#fff;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden}#eun-pf table.pf-t th{text-align:left;font-size:11.5px;color:#64748B;background:#F8FAFC;padding:8px 10px;border-bottom:1px solid #E2E8F0}#eun-pf table.pf-t td{padding:8px 10px;border-bottom:1px solid #F1F5F9;vertical-align:top}
#eun-pf-m{position:fixed;inset:0;z-index:95;background:rgba(15,23,42,.45);display:grid;place-items:center;padding:20px;font-family:'IBM Plex Sans',system-ui,sans-serif;font-size:14px;color:#0F172A}
#eun-pf-m *{box-sizing:border-box}#eun-pf-m .bx{width:min(760px,100%);max-height:calc(100vh - 40px);overflow:auto;background:#fff;border-radius:18px;box-shadow:0 30px 70px rgba(15,23,42,.35)}#eun-pf-m .bx.wide{width:min(1100px,100%)}
#eun-pf-m .bh{padding:18px 22px 6px;font-size:18px;font-weight:700;color:#0F2A4C}#eun-pf-m .bh small{display:block;font-size:13px;color:#64748B;font-weight:400;margin-top:2px}
#eun-pf-m .bb{padding:12px 22px;display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}#eun-pf-m .bb .w{grid-column:1/-1}
#eun-pf-m label{display:flex;flex-direction:column;gap:4px;color:#475569;font-size:12.5px;font-weight:600}
#eun-pf-m input,#eun-pf-m select{border:1px solid #CBD5E1;border-radius:10px;padding:8px 10px;font:14px 'IBM Plex Sans',system-ui,sans-serif;color:#0F172A}
#eun-pf-m .bf{display:flex;justify-content:flex-end;gap:8px;padding:12px 22px 18px;flex-wrap:wrap}#eun-pf-m .bf button,#eun-pf-m .btn{border:1px solid #CBD5E1;background:#fff;color:#0F2A4C;border-radius:10px;padding:8px 14px;cursor:pointer;font-weight:600;display:inline-flex;align-items:center;gap:6px}
#eun-pf-m .pri{background:#1F63C6!important;border-color:#1F63C6!important;color:#fff!important}#eun-pf-m .pri:disabled{opacity:.45;cursor:not-allowed}
#eun-pf-m .info{grid-column:1/-1;background:#EEF4FF;border-radius:12px;padding:10px 12px;color:#1E3A8A;font-size:12.5px;line-height:1.45}
#eun-pf-m .drop{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;gap:6px;border:2px dashed #CBD5E1;border-radius:14px;padding:22px;color:#64748B;cursor:pointer;text-align:center}#eun-pf-m .drop.drag{border-color:#1F63C6;background:#EEF4FF;color:#1F63C6}#eun-pf-m .drop b{color:#0F2A4C}
#eun-pf-m .kpis{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#eun-pf-m .kpis div{border:1px solid #E2E8F0;border-radius:12px;padding:8px 12px;font-size:12px;color:#64748B}#eun-pf-m .kpis b{display:block;font-size:22px;color:#0F2A4C}
#eun-pf-m table{width:100%;border-collapse:collapse;font-size:12.5px}#eun-pf-m th{text-align:left;color:#64748B;font-size:11px;padding:6px 8px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;position:sticky;top:0}#eun-pf-m td{padding:6px 8px;border-bottom:1px solid #F1F5F9;vertical-align:top}
#eun-pf-m tr.ko td{background:#FEF3F2}#eun-pf-m tr.ok td:first-child{box-shadow:inset 3px 0 0 #12B76A}#eun-pf-m tr.ko td:first-child{box-shadow:inset 3px 0 0 #F04438}
#eun-pf-m .err{color:#B42318;font-weight:600}#eun-pf-m s{color:#94A3B8}
#eun-pf-m .tw{grid-column:1/-1;max-height:46vh;overflow:auto;border:1px solid #E2E8F0;border-radius:12px}
.eun-pf-fab{position:fixed;right:22px;bottom:84px;z-index:60;display:inline-flex!important;align-items:center;gap:8px;width:auto!important;border:0!important;border-radius:999px!important;padding:11px 16px!important;background:#0F2A4C!important;color:#fff!important;font:600 13.5px 'IBM Plex Sans',system-ui,sans-serif!important;box-shadow:0 12px 30px rgba(15,42,76,.35)!important;cursor:pointer;margin:0!important}
.eun-pf-fab:hover{background:#1F63C6!important}
@media(max-width:1000px){#eun-pf .pf-bd{grid-template-columns:1fr}#eun-pf .pf-side{display:none}#eun-pf .pf-pick input{width:200px}}`;
function ensureCss() { let s = document.getElementById('eun-pf-css'); if (!s) { s = document.createElement('style'); s.id = 'eun-pf-css'; document.head.appendChild(s); } s.textContent = CSS; }

/* ---------------- vues ---------------- */
const initials = c => ((c && c.prenom || '?')[0] + (c && c.nom || '?')[0]).toUpperCase();
function cardH(cid, b) {
  const L = recs(cid, b.k), cur = asOf(cid, b.k, st.d), v = valsAt(cid, b.k, st.d), fut = L.filter(o => o.du > st.d), chg = cur ? changed(cid, b.k, cur).map(x => x.k) : [];
  return `<div class="pf-card" aria-label="${esc(b.t)}"><div class="ch"><span class="ci" style="background:${b.c}1A;color:${b.c}">${ic(b.ic, 18)}</span><b>${esc(b.t)}</b><button type="button" class="ib" data-pf="hist" data-id="${b.k}" title="${esc(L3('Historique des occurrences', 'History', 'Historie'))}" aria-label="${esc(L3('Historique', 'History', 'Historie'))}">${ic('clock', 18)}<em>${L.length}</em></button><button type="button" class="ib" data-pf="new" data-id="${b.k}" title="${esc(L3('Nouvelle occurrence', 'New record', 'Neuer Eintrag'))}" aria-label="${esc(L3('Modifier', 'Edit', 'Bearbeiten'))}">${ic('pen', 18)}</button></div>
  <dl>${b.f.map(([k, l, ty]) => `<div><dt>${esc(l)}</dt><dd class="${chg.includes(k) && cur && cur.src !== 'initial' ? 'chg' : ''}">${ty === 'mgr' && CB(v[k]) ? `<span class="pf-mgr"><i>${esc(initials(CB(v[k])))}</i>${esc(nm(CB(v[k])))}</span>` : esc(fmtV(ty, v[k]))}</dd></div>`).join('')}</dl>
  <div class="cf">${cur ? `<span class="tag ${cur.src === 'import' ? 'imp' : cur.src === 'initial' ? 'ini' : ''}">${esc(L3('En vigueur depuis le ', 'Effective since ', 'Gültig seit ') + frD(cur.du))}</span><span>${esc(cur.ev)}</span>` : `<span>${esc(L3('Aucune donnée à cette date', 'No data at this date', 'Keine Daten'))}</span>`}${fut.length ? `<span class="tag fut">${ic('cal', 12)} ${esc(fut.length + L3(' changement(s) prévu(s) · ', ' planned · ', ' geplant · ') + frD(fut[0].du))}</span>` : ''}<button type="button" class="lk" data-pf="hist" data-id="${b.k}">${esc(L3('Voir tout', 'View all', 'Alle'))}</button></div></div>`;
}
function persoH(c) {
  const F = [[L3('Matricule', 'Employee ID', 'Personalnummer'), c.matricule], [L3('Date d’embauche', 'Hire date', 'Eintritt'), frD(c.date_embauche)], [L3('E-mail', 'Email', 'E-Mail'), c.email], [L3('Genre', 'Gender', 'Geschlecht'), c.genre], [L3('Date de naissance', 'Birth date', 'Geburtsdatum'), frD(c.date_naissance)], [L3('Niveau de formation', 'Education', 'Ausbildung'), c.niveau_formation]];
  return `<div class="pf-card"><div class="ch"><span class="ci" style="background:#E0A8001A;color:#B07D00">${ic('user', 18)}</span><b>${esc(L3('Informations personnelles', 'Personal information', 'Persönliche Daten'))}</b></div><dl style="grid-template-columns:1fr 1fr">${F.map(([l, v]) => `<div><dt>${esc(l)}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}</dl><div class="cf"><span>${esc(L3('Données non datées · modifiables depuis la fiche collaborateur', 'Non-dated data', 'Nicht datiert'))}</span></div></div>`;
}
function relH(c) {
  const m = CB(c.id_manager), rh = collabs().filter(x => x.code_service === 'RH' && (!x.statut || /actif/i.test(x.statut))).slice(0, 2);
  const row = (role, p) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #F1F5F9"><span class="pf-mgr"><i>${esc(initials(p))}</i></span><div><div style="font-weight:700">${esc(role)}</div><div style="color:#64748B;font-size:12.5px">${esc(nm(p))}${p && p.intitule_poste ? ' · ' + esc(p.intitule_poste) : ''}</div></div></div>`;
  return `<div class="pf-card"><div class="ch"><span class="ci" style="background:#0E7C861A;color:#0E7C86">${ic('org', 18)}</span><b>${esc(L3('Relations', 'Relationships', 'Beziehungen'))}</b><button type="button" class="ib" data-pf="hist" data-id="poste" title="${esc(L3('Historique du manager', 'Manager history', 'Historie'))}">${ic('clock', 18)}</button></div><dl style="gap:0">${m ? row(L3('Manager', 'Manager', 'Vorgesetzte(r)'), m) : ''}${rh.map((p, i) => row(i ? L3('RH de proximité', 'Local HR', 'HR vor Ort') : L3('Gestionnaire RH', 'HR administrator', 'HR-Sachbearbeitung'), p)).join('')}</dl></div>`;
}
function timelineAll(cid) {
  const all = []; BLOCKS().forEach(b => recs(cid, b.k).forEach(o => all.push({ b, o }))); all.sort((a, b) => b.o.du.localeCompare(a.o.du));
  return `<ul class="tl">${all.map(({ b, o }) => { const ch = changed(cid, b.k, o), F = FIELD(); return `<li class="${o.du > TODAY() ? 'fut' : o.src === 'initial' ? 'ini' : ''}"><div class="oc"><div class="t"><span class="dt">${esc(frD(o.du))}</span><span class="tag" style="background:${b.c}1A;color:${b.c}">${esc(b.t)}</span><span class="m">${esc(o.ev)}${o.mo ? ' · ' + esc(o.mo) : ''}</span>${o.du > TODAY() ? `<span class="tag fut">${esc(L3('À venir', 'Upcoming', 'Geplant'))}</span>` : ''}${o.src === 'import' ? `<span class="tag imp">${esc(L3('Import', 'Import', 'Import'))}</span>` : ''}</div><ul>${ch.map(x => `<li>${esc(F[x.k] ? F[x.k].l : x.k)} : ${x.a != null ? `<s>${esc(fmtV(F[x.k] && F[x.k].ty, x.a))}</s> → ` : ''}<b>${esc(fmtV(F[x.k] && F[x.k].ty, x.b))}</b></li>`).join('')}</ul><div class="a">${esc(o.by || '')} · ${esc(new Date(o.at).toLocaleString('fr-FR'))}</div></div></li>`; }).join('')}</ul>`;
}
function importsH() {
  const L = store() && DB().empImports || [];
  return L.length ? `<table class="pf-t"><thead><tr><th>${esc(L3('Date', 'Date', 'Datum'))}</th><th>${esc(L3('Fichier', 'File', 'Datei'))}</th><th>${esc(L3('Lignes', 'Rows', 'Zeilen'))}</th><th>${esc(L3('Occurrences créées', 'Records created', 'Einträge'))}</th><th>${esc(L3('Rejets', 'Rejected', 'Abgelehnt'))}</th><th>${esc(L3('Par', 'By', 'Von'))}</th></tr></thead><tbody>${L.map(j => `<tr><td>${esc(new Date(j.at).toLocaleString('fr-FR'))}</td><td>${esc(j.file)}</td><td>${j.rows}</td><td><b>${j.ok}</b></td><td style="color:${j.ko ? '#B42318' : '#067647'}">${j.ko}</td><td>${esc(j.by)}</td></tr>`).join('')}</tbody></table>` : `<div class="pf-empty">${esc(L3('Aucun import pour l’instant. Téléchargez le fichier de test pour essayer.', 'No import yet.', 'Noch kein Import.'))}</div>`;
}
function drawerH(cid) {
  const b = BLOCKS().find(x => x.k === st.hist); if (!b) return '';
  const T = TODAY(), cur = asOf(cid, b.k, st.d), F = FIELD();
  let L = recs(cid, b.k).slice().reverse(); if (st.hf === 'past') L = L.filter(o => o.du <= T); if (st.hf === 'fut') L = L.filter(o => o.du > T);
  return `<div class="pf-drw" role="dialog" aria-label="${esc(L3('Historique', 'History', 'Historie'))}"><div class="dh"><div style="display:flex;align-items:flex-start;gap:10px"><div style="flex:1"><div class="h2">${ic('clock', 20)} ${esc(L3('Historique', 'History', 'Historie'))}</div><p>${esc(b.t)} · ${esc(nm(CB(cid)))}</p></div><button type="button" class="btn" data-pf="closeh" aria-label="${esc(L3('Fermer', 'Close', 'Schließen'))}">${ic('x', 14)}</button></div></div>
  <div class="db"><span class="seg">${[['all', L3('Toutes', 'All', 'Alle')], ['past', L3('Passées', 'Past', 'Vergangen')], ['fut', L3('À venir', 'Upcoming', 'Geplant')]].map(([k, l]) => `<button type="button" class="${st.hf === k ? 'on' : ''}" data-pf="hf" data-id="${k}">${esc(l)}</button>`).join('')}</span><label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:#334155;cursor:pointer"><input type="checkbox" data-pf-only${st.only ? ' checked' : ''}> ${esc(L3('Changements uniquement', 'Changes only', 'Nur Änderungen'))}</label><span class="sp"></span><button type="button" class="btn pri" data-pf="new" data-id="${b.k}">${ic('plus', 14)} ${esc(L3('Créer', 'Create', 'Anlegen'))}</button></div>
  <div class="dl">${L.length ? `<ul class="tl">${L.map(o => { const ch = changed(cid, b.k, o), snap = snapAt(cid, b.k, o), show = st.only ? ch : b.f.map(f => ({ k: f[0], a: null, b: snap[f[0]], chg: ch.some(x => x.k === f[0]) })).map(x => Object.assign(x, ch.find(y => y.k === x.k) || {})); return `<li class="${o.du > T ? 'fut' : cur === o ? 'cur' : o.src === 'initial' ? 'ini' : ''}"><div class="oc"><div class="t"><span class="dt">${esc(frD(o.du))}</span><span class="m">${esc(o.ev)}${o.mo ? ' · ' + esc(o.mo) : ''}</span>${cur === o ? `<span class="tag">${esc(L3('En vigueur au ', 'Effective on ', 'Gültig am ') + frD(st.d))}</span>` : ''}${o.du > T ? `<span class="tag fut">${esc(L3('À venir', 'Upcoming', 'Geplant'))}</span>` : ''}${o.src === 'import' ? `<span class="tag imp">${esc(L3('Import', 'Import', 'Import'))}${o.file ? ' · ' + esc(o.file) : ''}</span>` : o.src === 'initial' ? `<span class="tag ini">${esc(L3('Reprise', 'Initial', 'Übernahme'))}</span>` : ''}</div><ul>${show.map(x => `<li>${esc(F[x.k].l)} : ${x.a != null && (x.chg || st.only) ? `<s>${esc(fmtV(F[x.k].ty, x.a))}</s> → ` : ''}<b style="${x.chg || st.only ? 'color:#1F63C6' : ''}">${esc(fmtV(F[x.k].ty, x.b))}</b></li>`).join('') || `<li style="color:#94A3B8">${esc(L3('Aucun changement de valeur', 'No value change', 'Keine Änderung'))}</li>`}</ul><div class="a"><span>${esc(o.by || '')} · ${esc(new Date(o.at).toLocaleDateString('fr-FR'))}</span><span class="sp" style="flex:1"></span><button type="button" data-pf="edit" data-id="${o.id}">${esc(L3('Corriger', 'Correct', 'Korrigieren'))}</button>${o.src !== 'initial' ? `<button type="button" class="dn" data-pf="del" data-id="${o.id}">${esc(st.confirm === o.id ? L3('Confirmer la suppression', 'Confirm delete', 'Löschen bestätigen') : L3('Supprimer', 'Delete', 'Löschen'))}</button>` : ''}</div></div></li>`; }).join('')}</ul>` : `<div class="pf-empty">${esc(L3('Aucune occurrence pour ce filtre.', 'No record for this filter.', 'Keine Einträge.'))}</div>`}</div></div>`;
}
function paint() {
  if (!st.open) return; if (!isRH()) { close(); return; }
  ensureCss();
  let o = document.getElementById('eun-pf'); if (!o) { o = document.createElement('div'); o.id = 'eun-pf'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', L3('Dossier collaborateur', 'Employee file', 'Mitarbeiterakte')); document.body.appendChild(o); }
  const c = CB(st.cid) || collabs()[0]; if (c) st.cid = c.id;
  const sm = o.querySelector('.pf-main'), sc = sm ? sm.scrollTop : 0, act = document.activeElement, qf = act && act.hasAttribute && act.hasAttribute('data-pf-q');
  if (c) sync(c.id);
  const Bk = BLOCKS(), cnt = k => recs(c.id, k).length, total = Bk.reduce((s, b) => s + cnt(b.k), 0);
  const res = st.q ? collabs().filter(x => (nm(x) + ' ' + (x.matricule || '') + ' ' + (x.intitule_poste || '')).toLowerCase().includes(st.q.toLowerCase())).slice(0, 12) : [];
  const secs = [['emploi', L3('Données d’emploi', 'Job data', 'Beschäftigungsdaten'), 'job', cnt('poste') + cnt('emploi')], ['remu', L3('Rémunération', 'Compensation', 'Vergütung'), 'pay', cnt('remu')], ['perso', L3('Informations personnelles', 'Personal data', 'Persönliche Daten'), 'user', ''], ['all', L3('Historique complet', 'Full history', 'Gesamthistorie'), 'clock', total], ['imp', L3('Imports de fichiers', 'File imports', 'Dateiimporte'), 'file', (DB().empImports || []).length]];
  let main = '';
  if (st.sec === 'emploi') main = `<div class="pf-h1"><div class="h1">${esc(L3('Données d’emploi', 'Job data', 'Beschäftigungsdaten'))}</div><small>${esc(L3('Valeurs en vigueur au ', 'Values as of ', 'Werte am ') + frD(st.d))}</small></div><div class="pf-grid">${cardH(c.id, Bk[0])}${cardH(c.id, Bk[1])}${relH(c)}</div>`;
  if (st.sec === 'remu') main = `<div class="pf-h1"><div class="h1">${esc(L3('Rémunération', 'Compensation', 'Vergütung'))}</div><small>${esc(L3('Valeurs en vigueur au ', 'Values as of ', 'Werte am ') + frD(st.d))}</small></div><div class="pf-grid">${cardH(c.id, Bk[2])}</div>`;
  if (st.sec === 'perso') main = `<div class="pf-h1"><div class="h1">${esc(L3('Informations personnelles', 'Personal data', 'Persönliche Daten'))}</div></div><div class="pf-grid">${persoH(c)}</div>`;
  if (st.sec === 'all') main = `<div class="pf-h1"><div class="h1">${esc(L3('Historique complet', 'Full history', 'Gesamthistorie'))}</div><small>${esc(total + L3(' occurrence(s), toutes données confondues', ' record(s)', ' Einträge'))}</small></div>${timelineAll(c.id)}`;
  if (st.sec === 'imp') main = `<div class="pf-h1"><div class="h1">${esc(L3('Imports de fichiers', 'File imports', 'Dateiimporte'))}</div><span class="sp" style="flex:1"></span><button type="button" class="btn" data-pf="test">${ic('down', 14)} ${esc(L3('Fichier de test', 'Test file', 'Testdatei'))}</button><button type="button" class="btn pri" data-pf="imp">${ic('up', 14)} ${esc(L3('Mettre à jour par fichier', 'Update from file', 'Per Datei aktualisieren'))}</button></div>${importsH()}`;
  o.innerHTML = `<div class="pf-hd">${window.__EUN_MENU ? window.__EUN_MENU.html('pf', {}) : ''}<button type="button" class="pf-logo" data-pf="home" title="${esc(L3('Retour à l’accueil', 'Home', 'Startseite'))}"><i>E</i>Eunomia</button><span class="pf-tt"><b>${esc(L3('Dossier collaborateur', 'Employee file', 'Mitarbeiterakte'))}</b><small>${esc(L3('Données datées et historique · réservé aux RH', 'Effective-dated data · HR only', 'Datierte Daten · nur HR'))}</small></span><span class="sp"></span>
  <span class="pf-pick"><input data-pf-q value="${esc(st.q)}" placeholder="${esc(L3('Rechercher un collaborateur (nom, matricule)…', 'Search employee…', 'Mitarbeiter suchen…'))}" aria-label="${esc(L3('Rechercher un collaborateur', 'Search employee', 'Suchen'))}">${res.length ? `<ul>${res.map(x => `<li><button type="button" data-pf="pick" data-id="${esc(x.id)}">${esc(nm(x))} <small>· ${esc(x.matricule || '')} · ${esc(x.intitule_poste || '')}</small></button></li>`).join('')}</ul>` : ''}</span>
  <label class="pf-asof">${ic('cal', 14)} ${esc(L3('À la date du', 'As of', 'Stichtag'))}<input type="date" data-pf-d value="${esc(st.d)}"></label>${st.d !== TODAY() ? `<button type="button" class="btn" data-pf="today">${esc(L3('Aujourd’hui', 'Today', 'Heute'))}</button>` : ''}
  <button type="button" class="btn" data-pf="test">${ic('down', 14)} ${esc(L3('Fichier de test', 'Test file', 'Testdatei'))}</button><button type="button" class="btn pri" data-pf="imp">${ic('up', 14)} ${esc(L3('Mise à jour par fichier', 'Update from file', 'Datei-Update'))}</button></div>
  <div class="pf-bd"><div class="pf-side" aria-label="${esc(L3('Sections du dossier', 'File sections', 'Abschnitte'))}"><div class="pf-id"><div class="pf-av">${esc(initials(c))}</div><div class="h2">${esc(nm(c))}</div><p>${esc(c.intitule_poste || '')}${c.matricule ? ' (' + esc(c.matricule) + ')' : ''}<br>${esc(SVN[c.code_service] || c.code_service || '')}${c.site ? ' · ' + esc(c.site) : ''}</p><div class="pf-chips"><span>${esc(c.type_contrat || '—')}</span><span>${esc(fmtV('rate', c.taux_temps_travail))}</span><span>${esc(L3('Entré le ', 'Since ', 'Seit ') + frD(c.date_embauche))}</span></div></div>
  <div class="pf-nav">${secs.map(([k, l, i, n]) => `<button type="button" class="${st.sec === k ? 'on' : ''}" data-pf="sec" data-id="${k}">${ic(i, 18)} ${esc(l)}${n !== '' ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div></div>
  <div class="pf-main">${main}${st.hist ? drawerH(c.id) : ''}</div></div>`;
  const nm2 = o.querySelector('.pf-main'); if (nm2) nm2.scrollTop = sc;
  if (qf) { const q = o.querySelector('[data-pf-q]'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  paintModal();
}

/* ---------------- fenêtres : occurrence et import ---------------- */
function inputFor(ty, k, v) {
  const opt = (L, cur, lab) => L.map(x => `<option value="${esc(x)}"${String(x) === String(cur ?? '') ? ' selected' : ''}>${esc(lab ? lab(x) : x)}</option>`).join('');
  if (ty === 'svc') return `<select data-pfv="${k}">${opt(svcs(), v, x => (SVN[x] || x) + ' (' + x + ')')}</select>`;
  if (ty === 'site') return `<input data-pfv="${k}" list="pf-sites" value="${esc(v ?? '')}"><datalist id="pf-sites">${sites().map(s => `<option value="${esc(s)}">`).join('')}</datalist>`;
  if (ty === 'mgr') return `<select data-pfv="${k}"><option value="">—</option>${collabs().filter(x => String(x.id) !== String(st.cid)).sort((a, b) => nm(a).localeCompare(nm(b))).map(x => `<option value="${esc(x.id)}"${String(x.id) === String(v ?? '') ? ' selected' : ''}>${esc(nm(x) + (x.intitule_poste ? ' · ' + x.intitule_poste : ''))}</option>`).join('')}</select>`;
  if (ty === 'ctr') return `<select data-pfv="${k}">${opt(ctrs(), v)}</select>`;
  if (ty === 'grade') return `<input data-pfv="${k}" list="pf-grades" value="${esc(v ?? '')}"><datalist id="pf-grades">${grades().map(s => `<option value="${esc(s)}">`).join('')}</datalist>`;
  if (ty === 'rate') { const n = parseFloat(String(v ?? 1).replace(',', '.')); return `<input type="number" min="10" max="100" step="5" data-pfv="${k}" value="${isNaN(n) ? 100 : Math.round(n > 1.5 ? n : n * 100)}">`; }
  if (ty === 'money') return `<input type="number" min="0" step="10" data-pfv="${k}" value="${esc(v ?? '')}">`;
  if (ty === 'date') return `<input type="date" data-pfv="${k}" value="${esc(v ?? '')}">`;
  return `<input data-pfv="${k}" value="${esc(v ?? '')}">`;
}
function paintModal() {
  let m = document.getElementById('eun-pf-m'); if (!st.modal || !st.open) { if (m) m.remove(); return; }
  if (!m) { m = document.createElement('div'); m.id = 'eun-pf-m'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.appendChild(m); }
  if (st.modal.k === 'occ') { const M = st.modal, b = BLOCKS().find(x => x.k === M.bk), evs = b.ev.concat(M.edit && !b.ev.includes(M.ev) ? [M.ev] : []);
    m.innerHTML = `<div class="bx"><div class="bh">${esc(M.edit ? L3('Corriger l’occurrence', 'Correct record', 'Eintrag korrigieren') : L3('Nouvelle occurrence', 'New record', 'Neuer Eintrag'))} · ${esc(b.t)}<small>${esc(nm(CB(st.cid)))} · ${esc(L3('les champs sont pré-remplis avec les valeurs en vigueur à la date d’effet', 'fields prefilled with values in force at the effective date', 'vorausgefüllt'))}</small></div><div class="bb">
    <label>${esc(L3('Date d’effet', 'Effective date', 'Gültig ab'))} *<input type="date" data-pfm="du" value="${esc(M.du)}"></label><label>${esc(L3('Événement', 'Event', 'Ereignis'))}<select data-pfm="ev">${evs.map(x => `<option${x === M.ev ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    <label class="w">${esc(L3('Motif', 'Reason', 'Grund'))}<select data-pfm="mo">${(MOTIFS[M.ev] || ['—']).concat(M.mo && !(MOTIFS[M.ev] || []).includes(M.mo) ? [M.mo] : []).map(x => `<option${x === M.mo ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    ${b.f.map(([k, l, ty]) => `<label${b.f.length === 1 ? ' class="w"' : ''}>${esc(l)}${inputFor(ty, k, M.v[k])}</label>`).join('')}
    ${M.du > TODAY() ? `<div class="info">${esc(L3('Date d’effet future : l’occurrence sera visible dans l’historique et appliquée à la fiche à partir du ', 'Future date: applied on ', 'Zukünftig: gilt ab ') + frD(M.du) + '.')}</div>` : M.du < TODAY() ? `<div class="info">${esc(L3('Date d’effet passée : l’historique est recalculé et la fiche reprend la dernière valeur en vigueur aujourd’hui.', 'Past date: history is recalculated.', 'Vergangenes Datum: neu berechnet.'))}</div>` : ''}</div>
    <div class="bf"><button type="button" data-pf="mclose">${esc(L3('Annuler', 'Cancel', 'Abbrechen'))}</button><button type="button" class="pri" data-pf="msave">${esc(L3('Enregistrer', 'Save', 'Speichern'))}</button></div></div>`; return; }
  if (st.modal.k === 'imp') { const I = st.imp || {};
    const rows = I.rows || [], ok = rows.filter(r => !r.err.length), ko = rows.length - ok.length, occ = ok.reduce((s, r) => s + r.occ.length, 0);
    m.innerHTML = `<div class="bx wide"><div class="bh">${esc(L3('Mise à jour des données par fichier', 'Update data from file', 'Datenaktualisierung per Datei'))}<small>${esc(L3('Chaque ligne crée une occurrence datée pour un collaborateur. Les cellules vides ne modifient rien.', 'Each row creates an effective-dated record. Empty cells change nothing.', 'Jede Zeile erzeugt einen datierten Eintrag.'))}</small></div><div class="bb">
    <div class="info">${esc(L3('Colonnes reconnues : Matricule, Date d’effet, Événement, Motif, Poste, Service, Site, Manager (matricule), Classification, Type de contrat, Taux d’activité, Fin de contrat, Salaire brut mensuel. Formats de date acceptés : AAAA-MM-JJ, JJ/MM/AAAA ou date Excel.', 'Recognised columns: Employee ID, Effective date, Event, Reason, Position, Department, Location, Manager (ID), Grade, Contract type, Activity rate, Contract end, Monthly gross salary.', 'Erkannte Spalten: Personalnummer, Gültig ab, …'))}<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" data-pf="tpl">${ic('down', 14)} ${esc(L3('Modèle vierge', 'Blank template', 'Leere Vorlage'))}</button><button type="button" class="btn" data-pf="test">${ic('down', 14)} ${esc(L3('Fichier de test pré-rempli', 'Prefilled test file', 'Testdatei'))}</button></div></div>
    <label class="drop" data-pf-drop><input type="file" data-pf-file accept=".xlsx,.csv" hidden>${ic('up', 26)}<b>${esc(I.file ? I.file : L3('Déposez votre fichier Excel ou CSV ici', 'Drop your Excel or CSV file here', 'Excel- oder CSV-Datei hier ablegen'))}</b><span>${esc(I.file ? L3('Cliquez pour choisir un autre fichier', 'Click to choose another file', 'Andere Datei wählen') : L3('ou cliquez pour parcourir', 'or click to browse', 'oder klicken'))}</span></label>
    ${I.error ? `<div class="info" style="background:#FEF3F2;color:#B42318">${esc(I.error)}</div>` : ''}
    ${rows.length ? `<div class="kpis"><div><b>${rows.length}</b>${esc(L3('ligne(s) lue(s)', 'row(s) read', 'Zeilen'))}</div><div><b style="color:#067647">${ok.length}</b>${esc(L3('ligne(s) valide(s)', 'valid row(s)', 'gültig'))}</div><div><b style="color:${ko ? '#B42318' : '#0F2A4C'}">${ko}</b>${esc(L3('ligne(s) en erreur', 'row(s) in error', 'fehlerhaft'))}</div><div><b>${occ}</b>${esc(L3('occurrence(s) à créer', 'record(s) to create', 'Einträge'))}</div></div>
    <div class="tw"><table><thead><tr><th>#</th><th>${esc(L3('Collaborateur', 'Employee', 'Mitarbeiter'))}</th><th>${esc(L3('Date d’effet', 'Effective date', 'Gültig ab'))}</th><th>${esc(L3('Événement', 'Event', 'Ereignis'))}</th><th>${esc(L3('Changements (avant → après)', 'Changes (before → after)', 'Änderungen'))}</th><th>${esc(L3('Contrôle', 'Check', 'Prüfung'))}</th></tr></thead><tbody>${rows.map(r => `<tr class="${r.err.length ? 'ko' : 'ok'}"><td>${r.n}</td><td>${r.c ? esc(nm(r.c)) + '<br><small style="color:#64748B">' + esc(r.c.matricule || '') + '</small>' : esc(r.mat || '—')}</td><td>${esc(r.du ? frD(r.du) : r.duRaw || '—')}${r.du > TODAY() ? '<br><small style="color:#8A5B00">' + esc(L3('à venir', 'upcoming', 'geplant')) + '</small>' : ''}</td><td>${esc(r.ev || '—')}${r.mo ? '<br><small style="color:#64748B">' + esc(r.mo) + '</small>' : ''}</td><td>${r.diff.map(d => `<div>${esc(d.l)} : <s>${esc(d.a)}</s> → <b>${esc(d.b)}</b></div>`).join('') || '<span style="color:#94A3B8">—</span>'}</td><td>${r.err.length ? r.err.map(e => `<div class="err">${esc(e)}</div>`).join('') : r.warn.length ? r.warn.map(e => `<div style="color:#8A5B00">${esc(e)}</div>`).join('') : '<span style="color:#067647;font-weight:700">OK</span>'}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${I.done ? `<div class="info" style="background:#E7F6EE;color:#067647">${esc(L3('Import terminé : ', 'Import done: ', 'Import fertig: ') + I.done.ok + L3(' occurrence(s) créée(s), ', ' record(s) created, ', ' Einträge, ') + I.done.ko + L3(' ligne(s) rejetée(s). Ouvrez l’horloge d’une carte pour voir l’historique.', ' row(s) rejected.', ' abgelehnt.'))}</div>` : ''}</div>
    <div class="bf">${I.done ? `<button type="button" class="pri" data-pf="impsee">${esc(L3('Voir l’historique du collaborateur', 'View employee history', 'Historie ansehen'))}</button>` : ''}<button type="button" data-pf="mclose">${esc(I.done ? L3('Fermer', 'Close', 'Schließen') : L3('Annuler', 'Cancel', 'Abbrechen'))}</button>${!I.done ? `<button type="button" class="pri" data-pf="impgo"${ok.length ? '' : ' disabled'}>${esc(L3('Importer ', 'Import ', 'Importieren ') + occ + L3(' occurrence(s)', ' record(s)', ' Einträge'))}</button>` : ''}</div></div>`; }
}
function saveOcc() {
  const M = st.modal, b = BLOCKS().find(x => x.k === M.bk), m = document.getElementById('eun-pf-m');
  const du = m.querySelector('[data-pfm="du"]').value; if (!du) return toast(L3('La date d’effet est obligatoire.', 'Effective date is required.', 'Datum erforderlich.'), 'w');
  const v = {}; b.f.forEach(([k, , ty]) => { const el = m.querySelector(`[data-pfv="${k}"]`); if (!el) return; let x = el.value; if (ty === 'rate') x = String(Math.max(0.1, Math.min(1, (+x || 100) / 100))); v[k] = x; });
  const L = recs(st.cid, b.k), ev = m.querySelector('[data-pfm="ev"]').value, mo = m.querySelector('[data-pfm="mo"]').value;
  if (!M.edit) { const base = valsAt(st.cid, b.k, du); Object.keys(v).forEach(k => { if (String(base[k] ?? '') === String(v[k] ?? '')) delete v[k]; }); if (!Object.keys(v).length) return toast(L3('Aucune valeur modifiée par rapport à celles en vigueur à cette date.', 'No value changed.', 'Keine Änderung.'), 'w'); }
  if (M.edit) { const o = L.find(x => x.id === M.edit); const prev = snapBefore(st.cid, b.k, o); Object.keys(v).forEach(k => { if (!(k in o.v) && String(prev[k] ?? '') === String(v[k] ?? '')) delete v[k]; }); Object.assign(o, { du, ev, mo, v, by: nm(me()), at: new Date().toISOString(), src: o.src === 'initial' ? 'initial' : 'saisie' }); audit('Dossier ' + nm(CB(st.cid)) + ' : occurrence corrigée (' + b.t + ', ' + du + ')'); }
  else { L.push({ id: 'o' + Date.now().toString(36), du, ev, mo, v, by: nm(me()), at: new Date().toISOString(), src: 'saisie' }); audit('Dossier ' + nm(CB(st.cid)) + ' : nouvelle occurrence (' + b.t + ', ' + du + ')'); }
  sync(st.cid); save(); st.modal = null; st.hist = b.k; toast(L3('Occurrence enregistrée.', 'Record saved.', 'Gespeichert.')); paint(); try { E().render(); } catch (e) {}
}

/* ---------------- fichiers ---------------- */
const COLS = () => [['mat', L3('Matricule', 'Employee ID', 'Personalnummer'), /^(matricule|employee id|personalnummer|id collaborateur|matr)/i], ['du', L3('Date d’effet', 'Effective date', 'Gültig ab'), /^(date d.?effet|effective date|gültig ab|date)/i], ['ev', L3('Événement', 'Event', 'Ereignis'), /^(événement|evenement|event|ereignis)/i], ['mo', L3('Motif', 'Reason', 'Grund'), /^(motif|reason|grund)/i], ['intitule_poste', L3('Poste', 'Position', 'Stelle'), /^(poste|position|stelle|intitul)/i], ['code_service', L3('Service', 'Department', 'Abteilung'), /^(service|département|departement|department|abteilung)/i], ['site', L3('Site', 'Location', 'Standort'), /^(site|location|standort|établissement)/i], ['id_manager', L3('Manager (matricule)', 'Manager (ID)', 'Vorgesetzte(r)'), /^(manager|responsable|vorgesetzt)/i], ['niveau_classification', L3('Classification', 'Grade', 'Einstufung'), /^(classification|grade|einstufung|niveau)/i], ['type_contrat', L3('Type de contrat', 'Contract type', 'Vertragsart'), /^(type de contrat|contrat|contract|vertrag)/i], ['taux_temps_travail', L3('Taux d’activité', 'Activity rate', 'Beschäftigungsgrad'), /^(taux|activity|temps|beschäft)/i], ['date_fin_contrat', L3('Fin de contrat', 'Contract end', 'Vertragsende'), /^(fin de contrat|date de fin|contract end|vertragsende)/i], ['salaire_brut_mensuel', L3('Salaire brut mensuel', 'Monthly gross salary', 'Bruttomonatsgehalt'), /^(salaire|salary|gehalt|rémun|remun)/i]];
const parseDate = v => { if (v == null || v === '') return ''; const s = String(v).trim(); const ok = (y, mo, d) => { const x = new Date(Date.UTC(+y, +mo - 1, +d)); return x.getUTCFullYear() === +y && x.getUTCMonth() === +mo - 1 && x.getUTCDate() === +d; }; let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return ok(m[1], m[2], m[3]) ? m[0] : null; m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/); if (m) return ok(m[3], m[2], m[1]) ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null; if (/^\d{4,6}(\.\d+)?$/.test(s)) { const n = +s; if (n > 20000 && n < 80000) return iso(new Date(Math.round((n - 25569) * 864e5) + 12 * 36e5)); } return null; };
function analyse(sheets, file) {
  const sh = sheets.find(s => s.rows.length > 1 && s.rows[0].some(h => /matricule|employee id|personalnummer/i.test(String(h)))) || sheets.find(s => s.rows.length > 1);
  if (!sh) return { file, error: L3('Le fichier doit contenir une ligne d’en-têtes et au moins une ligne de données. Utilisez le fichier de test ou le modèle.', 'The file needs a header row and at least one data row.', 'Kopfzeile und mindestens eine Datenzeile nötig.'), rows: [] };
  const head = sh.rows[0].map(h => String(h).trim()), map = {}; COLS().forEach(([k, , re]) => { const i = head.findIndex(h => re.test(h)); if (i >= 0 && !Object.values(map).includes(i)) map[k] = i; });
  if (map.mat == null || map.du == null) return { file, error: L3('Colonnes obligatoires introuvables : « Matricule » et « Date d’effet ». En-têtes lus : ', 'Required columns missing: Employee ID and Effective date. Headers read: ', 'Pflichtspalten fehlen. Gelesen: ') + head.join(', '), rows: [] };
  const F = FIELD(), Bk = BLOCKS(), svcSet = svcs(), ctrSet = ctrs().map(x => x.toLowerCase());
  const rows = sh.rows.slice(1).map((r, i) => { const g = k => map[k] != null ? String(r[map[k]] ?? '').trim() : '';
    const out = { n: i + 2, mat: g('mat'), duRaw: g('du'), ev: g('ev'), mo: g('mo'), err: [], warn: [], diff: [], occ: [] };
    out.c = collabs().find(c => String(c.matricule || '').toLowerCase() === out.mat.toLowerCase() || String(c.id) === out.mat);
    if (!out.mat) out.err.push(L3('Matricule manquant', 'Missing employee ID', 'Personalnummer fehlt')); else if (!out.c) out.err.push(L3('Matricule inconnu dans le SIRH', 'Unknown employee ID', 'Unbekannte Personalnummer'));
    out.du = parseDate(out.duRaw); if (!out.du) { out.err.push(L3('Date d’effet invalide', 'Invalid effective date', 'Ungültiges Datum')); out.du = ''; }
    const vals = {};
    Object.keys(F).forEach(k => { let v = g(k); if (!v) return; const ty = F[k].ty;
      if (ty === 'svc') { const code = svcSet.find(s => s.toLowerCase() === v.toLowerCase()) || Object.keys(SVN).find(s => SVN[s].toLowerCase() === v.toLowerCase()); if (!code) { out.err.push(L3('Service inconnu : ', 'Unknown department: ', 'Unbekannte Abteilung: ') + v); return; } v = code; }
      if (ty === 'mgr') { const mg = collabs().find(c => String(c.matricule || '').toLowerCase() === v.toLowerCase() || String(c.id) === v || nm(c).toLowerCase() === v.toLowerCase()); if (!mg) { out.err.push(L3('Manager introuvable : ', 'Manager not found: ', 'Vorgesetzte(r) unbekannt: ') + v); return; } if (out.c && String(mg.id) === String(out.c.id)) { out.err.push(L3('Un collaborateur ne peut pas être son propre manager', 'Employee cannot be own manager', 'Nicht sich selbst')); return; } v = String(mg.id); }
      if (ty === 'ctr' && !ctrSet.includes(v.toLowerCase())) out.warn.push(L3('Type de contrat nouveau : ', 'New contract type: ', 'Neue Vertragsart: ') + v);
      if (ty === 'rate') { let n = parseFloat(v.replace('%', '').replace(',', '.')); if (isNaN(n) || n <= 0 || n > 100) { out.err.push(L3('Taux d’activité invalide : ', 'Invalid activity rate: ', 'Ungültig: ') + v); return; } v = String(n > 1.5 ? n / 100 : n); }
      if (ty === 'money') { const n = parseFloat(v.replace(/[\s€]/g, '').replace(',', '.')); if (isNaN(n) || n < 0) { out.err.push(L3('Salaire invalide : ', 'Invalid salary: ', 'Ungültiges Gehalt: ') + v); return; } v = String(Math.round(n * 100) / 100); }
      if (ty === 'date') { const d = parseDate(v); if (!d) { out.err.push(L3('Date invalide : ', 'Invalid date: ', 'Ungültiges Datum: ') + v); return; } v = d; }
      vals[k] = v; });
    if (!Object.keys(vals).length) out.err.push(L3('Aucune donnée à modifier sur la ligne', 'No data to change on the row', 'Keine Änderung'));
    if (out.c && out.du && !out.err.length) Bk.forEach(b => { const part = {}; b.f.forEach(f => { if (vals[f[0]] !== undefined) part[f[0]] = vals[f[0]]; }); if (!Object.keys(part).length) return; const before = valsAt(out.c.id, b.k, out.du); Object.keys(part).forEach(k => { if (String(before[k] ?? '') !== String(part[k])) out.diff.push({ l: F[k].l, a: fmtV(F[k].ty, before[k]), b: fmtV(F[k].ty, part[k]) }); }); out.occ.push({ bk: b.k, v: part }); if (recs(out.c.id, b.k).some(o => o.du === out.du)) out.warn.push(L3('Une occurrence existe déjà à cette date (', 'A record already exists on this date (', 'Eintrag existiert (') + b.t + L3(') : une nouvelle occurrence sera ajoutée', '): a new one will be added', ')')); });
    if (!out.err.length && !out.diff.length) out.warn.push(L3('Valeurs identiques à celles en vigueur : occurrence créée sans changement', 'Same values as current', 'Gleiche Werte'));
    if (!out.ev) out.ev = vals.salaire_brut_mensuel && Object.keys(vals).length === 1 ? 'Augmentation individuelle' : vals.code_service || vals.site ? 'Mutation' : vals.intitule_poste ? 'Changement de poste' : vals.id_manager ? 'Changement de manager' : vals.type_contrat ? 'Changement de contrat' : vals.taux_temps_travail ? 'Changement de temps de travail' : 'Correction';
    return out; });
  return { file, rows };
}
function applyImport() {
  const I = st.imp; if (!I || !I.rows) return; let ok = 0, ko = 0; const at = new Date().toISOString(), touched = new Set();
  I.rows.forEach(r => { if (r.err.length) { ko++; return; } r.occ.forEach(o => { recs(r.c.id, o.bk).push({ id: 'o' + Math.random().toString(36).slice(2, 9), du: r.du, ev: r.ev, mo: r.mo || (MOTIFS[r.ev] || [''])[0], v: o.v, by: nm(me()), at, src: 'import', file: I.file }); ok++; }); touched.add(r.c.id); });
  touched.forEach(id => sync(id));
  DB().empImports.unshift({ at, file: I.file, rows: I.rows.length, ok, ko, by: nm(me()) }); audit('Mise à jour par fichier « ' + I.file + ' » : ' + ok + ' occurrence(s) créée(s), ' + ko + ' ligne(s) rejetée(s)');
  save(); I.done = { ok, ko, cid: [...touched][0] }; toast(L3('Import terminé : ', 'Import done: ', 'Import fertig: ') + ok + L3(' occurrence(s) créée(s).', ' record(s) created.', ' Einträge.')); paintModal(); try { E().render(); } catch (e) {}
}
// petit lecteur/écrivain Excel (repris du module Tickets SIRH)
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const enc = s => new TextEncoder().encode(s);
function zipStore(files) { // archive ZIP sans compression (format accepté par Excel)
  const parts = [], cd = []; let off = 0;
  files.forEach(f => { const name = enc(f.name), data = typeof f.data === 'string' ? enc(f.data) : f.data, crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(8, 0, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
    parts.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
    cd.push(new Uint8Array(ch.buffer), name); off += 30 + name.length + data.length; });
  const cdSize = cd.reduce((s, x) => s + x.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  return new Blob(parts.concat(cd, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colL = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
function xlsxBlob(sheets) { // sheets : [{ name, rows: [[...]], widths: [...], head: true, fill: {r:{c:'FFRRGGBB'}} }]
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F2A4C"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDECEA"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7F6EE"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF4D6"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFD8E3F0"/></left><right style="thin"><color rgb="FFD8E3F0"/></right><top style="thin"><color rgb="FFD8E3F0"/></top><bottom style="thin"><color rgb="FFD8E3F0"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6"><xf/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/><xf borderId="1" applyBorder="1"/><xf fillId="3" borderId="1" applyFill="1" applyBorder="1"/><xf fillId="4" borderId="1" applyFill="1" applyBorder="1"/><xf fontId="2" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/></cellXfs></styleSheet>`;
  const sheetXml = sh => { const rows = sh.rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => { const ref = colL(ci) + (ri + 1), s = sh.head !== false && ri === 0 ? 1 : (sh.style && sh.style[ri] && sh.style[ri][ci]) || (sh.rowStyle && sh.rowStyle[ri]) || 2; if (v === null || v === undefined || v === '') return `<c r="${ref}" s="${s}"/>`; if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}" s="${s}"><v>${v}</v></c>`; return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`; }).join('')}</row>`).join('');
    const cols = (sh.widths || (sh.rows[0] || []).map(() => 22)).map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${sh.head !== false ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ''}</sheetView></sheetViews><cols>${cols}</cols><sheetData>${rows}</sheetData>${sh.head !== false && sh.rows.length ? `<autoFilter ref="A1:${colL((sh.rows[0] || []).length - 1)}${sh.rows.length}"/>` : ''}</worksheet>`; };
  const files = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xe(String(s.name).slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: styles }
  ].concat(sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s) })));
  return zipStore(files);
}
async function inflateRaw(u8) {
  if (typeof DecompressionStream === 'undefined') throw new Error('nozip');
  const ds = new DecompressionStream('deflate-raw'); const out = new Response(new Blob([u8]).stream().pipeThrough(ds)); return new Uint8Array(await out.arrayBuffer());
}
async function unzip(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf); let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
  for (let i = 0; i < n; i++) { const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true); const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); const lnl = dv.getUint16(lo + 26, true), lxl = dv.getUint16(lo + 28, true), st = lo + 30 + lnl + lxl, raw = u8.subarray(st, st + csz); out[name] = meth === 0 ? raw : meth === 8 ? await inflateRaw(raw) : null; p += 46 + nl + xl + cl; }
  return out;
}
const dec = u => new TextDecoder().decode(u);
async function readWorkbook(file) { // renvoie [{ name, rows }]
  const buf = await file.arrayBuffer(), name = file.name || '';
  if (/\.csv$/i.test(name) || /text\/csv/.test(file.type)) { let t = dec(new Uint8Array(buf)).replace(/^﻿/, ''); const sep = (t.split('\n')[0].match(/;/g) || []).length >= (t.split('\n')[0].match(/,/g) || []).length ? ';' : ','; const rows = []; let row = [], cur = '', q = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === sep) { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch; } if (cur || row.length) { row.push(cur); rows.push(row); } return [{ name: 'CSV', rows: rows.filter(r => r.some(x => String(x).trim())) }]; }
  const z = await unzip(buf); if (!z['xl/workbook.xml']) throw new Error('xlsx');
  const P = s => new DOMParser().parseFromString(s, 'application/xml');
  const ss = z['xl/sharedStrings.xml'] ? [...P(dec(z['xl/sharedStrings.xml'])).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const wb = P(dec(z['xl/workbook.xml'])), rels = z['xl/_rels/workbook.xml.rels'] ? P(dec(z['xl/_rels/workbook.xml.rels'])) : null;
  const relMap = {}; if (rels) [...rels.getElementsByTagName('Relationship')].forEach(r => { relMap[r.getAttribute('Id')] = r.getAttribute('Target'); });
  return [...wb.getElementsByTagName('sheet')].map((s, i) => {
    const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'); let tgt = relMap[rid] || `worksheets/sheet${i + 1}.xml`; tgt = tgt.replace(/^\/?xl\//, ''); const x = z['xl/' + tgt]; if (!x) return { name: s.getAttribute('name'), rows: [] };
    const doc = P(dec(x)), rows = [];
    [...doc.getElementsByTagName('row')].forEach(r => { const ri = (+r.getAttribute('r') || rows.length + 1) - 1, row = []; [...r.getElementsByTagName('c')].forEach(c => { const ref = c.getAttribute('r') || '', col = ref.replace(/\d+/g, '').split('').reduce((s2, ch) => s2 * 26 + ch.charCodeAt(0) - 64, 0) - 1, tp = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]; let val = ''; if (tp === 's') val = ss[+v.textContent] ?? ''; else if (tp === 'inlineStr') val = [...c.getElementsByTagName('t')].map(t => t.textContent).join(''); else if (v) val = v.textContent; row[col >= 0 ? col : row.length] = val; }); rows[ri] = Array.from(row, x => x ?? ''); });
    return { name: s.getAttribute('name'), rows: Array.from(rows, r => r || []).filter(r => r.some(x => String(x).trim())) };
  });
}

function headRow() { return COLS().map(c => c[1]); }
function tplFile(test) {
  const H = headRow(), c = CB(st.cid) || collabs().find(x => x.matricule) || collabs()[0], mats = collabs().filter(x => x.matricule && String(x.id) !== String(c.id));
  const add = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return iso(x); }, first = d => d.slice(0, 8) + '01';
  const other = mats.find(x => x.code_service !== c.code_service) || mats[0] || c, mgr2 = collabs().find(x => x.profil_acces === 'MANAGER' && String(x.id) !== String(c.id) && String(x.id) !== String(c.id_manager)) || mats[1] || other;
  const sal = parseFloat(String(c.salaire_brut_mensuel || 2500).replace(',', '.')) || 2500, row = o => H.map((_, i) => o[COLS()[i][0]] ?? '');
  const rows = test ? [
    row({ mat: c.matricule || c.id, du: first(add(TODAY(), -40)), ev: 'Changement de poste', mo: 'Évolution interne', intitule_poste: (c.intitule_poste || 'Chargé(e)') + ' senior', niveau_classification: c.niveau_classification || '' }),
    row({ mat: c.matricule || c.id, du: TODAY(), ev: 'Changement de manager', mo: 'Réorganisation d’équipe', id_manager: mgr2.matricule || mgr2.id }),
    row({ mat: c.matricule || c.id, du: first(add(TODAY(), 40)), ev: 'Mutation', mo: 'Mobilité géographique', code_service: other.code_service || c.code_service, site: other.site || c.site }),
    row({ mat: c.matricule || c.id, du: first(add(TODAY(), -10)), ev: 'Augmentation individuelle', mo: 'Revue annuelle', salaire_brut_mensuel: Math.round(sal * 1.04) }),
    row({ mat: 'X99999', du: TODAY(), ev: 'Correction', site: 'Lyon' }),
    row({ mat: c.matricule || c.id, du: '31/02/2026', ev: 'Correction', taux_temps_travail: '80' })
  ] : [row({ mat: 'M00001', du: TODAY(), ev: 'Changement de poste', mo: 'Évolution interne', intitule_poste: 'Exemple : Chargé(e) de missions SIRH' })];
  const ref = [[L3('Liste', 'List', 'Liste'), L3('Valeurs acceptées', 'Accepted values', 'Werte')]].concat(svcs().map(s => ['Service', s + ' (' + (SVN[s] || s) + ')']), ctrs().map(s => ['Type de contrat', s]), BLOCKS().flatMap(b => b.ev.map(e => ['Événement', e])), sites().map(s => ['Site', s]));
  const help = [[L3('Mode d’emploi', 'How to use', 'Anleitung')], ['1. Une ligne = une occurrence datée pour un collaborateur, identifié par son matricule.'], ['2. Date d’effet au format AAAA-MM-JJ ou JJ/MM/AAAA. Une date future crée un changement prévu, appliqué à la fiche le jour venu.'], ['3. Ne remplissez que les colonnes à modifier : les cellules vides gardent la valeur en vigueur.'], ['4. Manager : matricule du manager. Taux d’activité : 80 ou 0,8. Salaire : montant brut mensuel.'], ['5. Dans Eunomia : Dossier collaborateur > Mise à jour par fichier > déposez ce fichier, vérifiez le contrôle puis importez.'], test ? ['Fichier de test : 4 lignes valides pour ' + nm(c) + ' (poste passé, manager aujourd’hui, mutation future, salaire) et 2 lignes volontairement en erreur (matricule inconnu, date invalide).'] : ['']];
  const blob = xlsxBlob([{ name: L3('Occurrences', 'Records', 'Einträge'), rows: [H].concat(rows), widths: H.map((h, i) => i < 4 ? 20 : 24) }, { name: L3('Mode d’emploi', 'How to use', 'Anleitung'), rows: help, widths: [120], head: true }, { name: L3('Référentiels', 'Reference lists', 'Referenzen'), rows: ref, widths: [22, 40] }]);
  const fn = test ? 'Eunomia_fichier_de_test_mise_a_jour_' + String(nm(c)).replace(/\s+/g, '_') + '.xlsx' : 'Eunomia_modele_mise_a_jour_donnees.xlsx';
  if (window.__EUN_SAVE) window.__EUN_SAVE(fn, blob); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fn; a.click(); }
}
async function readFile(f) { st.imp = { file: f.name, rows: [] }; paintModal(); try { const sh = await readWorkbook(f); st.imp = analyse(sh, f.name); } catch (e) { st.imp = { file: f.name, rows: [], error: L3('Fichier illisible : enregistrez-le au format .xlsx ou .csv.', 'Unreadable file: save as .xlsx or .csv.', 'Datei nicht lesbar.') }; } paintModal(); }

/* ---------------- événements ---------------- */
function open(cid) { if (!isRH()) { toast(L3('Le dossier collaborateur est réservé aux RH.', 'The employee file is restricted to HR.', 'Nur für HR.'), 'w'); return; } st.open = true; st.cid = cid || st.cid || ficheId(); st.hist = null; ['__OC_API', '__DK_API', '__BI_API', '__ALM_API'].forEach(k => { try { window[k] && window[k].close(); } catch (e) {} }); paint(); }
function close() { st.open = false; st.modal = null; const o = document.getElementById('eun-pf'); if (o) o.remove(); paintModal(); }
const ficheId = () => { try { const s = S(); return s.id || s.cid || s.fid || (s.f && s.f.id) || (s.user && s.user.id); } catch (e) { return null; } };
document.addEventListener('click', ev => {
  const fab = ev.target.closest('.eun-pf-fab'); if (fab) { open(ficheId()); return; }
  const nav = ev.target.closest('[data-eun-pf]'); if (nav) { ev.preventDefault(); open(); return; }
  const b = ev.target.closest('#eun-pf [data-pf], #eun-pf-m [data-pf]'); if (!b) { if (st.open && !ev.target.closest('.pf-pick') && st.q) { st.q = ''; paint(); } return; }
  const a = b.getAttribute('data-pf'), id = b.getAttribute('data-id');
  switch (a) {
    case 'home': close(); try { E().go('accueil'); } catch (e) {} break;
    case 'pick': st.cid = id; st.q = ''; st.hist = null; paint(); break;
    case 'sec': st.sec = id; st.hist = null; paint(); break;
    case 'today': st.d = TODAY(); paint(); break;
    case 'hist': st.hist = id; st.confirm = null; paint(); break;
    case 'closeh': st.hist = null; paint(); break;
    case 'hf': st.hf = id; paint(); break;
    case 'new': { const d = st.d > TODAY() ? st.d : TODAY(), b2 = BLOCKS().find(x => x.k === id); st.modal = { k: 'occ', bk: id, du: d, ev: b2.ev[0], mo: (MOTIFS[b2.ev[0]] || [''])[0], v: valsAt(st.cid, id, d) }; paintModal(); break; }
    case 'edit': { const b2 = BLOCKS().find(x => x.k === st.hist), o = recs(st.cid, st.hist).find(x => x.id === id); if (!o) break; st.modal = { k: 'occ', bk: st.hist, edit: o.id, du: o.du, ev: o.ev, mo: o.mo, v: snapAt(st.cid, st.hist, o) }; paintModal(); break; }
    case 'del': { if (st.confirm !== id) { st.confirm = id; paint(); break; } const L = recs(st.cid, st.hist), i = L.findIndex(x => x.id === id); if (i >= 0) { const o = L.splice(i, 1)[0]; audit('Dossier ' + nm(CB(st.cid)) + ' : occurrence supprimée (' + o.du + ', ' + o.ev + ')'); } st.confirm = null; sync(st.cid); save(); toast(L3('Occurrence supprimée, historique recalculé.', 'Record deleted.', 'Gelöscht.')); paint(); try { E().render(); } catch (e) {} break; }
    case 'mclose': st.modal = null; st.imp = null; paintModal(); paint(); break;
    case 'msave': saveOcc(); break;
    case 'imp': st.imp = null; st.modal = { k: 'imp' }; paintModal(); break;
    case 'tpl': tplFile(false); break;
    case 'test': tplFile(true); break;
    case 'impgo': applyImport(); break;
    case 'impsee': { const cid = st.imp && st.imp.done && st.imp.done.cid; st.modal = null; st.imp = null; if (cid) st.cid = cid; st.sec = 'all'; paintModal(); paint(); break; }
  }
});
document.addEventListener('input', ev => { if (ev.target.matches('#eun-pf [data-pf-q]')) { st.q = ev.target.value; paint(); } });
document.addEventListener('change', ev => {
  if (ev.target.matches('#eun-pf [data-pf-d]')) { st.d = ev.target.value || TODAY(); paint(); }
  if (ev.target.matches('#eun-pf [data-pf-only]')) { st.only = ev.target.checked; paint(); }
  if (ev.target.matches('#eun-pf-m [data-pfm="ev"]')) { st.modal.ev = ev.target.value; st.modal.mo = (MOTIFS[st.modal.ev] || [''])[0]; collect(); paintModal(); }
  if (ev.target.matches('#eun-pf-m [data-pfm="du"]')) { st.modal.du = ev.target.value; if (!st.modal.edit) { collect(); } paintModal(); }
  if (ev.target.matches('#eun-pf-m [data-pf-file]') && ev.target.files[0]) readFile(ev.target.files[0]);
});
const collect = () => { const m = document.getElementById('eun-pf-m'); if (!m || !st.modal || st.modal.k !== 'occ') return; m.querySelectorAll('[data-pfv]').forEach(el => { const k = el.getAttribute('data-pfv'), f = FIELD()[k]; st.modal.v[k] = f && f.ty === 'rate' ? String((+el.value || 100) / 100) : el.value; }); const mo = m.querySelector('[data-pfm="mo"]'); if (mo && MOTIFS[st.modal.ev] && MOTIFS[st.modal.ev].includes(mo.value)) st.modal.mo = mo.value; };
['dragover', 'dragleave', 'drop'].forEach(t => document.addEventListener(t, ev => { const z = ev.target.closest && ev.target.closest('#eun-pf-m [data-pf-drop]'); if (!z) return; ev.preventDefault(); z.classList.toggle('drag', t === 'dragover'); if (t === 'drop' && ev.dataTransfer.files[0]) readFile(ev.dataTransfer.files[0]); }));
document.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || !st.open) return; if (st.modal) { st.modal = null; paintModal(); } else if (st.hist) { st.hist = null; paint(); } });
// bouton flottant sur la fiche collaborateur (RH uniquement) et application quotidienne des changements datés
function fab() { let f = document.querySelector('.eun-pf-fab'); const want = (() => { try { return isRH() && S().view === 'fiche' && !st.open; } catch (e) { return false; } })(); if (!want) { if (f) f.remove(); return; } if (!f) { f = document.createElement('button'); f.type = 'button'; f.className = 'eun-pf-fab'; f.innerHTML = ic('clock', 17) + ' ' + esc(L3('Dossier et historique', 'File and history', 'Akte und Historie')); f.title = L3('Ouvrir le dossier daté de ce collaborateur (RH)', 'Open the dated employee file (HR)', 'Akte öffnen'); document.body.appendChild(f); ensureCss(); } }
let ft = 0; const sched = () => { if (ft) return; ft = setTimeout(() => { ft = 0; fab(); }, 150); };
document.addEventListener('eun:render', sched); new MutationObserver(sched).observe(document.documentElement, { childList: true, subtree: true });
setTimeout(() => { try { const s = DB() && DB().empRec; if (s) { Object.keys(s).forEach(sync); save(); } } catch (e) {} }, 1500);
window.__PF_API = { open, close, canSee: isRH, html: () => '' };
const reg = () => { if (window.__EUN_MENU && window.__EUN_MENU.onRepaint) window.__EUN_MENU.onRepaint('pf', paint); else setTimeout(reg, 300); }; reg();
})();
