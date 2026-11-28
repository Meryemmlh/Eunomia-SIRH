/* =====================================================================
   Eunomia HR · Ticket Consultants SAP (demandes d’évolution du SIRH par pays et environnement)
   Échanges avec les consultants (SAP SuccessFactors, intégrateur, éditeur)
   sur les anomalies de test, les évolutions et les projets : grille filtrable,
   fiche avec description, commentaires horodatés, pièces jointes, entités
   liées et historique ; campagnes de tests ; tableau de bord.
   Réservé au profil RH. Données dans DB.alm (fictives à l'initialisation).
   ===================================================================== */
(function () {
'use strict';
if (window.__ALM_LOADED) return; window.__ALM_LOADED = true;
const LG = () => { const l = (document.documentElement.lang || 'fr').slice(0, 2); return ['fr', 'en', 'de'].includes(l) ? l : 'fr'; };
const L3 = (fr, en, de) => ({ fr, en, de })[LG()];
const E = () => window.__EUN, DB = () => E().DB;
const user = () => { try { return E().S.user; } catch (e) { return null; } };
const canSee = () => { const u = user(); return !!u && u.profil_acces === 'RH_ADMIN'; };
const collabs = () => { try { return DB().collabs || []; } catch (e) { return []; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const p2 = n => String(n).padStart(2, '0');
const dfr = d => p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear();
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) { toast(L3('Stockage du navigateur plein.', 'Browser storage full.', 'Browserspeicher voll.'), 'w'); } };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: meName(), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };
const meName = () => { const u = user(); return u ? (u.prenom || '') + ' ' + String(u.nom || '').toUpperCase() : ''; };
const meLogin = () => { const u = user(); return u ? 'd' + String(640000 + (+u.id || 0)) : ''; };

/* ---------------- référentiels ---------------- */
const PROJECTS = ['Eunomia_Core_2027', 'Recrutement_International', 'Flux_Paie_Europe', 'Organisation_Postes'];
const TYPES = { fct: L3('Nouvelle fonctionnalité', 'New feature', 'Neue Funktion'), pays: L3('Spécificité pays', 'Country specific', 'Länderspezifisch'), br: L3('Business rule', 'Business rule', 'Business Rule'), wf: L3('Workflow et paramétrage', 'Workflow & configuration', 'Workflow & Konfiguration') };
const TYPE_C = { fct: '#6366F1', pays: '#0EA5E9', br: '#0E7C86', wf: '#D97706' };
const STATUS = ['Demandée', 'En chiffrage', 'Devis à valider', 'En paramétrage', 'En recette', 'En production', 'En attente', 'Refusée'];
const ST_EN = { 'Demandée': 'Requested', 'En chiffrage': 'Estimating', 'Devis à valider': 'Quote to approve', 'En paramétrage': 'Configuring', 'En recette': 'In UAT', 'En production': 'Live', 'En attente': 'On hold', 'Refusée': 'Declined' };
const ST_DE = { 'Demandée': 'Angefragt', 'En chiffrage': 'In Schätzung', 'Devis à valider': 'Angebot prüfen', 'En paramétrage': 'In Konfiguration', 'En recette': 'In Abnahme', 'En production': 'Live', 'En attente': 'Pausiert', 'Refusée': 'Abgelehnt' };
const stL = s => LG() === 'fr' ? s : (LG() === 'de' ? ST_DE : ST_EN)[s] || s;
const CLOSED = s => s === 'En production' || s === 'Refusée';
const RH_TURN = s => s === 'Devis à valider' || s === 'En recette';
const PRIO = ['1 - Urgent', '2 - Moyenne', '3 - Basse'];
const RELEASES = ['R2026.12', 'R2027.01', 'R2027.02', 'R2027.03'];
const ENVS = ['1 - Projet', '2 - Test', '3 - Formation', '4 - Production'];
const DOMAINS = ['Employee Central', 'Recruiting', 'Onboarding', 'Time Off', 'Compensation', 'Performance & Goals', 'Succession', 'Learning', 'People Analytics', 'Intégrations'];
const TOOLS = ['Business rule', 'Workflow', 'Modèle de données / champ', 'Liste de valeurs (picklist)', 'Rôles et droits (RBP)', 'Notification', 'Écran / portlet', 'Rapport', 'Intégration'];
const OBJS = ['Job Information', 'Employment Details', 'Personal Information', 'Compensation Information', 'Position', 'Job Requisition', 'Candidate', 'Time Account', 'Onboarding Process'];
const TRIGS = ['onSave', 'onChange', 'onInit', 'onView', 'onPostSave', L3('Planifiée (job)', 'Scheduled job', 'Geplanter Job')];
const CONSULTANTS = [
  { id: 'ext-elm', nm: 'Élodie MARCHAND', org: L3('Consultante SAP SF Employee Central', 'SAP SF Employee Central consultant', 'SAP-SF-EC-Beraterin') },
  { id: 'ext-jro', nm: 'Julien ROSSI', org: L3('Consultant SAP SF Recruiting & Onboarding', 'SAP SF Recruiting consultant', 'SAP-SF-Recruiting-Berater') },
  { id: 'ext-cng', nm: 'Camille NGUYEN', org: L3('Consultante Time Off & Compensation', 'Time Off & Compensation consultant', 'Time-Off-Beraterin') },
  { id: 'ext-mau', nm: 'Mehdi AUBERT', org: L3('Consultant intégrations et reporting', 'Integration & reporting consultant', 'Integrationsberater') }
];
const who = id => { const c = CONSULTANTS.find(x => x.id === id); if (c) return c.nm; const u = collabs().find(x => 'd' + String(640000 + (+x.id || 0)) === id); return u ? (u.prenom || '') + ' ' + String(u.nom || '').toUpperCase() : id || ''; };
const people = () => CONSULTANTS.map(c => ({ id: c.id, nm: c.nm + ' (' + c.org + ')' })).concat(collabs().filter(c => c.profil_acces === 'RH_ADMIN' || c.code_service === 'RH').filter(c => !c.statut || norm(c.statut) === 'actif').map(c => ({ id: 'd' + String(640000 + (+c.id || 0)), nm: (c.prenom || '') + ' ' + String(c.nom || '').toUpperCase() })));
const consultantOf = it => CONSULTANTS.some(c => c.id === it.assigned) ? it.assigned : ((it.comments.slice().reverse().find(c => CONSULTANTS.some(k => k.id === c.by)) || {}).by || CONSULTANTS[0].id);

/* ---------------- données ---------------- */
function store() {
  const d = DB();
  if (!d.alm || !Array.isArray(d.alm.items)) d.alm = seed();
  migrate(d.alm);
  return d.alm;
}
function seed() {
  const me = meLogin() || 'd640000', items = [], DAY = 864e5, now = Date.now();
  // type, sujet, besoin métier, règle / fonctionnement attendu, critères d'acceptation, module, composant, objet, déclencheur, pays, statut, consultant, priorité, charge (j), il y a (j)
  const S = [
    ['br', 'Alerte J-60 avant la fin des contrats d’alternance', 'Les gestionnaires RH découvrent trop tard la fin des contrats d’alternance et n’ont pas le temps de préparer une proposition d’embauche ou la sortie.', 'Si le type de contrat est « Alternance » et que la date de fin est renseignée, alors envoyer une notification au gestionnaire RH et au manager à J-60 puis à J-30.', 'La notification part à J-60 et J-30, avec le nom de l’alternant, son manager et la date de fin. Aucune notification pour les autres contrats.', 'Employee Central', 'Business rule', 'Employment Details', 'onSave', ['FR', 'ES'], 'En recette', 0, 0, 3, 34],
    ['pays', 'Allemagne : avis du Betriebsrat dans le circuit des mutations', 'En Allemagne, toute mutation ou tout changement de poste doit être soumis à l’avis du comité d’entreprise avant d’être appliqué.', 'Si le pays de l’entité est DE et que l’événement est « Mutation » ou « Changement de poste », alors insérer une étape d’approbation « Betriebsrat » entre le manager et la RH.', 'L’étape apparaît uniquement pour DE, le délégué reçoit la demande, le refus bloque la mutation et l’historique garde l’avis.', 'Employee Central', 'Workflow', 'Job Information', 'onSave', ['DE'], 'En paramétrage', 0, 0, 5, 28],
    ['pays', 'Italie : codice fiscale obligatoire à l’embauche', 'Sans codice fiscale, le dossier ne peut pas partir en paie italienne et les RH le complètent à la main après coup.', 'Rendre l’identifiant national obligatoire pour IT, contrôler le format (16 caractères alphanumériques) et bloquer l’enregistrement si le format est faux.', 'Impossible de valider une embauche IT sans identifiant valide, message d’erreur en italien et en anglais.', 'Employee Central', 'Modèle de données / champ', 'Personal Information', 'onSave', ['IT'], 'Devis à valider', 0, 1, 2, 12],
    ['pays', 'Royaume-Uni : contrôle du Right to Work avant le premier jour', 'Le contrôle du droit au travail doit être tracé avant l’arrivée, sinon l’entreprise s’expose à des sanctions.', 'Ajouter une tâche « Right to Work » dans le parcours d’onboarding GB, avec pièce justificative et date de contrôle, bloquante pour la clôture du parcours.', 'La tâche est créée pour chaque nouvel arrivant GB, le parcours ne se clôture pas sans justificatif.', 'Onboarding', 'Workflow', 'Onboarding Process', TRIGS[5], ['GB'], 'En chiffrage', 1, 0, 0, 6],
    ['fct', 'Parcours d’onboarding dédié aux alternants', 'Les alternants suivent le même parcours que les CDI alors que leurs étapes sont différentes : école, tuteur, rythme d’alternance.', 'Créer un modèle de parcours « Alternance » : accueil, désignation du tuteur, calendrier école, point à un mois, bilan de fin de période d’essai.', 'Le modèle se déclenche automatiquement quand le type de contrat est « Alternance » ; le tuteur reçoit ses tâches.', 'Onboarding', 'Workflow', 'Onboarding Process', 'onPostSave', ['FR', 'ES'], 'En production', 1, 1, 6, 70],
    ['br', 'Fin de période d’essai calculée selon le pays et la catégorie', 'Les RH calculent la fin de période d’essai à la main, avec des erreurs entre pays.', 'Si pays = FR et catégorie = Cadre : date d’embauche + 4 mois ; FR non-cadre : + 2 mois ; DE : + 6 mois ; ES cadre : + 6 mois ; IT : + 6 mois. Le champ reste modifiable par la RH.', 'La date se remplit à l’embauche pour chaque pays du périmètre, avec les bonnes durées, et se recalcule si la catégorie change.', 'Employee Central', 'Business rule', 'Employment Details', 'onChange', ['FR', 'DE', 'ES', 'IT'], 'En recette', 0, 0, 4, 40],
    ['wf', 'Promotion : validation du N+2 avant la RH', 'La politique de promotion impose désormais l’accord du N+2.', 'Ajouter le N+2 comme approbateur dans le workflow « Promotion », avec relance automatique après 5 jours.', 'Le N+2 reçoit la demande, la RH ne la voit qu’après son accord, la relance part à J+5.', 'Employee Central', 'Workflow', 'Job Information', 'onSave', ['FR', 'DE', 'ES', 'IT', 'GB'], 'En paramétrage', 0, 1, 4, 22],
    ['fct', 'Motif de recrutement obligatoire sur les demandes de poste', 'On ne sait pas distinguer remplacements et créations de poste dans le reporting recrutement.', 'Ajouter le champ « Motif » (remplacement, création, surcroît d’activité) obligatoire sur la demande de poste et le remonter dans le rapport recrutement.', 'Champ obligatoire, valeurs traduites, disponible dans le rapport et dans Power BI.', 'Recruiting', 'Modèle de données / champ', 'Job Requisition', 'onSave', ['FR', 'DE', 'ES'], 'Demandée', 1, 2, 0, 2],
    ['pays', 'États-Unis : questionnaire EEO dans le formulaire candidat', 'Le recrutement aux États-Unis doit proposer le questionnaire volontaire EEO, sans qu’il soit visible des recruteurs.', 'Ajouter les listes de valeurs EEO au formulaire candidat US, en réponse facultative, et restreindre leur visibilité au rôle « Conformité ».', 'Le questionnaire n’apparaît que pour les offres US ; les recruteurs ne voient pas les réponses.', 'Recruiting', 'Liste de valeurs (picklist)', 'Candidate', 'onView', ['US'], 'Devis à valider', 1, 1, 3, 9],
    ['wf', 'Masquer la rémunération aux RH de proximité', 'Les RH de proximité n’ont pas à voir le salaire des collaborateurs hors de leur périmètre.', 'Créer un groupe de droits « RH de proximité » sans accès aux portlets Compensation hors population cible.', 'Aucun accès à la rémunération hors périmètre ; accès conservé pour la population cible.', 'Compensation', 'Rôles et droits (RBP)', 'Compensation Information', 'onView', ['FR', 'DE', 'ES', 'IT', 'GB', 'US', 'MA'], 'En attente', 2, 0, 5, 30],
    ['pays', 'Maroc : numéro CNSS et règles de congés locales', 'L’entité marocaine rejoint le SIRH : il manque l’identifiant CNSS et le calcul des congés local.', 'Ajouter le champ CNSS obligatoire pour MA et un plan de congés à 1,5 jour par mois travaillé, majoré selon l’ancienneté.', 'Champ contrôlé, solde de congés calculé chaque mois, majoration appliquée à 5 ans.', 'Time Off', 'Modèle de données / champ', 'Time Account', TRIGS[5], ['MA'], 'En chiffrage', 2, 1, 0, 4],
    ['fct', 'Tableau des effectifs par entité dans People Analytics', 'Les directeurs pays veulent suivre leurs effectifs sans demander d’extraction à la RH.', 'Créer une story People Analytics : effectif, entrées, sorties par entité et par mois, filtrée selon le périmètre de l’utilisateur.', 'Chaque directeur ne voit que son pays ; les chiffres correspondent au rapport mensuel.', 'People Analytics', 'Rapport', 'Job Information', TRIGS[5], ['FR', 'DE', 'ES', 'IT', 'GB', 'US'], 'En paramétrage', 3, 1, 6, 18],
    ['br', 'Manager mis à jour automatiquement lors d’un changement de poste', 'Quand un poste change de rattachement, les collaborateurs gardent l’ancien manager.', 'Sur enregistrement d’un poste, si le poste parent change, alors mettre à jour le manager de l’occupant avec la date d’effet du changement.', 'Le manager de l’occupant est mis à jour à la bonne date ; l’historique garde l’ancien manager.', 'Employee Central', 'Business rule', 'Position', 'onPostSave', ['FR', 'DE', 'ES', 'IT', 'GB', 'US', 'MA'], 'En recette', 0, 1, 2, 26],
    ['wf', 'Congé de naissance : circuit d’approbation simplifié', 'Le congé de naissance passe par trois validations alors qu’il est de droit.', 'Supprimer l’approbation manager pour le type « Congé de naissance » : information du manager et validation RH seule.', 'Le manager est informé sans avoir à valider ; la RH valide ; le solde n’est pas impacté.', 'Time Off', 'Workflow', 'Time Account', 'onSave', ['FR', 'ES'], 'Refusée', 2, 2, 1, 45]
  ];
  S.forEach((x, i) => {
    const [type, summary, desc, regle, crit, domain, tool, obj, trig, countries, status, ci, pi, effort, agoD] = x, cons = CONSULTANTS[ci];
    const d = new Date(now - agoD * DAY); d.setHours(9 + (i % 7), (i * 13) % 60);
    const at = k => new Date(+d + k * DAY).toISOString();
    const lvl = STATUS.indexOf(status);
    const it = { id: 4100 + i * 3 + 2, type, project: i === 7 || i === 8 || i === 3 ? PROJECTS[1] : PROJECTS[0], summary, desc, regle, crit, perim: countries.map(c => c).join(', '), obj, trig, domain, tool, status, prio: PRIO[pi], effort: lvl >= 2 && lvl !== 7 ? effort : '', assigned: cons.id, detectedBy: me, detected: iso(d), release: RELEASES[i % RELEASES.length], start: lvl >= 3 ? iso(new Date(+d + 6 * DAY)) : '', estFix: iso(new Date(+d + (agoD + 25 + (i % 4) * 12) * DAY)), progress: { 'Demandée': 0, 'En chiffrage': 5, 'Devis à valider': 10, 'En paramétrage': 45, 'En recette': 80, 'En production': 100, 'En attente': 30, 'Refusée': 0 }[status], closing: CLOSED(status) ? iso(new Date(now - 3 * DAY)) : '', countries: countries.slice(), deploy: {}, att: [], links: [], hist: [{ at: d.toISOString(), by: who(me), t: L3('Création de la demande', 'Request created', 'Anfrage angelegt') }], comments: [] };
    const fn = cons.nm.split(' ')[0];
    if (lvl >= 1) it.comments.push({ by: cons.id, at: at(1), t: L3('Bonjour,\nBien reçu. Je regarde le paramétrage actuel et je reviens vers vous avec un chiffrage.\n', 'Hello,\nWell received, I will come back with an estimate.\n', 'Hallo,\nerhalten, ich melde mich mit einer Schätzung.\n') + fn });
    if (lvl >= 2 && lvl !== 7) it.comments.push({ by: cons.id, at: at(3), t: L3('Chiffrage : ' + effort + ' jour(s) de paramétrage, recette comprise.\nProposition : livraison en Test sous deux semaines après votre accord, puis Production avec la version ' + it.release + '.', 'Estimate: ' + effort + ' day(s), delivery in Test two weeks after approval.', 'Schätzung: ' + effort + ' Tag(e).') });
    if (lvl >= 3 && lvl <= 6) it.comments.push({ by: me, at: at(4), t: L3('Devis validé, vous pouvez lancer le paramétrage. Merci de commencer par la France.', 'Quote approved, you can start.', 'Angebot freigegeben.') });
    if (lvl === 4 || lvl === 5) it.comments.push({ by: cons.id, at: at(9), t: L3('Le paramétrage est livré en Test pour ' + countries.join(', ') + '. Le classeur de paramétrage est joint. Vous pouvez dérouler la recette.', 'Configuration delivered in Test. You can run UAT.', 'In Test geliefert, Abnahme möglich.') });
    if (lvl === 5) it.comments.push({ by: me, at: at(14), t: L3('Recette OK dans tous les pays, go pour la Production.', 'UAT OK, go for production.', 'Abnahme OK, Go.') });
    if (lvl === 6) it.comments.push({ by: me, at: at(5), t: L3('On met en attente : la direction doit d’abord valider la nouvelle politique de visibilité.', 'On hold pending management decision.', 'Pausiert.') });
    if (lvl === 7) it.comments.push({ by: me, at: at(3), t: L3('Après arbitrage avec le service paie, la demande est abandonnée : le circuit actuel reste obligatoire pour l’instant.', 'Request withdrawn after review.', 'Anfrage zurückgezogen.') });
    if (lvl >= 4 && lvl <= 5) it.att.push({ id: 'a' + i, name: 'parametrage_' + it.id + '.xlsx', size: 48210, type: '', by: cons.id, at: at(9), data: '' });
    if (lvl >= 3) it.hist.push({ at: at(4), by: who(me), t: L3('Statut : Devis à valider → En paramétrage', 'Status: Quote to approve → Configuring', 'Status: Angebot → Konfiguration') });
    countries.forEach((co, j) => ENVS.forEach((e, k) => { let v = 'À tester'; if (k === 2 && j % 3 === 2) v = 'N/A'; else if (lvl === 5) v = 'OK'; else if (lvl === 4) v = k === 0 ? 'OK' : k === 1 ? (j === 1 && i % 2 ? 'KO' : j === 0 ? 'OK' : 'En cours') : 'À tester'; else if (lvl === 3) v = k === 0 ? (j === 0 ? 'En cours' : 'À tester') : 'À tester'; it.deploy[co + '|' + e] = v; }));
    items.push(it);
  });
  const R = n => items[n].id, tests = [];
  const TC = [[0, 'Saisir un contrat d’alternance finissant dans 59 jours', 'Le gestionnaire RH et le manager reçoivent la notification J-60.'], [0, 'Saisir un CDI avec une date de fin', 'Aucune notification n’est envoyée.'], [5, 'Embaucher un cadre en France', 'Fin de période d’essai = date d’embauche + 4 mois.'], [5, 'Embaucher un cadre en Espagne', 'Fin de période d’essai = date d’embauche + 6 mois.'], [5, 'Passer un non-cadre en cadre', 'La date de fin de période d’essai est recalculée.'], [12, 'Changer le poste parent d’un poste occupé', 'Le manager de l’occupant change à la date d’effet.'], [12, 'Consulter l’historique après changement', 'L’ancien manager figure dans l’historique.'], [1, 'Saisir une mutation en Allemagne', 'L’étape Betriebsrat apparaît avant la RH.'], [6, 'Demander une promotion', 'Le N+2 valide avant que la RH ne reçoive la demande.']];
  const res = ['Réussi', 'Réussi', 'Réussi', 'Échec', 'Non exécuté', 'Réussi', 'Non exécuté', 'Non exécuté', 'Non exécuté'];
  TC.forEach((t, i) => { const r0 = res[i], results = {}; if (r0 !== 'Non exécuté') results['FR|2 - Test'] = { s: r0 === 'Échec' ? 'Réussi' : r0, by: me, at: iso(new Date(now - (i + 1) * DAY)) }; if (r0 === 'Échec') results['ES|2 - Test'] = { s: 'Échec', by: me, at: iso(new Date(now - DAY)) }; tests.push({ id: 'T' + (201 + i), set: L3('Recette ', 'UAT ', 'Abnahme ') + RELEASES[0], project: PROJECTS[0], name: t[1], expected: t[2], req: R(t[0]), status: r0, by: r0 === 'Non exécuté' ? '' : me, at: '', results }); });
  return { v: 4, items, tests, seq: 4160, project: PROJECTS[0] };
}

/* ---------------- état ---------------- */

/* ---------------- état ---------------- */
const st = { view: 'list', open: false, nav: 'home', sel: null, tab: 'conv', flt: {}, sort: { k: 'last', d: -1 }, mine: false, closed: false, draft: '', modal: null, nf: {}, testSet: '', q: '', fc: '', fd: '', fp: '', tco: 'FR', tenv: '2 - Test', covT: '', covE: '', chat: (() => { try { return localStorage.getItem('eun_alm_chat') !== '0'; } catch (e) { return true; } })() };
/* ---------------- pays et matrice de déploiement ---------------- */
const COUNTRIES = [['FR', L3('France', 'France', 'Frankreich')], ['DE', L3('Allemagne', 'Germany', 'Deutschland')], ['ES', L3('Espagne', 'Spain', 'Spanien')], ['IT', L3('Italie', 'Italy', 'Italien')], ['GB', L3('Royaume-Uni', 'United Kingdom', 'Vereinigtes Königreich')], ['US', L3('États-Unis', 'United States', 'USA')], ['MA', L3('Maroc', 'Morocco', 'Marokko')]];
const coL = k => (COUNTRIES.find(c => c[0] === k) || [k, k])[1];
const envS = e => e.replace(/^\d - /, '');
const DST = ['À tester', 'En cours', 'OK', 'KO', 'N/A'];
const DST_L = s => ({ 'À tester': L3('À tester', 'To test', 'Zu testen'), 'En cours': L3('En cours', 'In progress', 'Läuft'), 'OK': L3('Validé', 'Validated', 'Validiert'), 'KO': L3('KO', 'Failed', 'Fehler'), 'N/A': L3('Non concerné', 'N/A', 'N/A') })[s] || s;
const DST_C = { 'À tester': ['#F1F5F9', '#475569'], 'En cours': ['#FEF3C7', '#92400E'], 'OK': ['#DCFCE7', '#166534'], 'KO': ['#FEE2E2', '#B91C1C'], 'N/A': ['#fff', '#CBD5E1'] };
const dget = (it, co, env) => (it.deploy || {})[co + '|' + env] || 'À tester';
function migrate(A) {
  if ((A.v || 1) >= 4) return;
  const fresh = seed(), TM = { def: 'fct', evo: 'fct', prj: 'wf' }, SM = { 'Nouveau': 'Demandée', 'Ouvert': 'En chiffrage', 'En correction': 'En paramétrage', 'Corrigé': 'En recette', 'À retester': 'En recette', 'Réouvert': 'En paramétrage', 'Clos': 'En production', 'Rejeté': 'Refusée' };
  const keep = (A.items || []).filter(it => +it.id >= 3960).map(it => Object.assign(it, { type: TM[it.type] || it.type, status: SM[it.status] || it.status, project: fresh.project, countries: it.countries || ['FR'], deploy: it.deploy || {}, regle: it.regle || '', crit: it.crit || '', domain: DOMAINS.includes(it.domain) ? it.domain : DOMAINS[0], tool: TOOLS.includes(it.tool) ? it.tool : TOOLS[0] }));
  keep.forEach((it, i) => { it.id = fresh.seq + 3 * (i + 1); });
  A.items = fresh.items.concat(keep); A.tests = fresh.tests; A.seq = fresh.seq + 3 * (keep.length + 1); A.project = fresh.project; A.v = 4;
}
const depStats = it => { let ok = 0, ko = 0, tot = 0, prod = 0; (it.countries || []).forEach(co => ENVS.forEach(e => { const v = dget(it, co, e); if (v === 'N/A') return; tot++; if (v === 'OK') { ok++; if (e === ENVS[3]) prod++; } if (v === 'KO') ko++; })); return { ok, ko, tot, prod, n: (it.countries || []).length }; };
const coBadges = it => (it.countries || []).map(co => { const p = dget(it, co, ENVS[3]), t = dget(it, co, ENVS[1]); const c = p === 'OK' ? DST_C.OK : t === 'KO' || p === 'KO' ? DST_C.KO : t === 'OK' ? DST_C['En cours'] : DST_C['À tester']; return `<span class="cs-co" style="background:${c[0]};color:${c[1]}" title="${esc(coL(co) + ' · Test : ' + DST_L(t) + ' · Production : ' + DST_L(p))}">${co}</span>`; }).join('');
function depH(it) {
  const S = depStats(it);
  return `<div class="dep-top"><div><b>${S.ok}</b>/${S.tot} ${esc(L3('étapes validées', 'steps validated', 'Schritte validiert'))}</div><div><b>${S.prod}</b>/${S.n} ${esc(L3('pays en production', 'countries live', 'Länder live'))}</div><div><b style="color:${S.ko ? '#B91C1C' : '#0F2A4C'}">${S.ko}</b> ${esc(L3('KO à traiter', 'failures', 'Fehler'))}</div></div>
  <p class="dep-help">${esc(L3('Chaque case suit la demande dans un pays et un environnement : paramétrée en Projet, recettée en Test, montrée en Formation, puis activée en Production. Un clic fait avancer l’état ; la Production ne se valide qu’après la recette en Test du même pays.', 'Click a cell to move the test status for that country and environment. Production can only be validated once Test is validated in the same country.', 'Zelle anklicken, um den Status zu ändern.'))}</p>
  <div class="dep-co">${COUNTRIES.map(([k, l]) => `<button type="button" class="chip${(it.countries || []).includes(k) ? ' on' : ''}" data-al="dco" data-id="${k}" aria-pressed="${(it.countries || []).includes(k)}">${k} · ${esc(l)}</button>`).join('')}</div>
  ${(it.countries || []).length ? `<table class="dep"><thead><tr><th>${esc(L3('Pays', 'Country', 'Land'))}</th>${ENVS.map(e => `<th>${esc(envS(e))}</th>`).join('')}</tr></thead><tbody>${it.countries.map(co => `<tr><th><span class="cs-co">${co}</span> ${esc(coL(co))}</th>${ENVS.map(e => { const v = dget(it, co, e), c = DST_C[v]; return `<td><button type="button" class="dc" style="background:${c[0]};color:${c[1]}${v === 'N/A' ? ';border-style:dashed' : ''}" data-al="dcell" data-id="${co}|${e}" title="${esc(coL(co) + ' · ' + envS(e))}">${v === 'OK' ? '✓ ' : v === 'KO' ? '✕ ' : ''}${esc(DST_L(v))}</button>${v === 'KO' ? `<button type="button" class="lk dn" style="font-size:11.5px;margin-top:3px" data-al="dkodef" data-id="${co}|${e}">🐞 ${esc(L3('Renvoyer au consultant', 'Send back to consultant', 'An Berater zurück'))}</button>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>
  <div class="dep-lg">${DST.map(s => `<span><i style="background:${DST_C[s][0]};border-color:${DST_C[s][1]}"></i>${esc(DST_L(s))}</span>`).join('')}</div>` : `<p class="empty">${esc(L3('Choisissez les pays concernés par cette demande.', 'Choose the countries in scope.', 'Länder wählen.'))}</p>`}`;
}
function covH() {
  const A = store(); let L = A.items.filter(x => x.project === A.project && (st.closed || !CLOSED(x.status)) && (!st.covT || x.type === st.covT));
  const env = st.covE || '';
  const head = `<div class="cs-bar" style="padding:0 0 12px;border:0">${[['', L3('Toutes les demandes', 'All requests', 'Alle Anfragen')]].concat(Object.entries(TYPES)).map(([k, l]) => `<button type="button" class="chip${(st.covT || '') === k ? ' on' : ''}" data-al="covt" data-id="${k}">${esc(l)}</button>`).join('')}<span class="chip"><select data-al-cove aria-label="${esc(L3('Environnement', 'Environment', 'Umgebung'))}"><option value="">${esc(L3('Tous les environnements', 'All environments', 'Alle Umgebungen'))}</option>${ENVS.map(e => `<option value="${esc(e)}"${env === e ? ' selected' : ''}>${esc(envS(e))}</option>`).join('')}</select></span><button type="button" class="chip${st.closed ? ' on' : ''}" data-al="chipclosed">${esc(L3('Inclure les clos', 'Include closed', 'Geschlossene'))}</button></div>`;
  const E2 = env ? [env] : ENVS;
  const heat = COUNTRIES.map(([co, l]) => { const cells = E2.map(e => { const I = L.filter(it => (it.countries || []).includes(co) && dget(it, co, e) !== 'N/A'), ok = I.filter(it => dget(it, co, e) === 'OK').length, ko = I.filter(it => dget(it, co, e) === 'KO').length, p = I.length ? ok / I.length : null; return `<td><span class="hm" style="background:${p == null ? '#F8FAFC' : `rgba(14,124,134,${.12 + p * .78})`};color:${p != null && p > .55 ? '#fff' : '#0F2A4C'}" title="${esc(l + ' · ' + envS(e) + ' : ' + ok + '/' + I.length + L3(' validés', ' validated', ' validiert') + (ko ? ' · ' + ko + ' KO' : ''))}">${p == null ? '—' : Math.round(p * 100) + ' %'}${ko ? `<em>${ko} KO</em>` : ''}</span></td>`; }).join(''); return `<tr><th><span class="cs-co">${co}</span> ${esc(l)}</th>${cells}</tr>`; }).join('');
  const mat = L.length ? `<div class="card" style="overflow:auto"><h4>${esc(L3('Détail par sujet', 'Detail by topic', 'Detail je Thema'))}</h4><table class="cov"><thead><tr><th rowspan="2">${esc(L3('Sujet', 'Topic', 'Thema'))}</th>${COUNTRIES.map(c => `<th colspan="${E2.length}" class="cg">${c[0]}</th>`).join('')}</tr><tr>${COUNTRIES.map(() => E2.map(e => `<th class="ce" title="${esc(envS(e))}">${esc(({ '1 - Projet': 'PJ', '2 - Test': 'TS', '3 - Formation': 'FO', '4 - Production': 'PR' })[e] || envS(e).slice(0, 2))}</th>`).join('')).join('')}</tr></thead><tbody>${L.map(it => `<tr><td class="ct"><button type="button" class="lk" data-al="godep" data-id="${it.id}">#${it.id}</button> ${esc(it.summary)}<br><small>${pill(it.status)} · ${esc(it.release || '')} · ${esc(who(it.assigned))}</small></td>${COUNTRIES.map(([co], ci) => E2.map((e, ei) => { const inS = (it.countries || []).includes(co), v = inS ? dget(it, co, e) : null, c = v ? DST_C[v] : null; return `<td class="${ei === 0 ? 'cgl' : ''}">${inS ? `<button type="button" class="sq" style="background:${c[0]};border-color:${c[1]}" data-al="dcellx" data-id="${it.id}|${co}|${e}" title="${esc(coL(co) + ' · ' + envS(e) + ' : ' + DST_L(v))}">${v === 'OK' ? '✓' : v === 'KO' ? '✕' : v === 'En cours' ? '…' : ''}</button>` : '<span class="sq0"></span>'}</td>`; }).join('')).join('')}</tr>`).join('')}</tbody></table><div class="dep-lg">${DST.map(s => `<span><i style="background:${DST_C[s][0]};border-color:${DST_C[s][1]}"></i>${esc(DST_L(s))}</span>`).join('')}<span><i style="background:#fff;border-color:#EEF2F7"></i>${esc(L3('Pays hors périmètre', 'Out of scope', 'Nicht im Umfang'))}</span></div></div>` : `<p class="empty">${esc(L3('Aucun sujet.', 'No topic.', 'Keine Themen.'))}</p>`;
  return `<div class="dash">${head}<div class="cards" style="grid-template-columns:minmax(0,1fr)"><div class="card"><h4>${esc(L3('Taux de validation par pays et par environnement', 'Validation rate by country and environment', 'Validierungsquote je Land und Umgebung'))}</h4><table class="heat"><thead><tr><th></th>${E2.map(e => `<th>${esc(envS(e))}</th>`).join('')}</tr></thead><tbody>${heat}</tbody></table></div>${mat}</div></div>`;
}
const GEO_CSS = `#eun-alm .cs-ty{font-size:11px;font-weight:700;padding:1px 7px;border-radius:6px;color:var(--c);background:color-mix(in srgb,var(--c) 12%,#fff);white-space:nowrap}
#eun-alm .cs-turn{font-size:10.5px;font-weight:800;padding:1px 7px;border-radius:999px;background:#DB2777;color:#fff;text-transform:uppercase;letter-spacing:.03em}
#eun-alm .cs-mod{font-size:11.5px;color:#64748B;margin-left:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eun-alm .cs-act{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 4px;padding:8px 12px;border-radius:10px;background:#F1F5F9;color:#334155;font-size:13px}
#eun-alm .cs-act.me{background:#FDF2F8;color:#9D174D;box-shadow:inset 3px 0 0 #DB2777}
#eun-alm .cs-act span{flex:1;min-width:200px}
#eun-alm .cs-split.one{grid-template-columns:1fr!important}#eun-alm .cs-split.one .cs-list{border-right:0}#eun-alm .cs-split.one .cs-card.on{background:transparent;box-shadow:none}
#eun-alm .cs-x{font-size:15px;font-weight:700}
#eun-alm .chat-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:-4px 0 14px;padding-bottom:10px;border-bottom:1px solid #EEF2F7;color:#0F2A4C}
#eun-alm .cs-chatbtn{margin-left:auto!important;align-self:center;display:inline-flex!important;width:auto!important;border:1px solid #CBD5E1!important;background:#fff!important;color:#0F2A4C!important;border-radius:999px!important;padding:5px 12px!important;font-weight:600;font-size:12.5px;cursor:pointer;margin-bottom:6px!important}
#eun-alm .cs-chatbtn:hover{background:#F1F5F9!important}
#eun-alm .chat-off{display:flex;gap:16px;align-items:center;background:#F8FAFC;border:1px dashed #CBD5E1;border-radius:12px;padding:14px 16px;color:#334155}#eun-alm .chat-off div{flex:1;min-width:0}#eun-alm .chat-off p{margin:4px 0 0;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eun-alm .spec{display:grid;gap:14px}#eun-alm .spec label{display:flex;flex-direction:column;gap:4px;font-weight:700;color:#0F2A4C;font-size:13px}#eun-alm .spec small{font-weight:400;color:#64748B}
#eun-alm .spec textarea{width:100%;min-height:96px;border:1px solid #CBD5E1;border-radius:12px;padding:10px 12px;line-height:1.5;resize:vertical;font-weight:400;color:#0F172A}
#eun-alm .spec textarea:focus{outline:2px solid #0E7C86;border-color:transparent}
#eun-alm-m .tp{flex-wrap:wrap}#eun-alm-m .tp button{min-width:150px}
#eun-alm .cs-co{display:inline-block;font-size:10.5px;font-weight:700;padding:1px 5px;border-radius:5px;background:#F1F5F9;color:#334155;margin-right:3px;letter-spacing:.02em}
#eun-alm .dep-top{display:flex;gap:10px;margin-bottom:10px}#eun-alm .dep-top div{flex:1;background:#F8FAFC;border:1px solid #EEF2F7;border-radius:12px;padding:10px 12px;color:#64748B;font-size:13px}#eun-alm .dep-top b{font-size:22px;color:#0F2A4C}
#eun-alm .dep-help{color:#64748B;font-size:12.5px;margin:0 0 10px}
#eun-alm .dep-co{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
#eun-alm table.dep{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:6px}#eun-alm table.dep thead th:first-child{width:170px}#eun-alm table.dep th{text-align:left;font-size:12px;color:#64748B;font-weight:600;white-space:nowrap}
#eun-alm table.dep td{vertical-align:top}
#eun-alm .dc{width:100%;border:1px solid #E2E8F0;border-radius:10px;padding:9px 6px;font-weight:700;font-size:12.5px;cursor:pointer}
#eun-alm .dc:hover{filter:brightness(.96);box-shadow:0 0 0 2px #0E7C86}
#eun-alm .dep-lg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:#64748B;margin-top:10px}#eun-alm .dep-lg i{display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid;margin-right:5px;vertical-align:-2px}
#eun-alm table.heat{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:6px}#eun-alm table.heat thead th:first-child{width:170px}#eun-alm table.heat th{font-size:12px;color:#64748B;text-align:left;font-weight:600;padding-right:12px}
#eun-alm .hm{display:flex;flex-direction:column;align-items:center;justify-content:center;height:48px;border-radius:10px;font-weight:700}#eun-alm .hm em{font-style:normal;font-size:10.5px;font-weight:700;background:#FEE2E2;color:#B91C1C;border-radius:999px;padding:0 6px;margin-top:2px}
#eun-alm table.cov{border-collapse:collapse;font-size:12.5px}#eun-alm table.cov th{font-size:11.5px;color:#64748B;font-weight:600;padding:4px 2px}
#eun-alm table.cov .cg{border-left:2px solid #E2E8F0}#eun-alm table.cov td.cgl{border-left:2px solid #E2E8F0}
#eun-alm table.cov td{padding:6px 2px;border-bottom:1px solid #F1F5F9;text-align:center}#eun-alm table.cov td.ct{text-align:left;min-width:260px;max-width:340px;padding-right:12px}#eun-alm table.cov td.ct small{color:#64748B}
#eun-alm .sq{width:22px;height:22px;border-radius:6px;border:1px solid;cursor:pointer;font-size:11px;font-weight:700;padding:0;color:#0F2A4C}
#eun-alm .sq0{display:inline-block;width:22px;height:22px;border-radius:6px;border:1px solid #F1F5F9}
#eun-alm .tsel{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
#eun-alm .tres{display:flex;gap:4px;flex-wrap:wrap}#eun-alm-m .btn{border:1px solid #CBD5E1;background:#fff;color:#0F2A4C;padding:6px 12px;cursor:pointer;font:600 13px 'IBM Plex Sans',system-ui,sans-serif}
#eun-alm .tres span{font-size:10.5px;font-weight:700;border-radius:5px;padding:1px 5px}`;

// navigation
const NAV = () => [['home', L3('Toutes les demandes', 'All requests', 'Alle Anfragen')], ['fct', L3('Fonctionnalités', 'Features', 'Funktionen')], ['pays', L3('Spécificités pays', 'Country specifics', 'Länderspezifika')], ['br', L3('Business rules', 'Business rules', 'Business Rules')], ['wf', L3('Workflows et paramétrage', 'Workflows & config', 'Workflows')], ['test', L3('Recette', 'Testing', 'Abnahme')], ['cov', L3('Couverture pays', 'Country coverage', 'Länderabdeckung')], ['dash', L3('Pilotage', 'Overview', 'Steuerung')]];
const COLS = () => [['id', 'ID'], ['type', L3('Type', 'Type', 'Typ')], ['summary', L3('Demande', 'Request', 'Anfrage')], ['status', L3('Statut', 'Status', 'Status')], ['prio', L3('Priorité', 'Priority', 'Priorität')], ['assigned', L3('Consultant', 'Consultant', 'Berater')], ['detectedBy', L3('Demandé par', 'Requested by', 'Angefragt von')], ['domain', L3('Module', 'Module', 'Modul')], ['tool', L3('Composant', 'Component', 'Komponente')], ['obj', L3('Objet', 'Object', 'Objekt')], ['trig', L3('Déclencheur', 'Trigger', 'Auslöser')], ['countries', L3('Pays', 'Countries', 'Länder')], ['effort', L3('Charge (j)', 'Effort (d)', 'Aufwand (T)')], ['release', L3('Version cible', 'Target release', 'Zielrelease')], ['detected', L3('Demandé le', 'Requested on', 'Angefragt am')], ['estFix', L3('Échéance', 'Due', 'Fällig')], ['closing', L3('Clôturé le', 'Closed on', 'Geschlossen am')], ['lastc', L3('Dernier message', 'Last message', 'Letzte Nachricht')], ['desc', L3('Besoin métier', 'Business need', 'Bedarf')], ['regle', L3('Règle attendue', 'Expected rule', 'Erwartete Regel')], ['crit', L3('Critères d’acceptation', 'Acceptance criteria', 'Abnahmekriterien')]];
const cellVal = (it, k) => k === 'assigned' || k === 'detectedBy' ? who(it[k]) : k === 'lastc' ? (it.comments.length ? who(it.comments[it.comments.length - 1].by) + ' : ' + it.comments[it.comments.length - 1].t.replace(/\s+/g, ' ').slice(0, 80) : '') : k === 'detected' || k === 'closing' || k === 'estFix' ? (it[k] ? dfr(new Date(it[k] + 'T12:00')) : '') : k === 'status' ? stL(it[k]) : k === 'type' ? TYPES[it.type] || it.type : k === 'countries' ? (it.countries || []).join(', ') : it[k] ?? '';
const lastAt = it => { const c = it.comments[it.comments.length - 1], h = it.hist[it.hist.length - 1]; return Math.max(c ? +new Date(c.at) : 0, h ? +new Date(h.at) : 0, +new Date(it.detected + 'T09:00')); };
const myTurn = it => RH_TURN(it.status) || it.status === 'Demandée' && !it.comments.length || (() => { const c = it.comments[it.comments.length - 1]; return !!c && CONSULTANTS.some(k => k.id === c.by) && !CLOSED(it.status); })();
const typeTag = t => `<span class="cs-ty" style="--c:${TYPE_C[t] || '#64748B'}">${esc(TYPES[t] || t)}</span>`;
function rows() {
  const A = store(), me = meLogin(), q = norm(st.q || '');
  let L = A.items.filter(it => it.project === A.project && (st.nav === 'home' || it.type === st.nav));
  if (st.mine) L = L.filter(myTurn);
  if (st.fco) L = L.filter(it => (it.countries || []).includes(st.fco));
  if (!st.closed) L = L.filter(it => !CLOSED(it.status));
  if (st.fc) L = L.filter(it => it.assigned === st.fc || it.detectedBy === st.fc);
  if (st.fd) L = L.filter(it => it.domain === st.fd);
  if (st.fp) L = L.filter(it => it.prio === st.fp);
  if (q) L = L.filter(it => norm([it.id, it.summary, it.desc, it.regle, who(it.assigned), it.domain, it.tool, it.obj, (it.countries || []).join(' '), it.release].join(' ')).includes(q));
  return L.sort((a, b) => st.sort.k === 'prio' ? a.prio.localeCompare(b.prio) || lastAt(b) - lastAt(a) : st.sort.k === 'id' ? b.id - a.id : st.sort.k === 'due' ? String(a.estFix || '9').localeCompare(String(b.estFix || '9')) : lastAt(b) - lastAt(a));
}
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); if (m < 60) return L3('il y a ', '', 'vor ') + Math.max(1, m) + ' min' + L3('', ' ago', ''); const h = Math.round(m / 60); if (h < 24) return L3('il y a ', '', 'vor ') + h + ' h' + L3('', ' ago', ''); const d = Math.round(h / 24); return d < 30 ? L3('il y a ', '', 'vor ') + d + L3(' j', 'd ago', ' T') : dfr(new Date(t)); };
const initials = n => String(n || '?').split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase();
const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const av = (id, sz = 32) => { const n = who(id), ext = CONSULTANTS.some(c => c.id === id); return `<span class="cs-av${ext ? ' ext' : ''}" style="width:${sz}px;height:${sz}px;font-size:${Math.round(sz * .36)}px;${ext ? '' : `background:hsl(${hue(n)} 55% 90%);color:hsl(${hue(n)} 45% 30%)`}" title="${esc(n)}">${esc(initials(n))}</span>`; };
const ST_C = { 'Demandée': '#98A2B3', 'En chiffrage': '#53B1FD', 'Devis à valider': '#F79009', 'En paramétrage': '#2E90FA', 'En recette': '#1F4E8C', 'En production': '#12B76A', 'En attente': '#D0D5DD', 'Refusée': '#667085' };
const pill = s => `<span class="cs-st" style="--c:${ST_C[s] || '#64748B'}">${esc(stL(s))}</span>`;
const prioTag = p => `<span class="cs-pr p${p[0]}">${esc(p.replace(/^\d - /, ''))}</span>`;
const fmtDT = s => { const d = new Date(s); return isNaN(d) ? '' : dfr(d) + ' · ' + p2(d.getHours()) + 'h' + p2(d.getMinutes()); };

/* ---------------- styles (charte propre à l'espace consultants) ---------------- */
const CSS = `#eun-alm{position:fixed;inset:0;z-index:77;display:flex;flex-direction:column;background:#F5F7FB;font-family:'IBM Plex Sans',system-ui,sans-serif;font-size:14px;color:#0F172A}
#eun-alm *{box-sizing:border-box}#eun-alm button,#eun-alm input,#eun-alm select,#eun-alm textarea{font-family:inherit;font-size:inherit}
#eun-alm .cs-hd{display:flex!important;flex-direction:row!important;align-items:center;gap:14px;padding:10px 18px;background:#fff;border-bottom:1px solid #E2E8F0;flex:none}
#eun-alm .cs-hd .em-btn{background:#fff;color:#0F2A4C;border:1px solid #CBD5E1;border-radius:10px;width:40px;height:40px}
#eun-alm .cs-logo{display:flex;align-items:center;gap:10px;border:0;background:transparent;cursor:pointer;padding:4px 8px;border-radius:10px;color:#0F2A4C;font-weight:800;font-size:18px}
#eun-alm .cs-logo:hover{background:#F1F5F9}
#eun-alm .cs-logo i{width:32px;height:32px;border-radius:9px;background:#0F2A4C;color:#FFC72C;display:grid;place-items:center;font-style:normal;font-size:16px}
#eun-alm .cs-tt{display:flex;flex-direction:column;line-height:1.2;border-left:1px solid #E2E8F0;padding-left:14px}
#eun-alm .cs-tt{white-space:nowrap;min-width:0}#eun-alm .cs-tt small{overflow:hidden;text-overflow:ellipsis}#eun-alm .cs-tt b{font-size:16px}#eun-alm .cs-tt small{color:#64748B;font-size:12.5px}
#eun-alm .cs-sp{flex:1}
#eun-alm .cs-prj{display:flex;align-items:center;gap:6px;background:#F1F5F9;border-radius:999px;padding:4px 6px 4px 12px;font-size:13px;color:#475569}
#eun-alm .cs-prj select{border:0;background:#fff;border-radius:999px;padding:5px 10px;font-weight:600;color:#0F2A4C;cursor:pointer}
#eun-alm .cs-srch{position:relative;width:300px;flex:0 1 300px;min-width:180px}
#eun-alm .cs-srch input{width:100%;border:1px solid #CBD5E1;border-radius:10px;padding:9px 12px 9px 34px;background:#F8FAFC}
#eun-alm .cs-srch input:focus{outline:2px solid #0E7C86;background:#fff}
#eun-alm .cs-srch svg{position:absolute;left:11px;top:11px;width:15px;height:15px;stroke:#64748B;fill:none;stroke-width:2}
#eun-alm .cs-new{white-space:nowrap;flex:none;border:0;background:#0E7C86;color:#fff;border-radius:10px;padding:9px 16px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#eun-alm .cs-new:hover{background:#0B6870}
#eun-alm .cs-nav{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:stretch!important;gap:0!important;width:auto!important;height:auto!important;position:static!important;background:#fff!important;border-bottom:1px solid #E2E8F0;padding:0 16px!important;margin:0!important;flex:none;overflow-x:auto;overflow-y:hidden}
#eun-alm .cs-nav>button{display:inline-flex!important;flex:none!important;flex-direction:row!important;width:auto!important;min-width:0!important;height:auto!important;margin:0!important;align-items:center!important;gap:7px;border:0!important;border-radius:0!important;border-bottom:3px solid transparent!important;background:transparent!important;padding:11px 16px 9px!important;font-weight:500!important;font-size:13.5px!important;color:#334155!important;cursor:pointer;white-space:nowrap!important;text-align:left!important;box-shadow:none!important}
#eun-alm .cs-nav>button:hover{background:#F1F5F9!important}
#eun-alm .cs-nav>button.on{border-bottom-color:#0E7C86!important;color:#0F2A4C!important;font-weight:700!important;background:#F8FAFC!important}
#eun-alm .cs-nav .n{display:inline-block!important;background:#E2E8F0;color:#334155;border-radius:999px;padding:0 7px;font-size:11.5px;font-weight:600;line-height:18px}
#eun-alm .cs-nav>button.on .n{background:#0E7C86;color:#fff}
#eun-alm .cs-navi{display:none!important;margin-left:auto;align-self:center;padding-left:16px;color:#64748B;font-size:12.5px;white-space:nowrap}
#eun-alm .cs-body{flex:1;min-height:0;display:flex;flex-direction:column;background:#fff;margin:0;overflow:hidden}
#eun-alm .cs-bar{display:flex!important;flex-direction:row!important;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 16px;border-bottom:1px solid #EEF2F7;background:#FBFCFE}
#eun-alm .chip{display:inline-flex;align-items:center;gap:6px;border:1px solid #CBD5E1;background:#fff;border-radius:999px;padding:5px 12px;font-size:13px;cursor:pointer;color:#334155}
#eun-alm .chip.on{background:#0F2A4C;border-color:#0F2A4C;color:#fff}
#eun-alm .chip select{border:0;background:transparent;color:inherit;cursor:pointer;font-size:13px;max-width:180px}
#eun-alm .cs-vw{margin-left:auto;display:flex!important;flex-direction:row!important;background:#F1F5F9;border-radius:10px;padding:3px}
#eun-alm .cs-vw button{border:0;background:transparent;padding:6px 12px;border-radius:8px;cursor:pointer;font-size:13px;color:#475569;font-weight:600}
#eun-alm .cs-vw button.on{background:#fff;color:#0F2A4C;box-shadow:0 1px 2px rgba(15,23,42,.12)}
#eun-alm .cs-ic{border:1px solid #CBD5E1;background:#fff;border-radius:8px;width:34px;height:32px;display:grid;place-items:center;cursor:pointer;color:#334155}
#eun-alm .cs-ic svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2}
#eun-alm .cs-ic:hover{background:#F1F5F9}
#eun-alm .cs-split{flex:1;min-height:0;display:grid;grid-template-columns:minmax(320px,30%) 1fr}
#eun-alm .cs-lh{display:flex;align-items:center;gap:8px;padding:8px 16px;font-size:12px;color:#64748B;border-bottom:1px solid #EEF2F7;position:sticky;top:0;background:#FBFCFE;z-index:1}#eun-alm .cs-lh select{border:0;background:transparent;font-size:12px;color:#0F2A4C;font-weight:600;cursor:pointer}
#eun-alm .cs-list{border-right:1px solid #EEF2F7;overflow:auto;background:#FBFCFE}
#eun-alm .cs-card{display:block!important;width:100%!important;text-align:left!important;border:0;border-radius:0;border-bottom:1px solid #EEF2F7;background:transparent;padding:10px 16px;margin:0;cursor:pointer;position:relative}
#eun-alm .cs-card:hover{background:#F1F5F9}
#eun-alm .cs-card.on{background:#ECFDFB;box-shadow:inset 3px 0 0 #0E7C86}
#eun-alm .cs-card .r1{display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;font-size:12px;color:#64748B}
#eun-alm .cs-card .r1 .id{font-weight:700;color:#0F2A4C}
#eun-alm .cs-card .r1 .t{margin-left:auto}
#eun-alm .cs-card h4{margin:5px 0 6px;font-size:14px;font-weight:600;line-height:1.3;color:#0F172A;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#eun-alm .cs-card .r3{display:flex;align-items:center;gap:8px}
#eun-alm .cs-card .r3 p{margin:0;flex:1;min-width:0;font-size:12.5px;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eun-alm .cs-card .unr{position:absolute;right:14px;bottom:14px;width:8px;height:8px;border-radius:50%;background:#0E7C86}
#eun-alm .cs-av{display:inline-grid;place-items:center;border-radius:50%;font-weight:700;flex:none;background:#0F2A4C;color:#FFC72C}
#eun-alm .cs-av.ext{background:#FEF3C7;color:#92400E;box-shadow:0 0 0 2px #fff,0 0 0 3px #F59E0B}
#eun-alm .cs-st{white-space:nowrap;display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:var(--c)}
#eun-alm .cs-st::before{content:'';width:7px;height:7px;border-radius:50%;background:var(--c)}
#eun-alm .cs-pr{font-size:11px;font-weight:700;padding:1px 8px;border-radius:999px}
#eun-alm .cs-pr.p1{background:#FEE2E2;color:#B91C1C}#eun-alm .cs-pr.p2{background:#FEF3C7;color:#92400E}#eun-alm .cs-pr.p3{background:#E2E8F0;color:#475569}
#eun-alm .cs-tag{font-size:11px;padding:1px 7px;border-radius:6px;background:#EEF2FF;color:#4338CA;font-weight:600}
#eun-alm .cs-det{overflow:auto;display:flex;flex-direction:column}
#eun-alm .cs-dh{position:relative;background:#fff;padding:14px 24px 8px;border-bottom:1px solid #EEF2F7}
#eun-alm .cs-dh .top{display:flex;align-items:center;gap:10px;color:#64748B;font-size:13px}
#eun-alm .cs-dh .top .sp{flex:1}
#eun-alm .cs-dh input.ttl{width:100%;border:1px solid transparent;border-radius:8px;padding:6px 8px;margin:6px 0 10px -8px;font-size:20px;font-weight:700;color:#0F172A;background:transparent}
#eun-alm .cs-dh input.ttl:hover{border-color:#E2E8F0}#eun-alm .cs-dh input.ttl:focus{border-color:#0E7C86;outline:0;background:#fff}
#eun-alm .stp{display:flex!important;flex-direction:row!important;flex-wrap:wrap;row-gap:6px;align-items:center;gap:0;margin:4px 0 6px;overflow:auto}
#eun-alm .stp button{display:flex!important;width:auto!important;align-items:center;gap:6px;border:0;background:transparent;cursor:pointer;padding:4px 2px;font-size:12.5px;color:#94A3B8;font-weight:600;white-space:nowrap}
#eun-alm .stp button i{width:22px;height:22px;border-radius:50%;border:2px solid #CBD5E1;display:grid;place-items:center;font-style:normal;font-size:11px;background:#fff}
#eun-alm .stp button.dn{color:#0F766E}#eun-alm .stp button.dn i{background:#0E7C86;border-color:#0E7C86;color:#fff}
#eun-alm .stp button.cu{color:#0F2A4C}#eun-alm .stp button.cu i{border-color:#0E7C86;box-shadow:0 0 0 4px #CCF0EE}
#eun-alm .stp .ln{width:26px;height:2px;background:#E2E8F0;margin:0 4px;flex:none}#eun-alm .stp .ln.dn{background:#0E7C86}
#eun-alm .stp .alt{margin-left:12px;display:flex;gap:6px;align-items:center}#eun-alm .stp .alt .btn{border:1px solid #CBD5E1;background:#fff;color:#0F2A4C;padding:4px 10px;border-radius:8px}#eun-alm .stp .alt .btn.dn{color:#B91C1C;border-color:#FECACA}
#eun-alm .btn{border:1px solid #CBD5E1;background:#fff;color:#0F2A4C;border-radius:8px;padding:6px 12px;cursor:pointer;font-weight:600;font-size:13px}
#eun-alm .btn:hover{background:#F1F5F9}
#eun-alm .btn.pri{background:#0E7C86;border-color:#0E7C86;color:#fff}#eun-alm .btn.pri:hover{background:#0B6870}
#eun-alm .btn.dn{color:#B91C1C;border-color:#FECACA}
#eun-alm .cs-meta{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;padding:12px 24px;border-bottom:1px solid #EEF2F7}
#eun-alm .cs-meta label{display:flex;flex-direction:column;gap:4px;background:#F8FAFC;border:1px solid #EEF2F7;border-radius:10px;padding:8px 10px;font-size:11.5px;color:#64748B;font-weight:600;text-transform:uppercase;letter-spacing:.03em}
#eun-alm .cs-meta select,#eun-alm .cs-meta input{border:0;background:transparent;font-size:13.5px;color:#0F172A;font-weight:500;text-transform:none;letter-spacing:0;padding:0;cursor:pointer;width:100%}
#eun-alm .cs-tabs{display:flex!important;flex-direction:row!important;gap:4px;padding:10px 24px 0;border-bottom:1px solid #EEF2F7}
#eun-alm .cs-tabs button{display:inline-block!important;width:auto!important;border:0;background:transparent;padding:8px 12px;cursor:pointer;color:#64748B;font-weight:600;border-bottom:2px solid transparent}
#eun-alm .cs-tabs button.on{color:#0F2A4C;border-bottom-color:#0E7C86}
#eun-alm .cs-pane{flex:1;padding:16px 24px 20px}
#eun-alm .chat{display:flex;flex-direction:column;gap:14px}
#eun-alm .msg{display:flex;gap:10px;max-width:82%}
#eun-alm .msg.me{align-self:flex-end;flex-direction:row-reverse}
#eun-alm .msg .bb{background:#F1F5F9;border-radius:4px 14px 14px 14px;padding:10px 14px;white-space:pre-wrap;line-height:1.45}
#eun-alm .msg.me .bb{background:#0F2A4C;color:#fff;border-radius:14px 4px 14px 14px}
#eun-alm .msg .mh{font-size:12px;color:#64748B;margin-bottom:4px}
#eun-alm .msg.me .mh{text-align:right}
#eun-alm .sysm{align-self:center;font-size:12px;color:#94A3B8;background:#F8FAFC;border-radius:999px;padding:3px 12px}
#eun-alm .comp{position:sticky;bottom:0;background:#fff;border-top:1px solid #EEF2F7;padding:10px 24px 10px;box-shadow:0 -6px 14px rgba(15,23,42,.05)}
#eun-alm .comp textarea{width:100%;border:1px solid #CBD5E1;border-radius:12px;padding:9px 12px;min-height:42px;height:42px;resize:vertical;transition:height .15s}#eun-alm .comp:focus-within textarea,#eun-alm .comp.has textarea{height:84px}
#eun-alm .comp .qs{display:none;gap:6px;flex-wrap:wrap;margin-top:8px}#eun-alm .comp:focus-within .qs,#eun-alm .comp.has .qs{display:flex}
#eun-alm .comp textarea:focus{outline:2px solid #0E7C86;border-color:transparent}
#eun-alm .comp .row{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:nowrap}
#eun-alm .comp .q{border:1px dashed #94A3B8;background:#fff;border-radius:999px;padding:3px 10px;font-size:12px;color:#475569;cursor:pointer}
#eun-alm .comp .q:hover{border-color:#0E7C86;color:#0E7C86}
#eun-alm .comp label.at{display:inline-flex;align-items:center;gap:5px;color:#475569;cursor:pointer;font-size:13px}
#eun-alm textarea.desc{width:100%;min-height:220px;border:1px solid #CBD5E1;border-radius:12px;padding:12px;line-height:1.5;resize:vertical}
#eun-alm .files{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin-top:12px}
#eun-alm .file{border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:4px}
#eun-alm .file b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eun-alm .file small{color:#64748B}
#eun-alm .file div{display:flex;gap:10px}
#eun-alm .lk{border:0;background:transparent;color:#0E7C86;cursor:pointer;padding:0;font-weight:600;font-size:13px}
#eun-alm .lk.dn{color:#B91C1C}
#eun-alm .drop{display:block;border:2px dashed #CBD5E1;border-radius:14px;padding:22px;text-align:center;color:#64748B;cursor:pointer}
#eun-alm .drop.drag{border-color:#0E7C86;background:#ECFDFB;color:#0B6870}
#eun-alm .tl{list-style:none;margin:0;padding:0}
#eun-alm .tl li{display:grid;grid-template-columns:150px 160px 1fr;gap:10px;padding:8px 0;border-bottom:1px solid #F1F5F9;font-size:13px}
#eun-alm .tl small{color:#64748B}
#eun-alm .links li{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #F1F5F9}
#eun-alm .empty{padding:40px 20px;color:#64748B;text-align:center}
#eun-alm .kb{display:flex;gap:12px;padding:14px;overflow:auto;flex:1;align-items:flex-start;background:#F8FAFC}
#eun-alm .kc{flex:1;min-width:210px;background:#EEF2F7;border-radius:14px;padding:10px;min-height:260px}
#eun-alm .kc.drop{outline:2px dashed #0E7C86;background:#ECFDFB}
#eun-alm .kh{display:flex;justify-content:space-between;align-items:center;font-weight:700;margin:2px 4px 10px}
#eun-alm .kh span{color:#64748B;font-weight:500;font-size:12px}
#eun-alm .kcard{background:#fff;border-radius:12px;padding:10px 12px;margin-bottom:8px;box-shadow:0 1px 2px rgba(15,23,42,.1);cursor:grab;display:flex;flex-direction:column;gap:6px;border:1px solid transparent}
#eun-alm .kcard.on{border-color:#0E7C86}
#eun-alm .kcard .kt{display:flex;gap:6px;align-items:center;font-size:12px;color:#64748B}#eun-alm .kcard .kt b{color:#0F2A4C}#eun-alm .kcard .kt span:last-child{margin-left:auto}
#eun-alm .kcard h5{margin:0;font-size:13.5px;line-height:1.3}
#eun-alm .kcard .kf{display:flex;align-items:center;gap:6px;font-size:12px;color:#64748B}
#eun-alm .pg{display:block;height:6px;background:#E2E8F0;border-radius:3px;overflow:hidden;position:relative}#eun-alm .pg u{position:absolute;inset:0 auto 0 0;background:#10B981;border-radius:3px}
#eun-alm .ke{color:#94A3B8;text-align:center;font-size:12px;margin:24px 0}
#eun-alm .plan{flex:1;overflow:auto;padding:16px 20px}
#eun-alm .pl{display:grid;grid-template-columns:300px 1fr;align-items:center;min-height:52px;border-bottom:1px solid #F1F5F9}
#eun-alm .pl .nmc{display:flex;gap:10px;align-items:center;min-width:0;padding-right:10px}#eun-alm .pl .nmc div{min-width:0}#eun-alm .pl .nmc b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#eun-alm .pl .nmc small{color:#64748B}
#eun-alm .pl .ax,#eun-alm .pl .tr{position:relative;height:36px}
#eun-alm .pl .ax span{position:absolute;top:10px;font-size:12px;color:#64748B;padding-left:4px;border-left:1px solid #E2E8F0;height:26px}
#eun-alm .pl .now{position:absolute;top:0;bottom:0;width:2px;background:#EF4444;border-radius:1px}
#eun-alm .bar2{position:absolute;top:8px;height:20px;background:#CCF0EE;border-radius:999px;overflow:hidden}#eun-alm .bar2 u{position:absolute;inset:0 auto 0 0;background:#0E7C86}
#eun-alm .bar2 em{position:absolute;left:10px;top:0;line-height:20px;font-style:normal;font-size:11px;color:#fff;font-weight:700}
#eun-alm .bar2.on{box-shadow:0 0 0 2px #F59E0B}
#eun-alm .dash{flex:1;overflow:auto;padding:18px 20px;background:#F8FAFC}
#eun-alm .kp{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin-bottom:16px}
#eun-alm .kp div{background:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 1px 2px rgba(15,23,42,.08);color:#64748B;font-size:13px}
#eun-alm .kp b{display:block;font-size:28px;color:#0F2A4C;line-height:1.1}
#eun-alm .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}
#eun-alm .card{background:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 1px 2px rgba(15,23,42,.08)}
#eun-alm .card h4{margin:0 0 10px;font-size:14px}
#eun-alm .bar{display:grid;grid-template-columns:140px 1fr 28px;gap:8px;align-items:center;margin:6px 0;font-size:13px}
#eun-alm .bar i{display:block;height:10px;border-radius:5px;background:#0E7C86}
#eun-alm .tcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
#eun-alm .tc{background:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 1px 2px rgba(15,23,42,.08);display:flex;flex-direction:column;gap:8px;border-top:4px solid var(--c)}
#eun-alm .tc .h{display:flex;gap:8px;align-items:center;font-size:12px;color:#64748B}#eun-alm .tc .h b{color:#0F2A4C}#eun-alm .tc .h span:last-child{margin-left:auto}
#eun-alm .tc h5{margin:0;font-size:14px}
#eun-alm .tc p{margin:0;color:#475569;font-size:13px}
#eun-alm .tc .act{display:flex;gap:6px;flex-wrap:wrap}
#eun-alm .tc .act button{border:1px solid #CBD5E1;background:#fff;border-radius:999px;padding:4px 12px;font-size:12.5px;cursor:pointer;font-weight:600}
#eun-alm .tc .act button.ok:hover{background:#DCFCE7;border-color:#22C55E}#eun-alm .tc .act button.ko:hover{background:#FEE2E2;border-color:#EF4444}#eun-alm .tc .act button.bl:hover{background:#FEF3C7;border-color:#F59E0B}
#eun-alm-m{position:fixed;inset:0;z-index:90;background:rgba(15,23,42,.45);display:grid;place-items:center;padding:20px;font-family:'IBM Plex Sans',system-ui,sans-serif;font-size:14px}
#eun-alm-m .bx{width:min(720px,100%);max-height:calc(100vh - 40px);overflow:auto;background:#fff;border-radius:18px;box-shadow:0 30px 70px rgba(15,23,42,.35)}
#eun-alm-m .bh{padding:18px 22px 6px;font-size:18px;font-weight:700;color:#0F2A4C}
#eun-alm-m .bh small{display:block;font-size:13px;color:#64748B;font-weight:400;margin-top:2px}
#eun-alm-m .tp{display:flex;gap:8px;padding:6px 22px 4px}
#eun-alm-m .tp button{flex:1;border:1px solid #CBD5E1;background:#fff;border-radius:12px;padding:10px;cursor:pointer;font-weight:600;color:#334155;text-align:left}
#eun-alm-m .tp button small{display:block;font-weight:400;color:#64748B;font-size:12px}
#eun-alm-m .tp button.on{border-color:#0E7C86;background:#ECFDFB;color:#0B6870}
#eun-alm-m .bb{padding:12px 22px;display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}
#eun-alm-m .bb label{display:flex;flex-direction:column;gap:4px;color:#475569;font-size:12.5px;font-weight:600}
#eun-alm-m .bb .w{grid-column:1/-1}
#eun-alm-m input,#eun-alm-m select,#eun-alm-m textarea{border:1px solid #CBD5E1;border-radius:10px;padding:8px 10px;font:14px 'IBM Plex Sans',system-ui,sans-serif;color:#0F172A}
#eun-alm-m textarea{min-height:120px}
#eun-alm-m .bf{display:flex;justify-content:flex-end;gap:8px;padding:12px 22px 18px}
#eun-alm-m .bf button{border:1px solid #CBD5E1;background:#fff;color:#0F2A4C;border-radius:10px;padding:8px 16px;cursor:pointer;font-weight:600}
#eun-alm-m .bf button.pri{background:#0E7C86;border-color:#0E7C86;color:#fff}
@media(max-width:1100px){#eun-alm .cs-split{grid-template-columns:1fr}#eun-alm .cs-list{max-height:40vh}#eun-alm .cs-meta{grid-template-columns:1fr 1fr}#eun-alm .cs-srch{display:none}}`;
const PRO_CSS = `
#eun-alm{background:#F6F7F9!important;color:#1D2939}
#eun-alm .cs-hd{padding:10px 20px!important;border-bottom:1px solid #E4E7EC!important}
#eun-alm .cs-tt b{font-size:15px!important;color:#101828}#eun-alm .cs-tt small{color:#667085!important}
#eun-alm .cs-new{background:#1F4E8C!important;border-radius:8px!important;padding:8px 14px!important;font-weight:600}#eun-alm .cs-new:hover{background:#163C6E!important}
#eun-alm .cs-hd .btn{border-radius:8px!important}
#eun-alm .cs-prj{background:transparent!important;border:1px solid #D0D5DD;border-radius:8px!important;padding:2px 4px 2px 10px!important}#eun-alm .cs-prj select{background:transparent!important;border-radius:6px!important}
#eun-alm .cs-srch input{border-radius:8px!important;background:#fff!important;border-color:#D0D5DD!important}
#eun-alm .cs-nav{background:#fff!important;border-bottom:1px solid #E4E7EC!important;padding:0 20px!important}
#eun-alm .cs-nav>button{font-size:13px!important;color:#475467!important;padding:11px 14px 9px!important;border-bottom-width:2px!important}
#eun-alm .cs-nav>button.on{border-bottom-color:#1F4E8C!important;color:#101828!important;font-weight:600!important;background:transparent!important}
#eun-alm .cs-nav .n{background:#F2F4F7!important;color:#475467!important;font-weight:500!important}#eun-alm .cs-nav>button.on .n{background:#E8EEF7!important;color:#1F4E8C!important}
#eun-alm .cs-bar{background:#fff!important;border-bottom:1px solid #EAECF0!important;padding:8px 20px!important;gap:6px!important}
#eun-alm .chip{border-radius:8px!important;border-color:#D0D5DD!important;color:#344054!important;padding:5px 10px!important;font-size:12.5px!important}#eun-alm .chip.on{background:#E8EEF7!important;border-color:#AFC3DE!important;color:#1F4E8C!important}
#eun-alm .cs-vw{border-radius:8px!important}#eun-alm .cs-vw button{border-radius:6px!important}#eun-alm .cs-ic{border-radius:8px!important;border-color:#D0D5DD!important}
#eun-alm .cs-split{grid-template-columns:minmax(330px,32%) 1fr!important}
#eun-alm .cs-list{background:#fff!important;border-right:1px solid #E4E7EC!important}
#eun-alm .cs-lh{background:#fff!important;border-bottom:1px solid #EAECF0!important;color:#667085!important}
#eun-alm .cs-card{padding:12px 18px!important;border-bottom:1px solid #F2F4F7!important}
#eun-alm .cs-card:hover{background:#F9FAFB!important}
#eun-alm .cs-card.on{background:#F5F8FC!important;box-shadow:inset 2px 0 0 #1F4E8C!important}
#eun-alm .cs-card .p1{display:flex;align-items:flex-start;gap:8px}
#eun-alm .cs-card .ttl{flex:1;font-size:13.5px;font-weight:600;color:#101828;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#eun-alm .cs-card .unr{position:static!important;flex:none;margin-top:6px;width:7px!important;height:7px!important;background:#1F4E8C!important}
#eun-alm .cs-card .p2{display:flex;flex-wrap:wrap;gap:0;margin-top:4px;font-size:12px;color:#667085}
#eun-alm .cs-card .p2 span+span::before{content:'·';margin:0 6px;color:#98A2B3}
#eun-alm .cs-card .p3{display:flex;align-items:center;gap:10px;margin-top:7px;font-size:12px}
#eun-alm .cs-card .p3 .t{margin-left:auto;color:#98A2B3}
#eun-alm .cs-card .pp{color:#B42318;font-weight:600}
#eun-alm .cs-card .pt{color:#1F4E8C;font-weight:600}
#eun-alm .cs-st{color:#344054!important;font-weight:500!important;font-size:12px!important}#eun-alm .cs-st::before{width:6px!important;height:6px!important}
#eun-alm .cs-ty{background:transparent!important;color:#475467!important;padding:0!important;font-weight:500!important;font-size:12px!important}
#eun-alm .cs-turn{background:transparent!important;color:#1F4E8C!important;text-transform:none!important;letter-spacing:0!important;padding:0!important;font-size:12px!important;font-weight:600!important}
#eun-alm .cs-co{background:#F2F4F7!important;color:#475467!important;font-weight:600!important}
#eun-alm .cs-det{background:#fff}
#eun-alm .cs-dh{padding:18px 28px 6px!important;border-bottom:0!important}
#eun-alm .cs-dh .top{font-size:12.5px!important;color:#667085!important}
#eun-alm .cs-dh input.ttl{font-size:19px!important;font-weight:600!important;color:#101828!important;margin:4px 0 8px -8px!important}
#eun-alm .stp{padding:10px 0 4px;border-top:1px solid #F2F4F7;margin-top:2px!important}
#eun-alm .stp button{font-weight:500!important;color:#98A2B3!important;font-size:12px!important}
#eun-alm .stp button i{width:18px!important;height:18px!important;border-width:1.5px!important;font-size:10px!important}
#eun-alm .stp button.dn{color:#344054!important}#eun-alm .stp button.dn i{background:#1F4E8C!important;border-color:#1F4E8C!important}
#eun-alm .stp button.cu{color:#101828!important;font-weight:600!important}#eun-alm .stp button.cu i{border-color:#1F4E8C!important;box-shadow:0 0 0 3px #E8EEF7!important}
#eun-alm .stp .ln{background:#EAECF0!important;width:22px!important;height:1.5px!important}#eun-alm .stp .ln.dn{background:#1F4E8C!important}
#eun-alm .stp .alt .btn{font-size:12px!important;padding:4px 10px!important;border-radius:8px!important}#eun-alm .stp .alt .btn.dn{color:#B42318!important;border-color:#FDA29B!important}
#eun-alm .cs-act{background:#F9FAFB!important;color:#344054!important;border:1px solid #EAECF0;border-radius:10px!important;box-shadow:none!important;margin:10px 0 6px!important;padding:10px 14px!important}
#eun-alm .cs-act.me{background:#F5F8FC!important;border-color:#C9D7EB!important;color:#1D2939!important;box-shadow:inset 3px 0 0 #1F4E8C!important}
#eun-alm .cs-act .btn.pri,#eun-alm .btn.pri{background:#1F4E8C!important;border-color:#1F4E8C!important}#eun-alm .btn.pri:hover{background:#163C6E!important}
#eun-alm .btn{border-radius:8px!important;border-color:#D0D5DD!important;color:#344054!important;font-weight:600!important}#eun-alm .btn.pri{color:#fff!important}#eun-alm .lk{color:#1F4E8C!important}#eun-alm .kp div{border-top:1px solid #EAECF0!important}
#eun-alm .cs-meta{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:0!important;padding:4px 28px 14px!important;border-top:1px solid #F2F4F7;border-bottom:1px solid #EAECF0!important}
#eun-alm .cs-meta label{background:transparent!important;border:0!important;border-radius:0!important;padding:10px 12px 8px 0!important;font-size:11px!important;color:#667085!important;text-transform:none!important;letter-spacing:0!important;font-weight:500!important;border-bottom:1px solid #F2F4F7!important}
#eun-alm .cs-meta select,#eun-alm .cs-meta input{font-size:13px!important;color:#101828!important;font-weight:500!important;padding:3px 4px!important;margin-left:-4px;border-radius:6px!important;border:1px solid transparent!important;width:calc(100% - 4px)!important}
#eun-alm .cs-meta select:hover,#eun-alm .cs-meta input:hover{border-color:#D0D5DD!important}#eun-alm .cs-meta select:focus,#eun-alm .cs-meta input:focus{border-color:#1F4E8C!important;outline:0}
#eun-alm .cs-tabs{padding:6px 28px 0!important;border-bottom:1px solid #EAECF0!important}
#eun-alm .cs-tabs button{font-size:13px!important;color:#667085!important;font-weight:500!important;padding:8px 10px!important}
#eun-alm .cs-tabs button.on{color:#101828!important;border-bottom-color:#1F4E8C!important;font-weight:600!important}
#eun-alm .cs-chatbtn{border-radius:8px!important;font-size:12px!important;border-color:#D0D5DD!important;color:#344054!important;font-weight:500!important}
#eun-alm .cs-pane{padding:16px 28px 20px!important}
#eun-alm .chat-hd{color:#344054!important;font-size:13px}
#eun-alm .msg .bb{background:#fff!important;border:1px solid #EAECF0;border-radius:10px!important;color:#1D2939!important;font-size:13.5px}
#eun-alm .msg.me .bb{background:#F5F8FC!important;border-color:#D5E0EF!important;color:#1D2939!important}
#eun-alm .msg .mh{color:#98A2B3!important}#eun-alm .msg .mh b{color:#344054}
#eun-alm .cs-av{background:#EEF1F5!important;color:#344054!important;box-shadow:none!important;font-weight:600!important}
#eun-alm .cs-av.ext{background:#E8EEF7!important;color:#1F4E8C!important}
#eun-alm .sysm{background:transparent!important;color:#98A2B3!important;border-top:1px dashed #EAECF0;border-radius:0!important;padding:4px 0 0!important}
#eun-alm .comp{box-shadow:none!important;border-top:1px solid #EAECF0!important;padding:10px 28px!important}
#eun-alm .comp textarea{border-radius:8px!important;border-color:#D0D5DD!important}
#eun-alm .comp .q{border-style:solid!important;border-color:#EAECF0!important;color:#475467!important;border-radius:6px!important;background:#F9FAFB!important}
#eun-alm .spec label{color:#344054!important;font-weight:600!important}#eun-alm .spec textarea{border-radius:8px!important;border-color:#D0D5DD!important}
#eun-alm .kb{background:#F6F7F9!important}#eun-alm .kc{background:#F2F4F7!important;border-radius:10px!important}#eun-alm .kcard{border-radius:8px!important;box-shadow:0 1px 2px rgba(16,24,40,.06)!important;border:1px solid #EAECF0!important}#eun-alm .kcard.on{border-color:#1F4E8C!important}
#eun-alm .dash{background:#F6F7F9!important}
#eun-alm .kp div{border-radius:10px!important;box-shadow:none!important;border:1px solid #EAECF0;border-top-width:1px!important}#eun-alm .kp b{font-size:24px!important;color:#101828!important;font-weight:600}
#eun-alm .card{border-radius:10px!important;box-shadow:none!important;border:1px solid #EAECF0}#eun-alm .card h4{font-size:13px!important;color:#101828;font-weight:600}
#eun-alm .bar i{background:#1F4E8C!important;opacity:.85}
#eun-alm .tc{border-radius:10px!important;box-shadow:none!important;border:1px solid #EAECF0;border-top:3px solid var(--c)!important}
#eun-alm .dc{border-radius:6px!important;font-weight:600!important}
#eun-alm .hm{border-radius:6px!important}
#eun-alm .dep-top div{border-radius:10px!important;background:#fff!important;border-color:#EAECF0!important}
#eun-alm-m .bx{border-radius:12px!important}#eun-alm-m .bf button.pri{background:#1F4E8C!important;border-color:#1F4E8C!important}#eun-alm-m .tp button.on{background:#F5F8FC!important;border-color:#1F4E8C!important;color:#1F4E8C!important}
`;
function ensureCss() { if (document.getElementById('eun-alm-css')) { document.getElementById('eun-alm-css').textContent = CSS + GEO_CSS + PRO_CSS; return; } const s = document.createElement('style'); s.id = 'eun-alm-css'; s.textContent = CSS + GEO_CSS + PRO_CSS; document.head.appendChild(s); }
const svg = (d, w = 16) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

/* ---------------- liste et fiche ---------------- */
function listH() {
  const L = rows();
  if (st.sel && !L.some(x => x.id === st.sel)) st.sel = L[0] ? L[0].id : null;
  if (!st.sel && L[0]) st.sel = L[0].id;
  return `<div class="cs-list" role="listbox" tabindex="0" aria-label="${esc(L3('Sujets', 'Topics', 'Themen'))}"><div class="cs-lh"><b style="color:#0F2A4C">${L.length}</b> ${esc(L3('demande(s)', 'request(s)', 'Anfrage(n)'))}<span style="flex:1"></span>${esc(L3('Trier :', 'Sort:', 'Sortieren:'))}<select data-al-sort aria-label="${esc(L3('Trier', 'Sort', 'Sortieren'))}">${[['last', L3('Activité récente', 'Recent activity', 'Letzte Aktivität')], ['prio', L3('Priorité', 'Priority', 'Priorität')], ['id', L3('Plus récents', 'Newest', 'Neueste')], ['due', L3('Échéance', 'Due date', 'Fälligkeit')]].map(([k, l]) => `<option value="${k}"${st.sort.k === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>${L.map(it => { const c = it.comments[it.comments.length - 1], unread = c && c.by !== meLogin() && !(it.seen || {})[meLogin()]; return `<button type="button" class="cs-card${it.id === st.sel ? ' on' : ''}" role="option" aria-selected="${it.id === st.sel}" data-al="sel" data-id="${it.id}"><div class="p1"><span class="ttl">${esc(it.summary)}</span>${unread ? '<span class="unr" title="' + esc(L3('Nouvelle réponse', 'New reply', 'Neue Antwort')) + '"></span>' : ''}</div><div class="p2"><span>#${it.id}</span><span>${esc(TYPES[it.type] || it.type)}</span><span>${esc(who(it.assigned))}</span>${(it.countries || []).length ? `<span>${esc((it.countries || []).join(', '))}</span>` : ''}</div><div class="p3">${pill(it.status)}${it.prio.startsWith('1') ? `<span class="pp">${esc(L3('Urgent', 'Urgent', 'Dringend'))}</span>` : ''}${myTurn(it) ? `<span class="pt">${esc(L3('Action requise', 'Action required', 'Aktion nötig'))}</span>` : ''}<span class="t">${esc(ago(lastAt(it)))}</span></div></button>`; }).join('') || `<p class="empty">${esc(L3('Aucune demande ne correspond à ces critères.', 'No request matches these filters.', 'Keine Anfragen.'))}</p>`}</div>`;
}
const FLOW = ['Demandée', 'En chiffrage', 'Devis à valider', 'En paramétrage', 'En recette', 'En production'];
function detailH() {
  const it = store().items.find(x => x.id === st.sel);
  if (!it) return `<div class="cs-det"><p class="empty">${esc(L3('Choisissez une demande dans la liste pour voir l’échange avec le consultant.', 'Pick a topic to see the conversation.', 'Thema auswählen.'))}</p></div>`;
  it.seen = it.seen || {}; it.seen[meLogin()] = true;
  const P = people(), opt = (L, cur, f = x => x) => L.map(x => `<option value="${esc(typeof x === 'object' ? x.id : x)}"${String(typeof x === 'object' ? x.id : x) === String(cur) ? ' selected' : ''}>${esc(typeof x === 'object' ? x.nm : f(x))}</option>`).join('');
  const D = k => draftEdits[k] != null ? draftEdits[k] : it[k];
  const cur = D('status'), ci = FLOW.indexOf(cur);
  const stepper = `<div class="stp" role="group" aria-label="${esc(L3('Avancement de la demande', 'Progress', 'Fortschritt'))}">${FLOW.map((s, i) => `${i ? `<span class="ln${ci >= i ? ' dn' : ''}"></span>` : ''}<button type="button" class="${ci > i ? 'dn' : ci === i ? 'cu' : ''}" data-al="stepst" data-id="${esc(s)}" title="${esc(L3('Passer à « ', 'Move to “', 'Wechseln zu „') + stL(s) + L3(' »', '”', '“'))}"><i>${ci > i ? '✓' : i + 1}</i>${esc(stL(s))}</button>`).join('')}<span class="alt">${cur === 'En attente' || cur === 'Refusée' ? pill(cur) + `<button type="button" class="btn" data-al="act" data-id="resume">${esc(L3('Reprendre', 'Resume', 'Fortsetzen'))}</button>` : `<button type="button" class="btn" data-al="stepst" data-id="En attente">${esc(L3('Mettre en attente', 'Put on hold', 'Pausieren'))}</button><button type="button" class="btn dn" data-al="stepst" data-id="Refusée">${esc(L3('Abandonner', 'Withdraw', 'Zurückziehen'))}</button>`}</span></div>`;
  const S0 = depStats(it), ACT = { 'Demandée': [['chiffrage', L3('Demander le chiffrage au consultant', 'Ask the consultant for an estimate', 'Schätzung anfordern'), 1]], 'Devis à valider': [['okdevis', L3('Valider le devis' + (it.effort ? ' (' + it.effort + ' j)' : ''), 'Approve the quote', 'Angebot freigeben'), 1], ['redevis', L3('Demander un nouveau chiffrage', 'Ask for a new estimate', 'Neue Schätzung'), 0]], 'En paramétrage': [['livre', L3('Le consultant a livré en Test : lancer la recette', 'Delivered in Test: start UAT', 'In Test geliefert: Abnahme starten'), 1]], 'En recette': [['golive', L3('Recette OK : passer en production', 'UAT OK: go live', 'Abnahme OK: live'), 1], ['retour', L3('Renvoyer en paramétrage', 'Send back to configuration', 'Zurück in Konfiguration'), 0]] }[cur] || [];
  const hint = { 'Demandée': L3('La demande n’a pas encore été prise en charge.', 'Not picked up yet.', 'Noch nicht übernommen.'), 'En chiffrage': L3('Le consultant analyse la demande et prépare un chiffrage.', 'The consultant is estimating.', 'Berater schätzt.'), 'Devis à valider': L3('C’est à vous : validez le chiffrage pour lancer le paramétrage.', 'Your move: approve the estimate.', 'Sie sind dran.'), 'En paramétrage': L3('Le consultant paramètre la demande en environnement Projet.', 'The consultant is configuring.', 'Berater konfiguriert.'), 'En recette': L3('C’est à vous : recettez pays par pays, ', 'Your move: test country by country, ', 'Sie sind dran: ') + S0.ok + '/' + S0.tot + L3(' étapes validées', ' steps validated', ' validiert') + (S0.ko ? ', ' + S0.ko + ' KO' : '') + '.', 'En production': L3('La demande est en production.', 'Live.', 'Live.'), 'En attente': L3('Demande en attente.', 'On hold.', 'Pausiert.'), 'Refusée': L3('Demande abandonnée.', 'Withdrawn.', 'Zurückgezogen.') }[cur] || '';
  const actbar = `<div class="cs-act${RH_TURN(cur) ? ' me' : ''}"><span>${esc(hint)}</span>${ACT.map(([k, l, pr]) => `<button type="button" class="btn${pr ? ' pri' : ''}" data-al="act" data-id="${k}">${esc(l)}</button>`).join('')}</div>`;
  const tabs = [['conv', L3('Échanges', 'Conversation', 'Austausch') + ' (' + it.comments.length + ')'], ['desc', L3('Expression du besoin', 'Requirement', 'Anforderung')], ['dep', L3('Pays et environnements', 'Countries & environments', 'Länder & Umgebungen') + ' (' + depStats(it).ok + '/' + depStats(it).tot + ')'], ['att', L3('Fichiers', 'Files', 'Dateien') + (it.att.length ? ' (' + it.att.length + ')' : '')], ['lnk', L3('Liens', 'Links', 'Verknüpfungen') + (it.links.length ? ' (' + it.links.length + ')' : '')], ['his', L3('Journal', 'Log', 'Protokoll')]];
  if (!tabs.some(t => t[0] === st.tab)) st.tab = 'conv';
  let pane = '', comp = '';
  if (st.tab === 'conv' && !st.chat) { const lc = it.comments[it.comments.length - 1]; pane = `<div class="chat-off"><div><b>${it.comments.length} ${esc(L3('message(s)', 'message(s)', 'Nachricht(en)'))}</b>${lc ? ` · ${esc(L3('dernier de ', 'last from ', 'zuletzt von ') + who(lc.by) + ', ' + ago(+new Date(lc.at)))}<p>${esc(lc.t.replace(/\s+/g, ' ').slice(0, 220))}</p>` : ''}</div><button type="button" class="btn pri" data-al="chat">${esc(L3('Ouvrir la messagerie', 'Open messages', 'Nachrichten öffnen'))}</button></div>`; }
  if (st.tab === 'conv' && st.chat) {
    const ev = it.comments.map(c => ({ at: +new Date(c.at), h: (() => { const me = c.by === meLogin() || !CONSULTANTS.some(x => x.id === c.by) && c.by === meLogin(); const mine = !CONSULTANTS.some(x => x.id === c.by); return `<div class="msg${mine ? ' me' : ''}">${av(c.by, 34)}<div><div class="mh"><b>${esc(who(c.by))}</b> · ${esc(fmtDT(c.at))}</div><div class="bb">${esc(c.t)}</div>${(c.files || []).length ? `<div class="mh" style="margin-top:4px">📎 ${c.files.map(esc).join(', ')}</div>` : ''}</div></div>`; })() }))
      .concat(it.hist.filter(h => /Statut|Status|Création|Created|Angelegt/.test(h.t)).map(h => ({ at: +new Date(h.at), h: `<div class="sysm">${esc(h.by)} · ${esc(h.t)} · ${esc(fmtDT(h.at))}</div>` }))).sort((a, b) => a.at - b.at);
    pane = `<div class="chat-hd"><b>${esc(L3('Messagerie avec ', 'Messages with ', 'Nachrichten mit ') + who(consultantOf(it)))}</b><button type="button" class="btn" data-al="chat" title="${esc(L3('Masquer la messagerie', 'Hide messages', 'Ausblenden'))}">▴ ${esc(L3('Masquer', 'Hide', 'Ausblenden'))}</button></div><div class="chat">${ev.map(e => e.h).join('') || `<p class="empty">${esc(L3('Aucun échange pour l’instant : écrivez au consultant ci-dessous.', 'No messages yet.', 'Noch keine Nachrichten.'))}</p>`}</div>`;
    const QR = [L3('Pouvez-vous chiffrer la charge et proposer une date de livraison en Test ?', 'Could you estimate effort and a Test delivery date?', 'Bitte Aufwand und Termin schätzen.'), L3('Pouvez-vous prévoir une variante pour les autres pays du périmètre ?', 'Could you plan a variant for the other countries?', 'Variante für andere Länder?'), L3('Je lance la recette en Test aujourd’hui.', 'I start UAT in Test today.', 'Ich starte heute die Abnahme.'), L3('Pouvez-vous mettre à jour le classeur de paramétrage ?', 'Could you update the configuration workbook?', 'Bitte Konfigurationsmappe aktualisieren.')];
    comp = `<div class="comp${st.draft ? ' has' : ''}"><textarea data-al-draft placeholder="${esc(L3('Écrire à ', 'Write to ', 'Schreiben an ') + who(consultantOf(it)) + '…')}">${esc(st.draft)}</textarea><div class="qs">${QR.map(q => `<button type="button" class="q" data-al="quick" data-id="${esc(q)}">${esc(q)}</button>`).join('')}</div><div class="row"><span style="flex:1"></span><label class="at"><input type="file" data-alup multiple hidden>📎 ${esc(L3('Joindre', 'Attach', 'Anhängen'))}</label><small style="color:#94A3B8">Ctrl + Entrée</small><button type="button" class="btn pri" data-al="postc">${esc(L3('Envoyer', 'Send', 'Senden'))}</button></div></div>`;
  }
  if (st.tab === 'desc') pane = `<div class="spec"><label>${esc(L3('Besoin métier', 'Business need', 'Fachlicher Bedarf'))}<small>${esc(L3('Pourquoi cette évolution, pour qui, quel problème elle règle', 'Why, for whom, which problem', 'Warum, für wen'))}</small><textarea data-alv="desc">${esc(D('desc'))}</textarea></label><label>${esc(it.type === 'br' ? L3('Règle attendue (si… alors…)', 'Expected rule (if… then…)', 'Erwartete Regel') : L3('Fonctionnement attendu', 'Expected behaviour', 'Erwartetes Verhalten'))}<small>${esc(L3('Conditions, actions, exceptions, différences selon le pays', 'Conditions, actions, exceptions, country differences', 'Bedingungen, Aktionen'))}</small><textarea data-alv="regle">${esc(D('regle') || '')}</textarea></label><label>${esc(L3('Critères d’acceptation', 'Acceptance criteria', 'Abnahmekriterien'))}<small>${esc(L3('Ce que la recette doit constater pour valider', 'What UAT must observe', 'Was die Abnahme prüft'))}</small><textarea data-alv="crit">${esc(D('crit') || '')}</textarea></label></div><p style="color:#64748B;font-size:12.5px">${esc(L3('Demande créée par ', 'Requested by ', 'Angefragt von ') + who(it.detectedBy) + L3(' le ', ' on ', ' am ') + cellVal(it, 'detected') + ' · ' + L3('pays : ', 'countries: ', 'Länder: ') + ((it.countries || []).join(', ') || '—'))}</p>`;
  if (st.tab === 'dep') pane = depH(it);
  if (st.tab === 'att') pane = `<label class="drop" data-aldrop><input type="file" data-alup multiple hidden>⤒ ${esc(L3('Déposez ici vos résultats de tests, captures ou classeurs de paramétrage (1,5 Mo max.), ou cliquez pour choisir', 'Drop test results, screenshots or config workbooks here (1.5 MB max), or click', 'Dateien hier ablegen (max. 1,5 MB)'))}</label><div class="files">${it.att.map(f => `<div class="file"><b title="${esc(f.name)}">📄 ${esc(f.name)}</b><small>${(f.size / 1024).toFixed(0)} Ko · ${esc(who(f.by))} · ${esc(fmtDT(f.at))}</small><div><button type="button" class="lk" data-al="fdl" data-id="${f.id}">${esc(L3('Télécharger', 'Download', 'Herunterladen'))}</button><button type="button" class="lk dn" data-al="fdel" data-id="${f.id}">${esc(L3('Supprimer', 'Delete', 'Löschen'))}</button></div></div>`).join('')}</div>`;
  if (st.tab === 'lnk') { const tk = (DB().desk && DB().desk.tickets) || [], T = store().tests; pane = `<div style="display:flex;gap:8px;margin-bottom:10px"><select data-al-link class="btn" style="flex:1;font-weight:400"><option value="">${esc(L3('Relier à un ticket SIRH, un cas de test ou une autre demande…', 'Link to a ticket, test or topic…', 'Verknüpfen mit…'))}</option><optgroup label="${esc(L3('Tickets SIRH', 'HRIS tickets', 'HRIS-Tickets'))}">${tk.slice(0, 80).map(x => `<option value="tk:${esc(x.num)}">${esc(x.num + ' · ' + x.short)}</option>`).join('')}</optgroup><optgroup label="${esc(L3('Recette', 'Testing', 'Abnahme'))}">${T.map(x => `<option value="tc:${esc(x.id)}">${esc(x.id + ' · ' + x.name)}</option>`).join('')}</optgroup><optgroup label="${esc(L3('Demandes', 'Requests', 'Anfragen'))}">${store().items.filter(x => x.id !== it.id).map(x => `<option value="it:${x.id}">${esc('#' + x.id + ' · ' + TYPES[x.type] + ' · ' + x.summary)}</option>`).join('')}</optgroup></select><button type="button" class="btn pri" data-al="addlink">${esc(L3('Relier', 'Link', 'Verknüpfen'))}</button></div><ul class="links" style="list-style:none;margin:0;padding:0">${it.links.map((l, i) => { const [k, v] = l.split(':'), T2 = store().items.find(x => String(x.id) === v); return `<li>🔗 <span style="flex:1">${esc(k === 'tk' ? L3('Ticket SIRH ', 'HRIS ticket ', 'HRIS-Ticket ') + v : k === 'tc' ? L3('Cas de test ', 'Test case ', 'Testfall ') + v + ' · ' + ((T.find(x => x.id === v) || {}).name || '') : '#' + v + (T2 ? ' · ' + T2.summary : ''))}</span>${k === 'it' ? `<button type="button" class="lk" data-al="goto" data-id="${esc(v)}">${esc(L3('Ouvrir', 'Open', 'Öffnen'))}</button>` : ''}<button type="button" class="lk dn" data-al="unlink" data-id="${i}">${esc(L3('Retirer', 'Remove', 'Entfernen'))}</button></li>`; }).join('') || `<p class="empty">${esc(L3('Aucun lien.', 'No links.', 'Keine Verknüpfungen.'))}</p>`}</ul>`; }
  if (st.tab === 'his') pane = `<ul class="tl">${it.hist.slice().reverse().map(h => `<li><small>${esc(fmtDT(h.at))}</small><b>${esc(h.by)}</b><span>${esc(h.t)}</span></li>`).join('')}</ul>`;
  const meta = [['assigned', L3('Consultant', 'Consultant', 'Berater'), `<select data-alv="assigned">${opt(P.map(p => ({ id: p.id, nm: p.nm.replace(/\s*\(.*\)$/, '') })), D('assigned'))}</select>`], ['type', L3('Type de demande', 'Request type', 'Anfragetyp'), `<select data-alv="type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}"${D('type') === k ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`], ['prio', L3('Priorité', 'Priority', 'Priorität'), `<select data-alv="prio">${opt(PRIO, D('prio'))}</select>`], ['domain', L3('Module SAP SF', 'SAP SF module', 'SAP-SF-Modul'), `<select data-alv="domain">${opt(DOMAINS, D('domain'))}</select>`], ['tool', L3('Composant', 'Component', 'Komponente'), `<select data-alv="tool">${opt(TOOLS, D('tool'))}</select>`], ['obj', L3('Objet concerné', 'Object', 'Objekt'), `<select data-alv="obj"><option value="">—</option>${opt(OBJS, D('obj'))}</select>`], ['trig', L3('Déclencheur', 'Trigger', 'Auslöser'), `<select data-alv="trig"><option value="">—</option>${opt(TRIGS, D('trig'))}</select>`], ['effort', L3('Charge chiffrée (jours)', 'Estimated effort (days)', 'Aufwand (Tage)'), `<input type="number" min="0" step="0.5" data-alv="effort" value="${esc(D('effort') ?? '')}" placeholder="—">`], ['release', L3('Version cible', 'Target release', 'Zielrelease'), `<select data-alv="release"><option value="">—</option>${opt(RELEASES, D('release'))}</select>`], ['estFix', L3('Échéance souhaitée', 'Desired date', 'Wunschtermin'), `<input type="date" data-alv="estFix" value="${esc(D('estFix') || '')}">`], ['start', L3('Début du paramétrage', 'Configuration start', 'Beginn'), `<input type="date" data-alv="start" value="${esc(D('start') || '')}">`], ['progress', L3('Avancement (%)', 'Progress (%)', 'Fortschritt (%)'), `<input type="number" min="0" max="100" step="5" data-alv="progress" value="${esc(D('progress') || 0)}">`]];
  const dirty = Object.keys(draftEdits).length;
  return `<div class="cs-det"><div class="cs-dh"><div class="top"><b style="color:#0F2A4C">#${it.id}</b>${typeTag(it.type)}${pill(it.status)}${(it.countries || []).length ? '<span>' + coBadges(it) + '</span>' : ''}<span class="sp"></span><button type="button" class="cs-ic" data-al="mail" title="${esc(L3('Envoyer par e-mail', 'Email', 'E-Mail'))}">${svg('M3 6h18v12H3zM3 6l9 7 9-7')}</button><button type="button" class="cs-ic" data-al="del" title="${esc(L3('Supprimer', 'Delete', 'Löschen'))}">${svg('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13')}</button><button type="button" class="btn${dirty ? ' pri' : ''}" data-al="savei">${esc(dirty ? L3('Enregistrer les modifications', 'Save changes', 'Änderungen speichern') : L3('Enregistré', 'Saved', 'Gespeichert'))}</button><button type="button" class="cs-ic cs-x" data-al="closedet" title="${esc(L3('Fermer la demande', 'Close request', 'Anfrage schließen'))}" aria-label="${esc(L3('Fermer la demande', 'Close request', 'Anfrage schließen'))}">✕</button></div>
  <input class="ttl" data-alv="summary" value="${esc(D('summary'))}" aria-label="${esc(L3('Demande', 'Request', 'Anfrage'))}">${stepper}${actbar}</div>
  <div class="cs-meta">${meta.map(([k, l, c]) => `<label>${esc(l)}${c}</label>`).join('')}</div>
  <div class="cs-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" class="${st.tab === k ? 'on' : ''}" data-al="tab" data-id="${k}">${esc(l)}</button>`).join('')}${st.tab === 'conv' && !st.chat ? `<button type="button" class="cs-chatbtn" data-al="chat" aria-expanded="${st.chat}" title="${esc(st.chat ? L3('Réduire la messagerie', 'Collapse messages', 'Nachrichten einklappen') : L3('Ouvrir la messagerie', 'Open messages', 'Nachrichten öffnen'))}">${st.chat ? '▴ ' + esc(L3('Réduire la messagerie', 'Collapse messages', 'Einklappen')) : '▾ ' + esc(L3('Ouvrir la messagerie', 'Open messages', 'Öffnen'))}</button>` : ''}</div>
  <div class="cs-pane">${pane}</div>${comp}</div>`;
}
function kanbanH() {
  const L = rows(), cols = STATUS.filter(s => st.closed || !CLOSED(s));
  return `<div class="kb">${cols.map(s => { const I = L.filter(x => x.status === s); return `<div class="kc" data-alkb="${esc(s)}"><div class="kh">${pill(s)}<span>${I.length}</span></div>${I.map(it => `<div class="kcard${it.id === st.sel ? ' on' : ''}" draggable="true" data-alcard="${it.id}" data-al="selk" data-id="${it.id}"><div class="kt"><b>#${it.id}</b>${typeTag(it.type)}${it.prio.startsWith('1') ? prioTag(it.prio) : ''}<span>${it.effort ? esc(it.effort + ' j') : ''}</span></div><h5>${esc(it.summary)}</h5><div class="kf">${coBadges(it)}</div><div class="kf">${av(it.assigned, 22)}${esc(who(it.assigned))}</div>${1 ? `<i class="pg"><u style="width:${+it.progress || 0}%"></u></i>` : ''}</div>`).join('') || `<p class="ke">${esc(L3('Glissez un sujet ici', 'Drop a topic here', 'Thema hier ablegen'))}</p>`}</div>`; }).join('')}</div>`;
}
function planH() {
  const L = rows().filter(x => x.start || x.estFix); if (!L.length) return `<p class="empty">${esc(L3('Renseignez les dates de début et d’échéance des demandes.', 'Fill in project start and due dates.', 'Start- und Fälligkeitsdaten erfassen.'))}</p>`;
  const t0 = Math.min(...L.map(x => +new Date((x.start || x.detected) + 'T12:00'))), t1 = Math.max(...L.map(x => x.estFix ? +new Date(x.estFix + 'T12:00') : 0), Date.now() + 30 * 864e5), span = t1 - t0 || 1, pos = t => ((t - t0) / span * 100).toFixed(2) + '%';
  const months = []; const m = new Date(t0); m.setDate(1); while (+m <= t1) { months.push(new Date(m)); m.setMonth(m.getMonth() + 1); }
  return `<div class="plan"><div class="pl"><div></div><div class="ax">${months.map(d => `<span style="left:${pos(+d)}">${esc(d.toLocaleDateString(LG() === 'fr' ? 'fr-FR' : LG() === 'de' ? 'de-DE' : 'en-GB', { month: 'short', year: '2-digit' }))}</span>`).join('')}<i class="now" style="left:${pos(Date.now())}" title="${esc(L3('Aujourd’hui', 'Today', 'Heute'))}"></i></div></div>${L.map(x => { const a = +new Date((x.start || x.detected) + 'T12:00'), b2 = x.estFix ? +new Date(x.estFix + 'T12:00') : a + 60 * 864e5; return `<div class="pl" data-al="selk" data-id="${x.id}" style="cursor:pointer"><div class="nmc">${av(x.assigned, 30)}<div><b>#${x.id} ${esc(x.summary)}</b><small>${esc(who(x.assigned))} · ${esc(x.release || '')} · ${pill(x.status)}</small></div></div><div class="tr"><i class="bar2${x.id === st.sel ? ' on' : ''}" style="left:${pos(a)};width:calc(${pos(b2)} - ${pos(a)})" title="${esc(cellVal(x, 'estFix'))}"><u style="width:${+x.progress || 0}%"></u><em>${+x.progress || 0} %</em></i><i class="now" style="left:${pos(Date.now())}"></i></div></div>`; }).join('')}</div>`;
}
function testsH() {
  const T = store().tests.filter(t => t.project === store().project), sets = [...new Set(T.map(t => t.set))];
  const cur = st.testSet && sets.includes(st.testSet) ? st.testSet : '', L = T.filter(t => !cur || t.set === cur);
  const tco = st.tco || 'FR', tenv = st.tenv || ENVS[1], key = tco + '|' + tenv, R0 = t => (t.results || {})[key] || { s: 'Non exécuté' };
  const SL = { 'Réussi': L3('Réussi', 'Passed', 'Bestanden'), 'Échec': L3('Échec', 'Failed', 'Fehlgeschlagen'), 'Bloqué': L3('Bloqué', 'Blocked', 'Blockiert'), 'Non exécuté': L3('À exécuter', 'Not run', 'Offen') }, SC = { 'Réussi': '#10B981', 'Échec': '#EF4444', 'Bloqué': '#F59E0B', 'Non exécuté': '#94A3B8' };
  const cnt = s => L.filter(t => R0(t).s === s).length;
  return `<div class="dash"><div class="tsel"><b style="color:#0F2A4C">${esc(L3('Exécuter la recette en', 'Run tests in', 'Tests ausführen in'))}</b><span class="chip"><select data-al-tco aria-label="${esc(L3('Pays', 'Country', 'Land'))}">${COUNTRIES.map(([k, l]) => `<option value="${k}"${k === tco ? ' selected' : ''}>${k} · ${esc(l)}</option>`).join('')}</select></span><span class="chip"><select data-al-tenv aria-label="${esc(L3('Environnement', 'Environment', 'Umgebung'))}">${ENVS.map(e => `<option value="${esc(e)}"${e === tenv ? ' selected' : ''}>${esc(envS(e))}</option>`).join('')}</select></span><span class="chip"><select data-al-set aria-label="${esc(L3('Campagne', 'Test set', 'Testset'))}"><option value="">${esc(L3('Toutes les campagnes', 'All test sets', 'Alle Testsets'))}</option>${sets.map(s => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></span><span style="flex:1"></span><button type="button" class="btn pri" data-al="newtest">＋ ${esc(L3('Cas de test', 'Test case', 'Testfall'))}</button></div>
  <div class="kp">${['Réussi', 'Échec', 'Bloqué', 'Non exécuté'].map(s => `<div style="border-top:4px solid ${SC[s]}"><b>${cnt(s)}</b>${esc(SL[s])}</div>`).join('')}<div><b>${L.length ? Math.round(cnt('Réussi') / L.length * 100) : 0} %</b>${esc(L3('de réussite · ', 'pass rate · ', 'Erfolgsquote · ') + tco + ' · ' + envS(tenv))}</div></div>
  <div class="tcs">${L.map(t => { const r = R0(t); return `<div class="tc" style="--c:${SC[r.s]}"><div class="h"><b>${esc(t.id)}</b><span>${esc(t.set)}</span><span style="color:${SC[r.s]};font-weight:700">${esc(SL[r.s])}</span></div><h5>${esc(t.name)}</h5><p><b>${esc(L3('Attendu : ', 'Expected: ', 'Erwartet: '))}</b>${esc(t.expected)}</p>${r.by ? `<p style="font-size:12px;color:#64748B">${esc(L3('Exécuté par ', 'Run by ', 'Ausgeführt von ') + who(r.by) + ' · ' + dfr(new Date(r.at + 'T12:00')))}</p>` : ''}<div class="tres" title="${esc(L3('Résultats dans les autres pays et environnements', 'Results elsewhere', 'Weitere Ergebnisse'))}">${Object.entries(t.results || {}).filter(([k, v]) => v.s !== 'Non exécuté').map(([k, v]) => `<span style="background:${SC[v.s]}22;color:${SC[v.s]}">${esc(k.split('|')[0] + ' ' + envS(k.split('|')[1]))}</span>`).join('')}</div>${t.req ? `<p style="font-size:12.5px">↗ <button type="button" class="lk" data-al="goto" data-id="${t.req}">${esc(L3('Demande #', 'Request #', 'Anfrage #') + t.req + ' · ' + ((store().items.find(x => x.id === +t.req) || {}).summary || ''))}</button></p>` : ''}<div class="act"><button type="button" class="ok" data-al="run" data-id="${esc(t.id)}|Réussi">✓ ${esc(SL['Réussi'])}</button><button type="button" class="ko" data-al="run" data-id="${esc(t.id)}|Échec">✕ ${esc(SL['Échec'])}</button><button type="button" class="bl" data-al="run" data-id="${esc(t.id)}|Bloqué">⏸ ${esc(SL['Bloqué'])}</button></div></div>`; }).join('')}</div>
  <p style="color:#64748B;margin-top:12px;font-size:13px">${esc(L3('Chaque cas de recette vérifie une demande d’évolution, pays par pays et environnement par environnement. Un cas en échec renvoie la demande en paramétrage, coche KO dans la grille pays et prépare le message au consultant.', 'Each case is run per country and environment. A failed test opens a pre-filled defect with country and environment, linked to the test case.', 'Jeder Fall wird je Land und Umgebung ausgeführt.'))}</p></div>`;
}
function dashH() {
  const I = store().items.filter(x => x.project === store().project), open = I.filter(x => !CLOSED(x.status));
  const by = (f, L) => { const m = {}; L.forEach(x => { const k = f(x); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const bars = (E2, col, unit) => { const mx = Math.max(1, ...E2.map(e => e[1])); return E2.map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><i style="width:${v / mx * 100}%;background:${col ? col(k) : '#0E7C86'}"></i><b>${v}${unit || ''}</b></div>`).join('') || '<p>—</p>'; };
  const late = open.filter(x => x.estFix && x.estFix < iso(new Date())), turn = open.filter(myTurn).length, cons = open.filter(x => ['En chiffrage', 'En paramétrage'].includes(x.status)).length;
  const charge = open.reduce((n, x) => n + (+x.effort || 0), 0), live = I.filter(x => x.status === 'En production').length;
  const effBy = f => { const m = {}; open.forEach(x => { if (+x.effort) m[f(x)] = (m[f(x)] || 0) + +x.effort; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  return `<div class="dash"><div class="kp"><div><b>${open.length}</b>${esc(L3('demandes en cours', 'open requests', 'offene Anfragen'))}</div><div style="border-top:4px solid #DB2777"><b>${turn}</b>${esc(L3('à vous d’agir', 'your move', 'Sie sind dran'))}</div><div><b>${cons}</b>${esc(L3('chez les consultants', 'with consultants', 'bei Beratern'))}</div><div><b>${charge.toLocaleString('fr-FR')} j</b>${esc(L3('de paramétrage chiffrés', 'estimated config days', 'geschätzte Tage'))}</div><div style="border-top:4px solid #10B981"><b>${live}</b>${esc(L3('en production', 'live', 'live'))}</div><div><b style="color:${late.length ? '#B91C1C' : '#0F2A4C'}">${late.length}</b>${esc(L3('échéances dépassées', 'overdue', 'überfällig'))}</div></div>
  <div class="cards"><div class="card"><h4>${esc(L3('Où en sont les demandes', 'Requests by status', 'Nach Status'))}</h4>${bars(STATUS.map(s => [stL(s), I.filter(x => x.status === s).length]).filter(e => e[1]), k => ST_C[STATUS.find(s => stL(s) === k)] || '#0E7C86')}</div><div class="card"><h4>${esc(L3('Par type de demande', 'By request type', 'Nach Typ'))}</h4>${bars(Object.keys(TYPES).map(t => [TYPES[t], open.filter(x => x.type === t).length]), k => TYPE_C[Object.keys(TYPES).find(t => TYPES[t] === k)])}</div><div class="card"><h4>${esc(L3('Charge chiffrée par consultant (jours)', 'Estimated days by consultant', 'Aufwand je Berater'))}</h4>${bars(effBy(x => who(x.assigned)), null, ' j')}</div><div class="card"><h4>${esc(L3('Par module SAP SF', 'By SAP SF module', 'Nach Modul'))}</h4>${bars(by(x => x.domain, open))}</div>
  <div class="card"><h4>${esc(L3('Demandes en production par pays', 'Requests live by country', 'Live je Land'))}</h4>${bars(COUNTRIES.map(([co, l]) => [co + ' · ' + l, I.filter(x => (x.countries || []).includes(co) && dget(x, co, ENVS[3]) === 'OK').length]))}</div><div class="card"><h4>${esc(L3('Recette KO par environnement', 'UAT failures by environment', 'Abnahmefehler je Umgebung'))}</h4>${bars(ENVS.map(e => [envS(e), I.reduce((n, x) => n + (x.countries || []).filter(co => dget(x, co, e) === 'KO').length, 0)]), () => '#EF4444')}</div><div class="card"><h4>${esc(L3('Par version cible', 'By target release', 'Nach Release'))}</h4>${bars(by(x => x.release || '—', open))}</div><div class="card"><h4>${esc(L3('Par composant', 'By component', 'Nach Komponente'))}</h4>${bars(by(x => x.tool, open))}</div>
  <div class="card" style="grid-column:1/-1"><h4>${esc(L3('À vous d’agir', 'Your move', 'Sie sind dran'))}</h4>${open.filter(myTurn).map(x => `<div style="display:flex;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid #F1F5F9">${av(x.assigned, 26)}<button type="button" class="lk" data-al="goto" data-id="${x.id}">#${x.id}</button>${typeTag(x.type)}<span style="flex:1">${esc(x.summary)}</span>${pill(x.status)}</div>`).join('') || `<p style="color:#64748B">${esc(L3('Rien en attente de votre part.', 'Nothing waiting for you.', 'Nichts offen.'))}</p>`}</div>
  <div class="card" style="grid-column:1/-1"><h4>${esc(L3('Échéances dépassées', 'Overdue', 'Überfällig'))}</h4>${late.length ? late.map(x => `<div style="display:flex;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid #F1F5F9">${av(x.assigned, 26)}<button type="button" class="lk" data-al="goto" data-id="${x.id}">#${x.id}</button><span style="flex:1">${esc(x.summary)}</span>${pill(x.status)}<span style="color:#B91C1C;font-weight:600">${esc(cellVal(x, 'estFix'))}</span></div>`).join('') : `<p style="color:#64748B">${esc(L3('Aucune échéance dépassée.', 'Nothing overdue.', 'Nichts überfällig.'))}</p>`}</div></div></div>`;
}
/* ---------------- présentation « Aurora » du portefeuille de demandes ---------------- */
function deckAlm() {
  const X = window.__EUN_DECK; if (!X || !X.Deck) return null;
  const { E, C: TC, nf, pc } = X, A0 = store(), I = A0.items.filter(x => x.project === A0.project), open = I.filter(x => !CLOSED(x.status)), T = A0.tests.filter(t => t.project === A0.project);
  const by = (f, L) => { const m = {}; L.forEach(x => { const k = f(x); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const charge = open.reduce((n, x) => n + (+x.effort || 0), 0), live = I.filter(x => x.status === 'En production'), turn = open.filter(myTurn), late = open.filter(x => x.estFix && x.estFix < iso(new Date()));
  const prj = A0.project.replace(/_/g, ' ');
  const SECS = [{ key: 'pf', t: L3('Portefeuille', 'Portfolio', 'Portfolio'), d: L3('Demandes d’évolution par statut et par type', 'Requests by status and type', 'Anfragen nach Status') }, { key: 'geo', t: L3('Pays et environnements', 'Countries & environments', 'Länder & Umgebungen'), d: L3('Avancement du déploiement pays par pays', 'Deployment progress by country', 'Rollout je Land') }, { key: 'chg', t: L3('Charge et consultants', 'Effort and consultants', 'Aufwand und Berater'), d: L3('Jours chiffrés, modules et composants', 'Estimated days, modules, components', 'Tage und Module') }, { key: 'pln', t: L3('Planning', 'Timeline', 'Zeitplan'), d: L3('Calendrier des demandes en cours', 'Calendar of open requests', 'Kalender') }, { key: 'uat', t: L3('Recette', 'Testing', 'Abnahme'), d: L3('Résultats des cas de test', 'Test case results', 'Testergebnisse') }, { key: 'nxt', t: L3('Décisions attendues', 'Decisions needed', 'Entscheidungen'), d: L3('Ce qui attend la RH', 'What HR must do', 'Was HR tun muss') }];
  const Dk = X.Deck({ L: L3, accent: '#06B6D4', accent2: '#6366F1', module: L3('Ticket Consultants SAP', 'SAP Consultant Tickets', 'SAP-Berater-Tickets') + ' · ' + prj, sections: SECS, source: L3('Source : Ticket Consultants SAP Eunomia · projet ', 'Source: SAP consultant tickets · project ', 'Quelle: SAP-Berater-Tickets · Projekt ') + prj + ' · ' + new Date().toLocaleDateString('fr-FR') });
  const A = Dk.acc, A2 = Dk.acc2, P = X.PAL;
  Dk.cover({ title: L3('Comité de pilotage SIRH : ', 'HRIS steering committee: ', 'HRIS-Lenkungsausschuss: ') + nf(open.length) + L3(' évolutions en cours', ' changes in progress', ' Änderungen'), sub: L3('Paramétrage SAP SuccessFactors, business rules et spécificités pays : avancement, charge, recette et décisions attendues.', 'SAP SuccessFactors configuration, business rules and country specifics.', 'SAP-SF-Konfiguration und Länderspezifika.'), for: L3('Comité de pilotage SIRH', 'HRIS steering committee', 'Lenkungsausschuss'), by: meName(), kpis: [{ l: L3('Demandes en cours', 'Open requests', 'Offen'), v: nf(open.length), s: nf(live.length) + L3(' en production', ' live', ' live'), link: 'sec-pf' }, { l: L3('Charge chiffrée', 'Estimated effort', 'Aufwand'), v: nf(charge, charge % 1 ? 1 : 0) + L3(' j', ' d', ' T'), s: L3('de paramétrage restant', 'of configuration', 'Konfiguration'), link: 'sec-chg' }, { l: L3('À vous d’agir', 'Your move', 'Sie sind dran'), v: nf(turn.length), s: L3('devis ou recettes en attente', 'quotes or tests waiting', 'wartend'), sc: turn.length ? '#FDA4AF' : '#6EE7B7', link: 'sec-nxt' }] });
  Dk.agenda({ title: L3('Pilotage des évolutions SIRH', 'HRIS change steering', 'HRIS-Änderungssteuerung') });
  Dk.divider('pf', { kpis: [{ l: L3('Demandes en cours', 'Open', 'Offen'), v: nf(open.length), s: nf(I.length) + L3(' au total', ' in total', ' gesamt') }, { l: L3('En production', 'Live', 'Live'), v: nf(live.length), s: pc(I.length ? live.length / I.length * 100 : 0, 0) + L3(' du portefeuille', ' of portfolio', ' des Portfolios') }, { l: L3('Échéances dépassées', 'Overdue', 'Überfällig'), v: nf(late.length), s: late.length ? L3('à replanifier', 'to reschedule', 'neu planen') : L3('aucune', 'none', 'keine') }] });
  Dk.slide('pf', L3('Un portefeuille de ', 'A portfolio of ', 'Portfolio mit ') + nf(I.length) + L3(' demandes, dont ', ' requests, ', ' Anfragen, ') + nf(open.filter(x => x.status === 'En paramétrage').length) + L3(' en paramétrage et ', ' configuring and ', ' in Konfig., ') + nf(open.filter(x => x.status === 'En recette').length) + L3(' en recette', ' in UAT', ' in Abnahme'), L3('Cycle de vie des demandes d’évolution et répartition par nature', 'Request lifecycle and split by type', 'Lebenszyklus und Typen'), els => {
    const flow = ['Demandée', 'En chiffrage', 'Devis à valider', 'En paramétrage', 'En recette', 'En production'];
    els.push(...X.card(36, 106, 888, 150, { title: L3('Cycle de vie', 'Lifecycle', 'Lebenszyklus'), sub: L3('nombre de demandes par étape', 'requests per stage', 'Anfragen je Stufe') }));
    flow.forEach((s, i) => { const n = I.filter(x => x.status === s).length, x = 52 + i * 144, col = ST_C[s] || A; els.push(E.rect(x, 146, 132, 96, '#F7F8FA', { l: '#E1E5EB', lw: .6 }), E.text(x + 12, 158, 110, 34, nf(n), { s: 24, b: true, c: RH_TURN(s) ? '#A8843F' : '#13233F' }), E.text(x + 12, 196, 112, 24, stL(s), { s: 8, b: true, c: TC.TX, lh: 1.15 }), E.text(x + 12, 222, 112, 12, RH_TURN(s) ? L3('action RH', 'HR action', 'HR-Aktion') : s === 'En production' ? L3('terminé', 'done', 'fertig') : L3('chez le consultant', 'with consultant', 'beim Berater'), { s: 6.4, c: RH_TURN(s) ? TC.NEG : TC.MUT, cap: true, sp: .3, b: true })); if (i < flow.length - 1) els.push(X.chev(x + 135, 188, 7, '#94A3B8', 1.4)); });
    els.push(...X.card(36, 268, 300, 232, { title: L3('Par type de demande', 'By request type', 'Nach Typ') }), ...X.donut(48, 330, 104, Object.keys(TYPES).map(k => ({ l: TYPES[k], v: I.filter(x => x.type === k).length, c: TYPE_C[k] })), { center: { v: nf(I.length), l: L3('demandes', 'requests', 'Anfragen') }, lw: 160 }));
    els.push(...X.card(348, 268, 300, 232, { title: L3('Par module SAP SF', 'By SAP SF module', 'Nach Modul'), sub: L3('demandes en cours', 'open requests', 'offen') }), ...X.hbar(364, 302, 268, 190, by(x => x.domain, open).slice(0, 7).map(([l, v]) => ({ l, v })), { lw: 112, c: A, c2: A2, rank: true, rmax: 26 }));
    els.push(...X.insight(660, 268, 264, 232, { c: A, c2: A2, items: [nf(turn.length) + L3(' demande(s) attendent une décision RH (devis ou recette).', ' request(s) await an HR decision.', ' warten auf HR.'), nf(live.length) + L3(' évolution(s) déjà en production.', ' already live.', ' live.'), late.length ? nf(late.length) + L3(' échéance(s) dépassée(s) à replanifier.', ' overdue.', ' überfällig.') : L3('Aucune échéance dépassée.', 'Nothing overdue.', 'Nichts überfällig.')], per: 56 }));
  }, '');
  const st2 = (co, e) => { const L = I.filter(x => (x.countries || []).includes(co) && dget(x, co, e) !== 'N/A'), ok = L.filter(x => dget(x, co, e) === 'OK').length, ko = L.filter(x => dget(x, co, e) === 'KO').length; return { n: L.length, ok, ko, p: L.length ? ok / L.length * 100 : null }; };
  const prodOk = COUNTRIES.map(([co]) => st2(co, ENVS[3]).ok).reduce((s, x) => s + x, 0), koAll = I.reduce((n, x) => n + (x.countries || []).reduce((m, co) => m + ENVS.filter(e => dget(x, co, e) === 'KO').length, 0), 0);
  Dk.divider('geo', { kpis: [{ l: L3('Pays couverts', 'Countries covered', 'Länder'), v: nf(new Set(I.flatMap(x => x.countries || [])).size), s: COUNTRIES.map(c => c[0]).join(' · ') }, { l: L3('Activations en production', 'Production go-lives', 'Go-lives'), v: nf(prodOk), s: L3('couples demande × pays', 'request × country pairs', 'Anfrage × Land') }, { l: L3('Recettes KO', 'Failed tests', 'Abnahme KO'), v: nf(koAll), s: koAll ? L3('renvoyées en paramétrage', 'sent back to configuration', 'zurück') : L3('aucune', 'none', 'keine') }] });
  Dk.slide('geo', L3('Taux de validation par pays et par environnement', 'Validation rate by country and environment', 'Validierungsquote je Land und Umgebung'), L3('Part des demandes validées dans chaque couple pays × environnement · KO signalés', 'Share validated per country × environment · failures flagged', 'Anteil validiert'), els => {
    els.push(...X.card(36, 106, 560, 394, { title: L3('Carte de chaleur du déploiement', 'Deployment heatmap', 'Rollout-Heatmap'), sub: L3('plus la case est foncée, plus le déploiement est avancé', 'darker = further deployed', 'dunkler = weiter') }), ...X.heat(52, 146, 528, 340, { rows: COUNTRIES.map(c => c[0] + ' · ' + c[1]), cols: ENVS.map(envS), vals: COUNTRIES.map(([co]) => ENVS.map(e => st2(co, e).p)), max: 100, c: A, fmt: v => pc(v, 0), rl: 130, chMax: 44 }));
    const rows = COUNTRIES.map(([co, l]) => ({ l: co + ' · ' + l, v: st2(co, ENVS[3]).ok })).sort((a, b) => b.v - a.v);
    els.push(...X.card(608, 106, 316, 236, { title: L3('Demandes en production par pays', 'Live requests by country', 'Live je Land') }), ...X.hbar(624, 144, 284, 190, rows, { lw: 110, c: A, c2: A2, rmax: 26 }));
    els.push(...X.insight(608, 354, 316, 146, { c: A, c2: A2, per: 30, items: [L3('La Production n’est validée qu’après la recette en Test du même pays.', 'Production is validated only after Test in the same country.', 'Produktion erst nach Test.'), koAll ? nf(koAll) + L3(' recette(s) KO renvoyée(s) au consultant.', ' failed test(s) sent back.', ' KO zurück.') : L3('Aucun KO en cours.', 'No failure pending.', 'Kein KO.')] }));
  }, '');
  const effBy = f => { const m = {}; open.forEach(x => { if (+x.effort) m[f(x)] = (m[f(x)] || 0) + +x.effort; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  Dk.divider('chg', { kpis: [{ l: L3('Charge chiffrée', 'Estimated effort', 'Aufwand'), v: nf(charge, 1) + L3(' j', ' d', ' T'), s: L3('demandes en cours', 'open requests', 'offen') }, { l: L3('Consultants mobilisés', 'Consultants involved', 'Berater'), v: nf(new Set(open.map(x => x.assigned).filter(a => CONSULTANTS.some(c => c.id === a))).size), s: CONSULTANTS.map(c => c.nm.split(' ')[0]).join(', ') }, { l: L3('Charge moyenne', 'Average effort', 'Ø Aufwand'), v: nf(open.filter(x => +x.effort).length ? charge / open.filter(x => +x.effort).length : 0, 1) + L3(' j', ' d', ' T'), s: L3('par demande chiffrée', 'per estimated request', 'je Anfrage') }] });
  Dk.slide('chg', nf(charge, 1) + L3(' jours de paramétrage chiffrés, dont ', ' estimated days, ', ' Tage, davon ') + ((effBy(x => who(x.assigned))[0] || ['—', 0])[1]) + L3(' j pour ', ' d for ', ' T für ') + ((effBy(x => who(x.assigned))[0] || ['—'])[0]), L3('Répartition de la charge par consultant, module et composant', 'Effort by consultant, module and component', 'Aufwand je Berater, Modul'), els => {
    els.push(...X.card(36, 106, 440, 230, { title: L3('Charge par consultant (jours)', 'Effort by consultant (days)', 'Aufwand je Berater (Tage)') }), ...X.hbar(52, 146, 408, 180, effBy(x => who(x.assigned)).map(([l, v]) => ({ l, v })), { lw: 130, c: A, c2: A2, rank: true, fmt: v => nf(v, 1) + ' j', rmax: 34 }));
    els.push(...X.card(488, 106, 436, 230, { title: L3('Charge par module (jours)', 'Effort by module (days)', 'Aufwand je Modul') }), ...X.donut(504, 144, 140, effBy(x => x.domain).map(([l, v], i) => ({ l, v, c: P[i] })), { center: { v: nf(charge, 0) + ' j', l: L3('chiffrés', 'estimated', 'geschätzt') }, lw: 250 }));
    const rows = open.filter(x => +x.effort).sort((a, b) => b.effort - a.effort).slice(0, 4);
    els.push(...X.card(36, 348, 888, 152, { title: L3('Demandes les plus lourdes', 'Largest requests', 'Größte Anfragen') }), ...X.table(44, 378, 872, ['#', L3('Demande', 'Request', 'Anfrage'), L3('Type', 'Type', 'Typ'), L3('Consultant', 'Consultant', 'Berater'), L3('Statut', 'Status', 'Status'), L3('Charge', 'Effort', 'Aufwand')], rows.map(x => [String(x.id), { t: x.summary, b: false, s: 7.2 }, { t: TYPES[x.type], pill: TYPE_C[x.type] }, { t: who(x.assigned), b: false, c: TC.MUT }, { t: stL(x.status), pill: ST_C[x.status] || A }, { t: nf(x.effort, 1) + ' j', b: true }]), { cw: [.06, .42, .16, .14, .12, .1], rh: 22, al: ['l', 'l', 'l', 'l', 'r', 'r'] }));
  }, '');
  const gr = open.filter(x => x.start || x.estFix).sort((a, b) => String(a.start || a.detected).localeCompare(String(b.start || b.detected))).slice(0, 12);
  if (gr.length) { const t0 = gr.map(x => x.start || x.detected).sort()[0], t1 = gr.map(x => x.estFix || x.detected).sort().slice(-1)[0];
    Dk.slide('pln', L3('Calendrier des ', 'Timeline of ', 'Zeitplan für ') + nf(gr.length) + L3(' demandes en cours', ' open requests', ' offene Anfragen'), L3('Du début du paramétrage à l’échéance souhaitée · remplissage = avancement', 'From configuration start to due date · fill = progress', 'Fortschritt'), els => {
      els.push(...X.card(36, 106, 888, 394, {}), ...X.gantt(52, 120, 856, 360, { from: t0, to: t1 > iso(new Date()) ? t1 : iso(new Date(Date.now() + 30 * 864e5)), today: iso(new Date()), lw: 300, rows: gr.map(x => ({ l: '#' + x.id + ' ' + (x.summary.length > 44 ? x.summary.slice(0, 43) + '…' : x.summary), sub: who(x.assigned).split(' ')[0], s: x.start || x.detected, e: x.estFix || x.detected, p: +x.progress || 0, c: TYPE_C[x.type] })) }));
    }, ''); }
  const res = s => T.reduce((n, t) => n + Object.values(t.results || {}).filter(r => r.s === s).length, 0), runs = res('Réussi') + res('Échec') + res('Bloqué');
  Dk.slide('uat', L3('Recette : ', 'Testing: ', 'Abnahme: ') + pc(runs ? res('Réussi') / runs * 100 : null, 0) + L3(' de réussite sur ', ' pass rate over ', ' Erfolg bei ') + nf(runs) + L3(' exécutions', ' runs', ' Läufen'), L3('Cas de test joués par pays et par environnement', 'Test runs by country and environment', 'Testläufe je Land'), els => {
    els.push(...X.card(36, 106, 300, 220, { title: L3('Résultats des exécutions', 'Run results', 'Ergebnisse') }), ...X.donut(52, 140, 120, [{ l: L3('Réussi', 'Passed', 'Bestanden'), v: res('Réussi'), c: TC.POS }, { l: L3('Échec', 'Failed', 'Fehlgeschlagen'), v: res('Échec'), c: TC.NEG }, { l: L3('Bloqué', 'Blocked', 'Blockiert'), v: res('Bloqué'), c: TC.AMB }], { center: { v: nf(runs), l: L3('exécutions', 'runs', 'Läufe') }, lw: 150 }));
    els.push(...X.card(348, 106, 576, 220, { title: L3('Exécutions par pays (Test)', 'Runs by country (Test)', 'Läufe je Land (Test)') }), ...X.colChart(364, 144, 544, 174, { cats: COUNTRIES.map(c => c[0]), series: [{ n: L3('Réussi', 'Passed', 'Bestanden'), v: COUNTRIES.map(([co]) => T.filter(t => ((t.results || {})[co + '|' + ENVS[1]] || {}).s === 'Réussi').length), c: TC.POS }, { n: L3('Échec', 'Failed', 'Fehlgeschlagen'), v: COUNTRIES.map(([co]) => T.filter(t => ((t.results || {})[co + '|' + ENVS[1]] || {}).s === 'Échec').length), c: TC.NEG }], stack: true }));
    els.push(...X.card(36, 338, 888, 162, { title: L3('Cas de test', 'Test cases', 'Testfälle') }), ...X.table(44, 368, 872, ['ID', L3('Cas de test', 'Test case', 'Testfall'), L3('Demande', 'Request', 'Anfrage'), L3('Pays joués', 'Countries run', 'Länder'), L3('Dernier résultat', 'Last result', 'Letztes Ergebnis')], T.slice(0, 5).map(t => { const R = Object.entries(t.results || {}).filter(([, r]) => r.s !== 'Non exécuté'), last = R.sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)))[0]; return [t.id, { t: t.name, b: false, s: 7.2 }, t.req ? '#' + t.req : '—', { t: R.map(([k]) => k.split('|')[0]).filter((v, i, a) => a.indexOf(v) === i).join(', ') || '—', b: false, c: TC.MUT }, last ? { t: last[1].s, pill: last[1].s === 'Réussi' ? TC.POS : last[1].s === 'Échec' ? TC.NEG : TC.AMB } : { t: L3('À jouer', 'To run', 'Offen'), pill: TC.MUT }]; }), { cw: [.08, .44, .12, .18, .18], rh: 21, al: ['l', 'l', 'l', 'l', 'r'] }));
  }, '');
  Dk.slide('nxt', nf(turn.length) + L3(' décision(s) attendue(s) de la RH', ' decision(s) expected from HR', ' Entscheidung(en)'), L3('Devis à valider, recettes à mener, réponses consultants à lire', 'Quotes to approve, tests to run, replies to read', 'Offene Punkte'), els => {
    const L = turn.slice(0, 8);
    els.push(...X.card(36, 106, 600, 394, { title: L3('À vous d’agir', 'Your move', 'Sie sind dran') }), ...X.table(44, 140, 584, ['#', L3('Demande', 'Request', 'Anfrage'), L3('Consultant', 'Consultant', 'Berater'), L3('Action attendue', 'Expected action', 'Aktion')], L.map(x => [String(x.id), { t: x.summary, b: false, s: 7.2 }, { t: who(x.assigned), b: false, c: TC.MUT }, { t: x.status === 'Devis à valider' ? L3('Valider le devis', 'Approve quote', 'Angebot') : x.status === 'En recette' ? L3('Recetter', 'Run UAT', 'Testen') : L3('Répondre', 'Reply', 'Antworten'), pill: x.status === 'Devis à valider' ? '#DB2777' : x.status === 'En recette' ? '#8B5CF6' : A }]), { cw: [.08, .52, .2, .2], rh: Math.min(40, 340 / (L.length + 1)), al: ['l', 'l', 'l', 'r'] }));
    els.push(...X.insight(648, 106, 276, 394, { c: A, c2: A2, title: L3('Proposition de décisions', 'Proposed decisions', 'Entscheidungen'), items: [open.filter(x => x.status === 'Devis à valider').length ? L3('Valider ', 'Approve ', 'Freigeben: ') + open.filter(x => x.status === 'Devis à valider').length + L3(' devis (', ' quote(s) (', ' Angebote (') + nf(open.filter(x => x.status === 'Devis à valider').reduce((n, x) => n + (+x.effort || 0), 0), 1) + L3(' j).', ' d).', ' T).') : '', open.filter(x => x.status === 'En recette').length ? L3('Planifier la recette de ', 'Schedule UAT for ', 'Abnahme: ') + open.filter(x => x.status === 'En recette').length + L3(' demande(s) livrée(s) en Test.', ' request(s) delivered in Test.', ' Anfragen.') : '', late.length ? L3('Replanifier ', 'Reschedule ', 'Neu planen: ') + late.length + L3(' échéance(s) dépassée(s).', ' overdue item(s).', ' überfällig.') : '', L3('Arbitrer les priorités pays pour la version ', 'Arbitrate country priorities for release ', 'Prioritäten für Release ') + (RELEASES[0] || '') + '.'], per: 70 }));
  }, '');
  return Dk.finish();
}
function deckAlmShow() { const X = window.__EUN_DECK, S2 = deckAlm(); if (!S2) return; const meta = { title: L3('Comité de pilotage SIRH', 'HRIS steering committee', 'HRIS-Lenkungsausschuss') + ' — ' + store().project.replace(/_/g, ' '), author: meName(), accent: '#06B6D4', accent2: '#6366F1' }; const exp = f => X.save('Pilotage-evolutions-SIRH-' + new Date().toISOString().slice(0, 10), S2, meta, f); if (X.preview) X.preview(S2, { title: meta.title, accent: meta.accent, accent2: meta.accent2, onExport: exp }); else exp('pptx'); }

function paint() {
  if (!st.open) return; if (!canSee()) { closeA(); return; }
  ensureCss();
  let o = document.getElementById('eun-alm');
  if (!o) { o = document.createElement('div'); o.id = 'eun-alm'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', L3('Ticket Consultants SAP', 'SAP Consultant Tickets', 'SAP-Berater-Tickets')); document.body.appendChild(o); }
  const keep = s => { const e = o.querySelector(s); return e ? e.scrollTop : 0; }, ls = keep('.cs-list'), ds = keep('.cs-det');
  const act = document.activeElement, ak = act && act.getAttribute && (act.getAttribute('data-al-q') != null ? 'q' : act.hasAttribute && act.hasAttribute('data-al-draft') ? 'draft' : act.getAttribute('data-alv')), sel = act && act.selectionStart;
  const A = store(), cnt = k => A.items.filter(x => x.project === A.project && !CLOSED(x.status) && (k === 'home' || x.type === k)).length;
  const listNav = ['home', 'fct', 'pays', 'br', 'wf'].includes(st.nav);
  o.innerHTML = `<div class="cs-hd">${window.__EUN_MENU ? window.__EUN_MENU.html('alm', {}) : ''}<button type="button" class="cs-logo" data-al="home" title="${esc(L3('Retour à la page d’accueil', 'Back to home page', 'Zur Startseite'))}"><i>E</i>Eunomia</button><span class="cs-tt"><b>${esc(L3('Ticket Consultants SAP', 'SAP Consultant Tickets', 'SAP-Berater-Tickets'))}</b><small>${esc(L3('Demandes d’évolution du SIRH aux consultants SAP', 'HRIS change requests to our SAP consultants: configuration, business rules, country specifics', 'HRIS-Änderungsanfragen an SAP-Berater'))}</small></span><span class="cs-sp"></span>
    <span class="cs-prj">${esc(L3('Projet', 'Project', 'Projekt'))}<select data-al-prj aria-label="${esc(L3('Projet', 'Project', 'Projekt'))}">${PROJECTS.map(p => `<option value="${esc(p)}"${p === A.project ? ' selected' : ''}>${esc(p.replace(/_/g, ' '))}</option>`).join('')}</select></span>
    <span class="cs-srch">${svg('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5')}<input data-al-q value="${esc(st.q || '')}" placeholder="${esc(L3('Rechercher une demande, un objet, un pays…', 'Search requests, objects, countries…', 'Anfragen suchen…'))}" aria-label="${esc(L3('Rechercher', 'Search', 'Suchen'))}"></span>
    <button type="button" class="btn" data-al="deck" style="white-space:nowrap">▶ ${esc(L3('Présentation', 'Presentation', 'Präsentation'))}</button><button type="button" class="cs-new" data-al="new">＋ ${esc(L3('Nouvelle demande', 'New request', 'Neue Anfrage'))}</button></div>
  <div class="cs-nav" role="tablist">${NAV().map(([k, l]) => `<button type="button" role="tab" aria-selected="${st.nav === k}" class="${st.nav === k ? 'on' : ''}" data-al="nav" data-id="${k}">${esc(l)}${['home', 'fct', 'pays', 'br', 'wf'].includes(k) ? `<span class="n">${cnt(k)}</span>` : ''}</button>`).join('')}<span class="cs-navi">${esc(L3('Projet ', 'Project ', 'Projekt ') + A.project.replace(/_/g, ' ') + ' · ' + (NAV().find(n => n[0] === st.nav) || ['', ''])[1])}</span></div>
  <div class="cs-body">${listNav ? `<div class="cs-bar"><button type="button" class="chip${st.mine ? ' on' : ''}" data-al="chipmine">${esc(L3('À moi d’agir', 'My move', 'Ich bin dran'))}</button><button type="button" class="chip${st.closed ? ' on' : ''}" data-al="chipclosed">${esc(L3('Inclure les clos', 'Include closed', 'Geschlossene'))}</button><span class="chip"><select data-al-fc aria-label="${esc(L3('Consultant', 'Consultant', 'Berater'))}"><option value="">${esc(L3('Tous les consultants', 'All consultants', 'Alle Berater'))}</option>${people().map(p => `<option value="${esc(p.id)}"${st.fc === p.id ? ' selected' : ''}>${esc(p.nm)}</option>`).join('')}</select></span><span class="chip"><select data-al-fco aria-label="${esc(L3('Pays', 'Country', 'Land'))}"><option value="">${esc(L3('Tous les pays', 'All countries', 'Alle Länder'))}</option>${COUNTRIES.map(([k, l]) => `<option value="${k}"${st.fco === k ? ' selected' : ''}>${k} · ${esc(l)}</option>`).join('')}</select></span><span class="chip"><select data-al-fd aria-label="${esc(L3('Domaine', 'Domain', 'Bereich'))}"><option value="">${esc(L3('Tous les modules', 'All modules', 'Alle Module'))}</option>${DOMAINS.map(d => `<option${st.fd === d ? ' selected' : ''}>${esc(d)}</option>`).join('')}</select></span><span class="chip"><select data-al-fp aria-label="${esc(L3('Priorité', 'Priority', 'Priorität'))}"><option value="">${esc(L3('Toutes priorités', 'All priorities', 'Alle Prioritäten'))}</option>${PRIO.map(p => `<option${st.fp === p ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></span><button type="button" class="cs-ic" data-al="csv" title="${esc(L3('Exporter (CSV)', 'Export (CSV)', 'Export (CSV)'))}">${svg('M12 3v12M7 10l5 5 5-5M5 21h14')}</button><button type="button" class="cs-ic" data-al="clrf" title="${esc(L3('Réinitialiser les filtres', 'Reset filters', 'Filter zurücksetzen'))}">${svg('M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5')}</button>
      <span class="cs-vw" role="group">${['list', 'kanban', 'plan'].map(v => `<button type="button" class="${(st.view === 'grid' ? 'list' : st.view) === v ? 'on' : ''}" data-al="view" data-id="${v}">${esc(v === 'list' ? L3('Liste', 'List', 'Liste') : v === 'kanban' ? L3('Kanban', 'Kanban', 'Kanban') : L3('Planning', 'Timeline', 'Zeitplan'))}</button>`).join('')}</span></div>
    ${st.view === 'kanban' ? kanbanH() : st.view === 'plan' ? planH() : (st.det === false ? `<div class="cs-split one">${listH()}</div>` : `<div class="cs-split">${listH()}${detailH()}</div>`)}` : st.nav === 'test' ? testsH() : st.nav === 'cov' ? covH() : dashH()}</div>`;
  const nl = o.querySelector('.cs-list'); if (nl) nl.scrollTop = ls; const nd = o.querySelector('.cs-det'); if (nd) nd.scrollTop = ds;
  if (ak) { const el = ak === 'q' ? o.querySelector('[data-al-q]') : ak === 'draft' ? o.querySelector('[data-al-draft]') : o.querySelector(`[data-alv="${ak}"]`); if (el) { el.focus(); try { el.setSelectionRange(sel, sel); } catch (e) {} } }
  if (st.tab === 'conv' && !st.keepScroll) { const c = o.querySelector('.cs-det'); if (c && st.scrollBottom) { c.scrollTop = c.scrollHeight; st.scrollBottom = false; } }
  paintModal();
}

/* ---------------- fenêtres ---------------- */
function paintModal() {
  let m = document.getElementById('eun-alm-m');
  if (!st.modal || !st.open) { if (m) m.remove(); return; }
  if (!m) { m = document.createElement('div'); m.id = 'eun-alm-m'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.appendChild(m); }
  const f = st.nf, P = people(), opt = (L, cur, fn = x => x) => L.map(x => `<option value="${esc(typeof x === 'object' ? x.id : x)}"${String(typeof x === 'object' ? x.id : x) === String(cur) ? ' selected' : ''}>${esc(typeof x === 'object' ? x.nm : fn(x))}</option>`).join('');
  if (st.modal === 'test') { m.innerHTML = `<div class="bx"><div class="bh">${esc(L3('Nouveau cas de test', 'New test case', 'Neuer Testfall'))}</div><div class="bb"><label class="w">${esc(L3('Campagne', 'Test set', 'Testset'))}<input data-aln="set" value="${esc(f.set || '')}" placeholder="${esc(L3('ex. Recette lot 2 - Paie', 'e.g. UAT lot 2 - Payroll', 'z. B. Abnahme Los 2'))}"></label><label class="w">${esc(L3('Cas de test', 'Test case', 'Testfall'))}<input data-aln="name" value="${esc(f.name || '')}"></label><label class="w">${esc(L3('Demande vérifiée', 'Request under test', 'Geprüfte Anfrage'))}<select data-aln="req"><option value="">—</option>${store().items.filter(x => x.project === store().project && x.status !== 'Refusée').map(x => `<option value="${x.id}"${String(f.req) === String(x.id) ? ' selected' : ''}>${esc('#' + x.id + ' · ' + x.summary)}</option>`).join('')}</select></label><label class="w">${esc(L3('Résultat attendu', 'Expected result', 'Erwartetes Ergebnis'))}<textarea data-aln="expected">${esc(f.expected || '')}</textarea></label></div><div class="bf"><button type="button" data-al="mclose">${esc(L3('Annuler', 'Cancel', 'Abbrechen'))}</button><button type="button" class="pri" data-al="mtest">${esc(L3('Créer', 'Create', 'Anlegen'))}</button></div></div>`; return; }
  const type = f.type || 'fct', TD = { fct: L3('Ajouter une capacité qui n’existe pas encore dans le SIRH', 'Add a capability the HRIS lacks', 'Neue Fähigkeit'), pays: L3('Adapter le SIRH à une règle locale, légale ou conventionnelle', 'Adapt to a local legal rule', 'Lokale Regel umsetzen'), br: L3('Automatiser un calcul, un contrôle ou une alimentation de champ', 'Automate a calculation or check', 'Berechnung automatisieren'), wf: L3('Modifier un circuit de validation, des droits ou un paramétrage', 'Change an approval flow, rights or settings', 'Workflow oder Rechte ändern') };
  const lbl = (k, t, req) => `<label${k === 'w' ? ' class="w"' : ''}>${esc(t)}${req ? ' *' : ''}`;
  m.innerHTML = `<div class="bx"><div class="bh">${esc(L3('Nouvelle demande d’évolution', 'New change request', 'Neue Änderungsanfrage'))}<small>${esc(L3('Adressée à un consultant SAP · périmètre ', 'Sent to an SAP consultant · scope ', 'An SAP-Berater · ') + store().project.replace(/_/g, ' '))}</small></div>
  <div class="tp">${Object.entries(TYPES).map(([k, v]) => `<button type="button" class="${k === type ? 'on' : ''}" data-al="ntype" data-id="${k}">${esc(v)}<small>${esc(TD[k])}</small></button>`).join('')}</div><div class="bb">
  ${lbl('w', L3('Intitulé de la demande', 'Request title', 'Titel'), 1)}<input data-aln="summary" value="${esc(f.summary || '')}" placeholder="${esc(type === 'pays' ? L3('ex. Espagne : prime de vacances versée en juin et décembre', 'e.g. Spain: holiday bonus in June and December', 'z. B. Spanien: Urlaubsgeld') : type === 'br' ? L3('ex. Calcul automatique de l’ancienneté à la date d’entrée groupe', 'e.g. Auto-compute seniority', 'z. B. Betriebszugehörigkeit') : L3('Résumez la demande en une phrase', 'One-sentence summary', 'In einem Satz'))}"></label>
  ${lbl('', L3('Consultant', 'Consultant', 'Berater'))}<select data-aln="assigned">${opt(P.filter(p => CONSULTANTS.some(c => c.id === p.id)), f.assigned || CONSULTANTS[0].id)}</select></label>
  ${lbl('', L3('Priorité', 'Priority', 'Priorität'))}<select data-aln="prio">${opt(PRIO, f.prio || PRIO[1])}</select></label>
  ${lbl('', L3('Module SAP SF', 'SAP SF module', 'SAP-SF-Modul'))}<select data-aln="domain">${opt(DOMAINS, f.domain || DOMAINS[0])}</select></label>
  ${lbl('', L3('Composant', 'Component', 'Komponente'))}<select data-aln="tool">${opt(TOOLS, f.tool || (type === 'br' ? TOOLS[0] : type === 'wf' ? TOOLS[1] : TOOLS[2]))}</select></label>
  ${lbl('', L3('Objet concerné', 'Object', 'Objekt'))}<select data-aln="obj"><option value="">—</option>${opt(OBJS, f.obj || '')}</select></label>
  ${type === 'br' ? lbl('', L3('Déclencheur', 'Trigger', 'Auslöser')) + `<select data-aln="trig">${opt(TRIGS, f.trig || TRIGS[0])}</select></label>` : lbl('', L3('Version cible', 'Target release', 'Zielrelease')) + `<select data-aln="release">${opt(RELEASES, f.release || RELEASES[0])}</select></label>`}
  ${lbl('', L3('Échéance souhaitée', 'Desired date', 'Wunschtermin'))}<input type="date" data-aln="estFix" value="${esc(f.estFix || '')}"></label>
  ${lbl('w', L3('Besoin métier', 'Business need', 'Fachlicher Bedarf'), 1)}<textarea data-aln="desc" placeholder="${esc(L3('Pourquoi cette évolution, pour quelle population, quel problème elle règle aujourd’hui', 'Why, for whom, which problem', 'Warum, für wen'))}">${esc(f.desc || '')}</textarea></label>
  ${lbl('w', type === 'br' ? L3('Règle attendue (si… alors…)', 'Expected rule (if… then…)', 'Erwartete Regel') : L3('Fonctionnement attendu', 'Expected behaviour', 'Erwartetes Verhalten'))}<textarea data-aln="regle" style="min-height:80px" placeholder="${esc(type === 'br' ? L3('Si [condition] alors [action] ; sinon… Préciser les exceptions et les différences par pays.', 'If [condition] then [action]…', 'Wenn… dann…') : L3('Écrans, champs, étapes, droits : ce que l’utilisateur doit voir et pouvoir faire', 'Screens, fields, steps, rights', 'Masken, Felder, Schritte'))}">${esc(f.regle || '')}</textarea></label>
  ${lbl('w', L3('Critères d’acceptation', 'Acceptance criteria', 'Abnahmekriterien'))}<textarea data-aln="crit" style="min-height:64px" placeholder="${esc(L3('Ce que la recette devra constater pour valider la demande', 'What UAT must observe', 'Was die Abnahme prüft'))}">${esc(f.crit || '')}</textarea></label>
  <div class="w" style="display:flex;flex-direction:column;gap:6px;color:#475569;font-size:12.5px;font-weight:600">${esc(L3('Pays concernés', 'Countries in scope', 'Betroffene Länder'))}<span style="display:flex;gap:6px;flex-wrap:wrap">${COUNTRIES.map(([k, l]) => `<button type="button" class="btn" style="border-radius:999px;font-weight:600;${(f.countries || ['FR']).includes(k) ? 'background:#0F2A4C;color:#fff;border-color:#0F2A4C' : ''}" data-al="nco" data-id="${k}">${k} · ${esc(l)}</button>`).join('')}</span></div>
  ${lbl('w', L3('Pièces jointes', 'Attachments', 'Anhänge'))}<input type="file" data-alnf multiple><small style="font-weight:400">${f.files && f.files.length ? esc(f.files.map(x => x.name).join(', ')) : esc(L3('spécifications, classeur de paramétrage, exemples, textes réglementaires…', 'specs, config workbook, examples…', 'Spezifikationen, Beispiele…'))}</small></label></div>
  <div class="bf"><button type="button" data-al="mclose">${esc(L3('Annuler', 'Cancel', 'Abbrechen'))}</button><button type="button" class="pri" data-al="mnew">${esc(L3('Envoyer la demande au consultant', 'Send to consultant', 'An Berater senden'))}</button></div></div>`;
}

const IT = id => store().items.find(x => String(x.id) === String(id));
const hist = (it, t) => it.hist.push({ at: new Date().toISOString(), by: meName(), t });
let pend = {};
const b64 = async file => { const u = new Uint8Array(await file.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
async function attach(it, files) {
  for (const f of files) { if (f.size > 1.5 * 1048576) { toast(f.name + L3(' : 1,5 Mo maximum.', ': 1.5 MB max.', ': max. 1,5 MB.'), 'w'); continue; } it.att.push({ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: f.name, size: f.size, type: f.type, by: meLogin(), at: new Date().toISOString(), data: await b64(f) }); hist(it, L3('Pièce jointe ajoutée : ', 'Attachment added: ', 'Anhang: ') + f.name); }
  save(); paint();
}
function createItem() {
  const f = st.nf; if (!String(f.summary || '').trim() || !String(f.desc || '').trim()) return toast(L3('L’intitulé et le besoin métier sont obligatoires.', 'Title and business need are required.', 'Titel und Bedarf sind Pflicht.'), 'w');
  const A = store(); A.seq = (A.seq || 4160) + 3; const type = f.type || 'fct', countries = (f.countries || ['FR']).slice();
  const it = { id: A.seq, type, project: A.project, summary: f.summary.trim(), desc: f.desc.trim(), regle: String(f.regle || '').trim(), crit: String(f.crit || '').trim(), domain: f.domain || DOMAINS[0], tool: f.tool || (type === 'br' ? TOOLS[0] : type === 'wf' ? TOOLS[1] : TOOLS[2]), obj: f.obj || '', trig: type === 'br' ? f.trig || TRIGS[0] : '', status: 'Demandée', prio: f.prio || PRIO[1], effort: '', assigned: f.assigned || CONSULTANTS[0].id, detectedBy: meLogin(), detected: iso(new Date()), estFix: f.estFix || '', release: f.release || RELEASES[0], progress: 0, start: '', closing: '', countries, deploy: {}, att: [], links: f.link ? [f.link] : [], hist: [{ at: new Date().toISOString(), by: meName(), t: L3('Création de la demande', 'Request created', 'Anfrage angelegt') }], comments: [] };
  A.items.push(it); audit('Demande d’évolution créée : ' + it.id + ' · ' + it.summary);
  const files = f.files || []; st.modal = null; st.nf = {}; st.nav = 'home'; st.view = 'list'; st.mine = false; st.q = ''; st.fc = st.fd = st.fp = st.fco = ''; st.det = true; st.sel = it.id; st.tab = 'conv';
  save(); toast(L3('Demande ', 'Request ', 'Anfrage ') + it.id + L3(' envoyée à ', ' sent to ', ' gesendet an ') + who(it.assigned) + '.');
  if (files.length) attach(it, files); else paint();
}
let draftEdits = {};
function saveItem() {
  const it = IT(st.sel); if (!it) return;
  const ch = []; Object.entries(draftEdits).forEach(([k, v]) => { if (String(it[k] ?? '') === String(v)) return; const old = it[k]; it[k] = v; ch.push((COLS().find(c => c[0] === k) || [k, k === 'desc' ? 'Description' : k])[1] + ' : ' + (k === 'desc' ? '…' : (k === 'assigned' ? who(old) : old) + ' → ' + (k === 'assigned' ? who(v) : k === 'status' ? stL(v) : v))); if (k === 'status' && CLOSED(v)) it.closing = iso(new Date()); if (k === 'status' && !CLOSED(v)) it.closing = ''; });
  draftEdits = {};
  if (!ch.length) return toast(L3('Aucune modification.', 'No changes.', 'Keine Änderungen.'), 'w');
  hist(it, ch.join(' · ')); audit('Ticket consultant ' + it.id + ' modifié : ' + ch.join(' · ')); save(); toast(L3('Enregistré.', 'Saved.', 'Gespeichert.')); paint();
}
function openA(nav) { if (!canSee()) return; if (nav) st.nav = nav; st.open = true; ['__OC_API', '__DK_API', '__BI_API'].forEach(k => { if (window[k]) window[k].close(); }); store(); paint(); }
function closeA() { st.open = false; st.modal = null; ['eun-alm', 'eun-alm-m'].forEach(id => { const n = document.getElementById(id); if (n) n.remove(); }); }

function msg(it, t) { it.comments.push({ by: meLogin(), at: new Date().toISOString(), t }); hist(it, L3('Message envoyé', 'Message sent', 'Nachricht gesendet')); st.scrollBottom = true; }
function setStatus(it, s2) { if (it.status === s2) { save(); paint(); return; } const old = it.status; it.status = s2; it.closing = CLOSED(s2) ? iso(new Date()) : ''; hist(it, L3('Statut : ', 'Status: ', 'Status: ') + stL(old) + ' → ' + stL(s2)); audit('Demande ' + it.id + ' : ' + old + ' → ' + s2); save(); toast('#' + it.id + ' · ' + stL(s2)); paint(); }
function sendBack(it, co, env, extra) { it.deploy = it.deploy || {}; it.deploy[co + '|' + env] = 'KO'; st.det = true; st.sel = it.id; st.nav = st.nav === 'home' || st.nav === it.type ? st.nav : 'home'; st.view = 'list'; st.closed = true; st.tab = 'conv'; st.chat = true; draftEdits = {}; st.draft = L3('Recette KO en ', 'UAT failed in ', 'Abnahme KO in ') + coL(co) + ' (' + envS(env) + ')' + (extra ? ' sur le cas ' + extra : '') + L3(' :\nRésultat obtenu : \nRésultat attendu : ', ':\nActual: \nExpected: ', ':\nErgebnis: \nErwartet: '); if (it.status !== 'En paramétrage') setStatus(it, 'En paramétrage'); else { save(); paint(); } setTimeout(() => { const t = document.querySelector('#eun-alm [data-al-draft]'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 30); }
document.addEventListener('click', ev => {
  const nav = ev.target.closest('[data-eun-alm]'); if (nav) { ev.preventDefault(); ev.stopPropagation(); openA(); return; }
  if (!st.open) return;
  if (ev.target.id === 'eun-alm-m') { st.modal = null; paintModal(); return; }
  const b = ev.target.closest('#eun-alm [data-al], #eun-alm-m [data-al]'); if (!b) return;
  const a = b.getAttribute('data-al'), id = b.getAttribute('data-id');
  switch (a) {
    case 'home': closeA(); try { E().go('accueil'); } catch (e) {} break;
    case 'nav': st.nav = id; st.sel = null; st.tab = 'conv'; draftEdits = {}; st.scrollBottom = true; paint(); break;
    case 'sel': st.det = true; if (st.sel !== +id) { st.sel = +id; st.cbox = false; draftEdits = {}; st.draft = ''; if (st.tab !== 'dep') st.tab = 'conv'; st.scrollBottom = true; } paint(); break;
    case 'selk': st.det = true; st.sel = +id; draftEdits = {}; st.view = 'list'; st.tab = 'conv'; st.scrollBottom = true; paint(); break;
    case 'stepst': { const it = IT(st.sel); if (!it || it.status === id) break; draftEdits.status = id; saveItem(); break; }
    case 'quick': st.draft = (st.draft ? st.draft.replace(/\s*$/, '\n') : '') + id; paint(); { const t = document.querySelector('#eun-alm [data-al-draft]'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } } break;
    case 'chipmine': st.mine = !st.mine; paint(); break;
    case 'chipclosed': st.closed = !st.closed; paint(); break;
    case 'ntype': st.nf.type = id; paintModal(); break;
    case 'nco': { const c = st.nf.countries || ['FR']; st.nf.countries = c.includes(id) ? c.filter(x => x !== id) : c.concat(id); paintModal(); break; }
    case 'covt': st.covT = id; paint(); break;
    case 'godep': { const it = IT(id); if (!it) break; st.nav = it.type; st.view = 'list'; st.closed = true; st.det = true; st.sel = it.id; st.tab = 'dep'; paint(); break; }
    case 'dco': { const it = IT(st.sel); if (!it) break; it.countries = it.countries || []; it.deploy = it.deploy || {}; if (it.countries.includes(id)) { it.countries = it.countries.filter(x => x !== id); hist(it, L3('Pays retiré du périmètre : ', 'Country removed: ', 'Land entfernt: ') + coL(id)); } else { it.countries.push(id); it.countries.sort((a, b) => COUNTRIES.findIndex(c => c[0] === a) - COUNTRIES.findIndex(c => c[0] === b)); hist(it, L3('Pays ajouté au périmètre : ', 'Country added: ', 'Land hinzugefügt: ') + coL(id)); } save(); paint(); break; }
    case 'dcell': case 'dcellx': { let it, co, env; if (a === 'dcellx') { const p = id.split('|'); it = IT(p[0]); co = p[1]; env = p[2]; } else { it = IT(st.sel); [co, env] = id.split('|'); } if (!it) break; it.deploy = it.deploy || {}; const cur = dget(it, co, env), nx = DST[(DST.indexOf(cur) + 1) % DST.length];
      if (nx === 'OK' && env === ENVS[3] && dget(it, co, ENVS[1]) !== 'OK') { toast(L3('Validez d’abord le Test en ', 'Validate Test first in ', 'Zuerst Test validieren in ') + coL(co) + L3(' avant la Production.', ' before Production.', ' vor Produktion.'), 'w'); it.deploy[co + '|' + env] = 'KO'; }
      else it.deploy[co + '|' + env] = nx;
      hist(it, coL(co) + ' · ' + envS(env) + ' : ' + DST_L(cur) + ' → ' + DST_L(it.deploy[co + '|' + env])); audit('Ticket consultant ' + it.id + ' · ' + co + ' ' + envS(env) + ' : ' + it.deploy[co + '|' + env]); save(); paint(); break; }
    case 'dkodef': { const it = IT(st.sel); if (!it) break; const [co, env] = id.split('|'); sendBack(it, co, env); break; }
    case 'act': { const it = IT(st.sel); if (!it) break; const c = who(consultantOf(it)).split(' ')[0];
      if (id === 'chiffrage') { msg(it, L3('Bonjour ' + c + ',\nPouvez-vous chiffrer cette demande (charge en jours et date de livraison en Test) ? Le besoin et les critères d’acceptation sont dans la fiche.', 'Could you estimate this request?', 'Bitte schätzen.')); setStatus(it, 'En chiffrage'); }
      if (id === 'okdevis') { msg(it, L3('Devis validé' + (it.effort ? ' (' + it.effort + ' j)' : '') + ', vous pouvez lancer le paramétrage en Projet.', 'Quote approved, you can start configuring.', 'Angebot freigegeben.')); if (!it.start) it.start = iso(new Date()); setStatus(it, 'En paramétrage'); }
      if (id === 'redevis') { st.tab = 'conv'; st.chat = true; st.draft = L3('Le chiffrage nous paraît élevé : pouvez-vous proposer une option plus légère, par exemple en limitant le périmètre pays ?', 'Could you propose a lighter option?', 'Leichtere Option?'); setStatus(it, 'En chiffrage'); }
      if (id === 'livre') { (it.countries || []).forEach(co => { it.deploy = it.deploy || {}; if (dget(it, co, ENVS[0]) !== 'N/A') it.deploy[co + '|' + ENVS[0]] = 'OK'; }); setStatus(it, 'En recette'); st.tab = 'dep'; }
      if (id === 'golive') { const nok = (it.countries || []).filter(co => dget(it, co, ENVS[1]) !== 'OK' && dget(it, co, ENVS[1]) !== 'N/A'); if (nok.length) { toast(L3('Recette en Test pas encore validée pour : ', 'Test not validated for: ', 'Test nicht validiert: ') + nok.join(', ') + '.', 'w'); st.tab = 'dep'; paint(); break; } (it.countries || []).forEach(co => { if (dget(it, co, ENVS[3]) !== 'N/A') it.deploy[co + '|' + ENVS[3]] = 'OK'; }); it.progress = 100; msg(it, L3('Recette validée dans tous les pays du périmètre : go pour l’activation en Production.', 'UAT validated, go live.', 'Abnahme OK, Go-live.')); setStatus(it, 'En production'); }
      if (id === 'retour') { st.tab = 'conv'; st.chat = true; st.draft = L3('Recette KO : ', 'UAT failed: ', 'Abnahme KO: '); setStatus(it, 'En paramétrage'); }
      if (id === 'resume') setStatus(it, it.effort ? 'En paramétrage' : 'Demandée');
      break; }
    case 'tab': st.tab = id; paint(); break;
    case 'deck': deckAlmShow(); break;
    case 'closedet': st.det = false; draftEdits = {}; paint(); break;
    case 'chat': st.chat = !st.chat; try { localStorage.setItem('eun_alm_chat', st.chat ? '1' : '0'); } catch (e) {} if (st.chat) { st.tab = 'conv'; st.scrollBottom = true; } paint(); if (st.chat) setTimeout(() => { const t = document.querySelector('#eun-alm [data-al-draft]'); if (t) t.focus(); }, 30); break;
    case 'view': st.view = id; paint(); break;
    case 'sort': st.sort = { k: id, d: st.sort.k === id ? -st.sort.d : 1 }; paint(); break;
    case 'refresh': paint(); toast(L3('Liste actualisée.', 'List refreshed.', 'Liste aktualisiert.')); break;
    case 'clrf': st.flt = {}; st.mine = false; st.closed = false; st.q = ''; st.fc = ''; st.fd = ''; st.fp = ''; st.fco = ''; paint(); break;
    case 'new': st.nf = { type: TYPES[st.nav] ? st.nav : 'fct' }; st.modal = 'new'; paintModal(); break;
    case 'mclose': st.modal = null; paintModal(); break;
    case 'mnew': createItem(); break;
    case 'del': { const it = IT(st.sel); if (!it) break; if (pend.del !== it.id) { pend.del = it.id; toast(L3('Cliquez à nouveau pour supprimer la demande ', 'Click again to delete item ', 'Erneut klicken zum Löschen ') + it.id + '.', 'w'); setTimeout(() => { if (pend.del === it.id) pend.del = null; }, 5000); break; } pend.del = null; store().items = store().items.filter(x => x.id !== it.id); audit('Ticket consultant supprimé : ' + it.id); st.sel = null; save(); paint(); break; }
        case 'cancelc': st.cbox = false; st.draft = ''; paint(); break;
    case 'postc': { const it = IT(st.sel), t = String(st.draft || '').trim(); if (!it || !t) break; it.comments.push({ by: meLogin(), at: new Date().toISOString(), t }); hist(it, L3('Commentaire ajouté', 'Comment added', 'Kommentar')); if (it.status === 'Nouveau') it.status = 'Ouvert'; st.draft = ''; st.cbox = false; st.scrollBottom = true; save(); paint(); break; }
    case 'savei': saveItem(); break;
    case 'fdl': { const it = IT(st.sel), f = it && it.att.find(x => x.id === id); if (!f) break; if (!f.data) { toast(L3('Fichier d’exemple sans contenu.', 'Sample file without content.', 'Beispieldatei ohne Inhalt.'), 'w'); break; } const bin = atob(f.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); window.__EUN_SAVE(f.name, new Blob([u])); break; }
    case 'fdel': { const it = IT(st.sel); if (!it) break; const f = it.att.find(x => x.id === id); it.att = it.att.filter(x => x.id !== id); hist(it, L3('Pièce jointe supprimée : ', 'Attachment deleted: ', 'Anhang gelöscht: ') + (f ? f.name : '')); save(); paint(); break; }
    case 'addlink': { const it = IT(st.sel), s = document.querySelector('#eun-alm [data-al-link]'); if (!it || !s || !s.value) break; if (!it.links.includes(s.value)) { it.links.push(s.value); hist(it, L3('Lien ajouté : ', 'Link added: ', 'Verknüpfung: ') + s.value); save(); } paint(); break; }
    case 'unlink': { const it = IT(st.sel); if (!it) break; const l = it.links.splice(+id, 1); hist(it, L3('Lien retiré : ', 'Link removed: ', 'Verknüpfung entfernt: ') + l); save(); paint(); break; }
    case 'goto': { const it = IT(id); if (!it) break; st.nav = it.type; st.view = 'list'; st.mine = false; st.closed = true; st.q = ''; st.fc = st.fd = st.fp = ''; st.det = true; st.sel = it.id; st.tab = 'conv'; st.scrollBottom = true; paint(); break; }
    case 'mail': { const it = IT(st.sel); if (!it) break; window.open('mailto:?subject=' + encodeURIComponent('[' + store().project + ' #' + it.id + '] ' + it.summary) + '&body=' + encodeURIComponent(it.desc + '\n\n' + L3('Statut : ', 'Status: ', 'Status: ') + stL(it.status) + '\n' + L3('Priorité : ', 'Priority: ', 'Priorität: ') + it.prio), '_blank'); break; }
    case 'csv': { const C = COLS(), L = rows(), s = '﻿' + [C.map(c => c[1])].concat(L.map(it => C.map(([k]) => k === 'desc' ? it.desc : cellVal(it, k)))).map(r => r.map(v => { v = String(v ?? ''); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\r\n'); window.__EUN_SAVE('demandes-evolution-' + store().project + '.csv', new Blob([s], { type: 'text/csv;charset=utf-8' })); break; }
    case 'newtest': st.nf = { set: st.testSet || '', req: st.sel || '' }; st.modal = 'test'; paintModal(); break;
    case 'mtest': { const f = st.nf; f.req = f.req ? +f.req : ''; if (!String(f.name || '').trim()) { toast(L3('Nom du cas obligatoire.', 'Test name required.', 'Name Pflicht.'), 'w'); break; } const T = store().tests; T.push({ results: {}, req: f.req, id: 'T' + (201 + T.length), set: String(f.set || L3('Recette', 'UAT', 'Abnahme')).trim(), project: store().project, name: f.name.trim(), expected: String(f.expected || '').trim(), status: 'Non exécuté', by: '', at: '', defect: '' }); st.modal = null; save(); paint(); break; }
    case 'run': { const [tid, s2] = id.split('|'), t = store().tests.find(x => x.id === tid); if (!t) break; const co = st.tco || 'FR', env = st.tenv || ENVS[1]; t.results = t.results || {}; t.results[co + '|' + env] = { s: s2, by: meLogin(), at: iso(new Date()) }; t.status = s2; t.by = meLogin(); t.at = iso(new Date()); audit('Recette ' + tid + ' (' + co + ' · ' + envS(env) + ') : ' + s2); const it = t.req && IT(t.req);
      if (it) { hist(it, L3('Recette ', 'UAT ', 'Abnahme ') + tid + ' · ' + co + ' · ' + envS(env) + ' : ' + s2); if (s2 === 'Échec') { save(); sendBack(it, co, env, tid + ' (' + t.name + ')'); break; } if (s2 === 'Réussi' && (it.countries || []).includes(co)) { const T2 = store().tests.filter(x => String(x.req) === String(it.id)); if (T2.every(x => ((x.results || {})[co + '|' + env] || {}).s === 'Réussi')) { it.deploy = it.deploy || {}; it.deploy[co + '|' + env] = 'OK'; toast(L3('Tous les cas de la demande #', 'All cases of request #', 'Alle Fälle #') + it.id + L3(' sont réussis en ', ' passed in ', ' bestanden in ') + co + ' · ' + envS(env) + '.'); } else if (dget(it, co, env) === 'À tester') it.deploy[co + '|' + env] = 'En cours'; } }
      else if (s2 === 'Échec') toast(L3('Reliez ce cas à une demande pour la renvoyer au consultant.', 'Link this case to a request.', 'Fall mit Anfrage verknüpfen.'), 'w');
      save(); paint(); break; }
  }
}, true);
document.addEventListener('input', ev => {
  if (!st.open) return;
  if (ev.target.matches('#eun-alm [data-al-q]')) { st.q = ev.target.value; clearTimeout(qT); qT = setTimeout(paint, 200); return; }
  const f = ev.target.closest('#eun-alm [data-alf]'); if (f) { st.flt[f.getAttribute('data-alf')] = f.value; clearTimeout(qT); qT = setTimeout(paint, 200); return; }
  const n = ev.target.closest('#eun-alm-m [data-aln]'); if (n) { st.nf[n.getAttribute('data-aln')] = n.value; return; }
  const v = ev.target.closest('#eun-alm [data-alv]'); if (v) { draftEdits[v.getAttribute('data-alv')] = v.value; return; }
  const d = ev.target.closest('#eun-alm [data-al-draft]'); if (d) st.draft = d.value;
});
let qT = null;
document.addEventListener('change', ev => {
  if (!st.open) return;
  const n = ev.target.closest('#eun-alm-m [data-aln]'); if (n) { st.nf[n.getAttribute('data-aln')] = n.value; if (n.getAttribute('data-aln') === 'type') paintModal(); return; }
  const nf = ev.target.closest('#eun-alm-m [data-alnf]'); if (nf) { st.nf.files = [...nf.files]; paintModal(); return; }
  const v = ev.target.closest('#eun-alm [data-alv]'); if (v) { draftEdits[v.getAttribute('data-alv')] = v.value; if (v.tagName === 'SELECT' || v.type === 'date' || v.type === 'number') paint(); return; }
  const fx = ['fc', 'fd', 'fp', 'fco', 'tco', 'tenv'].find(k => ev.target.matches('#eun-alm [data-al-' + k + ']')); if (fx) { st[fx] = ev.target.value; paint(); return; }
  if (ev.target.matches('#eun-alm [data-al-sort]')) { st.sort = { k: ev.target.value, d: -1 }; paint(); return; }
  if (ev.target.matches('#eun-alm [data-al-cove]')) { st.covE = ev.target.value; paint(); return; }
  if (ev.target.matches('#eun-alm [data-al-prj]')) { store().project = ev.target.value; st.sel = null; save(); paint(); return; }
  if (ev.target.matches('#eun-alm [data-al-mine]')) { st.mine = ev.target.checked; paint(); return; }
  if (ev.target.matches('#eun-alm [data-al-closed]')) { st.closed = ev.target.checked; paint(); return; }
  if (ev.target.matches('#eun-alm [data-al-set]')) { st.testSet = ev.target.value; paint(); return; }
  const up = ev.target.closest('#eun-alm [data-alup]'); if (up && up.files.length) { const it = IT(st.sel); if (it) attach(it, [...up.files]); up.value = ''; }
});
document.addEventListener('mousedown', ev => { if (ev.target.closest && ev.target.closest('#eun-alm .comp .q')) ev.preventDefault(); }, true);
document.addEventListener('dragstart', ev => { const c = ev.target.closest && ev.target.closest('#eun-alm [data-alcard]'); if (c) { ev.dataTransfer.setData('text/x-alm', c.getAttribute('data-alcard')); ev.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragover', ev => { const k = ev.target.closest && ev.target.closest('#eun-alm [data-alkb]'); if (k && [...ev.dataTransfer.types].includes('text/x-alm')) { ev.preventDefault(); document.querySelectorAll('#eun-alm .kc.drop').forEach(x => x !== k && x.classList.remove('drop')); k.classList.add('drop'); } }, true);
document.addEventListener('drop', ev => { const k = ev.target.closest && ev.target.closest('#eun-alm [data-alkb]'); const id = ev.dataTransfer && ev.dataTransfer.getData('text/x-alm'); if (!k || !id) return; ev.preventDefault(); ev.stopPropagation(); const it = IT(id), s2 = k.getAttribute('data-alkb'); if (it && it.status !== s2) { const old = it.status; it.status = s2; it.closing = CLOSED(s2) ? iso(new Date()) : ''; hist(it, L3('Statut : ', 'Status: ', 'Status: ') + stL(old) + ' → ' + stL(s2)); audit('Ticket consultant ' + it.id + ' : ' + old + ' → ' + s2); save(); st.det = true; st.sel = it.id; } paint(); }, true);
document.addEventListener('dragover', ev => { const z = ev.target.closest && ev.target.closest('#eun-alm [data-aldrop]'); if (z) { ev.preventDefault(); z.classList.add('drag'); } });
document.addEventListener('drop', ev => { const z = ev.target.closest && ev.target.closest('#eun-alm [data-aldrop]'); if (!z) return; ev.preventDefault(); z.classList.remove('drag'); const it = IT(st.sel); if (it && ev.dataTransfer.files.length) attach(it, [...ev.dataTransfer.files]); });
document.addEventListener('keydown', ev => {
  if (!st.open || st.modal) return;
  if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter' && ev.target.matches && ev.target.matches('#eun-alm [data-al-draft]')) { ev.preventDefault(); const b = document.querySelector('#eun-alm [data-al="postc"]'); if (b) b.click(); return; }
  if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && ev.target.closest && ev.target.closest('#eun-alm .cs-list')) { ev.preventDefault(); const L = rows(), i = L.findIndex(x => x.id === st.sel), n = L[Math.max(0, Math.min(L.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)))]; if (n && n.id !== st.sel) { st.sel = n.id; draftEdits = {}; st.draft = ''; st.scrollBottom = true; paint(); const c = document.querySelector('#eun-alm .cs-card.on'); if (c) { c.focus(); c.scrollIntoView({ block: 'nearest' }); } } }
});
document.addEventListener('keydown', ev => { if (!st.open || ev.key !== 'Escape') return; if (st.modal) { st.modal = null; paintModal(); } else { closeA(); try { E().go('accueil'); } catch (e) {} } });

function boot() {
  if (!window.__EUN) return false;
  if (window.__EUN_MENU) window.__EUN_MENU.onRepaint('alm', () => paint());
  window.addEventListener('eun:render', () => { if (st.open) { if (!canSee()) closeA(); } });
  new MutationObserver(() => { if (st.open) paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  return true;
}
if (!boot()) { let n = 0; const t = setInterval(() => { if (boot() || ++n > 100) clearInterval(t); }, 100); }
window.__ALM_API = { deck: () => deckAlm(), open: openA, close: closeA, canSee, pending: () => { try { return store().items.filter(x => !CLOSED(x.status) && x.assigned === meLogin()).length; } catch (e) { return 0; } }, version: '2.0' };
})();
