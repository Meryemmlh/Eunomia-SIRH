/* =====================================================================
   Eunomia HR · identifiants de démonstration
   Chaque profil de l'écran d'accueil demande son identifiant et son mot
   de passe. Les comptes sont vérifiés dans le navigateur : c'est une
   connexion de démonstration, pas une protection des données.
   ===================================================================== */
(function () {
'use strict';
if (window.__EUN_LOGIN) return;
const ACC = [
  { id: 1007, login: 's.martin@ent.fr', pw: 'Martin-RH26' },
  { id: 1002, login: 'a.robert@ent.fr', pw: 'Robert-DRH26' },
  { id: 1003, login: 'm.dubois@ent.fr', pw: 'Dubois-MGR26' },
  { id: 1004, login: 'p.leroy@ent.fr', pw: 'Leroy-MGR26' },
  { id: 1008, login: 'y.petit@ent.fr', pw: 'Petit-COL26' },
  { id: 1009, login: 'c.bernard@ent.fr', pw: 'Bernard-COL26' },
  { id: 1011, login: 'h.laurent@ent.fr', pw: 'Laurent-COL26' },
  { id: 'cand', login: 'candidat@eunomia.fr', pw: 'Candidat26' }
];
window.__EUN_LOGIN = { accounts: ACC.map(a => ({ id: a.id, login: a.login })) };
const E = () => window.__EUN;
const LG = () => (document.documentElement.lang || 'fr').slice(0, 2);
const T = (fr, en, de) => LG() === 'en' ? en : LG() === 'de' ? de : fr;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const loggedIn = () => { try { return !!(E() && E().S && E().S.uid); } catch (e) { return false; } };
const inCand = () => { try { return !!E().S.cmode; } catch (e) { return false; } };
const norm = s => String(s || '').trim().toLowerCase();
const find = l => ACC.find(a => a.login === norm(l));
const PASS = 'demo2026';
let allow = null;
const AK = 'eun_auth';
const auth = () => { try { return sessionStorage.getItem(AK); } catch (e) { return null; } };
const setAuth = v => { try { if (v == null) sessionStorage.removeItem(AK); else sessionStorage.setItem(AK, String(v)); } catch (e) {} };
const isRHAuth = () => { const a = auth(); if (!a || a === 'cand') return false; const c = E() && E().C(+a); return !!(c && c.profil_acces === 'RH_ADMIN'); };

function dlg(acc, label) {
  close();
  const w = document.createElement('div'); w.id = 'eun-lg';
  w.innerHTML = `<div class="eun-lg-b" role="dialog" aria-modal="true" aria-labelledby="eun-lg-t"><h2 id="eun-lg-t">${esc(T('Connexion', 'Sign in', 'Anmeldung'))}</h2><p>${esc(label || T('Saisissez vos identifiants.', 'Enter your credentials.', 'Zugangsdaten eingeben.'))}</p>
  <form id="eun-lg-f" novalidate><label><span>${esc(T('Identifiant', 'Username', 'Benutzername'))}</span><input name="l" type="email" autocomplete="username" value="${esc(acc ? acc.login : '')}" required></label>
  <label><span>${esc(T('Mot de passe', 'Password', 'Passwort'))}</span><span class="eun-lg-pw"><input name="p" type="password" autocomplete="current-password" required><button type="button" data-lg="eye" aria-label="${esc(T('Afficher le mot de passe', 'Show password', 'Passwort anzeigen'))}">👁</button></span></label>
  <div class="eun-lg-e" role="alert"></div><div class="eun-lg-a"><button type="button" data-lg="x" class="g">${esc(T('Annuler', 'Cancel', 'Abbrechen'))}</button><button type="submit">${esc(T('Se connecter', 'Sign in', 'Anmelden'))}</button></div></form></div>`;
  document.body.appendChild(w); css();
  const f = w.querySelector('form'); setTimeout(() => (acc ? f.p : f.l).focus(), 30);
  w.addEventListener('click', e => { const b = e.target.closest('[data-lg]'); if (e.target === w || (b && b.dataset.lg === 'x')) close(); else if (b && b.dataset.lg === 'eye') { f.p.type = f.p.type === 'password' ? 'text' : 'password'; } });
  f.addEventListener('submit', e => {
    e.preventDefault(); const a = find(f.l.value), err = w.querySelector('.eun-lg-e');
    if (!a || f.p.value !== a.pw) { err.textContent = T('Identifiant ou mot de passe incorrect.', 'Incorrect username or password.', 'Benutzername oder Passwort falsch.'); f.p.value = ''; f.p.focus(); return; }
    close(); enter(a);
  });
}
function close() { const o = document.getElementById('eun-lg'); if (o) o.remove(); }
function enter(a) {
  setAuth(a.id);
  if (a.id === 'cand') { const b = document.querySelector('[data-a="candMode"]'); if (b) { allow = b; b.click(); } return; }
  const c = E().C(a.id); if (!c) return;
  const b = document.querySelector(`[data-a="loginAs"][data-v="${c.email}"]`);
  if (b) { allow = b; b.click(); return; }
  const S = E().S; S.uid = c.id; S.user = c; try { sessionStorage.setItem('pf_uid', c.id); } catch (e) {} E().render();
}

/* clic sur une carte de profil (écran d'accueil) : identifiants demandés */
window.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-a="loginAs"], [data-a="candMode"]'); if (!b) return;
  if (b === allow) { allow = null; return; }
  if (loggedIn() || inCand()) { if (b.dataset.a === 'candMode' && !isRHAuth() && !(inCand() && auth() === 'cand')) { e.preventDefault(); e.stopImmediatePropagation(); deny(); } return; }
  e.preventDefault(); e.stopImmediatePropagation();
  if (b.dataset.a === 'candMode') return dlg(ACC.find(a => a.id === 'cand'), T('Espace candidat', 'Candidate area', 'Bewerberbereich'));
  const a = find(b.dataset.v), c = a && E().C(a.id);
  dlg(a, c ? c.prenom + ' ' + c.nom + ' · ' + (c.intitule_poste || '') : '');
}, true);

/* changement de profil réservé au compte RH connecté */
function deny() { try { E().toast(T('Changement de profil réservé aux comptes RH : déconnectez-vous pour changer de compte.', 'Switching profiles is reserved to HR accounts.', 'Profilwechsel nur für HR-Konten.'), 'w'); } catch (e) {} }
window.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-a="rolev"]'); if (!b || isRHAuth()) return; if (auth() === 'cand' && !loggedIn()) return; e.preventDefault(); e.stopImmediatePropagation(); deny(); }, true);
window.addEventListener('change', e => { const t = e.target; if (!t || !t.matches || !t.matches('[data-persona]') || isRHAuth()) return; e.preventDefault(); e.stopImmediatePropagation(); try { t.value = String(E().S.uid); } catch (x) {} deny(); }, true);
let fixing = false;
function guard() {
  if (fixing || !E() || !E().S) return; const S = E().S, a = auth();
  const kick = () => { fixing = true; setAuth(null); S.uid = null; S.user = null; S.cmode = null; try { sessionStorage.removeItem('pf_uid'); } catch (e) {} E().render(); fixing = false; };
  if (!S.uid && !S.cmode) { if (a) setAuth(null); return; }
  if (!a) return kick();                                   // connexion obligatoire
  if (a === 'cand') { if (S.uid) return kick(); return; }  // le compte candidat reste dans l'espace candidat
  if (isRHAuth()) return;                                  // RH : navigation libre entre les profils
  const c = E().C(+a); if (!c) return kick();
  if (S.uid != c.id || S.cmode) { fixing = true; S.cmode = null; S.uid = c.id; S.user = c; try { sessionStorage.setItem('pf_uid', c.id); } catch (e) {} E().render(); fixing = false; }
}
/* menu : « Aide » toujours en dernier ; « Administration SIRH » et « HR Future Lab » réservés aux RH */
const ADMIN_SEC = /^(administration sirh|hris administration|hris-administration|hr future lab)/i, HELP_SEC = /^(aide|help|hilfe)$/i;
const RH_ONLY_VIEWS = ['imp', 'audit', 'env', 'admin', 'wi'];
const secName = n => { const b = n.querySelector('.nsb'); if (!b) return ''; let t = ''; b.childNodes.forEach(x => { if (x.nodeType === 3) t += x.textContent; }); return t.trim(); };
function menu() {
  if (!E() || !E().S || !E().S.uid) return;
  let rh = false; try { rh = E().S.user && E().S.user.profil_acces === 'RH_ADMIN'; } catch (e) {}
  if (!rh && RH_ONLY_VIEWS.includes(E().S.view)) { fixing = true; E().S.view = 'accueil'; E().render(); fixing = false; return; }
  document.querySelectorAll('aside nav').forEach(nav => {
    const secs = [...nav.querySelectorAll(':scope > .nsec')];
    if (!rh) secs.filter(n => ADMIN_SEC.test(secName(n))).forEach(n => n.remove());
    const help = secs.find(n => HELP_SEC.test(secName(n))); if (help && help.isConnected && nav.lastElementChild !== help) nav.appendChild(help);
  });
}
/* habilitations : profil par défaut (moindre privilège) + accès accordés par la DRH et les RH (DB.acl) */
const flag = (k, v) => { const d = document.documentElement.dataset; if (v) d[k] = '1'; else delete d[k]; };
const DEF = { C: ['wf', 'orga', 'annuaire', 'world', 'collabs', 'demandes'], M: ['orga', 'annuaire', 'world', 'skills', 'stats', 'pa', 'pbi', 'tana'] };
const NOGRANT = ['imp', 'audit', 'env', 'admin', 'wi'];
const C_HIDE = DEF.C;
const LT = { RH_ADMIN: 'R', MANAGER: 'M', COLLABORATEUR: 'C' };
const today = () => new Date().toISOString().slice(0, 10);
const isColl = () => { try { const u = E().S.user; return !!(u && u.profil_acces === 'COLLABORATEUR' && !E().S.cmode); } catch (e) { return false; } };
const isMgr = () => { try { const u = E().S.user; return !!(u && u.profil_acces === 'MANAGER' && !E().S.cmode); } catch (e) { return false; } };
const oldHireOf = u => !u || !u.date_embauche || (Date.now() - new Date(u.date_embauche + 'T12:00:00')) / 864e5 > 365;
const aclRec = uid => { try { const a = E().DB.acl; return (a && a.users && a.users[uid]) || null; } catch (e) { return null; } };
const grantsOf = uid => { const a = aclRec(uid), T = today(); return a ? (a.grant || []).filter(g => !g.until || g.until >= T) : []; };
const deniesOf = uid => { const a = aclRec(uid); return a ? (a.deny || []) : []; };
const defRestricted = (u, v) => { const L = LT[u.profil_acces]; if (!L || L === 'R') return false; return (DEF[L] || []).includes(v) || (L === 'C' && v === 'onb' && oldHireOf(u)); };
function allowed(u, n) {
  const L = LT[u.profil_acces]; const base = n.__r || n[2]; if (!L || L === 'R') return base.includes(L || 'R');
  const v = n[0], g = grantsOf(u.id).some(x => x.v === v), d = deniesOf(u.id).includes(v);
  if (d) return false; if (base.includes(L)) return !defRestricted(u, v) || g; return g && !NOGRANT.includes(v) && base.includes('R');
}
function ensureAcl() {
  try { const D = E().DB; if (D.acl && D.acl.users) return; D.acl = { users: { 1001: { grant: [['stats', 'Analytics'], ['pa', 'People Analytics'], ['pbi', 'Power BI'], ['orga', 'Organisation'], ['annuaire', 'Annuaire']].map(([v]) => ({ v, until: '', reason: 'Direction générale : pilotage de l’ensemble de l’entreprise', by: 'Anne ROBERT', at: '2026-09-01T09:00:00.000Z' })), deny: [] } }, log: [{ at: '2026-09-01T09:00:00.000Z', by: 'Anne ROBERT', who: 1001, txt: 'Accès Analytics, People Analytics, Power BI, Organisation et Annuaire accordés (direction générale)' }] }; E().save(); } catch (e) {}
}
let aclCss = '';
/* message d'erreur explicite en cas de tentative d'accès à un autre dossier */
function denied(kind, target, msg) {
  try { const D = E().DB, u = E().S.user; D.audit = D.audit || []; D.audit.unshift({ at: new Date().toISOString(), by: u ? u.prenom + ' ' + u.nom : '?', a: 'Accès refusé : tentative de consultation ' + (kind === 'mgr' ? 'd’un dossier hors de son équipe' : kind === 'view' ? 'd’une page non autorisée' : 'du dossier d’un autre collaborateur') + (target ? ' (' + target + ')' : '') }); E().save(); } catch (e) {}
  const old = document.getElementById('eun-403'); if (old) old.remove();
  const T = kind === 'mgr' ? ['Accès refusé', 'Ce dossier n’appartient pas à votre équipe. En tant que manager, vous ne pouvez consulter que les dossiers de vos collaborateurs directs.'] : kind === 'view' ? ['Accès refusé', 'Cette page n’est pas ouverte à votre profil. Si vous en avez besoin, demandez l’accès à la DRH ou au service RH.'] : ['Accès refusé', 'Vous ne pouvez pas consulter la fiche d’un autre collaborateur : seul votre propre dossier vous est accessible.']; if (msg) T[1] = msg;
  document.body.insertAdjacentHTML('beforeend', `<div id="eun-403" role="alertdialog" aria-modal="true" aria-labelledby="eun-403-t" aria-describedby="eun-403-d"><div class="e4-b"><span class="e4-i" aria-hidden="true">!</span><h2 id="eun-403-t">${T[0]}</h2><p id="eun-403-d">${T[1]}</p><small>Erreur 403 · tentative enregistrée dans le journal d’audit</small><div class="e4-r"><button type="button" class="btn" data-e403="close">${kind === 'mgr' ? 'Retour à mon équipe' : kind === 'view' ? 'Retour à l’accueil' : 'Retour à mon dossier'}</button></div></div></div>`);
  if (!document.getElementById('e403-css')) { const st = document.createElement('style'); st.id = 'e403-css'; st.textContent = '#eun-403{position:fixed;inset:0;z-index:10000;background:rgba(10,24,44,.55);display:flex;align-items:center;justify-content:center;padding:16px}#eun-403 .e4-b{background:#fff;border-radius:16px;max-width:440px;width:100%;padding:26px 26px 20px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.3);border-top:5px solid #B42318}#eun-403 .e4-i{display:inline-grid;place-items:center;width:52px;height:52px;border-radius:50%;background:#FDECEC;color:#B42318;font:800 26px system-ui,sans-serif}#eun-403 h2{margin:12px 0 6px;font-size:20px;color:#7A1A12}#eun-403 p{margin:0 0 8px;color:#33475B;font-size:14px;line-height:1.5}#eun-403 small{display:block;color:#64748B;font-size:11.5px;margin-bottom:14px}#eun-403 .e4-r{display:flex;justify-content:center}'; document.head.appendChild(st); }
  setTimeout(() => { const b = document.querySelector('#eun-403 [data-e403]'); if (b) b.focus(); }, 30);
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-e403]'); if (b || (e.target && e.target.id === 'eun-403')) { const m = document.getElementById('eun-403'); if (m) m.remove(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = document.getElementById('eun-403'); if (m) m.remove(); } });
function collab() {
  const S = E() && E().S; if (!S || !S.uid) { flag('eunColr', false); flag('eunMgr', false); return; }
  ensureAcl();
  const u = S.cmode ? null : S.user, L = u ? LT[u.profil_acces] : null;
  let ch = false; const hidden = [];
  try { E().NAV.forEach(n => { if (!n.__r) n.__r = n[2]; let r = n.__r; if (u && L && L !== 'R') { const ok = allowed(u, n); r = ok ? (r.includes(L) ? r : r + L) : r.replace(L, ''); if (!ok) hidden.push(n[0]); } if (n[2] !== r) { n[2] = r; ch = true; } }); } catch (e) {}
  flag('eunColr', isColl()); flag('eunMgr', isMgr());
  const sel = hidden.map(v => `html body [data-a="nav"][data-v="${v}"]`).join(','), cssTxt = sel ? sel + '{display:none!important}' : '';
  if (cssTxt !== aclCss) { aclCss = cssTxt; let st = document.getElementById('eun-acl-css'); if (!st) { st = document.createElement('style'); st.id = 'eun-acl-css'; document.head.appendChild(st); } st.textContent = cssTxt; }
  if (ch && !fixing) { fixing = true; E().render(); fixing = false; }
  if (!u || !L || L === 'R' || fixing) return;
  const v = S.view, team = c => c && (c.id == u.id || c.id_manager == u.id);
  const other = (v === 'fiche' || v === 'fiche0') && S.id != null && S.id != u.id && !(L === 'M' && team(E().C(+S.id)));
  const n = E().NAV.find(x => x[0] === v), blocked = n && !allowed(u, n);
  if (blocked || other) { fixing = true; const tgt = other ? E().C(+S.id) : null, tn = tgt ? tgt.prenom + ' ' + tgt.nom : (n ? n[1] : v); if (other) { S.view = L === 'M' ? 'collabs' : 'fiche'; S.id = L === 'M' ? null : u.id; } else { S.view = 'accueil'; S.id = null; } E().render(); fixing = false; denied(other ? (L === 'M' ? 'mgr' : 'coll') : 'view', tn); }
}
document.addEventListener('click', e => {
  if (!isColl() && !isMgr()) return; const b = e.target.closest('[data-a="fiche"],[data-a="nav"][data-v="fiche"],[data-a="go"][data-v="fiche"]'); if (!b) return;
  const id = b.getAttribute('data-v') === 'fiche' ? b.getAttribute('data-id') : b.getAttribute('data-v'); if (!id) return; const u = E().S.user, c = E().C(+id);
  const ok = id == u.id || (isMgr() && c && c.id_manager == u.id); if (!ok) { e.preventDefault(); e.stopImmediatePropagation(); denied(isMgr() ? 'mgr' : 'coll', c ? c.prenom + ' ' + c.nom : ''); }
}, true);
window.__EUN_ACL = { denied, DEF, NOGRANT, LT, allowed, grantsOf, deniesOf, defRestricted, ensure: ensureAcl, apply: () => { aclCss = '_'; collab(); } };
const onR = () => { css(); guard(); menu(); collab(); try { flag('eunNosw', !!auth() && !isRHAuth()); } catch (e) {} };
window.addEventListener('eun:render', onR);
setTimeout(() => { try { if (window.__EUN) onR(); } catch (e) {} }, 0);

/* formulaire « Connexion avec email et mot de passe » de l'application */
window.addEventListener('submit', e => {
  const f = e.target; if (!f || f.getAttribute('data-form') !== 'login') return;
  const em = f.querySelector('[name="email"]'), pw = f.querySelector('[name="pw"]'); if (!em || !pw) return;
  const a = find(em.value);
  if (a && pw.value === a.pw) { if (a.id === 'cand') { e.preventDefault(); e.stopImmediatePropagation(); enter(a); return; } setAuth(a.id); pw.value = PASS; return; }
  e.preventDefault(); e.stopImmediatePropagation(); pw.value = '';
  const er = f.querySelector('.err'); if (er) er.textContent = T('Identifiant ou mot de passe incorrect.', 'Incorrect username or password.', 'Benutzername oder Passwort falsch.');
}, true);

/* l'écran d'accueil n'affiche plus le mot de passe commun */
function tidy() {
  if (loggedIn() || inCand()) return;
  try { const src = document.querySelector('.login [data-a="loginAs"][data-v="c.bernard@ent.fr"]'); if (src && !document.querySelector('.login [data-a="loginAs"][data-v="h.laurent@ent.fr"]')) { const h = (E() && E().DB.collabs.find(c => c.id == 1011)) || { prenom: 'Hugo', nom: 'LAURENT', intitule_poste: 'Commercial' }; const k = src.cloneNode(true); k.dataset.v = 'h.laurent@ent.fr'; k.querySelectorAll('.eun-cred').forEach(x => x.remove()); const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (t === 'Camille BERNARD') n.nodeValue = n.nodeValue.replace(t, h.prenom + ' ' + h.nom); else if (t === 'CB') n.nodeValue = n.nodeValue.replace(t, 'HL'); else if (/Contrôleu/.test(t)) n.nodeValue = n.nodeValue.replace(t, (h.intitule_poste || 'Commercial') + ' · service Ventes'); } k.querySelectorAll('img').forEach(i => i.remove()); src.after(k); } } catch (e) {}
  document.querySelectorAll('.login [data-a="loginAs"], .login [data-a="candMode"]').forEach(b => {
    if (b.querySelector('.eun-cred')) return; const a = b.dataset.a === 'candMode' ? ACC.find(x => x.id === 'cand') : find(b.dataset.v); if (!a) return;
    const t = b.querySelector('span:not(.av) small') || b.querySelector('small'); const host = t ? t.parentNode : b;
    const d = document.createElement('small'); d.className = 'eun-cred'; d.innerHTML = `<i>${esc(T('Identifiant', 'Username', 'Benutzer'))}</i> ${esc(a.login)}<br><i>${esc(T('Mot de passe', 'Password', 'Passwort'))}</i> ${esc(a.pw)}`; host.appendChild(d);
  });
  css();
  document.querySelectorAll('form[data-form="login"] label, form[data-form="login"] span, h3').forEach(n => {
    if (n.childNodes) n.childNodes.forEach(t => { if (t.nodeType === 3 && /demo2026/.test(t.textContent)) t.textContent = t.textContent.replace(/\s*\(?\s*(mot de passe|password|passwort)?\s*:?\s*demo2026\s*\)?/i, ''); });
  });
  document.querySelectorAll('form[data-form="login"] [name="email"]').forEach(i => { if (/s\.martin/.test(i.placeholder)) i.placeholder = T('prenom.nom@…', 'first.last@…', 'vorname.nachname@…'); });
  const box = document.querySelector('.login .box > p'); if (box && !box.dataset.lg) { box.dataset.lg = 1; box.textContent = T('Connexion obligatoire : choisissez votre profil puis saisissez l’identifiant et le mot de passe indiqués. Seuls les comptes RH peuvent ensuite passer d’un profil à l’autre.', 'Sign-in required: choose your profile and enter the credentials shown. Only HR accounts can then switch profiles.', 'Anmeldung erforderlich: Profil wählen und Zugangsdaten eingeben. Nur HR-Konten können das Profil wechseln.'); }
  const s = document.querySelector('form[data-form="login"]'); const d = s && s.closest('details'); if (d) { const sm = d.querySelector('summary'); if (sm && !sm.dataset.lg) { sm.dataset.lg = 1; sm.textContent = T('Se connecter avec un identifiant', 'Sign in with a username', 'Mit Benutzername anmelden'); } }
}
window.addEventListener('eun:render', () => setTimeout(tidy, 0));
document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
if (document.readyState !== 'loading') setTimeout(tidy, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(tidy, 0));

function css() {
  if (document.getElementById('eun-lg-css')) return;
  const s = document.createElement('style'); s.id = 'eun-lg-css'; s.textContent = `
html[data-eun-nosw] .pers,html[data-eun-nosw] .rolep{display:none!important}html[data-eun-colr] #gsearch,html[data-eun-colr] .sbox,html[data-eun-colr] #gresults,html[data-eun-mgr] #gsearch,html[data-eun-mgr] .sbox,html[data-eun-mgr] #gresults{display:none!important}
.login .eun-cred{display:block;margin-top:4px;font-size:11.5px;line-height:1.45;color:#1F3A5F;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:#F1F5FB;border-radius:6px;padding:3px 7px;width:max-content;max-width:100%}.login .eun-cred i{font-style:normal;font-family:inherit;color:#52667F;font-size:10.5px;text-transform:uppercase;letter-spacing:.03em;margin-right:3px}
#eun-lg{position:fixed;inset:0;z-index:2147482000;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}
#eun-lg .eun-lg-b{background:#fff;border-radius:16px;width:min(420px,100%);padding:24px;box-shadow:0 24px 60px rgba(15,23,42,.3);color:#102A43}
#eun-lg h2{margin:0 0 4px;font-size:20px}#eun-lg p{margin:0 0 16px;color:#52667F;font-size:14px}
#eun-lg form{display:grid;gap:12px}#eun-lg label{display:grid;gap:5px;font-size:13px;font-weight:600}
#eun-lg input{height:44px;border:1px solid #CBD6E2;border-radius:10px;padding:0 12px;font:inherit;font-size:15px;width:100%;box-sizing:border-box}
#eun-lg input:focus{outline:2px solid #1F63C6;outline-offset:1px}
#eun-lg .eun-lg-pw{position:relative;display:block}#eun-lg .eun-lg-pw input{padding-right:46px}#eun-lg .eun-lg-pw button{position:absolute;right:4px;top:4px;width:36px;height:36px;border:0;background:none;cursor:pointer;font-size:16px;opacity:.6}
#eun-lg .eun-lg-e{color:#B42318;font-size:13px;min-height:16px}
#eun-lg .eun-lg-a{display:flex;gap:8px;justify-content:flex-end}#eun-lg .eun-lg-a button{min-height:42px;padding:0 18px;border-radius:10px;border:1px solid #1F63C6;background:#1F63C6;color:#fff;font:600 14px inherit;font-family:inherit;cursor:pointer}#eun-lg .eun-lg-a button.g{background:#fff;color:#1F63C6;border-color:#CBD6E2}
`; document.head.appendChild(s);
}
})();
