/* Eunomia HR · moteur de présentations (PowerPoint et PDF)
   Formes, courbes, anneaux, dégradés, transparence, liens internes cliquables,
   notes du présentateur. Utilisé par tous les modules (window.__EUN_DECK). */
(function () {
'use strict';
if (window.__EUN_DECK) return;
const MW = { r: [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 556, 556, 556, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 556, 611, 556, 556, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 556, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 552, 400, 549, 333, 333, 333, 576, 537, 333, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 549, 611, 556, 556, 556, 556, 500, 556, 500], b: [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 556, 556, 556, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 556, 611, 556, 556, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 556, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 552, 400, 549, 333, 333, 333, 576, 556, 333, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 549, 611, 611, 611, 611, 611, 556, 611, 556] };
const W = 960, H = 540, EMU = 12700;
/* ---------- texte : mesure et mise en lignes ---------- */
const CP = { 0x20AC: 128, 0x201A: 130, 0x0192: 131, 0x201E: 132, 0x2026: 133, 0x2020: 134, 0x2021: 135, 0x02C6: 136, 0x2030: 137, 0x0160: 138, 0x2039: 139, 0x0152: 140, 0x017D: 142, 0x2018: 145, 0x2019: 146, 0x201C: 147, 0x201D: 148, 0x2022: 149, 0x2013: 150, 0x2014: 151, 0x02DC: 152, 0x2122: 153, 0x0161: 154, 0x203A: 155, 0x0153: 156, 0x017E: 158, 0x0178: 159 };
const SUB = { ' ': ' ', ' ': ' ', '−': '-', '→': '>', '←': '<', '↑': '+', '↓': '-', '▲': '+', '▼': '-', '≥': '>=', '≤': '<=', '≈': '~', '×': '×', '‑': '-', '‐': '-', '​': '' };
const norm = s => String(s ?? '').replace(/[  −→←↑↓▲▼≥≤≈‑‐​]/g, c => SUB[c] ?? c);
const code = ch => { const u = ch.charCodeAt(0); if (u >= 32 && u < 127) return u; if (u >= 160 && u <= 255) return u; return CP[u] || 63; };
const cw = (ch, b) => { const k = code(ch); return (k >= 32 && k <= 255 ? (b ? MW.b : MW.r)[k - 32] : 556) / 1000; };
const tw = (t, s, b, sp) => { t = norm(t); let w = 0; for (const ch of t) w += cw(ch, b); return w * s + (sp || 0) * Math.max(0, t.length - 1); };
function layout(e) {
  // retourne des lignes [{runs:[{t,s,b,c}], w, h}] en tenant compte de la largeur
  const base = { s: e.s || 12, b: !!e.b, c: e.c || '#0F172A' }, runs = (e.runs || [{ t: e.t }]).map(r => Object.assign({}, base, r, { t: norm(e.cap ? String(r.t ?? '').toUpperCase() : r.t) }));
  const lines = [], lh = e.lh || 1.18, sp = e.sp || 0; let cur = [], cw0 = 0;
  const push = () => { const hh = Math.max(...(cur.length ? cur : [base]).map(r => r.s)) * lh; lines.push({ runs: cur, w: cw0, h: hh }); cur = []; cw0 = 0; };
  runs.forEach(r => {
    String(r.t).split('\n').forEach((para, pi) => {
      if (pi > 0) push();
      const words = para.split(/(\s+)/);
      words.forEach(wd => {
        if (!wd) return; const ww = tw(wd, r.s, r.b, sp);
        if (e.wrap !== false && cw0 + ww > e.w + .5 && cw0 > 0 && /\S/.test(wd)) { push(); if (!/\S/.test(wd)) return; }
        if (!cw0 && !/\S/.test(wd)) return;
        const last = cur[cur.length - 1];
        if (last && last.s === r.s && last.b === r.b && last.c === r.c) last.t += wd; else cur.push({ t: wd, s: r.s, b: r.b, c: r.c });
        cw0 += ww;
      });
    });
  });
  if (cur.length || !lines.length) push();
  lines.forEach(l => { const tr = l.runs[l.runs.length - 1]; if (tr) { const t2 = tr.t.replace(/\s+$/, ''); l.w -= tw(tr.t, tr.s, tr.b, sp) - tw(t2, tr.s, tr.b, sp); tr.t = t2; } });
  return { lines, h: lines.reduce((s, l) => s + l.h, 0) };
}
// réduit la taille jusqu'à ce que le texte tienne dans la boîte
function fit(t, w, h, s, b, min = 6, sp = 0) { let z = s; while (z > min && (tw(t, z, b, sp) > w || z * 1.15 > h)) z -= .5; return z; }

/* ---------- couleurs ---------- */
const hx = c => { c = String(c || '#000000').replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); return c.toUpperCase().slice(0, 6); };
const rgb = c => { const h = hx(c); return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]; };
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round((v + (B[i] - v) * t) * 255).toString(16).padStart(2, '0')).join(''); };

/* ---------- géométrie ---------- */
const K = 0.5522847498;
function rrectPath(x, y, w, h, r) { r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); if (!r) return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]; const k = r * K; return [['M', x + r, y], ['L', x + w - r, y], ['C', x + w - r + k, y, x + w, y + r - k, x + w, y + r], ['L', x + w, y + h - r], ['C', x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h], ['L', x + r, y + h], ['C', x + r - k, y + h, x, y + h - r + k, x, y + h - r], ['L', x, y + r], ['C', x, y + r - k, x + r - k, y, x + r, y], ['Z']]; }
function ellPath(x, y, w, h) { const rx = w / 2, ry = h / 2, cx = x + rx, cy = y + ry, kx = rx * K, ky = ry * K; return [['M', cx + rx, cy], ['C', cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry], ['C', cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy], ['C', cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry], ['C', cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy], ['Z']]; }
function arcSeg(cx, cy, r, a0, a1, first) { // angles en radians, sens horaire (y vers le bas)
  const out = []; const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2))), da = (a1 - a0) / n;
  if (first) out.push(['M', cx + r * Math.cos(a0), cy + r * Math.sin(a0)]); else out.push(['L', cx + r * Math.cos(a0), cy + r * Math.sin(a0)]);
  for (let i = 0; i < n; i++) { const s = a0 + i * da, e = s + da, k = 4 / 3 * Math.tan(da / 4); out.push(['C', cx + r * (Math.cos(s) - k * Math.sin(s)), cy + r * (Math.sin(s) + k * Math.cos(s)), cx + r * (Math.cos(e) + k * Math.sin(e)), cy + r * (Math.sin(e) - k * Math.cos(e)), cx + r * Math.cos(e), cy + r * Math.sin(e)]); }
  return out;
}
function ringPath(cx, cy, r0, r1, a0, a1) { return arcSeg(cx, cy, r1, a0, a1, true).concat(arcSeg(cx, cy, r0, a1, a0, false), [['Z']]); }
function smoothPath(pts, t = .18) { if (pts.length < 3) return pts.map((p, i) => [i ? 'L' : 'M', p[0], p[1]]); const d = [['M', pts[0][0], pts[0][1]]]; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; const c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t], c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t]; const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]); c1[1] = Math.max(lo, Math.min(hi, c1[1])); c2[1] = Math.max(lo, Math.min(hi, c2[1])); d.push(['C', c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]]); } return d; }
const bbox = d => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; d.forEach(c => { for (let i = 1; i < c.length; i += 2) { x0 = Math.min(x0, c[i]); x1 = Math.max(x1, c[i]); y0 = Math.min(y0, c[i + 1]); y1 = Math.max(y1, c[i + 1]); } }); return { x: x0, y: y0, w: Math.max(.01, x1 - x0), h: Math.max(.01, y1 - y0) }; };

/* ---------- constructeurs d'éléments ---------- */
const E = {
  rect: (x, y, w, h, f, o = {}) => Object.assign({ k: 'r', x, y, w, h, f }, o),
  rr: (x, y, w, h, r, f, o = {}) => Object.assign({ k: 'r', x, y, w, h, f, r }, o),
  ell: (x, y, w, h, f, o = {}) => Object.assign({ k: 'e', x, y, w, h, f }, o),
  path: (d, o = {}) => Object.assign({ k: 'p', d }, o),
  line: (x1, y1, x2, y2, c, lw = 1, o = {}) => Object.assign({ k: 'p', d: [['M', x1, y1], ['L', x2, y2]], l: c, lw }, o),
  text: (x, y, w, h, t, o = {}) => Object.assign({ k: 't', x, y, w, h, t: Array.isArray(t) ? undefined : t, runs: Array.isArray(t) ? t : undefined }, o)
};

/* ---------- ZIP (stocké) ---------- */
const enc = new TextEncoder();
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const parts = [], cen = []; let off = 0; const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  files.forEach(f => {
    const nb = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, c = crc32(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true); h.setUint32(14, c, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(h.buffer), nb, data);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true); ch.setUint32(16, c, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
    cen.push(new Uint8Array(ch.buffer), nb); off += 30 + nb.length + data.length;
  });
  const cs = cen.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}
const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

/* ---------- PowerPoint ---------- */
function pptx(slides, meta = {}) {
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const HD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', RT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  const grp = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
  const idx = {}; slides.forEach((s, i) => { if (s.id) idx[s.id] = i; });
  const em = v => Math.round(v * EMU);
  const clr = (c, a) => `<a:srgbClr val="${hx(c)}">${a != null && a < 1 ? `<a:alpha val="${Math.max(0, Math.round(a * 100000))}"/>` : ''}</a:srgbClr>`;
  const fillX = e => { if (e.g) { const g = e.g; return `<a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0">${clr(g[0], g.a0 ?? e.a)}</a:gs><a:gs pos="100000">${clr(g[1], g.a1 ?? e.a)}</a:gs></a:gsLst><a:lin ang="${Math.round((g.ang ?? 0) * 60000)}" scaled="0"/></a:gradFill>`; } return e.f ? `<a:solidFill>${clr(e.f, e.a)}</a:solidFill>` : '<a:noFill/>'; };
  const lnX = e => e.l ? `<a:ln w="${em(e.lw || 1)}"${e.cap === 'rnd' ? ' cap="rnd"' : ''}><a:solidFill>${clr(e.l, e.la ?? e.a)}</a:solidFill>${e.dash ? '<a:prstDash val="dash"/>' : ''}<a:round/></a:ln>` : '<a:ln><a:noFill/></a:ln>';
  return function build() {
    const files = [], N = slides.length;
    slides.forEach((sl, si) => {
      const rels = [{ id: 'rId1', t: RT + 'slideLayout', target: '../slideLayouts/slideLayout1.xml' }]; let rn = 2;
      const link = e => { if (e.link == null) return ''; let id; if (typeof e.link === 'string' && /^https?:/.test(e.link)) { id = 'rId' + rn++; rels.push({ id, t: RT + 'hyperlink', target: e.link, ext: true }); return `<a:hlinkClick r:id="${id}"/>`; } const ti = typeof e.link === 'number' ? e.link : idx[e.link]; if (ti == null || ti === si) return ''; id = 'rId' + rn++; rels.push({ id, t: RT + 'slide', target: `slide${ti + 1}.xml` }); return `<a:hlinkClick r:id="${id}" action="ppaction://hlinksldjump"/>`; };
      let id = 2;
      const shape = e => {
        const nm = (e.name || (e.k === 't' ? 'Texte' : 'Forme')) + ' ' + id, hl = link(e);
        if (e.k === 'r' || e.k === 'e') {
          const geo = e.k === 'e' ? '<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>' : e.r ? `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ${Math.round(Math.min(50000, e.r / Math.max(.1, Math.min(e.w, e.h)) * 100000))}"/></a:avLst></a:prstGeom>` : '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>';
          return `<p:sp><p:nvSpPr><p:cNvPr id="${id++}" name="${xe(nm)}">${hl}</p:cNvPr><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm${e.rot ? ` rot="${Math.round(e.rot * 60000)}"` : ''}><a:off x="${em(e.x)}" y="${em(e.y)}"/><a:ext cx="${Math.max(1, em(e.w))}" cy="${Math.max(1, em(e.h))}"/></a:xfrm>${geo}${fillX(e)}${lnX(e)}</p:spPr></p:sp>`;
        }
        if (e.k === 'p') {
          const b = bbox(e.d), sx = v => Math.round((v - b.x) * EMU), sy = v => Math.round((v - b.y) * EMU);
          const cmds = e.d.map(c => c[0] === 'M' ? `<a:moveTo><a:pt x="${sx(c[1])}" y="${sy(c[2])}"/></a:moveTo>` : c[0] === 'L' ? `<a:lnTo><a:pt x="${sx(c[1])}" y="${sy(c[2])}"/></a:lnTo>` : c[0] === 'C' ? `<a:cubicBezTo><a:pt x="${sx(c[1])}" y="${sy(c[2])}"/><a:pt x="${sx(c[3])}" y="${sy(c[4])}"/><a:pt x="${sx(c[5])}" y="${sy(c[6])}"/></a:cubicBezTo>` : '<a:close/>').join('');
          return `<p:sp><p:nvSpPr><p:cNvPr id="${id++}" name="${xe(nm)}">${hl}</p:cNvPr><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${em(b.x)}" y="${em(b.y)}"/><a:ext cx="${Math.max(1, em(b.w))}" cy="${Math.max(1, em(b.h))}"/></a:xfrm><a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${Math.max(1, em(b.w))}" h="${Math.max(1, em(b.h))}"${e.f || e.g ? '' : ' fill="none"'}>${cmds}</a:path></a:pathLst></a:custGeom>${fillX(e)}${lnX(e)}</p:spPr></p:sp>`;
        }
        // texte
        const base = { s: e.s || 12, b: !!e.b, c: e.c || '#0F172A' }, runs = (e.runs || [{ t: e.t }]).map(r => Object.assign({}, base, r));
        const paras = [[]]; runs.forEach(r => { String(e.cap ? String(r.t ?? '').toUpperCase() : r.t ?? '').split('\n').forEach((part, i) => { if (i) paras.push([]); if (part) paras[paras.length - 1].push(Object.assign({}, r, { t: part })); }); });
        const algn = e.a === 'c' ? 'ctr' : e.a === 'r' ? 'r' : 'l';
        const rp = r => `<a:rPr lang="fr-FR" sz="${Math.round(r.s * 100)}" b="${r.b ? 1 : 0}"${e.sp ? ` spc="${Math.round(e.sp * 100)}"` : ''} dirty="0"><a:solidFill>${clr(r.c, r.a ?? e.ta)}</a:solidFill><a:latin typeface="Arial"/><a:cs typeface="Arial"/></a:rPr>`;
        const px = paras.map(pr => `<a:p><a:pPr algn="${algn}"><a:lnSpc><a:spcPct val="${Math.round((e.lh || 1.18) * 84000)}"/></a:lnSpc><a:buNone/></a:pPr>${pr.map(r => `<a:r>${rp(r)}<a:t>${xe(r.t)}</a:t></a:r>`).join('')}<a:endParaRPr lang="fr-FR" sz="${Math.round(base.s * 100)}" dirty="0"/></a:p>`).join('');
        return `<p:sp><p:nvSpPr><p:cNvPr id="${id++}" name="${xe(nm)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${em(e.x)}" y="${em(e.y)}"/><a:ext cx="${Math.max(1, em(e.w))}" cy="${Math.max(1, em(e.h))}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="${e.wrap === false ? 'none' : 'square'}" lIns="0" tIns="0" rIns="0" bIns="0" anchor="${e.v === 'm' ? 'ctr' : e.v === 'b' ? 'b' : 't'}" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>${px}</p:txBody></p:sp>`;
      };
      const els2 = []; sl.els.forEach(e => { if (!e) return; if (e.k === 't' && e.link != null) { const l2 = e.link; e = Object.assign({}, e); delete e.link; els2.push(e, { k: 'r', x: e.x, y: e.y, w: e.w, h: e.h, f: '#FFFFFF', a: 0, link: l2, name: 'Lien' }); } else els2.push(e); });
      const body = els2.filter(e => e && !(e.k !== 't' && e.k !== 'p' && (e.w <= 0 || e.h <= 0))).map(shape).join('');
      const bg = sl.bg ? `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="${hx(sl.bg)}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>` : '';
      files.push({ name: `ppt/slides/slide${si + 1}.xml`, data: HD + `<p:sld ${NS}><p:cSld>${bg}<p:spTree>${grp}${body}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>${sl.trans !== false ? '<p:transition spd="med"><p:fade/></p:transition>' : ''}</p:sld>` });
      rels.push({ id: 'rId' + rn++, t: RT + 'notesSlide', target: `../notesSlides/notesSlide${si + 1}.xml` });
      files.push({ name: `ppt/slides/_rels/slide${si + 1}.xml.rels`, data: HD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.map(r => `<Relationship Id="${r.id}" Type="${r.t}" Target="${xe(r.target)}"${r.ext ? ' TargetMode="External"' : ''}/>`).join('')}</Relationships>` });
      const notes = String(sl.notes || '').split('\n').map(t => `<a:p><a:r><a:rPr lang="fr-FR" dirty="0"/><a:t>${xe(t)}</a:t></a:r></a:p>`).join('') || '<a:p><a:endParaRPr lang="fr-FR"/></a:p>';
      files.push({ name: `ppt/notesSlides/notesSlide${si + 1}.xml`, data: HD + `<p:notes ${NS}><p:cSld><p:spTree>${grp}<p:sp><p:nvSpPr><p:cNvPr id="2" name="Image de la diapositive"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>${notes}</p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>` });
      files.push({ name: `ppt/notesSlides/_rels/notesSlide${si + 1}.xml.rels`, data: HD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}notesMaster" Target="../notesMasters/notesMaster1.xml"/><Relationship Id="rId2" Type="${RT}slide" Target="../slides/slide${si + 1}.xml"/></Relationships>` });
    });
    const theme = nm => HD + `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="${nm}"><a:themeElements><a:clrScheme name="Eunomia"><a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="0B1020"/></a:dk2><a:lt2><a:srgbClr val="F5F6FA"/></a:lt2><a:accent1><a:srgbClr val="${hx(meta.accent || '#5B5BF6')}"/></a:accent1><a:accent2><a:srgbClr val="${hx(meta.accent2 || '#06B6D4')}"/></a:accent2><a:accent3><a:srgbClr val="10B981"/></a:accent3><a:accent4><a:srgbClr val="F59E0B"/></a:accent4><a:accent5><a:srgbClr val="F43F5E"/></a:accent5><a:accent6><a:srgbClr val="8B5CF6"/></a:accent6><a:hlink><a:srgbClr val="${hx(meta.accent || '#5B5BF6')}"/></a:hlink><a:folHlink><a:srgbClr val="${hx(meta.accent || '#5B5BF6')}"/></a:folHlink></a:clrScheme><a:fontScheme name="Eunomia"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Eunomia"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;
    const clrMap = '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';
    const ov = (p, t) => `<Override PartName="${p}" ContentType="application/vnd.openxmlformats-officedocument.${t}"/>`;
    files.push({ name: '[Content_Types].xml', data: HD + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ov('/ppt/presentation.xml', 'presentationml.presentation.main+xml')}${ov('/ppt/slideMasters/slideMaster1.xml', 'presentationml.slideMaster+xml')}${ov('/ppt/slideLayouts/slideLayout1.xml', 'presentationml.slideLayout+xml')}${ov('/ppt/notesMasters/notesMaster1.xml', 'presentationml.notesMaster+xml')}${ov('/ppt/theme/theme1.xml', 'theme+xml')}${ov('/ppt/theme/theme2.xml', 'theme+xml')}${ov('/ppt/presProps.xml', 'presentationml.presProps+xml')}${ov('/ppt/viewProps.xml', 'presentationml.viewProps+xml')}${ov('/ppt/tableStyles.xml', 'presentationml.tableStyles+xml')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${ov('/docProps/app.xml', 'extended-properties+xml')}${slides.map((_, i) => ov(`/ppt/slides/slide${i + 1}.xml`, 'presentationml.slide+xml') + ov(`/ppt/notesSlides/notesSlide${i + 1}.xml`, 'presentationml.notesSlide+xml')).join('')}</Types>` });
    files.push({ name: '_rels/.rels', data: HD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${RT}extended-properties" Target="docProps/app.xml"/></Relationships>` });
    files.push({ name: 'docProps/core.xml', data: HD + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(meta.title || 'Eunomia HR')}</dc:title><dc:creator>${xe(meta.author || 'Eunomia HR')}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>` });
    files.push({ name: 'docProps/app.xml', data: HD + `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Eunomia HR</Application><Slides>${N}</Slides><Notes>${N}</Notes></Properties>` });
    files.push({ name: 'ppt/presentation.xml', data: HD + `<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:notesMasterIdLst><p:notesMasterId r:id="rId${N + 6}"/></p:notesMasterIdLst><p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:lvl1pPr><a:defRPr lang="fr-FR"/></a:lvl1pPr></p:defaultTextStyle></p:presentation>` });
    files.push({ name: 'ppt/_rels/presentation.xml.rels', data: HD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}slideMaster" Target="slideMasters/slideMaster1.xml"/>${slides.map((_, i) => `<Relationship Id="rId${i + 2}" Type="${RT}slide" Target="slides/slide${i + 1}.xml"/>`).join('')}<Relationship Id="rId${N + 2}" Type="${RT}presProps" Target="presProps.xml"/><Relationship Id="rId${N + 3}" Type="${RT}viewProps" Target="viewProps.xml"/><Relationship Id="rId${N + 4}" Type="${RT}theme" Target="theme/theme1.xml"/><Relationship Id="rId${N + 5}" Type="${RT}tableStyles" Target="tableStyles.xml"/><Relationship Id="rId${N + 6}" Type="${RT}notesMaster" Target="notesMasters/notesMaster1.xml"/></Relationships>` });
    files.push({ name: 'ppt/presProps.xml', data: HD + `<p:presentationPr ${NS}/>` });
    files.push({ name: 'ppt/viewProps.xml', data: HD + `<p:viewPr ${NS}><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="80000"/></p:normalViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>` });
    files.push({ name: 'ppt/tableStyles.xml', data: HD + '<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>' });
    files.push({ name: 'ppt/slideMasters/slideMaster1.xml', data: HD + `<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${grp}</p:spTree></p:cSld>${clrMap}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="3200"><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="1800"><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>` });
    files.push({ name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: HD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="${RT}theme" Target="../theme/theme1.xml"/></Relationships>` });
    files.push({ name: 'ppt/slideLayouts/slideLayout1.xml', data: HD + `<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Vide"><p:spTree>${grp}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>` });
    files.push({ name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: HD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>` });
    files.push({ name: 'ppt/theme/theme1.xml', data: theme('Eunomia') });
    files.push({ name: 'ppt/theme/theme2.xml', data: theme('Eunomia notes') });
    files.push({ name: 'ppt/notesMasters/notesMaster1.xml', data: HD + `<p:notesMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${grp}<p:sp><p:nvSpPr><p:cNvPr id="2" name="Image"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg" idx="2"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="381000" y="685800"/><a:ext cx="6096000" cy="3429000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln w="12700"><a:solidFill><a:prstClr val="black"/></a:solidFill></a:ln></p:spPr></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" sz="quarter" idx="3"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="4343400"/><a:ext cx="5486400" cy="4114800"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="fr-FR"/></a:p></p:txBody></p:sp></p:spTree></p:cSld>${clrMap}<p:notesStyle><a:lvl1pPr marL="0" algn="l"><a:defRPr sz="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:notesStyle></p:notesMaster>` });
    files.push({ name: 'ppt/notesMasters/_rels/notesMaster1.xml.rels', data: HD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}theme" Target="../theme/theme2.xml"/></Relationships>` });
    return zip(files);
  };
}

/* ---------- PDF ---------- */
function pdf(slides, opt) {
  const PW = (opt && opt.w) || W, PH = (opt && opt.h) || H;
  const idx = {}; slides.forEach((s, i) => { if (s.id) idx[s.id] = i; });
  const objs = [], add = s => { objs.push(s); return objs.length; };
  const alphas = {}, grads = []; let gi = 0;
  const f2 = v => (Math.round(v * 100) / 100).toString();
  const Y = y => PH - y;
  const esc = s => { let o = ''; for (const ch of norm(s)) { const k = code(ch); if (k === 40 || k === 41 || k === 92) o += '\\' + ch; else if (k < 128) o += ch; else o += '\\' + k.toString(8).padStart(3, '0'); } return o; };
  const pathOps = d => d.map(c => c[0] === 'M' ? `${f2(c[1])} ${f2(Y(c[2]))} m` : c[0] === 'L' ? `${f2(c[1])} ${f2(Y(c[2]))} l` : c[0] === 'C' ? `${f2(c[1])} ${f2(Y(c[2]))} ${f2(c[3])} ${f2(Y(c[4]))} ${f2(c[5])} ${f2(Y(c[6]))} c` : 'h').join('\n');
  const gs = a => { const k = 'A' + Math.round(a * 100); alphas[k] = a; return `/${k} gs`; };
  const pages = [];
  slides.forEach((sl, si) => {
    const ops = [], annots = [];
    if (sl.bg) { const [r, g, b] = rgb(sl.bg); ops.push(`${f2(r)} ${f2(g)} ${f2(b)} rg 0 0 ${PW} ${PH} re f`); }
    const addLink = (e, bx) => { if (e.link == null) return; const ti = typeof e.link === 'number' ? e.link : idx[e.link]; const rect = `[${f2(bx.x)} ${f2(Y(bx.y + bx.h))} ${f2(bx.x + bx.w)} ${f2(Y(bx.y))}]`; if (typeof e.link === 'string' && /^https?:/.test(e.link)) annots.push({ rect, uri: e.link }); else if (ti != null && ti !== si) annots.push({ rect, dest: ti }); };
    sl.els.forEach(e => {
      if (!e || e.scr) return;
      if (e.k === 'r' || e.k === 'e' || e.k === 'p') {
        if ((e.k !== 'p') && (e.w <= 0 || e.h <= 0)) return;
        const d = e.k === 'r' ? rrectPath(e.x, e.y, e.w, e.h, e.r) : e.k === 'e' ? ellPath(e.x, e.y, e.w, e.h) : e.d;
        const hasF = !!(e.f || e.g) && e.a !== 0, hasL = !!e.l; if (!hasF && !hasL) { addLink(e, e.k === 'p' ? bbox(d) : e); return; }
        ops.push('q');
        if (e.a != null && e.a < 1) ops.push(gs(e.a));
        if (e.g) { const b = bbox(d), ang = (e.g.ang || 0) * Math.PI / 180, cx = b.x + b.w / 2, cy = b.y + b.h / 2, L2 = Math.abs(b.w * Math.cos(ang)) / 2 + Math.abs(b.h * Math.sin(ang)) / 2; const x0 = cx - Math.cos(ang) * L2, y0 = cy - Math.sin(ang) * L2, x1 = cx + Math.cos(ang) * L2, y1 = cy + Math.sin(ang) * L2; const ga = e.g.a0 != null || e.g.a1 != null ? ((e.g.a0 ?? 1) + (e.g.a1 ?? 1)) / 2 : null; if (ga != null && ga < 1) ops.push(gs(ga * (e.a ?? 1))); const c0 = e.g.a0 === 0 ? mix(e.g[1], sl.bg || '#FFFFFF', .85) : e.g[0], c1 = e.g.a1 === 0 ? mix(e.g[0], sl.bg || '#FFFFFF', .85) : e.g[1]; const p = 'G' + (gi++); grads.push({ p, c0, c1, co: [x0, Y(y0), x1, Y(y1)] }); ops.push(`/Pattern cs /${p} scn`); }
        else if (hasF) { const [r, g, b] = rgb(e.f); ops.push(`${f2(r)} ${f2(g)} ${f2(b)} rg`); }
        if (hasL) { const [r, g, b] = rgb(e.l); ops.push(`${f2(r)} ${f2(g)} ${f2(b)} RG ${f2(e.lw || 1)} w ${e.cap === 'rnd' ? '1 J ' : ''}1 j${e.dash ? ' [3 3] 0 d' : ''}`); if (e.la != null && e.la < 1 && !(e.a != null && e.a < 1)) ops.push(`/S${Math.round(e.la * 100)} gs`), alphas['S' + Math.round(e.la * 100)] = { CA: e.la }; }
        ops.push(pathOps(d), hasF && hasL ? 'B' : hasF ? 'f' : 'S', 'Q');
        addLink(e, e.k === 'p' ? bbox(d) : e);
        return;
      }
      if (e.k === 't') {
        const L = layout(e); let y = e.y + (e.v === 'm' ? (e.h - L.h) / 2 : e.v === 'b' ? e.h - L.h : 0);
        ops.push('q'); if (e.ta != null && e.ta < 1) ops.push(gs(e.ta));
        if (e.sp) ops.push(`${f2(e.sp)} Tc`);
        L.lines.forEach(l => { const mx = Math.max(...l.runs.map(r => r.s), e.s || 12); const base = y + (l.h - mx * 1.18) / 2 + mx * .93; let x = e.a === 'c' ? e.x + (e.w - l.w) / 2 : e.a === 'r' ? e.x + e.w - l.w : e.x;
          l.runs.forEach(r => { const [cr, cg, cb] = rgb(r.c); ops.push(`BT /${r.b ? 'F2' : 'F1'} ${f2(r.s)} Tf ${f2(cr)} ${f2(cg)} ${f2(cb)} rg ${f2(x)} ${f2(Y(base))} Td (${esc(r.t)}) Tj ET`); x += tw(r.t, r.s, r.b, e.sp); });
          y += l.h; });
        ops.push('Q'); addLink(e, e);
      }
    });
    pages.push({ ops: ops.join('\n'), annots });
  });
  // objets : 1 catalogue, 2 pages, 3-4 polices, puis ressources, pages
  add('<< /Type /Catalog /Pages 2 0 R /PageMode /UseNone >>'); add('PAGES');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const gsDict = Object.entries(alphas).map(([k, a]) => typeof a === 'object' ? `/${k} << /Type /ExtGState /CA ${f2(a.CA)} >>` : `/${k} << /Type /ExtGState /ca ${f2(a)} /CA ${f2(a)} >>`).join(' ');
  const patDict = grads.map(g => { const [r0, g0, b0] = rgb(g.c0), [r1, g1, b1] = rgb(g.c1); const sh = add(`<< /ShadingType 2 /ColorSpace /DeviceRGB /Coords [${g.co.map(f2).join(' ')}] /Function << /FunctionType 2 /Domain [0 1] /C0 [${f2(r0)} ${f2(g0)} ${f2(b0)}] /C1 [${f2(r1)} ${f2(g1)} ${f2(b1)}] /N 1 >> /Extend [true true] >>`); const pt = add(`<< /Type /Pattern /PatternType 2 /Shading ${sh} 0 R >>`); return `/${g.p} ${pt} 0 R`; }).join(' ');
  const res = add(`<< /Font << /F1 3 0 R /F2 4 0 R >> /ExtGState << ${gsDict} >> /Pattern << ${patDict} >> >>`);
  const pageIds = pages.map(() => 0);
  const firstPage = objs.length + 1; // réservation : chaque page = 2 objets (contenu, page) + annotations
  const plan = []; let nid = firstPage; pages.forEach(p => { const c = nid++, pg = nid++; const an = p.annots.map(() => nid++); plan.push({ c, pg, an }); });
  plan.forEach((pl, i) => pageIds[i] = pl.pg);
  pages.forEach((p, i) => { const pl = plan[i]; const data = p.ops; objs[pl.c - 1] = `<< /Length ${enc.encode(data).length} >>\nstream\n${data}\nendstream`; objs[pl.pg - 1] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources ${res} 0 R /Contents ${pl.c} 0 R${pl.an.length ? ` /Annots [${pl.an.map(a => a + ' 0 R').join(' ')}]` : ''} >>`; p.annots.forEach((a, j) => { objs[pl.an[j] - 1] = a.uri ? `<< /Type /Annot /Subtype /Link /Rect ${a.rect} /Border [0 0 0] /A << /S /URI /URI (${a.uri}) >> >>` : `<< /Type /Annot /Subtype /Link /Rect ${a.rect} /Border [0 0 0] /Dest [PAGE${a.dest} /Fit] >>`; }); });
  for (let i = 0; i < objs.length; i++) if (objs[i] === undefined) objs[i] = 'null';
  objs[1] = `<< /Type /Pages /Kids [${pageIds.map(x => x + ' 0 R').join(' ')}] /Count ${pageIds.length} >>`;
  for (let i = 0; i < objs.length; i++) objs[i] = objs[i].replace(/PAGE(\d+)/g, (m, k) => pageIds[+k] + ' 0 R');
  // sérialisation en octets (latin-1 pour les flux)
  const chunks = []; let len = 0; const offs = [];
  const put = s => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; chunks.push(b); len += b.length; };
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  objs.forEach((o, i) => { offs.push(len); put(`${i + 1} 0 obj\n${o}\nendobj\n`); });
  const xref = len; put(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(chunks, { type: 'application/pdf' });
}

window.__EUN_DECK = { W, H, E, tw, fit, layout, mix, rgb, rrectPath, ellPath, ringPath, arcSeg, smoothPath, bbox, pptx: (slides, meta) => pptx(slides, meta)(), pdf, zip, version: '1.0' };
})();

/* Eunomia HR · charte « Aurora » des présentations et bibliothèque de visuels */
(function () {
'use strict';
const X = window.__EUN_DECK; if (!X || X.Deck) return;
const { E, tw, fit, mix, ringPath, smoothPath, arcSeg } = X;
const C = { INK: '#13233F', INK2: '#1B2F52', INK3: '#2A4069', BG: '#FFFFFF', CARD: '#FFFFFF', BRD: '#E1E5EB', TX: '#111827', TX2: '#374151', MUT: '#6B7280', MUT2: '#9CA3AF', TRK: '#F1F3F6', POS: '#2E7D4F', NEG: '#B42318', AMB: '#B7791F', WHITE: '#FFFFFF', GOLD: '#A8843F' };
const PAL = ['#13233F', '#5C7699', '#A9B8CC', '#A8843F', '#6B7280', '#3F6B5E', '#D5DCE6', '#7A5C2E', '#9CA3AF', '#334E7A'];
const nf = (v, d = 0) => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (v, d = 1) => v == null || isNaN(v) ? '—' : nf(v, d) + ' %';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tri = (x, y, s, up, c) => E.path(up ? [['M', x, y + s], ['L', x + s / 2, y], ['L', x + s, y + s], ['Z']] : [['M', x, y], ['L', x + s, y], ['L', x + s / 2, y + s], ['Z']], { f: c });
const chev = (x, y, s, c, lw = 1.4) => E.path([['M', x, y], ['L', x + s * .55, y + s / 2], ['L', x, y + s]], { l: c, lw, cap: 'rnd' });
const house = (x, y, s, c) => E.path([['M', x, y + s * .45], ['L', x + s / 2, y], ['L', x + s, y + s * .45], ['L', x + s * .85, y + s * .45], ['L', x + s * .85, y + s], ['L', x + s * .15, y + s], ['L', x + s * .15, y + s * .45], ['Z']], { f: c });
const niceStep = v => { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
const niceScale = (lo, hi, n = 4, int) => { let st = niceStep((hi - lo) / n || 1); if (int) st = Math.max(1, Math.ceil(st)); const a = Math.floor(lo / st) * st; let b = Math.ceil(hi / st) * st; if (b <= a) b = a + st; return { lo: a, hi: b, st, n: Math.round((b - a) / st) }; };
const niceMax = v => { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };

/* ---------------- briques ---------------- */
const card = (x, y, w, h, o = {}) => { const els = [E.rr(x, y, w, h, 3, o.dark ? C.INK2 : C.CARD, { l: o.dark ? C.INK3 : C.BRD, lw: .6, link: o.link })];
  if (o.title) els.push(E.text(x + 16, y + 13, w - 32 - (o.tag ? 90 : 0), 14, o.title, { s: 9.5, b: true, c: o.dark ? C.WHITE : C.TX }));
  if (o.sub) els.push(E.text(x + 16, y + 28, w - 32, 11, o.sub, { s: 7.2, c: o.dark ? C.MUT2 : C.MUT }));
  if (o.tag) { const tw0 = tw(String(o.tag).toUpperCase(), 6.8, true, .3) + 18; els.push(E.rr(x + w - 16 - tw0, y + 12, tw0, 15, 2, o.tagc || o.acc || PAL[0], { a: .12 }), E.text(x + w - 16 - tw0, y + 12, tw0, 15, o.tag, { s: 6.8, b: true, c: o.tagc || o.acc || PAL[0], a: 'c', v: 'm', cap: true, sp: .3 })); }
  if (o.link != null) els.push(chev(x + w - 18, y + h - 18, 7, o.dark ? C.MUT2 : C.MUT2, 1.2));
  return els; };
const pill = (x, y, t, c, o = {}) => { const s = o.s || 7, w = tw(o.cap !== false ? String(t).toUpperCase() : t, s, true, o.sp ?? .3) + (o.pad || 14) + 2, h = o.h || 15; return { w, els: [E.rr(x, y, w, h, 2, c, { a: o.a ?? 1, link: o.link }), E.text(x, y, w, h, t, { s, b: true, c: o.tc || C.WHITE, a: 'c', v: 'm', cap: o.cap !== false, sp: o.sp ?? .3, link: o.link })] }; };
const delta = (x, y, v, o = {}) => { if (v == null || isNaN(v)) return { w: 0, els: [] }; const good = o.inverse ? v <= 0 : v >= 0, c = v === 0 ? C.MUT : good ? C.POS : C.NEG, t = (v > 0 ? '+' : v < 0 ? '-' : '') + (o.fmt ? o.fmt(Math.abs(v)) : nf(Math.abs(v), o.d || 0)) + (o.unit || ''), s = o.s || 7.2, w = tw(t, s, true) + 22; return { w, els: [E.rr(x, y, w, 15, 2, c, { a: .1 }), v === 0 ? E.rect(x + 7, y + 6.8, 6, 1.4, c) : tri(x + 7, y + 4.5, 6, v > 0, c), E.text(x + 15, y, w - 18, 15, t, { s, b: true, c, v: 'm' })] }; };
function spark(x, y, w, h, vals, c, o = {}) { const v = vals.filter(z => z != null); if (v.length < 2) return []; const hi = Math.max(...v), rg = Math.max(hi - Math.min(...v), Math.abs(hi) * .12, 1e-9), lo = Math.min(...v) - (rg - (hi - Math.min(...v))) / 2; const pts = vals.map((z, i) => [x + i / (vals.length - 1) * w, y + h - ((z ?? lo) - lo) / rg * h * .9 - h * .05]); const line = smoothPath(pts); const area = line.concat([['L', x + w, y + h], ['L', x, y + h], ['Z']]); const lp = pts[pts.length - 1]; return [E.path(area, { g: Object.assign([c, c], { ang: 90, a0: o.dark ? .35 : .22, a1: 0 }) }), E.path(line, { l: c, lw: 1.6, cap: 'rnd' }), E.ell(lp[0] - 2.6, lp[1] - 2.6, 5.2, 5.2, c, { l: o.dark ? C.INK2 : C.WHITE, lw: 1.2 })]; }
function kpi(x, y, w, h, o) {
  const els = card(x, y, w, h, { link: o.link, dark: o.dark });
  els.push(E.text(x + 16, y + 14, w - 32, 10, o.label, { s: 6.8, b: true, c: o.dark ? C.MUT2 : C.MUT, cap: true, sp: .4 }));
  const vs = fit(String(o.value), w - 32 - (o.unit ? tw(o.unit, 11, true) + 4 : 0), 34, o.vs || (h > 96 ? 30 : 24), true, 12);
  els.push(E.text(x + 16, y + 27, w - 32, vs * 1.25, [{ t: String(o.value), s: vs, b: true, c: o.dark ? C.WHITE : (o.vc || C.TX) }].concat(o.unit ? [{ t: ' ' + o.unit, s: Math.max(8, vs * .42), b: true, c: o.dark ? C.MUT2 : C.MUT }] : []), { wrap: false }));
  let dy = y + 30 + vs * 1.2;
  if (o.delta != null) { const d = delta(x + 16, dy, o.delta, o.deltaOpt || {}); els.push(...d.els); if (o.vs2) els.push(E.text(x + 22 + d.w, dy, w - 40 - d.w, 15, o.vs2, { s: 6.8, c: o.dark ? C.MUT2 : C.MUT, v: 'm' })); dy += 19; }
  else if (o.vs2) { els.push(E.text(x + 16, dy, w - 32, 12, o.vs2, { s: 7, c: o.dark ? C.MUT2 : C.MUT })); dy += 15; }
  if (o.spark && h - (dy - y) > 24) els.push(...spark(x + 16, Math.max(dy + 4, y + h - 34), w - 32, Math.min(24, y + h - 12 - Math.max(dy + 4, y + h - 34)), o.spark, o.c || PAL[0], { dark: o.dark }));
  if (o.bar != null) { const by = y + h - 18; els.push(E.rect(x + 16, by + 1, w - 32, 3, o.dark ? C.INK3 : C.TRK), E.rect(x + 16, by + 1, Math.max(3, (w - 32) * clamp(o.bar, 0, 1)), 3, o.dark ? C.GOLD : PAL[0])); }
  return els;
}
function legend(x, y, items, o = {}) { const els = []; let lx = x, ly = y; items.forEach(it => { const t = it.n + (it.v != null ? '  ' + it.v : ''), w = tw(t, 7, false) + 22; if (o.maxW && lx + w > x + o.maxW) { lx = x; ly += 13; } els.push(E.rr(lx, ly + 2, 8, 8, 2.5, it.c), E.text(lx + 12, ly, w, 12, t, { s: 7, c: o.dark ? C.MUT2 : C.MUT })); lx += w + 6; }); return els; }
function axisY(x, y, w, h, max, o = {}) { const els = [], n = o.n || 4, dec = o.st != null && o.st < 1 ? 1 : 0; for (let i = 0; i <= n; i++) { const yy = y + h - h * i / n; els.push(E.line(x, yy, x + w, yy, o.dark ? '#FFFFFF' : '#94A3B8', i ? .5 : .8, { la: i ? (o.dark ? .08 : .25) : (o.dark ? .2 : .6), dash: i > 0 })); if (o.labels !== false) els.push(E.text(x - 34, yy - 5, 30, 10, o.fmt ? o.fmt(max * i / n) : nf(max * i / n, dec), { s: 6.3, c: o.dark ? C.MUT2 : C.MUT2, a: 'r' })); } return els; }
function lineChart(x, y, w, h, o) {
  const cats = o.cats, S = o.series, els = []; const lg = S.length > 1 || o.legend; if (lg) els.push(...legend(x, y, S.map(s => ({ n: s.n, c: s.c })), { dark: o.dark }));
  const top = y + (lg ? 18 : 6), px = x + 34, pw = w - 34 - (o.endPad ?? 30), ph = h - (top - y) - 18; const all = S.flatMap(s => s.v.filter(v => v != null)).concat(o.band ? [o.band.v] : []), mn = Math.min(...all), mxv = Math.max(...all), isInt = all.every(v => Math.abs(v - Math.round(v)) < 1e-9); let sc; if (o.zero === false) { const r = Math.max(mxv - mn, Math.abs(mxv) * .04, isInt ? 4 : 1e-6); sc = niceScale(Math.max(0, mn - r * .35), mxv + r * .25, 4, isInt); } else sc = niceScale(0, mxv * 1.08 || 1, 4, isInt && mxv > 4); const lo = sc.lo, hi = sc.hi, dec = sc.st < 1 ? 1 : 0;
  const yv = v => top + ph - (v - lo) / ((hi - lo) || 1) * ph, xv = i => px + (cats.length === 1 ? pw / 2 : i / (cats.length - 1) * pw);
  for (let i = 0; i <= sc.n; i++) { const yy = top + ph - ph * i / sc.n, tv = lo + sc.st * i; els.push(E.line(px, yy, px + pw, yy, o.dark ? '#FFFFFF' : '#94A3B8', .5, { la: i ? (o.dark ? .08 : .22) : (o.dark ? .25 : .55), dash: i > 0 }), E.text(x, yy - 5, 30, 10, o.fmt ? o.fmt(tv) : nf(tv, dec), { s: 6.3, c: C.MUT2, a: 'r' })); }
  const step = Math.ceil(cats.length / (o.maxLabels || 12)); cats.forEach((c, i) => { if (i % step === 0 || i === cats.length - 1) els.push(E.text(xv(i) - 22, top + ph + 5, 44, 10, c, { s: 6.3, c: C.MUT2, a: 'c' })); });
  if (o.band) { const yy = yv(o.band.v); els.push(E.line(px, yy, px + pw, yy, o.band.c || C.NEG, 1, { dash: true }), E.text(px + pw - 120, yy - 12, 120, 10, o.band.l, { s: 6.5, b: true, c: o.band.c || C.NEG, a: 'r' })); }
  S.forEach((s, si) => { const pts = s.v.map((v, i) => v == null ? null : [xv(i), yv(v)]).filter(Boolean); if (!pts.length) return; const line = smoothPath(pts, o.tension ?? .12);
    if (o.area !== false && si === 0) els.push(E.path(line.concat([['L', pts[pts.length - 1][0], top + ph], ['L', pts[0][0], top + ph], ['Z']]), { g: Object.assign([s.c, s.c], { ang: 90, a0: o.dark ? .4 : .26, a1: 0 }) }));
    els.push(E.path(line, { l: s.c, lw: si === 0 ? 2.4 : 1.6, cap: 'rnd', dash: s.dash }));
    if (o.dots) pts.forEach(p => els.push(E.ell(p[0] - 2, p[1] - 2, 4, 4, o.dark ? C.INK2 : C.WHITE, { l: s.c, lw: 1.2 })));
    const lp = pts[pts.length - 1]; els.push(E.ell(lp[0] - 7, lp[1] - 7, 14, 14, s.c, { a: .18 }), E.ell(lp[0] - 3.5, lp[1] - 3.5, 7, 7, s.c, { l: o.dark ? C.INK2 : C.WHITE, lw: 1.5 }));
    if (o.endLabel !== false && si === 0) { const t = o.fmt ? o.fmt(s.v[s.v.length - 1]) : nf(s.v[s.v.length - 1]), bw = tw(t, 7.5, true) + 12; const bx = Math.min(lp[0] - bw / 2, x + w - bw), by = lp[1] - 24 < top - 4 ? lp[1] + 9 : lp[1] - 24; els.push(E.rr(bx, by, bw, 15, 4, s.c), E.text(bx, by, bw, 15, t, { s: 7.5, b: true, c: C.WHITE, a: 'c', v: 'm' })); }
    if (o.peak && si === 0) { const vv = s.v.map(v => v ?? -1e9), mi = vv.indexOf(Math.max(...vv)); if (mi > 0 && mi < s.v.length - 1 && Math.max(...vv) > s.v[s.v.length - 1]) { const p = [xv(mi), yv(s.v[mi])]; els.push(E.ell(p[0] - 3, p[1] - 3, 6, 6, C.WHITE, { l: s.c, lw: 1.4 }), E.text(p[0] - 40, p[1] - 15, 80, 10, L('Pic ', 'Peak ', 'Spitze ') + (o.fmt ? o.fmt(s.v[mi]) : nf(s.v[mi])), { s: 6.5, b: true, c: s.c, a: 'c' })); } }
  });
  return els;
}
function colChart(x, y, w, h, o) {
  const cats = o.cats, S = o.series, stack = !!o.stack, els = []; const lg = S.length > 1 || o.legend; if (lg) els.push(...legend(x, y, S.map(s => ({ n: s.n, c: s.c })), { dark: o.dark, maxW: w }));
  const top = y + (lg ? 20 : 8), px = x + (o.axis === false ? 0 : 34), pw = w - (px - x), ph = h - (top - y) - 18;
  const tot = cats.map((_, i) => S.reduce((s, z) => s + (z.v[i] || 0), 0)), raw = Math.max(1e-9, ...(stack ? tot : S.flatMap(s => s.v.map(v => v || 0)))), isInt = S.every(s => s.v.every(v => v == null || Math.abs(v - Math.round(v)) < 1e-9)), sc = niceScale(0, raw * 1.08, 4, isInt && raw > 4), mx = sc.hi;
  if (o.axis !== false) els.push(...axisY(px, top, pw, ph, mx, { fmt: o.fmtAxis || o.fmt, dark: o.dark, n: sc.n, st: sc.st })); else els.push(E.line(px, top + ph, px + pw, top + ph, '#94A3B8', .8, { la: .6 }));
  const gw = pw / Math.max(1, cats.length), bw = stack ? Math.min(28, gw * .56) : Math.min(22, gw * .66 / S.length), step = Math.ceil(cats.length / (o.maxLabels || 13));
  cats.forEach((c, i) => { const cx = px + i * gw + gw / 2; let acc = 0; const last = i === cats.length - 1 && o.hl !== false;
    S.forEach((s, j) => { const v = s.v[i] || 0, bh = v / mx * ph, x0 = stack ? cx - bw / 2 : cx - bw * S.length / 2 + j * bw + 1, y0 = stack ? top + ph - (acc + v) / mx * ph : top + ph - bh, bww = stack ? bw : bw - 2;
      if (v) { const single = S.length === 1 && !stack; const fill = single ? (last ? null : mix(s.c, C.WHITE, .55)) : s.c; els.push(E.rr(x0, y0, bww, Math.max(bh, 1), Math.min(1, bww / 2, bh / 2), fill || s.c, {})); }
      if (!stack && o.labels !== false && v && cats.length <= 14) els.push(E.text(x0 - 10, y0 - 11, bww + 20, 10, o.fmt ? o.fmt(v) : nf(v), { s: 6.6, b: S.length === 1 && last, c: S.length === 1 && last ? s.c : C.TX2, a: 'c' }));
      acc += v; });
    if (stack && o.labels !== false && tot[i] && cats.length <= 14) els.push(E.text(cx - 22, top + ph - tot[i] / mx * ph - 11, 44, 10, o.fmt ? o.fmt(tot[i]) : nf(tot[i]), { s: 6.6, b: true, c: C.TX2, a: 'c' }));
    if (i % step === 0) els.push(E.text(px + i * gw - 8, top + ph + 5, gw + 16, 10, c, { s: 6.3, c: C.MUT2, a: 'c' })); });
  return els;
}
function hbar(x, y, w, h, rows, o = {}) {
  const els = [], lw = o.lw || 120, rh = Math.min(o.rmax || 26, h / Math.max(1, rows.length)), bh = Math.min(o.bh || 7, rh - 10, 8), aw = w - lw - 46, mx = o.max || Math.max(1e-9, ...rows.map(r => r.v || 0));
  rows.forEach((r, i) => { const ry = y + i * rh, bw = clamp((r.v || 0) / mx, 0, 1) * aw, by = ry + (rh - bh) / 2;
    if (o.rank) els.push(E.ell(x, ry + rh / 2 - 7, 14, 14, i === 0 ? PAL[0] : C.TRK), E.text(x, ry + rh / 2 - 7, 14, 14, String(i + 1), { s: 6.5, b: true, c: i === 0 ? C.WHITE : C.MUT, a: 'c', v: 'm' }));
    const lx = x + (o.rank ? 20 : 0); els.push(E.text(lx, ry, lw - 8 - (o.rank ? 20 : 0), rh, r.l, { s: 7.8, b: i === 0 && o.hlFirst !== false, c: C.TX, v: 'm' }), E.rect(x + lw, by, aw, bh, o.dark ? C.INK3 : C.TRK));
    if (r.v) els.push(E.rect(x + lw, by, Math.max(2, bw), bh, r.c || (i === 0 || o.hlFirst === false ? PAL[0] : PAL[1])));
    if (o.mark != null) { const mxp = x + lw + clamp(o.mark / mx, 0, 1) * aw; els.push(E.line(mxp, ry + 3, mxp, ry + rh - 3, C.NEG, 1, { dash: true })); }
    els.push(E.text(x + lw + aw + 6, ry, 44, rh, o.fmt ? o.fmt(r.v) : nf(r.v), { s: 7.6, b: true, c: C.TX, v: 'm' })); });
  return els;
}
function donut(x, y, d, parts, o = {}) {
  const els = [], cx = x + d / 2, cy = y + d / 2, r1 = d / 2, r0 = r1 - (o.thick || d * .16), tot = parts.reduce((s, p) => s + (p.v || 0), 0) || 1; let a = -Math.PI / 2; const gap = parts.filter(p => p.v).length > 1 ? .03 : 0;
  els.push(E.path(ringPath(cx, cy, r0, r1, 0, Math.PI * 2 - 1e-4), { f: o.dark ? C.INK3 : C.TRK }));
  parts.forEach((p, i) => { if (!p.v) return; const da = p.v / tot * Math.PI * 2; els.push(E.path(ringPath(cx, cy, r0, r1, a + gap / 2, a + da - gap / 2), { f: p.c || PAL[i % PAL.length] })); a += da; });
  if (o.center) { els.push(E.text(x, cy - (o.center.l ? 13 : 8), d, 20, o.center.v, { s: fit(o.center.v, r0 * 1.6, 20, o.cs || d * .17, true, 8), b: true, c: o.dark ? C.WHITE : C.TX, a: 'c', v: 'm' })); if (o.center.l) els.push(E.text(x, cy + 7, d, 10, o.center.l, { s: 6.5, c: C.MUT, a: 'c', cap: true, sp: .3 })); }
  if (o.legend !== false) { const lx = o.legend === 'below' ? x : x + d + 18, ly0 = o.legend === 'below' ? y + d + 12 : cy - parts.length * 9.5; parts.forEach((p, i) => { const ly = ly0 + i * 19, lw = o.lw || 150; els.push(E.rr(lx, ly + 3, 9, 9, 3, p.c || PAL[i % PAL.length]), E.text(lx + 15, ly + 1, lw - 70, 12, p.l, { s: 7.6, c: o.dark ? C.WHITE : C.TX, wrap: false }), E.text(lx + lw - 58, ly + 1, 30, 12, nf(p.v), { s: 7.6, b: true, c: o.dark ? C.WHITE : C.TX, a: 'r' }), E.text(lx + lw - 26, ly + 1, 30, 12, pc(p.v / tot * 100, 0), { s: 7, c: C.MUT, a: 'r' })); }); }
  return els;
}
function gauge(x, y, w, o) {
  const els = [], r1 = w / 2, cx = x + r1, cy = y + r1, r0 = r1 * .74, v = clamp((o.value ?? 0) / o.max, 0, 1), col = o.c || (o.th && o.value >= o.th ? C.NEG : o.th && o.value >= o.th * .8 ? C.AMB : C.POS);
  els.push(E.path(ringPath(cx, cy, r0, r1, Math.PI, Math.PI * 2), { f: o.dark ? C.INK3 : C.TRK }));
  if (v > 0) els.push(E.path(ringPath(cx, cy, r0, r1, Math.PI, Math.PI + Math.PI * v), { g: Object.assign([mix(col, C.WHITE, .35), col], { ang: 0 }) }));
  if (o.th) { const ta = Math.PI + Math.PI * clamp(o.th / o.max, 0, 1); els.push(E.line(cx + (r0 - 4) * Math.cos(ta), cy + (r0 - 4) * Math.sin(ta), cx + (r1 + 4) * Math.cos(ta), cy + (r1 + 4) * Math.sin(ta), o.dark ? C.WHITE : C.TX, 1.4), E.text(cx + (r1 + 6) * Math.cos(ta) - 30, cy + (r1 + 6) * Math.sin(ta) - 12, 60, 10, o.thl || (L('Seuil ', 'Threshold ', 'Schwelle ') + (o.fmt ? o.fmt(o.th) : nf(o.th))), { s: 6.3, b: true, c: o.dark ? C.MUT2 : C.MUT, a: 'c' })); }
  els.push(E.text(x, cy - r0 * .62, w, r0 * .5, o.fmt ? o.fmt(o.value) : nf(o.value), { s: fit(o.fmt ? o.fmt(o.value) : nf(o.value), r0 * 1.5, 40, w * .15, true, 10), b: true, c: o.dark ? C.WHITE : C.TX, a: 'c', v: 'b' }), E.text(x, cy - 10, w, 10, o.label || '', { s: 6.8, c: C.MUT, a: 'c', cap: true, sp: .3 }), E.text(x - 4, cy + 3, r1 - r0 + 8, 9, o.fmt ? o.fmt(0) : '0', { s: 6, c: C.MUT2, a: 'c' }), E.text(x + w - (r1 - r0) - 4, cy + 3, r1 - r0 + 8, 9, o.fmt ? o.fmt(o.max) : nf(o.max), { s: 6, c: C.MUT2, a: 'c' }));
  return els;
}
function heat(x, y, w, h, o) {
  const els = [], rl = o.rl || 96, cw = (w - rl) / o.cols.length, ch = Math.min(o.chMax || 24, (h - 16) / o.rows.length), all = o.vals.flat().filter(v => v != null), mx = o.max || Math.max(1e-9, ...all), lo = o.min ?? 0;
  o.cols.forEach((c, j) => els.push(E.text(x + rl + j * cw, y, cw, 12, c, { s: 6.3, b: true, c: C.MUT, a: 'c', cap: true })));
  o.rows.forEach((r, i) => { const yy = y + 16 + i * ch; els.push(E.text(x, yy, rl - 8, ch, r, { s: 7.4, c: C.TX, v: 'm' }));
    o.vals[i].forEach((v, j) => { const t = v == null ? 0 : clamp((v - lo) / ((mx - lo) || 1), 0, 1), f = v == null ? '#F1F5F9' : o.scale ? o.scale(v, t) : mix(mix(o.c || PAL[0], C.WHITE, .9), o.c || PAL[0], t); els.push(E.rr(x + rl + j * cw + 1.5, yy + 1.5, cw - 3, ch - 3, 4, f)); if (v != null && cw > 22) els.push(E.text(x + rl + j * cw, yy, cw, ch, o.fmt ? o.fmt(v) : nf(v), { s: 6.6, b: t > .55, c: t > .55 && !o.scale ? C.WHITE : C.TX, a: 'c', v: 'm' })); }); });
  return els;
}
function waterfall(x, y, w, h, steps, o = {}) {
  const els = [], top = y + 16, ph = h - 40, base = top + ph; let run = 0; const lv = steps.map(s => { if (s.kind === 'tot') run = s.v; else run += s.kind === 'neg' ? -s.v : s.v; return run; });
  const lo = Math.min(...steps.map((s, i) => s.kind === 'tot' ? s.v : Math.min(lv[i], lv[i - 1] ?? lv[i]))), hi = Math.max(...lv); const floor = Math.max(0, lo - Math.max(2, (hi - lo) * 1.4)); const sc = v => base - (v - floor) / ((hi - floor) * 1.1 || 1) * ph; const gw = w / steps.length, bw = Math.min(46, gw * .58);
  els.push(E.line(x, base, x + w, base, '#94A3B8', .8, { la: .6 }));
  steps.forEach((s, i) => { const cx = x + i * gw + (gw - bw) / 2; let y0, y1, col; if (s.kind === 'tot') { y0 = sc(s.v); y1 = base; col = o.c || PAL[0]; } else { const a = lv[i - 1], b = lv[i]; y0 = sc(Math.max(a, b)); y1 = sc(Math.min(a, b)); col = s.kind === 'neg' ? C.NEG : C.POS; }
    els.push(E.rr(cx, y0, bw, Math.max(2, y1 - y0), 1, s.kind === 'tot' ? null : col, s.kind === 'tot' ? { g: Object.assign([o.c2 || PAL[1], o.c || PAL[0]], { ang: 90 }) } : {}), E.text(cx - 14, y0 - 13, bw + 28, 11, (s.kind === 'pos' ? '+' : s.kind === 'neg' ? '-' : '') + nf(s.v), { s: 8.5, b: true, c: s.kind === 'tot' ? C.TX : col, a: 'c' }), E.text(x + i * gw, base + 5, gw, 20, s.l, { s: 6.6, c: C.MUT, a: 'c', lh: 1.05 }));
    if (i < steps.length - 1) els.push(E.line(cx + bw, sc(lv[i]), cx + gw, sc(lv[i]), '#94A3B8', .7, { dash: true })); });
  return els;
}
function funnel(x, y, w, h, steps, o = {}) {
  const els = [], n = steps.length, rh = h / n, mx = Math.max(1, steps[0].v), lw = o.lw || 110, aw = w - lw - 70;
  steps.forEach((s, i) => { const ww = Math.max(18, s.v / mx * aw), nx = i < n - 1 ? Math.max(18, steps[i + 1].v / mx * aw) : ww, cx = x + lw + aw / 2, yy = y + i * rh, bh = rh - 8; const col = mix(o.c || PAL[0], o.c2 || PAL[1], n > 1 ? i / (n - 1) : 0);
    els.push(E.path([['M', cx - ww / 2, yy], ['L', cx + ww / 2, yy], ['L', cx + (ww / 2 + (nx / 2 - ww / 2) * .35), yy + bh], ['L', cx - (ww / 2 + (nx / 2 - ww / 2) * .35), yy + bh], ['Z']], { f: col }), E.text(cx - ww / 2, yy, ww, bh, nf(s.v), { s: 9, b: true, c: C.WHITE, a: 'c', v: 'm' }), E.text(x, yy, lw - 10, bh, s.l, { s: 7.6, c: C.TX, a: 'r', v: 'm' }));
    if (i) { const cv = steps[i - 1].v ? s.v / steps[i - 1].v * 100 : null; const p = pill(x + lw + aw + 10, yy + bh / 2 - 7.5, pc(cv, 0), cv != null && cv < 30 ? C.NEG : C.TX2, { a: .1, tc: cv != null && cv < 30 ? C.NEG : C.TX2, cap: false, s: 6.8 }); els.push(...p.els); } });
  return els;
}
function table(x, y, w, head, rows, o = {}) {
  const els = [], rh = o.rh || 22, s = o.s || 7.8, cw = (o.cw || head.map(() => 1 / head.length)).map(p => p * w), al = o.al || head.map((_, i) => i ? 'r' : 'l'); let cx = x;
  head.forEach((hd, i) => { els.push(E.text(cx + 8, y, cw[i] - 14, rh, hd, { s: 6.4, b: true, c: o.dark ? C.MUT2 : C.MUT, v: 'm', a: al[i], cap: true, sp: .3 })); cx += cw[i]; });
  els.push(E.line(x, y + rh, x + w, y + rh, o.dark ? C.INK3 : '#CBD5E1', .8));
  rows.forEach((r, ri) => { const yy = y + rh * (ri + 1); cx = x; if (r.hl) els.push(E.rr(x, yy + 1, w, rh - 2, 5, r.hl, { a: .08 }));
    (r.cells || r).forEach((v, i) => { const t = v && typeof v === 'object' ? v : { t: v }, cx0 = cx;
      if (t.pill) { const pw = tw(String(t.t), 6.6, true, .2) + 14, px = al[i] === 'r' ? cx0 + cw[i] - 8 - pw : al[i] === 'c' ? cx0 + (cw[i] - pw) / 2 : cx0 + 8; els.push(E.rr(px, yy + rh / 2 - 7, pw, 14, 2, t.pill, { a: .1 }), E.text(px, yy + rh / 2 - 7, pw, 14, String(t.t), { s: 6.6, b: true, c: t.pill, a: 'c', v: 'm' })); }
      else if (t.bar != null) { const bw = cw[i] - 54; els.push(E.rect(cx0 + 8, yy + rh / 2 - 2, bw, 4, C.TRK), E.rect(cx0 + 8, yy + rh / 2 - 2, Math.max(2, bw * clamp(t.bar, 0, 1)), 4, PAL[0]), E.text(cx0 + cw[i] - 44, yy, 38, rh, String(t.t ?? ''), { s, b: true, c: C.TX, v: 'm', a: 'r' })); }
      else if (t.dot) { els.push(E.ell(cx0 + (al[i] === 'c' ? cw[i] / 2 - 4 : 8), yy + rh / 2 - 4, 8, 8, t.dot)); if (t.t) els.push(E.text(cx0 + 20, yy, cw[i] - 26, rh, String(t.t), { s, c: C.TX, v: 'm' })); }
      else els.push(E.text(cx0 + 8, yy, cw[i] - 14, rh, String(t.t ?? ''), { s: t.s || s, b: t.b ?? (i === 0), c: t.c || (o.dark ? C.WHITE : C.TX), v: 'm', a: al[i] }));
      cx += cw[i]; });
    els.push(E.line(x, yy + rh, x + w, yy + rh, o.dark ? C.INK3 : C.BRD, .6)); });
  return els;
}
function insight(x, y, w, h, o) {
  const els = [E.rr(x, y, w, h, 3, C.INK, { link: o.link }), E.rect(x + 16, y + 38, 24, 1.2, C.GOLD)];
  els.push(E.text(x + 16, y + 15, w - 60, 18, o.title || L('Ce qu’il faut retenir', 'Key takeaways', 'Kernaussagen'), { s: 9.5, b: true, c: C.WHITE, v: 'm' }));
  let yy = y + 52; const items = (o.items || []).filter(Boolean), per = Math.max(26, Math.min(o.per || 50, (h - 56) / Math.max(1, items.length)));
  items.forEach((t, i) => { const tt = typeof t === 'string' ? { t } : t; els.push(E.text(x + 16, yy, 18, 12, String(i + 1).padStart(2, '0'), { s: 7.5, b: true, c: C.GOLD }), E.text(x + 38, yy - 1, w - 54, per - 4, tt.h ? [{ t: tt.h + ' ', s: 8.4, b: true, c: C.WHITE }, { t: tt.t, s: 8.2, c: '#CBD5E1' }] : tt.t, { s: 8.4, c: '#E2E8F0', lh: 1.28 })); yy += per; });
  return els;
}
function pyramid(x, y, w, h, rows, o = {}) { // rows: [{l, a, b}] de haut en bas
  const els = [], lw = 44, half = (w - lw) / 2, rh = h / rows.length, mx = Math.max(1, ...rows.flatMap(r => [r.a, r.b])), bh = Math.min(18, rh - 6);
  rows.forEach((r, i) => { const yy = y + i * rh + (rh - bh) / 2, wa = r.a / mx * (half - 26), wb = r.b / mx * (half - 26), cx = x + half;
    els.push(E.rr(cx - wa, yy, Math.max(wa, 1), bh, 4, o.ca || PAL[4]), E.rr(cx + lw, yy, Math.max(wb, 1), bh, 4, o.cb || PAL[0]), E.text(cx, yy, lw, bh, r.l, { s: 7, b: true, c: C.TX, a: 'c', v: 'm' }), E.text(cx - wa - 26, yy, 22, bh, nf(r.a), { s: 7, c: C.MUT, a: 'r', v: 'm' }), E.text(cx + lw + wb + 4, yy, 22, bh, nf(r.b), { s: 7, c: C.MUT, v: 'm' })); });
  return els;
}
function gantt(x, y, w, h, o) { // o: {from, to, rows:[{l, s, e, p, c, sub}], today}
  const els = [], lw = o.lw || 200, pw = w - lw, t0 = +new Date(o.from), t1 = +new Date(o.to), sp = t1 - t0 || 1, xv = t => x + lw + clamp((+new Date(t) - t0) / sp, 0, 1) * pw, rh = Math.min(o.rmax || 26, (h - 18) / Math.max(1, o.rows.length));
  const m = new Date(t0); m.setDate(1); while (+m <= t1) { const xx = xv(m); if (xx >= x + lw) { els.push(E.line(xx, y + 14, xx, y + 18 + rh * o.rows.length, '#94A3B8', .5, { la: .25, dash: true }), E.text(xx + 3, y, 60, 10, m.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }), { s: 6.3, b: true, c: C.MUT, cap: true })); } m.setMonth(m.getMonth() + 1); }
  o.rows.forEach((r, i) => { const yy = y + 18 + i * rh, a = xv(r.s), b = Math.max(a + 8, xv(r.e)), bh = Math.min(8, rh - 10);
    els.push(E.text(x, yy, lw - 10, rh, [{ t: r.l, s: 7.4, b: true, c: C.TX }].concat(r.sub ? [{ t: '  ' + r.sub, s: 6.4, c: C.MUT }] : []), { v: 'm', wrap: false }), E.rect(a, yy + (rh - bh) / 2, b - a, bh, r.c || PAL[0], { a: .16 }));
    if (r.p) els.push(E.rect(a, yy + (rh - bh) / 2, Math.max(2, (b - a) * clamp(r.p / 100, 0, 1)), bh, r.c || PAL[0]));
    els.push(E.text(b + 4, yy, 40, rh, (r.p || 0) + ' %', { s: 6.5, b: true, c: r.c || PAL[0], v: 'm' })); });
  if (o.today) { const tx = xv(o.today); els.push(E.line(tx, y + 10, tx, y + 18 + rh * o.rows.length, C.NEG, 1.2), E.rr(tx - 22, y + 18 + rh * o.rows.length + 2, 44, 12, 6, C.NEG), E.text(tx - 22, y + 18 + rh * o.rows.length + 2, 44, 12, L('Aujourd’hui', 'Today', 'Heute'), { s: 6, b: true, c: C.WHITE, a: 'c', v: 'm' })); }
  return els;
}
function progressRing(x, y, d, v, o = {}) { const cx = x + d / 2, cy = y + d / 2, r1 = d / 2, r0 = r1 - (o.thick || 5), f = clamp(v, 0, 1); const els = [E.path(ringPath(cx, cy, r0, r1, 0, Math.PI * 2 - 1e-4), { f: o.dark ? C.INK3 : C.TRK })]; if (f > 0) els.push(E.path(ringPath(cx, cy, r0, r1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(f, .9999)), { f: o.c || PAL[0] })); els.push(E.text(x, y, d, d, o.t ?? pc(v * 100, 0), { s: o.s || d * .24, b: true, c: o.dark ? C.WHITE : C.TX, a: 'c', v: 'm' })); return els; }
let L = (fr, en, de) => fr;

/* ---------------- deck et gabarits de diapositives ---------------- */
function motif(x, y, w, h, c1, c2, o = {}) { // courbe décorative sobre (évoque l'analyse de données)
  const pts = [[0, .78], [.12, .7], [.24, .74], [.36, .55], [.48, .6], [.6, .4], [.72, .46], [.84, .26], [1, .18]].map(([a, b]) => [x + a * w, y + b * h]);
  const els = []; for (let i = 0; i <= 3; i++) els.push(E.line(x, y + h * i / 3, x + w, y + h * i / 3, '#FFFFFF', .5, { la: .07 }));
  const line = smoothPath(pts, .16);
  els.push(E.path(line.concat([['L', x + w, y + h], ['L', x, y + h], ['Z']]), { g: Object.assign([c1, c1], { ang: 90, a0: o.a ?? .22, a1: 0 }) }), E.path(line, { l: c2, lw: 2, cap: 'rnd', a: .9 }));
  pts.forEach((p, i) => { if (i % 2 === 0 || i === pts.length - 1) els.push(E.ell(p[0] - 2.5, p[1] - 2.5, 5, 5, i === pts.length - 1 ? c2 : C.INK, { l: c2, lw: 1.2 })); });
  const lp = pts[pts.length - 1]; els.push(E.ell(lp[0] - 7, lp[1] - 7, 14, 14, c2, { a: .2 }));
  return els;
}
function Deck(cfg) {
  L = cfg.L || L;
  const acc = C.INK, acc2 = C.GOLD, slides = [], secs = cfg.sections || [];
  const D = { acc, acc2, slides, C, PAL, L };
  const footer = (els, dark) => { els.push(E.text(36, 514, 600, 16, cfg.source || '', { s: 6.2, c: dark ? '#64748B' : C.MUT2, lh: 1.15 })); };
  const pager = (els, dark) => { els.push({ k: 'pager', dark }); };
  const nav = (els, cur, dark) => { // navigation cliquable : sommaire + sections
    let nx = 924; const items = secs.slice().reverse();
    items.forEach((s, ri) => { const i = secs.length - 1 - ri, on = s.key === cur, d = 18; nx -= d + 5; els.push(E.ell(nx, 18, d, d, on ? acc : (dark ? C.INK3 : C.WHITE), { l: on ? null : (dark ? C.INK3 : C.BRD), lw: .75, link: 'sec-' + s.key, scr: 1 }), E.text(nx, 18, d, d, String(i + 1).padStart(2, '0'), { s: 6.4, b: true, c: on ? C.WHITE : (dark ? C.MUT2 : C.MUT), a: 'c', v: 'm', link: 'sec-' + s.key, scr: 1 })); });
    nx -= 27; els.push(E.rr(nx, 17, 20, 20, 6, dark ? C.INK3 : C.WHITE, { l: dark ? C.INK3 : C.BRD, lw: .75, link: 'toc', scr: 1 }), ...[].concat(house(nx + 5, 22, 10, dark ? C.MUT2 : C.MUT)).map(e => e && Object.assign(e, { scr: 1 })), E.rect(nx, 17, 20, 20, null, { link: 'toc', scr: 1 }));
  };
  D.cover = o => { const els = [E.rect(0, 0, 960, 540, C.INK)];
    els.push(E.rr(56, 52, 30, 30, 2, null, { l: C.GOLD, lw: 1 }), E.text(56, 52, 30, 30, 'E', { s: 15, b: true, c: C.GOLD, a: 'c', v: 'm' }), E.text(96, 53, 300, 14, 'Eunomia HR', { s: 11.5, b: true, c: C.WHITE }), E.text(96, 68, 360, 12, cfg.org || L('Direction des ressources humaines', 'Human Resources', 'Personalwesen'), { s: 7.3, c: C.MUT2 }), E.text(560, 58, 344, 12, cfg.module || '', { s: 7, b: true, c: C.MUT2, a: 'r', cap: true, sp: .5 }), E.line(56, 108, 904, 108, '#FFFFFF', .6, { la: .1 }));
    const tt = String(o.title || ''), ci = tt.indexOf(' : '), kick = ci > 0 ? tt.slice(0, ci) : (cfg.module || ''), main = ci > 0 ? tt.slice(ci + 3) : tt, mainC = main.charAt(0).toUpperCase() + main.slice(1);
    const ms = Math.min(34, Math.max(22, 30 * 470 / Math.max(1, tw(mainC, 30, true) / 2)));
    els.push(E.text(56, 160, 470, 14, kick, { s: 8.5, b: true, c: acc2, cap: true, sp: .8 }), E.text(56, 184, 470, 120, mainC, { s: ms, b: true, c: C.WHITE, lh: 1.08 }), E.text(56, 184 + Math.max(1, Math.ceil(tw(mainC, ms, true) * 1.1 / 470)) * ms * 1.12 + 16, 450, 44, o.sub || '', { s: 10.5, c: '#AAB4C8', lh: 1.35 }));
    els.push(...motif(580, 150, 324, 190, '#5C7699', C.GOLD, { a: .18 }));
    (o.kpis || []).slice(0, 3).forEach((k, i) => { const x = 56 + i * 286; els.push(E.line(x, 372, x + 266, 372, '#FFFFFF', .6, { la: .18, link: k.link }), E.text(x, 382, 266, 10, k.l, { s: 6.6, b: true, c: '#8A94A8', cap: true, sp: .45, link: k.link }), E.text(x, 396, 266, 30, k.v, { s: fit(k.v, 260, 30, 24, true, 10), b: true, c: C.WHITE, v: 'm', link: k.link }), E.text(x, 428, 266, 12, k.s || '', { s: 7, c: k.sc || '#9FB4D6', link: k.link })); });
    [[L('Préparé pour', 'Prepared for', 'Für'), o.for || L('Comité de direction', 'Executive committee', 'Geschäftsleitung')], [L('Préparé par', 'Prepared by', 'Erstellt von'), o.by || 'Eunomia HR'], [L('Édition', 'Issued', 'Stand'), new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })]].forEach(([a, b], i) => els.push(E.text(56 + i * 286, 470, 260, 10, a, { s: 6.3, b: true, c: '#64748B', cap: true, sp: .4 }), E.text(56 + i * 286, 482, 260, 14, b, { s: 8.6, b: true, c: '#E2E8F0' })));
    els.push(E.line(56, 506, 904, 506, '#FFFFFF', .5, { la: .08 }), E.text(56, 512, 848, 12, L('Strictement confidentiel · indicateurs agrégés issus du SIRH, aucune donnée nominative', 'Strictly confidential · aggregated HRIS indicators', 'Streng vertraulich · aggregierte Kennzahlen'), { s: 6.2, c: '#64748B' }));
    slides.push({ id: 'cover', bg: C.INK, els, notes: o.notes || '' }); };
  D.agenda = o => { const els = [E.rect(0, 0, 960, 540, C.BG), E.rect(0, 0, 300, 540, C.INK), ...motif(40, 360, 220, 110, '#5C7699', C.GOLD, { a: .16 })];
    els.push(E.text(40, 60, 230, 12, L('Sommaire', 'Contents', 'Inhalt'), { s: 7.5, b: true, c: acc2, cap: true, sp: .6 }), E.text(40, 88, 230, 80, o.title || cfg.module, { s: 24, b: true, c: C.WHITE, lh: 1.08 }), E.text(40, 180, 220, 100, o.sub || L('Synthèse des indicateurs clés, analyses détaillées par thème et décisions attendues.', 'Key indicators, detailed analyses and expected decisions.', 'Kennzahlen, Analysen und Entscheidungen.'), { s: 8.6, c: '#AAB4C8', lh: 1.35 }));
    const n = secs.length, rh = Math.min(58, 420 / Math.max(1, n));
    secs.forEach((s, i) => { const yy = 60 + i * rh; els.push(E.rect(336, yy + rh - 8, 588, .6, C.BRD), E.rect(336, yy, 588, rh - 8, '#FFFFFF', { a: 0, link: 'sec-' + s.key }), E.text(340, yy + (rh - 8) / 2 - 15, 44, 30, String(i + 1).padStart(2, '0'), { s: 20, b: true, c: acc, v: 'm', link: 'sec-' + s.key }), E.text(396, yy + 9, 400, 16, s.t, { s: 11.5, b: true, c: C.TX, link: 'sec-' + s.key }), E.text(396, yy + 26, 440, 12, s.d || '', { s: 7.6, c: C.MUT, link: 'sec-' + s.key }), chev(900, yy + (rh - 8) / 2 - 5, 10, acc, 1.6), { k: 'pageref', key: 'sec-' + s.key, x: 850, y: yy + (rh - 8) / 2 - 8, w: 40, h: 16 }); });
    footer(els); pager(els); slides.push({ id: 'toc', bg: C.BG, els, notes: o.notes || L('Sommaire interactif : chaque ligne renvoie à la section correspondante.', 'Interactive agenda.', 'Interaktives Inhaltsverzeichnis.') }); };
  D.divider = (key, o) => { const si = secs.findIndex(s => s.key === key), s = secs[si] || { t: key }; const els = [E.rect(0, 0, 960, 540, C.INK), E.text(560, 90, 344, 200, String(si + 1).padStart(2, '0'), { s: 170, b: true, c: C.WHITE, ta: .06, a: 'r' })];
    nav(els, key, true);
    els.push(E.text(56, 150, 120, 12, L('Section ', 'Section ', 'Abschnitt ') + String(si + 1).padStart(2, '0'), { s: 7.5, b: true, c: acc2, cap: true, sp: .6 }), E.text(56, 182, 560, 90, s.t, { s: 34, b: true, c: C.WHITE, lh: 1.05 }), E.text(56, 238, 520, 40, o.sub || s.d || '', { s: 11.5, c: '#AAB4C8', lh: 1.3 }));
    (o.kpis || []).slice(0, 3).forEach((k, i) => { const x = 56 + i * 196; els.push(E.rect(x, 320, 182, 112, C.WHITE, { a: .04, l: '#FFFFFF', la: .12, lw: .5 }), E.text(x + 16, 334, 150, 10, k.l, { s: 6.6, b: true, c: '#AAB4C8', cap: true, sp: .4 }), E.text(x + 16, 350, 156, 36, k.v, { s: fit(k.v, 150, 36, 28, true, 10), b: true, c: C.WHITE, v: 'm' })); if (k.d != null) { const d = delta(x + 16, 392, k.d, k.dOpt || {}); els.push(...d.els); } else if (k.s) els.push(E.text(x + 16, 394, 156, 24, k.s, { s: 6.8, c: '#C9B37E', lh: 1.2 })); if (k.spark) els.push(...spark(x + 100, 392, 66, 26, k.spark, acc2, { dark: true })); });
    footer(els, true); pager(els, true); slides.push({ id: 'sec-' + key, bg: C.INK, els, notes: o.notes || (s.t + (s.d ? ' : ' + s.d : '') + '. ' + (o.kpis || []).map(k => k.l + ' : ' + k.v + (k.s && k.s.trim() ? ' (' + k.s + ')' : '')).join(' ; ') + '.') }); };
  D.slide = (key, title, sub, build, notes, opt = {}) => { const si = secs.findIndex(s => s.key === key), s = secs[si] || { t: '' }; const els = [E.rect(0, 0, 960, 540, C.BG)];
    els.push(E.text(36, 20, 600, 14, si >= 0 ? String(si + 1).padStart(2, '0') + '   ' + s.t : key, { s: 7, b: true, c: C.GOLD, cap: true, sp: .8, v: 'm' }));
    nav(els, key);
    els.push(E.text(36, 46, 770, 28, title, { s: clamp(762 / Math.max(1, tw(title, 1, true)), 12.5, 20), b: true, c: C.TX, lh: 1.08, wrap: false }), E.text(36, 74, 820, 14, sub || '', { s: 8.6, c: C.MUT }), E.rect(36, 94, 888, .6, C.BRD));
    build(els, { x: 36, y: 106, w: 888, h: 394, acc, acc2 });
    footer(els); pager(els); slides.push({ id: opt.id || (key + '-' + slides.length), sec: key, bg: C.BG, els, notes: notes || (title + (sub ? '. ' + sub : '') + '.') }); };
  D.finish = () => { const total = slides.length, ids = {}; slides.forEach((s, i) => { ids[s.id] = i; });
    secs.forEach(s => { if (ids['sec-' + s.key] == null) { const i = slides.findIndex(sl => sl.sec === s.key); if (i >= 0) { if (cfg.keepIds) ids['sec-' + s.key] = i; else { slides[i].id = 'sec-' + s.key; ids['sec-' + s.key] = i; } } } });
    if (ids.toc == null) ids.toc = 0;
    const sob = col => { if (typeof col !== 'string' || !/^#[0-9a-f]{6}$/i.test(col)) return col; const n = parseInt(col.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return col; const sa = d / (1 - Math.abs(2 * l - 1)); if (sa < .42) return col; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
      const [th, ts] = h >= 175 && h < 300 ? [216, .42] : h >= 75 && h < 175 ? [158, .3] : h >= 18 && h < 75 ? [39, .45] : [2, .55]; const L2 = l > .85 ? l : l > .6 ? .42 + (l - .6) * 1.6 : Math.max(.2, l * .78);
      const q = L2 < .5 ? L2 * (1 + ts) : L2 + ts - L2 * ts, pp = 2 * L2 - q, hk = th / 360, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? pp + (q - pp) * 6 * t : t < .5 ? q : t < 2 / 3 ? pp + (q - pp) * (2 / 3 - t) * 6 : pp; };
      return '#' + [f(hk + 1 / 3), f(hk), f(hk - 1 / 3)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); };
    slides.forEach(sl => sl.els.forEach(e => { if (!e) return; if (e.g && e.k !== 'p') { e.f = e.g[0]; delete e.g; } ['f', 'l', 'c'].forEach(k => { if (e[k]) e[k] = sob(e[k]); }); if (Array.isArray(e.g)) for (let i = 0; i < e.g.length; i++) e.g[i] = sob(e.g[i]); if (Array.isArray(e.t)) e.t.forEach(rn => { if (rn && rn.c) rn.c = sob(rn.c); }); if (Array.isArray(e.runs)) e.runs.forEach(rn => { if (rn && rn.c) rn.c = sob(rn.c); }); }));
    slides.forEach((sl, i) => { const out = []; sl.els.forEach(e => { if (!e) return; if (e.k === 'pager') { const dark = e.dark; if (i > 0) { const pw = 90, f = (i + 1) / total; out.push(E.text(892, 514, 32, 14, String(i + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), { s: 6.4, b: true, c: dark ? C.MUT2 : C.MUT, a: 'r', v: 'm' })); } return; } if (e.k === 'pageref') { const t = ids[e.key]; if (t != null) out.push(E.text(e.x, e.y, e.w, e.h, 'p. ' + (t + 1), { s: 7, b: true, c: C.MUT2, a: 'r', v: 'm', link: e.key })); return; } if (typeof e.link === 'string' && !/^https?:/.test(e.link)) { if (ids[e.link] == null) delete e.link; else e.link = ids[e.link]; } out.push(e); }); sl.els = out; });
    return slides; };
  return D;
}
Object.assign(X, { C, PAL, nf, pc, card, pill, delta, spark, kpi, legend, lineChart, colChart, hbar, donut, gauge, heat, waterfall, funnel, table, insight, pyramid, gantt, progressRing, Deck, tri, chev, niceMax });
// export : PowerPoint ou PDF, via le téléchargement de la plateforme
X.save = (name, slides, meta, fmt) => { const blob = fmt === 'pdf' ? X.pdf(slides) : X.pptx(slides, meta); const fn = name + (fmt === 'pdf' ? '.pdf' : '.pptx'); if (window.__EUN_SAVE) return window.__EUN_SAVE(fn, blob); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fn; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
// petit menu « Présentation » réutilisable par les modules
X.menu = (anchor, onPick, opts = {}) => { const old = document.getElementById('eun-deck-menu'); if (old) { old.remove(); return; } const r = anchor.getBoundingClientRect(), m = document.createElement('div'); m.id = 'eun-deck-menu'; m.setAttribute('role', 'menu'); m.style.cssText = `position:fixed;z-index:2147483000;top:${Math.round(r.bottom + 6)}px;left:${Math.round(Math.max(8, Math.min(window.innerWidth - 300, r.right - 290)))}px;width:290px;background:#fff;border:1px solid #E4E8F1;border-radius:14px;box-shadow:0 24px 60px rgba(15,23,42,.25);padding:8px;font:13px 'IBM Plex Sans',system-ui,sans-serif;color:#0F172A`;
  const items = [['pptx', 'PowerPoint (.pptx)', 'Modifiable, navigation cliquable, notes du présentateur'], ['pdf', 'PDF', 'Prêt à diffuser, liens cliquables entre les pages']].concat(opts.extra || []);
  m.innerHTML = `<div style="padding:6px 10px 8px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#64748B">${opts.title || 'Présentation'}</div>` + items.map(([k, t, d]) => `<button type="button" data-deck="${k}" role="menuitem" style="display:block!important;width:100%!important;text-align:left!important;border:0!important;background:transparent!important;border-radius:10px!important;padding:9px 10px!important;cursor:pointer;margin:0!important;box-shadow:none!important"><b style="display:block;font-size:13px;color:#0F172A">${t}</b><span style="font-size:11.5px;color:#64748B">${d}</span></button>`).join('');
  document.body.appendChild(m); m.querySelectorAll('button').forEach(b => { b.onmouseenter = () => b.style.setProperty('background', '#F1F5F9', 'important'); b.onmouseleave = () => b.style.setProperty('background', 'transparent', 'important'); b.onclick = ev => { ev.stopPropagation(); m.remove(); onPick(b.getAttribute('data-deck')); }; });
  setTimeout(() => document.addEventListener('click', function h(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', h, true); } }, true), 0); };
})();

/* Eunomia HR · rendu SVG des diapositives et aperçu interactif (mode présentation) */
(function () {
'use strict';
const X = window.__EUN_DECK; if (!X || X.svg) return;
const { layout, tw, bbox } = X;
const ex = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r2 = v => Math.round(v * 100) / 100;
let gid = 0;
X.svg = (sl, opt = {}) => {
  const defs = [], body = [], idx = opt.idx || {};
  const grad = (g, a) => { const id = 'eg' + (gid++), ang = (g.ang || 0) * Math.PI / 180, c = Math.cos(ang), s = Math.sin(ang); defs.push(`<linearGradient id="${id}" x1="${r2(.5 - c / 2)}" y1="${r2(.5 - s / 2)}" x2="${r2(.5 + c / 2)}" y2="${r2(.5 + s / 2)}"><stop offset="0" stop-color="${g[0]}" stop-opacity="${g.a0 ?? a ?? 1}"/><stop offset="1" stop-color="${g[1]}" stop-opacity="${g.a1 ?? a ?? 1}"/></linearGradient>`); return `url(#${id})`; };
  const paint = e => { const f = e.g ? grad(e.g, e.a) : e.f && e.a !== 0 ? e.f : 'none'; return `fill="${f}"${e.f && !e.g && e.a != null && e.a < 1 ? ` fill-opacity="${e.a}"` : ''}${e.l ? ` stroke="${e.l}" stroke-width="${e.lw || 1}"${e.la != null ? ` stroke-opacity="${e.la}"` : e.a != null && e.a < 1 ? ` stroke-opacity="${e.a}"` : ''}${e.dash ? ' stroke-dasharray="3 3"' : ''}${e.cap === 'rnd' ? ' stroke-linecap="round"' : ''} stroke-linejoin="round"` : ''}`; };
  const wrapLink = (e, s) => { if (e.link == null) return s; const t = typeof e.link === 'number' ? e.link : idx[e.link]; if (t == null && !/^https?:/.test(String(e.link))) return s; return `<g class="eun-lk" data-lk="${ex(t ?? e.link)}" style="cursor:pointer">${s}</g>`; };
  sl.els.forEach(e => { if (!e) return;
    if (e.k === 'r') { if (e.w <= 0 || e.h <= 0) return; body.push(wrapLink(e, `<rect x="${r2(e.x)}" y="${r2(e.y)}" width="${r2(e.w)}" height="${r2(e.h)}"${e.r ? ` rx="${r2(Math.min(e.r, e.w / 2, e.h / 2))}"` : ''} ${paint(e)}/>`)); }
    else if (e.k === 'e') body.push(wrapLink(e, `<ellipse cx="${r2(e.x + e.w / 2)}" cy="${r2(e.y + e.h / 2)}" rx="${r2(e.w / 2)}" ry="${r2(e.h / 2)}" ${paint(e)}/>`));
    else if (e.k === 'p') body.push(wrapLink(e, `<path d="${e.d.map(c => c[0] + (c.length > 1 ? c.slice(1).map(r2).join(' ') : '')).join(' ')}" ${paint(e)}/>`));
    else if (e.k === 't') { const L = layout(e); let y = e.y + (e.v === 'm' ? (e.h - L.h) / 2 : e.v === 'b' ? e.h - L.h : 0); const parts = [];
      L.lines.forEach(l => { const mx = Math.max(...l.runs.map(r => r.s), e.s || 12), base = y + (l.h - mx * 1.18) / 2 + mx * .93; let x = e.a === 'c' ? e.x + (e.w - l.w) / 2 : e.a === 'r' ? e.x + e.w - l.w : e.x;
        l.runs.forEach(r => { parts.push(`<text x="${r2(x)}" y="${r2(base)}" font-family="Arial, Helvetica, sans-serif" font-size="${r.s}" font-weight="${r.b ? 700 : 400}" fill="${r.c}"${e.ta != null ? ` fill-opacity="${e.ta}"` : ''}${e.sp ? ` letter-spacing="${e.sp}"` : ''} xml:space="preserve">${ex(r.t)}</text>`); x += tw(r.t, r.s, r.b, e.sp); }); y += l.h; });
      body.push(wrapLink(e, parts.join(''))); } });
  return `<svg viewBox="0 0 960 540" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ex(sl.title || 'Diapositive')}" style="display:block;width:100%;height:auto;background:${sl.bg || '#fff'}"><defs>${defs.join('')}</defs>${body.join('')}</svg>`;
};
/* ---------- aperçu interactif ---------- */
X.preview = (slides, opt = {}) => {
  const old = document.getElementById('eun-deck-pv'); if (old) old.remove();
  const idx = {}; slides.forEach((s, i) => { if (s.id) idx[s.id] = i; });
  const box = document.createElement('div'); box.id = 'eun-deck-pv'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', opt.title || 'Aperçu de la présentation');
  const css = `#eun-deck-pv{position:fixed;inset:0;z-index:2147482000;background:#070B16;color:#E2E8F0;display:flex;flex-direction:column;font:13px 'IBM Plex Sans',system-ui,sans-serif}
#eun-deck-pv *{box-sizing:border-box}#eun-deck-pv button{font:inherit}
#eun-deck-pv .hd{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid #1E2748;flex:none}
#eun-deck-pv .hd b{font-size:14px;color:#fff}#eun-deck-pv .hd small{color:#94A3B8}
#eun-deck-pv .sp{flex:1}
#eun-deck-pv .bt{display:inline-flex!important;align-items:center;gap:6px;width:auto!important;border:1px solid #2A3560!important;background:#121A33!important;color:#E2E8F0!important;border-radius:10px!important;padding:7px 12px!important;cursor:pointer;margin:0!important;box-shadow:none!important}
#eun-deck-pv .bt:hover{background:#1E2748!important}
#eun-deck-pv .bt.pri{background:linear-gradient(90deg,${opt.accent || '#5B5BF6'},${opt.accent2 || '#06B6D4'})!important;border-color:transparent!important;color:#fff!important;font-weight:600}
#eun-deck-pv .bd{flex:1;min-height:0;display:grid;grid-template-columns:190px 1fr}
#eun-deck-pv .th{overflow:auto;padding:12px;border-right:1px solid #1E2748;display:flex;flex-direction:column;gap:10px}
#eun-deck-pv .th button{display:block!important;width:100%!important;border:2px solid transparent!important;border-radius:8px!important;padding:0!important;background:none!important;cursor:pointer;position:relative;margin:0!important;overflow:hidden}
#eun-deck-pv .th button.on{border-color:${opt.accent2 || '#06B6D4'}!important}
#eun-deck-pv .th button i{position:absolute;left:4px;top:4px;font-style:normal;font-size:10px;font-weight:700;background:rgba(7,11,22,.8);color:#fff;border-radius:5px;padding:1px 5px}
#eun-deck-pv .st{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;min-width:0;gap:12px}
#eun-deck-pv .stage{width:min(100%,calc((100vh - 220px) * 16 / 9));border-radius:10px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.55)}
#eun-deck-pv .nt{width:min(100%,calc((100vh - 220px) * 16 / 9));background:#0E1428;border:1px solid #1E2748;border-radius:10px;padding:10px 14px;color:#CBD5E1;font-size:12.5px;line-height:1.5;max-height:90px;overflow:auto}
#eun-deck-pv .nt b{color:#94A3B8;font-size:11px;text-transform:uppercase;letter-spacing:.06em;margin-right:8px}
#eun-deck-pv.full .hd,#eun-deck-pv.full .th,#eun-deck-pv.full .nt{display:none}#eun-deck-pv.full .bd{grid-template-columns:1fr}#eun-deck-pv.full .st{padding:0;background:#000}#eun-deck-pv.full .stage{width:min(100vw,calc(100vh * 16 / 9));border-radius:0;box-shadow:none}
#eun-deck-pv .eun-lk:hover{opacity:.85}
#eun-deck-pv .hint{position:absolute;right:16px;bottom:12px;color:#64748B;font-size:11.5px}
@media(max-width:800px){#eun-deck-pv .bd{grid-template-columns:1fr}#eun-deck-pv .th{display:none}}`;
  let cur = 0, notes = true;
  const st = document.createElement('style'); st.textContent = css; box.appendChild(st);
  const wrap = document.createElement('div'); wrap.style.cssText = 'display:contents'; box.appendChild(wrap);
  const draw = () => {
    wrap.innerHTML = `<div class="hd"><b>${ex(opt.title || 'Présentation')}</b><small>${slides.length} diapositives · flèches du clavier, Échap pour quitter</small><span class="sp"></span><button type="button" class="bt" data-pv="prev" aria-label="Précédente">‹</button><span style="min-width:62px;text-align:center;color:#94A3B8">${cur + 1} / ${slides.length}</span><button type="button" class="bt" data-pv="next" aria-label="Suivante">›</button><button type="button" class="bt" data-pv="notes">${notes ? 'Masquer les notes' : 'Notes'}</button><button type="button" class="bt" data-pv="full">▶ Présenter</button>${opt.onExport ? '<button type="button" class="bt pri" data-pv="pptx">PowerPoint</button><button type="button" class="bt" data-pv="pdf">PDF</button>' : ''}<button type="button" class="bt" data-pv="close" aria-label="Fermer">✕</button></div>
<div class="bd"><div class="th">${slides.map((s, i) => `<button type="button" data-pv="go" data-i="${i}" class="${i === cur ? 'on' : ''}" aria-label="Diapositive ${i + 1}"><i>${i + 1}</i>${X.svg(s, { idx })}</button>`).join('')}</div>
<div class="st"><div class="stage">${X.svg(slides[cur], { idx })}</div>${notes ? `<div class="nt"><b>Notes</b>${ex(slides[cur].notes || 'Aucune note pour cette diapositive.')}</div>` : ''}</div></div>${box.classList.contains('full') ? '<div class="hint">Échap pour quitter · clic sur les pastilles pour naviguer</div>' : ''}`;
    const t = wrap.querySelector('.th button.on'); if (t) t.scrollIntoView({ block: 'nearest' });
  };
  const go = i => { cur = Math.max(0, Math.min(slides.length - 1, i)); draw(); };
  box.addEventListener('click', ev => {
    const lk = ev.target.closest('.eun-lk'); if (lk && ev.target.closest('.stage')) { const v = lk.getAttribute('data-lk'); if (/^https?:/.test(v)) window.open(v, '_blank', 'noopener'); else go(+v); return; }
    const b = ev.target.closest('[data-pv]'); if (!b) { if (box.classList.contains('full') && ev.target.closest('.stage')) go(cur + 1); return; }
    const a = b.getAttribute('data-pv');
    if (a === 'go') go(+b.getAttribute('data-i')); if (a === 'prev') go(cur - 1); if (a === 'next') go(cur + 1);
    if (a === 'notes') { notes = !notes; draw(); }
    if (a === 'full') { box.classList.add('full'); try { box.requestFullscreen && box.requestFullscreen().catch(() => {}); } catch (e) {} draw(); }
    if (a === 'close') close();
    if (a === 'pptx' || a === 'pdf') opt.onExport(a);
  });
  const key = ev => { if (!document.getElementById('eun-deck-pv')) return document.removeEventListener('keydown', key, true);
    if (['ArrowRight', 'PageDown', ' '].includes(ev.key)) { ev.preventDefault(); go(cur + 1); } else if (['ArrowLeft', 'PageUp'].includes(ev.key)) { ev.preventDefault(); go(cur - 1); } else if (ev.key === 'Home') go(0); else if (ev.key === 'End') go(slides.length - 1);
    else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (box.classList.contains('full')) { box.classList.remove('full'); try { document.fullscreenElement && document.exitFullscreen(); } catch (e) {} draw(); } else close(); } };
  const close = () => { try { document.fullscreenElement && document.exitFullscreen(); } catch (e) {} box.remove(); document.removeEventListener('keydown', key, true); };
  document.addEventListener('keydown', key, true);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && box.classList.contains('full')) { box.classList.remove('full'); draw(); } });
  document.body.appendChild(box); draw();
  return { go, close };
};
})();
