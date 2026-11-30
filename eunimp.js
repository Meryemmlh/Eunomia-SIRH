/* =====================================================================
   Eunomia HR · Import and Export Data : centre d'intégration
   Ajoute à l'écran « Import and Export Data » (Administration SIRH) :
   tableau de bord des flux, export avancé (CSV, Excel, JSON, filtres,
   champs, anonymisation, modèles), interfaces avec les autres systèmes
   (paie, DSN, banque, annuaire, LMS, mutuelle, badgeuse), planification,
   tables de transcodage, RGPD et archivage. Greffe par « eun:render ».
   ===================================================================== */
(function () {
'use strict';
if (window.__IX_LOADED) return; window.__IX_LOADED = true;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const C = id => DB().collabs.find(c => c.id == id);
const me = () => S().user, isRH = () => !!(S().user && S().user.profil_acces === 'RH_ADMIN');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = c => c ? (c.prenom || '') + ' ' + (c.nom || '') : '—';
const p2 = n => String(n).padStart(2, '0');
const TODAY = () => { try { return E().TODAY || new Date().toISOString().slice(0, 10); } catch (e) { return new Date().toISOString().slice(0, 10); } };
const nowS = () => new Date().toISOString();
const fr = s => s ? new Date(String(s).slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-FR') : '—';
const frT = s => s ? new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
const addD = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: nowS(), by: nm(me()), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const SVC = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Comptabilité et finance', COM: 'Commercial', MKT: 'Marketing', LOG: 'Logistique', PROD: 'Production', JUR: 'Juridique', ACH: 'Achats', DG: 'Direction générale', VENTES: 'Ventes' };
const svcN = k => SVC[k] || k || '—';
const svg = (d, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const B = (l, a, id = '', cls = '', x = '') => `<button type="button" class="ix-btn ${cls}" data-ix="${a}"${id !== '' ? ` data-id="${esc(id)}"` : ''} ${x}>${l}</button>`;
const badge = (t, k) => `<span class="ix-b ${k || 'g'}">${esc(t)}</span>`;
const K = (v, l, s, k) => `<div class="ix-kpi ${k || ''}"><b>${v}</b><span>${esc(l)}</span>${s ? `<small>${esc(s)}</small>` : ''}</div>`;
const isA = c => c && c.statut !== 'Sorti' && c.statut !== 'Inactif';
const I = {
  dash: 'M3 13h8V3H3zM13 21h8v-8h-8zM13 3v8h8V3zM3 21h8v-6H3z', exp: 'M12 3v12M7 10l5 5 5-5M4 19h16', int: 'M4 7h11M11 3l4 4-4 4M20 17H9M13 13l-4 4 4 4', cal: 'M3 5h18v16H3zM16 3v4M8 3v4M3 10h18', map: 'M4 6h7M4 12h7M4 18h7M15 6l3 3-3 3M13 9h8M15 15l3 3-3 3M13 18h8', shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z'
};
const TABS = [['dash', 'Centre d’intégration', 'Tableau de bord des flux et des traitements', 'dash'], ['xp', 'Export avancé', 'Champs, filtres, Excel, JSON, anonymisation', 'exp'], ['int', 'Interfaces', 'Paie, DSN, banque, annuaire, LMS, mutuelle', 'int'], ['sch', 'Planification', 'Exports automatiques et destinataires', 'cal'], ['map', 'Transcodage', 'Correspondance des codes entre systèmes', 'map'], ['rgpd', 'RGPD et archivage', 'Conservation, purge, droit d’accès', 'shield']];

/* ---------------- sources de données ---------------- */
const FLD = {
  collab: { l: 'Collaborateurs', rows: () => DB().collabs, f: [
    ['matricule', 'Matricule', c => c.matricule, 'id'], ['nom', 'Nom', c => c.nom, 'pii'], ['prenom', 'Prénom', c => c.prenom, 'pii'], ['genre', 'Genre', c => c.genre], ['date_naissance', 'Date de naissance', c => c.date_naissance, 'birth'], ['email', 'E-mail professionnel', c => c.email, 'pii'], ['tel_pro', 'Téléphone professionnel', c => c.tel_pro, 'pii'], ['adresse', 'Adresse', c => [c.adresse, c.ville].filter(Boolean).join(', '), 'pii'],
    ['statut', 'Statut', c => c.statut, 'map:stat'], ['date_embauche', 'Date d’embauche', c => c.date_embauche], ['type_contrat', 'Type de contrat', c => c.type_contrat, 'map:ctr'], ['date_fin_contrat', 'Fin de contrat', c => c.date_fin_contrat], ['code_service', 'Code service', c => c.code_service, 'map:svc'], ['service', 'Service', c => svcN(c.code_service)], ['intitule_poste', 'Poste', c => c.intitule_poste], ['niveau_classification', 'Classification', c => c.niveau_classification], ['site', 'Site', c => c.site, 'map:site'], ['manager', 'Manager', c => nm(C(c.id_manager)), 'pii'], ['taux_temps_travail', 'Temps de travail', c => c.taux_temps_travail], ['salaire_brut_mensuel', 'Salaire brut mensuel', c => c.salaire_brut_mensuel, 'sal'], ['solde_cp', 'Solde de congés', c => c.solde_cp], ['solde_rtt', 'Solde RTT', c => c.solde_rtt], ['niveau_formation', 'Niveau de formation', c => c.niveau_formation], ['competences', 'Compétences clés', c => Array.isArray(c.competences_cles) ? c.competences_cles.join(', ') : c.competences_cles], ['profil', 'Profil d’accès', c => c.profil_acces]
  ] },
  abs: { l: 'Absences et congés', rows: () => DB().abs || [], f: [
    ['matricule', 'Matricule', a => (C(a.collabId) || {}).matricule, 'id'], ['nom', 'Collaborateur', a => nm(C(a.collabId)), 'pii'], ['type', 'Type', a => a.type], ['debut', 'Début', a => a.debut], ['fin', 'Fin', a => a.fin], ['jours', 'Jours', a => a.jours], ['statut', 'Statut', a => a.statut], ['commentaire', 'Commentaire', a => a.commentaire]
  ] },
  form: { l: 'Inscriptions en formation', rows: () => DB().insc || [], f: [
    ['matricule', 'Matricule', i => (C(i.collabId) || {}).matricule, 'id'], ['nom', 'Collaborateur', i => nm(C(i.collabId)), 'pii'], ['formation', 'Formation', i => ((DB().forms || []).find(f => f.id == i.formId) || {}).titre], ['session', 'Session', i => { const f = (DB().forms || []).find(x => x.id == i.formId), s = f && (f.sessions || []).find(x => x.id == i.sessId); return s ? s.date : ''; }], ['statut', 'Statut', i => i.statut]
  ] },
  ent: { l: 'Entretiens annuels', rows: () => DB().ent || [], f: [
    ['matricule', 'Matricule', e => (C(e.collabId) || {}).matricule, 'id'], ['nom', 'Collaborateur', e => nm(C(e.collabId)), 'pii'], ['campagne', 'Campagne', e => ((DB().camp || []).find(c => c.id == e.campId) || {}).nom], ['evaluateur', 'Évaluateur', e => nm(C(e.evalId)), 'pii'], ['statut', 'Statut', e => e.statut], ['global', 'Appréciation globale', e => e.global]
  ] },
  comp: { l: 'Historique de rémunération', rows: () => DB().collabs.flatMap(c => (c.compHist || []).map(h => Object.assign({ _c: c }, h))), f: [
    ['matricule', 'Matricule', h => h._c.matricule, 'id'], ['nom', 'Collaborateur', h => nm(h._c), 'pii'], ['start', 'Date d’effet', h => h.start], ['ev', 'Événement', h => h.ev], ['pc', 'Composante', h => h.pc], ['val', 'Montant', h => h.val, 'sal'], ['cur', 'Devise', h => h.cur], ['freq', 'Fréquence', h => h.freq]
  ] },
  pay: { l: 'Paie du mois (bulletins)', rows: () => { const P = window.__PAY_API; if (!P) return []; const ym = TODAY().slice(0, 7); return DB().collabs.filter(c => isA(c) && ['Paris', 'Lyon', 'Nantes'].includes(c.site) && c.salaire_brut_mensuel > 0).map(c => Object.assign({ _c: c }, P.calc(c.id, ym))); }, f: [
    ['matricule', 'Matricule', s => s._c.matricule, 'id'], ['nom', 'Salarié', s => nm(s._c), 'pii'], ['brut', 'Brut', s => s.brut, 'sal'], ['cot_sal', 'Cotisations salariales', s => Math.round((s.cotS - s.redHS) * 100) / 100, 'sal'], ['cot_pat', 'Cotisations patronales', s => s.cotP, 'sal'], ['net_avant', 'Net avant impôt', s => s.netAvant, 'sal'], ['pas', 'Prélèvement à la source', s => s.pas, 'sal'], ['net_paye', 'Net payé', s => s.netPaye, 'sal'], ['cout', 'Coût employeur', s => s.cout, 'sal']
  ] }
};
const recC = (src, r) => src === 'collab' ? r : r._c || C(r.collabId);

/* ---------------- stockage ---------------- */
const CONN = [
  { id: 'adp', n: 'Logiciel de paie', v: 'ADP (format d’échange GXP)', dir: 'out', proto: 'SFTP', fmt: 'CSV', freq: 'Mensuel, le 20 à 18 h', obj: 'Variables de paie, entrées, sorties, changements de situation', src: 'collab' },
  { id: 'dsn', n: 'Déclarations sociales', v: 'net-entreprises.fr (DSN)', dir: 'out', proto: 'API EDI', fmt: 'DSN NEODeS', freq: 'Mensuel, avant le 15', obj: 'DSN mensuelle et signalements d’événements', src: 'pay' },
  { id: 'bank', n: 'Banque', v: 'EBICS · virements SEPA', dir: 'out', proto: 'EBICS T', fmt: 'XML pain.001', freq: 'Mensuel, le 28', obj: 'Virements des salaires', src: 'pay' },
  { id: 'sf', n: 'Core HR groupe', v: 'SAP SuccessFactors Employee Central', dir: 'both', proto: 'API OData', fmt: 'JSON', freq: 'Quotidien, 2 h', obj: 'Dossiers salariés, postes, organisation', src: 'collab' },
  { id: 'entra', n: 'Annuaire et comptes', v: 'Microsoft Entra ID (SCIM 2.0)', dir: 'out', proto: 'SCIM', fmt: 'JSON', freq: 'Quotidien, 6 h', obj: 'Création, mise à jour et désactivation des comptes', src: 'collab' },
  { id: 'lms', n: 'Plateforme de formation', v: 'LMS (xAPI)', dir: 'both', proto: 'API REST', fmt: 'JSON', freq: 'Hebdomadaire, lundi 7 h', obj: 'Apprenants, inscriptions, réalisations', src: 'form' },
  { id: 'mut', n: 'Mutuelle et prévoyance', v: 'Organisme complémentaire', dir: 'out', proto: 'SFTP', fmt: 'CSV', freq: 'Mensuel, le 1er', obj: 'Affiliations et radiations', src: 'collab' },
  { id: 'badge', n: 'Badgeuse', v: 'Terminaux de pointage', dir: 'in', proto: 'API REST', fmt: 'JSON', freq: 'Toutes les heures', obj: 'Pointages vers Temps et activités (GTA)', src: 'abs' }
];
const DEF_MAP = () => ({
  svc: Object.fromEntries(Object.keys(SVC).map((k, i) => [k, { adp: 'S' + String(100 + i * 10), sf: 'DEP-' + k, ana: '6' + String(41000 + i * 100) }])),
  ctr: { CDI: { dsn: '01', adp: 'CDI', lib: 'Contrat à durée indéterminée' }, CDD: { dsn: '02', adp: 'CDD', lib: 'Contrat à durée déterminée' }, Alternance: { dsn: '02', adp: 'APP', lib: 'Contrat d’apprentissage (dispositif 64)' }, Stage: { dsn: '29', adp: 'STG', lib: 'Convention de stage' } },
  site: { Paris: { siret: '912 345 678 00017', insee: '75111' }, Lyon: { siret: '912 345 678 00025', insee: '69383' }, Nantes: { siret: '912 345 678 00033', insee: '44109' }, Berlin: { siret: 'Hors France', insee: '—' }, 'Montréal': { siret: 'Hors France', insee: '—' }, Singapour: { siret: 'Hors France', insee: '—' } },
  stat: { Actif: { adp: 'A', sf: 'active' }, Sorti: { adp: 'S', sf: 'terminated' } }
});
function ensure() {
  const d = DB(); if (!d) return;
  if (!d.ixp || typeof d.ixp !== 'object') d.ixp = {};
  const X = d.ixp; X.tpl = X.tpl || []; X.jobs = X.jobs || []; X.conn = X.conn || {}; X.runs = X.runs || []; X.sched = X.sched || []; X.map = X.map || DEF_MAP(); X.rgpd = X.rgpd || { log: [] };
  CONN.forEach(c => { if (!X.conn[c.id]) X.conn[c.id] = { on: c.id !== 'mut' || true }; });
  if (!X.seeded) {
    X.seeded = 1; const T = TODAY();
    for (let dd = 29; dd >= 0; dd--) {
      const day = addD(T, -dd);
      CONN.forEach(c => {
        const daily = /Quotidien/.test(c.freq), hourly = /heures/.test(c.freq), monthly = /Mensuel/.test(c.freq), weekly = /Hebdo/.test(c.freq);
        const wd = new Date(day + 'T12:00:00').getDay(), dom = +day.slice(8);
        const run = hourly ? wd > 0 && wd < 6 : daily ? true : weekly ? wd === 1 : monthly ? (c.id === 'adp' ? dom === 20 : c.id === 'bank' ? dom === 28 : c.id === 'mut' ? dom === 1 : dom === 5) : false;
        if (!run) return;
        const h = hash(c.id + day), n = c.src === 'collab' ? 40 + h % 9 : c.src === 'pay' ? 40 : 6 + h % 30, err = c.id === 'entra' && h % 6 === 0 ? 1 + h % 3 : c.id === 'badge' && h % 11 === 0 ? 2 : 0;
        X.runs.push({ id: uid('r'), conn: c.id, at: day + 'T' + p2(c.id === 'sf' ? 2 : c.id === 'entra' ? 6 : 7 + h % 10) + ':' + p2(h % 60) + ':00.000Z', n: hourly ? n * 8 : n, ko: err, st: err ? 'Partiel' : 'Succès', by: 'Planificateur', dur: 4 + h % 50 });
      });
    }
    X.sched.push({ id: uid('s'), name: 'Effectifs mensuels pour la direction financière', src: 'collab', fields: ['matricule', 'service', 'type_contrat', 'date_embauche', 'taux_temps_travail', 'salaire_brut_mensuel'], fmt: 'xlsx', freq: 'monthly', day: 1, hour: '07:00', dest: 'email', to: 'controle.gestion@eunomia.fr', pgp: false, on: true, last: addD(T, -29) + 'T07:00:00.000Z', lastSt: 'Succès' });
    X.sched.push({ id: uid('s'), name: 'Absences de la semaine pour les managers', src: 'abs', fields: ['nom', 'type', 'debut', 'fin', 'jours', 'statut'], fmt: 'csv', freq: 'weekly', day: 1, hour: '08:00', dest: 'sharepoint', to: 'RH > Absences', pgp: false, on: true, last: addD(T, -((new Date(T).getDay() + 6) % 7)) + 'T08:00:00.000Z', lastSt: 'Succès' });
    X.sched.push({ id: uid('s'), name: 'Extraction anonymisée pour l’étude d’engagement', src: 'collab', fields: ['matricule', 'genre', 'service', 'type_contrat', 'date_embauche'], fmt: 'csv', freq: 'monthly', day: 15, hour: '22:00', dest: 'sftp', to: 'sftp.partenaire-etudes.fr/inbox', pgp: true, anon: true, on: false, last: '', lastSt: '' });
    X.tpl.push({ id: uid('t'), name: 'Registre unique du personnel', src: 'collab', fields: ['matricule', 'nom', 'prenom', 'genre', 'date_naissance', 'intitule_poste', 'type_contrat', 'date_embauche', 'date_fin_contrat', 'statut'], filt: {}, fmt: 'xlsx' });
    X.tpl.push({ id: uid('t'), name: 'Pyramide des âges et ancienneté', src: 'collab', fields: ['matricule', 'genre', 'date_naissance', 'date_embauche', 'service', 'niveau_classification'], filt: { statut: 'Actif' }, fmt: 'xlsx', anon: true });
    save();
  }
}
const X_ = () => DB().ixp;

/* ---------------- état ---------------- */
const st = { tab: null, xp: { src: 'collab', fields: ['matricule', 'nom', 'prenom', 'service', 'intitule_poste', 'type_contrat', 'date_embauche', 'site', 'statut'], filt: { statut: 'Actif' }, fmt: 'xlsx', sep: ';', hdr: 'lib', anon: false, map: false }, conn: null, live: null, modal: null, rp: '', mapT: 'svc' };

/* ---------------- export : moteur ---------------- */
function buildRows(cfg) {
  const D = FLD[cfg.src], fs = cfg.fields.map(k => D.f.find(f => f[0] === k)).filter(Boolean), F = cfg.filt || {}, M = X_().map;
  let R = D.rows().filter(r => {
    const c = recC(cfg.src, r); if (!c) return true;
    if (F.statut && c.statut !== F.statut && !(F.statut === 'Actif' && isA(c))) return false;
    if (F.svc && F.svc.length && !F.svc.includes(c.code_service)) return false;
    if (F.ctr && F.ctr.length && !F.ctr.includes(c.type_contrat)) return false;
    if (F.site && F.site.length && !F.site.includes(c.site)) return false;
    if (F.from && (c.date_embauche || '') < F.from) return false;
    if (F.to && (c.date_embauche || '') > F.to) return false;
    return true;
  });
  const pseudo = {}; let pn = 0;
  const head = fs.map(f => cfg.hdr === 'code' ? f[0] : f[1]);
  const body = R.map(r => fs.map(f => {
    let v = f[2](r); const tag = f[3] || '', c = recC(cfg.src, r);
    if (cfg.anon) {
      if (tag === 'pii') { const key = c ? c.id : JSON.stringify(r); if (f[0] === 'nom' || f[0] === 'manager' || f[0] === 'evaluateur') { if (f[0] === 'nom') { pseudo[key] = pseudo[key] || 'Salarié ' + String(++pn).padStart(4, '0'); v = pseudo[key]; } else v = '—'; } else v = ''; }
      if (tag === 'birth' && v) v = String(v).slice(0, 4);
      if (tag === 'id') v = 'P' + String(hash('ps' + v) % 1e6).padStart(6, '0');
    }
    if (cfg.map && tag.startsWith('map:')) { const t = tag.slice(4), m = M[t] && M[t][v]; if (m) v = m.adp || m.dsn || m.siret || v; }
    return v == null ? '' : v;
  }));
  return { head, body, n: body.length, fs };
}
const csvOf = (head, body, sep) => '﻿' + [head].concat(body).map(r => r.map(v => { v = String(v ?? ''); return (v.includes(sep) || /["\n]/.test(v)) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(sep)).join('\r\n');
function xlsxOf(head, body, sheet) {
  const X = window.__EUN_DECK; if (!X || !X.zip) throw new Error('Moteur de fichiers indisponible');
  const xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const cell = (v, r, c, hd) => { const ref = col(c) + (r + 1); if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${hd ? ' s="1"' : ''}><v>${v}</v></c>`; if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) { const dt = (Date.UTC(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 864e5; return `<c r="${ref}" s="2"><v>${dt}</v></c>`; } return `<c r="${ref}" t="inlineStr"${hd ? ' s="1"' : ''}><is><t xml:space="preserve">${xe(v)}</t></is></c>`; };
  const rows = [head].concat(body).map((r, i) => `<row r="${i + 1}">${r.map((v, j) => cell(v, i, j, i === 0)).join('')}</row>`).join('');
  const widths = head.map((h, j) => Math.min(48, Math.max(10, ...[h].concat(body.slice(0, 200).map(r => r[j])).map(v => String(v ?? '').length + 2))));
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData><autoFilter ref="A1:${col(head.length - 1)}${body.length + 1}"/></worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF13233F"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`;
  const sn = xe(String(sheet || 'Export').slice(0, 31).replace(/[\\/?*[\]:]/g, ' '));
  const files = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
    { name: 'docProps/core.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${sn}</dc:title><dc:creator>Eunomia HR</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${nowS().slice(0, 19)}Z</dcterms:created></cp:coreProperties>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${sn}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${sn}'!$A$1:$${col(head.length - 1)}$${body.length + 1}</definedName></definedNames></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: styles },
    { name: 'xl/worksheets/sheet1.xml', data: sheetXml }
  ];
  const z = X.zip(files); return z instanceof Blob ? z : new Blob([z], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const dl = (name, data, mime) => { const b = data instanceof Blob ? data : new Blob([data], { type: mime }); if (window.__EUN_SAVE) return window.__EUN_SAVE(name, b); };
function runExport(cfg, label, by) {
  const R = buildRows(cfg), base = (label || FLD[cfg.src].l).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' + TODAY();
  let name, blob;
  if (cfg.fmt === 'xlsx') { name = base + '.xlsx'; blob = xlsxOf(R.head, R.body, label || FLD[cfg.src].l); }
  else if (cfg.fmt === 'json') { name = base + '.json'; blob = new Blob([JSON.stringify({ source: 'Eunomia HR', objet: FLD[cfg.src].l, genere_le: nowS(), anonymise: !!cfg.anon, nombre: R.n, donnees: R.body.map(r => Object.fromEntries(R.fs.map((f, i) => [f[0], r[i]]))) }, null, 2)], { type: 'application/json' }); }
  else { name = base + '.csv'; blob = new Blob([csvOf(R.head, R.body, cfg.sep || ';')], { type: 'text/csv;charset=utf-8' }); }
  X_().jobs.unshift({ id: uid('j'), at: nowS(), by: by || nm(me()), kind: 'Export', name: label || FLD[cfg.src].l, file: name, n: R.n, fmt: cfg.fmt, anon: !!cfg.anon, st: 'Succès' }); X_().jobs = X_().jobs.slice(0, 200);
  audit('Export de données : ' + (label || FLD[cfg.src].l) + ' (' + R.n + ' ligne(s)' + (cfg.anon ? ', anonymisé' : '') + ')'); save();
  return { name, blob, n: R.n };
}

/* ---------------- vues ---------------- */
function dashV() {
  const X = X_(), T = TODAY(), R30 = X.runs.filter(r => r.at.slice(0, 10) >= addD(T, -29)), ok = R30.filter(r => r.st === 'Succès').length, recs = R30.reduce((a, r) => a + r.n, 0), ko = R30.reduce((a, r) => a + (r.ko || 0), 0), act = CONN.filter(c => X.conn[c.id].on).length;
  const days = []; for (let i = 13; i >= 0; i--) { const d = addD(T, -i), L = X.runs.filter(r => r.at.slice(0, 10) === d); days.push([d, L.filter(r => r.st === 'Succès').length, L.filter(r => r.st !== 'Succès').length]); }
  const mx = Math.max(1, ...days.map(d => d[1] + d[2])), last = X.runs.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8), jobs = X.jobs.slice(0, 6);
  const nextS = X.sched.filter(s => s.on).map(s => ({ s, n: nextRun(s) })).sort((a, b) => a.n.localeCompare(b.n)).slice(0, 4);
  return `${window.__BI_API ? `<div class="ix-intro"><div><b>Monitoring Interface paie</b><span>Le rapport Power BI « Monitoring Interface paie » suit les flux SAP SuccessFactors → ADP pays par pays (FR, DE, CA, SG), les salariés intégrés, ceux qui sont bloqués et la raison détaillée du blocage.</span></div>${B(svg(I.dash, 15) + ' Ouvrir le rapport', 'bi')}</div>` : ''}<div class="ix-kpis">${K(act + ' / ' + CONN.length, 'Interfaces actives', 'paie, DSN, banque, annuaire…')}${K(R30.length, 'Exécutions sur 30 jours', Math.round(ok / Math.max(1, R30.length) * 100) + ' % sans rejet', ok / Math.max(1, R30.length) > .9 ? 'o' : 'w')}${K(recs.toLocaleString('fr-FR'), 'Enregistrements échangés', 'sur 30 jours')}${K(ko, 'Rejets à analyser', 'sur 30 jours', ko ? 'w' : 'o')}${K(X.sched.filter(s => s.on).length, 'Exports planifiés', X.sched.length + ' au total', 'i')}</div>
  <div class="ix-grid2"><section class="ix-card"><h3>Activité des 14 derniers jours</h3><div class="ix-col">${days.map(([d, a, b]) => `<div class="ix-cb" title="${fr(d)} : ${a} réussie(s), ${b} avec rejets"><span style="height:${(a + b) / mx * 130}px"><i style="height:${b / Math.max(1, a + b) * 100}%"></i></span><small>${d.slice(8)}</small></div>`).join('')}</div><div class="ix-leg"><span><i style="background:#1F63C6"></i>Exécutions réussies</span><span><i style="background:#D97706"></i>Avec rejets</span></div></section>
  <section class="ix-card"><h3>État des interfaces</h3><div class="ix-cl">${CONN.map(c => { const L = X.runs.filter(r => r.conn === c.id).sort((a, b) => b.at.localeCompare(a.at))[0], on = X.conn[c.id].on; return `<button type="button" class="ix-cr" data-ix="openconn" data-id="${c.id}"><span class="ix-dot ${!on ? 'off' : L && L.st !== 'Succès' ? 'w' : 'o'}"></span><span><b>${esc(c.n)}</b><small>${esc(c.v)}</small></span><small>${on ? L ? frT(L.at) : 'jamais exécutée' : 'suspendue'}</small></button>`; }).join('')}</div></section></div>
  <div class="ix-grid2"><section class="ix-card"><h3>Dernières exécutions</h3><table class="ix-t sm"><thead><tr><th>Interface</th><th>Date</th><th class="r">Enregistrements</th><th>Statut</th></tr></thead><tbody>${last.map(r => `<tr><td>${esc((CONN.find(c => c.id === r.conn) || {}).n)}</td><td>${frT(r.at)}</td><td class="r">${r.n}</td><td>${r.st === 'Succès' ? badge('Succès', 'o') : badge(r.ko + ' rejet(s)', 'w')}</td></tr>`).join('')}</tbody></table></section>
  <section class="ix-card"><h3>Prochains exports planifiés</h3>${nextS.length ? `<ul class="ix-ls">${nextS.map(x => `<li><b>${esc(x.s.name)}</b><small>${frT(x.n)} · ${esc(DEST[x.s.dest])} · ${x.s.fmt.toUpperCase()}</small></li>`).join('')}</ul>` : '<p class="ix-empty">Aucun export planifié actif.</p>'}<h3 style="margin-top:14px">Derniers exports manuels</h3>${jobs.length ? `<ul class="ix-ls">${jobs.map(j => `<li><b>${esc(j.name)}</b><small>${esc(j.file)} · ${j.n} ligne(s) · ${esc(j.by)}, ${frT(j.at)}</small></li>`).join('')}</ul>` : '<p class="ix-empty">Aucun export depuis l’export avancé.</p>'}</section></div>`;
}
function xpV() {
  const c = st.xp, D = FLD[c.src], R = buildRows(c), F = c.filt, all = DB().collabs, uniq = k => [...new Set(all.map(x => x[k]).filter(Boolean))].sort();
  const chips = (k, vals, lab) => `<div class="ix-fg"><span>${lab}</span><div class="ix-chips">${vals.map(v => `<button type="button" class="ix-chip${(F[k] || []).includes(v) ? ' on' : ''}" data-ix="fchip" data-id="${k}:${esc(v)}">${esc(k === 'svc' ? svcN(v) : v)}</button>`).join('')}</div></div>`;
  return `<div class="ix-intro"><div><b>Export avancé</b><span>Composez votre extraction : objet, champs, filtres et format. Le fichier Excel est mis en forme (en-têtes, filtres, volets figés, dates). L’anonymisation remplace l’identité par un pseudonyme stable, conformément au principe de minimisation du RGPD.</span></div><div class="ix-acts">${B('Enregistrer comme modèle', 'savetpl', '', 'ghost')}${B(svg(I.exp, 15) + ' Exporter ' + R.n + ' ligne(s)', 'runxp')}</div></div>
  <div class="ix-xp"><section class="ix-card"><h3>1. Objet</h3><div class="ix-srcs">${Object.entries(FLD).map(([k, v]) => `<button type="button" class="ix-src${c.src === k ? ' on' : ''}" data-ix="src" data-id="${k}"><b>${esc(v.l)}</b><small>${v.rows().length} enregistrement(s)</small></button>`).join('')}</div>
  <h3>2. Champs <span class="ix-mut">${c.fields.length} sélectionné(s)</span></h3><div class="ix-fa">${B('Tout', 'fall', '', 'link sm')}${B('Aucun', 'fnone', '', 'link sm')}</div><div class="ix-flds">${D.f.map(f => `<label class="ix-fl${c.fields.includes(f[0]) ? ' on' : ''}"><input type="checkbox" data-ixf="fld" value="${f[0]}"${c.fields.includes(f[0]) ? ' checked' : ''}><span>${esc(f[1])}</span>${f[3] === 'pii' || f[3] === 'birth' ? '<i title="Donnée personnelle">PII</i>' : f[3] === 'sal' ? '<i class="s" title="Donnée de rémunération">€</i>' : ''}</label>`).join('')}</div>
  <h3>Modèles enregistrés</h3>${X_().tpl.length ? `<div class="ix-tpls">${X_().tpl.map(t => `<div class="ix-tp"><button type="button" data-ix="ldtpl" data-id="${t.id}"><b>${esc(t.name)}</b><small>${esc(FLD[t.src].l)} · ${t.fields.length} champs · ${t.fmt.toUpperCase()}${t.anon ? ' · anonymisé' : ''}</small></button><button type="button" class="ix-ic" data-ix="deltpl" data-id="${t.id}" title="Supprimer">×</button></div>`).join('')}</div>` : '<p class="ix-empty">Aucun modèle.</p>'}</section>
  <section class="ix-card"><h3>3. Filtres</h3><div class="ix-fg"><span>Statut</span><div class="ix-chips">${[['', 'Tous'], ['Actif', 'Actifs'], ['Sorti', 'Sortis']].map(([v, l]) => `<button type="button" class="ix-chip${(F.statut || '') === v ? ' on' : ''}" data-ix="fstat" data-id="${v}">${l}</button>`).join('')}</div></div>${chips('svc', uniq('code_service'), 'Services')}${chips('ctr', uniq('type_contrat'), 'Contrats')}${chips('site', uniq('site'), 'Sites')}<div class="ix-fg"><span>Date d’embauche</span><div class="ix-dr"><input type="date" data-ixf="from" value="${esc(F.from || '')}" aria-label="Du"><span>au</span><input type="date" data-ixf="to" value="${esc(F.to || '')}" aria-label="Au"></div></div>
  <h3>4. Format et options</h3><div class="ix-fmts">${[['xlsx', 'Excel', '.xlsx mis en forme'], ['csv', 'CSV', 'séparateur au choix'], ['json', 'JSON', 'pour une API']].map(([k, l, d]) => `<button type="button" class="ix-fmt${c.fmt === k ? ' on' : ''}" data-ix="fmt" data-id="${k}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>
  ${c.fmt === 'csv' ? `<div class="ix-fg"><span>Séparateur</span><div class="ix-chips">${[[';', 'Point-virgule (Excel FR)'], [',', 'Virgule'], ['\t', 'Tabulation']].map(([v, l]) => `<button type="button" class="ix-chip${c.sep === v ? ' on' : ''}" data-ix="sep" data-id="${v === '\t' ? 'tab' : v}">${l}</button>`).join('')}</div></div>` : ''}
  <div class="ix-fg"><span>En-têtes</span><div class="ix-chips">${[['lib', 'Libellés'], ['code', 'Codes techniques']].map(([v, l]) => `<button type="button" class="ix-chip${c.hdr === v ? ' on' : ''}" data-ix="hdr" data-id="${v}">${l}</button>`).join('')}</div></div>
  <label class="ix-sw"><input type="checkbox" data-ixf="anon"${c.anon ? ' checked' : ''}><span><b>Anonymiser les données personnelles</b><small>Nom remplacé par un pseudonyme, matricule haché, coordonnées supprimées, date de naissance réduite à l’année.</small></span></label>
  <label class="ix-sw"><input type="checkbox" data-ixf="map"${c.map ? ' checked' : ''}><span><b>Appliquer les tables de transcodage</b><small>Codes services, contrats, sites et statuts convertis au format du système cible (paie).</small></span></label>
  ${c.fields.some(k => (D.f.find(f => f[0] === k) || [])[3] === 'sal') && !c.anon ? '<p class="ix-warn">⚠ L’extraction contient des données de rémunération : limitez la diffusion aux destinataires habilités.</p>' : ''}</section></div>
  <section class="ix-card"><div class="ix-ch"><h3>Aperçu <span class="ix-mut">${R.n} ligne(s) · ${R.head.length} colonne(s)</span></h3></div>${R.head.length ? `<div class="ix-tw"><table class="ix-t sm"><thead><tr>${R.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${R.body.slice(0, 8).map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${R.n > 8 ? `<p class="ix-mut">… et ${R.n - 8} autre(s) ligne(s).</p>` : ''}` : '<p class="ix-empty">Sélectionnez au moins un champ.</p>'}</section>`;
}
function connV() {
  const X = X_();
  if (st.conn) return connDetail(CONN.find(c => c.id === st.conn));
  return `<div class="ix-intro"><div><b>Interfaces</b><span>Échanges automatisés entre le SIRH et les autres systèmes. Chaque exécution extrait les données, applique les tables de transcodage, contrôle le fichier, l’envoie puis attend l’accusé de réception. Les rejets sont analysés et peuvent être rejoués.</span></div></div>
  <div class="ix-conns">${CONN.map(c => { const L = X.runs.filter(r => r.conn === c.id).sort((a, b) => b.at.localeCompare(a.at)), last = L[0], on = X.conn[c.id].on, ko = L.slice(0, 10).reduce((a, r) => a + (r.ko || 0), 0); return `<article class="ix-cn${on ? '' : ' off'}"><header><span class="ix-dir ${c.dir}">${c.dir === 'out' ? 'Sortant' : c.dir === 'in' ? 'Entrant' : 'Bidirectionnel'}</span>${on ? (last && last.st !== 'Succès' ? badge('Rejets récents', 'w') : badge('Opérationnelle', 'o')) : badge('Suspendue', 'g')}</header><b>${esc(c.n)}</b><small>${esc(c.v)}</small><p>${esc(c.obj)}</p><dl><dt>Protocole</dt><dd>${esc(c.proto)} · ${esc(c.fmt)}</dd><dt>Fréquence</dt><dd>${esc(c.freq)}</dd><dt>Dernier passage</dt><dd>${last ? frT(last.at) + ' · ' + last.n + ' enr.' : '—'}</dd><dt>Rejets (10 derniers)</dt><dd>${ko}</dd></dl><footer>${B('Ouvrir', 'openconn', c.id, 'ghost sm')}${on ? B('Exécuter maintenant', 'runconn', c.id, 'sm') : ''}</footer></article>`; }).join('')}</div>`;
}
function connDetail(c) {
  const X = X_(), L = X.runs.filter(r => r.conn === c.id).sort((a, b) => b.at.localeCompare(a.at)), on = X.conn[c.id].on, live = st.live && st.live.conn === c.id ? st.live : null;
  const errs = L.filter(r => r.ko).slice(0, 5);
  return `<div class="ix-bar">${B('← Toutes les interfaces', 'backconn', '', 'ghost')}<span class="ix-sp"></span>${B(on ? 'Suspendre' : 'Réactiver', 'togconn', c.id, 'ghost')}${B('Télécharger le dernier fichier', 'payload', c.id, 'ghost')}${on ? B('Exécuter maintenant', 'runconn', c.id) : ''}</div>
  <div class="ix-grid2"><section class="ix-card"><span class="ix-dir ${c.dir}">${c.dir === 'out' ? 'Flux sortant' : c.dir === 'in' ? 'Flux entrant' : 'Flux bidirectionnel'}</span><h2 class="ix-h2">${esc(c.n)}</h2><p class="ix-mut">${esc(c.v)} · ${esc(c.obj)}</p><dl class="ix-dl"><dt>Protocole et format</dt><dd>${esc(c.proto)} · ${esc(c.fmt)}</dd><dt>Planification</dt><dd>${esc(c.freq)}</dd><dt>Authentification</dt><dd>${c.proto === 'SFTP' ? 'Clé SSH (ed25519), rotation annuelle' : c.proto === 'SCIM' ? 'Jeton OAuth 2.0, client confidentiel' : c.proto === 'EBICS T' ? 'Certificats EBICS, signature par la DRH' : 'OAuth 2.0 (client credentials)'}</dd><dt>Chiffrement</dt><dd>TLS 1.3${c.proto === 'SFTP' ? ' + PGP sur le fichier' : ''}</dd><dt>Transcodage</dt><dd>${c.id === 'adp' || c.id === 'mut' ? 'Services, contrats, statuts (format paie)' : c.id === 'sf' ? 'Services et statuts (codes groupe)' : c.id === 'dsn' ? 'Nature de contrat DSN, établissements (SIRET)' : '—'}</dd><dt>Responsable</dt><dd>Équipe SIRH · alertes envoyées à sirh@eunomia.fr</dd></dl></section>
  <section class="ix-card"><h3>${live ? 'Exécution en cours' : 'Journal de la dernière exécution'}</h3>${live ? `<div class="ix-prog"><u style="width:${live.p}%"></u></div>` : ''}<ol class="ix-log">${(live ? live.lines : logLines(c, L[0])).map(l => `<li class="${l[0]}"><time>${esc(l[1])}</time><span>${esc(l[2])}</span></li>`).join('')}</ol></section></div>
  ${errs.length ? `<section class="ix-card"><div class="ix-ch"><h3>Rejets récents</h3>${B('Rejouer les rejets', 'replay', c.id, 'ghost sm')}</div><table class="ix-t sm"><thead><tr><th>Exécution</th><th>Enregistrement</th><th>Motif</th><th>Action proposée</th></tr></thead><tbody>${errs.flatMap(r => Array.from({ length: r.ko }, (_, i) => { const cc = DB().collabs[(hash(r.id) + i) % DB().collabs.length]; const why = c.id === 'entra' ? ['Adresse e-mail déjà utilisée par un autre compte', 'Manager absent de l’annuaire', 'Attribut « department » trop long'][i % 3] : ['Pointage hors plage horaire du badge', 'Badge non associé à un salarié'][i % 2]; return `<tr><td>${frT(r.at)}</td><td>${esc(nm(cc))} · ${esc(cc.matricule || '')}</td><td>${esc(why)}</td><td>${esc(c.id === 'entra' ? 'Corriger le dossier puis rejouer' : 'Régulariser dans GTA')}</td></tr>`; })).join('')}</tbody></table></section>` : ''}
  <section class="ix-card"><h3>Historique</h3><table class="ix-t sm"><thead><tr><th>Date</th><th>Déclenchement</th><th class="r">Enregistrements</th><th class="r">Rejets</th><th class="r">Durée</th><th>Statut</th></tr></thead><tbody>${L.slice(0, 15).map(r => `<tr><td>${frT(r.at)}</td><td>${esc(r.by)}</td><td class="r">${r.n}</td><td class="r">${r.ko || 0}</td><td class="r">${r.dur} s</td><td>${r.st === 'Succès' ? badge('Succès', 'o') : badge('Partiel', 'w')}</td></tr>`).join('') || '<tr><td colspan="6" class="ix-empty">Aucune exécution.</td></tr>'}</tbody></table></section>`;
}
function logLines(c, r) {
  if (!r) return [['i', '—', 'Aucune exécution pour le moment.']];
  const t0 = new Date(r.at), tm = s => new Date(t0.getTime() + s * 1000).toLocaleTimeString('fr-FR');
  const L = [['i', tm(0), 'Démarrage (' + r.by + ')'], ['i', tm(1), 'Connexion ' + c.proto + ' établie'], ['i', tm(2), 'Extraction : ' + r.n + ' enregistrement(s)'], ['i', tm(3), 'Transcodage et contrôle du format ' + c.fmt]];
  if (r.ko) L.push(['w', tm(4), r.ko + ' enregistrement(s) rejeté(s) : voir les rejets']);
  L.push(['o', tm(Math.max(5, r.dur - 2)), 'Envoi terminé (' + (r.n - (r.ko || 0)) + ' accepté(s))'], ['o', tm(r.dur), 'Accusé de réception reçu']);
  return L;
}
const DEST = { email: 'E-mail chiffré', sftp: 'Serveur SFTP', sharepoint: 'Bibliothèque SharePoint', drive: 'Dossier partagé' };
const FREQ = { daily: 'Quotidien', weekly: 'Hebdomadaire', monthly: 'Mensuel' };
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
function nextRun(s) {
  const [hh, mm] = (s.hour || '07:00').split(':').map(Number), now = new Date(); let d = new Date(now); d.setHours(hh, mm, 0, 0);
  if (s.freq === 'daily') { if (d <= now) d.setDate(d.getDate() + 1); }
  else if (s.freq === 'weekly') { const t = +s.day % 7; while (d.getDay() !== t || d <= now) d.setDate(d.getDate() + 1); }
  else { d.setDate(Math.min(28, +s.day || 1)); if (d <= now) { d.setMonth(d.getMonth() + 1); d.setDate(Math.min(28, +s.day || 1)); } }
  return d.toISOString();
}
const schedTxt = s => s.freq === 'daily' ? 'Tous les jours à ' + s.hour : s.freq === 'weekly' ? 'Chaque ' + JOURS[+s.day % 7] + ' à ' + s.hour : 'Le ' + s.day + ' de chaque mois à ' + s.hour;
function schV() {
  const X = X_();
  return `<div class="ix-intro"><div><b>Exports planifiés</b><span>Extractions automatiques envoyées aux destinataires habilités, à la fréquence choisie. Les fichiers contenant des données personnelles sont chiffrés ; l’anonymisation peut être imposée pour les partenaires externes.</span></div>${B(svg('M12 5v14M5 12h14', 14) + ' Nouvel export planifié', 'newsch')}</div>
  <section class="ix-card"><div class="ix-tw"><table class="ix-t"><thead><tr><th>Export</th><th>Planification</th><th>Destination</th><th>Prochaine exécution</th><th>Dernière exécution</th><th>Actif</th><th></th></tr></thead><tbody>${X.sched.map(s => `<tr><td><b>${esc(s.name)}</b><small class="ix-sub">${esc(FLD[s.src].l)} · ${s.fields.length} champs · ${s.fmt.toUpperCase()}${s.anon ? ' · anonymisé' : ''}${s.pgp ? ' · PGP' : ''}</small></td><td>${esc(schedTxt(s))}</td><td>${esc(DEST[s.dest])}<small class="ix-sub">${esc(s.to)}</small></td><td>${s.on ? frT(nextRun(s)) : '<span class="ix-mut">—</span>'}</td><td>${s.last ? frT(s.last) + ' ' + badge(s.lastSt || 'Succès', 'o') : '<span class="ix-mut">jamais</span>'}</td><td><label class="ix-tg"><input type="checkbox" data-ixf="schon" data-id="${s.id}"${s.on ? ' checked' : ''}><i></i></label></td><td class="nw">${B('Exécuter', 'runsch', s.id, 'sm ghost')}<button type="button" class="ix-ic" data-ix="delsch" data-id="${s.id}" title="Supprimer">×</button></td></tr>`).join('') || '<tr><td colspan="7" class="ix-empty">Aucun export planifié.</td></tr>'}</tbody></table></div></section>`;
}
function mapV() {
  const M = X_().map, T = { svc: ['Services', [['adp', 'Code paie'], ['sf', 'Code groupe'], ['ana', 'Section analytique']], svcN], ctr: ['Contrats', [['dsn', 'Nature DSN'], ['adp', 'Code paie'], ['lib', 'Libellé DSN']], k => k], site: ['Établissements', [['siret', 'SIRET'], ['insee', 'Code commune INSEE']], k => k], stat: ['Statuts', [['adp', 'Code paie'], ['sf', 'Code groupe']], k => k] }, t = T[st.mapT];
  const vals = Object.values(M[st.mapT]), dup = t[1].map(([k]) => { const L = vals.map(v => v[k]).filter(x => x && x !== '—' && x !== 'Hors France'); return L.length !== new Set(L).size ? k : null; }).filter(Boolean);
  const used = st.mapT === 'svc' ? new Set(DB().collabs.map(c => c.code_service)) : st.mapT === 'ctr' ? new Set(DB().collabs.map(c => c.type_contrat)) : st.mapT === 'site' ? new Set(DB().collabs.map(c => c.site)) : new Set(DB().collabs.map(c => c.statut));
  const missing = [...used].filter(k => k && !M[st.mapT][k]);
  return `<div class="ix-intro"><div><b>Tables de transcodage</b><span>Chaque système a ses propres codes. Ces tables traduisent les valeurs du SIRH dans le format attendu par la paie, la DSN ou le Core HR du groupe ; elles sont utilisées par les interfaces et par l’export avancé.</span></div>${B('Exporter la table (.csv)', 'mapexp', '', 'ghost')}</div>
  <div class="ix-seg">${Object.entries(T).map(([k, v]) => `<button type="button" class="${st.mapT === k ? 'on' : ''}" data-ix="mapt" data-id="${k}">${esc(v[0])}</button>`).join('')}</div>
  ${missing.length ? `<p class="ix-warn">⚠ Valeur(s) utilisée(s) dans les dossiers sans correspondance : ${missing.map(esc).join(', ')}. ${B('Ajouter', 'mapadd', missing.join('|'), 'sm link')}</p>` : ''}${dup.length ? `<p class="ix-warn">⚠ Doublon détecté dans la colonne ${dup.map(k => t[1].find(x => x[0] === k)[1]).join(', ')} : deux valeurs internes partagent le même code cible.</p>` : ''}
  <section class="ix-card"><table class="ix-t"><thead><tr><th>Valeur dans Eunomia</th><th>Utilisations</th>${t[1].map(([, l]) => `<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>${Object.entries(M[st.mapT]).map(([k, v]) => `<tr><td><b>${esc(k)}</b>${st.mapT === 'svc' ? `<small class="ix-sub">${esc(svcN(k))}</small>` : ''}</td><td>${DB().collabs.filter(c => (st.mapT === 'svc' ? c.code_service : st.mapT === 'ctr' ? c.type_contrat : st.mapT === 'site' ? c.site : c.statut) === k).length}</td>${t[1].map(([f]) => `<td><input class="ix-in" data-ixf="map" data-id="${esc(st.mapT + '|' + k + '|' + f)}" value="${esc(v[f] || '')}"></td>`).join('')}</tr>`).join('')}</tbody></table></section>`;
}
const RET = [['Dossier du salarié', 'Durée du contrat, puis 5 ans après le départ', 'Prescription des actions liées au contrat de travail', 'Archivage intermédiaire puis suppression'], ['Double des bulletins de paie', '5 ans (salarié : sans limitation de durée)', 'Code du travail, art. L. 3243-4', 'Suppression'], ['Candidatures non retenues', '2 ans après le dernier contact', 'Recommandation de la CNIL', 'Anonymisation'], ['Décompte du temps de travail', '5 ans', 'Contrôle de la durée du travail', 'Suppression'], ['Contrôle d’accès par badge', '3 mois', 'Recommandation de la CNIL', 'Suppression'], ['Entretiens annuels et professionnels', 'Durée du contrat', 'Gestion de la carrière', 'Archivage avec le dossier'], ['Journal d’audit du SIRH', '1 an glissant', 'Sécurité des traitements', 'Suppression']];
function purgeList() {
  const T = TODAY(), cand = (DB().cands || []).map(c => { const last = (c.history || []).map(h => h.date || h.at || '').filter(Boolean).sort().pop() || c.date || ''; return { c, last: String(last).slice(0, 10) }; }).filter(x => x.last && x.last < addD(T, -730) && !x.c.anon);
  const sortis = DB().collabs.filter(c => c.statut === 'Sorti' && c.date_sortie && c.date_sortie < addD(T, -1826) && !c.anon);
  const soon = DB().collabs.filter(c => c.statut === 'Sorti' && c.date_sortie && c.date_sortie >= addD(T, -1826)).map(c => ({ c, due: addD(c.date_sortie, 1826) })).sort((a, b) => a.due.localeCompare(b.due));
  return { cand, sortis, soon };
}
function rgpdV() {
  const P = purgeList(), X = X_(), people = DB().collabs.slice().sort((a, b) => (a.nom || '').localeCompare(b.nom || ''));
  return `<div class="ix-intro"><div><b>RGPD et archivage</b><span>Durées de conservation par catégorie de données, purge et anonymisation à échéance, réponse aux demandes de droit d’accès (article 15 du RGPD) et registre des traitements. Les durées affichées sont indicatives et doivent être validées avec le délégué à la protection des données.</span></div></div>
  <div class="ix-kpis">${K(P.cand.length, 'Candidatures à anonymiser', 'dernier contact il y a plus de 2 ans', P.cand.length ? 'w' : 'o')}${K(P.sortis.length, 'Dossiers à purger', 'départ il y a plus de 5 ans', P.sortis.length ? 'w' : 'o')}${K(P.soon.length, 'Dossiers en archivage intermédiaire', 'salariés sortis depuis moins de 5 ans', 'i')}${K(X.rgpd.log.length, 'Opérations tracées', 'purges et demandes d’accès')}</div>
  <section class="ix-card"><h3>Durées de conservation</h3><div class="ix-tw"><table class="ix-t sm"><thead><tr><th>Catégorie</th><th>Durée</th><th>Fondement</th><th>À échéance</th></tr></thead><tbody>${RET.map(r => `<tr>${r.map((v, i) => `<td>${i ? esc(v) : '<b>' + esc(v) + '</b>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
  <div class="ix-grid2"><section class="ix-card"><div class="ix-ch"><h3>Purges à effectuer</h3>${P.cand.length || P.sortis.length ? B('Anonymiser ' + (P.cand.length + P.sortis.length) + ' enregistrement(s)', 'purge', '', 'sm') : ''}</div>${P.cand.length || P.sortis.length ? `<ul class="ix-ls">${P.cand.slice(0, 8).map(x => `<li><b>Candidature · ${esc((x.c.prenom || '') + ' ' + (x.c.nom || ''))}</b><small>Dernier contact le ${fr(x.last)}</small></li>`).join('')}${P.sortis.map(c => `<li><b>Ancien salarié · ${esc(nm(c))}</b><small>Sorti le ${fr(c.date_sortie)}</small></li>`).join('')}</ul>` : '<p class="ix-empty">Aucune donnée n’a dépassé sa durée de conservation.</p>'}
  <h3 style="margin-top:14px">Prochaines échéances</h3>${P.soon.length ? `<ul class="ix-ls">${P.soon.slice(0, 6).map(x => `<li><b>${esc(nm(x.c))}</b><small>Sorti le ${fr(x.c.date_sortie)} · purge prévue le ${fr(x.due)}</small></li>`).join('')}</ul>` : '<p class="ix-empty">Aucune.</p>'}</section>
  <section class="ix-card"><h3>Demande de droit d’accès</h3><p class="ix-mut">Rassemble en un fichier toutes les données détenues sur une personne : dossier, historique, absences, formations, entretiens, paie. Délai de réponse : un mois.</p><div class="ix-ra"><select data-ixf="rp" aria-label="Personne concernée"><option value="">— Personne concernée —</option>${people.map(c => `<option value="${c.id}"${st.rp == c.id ? ' selected' : ''}>${esc(nm(c))} · ${esc(c.matricule || '')}</option>`).join('')}</select>${B('Générer le dossier (.json)', 'sar', '', st.rp ? '' : 'ghost')}</div>
  <h3 style="margin-top:14px">Journal RGPD</h3>${X.rgpd.log.length ? `<ul class="ix-ls">${X.rgpd.log.slice(0, 6).map(l => `<li><b>${esc(l.a)}</b><small>${esc(l.by)} · ${frT(l.at)}</small></li>`).join('')}</ul>` : '<p class="ix-empty">Aucune opération.</p>'}</section></div>
  <section class="ix-card"><h3>Registre des traitements (extrait)</h3><div class="ix-tw"><table class="ix-t sm"><thead><tr><th>Traitement</th><th>Finalité</th><th>Base légale</th><th>Destinataires</th></tr></thead><tbody>${[['Gestion administrative du personnel', 'Dossier, contrat, organisation', 'Exécution du contrat, obligation légale', 'Service RH, managers (périmètre)'], ['Paie et déclarations sociales', 'Rémunération, DSN, prélèvement à la source', 'Obligation légale', 'Service paie, URSSAF, DGFiP, caisses'], ['Recrutement', 'Sélection des candidats', 'Mesures précontractuelles', 'RH, managers recruteurs'], ['Temps et absences', 'Congés, télétravail, décompte du temps', 'Obligation légale, contrat', 'RH, managers'], ['Annuaire et comptes informatiques', 'Accès aux outils', 'Intérêt légitime', 'DSI']].map(r => `<tr>${r.map((v, i) => `<td>${i ? esc(v) : '<b>' + esc(v) + '</b>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}
function modalH() {
  const m = st.modal; if (!m) return '';
  if (m.t === 'tpl') return wrap('Enregistrer comme modèle', `<label class="wide"><span>Nom du modèle</span><input data-ixf="mname" value="${esc(m.name || '')}" placeholder="Ex. : Effectif par service pour le CSE"></label>`, 'Enregistrer');
  if (m.t === 'sch') return wrap('Nouvel export planifié', `<label class="wide"><span>Nom</span><input data-ixf="mname" value="${esc(m.name || '')}" placeholder="Ex. : Entrées et sorties du mois"></label><label class="wide"><span>Contenu</span><select data-ixf="mtpl"><option value="cur">Sélection actuelle de l’export avancé (${esc(FLD[st.xp.src].l)}, ${st.xp.fields.length} champs)</option>${X_().tpl.map(t => `<option value="${t.id}"${m.tpl === t.id ? ' selected' : ''}>Modèle : ${esc(t.name)}</option>`).join('')}</select></label><label><span>Fréquence</span><select data-ixf="mfreq">${Object.entries(FREQ).map(([k, l]) => `<option value="${k}"${m.freq === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>${m.freq === 'weekly' ? `<label><span>Jour</span><select data-ixf="mday">${JOURS.map((j, i) => `<option value="${i}"${+m.day === i ? ' selected' : ''}>${j}</option>`).join('')}</select></label>` : m.freq === 'monthly' ? `<label><span>Jour du mois</span><input type="number" min="1" max="28" data-ixf="mday" value="${esc(m.day)}"></label>` : '<span></span>'}<label><span>Heure</span><input type="time" data-ixf="mhour" value="${esc(m.hour)}"></label><label><span>Format</span><select data-ixf="mfmt">${['xlsx', 'csv', 'json'].map(f => `<option${m.fmt === f ? ' selected' : ''}>${f}</option>`).join('')}</select></label><label><span>Destination</span><select data-ixf="mdest">${Object.entries(DEST).map(([k, l]) => `<option value="${k}"${m.dest === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label><span>${m.dest === 'email' ? 'Destinataires' : 'Chemin'}</span><input data-ixf="mto" value="${esc(m.to || '')}" placeholder="${m.dest === 'email' ? 'prenom.nom@eunomia.fr' : '/exports/rh'}"></label><div class="wide ix-chks"><label><input type="checkbox" data-ixf="mpgp"${m.pgp ? ' checked' : ''}> Chiffrer le fichier (PGP)</label><label><input type="checkbox" data-ixf="manon"${m.anon ? ' checked' : ''}> Anonymiser les données personnelles</label></div>`, 'Créer');
  return '';
}
const wrap = (t, b, ok) => `<div class="ix-ovl" data-ix="mclose"><div class="ix-mod" role="dialog" aria-modal="true" aria-label="${esc(t)}"><h2>${esc(t)}</h2><div class="ix-form">${b}</div><div class="ix-err" role="alert"></div><div class="ix-acts r">${B('Annuler', 'mclose', '', 'ghost')}${B(ok, 'msave')}</div></div></div>`;

/* ---------------- exécution simulée d'une interface ---------------- */
function runConn(id, by, replay) {
  const c = CONN.find(x => x.id === id); if (!c || st.live) return;
  const n = c.src === 'collab' ? DB().collabs.filter(isA).length : c.src === 'pay' ? 40 : c.src === 'form' ? (DB().insc || []).length : (DB().abs || []).length;
  const ko = replay ? 0 : c.id === 'entra' ? DB().collabs.filter(x => isA(x) && !x.email).length + (hash(nowS()) % 2) : 0;
  const t = () => new Date().toLocaleTimeString('fr-FR'), steps = [['i', 'Démarrage (' + (by || nm(me())) + ')' + (replay ? ' · reprise des rejets' : '')], ['i', 'Connexion ' + c.proto + ' établie avec ' + c.v], ['i', 'Extraction : ' + n + ' enregistrement(s)'], ['i', 'Transcodage (tables Eunomia → ' + c.n.toLowerCase() + ')'], ['i', 'Contrôle du format ' + c.fmt + ' : conforme']].concat(ko ? [['w', ko + ' enregistrement(s) rejeté(s) par le système cible']] : []).concat([['o', 'Envoi terminé : ' + (n - ko) + ' enregistrement(s) accepté(s)'], ['o', 'Accusé de réception reçu']]);
  st.conn = id; st.live = { conn: id, p: 0, lines: [] }; paint();
  let i = 0; const tick = () => { if (!st.live) return; st.live.lines.push([steps[i][0], t(), steps[i][1]]); i++; st.live.p = Math.round(i / steps.length * 100); paint(); if (i < steps.length) setTimeout(tick, 380); else { X_().runs.push({ id: uid('r'), conn: id, at: nowS(), n, ko, st: ko ? 'Partiel' : 'Succès', by: by || nm(me()), dur: 3 + steps.length }); audit('Interface « ' + c.n + ' » exécutée (' + n + ' enr., ' + ko + ' rejet(s))'); save(); setTimeout(() => { st.live = null; toast('Interface « ' + c.n + ' » : ' + (n - ko) + ' enregistrement(s) transmis' + (ko ? ', ' + ko + ' rejet(s)' : '') + '.', ko ? 'w' : 'o'); paint(); }, 600); } };
  setTimeout(tick, 250);
}
function payload(id) {
  const c = CONN.find(x => x.id === id); if (!c) return;
  if (c.id === 'adp') { const r = runExport({ src: 'collab', fields: ['matricule', 'nom', 'prenom', 'statut', 'date_embauche', 'type_contrat', 'code_service', 'site', 'niveau_classification', 'taux_temps_travail', 'salaire_brut_mensuel'], filt: { statut: 'Actif' }, fmt: 'csv', sep: ';', hdr: 'code', map: true }, 'Interface paie ADP', 'Interface paie'); dl(r.name, r.blob); return; }
  if (c.id === 'entra') { const L = DB().collabs.map(x => ({ schemas: ['urn:ietf:params:scim:schemas:core:2.0:User', 'urn:ietf:params:scim:schemas:extension:enterprise:2.0:User'], externalId: x.matricule, userName: x.email, active: isA(x), name: { givenName: x.prenom, familyName: x.nom }, title: x.intitule_poste, 'urn:ietf:params:scim:schemas:extension:enterprise:2.0:User': { employeeNumber: x.matricule, department: svcN(x.code_service), manager: { value: (C(x.id_manager) || {}).matricule || null } } })); dl('scim_users_' + TODAY() + '.json', JSON.stringify({ schemas: ['urn:ietf:params:scim:api:messages:2.0:BulkRequest'], Operations: L.map(u => ({ method: 'PUT', path: '/Users/' + u.externalId, data: u })) }, null, 2), 'application/json'); return; }
  if (c.id === 'sf') { dl('employee_central_' + TODAY() + '.json', JSON.stringify({ d: { results: DB().collabs.map(x => ({ userId: x.matricule, firstName: x.prenom, lastName: x.nom, department: (X_().map.svc[x.code_service] || {}).sf || x.code_service, jobTitle: x.intitule_poste, location: x.site, emplStatus: (X_().map.stat[x.statut] || {}).sf || x.statut, startDate: x.date_embauche })) } }, null, 2), 'application/json'); return; }
  if (c.id === 'mut') { const r = runExport({ src: 'collab', fields: ['matricule', 'nom', 'prenom', 'date_naissance', 'statut', 'date_embauche', 'niveau_classification'], filt: { statut: 'Actif', site: ['Paris', 'Lyon', 'Nantes'] }, fmt: 'csv', sep: ';', hdr: 'code', map: true }, 'Affiliations mutuelle', 'Interface mutuelle'); dl(r.name, r.blob); return; }
  if (c.id === 'lms') { const r = runExport({ src: 'form', fields: FLD.form.f.map(f => f[0]), filt: {}, fmt: 'json', hdr: 'code' }, 'Inscriptions LMS', 'Interface LMS'); dl(r.name, r.blob); return; }
  if (c.id === 'badge') { const L = DB().collabs.filter(x => isA(x) && ['Paris', 'Lyon', 'Nantes'].includes(x.site)).slice(0, 12).flatMap(x => [8, 12, 13, 17].map((h, i) => ({ badge: 'B' + String(hash(x.id) % 90000 + 10000), matricule: x.matricule, horodatage: TODAY() + 'T' + p2(h + (i % 2 ? 0 : 0)) + ':' + p2(hash(x.id + h) % 30) + ':00', sens: i % 2 ? 'sortie' : 'entrée', terminal: x.site + '-ACC-01' }))); dl('pointages_' + TODAY() + '.json', JSON.stringify(L, null, 2), 'application/json'); return; }
  if (c.id === 'dsn' || c.id === 'bank') { if (!window.__PAY_API) return toast('Module de paie indisponible.', 'w'); toast('Le fichier est généré par le module Paie (onglets DSN et Virements).', 'i'); try { E().go('paie'); } catch (e) {} return; }
}

/* ---------------- actions ---------------- */
function act(a, id, el) {
  const c = st.xp;
  switch (a) {
    case 'tab': st.tab = id; st.conn = null; rerender(); break;
    case 'src': c.src = id; c.fields = FLD[id].f.slice(0, 6).map(f => f[0]); paint(); break;
    case 'fall': c.fields = FLD[c.src].f.map(f => f[0]); paint(); break;
    case 'fnone': c.fields = []; paint(); break;
    case 'fstat': c.filt.statut = id; paint(); break;
    case 'fchip': { const [k, v] = id.split(/:(.*)/); const L = c.filt[k] = c.filt[k] || []; const i = L.indexOf(v); if (i >= 0) L.splice(i, 1); else L.push(v); paint(); break; }
    case 'fmt': c.fmt = id; paint(); break;
    case 'sep': c.sep = id === 'tab' ? '\t' : id; paint(); break;
    case 'hdr': c.hdr = id; paint(); break;
    case 'runxp': { if (!c.fields.length) return toast('Sélectionnez au moins un champ.', 'w'); try { const r = runExport(c); dl(r.name, r.blob); toast(r.n + ' ligne(s) exportée(s) : ' + r.name); } catch (e) { toast('Export impossible : ' + e.message, 'n'); } paint(); break; }
    case 'savetpl': st.modal = { t: 'tpl', name: '' }; paint(); break;
    case 'ldtpl': { const t = X_().tpl.find(x => x.id === id); if (!t) return; Object.assign(c, JSON.parse(JSON.stringify({ src: t.src, fields: t.fields, filt: t.filt || {}, fmt: t.fmt, anon: !!t.anon, map: !!t.map, hdr: t.hdr || 'lib', sep: t.sep || ';' }))); toast('Modèle chargé : ' + t.name, 'i'); paint(); break; }
    case 'deltpl': X_().tpl = X_().tpl.filter(x => x.id !== id); save(); paint(); break;
    case 'openconn': st.tab = 'int'; st.conn = id; rerender(); break;
    case 'backconn': st.conn = null; paint(); break;
    case 'runconn': runConn(id); break;
    case 'replay': runConn(id, null, true); break;
    case 'togconn': X_().conn[id].on = !X_().conn[id].on; audit('Interface « ' + CONN.find(x => x.id === id).n + ' » ' + (X_().conn[id].on ? 'réactivée' : 'suspendue')); save(); paint(); break;
    case 'payload': payload(id); break;
    case 'newsch': st.modal = { t: 'sch', name: '', tpl: 'cur', freq: 'monthly', day: 1, hour: '07:00', fmt: 'xlsx', dest: 'email', to: '', pgp: true, anon: false }; paint(); break;
    case 'runsch': { const s = X_().sched.find(x => x.id === id); if (!s) return; const r = runExport({ src: s.src, fields: s.fields, filt: s.filt || {}, fmt: s.fmt, anon: s.anon, hdr: 'lib', sep: ';' }, s.name, 'Planificateur (exécution manuelle)'); dl(r.name, r.blob); s.last = nowS(); s.lastSt = 'Succès'; save(); toast('« ' + s.name + ' » exécuté : ' + r.n + ' ligne(s), envoi vers ' + DEST[s.dest].toLowerCase() + ' simulé.'); paint(); break; }
    case 'delsch': { if (st.delAsk !== id) { st.delAsk = id; setTimeout(() => { st.delAsk = null; }, 3000); return toast('Cliquez à nouveau pour supprimer cet export planifié.', 'w'); } X_().sched = X_().sched.filter(x => x.id !== id); save(); paint(); break; }
    case 'bi': if (window.__BI_API) window.__BI_API.open('itf'); break;
    case 'mapt': st.mapT = id; paint(); break;
    case 'mapadd': { id.split('|').forEach(k => { X_().map[st.mapT][k] = {}; }); save(); paint(); break; }
    case 'mapexp': { const M = X_().map[st.mapT], cols = [...new Set(Object.values(M).flatMap(v => Object.keys(v)))]; dl('transcodage_' + st.mapT + '.csv', csvOf(['valeur_eunomia'].concat(cols), Object.entries(M).map(([k, v]) => [k].concat(cols.map(cc => v[cc] || ''))), ';'), 'text/csv;charset=utf-8'); break; }
    case 'sar': { const p = C(st.rp); if (!p) return toast('Choisissez la personne concernée.', 'w'); const ym = TODAY().slice(0, 7), pay = window.__PAY_API && ['Paris', 'Lyon', 'Nantes'].includes(p.site) ? (() => { const s = window.__PAY_API.calc(p.id, ym); return { periode: ym, brut: s.brut, net_avant_impot: s.netAvant, net_paye: s.netPaye, taux_pas: s.tauxPas }; })() : null; const D = { demande: { personne: nm(p), matricule: p.matricule, generee_le: nowS(), par: nm(me()), fondement: 'Article 15 du RGPD' }, dossier: Object.fromEntries(Object.entries(p).filter(([k]) => !['photo'].includes(k))), absences: (DB().abs || []).filter(a => a.collabId == p.id), formations: (DB().insc || []).filter(i => i.collabId == p.id).map(i => Object.assign({ formation: ((DB().forms || []).find(f => f.id == i.formId) || {}).titre }, i)), entretiens: (DB().ent || []).filter(e => e.collabId == p.id), paie: pay, destinataires: ['Service RH', 'Service paie', 'Manager direct', 'Organismes sociaux (DSN)'], durees_conservation: RET.map(r => ({ categorie: r[0], duree: r[1] })) }; dl('droit_acces_' + (p.matricule || p.id) + '_' + TODAY() + '.json', JSON.stringify(D, null, 2), 'application/json'); X_().rgpd.log.unshift({ at: nowS(), by: nm(me()), a: 'Droit d’accès : dossier généré pour ' + nm(p) }); audit('RGPD : droit d’accès exercé pour ' + nm(p)); save(); paint(); break; }
    case 'purge': { if (st.purgeAsk !== 1) { st.purgeAsk = 1; setTimeout(() => { st.purgeAsk = 0; }, 4000); return toast('Cliquez à nouveau pour confirmer : l’anonymisation est définitive.', 'w'); } st.purgeAsk = 0; const P = purgeList(); P.cand.forEach((x, i) => { Object.assign(x.c, { nom: 'ANONYME', prenom: 'Candidat ' + (i + 1), email: '', tel: '', telephone: '', anon: true }); }); P.sortis.forEach(c => Object.assign(c, { nom: 'ANONYME', prenom: 'Ancien salarié', email: '', tel: '', tel_pro: '', adresse: '', ville: '', date_naissance: (c.date_naissance || '').slice(0, 4), anon: true })); const n = P.cand.length + P.sortis.length; X_().rgpd.log.unshift({ at: nowS(), by: nm(me()), a: 'Purge : ' + n + ' enregistrement(s) anonymisé(s)' }); audit('RGPD : ' + n + ' enregistrement(s) anonymisé(s)'); save(); toast(n + ' enregistrement(s) anonymisé(s).'); paint(); break; }
    case 'mclose': if (el && el.classList.contains('ix-ovl') && el !== window.__ixT) return; st.modal = null; paint(); break;
    case 'msave': msave(); break;
  }
}
function msave() {
  const m = st.modal, err = t => { const e = document.querySelector('#ix-modal .ix-err'); if (e) e.textContent = t; };
  if (String(m.name || '').trim().length < 3) return err('Donnez un nom.');
  if (m.t === 'tpl') { X_().tpl.push(Object.assign({ id: uid('t'), name: m.name.trim() }, JSON.parse(JSON.stringify({ src: st.xp.src, fields: st.xp.fields, filt: st.xp.filt, fmt: st.xp.fmt, anon: st.xp.anon, map: st.xp.map, hdr: st.xp.hdr, sep: st.xp.sep })))); toast('Modèle enregistré.'); }
  if (m.t === 'sch') { if (m.dest === 'email' && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}(\s*[,;]\s*[^@\s]+@[^@\s]+\.[a-z]{2,})*$/i.test(m.to || '')) return err('Indiquez une ou plusieurs adresses e-mail valides.'); if (m.dest !== 'email' && !String(m.to || '').trim()) return err('Indiquez le chemin de destination.'); const t = m.tpl === 'cur' ? st.xp : X_().tpl.find(x => x.id === m.tpl); X_().sched.push({ id: uid('s'), name: m.name.trim(), src: t.src, fields: t.fields.slice(), filt: JSON.parse(JSON.stringify(t.filt || {})), fmt: m.fmt, freq: m.freq, day: m.freq === 'daily' ? 0 : +m.day || 1, hour: m.hour || '07:00', dest: m.dest, to: m.to.trim(), pgp: !!m.pgp, anon: !!m.anon, on: true, last: '', lastSt: '' }); audit('Export planifié créé : ' + m.name.trim()); toast('Export planifié créé : prochaine exécution le ' + frT(nextRun(X_().sched[X_().sched.length - 1])) + '.'); }
  save(); st.modal = null; paint();
}
function field(el) {
  const k = el.getAttribute('data-ixf'), id = el.getAttribute('data-id'), v = el.type === 'checkbox' ? el.checked : el.value, c = st.xp;
  if (k === 'fld') { const i = c.fields.indexOf(el.value); if (el.checked && i < 0) { const order = FLD[c.src].f.map(f => f[0]); c.fields.push(el.value); c.fields.sort((a, b) => order.indexOf(a) - order.indexOf(b)); } else if (!el.checked && i >= 0) c.fields.splice(i, 1); paint(); return; }
  if (k === 'from' || k === 'to') { c.filt[k] = v; paint(); return; }
  if (k === 'anon' || k === 'map') { c[k] = v; paint(); return; }
  if (k === 'schon') { const s = X_().sched.find(x => x.id === id); if (s) { s.on = v; save(); paint(); } return; }
  if (k === 'map') return;
  if (k === 'rp') { st.rp = v; paint(); return; }
  if (el.getAttribute('data-ixf') === 'map' || (id && id.includes('|'))) { const [t, key, f] = id.split('|'); X_().map[t][key] = X_().map[t][key] || {}; X_().map[t][key][f] = v.trim(); save(); return; }
  const m = st.modal; if (!m) return;
  const MAP = { mname: 'name', mtpl: 'tpl', mfreq: 'freq', mday: 'day', mhour: 'hour', mfmt: 'fmt', mdest: 'dest', mto: 'to', mpgp: 'pgp', manon: 'anon' };
  if (MAP[k]) { m[MAP[k]] = v; if (k === 'mfreq' || k === 'mdest') paint(); }
}
const rerender = () => { try { E().render(); } catch (e) { paint(); } };
document.addEventListener('click', e => {
  const n = e.target.closest('[data-a="sfSet"][data-id="act"]'); if (n && st.tab) { st.tab = null; st.conn = null; return; }
  const t = e.target.closest('[data-ix]'); if (!t || !t.closest('#ix-host, #ix-modal, .ix-tabx')) return;
  if (t.classList.contains('ix-ovl') && e.target !== t) return;
  e.preventDefault(); e.stopPropagation(); window.__ixT = t;
  try { act(t.getAttribute('data-ix'), t.getAttribute('data-id') || '', t); } catch (err) { console.error('[IX]', err); toast('Une erreur est survenue.', 'n'); }
}, true);
document.addEventListener('change', e => { const t = e.target.closest && e.target.closest('[data-ixf]'); if (!t || !t.closest('#ix-host, #ix-modal')) return; const k = t.getAttribute('data-ixf'); if (t.tagName === 'SELECT' || ['checkbox', 'date', 'number', 'time'].includes(t.type) || k === 'map' || k === 'mto' || k === 'mname') { if (k === 'map' && t.type === 'checkbox') { st.xp.map = t.checked; paint(); return; } if (k === 'map') { const [tt, key, f] = t.getAttribute('data-id').split('|'); X_().map[tt][key] = X_().map[tt][key] || {}; X_().map[tt][key][f] = t.value.trim(); save(); toast('Correspondance enregistrée.'); paint(); return; } field(t); } });
document.addEventListener('input', e => { const t = e.target.closest && e.target.closest('[data-ixf]'); if (!t || !t.closest('#ix-modal')) return; if (t.tagName === 'INPUT' && !['checkbox', 'date', 'number', 'time'].includes(t.type)) field(t); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && st.modal) { st.modal = null; paint(); } });

/* ---------------- greffe ---------------- */
function body() { ensure(); try { return ({ dash: dashV, xp: xpV, int: connV, sch: schV, map: mapV, rgpd: rgpdV })[st.tab](); } catch (err) { console.error('[IX]', err); return `<p class="ix-empty">Affichage impossible : ${esc(err.message)}</p>`; } }
function paint() {
  const h = document.getElementById('ix-host'); if (h) h.innerHTML = `<div class="ix">${body()}</div>`;
  let m = document.getElementById('ix-modal'); if (!m) { m = document.createElement('div'); m.id = 'ix-modal'; document.body.appendChild(m); }
  m.innerHTML = st.tab ? modalH() : '';
}
function onRender() {
  try {
    if (!E() || !S() || !S().user) return;
    if (S().view !== 'imp' || !isRH()) { const m = document.getElementById('ix-modal'); if (m) m.innerHTML = ''; return; }
    const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
    const nav = main.querySelector('nav.sf-acts'); if (!nav) return;
    ensureCss(); ensure();
    if (!nav.querySelector('.ix-tabx')) nav.insertAdjacentHTML('beforeend', `<div class="ix-sepl" aria-hidden="true"><span>Centre d’intégration</span></div>` + TABS.map(([k, t, d, ic]) => `<button type="button" role="tab" class="sf-act ix-tabx" data-ix="tab" data-id="${k}"><span class="sf-ai">${svg(I[ic], 22)}</span><span><b>${esc(t)}</b><small>${esc(d)}</small></span></button>`).join(''));
    nav.querySelectorAll('.ix-tabx').forEach(b => { const on = b.dataset.id === st.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    let host = main.querySelector('#ix-host');
    if (st.tab) {
      nav.querySelectorAll('.sf-act:not(.ix-tabx)').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-selected', 'false'); });
      let n = nav.nextElementSibling; while (n) { if (n.id !== 'ix-host') n.style.display = 'none'; n = n.nextElementSibling; }
      if (!host) { host = document.createElement('div'); host.id = 'ix-host'; nav.after(host); }
      paint();
    } else if (host) host.remove();
  } catch (err) { console.error('[IX]', err); }
}
window.addEventListener('eun:render', onRender);
if (window.__EUN) setTimeout(onRender, 0);
window.__IX_API = { xlsx: xlsxOf, buildRows, ensure, tab: () => st.tab || null, setTab: t => { st.tab = t || null; st.conn = null; } };

function ensureCss() {
  if (document.getElementById('ix-css')) return;
  const s = document.createElement('style'); s.id = 'ix-css'; s.textContent = `
nav.sf-acts{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))!important}
nav.sf-acts .ix-sepl{grid-column:1/-1;display:flex;align-items:center;gap:10px;font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#52667F;margin:2px 0 -4px}nav.sf-acts .ix-sepl::after{content:"";flex:1;height:1px;background:#D8E3F0}
#ix-host .ix,#ix-modal{--a:#1F63C6;--ink:#102A43;--mut:#52667F;--ln:#D8E3F0;color:var(--ink)}
#ix-host .ix{display:flex;flex-direction:column;gap:14px}#ix-host *,#ix-modal *{box-sizing:border-box}
#ix-host .ix-intro{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;background:#F5F8FD;border:1px solid #E1EAF6;border-radius:12px;padding:14px 16px}#ix-host .ix-intro>div:first-child{display:flex;flex-direction:column;gap:4px;max-width:880px}#ix-host .ix-intro b{font-size:15.5px}#ix-host .ix-intro span{font-size:13px;color:var(--mut);line-height:1.5}
#ix-host .ix-acts,#ix-modal .ix-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}#ix-modal .ix-acts.r{justify-content:flex-end}
#ix-host .ix-btn,#ix-modal .ix-btn{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border-radius:9px;border:1px solid var(--a);background:var(--a);color:#fff;font:600 13px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}#ix-host .ix-btn.ghost,#ix-modal .ix-btn.ghost{background:#fff;color:var(--a);border-color:var(--ln)}#ix-host .ix-btn.sm{min-height:30px;padding:0 10px;font-size:12px}#ix-host .ix-btn.link{border:0;background:none;color:var(--a);min-height:0;padding:0 4px}
#ix-host .ix-b{display:inline-flex;font-size:11.5px;font-weight:700;border-radius:6px;padding:2px 8px;background:#EEF2F6;color:#475569;white-space:nowrap}#ix-host .ix-b.o{background:#E7F6EC;color:#15803D}#ix-host .ix-b.w{background:#FEF3E2;color:#B45309}#ix-host .ix-b.n{background:#FDECEC;color:#B42318}#ix-host .ix-b.i{background:#E6F1FB;color:#1F63C6}
#ix-host .ix-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}#ix-host .ix-kpi{display:flex;flex-direction:column;gap:2px;background:#fff;border:1px solid var(--ln);border-left:4px solid var(--a);border-radius:12px;padding:12px 14px}#ix-host .ix-kpi b{font-size:22px;line-height:1.2}#ix-host .ix-kpi span{font-size:13px;font-weight:600}#ix-host .ix-kpi small{font-size:11.5px;color:var(--mut)}#ix-host .ix-kpi.o{border-left-color:#15803D}#ix-host .ix-kpi.w{border-left-color:#D97706}#ix-host .ix-kpi.n{border-left-color:#B42318}#ix-host .ix-kpi.i{border-left-color:#0E7490}
#ix-host .ix-card{background:#fff;border:1px solid var(--ln);border-radius:12px;padding:16px 18px;min-width:0}#ix-host .ix-card h3{margin:0 0 10px;font-size:14.5px}#ix-host .ix-card h3+h3{margin-top:14px}#ix-host .ix-ch{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}#ix-host .ix-ch h3{margin:0}
#ix-host .ix-grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
#ix-host .ix-mut{color:var(--mut);font-size:12.5px;font-weight:400}#ix-host .ix-empty{color:var(--mut);font-size:13.5px;margin:4px 0}#ix-host .ix-sub{display:block;font-size:11.5px;color:var(--mut)}
#ix-host .ix-warn{margin:0;background:#FEF6E7;border:1px solid #F6D9A8;color:#8A5300;border-radius:10px;padding:9px 12px;font-size:12.5px}
#ix-host .ix-tw{overflow-x:auto;-webkit-overflow-scrolling:touch}
#ix-host .ix-t{width:100%;border-collapse:collapse;font-size:13px}#ix-host .ix-t th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--mut);font-weight:700;padding:8px;border-bottom:1px solid var(--ln);white-space:nowrap}#ix-host .ix-t td{padding:8px;border-bottom:1px solid #EEF2F7;vertical-align:middle}#ix-host .ix-t .r{text-align:right}#ix-host .ix-t.sm{font-size:12.5px}#ix-host .ix-t td.nw{white-space:nowrap}
#ix-host .ix-col{display:flex;align-items:flex-end;gap:6px;height:160px}#ix-host .ix-cb{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px}#ix-host .ix-cb span{width:100%;max-width:26px;background:#1F63C6;border-radius:4px 4px 0 0;display:flex;flex-direction:column;justify-content:flex-start;overflow:hidden}#ix-host .ix-cb i{display:block;width:100%;background:#D97706}#ix-host .ix-cb small{font-size:10.5px;color:var(--mut)}
#ix-host .ix-leg{display:flex;gap:14px;font-size:12px;color:var(--mut);margin-top:8px}#ix-host .ix-leg i{display:inline-block;width:12px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
#ix-host .ix-cl{display:flex;flex-direction:column}#ix-host .ix-cr{display:flex;align-items:center;gap:10px;border:0;background:none;text-align:left;padding:8px 4px;border-bottom:1px solid #EEF2F7;cursor:pointer;font:inherit;color:inherit}#ix-host .ix-cr:hover{background:#F7FAFE}#ix-host .ix-cr>span:nth-child(2){flex:1;display:flex;flex-direction:column}#ix-host .ix-cr b{font-size:13.5px}#ix-host .ix-cr small{font-size:11.5px;color:var(--mut)}
#ix-host .ix-dot{width:10px;height:10px;border-radius:50%;flex:none}#ix-host .ix-dot.o{background:#15803D}#ix-host .ix-dot.w{background:#D97706}#ix-host .ix-dot.off{background:#CBD5E1}
#ix-host .ix-ls{list-style:none;margin:0;padding:0}#ix-host .ix-ls li{display:flex;flex-direction:column;padding:7px 0 7px 12px;border-left:2px solid var(--ln);font-size:13px}#ix-host .ix-ls small{font-size:11.5px;color:var(--mut)}
#ix-host .ix-xp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
#ix-host .ix-srcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:14px}#ix-host .ix-src,#ix-host .ix-fmt{display:flex;flex-direction:column;gap:2px;text-align:left;border:1px solid var(--ln);background:#fff;border-radius:10px;padding:9px 11px;cursor:pointer;font:inherit;color:inherit}#ix-host .ix-src b,#ix-host .ix-fmt b{font-size:13px}#ix-host .ix-src small,#ix-host .ix-fmt small{font-size:11.5px;color:var(--mut)}#ix-host .ix-src.on,#ix-host .ix-fmt.on{border-color:var(--a);background:#EEF4FD;box-shadow:0 0 0 2px #CFE0F7}
#ix-host .ix-fa{display:flex;gap:6px;margin:-6px 0 6px}
#ix-host .ix-flds{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px;margin-bottom:14px}#ix-host .ix-fl{display:flex;align-items:center;gap:7px;border:1px solid var(--ln);border-radius:8px;padding:6px 9px;font-size:12.5px;cursor:pointer;background:#fff}#ix-host .ix-fl.on{border-color:#9DBCE8;background:#F3F8FE}#ix-host .ix-fl span{flex:1}#ix-host .ix-fl i{font-style:normal;font-size:9.5px;font-weight:800;color:#7C3AED;background:#F3EEFF;border-radius:4px;padding:1px 4px}#ix-host .ix-fl i.s{color:#B45309;background:#FEF3E2}
#ix-host .ix-tpls{display:flex;flex-direction:column;gap:6px}#ix-host .ix-tp{display:flex;align-items:center;border:1px solid var(--ln);border-radius:9px}#ix-host .ix-tp>button:first-child{flex:1;border:0;background:none;text-align:left;padding:8px 10px;cursor:pointer;font:inherit;color:inherit;display:flex;flex-direction:column}#ix-host .ix-tp small{font-size:11.5px;color:var(--mut)}
#ix-host .ix-ic{width:30px;height:30px;border:0;background:none;color:var(--mut);border-radius:7px;cursor:pointer;font-size:17px}#ix-host .ix-ic:hover{background:#FDECEC;color:#B42318}
#ix-host .ix-fg{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}#ix-host .ix-fg>span{font-size:12.5px;font-weight:700}
#ix-host .ix-chips{display:flex;flex-wrap:wrap;gap:6px}#ix-host .ix-chip{border:1px solid var(--ln);background:#fff;border-radius:999px;padding:5px 11px;font:500 12.5px inherit;font-family:inherit;cursor:pointer;color:var(--ink)}#ix-host .ix-chip.on{background:var(--a);border-color:var(--a);color:#fff}
#ix-host .ix-dr{display:flex;align-items:center;gap:8px;font-size:12.5px}#ix-host .ix-dr input{height:34px;border:1px solid var(--ln);border-radius:8px;padding:0 8px;font:inherit}
#ix-host .ix-fmts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
#ix-host .ix-sw{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--ln);border-radius:10px;padding:10px 12px;margin-bottom:8px;cursor:pointer}#ix-host .ix-sw input{width:18px;height:18px;margin-top:2px;accent-color:var(--a)}#ix-host .ix-sw span{display:flex;flex-direction:column;gap:2px}#ix-host .ix-sw b{font-size:13px}#ix-host .ix-sw small{font-size:12px;color:var(--mut)}
#ix-host .ix-conns{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
#ix-host .ix-cn{background:#fff;border:1px solid var(--ln);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:4px}#ix-host .ix-cn.off{opacity:.65}#ix-host .ix-cn header{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}#ix-host .ix-cn>b{font-size:15px}#ix-host .ix-cn>small{font-size:12px;color:var(--mut)}#ix-host .ix-cn p{margin:4px 0;font-size:12.5px;color:var(--ink)}
#ix-host .ix-cn dl,#ix-host .ix-dl{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;margin:6px 0;font-size:12px}#ix-host .ix-cn dt,#ix-host .ix-dl dt{color:var(--mut)}#ix-host .ix-cn dd,#ix-host .ix-dl dd{margin:0}#ix-host .ix-dl{font-size:13px;gap:6px 14px;margin-top:12px}
#ix-host .ix-cn footer{display:flex;gap:6px;margin-top:auto;padding-top:6px}
#ix-host .ix-dir{display:inline-flex;font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;border-radius:5px;padding:2px 7px;background:#E6F1FB;color:#1F63C6;width:max-content}#ix-host .ix-dir.in{background:#E7F6EC;color:#15803D}#ix-host .ix-dir.both{background:#F3EEFF;color:#7C3AED}
#ix-host .ix-h2{font-size:20px;margin:8px 0 2px}
#ix-host .ix-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#ix-host .ix-sp{flex:1}
#ix-host .ix-prog{height:8px;background:#E6EEF8;border-radius:4px;overflow:hidden;margin-bottom:10px}#ix-host .ix-prog u{display:block;height:100%;background:var(--a);transition:width .2s}
#ix-host .ix-log{list-style:none;margin:0;padding:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;background:#0F1B2D;color:#D6E2F5;border-radius:10px;padding:10px 12px;min-height:150px}#ix-host .ix-log li{display:flex;gap:10px;padding:2px 0}#ix-host .ix-log time{color:#7E93B3;flex:none}#ix-host .ix-log li.w span{color:#FBBF24}#ix-host .ix-log li.o span{color:#6EE7A8}
#ix-host .ix-seg{display:inline-flex;border:1px solid var(--ln);border-radius:10px;overflow:hidden;background:#fff;align-self:flex-start}#ix-host .ix-seg button{border:0;background:#fff;padding:8px 14px;font:600 13px inherit;font-family:inherit;cursor:pointer;color:var(--ink)}#ix-host .ix-seg button+button{border-left:1px solid var(--ln)}#ix-host .ix-seg button.on{background:#EEF4FD;color:var(--a)}
#ix-host .ix-in{height:32px;border:1px solid var(--ln);border-radius:8px;padding:0 8px;font:inherit;font-size:12.5px;width:100%;min-width:110px}
#ix-host .ix-tg{position:relative;display:inline-block;width:38px;height:22px}#ix-host .ix-tg input{opacity:0;width:0;height:0}#ix-host .ix-tg i{position:absolute;inset:0;background:#CBD5E1;border-radius:11px;cursor:pointer;transition:.15s}#ix-host .ix-tg i::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:.15s}#ix-host .ix-tg input:checked+i{background:#15803D}#ix-host .ix-tg input:checked+i::after{left:19px}
#ix-host .ix-ra{display:flex;gap:8px;flex-wrap:wrap}#ix-host .ix-ra select{flex:1;min-width:220px;height:36px;border:1px solid var(--ln);border-radius:9px;padding:0 10px;font:inherit;font-size:13px}
#ix-modal .ix-ovl{position:fixed;inset:0;z-index:1000;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}#ix-modal .ix-mod{background:#fff;border-radius:16px;width:min(620px,100%);max-height:92vh;overflow:auto;padding:20px 22px;box-shadow:0 24px 60px rgba(15,23,42,.3);font-family:inherit}#ix-modal h2{margin:0 0 12px;font-size:18px}
#ix-modal .ix-form{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px;margin-bottom:8px}#ix-modal .ix-form label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600}#ix-modal .ix-form .wide{grid-column:1/-1}#ix-modal .ix-form input,#ix-modal .ix-form select{height:38px;border:1px solid var(--ln);border-radius:9px;padding:0 10px;font:inherit;font-size:13px;font-weight:400}#ix-modal .ix-chks{display:flex;flex-direction:column;gap:6px}#ix-modal .ix-chks label{flex-direction:row;align-items:center;gap:8px;font-weight:400}#ix-modal .ix-chks input{height:auto}#ix-modal .ix-err{color:#B42318;font-size:13px;min-height:4px;margin-bottom:6px}
@media (max-width:1100px){#ix-host .ix-grid2,#ix-host .ix-xp{grid-template-columns:1fr}}
@media (max-width:640px){#ix-modal .ix-form,#ix-host .ix-fmts{grid-template-columns:1fr}}
`; document.head.appendChild(s);
}
})();
