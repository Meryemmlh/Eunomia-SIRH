/* =====================================================================
   Eunomia HR · Portail candidat
   Barre de navigation (le menu latéral n'était plus visible), déconnexion,
   tableau de bord personnel (profil complété, prochain entretien, alertes),
   offres sauvegardées et alertes emploi, messagerie avec le recruteur,
   entretiens (agenda .ics, préparation, demande d'autre créneau),
   préférences de recherche et export de mes données (RGPD).
   ===================================================================== */
(function () {
'use strict';
if (window.__CX_LOADED) return; window.__CX_LOADED = true;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const isC = () => { try { return !!S().cmode; } catch (e) { return false; } };
const mine = () => DB().cands.filter(c => c.email == S().cmode);
const offre = id => (DB().offres || []).find(o => o.id == id);
const TODAY = () => new Date().toISOString().slice(0, 10);
const fr = d => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
const frS = d => d ? new Date(d).toLocaleDateString('fr-FR') : '';
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const svg = (d, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = { star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z', bell: 'M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0', mail: 'M4 6h16v12H4zM4 7l8 6 8-6', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', chk: 'M5 12l4 4 10-10', out: 'M15 4h4v16h-4M10 16l4-4-4-4M14 12H3', dl: 'M12 3v12M7 10l5 5 5-5M4 19h16', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' };
const P = () => { const d = DB(); d.cportal = d.cportal || {}; const k = S().cmode; const p = d.cportal[k] = d.cportal[k] || {}; p.fav = p.fav || []; p.alerts = p.alerts || []; p.prefs = p.prefs || { mail: true, sms: false, news: false }; p.extra = p.extra || { dispo: '', mobilite: '', pretention: '', linkedin: '', contrat: 'CDI' }; p.prep = p.prep || {}; return p; };
const st = { favOnly: false, alertForm: false, comp: null, slot: null };
const me = () => mine()[0] || null;

/* ---------- navigation ---------- */
function nav() {
  const h = document.querySelector('header.top'); if (!h) return;
  h.querySelectorAll('.cx-nav,.cx-brand,.cx-out').forEach(x => x.remove());
  const items = [...document.querySelectorAll('aside [data-a="cnav"].nv')].map(b => ({ v: b.dataset.v, l: (b.querySelector('span') || b).textContent.trim(), n: (b.querySelector('.nb') || {}).textContent || '' }));
  if (!items.length) return;
  const cv = S().cv || 'home';
  h.insertAdjacentHTML('afterbegin', `<span class="cx-brand"><i>E</i><span>Eunomia <b>Carrières</b></span></span><nav class="cx-nav" aria-label="Espace candidat">${items.map(i => `<button type="button" class="${cv === i.v ? 'on' : ''}" data-a="cnav" data-v="${i.v}"${cv === i.v ? ' aria-current="page"' : ''}>${esc(i.l)}${i.n ? `<em>${esc(i.n)}</em>` : ''}</button>`).join('')}</nav>`);
  h.insertAdjacentHTML('beforeend', `<button type="button" class="cx-out" data-cx="logout" title="Se déconnecter">${svg(IC.out, 15)}<span>Se déconnecter</span></button>`);
}

/* ---------- calculs ---------- */
function completeness() {
  const c = me(), p = P(), pj = c && c.pj && c.pj.cv, items = [['Téléphone', c && c.tel], ['CV', mine().some(x => (x.pj && x.pj.cv) || x.cvUrl || !x.internalId)], ['Compétences', c && (c.skills || []).length], ['Disponibilité', p.extra.dispo], ['Mobilité géographique', p.extra.mobilite], ['Prétentions salariales', p.extra.pretention], ['Profil LinkedIn ou portfolio', p.extra.linkedin]];
  const done = items.filter(x => x[1]).length; return { pct: Math.round((2 + done) / (2 + items.length) * 100), miss: items.filter(x => !x[1]).map(x => x[0]) };
}
const upcoming = () => mine().flatMap(c => (c.entretiens || []).filter(i => i.date >= TODAY()).map(i => ({ c, i }))).sort((a, b) => (a.i.date + a.i.heure).localeCompare(b.i.date + b.i.heure));
const matches = a => (DB().offres || []).filter(o => o.statut === 'Ouverte' && (!a.q || norm(o.titre + ' ' + (o.skills || []).join(' ') + ' ' + (o.description || '')).includes(norm(a.q))) && (!a.lieu || o.lieu === a.lieu) && (!a.contrat || o.contrat === a.contrat));

/* ---------- accueil ---------- */
function home(main) {
  const hero = main.querySelector('.hello'); if (!hero) return;
  const k = completeness(), up = upcoming()[0], p = P(), nA = p.alerts.reduce((a, x) => a + matches(x).filter(o => !mine().some(c => c.offreId == o.id)).length, 0);
  hero.insertAdjacentHTML('afterend', `<div class="cx-home">
  <section class="card cx-c"><header><span class="cx-i">${svg(IC.user)}</span><b>Mon profil</b></header><div class="cx-gauge"><div style="--p:${k.pct}"><span>${k.pct} %</span></div><p>${k.pct >= 100 ? 'Profil complet : les recruteurs ont toutes les informations utiles.' : 'À compléter : ' + esc(k.miss.slice(0, 3).join(', ')) + (k.miss.length > 3 ? '…' : '') + '.'}</p></div><button type="button" class="btn sm ghost" data-a="cnav" data-v="profil">Compléter mon profil</button></section>
  <section class="card cx-c"><header><span class="cx-i">${svg(IC.cal)}</span><b>Prochain entretien</b></header>${up ? `<p class="cx-big">${esc(fr(up.i.date).replace(/^./, x => x.toUpperCase()))} à ${esc(up.i.heure)}</p><p class="cx-m">${esc(up.i.label)} · ${esc(up.i.type)} · ${esc(up.i.duree)} min<br>${esc((offre(up.c.offreId) || {}).titre || '')}</p><div class="cx-row"><button type="button" class="btn sm" data-cx="ics" data-id="${up.c.id}:${up.i.id}">${svg(IC.cal, 14)} Ajouter à mon agenda</button><button type="button" class="btn sm ghost" data-cx="prep" data-id="${up.c.id}:${up.i.id}">Préparer</button></div>` : '<p class="cx-m">Aucun entretien planifié pour le moment.</p>'}</section>
  <section class="card cx-c"><header><span class="cx-i">${svg(IC.bell)}</span><b>Alertes et favoris</b></header><p class="cx-big">${nA} offre${nA > 1 ? 's' : ''} pour vous</p><p class="cx-m">${p.alerts.length} alerte${p.alerts.length > 1 ? 's' : ''} emploi · ${p.fav.length} offre${p.fav.length > 1 ? 's' : ''} sauvegardée${p.fav.length > 1 ? 's' : ''}</p><button type="button" class="btn sm ghost" data-a="cnav" data-v="offres">Voir les offres</button></section></div>`);
  stars(main);
}

/* ---------- offres : favoris et alertes ---------- */
function stars(main) {
  const p = P();
  main.querySelectorAll('[data-a="cjob"]').forEach(b => {
    if (b.classList.contains('seeall')) return; const id = +b.dataset.id; if (!id) return; const row = b.closest('.jx-t') ? b.closest('.jx-t').parentElement : (b.closest('li, article') || b.parentElement); if (!row || row.querySelector('.cx-star') || row.closest('[data-cxid]')) return;
    const on = p.fav.includes(id); row.classList.add('cx-row-j'); row.dataset.cxid = id;
    row.insertAdjacentHTML('beforeend', `<button type="button" class="cx-star ${on ? 'on' : ''}" data-cx="fav" data-id="${id}" aria-pressed="${on}" aria-label="${on ? 'Retirer des favoris' : 'Sauvegarder l’offre'}" title="${on ? 'Retirer des favoris' : 'Sauvegarder l’offre'}">${svg(IC.star, 18)}</button>`);
    if (st.favOnly && !on && S().cv === 'offres') row.style.display = 'none';
  });
}
function offres(main) {
  if (S().f && S().f.cjob) { stars(main); return; }
  const p = P(), lieux = [...new Set((DB().offres || []).map(o => o.lieu))].sort(), host = main.querySelector('.hello') || main.firstElementChild; if (!host) return;
  host.insertAdjacentHTML('afterend', `<section class="card cx-al"><div class="cx-alh"><div><b>Alertes emploi et offres sauvegardées</b><small>Recevez les nouvelles offres qui vous correspondent et retrouvez vos favoris.</small></div><span class="cx-sp"></span><button type="button" class="btn sm ${st.favOnly ? '' : 'ghost'}" data-cx="favonly" aria-pressed="${st.favOnly}">${svg(IC.star, 14)} Mes favoris (${p.fav.length})</button><button type="button" class="btn sm" data-cx="alertform">${svg(IC.bell, 14)} Créer une alerte</button></div>
  ${st.alertForm ? `<div class="cx-af"><label><span>Mots-clés</span><input data-cxf="q" placeholder="Ex. : comptable, Python, recrutement"></label><label><span>Lieu</span><select data-cxf="lieu"><option value="">Tous les lieux</option>${lieux.map(l => `<option>${esc(l)}</option>`).join('')}</select></label><label><span>Contrat</span><select data-cxf="contrat"><option value="">Tous</option><option>CDI</option><option>CDD</option><option>Alternance</option><option>Stage</option></select></label><label><span>Fréquence</span><select data-cxf="freq"><option value="jour">Chaque jour</option><option value="semaine">Chaque semaine</option></select></label><div class="cx-row"><button type="button" class="btn sm ghost" data-cx="alertform">Annuler</button><button type="button" class="btn sm" data-cx="alertsave">Enregistrer l’alerte</button></div></div>` : ''}
  ${p.alerts.length ? `<ul class="cx-alist">${p.alerts.map((a, i) => { const m = matches(a); return `<li><span class="cx-i sm">${svg(IC.bell, 14)}</span><div><b>${esc(a.q || 'Toutes les offres')}</b><small>${esc(a.lieu || 'Tous les lieux')} · ${esc(a.contrat || 'tous contrats')} · e-mail ${a.freq === 'semaine' ? 'hebdomadaire' : 'quotidien'}</small></div><span class="cx-sp"></span><span class="cx-cnt">${m.length} offre${m.length > 1 ? 's' : ''}</span><button type="button" class="btn sm ghost" data-cx="alertdel" data-id="${i}">Supprimer</button></li>`; }).join('')}</ul>` : ''}</section>`);
  stars(main);
}

/* ---------- candidatures : messagerie et entretiens ---------- */
function cands(main) {
  main.querySelectorAll('[data-a="cWithdraw"]').forEach(w => {
    const card = w.closest('.card'); if (!card || card.querySelector('.cx-tools')) return; const c = DB().cands.find(x => x.id == w.dataset.id); if (!c) return;
    const ups = (c.entretiens || []).filter(i => i.date >= TODAY()), msgs = (c.msgs || []).slice().sort((a, b) => String(a.at).localeCompare(String(b.at)));
    const tgt = w.parentElement && w.parentElement !== card ? w.parentElement : w;
    tgt.insertAdjacentHTML('beforebegin', `<div class="cx-tools">${ups.length ? `<div class="cx-itv"><b>Mes entretiens à venir</b>${ups.map(i => `<div class="cx-irow"><span class="cx-i sm">${svg(IC.cal, 14)}</span><div><b>${esc(i.label)} · ${esc(i.type)}</b><small>${esc(fr(i.date))} à ${esc(i.heure)} · ${esc(i.duree)} min${(P().prep[c.id + ':' + i.id] || []).length ? ' · préparation ' + P().prep[c.id + ':' + i.id].length + '/6' : ''}</small></div><span class="cx-sp"></span>${i.type === 'visio' ? `<button type="button" class="btn sm ghost" data-cx="visio" data-id="${c.id}:${i.id}">Rejoindre la visio</button>` : ''}<button type="button" class="btn sm ghost" data-cx="ics" data-id="${c.id}:${i.id}">${svg(IC.cal, 14)} Agenda</button><button type="button" class="btn sm ghost" data-cx="prep" data-id="${c.id}:${i.id}">Préparer</button><button type="button" class="btn sm ghost" data-cx="slot" data-id="${c.id}:${i.id}">Autre créneau</button></div>${st.slot === c.id + ':' + i.id ? `<div class="cx-comp"><label><span>Créneaux proposés et motif</span><textarea data-cxf="slotmsg" rows="2" placeholder="Ex. : je suis indisponible ce jour-là ; je peux le 4 ou le 5 décembre, après 14 h."></textarea></label><div class="cx-row"><button type="button" class="btn sm ghost" data-cx="slot" data-id="">Annuler</button><button type="button" class="btn sm" data-cx="slotsend" data-id="${c.id}:${i.id}">Envoyer la demande</button></div></div>` : ''}`).join('')}</div>` : ''}
    <details class="cx-thr" ${st.comp === c.id ? 'open' : ''}><summary data-cx="thr" data-id="${c.id}">${svg(IC.mail, 15)} Échanges avec le recruteur <em>${msgs.length}</em></summary><ol>${msgs.map(m => `<li class="${m.from === 'cand' ? 'me' : ''}"><small>${esc(m.by || '')} · ${frS(m.at)}</small><b>${esc(m.sujet || '')}</b><p>${esc(m.corps || '')}</p></li>`).join('') || '<li><p>Aucun message.</p></li>'}</ol>
    <div class="cx-comp"><label><span>Votre message</span><textarea data-cxf="msg" data-id="${c.id}" rows="3" placeholder="Une question sur le poste, le processus, vos disponibilités…"></textarea></label><div class="cx-row"><button type="button" class="btn sm" data-cx="send" data-id="${c.id}">${svg(IC.mail, 14)} Envoyer au recruteur</button></div></div></details></div>`);
  });
}

/* ---------- profil ---------- */
function profil(main) {
  if (main.querySelector('.cx-prof')) return; const p = P(), k = completeness(), cards = main.querySelectorAll('.card'); const anchor = cards[cards.length - 1] || main.lastElementChild; if (!anchor) return;
  anchor.insertAdjacentHTML('afterend', `<div class="cx-prof"><section class="card cx-c"><header><span class="cx-i">${svg(IC.user)}</span><b>Mes préférences de recherche</b></header><div class="cx-grid"><label><span>Disponibilité</span><select data-cxx="dispo"><option value="">— Choisir —</option>${['Immédiate', 'Sous 1 mois', 'Sous 2 mois', 'Sous 3 mois', 'Plus de 3 mois'].map(o => `<option${p.extra.dispo === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label><label><span>Mobilité géographique</span><input data-cxx="mobilite" value="${esc(p.extra.mobilite)}" placeholder="Ex. : Paris, Lyon, télétravail partiel"></label><label><span>Prétentions salariales (brut annuel)</span><input data-cxx="pretention" value="${esc(p.extra.pretention)}" placeholder="Ex. : 45 000 €"></label><label><span>Contrat recherché</span><select data-cxx="contrat">${['CDI', 'CDD', 'Alternance', 'Stage', 'Indifférent'].map(o => `<option${p.extra.contrat === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label><label class="w"><span>Profil LinkedIn ou portfolio</span><input data-cxx="linkedin" value="${esc(p.extra.linkedin)}" placeholder="https://"></label></div><div class="cx-row"><button type="button" class="btn sm" data-cx="extrasave">Enregistrer mes préférences</button></div></section>
  <section class="card cx-c"><header><span class="cx-i">${svg(IC.bell)}</span><b>Notifications et données</b></header><p class="cx-m">Profil complété à <b>${k.pct} %</b>.</p><label class="cx-ck"><input type="checkbox" data-cxp="mail" ${p.prefs.mail ? 'checked' : ''}> Recevoir les réponses et alertes par e-mail</label><label class="cx-ck"><input type="checkbox" data-cxp="sms" ${p.prefs.sms ? 'checked' : ''}> Recevoir un SMS de rappel la veille d’un entretien</label><label class="cx-ck"><input type="checkbox" data-cxp="news" ${p.prefs.news ? 'checked' : ''}> Être informé(e) des événements recrutement (forums, journées portes ouvertes)</label><div class="cx-row"><button type="button" class="btn sm ghost" data-cx="export">${svg(IC.dl, 14)} Télécharger mes données (JSON)</button></div><p class="cx-m sm">Droit à la portabilité (article 20 du RGPD) : l’export contient votre profil, vos candidatures, vos messages et vos préférences.</p></section></div>`);
}

/* ---------- actions ---------- */
function ics(c, i) {
  const o = offre(c.offreId) || {}, d = i.date.replace(/-/g, ''), [h, m] = String(i.heure || '09:00').split(':'), st0 = new Date(i.date + 'T' + h.padStart(2, '0') + ':' + (m || '00') + ':00'), en = new Date(st0.getTime() + (+i.duree || 60) * 6e4), f = x => x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0') + 'T' + String(x.getHours()).padStart(2, '0') + String(x.getMinutes()).padStart(2, '0') + '00';
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Eunomia//Carrieres//FR', 'BEGIN:VEVENT', 'UID:eun-itv-' + c.id + '-' + i.id + '@eunomia.fr', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(st0), 'DTEND:' + f(en), 'SUMMARY:' + i.label + ' · ' + (o.titre || 'Eunomia'), 'LOCATION:' + (i.type === 'visio' ? 'Visioconférence (lien envoyé par e-mail)' : i.type === 'téléphonique' ? 'Appel téléphonique' : (o.lieu || 'Eunomia')), 'DESCRIPTION:Entretien ' + i.type + ' pour le poste ' + (o.titre || '') + '.', 'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Rappel entretien', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const b = new Blob([txt], { type: 'text/calendar' }); if (window.__EUN_SAVE) window.__EUN_SAVE('Entretien_' + d + '.ics', b); toast('Invitation ajoutée : ouvrez le fichier .ics pour l’enregistrer dans votre agenda.');
}
const PREP = ['Relire l’offre et noter trois missions clés', 'Préparer deux exemples concrets de réussite (méthode STAR)', 'Se renseigner sur Eunomia et son secteur', 'Préparer trois questions pour le recruteur', 'Vérifier l’heure, le lieu ou le lien de visio', 'Avoir son CV et ses prétentions en tête'];
function prepModal(key) {
  const [cid, iid] = key.split(':'), c = DB().cands.find(x => x.id == cid), i = c && (c.entretiens || []).find(x => x.id == iid); if (!i) return; const done = P().prep[key] || [], o = offre(c.offreId) || {};
  document.getElementById('cx-modal') && document.getElementById('cx-modal').remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="cx-modal" role="dialog" aria-modal="true" aria-label="Préparer mon entretien"><div class="cx-mb"><header><b>Préparer mon entretien</b><small>${esc(i.label)} · ${esc(fr(i.date))} à ${esc(i.heure)} · ${esc(o.titre || '')}</small><button type="button" class="cx-x" data-cx="close" aria-label="Fermer">×</button></header><div class="cx-mc"><ul class="cx-chk">${PREP.map((t, n) => `<li><label><input type="checkbox" data-cxprep="${esc(key)}" data-n="${n}" ${done.includes(n) ? 'checked' : ''}> ${esc(t)}</label></li>`).join('')}</ul>
  <div class="cx-tips"><b>Ce qui sera évalué</b><p>${(o.skills || []).length ? 'Compétences attendues : ' + esc(o.skills.join(', ')) + '. ' : ''}${i.type === 'visio' ? 'En visio : testez votre caméra et votre micro 10 minutes avant, choisissez un endroit calme et éclairé.' : i.type === 'téléphonique' ? 'Au téléphone : isolez-vous, gardez votre CV sous les yeux et souriez, cela s’entend.' : 'Sur place : prévoyez d’arriver 10 minutes en avance avec une pièce d’identité.'}</p><p>Le processus de recrutement d’Eunomia est fondé sur des critères objectifs : aucune décision n’est prise par un outil automatique.</p></div></div></div></div>`);
  document.querySelector('#cx-modal .cx-x').focus();
}
function act(a, id, el) {
  const p = P();
  switch (a) {
    case 'logout': try { sessionStorage.removeItem('eun_auth'); } catch (e) {} S().cmode = null; S().cv = null; E().render(); toast('Vous êtes déconnecté(e) de l’espace candidat.'); break;
    case 'fav': { const n = +id, i = p.fav.indexOf(n); if (i >= 0) p.fav.splice(i, 1); else p.fav.push(n); save(); toast(i >= 0 ? 'Offre retirée de vos favoris.' : 'Offre sauvegardée dans vos favoris.'); E().render(); break; }
    case 'thr': st.comp = st.comp == id ? null : +id; E().render(); setTimeout(() => { const t = document.querySelector(`[data-cxf="msg"][data-id="${id}"]`); if (t) t.focus(); }, 30); break;
    case 'favonly': st.favOnly = !st.favOnly; E().render(); break;
    case 'alertform': st.alertForm = !st.alertForm; E().render(); break;
    case 'alertsave': { const f = k => (document.querySelector(`[data-cxf="${k}"]`) || {}).value || ''; const a2 = { q: f('q').trim(), lieu: f('lieu'), contrat: f('contrat'), freq: f('freq') || 'jour', at: new Date().toISOString() }; p.alerts.push(a2); st.alertForm = false; save(); toast('Alerte créée : ' + matches(a2).length + ' offre(s) correspondent déjà.'); E().render(); break; }
    case 'alertdel': p.alerts.splice(+id, 1); save(); toast('Alerte supprimée.'); E().render(); break;
    case 'send': { const c = DB().cands.find(x => x.id == id), ta = document.querySelector(`[data-cxf="msg"][data-id="${id}"]`), t = ta ? ta.value.trim() : ''; if (!t) return toast('Écrivez votre message.', 'n'); c.msgs = c.msgs || []; const o = offre(c.offreId) || {}; c.msgs.push({ at: new Date().toISOString(), tpl: 'Message candidat', sujet: 'Message de ' + c.prenom + ' ' + c.nom + ' · ' + (o.titre || ''), corps: t, by: c.prenom + ' ' + c.nom, from: 'cand', lu: false }); (c.history = c.history || []).push({ at: new Date().toISOString(), txt: 'Message reçu du candidat via le portail', by: c.prenom + ' ' + c.nom }); st.comp = c.id; save(); toast('Message envoyé au recruteur.'); E().render(); break; }
    case 'ics': { const [cid, iid] = id.split(':'), c = DB().cands.find(x => x.id == cid), i = c && (c.entretiens || []).find(x => x.id == iid); if (i) ics(c, i); break; }
    case 'prep': prepModal(id); break;
    case 'close': { const m = document.getElementById('cx-modal'); if (m) m.remove(); E().render(); break; }
    case 'visio': toast('Le lien de visioconférence s’ouvre 10 minutes avant l’entretien (démonstration).', 'i'); break;
    case 'slot': st.slot = id || null; E().render(); break;
    case 'slotsend': { const [cid, iid] = id.split(':'), c = DB().cands.find(x => x.id == cid), i = c && (c.entretiens || []).find(x => x.id == iid), ta = document.querySelector('[data-cxf="slotmsg"]'), t = ta ? ta.value.trim() : ''; if (!t) return toast('Indiquez vos disponibilités.', 'n'); c.msgs = c.msgs || []; c.msgs.push({ at: new Date().toISOString(), tpl: 'Demande de report', sujet: 'Demande d’un autre créneau · ' + i.label + ' du ' + frS(i.date), corps: t, by: c.prenom + ' ' + c.nom, from: 'cand', lu: false }); st.slot = null; st.comp = c.id; save(); toast('Demande envoyée : le recruteur vous proposera un nouveau créneau.'); E().render(); break; }
    case 'extrasave': document.querySelectorAll('[data-cxx]').forEach(x => { p.extra[x.dataset.cxx] = x.value.trim(); }); mine().forEach(c => { if (p.extra.pretention) c.pretention = p.extra.pretention; if (p.extra.dispo) c.dispo = p.extra.dispo; }); save(); toast('Préférences enregistrées : elles sont visibles par les recruteurs.'); E().render(); break;
    case 'export': { const data = { exporte_le: new Date().toISOString(), email: S().cmode, candidatures: mine().map(c => ({ id: c.id, offre: (offre(c.offreId) || {}).titre, date: c.dateCand, etape: c.stage, entretiens: (c.entretiens || []).map(i => ({ libelle: i.label, type: i.type, date: i.date, heure: i.heure })), messages: c.msgs || [], competences: c.skills, telephone: c.tel })), preferences: p }; const b = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); if (window.__EUN_SAVE) window.__EUN_SAVE('Mes_donnees_Eunomia.json', b); toast('Export de vos données téléchargé.'); break; }
  }
}
document.addEventListener('click', e => { const t = e.target.closest('[data-cx]'); if (!t || !isC()) return; e.preventDefault(); try { act(t.dataset.cx, t.dataset.id || '', t); } catch (err) { console.error('[CX]', err); } });
document.addEventListener('change', e => {
  const t = e.target; if (!isC() || !t.matches) return;
  if (t.matches('[data-cxp]')) { P().prefs[t.dataset.cxp] = t.checked; save(); toast('Préférence enregistrée.'); }
  if (t.matches('[data-cxprep]')) { const k = t.dataset.cxprep, n = +t.dataset.n, p = P(), a = p.prep[k] = p.prep[k] || []; const i = a.indexOf(n); if (t.checked && i < 0) a.push(n); if (!t.checked && i >= 0) a.splice(i, 1); save(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('cx-modal')) act('close'); });
function onRender() {
  try {
    document.documentElement.toggleAttribute('data-cx', isC());
    if (!isC()) { document.querySelectorAll('.cx-nav,.cx-brand,.cx-out').forEach(x => x.remove()); return; }
    css(); nav(); const main = document.querySelector('main') ; if (!main) return; main.querySelectorAll('.cx-home,.cx-al,.cx-prof,.cx-tools').forEach(x => x.remove()); const v = S().cv || 'home';
    if (v === 'home') home(main); else if (v === 'offres') offres(main); else if (v === 'cands') cands(main); else if (v === 'profil') profil(main); else stars(main);
  } catch (err) { console.error('[CX]', err); }
}
window.addEventListener('eun:render', () => setTimeout(onRender, 0));
if (window.__EUN) setTimeout(onRender, 0);
function css() {
  if (document.getElementById('cx-css')) return; const s = document.createElement('style'); s.id = 'cx-css';
  s.textContent = `
html[data-cx] header.top{gap:14px;flex-wrap:wrap}
.cx-brand{display:inline-flex;align-items:center;gap:8px;color:#fff;font:600 16px system-ui,-apple-system,'Segoe UI',sans-serif;white-space:nowrap}.cx-brand i{width:30px;height:30px;border-radius:8px;background:#1F63C6;color:#FFC72C;display:grid;place-items:center;font-style:normal;font-weight:800}.cx-brand b{color:#FFC72C;font-weight:700}
.cx-nav{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center;gap:2px;overflow-x:auto;scrollbar-width:none;flex:1 1 auto;min-width:0}.cx-nav::-webkit-scrollbar{display:none}
.cx-nav button{width:auto!important;margin:0!important;flex:none;border:0;background:transparent;color:#D5E1F2;font:600 13.5px system-ui,-apple-system,'Segoe UI',sans-serif;padding:9px 13px;border-radius:9px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.cx-nav button:hover{background:rgba(255,255,255,.1);color:#fff}.cx-nav button.on{background:#fff;color:#0F2A4C}.cx-nav em{font-style:normal;font-size:11px;background:#FFC72C;color:#0F2A4C;border-radius:9px;padding:0 6px;font-weight:800}
.cx-out{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;border-radius:9px;padding:7px 12px;font:600 13px system-ui,-apple-system,'Segoe UI',sans-serif;cursor:pointer}.cx-out:hover{background:rgba(255,255,255,.1)}
html[data-cx] header.top .rolep{display:none!important}
@media (max-width:900px){.cx-out span{display:none}.cx-brand span{display:none}}
.cx-home{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:0 0 18px}@media (max-width:1000px){.cx-home{grid-template-columns:1fr}}
.cx-c{display:flex;flex-direction:column;gap:10px;padding:18px!important}.cx-c header{display:flex;align-items:center;gap:10px}.cx-c header b{font-size:15px;color:#0F2A4C}
.cx-i{flex:none;width:34px;height:34px;border-radius:10px;background:#EEF4FD;color:#1F63C6;display:grid;place-items:center}.cx-i.sm{width:28px;height:28px;border-radius:8px}
.cx-big{font-size:18px;font-weight:700;color:#0F2A4C;margin:0}.cx-m{font-size:13px;color:#52667F;margin:0;line-height:1.5}.cx-m.sm{font-size:11.5px}
.cx-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.cx-sp{flex:1}
.cx-gauge{display:flex;align-items:center;gap:14px}.cx-gauge>div{flex:none;width:64px;height:64px;border-radius:50%;background:conic-gradient(#1F63C6 calc(var(--p)*1%),#E3EAF3 0);display:grid;place-items:center}.cx-gauge>div span{width:50px;height:50px;border-radius:50%;background:#fff;display:grid;place-items:center;font-weight:800;font-size:13px;color:#0F2A4C}.cx-gauge p{margin:0;font-size:13px;color:#52667F}
.cx-al{padding:16px 18px!important;margin:0 0 16px;display:flex;flex-direction:column;gap:12px}.cx-alh{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.cx-alh>div{display:flex;flex-direction:column}.cx-alh small{color:#52667F;font-size:12.5px}
.cx-af{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:10px;align-items:end;background:#F5F9FF;border:1px dashed #BFD3F2;border-radius:12px;padding:12px}.cx-af label,.cx-grid label,.cx-comp label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:#33475B}.cx-af input,.cx-af select,.cx-grid input,.cx-grid select,.cx-comp textarea{height:38px;border:1px solid #D8E3F0;border-radius:9px;padding:0 10px;font:inherit;font-size:13px;background:#fff}.cx-comp textarea{height:auto;padding:8px 10px;resize:vertical}.cx-af .cx-row{grid-column:1/-1;justify-content:flex-end}@media (max-width:800px){.cx-af{grid-template-columns:1fr}}
.cx-alist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.cx-alist li{display:flex;align-items:center;gap:10px;border:1px solid #E1E9F3;border-radius:10px;padding:8px 12px}.cx-alist li>div{display:flex;flex-direction:column}.cx-alist small{font-size:12px;color:#52667F}.cx-cnt{font-size:12px;font-weight:700;color:#15803D;background:#E7F6EC;border-radius:999px;padding:2px 9px}
.cx-row-j{position:relative}.cx-star{border:0;background:transparent;color:#B8C4D4;cursor:pointer;width:36px;height:36px;border-radius:50%;display:inline-grid;place-items:center;flex:none;margin-left:6px}.cx-star:hover{background:#FFF7DB;color:#D9A100}.cx-star.on{color:#E0A526}.cx-star.on svg{fill:#FFC72C}
.cx-tools{display:flex;flex-direction:column;gap:10px;margin:12px 0}
.cx-itv{border:1px solid #DCE6F3;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;background:#FBFDFF}.cx-itv>b{font-size:13px;color:#0F2A4C}.cx-irow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cx-irow>div{display:flex;flex-direction:column;min-width:180px}.cx-irow small{font-size:12px;color:#52667F;text-transform:none}
.cx-thr{border:1px solid #DCE6F3;border-radius:12px;background:#fff}.cx-thr summary{cursor:pointer;padding:10px 12px;font-weight:600;font-size:13.5px;color:#1F63C6;display:flex;align-items:center;gap:8px;list-style:none}.cx-thr summary::-webkit-details-marker{display:none}.cx-thr summary em{font-style:normal;font-size:11px;background:#EEF4FD;border-radius:9px;padding:0 7px}
.cx-thr ol{list-style:none;margin:0;padding:0 12px;display:flex;flex-direction:column;gap:8px;max-height:320px;overflow:auto}.cx-thr li{background:#F3F6FA;border-radius:12px 12px 12px 4px;padding:8px 12px;max-width:85%}.cx-thr li.me{align-self:flex-end;background:#E6F0FD;border-radius:12px 12px 4px 12px}.cx-thr li small{display:block;font-size:11px;color:#64748B}.cx-thr li b{font-size:12.5px}.cx-thr li p{margin:2px 0 0;font-size:13px;line-height:1.45}
.cx-comp{padding:10px 12px;display:flex;flex-direction:column;gap:8px}.cx-comp .cx-row{justify-content:flex-end}
.cx-prof{display:grid;grid-template-columns:3fr 2fr;gap:14px;margin-top:16px}@media (max-width:1000px){.cx-prof{grid-template-columns:1fr}}
.cx-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.cx-grid .w{grid-column:1/-1}.cx-ck{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:#33475B}.cx-ck input{margin-top:2px}
#cx-modal{position:fixed;inset:0;z-index:9200;background:rgba(10,24,44,.55);display:flex;align-items:center;justify-content:center;padding:16px}.cx-mb{background:#fff;border-radius:16px;width:min(760px,100%);max-height:calc(100dvh - 32px);overflow:auto;box-shadow:0 24px 60px rgba(0,0,0,.3)}.cx-mb header{display:flex;flex-direction:column;gap:2px;padding:16px 50px 12px 18px;border-bottom:1px solid #E1EAF6;position:relative}.cx-mb header b{font-size:17px;color:#0F2A4C}.cx-mb header small{color:#52667F;font-size:12.5px}.cx-x{position:absolute;top:12px;right:12px;border:0;background:#EEF2F6;width:34px;height:34px;border-radius:50%;font-size:21px;cursor:pointer}
.cx-mc{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:16px 18px}@media (max-width:700px){.cx-mc{grid-template-columns:1fr}}.cx-chk{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.cx-chk label{display:flex;gap:8px;font-size:13.5px;align-items:flex-start;line-height:1.4}.cx-chk input{margin-top:3px;width:16px;height:16px}.cx-tips{background:#F5F9FF;border-radius:12px;padding:12px 14px;font-size:13px;color:#33475B;line-height:1.5}.cx-tips p{margin:6px 0 0}`;
  document.head.appendChild(s);
}
})();
