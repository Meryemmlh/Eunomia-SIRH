/* =====================================================================
   Eunomia HR · ATS (Applicant Tracking System)
   Onglet « ATS » du Recrutement : toutes les candidatures de toutes les
   offres dans un même espace, avec liste filtrable et triable, actions
   groupées, Kanban multi-offres en glisser-déposer, fiche candidat
   latérale (profil, CV, évaluations, historique, échanges), messagerie
   reliée au portail candidat avec modèles, sources et entonnoir.
   Périmètre : RH sur toutes les offres, manager sur ses offres.
   ===================================================================== */
(function () {
'use strict';
if (window.__ATS_LOADED) return; window.__ATS_LOADED = true;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const me = () => S().user, role = () => (me() || {}).profil_acces;
const nmU = u => u ? (u.prenom || '') + ' ' + (u.nom || '') : '';
const TODAY = () => new Date().toISOString().slice(0, 10);
const frS = d => d ? new Date(String(d).length <= 10 ? d + 'T12:00:00' : d).toLocaleDateString('fr-FR') : '—';
const days = d => d ? Math.max(0, Math.round((Date.now() - new Date(String(d).slice(0, 10) + 'T12:00:00')) / 864e5)) : 0;
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const STAGES = ['Nouvelle candidature', 'Préqualification', 'Entretien RH', 'Entretien manager', 'Offre', 'Recruté', 'Intégré', 'Refusé'];
const ACTIVE = STAGES.slice(0, 5), SLA = { 'Nouvelle candidature': 3, 'Préqualification': 5, 'Entretien RH': 7, 'Entretien manager': 7, 'Offre': 5 };
const svg = (d, s = 15) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const B = (l, a, id = '', cls = '', x = '') => `<button type="button" class="at-btn ${cls}" data-at="${a}"${id !== '' ? ` data-id="${esc(id)}"` : ''} ${x}>${l}</button>`;
const TPL = {
  ack: ['Accusé de réception', 'Votre candidature : {poste}', 'Bonjour {prenom},\n\nNous avons bien reçu votre candidature au poste de {poste} et vous en remercions. Notre équipe l’étudie avec attention et reviendra vers vous sous 10 jours.\n\nL’équipe recrutement Eunomia'],
  itv: ['Invitation à un entretien', 'Entretien pour le poste de {poste}', 'Bonjour {prenom},\n\nVotre profil a retenu notre attention. Nous vous proposons un entretien pour le poste de {poste}. Merci de nous indiquer vos disponibilités sur les prochains jours ouvrés.\n\nL’équipe recrutement Eunomia'],
  info: ['Demande de complément', 'Votre candidature : {poste}', 'Bonjour {prenom},\n\nAfin de poursuivre l’étude de votre candidature au poste de {poste}, pourriez-vous nous préciser votre disponibilité et vos prétentions salariales ?\n\nL’équipe recrutement Eunomia'],
  ref1: ['Refus après étude du dossier', 'Votre candidature : {poste}', 'Bonjour {prenom},\n\nNous vous remercions de l’intérêt porté à Eunomia. Après étude attentive, nous ne donnerons pas suite à votre candidature au poste de {poste}, d’autres profils correspondant davantage à nos besoins actuels. Avec votre accord, nous conservons votre dossier pour de futures opportunités.\n\nL’équipe recrutement Eunomia'],
  ref2: ['Refus après entretien', 'Suite à notre entretien · {poste}', 'Bonjour {prenom},\n\nMerci pour le temps que vous nous avez consacré lors de nos échanges pour le poste de {poste}. Nous avons choisi de poursuivre avec un autre profil, dont l’expérience correspond plus précisément au poste. Nous restons à votre disposition pour un retour détaillé.\n\nL’équipe recrutement Eunomia'],
  off: ['Proposition d’embauche', 'Proposition pour le poste de {poste}', 'Bonjour {prenom},\n\nNous avons le plaisir de vous annoncer que votre candidature au poste de {poste} a été retenue. Vous trouverez notre proposition dans votre espace candidat ; nous restons disponibles pour en échanger.\n\nL’équipe recrutement Eunomia']
};
const MOTIFS = ['Compétences techniques insuffisantes', 'Expérience insuffisante pour le poste', 'Prétentions hors budget', 'Disponibilité incompatible', 'Profil retenu sur un autre candidat', 'Candidat désisté', 'Poste pourvu ou gelé'];
const st = { on: false, v: 'list', q: '', off: '', stg: 'act', src: '', sort: 'last', dir: -1, sel: new Set(), open: null, tpl: '', bulkTpl: '', motif: '', drag: null, mf: 'unread' };

const offre = id => (DB().offres || []).find(o => o.id == id);
const inScope = c => { const r = role(); if (r === 'RH_ADMIN') return true; if (r !== 'MANAGER') return false; const o = offre(c.offreId); return !!o && (o.managerId == me().id || (o.equipe || []).includes(me().id)); };
const all = () => (DB().cands || []).filter(c => !c.internalId || true).filter(inScope);
const lastMove = c => { const h = (c.history || []).filter(x => x.stage === c.stage); return h.length ? h[h.length - 1].at : c.dateCand; };
const lastContact = c => { const m = (c.msgs || []).map(x => x.at).sort().pop(); return m || lastMove(c); };
const unread = c => (c.msgs || []).filter(m => m.from === 'cand' && !m.lu).length;
const late = c => ACTIVE.includes(c.stage) && days(lastMove(c)) > (SLA[c.stage] || 7);
const fill = (t, c) => t.replace(/\{prenom\}/g, c.prenom || '').replace(/\{nom\}/g, c.nom || '').replace(/\{poste\}/g, (offre(c.offreId) || {}).titre || 'ce poste');
const stars = n => '★★★★★'.slice(0, Math.max(0, Math.min(5, Math.round(n || 0)))) + '☆☆☆☆☆'.slice(0, 5 - Math.max(0, Math.min(5, Math.round(n || 0))));
const ini = c => ((c.prenom || '')[0] || '') + ((c.nom || '')[0] || '');
const stg = c => c.collabId && !c.internalId && c.stage === 'Recruté' ? 'Intégré' : c.stage;
const stCls = s => ({ 'Nouvelle candidature': 'n', 'Préqualification': 'p', 'Entretien RH': 'e', 'Entretien manager': 'e', 'Offre': 'o', 'Recruté': 'ok', 'Intégré': 'ok', 'Refusé': 'ko' })[s] || '';

function filtered() {
  const q = norm(st.q);
  let L = all().filter(c => (!st.off || c.offreId == st.off) && (!st.src || c.source === st.src) && (st.stg === 'all' || (st.stg === 'act' ? ACTIVE.includes(c.stage) : st.stg === 'late' ? late(c) : st.stg === 'msg' ? unread(c) : stg(c) === st.stg)) && (!q || norm(c.prenom + ' ' + c.nom + ' ' + c.email + ' ' + (c.skills || []).join(' ') + ' ' + (c.tags || []).join(' ') + ' ' + ((offre(c.offreId) || {}).titre || '')).includes(q)));
  const K = { name: c => norm(c.nom + c.prenom), off: c => norm((offre(c.offreId) || {}).titre), stage: c => STAGES.indexOf(c.stage), src: c => norm(c.source), rate: c => c.rating || 0, days: c => days(lastMove(c)), last: c => lastContact(c) || '', date: c => c.dateCand || '' }[st.sort] || (c => c.dateCand);
  return L.sort((a, b) => { const x = K(a), y = K(b); return (x > y ? 1 : x < y ? -1 : 0) * st.dir; });
}
function move(c, stage, motif) {
  if (!c || c.stage === stage) return; if (stage === 'Refusé' && !motif) return false;
  c.stage = stage; (c.history = c.history || []).push({ at: TODAY(), stage, by: nmU(me()) }); if (motif) c.motifRefus = motif; return true;
}
function sendMsg(c, sujet, corps, tpl) { (c.msgs = c.msgs || []).push({ at: new Date().toISOString(), tpl: tpl || 'Message', sujet, corps, by: nmU(me()), from: 'rh' }); }

/* ---------- vues ---------- */
function kpis() {
  const A = all(), act = A.filter(c => ACTIVE.includes(c.stage)), wk = A.filter(c => days(c.dateCand) <= 7), lt = act.filter(late), um = A.reduce((a, c) => a + unread(c), 0);
  const hired = A.filter(c => c.stage === 'Recruté'), tth = hired.map(c => { const h = (c.history || []).find(x => x.stage === 'Recruté'); return h ? Math.max(0, Math.round((new Date(h.at) - new Date(c.dateCand)) / 864e5)) : null; }).filter(x => x !== null);
  const conv = A.length ? Math.round(A.filter(c => ['Entretien RH', 'Entretien manager', 'Offre', 'Recruté'].includes(c.stage) || (c.history || []).some(h => /Entretien/.test(h.stage))).length / A.length * 100) : 0;
  return [['Candidatures actives', act.length, 'act', ''], ['Reçues sur 7 jours', wk.length, 'all', ''], ['En retard de traitement', lt.length, 'late', lt.length ? 'w' : 'o'], ['Messages candidats non lus', um, 'msg', um ? 'n' : 'o'], ['Délai moyen d’embauche', tth.length ? Math.round(tth.reduce((a, b) => a + b, 0) / tth.length) + ' j' : '—', 'Recruté', ''], ['Taux de passage en entretien', conv + ' %', 'all', '']];
}
function view() {
  const K = kpis(), offs = [...new Set(all().map(c => c.offreId))].map(offre).filter(Boolean).sort((a, b) => a.titre.localeCompare(b.titre)), srcs = [...new Set(all().map(c => c.source).filter(Boolean))].sort();
  return `<div class="at">
  <div class="at-head"><div><b>ATS · suivi des candidatures</b><span>${role() === 'RH_ADMIN' ? 'Toutes les offres de l’entreprise' : 'Les offres dont vous êtes responsable'} · ${all().length} candidatures · les décisions restent humaines, aucun score automatique.</span></div></div>
  <div class="at-kpis">${K.map(([l, v, f, k]) => `<button type="button" class="at-k ${k}" data-at="kpi" data-id="${esc(f)}"><small>${esc(l)}</small><b>${esc(v)}</b></button>`).join('')}</div>
  <div class="at-bar"><div class="at-seg">${[['list', 'Liste', 'M4 6h16M4 12h16M4 18h16'], ['kanban', 'Kanban', 'M4 4h5v16H4zM10 4h5v10h-5zM16 4h4v13h-4z'], ['inbox', 'Messagerie', 'M4 6h16v12H4zM4 7l8 6 8-6'], ['src', 'Sources et entonnoir', 'M4 4h16l-6 8v6l-4 2v-8z']].map(([k, l, i]) => `<button type="button" class="${st.v === k ? 'on' : ''}" data-at="v" data-id="${k}">${svg(i, 14)} ${esc(l)}${k === 'inbox' && all().reduce((a, c) => a + unread(c), 0) ? ` <em>${all().reduce((a, c) => a + unread(c), 0)}</em>` : ''}</button>`).join('')}</div>
  ${st.v === 'list' || st.v === 'kanban' ? `<input data-atf="q" value="${esc(st.q)}" placeholder="Nom, e-mail, compétence, tag…" aria-label="Rechercher">
  <select data-atf="off" aria-label="Offre"><option value="">Toutes les offres</option>${offs.map(o => `<option value="${o.id}"${st.off == o.id ? ' selected' : ''}>${esc(o.titre)} · ${esc(o.statut)}</option>`).join('')}</select>
  <select data-atf="stg" aria-label="Étape"><option value="act"${st.stg === 'act' ? ' selected' : ''}>Étapes en cours</option><option value="all"${st.stg === 'all' ? ' selected' : ''}>Toutes les étapes</option><option value="late"${st.stg === 'late' ? ' selected' : ''}>En retard de traitement</option><option value="msg"${st.stg === 'msg' ? ' selected' : ''}>Avec message non lu</option>${STAGES.map(s => `<option value="${esc(s)}"${st.stg === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
  <select data-atf="src" aria-label="Source"><option value="">Toutes les sources</option>${srcs.map(s => `<option${st.src === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>` : ''}
  <span class="at-sp"></span>${B(svg('M12 3v12M7 10l5 5 5-5M4 19h16', 14) + ' Exporter', 'export', '', 'ghost')}${B('+ Ajouter un candidat', 'add')}</div>
  ${st.v === 'kanban' ? kanban() : st.v === 'inbox' ? inbox() : st.v === 'src' ? sources() : list()}</div>`;
}
function list() {
  const L = filtered(), sel = [...st.sel].filter(id => L.some(c => c.id == id)), th = (k, l) => `<th><button type="button" data-at="sort" data-id="${k}" class="${st.sort === k ? 'on' : ''}">${esc(l)}${st.sort === k ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`;
  return `${sel.length ? `<div class="at-bulk"><b>${sel.length} sélectionnée(s)</b><select data-atf="bulkStage" aria-label="Déplacer vers"><option value="">Déplacer vers…</option>${STAGES.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select><select data-atf="bulkTpl" aria-label="Modèle"><option value="">Envoyer un modèle…</option>${Object.entries(TPL).map(([k, t]) => `<option value="${k}"${st.bulkTpl === k ? ' selected' : ''}>${esc(t[0])}</option>`).join('')}</select>${B('Envoyer', 'bulksend', '', 'sm')}<input data-atf="bulkTag" placeholder="Ajouter un tag" aria-label="Tag">${B('Taguer', 'bulktag', '', 'sm ghost')}<span class="at-sp"></span>${B('Désélectionner', 'clear', '', 'sm ghost')}</div>` : ''}
  <div class="at-tw"><table class="at-tbl"><thead><tr><th class="at-cb"><input type="checkbox" data-at-all ${sel.length && sel.length === L.length ? 'checked' : ''} aria-label="Tout sélectionner"></th>${th('name', 'Candidat')}${th('off', 'Offre')}${th('stage', 'Étape')}${th('src', 'Source')}${th('rate', 'Évaluation')}${th('days', 'Dans l’étape')}${th('last', 'Dernier échange')}<th></th></tr></thead><tbody>
  ${L.slice(0, 200).map(c => { const o = offre(c.offreId) || {}, d = days(lastMove(c)), u = unread(c); return `<tr class="${st.open == c.id ? 'on' : ''}"><td class="at-cb"><input type="checkbox" data-at-sel="${c.id}" ${st.sel.has(c.id) ? 'checked' : ''} aria-label="Sélectionner ${esc(c.prenom + ' ' + c.nom)}"></td><td><button type="button" class="at-who" data-at="open" data-id="${c.id}"><span class="at-av">${esc(ini(c))}</span><span><b>${esc(c.prenom + ' ' + c.nom)}</b><small>${esc(c.email || '')}${(c.tags || []).length ? ' · ' + esc(c.tags.join(', ')) : ''}</small></span>${u ? `<em class="at-un" title="Message non lu">${u}</em>` : ''}</button></td><td>${esc(o.titre || '—')}<small>${esc(o.lieu || '')}</small></td><td>${stg(c) === 'Intégré' ? `<span class="at-stg ok" style="display:inline-flex;align-items:center;padding:0 12px">Intégré</span>` : `<select class="at-stg ${stCls(c.stage)}" data-at-stage="${c.id}" aria-label="Étape">${STAGES.filter(s => s !== 'Intégré').map(s => `<option value="${esc(s)}"${c.stage === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>`}</td><td>${esc(c.source || '—')}</td><td class="at-st">${stars(c.rating)}</td><td><span class="at-d ${late(c) ? 'late' : ''}">${d} j</span></td><td>${frS(lastContact(c))}</td><td>${B('Ouvrir', 'open', c.id, 'sm ghost')}</td></tr>`; }).join('') || '<tr><td colspan="9" class="at-mut">Aucune candidature pour ces filtres.</td></tr>'}</tbody></table></div>${L.length > 200 ? `<p class="at-mut">200 premières lignes affichées sur ${L.length} : affinez les filtres.</p>` : ''}`;
}
function kanban() {
  const L = filtered(), cols = st.stg === 'all' || STAGES.includes(st.stg) ? STAGES : ACTIVE;
  return `<p class="at-mut">Faites glisser une carte vers une autre colonne. Un refus demande un motif.</p><div class="at-kb">${cols.map(s => { const C = L.filter(c => stg(c) === s); return `<section class="at-col ${stCls(s)}" data-at-drop="${esc(s)}"><header><b>${esc(s)}</b><em>${C.length}</em></header><div class="at-cards">${C.map(c => { const o = offre(c.offreId) || {}; return `<article class="at-card ${late(c) ? 'late' : ''}" draggable="true" data-at-drag="${c.id}" tabindex="0"><div class="at-ct"><span class="at-av sm">${esc(ini(c))}</span><button type="button" data-at="open" data-id="${c.id}"><b>${esc(c.prenom + ' ' + c.nom)}</b></button>${unread(c) ? `<em class="at-un">${unread(c)}</em>` : ''}</div><small>${esc(o.titre || '')} · ${esc(c.source || '')}</small><div class="at-cm"><span class="at-st">${stars(c.rating)}</span><span class="at-d ${late(c) ? 'late' : ''}">${days(lastMove(c))} j</span></div></article>`; }).join('') || '<div class="at-empty">Aucune carte</div>'}</div></section>`; }).join('')}</div>`;
}
function inbox() {
  const L = all().filter(c => (c.msgs || []).some(m => m.from === 'cand')).map(c => ({ c, m: (c.msgs || []).filter(m => m.from === 'cand').sort((a, b) => String(b.at).localeCompare(String(a.at)))[0] })).filter(x => st.mf === 'all' || unread(x.c)).sort((a, b) => String(b.m.at).localeCompare(String(a.m.at)));
  return `<div class="at-bar sm"><div class="at-seg">${[['unread', 'Non lus'], ['all', 'Tous les échanges']].map(([k, l]) => `<button type="button" class="${st.mf === k ? 'on' : ''}" data-at="mf" data-id="${k}">${l}</button>`).join('')}</div><span class="at-mut">Messages envoyés par les candidats depuis le portail Eunomia Carrières.</span></div>
  <div class="at-inbox">${L.map(({ c, m }) => `<button type="button" class="at-msg ${unread(c) ? 'un' : ''}" data-at="open" data-id="${c.id}"><span class="at-av">${esc(ini(c))}</span><span><b>${esc(c.prenom + ' ' + c.nom)}</b><small>${esc((offre(c.offreId) || {}).titre || '')} · ${esc(c.stage)}</small><span class="at-mp">${esc(m.corps || '').slice(0, 160)}</span></span><span class="at-mt">${frS(m.at)}${unread(c) ? `<em class="at-un">${unread(c)}</em>` : ''}</span></button>`).join('') || '<p class="at-mut">Aucun message.</p>'}</div>`;
}
function sources() {
  const A = all(), by = {}; A.forEach(c => { const s = c.source || 'Non renseignée'; const x = by[s] = by[s] || { n: 0, itv: 0, hire: 0 }; x.n++; if ((c.history || []).some(h => /Entretien/.test(h.stage)) || /Entretien|Offre|Recruté/.test(c.stage)) x.itv++; if (c.stage === 'Recruté') x.hire++; });
  const rows = Object.entries(by).sort((a, b) => b[1].n - a[1].n), max = Math.max(1, ...rows.map(r => r[1].n));
  const reached = s => A.filter(c => STAGES.indexOf(c.stage) >= STAGES.indexOf(s) && c.stage !== 'Refusé' || (c.history || []).some(h => h.stage === s)).length;
  const F = ACTIVE.concat(['Recruté']).map(s => [s, reached(s)]), fm = Math.max(1, F[0][1]);
  return `<div class="at-two"><section class="at-panel"><h3>Performance des sources</h3><table class="at-tbl sm"><thead><tr><th>Source</th><th>Candidatures</th><th></th><th>Entretiens</th><th>Embauches</th><th>Taux d’entretien</th></tr></thead><tbody>${rows.map(([s, x]) => `<tr><td><b>${esc(s)}</b></td><td>${x.n}</td><td class="at-barc"><span style="width:${Math.round(x.n / max * 100)}%"></span></td><td>${x.itv}</td><td>${x.hire}</td><td>${Math.round(x.itv / x.n * 100)} %</td></tr>`).join('')}</tbody></table></section>
  <section class="at-panel"><h3>Entonnoir de recrutement</h3><div class="at-fun">${F.map(([s, n]) => `<div><span>${esc(s)}</span><i style="width:${Math.max(6, Math.round(n / fm * 100))}%"></i><b>${n}</b></div>`).join('')}</div><p class="at-mut">Nombre de candidatures ayant atteint chaque étape, toutes offres du périmètre.</p></section></div>`;
}
function drawer(c) {
  if (!c) { st.open = null; return ''; }
  const o = offre(c.offreId) || {}, msgs = (c.msgs || []).slice().sort((a, b) => String(a.at).localeCompare(String(b.at))), ev = (c.entretiens || []).filter(i => i.eval), i0 = STAGES.indexOf(stg(c));
  if (unread(c)) { c.msgs.forEach(m => { if (m.from === 'cand') m.lu = true; }); save(); }
  return `<div class="at-dr" role="dialog" aria-label="Candidature de ${esc(c.prenom + ' ' + c.nom)}"><header><span class="at-av lg">${esc(ini(c))}</span><div><b>${esc(c.prenom + ' ' + c.nom)}</b><small>${esc(o.titre || '')} · ${esc(o.lieu || '')} · candidature du ${frS(c.dateCand)} · ${esc(c.source || '')}</small></div><button type="button" class="at-x" data-at="close" aria-label="Fermer">×</button></header>
  <div class="at-dc">
  <ol class="at-step">${STAGES.slice(0, 7).map((s, i) => `<li class="${c.stage === 'Refusé' ? '' : i < i0 ? 'done' : i === i0 ? 'cur' : ''}"><button type="button" data-at="mv" data-id="${c.id}|${esc(s)}" title="Passer à : ${esc(s)}">${i < i0 && c.stage !== 'Refusé' ? '✓' : i + 1}</button><span>${esc(s)}</span></li>`).join('')}</ol>
  ${c.stage === 'Refusé' ? `<div class="at-warn">Candidature refusée${c.motifRefus ? ' · motif : ' + esc(c.motifRefus) : ''}.</div>` : `<div class="at-ref"><select data-atf="motif" aria-label="Motif de refus"><option value="">Motif de refus…</option>${MOTIFS.map(m => `<option${st.motif === m ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select>${B('Refuser', 'refuse', c.id, 'sm danger')}</div>`}
  <dl class="at-dl"><dt>E-mail</dt><dd>${esc(c.email || '—')}</dd><dt>Téléphone</dt><dd>${esc(c.tel || '—')}</dd><dt>Ville</dt><dd>${esc(c.ville || '—')}</dd><dt>Disponibilité</dt><dd>${esc(c.dispo || '—')}</dd><dt>Prétentions</dt><dd>${esc(c.pretention ? c.pretention + (/€|k/.test(String(c.pretention)) ? '' : ' €') : '—')}</dd><dt>Compétences</dt><dd>${(c.skills || []).map(s => `<span class="at-tag ${(o.skills || []).includes(s) ? 'm' : ''}">${esc(s)}</span>`).join(' ') || '—'}</dd><dt>Évaluation</dt><dd class="at-st">${stars(c.rating)}</dd><dt>CV et lettre</dt><dd><button type="button" class="at-btn sm ghost" data-a="pjGet" data-id="${c.id}" data-v="cv">CV</button> <button type="button" class="at-btn sm ghost" data-a="pjGet" data-id="${c.id}" data-v="lm">Lettre</button> <button type="button" class="at-btn sm link" data-at="fiche" data-id="${c.id}">Fiche complète →</button></dd><dt>Entretiens</dt><dd>${(c.entretiens || []).map(i => `<span class="at-tag">${esc(i.label || 'Entretien')} · ${frS(i.date)} ${esc(i.heure || '')}</span>`).join(' ') || '—'} <button type="button" class="at-btn sm" data-at="nmodal" data-id="inter:${c.id}">Planifier un entretien</button></dd>${['Offre', 'Recruté'].includes(c.stage) && !c.collabId ? `<dt>Proposition</dt><dd>${!c.offre ? `<span class="at-ofr"><label>Salaire brut mensuel <input type="number" data-atf="ofs" value="${Math.round(((o.salMin || 30000) + (o.salMax || 36000)) / 2 / 12 / 50) * 50}"></label><label>Début <input type="date" data-atf="ofd" value="${new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)}"></label>${B('Envoyer la proposition', 'ofsend', c.id, 'sm')}</span>` : `<span class="at-tag ${c.offre.statut === 'Acceptée' ? 'm' : ''}">${esc(c.offre.statut)} · ${(+c.offre.salaire || 0).toLocaleString('fr-FR')} € brut mensuel · début ${frS(c.offre.debut)}</span>${c.offre.statut !== 'Acceptée' ? ' ' + B('Enregistrer l’acceptation du candidat', 'ofok', c.id, 'sm') : ''}`}</dd>` : ''}${c.stage === 'Recruté' && !c.collabId && c.offre && c.offre.statut === 'Acceptée' ? `<dt>Intégration</dt><dd><button type="button" class="at-btn sm" data-at="nmodal" data-id="convert:${c.id}">Intégrer : créer le dossier et l’onboarding</button></dd>` : ''}${c.collabId ? `<dt>Onboarding</dt><dd><button type="button" class="at-btn sm" data-sx="onbpdf" data-id="${c.collabId}">Fiche d’onboarding (PDF)</button></dd>` : ''}</dl>
  ${ev.length ? `<h4>Évaluations d’entretien</h4>${ev.map(i => `<div class="at-ev"><b>${esc(i.label)} · ${frS(i.date)}</b>${(i.eval.crit || []).map(k => `<div class="at-crit"><span>${esc(k.l)}</span><i><u style="width:${(k.n || 0) * 20}%"></u></i><b>${k.n}/5</b></div>`).join('')}${i.eval.syn ? `<p>${esc(i.eval.syn)}</p>` : ''}${i.eval.reco ? `<small>Recommandation : ${esc(i.eval.reco)}</small>` : ''}</div>`).join('')}` : ''}
  <h4>Échanges <small>(visibles par le candidat dans son espace)</small></h4><ol class="at-thr">${msgs.map(m => `<li class="${m.from === 'cand' ? 'c' : 'r'}"><small>${esc(m.by || '')} · ${frS(m.at)}</small><b>${esc(m.sujet || '')}</b><p>${esc(m.corps || '')}</p></li>`).join('') || '<li class="r"><p>Aucun échange.</p></li>'}</ol>
  <div class="at-comp"><select data-atf="tpl" aria-label="Modèle de message"><option value="">Modèle de message…</option>${Object.entries(TPL).map(([k, t]) => `<option value="${k}"${st.tpl === k ? ' selected' : ''}>${esc(t[0])}</option>`).join('')}</select><input data-atf="subj" value="${esc(st.tpl ? fill(TPL[st.tpl][1], c) : '')}" placeholder="Objet"><textarea data-atf="body" rows="5" placeholder="Votre message au candidat">${esc(st.tpl ? fill(TPL[st.tpl][2], c) : '')}</textarea><div class="at-row">${B(svg('M22 2L11 13M22 2l-7 20-4-9-9-4z', 14) + ' Envoyer', 'send', c.id, 'sm')}</div></div>
  <h4>Historique</h4><ol class="at-hist">${(c.history || []).slice().reverse().map(h => `<li><b>${frS(String(h.at).slice(0, 10))}${window.__hT && window.__hT(h) ? ' ' + window.__hT(h) : ''}</b> · ${esc(h.stage || h.txt || '')}${h.by ? ' · ' + esc(h.by) : ''}${h.motif ? ' · motif : ' + esc(h.motif) : ''}</li>`).join('') || '<li>—</li>'}</ol>
  <h4>Notes internes</h4><textarea class="at-notes" data-atf="notes" data-id="${c.id}" rows="3" placeholder="Visible uniquement par l’équipe de recrutement">${esc(typeof c.notes === 'string' ? c.notes : '')}</textarea><div class="at-row">${B('Enregistrer la note', 'note', c.id, 'sm ghost')}</div>
  </div></div>`;
}

/* ---------- actions ---------- */
function exportCsv() {
  const L = filtered(), H = ['Prénom', 'Nom', 'E-mail', 'Téléphone', 'Offre', 'Lieu', 'Étape', 'Source', 'Évaluation', 'Date de candidature', 'Jours dans l’étape', 'Motif de refus', 'Tags'];
  const rows = L.map(c => { const o = offre(c.offreId) || {}; return [c.prenom, c.nom, c.email, c.tel, o.titre, o.lieu, c.stage, c.source, c.rating || '', c.dateCand, days(lastMove(c)), c.motifRefus || '', (c.tags || []).join(' ')]; });
  try { if (window.__IX_API && window.__IX_API.xlsx) { const b = window.__IX_API.xlsx(H, rows, 'Candidatures'); if (b && window.__EUN_SAVE) { window.__EUN_SAVE('ATS_candidatures_' + TODAY() + '.xlsx', b); return; } } } catch (e) {}
  const csv = '﻿' + [H, ...rows].map(r => r.map(x => '"' + String(x ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n');
  if (window.__EUN_SAVE) window.__EUN_SAVE('ATS_candidatures_' + TODAY() + '.csv', new Blob([csv], { type: 'text/csv' }));
}
const val = k => (document.querySelector(`#at-drawer [data-atf="${k}"]`) || document.querySelector(`#at-host [data-atf="${k}"]`) || {}).value || '';
function act(a, id) {
  switch (a) {
    case 'v': st.v = id; break;
    case 'kpi': if (id === 'msg') { st.v = 'inbox'; st.mf = 'unread'; } else { st.v = 'list'; st.stg = id; } break;
    case 'sort': if (st.sort === id) st.dir = -st.dir; else { st.sort = id; st.dir = id === 'name' || id === 'off' || id === 'stage' ? 1 : -1; } break;
    case 'open': st.open = +id; st.tpl = ''; st.motif = ''; break;
    case 'close': st.open = null; break;
    case 'mf': st.mf = id; break;
    case 'clear': st.sel.clear(); break;
    case 'add': { const b = document.querySelector('[data-a="rtab"][data-v="pipe"]'); st.on = false; if (b) b.click(); setTimeout(() => { const x = [...document.querySelectorAll('main button')].find(y => /Ajouter un candidat/.test(y.textContent) && !y.closest('#at-host')); if (x) x.click(); }, 120); return; }
    case 'fiche': st.on = false; try { E().go('cand', +id); } catch (e) {} return;
    case 'export': exportCsv(); return;
    case 'mv': { const [cid, s] = id.split('|'), c = DB().cands.find(x => x.id == cid); if (s === 'Refusé') return toast('Choisissez un motif puis cliquez sur Refuser.', 'i'); if (s === 'Intégré') { if (c.collabId) return; if (c.stage !== 'Recruté' || !c.offre || c.offre.statut !== 'Acceptée') return toast('Pour intégrer : proposition acceptée puis étape « Recruté ».', 'i'); return act('nmodal', 'convert:' + c.id); } if (move(c, s)) { save(); toast(c.prenom + ' ' + c.nom + ' : ' + s + '.'); } break; }
    case 'refuse': { const c = DB().cands.find(x => x.id == id), m = st.motif || val('motif'); if (!m) return toast('Choisissez un motif de refus.', 'n'); move(c, 'Refusé', m); st.motif = ''; st.tpl = /Entretien|Offre/.test((c.history || []).map(h => h.stage).join(' ')) ? 'ref2' : 'ref1'; save(); toast('Candidature refusée : un modèle de message de refus est prêt à être envoyé.'); break; }
    case 'send': { const c = DB().cands.find(x => x.id == id), s = val('subj').trim(), b = val('body').trim(); if (!b) return toast('Écrivez le message.', 'n'); sendMsg(c, s || 'Votre candidature', b, st.tpl ? TPL[st.tpl][0] : 'Message'); st.tpl = ''; save(); toast('Message envoyé à ' + c.prenom + ' : il le retrouve dans son espace candidat.'); break; }
    case 'nmodal': { const [t, cid] = id.split(':'); setTimeout(() => { S().modal = { t, id: +cid, cid: +cid, key: cid }; E().render(); }, 30); return; }
    case 'ofsend': { const c = DB().cands.find(x => x.id == id), sa = +val('ofs'), de = val('ofd'); if (!sa || !de) return toast('Salaire et date de début obligatoires.', 'n'); c.offre = { salaire: sa, debut: de, statut: 'Envoyée', at: TODAY(), by: nmU(me()) }; sendMsg(c, fill(TPL.off[1], c), fill(TPL.off[2], c), TPL.off[0]); (c.history = c.history || []).push({ at: TODAY(), txt: 'Proposition d’embauche envoyée', by: nmU(me()) }); save(); toast('Proposition envoyée : le candidat peut l’accepter depuis son espace.'); break; }
    case 'ofok': { const c = DB().cands.find(x => x.id == id); if (!c.offre) return; c.offre.statut = 'Acceptée'; c.offre.rep = TODAY(); (c.history = c.history || []).push({ at: TODAY(), txt: 'Proposition acceptée par le candidat', by: nmU(me()) }); if (c.stage === 'Offre') move(c, 'Recruté'); save(); toast('Proposition acceptée : ' + c.prenom + ' ' + c.nom + ' passe en « Recruté ». Vous pouvez l’intégrer.'); break; }
    case 'note': { const c = DB().cands.find(x => x.id == id), t = val('notes'); if (typeof c.notes !== 'object') c.notes = t; else c.notesTxt = t; save(); toast('Note enregistrée.'); break; }
    case 'bulksend': { const k = st.bulkTpl || val('bulkTpl'); if (!k) return toast('Choisissez un modèle.', 'n'); let n = 0; st.sel.forEach(cid => { const c = DB().cands.find(x => x.id == cid); if (c) { sendMsg(c, fill(TPL[k][1], c), fill(TPL[k][2], c), TPL[k][0]); n++; } }); save(); toast(n + ' message(s) « ' + TPL[k][0] + ' » envoyé(s).'); break; }
    case 'bulktag': { const t = val('bulkTag').trim(); if (!t) return toast('Saisissez un tag.', 'n'); st.sel.forEach(cid => { const c = DB().cands.find(x => x.id == cid); if (c) { c.tags = c.tags || []; if (!c.tags.includes(t)) c.tags.push(t); } }); save(); toast('Tag « ' + t + ' » ajouté.'); break; }
  }
  paint();
}
function field(el) {
  const k = el.getAttribute('data-atf'), v = el.value;
  if (k === 'q') { st.q = v; const p = el.selectionStart; paint(); const n = document.querySelector('#at-host [data-atf="q"]'); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} } return; }
  if (k === 'off' || k === 'src' || k === 'stg') { st[k] = v; paint(); return; }
  if (k === 'tpl') { st.tpl = v; paint(); const t = document.querySelector('#at-drawer [data-atf="body"]'); if (t) t.focus(); return; }
  if (k === 'motif') { st.motif = v; return; }
  if (k === 'bulkTpl') { st.bulkTpl = v; return; }
  if (k === 'bulkStage' && v) { if (v === 'Refusé') { toast('Le refus se fait candidat par candidat, avec un motif.', 'i'); paint(); return; } let n = 0; st.sel.forEach(cid => { if (move(DB().cands.find(x => x.id == cid), v)) n++; }); save(); toast(n + ' candidature(s) déplacée(s) vers « ' + v + ' ».'); paint(); }
}
function paint() {
  const h = document.getElementById('at-host'); let d = document.getElementById('at-drawer');
  if (!h) { if (d) d.remove(); return; }
  h.innerHTML = view();
  if (!st.open) { if (d) d.remove(); return; }
  const y = d && d.querySelector('.at-dc') ? d.querySelector('.at-dc').scrollTop : 0, same = d && d.dataset.id == st.open;
  if (!d) { d = document.createElement('div'); d.id = 'at-drawer'; document.body.appendChild(d); }
  d.dataset.id = st.open; d.innerHTML = drawer(DB().cands.find(c => c.id == st.open)); const dc = d.querySelector('.at-dc'); if (dc && same) dc.scrollTop = y;
}
document.addEventListener('click', e => { const r = e.target.closest && e.target.closest('[data-a="rtab"]'); if (r && st.on) st.on = false; }, true);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-at-tab]'); if (t) { e.preventDefault(); st.on = true; E().render(); return; }
  const b = e.target.closest('#at-host [data-at], #at-drawer [data-at]'); if (b) { e.preventDefault(); try { act(b.dataset.at, b.dataset.id || ''); } catch (err) { console.error('[ATS]', err); } }
});
document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('#at-host [data-atf="q"]')) field(t); });
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('#at-host, #at-drawer')) return;
  if (t.matches('[data-at-sel]')) { const id = +t.dataset.atSel; if (t.checked) st.sel.add(id); else st.sel.delete(id); paint(); return; }
  if (t.matches('[data-at-all]')) { const L = filtered(); if (t.checked) L.forEach(c => st.sel.add(c.id)); else st.sel.clear(); paint(); return; }
  if (t.matches('[data-at-stage]')) { const c = DB().cands.find(x => x.id == t.dataset.atStage); if (t.value === 'Refusé') { st.open = c.id; toast('Choisissez un motif de refus dans la fiche.', 'i'); paint(); return; } if (move(c, t.value)) { save(); toast(c.prenom + ' ' + c.nom + ' : ' + t.value + '.'); } paint(); return; }
  if (t.matches('[data-atf]') && t.getAttribute('data-atf') !== 'q') field(t);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && st.open && document.getElementById('at-host')) { st.open = null; paint(); } });
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('[data-at-drag]'); if (!c) return; st.drag = +c.dataset.atDrag; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(st.drag)); } catch (x) {} c.classList.add('drag'); });
document.addEventListener('dragend', e => { const c = e.target.closest && e.target.closest('[data-at-drag]'); if (c) c.classList.remove('drag'); document.querySelectorAll('.at-col.over').forEach(x => x.classList.remove('over')); });
document.addEventListener('dragover', e => { const col = e.target.closest && e.target.closest('[data-at-drop]'); if (!col || st.drag == null) return; e.preventDefault(); document.querySelectorAll('.at-col.over').forEach(x => x !== col && x.classList.remove('over')); col.classList.add('over'); });
document.addEventListener('drop', e => { const col = e.target.closest && e.target.closest('[data-at-drop]'); if (!col || st.drag == null) return; e.preventDefault(); const c = DB().cands.find(x => x.id == st.drag), s = col.dataset.atDrop; st.drag = null; if (s === 'Refusé') { st.open = c.id; toast('Choisissez un motif de refus.', 'i'); paint(); return; } if (move(c, s)) { save(); toast(c.prenom + ' ' + c.nom + ' : ' + s + '.'); } paint(); });

function onRender() {
  try {
    if (!E() || !S() || !S().user || S().cmode || S().view !== 'recrut' || !['RH_ADMIN', 'MANAGER'].includes(role())) { const dr = document.getElementById('at-drawer'); if (dr) dr.remove(); return; }
    const bar = document.querySelector('main [data-a="rtab"]') && document.querySelector('main [data-a="rtab"]').parentElement; if (!bar) return; css();
    if (!bar.querySelector('[data-at-tab]')) { const n = all().reduce((a, c) => a + unread(c), 0); bar.insertAdjacentHTML('afterbegin', `<button class="tab at-tab" data-at-tab="1" type="button">ATS${n ? ` <span class="kv-cnt">${n}</span>` : ''}</button>`); }
    const tab = bar.querySelector('[data-at-tab]'); tab.classList.toggle('on', st.on);
    if (st.on) bar.querySelectorAll('[data-a="rtab"]').forEach(b => b.classList.remove('on'));
    let host = document.getElementById('at-host');
    const sibs = []; let n = bar.nextElementSibling; while (n) { if (n.id !== 'at-host') sibs.push(n); n = n.nextElementSibling; }
    if (!st.on) { if (host) host.remove(); const dr = document.getElementById('at-drawer'); if (dr) dr.remove(); sibs.forEach(x => x.style.display = ''); return; }
    sibs.forEach(x => x.style.display = 'none');
    if (!host) { host = document.createElement('div'); host.id = 'at-host'; bar.after(host); }
    paint();
  } catch (err) { console.error('[ATS]', err); }
}
window.addEventListener('eun:render', () => setTimeout(onRender, 0));
const regBack = () => { if (!window.__EUN_BACK || !window.__EUN_BACK.reg) return setTimeout(regBack, 250); window.__EUN_BACK.reg(() => S().view === 'recrut' ? [st.on, st.v, st.open] : null, v => { if (!v) { st.on = false; return; } [st.on, st.v, st.open] = v; }); };
regBack();
window.__ATS_API = { open: () => { st.on = true; try { E().go('recrut'); } catch (e) {} } };
function css() {
  if (document.getElementById('at-css')) return; const s = document.createElement('style'); s.id = 'at-css';
  s.textContent = `
.ovl{z-index:9400!important}.at-tab{font-weight:700!important}.at-tab.on{color:#1F63C6!important}
#at-host{margin-top:14px}.at{display:flex;flex-direction:column;gap:14px;color:#102A43}
.at-head b{display:block;font-size:17px}.at-head span{font-size:12.5px;color:#52667F}
.at-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.at-k{display:flex;flex-direction:column;gap:3px;text-align:left;background:#fff;border:1px solid #DCE5F0;border-left:4px solid #1F63C6;border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit;color:inherit}.at-k:hover{box-shadow:0 6px 16px rgba(16,42,67,.08)}.at-k small{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#52667F}.at-k b{font-size:22px}.at-k.o{border-left-color:#15803D}.at-k.w{border-left-color:#D97706}.at-k.n{border-left-color:#B42318}.at-k.n b{color:#B42318}
.at-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.at-bar.sm{gap:12px}.at-sp{flex:1}.at-bar input,.at-bar select,.at-bulk select,.at-bulk input,.at-comp select,.at-comp input,.at-ref select{height:36px;border:1px solid #D8E3F0;border-radius:9px;padding:0 10px;font:inherit;font-size:13px;background:#fff;min-width:0}.at-bar input{min-width:220px;flex:1;max-width:320px}
.at-seg{display:inline-flex;border:1px solid #D8E3F0;border-radius:10px;overflow:hidden;background:#fff}.at-seg button{border:0;background:#fff;padding:8px 12px;font:600 13px inherit;font-family:inherit;color:#33475B;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.at-seg button+button{border-left:1px solid #D8E3F0}.at-seg button.on{background:#EEF4FD;color:#1F63C6}.at-seg em{font-style:normal;background:#B42318;color:#fff;border-radius:9px;font-size:10.5px;padding:0 6px}
.at-btn{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 13px;border-radius:9px;border:1px solid #1F63C6;background:#1F63C6;color:#fff;font:600 13px system-ui,-apple-system,'Segoe UI',sans-serif;cursor:pointer;white-space:nowrap}.at-btn.ghost{background:#fff;color:#1F63C6;border-color:#D8E3F0}.at-btn.sm{min-height:30px;padding:0 10px;font-size:12px}.at-btn.danger{background:#B42318;border-color:#B42318;color:#fff}.at-btn.link{border:0;background:none;color:#1F63C6;padding:0 4px}
.at-bulk{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#102A43;color:#fff;border-radius:12px;padding:8px 12px}.at-bulk .at-btn.ghost{background:transparent;color:#fff;border-color:rgba(255,255,255,.35)}
.at-tw{background:#fff;border:1px solid #DCE5F0;border-radius:14px;overflow:auto}.at-tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:980px}.at-tbl.sm{min-width:0}.at-tbl th{text-align:left;padding:10px 8px;border-bottom:1px solid #E1E9F3;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#52667F;background:#F8FAFD;position:sticky;top:0}.at-tbl th button{border:0;background:none;font:inherit;color:inherit;cursor:pointer;text-transform:inherit;letter-spacing:inherit;padding:0}.at-tbl th button.on{color:#1F63C6}
.at-tbl td{padding:8px;border-bottom:1px solid #EEF2F7;vertical-align:middle}.at-tbl td small{display:block;color:#64748B;font-size:11.5px}.at-tbl tr:hover td{background:#F7FAFE}.at-tbl tr.on td{background:#EEF4FD}.at-cb{width:34px;text-align:center}
.at-who{display:flex;align-items:center;gap:10px;border:0;background:none;padding:0;cursor:pointer;text-align:left;font:inherit;color:inherit}.at-who>span:nth-child(2){display:flex;flex-direction:column}.at-who small{font-size:11.5px;color:#64748B}
.at-av{flex:none;width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#DCE8FA,#C7D8F3);color:#174C9A;display:grid;place-items:center;font-weight:700;font-size:12px}.at-av.sm{width:26px;height:26px;font-size:10.5px}.at-av.lg{width:48px;height:48px;font-size:16px}
.at-un{font-style:normal;background:#B42318;color:#fff;border-radius:9px;font-size:10.5px;font-weight:700;padding:1px 6px;margin-left:4px}
.at-stg{height:30px;border-radius:999px;border:1px solid #D8E3F0;padding:0 8px;font:600 12px inherit;font-family:inherit;background:#F1F5FA}.at-stg.n{background:#EEF4FD;color:#1F63C6}.at-stg.p{background:#F3EEFD;color:#6D28D9}.at-stg.e{background:#FEF3E2;color:#B45309}.at-stg.o{background:#E7F6EC;color:#15803D}.at-stg.ok{background:#15803D;color:#fff}.at-stg.ko{background:#FDECEC;color:#B42318}
.at-st{color:#E0A526;letter-spacing:1px;white-space:nowrap}.at-d{font-weight:700;font-size:12px;color:#33475B}.at-d.late{color:#B42318}.at-d.late::after{content:" · en retard";font-weight:600}
.at-mut{color:#52667F;font-size:12.5px;margin:0}
.at-kb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(230px,1fr);gap:10px;overflow-x:auto;padding-bottom:6px}.at-col{background:#F3F6FA;border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:8px;min-height:240px;border:2px solid transparent}.at-col.over{border-color:#1F63C6;background:#EEF4FD}.at-col header{display:flex;justify-content:space-between;align-items:center;padding:4px 6px}.at-col header b{font-size:13px}.at-col header em{font-style:normal;font-size:12px;font-weight:700;color:#52667F;background:#fff;border-radius:9px;padding:0 8px}
.at-cards{display:flex;flex-direction:column;gap:8px;max-height:60vh;overflow:auto}.at-card{background:#fff;border:1px solid #DCE5F0;border-radius:10px;padding:9px 10px;cursor:grab;display:flex;flex-direction:column;gap:4px}.at-card.late{border-left:3px solid #B42318}.at-card.drag{opacity:.5}.at-card:focus-visible{outline:2px solid #1F63C6}.at-ct{display:flex;align-items:center;gap:8px}.at-ct button{border:0;background:none;padding:0;cursor:pointer;font:inherit;color:#102A43;text-align:left}.at-card small{color:#64748B;font-size:11.5px}.at-cm{display:flex;justify-content:space-between;font-size:12px}.at-empty{font-size:12px;color:#94A3B8;text-align:center;padding:14px 0;border:1px dashed #CBD5E1;border-radius:9px}
.at-inbox{display:flex;flex-direction:column;gap:6px}.at-msg{display:flex;gap:12px;align-items:flex-start;text-align:left;background:#fff;border:1px solid #DCE5F0;border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit;color:inherit}.at-msg.un{border-left:4px solid #1F63C6;background:#F8FBFF}.at-msg>span:nth-child(2){flex:1;display:flex;flex-direction:column;min-width:0}.at-msg small{font-size:11.5px;color:#64748B}.at-mp{font-size:13px;color:#33475B;margin-top:2px}.at-mt{font-size:12px;color:#64748B;white-space:nowrap}
.at-two{display:grid;grid-template-columns:3fr 2fr;gap:14px}@media (max-width:1100px){.at-two{grid-template-columns:1fr}}.at-panel{background:#fff;border:1px solid #DCE5F0;border-radius:14px;padding:14px 16px}.at-panel h3{margin:0 0 10px;font-size:14.5px}.at-barc{width:30%}.at-barc span{display:block;height:8px;border-radius:4px;background:linear-gradient(90deg,#1F63C6,#5B8DEF)}
.at-fun{display:flex;flex-direction:column;gap:8px}.at-fun>div{display:grid;grid-template-columns:150px 1fr 40px;align-items:center;gap:10px;font-size:12.5px}.at-fun i{display:block;height:22px;border-radius:6px;background:linear-gradient(90deg,#0F2A4C,#2F6FDB)}.at-fun b{text-align:right}
.at-dr{position:fixed;top:0;right:0;bottom:0;width:min(560px,100%);background:#fff;z-index:9300;box-shadow:-18px 0 40px rgba(10,24,44,.18);display:flex;flex-direction:column;animation:atIn .18s ease-out}@keyframes atIn{from{transform:translateX(30px);opacity:0}to{transform:none;opacity:1}}
.at-dr header{display:flex;gap:12px;align-items:center;padding:16px 18px;border-bottom:1px solid #E1EAF6}.at-dr header>div{flex:1;display:flex;flex-direction:column;min-width:0}.at-dr header b{font-size:17px}.at-dr header small{font-size:12px;color:#52667F}.at-x{border:0;background:#EEF2F6;width:36px;height:36px;border-radius:50%;font-size:22px;cursor:pointer}
.at-dc{flex:1;overflow:auto;padding:14px 18px 24px;display:flex;flex-direction:column;gap:10px}.at-dc h4{margin:10px 0 2px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:#52667F}.at-dc h4 small{text-transform:none;letter-spacing:0;font-weight:500}
.at-step{list-style:none;margin:0;padding:0;display:flex;gap:4px}.at-step li{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10.5px;text-align:center;color:#64748B}.at-step button{width:28px;height:28px;border-radius:50%;border:2px solid #CBD5E1;background:#fff;font:700 11.5px inherit;font-family:inherit;cursor:pointer;color:#64748B}.at-step li.done button{background:#15803D;border-color:#15803D;color:#fff}.at-step li.cur button{background:#1F63C6;border-color:#1F63C6;color:#fff}.at-step li.cur{color:#1F63C6;font-weight:700}
.at-ref{display:flex;gap:8px}.at-ref select{flex:1}.at-warn{background:#FDECEC;color:#8F1D15;border-radius:9px;padding:8px 11px;font-size:12.5px}
.at-dl{display:grid;grid-template-columns:110px 1fr;gap:6px 10px;margin:4px 0;font-size:13px}.at-dl dt{color:#64748B}.at-dl dd{margin:0}.at-tag{display:inline-block;font-size:11.5px;background:#F1F5FA;border-radius:6px;padding:1px 7px;margin:0 2px 2px 0}.at-tag.m{background:#E7F6EC;color:#15803D;font-weight:600}
.at-ev{border:1px solid #E1E9F3;border-radius:10px;padding:8px 10px;font-size:12.5px;display:flex;flex-direction:column;gap:4px}.at-ev p{margin:2px 0 0}.at-crit{display:grid;grid-template-columns:1fr 90px 30px;gap:8px;align-items:center}.at-crit i{display:block;height:6px;background:#EEF2F7;border-radius:3px;overflow:hidden}.at-crit u{display:block;height:100%;background:#1F63C6}
.at-thr{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.at-thr li{border-radius:12px;padding:8px 11px;max-width:90%;font-size:13px}.at-thr li.c{background:#F3F6FA;align-self:flex-start}.at-thr li.r{background:#E6F0FD;align-self:flex-end}.at-thr small{display:block;font-size:11px;color:#64748B}.at-thr p{margin:2px 0 0;white-space:pre-wrap}
.at-comp{display:flex;flex-direction:column;gap:6px;background:#F8FAFD;border:1px solid #E1E9F3;border-radius:12px;padding:10px}.at-comp textarea,.at-notes{border:1px solid #D8E3F0;border-radius:9px;padding:8px 10px;font:inherit;font-size:13px;resize:vertical}.at-row{display:flex;justify-content:flex-end;gap:8px}
.at-ofr{display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center}.at-ofr label{display:inline-flex;align-items:center;gap:4px;font-size:12px}.at-ofr input{height:30px;border:1px solid #D8E3F0;border-radius:7px;padding:0 6px;font:inherit;font-size:12.5px;width:120px}
.at-hist{list-style:none;margin:0;padding:0;font-size:12.5px;color:#33475B;display:flex;flex-direction:column;gap:3px}`;
  document.head.appendChild(s);
}
})();
