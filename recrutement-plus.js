/* =====================================================================
   Eunomia HR · Module Recrutement — extensions (v1)
   Événements & écoles · Expérience candidat · Veille juridique recrutement
   Documentation & guides · Synthèses d'entretien (sans IA) · Présentation COMEX
   Greffé sur le module existant via le pont window.__EUN et l'événement
   « eun:render » : aucune fonction existante n'est modifiée.
   ===================================================================== */
(function () {
'use strict';
if (window.__RX_LOADED) return; window.__RX_LOADED = true;
const LANG = (document.documentElement.lang || 'fr');
if (LANG !== 'fr') return; // contenus rédigés en français : extension active sur l'interface FR

/* ---------------- accès à l'application ---------------- */
const E = () => window.__EUN;
const S = () => E().S;
const DB = () => E().DB;
const role = () => (S().user ? S().user.profil_acces : '');
const isRH = () => role() === 'RH_ADMIN';
const isMgr = () => role() === 'MANAGER';
const me = () => S().user;
const C = id => DB().collabs.find(c => c.id == id);
const OF = id => DB().offres.find(o => o.id == id);
const CD = id => DB().cands.find(c => c.id == id);
const nm = c => c ? c.prenom + ' ' + c.nom : '—';
const canOffer = o => !!o && (isRH() || (isMgr() && (o.managerId == me().id || (o.equipe || []).includes(me().id))));
const HIRED = 'Recruté', REFUSED = 'Refusé';
const STAGES = ['Nouvelle candidature', 'Préqualification', 'Entretien RH', 'Entretien manager', 'Offre', 'Recruté'];
const SVN = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Comptabilité et finance', VENTES: 'Ventes', LOG: 'Logistique', DG: 'Direction générale' };

/* ---------------- utilitaires ---------------- */
const p2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const D = s => new Date(s + 'T12:00:00');
const TODAY = () => iso(new Date());
const addD = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const addM = (s, n) => { const d = D(s); d.setDate(1); d.setMonth(d.getMonth() + n); return iso(d); };
const diff = (a, b) => Math.round((D(a) - D(b)) / 864e5);
const fr = s => s ? D(s).toLocaleDateString('fr-FR') : '—';
const frL = s => s ? D(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
const nowS = () => new Date().toISOString();
const frT = s => s ? new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const num = (n, d = 1) => n == null || isNaN(n) ? '—' : Number(n).toLocaleString('fr-FR', { maximumFractionDigits: d });
const eur = n => n == null || n === '' || isNaN(n) ? '—' : Number(n).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const okD = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(D(s));
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: nowS(), by: nm(me()), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };
function persist() { try { E().save(); } catch (e) {} }
const hireDate = c => { const h = (c.history || []).find(x => x.stage === HIRED); return h ? h.at : null; };
const reached = (c, s) => c.stage === s || (c.history || []).some(h => h.stage === s);

/* ---------------- mini-composants (classes CSS du SIRH) ---------------- */
const badge = (t, k) => `<span class="bd ${k || 'g'}">${esc(t)}</span>`;
const card = (t, b, x = '') => `<section class="card ${x}">${t ? `<h2>${t}</h2>` : ''}${b}</section>`;
const kpi = (l, v, s = '', k = '') => `<div class="kpi rx-kpi ${k}"><b>${v}</b><span>${esc(l)}</span>${s ? `<small>${s}</small>` : ''}</div>`;
const empty = t => `<p class="empty">${t}</p>`;
const tbl = (h, rows, e = 'Aucun élément à afficher.') => rows.length ? `<div class="tw"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : empty(e);
const X = (l, a, id = '', cls = '', v = '') => `<button type="button" class="btn ${cls}" data-x="${a}"${id !== '' ? ` data-id="${esc(id)}"` : ''}${v !== '' ? ` data-v="${esc(v)}"` : ''}>${l}</button>`;
const XL = (l, a, id = '', v = '') => `<button type="button" class="link" data-x="${a}"${id !== '' ? ` data-id="${esc(id)}"` : ''}${v !== '' ? ` data-v="${esc(v)}"` : ''}>${l}</button>`;
const sel = (k, v, label, opts, x = '') => `<label class="rx-fl"><span>${esc(label)}</span><select data-xf="${k}" ${x}>${opts.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}"${String(a) === String(v ?? '') ? ' selected' : ''}>${esc(b)}</option>`; }).join('')}</select></label>`;
const inp = (k, v, label, type = 'text', x = '') => `<label class="rx-fl"><span>${esc(label)}</span><input data-xf="${k}" id="rxf_${k}" type="${type}" value="${esc(v ?? '')}" ${x}></label>`;
// champs de formulaire (modale)
const F = (l, n, v = '', t = 'text', x = '') => `<label class="f"><span>${l}</span><input name="${n}" type="${t}" value="${esc(v ?? '')}" ${x}></label>`;
const SEL = (l, n, opts, v = '', x = '') => `<label class="f"><span>${l}</span><select name="${n}" ${x}>${opts.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}"${String(a) === String(v ?? '') ? ' selected' : ''}>${esc(b)}</option>`; }).join('')}</select></label>`;
const TA = (l, n, v = '', x = '') => `<label class="f wide"><span>${l}</span><textarea name="${n}" ${x}>${esc(v ?? '')}</textarea></label>`;
const CHK = (l, n, on) => `<label class="rx-chk"><input type="checkbox" name="${n}"${on ? ' checked' : ''}> <span>${l}</span></label>`;
const hbars = (d, col = 'var(--acc,#1F63C6)', fmt = v => num(v)) => { const m = Math.max(1, ...d.map(x => x.v || 0)); return d.length ? `<div class="rx-hb">${d.map(x => `<div class="rx-hbr"><span title="${esc(x.l)}">${esc(x.l)}</span><div class="rx-tr"><i style="width:${Math.round((x.v || 0) / m * 100)}%;background:${x.c || col}"></i></div><b>${x.t != null ? x.t : fmt(x.v)}</b></div>`).join('')}</div>` : empty('Aucune donnée.'); };
const stars5 = n => n == null ? '—' : `<span class="rx-score" title="${num(n, 1)} sur 5">${num(n, 1)}<small>/5</small></span>`;

/* ---------------- état local ---------------- */
const RX = window.__RX = { f: {}, modal: null, evtId: null, synId: null, docId: null, comex: null, aiBusy: false };
const TABS = () => {
  const t = [['rx_evt', 'Événements & écoles'], ['rx_xp', 'Expérience candidat'], ['rx_jur', 'Veille juridique'], ['rx_doc', 'Documentation & guides'], ['rx_syn', 'Synthèses d’entretien']];
  if (isRH()) return t;
  if (isMgr()) return t.filter(x => x[0] !== 'rx_xp');
  return [];
};
const RXA = {}; // actions (data-x)
const VIEWS = {}; // contenus des onglets

/* ---------------- données (DB.rx) ---------------- */
function rx() {
  const d = DB();
  if (!d.rx || typeof d.rx !== 'object' || !d.rx.v) { d.rx = seedRx(); persist(); }
  const r = d.rx;
  ['schools', 'events', 'surveys', 'invites', 'actions', 'docs', 'syn', 'jurUser'].forEach(k => { if (!Array.isArray(r[k])) r[k] = []; });
  r.syn.forEach(synMig);
  r.alerts = r.alerts || {}; r.xpCfg = r.xpCfg || { stages: ['Entretien RH', 'Entretien manager', HIRED, REFUSED], delay: 2, active: true };
  r.comex = r.comex || {};
  return r;
}
/* ---------------- données de démonstration (fictives) ---------------- */
function seedRx() {
  const r = rng(20261124), pick = a => a[Math.floor(r() * a.length)], T = TODAY();
  const rh = DB().collabs.filter(c => c.profil_acces === 'RH_ADMIN');
  const rh1 = (rh[0] || me() || {}).id, rh2 = (rh[1] || rh[0] || {}).id;
  const schools = [
    ['s1', 'Université Seine-Ouest', 'Université', 'Nanterre', 'Bureau des stages et de l’insertion', 'Partenaire'],
    ['s2', 'École de commerce de Lutèce', 'École', 'Paris', 'Service relations entreprises', 'Partenaire'],
    ['s3', 'École d’ingénieurs Numéria', 'École', 'Nantes', 'Pôle carrières', 'Partenaire'],
    ['s4', 'IUT Loire-Atlantique', 'Université', 'Nantes', 'Chargée de relations entreprises', 'Cible'],
    ['s5', 'CFA des métiers du numérique', 'CFA', 'Paris', 'Responsable placement alternance', 'Partenaire'],
    ['s6', 'CFA Logistique Rhône', 'CFA', 'Lyon', 'Développeur de l’apprentissage', 'Cible'],
    ['s7', 'Université Lyon-Confluence', 'Université', 'Lyon', 'Service orientation et insertion', 'Ponctuel'],
    ['s8', 'France Travail — agence Paris 15e', 'Partenaire institutionnel', 'Paris', 'Conseiller entreprises', 'Partenaire'],
    ['s9', 'APEC — centre Île-de-France', 'Partenaire institutionnel', 'Paris', 'Consultante relations entreprises', 'Ponctuel'],
    ['s10', 'Mission Locale de Nantes', 'Partenaire institutionnel', 'Nantes', 'Chargé de relations entreprises', 'Cible'],
    ['s11', 'France Travail — agence Lyon 7e', 'Partenaire institutionnel', 'Lyon', 'Conseillère entreprises', 'Ponctuel']
  ].map(([id, nom, type, ville, contact, relation]) => ({ id, nom, type, ville, contact, email: '', tel: '', relation, notes: 'Établissement fictif (démonstration).' }));
  const CK = t => {
    const base = ['Valider le budget et le bon de commande', 'Réserver le stand / la salle', 'Préparer les offres à présenter', 'Commander les supports (kakemono, flyers)', 'Désigner les ambassadeurs et managers présents', 'Préparer le formulaire de consentement des contacts', 'Organiser la logistique (transport, badges)', 'Planifier le débrief et la relance des contacts'];
    return base.map((x, i) => ({ t: x, done: t === 'Réalisé' ? true : t === 'Confirmé' ? i < 5 : t === 'À préparer' ? i < 1 : i < 3 }));
  };
  const E = (id, nom, type, d, lieu, sid, org, resp, budget, statut, dep) => ({ id, nom, type, date: d, heure: '09:30', lieu, schoolId: sid, organisateur: org, respId: resp, budget, depense: dep, statut, checklist: CK(statut), contacts: [], bilan: null, notes: '' });
  const ev = [
    E('e1', 'Forum entreprises Numéria', 'Forum école', addD(T, -58), 'Campus Numéria, Nantes', 's3', 'École d’ingénieurs Numéria', rh1, 2400, 'Réalisé', 2150),
    E('e2', 'Job dating alternance numérique', 'Job dating', addD(T, -36), 'CFA des métiers du numérique, Paris', 's5', 'CFA des métiers du numérique', rh2, 800, 'Réalisé', 640),
    E('e3', 'Salon de l’emploi logistique', 'Salon de recrutement', addD(T, -21), 'Eurexpo, Lyon', 's11', 'France Travail — agence Lyon 7e', rh2, 3500, 'Réalisé', 3720),
    E('e4', 'Intervention « Métiers de la finance »', 'Intervention en établissement', addD(T, -9), 'École de commerce de Lutèce, Paris', 's2', 'Eunomia (RH)', rh1, 300, 'Réalisé', 180),
    E('e5', 'Journée portes ouvertes Eunomia Nantes', 'Journée portes ouvertes', addD(T, 12), 'Site Eunomia, Nantes', 's10', 'Eunomia (RH)', rh1, 1500, 'Confirmé', 0),
    E('e6', 'Job dating cadres commerciaux', 'Job dating', addD(T, 19), 'APEC — centre Île-de-France, Paris', 's9', 'APEC', rh2, 600, 'Confirmé', 0),
    E('e7', 'Forum stages & alternance Seine-Ouest', 'Forum école', addD(T, 41), 'Université Seine-Ouest, Nanterre', 's1', 'Université Seine-Ouest', rh1, 1200, 'À préparer', 0),
    E('e8', 'Atelier CV avec la Mission Locale', 'Intervention en établissement', addD(T, 63), 'Mission Locale de Nantes', 's10', 'Mission Locale de Nantes', rh2, 0, 'Planifié', 0)
  ];
  // contacts rencontrés : rattachés à des candidatures existantes quand c'est cohérent
  const cands = DB().cands.slice();
  const used = new Set();
  const FN = ['Inès', 'Hugo', 'Maëlle', 'Rayan', 'Lina', 'Théo', 'Clara', 'Adam', 'Jade', 'Noé', 'Zoé', 'Sacha', 'Léna', 'Yanis', 'Eva', 'Malo'], LN = ['GIRARD', 'BONNET', 'FONTAINE', 'CHEVALIER', 'GARNIER', 'FAURE', 'ROUSSEL', 'BLANC', 'GUERIN', 'MULLER', 'HENRY', 'PERRIN', 'MOREAU', 'LAMBERT', 'DUPUIS', 'LEMAIRE'];
  const FORM = { e1: 'Ingénieur informatique (M2)', e2: 'BTS SIO en alternance', e3: 'Bac pro logistique', e4: 'Master contrôle de gestion' };
  const SV = { e1: 'IT', e2: 'IT', e3: 'LOG', e4: 'COMPTA' };
  ['e1', 'e2', 'e3', 'e4'].forEach((eid, k) => {
    const e = ev.find(x => x.id === eid), n = [7, 6, 8, 5][k];
    const pool = cands.filter(c => !used.has(c.id) && c.dateCand >= e.date && (OF(c.offreId) || {}).service === SV[eid]).sort((a, b) => (b.stage === HIRED) - (a.stage === HIRED) || (STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage)));
    for (let i = 0; i < n; i++) {
      const link = i < Math.min(pool.length, [3, 2, 3, 1][k]) ? pool[i] : null;
      if (link) used.add(link.id);
      const consent = link ? true : r() > .25;
      e.contacts.push({ id: uid('k'), prenom: link ? link.prenom : pick(FN), nom: link ? link.nom : pick(LN), email: link ? link.email : '', tel: '', formation: FORM[eid], interet: link ? link.offreId : '', consent, consentDate: consent ? e.date : '', candId: link ? link.id : null, notes: '' });
    }
    const linked = e.contacts.filter(c => c.candId).map(c => CD(c.candId));
    e.bilan = { participants: [120, 45, 260, 38][k], contacts: e.contacts.length, candidatures: Math.max(linked.length, [6, 5, 9, 2][k]), entretiens: Math.max(linked.filter(c => reached(c, 'Entretien RH')).length, [3, 3, 4, 1][k]), recrutements: linked.filter(c => c.stage === HIRED).length, commentaire: ['Bonne affluence sur le stand ; profils développeurs juniors nombreux.', 'Format court efficace ; prévoir davantage d’offres en alternance.', 'Stand bien situé ; budget dépassé (transport du mobilier).', 'Échanges de qualité avec les étudiants de M2.'][k] };
  });
  // questionnaires de satisfaction (réponses anonymes : aucun identifiant candidat n'est conservé)
  const surveys = [], COM = {
    pos: ['Processus clair et échanges cordiaux.', 'Entretien bien préparé, questions en lien avec le poste.', 'Réponse rapide après chaque étape, merci.', 'Annonce précise sur les missions et le salaire.', 'Bonne présentation de l’équipe et du poste.'],
    neg: ['Délai de réponse trop long après l’entretien RH.', 'Annonce peu précise sur la rémunération.', 'Refus reçu sans explication.', 'Plusieurs reports de l’entretien manager.', 'Peu d’informations sur les étapes suivantes.']
  };
  const stg = ['Entretien RH', 'Entretien manager', HIRED, REFUSED], svs = ['IT', 'RH', 'COMPTA', 'VENTES', 'LOG'];
  for (let i = 0; i < 86; i++) {
    const st = stg[i % 4 === 0 ? 2 : Math.floor(r() * 4)], hired = st === HIRED, ref = st === REFUSED;
    const b = hired ? 4.2 : ref ? 3.0 : 3.7, sc = () => Math.max(1, Math.min(5, Math.round(b + (r() - .5) * 2.4)));
    const s = { clarte: sc(), echanges: sc(), delais: Math.max(1, sc() - (r() > .55 ? 1 : 0)), entretiens: sc() };
    const g = Math.max(1, Math.min(5, Math.round((s.clarte + s.echanges + s.delais + s.entretiens) / 4 + (r() - .5))));
    surveys.push({ id: uid('q'), date: addD(T, -Math.floor(r() * 300)), etape: st, issue: hired ? 'Recruté' : ref ? 'Non retenu' : 'En cours', service: pick(svs), scores: s, global: g, comment: r() > .55 ? (g >= 4 ? pick(COM.pos) : pick(COM.neg)) : '' });
  }
  const invites = DB().cands.filter(c => ['Entretien RH', 'Entretien manager', HIRED, REFUSED].includes(c.stage)).slice(0, 60).map((c, i) => ({ id: uid('i'), candId: c.id, etape: c.stage, date: (c.history || []).slice(-1)[0] ? (c.history.slice(-1)[0].at) : T, statut: i % 3 === 0 ? 'Répondu' : 'Envoyé' }));
  const actions = [
    { id: 'a1', titre: 'Envoyer une réponse sous 5 jours ouvrés après chaque entretien', axe: 'Délais de réponse', resp: rh1, echeance: addD(T, 30), statut: 'En cours', origine: 'Note « délais » inférieure à 3,5/5' },
    { id: 'a2', titre: 'Afficher la fourchette de rémunération dans toutes les annonces', axe: 'Clarté des annonces', resp: rh2, echeance: addD(T, 45), statut: 'À lancer', origine: 'Commentaires candidats + projet de loi transparence salariale' },
    { id: 'a3', titre: 'Personnaliser les messages de refus après entretien', axe: 'Qualité des échanges', resp: rh1, echeance: addD(T, -10), statut: 'Terminée', origine: 'Commentaires des candidats non retenus' },
    { id: 'a4', titre: 'Former les managers à l’entretien structuré', axe: 'Entretiens', resp: rh2, echeance: addD(T, 75), statut: 'À lancer', origine: 'Plan qualité recrutement' }
  ];
  // synthèses d'entretien de démonstration
  const syn = [];
  const sc = DB().cands.filter(c => ['Entretien manager', 'Offre'].includes(c.stage) && OF(c.offreId) && OF(c.offreId).managerId).slice(0, 3);
  sc.forEach((c, i) => {
    const o = OF(c.offreId), au = o.recruteurId || rh1, st = ['Transmise', 'Retour manager', 'Brouillon'][i];
    const s = {
      id: 'y' + (i + 1), candId: c.id, offreId: o.id, type: 'Entretien RH', date: addD(T, -6 + i), auteur: au,
      notes: `Entretien RH de 45 min. ${c.exp || 3} ans d’expérience déclarés. Compétences citées : ${(c.skills || []).slice(0, 3).join(', ')}. Motivé par le contenu du poste et le travail en équipe. Disponibilité : ${c.dispo || 'à préciser'}. Prétentions dans la fourchette de l’offre. À approfondir : niveau d’autonomie sur les projets transverses.`,
      sec: {
        exp: `${c.exp || 3} ans d’expérience déclarés sur des fonctions proches du poste ${o.titre}.`,
        comp: `Compétences citées par le candidat : ${(c.skills || []).slice(0, 3).join(', ')}.`,
        motiv: 'Motivé par le contenu du poste et le travail en équipe.',
        forts: 'Expérience en lien direct avec le poste ; prétentions dans la fourchette de l’offre.',
        approf: 'Niveau d’autonomie sur les projets transverses.'
      },
      avis: i === 2 ? '' : 'Favorable', statut: st, managerId: o.managerId, validePar: i < 2 ? au : null, valideLe: i < 2 ? addD(T, -5 + i) + 'T10:00:00.000Z' : null, transmisLe: i < 2 ? addD(T, -5 + i) + 'T10:05:00.000Z' : null, lu: i === 1,
      feedback: i === 1 ? [{ by: o.managerId, at: addD(T, -3) + 'T16:20:00.000Z', avis: 'Favorable', txt: 'Profil intéressant. Je souhaite vérifier en entretien la pratique des projets transverses.' }] : [],
      hist: [{ at: addD(T, -6 + i) + 'T09:00:00.000Z', by: au, a: 'Brouillon créé' }].concat(i < 2 ? [{ at: addD(T, -5 + i) + 'T10:00:00.000Z', by: au, a: 'Synthèse validée' }, { at: addD(T, -5 + i) + 'T10:05:00.000Z', by: au, a: 'Transmise au manager' }] : []).concat(i === 1 ? [{ at: addD(T, -3) + 'T16:20:00.000Z', by: o.managerId, a: 'Retour du manager enregistré' }] : []),
      ia: false
    };
    syn.push(s);
  });
  return { v: 1, seededAt: T, schools, events: ev, surveys, invites, actions, docs: [], syn, jurUser: [], alerts: {}, xpCfg: { stages: ['Entretien RH', 'Entretien manager', HIRED, REFUSED], delay: 2, active: true }, comex: {} };
}
/* ---------------- styles complémentaires (mêmes jetons que le SIRH) ---------------- */
const CSS = `

.rx-steps{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 4px}
.rx-steps span{display:inline-flex;align-items:center;gap:7px;padding:6px 12px 6px 6px;border-radius:99px;background:var(--surface,#fff);border:1px solid var(--line,#D8E3F0);font-size:12.5px;color:var(--mut,#52667F)}
.rx-steps i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:700;background:var(--line,#E5EAF0);color:var(--mut,#52667F)}
.rx-steps span.dn{color:var(--ink,#102A43)}.rx-steps span.dn i{background:var(--acc,#1F63C6);color:#fff}
.rx-steps span.cu{border-color:var(--acc,#1F63C6);color:var(--acc,#1F63C6);font-weight:700}.rx-steps span.cu i{background:#fff;color:var(--acc,#1F63C6);box-shadow:0 0 0 2px var(--acc,#1F63C6)}
.rx-sg{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px 16px}
.rx-sg textarea{min-height:84px}
.rx-mut{font-size:13px;color:var(--mut,#52667F);margin:8px 0 0}
.rx-req{color:#B42318}
.rx-seg{display:inline-flex;border:1px solid var(--line,#D8E3F0);border-radius:10px;overflow:hidden;background:var(--surface,#fff)}
.rx-seg button{border:0;background:transparent;padding:8px 16px;font:600 13px inherit;font-family:inherit;color:var(--ink,#102A43);cursor:pointer}
.rx-seg button+button{border-left:1px solid var(--line,#D8E3F0)}
.rx-seg button.on.o{background:#E8F5EC;color:#1E6B39}.rx-seg button.on.w{background:#FFF4E5;color:#9A5B00}.rx-seg button.on.n{background:#FDECEC;color:#A61B1B}
.rx-bar{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;position:sticky;bottom:0;padding:12px 0;background:linear-gradient(transparent,var(--bg,#F4F6FA) 30%);z-index:2}
.rx-prev{display:flex;justify-content:center}
.rx-doc{background:#fff;max-width:820px;width:100%;border:1px solid var(--line,#D8E3F0);border-radius:12px;box-shadow:0 6px 24px rgba(16,42,67,.08);padding:34px 40px;color:#1F2937;border-top:4px solid var(--acc,#1F63C6)}
.rx-doc header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:18px}
.rx-doc header small{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--acc,#1F63C6)}
.rx-doc h4{font-size:24px;margin:6px 0 4px;color:#13233F}.rx-doc header p{margin:0;color:#5B6B7F;font-size:14px}
.rx-dg{display:grid;grid-template-columns:1fr 1fr;gap:10px 24px;background:#F5F7FA;border:1px solid #E3E8EE;border-radius:10px;padding:14px 16px;margin-bottom:22px}
.rx-dr{display:flex;flex-direction:column;gap:2px}.rx-dr span{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:#5B6B7F}.rx-dr b{font-size:13.5px;color:#1F2937}
.rx-doc h5{font-size:15px;color:#13233F;margin:18px 0 10px;padding-bottom:6px;border-bottom:2px solid #E3E8EE}
.rx-ds{margin-bottom:12px}.rx-ds h6{font-size:13px;margin:0 0 3px;color:#13233F}.rx-ds p{margin:0;font-size:13.5px;line-height:1.55}
.rx-nr{color:#8A97A8;font-style:normal}
.rx-dc{display:flex;flex-direction:column;gap:12px;border:1px solid #E3E8EE;border-radius:10px;padding:14px 16px}
.rx-doc footer{margin-top:22px;padding-top:12px;border-top:1px solid #E3E8EE;font-size:11.5px;color:#5B6B7F;line-height:1.5}
@media (max-width:700px){.rx-dg{grid-template-columns:1fr}.rx-doc{padding:22px 18px}}
.rx-sub{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}
.rx-sub button{border:1px solid var(--line,#D8E3F0);background:var(--surface,#fff);color:var(--ink,#102A43);border-radius:99px;padding:6px 14px;font:600 13px inherit;font-family:inherit;cursor:pointer}
.rx-sub button.on{background:var(--acc,#1F63C6);border-color:var(--acc,#1F63C6);color:#fff}
.rx-sec{display:flex;flex-direction:column;gap:16px}
.rx-kpi b{font-size:24px;line-height:1.1;color:var(--ink,#102A43)}.rx-kpi span{font-size:13px;color:var(--mut,#52667F)}.rx-kpi small{font-size:12px;color:var(--mut,#52667F)}
.rx-kpi{flex-direction:column!important;align-items:flex-start!important;gap:2px!important}
.rx-kpi.w{background:var(--w-bg,#FFF4E5)}.rx-kpi.n{background:var(--n-bg,#FDECEC)}
.rx-hb{display:flex;flex-direction:column;gap:8px}.rx-hbr{display:grid;grid-template-columns:minmax(110px,38%) 1fr auto;gap:10px;align-items:center;font-size:13px}
.rx-hbr span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rx-tr{height:10px;background:var(--bg-2,#EEF3F9);border-radius:6px;overflow:hidden}.rx-tr i{display:block;height:100%;border-radius:6px}
.rx-hbr b{font-variant-numeric:tabular-nums;min-width:44px;text-align:right}
.rx-fl{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mut,#52667F);font-weight:600}
.rx-fl select,.rx-fl input{min-height:36px;border:1px solid var(--line,#D8E3F0);border-radius:6px;padding:0 10px;font:14px inherit;font-family:inherit;background:var(--surface,#fff);color:var(--ink,#102A43)}
.rx-filters{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px}
.rx-filters .sp{flex:1}
.rx-chk{display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer}
.rx-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border:1px solid var(--line,#D8E3F0);border-radius:8px;overflow:hidden}
.rx-cal>div{min-height:92px;border-right:1px solid var(--line,#D8E3F0);border-bottom:1px solid var(--line,#D8E3F0);padding:6px;font-size:12px;background:var(--surface,#fff)}
.rx-cal>div:nth-child(7n){border-right:0}.rx-cal .h{min-height:0;background:var(--bg-2,#F3F7FC);font-weight:700;text-align:center;color:var(--mut,#52667F)}
.rx-cal .o{background:#FAFBFD;color:#98A2B3}.rx-cal .t{box-shadow:inset 0 0 0 2px var(--acc,#1F63C6)}
.rx-cal .d{font-weight:700;margin-bottom:4px;display:block}
.rx-ev{display:block;width:100%;text-align:left;border:0;border-left:3px solid var(--acc,#1F63C6);background:var(--acc-t,#EAF1FC);color:var(--ink,#102A43);border-radius:4px;padding:3px 6px;margin:2px 0;font:600 11.5px inherit;font-family:inherit;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rx-ev.Réalisé{border-left-color:#12B76A;background:#ECFDF3}.rx-ev.Annulé{border-left-color:#98A2B3;background:#F2F4F7;text-decoration:line-through}.rx-ev.À{border-left-color:#E0A800;background:#FFF8E1}
.rx-ck{display:flex;flex-direction:column;gap:6px}.rx-ck label{display:flex;gap:8px;align-items:flex-start;font-size:13.5px}
.rx-ck .done span{text-decoration:line-through;color:var(--mut,#52667F)}
.rx-bar{height:8px;background:var(--bg-2,#EEF3F9);border-radius:6px;overflow:hidden}.rx-bar i{display:block;height:100%;background:var(--acc,#1F63C6)}
.rx-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;margin-bottom:12px}.rx-head h3{margin:0;font-size:18px;text-transform:none;letter-spacing:0;color:var(--ink,#102A43)}.rx-head p{margin:4px 0 0;color:var(--mut,#52667F);font-size:13px}
.rx-acts{display:flex;gap:8px;flex-wrap:wrap}
.rx-dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px 18px;margin:0 0 6px}.rx-dl div{display:flex;flex-direction:column;font-size:13px}.rx-dl span{color:var(--mut,#52667F);font-size:12px}
.rx-news{display:flex;flex-direction:column;gap:12px}
.rx-new{border:1px solid var(--line,#D8E3F0);border-radius:8px;padding:14px 16px;background:var(--surface,#fff)}
.rx-new h3{margin:6px 0 6px;font-size:15.5px;line-height:1.35;text-transform:none;letter-spacing:0;color:var(--ink,#102A43)}.rx-new p{margin:6px 0;font-size:13.5px;line-height:1.5}
.rx-new .meta{display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--mut,#52667F)}
.rx-new .imp{background:var(--acc-t,#EAF1FC);border-radius:6px;padding:8px 10px}
.rx-new.unread{border-left:4px solid var(--y-d,#E0A800)}
.rx-doc{line-height:1.55;font-size:14px}.rx-doc h1{font-size:19px;margin:4px 0 10px}.rx-doc h2{font-size:15.5px;margin:16px 0 6px}.rx-doc ul{margin:4px 0 8px;padding-left:22px}.rx-doc p{margin:6px 0}
.rx-doc .q{padding-left:14px;border-left:3px solid var(--y-d,#E0A800);margin:6px 0}
.rx-docs{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.rx-dcard{border:1px solid var(--line,#D8E3F0);border-radius:8px;padding:14px;background:var(--surface,#fff);display:flex;flex-direction:column;gap:6px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.rx-dcard:hover{border-color:var(--acc,#1F63C6);box-shadow:0 2px 8px rgba(16,42,67,.08)}.rx-dcard b{font-size:14.5px}.rx-dcard small{color:var(--mut,#52667F)}
.rx-score{font-weight:700;font-size:15px}.rx-score small{font-weight:500;color:var(--mut,#52667F)}
.rx-warn{background:var(--w-bg,#FFF4E5);color:var(--w,#93370D);border-radius:6px;padding:10px 12px;font-size:13px;margin:0 0 12px}
.rx-info{background:var(--acc-t,#EAF1FC);color:var(--acc-d,#174C9A);border-radius:6px;padding:10px 12px;font-size:13px;margin:0 0 12px}
.rx-err{background:var(--n-bg,#FDECEC);color:var(--n,#B42318);border-radius:6px;padding:10px 12px;font-size:13px;margin:8px 0}
.rx-syn textarea{min-height:70px}
.rx-two{display:grid;gap:16px;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
@media(max-width:1000px){.rx-two{grid-template-columns:1fr}}
.rx-cx{display:grid;gap:16px;grid-template-columns:320px minmax(0,1fr)}
@media(max-width:1100px){.rx-cx{grid-template-columns:1fr}}
.rx-cx .side{display:flex;flex-direction:column;gap:12px}
.rx-thumbs{display:flex;flex-direction:column;gap:8px}
.rx-th{display:flex;gap:10px;align-items:center;border:1px solid var(--line,#D8E3F0);border-radius:8px;padding:6px;background:var(--surface,#fff);cursor:pointer;text-align:left;font:inherit;color:inherit}
.rx-th.on{border-color:var(--acc,#1F63C6);box-shadow:0 0 0 2px var(--acc-t,#EAF1FC)}
.rx-th.off{opacity:.5}
.rx-th svg{width:112px;height:63px;flex:none;border-radius:4px;border:1px solid var(--line,#D8E3F0)}
.rx-th span{font-size:12.5px;font-weight:600;line-height:1.3}
.rx-stage{background:#E9EEF5;border-radius:8px;padding:12px}
.rx-stage svg{width:100%;height:auto;display:block;border-radius:4px;box-shadow:0 4px 18px rgba(16,42,67,.18);background:#fff}
.rx-ed{display:grid;gap:10px;margin-top:12px}
.rx-ed label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:var(--mut,#52667F)}
.rx-ed input,.rx-ed textarea,.rx-ed select{border:1px solid var(--line,#D8E3F0);border-radius:6px;padding:8px 10px;font:14px inherit;font-family:inherit;color:var(--ink,#102A43);background:var(--surface,#fff)}
.rx-ed textarea{min-height:84px;resize:vertical}
.rx-back{margin-bottom:10px}
.rx-pill{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:99px;background:#D92D20;color:#fff;font-size:11px;font-weight:700;margin-left:auto}
.rx-mod{width:min(860px,100%)!important}
.rx-mod .form{margin-bottom:6px}
.rx-mod h2{margin-top:0}
.rx-q{border:1px solid var(--line,#D8E3F0);border-radius:8px;padding:12px;margin:8px 0}
.rx-q .opts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.rx-q .opts label{border:1px solid var(--line,#D8E3F0);border-radius:6px;padding:4px 10px;cursor:pointer;font-size:13px}
.rx-q .opts input{margin-right:4px}
.rx-flag{background:#FEF3F2;border:1px solid #FECDCA;color:#B42318;border-radius:6px;padding:10px 12px;font-size:13px;margin:8px 0}
.rx-tl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:13px}.rx-tl li{border-left:2px solid var(--line,#D8E3F0);padding-left:10px}.rx-tl small{color:var(--mut,#52667F)}
`;
function ensureCSS() { if (document.getElementById('rx-css')) return; const s = document.createElement('style'); s.id = 'rx-css'; s.textContent = CSS; document.head.appendChild(s); }

/* ---------------- greffe dans le rendu de l'application ---------------- */
let painting = false;
function host() { return document.getElementById('rx-host'); }
function onRender() {
  try {
    if (!E() || !S() || !S().user) return;
    ensureCSS();
    navBadge(); synNotify();
    const v = S().view;
    if (v === 'recrut') injectRecrut();
    else if (v === 'cand') injectCand();
    paintModal();
  } catch (e) { console.error('[RX]', e); }
}
function injectRecrut() {
  const main = document.querySelector('main.content') || document.querySelector('main');
  if (!main) return;
  const tabsEl = [...main.querySelectorAll('.tabs')].find(t => t.querySelector('[data-a="rtab"]'));
  const rt = S().f.rt || '';
  const mine = TABS();
  // bouton COMEX à côté du rapport PDF existant
  setTimeout(addComexBtn, 0);
  if (!tabsEl) return;
  if (!tabsEl.querySelector('[data-v^="rx_"]')) {
    mine.forEach(([k, l]) => { const b = document.createElement('button'); b.className = 'tab' + (rt === k ? ' on' : ''); b.dataset.a = 'rtab'; b.dataset.v = k; b.textContent = l; if (k === 'rx_syn') { const n = synUnread(); if (n) { const p = document.createElement('span'); p.className = 'rx-pill'; p.style.marginLeft = '6px'; p.textContent = n; b.appendChild(p); } } tabsEl.appendChild(b); });
  }
  if (rt.startsWith('rx_')) {
    tabsEl.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.v === rt));
    const body = tabsEl.nextElementSibling;
    if (!body) return;
    if (!host() || !body.contains(host())) { body.innerHTML = '<div id="rx-host"></div>'; }
    paint();
  }
  // bandeau manager : synthèses à consulter
  const n = synUnread();
  const oldNote = main.querySelector('#rx-mgr-note'); if (oldNote && (!n || oldNote.dataset.n !== String(n))) oldNote.remove();
  if (isMgr() && n && !main.querySelector('#rx-mgr-note')) {
    const ph = main.querySelector('.ph');
    if (ph) { const d = document.createElement('div'); d.id = 'rx-mgr-note'; d.dataset.n = String(n); d.className = 'rx-info'; d.innerHTML = `<b>Notification :</b> ${n} synthèse(s) d’entretien vous ont été transmise(s) par la RH et attendent votre lecture. ${XL('Consulter', 'goSyn')}`; ph.insertAdjacentElement('afterend', d); }
  }
}
function addComexBtn() {
  if (!isRH() || S().view !== 'recrut') return;
  const main = document.querySelector('main'); if (!main || main.querySelector('[data-x="comexOpen"]')) return;
  const acts = main.querySelector('.ph .acts'); if (!acts) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.dataset.x = 'comexOpen';
  b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-3px;margin-right:6px" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 13l3-3 2 2 4-4"/></svg>Présentation COMEX – KPI Recrutement';
  const rep = acts.querySelector('[data-a="cpRecPdf"]');
  if (rep) rep.insertAdjacentElement('afterend', b); else acts.appendChild(b);
}
function synNotify() {
  try { const u = me(); if (!u || !DB().rx) return; let seen = {}; try { seen = JSON.parse(sessionStorage.getItem('rx_syn_seen') || '{}'); } catch (e) {}
    const l = (DB().rx.syn || []).map(synMig), out = [];
    if (isMgr()) l.filter(s => s.managerId === u.id && s.statut === 'Transmise au manager' && !s.lu).forEach(s => { const k = u.id + ':t:' + s.id + ':' + s.transmisLe; if (!seen[k]) { seen[k] = 1; const c = CD(s.candId); out.push('Nouvelle synthèse d’entretien à consulter : ' + nm(c) + ', transmise par ' + nm(C(s.auteur)) + ' (Recrutement › Synthèses d’entretien).'); } });
    if (isRH()) l.filter(s => s.statut === 'Retour manager reçu' && !s.retourLu && synMine(s)).forEach(s => { const f = (s.feedback || []).slice(-1)[0] || {}, k = u.id + ':r:' + s.id + ':' + f.at; if (!seen[k]) { seen[k] = 1; out.push('Retour du manager ' + nm(C(f.by)) + ' sur la synthèse de ' + nm(CD(s.candId)) + ' (Recrutement › Synthèses d’entretien).'); } });
    if (out.length) { try { sessionStorage.setItem('rx_syn_seen', JSON.stringify(seen)); } catch (e) {} setTimeout(() => toast(out.length > 1 ? out.length + ' notifications : ' + out[0] : out[0], 'i'), 400); }
  } catch (e) {}
}
function navBadge() {
  const n = synUnread(); const b = document.querySelector('button.nv[data-v="recrut"]');
  if (!b) return; const old = b.querySelector('.rx-pill'); if (old) old.remove();
  if (n) { const p = document.createElement('span'); p.className = 'rx-pill'; p.textContent = n; p.title = n + ' synthèse(s) d’entretien à consulter'; b.appendChild(p); }
}
function injectCand() {
  const main = document.querySelector('main'); if (!main) return;
  const c = CD(S().id); if (!c || !canOffer(OF(c.offreId))) return;
  const acts = main.querySelector('.ph .acts') || main.querySelector('.card.prof .acts') || main.querySelector('.prof .acts');
  if (acts && !acts.querySelector('[data-x="synNewFor"]')) { acts.insertAdjacentHTML('beforeend', X('Synthèse d’entretien', 'synNewFor', c.id, 'ghost')); }
  const list = rx().syn.filter(s => s.candId == c.id && synCanSee(s));
  if (list.length && !main.querySelector('#rx-cand-syn')) {
    const ph = main.querySelector('.card.prof') || main.querySelector('.ph');
    if (ph) ph.insertAdjacentHTML('afterend', `<div id="rx-cand-syn" style="margin:16px 0">${card('Synthèses d’entretien', tbl(['Date', 'Type', 'Auteur', 'Statut', ''], list.map(s => [fr(s.date), esc(s.type), esc(nm(C(s.auteur))), synBadge(s), XL('Ouvrir', 'synOpen', s.id)])))}</div>`);
  }
}

/* ---------------- peinture de l'onglet courant ---------------- */
function paint() {
  const h = host(); if (!h || painting) return;
  painting = true;
  try {
    const rt = S().f.rt; const allowed = TABS().some(t => t[0] === rt) || (rt === 'rx_comex' && isRH());
    const f = VIEWS[rt];
    const ae = document.activeElement, fid = ae && ae.id && h.contains(ae) ? ae.id : null, pos = fid && ae.selectionStart != null ? ae.selectionStart : null;
    h.innerHTML = !allowed ? card('', empty('Accès réservé : cet espace n’est pas disponible pour votre profil.')) : (f ? f() : '');
    if (fid) { const n = document.getElementById(fid); if (n) { n.focus(); try { if (pos != null) n.setSelectionRange(pos, pos); } catch (e) {} } }
    if (VIEWS['after_' + rt]) VIEWS['after_' + rt]();
  } catch (e) { console.error('[RX]', e); h.innerHTML = `<div class="rx-err">Erreur d’affichage : ${esc(e.message)}</div>`; }
  painting = false;
}
const refresh = () => { paint(); navBadge(); };
function goTab(t) { S().f.rt = t; if (S().view !== 'recrut') E().go('recrut'); else E().render(); }

/* ---------------- modale ---------------- */
function openModal(m) { RX.modal = m; paintModal(); }
function closeModal() { RX.modal = null; paintModal(); }
function paintModal() {
  let el = document.getElementById('rx-modal');
  if (!RX.modal) { if (el) el.remove(); return; }
  const m = RX.modal, x = MODALS[m.t] ? MODALS[m.t](m) : null; if (!x) { RX.modal = null; if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'rx-modal'; document.body.appendChild(el); }
  el.innerHTML = `<div class="ovl" data-xo="1"><form class="mod rx-mod" data-xform="${m.t}" role="dialog" aria-modal="true" aria-label="${esc(x.t)}" novalidate><h2>${esc(x.t)}</h2>${x.b}<div class="rx-err" role="alert" hidden></div><div class="mfoot">${x.extra || ''}<button type="button" class="btn ghost" data-x="mclose">${x.nof ? 'Fermer' : 'Annuler'}</button>${x.nof ? '' : `<button class="btn" type="submit">${x.ok || 'Enregistrer'}</button>`}</div></form></div>`;
  const first = el.querySelector('input:not([type=checkbox]),select,textarea'); if (first && !el.dataset.f) { el.dataset.f = 1; setTimeout(() => first.focus(), 30); }
}
const MODALS = {}, SUBMIT = {};
function formData(f) { const o = {}; [...f.elements].forEach(e => { if (!e.name) return; if (e.type === 'checkbox') { if (e.dataset.multi) { o[e.name] = o[e.name] || []; if (e.checked) o[e.name].push(e.value); } else o[e.name] = e.checked; } else if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else o[e.name] = e.value; }); return o; }

/* ---------------- délégation d'événements ---------------- */
document.addEventListener('click', e => {
  const o = e.target.closest('[data-xo]'); if (o && e.target === o) { closeModal(); return; }
  const t = e.target.closest('[data-x]'); if (!t) return;
  const f = RXA[t.dataset.x]; if (!f) return;
  e.preventDefault(); e.stopPropagation();
  try { f(t.dataset.id, t.dataset.v, t, e); } catch (err) { console.error('[RX]', err); toast('Action impossible : ' + err.message, 'n'); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-xform]'); if (!f) return; e.preventDefault();
  const h = SUBMIT[f.dataset.xform]; if (!h) return;
  let err = null; try { err = h(formData(f), f); } catch (x) { console.error('[RX]', x); err = 'Erreur : ' + x.message; }
  const box = f.querySelector('.rx-err');
  if (err) { box.hidden = false; box.textContent = err; return; }
  persist(); closeModal(); refresh();
});
let deb = null;
function onField(e) {
  const t = e.target.closest('[data-xf]'); if (!t) return;
  const k = t.dataset.xf, v = t.type === 'checkbox' ? t.checked : t.value;
  if (k.startsWith('cx.')) { comexField(k.slice(3), v, t, e.type); return; }
  if (k.startsWith('sy.')) { synField(k.slice(3), v, t); return; }
  RX.f[k] = v; if (k === 'q' || k.endsWith('q')) { clearTimeout(deb); deb = setTimeout(paint, 180); } else paint();
}
document.addEventListener('change', e => { if (e.target.closest('[data-xf]') && e.target.tagName !== 'INPUT' || (e.target.type === 'checkbox' || e.target.type === 'date' || e.target.type === 'month')) onField(e); });
document.addEventListener('input', e => { const t = e.target.closest('[data-xf]'); if (t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['checkbox', 'date', 'month'].includes(t.type)))) onField(e); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && RX.modal) closeModal(); });

RXA.mclose = () => closeModal();
function askConfirm(msg, cb) { RX.cb = cb; openModal({ t: 'confirm', msg }); }
MODALS.confirm = m => ({ t: 'Confirmation', ok: 'Confirmer', b: `<p>${esc(m.msg)}</p>` });
SUBMIT.confirm = () => { const cb = RX.cb; RX.cb = null; if (cb) cb(); };
RXA.sub = (id, v) => { RX.f[id] = v; paint(); };
RXA.goSyn = () => { RX.synId = null; RX.f.synView = 'list'; goTab('rx_syn'); };

/* ---------------- téléchargements ---------------- */
let DLP = null;
function downloadBlob(name, blob) {
  if (window.__EUN_SAVE) return window.__EUN_SAVE(name, blob);
  const fb = () => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000); toast('Fichier généré : ' + name); };
  if (!DLP) DLP = (window.__EUN_DL || ((window.claude && typeof window.claude.use === 'function') ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null)));
  return DLP.then(d => {
    if (!d) return fb();
    return d.save({ filename: name, data: blob }).then(r => { if (r && r.status === 'saved') toast('Fichier téléchargé : ' + name); }).catch(e => {
      const c = e && e.code; if (c === 'declined') return;
      if (c === 'rejected_extension' || c === 'extension_not_enabled') return toast('Ce format ne peut pas être téléchargé depuis cette vue.', 'n');
      if (c === 'rate_limited') return toast('Une demande de téléchargement est déjà ouverte.', 'w');
      fb();
    });
  });
}
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'document';
/* =====================================================================
   1. Événements RH & relations écoles
   ===================================================================== */
const EV_TYPES = ['Forum école', 'Salon de recrutement', 'Job dating', 'Journée portes ouvertes', 'Intervention en établissement'];
const EV_ST = ['Planifié', 'À préparer', 'Confirmé', 'Réalisé', 'Annulé'];
const EV_STK = { 'Planifié': 'g', 'À préparer': 'w', 'Confirmé': 'i', 'Réalisé': 'o', 'Annulé': 'n' };
const SC_TYPES = ['École', 'Université', 'CFA', 'Partenaire institutionnel'];
const canEditEv = () => isRH();
const school = id => rx().schools.find(s => s.id === id);
const evById = id => rx().events.find(e => e.id === id);
const ckPct = e => e.checklist.length ? Math.round(e.checklist.filter(x => x.done).length / e.checklist.length * 100) : 0;
function evBilan(e) {
  const b = e.bilan || {}, linked = e.contacts.filter(c => c.candId).map(c => CD(c.candId)).filter(Boolean);
  return { participants: b.participants ?? null, contacts: e.contacts.length, consent: e.contacts.filter(c => c.consent).length, candidatures: b.candidatures ?? linked.length, entretiens: b.entretiens ?? linked.filter(c => reached(c, 'Entretien RH')).length, recrutements: Math.max(b.recrutements || 0, linked.filter(c => c.stage === HIRED).length), linked: linked.length, linkedHired: linked.filter(c => c.stage === HIRED).length, commentaire: b.commentaire || '' };
}
function evFiltered() {
  const f = RX.f; const q = norm(f.evq || '');
  return rx().events.filter(e => (!f.evs || f.evs === '*' || e.schoolId === f.evs) && (!f.evst || f.evst === '*' || e.statut === f.evst) && (!f.evty || f.evty === '*' || e.type === f.evty) && (!f.evd1 || e.date >= f.evd1) && (!f.evd2 || e.date <= f.evd2) && (!q || norm(e.nom + ' ' + e.lieu + ' ' + e.organisateur).includes(q))).sort((a, b) => a.date.localeCompare(b.date));
}
VIEWS.rx_evt = function () {
  if (RX.evtId && evById(RX.evtId)) return evDetail(evById(RX.evtId));
  const sv = RX.f.evv || 'cal', r = rx(), T = TODAY();
  const up = r.events.filter(e => e.date >= T && e.statut !== 'Annulé'), done = r.events.filter(e => e.statut === 'Réalisé');
  const bil = done.map(evBilan), bud = r.events.filter(e => e.date.slice(0, 4) === T.slice(0, 4)).reduce((s, e) => s + (+e.budget || 0), 0), spent = r.events.reduce((s, e) => s + (+e.depense || 0), 0);
  const hires = bil.reduce((s, b) => s + b.recrutements, 0);
  let h = `<div class="rx-head"><div><h3>Événements RH & relations écoles</h3><p>Forums, salons, job datings, portes ouvertes et interventions. Les contacts rencontrés ne sont recontactés qu’avec leur consentement.</p></div><div class="rx-acts">${canEditEv() ? X('Nouvel événement', 'evNew') + X('Ajouter un établissement', 'scNew', '', 'ghost') : ''}</div></div>`;
  h += `<div class="kpis">${kpi('Événements à venir', up.length, up[0] ? 'prochain : ' + fr(up[0].date) : '')}${kpi('Événements réalisés', done.length)}${kpi('Contacts rencontrés', r.events.reduce((s, e) => s + e.contacts.length, 0), r.events.reduce((s, e) => s + e.contacts.filter(c => c.consent).length, 0) + ' ont consenti à être recontactés')}${kpi('Recrutements issus des événements', hires)}${kpi('Budget de l’année', eur(bud), 'dépensé : ' + eur(spent))}</div>`;
  h += `<div class="rx-sub" style="margin-top:16px">${[['cal', 'Calendrier'], ['list', 'Liste et filtres'], ['dir', 'Répertoire des établissements'], ['bil', 'Bilans']].map(([k, l]) => `<button type="button" class="${sv === k ? 'on' : ''}" data-x="sub" data-id="evv" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (sv === 'cal') h += evCal();
  if (sv === 'list') h += evList();
  if (sv === 'dir') h += scDir();
  if (sv === 'bil') h += evBilans();
  return `<div class="rx-sec">${h}</div>`;
};
function evFiltersBar() {
  const f = RX.f;
  return `<div class="rx-filters">${inp('evq', f.evq, 'Rechercher un événement')}${sel('evs', f.evs || '*', 'Établissement', [['*', 'Tous']].concat(rx().schools.map(s => [s.id, s.nom])))}${sel('evty', f.evty || '*', 'Type', [['*', 'Tous']].concat(EV_TYPES))}${sel('evst', f.evst || '*', 'Statut', [['*', 'Tous']].concat(EV_ST))}${inp('evd1', f.evd1, 'Du', 'date')}${inp('evd2', f.evd2, 'Au', 'date')}${X('Réinitialiser', 'evReset', '', 'ghost sm')}</div>`;
}
RXA.evReset = () => { ['evq', 'evs', 'evty', 'evst', 'evd1', 'evd2'].forEach(k => delete RX.f[k]); paint(); };
function evCal() {
  const m = RX.f.evm || TODAY().slice(0, 7), first = D(m + '-01'), dow = (first.getDay() + 6) % 7, start = addD(m + '-01', -dow), T = TODAY();
  const list = evFiltered();
  let cells = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(d => `<div class="h">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = addD(start, i), evs = list.filter(e => e.date === d);
    cells += `<div class="${d.slice(0, 7) !== m ? 'o' : ''}${d === T ? ' t' : ''}"><span class="d">${D(d).getDate()}</span>${evs.map(e => `<button type="button" class="rx-ev ${esc(e.statut.split(' ')[0])}" data-x="evOpen" data-id="${e.id}" title="${esc(e.nom + ' · ' + e.type + ' · ' + e.statut)}">${esc(e.nom)}</button>`).join('')}</div>`;
    if (i >= 34 && addD(start, i + 1).slice(0, 7) !== m && D(addD(start, i + 1)).getDay() === 1) break;
  }
  const lbl = D(m + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return card('', `${evFiltersBar()}<div class="rx-head"><div class="rx-acts">${X('‹ Mois précédent', 'evMonth', '-1', 'ghost sm')}${X('Aujourd’hui', 'evMonth', '0', 'ghost sm')}${X('Mois suivant ›', 'evMonth', '1', 'ghost sm')}</div><h3 style="text-transform:capitalize">${lbl}</h3></div><div class="rx-cal">${cells}</div>
  ${card('Prochains événements', tbl(['Date', 'Événement', 'Type', 'Établissement', 'Préparation', 'Statut'], list.filter(e => e.date >= T).slice(0, 6).map(e => [fr(e.date), XL(esc(e.nom), 'evOpen', e.id), esc(e.type), esc((school(e.schoolId) || {}).nom || '—'), `<div class="rx-bar" title="${ckPct(e)} %"><i style="width:${ckPct(e)}%"></i></div><small>${ckPct(e)} %</small>`, badge(e.statut, EV_STK[e.statut])]), 'Aucun événement à venir pour ces filtres.'), 'rx-in')}`);
}
RXA.evMonth = id => { const m = RX.f.evm || TODAY().slice(0, 7); RX.f.evm = id === '0' ? TODAY().slice(0, 7) : addM(m + '-01', +id).slice(0, 7); paint(); };
function evList() {
  const l = evFiltered();
  return card('', evFiltersBar() + tbl(['Date', 'Événement', 'Type', 'Lieu', 'Établissement', 'Responsable RH', 'Budget', 'Contacts', 'Statut'], l.map(e => [fr(e.date), XL(esc(e.nom), 'evOpen', e.id), esc(e.type), esc(e.lieu), esc((school(e.schoolId) || {}).nom || '—'), esc(nm(C(e.respId))), eur(e.budget), e.contacts.length, badge(e.statut, EV_STK[e.statut])]), 'Aucun événement ne correspond à ces filtres.'));
}
function scDir() {
  const f = RX.f, q = norm(f.scq || '');
  const l = rx().schools.filter(s => (!f.sct || f.sct === '*' || s.type === f.sct) && (!q || norm(s.nom + ' ' + s.ville + ' ' + s.contact).includes(q)));
  const cnt = id => rx().events.filter(e => e.schoolId === id).length;
  return card('', `<div class="rx-filters">${inp('scq', f.scq, 'Rechercher un établissement')}${sel('sct', f.sct || '*', 'Type', [['*', 'Tous']].concat(SC_TYPES))}</div>` + tbl(['Établissement', 'Type', 'Ville', 'Contact', 'Relation', 'Événements', ''], l.map(s => [`<b>${esc(s.nom)}</b>`, badge(s.type, s.type === 'Partenaire institutionnel' ? 'i' : s.type === 'CFA' ? 'w' : 'g'), esc(s.ville), esc(s.contact) + (s.email ? `<br><small>${esc(s.email)}</small>` : ''), esc(s.relation), cnt(s.id), canEditEv() ? XL('Modifier', 'scEdit', s.id) : '']), 'Aucun établissement.') + '<p class="rx-info" style="margin-top:12px">Les partenaires institutionnels (France Travail, APEC, Missions Locales) figurent dans le répertoire à titre de contacts. Aucune connexion à leurs plateformes n’est active dans cette démonstration.</p>');
}
function evBilans() {
  const l = rx().events.filter(e => e.statut === 'Réalisé').sort((a, b) => b.date.localeCompare(a.date));
  const rows = l.map(e => { const b = evBilan(e); return [fr(e.date), XL(esc(e.nom), 'evOpen', e.id), b.participants ?? '—', b.contacts, b.consent, b.candidatures, b.entretiens, b.recrutements, eur(e.depense), b.recrutements ? eur((+e.depense || 0) / b.recrutements) : '—']; });
  const byType = EV_TYPES.map(t => ({ l: t, v: l.filter(e => e.type === t).reduce((s, e) => s + evBilan(e).candidatures, 0) })).filter(x => x.v);
  return `<div class="grid">${card('Candidatures générées par type d’événement', hbars(byType))}${card('Contacts et consentement', hbars([{ l: 'Contacts rencontrés', v: l.reduce((s, e) => s + e.contacts.length, 0) }, { l: 'Consentement à être recontacté', v: l.reduce((s, e) => s + e.contacts.filter(c => c.consent).length, 0), c: '#12B76A' }, { l: 'Rattachés à une candidature', v: l.reduce((s, e) => s + e.contacts.filter(c => c.candId).length, 0), c: '#E0A800' }]))}</div>` + card('Bilans après événement', tbl(['Date', 'Événement', 'Participants', 'Contacts', 'Consentements', 'Candidatures', 'Entretiens', 'Recrutements', 'Dépense', 'Coût / recrutement'], rows, 'Aucun événement réalisé.'));
}
function evDetail(e) {
  const s = school(e.schoolId), b = evBilan(e), ed = canEditEv(), T = TODAY();
  let h = `<div class="rx-back">${XL('← Retour aux événements', 'evBack')}</div><div class="rx-head"><div><h3>${esc(e.nom)} ${badge(e.statut, EV_STK[e.statut])}</h3><p>${esc(e.type)} · ${frL(e.date)}${e.heure ? ' · ' + esc(e.heure) : ''} · ${esc(e.lieu)}</p></div><div class="rx-acts">${ed ? X('Modifier', 'evEdit', e.id, 'ghost') + (e.statut !== 'Réalisé' && e.date <= T ? X('Marquer comme réalisé', 'evDone', e.id, 'ghost') : '') + X('Saisir le bilan', 'evBil', e.id) : ''}</div></div>`;
  h += card('Fiche événement', `<div class="rx-dl"><div><span>Établissement / partenaire</span><b>${esc(s ? s.nom : '—')}</b></div><div><span>Organisateur</span><b>${esc(e.organisateur || '—')}</b></div><div><span>Responsable RH</span><b>${esc(nm(C(e.respId)))}</b></div><div><span>Budget prévu</span><b>${eur(e.budget)}</b></div><div><span>Dépense réelle</span><b>${eur(e.depense)}</b></div><div><span>Statut</span><b>${esc(e.statut)}</b></div></div>${e.notes ? `<p>${esc(e.notes)}</p>` : ''}`);
  h += `<div class="rx-two">` + card(`Checklist de préparation · ${ckPct(e)} %`, `<div class="rx-bar" style="margin-bottom:10px"><i style="width:${ckPct(e)}%"></i></div><div class="rx-ck">${e.checklist.map((x, i) => `<label class="${x.done ? 'done' : ''}"><input type="checkbox" data-x="ckT" data-id="${e.id}" data-v="${i}"${x.done ? ' checked' : ''}${ed ? '' : ' disabled'}> <span>${esc(x.t)}</span>${ed ? `<button type="button" class="link" data-x="ckDel" data-id="${e.id}" data-v="${i}" aria-label="Supprimer" style="margin-left:auto">Supprimer</button>` : ''}</label>`).join('') || empty('Aucune tâche.')}</div>${ed ? `<div class="rx-filters" style="margin-top:10px"><label class="rx-fl" style="flex:1"><span>Nouvelle tâche</span><input id="rx-ck-new" type="text" placeholder="Ex. : imprimer les QR codes de la page carrière"></label>${X('Ajouter', 'ckAdd', e.id, 'sm')}</div>` : ''}`) +
    card('Bilan après événement', e.statut === 'Réalisé' || e.bilan ? `<div class="kpis">${kpi('Participants', b.participants ?? '—')}${kpi('Candidatures reçues', b.candidatures)}${kpi('Entretiens réalisés', b.entretiens)}${kpi('Recrutements finalisés', b.recrutements)}</div><p style="font-size:13px;color:var(--mut)">${b.linked} contact(s) rattaché(s) à une candidature, dont ${b.linkedHired} recruté(s). ${b.recrutements ? 'Coût par recrutement : ' + eur((+e.depense || 0) / b.recrutements) + '.' : ''}</p>${b.commentaire ? `<p>${esc(b.commentaire)}</p>` : ''}` : empty('Le bilan se saisit après l’événement (participants, candidatures, entretiens, recrutements).')) + `</div>`;
  h += card(`Contacts rencontrés · ${e.contacts.length}`, `<p class="rx-info">Seuls les contacts ayant donné leur consentement peuvent être recontactés. Données limitées au strict nécessaire, conservées 2 ans maximum après le dernier contact (recommandation CNIL).</p>${ed ? `<div class="rx-acts" style="margin-bottom:10px">${X('Ajouter un contact', 'ctNew', e.id, 'sm')}</div>` : ''}` + tbl(['Contact', 'Formation / profil', 'Intérêt', 'Consentement', 'Candidature rattachée', ''], e.contacts.map(c => { const cd = c.candId ? CD(c.candId) : null; return [`<b>${esc(c.prenom + ' ' + c.nom)}</b>${c.email && c.consent ? `<br><small>${esc(c.email)}</small>` : ''}`, esc(c.formation || '—'), esc(c.interet ? (OF(c.interet) || {}).titre || '—' : '—'), c.consent ? badge('Oui · ' + fr(c.consentDate), 'o') : badge('Non : ne pas recontacter', 'n'), cd ? `${canOffer(OF(cd.offreId)) ? `<button type="button" class="link" data-a="go" data-id="${cd.id}" data-v="cand">${esc(cd.prenom + ' ' + cd.nom)}</button>` : esc(cd.prenom + ' ' + cd.nom)}<br><small>${esc((OF(cd.offreId) || {}).titre || '')} · ${esc(cd.stage)}</small>` : '—', ed ? XL('Modifier', 'ctEdit', e.id + '|' + c.id) : '']; }), 'Aucun contact enregistré.'));
  return `<div class="rx-sec">${h}</div>`;
}
RXA.evOpen = id => { RX.evtId = id; if (S().f.rt !== 'rx_evt') goTab('rx_evt'); else paint(); window.scrollTo(0, 0); };
RXA.evBack = () => { RX.evtId = null; paint(); };
RXA.ckT = (id, v, el) => { if (!canEditEv()) return; const e = evById(id); e.checklist[+v].done = el.checked; persist(); paint(); };
RXA.ckDel = (id, v) => { const e = evById(id); e.checklist.splice(+v, 1); persist(); paint(); };
RXA.ckAdd = id => { const i = document.getElementById('rx-ck-new'), t = (i && i.value || '').trim(); if (!t) return toast('Saisissez l’intitulé de la tâche.', 'w'); evById(id).checklist.push({ t, done: false }); persist(); paint(); };
RXA.evDone = id => { const e = evById(id); e.statut = 'Réalisé'; audit('Événement réalisé : ' + e.nom); persist(); openModal({ t: 'evBil', id }); paint(); };
RXA.evNew = () => openModal({ t: 'ev' });
RXA.evEdit = id => openModal({ t: 'ev', id });
RXA.evBil = id => openModal({ t: 'evBil', id });
RXA.scNew = () => openModal({ t: 'sc' });
RXA.scEdit = id => openModal({ t: 'sc', id });
RXA.ctNew = id => openModal({ t: 'ct', id });
RXA.ctEdit = k => { const [id, cid] = k.split('|'); openModal({ t: 'ct', id, cid }); };
const rhOpts = () => DB().collabs.filter(c => c.profil_acces === 'RH_ADMIN' && c.statut !== 'Sorti').map(c => [c.id, nm(c)]);
MODALS.ev = m => { const e = m.id ? evById(m.id) : { type: EV_TYPES[0], statut: 'Planifié', respId: me().id, date: addD(TODAY(), 14), heure: '09:30', budget: '', depense: '' };
  return { t: m.id ? 'Modifier l’événement' : 'Nouvel événement', b: `<div class="form">${F('Nom de l’événement', 'nom', e.nom, 'text', 'required')}${SEL('Type', 'type', EV_TYPES, e.type)}${F('Date', 'date', e.date, 'date')}${F('Heure', 'heure', e.heure, 'time')}${F('Lieu', 'lieu', e.lieu)}${SEL('Établissement / partenaire', 'schoolId', [['', '—']].concat(rx().schools.map(s => [s.id, s.nom])), e.schoolId)}${F('Organisateur', 'organisateur', e.organisateur)}${SEL('Responsable RH', 'respId', rhOpts(), e.respId)}${F('Budget prévu (€)', 'budget', e.budget, 'number', 'min="0" step="50"')}${F('Dépense réelle (€)', 'depense', e.depense, 'number', 'min="0" step="10"')}${SEL('Statut', 'statut', EV_ST, e.statut)}${TA('Notes', 'notes', e.notes)}</div>`, extra: m.id ? `<button type="button" class="btn ghost danger" data-x="evDel" data-id="${m.id}" style="margin-right:auto">Supprimer</button>` : '' }; };
SUBMIT.ev = d => {
  if (!canEditEv()) return 'Action réservée à la RH.';
  if (!d.nom.trim()) return 'Le nom de l’événement est obligatoire.'; if (!okD(d.date)) return 'Date invalide.'; if (d.budget !== '' && +d.budget < 0) return 'Budget invalide.';
  const m = RX.modal, o = { nom: d.nom.trim(), type: d.type, date: d.date, heure: d.heure, lieu: d.lieu.trim(), schoolId: d.schoolId, organisateur: d.organisateur.trim(), respId: +d.respId, budget: d.budget === '' ? 0 : +d.budget, depense: d.depense === '' ? 0 : +d.depense, statut: d.statut, notes: d.notes };
  if (m.id) { Object.assign(evById(m.id), o); audit('Événement modifié : ' + o.nom); toast('Événement enregistré.'); }
  else { const e = Object.assign({ id: uid('e'), checklist: ['Valider le budget', 'Réserver le stand / la salle', 'Préparer les offres à présenter', 'Commander les supports', 'Désigner les ambassadeurs présents', 'Préparer le formulaire de consentement', 'Planifier le débrief et les relances'].map(t => ({ t, done: false })), contacts: [], bilan: null }, o); rx().events.push(e); RX.evtId = e.id; audit('Événement créé : ' + o.nom); toast('Événement créé.'); }
};
RXA.evDel = id => { const r = rx(), e = evById(id); if (!e) return; askConfirm('Supprimer définitivement l’événement « ' + e.nom + ' » et ses contacts ?', () => { r.events = r.events.filter(x => x.id !== id); RX.evtId = null; audit('Événement supprimé : ' + e.nom); persist(); closeModal(); refresh(); toast('Événement supprimé.'); }); };
MODALS.evBil = m => { const e = evById(m.id), b = evBilan(e);
  return { t: 'Bilan : ' + e.nom, b: `<p class="rx-info">Valeurs pré-remplies à partir des contacts rattachés aux candidatures (${b.linked} rattaché(s)). Vous pouvez les corriger avec vos chiffres terrain.</p><div class="form">${F('Nombre de participants', 'participants', b.participants ?? '', 'number', 'min="0"')}${F('Candidatures reçues', 'candidatures', b.candidatures, 'number', 'min="0"')}${F('Entretiens réalisés', 'entretiens', b.entretiens, 'number', 'min="0"')}${F('Recrutements finalisés', 'recrutements', b.recrutements, 'number', 'min="0"')}${F('Dépense réelle (€)', 'depense', e.depense, 'number', 'min="0"')}${TA('Commentaire / enseignements', 'commentaire', b.commentaire)}</div>` }; };
SUBMIT.evBil = d => { const e = evById(RX.modal.id); const n = k => d[k] === '' ? null : +d[k]; if (['participants', 'candidatures', 'entretiens', 'recrutements'].some(k => n(k) != null && (n(k) < 0 || !Number.isInteger(n(k))))) return 'Les valeurs doivent être des nombres entiers positifs.';
  if (n('entretiens') > n('candidatures') && n('candidatures') != null) return 'Le nombre d’entretiens ne peut pas dépasser le nombre de candidatures.';
  if (n('recrutements') > n('entretiens') && n('entretiens') != null) return 'Le nombre de recrutements ne peut pas dépasser le nombre d’entretiens.';
  e.bilan = { participants: n('participants'), candidatures: n('candidatures'), entretiens: n('entretiens'), recrutements: n('recrutements'), commentaire: d.commentaire.trim() }; e.depense = +d.depense || 0; if (e.statut !== 'Annulé') e.statut = 'Réalisé'; audit('Bilan saisi : ' + e.nom); toast('Bilan enregistré.'); };
MODALS.sc = m => { const s = m.id ? school(m.id) : { type: 'École', relation: 'Cible' };
  return { t: m.id ? 'Modifier l’établissement' : 'Ajouter un établissement ou un partenaire', b: `<div class="form">${F('Nom', 'nom', s.nom, 'text', 'required')}${SEL('Type', 'type', SC_TYPES, s.type)}${F('Ville', 'ville', s.ville)}${F('Contact (fonction)', 'contact', s.contact)}${F('E-mail de contact', 'email', s.email, 'email')}${F('Téléphone', 'tel', s.tel, 'tel')}${SEL('Relation', 'relation', ['Partenaire', 'Cible', 'Ponctuel'], s.relation)}${TA('Notes', 'notes', s.notes)}</div>` }; };
SUBMIT.sc = d => { if (!canEditEv()) return 'Action réservée à la RH.'; if (!d.nom.trim()) return 'Le nom est obligatoire.'; if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return 'E-mail invalide.';
  const o = { nom: d.nom.trim(), type: d.type, ville: d.ville.trim(), contact: d.contact.trim(), email: d.email.trim(), tel: d.tel.trim(), relation: d.relation, notes: d.notes };
  if (RX.modal.id) Object.assign(school(RX.modal.id), o); else rx().schools.push(Object.assign({ id: uid('s') }, o)); toast('Établissement enregistré.'); };
MODALS.ct = m => { const e = evById(m.id), c = m.cid ? e.contacts.find(x => x.id === m.cid) : { consent: false };
  const offs = DB().offres.filter(o => ['Ouverte', 'Pourvue'].includes(o.statut)), cands = DB().cands.filter(x => canOffer(OF(x.offreId))).sort((a, b) => a.nom.localeCompare(b.nom));
  return { t: (m.cid ? 'Modifier le contact' : 'Nouveau contact') + ' · ' + e.nom, b: `<div class="form">${F('Prénom', 'prenom', c.prenom, 'text', 'required')}${F('Nom', 'nom', c.nom, 'text', 'required')}${F('E-mail', 'email', c.email, 'email')}${F('Téléphone', 'tel', c.tel, 'tel')}${F('Formation / profil', 'formation', c.formation)}${SEL('Offre qui l’intéresse', 'interet', [['', '—']].concat(offs.map(o => [o.id, o.titre])), c.interet)}${SEL('Rattacher à une candidature existante', 'candId', [['', 'Aucune']].concat(cands.map(x => [x.id, x.nom + ' ' + x.prenom + ' · ' + ((OF(x.offreId) || {}).titre || '')])), c.candId || '')}${TA('Notes (professionnelles uniquement)', 'notes', c.notes)}</div>${CHK('La personne consent à être recontactée par Eunomia au sujet de ses offres (consentement recueilli sur place, révocable à tout moment).', 'consent', c.consent)}`, extra: m.cid ? `<button type="button" class="btn ghost danger" data-x="ctDel" data-id="${m.id}|${m.cid}" style="margin-right:auto">Supprimer</button>` : '' }; };
SUBMIT.ct = d => { if (!canEditEv()) return 'Action réservée à la RH.'; if (!d.prenom.trim() || !d.nom.trim()) return 'Prénom et nom obligatoires.'; if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return 'E-mail invalide.';
  const e = evById(RX.modal.id), cid = RX.modal.cid, ex = cid ? e.contacts.find(x => x.id === cid) : null;
  if (d.candId && e.contacts.some(x => x.candId == d.candId && x.id !== cid)) return 'Cette candidature est déjà rattachée à un autre contact de l’événement.';
  const o = { prenom: d.prenom.trim(), nom: d.nom.trim().toUpperCase(), email: d.email.trim(), tel: d.tel.trim(), formation: d.formation.trim(), interet: d.interet ? +d.interet : '', candId: d.candId ? +d.candId : null, notes: d.notes.trim(), consent: !!d.consent, consentDate: d.consent ? ((ex && ex.consent && ex.consentDate) || TODAY()) : '' };
  if (ex) Object.assign(ex, o); else e.contacts.push(Object.assign({ id: uid('k') }, o)); audit('Contact événement enregistré (' + e.nom + ')'); toast('Contact enregistré.'); };
RXA.ctDel = k => { const [id, cid] = k.split('|'), e = evById(id); askConfirm('Supprimer ce contact ?', () => { e.contacts = e.contacts.filter(x => x.id !== cid); persist(); closeModal(); refresh(); toast('Contact supprimé.'); }); };
/* =====================================================================
   2. Expérience candidat
   ===================================================================== */
const XP_CRIT = [['clarte', 'Clarté de l’annonce'], ['echanges', 'Qualité des échanges'], ['delais', 'Délais de réponse'], ['entretiens', 'Déroulement des entretiens']];
const XP_MIN = 5; // seuil de confidentialité : aucun résultat affiché sous 5 réponses
const ACT_ST = ['À lancer', 'En cours', 'Terminée', 'Abandonnée'], ACT_K = { 'À lancer': 'g', 'En cours': 'w', 'Terminée': 'o', 'Abandonnée': 'n' };
function xpPeriod() { const p = RX.f.xpp || '365', T = TODAY(); return p === 'all' ? '0000-00-00' : addD(T, -(+p)); }
function xpList() { const from = xpPeriod(), f = RX.f; return rx().surveys.filter(s => s.date >= from && (!f.xps || f.xps === '*' || s.service === f.xps) && (!f.xpe || f.xpe === '*' || s.etape === f.xpe)); }
const masked = l => l.length < XP_MIN;
function xpAgg(l) { if (masked(l)) return null; const a = { n: l.length, global: avg(l.map(s => s.global)), sat: l.filter(s => s.global >= 4).length / l.length * 100 }; XP_CRIT.forEach(([k]) => a[k] = avg(l.map(s => s.scores[k]))); return a; }
const MSK = `<span class="bd g" title="Moins de ${XP_MIN} réponses : résultat masqué pour protéger l’anonymat">Effectif insuffisant</span>`;
VIEWS.rx_xp = function () {
  if (!isRH()) return card('', empty('Espace réservé à la RH.'));
  const sv = RX.f.xpv || 'dash';
  let h = `<div class="rx-head"><div><h3>Expérience candidat</h3><p>Questionnaires facultatifs et anonymes. Les résultats sont agrégés et masqués en dessous de ${XP_MIN} réponses.</p></div><div class="rx-acts">${X('Aperçu du questionnaire', 'xpPreview', '', 'ghost')}${X('Paramétrer les envois', 'xpCfg', '', 'ghost')}</div></div>`;
  h += `<div class="rx-sub">${[['dash', 'Tableau de bord'], ['cmp', 'Recrutés / non retenus'], ['com', 'Commentaires'], ['act', 'Plan d’amélioration']].map(([k, l]) => `<button type="button" class="${sv === k ? 'on' : ''}" data-x="sub" data-id="xpv" data-v="${k}">${l}</button>`).join('')}</div>`;
  h += `<div class="rx-filters">${sel('xpp', RX.f.xpp || '365', 'Période', [['90', '3 derniers mois'], ['180', '6 derniers mois'], ['365', '12 derniers mois'], ['all', 'Tout l’historique']])}${sel('xps', RX.f.xps || '*', 'Service', [['*', 'Tous']].concat(Object.keys(SVN).filter(k => k !== 'DG').map(k => [k, SVN[k]])))}${sel('xpe', RX.f.xpe || '*', 'Étape du questionnaire', [['*', 'Toutes'], ['Entretien RH', 'Après entretien RH'], ['Entretien manager', 'Après entretien manager'], [HIRED, 'Après recrutement'], [REFUSED, 'Après refus']])}</div>`;
  const l = xpList();
  if (sv === 'dash') h += xpDash(l);
  if (sv === 'cmp') h += xpCmp(l);
  if (sv === 'com') h += xpCom(l);
  if (sv === 'act') h += xpAct();
  return `<div class="rx-sec">${h}</div>`;
};
function xpDash(l) {
  const a = xpAgg(l), inv = rx().invites, rep = inv.filter(i => i.statut === 'Répondu').length;
  if (!a) return `<div class="rx-warn">Moins de ${XP_MIN} réponses pour ces filtres : les résultats sont masqués afin de préserver l’anonymat des répondants. Élargissez la période ou retirez un filtre.</div>`;
  const months = []; for (let i = 5; i >= 0; i--) { const m = addM(TODAY().slice(0, 7) + '-01', -i).slice(0, 7); const lm = l.filter(s => s.date.slice(0, 7) === m); months.push({ l: D(m + '-01').toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }), v: masked(lm) ? 0 : avg(lm.map(s => s.global)), t: masked(lm) ? 'n.d.' : num(avg(lm.map(s => s.global)), 1) + '/5' }); }
  const weak = XP_CRIT.map(([k, n]) => ({ k, n, v: a[k] })).sort((x, y) => x.v - y.v)[0];
  return `<div class="kpis">${kpi('Satisfaction globale', num(a.global, 1) + ' / 5', a.n + ' réponse(s)')}${kpi('Candidats satisfaits', num(a.sat, 0) + ' %', 'note globale ≥ 4')}${kpi('Taux de réponse aux questionnaires', inv.length ? num(rep / inv.length * 100, 0) + ' %' : '—', rep + ' / ' + inv.length + ' invitations (simulées)')}${kpi('Point le plus faible : ' + weak.n, num(weak.v, 1) + ' / 5', 'critère le moins bien noté', weak.v < 3.5 ? 'w' : '')}</div>
  <div class="grid" style="margin-top:16px">${card('Notes moyennes par critère (sur 5)', hbars(XP_CRIT.map(([k, n]) => ({ l: n, v: a[k], t: num(a[k], 1), c: a[k] < 3.5 ? '#E0A800' : '#1F63C6' }))))}${card('Évolution de la note globale (6 derniers mois)', hbars(months, '#12B76A', v => num(v, 1)) + `<small>« n.d. » : moins de ${XP_MIN} réponses sur le mois.</small>`)}</div>
  ${card('Par étape du processus', tbl(['Étape', 'Réponses', 'Globale', ...XP_CRIT.map(x => x[1])], ['Entretien RH', 'Entretien manager', HIRED, REFUSED].map(st => { const g = xpAgg(l.filter(s => s.etape === st)); return [st === HIRED ? 'Après recrutement' : st === REFUSED ? 'Après refus' : st === 'Entretien RH' ? 'Après l’entretien RH' : 'Après l’entretien manager', l.filter(s => s.etape === st).length, g ? stars5(g.global) : MSK, ...XP_CRIT.map(([k]) => g ? stars5(g[k]) : MSK)]; })))}`;
}
function xpCmp(l) {
  const H = l.filter(s => s.issue === 'Recruté'), N = l.filter(s => s.issue === 'Non retenu'), a = xpAgg(H), b = xpAgg(N);
  const rows = [['Note globale', 'global']].concat(XP_CRIT.map(([k, n]) => [n, k])).map(([n, k]) => [n, a ? stars5(a[k]) : MSK, b ? stars5(b[k]) : MSK, a && b ? `<b style="color:${a[k] - b[k] > 1 ? '#B42318' : 'inherit'}">${num(a[k] - b[k], 1)}</b>` : '—']);
  const gap = a && b ? XP_CRIT.map(([k, n]) => ({ n, g: a[k] - b[k] })).sort((x, y) => y.g - x.g)[0] : null;
  return card('Candidats recrutés et candidats non retenus', `<p class="rx-info">Comparaison des retours selon l’issue de la candidature (${H.length} recruté(s), ${N.length} non retenu(s)). Un écart fort signale une étape où l’expérience des candidats non retenus se dégrade.</p>` + tbl(['Critère', 'Recrutés', 'Non retenus', 'Écart'], rows) + (gap ? `<p style="margin-top:10px">Écart le plus marqué : <b>${esc(gap.n)}</b> (${num(gap.g, 1)} point). Piste : soigner ce point pour les candidats non retenus (message de refus personnalisé, délai annoncé).</p>` : ''));
}
function xpCom(l) {
  const q = norm(RX.f.xpq || ''), wc = l.filter(s => s.comment && (!q || norm(s.comment).includes(q)));
  if (masked(l)) return `<div class="rx-warn">Moins de ${XP_MIN} réponses pour ces filtres : commentaires masqués.</div>`;
  const pos = wc.filter(s => s.global >= 4).length;
  return card(`Commentaires des candidats · ${wc.length}`, `<div class="rx-filters">${inp('xpq', RX.f.xpq, 'Rechercher dans les commentaires')}</div><p style="font-size:13px;color:var(--mut)">${pos} commentaire(s) positif(s), ${wc.length - pos} à améliorer. Les commentaires sont anonymes et affichés sans date précise ni offre pour éviter toute ré-identification.</p>` + tbl(['Période', 'Étape', 'Note', 'Commentaire'], wc.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40).map(s => [D(s.date).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }), esc(s.etape === HIRED ? 'Après recrutement' : s.etape === REFUSED ? 'Après refus' : s.etape), stars5(s.global), esc(s.comment)]), 'Aucun commentaire.'));
}
function xpAct() {
  const l = rx().actions;
  return card('Actions d’amélioration de l’expérience candidat', `<div class="rx-acts" style="margin-bottom:10px">${X('Nouvelle action', 'actNew', '', 'sm')}</div>` + tbl(['Action', 'Axe', 'Origine', 'Responsable', 'Échéance', 'Statut', ''], l.map(a => [`<b>${esc(a.titre)}</b>`, esc(a.axe), `<small>${esc(a.origine || '—')}</small>`, esc(nm(C(a.resp))), a.echeance < TODAY() && !['Terminée', 'Abandonnée'].includes(a.statut) ? `<span style="color:#B42318;font-weight:600">${fr(a.echeance)}</span>` : fr(a.echeance), badge(a.statut, ACT_K[a.statut]), XL('Modifier', 'actEdit', a.id)]), 'Aucune action.'));
}
RXA.actNew = () => openModal({ t: 'act' }); RXA.actEdit = id => openModal({ t: 'act', id });
MODALS.act = m => { const a = m.id ? rx().actions.find(x => x.id === m.id) : { statut: 'À lancer', resp: me().id, echeance: addD(TODAY(), 30), axe: XP_CRIT[0][1] };
  return { t: m.id ? 'Modifier l’action' : 'Nouvelle action d’amélioration', b: `<div class="form">${F('Action', 'titre', a.titre, 'text', 'required')}${SEL('Axe', 'axe', XP_CRIT.map(x => x[1]).concat(['Autre']), a.axe)}${SEL('Responsable', 'resp', rhOpts(), a.resp)}${F('Échéance', 'echeance', a.echeance, 'date')}${SEL('Statut', 'statut', ACT_ST, a.statut)}${TA('Origine / constat', 'origine', a.origine)}</div>` }; };
SUBMIT.act = d => { if (!d.titre.trim()) return 'L’intitulé est obligatoire.'; if (!okD(d.echeance)) return 'Échéance invalide.'; const o = { titre: d.titre.trim(), axe: d.axe, resp: +d.resp, echeance: d.echeance, statut: d.statut, origine: d.origine.trim() };
  if (RX.modal.id) Object.assign(rx().actions.find(x => x.id === RX.modal.id), o); else rx().actions.push(Object.assign({ id: uid('a') }, o)); toast('Action enregistrée.'); };
RXA.xpCfg = () => openModal({ t: 'xpCfg' });
MODALS.xpCfg = () => { const c = rx().xpCfg; return { t: 'Paramétrage des questionnaires', b: `<p class="rx-info">Le questionnaire est facultatif : le candidat peut l’ignorer sans conséquence sur sa candidature. Les réponses ne sont jamais rattachées au dossier du candidat. Dans cette démonstration, aucun e-mail n’est réellement envoyé : les invitations sont simulées.</p>${CHK('Envoi automatique activé', 'active', c.active)}<p style="font-weight:600;margin:12px 0 6px">Proposer le questionnaire après :</p>${['Entretien RH', 'Entretien manager', HIRED, REFUSED].map(s => `<label class="rx-chk"><input type="checkbox" name="stages" data-multi="1" value="${esc(s)}"${c.stages.includes(s) ? ' checked' : ''}> <span>${s === HIRED ? 'Le recrutement (offre acceptée)' : s === REFUSED ? 'Un refus' : s === 'Entretien RH' ? 'L’entretien RH' : 'L’entretien manager'}</span></label>`).join('')}<div class="form" style="margin-top:12px">${F('Délai d’envoi après l’étape (jours)', 'delay', c.delay, 'number', 'min="0" max="15"')}</div>` }; };
SUBMIT.xpCfg = d => { if (!d.stages || !d.stages.length) return 'Sélectionnez au moins une étape.'; const n = +d.delay; if (!(n >= 0 && n <= 15)) return 'Délai entre 0 et 15 jours.'; rx().xpCfg = { stages: d.stages, delay: n, active: !!d.active }; toast('Paramétrage enregistré.'); };
RXA.xpPreview = () => openModal({ t: 'xpForm' });
MODALS.xpForm = () => ({ t: 'Questionnaire candidat (aperçu)', ok: 'Enregistrer une réponse de test', b: `<p class="rx-info">Voici ce que reçoit le candidat. Toutes les questions sont facultatives. Enregistrer ici ajoute une réponse anonyme de démonstration.</p>${SEL('Étape concernée', 'etape', [['Entretien RH', 'Après l’entretien RH'], ['Entretien manager', 'Après l’entretien manager'], [HIRED, 'Après le recrutement'], [REFUSED, 'Après un refus']])}${SEL('Service', 'service', Object.keys(SVN).filter(k => k !== 'DG').map(k => [k, SVN[k]]))}` + XP_CRIT.concat([['global', 'Satisfaction globale']]).map(([k, n]) => `<div class="rx-q"><b>${esc(n)}</b><div class="opts">${[1, 2, 3, 4, 5].map(i => `<label><input type="radio" name="${k}" value="${i}">${i}</label>`).join('')}<label><input type="radio" name="${k}" value="" checked>Sans avis</label></div></div>`).join('') + TA('Un commentaire ? (facultatif — merci de ne pas indiquer d’informations personnelles)', 'comment', '') });
SUBMIT.xpForm = d => { const sc = {}; let any = false; XP_CRIT.forEach(([k]) => { sc[k] = d[k] ? +d[k] : null; if (d[k]) any = true; }); if (!d.global && !any && !d.comment.trim()) return 'Le questionnaire est vide.';
  const vals = XP_CRIT.map(([k]) => sc[k]).filter(v => v != null); XP_CRIT.forEach(([k]) => { if (sc[k] == null) sc[k] = Math.round(avg(vals) || 3); });
  rx().surveys.push({ id: uid('q'), date: TODAY(), etape: d.etape, issue: d.etape === HIRED ? 'Recruté' : d.etape === REFUSED ? 'Non retenu' : 'En cours', service: d.service, scores: sc, global: d.global ? +d.global : Math.round(avg(vals) || 3), comment: d.comment.trim().slice(0, 600) }); toast('Réponse anonyme enregistrée.'); };
/* =====================================================================
   3. Veille juridique RH – Recrutement (France)
   Fiches vérifiées sur sources officielles. Aucune mise à jour automatique :
   la date de dernière vérification est affichée et un avertissement apparaît
   au-delà de 30 jours.
   ===================================================================== */
const JUR_VERIFIED = '2026-11-24';
const JUR_THEMES = ['Non-discrimination à l’embauche', 'Questions en entretien', 'RGPD et conservation', 'Offres d’emploi', 'Contrats, stages et alternance', 'IA et recrutement', 'Évolutions réglementaires'];
const JUR_ST = { 'En vigueur': 'o', 'Projet de loi': 'w', 'Recommandation': 'i', 'Rapport / étude': 'g', 'Programme de contrôle': 'i' };
const JUR = [
  { id: 'j1', date: '2026-09-10', titre: 'Transparence salariale : le projet de loi de transposition présenté en Conseil des ministres', themes: ['Offres d’emploi', 'Questions en entretien', 'Évolutions réglementaires'], statut: 'Projet de loi', source: 'info.gouv.fr (Gouvernement) — Transparence des salaires : règles et évolutions prévues', url: 'https://www.info.gouv.fr/actualite/transparence-des-salaires-regles-et-evolutions-prevues',
    resume: 'La directive (UE) 2023/970 devait être transposée au plus tard le 7 juin 2026. Le projet de loi français a été présenté le 10 septembre 2026 et doit encore être examiné par le Parlement, avec une mise en œuvre annoncée comme progressive. Il renforce la transparence dès le recrutement : information du candidat sur la rémunération proposée ou sa fourchette, dans l’offre ou avant l’entretien. La directive interdit par ailleurs d’interroger le candidat sur sa rémunération actuelle ou passée.',
    impact: 'Texte non encore adopté : rien n’est obligatoire à ce stade au titre de la loi française. Anticiper en définissant une fourchette de rémunération pour chaque poste ouvert, en retirant des trames d’entretien la question « Quel est votre salaire actuel ? » et en suivant l’examen parlementaire.' },
  { id: 'j2', date: '2026-07-24', titre: 'IA à haut risque (dont le recrutement) : obligations reportées au 2 décembre 2027 par le règlement « omnibus numérique »', themes: ['IA et recrutement', 'Évolutions réglementaires'], statut: 'En vigueur', source: 'EUR-Lex — Règlement (UE) 2026/1744 du 8 juillet 2026 (JO UE du 24 juillet 2026)', url: 'https://eur-lex.europa.eu/eli/reg/2026/1744/oj/fra',
    resume: 'Le règlement (UE) 2026/1744 modifie le règlement sur l’IA (2024/1689). Il est entré en vigueur le 27 juillet 2026 et décale au 2 décembre 2027 l’application des obligations visant les systèmes d’IA à haut risque de l’annexe III, catégorie qui comprend les outils utilisés pour recruter ou sélectionner des candidats (diffusion ciblée d’offres, tri et filtrage des candidatures, évaluation des candidats).',
    impact: 'Le report ne supprime pas les obligations. Recenser dès maintenant les outils d’IA utilisés en recrutement (tri de CV, scoring, chatbots), documenter le contrôle humain et l’information des candidats. Le RGPD s’applique déjà : aucune décision de rejet fondée exclusivement sur un traitement automatisé.' },
  { id: 'j3', date: '2026-04-02', titre: 'CNIL : référentiel des durées de conservation pour la gestion des ressources humaines', themes: ['RGPD et conservation'], statut: 'Recommandation', source: 'CNIL — Gestion des ressources humaines : la CNIL publie un référentiel de durées de conservation', url: 'https://cnil.fr/fr/referentiel-durees-conservation-donnees-rh',
    resume: 'Pour un candidat retenu, le dossier de candidature est conservé jusqu’à la signature du contrat puis intégré à la gestion du personnel. Pour un candidat non retenu, les données peuvent être conservées à des fins probatoires (actions en discrimination) pendant 5 ans après que le poste a été pourvu (article L. 1134-5 du Code du travail), avec un accès restreint. La constitution d’un vivier reste limitée à 2 ans après le dernier contact, le candidat en étant informé.',
    impact: 'Paramétrer dans l’ATS deux durées distinctes : vivier (2 ans maximum après le dernier contact, avec information du candidat) et archivage probatoire (5 ans, accès limité). Purger ou anonymiser au-delà.' },
  { id: 'j4', date: '2026-04-03', titre: 'Le recrutement fait partie des thématiques prioritaires de contrôle de la CNIL en 2026', themes: ['RGPD et conservation', 'IA et recrutement'], statut: 'Programme de contrôle', source: 'CNIL — Les contrôles en 2026 : recrutement, répertoire électoral unique et fédérations sportives', url: 'https://cnil.fr/fr/node/168316',
    resume: 'La CNIL a retenu le recrutement parmi ses thématiques prioritaires de contrôle pour 2026. Elle rappelle l’existence de son guide destiné aux recruteurs, publié en janvier 2023, qui précise les données pouvant être collectées, l’information des candidats et leurs droits.',
    impact: 'Vérifier la minimisation des données collectées (formulaires de candidature, questions en entretien), les mentions d’information, les habilitations d’accès aux dossiers et les durées de conservation.' },
  { id: 'j5', date: '2026-03-06', titre: 'Aide à l’embauche d’apprentis : nouveaux montants pour les contrats conclus à partir du 8 mars 2026', themes: ['Contrats, stages et alternance', 'Évolutions réglementaires'], statut: 'En vigueur', source: 'economie.gouv.fr — Aides à l’embauche d’un apprenti (décret n° 2026-168 du 6 mars 2026)', url: 'https://www.economie.gouv.fr/entreprises/aides-embauche-apprenti',
    resume: 'Le décret n° 2026-168 du 6 mars 2026 fixe l’aide exceptionnelle pour les contrats d’apprentissage conclus entre le 8 mars et le 31 décembre 2026. Son montant dépend de la taille de l’entreprise et du niveau de diplôme préparé par l’apprenti ; elle est versée au titre de la première année du contrat.',
    impact: 'Avant de chiffrer un recrutement en alternance, vérifier le niveau de diplôme préparé et l’effectif de l’entreprise. Pour les contrats conclus après le 31 décembre 2026, le dispositif reste à confirmer.' },
  { id: 'j6', date: '2026-01-01', titre: 'Stages : gratification minimale portée à 4,50 € par heure en 2026', themes: ['Contrats, stages et alternance'], statut: 'En vigueur', source: 'Entreprendre Service-Public — Gratification minimale d’un stagiaire (vérifié le 1er janvier 2026)', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F32131',
    resume: 'Pour les stages de plus de deux mois, la gratification minimale est égale à 15 % du plafond horaire de la sécurité sociale, soit 4,50 € par heure de stage en 2026 (30 € × 0,15). Le montant doit figurer dans la convention de stage ; un accord de branche peut prévoir davantage.',
    impact: 'Mettre à jour les offres de stage et les simulations budgétaires (environ 630 € par mois pour un temps plein, selon les heures de présence).' },
  { id: 'j7', date: '2025-12-04', titre: '18e baromètre des discriminations dans l’emploi : une personne sur deux déclare des questions personnelles illégales en entretien', themes: ['Non-discrimination à l’embauche', 'Questions en entretien'], statut: 'Rapport / étude', source: 'Vie-publique.fr — Emploi : une hausse des discriminations en 10 ans (Défenseur des droits et OIT)', url: 'https://www.vie-publique.fr/en-bref/301282-emploi-une-hausse-des-discriminations-en-10-ans',
    resume: 'Le baromètre publié en décembre 2025 par le Défenseur des droits et l’OIT constate une hausse des discriminations dans l’emploi, qui touchent surtout les jeunes et les personnes perçues comme d’origine étrangère. Une personne sur deux rapporte avoir subi des questions personnelles illégales lors d’un entretien.',
    impact: 'Former les recruteurs et managers aux questions interdites (situation familiale, projet de grossesse, origine, religion, santé…). Utiliser des trames d’entretien structurées et des grilles d’évaluation fondées sur les seules compétences.' }
];
const OFFICIAL = ['legifrance.gouv.fr', 'service-public.gouv.fr', 'service-public.fr', 'travail-emploi.gouv.fr', 'cnil.fr', 'eur-lex.europa.eu', 'defenseurdesdroits.fr', 'info.gouv.fr', 'economie.gouv.fr', 'francetravail.fr', 'urssaf.fr', 'vie-publique.fr', 'assemblee-nationale.fr', 'senat.fr', 'conseil-etat.fr', 'courdecassation.fr', 'europa.eu', 'gouv.fr'];
const isOfficial = u => { try { const h = new URL(u).hostname; return /^https:/.test(u) && OFFICIAL.some(d => h === d || h.endsWith('.' + d)); } catch (e) { return false; } };
let VJ = null, VJload = false;
function loadVeille() { if (VJ || VJload) return; VJload = true; fetch('veille.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { VJ = j || window.__EUN_VEILLE_SEED || { items: [] }; }).catch(() => { VJ = window.__EUN_VEILLE_SEED || { items: [] }; }).then(() => { if (S().f.rt === 'rx_jur') paint(); }); }
const RECRUT_RE = /recrut|embauch|candidat|offre d.emploi|apprenti|alternan|stage|stagiaire|entretien d.embauche|discrimin|transparence/;
function jurItems() {
  const own = JUR.concat(rx().jurUser.map(x => Object.assign({ user: true }, x)));
  const gen = ((VJ && VJ.items) || []).filter(i => i.pays === 'FR' && RECRUT_RE.test(norm(i.titre + ' ' + i.resume + ' ' + i.impact))).map(i => ({ id: 'g' + i.id, date: i.date, titre: i.titre, themes: ['Évolutions réglementaires'].concat(/apprenti|alternan|stage|contrat/.test(norm(i.titre + i.resume)) ? ['Contrats, stages et alternance'] : []), statut: i.statut || 'Information', source: (i.source || 'Veille générale Eunomia') + ' · via la veille générale du SIRH', url: i.url, resume: i.resume, impact: i.impact, gen: true }));
  const seen = new Set(); return own.concat(gen).filter(i => { const k = i.url || i.id; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => b.date.localeCompare(a.date));
}
VIEWS.rx_jur = function () {
  loadVeille();
  const sv = RX.f.jv || 'news', r = rx(), al = r.alerts[me().id] || { themes: [], seen: '' };
  const age = diff(TODAY(), JUR_VERIFIED);
  let h = `<div class="rx-head"><div><h3>Veille juridique RH – Recrutement</h3><p>Évolutions du droit du recrutement en France, avec source officielle vérifiable et conséquences pratiques pour les recruteurs. Ce contenu est une aide à la veille, pas un conseil juridique.</p></div><div class="rx-acts">${isRH() ? X('Ajouter une fiche', 'jurNew', '', 'ghost') : ''}</div></div>`;
  h += age > 30 ? `<div class="rx-warn"><b>Informations non actualisées.</b> Les fiches ont été vérifiées pour la dernière fois le ${fr(JUR_VERIFIED)} (il y a ${age} jours). Elles ne se mettent pas à jour automatiquement : contrôlez les liens d’origine avant toute décision.</div>` : `<div class="rx-info">Dernière vérification des sources : ${fr(JUR_VERIFIED)}. Ces fiches ne se mettent pas à jour automatiquement ; un avertissement s’affichera au-delà de 30 jours.</div>`;
  const unread = jurItems().filter(i => al.themes.some(t => i.themes.includes(t)) && i.date > (al.seen || '')).length;
  h += `<div class="rx-sub">${[['news', 'Actualités'], ['alert', 'Mes alertes' + (unread ? ` (${unread})` : '')], ['dl', 'Échéances à suivre']].map(([k, l]) => `<button type="button" class="${sv === k ? 'on' : ''}" data-x="sub" data-id="jv" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (sv === 'news') h += jurNews(jurItems(), al);
  if (sv === 'alert') h += jurAlerts(al);
  if (sv === 'dl') h += jurDeadlines();
  return `<div class="rx-sec">${h}</div>`;
};
function jurCard(i, al) {
  const un = al && al.themes.some(t => i.themes.includes(t)) && i.date > (al.seen || '');
  const link = /^https:\/\//.test(i.url || '') ? `<a href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">Consulter la source d’origine ↗</a>` : '<span>Lien indisponible</span>';
  return `<article class="rx-new${un ? ' unread' : ''}"><div class="meta">${badge(fr(i.date), 'g')}${badge(i.statut, JUR_ST[i.statut] || 'g')}${i.themes.map(t => `<span>${esc(t)}</span>`).join(' · ')}${un ? badge('Nouveau', 'w') : ''}${i.user ? badge('Ajoutée par la RH', 'i') : ''}</div><h3>${esc(i.titre)}</h3><p>${esc(i.resume)}</p><p class="imp"><b>Conséquences pour les recruteurs :</b> ${esc(i.impact)}</p><div class="meta"><span>Source : ${esc(i.source)}</span> · ${link}${i.user && isRH() ? ' · ' + XL('Retirer', 'jurDel', i.id) : ''}</div></article>`;
}
function jurNews(all, al) {
  const f = RX.f, q = norm(f.jq || '');
  const l = all.filter(i => (!f.jt || f.jt === '*' || i.themes.includes(f.jt)) && (!q || norm(i.titre + ' ' + i.resume + ' ' + i.impact + ' ' + i.source).includes(q)));
  return `<div class="rx-filters">${inp('jq', f.jq, 'Rechercher (ex. : RGPD, alternance, IA)')}${sel('jt', f.jt || '*', 'Thème', [['*', 'Tous les thèmes']].concat(JUR_THEMES))}</div><div class="rx-news">${l.map(i => jurCard(i, al)).join('') || empty('Aucune actualité pour ces critères.')}</div>${!VJ ? '<p style="font-size:12px;color:var(--mut)">Chargement de la veille générale du SIRH…</p>' : ''}`;
}
function jurAlerts(al) {
  const items = jurItems().filter(i => al.themes.some(t => i.themes.includes(t)));
  return card('Thèmes suivis', `<p style="font-size:13px;color:var(--mut)">Cochez les thèmes à suivre : les nouvelles fiches correspondantes apparaissent ici et sont signalées comme « Nouveau ». Aucune notification externe (e-mail) n’est envoyée dans cette démonstration.</p><div class="rx-ck" style="margin:8px 0 12px">${JUR_THEMES.map(t => `<label><input type="checkbox" data-x="jurTh" data-v="${esc(t)}"${al.themes.includes(t) ? ' checked' : ''}> <span>${esc(t)}</span></label>`).join('')}</div>${X('Tout marquer comme lu', 'jurSeen', '', 'ghost sm')}`) + `<div class="rx-news" style="margin-top:16px">${items.map(i => jurCard(i, al)).join('') || empty('Sélectionnez au moins un thème pour recevoir des alertes.')}</div>`;
}
function jurDeadlines() {
  const T = TODAY(), dl = [
    ['2026-12-31', 'Fin de la fenêtre de conclusion des contrats d’apprentissage éligibles à l’aide exceptionnelle 2026', 'j5'],
    ['2027-12-02', 'Application des obligations « IA à haut risque » aux outils de recrutement (annexe III)', 'j2'],
    ['', 'Adoption et entrée en vigueur de la loi sur la transparence salariale (date non connue à ce jour)', 'j1']
  ];
  return card('Échéances à suivre', tbl(['Date', 'Échéance', 'Compte à rebours', 'Fiche'], dl.map(([d, t, id]) => [d ? fr(d) : 'À déterminer', esc(t), d ? (d < T ? badge('Échue', 'n') : badge('J-' + diff(d, T), diff(d, T) < 60 ? 'w' : 'i')) : badge('Non disponible', 'g'), XL('Voir', 'jurGo', id)])) + '<p style="font-size:12px;color:var(--mut);margin-top:8px">Dates issues des fiches ci-dessus ; à revérifier sur la source officielle.</p>');
}
RXA.jurGo = id => { RX.f.jv = 'news'; RX.f.jq = ''; RX.f.jt = '*'; paint(); setTimeout(() => { const i = JUR.find(x => x.id === id); if (i) { const a = [...document.querySelectorAll('.rx-new h3')].find(h => h.textContent === i.titre); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 50); };
RXA.jurTh = (_, v, el) => { const r = rx(), a = r.alerts[me().id] = r.alerts[me().id] || { themes: [], seen: '' }; a.themes = el.checked ? [...new Set(a.themes.concat(v))] : a.themes.filter(t => t !== v); persist(); paint(); };
RXA.jurSeen = () => { const r = rx(), a = r.alerts[me().id] = r.alerts[me().id] || { themes: [], seen: '' }; a.seen = TODAY(); persist(); paint(); toast('Alertes marquées comme lues.'); };
RXA.jurNew = () => openModal({ t: 'jur' });
RXA.jurDel = id => { askConfirm('Retirer cette fiche ajoutée par la RH ?', () => { const r = rx(); r.jurUser = r.jurUser.filter(x => x.id !== id); persist(); paint(); }); };
MODALS.jur = () => ({ t: 'Ajouter une fiche de veille', b: `<p class="rx-info">Seules les sources officielles sont acceptées (Légifrance, Service-Public, ministère du Travail, CNIL, EUR-Lex, Défenseur des droits, URSSAF, France Travail…). Le lien doit commencer par https://.</p><div class="form">${F('Titre', 'titre', '', 'text', 'required')}${F('Date de publication', 'date', TODAY(), 'date')}${SEL('Statut', 'statut', Object.keys(JUR_ST))}${F('Source (organisme et titre)', 'source')}${F('Lien d’origine', 'url', '', 'url', 'placeholder="https://"')}</div><p style="font-weight:600;margin:10px 0 6px">Thèmes</p>${JUR_THEMES.map(t => `<label class="rx-chk"><input type="checkbox" name="themes" data-multi="1" value="${esc(t)}"> <span>${esc(t)}</span></label>`).join('')}<div class="form" style="margin-top:10px">${TA('Résumé', 'resume')}${TA('Conséquences pratiques pour les recruteurs', 'impact')}</div>` });
SUBMIT.jur = d => { if (!isRH()) return 'Action réservée à la RH.'; if (!d.titre.trim() || !d.resume.trim() || !d.impact.trim() || !d.source.trim()) return 'Titre, source, résumé et conséquences sont obligatoires.'; if (!okD(d.date) || d.date > TODAY()) return 'Date de publication invalide.'; if (!isOfficial(d.url.trim())) return 'Le lien doit pointer vers une source officielle en https (ex. : legifrance.gouv.fr, cnil.fr, eur-lex.europa.eu).'; if (!d.themes || !d.themes.length) return 'Choisissez au moins un thème.';
  rx().jurUser.push({ id: uid('u'), titre: d.titre.trim(), date: d.date, statut: d.statut, source: d.source.trim(), url: d.url.trim(), themes: d.themes, resume: d.resume.trim(), impact: d.impact.trim(), by: me().id }); audit('Fiche de veille ajoutée : ' + d.titre.trim()); toast('Fiche ajoutée.'); };
/* =====================================================================
   4. Documentation RH & guides d'entretien
   Format des contenus : « # » titre, « ## » section, « - » puce,
   « ? » question, « > » encadré, autre ligne = paragraphe.
   ===================================================================== */
const DOC_TYPES = ['Préqualification téléphonique', 'Trame d’entretien', 'Questions comportementales', 'Questions techniques', 'Grille d’évaluation', 'Documentation juridique', 'Bonnes pratiques'];
const METIERS = ['Tous métiers', 'Informatique', 'Finance', 'Commercial', 'Logistique', 'Ressources humaines'];
const SVC_MET = { IT: 'Informatique', COMPTA: 'Finance', VENTES: 'Commercial', LOG: 'Logistique', RH: 'Ressources humaines', DG: 'Tous métiers' };
const QB = { // questions techniques par compétence
  'Python': ['Décrivez un programme Python que vous avez écrit récemment : quel problème résolvait-il et comment l’avez-vous structuré ?', 'Comment gérez-vous les dépendances et les environnements d’un projet Python ?'],
  'SQL': ['Comment écririez-vous une requête qui renvoie, pour chaque client, sa dernière commande ?', 'Une requête est lente en production : quelles étapes suivez-vous pour l’analyser ?'],
  'FastAPI': ['Comment organisez-vous la validation des données et la gestion des erreurs dans une API ?', 'Comment documentez-vous et versionnez-vous une API exposée à d’autres équipes ?'],
  'Tests': ['Quelle stratégie de tests appliquez-vous sur un nouveau module (unitaires, intégration, bout en bout) ?', 'Racontez un bug que vos tests ont permis d’éviter, ou qu’ils n’ont pas détecté.'],
  'Docker': ['Comment construisez-vous une image légère et reproductible ?', 'Comment diagnostiquez-vous un conteneur qui redémarre en boucle ?'],
  'JavaScript': ['Expliquez la différence entre une promesse et une fonction asynchrone, avec un exemple d’usage.', 'Comment structurez-vous le code d’une interface pour qu’il reste maintenable ?'],
  'Excel': ['Quelles fonctions utilisez-vous pour rapprocher deux fichiers (RECHERCHEX, tableaux croisés…) ?', 'Comment fiabilisez-vous un fichier partagé utilisé par plusieurs personnes ?'],
  'Comptabilité': ['Décrivez votre processus de clôture mensuelle sur le périmètre fournisseurs.', 'Comment traitez-vous une facture en écart avec le bon de commande ?'],
  'Fiscalité': ['Quels contrôles réalisez-vous avant une déclaration de TVA ?', 'Comment suivez-vous les évolutions fiscales qui concernent votre périmètre ?'],
  'Reporting': ['Quel tableau de bord avez-vous conçu : pour qui, avec quels indicateurs et quelle fréquence ?', 'Comment expliquez-vous un écart significatif entre le réel et le budget ?'],
  'Négociation': ['Racontez une négociation difficile : quels étaient les enjeux et le résultat ?', 'Comment préparez-vous un rendez-vous de renouvellement de contrat ?'],
  'CRM': ['Comment utilisez-vous le CRM pour piloter votre portefeuille et vos relances ?', 'Quelles informations jugez-vous indispensables dans une fiche opportunité ?'],
  'Prospection': ['Décrivez votre méthode de prospection sur un nouveau secteur.', 'Quels indicateurs suivez-vous pour mesurer l’efficacité de votre prospection ?'],
  'WMS': ['Quelles opérations réalisez-vous quotidiennement dans un WMS ?', 'Comment réagissez-vous à un écart entre le stock physique et le stock informatique ?'],
  'Gestion de stock': ['Comment organisez-vous un inventaire tournant ?', 'Quelles règles appliquez-vous pour le rangement et le prélèvement (FIFO, adressage) ?'],
  'CACES': ['Quelles catégories de CACES détenez-vous et sur quels engins avez-vous travaillé ?', 'Quelles vérifications faites-vous avant d’utiliser un chariot élévateur ?'],
  'Sécurité': ['Décrivez une situation à risque que vous avez signalée ou corrigée.', 'Quelles règles de sécurité appliquez-vous en zone de préparation ?'],
  'SIRH': ['Quels SIRH avez-vous utilisés et pour quels processus ?', 'Comment fiabilisez-vous les données collaborateurs saisies dans un SIRH ?'],
  'Paie': ['Quels contrôles faites-vous avant la validation d’une paie ?', 'Comment traitez-vous une régularisation sur un bulletin déjà versé ?'],
  'Droit social': ['Quelles étapes suivez-vous pour une rupture conventionnelle ?', 'Comment vous tenez-vous informé(e) des évolutions du droit du travail ?'],
  'Recrutement': ['Comment rédigez-vous une annonce attractive et non discriminante ?', 'Comment structurez-vous un entretien pour comparer objectivement les candidats ?'],
  'Management': ['Comment fixez-vous et suivez-vous les objectifs de votre équipe ?', 'Racontez un désaccord dans votre équipe et la manière dont vous l’avez traité.'],
  'Stratégie': ['Décrivez une décision stratégique que vous avez portée : comment l’avez-vous préparée et déployée ?']
};
const BEH = {
  'Collaboration': ['Parlez-moi d’un projet mené avec une autre équipe : quel était votre rôle et comment avez-vous coordonné le travail ?'],
  'Organisation': ['Décrivez une période où vous aviez plusieurs priorités en même temps : comment les avez-vous gérées ?'],
  'Adaptabilité': ['Racontez un changement imprévu dans votre travail : qu’avez-vous fait et quel a été le résultat ?'],
  'Résolution de problèmes': ['Décrivez un problème complexe que vous avez résolu : comment l’avez-vous analysé ?'],
  'Communication': ['Donnez un exemple où vous avez dû expliquer un sujet technique à un interlocuteur non spécialiste.'],
  'Sens du client': ['Parlez-moi d’une situation où un client ou un utilisateur était insatisfait : qu’avez-vous fait ?'],
  'Leadership': ['Racontez une situation où vous avez dû mobiliser une équipe sans en être le responsable hiérarchique.']
};
const LEGAL_MEMO = `## Rappels juridiques
- Les questions doivent avoir un lien direct et nécessaire avec le poste ou l’évaluation des aptitudes professionnelles (article L. 1221-6 du Code du travail).
- Aucune décision ne peut se fonder sur un critère discriminatoire : origine, sexe, âge, situation de famille, grossesse, état de santé, handicap, religion, opinions, activités syndicales, orientation sexuelle, apparence physique, lieu de résidence… (article L. 1132-1).
- Le candidat est informé des méthodes et techniques d’aide au recrutement utilisées (article L. 1221-8) ; aucune information le concernant ne peut être collectée par un dispositif dont il n’a pas eu connaissance (article L. 1221-9).
- Conserver des traces factuelles et professionnelles : en cas de litige, l’employeur doit pouvoir justifier sa décision par des éléments objectifs.`;
const GRID = crit => `## Grille d’évaluation
> Échelle ancrée : 1 = insuffisant pour le poste · 2 = partiellement acquis · 3 = conforme aux attentes · 4 = au-delà des attentes. Notez chaque critère à partir de faits observés ou d’exemples donnés par le candidat, jamais sur une impression générale.
${crit.map(c => `- ${c} : note ……/4 · faits observés : ……………………………………`).join('\n')}
- Avis global (motivé par les faits ci-dessus) : ……………………………………`;
const LIB = [
  { id: 'd1', type: 'Préqualification téléphonique', metier: 'Tous métiers', titre: 'Guide de préqualification téléphonique (15 à 20 minutes)', desc: 'Déroulé, questions de vérification et informations à donner au candidat.', content: `# Guide de préqualification téléphonique
> Objectif : vérifier l’adéquation entre les attentes du poste et celles du candidat avant un entretien approfondi. Durée cible : 15 à 20 minutes. Prévenir le candidat de la durée et lui demander s’il est disponible.
## 1. Introduction (2 min)
- Se présenter, rappeler le poste et l’origine de la candidature.
- Annoncer le déroulé de l’appel et la suite du processus.
## 2. Parcours et motivation (6 min)
? Pouvez-vous me présenter votre parcours en quelques minutes, en insistant sur vos dernières expériences ?
? Qu’est-ce qui vous intéresse dans ce poste et dans notre entreprise ?
? Quelles missions de l’annonce correspondent le mieux à ce que vous avez déjà fait ?
## 3. Vérification des prérequis (5 min)
? Quelle est votre expérience sur [compétence clé n° 1] ? Pouvez-vous citer un exemple concret ?
? Le poste est basé à [lieu] avec [rythme de travail] : est-ce compatible avec votre projet ?
? Quelle est votre disponibilité pour prendre un nouveau poste ?
? Quelle rémunération envisagez-vous pour ce poste ? (présenter la fourchette prévue)
> Ne pas demander le salaire actuel ou passé : la directive européenne sur la transparence salariale l’interdit et sa transposition est en cours.
## 4. Informations au candidat (3 min)
- Présenter l’équipe, les missions et la fourchette de rémunération.
- Expliquer les étapes suivantes et le délai de réponse.
- Informer le candidat du traitement de ses données (finalité, durée de conservation, droits).
## 5. Après l’appel
- Saisir une synthèse factuelle dans la fiche candidat (module Synthèses d’entretien).
- Faire avancer la candidature ou envoyer une réponse sous 5 jours ouvrés.
${LEGAL_MEMO}` },
  { id: 'd2', type: 'Trame d’entretien', metier: 'Tous métiers', titre: 'Trame d’entretien RH (45 minutes)', desc: 'Entretien structuré : motivation, parcours, compétences transverses, conditions.', content: `# Trame d’entretien RH (45 minutes)
> Poser les mêmes questions à tous les candidats d’un même poste pour pouvoir les comparer objectivement.
## Accueil (5 min)
- Présentation des participants, du déroulé et de la durée.
## Parcours et motivations (10 min)
? Quelles réalisations de votre parcours sont les plus en lien avec ce poste ?
? Qu’attendez-vous de votre prochain poste ? Qu’est-ce qui vous ferait dire dans un an que c’était le bon choix ?
## Compétences transverses — méthode STAR (20 min)
> Pour chaque question, demander la Situation, la Tâche, les Actions menées et le Résultat obtenu.
? Parlez-moi d’un projet mené avec une autre équipe : quel était votre rôle ?
? Décrivez une période où vous aviez plusieurs priorités : comment les avez-vous gérées ?
? Racontez une erreur professionnelle et ce que vous en avez retiré.
## Conditions du poste (5 min)
- Rappel du contrat, du lieu, du rythme de travail et de la fourchette de rémunération.
? Avez-vous des questions sur le poste, l’équipe ou nos conditions de travail ?
## Conclusion (5 min)
- Prochaines étapes et délai de réponse.
${GRID(['Motivation pour le poste', 'Compétences transverses (exemples STAR)', 'Communication', 'Adéquation aux conditions du poste'])}
${LEGAL_MEMO}` },
  { id: 'd3', type: 'Trame d’entretien', metier: 'Tous métiers', titre: 'Trame d’entretien manager (60 minutes)', desc: 'Évaluation des compétences métier, mise en situation et projection dans l’équipe.', content: `# Trame d’entretien manager (60 minutes)
## Présentation de l’équipe et du poste (10 min)
- Présenter l’équipe, les projets en cours et les attentes à 3, 6 et 12 mois.
## Compétences métier (25 min)
? Décrivez la réalisation dont vous êtes le plus fier/fière sur ce type de poste.
? Quelles méthodes et quels outils utilisez-vous pour [mission principale] ?
? Voici une situation réelle de l’équipe : [décrire le cas]. Comment l’aborderiez-vous ?
## Fonctionnement en équipe (15 min)
? Comment aimez-vous recevoir du feedback ? Donnez un exemple récent.
? Comment vous organisez-vous quand une priorité change en cours de semaine ?
## Questions du candidat et conclusion (10 min)
- Laisser le candidat poser ses questions ; annoncer les étapes suivantes.
${GRID(['Maîtrise des compétences métier', 'Qualité du raisonnement sur le cas pratique', 'Fonctionnement en équipe', 'Capacité à atteindre les objectifs du poste'])}
${LEGAL_MEMO}` },
  { id: 'd4', type: 'Questions comportementales', metier: 'Tous métiers', titre: 'Banque de questions comportementales (méthode STAR)', desc: 'Questions par compétence transverse, avec relances.', content: `# Banque de questions comportementales
> Méthode STAR : Situation, Tâche, Actions, Résultat. Relancer sur les faits (« Qu’avez-vous fait, vous ? », « Quel a été le résultat ? ») plutôt que sur les intentions.
${Object.entries(BEH).map(([k, v]) => `## ${k}\n${v.map(q => '? ' + q).join('\n')}\n? Relance : qu’auriez-vous fait différemment ?`).join('\n')}` },
  { id: 'd5', type: 'Questions techniques', metier: 'Informatique', titre: 'Questions techniques — métiers de l’informatique', desc: 'Développement, données, qualité logicielle et déploiement.', content: `# Questions techniques — informatique\n${['Python', 'SQL', 'FastAPI', 'JavaScript', 'Tests', 'Docker'].map(k => `## ${k}\n${QB[k].map(q => '? ' + q).join('\n')}`).join('\n')}` },
  { id: 'd6', type: 'Questions techniques', metier: 'Finance', titre: 'Questions techniques — comptabilité et contrôle de gestion', desc: 'Clôture, fiscalité, reporting et outils.', content: `# Questions techniques — finance\n${['Comptabilité', 'Fiscalité', 'Reporting', 'Excel'].map(k => `## ${k}\n${QB[k].map(q => '? ' + q).join('\n')}`).join('\n')}` },
  { id: 'd7', type: 'Questions techniques', metier: 'Commercial', titre: 'Questions techniques — fonctions commerciales', desc: 'Prospection, négociation, pilotage du portefeuille.', content: `# Questions techniques — commercial\n${['Prospection', 'Négociation', 'CRM'].map(k => `## ${k}\n${QB[k].map(q => '? ' + q).join('\n')}`).join('\n')}` },
  { id: 'd8', type: 'Questions techniques', metier: 'Logistique', titre: 'Questions techniques — logistique et entrepôt', desc: 'Stocks, WMS, sécurité et habilitations.', content: `# Questions techniques — logistique\n${['WMS', 'Gestion de stock', 'CACES', 'Sécurité'].map(k => `## ${k}\n${QB[k].map(q => '? ' + q).join('\n')}`).join('\n')}` },
  { id: 'd9', type: 'Questions techniques', metier: 'Ressources humaines', titre: 'Questions techniques — fonctions RH', desc: 'SIRH, paie, droit social et recrutement.', content: `# Questions techniques — ressources humaines\n${['SIRH', 'Paie', 'Droit social', 'Recrutement'].map(k => `## ${k}\n${QB[k].map(q => '? ' + q).join('\n')}`).join('\n')}` },
  { id: 'd10', type: 'Grille d’évaluation', metier: 'Tous métiers', titre: 'Grille d’évaluation objective (échelle ancrée)', desc: 'Critères professionnels, échelle 1 à 4 et règles de cotation.', content: `# Grille d’évaluation objective
> Définir les critères avant les entretiens, à partir de la fiche de poste. Chaque évaluateur note seul, avant d’échanger avec les autres.
## Échelle
- 1 — Insuffisant : pas d’exemple concret, ou exemples sans lien avec le poste.
- 2 — Partiellement acquis : exemples limités, besoin d’un accompagnement important.
- 3 — Conforme : exemples précis et récents, autonomie sur l’essentiel des missions.
- 4 — Au-delà : exemples nombreux, résultats mesurables, capacité à transmettre.
${GRID(['Compétence métier n° 1', 'Compétence métier n° 2', 'Compétences transverses', 'Motivation pour le poste', 'Adéquation aux conditions du poste'])}
## Règles de cotation
- Noter uniquement à partir de faits ou d’exemples, notés dans la synthèse.
- Ne pas compenser un critère éliminatoire par un autre critère.
- Le score ne décide pas : il structure l’échange ; la décision reste humaine et motivée.` },
  { id: 'd11', type: 'Documentation juridique', metier: 'Tous métiers', titre: 'Questions autorisées et interdites en entretien', desc: 'Ce que l’on peut demander, ce qu’il faut éviter, et pourquoi.', content: `# Questions autorisées et interdites en entretien
> Règle : une question n’est légitime que si elle a un lien direct et nécessaire avec le poste proposé ou avec l’évaluation des aptitudes professionnelles (article L. 1221-6 du Code du travail).
## Questions autorisées
- Expériences, réalisations, compétences, diplômes et formations en lien avec le poste.
- Disponibilité, mobilité géographique requise par le poste, horaires et contraintes du poste.
- Prétentions salariales pour le poste proposé.
- Autorisation de travail en France, lorsqu’elle est nécessaire à l’embauche.
## Questions interdites
- Situation de famille, projet d’enfant, grossesse, mode de garde.
- Origine, nationalité (hors autorisation de travail), religion, opinions politiques, activité syndicale.
- État de santé, handicap (sauf aménagement demandé par le candidat), apparence physique.
- Orientation sexuelle, identité de genre, âge (sauf condition légale), lieu de résidence en tant que critère de sélection.
- Rémunération actuelle ou passée (interdite par la directive européenne sur la transparence salariale, en cours de transposition).
## Si le candidat aborde lui-même un sujet personnel
- Ne pas relancer, ne pas le noter dans la synthèse, recentrer sur le poste.
${LEGAL_MEMO}` },
  { id: 'd12', type: 'Documentation juridique', metier: 'Tous métiers', titre: 'RGPD et données des candidats : l’essentiel', desc: 'Minimisation, information, accès, durées de conservation.', content: `# RGPD et données des candidats
## Collecter le strict nécessaire
- Uniquement les données utiles pour évaluer la capacité à occuper le poste.
- Pas de photo, de numéro de sécurité sociale ou de données de santé à l’étape de la candidature.
## Informer le candidat
- Finalité, base légale, destinataires, durée de conservation et droits (accès, rectification, effacement, opposition).
## Limiter l’accès
- Seules les personnes intervenant dans le recrutement accèdent au dossier : RH et manager concerné.
## Durées de conservation (référentiel CNIL du 2 avril 2026)
- Candidat retenu : dossier conservé jusqu’à la signature du contrat, puis intégré au dossier du personnel.
- Candidat non retenu, à des fins probatoires : 5 ans après que le poste a été pourvu, avec accès restreint (article L. 1134-5).
- Vivier : 2 ans maximum après le dernier contact, le candidat en étant informé.
## Décisions automatisées
- Aucun rejet fondé exclusivement sur un traitement automatisé (article 22 du RGPD) : une personne doit examiner la candidature.` },
  { id: 'd13', type: 'Bonnes pratiques', metier: 'Tous métiers', titre: 'Réduire les biais en entretien', desc: 'Biais fréquents et réflexes pour une évaluation équitable.', content: `# Réduire les biais en entretien
## Biais fréquents
- Effet de halo : une qualité marquante influence tout le jugement.
- Biais de similarité : préférence pour les profils qui nous ressemblent.
- Biais de première impression : décision prise dans les premières minutes.
- Effet de contraste : jugement relatif au candidat précédent.
## Réflexes
- Mêmes questions, même ordre, même grille pour tous les candidats d’un poste.
- Noter des faits pendant l’entretien, coter juste après, avant d’échanger avec les autres évaluateurs.
- Justifier chaque note par un exemple ; écarter toute mention étrangère au poste.
- Diversifier les jurys et faire relire les synthèses par une seconde personne.` },
  { id: 'd14', type: 'Bonnes pratiques', metier: 'Tous métiers', titre: 'Soigner l’expérience candidat', desc: 'Délais, transparence et retours après entretien.', content: `# Soigner l’expérience candidat
- Annoncer la fourchette de rémunération et les étapes dès l’annonce.
- Accuser réception de chaque candidature et donner une réponse à chaque candidat reçu en entretien.
- Répondre sous 5 jours ouvrés après un entretien, même pour dire que la décision prend du temps.
- Personnaliser les refus après entretien avec un ou deux éléments factuels.
- Proposer le questionnaire de satisfaction et suivre les actions d’amélioration (onglet Expérience candidat).` }
];
const docAll = () => LIB.map(d => Object.assign({ builtin: true }, d)).concat(rx().docs.filter(d => d.owner === me().id || d.shared || isRH()));
const docById = id => docAll().find(d => d.id === id);
/* ---- rendu du balisage simple ---- */
function docHtml(t) {
  let h = '', ul = false; const close = () => { if (ul) { h += '</ul>'; ul = false; } };
  String(t || '').split('\n').forEach(l => {
    const s = l.trim(); if (!s) { close(); return; }
    if (s.startsWith('- ')) { if (!ul) { h += '<ul>'; ul = true; } h += `<li>${esc(s.slice(2))}</li>`; return; }
    close();
    if (s.startsWith('# ')) h += `<h1>${esc(s.slice(2))}</h1>`; else if (s.startsWith('## ')) h += `<h2>${esc(s.slice(3))}</h2>`; else if (s.startsWith('? ')) h += `<p class="q">${esc(s.slice(2))}</p>`; else if (s.startsWith('> ')) h += `<p class="rx-info">${esc(s.slice(2))}</p>`; else h += `<p>${esc(s)}</p>`;
  }); close(); return `<div class="rx-doc">${h}</div>`;
}
VIEWS.rx_doc = function () {
  if (RX.docId) { const d = docById(RX.docId); if (d) return docView(d); RX.docId = null; }
  const sv = RX.f.dv || 'lib';
  let h = `<div class="rx-head"><div><h3>Documentation RH & guides d’entretien</h3><p>Guides, trames, banques de questions, grilles d’évaluation et rappels juridiques. Téléchargez ou personnalisez un modèle, ou générez une trame à partir d’une offre.</p></div></div>`;
  h += `<div class="rx-sub">${[['lib', 'Bibliothèque'], ['gen', 'Générer une trame depuis une offre'], ['mine', 'Mes modèles personnalisés']].map(([k, l]) => `<button type="button" class="${sv === k ? 'on' : ''}" data-x="sub" data-id="dv" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (sv === 'lib' || sv === 'mine') {
    const f = RX.f, q = norm(f.dq || '');
    const l = docAll().filter(d => (sv === 'mine' ? !d.builtin : true) && (!f.dt || f.dt === '*' || d.type === f.dt) && (!f.dm || f.dm === '*' || d.metier === f.dm || d.metier === 'Tous métiers') && (!q || norm(d.titre + ' ' + d.desc + ' ' + d.content).includes(q)));
    h += `<div class="rx-filters">${inp('dq', f.dq, 'Rechercher un document ou une question')}${sel('dt', f.dt || '*', 'Type de document', [['*', 'Tous les types']].concat(DOC_TYPES))}${sel('dm', f.dm || '*', 'Métier', [['*', 'Tous les métiers']].concat(METIERS.slice(1)))}</div>`;
    h += l.length ? `<div class="rx-docs">${l.map(d => `<button type="button" class="rx-dcard" data-x="docOpen" data-id="${d.id}"><span>${badge(d.type, 'i')} ${d.builtin ? '' : badge(d.genFrom ? 'Généré depuis une offre' : 'Personnalisé', 'w')}</span><b>${esc(d.titre)}</b><small>${esc(d.desc || '')}</small><small>${esc(d.metier)}${d.builtin ? '' : ' · ' + esc(nm(C(d.owner))) + ' · ' + fr(d.date)}</small></button>`).join('')}</div>` : empty(sv === 'mine' ? 'Aucun modèle personnalisé : ouvrez un document de la bibliothèque puis cliquez sur « Personnaliser ».' : 'Aucun document ne correspond à ces critères.');
  }
  if (sv === 'gen') h += docGen();
  return `<div class="rx-sec">${h}</div>`;
};
function docView(d) {
  const mine = !d.builtin && (d.owner === me().id || isRH());
  return `<div class="rx-sec"><div class="rx-back">${XL('← Retour à la bibliothèque', 'docBack')}</div><div class="rx-head"><div><h3>${esc(d.titre)}</h3><p>${badge(d.type, 'i')} ${esc(d.metier)}${d.builtin ? ' · modèle Eunomia' : ' · ' + esc(nm(C(d.owner))) + ', ' + fr(d.date)}</p></div><div class="rx-acts">${X('Télécharger (.docx)', 'docDocx', d.id)}${X('Télécharger (PDF)', 'docPdf', d.id, 'ghost')}${d.builtin ? X('Personnaliser', 'docCopy', d.id, 'ghost') : ''}${mine ? X('Modifier', 'docEdit', d.id, 'ghost') + X('Supprimer', 'docDel', d.id, 'ghost') : ''}</div></div>${card('', docHtml(d.content))}</div>`;
}
RXA.docOpen = id => { RX.docId = id; paint(); window.scrollTo(0, 0); };
RXA.docBack = () => { RX.docId = null; paint(); };
RXA.docCopy = id => { const d = docById(id); const n = { id: uid('m'), type: d.type, metier: d.metier, titre: d.titre + ' (personnalisé)', desc: d.desc, content: d.content, owner: me().id, date: TODAY(), shared: false }; rx().docs.push(n); persist(); RX.docId = n.id; openModal({ t: 'doc', id: n.id }); paint(); };
RXA.docEdit = id => openModal({ t: 'doc', id });
RXA.docDel = id => { askConfirm('Supprimer ce modèle personnalisé ?', () => { const r = rx(); r.docs = r.docs.filter(x => x.id !== id); RX.docId = null; persist(); paint(); toast('Modèle supprimé.'); }); };
MODALS.doc = m => { const d = rx().docs.find(x => x.id === m.id); return { t: 'Personnaliser le modèle', b: `<p class="rx-info">Balisage : « # » titre, « ## » section, « - » puce, « ? » question, « > » encadré. Les autres lignes sont des paragraphes.</p><div class="form">${F('Titre', 'titre', d.titre, 'text', 'required')}${SEL('Type', 'type', DOC_TYPES, d.type)}${SEL('Métier', 'metier', METIERS, d.metier)}${F('Description courte', 'desc', d.desc)}</div><label class="f wide"><span>Contenu</span><textarea name="content" style="min-height:320px;font-family:ui-monospace,monospace;font-size:13px">${esc(d.content)}</textarea></label>${CHK('Partager ce modèle avec les autres recruteurs et managers', 'shared', d.shared)}` }; };
SUBMIT.doc = dd => { const d = rx().docs.find(x => x.id === RX.modal.id); if (!dd.titre.trim() || !dd.content.trim()) return 'Titre et contenu obligatoires.'; Object.assign(d, { titre: dd.titre.trim(), type: dd.type, metier: dd.metier, desc: dd.desc.trim(), content: dd.content, shared: !!dd.shared, date: TODAY() }); toast('Modèle enregistré.'); };
function docGen() {
  const offs = DB().offres.filter(o => canOffer(o) && o.statut !== 'Pourvue');
  if (!offs.length) return card('', empty('Aucune offre dans votre périmètre.'));
  const o = offs.find(x => String(x.id) === String(RX.f.gof)) || offs[0], oid = o.id;
  const kind = RX.f.gk || 'manager';
  const t = o ? buildTrame(o, kind) : '';
  return card('Générer une trame d’entretien adaptée à une offre', `<div class="rx-filters">${sel('gof', oid, 'Offre', offs.map(x => [x.id, x.titre + ' · ' + x.statut]))}${sel('gk', kind, 'Type d’entretien', [['prequal', 'Préqualification téléphonique'], ['rh', 'Entretien RH'], ['manager', 'Entretien manager']])}<span class="sp"></span>${o ? X('Enregistrer dans mes modèles', 'genSave', o.id) + X('Télécharger (.docx)', 'genDocx', o.id, 'ghost') : ''}</div><p class="rx-info">La trame reprend les compétences recherchées dans l’offre (${esc((o.skills || []).join(', ') || '—')}). Elle ne contient que des questions professionnelles ; vous pouvez l’enregistrer puis la modifier librement.</p>${docHtml(t)}`);
}
function buildTrame(o, kind) {
  const met = SVC_MET[o.service] || 'Tous métiers', sk = o.skills || [], cadre = /cadre/i.test(o.classif || '') || /responsable|manager|directeur/i.test(o.titre);
  const kn = { prequal: 'Préqualification téléphonique', rh: 'Entretien RH', manager: 'Entretien manager' }[kind];
  const dur = { prequal: '20 minutes', rh: '45 minutes', manager: '60 minutes' }[kind];
  const tech = sk.map(k => `## ${k}\n${(QB[k] || [`Décrivez une situation récente où vous avez mobilisé la compétence « ${k} » : contexte, actions, résultat.`, `Quel niveau d’autonomie avez-vous aujourd’hui sur « ${k} » ? Donnez un exemple.`]).slice(0, kind === 'prequal' ? 1 : 2).map(q => '? ' + q).join('\n')}`).join('\n');
  const beh = (cadre ? ['Leadership', 'Organisation', 'Communication'] : ['Collaboration', 'Organisation', 'Adaptabilité']).map(k => '? ' + BEH[k][0]).join('\n');
  return `# ${kn} — ${o.titre}
> Poste : ${o.titre} · ${SVN[o.service] || o.service} · ${o.contrat} · ${o.lieu}${o.salMin ? ` · fourchette ${Math.round(o.salMin / 1000)} à ${Math.round(o.salMax / 1000)} k€ brut annuel` : ''}. Durée : ${dur}. Trame générée le ${fr(TODAY())} à partir de l’offre.
## Introduction
- Présenter les participants, le poste, le déroulé et la durée de l’échange.
${kind === 'prequal' ? `## Motivation et prérequis
? Qu’est-ce qui vous intéresse dans le poste de ${o.titre} ?
? Le poste est basé à ${o.lieu} en ${o.contrat} : est-ce compatible avec votre projet ?
? Quelle est votre disponibilité ?
? Quelle rémunération envisagez-vous pour ce poste ? (présenter la fourchette prévue)` : `## Parcours et motivation
? Quelles réalisations de votre parcours sont les plus proches des missions de ce poste ?
? Qu’est-ce qui vous attire dans ce poste et dans l’équipe ${SVN[o.service] || ''} ?`}
## Compétences recherchées
${tech}
${kind !== 'prequal' ? `## Compétences transverses (méthode STAR)\n${beh}` : ''}
${kind === 'manager' ? `## Mise en situation
? Voici une situation fréquente dans l’équipe : [décrire un cas réel du service]. Comment l’aborderiez-vous ?` : ''}
## Conclusion
- Répondre aux questions du candidat, annoncer les étapes suivantes et le délai de réponse.
${GRID(sk.map(k => 'Maîtrise : ' + k).concat(kind === 'prequal' ? ['Motivation pour le poste', 'Compatibilité avec les conditions du poste'] : ['Compétences transverses', 'Motivation pour le poste']))}
${LEGAL_MEMO}`.replace(/\n{2,}/g, '\n');
}
RXA.genSave = id => { const o = OF(+id), k = RX.f.gk || 'manager'; const n = { id: uid('m'), type: k === 'prequal' ? 'Préqualification téléphonique' : 'Trame d’entretien', metier: SVC_MET[o.service] || 'Tous métiers', titre: ({ prequal: 'Préqualification', rh: 'Entretien RH', manager: 'Entretien manager' }[k]) + ' — ' + o.titre, desc: 'Trame générée à partir de l’offre « ' + o.titre + ' ».', content: buildTrame(o, k), owner: me().id, date: TODAY(), shared: false, genFrom: o.id }; rx().docs.push(n); persist(); RX.docId = n.id; paint(); toast('Trame enregistrée dans vos modèles.'); };
RXA.genDocx = id => { const o = OF(+id), k = RX.f.gk || 'manager'; downloadBlob('trame-' + slug(o.titre) + '.docx', docxFrom(buildTrame(o, k))); };
RXA.docDocx = id => { const d = docById(id); downloadBlob(slug(d.titre) + '.docx', docxFrom(d.content)); };
RXA.docPdf = id => { const d = docById(id); downloadBlob(slug(d.titre) + '.pdf', pdfFromDoc(d.content, 'Eunomia HR · ' + d.type)); };
/* =====================================================================
   5. Synthèses d'entretien (sans IA) : formulaire structuré rempli par le
      recruteur, mise en forme automatique dans un modèle fixe (aucune
      information ajoutée), enregistrement, PDF, transmission au manager,
      notification interne, retour du manager, historique
   ===================================================================== */
const SYN_F = [['parcours', 'Parcours professionnel', 'Étapes clés du parcours, secteurs, durée des postes occupés…'], ['exp', 'Expériences pertinentes', 'Missions et réalisations en lien direct avec le poste…'], ['formation', 'Formation et diplômes', 'Diplômes, certifications, formations suivies…'], ['tech', 'Compétences techniques', 'Outils, méthodes, savoir-faire métier constatés ou déclarés…'], ['comport', 'Compétences comportementales observées', 'Faits observés pendant l’entretien : écoute, clarté, structuration…'], ['motiv', 'Motivations professionnelles', 'Raisons de la candidature, attentes sur le poste…'], ['forts', 'Points forts liés au poste', 'Atouts au regard des critères du poste…'], ['approf', 'Points à approfondir', 'Points à vérifier lors d’une prochaine étape…'], ['dispo', 'Disponibilité et préavis', 'Date de disponibilité, durée du préavis…'], ['salaire', 'Prétentions salariales (si communiquées)', 'Montant ou fourchette indiqués par le candidat…']];
const SYN_SEC = SYN_F.map(([k, l]) => [k, l]);
const SYN_TYPES = ['Préqualification', 'Entretien RH', 'Entretien manager', 'Entretien final'];
const AVIS = ['Favorable', 'À approfondir', 'Défavorable'];
const AVIS_K = { 'Favorable': 'o', 'À approfondir': 'w', 'Défavorable': 'n' };
const SYN_NEXT = ['Entretien manager', 'Entretien final', 'Prise de références', 'Proposition d’embauche', 'Mise en vivier', 'Réponse négative au candidat'];
const SYN_ST = ['Brouillon', 'Enregistrée', 'Transmise au manager', 'Consultée', 'Retour manager reçu'];
const SYN_SENT = ['Transmise au manager', 'Consultée', 'Retour manager reçu'];
const SYN_K = { 'Brouillon': 'g', 'Enregistrée': 'i', 'Transmise au manager': 'w', 'Consultée': 'i', 'Retour manager reçu': 'o' };
const MGR_AVIS = ['Favorable — poursuivre le processus', 'Réservé — souhaite un nouvel échange', 'Défavorable — ne pas poursuivre', 'Sans avis à ce stade'];
const emptyF = () => SYN_F.reduce((o, [k]) => (o[k] = '', o), {});
function synMig(s) {
  if (!s || s.mig === 2) return s;
  if (!s.f) { const o = s.sec || {}; s.f = Object.assign(emptyF(), { exp: o.exp || '', tech: o.comp || '', motiv: o.motiv || '', forts: o.forts || '', approf: o.approf || '' }); }
  s.statut = { 'Validée': 'Enregistrée', 'Transmise': s.lu ? 'Consultée' : 'Transmise au manager', 'Retour manager': 'Retour manager reçu' }[s.statut] || (SYN_ST.includes(s.statut) ? s.statut : 'Brouillon');
  s.type = { 'Préqualification téléphonique': 'Préqualification' }[s.type] || (SYN_TYPES.includes(s.type) ? s.type : 'Entretien RH');
  s.avis = { 'Réservé': 'À approfondir' }[s.avis] || s.avis || '';
  if (s.justif == null) s.justif = s.avis ? 'Expérience et compétences déclarées en adéquation avec les critères du poste ; le niveau d’autonomie sur les projets transverses reste à vérifier.' : '';
  if (s.next == null) s.next = s.avis === 'Favorable' ? 'Entretien manager' : '';
  if (!s.recruteurId) s.recruteurId = s.auteur;
  delete s.ia; s.mig = 2; return s;
}
const synBadge = s => badge(s.statut, SYN_K[s.statut]);
const synById = id => { const s = rx().syn.find(x => x.id === id); return s ? synMig(s) : s; };
function synCanSee(s) { if (!s) return false; synMig(s); if (isRH()) return true; if (!isMgr()) return false; return s.auteur === me().id || (s.managerId === me().id && SYN_SENT.includes(s.statut)); }
const synCanEdit = s => !!s && (isRH() || s.auteur === me().id);
const synMine = s => s.auteur === me().id || s.recruteurId === me().id;
function synUnread() {
  try { if (!S() || !S().user || !DB() || !DB().rx) return 0; const l = (DB().rx.syn || []).map(synMig);
    if (isMgr()) return l.filter(s => s.managerId === me().id && s.statut === 'Transmise au manager' && !s.lu).length;
    if (isRH()) return l.filter(s => s.statut === 'Retour manager reçu' && !s.retourLu && synMine(s)).length;
  } catch (e) {} return 0;
}
const hist = (s, a) => { s.hist = s.hist || []; s.hist.push({ at: nowS(), by: me().id, a }); };
/* termes à risque (critères de l'article L. 1132-1) : contrôle avant enregistrement */
const RISK = [[/\b(age|agee?|ages|jeune|trop vieux|vieille?)\b/, 'âge'], [/\b(enceinte|grossesse|maternite|paternite|projet d.enfant|enfants?|situation familiale|vie de famille|mariee?|celibataire|divorcee?|conjointe?)\b/, 'situation de famille / grossesse'], [/\b(religion|religieu\w*|musulman\w*|catholique|juive?|voile|foulard)\b/, 'religion'], [/\b(d.origine|origine (ethnique|etrangere)|ethni\w*|couleur de peau|nationalite)\b/, 'origine / nationalité'], [/\b(handicap\w*|maladie|sante|enceinte)\b/, 'santé / handicap'], [/\b(syndica\w*|opinions? politiques?|gr[eè]ve)\b/, 'activité syndicale / opinions'], [/\b(physique|obese|apparence|accent|tenue vestimentaire)\b/, 'apparence physique'], [/\b(orientation sexuelle|homosexuel\w*|gay|lesbienne)\b/, 'orientation sexuelle'], [/\b(quartier|banlieue|lieu de residence)\b/, 'lieu de résidence']];
function riskTerms(txt) { const n = norm(txt); return [...new Set(RISK.filter(([re]) => re.test(n)).map(x => x[1]))]; }
const synText = d => Object.values(d.f || {}).join(' ') + ' ' + (d.justif || '');
const synRecruteurs = () => DB().collabs.filter(x => x.statut !== 'Sorti' && (x.profil_acces === 'RH_ADMIN' || x.code_service === 'RH' || x.id === me().id));
function synDraftFrom(s) { return JSON.parse(JSON.stringify({ id: s.id, offreId: s.offreId, candId: s.candId, type: s.type, date: s.date, recruteurId: s.recruteurId || s.auteur, f: s.f, avis: s.avis || '', justif: s.justif || '', next: s.next || '', managerId: s.managerId })); }
const synKey = d => JSON.stringify([d.offreId, d.candId, d.type, d.date, d.recruteurId, d.f, d.avis, d.justif, d.next].map(x => typeof x === 'number' ? String(x) : x));
const synDirty = s => !!RX.draft && (!s || synKey(RX.draft) !== synKey(synDraftFrom(s)));
VIEWS.rx_syn = function () {
  if (RX.synId === 'new' || (RX.synId && synById(RX.synId))) return synEditor();
  RX.synId = null;
  const f = RX.f, l = rx().syn.map(synMig).filter(synCanSee).filter(s => (!f.sst || f.sst === '*' || s.statut === f.sst) && (!f.sof || f.sof === '*' || String(s.offreId) === f.sof)).sort((a, b) => (b.transmisLe || b.date).localeCompare(a.transmisLe || a.date));
  const recv = isMgr() ? l.filter(s => s.managerId === me().id && s.auteur !== me().id) : [];
  let h = `<div class="rx-head"><div><h3>Synthèses d’entretien</h3><p>Le recruteur remplit un compte rendu structuré ; la synthèse est mise en forme automatiquement à partir de sa saisie, sans intelligence artificielle, puis enregistrée, exportée en PDF et transmise au manager dans le SIRH.</p></div>${isRH() || isMgr() ? `<div class="rx-acts">${X('Nouvelle synthèse', 'synNew')}</div>` : ''}</div>`;
  if (isMgr()) h += card(`Synthèses reçues · ${recv.length}`, tbl(['Reçue le', 'Candidat', 'Poste', 'Type', 'Recruteur', 'Avis', 'Statut', ''], recv.map(s => { const c = CD(s.candId), o = OF(s.offreId); return [frT(s.transmisLe), `<b>${esc(c ? c.prenom + ' ' + c.nom : '—')}</b>${!s.lu ? ' ' + badge('Nouvelle', 'n') : ''}`, esc(o ? o.titre : '—'), esc(s.type), esc(nm(C(s.recruteurId))), s.avis ? badge(s.avis, AVIS_K[s.avis]) : '—', synBadge(s), XL('Consulter', 'synOpen', s.id)]; }), 'Aucune synthèse ne vous a été transmise.'));
  const offs = [...new Set(rx().syn.filter(synCanSee).map(s => s.offreId))].map(OF).filter(Boolean);
  h += card(isMgr() ? 'Mes synthèses rédigées' : 'Toutes les synthèses', `<div class="rx-filters">${sel('sst', f.sst || '*', 'Statut', [['*', 'Tous']].concat(SYN_ST.map(x => [x, x])))}${sel('sof', f.sof || '*', 'Poste', [['*', 'Tous']].concat(offs.map(o => [String(o.id), o.titre])))}</div>` + tbl(['Date', 'Candidat', 'Poste', 'Type', 'Recruteur', 'Avis', 'Manager', 'Statut', ''], l.filter(s => !isMgr() || s.auteur === me().id).map(s => { const c = CD(s.candId), o = OF(s.offreId); return [fr(s.date), `<b>${esc(c ? c.prenom + ' ' + c.nom : '—')}</b>`, esc(o ? o.titre : '—'), esc(s.type), esc(nm(C(s.recruteurId))), s.avis ? badge(s.avis, AVIS_K[s.avis]) : '—', esc(s.managerId ? nm(C(s.managerId)) : '—'), synBadge(s) + (isRH() && s.statut === 'Retour manager reçu' && !s.retourLu && synMine(s) ? ' ' + badge('Nouveau retour', 'n') : ''), XL('Ouvrir', 'synOpen', s.id)]; }), 'Aucune synthèse pour ces critères.'));
  return `<div class="rx-sec">${h}</div>`;
};
function synSteps(s, mode) {
  const st = s ? s.statut : 'Brouillon', i = mode === 'form' && (!s || st === 'Brouillon') ? 0 : !s || st === 'Brouillon' || synDirty(s) ? 1 : SYN_SENT.includes(st) ? (st === 'Retour manager reçu' ? 4 : 3) : 2;
  return `<div class="rx-steps">${['Saisie', 'Aperçu généré', 'Enregistrée', 'Transmise au manager', 'Retour du manager'].map((l, k) => `<span class="${k < i ? 'dn' : k === i ? 'cu' : ''}"><i>${k < i ? '✓' : k + 1}</i>${l}</span>`).join('')}</div>`;
}
function synDocH(d, s) {
  const c = CD(d.candId), o = OF(d.offreId), r = C(d.recruteurId), m = C(d.managerId || (o && o.managerId));
  const row = (l, v) => `<div class="rx-dr"><span>${esc(l)}</span><b>${v || '—'}</b></div>`;
  const NR = '<em class="rx-nr">Non renseigné</em>';
  const txt = v => String(v || '').trim() ? esc(String(v).trim()).replace(/\n/g, '<br>') : NR;
  return `<article class="rx-doc"><header><div><small>Eunomia HR · Recrutement · Document confidentiel</small><h4>Synthèse d’entretien</h4><p>${esc(c ? c.prenom + ' ' + c.nom : 'Candidat')} · ${esc(o ? o.titre : 'Poste')}</p></div>${d.avis ? badge('Avis : ' + d.avis, AVIS_K[d.avis]) : ''}</header>
    <div class="rx-dg">${row('Candidat', esc(c ? c.prenom + ' ' + c.nom : ''))}${row('Coordonnées du candidat', esc([c && c.email, c && (c.tel || c.telephone)].filter(Boolean).join(' · ')))}${row('Poste concerné', esc(o ? o.titre + ' · ' + (SVN[o.service] || o.service || '') : ''))}${row('Lieu et contrat', esc(o ? [o.lieu, o.contrat].filter(Boolean).join(' · ') : ''))}${row('Date de l’entretien', esc(fr(d.date)))}${row('Type d’entretien', esc(d.type))}${row('Recruteur', esc(r ? nm(r) + (r.email ? ' · ' + r.email : '') : ''))}${row('Manager du recrutement', esc(m ? nm(m) + (m.intitule_poste ? ' · ' + m.intitule_poste : '') : ''))}</div>
    <h5>Compte rendu de l’entretien</h5>${SYN_F.map(([k, l]) => `<div class="rx-ds"><h6>${esc(l)}</h6><p>${txt(d.f[k])}</p></div>`).join('')}
    <h5>Conclusion</h5><div class="rx-dc"><div class="rx-dr"><span>Avis du recruteur</span><b>${d.avis ? badge(d.avis, AVIS_K[d.avis]) : NR}</b></div><div class="rx-ds"><h6>Justification au regard des critères du poste</h6><p>${txt(d.justif)}</p></div><div class="rx-dr"><span>Prochaine étape proposée</span><b>${d.next ? esc(d.next) : NR}</b></div></div>
    <footer>Synthèse rédigée par ${esc(r ? nm(r) : '—')}${s && s.enregistreLe ? ' · enregistrée le ' + frT(s.enregistreLe) : ' · non enregistrée'}. Mise en forme automatique de la saisie du recruteur, sans intelligence artificielle : aucune information n’a été ajoutée. Diffusion réservée à la RH et au manager concerné.</footer></article>`;
}
function synEditor() {
  const s = RX.synId === 'new' ? null : synById(RX.synId);
  if (s && !synCanSee(s)) { RX.synId = null; return card('', empty('Accès refusé.')); }
  if (!RX.draft || RX.draft.id !== (s ? s.id : null)) { RX.draft = s ? synDraftFrom(s) : { id: null, offreId: '', candId: '', type: 'Entretien RH', date: TODAY(), recruteurId: me().id, f: emptyF(), avis: '', justif: '', next: '', managerId: '' }; RX.synMode = s && s.statut !== 'Brouillon' ? 'preview' : 'form'; }
  const d = RX.draft, ed = !s || synCanEdit(s), ro = !ed, mode = ro ? 'preview' : (RX.synMode || 'form');
  if (s && isMgr() && s.managerId === me().id && !s.lu && s.statut === 'Transmise au manager') { s.lu = true; s.luLe = nowS(); s.statut = 'Consultée'; hist(s, 'Consultée par le manager ' + nm(me())); audit('Synthèse consultée par le manager : ' + nm(CD(s.candId))); persist(); setTimeout(navBadge, 0); }
  if (s && isRH() && s.statut === 'Retour manager reçu' && !s.retourLu && synMine(s)) { s.retourLu = true; persist(); setTimeout(navBadge, 0); }
  const offs = DB().offres.filter(canOffer), o = OF(d.offreId), cands = o ? DB().cands.filter(c => c.offreId == o.id && c.stage !== REFUSED) : [], c = CD(d.candId);
  const risk = riskTerms(synText(d)), dirty = synDirty(s), saved = s && s.statut !== 'Brouillon' && !dirty;
  let h = `<div class="rx-back">${XL('← Retour aux synthèses', 'synBack')}</div><div class="rx-head"><div><h3>${s ? 'Synthèse d’entretien' : 'Nouvelle synthèse d’entretien'} ${s ? synBadge(s) : badge('Brouillon', 'g')}</h3><p>${c ? esc(c.prenom + ' ' + c.nom) + ' · ' : ''}${o ? esc(o.titre) : 'Choisissez le poste puis le candidat'}${s ? ' · créée par ' + esc(nm(C(s.auteur))) : ''}</p></div><div class="rx-acts">${c ? `<button type="button" class="btn ghost" data-a="go" data-id="${c.id}" data-v="cand">Fiche candidat</button>` : ''}</div></div>`;
  if (!ro) h += synSteps(s, mode);
  if (ro) h += `<div class="rx-info">Synthèse transmise par ${esc(nm(C(s.auteur)))} le ${frT(s.transmisLe)}. Vous pouvez la consulter et donner votre retour ; seule la RH peut la modifier.</div>`;
  if (mode === 'form') {
    const recs = synRecruteurs();
    h += `<div class="rx-syn">` + card('Informations générales', `<div class="rx-filters">${sel('sy.offreId', d.offreId, 'Poste concerné', [['', '— Choisir —']].concat(offs.map(x => [x.id, x.titre + ' · ' + x.statut])), s ? 'disabled' : '')}${sel('sy.candId', d.candId, 'Nom et prénom du candidat', [['', o ? '— Choisir —' : 'Choisissez d’abord le poste']].concat(cands.map(x => [x.id, x.nom + ' ' + x.prenom + ' · ' + x.stage])), s || !o ? 'disabled' : '')}${inp('sy.date', d.date, 'Date de l’entretien', 'date')}${sel('sy.recruteurId', d.recruteurId, 'Recruteur', recs.map(x => [x.id, nm(x)]))}${sel('sy.type', d.type, 'Type d’entretien', SYN_TYPES)}</div>${c ? `<p class="rx-mut">Étape actuelle du candidat : <b>${esc(c.stage)}</b>${o && (o.skills || []).length ? ' · critères du poste : ' + esc(o.skills.join(', ')) : ''}</p>` : ''}`);
    h += card('Compte rendu de l’entretien', `<p class="rx-mut" style="margin-top:0">Notez des faits et des exemples professionnels. Une rubrique laissée vide apparaîtra « Non renseigné » dans la synthèse : rien n’est complété automatiquement.</p><div class="rx-sg">${SYN_F.map(([k, l, ph]) => `<label class="f wide"><span>${esc(l)}</span><textarea data-xf="sy.f.${k}" id="rx-sy-${k}" placeholder="${esc(ph)}">${esc(d.f[k])}</textarea></label>`).join('')}</div>`);
    h += card('Conclusion', `<div class="rx-fl"><span>Avis du recruteur <b class="rx-req">*</b></span><div class="rx-seg" role="radiogroup" aria-label="Avis du recruteur">${AVIS.map(a => `<button type="button" role="radio" aria-checked="${d.avis === a}" class="${d.avis === a ? 'on ' + AVIS_K[a] : ''}" data-x="synAvis" data-id="${esc(a)}">${esc(a)}</button>`).join('')}</div></div><label class="f wide" style="margin-top:12px"><span>Commentaire justifiant l’avis selon les critères du poste <b class="rx-req">*</b></span><textarea data-xf="sy.justif" id="rx-sy-justif" placeholder="Appuyez l’avis sur les critères du poste et sur des faits observés…">${esc(d.justif)}</textarea></label><label class="rx-fl" style="margin-top:12px;max-width:420px"><span>Prochaine étape proposée</span><input data-xf="sy.next" id="rxf_sy.next" list="rx-next-l" value="${esc(d.next)}" placeholder="Choisir ou saisir…"><datalist id="rx-next-l">${SYN_NEXT.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>`);
    if (risk.length) h += `<div class="rx-flag"><b>Vigilance non-discrimination.</b> Le texte semble évoquer : ${risk.map(esc).join(', ')}. Ces éléments ne peuvent pas fonder une évaluation (article L. 1132-1 du Code du travail) : retirez-les, sauf s’il s’agit d’un faux positif.<label class="rx-chk" style="margin-top:8px"><input type="checkbox" id="rx-sy-override"> <span>Je confirme que les termes signalés ne portent pas sur un critère discriminatoire (faux positif).</span></label></div>`;
    h += `<div class="rx-bar">${X('Enregistrer le brouillon', 'synSave', '', 'ghost')}${s && s.statut !== 'Brouillon' ? X('Annuler les modifications', 'synCancel', '', 'ghost') : ''}${X('Générer la synthèse', 'synGen')}</div></div>`;
  } else {
    h += `<div class="rx-prev">${synDocH(d, s)}</div>`;
    if (!ro) h += `<div class="rx-bar">${X('Modifier', 'synEdit', '', 'ghost')}${X('Télécharger en PDF', 'synPdfD', '', 'ghost')}${saved ? '' : X(s && s.statut !== 'Brouillon' ? 'Enregistrer les modifications' : 'Enregistrer la synthèse', 'synSaveDoc')}${saved ? X(SYN_SENT.includes(s.statut) ? 'Transmettre à nouveau' : 'Transmettre au manager', 'synSend', s.id) : ''}</div>${!saved ? `<p class="rx-mut" style="text-align:right">Enregistrez la synthèse pour pouvoir la transmettre au manager.</p>` : ''}`;
    else h += `<div class="rx-bar">${X('Télécharger en PDF', 'synPdf', s.id, 'ghost')}</div>`;
  }
  if (s) {
    const canFb = isMgr() && s.managerId === me().id && SYN_SENT.includes(s.statut);
    h += `<div class="rx-two">` + card('Retour du manager', ((s.feedback || []).length ? `<ul class="rx-tl">${s.feedback.map(f => `<li><b>${esc(f.avis)}</b> · <small>${esc(nm(C(f.by)))}, ${frT(f.at)}</small><br>${esc(f.txt)}</li>`).join('')}</ul>` : empty(SYN_SENT.includes(s.statut) ? 'En attente du retour du manager.' : 'La synthèse n’a pas encore été transmise.')) + (canFb ? `<div class="rx-ed">${sel('sy.fbAvis', RX.f['sy.fbAvis'] || MGR_AVIS[0], 'Votre avis', MGR_AVIS)}<label>Votre commentaire<textarea id="rx-fb-txt" placeholder="Éléments professionnels à vérifier, souhait d’un nouvel entretien…"></textarea></label><div>${X('Envoyer mon retour', 'synFb', s.id)}</div></div>` : '')) +
      card('Historique', `<ul class="rx-tl">${(s.hist || []).slice().reverse().map(x => `<li>${esc(x.a)}<br><small>${esc(nm(C(x.by)))} · ${frT(x.at)}</small></li>`).join('')}</ul>`) + `</div>`;
  }
  return `<div class="rx-sec">${h}</div>`;
}
function synField(k, v) {
  const d = RX.draft; if (!d) return;
  if (k.startsWith('f.')) { d.f[k.slice(2)] = v; return; }
  if (k === 'fbAvis') { RX.f['sy.fbAvis'] = v; return; }
  d[k] = v;
  if (k === 'offreId') { d.candId = ''; const o = OF(v); d.managerId = o ? o.managerId : ''; paint(); }
  else if (k === 'candId' || k === 'type' || k === 'recruteurId') paint();
}
const synNewDraft = c => ({ id: null, offreId: c ? c.offreId : '', candId: c ? c.id : '', type: !c ? 'Entretien RH' : ['Préqualification', 'Nouvelle candidature'].includes(c.stage) ? 'Préqualification' : c.stage === 'Entretien manager' ? 'Entretien manager' : 'Entretien RH', date: TODAY(), recruteurId: me().id, f: emptyF(), avis: '', justif: '', next: '', managerId: c ? (OF(c.offreId) || {}).managerId : '' });
RXA.synNew = () => { RX.synId = 'new'; RX.draft = synNewDraft(null); RX.synMode = 'form'; paint(); window.scrollTo(0, 0); };
RXA.synNewFor = id => { const c = CD(+id); RX.synId = 'new'; RX.draft = synNewDraft(c); RX.synMode = 'form'; goTab('rx_syn'); };
RXA.synOpen = id => { RX.synId = id; RX.draft = null; if (S().view !== 'recrut' || S().f.rt !== 'rx_syn') goTab('rx_syn'); else paint(); window.scrollTo(0, 0); };
RXA.synBack = () => { if (RX.synMode === 'form' && synDirty(RX.synId === 'new' ? null : synById(RX.synId)) && !RX.leaveOk) { RX.leaveOk = true; setTimeout(() => { RX.leaveOk = false; }, 4000); return toast('Modifications non enregistrées : cliquez à nouveau sur « Retour » pour quitter sans enregistrer.', 'w'); } RX.leaveOk = false; RX.synId = null; RX.draft = null; paint(); };
RXA.synAvis = a => { if (!RX.draft) return; RX.draft.avis = a; paint(); };
RXA.synEdit = () => { RX.synMode = 'form'; paint(); window.scrollTo(0, 0); };
RXA.synCancel = () => { const s = synById(RX.synId); if (!s) return; RX.draft = synDraftFrom(s); RX.synMode = 'preview'; paint(); };
function synCheckBase(d) { if (!d.offreId) return 'Choisissez le poste concerné.'; if (!d.candId) return 'Choisissez le candidat.'; if (!canOffer(OF(d.offreId))) return 'Ce poste n’est pas dans votre périmètre.'; if (!okD(d.date)) return 'Date de l’entretien invalide.'; if (!C(d.recruteurId)) return 'Indiquez le recruteur.'; if (!SYN_TYPES.includes(d.type)) return 'Indiquez le type d’entretien.'; return null; }
function synCheckFull(d) {
  const e = synCheckBase(d); if (e) return e;
  if (!AVIS.includes(d.avis)) return 'Indiquez l’avis du recruteur (favorable, à approfondir ou défavorable).';
  if (String(d.justif || '').trim().length < 10) return 'Rédigez le commentaire qui justifie l’avis au regard des critères du poste.';
  if (!SYN_F.some(([k]) => String(d.f[k] || '').trim())) return 'Complétez au moins une rubrique du compte rendu.';
  const risk = riskTerms(synText(d)), ov = document.getElementById('rx-sy-override');
  if (risk.length && !(ov && ov.checked) && RX.riskOk !== synKey(d)) return 'Retirez les mentions signalées ou confirmez qu’il s’agit d’un faux positif.';
  return null;
}
function synStore(statusAfter, action) {
  const d = RX.draft, err = statusAfter === 'Enregistrée' ? synCheckFull(d) : synCheckBase(d); if (err) { toast(err, 'n'); return null; }
  let s = d.id ? synById(d.id) : null;
  if (s && !synCanEdit(s)) { toast('Modification non autorisée.', 'n'); return null; }
  const wasSent = s && SYN_SENT.includes(s.statut), changed = !s || synDirty(s);
  if (!s) { s = { id: uid('y'), candId: +d.candId, offreId: +d.offreId, auteur: me().id, statut: 'Brouillon', hist: [], feedback: [], managerId: d.managerId ? +d.managerId : null, mig: 2 }; rx().syn.push(s); hist(s, 'Brouillon créé'); d.id = s.id; RX.synId = s.id; }
  Object.assign(s, { type: d.type, date: d.date, recruteurId: +d.recruteurId, f: JSON.parse(JSON.stringify(d.f)), avis: d.avis, justif: d.justif, next: d.next });
  if (statusAfter === 'Enregistrée') { if (changed || s.statut === 'Brouillon') { s.statut = 'Enregistrée'; s.enregistreLe = nowS(); s.lu = false; hist(s, wasSent ? 'Modifiée et enregistrée après transmission : à transmettre à nouveau au manager' : action); } }
  else if (changed) { if (s.statut !== 'Brouillon') hist(s, 'Repassée en brouillon pour modification'); else if (s.hist.length > 1) hist(s, 'Brouillon modifié'); s.statut = 'Brouillon'; }
  audit('Synthèse d’entretien ' + s.statut.toLowerCase() + ' : ' + nm(CD(s.candId)));
  persist();
  const ok = rx().syn.some(x => x.id === s.id && x.statut === s.statut); if (!ok) { toast('L’enregistrement a échoué.', 'n'); return null; }
  RX.draft = synDraftFrom(s); return s;
}
RXA.synSave = () => { const s = synStore(null); if (s) { toast('Brouillon enregistré.'); refresh(); } };
RXA.synGen = () => { const d = RX.draft, err = synCheckFull(d); if (err) return toast(err, 'n'); const ov = document.getElementById('rx-sy-override'); if (ov && ov.checked) RX.riskOk = synKey(d); RX.synMode = 'preview'; paint(); window.scrollTo(0, 0); toast('Synthèse générée à partir de votre saisie : vérifiez l’aperçu puis enregistrez.'); };
RXA.synSaveDoc = () => { const s = synStore('Enregistrée', 'Synthèse enregistrée par ' + nm(me())); if (s) { RX.synMode = 'preview'; toast('Synthèse enregistrée' + (CD(s.candId) ? ' dans la fiche de ' + nm(CD(s.candId)) : '') + '.'); refresh(); } };
RXA.synSend = id => { const s = synById(id); if (!s || s.statut === 'Brouillon' || synDirty(s)) return toast('Enregistrez d’abord la synthèse.', 'w'); openModal({ t: 'synSend', id }); };
MODALS.synSend = m => { const s = synById(m.id), o = OF(s.offreId), c = CD(s.candId);
  const opts = DB().collabs.filter(x => x.profil_acces === 'MANAGER' && x.statut !== 'Sorti' && (x.id === o.managerId || (o.equipe || []).includes(x.id)));
  const list = opts.length ? opts : DB().collabs.filter(x => x.profil_acces === 'MANAGER' && x.statut !== 'Sorti');
  return { t: 'Transmettre la synthèse au manager', ok: 'Transmettre', b: `<p>Synthèse de <b>${esc(c.prenom + ' ' + c.nom)}</b> pour le poste <b>${esc(o.titre)}</b>.</p>${SEL('Manager responsable du recrutement', 'mgr', list.map(x => [x.id, nm(x) + ' · ' + x.intitule_poste]), s.managerId || o.managerId)}${TA('Message d’accompagnement (facultatif)', 'msg', '')}<p class="rx-info">Le manager reçoit une notification dans son espace SIRH (pastille sur le menu Recrutement et bandeau d’alerte). Seuls ce manager et la RH peuvent lire la synthèse. Aucun e-mail n’est envoyé.</p>` }; };
SUBMIT.synSend = d => { const s = synById(RX.modal.id); if (!synCanEdit(s)) return 'Action non autorisée.'; if (s.statut === 'Brouillon') return 'La synthèse doit d’abord être enregistrée.'; const m = C(+d.mgr); if (!m || m.profil_acces !== 'MANAGER') return 'Choisissez un manager.';
  s.managerId = m.id; s.statut = 'Transmise au manager'; s.transmisLe = nowS(); s.lu = false; s.msg = d.msg.trim(); hist(s, 'Transmise à ' + nm(m) + (s.msg ? ' — « ' + s.msg + ' »' : '')); audit('Synthèse transmise à ' + nm(m) + ' : ' + nm(CD(s.candId))); persist();
  if (!rx().syn.some(x => x.id === s.id && x.statut === 'Transmise au manager')) return 'La transmission a échoué.';
  RX.draft = synDraftFrom(s); toast('Synthèse transmise à ' + nm(m) + ' : une notification l’attend dans son espace SIRH.'); };
RXA.synFb = id => { const s = synById(id), t = (document.getElementById('rx-fb-txt') || {}).value || ''; if (!(isMgr() && s.managerId === me().id)) return toast('Action non autorisée.', 'n'); if (!t.trim()) return toast('Saisissez un commentaire.', 'w');
  const risk = riskTerms(t); if (risk.length) return toast('Votre commentaire évoque : ' + risk.join(', ') + '. Merci de vous en tenir à des éléments professionnels.', 'n');
  s.feedback = s.feedback || []; s.feedback.push({ by: me().id, at: nowS(), avis: RX.f['sy.fbAvis'] || MGR_AVIS[0], txt: t.trim() }); s.statut = 'Retour manager reçu'; s.retourLu = false; hist(s, 'Retour du manager enregistré'); audit('Retour manager sur la synthèse de ' + nm(CD(s.candId))); persist();
  if (!rx().syn.some(x => x.id === s.id && x.statut === 'Retour manager reçu')) return toast('L’envoi du retour a échoué.', 'n');
  toast('Retour envoyé au recruteur : il le retrouvera dans la synthèse.'); refresh(); };
/* ---------- PDF A4 professionnel (moteur commun __EUN_DECK) ---------- */
function synPdfBlob(d, s) {
  const X = window.__EUN_DECK; if (!X || !X.layout) return pdfFromDoc(synDoc(d, s), 'Eunomia HR · Synthèse d’entretien · Confidentiel');
  const E = X.E, PW = 595, PH = 842, M = 48, CW = PW - 2 * M, NAVY = '#13233F', ACC = '#0A6ED1', MUT = '#5B6B7F', LN = '#DDE3EA', TX = '#1F2937';
  const c = CD(d.candId), o = OF(d.offreId), r = C(d.recruteurId), m = C(d.managerId || (o && o.managerId));
  const pages = []; let pg = null, y = 0;
  const newPage = first => { pg = { bg: '#FFFFFF', els: [] }; pages.push(pg); pg.els.push(E.rect(0, 0, PW, 4, ACC)); if (!first) { pg.els.push(E.text(M, 22, CW, 12, 'Synthèse d’entretien · ' + (c ? c.prenom + ' ' + c.nom : '') + ' · ' + (o ? o.titre : ''), { s: 8, c: MUT })); pg.els.push(E.line(M, 38, PW - M, 38, LN, .6)); y = 52; } };
  const need = h => { if (y + h > PH - 56) newPage(false); };
  const para = (t, o2 = {}) => { const s0 = o2.s || 10, lh = o2.lh || 1.38, L = X.layout({ t: String(t), w: o2.w || CW, s: s0, b: !!o2.b, lh }); L.lines.forEach(li => { need(li.h); pg.els.push(E.text(o2.x || M, y, o2.w || CW, li.h, li.runs.map(q => q.t).join(''), { s: s0, b: !!o2.b, c: o2.c || TX, wrap: false, v: 'm' })); y += li.h; }); };
  newPage(true);
  pg.els.push(E.text(M, 30, CW, 12, 'EUNOMIA HR · RECRUTEMENT', { s: 8, b: true, c: ACC, sp: .6 }), E.text(PW - M - 160, 30, 160, 12, 'DOCUMENT CONFIDENTIEL', { s: 8, b: true, c: '#B42318', a: 'r', sp: .6 }));
  pg.els.push(E.text(M, 48, CW, 30, 'Synthèse d’entretien', { s: 22, b: true, c: NAVY }));
  pg.els.push(E.text(M, 80, CW, 16, (c ? c.prenom + ' ' + c.nom : 'Candidat') + '  ·  ' + (o ? o.titre : ''), { s: 12, c: MUT }));
  if (d.avis) { const col = { 'Favorable': '#256F3A', 'À approfondir': '#B7791F', 'Défavorable': '#B42318' }[d.avis] || NAVY, tw0 = X.tw('Avis : ' + d.avis, 9, true) + 20; pg.els.push(E.rr(PW - M - tw0, 52, tw0, 20, 4, col, { a: .12 }), E.text(PW - M - tw0, 52, tw0, 20, 'Avis : ' + d.avis, { s: 9, b: true, c: col, a: 'c', v: 'm' })); }
  y = 108;
  const info = [['Candidat', c ? c.prenom + ' ' + c.nom : '—'], ['Coordonnées du candidat', [c && c.email, c && (c.tel || c.telephone)].filter(Boolean).join(' · ') || '—'], ['Poste concerné', o ? o.titre : '—'], ['Service, lieu et contrat', o ? [SVN[o.service] || o.service, o.lieu, o.contrat].filter(Boolean).join(' · ') : '—'], ['Date de l’entretien', fr(d.date)], ['Type d’entretien', d.type || '—'], ['Recruteur', r ? nm(r) + (r.email ? ' · ' + r.email : '') : '—'], ['Manager du recrutement', m ? nm(m) + (m.intitule_poste ? ' · ' + m.intitule_poste : '') : '—']];
  const rowsN = Math.ceil(info.length / 2), bh = rowsN * 34 + 16;
  pg.els.push(E.rr(M, y, CW, bh, 6, '#F5F7FA', { l: LN, lw: .6 }));
  info.forEach(([l, v], i) => { const col = i % 2, rw = Math.floor(i / 2), x = M + 14 + col * (CW / 2), yy = y + 10 + rw * 34; pg.els.push(E.text(x, yy, CW / 2 - 24, 10, l.toUpperCase(), { s: 7, b: true, c: MUT, sp: .3 }), E.text(x, yy + 12, CW / 2 - 24, 14, v, { s: 9.5, b: true, c: TX, wrap: false })); });
  y += bh + 22;
  const h1 = t => { need(40); pg.els.push(E.text(M, y, CW, 18, t, { s: 13, b: true, c: NAVY, v: 'm' })); y += 20; pg.els.push(E.rect(M, y, 28, 2, ACC)); y += 12; };
  const h2 = t => { need(32); pg.els.push(E.text(M, y, CW, 14, t, { s: 10, b: true, c: NAVY, v: 'm' })); y += 16; };
  h1('Compte rendu de l’entretien');
  SYN_F.forEach(([k, l]) => { h2(l); const v = String(d.f[k] || '').trim(); para(v || 'Non renseigné', { c: v ? TX : '#8A97A8' }); y += 10; });
  y += 6; h1('Conclusion');
  h2('Avis du recruteur'); para(d.avis || 'Non renseigné', { b: !!d.avis, c: d.avis ? ({ 'Favorable': '#256F3A', 'À approfondir': '#B7791F', 'Défavorable': '#B42318' }[d.avis]) : '#8A97A8' }); y += 8;
  h2('Justification au regard des critères du poste'); para(String(d.justif || '').trim() || 'Non renseigné'); y += 8;
  h2('Prochaine étape proposée'); para(d.next || 'Non renseigné', { c: d.next ? TX : '#8A97A8' }); y += 8;
  if (s && (s.feedback || []).length) { y += 6; h1('Retour du manager'); s.feedback.forEach(f => { h2(f.avis + ' · ' + nm(C(f.by)) + ', ' + frT(f.at)); para(f.txt); y += 8; }); }
  need(40); y += 8; para('Synthèse rédigée par ' + (r ? nm(r) : '—') + (s && s.enregistreLe ? ', enregistrée le ' + frT(s.enregistreLe) : '') + '. Mise en forme automatique de la saisie du recruteur, sans intelligence artificielle : aucune information n’a été ajoutée. Document réservé à la RH et au manager concerné ; ne pas diffuser.', { s: 8, c: MUT });
  pages.forEach((p, i) => p.els.push(E.line(M, PH - 40, PW - M, PH - 40, LN, .6), E.text(M, PH - 32, CW - 80, 12, 'Eunomia HR · Synthèse d’entretien · Confidentiel', { s: 7.5, c: MUT }), E.text(PW - M - 80, PH - 32, 80, 12, 'Page ' + (i + 1) + ' / ' + pages.length, { s: 7.5, c: MUT, a: 'r' })));
  return X.pdf(pages, { w: PW, h: PH });
}
function synDoc(d, s) {
  const c = CD(d.candId), o = OF(d.offreId);
  return `# Synthèse d’entretien — ${c ? c.prenom + ' ' + c.nom : 'Candidat'}
> Document confidentiel, réservé à la RH et au manager concerné. Mise en forme automatique de la saisie du recruteur, sans intelligence artificielle.
## Informations générales
- Poste : ${o ? o.titre : '—'}
- Date : ${fr(d.date)} · ${d.type}
- Recruteur : ${nm(C(d.recruteurId))}
${SYN_F.map(([k, l]) => `## ${l}\n${String(d.f[k] || '').trim() || 'Non renseigné.'}`).join('\n')}
## Conclusion
- Avis : ${d.avis || 'Non renseigné'}
- Justification : ${d.justif || 'Non renseigné'}
- Prochaine étape : ${d.next || 'Non renseigné'}`;
}
const synPdfName = d => { const c = CD(d.candId); return 'synthese-entretien-' + slug(c ? c.nom + '-' + c.prenom : 'candidat') + '-' + d.date + '.pdf'; };
RXA.synPdfD = () => { const d = RX.draft; if (!d) return; const s = d.id ? synById(d.id) : null; const err = synCheckBase(d); if (err) return toast(err, 'n'); downloadBlob(synPdfName(d), synPdfBlob(d, s)); audit('Export PDF de la synthèse : ' + nm(CD(d.candId))); };
RXA.synPdf = id => { const s = synById(id); if (!synCanSee(s)) return; const d = synDraftFrom(s); downloadBlob(synPdfName(d), synPdfBlob(d, s)); audit('Export PDF de la synthèse : ' + nm(CD(s.candId))); };
/* =====================================================================
   Exports autonomes (sans bibliothèque externe) : ZIP, DOCX, PPTX, PDF
   ===================================================================== */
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

/* ---------------- DOCX (balisage simple) ---------------- */
function docxFrom(markup) {
  const run = (t, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.c ? `<w:color w:val="${o.c}"/>` : ''}<w:sz w:val="${o.s || 21}"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`;
  const P = (inner, o = {}) => `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ''}<w:spacing w:before="${o.bf || 0}" w:after="${o.af ?? 100}"/>${o.ind ? `<w:ind w:left="${o.ind}" w:hanging="${o.hang || 0}"/>` : ''}${o.shd ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>` : ''}${o.bdr ? `<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="${o.bdr}"/></w:pBdr>` : ''}</w:pPr>${inner}</w:p>`;
  let body = '';
  String(markup).split('\n').forEach(l => { const s = l.trim(); if (!s) return;
    if (s.startsWith('# ')) body += P(run(s.slice(2), { b: 1, s: 34, c: '0F2A4C' }), { style: 'Heading1', af: 200 });
    else if (s.startsWith('## ')) body += P(run(s.slice(3), { b: 1, s: 26, c: '1F63C6' }), { style: 'Heading2', bf: 240, af: 100 });
    else if (s.startsWith('- ')) body += P(run('•\t') + run(s.slice(2)), { ind: 400, hang: 280, af: 60 });
    else if (s.startsWith('? ')) body += P(run(s.slice(2), { s: 21 }), { ind: 220, bdr: 'E0A800', af: 120 });
    else if (s.startsWith('> ')) body += P(run(s.slice(2), { i: 1, s: 19, c: '174C9A' }), { shd: 'EAF1FC', af: 160 });
    else body += P(run(s));
  });
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="21"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="0"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="1"/></w:pPr></w:style></w:styles>`;
  return zip([
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
    { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { name: 'word/document.xml', data: doc }, { name: 'word/styles.xml', data: styles }
  ]);
}

/* ---------------- mesure de texte (Arial ≈ Helvetica) ---------------- */
const MC = document.createElement('canvas').getContext('2d'), MW = {};
function tw(t, size, bold) { const k = (bold ? 'b' : 'r'); MC.font = (bold ? 'bold ' : '') + '100px Arial, Helvetica, sans-serif'; let w = 0; for (const ch of String(t)) { const kk = k + ch; if (MW[kk] == null) MW[kk] = MC.measureText(ch).width / 100; w += MW[kk]; } return w * size; }
function wrap(t, size, bold, width) { const out = []; String(t ?? '').split('\n').forEach(par => { const words = par.split(/ +/); let line = ''; words.forEach(w => { const tryL = line ? line + ' ' + w : w; if (tw(tryL, size, bold) <= width || !line) { if (!line && tw(w, size, bold) > width) { let cut = ''; for (const ch of w) { if (tw(cut + ch, size, bold) > width && cut) { out.push(cut); cut = ch; } else cut += ch; } line = cut; } else line = tryL; } else { out.push(line); line = w; } }); out.push(line); }); return out; }

/* ---------------- PDF (Helvetica, WinAnsi) ---------------- */
const W1252 = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
function hexW(t) { let h = ''; for (const ch of String(t)) { let c = ch.codePointAt(0); if (c === 0x202F || c === 0x2009 || c === 0x2007) c = 0x20; else if (c === 0x2011 || c === 0x2010) c = 0x2D; else if (c === 0x2192) { h += '2D3E'; continue; } else if (c === 0x2264) { h += '3C3D'; continue; } else if (c === 0x2265) { h += '3E3D'; continue; } else if (c === 0x25B2 || c === 0x25BC || c === 0x2191 || c === 0x2193) { continue; } if (c > 255) c = W1252[c] || 0x3F; h += c.toString(16).padStart(2, '0'); } return h; }
const rgb = hex => { const h = String(hex || '000000').replace('#', ''); return [0, 2, 4].map(i => (parseInt(h.substr(i, 2), 16) / 255).toFixed(3)).join(' '); };
function PDF(Wd, Ht) {
  const pages = []; let cur = null;
  const api = {
    W: Wd, H: Ht, pages,
    page() { cur = []; pages.push(cur); return api; },
    rect(x, y, w, h, fill, stroke, lw) { if (fill) cur.push(`${rgb(fill)} rg ${x.toFixed(2)} ${(Ht - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`); if (stroke) cur.push(`${rgb(stroke)} RG ${(lw || 1)} w ${x.toFixed(2)} ${(Ht - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`); return api; },
    line(x1, y1, x2, y2, col, lw) { cur.push(`${rgb(col)} RG ${lw || 1} w ${x1.toFixed(2)} ${(Ht - y1).toFixed(2)} m ${x2.toFixed(2)} ${(Ht - y2).toFixed(2)} l S`); return api; },
    text(x, y, t, size, bold, col) { if (t === '' || t == null) return api; cur.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(col)} rg 1 0 0 1 ${x.toFixed(2)} ${(Ht - y).toFixed(2)} Tm <${hexW(t)}> Tj ET`); return api; },
    on(i) { cur = pages[i]; return api; },
    blob() {
      const objs = []; const add = s => { objs.push(s); return objs.length; };
      const cat = add(''), pgs = add(''), f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const kids = pages.map(p => { const st = p.join('\n'); const c = add(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`); return add(`<< /Type /Page /Parent ${pgs} 0 R /MediaBox [0 0 ${Wd} ${Ht}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`); });
      objs[cat - 1] = `<< /Type /Catalog /Pages ${pgs} 0 R >>`; objs[pgs - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
      let out = '%PDF-1.4\n%âãÏÓ\n'; const offs = [];
      objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
      const xr = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R >>\nstartxref\n${xr}\n%%EOF`;
      const b = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) b[i] = out.charCodeAt(i) & 0xFF; return new Blob([b], { type: 'application/pdf' });
    }
  };
  return api;
}
function pdfFromDoc(markup, header) {
  const p = PDF(595.28, 841.89), M = 56, CW = 595.28 - 2 * M; let y = 0;
  const np = () => { p.page(); p.rect(0, 0, 595.28, 6, '#0F2A4C'); p.rect(0, 6, 595.28, 2, '#E0A800'); y = 62; };
  const need = h => { if (y + h > 841.89 - 60) np(); };
  np();
  String(markup).split('\n').forEach(l => { const s = l.trim(); if (!s) return;
    if (s.startsWith('# ')) { const ls = wrap(s.slice(2), 17, true, CW); need(ls.length * 21 + 10); ls.forEach(t => { p.text(M, y + 15, t, 17, true, '#0F2A4C'); y += 21; }); y += 8; }
    else if (s.startsWith('## ')) { const ls = wrap(s.slice(3), 12.5, true, CW); need(ls.length * 16 + 26); y += 10; ls.forEach(t => { p.text(M, y + 12, t, 12.5, true, '#1F63C6'); y += 16; }); p.line(M, y + 2, M + CW, y + 2, '#D8E3F0', .7); y += 8; }
    else if (s.startsWith('- ')) { const ls = wrap(s.slice(2), 10.5, false, CW - 16); need(ls.length * 14.5); ls.forEach((t, i) => { if (!i) p.text(M + 3, y + 10.5, '•', 10.5, false, '#1F63C6'); p.text(M + 16, y + 10.5, t, 10.5, false, '#1D2939'); y += 14.5; }); y += 2; }
    else if (s.startsWith('? ')) { const ls = wrap(s.slice(2), 10.5, false, CW - 14); need(ls.length * 14.5 + 6); p.rect(M, y + 1, 2.5, ls.length * 14.5, '#E0A800'); ls.forEach(t => { p.text(M + 12, y + 10.5, t, 10.5, false, '#1D2939'); y += 14.5; }); y += 6; }
    else if (s.startsWith('> ')) { const ls = wrap(s.slice(2), 9.5, false, CW - 20); const h = ls.length * 13 + 12; need(h + 6); p.rect(M, y, CW, h, '#EAF1FC'); ls.forEach((t, i) => p.text(M + 10, y + 15 + i * 13, t, 9.5, false, '#174C9A')); y += h + 8; }
    else { const ls = wrap(s, 10.5, false, CW); need(ls.length * 14.5); ls.forEach(t => { p.text(M, y + 10.5, t, 10.5, false, '#1D2939'); y += 14.5; }); y += 4; }
  });
  const n = p.pages.length; p.pages.forEach((_, i) => { p.on(i); p.line(M, 841.89 - 40, 595.28 - M, 841.89 - 40, '#D8E3F0', .7); p.text(M, 841.89 - 26, header + ' · généré le ' + fr(TODAY()), 8, false, '#667085'); const pt = 'Page ' + (i + 1) + ' / ' + n; p.text(595.28 - M - tw(pt, 8, false), 841.89 - 26, pt, 8, false, '#667085'); });
  return p.blob();
}

/* ---------------- modèle de diapositive → SVG / PPTX / PDF ----------------
   Canevas 960 × 540 pt (16:9). Éléments :
   {k:'r', x,y,w,h, f:fill, l:line}  ·  {k:'t', x,y,w,h, p:[{t,b,s,c,bul}], s,b,c,a:'l|c|r', v:'t|m|b', lh} */
function layoutText(e) {
  const lh = e.lh || 1.22, out = []; let hTot = 0;
  (e.p || [{ t: e.t }]).forEach(pp => { const s = pp.s || e.s || 14, b = pp.b ?? e.b, ind = pp.bul ? s * 1.1 : 0; wrap(pp.t, s, b, e.w - ind - 2).forEach((ln, i) => { out.push({ t: ln, s, b, c: pp.c || e.c || '#1D2939', x: ind, bul: pp.bul && i === 0, dy: s * lh }); hTot += s * lh; }); if (pp.gap) { hTot += pp.gap; out.push({ gap: pp.gap }); } });
  return { lines: out, h: hTot };
}
function svgSlide(sl, scale) {
  if (sl && sl.aurora && window.__EUN_DECK && window.__EUN_DECK.svg) return window.__EUN_DECK.svg(sl);
  let g = '';
  sl.els.forEach(e => {
    if (e.k === 'r') g += `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" fill="${e.f || 'none'}"${e.l ? ` stroke="${e.l}" stroke-width="${e.lw || 1}"` : ''}${e.rx ? ` rx="${e.rx}"` : ''}/>`;
    if (e.k === 't') { const L = layoutText(e); let y = e.y + (e.v === 'm' ? (e.h - L.h) / 2 : e.v === 'b' ? e.h - L.h : 0); L.lines.forEach(l => { if (l.gap) { y += l.gap; return; } const base = y + l.s * 0.95; const w = tw(l.t, l.s, l.b), x = e.a === 'c' ? e.x + (e.w - w) / 2 : e.a === 'r' ? e.x + e.w - w : e.x + l.x; if (l.bul) g += `<text x="${e.x}" y="${base}" font-size="${l.s}" fill="${l.c}" font-family="Arial, Helvetica, sans-serif">•</text>`; g += `<text x="${x}" y="${base}" font-size="${l.s}" font-weight="${l.b ? 700 : 400}" fill="${l.c}" font-family="Arial, Helvetica, sans-serif" xml:space="preserve">${esc(l.t)}</text>`; y += l.dy; }); }
  });
  return `<svg viewBox="0 0 960 540" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(sl.title || 'Diapositive')}"${scale ? '' : ''}><rect width="960" height="540" fill="#FFFFFF"/>${g}</svg>`;
}
function pdfSlides(slides) {
  const p = PDF(960, 540);
  slides.forEach(sl => { p.page(); sl.els.forEach(e => {
    if (e.k === 'r') p.rect(e.x, e.y, e.w, e.h, e.f || null, e.l || null, e.lw);
    if (e.k === 't') { const L = layoutText(e); let y = e.y + (e.v === 'm' ? (e.h - L.h) / 2 : e.v === 'b' ? e.h - L.h : 0); L.lines.forEach(l => { if (l.gap) { y += l.gap; return; } const base = y + l.s * 0.95, w = tw(l.t, l.s, l.b), x = e.a === 'c' ? e.x + (e.w - w) / 2 : e.a === 'r' ? e.x + e.w - w : e.x + l.x; if (l.bul) p.text(e.x, base, '•', l.s, false, l.c); p.text(x, base, l.t, l.s, l.b, l.c); y += l.dy; }); }
  }); });
  return p.blob();
}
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
/* =====================================================================
   6. Présentation COMEX – KPI Recrutement
   Données : offres, candidatures et entretiens existants du module
   Recrutement (aucune duplication de tableau de bord). Uniquement des
   agrégats : aucun nom de candidat n'entre dans la présentation.
   ===================================================================== */
const NA = 'Non disponible';
const QL = ['T1', 'T2', 'T3', 'T4'];
function periodOpts(pt) {
  const T = TODAY(), y = +T.slice(0, 4), m = +T.slice(5, 7), out = [];
  if (pt === 'm') for (let i = 0; i < 12; i++) { const d = addM(T.slice(0, 7) + '-01', -i).slice(0, 7); out.push([d, D(d + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) + (i === 0 ? ' (en cours)' : '')]); }
  if (pt === 'q') { let q = Math.ceil(m / 3), yy = y; for (let i = 0; i < 8; i++) { out.push([yy + '-Q' + q, QL[q - 1] + ' ' + yy + (i === 0 ? ' (en cours)' : '')]); q--; if (!q) { q = 4; yy--; } } }
  if (pt === 's') { let s = m <= 6 ? 1 : 2, yy = y; for (let i = 0; i < 6; i++) { out.push([yy + '-S' + s, (s === 1 ? '1er' : '2nd') + ' semestre ' + yy + (i === 0 ? ' (en cours)' : '')]); s--; if (!s) { s = 2; yy--; } } }
  if (pt === 'y') for (let i = 0; i < 4; i++) out.push([String(y - i), 'Année ' + (y - i) + (i === 0 ? ' (en cours)' : '')]);
  return out;
}
function range(pt, key) {
  let from, to, label, prev;
  if (pt === 'm') { from = key + '-01'; to = addD(addM(from, 1), -1); label = D(from).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); prev = addM(from, -1).slice(0, 7); }
  if (pt === 'q') { const [y, q] = [+key.slice(0, 4), +key.slice(-1)]; from = y + '-' + p2((q - 1) * 3 + 1) + '-01'; to = addD(addM(from, 3), -1); label = QL[q - 1] + ' ' + y; prev = q === 1 ? (y - 1) + '-Q4' : y + '-Q' + (q - 1); }
  if (pt === 's') { const [y, s] = [+key.slice(0, 4), +key.slice(-1)]; from = y + (s === 1 ? '-01-01' : '-07-01'); to = addD(addM(from, 6), -1); label = (s === 1 ? '1er' : '2nd') + ' semestre ' + y; prev = s === 1 ? (y - 1) + '-S2' : y + '-S1'; }
  if (pt === 'y') { from = key + '-01-01'; to = key + '-12-31'; label = 'Année ' + key; prev = String(+key - 1); }
  const T = TODAY(), cut = to > T ? T : to;
  return { pt, key, from, to, cut, label, prev, ongoing: to > T && from <= T, future: from > T };
}
const inR = (d, r) => !!d && d >= r.from && d <= r.cut;
function cxOffers(cfg) { return DB().offres.filter(o => (!cfg.svc || cfg.svc === '*' || o.service === cfg.svc) && (!cfg.lieu || cfg.lieu === '*' || o.lieu === cfg.lieu) && (!cfg.ctr || cfg.ctr === '*' || o.contrat === cfg.ctr) && (!cfg.rec || cfg.rec === '*' || String(o.recruteurId) === String(cfg.rec))); }
function cxData(cfg, r) {
  const offs = cxOffers(cfg), ids = new Set(offs.map(o => o.id)), cs = DB().cands.filter(c => ids.has(c.offreId));
  const apps = cs.filter(c => inR(c.dateCand, r)), hires = cs.filter(c => inR(hireDate(c), r));
  const tth = hires.map(c => diff(hireDate(c), c.dateCand)).filter(x => x >= 0);
  const ttf = hires.map(c => { const o = OF(c.offreId); return o && o.publication ? diff(hireDate(c), o.publication) : null; }).filter(x => x != null && x >= 0);
  const ints = cs.flatMap(c => (c.entretiens || []).map(i => ({ c, i }))).filter(x => inR(x.i.date, r));
  const offersMade = cs.filter(c => c.offre && inR(c.offre.at, r) && c.offre.statut !== 'Préparée'), accepted = offersMade.filter(c => c.offre.statut === 'Acceptée');
  const src = {}; apps.forEach(c => { const k = c.source || 'Non renseigné'; src[k] = src[k] || { n: 0, h: 0, int: 0 }; src[k].n++; if (reached(c, 'Entretien RH')) src[k].int++; if (c.stage === HIRED) src[k].h++; });
  const recr = {}; hires.forEach(c => { const o = OF(c.offreId), k = o && o.recruteurId ? o.recruteurId : 0; recr[k] = recr[k] || { n: 0, d: [] }; recr[k].n++; recr[k].d.push(diff(hireDate(c), c.dateCand)); });
  const SLBL = { 'Recruté': 'Intégré', 'Offre': 'Offre envoyée' }; /* libellés affichés uniquement, valeurs stockées inchangées */
  const funnel = STAGES.map(s => ({ s: SLBL[s] || s, n: apps.filter(c => reached(c, s)).length }));
  const xp = rx().surveys.filter(s => inR(s.date, r) && (!cfg.svc || cfg.svc === '*' || s.service === cfg.svc));
  const pub = offs.filter(o => inR(o.publication, r));
  return { offs, cs, apps, hires, tth: avg(tth), ttf: ttf.length ? avg(ttf) : null, ints: ints.length, offersMade: offersMade.length, acc: offersMade.length ? accepted.length / offersMade.length * 100 : null, src, recr, funnel, conv: apps.length ? hires.filter(c => inR(c.dateCand, r)).length / apps.length * 100 : null, xp: xp.length >= XP_MIN ? avg(xp.map(s => s.global)) : null, xpN: xp.length, pub: pub.length, pubPostes: pub.reduce((s, o) => s + (+o.nbPostes || 1), 0) };
}
function cxSnapshot(cfg) { // indicateurs instantanés (à date)
  const offs = cxOffers(cfg), ids = new Set(offs.map(o => o.id)), cs = DB().cands.filter(c => ids.has(c.offreId)), T = TODAY();
  const open = offs.filter(o => o.statut === 'Ouverte'), openPostes = open.reduce((s, o) => s + Math.max(0, (+o.nbPostes || 1) - cs.filter(c => c.offreId === o.id && c.stage === HIRED).length), 0);
  const live = cs.filter(c => c.stage !== HIRED && c.stage !== REFUSED && STAGES.includes(c.stage));
  const pending = cs.filter(c => c.stage === 'Offre');
  const stale = live.filter(c => { const h = (c.history || []).slice(-1)[0]; return h && diff(T, h.at) > 7; });
  const noEval = cs.flatMap(c => (c.entretiens || []).map(i => ({ c, i }))).filter(x => x.i.date < T && !x.i.eval && x.c.stage !== REFUSED && x.c.stage !== HIRED);
  const appr = offs.filter(o => o.statut === 'En approbation');
  const prio = open.map(o => { const l = cs.filter(c => c.offreId === o.id), lv = l.filter(c => c.stage !== HIRED && c.stage !== REFUSED); const adv = lv.filter(c => ['Entretien manager', 'Offre'].includes(c.stage)).length; const age = o.publication ? diff(T, o.publication) : null; return { o, age, live: lv.length, adv, risk: (age || 0) > 45 || lv.length < 3 || !adv }; }).sort((a, b) => (b.risk - a.risk) || ((b.age || 0) - (a.age || 0)));
  const bySvc = Object.keys(SVN).filter(k => k !== 'DG').map(k => ({ k, open: open.filter(o => o.service === k).reduce((s, o) => s + (+o.nbPostes || 1), 0) }));
  return { open, openPostes, live: live.length, pending: pending.length, stale: stale.length, noEval: noEval.length, appr: appr.length, prio, bySvc };
}
function buckets(r) {
  const out = [];
  if (r.pt === 'm') { let d = r.from, i = 1; while (d <= r.to) { const e = addD(d, 6) > r.to ? r.to : addD(d, 6); out.push({ l: 'S' + i, from: d, to: e }); d = addD(e, 1); i++; } }
  else { const n = r.pt === 'q' ? 3 : r.pt === 's' ? 6 : 12; for (let i = 0; i < n; i++) { const f = addM(r.from, i), t = addD(addM(r.from, i + 1), -1); out.push({ l: D(f).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''), from: f, to: t }); } }
  return out;
}
const pct = (a, b) => a == null || b == null ? null : b === 0 ? (a === 0 ? 0 : null) : (a - b) / b * 100;
const fmtD = (v, unit = '') => v == null ? NA : num(v, 0) + unit;
function deltaTxt(cur, prev, unit, invert) {
  if (cur == null || prev == null) return { t: 'Comparaison non disponible', c: '#667085' };
  const d = cur - prev; if (Math.abs(d) < 1e-9) return { t: '= stable vs période précédente', c: '#667085' };
  const p = pct(cur, prev), good = invert ? d < 0 : d > 0;
  return { t: (d > 0 ? '▲ +' : '▼ ') + num(d, 0) + unit + (p != null && isFinite(p) ? ' (' + (p > 0 ? '+' : '') + num(p, 0) + ' %)' : '') + ' vs ' + 'période préc.', c: good ? '#067647' : '#B42318' };
}
/* --------- modèle de présentation --------- */
const CX_SLIDES = [
  { id: 's1', sec: '', title: 'Bilan recrutement' },
  { id: 's2', sec: 'Synthèse exécutive', title: 'Les indicateurs clés de la période' },
  { id: 's3', sec: 'Évolution', title: 'Évolution des recrutements et des besoins', chart: 'col' },
  { id: 's4', sec: 'Délais et efficacité', title: 'Délais et efficacité des processus de recrutement', chart: 'bar' },
  { id: 's5', sec: 'Canaux de recrutement', title: 'Performance des canaux de recrutement', chart: 'bar' },
  { id: 's6', sec: 'Points de vigilance', title: 'Difficultés, risques et points de vigilance' },
  { id: 's7', sec: 'Recommandations', title: 'Points d’attention et recommandations RH' }
];
function cxDefaultCfg() { return { pt: 'q', pk: periodOpts('q')[0][0], svc: '*', lieu: '*', ctr: '*', rec: '*' }; }
function cxState() {
  if (RX.comex) return RX.comex;
  const saved = (rx().comex || {})[me().id];
  RX.comex = saved ? JSON.parse(JSON.stringify(saved)) : { cfg: cxDefaultCfg(), ov: {}, cur: 0 };
  RX.comex.cur = 0; RX.comex.ov = RX.comex.ov || {}; return RX.comex;
}
function cxCompute() {
  const st = cxState(), cfg = st.cfg, r = range(cfg.pt, cfg.pk), rp = range(cfg.pt, r.prev);
  const cur = cxData(cfg, r), prv = cxData(cfg, rp), snap = cxSnapshot(cfg), bk = buckets(r).map(b => { const rr = { from: b.from, cut: b.to > r.cut ? r.cut : b.to }; return { l: b.l, apps: cur.cs.filter(c => inR(c.dateCand, rr)).length, hires: cur.cs.filter(c => inR(hireDate(c), rr)).length, future: b.from > TODAY() }; });
  const prvNA = !prv.apps.length && !prv.hires.length && !prv.pub && !prv.ints;
  const pv = prvNA ? { hires: null, apps: null, tth: null, ttf: null, ints: null, acc: null } : { hires: prv.hires.length, apps: prv.apps.length, tth: prv.tth, ttf: prv.ttf, ints: prv.ints, acc: prv.acc };
  const scope = [cfg.svc !== '*' ? SVN[cfg.svc] || cfg.svc : 'Tous départements', cfg.lieu !== '*' ? cfg.lieu : 'tous établissements', cfg.ctr !== '*' ? cfg.ctr : 'tous contrats', cfg.rec !== '*' ? 'portefeuille ' + nm(C(cfg.rec)) : 'tout le périmètre RH'].join(' · ');
  return { cfg, r, rp, cur, prv, pv, prvNA, snap, bk, scope };
}
function cxAuto(M) {
  const { cur, pv, snap, r, rp } = M, A = {};
  const evo = (a, b, lbl, unit = '') => a == null ? `${lbl} : ${NA.toLowerCase()} sur la période.` : b == null ? `${lbl} : ${num(a, 0)}${unit} (pas de point de comparaison sur ${rp.label}).` : a === b ? `${lbl} : stable à ${num(a, 0)}${unit}.` : `${lbl} : ${num(a, 0)}${unit} contre ${num(b, 0)}${unit} sur ${rp.label} (${a > b ? '+' : ''}${num(a - b, 0)}${unit}).`;
  A.s1 = `${r.label}${r.ongoing ? ' — données arrêtées au ' + fr(r.cut) : ''}`;
  const pos = [], neg = [];
  if (pv.hires != null && cur.hires.length > pv.hires) pos.push(`hausse des recrutements finalisés (${cur.hires.length} contre ${pv.hires})`);
  if (pv.hires != null && cur.hires.length < pv.hires) neg.push(`recul des recrutements finalisés (${cur.hires.length} contre ${pv.hires})`);
  if (cur.tth != null && pv.tth != null) (cur.tth < pv.tth ? pos : neg).push(`Time to Hire ${cur.tth < pv.tth ? 'réduit' : 'allongé'} à ${num(cur.tth, 0)} jours (${num(pv.tth, 0)} jours sur la période précédente)`);
  if (pv.apps != null && cur.apps.length > pv.apps) pos.push(`${cur.apps.length} candidatures reçues (+${cur.apps.length - pv.apps})`); else if (pv.apps != null && cur.apps.length < pv.apps) neg.push(`baisse des candidatures reçues (${cur.apps.length} contre ${pv.apps})`);
  A.s2 = [pos.length ? 'Évolutions positives : ' + pos.join(' ; ') + '.' : 'Aucune évolution positive significative par rapport à la période précédente.', neg.length ? 'Difficultés : ' + neg.join(' ; ') + '.' : 'Pas de dégradation notable des indicateurs suivis.', `${snap.openPostes} poste(s) restent à pourvoir à date, dont ${snap.prio.filter(p => p.risk).length} recrutement(s) jugé(s) prioritaire(s).`].join('\n');
  const best = M.bk.filter(b => !b.future).sort((a, b) => b.hires - a.hires)[0];
  const svcTop = snap.bySvc.filter(x => x.open).sort((a, b) => b.open - a.open)[0];
  A.s3 = [evo(cur.hires.length, pv.hires, 'Recrutements finalisés'), evo(cur.apps.length, pv.apps, 'Candidatures reçues'), `${cur.pub} offre(s) publiée(s) sur la période pour ${cur.pubPostes} poste(s).`, best && best.hires ? `Pic de recrutements : ${best.l} (${best.hires}).` : 'Aucun recrutement finalisé sur la période.', svcTop ? `Besoin le plus important à date : ${SVN[svcTop.k]} (${svcTop.open} poste(s) ouvert(s)).` : ''].filter(Boolean).join('\n');
  const fl = cur.funnel, worst = fl.slice(1).map((x, i) => ({ s: x.s, r: fl[i].n ? x.n / fl[i].n * 100 : null })).filter(x => x.r != null).sort((a, b) => a.r - b.r)[0];
  A.s4 = [evo(cur.tth, pv.tth, 'Time to Hire moyen', ' j'), cur.ttf == null ? 'Time to Fill : ' + NA.toLowerCase() + ' (pas de recrutement rattaché à une offre publiée sur la période).' : evo(cur.ttf, pv.ttf, 'Time to Fill moyen', ' j'), worst ? `Étape la plus sélective : passage vers « ${worst.s} » (${num(worst.r, 0)} % des candidats de l’étape précédente).` : 'Entonnoir non calculable faute de candidatures sur la période.', cur.acc == null ? 'Taux d’acceptation des offres : ' + NA.toLowerCase() + '.' : `Taux d’acceptation des offres : ${num(cur.acc, 0)} % (${cur.offersMade} offre(s) émise(s)).`].join('\n');
  const se = Object.entries(cur.src).sort((a, b) => b[1].n - a[1].n), conv = se.filter(([, v]) => v.n >= 3).map(([k, v]) => ({ k, r: v.h / v.n * 100, i: v.int / v.n * 100 })).sort((a, b) => b.i - a.i);
  A.s5 = se.length ? [`Premier canal en volume : ${se[0][0]} (${se[0][1].n} candidature(s), ${num(se[0][1].n / cur.apps.length * 100, 0)} % du total).`, conv[0] ? `Canal le plus qualitatif : ${conv[0].k} (${num(conv[0].i, 0)} % des candidatures atteignent l’entretien RH).` : '', conv.length > 1 ? `Canal le moins transformant : ${conv[conv.length - 1].k} (${num(conv[conv.length - 1].i, 0)} % jusqu’à l’entretien RH).` : ''].filter(Boolean).join('\n') : 'Aucune candidature sur la période : performance des canaux non disponible.';
  const pr = snap.prio.filter(p => p.risk);
  A.s6 = [pr.length ? `${pr.length} recrutement(s) prioritaire(s) : ancienneté supérieure à 45 jours, vivier inférieur à 3 candidats actifs ou aucun candidat en phase finale.` : 'Aucun recrutement en difficulté identifié à date.', snap.stale ? `${snap.stale} candidature(s) sans mouvement depuis plus de 7 jours : risque de perte de candidats.` : '', snap.noEval ? `${snap.noEval} entretien(s) passé(s) sans évaluation saisie.` : '', snap.appr ? `${snap.appr} demande(s) d’ouverture de poste en attente d’approbation.` : '', cur.xp != null ? `Satisfaction candidats : ${num(cur.xp, 1)}/5 sur la période (${cur.xpN} réponses).` : 'Satisfaction candidats : ' + NA.toLowerCase() + ' (moins de 5 réponses sur la période).'].filter(Boolean).join('\n');
  const rec = [];
  if (pr.length) rec.push(`Sécuriser les ${pr.length} recrutement(s) prioritaire(s) : revoir l’annonce et la fourchette de rémunération, activer la cooptation et les écoles partenaires.`);
  if (snap.stale) rec.push(`Relancer sous 48 h les ${snap.stale} candidature(s) en attente et fixer un délai de réponse de 5 jours ouvrés après entretien.`);
  if (cur.tth != null && pv.tth != null && cur.tth > pv.tth) rec.push('Réduire le Time to Hire : planifier les entretiens manager dès la préqualification et suivre la durée par étape.');
  if (snap.noEval) rec.push(`Faire saisir les ${snap.noEval} évaluation(s) d’entretien manquante(s) pour objectiver les décisions.`);
  if (conv[0]) rec.push(`Renforcer le canal « ${conv[0].k} », le plus qualitatif sur la période.`);
  if (snap.appr) rec.push(`Accélérer l’arbitrage des ${snap.appr} demande(s) de poste en attente.`);
  rec.push('Anticiper la transparence salariale (projet de loi en cours d’examen) : fourchette de rémunération dans toutes les annonces.');
  A.s7 = rec.slice(0, 6).join('\n');
  return A;
}
/* --------- primitives graphiques --------- */
const NAVY = '#0F2A4C', BLUE = '#1F63C6', YEL = '#E0A800', INK = '#1D2939', MUT = '#667085', LINE = '#D8E3F0', BG = '#F3F7FC';
const SOFT = '#F6F8FB', CGRID = '#EAEFF5', SUB = '#475467';
const T_ = (x, y, w, h, t, o = {}) => Object.assign({ k: 't', x, y, w, h, p: Array.isArray(t) ? t : [{ t }] }, o);
const R_ = (x, y, w, h, f, o = {}) => Object.assign({ k: 'r', x, y, w, h, f }, o);
/* Charte « Comité exécutif » : titres-messages, filets fins, beaucoup de blanc,
   une seule couleur d'accent, chiffres mis en avant, pied de page sobre. */
function frame(M, sec, title, n) {
  return [R_(0, 0, 960, 540, '#FFFFFF'),
    R_(40, 30, 7, 7, YEL), T_(54, 27, 520, 13, (String(n).padStart(2, '0') + '   ' + (sec || '')).toUpperCase(), { s: 9, b: true, c: BLUE }),
    T_(640, 27, 280, 13, 'COMITÉ EXÉCUTIF · ' + String(M.r.label || '').toUpperCase(), { s: 8, b: true, c: MUT, a: 'r' }),
    T_(40, 44, 880, 34, title, { s: 21, b: true, c: NAVY, lh: 1.1 }),
    R_(40, 84, 880, 0.75, LINE), R_(40, 83.25, 56, 2.25, NAVY),
    R_(40, 510, 880, 0.6, LINE),
    T_(40, 516, 600, 12, 'Eunomia HR  |  Direction des ressources humaines  |  ' + M.scope, { s: 7.5, c: MUT }),
    T_(560, 516, 316, 12, 'Confidentiel · données agrégées', { s: 7.5, c: MUT, a: 'r' }),
    R_(888, 513, 32, 17, NAVY), T_(888, 513, 32, 17, String(n), { s: 8.5, b: true, c: '#FFFFFF', a: 'c', v: 'm' })];
}
function commentBox(x, y, w, h, txt, label = 'Ce qu’il faut retenir') {
  const lines = String(txt || '').split('\n').filter(Boolean);
  return [R_(x, y, w, h, NAVY), R_(x, y, w, 3, YEL),
    T_(x + 18, y + 16, w - 36, 13, String(label).toUpperCase(), { s: 8.5, b: true, c: YEL }),
    T_(x + 18, y + 38, w - 36, h - 50, lines.length ? lines.map(t => ({ t, bul: lines.length > 1, gap: 6 })) : [{ t: NA }], { s: 10.5, c: '#FFFFFF', lh: 1.3 })];
}
const PILL = { '#067647': ['#E7F6EE', '#067647'], '#B42318': ['#FDECEA', '#B42318'] };
function tile(x, y, w, h, label, val, dl) {
  const els = [R_(x, y, w, h, SOFT), R_(x, y, 3, h, NAVY),
    T_(x + 16, y + 12, w - 28, 22, String(label).toUpperCase(), { s: 8, b: true, c: MUT, lh: 1.15 }),
    T_(x + 16, y + 32, w - 28, 34, val, { s: val === NA ? 15 : 27, b: true, c: NAVY })];
  if (dl && dl.t) {
    const pc = PILL[dl.c];
    if (pc) { const pw = Math.min(w - 28, tw(dl.t, 8, true) + 14); els.push(R_(x + 16, y + h - 24, pw, 15, pc[0], { rx: 1 }), T_(x + 23, y + h - 24, pw - 10, 15, dl.t, { s: 8, b: true, c: pc[1], v: 'm' })); }
    else els.push(T_(x + 16, y + h - 23, w - 28, 13, dl.t, { s: 8, c: MUT }));
  }
  return els;
}
function legend(x, y, series) { const els = []; let lx = x; series.forEach(s => { els.push(R_(lx, y + 2, 9, 9, s.c)); els.push(T_(lx + 14, y, 180, 12, s.n, { s: 8.5, c: SUB })); lx += 26 + tw(s.n, 8.5) + 10; }); return els; }
function colChart(x, y, w, h, cats, series, o = {}) {
  const els = legend(x, y, series), max = Math.max(1, ...series.flatMap(s => s.v.map(v => v || 0))), ph = h - 50, base = y + 24 + ph, gw = w / Math.max(1, cats.length), bw = Math.min(30, (gw - 18) / series.length);
  for (let g = 1; g <= 3; g++) els.push(R_(x, base - (ph - 16) * g / 3, w, 0.5, CGRID));
  els.push(R_(x, base, w, 0.9, '#98A2B3'));
  cats.forEach((c, i) => { const gx = x + i * gw + (gw - bw * series.length) / 2; series.forEach((s, j) => { const v = s.v[i] || 0, bh = v / max * (ph - 16); els.push(R_(gx + j * bw + 1, base - bh, bw - 4, Math.max(bh, 0.8), s.c)); els.push(T_(gx + j * bw - 8, base - bh - 14, bw + 12, 12, num(v, 0), { s: 8.5, b: true, c: INK, a: 'c' })); }); els.push(T_(x + i * gw, base + 6, gw, 12, c, { s: 8.5, c: SUB, a: 'c' })); });
  return els;
}
function barChart(x, y, w, h, cats, series, o = {}) {
  const els = legend(x, y, series), lw = o.lw || 150, rowH = Math.min(o.rowMax || 34, (h - 24) / Math.max(1, cats.length)), bh = Math.min(11, (rowH - 10) / series.length), aw = w - lw - 46, max = Math.max(1, ...series.flatMap(s => s.v.map(v => v || 0)));
  cats.forEach((c, i) => { const ry = y + 24 + i * rowH, top = ry + (rowH - series.length * (bh + 3)) / 2;
    els.push(T_(x, ry, lw - 10, rowH, c, { s: 9, c: INK, v: 'm' }));
    if (i) els.push(R_(x, ry, w, 0.5, CGRID));
    series.forEach((s, j) => { const v = s.v[i] || 0, bw = v / max * aw, yy = top + j * (bh + 3); els.push(R_(x + lw, yy, aw, bh, SOFT)); els.push(R_(x + lw, yy, Math.max(bw, 0.8), bh, s.c)); els.push(T_(x + lw + aw + 6, yy - 1, 40, bh + 2, s.fmt ? s.fmt(v) : num(v, 0), { s: 8.5, b: true, c: INK, v: 'm' })); }); });
  return els;
}
function tableEls(x, y, w, head, rows, cw, o = {}) {
  const els = [], rh = o.rh || 22, s = o.s || 9.5; let cx = x; const ws = cw.map(p => p * w);
  head.forEach((h, i) => { els.push(T_(cx + 6, y, ws[i] - 10, rh, String(h).toUpperCase(), { s: s - 1.5, b: true, c: MUT, v: 'm', a: i ? 'r' : 'l' })); cx += ws[i]; });
  els.push(R_(x, y + rh - 1, w, 1.2, NAVY));
  rows.forEach((r, ri) => { const yy = y + rh * (ri + 1); cx = x; r.forEach((v, i) => { const t = String(v), hot = t === 'Prioritaire'; els.push(T_(cx + 6, yy, ws[i] - 10, rh, t, { s, c: hot ? '#B42318' : INK, v: 'm', a: i ? 'r' : 'l', b: (o.boldFirst && !i) || hot || !i })); cx += ws[i]; }); els.push(R_(x, yy + rh - 0.5, w, 0.5, LINE)); });
  if (!rows.length) els.push(T_(x + 6, y + rh + 8, w - 12, 16, o.empty || NA, { s: 9.5, c: MUT }));
  return els;
}
function cxBuildLegacy(M, st) {
  const A = cxAuto(M), ov = st.ov, out = [];
  const get = (id, k, def) => ov[id] && ov[id][k] != null ? ov[id][k] : def;
  const { cur, pv, snap, r } = M; let n = 0;
  CX_SLIDES.forEach(d => {
    if (get(d.id, 'on', true) === false) return; n++;
    const title = get(d.id, 'title', d.title), com = get(d.id, 'comment', A[d.id]), chart = get(d.id, 'chart', d.chart);
    let els = [];
    if (d.id === 's1') {
      els = [R_(0, 0, 960, 540, '#FFFFFF'), R_(612, 0, 348, 540, NAVY), R_(690, 96, 190, 190, '#174C9A'), R_(752, 158, 168, 168, BLUE), R_(690, 360, 64, 64, YEL), R_(770, 360, 150, 1, '#3D5A80'), R_(770, 380, 110, 1, '#3D5A80'), R_(770, 400, 130, 1, '#3D5A80'),
        T_(60, 54, 520, 12, 'EUNOMIA HR  ·  DIRECTION DES RESSOURCES HUMAINES', { s: 8.5, b: true, c: BLUE }),
        T_(60, 150, 160, 12, 'COMITÉ EXÉCUTIF', { s: 9, b: true, c: MUT }), R_(60, 170, 44, 3, YEL),
        T_(60, 186, 520, 96, title, { s: 34, b: true, c: NAVY, lh: 1.08 }),
        T_(60, 286, 520, 48, com, { s: 15, c: SUB, lh: 1.25 }),
        R_(60, 372, 520, 0.6, LINE),
        T_(60, 384, 160, 12, 'PÉRIMÈTRE', { s: 7.5, b: true, c: MUT }), T_(60, 398, 250, 30, M.scope, { s: 10.5, b: true, c: INK }),
        T_(320, 384, 120, 12, 'ÉDITION', { s: 7.5, b: true, c: MUT }), T_(320, 398, 120, 30, frL(TODAY()), { s: 10.5, b: true, c: INK }),
        T_(450, 384, 140, 12, 'PRÉPARÉ PAR', { s: 7.5, b: true, c: MUT }), T_(450, 398, 140, 30, nm(me()), { s: 10.5, b: true, c: INK }),
        T_(60, 500, 520, 12, 'Document confidentiel · indicateurs agrégés, aucune donnée nominative de candidat', { s: 8, c: MUT }),
        T_(640, 500, 280, 12, 'Bilan recrutement · ' + M.r.label, { s: 8, c: '#BFD3EE', a: 'r' })];
    }
    if (d.id === 's2') {
      els = frame(M, d.sec, title, n);
      const tiles = [['Postes ouverts à date', String(snap.openPostes), { t: snap.open.length + ' offre(s) ouverte(s) · indicateur instantané', c: MUT }], ['Recrutements finalisés', String(cur.hires.length), deltaTxt(cur.hires.length, pv.hires, '')], ['Candidatures reçues', String(cur.apps.length), deltaTxt(cur.apps.length, pv.apps, '')], ['Time to Hire moyen', fmtD(cur.tth, ' j'), deltaTxt(cur.tth, pv.tth, ' j', true)], ['Time to Fill moyen', fmtD(cur.ttf, ' j'), deltaTxt(cur.ttf, pv.ttf, ' j', true)], ['Recrutements en attente', String(snap.pending), { t: 'candidats au stade « Offre » à date', c: MUT }]];
      tiles.forEach((t, i) => { els = els.concat(tile(40 + (i % 3) * 296, 98 + Math.floor(i / 3) * 112, 284, 100, t[0], t[1], t[2])); });
      els = els.concat(commentBox(40, 330, 880, 164, com, 'Messages clés'));
    }
    if (d.id === 's3') {
      els = frame(M, d.sec, title, n);
      const cats = M.bk.map(b => b.l), sA = { n: 'Candidatures reçues', v: M.bk.map(b => b.apps), c: '#7A9CC6' }, sH = { n: 'Recrutements finalisés', v: M.bk.map(b => b.hires), c: NAVY };
      if (chart === 'col') els = els.concat(colChart(40, 100, 560, 230, cats, [sA, sH]));
      if (chart === 'bar') els = els.concat(barChart(40, 100, 560, 230, cats, [sA, sH], { lw: 70, rowMax: 30 }));
      if (chart === 'table') els = els.concat(tableEls(40, 100, 560, ['Période', 'Candidatures', 'Recrutements'], M.bk.map(b => [b.l, b.apps, b.hires]), [.4, .3, .3], { rh: Math.min(22, 220 / (M.bk.length + 1)) }));
      const sv = snap.bySvc.map(x => { const h = cur.hires.filter(c => (OF(c.offreId) || {}).service === x.k).length, a = cur.apps.filter(c => (OF(c.offreId) || {}).service === x.k).length; return [SVN[x.k], x.open, a, h]; }).filter(r => r[1] || r[2] || r[3]);
      els = els.concat(tableEls(40, chart === 'none' ? 100 : 350, 560, ['Département', 'Postes ouverts', 'Candidatures', 'Recrutements'], sv, [.4, .2, .2, .2], { rh: 20, s: 9, empty: 'Aucune activité sur la période' }));
      els = els.concat(commentBox(620, 100, 300, 394, com));
    }
    if (d.id === 's4') {
      els = frame(M, d.sec, title, n);
      [['Time to Hire', fmtD(cur.tth, ' j'), deltaTxt(cur.tth, pv.tth, ' j', true)], ['Time to Fill', fmtD(cur.ttf, ' j'), deltaTxt(cur.ttf, pv.ttf, ' j', true)], ['Entretiens réalisés', String(cur.ints), deltaTxt(cur.ints, pv.ints, '')], ['Taux d’acceptation des offres', cur.acc == null ? NA : num(cur.acc, 0) + ' %', cur.acc == null || pv.acc == null ? { t: 'Comparaison non disponible', c: MUT } : deltaTxt(cur.acc, pv.acc, ' pts')]].forEach((t, i) => { els = els.concat(tile(40 + i * 222, 96, 210, 90, t[0], t[1], t[2])); });
      const f = cur.funnel;
      if (chart === 'bar') els = els.concat(barChart(40, 206, 430, 288, f.map(x => x.s), [{ n: 'Candidats ayant atteint l’étape (candidatures de la période)', v: f.map(x => x.n), c: BLUE }], { lw: 140, rowMax: 38 }));
      if (chart === 'col') els = els.concat(colChart(40, 206, 430, 288, f.map(x => x.s.replace('Nouvelle candidature', 'Candidature').replace('Entretien ', 'Ent. ').replace('Préqualification', 'Préqualif.')), [{ n: 'Candidats ayant atteint l’étape', v: f.map(x => x.n), c: BLUE }]));
      if (chart === 'table') els = els.concat(tableEls(40, 206, 430, ['Étape', 'Candidats', 'Passage'], f.map((x, i) => [x.s, x.n, i && f[i - 1].n ? num(x.n / f[i - 1].n * 100, 0) + ' %' : '—']), [.5, .25, .25]));
      const rr = Object.entries(cur.recr).map(([k, v]) => [k === '0' ? 'Non affecté' : nm(C(+k)), v.n, num(avg(v.d), 0) + ' j']).sort((a, b) => b[1] - a[1]).slice(0, 5);
      els = els.concat(T_(490, 206, 430, 14, 'Recrutements par recruteur', { s: 10.5, b: true, c: NAVY }), ...tableEls(490, 224, 430, ['Recruteur', 'Recrutements', 'Time to Hire'], rr, [.5, .25, .25], { rh: 20, empty: 'Aucun recrutement finalisé sur la période' }));
      els = els.concat(commentBox(490, 360, 430, 134, com));
    }
    if (d.id === 's5') {
      els = frame(M, d.sec, title, n);
      const se = Object.entries(cur.src).sort((a, b) => b[1].n - a[1].n);
      const cats = se.map(x => x[0]), sN = { n: 'Candidatures', v: se.map(x => x[1].n), c: '#7A9CC6' }, sI = { n: 'Arrivées en entretien RH', v: se.map(x => x[1].int), c: BLUE }, sH = { n: 'Recrutés', v: se.map(x => x[1].h), c: NAVY };
      if (chart === 'bar') els = els.concat(barChart(40, 100, 500, 394, cats, [sN, sI, sH], { lw: 150, rowMax: 56 }));
      if (chart === 'col') els = els.concat(colChart(40, 100, 500, 394, cats.map(c => c.replace('Candidature spontanée', 'Spontanée').replace('Mobilité interne', 'Mobilité int.')), [sN, sI, sH]));
      if (chart === 'table' || chart === 'none') els = els.concat(tableEls(40, 100, 500, ['Canal', 'Candidatures', 'Entretien RH', 'Recrutés'], se.map(([k, v]) => [k, v.n, v.int, v.h]), [.4, .2, .2, .2], { empty: 'Aucune candidature sur la période' }));
      els = els.concat(tableEls(560, 100, 360, ['Canal', 'Part', 'Taux entretien'], se.map(([k, v]) => [k, num(v.n / cur.apps.length * 100, 0) + ' %', num(v.int / v.n * 100, 0) + ' %']), [.5, .22, .28], { rh: 21, s: 9, empty: NA }));
      els = els.concat(commentBox(560, 100 + 21 * (se.length + 1) + 16, 360, Math.max(120, 394 - 21 * (se.length + 1) - 16), com));
    }
    if (d.id === 's6') {
      els = frame(M, d.sec, title, n);
      const pr = snap.prio.slice(0, 7).map(p => [p.o.titre, SVN[p.o.service] || p.o.service, p.o.lieu, p.age == null ? NA : p.age + ' j', p.live, p.risk ? 'Prioritaire' : 'Sous contrôle']);
      els = els.concat(T_(40, 98, 540, 14, 'Recrutements ouverts et niveau de priorité', { s: 10.5, b: true, c: NAVY }), ...tableEls(40, 116, 560, ['Poste', 'Département', 'Site', 'Ouvert depuis', 'Candidats actifs', 'Priorité'], pr, [.3, .17, .1, .14, .14, .15], { rh: 22, s: 9, empty: 'Aucune offre ouverte' }));
      const vg = [['Candidatures sans mouvement > 7 j', snap.stale], ['Entretiens sans évaluation', snap.noEval], ['Demandes de poste à approuver', snap.appr], ['Offres en attente de réponse', snap.pending]];
      vg.forEach((v, i) => { els.push(R_(620, 98 + i * 48, 300, 40, SOFT)); els.push(R_(620, 98 + i * 48, 3, 40, v[1] ? '#B42318' : '#067647')); els.push(T_(634, 98 + i * 48, 220, 40, v[0], { s: 9.5, c: INK, v: 'm' })); els.push(T_(850, 98 + i * 48, 58, 40, String(v[1]), { s: 20, b: true, c: v[1] ? '#B42318' : '#067647', a: 'r', v: 'm' })); });
      els = els.concat(commentBox(620, 296, 300, 198, com, 'Risques identifiés'));
      els.push(T_(40, 116 + 22 * (pr.length + 1) + 10, 560, 14, 'Prioritaire : ouvert depuis plus de 45 jours, moins de 3 candidats actifs ou aucun candidat en phase finale.', { s: 8.5, c: MUT }));
    }
    if (d.id === 's7') {
      els = frame(M, d.sec, title, n);
      const recs = String(com || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 7);
      recs.forEach((t, i) => { const y = 100 + i * 56; els.push(R_(40, y, 38, 38, i < 3 ? NAVY : '#E8EEF6')); els.push(T_(40, y, 38, 38, String(i + 1).padStart(2, '0'), { s: 14, b: true, c: i < 3 ? '#FFFFFF' : NAVY, a: 'c', v: 'm' })); els.push(T_(96, y, 800, 40, t, { s: 12.5, b: i < 3, c: INK, v: 'm', lh: 1.2 })); if (i < recs.length - 1) els.push(R_(96, y + 47, 824, 0.5, LINE)); if (i < 3) els.push(T_(800, y - 2, 120, 10, 'PRIORITÉ', { s: 7, b: true, c: YEL, a: 'r' })); });
      if (!recs.length) els.push(T_(40, 110, 880, 20, 'Aucune recommandation saisie.', { s: 13, c: MUT }));
      els.push(T_(40, 486, 880, 14, 'Priorités pour la prochaine période — recommandations proposées à partir des données, validées et complétées par la RH.', { s: 9, c: MUT }));
    }
    out.push({ id: d.id, title, els });
  });
  return { slides: out, A };
}
/* --------- présentation COMEX « Aurora » (moteur commun __EUN_DECK) --------- */
function cxBuildAurora(M, st) {
  const X = window.__EUN_DECK, { E, C: TC, nf, pc } = X, A = cxAuto(M), ov = st.ov;
  const get = (id, k, def) => ov[id] && ov[id][k] != null ? ov[id][k] : def;
  const { cur, pv, snap, r } = M, on = CX_SLIDES.filter(d => get(d.id, 'on', true) !== false);
  const secs = on.filter(d => d.id !== 's1').map(d => ({ key: d.id, t: d.sec, d: get(d.id, 'title', d.title) }));
  const Dk = X.Deck({ accent: '#8B5CF6', accent2: '#EC4899', module: 'Bilan recrutement · COMEX', sections: secs, keepIds: true, source: 'Source : module Recrutement Eunomia · ' + r.label + (r.ongoing ? ' (arrêté au ' + fr(r.cut) + ')' : '') + ' · ' + M.scope + ' · comparaison : ' + M.rp.label });
  const Ac = Dk.acc, A2 = Dk.acc2, P = X.PAL, lines = t => String(t || '').split('\n').map(s => s.trim()).filter(Boolean);
  const dlt = (a, b) => a == null || b == null ? null : a - b;
  const tag = id => { const sl = Dk.slides[Dk.slides.length - 1]; sl.id = id; };
  const cats = M.bk.map(b => b.l), apps = M.bk.map(b => b.apps), hires = M.bk.map(b => b.hires);
  const fl = cur.funnel, se = Object.entries(cur.src).sort((a, b) => b[1].n - a[1].n);
  on.forEach(d => {
    const title = get(d.id, 'title', d.title), com = get(d.id, 'comment', A[d.id]), chart = get(d.id, 'chart', d.chart);
    if (d.id === 's1') { Dk.cover({ title: title + ' · ' + r.label, sub: lines(com).join(' '), by: nm(me()), kpis: [{ l: 'Postes ouverts à date', v: nf(snap.openPostes), s: snap.open.length + ' offre(s) ouverte(s)' }, { l: 'Recrutements finalisés', v: nf(cur.hires.length), s: pv.hires == null ? 'pas de comparaison' : (cur.hires.length - pv.hires >= 0 ? '+' : '') + (cur.hires.length - pv.hires) + ' vs ' + M.rp.label, sc: pv.hires != null && cur.hires.length < pv.hires ? '#FDA4AF' : '#6EE7B7' }, { l: 'Time to Hire', v: cur.tth == null ? NA : nf(cur.tth, 0) + ' j', s: pv.tth == null ? '' : 'préc. ' + nf(pv.tth, 0) + ' j' }], notes: 'Bilan recrutement présenté au COMEX. ' + lines(A.s2).join(' ') }); tag('s1'); return; }
    if (d.id === 's2') Dk.slide('s2', title, M.r.label + ' comparé à ' + M.rp.label + ' · chaque carte renvoie à son analyse', els => {
      const T = [['Postes ouverts à date', nf(snap.openPostes), null, null, snap.open.length + ' offre(s) ouverte(s)', 's6', {}], ['Recrutements finalisés', nf(cur.hires.length), dlt(cur.hires.length, pv.hires), hires, 'vs préc.', 's3', {}], ['Candidatures reçues', nf(cur.apps.length), dlt(cur.apps.length, pv.apps), apps, 'vs préc.', 's5', {}], ['Time to Hire', cur.tth == null ? NA : nf(cur.tth, 0), dlt(cur.tth, pv.tth), null, 'jours, vs préc.', 's4', { inverse: true, unit: ' j' }], ['Entretiens réalisés', nf(cur.ints), dlt(cur.ints, pv.ints), null, 'vs préc.', 's4', {}], ['Taux d’acceptation', cur.acc == null ? NA : pc(cur.acc, 0), dlt(cur.acc, pv.acc), null, 'des offres émises', 's4', { d: 0, unit: ' pt' }]];
      T.forEach((t, i) => els.push(...X.kpi(36 + (i % 3) * 200, 106 + Math.floor(i / 3) * 128, 190, 118, { label: t[0], value: t[1], unit: t[0] === 'Time to Hire' && cur.tth != null ? 'jours' : '', delta: t[2], deltaOpt: t[6], vs2: t[4], spark: t[3], c: i % 2 ? A2 : Ac, link: get(t[5], 'on', true) !== false ? t[5] : null })));
      els.push(...X.insight(642, 106, 282, 246, { c: Ac, c2: A2, title: 'Messages clés', items: lines(com).slice(0, 4), per: 56 }));
      els.push(...X.card(36, 364, 888, 136, { title: 'Activité par période', sub: 'Candidatures reçues et recrutements finalisés' }), ...X.colChart(52, 404, 856, 90, { cats, series: [{ n: 'Candidatures', v: apps, c: mixC(Ac) }, { n: 'Recrutements', v: hires, c: A2 }], labels: false, maxLabels: 14 }));
    }, lines(com).join(' '));
    if (d.id === 's3') Dk.slide('s3', title, 'Volumes par période et besoins par département', els => {
      els.push(...X.card(36, 106, 560, 236, { title: 'Candidatures et recrutements par période', sub: r.label, tag: cur.hires.length + ' recrutement(s)', acc: A2 }));
      if (chart === 'col') els.push(...X.colChart(52, 146, 528, 186, { cats, series: [{ n: 'Candidatures reçues', v: apps, c: mixC(Ac) }, { n: 'Recrutements finalisés', v: hires, c: A2 }] }));
      if (chart === 'bar') els.push(...X.lineChart(52, 146, 528, 186, { cats, series: [{ n: 'Candidatures reçues', v: apps, c: Ac }, { n: 'Recrutements finalisés', v: hires, c: A2 }], dots: true }));
      if (chart === 'table') els.push(...X.table(52, 146, 528, ['Période', 'Candidatures', 'Recrutements'], M.bk.map(b => [b.l, b.apps, { t: b.hires, b: true }]), { rh: Math.min(22, 180 / (M.bk.length + 1)) }));
      const sv = snap.bySvc.map(x => { const h = cur.hires.filter(c => (OF(c.offreId) || {}).service === x.k).length, a = cur.apps.filter(c => (OF(c.offreId) || {}).service === x.k).length; return { l: SVN[x.k], o: x.open, a, h }; }).filter(v => v.o || v.a || v.h).sort((a, b) => b.o - a.o);
      const mo = Math.max(1, ...sv.map(v => v.o));
      els.push(...X.card(36, 354, 560, 146, { title: 'Besoins par département', sub: 'postes ouverts à date · candidatures et recrutements de la période' }), ...X.table(44, 394, 544, ['Département', 'Postes ouverts', 'Candidatures', 'Recrutements'], sv.slice(0, 4).map(v => [v.l, { t: v.o, bar: v.o / mo, c: Ac, c2: A2 }, v.a, { t: v.h, b: true }]), { cw: [.34, .3, .18, .18], rh: 20 }));
      els.push(...X.insight(608, 106, 316, 394, { c: Ac, c2: A2, title: 'Lecture', items: lines(com).slice(0, 6), per: 60 }));
    }, lines(com).join(' '));
    if (d.id === 's4') Dk.slide('s4', title, 'Délais, conversion d’étape en étape et contribution des recruteurs', els => {
      [['Time to Hire', cur.tth == null ? NA : nf(cur.tth, 0), 'jours', dlt(cur.tth, pv.tth), { inverse: true, unit: ' j' }], ['Time to Fill', cur.ttf == null ? NA : nf(cur.ttf, 0), 'jours', dlt(cur.ttf, pv.ttf), { inverse: true, unit: ' j' }], ['Entretiens', nf(cur.ints), '', dlt(cur.ints, pv.ints), {}]].forEach((k, i) => els.push(...X.kpi(36 + i * 152, 106, 142, 96, { label: k[0], value: k[1], unit: k[1] !== NA ? k[2] : '', delta: k[3], deltaOpt: k[4], c: Ac })));
      els.push(...X.card(492, 106, 150, 96, { title: 'Acceptation' }), ...X.progressRing(536, 128, 64, (cur.acc || 0) / 100, { c: A2, t: cur.acc == null ? '—' : pc(cur.acc, 0), s: 11 }));
      els.push(...X.card(36, 214, 606, 286, { title: 'Parcours des candidats de la période', sub: 'nombre de candidats ayant atteint chaque étape' }));
      if (chart === 'bar') els.push(...X.funnel(52, 252, 574, 240, fl.map(x => ({ l: x.s, v: x.n })), { c: Ac, c2: A2, lw: 128 }));
      if (chart === 'col') els.push(...X.colChart(52, 252, 574, 240, { cats: fl.map(x => x.s.replace('Nouvelle candidature', 'Candidature').replace('Préqualification', 'Préqualif.').replace('Entretien ', 'Ent. ')), series: [{ n: 'Candidats', v: fl.map(x => x.n), c: Ac, c2: A2 }], hl: false }));
      if (chart === 'table') els.push(...X.table(52, 252, 574, ['Étape', 'Candidats', 'Passage'], fl.map((x, i) => [x.s, x.n, { t: i && fl[i - 1].n ? pc(x.n / fl[i - 1].n * 100, 0) : '—', pill: Ac }]), { rh: 30 }));
      const rr = Object.entries(cur.recr).map(([k, v]) => [k === '0' ? 'Non affecté' : nm(C(+k)), v.n, nf(avg(v.d), 0) + ' j']).sort((a, b) => b[1] - a[1]).slice(0, 4);
      els.push(...X.card(654, 106, 270, 172, { title: 'Recrutements par recruteur' }), ...X.table(662, 138, 254, ['Recruteur', 'N', 'TTH'], rr.length ? rr : [['Aucun recrutement', '', '']], { cw: [.56, .18, .26], rh: 26, s: 7.4 }));
      els.push(...X.insight(654, 290, 270, 210, { c: Ac, c2: A2, title: 'Lecture', items: lines(com).slice(0, 4), per: 44 }));
    }, lines(com).join(' '));
    if (d.id === 's5') Dk.slide('s5', title, 'Volume, qualité et transformation par canal', els => {
      els.push(...X.card(36, 106, 330, 222, { title: 'Répartition des candidatures', sub: 'par canal' }), ...X.donut(52, 144, 128, se.slice(0, 6).map(([l, v], i) => ({ l, v: v.n, c: P[[5, 8, 0, 1, 3, 2][i]] })), { center: { v: nf(cur.apps.length), l: 'candidatures' }, lw: 166 }));
      const cats2 = se.map(x => x[0].replace('Candidature spontanée', 'Spontanée').replace('Mobilité interne', 'Mobilité int.'));
      els.push(...X.card(378, 106, 546, 222, { title: 'Du volume à l’embauche', sub: 'candidatures, arrivées en entretien RH et recrutés' }));
      if (chart === 'col' || chart === 'none') els.push(...X.colChart(394, 146, 514, 174, { cats: cats2, series: [{ n: 'Candidatures', v: se.map(x => x[1].n), c: mixC(Ac) }, { n: 'Entretien RH', v: se.map(x => x[1].int), c: Ac }, { n: 'Recrutés', v: se.map(x => x[1].h), c: A2 }] }));
      if (chart === 'bar') els.push(...X.hbar(394, 150, 514, 170, se.map(([k, v]) => ({ l: k, v: v.n })), { lw: 130, c: Ac, c2: A2, rank: true }));
      if (chart === 'table') els.push(...X.table(394, 146, 514, ['Canal', 'Candidatures', 'Entretien RH', 'Recrutés'], se.map(([k, v]) => [k, v.n, v.int, { t: v.h, b: true }]), { rh: 22 }));
      els.push(...X.card(36, 340, 520, 160, { title: 'Qualité par canal', sub: 'part des candidatures et taux d’arrivée en entretien RH' }), ...X.table(44, 372, 504, ['Canal', 'Part', 'Taux entretien', 'Recrutés'], se.slice(0, 4).map(([k, v]) => [k, pc(v.n / Math.max(1, cur.apps.length) * 100, 0), { t: pc(v.int / v.n * 100, 0), bar: v.int / v.n, c: Ac, c2: A2 }, v.h]), { cw: [.32, .14, .38, .16], rh: 24 }));
      els.push(...X.insight(568, 340, 356, 160, { c: Ac, c2: A2, title: 'Lecture', items: lines(com).slice(0, 3), per: 36 }));
    }, lines(com).join(' '));
    if (d.id === 's6') Dk.slide('s6', title, 'Recrutements ouverts classés par niveau de risque · signaux faibles à date', els => {
      const pr = snap.prio.slice(0, 7);
      els.push(...X.card(36, 106, 600, 394, { title: 'Recrutements ouverts et niveau de priorité', sub: 'Prioritaire : ouvert depuis plus de 45 jours, moins de 3 candidats actifs ou aucun candidat en phase finale' }), ...X.table(44, 144, 584, ['Poste', 'Département', 'Ouvert depuis', 'Vivier', 'Priorité'], pr.map(p => ({ hl: p.risk ? TC.NEG : null, cells: [p.o.titre, { t: SVN[p.o.service] || p.o.service, b: false }, p.age == null ? NA : p.age + ' j', { t: p.live, bar: Math.min(1, p.live / 6), c: p.live < 3 ? TC.NEG : Ac, c2: p.live < 3 ? '#FB7185' : A2 }, { t: p.risk ? 'Prioritaire' : 'Sous contrôle', pill: p.risk ? TC.NEG : TC.POS }] })), { cw: [.3, .2, .15, .2, .15], rh: Math.min(40, 340 / (pr.length + 1)) }));
      const vg = [['Candidatures sans mouvement > 7 j', snap.stale], ['Entretiens sans évaluation', snap.noEval], ['Demandes de poste à approuver', snap.appr], ['Offres en attente de réponse', snap.pending]];
      vg.forEach((v, i) => { const x = 648 + (i % 2) * 142, y = 106 + Math.floor(i / 2) * 88; els.push(...X.card(x, y, 134, 80, {}), E.ell(x + 14, y + 14, 8, 8, v[1] ? TC.NEG : TC.POS), E.text(x + 28, y + 10, 100, 24, v[0], { s: 6.8, b: true, c: TC.MUT, lh: 1.15 }), E.text(x + 14, y + 40, 110, 30, nf(v[1]), { s: 22, b: true, c: v[1] ? TC.NEG : TC.TX })); });
      els.push(...X.insight(648, 290, 276, 210, { c: Ac, c2: A2, title: 'Risques identifiés', items: lines(com).slice(0, 4), per: 46 }));
    }, lines(com).join(' '));
    if (d.id === 's7') Dk.slide('s7', title, 'Recommandations proposées à partir des données, validées et complétées par la RH', els => {
      const recs = lines(com).slice(0, 6);
      const rowsN = Math.max(1, Math.ceil(recs.length / 2)), ch = Math.min(150, (394 - (rowsN - 1) * 12) / rowsN); recs.forEach((t, i) => { const x = 36 + (i % 2) * 450, y = 106 + Math.floor(i / 2) * (ch + 12); els.push(...X.card(x, y, 438, ch, {}), E.rr(x + 16, y + 16, 40, 40, 12, null, { g: Object.assign([Ac, A2], { ang: 45 }) }), E.text(x + 16, y + 16, 40, 40, String(i + 1).padStart(2, '0'), { s: 14, b: true, c: '#FFFFFF', a: 'c', v: 'm' }), E.text(x + 70, y + 16, 352, 90, t, { s: 9.6, c: TC.TX, lh: 1.32 }), E.text(x + 16, y + 66, 44, 12, i < 2 ? 'Priorité' : i < 4 ? 'Ensuite' : 'À planifier', { s: 6.3, b: true, c: i < 2 ? TC.NEG : TC.MUT, a: 'c', cap: true })); });
      if (!recs.length) els.push(E.text(36, 120, 800, 20, 'Aucune recommandation saisie.', { s: 13, c: TC.MUT }));
    }, lines(com).join(' '));
    if (d.id !== 's1') tag(d.id);
  });
  return { slides: Dk.finish(), A, aurora: true };
}
const mixC = c => window.__EUN_DECK.mix(c, '#FFFFFF', .55);
function cxBuild(M, st) { if (window.__EUN_DECK && window.__EUN_DECK.Deck) { try { const o = cxBuildAurora(M, st); o.slides.forEach(s => { s.aurora = true; s.title = (CX_SLIDES.find(d => d.id === s.id) || {}).title; }); return o; } catch (e) { console.error('[COMEX aurora]', e); } } return cxBuildLegacy(M, st); }
/* --------- interface --------- */
VIEWS.rx_comex = function () {
  if (!isRH()) return card('', empty('Espace réservé à la RH.'));
  const st = cxState(), M = cxCompute(), { slides, A } = cxBuild(M, st), cfg = st.cfg;
  if (st.cur >= CX_SLIDES.length) st.cur = 0;
  const d = CX_SLIDES[st.cur], ov = st.ov[d.id] || {}, on = ov.on !== false;
  const lieux = [...new Set(DB().offres.map(o => o.lieu).filter(Boolean))], ctrs = [...new Set(DB().offres.map(o => o.contrat).filter(Boolean))], recs = [...new Set(DB().offres.map(o => o.recruteurId).filter(Boolean))].map(C).filter(Boolean);
  const edited = k => ov[k] != null && ov[k] !== '';
  const fullSet = CX_SLIDES.map(x => ({ x, on: (st.ov[x.id] || {}).on !== false }));
  let h = `<div class="rx-back">${XL('← Retour au tableau de bord Recrutement', 'cxBack')}</div><div class="rx-head"><div><h3>Présentation COMEX – KPI Recrutement</h3><p>Indicateurs repris du module Recrutement, agrégés et comparés à la période précédente. Modifiez titres, commentaires, graphiques et recommandations avant export.</p></div><div class="rx-acts">${X('Enregistrer le brouillon', 'cxSave', '', 'ghost')}${X('▶ Présenter', 'cxShow', '', 'ghost')}${X('Exporter PowerPoint (.pptx)', 'cxPptx')}${X('Exporter PDF', 'cxPdf', '', 'ghost')}</div></div>`;
  if (M.r.ongoing) h += `<div class="rx-info">Période en cours : données arrêtées au ${fr(M.r.cut)}. La comparaison porte sur ${M.rp.label} complet${M.rp.pt === 'y' ? 'e' : ''}.</div>`;
  if (M.prvNA) h += `<div class="rx-warn">Aucune donnée de recrutement sur ${esc(M.rp.label)} dans le SIRH : la comparaison avec la période précédente est affichée « Comparaison non disponible ».</div>`;
  if (!M.cur.apps.length && !M.cur.hires.length) h += `<div class="rx-warn">Aucune candidature ni aucun recrutement sur ${M.r.label} pour ce périmètre : les indicateurs concernés s’affichent « ${NA} ».</div>`;
  h += `<div class="rx-cx"><div class="side">${card('Période et périmètre', `<div class="rx-ed">${sel('cx.pt', cfg.pt, 'Type de période', [['m', 'Mois'], ['q', 'Trimestre'], ['s', 'Semestre'], ['y', 'Année']])}${sel('cx.pk', cfg.pk, 'Période analysée', periodOpts(cfg.pt))}${sel('cx.svc', cfg.svc, 'Département', [['*', 'Tous']].concat(Object.keys(SVN).filter(k => k !== 'DG').map(k => [k, SVN[k]])))}${sel('cx.lieu', cfg.lieu, 'Établissement', [['*', 'Tous']].concat(lieux))}${sel('cx.ctr', cfg.ctr, 'Type de contrat', [['*', 'Tous']].concat(ctrs))}${sel('cx.rec', cfg.rec, 'Périmètre RH (recruteur)', [['*', 'Tout le périmètre']].concat(recs.map(c => [String(c.id), nm(c)])))}</div><p style="font-size:12px;color:var(--mut);margin:10px 0 0">Comparaison automatique avec : <b>${esc(M.rp.label)}</b>.</p>`)}
  ${card('Diapositives', `<div class="rx-thumbs">${fullSet.map(({ x, on }, i) => { const s = slides.find(y => y.id === x.id); return `<button type="button" class="rx-th${i === st.cur ? ' on' : ''}${on ? '' : ' off'}" data-x="cxGo" data-v="${i}">${s ? svgSlide(s) : '<svg viewBox="0 0 960 540"><rect width="960" height="540" fill="#F2F4F7"/></svg>'}<span>${i + 1}. ${esc((st.ov[x.id] || {}).title || x.title)}${on ? '' : '<br><small>(exclue)</small>'}</span></button>`; }).join('')}</div>`)}</div>
  <div>${card('', `<div class="rx-stage" id="rx-cx-stage">${on ? svgSlide(slides.find(y => y.id === d.id)) : `<div style="padding:60px;text-align:center;color:var(--mut)">Diapositive exclue de l’export.</div>`}</div>
  <div class="rx-ed"><label class="rx-chk" style="flex-direction:row;font-size:13.5px;color:var(--ink)"><input type="checkbox" data-xf="cx.on"${on ? ' checked' : ''}${d.id === 's1' ? ' disabled' : ''}> <span>Inclure cette diapositive dans l’export</span></label>
  <label>Titre ${edited('title') ? `<small>(modifié · ${XL('rétablir', 'cxReset', 'title')})</small>` : ''}<input type="text" data-xf="cx.title" id="rx-cx-title" value="${esc(ov.title != null ? ov.title : d.title)}"></label>
  ${d.chart ? `<label>Graphique<select data-xf="cx.chart">${[['col', 'Histogramme (colonnes)'], ['bar', 'Barres horizontales'], ['table', 'Tableau de valeurs'], ['none', 'Masquer le graphique']].map(([k, l]) => `<option value="${k}"${(ov.chart || d.chart) === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
  <label>${d.id === 's1' ? 'Sous-titre' : d.id === 's7' ? 'Recommandations (une par ligne, 7 maximum)' : 'Commentaire (une idée par ligne)'} ${edited('comment') ? `<small>(modifié manuellement · ${XL('régénérer depuis les données', 'cxReset', 'comment')})</small>` : '<small>(généré à partir des données)</small>'}<textarea data-xf="cx.comment" id="rx-cx-comment" style="min-height:${d.id === 's7' ? 170 : 110}px">${esc(ov.comment != null ? ov.comment : A[d.id])}</textarea></label>
  ${edited('comment') ? `<p class="rx-warn" style="margin:0">Texte modifié manuellement : il n’est plus recalculé si vous changez de période ou de périmètre. Vérifiez sa cohérence avec les chiffres.</p>` : ''}
  <div class="rx-acts">${X('‹ Précédente', 'cxGo', '', 'ghost sm', String(Math.max(0, st.cur - 1)))}${X('Suivante ›', 'cxGo', '', 'ghost sm', String(Math.min(CX_SLIDES.length - 1, st.cur + 1)))}<span style="flex:1"></span>${X('Régénérer tous les commentaires', 'cxResetAll', '', 'ghost sm')}</div></div>`)}
  <p style="font-size:12px;color:var(--mut)">Confidentialité : la présentation ne contient que des agrégats (aucun nom ni coordonnée de candidat). Les noms de recruteurs n’apparaissent que dans le tableau « Recrutements par recruteur ». Le fichier PowerPoint est entièrement modifiable (textes et formes).</p></div></div>`;
  return `<div class="rx-sec">${h}</div>`;
};
function cxPreview() { // rafraîchit l'aperçu sans redessiner les champs (préserve la saisie)
  const st = cxState(), M = cxCompute(), { slides } = cxBuild(M, st), d = CX_SLIDES[st.cur], s = slides.find(y => y.id === d.id), stg = document.getElementById('rx-cx-stage');
  if (stg && s) stg.innerHTML = svgSlide(s);
  const ths = document.querySelectorAll('.rx-th'); ths.forEach((b, i) => { const x = CX_SLIDES[i], sl = slides.find(y => y.id === x.id); if (sl && b.firstElementChild) b.firstElementChild.outerHTML = svgSlide(sl); const sp = b.querySelector('span'); if (sp) sp.innerHTML = `${i + 1}. ${esc((st.ov[x.id] || {}).title || x.title)}${(st.ov[x.id] || {}).on === false ? '<br><small>(exclue)</small>' : ''}`; });
}
let cxT = null;
function comexField(k, v, el, type) {
  const st = cxState(), d = CX_SLIDES[st.cur];
  if (['pt', 'pk', 'svc', 'lieu', 'ctr', 'rec'].includes(k)) { st.cfg[k] = v; if (k === 'pt') st.cfg.pk = periodOpts(v)[0][0]; paint(); return; }
  st.ov[d.id] = st.ov[d.id] || {};
  if (k === 'on') { st.ov[d.id].on = !!v; paint(); return; }
  if (k === 'chart') { st.ov[d.id].chart = v; paint(); return; }
  if (k === 'title' || k === 'comment') { st.ov[d.id][k] = v; clearTimeout(cxT); cxT = setTimeout(cxPreview, 150); }
}
RXA.comexOpen = () => { RX.comex = null; goTab('rx_comex'); window.scrollTo(0, 0); };
RXA.cxBack = () => { S().f.rt = 'rs'; E().render(); };
RXA.cxGo = (_, v) => { const st = cxState(); st.cur = Math.max(0, Math.min(CX_SLIDES.length - 1, +v)); paint(); };
RXA.cxReset = (k) => { const st = cxState(), d = CX_SLIDES[st.cur]; if (st.ov[d.id]) delete st.ov[d.id][k]; paint(); };
RXA.cxResetAll = () => { const st = cxState(); Object.values(st.ov).forEach(o => { delete o.comment; }); paint(); toast('Commentaires recalculés à partir des données.'); };
RXA.cxSave = () => { const st = cxState(); rx().comex[me().id] = { cfg: st.cfg, ov: st.ov }; persist(); toast('Brouillon de présentation enregistré.'); };
function cxFile(ext) { const st = cxState(), M = cxCompute(); return 'COMEX-KPI-recrutement-' + slug(M.r.label) + (st.cfg.svc !== '*' ? '-' + st.cfg.svc.toLowerCase() : '') + '.' + ext; }
RXA.cxPptx = () => { const st = cxState(), M = cxCompute(), { slides } = cxBuild(M, st); if (!slides.length) return toast('Aucune diapositive à exporter.', 'w'); rx().comex[me().id] = { cfg: st.cfg, ov: st.ov }; persist(); audit('Présentation COMEX exportée (PowerPoint) : ' + M.r.label); downloadBlob(cxFile('pptx'), slides[0] && slides[0].aurora ? window.__EUN_DECK.pptx(slides, { title: 'Bilan recrutement — ' + M.r.label, author: nm(me()), accent: '#8B5CF6', accent2: '#EC4899' }) : pptxSlides(slides, { title: 'Bilan recrutement — ' + M.r.label, author: nm(me()) })); };
RXA.cxPdf = () => { const st = cxState(), M = cxCompute(), { slides } = cxBuild(M, st); if (!slides.length) return toast('Aucune diapositive à exporter.', 'w'); rx().comex[me().id] = { cfg: st.cfg, ov: st.ov }; persist(); audit('Présentation COMEX exportée (PDF) : ' + M.r.label); downloadBlob(cxFile('pdf'), slides[0] && slides[0].aurora ? window.__EUN_DECK.pdf(slides) : pdfSlides(slides)); };
RXA.cxShow = () => { const st = cxState(), M = cxCompute(), { slides } = cxBuild(M, st); if (!slides.length || !window.__EUN_DECK || !window.__EUN_DECK.preview) return; window.__EUN_DECK.preview(slides, { title: 'Bilan recrutement — ' + M.r.label, accent: '#8B5CF6', accent2: '#EC4899', onExport: f => (f === 'pdf' ? RXA.cxPdf : RXA.cxPptx)() }); };
/* ---------------- démarrage ---------------- */
let lastUid = null;
function boot() {
  if (!window.__EUN) return false;
  window.addEventListener('eun:render', () => {
    const u = S() && S().uid; if (u !== lastUid) { lastUid = u; RX.synId = null; RX.draft = null; RX.evtId = null; RX.docId = null; RX.comex = null; RX.modal = null; }
    onRender();
  });
  onRender();
  return true;
}
if (!boot()) { let n = 0; const t = setInterval(() => { if (boot() || ++n > 100) clearInterval(t); }, 100); }
window.__RX_API = { rx, cxCompute, cxBuild, pptxSlides, pdfSlides, docxFrom, pdfFromDoc, riskTerms, buildTrame, version: '1.0' };
})();

/* =====================================================================
   Eunomia HR · Environnements (Production / Test / Projet / Formation)
   - Responsable SIRH / Directeur·rice SIRH : accès aux quatre
     environnements et gestion des accès Formation.
   - RH (service RH ou profil RH_ADMIN) : uniquement l'environnement
     Formation, et seulement pendant une formation qui leur a été assignée.
   - Tous les autres profils : aucun bouton, Production uniquement.
   ===================================================================== */
(function () {
'use strict';
if (window.__ENV_LOADED) return; window.__ENV_LOADED = true;

/* ---------------- langue ---------------- */
const LG = () => { const l = (document.documentElement.lang || 'fr').slice(0, 2); return ['fr', 'en', 'de'].includes(l) ? l : 'fr'; };
const L3 = (fr, en, de) => ({ fr, en, de })[LG()];
const LOC = () => ({ fr: 'fr-FR', en: 'en-GB', de: 'de-DE' })[LG()];

/* ---------------- environnements ---------------- */
const ENVS = [
  { k: 'PROD', c: '#067647', n: ['Production', 'Production', 'Produktion'], d: ['Données réelles de l’entreprise', 'Live company data', 'Echte Unternehmensdaten'] },
  { k: 'TEST', c: '#DC6803', n: ['Test', 'Test', 'Test'], d: ['Recette et validation du paramétrage', 'Acceptance testing and configuration checks', 'Abnahme und Prüfung der Konfiguration'] },
  { k: 'PROJET', c: '#6941C6', n: ['Projet', 'Project', 'Projekt'], d: ['Construction et paramétrage en cours', 'Build and configuration in progress', 'Aufbau und Konfiguration laufen'] },
  { k: 'TRAIN', c: '#1F63C6', n: ['Formation (Train)', 'Training', 'Schulung'], d: ['Bac à sable pour former les utilisateurs', 'Sandbox to train users', 'Sandbox für Anwenderschulungen'] }
];
const nameOf = e => e.n[['fr', 'en', 'de'].indexOf(LG())];
const descOf = e => e.d[['fr', 'en', 'de'].indexOf(LG())];
const ENV = k => ENVS.find(x => x.k === k) || ENVS[0];
const FORMATIONS = ['Prise en main d’Eunomia', 'Dossier collaborateur (Core HR)', 'Recrutement (ATS)', 'Congés et absences', 'Gestion des temps (GTA)', 'Onboarding', 'Tableaux de bord et reporting', 'Paramétrage avancé'];

/* ---------------- accès à l'application ---------------- */
const E = () => window.__EUN;
const DB = () => E().DB;
const user = () => { try { return E().S.user || null; } catch (e) { return null; } };
const collabs = () => { try { return DB().collabs || []; } catch (e) { return []; } };
const C = id => collabs().find(c => c.id == id);
const nm = c => c ? (c.prenom || '') + ' ' + (c.nom || '') : '—';
const poste = c => String((c && (c.intitule_poste || c.poste || c.fonction || c.titre)) || '');
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const actif = c => !c.statut || norm(c.statut) === 'actif';
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const p2 = n => String(n).padStart(2, '0');
const TODAY = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const fmt = s => s ? new Date(s + 'T12:00:00').toLocaleDateString(LOC()) : '—';
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: nm(user()), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };

/* Pilote SIRH : intitulé de poste « Responsable SIRH », « Directeur/Directrice SIRH »
   (ou équivalents anglais / allemands). */
const PILOT_RX = /(responsable|directeur|directrice|director|head|leiter|leiterin)\b.*\b(sirh|hris)\b|\b(sirh|hris)\b.*\b(responsable|directeur|directrice|director|manager|lead|leiter|leiterin)\b/;
const isPilotCollab = c => !!c && actif(c) && PILOT_RX.test(norm(poste(c)));
const pilotsInBase = () => collabs().filter(isPilotCollab);
/* Seuls les Responsables / Directeurs SIRH actifs pilotent les environnements :
   aucun autre profil, même RH administrateur, n'y a accès par défaut. */
const isPilot = () => { const u = user(); if (!u) return false; const f = C(u.id) || u; return f.profil_acces === 'RH_ADMIN' || u.profil_acces === 'RH_ADMIN' || isPilotCollab(f); };
const isRHuser = c => !!c && c.code_service === 'RH';
const acl = () => { const d = DB(); d.envAcl = d.envAcl || { train: [] }; d.envAcl.train = d.envAcl.train || []; return d.envAcl; };
const activeTraining = id => { const t = TODAY(); try { return acl().train.filter(a => a.collabId == id && !a.revoked && a.du <= t && a.au >= t).sort((a, b) => a.au < b.au ? 1 : -1)[0] || null; } catch (e) { return null; } };
const allowedEnvs = () => {
  const u = user(); if (!u) return [];
  if (isPilot()) return ENVS.map(e => e.k);
  const fiche = C(u.id) || u;
  if (isRHuser(fiche) && activeTraining(u.id)) return ['PROD', 'TRAIN'];
  return [];
};

/* ---------------- environnement courant (par utilisateur) ---------------- */
const key = () => { const u = user(); return 'eun_env_' + (u ? u.id : 'x'); };
const MEM = (window.__EUN_ENV_MEM = window.__EUN_ENV_MEM || {});
const getEnv = () => {
  let v = MEM[key()]; if (!v) { try { v = localStorage.getItem(key()); } catch (e) {} }
  return allowedEnvs().includes(v) ? ENV(v) : ENVS[0];
};
const setEnv = k => { MEM[key()] = k; try { localStorage.setItem(key(), k); } catch (e) {} };

/* ---------------- styles ---------------- */
const css = `#eun-env{position:fixed;left:max(18px,env(safe-area-inset-left,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:59;font-family:'IBM Plex Sans',system-ui,sans-serif}
#eun-env .ev-btn{display:flex;align-items:center;gap:9px;padding:8px 14px 8px 10px;border-radius:999px;border:1px solid #D8E3F0;background:#fff;color:#102A43;font:600 13px inherit;font-family:inherit;cursor:pointer;box-shadow:0 8px 24px rgba(15,42,76,.18)}
#eun-env .ev-btn:hover{box-shadow:0 10px 28px rgba(15,42,76,.24)}
#eun-env .ev-btn:focus-visible{outline:3px solid #FFC72C;outline-offset:3px}
#eun-env .ev-dot{width:10px;height:10px;border-radius:50%;flex:none}
#eun-env .ev-btn small{font-weight:500;color:#52667F;font-size:11.5px}
#eun-env .ev-menu{position:absolute;left:0;bottom:calc(100% + 8px);width:300px;background:#fff;border:1px solid #D8E3F0;border-radius:14px;box-shadow:0 20px 50px rgba(15,42,76,.25);padding:6px;animation:evIn .15s ease-out}
#eun-env .ev-menu[hidden]{display:none}
#eun-env .ev-h{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px 6px;font-size:11.5px;font-weight:700;color:#52667F;text-transform:uppercase;letter-spacing:.04em}
#eun-env .ev-h span{font-size:10.5px;background:#EEF4FF;color:#1F63C6;padding:2px 7px;border-radius:999px;text-transform:none;letter-spacing:0;white-space:nowrap}
#eun-env .ev-opt{display:flex;align-items:flex-start;gap:10px;width:100%;padding:9px 10px;border:0;border-radius:10px;background:transparent;text-align:left;cursor:pointer;font-family:inherit;color:#102A43}
#eun-env .ev-opt:hover,#eun-env .ev-opt:focus-visible{background:#F3F7FC;outline:none}
#eun-env .ev-opt .ev-dot{margin-top:4px}
#eun-env .ev-opt b{display:block;font-size:13.5px}
#eun-env .ev-opt em{display:block;font-style:normal;font-size:12px;color:#52667F;margin-top:1px}
#eun-env .ev-opt.on{background:#F3F7FC}
#eun-env .ev-opt.on::after{content:'✓';margin-left:auto;font-weight:700;color:#1F63C6}
#eun-env .ev-info{margin:4px 6px 6px;padding:8px 10px;border-radius:10px;background:#EEF4FF;color:#174C9A;font-size:12px;line-height:1.35}
#eun-env .ev-sep{height:1px;background:#E4EBF5;margin:4px 6px}
#eun-env .ev-adm{width:100%;padding:9px 10px;border:0;border-radius:10px;background:transparent;text-align:left;cursor:pointer;font:600 13px inherit;font-family:inherit;color:#1F63C6}
#eun-env .ev-adm:hover,#eun-env .ev-adm:focus-visible{background:#F3F7FC;outline:none}
#eun-env-bar{position:fixed;top:0;left:0;right:0;height:5px;z-index:70;pointer-events:none}
#eun-env-bar[hidden]{display:none}
#eun-acc{position:fixed;inset:0;z-index:80;background:rgba(16,42,67,.45);display:grid;place-items:center;padding:20px;font-family:'IBM Plex Sans',system-ui,sans-serif}
#eun-acc .ac-box{width:min(860px,100%);max-height:calc(100vh - 40px);overflow:auto;background:#fff;border-radius:16px;box-shadow:0 30px 70px rgba(15,42,76,.35);color:#102A43}
#eun-acc .ac-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:18px 20px 12px;border-bottom:1px solid #E4EBF5;position:sticky;top:0;background:#fff}
#eun-acc .ac-hd h2{margin:0 0 4px;font-size:17px}
#eun-acc .ac-hd p{margin:0;font-size:12.5px;color:#52667F;max-width:620px}
#eun-acc .ac-x{border:0;background:#F3F7FC;border-radius:9px;width:32px;height:32px;cursor:pointer;font-size:18px;color:#52667F}
#eun-acc .ac-bd{padding:16px 20px 20px}
#eun-acc h3{font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#52667F;margin:4px 0 10px}
#eun-acc .ac-form{display:grid;grid-template-columns:1.3fr 1.3fr .8fr .8fr auto;gap:10px;align-items:end;margin-bottom:20px}
#eun-acc label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:#52667F}
#eun-acc input,#eun-acc select{font:13px inherit;font-family:inherit;padding:7px 9px;border:1px solid #D0D5DD;border-radius:8px;color:#102A43;background:#fff;min-width:0}
#eun-acc .ac-go{padding:8px 14px;border:0;border-radius:8px;background:#1F63C6;color:#fff;font:600 13px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}
#eun-acc .ac-go:hover{background:#174C9A}
#eun-acc table{width:100%;border-collapse:collapse;font-size:13px}
#eun-acc th{text-align:left;font-size:11.5px;color:#52667F;font-weight:600;padding:7px 8px;border-bottom:1px solid #E4EBF5}
#eun-acc td{padding:8px;border-bottom:1px solid #F0F3F8;vertical-align:middle}
#eun-acc td small{display:block;color:#52667F;font-size:11.5px}
#eun-acc .st{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:600}
#eun-acc .st.on{background:#ECFDF3;color:#067647}#eun-acc .st.up{background:#EEF4FF;color:#1F63C6}#eun-acc .st.off{background:#F2F4F7;color:#667085}
#eun-acc .ac-rv{border:1px solid #F0C8C4;background:#fff;color:#B42318;border-radius:8px;padding:4px 10px;font:600 12px inherit;font-family:inherit;cursor:pointer}
#eun-acc .ac-empty{padding:14px;text-align:center;color:#667085;font-size:13px;background:#F9FAFB;border-radius:10px}
#eun-acc .ac-note{font-size:12px;color:#52667F;margin:14px 0 0}
@media(max-width:760px){#eun-acc .ac-form{grid-template-columns:1fr 1fr}}
@keyframes evIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media print{#eun-env,#eun-env-bar,#eun-acc{display:none!important}}`;
function ensureCss() { if (document.getElementById('eun-env-css')) return; const s = document.createElement('style'); s.id = 'eun-env-css'; s.textContent = css; document.head.appendChild(s); }
function removeAll() { ['eun-env', 'eun-env-bar', 'eun-acc'].forEach(id => { const n = document.getElementById(id); if (n) n.remove(); }); }

/* ---------------- sélecteur natif de la barre du haut ----------------
   L'application affiche son propre bouton « ● Production » et son menu
   « Environnement ». On applique ici les droits :
   - pilote SIRH : les quatre environnements + gestion des accès Formation ;
   - RH avec formation assignée en cours : Production et Formation ;
   - tous les autres (collaborateurs, managers, candidats…) : bouton supprimé. */
const NAMES = { PROD: /^(production|produktion)$/, TEST: /^test$/, PROJET: /^(projet|project|projekt)$/, TRAIN: /^(formation|training|schulung|train)$/ };
const keyOfName = t => { const n = norm(String(t || '').trim()); return Object.keys(NAMES).find(k => NAMES[k].test(n)) || null; };
const OURS = '#eun-env,#eun-oc,#eun-dk,#eun-acc,#eun-oc-modal,#eun-dk-m';
const candidateMode = () => { try { const s = E().S; return !!(s.cmode || s.candidat || s.role === 'CANDIDAT' || s.vue === 'candidat'); } catch (e) { return false; } };
const effAllowed = () => candidateMode() ? [] : allowedEnvs();
function nativePills() {
  return [...document.querySelectorAll('button,[role="button"]')].filter(b => {
    if (b.hasAttribute('data-eun-envpill')) return true;
    if (b.closest(OURS) || b.closest('[data-eun-envmenu]') || b.closest('nav,aside')) return false;
    if (!keyOfName(b.textContent)) return false;
    const r = b.getBoundingClientRect(); return r.height > 0 && r.top < 120; // barre du haut uniquement
  });
}
function nativeMenus() {
  const out = new Set();
  const pill = document.querySelector('[data-eun-envpill]');
  const roots = [];
  if (pill) { let r = pill; for (let i = 0; i < 4 && r.parentElement && r.parentElement !== document.body; i++) r = r.parentElement; roots.push(r); }
  document.querySelectorAll('body>[role="menu"],body>[role="dialog"],body>[class*="pop"],body>[class*="menu"]').forEach(x => roots.push(x));
  roots.forEach(root => root.querySelectorAll('*').forEach(el => {
    if (el.closest(OURS) || el.children.length) return;
    const t = norm(el.textContent.trim());
    if (t === 'environnement' || t === 'environment' || t === 'umgebung') { let m = el.parentElement; for (let i = 0; i < 4 && m; i++) { if (m.querySelectorAll('button,[role="menuitem"],[role="option"],li,a').length >= 2) break; m = m.parentElement; } if (m && !m.closest(OURS)) out.add(m); }
  }));
  return [...out];
}
function optKey(o) { if (keyOfName(o.textContent)) return keyOfName(o.textContent); for (const el of o.querySelectorAll('*')) { const k = keyOfName(el.textContent); if (k) return k; } return null; }
const hideEl = (el, on) => { if (on) { if (el.getAttribute('data-eun-hid') !== '1') { el.setAttribute('data-eun-hid', '1'); el.setAttribute('data-eun-hid-prev', el.style.display || ''); } if (el.style.display !== 'none') el.style.display = 'none'; } else if (el.getAttribute('data-eun-hid') === '1') { el.style.display = el.getAttribute('data-eun-hid-prev') || ''; el.removeAttribute('data-eun-hid'); el.removeAttribute('data-eun-hid-prev'); } };
let governing = false;
function govern() {
  if (governing) return; governing = true;
  try {
    const allowed = effAllowed(), pilot = !candidateMode() && isPilot();
    nativePills().forEach(b => { b.setAttribute('data-eun-envpill', '1'); if (b.closest('[data-eun-envmenu]')) return; hideEl(b, !allowed.length); });
    nativeMenus().forEach(m => {
      m.setAttribute('data-eun-envmenu', '1');
      hideEl(m, !allowed.length); if (!allowed.length) return;
      [...m.querySelectorAll('button,[role="menuitem"],[role="option"],li,a')].forEach(o => { if (o.hasAttribute('data-acc')) return; const k = optKey(o); if (!k) return; hideEl(o, !allowed.includes(k)); });
      const tr = !pilot && user() ? activeTraining(user().id) : null;
      let info = m.querySelector('[data-eun-envinfo]');
      if (tr) { if (!info) { info = document.createElement('div'); info.setAttribute('data-eun-envinfo', '1'); info.style.cssText = 'margin:6px 8px;padding:8px 10px;border-radius:10px;background:#EEF4FF;color:#174C9A;font-size:12px;line-height:1.35'; m.appendChild(info); } info.innerHTML = esc(L3('Formation assignée : ', 'Assigned training: ', 'Zugewiesene Schulung: ')) + '<b>' + esc(tr.formation) + '</b><br>' + esc(L3('Accès jusqu’au ', 'Access until ', 'Zugang bis ')) + fmt(tr.au); } else if (info) info.remove();
      let adm = m.querySelector('[data-acc="open"]');
      if (pilot && !adm) { adm = document.createElement('button'); adm.type = 'button'; adm.setAttribute('data-acc', 'open'); adm.style.cssText = 'display:block;width:calc(100% - 12px);margin:6px;padding:9px 10px;border:0;border-top:1px solid #E4EBF5;background:transparent;text-align:left;cursor:pointer;font:600 13px inherit;font-family:inherit;color:#1F63C6'; adm.textContent = '⚙ ' + L3('Gérer les accès Formation des RH', 'Manage HR training access', 'Schulungszugänge der HR verwalten'); m.appendChild(adm); }
      else if (!pilot && adm) adm.remove();
    });
    applyTint();
  } catch (e) { console.error('[ENV]', e); }
  governing = false;
}

/* ---------------- couleur de fond selon l'environnement actif ----------------
   Production : visuel inchangé · Test : orange clair · Formation : vert clair · Projet : violet clair */
const TINT = { TEST: '#FDEBD3', TRAIN: '#E2F4E8', PROJET: '#EEE6FB' };
const TINT_CSS = Object.entries(TINT).map(([k, c]) => { const h = `html[data-eun-env="${k}"]`; return `${h} body,${h} main,${h} #eun-oc,${h} #eun-oc .oc-page,${h} #eun-oc .oc-mgw,${h} #eun-dk,${h} #eun-dk .dk-body{background-color:${c}!important}${h} #eun-oc .oc-canvas{background-color:${c}!important}`; }).join('\n');
function currentEnvKey() {
  const p = [...document.querySelectorAll('[data-eun-envpill]')].find(b => !b.closest('[data-eun-envmenu]'));
  if (!p) { try { return localStorage.getItem('eun_env_key') || 'PROD'; } catch (e) { return 'PROD'; } }
  return keyOfName(p.textContent) || 'PROD';
}
function applyTint() {
  if (!document.getElementById('eun-env-tint')) { const s = document.createElement('style'); s.id = 'eun-env-tint'; s.textContent = TINT_CSS; document.head.appendChild(s); }
  const k = currentEnvKey(), h = document.documentElement;
  try { if (localStorage.getItem('eun_env_key') !== k) localStorage.setItem('eun_env_key', k); if (localStorage.getItem('eun_tint_css') !== TINT_CSS) localStorage.setItem('eun_tint_css', TINT_CSS); } catch (e) {}
  if (k === 'PROD') { if (h.hasAttribute('data-eun-env')) h.removeAttribute('data-eun-env'); }
  else if (h.getAttribute('data-eun-env') !== k) h.setAttribute('data-eun-env', k);
}
let gT = 0, gLast = 0; const schedule = () => { if (gT) return; const wait = Math.max(0, 120 - (Date.now() - gLast)); gT = setTimeout(() => { gT = 0; gLast = Date.now(); govern(); }, wait); };
function paint() { // compatibilité : l'ancien bouton flottant est retiré, on gouverne le sélecteur natif
  ['eun-env', 'eun-env-bar'].forEach(id => { const n = document.getElementById(id); if (n) n.remove(); });
  const acc = document.getElementById('eun-acc'); if (acc && !isPilot()) acc.remove();
  govern();
}
/* ---------------- gestion des accès Formation (pilote SIRH) ---------------- */
let accState = { collab: '', formation: FORMATIONS[0], du: '', au: '' };
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
function rhCandidates() { return collabs().filter(c => actif(c) && isRHuser(c) && c.profil_acces !== 'RH_ADMIN' && !isPilotCollab(c)).sort((a, b) => nm(a).localeCompare(nm(b))); }
function openAcc() {
  if (!isPilot()) return;
  ensureCss();
  if (!accState.du) { accState.du = TODAY(); accState.au = addDays(TODAY(), 7); }
  let o = document.getElementById('eun-acc');
  if (!o) { o = document.createElement('div'); o.id = 'eun-acc'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); document.body.appendChild(o); }
  const t = TODAY(), rh = rhCandidates();
  const list = acl().train.slice().sort((a, b) => a.au < b.au ? 1 : -1);
  const status = a => a.revoked ? ['off', L3('Retiré', 'Revoked', 'Entzogen')] : a.au < t ? ['off', L3('Terminé', 'Ended', 'Beendet')] : a.du > t ? ['up', L3('À venir', 'Upcoming', 'Geplant')] : ['on', L3('Actif', 'Active', 'Aktiv')];
  const pilots = collabs().filter(c => actif(c) && (c.profil_acces === 'RH_ADMIN' || isPilotCollab(c)));
  o.innerHTML = `<div class="ac-box"><div class="ac-hd"><div><h2>${esc(L3('Accès à l’environnement Formation', 'Training environment access', 'Zugang zur Schulungsumgebung'))}</h2><p>${esc(L3('Les RH n’ont accès qu’à l’environnement Formation, et seulement pendant la formation que vous leur assignez. À la date de fin, l’accès se ferme automatiquement et le bouton disparaît de leur écran.', 'HR users can only access the Training environment, and only during the training you assign. On the end date, access closes automatically and the button disappears.', 'HR-Mitarbeitende haben nur Zugang zur Schulungsumgebung und nur während der zugewiesenen Schulung. Am Enddatum endet der Zugang automatisch.'))}</p></div><button type="button" class="ac-x" data-acc="close" aria-label="${esc(L3('Fermer', 'Close', 'Schließen'))}">×</button></div>
  <div class="ac-bd">
    <h3>${esc(L3('Assigner une formation', 'Assign a training', 'Schulung zuweisen'))}</h3>
    <div class="ac-form">
      <label>${esc(L3('Collaborateur RH', 'HR employee', 'HR-Mitarbeitende/r'))}<select data-af="collab"><option value="">${esc(L3('Choisir…', 'Choose…', 'Auswählen…'))}</option>${rh.map(c => `<option value="${c.id}"${accState.collab == c.id ? ' selected' : ''}>${esc(nm(c))} — ${esc(poste(c))}</option>`).join('')}</select></label>
      <label>${esc(L3('Formation', 'Training', 'Schulung'))}<input list="eun-acc-fl" data-af="formation" value="${esc(accState.formation)}"><datalist id="eun-acc-fl">${FORMATIONS.map(f => `<option value="${esc(f)}">`).join('')}</datalist></label>
      <label>${esc(L3('Début', 'Start', 'Beginn'))}<input type="date" data-af="du" value="${accState.du}"></label>
      <label>${esc(L3('Fin', 'End', 'Ende'))}<input type="date" data-af="au" value="${accState.au}"></label>
      <button type="button" class="ac-go" data-acc="add">${esc(L3('Assigner', 'Assign', 'Zuweisen'))}</button>
    </div>
    <h3>${esc(L3('Formations assignées', 'Assigned trainings', 'Zugewiesene Schulungen'))}</h3>
    ${list.length ? `<table><thead><tr><th>${esc(L3('Collaborateur', 'Employee', 'Mitarbeitende/r'))}</th><th>${esc(L3('Formation', 'Training', 'Schulung'))}</th><th>${esc(L3('Période', 'Period', 'Zeitraum'))}</th><th>${esc(L3('Statut', 'Status', 'Status'))}</th><th></th></tr></thead><tbody>${list.map(a => { const c = C(a.collabId), s = status(a); return `<tr><td>${esc(nm(c))}<small>${esc(poste(c))}</small></td><td>${esc(a.formation)}<small>${esc(L3('Assignée par ', 'Assigned by ', 'Zugewiesen von '))}${esc(a.by || '—')}</small></td><td>${fmt(a.du)} → ${fmt(a.au)}</td><td><span class="st ${s[0]}">${esc(s[1])}</span></td><td>${!a.revoked && a.au >= t ? `<button type="button" class="ac-rv" data-acc="revoke" data-id="${esc(a.id)}">${esc(L3('Retirer l’accès', 'Revoke', 'Entziehen'))}</button>` : ''}</td></tr>`; }).join('')}</tbody></table>` : `<div class="ac-empty">${esc(L3('Aucune formation assignée pour le moment.', 'No training assigned yet.', 'Noch keine Schulung zugewiesen.'))}</div>`}
    <p class="ac-note">${esc(L3('Pilotage SIRH (accès aux quatre environnements) : ', 'HRIS leads (all four environments): ', 'HRIS-Leitung (alle vier Umgebungen): ') + pilots.map(nm).join(', ') + '.')}</p>
  </div></div>`;
  const first = o.querySelector('select,input'); if (first && !o.contains(document.activeElement)) first.focus();
}
function closeAcc() { const o = document.getElementById('eun-acc'); if (o) o.remove(); }
function addAccess() {
  if (!isPilot()) return;
  const s = accState, c = C(s.collab);
  if (!c) return toast(L3('Choisissez un collaborateur RH.', 'Choose an HR employee.', 'Bitte HR-Mitarbeitende/n auswählen.'), 'w');
  if (!String(s.formation || '').trim()) return toast(L3('Indiquez la formation.', 'Enter the training.', 'Bitte Schulung angeben.'), 'w');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.du) || !/^\d{4}-\d{2}-\d{2}$/.test(s.au)) return toast(L3('Dates invalides.', 'Invalid dates.', 'Ungültige Daten.'), 'w');
  if (s.au < s.du) return toast(L3('La date de fin est avant la date de début.', 'End date is before start date.', 'Enddatum liegt vor dem Beginn.'), 'w');
  if (s.au < TODAY()) return toast(L3('La formation est déjà terminée à cette date de fin.', 'This end date is already past.', 'Dieses Enddatum liegt in der Vergangenheit.'), 'w');
  acl().train.push({ id: 'tr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), collabId: c.id, formation: s.formation.trim(), du: s.du, au: s.au, by: nm(user()), at: new Date().toISOString() });
  audit('Accès environnement Formation assigné à ' + nm(c) + ' : ' + s.formation.trim() + ' (' + s.du + ' → ' + s.au + ')');
  save();
  toast(L3('Accès Formation ouvert pour ', 'Training access granted to ', 'Schulungszugang erteilt für ') + nm(c) + '.');
  accState.collab = '';
  openAcc(); paint();
}
function revokeAccess(id) {
  if (!isPilot()) return;
  const a = acl().train.find(x => x.id === id); if (!a) return;
  a.revoked = true; a.revokedBy = nm(user()); a.revokedAt = new Date().toISOString();
  audit('Accès environnement Formation retiré à ' + nm(C(a.collabId)) + ' : ' + a.formation);
  save();
  toast(L3('Accès retiré.', 'Access revoked.', 'Zugang entzogen.'));
  openAcc(); paint();
}

/* ---------------- événements ---------------- */
document.addEventListener('input', ev => { const f = ev.target.closest('#eun-acc [data-af]'); if (f) accState[f.getAttribute('data-af')] = f.value; });
document.addEventListener('change', ev => { const f = ev.target.closest('#eun-acc [data-af]'); if (f) accState[f.getAttribute('data-af')] = f.value; });
document.addEventListener('click', ev => {
  const a = ev.target.closest('#eun-acc [data-acc], #eun-env [data-acc], [data-eun-envmenu] [data-acc]');
  if (a) {
    const act = a.getAttribute('data-acc');
    if (act === 'open') { ev.preventDefault(); ev.stopPropagation(); openAcc(); }
    else if (act === 'close') closeAcc();
    else if (act === 'add') addAccess();
    else if (act === 'revoke') revokeAccess(a.getAttribute('data-id'));
    return;
  }
  if (ev.target.id === 'eun-acc') { closeAcc(); return; }
  const nat = ev.target.closest('[data-eun-envmenu] button,[data-eun-envmenu] [role="menuitem"],[data-eun-envmenu] [role="option"],[data-eun-envmenu] li');
  if (nat && !nat.hasAttribute('data-acc')) { const k = optKey(nat); if (k && !effAllowed().includes(k)) { ev.preventDefault(); ev.stopPropagation(); return; } }
  const np = ev.target.closest('[data-eun-envpill]'); if (np && !effAllowed().length) { ev.preventDefault(); ev.stopPropagation(); return; }
  const w = document.getElementById('eun-env'); if (!w) return;
  const menu = w.querySelector('.ev-menu'), btn = w.querySelector('.ev-btn');
  const opt = ev.target.closest('#eun-env .ev-opt');
  if (opt) {
    const k = opt.getAttribute('data-env'), prev = getEnv().k;
    menu.hidden = true;
    if (!allowedEnvs().includes(k)) { paint(); return; }
    if (k === prev) return;
    setEnv(k); const e = getEnv();
    audit('Changement d’environnement : ' + ENV(prev).n[0] + ' → ' + e.n[0]); save();
    paint();
    toast(L3('Vous êtes maintenant dans l’environnement « ', 'You are now in the “', 'Sie sind jetzt in der Umgebung „') + nameOf(e) + L3(' ».', '” environment.', '“.') + (e.k === 'PROD' ? '' : ' ' + L3('Hors production : les manipulations ne concernent pas l’environnement réel.', 'Outside production: actions do not affect the live environment.', 'Außerhalb der Produktion: Aktionen betreffen nicht die Live-Umgebung.')), e.k === 'PROD' ? 'o' : 'w');
    return;
  }
  if (ev.target.closest('#eun-env .ev-btn')) { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); return; }
  if (!ev.target.closest('#eun-env') && !menu.hidden) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
}, true);
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape') return;
  if (document.getElementById('eun-acc')) { closeAcc(); return; }
  const m = document.querySelector('#eun-env .ev-menu');
  if (m && !m.hidden) { m.hidden = true; const b = document.querySelector('#eun-env .ev-btn'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } }
});

/* ---------------- démarrage ---------------- */
function boot() {
  if (!window.__EUN) return false;
  window.addEventListener('eun:render', paint);
  new MutationObserver(() => { paint(); if (document.getElementById('eun-acc')) openAcc(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  setInterval(paint, 60000); // fermeture automatique d'un accès Formation arrivé à échéance
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true });
  paint();
  return true;
}
if (!boot()) { let n = 0; const t = setInterval(() => { if (boot() || ++n > 100) clearInterval(t); }, 100); }
window.__ENV_API = { allowedEnvs, isPilot, activeTraining, version: '4.0' };
})();
