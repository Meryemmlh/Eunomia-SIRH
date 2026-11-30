/* =====================================================================
   Eunomia HR · Recrutement : import de CV
   Sur la fiche candidat (RH et managers) : importer, remplacer, prévisualiser
   et supprimer le CV et la lettre de motivation, par bouton ou glisser-déposer.
   Dans les formulaires d'ajout de candidat : champ « Importer le CV ».
   Les fichiers sont rangés dans le même stockage du navigateur que les
   pièces jointes déposées par les candidats (IndexedDB « eunomia_pj »),
   si bien que les boutons « Télécharger » existants les retrouvent.
   ===================================================================== */
(function () {
'use strict';
if (window.__CV_LOADED) return; window.__CV_LOADED = true;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const CD = id => DB().cands.find(c => c.id == id);
const LG = () => (document.documentElement.lang || 'fr').slice(0, 2);
const T = (fr, en, de) => LG() === 'en' ? en : LG() === 'de' ? (de || en) : fr;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const TODAY = () => new Date().toISOString().slice(0, 10);
const MAX = 5 * 1024 * 1024, EXT = /\.(pdf|docx)$/i;
const size = n => !n ? '—' : n < 1024 ? n + ' o' : n < 1048576 ? Math.round(n / 1024) + ' Ko' : (n / 1048576).toFixed(1).replace('.', ',') + ' Mo';
const role = () => { try { return S().user ? S().user.profil_acces : ''; } catch (e) { return ''; } };
const canEdit = () => !S().cmode && (role() === 'RH_ADMIN' || role() === 'MANAGER');
const slug = c => (c.prenom + '_' + c.nom).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_');

/* même base que les pièces jointes natives */
const XF = { p: null,
  db() { if (this.p) return this.p; this.p = new Promise((ok, ko) => { try { const r = indexedDB.open('eunomia_pj', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); } catch (e) { ko(e); } }); return this.p; },
  put(k, b) { return this.db().then(d => new Promise((ok, ko) => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').put(b, k); t.oncomplete = () => ok(true); t.onerror = () => ko(t.error); })); },
  get(k) { return this.db().then(d => new Promise((ok, ko) => { const r = d.transaction('f').objectStore('f').get(k); r.onsuccess = () => ok(r.result || null); r.onerror = () => ko(r.error); })); },
  del(k) { return this.db().then(d => new Promise(ok => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').delete(k); t.oncomplete = () => ok(true); t.onerror = () => ok(false); })); } };
const key = () => 'pj_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
function pjOf(c) {
  if (c.pj) return c.pj; const b = slug(c);
  return { demo: true, cv: c.internalId ? null : { name: 'CV_' + b + '.pdf', size: 85000 + (c.id * 7919 % 120000), at: c.dateCand, demo: true }, lm: c.internalId || !(c.id % 3) ? null : { name: 'Lettre_de_motivation_' + b + '.pdf', size: 38000 + (c.id * 104729 % 60000), at: c.dateCand, demo: true }, lmTxt: c.internalId || c.id % 3 ? '' : (c.message || '') };
}
const err = f => !f ? T('Aucun fichier.', 'No file.') : !EXT.test(f.name) ? T('Formats acceptés : PDF ou Word (.docx).', 'Accepted formats: PDF or Word (.docx).') : f.size > MAX ? T('5 Mo maximum.', '5 MB maximum.') : null;
function log(c, txt) { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: S().user ? S().user.prenom + ' ' + S().user.nom : 'Candidat', a: txt + ' · ' + c.prenom + ' ' + c.nom }); } catch (e) {} }
async function attach(c, f, kind, quiet) {
  const e = err(f); if (e) { toast(e, 'n'); return false; }
  const p = Object.assign({}, pjOf(c)), old = p[kind], m = { name: f.name, size: f.size, type: f.type || '', key: key(), at: TODAY(), by: S().user ? S().user.prenom + ' ' + S().user.nom : '' };
  try { await XF.put(m.key, f); } catch (x) { toast(T('Enregistrement impossible dans ce navigateur.', 'Unable to store the file in this browser.'), 'n'); return false; }
  p[kind] = m; delete p.demo; c.pj = p; if (old && old.key && !old.demo) XF.del(old.key);
  log(c, (kind === 'cv' ? 'CV' : 'Lettre de motivation') + ' importé(e) : ' + f.name); save();
  if (!quiet) toast((kind === 'cv' ? T('CV importé : ', 'CV uploaded: ') : T('Lettre de motivation importée : ', 'Cover letter uploaded: ')) + f.name + ' (' + size(f.size) + ').');
  return true;
}
async function preview(c, kind) {
  const m = pjOf(c)[kind]; if (!m) return;
  if (m.demo || !m.key) return toast(T('Document fictif de démonstration : utilisez « Télécharger ».', 'Demo document: use “Download”.'), 'i');
  let b = null; try { b = await XF.get(m.key); } catch (e) {}
  if (!b) return toast(T('Fichier introuvable dans ce navigateur (les fichiers de la démo restent dans le navigateur où ils ont été déposés).', 'File not found in this browser.'), 'w');
  const url = URL.createObjectURL(b), pdf = /pdf$/i.test(m.name) || /pdf/.test(b.type);
  const w = document.createElement('div'); w.id = 'cv-prev'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', m.name);
  w.innerHTML = `<div class="cv-pb"><header><b>${esc(m.name)}</b><small>${esc(size(m.size))} · ${esc(c.prenom + ' ' + c.nom)}</small><span></span><a class="cv-btn ghost" href="${url}" download="${esc(m.name)}">${T('Télécharger', 'Download')}</a><button type="button" class="cv-x" data-cvx aria-label="${T('Fermer', 'Close')}">×</button></header>${pdf ? `<iframe src="${url}" title="${esc(m.name)}"></iframe>` : `<div class="cv-nop"><p>${T('L’aperçu n’est pas disponible pour les fichiers Word : téléchargez-le pour l’ouvrir.', 'No preview for Word files: download it to open it.')}</p></div>`}</div>`;
  document.body.appendChild(w); w.querySelector('[data-cvx]').focus();
  const close = () => { w.remove(); URL.revokeObjectURL(url); document.removeEventListener('keydown', k); };
  const k = e => { if (e.key === 'Escape') close(); };
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-cvx]')) close(); }); document.addEventListener('keydown', k);
}
async function remove(c, kind) {
  const p = Object.assign({}, pjOf(c)), m = p[kind]; if (!m) return;
  if (m.key && !m.demo) XF.del(m.key); p[kind] = null; delete p.demo; c.pj = p; log(c, (kind === 'cv' ? 'CV' : 'Lettre de motivation') + ' supprimé(e)'); save(); toast(T('Pièce jointe supprimée.', 'Attachment removed.')); E().render();
}

/* ---------- fiche candidat ---------- */
let armed = null;
function onCand() {
  if (S().view !== 'cand' || !canEdit()) return; const c = CD(S().id); if (!c) return;
  const pj = document.querySelector('main .pj'); if (!pj) return;
  const box = pj.closest('section') || pj.parentNode; box.querySelectorAll('.cv-tools').forEach(x => x.remove()); pj.style.display = 'none';
  const p = pjOf(c), row = (kind, lab) => { const m = p[kind], real = m && !m.demo && m.key; return `<div class="cv-r"><span><b>${lab}</b><small>${m ? esc(m.name) + ' · ' + size(m.size) + (real ? ' · ' + T('importé le ', 'uploaded on ') + new Date(m.at + 'T12:00:00').toLocaleDateString('fr-FR') + (m.by ? ' ' + T('par ', 'by ') + esc(m.by) : '') : ' · ' + T('document de démonstration', 'demo document')) : T('Aucun fichier', 'No file')}</small></span>${real && /pdf$/i.test(m.name) ? `<button type="button" class="cv-btn ghost" data-cv="prev" data-k="${kind}">${T('Aperçu', 'Preview')}</button>` : ''}${m ? `<button type="button" class="cv-btn ghost" data-a="pjGet" data-id="${c.id}" data-v="${kind}">${T('Télécharger', 'Download')}</button>` : ''}<label class="cv-btn ${m ? 'ghost' : ''}"><input type="file" accept=".pdf,.docx" data-cvf="${kind}" hidden>${m ? T('Remplacer', 'Replace') : T('Importer', 'Upload')}</label>${m ? `<button type="button" class="cv-btn ghost danger" data-cv="del" data-k="${kind}">${armed === kind ? T('Confirmer', 'Confirm') : T('Supprimer', 'Remove')}</button>` : ''}</div>`; };
  box.insertAdjacentHTML('beforeend', `<div class="cv-tools"><div class="cv-drop" data-cvdrop tabindex="0" role="button" aria-label="${T('Déposer un CV', 'Drop a CV')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg><div><b>${T('Glissez-déposez un CV ici', 'Drag and drop a CV here')}</b><small>${T('ou cliquez pour choisir un fichier · PDF ou Word (.docx), 5 Mo maximum', 'or click to choose a file · PDF or Word (.docx), 5 MB max')}</small></div><input type="file" accept=".pdf,.docx" data-cvf="cv" hidden></div>${row('cv', 'CV')}${row('lm', T('Lettre de motivation', 'Cover letter'))}<p class="cv-note">${T('Démonstration : les fichiers restent dans ce navigateur. En production, ils seraient stockés dans la GED du SIRH, avec une durée de conservation de 2 ans après le dernier contact (recommandation CNIL).', 'Demo: files stay in this browser.')}</p></div>`);
}
document.addEventListener('change', async e => {
  const t = e.target; if (!t.matches || !t.matches('input[data-cvf]')) return;
  const c = CD(S().id), f = t.files && t.files[0]; if (!c || !f) return;
  if (await attach(c, f, t.getAttribute('data-cvf'))) E().render();
});
document.addEventListener('click', e => {
  const d = e.target.closest('[data-cvdrop]'); if (d && !e.target.closest('input')) { d.querySelector('input').click(); return; }
  const b = e.target.closest('[data-cv]'); if (!b) return; const c = CD(S().id); if (!c) return; const k = b.getAttribute('data-k');
  if (b.getAttribute('data-cv') === 'prev') preview(c, k);
  if (b.getAttribute('data-cv') === 'del') { if (armed !== k) { armed = k; onCand(); setTimeout(() => { if (armed === k) { armed = null; onCand(); } }, 4000); return; } armed = null; remove(c, k); }
});
document.addEventListener('keydown', e => { const d = e.target.closest && e.target.closest('[data-cvdrop]'); if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); d.querySelector('input').click(); } });
['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, e => { const d = e.target.closest && e.target.closest('[data-cvdrop]'); if (d) { e.preventDefault(); d.classList.add('on'); } }));
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('[data-cvdrop]'); if (d) d.classList.remove('on'); });
document.addEventListener('drop', async e => { const d = e.target.closest && e.target.closest('[data-cvdrop]'); if (!d) return; e.preventDefault(); d.classList.remove('on'); const f = e.dataTransfer.files && e.dataTransfer.files[0], c = CD(S().id); if (c && f && await attach(c, f, 'cv')) E().render(); });

/* ---------- formulaires d'ajout de candidat (côté RH et manager) ---------- */
let pending = null;
function onForms() {
  if (!canEdit()) return;
  document.querySelectorAll('form').forEach(f => {
    const cv = f.querySelector('input[name="cv"]'); if (!cv || f.querySelector('input[name="cvf"],input[data-cvadd]')) return;
    const lab = cv.closest('label') || cv.parentNode;
    lab.insertAdjacentHTML('beforebegin', `<label class="f wide cv-add"><span>${T('Importer le CV', 'Upload the CV')} · PDF ${T('ou', 'or')} Word (.docx), 5 ${T('Mo', 'MB')} max</span><input type="file" accept=".pdf,.docx" data-cvadd></label>`);
  });
}
document.addEventListener('submit', e => {
  const f = e.target, inp = f && f.querySelector && f.querySelector('input[data-cvadd]'); if (!inp || !inp.files || !inp.files[0]) return;
  const x = err(inp.files[0]); if (x) { e.preventDefault(); e.stopImmediatePropagation(); toast(x, 'n'); return; }
  const em = f.querySelector('[name="email"],[name="em"],input[type="email"]');
  pending = { file: inp.files[0], max: Math.max(0, ...DB().cands.map(c => +c.id || 0)), email: em ? em.value.trim().toLowerCase() : '' };
}, true);
async function flush() {
  if (!pending) return; const p = pending, L = DB().cands.filter(c => +c.id > p.max); if (!L.length) return; pending = null;
  const c = L.find(x => p.email && String(x.email || '').toLowerCase() === p.email) || L[L.length - 1];
  if (await attach(c, p.file, 'cv', true)) { toast(T('Candidat ajouté avec son CV : ', 'Candidate added with CV: ') + p.file.name); E().render(); }
}

window.addEventListener('eun:render', () => { try { css(); onCand(); onForms(); flush(); } catch (e) { console.error('[CV]', e); } });
new MutationObserver(() => { try { onForms(); } catch (e) {} }).observe(document.documentElement, { childList: true, subtree: true });
function css() {
  if (document.getElementById('cv-css')) return; const s = document.createElement('style'); s.id = 'cv-css';
  s.textContent = `.cv-tools{display:flex;flex-direction:column;gap:8px;margin-top:12px}.cv-drop{display:flex;gap:12px;align-items:center;border:2px dashed #9DBCE8;background:#F5F9FF;border-radius:12px;padding:14px 16px;cursor:pointer;color:#1F63C6}.cv-drop.on{background:#E6F0FD;border-color:#1F63C6}.cv-drop>div{display:flex;flex-direction:column}.cv-drop b{color:#102A43;font-size:14px}.cv-drop small{color:#52667F;font-size:12px}.cv-drop:focus-visible{outline:2px solid #1F63C6;outline-offset:2px}
.cv-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 12px;border:1px solid #D8E3F0;border-radius:10px;background:#fff}.cv-r>span{flex:1;display:flex;flex-direction:column;min-width:180px}.cv-r small{color:#52667F;font-size:12px;overflow-wrap:anywhere}
.cv-btn{display:inline-flex;align-items:center;min-height:32px;padding:0 12px;border-radius:8px;border:1px solid #1F63C6;background:#1F63C6;color:#fff;font:600 12.5px system-ui,-apple-system,'Segoe UI',sans-serif;cursor:pointer;text-decoration:none}.cv-btn.ghost{background:#fff;color:#1F63C6;border-color:#D8E3F0}.cv-btn.danger{color:#B42318}.cv-note{font-size:11.5px;color:#52667F;margin:2px 0 0}
#cv-prev{position:fixed;inset:0;z-index:9100;background:rgba(10,24,44,.6);display:flex;align-items:center;justify-content:center;padding:16px}.cv-pb{background:#fff;border-radius:14px;width:min(980px,100%);height:min(92dvh,1100px);display:flex;flex-direction:column;overflow:hidden}.cv-pb header{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #E1EAF6}.cv-pb header small{color:#52667F;font-size:12px}.cv-pb header span{flex:1}.cv-pb iframe{flex:1;border:0;width:100%}.cv-x{border:0;background:#EEF2F6;width:34px;height:34px;border-radius:50%;font-size:21px;cursor:pointer}.cv-nop{flex:1;display:grid;place-items:center;color:#52667F;padding:20px;text-align:center}`;
  document.head.appendChild(s);
}
})();
