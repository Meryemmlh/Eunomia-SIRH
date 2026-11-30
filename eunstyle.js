/* =====================================================================
   Eunomia HR · Finition visuelle et ergonomie globales
   Typographie, cartes, boutons, champs, tableaux, focus clavier et
   animations discrètes, appliqués à toute l'application. Les outils
   flottants (données, langue, guide, aide) sont alignés sur une seule
   ligne en bas à gauche pour ne plus recouvrir le contenu.
   ===================================================================== */
(function () {
'use strict';
if (window.__EUN_STYLE) return; window.__EUN_STYLE = true;
const CSS = `
html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
html body{background:linear-gradient(180deg,#F5F8FD 0,#F1F5FB 100%) fixed}
::selection{background:#CFE0FA;color:#0F2A4C}
*{scrollbar-width:thin;scrollbar-color:#C3D1E3 transparent}
*::-webkit-scrollbar{width:10px;height:10px}*::-webkit-scrollbar-thumb{background:#C9D6E6;border-radius:10px;border:3px solid transparent;background-clip:content-box}*::-webkit-scrollbar-thumb:hover{background-color:#9FB4CF}
@media (prefers-reduced-motion:no-preference){html body main.content>*{animation:eunIn .22s ease-out both}html body main.content>*:nth-child(2){animation-delay:.03s}html body main.content>*:nth-child(3){animation-delay:.06s}html body main.content>*:nth-child(4){animation-delay:.09s}}
@keyframes eunIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

/* en-tête */
html body header.top{background:linear-gradient(90deg,#0B2545 0%,#0F2E57 55%,#143B6E 100%)!important;color:#fff;border-bottom:0!important;box-shadow:0 1px 0 rgba(255,255,255,.06),0 8px 24px rgba(11,37,69,.25)!important}
html body header.top .em-btn{background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.16)!important;color:#fff!important}
html body header.top .em-logo{color:#fff!important}
html body header.top .sbox input{background:rgba(255,255,255,.1)!important;border-color:rgba(255,255,255,.14)!important;color:#fff!important}
html body header.top .sbox input::placeholder{color:rgba(232,240,250,.7)!important}
html body header.top .sbox input:focus{background:#fff!important;color:#102A43!important}html body header.top .sbox input:focus::placeholder{color:#7B8CA3!important}
html body header.top .sbox svg,html body header.top .sbox .ic{color:rgba(232,240,250,.8)}
html body header.top #gresults{color:#102A43}
html body header.top .ux-envb,html body header.top .ux-ib{background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.18)!important;color:#fff!important}
html body header.top .rolep{background:rgba(255,255,255,.07)!important;border-color:rgba(255,255,255,.14)!important;border-radius:10px;overflow:hidden}
html body header.top .rolep>span{color:rgba(232,240,250,.7)!important}
html body header.top .rolep button{background:transparent!important;color:#D5E1F2!important;border-color:rgba(255,255,255,.12)!important}
html body header.top .rolep button.on,html body header.top .rolep button[aria-pressed="true"]{background:#fff!important;color:#0F2A4C!important}
html body header.top .pers>span{color:rgba(232,240,250,.75)!important}
html body header.top .pers select{background-color:rgba(255,255,255,.1)!important;border-color:rgba(255,255,255,.18)!important;color:#fff!important}html body header.top .pers select option,html body header.top .pers select optgroup{color:#102A43;background:#fff}
html body header.top .nwrap .btn{background:transparent!important;color:#fff!important;border-color:rgba(255,255,255,.32)!important}html body header.top .nwrap .btn:hover{background:rgba(255,255,255,.1)!important}
html body header.top .btn.dark{background:#fff!important;color:#0F2A4C!important;border-color:#fff!important}
html body header.top .who b{color:#fff}html body header.top .who small{color:rgba(232,240,250,.7)}
html body .shell>.em-wrap.em-app{display:flex!important;align-items:center;gap:10px;width:100%;box-sizing:border-box;background:#0B2545;padding:8px 14px;margin:0!important}
html body .shell>.em-wrap.em-app .em-btn{background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.16)!important;color:#fff!important}html body .shell>.em-wrap.em-app .em-logo{color:#fff!important}
@media (max-width:1100px){html body header.top .rolep>span{display:none!important}html body header.top .pers>span{display:none!important}html body header.top .pers select{max-width:220px}}
/* bandeau d'accueil */
html body main .hello{background:radial-gradient(1200px 300px at 100% 0,rgba(47,111,219,.55),transparent 60%),linear-gradient(120deg,#0F2A4C 0%,#174C8F 70%,#2563C9 100%);color:#fff;border-radius:20px;padding:24px 28px 22px;margin-bottom:18px;box-shadow:0 14px 34px rgba(15,42,76,.22);position:relative;overflow:hidden}
html body main .hello::after{content:"";position:absolute;right:-60px;bottom:-80px;width:280px;height:280px;border-radius:50%;background:rgba(255,199,44,.14);pointer-events:none}
html body main .hello h1{color:#fff!important}html body main .hello p,html body main .hello small,html body main .hello>div:first-child>:not(h1):not(button):not(.btn){color:rgba(232,240,250,.88)!important}
html body main .hello .btn{position:relative;z-index:1}html body main .hello .btn.ghost{background:rgba(255,255,255,.96)!important}

/* zone de contenu */
html body main.content{padding-bottom:84px}
@media (min-width:1700px){html body main.content{max-width:1560px;margin-inline:auto}}

/* titres */
html body main .hello>div:first-child{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
html body main .hello>div:first-child>:not(h1):not(button):not(.btn){flex-basis:100%}
html body main .hello h1{margin-right:auto;font-size:clamp(24px,2.3vw,31px);font-weight:750;letter-spacing:-.02em}
html body main h1{letter-spacing:-.015em}
html body main .card>h2,html body main .card>header h2,html body main .card .ch h2{font-size:15.5px;font-weight:680;letter-spacing:-.005em;color:#0F2A4C}

/* cartes */
html body main .card{border-radius:16px;border-color:#E1E9F3;box-shadow:0 1px 2px rgba(16,42,67,.04),0 6px 20px rgba(16,42,67,.04);transition:box-shadow .18s ease,border-color .18s ease}
html body main .card:hover{box-shadow:0 1px 2px rgba(16,42,67,.05),0 10px 28px rgba(16,42,67,.07)}

/* indicateurs */
html body main .kpi{border-radius:16px;border-color:#E1E9F3;box-shadow:0 1px 2px rgba(16,42,67,.04),0 6px 20px rgba(16,42,67,.04);transition:transform .18s ease,box-shadow .18s ease}
html body main .kpi:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(16,42,67,.09)}
html body main .kpi .kt b{font-size:28px;font-weight:720;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
html body main .kpi .ki{border-radius:14px}

/* boutons */
html body .btn{border-radius:10px;transition:background-color .15s ease,border-color .15s ease,box-shadow .15s ease,transform .08s ease;font-weight:600}
html body .btn:not(.ghost):not(.link):hover{box-shadow:0 6px 16px rgba(31,99,198,.22)}
html body .btn:active{transform:translateY(1px)}
html body :is(button,a,input,select,textarea,[tabindex]):focus-visible{outline:3px solid rgba(31,99,198,.38)!important;outline-offset:2px!important}

/* champs */
html body main :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea){border-radius:10px;transition:border-color .15s ease,box-shadow .15s ease}
html body main :is(input:not([type=checkbox]):not([type=radio]),select,textarea):focus{border-color:#1F63C6!important;box-shadow:0 0 0 3px rgba(31,99,198,.15)!important;outline:none}

/* tableaux */
html body main table tbody tr{transition:background-color .12s ease}
html body main table tbody tr:hover{background:#F6F9FE}
html body main table{font-variant-numeric:tabular-nums}

/* badges */
html body main .bd{border-radius:999px;font-weight:600;letter-spacing:.01em}

/* bandeau des points d'attention */
html body main .ux-ms{border-radius:14px;box-shadow:0 1px 2px rgba(16,42,67,.04)}

/* outils flottants regroupés dans une barre unique en bas à gauche */
html body :is(.fabs,.langsw,#eun-sync) .eun-fx-x{display:none!important}
html body .fabs{width:auto!important;display:flex!important;flex-direction:row!important;gap:6px!important;align-items:center!important;z-index:9001!important}
html body .fabs .btn{min-height:32px!important;height:32px!important;padding:0 12px!important;font-size:12.5px!important;border-radius:999px!important;box-shadow:none!important;width:auto!important}
html body .langsw{box-shadow:none!important;border-radius:999px!important;z-index:9001!important;background:#F1F5FA!important}
html body .langsw button{min-height:28px!important}
html body #eun-sync{z-index:9001!important}html body #eun-sync>button{box-shadow:none!important;border-radius:999px!important;height:32px;background:#F1F5FA!important;border-color:transparent!important}
#eun-dockbg{position:fixed;left:8px;bottom:8px;height:48px;border-radius:999px;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid #DCE5F0;box-shadow:0 10px 30px rgba(16,42,67,.16);z-index:9000;pointer-events:none;transition:width .15s ease}
html body .ea-fab{box-shadow:0 10px 26px rgba(16,42,67,.22)!important}
@media (max-width:700px){html body #eun-sync>button>span{display:none}html body .fabs .btn{padding:0 10px!important}}
`;
function css() { if (document.getElementById('eun-style-css')) return; const s = document.createElement('style'); s.id = 'eun-style-css'; s.textContent = CSS; document.head.appendChild(s); }

/* alignement des outils flottants sur une ligne */
const vis = e => e && e.getClientRects().length && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
const put = (e, x) => { e.style.setProperty('left', x + 'px', 'important'); e.style.setProperty('right', 'auto', 'important'); e.style.setProperty('top', 'auto', 'important'); e.style.setProperty('bottom', '16px', 'important'); };
function lay() {
  try {
    let x = 16, n = 0; const fx = document.querySelector('.eun-fx-dock'); if (fx && !fx.querySelector('[data-fxc]:not([data-fxc="*"])')) fx.style.setProperty('display', 'none', 'important');
    [fx, document.querySelector('.fabs'), document.querySelector('.langsw'), document.getElementById('eun-sync')].forEach(e => {
      if (!vis(e)) return; const r = e.getBoundingClientRect(); if (!r.width) return; put(e, x); e.style.setProperty('bottom', (8 + (48 - r.height) / 2) + 'px', 'important'); x += Math.ceil(r.width) + 6; n++;
    });
    let bg = document.getElementById('eun-dockbg'); if (!bg) { bg = document.createElement('div'); bg.id = 'eun-dockbg'; bg.setAttribute('aria-hidden', 'true'); document.body.appendChild(bg); }
    bg.style.display = n ? '' : 'none'; bg.style.width = (x - 6 - 8 + 8) + 'px';
  } catch (e) {}
}
let p = false; const sched = () => { if (p) return; p = true; requestAnimationFrame(() => { p = false; lay(); }); };
/* listes déroulantes « Tous » : on affiche le nom du filtre */
function labels() { document.querySelectorAll('main select[aria-label]').forEach(x => { const o = x.options[0], l = x.getAttribute('aria-label'); if (!o || !l || l.length > 28) return; if (/^(Tous|Toutes|All|Alle)$/i.test(o.text.trim())) { o.dataset.eunL = o.text; o.text = l + ' : ' + o.text.toLowerCase(); } }); }
css(); window.addEventListener('eun:render', () => { css(); sched(); try { labels(); } catch (e) {} }); window.addEventListener('resize', sched);
new MutationObserver(sched).observe(document.body, { childList: true, subtree: true });
let fxo = null; const watchFx = () => { const fx = document.querySelector('.eun-fx-dock'); if (!fx || fx.__eunW) return; fx.__eunW = true; new MutationObserver(() => { if (!fx.querySelector('[data-fxc]:not([data-fxc="*"])') && fx.style.getPropertyValue('display') !== 'none') fx.style.setProperty('display', 'none', 'important'); sched(); }).observe(fx, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true }); };
setInterval(watchFx, 1500); watchFx();
setTimeout(lay, 300); setTimeout(lay, 1200);
})();
