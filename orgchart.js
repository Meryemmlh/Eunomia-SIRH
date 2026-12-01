/* =====================================================================
   Eunomia HR · Organigramme
   Organigramme des personnes, organigramme des postes, structure de
   l'entreprise, annuaire et ressources. Lecture des données du SIRH via le
   pont window.__EUN ; les postes créés ici sont stockés dans DB.orgPos.
   Aucune fonction existante de l'application n'est modifiée.
   ===================================================================== */
(function () {
'use strict';
if (window.__OC_LOADED) return; window.__OC_LOADED = true;

/* ---------------- langue ---------------- */
const LG = () => { const l = (document.documentElement.lang || 'fr').slice(0, 2); return ['fr', 'en', 'de'].includes(l) ? l : 'fr'; };
const L3 = (fr, en, de) => ({ fr, en, de })[LG()];
const LOC = () => ({ fr: 'fr-FR', en: 'en-GB', de: 'de-DE' })[LG()];
const FTE = () => L3('ETP', 'FTE', 'VZÄ');

/* ---------------- accès à l'application ---------------- */
const E = () => window.__EUN;
const S = () => { try { return E().S; } catch (e) { return null; } };
const DB = () => E().DB;
const user = () => { const s = S(); return s ? s.user : null; };
const isRH = () => { const u = user(); return !!u && u.profil_acces === 'RH_ADMIN'; };
/* collaborateur : organigramme en consultation seule, sans accès aux fiches ni aux postes des collègues */
const isCol = () => { const u = user(); return !!u && u.profil_acces === 'COLLABORATEUR'; };
/* manager : périmètre limité à son propre poste et à toute sa ligne hiérarchique */
const isMgrOnly = () => { const u = user(); return !!u && u.profil_acces === 'MANAGER'; };
function scopeSet(M) { if (!isMgrOnly()) return null; const u = user(), S = new Set(); const me = [...M.nodes.values()].find(n => !n.root && n.holder && n.holder.id == u.id); if (!me) return S; const add = id => { if (S.has(id)) return; S.add(id); const n = M.nodes.get(id); if (n) n.kids.forEach(add); }; add(me.id); S.me = me.id; return S; }
const inScope = (M, id) => { const S = scopeSet(M); return !S || S.has(id); };
const isMe = n => { const u = user(); return !!(u && n && n.holder && n.holder.id == u.id); };
const collabs = () => { try { return DB().collabs || []; } catch (e) { return []; } };
const C = id => collabs().find(c => c.id == id);
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: nm(user()), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };

/* ---------------- utilitaires ---------------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const p2 = n => String(n).padStart(2, '0');
const TODAY = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const fmtD = s => s ? new Date(s + 'T12:00:00').toLocaleDateString(LOC()) : '—';
const num = (n, d = 1) => Number(n || 0).toLocaleString(LOC(), { maximumFractionDigits: d });
const nm = c => c ? ((c.prenom || '') + ' ' + (c.nom || '')).trim() : '—';
const poste = c => String((c && (c.intitule_poste || c.poste || c.fonction)) || '—');
const mgrId = c => c ? (c.id_manager ?? c.managerId ?? c.manager ?? '') : '';
const fteOf = c => { const v = parseFloat(String(c && (c.taux_temps_travail ?? c.taux ?? 1)).replace(',', '.')); return isNaN(v) ? 1 : (v > 1.5 ? v / 100 : v); };
const SVC = { RH: ['Ressources humaines', 'Human resources', 'Personalwesen'], IT: ['Informatique', 'IT', 'IT'], COMPTA: ['Comptabilité et finance', 'Accounting & finance', 'Rechnungswesen & Finanzen'], VENTES: ['Ventes', 'Sales', 'Vertrieb'], LOG: ['Logistique', 'Logistics', 'Logistik'], DG: ['Direction générale', 'General management', 'Geschäftsleitung'], MKT: ['Marketing', 'Marketing', 'Marketing'], JUR: ['Juridique', 'Legal', 'Recht'], ACHAT: ['Achats', 'Purchasing', 'Einkauf'] };
const svcName = k => { const v = SVC[k]; return v ? v[['fr', 'en', 'de'].indexOf(LG())] : (k || '—'); };
const company = () => { try { const d = DB(); return (d.entreprise && (d.entreprise.nom || d.entreprise.name)) || (d.company && (d.company.nom || d.company.name)) || 'Eunomia Group'; } catch (e) { return 'Eunomia Group'; } };
const hue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
const initials = c => ((c.prenom || ' ')[0] + (c.nom || ' ')[0]).toUpperCase();
const avatar = (c, big) => c ? `<span class="oc-av${big ? ' big' : ''}" style="background:hsl(${hue(nm(c))} 45% 88%);color:hsl(${hue(nm(c))} 45% 28%)">${esc(initials(c))}</span>` : `<span class="oc-av vac${big ? ' big' : ''}" aria-hidden="true">?</span>`;

/* ---------------- état ---------------- */
const st = {
  open: false, tab: 'pos', by: 'people', q: '', asOf: TODAY(), zoom: 0.8, focus: 'ROOT', exp: new Set(['ROOT']), sel: null, hl: null,
  show: { code: true, svc: true, site: true, classif: false, contrat: false, fte: true, holder: true, below: true },
  menu: null, modal: null, dirQ: '', dirSvc: '*', dirSite: '*', sug: [], pop: null, cm: null, qact: false, qsec: { key: true }, det: null, mg: null
};

/* ---------------- modèle : personnes et postes à la date choisie ----------------
   Chaque collaborateur actif occupe un poste (« P » + id) tant qu'il n'a pas été
   rattaché à un autre poste ; les postes créés ici sont « N » + id. Les attributs
   d'un poste sont calculés puis modifiés par des enregistrements datés
   (DB.orgPosHist), comme dans un SIRH « effective dated ». */
function activeAt(c, d) {
  const emb = c.date_embauche || '', out = c.date_sortie || c.date_fin_contrat || '';
  if (emb && emb > d) return false;
  if (out && out < d) return false;
  if (!emb && c.statut && norm(c.statut) !== 'actif') return false;
  return true;
}
const orgPos = () => { const d = DB(); d.orgPos = d.orgPos || []; return d.orgPos; };
const hist = () => { const d = DB(); d.orgPosHist = d.orgPosHist || {}; return d.orgPosHist; };
const assignLog = () => { const d = DB(); d.orgAssign = d.orgAssign || []; // migration des postes pourvus en v1
  if (!d.orgAssignMig) { orgPos().forEach(p => { if (p.holderId) d.orgAssign.push({ collabId: +p.holderId, node: 'N' + p.id, du: p.du || TODAY(), by: p.by || '', at: p.at || '' }); }); d.orgAssignMig = true; }
  return d.orgAssign; };
function assignAt(d) { // collaborateur → poste à la date d
  const m = new Map(); assignLog().filter(a => a.du <= d).sort((a, b) => a.du < b.du ? -1 : a.du > b.du ? 1 : String(a.at).localeCompare(String(b.at))).forEach(a => { if (a.node) m.set(String(a.collabId), a.node); else m.delete(String(a.collabId)); });
  return m;
}
/* référentiels déduits du département (fictifs, cohérents avec un SIRH groupe) */
const ORG = {
  RH: { o1: 'Ressources humaines et RSE (EUN-08)', o2: 'Développement RH et SIRH (EUN-0808)', o3: 'Digital et données RH (EUN-08080)', fam: 'Ressources humaines (RH)', sub: 'Administration et SIRH (RH-003)', spec: 'Pilotage des processus RH (RH-003-003)', metier: 'RH / RSE (RHS)', insee: '372c' },
  IT: { o1: 'Systèmes d’information (EUN-05)', o2: 'Infrastructures et sécurité (EUN-0502)', o3: 'Études et développements (EUN-05021)', fam: 'Systèmes d’information (SI)', sub: 'Développement et data (SI-002)', spec: 'Ingénierie logicielle (SI-002-001)', metier: 'Informatique (INF)', insee: '388a' },
  COMPTA: { o1: 'Finance (EUN-03)', o2: 'Comptabilité et contrôle (EUN-0301)', o3: 'Comptabilité générale (EUN-03011)', fam: 'Finance (FIN)', sub: 'Comptabilité et contrôle de gestion (FIN-001)', spec: 'Contrôle de gestion (FIN-001-002)', metier: 'Finance (FIN)', insee: '372a' },
  VENTES: { o1: 'Commercial (EUN-02)', o2: 'Ventes France (EUN-0201)', o3: 'Grands comptes (EUN-02011)', fam: 'Commercial (COM)', sub: 'Vente et relation client (COM-001)', spec: 'Développement commercial (COM-001-001)', metier: 'Commerce (COM)', insee: '374b' },
  LOG: { o1: 'Opérations (EUN-04)', o2: 'Supply chain (EUN-0401)', o3: 'Entrepôts et transport (EUN-04011)', fam: 'Supply chain (SCM)', sub: 'Logistique (SCM-002)', spec: 'Gestion des flux (SCM-002-001)', metier: 'Logistique (LOG)', insee: '487a' },
  DG: { o1: 'Direction générale (EUN-01)', o2: 'Direction générale (EUN-0101)', o3: 'Comité exécutif (EUN-01011)', fam: 'Direction (DIR)', sub: 'Direction générale (DIR-001)', spec: 'Pilotage stratégique (DIR-001-001)', metier: 'Direction (DIR)', insee: '231a' },
  MKT: { o1: 'Marketing et communication (EUN-06)', o2: 'Marketing (EUN-0601)', o3: 'Marketing digital (EUN-06011)', fam: 'Marketing (MKT)', sub: 'Marketing produit et digital (MKT-001)', spec: 'Marketing digital (MKT-001-002)', metier: 'Marketing (MKT)', insee: '375a' },
  JUR: { o1: 'Juridique et conformité (EUN-07)', o2: 'Juridique (EUN-0701)', o3: 'Droit des affaires (EUN-07011)', fam: 'Juridique (JUR)', sub: 'Droit des affaires et contrats (JUR-001)', spec: 'Contrats (JUR-001-001)', metier: 'Juridique (JUR)', insee: '372d' },
  ACHAT: { o1: 'Achats (EUN-09)', o2: 'Achats indirects (EUN-0901)', o3: 'Sourcing (EUN-09011)', fam: 'Achats (ACH)', sub: 'Achats et sourcing (ACH-001)', spec: 'Sourcing fournisseurs (ACH-001-001)', metier: 'Achats (ACH)', insee: '374c' }
};
const ORGD = { o1: 'Fonctions support (EUN-00)', o2: '—', o3: '—', fam: 'Autres (AUT)', sub: '—', spec: '—', metier: '—', insee: '—' };
const COUNTRY = s => { const n = norm(s); return /berlin|munich|hambourg|allemagne/.test(n) ? 'Allemagne (DEU)' : /montreal|quebec|toronto|canada/.test(n) ? 'Canada (CAN)' : 'France (FRA)'; };
const SITECODE = s => 'EUN-' + String(s || 'SIEGE').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
const EMPTYPE = c => { const n = norm(c); return n === 'cdi' ? 'Permanent (PE)' : n === 'cdd' ? 'Temporaire (TE)' : /altern|stage|apprent/.test(n) ? 'Alternance / stage (AS)' : /free|presta|interim/.test(n) ? 'Externe (EXT)' : '—'; };
const GRPCAT = cl => { const n = norm(cl); return /cadre/.test(n) ? 'Cadres (CAD)' : /tam|maitrise|technicien/.test(n) ? 'Techniciens et agents de maîtrise (TAM)' : /employ|ouvrier/.test(n) ? 'Employés (EMP)' : '—'; };
const REPCAT = cl => /cadre/.test(norm(cl)) ? 'Managers et professionnels (MP)' : 'Employés et opérateurs (EO)';
const GRADE = cl => { const n = norm(cl); return /dirigeant/.test(n) ? 'G16 (G16)' : /confirme/.test(n) ? 'G14 (G14)' : /cadre/.test(n) ? 'G13 (G13)' : /n3/.test(n) ? 'G11 (G11)' : /n2/.test(n) ? 'G10 (G10)' : /n1/.test(n) ? 'G9 (G9)' : '—'; };
/* champs de la fiche poste, dans l'ordre de l'écran de détail */
const FIELDS = () => [
  ['du', L3('Date d’effet', 'Start date', 'Gültig ab'), 1, 'date'], ['status', L3('Statut', 'Status', 'Status'), 1, ['Actif', 'Inactif']], ['code', L3('Code poste', 'Position code', 'Stellencode'), 1, 'ro'],
  ['fam', L3('Famille', 'Family', 'Familie'), 1, 'text', 1], ['sub', L3('Sous-famille', 'Sub family', 'Unterfamilie'), 1, 'text', 1], ['spec', L3('Spécialisation', 'Specialization', 'Spezialisierung'), 1, 'text', 1],
  ['title', L3('Intitulé du poste', 'Position title', 'Stellenbezeichnung'), 1, 'text'], ['entity', L3('Entité juridique', 'Legal entity', 'Rechtseinheit'), 1, 'text', 1], ['loc', L3('Établissement', 'Legal location', 'Standort'), 1, 'text'],
  ['country', L3('Pays', 'Country', 'Land'), 1, 'text'], ['tier1', 'Tier 1', 1, 'text', 1], ['o1', L3('Niveau org. 1', 'Org level 1', 'Org.-Ebene 1'), 1, 'text', 1], ['o2', L3('Niveau org. 2', 'Org level 2', 'Org.-Ebene 2'), 1, 'text', 1],
  ['o3', L3('Niveau org. 3', 'Org level 3', 'Org.-Ebene 3'), 1, 'text', 1], ['o4', L3('Niveau org. 4', 'Org level 4', 'Org.-Ebene 4'), 1, 'text', 1], ['cc', L3('Centre de coût', 'Cost center', 'Kostenstelle'), 1, 'text', 1],
  ['labor', L3('Type de main-d’œuvre', 'Labor type', 'Arbeitsart'), 1, ['Indirect (INDIR)', 'Direct (DIR)']], ['emp', L3('Type d’emploi', 'Employment type', 'Beschäftigungsart'), 1, ['Permanent (PE)', 'Temporaire (TE)', 'Alternance / stage (AS)', 'Externe (EXT)']],
  ['band', L3('Banding Eunomia', 'Eunomia job banding', 'Eunomia-Banding'), 0, 'text'], ['grp', L3('Catégorie de groupe', 'Group category', 'Gruppenkategorie'), 1, ['Cadres (CAD)', 'Techniciens et agents de maîtrise (TAM)', 'Employés (EMP)']],
  ['rep', L3('Catégorie de reporting', 'Reporting employee category', 'Berichtskategorie'), 1, ['Managers et professionnels (MP)', 'Employés et opérateurs (EO)']], ['insee', L3('Code INSEE (PCS)', 'INSEE code', 'INSEE-Code'), 0, 'text'],
  ['metier', L3('Métier NCC', 'Job NCC', 'Beruf NCC'), 1, 'text', 1], ['famEmp', L3('Famille emploi NCC', 'Job family NCC', 'Jobfamilie NCC'), 1, 'text', 1], ['emploi', L3('Emploi NCC', 'Job NCC', 'Job NCC'), 1, 'text', 1],
  ['grade', L3('Groupe et classe d’emploi', 'Job group and class', 'Jobgruppe und -klasse'), 0, 'text'], ['fte', L3('ETP du poste', 'Position FTE', 'Stellen-VZÄ'), 1, 'number'], ['mass', L3('Poste multi-titulaires', 'Mass position', 'Mehrfachstelle'), 0, ['Oui', 'Non']],
  ['mgmt', L3('Niveau de management', 'Management level', 'Führungsebene'), 1, ['Contributeur individuel (IC)', 'Manager (MGR)', 'Directeur (DIR)']], ['key', L3('Poste clé', 'Key position', 'Schlüsselstelle'), 0, ['Oui', 'Non']],
  ['tbh', L3('À recruter', 'To be hired', 'Zu besetzen'), 0, ['Oui', 'Non']], ['parent', L3('Poste de niveau supérieur', 'Higher-level position', 'Übergeordnete Stelle'), 1, 'parent', 1]
];
const FLD = k => FIELDS().find(f => f[0] === k);
function baseAttrs(n, c) {
  const svc = n.svc, O = ORG[svc] || ORGD, cl = n.classif || '';
  return {
    du: n.created ? (n.created.du || TODAY()) : (c && c.date_embauche) || TODAY(), status: 'Actif', code: n.code, fam: O.fam, sub: O.sub, spec: O.spec, title: n.title,
    entity: company() + ' SAS (EUN01)', loc: (n.site || 'Siège') + ' (' + SITECODE(n.site) + ')', country: COUNTRY(n.site), tier1: company() + ' (EUN)', o1: O.o1, o2: O.o2, o3: O.o3, o4: svcName(svc) + ' (' + (svc || '—') + ')',
    cc: svcName(svc) + ' (CC-' + (svc || '000') + ')', labor: svc === 'LOG' ? 'Direct (DIR)' : 'Indirect (INDIR)', emp: EMPTYPE(n.contrat), band: '', grp: GRPCAT(cl), rep: REPCAT(cl), insee: /cadre/.test(norm(cl)) ? O.insee : (O.insee !== '—' ? '4' + O.insee.slice(1) : '—'),
    metier: O.metier, famEmp: O.fam, emploi: (n.title || '').toUpperCase() + (GRADE(cl) !== '—' ? ' ' + GRADE(cl).split(' ')[0] : ''), grade: GRADE(cl), fte: n.fte, mass: n.fte > 1 ? 'Oui' : 'Non',
    mgmt: /directeur|directrice|pdg|dsi|drh|daf|general/.test(norm(n.title)) ? 'Directeur (DIR)' : 'Contributeur individuel (IC)', key: /directeur|directrice|pdg|dsi|drh|responsable/.test(norm(n.title)) ? 'Oui' : 'Non', tbh: 'Non', parent: ''
  };
}
function model(at) {
  const d = at || st.asOf, people = collabs().filter(c => activeAt(c, d)), byId = new Map(people.map(c => [String(c.id), c]));
  const created = orgPos().filter(p => !p.deleted && (!p.du || p.du <= d)), cMap = new Map(created.map(p => ['N' + p.id, p]));
  const asg = assignAt(d);
  const nodes = new Map();
  nodes.set('ROOT', { id: 'ROOT', root: true, title: company(), kids: [], holders: [] });
  const target = c => { const t = asg.get(String(c.id)); return t && t !== 'P' + c.id ? t : null; };
  people.forEach(c => { if (target(c)) return; nodes.set('P' + c.id, { id: 'P' + c.id, own: c, title: poste(c), code: String(100000 + (+c.id || 0)), svc: c.code_service, site: c.site, classif: c.niveau_classification, contrat: c.type_contrat, holders: [], fte: 1, kids: [] }); });
  created.forEach(p => nodes.set('N' + p.id, { id: 'N' + p.id, created: p, title: p.titre, code: String(p.code || '').replace(/^POS-/, ''), svc: p.svc, site: p.site, classif: p.classif, contrat: p.contrat, holders: [], fte: +p.fte || 1, kids: [] }));
  people.forEach(c => { const t = target(c) || 'P' + c.id; const n = nodes.get(t); if (n) n.holders.push(c); else if (nodes.has('P' + c.id)) nodes.get('P' + c.id).holders.push(c); else { nodes.set('P' + c.id, { id: 'P' + c.id, own: c, title: poste(c), code: String(100000 + (+c.id || 0)), svc: c.code_service, site: c.site, classif: c.niveau_classification, contrat: c.type_contrat, holders: [c], fte: 1, kids: [] }); } });
  try { (DB().offres || []).forEach(o => { if (o.statut !== 'Ouverte') return; if (o.publication && o.publication > d) return; if (o.cloture && o.cloture < d) return; nodes.set('O' + o.id, { id: 'O' + o.id, offer: o, title: o.titre, code: 'REQ' + o.id, svc: o.service, site: o.lieu, classif: o.classif || '', contrat: o.contrat, holders: [], fte: +o.nbPostes || 1, parentHint: o.managerId, kids: [] }); }); } catch (e) {}
  const posOf = id => { const t = asg.get(String(id)); return t && nodes.has(t) ? t : 'P' + id; };
  // attributs datés
  const H = hist();
  nodes.forEach(n => {
    if (n.root) return;
    const base = baseAttrs(n, n.own);
    const recs = (H[n.id] || []).filter(r => !r.deleted && r.du <= d).sort((a, b) => a.du < b.du ? -1 : a.du > b.du ? 1 : String(a.at).localeCompare(String(b.at)));
    const A = Object.assign({}, base); recs.forEach(r => Object.assign(A, r.ch));
    n.base = base; n.recs = recs; n.A = A;
    n.title = A.title || n.title; n.fte = Math.max(0.1, parseFloat(String(A.fte).replace(',', '.')) || n.fte || 1);
    n.holder = n.holders[0] || null; n.occ = n.holders.reduce((s, c) => s + Math.min(1, fteOf(c)), 0);
    n.inactive = A.status === 'Inactif';
  });
  // rattachements
  nodes.forEach(n => {
    if (n.root) return;
    let parent = 'ROOT';
    if (n.A.parent) parent = n.A.parent;
    else if (n.created) parent = n.created.parentPos || 'ROOT';
    else if (n.offer) { const m = n.parentHint && byId.get(String(n.parentHint)); parent = m ? posOf(m.id) : 'ROOT'; }
    else { const h = n.own || n.holder, m = h && byId.get(String(mgrId(h))); parent = m && String(m.id) !== String(h.id) ? posOf(m.id) : 'ROOT'; }
    if (!nodes.has(parent) || parent === n.id) parent = 'ROOT';
    n.parent = parent;
  });
  nodes.forEach(n => { if (n.root) return; const seen = new Set([n.id]); let p = n.parent; while (p && p !== 'ROOT') { if (seen.has(p)) { n.parent = 'ROOT'; break; } seen.add(p); p = nodes.get(p).parent; } });
  nodes.forEach(n => { if (!n.root) nodes.get(n.parent).kids.push(n.id); });
  nodes.forEach(n => { if (n.root) return; if (!n.recs.some(r => 'mgmt' in r.ch) && n.kids.length && n.A.mgmt === 'Contributeur individuel (IC)') n.A.mgmt = 'Manager (MGR)'; if (!n.recs.some(r => 'tbh' in r.ch)) n.A.tbh = n.occ + 1e-9 < n.fte ? 'Oui' : 'Non'; if (!n.recs.some(r => 'mass' in r.ch)) n.A.mass = n.fte > 1 ? 'Oui' : 'Non'; n.A.fte = n.fte; });
  const order = n => (n.holder ? 0 : 1);
  nodes.forEach(n => n.kids.sort((a, b) => { const A = nodes.get(a), B = nodes.get(b); return (B.kids.length - A.kids.length) || (order(A) - order(B)) || String(A.title).localeCompare(String(B.title)); }));
  const below = id => { const n = nodes.get(id); return n.kids.reduce((s, k) => s + 1 + below(k), 0); };
  return { nodes, people, posOf, below, asg };
}
const peopleKids = (M, id) => { const out = []; M.nodes.get(id).kids.forEach(k => { const n = M.nodes.get(k); if (n.holder) out.push(k); else out.push(...peopleKids(M, k)); }); return out; };
const kidsOf0 = (M, id) => st.tab === 'people' ? peopleKids(M, id) : M.nodes.get(id).kids;
/* filtre par service : on ne garde que les cartes du service choisi, en remontant leurs subordonnés du même service */
const inSvc = n => !st.svc || (n && n.svc === st.svc);
const kidsOf = (M, id) => { const L = kidsOf0(M, id).filter(k => inScope(M, k)); if (!st.svc) return L; const out = []; L.forEach(k => { if (inSvc(M.nodes.get(k))) out.push(k); else out.push(...kidsOf(M, k)); }); return out; };
const countF = (M, id) => kidsOf(M, id).reduce((s, k) => s + 1 + countF(M, k), 0);
const parentLabel = (M, id) => { const p = id && M.nodes.get(id); return !p || p.root ? company() : (p.title || '—').toUpperCase() + ' (' + p.code + ')'; };
/* depuis quand le poste est vacant / à recruter */
function vacancySince(n) {
  if (n.offer) return n.offer.publication || null;
  const r = n.recs.slice().reverse().find(x => x.ch.tbh === 'Oui'); if (r) return r.du;
  const outs = assignLog().filter(a => a.node !== n.id && n.holders.every(h => String(h.id) !== String(a.collabId)) && assignLog().some(b => String(b.collabId) === String(a.collabId) && b.node === n.id && b.du <= a.du));
  if (outs.length) return outs.map(a => a.du).sort().pop();
  return n.created ? n.created.du : n.base.du;
}
function incumbentHistory(n) {
  const rows = [], L = assignLog();
  if (n.own) { const c = n.own, moved = L.filter(a => String(a.collabId) === String(c.id) && a.node && a.node !== n.id).map(a => a.du).sort()[0]; rows.push({ c, du: c.date_embauche || n.base.du, au: moved || c.date_sortie || '' }); }
  L.filter(a => a.node === n.id).forEach(a => { const c = C(a.collabId); const next = L.filter(b => String(b.collabId) === String(a.collabId) && b.du > a.du && b.node !== n.id).map(b => b.du).sort()[0]; rows.push({ c, du: a.du, au: next || (c && c.date_sortie) || '' }); });
  return rows.sort((a, b) => a.du < b.du ? 1 : -1);
}

/* ---------------- styles ---------------- */
const CSS = `.oc-ro{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;background:#EEF4FF;color:#1F3B66;border:1px solid #C9D6E6;font-size:12px;font-weight:700;white-space:nowrap;margin-right:6px}
#eun-oc{position:fixed;inset:0;z-index:75;background:#F4F7FB;display:flex;flex-direction:column;font-family:'IBM Plex Sans',system-ui,sans-serif;color:#102A43}
#eun-oc *{box-sizing:border-box}
#eun-oc button{font-family:inherit}
#eun-oc .oc-top{display:flex;align-items:center;gap:14px;padding:10px 18px;background:linear-gradient(90deg,#0F2A4C,#174C9A);color:#fff}
#eun-oc .oc-logo{display:flex;align-items:center;gap:9px;font-weight:700;font-size:15px}
#eun-oc .oc-logo i{width:30px;height:30px;border-radius:8px;background:#FFC72C;color:#0F2A4C;display:grid;place-items:center;font-style:normal;font-weight:800}
#eun-oc .oc-top .sep{width:1px;height:26px;background:rgba(255,255,255,.3)}
#eun-oc .oc-top h1{font-size:15px;font-weight:600;margin:0}
#eun-oc .oc-gs{margin-left:auto;position:relative;width:min(380px,40vw)}
#eun-oc .oc-gs input[type=text]{width:100%;padding:8px 34px 8px 12px;border-radius:8px;border:0;background:rgba(255,255,255,.14);color:#fff;font:14px inherit;font-family:inherit}
#eun-oc .oc-gs input[type=text]::placeholder{color:#D6E2F3;font-style:italic}
#eun-oc .oc-gs svg{position:absolute;right:10px;top:9px;width:16px;height:16px;stroke:#fff}
#eun-oc .oc-close{margin-left:6px;border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:8px;padding:7px 12px;cursor:pointer;font-weight:600;font-size:13px}
#eun-oc .oc-close:hover{background:rgba(255,255,255,.24)}
#eun-oc .oc-tabs{display:flex;gap:4px;padding:0 18px;background:#FFE7A3;border-bottom:1px solid #F1CF6B;overflow:auto}
#eun-oc .oc-tabs button{border:0;background:transparent;padding:12px 14px;font-weight:700;font-size:14px;color:#174C9A;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap}
#eun-oc .oc-tabs button.on{color:#0F2A4C;border-bottom-color:#1F63C6}
#eun-oc .oc-tabs button:hover{color:#0F2A4C}
#eun-oc .oc-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 18px;background:#fff;border-bottom:1px solid #E4EBF5}
#eun-oc .oc-bar label{display:flex;align-items:center;gap:6px;font-size:13px;color:#334E68}
#eun-oc select,#eun-oc input[type=text],#eun-oc input[type=date],#eun-oc input[type=number]{font:13px inherit;font-family:inherit;padding:6px 9px;border:1px solid #C9D6E6;border-radius:6px;background:#fff;color:#102A43}
#eun-oc .oc-srch{position:relative}
#eun-oc .oc-srch input{width:230px;padding-right:28px}
#eun-oc .oc-sug{position:absolute;left:0;top:calc(100% + 4px);width:340px;max-height:320px;overflow:auto;background:#fff;border:1px solid #D8E3F0;border-radius:10px;box-shadow:0 16px 40px rgba(15,42,76,.2);z-index:5;padding:4px}
#eun-oc .oc-sug button{display:flex;gap:9px;align-items:center;width:100%;text-align:left;border:0;background:transparent;padding:7px 8px;border-radius:8px;cursor:pointer;font-size:13px;color:#102A43}
#eun-oc .oc-sug button:hover,#eun-oc .oc-sug button:focus-visible{background:#F3F7FC;outline:none}
#eun-oc .oc-sug small{display:block;color:#52667F;font-size:11.5px}
#eun-oc .oc-sp{flex:1}
#eun-oc .oc-ic{width:34px;height:34px;display:grid;place-items:center;border:0;border-radius:8px;background:transparent;color:#1F63C6;cursor:pointer;position:relative}
#eun-oc .oc-ic:hover{background:#EEF4FF}
#eun-oc .oc-ic:disabled{color:#B8C4D4;cursor:not-allowed;background:transparent}
#eun-oc .oc-ic svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#eun-oc .oc-zv{min-width:44px;text-align:center;font-size:13px;font-weight:600;color:#334E68}
#eun-oc .oc-pop{position:absolute;right:0;top:calc(100% + 6px);width:250px;background:#fff;border:1px solid #D8E3F0;border-radius:12px;box-shadow:0 16px 40px rgba(15,42,76,.22);padding:8px;z-index:6;text-align:left;color:#102A43;cursor:default}
#eun-oc .oc-pop h4{margin:4px 6px 6px;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:#52667F}
#eun-oc .oc-pop label{display:flex;gap:8px;padding:5px 6px;font-size:13px;cursor:pointer;color:#102A43}
#eun-oc .oc-pop .lnk{display:block;width:100%;text-align:left;border:0;background:transparent;padding:7px 6px;border-radius:7px;font-size:13px;cursor:pointer;color:#102A43}
#eun-oc .oc-pop .lnk:hover{background:#F3F7FC}
#eun-oc .oc-body{flex:1;min-height:0;display:flex;position:relative}
#eun-oc .oc-canvas{flex:1;overflow:auto;cursor:grab;position:relative;background-image:radial-gradient(#DCE5F0 1px,transparent 1px);background-size:22px 22px}
#eun-oc .oc-canvas.drag{cursor:grabbing;user-select:none}
#eun-oc .oc-zoom{display:inline-block;min-width:100%;padding:24px 40px 80px;transform-origin:0 0}
#eun-oc .oc-up{display:flex;justify-content:center;margin-bottom:0}
#eun-oc .oc-up button{border:0;background:#0F2A4C;color:#fff;font-size:11.5px;font-weight:700;padding:5px 12px;border-radius:6px;cursor:pointer}
#eun-oc .oc-up button:hover{background:#1F63C6}
#eun-oc .oc-up i{display:block;width:1.5px;height:14px;background:#8BA3C1;margin:0 auto}
#eun-oc .oc-tree ul{display:flex;justify-content:center;padding:22px 0 0;margin:0;position:relative}
#eun-oc .oc-tree>ul{padding-top:0}
#eun-oc .oc-tree li{list-style:none;position:relative;padding:22px 7px 0;display:flex;flex-direction:column;align-items:center}
#eun-oc .oc-tree li::before,#eun-oc .oc-tree li::after{content:'';position:absolute;top:0;right:50%;width:50%;height:22px;border-top:1.5px solid #8BA3C1}
#eun-oc .oc-tree li::after{right:auto;left:50%;border-left:1.5px solid #8BA3C1}
#eun-oc .oc-tree li:only-child::before,#eun-oc .oc-tree li:only-child::after{display:none}
#eun-oc .oc-tree li:only-child{padding-top:0}
#eun-oc .oc-tree li:first-child::before,#eun-oc .oc-tree li:last-child::after{border:0}
#eun-oc .oc-tree li:last-child::before{border-right:1.5px solid #8BA3C1;border-radius:0 6px 0 0}
#eun-oc .oc-tree li:first-child::after{border-radius:6px 0 0 0}
#eun-oc .oc-tree ul ul::before{content:'';position:absolute;top:0;left:50%;height:22px;border-left:1.5px solid #8BA3C1}
#eun-oc .oc-tree>ul>li{padding-top:0}
#eun-oc .oc-tree>ul>li::before,#eun-oc .oc-tree>ul>li::after{display:none}
#eun-oc .oc-card{width:178px;min-height:196px;background:#fff;border:1px solid #D8E3F0;border-radius:8px;box-shadow:0 2px 6px rgba(15,42,76,.08);padding:10px 10px 8px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:2px;position:relative;transition:box-shadow .15s,border-color .15s}
#eun-oc .oc-card:hover{box-shadow:0 8px 20px rgba(15,42,76,.16);border-color:#9DB6D6}
#eun-oc .oc-card:focus-visible{outline:3px solid #FFC72C;outline-offset:2px}
#eun-oc .oc-card.sel{border-color:#1F63C6;box-shadow:0 0 0 2px #1F63C6}
#eun-oc .oc-card.hl{animation:ocHl 1.6s ease-out 2}
#eun-oc .oc-card.vac{background:#FFFBF0;border-style:dashed;border-color:#E0B54B}
#eun-oc .oc-card.rt{min-height:0;width:210px;background:#0F2A4C;color:#fff;border-color:#0F2A4C}
#eun-oc .oc-card.rt small{color:#BFD3EE}
#eun-oc .oc-card b.t{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eun-oc .oc-card small{display:block;font-size:10.5px;color:#52667F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.35}
#eun-oc .oc-card .tag{position:absolute;top:-8px;right:8px;font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;background:#FFE7A3;color:#8A5A00}
#eun-oc .oc-card .tag.new{background:#E9DFFB;color:#5B32B4}
#eun-oc .oc-hold{display:flex;align-items:center;gap:8px;margin:auto 0 0;padding-top:8px}
#eun-oc .oc-hold span.n{font-size:10.5px;font-weight:600;text-transform:uppercase;line-height:1.2;color:#243B53}
#eun-oc .oc-hold span.n em{display:block;font-style:normal;font-weight:500;text-transform:none;color:#B54708}
#eun-oc .oc-av{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:10.5px;font-weight:700;flex:none}
#eun-oc .oc-av.big{width:52px;height:52px;font-size:17px}
#eun-oc .oc-av.vac{background:#F2F4F7;color:#98A2B3;border:1px dashed #98A2B3}
#eun-oc .oc-fte{display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11px;font-weight:700;color:#243B53}
#eun-oc .oc-fte i{flex:1;height:4px;border-radius:4px;background:#E4EBF5;margin-left:8px;overflow:hidden;position:relative}
#eun-oc .oc-fte i u{position:absolute;inset:0 auto 0 0;background:#1F63C6}
#eun-oc .oc-more{margin-top:-1px;border:1px solid #D8E3F0;border-top:0;background:#fff;border-radius:0 0 8px 8px;padding:3px 12px 4px;font-size:10.5px;color:#1F63C6;cursor:pointer;position:relative;z-index:1}
#eun-oc .oc-more:hover{background:#EEF4FF}
#eun-oc .oc-bar select[data-of="svc"]{max-width:170px}#eun-oc .oc-bar input[data-of="q"]{max-width:210px}
#eun-oc .oc-card.me{outline:3px solid #FFC72C;outline-offset:2px}
#eun-oc .oc-pcard{width:168px;min-height:150px;align-items:center;text-align:center;gap:4px;padding-top:14px}
#eun-oc .oc-pcard b.t{text-transform:none;font-size:13px;white-space:normal}
#eun-oc .oc-pcard small{white-space:normal}
#eun-oc .oc-side{width:340px;flex:none;background:#fff;border-left:1px solid #E4EBF5;overflow:auto;padding:16px}
#eun-oc .oc-side h2{margin:0 0 2px;font-size:16px}
#eun-oc .oc-side .x{float:right;border:0;background:#F3F7FC;border-radius:8px;width:30px;height:30px;cursor:pointer;color:#52667F;font-size:17px}
#eun-oc .oc-kv{display:grid;grid-template-columns:120px 1fr;gap:6px 10px;margin:14px 0;font-size:13px}
#eun-oc .oc-kv span{color:#52667F}
#eun-oc .oc-who{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid #E4EBF5;border-radius:12px;margin-top:12px}
#eun-oc .oc-who b{display:block}
#eun-oc .oc-who small{color:#52667F}
#eun-oc .oc-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
#eun-oc .oc-btn{border:1px solid #C9D6E6;background:#fff;color:#174C9A;border-radius:8px;padding:7px 12px;font-size:13px;font-weight:600;cursor:pointer}
#eun-oc .oc-btn:hover{background:#EEF4FF}
#eun-oc .oc-btn.pri{background:#1F63C6;color:#fff;border-color:#1F63C6}
#eun-oc .oc-btn.pri:hover{background:#174C9A}
#eun-oc .oc-btn.dan{color:#B42318;border-color:#F0C8C4}
#eun-oc .oc-list{margin:8px 0 0;padding:0;list-style:none;font-size:13px}
#eun-oc .oc-list li{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid #F0F3F8}
#eun-oc .oc-list li button{border:0;background:transparent;color:#1F63C6;cursor:pointer;text-align:left;font-size:13px;padding:0}
#eun-oc .oc-page{flex:1;overflow:auto;padding:20px 24px 40px}
#eun-oc .oc-page h2{margin:0 0 4px;font-size:18px}
#eun-oc .oc-page>p{margin:0 0 16px;color:#52667F;font-size:13px}
#eun-oc table.oc-t{width:100%;border-collapse:collapse;background:#fff;border:1px solid #E4EBF5;border-radius:10px;overflow:hidden;font-size:13px}
#eun-oc .oc-t th{background:#F3F7FC;text-align:left;padding:9px 10px;font-size:12px;color:#334E68;font-weight:600;position:sticky;top:0}
#eun-oc .oc-t td{padding:8px 10px;border-top:1px solid #F0F3F8;vertical-align:middle}
#eun-oc .oc-t td.r,#eun-oc .oc-t th.r{text-align:right}
#eun-oc .oc-t tr.lv0 td{background:#0F2A4C;color:#fff;font-weight:700}
#eun-oc .oc-t tr.lv1 td{background:#F7F9FC;font-weight:600}
#eun-oc .oc-t tr.lv2 td:first-child{padding-left:30px}
#eun-oc .oc-t .lnk{border:0;background:transparent;color:#1F63C6;cursor:pointer;font-size:13px;padding:0;text-align:left}
#eun-oc .oc-t tr.lv0 .lnk{color:#FFC72C}
#eun-oc .oc-pers{display:flex;align-items:center;gap:9px}
#eun-oc .oc-filters{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px}
#eun-oc .oc-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin-bottom:20px}
#eun-oc .oc-kpi{background:#fff;border:1px solid #E4EBF5;border-radius:12px;padding:14px}
#eun-oc .oc-kpi b{display:block;font-size:24px;color:#0F2A4C}
#eun-oc .oc-kpi span{font-size:12.5px;color:#52667F}
#eun-oc .oc-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
#eun-oc .oc-res{background:#fff;border:1px solid #E4EBF5;border-radius:12px;padding:16px;font-size:13px;line-height:1.5}
#eun-oc .oc-res h3{margin:0 0 8px;font-size:14px}
#eun-oc .oc-res p{margin:0 0 8px;color:#334E68}
#eun-oc .oc-leg{display:flex;align-items:center;gap:10px;margin:6px 0}
#eun-oc .oc-leg i{width:34px;height:22px;border-radius:5px;border:1px solid #D8E3F0;background:#fff;flex:none}
#eun-oc .oc-leg i.v{background:#FFFBF0;border:1px dashed #E0B54B}
#eun-oc .oc-leg i.s{border:2px solid #1F63C6}
#eun-oc .oc-leg i.r{background:#0F2A4C}
#eun-oc .oc-empty{padding:30px;text-align:center;color:#667085}
#eun-oc-modal{position:fixed;inset:0;z-index:85;background:rgba(16,42,67,.45);display:grid;place-items:center;padding:20px;font-family:'IBM Plex Sans',system-ui,sans-serif}
#eun-oc-modal .bx{width:min(560px,100%);max-height:calc(100vh - 40px);overflow:auto;background:#fff;border-radius:16px;box-shadow:0 30px 70px rgba(15,42,76,.35);padding:20px;color:#102A43}
#eun-oc-modal h2{margin:0 0 4px;font-size:17px}
#eun-oc-modal p{margin:0 0 14px;color:#52667F;font-size:13px}
#eun-oc-modal .fm{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#eun-oc-modal .fm .w{grid-column:1/-1}
#eun-oc-modal label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:#52667F}
#eun-oc-modal input,#eun-oc-modal select{font:13px inherit;font-family:inherit;padding:8px 9px;border:1px solid #D0D5DD;border-radius:8px;color:#102A43;background:#fff}
#eun-oc-modal .ft{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}
#eun-oc-modal .ft button{border:1px solid #C9D6E6;background:#fff;color:#174C9A;border-radius:8px;padding:8px 14px;font:600 13px inherit;font-family:inherit;cursor:pointer}
#eun-oc-modal .ft button.pri{background:#1F63C6;color:#fff;border-color:#1F63C6}
@keyframes ocHl{0%{box-shadow:0 0 0 0 rgba(255,199,44,.95)}100%{box-shadow:0 0 0 14px rgba(255,199,44,0)}}
@media(max-width:900px){#eun-oc .oc-side{position:absolute;right:0;top:0;bottom:0;width:min(340px,92vw);box-shadow:-10px 0 30px rgba(15,42,76,.18)}#eun-oc .oc-gs{display:none}}
@media print{body>*:not(#eun-oc){display:none!important}#eun-oc{position:static;background:#fff}#eun-oc .oc-top,#eun-oc .oc-tabs,#eun-oc .oc-bar,#eun-oc .oc-side,#eun-oc .oc-more,#eun-oc .oc-up button{display:none!important}#eun-oc .oc-canvas{overflow:visible;background:none}#eun-oc .oc-zoom{transform:none!important;zoom:.6}}`;
function ensureCss() { if (document.getElementById('eun-oc-css')) return; const s = document.createElement('style'); s.id = 'eun-oc-css'; s.textContent = CSS + '\n' + CSS2; document.head.appendChild(s); }

/* ---------------- icônes ---------------- */
const IC = {
  srch: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>', plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  fit: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  addPos: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="14" height="16" rx="2"/><path d="M7 9h6M7 13h4M19 8v6M16 11h6"/></svg>',
  addPer: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6"/></svg>',
  exp: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5M3 3l6 6M21 3l-6 6M3 21l6-6M21 21l-6-6"/></svg>',
  tree: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/></svg>'
};

/* ---------------- styles complémentaires (fiche poste, actions, gestion) ---------------- */
const CSS2 = `#eun-oc .oc-home{border:0;background:transparent;color:#fff;cursor:pointer;padding:2px 6px;border-radius:8px;font-family:inherit}#eun-oc .oc-home:hover{background:rgba(255,255,255,.12)}#eun-oc .oc-home:focus-visible{outline:3px solid #FFC72C}#eun-oc .oc-top{gap:12px!important}
#eun-oc .oc-tabs{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:stretch!important;height:auto!important}
#eun-oc .oc-tabs>button{display:inline-block!important;width:auto!important;flex:none!important;margin:0!important;text-align:center!important}
#eun-oc .oc-kv b,#eun-oc b,#eun-oc strong{color:inherit}
#eun-oc .oc-card .dots{position:absolute;top:4px;right:4px;width:24px;height:24px;border:0;border-radius:6px;background:transparent;color:#52667F;font-size:16px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0}
#eun-oc .oc-card .dots:hover,#eun-oc .oc-card .dots:focus-visible{background:#EEF4FF;color:#1F63C6;outline:none}
#eun-oc .oc-card.rt .dots{color:#BFD3EE}
#eun-oc .oc-card b.t{padding-right:20px}
#eun-oc .oc-card .ppl{margin:0 0 0 -2px;color:#1F63C6;font-size:12px;line-height:1}
#eun-oc .oc-qv{position:fixed;z-index:78;width:410px;max-height:calc(100vh - 140px);overflow:auto;background:#fff;border:1px solid #9DB0C8;border-radius:8px;box-shadow:0 18px 50px rgba(15,42,76,.28);color:#102A43;font-size:14px}
#eun-oc .oc-qv .hd{display:flex;align-items:center;gap:8px;padding:16px 16px 4px 28px}
#eun-oc .oc-qv .hd h3{flex:1;margin:0;font-size:14.5px;font-weight:700;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eun-oc .oc-qv .act{position:relative}
#eun-oc .oc-qv .act>button,#eun-oc .oc-actbtn{border:0;background:#0F2A4C;color:#fff;border-radius:6px;padding:5px 10px;font-weight:700;font-size:13.5px;cursor:pointer;display:inline-flex;gap:6px;align-items:center}
#eun-oc .oc-qv .x{border:0;background:transparent;color:#1F8FA8;font-size:20px;cursor:pointer;width:28px;height:28px}
#eun-oc .oc-qv .asof{display:flex;align-items:center;gap:10px;padding:2px 28px 10px;font-size:14px;color:#334E68}
#eun-oc .oc-qv .asof button{border:1px solid #1F8FA8;background:#fff;color:#0F5E73;border-radius:5px;padding:3px 8px;font-size:13.5px;cursor:pointer;font-weight:500}
#eun-oc .oc-qv .sec{border-top:0}
#eun-oc .oc-qv .sech{display:flex;align-items:center;gap:12px;width:100%;border:0;background:transparent;padding:10px 16px 10px 12px;color:#1F8FA8;font-weight:600;font-size:14.5px;cursor:pointer;text-align:left}
#eun-oc .oc-qv .sech i{font-style:normal;display:inline-block;width:14px;transition:transform .15s}
#eun-oc .oc-qv .sech[aria-expanded="true"] i{transform:rotate(90deg)}
#eun-oc .oc-qv dl{display:grid;grid-template-columns:100px 1fr;gap:10px 12px;margin:4px 0 14px;padding:0 20px 0 30px;font-size:13.5px}
#eun-oc .oc-qv dt{color:#334E68}
#eun-oc .oc-qv dd{margin:0;font-weight:700;color:#102A43;text-transform:uppercase;font-size:13px;line-height:1.3}
#eun-oc .oc-qv .msg{border-top:1px solid #D8E3F0;padding:12px 28px;font-size:14px;color:#334E68;line-height:1.9}
#eun-oc .oc-qv .tbh{border-top:1px solid #D8E3F0;padding:12px 28px 14px;font-size:14px;color:#334E68}
#eun-oc .oc-qv .tbh div{display:flex;gap:40px;margin-top:10px;font-size:17px;color:#102A43;align-items:center}
#eun-oc .oc-qv .tbh span{display:inline-flex;align-items:center;gap:8px}
#eun-oc .oc-qv .tbh svg{width:18px;height:18px;fill:none;stroke:#1F63C6;stroke-width:2}
#eun-oc .oc-qv .foot{border-top:1px solid #D8E3F0}
#eun-oc .oc-qv ul.h{list-style:none;margin:0 0 10px;padding:0 20px 0 30px;font-size:13px}
#eun-oc .oc-qv ul.h li{padding:6px 0;border-bottom:1px solid #F0F3F8}
#eun-oc .oc-qv ul.h small{display:block;color:#52667F}
#eun-oc .oc-qv .inc{display:flex;align-items:center;gap:10px;padding:6px 20px 6px 30px;font-size:13.5px}
#eun-oc .oc-qv .inc small{display:block;color:#52667F;font-size:12px}
#eun-oc .oc-amenu{position:absolute;right:0;top:calc(100% + 4px);z-index:3;min-width:270px;background:#fff;border:1px solid #9DB0C8;border-radius:6px;box-shadow:0 12px 30px rgba(15,42,76,.22);padding:4px 0}
#eun-oc .oc-amenu button{display:block;width:100%;text-align:left;border:0;background:transparent;padding:8px 12px;font-size:14px;color:#102A43;cursor:pointer;white-space:nowrap}
#eun-oc .oc-amenu button:hover,#eun-oc .oc-amenu button:focus-visible{background:#EEF4FF;outline:2px solid #1F8FA8;outline-offset:-2px}
#eun-oc .oc-amenu button:disabled{color:#A0AEC0;cursor:not-allowed;background:transparent;outline:none}
#eun-oc .oc-amenu hr{border:0;border-top:1px solid #E4EBF5;margin:4px 0}
#eun-oc .oc-cm{position:fixed;z-index:79}
#eun-oc .oc-cm .oc-amenu{position:static}
#eun-oc-det{position:fixed;inset:0;z-index:84;background:rgba(16,42,67,.45);display:grid;place-items:center;padding:16px;font-family:'IBM Plex Sans',system-ui,sans-serif}
#eun-oc-det .bx{width:min(760px,100%);height:min(880px,calc(100vh - 32px));display:flex;flex-direction:column;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 30px 70px rgba(15,42,76,.35);color:#102A43}
#eun-oc-det .hd{display:flex;align-items:center;gap:18px;padding:12px 18px;background:#2A9DB5;color:#fff}
#eun-oc-det .hd h2{flex:1;margin:0;font-size:17px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eun-oc-det .hd button{border:0;background:transparent;color:#fff;font:600 15px inherit;font-family:inherit;cursor:pointer;padding:4px 6px;border-radius:4px}
#eun-oc-det .hd button:hover{background:rgba(255,255,255,.18)}
#eun-oc-det .bd{flex:1;overflow:auto;padding:16px 26px 10px}
#eun-oc-det .rw{display:grid;grid-template-columns:220px 1fr;gap:16px;align-items:center;padding:7px 0;font-size:14.5px}
#eun-oc-det .rw>span:first-child{text-align:right;color:#334E68}
#eun-oc-det .rw>span:first-child em{color:#D92D20;font-style:normal;margin-left:3px}
#eun-oc-det .rw .v{display:flex;align-items:center;gap:10px}
#eun-oc-det .rw .v i{display:inline-grid;place-items:center;width:20px;height:15px;border:1.5px solid #2A9DB5;border-radius:3px;color:#2A9DB5;font-style:normal;font-size:8px;font-weight:700}
#eun-oc-det .rw input,#eun-oc-det .rw select{font:14px inherit;font-family:inherit;padding:6px 8px;border:1px solid #C5CFDC;border-radius:4px;width:100%;max-width:440px;color:#102A43;background:#fff}
#eun-oc-det .rw input[readonly]{background:#F5F7FA;color:#52667F}
#eun-oc-det h3{margin:20px 0 8px;font-size:17px}
#eun-oc-det .ft{padding:10px 26px;border-top:1px solid #D8E3F0;font-size:13.5px;color:#334E68;display:flex;justify-content:flex-end;gap:10px;align-items:center}
#eun-oc-det .ft .sp{flex:1}
#eun-oc-det .ft button{border:1px solid #1F63C6;background:#fff;color:#1F63C6;border-radius:4px;padding:7px 14px;font:600 13.5px inherit;font-family:inherit;cursor:pointer}
#eun-oc-det .ft button.pri{background:#1F63C6;color:#fff}
#eun-oc-det .chg{background:#FFF8E5}
#eun-oc .oc-mg{flex:1;overflow:auto;background:#FFE7A3;padding:0 0 40px}
#eun-oc .oc-mgw{max-width:1290px;margin:0 auto;background:#F4F7FB;min-height:100%;padding:8px 0 30px}
#eun-oc .oc-mgw .bk{font-size:12.5px;padding:0 2px}
#eun-oc .oc-mgw .bk button{border:0;background:transparent;color:#1F8FA8;cursor:pointer;font-size:13.5px;padding:0}
#eun-oc .oc-mgw h1{margin:4px 0 12px;font-size:32px;font-weight:800;color:#0F2A4C}
#eun-oc .oc-mgg{display:grid;grid-template-columns:300px 1fr;gap:16px;align-items:start}
#eun-oc .oc-hist{background:#fff;border-radius:8px;overflow:hidden}
#eun-oc .oc-hist .hh{background:#2A9DB5;color:#fff;font-weight:700;font-size:17px;padding:14px 10px}
#eun-oc .oc-hist .it{padding:12px 10px;border-bottom:1px solid #E4EBF5;cursor:pointer}
#eun-oc .oc-hist .it.on{background:#53C1D8}
#eun-oc .oc-hist .it .top{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:14px}
#eun-oc .oc-hist .it select{font:13.5px inherit;font-family:inherit;padding:4px 6px;border:1px solid #C5CFDC;border-radius:4px;background:#fff}
#eun-oc .oc-hist .it ul{list-style:none;margin:10px 0 0;padding:0 0 0 14px;font-size:13.5px;line-height:1.5}
#eun-oc .oc-hist .it ul li{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eun-oc .oc-hist s{color:#667085}
#eun-oc .oc-rec{background:#fff;border-radius:8px;padding:14px 20px 20px}
#eun-oc .oc-rec .th{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #D8E3F0;padding-bottom:8px;margin-bottom:8px}
#eun-oc .oc-rec .th h2{margin:0;font-size:16px}
#eun-oc .oc-rec .th button{border:0;background:transparent;color:#1F8FA8;font-size:14.5px;cursor:pointer;font-weight:500}
#eun-oc .oc-rec .rw{display:grid;grid-template-columns:300px 1fr;gap:12px;padding:6px 0;font-size:14.5px}
#eun-oc .oc-rec .rw>span:first-child{text-align:right;color:#334E68}
#eun-oc .oc-rec .rw em{color:#D92D20;font-style:normal;margin-left:3px}
#eun-oc .oc-rec .rw .v{display:flex;gap:10px;align-items:center}
#eun-oc .oc-rec .rw .v i{display:inline-grid;place-items:center;width:20px;height:15px;border:1.5px solid #2A9DB5;border-radius:3px;color:#2A9DB5;font-style:normal;font-size:8px;font-weight:700}
#eun-oc .oc-rec .rw.chg .v{background:#FFF8E5;border-radius:4px;padding:0 6px}
#eun-oc-modal .tb{width:100%;border-collapse:collapse;font-size:13.5px}
#eun-oc-modal .tb th{text-align:left;font-size:12px;color:#52667F;padding:6px;border-bottom:1px solid #D8E3F0}
#eun-oc-modal .tb td{padding:7px 6px;border-bottom:1px solid #F0F3F8}
#eun-oc-modal .seg{display:flex;margin:0 0 14px}
#eun-oc-modal .seg button{flex:1;border:1px solid #C5CFDC;background:#fff;padding:8px;font:600 13px inherit;font-family:inherit;cursor:pointer;color:#334E68}
#eun-oc-modal .seg button:first-child{border-radius:6px 0 0 6px}#eun-oc-modal .seg button:last-child{border-radius:0 6px 6px 0;border-left:0}
#eun-oc-modal .seg button.on{background:#0F2A4C;color:#fff;border-color:#0F2A4C}
#eun-oc-modal label.ck{flex-direction:row;align-items:center;gap:8px;font-weight:500;color:#334E68}`;

/* ---------------- cartes ---------------- */
const dots = id => `<button type="button" class="dots" data-oc="cmenu" data-id="${id}" aria-label="${esc(L3('Actions sur le poste', 'Position actions', 'Stellenaktionen'))}" aria-haspopup="true">⋮</button>`;
function cardPos(M, n) {
  if (n.root) return `<div class="oc-card rt" role="button" tabindex="0" data-oc="sel" data-id="ROOT">${isRH() ? dots('ROOT') : ''}<b class="t">${esc(n.title)}</b><small>${esc(L3('Entreprise', 'Company', 'Unternehmen'))} · ${M.people.length} ${esc(L3('collaborateurs', 'employees', 'Mitarbeitende'))}</small><small>${esc(L3('Situation au ', 'As of ', 'Stand ')) + fmtD(st.asOf)}</small></div>`;
  const sh = st.show, A = n.A, vac = !n.holder, part = n.holder && n.occ + 1e-9 < n.fte;
  const tag = n.offer ? `<span class="tag">${esc(L3('Recrutement ouvert', 'Open requisition', 'Offene Stelle'))}</span>` : n.inactive ? `<span class="tag" style="background:#F2F4F7;color:#667085">${esc(L3('Inactif', 'Inactive', 'Inaktiv'))}</span>` : n.created && vac ? `<span class="tag new">${esc(L3('Poste créé', 'New position', 'Neue Stelle'))}</span>` : '';
  const hold = n.holders.length > 1 ? `<div class="oc-hold" style="flex-wrap:wrap">${n.holders.slice(0, 2).map(h => `<span style="display:flex;align-items:center;gap:6px;width:100%">${avatar(h)}<span class="n">${esc(nm(h))}</span></span>`).join('')}${n.holders.length > 2 ? `<small>+${n.holders.length - 2}</small>` : ''}</div>` : `<div class="oc-hold">${avatar(n.holder)}<span class="n">${n.holder ? esc(nm(n.holder)) : `<em>${esc(L3('Poste vacant', 'Vacant position', 'Unbesetzte Stelle'))}</em>`}${part ? `<em>${esc(L3('Temps partiel', 'Part-time', 'Teilzeit'))}</em>` : ''}</span></div>`;
  return `<div class="oc-card${vac ? ' vac' : ''}${st.sel === n.id ? ' sel' : ''}${st.hl === n.id ? ' hl' : ''}" role="button" tabindex="0" data-oc="sel" data-id="${n.id}" aria-label="${esc(n.title + ' — ' + (n.holder ? nm(n.holder) : L3('vacant', 'vacant', 'unbesetzt')))}">${tag}${isCol() ? '' : dots(n.id)}
    <b class="t" title="${esc(n.title)}">${esc(n.title)}</b>
    ${sh.code ? `<small>${esc(n.code)}</small>` : ''}
    <small>${esc(A.entity)}</small>
    <small>${esc(A.loc)}</small>
    ${sh.svc ? `<small>${esc(A.o1)}</small><small>${esc(A.fam)}</small>` : ''}
    ${sh.site ? `<small>${esc(A.sub)}</small>` : ''}
    ${sh.classif && n.classif ? `<small>${esc(n.classif)}</small>` : ''}
    ${sh.contrat && n.contrat ? `<small>${esc(n.contrat)}</small>` : ''}
    ${A.tbh === 'Oui' ? `<span class="ppl" title="${esc(L3('Poste à recruter', 'To be hired', 'Zu besetzen'))}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6"/></svg></span>` : ''}
    ${sh.holder ? hold : ''}
    ${sh.fte ? `<div class="oc-fte"><span>${num(n.occ)} / ${num(n.fte)} ${FTE()}</span><i><u style="width:${Math.round(100 * Math.min(1, n.occ / (n.fte || 1)))}%"></u></i></div>` : ''}
  </div>`;
}
function cardPeople(M, n) {
  if (n.root) return cardPos(M, n);
  const c = n.holder, k = peopleKids(M, n.id).length;
  return `<div class="oc-card oc-pcard${st.sel === n.id ? ' sel' : ''}${st.hl === n.id ? ' hl' : ''}${isMe(n) ? ' me' : ''}" role="button" tabindex="0" data-oc="sel" data-id="${n.id}">${isCol() ? '' : dots(n.id)}${avatar(c, true)}<b class="t" style="padding:0">${esc(nm(c))}</b><small>${esc(n.title)}</small>${st.show.svc ? `<small>${esc(svcName(n.svc))}${st.show.site && n.site ? ' · ' + esc(n.site) : ''}</small>` : ''}${k ? `<small>${k} ${esc(L3(k > 1 ? 'collaborateurs directs' : 'collaborateur direct', k > 1 ? 'direct reports' : 'direct report', 'direkt unterstellt'))}</small>` : ''}</div>`;
}
function branch(M, id, depth) {
  const n = M.nodes.get(id), kids = kidsOf(M, id), open = st.exp.has(id) && kids.length;
  const total = st.svc ? countF(M, id) : st.tab === 'people' ? countPeople(M, id) : M.below(id);
  const card = st.tab === 'people' ? cardPeople(M, n) : cardPos(M, n);
  const more = kids.length && st.show.below ? `<button type="button" class="oc-more" data-oc="tog" data-id="${id}" aria-expanded="${!!open}">${open ? '▲ ' + esc(L3('Replier', 'Collapse', 'Einklappen')) : '▼ ' + total + ' ' + esc(st.tab === 'people' ? L3('personnes en dessous', 'people below', 'Personen darunter') : L3('postes en dessous', 'positions below', 'Stellen darunter'))}</button>` : '';
  return `<li>${card}${more}${open && depth < 12 ? `<ul>${kids.map(k => branch(M, k, depth + 1)).join('')}</ul>` : ''}</li>`;
}
const countPeople = (M, id) => peopleKids(M, id).reduce((s, k) => s + 1 + countPeople(M, k), 0);

/* ---------------- menu Actions ---------------- */
function actionsMenu(M, id) {
  const n = M.nodes.get(id), rh = isRH(), dis = rh ? '' : ' disabled title="' + esc(L3('Réservé aux RH', 'HR only', 'Nur HR')) + '"';
  if (n.root) return `<div class="oc-amenu" role="menu"><button type="button" role="menuitem" data-oc="aLower" data-id="ROOT"${dis}>${esc(L3('Créer un poste rattaché à l’entreprise', 'Create top-level position', 'Stelle auf oberster Ebene anlegen'))}</button></div>`;
  return `<div class="oc-amenu" role="menu">
  <button type="button" role="menuitem" data-oc="aInc" data-id="${id}">${esc(L3('Historique des titulaires', 'Show incumbent history', 'Stelleninhaber-Historie'))}</button>
  <button type="button" role="menuitem" data-oc="aLower" data-id="${id}"${dis}>${esc(L3('Créer un poste de niveau inférieur', 'Create lower-level position', 'Untergeordnete Stelle anlegen'))}</button>
  <button type="button" role="menuitem" data-oc="aSame" data-id="${id}"${dis}>${esc(L3('Créer un poste de même niveau', 'Create same-level position', 'Gleichrangige Stelle anlegen'))}</button>
  <button type="button" role="menuitem" data-oc="aCopy" data-id="${id}"${dis}>${esc(L3('Copier le poste', 'Copy position', 'Stelle kopieren'))}</button>
  <button type="button" role="menuitem" data-oc="aAdd" data-id="${id}"${dis}>${esc(L3('Ajouter un collaborateur à ce poste', 'Add new employee to this position', 'Mitarbeitende/n zuordnen'))}</button>
  <hr><button type="button" role="menuitem" data-oc="aDet" data-id="${id}">${esc(L3('Afficher le détail du poste', 'Show position details', 'Stellendetails anzeigen'))}</button>
  <button type="button" role="menuitem" data-oc="aMg" data-id="${id}">${esc(L3('Gérer le poste (historique)', 'Manage position (history)', 'Stelle verwalten (Historie)'))}</button>
  <button type="button" role="menuitem" data-oc="center" data-id="${id}">${esc(L3('Centrer l’organigramme ici', 'Focus chart here', 'Organigramm hier zentrieren'))}</button>
  ${n.created ? `<hr><button type="button" role="menuitem" data-oc="delpos" data-id="${id}"${dis} style="color:#B42318">${esc(L3('Supprimer le poste', 'Delete position', 'Stelle löschen'))}</button>` : ''}</div>`;
}

/* ---------------- vue rapide (clic sur une carte) ---------------- */
const CAL = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>', CLK = '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>';
function quickView(M, n) {
  if (n.root) return `<div class="oc-qv" id="oc-qv" role="dialog" aria-label="${esc(n.title)}"><div class="hd"><h3>${esc(n.title)}</h3>${isRH() ? `<span class="act"><button type="button" data-oc="qact" aria-haspopup="true">${esc(L3('Actions', 'Actions', 'Aktionen'))} ▾</button>${st.qact ? actionsMenu(M, 'ROOT') : ''}</span>` : ''}<button type="button" class="x" data-oc="qclose" aria-label="${esc(L3('Fermer', 'Close', 'Schließen'))}">✕</button></div><div class="asof">${esc(L3('Situation au ', 'As of ', 'Stand ')) + fmtD(st.asOf)}</div><dl><dt>${esc(L3('Collaborateurs', 'Employees', 'Mitarbeitende'))}</dt><dd>${M.people.length}</dd><dt>${esc(L3('Postes', 'Positions', 'Stellen'))}</dt><dd>${M.nodes.size - 1}</dd><dt>${esc(L3('Rattachés', 'Direct', 'Direkt'))}</dt><dd>${n.kids.length}</dd></dl></div>`;
  const A = n.A, open = st.qsec, sec = (k, l, body) => `<div class="sec"><button type="button" class="sech" data-oc="qsec" data-id="${k}" aria-expanded="${!!open[k]}"><i>›</i>${esc(l)}</button>${open[k] ? body : ''}</div>`;
  const today = st.asOf === TODAY();
  const staff = n.occ + 1e-9 < n.fte ? L3(`Poste en sous-effectif (${num(n.occ)} sur ${num(n.fte)} ETP).`, `Position is understaffed (${num(n.occ)} of ${num(n.fte)} FTE).`, `Stelle unterbesetzt (${num(n.occ)} von ${num(n.fte)} VZÄ).`) : n.occ > n.fte + 1e-9 ? L3(`Poste en sureffectif (${num(n.occ)} pour ${num(n.fte)} ETP).`, `Position is overstaffed (${num(n.occ)} for ${num(n.fte)} FTE).`, `Stelle überbesetzt.`) : L3(`Poste pourvu (${num(n.occ)} sur ${num(n.fte)} ETP).`, `Position is fully staffed (${num(n.occ)} of ${num(n.fte)} FTE).`, `Stelle voll besetzt.`);
  const multi = A.mass === 'Oui' ? L3('Le poste autorise plusieurs titulaires.', 'Position allows multiple incumbents.', 'Mehrere Inhaber/innen möglich.') : L3('Le poste n’autorise qu’un seul titulaire.', 'Position allows a single incumbent.', 'Nur ein/e Inhaber/in möglich.');
  const vs = A.tbh === 'Oui' ? vacancySince(n) : null, days = vs ? Math.max(0, Math.round((new Date(st.asOf + 'T12:00:00') - new Date(vs + 'T12:00:00')) / 864e5)) : 0;
  const recs = n.recs.slice().reverse();
  const inc = incumbentHistory(n).slice(0, 5);
  return `<div class="oc-qv" id="oc-qv" role="dialog" aria-label="${esc(n.title)}">
  <div class="hd"><h3 title="${esc(n.title)}">${esc(n.title)} (${esc(n.code)})</h3>${isCol() ? '' : `<span class="act"><button type="button" data-oc="qact" aria-haspopup="true" aria-expanded="${!!st.qact}">${esc(L3('Actions', 'Actions', 'Aktionen'))} ▾</button>${st.qact ? actionsMenu(M, n.id) : ''}</span>`}<button type="button" class="x" data-oc="qclose" aria-label="${esc(L3('Fermer', 'Close', 'Schließen'))}">✕</button></div>
  <div class="asof">${esc(today ? L3('À date du jour', 'As of today', 'Stand heute') : L3('Au ', 'As of ', 'Stand ') + fmtD(st.asOf))}${isCol() ? '' : `<button type="button" data-oc="aDet" data-id="${n.id}">${esc(L3('Afficher le détail', 'Show details', 'Details anzeigen'))}</button>`}</div>
  ${sec('key', L3('Informations clés du poste', 'Position key information', 'Wichtige Stelleninformationen'), `<dl><dt>${esc(L3('Intitulé', 'Position title', 'Bezeichnung'))}</dt><dd>${esc(A.title)}</dd><dt>${esc(L3('Code poste', 'Position code', 'Stellencode'))}</dt><dd>${esc(A.code)}</dd><dt>${esc(L3('Entité juridique', 'Legal entity', 'Rechtseinheit'))}</dt><dd>${esc(A.entity)}</dd><dt>${esc(L3('Établissement', 'Legal location', 'Standort'))}</dt><dd>${esc(A.loc)}</dd><dt>${esc(L3('Niveau org. 1', 'Org level 1', 'Org.-Ebene 1'))}</dt><dd>${esc(A.o1)}</dd><dt>${esc(L3('Famille', 'Family', 'Familie'))}</dt><dd>${esc(A.fam)}</dd><dt>${esc(L3('Sous-famille', 'Sub family', 'Unterfamilie'))}</dt><dd>${esc(A.sub)}</dd><dt>${esc(L3('Spécialisation', 'Specialization', 'Spezialisierung'))}</dt><dd>${esc(A.spec)}</dd></dl>`)}
  <div class="msg">${esc(staff)}<br>${esc(multi)}${n.inactive ? '<br>' + esc(L3('Poste inactif à cette date.', 'Position inactive at this date.', 'Stelle zu diesem Datum inaktiv.')) : ''}</div>
  ${A.tbh === 'Oui' ? `<div class="tbh">${esc(L3('Statut du poste : à recruter', 'Position has status To Be Hired', 'Status der Stelle: zu besetzen'))}<div><span>${CAL}${esc(vs ? fmtD(vs) : '—')}</span><span>${CLK}${days} ${esc(L3('jours', 'days', 'Tage'))}</span></div></div>` : ''}
  <div class="foot">${sec('hist', L3('Historique du poste', 'Position history', 'Stellenhistorie'), `<ul class="h">${recs.map(r => `<li><b>${fmtD(r.du)}</b> · ${esc(Object.keys(r.ch).map(k => (FLD(k) || [k, k])[1]).join(', '))}<small>${esc(r.by || '')}</small></li>`).join('')}<li><b>${fmtD(n.base.du)}</b> · ${esc(L3('Création du poste', 'Position created', 'Stelle angelegt'))}</li></ul>`)}
  ${sec('inc', L3('Détail des titulaires', 'Incumbent details', 'Stelleninhaber/innen'), n.holders.length ? n.holders.map(h => `<div class="inc">${avatar(h)}<span><b>${esc(nm(h))}</b><small>${esc(poste(h))} · ${num(Math.min(1, fteOf(h)))} ${FTE()} · ${esc(h.email || '')}</small></span></div>`).join('') + (inc.length ? `<ul class="h" style="margin-top:6px">${inc.map(r => `<li>${esc(nm(r.c))}<small>${fmtD(r.du)} → ${r.au ? fmtD(r.au) : esc(L3('aujourd’hui', 'today', 'heute'))}</small></li>`).join('')}</ul>` : '') : `<p style="padding:0 30px 10px;color:#52667F;font-size:13.5px">${esc(L3('Aucun titulaire.', 'No incumbent.', 'Kein/e Inhaber/in.'))}</p>`)}</div>
  </div>`;
}

/* ---------------- fiche détaillée (Afficher le détail / Modifier) ---------------- */
const CODED = k => !!(FLD(k) || [])[4];
function fieldInput(M, n, f, val) {
  const [k, , , type] = f;
  if (type === 'ro') return `<input readonly value="${esc(val)}">`;
  if (type === 'date') return `<input type="date" data-df="${k}" value="${esc(val)}">`;
  if (type === 'number') return `<input type="number" min="0.1" step="0.1" data-df="${k}" value="${esc(val)}">`;
  if (type === 'parent') { const opts = [...M.nodes.values()].filter(x => !x.root && x.id !== n.id).sort((a, b) => String(a.title).localeCompare(String(b.title))); return `<select data-df="${k}"><option value="ROOT">${esc(company())}</option>${opts.map(x => `<option value="${x.id}"${val === x.id ? ' selected' : ''}>${esc((x.title || '').toUpperCase() + ' (' + x.code + ')' + (x.holder ? ' — ' + nm(x.holder) : ''))}</option>`).join('')}</select>`; }
  if (Array.isArray(type)) { const list = type.includes(val) || !val ? type : [val].concat(type); return `<select data-df="${k}">${list.map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`; }
  return `<input type="text" data-df="${k}" value="${esc(val)}">`;
}
function detailModal() {
  let m = document.getElementById('eun-oc-det');
  if (!st.det || !st.open) { if (m) m.remove(); return; }
  const M = model(st.det.edit && st.det.draft.du ? st.det.draft.du : st.asOf), n = M.nodes.get(st.det.id) || model().nodes.get(st.det.id);
  if (!n) { st.det = null; if (m) m.remove(); return; }
  if (!m) { m = document.createElement('div'); m.id = 'eun-oc-det'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.appendChild(m); }
  const ed = st.det.edit, D = st.det.draft, A = Object.assign({}, n.A, { parent: n.parent === 'ROOT' ? 'ROOT' : n.parent });
  const val = k => ed && D[k] != null ? D[k] : k === 'du' ? (ed ? (D.du || TODAY()) : (n.recs.length ? n.recs[n.recs.length - 1].du : n.base.du)) : A[k];
  const shown = k => k === 'parent' ? parentLabel(M, val(k)) : k === 'du' ? fmtD(val(k)) : (k === 'fte' ? num(val(k)) : val(k));
  const last = n.recs[n.recs.length - 1];
  m.innerHTML = `<div class="bx"><div class="hd"><h2>${esc(L3('Poste : ', 'Position: ', 'Stelle: '))}${esc(String(A.title).toUpperCase())} (${esc(n.code)})</h2>${!ed && isRH() ? `<button type="button" data-oc="dEdit">${esc(L3('Modifier', 'Edit', 'Bearbeiten'))}</button>` : ''}<button type="button" data-oc="aMg" data-id="${n.id}">${esc(L3('Gérer', 'Manage', 'Verwalten'))}</button><button type="button" data-oc="dClose" aria-label="${esc(L3('Fermer', 'Close', 'Schließen'))}">✕</button></div>
  <div class="bd">${ed ? `<p style="margin:0 0 12px;color:#334E68;font-size:13.5px">${esc(L3('Les modifications créent un nouvel enregistrement à la date d’effet choisie. L’historique reste consultable dans « Gérer ».', 'Changes create a new record at the chosen effective date. History stays available in “Manage”.', 'Änderungen erzeugen einen neuen Datensatz zum gewählten Datum.'))}</p>` : ''}
  ${FIELDS().map(f => { const [k, l, req, type] = f; const v = shown(k), chg = ed && D[k] != null && String(D[k]) !== String(k === 'parent' ? A.parent : A[k]); return `<div class="rw${chg ? ' chg' : ''}"><span>${esc(l)}${req ? '<em>*</em>' : ''}</span><span class="v">${ed ? fieldInput(M, n, f, val(k)) : esc(v || '')}${!ed && CODED(k) && v ? '<i aria-hidden="true">ID</i>' : ''}</span></div>`; }).join('')}
  <h3>${esc(L3('Relations matricielles', 'Matrix relationship', 'Matrixbeziehungen'))}</h3><p style="color:#334E68;font-size:14px;margin:0 0 10px">${esc(L3('Aucune relation matricielle pour ce poste, ou vous n’avez pas les droits nécessaires.', 'No data for matrix relationship available or you do not have the necessary permission.', 'Keine Matrixbeziehung vorhanden oder keine Berechtigung.'))}</p></div>
  <div class="ft">${ed ? `<span class="sp"></span><button type="button" data-oc="dCancel">${esc(L3('Annuler', 'Cancel', 'Abbrechen'))}</button><button type="button" class="pri" data-oc="dSave" data-id="${n.id}">${esc(L3('Enregistrer', 'Save', 'Speichern'))}</button>` : `<span>${esc(last ? L3('Mis à jour par ', 'Updated by ', 'Aktualisiert von ') + (last.by || '—') + L3(' le ', ' on ', ' am ') + new Date(last.at || last.du).toLocaleString(LOC(), { dateStyle: 'full', timeStyle: 'short' }) : L3('Créé le ', 'Created on ', 'Erstellt am ') + fmtD(n.base.du) + (n.created && n.created.by ? L3(' par ', ' by ', ' von ') + n.created.by : ''))}</span>`}</div></div>`;
}
function saveDetail(id, fromManage) {
  if (!isRH()) return;
  const D = st.det.draft, du = D.du || TODAY();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(du)) return toast(L3('Date d’effet invalide.', 'Invalid start date.', 'Ungültiges Datum.'), 'w');
  const M = model(du), n = M.nodes.get(id) || model().nodes.get(id); if (!n) return;
  const cur = Object.assign({}, n.A, { parent: n.parent }), ch = {};
  Object.entries(D).forEach(([k, v]) => { if (k === 'du' || k === 'code') return; if (k === 'fte') { v = parseFloat(String(v).replace(',', '.')); if (!(v > 0)) return; } if (k === 'parent') { if (v === 'ROOT') v = 'ROOT'; } if (String(v) !== String(k === 'parent' ? (cur.parent === 'ROOT' ? 'ROOT' : cur.parent) : cur[k])) ch[k] = v; });
  if (ch.parent === 'ROOT') ch.parent = 'ROOT';
  if (!Object.keys(ch).length) { toast(L3('Aucune modification à enregistrer.', 'No changes to save.', 'Keine Änderungen.'), 'w'); return; }
  if (!String(ch.title ?? cur.title).trim()) return toast(L3('L’intitulé est obligatoire.', 'Title is required.', 'Bezeichnung ist Pflicht.'), 'w');
  const H = hist(); H[id] = H[id] || []; H[id].push({ id: 'h' + Date.now().toString(36), du, ch, prev: Object.fromEntries(Object.keys(ch).map(k => [k, k === 'parent' ? cur.parent : cur[k]])), by: nm(user()), at: new Date().toISOString() });
  audit('Poste ' + n.code + ' modifié au ' + du + ' : ' + Object.keys(ch).map(k => (FLD(k) || [k, k])[1]).join(', ')); save();
  st.det = fromManage ? null : { id, edit: false, draft: {} }; toast(L3('Nouvel enregistrement créé au ', 'New record created on ', 'Neuer Datensatz zum ') + fmtD(du) + '.');
  if (st.mg) st.mg.sel = 0;
  paint(true);
}
/* valeur « réelle » d'un champ de référence pour l'enregistrement de base (sans parent calculé) */
const fieldText = (M, k, v) => k === 'parent' ? (v === 'ROOT' || !v ? company() : parentLabel(M, v)) : v;

/* ---------------- Gérer les postes (historique daté) ---------------- */
function viewManage() {
  const M = model(), n = M.nodes.get(st.mg.id) || model(TODAY()).nodes.get(st.mg.id);
  if (!n) { st.mg = null; return viewChart(model()); }
  const all = (hist()[n.id] || []).filter(r => !r.deleted).slice().sort((a, b) => a.du < b.du ? 1 : a.du > b.du ? -1 : String(b.at).localeCompare(String(a.at)));
  const items = all.map(r => ({ r, du: r.du })).concat([{ r: null, du: n.base.du }]);
  const sel = Math.min(st.mg.sel || 0, items.length - 1), cur = items[sel];
  const M2 = model(cur.du), n2 = M2.nodes.get(n.id) || n, A = Object.assign({}, n2.A, { parent: n2.parent });
  const changed = cur.r ? Object.keys(cur.r.ch) : [];
  const rh = isRH();
  return `<div class="oc-mg"><div class="oc-mgw"><div class="bk">${esc(L3('Retour : ', 'Back to: ', 'Zurück zu: '))}<button type="button" data-oc="mgBack">${esc(L3('Précédent', 'Previous', 'Vorherige'))}</button></div><h1>${esc(L3('Gérer les postes', 'Manage positions', 'Stellen verwalten'))}</h1>
  <div class="oc-mgg"><div class="oc-hist"><div class="hh">${esc(L3('Historique', 'History', 'Historie'))} «</div>${items.map((it, i) => `<div class="it${i === sel ? ' on' : ''}" data-oc="mgSel" data-id="${i}" role="button" tabindex="0"><div class="top"><span>${fmtD(it.du)}</span>${it.r && rh ? `<select data-of="mgAct" data-id="${esc(it.r.id)}" aria-label="${esc(L3('Action', 'Take action', 'Aktion'))}"><option value="">${esc(L3('Action', 'Take Action', 'Aktion'))}</option><option value="edit">${esc(L3('Corriger', 'Correct', 'Korrigieren'))}</option><option value="del">${esc(L3('Supprimer l’enregistrement', 'Delete record', 'Datensatz löschen'))}</option></select>` : ''}</div><ul>${it.r ? Object.keys(it.r.ch).map(k => `<li>${esc((FLD(k) || [k, k])[1])} : ${esc(fieldText(M2, k, it.r.ch[k]))} ${it.r.prev && it.r.prev[k] != null ? `<s>${esc(fieldText(M2, k, it.r.prev[k]))}</s>` : ''}</li>`).join('') : `<li>${esc(L3('Poste : enregistrement créé', 'Position: record created', 'Stelle: Datensatz angelegt'))}</li>`}</ul></div>`).join('')}</div>
  <div class="oc-rec"><div class="th"><h2>${esc(L3('Poste : ', 'Position: ', 'Stelle: '))}${esc(String(A.title).toUpperCase())} (${esc(n.code)})</h2>${rh ? `<button type="button" data-oc="mgIns" data-id="${n.id}">＋ ${esc(L3('Insérer un nouvel enregistrement', 'Insert new record', 'Neuen Datensatz einfügen'))}</button>` : ''}</div>
  ${FIELDS().map(f => { const [k, l, req] = f; const v = k === 'du' ? fmtD(cur.du) : fieldText(M2, k, k === 'parent' ? (A.parent || 'ROOT') : A[k]); return `<div class="rw${changed.includes(k) ? ' chg' : ''}"><span>${esc(l)}${req ? '<em>*</em>' : ''}</span><span class="v">${esc(v || '')}${CODED(k) && v ? '<i aria-hidden="true">ID</i>' : ''}</span></div>`; }).join('')}</div></div></div></div>`;
}

/* ---------------- fenêtres : créer, copier, ajouter un collaborateur, titulaires ---------------- */
let fm = {};
function paintModal() {
  let m = document.getElementById('eun-oc-modal');
  if (!st.modal || !st.open) { if (m) m.remove(); return; }
  if (!m) { m = document.createElement('div'); m.id = 'eun-oc-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.appendChild(m); }
  const M = model(), svcs = Object.keys(SVC), sites = [...new Set(M.people.map(c => c.site).filter(Boolean))];
  const posOpts = sel => [...M.nodes.values()].filter(n => !n.root).sort((a, b) => String(a.title).localeCompare(String(b.title))).map(n => `<option value="${n.id}"${sel === n.id ? ' selected' : ''}>${esc(n.title)} (${esc(n.code)}) — ${esc(n.holder ? nm(n.holder) : L3('vacant', 'vacant', 'unbesetzt'))}</option>`).join('');
  const X = `<button type="button" data-oc="mclose">${esc(L3('Annuler', 'Cancel', 'Abbrechen'))}</button>`;
  if (st.modal === 'new') {
    m.innerHTML = `<div class="bx"><h2>${esc(fm.mode === 'copy' ? L3('Copier le poste', 'Copy position', 'Stelle kopieren') : fm.mode === 'same' ? L3('Créer un poste de même niveau', 'Create same-level position', 'Gleichrangige Stelle anlegen') : L3('Créer un poste de niveau inférieur', 'Create lower-level position', 'Untergeordnete Stelle anlegen'))}</h2><p>${esc(L3('Le poste apparaît « à recruter » dans l’organigramme à sa date d’effet. Vous pourrez ensuite y ajouter un collaborateur.', 'The position appears as “to be hired” from its start date. You can then add an employee to it.', 'Die Stelle erscheint ab Gültigkeitsdatum als „zu besetzen“.'))}</p>
    <div class="fm"><label class="w">${esc(L3('Intitulé du poste', 'Position title', 'Stellenbezeichnung'))}<input type="text" data-mf="titre" value="${esc(fm.titre || '')}"></label>
    <label class="w">${esc(L3('Poste de niveau supérieur', 'Higher-level position', 'Übergeordnete Stelle'))}<select data-mf="parentPos"><option value="ROOT">${esc(company())}</option>${posOpts(fm.parentPos)}</select></label>
    <label>${esc(L3('Département', 'Department', 'Abteilung'))}<select data-mf="svc">${svcs.map(v => `<option value="${v}"${fm.svc === v ? ' selected' : ''}>${esc(svcName(v))}</option>`).join('')}</select></label>
    <label>${esc(L3('Établissement', 'Location', 'Standort'))}<input type="text" list="oc-sites" data-mf="site" value="${esc(fm.site || '')}"><datalist id="oc-sites">${sites.map(s => `<option value="${esc(s)}">`).join('')}</datalist></label>
    <label>${esc(L3('Classification', 'Grade', 'Einstufung'))}<input type="text" data-mf="classif" value="${esc(fm.classif || '')}" placeholder="Cadre, TAM N2…"></label>
    <label>${esc(L3('Type de contrat', 'Contract type', 'Vertragsart'))}<select data-mf="contrat">${['CDI', 'CDD', 'Alternance', 'Stage', 'Freelance'].map(v => `<option${fm.contrat === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>${FTE()} ${esc(L3('du poste', 'of position', 'der Stelle'))}<input type="number" min="0.1" max="50" step="0.1" data-mf="fte" value="${esc(fm.fte || 1)}"></label>
    <label>${esc(L3('Date d’effet', 'Start date', 'Gültig ab'))}<input type="date" data-mf="du" value="${esc(fm.du || TODAY())}"></label></div>
    <div class="ft">${X}<button type="button" class="pri" data-oc="mnew">${esc(L3('Créer le poste', 'Create position', 'Stelle anlegen'))}</button></div></div>`;
  } else if (st.modal === 'add') {
    const n = M.nodes.get(fm.pos), free = n ? Math.max(0, n.fte - n.occ) : 0, nw = fm.kind === 'new';
    const pool = M.people.filter(c => !n || !n.holders.some(h => h.id === c.id)).sort((a, b) => nm(a).localeCompare(nm(b)));
    m.innerHTML = `<div class="bx"><h2>${esc(L3('Ajouter un collaborateur à ce poste', 'Add employee to this position', 'Mitarbeitende/n zuordnen'))}</h2><p>${n ? esc(n.title) + ' (' + esc(n.code) + ') · ' + esc(L3('capacité disponible : ', 'available capacity: ', 'freie Kapazität: ')) + num(free) + ' ' + FTE() : ''}</p>
    <div class="seg"><button type="button" class="${nw ? '' : 'on'}" data-oc="addKind" data-id="ex">${esc(L3('Collaborateur existant (mobilité)', 'Existing employee (transfer)', 'Bestehende/r Mitarbeitende/r'))}</button><button type="button" class="${nw ? 'on' : ''}" data-oc="addKind" data-id="new">${esc(L3('Nouveau collaborateur (embauche)', 'New employee (hire)', 'Neueinstellung'))}</button></div>
    <div class="fm">${nw ? `<label>${esc(L3('Prénom', 'First name', 'Vorname'))}<input type="text" data-mf="prenom" value="${esc(fm.prenom || '')}"></label><label>${esc(L3('Nom', 'Last name', 'Nachname'))}<input type="text" data-mf="nom" value="${esc(fm.nom || '')}"></label><label>${esc(L3('E-mail professionnel', 'Work email', 'Geschäftliche E-Mail'))}<input type="text" data-mf="email" value="${esc(fm.email || '')}"></label><label>${esc(L3('Type de contrat', 'Contract type', 'Vertragsart'))}<select data-mf="contrat">${['CDI', 'CDD', 'Alternance', 'Stage', 'Freelance'].map(v => `<option${(fm.contrat || (n && n.contrat) || 'CDI') === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`
      : `<label class="w">${esc(L3('Collaborateur', 'Employee', 'Mitarbeitende/r'))}<select data-mf="who"><option value="">${esc(L3('Choisir…', 'Choose…', 'Auswählen…'))}</option>${pool.map(c => `<option value="${c.id}"${fm.who == c.id ? ' selected' : ''}>${esc(nm(c))} — ${esc(poste(c))}</option>`).join('')}</select></label>`}
    <label>${esc(nw ? L3('Date d’embauche', 'Hire date', 'Eintrittsdatum') : L3('Date d’effet', 'Effective date', 'Gültig ab'))}<input type="date" data-mf="du" value="${esc(fm.du || TODAY())}"></label>
    <label>${FTE()}<input type="number" min="0.1" max="1" step="0.1" data-mf="taux" value="${esc(fm.taux || 1)}"></label>
    <label class="w ck"><input type="checkbox" data-mf="sync"${fm.sync !== false ? ' checked' : ''}> ${esc(L3('Mettre à jour le dossier collaborateur (poste, département, site, responsable N+1)', 'Update the employee record (title, department, site, manager)', 'Personalakte aktualisieren'))}</label></div>
    <div class="ft">${X}<button type="button" class="pri" data-oc="maddgo">${esc(L3('Ajouter au poste', 'Add to position', 'Zuordnen'))}</button></div></div>`;
  } else if (st.modal === 'inc') {
    const n = M.nodes.get(fm.pos), rows = n ? incumbentHistory(n) : [];
    m.innerHTML = `<div class="bx"><h2>${esc(L3('Historique des titulaires', 'Incumbent history', 'Stelleninhaber-Historie'))}</h2><p>${n ? esc(n.title) + ' (' + esc(n.code) + ')' : ''}</p>${rows.length ? `<table class="tb"><thead><tr><th>${esc(L3('Titulaire', 'Incumbent', 'Inhaber/in'))}</th><th>${esc(L3('Du', 'From', 'Von'))}</th><th>${esc(L3('Au', 'To', 'Bis'))}</th><th>${FTE()}</th></tr></thead><tbody>${rows.map(r => `<tr><td><span class="oc-pers" style="display:flex;gap:8px;align-items:center">${avatar(r.c)}${esc(nm(r.c))}</span></td><td>${fmtD(r.du)}</td><td>${r.au ? fmtD(r.au) : esc(L3('en cours', 'current', 'aktuell'))}</td><td>${r.c ? num(Math.min(1, fteOf(r.c))) : '—'}</td></tr>`).join('')}</tbody></table>` : `<p>${esc(L3('Aucun titulaire n’a encore occupé ce poste.', 'No incumbent yet.', 'Noch kein/e Inhaber/in.'))}</p>`}<div class="ft"><button type="button" class="pri" data-oc="mclose">${esc(L3('Fermer', 'Close', 'Schließen'))}</button></div></div>`;
  }
  const f = m.querySelector('input:not([type=checkbox]),select'); if (f && !m.contains(document.activeElement)) f.focus();
}
function openNew(fromId, mode) {
  if (!isRH()) return;
  const M = model(), p = M.nodes.get(fromId) || M.nodes.get('ROOT');
  const parent = mode === 'lower' ? (p.root ? 'ROOT' : p.id) : (p.parent || 'ROOT');
  fm = { mode, parentPos: parent, svc: p && p.svc && SVC[p.svc] ? p.svc : 'RH', site: (p && p.site) || '', classif: mode === 'copy' && p ? p.classif || '' : '', contrat: (p && p.contrat) || 'CDI', fte: mode === 'copy' && p ? p.fte : 1, du: TODAY(), titre: mode === 'copy' && p && !p.root ? p.title + L3(' (copie)', ' (copy)', ' (Kopie)') : '', copyOf: mode === 'copy' ? p.id : '' };
  st.modal = 'new'; st.cm = null; st.qact = false; paintModal();
}
function createPos() {
  if (!isRH()) return;
  if (!String(fm.titre || '').trim()) return toast(L3('L’intitulé du poste est obligatoire.', 'Title is required.', 'Bezeichnung ist Pflicht.'), 'w');
  const fte = parseFloat(String(fm.fte).replace(',', '.')); if (!(fte > 0)) return toast(L3('ETP invalides.', 'Invalid FTE.', 'Ungültige VZÄ.'), 'w');
  const list = orgPos(), id = Math.max(0, ...list.map(p => +p.id || 0)) + 1;
  const p = { id, code: String(300000 + id), titre: fm.titre.trim(), parentPos: fm.parentPos === 'ROOT' ? '' : fm.parentPos, svc: fm.svc, site: String(fm.site || '').trim(), classif: String(fm.classif || '').trim(), contrat: fm.contrat, fte, du: fm.du || TODAY(), by: nm(user()), at: new Date().toISOString() };
  list.push(p);
  if (fm.copyOf) { const src = model().nodes.get(fm.copyOf); if (src) { const keep = {}; ['fam', 'sub', 'spec', 'o1', 'o2', 'o3', 'o4', 'cc', 'labor', 'emp', 'band', 'grp', 'rep', 'insee', 'metier', 'famEmp', 'emploi', 'grade', 'mgmt', 'key'].forEach(k => { if (src.A[k] != null) keep[k] = src.A[k]; }); const H = hist(); H['N' + id] = [{ id: 'h' + Date.now().toString(36), du: p.du, ch: keep, prev: {}, by: nm(user()), at: p.at, copy: true }]; } }
  audit('Poste créé dans l’organigramme : ' + p.titre + ' (' + p.code + ')' + (fm.copyOf ? ' par copie' : '')); save();
  st.modal = null; toast(L3('Poste créé : ', 'Position created: ', 'Stelle angelegt: ') + p.titre);
  if (p.du > st.asOf) st.asOf = p.du;
  goto('N' + id);
}
function addToPos() {
  if (!isRH()) return;
  const M = model(), n = M.nodes.get(fm.pos); if (!n) return;
  const du = fm.du || TODAY(), taux = Math.min(1, Math.max(0.1, parseFloat(String(fm.taux || 1).replace(',', '.')) || 1));
  if (n.occ + taux > n.fte + 1e-9) return toast(L3('Le poste est complet (', 'Position is full (', 'Stelle ist voll (') + num(n.occ) + ' / ' + num(n.fte) + ' ' + FTE() + L3(') : augmentez l’ETP du poste via « Modifier » ou créez un poste de même niveau.', '): raise its FTE via “Edit” or create a same-level position.', '): VZÄ erhöhen oder gleichrangige Stelle anlegen.'), 'w');
  let c;
  if (fm.kind === 'new') {
    if (!String(fm.prenom || '').trim() || !String(fm.nom || '').trim()) return toast(L3('Prénom et nom obligatoires.', 'First and last name required.', 'Vor- und Nachname Pflicht.'), 'w');
    const cs = DB().collabs, id = Math.max(0, ...cs.map(x => +x.id || 0)) + 1, mgr = n.parent && M.nodes.get(n.parent) && M.nodes.get(n.parent).holder;
    c = { id, matricule: 'EMP-' + id, nom: fm.nom.trim().toUpperCase(), prenom: fm.prenom.trim(), genre: '', email: String(fm.email || '').trim(), date_naissance: '', date_embauche: du, type_contrat: fm.contrat || n.contrat || 'CDI', date_fin_contrat: '', statut: 'Actif', date_sortie: '', motif_sortie: '', code_service: n.svc || '', intitule_poste: n.title, niveau_classification: n.classif || '', salaire_brut_mensuel: '', taux_temps_travail: taux, solde_cp: 0, solde_rtt: 0, id_manager: mgr ? mgr.id : '', profil_acces: 'COLLABORATEUR', site: n.site || '', niveau_formation: '', competences_cles: '' };
    cs.push(c); audit('Collaborateur créé depuis l’organigramme : ' + nm(c) + ' sur le poste ' + n.code);
  } else {
    c = C(fm.who); if (!c) return toast(L3('Choisissez un collaborateur.', 'Choose an employee.', 'Mitarbeitende/n wählen.'), 'w');
    if (fm.sync !== false) { const mgr = n.parent && M.nodes.get(n.parent) && M.nodes.get(n.parent).holder; c.intitule_poste = n.title; if (n.svc) c.code_service = n.svc; if (n.site) c.site = n.site; if (mgr && mgr.id !== c.id) c.id_manager = mgr.id; }
    c.taux_temps_travail = taux;
  }
  assignLog().push({ collabId: c.id, node: n.id, du, by: nm(user()), at: new Date().toISOString() });
  audit((fm.kind === 'new' ? 'Embauche' : 'Affectation') + ' : ' + nm(c) + ' sur le poste ' + n.title + ' (' + n.code + ') au ' + du); save();
  st.modal = null; toast(nm(c) + L3(' ajouté(e) au poste ', ' added to ', ' zugeordnet: ') + n.title + '.');
  if (du > st.asOf) st.asOf = du;
  goto(n.id);
}
function delPos(id) {
  if (!isRH()) return; const M = model(), n = M.nodes.get(id); if (!n || !n.created) return;
  if (!confirmInline(id)) return;
  n.kids.forEach(k => { const x = M.nodes.get(k); if (x.created) x.created.parentPos = n.created.parentPos || ''; });
  n.holders.forEach(h => assignLog().push({ collabId: h.id, node: '', du: TODAY(), by: nm(user()), at: new Date().toISOString() }));
  n.created.deleted = true; audit('Poste supprimé de l’organigramme : ' + n.title + ' (' + n.code + ')'); save();
  st.sel = null; st.pop = null; toast(L3('Poste supprimé.', 'Position deleted.', 'Stelle gelöscht.')); paint(true);
}
let pendingDel = null;
function confirmInline(id) { if (pendingDel === id) { pendingDel = null; return true; } pendingDel = id; toast(L3('Cliquez à nouveau sur « Supprimer le poste » pour confirmer.', 'Click “Delete position” again to confirm.', 'Zum Bestätigen erneut klicken.'), 'w'); setTimeout(() => { if (pendingDel === id) pendingDel = null; }, 5000); return false; }

/* ---------------- autres onglets ---------------- */
function viewStructure(M) {
  const sites = {};
  M.nodes.forEach(n => { if (n.root) return; const s = n.site || '—', v = n.svc || '—'; sites[s] = sites[s] || {}; (sites[s][v] = sites[s][v] || []).push(n); });
  const agg = arr => ({ hc: arr.filter(n => n.holder).length, pos: arr.length, vac: arr.filter(n => !n.holder).length, fte: arr.reduce((s, n) => s + n.occ, 0) });
  const all = [...M.nodes.values()].filter(n => !n.root), A = agg(all);
  const head = arr => { const ids = new Set(arr.map(n => n.id)); return arr.filter(n => n.holder && !ids.has(n.parent)).sort((a, b) => M.below(b.id) - M.below(a.id))[0]; };
  let rows = `<tr class="lv0"><td>${esc(company())}</td><td></td><td class="r">${A.hc}</td><td class="r">${A.pos}</td><td class="r">${A.vac}</td><td class="r">${num(A.fte)}</td><td><button type="button" class="lnk" data-oc="center" data-id="ROOT">${esc(L3('Voir l’organigramme', 'Open chart', 'Organigramm öffnen'))}</button></td></tr>`;
  Object.keys(sites).sort().forEach(s => {
    const arr = Object.values(sites[s]).flat(), a = agg(arr);
    rows += `<tr class="lv1"><td>${esc(L3('Établissement · ', 'Site · ', 'Standort · ') + s)}</td><td></td><td class="r">${a.hc}</td><td class="r">${a.pos}</td><td class="r">${a.vac}</td><td class="r">${num(a.fte)}</td><td></td></tr>`;
    Object.keys(sites[s]).sort((x, y) => svcName(x).localeCompare(svcName(y))).forEach(v => {
      const ns = sites[s][v], b = agg(ns), h = head(ns);
      rows += `<tr class="lv2"><td>${esc(svcName(v))}</td><td>${h ? `<span class="oc-pers">${avatar(h.holder)}${esc(nm(h.holder))}<small style="color:#52667F">· ${esc(h.title)}</small></span>` : '—'}</td><td class="r">${b.hc}</td><td class="r">${b.pos}</td><td class="r">${b.vac}</td><td class="r">${num(b.fte)}</td><td>${h ? `<button type="button" class="lnk" data-oc="center" data-id="${h.id}">${esc(L3('Voir dans l’organigramme', 'Show in chart', 'Im Organigramm zeigen'))}</button>` : ''}</td></tr>`;
    });
  });
  return `<div class="oc-page"><h2>${esc(L3('Structure de l’entreprise', 'Company structure', 'Unternehmensstruktur'))}</h2><p>${esc(L3('Vue d’ensemble par établissement et par département au ', 'Overview by site and department as of ', 'Überblick nach Standort und Abteilung zum ')) + fmtD(st.asOf)}.</p>
  <table class="oc-t"><thead><tr><th>${esc(L3('Entité', 'Unit', 'Einheit'))}</th><th>${esc(L3('Responsable', 'Head', 'Leitung'))}</th><th class="r">${esc(L3('Effectif', 'Headcount', 'Kopfzahl'))}</th><th class="r">${esc(L3('Postes', 'Positions', 'Stellen'))}</th><th class="r">${esc(L3('Vacants', 'Vacant', 'Unbesetzt'))}</th><th class="r">${FTE()}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function viewDirectory(M) {
  const q = norm(st.dirQ), sites = [...new Set(M.people.map(c => c.site).filter(Boolean))].sort(), svcs = [...new Set(M.people.map(c => c.code_service).filter(Boolean))];
  const list = M.people.filter(c => (st.dirSvc === '*' || c.code_service === st.dirSvc) && (st.dirSite === '*' || c.site === st.dirSite) && (!q || norm(nm(c) + ' ' + poste(c) + ' ' + (c.email || '') + ' ' + (c.matricule || '')).includes(q))).sort((a, b) => String(a.nom).localeCompare(String(b.nom)));
  return `<div class="oc-page"><h2>${esc(L3('Annuaire', 'Directory', 'Verzeichnis'))}</h2><p>${list.length} ${esc(L3('personne(s) au ', 'people as of ', 'Person(en) zum '))}${fmtD(st.asOf)}.</p>
  <div class="oc-filters"><input type="text" data-of="dirQ" value="${esc(st.dirQ)}" placeholder="${esc(L3('Nom, poste, e-mail, matricule…', 'Name, title, email, ID…', 'Name, Stelle, E-Mail, Nr.…'))}" style="width:280px">
  <select data-of="dirSvc"><option value="*">${esc(L3('Tous les départements', 'All departments', 'Alle Abteilungen'))}</option>${svcs.map(v => `<option value="${esc(v)}"${st.dirSvc === v ? ' selected' : ''}>${esc(svcName(v))}</option>`).join('')}</select>
  <select data-of="dirSite"><option value="*">${esc(L3('Tous les sites', 'All sites', 'Alle Standorte'))}</option>${sites.map(v => `<option${st.dirSite === v ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
  ${list.length ? `<table class="oc-t"><thead><tr><th>${esc(L3('Nom', 'Name', 'Name'))}</th><th>${esc(L3('Poste', 'Title', 'Stelle'))}</th><th>${esc(L3('Département', 'Department', 'Abteilung'))}</th><th>${esc(L3('Site', 'Location', 'Standort'))}</th><th>${esc(L3('E-mail', 'Email', 'E-Mail'))}</th><th>${esc(L3('Responsable', 'Manager', 'Vorgesetzte/r'))}</th><th></th></tr></thead><tbody>${list.map(c => { const m = C(mgrId(c)); return `<tr><td><span class="oc-pers">${avatar(c)}<b>${esc(nm(c))}</b></span></td><td>${esc(poste(c))}</td><td>${esc(svcName(c.code_service))}</td><td>${esc(c.site || '—')}</td><td>${c.email ? `<a href="mailto:${esc(c.email)}" style="color:#1F63C6">${esc(c.email)}</a>` : '—'}</td><td>${m ? esc(nm(m)) : '—'}</td><td><button type="button" class="lnk" data-oc="goto" data-id="${M.posOf(c.id)}">${esc(L3('Organigramme', 'Org chart', 'Organigramm'))}</button></td></tr>`; }).join('')}</tbody></table>` : `<div class="oc-empty">${esc(L3('Aucun résultat.', 'No results.', 'Keine Ergebnisse.'))}</div>`}</div>`;
}
function viewResources(M) {
  const ns = [...M.nodes.values()].filter(n => !n.root), vac = ns.filter(n => !n.holder).length;
  const mgrs = ns.filter(n => n.holder && n.kids.length), span = mgrs.length ? mgrs.reduce((s, n) => s + n.kids.length, 0) / mgrs.length : 0;
  const depth = id => { const n = M.nodes.get(id); return n.kids.length ? 1 + Math.max(...n.kids.map(depth)) : 0; };
  const fte = ns.reduce((s, n) => s + n.occ, 0), bud = ns.reduce((s, n) => s + n.fte, 0);
  const k = (v, l) => `<div class="oc-kpi"><b>${v}</b><span>${esc(l)}</span></div>`;
  return `<div class="oc-page"><h2>${esc(L3('Ressources', 'Resources', 'Ressourcen'))}</h2><p>${esc(L3('Indicateurs d’organisation, légende et aide à l’utilisation au ', 'Organisation indicators, legend and help as of ', 'Organisationskennzahlen, Legende und Hilfe zum '))}${fmtD(st.asOf)}.</p>
  <div class="oc-kpis">${k(M.people.length, L3('Collaborateurs actifs', 'Active employees', 'Aktive Mitarbeitende'))}${k(ns.length, L3('Postes', 'Positions', 'Stellen'))}${k(vac, L3('Postes vacants', 'Vacant positions', 'Unbesetzte Stellen'))}${k(num(ns.length ? 100 * vac / ns.length : 0) + ' %', L3('Taux de vacance', 'Vacancy rate', 'Vakanzquote'))}${k(num(fte) + ' / ' + num(bud), FTE() + ' ' + L3('occupés / budgétés', 'filled / budgeted', 'besetzt / budgetiert'))}${k(num(span), L3('Collaborateurs directs par manager (moyenne)', 'Average span of control', 'Ø Führungsspanne'))}${k(depth('ROOT'), L3('Niveaux hiérarchiques', 'Hierarchy levels', 'Hierarchieebenen'))}</div>
  <div class="oc-cards">
  <div class="oc-res"><h3>${esc(L3('Légende', 'Legend', 'Legende'))}</h3><div class="oc-leg"><i class="r"></i>${esc(L3('Entreprise (sommet de l’organigramme)', 'Company (top of chart)', 'Unternehmen (Spitze)'))}</div><div class="oc-leg"><i></i>${esc(L3('Poste occupé', 'Filled position', 'Besetzte Stelle'))}</div><div class="oc-leg"><i class="v"></i>${esc(L3('Poste vacant : offre ouverte ou poste créé non pourvu', 'Vacant: open requisition or unfilled new position', 'Unbesetzt: offene Stelle oder neue Stelle'))}</div><div class="oc-leg"><i class="s"></i>${esc(L3('Poste sélectionné', 'Selected position', 'Ausgewählte Stelle'))}</div><p style="margin-top:10px">${esc(L3('La jauge sous chaque carte compare les ETP occupés aux ETP budgétés du poste (ex. 0,5 / 1 pour un temps partiel).', 'The gauge under each card compares filled to budgeted FTE (e.g. 0.5 / 1 for part-time).', 'Der Balken vergleicht besetzte und budgetierte VZÄ (z. B. 0,5 / 1 bei Teilzeit).'))}</p></div>
  <div class="oc-res"><h3>${esc(L3('Utiliser l’organigramme', 'Using the chart', 'Organigramm verwenden'))}</h3><p>${esc(L3('Cliquez sur une carte pour afficher le détail du poste, sur « postes en dessous » pour déplier une branche, et sur « Remonter d’un niveau » pour revenir au N+1. Faites glisser le fond pour vous déplacer, utilisez − / + pour zoomer.', 'Click a card for details, “positions below” to expand, “Up one level” to go up. Drag the background to pan and use − / + to zoom.', 'Karte anklicken für Details, „Stellen darunter“ zum Aufklappen, „Eine Ebene höher“ zum Zurückgehen. Hintergrund ziehen zum Verschieben, − / + zum Zoomen.'))}</p><p>${esc(L3('La date « À la date du » recalcule l’organigramme tel qu’il était (ou sera) ce jour-là, à partir des dates d’embauche et de sortie.', 'The “As of” date rebuilds the chart as it was (or will be) on that day, from hire and exit dates.', 'Das Stichtagsdatum zeigt die Organisation zum gewählten Tag (Eintritts- und Austrittsdaten).'))}</p></div>
  <div class="oc-res"><h3>${esc(L3('Exports', 'Exports', 'Exporte'))}</h3><p>${esc(L3('Téléchargez la liste des postes ou imprimez l’organigramme affiché (enregistrement possible en PDF).', 'Download the position list or print the displayed chart (save as PDF).', 'Stellenliste herunterladen oder Organigramm drucken (als PDF speichern).'))}</p><div class="oc-acts"><button type="button" class="oc-btn pri" data-oc="csv">${esc(L3('Liste des postes (CSV)', 'Position list (CSV)', 'Stellenliste (CSV)'))}</button><button type="button" class="oc-btn" data-oc="print">${esc(L3('Imprimer / PDF', 'Print / PDF', 'Drucken / PDF'))}</button></div></div>
  <div class="oc-res"><h3>${esc(L3('Droits', 'Permissions', 'Berechtigungen'))}</h3><p>${esc(L3('Tout le monde peut consulter l’organigramme et l’annuaire. Seuls les RH administrateurs créent, pourvoient, libèrent ou suppriment des postes ; chaque action est tracée dans le journal d’audit. Les salaires ne sont jamais affichés.', 'Everyone can view the chart and directory. Only HR admins create, fill, vacate or delete positions; every action is logged. Salaries are never shown.', 'Alle können Organigramm und Verzeichnis einsehen. Nur HR-Admins legen Stellen an, besetzen oder löschen sie; jede Aktion wird protokolliert. Gehälter werden nie angezeigt.'))}</p></div>
  </div></div>`;
}

function suggest() {
  const q = norm(st.q).trim(); if (q.length < 2) { st.sug = []; return; }
  const M = model(), out = [];
  M.nodes.forEach(n => { if (n.root || !inScope(M, n.id)) return; const hay = st.by === 'people' ? (n.holder ? nm(n.holder) + ' ' + (n.holder.matricule || '') : '') : st.by === 'code' ? n.code : n.title + ' ' + svcName(n.svc); if (norm(hay).includes(q)) out.push(n); });
  st.sug = out.slice(0, 12);
}
function csv(rows, name) {
  const s = '﻿' + rows.map(r => r.map(v => { v = String(v ?? ''); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\r\n');
  window.__EUN_SAVE(name, new Blob([s], { type: 'text/csv;charset=utf-8' }));
}
function exportPositions() {
  const M = model(), rows = [[L3('Code poste', 'Position code', 'Stellencode'), L3('Intitulé', 'Title', 'Bezeichnung'), L3('Département', 'Department', 'Abteilung'), L3('Site', 'Location', 'Standort'), L3('Classification', 'Grade', 'Einstufung'), L3('Titulaire', 'Incumbent', 'Inhaber/in'), L3('Matricule', 'Employee ID', 'Personalnr.'), FTE() + ' ' + L3('occupés', 'filled', 'besetzt'), FTE() + ' ' + L3('budgétés', 'budgeted', 'budgetiert'), L3('Poste N+1', 'Reports to position', 'Übergeordnete Stelle'), L3('Titulaire N+1', 'Manager', 'Vorgesetzte/r'), L3('Statut', 'Status', 'Status')]];
  M.nodes.forEach(n => { if (n.root || !inScope(M, n.id)) return; const p = M.nodes.get(n.parent); rows.push([n.code, n.title, svcName(n.svc), n.site || '', n.classif || '', n.holder ? nm(n.holder) : '', n.holder ? n.holder.matricule || '' : '', String(n.occ).replace('.', ','), String(n.fte).replace('.', ','), p && !p.root ? p.code : '', p && p.holder ? nm(p.holder) : '', n.holder ? L3('Occupé', 'Filled', 'Besetzt') : n.offer ? L3('Vacant – recrutement ouvert', 'Vacant – open requisition', 'Unbesetzt – offene Stelle') : L3('Vacant', 'Vacant', 'Unbesetzt')]); });
  csv(rows, 'organigramme-postes-' + st.asOf + '.csv');
  audit('Export de l’organigramme des postes (' + st.asOf + ')');
}
function exportDirectory() {
  const M = model(), rows = [[L3('Nom', 'Last name', 'Nachname'), L3('Prénom', 'First name', 'Vorname'), L3('Poste', 'Title', 'Stelle'), L3('Département', 'Department', 'Abteilung'), L3('Site', 'Location', 'Standort'), L3('E-mail', 'Email', 'E-Mail'), L3('Responsable', 'Manager', 'Vorgesetzte/r')]];
  const SC = scopeSet(M), okP = c => !SC || [...SC].some(id => { const n = M.nodes.get(id); return n && n.holder && n.holder.id == c.id; });
  M.people.filter(okP).forEach(c => rows.push([c.nom, c.prenom, poste(c), svcName(c.code_service), c.site || '', c.email || '', nm(C(mgrId(c)))]));
  csv(rows, 'annuaire-' + st.asOf + '.csv');
}

/* ---------------- vue organigramme ---------------- */
function viewChart(M) {
  if (!M.nodes.has(st.focus)) st.focus = 'ROOT';
  const SC = scopeSet(M); if (SC && !SC.has(st.focus)) st.focus = SC.me || 'ROOT';
  if (st.tab === 'people' && st.focus !== 'ROOT' && !M.nodes.get(st.focus).holder) st.focus = 'ROOT';
  const f = M.nodes.get(st.focus);
  const up = f.root || (SC && st.focus === SC.me) ? '' : `<div class="oc-up"><button type="button" data-oc="up">▲ ${esc(L3('Remonter d’un niveau', 'Up one level', 'Eine Ebene höher'))}</button><i></i></div>`;
  const qv = st.pop && M.nodes.has(st.pop) ? quickView(M, M.nodes.get(st.pop)) : '';
  const cm = st.cm && M.nodes.has(st.cm) ? `<div class="oc-cm" id="oc-cm">${actionsMenu(M, st.cm)}</div>` : '';
  return `<div class="oc-body"><div class="oc-canvas" id="oc-canvas"><div class="oc-zoom" id="oc-zoom" style="zoom:${st.zoom}">${up}<div class="oc-tree"><ul>${branch(M, st.focus, 0)}</ul></div></div></div>${qv}${cm}</div>`;
}
function placeFloating() {
  const place = (el, id, w) => { if (!el) return; const card = document.querySelector(`#oc-canvas .oc-card[data-id="${id}"]`); const vw = window.innerWidth, vh = window.innerHeight; let x = vw / 2 - w / 2, y = 150; if (card) { const r = card.getBoundingClientRect(); x = r.right + 10; if (x + w > vw - 10) x = r.left - w - 10; if (x < 10) x = Math.max(10, Math.min(vw - w - 10, r.left)); y = Math.max(130, Math.min(r.top, vh - Math.min(el.offsetHeight, vh - 150) - 10)); } el.style.left = x + 'px'; el.style.top = y + 'px'; };
  place(document.getElementById('oc-qv'), st.pop, 410);
  const cm = document.getElementById('oc-cm'); if (cm) { const b = document.querySelector(`#oc-canvas .oc-card[data-id="${st.cm}"] .dots`); if (b) { const r = b.getBoundingClientRect(); let x = r.left, y = r.bottom + 4; if (x + 290 > window.innerWidth) x = window.innerWidth - 300; if (y + cm.offsetHeight > window.innerHeight - 10) y = Math.max(10, r.top - cm.offsetHeight - 4); cm.style.left = x + 'px'; cm.style.top = y + 'px'; } else st.cm = null; }
}

/* ---------------- rendu : page ---------------- */
function paint(keepScroll) {
  if (!st.open) return;
  if (!user()) { closeOC(); return; }
  ensureCss();
  let o = document.getElementById('eun-oc');
  if (!o) { o = document.createElement('div'); o.id = 'eun-oc'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', L3('Organigramme', 'Org chart', 'Organigramm')); document.body.appendChild(o); }
  const cv = document.getElementById('oc-canvas'), sx = cv ? cv.scrollLeft : 0, sy = cv ? cv.scrollTop : 0;
  const qvEl = document.getElementById('oc-qv'), qsy = qvEl ? qvEl.scrollTop : 0;
  const act = document.activeElement, actOf = act && act.getAttribute && act.getAttribute('data-of'), selS = act && act.selectionStart;
  if (isMgrOnly() && !['people', 'pos'].includes(st.tab)) st.tab = 'people';
  const col = isCol(); if (col) { if (st.tab !== 'people') st.tab = 'people'; st.mg = null; st.det = null; st.modal = null; st.cm = null; st.qact = false; if (st.pop && !isMe(model().nodes.get(st.pop))) st.pop = null; }
  const M = model(), rh = isRH(), chart = !st.mg && (st.tab === 'pos' || st.tab === 'people');
  const TABS0 = [['people', L3('Organigramme', 'Org chart', 'Organigramm')], ['pos', L3('Organigramme des postes', 'Position org chart', 'Stellenorganigramm')], ['struct', L3('Structure de l’entreprise', 'Company structure', 'Unternehmensstruktur')], ['dir', L3('Annuaire', 'Directory', 'Verzeichnis')], ['res', L3('Ressources', 'Resources', 'Ressourcen')]], TABS = col ? TABS0.slice(0, 1) : isMgrOnly() ? TABS0.slice(0, 2) : TABS0;
  const pop = st.menu === 'eye' ? `<div class="oc-pop" role="menu"><h4>${esc(L3('Afficher sur les cartes', 'Show on cards', 'Auf Karten anzeigen'))}</h4>${[['code', L3('Code poste', 'Position code', 'Stellencode')], ['svc', L3('Organisation et famille', 'Organisation and family', 'Organisation und Familie')], ['site', L3('Sous-famille', 'Sub family', 'Unterfamilie')], ['classif', L3('Classification', 'Grade', 'Einstufung')], ['contrat', L3('Type de contrat', 'Contract type', 'Vertragsart')], ['holder', L3('Titulaire', 'Incumbent', 'Stelleninhaber/in')], ['fte', FTE()], ['below', L3('Compteur « en dessous »', '“Below” counter', 'Zähler „darunter“')]].map(([k2, l]) => `<label><input type="checkbox" data-of="show.${k2}"${st.show[k2] ? ' checked' : ''}> ${esc(l)}</label>`).join('')}<h4 style="margin-top:10px">${esc(L3('Déplier', 'Expand', 'Aufklappen'))}</h4><button type="button" class="lnk" data-oc="expall">${esc(L3('Déplier un niveau de plus', 'Expand one more level', 'Eine Ebene mehr'))}</button><button type="button" class="lnk" data-oc="collapse">${esc(L3('Tout replier', 'Collapse all', 'Alles einklappen'))}</button></div>`
    : st.menu === 'exp' ? `<div class="oc-pop" role="menu"><h4>${esc(L3('Exporter', 'Export', 'Exportieren'))}</h4><button type="button" class="lnk" data-oc="csv">${esc(L3('Liste des postes (CSV, Excel)', 'Position list (CSV, Excel)', 'Stellenliste (CSV, Excel)'))}</button><button type="button" class="lnk" data-oc="csvdir">${esc(L3('Annuaire (CSV, Excel)', 'Directory (CSV, Excel)', 'Verzeichnis (CSV, Excel)'))}</button><button type="button" class="lnk" data-oc="print">${esc(L3('Imprimer l’organigramme affiché / PDF', 'Print displayed chart / PDF', 'Angezeigtes Organigramm drucken / PDF'))}</button></div>` : '';
  const sug = st.sug.length ? `<div class="oc-sug" role="listbox">${st.sug.map(n => `<button type="button" role="option" data-oc="pick" data-id="${n.id}">${avatar(n.holder)}<span>${esc(st.by === 'people' ? (n.holder ? nm(n.holder) : '') : n.title)}<small>${esc(st.by === 'people' ? n.title : (n.holder ? nm(n.holder) : L3('Vacant', 'Vacant', 'Unbesetzt')) + ' · ' + n.code)} · ${esc(svcName(n.svc))}</small></span></button>`).join('')}</div>` : '';
  o.innerHTML = `<div class="oc-top">${window.__EUN_MENU ? window.__EUN_MENU.html('oc', { oc: st.tab }) : ''}<button type="button" class="oc-logo oc-home" data-oc="home" title="${esc(L3('Retour à la page d’accueil', 'Back to home page', 'Zur Startseite'))}"><i>E</i>Eunomia</button><span class="sep"></span><h1>${esc(L3('Informations entreprise', 'Company info', 'Unternehmensinfo'))}</h1>
    <div class="oc-gs"><input type="text" data-of="gq" placeholder="${esc(L3('Rechercher une personne ou un poste', 'Search people or positions', 'Personen oder Stellen suchen'))}" aria-label="${esc(L3('Rechercher', 'Search', 'Suchen'))}">${IC.srch}</div>
    ${col || isMgrOnly() ? '' : `<button type="button" class="oc-close" data-oc="deck">▶ ${esc(L3('Présentation', 'Presentation', 'Präsentation'))}</button>`}
    ${col ? '' : `<button type="button" class="oc-close" data-oc="classic" title="${esc(L3('Organigramme d’origine, avec les demandes de création de poste et leur circuit de validation', 'Original chart with position requests and approval workflow', 'Ursprüngliches Organigramm mit Stellenanträgen'))}">${esc(L3('Demandes de poste', 'Position requests', 'Stellenanträge'))}</button>`}
</div>
  <div class="oc-tabs" role="tablist">${TABS.map(([k2, l]) => `<button type="button" role="tab" aria-selected="${st.tab === k2 && !st.mg}" class="${st.tab === k2 ? 'on' : ''}" data-oc="tab" data-id="${k2}">${esc(l)}</button>`).join('')}${isCol() ? `<span class="oc-ro" style="margin:auto 0 auto auto" title="${esc(L3('Vous pouvez consulter l’organigramme sans le modifier ni ouvrir la fiche de vos collègues.', 'You can view the org chart without editing it or opening colleagues’ profiles.', 'Nur Ansicht.'))}">👁 ${esc(L3('Consultation seule', 'View only', 'Nur Ansicht'))}</span>` : ''}</div>
  ${st.mg ? '' : `<div class="oc-bar">
    ${chart ? `<label>${esc(L3('Rechercher par', 'Search by', 'Suchen nach'))}<select data-of="by"><option value="people"${st.by === 'people' ? ' selected' : ''}>${esc(L3('Personnes', 'People', 'Personen'))}</option><option value="pos"${st.by === 'pos' ? ' selected' : ''}>${esc(L3('Postes', 'Positions', 'Stellen'))}</option><option value="code"${st.by === 'code' ? ' selected' : ''}>${esc(L3('Code poste', 'Position code', 'Stellencode'))}</option></select></label>
    <label>${esc(L3('Service', 'Department', 'Abteilung'))}<select data-of="svc" aria-label="${esc(L3('Filtrer par service', 'Filter by department', 'Nach Abteilung filtern'))}"><option value="">${esc(L3('Tous les services', 'All departments', 'Alle Abteilungen'))}</option>${[...new Set([...M.nodes.values()].filter(n => !n.root && n.svc && inScope(M, n.id)).map(n => n.svc))].sort((a, b) => svcName(a).localeCompare(svcName(b))).map(k => `<option value="${esc(k)}"${st.svc === k ? ' selected' : ''}>${esc(svcName(k))} · ${[...M.nodes.values()].filter(n => !n.root && n.svc === k && inScope(M, n.id) && (st.tab !== 'people' || n.holder)).length}</option>`).join('')}</select></label>
    <label>${esc(L3('Rechercher', 'Search', 'Suchen'))}<span class="oc-srch"><input type="text" data-of="q" value="${esc(st.q)}" placeholder="${esc(L3('Rechercher dans l’organigramme', 'Search org chart', 'Im Organigramm suchen'))}" autocomplete="off">${sug}</span></label>` : ''}
    <span class="oc-sp"></span>
    <label>${esc(L3('À la date du', 'As of', 'Stichtag'))}<input type="date" data-of="asOf" value="${st.asOf}"></label>
    ${chart ? `<button type="button" class="oc-ic" data-oc="zout" title="${esc(L3('Zoom arrière', 'Zoom out', 'Verkleinern'))}"${st.zoom <= 0.3 ? ' disabled' : ''}>${IC.minus}</button><span class="oc-zv">${Math.round(st.zoom * 100)} %</span><button type="button" class="oc-ic" data-oc="zin" title="${esc(L3('Zoom avant', 'Zoom in', 'Vergrößern'))}"${st.zoom >= 1.6 ? ' disabled' : ''}>${IC.plus}</button><button type="button" class="oc-ic" data-oc="zfit" title="${esc(L3('Ajuster à l’écran', 'Fit to screen', 'An Bildschirm anpassen'))}">${IC.fit}</button>
    <button type="button" class="oc-ic" data-oc="menu" data-id="eye" title="${esc(L3('Options d’affichage', 'Display options', 'Anzeigeoptionen'))}" aria-haspopup="true">${IC.eye}${st.menu === 'eye' ? pop : ''}</button>` : ''}
    ${col ? '' : `<button type="button" class="oc-ic" data-oc="aLower" data-id="${esc(st.pop || st.sel || st.focus)}" title="${esc(rh ? L3('Créer un poste', 'Add position', 'Stelle anlegen') : L3('Réservé aux RH', 'HR only', 'Nur HR'))}"${rh ? '' : ' disabled'}>${IC.addPos}</button>
    <button type="button" class="oc-ic" data-oc="aAdd" data-id="${esc(st.pop || st.sel || '')}" title="${esc(rh ? L3('Ajouter un collaborateur à un poste', 'Add employee to a position', 'Mitarbeitende/n zuordnen') : L3('Réservé aux RH', 'HR only', 'Nur HR'))}"${rh ? '' : ' disabled'}>${IC.addPer}</button>
    <button type="button" class="oc-ic" data-oc="menu" data-id="exp" title="${esc(L3('Exporter', 'Export', 'Exportieren'))}" aria-haspopup="true">${IC.exp}${st.menu === 'exp' ? pop : ''}</button>`}
    <button type="button" class="oc-ic" data-oc="full" title="${esc(L3('Plein écran', 'Full screen', 'Vollbild'))}">${IC.full}</button>
  </div>`}
  ${st.mg ? viewManage() : chart ? viewChart(M) : st.tab === 'struct' ? viewStructure(M) : st.tab === 'dir' ? viewDirectory(M) : viewResources(M)}`;
  const ncv = document.getElementById('oc-canvas');
  if (ncv && keepScroll) { ncv.scrollLeft = sx; ncv.scrollTop = sy; }
  else if (ncv) centerOn(st.hl || st.sel || st.focus);
  placeFloating(); const nq = document.getElementById('oc-qv'); if (nq) nq.scrollTop = qsy;
  if (actOf) { const el = o.querySelector(`[data-of="${actOf}"]`); if (el) { el.focus(); try { if (selS != null) el.setSelectionRange(selS, selS); } catch (e) {} } }
  paintModal(); detailModal();
}
function centerOn(id) {
  requestAnimationFrame(() => {
    const cv = document.getElementById('oc-canvas'); if (!cv) return;
    const el = cv.querySelector(`[data-id="${id}"].oc-card`) || cv.querySelector('.oc-card');
    if (!el) return;
    const r = el.getBoundingClientRect(), c = cv.getBoundingClientRect();
    cv.scrollLeft += (r.left + r.width / 2) - (c.left + c.width / 2);
    cv.scrollTop += Math.max(0, r.top - c.top - 60);
    placeFloating();
  });
}
function pathTo(M, id) { const out = []; let n = M.nodes.get(id); while (n && !n.root) { out.unshift(n.parent); n = M.nodes.get(n.parent); } return out; }
function goto(id, select = true) {
  const M = model(); if (!M.nodes.has(id)) return;
  st.mg = null;
  if (st.tab !== 'pos' && st.tab !== 'people') st.tab = 'pos';
  if (st.tab === 'people' && !M.nodes.get(id).holder) st.tab = 'pos';
  const n = M.nodes.get(id), path = pathTo(M, id);
  st.focus = n.root ? 'ROOT' : (path.length >= 2 ? path[path.length - 2] : 'ROOT');
  if (st.tab === 'people' && st.focus !== 'ROOT' && !M.nodes.get(st.focus).holder) st.focus = 'ROOT';
  path.forEach(p => st.exp.add(p));
  if (select) st.sel = id; st.hl = id; st.q = ''; st.sug = []; st.menu = null; st.cm = null; st.pop = null; st.qact = false;
  paint(false);
  setTimeout(() => { st.hl = null; }, 3500);
}
function openOC(tab) { if (typeof tab === 'string' && tab) st.tab = tab; st.open = true; st.menu = null; st.modal = null; st.det = null; st.mg = null; st.pop = null; st.cm = null;
  /* manager et collaborateur : l'organigramme s'ouvre déplié sur leur propre place (équipe visible d'emblée) */
  try { if (isMgrOnly() || isCol()) { const M = model(), u = user(), mine = u && [...M.nodes.values()].find(n => !n.root && n.holder && n.holder.id == u.id);
    if (mine) { if (isCol()) { st.tab = 'people'; return goto(mine.id, false); } st.focus = mine.id; st.exp.add(mine.id); } } } catch (e) {}
  paint(false); }
function closeOC() { st.open = false; st.modal = null; st.det = null; st.mg = null; st.pop = null; st.cm = null; ['eun-oc', 'eun-oc-modal', 'eun-oc-det'].forEach(id => { const n = document.getElementById(id); if (n) n.remove(); }); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }

/* ---------------- événements ---------------- */
document.addEventListener('click', ev => {
  const nav = ev.target.closest('[data-eun-oc]');
  if (nav) { ev.preventDefault(); ev.stopPropagation(); openOC(); return; }
  if (!st.open) return;
  if (ev.target.id === 'eun-oc-modal') { st.modal = null; paintModal(); return; }
  if (ev.target.id === 'eun-oc-det') { st.det = null; detailModal(); return; }
  const a = ev.target.closest('#eun-oc [data-oc], #eun-oc-modal [data-oc], #eun-oc-det [data-oc]');
  if (!a) {
    let ch = false;
    if (st.menu && !ev.target.closest('.oc-pop')) { st.menu = null; ch = true; }
    if (st.sug.length && !ev.target.closest('.oc-srch')) { st.sug = []; ch = true; }
    if (st.cm && !ev.target.closest('#oc-cm')) { st.cm = null; ch = true; }
    if (st.qact && !ev.target.closest('.oc-qv .act')) { st.qact = false; ch = true; }
    if (ch) paint(true); return;
  }
  if (a.closest('.oc-pop') && a.tagName === 'LABEL') return;
  if (a.tagName === 'SELECT') return;
  const act = a.getAttribute('data-oc'), id = a.getAttribute('data-id');
  if (isCol()) {
    const BLOCK = ['cmenu', 'qact', 'aDet', 'aInc', 'aMg', 'aLower', 'aSame', 'aCopy', 'aAdd', 'delpos', 'deck', 'classic', 'csv', 'csvdir', 'mnew', 'maddgo', 'addKind', 'mgIns', 'mgSel', 'dEdit', 'dSave', 'print'];
    if (act === 'menu' && id !== 'eye') { ev.preventDefault(); return; }
    if (BLOCK.includes(act)) { ev.preventDefault(); return; }
    if (act === 'tab' && id !== 'people') { ev.preventDefault(); return; }
    if (act === 'sel') { const n = model().nodes.get(id); if (n && !n.root && !isMe(n)) { st.sel = id; st.pop = null; st.menu = null; paint(true); try { E().toast(L3('Organigramme en consultation : la fiche de vos collègues n’est pas accessible depuis votre profil.', 'Read-only org chart: colleagues’ profiles are not available to you.', 'Nur Ansicht: Profile von Kolleg/innen sind nicht zugänglich.'), 'w'); } catch (e2) {} return; } }
  }
  if (isMgrOnly()) {
    if (act === 'deck' || (act === 'tab' && !['people', 'pos'].includes(id))) { ev.preventDefault(); return; }
    if (['sel', 'goto', 'pick', 'center', 'cmenu', 'aDet', 'aInc', 'aMg'].includes(act) && id && id !== 'ROOT' && !inScope(model(), id)) { ev.preventDefault(); try { E().toast(L3('Hors de votre périmètre : vous ne voyez que votre équipe.', 'Outside your scope: you only see your team.', 'Außerhalb Ihres Bereichs.'), 'w'); } catch (e2) {} return; }
  }
  const keep = ['qact', 'qsec', 'cmenu'];
  if (!keep.includes(act)) st.qact = false;
  switch (act) {
    case 'close': closeOC(); break;
    case 'home': closeOC(); try { E().S.f = E().S.f || {}; E().go('accueil'); } catch (e) {} break;
    case 'classic': closeOC(); try { E().go('orga'); } catch (e) {} break;
    case 'tab': st.tab = id; st.mg = null; st.menu = null; st.sug = []; st.pop = null; st.cm = null; paint(false); break;
    case 'sel': if (ev.target.closest('.dots')) break;
      if (isRH()) { const n0 = model().nodes.get(id); if (n0 && !n0.root && n0.holder) { closeOC(); try { E().go('fiche', n0.holder.id); } catch (e2) {} break; } }
      st.sel = id; st.pop = id; st.cm = null; st.qact = false; st.menu = null; paint(true); break;
    case 'cmenu': st.cm = st.cm === id ? null : id; st.pop = null; paint(true); break;
    case 'qact': st.qact = !st.qact; paint(true); break;
    case 'qclose': st.pop = null; paint(true); break;
    case 'qsec': st.qsec[id] = !st.qsec[id]; paint(true); break;
    case 'tog': if (st.exp.has(id)) st.exp.delete(id); else st.exp.add(id); paint(true); break;
    case 'up': { const M = model(), f = M.nodes.get(st.focus); let p = f && f.parent || 'ROOT'; if (st.tab === 'people') while (p !== 'ROOT' && !M.nodes.get(p).holder) p = M.nodes.get(p).parent; st.exp.add(p); st.hl = st.focus; st.focus = p; st.pop = null; paint(false); setTimeout(() => { st.hl = null; }, 3500); break; }
    case 'center': st.mg = null; if (st.tab !== 'pos' && st.tab !== 'people') st.tab = 'pos'; st.focus = id; st.exp.add(id); st.sel = id; st.cm = null; st.pop = null; paint(false); break;
    case 'goto': case 'pick': goto(id); break;
    case 'zin': st.zoom = Math.min(1.6, Math.round((st.zoom + 0.1) * 10) / 10); st.pop = null; paint(true); break;
    case 'zout': st.zoom = Math.max(0.3, Math.round((st.zoom - 0.1) * 10) / 10); st.pop = null; paint(true); break;
    case 'zfit': { const cv = document.getElementById('oc-canvas'), z = document.getElementById('oc-zoom'); if (cv && z) { const w = z.scrollWidth, h = z.scrollHeight; st.zoom = Math.max(0.3, Math.min(1.2, Math.floor(Math.min(cv.clientWidth / w, cv.clientHeight / h) * 10) / 10 || 0.3)); } st.pop = null; paint(false); break; }
    case 'menu': st.menu = st.menu === id ? null : id; paint(true); break;
    case 'expall': { const M = model(); const deep = []; const walk = k => { if (st.exp.has(k)) kidsOf(M, k).forEach(walk); else deep.push(k); }; walk(st.focus); deep.forEach(k => st.exp.add(k)); st.menu = null; paint(true); break; }
    case 'collapse': st.exp = new Set([st.focus]); st.menu = null; paint(false); break;
    case 'csv': st.menu = null; exportPositions(); paint(true); break;
    case 'csvdir': st.menu = null; exportDirectory(); paint(true); break;
    case 'deck': deckOrgShow(); break;
    case 'print': st.menu = null; paint(true); setTimeout(() => window.print(), 50); break;
    case 'full': { const o = document.getElementById('eun-oc'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (o && o.requestFullscreen) o.requestFullscreen().catch(() => toast(L3('Plein écran indisponible dans ce navigateur.', 'Full screen unavailable.', 'Vollbild nicht verfügbar.'), 'w')); break; }
    // actions sur un poste
    case 'aInc': st.cm = null; fm = { pos: id }; st.modal = 'inc'; paintModal(); paint(true); break;
    case 'aLower': openNew(id || st.focus, 'lower'); paint(true); break;
    case 'aSame': openNew(id, 'same'); paint(true); break;
    case 'aCopy': openNew(id, 'copy'); paint(true); break;
    case 'aAdd': { if (!isRH()) break; const M = model(); let pid = id && M.nodes.has(id) && id !== 'ROOT' ? id : ''; if (!pid) { const v = [...M.nodes.values()].find(n => !n.root && n.occ + 1e-9 < n.fte); pid = v ? v.id : ''; } if (!pid) { toast(L3('Sélectionnez d’abord un poste dans l’organigramme.', 'Select a position first.', 'Bitte zuerst eine Stelle wählen.'), 'w'); break; } fm = { pos: pid, kind: 'ex', du: TODAY(), taux: 1, sync: true }; st.cm = null; st.modal = 'add'; paintModal(); paint(true); break; }
    case 'addKind': fm.kind = id; paintModal(); break;
    case 'maddgo': addToPos(); break;
    case 'aDet': st.cm = null; st.det = { id, edit: false, draft: {} }; detailModal(); paint(true); break;
    case 'aMg': st.cm = null; st.pop = null; st.det = null; st.mg = { id, sel: 0 }; paint(false); { const mg = document.querySelector('#eun-oc .oc-mg'); if (mg) mg.scrollTop = 0; } break;
    case 'mgBack': st.mg = null; paint(false); break;
    case 'mgSel': st.mg.sel = +id; paint(true); break;
    case 'mgIns': st.det = { id, edit: true, draft: { du: TODAY() }, fromMg: true }; detailModal(); break;
    case 'dEdit': st.det.edit = true; st.det.draft = { du: TODAY() }; detailModal(); break;
    case 'dCancel': if (st.det.fromMg) st.det = null; else { st.det.edit = false; st.det.draft = {}; } detailModal(); break;
    case 'dClose': st.det = null; detailModal(); break;
    case 'dSave': saveDetail(id, !!st.det.fromMg); break;
    case 'delpos': delPos(id); break;
    case 'mclose': st.modal = null; paintModal(); break;
    case 'mnew': createPos(); break;
  }
}, true);
let qT = null;
document.addEventListener('input', ev => {
  if (!st.open) return;
  const df = ev.target.closest('#eun-oc-det [data-df]'); if (df && st.det) { st.det.draft[df.getAttribute('data-df')] = df.value; return; }
  const mf = ev.target.closest('#eun-oc-modal [data-mf]'); if (mf) { fm[mf.getAttribute('data-mf')] = mf.type === 'checkbox' ? mf.checked : mf.value; return; }
  const f = ev.target.closest('#eun-oc [data-of]'); if (!f) return;
  const k = f.getAttribute('data-of');
  if (k === 'q') { st.q = f.value; clearTimeout(qT); qT = setTimeout(() => { suggest(); paint(true); }, 120); }
  else if (k === 'gq') { st.by = 'people'; st.q = f.value; st.mg = null; if (st.tab !== 'pos' && st.tab !== 'people') st.tab = 'pos'; clearTimeout(qT); qT = setTimeout(() => { suggest(); paint(true); const i = document.querySelector('#eun-oc [data-of="q"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 150); }
  else if (k === 'dirQ') { st.dirQ = f.value; clearTimeout(qT); qT = setTimeout(() => paint(true), 150); }
});
document.addEventListener('change', ev => {
  if (!st.open) return;
  const df = ev.target.closest('#eun-oc-det [data-df]'); if (df && st.det) { st.det.draft[df.getAttribute('data-df')] = df.value; if (df.getAttribute('data-df') === 'du') detailModal(); return; }
  const mf = ev.target.closest('#eun-oc-modal [data-mf]'); if (mf) { fm[mf.getAttribute('data-mf')] = mf.type === 'checkbox' ? mf.checked : mf.value; return; }
  const f = ev.target.closest('#eun-oc [data-of]'); if (!f) return;
  const k = f.getAttribute('data-of');
  if (k.startsWith('show.')) { st.show[k.slice(5)] = f.checked; paint(true); }
  else if (k === 'by') { st.by = f.value; suggest(); paint(true); }
  else if (k === 'svc') { st.svc = f.value; st.focus = 'ROOT'; st.pop = null; st.cm = null; if (st.svc) { const M = model(); M.nodes.forEach((n, id) => { if (n.root || n.svc === st.svc) st.exp.add(id); }); } paint(false); }
  else if (k === 'asOf') { if (/^\d{4}-\d{2}-\d{2}$/.test(f.value)) { st.asOf = f.value; st.pop = null; st.cm = null; paint(false); } }
  else if (k === 'dirSvc' || k === 'dirSite') { st[k] = f.value; paint(true); }
  else if (k === 'mgAct') { const rid = f.getAttribute('data-id'), v = f.value; f.value = ''; if (!isRH() || !st.mg) return; const H = hist()[st.mg.id] || [], r = H.find(x => x.id === rid); if (!r) return; if (v === 'del') { if (!confirmInline('rec' + rid)) return; r.deleted = true; audit('Enregistrement du ' + r.du + ' supprimé sur le poste ' + st.mg.id); save(); st.mg.sel = 0; toast(L3('Enregistrement supprimé.', 'Record deleted.', 'Datensatz gelöscht.')); paint(true); } else if (v === 'edit') { r.deleted = true; st.det = { id: st.mg.id, edit: true, draft: Object.assign({ du: r.du }, r.ch), fromMg: true, restore: rid }; detailModal(); } }
});
document.addEventListener('keydown', ev => {
  if (!st.open) return;
  if (ev.key === 'Escape') { if (st.det) { if (st.det.restore) { const r = (hist()[st.det.id] || []).find(x => x.id === st.det.restore); if (r) r.deleted = false; } st.det = null; detailModal(); } else if (st.modal) { st.modal = null; paintModal(); } else if (st.cm || st.qact) { st.cm = null; st.qact = false; paint(true); } else if (st.pop) { st.pop = null; paint(true); } else if (st.menu || st.sug.length) { st.menu = null; st.sug = []; paint(true); } else if (st.mg) { st.mg = null; paint(false); } else closeOC(); return; }
  const card = ev.target.closest && ev.target.closest('#eun-oc .oc-card[data-oc], #eun-oc .oc-hist .it');
  if (card && (ev.key === 'Enter' || ev.key === ' ') && ev.target === card) { ev.preventDefault(); card.click(); }
  if (ev.key === 'Enter' && ev.target.getAttribute && ev.target.getAttribute('data-of') === 'q' && st.sug.length) { ev.preventDefault(); goto(st.sug[0].id); }
});
let drag = null;
document.addEventListener('mousedown', ev => { const cv = ev.target.closest && ev.target.closest('#oc-canvas'); if (!cv || ev.button !== 0 || ev.target.closest('.oc-card,button,.oc-more')) return; drag = { cv, x: ev.clientX, y: ev.clientY, l: cv.scrollLeft, t: cv.scrollTop }; cv.classList.add('drag'); });
document.addEventListener('mousemove', ev => { if (!drag) return; drag.cv.scrollLeft = drag.l - (ev.clientX - drag.x); drag.cv.scrollTop = drag.t - (ev.clientY - drag.y); placeFloating(); });
document.addEventListener('mouseup', () => { if (drag) { drag.cv.classList.remove('drag'); drag = null; } });
document.addEventListener('scroll', ev => { if (st.open && ev.target && ev.target.id === 'oc-canvas') placeFloating(); }, true);
window.addEventListener('resize', () => { if (st.open) placeFloating(); });
document.addEventListener('wheel', ev => { const cv = ev.target.closest && ev.target.closest('#oc-canvas'); if (!cv || !(ev.ctrlKey || ev.metaKey)) return; ev.preventDefault(); st.zoom = Math.max(0.3, Math.min(1.6, Math.round((st.zoom + (ev.deltaY < 0 ? 0.1 : -0.1)) * 10) / 10)); paint(true); }, { passive: false });

/* ---------------- entrée dans le menu de l'application ---------------- */
function injectNav() {
  if (!user()) { if (st.open) closeOC(); return; }
  const navs = [...document.querySelectorAll('button.nv')]; if (!navs.length) return;
  // si l'application a déjà une entrée « Organigramme », elle ouvre cette vue
  const existing = navs.find(b => !b.hasAttribute('data-eun-oc') && (b.dataset.v === 'orga' || /organigram|org chart|organigramm/i.test(b.textContent)));
  if (existing) { existing.setAttribute('data-eun-oc', '1'); return; }
  return; // on n'ajoute jamais d'entrée : seule l'entrée « Organigramme » d'origine ouvre cette vue
}
function boot() {
  if (!window.__EUN) return false;
  if (window.__EUN_MENU) window.__EUN_MENU.onRepaint('oc', () => paint(true));
  window.addEventListener('eun:render', () => { injectNav(); if (st.open) paint(true); });
  new MutationObserver(() => { const b = document.querySelector('button.nv[data-eun-oc] span:last-child'); if (b && !b.parentElement.querySelector('.ic-keep')) b.textContent = L3('Organigramme', 'Org chart', 'Organigramm'); if (st.open) paint(true); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  injectNav();
  return true;
}
if (!boot()) { let n = 0; const t = setInterval(() => { if (boot() || ++n > 100) clearInterval(t); }, 100); }
/* ---------------- présentation « Aurora » de l'organisation ---------------- */
function deckOrg() {
  const X = window.__EUN_DECK; if (!X || !X.Deck) return null;
  const { E, C: TC, nf, pc } = X, d = st.asOf, M = model(d), N = [...M.nodes.values()].filter(n => !n.root), P = M.people;
  const vac = N.filter(n => !n.holders.length || n.occ + 1e-9 < n.fte), mgr = N.filter(n => n.holder && M.nodes.get(n.id).kids.length), spans = mgr.map(n => ({ n, k: peopleKids(M, n.id).length })).sort((a, b) => b.k - a.k);
  const depth = id => { let k = 0, p = M.nodes.get(id); while (p && !p.root) { k++; p = M.nodes.get(p.parent); } return k; }, maxD = Math.max(0, ...N.map(n => depth(n.id)));
  const by = (f, L) => { const m = {}; L.forEach(x => { const k = f(x); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const avgSpan = spans.length ? spans.reduce((s, x) => s + x.k, 0) / spans.length : 0, occ = N.length ? (N.length - vac.length) / N.length * 100 : 0;
  const SECS = [{ key: 'str', t: L3('Structure', 'Structure', 'Struktur'), d: L3('Effectifs, postes et niveaux hiérarchiques', 'Headcount, positions and layers', 'Stellen und Ebenen') }, { key: 'mgt', t: L3('Management', 'Management', 'Führung'), d: L3('Taux d’encadrement et périmètres', 'Spans of control', 'Führungsspannen') }, { key: 'vac', t: L3('Postes vacants', 'Vacancies', 'Vakanzen'), d: L3('Postes à pourvoir et ancienneté de la vacance', 'Open positions and vacancy age', 'Offene Stellen') }];
  const Dk = X.Deck({ L: L3, accent: '#10B981', accent2: '#06B6D4', module: L3('Organisation', 'Organisation', 'Organisation') + ' · ' + company(), sections: SECS, source: L3('Source : organigramme des postes Eunomia, au ', 'Source: Eunomia position chart, as of ', 'Quelle: Stellenplan, Stand ') + new Date(d + 'T12:00').toLocaleDateString('fr-FR') });
  const A = Dk.acc, A2 = Dk.acc2, Pl = X.PAL;
  Dk.cover({ title: L3('Organisation : ', 'Organisation: ', 'Organisation: ') + nf(N.length) + L3(' postes, ', ' positions, ', ' Stellen, ') + pc(occ, 0) + L3(' pourvus', ' filled', ' besetzt'), sub: L3('Structure, management et postes vacants à la date du ', 'Structure, management and vacancies as of ', 'Struktur und Vakanzen am ') + new Date(d + 'T12:00').toLocaleDateString('fr-FR') + '.', by: nm(user()), kpis: [{ l: L3('Collaborateurs', 'Employees', 'Mitarbeitende'), v: nf(P.length), s: nf(by(c => c.code_service, P).length) + L3(' départements', ' departments', ' Abteilungen'), link: 'sec-str' }, { l: L3('Managers', 'Managers', 'Führungskräfte'), v: nf(mgr.length), s: L3('périmètre moyen ', 'average span ', 'Ø Spanne ') + nf(avgSpan, 1), link: 'sec-mgt' }, { l: L3('Postes vacants', 'Vacant positions', 'Vakante Stellen'), v: nf(vac.length), s: pc(N.length ? vac.length / N.length * 100 : 0, 0) + L3(' des postes', ' of positions', ' der Stellen'), sc: vac.length ? '#FDE68A' : '#6EE7B7', link: 'sec-vac' }] });
  Dk.agenda({ title: L3('Revue de l’organisation', 'Organisation review', 'Organisationsreview') });
  Dk.divider('str', { kpis: [{ l: L3('Postes', 'Positions', 'Stellen'), v: nf(N.length), s: nf(N.filter(n => n.created).length) + L3(' créés dans l’organigramme', ' created in the chart', ' angelegt') }, { l: L3('Niveaux hiérarchiques', 'Layers', 'Ebenen'), v: nf(maxD), s: L3('du sommet au poste le plus bas', 'from top to bottom', 'von oben nach unten') }, { l: L3('Taux d’occupation', 'Fill rate', 'Besetzungsquote'), v: pc(occ, 0), s: L3('postes pourvus', 'filled positions', 'besetzt') }] });
  Dk.slide('str', nf(P.length) + L3(' collaborateurs répartis sur ', ' employees across ', ' Mitarbeitende in ') + nf(maxD) + L3(' niveaux hiérarchiques', ' layers', ' Ebenen'), L3('Poids des départements, profondeur de l’organisation et nature des postes', 'Department weight, depth and position types', 'Abteilungen und Tiefe'), els => {
    els.push(...X.card(36, 106, 440, 394, { title: L3('Effectif par département', 'Headcount by department', 'Nach Abteilung') }), ...X.hbar(52, 146, 408, 344, by(c => svcName(c.code_service), P).slice(0, 10).map(([l, v]) => ({ l, v })), { lw: 140, rank: true, c: A, c2: A2, rmax: 34 }));
    const lv = Array.from({ length: maxD }, (_, i) => N.filter(n => depth(n.id) === i + 1).length);
    els.push(...X.card(488, 106, 436, 200, { title: L3('Postes par niveau hiérarchique', 'Positions by layer', 'Stellen je Ebene'), sub: L3('niveau 1 = sommet', 'layer 1 = top', 'Ebene 1 = oben') }), ...X.colChart(504, 146, 404, 150, { cats: lv.map((_, i) => 'N' + (i + 1)), series: [{ n: L3('Postes', 'Positions', 'Stellen'), v: lv, c: A, c2: A2 }], hl: false }));
    els.push(...X.card(488, 318, 210, 182, { title: L3('Par site', 'By location', 'Standort') }), ...X.donut(504, 350, 80, by(c => c.site || '—', P).slice(0, 4).map(([l, v], i) => ({ l, v, c: Pl[[2, 1, 0, 3][i]] })), { legend: 'below', lw: 178, thick: 12 }));
    els.push(...X.card(710, 318, 214, 182, { title: L3('Par contrat', 'By contract', 'Vertrag') }), ...X.donut(726, 350, 80, by(c => c.type_contrat || '—', P).slice(0, 4).map(([l, v], i) => ({ l, v, c: Pl[[0, 5, 3, 4][i]] })), { legend: 'below', lw: 182, thick: 12 }));
  }, '');
  Dk.divider('mgt', { kpis: [{ l: L3('Managers', 'Managers', 'Führungskräfte'), v: nf(mgr.length), s: pc(P.length ? mgr.length / P.length * 100 : 0, 0) + L3(' de l’effectif', ' of headcount', ' der Belegschaft') }, { l: L3('Périmètre moyen', 'Average span', 'Ø Spanne'), v: nf(avgSpan, 1), s: L3('collaborateurs directs par manager', 'direct reports per manager', 'direkte Berichte') }, { l: L3('Plus grand périmètre', 'Largest span', 'Größte Spanne'), v: nf(spans[0] ? spans[0].k : 0), s: spans[0] ? nm(spans[0].n.holder) : '' }] });
  Dk.slide('mgt', L3('Un manager pour ', 'One manager per ', 'Eine Führungskraft je ') + nf(mgr.length ? P.length / mgr.length : 0, 1) + L3(' collaborateurs, périmètre moyen de ', ' employees, average span of ', ' MA, Ø Spanne ') + nf(avgSpan, 1), L3('Collaborateurs directs par manager · repère : entre 5 et 10', 'Direct reports per manager · benchmark 5 to 10', 'Richtwert 5 bis 10'), els => {
    els.push(...X.card(36, 106, 560, 394, { title: L3('Périmètre des managers', 'Managers’ spans', 'Führungsspannen'), sub: L3('trait rouge = 10 collaborateurs directs', 'red line = 10 direct reports', 'rote Linie = 10') }), ...X.hbar(52, 146, 528, 344, spans.slice(0, 10).map(x => ({ l: nm(x.n.holder), v: x.k, c: x.k > 10 ? TC.NEG : x.k < 3 ? TC.AMB : null })), { lw: 150, c: A, c2: A2, mark: 10, max: Math.max(12, ...spans.map(x => x.k)), rmax: 34 }));
    const bands = [[1, 2, '1-2'], [3, 4, '3-4'], [5, 10, '5-10'], [11, 999, '11 +']];
    els.push(...X.card(608, 106, 316, 220, { title: L3('Distribution des périmètres', 'Span distribution', 'Verteilung') }), ...X.colChart(624, 146, 284, 170, { cats: bands.map(b => b[2]), series: [{ n: L3('Managers', 'Managers', 'Führungskräfte'), v: bands.map(([a, b]) => spans.filter(x => x.k >= a && x.k <= b).length), c: A, c2: A2 }], hl: false }));
    els.push(...X.insight(608, 338, 316, 162, { c: A, c2: A2, per: 36, items: [nf(spans.filter(x => x.k > 10).length) + L3(' manager(s) au-delà de 10 collaborateurs directs.', ' manager(s) above 10 direct reports.', ' über 10.'), nf(spans.filter(x => x.k < 3).length) + L3(' manager(s) avec moins de 3 collaborateurs : niveau à questionner.', ' with fewer than 3.', ' unter 3.')] }));
  }, '');
  const fA = a => a == null ? '—' : a >= 365 ? nf(a / 365, 1) + L3(' an(s)', ' yr(s)', ' J.') : a >= 60 ? nf(a / 30.4, 0) + L3(' mois', ' mo', ' Mon.') : nf(a, 0) + L3(' j', ' d', ' T');
  const vAge = n => { try { const s = vacancySince(n); return s ? Math.max(0, Math.round((Date.now() - new Date(s + 'T12:00')) / 864e5)) : null; } catch (e) { return null; } };
  Dk.divider('vac', { kpis: [{ l: L3('Postes vacants', 'Vacant positions', 'Vakante Stellen'), v: nf(vac.length), s: nf(vac.filter(n => n.offer).length) + L3(' avec une offre ouverte', ' with an open requisition', ' mit Ausschreibung') }, { l: L3('Vacance moyenne', 'Average vacancy', 'Ø Vakanz'), v: (() => { const a = vac.map(vAge).filter(x => x != null); return a.length ? fA(a.reduce((s, x) => s + x, 0) / a.length) : '—'; })(), s: L3('depuis la libération du poste', 'since the position became vacant', 'seit Freiwerden') }, { l: L3('Taux d’occupation', 'Fill rate', 'Besetzungsquote'), v: pc(occ, 0), s: ' ' }] });
  Dk.slide('vac', nf(vac.length) + L3(' postes à pourvoir, dont ', ' positions to fill, ', ' offene Stellen, ') + nf(vac.filter(n => (vAge(n) || 0) > 45).length) + L3(' vacants depuis plus de 45 jours', ' vacant for over 45 days', ' über 45 Tage'), L3('Postes vacants par département et liste des postes à pourvoir', 'Vacancies by department and list', 'Vakanzen je Abteilung'), els => {
    els.push(...X.card(36, 106, 340, 394, { title: L3('Vacances par département', 'Vacancies by department', 'Je Abteilung') }), ...X.hbar(52, 146, 308, 344, by(n => svcName(n.svc), vac).slice(0, 9).map(([l, v]) => ({ l, v })), { lw: 130, c: TC.AMB, c2: TC.NEG, rank: true, rmax: 34 }));
    const L = vac.slice().sort((a, b) => (vAge(b) || 0) - (vAge(a) || 0)).slice(0, 10);
    els.push(...X.card(388, 106, 536, 394, { title: L3('Postes à pourvoir', 'Positions to fill', 'Zu besetzen') }), ...X.table(396, 140, 520, [L3('Poste', 'Position', 'Stelle'), L3('Département', 'Department', 'Abteilung'), L3('Vacant depuis', 'Vacant for', 'Vakant seit'), L3('Statut', 'Status', 'Status')], L.map(n => { const a = vAge(n); return [{ t: n.title, s: 7.4 }, { t: svcName(n.svc), b: false, c: TC.MUT }, fA(a), { t: n.offer ? L3('Offre ouverte', 'Open requisition', 'Ausgeschrieben') : a != null && a > 45 ? L3('À relancer', 'Escalate', 'Eskalieren') : L3('À ouvrir', 'To open', 'Öffnen'), pill: n.offer ? A : a != null && a > 45 ? TC.NEG : TC.AMB }]; }), { cw: [.4, .24, .16, .2], rh: Math.min(34, 340 / (L.length + 1)), al: ['l', 'l', 'r', 'r'] }));
  }, '');
  return Dk.finish();
}
function deckOrgShow() { const X = window.__EUN_DECK, S2 = deckOrg(); if (!S2) return; const meta = { title: L3('Revue de l’organisation', 'Organisation review', 'Organisationsreview') + ' — ' + company(), author: nm(user()), accent: '#10B981', accent2: '#06B6D4' }; const exp = f => X.save('Organisation-revue-' + st.asOf, S2, meta, f); if (X.preview) X.preview(S2, { title: meta.title, accent: meta.accent, accent2: meta.accent2, onExport: exp }); else exp('pptx'); }

window.__OC_API = { open: t => openOC(t), close: closeOC, model, deck: () => deckOrg(), version: '2.0' };
})();
