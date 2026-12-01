/* Eunomia · Module B (Recrutement) — corrections ciblées après tests du 30/11/2026
   1. Espace candidat : accueil candidat forcé, plus de bascule de rôle sans authentification
   2. Export PDF de la fiche d'un parcours d'onboarding
   3. Kanban : colonnes conformes au CDC (Entretien RH + manager = « Entretien planifié »,
      Recruté = « Intégré »), sans changer les valeurs stockées
   4. Offres : « Publiée » affiché à la place de « Ouverte »
   5. Historique : heure des changements d'étape, motif de refus conservé
   6. Tableaux de bord : délai moyen par offre et par service, recrutements par mois
   7. Fiche candidat : comparaison des compétences avec l'équipe en poste
   8. Fiche candidat : encadré « Données personnelles (RGPD) » (affichage seul) */
(function () {
if (window.__EUNB) return;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const C = id => DB().collabs.find(c => c.id == id), CD = id => (DB().cands || []).find(c => c.id == id), OF = id => (DB().offres || []).find(o => o.id == id);
const me = () => S().user, isRH = () => me() && me().profil_acces === 'RH_ADMIN';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = c => c ? (c.prenom || '') + ' ' + (c.nom || '') : '—';
const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const TODAY = () => iso(new Date()), D = s => new Date(String(s).slice(0, 10) + 'T12:00:00');
const ok = s => /^\d{4}-\d{2}-\d{2}/.test(String(s || ''));
const fr = s => ok(s) ? D(s).toLocaleDateString('fr-FR') : '—', frL = s => ok(s) ? D(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
const addY = (s, n) => { const d = D(s); d.setFullYear(d.getFullYear() + n); return iso(d); };
const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const SVC = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Comptabilité et finance', VENTES: 'Ventes', LOG: 'Logistique', DG: 'Direction générale' };
const svcN = k => SVC[k] || k || '—';
const REC = ['recrut', 'cand', 'tana', 'carriere'];

/* heure d'un changement d'étape (JJ/MM/AAAA HH:MM côté affichage) */
window.__hT = h => { try { return h && h.t ? new Date(h.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''; } catch (e) { return ''; } };

/* ===== 5. Historique : horodatage et motif de refus ===== */
const known = new Map();
function stamp() {
  let ch = false; const now = new Date().toISOString();
  (DB().cands || []).forEach(c => {
    const H = c.history || [], n = H.length;
    if (!known.has(c.id)) known.set(c.id, n);
    else if (n > known.get(c.id)) { H.slice(known.get(c.id)).forEach(h => { if (!h.t && String(h.at).slice(0, 10) === TODAY()) { h.t = now; ch = true; } }); known.set(c.id, n); }
    if (c.motifRefus) { const r = H.filter(h => /^(Refusé|Rejected|Abgesagt)$/.test(h.stage)).pop(); if (r && !r.motif) { r.motif = c.motifRefus; ch = true; } }
    if (c.motifRefus && !(c.motifsRefus || []).some(m => m.motif === c.motifRefus)) { c.motifsRefus = (c.motifsRefus || []).concat([{ at: now, motif: c.motifRefus }]); ch = true; }
  });
  return ch;
}

/* ===== 1. Espace candidat ===== */
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-a]'); if (!t) return;
  try {
    if (t.dataset.a === 'candMode') { const s = S(); s.view = 'accueil'; s.id = null; s.tab = null; s.f = s.f || {}; }
    if (S() && S().cmode && ['rolev', 'loginAs', 'switchTo', 'persona'].includes(t.dataset.a)) { e.preventDefault(); e.stopImmediatePropagation(); toast('Espace candidat : déconnectez-vous puis connectez-vous avec un compte RH, manager ou collaborateur.', 'w'); }
    if (S() && S().cmode === null && t.dataset.a === 'cexit') { /* rien */ }
  } catch (err) {}
  stamp();
}, true);
document.addEventListener('change', e => { if (S() && S().cmode && e.target && e.target.matches && e.target.matches('#persona, [data-persona]')) { e.stopImmediatePropagation(); e.preventDefault(); toast('Changement de profil impossible depuis l’espace candidat.', 'w'); } }, true);
function candGuard() {
  const s = S(); document.body.classList.toggle('eb-cm', !!s.cmode);
  if (s.cmode && s.view !== 'accueil') { s.view = 'accueil'; s.id = null; s.tab = null; setTimeout(() => E().render(), 0); return true; }
  return false;
}

/* ===== 2. PDF de la fiche d'un parcours d'onboarding ===== */
const PH = [['pre', 'Pré-arrivée', 'avant le premier jour'], ['j1', 'Jour J', 'premier jour'], ['s1', 'Semaine 1', 'jours 1 à 7'], ['m1', 'Mois 1', 'jours 8 à 30'], ['ess', 'Période d’essai', 'jusqu’à la fin de l’essai']];
const phaseOf = off => off < 0 ? 'pre' : off === 0 ? 'j1' : off <= 7 ? 's1' : off <= 30 ? 'm1' : 'ess';
function onbPdf(pid) {
  const X = window.__SOUT || {}; if (!X.pdfDoc) return toast('Moteur PDF indisponible.', 'n');
  const ob = (DB().onb || []).find(o => o.id == pid); if (!ob) return; const c = C(ob.collabId), x = (DB().onbX || {})[ob.id] || {}, m = C(c.id_manager), b = C(x.buddy);
  const rh = DB().collabs.find(y => y.profil_acces === 'RH_ADMIN' && /DRH|Directeur|Directrice|ressources humaines/i.test(y.intitule_poste || '') && y.statut !== 'Sorti') || DB().collabs.find(y => y.profil_acces === 'RH_ADMIN');
  let tr = null; try { tr = window.__ONB_API && window.__ONB_API.trial ? window.__ONB_API.trial(ob) : null; } catch (e) {}
  const fin = tr && (tr.fin || tr.end || tr.cur) ? (tr.cur || tr.fin || tr.end) : null;
  const st = t => t.done ? 'Fait' : t.due < TODAY() ? 'En retard' : 'À faire';
  const sec = [{ h: 'Le collaborateur', table: { head: ['Rubrique', 'Information'], w: [170, 345], rows: [['Collaborateur', nm(c)], ['Poste', c.intitule_poste || ''], ['Service', svcN(c.code_service)], ['Contrat', (c.type_contrat || '') + (c.niveau_classification ? ' · ' + c.niveau_classification : '')], ['Manager', m ? nm(m) + ' · ' + (m.intitule_poste || '') : 'À désigner'], ['Parrain ou marraine', b ? nm(b) + ' · ' + (b.intitule_poste || '') : 'À désigner'], ['Contact RH', rh ? nm(rh) + ' · ' + (rh.email || '') : '—'], ['Date d’arrivée', frL(ob.start)], ['Fin de période d’essai', fin ? frL(fin) : '—']] } }];
  PH.forEach(([k, l, s]) => { const T = ob.tasks.filter(t => phaseOf(diff(ob.start, t.due)) === k).sort((a, z) => a.due.localeCompare(z.due)); if (!T.length) return;
    sec.push({ h: l + ' · ' + s + ' (' + T.filter(t => t.done).length + '/' + T.length + ' réalisées)', table: { head: ['Tâche', 'Responsable', 'Échéance', 'Statut'], w: [290, 85, 75, 65], rows: T.map(t => [t.label, t.resp || '', fr(t.due), st(t)]) } }); });
  { const mg = C(c.id_manager), done = ob.tasks.length && ob.tasks.every(t => t.done), at = done ? ob.tasks.map(t => t.doneAt || t.due).sort().pop() : null;
    sec.push({ h: 'Signatures', sign: [done ? { l: 'Le collaborateur', who: nm(c), at } : { l: 'Le collaborateur', wait: 'À signer à la fin du parcours' }, done && mg ? { l: 'Le manager', who: nm(mg), at } : { l: 'Le manager', wait: 'À signer à la fin du parcours' }] }); }
  const blob = X.pdfDoc({ title: 'Parcours d’intégration · ' + nm(c), sub: (c.intitule_poste || '') + ' · ' + svcN(c.code_service) + ' · arrivée le ' + frL(ob.start), foot: 'Fiche du parcours d’onboarding · à utiliser le jour J par le manager, le parrain et la RH · Eunomia SIRH (données fictives).', sections: sec });
  const name = 'Parcours_onboarding_' + norm(c.nom + ' ' + c.prenom).replace(/ /g, '_') + '_' + TODAY() + '.pdf';
  if (window.__EUN_SAVE) window.__EUN_SAVE(name, blob);
  try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: nm(me()), a: 'Export PDF du parcours d’onboarding : ' + nm(c) }); E().save(); } catch (e) {}
  toast('Fiche du parcours exportée en PDF.');
}
function onbBtn(main) {
  if (S().view !== 'onb' || main.querySelector('#eb-onbpdf')) return; const back = main.querySelector('[data-ob="back"]'); if (!back) return;
  const t = main.querySelector('[data-ob="tt"][data-id]'); let pid = t ? +t.dataset.id.split(':')[0] : null;
  if (!pid) { const n = main.querySelector('.ob-hero .ob-h1'); const ob = n && (DB().onb || []).find(o => nm(C(o.collabId)) === n.textContent.trim()); pid = ob && ob.id; }
  if (!pid) return;
  back.insertAdjacentHTML('afterend', `<button type="button" id="eb-onbpdf" class="btn sm" data-eb="onbpdf" data-id="${pid}">⬇ Exporter en PDF</button>`);
}

/* ===== 3. Kanban conforme au CDC ===== */
let drag = null;
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('[data-drag], [data-at-drag]'); drag = c ? +(c.dataset.drag || c.dataset.atDrag) : null; }, true);
document.addEventListener('drop', e => {
  const col = e.target.closest && e.target.closest('[data-col], [data-at-drop]'); if (!col || drag == null) return; const c = CD(drag); if (!c) return;
  const to = col.dataset.col || col.dataset.atDrop;
  if (to === 'Entretien RH' && ['Entretien RH', 'Entretien manager'].includes(c.stage)) { e.stopImmediatePropagation(); e.preventDefault(); toast('La candidature est déjà en « Entretien planifié ». Utilisez les boutons de la carte pour passer à l’entretien manager ou à l’offre.', 'w'); }
}, true);
function merge(board, colSel, attr, cardSel) {
  const col = v => board.querySelector(`${colSel}[${attr}="${v}"]`);
  const fix = (keep, gone, tag) => {
    const k = col(keep), g = col(gone); if (!k || !g || g.dataset.ebm) return;
    const cards = [...g.querySelectorAll(cardSel)]; const emptyK = k.querySelector('.empty, .at-empty');
    if (cards.length && emptyK) emptyK.remove();
    k.querySelectorAll(cardSel).forEach(x => { if (!x.querySelector('.eb-tag')) x.insertAdjacentHTML('afterbegin', `<span class="eb-tag sx-keep">${tag[0]}</span>`); });
    cards.forEach(x => { if (!x.querySelector('.eb-tag')) x.insertAdjacentHTML('afterbegin', `<span class="eb-tag m sx-keep">${tag[1]}</span>`); k.appendChild(x); });
    const cnt = k.querySelector('h3 span:last-child, header em'); if (cnt) cnt.textContent = k.querySelectorAll(cardSel).length;
    g.dataset.ebm = 1; g.style.display = 'none';
  };
  fix('Entretien RH', 'Entretien manager', ['Entretien RH', 'Entretien manager']);
  if (col('Intégré')) fix('Intégré', 'Recruté', ['Intégré', 'Offre acceptée · à intégrer']);
  const hd = v => { const c = col(v); return c && (c.querySelector('h3 span:first-child, header b')); };
  const L = { 'Nouvelle candidature': 'Nouveau', 'Préqualification': 'Présélectionné', 'Entretien RH': 'Entretien planifié', 'Offre': 'Offre envoyée', 'Recruté': 'Intégré', 'Intégré': 'Intégré', 'Refusé': 'Refusé' };
  Object.entries(L).forEach(([v, l]) => { const h = hd(v); if (h) { h.textContent = l; h.classList.add('sx-keep'); } });
}
function kanban(main) {
  main.querySelectorAll('.kan').forEach(b => merge(b, '.col', 'data-col', '.cc'));
  const at = main.querySelector('.at-kb') || document.querySelector('.at-kb'); if (at) merge(at, '.at-col', 'data-at-drop', '[data-at-drag]');
  /* boutons « Passer à : … » */
  const BL = { 'Entretien RH': 'Entretien planifié (RH)', 'Entretien manager': 'Entretien planifié (manager)', 'Offre': 'Offre envoyée', 'Recruté': 'Intégré', 'Préqualification': 'Présélectionné', 'Nouvelle candidature': 'Nouveau' };
  main.querySelectorAll('button').forEach(b => { const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const m = n.nodeValue.match(/^(\s*Passer à : )(.+?)(\s*)$/); if (m && BL[m[2]]) n.nodeValue = m[1] + BL[m[2]] + m[3]; } });
  /* suivi du processus (fiche candidat) */
  const steps = main.querySelectorAll('ol.kv-steps > li');
  if (steps.length >= 7) { const SL = ['Nouveau', 'Présélectionné', 'Entretien planifié · RH', 'Entretien planifié · manager', null, 'Offre envoyée', 'Intégré'];
    steps.forEach((li, i) => { const lab = SL[i], em = li.querySelector('em'); if (lab && em && em.textContent !== lab) { em.textContent = lab; em.classList.add('sx-keep'); } }); }
}

/* ===== 4. Offres : « Publiée » ===== */
function published(main) {
  if (!REC.includes(S().view)) return;
  const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); let n; const L = [];
  while ((n = w.nextNode())) { const v = n.nodeValue; if (!/Ouverte/.test(v)) continue; const p = n.parentElement; if (!p || p.closest('textarea, input')) continue;
    if (v.trim() === 'Ouverte' || / · Ouverte$/.test(v.trim()) || /^Ouverte(s)? /.test(v.trim()) && p.closest('.bd, .badge, td, option, .kv-cnt')) L.push(n); }
  L.forEach(n => { n.nodeValue = n.nodeValue.replace(/\bOuvertes\b/g, 'Publiées').replace(/\bOuverte\b/g, 'Publiée'); });
  main.querySelectorAll('option').forEach(o => { if (/(^| · )Ouverte$/.test(o.textContent)) o.textContent = o.textContent.replace(/Ouverte$/, 'Publiée'); });
}

/* ===== 6. Tableaux de bord : délais et recrutements par mois ===== */
const hireAt = c => { const h = (c.history || []).filter(x => x.stage === 'Recruté' || x.stage === 'Intégré')[0]; return h ? String(h.at).slice(0, 10) : null; };
const delay = c => { const o = OF(c.offreId), h = hireAt(c); if (!h) return null; const a = o && ok(o.publication) ? o.publication : c.dateCand; return ok(a) ? Math.max(0, diff(a, h)) : null; };
const avg = L => L.length ? L.reduce((s, x) => s + x, 0) / L.length : null;
const f1 = x => x == null ? '—' : x.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' j';
function stats(main) {
  if (S().view !== 'recrut' || (S().f || {}).rt !== 'rs' || main.querySelector('#eb-stats')) return;
  const hired = (DB().cands || []).filter(c => hireAt(c));
  const byO = new Map(); hired.forEach(c => { const d = delay(c); if (d == null) return; (byO.get(c.offreId) || byO.set(c.offreId, []).get(c.offreId)).push(d); });
  /* colonne « Délai moyen » dans le tableau « Par offre » */
  const h = [...main.querySelectorAll('h2, h3')].find(x => /^Par offre/.test(x.textContent.trim())), card = h && (h.closest('section, .card') || h.parentElement), tb = card && card.querySelector('table');
  if (tb && !tb.querySelector('.eb-dl')) { const hr = tb.querySelector('thead tr') || tb.querySelector('tr'); hr.insertAdjacentHTML('beforeend', '<th class="eb-dl">Délai moyen<br><small>publication → recrutement</small></th>');
    const used = new Set(); tb.querySelectorAll('tbody tr').forEach(tr => { const t = norm((tr.children[0] || {}).textContent), cand = (DB().offres || []).filter(x => !used.has(x.id) && t.startsWith(norm(x.titre))), L = Math.max(0, ...cand.map(x => norm(x.titre).length)), o = cand.find(x => norm(x.titre).length === L); if (o) used.add(o.id); tr.insertAdjacentHTML('beforeend', `<td class="eb-dl">${o && byO.get(o.id) ? f1(avg(byO.get(o.id))) : '—'}</td>`); }); }
  /* délai par service + recrutements par mois de l'année en cours */
  const svc = {}; hired.forEach(c => { const o = OF(c.offreId), d = delay(c); if (!o || d == null) return; (svc[o.service] = svc[o.service] || []).push(d); });
  const Y = new Date().getFullYear(), M = Array(12).fill(0); hired.forEach(c => { const a = hireAt(c); if (a && +a.slice(0, 4) === Y) M[+a.slice(5, 7) - 1]++; });
  const mx = Math.max(1, ...M), MO = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'], cur = new Date().getMonth();
  const all = avg(hired.map(delay).filter(x => x != null));
  const html = `<div id="eb-stats" class="eb-st"><section class="card"><h3>Délai moyen de recrutement par service</h3><p class="eb-mut">De la publication de l’offre au passage en « Intégré » (recrutement). Moyenne globale : <b>${f1(all)}</b> sur ${hired.length} recrutement(s).</p><table class="eb-t"><thead><tr><th>Service</th><th>Recrutements</th><th>Délai moyen</th><th></th></tr></thead><tbody>${Object.keys(svc).sort().map(k => { const a = avg(svc[k]); return `<tr><td>${esc(svcN(k))}</td><td>${svc[k].length}</td><td><b>${f1(a)}</b></td><td><div class="eb-bar"><i style="width:${Math.round(a / Math.max(...Object.values(svc).map(avg)) * 100)}%"></i></div></td></tr>`; }).join('') || '<tr><td colspan="4">Aucun recrutement finalisé.</td></tr>'}</tbody></table></section>
  <section class="card"><h3>Recrutements par mois · ${Y}</h3><p class="eb-mut">Nombre de candidats passés en « Intégré » (recrutés) chaque mois de l’année en cours : ${M.reduce((s, x) => s + x, 0)} au total.</p><div class="eb-mc" role="img" aria-label="Recrutements par mois en ${Y}">${M.map((v, i) => `<div class="${i > cur ? 'fut' : ''}"><em>${i <= cur ? v : ''}</em><i style="height:${Math.round(v / mx * 100)}%"></i><span>${MO[i]}</span></div>`).join('')}</div></section></div>`;
  (card || main.querySelector('.card:last-of-type') || main).insertAdjacentHTML('afterend', html);
  /* deux étapes d'entretien distinctes dans les graphiques : préciser RH / manager */
  main.querySelectorAll('section, .card').forEach(k => { const N = []; const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/^(→ )?Entretien planifié$/.test(n.nodeValue.trim())) N.push(n); if (N.length === 2 && !k.querySelector('section, .card')) { N[0].nodeValue = N[0].nodeValue.replace('Entretien planifié', 'Entretien planifié (RH)'); N[1].nodeValue = N[1].nodeValue.replace('Entretien planifié', 'Entretien planifié (manager)'); } });
}

/* ===== 7 et 8. Fiche candidat : compétences de l'équipe et RGPD ===== */
const cc = x => (Array.isArray(x) ? x : String(x || '').split(/[,;|]/)).map(s => String(s).trim()).filter(Boolean);
function skills(main, c) {
  if (main.querySelector('#eb-team')) return; const o = OF(c.offreId); if (!o) return;
  const h = [...main.querySelectorAll('h2, h3')].find(x => /Compétences et correspondance/.test(x.textContent)); const card = h && (h.closest('section, .card') || h.parentElement); if (!card) return;
  const act = DB().collabs.filter(y => y.statut !== 'Sorti' && (!y.date_fin_contrat || y.date_fin_contrat >= TODAY()));
  let team = act.filter(y => norm(y.intitule_poste) && (norm(y.intitule_poste) === norm(o.titre) || norm(y.intitule_poste).split(' ')[0] === norm(o.titre).split(' ')[0] && y.code_service === o.service)), base = 'occupant le poste « ' + o.titre + ' »';
  if (!team.length) { team = act.filter(y => y.code_service === o.service); base = 'du service ' + svcN(o.service) + ' (aucun collaborateur sur cet intitulé exact)'; }
  const T = new Map(); team.forEach(y => cc(y.competences_cles).forEach(s => { const k = norm(s); if (!T.has(k)) T.set(k, { l: s, n: 0 }); T.get(k).n++; }));
  const K = new Map(cc(c.skills).map(s => [norm(s), s]));
  const shared = [...K.keys()].filter(k => T.has(k)).map(k => K.get(k)), brings = [...K.keys()].filter(k => !T.has(k)).map(k => K.get(k)), lacks = [...T.entries()].filter(([k]) => !K.has(k)).sort((a, b) => b[1].n - a[1].n).map(([, v]) => v.l + (v.n > 1 ? ' (' + v.n + ')' : ''));
  const chips = (L, k) => L.length ? L.map(s => `<span class="eb-chip ${k}">${esc(s)}</span>`).join('') : '<span class="eb-mut">—</span>';
  const note = [...card.querySelectorAll('p, div')].reverse().find(x => /Information déclarative/.test(x.textContent) && x.children.length < 3);
  const html = `<div id="eb-team" class="eb-team"><h4>Comparaison avec l’équipe en poste</h4><p class="eb-mut">${team.length} collaborateur(s) actif(s) ${esc(base)}, d’après leurs competences_cles.</p><div><b>Compétences partagées avec l’équipe</b>${chips(shared, 'g')}</div><div><b>Compétences du candidat absentes de l’équipe</b>${chips(brings, 'b')}</div><div><b>Compétences de l’équipe que le candidat ne déclare pas</b>${chips(lacks.slice(0, 12), 'w')}</div></div>`;
  if (note) note.insertAdjacentHTML('beforebegin', html); else card.insertAdjacentHTML('beforeend', html + '<p class="eb-mut">Information déclarative issue de la candidature, à confirmer en entretien : elle ne remplace pas l’évaluation humaine.</p>');
}
const fromSite = c => !!c.consent || /Site carri|Espace candidat|Careers|Portail/i.test(c.source || '') || (c.history && c.history[0] && /Site carri|Candidat/i.test(c.history[0].by || ''));
function rgpdInfo(c) {
  const d0 = ok(c.consent) ? String(c.consent).slice(0, 10) : String(c.dateCand || '').slice(0, 10);
  const ds = [String(c.dateCand || '').slice(0, 10), ...(c.history || []).map(h => String(h.at || '').slice(0, 10)), ...(c.msgs || []).map(m => String(m.at || '').slice(0, 10))].filter(ok).sort();
  const last = ds.length ? ds[ds.length - 1] : d0, until = ok(last) ? addY(last, 2) : null;
  return { site: fromSite(c), d0, last, until, over: until && until < TODAY() };
}
function rgpd(main, c) {
  if (main.querySelector('#eb-rgpd')) return; const r = rgpdInfo(c);
  const html = `<section id="eb-rgpd" class="card eb-rg${r.over ? ' over' : ''}" aria-label="Données personnelles (RGPD)"><header><h3>Données personnelles (RGPD)</h3>${r.over ? '<span class="eb-badge">Conservation dépassée – à supprimer</span>' : ''}</header>
  <dl><div><dt>${r.site ? 'Consentement donné le' : 'Candidature ajoutée par la RH le'}</dt><dd>${fr(r.d0)}</dd></div><div><dt>Dernier contact</dt><dd>${fr(r.last)}</dd></div><div><dt>Données conservées jusqu’au</dt><dd class="${r.over ? 'n' : ''}"><b>${fr(r.until)}</b></dd></div></dl>
  <p>Durée recommandée par la CNIL – référentiel recrutement : 2 ans après le dernier contact avec le candidat (candidature, dernier changement d’étape ou dernier message).${r.site ? '' : ' Candidature saisie par la RH : la même règle s’applique à partir de la date d’ajout.'} Aucune suppression automatique dans ce prototype.</p></section>`;
  const tabs = main.querySelector('.tabs'); const first = tabs && tabs.parentElement ? [...tabs.parentElement.children].find(x => x !== tabs && x.matches('.grid, div, section')) : null;
  const coord = [...main.querySelectorAll('h2, h3')].find(x => /Coordonnées et situation/.test(x.textContent)); const grid = coord && coord.closest('.grid, .g2, .cols');
  if (grid) grid.insertAdjacentHTML('afterend', html); else if (first) first.insertAdjacentHTML('beforebegin', html); else if (tabs) tabs.insertAdjacentHTML('afterend', html);
}
function candPage(main) {
  if (S().view !== 'cand') return; const c = CD(S().id); if (!c) return;
  const tab = S().tab || 'profil'; if (tab !== 'profil') return;
  if (!main.querySelector('[data-a="tab"][data-v="profil"]')) return;
  skills(main, c); rgpd(main, c);
}

/* ===== branchements ===== */
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-eb]'); if (!t) return; e.preventDefault(); if (t.dataset.eb === 'onbpdf') onbPdf(+t.dataset.id); });
let busy = false;
function onRender() {
  if (busy) return; busy = true;
  try {
    css(); if (!E() || !S()) return; if (candGuard()) return;
    if (!S().user || S().cmode) return;
    if (stamp()) { try { E().save(); } catch (e) {} setTimeout(() => { try { E().render(); } catch (e) {} }, 0); return; }
    const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
    onbBtn(main); if (REC.includes(S().view)) { kanban(main); published(main); stats(main); candPage(main); }
  } catch (err) { console.error('[EUNB]', err); } finally { busy = false; }
}
window.addEventListener('eun:render', () => setTimeout(onRender, 90));
new MutationObserver(() => { clearTimeout(onRender.t); onRender.t = setTimeout(() => { try { if (!S() || !S().user || S().cmode) return; const main = document.querySelector('main'); if (!main) return; onbBtn(main); if (REC.includes(S().view)) { kanban(main); published(main); } } catch (e) {} }, 140); }).observe(document.documentElement, { childList: true, subtree: true });
setTimeout(onRender, 500);
window.__EUNB = { rgpdInfo, onbPdf, delay, stamp };

function css() {
  if (document.getElementById('eb-css')) return; const s = document.createElement('style'); s.id = 'eb-css';
  s.textContent = `
body.eb-cm .rolep,body.eb-cm .ux-ms,body.eb-cm #eun-back,body.eb-cm .eun-ppt,body.eb-cm .eun-cop,body.eb-cm label.pers,body.eb-cm #persona,body.eb-cm [data-a="rolev"],body.eb-cm #dm-fab,body.eb-cm #dm-pane{display:none!important}
.eb-tag{display:inline-block;margin:0 0 6px;font-size:10.5px;font-weight:800;letter-spacing:.03em;color:#1F63C6;background:#EAF2FF;border-radius:6px;padding:2px 7px}.eb-tag.m{color:#6D28D9;background:#F1EAFE}
#eb-onbpdf{margin-left:10px}
.eb-st{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-top:14px}@media (max-width:900px){.eb-st{grid-template-columns:1fr}}.eb-st .card{padding:16px}.eb-st h3{margin:0 0 6px;font-size:15px}
.eb-mut{color:#5B6B80;font-size:12.5px;margin:0 0 10px}.eb-t{width:100%;border-collapse:collapse;font-size:13px}.eb-t th{text-align:left;font-size:11.5px;color:#52667F;border-bottom:1px solid #E3E9F1;padding:6px}.eb-t td{padding:7px 6px;border-bottom:1px solid #EEF2F7}
.eb-bar{height:8px;background:#E6EDF6;border-radius:9px;overflow:hidden;min-width:80px}.eb-bar i{display:block;height:100%;background:#1F63C6}
.eb-mc{display:grid;grid-template-columns:repeat(12,1fr);gap:6px;align-items:end;height:170px;padding-top:8px}.eb-mc>div{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;gap:4px}.eb-mc i{display:block;width:70%;min-height:2px;background:#1F63C6;border-radius:5px 5px 0 0}.eb-mc em{font-style:normal;font-size:11.5px;font-weight:700;color:#102A43}.eb-mc span{font-size:10.5px;color:#64748B}.eb-mc .fut i{background:#E3E9F1}
th.eb-dl small{font-weight:400;color:#64748B}
.eb-team{margin:12px 0;border-top:1px solid #EEF2F7;padding-top:12px}.eb-team h4{margin:0 0 4px;font-size:13.5px}.eb-team>div{margin:8px 0}.eb-team>div b{display:block;font-size:12px;color:#33475B;margin-bottom:5px}
.eb-chip{display:inline-block;margin:0 5px 5px 0;font-size:12px;font-weight:600;border-radius:7px;padding:3px 8px}.eb-chip.g{background:#E8F7EE;color:#166534}.eb-chip.b{background:#EAF2FF;color:#1D4ED8}.eb-chip.w{background:#FFF4E5;color:#9A5B00}
.eb-rg{padding:16px 18px;margin:14px 0;border-left:4px solid #1F63C6}.eb-rg.over{border-left-color:#B42318;background:#FFF7F6}.eb-rg header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}.eb-rg h3{margin:0;font-size:15px}
.eb-rg dl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0 8px}@media (max-width:700px){.eb-rg dl{grid-template-columns:1fr}}.eb-rg dt{font-size:11.5px;font-weight:700;color:#52667F;text-transform:uppercase;letter-spacing:.03em}.eb-rg dd{margin:3px 0 0;font-size:15px}.eb-rg dd.n{color:#B42318}.eb-rg p{margin:0;font-size:12.5px;color:#52667F}
.eb-badge{background:#B42318;color:#fff;font-weight:800;font-size:12px;border-radius:999px;padding:4px 10px}
`;
  document.head.appendChild(s);
}
})();
