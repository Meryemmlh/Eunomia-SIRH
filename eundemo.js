/* Eunomia · Parcours de soutenance (Modules C et D)
   Guide pas à pas, visible en permanence, qui ouvre chaque écran du scénario
   de démonstration avec le bon compte et vérifie automatiquement chaque étape.
   Ajoute aussi : documents types en PDF archivés (attestations, avenant,
   convocation L1332-2), dépôt de fichiers dans la GED, suivi du formulaire
   d'entretien (statut, total des poids en direct), suivi des objectifs depuis la
   fiche, comparaison des 3 derniers entretiens, population par type de contrat. */
(function () {
if (window.__DEMO) return;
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
const addD = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const fr = s => s ? D(s).toLocaleDateString('fr-FR') : '—', frL = s => s ? D(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
const eur = n => (+n || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const SVC = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Comptabilité et finance', VENTES: 'Ventes', LOG: 'Logistique', DG: 'Direction générale' };
const SX = () => window.__SOUT || {};
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_');
const dl = (name, b) => { if (b && window.__EUN_SAVE) window.__EUN_SAVE(name, b); };
const civ = c => /^(F|Femme)/i.test(c.genre || c.sexe || '') ? 'Madame' : /^(H|M|Homme)/i.test(c.genre || c.sexe || '') ? 'Monsieur' : 'Madame, Monsieur';

/* comptes utilisés pendant la démonstration */
const ACC = { rh: 1007, mi: 1003, mv: 1004, col: 1011 };
const WHO = { rh: ['RH_ADMIN', 'Sophie MARTIN', '#1F63C6'], mi: ['MANAGER IT', 'Marc DUBOIS', '#7C3AED'], mv: ['MANAGER VENTES', 'Paul LEROY', '#7C3AED'], col: ['COLLABORATEUR', 'Hugo LAURENT', '#0E7C86'] };
const CAMP = 'Entretien annuel 2027';

/* état du guide (persistant pendant la session) */
const st = (() => { try { return Object.assign({ open: window.innerWidth > 1100, mod: 'C' }, JSON.parse(sessionStorage.getItem('eun_demo') || '{}')); } catch (e) { return { open: true, mod: 'C' }; } })();
const keep = () => { try { sessionStorage.setItem('eun_demo', JSON.stringify(st)); } catch (e) {} };
const flags = () => { const d = DB(); d.demo = d.demo || {}; return d.demo; };

function asUser(uid) {
  const c = C(uid); if (!c) return toast('Compte de démonstration introuvable.', 'n');
  try { sessionStorage.setItem('eun_auth', String(uid)); sessionStorage.setItem('pf_uid', String(uid)); } catch (e) {}
  const s = S(); if (s.uid !== uid) { s.uid = uid; s.user = c; s.f = {}; s.modal = null; s.cmode = false; window.__SX_F = 'r'; }
  document.querySelectorAll('#eun-403, #sx-dlg, #dm-dlg').forEach(x => x.remove());
}
const go = (v, id) => { try { E().go(v, id); } catch (e) { S().view = v; S().id = id; E().render(); } };
const later = (f, t = 260) => setTimeout(() => { try { f(); } catch (e) { console.error('[DEMO]', e); } }, t);
function spot(sel, msg) {
  later(() => {
    const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('dm-spot'); setTimeout(() => el.classList.remove('dm-spot'), 4200);
    if (msg) toast(msg);
  }, 420);
}
const camp27 = () => (DB().camp || []).filter(c => c.nom === CAMP).pop();
const ent27 = () => { const k = camp27(); return k && (DB().ent || []).find(e => e.campId == k.id && e.collabId == ACC.col); };
const firstRed = () => { const A = (SX().alerts ? SX().alerts() : []).filter(a => a.lvl === 'r' && a.type === 'Fin de contrat').sort((a, b) => (b.c.type_contrat === 'CDD') - (a.c.type_contrat === 'CDD')); return A[0] ? A[0].c : C(ACC.col); };

/* ===================== Étapes des deux scénarios ===================== */
const STEPS = {
  C: {
    t: 'Module C · Entretiens et performance',
    q: 'Un MANAGER doit pouvoir compléter un entretien complet sans quitter l’interface. L’export PDF doit avoir la forme d’un document officiel signable.',
    s: [
      { who: 'rh', h: 'Le RH_ADMIN lance la campagne « Entretien annuel 2027 » pour le service VENTES',
        d: 'Le formulaire de campagne s’ouvre pré-rempli : nom, type « annuel d’évaluation », dates, population cochée sur le service Ventes. Il suffit de cliquer « Créer la campagne » : un entretien est généré par collaborateur, avec son manager comme évaluateur.',
        done: () => !!camp27(), ok: () => { const k = camp27(); return k ? (DB().ent || []).filter(e => e.campId == k.id).length + ' entretiens générés' : ''; },
        run: () => { asUser(ACC.rh); if (camp27()) { S().f.pt = 'camp'; S().f.kvcamp = camp27().id; go('perf'); spot('main .kv-tb', 'La campagne existe déjà : voici son suivi (taux de signature, retardataires, relance).'); return; }
          go('perf'); later(() => { S().modal = { t: 'kvcamp' }; E().render(); let n = 0; const fill = () => {
            const m = document.querySelector('.modal, [role=dialog]'); const nom = m && m.querySelector('[name=nom]'); if (!nom) { if (n++ < 12) setTimeout(fill, 200); return; }
            if (nom.value !== CAMP) { const set = (k, v) => { const x = m.querySelector(`[name="${k}"]`); if (x) x.value = v; };
              set('nom', CAMP); set('ty', 'annuel'); set('db', TODAY()); set('cl', addD(TODAY(), 75)); m.querySelectorAll('input[data-grp="cp"]').forEach(x => { x.checked = x.dataset.sv === 'VENTES'; }); markEpp();
              if (n === 0) spot([...m.querySelectorAll('button[type=submit]')].pop(), 'Formulaire pré-rempli : population = service Ventes. Cliquez « Créer la campagne ».'); }
            if (n++ < 6) setTimeout(fill, 300); }; setTimeout(fill, 150); }, 120); },
        more: [['Voir le suivi de campagne (taux, retardataires, relance)', () => { asUser(ACC.rh); S().f.pt = 'camp'; if (camp27()) S().f.kvcamp = camp27().id; go('perf'); spot('main .kv-tb'); }]] },
      { who: 'mv', h: 'Le MANAGER remplit l’entretien ; la somme des poids des objectifs est contrôlée',
        d: 'Paul LEROY ouvre l’entretien de Hugo LAURENT. Le total des poids s’affiche en direct (rouge tant qu’il ne fait pas 100 %). Montrez le blocage à 110 %, corrigez à 100 %, cliquez « Soumettre au collaborateur » puis « Finalisé par le manager ».',
        done: () => { const e = ent27(); return !!e && (e.statut === 'Signé' || (e.statut === 'Soumis' && e.fin)); }, ok: () => { const e = ent27(); return e ? 'statut : ' + e.statut + (e.fin ? ' · finalisé' : '') : ''; },
        need: () => camp27() ? '' : 'Faites d’abord l’étape 1.',
        run: () => { const e = ent27(); if (!e) return toast('Créez d’abord la campagne (étape 1).', 'w'); asUser(ACC.mv); go('ent', e.id); spot('#dm-sum', 'Le total des poids est contrôlé en direct.'); },
        more: [['Remplir un exemple (poids à 110 % pour montrer le contrôle)', () => fillEnt(110)], ['Corriger les poids à 100 %', () => fillEnt(100)]] },
      { who: 'col', h: 'Le COLLABORATEUR commente et valide ; le formulaire passe en « Signé » et devient non modifiable',
        d: 'Hugo LAURENT voit la notification dès sa connexion. Il ajoute ses commentaires (bilan, souhaits d’évolution) sans pouvoir toucher aux évaluations du manager, puis clique « Vu et pris connaissance ». Avec le « Finalisé » du manager, le formulaire passe en Signé, verrouillé, exportable en PDF signable.',
        done: () => { const e = ent27(); return !!e && e.statut === 'Signé'; }, ok: () => 'formulaire signé et verrouillé',
        need: () => { const e = ent27(); return !e ? 'Faites d’abord les étapes 1 et 2.' : e.statut === 'Brouillon' || e.statut === 'En cours' ? 'Le manager doit d’abord soumettre (étape 2).' : ''; },
        run: () => { const e = ent27(); if (!e) return toast('Faites d’abord les étapes 1 et 2.', 'w'); asUser(ACC.col); go('accueil'); spot('#sx-alerts', 'Notification reçue dans l’interface : cliquez « Ouvrir mon entretien ».'); },
        more: [['Ouvrir directement l’entretien', () => { const e = ent27(); if (!e) return; asUser(ACC.col); go('ent', e.id); spot('[name=bc]'); }], ['Ajouter un commentaire d’exemple', () => fillCol()], ['Revenir manager pour « Finalisé »', () => { const e = ent27(); if (!e) return; asUser(ACC.mv); go('ent', e.id); spot([...document.querySelectorAll('main button')].find(b => /Finalis/.test(b.textContent))); }], ['Télécharger le PDF du formulaire', () => { const e = ent27(); if (e && SX().entPdf) SX().entPdf(e.id); }]] },
      { who: 'rh', h: 'Le RH_ADMIN affiche la matrice 9-box ; un COLLABORATEUR n’y a pas accès',
        d: 'Axe horizontal : performance (note globale du dernier entretien signé). Axe vertical : potentiel de 1 à 3, défini par la RH sous la matrice. Prénoms dans chaque case, filtre par service. Puis le bouton de contrôle montre le refus d’accès côté collaborateur.',
        done: () => !!flags().c4, ok: () => 'accès refusé au collaborateur vérifié',
        run: () => { asUser(ACC.rh); S().f.pt = 'box'; S().f.bs = 'VENTES'; go('perf'); if (DB().pot && !DB().pot[ACC.col]) { DB().pot[ACC.col] = 2; save(); E().render(); } spot('main .box9', 'Matrice 9-box filtrée sur le service Ventes.'); },
        more: [['Tester : un collaborateur tente d’ouvrir la 9-box', () => { asUser(ACC.col); S().f.pt = 'box'; go('perf'); flags().c4 = 1; save(); later(() => { const A = window.__EUN_ACL; if (A && A.denied) A.denied('view', 'Matrice 9-box', 'La matrice 9-box est confidentielle (RH et management) : elle n’est pas accessible aux collaborateurs. L’onglet n’apparaît pas dans votre espace.'); paint(); }, 350); }]] }
    ],
    extra: [
      ['Tableau de bord de suivi : % complétés, retardataires', () => { asUser(ACC.rh); S().f.pt = 'dash'; go('perf'); }],
      ['Relance visuelle dans l’interface du manager', () => { asUser(ACC.mv); go('accueil'); }],
      ['Suivi des objectifs en cours d’année (statut, commentaire, historique)', () => { asUser(ACC.mv); S().f.pt = 'obj'; go('perf'); }],
      ['Depuis la fiche : objectifs du dernier entretien et 3 derniers entretiens', () => { asUser(ACC.mv); go('fiche', ACC.col); later(() => { S().tab = 'ent'; E().render(); spot('#dm-fobj'); }, 200); }],
      ['Campagne « parcours professionnel » : collaborateurs dont l’entretien est dû', () => { asUser(ACC.rh); go('perf'); later(() => { S().modal = { t: 'kvcamp' }; E().render(); later(() => { const t = document.querySelector('.modal [name=ty]'); if (t) { t.value = 'professionnel'; t.dispatchEvent(new Event('change', { bubbles: true })); } markEpp(); spot('.dm-ctb'); }, 220); }, 120); }]
    ]
  },
  D: {
    t: 'Module D · Administration du personnel',
    q: 'Les alertes doivent être visibles dès la connexion avec un code couleur clair. L’organigramme doit rester lisible pour une entreprise de 100 personnes.',
    s: [
      { who: 'rh', h: 'Le RH_ADMIN se connecte : les alertes rouges (fin de CDD sous 15 jours) apparaissent immédiatement',
        d: 'Le bandeau « Alertes et échéances » est affiché en haut de l’accueil, filtré sur l’urgent. Code couleur : rouge moins de 15 jours, orange moins de 30, vert moins de 60. Chaque ligne ouvre le dossier ; le centre d’alertes filtre par type et par urgence.',
        done: () => !!flags().d1, ok: () => { const n = (SX().alerts ? SX().alerts() : []).filter(a => a.lvl === 'r').length; return n + ' alerte(s) rouge(s) affichée(s)'; },
        run: () => { asUser(ACC.rh); window.__SX_F = 'r'; go('accueil'); flags().d1 = 1; save(); spot('#sx-alerts', 'Alertes rouges visibles dès la connexion.'); },
        more: [['Ouvrir le centre d’alertes (filtres type et urgence)', () => { asUser(ACC.rh); go('alertes'); }]] },
      { who: 'rh', h: 'Il génère une attestation d’emploi en PDF, qui est archivée dans le dossier',
        d: 'Onglet Documents du dossier : « Attestation d’emploi (PDF) ». Le PDF est pré-rempli avec les données du CSV et téléchargé ; une ligne apparaît aussitôt dans la liste du dossier (catégorie, nom, date), retéléchargeable.',
        done: () => (DB().docs || []).some(d => d.gen && d.gen.k === 'emploi'), ok: () => 'attestation archivée dans le dossier',
        run: () => { const c = firstRed(); asUser(ACC.rh); go('fiche', c.id); later(() => { S().tab = 'docs'; E().render(); spot('[data-dm="gen"][data-id="emploi"]', 'Cliquez « Attestation d’emploi (PDF) ».'); }, 150); },
        more: [['Autres documents types : salaire, avenant, convocation L1332-2', () => { const c = firstRed(); asUser(ACC.rh); go('fiche', c.id); later(() => { S().tab = 'docs'; E().render(); spot('#dm-docs'); }, 150); }]] },
      { who: 'rh', h: 'L’organigramme est affiché puis filtré sur le service IT ; un clic ouvre une fiche',
        d: 'Hiérarchie construite à partir de id_manager. Le filtre « Informatique » affiche l’arbre du service ; chaque nœud montre prénom, nom, poste et service. Un clic sur un nœud ouvre la fiche du collaborateur.',
        done: () => !!flags().d3, ok: () => 'fiche ouverte depuis l’organigramme',
        run: () => { asUser(ACC.rh); go('orga'); later(() => { const sel = document.querySelector('[data-sxf="osvc"]'); if (sel) { sel.value = 'IT'; sel.dispatchEvent(new Event('change', { bubbles: true })); } spot('#sx-org', 'Organigramme filtré sur l’IT : cliquez sur un nœud.'); }, 250); } },
      { who: 'mi', h: 'Un MANAGER ne voit que les alertes de son équipe',
        d: 'Marc DUBOIS (manager IT) se connecte : le bandeau ne contient que les échéances de ses collaborateurs directs. Le guide affiche la comparaison avec la vue RH.',
        done: () => !!flags().d4, ok: () => cmpTxt(),
        run: () => { asUser(ACC.mi); window.__SX_F = 'all'; go('accueil'); flags().d4 = 1; save(); spot('#sx-alerts', cmpTxt()); } }
    ],
    extra: [
      ['Dossier salarié et GED : dépôt d’un fichier avec type et date', () => { asUser(ACC.rh); go('fiche', ACC.col); later(() => { S().tab = 'docs'; E().render(); spot('[data-a="modal"][data-v="adddoc"]'); }, 150); }],
      ['Le collaborateur consulte ses propres documents', () => { asUser(ACC.col); go('fiche', ACC.col); later(() => { S().tab = 'docs'; E().render(); }, 150); }],
      ['Tableau de bord effectifs et export PDF', () => { asUser(ACC.rh); go('stats'); spot('#sx-stpdf'); }],
      ['Visites médicales : à planifier sous 90 jours, export SPST', () => { asUser(ACC.rh); go('collabs'); later(() => { const b = document.querySelector('[data-gp="tab"][data-id="vm"]'); if (b) b.click(); }, 300); }]
    ]
  }
};
function cmpTxt() {
  try { const all = DB().collabs.filter(c => c.statut !== 'Sorti'), team = all.filter(c => c.id_manager == ACC.mi).length; return 'Vue manager : ' + team + ' collaborateurs dans l’équipe de Marc DUBOIS, contre ' + all.length + ' pour la RH'; } catch (e) { return ''; }
}

/* pré-remplissage (gain de temps pendant la soutenance) */
function fillEnt(total) {
  const e = ent27(); if (!e) return toast('Créez d’abord la campagne (étape 1).', 'w');
  if (!(S().view === 'ent' && S().id == e.id && me().id === ACC.mv)) { asUser(ACC.mv); go('ent', e.id); }
  const w3 = total === 110 ? 30 : 20; let n = 0; const run = () => {
    const f = document.querySelector('main form[data-form="ent"]'); if (!f) { if (n++ < 12) setTimeout(run, 200); return; }
    const o2 = f.querySelector('[name=op2]'); if (o2 && o2.value === String(w3) && f.querySelector('[name=ol0]').value) { if (n++ < 6) setTimeout(run, 300); return; } const set = (n, v) => { const x = f.querySelector(`[name="${n}"]`); if (x && !x.disabled) { x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); } };
    set('bm', 'Très bonne année commerciale : portefeuille développé, objectifs de chiffre d’affaires dépassés au second semestre, implication appréciée par l’équipe.');
    f.querySelectorAll('select[name^="cn"]').forEach((s, i) => { s.value = String([4, 3, 4, 5, 3][i % 5]); });
    f.querySelectorAll('input[name^="cc"]').forEach(x => { if (!x.value) x.value = 'Acquis, à consolider sur les grands comptes.'; });
    const O = [['Atteindre 1,2 M€ de chiffre d’affaires', 'CA facturé', 50], ['Ouvrir 5 nouveaux comptes stratégiques', 'Nombre de comptes signés', 30], ['Accompagner la montée en compétence d’un junior', 'Plan de tutorat réalisé', total === 110 ? 30 : 20]];
    O.forEach(([l, i, w], k) => { set('ol' + k, l); set('oi' + k, i); set('oe' + k, addD(TODAY(), 365)); set('op' + k, w); }); set('ol3', ''); set('oi3', ''); set('op3', '');
    const g = f.querySelector('[name=gl]'); if (g) { g.value = [...g.options].map(o => o.value).find(v => /Atteint|Dépasse/.test(v)) || g.options[3].value; }
    sumLive(); if (n === 0) spot('#dm-sum', total === 110 ? 'Total 110 % : cliquez « Soumettre » pour montrer le refus.' : 'Total 100 % : vous pouvez soumettre puis finaliser.');
    if (n++ < 6) setTimeout(run, 300);
  }; setTimeout(run, 300);
}
function fillCol() {
  const e = ent27(); if (!e) return; if (!(S().view === 'ent' && me().id === ACC.col)) { asUser(ACC.col); go('ent', e.id); }
  let n = 0; const run = () => { const f = document.querySelector('main form[data-form="ent"]'); if (!f) { if (n++ < 12) setTimeout(run, 200); return; } const set = (k, v) => { const x = f.querySelector(`[name="${k}"]`); if (x && !x.disabled && !x.value) x.value = v; };
    set('bc', 'Merci pour cet échange. Je partage le bilan ; j’aurais besoin d’un appui sur la négociation grands comptes.'); set('so', 'Mobilité : responsable de secteur d’ici deux ans. Formation souhaitée : négociation commerciale avancée.');
    if (n === 0) spot([...document.querySelectorAll('main button')].find(b => /Vu et pris/.test(b.textContent)), 'Cliquez « Vu et pris connaissance ».'); if (n++ < 6) setTimeout(run, 300); }; setTimeout(run, 300);
}

/* ===================== Panneau du guide ===================== */
function paint() {
  try {
    css(); if (!E() || !S()) return; const inApp = !!(S().user && !S().cmode);
    let fab = document.getElementById('dm-fab');
    if (!fab) { document.body.insertAdjacentHTML('beforeend', '<button type="button" id="dm-fab" data-dm="toggle" aria-controls="dm-pane">🎓 Démo soutenance</button>'); fab = document.getElementById('dm-fab'); }
    fab.setAttribute('aria-expanded', String(!!st.open)); fab.style.display = S().cmode ? 'none' : '';
    let p = document.getElementById('dm-pane'); if (!st.open || S().cmode) { if (p) p.remove(); document.body.classList.remove('dm-on'); return; }
    document.body.classList.add('dm-on');
    if (!p) { document.body.insertAdjacentHTML('beforeend', '<aside id="dm-pane" aria-label="Guide de démonstration"></aside>'); p = document.getElementById('dm-pane'); }
    const M = STEPS[st.mod], u = me(), sc = p.scrollTop;
    const nDone = M.s.filter(x => { try { return x.done(); } catch (e) { return false; } }).length;
    p.innerHTML = `<header><div><b>Scénarios de démonstration</b><small>${inApp ? 'Connecté : ' + esc(nm(u)) + ' · ' + esc(u.profil_acces) : 'Lancez une étape : le guide se connecte avec le bon compte.'}</small></div><button type="button" data-dm="toggle" aria-label="Réduire le guide">×</button></header>
    <div class="dm-tabs" role="tablist">${['C', 'D'].map(k => { const m = STEPS[k], n = m.s.filter(x => { try { return x.done(); } catch (e) { return false; } }).length; return `<button type="button" role="tab" aria-selected="${st.mod === k}" class="${st.mod === k ? 'on' : ''}" data-dm="mod" data-id="${k}">Module ${k}<span>${n}/${m.s.length}</span></button>`; }).join('')}</div>
    <div class="dm-body"><h3>${esc(M.t)}</h3><div class="dm-prog"><i style="width:${Math.round(nDone / M.s.length * 100)}%"></i></div>
    <ol class="dm-steps">${M.s.map((x, i) => { let ok = false, need = ''; try { ok = x.done(); need = !ok && x.need ? x.need() : ''; } catch (e) {} const w = WHO[x.who];
      return `<li class="${ok ? 'ok' : ''}"><div class="dm-n">${ok ? '✓' : i + 1}</div><div class="dm-c"><span class="dm-who" style="--w:${w[2]}">${esc(w[0])} · ${esc(w[1])}</span><b>${esc(x.h)}</b><p>${esc(x.d)}</p>${ok ? `<em class="dm-okt">Validé : ${esc(x.ok ? x.ok() : '')}</em>` : need ? `<em class="dm-need">${esc(need)}</em>` : ''}<div class="dm-a"><button type="button" class="dm-go" data-dm="run" data-id="${st.mod}:${i}">▶ ${ok ? 'Rejouer' : 'Lancer'} l’étape ${i + 1}</button>${(x.more || []).map((m, j) => `<button type="button" class="dm-mo" data-dm="more" data-id="${st.mod}:${i}:${j}">${esc(m[0])}</button>`).join('')}</div></div></li>`; }).join('')}</ol>
    <div class="dm-q"><b>Critère de qualité attendu</b><p>${esc(M.q)}</p></div>
    <details class="dm-x"><summary>Autres attendus du cahier des charges (${M.extra.length})</summary>${M.extra.map((m, j) => `<button type="button" data-dm="extra" data-id="${st.mod}:${j}">${esc(m[0])} →</button>`).join('')}</details>
    <div class="dm-ft"><span>Comptes : RH s.martin@ent.fr · Manager p.leroy@ent.fr / m.dubois@ent.fr · Collaborateur h.laurent@ent.fr</span><button type="button" data-dm="reset" data-id="${st.mod}">Réinitialiser le scénario ${st.mod}</button></div></div>`;
    p.scrollTop = sc;
  } catch (e) { console.error('[DEMO]', e); }
}
function resetMod(k) {
  const d = DB(), f = flags();
  if (k === 'C') { const ids = (d.camp || []).filter(c => c.nom === CAMP).map(c => c.id); d.ent = (d.ent || []).filter(e => !ids.includes(e.campId)); d.camp = (d.camp || []).filter(c => !ids.includes(c.id)); delete f.c4; }
  else { d.docs = (d.docs || []).filter(x => !(x.gen && x.demo)); ['d1', 'd3', 'd4'].forEach(x => delete f[x]); }
  audit('Scénario de démonstration ' + k + ' réinitialisé'); save(); asUser(ACC.rh); go('accueil'); toast('Scénario ' + k + ' réinitialisé : vous pouvez le rejouer depuis l’étape 1.');
}

/* ===================== Documents types en PDF (Module D, 9.3) ===================== */
const DOCS = {
  emploi: { l: 'Attestation d’emploi', cat: 'Attestation' },
  salaire: { l: 'Attestation de salaire', cat: 'Attestation' },
  avenant: { l: 'Avenant au contrat', cat: 'Avenant', f: [['poste', 'Nouvel intitulé de poste', c => c.intitule_poste || ''], ['svc', 'Service', c => c.code_service || ''], ['sal', 'Nouveau salaire brut mensuel (€)', c => Math.round((+c.salaire_brut_mensuel || 0) * 1.04)], ['eff', 'Date d’effet', () => addD(TODAY(), 30), 'date']] },
  sanction: { l: 'Convocation à entretien préalable à sanction (L1332-2)', cat: 'Courrier', f: [['dte', 'Date de l’entretien', () => addD(TODAY(), 8), 'date'], ['h', 'Heure', () => '10:00', 'time'], ['lieu', 'Lieu', () => 'Siège Eunomia SAS, 12 rue des Lilas, 75011 Paris, bureau de la DRH'], ['obj', 'Objet (facultatif)', () => '']] }
};
const SIGNER = () => { const r = DB().collabs.find(c => c.profil_acces === 'RH_ADMIN' && /DRH|Directeur|Directrice/i.test(c.intitule_poste || '')) || C(1002) || me(); return r; };
function docPdf(k, c, p) {
  const X = SX(); if (!X.pdfDoc) return null; const s = SIGNER(), sg = nm(s) + ', ' + (s.intitule_poste || 'Direction des ressources humaines');
  const id = [['Nom et prénom', c.nom + ' ' + c.prenom], ['Matricule', c.matricule || String(c.id)], ['Date de naissance', fr(c.date_naissance)], ['Poste occupé', c.intitule_poste || ''], ['Service', (SVC[c.code_service] || c.code_service) + ' (' + c.code_service + ')'], ['Classification', c.niveau_classification || ''], ['Type de contrat', c.type_contrat + (c.date_fin_contrat ? ' jusqu’au ' + fr(c.date_fin_contrat) : '')], ['Date d’embauche', fr(c.date_embauche)], ['Temps de travail', Math.round((+c.taux_temps_travail || 1) * 100) + ' %']];
  const T = { head: ['Rubrique', 'Information'], w: [170, 345], rows: id };
  const foot = 'Document généré par Eunomia SIRH à partir du dossier salarié · archivé automatiquement dans le dossier · données fictives, document pédagogique.';
  const brut = +c.salaire_brut_mensuel || 0, tx = +c.taux_temps_travail || 1;
  if (k === 'emploi') return X.pdfDoc({ title: 'Attestation d’emploi', sub: 'Délivrée à ' + nm(c) + ' · ' + (c.intitule_poste || ''), foot, sections: [
    { text: `Je soussigné(e), ${sg} de la société Eunomia SAS, atteste que ${civ(c)} ${c.prenom} ${c.nom}, né(e) le ${frL(c.date_naissance)}, est employé(e) au sein de notre société depuis le ${frL(c.date_embauche)}, en qualité de ${c.intitule_poste || '…'} (${c.niveau_classification || ''}), au sein du service ${SVC[c.code_service] || c.code_service}, dans le cadre d’un contrat ${c.type_contrat}${c.date_fin_contrat ? ' prenant fin le ' + frL(c.date_fin_contrat) : ' à durée indéterminée'}, à ${Math.round(tx * 100)} % du temps de travail.\n\nCette attestation est délivrée à l’intéressé(e) pour servir et valoir ce que de droit.` },
    { h: 'Données du dossier salarié', table: T }, { text: 'Fait à Paris, le ' + frL(TODAY()) + '.' }, { sign: [{ l: 'Pour Eunomia SAS', who: nm(s), role: s.intitule_poste || 'DRH', at: new Date().toISOString() }] }] });
  if (k === 'salaire') return X.pdfDoc({ title: 'Attestation de salaire', sub: 'Délivrée à ' + nm(c) + ' · salaire_brut_mensuel du dossier', foot, sections: [
    { text: `Je soussigné(e), ${sg} de la société Eunomia SAS, atteste que ${civ(c)} ${c.prenom} ${c.nom}, employé(e) depuis le ${frL(c.date_embauche)} en qualité de ${c.intitule_poste || '…'}, perçoit une rémunération brute mensuelle de ${eur(brut)} sur la base d’un temps plein, soit ${eur(brut * tx)} brut par mois pour son temps de travail actuel (${Math.round(tx * 100)} %).` },
    { h: 'Rémunération', kpis: [{ v: eur(brut), l: 'Salaire brut mensuel (temps plein)' }, { v: eur(brut * tx), l: 'Brut mensuel au temps de travail' }, { v: eur(brut * tx * 12), l: 'Brut annuel de base (12 mois)' }] },
    { h: 'Données du dossier salarié', table: T }, { text: 'Fait à Paris, le ' + frL(TODAY()) + ', pour servir et valoir ce que de droit.' }, { sign: [{ l: 'Pour Eunomia SAS', who: nm(s), role: s.intitule_poste || 'DRH', at: new Date().toISOString() }] }] });
  if (k === 'avenant') return X.pdfDoc({ title: 'Avenant au contrat de travail', sub: nm(c) + ' · effet au ' + frL(p.eff), foot, sections: [
    { text: `Entre les soussignés :\nla société Eunomia SAS, 12 rue des Lilas, 75011 Paris, représentée par ${sg}, ci-après « l’employeur »,\net ${civ(c)} ${c.prenom} ${c.nom}, demeurant à l’adresse figurant au dossier, ci-après « le salarié »,\nil est convenu ce qui suit, en complément du contrat de travail ${c.type_contrat} conclu le ${frL(c.date_embauche)}.` },
    { h: 'Article 1 · Fonctions', text: `À compter du ${frL(p.eff)}, le salarié exercera les fonctions de ${p.poste}, au sein du service ${SVC[p.svc] || p.svc}. Fonctions précédentes : ${c.intitule_poste || '…'}, service ${SVC[c.code_service] || c.code_service}.` },
    { h: 'Article 2 · Rémunération', text: `La rémunération brute mensuelle est portée de ${eur(brut)} à ${eur(p.sal)} pour un temps plein, à compter de la même date.` },
    { h: 'Article 3 · Autres clauses', text: 'Toutes les autres clauses du contrat de travail demeurent inchangées. Le présent avenant est établi en deux exemplaires originaux, dont un remis au salarié.' },
    { text: 'Fait à Paris, le ' + frL(TODAY()) + '. Signature précédée de la mention « lu et approuvé ».' }, { sign: [{ l: 'Pour l’employeur', who: nm(s), role: 'DRH', at: new Date().toISOString(), how: 'Lu et approuvé, signé électroniquement' }, p.sigC ? { l: 'Le salarié', who: nm(c), at: p.sigC, how: 'Lu et approuvé, signé électroniquement' } : { l: 'Le salarié : ' + nm(c), wait: 'Signature du salarié précédée de « lu et approuvé »' }] }] });
  if (k === 'sanction') return X.pdfDoc({ title: 'Convocation à un entretien préalable', sub: 'Éventuelle sanction disciplinaire · article L1332-2 du Code du travail · ' + nm(c), foot, sections: [
    { text: `Lettre recommandée avec accusé de réception ou remise en main propre contre décharge.\n\n${civ(c)} ${c.prenom} ${c.nom}\n${c.intitule_poste || ''} · service ${SVC[c.code_service] || c.code_service}\n\nObjet : convocation à un entretien préalable à une éventuelle sanction disciplinaire${p.obj ? ' (' + p.obj + ')' : ''}.\n\n${civ(c)},\n\nNous envisageons de prendre à votre égard une sanction disciplinaire. Conformément à l’article L1332-2 du Code du travail, nous vous convoquons à un entretien préalable qui se tiendra le ${frL(p.dte)} à ${p.h}, ${p.lieu}.\n\nAu cours de cet entretien, nous vous indiquerons le motif de la sanction envisagée et recueillerons vos explications. Vous pouvez vous faire assister par une personne de votre choix appartenant au personnel de l’entreprise.\n\nLa sanction éventuelle ne pourra intervenir moins de deux jours ouvrables ni plus d’un mois après le jour fixé pour l’entretien ; elle vous sera notifiée par écrit et motivée.\n\nNous vous prions d’agréer, ${civ(c)}, l’expression de nos salutations distinguées.` },
    { text: 'Fait à Paris, le ' + frL(TODAY()) + '.' }, { sign: [{ l: 'Pour Eunomia SAS', who: nm(s), role: 'DRH', at: new Date().toISOString() }, { l: 'Reçu en main propre (salarié)', wait: 'Date de remise et signature du salarié' }] }] });
  return null;
}
function genDoc(k, cid, p, redl) {
  const c = C(cid), def = DOCS[k]; if (!c || !def) return;
  const b = docPdf(k, c, p || {}); if (!b) return toast('Moteur PDF indisponible.', 'n');
  const name = slug(def.l.replace(/\s*\(.*\)/, '')) + '_' + slug(c.nom + '_' + c.prenom) + '_' + TODAY() + '.pdf';
  dl(name, b);
  if (redl) return;
  DB().docs = DB().docs || []; DB().docs.push({ collabId: c.id, cat: def.cat, nom: def.l.replace(/\s*\(.*\)/, '') + ' · ' + fr(TODAY()) + ' (PDF)', date: TODAY(), by: nm(me()), gen: { k, p: p || {} }, demo: 1 });
  audit('Document généré et archivé : ' + def.l + ' · ' + nm(c)); save(); E().render();
  toast(def.l + ' générée en PDF et archivée dans le dossier de ' + nm(c) + '.');
  later(() => spot('#dm-docs-list tr.dm-new, main table tr.dm-new'), 200);
}
function docDlg(k, cid) {
  const def = DOCS[k], c = C(cid); if (!def.f) return genDoc(k, cid);
  document.querySelectorAll('#dm-dlg').forEach(x => x.remove());
  document.body.insertAdjacentHTML('beforeend', `<div id="dm-dlg" role="dialog" aria-modal="true" aria-labelledby="dm-dlg-t"><form class="dm-dlg-b" data-dmform="${k}" data-id="${cid}"><h2 id="dm-dlg-t">${esc(def.l)}</h2><p>Modèle pré-rempli avec le dossier de ${esc(nm(c))} (${esc(c.intitule_poste || '')}, ${esc(c.code_service)}). Vérifiez puis générez.</p>${def.f.map(([n, l, v, t]) => `<label><span>${esc(l)}</span><input name="${n}" type="${t || 'text'}" value="${esc(v(c))}"></label>`).join('')}<div class="dm-dlg-a"><button type="button" class="btn ghost" data-dm="dlgx">Annuler</button><button type="submit" class="btn">Générer le PDF et archiver</button></div></form></div>`);
  setTimeout(() => { const i = document.querySelector('#dm-dlg input'); if (i) i.focus(); }, 30);
}
function docsTab(main) {
  if (S().view !== 'fiche' || S().tab !== 'docs') return; const c = C(S().id); if (!c) return;
  const can = isRH() || (isMgr() && c.id_manager == me().id);
  main.querySelectorAll('[data-a="gen"]').forEach(b => b.remove());
  if (isRH() && !main.querySelector('#dm-docs')) {
    const host = main.querySelector('[data-a="modal"][data-v="adddoc"]'), acts = host ? host.closest('.acts') : null;
    const html = `<div id="dm-docs" class="dm-docs"><div><b>Documents types pré-remplis</b><small>Générés en PDF à partir des données du dossier (CSV) et archivés automatiquement ci-dessous.</small></div><div class="dm-docs-b">${Object.entries(DOCS).map(([k, d]) => `<button type="button" class="btn sm${k === 'emploi' ? '' : ' ghost'}" data-dm="gen" data-id="${k}" data-c="${c.id}">⬇ ${esc(d.l)} (PDF)</button>`).join('')}</div></div>`;
    if (acts) acts.insertAdjacentHTML('afterend', html); else { const t = main.querySelector('.tabs'); if (t) t.insertAdjacentHTML('afterend', html); }
  }
  /* liste : lien de téléchargement des PDF générés et des fichiers déposés */
  const L = (DB().docs || []).filter(d => d.collabId == c.id), tb = [...main.querySelectorAll('table')].find(t => /Catégorie/.test((t.querySelector('thead, tr') || {}).textContent || ''));
  if (tb) { tb.id = 'dm-docs-list'; const rows = [...tb.querySelectorAll('tbody tr')]; rows.forEach((tr, i) => { const d = L[i]; if (!d || tr.querySelector('.dm-dl')) return; const td = tr.children[1]; if (!td) return;
    if (d.gen) td.insertAdjacentHTML('beforeend', ` <button type="button" class="dm-dl" data-dm="redl" data-id="${i}" data-c="${c.id}">⬇ PDF</button>`);
    else if (d.file && d.file.data) td.insertAdjacentHTML('beforeend', ` <a class="dm-dl" href="${d.file.data}" download="${esc(d.file.name)}">⬇ ${esc(d.file.name.split('.').pop().toUpperCase())}</a>`);
    if (d.date === TODAY() && i === L.length - 1) tr.classList.add('dm-new'); }); }
  if (!can && role() === 'COLLABORATEUR' && c.id === me().id && !main.querySelector('#dm-mydocs')) { const t = main.querySelector('.tabs'); if (t) t.insertAdjacentHTML('afterend', '<p id="dm-mydocs" class="dm-hint">Vous consultez les documents de votre propre dossier. L’ajout de documents est réservé à la RH et à votre manager.</p>'); }
}
/* dépôt de fichier dans la GED : le fichier est lu et conservé avec le document */
document.addEventListener('change', e => {
  const t = e.target; if (!t || t.id !== 'sx-upf' || !t.files || !t.files[0]) return; const f = t.files[0];
  const n = t.closest('form, .modal, [role=dialog]'); const nom = n && n.querySelector('[name=nom]'); if (nom && !nom.value) nom.value = f.name.replace(/\.[^.]+$/, '');
  if (f.size > 1.5e6) { window.__SX_UP = { name: f.name, size: f.size, type: f.type, data: null }; toast('Fichier volumineux : seules ses métadonnées sont conservées dans ce prototype.', 'w'); return; }
  const r = new FileReader(); r.onload = () => { window.__SX_UP = { name: f.name, size: f.size, type: f.type, data: r.result }; }; r.readAsDataURL(f);
}, true);

/* ===================== Module C : formulaire d'entretien ===================== */
const STATS = ['Brouillon', 'En cours', 'Soumis', 'Signé'];
function sumLive() {
  const f = document.querySelector('main form[data-form="ent"]'), b = document.getElementById('dm-sum'); if (!f || !b) return;
  const w = [...f.querySelectorAll('input[name^="op"]')].reduce((s, x) => s + (+x.value || 0), 0), n = [...f.querySelectorAll('input[name^="ol"]')].filter(x => x.value.trim()).length;
  b.className = 'dm-sum ' + (w === 100 && n >= 3 && n <= 5 ? 'ok' : 'ko');
  b.innerHTML = `<b>Total des poids : ${w} %</b><span>${w === 100 ? '✓ conforme (100 %)' : '✗ doit être égal à 100 % pour soumettre'} · ${n} objectif(s) renseigné(s) ${n >= 3 && n <= 5 ? '✓' : '(3 à 5 attendus)'}</span>`;
}
function entEnh(main) {
  if (S().view !== 'ent') return; const e = (DB().ent || []).find(x => x.id == S().id); if (!e) return; const f = main.querySelector('form[data-form="ent"]'); if (!f) return;
  if (!main.querySelector('#dm-flow')) {
    const i = STATS.indexOf(e.statut), mgr = e.evalId == me().id, col = e.collabId == me().id;
    const next = e.statut === 'Signé' ? 'Formulaire signé : plus aucune modification possible. Export PDF disponible ci-dessus.' : e.statut === 'Soumis' ? (col ? (e.vu ? 'Vous avez validé. En attente du « Finalisé » du manager.' : 'À vous : ajoutez vos commentaires (sections 1 et 4), puis cliquez « Vu et pris connaissance ».') : mgr ? (e.fin ? 'Vous avez finalisé. En attente du « Vu et pris connaissance » du collaborateur.' : 'Soumis au collaborateur. Cliquez « Finalisé par le manager » pour la double validation.') : 'En attente de la double validation.') : (mgr || isRH() ? 'Remplissez les sections 1, 2, 3 et 5 puis cliquez « Soumettre au collaborateur ».' : 'Votre manager prépare l’entretien. Vous pouvez déjà rédiger votre bilan et vos souhaits.');
    f.insertAdjacentHTML('beforebegin', `<div id="dm-flow" class="dm-flow"><ol>${STATS.map((s, k) => `<li class="${k < i ? 'p' : k === i ? 'c' : ''}"><i>${k < i ? '✓' : k + 1}</i><span>${s}</span></li>`).join('')}</ol><div class="dm-val"><span class="${e.vu ? 'y' : ''}">${e.vu ? '✓' : '○'} Vu et pris connaissance (collaborateur)</span><span class="${e.fin ? 'y' : ''}">${e.fin ? '✓' : '○'} Finalisé (manager)</span></div><p>${esc(next)}</p></div>`);
  }
  const h = [...f.querySelectorAll('h2')].find(x => /Objectifs N\+1/.test(x.textContent));
  if (h && !f.querySelector('#dm-sum')) { h.insertAdjacentHTML('afterend', '<div id="dm-sum" class="dm-sum"></div>'); f.addEventListener('input', ev => { if (ev.target.name && /^o[pl]\d/.test(ev.target.name)) sumLive(); }); }
  sumLive();
  /* historique des statuts d'objectifs */
  const L = (e.obj || []).filter(o => o.label), hs = L.filter(o => o.hist && o.hist.length);
  if (hs.length && !main.querySelector('#dm-ohist')) { const cards = [...main.querySelectorAll('section, .card')], k = cards.find(x => /Suivi des objectifs/.test((x.querySelector('h2,h3') || {}).textContent || '')); if (k) k.insertAdjacentHTML('beforeend', `<div id="dm-ohist" class="dm-oh"><b>Historique des mises à jour</b>${hs.map(o => `<div><span>${esc(o.label)}</span><ol>${o.hist.slice().reverse().map(x => `<li>${esc(x.statut)}${x.comm ? ' · ' + esc(x.comm) : ''} <small>${esc(x.by)} · ${new Date(x.at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</small></li>`).join('')}</ol></div>`).join('')}</div>`); }
}
/* historique : chaque changement de statut d'objectif est tracé (date, auteur) */
document.addEventListener('change', ev => {
  const t = ev.target; if (!t || !t.dataset) return;
  if (t.dataset.obj) { const [i, k] = t.dataset.obj.split(':').map(Number), en = (DB().ent || []).find(x => x.id == i); if (!en) return; const o = (en.obj || []).filter(x => x.label)[k]; if (!o) return; o.hist = o.hist || []; o.hist.push({ at: new Date().toISOString(), by: nm(me()), statut: t.value }); o.maj = TODAY(); save(); setTimeout(() => E().render(), 60); }
  if (t.dataset.dmc) { const [i, k] = t.dataset.dmc.split(':').map(Number), en = (DB().ent || []).find(x => x.id == i); if (!en) return; const o = (en.obj || []).filter(x => x.label)[k]; if (!o) return; o.suivi = t.value; o.hist = o.hist || []; o.hist.push({ at: new Date().toISOString(), by: nm(me()), statut: o.statut || 'Non démarré', comm: t.value }); o.maj = TODAY(); save(); toast('Commentaire enregistré.'); setTimeout(() => E().render(), 60); }
});
const GL = ['Insuffisant', 'À améliorer', 'Atteint', 'Dépasse les attentes', 'Exceptionnel'];
function ficheEnt(main) {
  if (S().view !== 'fiche' || S().tab !== 'ent' || main.querySelector('#dm-fobj')) return; const c = C(S().id); if (!c) return;
  const camp = id => (DB().camp || []).find(k => k.id == id) || {};
  const L = (DB().ent || []).filter(e => e.collabId == c.id && (isRH() || e.evalId == me().id || c.id == me().id)).sort((a, b) => (camp(b.campId).debut || '').localeCompare(camp(a.campId).debut || '') || b.id - a.id);
  const last = L.find(e => e.statut === 'Signé' && (e.obj || []).some(o => o.label)) || L.find(e => (e.obj || []).some(o => o.label));
  const can = last && (isRH() || last.evalId == me().id || last.collabId == me().id) && last.statut !== 'Brouillon';
  const objs = last ? (last.obj || []).filter(o => o.label) : [];
  const three = L.filter(e => e.global).slice(0, 3);
  const sc = g => { const i = GL.indexOf(g); return i < 0 ? 0 : i + 1; };
  const html = `<div id="dm-fobj" class="dm-fo"><section><h3>Objectifs fixés lors du dernier entretien${last ? ' · ' + esc(camp(last.campId).nom || '') : ''}</h3>${objs.length ? `<table class="dm-t"><thead><tr><th>Objectif</th><th>Échéance</th><th>Poids</th><th>Statut</th><th>Commentaire</th><th>Mise à jour</th></tr></thead><tbody>${objs.map((o, k) => `<tr><td>${esc(o.label)}<small>${esc(o.indic || '')}</small></td><td>${fr(o.echeance)}</td><td>${esc(o.poids)} %</td><td>${can ? `<select data-obj="${last.id}:${k}" aria-label="Statut">${['Non démarré', 'En cours', 'Atteint', 'Non atteint'].map(s => `<option${s === (o.statut || 'Non démarré') ? ' selected' : ''}>${s}</option>`).join('')}</select>` : esc(o.statut || 'Non démarré')}</td><td>${can ? `<input data-dmc="${last.id}:${k}" value="${esc(o.suivi || '')}" placeholder="Ajouter un commentaire" aria-label="Commentaire">` : esc(o.suivi || '')}</td><td>${o.hist && o.hist.length ? new Date(o.hist[o.hist.length - 1].at).toLocaleDateString('fr-FR') + '<small>' + esc(o.hist[o.hist.length - 1].by) + ' · ' + o.hist.length + ' mise(s) à jour</small>' : '—'}</td></tr>`).join('')}</tbody></table><p class="dm-hint">Le manager et le collaborateur peuvent mettre à jour le statut ; chaque mise à jour est historisée (date et auteur).</p>` : '<p class="dm-hint">Aucun objectif fixé pour l’instant.</p>'}</section>
  <section><h3>Comparaison des 3 derniers entretiens</h3>${three.length ? `<div class="dm-cmp">${three.map(e => `<div><span>${esc(camp(e.campId).nom || '')}<small>${fr(camp(e.campId).debut)} · ${esc(e.statut)}</small></span><div class="dm-bar"><i style="width:${sc(e.global) * 20}%"></i></div><b>${esc(e.global)}</b></div>`).join('')}</div>` : '<p class="dm-hint">Aucune note globale enregistrée.</p>'}</section></div>`;
  const t = main.querySelector('.tabs'); const host = t ? (t.parentElement.querySelector('table') || t) : null; if (host) host.insertAdjacentHTML(host.tagName === 'TABLE' ? 'afterend' : 'afterend', html);
}
/* campagne : population par type de contrat + entretiens de parcours professionnel dus */
function markEpp() {
  const m = document.querySelector('.modal, [role=dialog]'); if (!m) return; const ty = m.querySelector('[name=ty]'); const pro = ty && ty.value === 'professionnel'; const X = SX();
  m.querySelectorAll('input[data-grp="cp"]').forEach(x => { const c = C(+x.name.split('_')[1]), sp = x.parentElement.querySelector('span'); if (!sp) return; sp.querySelectorAll('.dm-epp').forEach(z => z.remove()); if (pro && c && X.eppNext) { const d = Math.round((D(X.eppNext(c)) - D(TODAY())) / 864e5); if (d <= 60) sp.insertAdjacentHTML('beforeend', `<em class="dm-epp">${d < 0 ? 'Entretien dû (retard)' : 'Dû sous ' + d + ' j'}</em>`); } });
  const b = m.querySelector('.dm-ctb [data-dm="eppsel"]'); if (b) b.style.display = pro ? '' : 'none';
}
function campModal() {
  const m = document.querySelector('.modal, [role=dialog]'); if (!m || !m.querySelector('input[data-grp="cp"]') || m.querySelector('.dm-ctb')) return;
  const ids = [...m.querySelectorAll('input[data-grp="cp"]')].map(x => C(+x.name.split('_')[1])).filter(Boolean), T = [...new Set(ids.map(c => c.type_contrat))];
  const h = m.querySelector('.kv-ckh'); if (!h) return;
  h.insertAdjacentHTML('afterend', `<div class="dm-ctb"><span>Par type de contrat :</span>${T.map(t => `<button type="button" class="link" data-dm="ct" data-id="${esc(t)}">${esc(t)}</button>`).join('')}<button type="button" class="link" data-dm="eppsel" style="display:none">Entretiens de parcours dus</button></div>`);
  const ty = m.querySelector('[name=ty]'); if (ty) ty.addEventListener('change', markEpp); markEpp();
}

/* ===================== Événements ===================== */
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-dm]'); if (!t) { const n = ev.target.closest && ev.target.closest('#sx-org [data-v="fiche"]'); if (n) { flags().d3 = 1; save(); } return; }
  ev.preventDefault(); const a = t.dataset.dm, id = t.dataset.id || '';
  try {
    if (a === 'toggle') { st.open = !st.open; keep(); paint(); }
    else if (a === 'mod') { st.mod = id; keep(); paint(); }
    if (['run', 'more', 'extra'].includes(a) && window.innerWidth <= 1100) { st.open = false; keep(); }
    if (a === 'run') { const [m, i] = id.split(':'); STEPS[m].s[+i].run(); later(paint, 600); }
    else if (a === 'more') { const [m, i, j] = id.split(':'); STEPS[m].s[+i].more[+j][1](); later(paint, 700); }
    else if (a === 'extra') { const [m, j] = id.split(':'); STEPS[m].extra[+j][1](); later(paint, 600); }
    else if (a === 'reset') resetMod(id);
    else if (a === 'gen') docDlg(id, +t.dataset.c);
    else if (a === 'redl') { const L = (DB().docs || []).filter(d => d.collabId == +t.dataset.c), d = L[+id]; if (d && d.gen) genDoc(d.gen.k, d.collabId, d.gen.p, true); }
    else if (a === 'dlgx') document.querySelectorAll('#dm-dlg').forEach(x => x.remove());
    else if (a === 'ct') { const m = t.closest('.modal, [role=dialog]'); m.querySelectorAll('input[data-grp="cp"]').forEach(x => { const c = C(+x.name.split('_')[1]); x.checked = !!c && c.type_contrat === id; }); }
    else if (a === 'eppsel') { const m = t.closest('.modal, [role=dialog]'); m.querySelectorAll('input[data-grp="cp"]').forEach(x => { x.checked = !!x.parentElement.querySelector('.dm-epp'); }); }
  } catch (err) { console.error('[DEMO]', err); toast('Une erreur est survenue.', 'n'); }
});
document.addEventListener('submit', ev => {
  const f = ev.target.closest && ev.target.closest('[data-dmform]'); if (!f) return; ev.preventDefault();
  const p = {}; f.querySelectorAll('input').forEach(i => { p[i.name] = i.value; });
  if (f.dataset.dmform === 'avenant' && (!p.poste.trim() || !(+p.sal > 0) || !p.eff)) return toast('Poste, salaire et date d’effet sont obligatoires.', 'n');
  if (f.dataset.dmform === 'sanction' && (!p.dte || !p.h || !p.lieu.trim())) return toast('Date, heure et lieu de l’entretien sont obligatoires.', 'n');
  document.querySelectorAll('#dm-dlg').forEach(x => x.remove()); p.sal = +p.sal || p.sal; genDoc(f.dataset.dmform, +f.dataset.id, p);
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') document.querySelectorAll('#dm-dlg').forEach(x => x.remove()); });

function onRender() {
  try {
    paint(); if (!E() || !S() || !S().user || S().cmode) return;
    const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
    docsTab(main); entEnh(main); ficheEnt(main); campModal();
  } catch (err) { console.error('[DEMO]', err); }
}
window.addEventListener('eun:render', () => setTimeout(onRender, 60));
new MutationObserver(() => { clearTimeout(onRender.t); onRender.t = setTimeout(() => { try { if (S() && S().user) campModal(); } catch (e) {} }, 120); }).observe(document.documentElement, { childList: true, subtree: true });
setTimeout(onRender, 400);
window.__DEMO = { STEPS, asUser, genDoc, paint };

function css() {
  if (document.getElementById('dm-css')) return; const s = document.createElement('style'); s.id = 'dm-css';
  s.textContent = `
#dm-fab{position:fixed;left:18px;bottom:74px;z-index:9300;border:0;border-radius:999px;padding:12px 18px;background:#0F2A4C;color:#fff;font:700 14px/1 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 10px 30px rgba(15,42,76,.35);cursor:pointer}
#dm-fab:hover{background:#1F63C6}#dm-fab[aria-expanded="true"]{background:#1F63C6}
#dm-pane{position:fixed;top:62px;right:0;bottom:0;width:410px;max-width:100vw;z-index:9200;background:#fff;border-left:1px solid #DDE5EF;box-shadow:-12px 0 40px rgba(15,42,76,.14);overflow:auto;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#102A43}
body.dm-on{padding-right:410px}@media (max-width:1100px){body.dm-on{padding-right:0}#dm-pane{width:min(410px,100vw)}}
#dm-pane header{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:16px 18px 12px;background:#0F2A4C;color:#fff}#dm-pane header b{display:block;font-size:16px}#dm-pane header small{display:block;color:#C7D6EA;font-size:12px;margin-top:3px}#dm-pane header button{border:0;background:rgba(255,255,255,.14);color:#fff;width:30px;height:30px;border-radius:8px;font-size:18px;cursor:pointer}
.dm-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:10px 14px;background:#F3F6FA;border-bottom:1px solid #E3E9F1;position:sticky;top:62px;z-index:2}.dm-tabs button{border:1px solid #D6DFEA;background:#fff;border-radius:10px;padding:9px;font:700 13.5px inherit;font-family:inherit;color:#33475B;cursor:pointer;display:flex;justify-content:center;gap:8px}.dm-tabs button span{background:#E6EDF6;border-radius:999px;padding:1px 8px;font-size:12px}.dm-tabs button.on{background:#1F63C6;border-color:#1F63C6;color:#fff}.dm-tabs button.on span{background:rgba(255,255,255,.25)}
.dm-body{padding:14px 16px 90px}.dm-body h3{margin:2px 0 8px;font-size:15px}.dm-prog{height:6px;background:#E6EDF6;border-radius:9px;overflow:hidden;margin-bottom:12px}.dm-prog i{display:block;height:100%;background:#15803D;transition:width .3s}
.dm-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}.dm-steps li{display:grid;grid-template-columns:34px 1fr;gap:10px;border:1px solid #E1E9F3;border-radius:14px;padding:12px;background:#FBFCFE}.dm-steps li.ok{border-color:#A7D8B5;background:#F2FBF4}
.dm-n{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#0F2A4C;color:#fff;font-weight:800}.dm-steps li.ok .dm-n{background:#15803D}
.dm-c b{display:block;font-size:13.5px;line-height:1.35;margin:4px 0}.dm-c p{margin:0 0 8px;font-size:12.5px;line-height:1.45;color:#3D5168}.dm-who{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.04em;color:var(--w);background:color-mix(in srgb,var(--w) 12%,#fff);border-radius:6px;padding:2px 7px}
.dm-okt,.dm-need{display:block;font-style:normal;font-size:12px;font-weight:700;margin-bottom:8px}.dm-okt{color:#15803D}.dm-need{color:#B45309}
.dm-a{display:flex;flex-wrap:wrap;gap:6px}.dm-go{border:0;border-radius:9px;background:#1F63C6;color:#fff;font:700 13px inherit;font-family:inherit;padding:8px 12px;cursor:pointer}.dm-go:hover{background:#174EA0}.dm-steps li.ok .dm-go{background:#E6EDF6;color:#1F63C6}
.dm-mo{border:1px solid #CBD7E6;border-radius:9px;background:#fff;color:#1F3B5C;font:600 12px inherit;font-family:inherit;padding:6px 10px;cursor:pointer;text-align:left}.dm-mo:hover{border-color:#1F63C6;color:#1F63C6}
.dm-q{margin:14px 0 10px;border:1px solid #BFE0E6;background:#EFF8FA;border-radius:12px;padding:10px 12px}.dm-q b{font-size:12px;color:#0E5F6B;text-transform:uppercase;letter-spacing:.04em}.dm-q p{margin:4px 0 0;font-size:12.5px}
.dm-x{border:1px solid #E1E9F3;border-radius:12px;padding:8px 12px}.dm-x summary{cursor:pointer;font-weight:700;font-size:13px}.dm-x button{display:block;width:100%;text-align:left;border:0;border-top:1px solid #EEF2F7;background:none;padding:8px 2px;font:600 12.5px inherit;font-family:inherit;color:#1F63C6;cursor:pointer}
.dm-ft{margin-top:12px;display:flex;flex-direction:column;gap:8px;font-size:11.5px;color:#64748B}.dm-ft button{align-self:flex-start;border:1px solid #F1C3BE;background:#FFF5F4;color:#9A2A1F;border-radius:8px;padding:6px 10px;font:600 12px inherit;font-family:inherit;cursor:pointer}
.dm-spot{outline:4px solid #F59E0B!important;outline-offset:3px;border-radius:10px;animation:dmP 1.1s ease-in-out 3}@keyframes dmP{50%{outline-color:rgba(245,158,11,.25)}}
.dm-docs{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center;border:1px solid #CFE0F5;background:#F3F8FF;border-radius:12px;padding:12px 14px;margin:10px 0}.dm-docs>div:first-child{display:flex;flex-direction:column}.dm-docs small{color:#52667F;font-size:12px}.dm-docs-b{display:flex;flex-wrap:wrap;gap:6px}
.dm-dl{border:1px solid #CBD7E6;background:#fff;border-radius:7px;padding:2px 8px;font:700 11.5px inherit;font-family:inherit;color:#1F63C6;cursor:pointer;text-decoration:none;margin-left:6px}
tr.dm-new td{background:#ECFDF3!important;transition:background 1s}
.dm-hint{font-size:12.5px;color:#52667F;margin:8px 0}
.dm-flow{border:1px solid #E1E9F3;border-radius:14px;padding:12px 14px;margin:0 0 14px;background:#fff}.dm-flow ol{list-style:none;margin:0 0 8px;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.dm-flow li{display:flex;align-items:center;gap:8px;font-weight:700;font-size:13px;color:#7A8BA0;border-top:4px solid #E3E9F1;padding-top:8px}.dm-flow li i{font-style:normal;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#E3E9F1;font-size:12px}.dm-flow li.p{color:#15803D;border-color:#15803D}.dm-flow li.p i{background:#15803D;color:#fff}.dm-flow li.c{color:#1F63C6;border-color:#1F63C6}.dm-flow li.c i{background:#1F63C6;color:#fff}
.dm-val{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px}.dm-val span{font-size:12.5px;font-weight:700;border-radius:999px;padding:3px 10px;background:#F3F6FA;color:#64748B}.dm-val span.y{background:#E8F7EE;color:#15803D}.dm-flow p{margin:0;font-size:13px;color:#33475B}
.dm-sum{display:flex;flex-wrap:wrap;gap:10px;align-items:center;border-radius:10px;padding:8px 12px;margin:6px 0 10px;font-size:13px}.dm-sum b{font-size:14.5px}.dm-sum.ok{background:#E8F7EE;color:#166534;border:1px solid #A7D8B5}.dm-sum.ko{background:#FDECEC;color:#9A2A1F;border:1px solid #F1C3BE}
.dm-oh{margin-top:12px;border-top:1px solid #EEF2F7;padding-top:10px;font-size:12.5px}.dm-oh>div{margin-top:6px}.dm-oh span{font-weight:700}.dm-oh ol{margin:4px 0 0 18px;padding:0}.dm-oh small{color:#64748B}
.dm-fo{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:14px;margin-top:16px}@media (max-width:1000px){.dm-fo{grid-template-columns:1fr}}.dm-fo section{border:1px solid #E1E9F3;border-radius:14px;padding:12px 14px;background:#fff;overflow:auto}.dm-fo h3{margin:0 0 10px;font-size:14.5px}
.dm-t{width:100%;border-collapse:collapse;font-size:12.5px}.dm-t th{text-align:left;font-size:11.5px;color:#52667F;border-bottom:1px solid #E3E9F1;padding:6px}.dm-t td{border-bottom:1px solid #EEF2F7;padding:6px;vertical-align:top}.dm-t td small{display:block;color:#64748B;font-size:11px}.dm-t select,.dm-t input{font:inherit;padding:4px 6px;border:1px solid #CBD7E6;border-radius:7px;max-width:170px}
.dm-cmp>div{display:grid;grid-template-columns:minmax(0,1fr) 90px auto;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #EEF2F7;font-size:12.5px}.dm-cmp span small{display:block;color:#64748B;font-size:11px}.dm-bar{height:8px;background:#E6EDF6;border-radius:9px;overflow:hidden}.dm-bar i{display:block;height:100%;background:#1F63C6}
.dm-ctb{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px;margin:6px 0}.dm-ctb span{color:#52667F;font-weight:700}.dm-epp{display:inline-block;margin-left:6px;font-style:normal;font-size:10.5px;font-weight:800;color:#B45309;background:#FFF4E5;border-radius:6px;padding:1px 6px}
#dm-dlg{position:fixed;inset:0;z-index:9600;background:rgba(10,24,44,.5);display:flex;align-items:center;justify-content:center;padding:16px}.dm-dlg-b{background:#fff;border-radius:16px;max-width:520px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.3);font-family:inherit}.dm-dlg-b h2{margin:0 0 6px;font-size:18px}.dm-dlg-b p{margin:0 0 12px;font-size:13px;color:#52667F}.dm-dlg-b label{display:flex;flex-direction:column;gap:4px;margin-bottom:10px;font-size:12.5px;font-weight:700;color:#33475B}.dm-dlg-b input{font:inherit;font-weight:400;padding:8px 10px;border:1px solid #CBD7E6;border-radius:9px}.dm-dlg-a{display:flex;justify-content:flex-end;gap:8px;margin-top:6px}
@media print{#dm-fab,#dm-pane{display:none!important}body.dm-on{padding-right:0}}
`;
  document.head.appendChild(s);
}
})();

/* Barre d'outils du bas (démo soutenance, guide, aide, langue, données) : repliable à volonté,
   masquée automatiquement quand le menu ☰ est ouvert pour pouvoir le parcourir en entier. */
(function () {
if (window.__EUN_DOCK) return; window.__EUN_DOCK = 1;
const K = 'eun_dock_off';
const off = () => { try { return localStorage.getItem(K) === '1'; } catch (e) { return false; } };
const setOff = v => { try { localStorage.setItem(K, v ? '1' : '0'); } catch (e) {} };
const css = document.createElement('style'); css.id = 'eun-dock-css';
css.textContent = `
html body .em-panel{z-index:9500!important}
body.eun-dock-off .fabs,body.eun-dock-off .langsw,body.eun-dock-off #eun-sync,body.eun-dock-off #eun-dockbg,body.eun-dock-off #dm-fab,
body.eun-menu-open .fabs,body.eun-menu-open .langsw,body.eun-menu-open #eun-sync,body.eun-menu-open #eun-dockbg,body.eun-menu-open #dm-fab,body.eun-menu-open #eun-dock-tg{display:none!important}
#eun-dock-tg{position:fixed;left:544px;bottom:16px;z-index:9310;height:32px;min-width:32px;padding:0 10px;border-radius:999px;border:1px solid #CBD7E6;background:#fff;color:#0F2A4C;font:700 13px system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 6px 18px rgba(15,42,76,.18);cursor:pointer;display:flex;align-items:center;gap:6px}
#eun-dock-tg:hover{background:#EEF4FF}#eun-dock-tg:focus-visible{outline:3px solid #FFC72C;outline-offset:2px}
body.eun-dock-off #eun-dock-tg{left:12px;bottom:12px}
@media (max-width:700px){#eun-dock-tg{left:auto;right:12px;bottom:12px}}
@media print{#eun-dock-tg{display:none!important}}`;
(document.head || document.documentElement).appendChild(css);
function paint() {
  const o = off(); document.body.classList.toggle('eun-dock-off', o);
  let b = document.getElementById('eun-dock-tg');
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'eun-dock-tg'; document.body.appendChild(b); b.addEventListener('click', () => { setOff(!off()); paint(); }); }
  b.innerHTML = o ? '▴ Outils' : '▾';
  b.title = o ? 'Afficher les outils (démo soutenance, guide, aide, langue)' : 'Masquer les outils du bas de l’écran';
  b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', String(!o));
}
const menuOpen = () => document.body.classList.toggle('eun-menu-open', !!document.querySelector('.em-panel'));
function boot() { if (!document.body) return setTimeout(boot, 50); paint(); menuOpen(); new MutationObserver(() => { menuOpen(); if (!document.getElementById('eun-dock-tg')) paint(); }).observe(document.body, { childList: true, subtree: true }); }
boot();
})();
