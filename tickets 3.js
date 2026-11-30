/* =====================================================================
   Eunomia HR · Desk SIRH (file de tickets façon ServiceNow)
   Réservé aux Responsables / Directeurs SIRH (même règle que les
   environnements). Données fictives stockées dans DB.desk.
   ===================================================================== */
(function () {
'use strict';
if (window.__DK_LOADED) return; window.__DK_LOADED = true;

/* ---------------- langue ---------------- */
const LG = () => { const l = (document.documentElement.lang || 'fr').slice(0, 2); return ['fr', 'en', 'de'].includes(l) ? l : 'fr'; };
const L3 = (fr, en, de) => ({ fr, en, de })[LG()];
const LOC = () => ({ fr: 'fr-FR', en: 'en-GB', de: 'de-DE' })[LG()];

/* ---------------- accès à l'application ---------------- */
const E = () => window.__EUN;
const S = () => { try { return E().S; } catch (e) { return null; } };
const DB = () => E().DB;
const user = () => { const s = S(); return s ? s.user : null; };
const collabs = () => { try { return DB().collabs || []; } catch (e) { return []; } };
const C = id => collabs().find(c => c.id == id);
const nm = c => c ? ((c.prenom || '') + ' ' + String(c.nom || '').toUpperCase()).trim() : '—';
const poste = c => String((c && (c.intitule_poste || c.poste)) || '');
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const actif = c => !c.statut || norm(c.statut) === 'actif';
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: nm(user()), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };
const p2 = n => String(n).padStart(2, '0');
const stamp = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
const nowS = () => stamp(new Date());
const ageDays = s => Math.max(0, (Date.now() - new Date(String(s).replace(' ', 'T')).getTime()) / 864e5);

/* même règle que le sélecteur d'environnement : Responsable / Directeur SIRH */
const PILOT_RX = /(responsable|directeur|directrice|director|head|leiter|leiterin)\b.*\b(sirh|hris)\b|\b(sirh|hris)\b.*\b(responsable|directeur|directrice|director|manager|lead|leiter|leiterin)\b/;
const isPilotCollab = c => !!c && actif(c) && PILOT_RX.test(norm(poste(c)));
const isPilot = () => { const u = user(); if (!u) return false; const f = C(u.id) || u; return f.profil_acces === 'RH_ADMIN' || u.profil_acces === 'RH_ADMIN' || isPilotCollab(f); };

/* ---------------- référentiels ---------------- */
const STATES = [
  { k: 'new', fr: 'Ouvert', en: 'Open', de: 'Offen', c: '#1F63C6' },
  { k: 'wip', fr: 'En cours', en: 'Work in progress', de: 'In Bearbeitung', c: '#DC6803' },
  { k: 'pend', fr: 'En attente', en: 'Pending', de: 'Wartend', c: '#6941C6' },
  { k: 'res', fr: 'Résolu', en: 'Resolved', de: 'Gelöst', c: '#067647' },
  { k: 'clo', fr: 'Clôturé', en: 'Closed', de: 'Geschlossen', c: '#667085' }
];
const ST = k => STATES.find(s => s.k === k) || STATES[0];
const stL = k => ST(k)[LG()];
const OPEN = k => ['new', 'wip', 'pend'].includes(k);
const PRIO = { 1: ['1 - Critique', '1 - Critical', '1 - Kritisch', '#B42318'], 2: ['2 - Haute', '2 - High', '2 - Hoch', '#DC6803'], 3: ['3 - Modérée', '3 - Moderate', '3 - Mittel', '#1F63C6'], 4: ['4 - Basse', '4 - Low', '4 - Niedrig', '#667085'] };
const prL = p => (PRIO[p] || PRIO[3])[['fr', 'en', 'de'].indexOf(LG())];
const SLA_H = { 1: 8, 2: 24, 3: 72, 4: 120 }; // délai de résolution cible (heures)
const GROUPS = ['SIRH.N1.Support', 'SIRH.N2.Paramétrage', 'SIRH.N2.Habilitations', 'SIRH.N2.Paie-Interfaces'];
const TASK_TYPES = ['Eunomia - Gestion des habilitations (RBP)', 'Eunomia - Import de masse (rémunération / grading)', 'Eunomia - Onboarding : nouveau modèle de parcours', 'Eunomia - Réorganisation spécifique', 'Eunomia - Création de poste / position', 'Eunomia - Paramétrage d’un workflow', 'Eunomia - Extraction de données / reporting', 'Eunomia - Ouverture d’accès environnement Formation'];
const INC_TYPES = ['Eunomia - Accès refusé à un module', 'Eunomia - Solde de congés erroné', 'Eunomia - Workflow de validation bloqué', 'Eunomia - Erreur d’interface paie', 'Eunomia - Organigramme incorrect', 'Eunomia - Lenteur / indisponibilité', 'Eunomia - Notification non reçue'];
const SAMPLE = {
  'Eunomia - Gestion des habilitations (RBP)': ['Ajout du rôle Manager pour un nouveau chef d’équipe', 'Le nouveau responsable doit valider les congés et voir les dossiers de son équipe dès lundi.'],
  'Eunomia - Import de masse (rémunération / grading)': ['Import des nouvelles grilles de classification', 'Fichier de 140 lignes à intégrer avant la campagne de rémunération. Contrôler les codes de classification.'],
  'Eunomia - Onboarding : nouveau modèle de parcours': ['Nouveau parcours d’intégration pour les alternants', 'Créer un modèle avec les étapes : accueil, référent, point à 1 mois, bilan de période d’essai.'],
  'Eunomia - Réorganisation spécifique': ['Rattachement de l’équipe Data à la DSI', 'Six collaborateurs changent de N+1 au 1er du mois. Mettre à jour les rattachements et les circuits de validation.'],
  'Eunomia - Création de poste / position': ['Création d’un poste de chargé de mission SIRH', 'Poste validé en comité, budget 1 ETP, rattaché au Responsable SIRH.'],
  'Eunomia - Paramétrage d’un workflow': ['Ajout d’une étape N+2 pour les promotions', 'Les promotions doivent passer par le N+2 avant la RH à partir du prochain trimestre.'],
  'Eunomia - Extraction de données / reporting': ['Extraction des effectifs par site pour le bilan social', 'Besoin de l’effectif au 31/12 par site, sexe et type de contrat, au format Excel.'],
  'Eunomia - Ouverture d’accès environnement Formation': ['Accès Train pour la session Recrutement', 'Trois gestionnaires RH suivent la formation Recrutement la semaine prochaine.'],
  'Eunomia - Accès refusé à un module': ['Message « Action réservée à la RH » sur la fiche collaborateur', 'La gestionnaire ne peut plus ouvrir les dossiers depuis ce matin.'],
  'Eunomia - Solde de congés erroné': ['Solde de CP négatif après une annulation', 'L’annulation d’une absence n’a pas recrédité les jours.'],
  'Eunomia - Workflow de validation bloqué': ['Demande de mobilité bloquée à l’étape Direction', 'Le valideur est parti, la demande ne peut plus avancer.'],
  'Eunomia - Erreur d’interface paie': ['Variables de paie absentes du fichier mensuel', 'Les primes saisies après le 20 n’apparaissent pas dans l’export.'],
  'Eunomia - Organigramme incorrect': ['Collaborateur affiché sous le mauvais manager', 'Le changement de N+1 du mois dernier n’apparaît pas dans l’organigramme.'],
  'Eunomia - Lenteur / indisponibilité': ['Temps de chargement très long sur les tableaux de bord', 'Plus de 30 secondes pour afficher les indicateurs RH.'],
  'Eunomia - Notification non reçue': ['Le manager ne reçoit pas les demandes de télétravail', 'Aucune alerte depuis une semaine, les demandes s’accumulent.']
};

/* ---------------- données ---------------- */
function desk() {
  const d = DB();
  if (!d.desk || !Array.isArray(d.desk.tickets)) { d.desk = seed(); save(); }
  return d.desk;
}
function seed() {
  let s = 20261127; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const pool = collabs().filter(actif), rh = pool.filter(c => c.code_service === 'RH'), pick = a => a[Math.floor(r() * a.length)];
  const req = rh.length ? rh : pool;
  const tickets = []; let n = 1613750;
  const mk = (kind, i) => {
    const types = kind === 'task' ? TASK_TYPES : INC_TYPES, type = types[i % types.length], smp = SAMPLE[type];
    const d = new Date(); d.setHours(9 + Math.floor(r() * 8), Math.floor(r() * 60), Math.floor(r() * 60)); d.setDate(d.getDate() - Math.floor(r() * r() * 14)); if (d > new Date()) d.setDate(d.getDate() - 1);
    const roll = r(), state = roll < .45 ? 'new' : roll < .7 ? 'wip' : roll < .8 ? 'pend' : roll < .93 ? 'res' : 'clo';
    const who = pick(req) || {}, by = r() < .6 ? who : (pick(pool) || who);
    const t = { id: kind[0] + (n - i * 97), num: (kind === 'task' ? 'TSK' : 'INC') + (n - i * 97 - (kind === 'task' ? 0 : 520000)), kind, type, short: smp[0], desc: smp[1], state, prio: kind === 'inc' ? 1 + Math.floor(r() * 4) : 3 + Math.floor(r() * 2), reqFor: who.id, openedBy: by.id, group: kind === 'task' ? (type.includes('habilitations') || type.includes('accès') ? GROUPS[2] : GROUPS[1]) : (type.includes('paie') ? GROUPS[3] : GROUPS[0]), assignee: '', opened: stamp(d), updated: stamp(d), journal: [{ at: stamp(d), by: nm(by), k: 'sys', t: 'Ticket créé' }] };
    if (state !== 'new') { t.assignee = 'ME'; t.journal.push({ at: stamp(new Date(d.getTime() + 36e5)), by: 'Système', k: 'sys', t: 'Affecté au Responsable SIRH' }); }
    if (state === 'pend') t.journal.push({ at: stamp(new Date(d.getTime() + 72e5)), by: 'Responsable SIRH', k: 'comment', t: 'Pouvez-vous nous transmettre le fichier source ?' });
    if (state === 'res' || state === 'clo') { t.resolution = 'Paramétrage corrigé et testé en environnement Test avant mise en production.'; t.journal.push({ at: stamp(new Date(d.getTime() + 864e5)), by: 'Responsable SIRH', k: 'sys', t: 'Résolu : ' + t.resolution }); }
    return t;
  };
  for (let i = 0; i < 16; i++) tickets.push(mk('task', i));
  for (let i = 0; i < 12; i++) tickets.push(mk('inc', i));
  return { v: 1, tickets, seq: 1613800 };
}
const meId = () => (user() || {}).id;
const asg = t => t.assignee === 'ME' ? meId() : t.assignee; // les tickets de démonstration sont rattachés au pilote connecté
const team = () => collabs().filter(c => actif(c) && (c.code_service === 'RH' || c.profil_acces === 'RH_ADMIN' || isPilotCollab(c))).sort((a, b) => nm(a).localeCompare(nm(b)));
function slaInfo(t) {
  const h = SLA_H[t.prio] || 72, used = ageDays(t.opened) * 24;
  if (!OPEN(t.state)) return { k: 'ok', t: L3('Terminé', 'Done', 'Erledigt') };
  const pct = used / h;
  return pct >= 1 ? { k: 'ko', t: L3('SLA dépassé', 'SLA breached', 'SLA überschritten') } : pct >= .75 ? { k: 'warn', t: L3('SLA à risque', 'SLA at risk', 'SLA gefährdet') } : { k: 'ok', t: L3('Dans les délais', 'On track', 'Im Plan') };
}

/* ---------------- état d'affichage ---------------- */
const st = { open: false, tab: 'task', detail: null, q: '', sort: { k: 'num', d: -1 }, per: 10, page: {}, flt: {}, pop: null, modal: null, insights: false, draft: { note: '', kind: 'note' } };
const TABS = () => [['task', L3('Toutes les demandes – Tâches', 'All HRIS – Catalog request tasks', 'Alle Anfragen – Aufgaben')], ['inc', L3('Tous les incidents', 'All HRIS – Incidents', 'Alle Störungen')], ['mytask', L3('Mes demandes', 'My catalog requests', 'Meine Anfragen')], ['myinc', L3('Mes incidents', 'My incidents', 'Meine Störungen')]];
function panels() {
  const T = desk().tickets, me = meId(), recent = t => ageDays(t.updated) <= 30;
  const kind = st.tab === 'task' || st.tab === 'mytask' ? 'task' : 'inc', mine = st.tab.startsWith('my');
  const base = T.filter(t => t.kind === kind && (!mine || asg(t) == me));
  const lbl = kind === 'task' ? 'TÂCHES' : 'INCIDENTS';
  if (mine) return [
    { id: 'p-mine', t: L3('Mes ' + lbl.toLowerCase() + ' – à traiter', 'My open ' + (kind === 'task' ? 'tasks' : 'incidents'), 'Meine offenen ' + (kind === 'task' ? 'Aufgaben' : 'Störungen')), rows: base.filter(t => OPEN(t.state)) },
    { id: 'p-mine-done', t: L3('Mes ' + lbl.toLowerCase() + ' – résolus (30 j)', 'My resolved (30 days)', 'Meine gelösten (30 T.)'), rows: base.filter(t => !OPEN(t.state) && recent(t)) }];
  return [
    { id: 'p-new', t: L3(lbl + ' SIRH – À assigner', 'HRIS ' + (kind === 'task' ? 'TASKS' : 'INCIDENTS') + ' – To assign', 'HRIS ' + lbl + ' – Zuzuweisen'), rows: base.filter(t => OPEN(t.state) && !asg(t)) },
    { id: 'p-wip', t: L3(lbl + ' SIRH – En traitement', 'HRIS ' + (kind === 'task' ? 'TASKS' : 'INCIDENTS') + ' – In progress', 'HRIS ' + lbl + ' – In Bearbeitung'), rows: base.filter(t => OPEN(t.state) && asg(t)) },
    { id: 'p-done', t: L3(lbl + ' SIRH – Résolus (30 j)', 'HRIS ' + (kind === 'task' ? 'TASKS' : 'INCIDENTS') + ' – Resolved (30 days)', 'HRIS ' + lbl + ' – Gelöst (30 T.)'), rows: base.filter(t => !OPEN(t.state) && recent(t)) }];
}

/* ---------------- styles ---------------- */
const CSS = `#eun-dk .dk-home{border:0;background:transparent;color:#fff;cursor:pointer;padding:2px 6px;border-radius:8px;font-family:inherit}#eun-dk .dk-home:hover{background:rgba(255,255,255,.12)}#eun-dk .dk-home:focus-visible{outline:3px solid #FFC72C}
#eun-dk{position:fixed;inset:0;z-index:76;background:#F4F6F9;display:flex;flex-direction:column;font-family:'IBM Plex Sans',system-ui,sans-serif;color:#1D2939;font-size:14px}
#eun-dk *{box-sizing:border-box}#eun-dk button,#eun-dk input,#eun-dk select,#eun-dk textarea{font-family:inherit}
#eun-dk .dk-top{display:flex;align-items:center;gap:22px;padding:0 18px;height:50px;background:#16202E;color:#fff;flex:none}
#eun-dk .dk-logo{display:flex;align-items:center;gap:9px;font-weight:800;font-size:16px;letter-spacing:.06em}
#eun-dk .dk-logo i{width:28px;height:28px;border-radius:50%;background:#FFC72C;color:#16202E;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:14px}
#eun-dk .dk-top nav{display:flex;gap:18px;font-size:14px;color:#D0D8E4}
#eun-dk .dk-pill{margin:0 auto;border:1px solid #8C9AAE;border-radius:999px;padding:5px 18px;font-weight:600;font-size:14px}
#eun-dk .dk-sr{position:relative;width:260px}
#eun-dk .dk-sr input{width:100%;background:#2A3546;border:1px solid #47546A;border-radius:4px;color:#fff;padding:6px 10px 6px 30px;font-size:13.5px}
#eun-dk .dk-sr input::placeholder{color:#C3CCD9}
#eun-dk .dk-sr svg{position:absolute;left:9px;top:8px;width:15px;height:15px;stroke:#C3CCD9;fill:none;stroke-width:2}
#eun-dk .dk-x{border:0;background:#2A3546;color:#fff;border-radius:4px;padding:6px 12px;cursor:pointer;font-weight:600;font-size:13px}
#eun-dk .dk-x:hover{background:#3A4860}
#eun-dk .dk-av{width:30px;height:30px;border-radius:50%;background:#DCE6F3;color:#16202E;display:grid;place-items:center;font-size:11.5px;font-weight:700}
#eun-dk .dk-hd{display:flex;align-items:center;gap:12px;padding:16px 20px 12px;background:#fff;flex:none}
#eun-dk .dk-hd .gr{width:32px;height:32px;border:1px solid #9FB0C6;border-radius:5px;display:grid;place-items:center;color:#1F63C6}
#eun-dk .dk-hd h1{margin:0;font-size:28px;font-weight:500;color:#16202E;letter-spacing:.01em}
#eun-dk .dk-hd .sp{flex:1}
#eun-dk .dk-b{border:1px solid #1F63C6;background:#fff;color:#1F63C6;border-radius:4px;padding:6px 14px;font-weight:600;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#eun-dk .dk-b:hover{background:#EEF4FF}
#eun-dk .dk-b.pri{background:#1F63C6;color:#fff}#eun-dk .dk-b.pri:hover{background:#174C9A}
#eun-dk .dk-b.ic{width:32px;height:32px;padding:0;justify-content:center}
#eun-dk .dk-b svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#eun-dk .dk-tabs{display:flex;gap:0;padding:0 0;background:#fff;border-bottom:1px solid #D5DCE6;flex:none;overflow:auto}
#eun-dk .dk-tabs button{border:0;background:transparent;padding:10px 16px;font-size:14.5px;color:#1D2939;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap}
#eun-dk .dk-tabs button.on{color:#067647;border-bottom-color:#067647}
#eun-dk .dk-tabs button .n{display:inline-block;margin-left:6px;min-width:20px;padding:0 6px;border-radius:999px;background:#EEF1F5;font-size:11.5px;font-weight:700;color:#475467}
#eun-dk .dk-body{flex:1;overflow:auto;padding:16px 14px 40px}
#eun-dk .dk-panel{background:#fff;border:1px solid #D5DCE6;border-radius:4px;margin-bottom:16px}
#eun-dk .dk-ph{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 6px}
#eun-dk .dk-ph h2{margin:0;font-size:15px;font-weight:500;color:#1D2939}
#eun-dk .dk-ph h2 small{color:#667085;font-weight:400;margin-left:8px}
#eun-dk table{width:100%;border-collapse:collapse}
#eun-dk .dk-tw{padding:6px 16px 0}
#eun-dk th{text-align:left;font-weight:600;font-size:14px;padding:14px 12px 10px;color:#1D2939;white-space:nowrap;position:relative}
#eun-dk th button{border:0;background:transparent;font:inherit;font-weight:600;cursor:pointer;color:inherit;display:inline-flex;align-items:center;gap:4px;padding:0}
#eun-dk th .fi{font-size:11px;color:#1D2939}
#eun-dk th .fi.on{color:#1F63C6}
#eun-dk td{padding:10px 12px;font-size:14px;border-top:0}
#eun-dk tbody tr:nth-child(odd) td{background:#F5F7FA}
#eun-dk tbody tr:hover td{background:#EAF1FB}
#eun-dk td a,#eun-dk td .lk{color:#1F63C6;text-decoration:none;cursor:pointer;border:0;background:transparent;font:inherit;padding:0}
#eun-dk td a:hover,#eun-dk td .lk:hover{text-decoration:underline}
#eun-dk .dk-sla{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
#eun-dk .dk-sla.ok{background:#12B76A}#eun-dk .dk-sla.warn{background:#F79009}#eun-dk .dk-sla.ko{background:#D92D20}
#eun-dk .dk-pg{display:flex;align-items:center;justify-content:space-between;padding:12px 28px 18px;font-size:14px}
#eun-dk .dk-pg .nv{display:flex;align-items:center;gap:6px}
#eun-dk .dk-pg .nv button{border:0;background:transparent;color:#667085;cursor:pointer;font-size:16px;width:28px;height:28px;border-radius:4px}
#eun-dk .dk-pg .nv button:disabled{color:#C8CFD9;cursor:default}
#eun-dk .dk-pg .nv b{display:grid;place-items:center;width:32px;height:30px;background:#EEF1F5;border-radius:4px}
#eun-dk .dk-pg select{border:0;background:transparent;font-weight:700;font-size:14px;cursor:pointer}
#eun-dk .dk-empty{padding:26px 20px 30px;color:#667085;text-align:center}
#eun-dk .dk-pop{position:absolute;top:100%;left:8px;z-index:5;width:260px;background:#fff;border:1px solid #D5DCE6;border-radius:6px;box-shadow:0 14px 34px rgba(16,24,40,.18);padding:8px;font-weight:400}
#eun-dk .dk-pop label{display:flex;gap:8px;align-items:center;padding:5px 6px;font-size:13.5px;cursor:pointer}
#eun-dk .dk-pop .ft{display:flex;justify-content:space-between;border-top:1px solid #EEF1F5;margin-top:6px;padding-top:6px}
#eun-dk .dk-pop .ft button{border:0;background:transparent;color:#1F63C6;cursor:pointer;font-size:13px;font-weight:600}
#eun-dk .dk-det{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:16px}
#eun-dk .dk-card{background:#fff;border:1px solid #D5DCE6;border-radius:4px;padding:16px 18px}
#eun-dk .dk-card h3{margin:0 0 12px;font-size:15px;font-weight:600}
#eun-dk .dk-form{display:grid;grid-template-columns:1fr 1fr;gap:12px 18px}
#eun-dk .dk-form label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:#475467;font-weight:600}
#eun-dk .dk-form .w{grid-column:1/-1}
#eun-dk .dk-form input,#eun-dk .dk-form select,#eun-dk .dk-form textarea,#eun-dk .dk-act textarea{font-size:13.5px;padding:7px 9px;border:1px solid #C5CFDC;border-radius:4px;background:#fff;color:#1D2939;font-weight:400}
#eun-dk .dk-form input[readonly]{background:#F5F7FA;color:#475467}
#eun-dk .dk-form textarea{min-height:70px;resize:vertical}
#eun-dk .dk-bc{display:flex;align-items:center;gap:10px;margin-bottom:14px}
#eun-dk .dk-bc h2{margin:0;font-size:20px;font-weight:500}
#eun-dk .dk-st{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;padding:3px 10px;border-radius:999px;background:#EEF1F5}
#eun-dk .dk-act textarea{width:100%;min-height:80px;resize:vertical}
#eun-dk .dk-seg{display:flex;gap:0;margin-bottom:8px}
#eun-dk .dk-seg button{border:1px solid #C5CFDC;background:#fff;padding:5px 12px;font-size:12.5px;cursor:pointer}
#eun-dk .dk-seg button:first-child{border-radius:4px 0 0 4px}#eun-dk .dk-seg button:last-child{border-radius:0 4px 4px 0;border-left:0}
#eun-dk .dk-seg button.on{background:#16202E;color:#fff;border-color:#16202E}
#eun-dk .dk-tl{list-style:none;margin:14px 0 0;padding:0}
#eun-dk .dk-tl li{position:relative;padding:0 0 14px 22px;border-left:2px solid #E4E9F0;margin-left:6px}
#eun-dk .dk-tl li::before{content:'';position:absolute;left:-6px;top:3px;width:10px;height:10px;border-radius:50%;background:#98A2B3}
#eun-dk .dk-tl li.note::before{background:#F79009}#eun-dk .dk-tl li.comment::before{background:#1F63C6}
#eun-dk .dk-tl small{display:block;color:#667085;font-size:12px}
#eun-dk .dk-tl p{margin:3px 0 0;font-size:13.5px;white-space:pre-wrap}
#eun-dk .dk-tl li.note p{background:#FFF8EB;padding:7px 9px;border-radius:4px}
#eun-dk .dk-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
#eun-dk .dk-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;margin-bottom:16px}
#eun-dk .dk-kpi{background:#fff;border:1px solid #D5DCE6;border-radius:4px;padding:14px}
#eun-dk .dk-kpi b{display:block;font-size:26px;color:#16202E}#eun-dk .dk-kpi span{color:#475467;font-size:13px}
#eun-dk .dk-bars div{display:grid;grid-template-columns:260px 1fr 40px;gap:10px;align-items:center;font-size:13px;margin:6px 0}
#eun-dk .dk-bars i{display:block;height:10px;background:#1F63C6;border-radius:2px}
#eun-dk-m{position:fixed;inset:0;z-index:86;background:rgba(16,24,40,.45);display:grid;place-items:center;padding:20px;font-family:'IBM Plex Sans',system-ui,sans-serif}
#eun-dk-m .bx{width:min(620px,100%);max-height:calc(100vh - 40px);overflow:auto;background:#fff;border-radius:8px;padding:20px;color:#1D2939}
#eun-dk-m h2{margin:0 0 14px;font-size:18px;font-weight:600}
#eun-dk-m .fm{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#eun-dk-m .w{grid-column:1/-1}
#eun-dk-m label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;color:#475467}
#eun-dk-m input,#eun-dk-m select,#eun-dk-m textarea{font:13.5px inherit;font-family:inherit;padding:8px 9px;border:1px solid #C5CFDC;border-radius:4px;color:#1D2939}
#eun-dk-m textarea{min-height:90px}
#eun-dk-m .ft{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
#eun-dk-m .ft button{border:1px solid #1F63C6;background:#fff;color:#1F63C6;border-radius:4px;padding:7px 14px;font:600 13.5px inherit;font-family:inherit;cursor:pointer}
#eun-dk-m .ft button.pri{background:#1F63C6;color:#fff}
@media(max-width:1000px){#eun-dk .dk-det{grid-template-columns:1fr}#eun-dk .dk-top nav,#eun-dk .dk-pill{display:none}}
#eun-dk .dk-fh{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#E9ECF1;margin:-16px -14px 16px;padding:8px 14px;border-bottom:1px solid #D5DCE6;position:sticky;top:-16px;z-index:3}
#eun-dk .dk-fh .ttl{display:flex;flex-direction:column;line-height:1.15;margin-right:6px}#eun-dk .dk-fh .ttl small{font-size:13px;font-weight:600;color:#1D2939}#eun-dk .dk-fh .ttl b{font-size:14px}
#eun-dk .dk-fh .sp{flex:1}
#eun-dk .dk-b.sm{padding:3px 8px;font-size:12px}
#eun-dk a.dk-b{text-decoration:none}
#eun-dk .dk-form2{display:grid;grid-template-columns:1fr 1fr;gap:0 40px;background:#fff;padding:14px 20px 6px;border:1px solid #D5DCE6;border-bottom:0}
#eun-dk .dk-form1{background:#fff;padding:6px 20px 14px;border:1px solid #D5DCE6;border-top:0;margin-bottom:16px}
#eun-dk .fr{display:grid;grid-template-columns:200px 1fr;align-items:center;gap:10px;min-height:38px;margin:2px 0}
#eun-dk .fr>label{text-align:right;font-size:14px;color:#1D2939;display:flex;justify-content:flex-end;align-items:center;gap:6px}
#eun-dk .fr .rq{color:#1D2939;font-weight:400;margin-right:2px}
#eun-dk .hq{display:inline-grid;place-items:center;width:15px;height:15px;border:1.3px solid #1F63C6;border-radius:50%;color:#1F63C6;font-size:10px;font-weight:700}
#eun-dk .fv{display:flex;align-items:center;gap:8px;min-width:0}
#eun-dk .fv.col{flex-direction:column;align-items:stretch}
#eun-dk .f{flex:1;min-width:0;font:14px inherit;font-family:inherit;padding:6px 8px;border:1px solid #8D9BAE;border-radius:3px;background:#fff;color:#1D2939}
#eun-dk .f:focus{outline:2px solid #1F63C6;outline-offset:-1px}
#eun-dk .f.ro{background:#E9ECF1;border-color:#E9ECF1;color:#1D2939}
#eun-dk .f.ok{background:#7AB35C;border-color:#7AB35C;color:#fff}
#eun-dk textarea.f{resize:vertical}
#eun-dk textarea.wn{border-left:6px solid #F5C518}
#eun-dk textarea.wn.cm{border-left-color:#1F63C6}
#eun-dk .pr{display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-top:6px}
#eun-dk .ck{display:flex;align-items:center;gap:6px;font-size:13.5px}
#eun-dk .dk-ib{flex:none;width:32px;height:32px;border:1px solid #1F63C6;border-radius:4px;background:#fff;color:#1F63C6;display:grid;place-items:center;cursor:pointer;padding:0;text-decoration:none;font-weight:700}
#eun-dk .dk-ib.on{background:#4C51C6;color:#fff;border-color:#4C51C6}
#eun-dk .dk-ib.tm{background:#5B5FC7;color:#fff;border-color:#5B5FC7;font-size:12px}
#eun-dk .dk-ib.sq{border:1px solid #8D9BAE;border-left:0;border-radius:0 3px 3px 0;margin-left:-9px;color:#475467;cursor:default}
#eun-dk .clip{position:relative;display:inline-flex;margin-right:auto;color:#1D2939}
#eun-dk .clip i{position:absolute;top:-6px;right:-8px;background:#1F63C6;color:#fff;font-style:normal;font-size:10px;font-weight:700;border-radius:999px;padding:0 5px}
#eun-dk .dk-ritm{background:#fff;border:1px solid #D5DCE6;border-top:3px solid #4C51C6;padding:10px 18px 14px;margin:0 0 0}
#eun-dk .dk-ritm .rh{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #D5DCE6;padding-bottom:8px;margin-bottom:8px}
#eun-dk .dk-ritm .rh b{font-size:17px;font-weight:500}
#eun-dk .dk-ritm .ma{font-size:13px;margin:4px 0 8px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#eun-dk .dk-ritm .g2{display:grid;grid-template-columns:1fr 1fr;gap:0 40px}
#eun-dk .dk-ritm .fr{grid-template-columns:160px 1fr}
#eun-dk .dk-vh{font-size:18px;font-weight:500;margin:4px 0 8px 6px}
#eun-dk .dk-vars{background:#F2F3F5;border:1px solid #C5CFDC;padding:14px 40px 16px;margin-bottom:16px}
#eun-dk .dk-vars .vr{display:flex;flex-direction:column;gap:6px;margin:8px 0}
#eun-dk .dk-vars .vr.half .fv{max-width:60%}
#eun-dk .dk-vars label{font-size:14px;display:flex;gap:6px;align-items:center}
#eun-dk .dk-vars .tp{margin:4px 0 10px;font-size:13.5px;color:#475467}
#eun-dk .lk{border:0;background:transparent;color:#1F63C6;cursor:pointer;font:inherit;padding:0 4px}
#eun-dk .lk:hover{text-decoration:underline}
#eun-dk .lk.dn{color:#B42318}
#eun-dk .dk-files{background:#fff;border:1px dashed #9DB0C8;border-radius:6px;padding:12px 16px;margin-bottom:16px;transition:background .15s,border-color .15s}
#eun-dk .dk-files.drag{background:#EAF1FB;border-color:#1F63C6}
#eun-dk .dk-files .fh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#eun-dk .dk-files h3{margin:0;font-size:15px;display:flex;align-items:center;gap:8px}
#eun-dk .dk-files .sp{flex:1}
#eun-dk .dk-files label.dk-b{cursor:pointer}
#eun-dk .dk-files .hint{font-size:12.5px;color:#667085;margin:6px 0 10px}
#eun-dk .dk-files .fl{display:grid;grid-template-columns:1fr 1fr;gap:16px}
#eun-dk .dk-files h4{margin:0 0 6px;font-size:13px;color:#475467}
#eun-dk .dk-files ul{list-style:none;margin:0;padding:0}
#eun-dk .dk-files li{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #EEF1F5;font-size:13px}
#eun-dk .dk-files li .nm{flex:1;min-width:0;display:flex;flex-direction:column}#eun-dk .dk-files li .nm b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#eun-dk .dk-files li small{color:#667085}
#eun-dk .bd{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;white-space:nowrap}#eun-dk .bd.ok{background:#E7F6EE;color:#067647}#eun-dk .bd.ko{background:#FDECEA;color:#B42318}
#eun-dk .dk-files .em{font-size:13px;color:#667085;margin:4px 0}
#eun-dk .dk-acts2{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
#eun-dk-m .bx.wide{width:min(1100px,100%)}
#eun-dk-m .chk{padding:8px 12px;border-radius:6px;font-size:13px;margin-bottom:10px}#eun-dk-m .chk.ok{background:#E7F6EE;color:#05603A}#eun-dk-m .chk.ko{background:#FDECEA;color:#912018}
#eun-dk-m .sht{display:flex;gap:4px;margin-bottom:6px}#eun-dk-m .sht button{border:1px solid #C5CFDC;background:#fff;border-radius:4px 4px 0 0;padding:4px 10px;font-size:12.5px;cursor:pointer}#eun-dk-m .sht button.on{background:#217346;color:#fff;border-color:#217346}
#eun-dk-m .grid{max-height:52vh;overflow:auto;border:1px solid #C5CFDC}
#eun-dk-m .grid table{border-collapse:collapse;font-size:12.5px;font-family:Calibri,'Segoe UI',sans-serif}
#eun-dk-m .grid th{background:#F2F3F5;color:#475467;font-weight:400;border:1px solid #D5DCE6;padding:3px 8px;position:sticky;top:0}
#eun-dk-m .grid tbody th{position:sticky;left:0;top:auto}
#eun-dk-m .grid td{border:1px solid #E4E9F0;padding:3px 8px;white-space:nowrap;max-width:260px;overflow:hidden;text-overflow:ellipsis}
#eun-dk-m .grid td.hd{font-weight:700;background:#E9F2EC}
#eun-dk-m .grid td.bad{background:#FDECEA;outline:1px solid #F04438;outline-offset:-1px}
#eun-dk-m .errs{margin-top:10px;font-size:13px}#eun-dk-m .errs ul{max-height:150px;overflow:auto;margin:6px 0 0}
#eun-dk-m .opt3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px}
#eun-dk-m .opt3>button,#eun-dk-m .opt3>label{display:flex;flex-direction:column;gap:4px;text-align:left;border:1px solid #C5CFDC;border-radius:8px;background:#fff;padding:12px;cursor:pointer;font:inherit;font-family:inherit;color:#1D2939}
#eun-dk-m .opt3>button:hover,#eun-dk-m .opt3>label:hover{border-color:#1F63C6;background:#EAF1FB}
#eun-dk-m .opt3>button:disabled{opacity:.5;cursor:not-allowed;background:#fff}
#eun-dk-m .opt3 small{color:#667085;font-size:12px;font-weight:400}
#eun-dk-m .msg{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;color:#475467}
#eun-dk-m .g2s{display:grid;grid-template-columns:150px 1fr;gap:8px 12px;font-size:14px}#eun-dk-m .g2s span{color:#667085}
#eun-dk-m .lnk{color:#1F63C6;align-self:center;margin-right:auto}
#eun-dk-m .drop{border:1px dashed #9DB0C8;border-radius:6px;padding:12px;text-align:center;font-size:13px;color:#475467;cursor:pointer}
@media(max-width:1000px){#eun-dk .dk-form2,#eun-dk .dk-ritm .g2,#eun-dk .dk-files .fl{grid-template-columns:1fr}#eun-dk .fr{grid-template-columns:1fr}#eun-dk .fr>label{justify-content:flex-start;text-align:left}#eun-dk-m .opt3{grid-template-columns:1fr}}`;
function ensureCss() { if (document.getElementById('eun-dk-css')) return; const s = document.createElement('style'); s.id = 'eun-dk-css'; s.textContent = CSS; document.head.appendChild(s); }
const IC = { grid: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><rect x="14" y="14" width="6" height="6"/></svg>', ref: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></svg>', info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>', plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', srch: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>', back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>' };

/* ---------------- liste ---------------- */
const COLS = () => [
  { k: 'num', l: L3('Numéro', 'Number', 'Nummer'), sort: true },
  { k: 'state', l: L3('État', 'State', 'Status'), f: true },
  { k: 'reqFor', l: L3('Demandé pour', 'Requested for', 'Angefragt für') },
  { k: 'group', l: L3('Groupe d’affectation', 'Assignment group', 'Zuweisungsgruppe'), f: true },
  { k: 'assignee', l: L3('Assigné à', 'Assigned to', 'Zugewiesen an'), f: true },
  { k: 'opened', l: L3('Ouvert le', 'Opened', 'Geöffnet'), sort: true },
  { k: 'type', l: st.tab === 'inc' || st.tab === 'myinc' ? L3('Catégorie', 'Category', 'Kategorie') : L3('Type de demande', 'Request type', 'Anfragetyp') },
  { k: 'prio', l: L3('Priorité', 'Priority', 'Priorität'), sort: true }
];
const fval = (t, k) => k === 'state' ? t.state : k === 'group' ? t.group : k === 'assignee' ? String(asg(t) || '') : '';
const flabel = (k, v) => k === 'state' ? stL(v) : k === 'assignee' ? (v ? nm(C(v)) : L3('(vide)', '(empty)', '(leer)')) : v;
function filtered(p) {
  const q = norm(st.q).trim(), f = st.flt[p.id] || {};
  let rows = p.rows.filter(t => (!q || norm([t.num, t.short, t.type, nm(C(t.reqFor)), t.group].join(' ')).includes(q)) && Object.keys(f).every(k => !f[k] || !f[k].length || f[k].includes(fval(t, k))));
  const { k, d } = st.sort; rows = rows.slice().sort((a, b) => (k === 'prio' ? a.prio - b.prio : String(a[k]).localeCompare(String(b[k]))) * d);
  return rows;
}
function panelH(p) {
  const rows = filtered(p), per = st.per, pg = Math.min(st.page[p.id] || 1, Math.max(1, Math.ceil(rows.length / per))), from = (pg - 1) * per, view = rows.slice(from, from + per), pages = Math.max(1, Math.ceil(rows.length / per));
  const f = st.flt[p.id] || {};
  const head = COLS().map(c => {
    const on = f[c.k] && f[c.k].length, arrow = c.sort ? (st.sort.k === c.k ? (st.sort.d > 0 ? ' ↑' : ' ↓') : ' ⇅') : '';
    const pop = st.pop === p.id + '|' + c.k ? (() => { const vals = [...new Set(p.rows.map(t => fval(t, c.k)))].sort(); return `<div class="dk-pop" role="dialog">${vals.map(v => `<label><input type="checkbox" data-dkf="${esc(p.id + '|' + c.k)}" value="${esc(v)}"${(f[c.k] || []).includes(v) ? ' checked' : ''}> ${esc(flabel(c.k, v))}</label>`).join('') || `<p style="margin:6px;color:#667085">${esc(L3('Aucune valeur', 'No values', 'Keine Werte'))}</p>`}<div class="ft"><button type="button" data-dk="fclr" data-id="${esc(p.id + '|' + c.k)}">${esc(L3('Effacer', 'Clear', 'Zurücksetzen'))}</button><button type="button" data-dk="fcls">${esc(L3('Fermer', 'Close', 'Schließen'))}</button></div></div>`; })() : '';
    return `<th>${c.sort ? `<button type="button" data-dk="sort" data-id="${c.k}">${esc(c.l)}<span class="fi">${arrow}</span></button>` : esc(c.l)}${c.f ? ` <button type="button" data-dk="fpop" data-id="${esc(p.id + '|' + c.k)}" aria-label="${esc(L3('Filtrer', 'Filter', 'Filtern'))} ${esc(c.l)}"><span class="fi${on ? ' on' : ''}">▼</span></button>` : ''}${pop}</th>`;
  }).join('');
  const body = view.map(t => { const sl = slaInfo(t), a = asg(t); return `<tr><td><span class="dk-sla ${sl.k}" title="${esc(sl.t)}"></span><button type="button" class="lk" data-dk="open" data-id="${t.id}">${esc(t.num)}</button></td><td>${esc(stL(t.state))}</td><td><span class="lk">${esc(nm(C(t.reqFor)))}</span></td><td><span class="lk">${esc(t.group)}</span></td><td>${a ? esc(nm(C(a))) : ''}</td><td>${esc(t.opened)}</td><td>${esc(t.type)}</td><td style="color:${(PRIO[t.prio] || PRIO[3])[3]};font-weight:600">${esc(prL(t.prio))}</td></tr>`; }).join('');
  return `<section class="dk-panel"><div class="dk-ph"><h2>${esc(p.t)}<small>${rows.length}</small></h2><button type="button" class="dk-b ic" style="border:0" data-dk="csv" data-id="${p.id}" title="${esc(L3('Exporter la liste (CSV)', 'Export list (CSV)', 'Liste exportieren (CSV)'))}">⋮</button></div>
  ${rows.length ? `<div class="dk-tw"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
  <div class="dk-pg"><span>${esc(L3('Affichage', 'Showing', 'Anzeige'))} ${from + 1}-${from + view.length} ${esc(L3('sur', 'of', 'von'))} ${rows.length}</span><span class="nv"><button type="button" data-dk="pg" data-id="${p.id}" data-v="1"${pg <= 1 ? ' disabled' : ''} aria-label="${esc(L3('Première page', 'First page', 'Erste Seite'))}">⇤</button><button type="button" data-dk="pg" data-id="${p.id}" data-v="${pg - 1}"${pg <= 1 ? ' disabled' : ''} aria-label="${esc(L3('Page précédente', 'Previous page', 'Vorherige Seite'))}">←</button><b>${pg}</b><button type="button" data-dk="pg" data-id="${p.id}" data-v="${pg + 1}"${pg >= pages ? ' disabled' : ''} aria-label="${esc(L3('Page suivante', 'Next page', 'Nächste Seite'))}">→</button><button type="button" data-dk="pg" data-id="${p.id}" data-v="${pages}"${pg >= pages ? ' disabled' : ''} aria-label="${esc(L3('Dernière page', 'Last page', 'Letzte Seite'))}">⇥</button></span><label>${esc(L3('Lignes par page', 'Records per page', 'Einträge pro Seite'))} <select data-dkv="per">${[10, 20, 50].map(n => `<option${st.per === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>` : `<div class="dk-empty">${esc(L3('Aucun ticket dans cette liste.', 'No tickets in this list.', 'Keine Tickets in dieser Liste.'))}</div>`}</section>`;
}

/* ---------------- présentation « Aurora » du centre de tickets ---------------- */
function deckDesk() {
  const X = window.__EUN_DECK; if (!X || !X.Deck) return null;
  const { E, C, nf, pc } = X, T = desk().tickets, open = T.filter(t => OPEN(t.state)), now = Date.now(), W = 7 * 864e5;
  const resAt = t => { const j = (t.journal || []).slice().reverse().find(x => /^Résolu|^Resolved|^Gelöst/.test(x.t || '')); return j ? new Date(String(j.at).replace(' ', 'T')).getTime() : (!OPEN(t.state) ? new Date(String(t.updated).replace(' ', 'T')).getTime() : null); };
  const op = t => new Date(String(t.opened).replace(' ', 'T')).getTime();
  const wk = Array.from({ length: 12 }, (_, i) => now - (11 - i) * W), wl = wk.map(t => new Date(t).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }));
  const cr = wk.map(t => T.filter(x => op(x) > t - W && op(x) <= t).length), rs = wk.map(t => T.filter(x => { const r = resAt(x); return r && r > t - W && r <= t; }).length);
  const brk = open.filter(t => slaInfo(t).k === 'ko'), risk = open.filter(t => slaInfo(t).k === 'warn'), done = T.filter(t => !OPEN(t.state));
  const mttr = (() => { const d = done.map(t => resAt(t) && (resAt(t) - op(t)) / 864e5).filter(x => x != null && x >= 0); return d.length ? d.reduce((s, x) => s + x, 0) / d.length : null; })();
  const inSla = open.length ? (open.length - brk.length) / open.length * 100 : 100, ent = t => t.entity || ENTITY(collabs().find(c => c.id == t.reqFor));
  const by = (f, L) => { const m = {}; L.forEach(x => { const k = f(x); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const tyL = t => String(t.type || '').replace(/^Eunomia\s*-\s*/i, '');
  const SECS = [{ key: 'act', t: L3('Activité', 'Activity', 'Aktivität'), d: L3('Volumes, flux et stock de tickets', 'Volumes, flows and backlog', 'Volumen und Bestand') }, { key: 'typ', t: L3('Nature des demandes', 'Request mix', 'Art der Anfragen'), d: L3('Types, groupes et priorités', 'Types, groups and priorities', 'Typen und Gruppen') }, { key: 'sla', t: L3('Délais et SLA', 'Lead times and SLA', 'Fristen und SLA'), d: L3('Respect des engagements de service', 'Service commitments', 'Servicezusagen') }, { key: 'ent', t: L3('Entités et fichiers', 'Entities and files', 'Gesellschaften und Dateien'), d: L3('Demandes des entités et échanges Excel', 'Entity requests and Excel exchanges', 'Anfragen und Excel-Austausch') }, { key: 'nxt', t: L3('Priorités', 'Priorities', 'Prioritäten'), d: L3('Tickets à traiter en premier', 'Tickets to handle first', 'Zuerst bearbeiten') }];
  const Dk = X.Deck({ L: L3, accent: '#F59E0B', accent2: '#F43F5E', module: L3('Tickets SIRH', 'HRIS tickets', 'HRIS-Tickets'), sections: SECS, source: L3('Source : centre de tickets SIRH Eunomia, état au ', 'Source: Eunomia HRIS ticket desk, as of ', 'Quelle: HRIS-Tickets, Stand ') + new Date().toLocaleDateString('fr-FR') + ' · ' + T.length + L3(' tickets', ' tickets', ' Tickets') });
  const A = Dk.acc, A2 = Dk.acc2, P = X.PAL;
  Dk.cover({ title: L3('Support SIRH : ', 'HRIS support: ', 'HRIS-Support: ') + nf(open.length) + L3(' tickets ouverts, ', ' open tickets, ', ' offene Tickets, ') + pc(inSla, 0) + L3(' dans les délais', ' on time', ' fristgerecht'), sub: L3('Revue mensuelle du centre de services SIRH : activité, nature des demandes, délais, entités et priorités.', 'Monthly review of the HRIS service desk.', 'Monatlicher Review des HRIS-Servicedesks.'), by: nm(user()), for: L3('Comité SIRH', 'HRIS committee', 'HRIS-Ausschuss'), kpis: [{ l: L3('Tickets ouverts', 'Open tickets', 'Offene Tickets'), v: nf(open.length), s: nf(cr.slice(-4).reduce((s, x) => s + x, 0)) + L3(' créés en 4 semaines', ' created in 4 weeks', ' in 4 Wochen'), link: 'sec-act' }, { l: L3('SLA dépassés', 'SLA breaches', 'SLA verletzt'), v: nf(brk.length), s: nf(risk.length) + L3(' à risque', ' at risk', ' gefährdet'), sc: brk.length ? '#FDA4AF' : '#6EE7B7', link: 'sec-sla' }, { l: L3('Délai moyen de résolution', 'Mean time to resolve', 'Ø Lösungszeit'), v: mttr == null ? '—' : nf(mttr, 1) + L3(' j', ' d', ' T'), s: nf(done.length) + L3(' tickets résolus', ' resolved', ' gelöst'), link: 'sec-sla' }] });
  Dk.agenda({ title: L3('Revue du support SIRH', 'HRIS support review', 'HRIS-Support-Review') });
  Dk.divider('act', { kpis: [{ l: L3('Créés en 12 semaines', 'Created in 12 weeks', 'Erstellt (12 W.)'), v: nf(cr.reduce((s, x) => s + x, 0)), spark: cr, s: ' ' }, { l: L3('Résolus en 12 semaines', 'Resolved in 12 weeks', 'Gelöst (12 W.)'), v: nf(rs.reduce((s, x) => s + x, 0)), spark: rs, s: ' ' }, { l: L3('Stock ouvert', 'Open backlog', 'Offener Bestand'), v: nf(open.length), s: nf(open.filter(t => t.state === 'pend').length) + L3(' en attente du demandeur', ' pending requester', ' wartend') }] });
  Dk.slide('act', L3('Flux entrant et sortant : ', 'Inflow and outflow: ', 'Zu- und Abfluss: ') + nf(cr.reduce((s, x) => s + x, 0)) + L3(' tickets créés, ', ' created, ', ' erstellt, ') + nf(rs.reduce((s, x) => s + x, 0)) + L3(' résolus en 12 semaines', ' resolved in 12 weeks', ' gelöst'), L3('Tickets créés et résolus par semaine, et répartition du stock par statut', 'Weekly created vs resolved and backlog by status', 'Wöchentlich'), els => {
    [[L3('Ouverts', 'Open', 'Offen'), nf(open.length), A], [L3('Demandes', 'Requests', 'Anfragen'), nf(open.filter(t => t.kind === 'task').length), P[0]], [L3('Incidents', 'Incidents', 'Störungen'), nf(open.filter(t => t.kind === 'inc').length), A2], [L3('En attente', 'Pending', 'Wartend'), nf(open.filter(t => t.state === 'pend').length), P[5]]].forEach((k, i) => els.push(...X.kpi(36 + i * 226, 106, 214, 86, { label: k[0], value: k[1], c: k[2], bar: open.length ? (+String(k[1]).replace(/\D/g, '') || 0) / Math.max(1, open.length) : 0, c2: A2 })));
    els.push(...X.card(36, 204, 580, 296, { title: L3('Créés et résolus par semaine', 'Created and resolved per week', 'Pro Woche'), sub: L3('12 dernières semaines', 'last 12 weeks', 'letzte 12 Wochen') }), ...X.lineChart(52, 244, 548, 246, { cats: wl, series: [{ n: L3('Créés', 'Created', 'Erstellt'), v: cr, c: A }, { n: L3('Résolus', 'Resolved', 'Gelöst'), v: rs, c: P[2] }], dots: true }));
    els.push(...X.card(628, 204, 296, 296, { title: L3('Stock par statut', 'Backlog by status', 'Nach Status') }), ...X.donut(648, 244, 120, STATES.map(s => ({ l: s[LG()] || s.fr, v: T.filter(t => t.state === s.k).length, c: s.c })), { center: { v: nf(T.length), l: L3('tickets', 'tickets', 'Tickets') }, legend: 'below', lw: 256 }));
  }, L3('Comparer les deux courbes : si les créations dépassent durablement les résolutions, le stock augmente.', 'Created vs resolved.', 'Erstellt vs gelöst.'));
  Dk.divider('typ', { kpis: by(tyL, T).slice(0, 3).map(([k, v]) => ({ l: k.length > 34 ? k.slice(0, 33) + '…' : k, v: nf(v), s: pc(v / Math.max(1, T.length) * 100, 0) + L3(' des tickets', ' of tickets', ' der Tickets') })) });
  Dk.slide('typ', L3('Les demandes de type « ', 'Requests of type “', 'Anfragen „') + ((by(tyL, T)[0] || ['—'])[0]) + L3(' » arrivent en tête', '” lead', '“ führen'), L3('Répartition par type, groupe de traitement et priorité', 'Split by type, assignment group and priority', 'Nach Typ, Gruppe und Priorität'), els => {
    els.push(...X.card(36, 106, 520, 394, { title: L3('Tickets par type', 'Tickets by type', 'Nach Typ'), sub: L3('toutes périodes', 'all periods', 'gesamt') }), ...X.hbar(52, 146, 488, 344, by(tyL, T).slice(0, 10).map(([l, v]) => ({ l, v })), { lw: 220, rank: true, c: A, c2: A2, rmax: 32 }));
    els.push(...X.card(568, 106, 356, 190, { title: L3('Par groupe de traitement', 'By assignment group', 'Nach Gruppe') }), ...X.donut(584, 140, 120, by(t => t.group, T).map(([l, v], i) => ({ l: l.replace('SIRH.', ''), v, c: P[[0, 1, 5, 3][i % 4]] })), { lw: 196 }));
    els.push(...X.card(568, 308, 356, 192, { title: L3('Ouverts par priorité', 'Open by priority', 'Offen nach Priorität') }), ...X.colChart(584, 340, 324, 150, { cats: [1, 2, 3, 4].map(p => PRIO[p][['fr', 'en', 'de'].indexOf(LG())] || PRIO[p][0]), series: [{ n: L3('Ouverts', 'Open', 'Offen'), v: [1, 2, 3, 4].map(p => open.filter(t => t.prio === p).length), c: A, c2: A2 }], hl: false, axis: false }));
  }, '');
  Dk.divider('sla', { kpis: [{ l: L3('Dans les délais', 'On time', 'Fristgerecht'), v: pc(inSla, 0), s: L3('des tickets ouverts', 'of open tickets', 'der offenen') }, { l: L3('SLA dépassés', 'Breached', 'Verletzt'), v: nf(brk.length), s: nf(risk.length) + L3(' à risque (plus de 75 % du délai)', ' at risk', ' gefährdet') }, { l: L3('Délai moyen de résolution', 'Mean time to resolve', 'Ø Lösungszeit'), v: mttr == null ? '—' : nf(mttr, 1) + L3(' jours', ' days', ' Tage'), s: ' ' }] });
  Dk.slide('sla', pc(inSla, 0) + L3(' des tickets ouverts dans les délais, ', ' of open tickets on time, ', ' fristgerecht, ') + nf(brk.length) + L3(' SLA dépassé(s)', ' breach(es)', ' Verletzung(en)'), L3('Délais cibles : 8 h (critique), 24 h (haute), 72 h (modérée), 120 h (basse)', 'Targets: 8h, 24h, 72h, 120h', 'Ziele: 8/24/72/120 h'), els => {
    els.push(...X.card(36, 106, 280, 200, { title: L3('Respect du SLA', 'SLA compliance', 'SLA-Einhaltung'), sub: L3('tickets ouverts dans les délais', 'open tickets on time', 'fristgerecht') }), ...X.gauge(76, 152, 200, { value: inSla, max: 100, fmt: v => pc(v, 0), label: L3('dans les délais', 'on time', 'fristgerecht'), c: inSla >= 90 ? C.POS : inSla >= 75 ? C.AMB : C.NEG }));
    const ageBy = [1, 2, 3, 4].map(p => { const L = open.filter(t => t.prio === p); return { l: PRIO[p][0], v: L.length ? L.reduce((s, t) => s + ageDays(t.opened), 0) / L.length : 0, c: PRIO[p][3] }; });
    els.push(...X.card(328, 106, 596, 200, { title: L3('Âge moyen des tickets ouverts par priorité', 'Average age of open tickets by priority', 'Ø Alter nach Priorität'), sub: L3('en jours · trait rouge = cible de la priorité 3', 'in days · red line = P3 target', 'Tage') }), ...X.hbar(344, 146, 564, 150, ageBy, { lw: 120, fmt: v => nf(v, 1) + ' j', mark: 3, rmax: 34 }));
    const old = open.slice().sort((a, b) => ageDays(b.opened) - ageDays(a.opened)).slice(0, 6);
    els.push(...X.card(36, 318, 888, 182, { title: L3('Tickets ouverts les plus anciens', 'Oldest open tickets', 'Älteste offene Tickets') }), ...X.table(44, 348, 872, [L3('Numéro', 'Number', 'Nummer'), L3('Objet', 'Subject', 'Betreff'), L3('Priorité', 'Priority', 'Priorität'), L3('Âge', 'Age', 'Alter'), L3('Statut', 'Status', 'Status'), 'SLA'], old.map(t => { const s = slaInfo(t); return [t.num, { t: t.short, b: false }, { t: PRIO[t.prio][0], c: PRIO[t.prio][3], b: true }, nf(ageDays(t.opened), 1) + ' j', { t: ST(t.state).fr, pill: ST(t.state).c }, { t: s.t, pill: s.k === 'ko' ? C.NEG : s.k === 'warn' ? C.AMB : C.POS }]; }), { cw: [.12, .4, .14, .08, .12, .14], rh: 21, al: ['l', 'l', 'l', 'r', 'r', 'r'] }));
  }, '');
  const ents = by(ent, T), fin = T.map(t => atts(t)).flat();
  Dk.divider('ent', { kpis: [{ l: L3('Entités demandeuses', 'Requesting entities', 'Gesellschaften'), v: nf(ents.length), s: ents[0] ? ents[0][0] : '' }, { l: L3('Fichiers reçus', 'Files received', 'Empfangen'), v: nf(fin.filter(f => f.dir === 'in').length), s: L3('classeurs Excel des entités', 'entity workbooks', 'Excel-Dateien') }, { l: L3('Fichiers envoyés', 'Files sent', 'Gesendet'), v: nf(fin.filter(f => f.dir === 'out').length), s: L3('retours et modèles', 'returns and templates', 'Rückläufer') }] });
  Dk.slide('ent', (ents[0] ? ents[0][0] : '—') + L3(' concentre ', ' accounts for ', ' bündelt ') + pc(ents[0] ? ents[0][1] / Math.max(1, T.length) * 100 : 0, 0) + L3(' des demandes', ' of requests', ' der Anfragen'), L3('Origine des demandes et échanges de fichiers Excel avec les entités', 'Request origin and Excel exchanges', 'Herkunft und Dateiaustausch'), els => {
    els.push(...X.card(36, 106, 520, 394, { title: L3('Tickets par entité', 'Tickets by entity', 'Nach Gesellschaft') }), ...X.hbar(52, 146, 488, 344, ents.slice(0, 8).map(([l, v]) => ({ l, v })), { lw: 230, rank: true, c: A, c2: A2, rmax: 40 }));
    const fe = by(f => f.dir === 'in' ? L3('Reçus', 'Received', 'Empfangen') : L3('Envoyés', 'Sent', 'Gesendet'), fin);
    els.push(...X.card(568, 106, 356, 190, { title: L3('Fichiers échangés', 'Files exchanged', 'Dateien') }), ...X.donut(584, 140, 120, fe.length ? fe.map(([l, v], i) => ({ l, v, c: [A, P[0]][i] })) : [{ l: L3('Aucun', 'None', 'Keine'), v: 1, c: '#CBD5E1' }], { center: { v: nf(fin.length), l: L3('fichiers', 'files', 'Dateien') }, lw: 196 }));
    els.push(...X.insight(568, 308, 356, 192, { c: A, c2: A2, items: [L3('Les classeurs reçus sont contrôlés automatiquement (champs obligatoires, matricules inconnus) avant traitement.', 'Received workbooks are checked automatically.', 'Automatische Prüfung.'), L3('Les fichiers retour indiquent ligne par ligne le statut du traitement.', 'Return files show the status of each row.', 'Rückläufer mit Status.')], per: 70 }));
  }, '');
  const pri = open.slice().sort((a, b) => (slaInfo(a).k === 'ko' ? 0 : slaInfo(a).k === 'warn' ? 1 : 2) - (slaInfo(b).k === 'ko' ? 0 : slaInfo(b).k === 'warn' ? 1 : 2) || a.prio - b.prio || ageDays(b.opened) - ageDays(a.opened)).slice(0, 8);
  Dk.slide('nxt', nf(brk.length + risk.length) + L3(' tickets à traiter en priorité cette semaine', ' tickets to prioritise this week', ' Tickets mit Vorrang'), L3('Classement : SLA dépassé, puis à risque, puis priorité et ancienneté', 'Ranked by SLA status, priority and age', 'Sortiert nach SLA'), els => {
    els.push(...X.card(36, 106, 600, 394, { title: L3('File de priorités', 'Priority queue', 'Prioritätenliste') }), ...X.table(44, 140, 584, [L3('Numéro', 'Number', 'Nummer'), L3('Objet', 'Subject', 'Betreff'), L3('Entité', 'Entity', 'Gesellschaft'), 'SLA'], pri.map(t => { const s = slaInfo(t); return { hl: s.k === 'ko' ? C.NEG : null, cells: [t.num, { t: t.short, b: false, s: 7.2 }, { t: ent(t), b: false, c: C.MUT, s: 7 }, { t: s.t, pill: s.k === 'ko' ? C.NEG : s.k === 'warn' ? C.AMB : C.POS }] }; }), { cw: [.14, .44, .26, .16], rh: Math.min(40, 340 / (pri.length + 1)), al: ['l', 'l', 'l', 'r'] }));
    els.push(...X.insight(648, 106, 276, 394, { c: A, c2: A2, title: L3('Prochaines étapes', 'Next steps', 'Nächste Schritte'), items: [brk.length ? L3('Traiter les ', 'Handle the ', 'Bearbeiten: ') + brk.length + L3(' ticket(s) hors délai sous 48 h.', ' breached ticket(s) within 48h.', ' überfällige') : L3('Aucun ticket hors délai : maintenir le rythme.', 'No breach: keep the pace.', 'Keine Verletzung.'), open.filter(t => t.state === 'pend').length ? L3('Relancer les demandeurs des ', 'Chase requesters of ', 'Nachfassen: ') + open.filter(t => t.state === 'pend').length + L3(' ticket(s) en attente.', ' pending ticket(s).', ' wartend.') : '', open.filter(t => !t.assignee).length ? L3('Affecter les ', 'Assign the ', 'Zuweisen: ') + open.filter(t => !t.assignee).length + L3(' ticket(s) sans responsable.', ' unassigned ticket(s).', ' ohne Bearbeiter.') : '', L3('Partager les modèles Excel aux entités pour fiabiliser les demandes.', 'Share Excel templates with entities.', 'Excel-Vorlagen teilen.')], per: 72 }));
  }, '');
  return Dk.finish();
}
function deckShow() { const X = window.__EUN_DECK, S2 = deckDesk(); if (!S2) return; const meta = { title: L3('Tickets SIRH — revue', 'HRIS tickets — review', 'HRIS-Tickets — Review'), author: nm(user()), accent: '#F59E0B', accent2: '#F43F5E' }; const exp = f => X.save('Tickets-SIRH-revue-' + new Date().toISOString().slice(0, 10), S2, meta, f); if (X.preview) X.preview(S2, { title: meta.title, accent: meta.accent, accent2: meta.accent2, onExport: exp }); else exp('pptx'); }

/* ---------------- fichiers Excel : écriture et lecture (sans bibliothèque) ---------------- */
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
const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s, type) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: type || 'application/octet-stream' }); };
function download(blob, name) { return window.__EUN_SAVE(name, blob); }
const fsize = n => n < 1024 ? n + ' o' : n < 1048576 ? (n / 1024).toFixed(0) + ' Ko' : (n / 1048576).toFixed(1) + ' Mo';

/* ---------------- entités et modèles de fichiers ---------------- */
const ENTITY = c => { const s = norm(c && c.site); return /berlin|munich|allemagne/.test(s) ? 'EUNOMIA DEUTSCHLAND GMBH' : /montreal|quebec|canada/.test(s) ? 'EUNOMIA CANADA INC.' : /lyon|nantes|lille|bordeaux|marseille/.test(s) ? 'EUNOMIA FRANCE RÉGIONS SAS' : 'EUNOMIA FRANCE SAS'; };
const ENTITIES = ['EUNOMIA FRANCE SAS', 'EUNOMIA FRANCE RÉGIONS SAS', 'EUNOMIA DEUTSCHLAND GMBH', 'EUNOMIA CANADA INC.'];
const LOCATION = c => (c && c.site ? c.site : 'Paris') + ' - ' + (c && c.code_service ? c.code_service : 'Siège');
/* colonnes attendues par type de demande (les obligatoires portent *) */
const TPL = {
  'habilitations': { cols: ['Matricule*', 'Nom*', 'Prénom*', 'Action* (AJOUT / RETRAIT)', 'Rôle*', 'Périmètre (département ou site)*', 'Date d’effet* (AAAA-MM-JJ)', 'Commentaire'], ex: [['EMP-1004', 'FONTAINE', 'Christophe', 'AJOUT', 'Manager', 'RH', '2026-12-01', 'Nouveau chef d’équipe']], rules: { 3: v => /^(ajout|retrait|add|remove)$/i.test(v) || 'AJOUT ou RETRAIT attendu', 6: v => /^\d{4}-\d{2}-\d{2}$/.test(v) || /^\d{5}$/.test(v) || 'date au format AAAA-MM-JJ' } },
  'import': { cols: ['Matricule*', 'Nom*', 'Prénom*', 'Nouvelle classification*', 'Nouveau salaire brut mensuel*', 'Date d’effet* (AAAA-MM-JJ)', 'Motif'], ex: [['EMP-1009', 'FONTAINE', 'Julie', 'Employé N3', 2250, '2027-01-01', 'Campagne annuelle']], rules: { 4: v => !isNaN(parseFloat(String(v).replace(',', '.'))) || 'montant numérique attendu', 5: v => /^\d{4}-\d{2}-\d{2}$/.test(v) || /^\d{5}$/.test(v) || 'date au format AAAA-MM-JJ' } },
  'onboarding': { cols: ['Étape*', 'Délai (jours après arrivée)*', 'Responsable* (RH / MANAGER / COLLABORATEUR)', 'Description*', 'Obligatoire (OUI / NON)'], ex: [['Accueil', 0, 'RH', 'Remise du badge et du matériel', 'OUI'], ['Point à 1 mois', 30, 'MANAGER', 'Entretien de suivi', 'OUI']], rules: { 1: v => !isNaN(+v) || 'nombre de jours attendu' } },
  'reorganisation': { cols: ['Matricule*', 'Nom*', 'Prénom*', 'Département actuel*', 'Nouveau département*', 'Nouveau N+1 (matricule)*', 'Date d’effet* (AAAA-MM-JJ)'], ex: [['EMP-1018', 'CLEMENT', 'Chloé', 'IT', 'IT', 'EMP-1014', '2027-01-01']], rules: { 6: v => /^\d{4}-\d{2}-\d{2}$/.test(v) || /^\d{5}$/.test(v) || 'date au format AAAA-MM-JJ' } },
  'extraction': { cols: ['Donnée demandée*', 'Filtre (site, département…)', 'Date de référence', 'Format souhaité'], ex: [['Effectif par site et contrat', 'Tous sites', '2026-12-31', 'Excel']], rules: {} },
  'default': { cols: ['Matricule', 'Nom', 'Prénom', 'Demande*', 'Date d’effet', 'Commentaire'], ex: [['EMP-1001', 'MEYER', 'Sophie', 'Décrire la demande', '2026-12-01', '']], rules: {} }
};
const tplKey = type => { const n = norm(type); return /habilit|acces|access|rbp/.test(n) ? 'habilitations' : /import|masse|grading|remuneration/.test(n) ? 'import' : /onboarding|parcours/.test(n) ? 'onboarding' : /reorganis/.test(n) ? 'reorganisation' : /extraction|reporting/.test(n) ? 'extraction' : 'default'; };
function templateBlob(type, t) {
  const T = TPL[tplKey(type)], req = t ? C(t.reqFor) : null;
  return xlsxBlob([{ name: 'Demande', rows: [T.cols].concat(T.ex), widths: T.cols.map(c => Math.max(16, c.length + 4)) },
    { name: 'Instructions', head: false, widths: [34, 80], rows: [['Desk SIRH Eunomia', ''], ['Type de demande', type], ['Ticket', t ? t.num : '(à créer)'], ['Entité', req ? ENTITY(req) : ''], ['Demandeur', req ? nm(req) : ''], ['', ''], ['Comment remplir', 'Une ligne par collaborateur ou par élément. Les colonnes marquées * sont obligatoires.'], ['Dates', 'Format AAAA-MM-JJ (ex. 2026-12-01).'], ['Envoi', 'Déposez le fichier complété sur le ticket (Pièces jointes) ou envoyez-le au Desk SIRH. Il est contrôlé automatiquement à la réception.'], ['Retour', 'Vous recevrez un fichier de retour avec le statut de traitement de chaque ligne.']], rowStyle: { 0: 5 } }]);
}
function detectTpl(rows, type) { // le modèle le plus proche des colonnes du fichier
  const n2 = x => norm(String(x).replace(/\*|\(.*?\)/g, '')), got = (rows[0] || []).map(n2);
  let best = tplKey(type), score = -1;
  Object.entries(TPL).forEach(([k, T]) => { const req = T.cols.filter(c => /\*/.test(c)).map(n2), hit = req.filter(c => got.includes(c)).length / (req.length || 1); const sc = hit + (k === tplKey(type) ? .01 : 0); if (sc > score) { score = sc; best = k; } });
  return best;
}
function validate(rows, type) {
  const key = detectTpl(rows, type), T = TPL[key], head = (rows[0] || []).map(x => String(x).trim()), errs = [], norm2 = s => norm(String(s).replace(/\*|\(.*?\)/g, ''));
  const exp = T.cols.map(norm2), got = head.map(norm2);
  const missing = T.cols.filter((c, i) => /\*/.test(c) && !got.includes(exp[i]));
  const map = exp.map(e => got.indexOf(e));
  const data = rows.slice(1);
  data.forEach((r, ri) => { T.cols.forEach((c, ci) => { const j = map[ci]; if (j < 0) return; const v = String(r[j] ?? '').trim(); if (/\*/.test(c) && !v) errs.push({ r: ri + 1, c: j, m: c.replace(/\*.*$/, '').trim() + L3(' : obligatoire', ': required', ': Pflicht') }); else if (v && T.rules[ci]) { const ok = T.rules[ci](v); if (ok !== true) errs.push({ r: ri + 1, c: j, m: c.replace(/\*.*$/, '').trim() + ' : ' + ok }); } }); const mi = map[0]; if (mi >= 0 && /matricule/.test(exp[0])) { const v = String(r[mi] ?? '').trim(); if (v && !collabs().some(x => String(x.matricule) === v)) errs.push({ r: ri + 1, c: mi, m: L3('Matricule inconnu dans le SIRH : ', 'Unknown employee ID: ', 'Unbekannte Personalnr.: ') + v }); } });
  return { rows: data.length, cols: head.length, missing, errs: errs.slice(0, 500), errCount: errs.length, tpl: key, other: key !== tplKey(type) };
}

/* ---------------- références dérivées du ticket (façon catalogue de services) ---------------- */
const refs = t => { const n = +String(t.num).replace(/\D/g, '') || 0; return { req: 'REQ' + (n - 58700), ritm: 'RITM' + (n - 27000), catalog: t.kind === 'task' ? L3('Catalogue SIRH', 'HRIS catalog', 'HRIS-Katalog') : '', item: t.kind === 'task' ? 'SIRH Eunomia – ' + L3('Demande catalogue', 'Catalog request', 'Katalogantrag') : 'SIRH Eunomia – ' + L3('Incident', 'Incident', 'Störung'), support: /N1/.test(t.group) ? 'HD SIRH / N1 Support' : 'HD SIRH / N2 ' + (String(t.group).split('.').pop() || ''), sla: 'J+' + Math.ceil((SLA_H[t.prio] || 72) / 24), duration: t.resolvedAt ? Math.max(0, Math.round((new Date(String(t.resolvedAt).replace(' ', 'T')) - new Date(String(t.opened).replace(' ', 'T'))) / 36e5)) + ' h' : '' }; };
const atts = t => { t.att = t.att || []; return t.att; };

/* ---------------- formulaire ticket (façon outil ITSM) ---------------- */
const ic_i = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';
const ic_q = '<span class="hq" aria-hidden="true">?</span>';
const ic_s = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const ic_clip = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.6 8.6a2 2 0 0 1-2.8-2.8L15 7"/></svg>';
const ic_x = '<svg viewBox="0 0 24 24" width="16" height="16" fill="#185ABD"><rect x="2" y="3" width="20" height="18" rx="2"/><path d="M7 8l3.5 4L7 16M17 8l-3.5 4 3.5 4" stroke="#fff" stroke-width="2" fill="none"/></svg>';
const ro = v => `<input class="f ro" readonly value="${esc(v ?? '')}">`;
const row2 = (lab, ctl, o = {}) => `<div class="fr${o.wide ? ' w' : ''}"><label>${o.req ? '<b class="rq">✱</b>' : ''}${esc(lab)}${o.q ? ' ' + ic_q : ''}</label><div class="fv">${ctl}${o.after || ''}</div></div>`;
function detailH(t) {
  const a = asg(t), sl = slaInfo(t), R = refs(t), req = C(t.reqFor), by = C(t.openedBy), mgr = req && C(req.id_manager), closedRo = !OPEN(t.state);
  const opt = (v, l, cur) => `<option value="${esc(v)}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`;
  const tm = team(), types = t.kind === 'task' ? TASK_TYPES : INC_TYPES, D2 = k => dtf[k] != null ? dtf[k] : t[k];
  const files = atts(t), ins = files.filter(f => f.dir === 'in'), outs = files.filter(f => f.dir === 'out');
  const rel = st.ritm ? `<div class="dk-ritm" role="dialog" aria-label="${esc(R.ritm)}"><div class="rh"><b>${esc(L3('Élément demandé', 'Requested Item', 'Angefordertes Element'))}</b><button type="button" class="dk-b sm" data-dk="ritmx">${esc(L3('Fermer', 'Close', 'Schließen'))}</button></div>
    <p class="ma">${esc(L3('Pièces jointes', 'Manage attachments', 'Anhänge'))} (${files.length}) : ${files.slice(0, 3).map(f => `${ic_x} ${esc(f.name)}`).join(' · ') || '—'}</p>
    <div class="g2">${row2(L3('Numéro', 'Number', 'Nummer'), ro(R.ritm))}${row2(L3('Approbation', 'Approval', 'Genehmigung'), `<input class="f ro ok" readonly value="${esc(L3('Approuvé', 'Approved', 'Genehmigt'))}">`)}${row2(L3('Élément', 'Item', 'Element'), ro(R.item))}${row2(L3('Étape', 'Stage', 'Phase'), ro(OPEN(t.state) ? L3('Traitement en cours', 'Service fulfillment process', 'In Bearbeitung') : L3('Terminé', 'Completed', 'Abgeschlossen')))}${row2(L3('Demande', 'Request', 'Anfrage'), ro(R.req))}${row2(L3('État', 'State', 'Status'), ro(stL(t.state)))}${row2(L3('Demandé pour', 'Requested for', 'Angefragt für'), ro(nm(req)), { q: 1 })}${row2(L3('Clôturé', 'Closed', 'Geschlossen'), ro(t.state === 'clo' ? t.updated : ''))}${row2(L3('Entité', 'Company', 'Gesellschaft'), ro(t.entity || ENTITY(req)), { q: 1 })}${row2(L3('Liste de suivi', 'Watch list', 'Beobachter'), ro(t.watch ? nm(user()) : ''), { q: 1 })}${row2(L3('Établissement', 'Location', 'Standort'), ro(LOCATION(req)), { q: 1 })}${row2(L3('Parent', 'Parent', 'Übergeordnet'), ro(''))}${row2(L3('Ouvert le', 'Opened', 'Geöffnet'), ro(t.opened))}${row2(L3('Ouvert par', 'Opened by', 'Geöffnet von'), ro(nm(by)))}</div></div>` : '';
  return `<div class="dk-fh"><button type="button" class="dk-b ic" data-dk="back" aria-label="${esc(L3('Retour', 'Back', 'Zurück'))}">${IC.back}</button><span class="ttl"><small>${esc(t.kind === 'task' ? L3('Tâche de catalogue', 'Catalog Task', 'Katalogaufgabe') : L3('Incident', 'Incident', 'Störung'))}</small><b>${esc(t.num)}</b></span><span class="dk-st" style="color:${ST(t.state).c}">● ${esc(stL(t.state))}</span><span class="dk-st"><span class="dk-sla ${sl.k}"></span>${esc(sl.t)}</span><span class="sp"></span>
    <button type="button" class="dk-b" data-dk="discuss">${esc(L3('Discuter', 'Discuss', 'Diskutieren'))}</button><button type="button" class="dk-b" data-dk="follow" data-id="${t.id}">${esc(t.watch ? L3('Ne plus suivre', 'Unfollow', 'Nicht folgen') : L3('Suivre', 'Follow', 'Folgen'))}</button>${OPEN(t.state) && a != meId() ? `<button type="button" class="dk-b" data-dk="take" data-id="${t.id}">${esc(L3('M’assigner', 'Assign to me', 'Mir zuweisen'))}</button>` : ''}<button type="button" class="dk-b" data-dk="update" data-id="${t.id}">${esc(L3('Mettre à jour', 'Update', 'Aktualisieren'))}</button><button type="button" class="dk-b pri" data-dk="savet" data-id="${t.id}">${esc(L3('Enregistrer', 'Save', 'Speichern'))}</button><a class="dk-b" href="msteams:/l/chat/0/0?users=${encodeURIComponent(req && req.email || '')}" target="_blank" rel="noopener">${esc(L3('Démarrer une conversation Teams', 'Start Microsoft Teams chat', 'Teams-Chat starten'))}</a></div>
  <div class="dk-form2"><div class="col">
    ${row2(L3('Catalogue', 'Catalog', 'Katalog'), ro(R.catalog))}
    ${row2(L3('Numéro', 'Number', 'Nummer'), ro(t.num))}
    ${row2(L3('Demande', 'Request', 'Anfrage'), ro(R.req), { after: `<button type="button" class="dk-ib" data-dk="ritm" title="${esc(L3('Aperçu', 'Preview', 'Vorschau'))}">${ic_i}</button>` })}
    <div class="fr"><label><span class="clip" title="${esc(files.length + L3(' pièce(s) jointe(s)', ' attachment(s)', ' Anhang/Anhänge'))}">${ic_clip}${files.length ? `<i>${files.length}</i>` : ''}</span>${esc(L3('Élément demandé', 'Request item', 'Angefordertes Element'))}</label><div class="fv">${ro(R.ritm)}<button type="button" class="dk-ib${st.ritm ? ' on' : ''}" data-dk="ritm" title="${esc(L3('Aperçu de l’élément demandé', 'Preview requested item', 'Vorschau'))}">${ic_i}</button></div></div>
    ${row2(L3('Délai de résolution', 'Resolve time', 'Lösungszeit'), `<input class="f" data-dkt="resolveTime" value="${esc(D2('resolveTime') || '')}" placeholder="${esc(L3('ex. 2 h', 'e.g. 2h', 'z. B. 2 Std.'))}"${closedRo ? ' readonly' : ''}>`)}
    ${row2(L3('Ouvert par', 'Opened by', 'Geöffnet von'), ro(nm(by)), { q: 1, after: `<a class="dk-ib tm" href="msteams:/l/chat/0/0?users=${encodeURIComponent(by && by.email || '')}" title="Teams" target="_blank" rel="noopener">T</a><button type="button" class="dk-ib" data-dk="who" data-id="${by ? by.id : ''}">${ic_i}</button>` })}
    ${row2(L3('Demandé pour', 'Requested for', 'Angefragt für'), ro(nm(req)), { q: 1, after: `<a class="dk-ib tm" href="msteams:/l/chat/0/0?users=${encodeURIComponent(req && req.email || '')}" title="Teams" target="_blank" rel="noopener">T</a><button type="button" class="dk-ib" data-dk="who" data-id="${req ? req.id : ''}">${ic_i}</button>` })}
  </div><div class="col">
    ${row2(L3('Entité', 'Company', 'Gesellschaft'), ro(t.entity || ENTITY(req)), { q: 1, after: `<button type="button" class="dk-ib" data-dk="noop">${ic_i}</button>` })}
    ${row2(L3('Élément', 'Item', 'Element'), ro(R.item), { after: `<button type="button" class="dk-ib" data-dk="noop">${ic_i}</button>` })}
    ${row2(L3('Établissement', 'Location', 'Standort'), ro(LOCATION(req)), { q: 1, after: `<button type="button" class="dk-ib" data-dk="noop">${ic_i}</button>` })}
    ${row2(L3('Type de support', 'Support Type', 'Supportart'), ro(R.support), { q: 1 })}
    ${row2(L3('Durée de clôture', 'Closure duration', 'Abschlussdauer'), ro(R.duration))}
    ${row2(L3('Courriel du sous-traitant', 'Subcontractor email address', 'E-Mail Subunternehmer'), `<input class="f" data-dkt="subMail" value="${esc(D2('subMail') || '')}"${closedRo ? ' readonly' : ''}>`)}
  </div></div>
  ${rel}
  <div class="dk-form1">
    ${row2(L3('Groupe d’affectation', 'Assignment group', 'Zuweisungsgruppe'), `<select class="f" data-dkt="group"${closedRo ? ' disabled' : ''}>${GROUPS.map(g => opt(g, g, D2('group'))).join('')}</select><span class="dk-ib sq">${ic_s}</span>`, { req: 1, q: 1, after: `<button type="button" class="dk-ib" data-dk="noop">${ic_i}</button>` })}
    ${row2(L3('Sous-traitant', 'Subcontractor email', 'Subunternehmer'), `<select class="f" data-dkt="sub"${closedRo ? ' disabled' : ''}>${['', 'Prestataire paie (externe)', 'Éditeur SIRH – support N3', 'Intégrateur SIRH'].map(x => opt(x, x || '—', D2('sub') || '')).join('')}</select>`)}
    ${row2(L3('Assigné à', 'Assigned to', 'Zugewiesen an'), `<select class="f" data-dkt="assignee"${closedRo ? ' disabled' : ''}>${opt('', '', dtf.assignee != null ? dtf.assignee : a || '')}${tm.map(c => opt(c.id, nm(c), dtf.assignee != null ? dtf.assignee : a || '')).join('')}</select><span class="dk-ib sq">${ic_s}</span>`, { q: 1 })}
    ${row2(L3('Priorité', 'Priority', 'Priorität'), `<select class="f" data-dkt="prio"${closedRo ? ' disabled' : ''}>${[1, 2, 3, 4].map(p => opt(p, prL(p), D2('prio'))).join('')}</select>`, { q: 1 })}
    ${row2(L3('État', 'State', 'Status'), `<select class="f" data-dkt="state">${STATES.map(s => opt(s.k, s[LG()], dtf.state || t.state)).join('')}</select>`)}
    ${row2(L3('Clôturé', 'Closed', 'Geschlossen'), ro(t.state === 'clo' || t.state === 'res' ? (t.resolvedAt || t.updated) : ''))}
    ${row2('SLA/OLA', ro(R.sla))}
  </div>
  <h3 class="dk-vh">${esc(L3('Variables', 'Variables', 'Variablen'))}</h3>
  <div class="dk-vars">
    <div class="vr"><label><b class="rq">✱</b>${esc(L3('Demandé pour', 'Requested For', 'Angefragt für'))} ${ic_q}</label><div class="fv">${ro(nm(req))}<button type="button" class="dk-ib" data-dk="who" data-id="${req ? req.id : ''}">${ic_i}</button></div></div>
    <div class="vr half"><label>${esc(L3('Manager', 'Manager', 'Vorgesetzte/r'))}</label><div class="fv">${ro(nm(mgr))}<button type="button" class="dk-ib" data-dk="who" data-id="${mgr ? mgr.id : ''}">${ic_i}</button></div></div>
    <div class="vr half"><label><b class="rq">✱</b>${esc(t.kind === 'task' ? L3('Type de demande', 'Request Type', 'Anfragetyp') : L3('Catégorie', 'Category', 'Kategorie'))} ${ic_q}</label><div class="fv"><select class="f" data-dkt="type"${closedRo ? ' disabled' : ''}>${types.map(x => opt(x, x, D2('type'))).join('')}</select></div></div>
    <p class="tp"><button type="button" class="lk" data-dk="tpl" data-id="${t.id}">${esc(L3('Modèle disponible ici', 'Template available here', 'Vorlage hier verfügbar'))}</button> · ${esc(L3('fichier Excel à compléter par l’entité', 'Excel file for the entity to fill in', 'Excel-Datei für die Gesellschaft'))}</p>
    <div class="vr"><label>${esc(L3('Commentaires complémentaires', 'Additional comments', 'Zusätzliche Kommentare'))}</label><div class="fv"><textarea class="f ro" readonly rows="4">${esc(t.desc)}</textarea></div></div>
  </div>
  <section class="dk-files" data-dkdrop="${t.id}"><div class="fh"><h3>${ic_clip} ${esc(L3('Fichiers Excel échangés avec l’entité', 'Excel files exchanged with the entity', 'Mit der Gesellschaft ausgetauschte Excel-Dateien'))}</h3><span class="sp"></span>
    <label class="dk-b"><input type="file" data-dkup="in" data-id="${t.id}" accept=".xlsx,.xlsm,.csv" multiple hidden>⤓ ${esc(L3('Recevoir un fichier de l’entité', 'Receive a file from the entity', 'Datei der Gesellschaft empfangen'))}</label>
    <button type="button" class="dk-b pri" data-dk="send" data-id="${t.id}">⤒ ${esc(L3('Envoyer un fichier à l’entité', 'Send a file to the entity', 'Datei an die Gesellschaft senden'))}</button></div>
    <p class="hint">${esc(L3('Glissez-déposez ici les fichiers Excel ou CSV reçus. Chaque fichier est contrôlé à la réception (colonnes obligatoires, formats, matricules connus du SIRH).', 'Drop received Excel or CSV files here. Each file is checked on receipt (required columns, formats, known employee IDs).', 'Excel- oder CSV-Dateien hier ablegen. Jede Datei wird beim Empfang geprüft.'))}</p>
    <div class="fl">${['in', 'out'].map(dir => { const L = dir === 'in' ? ins : outs; return `<div><h4>${esc(dir === 'in' ? L3('Reçus de l’entité', 'Received from the entity', 'Von der Gesellschaft empfangen') : L3('Envoyés à l’entité', 'Sent to the entity', 'An die Gesellschaft gesendet'))} (${L.length})</h4>${L.length ? `<ul>${L.map(f => `<li>${ic_x}<span class="nm"><b>${esc(f.name)}</b><small>${fsize(f.size)} · ${esc(f.at)} · ${esc(f.by)}${f.check ? ' · ' + f.check.rows + L3(' ligne(s)', ' row(s)', ' Zeile(n)') : ''}</small></span>${f.check ? (f.check.missing.length || f.check.errCount ? `<span class="bd ko">${f.check.missing.length ? L3('colonnes manquantes', 'missing columns', 'fehlende Spalten') : f.check.errCount + L3(' anomalie(s)', ' issue(s)', ' Fehler')}</span>` : `<span class="bd ok">${esc(L3('conforme', 'valid', 'gültig'))}</span>`) : ''}<button type="button" class="lk" data-dk="fview" data-id="${t.id}|${f.id}">${esc(L3('voir', 'view', 'ansehen'))}</button><button type="button" class="lk" data-dk="fdl" data-id="${t.id}|${f.id}">${esc(L3('télécharger', 'download', 'herunterladen'))}</button>${!closedRo ? `<button type="button" class="lk dn" data-dk="fdel" data-id="${t.id}|${f.id}">${esc(L3('supprimer', 'delete', 'löschen'))}</button>` : ''}</li>`).join('')}</ul>` : `<p class="em">${esc(dir === 'in' ? L3('Aucun fichier reçu.', 'No file received.', 'Keine Datei empfangen.') : L3('Aucun fichier envoyé.', 'No file sent.', 'Keine Datei gesendet.'))}</p>`}</div>`; }).join('')}</div></section>
  <div class="dk-form1">
    ${row2(L3('Description courte', 'Short description', 'Kurzbeschreibung'), `<input class="f" data-dkt="short" value="${esc(D2('short'))}"${closedRo ? ' readonly' : ''}>`)}
    ${row2(L3('Description', 'Description', 'Beschreibung'), `<textarea class="f" data-dkt="desc" rows="3"${closedRo ? ' readonly' : ''}>${esc(D2('desc'))}</textarea>`)}
    ${row2(L3('Notes de résolution', 'Resolution notes', 'Lösungsnotizen'), `<textarea class="f" data-dkt="resolution" rows="2">${esc(D2('resolution') || '')}</textarea>`)}
    <div class="fr"><label>${esc(st.draft.kind === 'comment' ? L3('Commentaires complémentaires', 'Additional comments', 'Zusätzliche Kommentare') : L3('Notes de travail', 'Work notes', 'Arbeitsnotizen'))}</label><div class="fv col"><textarea class="f wn${st.draft.kind === 'comment' ? ' cm' : ''}" data-dkv="note" rows="3" placeholder="${esc(st.draft.kind === 'comment' ? L3('Commentaires complémentaires (visibles par le demandeur)', 'Additional comments (customer visible)', 'Kommentar (sichtbar)') : L3('Notes de travail', 'Work notes', 'Arbeitsnotizen'))}">${esc(st.draft.note)}</textarea><div class="pr"><label class="ck"><input type="checkbox" data-dk="dkind2"${st.draft.kind === 'comment' ? ' checked' : ''}> ${esc(L3('Commentaires complémentaires (visibles par le demandeur)', 'Additional comments (Customer visible)', 'Zusätzliche Kommentare (sichtbar)'))}</label><button type="button" class="dk-b" data-dk="post" data-id="${t.id}">${esc(L3('Publier', 'Post', 'Veröffentlichen'))}</button></div></div></div>
    <div class="dk-acts2">${OPEN(t.state) ? `<button type="button" class="dk-b" data-dk="setst" data-id="${t.id}" data-v="pend">${esc(L3('Mettre en attente', 'Set pending', 'Auf wartend setzen'))}</button><button type="button" class="dk-b" data-dk="setst" data-id="${t.id}" data-v="res">${esc(L3('Résoudre', 'Resolve', 'Lösen'))}</button>` : t.state === 'res' ? `<button type="button" class="dk-b" data-dk="setst" data-id="${t.id}" data-v="clo">${esc(L3('Clôturer', 'Close', 'Schließen'))}</button><button type="button" class="dk-b" data-dk="setst" data-id="${t.id}" data-v="wip">${esc(L3('Rouvrir', 'Reopen', 'Wieder öffnen'))}</button>` : ''}</div>
  </div>
  <h3 class="dk-vh">${esc(L3('Activités', 'Activities', 'Aktivitäten'))} (${t.journal.length})</h3>
  <ul class="dk-tl">${t.journal.slice().reverse().map(j => `<li class="${j.k}"><small>${esc(j.by)} · ${esc(j.k === 'note' ? L3('Notes de travail', 'Work notes', 'Arbeitsnotizen') : j.k === 'comment' ? L3('Commentaires complémentaires', 'Additional comments', 'Kommentare') : L3('Mise à jour', 'Field changes', 'Änderung'))} · ${esc(j.at)}</small><p>${esc(j.t)}</p></li>`).join('')}</ul>`;
}

/* ---------------- fenêtres : aperçu de fichier, envoi, fiche personne ---------------- */
function fileModalH() {
  const [tid, fid] = String(st.fview || '').split('|'), t = TK(tid), f = t && atts(t).find(x => x.id === fid);
  if (!f) return '';
  const sh = f.sheets || [], cur = Math.min(st.fsheet || 0, Math.max(0, sh.length - 1)), rows = (sh[cur] && sh[cur].rows) || [];
  const bad = new Map(); (f.check && cur === 0 ? f.check.errs : []).forEach(e => bad.set(e.r + '|' + e.c, e.m));
  const W = Math.max(0, ...rows.map(r => r.length));
  return `<div class="bx wide"><h2>${ic_x} ${esc(f.name)}</h2><p style="margin:0 0 10px;color:#475467;font-size:13px">${fsize(f.size)} · ${esc(f.dir === 'in' ? L3('reçu le ', 'received on ', 'empfangen am ') : L3('envoyé le ', 'sent on ', 'gesendet am '))}${esc(f.at)} · ${esc(f.by)}</p>
  ${f.check ? `<div class="chk ${f.check.missing.length || f.check.errCount ? 'ko' : 'ok'}"><b>${esc(L3('Contrôle à la réception', 'Check on receipt', 'Prüfung beim Empfang'))} :</b> ${f.check.other ? esc(L3('modèle reconnu : ', 'template detected: ', 'erkannte Vorlage: ') + f.check.tpl + ' · ') : ''}${f.check.rows} ${esc(L3('ligne(s)', 'row(s)', 'Zeile(n)'))} · ${f.check.missing.length ? esc(L3('colonnes obligatoires absentes : ', 'missing required columns: ', 'fehlende Pflichtspalten: ') + f.check.missing.join(', ')) : f.check.errCount ? f.check.errCount + ' ' + esc(L3('anomalie(s) surlignée(s) en rouge (survolez une cellule pour le détail)', 'issue(s) highlighted in red (hover a cell for details)', 'Fehler rot markiert')) : esc(L3('fichier conforme au modèle', 'file matches the template', 'Datei entspricht der Vorlage'))}</div>` : ''}
  ${sh.length > 1 ? `<div class="sht">${sh.map((s, i) => `<button type="button" class="${i === cur ? 'on' : ''}" data-dk="fsheet" data-id="${i}">${esc(s.name)}</button>`).join('')}</div>` : ''}
  <div class="grid"><table><thead><tr><th></th>${Array.from({ length: W }, (_, i) => `<th>${colL(i)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 300).map((r, ri) => `<tr><th>${ri + 1}</th>${Array.from({ length: W }, (_, ci) => { const m = bad.get(ri + '|' + ci); return `<td${ri === 0 ? ' class="hd"' : m ? ` class="bad" title="${esc(m)}"` : ''}>${esc(r[ci] ?? '')}</td>`; }).join('')}</tr>`).join('')}</tbody></table>${rows.length > 300 ? `<p style="font-size:12px;color:#667085">${esc(L3('Aperçu limité aux 300 premières lignes.', 'Preview limited to the first 300 rows.', 'Vorschau auf 300 Zeilen begrenzt.'))}</p>` : ''}</div>
  ${f.check && f.check.errCount ? `<details class="errs"><summary>${esc(L3('Liste des anomalies', 'List of issues', 'Fehlerliste'))} (${f.check.errCount})</summary><ul>${f.check.errs.slice(0, 100).map(e => `<li>${esc(L3('Ligne ', 'Row ', 'Zeile ') + (e.r + 1) + ' · ' + colL(e.c) + ' : ' + e.m)}</li>`).join('')}</ul></details>` : ''}
  <div class="ft">${f.dir === 'in' ? `<button type="button" data-dk="fret" data-id="${tid}|${fid}">${esc(L3('Préparer le fichier de retour', 'Prepare return file', 'Rückgabedatei vorbereiten'))}</button>` : ''}<button type="button" data-dk="fdl" data-id="${tid}|${fid}">${esc(L3('Télécharger', 'Download', 'Herunterladen'))}</button><button type="button" class="pri" data-dk="mclose">${esc(L3('Fermer', 'Close', 'Schließen'))}</button></div></div>`;
}
function sendModalH() {
  const t = TK(st.send), req = t && C(t.reqFor); if (!t) return '';
  const ins = atts(t).filter(f => f.dir === 'in');
  return `<div class="bx"><h2>${esc(L3('Envoyer un fichier à l’entité', 'Send a file to the entity', 'Datei an die Gesellschaft senden'))}</h2><p style="margin:0 0 12px;color:#475467;font-size:13px">${esc(L3('Destinataire : ', 'Recipient: ', 'Empfänger: '))}<b>${esc(nm(req))}</b> · ${esc(req && req.email || '')} · ${esc(ENTITY(req))}</p>
  <div class="opt3">
    <button type="button" data-dk="sendTpl" data-id="${t.id}"><b>${esc(L3('Modèle de demande à compléter', 'Request template to fill in', 'Vorlage zum Ausfüllen'))}</b><small>${esc(L3('Fichier Excel prêt à remplir pour : ', 'Ready-to-fill Excel file for: ', 'Excel-Vorlage für: ') + t.type)}</small></button>
    <button type="button" data-dk="sendRet" data-id="${t.id}"${ins.length ? '' : ' disabled'}><b>${esc(L3('Fichier de retour traité', 'Processed return file', 'Bearbeitete Rückgabedatei'))}</b><small>${esc(ins.length ? L3('Dernier fichier reçu, avec le statut de traitement de chaque ligne', 'Latest received file with a processing status per row', 'Letzte Datei mit Status je Zeile') : L3('Aucun fichier reçu à retourner', 'No received file to return', 'Keine empfangene Datei'))}</small></button>
    <label class="up"><input type="file" data-dkup="out" data-id="${t.id}" accept=".xlsx,.xlsm,.csv,.pdf,.docx" hidden><b>${esc(L3('Fichier de mon poste', 'File from my computer', 'Datei vom Computer'))}</b><small>${esc(L3('Excel, CSV, PDF ou Word, 1,5 Mo maximum', 'Excel, CSV, PDF or Word, 1.5 MB max', 'Excel, CSV, PDF oder Word, max. 1,5 MB'))}</small></label>
  </div>
  <label class="msg">${esc(L3('Message au demandeur', 'Message to the requester', 'Nachricht an den Anfragenden'))}<textarea data-dksm rows="3">${esc(st.sendMsg ?? L3('Bonjour,\nVous trouverez ci-joint le fichier relatif à votre demande ' + t.num + '.\nCordialement,\nLe Desk SIRH', 'Hello,\nPlease find attached the file for your request ' + t.num + '.\nBest regards,\nHRIS Desk', 'Guten Tag,\nanbei die Datei zu Ihrer Anfrage ' + t.num + '.\nMit freundlichen Grüßen\nHRIS-Desk'))}</textarea></label>
  <div class="ft"><button type="button" data-dk="mclose">${esc(L3('Annuler', 'Cancel', 'Abbrechen'))}</button></div></div>`;
}
function whoModalH() {
  const c = C(st.who); if (!c) return '';
  return `<div class="bx"><h2>${esc(nm(c))}</h2><div class="g2s">${[[L3('Poste', 'Title', 'Stelle'), poste(c)], [L3('Matricule', 'Employee ID', 'Personalnr.'), c.matricule], [L3('E-mail', 'Email', 'E-Mail'), c.email], [L3('Entité', 'Company', 'Gesellschaft'), ENTITY(c)], [L3('Site', 'Location', 'Standort'), c.site], [L3('Département', 'Department', 'Abteilung'), c.code_service], [L3('Manager', 'Manager', 'Vorgesetzte/r'), nm(C(c.id_manager))], [L3('Profil d’accès', 'Access profile', 'Zugriffsprofil'), c.profil_acces]].map(([l, v]) => `<span>${esc(l)}</span><b>${esc(v || '—')}</b>`).join('')}</div><div class="ft">${c.email ? `<a class="lnk" href="mailto:${esc(c.email)}">${esc(L3('Écrire un e-mail', 'Send an email', 'E-Mail schreiben'))}</a>` : ''}<button type="button" class="pri" data-dk="mclose">${esc(L3('Fermer', 'Close', 'Schließen'))}</button></div></div>`;
}

/* ---------------- actions sur les fichiers ---------------- */
const MAXF = 1.5 * 1048576;
async function receiveFiles(tid, list, dir) {
  const t = TK(tid); if (!t) return;
  for (const file of list) {
    if (file.size > MAXF) { toast(file.name + L3(' : fichier trop lourd (1,5 Mo maximum dans cette démonstration).', ': file too large (1.5 MB max).', ': Datei zu groß (max. 1,5 MB).'), 'w'); continue; }
    let sheets = null, check = null;
    if (/\.(xlsx|xlsm|csv)$/i.test(file.name)) { try { sheets = await readWorkbook(file); if (dir === 'in' && sheets[0]) check = validate(sheets[0].rows, t.type); } catch (e) { toast(file.name + L3(' : lecture impossible (fichier .xls ancien format ou endommagé ?). Il est joint sans contrôle.', ': cannot be read (old .xls or damaged?). Attached without check.', ': nicht lesbar. Ohne Prüfung angehängt.'), 'w'); } }
    const f = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: file.name, size: file.size, type: file.type, dir, at: nowS(), by: nm(user()), data: await b64(file), sheets: sheets ? sheets.map(s => ({ name: s.name, rows: s.rows.slice(0, 1000) })) : null, check };
    atts(t).push(f);
    log(t, dir === 'in' ? 'sys' : 'comment', (dir === 'in' ? L3('Fichier reçu de l’entité : ', 'File received from the entity: ', 'Datei empfangen: ') : L3('Fichier envoyé à l’entité : ', 'File sent to the entity: ', 'Datei gesendet: ')) + file.name + (check ? ' · ' + check.rows + L3(' ligne(s), ', ' row(s), ', ' Zeile(n), ') + (check.missing.length ? L3('colonnes manquantes : ', 'missing columns: ', 'fehlende Spalten: ') + check.missing.join(', ') : check.errCount ? check.errCount + L3(' anomalie(s)', ' issue(s)', ' Fehler') : L3('conforme au modèle', 'valid', 'gültig')) : ''));
    if (dir === 'in' && t.state === 'pend') { t.state = 'wip'; log(t, 'sys', L3('État : En attente → En cours (fichier reçu)', 'State: Pending → Work in progress (file received)', 'Status: wartend → in Bearbeitung')); }
    audit('Desk SIRH · ' + t.num + ' · ' + (dir === 'in' ? 'fichier reçu' : 'fichier envoyé') + ' : ' + file.name);
  }
  try { save(); } catch (e) { toast(L3('Stockage du navigateur plein : supprimez d’anciens fichiers.', 'Browser storage full: delete old files.', 'Browserspeicher voll.'), 'w'); }
  st.send = null; if (st.modal === 'send') st.modal = null;
  paint();
}
async function sendGenerated(tid, kind) {
  const t = TK(tid); if (!t) return;
  let blob, name;
  if (kind === 'tpl') { blob = templateBlob(t.type, t); name = 'Modele_' + tplKey(t.type) + '_' + t.num + '.xlsx'; }
  else { const f = atts(t).filter(x => x.dir === 'in').slice(-1)[0]; if (!f || !f.sheets) return toast(L3('Aucun fichier lisible à retourner.', 'No readable file to return.', 'Keine lesbare Datei.'), 'w'); blob = returnBlob(t, f); name = 'Retour_' + t.num + '_' + f.name.replace(/\.(xlsx|xlsm|csv)$/i, '') + '.xlsx'; }
  const file = new File([blob], name, { type: blob.type });
  const msg = String(st.sendMsg ?? '').trim();
  await receiveFiles(tid, [file], 'out');
  if (msg) { log(t, 'comment', msg); save(); }
  const req = C(t.reqFor); download(blob, name);
  toast(L3('Fichier envoyé et téléchargé : joignez-le à votre e-mail si besoin.', 'File sent and downloaded: attach it to your email if needed.', 'Datei gesendet und heruntergeladen.'));
  if (req && req.email) setTimeout(() => { try { window.open('mailto:' + encodeURIComponent(req.email) + '?subject=' + encodeURIComponent('[' + t.num + '] ' + t.short) + '&body=' + encodeURIComponent((msg || '') + '\n\n' + L3('Fichier : ', 'File: ', 'Datei: ') + name), '_blank'); } catch (e) {} }, 400);
  st.sendMsg = null; paint();
}
function returnBlob(t, f) {
  const rows = f.sheets[0].rows, errs = new Map(); (f.check ? f.check.errs : []).forEach(e => { const k = e.r; errs.set(k, (errs.get(k) ? errs.get(k) + ' ; ' : '') + e.m); });
  const out = [rows[0].concat([L3('Statut de traitement', 'Processing status', 'Bearbeitungsstatus'), L3('Commentaire SIRH', 'HRIS comment', 'HRIS-Kommentar')])], style = {};
  rows.slice(1).forEach((r, i) => { const e = errs.get(i + 1); out.push(r.concat([e ? L3('Rejeté – à corriger', 'Rejected – to fix', 'Abgelehnt') : L3('Traité', 'Processed', 'Bearbeitet'), e || L3('Intégré dans Eunomia le ', 'Loaded into Eunomia on ', 'In Eunomia übernommen am ') + nowS().slice(0, 10)])); style[i + 1] = Object.fromEntries([[r.length, e ? 3 : 4], [r.length + 1, e ? 3 : 4]]); });
  const ok = rows.length - 1 - errs.size;
  return xlsxBlob([{ name: L3('Retour', 'Return', 'Rückgabe'), rows: out, style, widths: out[0].map((c, i) => i >= rows[0].length ? 34 : Math.max(14, String(c).length + 4)) }, { name: L3('Synthèse', 'Summary', 'Übersicht'), head: false, widths: [32, 40], rows: [[L3('Ticket', 'Ticket', 'Ticket'), t.num], [L3('Fichier d’origine', 'Original file', 'Originaldatei'), f.name], [L3('Lignes traitées', 'Rows processed', 'Bearbeitete Zeilen'), ok], [L3('Lignes rejetées', 'Rows rejected', 'Abgelehnte Zeilen'), errs.size], [L3('Traité par', 'Processed by', 'Bearbeitet von'), nm(user())], [L3('Date', 'Date', 'Datum'), nowS()]], rowStyle: { 0: 5 } }]);
}

let dtf = {}; // champs du détail en cours de saisie
function insightsH() {
  const T = desk().tickets, open = T.filter(t => OPEN(t.state)), breach = open.filter(t => slaInfo(t).k === 'ko').length;
  const res = T.filter(t => !OPEN(t.state) && t.resolvedAt);
  const byType = {}; open.forEach(t => { byType[t.type] = (byType[t.type] || 0) + 1; });
  const max = Math.max(1, ...Object.values(byType));
  const k = (v, l) => `<div class="dk-kpi"><b>${v}</b><span>${esc(l)}</span></div>`;
  return `<div class="dk-bc"><button type="button" class="dk-b ic" data-dk="ins" aria-label="${esc(L3('Retour', 'Back', 'Zurück'))}">${IC.back}</button><h2>${esc(L3('Indicateurs du desk SIRH', 'HRIS desk insights', 'HRIS-Desk-Kennzahlen'))}</h2></div>
  <div class="dk-kpis">${k(open.length, L3('Tickets ouverts', 'Open tickets', 'Offene Tickets'))}${k(open.filter(t => !asg(t)).length, L3('À assigner', 'To assign', 'Zuzuweisen'))}${k(open.filter(t => asg(t) == meId()).length, L3('Assignés à moi', 'Assigned to me', 'Mir zugewiesen'))}${k(breach, L3('SLA dépassés', 'SLA breached', 'SLA überschritten'))}${k(open.filter(t => t.kind === 'inc' && t.prio <= 2).length, L3('Incidents P1-P2 ouverts', 'Open P1-P2 incidents', 'Offene P1-P2-Störungen'))}${k(open.length ? (open.reduce((s, t) => s + ageDays(t.opened), 0) / open.length).toLocaleString(LOC(), { maximumFractionDigits: 1 }) + ' j' : '—', L3('Âge moyen des tickets ouverts', 'Average age of open tickets', 'Ø Alter offener Tickets'))}${k(res.length, L3('Résolus dans le desk', 'Resolved in the desk', 'Im Desk gelöst'))}</div>
  <div class="dk-card"><h3>${esc(L3('Tickets ouverts par type', 'Open tickets by type', 'Offene Tickets nach Typ'))}</h3><div class="dk-bars">${Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<div><span>${esc(t)}</span><i style="width:${Math.round(100 * n / max)}%"></i><b>${n}</b></div>`).join('') || `<p>${esc(L3('Aucun ticket ouvert.', 'No open tickets.', 'Keine offenen Tickets.'))}</p>`}</div>
  <p style="color:#667085;font-size:12.5px;margin-top:14px">${esc(L3('Délais de résolution cibles : P1 8 h, P2 24 h, P3 3 jours, P4 5 jours. Point vert dans les délais, orange au-delà de 75 % du délai, rouge en dépassement.', 'Target resolution times: P1 8h, P2 24h, P3 3 days, P4 5 days. Green on track, orange above 75% of target, red breached.', 'Zielzeiten: P1 8 Std., P2 24 Std., P3 3 Tage, P4 5 Tage.'))}</p></div>`;
}

/* ---------------- page ---------------- */
function paint() {
  if (!st.open) return;
  if (!isPilot()) { closeDK(); return; }
  ensureCss();
  let o = document.getElementById('eun-dk');
  if (!o) { o = document.createElement('div'); o.id = 'eun-dk'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Desk SIRH'); document.body.appendChild(o); }
  const body = o.querySelector('.dk-body'), sy = body ? body.scrollTop : 0;
  const act = document.activeElement, actK = act && act.getAttribute && (act.getAttribute('data-dkv') || act.getAttribute('data-dkt')), selS = act && act.selectionStart;
  const T = desk().tickets, u = user(), me = meId();
  const cnt = k => T.filter(t => OPEN(t.state) && (k === 'task' ? t.kind === 'task' : k === 'inc' ? t.kind === 'inc' : k === 'mytask' ? t.kind === 'task' && asg(t) == me : t.kind === 'inc' && asg(t) == me)).length;
  const t = st.detail && T.find(x => x.id === st.detail);
  o.innerHTML = `<div class="dk-top">${window.__EUN_MENU ? window.__EUN_MENU.html('dk', {}) : ''}<button type="button" class="dk-logo dk-home" data-dk="home" title="${esc(L3('Retour à la page d’accueil', 'Back to home page', 'Zur Startseite'))}"><i>E</i>EUNOMIA</button><nav><span>${esc(L3('Tout', 'All', 'Alle'))}</span><span>${esc(L3('Favoris', 'Favorites', 'Favoriten'))}</span><span>${esc(L3('Historique', 'History', 'Verlauf'))}</span><span>${esc(L3('Espaces de travail', 'Workspaces', 'Arbeitsbereiche'))}</span></nav><span class="dk-pill">${esc(L3('Desk SIRH', 'HRIS Desk', 'HRIS-Desk'))} ☆</span>
    <span class="dk-sr">${IC.srch}<input type="text" data-dkv="q" value="${esc(st.q)}" placeholder="${esc(L3('Rechercher un ticket', 'Search tickets', 'Tickets suchen'))}" aria-label="${esc(L3('Rechercher un ticket', 'Search tickets', 'Tickets suchen'))}"></span>
    <span class="dk-av" title="${esc(nm(u))}">${esc(((u.prenom || ' ')[0] + (u.nom || ' ')[0]).toUpperCase())}</span></div>
  <div class="dk-hd"><span class="gr">${IC.grid}</span><span style="color:#667085">›</span><h1>${esc(L3('Tickets SIRH', 'HRIS tickets', 'HRIS-Tickets'))}</h1><span class="sp"></span>
    <button type="button" class="dk-b ic" data-dk="refresh" title="${esc(L3('Actualiser', 'Refresh', 'Aktualisieren'))}">${IC.ref}</button>
    <button type="button" class="dk-b ic" data-dk="help" title="${esc(L3('À propos', 'About', 'Info'))}">${IC.info}</button>
    <button type="button" class="dk-b" data-dk="deck">▶ ${esc(L3('Présentation', 'Presentation', 'Präsentation'))}</button>
    <button type="button" class="dk-b" data-dk="ins">${esc(L3('Indicateurs', 'Insights', 'Kennzahlen'))}</button>
    <button type="button" class="dk-b pri" data-dk="new">${IC.plus}${esc(L3('Nouveau ticket', 'New ticket', 'Neues Ticket'))}</button></div>
  <nav class="dk-tabs" role="tablist">${TABS().map(([k, l]) => `<button type="button" role="tab" aria-selected="${st.tab === k && !t && !st.insights}" class="${st.tab === k && !t && !st.insights ? 'on' : ''}" data-dk="tab" data-id="${k}">${esc(l)}<span class="n">${cnt(k)}</span></button>`).join('')}</nav>
  <div class="dk-body">${st.insights ? insightsH() : t ? detailH(t) : panels().map(panelH).join('')}</div>`;
  const nb = o.querySelector('.dk-body'); if (nb) nb.scrollTop = sy;
  if (actK) { const el = o.querySelector(`[data-dkv="${actK}"],[data-dkt="${actK}"]`); if (el) { el.focus(); try { if (selS != null) el.setSelectionRange(selS, selS); } catch (e) {} } }
  paintModal();
}

/* ---------------- création ---------------- */
let nf = {};
function paintModal() {
  let m = document.getElementById('eun-dk-m');
  if (!st.modal || !st.open) { if (m) m.remove(); return; }
  if (!m) { m = document.createElement('div'); m.id = 'eun-dk-m'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.appendChild(m); }
  if (st.modal === 'file') { m.innerHTML = fileModalH(); return; }
  if (st.modal === 'send') { m.innerHTML = sendModalH(); return; }
  if (st.modal === 'who') { m.innerHTML = whoModalH(); return; }
  if (st.modal === 'help') { m.innerHTML = `<div class="bx"><h2>${esc(L3('Desk SIRH', 'HRIS Desk', 'HRIS-Desk'))}</h2><p style="font-size:14px;line-height:1.5;color:#344054">${esc(L3('Cet espace regroupe les demandes et incidents adressés à l’équipe SIRH : habilitations, imports de masse, paramétrage, réorganisations, anomalies. Il n’est visible que des Responsables et Directeurs SIRH. Les tickets de démonstration sont fictifs.', 'This space gathers requests and incidents sent to the HRIS team. Only HRIS managers and directors can see it. Demo tickets are fictitious.', 'Dieser Bereich bündelt Anfragen und Störungen an das HRIS-Team. Nur für die HRIS-Leitung sichtbar. Demo-Tickets sind fiktiv.'))}</p><div class="ft"><button type="button" class="pri" data-dk="mclose">${esc(L3('Fermer', 'Close', 'Schließen'))}</button></div></div>`; return; }
  const kind = nf.kind || 'task', types = kind === 'task' ? TASK_TYPES : INC_TYPES, pool = collabs().filter(actif).sort((a, b) => nm(a).localeCompare(nm(b)));
  m.innerHTML = `<div class="bx"><h2>${esc(L3('Nouveau ticket', 'New ticket', 'Neues Ticket'))}</h2><div class="fm">
  <label>${esc(L3('Nature', 'Kind', 'Art'))}<select data-dkn="kind"><option value="task"${kind === 'task' ? ' selected' : ''}>${esc(L3('Demande (tâche catalogue)', 'Request (catalog task)', 'Anfrage'))}</option><option value="inc"${kind === 'inc' ? ' selected' : ''}>${esc(L3('Incident', 'Incident', 'Störung'))}</option></select></label>
  <label>${esc(L3('Priorité', 'Priority', 'Priorität'))}<select data-dkn="prio">${[1, 2, 3, 4].map(p => `<option value="${p}"${String(nf.prio || 3) === String(p) ? ' selected' : ''}>${esc(prL(p))}</option>`).join('')}</select></label>
  <label class="w">${esc(kind === 'task' ? L3('Type de demande', 'Request type', 'Anfragetyp') : L3('Catégorie', 'Category', 'Kategorie'))}<select data-dkn="type">${types.map(x => `<option${nf.type === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
  <label>${esc(L3('Demandé pour', 'Requested for', 'Angefragt für'))}<select data-dkn="reqFor">${pool.map(c => `<option value="${c.id}"${String(nf.reqFor || meId()) === String(c.id) ? ' selected' : ''}>${esc(nm(c))}</option>`).join('')}</select></label>
  <label>${esc(L3('Groupe d’affectation', 'Assignment group', 'Zuweisungsgruppe'))}<select data-dkn="group">${GROUPS.map(g => `<option${nf.group === g ? ' selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
  <label>${esc(L3('Entité demandeuse', 'Requesting entity', 'Anfragende Gesellschaft'))}<select data-dkn="entity">${ENTITIES.map(e => `<option${(nf.entity || ENTITY(C(nf.reqFor || meId()))) === e ? ' selected' : ''}>${esc(e)}</option>`).join('')}</select></label>
  <label>${esc(L3('Fichier Excel de la demande', 'Request Excel file', 'Excel-Datei der Anfrage'))}<input type="file" data-dknf accept=".xlsx,.xlsm,.csv"><small style="font-weight:400;color:#667085">${nf.fileName ? esc(nf.fileName) : esc(L3('facultatif · contrôlé automatiquement', 'optional · checked automatically', 'optional · automatisch geprüft'))}</small></label>
  <label class="w">${esc(L3('Description courte', 'Short description', 'Kurzbeschreibung'))}<input data-dkn="short" value="${esc(nf.short || '')}"></label>
  <label class="w">${esc(L3('Description', 'Description', 'Beschreibung'))}<textarea data-dkn="desc">${esc(nf.desc || '')}</textarea></label></div>
  <div class="ft"><button type="button" data-dk="mclose">${esc(L3('Annuler', 'Cancel', 'Abbrechen'))}</button><button type="button" class="pri" data-dk="create">${esc(L3('Créer', 'Submit', 'Erstellen'))}</button></div></div>`;
  const f = m.querySelector('[data-dkn="short"]'); if (f && !m.contains(document.activeElement)) f.focus();
}
function createTicket() {
  const kind = nf.kind || 'task', types = kind === 'task' ? TASK_TYPES : INC_TYPES;
  if (!String(nf.short || '').trim()) return toast(L3('La description courte est obligatoire.', 'Short description is required.', 'Kurzbeschreibung ist Pflicht.'), 'w');
  const d = desk(); d.seq = (d.seq || 1613800) + 1;
  const t = { id: kind[0] + d.seq, num: (kind === 'task' ? 'TSK' : 'INC') + (kind === 'task' ? d.seq : d.seq - 520000), kind, type: nf.type || types[0], short: nf.short.trim(), desc: String(nf.desc || '').trim(), state: 'new', prio: +(nf.prio || 3), reqFor: +(nf.reqFor || meId()), openedBy: meId(), group: nf.group || GROUPS[0], assignee: '', opened: nowS(), updated: nowS(), journal: [{ at: nowS(), by: nm(user()), k: 'sys', t: 'Ticket créé' }] };
  if (nf.entity) t.entity = nf.entity;
  d.tickets.push(t); audit('Ticket SIRH créé : ' + t.num + ' · ' + t.short); save();
  if (nf.file) { const fl = nf.file; setTimeout(() => receiveFiles(t.id, [fl], 'in'), 0); }
  st.modal = null; nf = {}; st.tab = kind === 'task' ? 'task' : 'inc'; st.detail = t.id; st.insights = false; dtf = {}; toast(L3('Ticket créé : ', 'Ticket created: ', 'Ticket erstellt: ') + t.num); paint();
}

/* ---------------- actions sur un ticket ---------------- */
const TK = id => desk().tickets.find(t => t.id === id);
function log(t, k, txt) { t.journal.push({ at: nowS(), by: nm(user()), k, t: txt }); t.updated = nowS(); }
function applyFields(t) {
  const ch = [];
  Object.entries(dtf).forEach(([k, v]) => {
    if (k === 'prio') v = +v; if (k === 'assignee') v = v ? +v : '';
    const cur = k === 'assignee' ? (asg(t) || '') : t[k];
    if (String(cur ?? '') === String(v ?? '')) return;
    if (k === 'state') return; // traité à part
    t[k] = v;
    ch.push(k === 'assignee' ? L3('Assigné à : ', 'Assigned to: ', 'Zugewiesen an: ') + (v ? nm(C(v)) : '—') : k === 'prio' ? L3('Priorité : ', 'Priority: ', 'Priorität: ') + prL(v) : k === 'group' ? L3('Groupe : ', 'Group: ', 'Gruppe: ') + v : k === 'type' ? L3('Type : ', 'Type: ', 'Typ: ') + v : k === 'short' ? L3('Description courte modifiée', 'Short description edited', 'Kurzbeschreibung geändert') : k === 'desc' ? L3('Description modifiée', 'Description edited', 'Beschreibung geändert') : '');
  });
  if (ch.filter(Boolean).length) log(t, 'sys', ch.filter(Boolean).join(' · '));
}
function setState(t, k) {
  if (k === t.state) return true;
  if (k === 'res' && !String(dtf.resolution ?? t.resolution ?? '').trim()) { toast(L3('Renseignez les notes de résolution avant de résoudre.', 'Fill in resolution notes before resolving.', 'Bitte Lösungsnotizen ausfüllen.'), 'w'); return false; }
  if (dtf.resolution != null) t.resolution = String(dtf.resolution).trim();
  if (OPEN(k) && !asg(t) && k !== 'new') t.assignee = meId();
  const prev = t.state; t.state = k; if (k === 'res') t.resolvedAt = nowS();
  log(t, 'sys', L3('État : ', 'State: ', 'Status: ') + stL(prev) + ' → ' + stL(k) + (k === 'res' ? ' · ' + t.resolution : ''));
  audit('Ticket ' + t.num + ' : ' + ST(prev).fr + ' → ' + ST(k).fr);
  return true;
}
function saveTicket(id) {
  const t = TK(id); if (!t) return;
  applyFields(t);
  if (dtf.state && !setState(t, dtf.state)) { paint(); return; }
  if (dtf.resolution != null && t.resolution !== String(dtf.resolution).trim()) t.resolution = String(dtf.resolution).trim();
  dtf = {}; save(); toast(L3('Ticket enregistré.', 'Ticket saved.', 'Ticket gespeichert.')); paint();
}

/* ---------------- ouverture / fermeture ---------------- */
function openDK() { if (!isPilot()) return; st.open = true; st.detail = null; st.insights = false; desk(); paint(); }
function closeDK() { st.open = false; st.modal = null; ['eun-dk', 'eun-dk-m'].forEach(id => { const n = document.getElementById(id); if (n) n.remove(); }); }
function csv(p) {
  const rows = [[L3('Numéro', 'Number', 'Nummer'), L3('État', 'State', 'Status'), L3('Priorité', 'Priority', 'Priorität'), L3('Demandé pour', 'Requested for', 'Angefragt für'), L3('Groupe', 'Group', 'Gruppe'), L3('Assigné à', 'Assigned to', 'Zugewiesen an'), L3('Ouvert le', 'Opened', 'Geöffnet'), L3('Type', 'Type', 'Typ'), L3('Description courte', 'Short description', 'Kurzbeschreibung')]].concat(filtered(p).map(t => [t.num, stL(t.state), prL(t.prio), nm(C(t.reqFor)), t.group, asg(t) ? nm(C(asg(t))) : '', t.opened, t.type, t.short]));
  const s = '﻿' + rows.map(r => r.map(v => { v = String(v ?? ''); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\r\n');
  window.__EUN_SAVE('tickets-sirh-' + p.id + '.csv', new Blob([s], { type: 'text/csv;charset=utf-8' }));
}

/* ---------------- événements ---------------- */
document.addEventListener('click', ev => {
  const nav = ev.target.closest('[data-eun-dk]');
  if (nav) { ev.preventDefault(); ev.stopPropagation(); openDK(); return; }
  if (!st.open) return;
  if (ev.target.id === 'eun-dk-m') { st.modal = null; paintModal(); return; }
  const a = ev.target.closest('#eun-dk [data-dk], #eun-dk-m [data-dk]');
  if (!a) { if (st.pop && !ev.target.closest('.dk-pop')) { st.pop = null; paint(); } return; }
  const act = a.getAttribute('data-dk'), id = a.getAttribute('data-id');
  switch (act) {
    case 'close': closeDK(); break;
    case 'home': closeDK(); try { E().S.f = E().S.f || {}; E().go('accueil'); } catch (e) {} break;
    case 'tab': st.tab = id; st.detail = null; st.insights = false; st.pop = null; paint(); break;
    case 'open': st.detail = id; st.insights = false; st.ritm = false; dtf = {}; st.draft = { note: '', kind: 'note' }; paint(); { const b = document.querySelector('#eun-dk .dk-body'); if (b) b.scrollTop = 0; } break;
    case 'back': st.detail = null; dtf = {}; paint(); break;
    case 'refresh': paint(); toast(L3('Listes actualisées.', 'Lists refreshed.', 'Listen aktualisiert.')); break;
    case 'help': st.modal = 'help'; paintModal(); break;
    case 'deck': deckShow(); break;
    case 'ins': st.insights = !st.insights; st.detail = null; paint(); break;
    case 'new': nf = { kind: st.tab === 'inc' || st.tab === 'myinc' ? 'inc' : 'task', reqFor: meId() }; st.modal = 'new'; paintModal(); break;
    case 'mclose': st.modal = null; paintModal(); break;
    case 'create': createTicket(); break;
    case 'sort': st.sort = { k: id, d: st.sort.k === id ? -st.sort.d : (id === 'prio' ? 1 : -1) }; paint(); break;
    case 'fpop': st.pop = st.pop === id ? null : id; paint(); break;
    case 'fcls': st.pop = null; paint(); break;
    case 'fclr': { const [p, k] = id.split('|'); if (st.flt[p]) delete st.flt[p][k]; paint(); break; }
    case 'pg': st.page[id] = +a.getAttribute('data-v'); paint(); break;
    case 'csv': { const p = panels().find(x => x.id === id); if (p) csv(p); break; }
    case 'take': { const t = TK(id); if (!t) break; applyFields(t); t.assignee = meId(); if (t.state === 'new') { t.state = 'wip'; } log(t, 'sys', L3('Assigné à ', 'Assigned to ', 'Zugewiesen an ') + nm(user()) + ' · ' + stL(t.state)); delete dtf.assignee; delete dtf.state; save(); toast(L3('Ticket assigné à vous.', 'Ticket assigned to you.', 'Ticket Ihnen zugewiesen.')); paint(); break; }
    case 'savet': saveTicket(id); break;
    case 'setst': { const t = TK(id); if (!t) break; applyFields(t); if (setState(t, a.getAttribute('data-v'))) { delete dtf.state; delete dtf.resolution; save(); toast(L3('État mis à jour : ', 'State updated: ', 'Status aktualisiert: ') + stL(t.state)); } paint(); break; }
    case 'dkind': st.draft.kind = id; paint(); break;
    case 'dkind2': st.draft.kind = st.draft.kind === 'comment' ? 'note' : 'comment'; paint(); break;
    case 'ritm': st.ritm = !st.ritm; paint(); break;
    case 'ritmx': st.ritm = false; paint(); break;
    case 'noop': break;
    case 'discuss': st.draft.kind = 'comment'; paint(); { const n = document.querySelector('#eun-dk [data-dkv="note"]'); if (n) { n.focus(); n.scrollIntoView({ block: 'center' }); } } break;
    case 'follow': { const t = TK(id); if (!t) break; t.watch = !t.watch; log(t, 'sys', t.watch ? L3('Ajouté à la liste de suivi : ', 'Added to watch list: ', 'Beobachter: ') + nm(user()) : L3('Retiré de la liste de suivi', 'Removed from watch list', 'Beobachtung beendet')); save(); paint(); break; }
    case 'update': saveTicket(id); st.detail = null; paint(); break;
    case 'who': if (id) { st.who = id; st.modal = 'who'; paintModal(); } break;
    case 'tpl': { const t = TK(id); if (!t) break; download(templateBlob(D2t(t, 'type'), t), 'Modele_' + tplKey(D2t(t, 'type')) + '_' + t.num + '.xlsx'); break; }
    case 'send': st.send = id; st.sendMsg = null; st.modal = 'send'; paintModal(); break;
    case 'sendTpl': sendGenerated(id, 'tpl'); break;
    case 'sendRet': sendGenerated(id, 'ret'); break;
    case 'fview': st.fview = id; st.fsheet = 0; st.modal = 'file'; paintModal(); break;
    case 'fsheet': st.fsheet = +id; paintModal(); break;
    case 'fdl': { const [tid, fid] = id.split('|'), t = TK(tid), f = t && atts(t).find(x => x.id === fid); if (f) download(unb64(f.data, f.type), f.name); break; }
    case 'fret': { const [tid] = id.split('|'); st.modal = null; paintModal(); st.send = tid; st.sendMsg = null; sendGenerated(tid, 'ret'); break; }
    case 'fdel': { const [tid, fid] = id.split('|'), t = TK(tid); if (!t) break; if (pendDel !== id) { pendDel = id; toast(L3('Cliquez à nouveau sur « supprimer » pour confirmer.', 'Click “delete” again to confirm.', 'Zum Bestätigen erneut klicken.'), 'w'); setTimeout(() => { if (pendDel === id) pendDel = null; }, 5000); break; } pendDel = null; const f = atts(t).find(x => x.id === fid); t.att = atts(t).filter(x => x.id !== fid); log(t, 'sys', L3('Pièce jointe supprimée : ', 'Attachment deleted: ', 'Anhang gelöscht: ') + (f ? f.name : '')); save(); paint(); break; }
    case 'post': { const t = TK(id); if (!t) break; const txt = String(st.draft.note || '').trim(); if (!txt) { toast(L3('Le message est vide.', 'Message is empty.', 'Nachricht ist leer.'), 'w'); break; } log(t, st.draft.kind, txt); if (st.draft.kind === 'comment' && t.state === 'new') { t.state = 'wip'; if (!asg(t)) t.assignee = meId(); } st.draft.note = ''; save(); paint(); break; }
  }
}, true);
document.addEventListener('input', ev => {
  if (!st.open) return;
  const n = ev.target.closest('#eun-dk-m [data-dkn]'); if (n) { nf[n.getAttribute('data-dkn')] = n.value; return; }
  const sm = ev.target.closest('#eun-dk-m [data-dksm]'); if (sm) { st.sendMsg = sm.value; return; }
  const v = ev.target.closest('#eun-dk [data-dkv]'); if (v) { const k = v.getAttribute('data-dkv'); if (k === 'q') { st.q = v.value; st.page = {}; clearTimeout(qT); qT = setTimeout(paint, 150); } else if (k === 'note') st.draft.note = v.value; return; }
  const t = ev.target.closest('#eun-dk [data-dkt]'); if (t) dtf[t.getAttribute('data-dkt')] = t.value;
});
let qT = null, pendDel = null;
const D2t = (t, k) => dtf[k] != null ? dtf[k] : t[k];
document.addEventListener('dragover', ev => { const z = ev.target.closest && ev.target.closest('#eun-dk [data-dkdrop]'); if (!z) return; ev.preventDefault(); z.classList.add('drag'); });
document.addEventListener('dragleave', ev => { const z = ev.target.closest && ev.target.closest('#eun-dk [data-dkdrop]'); if (z && !z.contains(ev.relatedTarget)) z.classList.remove('drag'); });
document.addEventListener('drop', ev => { const z = ev.target.closest && ev.target.closest('#eun-dk [data-dkdrop]'); if (!z) return; ev.preventDefault(); z.classList.remove('drag'); const fl = [...(ev.dataTransfer && ev.dataTransfer.files || [])]; if (fl.length) receiveFiles(z.getAttribute('data-dkdrop'), fl, 'in'); });
document.addEventListener('change', ev => {
  if (st.open) { const up = ev.target.closest('[data-dkup]'); if (up && up.files && up.files.length) { const dir = up.getAttribute('data-dkup'), tid = up.getAttribute('data-id'), fl = [...up.files]; if (dir === 'out') { const msg = String(st.sendMsg ?? '').trim(); receiveFiles(tid, fl, 'out').then(() => { const t = TK(tid); if (t && msg) { log(t, 'comment', msg); save(); paint(); } }); } else receiveFiles(tid, fl, 'in'); up.value = ''; return; }
    const nfi = ev.target.closest('#eun-dk-m [data-dknf]'); if (nfi && nfi.files && nfi.files[0]) { nf.file = nfi.files[0]; nf.fileName = nf.file.name; return; } }
  if (!st.open) return;
  const n = ev.target.closest('#eun-dk-m [data-dkn]'); if (n) { nf[n.getAttribute('data-dkn')] = n.value; if (n.getAttribute('data-dkn') === 'kind') { nf.type = ''; paintModal(); } return; }
  const f = ev.target.closest('#eun-dk [data-dkf]');
  if (f) { const [p, k] = f.getAttribute('data-dkf').split('|'); st.flt[p] = st.flt[p] || {}; const set = new Set(st.flt[p][k] || []); if (f.checked) set.add(f.value); else set.delete(f.value); st.flt[p][k] = [...set]; st.page[p] = 1; paint(); return; }
  const v = ev.target.closest('#eun-dk [data-dkv="per"]'); if (v) { st.per = +v.value; st.page = {}; paint(); return; }
  const t = ev.target.closest('#eun-dk [data-dkt]'); if (t) dtf[t.getAttribute('data-dkt')] = t.value;
});
document.addEventListener('keydown', ev => {
  if (!st.open || ev.key !== 'Escape') return;
  if (st.modal) { st.modal = null; paintModal(); } else if (st.pop) { st.pop = null; paint(); } else if (st.detail || st.insights) { st.detail = null; st.insights = false; paint(); } else closeDK();
});

/* ---------------- entrée de menu (pilotes SIRH uniquement) ---------------- */
function injectNav() {
  const ok = isPilot(), all = [...document.querySelectorAll('[data-eun-dk]')].filter(x => !x.closest('#eun-dk'));
  all.slice(1).forEach(x => x.remove()); // une seule entrée, dans la rubrique Général
  const cur = all[0] && all[0].isConnected ? all[0] : null;
  if (cur && ok && !document.querySelector('button.nv[data-v="wf"],button.nv[data-v="orga"],button.nv[data-v="accueil"]')) { cur.remove(); return; }
  if (!ok) { if (cur) cur.remove(); if (st.open) closeDK(); return; }
  if (cur) { const sp = cur.querySelector('.dk-lbl'); if (sp) sp.textContent = L3('Tickets SIRH', 'HRIS tickets', 'HRIS-Tickets'); updBadge(cur); return; }
  const navs = [...document.querySelectorAll('button.nv')]; if (!navs.length) return;
  const gen = navs.find(b => b.dataset.v === 'wf') || navs.find(b => b.dataset.v === 'orga') || navs.find(b => b.dataset.v === 'accueil');
  if (!gen) return; // rubrique Général repliée : pas d'entrée ailleurs
  const ref = gen;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'nv'; b.setAttribute('data-eun-dk', '1');
  const ic = ref.querySelector('svg'); if (ic) { const s = document.createElement('span'); s.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 5v12" stroke-dasharray="2 2"/></svg>'; const svg = s.firstChild; svg.setAttribute('class', ic.getAttribute('class') || ''); svg.setAttribute('width', ic.getAttribute('width') || '18'); svg.setAttribute('height', ic.getAttribute('height') || '18'); svg.style.cssText = 'fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round'; b.appendChild(svg); }
  const t = document.createElement('span'); t.className = 'dk-lbl'; t.textContent = L3('Tickets SIRH', 'HRIS tickets', 'HRIS-Tickets'); b.appendChild(t);
  ref.insertAdjacentElement('afterend', b); updBadge(b);
}
function updBadge(b) {
  let n = 0; try { n = desk().tickets.filter(t => OPEN(t.state) && !asg(t)).length; } catch (e) {}
  let p = b.querySelector('.dk-badge'); if (!n) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('span'); p.className = 'dk-badge rx-pill'; p.style.cssText = 'margin-left:auto;background:#D92D20;color:#fff;border-radius:999px;font-size:11px;font-weight:700;padding:1px 7px'; b.appendChild(p); }
  p.textContent = n; p.title = n + L3(' ticket(s) à assigner', ' ticket(s) to assign', ' Ticket(s) zuzuweisen');
}
function boot() {
  if (!window.__EUN) return false;
  if (window.__EUN_MENU) window.__EUN_MENU.onRepaint('dk', () => paint());
  window.addEventListener('eun:render', () => { injectNav(); if (st.open) paint(); });
  new MutationObserver(() => { injectNav(); if (st.open) paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  injectNav();
  return true;
}
if (!boot()) { let n = 0; const t = setInterval(() => { if (boot() || ++n > 100) clearInterval(t); }, 100); }
window.__DK_API = { deck: () => deckDesk(), open: openDK, close: closeDK, canSee: () => isPilot(), pending: () => { try { return desk().tickets.filter(x => OPEN(x.state) && !asg(x)).length; } catch (e) { return 0; } }, version: '1.1' };
})();
