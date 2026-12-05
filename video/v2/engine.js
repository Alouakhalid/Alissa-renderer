/* Alissa video engine v2: scene graph spec -> laid out DOM + paused GSAP timeline (window.seek, window.TOTAL, window.QA).
   Audio is the master clock: every `at` is seconds in the narration. Layout is computed (never hand-placed), so text stays inside
   boxes and arrows are attached to element edges. window.QA() returns a list of layout problems; the renderer refuses to ship if any. */
const SPEC = __SPEC__;
const TH = SPEC.theme || {};
const root = document.documentElement;
Object.entries(TH.vars || {}).forEach(([k, v]) => root.style.setProperty('--' + k, v));
const $ = (s, el = document) => el.querySelector(s);
const el = (tag, cls, html, par) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (par) par.appendChild(e); return e; };
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stage = $('#stage'); if (SPEC.fx) stage.classList.add('fx');
const tl = gsap.timeline({ paused: true });
const TOTAL = SPEC.duration || Math.max(...SPEC.scenes.map((s) => s.end));
const problems = [];
const SW = 1080, SH = 1920;

// ---------- background motif ----------
const bg = $('#bg');
const motif = TH.motif || 'grid';
if (motif === 'grid') { bg.style.backgroundImage = 'linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px)'; bg.style.backgroundSize = '60px 60px'; }
if (motif === 'dots') { bg.style.backgroundImage = 'radial-gradient(var(--line) 2px,transparent 2px)'; bg.style.backgroundSize = '48px 48px'; }
if (motif === 'diag') { bg.style.backgroundImage = 'repeating-linear-gradient(45deg,var(--line) 0 2px,transparent 2px 34px)'; }
if (motif === 'waves') { bg.style.backgroundImage = 'radial-gradient(circle at 20% 30%,var(--line) 0,transparent 40%),radial-gradient(circle at 80% 70%,var(--line) 0,transparent 45%)'; }
for (let i = 0; i < (TH.floaters ?? 7); i++) {
  const d = el('div', 'float', '', bg); const sz = 30 + ((i * 41) % 80);
  d.style.cssText += `width:${sz}px;height:${sz}px;left:${(i * 137) % 960}px;top:${(i * 263) % 1700}px;border-radius:${motif === 'diag' ? '8px' : '50%'}`;
  tl.to(d, { y: (i % 2 ? -1 : 1) * (50 + i * 7), x: (i % 3 - 1) * 36, duration: 4, ease: 'sine.inOut', yoyo: true, repeat: Math.ceil(TOTAL / 4) }, 0);
}

// ---------- header ----------
$('#brand').textContent = SPEC.brand?.top || '';
if (SPEC.brand?.logo) $('#logo').src = SPEC.brand.logo; else $('#logo').style.display = 'none';
const tracker = $('#tracker');
SPEC.scenes.forEach((s, i) => {
  const e = el('i', '', '<b></b>', tracker);
  tl.fromTo(e.firstChild, { scaleX: 0 }, { scaleX: 1, duration: Math.max(.2, s.end - s.start), ease: 'none' }, s.start);
});

// ---------- characters ----------
const CH = SPEC.chars || { narrator: 'sami', buddy: 'nuro' };
const nar = $('#narrator'), bud = $('#buddy');
if (CH.narrator === 'none') nar.style.display = 'none';
if (CH.buddy === 'none') bud.style.display = 'none';
// Mirror via GSAP, not CSS: a CSS scaleX(-1) is decomposed by GSAP into rotation 180 + scaleY -1, so the first rotation tween turned Sami upside down (RAG video, Dec 3).
if (SPEC.layout === 'flip') gsap.set('#narrator', { scaleX: -1, rotation: 0, scaleY: 1 });
if (CH.narrator === 'sami') {
  gsap.set('#armR', { svgOrigin: '200 232' }); gsap.set('#armL', { svgOrigin: '200 232' });
  gsap.set('#foreR', { svgOrigin: '200 312' }); gsap.set('#foreL', { svgOrigin: '200 312' });
  gsap.set('#headG', { svgOrigin: '200 190' }); gsap.set('#sq', { svgOrigin: '200 600' });
}
const NPOSE = { idle: { a: 14, f: 10, b: -14, g: -10, h: 0 }, point: { a: -78, f: -6, b: -6, g: -4, h: -4 }, wave: { a: -150, f: -20, b: -8, g: -6, h: 4 }, think: { a: -40, f: -150, b: -8, g: -6, h: 8 }, shrug: { a: -38, f: -70, b: 38, g: 70, h: 0 }, cheer: { a: -150, f: -10, b: 150, g: 10, h: 0 }, hold: { a: -50, f: -60, b: 50, g: 60, h: 0 } };
function narPose(name, at) {
  const p = NPOSE[name] || NPOSE.idle;
  tl.to('#armR', { rotation: p.a, duration: .5, ease: 'power3.out' }, at); tl.to('#armL', { rotation: p.b, duration: .5, ease: 'power3.out' }, at);
  tl.to('#foreR', { rotation: p.f, duration: .5, ease: 'power3.out' }, at); tl.to('#foreL', { rotation: p.g, duration: .5, ease: 'power3.out' }, at);
  tl.to('#headG', { rotation: p.h, duration: .5, ease: 'power3.out' }, at);
}
const BPOSE = { idle: { r: 0, ar: 10, al: -10 }, point: { r: -4, ar: -70, al: -10 }, wave: { r: 3, ar: -140, al: -10 }, think: { r: 6, ar: -30, al: -10 }, cheer: { r: 0, ar: -150, al: 150 } };
function budPose(name, at) {
  const p = BPOSE[name] || BPOSE.idle;
  tl.to('#bArmR', { rotation: p.ar, duration: .5, ease: 'power3.out' }, at); tl.to('#bArmL', { rotation: p.al, duration: .5, ease: 'power3.out' }, at);
  tl.to('#bBody', { rotation: p.r, duration: .5, ease: 'power3.out' }, at);
}
if (CH.buddy === 'nuro' || CH.buddy === 'blob') { gsap.set('#bArmR', { svgOrigin: '250 215' }); gsap.set('#bArmL', { svgOrigin: '110 215' }); gsap.set('#bBody', { svgOrigin: '180 330' }); }
// idle motion + blinking
tl.to('#inner', { y: -6, duration: .6, yoyo: true, repeat: Math.ceil(TOTAL / .6), ease: 'sine.inOut' }, 0);
tl.to('#bFloat', { y: -14, duration: 1.1, yoyo: true, repeat: Math.ceil(TOTAL / 1.1), ease: 'sine.inOut' }, 0);
for (let t = 2; t < TOTAL; t += 3.1 + (t % 2)) { tl.to('.eye', { scaleY: .1, duration: .07, yoyo: true, repeat: 1, transformOrigin: '50% 50%' }, t); }
for (let t = 1; t < TOTAL; t += 2.3) { tl.to('.glow', { opacity: .55, duration: .5, yoyo: true, repeat: 1 }, t); }

// ---------- scene graph builder ----------
const TONES = ['paper', 'glass', 'accent', 'hot', 'ghost'];
function textRect(node) { const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect(); }
function inside(node) { // does the real text sit fully inside its owning box (minus nothing)? measured with a range, not scrollWidth
  const host = node.closest('.box,.doc,.chip') || node.parentElement; const a = textRect(node), b = host.getBoundingClientRect();
  return a.width < 1 || (a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1);
}
function fit(node, minPx = 16) {
  let fs = parseFloat(getComputedStyle(node).fontSize); let guard = 60;
  while (guard-- > 0 && fs > minPx && !inside(node)) { fs -= 2; node.style.fontSize = fs + 'px'; }
}
const ICONS = { doc: 'M6 2h9l5 5v15H6z M14 2v6h6 M9 13h8 M9 17h8', search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14z M21 21l-5-5', scissors: 'M6 6m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M6 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M8 8l12 12 M8 16L20 4', brain: 'M9 4a3 3 0 0 0-3 3a3 3 0 0 0-2 5a3 3 0 0 0 2 5a3 3 0 0 0 6 2V4a3 3 0 0 0-3 0z M15 4a3 3 0 0 1 3 3a3 3 0 0 1 2 5a3 3 0 0 1-2 5a3 3 0 0 1-6 2', book: 'M4 4h6a3 3 0 0 1 2 1a3 3 0 0 1 2-1h6v15h-6a3 3 0 0 0-2 1a3 3 0 0 0-2-1H4z M12 5v15', bulb: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z', gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2', lock: 'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4', cloud: 'M7 18a4 4 0 0 1 0-8a6 6 0 0 1 11 2a3 3 0 0 1-1 6z', db: 'M4 6c0-2 16-2 16 0v12c0 2-16 2-16 0z M4 12c0 2 16 2 16 0 M4 6c0 2 16 2 16 0', check: 'M4 12l5 5L20 6', x: 'M5 5l14 14 M19 5L5 19', star: 'M12 3l3 6 6 1-4.5 4.5L18 21l-6-3-6 3 1.5-6.5L3 10l6-1z', clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M12 7v5l3 2', user: 'M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8z M4 21c0-5 16-5 16 0', chat: 'M4 4h16v12H9l-5 4z', code: 'M8 7l-5 5l5 5 M16 7l5 5l-5 5 M14 4l-4 16', chart: 'M4 20V4 M4 20h16 M8 16v-5 M12 16V8 M16 16v-8', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1 M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', layers: 'M12 3l9 5-9 5-9-5z M3 13l9 5 9-5', bolt: 'M13 2L4 14h7l-1 8 9-12h-7z', heart: 'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2a4.5 4.5 0 0 1 8 2c0 6-8 11-8 11z', globe: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18', mail: 'M3 5h18v14H3z M3 6l9 7 9-7', shield: 'M12 3l8 3v6c0 5-4 8-8 9c-4-1-8-4-8-9V6z', flag: 'M5 21V4 M5 4h12l-2 4 2 4H5' };
const iconSvg = (name) => ICONS[name] ? `<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name]}"/></svg>` : esc(name);
const reg = { ids: {}, anims: [], fits: [], boxes: [] };
function mk(n, par, sc) {
  const k = n.k || 'box'; let e;
  const common = (x) => { if (n.id) reg.ids[sc.i + ':' + n.id] = x; x.dataset.at = n.at != null ? n.at : ''; x.dataset.in = n.in || 'pop'; if (n.out != null) x.dataset.out = n.out; if (n.w) x.style.width = n.w + 'px'; if (n.h) x.style.height = n.h + 'px'; if (n.grow) x.style.flex = n.grow; if (n.style) x.style.cssText += n.style; reg.anims.push({ e: x, n, sc }); return x; };
  if (k === 'row' || k === 'col' || k === 'grid') {
    e = el('div', 'g ' + k, '', par);
    if (n.gap != null) e.style.gap = n.gap + 'px';
    if (k === 'grid') e.style.gridTemplateColumns = `repeat(${n.cols || 2},1fr)`;
    if (n.align) e.style.alignItems = n.align; if (n.justify) e.style.justifyContent = n.justify;
    if (n.label) { const l = el('div', 'glabel', esc(n.label), e); l.dir = 'auto'; }
    (n.items || []).forEach((c) => mk(c, e, sc));
    return common(e);
  }
  if (k === 'box') {
    e = el('div', 'box t-' + (n.tone || 'paper') + (n.size ? ' s-' + n.size : ''), '', par);
    if (n.icon) el('div', 'icon', iconSvg(n.icon), e);
    const tx = el('div', 'btxt', esc(n.text || ''), e); tx.dir = 'auto'; reg.fits.push(tx);
    if (n.sub) { const s2 = el('div', 'bsub', esc(n.sub), e); s2.dir = 'auto'; reg.fits.push(s2); }
    if (n.tag) { const t = el('div', 'btag', esc(n.tag), e); t.dir = 'auto'; }
    reg.boxes.push(e);
    return common(e);
  }
  if (k === 'doc') { // paper document: title bar + text lines or skeleton lines
    e = el('div', 'doc', '', par);
    if (n.title) { const t = el('div', 'dtitle', esc(n.title), e); t.dir = 'auto'; }
    if (n.lines) n.lines.forEach((ln) => { const l = el('div', 'dline' + (ln.hl ? ' hl' : ''), esc(ln.t ?? ln), e); l.dir = 'auto'; reg.fits.push(l); });
    else if (n.skeleton) for (let i = 0; i < n.skeleton; i++) { const l = el('div', 'skel', '', e); l.style.width = (92 - ((i * 23) % 40)) + '%'; }
    reg.boxes.push(e);
    return common(e);
  }
  if (k === 'tokens') { // row of small chips; hl = [from,to] highlight range, hl2 second range
    e = el('div', 'tokens', '', par);
    (n.items || []).forEach((t, i) => { const c = el('div', 'chip' + (n.hl && i >= n.hl[0] && i <= n.hl[1] ? ' on' : '') + (n.hl2 && i >= n.hl2[0] && i <= n.hl2[1] ? ' on2' : ''), esc(t), e); c.dir = 'auto'; });
    return common(e);
  }
  if (k === 'text') { e = el('div', 'txt ' + (n.cls || ''), esc(n.text || ''), par); e.dir = 'auto'; if (n.size) e.style.fontSize = n.size + 'px'; if (n.color) e.style.color = n.color; reg.fits.push(e); return common(e); }
  if (k === 'emoji') { e = el('div', 'emo', ICONS[n.e || n.text] ? iconSvg(n.e || n.text) : esc(n.e || n.text), par); e.style.fontSize = (n.size || 120) + 'px'; e.style.color = 'var(--accent)'; return common(e); }
  if (k === 'stat') { e = el('div', 'stat', `<div class="big">${esc(n.big)}</div><div class="lab">${esc(n.label || '')}</div>`, par); $('.lab', e).dir = 'auto'; return common(e); }
  if (k === 'art') { e = el('div', 'art', ART[n.name] ? ART[n.name](n) : '', par); if (n.size) { e.style.width = n.size + 'px'; e.style.height = (n.sizeH || n.size) + 'px'; } return common(e); }
  if (k === 'tree') { // hierarchy, children evenly spread; arrows are generated
    e = el('div', 'tree', '', par); const lv = []; (function walk(x, d) { (lv[d] = lv[d] || []).push(x); (x.children || []).forEach((c) => walk(c, d + 1)); })(n.root, 0);
    lv.forEach((row, d) => { const r = el('div', 'g row trow', '', e); r.style.gap = '18px'; if (n.levels && n.levels[d]) el('div', 'glabel lvl', esc(n.levels[d]), r); row.forEach((x, i) => { x._id = x._id || (n.id || 't') + '_' + d + '_' + i; mk({ k: 'box', id: x._id, text: x.text, tone: x.tone || (d === 0 ? 'accent' : 'paper'), size: 'sm', at: x.at, in: x.in }, r, sc); }); });
    (function link(x) { (x.children || []).forEach((c) => { sc.arrows.push({ from: x._id, to: c.id || c._id, at: c.at, noHead: true }); link(c); }); })(n.root);
    return common(e);
  }

  if (k === 'bars') { // bar chart: items [{l,v}], hl = highlighted indexes
    e = el('div', 'bars', '', par); const mx = Math.max(1, ...(n.items || []).map((x) => x.v));
    (n.items || []).forEach((x, i) => { const c = el('div', 'bcol' + ((n.hl || []).includes(i) ? ' hl' : ''), '', e); const b = el('i', '', '', c); b.style.height = Math.max(8, 220 * x.v / mx) + 'px'; if (x.l) { const s2 = el('span', '', esc(x.l), c); s2.dir = 'auto'; } });
    return common(e);
  }
  if (k === 'scatter') { // semantic map: dots in clusters, one query star, nearest dots lit
    let seed = (n.seed || 7) * 9301 + 49297; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const W = 600, H = 380, cs = [[150, 120], [430, 110], [300, 280]]; const pts = [];
    for (let i = 0; i < (n.n || 28); i++) { const c = cs[i % 3]; pts.push([c[0] + (rnd() - .5) * 190, c[1] + (rnd() - .5) * 130]); }
    const q = cs[(n.focus || 0) % 3]; const near = pts.map((p, i) => [Math.hypot(p[0] - q[0], p[1] - q[1]), i]).sort((a, b) => a[0] - b[0]).slice(0, 4).map((x) => x[1]);
    e = el('div', 'scatter', `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${pts.map((p, i) => `<circle class="sd${near.includes(i) ? ' nr' : ''}" cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="${near.includes(i) ? 11 : 7}"/>`).join('')}<path class="sq" d="M${q[0]} ${q[1] - 24} l7 17 l18 2 l-14 12 l5 18 l-16 -10 l-16 10 l5 -18 l-14 -12 l18 -2z"/></svg>` + (n.label ? `<div class="slab">${esc(n.label)}</div>` : ''), par);
    return common(e);
  }
  if (k === 'cards') { // stack of small document cards (chunks); stagger = each card lands on its own beat (kills the dead middle of long scenes)
    e = el('div', 'cards', '', par);
    const step = n.step || 0.55, base = n.at != null ? n.at : 0;
    const kids = (n.items || []).map((it, i) => {
      const t = typeof it === 'string' ? it : (it.t ?? it.title ?? '');
      const sub = typeof it === 'string' ? null : (it.sub ?? it.s ?? null);
      const c = el('div', 'card' + ((n.hl || []).includes(i) ? ' hl' : ''), '', e);
      const h = el('div', 'ctag', esc(t), c); h.dir = 'auto'; reg.fits.push(h);
      // no placeholder skeleton bars: a card carries its title chip and, when the spec gives one, a real line
      if (sub) { const l = el('div', 'csub', esc(sub), c); l.dir = 'auto'; reg.fits.push(l); }
      return c; });
    if (n.stagger && kids.length) { n.in = 'none'; kids.forEach((c, i) => reg.anims.push({ e: c, n: { at: base + i * step, in: 'pop' }, sc })); }
    return common(e);
  }
  if (k === 'compare') { // two columns: left (bad/before) vs right (good/after); at2 = right column lands on its own beat
    e = el('div', 'cmp', '', par);
    const cols = [];
    ['left', 'right'].forEach((side, si) => { const d = n[side] || {}; const c = el('div', 'cmpc ' + (n.verdict ? (si ? 'good' : 'bad') : (si ? 'good' : 'neu')), '', e); cols.push(c); const h = el('div', 'cmph', esc(d.title || ''), c); h.dir = 'auto'; (d.items || []).forEach((t) => { const r = el('div', 'cmpi', `<b>${n.verdict ? (si ? '\u2713' : '\u2717') : '\u2022'}</b><span>${esc(t)}</span>`, c); $('span', r).dir = 'auto'; reg.fits.push($('span', r)); }); });
    if (n.at2 != null && cols.length === 2) { n.in = 'none'; cols.forEach((c, si) => reg.anims.push({ e: c, n: { at: si ? n.at2 : n.at, in: si ? 'right' : 'left' }, sc })); }
    return common(e);
  }
  e = el('div', 'txt', esc(n.text || ''), par); return common(e);
}

// ---------- illustration library (SVG, themed via CSS vars) ----------
const ART = {
  shelf: (n) => { let b = ''; const cols = ['var(--accent)', 'var(--accent2)', 'var(--paper)', 'var(--hot)']; for (let r = 0; r < 4; r++) { let x = 10; for (let i = 0; i < 12; i++) { const w = 22 + ((i * 7 + r * 5) % 18), h = 90 + ((i * 13 + r * 9) % 50); b += `<rect class="bk" x="${x}" y="${(r + 1) * 150 - h}" width="${w}" height="${h}" rx="4" fill="${cols[(i + r) % 4]}" opacity=".85"/>`; x += w + 6; } b += `<rect x="0" y="${(r + 1) * 150}" width="560" height="10" rx="4" fill="var(--line2)"/>`; } return `<svg viewBox="0 0 560 620" width="100%" height="100%">${b}</svg>`; },
  funnel: () => `<svg viewBox="0 0 400 360" width="100%" height="100%"><path d="M20 30 H380 L240 190 V330 H160 V190 Z" fill="none" stroke="var(--accent)" stroke-width="8" stroke-linejoin="round"/><g class="drip"><circle cx="100" cy="10" r="10" fill="var(--accent2)"/><circle cx="200" cy="0" r="10" fill="var(--paper)"/><circle cx="300" cy="10" r="10" fill="var(--hot)"/></g></svg>`,
  gears: () => { const g = (cx, cy, r, c) => { let t = ''; for (let i = 0; i < 10; i++) t += `<rect x="${cx - 10}" y="${cy - r - 16}" width="20" height="26" rx="4" fill="${c}" transform="rotate(${i * 36} ${cx} ${cy})"/>`; return `<g class="gear">${t}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/><circle cx="${cx}" cy="${cy}" r="${r * .4}" fill="var(--bg)"/></g>`; }; return `<svg viewBox="0 0 420 320" width="100%" height="100%">${g(140, 170, 70, 'var(--accent)')}${g(290, 120, 48, 'var(--accent2)')}</svg>`; },
  network: () => { const pts = [[60, 60], [210, 40], [340, 110], [120, 190], [260, 220], [60, 300], [350, 290], [200, 330]]; const ed = [[0, 1], [1, 2], [0, 3], [1, 4], [3, 4], [2, 4], [3, 5], [4, 6], [4, 7], [5, 7], [6, 7]]; return `<svg viewBox="0 0 420 380" width="100%" height="100%">${ed.map(([a, b]) => `<line class="ed" x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="var(--line2)" stroke-width="4"/>`).join('')}${pts.map((p, i) => `<circle class="nd" cx="${p[0]}" cy="${p[1]}" r="${i % 3 ? 16 : 22}" fill="${i % 3 ? 'var(--accent2)' : 'var(--accent)'}"/>`).join('')}</svg>`; },
  magnifier: () => `<svg viewBox="0 0 360 360" width="100%" height="100%"><g class="mag"><circle cx="150" cy="150" r="100" fill="rgba(255,255,255,.06)" stroke="var(--accent)" stroke-width="14"/><line x1="224" y1="224" x2="320" y2="320" stroke="var(--accent)" stroke-width="22" stroke-linecap="round"/></g></svg>`,
  clock: () => `<svg viewBox="0 0 320 320" width="100%" height="100%"><circle cx="160" cy="160" r="130" fill="none" stroke="var(--accent)" stroke-width="12"/><line class="hand" x1="160" y1="160" x2="160" y2="70" stroke="var(--paper)" stroke-width="12" stroke-linecap="round"/><line class="hand2" x1="160" y1="160" x2="230" y2="160" stroke="var(--accent2)" stroke-width="10" stroke-linecap="round"/></svg>`,
  scale: () => `<svg viewBox="0 0 420 320" width="100%" height="100%"><line x1="210" y1="40" x2="210" y2="290" stroke="var(--line2)" stroke-width="10"/><rect x="130" y="286" width="160" height="14" rx="6" fill="var(--line2)"/><g class="beam"><line x1="60" y1="70" x2="360" y2="70" stroke="var(--accent)" stroke-width="12" stroke-linecap="round"/><path d="M60 70 L20 170 H100 Z" fill="var(--accent2)"/><path d="M360 70 L320 170 H400 Z" fill="var(--hot)"/></g></svg>`,
  path: () => `<svg viewBox="0 0 420 320" width="100%" height="100%"><path class="trail" d="M30 280 C120 280 90 160 200 170 S300 60 390 40" fill="none" stroke="var(--accent)" stroke-width="12" stroke-linecap="round" stroke-dasharray="4 22"/><circle cx="30" cy="280" r="16" fill="var(--accent2)"/><path d="M390 20 v50 M390 20 l36 14 l-36 14" stroke="var(--hot)" stroke-width="10" fill="var(--hot)"/></svg>`,
  rocket: () => `<svg viewBox="0 0 260 360" width="100%" height="100%"><g class="rk"><path d="M130 20 C190 80 190 190 160 260 H100 C70 190 70 80 130 20Z" fill="var(--paper)"/><circle cx="130" cy="120" r="26" fill="var(--accent)"/><path d="M100 230 L50 290 L100 270Z M160 230 L210 290 L160 270Z" fill="var(--accent2)"/><path class="fl" d="M108 262 Q130 340 152 262Z" fill="var(--hot)"/></g></svg>`,
  shield: () => `<svg viewBox="0 0 260 300" width="100%" height="100%"><path d="M130 14 L240 54 V140 C240 210 190 262 130 288 C70 262 20 210 20 140 V54Z" fill="none" stroke="var(--accent)" stroke-width="12"/><path class="ck" d="M80 150 L120 192 L184 108" fill="none" stroke="var(--accent2)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  bars: () => `<svg viewBox="0 0 400 260" width="100%" height="100%">${[70, 130, 100, 190, 160, 230].map((h, i) => `<rect class="bar" x="${20 + i * 62}" y="${250 - h}" width="44" height="${h}" rx="8" fill="${i % 2 ? 'var(--accent2)' : 'var(--accent)'}"/>`).join('')}</svg>`,
  puzzle: () => `<svg viewBox="0 0 360 260" width="100%" height="100%"><rect class="pz" x="20" y="60" width="140" height="140" rx="16" fill="var(--accent)"/><circle cx="160" cy="130" r="26" fill="var(--accent)"/><rect class="pz" x="190" y="60" width="140" height="140" rx="16" fill="var(--accent2)"/><circle cx="190" cy="130" r="26" fill="var(--bg)"/></svg>`,
};

// ---------- scenes ----------
const artBox = $('#art');
const captionBox = $('#cap');
const titleBox = $('#title');
const scenes = [];
SPEC.scenes.forEach((s, i) => {
  const sc = { s, i, arrows: [], wrap: null };
  const wrap = el('div', 'scene', '', artBox); sc.wrap = wrap; wrap.style.opacity = 0;
  const inner = el('div', 'artinner', '', wrap); sc.inner = inner;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'arrows'); svg.innerHTML = '<defs></defs>'; sc.svg = svg;
  const body = el('div', 'artbody ' + (s.layout || 'col'), '', inner);
  if (s.stage) (Array.isArray(s.stage) ? s.stage : [s.stage]).forEach((n) => mk(n, body, sc));
  body.appendChild(svg);
  (s.arrows || []).forEach((a) => sc.arrows.push(a));
  const t = el('div', 'stitle', '', titleBox); t.style.opacity = 0; t.dir = 'auto';
  t.innerHTML = String(s.title || '').split(/(\*[^*]+\*)/).map((p) => (p.startsWith('*') ? `<span class="kw">${esc(p.slice(1, -1))}</span>` : esc(p))).join('');
  if (s.steps && s.steps.labels) { const sp = el('div', 'steps', s.steps.labels.map((l, j) => `<span class="${j === s.steps.active ? 'on' : ''}">${String(j + 1).padStart(2, '0')} ${esc(l)}</span>`).join(''), t); }
  sc.titleEl = t; scenes.push(sc);
});

function layoutAll() {
  // measure each scene while visible but transparent
  scenes.forEach((sc) => {
    sc.wrap.style.opacity = 0; sc.wrap.style.visibility = 'hidden';
  });
  reg.fits.forEach((f) => { f.closest('.scene').style.visibility = 'hidden'; });
  scenes.forEach((sc) => {
    sc.wrap.style.visibility = 'visible'; sc.wrap.style.opacity = 0;
    const fits = sc.wrap.querySelectorAll('.btxt,.bsub,.dline,.txt'); fits.forEach((f) => fit(f));
    // auto-scale the whole diagram group to the art region (DiagramAutoScale)
    sc.inner.style.transform = ''; const box = sc.inner.getBoundingClientRect(); const body = $('.artbody', sc.inner).getBoundingClientRect();
    const A = artBox.getBoundingClientRect();
    const kx = (A.width - 10) / body.width, ky = (A.height - 10) / body.height; sc.k = Math.min(TH.maxScale || 2.1, kx, ky);
    sc.inner.style.transformOrigin = '50% 50%'; sc.inner.style.transform = `scale(${sc.k})`;
    // arrows from the layout rects (unscaled coordinates)
    const ib = sc.inner.getBoundingClientRect(); const bodyEl = $('.artbody', sc.inner);
    const rectOf = (id) => { const e = reg.ids[sc.i + ':' + id]; if (!e) { problems.push('arrow endpoint missing: ' + id); return null; } const r = e.getBoundingClientRect(); const bb = bodyEl.getBoundingClientRect(); return { x: (r.left - bb.left) / sc.k, y: (r.top - bb.top) / sc.k, w: r.width / sc.k, h: r.height / sc.k }; };
    const bodyW = bodyEl.offsetWidth, bodyH = bodyEl.offsetHeight;
    sc.svg.setAttribute('viewBox', `0 0 ${bodyW} ${bodyH}`); sc.svg.style.width = bodyW + 'px'; sc.svg.style.height = bodyH + 'px';
    sc.svgPaths = [];
    sc.arrows.forEach((a, ai) => {
      const A1 = rectOf(a.from), B1 = rectOf(a.to); if (!A1 || !B1) return;
      const ac = { x: A1.x + A1.w / 2, y: A1.y + A1.h / 2 }, bc = { x: B1.x + B1.w / 2, y: B1.y + B1.h / 2 };
      let p1, p2; const dx = bc.x - ac.x, dy = bc.y - ac.y;
      if (Math.abs(dy) * 1.0 >= Math.abs(dx) * .6) { p1 = { x: ac.x, y: dy > 0 ? A1.y + A1.h : A1.y }; p2 = { x: bc.x, y: dy > 0 ? B1.y : B1.y + B1.h }; }
      else { p1 = { x: dx > 0 ? A1.x + A1.w : A1.x, y: ac.y }; p2 = { x: dx > 0 ? B1.x : B1.x + B1.w, y: bc.y }; }
      const gapPad = a.noHead ? 0 : 10; // head sits just before the target edge
      const vert = Math.abs(p2.y - p1.y) >= Math.abs(p2.x - p1.x);
      let dEnd = { x: p2.x, y: p2.y }; if (!a.noHead) { if (vert) dEnd.y -= Math.sign(p2.y - p1.y) * gapPad; else dEnd.x -= Math.sign(p2.x - p1.x) * gapPad; }
      const mx = (p1.x + dEnd.x) / 2, my = (p1.y + dEnd.y) / 2;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const d = vert ? `M${p1.x} ${p1.y} C${p1.x} ${my} ${dEnd.x} ${my} ${dEnd.x} ${dEnd.y}` : `M${p1.x} ${p1.y} C${mx} ${p1.y} ${mx} ${dEnd.y} ${dEnd.x} ${dEnd.y}`;
      path.setAttribute('d', d); path.setAttribute('class', 'arr' + (a.hot ? ' hot' : '')); sc.svg.appendChild(path);
      let head = null;
      if (!a.noHead) { head = document.createElementNS('http://www.w3.org/2000/svg', 'path'); const s2 = 14; const ang = vert ? (p2.y > p1.y ? 90 : -90) : (p2.x > p1.x ? 0 : 180);
        head.setAttribute('d', `M0 0 L${-s2 * 1.4} ${-s2} L${-s2 * 1.4} ${s2} Z`); head.setAttribute('transform', `translate(${p2.x} ${p2.y}) rotate(${ang})`); head.setAttribute('class', 'arrhead' + (a.hot ? ' hot' : '')); sc.svg.appendChild(head); }
      if (a.label) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.setAttribute('x', mx + 14); t.setAttribute('y', my); t.setAttribute('class', 'arrlab'); t.textContent = a.label; sc.svg.appendChild(t); sc.svgPaths.push({ lab: t, a }); }
      sc.svgPaths.push({ path, head, a, p1, p2 });
      // QA: endpoints must sit on element edges
      const onEdge = (pt, r) => pt.x >= r.x - 2 && pt.x <= r.x + r.w + 2 && pt.y >= r.y - 2 && pt.y <= r.y + r.h + 2;
      if (!onEdge(p1, A1) || !onEdge(p2, B1)) problems.push(`scene ${sc.i} arrow ${a.from}->${a.to} not attached`);
    });
    // QA: overflow
    sc.wrap.querySelectorAll('.btxt,.bsub,.dline').forEach((f) => { if (!inside(f)) problems.push(`scene ${sc.i} text overflows its box: ${f.textContent.slice(0, 30)}`); });
    sc.wrap.querySelectorAll('.box,.doc').forEach((b) => { const r = b.getBoundingClientRect(), a2 = artBox.getBoundingClientRect(); if (r.left < a2.left - 2 || r.right > a2.right + 2 || r.top < a2.top - 2 || r.bottom > a2.bottom + 2) problems.push(`scene ${sc.i} box outside art area`); });
    sc.wrap.style.opacity = 0;
  });
}
layoutAll();

// ---------- animation ----------
const ENTER = {
  pop: (e, t) => tl.fromTo(e, { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: .65, ease: 'back.out(1.25)' }, t),
  rise: (e, t) => tl.fromTo(e, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'power3.out' }, t),
  left: (e, t) => tl.fromTo(e, { x: -160, opacity: 0 }, { x: 0, opacity: 1, duration: .75, ease: 'power3.out' }, t),
  right: (e, t) => tl.fromTo(e, { x: 160, opacity: 0 }, { x: 0, opacity: 1, duration: .75, ease: 'power3.out' }, t),
  drop: (e, t) => tl.fromTo(e, { y: -120, opacity: 0, rotation: -6 }, { y: 0, opacity: 1, rotation: 0, duration: .75, ease: 'back.out(1.2)' }, t),
  fade: (e, t) => tl.fromTo(e, { opacity: 0 }, { opacity: 1, duration: .65, ease: 'sine.inOut' }, t),
  zoom: (e, t) => tl.fromTo(e, { scale: 1.7, opacity: 0 }, { scale: 1, opacity: 1, duration: .7, ease: 'power3.out' }, t),
  none: (e, t) => tl.set(e, { opacity: 1 }, t),
};
function titleHtml() { }
scenes.forEach((sc) => {
  const s = sc.s, S = s.start, E = s.end; const D = E - S;
  const first = sc.i === 0, last = sc.i === scenes.length - 1;
  tl.set(sc.wrap, { opacity: 1 }, Math.max(0, S - .01)); tl.set(sc.wrap, { opacity: 0 }, E + .25);
  if (SPEC.fx) {
    // zoom-through: the old scene rushes toward the camera and blurs out, the next one arrives from depth
    tl.fromTo(sc.wrap, { opacity: 0, scale: .72, rotationY: first ? 0 : -14, filter: first ? 'blur(0px)' : 'blur(14px)' }, { opacity: 1, scale: 1, rotationY: 0, filter: 'blur(0px)', duration: .75, ease: 'expo.out' }, Math.max(0, S - .2));
    if (!last) tl.to(sc.wrap, { opacity: 0, scale: 1.55, rotationY: 12, filter: 'blur(16px)', duration: .5, ease: 'power3.in' }, E - .32);
  } else {
  tl.fromTo(sc.wrap, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: .6, ease: 'power3.out' }, Math.max(0, S - .12));
  if (!last) tl.to(sc.wrap, { opacity: 0, scale: .98, duration: .45, ease: 'sine.inOut' }, E - .22);
  }
  tl.fromTo(sc.titleEl, { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out' }, S + .05);
  if (!last) tl.to(sc.titleEl, { opacity: 0, y: -20, duration: .3 }, E - .25);
  tl.fromTo(sc.inner, { y: 12 }, { y: -8, duration: D, ease: 'sine.inOut' }, S);
  // elements
  let auto = S + .5;
  const anims = reg.anims.filter((x) => x.sc === sc);
  anims.forEach((x) => {
    const n = x.n; const at = n.at != null ? n.at : (auto += .35);
    const t0 = Math.max(S + .05, at);
    tl.set(x.e, { opacity: 0 }, 0);
    (ENTER[n.in || 'pop'] || ENTER.pop)(x.e, t0);
    if (n.pulse) tl.to(x.e, { scale: 1.06, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, t0 + .6);
    if (n.pulse2 != null) tl.to(x.e, { scale: 1.06, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, n.pulse2);
    if (n.out != null) tl.to(x.e, { opacity: 0, scale: .8, duration: .3 }, n.out);
  });
  // arrows draw in
  (sc.svgPaths || []).forEach((p) => {
    if (p.lab) { tl.set(p.lab, { opacity: 0 }, 0); tl.to(p.lab, { opacity: 1, duration: .3 }, p.a.at != null ? p.a.at : S + 1); return; }
    const len = p.path.getTotalLength(); const at = p.a.at != null ? p.a.at : (auto += .3);
    tl.set(p.path, { strokeDasharray: len, strokeDashoffset: len }, 0); if (p.head) tl.set(p.head, { opacity: 0 }, 0);
    tl.to(p.path, { strokeDashoffset: 0, duration: .5, ease: 'power2.inOut' }, Math.max(S + .1, at));
    if (p.head) tl.to(p.head, { opacity: 1, duration: .15 }, Math.max(S + .1, at) + .4);
  });
  // art-specific motion
  const w = sc.wrap;
  w.querySelectorAll('.gear').forEach((g, gi) => tl.to(g, { rotation: gi ? -360 : 360, svgOrigin: gi ? '290 120' : '140 170', duration: Math.max(4, D), ease: 'none' }, S));
  w.querySelectorAll('.nd').forEach((c, ci) => tl.to(c, { scale: 1.25, transformOrigin: '50% 50%', duration: .5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, S + 1 + ci * .15));
  w.querySelectorAll('.mag').forEach((c) => tl.to(c, { x: 80, y: 40, duration: D / 2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, S + .6));
  w.querySelectorAll('.hand').forEach((c) => tl.to(c, { rotation: 360, svgOrigin: '160 160', duration: D, ease: 'none' }, S)); w.querySelectorAll('.hand2').forEach((c) => tl.to(c, { rotation: 30, svgOrigin: '160 160', duration: D, ease: 'none' }, S));
  w.querySelectorAll('.beam').forEach((c) => tl.fromTo(c, { rotation: -10, svgOrigin: '210 70' }, { rotation: 10, svgOrigin: '210 70', duration: 1.4, yoyo: true, repeat: Math.ceil(D / 1.4), ease: 'sine.inOut' }, S + .5));
  w.querySelectorAll('.rk').forEach((c) => tl.fromTo(c, { y: 90 }, { y: -60, duration: D, ease: 'power1.in' }, S));
  w.querySelectorAll('.ck').forEach((c) => { const L = c.getTotalLength(); tl.fromTo(c, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: .6 }, S + 1); });
  w.querySelectorAll('.bcol i').forEach((c, bi) => { const n0 = c.closest('.bars'); const t0 = n0.dataset.at !== '' ? +n0.dataset.at : S + .8; tl.fromTo(c, { scaleY: 0 }, { scaleY: 1, duration: .55, ease: 'back.out(1.4)' }, t0 + .1 + bi * .12); });
  w.querySelectorAll('.scatter .sd').forEach((c, ci) => { const n0 = c.closest('.scatter'); const t0 = n0.dataset.at !== '' ? +n0.dataset.at : S + .8; tl.fromTo(c, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .5, ease: 'power3.out' }, t0 + ci * .03); });
  w.querySelectorAll('.scatter .nr').forEach((c, ci) => tl.to(c, { scale: 1.5, transformOrigin: '50% 50%', duration: .35, yoyo: true, repeat: 3, ease: 'sine.inOut' }, S + D * .55 + ci * .1));
  w.querySelectorAll('.bar').forEach((c, bi) => tl.fromTo(c, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: .5, ease: 'back.out(1.5)' }, S + .6 + bi * .12));
  w.querySelectorAll('.bk').forEach((c, bi) => tl.fromTo(c, { opacity: 0, y: -20 }, { opacity: .85, y: 0, duration: .3 }, S + .1 + bi * .02));
  w.querySelectorAll('.drip circle').forEach((c, ci) => tl.fromTo(c, { y: 0, opacity: 1 }, { y: 200, opacity: 0, duration: 1.2, repeat: Math.ceil(D / 1.2), delay: ci * .3, ease: 'power1.in' }, S + .4));
  w.querySelectorAll('.pz').forEach((c, ci) => tl.fromTo(c, { x: ci ? 70 : -70 }, { x: 0, duration: .6, ease: 'back.out(1.6)' }, S + .8));
  w.querySelectorAll('.trail').forEach((c) => tl.to(c, { strokeDashoffset: -240, duration: D, ease: 'none' }, S));
  // characters
  if (CH.narrator === 'sami') narPose(s.narrator || 'point', S + .25);
  if (CH.buddy === 'nuro') budPose(s.buddy || 'idle', S + .35);
  if (s.shake) tl.fromTo(stage, { x: 0 }, { x: 6, duration: .05, yoyo: true, repeat: 5 }, s.shake);
});

// ---------- captions (phrase level, real timings) ----------
(SPEC.captions || []).forEach((c, i) => {
  const e = el('div', 'capline', '', captionBox); e.dir = 'auto';
  e.innerHTML = '<span>' + String(c.t).split(/(\*[^*]+\*)/).map((p) => (p.startsWith('*') ? `<b class="kw">${esc(p.slice(1, -1))}</b>` : esc(p))).join('') + '</span>';
  if (SPEC.fx && c.words && c.words.length) { // kinetic typography: every word lights up and pops exactly when it is spoken
    const sp0 = e.firstChild; const kws = [...sp0.querySelectorAll('.kw')].map((x) => x.textContent);
    sp0.innerHTML = c.words.map((w, k) => `<i class="kw-w${kws.some((q) => q.includes(w[0]) || w[0].includes(q)) ? ' kk' : ''}" data-k="${k}">${esc(w[0])}</i>`).join(' ');
    sp0.querySelectorAll('i').forEach((wi, k) => { const w = c.words[k]; const ws = Math.max(0, w[1]), we = Math.max(ws + .12, w[2]);
      tl.set(wi, { opacity: .38, y: 0, scale: 1 }, 0);
      tl.to(wi, { opacity: 1, y: -7, scale: wi.classList.contains('kk') ? 1.22 : 1.10, duration: .13, ease: 'power3.out' }, ws);
      tl.to(wi, { y: 0, scale: 1, duration: .28, ease: 'power2.out' }, Math.min(we, ws + .16));
      if (wi.classList.contains('kk') && CH.buddy !== 'none') tl.to('#bFloat', { y: -34, duration: .16, yoyo: true, repeat: 1, ease: 'power2.out' }, ws);
    });
  }
  const nx = (SPEC.captions || [])[i + 1]; const t0 = c.start, t1 = nx ? Math.min(c.end, nx.start) : c.end;
  if (CH.narrator === 'sami') tl.fromTo('#sq', { y: 0 }, { y: -7, duration: .14, yoyo: true, repeat: 1, ease: 'sine.out' }, t0 + .05);
  tl.set(e, { opacity: 0 }, 0);
  tl.fromTo(e, { opacity: 0, y: 24, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: .3, ease: 'power3.out' }, t0);
  // fade must FINISH before the next caption enters (was: start at t1-.08, end t1+.07 -> 70ms double-caption flash;
  // for the last caption t1=TOTAL, so it also got cut mid-fade on the final frame)
  tl.to(e, { opacity: 0, duration: .22 }, Math.max(t0 + .2, t1 - .30));
  const sp = e.firstChild; let fs = 56; e.style.opacity = 1;
  while (fs > 30 && (sp.getBoundingClientRect().height > 150 || sp.getBoundingClientRect().width > 990)) { fs -= 2; e.style.fontSize = fs + 'px'; }
  e.style.opacity = 0;
  if (sp.getBoundingClientRect().height > 154 || sp.getBoundingClientRect().width > 992) problems.push('caption too big: ' + c.t.slice(0, 30));
});

// Placeholder guard (Dec 5, parent review): grey skeleton bars read as "still loading", not content.
try {
  const bars = document.querySelectorAll('.cards .card .skel');
  if (bars.length) problems.push(bars.length + ' placeholder skeleton bar(s) inside cards');
} catch (err) {}

// Raw-JSON guard (Dec 5: a cards item passed as {t,sub} rendered as its JSON source on screen).
try {
  const txt = document.body.innerText || '';
  if (txt.indexOf('{\"') >= 0 || txt.indexOf("{'") >= 0) problems.push('raw JSON visible in a scene');
} catch (err) {}

// Caption safe area (Dec 5): no caption may sit closer than 40px to the frame edge on a 1080-wide frame.
try {
  [...captionBox.children].forEach((line, i) => {
    const c = (SPEC.captions || [])[i]; const sp2 = line.firstChild; if (!c || !sp2) return;
    const r = sp2.getBoundingClientRect(), pb = captionBox.getBoundingClientRect();
    const l = r.left - pb.left, rt = pb.right - r.right;
    if (l < 40 || rt < 40) problems.push('caption too close to the frame edge (' + Math.round(Math.min(l, rt)) + 'px): ' + c.t.slice(0, 30));
  });
} catch (err) {}

// ---------- FX layer (SPEC.fx): depth, camera, light, particles, ring-draw ----------
if (SPEC.fx) {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const fxl = el('div', '', '', stage); fxl.id = 'fxlayer'; fxl.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden';
  // 3D perspective floor grid, scrolling toward the camera
  const floor = el('div', '', '', bg); floor.id = 'floor';
  tl.fromTo(floor, { backgroundPosition: '0px 0px' }, { backgroundPosition: '0px 1400px', duration: TOTAL, ease: 'none' }, 0);
  // parallax particle layers (far/mid/near) drifting up at different speeds
  [[16, 5, .18, .35], [12, 9, .3, .8], [7, 16, .5, 1.6]].forEach(([n, sz, op, sp], li) => {
    for (let i = 0; i < n; i++) {
      const d = el('div', 'pt', '', bg); const z = sz * (.6 + rnd() * .8);
      d.style.cssText += `width:${z}px;height:${z}px;left:${rnd() * 1040}px;top:${rnd() * 1900}px;opacity:${op};border-radius:50%;background:var(${li === 1 ? '--accent2' : '--accent'});filter:blur(${li === 2 ? 3 : 0}px)`;
      tl.to(d, { y: -(900 + rnd() * 700) * sp, x: (rnd() - .5) * 120 * sp, duration: TOTAL, ease: 'none' }, 0);
    }
  });
  // moving light sweep
  const sweep = el('div', '', '', fxl); sweep.id = 'lsweep';
  tl.fromTo(sweep, { x: -1500 }, { x: 1500, duration: 3.2, repeat: Math.ceil(TOTAL / 5), repeatDelay: 1.8, ease: 'sine.inOut' }, 1);
  el('div', '', '', fxl).id = 'vig';
  // camera: slow push/rotate per scene, alternating direction, with a little 3D yaw
  const camTargets = ['#art', '#title'];
  scenes.forEach((sc) => {
    const S = sc.s.start, E = sc.s.end, dir = sc.i % 2 ? -1 : 1;
    tl.fromTo('#art', { rotationZ: -1.4 * dir, rotationY: 5 * dir, x: -24 * dir, transformPerspective: 1300, scale: 1 }, { rotationZ: 1.4 * dir, rotationY: -5 * dir, x: 24 * dir, scale: 1.035, duration: E - S, ease: 'sine.inOut' }, S);
    // accent wipe at the scene boundary
    if (sc.i > 0) { const w = el('div', 'wipe', '', fxl); tl.fromTo(w, { x: -1700, opacity: 1 }, { x: 1700, duration: .62, ease: 'power3.inOut' }, S - .28); tl.set(w, { opacity: 0 }, S + .4); }
    else { /* first scene: nothing to wipe */ }
    // particle burst when the scene's first element lands
    const t0 = S + .45; for (let i = 0; i < 26; i++) {
      const p = el('div', 'burst', '', fxl); const ang = rnd() * Math.PI * 2, dist = 160 + rnd() * 380, sz = 6 + rnd() * 12;
      p.style.cssText += `width:${sz}px;height:${sz}px;left:${540 - sz / 2}px;top:${760 - sz / 2}px;background:var(${i % 3 ? '--accent' : '--accent2'});opacity:0`;
      tl.fromTo(p, { x: 0, y: 0, opacity: 1, scale: 1 }, { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, opacity: 0, scale: .1, duration: .9 + rnd() * .4, ease: 'power3.out' }, t0);
    }
    // ring that draws itself around the first box of the scene
    const bx = sc.wrap.querySelector('.box, .doc, .cmp, .cards .card'); if (bx) {
      const w = bx.offsetWidth, h = bx.offsetHeight, per = 2 * (w + h);
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ring.setAttribute('width', w + 24); ring.setAttribute('height', h + 24); ring.style.cssText = 'position:absolute;left:-12px;top:-12px;overflow:visible;pointer-events:none';
      ring.innerHTML = `<rect x="3" y="3" width="${w + 18}" height="${h + 18}" rx="30" fill="none" stroke="var(--accent2)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${per}" stroke-dashoffset="${per}" class="rg"/>`;
      if (getComputedStyle(bx).position === 'static') bx.style.position = 'relative'; bx.appendChild(ring);
      const rg = ring.firstChild; tl.to(rg, { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut' }, S + .5); tl.to(rg, { opacity: 0, duration: .5 }, S + 1.6);
    }
  });
  // character life: Sami leans in and the buddy bobs harder on every scene start
  scenes.forEach((sc) => { if (CH.narrator === 'sami') tl.fromTo('#narrator', { rotation: 0 }, { rotation: -3, duration: .4, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 100%' }, sc.s.start + .3); });
}

window.TOTAL = TOTAL;
let GL = null; if (SPEC.gl && window.make3D) GL = window.make3D($('#gl'), 1080, 1920, 7);
window.seek = (x) => { tl.totalTime(Math.min(Math.max(0, x), TOTAL), false);
  if (GL) { const sc = SPEC.scenes; let i = sc.findIndex((s) => x >= s.start && x < s.end); if (i < 0) i = sc.length - 1; const s = sc[i]; GL.render(x, i, (x - (s.end - 1.1)) / 1.0); } };
// Orientation guard (Dec 3: Sami rendered upside down for a whole video): characters must never be flipped vertically.
try {
  [0.05, 0.3, 0.6, 0.95].forEach((f) => {
    window.seek(TOTAL * f);
    ['narrator', 'buddy'].forEach((id) => {
      const e = document.getElementById(id); if (!e || e.style.display === 'none') return;
      const m = new DOMMatrixReadOnly(getComputedStyle(e).transform === 'none' ? undefined : getComputedStyle(e).transform);
      if (m.d < 0) problems.push(id + ' is flipped upside down at ' + (TOTAL * f).toFixed(1) + 's');
    });
  });
  window.seek(0);
} catch (err) {}
window.QA = () => problems;
window.DBG = () => scenes.map((sc) => ({ i: sc.i, k: sc.k, body: (() => { const b = $('.artbody', sc.inner); return [b.offsetWidth, b.offsetHeight]; })(), arrows: (sc.svgPaths || []).filter((p) => p.p1).map((p) => [p.p1, p.p2]) }));
