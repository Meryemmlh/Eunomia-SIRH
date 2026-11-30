/* =====================================================================
   Eunomia HR · Performance : compléments
   Ajoute à l'écran « Performance » quatre onglets, à côté de ceux de
   l'application : Calibration, Feedback 360 et reconnaissances,
   Entretiens professionnels (article L. 6315-1), Plans de développement.
   Réutilise les entretiens (DB.ent), campagnes (DB.camp), potentiels
   (DB.pot) et formations ; greffe par « eun:render », sans rien modifier.
   ===================================================================== */
(function () {
'use strict';
if (window.__PFX_LOADED) return; window.__PFX_LOADED = true;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const C = id => DB().collabs.find(c => c.id == id);
const me = () => S().user, role = () => (S().user ? S().user.profil_acces : ''), isRH = () => role() === 'RH_ADMIN', isMgr = () => role() === 'MANAGER';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = c => c ? (c.prenom || '') + ' ' + (c.nom || '') : '—';
const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const D = s => new Date(s + 'T12:00:00'), TODAY = () => iso(new Date());
const addD = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const addY = (s, n) => { const d = D(s); d.setFullYear(d.getFullYear() + n); return iso(d); };
const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const fr = s => s ? D(s).toLocaleDateString('fr-FR') : '—';
const nowS = () => new Date().toISOString(), frT = s => s ? new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: nowS(), by: nm(me()), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };
const isA = c => c && c.statut !== 'Sorti' && c.statut !== 'Inactif';
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const SVC = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Comptabilité et finance', COM: 'Commercial', MKT: 'Marketing', LOG: 'Logistique', PROD: 'Production', JUR: 'Juridique', ACH: 'Achats', DG: 'Direction générale', VENTES: 'Ventes' };
const svcN = k => SVC[k] || k || '—';
const ini = c => c ? ((c.prenom || ' ')[0] + (c.nom || ' ')[0]).toUpperCase() : '?';
const av = (c, s = 30) => c && c.photo ? `<img class="pf-av" src="${esc(c.photo)}" alt="" style="width:${s}px;height:${s}px">` : `<span class="pf-av pf-avi" style="width:${s}px;height:${s}px;font-size:${Math.round(s * .38)}px">${esc(ini(c))}</span>`;
const svg = (d, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const badge = (t, k) => `<span class="pf-b ${k || 'g'}">${esc(t)}</span>`;
const B = (l, a, id = '', cls = '', x = '') => `<button type="button" class="pf-btn ${cls}" data-pf="${a}"${id !== '' ? ` data-id="${esc(id)}"` : ''} ${x}>${l}</button>`;
const GLOB = ['Insuffisant', 'À améliorer', 'Atteint', 'Dépasse les attentes', 'Exceptionnel'];
const GC = ['#B42318', '#D97706', '#64748B', '#1F63C6', '#15803D'];
const gi = g => GLOB.indexOf(g);
const pop = () => { const u = me(); return DB().collabs.filter(c => isA(c) && (isRH() || (isMgr() && (c.id_manager == u.id || c.id == u.id)) || c.id == u.id)); };
const K = (v, l, s, k) => `<div class="pf-kpi ${k || ''}"><b>${v}</b><span>${esc(l)}</span>${s ? `<small>${esc(s)}</small>` : ''}</div>`;
const hb = (rows, o = {}) => { const mx = o.max || Math.max(1, ...rows.map(r => r[1])); return `<div class="pf-hb">${rows.map(([l, v, c, t]) => `<div class="pf-hbr"><span>${l}</span><span class="pf-hbt"><u style="width:${v / mx * 100}%;background:${c || '#1F63C6'}"></u></span><b>${t ?? v}</b></div>`).join('')}</div>`; };

/* ---------------- données ---------------- */
const VALUES = [['eng', 'Engagement', '#1F63C6'], ['coop', 'Coopération', '#0E7490'], ['exc', 'Exigence', '#7C3AED'], ['aud', 'Audace', '#B45309'], ['bien', 'Bienveillance', '#047857']];
const FB_Q = [['collab', 'Coopération et travail en équipe'], ['comm', 'Clarté de la communication'], ['fiab', 'Fiabilité et respect des engagements'], ['init', 'Prise d’initiative'], ['exp', 'Expertise métier']];
const REL = ['Pair', 'Manager', 'Collaborateur de son équipe', 'Client interne'];
const PDI_T = ['Formation', 'Mentorat', 'Mission ou projet', 'Mobilité', 'Coaching', 'Autoformation'];
const PDI_S = [['prev', 'Prévue', 'g'], ['cours', 'En cours', 'w'], ['ok', 'Réalisée', 'o'], ['ab', 'Abandonnée', 'n']];
const EP_T = ['Entretien professionnel (tous les 2 ans)', 'État des lieux récapitulatif (6 ans)', 'Entretien au retour d’absence'];
const TARGET = [5, 15, 50, 25, 5];
function ensure() {
  const d = DB(); if (!d) return;
  if (!d.calib || typeof d.calib !== 'object') d.calib = { sessions: [], adj: {}, target: TARGET.slice() };
  if (!Array.isArray(d.fb)) d.fb = []; if (!Array.isArray(d.kudos)) d.kudos = [];
  if (!d.epro || typeof d.epro !== 'object') d.epro = {};
  if (!Array.isArray(d.pdi)) d.pdi = [];
  if (!d.pfxV) {
    d.pfxV = 1; const T0 = TODAY(), A = d.collabs.filter(isA);
    // entretiens professionnels : historique fictif déterministe
    A.forEach((c, i) => { if (!c.date_embauche) return; const yrs = diff(c.date_embauche, T0) / 365.25; const L = []; const k = (c.id * 7) % 10;
      for (let y = 2; y <= yrs; y += 2) { if (k === 0 && y > yrs - 2.5) continue; if (k === 1 && y === 4) continue; const dt = addD(addY(c.date_embauche, y), -((c.id * 13) % 40)); if (dt > T0) continue; L.push({ id: uid('p'), date: dt, type: y % 6 === 0 ? EP_T[1] : EP_T[0], by: c.id_manager || 0, formation: (c.id + y) % 3 !== 0, certif: (c.id + y) % 5 === 0, prog: (c.id + y) % 4 === 0, souhaits: '', actions: '' }); }
      if (L.length) d.epro[c.id] = L; });
    // feedbacks 360 et reconnaissances
    const pairs = A.filter(c => c.id_manager).slice(0, 18);
    pairs.forEach((c, i) => { const peers = A.filter(y => y.id !== c.id && y.code_service === c.code_service).slice(0, 4); peers.forEach((p, j) => { const done = (i + j) % 4 !== 3; d.fb.push({ id: uid('f'), about: c.id, from: p.id, by: c.id, rel: p.id == c.id_manager ? 'Manager' : 'Pair', at: addD(T0, -20 - j) + 'T09:00:00.000Z', due: addD(T0, -5 + j * 4), statut: done ? 'Rendu' : 'Demandé', rep: done ? { at: addD(T0, -12 + j) + 'T10:00:00.000Z', sc: { collab: 3 + ((c.id + j) % 3), comm: 2 + ((c.id + 2 * j) % 4), fiab: 3 + ((c.id + j * 3) % 3), init: 2 + ((c.id * j) % 4), exp: 3 + ((c.id + j) % 3) }, forts: ['Très disponible pour aider l’équipe.', 'Analyse rigoureuse des dossiers.', 'Bonne connaissance des outils.', 'Toujours constructif en réunion.'][(c.id + j) % 4], axes: ['Partager plus tôt l’avancement des sujets.', 'Déléguer davantage.', 'Préparer les réunions avec un ordre du jour.', 'Formaliser les décisions par écrit.'][(c.id + j) % 4] } : null }); }); });
    for (let i = 0; i < 14; i++) { const a = A[(i * 5) % A.length], b = A[(i * 11 + 3) % A.length]; if (!a || !b || a.id === b.id) continue; const v = VALUES[i % VALUES.length]; d.kudos.push({ id: uid('k'), from: a.id, to: b.id, val: v[0], at: addD(T0, -i * 3) + 'T11:00:00.000Z', msg: ['Merci pour ton aide sur la clôture, un vrai travail d’équipe.', 'Bravo pour la présentation au comité, claire et convaincante.', 'Merci d’avoir pris en charge le dossier en urgence.', 'Belle initiative sur l’automatisation du reporting.', 'Merci pour ton accueil et ta patience avec les nouveaux arrivants.'][i % 5], likes: (i * 3) % 7 }); }
    // plans de développement
    const P = A.filter(c => c.id_manager).slice(0, 24);
    P.forEach((c, i) => { const n = 1 + (i % 3); for (let j = 0; j < n; j++) { const t = PDI_T[(i + j) % PDI_T.length], s = PDI_S[(i + j * 2) % 4][0]; d.pdi.push({ id: uid('d'), collabId: c.id, titre: [t === 'Formation' ? 'Formation : conduite de projet' : t === 'Mentorat' ? 'Mentorat avec un manager expérimenté' : t === 'Mission ou projet' ? 'Piloter un projet transverse' : t === 'Mobilité' ? 'Découverte d’un autre service (une semaine)' : t === 'Coaching' ? 'Coaching prise de parole' : 'Parcours e-learning Excel avancé'][0], type: t, comp: (() => { try { return (JSON.parse(c.competences_cles || '[]')[0]) || ''; } catch (e) { return Array.isArray(c.competences_cles) ? c.competences_cles[0] || '' : ''; } })(), echeance: addD(T0, 30 + (i * 17 + j * 40) % 240), statut: s === 'ab' && i % 2 ? 'prev' : s, prog: s === 'ok' ? 100 : s === 'cours' ? 20 + (i * 13) % 60 : 0, src: j === 0 ? 'Entretien annuel 2026' : 'Demande du collaborateur', by: c.id_manager, at: addD(T0, -40) + 'T09:00:00.000Z' }); } });
    save();
  }
  if (!Array.isArray(d.calib.sessions)) d.calib.sessions = []; if (!d.calib.adj) d.calib.adj = {}; if (!Array.isArray(d.calib.target)) d.calib.target = TARGET.slice();
}
const camp = () => { const L = DB().camp || []; return L.filter(c => !c.closed && (c.type || 'annuel') !== 'suivi').slice(-1)[0] || L.slice(-1)[0]; };
const calOf = e => DB().calib.adj[e.id];
const finalG = e => { const a = calOf(e); return a && a.apres ? a.apres : e.global; };

/* ---------------- état ---------------- */
const st = { tab: null, cs: '', cm: '', ep: '', eq: '', pq: '', ps: '', pt: '', fbv: 'mine', modal: null, open: null };
const TABS = () => [['calib', 'Calibration', isRH() || isMgr()], ['fb', 'Feedback 360', true], ['epro', 'Entretiens professionnels', true], ['pdi', 'Plans de développement', true]].filter(t => t[2]);

/* ---------------- Calibration ---------------- */
function calibV() {
  const cp = camp(); if (!cp) return '<p class="pf-empty">Aucune campagne d’entretiens.</p>';
  const P = new Set(pop().map(c => c.id)), L0 = DB().ent.filter(e => e.campId == cp.id && P.has(e.collabId) && e.global && gi(e.global) >= 0);
  const svcs = [...new Set(L0.map(e => (C(e.collabId) || {}).code_service))].filter(Boolean).sort(), mgrs = [...new Set(L0.map(e => e.evalId))].map(C).filter(Boolean);
  const L = L0.filter(e => (!st.cs || (C(e.collabId) || {}).code_service === st.cs) && (!st.cm || e.evalId == st.cm));
  const dist = a => GLOB.map((g, i) => a.filter(e => gi(finalG(e)) === i).length), dBefore = GLOB.map((g, i) => L.filter(e => gi(e.global) === i).length), dAfter = dist(L), tg = DB().calib.target, n = Math.max(1, L.length);
  const avg = a => a.length ? a.reduce((s, e) => s + gi(finalG(e)) + 1, 0) / a.length : 0, gAvg = avg(L0);
  const byM = mgrs.map(m => { const a = L0.filter(e => e.evalId == m.id); return { m, n: a.length, avg: avg(a), d: dist(a) }; }).filter(x => x.n).sort((a, b) => b.avg - a.avg);
  const adj = L.filter(e => calOf(e) && calOf(e).apres && calOf(e).apres !== e.global).length, notRated = DB().ent.filter(e => e.campId == cp.id && P.has(e.collabId) && !e.global).length;
  const ecart = GLOB.map((g, i) => Math.round(dAfter[i] / n * 100 - tg[i]));
  let h = `<div class="pf-intro"><div><b>${esc(cp.nom)}</b><span>La calibration harmonise les notes globales entre managers avant les décisions (augmentations, promotions, talents). Elle se fait en réunion RH et managers, à partir de faits ; la note de l’entretien signé n’est pas modifiée, la note calibrée est conservée à côté.</span></div>${isRH() ? B(svg('M5 12l4 4 10-10', 14) + ' Clôturer la session', 'calclose', '', 'ghost') : ''}</div>
  <div class="pf-kpis">${K(L0.length, 'Notes à calibrer', notRated + ' entretien(s) encore sans note')}${K(gAvg ? gAvg.toFixed(2).replace('.', ',') + ' / 5' : '—', 'Note moyenne', 'après calibration')}${K(adj, 'Notes ajustées', 'par rapport au manager', adj ? 'i' : '')}${K(Math.max(...ecart.map(Math.abs)) + ' pts', 'Plus grand écart à la cible', 'de répartition', Math.max(...ecart.map(Math.abs)) > 15 ? 'w' : 'o')}</div>
  <div class="pf-filters"><select data-pff="cs" aria-label="Service"><option value="">Tous les services</option>${svcs.map(s => `<option value="${esc(s)}"${st.cs === s ? ' selected' : ''}>${esc(svcN(s))}</option>`).join('')}</select><select data-pff="cm" aria-label="Manager évaluateur"><option value="">Tous les managers</option>${mgrs.map(m => `<option value="${m.id}"${st.cm == m.id ? ' selected' : ''}>${esc(nm(m))}</option>`).join('')}</select></div>
  <div class="pf-grid2"><section class="pf-card"><h3>Répartition des notes et cible</h3><div class="pf-dist">${GLOB.map((g, i) => { const b = dBefore[i] / n * 100, a = dAfter[i] / n * 100; return `<div class="pf-dc"><div class="pf-dbars"><span class="t" style="height:${tg[i] * 1.6}px" title="Cible ${tg[i]} %"></span><span class="b" style="height:${b * 1.6}px;background:${GC[i]}55" title="Avant : ${Math.round(b)} %"></span><span class="a" style="height:${a * 1.6}px;background:${GC[i]}" title="Après : ${Math.round(a)} %"></span></div><b>${Math.round(a)} %</b><small>${esc(g)}</small><em class="${Math.abs(ecart[i]) > 10 ? 'w' : ''}">${ecart[i] > 0 ? '+' : ''}${ecart[i]} pts</em></div>`; }).join('')}</div><div class="pf-leg"><span><i class="t"></i>Cible</span><span><i class="b"></i>Note du manager</span><span><i class="a"></i>Après calibration</span></div>
    ${isRH() ? `<details class="pf-det"><summary>Modifier la répartition cible</summary><div class="pf-tg">${GLOB.map((g, i) => `<label><span>${esc(g)}</span><input type="number" min="0" max="100" data-pff="tg" data-id="${i}" value="${tg[i]}"> %</label>`).join('')}</div><p class="pf-mut">Repère indicatif pour guider la discussion : ce n’est pas un quota imposé. Total : ${tg.reduce((s, x) => s + x, 0)} %.</p></details>` : ''}</section>
  <section class="pf-card"><h3>Exigence des managers</h3><p class="pf-mut" style="margin-top:-6px">Note moyenne attribuée par chaque manager, comparée à la moyenne de l’entreprise (${gAvg.toFixed(2).replace('.', ',')}).</p>${byM.length ? `<div class="pf-mgr">${byM.map(x => { const dv = x.avg - gAvg; return `<div class="pf-mr">${av(x.m, 28)}<span class="pf-mn"><b>${esc(nm(x.m))}</b><small>${x.n} entretien(s)</small></span><span class="pf-stack">${x.d.map((v, i) => v ? `<i style="flex:${v};background:${GC[i]}" title="${GLOB[i]} : ${v}"></i>` : '').join('')}</span><b>${x.avg.toFixed(2).replace('.', ',')}</b>${Math.abs(dv) >= .4 ? badge(dv > 0 ? 'indulgent' : 'exigeant', dv > 0 ? 'w' : 'i') : badge('aligné', 'o')}</div>`; }).join('')}</div>` : '<p class="pf-empty">Aucune note.</p>'}</section></div>
  <section class="pf-card"><h3>Revue des notes <span class="pf-mut">· ${L.length} collaborateur(s)</span></h3><div class="pf-tw"><table class="pf-t"><thead><tr><th>Collaborateur</th><th>Manager</th><th>Potentiel</th><th>Note du manager</th><th>Note calibrée</th><th>Motif de l’ajustement</th></tr></thead><tbody>${L.sort((a, b) => gi(finalG(b)) - gi(finalG(a))).map(e => { const c = C(e.collabId), a = calOf(e) || {}, ch = a.apres && a.apres !== e.global; return `<tr class="${ch ? 'chg' : ''}"><td><span class="pf-who">${av(c, 28)}<span><b>${esc(nm(c))}</b><small>${esc(c.intitule_poste || '')} · ${esc(svcN(c.code_service))}</small></span></span></td><td>${esc(nm(C(e.evalId)))}</td><td>${DB().pot && DB().pot[c.id] ? '<span class="pf-pot">' + '●'.repeat(DB().pot[c.id]) + '<i>' + '●'.repeat(3 - DB().pot[c.id]) + '</i></span>' : '<span class="pf-mut">—</span>'}</td><td><span class="pf-g" style="--g:${GC[gi(e.global)]}">${esc(e.global)}</span></td><td>${isRH() ? `<select data-pff="cal" data-id="${e.id}" aria-label="Note calibrée">${GLOB.map(g => `<option${(a.apres || e.global) === g ? ' selected' : ''}>${g}</option>`).join('')}</select>` : `<span class="pf-g" style="--g:${GC[gi(finalG(e))]}">${esc(finalG(e))}</span>`}${ch ? ` ${badge((gi(a.apres) > gi(e.global) ? '+' : '') + (gi(a.apres) - gi(e.global)), gi(a.apres) > gi(e.global) ? 'o' : 'n')}` : ''}</td><td>${isRH() ? `<input data-pff="calm" data-id="${e.id}" value="${esc(a.motif || '')}" placeholder="${ch ? 'Obligatoire : faits à l’appui' : 'Si ajustement'}" aria-label="Motif">` : esc(a.motif || '')}</td></tr>`; }).join('')}</tbody></table></div></section>
  ${DB().calib.sessions.length ? `<section class="pf-card"><h3>Sessions clôturées</h3><ul class="pf-log">${DB().calib.sessions.slice().reverse().map(s => `<li><b>${esc(s.camp)} · ${s.n} note(s), ${s.adj} ajustement(s)</b><small>${esc(s.by)} · ${frT(s.at)}</small></li>`).join('')}</ul></section>` : ''}`;
  return h;
}

/* ---------------- Feedback 360 et reconnaissances ---------------- */
function fbV() {
  const u = me(), F = DB().fb, toGive = F.filter(f => f.from == u.id && f.statut === 'Demandé'), mine = F.filter(f => f.about == u.id);
  const team = isRH() || isMgr() ? pop().filter(c => c.id !== u.id) : [];
  const views = [['mine', 'Mes feedbacks'], ['give', 'À rendre', toGive.length]].concat(team.length ? [['team', isRH() ? 'Tous les collaborateurs' : 'Mon équipe']] : []).concat([['kudos', 'Reconnaissances']]);
  if (!views.some(v => v[0] === st.fbv)) st.fbv = 'mine';
  let h = `<div class="pf-intro"><div><b>Feedback 360 et reconnaissances</b><span>Demandez l’avis de vos collègues sur des comportements professionnels observables. Les réponses sont anonymes : elles ne s’affichent qu’à partir de trois retours.</span></div><div class="pf-acts">${B(svg('M12 5v14M5 12h14', 14) + ' Demander un feedback', 'fbnew')}${B(svg('M12 21s-7-4.4-9.3-9C1 8.6 3 5 6.5 5c2 0 3.5 1.2 5.5 3 2-1.8 3.5-3 5.5-3C21 5 23 8.6 21.3 12 19 16.6 12 21 12 21z', 14) + ' Dire merci', 'kdnew', '', 'ghost')}</div></div>
  <div class="pf-seg">${views.map(([k, l, n]) => `<button type="button" class="${st.fbv === k ? 'on' : ''}" data-pf="fbv" data-id="${k}">${esc(l)}${n ? `<span class="pf-cnt">${n}</span>` : ''}</button>`).join('')}</div>`;
  const agg = (L) => { const R = L.filter(f => f.statut === 'Rendu' && f.rep); return { R, n: R.length, sc: FB_Q.map(([k]) => R.length ? R.reduce((s, f) => s + (+f.rep.sc[k] || 0), 0) / R.length : 0) }; };
  if (st.fbv === 'mine') {
    const a = agg(mine), pend = mine.filter(f => f.statut === 'Demandé');
    h += `<div class="pf-grid2"><section class="pf-card"><h3>Ce que mes collègues observent</h3>${a.n >= 3 ? hb(FB_Q.map(([k, l], i) => [esc(l), a.sc[i], a.sc[i] < 3 ? '#D97706' : '#1F63C6', a.sc[i].toFixed(1).replace('.', ',') + ' / 5']), { max: 5 }) + `<p class="pf-mut">Moyenne de ${a.n} retours anonymes.</p>` : `<p class="pf-empty">${a.n} retour(s) reçu(s) : les résultats s’affichent à partir de trois, pour préserver l’anonymat.</p>`}</section>
    <section class="pf-card"><h3>Points forts et pistes de progrès</h3>${a.n >= 3 ? `<div class="pf-verb"><small>Points forts cités</small>${a.R.map(f => `<p>« ${esc(f.rep.forts)} »</p>`).join('')}</div><div class="pf-verb"><small>Pistes de progrès</small>${a.R.map(f => `<p>« ${esc(f.rep.axes)} »</p>`).join('')}</div>` : '<p class="pf-empty">Disponible à partir de trois retours.</p>'}</section></div>
    <section class="pf-card"><h3>Mes demandes</h3>${mine.length ? `<table class="pf-t"><thead><tr><th>Demandé à</th><th>Relation</th><th>Envoyé le</th><th>Échéance</th><th>Statut</th></tr></thead><tbody>${mine.map(f => `<tr><td>${a.n >= 3 || f.statut !== 'Rendu' ? esc(nm(C(f.from))) : esc(nm(C(f.from)))}</td><td>${esc(f.rel)}</td><td>${fr(f.at.slice(0, 10))}</td><td>${fr(f.due)}</td><td>${f.statut === 'Rendu' ? badge('Répondu', 'o') : f.statut === 'Décliné' ? badge('Décliné', 'n') : f.due < TODAY() ? badge('En retard', 'w') : badge('En attente', 'g')}</td></tr>`).join('')}</tbody></table><p class="pf-mut">Vous voyez qui a répondu, jamais qui a écrit quoi.${pend.length ? ' ' + pend.length + ' réponse(s) en attente.' : ''}</p>` : '<p class="pf-empty">Vous n’avez pas encore demandé de feedback.</p>'}</section>`;
  } else if (st.fbv === 'give') {
    h += toGive.length ? toGive.map(f => { const c = C(f.about), open = st.open === f.id, v = st.fbd && st.fbd.id === f.id ? st.fbd : { id: f.id, sc: {}, forts: '', axes: '' }; return `<section class="pf-card"><div class="pf-fbh">${av(c, 40)}<div><b>${esc(nm(c))}</b><small>${esc(c.intitule_poste || '')} · vous êtes : ${esc(f.rel.toLowerCase())} · à rendre avant le ${fr(f.due)}</small>${f.msg ? `<p>« ${esc(f.msg)} »</p>` : ''}</div>${open ? '' : B('Répondre', 'fbopen', f.id)}${open ? '' : B('Décliner', 'fbdecl', f.id, 'ghost')}</div>
      ${open ? `<div class="pf-q">${FB_Q.map(([k, l]) => `<div class="pf-qr"><span>${esc(l)}</span><div class="pf-sc">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${+v.sc[k] === n ? 'on' : ''}" data-pf="fbsc" data-id="${f.id}:${k}:${n}">${n}</button>`).join('')}</div></div>`).join('')}<p class="pf-mut">1 = rarement observé · 5 = toujours observé.</p></div><div class="pf-form"><label><span>Un point fort, avec un exemple</span><textarea data-pff="fbforts" data-id="${f.id}">${esc(v.forts)}</textarea></label><label><span>Une piste de progrès, formulée de façon constructive</span><textarea data-pff="fbaxes" data-id="${f.id}">${esc(v.axes)}</textarea></label></div><div class="pf-acts">${B('Annuler', 'fbclose', '', 'ghost')}${B('Envoyer anonymement', 'fbsend', f.id)}</div>` : ''}</section>`; }).join('') : '<section class="pf-card"><p class="pf-empty">Aucune demande de feedback en attente. Merci pour vos retours !</p></section>';
  } else if (st.fbv === 'team') {
    h += `<section class="pf-card"><h3>Synthèse par collaborateur</h3><table class="pf-t"><thead><tr><th>Collaborateur</th><th>Demandes</th><th>Réponses</th>${FB_Q.map(([, l]) => `<th title="${esc(l)}">${esc(l.split(' ')[0])}</th>`).join('')}<th>Reconnaissances</th></tr></thead><tbody>${team.map(c => { const L = F.filter(f => f.about == c.id), a = agg(L), kd = DB().kudos.filter(k => k.to == c.id).length; return `<tr><td><span class="pf-who">${av(c, 28)}<span><b>${esc(nm(c))}</b><small>${esc(c.intitule_poste || '')}</small></span></span></td><td>${L.length}</td><td>${a.n}</td>${a.sc.map(v => `<td>${a.n >= 3 ? `<span class="pf-heat" style="background:rgba(31,99,198,${(v / 5).toFixed(2)});color:${v > 3.2 ? '#fff' : '#102A43'}">${v.toFixed(1).replace('.', ',')}</span>` : '<span class="pf-mut">—</span>'}</td>`).join('')}<td>${kd ? badge(kd + ' merci', 'i') : '—'}</td></tr>`; }).join('')}</tbody></table><p class="pf-mut">Les moyennes ne s’affichent qu’à partir de trois réponses. Le feedback 360 éclaire le dialogue ; il ne fonde pas à lui seul une évaluation.</p></section>`;
  } else {
    const KD = DB().kudos.slice().sort((a, b) => b.at.localeCompare(a.at)), top = VALUES.map(([k, l, c]) => [esc(l), KD.filter(x => x.val === k).length, c]);
    h += `<div class="pf-grid2 rv"><section class="pf-card"><h3>Mur des remerciements</h3><div class="pf-wall">${KD.map(k => { const f = C(k.from), t = C(k.to), v = VALUES.find(x => x[0] === k.val) || VALUES[0]; return `<div class="pf-kd" style="--v:${v[2]}"><div class="pf-kdh">${av(f, 26)}<span><b>${esc(nm(f))}</b> remercie <b>${esc(nm(t))}</b></span></div><p>${esc(k.msg)}</p><div class="pf-kdf"><span class="pf-val">${esc(v[1])}</span><small>${fr(k.at.slice(0, 10))}</small><button type="button" class="pf-like${(k.by || []).includes(me().id) ? ' on' : ''}" data-pf="like" data-id="${k.id}">♥ ${(k.likes || 0) + (k.by || []).length}</button></div></div>`; }).join('') || '<p class="pf-empty">Aucun remerciement pour le moment.</p>'}</div></section>
    <section class="pf-card"><h3>Nos valeurs à l’honneur</h3>${hb(top)}<p class="pf-mut">Nombre de remerciements par valeur de l’entreprise.</p></section></div>`;
  }
  return h;
}

/* ---------------- Entretiens professionnels (L. 6315-1) ---------------- */
function epState(c) {
  const T0 = TODAY(), L = (DB().epro[c.id] || []).slice().sort((a, b) => a.date.localeCompare(b.date)), last = L[L.length - 1];
  if (!c.date_embauche) return null;
  const next = last ? addY(last.date, 2) : addY(c.date_embauche, 2), left = diff(T0, next);
  const yrs = diff(c.date_embauche, T0) / 365.25, cyc = Math.floor(yrs / 6), bilan = addY(c.date_embauche, (cyc + 1) * 6), bLeft = diff(T0, bilan);
  const start6 = addY(bilan, -6), in6 = L.filter(x => x.date >= start6), need = Math.max(0, Math.floor(Math.min(6, Math.max(0, diff(start6, T0) / 365.25)) / 2)), form = in6.some(x => x.formation);
  const risk = bLeft <= 365 && (in6.length < need || !form);
  return { L, last, next, left, st: left < 0 ? 'late' : left <= 90 ? 'soon' : 'ok', bilan, bLeft, need, done6: in6.length, form, risk, yrs };
}
function eproV() {
  const P = pop(), T0 = TODAY(), big = DB().collabs.filter(isA).length >= 50;
  if (!isRH() && !isMgr()) { const c = me(), s = epState(c); return `<div class="pf-intro"><div><b>Mon entretien professionnel</b><span>Tous les deux ans, un échange avec votre manager sur vos perspectives d’évolution professionnelle (qualifications, emploi, formation). Distinct de l’entretien annuel d’évaluation, il ne porte pas sur votre performance.</span></div></div>${s ? `<div class="pf-kpis">${K(s.last ? fr(s.last.date) : '—', 'Dernier entretien professionnel', s.last ? s.last.type : 'aucun enregistré')}${K(fr(s.next), 'Prochain entretien', s.left < 0 ? 'à planifier, échéance dépassée' : 'dans ' + s.left + ' jour(s)', s.st === 'late' ? 'n' : s.st === 'soon' ? 'w' : 'o')}${K(fr(s.bilan), 'État des lieux récapitulatif', 'tous les six ans d’ancienneté')}</div><section class="pf-card"><h3>Mon historique</h3>${histT(s.L)}</section>` : '<section class="pf-card"><p class="pf-empty">Date d’embauche inconnue.</p></section>'}`; }
  const R = P.map(c => ({ c, s: epState(c) })).filter(x => x.s && x.s.yrs >= 0);
  const F = R.filter(x => (!st.ep || x.s.st === st.ep || (st.ep === 'risk' && x.s.risk)) && (!st.eq || norm(nm(x.c)).includes(norm(st.eq)))).sort((a, b) => a.s.next.localeCompare(b.s.next));
  const late = R.filter(x => x.s.st === 'late').length, soon = R.filter(x => x.s.st === 'soon').length, ok = R.filter(x => x.s.st === 'ok').length, risk = R.filter(x => x.s.risk).length;
  return `<div class="pf-intro"><div><b>Entretiens professionnels</b><span>Obligation de l’employeur (article L. 6315-1 du Code du travail) : un entretien professionnel tous les deux ans, consacré aux perspectives d’évolution, et un état des lieux récapitulatif tous les six ans.${big ? ' Dans les entreprises d’au moins 50 salariés, un salarié qui n’a pas bénéficié de ses entretiens et d’au moins une formation non obligatoire sur six ans ouvre droit à un abondement correctif de son CPF de 3 000 € (article L. 6323-13).' : ''} Vérifiez les accords applicables, qui peuvent prévoir une autre périodicité.</span></div>${B(svg('M12 5v14M5 12h14', 14) + ' Saisir un entretien', 'epnew')}</div>
  <div class="pf-kpis">${K(Math.round(ok / Math.max(1, R.length) * 100) + ' %', 'À jour', ok + ' collaborateur(s)', 'o')}${K(soon, 'À planifier', 'échéance dans les 90 jours', soon ? 'w' : '')}${K(late, 'En retard', 'échéance de deux ans dépassée', late ? 'n' : 'o')}${K(risk, 'Risque d’abondement CPF', big ? 'estimé à ' + (risk * 3000).toLocaleString('fr-FR') + ' €' : 'état des lieux sous 12 mois', risk ? 'n' : 'o')}</div>
  <div class="pf-filters"><input data-pff="eq" value="${esc(st.eq)}" placeholder="Rechercher un collaborateur…" aria-label="Rechercher"><select data-pff="ep" aria-label="Statut"><option value="">Tous les statuts</option><option value="late"${st.ep === 'late' ? ' selected' : ''}>En retard</option><option value="soon"${st.ep === 'soon' ? ' selected' : ''}>À planifier</option><option value="ok"${st.ep === 'ok' ? ' selected' : ''}>À jour</option><option value="risk"${st.ep === 'risk' ? ' selected' : ''}>Risque d’abondement</option></select></div>
  <section class="pf-card"><div class="pf-tw"><table class="pf-t"><thead><tr><th>Collaborateur</th><th>Ancienneté</th><th>Dernier entretien</th><th>Prochain entretien</th><th>État des lieux 6 ans</th><th>Sur la période de 6 ans</th><th></th></tr></thead><tbody>${F.map(({ c, s }) => `<tr><td><span class="pf-who">${av(c, 28)}<span><b>${esc(nm(c))}</b><small>${esc(c.intitule_poste || '')} · manager ${esc(nm(C(c.id_manager)))}</small></span></span></td><td>${s.yrs < 1 ? Math.round(s.yrs * 12) + ' mois' : s.yrs.toFixed(1).replace('.', ',') + ' an(s)'}</td><td>${s.last ? fr(s.last.date) : '<span class="pf-mut">aucun</span>'}</td><td>${fr(s.next)} ${s.st === 'late' ? badge('en retard', 'n') : s.st === 'soon' ? badge('J-' + s.left, 'w') : ''}</td><td>${fr(s.bilan)}${s.bLeft <= 365 ? ' ' + badge('J-' + s.bLeft, 'i') : ''}</td><td>${s.need === 0 && !s.done6 ? '<span class="pf-mut">premier entretien à venir</span>' : s.done6 + '/' + s.need + ' entretien(s) · ' + (s.form ? 'formation suivie' : s.bLeft <= 365 ? '<b class="pf-neg">aucune formation</b>' : '<span class="pf-mut">aucune formation à ce jour</span>')}${s.risk ? ' ' + badge('risque', 'n') : ''}</td><td>${B('Saisir', 'epnew', c.id, 'sm ghost')}${s.L.length ? B('Historique', 'ephist', c.id, 'sm link') : ''}</td></tr>${st.open === 'h' + c.id ? `<tr class="pf-sub"><td colspan="7">${histT(s.L)}</td></tr>` : ''}`).join('')}</tbody></table></div></section>`;
}
const histT = L => L.length ? `<table class="pf-t sm"><thead><tr><th>Date</th><th>Type</th><th>Avec</th><th>Formation non obligatoire</th><th>Certification</th><th>Progression</th><th>Souhaits et actions</th></tr></thead><tbody>${L.slice().reverse().map(x => `<tr><td>${fr(x.date)}</td><td>${esc(x.type)}</td><td>${esc(nm(C(x.by)))}</td><td>${x.formation ? '✓' : '—'}</td><td>${x.certif ? '✓' : '—'}</td><td>${x.prog ? '✓' : '—'}</td><td>${esc([x.souhaits, x.actions].filter(Boolean).join(' · ') || '—')}</td></tr>`).join('')}</tbody></table>` : '<p class="pf-empty">Aucun entretien professionnel enregistré.</p>';

/* ---------------- Plans de développement individuels ---------------- */
function pdiV() {
  const P = new Set(pop().map(c => c.id)), L0 = DB().pdi.filter(x => P.has(x.collabId)), T0 = TODAY();
  const L = L0.filter(x => (!st.ps || x.statut === st.ps) && (!st.pt || x.type === st.pt) && (!st.pq || norm(nm(C(x.collabId)) + ' ' + x.titre).includes(norm(st.pq)))).sort((a, b) => a.echeance.localeCompare(b.echeance));
  const n = s => L0.filter(x => x.statut === s).length, late = L0.filter(x => !['ok', 'ab'].includes(x.statut) && x.echeance < T0).length, people = new Set(L0.map(x => x.collabId)).size;
  const self = !isRH() && !isMgr();
  return `<div class="pf-intro"><div><b>${self ? 'Mon plan de développement' : 'Plans de développement individuels'}</b><span>Actions concrètes pour développer les compétences : formation, mentorat, mission, mobilité, coaching. Elles prolongent les besoins exprimés en entretien annuel et en entretien professionnel.</span></div><div class="pf-acts">${!self ? B('Reprendre les besoins des entretiens', 'pdiimp', '', 'ghost') : ''}${B(svg('M12 5v14M5 12h14', 14) + ' Nouvelle action', 'pdinew')}</div></div>
  <div class="pf-kpis">${K(L0.length, 'Actions', people + ' collaborateur(s) concerné(s)')}${K(n('cours'), 'En cours', '', 'w')}${K(n('ok'), 'Réalisées', Math.round(n('ok') / Math.max(1, L0.length) * 100) + ' % du total', 'o')}${K(late, 'Échéances dépassées', 'actions non terminées', late ? 'n' : 'o')}</div>
  <div class="pf-grid2"><section class="pf-card"><h3>Actions par type</h3>${hb(PDI_T.map((t, i) => [esc(t), L0.filter(x => x.type === t).length, ['#1F63C6', '#7C3AED', '#0E7490', '#B45309', '#047857', '#64748B'][i]]))}</section><section class="pf-card"><h3>Avancement</h3>${hb(PDI_S.map(([k, l, c]) => [esc(l), n(k), { g: '#94A3B8', w: '#D97706', o: '#15803D', n: '#B42318' }[c]]))}</section></div>
  <div class="pf-filters"><input data-pff="pq" value="${esc(st.pq)}" placeholder="Rechercher…" aria-label="Rechercher"><select data-pff="ps" aria-label="Statut"><option value="">Tous les statuts</option>${PDI_S.map(([k, l]) => `<option value="${k}"${st.ps === k ? ' selected' : ''}>${l}</option>`).join('')}</select><select data-pff="pt" aria-label="Type"><option value="">Tous les types</option>${PDI_T.map(t => `<option${st.pt === t ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
  <section class="pf-card"><div class="pf-tw"><table class="pf-t"><thead><tr>${self ? '' : '<th>Collaborateur</th>'}<th>Action</th><th>Type</th><th>Compétence visée</th><th>Échéance</th><th>Avancement</th><th>Statut</th><th></th></tr></thead><tbody>${L.map(x => { const c = C(x.collabId), s = PDI_S.find(z => z[0] === x.statut) || PDI_S[0], lt = !['ok', 'ab'].includes(x.statut) && x.echeance < T0, ed = isRH() || (isMgr() && c.id_manager == me().id) || c.id == me().id; return `<tr>${self ? '' : `<td><span class="pf-who">${av(c, 28)}<span><b>${esc(nm(c))}</b><small>${esc(c.intitule_poste || '')}</small></span></span></td>`}<td><b>${esc(x.titre)}</b><small class="pf-src">${esc(x.src || '')}</small></td><td>${esc(x.type)}</td><td>${esc(x.comp || '—')}</td><td>${fr(x.echeance)}${lt ? ' ' + badge('dépassée', 'n') : ''}</td><td>${ed ? `<input type="range" min="0" max="100" step="10" value="${+x.prog || 0}" data-pff="pprog" data-id="${x.id}" aria-label="Avancement"> ` : ''}<b>${+x.prog || 0} %</b></td><td>${ed ? `<select data-pff="pst" data-id="${x.id}" aria-label="Statut">${PDI_S.map(([k, l]) => `<option value="${k}"${x.statut === k ? ' selected' : ''}>${l}</option>`).join('')}</select>` : badge(s[1], s[2])}</td><td>${isRH() || (isMgr() && c.id_manager == me().id) ? `<button type="button" class="pf-ic" data-pf="pdidel" data-id="${x.id}" title="Supprimer">${svg('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', 14)}</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="8" class="pf-empty">Aucune action.</td></tr>`}</tbody></table></div></section>`;
}

/* ---------------- fenêtres ---------------- */
function modalH() {
  const m = st.modal; if (!m) return '';
  const colls = (m.t === 'kd' || m.t === 'fb') ? DB().collabs.filter(c => isA(c) && c.id !== me().id) : pop().filter(c => c.id !== (m.t === 'pdi' && !isRH() && !isMgr() ? -1 : 0));
  let t = '', b = '';
  if (m.t === 'fb') { t = 'Demander un feedback 360'; b = `<label class="wide"><span>Collègues sollicités (3 à 6 recommandés)</span><div class="pf-pick">${colls.filter(c => c.code_service === me().code_service || c.id == me().id_manager).concat(colls.filter(c => c.code_service !== me().code_service && c.id != me().id_manager)).slice(0, 40).map(c => `<label class="pf-pk${(m.sel || []).includes(c.id) ? ' on' : ''}"><input type="checkbox" data-pff="msel" value="${c.id}"${(m.sel || []).includes(c.id) ? ' checked' : ''}>${av(c, 24)}<span><b>${esc(nm(c))}</b><small>${esc(c.intitule_poste || '')}</small></span></label>`).join('')}</div></label><label><span>À rendre avant le</span><input type="date" data-pff="mdue" value="${esc(m.due)}"></label><label class="wide"><span>Message (facultatif)</span><textarea data-pff="mmsg" placeholder="Ex. : sur notre collaboration autour du projet de reporting.">${esc(m.msg || '')}</textarea></label>`; }
  if (m.t === 'kd') { t = 'Dire merci'; b = `<label><span>À qui ?</span><select data-pff="mto"><option value="">— Choisir —</option>${colls.map(c => `<option value="${c.id}"${m.to == c.id ? ' selected' : ''}>${esc(nm(c))} · ${esc(c.intitule_poste || '')}</option>`).join('')}</select></label><label><span>Valeur illustrée</span><select data-pff="mval">${VALUES.map(([k, l]) => `<option value="${k}"${m.val === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label class="wide"><span>Votre message</span><textarea data-pff="mmsg" placeholder="Ce que cette personne a fait, et ce que cela a changé.">${esc(m.msg || '')}</textarea></label>`; }
  if (m.t === 'ep') { t = 'Saisir un entretien professionnel'; b = `<label class="wide"><span>Collaborateur</span><select data-pff="mcid"><option value="">— Choisir —</option>${colls.map(c => `<option value="${c.id}"${m.cid == c.id ? ' selected' : ''}>${esc(nm(c))} · ${esc(c.intitule_poste || '')}</option>`).join('')}</select></label><label><span>Date de l’entretien</span><input type="date" data-pff="mdate" value="${esc(m.date)}" max="${TODAY()}"></label><label><span>Type</span><select data-pff="mtype">${EP_T.map(x => `<option${m.type === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label><label class="wide"><span>Souhaits d’évolution exprimés</span><textarea data-pff="msouh" placeholder="Évolution de poste, mobilité, nouvelles responsabilités…">${esc(m.souh || '')}</textarea></label><label class="wide"><span>Actions envisagées</span><textarea data-pff="mact" placeholder="Formation, VAE, bilan de compétences, CPF, mobilité…">${esc(m.act || '')}</textarea></label><div class="wide pf-chks"><label><input type="checkbox" data-pff="mform"${m.formation ? ' checked' : ''}> Au moins une formation non obligatoire suivie depuis le dernier entretien</label><label><input type="checkbox" data-pff="mcert"${m.certif ? ' checked' : ''}> Éléments de certification acquis (formation ou VAE)</label><label><input type="checkbox" data-pff="mprog"${m.prog ? ' checked' : ''}> Progression salariale ou professionnelle</label></div>`; }
  if (m.t === 'pdi') { const self = !isRH() && !isMgr(); t = 'Nouvelle action de développement'; b = `${self ? '' : `<label class="wide"><span>Collaborateur</span><select data-pff="mcid"><option value="">— Choisir —</option>${colls.map(c => `<option value="${c.id}"${m.cid == c.id ? ' selected' : ''}>${esc(nm(c))} · ${esc(c.intitule_poste || '')}</option>`).join('')}</select></label>`}<label class="wide"><span>Action</span><input data-pff="mtit" value="${esc(m.titre || '')}" placeholder="Ex. : formation à la conduite du changement"></label><label><span>Type</span><select data-pff="mtyp">${PDI_T.map(x => `<option${m.type === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label><label><span>Échéance</span><input type="date" data-pff="mech" value="${esc(m.ech)}"></label><label class="wide"><span>Compétence visée</span><input data-pff="mcomp" value="${esc(m.comp || '')}" placeholder="Ex. : gestion de projet"></label>`; }
  return `<div class="pf-ovl" data-pf="mclose"><div class="pf-mod" role="dialog" aria-modal="true" aria-label="${esc(t)}"><h2>${esc(t)}</h2><div class="pf-form">${b}</div><div class="pf-err" role="alert"></div><div class="pf-acts">${B('Annuler', 'mclose', '', 'ghost')}${B(m.t === 'fb' ? 'Envoyer les demandes' : m.t === 'kd' ? 'Envoyer mon merci' : 'Enregistrer', 'msave')}</div></div></div>`;
}
function msave() {
  const m = st.modal, err = t => { const e = document.querySelector('#pf-modal .pf-err'); if (e) e.textContent = t; }, u = me();
  if (m.t === 'fb') { const sel = m.sel || []; if (!sel.length) return err('Choisissez au moins un collègue.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(m.due || '') || m.due < TODAY()) return err('Indiquez une échéance à venir.'); sel.forEach(id => { const c = C(id); DB().fb.push({ id: uid('f'), about: u.id, from: id, by: u.id, rel: id == u.id_manager ? 'Manager' : c && c.id_manager == u.id ? 'Collaborateur de son équipe' : c && c.code_service === u.code_service ? 'Pair' : 'Client interne', at: nowS(), due: m.due, statut: 'Demandé', msg: (m.msg || '').trim(), rep: null }); }); audit('Demande de feedback 360 envoyée à ' + sel.length + ' collègue(s)'); save(); toast(sel.length + ' demande(s) de feedback envoyée(s) : vos collègues les retrouvent dans « À rendre ».'); }
  if (m.t === 'kd') { if (!C(m.to)) return err('Choisissez la personne à remercier.'); if (String(m.msg || '').trim().length < 10) return err('Écrivez quelques mots.'); DB().kudos.push({ id: uid('k'), from: u.id, to: +m.to, val: m.val || 'eng', at: nowS(), msg: m.msg.trim(), likes: 0, by: [] }); audit('Remerciement envoyé à ' + nm(C(m.to))); save(); toast('Merci envoyé à ' + nm(C(m.to)) + '.'); st.fbv = 'kudos'; }
  if (m.t === 'ep') { const c = C(m.cid); if (!c) return err('Choisissez le collaborateur.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date || '') || m.date > TODAY()) return err('Indiquez la date de l’entretien (passée ou du jour).'); (DB().epro[c.id] = DB().epro[c.id] || []).push({ id: uid('p'), date: m.date, type: m.type || EP_T[0], by: u.id, formation: !!m.formation, certif: !!m.certif, prog: !!m.prog, souhaits: (m.souh || '').trim(), actions: (m.act || '').trim() }); audit('Entretien professionnel enregistré : ' + nm(c)); save(); toast('Entretien professionnel enregistré pour ' + nm(c) + ' : prochain le ' + fr(addY(m.date, 2)) + '.'); }
  if (m.t === 'pdi') { const self = !isRH() && !isMgr(), c = self ? u : C(m.cid); if (!c) return err('Choisissez le collaborateur.'); if (String(m.titre || '').trim().length < 4) return err('Décrivez l’action.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(m.ech || '')) return err('Indiquez une échéance.'); DB().pdi.push({ id: uid('d'), collabId: c.id, titre: m.titre.trim(), type: m.type || PDI_T[0], comp: (m.comp || '').trim(), echeance: m.ech, statut: 'prev', prog: 0, src: self ? 'Demande du collaborateur' : 'Ajoutée par ' + nm(u), by: u.id, at: nowS() }); audit('Action de développement ajoutée : ' + nm(c)); save(); toast('Action ajoutée au plan de développement de ' + nm(c) + '.'); }
  st.modal = null; rerender();
}

/* ---------------- actions ---------------- */
const rerender = () => { try { E().render(); } catch (e) { paint(); } };
function act(a, id, el) {
  switch (a) {
    case 'tab': st.tab = id; st.open = null; rerender(); break;
    case 'fbv': st.fbv = id; st.open = null; paint(); break;
    case 'fbnew': st.modal = { t: 'fb', sel: [], due: addD(TODAY(), 14), msg: '' }; paint(); break;
    case 'kdnew': st.modal = { t: 'kd', to: '', val: 'eng', msg: '' }; paint(); break;
    case 'epnew': st.modal = { t: 'ep', cid: id || '', date: TODAY(), type: EP_T[0], formation: false, certif: false, prog: false }; paint(); break;
    case 'ephist': st.open = st.open === 'h' + id ? null : 'h' + id; paint(); break;
    case 'pdinew': st.modal = { t: 'pdi', cid: '', titre: '', type: PDI_T[0], ech: addD(TODAY(), 90), comp: '' }; paint(); break;
    case 'mclose': if (el && el.classList.contains('pf-ovl') && el !== window.__pfT) return; st.modal = null; paint(); break;
    case 'msave': msave(); break;
    case 'fbopen': st.open = id; st.fbd = { id, sc: {}, forts: '', axes: '' }; paint(); break;
    case 'fbclose': st.open = null; st.fbd = null; paint(); break;
    case 'fbsc': { const [fid, k, n] = id.split(':'); if (!st.fbd || st.fbd.id !== fid) st.fbd = { id: fid, sc: {}, forts: '', axes: '' }; st.fbd.sc[k] = +n; paint(); break; }
    case 'fbsend': { const f = DB().fb.find(x => x.id === id), v = st.fbd; if (!f || f.from != me().id) return; if (!v || FB_Q.some(([k]) => !v.sc[k])) return toast('Notez chaque comportement.', 'w'); if (String(v.forts).trim().length < 5 || String(v.axes).trim().length < 5) return toast('Complétez le point fort et la piste de progrès.', 'w'); f.rep = { at: nowS(), sc: v.sc, forts: v.forts.trim(), axes: v.axes.trim() }; f.statut = 'Rendu'; save(); st.open = null; st.fbd = null; toast('Merci ! Votre feedback a été transmis anonymement.'); rerender(); break; }
    case 'fbdecl': { const f = DB().fb.find(x => x.id === id); if (!f || f.from != me().id) return; f.statut = 'Décliné'; save(); toast('Demande déclinée.', 'i'); rerender(); break; }
    case 'like': { const k = DB().kudos.find(x => x.id === id); if (!k) return; k.by = k.by || []; const i = k.by.indexOf(me().id); if (i >= 0) k.by.splice(i, 1); else k.by.push(me().id); save(); paint(); break; }
    case 'calclose': { if (!isRH()) return; const cp = camp(); const L = DB().ent.filter(e => e.campId == cp.id && e.global); const miss = L.filter(e => { const a = calOf(e); return a && a.apres && a.apres !== e.global && String(a.motif || '').trim().length < 5; }); if (miss.length) return toast(miss.length + ' ajustement(s) sans motif : précisez les faits à l’appui avant de clôturer.', 'n'); DB().calib.sessions.push({ at: nowS(), by: nm(me()), camp: cp.nom, n: L.length, adj: L.filter(e => calOf(e) && calOf(e).apres && calOf(e).apres !== e.global).length }); audit('Session de calibration clôturée : ' + cp.nom); save(); toast('Session de calibration clôturée et archivée.'); paint(); break; }
    case 'pdidel': { const x = DB().pdi.find(z => z.id === id); if (!x) return; if (st.delAsk !== id) { st.delAsk = id; setTimeout(() => { st.delAsk = null; }, 3000); return toast('Cliquez à nouveau pour supprimer « ' + x.titre + ' ».', 'w'); } DB().pdi = DB().pdi.filter(z => z.id !== id); audit('Action de développement supprimée : ' + x.titre); save(); toast('Action supprimée.'); rerender(); break; }
    case 'pdiimp': { const P = new Set(pop().map(c => c.id)); let n = 0; DB().ent.filter(e => P.has(e.collabId) && e.statut === 'Signé' && e.x && String(e.x.accomp || '').trim()).forEach(e => { const t = String(e.x.accomp).trim(), cp = (DB().camp.find(c => c.id == e.campId) || {}).nom || 'Entretien'; if (DB().pdi.some(x => x.collabId == e.collabId && x.titre === t)) return; DB().pdi.push({ id: uid('d'), collabId: e.collabId, titre: t.slice(0, 140), type: /format/i.test(t) ? 'Formation' : /mentor|tutor/i.test(t) ? 'Mentorat' : /coach/i.test(t) ? 'Coaching' : 'Mission ou projet', comp: '', echeance: addD(TODAY(), 120), statut: 'prev', prog: 0, src: cp, by: me().id, at: nowS() }); n++; }); if (n) { save(); toast(n + ' besoin(s) d’accompagnement repris des entretiens signés, tels que rédigés.'); rerender(); } else toast('Aucun nouveau besoin d’accompagnement dans les entretiens signés.', 'i'); break; }
  }
}
function field(el) {
  const k = el.getAttribute('data-pff'), v = el.type === 'checkbox' ? el.checked : el.value, id = el.getAttribute('data-id');
  const keepFocus = () => { const pos = el.selectionStart; paint(); const n = document.querySelector(`#pf-host [data-pff="${k}"]`); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } };
  if (['cs', 'cm', 'ep', 'ps', 'pt'].includes(k)) { st[k] = v; paint(); return; }
  if (k === 'eq' || k === 'pq') { st[k] = v; keepFocus(); return; }
  if (k === 'tg') { if (!isRH()) return; DB().calib.target[+id] = Math.max(0, Math.min(100, +v || 0)); save(); paint(); return; }
  if (k === 'cal') { if (!isRH()) return; const e = DB().ent.find(x => x.id == id); if (!e) return; const a = DB().calib.adj[e.id] = Object.assign(DB().calib.adj[e.id] || {}, { avant: e.global, apres: v, by: nm(me()), at: nowS() }); audit('Calibration : ' + nm(C(e.collabId)) + ' ' + e.global + ' → ' + v); save(); if (v !== e.global && !a.motif) toast('Note ajustée : précisez le motif, avec des faits.', 'w'); paint(); return; }
  if (k === 'calm') { if (!isRH()) return; const e = DB().ent.find(x => x.id == id); if (!e) return; DB().calib.adj[e.id] = Object.assign(DB().calib.adj[e.id] || { avant: e.global, apres: e.global }, { motif: v }); save(); return; }
  if (k === 'fbforts' || k === 'fbaxes') { if (!st.fbd) st.fbd = { id, sc: {}, forts: '', axes: '' }; st.fbd[k === 'fbforts' ? 'forts' : 'axes'] = v; return; }
  if (k === 'pprog') { const x = DB().pdi.find(z => z.id === id); if (!x) return; x.prog = +v; if (x.prog === 100) x.statut = 'ok'; else if (x.prog > 0 && x.statut === 'prev') x.statut = 'cours'; save(); paint(); return; }
  if (k === 'pst') { const x = DB().pdi.find(z => z.id === id); if (!x) return; x.statut = v; if (v === 'ok') x.prog = 100; audit('Action de développement « ' + x.titre + ' » : ' + (PDI_S.find(z => z[0] === v) || [, v])[1]); save(); toast('Statut mis à jour.'); paint(); return; }
  const m = st.modal; if (!m) return;
  if (k === 'msel') { m.sel = m.sel || []; const n = +el.value; if (el.checked) { if (!m.sel.includes(n)) m.sel.push(n); } else m.sel = m.sel.filter(x => x !== n); el.closest('.pf-pk').classList.toggle('on', el.checked); return; }
  const map = { mdue: 'due', mmsg: 'msg', mto: 'to', mval: 'val', mcid: 'cid', mdate: 'date', mtype: 'type', msouh: 'souh', mact: 'act', mform: 'formation', mcert: 'certif', mprog: 'prog', mtit: 'titre', mtyp: 'type', mech: 'ech', mcomp: 'comp' };
  if (map[k]) m[map[k]] = v;
}
document.addEventListener('click', e => {
  const n = e.target.closest('[data-a="ptab"]'); if (n && st.tab) { st.tab = null; return; }
  const t = e.target.closest('[data-pf]'); if (!t || !t.closest('#pf-host, #pf-modal, .pf-tabx')) return;
  if (t.classList.contains('pf-ovl') && e.target !== t) return;
  e.preventDefault(); e.stopPropagation(); window.__pfT = t;
  try { act(t.getAttribute('data-pf'), t.getAttribute('data-id') || '', t); } catch (err) { console.error('[PFX]', err); toast('Une erreur est survenue.', 'n'); }
}, true);
document.addEventListener('change', e => { const t = e.target.closest('[data-pff]'); if (t && t.closest('#pf-host, #pf-modal') && (t.tagName === 'SELECT' || ['date', 'checkbox', 'range', 'number'].includes(t.type) || t.getAttribute('data-pff') === 'calm')) field(t); });
document.addEventListener('input', e => { const t = e.target.closest('[data-pff]'); if (t && t.closest('#pf-host, #pf-modal') && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['date', 'checkbox', 'range', 'number'].includes(t.type) && t.getAttribute('data-pff') !== 'calm'))) field(t); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && st.modal) { st.modal = null; paint(); } });

/* ---------------- greffe ---------------- */
function body() { ensure(); const v = st.tab; try { return v === 'calib' ? calibV() : v === 'fb' ? fbV() : v === 'epro' ? eproV() : pdiV(); } catch (err) { console.error('[PFX]', err); return `<p class="pf-empty">Affichage impossible : ${esc(err.message)}</p>`; } }
function paint() {
  const h = document.getElementById('pf-host'); if (h) h.innerHTML = `<div class="pf">${body()}</div>`;
  let m = document.getElementById('pf-modal'); if (!m) { m = document.createElement('div'); m.id = 'pf-modal'; document.body.appendChild(m); }
  m.innerHTML = st.tab ? modalH() : '';
}
let lastUid = null;
function onRender() {
  try {
    if (!E() || !S() || !S().user) return;
    if (S().uid !== lastUid) { lastUid = S().uid; st.tab = null; st.modal = null; st.open = null; }
    if (S().view !== 'perf') { st.modal = null; const m = document.getElementById('pf-modal'); if (m) m.innerHTML = ''; return; }
    const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
    const tb = main.querySelector('.kv-tb'), tabs = tb && tb.previousElementSibling && tb.previousElementSibling.matches('.tabs') ? tb.previousElementSibling : null; if (!tb || !tabs) return;
    ensureCss(); ensure();
    if (!tabs.querySelector('.pf-tabx')) { const T = TABS(); tabs.insertAdjacentHTML('beforeend', `<span class="pf-sep" aria-hidden="true"></span>` + T.map(([k, l]) => `<button class="tab pf-tabx" role="tab" data-pf="tab" data-id="${k}">${esc(l)}</button>`).join('')); }
    if (st.tab && !TABS().some(t => t[0] === st.tab)) st.tab = null;
    tabs.querySelectorAll('.pf-tabx').forEach(b => { const on = b.dataset.id === st.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    if (st.tab) { tabs.querySelectorAll('.tab:not(.pf-tabx)').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-selected', 'false'); }); if (!tb.querySelector('#pf-host')) tb.innerHTML = '<div id="pf-host"></div>'; paint(); }
    else { const m = document.getElementById('pf-modal'); if (m) m.innerHTML = ''; }
  } catch (err) { console.error('[PFX]', err); }
}
window.addEventListener('eun:render', onRender);
if (window.__EUN) setTimeout(onRender, 0);
window.__PFX_API = { ensure, epState };
function ensureCss() {
  if (document.getElementById('pf-css')) return;
  const s = document.createElement('style'); s.id = 'pf-css'; s.textContent = `
.tabs .pf-sep{width:1px;align-self:stretch;margin:8px 6px;background:var(--line,#D8E3F0)}
#pf-host .pf,#pf-modal{--pf-acc:#1F63C6;--pf-ink:#102A43;--pf-mut:#52667F;--pf-line:#D8E3F0;color:var(--pf-ink)}
#pf-host .pf{display:flex;flex-direction:column;gap:14px;padding-top:6px}
#pf-host .pf *{box-sizing:border-box}
#pf-host .pf-intro{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;background:#F5F8FD;border:1px solid #E1EAF6;border-radius:12px;padding:14px 16px}
#pf-host .pf-intro>div:first-child{display:flex;flex-direction:column;gap:4px;max-width:900px}#pf-host .pf-intro b{font-size:15.5px}#pf-host .pf-intro span{font-size:13px;color:var(--pf-mut);line-height:1.5}
#pf-host .pf-acts,#pf-modal .pf-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
#pf-host .pf-btn,#pf-modal .pf-btn{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:0 13px;border-radius:9px;border:1px solid var(--pf-acc);background:var(--pf-acc);color:#fff;font:600 13px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}
#pf-host .pf-btn.ghost,#pf-modal .pf-btn.ghost{background:#fff;color:var(--pf-acc);border-color:var(--pf-line)}#pf-host .pf-btn.sm{min-height:28px;padding:0 9px;font-size:12px}#pf-host .pf-btn.link{border:0;background:none;color:var(--pf-acc);min-height:0;padding:0 4px}
#pf-host .pf-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
#pf-host .pf-kpi{display:flex;flex-direction:column;gap:2px;background:#fff;border:1px solid var(--pf-line);border-left:4px solid var(--pf-acc);border-radius:12px;padding:12px 14px}
#pf-host .pf-kpi b{font-size:24px;line-height:1.15}#pf-host .pf-kpi span{font-size:13px;font-weight:600}#pf-host .pf-kpi small{font-size:12px;color:var(--pf-mut)}
#pf-host .pf-kpi.o{border-left-color:#15803D}#pf-host .pf-kpi.w{border-left-color:#D97706}#pf-host .pf-kpi.n{border-left-color:#B42318}#pf-host .pf-kpi.n b{color:#B42318}#pf-host .pf-kpi.i{border-left-color:#0E7490}
#pf-host .pf-card{background:#fff;border:1px solid var(--pf-line);border-radius:12px;padding:16px 18px}#pf-host .pf-card h3{margin:0 0 12px;font-size:15px}
#pf-host .pf-grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}#pf-host .pf-grid2.rv{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}
#pf-host .pf-mut{color:var(--pf-mut);font-size:12.5px;font-weight:400}#pf-host .pf-empty{color:var(--pf-mut);font-size:13.5px;margin:4px 0}
#pf-host .pf-b{display:inline-flex;font-size:11.5px;font-weight:700;border-radius:6px;padding:2px 7px;background:#EEF2F6;color:#475569;white-space:nowrap}#pf-host .pf-b.o{background:#E7F6EC;color:#15803D}#pf-host .pf-b.w{background:#FEF3E2;color:#B45309}#pf-host .pf-b.n{background:#FDECEC;color:#B42318}#pf-host .pf-b.i{background:#E6F1FB;color:#1F63C6}
#pf-host .pf-av,#pf-modal .pf-av{border-radius:50%;object-fit:cover;flex:none;background:#E6EEF8}#pf-host .pf-avi,#pf-modal .pf-avi{display:inline-grid;place-items:center;color:#1F63C6;font-weight:700}
#pf-host .pf-filters{display:flex;gap:10px;flex-wrap:wrap}#pf-host .pf-filters select,#pf-host .pf-filters input{height:36px;border:1px solid var(--pf-line);border-radius:9px;padding:0 10px;font:inherit;font-size:13px;background:#fff;min-width:200px}
#pf-host .pf-t{width:100%;border-collapse:collapse;font-size:13px}#pf-host .pf-t th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--pf-mut);font-weight:700;padding:8px;border-bottom:1px solid var(--pf-line);white-space:nowrap}#pf-host .pf-t td{padding:8px;border-bottom:1px solid #EEF2F7;vertical-align:middle}
#pf-host .pf-t select,#pf-host .pf-t input:not([type=range]){height:32px;border:1px solid var(--pf-line);border-radius:8px;padding:0 8px;font:inherit;font-size:12.5px;background:#fff;max-width:100%}
#pf-host .pf-t input[type=range]{width:90px;vertical-align:middle;accent-color:#1F63C6}
#pf-host .pf-t tr.chg td{background:#F5F9FF}#pf-host .pf-t.sm{font-size:12.5px}#pf-host .pf-sub td{background:#FAFBFD}
#pf-host .pf-tw{overflow-x:auto}
#pf-host .pf-who{display:flex;align-items:center;gap:9px}#pf-host .pf-who>span{display:flex;flex-direction:column;min-width:0}#pf-host .pf-who small,#pf-host .pf-src{display:block;font-size:11.5px;color:var(--pf-mut)}
#pf-host .pf-g{display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:12.5px}#pf-host .pf-g::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--g)}
#pf-host .pf-pot{color:#1F63C6;letter-spacing:2px}#pf-host .pf-pot i{font-style:normal;color:#D7E1EE}
#pf-host .pf-neg{color:#B42318}
#pf-host .pf-hb{display:flex;flex-direction:column;gap:9px}#pf-host .pf-hbr{display:grid;grid-template-columns:minmax(120px,42%) 1fr auto;gap:10px;align-items:center;font-size:13px}#pf-host .pf-hbt{height:10px;background:#EEF2F7;border-radius:5px;overflow:hidden}#pf-host .pf-hbt u{display:block;height:100%;border-radius:5px}#pf-host .pf-hbr b{font-size:12.5px;white-space:nowrap}
#pf-host .pf-dist{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;align-items:end;padding-top:8px}
#pf-host .pf-dc{display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center}#pf-host .pf-dc b{font-size:15px}#pf-host .pf-dc small{font-size:11.5px;color:var(--pf-mut);min-height:28px}#pf-host .pf-dc em{font-style:normal;font-size:11.5px;font-weight:700;color:#475569}#pf-host .pf-dc em.w{color:#B45309}
#pf-host .pf-dbars{display:flex;align-items:flex-end;gap:4px;height:162px;border-bottom:1px solid var(--pf-line);width:100%;justify-content:center}
#pf-host .pf-dbars span{width:16px;border-radius:4px 4px 0 0}#pf-host .pf-dbars .t{background:repeating-linear-gradient(45deg,#CBD5E1 0 3px,#EEF2F7 3px 6px)}
#pf-host .pf-leg{display:flex;gap:14px;font-size:12px;color:var(--pf-mut);margin-top:10px;flex-wrap:wrap}#pf-host .pf-leg i{display:inline-block;width:12px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}#pf-host .pf-leg i.t{background:repeating-linear-gradient(45deg,#CBD5E1 0 3px,#EEF2F7 3px 6px)}#pf-host .pf-leg i.b{background:#1F63C655}#pf-host .pf-leg i.a{background:#1F63C6}
#pf-host .pf-det{margin-top:12px;font-size:13px}#pf-host .pf-det summary{cursor:pointer;color:var(--pf-acc);font-weight:600}
#pf-host .pf-tg{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:8px}#pf-host .pf-tg label{display:flex;flex-direction:column;gap:3px;font-size:11.5px;color:var(--pf-mut)}#pf-host .pf-tg input{width:64px;height:30px;border:1px solid var(--pf-line);border-radius:7px;padding:0 6px}
#pf-host .pf-mgr{display:flex;flex-direction:column;gap:8px}#pf-host .pf-mr{display:grid;grid-template-columns:28px minmax(110px,150px) 1fr 42px 86px;gap:10px;align-items:center;font-size:13px}
#pf-host .pf-mn{display:flex;flex-direction:column;min-width:0}#pf-host .pf-mn small{font-size:11.5px;color:var(--pf-mut)}
#pf-host .pf-stack{display:flex;height:12px;border-radius:6px;overflow:hidden;background:#EEF2F7}
#pf-host .pf-seg{display:inline-flex;border:1px solid var(--pf-line);border-radius:10px;overflow:hidden;align-self:flex-start;background:#fff}#pf-host .pf-seg button{border:0;background:#fff;padding:8px 14px;font:600 13px inherit;font-family:inherit;color:var(--pf-ink);cursor:pointer;display:inline-flex;gap:6px;align-items:center}#pf-host .pf-seg button+button{border-left:1px solid var(--pf-line)}#pf-host .pf-seg button.on{background:#EEF4FD;color:var(--pf-acc)}
#pf-host .pf-cnt{font-size:11px;background:#B42318;color:#fff;border-radius:9px;padding:0 6px}
#pf-host .pf-verb{margin-bottom:10px}#pf-host .pf-verb small{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--pf-mut)}#pf-host .pf-verb p{margin:5px 0;font-size:13px;background:#F7FAFE;border-radius:8px;padding:7px 10px}
#pf-host .pf-fbh{display:flex;align-items:center;gap:12px}#pf-host .pf-fbh>div{flex:1;display:flex;flex-direction:column}#pf-host .pf-fbh small{font-size:12px;color:var(--pf-mut)}#pf-host .pf-fbh p{margin:4px 0 0;font-size:13px;font-style:italic}
#pf-host .pf-q{margin-top:12px}#pf-host .pf-qr{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 0;border-top:1px solid #EEF2F7;font-size:13.5px}
#pf-host .pf-sc{display:flex;gap:4px}#pf-host .pf-sc button{width:32px;height:32px;border-radius:8px;border:1px solid var(--pf-line);background:#fff;font:600 13px inherit;font-family:inherit;cursor:pointer}#pf-host .pf-sc button.on{background:var(--pf-acc);border-color:var(--pf-acc);color:#fff}
#pf-host .pf-form,#pf-modal .pf-form{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px;margin:12px 0}
#pf-host .pf-form label,#pf-modal .pf-form label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600}#pf-modal .pf-form .wide{grid-column:1/-1}
#pf-host .pf-form textarea,#pf-modal .pf-form textarea{min-height:76px;border:1px solid var(--pf-line);border-radius:9px;padding:8px 10px;font:inherit;font-size:13px;font-weight:400}
#pf-modal .pf-form input,#pf-modal .pf-form select{height:36px;border:1px solid var(--pf-line);border-radius:9px;padding:0 10px;font:inherit;font-size:13px;font-weight:400}
#pf-modal .pf-chks{display:flex;flex-direction:column;gap:6px}#pf-modal .pf-chks label{flex-direction:row;align-items:center;gap:8px;font-weight:400}#pf-modal .pf-chks input{height:auto}
#pf-modal .pf-pick{display:grid;grid-template-columns:1fr 1fr;gap:6px;max-height:260px;overflow:auto;padding:2px}
#pf-modal .pf-pk{display:flex!important;flex-direction:row!important;align-items:center;gap:8px!important;border:1px solid var(--pf-line);border-radius:9px;padding:6px 8px;cursor:pointer;font-weight:400!important}#pf-modal .pf-pk.on{border-color:var(--pf-acc);background:#EEF4FD}#pf-modal .pf-pk input{height:auto!important}#pf-modal .pf-pk span{display:flex;flex-direction:column;min-width:0}#pf-modal .pf-pk small{font-size:11px;color:var(--pf-mut)}
#pf-host .pf-wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
#pf-host .pf-kd{border:1px solid var(--pf-line);border-top:3px solid var(--v);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;background:#fff}
#pf-host .pf-kdh{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--pf-mut)}#pf-host .pf-kdh b{color:var(--pf-ink)}
#pf-host .pf-kd p{margin:0;font-size:13.5px;line-height:1.45}
#pf-host .pf-kdf{display:flex;align-items:center;gap:8px}#pf-host .pf-kdf small{font-size:11.5px;color:var(--pf-mut);flex:1}
#pf-host .pf-val{font-size:11px;font-weight:700;color:var(--v);background:color-mix(in srgb,var(--v) 12%,#fff);border-radius:6px;padding:1px 7px}
#pf-host .pf-like{border:1px solid var(--pf-line);background:#fff;border-radius:14px;padding:2px 9px;font-size:12px;cursor:pointer;color:#B42318}#pf-host .pf-like.on{background:#FDECEC;border-color:#F2B8B8}
#pf-host .pf-heat{display:inline-block;min-width:36px;text-align:center;border-radius:6px;padding:2px 6px;font-weight:700;font-size:12px}
#pf-host .pf-log{list-style:none;margin:0;padding:0}#pf-host .pf-log li{display:flex;flex-direction:column;padding:6px 0 6px 12px;border-left:2px solid var(--pf-line)}#pf-host .pf-log small{font-size:12px;color:var(--pf-mut)}
#pf-host .pf-ic{display:inline-grid;place-items:center;width:30px;height:30px;border:0;background:none;color:var(--pf-mut);border-radius:7px;cursor:pointer}#pf-host .pf-ic:hover{background:#FDECEC;color:#B42318}
#pf-modal .pf-ovl{position:fixed;inset:0;z-index:1000;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}
#pf-modal .pf-mod{background:#fff;border-radius:16px;width:min(640px,100%);max-height:92vh;overflow:auto;padding:20px 22px;box-shadow:0 24px 60px rgba(15,23,42,.3)}#pf-modal h2{margin:0 0 4px;font-size:18px}#pf-modal .pf-err{color:#B42318;font-size:13px;min-height:4px;margin-bottom:6px}
@media (max-width:1100px){#pf-host .pf-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}#pf-host .pf-grid2,#pf-host .pf-grid2.rv{grid-template-columns:1fr}}
@media (max-width:640px){#pf-host .pf-form,#pf-modal .pf-form,#pf-modal .pf-pick{grid-template-columns:1fr}#pf-host .pf-mr{grid-template-columns:28px 1fr 42px}#pf-host .pf-mr .pf-stack,#pf-host .pf-mr .pf-b{display:none}}
`; document.head.appendChild(s);
}
})();
