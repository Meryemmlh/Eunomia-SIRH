/* =====================================================================
   Eunomia HR · Onboarding (parcours d'intégration)
   Remplace l'écran « Onboarding » de l'application en réutilisant ses
   données (DB.onb, collaborateurs, managers) : tableau de bord, parcours
   par phase, tâches par responsable, documents et matériel, période
   d'essai (durées du Code du travail), rapport d'étonnement, modèles de
   parcours, espace du nouvel arrivant, présentation PowerPoint / PDF.
   Greffe par l'événement « eun:render » : aucune fonction existante n'est
   modifiée. Tâches ajoutées compatibles avec l'écran d'origine.
   ===================================================================== */
(function () {
'use strict';
if (window.__ONB_LOADED) return; window.__ONB_LOADED = true;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const C = id => DB().collabs.find(c => c.id == id);
const me = () => S().user, role = () => (S().user ? S().user.profil_acces : ''), isRH = () => role() === 'RH_ADMIN', isMgr = () => role() === 'MANAGER';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = c => c ? (c.prenom || '') + ' ' + (c.nom || '') : '—';
const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const D = s => new Date(s + 'T12:00:00'), TODAY = () => iso(new Date());
const addD = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const addM = (s, n) => { const d = D(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return iso(d); };
const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const fr = s => s ? D(s).toLocaleDateString('fr-FR') : '—';
const frL = s => s ? D(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) : '—';
const nowS = () => new Date().toISOString(), frT = s => s ? new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: nowS(), by: nm(me()), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };
const isA = c => c && c.statut !== 'Sorti' && c.statut !== 'Inactif';
const SVC = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Comptabilité et finance', FIN: 'Finance', COM: 'Commercial', MKT: 'Marketing', LOG: 'Logistique', PROD: 'Production', JUR: 'Juridique', ACH: 'Achats', DG: 'Direction générale', QUAL: 'Qualité', RD: 'Recherche et développement' };
const svcN = k => SVC[k] || k || '—';
const ini = c => c ? ((c.prenom || ' ')[0] + (c.nom || ' ')[0]).toUpperCase() : '?';
const av = (c, s = 36) => c && c.photo ? `<img class="ob-av" src="${esc(c.photo)}" alt="" style="width:${s}px;height:${s}px">` : `<span class="ob-av ob-avi" style="width:${s}px;height:${s}px;font-size:${Math.round(s * .38)}px">${esc(ini(c))}</span>`;
const svg = (d, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const I = { home: 'M3 11l9-8 9 8v10H5V11', list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', tpl: 'M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z', plus: 'M12 5v14M5 12h14', check: 'M5 12l4 4 10-10', back: 'M15 18l-6-6 6-6', cal: 'M4 6h16v14H4zM4 10h16M9 3v5M15 3v5', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', doc: 'M6 3h9l4 4v14H6zM14 3v5h5', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', alert: 'M12 3l9 16H3zM12 10v4M12 17h.01', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', pres: 'M4 5h16v11H4zM12 16v4M8 20h8', mail: 'M3 6h18v12H3zM3 6l9 7 9-7', x: 'M6 6l12 12M18 6L6 18', laptop: 'M5 5h14v10H5zM2 19h20', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z' };

/* ---------------- référentiels ---------------- */
const PHASES = [['pre', 'Pré-arrivée', 'Avant le premier jour'], ['j1', 'Jour J', 'Premier jour'], ['s1', 'Semaine 1', 'Jours 1 à 7'], ['m1', 'Mois 1', 'Jours 8 à 30'], ['ess', 'Période d’essai', 'Jusqu’à la fin de l’essai']];
const phaseOf = off => off < 0 ? 'pre' : off === 0 ? 'j1' : off <= 7 ? 's1' : off <= 30 ? 'm1' : 'ess';
const RESP = ['RH', 'IT', 'Manager', 'Collaborateur', 'Parrain'];
const RESP_C = { RH: '#1F63C6', IT: '#0E7490', Manager: '#7C3AED', Collaborateur: '#B45309', Parrain: '#047857' };
const DOCS = [['id', 'Pièce d’identité ou titre de séjour'], ['vitale', 'Attestation de sécurité sociale'], ['rib', 'Relevé d’identité bancaire'], ['dom', 'Justificatif de domicile'], ['dipl', 'Copie des diplômes'], ['photo', 'Photo pour le badge'], ['contrat', 'Contrat de travail signé'], ['mut', 'Adhésion à la mutuelle ou dispense']];
const EQUIP = [['pc', 'Ordinateur portable', 'IT'], ['badge', 'Badge d’accès', 'RH'], ['tel', 'Téléphone professionnel', 'IT'], ['mail', 'Compte de messagerie (simulé)', 'IT'], ['sirh', 'Accès au SIRH (simulé)', 'IT'], ['poste', 'Poste de travail installé', 'Manager']];
const SURV_Q = [['acc', 'Accueil le premier jour'], ['mis', 'Clarté des missions et des objectifs'], ['out', 'Outils, accès et matériel'], ['mgr', 'Accompagnement du manager'], ['eq', 'Intégration dans l’équipe'], ['cult', 'Compréhension de l’entreprise']];
const SURV_V = [['surp', 'Ce qui vous a positivement surpris'], ['amel', 'Ce qui pourrait être amélioré'], ['idee', 'Une idée ou une suggestion']];
const DECISIONS = { conf: 'Période d’essai confirmée', ren: 'Période d’essai renouvelée', rup: 'Rupture de la période d’essai' };
const T = (label, resp, off) => ({ label, resp, off });
const BASE = [T('Envoyer le message de bienvenue et le livret d’accueil', 'RH', -10), T('Commander le matériel informatique', 'IT', -10), T('Collecter les pièces administratives', 'RH', -7), T('Désigner un parrain ou une marraine', 'Manager', -5), T('Déclaration préalable à l’embauche (DPAE)', 'RH', -5), T('Préparer le planning de la première semaine', 'Manager', -3), T('Créer les comptes et accès (simulé)', 'IT', -2),
  T('Accueil RH et remise du badge', 'RH', 0), T('Remise du matériel et premiers accès', 'IT', 0), T('Déjeuner d’accueil avec l’équipe', 'Manager', 0), T('Signer le règlement intérieur et la charte informatique', 'Collaborateur', 0),
  T('Présentation de l’équipe et des interlocuteurs clés', 'Manager', 1), T('Visite des locaux avec le parrain', 'Parrain', 2), T('Module RGPD et sécurité informatique', 'Collaborateur', 5), T('Fixer les objectifs de la période d’essai', 'Manager', 5),
  T('Formation d’intégration (e-learning)', 'Collaborateur', 14), T('Point d’étape à 15 jours', 'Manager', 15), T('Point avec le parrain à un mois', 'Parrain', 30), T('Rapport d’étonnement', 'Collaborateur', 30),
  T('Point à mi-période d’essai', 'Manager', 45), T('Entretien de fin de période d’essai', 'Manager', 'E-15'), T('Formaliser la décision de fin de période d’essai', 'RH', 'E-7')];
const seedTpl = () => [
  { id: 't1', nom: 'Standard', cible: 'CDI et CDD, employés et techniciens', tasks: BASE.map(x => Object.assign({}, x)) },
  { id: 't2', nom: 'Cadre', cible: 'Cadres et managers', tasks: BASE.map(x => Object.assign({}, x)).concat([T('Rencontres avec les directions clés', 'Manager', 10), T('Présentation du plan à 90 jours', 'Collaborateur', 60), T('Rapport d’étonnement à 3 mois', 'Collaborateur', 90)]) },
  { id: 't3', nom: 'Alternance', cible: 'Contrats d’apprentissage et de professionnalisation', tasks: BASE.filter(x => !/essai/.test(x.label)).map(x => Object.assign({}, x)).concat([T('Désigner le maître d’apprentissage', 'Manager', -10), T('Partager le calendrier école-entreprise', 'RH', -5), T('Point tripartite avec l’école', 'RH', 45)]) },
  { id: 't4', nom: 'Stage', cible: 'Stagiaires', tasks: [T('Signer la convention de stage', 'RH', -10), T('Désigner le tuteur', 'Manager', -7), T('Créer les comptes et accès (simulé)', 'IT', -2), T('Accueil et remise du badge', 'RH', 0), T('Présentation de l’équipe', 'Manager', 1), T('Point de mi-stage', 'Manager', 30), T('Évaluation de fin de stage', 'Manager', 60)] },
  { id: 't5', nom: 'Mobilité interne', cible: 'Changement de poste dans le groupe', tasks: [T('Passation avec le prédécesseur', 'Manager', -5), T('Mise à jour des accès (simulé)', 'IT', -1), T('Présentation à la nouvelle équipe', 'Manager', 0), T('Point d’étape à un mois', 'Manager', 30)] }];

/* ---------------- période d'essai (articles L. 1221-19 à L. 1221-25) ---------------- */
const trialMonths = c => { const cl = norm(c && c.niveau_classification); return /cadre|executive|leitend/.test(cl) ? 4 : /tam|maitrise|techn/.test(cl) ? 3 : 2; };
function trial(ob) {
  const c = C(ob.collabId), x = X(ob), start = ob.start || (c && c.date_embauche);
  if (!c || !start) return null;
  if (c.type_contrat === 'Stage') return { none: 'Pas de période d’essai pour une convention de stage.' };
  let fin, m = trialMonths(c), max = null, cdd = c.type_contrat === 'CDD' && c.date_fin_contrat;
  if (c.fin_essai) fin = c.fin_essai;
  else if (cdd) { const dur = diff(start, c.date_fin_contrat); fin = dur <= 183 ? addD(start, Math.min(14, Math.ceil(dur / 7))) : addM(start, 1); }
  else { fin = addM(start, m); max = addM(start, m * 2); }
  const cur = x.essai.renouvFin || fin, dec = x.essai.decision;
  return { start, fin, cur, max, m, cdd, dec, left: diff(TODAY(), cur), pct: Math.max(0, Math.min(100, diff(start, TODAY()) / Math.max(1, diff(start, cur)) * 100)) };
}
const prevenance = (start, at) => { const d = diff(start, at); return d < 8 ? '24 heures' : d < 30 ? '48 heures' : d < 90 ? 'deux semaines' : 'un mois'; };

/* ---------------- données ---------------- */
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function ensure() {
  const d = DB(); if (!d) return;
  if (!Array.isArray(d.onb)) d.onb = [];
  if (!d.onbX || typeof d.onbX !== 'object') d.onbX = {};
  if (!Array.isArray(d.onbTpl) || !d.onbTpl.length) d.onbTpl = seedTpl();
  if (!d.onbV) {
    d.onbV = 1; const T0 = TODAY();
    d.onb.forEach((ob, i) => {
      const have = ob.tasks.map(t => norm(t.label));
      let nid = Math.max(0, ...ob.tasks.map(t => +t.id || 0)) + 1;
      BASE.forEach(t => { const lab = norm(t.label); if (have.some(h => h.slice(0, 14) === lab.slice(0, 14) || /accueil rh/.test(h) && /accueil rh/.test(lab) || /materiel/.test(h) && /materiel/.test(lab) || /acces/.test(h) && /acces/.test(lab) || /presentation de l/.test(h) && /presentation de l/.test(lab) || /formation d.integration/.test(h) && /formation d.integration/.test(lab) || /fin de periode/.test(h) && /fin de periode/.test(lab))) return;
        const due = dueOf(ob, t.off); ob.tasks.push({ id: nid++, label: t.label, resp: t.resp, due, done: due < addD(T0, -2) && t.off < 0, tpl: 1 }); });
      ob.tasks.sort((a, b) => a.due.localeCompare(b.due));
      const X0 = X(ob); X0.tpl = 't1';
      DOCS.forEach(([k], j) => { if (j < 5 + (i % 3)) X0.docs[k] = { st: j < 4 ? 'valide' : 'fourni', at: addD(ob.start, -6 + j) + 'T09:00:00.000Z' }; });
      EQUIP.forEach(([k], j) => { if (diff(ob.start, T0) >= 0 && j < 4 + (i % 2) * 2) X0.equip[k] = { done: true, at: ob.start + 'T08:30:00.000Z' }; });
      if (i === 0 && diff(ob.start, T0) >= 14) X0.surv = { at: addD(ob.start, 15) + 'T17:00:00.000Z', scores: { acc: 5, mis: 4, out: 2, mgr: 4, eq: 5, cult: 4 }, reco: 8, verb: { surp: 'La disponibilité de l’équipe et le déjeuner d’accueil.', amel: 'Les accès informatiques ont pris plusieurs jours.', idee: 'Un guide des outils internes dès le premier jour.' }, partial: true }; if (X0.surv) { const ts = ob.tasks.find(z => /etonnement/.test(norm(z.label))); if (ts) { ts.done = true; ts.doneAt = X0.surv.at; ts.doneBy = nm(C(ob.collabId)); } }
      X0.log.push({ at: nowS(), by: 'Eunomia', a: 'Parcours enrichi avec le modèle « Standard »' });
    });
    save();
  }
  d.onb.forEach(ob => X(ob));
}
function X(ob) {
  const m = DB().onbX; let x = m[ob.id];
  if (!x) { x = m[ob.id] = { buddy: null, tpl: '', docs: {}, equip: {}, essai: {}, surv: null, notes: [], log: [] }; }
  ['docs', 'equip', 'essai'].forEach(k => { if (!x[k] || typeof x[k] !== 'object') x[k] = {}; }); if (!Array.isArray(x.log)) x.log = []; if (!Array.isArray(x.notes)) x.notes = [];
  if (x.buddy == null) { const c = C(ob.collabId); const b = c && DB().collabs.filter(y => isA(y) && y.id !== c.id && y.code_service === c.code_service && y.id !== c.id_manager && y.profil_acces === 'COLLABORATEUR' && y.date_embauche && diff(y.date_embauche, TODAY()) > 365)[0]; x.buddy = b ? b.id : 0; }
  return x;
}
function dueOf(ob, off) { if (typeof off === 'string' && /^E/.test(off)) { const t = trial(ob); const base = t && !t.none ? t.cur : addD(ob.start, 60); return addD(base, +(off.slice(1)) || 0); } return addD(ob.start, +off || 0); }
const logX = (ob, a) => { X(ob).log.unshift({ at: nowS(), by: nm(me()), a }); audit('Onboarding ' + nm(C(ob.collabId)) + ' : ' + a); };
const offOf = (ob, t) => diff(ob.start, t.due);
const prog = ob => ob.tasks.length ? Math.round(ob.tasks.filter(t => t.done).length / ob.tasks.length * 100) : 0;
const late = ob => ob.tasks.filter(t => !t.done && t.due < TODAY());
const curPhase = ob => { const o = diff(ob.start, TODAY()); return phaseOf(o); };
const stateOf = ob => { const t = trial(ob), o = diff(ob.start, TODAY()); if (o < 0) return ['À venir', 'i']; if (t && !t.none && t.dec && t.dec !== 'ren') return [t.dec === 'conf' ? 'Intégration terminée' : 'Parcours interrompu', t.dec === 'conf' ? 'o' : 'n']; if (prog(ob) === 100) return ['Terminé', 'o']; return ['En cours', 'w']; };
function plans() {
  const d = DB(), u = me(); if (!u) return [];
  return d.onb.filter(ob => { const c = C(ob.collabId); if (!c) return false; if (isRH()) return true; const x = X(ob); if (isMgr()) return c.id_manager == u.id || x.buddy == u.id || c.id == u.id; return c.id == u.id || x.buddy == u.id; });
}
const canEdit = ob => { const c = C(ob.collabId); return isRH() || (isMgr() && c && c.id_manager == me().id); };
const canTask = (ob, t) => { if (canEdit(ob)) return true; const u = me(), x = X(ob); if (t.resp === 'Collaborateur' && ob.collabId == u.id) return true; if (t.resp === 'Parrain' && x.buddy == u.id) return true; return false; };

/* ---------------- état d'affichage ---------------- */
const st = { tab: 'dash', plan: null, dt: 'tasks', resp: '', q: '', fs: '', fst: '', tpl: null, modal: null, surv: null };
const badge = (t, k) => `<span class="ob-b ${k || 'g'}">${esc(t)}</span>`;
const B = (l, a, id = '', cls = '', x = '') => `<button type="button" class="ob-btn ${cls}" data-ob="${a}"${id !== '' ? ` data-id="${esc(id)}"` : ''} ${x}>${l}</button>`;
const ring = (v, s = 46, col = '#1F63C6') => { const r = (s - 6) / 2, c = 2 * Math.PI * r; return `<svg class="ob-ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-label="${v} %"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="#E6ECF4" stroke-width="5"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c * v / 100} ${c}" transform="rotate(-90 ${s / 2} ${s / 2})"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-size="${s * .26}" font-weight="700" fill="#102A43">${v}%</text></svg>`; };
const bar = (v, col) => `<span class="ob-bar"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${col || '#1F63C6'}"></i></span>`;
function stepper(ob, big) {
  const o = diff(ob.start, TODAY()), cp = phaseOf(o), ci = PHASES.findIndex(p => p[0] === cp);
  return `<div class="ob-steps${big ? ' big' : ''}">${PHASES.map(([k, l, s], i) => { const ts = ob.tasks.filter(t => phaseOf(offOf(ob, t)) === k), dn = ts.filter(t => t.done).length; return `<div class="ob-st ${i < ci ? 'dn' : i === ci ? 'cu' : ''}"><i>${i < ci ? svg(I.check, 12) : i + 1}</i><span><b>${esc(l)}</b>${big ? `<small>${esc(s)} · ${dn}/${ts.length}</small>` : ''}</span></div>`; }).join('')}</div>`;
}

/* ---------------- vues ---------------- */
function view() {
  ensure();
  const P = plans(), u = me();
  if (st.plan && !P.some(p => p.id == st.plan)) st.plan = null;
  const own = DB().onb.find(ob => ob.collabId == u.id);
  if (!isRH() && !isMgr()) { if (st.plan) return detail(P.find(p => p.id == st.plan)); return own ? welcome(own, P) : mineEmpty(P); }
  if (st.plan) return detail(P.find(p => p.id == st.plan));
  const tabs = [['dash', 'Tableau de bord', I.home], ['list', 'Parcours', I.list]].concat(isRH() ? [['tpl', 'Modèles de parcours', I.tpl]] : []);
  if (!tabs.some(t => t[0] === st.tab)) st.tab = 'dash';
  const body = st.tab === 'list' ? listV(P) : st.tab === 'tpl' ? tplV() : dashV(P);
  return `<div class="ob">${head()}<div class="ob-tabs" role="tablist">${tabs.map(([k, l, ic]) => `<button type="button" role="tab" aria-selected="${st.tab === k}" class="${st.tab === k ? 'on' : ''}" data-ob="tab" data-id="${k}">${svg(ic, 15)}${esc(l)}${k === 'list' ? `<span class="ob-cnt">${P.length}</span>` : ''}</button>`).join('')}</div>${body}</div>`;
}
function head() {
  return `<div class="ob-head"><div><div class="ob-h1" role="heading" aria-level="1">Onboarding</div><p>Parcours d’intégration des nouveaux arrivants, de la pré-arrivée à la fin de la période d’essai. Les comptes et accès informatiques sont simulés.</p></div><div class="ob-acts">${B(svg(I.pres, 15) + ' Présentation', 'deck', '', 'ghost')}${isRH() ? B(svg(I.plus, 15) + ' Nouveau parcours', 'new') : ''}</div></div>`;
}
function kpis(P) {
  const T0 = TODAY(), cur = P.filter(ob => diff(ob.start, T0) >= 0 && stateOf(ob)[0] === 'En cours'), up = P.filter(ob => diff(T0, ob.start) > 0 && diff(T0, ob.start) <= 60);
  const lt = P.reduce((s, ob) => s + late(ob).length, 0), avgP = P.length ? Math.round(P.reduce((s, ob) => s + prog(ob), 0) / P.length) : 0;
  const tr = P.map(ob => ({ ob, t: trial(ob) })).filter(x => x.t && !x.t.none && !x.t.dec && x.t.left >= 0 && x.t.left <= 30);
  const sv = P.map(ob => X(ob).surv).filter(Boolean), sat = sv.length ? sv.reduce((s, x) => s + SURV_Q.reduce((a, [k]) => a + (+x.scores[k] || 0), 0) / SURV_Q.length, 0) / sv.length : null;
  const K = (v, l, s, k, act) => `<button type="button" class="ob-kpi ${k || ''}"${act ? ` data-ob="${act}"` : ' tabindex="-1"'}><b>${v}</b><span>${esc(l)}</span><small>${esc(s)}</small></button>`;
  return `<div class="ob-kpis">${K(cur.length, 'Parcours en cours', P.length + ' parcours au total', '', 'golist')}${K(up.length, 'Arrivées à venir', 'dans les 60 prochains jours', 'i')}${K(avgP + ' %', 'Avancement moyen', 'des tâches réalisées')}${K(lt, 'Tâches en retard', lt ? 'à traiter en priorité' : 'aucun retard', lt ? 'n' : 'o')}${K(tr.length, 'Fins d’essai à décider', 'dans les 30 prochains jours', tr.length ? 'w' : '')}${K(sat == null ? '—' : sat.toFixed(1).replace('.', ',') + ' / 5', 'Satisfaction des arrivants', sv.length + ' rapport(s) d’étonnement', sat != null && sat < 3.5 ? 'w' : 'o')}</div>`;
}
function dashV(P) {
  const T0 = TODAY();
  const lateBy = RESP.map(r => [r, P.reduce((s, ob) => s + late(ob).filter(t => t.resp === r).length, 0), P.reduce((s, ob) => s + ob.tasks.filter(t => t.resp === r && !t.done).length, 0)]);
  const mx = Math.max(1, ...lateBy.map(x => x[2]));
  const arr = P.slice().sort((a, b) => b.start.localeCompare(a.start));
  const trl = P.map(ob => ({ ob, t: trial(ob) })).filter(x => x.t && !x.t.none).sort((a, b) => a.t.cur.localeCompare(b.t.cur));
  const sv = P.map(ob => X(ob).surv).filter(Boolean);
  const gStart = addD(T0, -45), gEnd = addD(T0, 75), span = diff(gStart, gEnd), px = d => Math.max(0, Math.min(100, diff(gStart, d) / span * 100));
  const months = []; for (let d = D(gStart); d <= D(gEnd); d.setMonth(d.getMonth() + 1, 1)) { const s = iso(d); if (s >= gStart) months.push(s); }
  const gantt = `<div class="ob-gantt"><div class="ob-gh">${months.map(m => `<span style="left:${px(m)}%">${D(m).toLocaleDateString('fr-FR', { month: 'short' })}</span>`).join('')}<em style="left:${px(T0)}%">Aujourd’hui</em></div>${arr.map(ob => { const c = C(ob.collabId), t = trial(ob), end = t && !t.none ? t.cur : addD(ob.start, 60), lt = late(ob).length; return `<button type="button" class="ob-gr" data-ob="open" data-id="${ob.id}"><span class="ob-gn">${av(c, 26)}<span><b>${esc(nm(c))}</b><small>${esc(c.intitule_poste || '')}</small></span></span><span class="ob-gt"><i class="ob-gl" style="left:${px(T0)}%"></i><span class="ob-gb" style="left:${px(addD(ob.start, -10))}%;width:${Math.max(1, px(end) - px(addD(ob.start, -10)))}%"><u style="width:${prog(ob)}%"></u></span><span class="ob-gd" style="left:${px(ob.start)}%" title="Arrivée le ${fr(ob.start)}"></span>${t && !t.none ? `<span class="ob-ge" style="left:${px(t.cur)}%" title="Fin d’essai le ${fr(t.cur)}"></span>` : ''}</span><span class="ob-gs">${prog(ob)} %${lt ? ` · <b class="n">${lt} en retard</b>` : ''}</span></button>`; }).join('') || '<p class="ob-empty">Aucun parcours.</p>'}<div class="ob-leg"><span><i class="d"></i>Arrivée</span><span><i class="e"></i>Fin de période d’essai</span><span><i class="b"></i>Pré-arrivée → fin d’essai, part réalisée en bleu</span></div></div>`;
  let h = kpis(P);
  h += `<div class="ob-grid2"><section class="ob-card"><h2>Calendrier des parcours</h2>${gantt}</section><section class="ob-card"><h2>Tâches ouvertes par responsable</h2><div class="ob-hb">${lateBy.map(([r, l, o]) => `<div class="ob-hbr"><span><i style="background:${RESP_C[r]}"></i>${esc(r)}</span><span class="ob-hbt"><u style="width:${o / mx * 100}%;background:${RESP_C[r]}33"></u><u style="width:${l / mx * 100}%;background:${RESP_C[r]}"></u></span><b>${o}${l ? ` <em>dont ${l} en retard</em>` : ''}</b></div>`).join('')}</div><p class="ob-mut">Barre claire : tâches à faire · barre foncée : tâches en retard.</p></section></div>`;
  h += `<div class="ob-grid2"><section class="ob-card"><h2>Périodes d’essai</h2>${trl.length ? `<table class="ob-t"><thead><tr><th>Collaborateur</th><th>Fin d’essai</th><th>Échéance</th><th>Décision</th><th></th></tr></thead><tbody>${trl.map(({ ob, t }) => { const c = C(ob.collabId); return `<tr><td><span class="ob-who">${av(c, 26)}<span><b>${esc(nm(c))}</b><small>${esc(c.niveau_classification || '')} · ${t.m} mois</small></span></span></td><td>${fr(t.cur)}${X(ob).essai.renouvFin ? ' ' + badge('renouvelée', 'i') : ''}</td><td>${t.dec ? '—' : t.left < 0 ? badge('dépassée', 'n') : t.left <= 15 ? badge('J-' + t.left, 'n') : t.left <= 30 ? badge('J-' + t.left, 'w') : 'J-' + t.left}</td><td>${t.dec ? badge(DECISIONS[t.dec], t.dec === 'conf' ? 'o' : t.dec === 'ren' ? 'i' : 'n') : badge('À formaliser', 'g')}</td><td>${B('Ouvrir', 'open', ob.id, 'link', `data-dt="essai"`)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="ob-empty">Aucune période d’essai en cours.</p>'}</section>
  <section class="ob-card"><h2>Rapports d’étonnement</h2>${sv.length ? `<div class="ob-hb">${SURV_Q.map(([k, l]) => { const a = sv.reduce((s, x) => s + (+x.scores[k] || 0), 0) / sv.length; return `<div class="ob-hbr"><span>${esc(l)}</span><span class="ob-hbt"><u style="width:${a / 5 * 100}%;background:${a < 3 ? '#C2410C' : a < 4 ? '#D97706' : '#15803D'}"></u></span><b>${a.toFixed(1).replace('.', ',')}</b></div>`; }).join('')}</div><p class="ob-mut">Moyenne sur ${sv.length} rapport(s), notes de 1 à 5. Le point le plus faible est la priorité d’amélioration du parcours.</p>` : '<p class="ob-empty">Aucun rapport d’étonnement reçu pour le moment. Il est proposé au nouvel arrivant à partir de son premier mois.</p>'}</section></div>`;
  return h;
}
function cardPlan(ob) {
  const c = C(ob.collabId), x = X(ob), b = C(x.buddy), m = C(c.id_manager), o = diff(ob.start, TODAY()), t = trial(ob), lt = late(ob).length, s = stateOf(ob);
  const dm = DOCS.filter(([k]) => !(x.docs[k] && x.docs[k].st)).length;
  return `<button type="button" class="ob-pc" data-ob="open" data-id="${ob.id}"><div class="ob-pch">${av(c, 48)}<div><b>${esc(nm(c))}</b><span>${esc(c.intitule_poste || '')}</span><small>${esc(svcN(c.code_service))} · ${esc(c.type_contrat || '')}${c.site ? ' · ' + esc(c.site) : ''}</small></div>${ring(prog(ob), 52, prog(ob) === 100 ? '#15803D' : '#1F63C6')}</div>
    <div class="ob-pcm"><span>${svg(I.cal, 13)} ${o < 0 ? 'Arrive le ' + fr(ob.start) + ` (J-${-o})` : 'Arrivé(e) le ' + fr(ob.start) + ` (J+${o})`}</span>${badge(s[0], s[1])}</div>
    ${stepper(ob)}
    <div class="ob-pcf"><span>${svg(I.user, 13)} Manager : ${esc(nm(m))}</span><span>${svg(I.star, 13)} Parrain : ${b ? esc(nm(b)) : '<em>à désigner</em>'}</span></div>
    <div class="ob-pcal">${lt ? badge(lt + ' tâche(s) en retard', 'n') : ''}${dm ? badge(dm + ' document(s) manquant(s)', 'w') : ''}${t && !t.none && !t.dec && t.left >= 0 && t.left <= 30 ? badge('Fin d’essai J-' + t.left, 'w') : ''}${!lt && !dm ? badge('Rien à signaler', 'o') : ''}</div></button>`;
}
function listV(P) {
  const svcs = [...new Set(P.map(ob => (C(ob.collabId) || {}).code_service).filter(Boolean))].sort();
  const L = P.filter(ob => { const c = C(ob.collabId), s = stateOf(ob)[0]; return (!st.q || norm(nm(c) + ' ' + c.intitule_poste).includes(norm(st.q))) && (!st.fs || c.code_service === st.fs) && (!st.fst || s === st.fst); }).sort((a, b) => b.start.localeCompare(a.start));
  return `<div class="ob-filters"><label class="ob-srch">${svg('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5', 15)}<input data-obf="q" value="${esc(st.q)}" placeholder="Rechercher un nouvel arrivant…" aria-label="Rechercher"></label><select data-obf="fs" aria-label="Service"><option value="">Tous les services</option>${svcs.map(s => `<option value="${esc(s)}"${st.fs === s ? ' selected' : ''}>${esc(svcN(s))}</option>`).join('')}</select><select data-obf="fst" aria-label="État"><option value="">Tous les états</option>${['À venir', 'En cours', 'Terminé', 'Intégration terminée', 'Parcours interrompu'].map(s => `<option${st.fst === s ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
  ${L.length ? `<div class="ob-cards">${L.map(cardPlan).join('')}</div>` : `<div class="ob-card"><p class="ob-empty">Aucun parcours ne correspond.${isRH() ? ' Créez un parcours avec « Nouveau parcours » ; il est aussi créé automatiquement quand un candidat recruté est intégré.' : ''}</p></div>`}`;
}
function detail(ob) {
  if (!ob) { st.plan = null; return view(); }
  const c = C(ob.collabId), x = X(ob), m = C(c.id_manager), b = C(x.buddy), o = diff(ob.start, TODAY()), t = trial(ob), ed = canEdit(ob), s = stateOf(ob);
  const dk = DOCS.filter(([k]) => x.docs[k] && x.docs[k].st).length, ek = EQUIP.filter(([k]) => x.equip[k] && x.equip[k].done).length, lt = late(ob).length;
  const tabs = [['tasks', 'Tâches', ob.tasks.filter(t => !t.done).length], ['docs', 'Documents et matériel', (DOCS.length - dk) + (EQUIP.length - ek)], ['essai', 'Période d’essai', ''], ['surv', 'Rapport d’étonnement', x.surv ? '✓' : ''], ['log', 'Journal', '']];
  if (!tabs.some(z => z[0] === st.dt)) st.dt = 'tasks';
  const buddies = DB().collabs.filter(y => isA(y) && y.id !== c.id && y.code_service === c.code_service);
  let h = `<div class="ob">${isRH() || isMgr() ? `<button type="button" class="ob-back" data-ob="back">${svg(I.back, 15)} Tous les parcours</button>` : (DB().onb.some(z => z.collabId == me().id) ? `<button type="button" class="ob-back" data-ob="back">${svg(I.back, 15)} Mon intégration</button>` : '')}
  <section class="ob-hero"><div class="ob-hl">${av(c, 72)}<div><div class="ob-h1" role="heading" aria-level="1">${esc(nm(c))}</div><p>${esc(c.intitule_poste || '')} · ${esc(svcN(c.code_service))}</p><div class="ob-hm"><span>${svg(I.cal, 14)} ${o < 0 ? 'Arrivée prévue le ' + frL(ob.start) + ` (J-${-o})` : 'Arrivé(e) le ' + frL(ob.start) + ` (J+${o})`}</span><span>${esc(c.type_contrat || '')}${c.niveau_classification ? ' · ' + esc(c.niveau_classification) : ''}</span>${badge(s[0], s[1])}</div></div></div>
    <div class="ob-hr">${ring(prog(ob), 84, prog(ob) === 100 ? '#15803D' : '#1F63C6')}<div class="ob-hk"><span><b>${ob.tasks.filter(z => z.done).length}/${ob.tasks.length}</b> tâches</span><span class="${lt ? 'n' : ''}"><b>${lt}</b> en retard</span><span><b>${dk}/${DOCS.length}</b> documents</span><span><b>${t && !t.none ? (t.dec ? '✓' : (t.left >= 0 ? 'J-' + t.left : 'dépassée')) : '—'}</b> fin d’essai</span></div></div></section>
  <div class="ob-people"><div class="ob-pp">${av(m, 38)}<div><small>Manager</small><b>${esc(nm(m))}</b><span>${esc(m ? m.intitule_poste || '' : '')}</span></div>${m && m.email ? `<a class="ob-ic" href="mailto:${esc(m.email)}" title="Écrire à ${esc(nm(m))}">${svg(I.mail, 15)}</a>` : ''}</div>
    <div class="ob-pp">${av(b, 38)}<div><small>Parrain ou marraine</small>${ed ? `<select data-obf="buddy" data-id="${ob.id}" aria-label="Parrain ou marraine"><option value="0">À désigner</option>${buddies.map(y => `<option value="${y.id}"${y.id == x.buddy ? ' selected' : ''}>${esc(nm(y))} · ${esc(y.intitule_poste || '')}</option>`).join('')}</select>` : `<b>${b ? esc(nm(b)) : 'À désigner'}</b><span>${esc(b ? b.intitule_poste || '' : '')}</span>`}</div>${b && b.email ? `<a class="ob-ic" href="mailto:${esc(b.email)}" title="Écrire à ${esc(nm(b))}">${svg(I.mail, 15)}</a>` : ''}</div>
    <div class="ob-pp">${av(C(DB().collabs.find(y => y.profil_acces === 'RH_ADMIN' && isA(y)) ? DB().collabs.find(y => y.profil_acces === 'RH_ADMIN' && isA(y)).id : 0), 38)}<div><small>Contact RH</small><b>${esc(nm(DB().collabs.find(y => y.profil_acces === 'RH_ADMIN' && isA(y))))}</b><span>Ressources humaines</span></div></div></div>
  <section class="ob-card">${stepper(ob, true)}</section>
  <div class="ob-tabs" role="tablist">${tabs.map(([k, l, n]) => `<button type="button" role="tab" aria-selected="${st.dt === k}" class="${st.dt === k ? 'on' : ''}" data-ob="dt" data-id="${k}">${esc(l)}${n !== '' && n !== 0 ? `<span class="ob-cnt">${esc(String(n))}</span>` : ''}</button>`).join('')}</div>`;
  h += st.dt === 'docs' ? docsV(ob) : st.dt === 'essai' ? essaiV(ob) : st.dt === 'surv' ? survV(ob) : st.dt === 'log' ? logV(ob) : tasksV(ob);
  return h + '</div>';
}
function tasksV(ob) {
  const ed = canEdit(ob), T0 = TODAY(), L = ob.tasks.filter(t => !st.resp || t.resp === st.resp);
  let h = `<div class="ob-filters"><div class="ob-chips">${['', ...RESP].map(r => `<button type="button" class="${st.resp === r ? 'on' : ''}" data-ob="resp" data-id="${r}">${r ? `<i style="background:${RESP_C[r]}"></i>` : ''}${r || 'Tous les responsables'} <em>${ob.tasks.filter(t => (!r || t.resp === r) && !t.done).length}</em></button>`).join('')}</div></div>`;
  h += PHASES.map(([k, l, s]) => { const ts = L.filter(t => phaseOf(offOf(ob, t)) === k).sort((a, b) => a.due.localeCompare(b.due)); if (!ts.length) return ''; const dn = ts.filter(t => t.done).length;
    return `<section class="ob-card ob-ph"><div class="ob-phh"><h2>${esc(l)}</h2><span>${esc(s)}</span><span class="ob-sp"></span><span class="ob-mut">${dn}/${ts.length} réalisée(s)</span>${bar(dn / ts.length * 100, dn === ts.length ? '#15803D' : '#1F63C6')}</div>
    ${ts.map(t => { const ok = canTask(ob, t), lt = !t.done && t.due < T0, soon = !t.done && !lt && diff(T0, t.due) <= 3; return `<div class="ob-task${t.done ? ' done' : ''}${lt ? ' late' : ''}"><button type="button" class="ob-chk" data-ob="tt" data-id="${ob.id}:${t.id}" ${ok ? '' : 'disabled'} aria-pressed="${!!t.done}" aria-label="${t.done ? 'Rouvrir' : 'Marquer comme faite'} : ${esc(t.label)}">${t.done ? svg(I.check, 13) : ''}</button><div class="ob-tl"><b>${esc(t.label)}</b><small>${t.done && t.doneAt ? 'Faite le ' + frT(t.doneAt) + (t.doneBy ? ' par ' + esc(t.doneBy) : '') : lt ? 'En retard de ' + diff(t.due, T0) + ' jour(s)' : soon ? 'À faire sous ' + diff(T0, t.due) + ' jour(s)' : ''}</small></div><span class="ob-resp" style="--rc:${RESP_C[t.resp] || '#52667F'}">${esc(t.resp)}</span>${ed ? `<input type="date" class="ob-date" data-obf="due" data-id="${ob.id}:${t.id}" value="${esc(t.due)}" aria-label="Échéance">` : `<span class="ob-due">${frL(t.due)}</span>`}${t.done ? badge('Fait', 'o') : lt ? badge('En retard', 'n') : badge('À faire', 'w')}${isRH() ? `<button type="button" class="ob-ic" data-ob="tdel" data-id="${ob.id}:${t.id}" title="Supprimer la tâche">${svg(I.trash, 14)}</button>` : ''}</div>`; }).join('')}</section>`; }).join('');
  if (ed) h += `<section class="ob-card"><h2>Ajouter une tâche</h2><div class="ob-form ob-add"><label><span>Intitulé</span><input id="ob-nt-l" placeholder="Ex. : rencontrer le service paie"></label><label><span>Responsable</span><select id="ob-nt-r">${RESP.map(r => `<option>${r}</option>`).join('')}</select></label><label><span>Échéance</span><input id="ob-nt-d" type="date" value="${esc(addD(TODAY(), 7))}"></label>${B(svg(I.plus, 14) + ' Ajouter', 'tadd', ob.id)}</div></section>`;
  return h;
}
function docsV(ob) {
  const x = X(ob), ed = canEdit(ob), self = ob.collabId == me().id, rh = isRH();
  const dk = DOCS.filter(([k]) => x.docs[k] && x.docs[k].st).length, ek = EQUIP.filter(([k]) => x.equip[k] && x.equip[k].done).length;
  return `<div class="ob-grid2"><section class="ob-card"><div class="ob-phh"><h2>Pièces administratives</h2><span class="ob-sp"></span><span class="ob-mut">${dk}/${DOCS.length}</span>${bar(dk / DOCS.length * 100, dk === DOCS.length ? '#15803D' : '#1F63C6')}</div><p class="ob-mut" style="margin-top:0">Aucun fichier n’est réellement transmis dans cette démonstration : seul le suivi est enregistré.</p>
    ${DOCS.map(([k, l]) => { const d = x.docs[k] || {}; return `<div class="ob-doc">${svg(I.doc, 18)}<div><b>${esc(l)}</b><small>${d.st === 'valide' ? 'Vérifié par la RH' + (d.at ? ' le ' + frT(d.at) : '') : d.st === 'fourni' ? 'Transmis' + (d.at ? ' le ' + frT(d.at) : '') + ', à vérifier' : 'En attente'}</small></div>${d.st === 'valide' ? badge('Vérifié', 'o') : d.st === 'fourni' ? badge('À vérifier', 'w') : badge('Manquant', 'n')}${(self || ed) && !d.st ? B('Marquer comme transmis', 'doc', ob.id + ':' + k, 'sm ghost') : ''}${rh && d.st === 'fourni' ? B('Valider', 'docok', ob.id + ':' + k, 'sm') : ''}${rh && d.st ? `<button type="button" class="ob-ic" data-ob="docrm" data-id="${ob.id}:${k}" title="Réinitialiser">${svg(I.x, 13)}</button>` : ''}</div>`; }).join('')}
    ${rh ? `<div class="ob-acts" style="margin-top:12px">${B(svg(I.mail, 14) + ' Relancer le nouvel arrivant', 'docrel', ob.id, 'ghost')}</div>` : ''}</section>
  <section class="ob-card"><div class="ob-phh"><h2>Matériel et accès</h2><span class="ob-sp"></span><span class="ob-mut">${ek}/${EQUIP.length}</span>${bar(ek / EQUIP.length * 100, ek === EQUIP.length ? '#15803D' : '#0E7490')}</div><p class="ob-mut" style="margin-top:0">Comptes et accès simulés : aucun compte informatique réel n’est créé.</p>
    ${EQUIP.map(([k, l, r]) => { const d = x.equip[k] || {}; return `<div class="ob-doc">${svg(k === 'pc' ? I.laptop : k === 'badge' ? I.shield : I.check, 18)}<div><b>${esc(l)}</b><small>Responsable : ${esc(r)}${d.done && d.at ? ' · remis le ' + frT(d.at) : ''}</small></div>${d.done ? badge('Prêt', 'o') : badge('À préparer', 'w')}${ed ? B(d.done ? 'Annuler' : 'Marquer prêt', 'eq', ob.id + ':' + k, 'sm ghost') : ''}</div>`; }).join('')}</section></div>`;
}
function essaiV(ob) {
  const c = C(ob.collabId), x = X(ob), t = trial(ob), ed = canEdit(ob), T0 = TODAY();
  if (!t) return `<section class="ob-card"><p class="ob-empty">Date d’arrivée inconnue : impossible de calculer la période d’essai.</p></section>`;
  if (t.none) return `<section class="ob-card"><p class="ob-empty">${esc(t.none)}</p></section>`;
  const tot = diff(t.start, t.cur), el = Math.max(0, Math.min(tot, diff(t.start, T0)));
  let h = `<section class="ob-card"><div class="ob-phh"><h2>Période d’essai</h2><span class="ob-sp"></span>${t.dec ? badge(DECISIONS[t.dec], t.dec === 'conf' ? 'o' : t.dec === 'ren' ? 'i' : 'n') : t.left < 0 ? badge('Échéance dépassée', 'n') : badge('J-' + t.left, t.left <= 15 ? 'n' : t.left <= 30 ? 'w' : 'g')}</div>
    <div class="ob-tr"><div class="ob-trb"><i style="width:${tot ? el / tot * 100 : 0}%"></i><em style="left:${tot ? el / tot * 100 : 0}%">Aujourd’hui</em></div><div class="ob-trl"><span>${fr(t.start)}<small>Début</small></span><span>${fr(t.cur)}<small>${x.essai.renouvFin ? 'Fin après renouvellement' : 'Fin de la période initiale'}</small></span></div></div>
    <div class="ob-tri"><div><small>Catégorie</small><b>${esc(c.niveau_classification || 'Non renseignée')}</b></div><div><small>Durée initiale</small><b>${t.cdd ? 'Selon la durée du CDD' : t.m + ' mois'}</b></div><div><small>Fin initiale</small><b>${fr(t.fin)}</b></div><div><small>Renouvellement possible jusqu’au</small><b>${t.max ? fr(t.max) : '—'}</b></div></div>
    <p class="ob-note">Durées maximales prévues par le Code du travail (articles L. 1221-19 et L. 1221-21) : 2 mois pour les ouvriers et employés, 3 mois pour les agents de maîtrise et techniciens, 4 mois pour les cadres. Un seul renouvellement est possible s’il est prévu par un accord de branche étendu et par le contrat, et accepté par le salarié, dans la limite de 4, 6 ou 8 mois au total. Vérifiez la convention collective et le contrat : ils peuvent prévoir des durées plus courtes.</p></section>`;
  h += `<section class="ob-card"><h2>Décision</h2>${t.dec ? `<div class="ob-dec ${t.dec}"><b>${esc(DECISIONS[t.dec])}</b><span>le ${frT(x.essai.decLe)} par ${esc(x.essai.decBy || '—')}${t.dec === 'ren' ? ' · nouvelle fin le ' + fr(x.essai.renouvFin) : ''}</span>${x.essai.comm ? `<p>${esc(x.essai.comm)}</p>` : ''}</div>${isRH() ? `<div class="ob-acts">${B('Annuler la décision', 'decx', ob.id, 'ghost')}</div>` : ''}` : ed ? `<div class="ob-form"><label class="wide"><span>Choisissez la décision à formaliser</span><div class="ob-seg">${[['conf', 'Confirmer'], ['ren', 'Renouveler'], ['rup', 'Mettre fin']].map(([k, l]) => `<button type="button" class="${st.dec === k ? 'on ' + k : ''}" data-ob="decsel" data-id="${k}">${l}</button>`).join('')}</div></label>
      ${st.dec === 'ren' ? (t.max ? `<label><span>Nouvelle date de fin (au plus tard le ${fr(t.max)})</span><input type="date" id="ob-ren" max="${t.max}" value="${esc(t.max)}"></label><label class="ob-chk2"><input type="checkbox" id="ob-renok"> <span>Le renouvellement est prévu par l’accord de branche et le contrat, et le salarié l’a accepté par écrit.</span></label>` : `<p class="ob-note">Pas de renouvellement prévu pour ce type de contrat.</p>`) : ''}
      ${st.dec === 'rup' ? `<p class="ob-note warn">Délai de prévenance à respecter par l’employeur à ce jour : <b>${prevenance(t.start, T0)}</b> (article L. 1221-25), au regard du temps de présence. La période d’essai ne peut pas être prolongée du fait du délai de prévenance.</p>` : ''}
      <label class="wide"><span>Commentaire (éléments factuels liés au poste)</span><textarea id="ob-decc" placeholder="Atteinte des objectifs de la période d’essai, points d’appui, axes de progrès…"></textarea></label></div><div class="ob-acts">${B('Enregistrer la décision', 'dec', ob.id, '', st.dec ? '' : 'disabled')}</div>` : '<p class="ob-empty">Décision en attente du manager et de la RH.</p>'}</section>`;
  return h;
}
function survV(ob) {
  const x = X(ob), s = x.surv, self = ob.collabId == me().id, o = diff(ob.start, TODAY());
  if (s && !st.surv) return `<section class="ob-card"><div class="ob-phh"><h2>Rapport d’étonnement</h2><span class="ob-sp"></span><span class="ob-mut">Reçu le ${frT(s.at)}</span>${self ? B('Modifier', 'survedit', ob.id, 'sm ghost') : ''}</div>
    <div class="ob-grid2 in"><div class="ob-hb">${SURV_Q.map(([k, l]) => { const v = +s.scores[k] || 0; return `<div class="ob-hbr"><span>${esc(l)}</span><span class="ob-hbt"><u style="width:${v / 5 * 100}%;background:${v < 3 ? '#C2410C' : v < 4 ? '#D97706' : '#15803D'}"></u></span><b>${v}/5</b></div>`; }).join('')}<div class="ob-hbr"><span>Recommanderait l’entreprise</span><span class="ob-hbt"><u style="width:${(+s.reco || 0) * 10}%;background:#1F63C6"></u></span><b>${s.reco ?? '—'}/10</b></div></div>
    <div>${SURV_V.map(([k, l]) => s.verb && s.verb[k] ? `<div class="ob-verb"><small>${esc(l)}</small><p>${esc(s.verb[k])}</p></div>` : '').join('')}</div></div></section>`;
  if (!self) return `<section class="ob-card"><h2>Rapport d’étonnement</h2><p class="ob-empty">Le nouvel arrivant n’a pas encore répondu.${o >= 25 ? ' Il est attendu vers le premier mois.' : ' Il lui sera proposé à partir de son premier mois.'}</p>${isRH() || isMgr() ? `<div class="ob-acts">${B(svg(I.mail, 14) + ' Inviter à répondre', 'survrel', ob.id, 'ghost')}</div>` : ''}</section>`;
  const v = st.surv || { scores: {}, reco: '', verb: {} };
  return `<section class="ob-card"><h2>Mon rapport d’étonnement</h2><p class="ob-mut" style="margin-top:0">Votre regard neuf nous aide à améliorer l’accueil des prochains arrivants. Vos réponses sont lues par votre manager et la RH.</p>
    ${SURV_Q.map(([k, l]) => `<div class="ob-q"><span>${esc(l)}</span><div class="ob-stars" role="radiogroup" aria-label="${esc(l)}">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="${v.scores[k] == n}" class="${(+v.scores[k] || 0) >= n ? 'on' : ''}" data-ob="sq" data-id="${k}:${n}" title="${n}/5">${svg(I.star, 20)}</button>`).join('')}</div></div>`).join('')}
    <div class="ob-q"><span>Recommanderiez-vous l’entreprise à un proche ? (0 à 10)</span><div class="ob-nps">${Array.from({ length: 11 }, (_, n) => `<button type="button" class="${v.reco !== '' && +v.reco === n ? 'on' : ''}" data-ob="sr" data-id="${n}">${n}</button>`).join('')}</div></div>
    <div class="ob-form">${SURV_V.map(([k, l]) => `<label class="wide"><span>${esc(l)}</span><textarea data-obf="sv" data-id="${k}">${esc(v.verb[k] || '')}</textarea></label>`).join('')}</div><div class="ob-acts">${B('Envoyer mon rapport', 'survsave', ob.id)}</div></section>`;
}
function logV(ob) { const x = X(ob); return `<section class="ob-card"><h2>Journal du parcours</h2>${x.log.length ? `<ul class="ob-log">${x.log.map(l => `<li><b>${esc(l.a)}</b><small>${esc(l.by)} · ${frT(l.at)}</small></li>`).join('')}</ul>` : '<p class="ob-empty">Aucune action enregistrée.</p>'}</section>`; }
function welcome(ob, P) {
  const c = C(ob.collabId), x = X(ob), m = C(c.id_manager), b = C(x.buddy), o = diff(ob.start, TODAY()), u = me();
  const mine = ob.tasks.filter(t => !t.done && t.resp === 'Collaborateur').sort((a, z) => a.due.localeCompare(z.due));
  const next = ob.tasks.filter(t => !t.done && t.due >= TODAY()).sort((a, z) => a.due.localeCompare(z.due)).slice(0, 4);
  const miss = DOCS.filter(([k]) => !(x.docs[k] && x.docs[k].st));
  const bud = P.filter(z => X(z).buddy == u.id && z.id !== ob.id);
  return `<div class="ob"><section class="ob-wel"><div><small>${o < 0 ? 'Bientôt parmi nous' : 'Jour ' + (o + 1) + ' de votre intégration'}</small><div class="ob-h1" role="heading" aria-level="1">Bienvenue ${esc(c.prenom)} !</div><p>Voici votre parcours d’intégration au poste de ${esc(c.intitule_poste || '')}. Vous y retrouvez vos prochaines étapes, vos interlocuteurs et les documents à transmettre.</p>${B('Voir tout mon parcours', 'open', ob.id, 'light')}</div>${ring(prog(ob), 110, '#FFC72C')}</section>
  <section class="ob-card">${stepper(ob, true)}</section>
  <div class="ob-grid3"><section class="ob-card"><h2>À faire de mon côté</h2>${mine.length ? mine.map(t => `<div class="ob-task${t.due < TODAY() ? ' late' : ''}"><button type="button" class="ob-chk" data-ob="tt" data-id="${ob.id}:${t.id}" aria-label="Marquer comme faite : ${esc(t.label)}"></button><div class="ob-tl"><b>${esc(t.label)}</b><small>Pour le ${frL(t.due)}</small></div></div>`).join('') : '<p class="ob-empty">Tout est fait, bravo.</p>'}${miss.length ? `<p class="ob-mut">${miss.length} document(s) à transmettre à la RH. ${B('Voir la liste', 'opendocs', ob.id, 'link')}</p>` : ''}</section>
  <section class="ob-card"><h2>Mes prochaines étapes</h2>${next.length ? `<ul class="ob-tml">${next.map(t => `<li><span>${frL(t.due)}</span><b>${esc(t.label)}</b><small>${esc(t.resp)}</small></li>`).join('')}</ul>` : '<p class="ob-empty">Aucune étape planifiée.</p>'}</section>
  <section class="ob-card"><h2>Mes interlocuteurs</h2><div class="ob-pp">${av(m, 40)}<div><small>Mon manager</small><b>${esc(nm(m))}</b><span>${esc(m ? m.intitule_poste || '' : '')}</span></div>${m && m.email ? `<a class="ob-ic" href="mailto:${esc(m.email)}">${svg(I.mail, 15)}</a>` : ''}</div><div class="ob-pp">${av(b, 40)}<div><small>Mon parrain ou ma marraine</small><b>${b ? esc(nm(b)) : 'Bientôt désigné(e)'}</b><span>${esc(b ? b.intitule_poste || '' : '')}</span></div>${b && b.email ? `<a class="ob-ic" href="mailto:${esc(b.email)}">${svg(I.mail, 15)}</a>` : ''}</div></section></div>
  <section class="ob-card ob-cta"><div><h2>Mon rapport d’étonnement</h2><p class="ob-mut">${x.surv ? 'Merci, votre rapport a bien été reçu le ' + frT(x.surv.at) + '.' : 'Partagez votre regard neuf sur votre arrivée : six questions et quelques mots.'}</p></div>${B(x.surv ? 'Revoir mes réponses' : 'Répondre', 'opensurv', ob.id, x.surv ? 'ghost' : '')}</section>
  ${bud.length ? `<section class="ob-card"><h2>Je suis parrain ou marraine de</h2><div class="ob-cards">${bud.map(cardPlan).join('')}</div></section>` : ''}</div>`;
}
function mineEmpty(P) { const bud = P.filter(z => X(z).buddy == me().id); return `<div class="ob">${head().replace(/<div class="ob-acts">[\s\S]*<\/div><\/div>$/, '</div>')}<section class="ob-card"><p class="ob-empty">Vous n’avez pas de parcours d’intégration en cours.</p></section>${bud.length ? `<section class="ob-card"><h2>Je suis parrain ou marraine de</h2><div class="ob-cards">${bud.map(cardPlan).join('')}</div></section>` : ''}</div>`; }
function tplV() {
  const L = DB().onbTpl, t = L.find(x => x.id === st.tpl) || null;
  if (t) {
    const ph = PHASES.map(([k, l]) => [k, l, t.tasks.map((z, i) => [z, i]).filter(([z]) => phaseOf(typeof z.off === 'string' ? 60 : +z.off) === k)]);
    return `<button type="button" class="ob-back" data-ob="tplback">${svg(I.back, 15)} Tous les modèles</button><section class="ob-card"><div class="ob-form"><label><span>Nom du modèle</span><input data-obf="tn" value="${esc(t.nom)}"></label><label class="wide"><span>Population visée</span><input data-obf="tc" value="${esc(t.cible || '')}"></label></div></section>
    ${ph.map(([k, l, rows]) => `<section class="ob-card"><h2>${esc(l)}</h2>${rows.length ? `<table class="ob-t ed"><thead><tr><th>Tâche</th><th>Responsable</th><th>Échéance</th><th></th></tr></thead><tbody>${rows.map(([z, i]) => `<tr><td><input data-obf="ttl" data-id="${i}" value="${esc(z.label)}" aria-label="Intitulé"></td><td><select data-obf="ttr" data-id="${i}" aria-label="Responsable">${RESP.map(r => `<option${r === z.resp ? ' selected' : ''}>${r}</option>`).join('')}</select></td><td><select data-obf="tto" data-id="${i}" aria-label="Échéance">${offOpts(z.off)}</select></td><td><button type="button" class="ob-ic" data-ob="ttdel" data-id="${i}" title="Retirer">${svg(I.trash, 14)}</button></td></tr>`).join('')}</tbody></table>` : '<p class="ob-empty">Aucune tâche dans cette phase.</p>'}</section>`).join('')}
    <div class="ob-acts">${B(svg(I.plus, 14) + ' Ajouter une tâche', 'ttadd', '', 'ghost')}${B('Supprimer le modèle', 'tpldel', t.id, 'ghost danger')}${B('Enregistrer le modèle', 'tplsave', t.id)}</div>`;
  }
  return `<div class="ob-cards">${L.map(z => `<button type="button" class="ob-pc ob-tc" data-ob="tplopen" data-id="${z.id}"><div class="ob-pch"><span class="ob-tci">${svg(I.tpl, 22)}</span><div><b>${esc(z.nom)}</b><span>${esc(z.cible || '')}</span><small>${z.tasks.length} tâches · ${RESP.filter(r => z.tasks.some(x => x.resp === r)).join(', ')}</small></div></div><div class="ob-tcp">${PHASES.map(([k, l]) => `<span><b>${z.tasks.filter(x => phaseOf(typeof x.off === 'string' ? 60 : +x.off) === k).length}</b>${esc(l)}</span>`).join('')}</div><small class="ob-mut">Utilisé par ${DB().onb.filter(ob => X(ob).tpl === z.id).length} parcours</small></button>`).join('')}<button type="button" class="ob-pc ob-new" data-ob="tplnew">${svg(I.plus, 26)}<b>Nouveau modèle</b><span>Partir du modèle Standard</span></button></div>`;
}
const OFFS = [[-15, 'J-15'], [-10, 'J-10'], [-7, 'J-7'], [-5, 'J-5'], [-3, 'J-3'], [-2, 'J-2'], [-1, 'J-1'], [0, 'Jour J'], [1, 'J+1'], [2, 'J+2'], [3, 'J+3'], [5, 'J+5'], [7, 'J+7'], [10, 'J+10'], [14, 'J+14'], [15, 'J+15'], [21, 'J+21'], [30, 'J+30'], [45, 'J+45'], [60, 'J+60'], [90, 'J+90'], ['E-15', 'Fin d’essai -15 j'], ['E-7', 'Fin d’essai -7 j'], ['E-0', 'Fin d’essai']];
const offOpts = v => { const L = OFFS.some(([k]) => String(k) === String(v)) ? OFFS : OFFS.concat([[v, typeof v === 'number' ? (v < 0 ? 'J' + v : 'J+' + v) : v]]); return L.map(([k, l]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join(''); };

/* ---------------- fenêtre « nouveau parcours » ---------------- */
function modalH() {
  if (!st.modal) return '';
  const has = new Set(DB().onb.map(o => o.collabId));
  const cands = DB().collabs.filter(c => isA(c) && !has.has(c.id)).sort((a, b) => String(b.date_embauche || '').localeCompare(String(a.date_embauche || '')));
  const m = st.modal, c = C(m.cid), svcPeers = c ? DB().collabs.filter(y => isA(y) && y.id !== c.id && y.code_service === c.code_service) : [];
  return `<div class="ob-ovl" data-ob="mclose"><div class="ob-mod" role="dialog" aria-modal="true" aria-label="Nouveau parcours d’intégration"><h2>Nouveau parcours d’intégration</h2>
   <div class="ob-form"><label class="wide"><span>Nouvel arrivant</span><select data-obf="mcid"><option value="">— Choisir —</option>${cands.slice(0, 80).map(x => `<option value="${x.id}"${x.id == m.cid ? ' selected' : ''}>${esc(nm(x))} · ${esc(x.intitule_poste || '')} · arrivée ${fr(x.date_embauche)}</option>`).join('')}</select></label>
   <label><span>Date d’arrivée</span><input type="date" data-obf="mstart" value="${esc(m.start || '')}"></label><label><span>Modèle de parcours</span><select data-obf="mtpl">${DB().onbTpl.map(t => `<option value="${t.id}"${t.id === m.tpl ? ' selected' : ''}>${esc(t.nom)} · ${t.tasks.length} tâches</option>`).join('')}</select></label>
   <label class="wide"><span>Parrain ou marraine</span><select data-obf="mbud"><option value="0">À désigner plus tard</option>${svcPeers.map(y => `<option value="${y.id}"${y.id == m.bud ? ' selected' : ''}>${esc(nm(y))} · ${esc(y.intitule_poste || '')}</option>`).join('')}</select></label></div>
   ${c ? `<p class="ob-mut">Manager : ${esc(nm(C(c.id_manager)))} · ${esc(svcN(c.code_service))} · ${esc(c.type_contrat || '')}${c.niveau_classification ? ' · ' + esc(c.niveau_classification) : ''}</p>` : ''}<div class="ob-err" role="alert"></div>
   <div class="ob-acts">${B('Annuler', 'mclose', '', 'ghost')}${B('Créer le parcours', 'mcreate')}</div></div></div>`;
}
function createPlan() {
  const m = st.modal, c = C(m.cid), err = t => { const e = document.querySelector('.ob-err'); if (e) e.textContent = t; };
  if (!c) return err('Choisissez le nouvel arrivant.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(m.start || '')) return err('Indiquez la date d’arrivée.');
  if (DB().onb.some(o => o.collabId == c.id)) return err('Un parcours existe déjà pour ce collaborateur.');
  const tpl = DB().onbTpl.find(t => t.id === m.tpl) || DB().onbTpl[0], id = Math.max(0, ...DB().onb.map(o => +o.id || 0)) + 1;
  const ob = { id, collabId: c.id, start: m.start, tasks: [] }; DB().onb.push(ob);
  const x = X(ob); x.tpl = tpl.id; x.buddy = +m.bud || 0;
  ob.tasks = tpl.tasks.map((t, i) => ({ id: i + 1, label: t.label, resp: t.resp, due: dueOf(ob, t.off), done: false })).sort((a, b) => a.due.localeCompare(b.due));
  logX(ob, 'Parcours créé avec le modèle « ' + tpl.nom + ' »' + (x.buddy ? ', parrain : ' + nm(C(x.buddy)) : ''));
  save(); if (!DB().onb.some(o => o.id === id)) return err('La création a échoué.');
  st.modal = null; st.plan = id; st.dt = 'tasks'; toast('Parcours d’intégration créé pour ' + nm(c) + ' (' + ob.tasks.length + ' tâches).'); rerender();
}

/* ---------------- présentation PowerPoint / PDF ---------------- */
function deck() {
  const X0 = window.__EUN_DECK; if (!X0 || !X0.Deck) { toast('Module de présentation indisponible.', 'w'); return null; }
  const { nf, pc } = X0, TC = X0.C, P = plans(), T0 = TODAY();
  const cur = P.filter(ob => diff(ob.start, T0) >= 0 && stateOf(ob)[0] === 'En cours'), up = P.filter(ob => diff(T0, ob.start) > 0), avgP = P.length ? P.reduce((s, ob) => s + prog(ob), 0) / P.length : 0;
  const lt = P.reduce((s, ob) => s + late(ob).length, 0), open = P.reduce((s, ob) => s + ob.tasks.filter(t => !t.done).length, 0);
  const sv = P.map(ob => X(ob).surv).filter(Boolean), sat = sv.length ? sv.reduce((s, x) => s + SURV_Q.reduce((a, [k]) => a + (+x.scores[k] || 0), 0) / SURV_Q.length, 0) / sv.length : 0;
  const trl = P.map(ob => ({ ob, t: trial(ob) })).filter(x => x.t && !x.t.none);
  const SECS = [{ key: 'act', t: 'Activité', d: 'Arrivées, parcours en cours et avancement' }, { key: 'qua', t: 'Qualité du parcours', d: 'Retards, documents et satisfaction des arrivants' }, { key: 'ess', t: 'Périodes d’essai', d: 'Échéances et décisions' }];
  const Dk = X0.Deck({ L: (f) => f, module: 'Onboarding', sections: SECS, source: 'Source : parcours d’intégration Eunomia au ' + fr(T0) });
  const A = Dk.acc, A2 = Dk.acc2;
  Dk.cover({ title: 'Onboarding : ' + nf(P.length) + ' parcours, ' + pc(avgP, 0) + ' des tâches réalisées', sub: 'Accueil et intégration des nouveaux arrivants, de la pré-arrivée à la fin de la période d’essai.', by: nm(me()), kpis: [{ l: 'Parcours en cours', v: nf(cur.length), s: nf(up.length) + ' arrivée(s) à venir', link: 'sec-act' }, { l: 'Tâches en retard', v: nf(lt), s: 'sur ' + nf(open) + ' tâches ouvertes', link: 'sec-qua' }, { l: 'Satisfaction', v: sv.length ? nf(sat, 1) + ' / 5' : '—', s: nf(sv.length) + ' rapport(s) d’étonnement', link: 'sec-qua' }] });
  Dk.agenda({ title: 'Revue de l’onboarding' });
  Dk.divider('act', { kpis: [{ l: 'Parcours', v: nf(P.length), s: nf(cur.length) + ' en cours' }, { l: 'Avancement moyen', v: pc(avgP, 0), s: 'des tâches réalisées' }, { l: 'Arrivées à venir', v: nf(up.length), s: 'parcours déjà préparés' }] });
  Dk.slide('act', nf(P.length) + ' parcours suivis, avancement moyen de ' + pc(avgP, 0), 'Avancement de chaque parcours et répartition des tâches par phase', els => {
    els.push(...X0.card(36, 106, 520, 394, { title: 'Avancement par nouvel arrivant' }), ...X0.hbar(52, 146, 488, 344, P.slice(0, 10).map(ob => ({ l: nm(C(ob.collabId)), v: prog(ob) })), { lw: 150, c: A, c2: A2, max: 100, rmax: 34, fmt: v => v + ' %' }));
    const byPh = PHASES.map(([k]) => P.reduce((s, ob) => s + ob.tasks.filter(t => phaseOf(offOf(ob, t)) === k).length, 0)), dnPh = PHASES.map(([k]) => P.reduce((s, ob) => s + ob.tasks.filter(t => t.done && phaseOf(offOf(ob, t)) === k).length, 0));
    els.push(...X0.card(568, 106, 356, 250, { title: 'Tâches par phase', sub: 'prévues et réalisées' }), ...X0.colChart(584, 146, 324, 200, { cats: PHASES.map(p => p[1].replace('Période d’essai', 'Essai').replace('Pré-arrivée', 'Pré-arr.')), series: [{ n: 'Prévues', v: byPh, c: '#A9B8CC' }, { n: 'Réalisées', v: dnPh, c: A }], hl: false }));
    els.push(...X0.insight(568, 368, 356, 132, { c: A, c2: A2, per: 38, items: [nf(cur.length) + ' parcours en cours et ' + nf(up.length) + ' arrivée(s) déjà préparée(s).', 'Phase la plus chargée : ' + PHASES[byPh.indexOf(Math.max(...byPh))][1].toLowerCase() + '.'] }));
  }, 'Chaque nouvel arrivant suit un parcours en cinq phases, de la pré-arrivée à la fin de la période d’essai.');
  Dk.divider('qua', { kpis: [{ l: 'Tâches en retard', v: nf(lt), s: 'à relancer' }, { l: 'Documents reçus', v: pc(P.length ? P.reduce((s, ob) => s + DOCS.filter(([k]) => X(ob).docs[k] && X(ob).docs[k].st).length, 0) / (P.length * DOCS.length) * 100 : 0, 0), s: 'pièces administratives' }, { l: 'Satisfaction', v: sv.length ? nf(sat, 1) + ' / 5' : '—', s: 'rapports d’étonnement' }] });
  Dk.slide('qua', nf(lt) + ' tâche(s) en retard' + (sv.length ? ', satisfaction de ' + nf(sat, 1) + ' sur 5' : ''), 'Retards par responsable et regard des nouveaux arrivants', els => {
    els.push(...X0.card(36, 106, 430, 394, { title: 'Tâches ouvertes et en retard par responsable' }), ...X0.colChart(52, 146, 398, 344, { cats: RESP, series: [{ n: 'Ouvertes', v: RESP.map(r => P.reduce((s, ob) => s + ob.tasks.filter(t => t.resp === r && !t.done).length, 0)), c: '#A9B8CC' }, { n: 'En retard', v: RESP.map(r => P.reduce((s, ob) => s + late(ob).filter(t => t.resp === r).length, 0)), c: TC.NEG }], hl: false }));
    els.push(...X0.card(478, 106, 446, 394, { title: 'Rapports d’étonnement', sub: sv.length ? 'moyenne sur ' + sv.length + ' réponse(s), notes de 1 à 5' : 'aucune réponse pour le moment' }));
    if (sv.length) els.push(...X0.hbar(494, 146, 414, 344, SURV_Q.map(([k, l]) => ({ l, v: Math.round(sv.reduce((s, x) => s + (+x.scores[k] || 0), 0) / sv.length * 10) / 10 })), { lw: 190, c: A, c2: A2, max: 5, rmax: 34 }));
  }, 'Les retards se concentrent sur quelques responsables : ce sont les relances prioritaires.');
  Dk.divider('ess', { kpis: [{ l: 'Périodes d’essai', v: nf(trl.length), s: 'en cours de suivi' }, { l: 'À décider sous 30 jours', v: nf(trl.filter(x => !x.t.dec && x.t.left >= 0 && x.t.left <= 30).length), s: 'décision à formaliser' }, { l: 'Confirmées', v: nf(trl.filter(x => x.t.dec === 'conf').length), s: 'intégrations réussies' }] });
  Dk.slide('ess', 'Périodes d’essai : ' + nf(trl.filter(x => !x.t.dec).length) + ' décision(s) à formaliser', 'Échéances et décisions, dans le respect des délais de prévenance', els => {
    els.push(...X0.card(36, 106, 888, 394, { title: 'Échéancier des fins de période d’essai' }), ...X0.table(44, 140, 872, ['Collaborateur', 'Catégorie', 'Fin d’essai', 'Échéance', 'Décision'], trl.slice(0, 9).map(({ ob, t }) => { const c = C(ob.collabId); return [{ t: nm(c), s: 7.6 }, { t: c.niveau_classification || '—', b: false, c: TC.MUT }, fr(t.cur), t.dec ? '—' : (t.left < 0 ? 'dépassée' : 'J-' + t.left), { t: t.dec ? DECISIONS[t.dec].replace('Période d’essai ', '').replace('Rupture de la période d’essai', 'Rupture') : 'À formaliser', pill: t.dec === 'conf' ? TC.POS : t.dec === 'rup' ? TC.NEG : t.dec === 'ren' ? A : TC.AMB }]; }), { cw: [.3, .18, .16, .14, .22], rh: Math.min(34, 340 / (Math.min(9, trl.length) + 1)), al: ['l', 'l', 'r', 'r', 'r'] }));
  }, 'Toute décision de rupture doit respecter le délai de prévenance de l’article L. 1221-25 du Code du travail.');
  return Dk.finish();
}
function deckShow() { const X0 = window.__EUN_DECK, S2 = deck(); if (!S2) return; const meta = { title: 'Revue de l’onboarding', author: nm(me()), accent: '#1F63C6', accent2: '#0E7490' }; const exp = f => X0.save('Revue-onboarding-' + TODAY(), S2, meta, f); if (X0.preview) X0.preview(S2, { title: meta.title, accent: meta.accent, accent2: meta.accent2, onExport: exp }); else exp('pptx'); }

/* ---------------- actions ---------------- */
const P_ = id => DB().onb.find(o => o.id == id);
const rerender = () => { try { E().render(); } catch (e) { paint(); } };
function act(a, id, el) {
  const [pid, k] = String(id).split(':');
  switch (a) {
    case 'tab': st.tab = id; st.plan = null; st.tpl = null; paint(); break;
    case 'golist': st.tab = 'list'; paint(); break;
    case 'open': st.plan = +id; st.dt = (el && el.dataset.dt) || 'tasks'; st.surv = null; st.dec = ''; paint(); window.scrollTo(0, 0); break;
    case 'opendocs': st.plan = +id; st.dt = 'docs'; paint(); break;
    case 'opensurv': st.plan = +id; st.dt = 'surv'; paint(); break;
    case 'back': st.plan = null; paint(); window.scrollTo(0, 0); break;
    case 'dt': st.dt = id; st.surv = null; st.dec = ''; paint(); break;
    case 'resp': st.resp = id; paint(); break;
    case 'deck': deckShow(); break;
    case 'new': st.modal = { cid: '', start: '', tpl: 't1', bud: 0 }; paint(); break;
    case 'mclose': if (el && el.classList.contains('ob-ovl') && el !== window.__obT) return; st.modal = null; paint(); break;
    case 'mcreate': createPlan(); break;
    case 'tt': { const ob = P_(pid), t = ob && ob.tasks.find(z => z.id == k); if (!t || !canTask(ob, t)) return toast('Action non autorisée.', 'n'); t.done = !t.done; t.doneAt = t.done ? nowS() : null; t.doneBy = t.done ? nm(me()) : null; logX(ob, (t.done ? 'Tâche réalisée : ' : 'Tâche rouverte : ') + t.label); save(); toast(t.done ? 'Tâche marquée comme faite.' : 'Tâche rouverte.'); rerender(); break; }
    case 'tdel': { const ob = P_(pid); if (!isRH() || !ob) return; const t = ob.tasks.find(z => z.id == k); if (!t) return; if (st.delAsk !== id) { st.delAsk = id; setTimeout(() => { st.delAsk = null; }, 3000); return toast('Cliquez à nouveau pour supprimer « ' + t.label + ' ».', 'w'); } ob.tasks = ob.tasks.filter(z => z.id != k); logX(ob, 'Tâche supprimée : ' + t.label); save(); toast('Tâche supprimée.'); rerender(); break; }
    case 'tadd': { const ob = P_(pid); if (!ob || !canEdit(ob)) return; const l = (document.getElementById('ob-nt-l') || {}).value || '', r = (document.getElementById('ob-nt-r') || {}).value || 'RH', d = (document.getElementById('ob-nt-d') || {}).value || ''; if (!l.trim()) return toast('Indiquez l’intitulé de la tâche.', 'w'); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('Indiquez une échéance.', 'w'); const nid = Math.max(0, ...ob.tasks.map(z => +z.id || 0)) + 1; ob.tasks.push({ id: nid, label: l.trim(), resp: r, due: d, done: false }); ob.tasks.sort((a2, b2) => a2.due.localeCompare(b2.due)); logX(ob, 'Tâche ajoutée : ' + l.trim() + ' (' + r + ', ' + fr(d) + ')'); save(); toast('Tâche ajoutée.'); rerender(); break; }
    case 'doc': { const ob = P_(pid); if (!ob || !(canEdit(ob) || ob.collabId == me().id)) return; X(ob).docs[k] = { st: 'fourni', at: nowS(), by: nm(me()) }; logX(ob, 'Document transmis : ' + (DOCS.find(z => z[0] === k) || [k, k])[1]); save(); toast('Document marqué comme transmis.'); rerender(); break; }
    case 'docok': { const ob = P_(pid); if (!ob || !isRH()) return; X(ob).docs[k] = { st: 'valide', at: nowS(), by: nm(me()) }; logX(ob, 'Document vérifié : ' + (DOCS.find(z => z[0] === k) || [k, k])[1]); save(); toast('Document vérifié.'); rerender(); break; }
    case 'docrm': { const ob = P_(pid); if (!ob || !isRH()) return; delete X(ob).docs[k]; logX(ob, 'Document réinitialisé : ' + (DOCS.find(z => z[0] === k) || [k, k])[1]); save(); rerender(); break; }
    case 'docrel': { const ob = P_(id); if (!ob || !isRH()) return; const miss = DOCS.filter(([z]) => !(X(ob).docs[z] && X(ob).docs[z].st)).map(z => z[1]); if (!miss.length) return toast('Tous les documents ont été transmis.', 'i'); logX(ob, 'Relance documents : ' + miss.join(', ')); save(); toast('Relance enregistrée dans le journal (aucun e-mail n’est envoyé).', 'i'); paint(); break; }
    case 'eq': { const ob = P_(pid); if (!ob || !canEdit(ob)) return; const x = X(ob), on = !(x.equip[k] && x.equip[k].done); x.equip[k] = { done: on, at: on ? nowS() : null }; logX(ob, (on ? 'Prêt : ' : 'Annulé : ') + (EQUIP.find(z => z[0] === k) || [k, k])[1]); save(); rerender(); break; }
    case 'decsel': st.dec = id; paint(); break;
    case 'dec': { const ob = P_(id), t = ob && trial(ob); if (!ob || !canEdit(ob) || !t || t.none) return; const comm = ((document.getElementById('ob-decc') || {}).value || '').trim(), x = X(ob);
      if (st.dec === 'ren') { const nd = (document.getElementById('ob-ren') || {}).value, ok = (document.getElementById('ob-renok') || {}).checked; if (!t.max) return toast('Pas de renouvellement prévu pour ce contrat.', 'n'); if (!ok) return toast('Confirmez que le renouvellement est prévu et accepté par le salarié.', 'w'); if (!nd || nd <= t.fin || nd > t.max) return toast('La nouvelle fin doit être comprise entre le ' + fr(addD(t.fin, 1)) + ' et le ' + fr(t.max) + '.', 'n'); x.essai.renouvFin = nd; x.essai.decision = ''; x.essai.ren = { at: nowS(), by: nm(me()), comm }; logX(ob, 'Période d’essai renouvelée jusqu’au ' + fr(nd)); save(); st.dec = ''; toast('Renouvellement enregistré : nouvelle fin le ' + fr(nd) + '.'); return rerender(); }
      if (!['conf', 'rup'].includes(st.dec)) return toast('Choisissez une décision.', 'w');
      if (st.dec === 'rup' && comm.length < 10) return toast('Précisez les éléments factuels justifiant la décision.', 'w');
      Object.assign(x.essai, { decision: st.dec, decLe: nowS(), decBy: nm(me()), comm }); logX(ob, DECISIONS[st.dec] + (st.dec === 'rup' ? ' (délai de prévenance : ' + prevenance(t.start, TODAY()) + ')' : '')); save(); st.dec = ''; toast('Décision enregistrée : ' + DECISIONS[x.essai.decision].toLowerCase() + '.'); rerender(); break; }
    case 'decx': { const ob = P_(id); if (!ob || !isRH()) return; const x = X(ob); logX(ob, 'Décision annulée : ' + (DECISIONS[x.essai.decision] || '')); x.essai.decision = ''; save(); rerender(); break; }
    case 'survedit': { const ob = P_(id); if (!ob) return; const s = X(ob).surv; st.surv = JSON.parse(JSON.stringify({ scores: s.scores || {}, reco: s.reco ?? '', verb: s.verb || {} })); paint(); break; }
    case 'sq': { if (!st.surv) st.surv = { scores: {}, reco: '', verb: {} }; const [q, n] = String(id).split(':'); st.surv.scores[q] = +n; paint(); break; }
    case 'sr': { if (!st.surv) st.surv = { scores: {}, reco: '', verb: {} }; st.surv.reco = +id; paint(); break; }
    case 'survsave': { const ob = P_(id); if (!ob || ob.collabId != me().id) return toast('Seul le nouvel arrivant peut répondre.', 'n'); const v = st.surv || { scores: {} }; const miss = SURV_Q.filter(([q]) => !v.scores[q]); if (miss.length) return toast('Notez chaque question (' + miss.length + ' restante(s)).', 'w'); X(ob).surv = { at: nowS(), scores: v.scores, reco: v.reco === '' ? null : v.reco, verb: v.verb || {} }; const t = ob.tasks.find(z => /etonnement/.test(norm(z.label)) && !z.done); if (t) { t.done = true; t.doneAt = nowS(); t.doneBy = nm(me()); } logX(ob, 'Rapport d’étonnement envoyé'); save(); st.surv = null; toast('Merci ! Votre rapport d’étonnement a été transmis à votre manager et à la RH.'); rerender(); break; }
    case 'survrel': { const ob = P_(id); if (!ob) return; logX(ob, 'Invitation à remplir le rapport d’étonnement'); save(); toast('Invitation enregistrée : le nouvel arrivant la verra dans son espace.', 'i'); paint(); break; }
    case 'tplopen': st.tpl = id; st.tplD = JSON.parse(JSON.stringify(DB().onbTpl.find(t => t.id === id))); paint(); break;
    case 'tplback': st.tpl = null; st.tplD = null; paint(); break;
    case 'tplnew': { if (!isRH()) return; const t = JSON.parse(JSON.stringify(DB().onbTpl[0])); t.id = uid('t'); t.nom = 'Nouveau modèle'; t.cible = ''; DB().onbTpl.push(t); save(); st.tpl = t.id; paint(); break; }
    case 'ttadd': { const t = DB().onbTpl.find(z => z.id === st.tpl); if (!t) return; t.tasks.push({ label: 'Nouvelle tâche', resp: 'RH', off: 1 }); paint(); break; }
    case 'ttdel': { const t = DB().onbTpl.find(z => z.id === st.tpl); if (!t) return; t.tasks.splice(+id, 1); paint(); break; }
    case 'tplsave': { const t = DB().onbTpl.find(z => z.id === id); if (!t || !isRH()) return; if (!t.nom.trim()) return toast('Donnez un nom au modèle.', 'w'); t.tasks = t.tasks.filter(z => z.label.trim()); save(); audit('Modèle de parcours enregistré : ' + t.nom); toast('Modèle « ' + t.nom + ' » enregistré (' + t.tasks.length + ' tâches).'); st.tpl = null; paint(); break; }
    case 'tpldel': { if (!isRH()) return; if (DB().onbTpl.length <= 1) return toast('Gardez au moins un modèle.', 'w'); if (st.delAsk !== 'tpl' + id) { st.delAsk = 'tpl' + id; setTimeout(() => { st.delAsk = null; }, 3000); return toast('Cliquez à nouveau pour supprimer ce modèle.', 'w'); } DB().onbTpl = DB().onbTpl.filter(t => t.id !== id); save(); st.tpl = null; toast('Modèle supprimé.'); paint(); break; }
  }
}
function field(el) {
  const k = el.getAttribute('data-obf'), v = el.value, id = el.getAttribute('data-id');
  if (k === 'q') { st.q = v; const pos = el.selectionStart; paint(); const n = document.querySelector('#ob-host [data-obf="q"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } return; }
  if (k === 'fs' || k === 'fst') { st[k] = v; paint(); return; }
  if (k === 'buddy') { const ob = P_(id); if (!ob || !canEdit(ob)) return; X(ob).buddy = +v || 0; logX(ob, 'Parrain ou marraine : ' + (+v ? nm(C(+v)) : 'à désigner')); save(); toast('Parrain ou marraine mis à jour.'); rerender(); return; }
  if (k === 'due') { const [pid, tid] = id.split(':'), ob = P_(pid), t = ob && ob.tasks.find(z => z.id == tid); if (!t || !canEdit(ob) || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return; logX(ob, 'Échéance modifiée : ' + t.label + ' → ' + fr(v)); t.due = v; save(); rerender(); return; }
  if (k === 'sv') { if (!st.surv) st.surv = { scores: {}, reco: '', verb: {} }; st.surv.verb[id] = v; return; }
  const t = DB().onbTpl.find(z => z.id === st.tpl);
  if (t) { if (k === 'tn') t.nom = v; if (k === 'tc') t.cible = v; if (k === 'ttl') t.tasks[+id].label = v; if (k === 'ttr') t.tasks[+id].resp = v; if (k === 'tto') { t.tasks[+id].off = /^E/.test(v) ? v : +v; paint(); } return; }
  if (st.modal) { if (k === 'mcid') { st.modal.cid = +v || ''; const c = C(+v); st.modal.start = c ? c.date_embauche || '' : ''; const cl = norm(c && c.niveau_classification); st.modal.tpl = c ? (c.type_contrat === 'Stage' ? 't4' : c.type_contrat === 'Alternance' ? 't3' : /cadre|executive/.test(cl) ? 't2' : 't1') : 't1'; paint(); } if (k === 'mstart') st.modal.start = v; if (k === 'mtpl') st.modal.tpl = v; if (k === 'mbud') st.modal.bud = +v; }
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-ob]'); if (!t || !t.closest('#ob-host, #ob-modal')) return;
  if (t.classList.contains('ob-ovl') && e.target !== t) return;
  if (t.disabled) return; e.preventDefault(); window.__obT = t;
  try { act(t.getAttribute('data-ob'), t.getAttribute('data-id') || '', t); } catch (err) { console.error('[ONB]', err); toast('Une erreur est survenue.', 'n'); }
});
document.addEventListener('change', e => { const t = e.target.closest('[data-obf]'); if (t && t.closest('#ob-host, #ob-modal') && (t.tagName === 'SELECT' || t.type === 'date' || t.type === 'checkbox')) field(t); });
document.addEventListener('input', e => { const t = e.target.closest('[data-obf]'); if (t && t.closest('#ob-host, #ob-modal') && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['date', 'checkbox'].includes(t.type)))) field(t); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && st.modal) { st.modal = null; paint(); } });

/* ---------------- greffe et rendu ---------------- */
function paint() {
  const h = document.getElementById('ob-host'); if (!h) return;
  try { h.innerHTML = view(); } catch (err) { console.error('[ONB]', err); h.innerHTML = `<div class="ob"><section class="ob-card"><p class="ob-empty">Impossible d’afficher l’onboarding : ${esc(err.message)}</p></section></div>`; }
  let m = document.getElementById('ob-modal'); if (!m) { m = document.createElement('div'); m.id = 'ob-modal'; document.body.appendChild(m); }
  m.innerHTML = modalH();
}
let lastUid = null;
function onRender() {
  try {
    if (!E() || !S() || !S().user) { const m = document.getElementById('ob-modal'); if (m) m.innerHTML = ''; return; }
    if (S().uid !== lastUid) { lastUid = S().uid; st.plan = null; st.tab = 'dash'; st.modal = null; st.surv = null; st.tpl = null; }
    if (S().view !== 'onb') { const m = document.getElementById('ob-modal'); if (m) m.innerHTML = ''; return; }
    ensureCss();
    const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
    if (!document.getElementById('ob-host') || !main.contains(document.getElementById('ob-host'))) main.innerHTML = '<div id="ob-host"></div>';
    paint();
  } catch (err) { console.error('[ONB]', err); }
}
window.addEventListener('eun:render', onRender);
if (window.__EUN) setTimeout(onRender, 0);
window.__ONB_API = { deck, deckShow, ensure, trial, plans };

/* ---------------- styles ---------------- */
function ensureCss() {
  if (document.getElementById('ob-css')) return;
  const s = document.createElement('style'); s.id = 'ob-css'; s.textContent = `
#ob-host .ob,#ob-modal{--ob-acc:#1F63C6;--ob-ink:#102A43;--ob-mut:#52667F;--ob-line:#D8E3F0;--ob-bg:#F3F7FC;color:var(--ob-ink);font-family:inherit}
#ob-host .ob{display:flex;flex-direction:column;gap:16px;padding-bottom:30px}
#ob-host .ob *{box-sizing:border-box}
#ob-host .ob-h1,#ob-host h2{margin:0;color:var(--ob-ink)}
#ob-host .ob-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
#ob-host .ob-head .ob-h1{font-size:24px;font-weight:800}#ob-host .ob-head p{margin:4px 0 0;color:var(--ob-mut);font-size:14px;max-width:720px}
#ob-host .ob-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:flex-end}
#ob-host .ob-btn,#ob-modal .ob-btn{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border-radius:9px;border:1px solid var(--ob-acc);background:var(--ob-acc);color:#fff;font:600 13.5px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}
#ob-host .ob-btn:hover{filter:brightness(1.07)}#ob-host .ob-btn[disabled],#ob-modal .ob-btn[disabled]{opacity:.45;cursor:not-allowed}
#ob-host .ob-btn.ghost,#ob-modal .ob-btn.ghost{background:#fff;color:var(--ob-acc);border-color:var(--ob-line)}#ob-host .ob-btn.ghost:hover{border-color:var(--ob-acc);background:#F2F7FF}
#ob-host .ob-btn.sm{min-height:30px;padding:0 10px;font-size:12.5px}
#ob-host .ob-btn.link{border:0;background:none;color:var(--ob-acc);padding:0;min-height:0}
#ob-host .ob-btn.light{background:#fff;color:#0F2A4C;border-color:#fff}
#ob-host .ob-btn.danger{color:#B42318}
#ob-host .ob-tabs{display:flex;gap:4px;border-bottom:1px solid var(--ob-line);overflow-x:auto}
#ob-host .ob-tabs button{display:inline-flex;align-items:center;gap:7px;height:42px;padding:0 14px;border:0;background:none;color:var(--ob-mut);font:600 14px inherit;font-family:inherit;cursor:pointer;position:relative;white-space:nowrap}
#ob-host .ob-tabs button.on{color:var(--ob-acc)}#ob-host .ob-tabs button.on::after{content:"";position:absolute;left:10px;right:10px;bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:var(--ob-acc)}
#ob-host .ob-cnt{font-size:11.5px;background:#EAF1FB;color:var(--ob-acc);border-radius:9px;padding:1px 7px}
#ob-host .ob-card{background:#fff;border:1px solid var(--ob-line);border-radius:14px;padding:18px 20px;box-shadow:0 1px 2px rgba(16,42,67,.04)}
#ob-host .ob-card h2{font-size:16px;font-weight:700;margin-bottom:12px}
#ob-host .ob-mut{color:var(--ob-mut);font-size:13px}
#ob-host .ob-empty{color:var(--ob-mut);font-size:14px;margin:4px 0}
#ob-host .ob-sp{flex:1}
#ob-host .ob-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
#ob-host .ob-kpi{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;background:#fff;border:1px solid var(--ob-line);border-radius:14px;padding:14px 16px;font-family:inherit;cursor:default;border-top:3px solid var(--ob-acc)}
#ob-host .ob-kpi[data-ob]{cursor:pointer}#ob-host .ob-kpi[data-ob]:hover{box-shadow:0 4px 14px rgba(16,42,67,.08)}
#ob-host .ob-kpi b{font-size:26px;line-height:1.1;color:var(--ob-ink)}#ob-host .ob-kpi span{font-size:13px;font-weight:600;color:var(--ob-ink)}#ob-host .ob-kpi small{font-size:12px;color:var(--ob-mut)}
#ob-host .ob-kpi.n{border-top-color:#C2410C}#ob-host .ob-kpi.n b{color:#B42318}#ob-host .ob-kpi.w{border-top-color:#D97706}#ob-host .ob-kpi.o{border-top-color:#15803D}#ob-host .ob-kpi.i{border-top-color:#0E7490}
#ob-host .ob-grid2{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:16px}
#ob-host .ob-grid2.in{gap:22px}
#ob-host .ob-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
#ob-host .ob-b{display:inline-flex;align-items:center;font-size:12px;font-weight:700;border-radius:7px;padding:2px 8px;white-space:nowrap;background:#EEF2F6;color:#475569}
#ob-host .ob-b.o{background:#E7F6EC;color:#15803D}#ob-host .ob-b.w{background:#FEF3E2;color:#B45309}#ob-host .ob-b.n{background:#FDECEC;color:#B42318}#ob-host .ob-b.i{background:#E6F1FB;color:#1F63C6}
#ob-host .ob-av{border-radius:50%;object-fit:cover;flex:none;background:#E6EEF8}
#ob-host .ob-avi{display:inline-grid;place-items:center;color:#1F63C6;font-weight:700}
#ob-host .ob-bar{display:inline-block;width:110px;height:7px;border-radius:4px;background:#E6ECF4;overflow:hidden;vertical-align:middle}#ob-host .ob-bar i{display:block;height:100%;border-radius:4px}
#ob-host .ob-ring{flex:none}
#ob-host .ob-steps{display:flex;align-items:center;gap:0}
#ob-host .ob-st{display:flex;align-items:center;gap:8px;flex:1;min-width:0;position:relative;font-size:12px;color:var(--ob-mut)}
#ob-host .ob-st+.ob-st::before{content:"";flex:0 0 14px;height:2px;background:var(--ob-line);margin-right:2px}
#ob-host .ob-st i{width:20px;height:20px;border-radius:50%;flex:none;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:11px;border:2px solid var(--ob-line);background:#fff}
#ob-host .ob-st span{display:flex;flex-direction:column;min-width:0}#ob-host .ob-st b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ob-host .ob-st.dn{color:var(--ob-ink)}#ob-host .ob-st.dn i{background:var(--ob-acc);border-color:var(--ob-acc);color:#fff}#ob-host .ob-st.dn+.ob-st::before{background:var(--ob-acc)}
#ob-host .ob-st.cu{color:var(--ob-acc)}#ob-host .ob-st.cu i{border-color:var(--ob-acc);color:var(--ob-acc);box-shadow:0 0 0 3px rgba(31,99,198,.15)}#ob-host .ob-st.cu b{font-weight:800}
#ob-host .ob-steps.big .ob-st{font-size:13.5px}#ob-host .ob-steps.big .ob-st i{width:30px;height:30px;font-size:13px}#ob-host .ob-steps.big small{font-size:11.5px;color:var(--ob-mut);font-weight:400}#ob-host .ob-steps.big .ob-st+.ob-st::before{flex-basis:28px}
#ob-host .ob-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px}
#ob-host .ob-pc{display:flex;flex-direction:column;gap:12px;text-align:left;background:#fff;border:1px solid var(--ob-line);border-radius:14px;padding:16px;cursor:pointer;font-family:inherit;color:inherit;transition:box-shadow .15s,border-color .15s}
#ob-host .ob-pc:hover{border-color:#9DBCE6;box-shadow:0 6px 20px rgba(16,42,67,.08)}
#ob-host .ob-pch{display:flex;align-items:center;gap:12px}#ob-host .ob-pch>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}#ob-host .ob-pch b{font-size:15px}#ob-host .ob-pch span{font-size:13px;color:var(--ob-ink)}#ob-host .ob-pch small{font-size:12px;color:var(--ob-mut)}
#ob-host .ob-pcm,#ob-host .ob-pcf{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12.5px;color:var(--ob-mut)}
#ob-host .ob-pcm span,#ob-host .ob-pcf span{display:inline-flex;align-items:center;gap:5px}
#ob-host .ob-pcal{display:flex;gap:6px;flex-wrap:wrap}
#ob-host .ob-filters{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
#ob-host .ob-filters select,#ob-host .ob-srch{height:38px;border:1px solid var(--ob-line);border-radius:9px;background:#fff;padding:0 10px;font:inherit;font-size:13.5px;color:var(--ob-ink)}
#ob-host .ob-srch{display:inline-flex;align-items:center;gap:8px;min-width:280px;color:var(--ob-mut)}#ob-host .ob-srch input{border:0!important;outline:0;flex:1;font:inherit;font-size:13.5px;background:transparent!important;padding:0!important;box-shadow:none!important}
#ob-host .ob-chips{display:flex;gap:6px;flex-wrap:wrap}#ob-host .ob-chips button{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:16px;border:1px solid var(--ob-line);background:#fff;font:600 12.5px inherit;font-family:inherit;color:var(--ob-ink);cursor:pointer}
#ob-host .ob-chips button i{width:8px;height:8px;border-radius:50%}#ob-host .ob-chips button em{font-style:normal;color:var(--ob-mut);font-weight:500}
#ob-host .ob-chips button.on{border-color:var(--ob-acc);background:#EEF4FD;color:var(--ob-acc)}
#ob-host .ob-back{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;border:0;background:none;color:var(--ob-acc);font:600 13.5px inherit;font-family:inherit;cursor:pointer;padding:0}
#ob-host .ob-hero{display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;background:linear-gradient(135deg,#0F2A4C,#1F4E8C);color:#fff;border-radius:16px;padding:22px 26px}
#ob-host .ob-hl{display:flex;align-items:center;gap:18px}#ob-host .ob-hero .ob-h1{color:#fff;font-size:24px}#ob-host .ob-hero p{margin:3px 0 8px;color:#C7D5EA}
#ob-host .ob-hm{display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:13px;color:#DCE6F5}#ob-host .ob-hm span{display:inline-flex;align-items:center;gap:5px}
#ob-host .ob-hero .ob-av{box-shadow:0 0 0 3px rgba(255,255,255,.25)}
#ob-host .ob-hr{display:flex;align-items:center;gap:18px;background:rgba(255,255,255,.08);border-radius:14px;padding:10px 16px}
#ob-host .ob-hero .ob-ring circle:first-child{stroke:rgba(255,255,255,.18)}#ob-host .ob-hero .ob-ring text{fill:#fff}
#ob-host .ob-hk{display:grid;grid-template-columns:repeat(2,auto);gap:6px 18px;font-size:12.5px;color:#C7D5EA}#ob-host .ob-hk b{color:#fff;font-size:16px;margin-right:4px}#ob-host .ob-hk .n b{color:#FCA5A5}
#ob-host .ob-people{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
#ob-host .ob-pp{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid var(--ob-line);border-radius:12px;padding:12px 14px}
#ob-host .ob-pp>div{flex:1;min-width:0;display:flex;flex-direction:column}#ob-host .ob-pp small{font-size:11.5px;color:var(--ob-mut);text-transform:uppercase;letter-spacing:.04em;font-weight:700}#ob-host .ob-pp b{font-size:14px}#ob-host .ob-pp span{font-size:12.5px;color:var(--ob-mut)}
#ob-host .ob-pp select{margin-top:3px;height:32px;border:1px solid var(--ob-line);border-radius:8px;font:inherit;font-size:13px;max-width:100%}
#ob-host .ob-ic{display:inline-grid;place-items:center;width:32px;height:32px;border-radius:8px;border:0;background:transparent;color:var(--ob-mut);cursor:pointer;flex:none;text-decoration:none}#ob-host .ob-ic:hover{background:#EEF4FD;color:var(--ob-acc)}
#ob-host .ob-ph{padding:14px 18px}
#ob-host .ob-phh{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}#ob-host .ob-phh h2{margin:0}#ob-host .ob-phh>span:not(.ob-sp):not(.ob-bar):not(.ob-b){font-size:12.5px;color:var(--ob-mut)}
#ob-host .ob-task{display:flex;align-items:center;gap:12px;padding:9px 4px;border-top:1px solid #EEF2F7}
#ob-host .ob-task:first-of-type{border-top:0}
#ob-host .ob-chk{width:22px;height:22px;flex:none;border-radius:6px;border:2px solid #9FB3C8;background:#fff;color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}
#ob-host .ob-chk:hover:not([disabled]){border-color:var(--ob-acc)}#ob-host .ob-chk[disabled]{opacity:.4;cursor:not-allowed}
#ob-host .ob-task.done .ob-chk{background:#15803D;border-color:#15803D}#ob-host .ob-task.done .ob-tl b{color:var(--ob-mut);text-decoration:line-through}
#ob-host .ob-task.late .ob-tl small{color:#B42318;font-weight:600}
#ob-host .ob-tl{flex:1;min-width:0;display:flex;flex-direction:column}#ob-host .ob-tl b{font-size:14px;font-weight:600}#ob-host .ob-tl small{font-size:12px;color:var(--ob-mut)}
#ob-host .ob-resp{font-size:12px;font-weight:700;color:var(--rc);background:color-mix(in srgb,var(--rc) 12%,#fff);border-radius:6px;padding:2px 8px;white-space:nowrap}
#ob-host .ob-date{height:32px;border:1px solid var(--ob-line);border-radius:8px;padding:0 8px;font:inherit;font-size:12.5px;color:var(--ob-ink);width:140px}
#ob-host .ob-due{font-size:12.5px;color:var(--ob-mut);width:110px;text-align:right}
#ob-host .ob-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}
#ob-host .ob-form label,#ob-modal .ob-form label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600;color:var(--ob-ink)}
#ob-host .ob-form label.wide,#ob-modal .ob-form label.wide{grid-column:1/-1}
#ob-host .ob-form input,#ob-host .ob-form select,#ob-host .ob-form textarea,#ob-modal .ob-form input,#ob-modal .ob-form select{height:38px;border:1px solid var(--ob-line);border-radius:9px;padding:0 10px;font:inherit;font-size:13.5px;color:var(--ob-ink);background:#fff;font-weight:400}
#ob-host .ob-form textarea{height:auto;min-height:80px;padding:9px 10px}
#ob-host .ob-add{grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr) auto;align-items:end}
#ob-host .ob-doc{display:flex;align-items:center;gap:12px;padding:10px 2px;border-top:1px solid #EEF2F7;color:var(--ob-mut)}#ob-host .ob-doc>div{flex:1;min-width:0;display:flex;flex-direction:column}#ob-host .ob-doc b{font-size:14px;color:var(--ob-ink);font-weight:600}#ob-host .ob-doc small{font-size:12px}
#ob-host .ob-t{width:100%;border-collapse:collapse;font-size:13.5px}#ob-host .ob-t th{text-align:left;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--ob-mut);font-weight:700;padding:8px;border-bottom:1px solid var(--ob-line)}#ob-host .ob-t td{padding:8px;border-bottom:1px solid #EEF2F7;vertical-align:middle}
#ob-host .ob-t.ed input,#ob-host .ob-t.ed select{width:100%;height:34px;border:1px solid var(--ob-line);border-radius:8px;padding:0 8px;font:inherit;font-size:13px}
#ob-host .ob-who{display:flex;align-items:center;gap:10px}#ob-host .ob-who>span{display:flex;flex-direction:column}#ob-host .ob-who small{font-size:12px;color:var(--ob-mut)}
#ob-host .ob-hb{display:flex;flex-direction:column;gap:10px}
#ob-host .ob-hbr{display:grid;grid-template-columns:minmax(120px,40%) 1fr auto;gap:10px;align-items:center;font-size:13px}
#ob-host .ob-hbr>span:first-child{display:inline-flex;align-items:center;gap:7px}#ob-host .ob-hbr>span:first-child i{width:9px;height:9px;border-radius:3px}
#ob-host .ob-hbt{position:relative;height:10px;background:#EEF2F7;border-radius:5px;overflow:hidden}#ob-host .ob-hbt u{position:absolute;left:0;top:0;bottom:0;border-radius:5px}
#ob-host .ob-hbr b{font-size:13px;white-space:nowrap}#ob-host .ob-hbr b em{font-style:normal;font-weight:600;color:#B42318;font-size:12px}
#ob-host .ob-gantt{display:flex;flex-direction:column;gap:2px}
#ob-host .ob-gh{position:relative;height:22px;margin-left:210px;margin-right:110px;border-bottom:1px solid var(--ob-line);font-size:11.5px;color:var(--ob-mut);text-transform:capitalize}
#ob-host .ob-gh span{position:absolute;top:2px;transform:translateX(2px)}#ob-host .ob-gh em{position:absolute;top:-2px;transform:translateX(-50%);font-style:normal;font-weight:700;color:#B42318;font-size:11px;background:#fff;padding:0 4px}
#ob-host .ob-gr{display:grid;grid-template-columns:210px 1fr 110px;align-items:center;border:0;background:none;padding:6px 0;cursor:pointer;font-family:inherit;color:inherit;text-align:left;border-bottom:1px solid #F1F4F8}
#ob-host .ob-gr:hover{background:#F7FAFE}
#ob-host .ob-gn{display:flex;align-items:center;gap:8px;min-width:0}#ob-host .ob-gn>span{display:flex;flex-direction:column;min-width:0}#ob-host .ob-gn b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ob-host .ob-gn small{font-size:11.5px;color:var(--ob-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ob-host .ob-gt{position:relative;height:26px}
#ob-host .ob-gl{position:absolute;top:-6px;bottom:-6px;width:2px;background:#F2B8B8}
#ob-host .ob-gb{position:absolute;top:8px;height:10px;border-radius:5px;background:#DCE7F6;overflow:hidden}#ob-host .ob-gb u{display:block;height:100%;background:#1F63C6;border-radius:5px}
#ob-host .ob-gd,#ob-host .ob-ge{position:absolute;top:5px;width:16px;height:16px;margin-left:-8px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #9FB3C8}
#ob-host .ob-gd{background:#1F63C6}#ob-host .ob-ge{background:#D97706;border-radius:3px;transform:rotate(45deg)}
#ob-host .ob-gs{font-size:12.5px;text-align:right;color:var(--ob-mut)}#ob-host .ob-gs b.n{color:#B42318}
#ob-host .ob-leg{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--ob-mut);margin-top:8px}#ob-host .ob-leg i{display:inline-block;width:10px;height:10px;margin-right:5px;vertical-align:-1px;border-radius:50%}#ob-host .ob-leg i.d{background:#1F63C6}#ob-host .ob-leg i.e{background:#D97706;border-radius:2px;transform:rotate(45deg)}#ob-host .ob-leg i.b{background:#DCE7F6;border-radius:3px;width:22px}
#ob-host .ob-tr{margin:6px 0 16px}#ob-host .ob-trb{position:relative;height:12px;background:#EEF2F7;border-radius:6px}#ob-host .ob-trb i{display:block;height:100%;background:linear-gradient(90deg,#1F63C6,#0E7490);border-radius:6px}#ob-host .ob-trb em{position:absolute;top:16px;transform:translateX(-50%);font-style:normal;font-size:11.5px;font-weight:700;color:#B42318}
#ob-host .ob-trl{display:flex;justify-content:space-between;margin-top:22px;font-size:13.5px;font-weight:700}#ob-host .ob-trl span{display:flex;flex-direction:column}#ob-host .ob-trl span:last-child{text-align:right}#ob-host .ob-trl small{font-size:12px;color:var(--ob-mut);font-weight:400}
#ob-host .ob-tri{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;background:#F7FAFE;border:1px solid #E3ECF7;border-radius:12px;padding:12px 14px}#ob-host .ob-tri div{display:flex;flex-direction:column}#ob-host .ob-tri small{font-size:11.5px;color:var(--ob-mut);text-transform:uppercase;letter-spacing:.04em;font-weight:700}#ob-host .ob-tri b{font-size:14.5px}
#ob-host .ob-note{font-size:12.5px;color:var(--ob-mut);background:#F7FAFE;border-left:3px solid #9DBCE6;padding:8px 12px;border-radius:0 8px 8px 0;margin:12px 0 0;line-height:1.5}
#ob-host .ob-note.warn{border-left-color:#D97706;background:#FEF7EC;color:#7A4A0A}
#ob-host .ob-seg{display:inline-flex;border:1px solid var(--ob-line);border-radius:10px;overflow:hidden;align-self:flex-start}#ob-host .ob-seg button{border:0;background:#fff;padding:9px 18px;font:600 13.5px inherit;font-family:inherit;cursor:pointer;color:var(--ob-ink)}#ob-host .ob-seg button+button{border-left:1px solid var(--ob-line)}
#ob-host .ob-seg button.on.conf{background:#E7F6EC;color:#15803D}#ob-host .ob-seg button.on.ren{background:#E6F1FB;color:#1F63C6}#ob-host .ob-seg button.on.rup{background:#FDECEC;color:#B42318}
#ob-host .ob-chk2{flex-direction:row!important;align-items:flex-start;gap:8px!important;font-weight:400!important;grid-column:1/-1}#ob-host .ob-chk2 input{height:auto!important;margin-top:3px}
#ob-host .ob-dec{border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:4px;margin-bottom:10px}#ob-host .ob-dec span{font-size:12.5px;color:var(--ob-mut)}#ob-host .ob-dec p{margin:6px 0 0;font-size:13.5px}
#ob-host .ob-dec.conf{background:#E7F6EC}#ob-host .ob-dec.conf b{color:#15803D}#ob-host .ob-dec.rup{background:#FDECEC}#ob-host .ob-dec.rup b{color:#B42318}
#ob-host .ob-q{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:10px 0;border-top:1px solid #EEF2F7;font-size:14px;flex-wrap:wrap}
#ob-host .ob-stars{display:flex;gap:2px}#ob-host .ob-stars button{border:0;background:none;color:#CBD5E1;cursor:pointer;padding:2px}#ob-host .ob-stars button.on{color:#F5A524}#ob-host .ob-stars button.on svg path{fill:#F5A524}
#ob-host .ob-nps{display:flex;gap:4px;flex-wrap:wrap}#ob-host .ob-nps button{width:32px;height:32px;border-radius:8px;border:1px solid var(--ob-line);background:#fff;font:600 13px inherit;font-family:inherit;cursor:pointer}#ob-host .ob-nps button.on{background:var(--ob-acc);border-color:var(--ob-acc);color:#fff}
#ob-host .ob-verb{background:#F7FAFE;border-radius:10px;padding:10px 12px;margin-bottom:8px}#ob-host .ob-verb small{font-size:11.5px;font-weight:700;color:var(--ob-mut);text-transform:uppercase;letter-spacing:.04em}#ob-host .ob-verb p{margin:4px 0 0;font-size:13.5px;line-height:1.5}
#ob-host .ob-log{list-style:none;margin:0;padding:0}#ob-host .ob-log li{display:flex;flex-direction:column;padding:8px 0 8px 14px;border-left:2px solid var(--ob-line);margin-left:4px}#ob-host .ob-log b{font-size:13.5px;font-weight:600}#ob-host .ob-log small{font-size:12px;color:var(--ob-mut)}
#ob-host .ob-wel{display:flex;justify-content:space-between;align-items:center;gap:20px;background:linear-gradient(135deg,#0F2A4C,#1F63C6);color:#fff;border-radius:18px;padding:26px 30px}#ob-host .ob-wel small{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#FFC72C}#ob-host .ob-wel .ob-h1{color:#fff;font-size:28px;margin:4px 0 6px}#ob-host .ob-wel p{margin:0 0 14px;color:#DCE6F5;max-width:620px;font-size:14.5px}
#ob-host .ob-wel .ob-ring circle:first-child{stroke:rgba(255,255,255,.2)}#ob-host .ob-wel .ob-ring text{fill:#fff}
#ob-host .ob-tml{list-style:none;margin:0;padding:0}#ob-host .ob-tml li{display:grid;grid-template-columns:96px 1fr;gap:2px 10px;padding:8px 0;border-top:1px solid #EEF2F7}#ob-host .ob-tml li span{grid-row:span 2;font-size:12.5px;font-weight:700;color:var(--ob-acc)}#ob-host .ob-tml b{font-size:13.5px}#ob-host .ob-tml small{font-size:12px;color:var(--ob-mut)}
#ob-host .ob-cta{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}#ob-host .ob-cta h2{margin-bottom:2px}#ob-host .ob-cta p{margin:0}
#ob-host .ob-tc .ob-tci{width:46px;height:46px;border-radius:12px;background:#EEF4FD;color:var(--ob-acc);display:grid;place-items:center;flex:none}
#ob-host .ob-tcp{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}#ob-host .ob-tcp span{display:flex;flex-direction:column;align-items:center;background:#F7FAFE;border-radius:8px;padding:6px 2px;font-size:10.5px;color:var(--ob-mut);text-align:center}#ob-host .ob-tcp b{font-size:16px;color:var(--ob-ink)}
#ob-host .ob-new{align-items:center;justify-content:center;border-style:dashed;color:var(--ob-acc);min-height:180px}#ob-host .ob-new span{font-size:12.5px;color:var(--ob-mut)}
#ob-modal .ob-ovl{position:fixed;inset:0;z-index:1000;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}
#ob-modal .ob-mod{background:#fff;border-radius:16px;width:min(620px,100%);max-height:92vh;overflow:auto;padding:22px 24px;box-shadow:0 24px 60px rgba(15,23,42,.3);display:flex;flex-direction:column;gap:14px}
#ob-modal h2{margin:0;font-size:19px;color:var(--ob-ink)}#ob-modal .ob-form{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px}#ob-modal .ob-mut{font-size:13px;color:var(--ob-mut);margin:0}#ob-modal .ob-err{color:#B42318;font-size:13px;min-height:4px}#ob-modal .ob-acts{display:flex;justify-content:flex-end;gap:8px}
@media (max-width:1200px){#ob-host .ob-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}#ob-host .ob-grid2,#ob-host .ob-grid3{grid-template-columns:1fr}}
@media (max-width:760px){#ob-host .ob-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}#ob-host .ob-people,#ob-host .ob-tri,#ob-host .ob-form,#ob-host .ob-add{grid-template-columns:1fr}#ob-host .ob-steps:not(.big) .ob-st b{display:none}#ob-host .ob-steps.big{flex-direction:column;align-items:stretch;gap:8px}#ob-host .ob-steps.big .ob-st+.ob-st::before{display:none}#ob-host .ob-gr{grid-template-columns:130px 1fr 70px}#ob-host .ob-gh{margin-left:130px;margin-right:70px}#ob-host .ob-wel{flex-direction:column;align-items:flex-start}#ob-host .ob-date{width:120px}}
`; document.head.appendChild(s);
}
})();
