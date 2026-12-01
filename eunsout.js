/* =====================================================================
   Eunomia HR · Compléments pour les scénarios de soutenance
   Module A  Formation : demande d'inscription aux formations payantes,
             bilan annuel PDF, habilitations dans les alertes.
   Module B  Recrutement : étapes « Nouveau / Présélectionné / Entretien
             planifié / Intégré », passage automatique en « Entretien
             planifié » à la planification, fiche d'onboarding PDF.
   Module D  Administration : alertes dès la connexion (code couleur),
             visites médicales (R4624-16), organigramme filtrable par
             service, tableau de bord effectifs exporté en PDF.
   ===================================================================== */
(function () {
'use strict';
if (window.__SOUT) return;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const C = id => DB().collabs.find(c => c.id == id);
const me = () => S().user, role = () => (me() || {}).profil_acces, isRH = () => role() === 'RH_ADMIN', isMgr = () => role() === 'MANAGER';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = c => c ? (c.prenom || '') + ' ' + (c.nom || '') : '—';
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: nm(me()), a }); } catch (e) {} };
const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const D = s => new Date(String(s).slice(0, 10) + 'T12:00:00'), TODAY = () => iso(new Date());
const addD = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); }, addM = (s, n) => { const d = D(s); d.setMonth(d.getMonth() + n); return iso(d); };
const days = s => Math.round((D(s) - D(TODAY())) / 864e5);
const fr = s => s ? D(s).toLocaleDateString('fr-FR') : '—', frL = s => s ? D(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
const eur = n => (+n || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const isA = c => c && c.statut !== 'Sorti' && c.statut !== 'Inactif';
const SVC = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Comptabilité et finance', VENTES: 'Ventes', LOG: 'Logistique', DG: 'Direction générale' };
const yrs = (a, b) => a ? (D(b || TODAY()) - D(a)) / 31557600000 : 0;
const scope = () => DB().collabs.filter(isA).filter(c => isRH() || (isMgr() && c.id_manager == me().id));
const svg = (d, s = 15) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const DLI = 'M12 3v12M7 10l5 5 5-5M4 19h16';
const dl = (name, b) => { if (window.__EUN_SAVE) window.__EUN_SAVE(name, b); };

/* ===================== moteur PDF commun (A4 portrait) ===================== */
/* paraphe : tracé régulier calculé à partir du nom (même nom, même paraphe) */
function sigPath(name, x, y, w, h) {
  let sd = 0; for (const ch of String(name)) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => (sd = (sd * 1103515245 + 12345) >>> 0) / 4294967296;
  for (let i = 0; i < 6; i++) rnd(); const n = 5 + Math.floor(rnd() * 7), sl = .25 + rnd() * .5, pts = [[x, y + h * (.2 + rnd() * .5)]]; for (let i = 1; i <= n; i++) { const fx = i / n; pts.push([x + fx * w * (.7 + rnd() * .15) + (i % 2 ? -sl * 6 : 0), y + h * (.5 + (i % 2 ? -.5 : .45) * (.3 + rnd() * .7) * (1 - fx * sl))]); }
  pts.push([x + w * .9, y + h * .72], [x + w * .2, y + h * .95], [x + w, y + h * .82]);
  const d = [['M', pts[0][0], pts[0][1]]]; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, k = .2; d.push(['C', p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]]); }
  return d;
}
const sigWhen = at => { const s = String(at); if (s.length <= 10) return frL(s); const d = new Date(s); return isNaN(d) ? s : frL(s.slice(0, 10)) + ' à ' + String(d.getHours()).padStart(2, '0') + ' h ' + String(d.getMinutes()).padStart(2, '0'); };
const SIGNER = () => (DB().collabs || []).find(c => c.profil_acces === 'RH_ADMIN' && /DRH|Directeur|Directrice/i.test(c.intitule_poste || '') && c.statut !== 'Sorti') || C(1002) || me();
function pdfDoc(opt) {
  const X = window.__EUN_DECK; if (!X || !X.pdf) { toast('Moteur PDF indisponible.', 'w'); return null; }
  const E2 = X.E, PW = 595, PH = 842, M = 40, CW = PW - 2 * M, INK = '#0F2A4C', ACC = '#1F63C6', MUT = '#5B6B7F', LN = '#DDE3EA', pages = []; let pg, y;
  const t = (x, yy, w, h, s, o) => pg.els.push(E2.text(x, yy, w, h, String(s ?? ''), Object.assign({ s: 9, c: '#1F2937', v: 'm', wrap: false }, o || {})));
  const wrap = (s, size, w, b) => { const out = []; String(s ?? '').split('\n').forEach(par => { let line = ''; par.split(' ').forEach(wd => { const tt = line ? line + ' ' + wd : wd; if (X.tw(tt, size, b) > w && line) { out.push(line); line = wd; } else line = tt; }); out.push(line); }); return out; };
  const np = () => { pg = { bg: '#FFFFFF', els: [] }; pages.push(pg); pg.els.push(E2.rect(0, 0, PW, 6, ACC)); t(M, 16, 300, 12, opt.org || 'EUNOMIA SAS', { s: 8, b: true, c: INK }); t(PW - M - 260, 16, 260, 12, opt.title, { s: 8, c: MUT, a: 'r' }); y = 42; };
  const need = h => { if (y + h > PH - 50) np(); };
  np();
  pg.els.push(E2.rr(M, y, CW, 70, 8, INK)); t(M + 16, y + 12, CW - 32, 22, opt.title, { s: 17, b: true, c: '#FFFFFF' }); t(M + 16, y + 38, CW - 32, 14, opt.sub || '', { s: 9.5, c: '#D5E1F2' }); t(M + 16, y + 52, CW - 32, 12, 'Édité le ' + frL(TODAY()) + (me() ? ' par ' + nm(me()) : ''), { s: 8, c: '#AFC4E0' }); y += 86;
  (opt.sections || []).forEach(sec => {
    if (sec.h) { need(34); t(M, y, CW, 16, sec.h, { s: 12, b: true, c: INK }); pg.els.push(E2.line(M, y + 18, M + CW, y + 18, ACC, 1)); y += 26; }
    if (sec.kpis) { const n = sec.kpis.length, w = (CW - (n - 1) * 8) / n; need(58); sec.kpis.forEach((k, i) => { const x = M + i * (w + 8); pg.els.push(E2.rr(x, y, w, 50, 6, '#F3F6FA')); pg.els.push(E2.rect(x, y, 3, 50, k.c || ACC)); t(x + 10, y + 8, w - 16, 18, k.v, { s: 15, b: true, c: INK }); t(x + 10, y + 30, w - 16, 12, k.l, { s: 7.5, c: MUT }); }); y += 62; }
    if (sec.text) { wrap(sec.text, 9, CW).forEach(l => { need(13); t(M, y, CW, 13, l, { s: 9 }); y += 13; }); y += 6; }
    if (sec.bars) { const mx = Math.max(1, ...sec.bars.map(b => b[1])); sec.bars.forEach(([l, v, s2]) => { need(16); t(M, y, 150, 13, l, { s: 8.5 }); pg.els.push(E2.rr(M + 156, y + 3, Math.max(2, (CW - 230) * v / mx), 8, 2, sec.color || ACC)); t(M + CW - 70, y, 70, 13, s2 != null ? s2 : String(v), { s: 8.5, b: true, a: 'r' }); y += 16; }); y += 8; }
    if (sec.table) {
      const T = sec.table, n = T.head.length, ws = T.w || T.head.map(() => CW / n), xs = ws.reduce((a, w, i) => (a.push(i ? a[i - 1] + ws[i - 1] : M), a), []);
      const row = (cells, o = {}) => { const lines = cells.map((v, i) => wrap(v, 8, ws[i] - 8, o.b)); const h = Math.max(14, Math.max(...lines.map(l => l.length)) * 10 + 4); need(h); if (o.bg) pg.els.push(E2.rect(M, y, CW, h, o.bg)); lines.forEach((L, i) => L.forEach((l, j) => t(xs[i] + 4, y + 2 + j * 10, ws[i] - 8, 10, l, { s: 8, b: !!o.b, c: o.c || '#1F2937', a: (T.align || [])[i] || 'l' }))); y += h; pg.els.push(E2.line(M, y, M + CW, y, LN, .5)); };
      row(T.head, { b: true, bg: INK, c: '#FFFFFF' }); T.rows.forEach((r, i) => row(r, { bg: i % 2 ? '#F8FAFC' : null })); if (T.foot) row(T.foot, { b: true, bg: '#EEF4FD' }); y += 10;
    }
    if (sec.sign) { need(96); y += 6; const w = (CW - 20) / 2; sec.sign.forEach((s0, i) => { const so = typeof s0 === 'string' ? { l: s0 } : (s0 || {}), x = M + i * (w + 20); t(x, y, w, 12, so.l, { s: 8.5, b: true });
        pg.els.push(E2.rr(x, y + 16, w, 66, 4, '#FFFFFF', { l: so.who ? '#9DB4D6' : '#C9D1DC', lw: .7 }));
        if (so.who) { /* signature apposée : paraphe tracé à partir du nom, nom du signataire et horodatage */
          pg.els.push(E2.path(sigPath(so.who, x + 14, y + 22, Math.min(150, w - 28), 26), { l: '#1B2A6B', lw: 1.25, cap: 'rnd' }));
          t(x + 8, y + 52, w - 16, 11, so.who + (so.role ? ' · ' + so.role : ''), { s: 7.6, b: true, c: INK });
          t(x + 8, y + 64, w - 16, 10, (so.how || 'Signé électroniquement') + (so.at ? ' le ' + sigWhen(so.at) : ''), { s: 6.8, c: '#15803D' });
        } else t(x + 8, y + 70, w - 16, 10, so.wait || 'Date et signature', { s: 7, c: MUT }); }); y += 92; }
  });
  pages.forEach((p, i) => p.els.push(E2.line(M, PH - 34, PW - M, PH - 34, LN, .6), E2.text(M, PH - 28, CW - 80, 12, opt.foot || 'Eunomia SIRH · document généré automatiquement à partir des données du SIRH (démonstration, données fictives).', { s: 6.8, c: MUT, v: 't' }), E2.text(PW - M - 70, PH - 28, 70, 12, 'Page ' + (i + 1) + ' / ' + pages.length, { s: 6.8, c: MUT, a: 'r', v: 't' })));
  return X.pdf(pages, { w: PW, h: PH });
}
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_');

/* ===================== données de démonstration complémentaires ===================== */
function seed() {
  const d = DB(); if (!d || !d.collabs) return; d.sout = d.sout || {};
  if (!d.sout.hab) { d.sout.hab = 1; try { const sst = (d.habs || []).find(h => h.nom === 'SST'); if (sst) { if (!sst.pop.includes('IT')) sst.pop.push('IT'); if (!sst.pop.includes('VENTES')) sst.pop.push('VENTES'); const add = (cid, inDays) => { if (!d.hrec.some(r => r.collabId == cid && r.habId == sst.id)) d.hrec.push({ collabId: cid, habId: sst.id, obtenue: addM(addD(TODAY(), inDays), -sst.mois) }); }; add(1012, 48); add(1011, 70); } } catch (e) {} }
  if (!d.sout.xl) { d.sout.xl = 1; (d.forms || []).filter(f => f.titre === 'Excel avancé').forEach(f => { f.titre = 'Excel avancé : tableaux de bord et Power Query'; }); }
  if (!d.vm || !d.sout.vm2) { d.sout.vm2 = 1; d.vm = {}; d.collabs.filter(isA).forEach(c => { const h = c.date_embauche || '2020-01-01', L = [], ag = yrs(h); if (ag > .25) L.push({ date: addM(h, 1), type: 'Embauche (VIP)' }); if (ag > 5) { const mo = (c.id * 13) % 57 + 1; L.push({ date: addM(TODAY(), -mo), type: 'Périodique' }); } if (c.id % 11 === 0 && ag > 1) L.push({ date: addM(TODAY(), -2), type: 'Reprise' }); if (c.id === 1026) { L.length = 0; L.push({ date: addM(h, 1), type: 'Embauche (VIP)' }); L.push({ date: addD(addM(TODAY(), -60), 25), type: 'Périodique' }); } d.vm[c.id] = L; }); }
  save();
}

/* ===================== Module D : alertes ===================== */
const ESSAI = c => /cadre/i.test(c.niveau_classification || '') ? 4 : /TAM|technicien|agent de ma/i.test(c.niveau_classification || '') ? 3 : 2;
function vmNext(c) {
  const L = (DB().vm || {})[c.id] || [], last = L.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!last) return { last: null, next: addM(c.date_embauche || TODAY(), 3), why: 'Visite d’information et de prévention à l’embauche (dans les 3 mois, R. 4624-10)' };
  return { last, next: addM(last.date, 60), why: 'Visite périodique : 5 ans maximum après la dernière visite (R. 4624-16)' };
}
function eppNext(c) {
  const E3 = (DB().ent || []).filter(e => e.collabId == c.id && e.statut === 'Signé' && ((DB().camp || []).find(k => k.id == e.campId) || {}).type === 'professionnel').map(e => ((DB().camp || []).find(k => k.id == e.campId) || {}).debut || '').sort().pop();
  if (E3) return addM(E3, 48); const h = c.date_embauche || TODAY(); let k = 0, d = addM(h, 12); while (d < addD(TODAY(), -30) && k < 20) { k++; d = addM(h, 12 + 48 * k); } return d;
}
function alerts() {
  const out = [], T0 = TODAY(), push = (c, type, txt, due, max) => { const d = days(due); if (d <= max) out.push({ c, type, txt, due, d, lvl: d < 15 ? 'r' : d < 30 ? 'o' : 'v' }); };
  scope().forEach(c => {
    if (c.date_fin_contrat && c.type_contrat !== 'CDI') push(c, 'Fin de contrat', (c.type_contrat === 'Stage' ? 'Fin de stage' : 'Fin de ' + c.type_contrat) + ' de ' + nm(c), c.date_fin_contrat, 60);
    if (c.type_contrat === 'CDI' && c.date_embauche) { const e = addM(c.date_embauche, ESSAI(c)); if (e >= addD(T0, -1)) push(c, 'Fin de période d’essai', 'Période d’essai de ' + nm(c) + ' (' + ESSAI(c) + ' mois, L. 1221-19)', e, 15); }
    if (c.date_embauche) [1, 5, 10, 15, 20].forEach(n => { const a = addM(c.date_embauche, 12 * n); if (a >= T0) push(c, 'Anniversaire d’ancienneté', nm(c) + ' : ' + n + ' an' + (n > 1 ? 's' : '') + ' d’ancienneté', a, 30); });
    (DB().hrec || []).filter(r => r.collabId == c.id).forEach(r => { const h = (DB().habs || []).find(x => x.id == r.habId); if (h) push(c, 'Habilitation', 'Habilitation ' + h.nom + ' de ' + nm(c), addM(r.obtenue, h.mois), 90); });
    const v = vmNext(c); push(c, 'Visite médicale', 'Visite médicale de ' + nm(c), v.next, 90);
    push(c, 'Entretien de parcours professionnel', 'Entretien de parcours professionnel de ' + nm(c), eppNext(c), 60);
  });
  const PRI = { 'Fin de contrat': 0, 'Fin de période d’essai': 1, 'Habilitation': 2, 'Visite médicale': 3, 'Entretien de parcours professionnel': 4, 'Anniversaire d’ancienneté': 5 }, LV = { r: 0, o: 1, v: 2 };
  return out.sort((a, b) => LV[a.lvl] - LV[b.lvl] || PRI[a.type] - PRI[b.type] || a.d - b.d);
}
const LVL = { r: ['Urgent', '< 15 jours ou dépassé'], o: ['À surveiller', '< 30 jours'], v: ['À venir', '< 60 jours (90 pour habilitations et visites)'] };
const dTxt = d => d < 0 ? 'dépassé de ' + (-d) + ' j' : d === 0 ? 'aujourd’hui' : 'J-' + d;
function strip(main) {
  main.querySelectorAll('#sx-alerts').forEach(x => x.remove());
  if (role() === 'COLLABORATEUR' && !S().cmode && ['accueil', 'espace'].includes(S().view)) return collabStrip(main);
  if (!(isRH() || isMgr()) || S().cmode || !['accueil', 'espace', 'tdbm'].includes(S().view)) return;
  const A = alerts(), n = k => A.filter(a => a.lvl === k).length, st = window.__SX_F || 'r', L = A.filter(a => st === 'all' || a.lvl === st).slice(0, 8);
  const html = `<section id="sx-alerts" class="sx-al" aria-label="Alertes et échéances"><header><div><b>${svg('M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z', 17)} Alertes et échéances ${isRH() ? 'de l’entreprise' : 'de mon équipe'}</b><small>Calculées automatiquement à partir des dossiers : fins de contrat, périodes d’essai, ancienneté, habilitations, visites médicales, entretiens de parcours professionnel.</small></div><button type="button" class="sx-lk" data-a="nav" data-v="alertes">Centre d’alertes →</button></header>
  <div class="sx-chips">${['r', 'o', 'v'].map(k => `<button type="button" class="sx-chip ${k} ${st === k ? 'on' : ''}" data-sx="af" data-id="${k}"><b>${n(k)}</b><span>${LVL[k][0]}<small>${LVL[k][1]}</small></span></button>`).join('')}<button type="button" class="sx-chip all ${st === 'all' ? 'on' : ''}" data-sx="af" data-id="all"><b>${A.length}</b><span>Toutes<small>sur 60 à 90 jours</small></span></button></div>
  <ul class="sx-list">${L.map(a => `<li class="${a.lvl}"><i></i><span class="sx-ty">${esc(a.type)}</span><button type="button" class="sx-who" data-a="go" data-v="fiche" data-id="${a.c.id}">${esc(a.txt)}</button><span class="sx-due">${fr(a.due)}</span><b class="sx-d">${dTxt(a.d)}</b></li>`).join('') || '<li class="none">Aucune alerte dans cette catégorie.</li>'}</ul></section>`;
  const ref = main.querySelector('.hello') || main.querySelector('#eun-back') || null;
  if (ref && ref.classList.contains('hello')) ref.insertAdjacentHTML('afterend', html); else if (ref) ref.insertAdjacentHTML('afterend', html); else main.insertAdjacentHTML('afterbegin', html);
}

function collabStrip(main) {
  const u = me(), camp = id => (DB().camp || []).find(k => k.id == id) || {}, T = [];
  (DB().ent || []).filter(e => e.collabId == u.id && e.statut === 'Soumis' && !e.vu).sort((a, b) => b.id - a.id).forEach(e => T.push(['Entretien', 'Votre ' + (camp(e.campId).nom || 'entretien') + ' a été soumis par votre manager : ajoutez vos commentaires puis validez « Vu et pris connaissance ».', 'Ouvrir mon entretien', `data-a="go" data-v="ent" data-id="${e.id}"`, 'r']));
  (DB().insc || []).filter(i => i.collabId == u.id && ['Demandée', 'Validée manager', 'Confirmée'].includes(i.statut)).forEach(i => { const f = (DB().forms || []).find(x => x.id == i.formId) || {}, se = (f.sessions || []).find(x => x.id == i.sessId) || {}; if ((se.date || '') >= TODAY()) T.push(['Formation', f.titre + ' · session du ' + fr(se.date) + ' : ' + (i.statut === 'Confirmée' ? 'inscription confirmée par la RH' : i.statut === 'Validée manager' ? 'validée par votre manager, en attente de confirmation RH' : 'demande envoyée, en attente de votre manager'), 'Voir', 'data-a="nav" data-v="forma"', i.statut === 'Confirmée' ? 'v' : 'o']); });
  try { const P = window.__PAY_API; if (P) { const ym = P.periods().find(x => { const o = (DB().pay.per || {})[x]; return o && o.steps && o.steps.clo; }); if (ym) T.push(['Paie', 'Votre bulletin de paie de ' + P.label(ym) + ' est disponible.', 'Mes bulletins', 'data-a="nav" data-v="paie"', 'v']); } } catch (e) {}
  if (!T.length) return;
  const html = `<section id="sx-alerts" class="sx-al" aria-label="Mes notifications"><header><div><b>${svg('M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0', 17)} Mes notifications</b><small>Actions à réaliser et informations récentes de votre dossier.</small></div></header><ul class="sx-list sx-cl">${T.map(([ty, t, l, at, k]) => `<li class="${k}"><i></i><span class="sx-ty">${esc(ty)}</span><span>${esc(t)}</span><button type="button" class="btn sm" ${at}>${esc(l)}</button></li>`).join('')}</ul></section>`;
  const ref = main.querySelector('.hello'); if (ref) ref.insertAdjacentHTML('afterend', html); else main.insertAdjacentHTML('afterbegin', html);
}
/* ===================== Module C : export PDF du formulaire d'entretien ===================== */
function entBtn(main) {
  if (S().view !== 'ent') return; const e = (DB().ent || []).find(x => x.id == S().id); if (!e || main.querySelector('#sx-entpdf')) return;
  const h = main.querySelector('.hello, .ph, h1'); const box = h ? (h.closest('.hello, .ph') || h.parentElement) : main.firstElementChild; if (!box) return;
  box.insertAdjacentHTML('afterend', `<div id="sx-entpdf" class="sx-bilbar"><div><b>Formulaire d’entretien · ${esc(e.statut)}${e.statut === 'Signé' ? ' · non modifiable' : ''}</b><small>${e.statut === 'Signé' ? 'Double validation effectuée : vu et approuvé par le collaborateur, finalisé par le manager.' : 'Statut : Brouillon → En cours → Soumis → Signé. Le PDF officiel est disponible à tout moment ; il porte la mention « projet » tant que le formulaire n’est pas signé.'}</small></div><button type="button" class="btn" data-sx="entpdf" data-id="${e.id}">${svg(DLI, 15)} Exporter le formulaire ${e.statut === 'Signé' ? 'signé ' : ''}(PDF)</button></div>`);
}
function entPdf(id) {
  const e = (DB().ent || []).find(x => x.id == id); if (!e) return; const c = C(e.collabId), ev = C(e.evalId), k = (DB().camp || []).find(x => x.id == e.campId) || {}, TY = { annuel: 'Entretien annuel d’évaluation', professionnel: 'Entretien de parcours professionnel', suivi: 'Entretien de suivi', retour: 'Entretien de retour d’absence' };
  const ob = (e.obj || []).filter(o => o.label), sum = ob.reduce((a, o) => a + (+o.poids || 0), 0), signed = e.statut === 'Signé';
  const b = pdfDoc({ title: (TY[k.type] || 'Entretien') + ' · ' + nm(c), sub: (k.nom || '') + ' · évaluateur ' + nm(ev) + ' · statut : ' + e.statut + (signed ? ' (document définitif)' : ' (PROJET, non signé)'), foot: 'Formulaire d’entretien · Eunomia SIRH · ' + (signed ? 'document signé, non modifiable' : 'projet non signé') + ' · données fictives.', sections: [
    { h: 'Identification', table: { head: ['Rubrique', 'Information'], w: [170, 345], rows: [['Collaborateur', nm(c) + ' · ' + (c.matricule || '')], ['Poste et service', (c.intitule_poste || '') + ' · ' + (SVC[c.code_service] || c.code_service)], ['Classification', c.niveau_classification || ''], ['Date d’embauche', fr(c.date_embauche)], ['Évaluateur (manager)', nm(ev) + ' · ' + (ev && ev.intitule_poste || '')], ['Campagne', (k.nom || '') + ' · du ' + fr(k.debut) + ' au ' + fr(k.cloture)]] } },
    { h: '1. Bilan de l’année', table: { head: ['Rédacteur', 'Bilan'], w: [120, 395], rows: [['Manager', e.bilanM || '—'], ['Collaborateur', e.bilanC || '—']] } },
    { h: '2. Compétences (note de 1 à 5)', table: { head: ['Compétence', 'Note', 'Commentaire'], w: [170, 60, 285], align: ['l', 'r', 'l'], rows: (e.comp || []).map(x => [x.k, String(x.note || '—') + ' / 5', x.comm || '']) } },
    { h: '3. Objectifs N+1 (somme des poids : ' + sum + ' %)', table: { head: ['Objectif', 'Indicateur', 'Échéance', 'Poids'], w: [200, 165, 80, 70], align: ['l', 'l', 'l', 'r'], rows: ob.map(o => [o.label, o.indic || '', fr(o.echeance), (o.poids || 0) + ' %']), foot: ['Total', '', '', sum + ' %'] } },
    { h: '4. Souhaits d’évolution du collaborateur', text: e.souhaits || 'Aucun souhait exprimé.' },
    { h: '5. Évaluation globale', kpis: [{ v: e.global || '—', l: 'appréciation du manager' }, { v: e.vu ? 'Oui' : 'Non', l: 'vu et approuvé par le collaborateur', c: e.vu ? '#15803D' : '#B45309' }, { v: e.fin ? 'Oui' : 'Non', l: 'finalisé par le manager', c: e.fin ? '#15803D' : '#B45309' }] },
    { h: 'Signatures', sign: [
      e.vu ? { l: 'Le collaborateur (vu et pris connaissance)', who: nm(c), at: e.vuAt || e.date || k.fin || null } : { l: 'Le collaborateur', wait: e.statut === 'Soumis' ? 'Signature attendue : « Vu et pris connaissance »' : 'Date et signature' },
      e.fin ? { l: 'Le manager (finalisé)', who: nm(ev), at: e.finAt || e.date || k.fin || null } : { l: 'Le manager', wait: e.statut === 'Soumis' ? 'Signature attendue : finalisation' : 'Date et signature' }] }
  ] });
  if (b) { dl('Entretien_' + slug(c.nom) + '_' + slug(k.nom || '') + (signed ? '_signe' : '_projet') + '.pdf', b); if (signed) { try { c.docs = c.docs || []; const n2 = (k.nom || 'Entretien') + ' signé.pdf'; if (!c.docs.some(d => d.nom === n2)) c.docs.unshift({ id: 'ent' + e.id, nom: n2, type: 'Entretien', cat: 'Entretiens', date: TODAY(), by: nm(me()) }); } catch (x) {} } audit('Export PDF de l’entretien de ' + nm(c)); save(); }
}

/* ===================== Module D : visites médicales ===================== */
const vst = { f: 'soon', svc: '', open: null };
function vmView() {
  const L = scope().map(c => ({ c, v: vmNext(c) })).filter(x => !vst.svc || x.c.code_service === vst.svc);
  const late = L.filter(x => days(x.v.next) < 0), soon = L.filter(x => days(x.v.next) >= 0 && days(x.v.next) <= 90), F = vst.f === 'late' ? late : vst.f === 'soon' ? L.filter(x => days(x.v.next) <= 90) : L;
  F.sort((a, b) => a.v.next.localeCompare(b.v.next));
  return `<div class="gp-intro"><div><b>Suivi des visites médicales</b><span>Pour chaque collaborateur : date et type de la dernière visite (saisie manuelle), prochaine échéance calculée. Visite d’information et de prévention dans les 3 mois suivant l’embauche (R. 4624-10), puis périodicité de 5 ans maximum (R. 4624-16) ; visite de reprise après certaines absences (R. 4624-31).</span></div></div>
  <div class="gp-kpis"><div><small>Collaborateurs suivis</small><b>${L.length}</b></div><div><small>Visites en retard</small><b style="color:#B42318">${late.length}</b></div><div><small>À planifier sous 90 jours</small><b style="color:#B45309">${soon.length}</b></div><div><small>À jour</small><b style="color:#15803D">${L.length - late.length - soon.length}</b></div></div>
  <div class="gp-bar"><div class="gp-seg">${[['soon', 'À planifier (90 jours et retards)'], ['late', 'En retard'], ['all', 'Tous']].map(([k, l]) => `<button type="button" class="${vst.f === k ? 'on' : ''}" data-sx="vmf" data-id="${k}">${l}</button>`).join('')}</div><select data-sxf="vmsvc" aria-label="Service"><option value="">Tous les services</option>${Object.entries(SVC).map(([k, l]) => `<option value="${k}"${vst.svc === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select><span class="gp-sp"></span><button type="button" class="gp-btn ghost" data-sx="vmcsv">${svg(DLI, 14)} Export pour le service de santé au travail (CSV)</button></div>
  <section class="gp-panel gp-tw"><table class="gp-tbl"><thead><tr><th>Collaborateur</th><th>Service</th><th>Dernière visite</th><th>Type</th><th>Prochaine échéance</th><th>Délai</th><th></th></tr></thead><tbody>${F.map(({ c, v }) => { const d = days(v.next); return `<tr><td><button type="button" class="gp-btn link" data-a="go" data-v="fiche" data-id="${c.id}">${esc(nm(c))}</button><small>${esc(c.intitule_poste || '')}</small></td><td>${esc(c.code_service)}</td><td>${v.last ? fr(v.last.date) : '<span class="gp-mut">aucune</span>'}</td><td>${v.last ? esc(v.last.type) : '—'}</td><td><b>${fr(v.next)}</b><small>${esc(v.why)}</small></td><td><span class="sx-pill ${d < 0 ? 'r' : d < 30 ? 'o' : d <= 90 ? 'v' : 'ok'}">${d < 0 ? 'en retard (' + (-d) + ' j)' : 'J-' + d}</span></td><td>${isRH() ? `<button type="button" class="gp-btn sm ghost" data-sx="vmadd" data-id="${c.id}">Saisir une visite</button>` : ''}</td></tr>${vst.open == c.id ? `<tr class="sx-form"><td colspan="7"><label>Date de la visite <input type="date" data-sxf="vmdate" value="${TODAY()}" max="${TODAY()}"></label><label>Type <select data-sxf="vmtype"><option>Embauche (VIP)</option><option>Périodique</option><option>Reprise</option><option>Pré-reprise</option><option>À la demande</option></select></label><button type="button" class="gp-btn sm" data-sx="vmsave" data-id="${c.id}">Enregistrer</button><button type="button" class="gp-btn sm ghost" data-sx="vmadd" data-id="">Annuler</button></td></tr>` : ''}`; }).join('') || '<tr><td colspan="7" class="gp-mut">Aucune visite à planifier.</td></tr>'}</tbody></table></section>`;
}

/* ===================== Module A : formation ===================== */
function formaCat(main) {
  if (S().view !== 'forma' || isRH()) return;
  main.querySelectorAll('[data-a="modal"][data-v="fwish"], [data-a="modal"][data-v="fattr"]').forEach(b => {
    const f = (DB().forms || []).find(x => x.id == b.dataset.id); if (!f || b.parentNode.querySelector('.sx-ins')) return;
    const fut = (f.sessions || []).filter(s => s.date >= TODAY()); const mine = (DB().insc || []).find(i => i.collabId == me().id && i.formId == f.id && !['Refusée', 'Annulée'].includes(i.statut));
    const rest = fut.map(s => s.places - (DB().insc || []).filter(i => i.sessId == s.id && i.statut === 'Confirmée').length);
    const html = mine ? `<span class="sx-ins bd ${mine.statut === 'Confirmée' ? 'o' : 'i'}">Inscription : ${esc(mine.statut)}</span>` : fut.length ? `<button type="button" class="btn sm sx-ins" data-sx="insreq" data-id="${f.id}">Demander l’inscription</button><small class="sx-pl">${rest.map((r, i) => fr(fut[i].date) + ' : ' + Math.max(0, r) + '/' + fut[i].places + ' places restantes').join(' · ')}</small>` : '';
    if (html) b.insertAdjacentHTML('beforebegin', html + ' ');
  });
}
function insModal(fid) {
  const f = (DB().forms || []).find(x => x.id == fid); if (!f) return; const left = s => s.places - (DB().insc || []).filter(i => i.sessId == s.id && i.statut === 'Confirmée').length, ss = (f.sessions || []).filter(s => s.date >= TODAY() && left(s) > 0);
  document.getElementById('sx-dlg') && document.getElementById('sx-dlg').remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="sx-dlg" role="dialog" aria-modal="true" aria-label="Demande d’inscription"><form class="sx-db" data-sxform="insc" data-id="${f.id}"><header><b>Demande d’inscription</b><small>${esc(f.titre)} · ${esc(f.organisme || '')} · ${f.heures} h · ${eur(f.cout)}</small><button type="button" class="sx-x" data-sx="dlgclose" aria-label="Fermer">×</button></header>
  <div class="sx-dc"><ol class="sx-flow"><li class="on">Votre demande</li><li>Validation du manager</li><li>Confirmation RH</li></ol>${ss.length ? `<label><span>Session</span><select name="sess" required>${ss.map(s => `<option value="${s.id}">${fr(s.date)}${s.fin && s.fin !== s.date ? ' au ' + fr(s.fin) : ''} · ${left(s)} place(s) restante(s) sur ${s.places}</option>`).join('')}</select></label><label><span>Motivation (facultatif)</span><textarea name="mot" rows="3" placeholder="Ce que cette formation vous apportera dans votre poste"></textarea></label>` : '<p class="sx-err">Aucune session à venir avec des places disponibles.</p>'}
  <p class="sx-note">Votre manager valide la demande, puis la RH confirme l’inscription : la place est alors réservée et le nombre de places restantes diminue.</p></div>
  <footer><button type="button" class="btn ghost" data-sx="dlgclose">Annuler</button>${ss.length ? '<button type="submit" class="btn">Envoyer la demande</button>' : ''}</footer></form></div>`);
}
function formaBil(main) {
  if (S().view !== 'forma' || !isRH()) return; const on = main.querySelector('[data-a="ftab"][data-v="bil"].on, [data-a="ftab"][data-v="bil"][aria-selected="true"]'); if (!on || main.querySelector('#sx-bil')) return;
  const tabs = on.parentElement; tabs.insertAdjacentHTML('afterend', `<div id="sx-bil" class="sx-bilbar"><div><b>Bilan annuel de la formation ${new Date().getFullYear()}</b><small>Document de synthèse pour la DRH : indicateurs, répartition par domaine et par service, formations les plus suivies, budget, habilitations et demandes.</small></div><button type="button" class="btn" data-sx="bilpdf">${svg(DLI, 15)} Générer le bilan annuel (PDF)</button></div>`);
}
function bilPdf() {
  const Y = String(new Date().getFullYear()), F = DB().forms || [], I = (DB().insc || []).filter(i => i.statut === 'Confirmée'), ses = (f, i) => (f.sessions || []).find(s => s.id == i.sessId) || {};
  const Iy = I.map(i => ({ i, f: F.find(f => f.id == i.formId) })).filter(x => x.f && String(ses(x.f, x.i).date || '').slice(0, 4) === Y);
  const done = Iy.filter(x => (ses(x.f, x.i).date || '') <= TODAY()), act = DB().collabs.filter(isA), who = new Set(done.map(x => x.i.collabId));
  const h = done.reduce((a, x) => a + (+x.f.heures || 0), 0), cost = Iy.reduce((a, x) => a + (+x.f.cout || 0), 0);
  const by = (k) => { const m = {}; done.forEach(x => { const key = k(x); const o = m[key] = m[key] || [0, 0, 0]; o[0]++; o[1] += +x.f.heures || 0; o[2] += +x.f.cout || 0; }); return Object.entries(m).sort((a, b) => b[1][0] - a[1][0]); };
  const dom = by(x => x.f.domaine || '—'), svc = by(x => (C(x.i.collabId) || {}).code_service || '—'), top = by(x => x.f.titre).slice(0, 8);
  const svcAcc = Object.keys(SVC).map(k => { const n = act.filter(c => c.code_service === k).length, t = act.filter(c => c.code_service === k && who.has(c.id)).length; return [SVC[k], n, t, n ? Math.round(t / n * 100) + ' %' : '—']; }).filter(r => r[1]);
  const hab = (DB().habs || []).map(hb => { const R = (DB().hrec || []).filter(r => r.habId == hb.id), ex = r => addM(r.obtenue, hb.mois); return [hb.nom, String(R.length), String(R.filter(r => days(ex(r)) > 90).length), String(R.filter(r => days(ex(r)) >= 0 && days(ex(r)) <= 90).length), String(R.filter(r => days(ex(r)) < 0).length)]; });
  const Q = DB().freq || [], q = s => Q.filter(x => x.statut === s).length, bud = (DB().fbud && (DB().fbud.total || DB().fbud.budget)) || 60000;
  const b = pdfDoc({ title: 'Bilan annuel de la formation ' + Y, sub: 'Synthèse du plan de développement des compétences · toutes entités françaises', sections: [
    { h: '1. Chiffres clés', kpis: [{ v: String(done.length), l: 'formations suivies' }, { v: h + ' h', l: 'heures de formation' }, { v: Math.round(who.size / Math.max(1, act.length) * 100) + ' %', l: 'taux d’accès (' + who.size + ' / ' + act.length + ')' }, { v: eur(cost), l: 'budget engagé', c: '#B45309' }, { v: Math.round(cost / bud * 100) + ' %', l: 'du budget de ' + eur(bud), c: '#15803D' }] },
    { text: 'Ce bilan recense les inscriptions confirmées dont la session a lieu en ' + Y + '. Une formation est comptée comme suivie lorsque la date de session est passée. Le taux d’accès rapporte le nombre de collaborateurs formés à l’effectif actif.' },
    { h: '2. Répartition par domaine', table: { head: ['Domaine', 'Participations', 'Heures', 'Coût'], w: [215, 100, 100, 100], align: ['l', 'r', 'r', 'r'], rows: dom.map(([k, v]) => [k, String(v[0]), v[1] + ' h', eur(v[2])]), foot: ['Total', String(done.length), h + ' h', eur(done.reduce((a, x) => a + (+x.f.cout || 0), 0))] } },
    { h: '3. Accès à la formation par service', table: { head: ['Service', 'Effectif', 'Collaborateurs formés', 'Taux d’accès'], w: [175, 100, 140, 100], align: ['l', 'r', 'r', 'r'], rows: svcAcc } },
    { h: '4. Formations les plus suivies', bars: top.map(([k, v]) => [k.length > 32 ? k.slice(0, 31) + '…' : k, v[0], v[0] + ' participant(s)']) },
    { h: '5. Habilitations réglementaires', table: { head: ['Habilitation', 'Titulaires', 'Valides', 'À renouveler (< 90 j)', 'Expirées'], w: [155, 80, 80, 120, 80], align: ['l', 'r', 'r', 'r', 'r'], rows: hab } },
    { h: '6. Demandes de formation', table: { head: ['Soumises', 'Validées manager', 'Validées RH', 'Refusées', 'Total'], w: [103, 103, 103, 103, 103], align: ['r', 'r', 'r', 'r', 'r'], rows: [[String(q('Soumise')), String(q('Validée manager')), String(q('Validée') + q('Validée RH') + q('Approuvée')), String(q('Refusée')), String(Q.length)]] } },
    { h: '7. Points d’attention et recommandations', text: [hab.reduce((a, r) => a + +r[4], 0) + ' habilitation(s) expirée(s) et ' + hab.reduce((a, r) => a + +r[3], 0) + ' à renouveler sous 90 jours : planifier les sessions de recyclage en priorité.', svcAcc.filter(r => parseInt(r[3]) < 30).map(r => r[0]).join(', ') ? 'Taux d’accès inférieur à 30 % : ' + svcAcc.filter(r => parseInt(r[3]) < 30).map(r => r[0]).join(', ') + '.' : 'Tous les services dépassent 30 % de taux d’accès.', 'Budget restant : ' + eur(bud - cost) + '.'].join('\n') },
    { h: 'Validation', sign: [{ l: 'Responsable formation', who: nm(me()), role: me().intitule_poste || '', at: new Date().toISOString() }, { l: 'Direction des ressources humaines', who: nm(SIGNER()), role: SIGNER().intitule_poste || 'DRH', at: new Date().toISOString() }] }
  ] });
  if (b) { dl('Bilan_formation_' + Y + '.pdf', b); audit('Bilan annuel de la formation ' + Y + ' généré (PDF)'); save(); }
}

/* ===================== Module B : recrutement ===================== */
const STL = { 'Nouvelle candidature': 'Nouveau', 'Préqualification': 'Présélectionné', 'Entretien RH': 'Entretien planifié', 'Entretien manager': 'Entretien planifié', 'Offre': 'Offre envoyée', 'Recruté': 'Intégré', 'Recruté (à intégrer)': 'Intégré', 'Candidature reçue': 'Nouveau', 'Présélection': 'Présélectionné', 'Offre d’embauche': 'Offre envoyée', 'Embauche finalisée': 'Intégré', 'Candidature refusée': 'Refusé' };
/* éléments où le texte n'est pas une étape : onglets, libellés de champ, en-têtes, colonne « Type » des entretiens */
const skipNode = el => { if (!el || el.closest('textarea, input, .sx-keep, .tabs, [role=tablist], label, th, .kv-steps, h1')) return true; const td = el.closest('td'); if (td) { const tb = td.closest('table'), i = [...td.parentElement.children].indexOf(td), th = tb && tb.querySelectorAll('thead th')[i]; if (th && /type|offre|intitul/i.test(th.textContent)) return true; } return false; };
function relabel(root) {
  if (!root) return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = []; let n;
  while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (!t) continue; const m = t.match(/^(→\s*|←\s*)?(.+?)$/); if (m && STL[m[2]] && !skipNode(n.parentElement)) L.push([n, (m[1] || '') + STL[m[2]], t]); }
  L.forEach(([node, nv, t]) => { node.nodeValue = node.nodeValue.replace(t, nv); });
  root.querySelectorAll('option').forEach(o => { const t = o.textContent.trim(), sel = o.closest('select'); if (STL[t] && !(t === 'Offre' && sel && !/stage|etape|étape|stg/i.test((sel.name || '') + (sel.id || '') + (sel.getAttribute('aria-label') || '')))) o.textContent = STL[t]; });
}
const itvCount = new Map();
function autoStage() {
  let ch = false; (DB().cands || []).forEach(c => { const n = (c.entretiens || []).length, p = itvCount.get(c.id); if (p != null && n > p && ['Nouvelle candidature', 'Préqualification', 'Nouveau', 'Présélectionné'].includes(c.stage)) { c.stage = 'Entretien RH'; (c.history = c.history || []).push({ at: TODAY(), stage: 'Entretien RH', by: nm(me()) }); audit('Candidat ' + c.prenom + ' ' + c.nom + ' : entretien planifié, passage en « Entretien planifié »'); ch = true; toast('Entretien planifié : ' + c.prenom + ' ' + c.nom + ' passe en « Entretien planifié » et l’entretien est ajouté au calendrier.'); } itvCount.set(c.id, n); });
  if (ch) { save(); setTimeout(() => E().render(), 0); }
}
function onbPdf(cid) {
  const c = C(cid); if (!c) return; const ob = (DB().onb || []).find(o => o.collabId == c.id), mg = C(c.id_manager), x = ((DB().onbX || {})[ob && ob.id]) || {}, bud = x.buddy ? C(x.buddy) : null, start = ob ? ob.start : c.date_embauche;
  const T = ob ? ob.tasks.slice().sort((a, b) => a.due.localeCompare(b.due)) : [], j0 = T.filter(t => t.due === start), wk = T.filter(t => t.due > start && t.due <= addD(start, 7)), bef = T.filter(t => t.due < start);
  const site = { Paris: '12 rue de l’Innovation, 75011 Paris', Lyon: '45 quai Perrache, 69002 Lyon', Nantes: '8 boulevard de la Prairie-au-Duc, 44200 Nantes' }[c.site || 'Paris'] || (c.site || 'Paris');
  const tr = L => L.map(t => [fr(t.due), t.label, t.resp, t.done ? 'Fait' : '[ ]']);
  const b = pdfDoc({ title: 'Fiche d’intégration · ' + nm(c), sub: 'Accueil du ' + frL(start) + ' · ' + (c.intitule_poste || '') + ' · ' + (SVC[c.code_service] || c.code_service || ''), foot: 'Fiche d’intégration à remettre au nouvel arrivant et à son manager le jour J · Eunomia SIRH (données fictives).', sections: [
    { h: '1. Le nouvel arrivant', table: { head: ['Rubrique', 'Information'], w: [170, 345], rows: [['Nom et prénom', nm(c)], ['Matricule', c.matricule || String(c.id)], ['Poste', c.intitule_poste || ''], ['Service', SVC[c.code_service] || c.code_service || ''], ['Contrat', (c.type_contrat || '') + (c.date_fin_contrat && c.type_contrat !== 'CDI' ? ' jusqu’au ' + fr(c.date_fin_contrat) : '')], ['Classification', c.niveau_classification || ''], ['Temps de travail', Math.round((+c.taux_temps_travail || 1) * 100) + ' %'], ['Période d’essai', ESSAI(c) + ' mois, jusqu’au ' + fr(addM(start, ESSAI(c)))], ['E-mail professionnel', c.email || '']] } },
    { h: '2. Le jour J', table: { head: ['Rubrique', 'Information'], w: [170, 345], rows: [['Date et heure d’arrivée', frL(start) + ' à 9 h 00'], ['Lieu d’accueil', site + ' · accueil du rez-de-chaussée'], ['Accueilli(e) par', 'Service RH (Sophie MARTIN) puis ' + (mg ? nm(mg) + ', manager' : 'votre manager')], ['Manager', mg ? nm(mg) + ' · ' + (mg.intitule_poste || '') + ' · ' + (mg.email || '') : '—'], ['Parrain ou marraine', bud ? nm(bud) + ' · ' + (bud.email || '') : 'désigné(e) par le manager'], ['Contact RH', 'Sophie MARTIN · s.martin@ent.fr · 01 78 37 70 07']] } },
    { h: '3. Programme du premier jour', table: { head: ['Date', 'Étape', 'Responsable', 'Statut'], w: [80, 285, 90, 60], rows: tr(j0.length ? j0 : T.slice(0, 2)) } },
    { h: '4. Préparation avant l’arrivée et première semaine', table: { head: ['Date', 'Étape', 'Responsable', 'Statut'], w: [80, 285, 90, 60], rows: tr(bef.concat(wk)) } },
    { h: '5. Suite du parcours jusqu’à la fin de la période d’essai', table: { head: ['Date', 'Étape', 'Responsable', 'Statut'], w: [80, 285, 90, 60], rows: tr(T.filter(t => t.due > addD(start, 7))) } },
    { h: '6. Documents à apporter le jour J', text: '[ ] Pièce d’identité en cours de validité   [ ] Carte Vitale ou attestation de sécurité sociale   [ ] RIB   [ ] Justificatif de domicile\n[ ] Copie des diplômes   [ ] Photo d’identité (badge)   [ ] Attestation de la complémentaire santé en cas de dispense' },
    { h: '7. Matériel et accès', text: 'Ordinateur portable, téléphone et badge remis par le service informatique ; comptes Eunomia SIRH, messagerie et outils métier activés le jour J (accès simulés dans cette démonstration). Visite d’information et de prévention à planifier avant le ' + fr(addM(start, 3)) + ' (R. 4624-10).' },
    { h: 'Signatures', sign: (() => { const done = T.length && T.every(t => t.done), at = done ? T.map(t => t.doneAt || t.due).sort().pop() : null; return [done ? { l: 'Le nouvel arrivant', who: nm(c), at } : { l: 'Le nouvel arrivant', wait: 'À signer le jour J' }, done && mg ? { l: 'Le manager', who: nm(mg), at } : { l: 'Le manager', wait: 'À signer le jour J' }]; })() }
  ] });
  if (b) { dl('Fiche_integration_' + slug(c.nom) + '_' + start + '.pdf', b); try { c.docs = c.docs || []; const n2 = 'Fiche d’intégration (' + fr(start) + ').pdf'; if (!c.docs.some(d => d.nom === n2)) c.docs.unshift({ id: 'onb' + c.id, nom: n2, type: 'Onboarding', cat: 'Onboarding', date: TODAY(), by: nm(me()) }); } catch (e) {} audit('Fiche d’onboarding générée (PDF) : ' + nm(c)); save(); }
}
function recrut(main) {
  if (!['recrut', 'cand'].includes(S().view)) return;
  relabel(main); const ats = document.getElementById('at-drawer'); if (ats) relabel(ats);
  if (S().view === 'cand') {
    const c = (DB().cands || []).find(x => x.id == S().id); if (!c) return; main.querySelectorAll('#sx-onb').forEach(x => x.remove());
    const anchor = main.querySelector('.hello, h1') ; const blk = c.collabId ? `<div id="sx-onb" class="sx-onb"><div><b>${svg('M5 12l4 4 10-10', 16)} Candidat intégré : dossier créé dans le Core HR et parcours d’onboarding ouvert</b><small>La fiche d’intégration reprend le poste, le manager, le programme du jour J et les tâches du parcours. Elle est archivée dans le dossier du collaborateur.</small></div><button type="button" class="btn" data-sx="onbpdf" data-id="${c.collabId}">${svg(DLI, 15)} Fiche d’onboarding (PDF)</button></div>` : '';
    if (blk) (anchor && anchor.closest('section, div') ? anchor.closest('section, div') : main.firstElementChild).insertAdjacentHTML('afterend', blk);
  }
}
function onbView(main) {
  if (S().view !== 'onb' || !(isRH() || isMgr())) return;
  main.querySelectorAll('[data-ob="plan"], [data-ob="open"]').forEach(b => { const id = b.dataset.id, ob = (DB().onb || []).find(o => String(o.id) === String(id)); if (!ob || b.parentNode.querySelector('.sx-onbb')) return; b.insertAdjacentHTML('afterend', ` <button type="button" class="btn sm ghost sx-onbb" data-sx="onbpdf" data-id="${ob.collabId}">${svg(DLI, 13)} Fiche PDF</button>`); });
  const h = main.querySelector('.ob-back'); if (h && !main.querySelector('#sx-onbd')) { const nmTxt = (main.querySelector('.ob-ph h2, .ob-dh h2, h2') || {}).textContent || ''; const ob = (DB().onb || []).find(o => nmTxt.includes(nm(C(o.collabId)))); if (ob) h.insertAdjacentHTML('afterend', `<button type="button" id="sx-onbd" class="btn sm" data-sx="onbpdf" data-id="${ob.collabId}" style="margin-left:8px">${svg(DLI, 13)} Fiche d’onboarding (PDF)</button>`); }
}

/* ===================== Module D : organigramme et effectifs ===================== */
const ost = { svc: '' };
function orga(main) {
  if (S().view !== 'orga') return; const on = main.querySelector('[data-a="otab"][data-v="org"].on, [data-a="otab"][data-v="org"][aria-selected="true"]'); if (!on) return;
  main.querySelectorAll('#sx-org').forEach(x => x.remove());
  const tabs = on.parentElement, A0 = DB().collabs.filter(isA), mgr = isMgr() && !isRH();
  /* manager : uniquement lui-même et sa ligne hiérarchique (équipe directe et indirecte) */
  const team = (() => { if (!mgr) return null; const me = S().user.id, T = new Set([me]); let ch = true; while (ch) { ch = false; A0.forEach(c => { if (!T.has(c.id) && T.has(c.id_manager)) { T.add(c.id); ch = true; } }); } return T; })();
  const A = team ? A0.filter(c => team.has(c.id)) : A0;
  const bar = `<div id="sx-org" class="sx-org"><label>Filtrer par service <select data-sxf="osvc"><option value="">${mgr ? 'Toute mon équipe' : 'Tous les services (organigramme complet)'}</option>${Object.entries(SVC).filter(([k]) => A.some(c => c.code_service === k)).map(([k, l]) => `<option value="${k}"${ost.svc === k ? ' selected' : ''}>${esc(l)} · ${A.filter(c => c.code_service === k).length}</option>`).join('')}</select></label>${ost.svc || mgr ? `<div class="sx-tree">${mgr ? '<p class="sx-mut">Votre périmètre : vous et votre équipe (' + (A.length - 1) + ' collaborateur(s)).</p>' : ''}${tree(ost.svc ? A.filter(c => c.code_service === ost.svc) : A)}</div>` : ''}</div>`;
  tabs.insertAdjacentHTML('afterend', bar);
  const nativeChart = [...main.children].filter(x => x.id !== 'sx-org' && x !== tabs.closest('section, div') && x.contains && !x.contains(tabs) && x.querySelector && x.querySelector('[data-a="omenu"], [data-a="otg"]'));
  [...main.querySelectorAll('[data-a="omenu"]')].map(b => b.closest('section, .card, .org, div[class*="org"]')).filter(Boolean).forEach(x => { if (!x.contains(tabs) && !x.closest('#sx-org')) x.style.display = ost.svc || mgr ? 'none' : ''; });
}
function tree(L) {
  const ids = new Set(L.map(c => c.id)), roots = L.filter(c => !ids.has(c.id_manager)), node = c => { const k = L.filter(x => x.id_manager == c.id).sort((a, b) => (a.nom || '').localeCompare(b.nom || '')); return `<li><button type="button" class="sx-node" data-a="go" data-v="fiche" data-id="${c.id}"><span class="sx-av">${esc((c.prenom || '')[0] + (c.nom || '')[0])}</span><span><b>${esc(c.prenom + ' ' + c.nom)}</b><small>${esc(c.intitule_poste || '')} · ${esc(c.code_service)}</small></span>${k.length ? `<em>${k.length}</em>` : ''}</button>${k.length ? `<ul>${k.map(node).join('')}</ul>` : ''}</li>`; };
  return `<ul class="sx-org-t">${roots.map(node).join('')}</ul>`;
}
function stats(main) {
  if (S().view !== 'stats' || !(isRH() || isMgr())) return; if (main.querySelector('#sx-stpdf')) return;
  const b = [...main.querySelectorAll('button')].find(x => /PowerPoint/.test(x.textContent)); if (!b) return;
  b.insertAdjacentHTML('beforebegin', `<button type="button" id="sx-stpdf" class="btn ghost" data-sx="stpdf">${svg(DLI, 15)} Tableau de bord des effectifs (PDF)</button> `);
}
function statsPdf() {
  const A = scope(), n = A.length, ct = {}; A.forEach(c => { ct[c.type_contrat] = (ct[c.type_contrat] || 0) + 1; });
  const prec = A.filter(c => ['CDD', 'Stage', 'Alternance'].includes(c.type_contrat)).length, age = c => c.date_naissance ? Math.floor(yrs(c.date_naissance)) : null;
  const tr = []; for (let a = 15; a < 70; a += 5) { const k = A.filter(c => age(c) >= a && age(c) < a + 5); if (k.length || (a >= 20 && a < 65)) tr.push([a + ' à ' + (a + 4) + ' ans', k.length, k.filter(c => c.genre === 'F').length + ' F · ' + k.filter(c => c.genre !== 'F').length + ' H']); }
  const grp = key => { const m = {}; A.forEach(c => { const k = c[key] || '—'; const o = m[k] = m[k] || [0, 0]; o[0]++; o[1] += yrs(c.date_embauche); }); return Object.entries(m).sort((a, b) => b[1][0] - a[1][0]); };
  const sv = grp('code_service'), cl = grp('niveau_classification'), f1 = x => x.toFixed(1).replace('.', ',');
  const b = pdfDoc({ title: 'Tableau de bord des effectifs', sub: (isRH() ? 'Toute l’entreprise' : 'Équipe de ' + nm(me())) + ' · situation au ' + frL(TODAY()), sections: [
    { h: '1. Effectif', kpis: [{ v: String(n), l: 'collaborateurs actifs' }, { v: f1(A.reduce((a, c) => a + (+c.taux_temps_travail || 1), 0)), l: 'équivalents temps plein' }, { v: f1(A.reduce((a, c) => a + (age(c) || 0), 0) / Math.max(1, n)) + ' ans', l: 'âge moyen' }, { v: f1(A.reduce((a, c) => a + yrs(c.date_embauche), 0) / Math.max(1, n)) + ' ans', l: 'ancienneté moyenne' }, { v: Math.round(prec / Math.max(1, n) * 100) + ' %', l: 'contrats précaires (CDD, stage, alternance)', c: '#B45309' }] },
    { h: '2. Répartition par type de contrat', table: { head: ['Type de contrat', 'Effectif', 'Part'], w: [255, 130, 130], align: ['l', 'r', 'r'], rows: Object.entries(ct).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, String(v), Math.round(v / n * 100) + ' %']), foot: ['Total', String(n), '100 %'] } },
    { h: '3. Pyramide des âges (tranches de 5 ans)', bars: tr.reverse(), color: '#0E7490' },
    { h: '4. Répartition et ancienneté moyenne par service', table: { head: ['Service', 'Effectif', 'Part', 'Ancienneté moyenne'], w: [205, 100, 100, 110], align: ['l', 'r', 'r', 'r'], rows: sv.map(([k, v]) => [SVC[k] || k, String(v[0]), Math.round(v[0] / n * 100) + ' %', f1(v[1] / v[0]) + ' ans']) } },
    { h: '5. Ancienneté moyenne par niveau de classification', table: { head: ['Classification', 'Effectif', 'Ancienneté moyenne'], w: [255, 130, 130], align: ['l', 'r', 'r'], rows: cl.map(([k, v]) => [k, String(v[0]), f1(v[1] / v[0]) + ' ans']) } }
  ] });
  if (b) { dl('Tableau_de_bord_effectifs_' + TODAY() + '.pdf', b); audit('Tableau de bord des effectifs exporté (PDF)'); }
}

/* ===================== actions ===================== */
function act(a, id) {
  switch (a) {
    case 'af': window.__SX_F = id; E().render(); break;
    case 'bilpdf': bilPdf(); break;
    case 'insreq': insModal(id); break;
    case 'dlgclose': { const d = document.getElementById('sx-dlg'); if (d) d.remove(); break; }
    case 'onbpdf': onbPdf(+id); break;
    case 'stpdf': statsPdf(); break;
    case 'entpdf': entPdf(id); break;
    case 'vmf': vst.f = id; repaintGp(); break;
    case 'vmadd': vst.open = id ? +id : null; repaintGp(); break;
    case 'vmsave': { if (!isRH()) return; const d0 = (document.querySelector('[data-sxf="vmdate"]') || {}).value, ty = (document.querySelector('[data-sxf="vmtype"]') || {}).value; if (!d0 || d0 > TODAY()) return toast('Date de visite invalide.', 'n'); const c = C(id); DB().vm[c.id] = DB().vm[c.id] || []; DB().vm[c.id].push({ date: d0, type: ty, by: nm(me()), at: new Date().toISOString() }); vst.open = null; audit('Visite médicale enregistrée : ' + nm(c) + ' · ' + ty + ' du ' + fr(d0)); save(); toast('Visite enregistrée : prochaine échéance le ' + fr(vmNext(c).next) + '.'); repaintGp(); break; }
    case 'vmcsv': { const L = scope().map(c => ({ c, v: vmNext(c) })).filter(x => days(x.v.next) <= 90).sort((a, b) => a.v.next.localeCompare(b.v.next)); const rows = [['matricule', 'nom', 'prenom', 'date_naissance', 'service', 'poste', 'site', 'type_contrat', 'derniere_visite', 'type_derniere_visite', 'prochaine_echeance', 'motif']].concat(L.map(({ c, v }) => [c.matricule || c.id, c.nom, c.prenom, c.date_naissance || '', c.code_service, c.intitule_poste || '', c.site || '', c.type_contrat, v.last ? v.last.date : '', v.last ? v.last.type : '', v.next, days(v.next) < 0 ? 'en retard' : 'à planifier'])); const csv = '﻿' + rows.map(r => r.map(x => { x = String(x ?? ''); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(';')).join('\r\n'); dl('Visites_a_planifier_' + TODAY() + '.csv', new Blob([csv], { type: 'text/csv' })); audit('Export des visites médicales à planifier (' + L.length + ')'); break; }
  }
}
const repaintGp = () => { const h = document.getElementById('gp-host'); if (h && window.__GP_TAB && window.__GP_TAB() === 'vm') { const g = h.querySelector('.gp'); if (g) g.innerHTML = vmView(); } else E().render(); };
document.addEventListener('click', e => { const t = e.target.closest('[data-sx]'); if (!t) return; e.preventDefault(); try { act(t.dataset.sx, t.dataset.id || ''); } catch (err) { console.error('[SX]', err); toast('Une erreur est survenue.', 'n'); } });
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-sxform="insc"]'); if (!f) return; e.preventDefault();
  const fo = (DB().forms || []).find(x => x.id == f.dataset.id), sid = +f.querySelector('[name=sess]').value, u = me();
  if ((DB().insc || []).some(i => i.collabId == u.id && i.sessId == sid && !['Refusée', 'Annulée'].includes(i.statut))) return toast('Une demande existe déjà pour cette session.', 'n');
  DB().insc.push({ id: Math.max(0, ...DB().insc.map(i => i.id)) + 1, collabId: u.id, formId: fo.id, sessId: sid, statut: 'Demandée', motif: '', motivation: (f.querySelector('[name=mot]') || {}).value || '', at: TODAY() });
  audit('Demande d’inscription : ' + nm(u) + ' · ' + fo.titre); save(); document.getElementById('sx-dlg').remove(); toast('Demande envoyée à votre manager (' + nm(C(u.id_manager)) + ') pour validation.'); E().render();
});
document.addEventListener('change', e => { const t = e.target; if (!t.matches) return; if (t.matches('[data-sxf="vmsvc"]')) { vst.svc = t.value; repaintGp(); } if (t.matches('[data-sxf="osvc"]')) { ost.svc = t.value; E().render(); } });

function onRender() {
  try {
    if (!E() || !S() || !S().user || S().cmode) return; seed(); css(); autoStage();
    const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
    strip(main); entBtn(main); formaCat(main); formaBil(main); recrut(main); onbView(main); orga(main); stats(main);
  } catch (err) { console.error('[SX]', err); }
}
window.addEventListener('eun:render', () => setTimeout(onRender, 30));
new MutationObserver(() => { clearTimeout(onRender.t); onRender.t = setTimeout(() => { try { const m = document.querySelector('main'); if (!m || !S() || !S().user || S().cmode) return; formaCat(m); formaBil(m); if (['recrut', 'cand'].includes(S().view)) { relabel(m); const d = document.getElementById('at-drawer'); if (d) relabel(d); } onbView(m); } catch (e) {} }, 80); }).observe(document.documentElement, { childList: true, subtree: true });
if (window.__EUN) setTimeout(onRender, 0);
window.__SOUT = { alerts, vmView, vmNext, eppNext, onbPdf, bilPdf, statsPdf, entPdf, pdfDoc, STL, ost };
function css() {
  if (document.getElementById('sx-css')) return; const s = document.createElement('style'); s.id = 'sx-css';
  s.textContent = `
.sx-al{background:#fff;border:1px solid #E1E9F3;border-radius:16px;padding:14px 16px;margin:0 0 18px;box-shadow:0 1px 2px rgba(16,42,67,.04),0 6px 20px rgba(16,42,67,.04);color:#102A43}
.sx-al header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px}.sx-al header>div{display:flex;flex-direction:column;gap:2px}.sx-al header b{display:flex;align-items:center;gap:8px;font-size:15.5px}.sx-al header small{font-size:12px;color:#52667F}.sx-lk{border:0;background:none;color:#1F63C6;font:600 13px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}
.sx-chips{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:10px}@media (max-width:800px){.sx-chips{grid-template-columns:repeat(2,minmax(0,1fr))}}
.sx-chip{display:flex;align-items:center;gap:10px;border:1px solid #E1E9F3;background:#FBFCFE;border-radius:12px;padding:8px 12px;cursor:pointer;text-align:left;font:inherit;color:inherit;border-left-width:5px}.sx-chip b{font-size:22px}.sx-chip span{display:flex;flex-direction:column;font-weight:700;font-size:13px}.sx-chip small{font-weight:500;font-size:11px;color:#64748B}
.sx-chip.r{border-left-color:#B42318}.sx-chip.r b{color:#B42318}.sx-chip.o{border-left-color:#D97706}.sx-chip.o b{color:#B45309}.sx-chip.v{border-left-color:#15803D}.sx-chip.v b{color:#15803D}.sx-chip.all{border-left-color:#1F63C6}.sx-chip.on{box-shadow:0 0 0 2px #1F63C6 inset;background:#F3F8FF}
.sx-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}.sx-list li{display:grid;grid-template-columns:10px 190px minmax(0,1fr) 90px 110px;gap:10px;align-items:center;padding:7px 4px;border-top:1px solid #EEF2F7;font-size:13px}.sx-list li.none{display:block;color:#64748B}
.sx-list i{width:10px;height:10px;border-radius:50%}.sx-list li.r i{background:#B42318}.sx-list li.o i{background:#D97706}.sx-list li.v i{background:#15803D}.sx-ty{font-size:11.5px;font-weight:700;color:#52667F;text-transform:uppercase;letter-spacing:.03em}.sx-who{border:0;background:none;padding:0;text-align:left;font:inherit;color:#0F2A4C;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sx-who:hover{color:#1F63C6;text-decoration:underline}.sx-due{color:#52667F}.sx-d{text-align:right}.sx-list li.r .sx-d{color:#B42318}.sx-list li.o .sx-d{color:#B45309}.sx-list li.v .sx-d{color:#15803D}
@media (max-width:900px){.sx-list li{grid-template-columns:10px minmax(0,1fr) 90px}.sx-ty,.sx-due{display:none}}
.sx-cl li{grid-template-columns:10px 110px minmax(0,1fr) auto}
.sx-pill{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11.5px;font-weight:700}.sx-pill.r{background:#FDECEC;color:#B42318}.sx-pill.o{background:#FEF3E2;color:#B45309}.sx-pill.v{background:#E7F6EC;color:#15803D}.sx-pill.ok{background:#EEF2F6;color:#475569}
#gp-host tr.sx-form td{background:#F5F9FF}#gp-host tr.sx-form label{display:inline-flex;align-items:center;gap:6px;margin-right:12px;font-size:12.5px;font-weight:600}#gp-host tr.sx-form input,#gp-host tr.sx-form select{height:32px;border:1px solid #D8E3F0;border-radius:8px;padding:0 8px;font:inherit}#gp-host td small{display:block;color:#64748B;font-size:11.5px}#gp-host .gp-bar>select{height:38px;border:1px solid #D8E3F0;border-radius:9px;padding:0 10px;font:inherit;font-size:13px}
.sx-ins{margin-right:6px}.sx-pl{display:block;font-size:11px;color:#15803D;margin:3px 0}
.sx-bilbar,.sx-onb{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;background:linear-gradient(120deg,#F3F8FF,#fff);border:1px solid #BFD3F2;border-radius:14px;padding:12px 16px;margin:12px 0}.sx-bilbar>div,.sx-onb>div{display:flex;flex-direction:column;gap:3px}.sx-bilbar b,.sx-onb b{font-size:14.5px;color:#0F2A4C;display:flex;align-items:center;gap:6px}.sx-bilbar small,.sx-onb small{font-size:12px;color:#52667F}.sx-onb{background:linear-gradient(120deg,#EFFAF3,#fff);border-color:#A7DDB9}
.sx-org{margin:12px 0}.sx-org>label{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:13px}.sx-org select{height:38px;border:1px solid #D8E3F0;border-radius:9px;padding:0 10px;font:inherit;font-size:13px;min-width:280px}
.sx-tree{margin-top:12px;background:#fff;border:1px solid #E1E9F3;border-radius:14px;padding:14px;overflow:auto}.sx-org-t,.sx-org-t ul{list-style:none;margin:0;padding-left:0}.sx-org-t ul{padding-left:28px;border-left:2px solid #E1E9F3;margin-left:16px}.sx-org-t li{margin:6px 0}
.sx-node{display:inline-flex;align-items:center;gap:10px;border:1px solid #DCE5F0;background:#fff;border-radius:12px;padding:7px 12px;cursor:pointer;font:inherit;color:inherit;text-align:left}.sx-node:hover{border-color:#1F63C6;box-shadow:0 4px 12px rgba(31,99,198,.12)}.sx-node>span:nth-child(2){display:flex;flex-direction:column}.sx-node small{font-size:11.5px;color:#64748B}.sx-node em{font-style:normal;font-size:11px;font-weight:700;background:#EEF4FD;color:#1F63C6;border-radius:9px;padding:0 7px}
.sx-ins{vertical-align:middle}#sx-dlg{position:fixed;inset:0;z-index:9200;background:rgba(10,24,44,.55);display:flex;align-items:center;justify-content:center;padding:16px}.sx-db{background:#fff;border-radius:16px;width:min(560px,100%);box-shadow:0 24px 60px rgba(0,0,0,.3);overflow:hidden;color:#102A43}.sx-db header{position:relative;padding:16px 52px 12px 18px;border-bottom:1px solid #E1EAF6;display:flex;flex-direction:column;gap:2px}.sx-db header b{font-size:17px}.sx-db header small{color:#52667F;font-size:12.5px}.sx-x{position:absolute;top:12px;right:12px;border:0;background:#EEF2F6;width:34px;height:34px;border-radius:50%;font-size:21px;cursor:pointer}
.sx-dc{padding:16px 18px;display:flex;flex-direction:column;gap:12px}.sx-dc label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600}.sx-dc select,.sx-dc textarea{border:1px solid #D8E3F0;border-radius:9px;padding:8px 10px;font:inherit;font-size:13px}.sx-note{font-size:12px;color:#52667F;margin:0}.sx-err{color:#B42318;font-size:13px}.sx-db footer{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid #E1EAF6}
.sx-flow{list-style:none;margin:0;padding:0;display:flex;gap:6px}.sx-flow li{flex:1;text-align:center;font-size:11.5px;font-weight:700;color:#64748B;background:#F1F5FA;border-radius:8px;padding:6px}.sx-flow li.on{background:#1F63C6;color:#fff}
.sx-av{width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#DCE8FA,#C7D8F3);color:#174C9A;display:grid;place-items:center;font-weight:700;font-size:11.5px;flex:none}`;
  document.head.appendChild(s);
}
})();
