// Draws the pictures of the Vietnamese season and holiday themes as SVG, then renders them.
// Scenes: 556x462 like the existing theme pictures. Ornaments: small corner pieces for the wrapped panels.
import fs from 'fs';
import puppeteer from 'puppeteer';

const W = 556, H = 462;
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f = (n) => +n.toFixed(1);
const g = (x, y, body, extra = '') => `<g transform="translate(${f(x)} ${f(y)}) ${extra}">${body}</g>`;

const sky = (stops, id = 'sky') => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
const orb = (x, y, r, color, halo = color, id = 'orb', haloR = 3.2) => `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${halo}" stop-opacity=".55"/><stop offset="1" stop-color="${halo}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r * haloR}" fill="url(#${id})"/><circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
function hills(seed, y, amp, fill, op = 1, rough = 1) {
  const r = rng(seed), ph = [r() * 6, r() * 6, r() * 6], fr = [0.007 + r() * 0.006, 0.02 + r() * 0.012, 0.05 + r() * 0.03];
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 6) d += ` L${x} ${f(y - amp * (0.6 * Math.sin(x * fr[0] + ph[0]) + 0.3 * Math.sin(x * fr[1] + ph[1]) + 0.1 * rough * Math.sin(x * fr[2] + ph[2])))}`;
  return `<path d="${d} L${W} ${H}Z" fill="${fill}" opacity="${op}"/>`;
}
const mist = (y, h, color, op, id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0"/><stop offset=".5" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><rect y="${y}" width="${W}" height="${h}" fill="url(#${id})"/>`;
function flower(x, y, r, fill, core = '#fff1a8', rot = 0, n = 5, edge = '') {
  let s = '';
  for (let i = 0; i < n; i++) s += `<ellipse cy="${f(-r * 0.56)}" rx="${f(r * 0.4)}" ry="${f(r * 0.6)}" fill="${fill}" ${edge} transform="rotate(${f(rot + i * 360 / n)})"/>`;
  return g(x, y, s + `<circle r="${f(r * 0.22)}" fill="${core}"/>`);
}
const leaf = (x, y, len, angle, fill, op = 1) => g(x, y, `<path d="M0 0 C${f(len * 0.35)} ${f(-len * 0.32)} ${f(len * 0.8)} ${f(-len * 0.22)} ${len} 0 C${f(len * 0.8)} ${f(len * 0.22)} ${f(len * 0.35)} ${f(len * 0.32)} 0 0Z" fill="${fill}" opacity="${op}"/>`, `rotate(${f(angle)})`);
// A branch that forks: wood as tapering strokes, with something placed at its tips and along it.
function branch(seed, x, y, angle, len, width, depth, wood, deco, spread = 0.55) {
  const r = rng(seed);
  let woodS = '', decoS = '';
  (function grow(x0, y0, a, l, w, d) {
    const bend = (r() - 0.5) * 0.5, x1 = x0 + Math.cos(a + bend) * l, y1 = y0 + Math.sin(a + bend) * l;
    const cx = x0 + Math.cos(a) * l * 0.5 + (r() - 0.5) * l * 0.2, cy = y0 + Math.sin(a) * l * 0.5 + (r() - 0.5) * l * 0.2;
    woodS += `<path d="M${f(x0)} ${f(y0)} Q${f(cx)} ${f(cy)} ${f(x1)} ${f(y1)}" stroke="${wood}" stroke-width="${f(w)}" stroke-linecap="round" fill="none"/>`;
    const along = d === 0 ? 3 : 2;
    for (let i = 0; i < along; i++) { const t = 0.35 + r() * 0.65; decoS += deco(x0 + (x1 - x0) * t + (r() - 0.5) * 12, y0 + (y1 - y0) * t + (r() - 0.5) * 12, r, d); }
    if (d === 0) return;
    const kids = r() < 0.75 ? 2 : 3;
    for (let i = 0; i < kids; i++) grow(x1, y1, a + bend + (i - (kids - 1) / 2) * spread * (0.8 + r() * 0.6), l * (0.62 + r() * 0.2), Math.max(1, w * 0.62), d - 1);
  })(x, y, angle, len, width, depth);
  return woodS + decoS;
}
const dots = (seed, n, draw, box = [0, 0, W, H]) => { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += draw(box[0] + r() * box[2], box[1] + r() * box[3], r); return s; };
const star = (cx, cy, R, r, fill, rot = -90, extra = '') => { let p = ''; for (let i = 0; i < 10; i++) { const a = (rot + i * 36) * Math.PI / 180, q = i % 2 ? r : R; p += `${f(cx + Math.cos(a) * q)},${f(cy + Math.sin(a) * q)} `; } return `<polygon points="${p}" fill="${fill}" ${extra}/>`; };
function lantern(x, y, s, body = '#e23a2e', gold = '#ffd166', id = 'lg') {
  return g(x, y, `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#ffb347" stop-opacity=".5"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>
<circle r="${s * 2.3}" fill="url(#${id})"/><line y1="${-s * 2.4}" y2="${-s * 0.8}" stroke="${gold}" stroke-width="1"/>
<ellipse rx="${f(s * 0.72)}" ry="${f(s * 0.78)}" fill="${body}"/><ellipse rx="${f(s * 0.42)}" ry="${f(s * 0.78)}" fill="none" stroke="#ff8a5c" stroke-width=".8" opacity=".7"/><ellipse rx="${f(s * 0.14)}" ry="${f(s * 0.78)}" fill="none" stroke="#ff8a5c" stroke-width=".8" opacity=".7"/>
<ellipse cx="${f(-s * 0.2)}" cy="${f(-s * 0.2)}" rx="${f(s * 0.3)}" ry="${f(s * 0.42)}" fill="#ffd9a0" opacity=".28"/>
<rect x="${f(-s * 0.36)}" y="${f(-s * 0.9)}" width="${f(s * 0.72)}" height="${f(s * 0.17)}" rx="1" fill="${gold}"/><rect x="${f(-s * 0.36)}" y="${f(s * 0.73)}" width="${f(s * 0.72)}" height="${f(s * 0.17)}" rx="1" fill="${gold}"/>
<line y1="${f(s * 0.9)}" y2="${f(s * 1.9)}" stroke="${gold}" stroke-width="1.6"/><line x1="-2.5" x2="-2.5" y1="${f(s * 1.2)}" y2="${f(s * 1.85)}" stroke="${gold}" stroke-width=".8"/><line x1="2.5" x2="2.5" y1="${f(s * 1.2)}" y2="${f(s * 1.85)}" stroke="${gold}" stroke-width=".8"/>`);
}
function starLantern(x, y, s, id = 'sl', stick = true) {
  return g(x, y, `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#ffcf5c" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf5c" stop-opacity="0"/></radialGradient></defs>
<circle r="${s * 2.2}" fill="url(#${id})"/>${stick ? `<line x1="${f(s * 0.2)}" y1="${f(s)}" x2="${f(s * 1.3)}" y2="${f(s * 3.4)}" stroke="#c98b4a" stroke-width="1.6" stroke-linecap="round"/>` : `<line y1="${-s * 2.6}" y2="${-s}" stroke="#ffd166" stroke-width="1"/>`}
<circle r="${s}" fill="none" stroke="#ffd166" stroke-width="${f(s * 0.11)}"/>${star(0, 0, s * 0.98, s * 0.4, '#e9372f')}${star(0, 0, s * 0.56, s * 0.23, '#ffd84d')}
<path d="M0 ${-s * 0.98}L0 0M${f(s * 0.93)} ${f(-s * 0.3)}L0 0M${f(s * 0.58)} ${f(s * 0.79)}L0 0M${f(-s * 0.58)} ${f(s * 0.79)}L0 0M${f(-s * 0.93)} ${f(-s * 0.3)}L0 0" stroke="#ffb03a" stroke-width=".7" opacity=".8"/>
<path d="M${f(-s * 0.3)} ${f(s)}q-2 ${f(s * 0.5)} 0 ${f(s * 0.9)}M0 ${s}q-2 ${f(s * 0.6)} 0 ${f(s * 1.1)}M${f(s * 0.3)} ${f(s)}q-2 ${f(s * 0.5)} 0 ${f(s * 0.9)}" stroke="#ff6f61" stroke-width="1" fill="none"/>`);
}
function firework(seed, x, y, R, color, n = 18) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n + r() * 0.12, r0 = R * (0.25 + r() * 0.1), r1 = R * (0.75 + r() * 0.25);
    s += `<line x1="${f(Math.cos(a) * r0)}" y1="${f(Math.sin(a) * r0)}" x2="${f(Math.cos(a) * r1)}" y2="${f(Math.sin(a) * r1 + R * 0.06)}" stroke="${color}" stroke-width="1.3" stroke-linecap="round" opacity="${f(0.45 + r() * 0.4)}"/><circle cx="${f(Math.cos(a) * r1 * 1.08)}" cy="${f(Math.sin(a) * r1 * 1.08 + R * 0.1)}" r="${f(1 + r() * 1.1)}" fill="${color}"/>`;
  }
  return g(x, y, `<circle r="${f(R * 0.2)}" fill="${color}" opacity=".25"/>` + s);
}
const petal = (len, w) => `M0 0 C${f(w)} ${f(-len * 0.3)} ${f(w * 0.8)} ${f(-len * 0.8)} 0 ${-len} C${f(-w * 0.8)} ${f(-len * 0.8)} ${f(-w)} ${f(-len * 0.3)} 0 0Z`;
function lotus(x, y, s, pink = '#ff9db5', deep = '#e8668a') {
  let p = '';
  for (const [a, c, k] of [[-78, deep, 0.8], [78, deep, 0.8], [-52, pink, 0.95], [52, pink, 0.95], [-26, deep, 1], [26, deep, 1], [0, pink, 1.08]]) p += `<path d="${petal(s * k, s * 0.3)}" fill="${c}" transform="rotate(${a})"/>`;
  return g(x, y, `<path d="M0 0 q${f(s * 0.1)} ${f(s * 1.2)} ${f(-s * 0.1)} ${f(s * 2.4)}" stroke="#2c6b4c" stroke-width="2" fill="none"/>` + p + `<ellipse cy="${f(-s * 0.18)}" rx="${f(s * 0.16)}" ry="${f(s * 0.1)}" fill="#ffe28a"/>`);
}
const pad = (x, y, rx, fill, op = 1) => g(x, y, `<ellipse rx="${rx}" ry="${f(rx * 0.24)}" fill="${fill}" opacity="${op}"/><path d="M0 0L${f(rx * 0.9)} ${f(-rx * 0.1)}" stroke="#0a2a22" stroke-width="1" opacity=".5"/>`);
const pine = (x, y, h, fill) => g(x, y, [0, 1, 2, 3].map((i) => `<polygon points="0,${f(-h + i * h * 0.2)} ${f(h * (0.13 + i * 0.08))},${f(-h * 0.62 + i * h * 0.2)} ${f(-h * (0.13 + i * 0.08))},${f(-h * 0.62 + i * h * 0.2)}" fill="${fill}"/>`).join('') + `<rect x="${f(-h * 0.03)}" y="${f(-h * 0.05)}" width="${f(h * 0.06)}" height="${f(h * 0.08)}" fill="${fill}"/>`);
const swallow = (x, y, s, rot, fill = '#0b1410') => g(x, y, `<path d="M0 0 C-6 -7 -15 -9 -24 -5 C-16 -4 -10 -1 -6 4 L-12 15 L-3 8 L-1 17 L3 6 C8 -2 17 -7 26 -8 C16 -11 6 -8 0 0Z" fill="${fill}"/>`, `rotate(${rot}) scale(${s})`);
// Pieces of Vietnamese scenery, as silhouettes with lit openings.
function thapRua(x, y, s, fill, lit) {
  const arch = (cx, cy, w, h) => `<path d="M${cx - w / 2} ${cy} v${-h + w / 2} a${w / 2} ${w / 2} 0 0 1 ${w} 0 v${h - w / 2}Z" fill="${lit}"/>`;
  const body = `<ellipse cy="2" rx="46" ry="6" fill="${fill}"/><rect x="-30" y="-26" width="60" height="26" fill="${fill}"/>${[-18, 0, 18].map((c) => arch(c, -3, 9, 17)).join('')}
<rect x="-33" y="-29" width="66" height="4" fill="${fill}"/><rect x="-21" y="-48" width="42" height="20" fill="${fill}"/>${[-9, 9].map((c) => arch(c, -31, 8, 13)).join('')}
<rect x="-24" y="-51" width="48" height="4" fill="${fill}"/><rect x="-12" y="-64" width="24" height="14" fill="${fill}"/>${arch(0, -52, 7, 9)}
<path d="M-15 -64h30l-4 -5h-22z" fill="${fill}"/><rect x="-1.5" y="-77" width="3" height="9" fill="${fill}"/>`;
  return g(x, y, body, `scale(${s})`) + g(x, y + 7 * s, body, `scale(${s} ${-s * 0.9})`).replace('<g ', '<g opacity=".22" ');
}
const roof = (x, y, s, fill, lit) => g(x, y, `<path d="M-70 0 C-52 -4 -40 -12 -34 -24 L34 -24 C40 -12 52 -4 70 0 C56 0 46 2 40 6 L-40 6 C-46 2 -56 0 -70 0Z" fill="${fill}"/><path d="M-22 -24 C-14 -30 -8 -38 -6 -46 L6 -46 C8 -38 14 -30 22 -24Z" fill="${fill}"/><rect x="-36" y="6" width="72" height="30" fill="${fill}"/>${[-22, 0, 22].map((c) => `<rect x="${c - 6}" y="12" width="12" height="18" fill="${lit}"/>`).join('')}<rect x="-44" y="36" width="88" height="5" fill="${fill}"/>`, `scale(${s})`);
function flagTower(x, y, s, fill, lit) {
  return g(x, y, `<rect x="-52" y="-12" width="104" height="12" fill="${fill}"/><rect x="-40" y="-24" width="80" height="12" fill="${fill}"/><rect x="-28" y="-36" width="56" height="12" fill="${fill}"/>
<polygon points="-11,-36 11,-36 8,-104 -8,-104" fill="${fill}"/>${[-52, -70, -88].map((c) => `<rect x="-2" y="${c}" width="4" height="7" fill="${lit}"/>`).join('')}
<rect x="-10" y="-112" width="20" height="9" fill="${fill}"/><rect x="-1.2" y="-162" width="2.4" height="52" fill="${fill}"/>
<path d="M1.2 -161 C12 -165 22 -157 34 -161 L34 -138 C22 -134 12 -142 1.2 -138Z" fill="#e3262b"/>${star(17, -149.5, 7, 2.8, '#ffe14d')}`, `scale(${s})`);
}
function cathedral(x, y, s, fill, lit) {
  const win = (cx, cy, w, h) => `<path d="M${cx - w / 2} ${cy} v${-h + w / 2} a${w / 2} ${w / 2} 0 0 1 ${w} 0 v${h - w / 2}Z" fill="${lit}"/>`;
  const cross = (cx, cy) => `<path d="M${cx - 1} ${cy}v-12h2v12zM${cx - 4} ${cy - 9}h8v2h-8z" fill="${fill}"/>`;
  return g(x, y, `<rect x="-46" y="-104" width="26" height="104" fill="${fill}"/><rect x="20" y="-104" width="26" height="104" fill="${fill}"/><rect x="-20" y="-70" width="40" height="70" fill="${fill}"/>
<polygon points="-22,-70 0,-92 22,-70" fill="${fill}"/><rect x="-49" y="-108" width="32" height="5" fill="${fill}"/><rect x="17" y="-108" width="32" height="5" fill="${fill}"/>${cross(-33, -108)}${cross(33, -108)}${cross(0, -92)}
<circle cy="-58" r="8" fill="${lit}"/>${win(0, -6, 12, 30)}${win(-33, -70, 8, 22)}${win(33, -70, 8, 22)}${win(-33, -34, 8, 22)}${win(33, -34, 8, 22)}${win(-33, -4, 8, 18)}${win(33, -4, 8, 18)}`, `scale(${s})`);
}
const stiltHouse = (x, y, s, fill, lit) => g(x, y, `<polygon points="-34,-26 0,-48 34,-26" fill="${fill}"/><rect x="-27" y="-26" width="54" height="16" fill="${fill}"/><rect x="-6" y="-22" width="10" height="9" fill="${lit}"/><path d="M-24 -10v16M-8 -10v16M8 -10v16M24 -10v16" stroke="${fill}" stroke-width="2.4"/><path d="M27 -10l10 16" stroke="${fill}" stroke-width="2"/>`, `scale(${s})`);
const boat = (x, y, s, fill) => g(x, y, `<path d="M-34 0 Q0 13 36 -3 L28 -5 Q0 5 -26 -3Z" fill="${fill}"/><path d="M-6 -3 L-6 -17 M-6 -17 l-7 4 M-6 -17 l7 4" stroke="${fill}" stroke-width="3" stroke-linecap="round"/><polygon points="-17,-17 -6,-25 5,-17" fill="${fill}"/><path d="M4 -12 L20 12" stroke="${fill}" stroke-width="1.3"/>`, `scale(${s})`);
const kid = (x, y, s, fill, n) => g(x, y, `<circle cy="-21" r="4.6" fill="${fill}"/><path d="M-5 0 L-3.5 -15 Q0 -18 3.5 -15 L5 0Z" fill="${fill}"/><path d="M2 -12 L11 -17" stroke="${fill}" stroke-width="2" stroke-linecap="round"/><path d="M10 -16 L14 -34" stroke="${fill}" stroke-width="1.2"/>` + starLantern(14, -41, 7, `kl${n}`, false).replace(/<line y1[^>]*>/, ''), `scale(${s})`);
const kite = (x, y, s, fill, tail) => g(x, y, `<polygon points="0,-16 11,0 0,20 -11,0" fill="${fill}"/><path d="M0 -16V20M-11 0H11" stroke="#0006" stroke-width=".8"/><path d="M0 20 q-10 12 0 22 q10 10 -2 24" stroke="${tail}" stroke-width="1.4" fill="none"/>`, `rotate(18) scale(${s})`);
const glow = (x, y, r, color, op, id) => `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
const svg = (body, w = W, h = H) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

const peach = (seed, x, y, a, len, wd, depth, pink = '#ff9db3', deep = '#f0647f', wood = '#2a1512') => branch(seed, x, y, a, len, wd, depth, wood,
  (px, py, r) => (r() < 0.25 ? `<circle cx="${f(px)}" cy="${f(py)}" r="${f(2 + r() * 2)}" fill="${deep}"/>` : flower(px, py, 6 + r() * 6, r() < 0.5 ? pink : '#ffc2d0', '#ffe9a8', r() * 72)));
const apricot = (seed, x, y, a, len, wd, depth, wood = '#2a1508') => branch(seed, x, y, a, len, wd, depth, wood,
  (px, py, r) => (r() < 0.2 ? `<circle cx="${f(px)}" cy="${f(py)}" r="${f(2 + r() * 2)}" fill="#8fbf4a"/>` : flower(px, py, 6 + r() * 6, r() < 0.6 ? '#ffd23f' : '#ffe680', '#e8742a', r() * 72)));
const leafy = (seed, x, y, a, len, wd, depth, colors, wood) => branch(seed, x, y, a, len, wd, depth, wood,
  (px, py, r) => leaf(px, py, 10 + r() * 12, r() * 360, colors[Math.floor(r() * colors.length)], 0.92) + (r() < 0.5 ? leaf(px + 4, py + 3, 9 + r() * 9, r() * 360, colors[Math.floor(r() * colors.length)], 0.9) : ''));
const flame = (seed, x, y, a, len, wd, depth) => branch(seed, x, y, a, len, wd, depth, '#1c1210',
  (px, py, r) => leaf(px, py, 16 + r() * 10, 20 + r() * 140, '#2f7d4f', 0.9) + flower(px + (r() - 0.5) * 8, py + (r() - 0.5) * 8, 6 + r() * 5, r() < 0.6 ? '#ff4b33' : '#ff7a3d', '#ffd166', r() * 72) + flower(px + 9, py - 4, 5 + r() * 4, '#ff5a3a', '#ffd166', r() * 72));

const scenes = {
  // Spring: swallows over green hills, a peach branch in bloom.
  xuan: svg(sky([[0, '#0d2a26'], [0.4, '#2a6a55'], [0.68, '#f3bfa6'], [0.8, '#ffe0c2'], [1, '#ffd9b8']])
    + orb(388, 300, 44, '#fff0d2', '#ffd3a8', 'o1') + hills(11, 318, 30, '#2d6a55', 0.75) + hills(12, 346, 34, '#1f5443', 0.9) + mist(300, 70, '#ffe6cf', 0.35, 'm1')
    + hills(13, 384, 26, '#143d31') + hills(14, 428, 18, '#0d2a22')
    + dots(15, 26, (x, y, r) => `<path d="M${f(x)} ${f(y)} q3 -${f(8 + r() * 8)} 6 0" stroke="#3f9a6c" stroke-width="1.4" fill="none" opacity=".7"/>`, [0, 420, W, 36])
    + swallow(250, 156, 1.15, -12) + swallow(330, 112, 0.8, 8) + swallow(186, 214, 0.65, -22) + swallow(456, 184, 0.7, 14)
    + peach(21, -8, 34, 0.32, 120, 9, 3) + peach(22, 566, 6, 2.55, 96, 7, 2)
    + dots(16, 22, (x, y, r) => leaf(x, y, 5 + r() * 5, r() * 360, '#ffc2d0', 0.5 + r() * 0.4))),
  // Summer: a lotus pond at sunrise, a boat, flame-tree flowers.
  ha: svg(sky([[0, '#06232e'], [0.45, '#14566a'], [0.68, '#ff9d6c'], [0.8, '#ffd08a'], [1, '#1b5a52']])
    + orb(190, 296, 50, '#fff2c4', '#ffc46b', 'o1') + hills(31, 312, 22, '#1d5560', 0.8) + hills(32, 326, 14, '#103f47')
    + `<rect y="328" width="${W}" height="${H - 328}" fill="#0f4a47"/>` + mist(322, 60, '#ffc98a', 0.45, 'm1')
    + `<defs><linearGradient id="refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd08a" stop-opacity=".4"/><stop offset="1" stop-color="#ffd08a" stop-opacity="0"/></linearGradient></defs><polygon points="160,330 220,330 250,452 130,452" fill="url(#refl)"/>`
    + dots(33, 16, (x, y, r) => `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + 20 + r() * 40)}" y2="${f(y)}" stroke="#ffe2b0" stroke-width="1" opacity="${f(0.15 + r() * 0.25)}"/>`, [0, 336, W, 60])
    + boat(318, 352, 0.9, '#07201f') + kite(446, 120, 0.9, '#ff6b4a', '#ffd166')
    + [[60, 404, 44], [150, 430, 52], [250, 412, 40], [352, 436, 56], [448, 410, 46], [520, 442, 44], [20, 446, 40]].map(([x, y, rx], i) => pad(x, y, rx, i % 2 ? '#1f7a5c' : '#17694f')).join('')
    + lotus(118, 392, 26) + lotus(298, 398, 20, '#ffb3c6', '#f27a9b') + lotus(470, 388, 24) + lotus(398, 418, 14, '#ffc7d4', '#ff8fab')
    + flame(41, 566, -6, 2.5, 110, 8, 3) + flame(42, -10, 10, 0.5, 70, 6, 2)),
  // Autumn: Hanoi's Turtle Tower on the lake, yellow leaves coming down.
  thu: svg(sky([[0, '#1a1208'], [0.5, '#5a3a14'], [0.72, '#e9a23b'], [0.86, '#ffd58a'], [1, '#3a2a12']])
    + orb(398, 268, 40, '#fff0c9', '#ffc35a', 'o1') + hills(51, 300, 16, '#5b4318', 0.85, 2) + hills(52, 312, 10, '#3f2e11', 1, 2.4)
    + `<rect y="314" width="${W}" height="${H - 314}" fill="#4a3513"/>` + mist(300, 60, '#ffd58a', 0.4, 'm1')
    + dots(53, 18, (x, y, r) => `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + 20 + r() * 50)}" y2="${f(y)}" stroke="#ffe0a3" stroke-width="1" opacity="${f(0.12 + r() * 0.25)}"/>`, [0, 322, W, 90])
    + thapRua(300, 330, 0.95, '#241807', '#ffcf7a') + hills(54, 452, 14, '#1a1106')
    + leafy(61, -10, 20, 0.42, 130, 10, 3, ['#f4c430', '#e8a020', '#ffd75e', '#d9822b'], '#1e1408') + leafy(62, 570, -4, 2.6, 104, 8, 2, ['#f4c430', '#e8a020', '#ffd75e'], '#1e1408')
    + dots(55, 26, (x, y, r) => leaf(x, y, 7 + r() * 8, r() * 360, ['#f4c430', '#e8a020', '#ffd75e', '#d9822b'][Math.floor(r() * 4)], 0.55 + r() * 0.4))),
  // Winter: mountain ranges in mist, a stilt house with one warm window, fine rain.
  dong: svg(sky([[0, '#0a1016'], [0.5, '#23323f'], [0.8, '#7f97a8'], [1, '#aebfca']])
    + orb(150, 150, 30, '#e8f1f6', '#bcd9ee', 'o1', 3.6) + hills(71, 250, 44, '#5d7586', 0.55) + mist(220, 80, '#dbe8ef', 0.4, 'm1')
    + hills(72, 300, 40, '#405564', 0.8) + mist(270, 80, '#dbe8ef', 0.42, 'm2') + hills(73, 350, 34, '#2a3b47') + mist(322, 70, '#cfdde6', 0.35, 'm3')
    + hills(74, 404, 26, '#17232c') + [0, 1, 2, 3, 4].map((i) => `<path d="M0 ${418 + i * 9} Q140 ${404 + i * 9} 300 ${420 + i * 9} T556 ${412 + i * 9}" stroke="#3d5362" stroke-width="1" fill="none" opacity=".55"/>`).join('')
    + stiltHouse(392, 398, 1.15, '#0b131a', '#ffb65c') + glow(391, 378, 44, '#ffb65c', 0.3, 'gw')
    + branch(81, 60, 470, -1.45, 96, 9, 4, '#0b131a', () => '', 0.7) + branch(82, 520, 470, -1.75, 70, 6, 3, '#0b131a', () => '', 0.7)
    + dots(75, 130, (x, y, r) => `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 3)}" y2="${f(y + 9 + r() * 8)}" stroke="#e3eef5" stroke-width=".8" opacity="${f(0.15 + r() * 0.3)}"/>`)),
  // Tet: lanterns, apricot and peach blossom, fireworks over a temple roof.
  tet: svg(sky([[0, '#1c0508'], [0.55, '#5c0f14'], [0.85, '#b3261e'], [1, '#e2572b']])
    + firework(91, 300, 150, 62, '#ffd166') + firework(92, 180, 232, 40, '#ff9db3', 14) + firework(93, 420, 250, 46, '#ffe9a8', 16) + firework(94, 96, 150, 30, '#ffb347', 12)
    + hills(95, 398, 16, '#3d0a0d', 0.9) + roof(292, 384, 1.05, '#1c0508', '#ffcf6b') + glow(292, 398, 110, '#ffb347', 0.28, 'gw') + hills(96, 446, 10, '#170406')
    + `<path d="M0 22 Q140 60 278 30 T556 26" stroke="#ffd166" stroke-width="1" fill="none" opacity=".7"/>`
    + lantern(70, 86, 17, '#e23a2e', '#ffd166', 'l1') + lantern(160, 92, 13, '#e23a2e', '#ffd166', 'l2') + lantern(396, 78, 13, '#e23a2e', '#ffd166', 'l3') + lantern(486, 82, 17, '#e23a2e', '#ffd166', 'l4')
    + apricot(101, 568, 150, 2.75, 120, 9, 3) + peach(102, -12, 250, -0.2, 110, 8, 3, '#ffa3b8', '#ff6f91', '#240a0a')
    + dots(97, 46, (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.6 + r() * 1.3)}" fill="#ffe9a8" opacity="${f(0.3 + r() * 0.6)}"/>`)),
  // Mid-Autumn: the full moon, star lanterns, children carrying lanterns.
  trungthu: svg(sky([[0, '#070a1c'], [0.6, '#1a2050'], [0.88, '#3a3270'], [1, '#55407a']])
    + dots(111, 70, (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.5 + r() * 1)}" fill="#fff" opacity="${f(0.2 + r() * 0.6)}"/>`, [0, 0, W, 300])
    + orb(372, 176, 92, '#ffe9a3', '#ffc94d', 'o1', 2.1) + `<circle cx="344" cy="150" r="16" fill="#f3d27a" opacity=".5"/><circle cx="402" cy="206" r="24" fill="#f3d27a" opacity=".42"/><circle cx="408" cy="134" r="10" fill="#f3d27a" opacity=".45"/>`
    + [[60, 250, 1], [470, 300, 0.8], [220, 96, 0.7]].map(([x, y, k]) => g(x, y, `<path d="M0 0 q14 -18 34 -8 q10 -16 30 -4 q20 -4 22 12 q14 2 12 12 H-6 q-8 -8 6 -12Z" fill="#8f86c9" opacity=".3"/>`, `scale(${k})`)).join('')
    + hills(112, 372, 22, '#1a1b45', 0.95) + roof(120, 366, 0.8, '#0a0c22', '#ffb347') + hills(113, 430, 16, '#0a0c22')
    + kid(300, 420, 1.25, '#05060f', 1) + kid(352, 428, 1.05, '#05060f', 2) + kid(410, 422, 1.2, '#05060f', 3)
    + `<path d="M0 18 Q150 52 300 26 T556 20" stroke="#ffd166" stroke-width="1" fill="none" opacity=".6"/>`
    + starLantern(86, 96, 22, 's1', false) + starLantern(196, 70, 13, 's2', false) + lantern(504, 84, 15, '#e9512f', '#ffd166', 'l1') + lantern(444, 64, 10, '#f08a2e', '#ffd166', 'l2')),
  // National Day: the gold star, Hanoi's flag tower, fireworks.
  quockhanh: svg(sky([[0, '#2a0507'], [0.5, '#8f1116'], [0.85, '#d3222a'], [1, '#e8452f']])
    + `<defs><radialGradient id="ray"><stop offset="0" stop-color="#ffe14d" stop-opacity=".5"/><stop offset="1" stop-color="#ffe14d" stop-opacity="0"/></radialGradient></defs><circle cx="330" cy="196" r="230" fill="url(#ray)"/>`
    + Array.from({ length: 20 }, (_, i) => `<polygon points="330,196 ${f(330 + Math.cos(i * Math.PI / 10 - 0.05) * 420)},${f(196 + Math.sin(i * Math.PI / 10 - 0.05) * 420)} ${f(330 + Math.cos(i * Math.PI / 10 + 0.05) * 420)},${f(196 + Math.sin(i * Math.PI / 10 + 0.05) * 420)}" fill="#ffd84d" opacity=".09"/>`).join('')
    + star(330, 196, 96, 37, '#ffdf3f') + star(330, 196, 96, 37, 'none', -90, 'stroke="#fff2a0" stroke-width="1.5" opacity=".6"')
    + firework(121, 96, 150, 44, '#ffe9a8', 16) + firework(122, 500, 110, 34, '#ffd166', 14) + firework(123, 180, 80, 26, '#ffb347', 12)
    + hills(124, 404, 12, '#5c0b10', 0.9, 2.2) + flagTower(110, 420, 1.2, '#210406', '#ffcf6b') + hills(125, 448, 8, '#210406', 1, 2.5)
    + dots(126, 44, (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.6 + r() * 1.3)}" fill="#ffe9a8" opacity="${f(0.25 + r() * 0.55)}"/>`)),
  // Christmas: a cathedral with lit windows, pines, a tree with lights, snow.
  noel: svg(sky([[0, '#04100c'], [0.55, '#0d3024'], [0.85, '#1f5a44'], [1, '#2f7359']])
    + dots(131, 60, (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.5 + r() * 0.9)}" fill="#fff" opacity="${f(0.2 + r() * 0.5)}"/>`, [0, 0, W, 260])
    + orb(120, 110, 30, '#f6fbf4', '#d6f0e0', 'o1', 3) + hills(132, 360, 22, '#123c2d', 0.9)
    + [[30, 376, 70], [84, 384, 96], [150, 378, 62], [520, 380, 88], [470, 386, 60]].map(([x, y, h]) => pine(x, y, h, '#0a241b')).join('')
    + cathedral(300, 392, 1.25, '#06150f', '#ffcf6b') + glow(300, 330, 130, '#ffcf6b', 0.22, 'gw')
    + hills(133, 420, 12, '#9fc4b4', 0.9, 0.6) + hills(134, 446, 8, '#d3e6dd', 0.95, 0.5)
    + pine(430, 430, 150, '#0f3a2b') + dots(135, 26, (x, y, r) => { const yy = 292 + r() * 120, half = (yy - 280) * 0.3; return `<circle cx="${f(430 + (r() - 0.5) * 2 * half)}" cy="${f(yy)}" r="${f(2 + r() * 1.6)}" fill="${['#ff6b6b', '#ffd166', '#fff', '#7fe0ff'][Math.floor(r() * 4)]}"/>`; }, [0, 0, 1, 1])
    + star(430, 278, 12, 5, '#ffd84d') + glow(430, 278, 34, '#ffd84d', 0.5, 'gs')
    + dots(136, 90, (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.9 + r() * 2.2)}" fill="#fff" opacity="${f(0.35 + r() * 0.55)}"/>`)),
};

// Corner ornaments, 220x130, drawn to sit in the top right corner of a panel.
const OW = 220, OH = 130;
const deco = {
  xuan: peach(201, 232, -6, 2.62, 78, 5, 3) + dots(202, 6, (x, y, r) => leaf(x, y, 5 + r() * 4, r() * 360, '#ffc2d0', 0.7), [20, 30, 120, 90]),
  ha: flame(211, 232, -8, 2.6, 74, 5, 3),
  thu: leafy(221, 232, -6, 2.62, 80, 5, 3, ['#f4c430', '#e8a020', '#ffd75e', '#d9822b'], '#5a4016') + dots(222, 6, (x, y, r) => leaf(x, y, 7 + r() * 5, r() * 360, '#f4c430', 0.75), [10, 40, 120, 80]),
  dong: branch(231, 232, -6, 2.62, 78, 4.5, 4, '#9fb6c6', (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.2 + r() * 1.8)}" fill="#eaf4fa" opacity=".9"/>`, 0.7) + dots(232, 22, (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.8 + r() * 1.6)}" fill="#eaf4fa" opacity="${f(0.4 + r() * 0.5)}"/>`, [0, 0, OW, OH]),
  tet: apricot(241, 232, -8, 2.6, 76, 5, 3, '#5a2a12') + lantern(52, 54, 13, '#e23a2e', '#ffd166', 'dl1') + lantern(96, 40, 9, '#e23a2e', '#ffd166', 'dl2'),
  trungthu: `<path d="M20 4 Q110 34 218 6" stroke="#ffd166" stroke-width="1" fill="none" opacity=".8"/>` + starLantern(170, 62, 20, 'ds1', false) + starLantern(112, 52, 12, 'ds2', false) + lantern(62, 44, 10, '#e9512f', '#ffd166', 'dl1')
    + dots(251, 14, (x, y, r) => star(x, y, 2 + r() * 2, 0.9 + r(), '#ffe9a3', r() * 72, `opacity="${f(0.5 + r() * 0.5)}"`), [0, 0, OW, 110]),
  quockhanh: `<defs><radialGradient id="dray" gradientUnits="userSpaceOnUse" cx="168" cy="52" r="120"><stop offset="0" stop-color="#ffd84d" stop-opacity=".4"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient></defs>` + Array.from({ length: 16 }, (_, i) => `<polygon points="168,52 ${f(168 + Math.cos(i * Math.PI / 8 - 0.07) * 150)},${f(52 + Math.sin(i * Math.PI / 8 - 0.07) * 150)} ${f(168 + Math.cos(i * Math.PI / 8 + 0.07) * 150)},${f(52 + Math.sin(i * Math.PI / 8 + 0.07) * 150)}" fill="url(#dray)"/>`).join('') + star(168, 52, 36, 14, '#ffdf3f')
    + dots(261, 10, (x, y, r) => star(x, y, 2.5 + r() * 2.5, 1.1 + r(), '#ffe9a3', r() * 72, `opacity="${f(0.5 + r() * 0.5)}"`), [0, 0, 130, 110]),
  noel: branch(271, 232, -6, 2.62, 76, 4, 3, '#2f7359', (x, y, r) => Array.from({ length: 5 }, (_, i) => `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + Math.cos(i * 1.2 + r() * 6) * 11)}" y2="${f(y + Math.sin(i * 1.2 + r() * 6) * 11)}" stroke="#3f9a6c" stroke-width="1.2" stroke-linecap="round"/>`).join('') + (r() < 0.45 ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.6 + r() * 1.6)}" fill="#ff5a5a"/>` : ''), 0.6)
    + star(60, 40, 9, 3.8, '#ffd84d') + dots(272, 20, (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.9 + r() * 1.8)}" fill="#fff" opacity="${f(0.4 + r() * 0.5)}"/>`, [0, 0, OW, OH]),
};

const out = process.argv[2], only = process.argv[3];
fs.mkdirSync(`${out}/deco`, { recursive: true });
const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();
for (const [key, body] of Object.entries(scenes)) {
  if (only && only !== key) continue;
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.setContent(`<body style="margin:0;background:#000">${body}</body>`);
  await page.screenshot({ path: `${out}/${key}.jpg`, type: 'jpeg', quality: 88 });
  const text = svg(deco[key], OW, OH);
  fs.writeFileSync(`${out}/deco/${key}.svg`, text.replace(/\n/g, ''));
}
// one sheet to look at: scenes on top, ornaments on their theme colour below
const cell = (k) => `<figure style="margin:0"><img src="data:image/jpeg;base64,${fs.readFileSync(`${out}/${k}.jpg`).toString('base64')}" style="width:100%;display:block"><div style="background:#151515;height:96px;position:relative;border:1px solid #333"><img src="data:image/svg+xml;base64,${Buffer.from(fs.readFileSync(`${out}/deco/${k}.svg`)).toString('base64')}" style="position:absolute;right:0;top:0;height:96px"></div><figcaption style="color:#fff;font:13px sans-serif">${k}</figcaption></figure>`;
await page.setViewport({ width: 1480, height: 900, deviceScaleFactor: 1 });
await page.setContent(`<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px">${Object.keys(scenes).filter((k) => !only || k === only).map(cell).join('')}</body>`);
await page.screenshot({ path: `${out}/sheet.png`, fullPage: true });
await browser.close();
console.log('done', Object.keys(scenes).join(' '));
