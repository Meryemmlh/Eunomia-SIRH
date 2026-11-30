/* =====================================================================
   Eunomia HR · Paie (module inspiré des solutions de paie du marché)
   Cycle de paie mensuel complet : collecte des variables, contrôles,
   calcul, validation, virements SEPA, DSN, clôture ; bulletins clarifiés
   (PDF), journal et écritures comptables, simulateur brut / net,
   masse salariale. Remplace l'écran « Paie (simulation) » de l'application.
   Calculs pédagogiques : taux indicatifs et paramétrables.
   ===================================================================== */
(function () {
'use strict';
if (window.__PAY_LOADED) return; window.__PAY_LOADED = true;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const C = id => DB().collabs.find(c => c.id == id);
const me = () => S().user, isRH = () => !!(S().user && S().user.profil_acces === 'RH_ADMIN');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = c => c ? (c.prenom || '') + ' ' + (c.nom || '') : '—';
const p2 = n => String(n).padStart(2, '0');
const TODAY = () => { try { return E().TODAY || new Date().toISOString().slice(0, 10); } catch (e) { return new Date().toISOString().slice(0, 10); } };
const r2 = n => Math.round((+n || 0) * 100) / 100;
const eur = n => (+n || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const eur0 = n => Math.round(+n || 0).toLocaleString('fr-FR') + ' €';
const num = (n, d = 2) => (+n || 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = n => num(n, n % 1 ? (String(n).split('.')[1] || '').length > 2 ? 3 : 2 : 2) + ' %';
const fr = s => s ? new Date(s + 'T12:00:00').toLocaleDateString('fr-FR') : '—';
const frT = s => s ? new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
const nowS = () => new Date().toISOString();
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const ymLabel = ym => { const [y, m] = ym.split('-'); return MOIS[+m - 1] + ' ' + y; };
const ymCap = ym => { const l = ymLabel(ym); return l[0].toUpperCase() + l.slice(1); };
const lastDay = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const addM = (ym, n) => { let [y, m] = ym.split('-').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return y + '-' + p2(m); };
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: nowS(), by: nm(me()), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const SVC = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Comptabilité et finance', COM: 'Commercial', MKT: 'Marketing', LOG: 'Logistique', PROD: 'Production', JUR: 'Juridique', ACH: 'Achats', DG: 'Direction générale', VENTES: 'Ventes' };
const svcN = k => SVC[k] || k || '—';
const FR_SITES = ['Paris', 'Lyon', 'Nantes'];
const svg = (d, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const B = (l, a, id = '', cls = '', x = '') => `<button type="button" class="py-btn ${cls}" data-py="${a}"${id !== '' ? ` data-id="${esc(id)}"` : ''} ${x}>${l}</button>`;
const badge = (t, k) => `<span class="py-b ${k || 'g'}">${esc(t)}</span>`;
const K = (v, l, s, k) => `<div class="py-kpi ${k || ''}"><b>${v}</b><span>${esc(l)}</span>${s ? `<small>${esc(s)}</small>` : ''}</div>`;
const ini = c => c ? ((c.prenom || ' ')[0] + (c.nom || ' ')[0]).toUpperCase() : '?';
const av = (c, s = 28) => c && c.photo ? `<img class="py-av" src="${esc(c.photo)}" alt="" style="width:${s}px;height:${s}px">` : `<span class="py-av py-avi" style="width:${s}px;height:${s}px;font-size:${Math.round(s * .38)}px">${esc(ini(c))}</span>`;
const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ---------------- paramètres ---------------- */
const DEF = {
  pmss: 4005, smicH: 12.31, smicM: 1867.02, heures: 151.67,
  maladie: 13, maladieRed: 7, famille: 5.25, familleRed: 3.45, at: 0.9,
  vieilPlafS: 6.90, vieilPlafP: 8.55, vieilDepS: 0.40, vieilDepP: 2.02,
  t1S: 3.15, t1P: 4.72, cegT1S: 0.86, cegT1P: 1.29, t2S: 8.64, t2P: 12.95, cegT2S: 1.08, cegT2P: 1.62, cetS: 0.14, cetP: 0.21,
  apecS: 0.024, apecP: 0.036, prevCadreP: 1.50, prevS: 0.40, prevP: 0.60,
  chomage: 4.05, ags: 0.25, fnal: 0.10, csa: 0.30, formation: 1.00, apprent: 0.68,
  csgDed: 6.80, csgNonDed: 2.40, crds: 0.50, abatt: 98.25, redHS: 11.31,
  mutS: 35, mutP: 45, trVal: 9, trPart: 60, navigo: 50,
  vm: { Paris: 3.20, Lyon: 2.00, Nantes: 2.00 },
  mode: 'forfait', fS: 22, fP: 42
};
const PAS_GRID = [0, 1.5, 3.2, 4.8, 6.4, 7.9, 9.3, 11.1, 12.6];
function ensure() {
  const d = DB(); if (!d) return;
  if (!d.pay || typeof d.pay !== 'object') d.pay = { params: JSON.parse(JSON.stringify(DEF)), per: {}, pas: {}, iban: {}, log: [] };
  const P = d.pay;
  P.params = Object.assign(JSON.parse(JSON.stringify(DEF)), P.params || {});
  if (d.paie) { if (d.paie.mutuelle) P.params.mutS = +d.paie.mutuelle; if (d.paie.tr_val) P.params.trVal = +d.paie.tr_val; if (d.paie.tr_part) P.params.trPart = +d.paie.tr_part; if (d.paie.transport) P.params.navigo = +d.paie.transport; }
  P.per = P.per || {}; P.pas = P.pas || {}; P.iban = P.iban || {}; P.log = P.log || [];
  pop().forEach(c => {
    if (P.pas[c.id] == null) P.pas[c.id] = PAS_GRID[hash('pas' + c.id) % PAS_GRID.length];
    if (!P.iban[c.id]) { const h = hash('iban' + c.id); P.iban[c.id] = { iban: 'FR76 3000 ' + String(h % 10000).padStart(4, '0') + ' ' + String((h >> 3) % 10000).padStart(4, '0') + ' •••• •••• ' + String((h >> 7) % 1000).padStart(3, '0'), bic: ['BNPAFRPP', 'SOGEFRPP', 'CRLYFRPP', 'AGRIFRPP', 'CCBPFRPP'][h % 5], ok: (h % 23) !== 0 }; }
  });
}
const PR = () => DB().pay.params;

/* ---------------- population ---------------- */
const isA = c => c && c.statut !== 'Sorti' && c.statut !== 'Inactif';
const inFrance = c => FR_SITES.includes(c.site || 'Paris');
const pop = () => DB().collabs.filter(c => isA(c) && inFrance(c) && c.salaire_brut_mensuel > 0).sort((a, b) => (a.nom || '').localeCompare(b.nom || ''));
const abroad = () => DB().collabs.filter(c => isA(c) && !inFrance(c));
const curYM = () => TODAY().slice(0, 7);
const periods = () => { const L = [], c = curYM(); for (let i = 0; i < 12; i++) L.push(addM(c, -i)); const O = (DB().pay && DB().pay.opened) || []; return [...new Set(O.concat(L))].sort().reverse(); };
const isCadre = c => /cadre/i.test(c.niveau_classification || '');
const years = c => c.date_embauche ? (new Date(TODAY()) - new Date(c.date_embauche)) / 31557600000 : 0;

/* ---------------- état d'une période ---------------- */
function per(ym) {
  const P = DB().pay; if (!P.per[ym]) P.per[ym] = { steps: {}, vars: {}, just: {}, snaps: null, sepa: null, dsn: null };
  const o = P.per[ym];
  if (ym < curYM() && !o.steps.clo) { const at = addM(ym, 1) + '-05T09:00:00.000Z'; STEPS.forEach(s => o.steps[s[0]] = { at, by: 'Anne ROBERT' }); o.sepa = o.sepa || { at: ym + '-' + p2(Math.min(28, lastDay(ym))) + 'T08:00:00.000Z', ref: 'SEPA-' + ym.replace('-', '') + '-01' }; o.dsn = o.dsn || { at: addM(ym, 1) + '-05T10:00:00.000Z', ref: 'DSN-' + ym.replace('-', '') + '-01', st: 'Accusé de réception reçu' }; }
  return o;
}
const closed = ym => !!per(ym).steps.clo;
function varsOf(ym, c) {
  const o = per(ym); if (o.vars[c.id]) return o.vars[c.id];
  const h = hash(ym + ':' + c.id), m = +ym.slice(5);
  const v = { hs25: h % 7 === 0 ? 4 + (h % 5) : 0, hs50: h % 19 === 0 ? 2 : 0, prime: (m === 12 && h % 3 === 0) ? 500 : h % 29 === 0 ? 300 : 0, primeObj: (m === 6 || m === 12) && isCadre(c) ? Math.round(c.salaire_brut_mensuel * .08) : 0, tr: c.type_contrat === 'Stage' ? 0 : 16 + (h % 5), acompte: h % 31 === 0 ? 400 : 0, navigo: c.site === 'Paris' && h % 4 !== 0 ? 1 : 0, autoAbs: true };
  if (ym < curYM()) return v;
  o.vars[c.id] = v; return v;
}
/* absences validées du mois, en jours ouvrés */
function absOf(ym, c) {
  const a0 = ym + '-01', a1 = ym + '-' + p2(lastDay(ym)), R = { CP: 0, RTT: 0, Maladie: 0, Autre: 0 };
  (DB().abs || []).filter(a => a.collabId == c.id && a.statut === 'Approuvée' && a.debut <= a1 && a.fin >= a0 && R[a.type] != null).forEach(a => {
    let d = new Date((a.debut > a0 ? a.debut : a0) + 'T12:00:00'); const e = new Date((a.fin < a1 ? a.fin : a1) + 'T12:00:00'); let n = 0;
    while (d <= e) { const w = d.getDay(); if (w && w < 6) n++; d.setDate(d.getDate() + 1); }
    R[a.type] += n;
  });
  return R;
}

/* ---------------- moteur de calcul ---------------- */
function calc(c, ym, vOver) {
  const P = PR(), v = vOver || varsOf(ym, c), A = Object.assign(absOf(ym, c), v.absOv || {}), tt = +(v.ttOv || c.taux_temps_travail) || 1, cadre = v.cadreOv != null ? !!v.cadreOv : isCadre(c);
  const base = r2(v.baseOv != null && v.baseOv !== '' ? +v.baseOv : c.salaire_brut_mensuel), hr = base / (P.heures * tt), dj = base / 21.67;
  const L = []; // gains
  const add = (code, lib, b, t, m, k) => L.push({ code, lib, base: b, taux: t, mt: r2(m), k: k || 'g' });
  const stage = c.type_contrat === 'Stage', appr = c.type_contrat === 'Alternance';
  add('1000', stage ? 'Gratification de stage' : appr ? 'Salaire de base (apprenti)' : 'Salaire de base', r2(P.heures * tt), r2(hr), base);
  const y = years(c), pal = ((DB().paie && DB().paie.paliers) || [{ ans: 5, prime: 1 }, { ans: 10, prime: 2 }, { ans: 15, prime: 3 }]).filter(p => y >= p.ans).map(p => p.prime), anc = pal.length ? Math.max(...pal) : 0;
  if (anc && !stage) add('1100', 'Prime d’ancienneté', base, anc + ' %', base * anc / 100);
  const hs = r2((+v.hs25 || 0) * hr * 1.25 + (+v.hs50 || 0) * hr * 1.5);
  if (+v.hs25) add('1200', 'Heures supplémentaires à 25 %', +v.hs25, r2(hr * 1.25), (+v.hs25) * hr * 1.25);
  if (+v.hs50) add('1210', 'Heures supplémentaires à 50 %', +v.hs50, r2(hr * 1.5), (+v.hs50) * hr * 1.5);
  if (+v.prime) add('1300', 'Prime exceptionnelle', '', '', +v.prime);
  if (+v.primeObj) add('1310', 'Prime sur objectifs', '', '', +v.primeObj);
  const XL = (v.lines || []).filter(l => l && l.lib && +l.mt);
  XL.filter(l => l.soumis).forEach((l, i) => add('19' + p2(i + 10), l.lib, l.base || '', l.taux || '', l.type === 'ret' ? -Math.abs(+l.mt) : Math.abs(+l.mt)));
  if (v.autoAbs !== false) {
    if (A.CP) { add('2000', 'Absence congés payés', A.CP + ' j', r2(dj), -A.CP * dj); add('2010', 'Indemnité de congés payés', A.CP + ' j', r2(dj), A.CP * dj); }
    if (A.RTT) { add('2020', 'Absence RTT', A.RTT + ' j', r2(dj), -A.RTT * dj); add('2030', 'Indemnité RTT', A.RTT + ' j', r2(dj), A.RTT * dj); }
    if (A.Maladie) { add('2100', 'Absence maladie', A.Maladie + ' j', r2(dj), -A.Maladie * dj); add('2110', 'Maintien de salaire (subrogation)', A.Maladie + ' j', '90 %', A.Maladie * dj * .9); }
    if (A.Autre) add('2200', 'Absence autorisée rémunérée', A.Autre + ' j', '', 0);
  }
  const brut = r2(L.reduce((s, x) => s + x.mt, 0));
  const pm = P.pmss, T1 = Math.min(brut, pm), T2 = Math.max(0, Math.min(brut, 8 * pm) - pm), smic25 = 2.5 * P.smicM, smic35 = 3.5 * P.smicM;
  // assiette : franchise stagiaire, exonération salariale apprenti (part sous 50 % du SMIC)
  const franch = stage ? Math.min(brut, 0.15 * 30 * P.heures) : 0, bS = Math.max(0, brut - franch), bSal = appr ? Math.max(0, bS - .5 * P.smicM) : bS;
  const T1s = Math.min(bS, pm), T2s = Math.max(0, Math.min(bS, 8 * pm) - pm), kS = bS ? bSal / bS : 0;
  const CT = [];
  const ct = (grp, lib, b, ts, tp, o = {}) => { const ms = o.ms != null ? o.ms : b * ts / 100 * (o.k == null ? kS : o.k), mp = o.mp != null ? o.mp : b * tp / 100; CT.push({ grp, lib, base: r2(b), ts, tp, ms: r2(ms), mp: r2(mp), note: o.note }); };
  ct('SANTÉ', 'Sécurité sociale - maladie, maternité, invalidité, décès', bS, 0, brut < smic25 ? P.maladieRed : P.maladie);
  ct('SANTÉ', 'Complémentaire santé', '', 0, 0, { ms: stage ? 0 : P.mutS, mp: stage ? 0 : P.mutP });
  if (cadre) ct('SANTÉ', 'Prévoyance cadres (art. 1 ANI 2017)', T1s, 0, P.prevCadreP); else ct('SANTÉ', 'Prévoyance', T1s, P.prevS, P.prevP, { k: 1 });
  ct('ACCIDENTS DU TRAVAIL - MALADIES PROFESSIONNELLES', 'Accidents du travail - maladies professionnelles', bS, 0, P.at);
  ct('RETRAITE', 'Sécurité sociale plafonnée', T1s, P.vieilPlafS, P.vieilPlafP);
  ct('RETRAITE', 'Sécurité sociale déplafonnée', bS, P.vieilDepS, P.vieilDepP);
  ct('RETRAITE', 'Complémentaire tranche 1 (Agirc-Arrco)', T1s, P.t1S, P.t1P);
  ct('RETRAITE', 'Contribution d’équilibre général T1', T1s, P.cegT1S, P.cegT1P);
  if (T2s > 0) { ct('RETRAITE', 'Complémentaire tranche 2 (Agirc-Arrco)', T2s, P.t2S, P.t2P); ct('RETRAITE', 'Contribution d’équilibre général T2', T2s, P.cegT2S, P.cegT2P); ct('RETRAITE', 'Contribution d’équilibre technique', Math.min(bS, 8 * pm), P.cetS, P.cetP); }
  if (cadre) ct('RETRAITE', 'APEC', Math.min(bS, 4 * pm), P.apecS, P.apecP);
  ct('FAMILLE', 'Allocations familiales', bS, 0, brut < smic35 ? P.familleRed : P.famille);
  ct('ASSURANCE CHÔMAGE', 'Chômage', Math.min(bS, 4 * pm), 0, P.chomage);
  ct('ASSURANCE CHÔMAGE', 'AGS (garantie des salaires)', Math.min(bS, 4 * pm), 0, P.ags);
  const vm = P.vm[c.site] || 0;
  ct('AUTRES CONTRIBUTIONS DUES PAR L’EMPLOYEUR', 'FNAL, CSA, formation, apprentissage' + (vm ? ', versement mobilité' : ''), bS, 0, 0, { mp: T1s * P.fnal / 100 + bS * (P.csa + P.formation + (stage ? 0 : P.apprent) + vm) / 100 });
  const csgB = (bSal) * P.abatt / 100 + (stage ? 0 : P.mutP);
  ct('CSG / CRDS', 'CSG déductible de l’impôt sur le revenu', r2(csgB), P.csgDed, 0, { ms: csgB * P.csgDed / 100 });
  ct('CSG / CRDS', 'CSG / CRDS non déductibles de l’impôt sur le revenu', r2(csgB), r2(P.csgNonDed + P.crds), 0, { ms: csgB * (P.csgNonDed + P.crds) / 100 });
  if (P.mode === 'forfait') { CT.length = 0; CT.push({ grp: 'COTISATIONS (TAUX FORFAITAIRES)', lib: 'Cotisations salariales forfaitaires', base: r2(brut), ts: P.fS, tp: 0, ms: r2(brut * P.fS / 100), mp: 0 }, { grp: 'COTISATIONS (TAUX FORFAITAIRES)', lib: 'Cotisations patronales forfaitaires', base: r2(brut), ts: 0, tp: P.fP, ms: 0, mp: r2(brut * P.fP / 100) }); if (!stage && P.mutS) CT.push({ grp: 'AUTRES RETENUES', lib: 'Mutuelle (part salariale)', base: '', ts: 0, tp: 0, ms: r2(P.mutS), mp: 0 }); }
  const redHS = P.mode === 'forfait' ? 0 : hs ? r2(Math.min(hs * P.redHS / 100, CT.reduce((s, x) => s + x.ms, 0))) : 0;
  const cotS = r2(CT.reduce((s, x) => s + x.ms, 0)), cotP = r2(CT.reduce((s, x) => s + x.mp, 0));
  const tr = +v.tr || 0, trSal = r2(tr * P.trVal * (100 - P.trPart) / 100), trPat = r2(tr * P.trVal * P.trPart / 100);
  const nav = +v.navigo ? P.navigo : 0;
  const NS = XL.filter(l => !l.soumis).map(l => ({ lib: l.lib, mt: r2(l.type === 'ret' ? -Math.abs(+l.mt) : Math.abs(+l.mt)), imp: !!l.imp })), nsT = r2(NS.reduce((a, x) => a + x.mt, 0)), nsImp = r2(NS.filter(x => x.imp).reduce((a, x) => a + x.mt, 0));
  const netAvant = r2(brut - cotS + redHS - trSal + nav + nsT);
  const nonDed = CT.filter(x => x.lib.startsWith('CSG / CRDS non')).reduce((s, x) => s + x.ms, 0);
  const hsNet = hs ? r2(hs * (1 - (cotS / Math.max(1, brut))) + redHS) : 0;
  const netImp = r2(Math.max(0, brut - cotS + redHS + nonDed + (stage ? 0 : P.mutP) - hsNet + nsImp));
  const netSocial = r2(brut - cotS + redHS);
  const tauxPas = P.mode === 'forfait' ? 0 : v.pasOv != null && v.pasOv !== '' ? +v.pasOv : (DB().pay.pas[c.id] ?? 0), pas = r2(netImp * tauxPas / 100);
  const acompte = +v.acompte || 0;
  const netPaye = r2(netAvant - pas - acompte);
  return { c, ym, v, A, base, tt, NS, nsT, brut, L, CT, cotS, cotP, redHS, trSal, trPat, tr, nav, netAvant, netImp, netSocial, tauxPas, pas, acompte, netPaye, cout: r2(brut + cotP + trPat), T1, T2, hs, stage, appr, cadre };
}
const MEMO = {};
function slip(c, ym) {
  const o = per(ym);
  if (o.fin && o.fin[c.id]) { const f = o.fin[c.id]; return Object.assign({}, f.snap, { c, fin: { n: f.n, at: f.at, by: f.by } }); }
  if (o.snaps && o.snaps[c.id]) return Object.assign({}, o.snaps[c.id], { c });
  const k = ym + ':' + c.id + ':' + JSON.stringify(o.vars[c.id] || '') + ':' + JSON.stringify(PR()) + ':' + (DB().pay.pas[c.id]);
  if (MEMO[k]) return MEMO[k]; const r = calc(c, ym); MEMO[k] = r; return r;
}
const slipLite = s => ({ brut: s.brut, cotS: s.cotS, cotP: s.cotP, netAvant: s.netAvant, netImp: s.netImp, netSocial: s.netSocial, pas: s.pas, netPaye: s.netPaye, cout: s.cout, hs: s.hs, tauxPas: s.tauxPas });
function ytd(c, ym) {
  const y = ym.slice(0, 4), R = { brut: 0, netImp: 0, pas: 0, cotS: 0, cotP: 0, netSocial: 0, hs: 0 };
  for (let m = 1; m <= +ym.slice(5); m++) { const k = y + '-' + p2(m); if (c.date_embauche && c.date_embauche.slice(0, 7) > k) continue; const s = slip(c, k); Object.keys(R).forEach(x => R[x] += s[x] || 0); }
  Object.keys(R).forEach(x => R[x] = r2(R[x])); return R;
}
const paidIn = ym => pop().filter(c => !c.date_embauche || c.date_embauche.slice(0, 7) <= ym);
const totals = ym => { const T = { n: 0, brut: 0, cotS: 0, cotP: 0, netAvant: 0, netPaye: 0, pas: 0, cout: 0, hs: 0 }; paidIn(ym).forEach(c => { const s = slip(c, ym); T.n++; Object.keys(T).forEach(k => { if (k !== 'n') T[k] += s[k] || 0; }); }); Object.keys(T).forEach(k => T[k] = r2(T[k])); return T; };

/* ---------------- contrôles ---------------- */
function anomalies(ym) {
  const R = [], prev = addM(ym, -1), P = PR();
  paidIn(ym).forEach(c => {
    const s = slip(c, ym), ps = (!c.date_embauche || c.date_embauche.slice(0, 7) <= prev) ? slip(c, prev) : null;
    const add = (k, lvl, t, d) => R.push({ key: k + ':' + c.id, c, lvl, t, d });
    if (s.netPaye < 0) add('neg', 'bloq', 'Net à payer négatif', 'Net calculé : ' + eur(s.netPaye) + '. Vérifier l’acompte et les absences.');
    if (!s.stage && !s.appr && s.base < P.smicM * (+c.taux_temps_travail || 1) - .5) add('smic', 'bloq', 'Salaire de base inférieur au SMIC', 'Base ' + eur(s.base) + ' pour un SMIC proratisé de ' + eur(P.smicM * (+c.taux_temps_travail || 1)) + '.');
    if (ps && ps.brut && Math.abs(s.brut - ps.brut) / ps.brut > .15) add('var', 'warn', 'Écart de brut supérieur à 15 % par rapport au mois précédent', ymCap(prev) + ' : ' + eur(ps.brut) + ' → ' + eur(s.brut) + '.');
    if ((+s.v.hs25 || 0) + (+s.v.hs50 || 0) > 20) add('hs', 'warn', 'Volume d’heures supplémentaires élevé', (+s.v.hs25 + +s.v.hs50) + ' h ce mois : vérifier le contingent annuel (220 h par défaut).');
    if (s.A.Maladie) add('mal', 'info', 'Arrêt maladie à déclarer', s.A.Maladie + ' jour(s) : signalement d’arrêt de travail à transmettre par DSN événementielle sous 5 jours.');
    const ib = DB().pay.iban[c.id]; if (!ib || !ib.ok) add('iban', 'bloq', 'Coordonnées bancaires à vérifier', 'IBAN absent ou rejeté par la banque : le virement ne pourra pas être émis.');
    if (s.tauxPas === 0 && s.netImp > 2000) add('pas', 'info', 'Taux de prélèvement à la source à 0 %', 'Taux transmis par la DGFiP (CRM) à confirmer.');
    if (c.type_contrat === 'CDD' && c.date_fin_contrat && c.date_fin_contrat.slice(0, 7) === ym) add('fin', 'warn', 'Fin de CDD ce mois', 'Prévoir l’indemnité de fin de contrat (10 %) et l’indemnité compensatrice de congés payés.');
  });
  return R;
}

/* ---------------- état d'écran ---------------- */
const STEPS = [['col', 'Collecte des variables', 'Saisie et reprise des absences validées'], ['ctl', 'Contrôles', 'Anomalies bloquantes levées'], ['cal', 'Calcul', 'Bulletins calculés'], ['val', 'Validation', 'Paie validée par la DRH'], ['pay', 'Paiement', 'Virements SEPA transmis'], ['dsn', 'DSN mensuelle', 'Déclaration déposée'], ['clo', 'Clôture', 'Période verrouillée, bulletins publiés']];
const TABS = [['cyc', 'Cycle de paie'], ['var', 'Variables'], ['bul', 'Bulletins'], ['ctl', 'Contrôles'], ['jrn', 'Journal et comptabilité'], ['sepa', 'Virements'], ['dsn', 'DSN'], ['ms', 'Masse salariale'], ['sim', 'Simulateur'], ['par', 'Paramètres']];
const st = { tab: 'cyc', ym: null, q: '', open: null, sim: { brut: 3200, cadre: false, tt: 1, pas: 4.8, hs: 0, prime: 0 }, simMode: 'b2n', simNet: 2500, run: 0, ms: 'mois' };
const YM = () => st.ym || curYM();
const doneSt = (ym, k) => !!per(ym).steps[k];
const nextStep = ym => STEPS.find(s => !doneSt(ym, s[0]));

/* ---------------- vues ---------------- */
function header() {
  const ym = YM(), o = per(ym), n = paidIn(ym).length, nx = nextStep(ym);
  return `<div class="py-top"><div><div class="py-ey">Rémunération et paie · France</div><div class="py-h1">Paie</div><p>Cycle mensuel de paie des salariés des sites français (${FR_SITES.join(', ')}) : variables, contrôles, calcul, validation, virements, DSN et clôture.</p></div>
  <div class="py-per"><label><span>Période de paie</span><select data-pyf="ym">${periods().map(p => `<option value="${p}"${p === ym ? ' selected' : ''}>${ymCap(p)}${per(p).steps.clo ? ' · clôturée' : ''}</option>`).join('')}</select></label>${closed(ym) ? badge('Période clôturée', 'o') : nx ? badge('Étape en cours : ' + nx[1], 'w') : ''}${window.__BI_API ? B(svg('M4 20V10M10 20V4M16 20v-7M22 20H2', 14) + ' Monitoring Interface paie', 'bi', '', 'ghost sm') : ''}${isRH() ? B(svg('M12 5v14M5 12h14', 14) + ' Ouvrir la période ' + ymLabel(addM(periods()[0], 1)), 'openper', '', 'ghost sm') : ''}<small>${n} bulletin(s) · ${abroad().length} salarié(s) des sites étrangers en paie locale · statut : ${closed(ym) ? 'Validée (clôturée, non modifiable)' : 'En cours'}</small></div></div>
  <div class="py-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" aria-selected="${st.tab === k}" class="${st.tab === k ? 'on' : ''}" data-py="tab" data-id="${k}">${esc(l)}${k === 'ctl' ? (() => { const n2 = anomalies(ym).filter(a => a.lvl === 'bloq' && !o.just[a.key]).length; return n2 ? `<span class="py-cnt">${n2}</span>` : ''; })() : ''}</button>`).join('')}</div>`;
}
function cycleV() {
  const ym = YM(), o = per(ym), T = totals(ym), prev = totals(addM(ym, -1)), nx = nextStep(ym), A = anomalies(ym), bl = A.filter(a => a.lvl === 'bloq' && !o.just[a.key]).length;
  const dv = (a, b) => b ? ((a - b) / b * 100) : 0, ev = (a, b) => { const d = dv(a, b); return (d >= 0 ? '+' : '') + num(d, 1) + ' % vs ' + ymLabel(addM(ym, -1)); };
  const big = DB().collabs.filter(isA).length >= 50, dsnDue = addM(ym, 1) + (big ? '-05' : '-15');
  const cal = [['Date limite de saisie des variables', ym + '-20'], ['Calcul et contrôles', ym + '-22'], ['Validation DRH', ym + '-24'], ['Virement des salaires', ym + '-' + p2(Math.min(28, lastDay(ym)))], ['Dépôt de la DSN', dsnDue], ['Paiement des cotisations URSSAF', dsnDue]];
  const stepAct = k => {
    if (closed(ym)) return '';
    if (k === 'col') return B('Valider la collecte', 'step', 'col');
    if (k === 'ctl') return bl ? `<span class="py-mut">${bl} anomalie(s) bloquante(s) à traiter</span> ${B('Voir les contrôles', 'tab', 'ctl', 'ghost sm')}` : B('Valider les contrôles', 'step', 'ctl');
    if (k === 'cal') return B('Lancer le calcul', 'calc');
    if (k === 'val') return B('Valider la paie', 'step', 'val');
    if (k === 'pay') return B('Générer le fichier de virement', 'sepa');
    if (k === 'dsn') return B('Générer et déposer la DSN', 'dsn');
    if (k === 'clo') return B('Clôturer la période', 'close', '', 'dark');
    return '';
  };
  return `<div class="py-kpis">${K(T.n, 'Bulletins', ymCap(ym))}${K(eur0(T.brut), 'Masse salariale brute', ev(T.brut, prev.brut))}${K(eur0(T.netPaye), 'Net à payer', 'après prélèvement à la source')}${K(eur0(T.cout), 'Coût employeur', 'brut + charges patronales + titres-restaurant')}${K(bl, 'Anomalies bloquantes', A.length + ' contrôle(s) au total', bl ? 'n' : 'o')}</div>
  <div class="py-grid2 w"><section class="py-card"><div class="py-ch"><h3>Étapes du cycle · ${esc(ymCap(ym))}</h3>${!closed(ym) && Object.keys(o.steps).length ? B('Rouvrir la dernière étape', 'reopen', '', 'link sm') : ''}</div>
  <ol class="py-steps">${STEPS.map(([k, l, d], i) => { const dn = o.steps[k], cur = nx && nx[0] === k; return `<li class="${dn ? 'done' : cur ? 'cur' : ''}"><span class="py-sn">${dn ? '✓' : i + 1}</span><div class="py-sb"><b>${esc(l)}</b><small>${dn ? esc(d) + ' · ' + esc(dn.by) + ', ' + frT(dn.at) : esc(d)}</small>${cur ? `<div class="py-sa">${stepAct(k)}</div>` : ''}${k === 'cal' && st.run && cur ? `<div class="py-prog"><u style="width:${st.run}%"></u></div>` : ''}</div></li>`; }).join('')}</ol></section>
  <section class="py-card"><h3>Calendrier de paie</h3><ul class="py-cal">${cal.map(([l, d]) => `<li class="${d < TODAY() ? 'past' : ''}"><span class="py-dt"><b>${d.slice(8)}</b><small>${MOIS[+d.slice(5, 7) - 1].slice(0, 4)}.</small></span><span>${esc(l)}</span></li>`).join('')}</ul><p class="py-mut">DSN mensuelle à déposer le ${fr(dsnDue)} (le 5 pour les entreprises d’au moins 50 salariés, le 15 sinon).</p>
  <h3 style="margin-top:14px">Répartition du coût employeur</h3>${bars([['Net versé aux salariés', T.netPaye, '#1F63C6'], ['Prélèvement à la source', T.pas, '#7C3AED'], ['Cotisations salariales', T.cotS - 0, '#0E7490'], ['Cotisations patronales', T.cotP, '#B45309']])}</section></div>
  <section class="py-card"><div class="py-ch"><h3>Points d’attention</h3>${B('Tous les contrôles', 'tab', 'ctl', 'link sm')}</div>${A.slice(0, 6).map(a => `<div class="py-al ${a.lvl}">${av(a.c, 26)}<span class="py-alt"><b>${esc(a.t)}</b><small>${esc(nm(a.c))} · ${esc(a.d)}</small></span>${o.just[a.key] ? badge('Traitée', 'o') : badge(a.lvl === 'bloq' ? 'Bloquante' : a.lvl === 'warn' ? 'À vérifier' : 'Information', a.lvl === 'bloq' ? 'n' : a.lvl === 'warn' ? 'w' : 'i')}</div>`).join('') || '<p class="py-empty">Aucune anomalie détectée.</p>'}</section>`;
}
function bars(rows) { const mx = Math.max(1, ...rows.map(r => r[1])); return `<div class="py-hb">${rows.map(([l, v, c]) => `<div class="py-hbr"><span>${esc(l)}</span><span class="py-hbt"><u style="width:${v / mx * 100}%;background:${c}"></u></span><b>${eur0(v)}</b></div>`).join('')}</div>`; }
function varV() {
  const ym = YM(), lock = closed(ym) || doneSt(ym, 'cal'), L = paidIn(ym).filter(c => !st.q || norm(nm(c) + ' ' + c.matricule).includes(norm(st.q)));
  const inp = (c, k, step = 1) => `<input type="number" min="0" step="${step}" value="${+varsOf(ym, c)[k] || 0}" data-pyf="v" data-id="${c.id}:${k}" ${lock ? 'disabled' : ''} aria-label="${k}">`;
  return `<div class="py-intro"><div><b>Éléments variables de paie · ${esc(ymCap(ym))}</b><span>Heures supplémentaires, primes, titres-restaurant, remboursement transport et acomptes. Les absences validées dans le module Temps et absences sont reprises automatiquement.${lock ? ' Les variables sont verrouillées : le calcul a été lancé.' : ''}</span></div><div class="py-acts">${lock ? '' : B('Importer un fichier de variables', 'varimp', '', 'ghost')}${B('Exporter les variables', 'varexp', '', 'ghost')}</div></div>
  <div class="py-filters"><input data-pyf="q" value="${esc(st.q)}" placeholder="Rechercher un salarié ou un matricule…" aria-label="Rechercher"><input type="file" id="py-varfile" accept=".csv,text/csv" hidden></div>
  <section class="py-card"><div class="py-tw"><table class="py-t vars"><thead><tr><th>Salarié</th><th>Absences reprises</th><th>HS 25 % (h)</th><th>HS 50 % (h)</th><th>Prime except. (€)</th><th>Prime objectifs (€)</th><th>Titres-restaurant</th><th>Navigo</th><th>Acompte (€)</th><th>Brut estimé</th></tr></thead><tbody>${L.map(c => { const v = varsOf(ym, c), A = absOf(ym, c), s = slip(c, ym); return `<tr><td><span class="py-who">${av(c)}<span><b>${esc(nm(c))}</b><small>${esc(c.matricule || '')} · ${esc(c.intitule_poste || '')}</small></span></span></td><td>${[A.CP && A.CP + ' j CP', A.RTT && A.RTT + ' j RTT', A.Maladie && A.Maladie + ' j maladie', A.Autre && A.Autre + ' j autre'].filter(Boolean).join(', ') || '<span class="py-mut">—</span>'}</td><td>${inp(c, 'hs25', .5)}</td><td>${inp(c, 'hs50', .5)}</td><td>${inp(c, 'prime', 50)}</td><td>${inp(c, 'primeObj', 50)}</td><td>${inp(c, 'tr')}</td><td><input type="checkbox" data-pyf="vnav" data-id="${c.id}" ${+v.navigo ? 'checked' : ''} ${lock ? 'disabled' : ''} aria-label="Navigo"></td><td>${inp(c, 'acompte', 50)}</td><td><b>${eur(s.brut)}</b></td></tr>`; }).join('')}</tbody></table></div><p class="py-mut">Format du fichier d’import : matricule;hs25;hs50;prime;primeObj;tr;acompte (séparateur point-virgule, première ligne d’en-têtes).</p></section>`;
}
function bulV() {
  const ym = YM(), L = paidIn(ym).filter(c => !st.q || norm(nm(c) + ' ' + c.matricule + ' ' + c.intitule_poste).includes(norm(st.q)));
  if (st.open) return slipView(C(st.open), ym);
  return `<div class="py-intro"><div><b>Bulletins de paie · ${esc(ymCap(ym))}</b><span>Bulletins au format clarifié, avec cumuls annuels, net social et prélèvement à la source.${closed(ym) ? ' Période clôturée : bulletins publiés dans le coffre-fort numérique des salariés.' : doneSt(ym, 'cal') ? ' Bulletins calculés, en attente de clôture.' : ' Aperçu provisoire : le calcul n’a pas encore été lancé.'}</span></div><div class="py-acts">${B(svg('M12 3v12M7 10l5 5 5-5M4 19h16', 14) + ' Tous les bulletins (PDF, .zip)', 'zipall', '', 'ghost')}</div></div>
  <div class="py-filters"><input data-pyf="q" value="${esc(st.q)}" placeholder="Rechercher un salarié…" aria-label="Rechercher"></div>
  <section class="py-card"><div class="py-tw"><table class="py-t"><thead><tr><th>Salarié</th><th>Version</th><th class="r">Brut</th><th class="r">Cotisations salariales</th><th class="r">Net avant impôt</th><th class="r">PAS</th><th class="r">Net payé</th><th class="r">Coût employeur</th><th></th></tr></thead><tbody>${L.map(c => { const s = slip(c, ym); return `<tr class="clk" data-py="open" data-id="${c.id}"><td><span class="py-who">${av(c)}<span><b>${esc(nm(c))}</b><small>${esc(c.intitule_poste || '')} · ${esc(c.site || '')}</small></span></span></td><td>${(per(ym).fin || {})[c.id] ? badge('Final V' + per(ym).fin[c.id].n, 'o') : badge('Projet', 'w')}<small class="py-mut" style="display:block">${esc(c.type_contrat)} · ${esc(c.niveau_classification || '')}</small></td><td class="r">${eur(s.brut)}</td><td class="r">${eur(s.cotS - s.redHS)}</td><td class="r">${eur(s.netAvant)}</td><td class="r">${eur(s.pas)} <small class="py-mut">${num(s.tauxPas, 1)} %</small></td><td class="r"><b>${eur(s.netPaye)}</b></td><td class="r">${eur(s.cout)}</td><td>${B('PDF', 'pdf', c.id, 'sm ghost')}</td></tr>`; }).join('')}</tbody><tfoot><tr><td colspan="2"><b>Total</b></td>${(() => { const T = L.map(c => slip(c, ym)).reduce((a, s) => { ['brut', 'cotS', 'netAvant', 'pas', 'netPaye', 'cout', 'redHS'].forEach(k => a[k] = (a[k] || 0) + s[k]); return a; }, {}); return `<td class="r">${eur(T.brut || 0)}</td><td class="r">${eur((T.cotS || 0) - (T.redHS || 0))}</td><td class="r">${eur(T.netAvant || 0)}</td><td class="r">${eur(T.pas || 0)}</td><td class="r"><b>${eur(T.netPaye || 0)}</b></td><td class="r">${eur(T.cout || 0)}</td><td></td>`; })()}</tr></tfoot></table></div></section>`;
}
const posOf = c => { const cad = /cadre/i.test(c.niveau_classification || ''), b = +c.salaire_brut_mensuel || 0; return cad ? (b > 6000 ? 'position 3.1, coefficient 170' : b > 4500 ? 'position 2.2, coefficient 130' : 'position 2.1, coefficient 115') : (b > 3000 ? 'ETAM 3.1, coefficient 400' : b > 2300 ? 'ETAM 2.2, coefficient 310' : 'ETAM 1.3, coefficient 250'); };
const deep = o => JSON.parse(JSON.stringify(o || {}));
const strip = r => JSON.parse(JSON.stringify(r, (k, v) => k === 'c' ? undefined : v));
function edInit(c, ym) { const v = deep(varsOf(ym, c)); v.lines = v.lines || []; st.ed = { cid: c.id, ym, v, sim: { pct: 3, net: 500 } }; }
function slipView(c, ym) {
  if (!c) { st.open = null; return bulV(); }
  const o = per(ym); o.fin = o.fin || {}; o.hist = o.hist || {};
  if (!st.ed || st.ed.cid !== c.id || st.ed.ym !== ym) edInit(c, ym);
  const fin = o.fin[c.id], locked = closed(ym) || !!fin, saved = slip(c, ym), prev = locked ? saved : calc(c, ym, st.ed.v), v = st.ed.v, H = o.hist[c.id] || [];
  const dirty = !locked && JSON.stringify(v) !== JSON.stringify(Object.assign({ lines: [] }, varsOf(ym, c)));
  const dl = (a, b) => { const d = r2(a - b); return d ? `<em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${num(d)}</em>` : '<em>=</em>'; };
  const label = fin ? 'version finale n° ' + fin.n : (H.length ? 'rectificatif en préparation (v' + (H[H.length - 1].n + 1) + ')' : 'projet');
  const n = (k, l, step = 1, suf = '', ph = '') => `<label class="py-ef"><span>${esc(l)}</span><span class="py-in"><input type="number" step="${step}" data-pyf="ed:${k}" value="${v[k] == null ? '' : esc(v[k])}" placeholder="${esc(ph)}" ${locked ? 'disabled' : ''}><i>${suf}</i></span></label>`;
  const A0 = absOf(ym, c), ab = (k, l) => `<label class="py-ef"><span>${esc(l)}</span><span class="py-in"><input type="number" min="0" step=".5" data-pyf="eda:${k}" value="${v.absOv && v.absOv[k] != null ? v.absOv[k] : A0[k]}" ${locked ? 'disabled' : ''}><i>j</i></span></label>`;
  const banner = fin ? `<div class="py-vb fin">${svg('M5 12l4 4 10-10', 16)}<span><b>Version finale n° ${fin.n}</b> validée par ${esc(fin.by)} le ${frT(fin.at)} : le bulletin est verrouillé et publié.</span>${closed(ym) ? '<small>Période clôturée : toute correction passera par une régularisation sur la paie suivante.</small>' : B('Créer un bulletin rectificatif', 'edrect', '', 'ghost sm')}</div>` : closed(ym) ? `<div class="py-vb fin"><span><b>Période clôturée.</b> Bulletin définitif ; une correction passera par une régularisation sur la paie suivante.</span></div>` : `<div class="py-vb draft">${svg('M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z', 16)}<span><b>Bulletin en ${esc(label)}</b> : chaque modification à droite recalcule le bulletin en direct. ${dirty ? '<b class="py-neg">Modifications non enregistrées.</b>' : 'Aucune modification en attente.'}</span></div>`;
  const panel = `<div class="py-ed" role="complementary" aria-label="Pilotage du bulletin">
    <section><h4>Simulation en direct</h4><div class="py-dif"><div><small>Brut</small><b>${eur(prev.brut)}</b>${locked ? '' : dl(prev.brut, saved.brut)}</div><div><small>Net payé</small><b>${eur(prev.netPaye)}</b>${locked ? '' : dl(prev.netPaye, saved.netPaye)}</div><div><small>Coût employeur</small><b>${eur(prev.cout)}</b>${locked ? '' : dl(prev.cout, saved.cout)}</div><div><small>Net imposable</small><b>${eur(prev.netImp)}</b>${locked ? '' : dl(prev.netImp, saved.netImp)}</div></div>${locked ? '' : `<div class="py-sq"><label><span>Augmentation du salaire de base</span><span class="py-in"><input type="number" step=".5" data-pyf="eds:pct" value="${esc(st.ed.sim.pct)}"><i>%</i></span></label>${B('Appliquer', 'edpct', '', 'sm ghost')}<label><span>Prime nette garantie</span><span class="py-in"><input type="number" step="50" data-pyf="eds:net" value="${esc(st.ed.sim.net)}"><i>€</i></span></label>${B('Calculer le brut', 'ednet', '', 'sm ghost')}</div>`}</section>
    <section><h4>Rémunération</h4>${n('baseOv', 'Salaire de base du mois', 10, '€', String(c.salaire_brut_mensuel))}${n('ttOv', 'Temps de travail', .1, '×', String(c.taux_temps_travail || 1))}<label class="py-ef"><span>Statut</span><select data-pyf="ed:cadreOv" ${locked ? 'disabled' : ''}><option value=""${v.cadreOv == null ? ' selected' : ''}>Selon le dossier (${isCadre(c) ? 'cadre' : 'non-cadre'})</option><option value="1"${v.cadreOv === 1 ? ' selected' : ''}>Cadre</option><option value="0"${v.cadreOv === 0 ? ' selected' : ''}>Non-cadre</option></select></label>${n('hs25', 'Heures supplémentaires à 25 %', .5, 'h')}${n('hs50', 'Heures supplémentaires à 50 %', .5, 'h')}${n('prime', 'Prime exceptionnelle', 50, '€')}${n('primeObj', 'Prime sur objectifs', 50, '€')}</section>
    <section><h4>Absences du mois</h4>${ab('CP', 'Congés payés')}${ab('RTT', 'RTT')}${ab('Maladie', 'Maladie (maintien 90 %)')}<p class="py-mut">Valeurs reprises du module Temps et absences, modifiables pour ce bulletin.</p></section>
    <section><h4>Rubriques supplémentaires</h4>${(v.lines || []).map((l, i) => `<div class="py-xl"><input data-pyf="edl:${i}:lib" value="${esc(l.lib)}" placeholder="Libellé (ex. prime de vacances)" ${locked ? 'disabled' : ''}><span class="py-in"><input type="number" step="10" data-pyf="edl:${i}:mt" value="${esc(l.mt)}" ${locked ? 'disabled' : ''}><i>€</i></span><select data-pyf="edl:${i}:type" ${locked ? 'disabled' : ''}><option value="gain"${l.type !== 'ret' ? ' selected' : ''}>Gain</option><option value="ret"${l.type === 'ret' ? ' selected' : ''}>Retenue</option></select><label class="py-ck"><input type="checkbox" data-pyf="edl:${i}:soumis" ${l.soumis ? 'checked' : ''} ${locked ? 'disabled' : ''}>soumis à cotisations</label><label class="py-ck"><input type="checkbox" data-pyf="edl:${i}:imp" ${l.imp ? 'checked' : ''} ${locked || l.soumis ? 'disabled' : ''}>imposable</label>${locked ? '' : `<button type="button" class="py-x" data-py="edldel" data-id="${i}" title="Supprimer">×</button>`}</div>`).join('') || '<p class="py-mut">Aucune.</p>'}${locked ? '' : `<div class="py-xa">${[['Prime de vacances', 300, 'gain', 1, 1], ['Avantage en nature véhicule', 250, 'gain', 1, 1], ['Indemnité forfaitaire de télétravail', 30, 'gain', 0, 0], ['Retenue pour absence injustifiée', 120, 'ret', 1, 1], ['Saisie sur salaire', 150, 'ret', 0, 0]].map(([l, m, t, so, im], i) => `<button type="button" class="py-chip" data-py="edlpre" data-id="${i}">+ ${esc(l)}</button>`).join('')}<button type="button" class="py-chip" data-py="edladd" data-id="">+ Rubrique libre</button></div>`}</section>
    <section><h4>Net et paiement</h4>${n('tr', 'Titres-restaurant', 1, 'nb')}<label class="py-ef"><span>Remboursement Navigo</span><input type="checkbox" data-pyf="ed:navigo" ${+v.navigo ? 'checked' : ''} ${locked ? 'disabled' : ''}></label>${n('acompte', 'Acompte déjà versé', 50, '€')}${n('pasOv', 'Taux de prélèvement à la source', .1, '%', String(DB().pay.pas[c.id] ?? 0))}</section>
    <section class="py-eda">${locked ? (fin && !closed(ym) ? B('Créer un bulletin rectificatif', 'edrect', '', 'ghost') : '') : `${B('Annuler les modifications', 'edreset', '', 'ghost' + (dirty ? '' : ' dis'))}${B('Enregistrer le brouillon', 'edsave', '', 'ghost')}${B(svg('M5 12l4 4 10-10', 14) + ' Valider la version finale', 'edfinal', '', 'dark')}`}</section>
    ${H.length ? `<section><h4>Historique des versions</h4><ul class="py-vh">${H.slice().reverse().map(h => `<li><b>Version ${h.n}${h.n > 1 ? ' (rectificative)' : ''}</b><small>${esc(h.by)} · ${frT(h.at)} · net ${eur(h.net)} · brut ${eur(h.brut)}</small>${B('PDF', 'pdfv', h.n, 'sm link')}</li>`).join('')}</ul></section>` : ''}
  </div>`;
  return `<div class="py-sl-bar">${B('← Retour aux bulletins', 'close1', '', 'ghost')}<span class="py-sp"></span>${B('Bulletin précédent', 'nav', -1, 'ghost sm')}${B('Bulletin suivant', 'nav', 1, 'ghost sm')}${B(svg('M12 3v12M7 10l5 5 5-5M4 19h16', 14) + (locked ? ' Télécharger en PDF' : ' Télécharger le projet (PDF)'), 'pdf', c.id)}</div>${banner}
  <div class="py-sle"><div class="py-slw">${slipDoc(c, ym, prev, { draft: !locked, label: fin ? 'V' + fin.n : '' })}</div>${panel}</div>`;
}
function slipDoc(c, ym, s, meta) {
  meta = meta || {};
  const Y = ytd(c, ym), grp = [...new Set(s.CT.map(x => x.grp))], ib = DB().pay.iban[c.id], pos = posOf(c);
  return `<article class="py-slip${meta.draft ? ' draft' : ''}"><div class="py-fict">Document fictif — simulation pédagogique</div>${meta.draft ? `<div class="py-wm" aria-hidden="true">PROJET · NON DÉFINITIF</div>` : ''}<header><div><b>EUNOMIA SAS</b><small>12 rue de l’Innovation · 75011 Paris<br>SIRET 912 345 678 00017 · APE 6202A<br>Convention collective : Syntec (IDCC 1486)<br>URSSAF Île-de-France</small></div><div class="py-slt"><span>BULLETIN DE PAIE${meta.label ? ' · ' + esc(meta.label) : ''}</span><b>${esc(ymCap(ym))}</b><small>Période du 01/${ym.slice(5)}/${ym.slice(0, 4)} au ${lastDay(ym)}/${ym.slice(5)}/${ym.slice(0, 4)}<br>Paiement le ${fr(ym + '-' + p2(Math.min(28, lastDay(ym))))} par virement</small></div><div class="py-emp"><b>${esc((c.prenom || '') + ' ' + (c.nom || '').toUpperCase())}</b><small>${esc(c.adresse || '')}<br>${esc(c.ville || '')}<br>Matricule ${esc(c.matricule || '')} · N° SS ${esc(nirMask(c))}<br>Emploi : ${esc(c.intitule_poste || '')}<br>Classification Syntec : ${esc(pos)} · ${esc(c.niveau_classification || '')}<br>Entrée le ${fr(c.date_embauche)} · ancienneté ${num(years(c), 1)} an(s)<br>${esc(c.type_contrat)} · horaire ${num(PR().heures * s.tt)} h · ${esc(c.site || '')}</small></div></header>
  <table class="py-st"><thead><tr><th>Éléments de paie</th><th class="r">Base</th><th class="r">Taux</th><th class="r">À ajouter</th><th class="r">À déduire</th></tr></thead><tbody>${s.L.map(x => `<tr><td>${esc(x.lib)}</td><td class="r">${typeof x.base === 'number' ? num(x.base) : esc(x.base)}</td><td class="r">${typeof x.taux === 'number' ? num(x.taux, 4) : esc(x.taux)}</td><td class="r">${x.mt >= 0 ? num(x.mt) : ''}</td><td class="r">${x.mt < 0 ? num(-x.mt) : ''}</td></tr>`).join('')}<tr class="tot"><td colspan="3">SALAIRE BRUT</td><td class="r">${num(s.brut)}</td><td></td></tr></tbody></table>
  <table class="py-st"><thead><tr><th>Cotisations et contributions sociales</th><th class="r">Base</th><th class="r">Taux salarial</th><th class="r">Part salarié</th><th class="r">Taux patronal</th><th class="r">Part employeur</th></tr></thead><tbody>${grp.map(g => `<tr class="grp"><td colspan="6">${esc(g)}</td></tr>` + s.CT.filter(x => x.grp === g).map(x => `<tr><td>${esc(x.lib)}</td><td class="r">${x.base === '' || x.base === 0 && !x.ts && !x.tp ? '' : num(x.base)}</td><td class="r">${x.ts ? num(x.ts, 3) : ''}</td><td class="r">${x.ms ? num(x.ms) : ''}</td><td class="r">${x.tp ? num(x.tp, 3) : ''}</td><td class="r">${x.mp ? num(x.mp) : ''}</td></tr>`).join('')).join('')}${s.redHS ? `<tr><td>Réduction de cotisations salariales sur heures supplémentaires</td><td class="r">${num(s.hs)}</td><td class="r">-${num(PR().redHS, 2)}</td><td class="r">-${num(s.redHS)}</td><td></td><td></td></tr>` : ''}<tr class="tot"><td colspan="3">TOTAL DES COTISATIONS ET CONTRIBUTIONS</td><td class="r">${num(s.cotS - s.redHS)}</td><td></td><td class="r">${num(s.cotP)}</td></tr></tbody></table>
  <table class="py-st"><tbody>${s.tr ? `<tr><td>Titres-restaurant (${s.tr} × ${num(PR().trVal)} €, part salariale ${100 - PR().trPart} %)</td><td class="r"></td><td class="r">-${num(s.trSal)}</td></tr>` : ''}${s.nav ? `<tr><td>Remboursement transports publics (50 %)</td><td class="r"></td><td class="r">${num(s.nav)}</td></tr>` : ''}${(s.NS || []).map(x => `<tr><td>${esc(x.lib)} <small class="py-mut">(non soumis${x.imp ? ', imposable' : ''})</small></td><td class="r"></td><td class="r">${x.mt < 0 ? '-' + num(-x.mt) : num(x.mt)}</td></tr>`).join('')}<tr class="net"><td>NET À PAYER AVANT IMPÔT SUR LE REVENU</td><td></td><td class="r">${num(s.netAvant)}</td></tr><tr><td>dont évolution de la rémunération liée à la suppression des cotisations chômage et maladie</td><td></td><td class="r">${num(s.brut * .0315)}</td></tr><tr><td>Impôt sur le revenu prélevé à la source · base ${num(s.netImp)} € · taux personnalisé ${num(s.tauxPas, 1)} %</td><td></td><td class="r">-${num(s.pas)}</td></tr>${s.acompte ? `<tr><td>Acompte versé</td><td></td><td class="r">-${num(s.acompte)}</td></tr>` : ''}<tr class="net big"><td>NET PAYÉ EN EUROS</td><td></td><td class="r">${num(s.netPaye)}</td></tr><tr><td>Mode de paiement : virement sur ${esc(ib ? ib.iban.replace(/^(.{9}).*(.{3})$/, '$1 •••• $2') : '—')}</td><td></td><td></td></tr><tr><td>Montant net social</td><td></td><td class="r">${num(s.netSocial)}</td></tr><tr><td>Total versé par l’employeur (coût total)</td><td></td><td class="r">${num(s.cout)}</td></tr></tbody></table>
  <div class="py-slf"><div><small>Cumuls annuels ${ym.slice(0, 4)}</small><span>Brut <b>${num(Y.brut)}</b></span><span>Net imposable <b>${num(Y.netImp)}</b></span><span>Impôt prélevé <b>${num(Y.pas)}</b></span><span>Heures supplémentaires exonérées <b>${num(Y.hs)}</b></span></div><div><small>Congés payés</small><span>Acquis N-1 <b>25,00</b></span><span>Acquis N <b>${num(Math.min(25, (+ym.slice(5) + 7) % 12 * 2.08 || 2.08))}</b></span><span>Solde <b>${num(c.solde_cp || 0)}</b></span></div></div>
  <p class="py-legal">Dans votre intérêt et pour vous aider à faire valoir vos droits, conservez ce bulletin de paie sans limitation de durée. Bulletin pédagogique, taux indicatifs paramétrables : ne pas utiliser pour une paie réelle.</p></article>`;
}
const nirMask = c => { const h = hash('nir' + c.id); return (c.genre === 'F' ? '2' : '1') + ' ' + (c.date_naissance || '1990').slice(2, 4) + ' ' + (c.date_naissance || '1990-01').slice(5, 7) + ' •• ••• ••• ' + String(h % 100).padStart(2, '0'); };
function ctlV() {
  const ym = YM(), o = per(ym), A = anomalies(ym), n = l => A.filter(a => a.lvl === l).length;
  return `<div class="py-intro"><div><b>Contrôles de paie · ${esc(ymCap(ym))}</b><span>Contrôles automatiques avant calcul : SMIC, nets négatifs, écarts d’un mois sur l’autre, heures supplémentaires, coordonnées bancaires, événements à déclarer en DSN. Une anomalie bloquante doit être corrigée ou justifiée avant de valider l’étape.</span></div>${B('Relancer les contrôles', 'rerun', '', 'ghost')}</div>
  <div class="py-kpis">${K(n('bloq'), 'Bloquantes', A.filter(a => a.lvl === 'bloq' && o.just[a.key]).length + ' traitée(s)', n('bloq') ? 'n' : 'o')}${K(n('warn'), 'À vérifier', '', n('warn') ? 'w' : 'o')}${K(n('info'), 'Informations', '', 'i')}${K(paidIn(ym).length - new Set(A.map(a => a.c.id)).size, 'Bulletins sans anomalie', 'sur ' + paidIn(ym).length, 'o')}</div>
  <section class="py-card">${A.length ? A.map(a => `<div class="py-al ${a.lvl}">${av(a.c, 30)}<span class="py-alt"><b>${esc(a.t)}</b><small>${esc(nm(a.c))} · ${esc(a.d)}</small>${o.just[a.key] ? `<em>Traitée par ${esc(o.just[a.key].by)} le ${frT(o.just[a.key].at)} : ${esc(o.just[a.key].txt)}</em>` : ''}</span>${badge(a.lvl === 'bloq' ? 'Bloquante' : a.lvl === 'warn' ? 'À vérifier' : 'Information', a.lvl === 'bloq' ? 'n' : a.lvl === 'warn' ? 'w' : 'i')}${o.just[a.key] ? B('Rouvrir', 'unjust', a.key, 'sm link') : closed(ym) ? '' : `<input class="py-jin" data-pyf="jtxt" data-id="${esc(a.key)}" placeholder="Justification ou correction effectuée"> ${B('Marquer traitée', 'just', a.key, 'sm ghost')}`}${a.key.startsWith('iban') && !closed(ym) ? B('Corriger l’IBAN', 'fixiban', a.c.id, 'sm') : ''}</div>`).join('') : '<p class="py-empty">Aucune anomalie : la paie peut être calculée.</p>'}</section>`;
}
const ACC = [['641100', 'Salaires et appointements', s => s.brut - (s.L.filter(x => /^1[23]/.test(x.code)).reduce((a, x) => a + x.mt, 0)), 'D'], ['641200', 'Heures supplémentaires et primes', s => s.L.filter(x => /^1[23]/.test(x.code)).reduce((a, x) => a + x.mt, 0), 'D'], ['645100', 'Cotisations URSSAF (part patronale)', s => s.CT.filter(x => /SANTÉ|ACCIDENTS|FAMILLE|AUTRES/.test(x.grp) && !/Complémentaire santé|Prévoyance/.test(x.lib)).reduce((a, x) => a + x.mp, 0) + s.CT.filter(x => /plafonnée|déplafonnée/.test(x.lib)).reduce((a, x) => a + x.mp, 0), 'D'], ['645300', 'Retraite complémentaire (part patronale)', s => s.CT.filter(x => /Complémentaire tranche|équilibre|APEC/.test(x.lib)).reduce((a, x) => a + x.mp, 0), 'D'], ['645400', 'Assurance chômage et AGS (part patronale)', s => s.CT.filter(x => x.grp === 'ASSURANCE CHÔMAGE').reduce((a, x) => a + x.mp, 0), 'D'], ['645800', 'Prévoyance et mutuelle (part patronale)', s => s.CT.filter(x => /Complémentaire santé|Prévoyance/.test(x.lib)).reduce((a, x) => a + x.mp, 0), 'D'], ['647500', 'Titres-restaurant (part patronale)', s => s.trPat, 'D'], ['421000', 'Personnel - rémunérations dues', s => s.netPaye + s.acompte, 'C'], ['425000', 'Personnel - avances et acomptes', s => s.acompte, 'C'], ['431000', 'URSSAF', s => s.CT.filter(x => !/Complémentaire tranche|équilibre|APEC|Chômage|AGS|Complémentaire santé|Prévoyance/.test(x.lib)).reduce((a, x) => a + x.ms + x.mp, 0) - s.redHS, 'C'], ['437100', 'Caisses de retraite complémentaire', s => s.CT.filter(x => /Complémentaire tranche|équilibre|APEC/.test(x.lib)).reduce((a, x) => a + x.ms + x.mp, 0), 'C'], ['437200', 'France Travail (chômage, AGS)', s => s.CT.filter(x => x.grp === 'ASSURANCE CHÔMAGE').reduce((a, x) => a + x.ms + x.mp, 0), 'C'], ['437300', 'Organismes de prévoyance et mutuelle', s => s.CT.filter(x => /Complémentaire santé|Prévoyance/.test(x.lib)).reduce((a, x) => a + x.ms + x.mp, 0), 'C'], ['442100', 'Prélèvement à la source (DGFiP)', s => s.pas, 'C'], ['467000', 'Titres-restaurant à régler', s => s.trSal + s.trPat, 'C'], ['625100', 'Remboursement transports', s => s.nav, 'D']];
function journal(ym) { const S2 = paidIn(ym).map(c => slip(c, ym)); return ACC.map(([cpt, lib, f, sens]) => { const m = r2(S2.reduce((a, s) => a + (f(s) || 0), 0)); return { cpt, lib, sens, m }; }).filter(x => Math.abs(x.m) > .004); }
function jrnV() {
  const ym = YM(), J = journal(ym), D = r2(J.filter(x => x.sens === 'D').reduce((a, x) => a + x.m, 0)), Cc = r2(J.filter(x => x.sens === 'C').reduce((a, x) => a + x.m, 0)), ecart = r2(D - Cc);
  const S2 = paidIn(ym).map(c => slip(c, ym)), rub = {}; S2.forEach(s => s.L.forEach(x => { rub[x.code + ' ' + x.lib] = (rub[x.code + ' ' + x.lib] || 0) + x.mt; }));
  const bySvc = {}; S2.forEach(s => { const k = s.c.code_service; bySvc[k] = bySvc[k] || { n: 0, brut: 0, cout: 0 }; bySvc[k].n++; bySvc[k].brut += s.brut; bySvc[k].cout += s.cout; });
  return `<div class="py-intro"><div><b>Journal de paie et écritures comptables · ${esc(ymCap(ym))}</b><span>Totaux par rubrique et par service, puis écriture comptable de paie au plan comptable général, prête à être intégrée dans le logiciel de comptabilité.</span></div><div class="py-acts">${B('Exporter le journal (.csv)', 'jexp', '', 'ghost')}${B('Exporter l’écriture comptable (.csv)', 'aexp', '', 'ghost')}</div></div>
  <div class="py-grid2"><section class="py-card"><h3>Journal par rubrique</h3><table class="py-t sm"><thead><tr><th>Rubrique</th><th class="r">Montant</th></tr></thead><tbody>${Object.entries(rub).sort().map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r">${eur(v)}</td></tr>`).join('')}</tbody></table></section>
  <section class="py-card"><h3>Répartition par service</h3><table class="py-t sm"><thead><tr><th>Service</th><th class="r">Salariés</th><th class="r">Brut</th><th class="r">Coût employeur</th></tr></thead><tbody>${Object.entries(bySvc).sort((a, b) => b[1].cout - a[1].cout).map(([k, v]) => `<tr><td>${esc(svcN(k))}</td><td class="r">${v.n}</td><td class="r">${eur(v.brut)}</td><td class="r">${eur(v.cout)}</td></tr>`).join('')}</tbody></table></section></div>
  <section class="py-card"><div class="py-ch"><h3>Écriture comptable de paie</h3>${Math.abs(ecart) < .05 ? badge('Écriture équilibrée', 'o') : badge('Écart de ' + eur(ecart), 'w')}</div><table class="py-t sm"><thead><tr><th>Compte</th><th>Libellé</th><th class="r">Débit</th><th class="r">Crédit</th></tr></thead><tbody>${J.map(x => `<tr><td><code>${x.cpt}</code></td><td>${esc(x.lib)}</td><td class="r">${x.sens === 'D' ? eur(x.m) : ''}</td><td class="r">${x.sens === 'C' ? eur(x.m) : ''}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2"><b>Totaux</b></td><td class="r"><b>${eur(D)}</b></td><td class="r"><b>${eur(Cc)}</b></td></tr></tfoot></table>${Math.abs(ecart) >= .05 ? '<p class="py-mut">L’écart provient des arrondis et des parts salariales imputées sur le brut : il est soldé par le compte 658 lors de l’intégration.</p>' : ''}</section>`;
}
function sepaV() {
  const ym = YM(), o = per(ym), L = paidIn(ym).map(c => ({ c, s: slip(c, ym), ib: DB().pay.iban[c.id] })), tot = r2(L.reduce((a, x) => a + Math.max(0, x.s.netPaye), 0)), ko = L.filter(x => !x.ib || !x.ib.ok);
  return `<div class="py-intro"><div><b>Virements des salaires · ${esc(ymCap(ym))}</b><span>Ordre de virement SEPA (norme ISO 20022, format pain.001) à transmettre à la banque. Les IBAN sont masqués à l’écran.</span></div><div class="py-acts">${o.sepa ? badge('Fichier ' + o.sepa.ref + ' généré le ' + frT(o.sepa.at), 'o') : ''}${B('Télécharger le fichier SEPA (.xml)', 'sepadl', '', o.sepa ? 'ghost' : '')}</div></div>
  <div class="py-kpis">${K(L.length - ko.length, 'Virements à émettre')}${K(eur(tot), 'Montant total')}${K(ko.length, 'IBAN à corriger', ko.length ? 'virements bloqués' : 'aucun', ko.length ? 'n' : 'o')}${K(fr(ym + '-' + p2(Math.min(28, lastDay(ym)))), 'Date d’exécution')}</div>
  <section class="py-card"><table class="py-t"><thead><tr><th>Bénéficiaire</th><th>IBAN</th><th>BIC</th><th class="r">Montant</th><th>Statut</th></tr></thead><tbody>${L.map(({ c, s, ib }) => `<tr><td><span class="py-who">${av(c)}<span><b>${esc(nm(c))}</b><small>${esc(c.matricule || '')}</small></span></span></td><td><code>${esc(ib ? ib.iban : '—')}</code></td><td>${esc(ib ? ib.bic : '')}</td><td class="r"><b>${eur(Math.max(0, s.netPaye))}</b></td><td>${!ib || !ib.ok ? badge('IBAN rejeté', 'n') + ' ' + B('Corriger', 'fixiban', c.id, 'sm link') : o.sepa ? badge('Transmis', 'o') : badge('Prêt', 'i')}</td></tr>`).join('')}</tbody></table></section>`;
}
function dsnData(ym) {
  const S2 = paidIn(ym).map(c => slip(c, ym)), sum = f => r2(S2.reduce((a, s) => a + f(s), 0));
  const urssaf = sum(s => s.CT.filter(x => !/Complémentaire tranche|équilibre|APEC|Chômage|AGS|Complémentaire santé|Prévoyance/.test(x.lib)).reduce((a, x) => a + x.ms + x.mp, 0) - s.redHS);
  const retr = sum(s => s.CT.filter(x => /Complémentaire tranche|équilibre|APEC/.test(x.lib)).reduce((a, x) => a + x.ms + x.mp, 0));
  const ft = sum(s => s.CT.filter(x => x.grp === 'ASSURANCE CHÔMAGE').reduce((a, x) => a + x.ms + x.mp, 0));
  const prev = sum(s => s.CT.filter(x => /Complémentaire santé|Prévoyance/.test(x.lib)).reduce((a, x) => a + x.ms + x.mp, 0));
  const pas = sum(s => s.pas);
  const ev = []; S2.forEach(s => { if (s.A.Maladie) ev.push([s.c, 'Signalement d’arrêt de travail', s.A.Maladie + ' jour(s) d’arrêt maladie']); if (s.c.type_contrat === 'CDD' && s.c.date_fin_contrat && s.c.date_fin_contrat.slice(0, 7) === ym) ev.push([s.c, 'Signalement de fin de contrat de travail unique', 'Fin de CDD le ' + fr(s.c.date_fin_contrat)]); if (s.c.date_embauche && s.c.date_embauche.slice(0, 7) === ym) ev.push([s.c, 'Déclaration préalable à l’embauche (DPAE)', 'Embauche le ' + fr(s.c.date_embauche)]); });
  return { S2, org: [['URSSAF Île-de-France', 'Sécurité sociale, CSG/CRDS, FNAL, CSA, versement mobilité', urssaf], ['Agirc-Arrco (Malakoff Humanis)', 'Retraite complémentaire et APEC', retr], ['France Travail', 'Assurance chômage et AGS (recouvrement URSSAF)', ft], ['Organismes complémentaires', 'Prévoyance et complémentaire santé', prev], ['DGFiP', 'Prélèvement à la source', pas]], ev };
}
function dsnV() {
  const ym = YM(), o = per(ym), d = dsnData(ym), tot = r2(d.org.reduce((a, x) => a + x[2], 0)), big = DB().collabs.filter(isA).length >= 50, due = addM(ym, 1) + (big ? '-05' : '-15');
  return `<div class="py-intro"><div><b>Déclaration sociale nominative · ${esc(ymCap(ym))}</b><span>La DSN mensuelle transmet en une fois les données de paie aux organismes (URSSAF, retraite complémentaire, France Travail, prévoyance, DGFiP). À déposer sur net-entreprises.fr au plus tard le ${fr(due)}. Les événements (arrêts, fins de contrat) font l’objet de signalements séparés.</span></div><div class="py-acts">${o.dsn ? badge(o.dsn.st || 'Déposée', 'o') : badge('À déposer avant le ' + fr(due), 'w')}${B('Télécharger le fichier DSN', 'dsndl', '', 'ghost')}</div></div>
  <div class="py-kpis">${K(d.S2.length, 'Salariés déclarés', 'bloc S21.G00.30')}${K(eur(tot), 'Total des cotisations', 'tous organismes')}${K(d.ev.length, 'Événements du mois', 'DSN événementielles')}${K(o.dsn ? o.dsn.ref : '—', 'Référence de dépôt', o.dsn ? frT(o.dsn.at) : 'non déposée', o.dsn ? 'o' : 'w')}</div>
  <div class="py-grid2"><section class="py-card"><h3>Cotisations par organisme</h3><table class="py-t sm"><thead><tr><th>Organisme</th><th>Contenu</th><th class="r">Montant</th></tr></thead><tbody>${d.org.map(([a, b, m]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td><td class="r">${eur(m)}</td></tr>`).join('')}</tbody></table></section>
  <section class="py-card"><h3>Parcours de dépôt</h3><ol class="py-steps sm">${[['Génération du fichier', true], ['Contrôle DSN-Val (norme NEODeS)', !!o.dsn || doneSt(ym, 'val')], ['Dépôt sur net-entreprises.fr', !!o.dsn], ['Accusé de réception technique', !!o.dsn], ['Compte rendu métier des organismes', !!(o.dsn && /Accusé|reçu/.test(o.dsn.st || ''))]].map(([l, dn], i) => `<li class="${dn ? 'done' : ''}"><span class="py-sn">${dn ? '✓' : i + 1}</span><div class="py-sb"><b>${esc(l)}</b></div></li>`).join('')}</ol></section></div>
  <section class="py-card"><h3>Événements à signaler</h3>${d.ev.length ? `<table class="py-t sm"><thead><tr><th>Salarié</th><th>Signalement</th><th>Détail</th></tr></thead><tbody>${d.ev.map(([c, t, x]) => `<tr><td>${esc(nm(c))}</td><td>${esc(t)}</td><td>${esc(x)}</td></tr>`).join('')}</tbody></table>` : '<p class="py-empty">Aucun événement ce mois-ci.</p>'}</section>`;
}
function msV() {
  const L = periods().slice().reverse(), T = L.map(ym => [ym, totals(ym)]), mx = Math.max(1, ...T.map(x => x[1].cout));
  const ym = YM(), S2 = paidIn(ym).map(c => slip(c, ym)), bySvc = {}, byCt = {};
  S2.forEach(s => { bySvc[s.c.code_service] = (bySvc[s.c.code_service] || 0) + s.cout; byCt[s.c.type_contrat] = (byCt[s.c.type_contrat] || 0) + s.cout; });
  const g = k => S2.filter(s => s.c.genre === k), avgB = a => a.length ? a.reduce((x, s) => x + s.base, 0) / a.length : 0, H = g('H'), F = g('F'), gap = avgB(H) ? (avgB(H) - avgB(F)) / avgB(H) * 100 : 0;
  const ytdT = L.filter(p => p.slice(0, 4) === ym.slice(0, 4) && p <= ym).reduce((a, p) => a + totals(p).cout, 0);
  const Tm = totals(ym), Tp = totals(addM(ym, -1)), Ty = periods().includes(addM(ym, -12)) ? totals(addM(ym, -12)) : null, vr = (a, b) => b ? (a - b) / b * 100 : 0, sg = x => (x >= 0 ? '+' : '') + num(x, 1) + ' %';
  const grpAvg = key => { const G = {}; S2.forEach(s => { const g = G[s.c[key] || '—'] = G[s.c[key] || '—'] || [0, 0]; g[0] += s.brut; g[1]++; }); return Object.entries(G).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]); };
  const nn1 = `<section class="py-card"><div class="py-h3r" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3>Masse salariale ${esc(ymLabel(ym))} : comparaison N / N-1</h3>${B(svg('M12 3v12M7 10l5 5 5-5M4 19h16', 14) + ' Export CSV pour la comptabilité', 'msexp', '', 'sm')}</div><div class="py-tw"><table class="py-t"><thead><tr><th>Indicateur</th><th class="r">${esc(ymLabel(ym))}</th><th class="r">${esc(ymLabel(addM(ym, -1)))}</th><th class="r">Variation</th>${Ty ? `<th class="r">${esc(ymLabel(addM(ym, -12)))}</th><th class="r">Var. sur 1 an</th>` : ''}</tr></thead><tbody>${[['Masse salariale brute', 'brut'], ['Cotisations patronales', 'cotP'], ['Coût employeur total', 'cout'], ['Net à payer', 'netPaye']].map(([l, k]) => `<tr><td>${l}</td><td class="r"><b>${eur0(Tm[k])}</b></td><td class="r">${eur0(Tp[k])}</td><td class="r ${vr(Tm[k], Tp[k]) >= 0 ? 'up' : 'dn'}">${sg(vr(Tm[k], Tp[k]))}</td>${Ty ? `<td class="r">${eur0(Ty[k])}</td><td class="r">${sg(vr(Tm[k], Ty[k]))}</td>` : ''}</tr>`).join('')}<tr><td>Effectif payé</td><td class="r"><b>${Tm.n}</b></td><td class="r">${Tp.n}</td><td class="r">${Tm.n - Tp.n >= 0 ? '+' : ''}${Tm.n - Tp.n}</td>${Ty ? `<td class="r">${Ty.n}</td><td class="r">${Tm.n - Ty.n >= 0 ? '+' : ''}${Tm.n - Ty.n}</td>` : ''}</tr></tbody></table></div></section>
  <div class="py-grid2"><section class="py-card"><h3>Salaire brut moyen par service</h3><div class="py-tw"><table class="py-t"><thead><tr><th>Service</th><th class="r">Salariés</th><th class="r">Brut moyen</th></tr></thead><tbody>${grpAvg('code_service').map(([k, g]) => `<tr><td>${esc(svcN(k))}</td><td class="r">${g[1]}</td><td class="r">${eur0(g[0] / g[1])}</td></tr>`).join('')}</tbody></table></div></section><section class="py-card"><h3>Salaire brut moyen par niveau de classification</h3><div class="py-tw"><table class="py-t"><thead><tr><th>Classification</th><th class="r">Salariés</th><th class="r">Brut moyen</th></tr></thead><tbody>${grpAvg('niveau_classification').map(([k, g]) => `<tr><td>${esc(k)}</td><td class="r">${g[1]}</td><td class="r">${eur0(g[0] / g[1])}</td></tr>`).join('')}</tbody></table></div></section></div>`;
  return nn1 + `<div class="py-kpis">${K(eur0(T[T.length - 1][1].cout), 'Coût employeur du mois', ymCap(curYM()))}${K(eur0(ytdT), 'Cumul ' + ym.slice(0, 4), 'coût employeur')}${K(eur0(avgB(S2)), 'Salaire de base moyen', S2.length + ' salariés')}${K(num(Math.abs(gap), 1) + ' %', 'Écart salarial femmes-hommes', 'salaire de base moyen, ' + (gap >= 0 ? 'en faveur des hommes' : 'en faveur des femmes'), Math.abs(gap) > 5 ? 'w' : 'o')}</div>
  <section class="py-card"><h3>Évolution sur 12 mois</h3><div class="py-col">${T.map(([p, t]) => `<div class="py-cb" title="${esc(ymCap(p))} : ${eur0(t.cout)}"><b>${Math.round(t.cout / 1000)} k</b><span style="height:${t.cout / mx * 150}px"><i style="height:${t.brut / t.cout * 100}%"></i></span><small>${MOIS[+p.slice(5) - 1].slice(0, 3)}.</small></div>`).join('')}</div><div class="py-leg"><span><i style="background:#1F63C6"></i>Salaire brut</span><span><i style="background:#9DBCE8"></i>Charges patronales et avantages</span></div></section>
  <div class="py-grid2"><section class="py-card"><h3>Coût employeur par service · ${esc(ymLabel(ym))}</h3>${bars(Object.entries(bySvc).sort((a, b) => b[1] - a[1]).map(([k, v], i) => [svcN(k), v, ['#1F63C6', '#0E7490', '#7C3AED', '#B45309', '#047857', '#64748B'][i % 6]]))}</section><section class="py-card"><h3>Par type de contrat</h3>${bars(Object.entries(byCt).sort((a, b) => b[1] - a[1]).map(([k, v], i) => [k, v, ['#1F63C6', '#0E7490', '#7C3AED', '#B45309'][i % 4]]))}<p class="py-mut">L’index de l’égalité professionnelle se calcule sur des indicateurs plus complets (augmentations, promotions, congé maternité, hautes rémunérations) ; l’écart affiché ici est un premier repère.</p></section></div>`;
}
function simV() {
  const m = st.sim, P = PR(), fake = { id: -1, salaire_brut_mensuel: +m.brut || 0, taux_temps_travail: +m.tt || 1, niveau_classification: m.cadre ? 'Cadre' : 'Employé', type_contrat: 'CDI', site: 'Paris', date_embauche: TODAY() };
  if (st.simMode === 'n2b') { let lo = 0, hi = 20000; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; fake.salaire_brut_mensuel = mid; DB().pay.pas[-1] = 0; const r = calc(fake, curYM(), { hs25: 0, hs50: 0, prime: 0, primeObj: 0, tr: 0, acompte: 0, navigo: 0, autoAbs: false }); if (r.netAvant < +st.simNet) lo = mid; else hi = mid; } fake.salaire_brut_mensuel = r2((lo + hi) / 2); m.brut = fake.salaire_brut_mensuel; }
  DB().pay.pas[-1] = +m.pas || 0;
  const r = calc(fake, curYM(), { hs25: +m.hs || 0, hs50: 0, prime: +m.prime || 0, primeObj: 0, tr: 0, acompte: 0, navigo: 0, autoAbs: false }); delete DB().pay.pas[-1];
  return `<div class="py-intro"><div><b>Simulateur de salaire</b><span>Du brut au net (ou du net au brut) avec le coût employeur, selon les taux paramétrés. Utile pour préparer une offre d’embauche ou une augmentation.</span></div><div class="py-seg2">${[['b2n', 'Brut → net'], ['n2b', 'Net → brut']].map(([k, l]) => `<button type="button" class="${st.simMode === k ? 'on' : ''}" data-py="simmode" data-id="${k}">${l}</button>`).join('')}</div></div>
  <div class="py-grid2"><section class="py-card"><h3>Hypothèses</h3><div class="py-form">${st.simMode === 'n2b' ? `<label><span>Net mensuel avant impôt visé (€)</span><input type="number" data-pyf="simNet" value="${esc(st.simNet)}" step="50"></label>` : `<label><span>Salaire brut mensuel (€)</span><input type="number" data-pyf="sim:brut" value="${esc(m.brut)}" step="50"></label>`}<label><span>Statut</span><select data-pyf="sim:cadre"><option value="0"${!m.cadre ? ' selected' : ''}>Non-cadre</option><option value="1"${m.cadre ? ' selected' : ''}>Cadre</option></select></label><label><span>Temps de travail</span><select data-pyf="sim:tt">${[[1, 'Temps plein'], [.8, '80 %'], [.5, 'Mi-temps']].map(([v, l]) => `<option value="${v}"${+m.tt === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label><span>Taux de prélèvement à la source (%)</span><input type="number" data-pyf="sim:pas" value="${esc(m.pas)}" step=".1"></label><label><span>Heures supplémentaires à 25 % (h)</span><input type="number" data-pyf="sim:hs" value="${esc(m.hs)}" step="1"></label><label><span>Prime du mois (€)</span><input type="number" data-pyf="sim:prime" value="${esc(m.prime)}" step="50"></label></div></section>
  <section class="py-card py-simr"><h3>Résultat</h3><div class="py-sres"><div><small>Salaire brut</small><b>${eur(r.brut)}</b></div><div><small>Cotisations salariales</small><b>-${eur(r.cotS - r.redHS)}</b></div><div class="hi"><small>Net avant impôt</small><b>${eur(r.netAvant)}</b></div><div><small>Prélèvement à la source</small><b>-${eur(r.pas)}</b></div><div class="hi2"><small>Net payé</small><b>${eur(r.netPaye)}</b></div><div><small>Charges patronales</small><b>${eur(r.cotP)}</b></div><div class="hi3"><small>Coût employeur mensuel</small><b>${eur(r.cout)}</b></div><div><small>Coût employeur annuel (12 mois)</small><b>${eur0(r.cout * 12)}</b></div></div><p class="py-mut">Taux de cotisations salariales effectif : ${num((r.cotS - r.redHS) / Math.max(1, r.brut) * 100, 1)} % · taux de charges patronales : ${num(r.cotP / Math.max(1, r.brut) * 100, 1)} %.</p></section></div>`;
}
function parV() {
  const P = PR(), f = (k, l, s = '%', step = .01) => `<label><span>${esc(l)}</span><span class="py-in"><input type="number" step="${step}" data-pyf="p" data-id="${k}" value="${P[k]}" ${isRH() ? '' : 'disabled'}><i>${s}</i></span></label>`;
  return `<div class="py-intro"><div><b>Paramètres de paie</b><span>Plafond de la Sécurité sociale 2026 : 4 005 € par mois ; SMIC depuis le 1er juin 2026 : 12,31 € de l’heure, soit 1 867,02 € bruts mensuels. Les autres taux sont indicatifs et paramétrables : ils doivent être vérifiés avec les barèmes en vigueur (URSSAF, Agirc-Arrco, convention collective).</span></div>${B('Rétablir les valeurs par défaut', 'pdef', '', 'ghost')}</div>
  <section class="py-card py-mode"><h3>Mode de calcul des cotisations</h3><div class="py-form"><label><span>Mode</span><select data-pyf="pmode" ${isRH() ? '' : 'disabled'}><option value="forfait"${P.mode === 'forfait' ? ' selected' : ''}>Simplifié : taux forfaitaires (cahier des charges)</option><option value="reel"${P.mode !== 'forfait' ? ' selected' : ''}>Détaillé : cotisations par rubrique</option></select></label>${f('fS', 'Taux salarial forfaitaire (≈ 22 % du brut)')}${f('fP', 'Taux patronal forfaitaire (≈ 42 % du brut)')}</div><p class="py-mut">Mode simplifié : cotisations salariales = brut total × taux salarial ; net à payer = brut − cotisations salariales − mutuelle − part salariale des titres-restaurant ; coût employeur = brut + cotisations patronales + part employeur des titres-restaurant ; absence non rémunérée = (salaire de base ÷ 21,67) × jours. Le prélèvement à la source n’est pas simulé dans ce mode. Paramétrage global, identique pour tous les collaborateurs.</p></section>
  <div class="py-grid3"><section class="py-card"><h3>Références</h3><div class="py-form one">${f('pmss', 'Plafond mensuel de la Sécurité sociale', '€', 1)}${f('smicM', 'SMIC mensuel brut', '€', .01)}${f('smicH', 'SMIC horaire brut', '€', .01)}${f('heures', 'Durée mensuelle', 'h', .01)}</div></section>
  <section class="py-card"><h3>Sécurité sociale</h3><div class="py-form one">${f('maladie', 'Maladie (part patronale)')}${f('maladieRed', 'Maladie, taux réduit (< 2,5 SMIC)')}${f('vieilPlafS', 'Vieillesse plafonnée, salarié')}${f('vieilPlafP', 'Vieillesse plafonnée, employeur')}${f('vieilDepS', 'Vieillesse déplafonnée, salarié')}${f('vieilDepP', 'Vieillesse déplafonnée, employeur')}${f('famille', 'Allocations familiales')}${f('at', 'Accidents du travail (taux de l’entreprise)')}</div></section>
  <section class="py-card"><h3>Retraite complémentaire et chômage</h3><div class="py-form one">${f('t1S', 'Tranche 1, salarié')}${f('t1P', 'Tranche 1, employeur')}${f('t2S', 'Tranche 2, salarié')}${f('t2P', 'Tranche 2, employeur')}${f('chomage', 'Assurance chômage (employeur)')}${f('ags', 'AGS')}</div></section>
  <section class="py-card"><h3>CSG / CRDS et heures supplémentaires</h3><div class="py-form one">${f('csgDed', 'CSG déductible')}${f('csgNonDed', 'CSG non déductible')}${f('crds', 'CRDS')}${f('abatt', 'Assiette CSG (abattement)')}${f('redHS', 'Réduction salariale heures sup.')}</div></section>
  <section class="py-card"><h3>Avantages</h3><div class="py-form one">${f('mutS', 'Mutuelle, part salariale', '€', 1)}${f('mutP', 'Mutuelle, part employeur', '€', 1)}${f('trVal', 'Valeur du titre-restaurant', '€', .1)}${f('trPart', 'Part employeur du titre', '%', 1)}${f('navigo', 'Remboursement transport', '€', 1)}</div></section>
  <section class="py-card"><h3>Prélèvement à la source</h3><p class="py-mut">Taux personnalisés transmis par la DGFiP (compte rendu métier). Modifiables en cas de nouveau taux.</p><div class="py-pas">${pop().map(c => `<label><span>${esc(nm(c))}</span><span class="py-in"><input type="number" step=".1" data-pyf="pas" data-id="${c.id}" value="${DB().pay.pas[c.id]}"><i>%</i></span></label>`).join('')}</div></section></div>`;
}
function myV() {
  const pub = ym => closed(ym) || !!per(ym).steps.val;
  const c = me(), L = periods().filter(ym => pub(ym) && paidIn(ym).some(x => x.id == c.id)).slice(0, 12), R = L.map(ym => [ym, slip(c, ym)]).reverse();
  const mx = Math.max(1, ...R.map(x => x[1].netPaye)), mn = Math.min(...R.map(x => x[1].netPaye), mx), W = 640, H = 150, px = i => 30 + i * (W - 60) / Math.max(1, R.length - 1), py = v => H - 20 - (v - mn * .9) / Math.max(1, mx - mn * .9) * (H - 40);
  const pts = R.map((x, i) => px(i).toFixed(1) + ',' + py(x[1].netPaye).toFixed(1)).join(' ');
  return `<div class="py-top"><div><div class="py-ey">Mon espace · rémunération</div><div class="py-h1">Mes bulletins de paie</div><p>Vos ${L.length} derniers bulletins publiés à la clôture de chaque période. Documents fictifs (simulation pédagogique), conservés dans votre dossier.</p></div></div>
  ${R.length ? `<section class="py-card"><h3>Évolution de mon net à payer</h3><svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Évolution du net à payer"><polyline fill="none" stroke="#1F63C6" stroke-width="2.5" points="${pts}"/>${R.map((x, i) => `<circle cx="${px(i)}" cy="${py(x[1].netPaye)}" r="4" fill="#1F63C6"><title>${esc(ymCap(x[0]))} : ${eur(x[1].netPaye)}</title></circle><text x="${px(i)}" y="${H - 4}" text-anchor="middle" font-size="10" fill="#52667F">${MOIS[+x[0].slice(5) - 1].slice(0, 3)}.</text>`).join('')}</svg></section>
  <section class="py-card"><div class="py-tw"><table class="py-t"><thead><tr><th>Période</th><th>Date de paiement</th><th class="r">Brut</th><th class="r">Net à payer</th><th></th></tr></thead><tbody>${L.map(ym => { const x = slip(c, ym); return `<tr><td><b>${esc(ymCap(ym))}</b></td><td>${lastDay(ym)}/${ym.slice(5)}/${ym.slice(0, 4)}</td><td class="r">${eur(x.brut)}</td><td class="r"><b>${eur(x.netPaye)}</b></td><td>${B(svg('M12 3v12M7 10l5 5 5-5M4 19h16', 14) + ' PDF', 'mypdf', ym, 'sm ghost')}</td></tr>`; }).join('')}</tbody></table></div></section>` : '<section class="py-card"><p class="py-mut">Aucun bulletin publié pour le moment.</p></section>'}`;
}
function body() {
  ensure(); if (!isRH()) return myV();
  let h = header();
  try { h += { cyc: cycleV, var: varV, bul: bulV, ctl: ctlV, jrn: jrnV, sepa: sepaV, dsn: dsnV, ms: msV, sim: simV, par: parV }[st.tab](); } catch (err) { console.error('[PAY]', err); h += `<p class="py-empty">Affichage impossible : ${esc(err.message)}</p>`; }
  return h;
}

/* ---------------- fichiers ---------------- */
const dl = (name, data, mime) => { const b = data instanceof Blob ? data : new Blob([data], { type: mime }); if (window.__EUN_SAVE) window.__EUN_SAVE(name, b); };
const csv = rows => '﻿' + rows.map(r => r.map(v => { v = String(v ?? ''); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\r\n');
function slipPdf(c, ym, sOver, meta) {
  meta = meta || {};
  const X = window.__EUN_DECK; if (!X || !X.pdf) { toast('Moteur PDF indisponible.', 'w'); return null; }
  const s = sOver || slip(c, ym), Y = ytd(c, ym), E2 = X.E, PW = 595, PH = 842, M = 34, CW = PW - 2 * M, INK = '#13233F', ACC = '#0A6ED1', MUT = '#5B6B7F', LN = '#DDE3EA', TX = '#1F2937', BGc = '#F3F6FA';
  const pages = []; let pg, y;
  const newPage = () => { pg = { bg: '#FFFFFF', els: [] }; pages.push(pg); pg.els.push(E2.rect(0, 0, PW, 4, ACC)); y = 20; };
  const t = (x, yy, w, h, txt, o) => pg.els.push(E2.text(x, yy, w, h, String(txt), Object.assign({ s: 7.5, c: TX, v: 'm', wrap: false }, o || {})));
  const need = h => { if (y + h > PH - 50) { newPage(); } };
  newPage();
  pg.els.push(E2.rr(M, 6, 190, 12, 3, '#FFF4E5')); t(M, 6, 190, 12, 'DOCUMENT FICTIF — SIMULATION PÉDAGOGIQUE', { s: 6.8, b: true, c: '#B45309', a: 'c' });
  t(M, y, 260, 12, 'EUNOMIA SAS', { s: 11, b: true, c: INK }); t(PW - M - 200, y, 200, 12, 'BULLETIN DE PAIE' + (meta.label ? ' · ' + meta.label.toUpperCase() : ''), { s: 11, b: true, c: ACC, a: 'r' }); y += 14;
  if (meta.draft) { pg.els.push(E2.rr(PW / 2 - 150, 6, 300, 13, 3, '#FDECEC')); t(PW / 2 - 150, 6, 300, 13, 'PROJET DE BULLETIN · VERSION NON DÉFINITIVE', { s: 7.5, b: true, c: '#B42318', a: 'c' }); }
  ['12 rue de l’Innovation · 75011 Paris', 'SIRET 912 345 678 00017 · APE 6202A', 'Convention collective Syntec (IDCC 1486)'].forEach((l, i) => t(M, y + i * 10, 260, 10, l, { s: 7, c: MUT }));
  t(PW - M - 200, y, 200, 10, ymCap(ym), { s: 9, b: true, a: 'r' }); t(PW - M - 200, y + 11, 200, 10, 'Du 01/' + ym.slice(5) + '/' + ym.slice(0, 4) + ' au ' + lastDay(ym) + '/' + ym.slice(5) + '/' + ym.slice(0, 4), { s: 7, c: MUT, a: 'r' }); t(PW - M - 200, y + 21, 200, 10, 'Paiement par virement le ' + fr(ym + '-' + p2(Math.min(28, lastDay(ym)))), { s: 7, c: MUT, a: 'r' });
  y += 38;
  pg.els.push(E2.rr(PW / 2, y, CW / 2, 66, 4, BGc));
  t(PW / 2 + 10, y + 6, CW / 2 - 20, 12, (c.prenom || '') + ' ' + (c.nom || '').toUpperCase(), { s: 9.5, b: true, c: INK });
  [c.adresse || '', c.ville || '', 'Matricule ' + (c.matricule || '') + ' · N° SS ' + nirMask(c)].forEach((l, i) => t(PW / 2 + 10, y + 20 + i * 10, CW / 2 - 20, 10, l, { s: 7.2 }));
  ['Emploi : ' + (c.intitule_poste || ''), 'Classification Syntec : ' + posOf(c) + ' · ' + (c.type_contrat || ''), 'Entrée le ' + fr(c.date_embauche) + ' · Établissement ' + (c.site || ''), 'Temps de travail : ' + num(PR().heures * (+c.taux_temps_travail || 1)) + ' h par mois'].forEach((l, i) => t(M, y + 6 + i * 12, CW / 2 - 16, 10, l, { s: 7.5 }));
  y += 76;
  const cols1 = [[M, 230, 'l'], [M + 236, 70, 'r'], [M + 312, 70, 'r'], [M + 388, 70, 'r'], [M + 458, 69, 'r']];
  const row = (cells, cols, o = {}) => { need(12); if (o.bg) pg.els.push(E2.rect(M, y, CW, 12, o.bg)); cells.forEach((v, i) => t(cols[i][0] + (cols[i][2] === 'l' ? 4 : 0), y, cols[i][1] - 4, 12, v, { s: o.s || 7.3, b: !!o.b, c: o.c || TX, a: cols[i][2] })); y += 12; if (o.line !== false) pg.els.push(E2.line(M, y, PW - M, y, LN, .4)); };
  row(['Éléments de paie', 'Base', 'Taux', 'À ajouter', 'À déduire'], cols1, { b: true, bg: INK, c: '#FFFFFF', line: false });
  s.L.forEach(x => row([x.lib, typeof x.base === 'number' ? num(x.base) : x.base, typeof x.taux === 'number' ? num(x.taux, 4) : x.taux, x.mt >= 0 ? num(x.mt) : '', x.mt < 0 ? num(-x.mt) : ''], cols1));
  row(['SALAIRE BRUT', '', '', num(s.brut), ''], cols1, { b: true, bg: BGc });
  y += 8;
  const cols2 = [[M, 205, 'l'], [M + 205, 64, 'r'], [M + 269, 50, 'r'], [M + 319, 66, 'r'], [M + 385, 50, 'r'], [M + 435, 92, 'r']];
  row(['Cotisations et contributions sociales', 'Base', 'Taux sal.', 'Part salarié', 'Taux pat.', 'Part employeur'], cols2, { b: true, bg: INK, c: '#FFFFFF', line: false });
  [...new Set(s.CT.map(x => x.grp))].forEach(g => { row([g, '', '', '', '', ''], cols2, { b: true, s: 6.8, c: ACC, line: false }); s.CT.filter(x => x.grp === g).forEach(x => row([x.lib.length > 52 ? x.lib.slice(0, 51) + '…' : x.lib, x.base ? num(x.base) : '', x.ts ? num(x.ts, 3) : '', x.ms ? num(x.ms) : '', x.tp ? num(x.tp, 3) : '', x.mp ? num(x.mp) : ''], cols2)); });
  if (s.redHS) row(['Réduction de cotisations sur heures supplémentaires', num(s.hs), '-' + num(PR().redHS), '-' + num(s.redHS), '', ''], cols2);
  row(['TOTAL DES COTISATIONS ET CONTRIBUTIONS', '', '', num(s.cotS - s.redHS), '', num(s.cotP)], cols2, { b: true, bg: BGc });
  y += 8;
  const cols3 = [[M, 400, 'l'], [M + 400, 127, 'r']];
  if (s.tr) row(['Titres-restaurant (' + s.tr + ' titres, part salariale)', '-' + num(s.trSal)], cols3);
  if (s.nav) row(['Remboursement transports publics', num(s.nav)], cols3);
  (s.NS || []).forEach(x => row([x.lib + ' (non soumis' + (x.imp ? ', imposable' : '') + ')', (x.mt < 0 ? '-' : '') + num(Math.abs(x.mt))], cols3));
  row(['NET À PAYER AVANT IMPÔT SUR LE REVENU', num(s.netAvant)], cols3, { b: true, s: 8.5 });
  row(['Impôt sur le revenu prélevé à la source · base ' + num(s.netImp) + ' · taux ' + num(s.tauxPas, 1) + ' %', '-' + num(s.pas)], cols3);
  if (s.acompte) row(['Acompte versé', '-' + num(s.acompte)], cols3);
  need(22); pg.els.push(E2.rr(M, y + 2, CW, 20, 3, ACC)); t(M + 8, y + 2, 300, 20, 'NET PAYÉ EN EUROS', { s: 10, b: true, c: '#FFFFFF' }); t(PW - M - 160, y + 2, 152, 20, num(s.netPaye) + ' €', { s: 11, b: true, c: '#FFFFFF', a: 'r' }); y += 28;
  row(['Montant net social', num(s.netSocial)], cols3); row(['Total versé par l’employeur', num(s.cout)], cols3);
  y += 8; need(40);
  t(M, y, CW, 10, 'Cumuls ' + ym.slice(0, 4) + ' : brut ' + num(Y.brut) + ' · net imposable ' + num(Y.netImp) + ' · impôt prélevé ' + num(Y.pas) + ' · heures supplémentaires exonérées ' + num(Y.hs), { s: 7, c: MUT }); y += 12;
  t(M, y, CW, 10, 'Congés payés : solde ' + num(c.solde_cp || 0) + ' jours · RTT : ' + num(c.solde_rtt || 0) + ' jours', { s: 7, c: MUT });
  pages.forEach((p, i) => p.els.push(E2.line(M, PH - 40, PW - M, PH - 40, LN, .6), E2.text(M, PH - 34, CW - 80, 20, 'Document fictif — simulation pédagogique. Les montants sont simulés' + (PR().mode === 'forfait' ? ' avec des taux forfaitaires (' + PR().fS + ' % salarial, ' + PR().fP + ' % patronal)' : '') + ' et ne sont pas conformes à la législation.', { s: 6.5, c: MUT, v: 't' }), E2.text(PW - M - 60, PH - 34, 60, 10, 'Page ' + (i + 1) + ' / ' + pages.length, { s: 6.5, c: MUT, a: 'r' })));
  return X.pdf(pages, { w: PW, h: PH });
}
const asc = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z-]/g, '');
const slipName = (c, ym) => 'Bulletin_' + ym + '_' + asc(c.nom) + '_' + asc(c.prenom) + '.pdf';
function sepaXml(ym) {
  const L = paidIn(ym).map(c => ({ c, s: slip(c, ym), ib: DB().pay.iban[c.id] })).filter(x => x.ib && x.ib.ok && x.s.netPaye > 0), tot = r2(L.reduce((a, x) => a + x.s.netPaye, 0)), id = 'EUN-' + ym.replace('-', '') + '-' + Date.now().toString(36).toUpperCase(), xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pain.001.001.03">\n <CstmrCdtTrfInitn>\n  <GrpHdr><MsgId>${id}</MsgId><CreDtTm>${nowS().slice(0, 19)}</CreDtTm><NbOfTxs>${L.length}</NbOfTxs><CtrlSum>${tot.toFixed(2)}</CtrlSum><InitgPty><Nm>EUNOMIA SAS</Nm></InitgPty></GrpHdr>\n  <PmtInf><PmtInfId>SAL-${ym}</PmtInfId><PmtMtd>TRF</PmtMtd><NbOfTxs>${L.length}</NbOfTxs><CtrlSum>${tot.toFixed(2)}</CtrlSum><PmtTpInf><SvcLvl><Cd>SEPA</Cd></SvcLvl><CtgyPurp><Cd>SALA</Cd></CtgyPurp></PmtTpInf><ReqdExctnDt>${ym}-${p2(Math.min(28, lastDay(ym)))}</ReqdExctnDt><Dbtr><Nm>EUNOMIA SAS</Nm></Dbtr><DbtrAcct><Id><IBAN>FR7630004000031234567890143</IBAN></Id></DbtrAcct><DbtrAgt><FinInstnId><BIC>BNPAFRPP</BIC></FinInstnId></DbtrAgt>\n${L.map((x, i) => `   <CdtTrfTxInf><PmtId><EndToEndId>SAL-${ym}-${x.c.matricule || x.c.id}</EndToEndId></PmtId><Amt><InstdAmt Ccy="EUR">${x.s.netPaye.toFixed(2)}</InstdAmt></Amt><CdtrAgt><FinInstnId><BIC>${x.ib.bic}</BIC></FinInstnId></CdtrAgt><Cdtr><Nm>${xe(nm(x.c))}</Nm></Cdtr><CdtrAcct><Id><IBAN>${x.ib.iban.replace(/[\s•]/g, 'X')}</IBAN></Id></CdtrAcct><RmtInf><Ustrd>Salaire ${xe(ymLabel(ym))}</Ustrd></RmtInf></CdtTrfTxInf>`).join('\n')}\n  </PmtInf>\n </CstmrCdtTrfInitn>\n</Document>\n`;
}
function dsnTxt(ym) {
  const d = dsnData(ym), L = [];
  L.push("S10.G00.00.001,'Eunomia HR'", "S10.G00.00.002,'Eunomia SIRH'", "S10.G00.00.006,'P26V01'", "S10.G00.00.008,'01'", "S20.G00.05.001,'01'", "S20.G00.05.002,'01'", "S20.G00.05.005,'01" + ym.slice(5) + ym.slice(0, 4) + "'", "S21.G00.06.001,'912345678'", "S21.G00.11.001,'00017'");
  d.S2.forEach(s => { L.push("S21.G00.30.001,'" + nirMask(s.c).replace(/\D/g, '').padEnd(13, '0').slice(0, 13) + "'", "S21.G00.30.002,'" + (s.c.nom || '').toUpperCase() + "'", "S21.G00.30.004,'" + (s.c.prenom || '').toUpperCase() + "'", "S21.G00.40.001,'" + (s.c.date_embauche || '').split('-').reverse().join('') + "'", "S21.G00.50.001,'" + ym.slice(0, 4) + ym.slice(5) + lastDay(ym) + "'", "S21.G00.50.002,'" + s.netImp.toFixed(2) + "'", "S21.G00.50.006,'" + s.tauxPas.toFixed(2) + "'", "S21.G00.50.009,'" + s.pas.toFixed(2) + "'", "S21.G00.51.011,'001'", "S21.G00.51.013,'" + s.brut.toFixed(2) + "'", "S21.G00.58.003,'" + s.netSocial.toFixed(2) + "'"); });
  d.org.forEach(([o, , m], i) => L.push("S21.G00.20.001,'ORG" + (i + 1) + "'", "S21.G00.20.005,'" + m.toFixed(2) + "'"));
  L.push("S90.G00.90.001,'" + (L.length + 2) + "'", "S90.G00.90.002,'1'");
  return '# DSN mensuelle (fichier pédagogique, non conforme au cahier technique)\n' + L.join('\n') + '\n';
}

/* ---------------- actions ---------------- */
const rerender = () => { try { E().render(); } catch (e) { paint(); } };
function step(k) { const ym = YM(), o = per(ym); o.steps[k] = { at: nowS(), by: nm(me()) }; audit('Paie ' + ymLabel(ym) + ' : étape « ' + STEPS.find(s => s[0] === k)[1] + ' » validée'); save(); }
function edSave() { const ym = YM(), o = per(ym), c = C(st.open); if (!c || !st.ed) return; o.vars[c.id] = deep(st.ed.v); if (o.snaps) o.snaps[c.id] = strip(calc(c, ym, o.vars[c.id])); Object.keys(MEMO).forEach(k => delete MEMO[k]); audit('Paie ' + ymLabel(ym) + ' : bulletin de ' + nm(c) + ' modifié'); save(); }
function finalize(c, ym, auto) { const o = per(ym); o.fin = o.fin || {}; o.hist = o.hist || {}; const H = o.hist[c.id] = o.hist[c.id] || [], r = strip(calc(c, ym)), f = { n: H.length + 1, at: nowS(), by: auto ? nm(me()) + ' (clôture)' : nm(me()), snap: r }; o.fin[c.id] = f; H.push({ n: f.n, at: f.at, by: f.by, net: r.netPaye, brut: r.brut, snap: r }); audit('Paie ' + ymLabel(ym) + ' : version finale ' + f.n + ' du bulletin de ' + nm(c)); save(); return f; }
function act(a, id, el) {
  const ym = YM(), o = per(ym);
  switch (a) {
    case 'tab': st.tab = id; st.open = null; st.q = ''; paint(); scrollTop(); break;
    case 'mypdf': { const c = me(); if (!(closed(id) || per(id).steps.val) || !paidIn(id).some(x => x.id == c.id)) return; const b = slipPdf(c, id, null, {}); if (b) dl(slipName(c, id), b, 'application/pdf'); break; }
    case 'openper': { if (!isRH()) return; const nx = addM(periods()[0], 1), P2 = DB().pay; P2.opened = P2.opened || []; if (!P2.opened.includes(nx)) P2.opened.push(nx); per(nx); st.ym = nx; st.tab = 'var'; P2.log.unshift({ at: nowS(), by: nm(me()), a: 'Ouverture de la période ' + nx }); audit('Paie : ouverture de la période ' + ymLabel(nx)); save(); toast('Période ' + ymLabel(nx) + ' ouverte : saisissez les variables.'); paint(); break; }
    case 'msexp': { const S2 = paidIn(ym).map(c => slip(c, ym)), rows = [['periode', 'matricule', 'nom', 'prenom', 'service', 'classification', 'type_contrat', 'salaire_base', 'brut_total', 'cotisations_salariales', 'cotisations_patronales', 'net_a_payer', 'cout_employeur']]; S2.forEach(x => rows.push([ym, x.c.matricule || x.c.id, x.c.nom, x.c.prenom, x.c.code_service, x.c.niveau_classification, x.c.type_contrat, x.base.toFixed(2).replace('.', ','), x.brut.toFixed(2).replace('.', ','), x.cotS.toFixed(2).replace('.', ','), x.cotP.toFixed(2).replace('.', ','), x.netPaye.toFixed(2).replace('.', ','), x.cout.toFixed(2).replace('.', ',')])); const bs = {}; S2.forEach(x => { const b = bs[x.c.code_service] = bs[x.c.code_service] || [0, 0, 0, 0]; b[0] += x.brut; b[1] += x.cotP; b[2] += x.netPaye; b[3] += x.cout; }); rows.push([]); rows.push(['TOTAL PAR SERVICE', '', '', '', 'service', '', '', '', 'brut_total', '', 'cotisations_patronales', 'net_a_payer', 'cout_employeur']); Object.entries(bs).forEach(([k, b]) => rows.push(['', '', '', '', k, '', '', '', b[0].toFixed(2).replace('.', ','), '', b[1].toFixed(2).replace('.', ','), b[2].toFixed(2).replace('.', ','), b[3].toFixed(2).replace('.', ',')])); const T2 = totals(ym); rows.push(['TOTAL', '', '', '', '', '', '', '', T2.brut.toFixed(2).replace('.', ','), T2.cotS.toFixed(2).replace('.', ','), T2.cotP.toFixed(2).replace('.', ','), T2.netPaye.toFixed(2).replace('.', ','), T2.cout.toFixed(2).replace('.', ',')]); dl('masse_salariale_' + ym + '.csv', csv(rows), 'text/csv'); audit('Paie : export CSV de la masse salariale ' + ymLabel(ym)); break; }
    case 'step': {
      const nx = nextStep(ym); if (!nx || nx[0] !== id) return;
      if (id === 'ctl' && anomalies(ym).some(x => x.lvl === 'bloq' && !o.just[x.key])) return toast('Des anomalies bloquantes restent à traiter.', 'n');
      if (id === 'val') { paidIn(ym).forEach(c => { if (!(o.fin || {})[c.id]) finalize(c, ym, true); try { c.docs = c.docs || []; const nmD = 'Bulletin de paie ' + ymLabel(ym) + '.pdf'; if (!c.docs.some(d => d.nom === nmD)) c.docs.unshift({ id: 'bp' + ym + c.id, nom: nmD, type: 'Bulletin de paie', cat: 'Paie', date: TODAY(), by: nm(me()), confidentiel: true, ym }); } catch (e) {} }); audit('Paie ' + ymLabel(ym) + ' : période validée, ' + paidIn(ym).length + ' bulletins générés et archivés'); }
      step(id); toast(id === 'val' ? 'Période validée : ' + paidIn(ym).length + ' bulletins générés, archivés dans les dossiers et visibles par les collaborateurs.' : 'Étape validée : ' + STEPS.find(s => s[0] === id)[1] + '.'); paint(); break;
    }
    case 'calc': {
      const nx = nextStep(ym); if (!nx || nx[0] !== 'cal') return;
      st.run = 5; paint();
      const tick = () => { st.run = Math.min(100, st.run + 19); paint(); if (st.run < 100) setTimeout(tick, 160); else { o.snaps = {}; paidIn(ym).forEach(c => { o.snaps[c.id] = JSON.parse(JSON.stringify(calc(c, ym), (k, v) => k === 'c' ? undefined : v)); }); st.run = 0; step('cal'); toast(paidIn(ym).length + ' bulletins calculés.'); paint(); } };
      setTimeout(tick, 160); break;
    }
    case 'sepa': { if (anomalies(ym).some(x => x.key.startsWith('iban') && !o.just[x.key])) toast('Les virements dont l’IBAN est rejeté sont exclus du fichier.', 'w'); o.sepa = { at: nowS(), ref: 'SEPA-' + ym.replace('-', '') + '-' + String(1 + (DB().pay.log.length % 9)).padStart(2, '0') }; dl('virements_salaires_' + ym + '.xml', sepaXml(ym), 'application/xml'); step('pay'); toast('Fichier de virement généré : à transmettre à la banque.'); paint(); break; }
    case 'sepadl': dl('virements_salaires_' + ym + '.xml', sepaXml(ym), 'application/xml'); if (!o.sepa) { o.sepa = { at: nowS(), ref: 'SEPA-' + ym.replace('-', '') + '-01' }; save(); paint(); } break;
    case 'dsn': { o.dsn = { at: nowS(), ref: 'DSN-' + ym.replace('-', '') + '-' + String(hash(ym) % 900 + 100), st: 'Déposée · accusé de réception reçu' }; dl('DSN_mensuelle_' + ym + '.txt', dsnTxt(ym), 'text/plain;charset=utf-8'); step('dsn'); toast('DSN générée et déposée (simulation net-entreprises).'); paint(); break; }
    case 'dsndl': dl('DSN_mensuelle_' + ym + '.txt', dsnTxt(ym), 'text/plain;charset=utf-8'); break;
    case 'close': { if (st.closeAsk !== ym) { st.closeAsk = ym; setTimeout(() => { st.closeAsk = null; }, 4000); return toast('Cliquez à nouveau pour clôturer : la période sera verrouillée.', 'w'); } paidIn(ym).forEach(c => { if (!(o.fin || {})[c.id]) finalize(c, ym, true); try { c.docs = c.docs || []; const nmD = 'Bulletin de paie ' + ymLabel(ym) + '.pdf'; if (!c.docs.some(d => d.nom === nmD)) c.docs.unshift({ id: 'bp' + ym + c.id, nom: nmD, type: 'Bulletin de paie', cat: 'Paie', date: TODAY(), by: nm(me()), confidentiel: true, ym }); } catch (e) {} }); step('clo'); DB().pay.log.unshift({ at: nowS(), by: nm(me()), a: 'Clôture ' + ym }); toast('Paie de ' + ymLabel(ym) + ' clôturée : bulletins publiés dans le coffre-fort des salariés.'); paint(); break; }
    case 'reopen': { const done = STEPS.filter(s => o.steps[s[0]]); const last = done[done.length - 1]; if (!last || last[0] === 'clo') return; delete o.steps[last[0]]; if (last[0] === 'cal') o.snaps = null; if (last[0] === 'pay') o.sepa = null; if (last[0] === 'dsn') o.dsn = null; audit('Paie ' + ymLabel(ym) + ' : étape « ' + last[1] + ' » rouverte'); save(); toast('Étape rouverte : ' + last[1] + '.', 'i'); paint(); break; }
    case 'open': st.open = +id; st.ed = null; paint(); scrollTop(); break;
    case 'edsave': edSave(); toast('Brouillon enregistré : le bulletin est recalculé.'); paint(); break;
    case 'edreset': st.ed = null; paint(); break;
    case 'edfinal': { if (st.finAsk !== st.open) { st.finAsk = st.open; setTimeout(() => { st.finAsk = null; }, 4000); return toast('Cliquez à nouveau pour valider la version finale : le bulletin sera verrouillé.', 'w'); } st.finAsk = null; const c = C(st.open); edSave(); const f = finalize(c, ym); toast('Version finale n° ' + f.n + ' validée pour ' + nm(c) + '.'); paint(); break; }
    case 'edrect': { const c = C(st.open); if (!c || closed(ym)) return; delete o.fin[c.id]; st.ed = null; audit('Paie ' + ymLabel(ym) + ' : bulletin rectificatif ouvert pour ' + nm(c)); save(); toast('Bulletin rectificatif ouvert : modifiez puis validez une nouvelle version.', 'i'); paint(); break; }
    case 'edladd': st.ed.v.lines.push({ lib: '', mt: 0, type: 'gain', soumis: true, imp: true }); paint(); break;
    case 'edlpre': { const P2 = [['Prime de vacances', 300, 'gain', 1, 1], ['Avantage en nature véhicule', 250, 'gain', 1, 1], ['Indemnité forfaitaire de télétravail', 30, 'gain', 0, 0], ['Retenue pour absence injustifiée', 120, 'ret', 1, 1], ['Saisie sur salaire', 150, 'ret', 0, 0]][+id]; st.ed.v.lines.push({ lib: P2[0], mt: P2[1], type: P2[2], soumis: !!P2[3], imp: !!P2[4] }); paint(); break; }
    case 'edldel': st.ed.v.lines.splice(+id, 1); paint(); break;
    case 'edpct': { const c = C(st.open), b = st.ed.v.baseOv != null && st.ed.v.baseOv !== '' ? +st.ed.v.baseOv : c.salaire_brut_mensuel; st.ed.v.baseOv = r2(b * (1 + (+st.ed.sim.pct || 0) / 100)); toast('Salaire de base simulé : ' + eur(st.ed.v.baseOv) + '.', 'i'); paint(); break; }
    case 'ednet': { const c = C(st.open), target = +st.ed.sim.net || 0; if (!target) return; const base0 = calc(c, ym, st.ed.v).netAvant; let lo = 0, hi = target * 3; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2, v2 = deep(st.ed.v); v2.lines.push({ lib: 'x', mt: mid, type: 'gain', soumis: true, imp: true }); if (calc(c, ym, v2).netAvant - base0 < target) lo = mid; else hi = mid; } const b = r2((lo + hi) / 2); st.ed.v.lines.push({ lib: 'Prime exceptionnelle (nette garantie ' + eur0(target) + ')', mt: b, type: 'gain', soumis: true, imp: true }); toast('Pour ' + eur(target) + ' nets, il faut ' + eur(b) + ' bruts.', 'i'); paint(); break; }
    case 'pdfv': { const c = C(st.open), h = ((o.hist || {})[c.id] || []).find(x => x.n == id); if (!h) return; const b = slipPdf(c, ym, Object.assign({}, h.snap, { c }), { label: 'Version ' + h.n }); if (b) dl(slipName(c, ym).replace('.pdf', '_V' + h.n + '.pdf'), b, 'application/pdf'); break; }
    case 'close1': st.open = null; paint(); break;
    case 'nav': { const L = paidIn(ym), i = L.findIndex(c => c.id == st.open), n = L[(i + (+id) + L.length) % L.length]; st.open = n.id; paint(); scrollTop(); break; }
    case 'pdf': { const c = C(id); if (!c) return; const f = (o.fin || {})[c.id], live = st.open == c.id && st.ed && !closed(ym) && !f; const b = live ? slipPdf(c, ym, calc(c, ym, st.ed.v), { draft: true }) : slipPdf(c, ym, null, { label: f ? 'Version ' + f.n : '' }); if (b) dl(live ? slipName(c, ym).replace('.pdf', '_projet.pdf') : slipName(c, ym), b, 'application/pdf'); break; }
    case 'zipall': { const X = window.__EUN_DECK; if (!X || !X.zip) return; toast('Préparation des bulletins…', 'i'); setTimeout(() => { const files = paidIn(ym).map(c => { const b = slipPdf(c, ym); return b ? b.arrayBuffer().then(ab => ({ name: slipName(c, ym), data: new Uint8Array(ab) })) : null; }).filter(Boolean); Promise.all(files).then(F => { const z = X.zip(F); dl('Bulletins_' + ym + '.zip', z instanceof Blob ? z : new Blob([z], { type: 'application/zip' }), 'application/zip'); }); }, 30); break; }
    case 'just': { const inp = document.querySelector(`#py-host [data-pyf="jtxt"][data-id="${CSS.escape(id)}"]`), txt = inp ? inp.value.trim() : ''; if (txt.length < 4) return toast('Précisez la justification ou la correction.', 'w'); o.just[id] = { at: nowS(), by: nm(me()), txt }; audit('Paie : anomalie traitée (' + id + ')'); save(); paint(); break; }
    case 'unjust': delete o.just[id]; save(); paint(); break;
    case 'fixiban': { const ib = DB().pay.iban[id]; if (ib) { ib.ok = true; ib.iban = ib.iban.replace(/^FR76 3000/, 'FR76 1027'); } Object.keys(o.just).filter(k => k === 'iban:' + id).forEach(k => delete o.just[k]); audit('Paie : IBAN corrigé pour ' + nm(C(id))); save(); toast('IBAN mis à jour (RIB transmis par le salarié).'); paint(); break; }
    case 'rerun': Object.keys(MEMO).forEach(k => delete MEMO[k]); toast('Contrôles relancés : ' + anomalies(ym).length + ' point(s).', 'i'); paint(); break;
    case 'varimp': document.getElementById('py-varfile').click(); break;
    case 'varexp': dl('variables_paie_' + ym + '.csv', csv([['matricule', 'nom', 'hs25', 'hs50', 'prime', 'primeObj', 'tr', 'acompte']].concat(paidIn(ym).map(c => { const v = varsOf(ym, c); return [c.matricule, nm(c), v.hs25, v.hs50, v.prime, v.primeObj, v.tr, v.acompte]; }))), 'text/csv;charset=utf-8'); break;
    case 'jexp': { const S2 = paidIn(ym).map(c => slip(c, ym)); dl('journal_paie_' + ym + '.csv', csv([['matricule', 'nom', 'service', 'brut', 'cotisations_salariales', 'cotisations_patronales', 'net_avant_impot', 'net_imposable', 'pas', 'net_paye', 'cout_employeur']].concat(S2.map(s => [s.c.matricule, nm(s.c), s.c.code_service, s.brut, r2(s.cotS - s.redHS), s.cotP, s.netAvant, s.netImp, s.pas, s.netPaye, s.cout].map(v => typeof v === 'number' ? String(v).replace('.', ',') : v)))), 'text/csv;charset=utf-8'); break; }
    case 'aexp': dl('ecriture_paie_' + ym + '.csv', csv([['journal', 'date', 'compte', 'libelle', 'debit', 'credit']].concat(journal(ym).map(x => ['PAIE', ym + '-' + lastDay(ym), x.cpt, x.lib + ' ' + ymLabel(ym), x.sens === 'D' ? String(x.m).replace('.', ',') : '', x.sens === 'C' ? String(x.m).replace('.', ',') : '']))), 'text/csv;charset=utf-8'); break;
    case 'bi': if (window.__BI_API) window.__BI_API.open('itf'); break;
    case 'simmode': st.simMode = id; paint(); break;
    case 'pdef': DB().pay.params = JSON.parse(JSON.stringify(DEF)); Object.keys(MEMO).forEach(k => delete MEMO[k]); save(); toast('Paramètres rétablis.'); paint(); break;
  }
}
const scrollTop = () => { try { const h = document.getElementById('py-host'); if (h) h.scrollIntoView({ block: 'start' }); } catch (e) {} };
function field(el) {
  const k = el.getAttribute('data-pyf'), id = el.getAttribute('data-id'), v = el.type === 'checkbox' ? el.checked : el.value, ym = YM();
  if (k === 'ym') { st.ym = v; st.open = null; st.ed = null; paint(); return; }
  if (k.startsWith('ed') && st.ed) {
    const E2 = st.ed.v, [kk, a1, a2] = k.split(':');
    if (kk === 'ed') { if (a1 === 'navigo') E2.navigo = v ? 1 : 0; else if (a1 === 'cadreOv') { if (v === '') delete E2.cadreOv; else E2.cadreOv = +v; } else if (v === '' && /Ov$/.test(a1)) delete E2[a1]; else E2[a1] = Math.max(a1 === 'pasOv' ? 0 : -1e9, +v || 0); }
    else if (kk === 'eda') { E2.absOv = E2.absOv || {}; E2.absOv[a1] = Math.max(0, +v || 0); }
    else if (kk === 'edl') { const l = E2.lines[+a1]; if (!l) return; if (a2 === 'mt') l.mt = Math.abs(+v || 0); else if (a2 === 'soumis' || a2 === 'imp') { l[a2] = !!v; if (a2 === 'soumis' && v) l.imp = true; } else l[a2] = v; }
    else if (kk === 'eds') { st.ed.sim[a1] = +v || 0; return; }
    paintFocus(el); return;
  }
  if (k === 'q') { st.q = v; const pos = el.selectionStart; paint(); const n = document.querySelector('#py-host [data-pyf="q"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } return; }
  if (k === 'v') { const [cid, f] = id.split(':'), c = C(cid); if (!c || closed(ym) || doneSt(ym, 'cal')) return; varsOf(ym, c)[f] = Math.max(0, +v || 0); save(); paintKeep(el); return; }
  if (k === 'vnav') { const c = C(id); if (!c) return; varsOf(ym, c).navigo = v ? 1 : 0; save(); paintKeep(el); return; }
  if (k === 'p') { if (!isRH()) return; const old = PR()[id]; PR()[id] = +v; Object.keys(MEMO).forEach(x => delete MEMO[x]); audit('Paie : paramètre « ' + id + ' » modifié de ' + old + ' à ' + v); save(); return; }
  if (k === 'pmode') { if (!isRH()) return; PR().mode = v; Object.keys(MEMO).forEach(x => delete MEMO[x]); audit('Paie : mode de calcul ' + (v === 'forfait' ? 'simplifié (taux forfaitaires)' : 'détaillé')); save(); toast(v === 'forfait' ? 'Mode simplifié : taux forfaitaires ' + PR().fS + ' % et ' + PR().fP + ' %.' : 'Mode détaillé : cotisations par rubrique.'); paint(); return; }
  if (k === 'pas') { DB().pay.pas[id] = Math.max(0, Math.min(43, +v || 0)); save(); return; }
  if (k === 'simNet') { st.simNet = +v || 0; paintKeep(el); return; }
  if (k.startsWith('sim:')) { const f = k.slice(4); st.sim[f] = f === 'cadre' ? v === '1' : +v; paintKeep(el); return; }
}
function paintFocus(el) { const k = el.getAttribute('data-pyf'), pos = el.selectionStart, y = window.scrollY, pane = document.querySelector('#py-host .py-ed'), py = pane ? pane.scrollTop : 0; paint(); try { window.scrollTo(0, y); } catch (e) {} const p2 = document.querySelector('#py-host .py-ed'); if (p2) p2.scrollTop = py; if (el.type === 'checkbox' || el.tagName === 'SELECT') return; const n = document.querySelector(`#py-host [data-pyf="${CSS.escape(k)}"]`); if (n) { n.focus(); try { if (pos != null) n.setSelectionRange(pos, pos); } catch (e) {} } }
function paintKeep() { const y = window.scrollY; paint(); try { window.scrollTo(0, y); } catch (e) {} }
document.addEventListener('click', e => { const t = e.target.closest('[data-py]'); if (!t || !t.closest('#py-host')) return; e.preventDefault(); try { act(t.getAttribute('data-py'), t.getAttribute('data-id') || '', t); } catch (err) { console.error('[PAY]', err); toast('Une erreur est survenue.', 'n'); } });
document.addEventListener('change', e => { const t = e.target; if (t && t.id === 'py-varfile') { const f = t.files && t.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { importVars(String(r.result)); t.value = ''; }; r.readAsText(f, 'utf-8'); return; } const x = t.closest && t.closest('[data-pyf]'); if (x && x.closest('#py-host') && (x.tagName === 'SELECT' || ['number', 'checkbox'].includes(x.type))) { if (/^ed/.test(x.getAttribute('data-pyf')) && x.type === 'number') { clearTimeout(edT); } field(x); } });
let edT = null;
document.addEventListener('input', e => { const x = e.target.closest && e.target.closest('[data-pyf]'); if (!x || !x.closest('#py-host')) return; const k = x.getAttribute('data-pyf'); if (k === 'q') field(x); else if (/^ed[ls]?a?:/.test(k) && x.type !== 'checkbox' && x.tagName !== 'SELECT') { clearTimeout(edT); edT = setTimeout(() => field(x), 350); } });
function importVars(txt) {
  const ym = YM(); if (closed(ym) || doneSt(ym, 'cal')) return toast('Variables verrouillées.', 'w');
  const rows = txt.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim()), sep = rows[0].includes(';') ? ';' : ',', H = rows[0].split(sep).map(h => norm(h).trim());
  let ok = 0, ko = 0; rows.slice(1).forEach(l => { const v = l.split(sep), g = k => v[H.indexOf(norm(k))], c = DB().collabs.find(x => x.matricule === (g('matricule') || '').trim()); if (!c || !paidIn(ym).includes(c)) { ko++; return; } const o = varsOf(ym, c); ['hs25', 'hs50', 'prime', 'primeObj', 'tr', 'acompte'].forEach(k => { const x = g(k); if (x != null && x !== '') o[k] = Math.max(0, +String(x).replace(',', '.') || 0); }); ok++; });
  save(); audit('Paie : import de variables (' + ok + ' ligne(s))'); toast(ok + ' salarié(s) mis à jour' + (ko ? ', ' + ko + ' ligne(s) ignorée(s) (matricule inconnu)' : '') + '.', ko ? 'w' : 'o'); paint();
}

/* ---------------- greffe ---------------- */
let painting = false;
function paint() { if (painting) { setTimeout(paint, 0); return; } painting = true; try { const h = document.getElementById('py-host'); if (h) h.innerHTML = `<div class="py">${body()}</div>`; } finally { painting = false; } }
let lastUid = null;
function onRender() {
  try {
    if (!E() || !S() || !S().user) return;
    try { const n = E().NAV.find(x => x[0] === 'paie'); if (n && !n.__payAll) { n.__payAll = 1; n[2] = 'RMC'; n.__r = 'RMC'; } if (n) n[1] = isRH() ? 'Paie (simulation)' : 'Mes bulletins de paie'; } catch (e) {}
    if (S().uid !== lastUid) { lastUid = S().uid; st.open = null; }
    if (S().view !== 'paie') return;
    const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
    ensureCss(); ensure();
    if (!main.querySelector('#py-host')) main.innerHTML = '<div id="py-host"></div>';
    paint();
  } catch (err) { console.error('[PAY]', err); }
}
window.addEventListener('eun:render', onRender);
if (window.__EUN) setTimeout(onRender, 0);
window.__PAY_API = {
  periods: () => { ensure(); return periods(); }, cur: () => curYM(), label: ymCap,
  steps: ym => { ensure(); const o = per(ym); return STEPS.map(([k, l]) => ({ k, l, done: o.steps[k] || null })); },
  population: ym => { ensure(); return paidIn(ym).map(c => c.id); },
  inScope: () => { ensure(); return pop().map(c => c.id); }, abroad: () => abroad().map(c => c.id),
  anomalies: ym => { ensure(); const o = per(ym); return anomalies(ym).map(a => ({ key: a.key, cid: a.c.id, lvl: a.lvl, t: a.t, d: a.d, done: o.just[a.key] || null })); },
  open: (tab, ym) => { st.tab = tab || 'cyc'; if (ym) st.ym = ym; st.open = null; try { E().go('paie'); } catch (e) {} },
  calc: (id, ym) => { ensure(); return slip(C(id), ym || curYM()); }, totals: ym => { ensure(); return totals(ym || curYM()); }, slipPdf: (id, ym) => { ensure(); return slipPdf(C(id), ym || curYM()); }, ensure };

function ensureCss() {
  if (document.getElementById('py-css')) return;
  const s = document.createElement('style'); s.id = 'py-css'; s.textContent = `
#py-host .py{--a:#1F63C6;--ink:#102A43;--mut:#52667F;--ln:#D8E3F0;color:var(--ink);display:flex;flex-direction:column;gap:14px}
#py-host *{box-sizing:border-box}
#py-host .py-top{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap}
#py-host .py-ey{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--a)}
#py-host .py-h1{font-size:26px;font-weight:800;margin:2px 0 4px}#py-host .py-top p{margin:0;color:var(--mut);font-size:13.5px;max-width:760px}
#py-host .py-per{display:flex;flex-direction:column;align-items:flex-end;gap:6px}#py-host .py-per label{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--mut)}#py-host .py-per select{height:38px;border:1px solid var(--ln);border-radius:10px;padding:0 10px;font:inherit;font-size:14px;font-weight:700;color:var(--ink);background:#fff}#py-host .py-per small{color:var(--mut);font-size:12px}
#py-host .py-tabs{display:flex!important;flex-direction:row!important;gap:2px;border-bottom:1px solid var(--ln);overflow-x:auto;-webkit-overflow-scrolling:touch}
#py-host .py-tabs button{width:auto!important;border:0;background:none;padding:10px 13px;font:600 13.5px inherit;font-family:inherit;color:var(--mut);cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap;display:inline-flex;gap:6px;align-items:center}#py-host .py-tabs button.on{color:var(--a);border-bottom-color:#E0A526}
#py-host .py-cnt{font-size:11px;background:#B42318;color:#fff;border-radius:9px;padding:0 6px}
#py-host .py-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
#py-host .py-kpi{display:flex;flex-direction:column;gap:2px;background:#fff;border:1px solid var(--ln);border-left:4px solid var(--a);border-radius:12px;padding:12px 14px;min-width:0}#py-host .py-kpi b{font-size:21px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#py-host .py-kpi span{font-size:13px;font-weight:600}#py-host .py-kpi small{font-size:11.5px;color:var(--mut)}
#py-host .py-kpi.o{border-left-color:#15803D}#py-host .py-kpi.w{border-left-color:#D97706}#py-host .py-kpi.n{border-left-color:#B42318}#py-host .py-kpi.n b{color:#B42318}#py-host .py-kpi.i{border-left-color:#0E7490}
#py-host .py-card{background:#fff;border:1px solid var(--ln);border-radius:12px;padding:16px 18px;min-width:0}#py-host .py-card h3{margin:0 0 12px;font-size:15px}
#py-host .py-ch{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}#py-host .py-ch h3{margin:0}
#py-host .py-grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}#py-host .py-grid2.w{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}
#py-host .py-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
#py-host .py-intro{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;background:#F5F8FD;border:1px solid #E1EAF6;border-radius:12px;padding:14px 16px}#py-host .py-intro>div:first-child{display:flex;flex-direction:column;gap:4px;max-width:880px}#py-host .py-intro b{font-size:15.5px}#py-host .py-intro span{font-size:13px;color:var(--mut);line-height:1.5}
#py-host .py-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#py-host .py-btn{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border-radius:9px;border:1px solid var(--a);background:var(--a);color:#fff;font:600 13px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}#py-host .py-btn.ghost{background:#fff;color:var(--a);border-color:var(--ln)}#py-host .py-btn.dark{background:#13233F;border-color:#13233F}#py-host .py-btn.sm{min-height:30px;padding:0 10px;font-size:12px}#py-host .py-btn.link{border:0;background:none;color:var(--a);min-height:0;padding:0 4px}
#py-host .py-b{display:inline-flex;font-size:11.5px;font-weight:700;border-radius:6px;padding:2px 8px;background:#EEF2F6;color:#475569;white-space:nowrap}#py-host .py-b.o{background:#E7F6EC;color:#15803D}#py-host .py-b.w{background:#FEF3E2;color:#B45309}#py-host .py-b.n{background:#FDECEC;color:#B42318}#py-host .py-b.i{background:#E6F1FB;color:#1F63C6}
#py-host .py-mut{color:var(--mut);font-size:12.5px}#py-host .py-empty{color:var(--mut);font-size:13.5px;margin:4px 0}
#py-host .py-av{border-radius:50%;object-fit:cover;flex:none;background:#E6EEF8}#py-host .py-avi{display:inline-grid;place-items:center;color:var(--a);font-weight:700}
#py-host .py-who{display:flex;align-items:center;gap:9px}#py-host .py-who>span{display:flex;flex-direction:column;min-width:0}#py-host .py-who small{font-size:11.5px;color:var(--mut)}
#py-host .py-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
#py-host .py-steps li{display:flex;gap:12px;padding:0 0 14px;position:relative}#py-host .py-steps li:not(:last-child)::before{content:"";position:absolute;left:13px;top:28px;bottom:0;width:2px;background:var(--ln)}#py-host .py-steps li.done:not(:last-child)::before{background:#15803D}
#py-host .py-sn{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:13px;background:#fff;border:2px solid var(--ln);color:var(--mut);z-index:1}#py-host li.done .py-sn{background:#15803D;border-color:#15803D;color:#fff}#py-host li.cur .py-sn{border-color:var(--a);color:var(--a);box-shadow:0 0 0 4px #E6F0FC}
#py-host .py-sb{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;padding-top:3px}#py-host .py-sb b{font-size:14px}#py-host .py-sb small{font-size:12px;color:var(--mut)}#py-host .py-sa{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}
#py-host .py-steps.sm li{padding-bottom:10px}
#py-host .py-prog{height:8px;background:#E6EEF8;border-radius:4px;overflow:hidden;margin-top:8px;max-width:320px}#py-host .py-prog u{display:block;height:100%;background:var(--a);transition:width .15s}
#py-host .py-cal{list-style:none;margin:0 0 6px;padding:0;display:flex;flex-direction:column;gap:6px}#py-host .py-cal li{display:flex;align-items:center;gap:12px;font-size:13.5px}#py-host .py-cal li.past{opacity:.55}#py-host .py-dt{flex:none;width:46px;border:1px solid var(--ln);border-radius:8px;text-align:center;padding:3px 0;display:flex;flex-direction:column}#py-host .py-dt b{font-size:16px;line-height:1.1}#py-host .py-dt small{font-size:10.5px;color:var(--mut);text-transform:uppercase}
#py-host .py-hb{display:flex;flex-direction:column;gap:9px}#py-host .py-hbr{display:grid;grid-template-columns:minmax(120px,40%) 1fr auto;gap:10px;align-items:center;font-size:13px}#py-host .py-hbt{height:10px;background:#EEF2F7;border-radius:5px;overflow:hidden}#py-host .py-hbt u{display:block;height:100%;border-radius:5px}#py-host .py-hbr b{font-size:12.5px;white-space:nowrap}
#py-host .py-al{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #EEF2F7;flex-wrap:wrap}#py-host .py-al:first-child{border-top:0}#py-host .py-al>.py-alt{flex:1;min-width:220px;display:flex;flex-direction:column}#py-host .py-al small{font-size:12px;color:var(--mut)}#py-host .py-al em{font-size:12px;color:#15803D;font-style:normal;margin-top:2px}
#py-host .py-jin{height:32px;border:1px solid var(--ln);border-radius:8px;padding:0 8px;font:inherit;font-size:12.5px;min-width:220px}
#py-host .py-filters{display:flex;gap:10px;flex-wrap:wrap}#py-host .py-filters input{height:38px;border:1px solid var(--ln);border-radius:9px;padding:0 12px;font:inherit;font-size:13px;min-width:280px;background:#fff}
#py-host .py-tw{overflow-x:auto;-webkit-overflow-scrolling:touch}
#py-host .py-t{width:100%;border-collapse:collapse;font-size:13px}#py-host .py-t th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--mut);font-weight:700;padding:8px;border-bottom:1px solid var(--ln);white-space:nowrap}#py-host .py-t td{padding:8px;border-bottom:1px solid #EEF2F7;vertical-align:middle}#py-host .py-t .r{text-align:right;white-space:nowrap}#py-host .py-t tfoot td{border-top:2px solid var(--ln);border-bottom:0;background:#FAFBFD}#py-host .py-t.sm{font-size:12.5px}#py-host .py-t tr.clk{cursor:pointer}#py-host .py-t tr.clk:hover td{background:#F7FAFE}
#py-host .py-t.vars input[type=number]{width:78px;height:32px;border:1px solid var(--ln);border-radius:8px;padding:0 6px;font:inherit;font-size:13px;text-align:right}#py-host .py-t.vars input[type=checkbox]{width:18px;height:18px}
#py-host code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;background:#F3F6FA;border-radius:4px;padding:1px 5px}
#py-host .py-sl-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#py-host .py-sp{flex:1}
#py-host .py-slip{background:#fff;border:1px solid var(--ln);border-radius:12px;padding:22px 24px;max-width:980px;width:100%;margin:0 auto;box-shadow:0 6px 24px rgba(16,42,67,.06)}
#py-host .py-slip header{display:grid;grid-template-columns:1fr auto;gap:14px;margin-bottom:14px}#py-host .py-slip header>div{display:flex;flex-direction:column;gap:3px}#py-host .py-slip header small{font-size:11.5px;color:var(--mut);line-height:1.5}
#py-host .py-slt{text-align:right;align-items:flex-end}#py-host .py-slt span{font-size:12px;font-weight:800;letter-spacing:.08em;color:var(--a)}#py-host .py-slt b{font-size:18px}
#py-host .py-emp{grid-column:1/-1;background:#F5F8FD;border-radius:10px;padding:10px 14px;margin-left:auto;min-width:min(100%,380px)}
#py-host .py-st{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:12px}#py-host .py-st th{background:#13233F;color:#fff;font-weight:600;text-align:left;padding:6px 8px;font-size:11.5px}#py-host .py-st td{padding:5px 8px;border-bottom:1px solid #EEF2F7}#py-host .py-st .r{text-align:right;white-space:nowrap}#py-host .py-st tr.grp td{font-size:11px;font-weight:800;color:var(--a);letter-spacing:.04em;border-bottom:0;padding-top:9px}#py-host .py-st tr.tot td{background:#F3F6FA;font-weight:800}#py-host .py-st tr.net td{font-weight:800;font-size:13.5px}#py-host .py-st tr.net.big td{background:var(--a);color:#fff;font-size:15px;padding:9px 8px}
#py-host .py-slf{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}#py-host .py-slf>div{background:#F5F8FD;border-radius:10px;padding:10px 12px;display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px}#py-host .py-slf small{width:100%;font-weight:800;color:var(--mut);text-transform:uppercase;font-size:10.5px;letter-spacing:.05em}#py-host .py-slf b{margin-left:4px}
#py-host .py-fict{display:inline-block;background:#FFF4E5;color:#B45309;font-weight:800;font-size:11px;letter-spacing:.04em;text-transform:uppercase;border-radius:6px;padding:3px 9px;margin-bottom:10px}
#py-host .py-legal{font-size:11px;color:var(--mut);margin:12px 0 0;text-align:center}
#py-host .py-col{display:flex;align-items:flex-end;gap:8px;height:200px;padding-top:10px;overflow-x:auto}#py-host .py-cb{flex:1;min-width:38px;display:flex;flex-direction:column;align-items:center;gap:4px}#py-host .py-cb b{font-size:11px;color:var(--mut);font-weight:600}#py-host .py-cb span{width:100%;max-width:44px;background:#9DBCE8;border-radius:5px 5px 0 0;display:flex;align-items:flex-end;overflow:hidden}#py-host .py-cb i{display:block;width:100%;background:#1F63C6}#py-host .py-cb small{font-size:11px;color:var(--mut)}
#py-host .py-leg{display:flex;gap:16px;font-size:12px;color:var(--mut);margin-top:8px}#py-host .py-leg i{display:inline-block;width:12px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
#py-host .py-form{display:grid;grid-template-columns:1fr 1fr;gap:12px}#py-host .py-form.one{grid-template-columns:1fr;gap:8px}#py-host .py-form label{display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:600}#py-host .py-form.one label{flex-direction:row;justify-content:space-between;align-items:center;font-weight:500}
#py-host .py-form input,#py-host .py-form select{height:38px;border:1px solid var(--ln);border-radius:9px;padding:0 10px;font:inherit;font-size:14px;background:#fff}
#py-host .py-in{display:inline-flex;align-items:center;gap:4px}#py-host .py-in input{width:96px;height:32px!important;text-align:right;border:1px solid var(--ln);border-radius:8px;padding:0 8px;font:inherit;font-size:13px}#py-host .py-in i{font-style:normal;color:var(--mut);font-size:12px;width:14px}
#py-host .py-pas{display:flex;flex-direction:column;gap:6px;max-height:320px;overflow:auto}#py-host .py-pas label{display:flex;justify-content:space-between;align-items:center;font-size:12.5px}
#py-host .py-seg2{display:inline-flex;border:1px solid var(--ln);border-radius:10px;overflow:hidden;background:#fff}#py-host .py-seg2 button{border:0;background:#fff;padding:8px 14px;font:600 13px inherit;font-family:inherit;cursor:pointer;color:var(--ink)}#py-host .py-seg2 button.on{background:#EEF4FD;color:var(--a)}
#py-host .py-sres{display:grid;grid-template-columns:1fr 1fr;gap:8px}#py-host .py-sres>div{background:#F7F9FC;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:2px}#py-host .py-sres small{font-size:12px;color:var(--mut)}#py-host .py-sres b{font-size:18px}#py-host .py-sres .hi{background:#E6F0FC}#py-host .py-sres .hi2{background:#1F63C6;color:#fff}#py-host .py-sres .hi2 small{color:#DCE8FA}#py-host .py-sres .hi3{background:#FEF3E2}
#py-host .py-sle{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:14px;align-items:start}
#py-host .py-slw{min-width:0}#py-host .py-slw .py-slip{max-width:none}
#py-host .py-slip{position:relative;overflow:hidden}#py-host .py-slip.draft{border-color:#F2B8B8}
#py-host .py-wm{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) rotate(-28deg);font-size:54px;font-weight:900;letter-spacing:.06em;color:rgba(180,35,24,.07);white-space:nowrap;pointer-events:none;z-index:0}
#py-host .py-slip>*:not(.py-wm){position:relative;z-index:1}
#py-host .py-vb{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-radius:10px;padding:10px 14px;font-size:13px}#py-host .py-vb>span{flex:1;min-width:240px}#py-host .py-vb small{width:100%;color:var(--mut)}#py-host .py-vb.fin{background:#E7F6EC;border:1px solid #B7E1C4;color:#14532D}#py-host .py-vb.draft{background:#FEF6E7;border:1px solid #F6D9A8;color:#7A4A00}
#py-host .py-ed{position:sticky;top:70px;max-height:calc(100vh - 90px);max-height:calc(100dvh - 90px);overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#fff;border:1px solid var(--ln);border-radius:12px;padding:4px 14px 14px;display:flex;flex-direction:column}
#py-host .py-ed section{border-top:1px solid #EEF2F7;padding:12px 0}#py-host .py-ed section:first-child{border-top:0}#py-host .py-ed h4{margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--a)}
#py-host .py-ef{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:3px 0}#py-host .py-ef select{height:32px;border:1px solid var(--ln);border-radius:8px;font:inherit;font-size:12.5px;max-width:190px}#py-host .py-ef input[type=checkbox]{width:18px;height:18px;accent-color:var(--a)}
#py-host .py-dif{display:grid;grid-template-columns:1fr 1fr;gap:8px}#py-host .py-dif>div{background:#F5F8FD;border-radius:9px;padding:8px 10px;display:flex;flex-direction:column}#py-host .py-dif small{font-size:11px;color:var(--mut)}#py-host .py-dif b{font-size:16px}#py-host .py-dif em{font-style:normal;font-size:11.5px;font-weight:700;color:var(--mut)}#py-host .py-dif em.up{color:#15803D}#py-host .py-dif em.dn{color:#B42318}
#py-host .py-sq{display:grid;grid-template-columns:1fr auto;gap:6px 8px;align-items:center;margin-top:10px;font-size:12.5px}#py-host .py-sq label{display:flex;justify-content:space-between;align-items:center;gap:6px}
#py-host .py-xl{display:grid;grid-template-columns:1fr 104px;gap:6px;padding:8px;border:1px solid var(--ln);border-radius:9px;margin-bottom:6px;position:relative}#py-host .py-xl>input{height:32px;border:1px solid var(--ln);border-radius:8px;padding:0 8px;font:inherit;font-size:12.5px;min-width:0;padding-right:26px}#py-host .py-xl select{height:30px;border:1px solid var(--ln);border-radius:8px;font:inherit;font-size:12px}#py-host .py-xl .py-in input{width:78px}
#py-host .py-ck{display:flex;align-items:center;gap:5px;font-size:11.5px;color:var(--mut)}#py-host .py-ck input{width:15px;height:15px}
#py-host .py-x{position:absolute;right:4px;top:4px;width:24px;height:24px;border:0;background:none;color:var(--mut);cursor:pointer;font-size:16px;border-radius:6px}#py-host .py-x:hover{background:#FDECEC;color:#B42318}
#py-host .py-xa{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}#py-host .py-chip{border:1px dashed #9DBCE8;background:#F5F9FF;color:var(--a);border-radius:999px;padding:4px 10px;font:600 11.5px inherit;font-family:inherit;cursor:pointer}
#py-host .py-eda{display:flex;flex-direction:column;gap:8px}#py-host .py-eda .py-btn{justify-content:center}#py-host .py-btn.dis{opacity:.5;pointer-events:none}
#py-host .py-vh{list-style:none;margin:0;padding:0}#py-host .py-vh li{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:6px 0 6px 10px;border-left:2px solid #15803D;font-size:12.5px}#py-host .py-vh small{flex-basis:100%;font-size:11.5px;color:var(--mut)}
@media (max-width:1180px){#py-host .py-sle{grid-template-columns:1fr}#py-host .py-ed{position:static;max-height:none}}
@media (max-width:1100px){#py-host .py-grid2,#py-host .py-grid2.w{grid-template-columns:1fr}#py-host .py-grid3{grid-template-columns:1fr 1fr}#py-host .py-per{align-items:flex-start}}
@media (max-width:700px){#py-host .py-grid3,#py-host .py-form,#py-host .py-slf,#py-host .py-sres{grid-template-columns:1fr}#py-host .py-filters input{min-width:0;width:100%}#py-host .py-slip{padding:14px}#py-host .py-slip header{grid-template-columns:1fr}#py-host .py-slt{text-align:left;align-items:flex-start}}
`; document.head.appendChild(s);
}
})();
