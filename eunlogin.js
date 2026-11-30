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
  if (loggedIn() || (inCand() && b.dataset.a === 'candMode')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (b.dataset.a === 'candMode') return dlg(ACC.find(a => a.id === 'cand'), T('Espace candidat', 'Candidate area', 'Bewerberbereich'));
  const a = find(b.dataset.v), c = a && E().C(a.id);
  dlg(a, c ? c.prenom + ' ' + c.nom + ' · ' + (c.intitule_poste || '') : '');
}, true);

/* formulaire « Connexion avec email et mot de passe » de l'application */
window.addEventListener('submit', e => {
  const f = e.target; if (!f || f.getAttribute('data-form') !== 'login') return;
  const em = f.querySelector('[name="email"]'), pw = f.querySelector('[name="pw"]'); if (!em || !pw) return;
  const a = find(em.value);
  if (a && pw.value === a.pw) { if (a.id === 'cand') { e.preventDefault(); e.stopImmediatePropagation(); enter(a); return; } pw.value = PASS; return; }
  e.preventDefault(); e.stopImmediatePropagation(); pw.value = '';
  const er = f.querySelector('.err'); if (er) er.textContent = T('Identifiant ou mot de passe incorrect.', 'Incorrect username or password.', 'Benutzername oder Passwort falsch.');
}, true);

/* l'écran d'accueil n'affiche plus le mot de passe commun */
function tidy() {
  if (loggedIn()) return;
  document.querySelectorAll('form[data-form="login"] label, form[data-form="login"] span, h3').forEach(n => {
    if (n.childNodes) n.childNodes.forEach(t => { if (t.nodeType === 3 && /demo2026/.test(t.textContent)) t.textContent = t.textContent.replace(/\s*\(?\s*(mot de passe|password|passwort)?\s*:?\s*demo2026\s*\)?/i, ''); });
  });
  document.querySelectorAll('form[data-form="login"] [name="email"]').forEach(i => { if (/s\.martin/.test(i.placeholder)) i.placeholder = T('prenom.nom@…', 'first.last@…', 'vorname.nachname@…'); });
  const box = document.querySelector('.login .box > p'); if (box && !box.dataset.lg) { box.dataset.lg = 1; box.textContent = T('Choisissez votre profil puis saisissez vos identifiants. Vous pourrez ensuite changer de profil depuis le menu en haut de l’écran.', 'Choose your profile, then enter your credentials.', 'Profil wählen und Zugangsdaten eingeben.'); }
  const s = document.querySelector('form[data-form="login"]'); const d = s && s.closest('details'); if (d) { const sm = d.querySelector('summary'); if (sm && !sm.dataset.lg) { sm.dataset.lg = 1; sm.textContent = T('Se connecter avec un identifiant', 'Sign in with a username', 'Mit Benutzername anmelden'); } }
}
window.addEventListener('eun:render', () => setTimeout(tidy, 0));
document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
if (document.readyState !== 'loading') setTimeout(tidy, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(tidy, 0));

function css() {
  if (document.getElementById('eun-lg-css')) return;
  const s = document.createElement('style'); s.id = 'eun-lg-css'; s.textContent = `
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
