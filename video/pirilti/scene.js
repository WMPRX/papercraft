// Pırıltı: a 9:16 papercraft short (67 s). A pop-up night forest: a dim little star on a paper stick, a lost rabbit,
// a lit path and a burrow. Built on the papercraft 3D harness (harness.js as shipped) with a scripted camera, cues,
// light over time and a felt-piano score. Narration is mixed in afterwards (render.sh).
//
// PAPER SPEC
// BRIEF    a Turkish bedtime fable: far forest at night, a small dim star (Pırıltı) sad among bright stars, a lost
//          rabbit afraid of the dark, Pırıltı shines with all its strength, its light finds the path home; warm end.
//          Mood: calm and curious -> lightly anxious (the rabbit) -> warm and fairy-tale. No captions.
// SUBJECT  a pop-up storybook page at night where the sky is printed into the page and the stars stand on paper sticks
//          above the treetops; Pırıltı is the small pale one with a face medallion that turns from sad to happy.
// STOCK    matte cardstock, quiet fibre; stars on cream stock with a gold layer; navy sheet for the printed sky
// PALETTE  ground #55626f / moss #4f6a5e, sky navy #26326a / #2f3d78, path cream #d6c8a2, pines #2f5f62 / #3f706a,
//          round trees #4f7a63 with plum #8d6390 berries, star gold #ffd46a / cream #fff0bd / amber #f0a945,
//          dim star #cfc8a8, rabbit #b79c86 / belly #f2e7d2 / ear pink #e6a9a2, mushroom #e2725a, ink #1f2338,
//          shadow tint navy #141c48
// LIGHT    moonlight key #b8c8ff from the left (az ~-60 deg, el ~38 deg), fill #6f86c8 at ~0.5, navy shadows; practicals:
//          the stars (warm point lights) and the path light that follows Pırıltı's beam
// LENS     fov from the harness (16:9 authored, 9:16 keeps the short side), pitch 22-55 by shot, sharp band on the
//          subject, max blur 18 px @1080
// FORMAT   1080x1920 (YouTube Shorts / Reels), 30 fps, 67 s, safe box x 120-888, y 288-1248
// GROUND   mossy forest floor, a torn navy "sky" sheet at the back with printed star dots, a torn cream path
// LAYOUT   the path runs from the lost rabbit (lower right) up-left to the burrow; Pırıltı stands between forest and
//          sky; bright stars behind it; pines and round trees in groups on both sides, ferns, rocks, mushrooms
// MOTION   world rises at 0.4 s (flat-stack order); rabbit and mother rise on cue; star droops (sigh), lifts and
//          brightens; face medallion turns 180 deg; rabbit hops along the path; camera one move per shot
// LIFE     fireflies, glowing motes near the stars, low mist, twinkling star glows, sway
// TYPES    crossed trees, single cards (ferns, rocks, mushrooms, rabbits), layered burrow mound, card + medallion star
// SOUND    paper flaps (warm) + felt-piano score; narration leads, mixed in render.sh
// BANNED   look.md 12 tells; no captions or text; no sky dome or horizon line; no saturated game greens
// QA       one still per shot at 1080x1920 (time=...), contact sheet, final MP4 frames
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { polarCameraPos, checkContinuity, smootherstep } from 'papercraft/lib/paper-motion.js';
import { renderScoreOffline } from 'papercraft/lib/paper-music.js';
import { createHarness, MOODS } from './harness.js';

// ---- 1. palette ----------------------------------------------------------------------------------------------------
const C = {
  ground: '#6d7c6e', moss: '#5c7862', mossB: '#7a8c74', sky: '#26326a', skyB: '#2f3d78', skyDot: '#efe3b8',
  path: '#d6c8a2', pathEdge: '#a99b78',
  pine: '#2f5f62', pineB: '#3f706a', tree: '#4f7a63', treeB: '#5d8068', plum: '#8d6390', teal: '#8fb5a8',
  bush: '#456f5d', fern: '#6a8c66', trunk: '#5b4034', rock: '#8a90a4', earth: '#8b6a50', hole: '#2a1f22',
  star: '#ffd46a', starCream: '#fff0bd', amber: '#f0a945', dim: '#cfc8a8', dimDeep: '#a9a184',
  rabbit: '#b79c86', rabbitDark: '#8f7663', mother: '#a7876f', belly: '#f2e7d2', ear: '#e6a9a2',
  mush: '#e2725a', mushDot: '#fbecd0', bell: '#9fb3e6', owl: '#9b7b5d', ink: '#1f2338',
};

// ---- 2. moods: this world's own night, a darker beat for the lost rabbit, and a warm end ---------------------------
const night = { key: '#c8d2ff', ki: 2.3, dir: [-0.75, 0.62, 0.42], fill: '#8096d0', fi: 1.0, sky: '#4a62b8', skyG: '#2a2c40', si: 1.0,
  leak: '#26368a', wrap: 0.4, glow: 1.3, lamp: 4,
  post: { exposure: 1.12, tint: [1.0, 0.99, 1.02], saturation: 1.05, haze: '#1c2656', hazeStart: 34, hazeEnd: 110, hazeAmount: 0.5,
    vignette: 0.16, vignetteColor: '#080a22', shadowTint: '#141c48', shadowLift: 0.04 } };
const dark = { ...night, ki: 0.95, fi: 0.45, si: 0.55, glow: 0.9,
  post: { ...night.post, exposure: 0.86, vignette: 0.34, hazeAmount: 0.85, saturation: 1.0 } };
const warm = { ...night, key: '#d4d2ff', ki: 1.9, fill: '#8a88cc', fi: 0.9, leak: '#4a3a86', glow: 1.5,
  post: { ...night.post, exposure: 1.04, tint: [1.03, 0.99, 0.98], saturation: 1.12, vignette: 0.14, vignetteColor: '#1a0f26' } };

const PATH = (z) => -0.2 + z * 0.62 + Math.sin(z * 0.45) * 1.6;          // the path: lower right -> up-left to the burrow
const PZ0 = -7.0, PZ1 = 13;
const BURROW = [PATH(-7.6) - 0.6, -8.2];
const LOST = [PATH(8.6) + 0.6, 8.6];
const STAR = [1.2, -13.5], STALK = 7.2;                                    // Pırıltı
const BRIGHT = [[-7.5, -19, 10.5, 1.25], [-2.5, -23, 12.2, 1.4], [4.8, -20.5, 11.2, 1.3], [9.5, -24, 12.8, 1.2], [-11, -25, 12.5, 1.1], [12.5, -18.5, 9.8, 1.05], [0.8, -28, 13.6, 1.15]];

const H = createHarness({ ground: C.sky, stock: '#eef0f6', bounds: { x0: -44, x1: 44, z0: -52, z1: 30 }, autoOpen: false, roam: true, crossTurn: 40,
  view: { pitch: 46, dist: 50, target: [0, 3, -6] }, subject: [0, -6], moods: { ...MOODS, night, dark, warm }, mood: 'night',
  lens: { focusBand: 0.3, ramp: 0.32, maxBlur: 18 } });
const THREE = H.THREE;

// ---- 3. the printed page -------------------------------------------------------------------------------------------
const skyEdge = (x) => -16.5 + Math.sin(x * 0.21) * 1.4 + Math.sin(x * 0.53 + 1) * 0.6;
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts }) => {
  washes([C.ground, C.ground, C.moss, C.mossB, C.ground]);
  // moss patches: torn soft shapes
  for (let k = 0; k < 26; k++) {
    const cx = -30 + rnd() * 60, cz = -15 + rnd() * 42, r = 2 + rnd() * 3.5, pts = [];
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, w = 1 + 0.18 * Math.sin(a * 3 + k); pts.push([cx + Math.cos(a) * r * w, cz + Math.sin(a) * r * 0.7 * w]); }
    torn(pts, P2.rgba(k % 2 ? C.moss : C.mossB, 0.55), 'rgba(220,230,210,0.18)');
  }
  // the sky sheet at the back: navy torn paper with printed stars and a lighter band
  const sky = []; for (let x = -46; x <= 46; x += 1) sky.push([x, skyEdge(x)]); sky.push([46, -54], [-46, -54]);
  torn(sky, C.skyB, 'rgba(240,232,210,0.55)');
  const skyIn = []; for (let x = -46; x <= 46; x += 1) skyIn.push([x, skyEdge(x) - 3.2 - Math.sin(x * 0.4) * 0.8]); skyIn.push([46, -54], [-46, -54]);
  torn(skyIn, C.sky, 'rgba(180,190,230,0.25)');
  for (let k = 0; k < 520; k++) {                                       // printed star dots and little crosses
    const x = -44 + rnd() * 88, z = -52 + rnd() * 36; if (z > skyEdge(x) - 0.6) continue;
    const r = (0.06 + rnd() * 0.12) * ppu; g.fillStyle = P2.rgba(rnd() < 0.8 ? C.skyDot : '#ffd98a', 0.5 + rnd() * 0.45);
    if (rnd() < 0.85) { g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fill(); }
    else { g.fillRect(X(x) - r * 3, Z(z) - r * 0.5, r * 6, r); g.fillRect(X(x) - r * 0.5, Z(z) - r * 3, r, r * 6); }
  }
  // the path: a torn cream strip with a worn centre and grit
  torn(band(PATH, (z) => 1.35 + Math.sin(z * 0.6) * 0.15, PZ0 - 1.2, PZ1), C.path, 'rgba(250,244,226,0.6)');
  ribbon(PATH, 0.8, P2.rgba('#efe4c4', 0.5), PZ0 - 1, PZ1, 0.2);
  for (const sd of [-1, 1]) ribbon((z) => PATH(z) + sd * 1.5, 0.3, P2.rgba(C.pathEdge, 0.35), PZ0 - 1, PZ1, 0.15);
  for (let k = 0; k < 900; k++) { const z = PZ0 - 1 + rnd() * (PZ1 - PZ0 + 1), x = PATH(z) + (rnd() - 0.5) * 2.3, r = (0.04 + rnd() * 0.06) * ppu;
    g.fillStyle = rnd() < 0.6 ? P2.rgba(C.pathEdge, 0.55) : P2.rgba('#fff8e6', 0.6); g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fill(); }
  // the burrow's apron of earth
  { const pts = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; pts.push([BURROW[0] + Math.cos(a) * 3.2, BURROW[1] + 0.6 + Math.sin(a) * 1.8]); } torn(pts, P2.rgba(C.earth, 0.75), 'rgba(240,226,200,0.4)'); }
  // grass ticks, fallen needles and tiny pale flowers in drifts
  drifts((x, y) => {
    if (rnd() < 0.7) { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#7d9a7a' : '#3d5a52', 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 4 - rnd() * 5); g.stroke(); }
    else { g.fillStyle = rnd() < 0.5 ? '#d9def0' : C.bell; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2, y + Math.sin(t) * 2, 1.4, 0, 7); g.fill(); } }
  });
});

// ---- 4. pieces: outlines and layered prints, designed for this forest ------------------------------------------------
let rnd = P2.rng(2024);
const D = P2.draw2, between = (a, b) => a + rnd() * (b - a);
const pathDist = (x, z) => { let d = 1e9; for (let s = -4; s <= 4; s += 0.25) { const zz = z + s; if (zz < PZ0 - 1.5 || zz > PZ1) continue; d = Math.min(d, Math.hypot(x - PATH(zz), s)); } return d; };
const keep = [];
const free = (x, z, m = 0) => pathDist(x, z) > 2.4 + m && z > skyEdge(x) + 0.5 && keep.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r + m);
keep.push([BURROW[0], BURROW[1], 4.2], [LOST[0], LOST[1], 2.6], [STAR[0], STAR[1], 2.4]);

// a pine: four scalloped tiers on a short trunk
function pineShape(h, w) {
  const R = [], tw = w * 0.07, th = h * 0.13, n = 4;
  R.push([tw, 0], [tw, th]);
  for (let i = 0; i < n; i++) {
    const y0 = th + i * (h - th) * 0.2, wi = (w / 2) * (1 - i * 0.2), y1 = y0 + (h - th) * 0.3;
    R.push([wi * 0.98, y0], [wi, y0 + (y1 - y0) * 0.12], [wi * 0.42, y0 + (y1 - y0) * 0.62]);
  }
  R.push([w * 0.06, h * 0.97]);
  const L = R.slice().reverse().map(([x, y]) => [-x, y]);
  return P2.roughen([...R, [0, h], ...L], rnd);
}
const paintPine = (col) => (P) => {
  const { box } = P; P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.12), 0.5); P.felt(0.4);
  P.layer((g) => { g.fillStyle = P2.shade(col, -0.25); for (let i = 0; i < 4; i++) { const y0 = box.y0 + box.h * (0.13 + i * 0.174), wi = box.w / 2 * (1 - i * 0.2);
    g.beginPath(); g.moveTo(-wi * 0.95, y0 + 0.05); g.lineTo(wi * 0.95, y0 + 0.05); g.lineTo(wi * 0.4, y0 + box.h * 0.17); g.lineTo(-wi * 0.4, y0 + box.h * 0.17); g.closePath(); g.fill(); } }, P2.shade(col, -0.25), { lip: 0.8 });
  P.marks('scallop', { color: P2.shade(col, 0.3), alpha: 0.5, size: 0.11, region: { ...box, y0: box.y0 + box.h * 0.15 } });
  P.layer((g) => { g.fillStyle = C.trunk; g.fillRect(-box.w * 0.07, box.y0 - 0.1, box.w * 0.14, box.h * 0.14); }, C.trunk);
  P.layer((g) => { for (let i = 0; i < 9; i++) { const y = box.y0 + box.h * (0.2 + i * 0.075), x = (i % 2 ? 1 : -1) * box.w * (0.28 - i * 0.025); g.beginPath(); g.arc(x, y, box.w * 0.035, 0, 7); g.fill(); } }, C.teal, { lip: 1 });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.35, blurPx: 8 });
};
// a round tree: a lobed crown on a trunk, layered leaf clusters and plum berries
const roundShape = (h, w) => P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: h * 0.62, rx: w / 2, ry: h * 0.36, lobes: 8, depth: 0.12, stalk: { w: w * 0.15, base: 0 } }), rnd);
const paintRound = (col) => (P) => {
  const { box } = P; P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.14), 0.5); P.felt(0.4);
  P.layer((g) => { g.fillStyle = C.trunk; g.fillRect(-box.w * 0.075, box.y0 - 0.1, box.w * 0.15, box.h * 0.34);
    g.beginPath(); g.moveTo(0, box.h * 0.3); g.lineTo(box.w * 0.22, box.h * 0.5); g.lineTo(box.w * 0.18, box.h * 0.52); g.lineTo(-0.02, box.h * 0.36); g.fill(); }, C.trunk, { lip: 0.6 });
  P.layer((g) => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4, x = Math.cos(a) * box.w * 0.24, y = box.h * 0.64 + Math.sin(a) * box.h * 0.17; g.beginPath(); g.ellipse(x, y, box.w * 0.15, box.h * 0.1, a, 0, 7); g.fill(); } }, P2.shade(col, 0.16), { lip: 1 });
  P.marks('leaf', { color: P2.shade(col, -0.3), alpha: 0.55, size: 0.12, region: { ...box, y0: box.y0 + box.h * 0.35 } });
  P.layer((g) => { for (let i = 0; i < 8; i++) { const a = i * 2.1, x = Math.cos(a) * box.w * 0.3, y = box.h * 0.62 + Math.sin(a) * box.h * 0.22; g.beginPath(); g.arc(x, y, box.w * 0.04, 0, 7); g.fill(); } }, C.plum, { lip: 1 });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.35, blurPx: 8 });
};
const paintFern = (col) => (P) => {
  const { box } = P; P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.2), 0.5);
  P.layer((g) => { for (let i = 0; i < 7; i++) { const x = box.x0 + box.w * (0.1 + i * 0.13), a = (i - 3) * 0.22; g.beginPath(); g.ellipse(x, box.h * 0.45, box.w * 0.05, box.h * 0.42, a, 0, 7); g.fill(); } }, P2.shade(col, 0.2), { lip: 1 });
  P.marks('tick', { color: P2.shade(col, -0.35), alpha: 0.5, size: 0.08, angle: 0.4 });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.3, blurPx: 6 });
};
const paintRock = (P) => {
  const { box } = P; P.gradient(P2.shade(C.rock, 0.14), P2.shade(C.rock, -0.16), 0.4); P.felt(0.5);
  P.layer((g) => { g.beginPath(); g.moveTo(box.x0 + box.w * 0.55, box.y1); g.lineTo(box.x1, box.y0); g.lineTo(box.x0 + box.w * 0.45, box.y0); g.closePath(); g.fill(); }, P2.shade(C.rock, -0.22), { lip: 0.6 });
  P.layer((g) => { g.beginPath(); g.ellipse(box.x0 + box.w * 0.35, box.y1 - box.h * 0.12, box.w * 0.28, box.h * 0.14, 0.1, 0, 7); g.fill(); }, C.mossB, { lip: 1 });
  P.marks('dot', { color: P2.shade(C.rock, 0.45), alpha: 0.5, size: 0.05, density: 0.5 });
  P.innerShade(P2.shade(C.rock, -0.6), { alpha: 0.4, blurPx: 8 });
};
const mushroom = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.mushDot); D.rect(g, -0.12, 0, 0.24, 0.6, 0.06);
  g.fillStyle = ink(C.mush); D.ell(g, 0, 0.62, 0.42, 0.26); g.fillStyle = ink(P2.shade(C.mush, -0.25)); D.rect(g, -0.42, 0.55, 0.84, 0.08, 0.04);
  g.fillStyle = ink(C.mushDot, 'print'); for (const [x, y] of [[-0.2, 0.72], [0.08, 0.8], [0.25, 0.66], [-0.02, 0.66]]) D.ell(g, x, y, 0.055, 0.045);
}, { w: 0.9, h: 0.9, name: 'mushroom' });
const bells = () => P2.drawnPiece((g, ink) => {
  const B = [[-0.45, 0.85], [-0.2, 0.6], [0.02, 0.95], [0.24, 0.62], [0.47, 0.84]];
  g.fillStyle = ink(C.fern); D.rect(g, -0.3, 0, 0.6, 0.12, 0.05); for (const [bx, by] of B) D.poly(g, [[bx * 0.3 - 0.05, 0.05], [bx * 0.3 + 0.05, 0.05], [bx + 0.04, by], [bx - 0.04, by]]);
  g.fillStyle = ink(C.bell); for (const [x, y] of [[-0.45, 0.85], [-0.2, 0.6], [0.02, 0.95], [0.24, 0.62], [0.47, 0.84]]) D.ell(g, x, y, 0.11, 0.12);
  g.fillStyle = ink('#dfe6fa', 'print'); for (const [x, y] of [[-0.45, 0.8], [0.02, 0.9], [0.47, 0.79]]) D.ell(g, x, y, 0.04, 0.03);
}, { w: 1.3, h: 1.1, name: 'bells' });
const logPiece = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#6e5040'); D.rect(g, -1.3, 0, 2.5, 0.62, 0.3);
  g.fillStyle = ink('#c9a77f'); D.ell(g, 1.2, 0.31, 0.22, 0.31); g.fillStyle = ink('#9a7656', 'print'); D.ell(g, 1.2, 0.31, 0.1, 0.15);
  g.fillStyle = ink(C.mossB); D.ell(g, -0.4, 0.58, 0.5, 0.12);
  g.fillStyle = ink(C.mush); D.ell(g, -0.9, 0.66, 0.14, 0.09); D.ell(g, -0.7, 0.68, 0.1, 0.07);
}, { w: 2.8, h: 0.9, name: 'log' });
const owlStump = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#76563f'); D.rect(g, -0.55, 0, 1.1, 1.2, 0.08); g.fillStyle = ink('#c4a37c'); D.ell(g, 0, 1.2, 0.55, 0.13);
  g.fillStyle = ink(C.owl); D.ell(g, 0, 1.75, 0.42, 0.52); D.poly(g, [[-0.36, 2.1], [-0.28, 2.42], [-0.12, 2.18]]); D.poly(g, [[0.36, 2.1], [0.28, 2.42], [0.12, 2.18]]);
  g.fillStyle = ink('#e9dcc0'); D.ell(g, 0, 1.6, 0.25, 0.3);
  g.fillStyle = ink('#f6e9c4'); D.ell(g, -0.15, 2.0, 0.13, 0.13); D.ell(g, 0.15, 2.0, 0.13, 0.13);
  g.fillStyle = ink('#24180f', 'print'); D.ell(g, -0.15, 2.0, 0.055, 0.06); D.ell(g, 0.15, 2.0, 0.055, 0.06);
  g.fillStyle = ink(C.amber, 'print'); D.poly(g, [[-0.05, 1.9], [0.05, 1.9], [0, 1.8]]);
  g.fillStyle = ink(P2.shade(C.owl, -0.25), 'print'); for (const [x, y] of [[-0.1, 1.5], [0.1, 1.45], [0, 1.65], [-0.12, 1.32], [0.12, 1.3]]) D.ell(g, x, y, 0.05, 0.03);
}, { w: 1.3, h: 2.5, name: 'owl' });
// the rabbits: drawn facing +x, flipped with scale.x
const rabbit = (coat, k = 1) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(P2.shade(coat, -0.08)); D.ell(g, 0.3 * k, 1.42 * k, 0.085 * k, 0.32 * k, 0.12); D.ell(g, 0.5 * k, 1.38 * k, 0.085 * k, 0.3 * k, -0.18);
  g.fillStyle = ink(C.ear, 'print'); D.ell(g, 0.3 * k, 1.44 * k, 0.035 * k, 0.22 * k, 0.12); D.ell(g, 0.5 * k, 1.4 * k, 0.035 * k, 0.2 * k, -0.18);
  g.fillStyle = ink(C.belly); D.ell(g, -0.56 * k, 0.48 * k, 0.16 * k, 0.15 * k);
  g.fillStyle = ink(coat); D.ell(g, -0.02 * k, 0.45 * k, 0.56 * k, 0.43 * k); D.ell(g, 0.42 * k, 0.92 * k, 0.31 * k, 0.28 * k);
  g.fillStyle = ink(C.belly); D.ell(g, 0.2 * k, 0.4 * k, 0.26 * k, 0.26 * k); D.ell(g, 0.56 * k, 0.84 * k, 0.15 * k, 0.12 * k);
  g.fillStyle = ink(P2.shade(coat, -0.15)); D.ell(g, 0.12 * k, 0.07 * k, 0.28 * k, 0.08 * k); D.ell(g, -0.3 * k, 0.1 * k, 0.24 * k, 0.1 * k);
  g.fillStyle = ink('#22160f', 'print'); D.ell(g, 0.52 * k, 0.98 * k, 0.05 * k, 0.06 * k);
  g.fillStyle = ink('#fff7e6', 'print'); D.ell(g, 0.535 * k, 1.0 * k, 0.017 * k, 0.017 * k);
  g.fillStyle = ink('#d77f86', 'print'); D.ell(g, 0.71 * k, 0.9 * k, 0.04 * k, 0.03 * k); D.ell(g, 0.48 * k, 0.82 * k, 0.06 * k, 0.035 * k);
}, { w: 1.6 * k, h: 1.9 * k, name: 'rabbit' });
// a five-pointed star with rounded tips, centred on (0, cy); with a stick to y = 0 when stick > 0
const starR = (R, r) => (t) => r + (R - r) * Math.pow((Math.cos(5 * (t - Math.PI / 2)) + 1) / 2, 1.7);
function starOutline(R, cy, stick = 0) {
  const f = starR(R, R * 0.5), pts = [];
  if (!stick) { for (let i = 0; i < 200; i++) { const t = i / 200 * 6.283; pts.push([Math.cos(t) * f(t), cy + Math.sin(t) * f(t)]); } return pts; }
  const dt = Math.asin(Math.min(0.9, stick / (R * 0.5))), t0 = -Math.PI / 2 + dt, t1 = Math.PI * 1.5 - dt;
  for (let i = 0; i <= 200; i++) { const t = t0 + (t1 - t0) * i / 200; pts.push([Math.cos(t) * f(t), cy + Math.sin(t) * f(t)]); }
  pts.push([-stick, cy - R * 0.45], [-stick * 1.4, 0], [stick * 1.4, 0], [stick, cy - R * 0.45]);
  return pts;
}
const paintStar = (base, inner, accent, { cy, R, glow = true, stickCol = '#3b3f5e' }) => (P) => {
  const { box } = P; P.fill(stickCol); P.felt(0.4);
  P.layer(starOutline(R, cy), base, { lip: 1, rim: 0.6 });
  P.layer(starOutline(R * 0.62, cy), inner, { lip: 1 });
  P.layer(starOutline(R * 0.3, cy), accent, { lip: 1 });
  P.marks('dot', { color: '#fffbe8', alpha: 0.6, size: 0.04, density: 0.4, region: { x0: -R, x1: R, y0: cy - R, y1: cy + R } });
  P.layer((g) => { g.fillRect(-box.w, 0, box.w * 2, cy - R * 0.5); }, P2.shade(stickCol, 0.25), { lip: 0.5, shadow: 0.5 });
  if (glow) P.glow((g) => { g.beginPath(); starOutline(R, cy).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); });
};

// ---- 5. building the page --------------------------------------------------------------------------------------------
const LIFE = { anchors: [] };
const pinePrints = Array.from({ length: 4 }, (_, i) => { const h = 7 + i * 0.9, pts = pineShape(h, h * 0.55); return { pts, h, mat: H.printed(pts, paintPine(i % 2 ? C.pineB : C.pine), { cross: true, res: 0.8 }) }; });
const roundPrints = Array.from({ length: 3 }, (_, i) => { const h = 6.5 + i * 0.8, pts = roundShape(h, h * 0.78); return { pts, h, mat: H.printed(pts, paintRound(i % 2 ? C.treeB : C.tree), { cross: true, res: 0.8 }) }; });
const fernPrints = Array.from({ length: 2 }, (_, i) => { const pts = P2.roughen(P2.shape.mound(rnd, { w: 2.8 + i * 0.6, h: 1.6 + i * 0.3, lobes: 9, depth: 0.3 }), rnd); return { pts, mat: H.printed(pts, paintFern(i ? C.fern : C.bush), { res: 0.9 }) }; });
const rockPrints = Array.from({ length: 2 }, (_, i) => { const w = 2.4 + i, pts = P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.55, lobes: 4, depth: 0.1 }), rnd); return { pts, mat: H.printed(pts, paintRock, { res: 0.9 }) }; });
const tree = (x, z, s = 1) => { const pine = rnd() < 0.55, P = pine ? pinePrints[Math.floor(rnd() * 4)] : roundPrints[Math.floor(rnd() * 3)];
  return H.popup(P.pts, null, { x, z, cross: true, scale: s, materials: P.mat, sway: 0.25 }); };
const fern = (x, z, s = 1) => { const P = fernPrints[Math.floor(rnd() * 2)]; return H.popup(P.pts, null, { x, z, scale: s, materials: P.mat, sway: 0.5 }); };
const rock = (x, z, s = 1) => { const P = rockPrints[Math.floor(rnd() * 2)]; return H.popup(P.pts, null, { x, z, scale: s, materials: P.mat }); };
const mushPiece = mushroom(), mushMat = H.printed(mushPiece[0], mushPiece[1]);
const bellPiece = bells(), bellMat = H.printed(bellPiece[0], bellPiece[1]);
const mush = (x, z, s = 1) => H.popup(mushPiece[0], null, { x, z, scale: s, materials: mushMat });
const bell = (x, z, s = 1) => H.popup(bellPiece[0], null, { x, z, scale: s, materials: bellMat, sway: 0.6 });

// groups of the forest: a tree or two with ferns, a rock, mushrooms or bells at their feet
const groups = [];
for (let gz = -15; gz <= 26; gz += 5.2) for (let gx = -26; gx <= 26; gx += 5.6) {
  const x = gx + (rnd() - 0.5) * 3.6, z = gz + (rnd() - 0.5) * 3.2;
  if (!free(x, z, 0.6)) continue;
  groups.push([x, z]);
}
for (const [x, z] of groups) {
  const nT = rnd() < 0.7 ? 1 : 2;
  for (let k = 0; k < nT; k++) { const tx = x + (rnd() - 0.5) * 2.4, tz = z - 0.8 - rnd() * 1.4; if (free(tx, tz, 0.2)) tree(tx, tz, between(0.85, 1.15)); }
  const fx = x + (rnd() - 0.5) * 2.6, fz = z + 0.9; if (free(fx, fz)) fern(fx, fz, between(0.7, 1.0));
  const r = rnd();
  if (r < 0.35) { const rx = x + 1.4, rz = z + 0.4; if (free(rx, rz)) rock(rx, rz, between(0.6, 0.9)); }
  else if (r < 0.7) { for (let m = 0; m < 3; m++) { const mx = x + (rnd() - 0.5) * 2.2, mz = z + 1.2 + rnd() * 0.8; if (free(mx, mz, -0.4)) mush(mx, mz, between(0.8, 1.2)); } }
  else { const bx = x - 1.2, bz = z + 1.3; if (free(bx, bz, -0.4)) { bell(bx, bz, between(0.9, 1.2)); LIFE.anchors.push([bx, bz]); } }
}
// beside the path: bells, mushrooms and ferns that the lit path shows
for (let z = PZ0 + 1; z < PZ1 - 1; z += 2.6) for (const sd of [-1, 1]) {
  const x = PATH(z) + sd * (2.3 + rnd() * 0.8), zz = z + (rnd() - 0.5);
  if (!keep.every(([kx, kz, r]) => Math.hypot(x - kx, zz - kz) > r)) continue;
  const k = rnd(); if (k < 0.4) bell(x, zz, between(0.8, 1.1)); else if (k < 0.7) mush(x, zz, between(0.8, 1.1)); else fern(x, zz, between(0.6, 0.8));
  LIFE.anchors.push([x, zz]);
}
// a hollow log and an owl on a stump by the path
{ const z = 1.5, x = PATH(z) - 3.6; const [pts, paint] = logPiece(); H.popup(pts, paint, { x, z, scale: 1.3 }); }
{ const z = -3.5, x = PATH(z) + 4.2; const [pts, paint] = owlStump(); H.popup(pts, paint, { x, z, scale: 1.25 }); }
// trees round the burrow and the lost spot (dark, close, a little threatening)
for (const [x, z, s] of [[LOST[0] + 3.6, LOST[1] - 1.6, 1.1], [LOST[0] + 5.4, LOST[1] + 1.8, 1.0], [LOST[0] - 3.2, LOST[1] - 3.2, 1.05], [BURROW[0] - 4.2, BURROW[1] - 1.4, 1.0], [BURROW[0] + 4.4, BURROW[1] - 2.6, 0.95]]) tree(x, z, s);
for (const [x, z] of [[LOST[0] + 1.8, LOST[1] + 1.2], [LOST[0] - 1.6, LOST[1] + 1.6], [BURROW[0] - 2.6, BURROW[1] + 1.2]]) fern(x, z, 0.75);
mush(BURROW[0] + 2.7, BURROW[1] + 1.4, 1.1); mush(BURROW[0] + 3.2, BURROW[1] + 1.1, 0.8); bell(BURROW[0] - 2.4, BURROW[1] + 2.4, 1.1);

// the burrow: a two-layer earth mound, the hole printed into the front layer, grass along the crest
const burrowNode = (() => {
  const back = P2.roughen(P2.shape.mound(rnd, { w: 5.2, h: 2.4, lobes: 5, depth: 0.12 }), rnd), front = P2.roughen(P2.shape.mound(rnd, { w: 4.2, h: 1.7, lobes: 4, depth: 0.1 }), rnd);
  const earthPaint = (col, hole) => (P) => {
    const { box } = P; P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.16), 0.4); P.felt(0.5);
    P.layer((g) => { for (let i = 0; i < 9; i++) { const x = box.x0 + box.w * (0.06 + i * 0.11); g.beginPath(); g.ellipse(x, box.y1 - box.h * 0.06, box.w * 0.08, box.h * 0.12, (i - 4) * 0.15, 0, 7); g.fill(); } }, C.mossB, { lip: 1 });
    P.marks('dot', { color: P2.shade(col, 0.4), alpha: 0.5, size: 0.04, density: 0.6 });
    if (hole) { P.layer((g) => { g.beginPath(); g.ellipse(0, 0, box.w * 0.17, box.h * 0.6, 0, Math.PI, 0, true); g.fill(); }, P2.shade(col, -0.35), { lip: 1, rim: 1 });
      P.layer((g) => { g.beginPath(); g.ellipse(0, 0, box.w * 0.13, box.h * 0.5, 0, Math.PI, 0, true); g.fill(); }, C.hole, { lip: 0.4 }); }
    P.innerShade(P2.shade(col, -0.6), { alpha: 0.4, blurPx: 8 });
  };
  return layeredCard([{ pts: back, paint: earthPaint(P2.shade(C.earth, -0.1), false) }, { pts: front, paint: earthPaint(C.earth, true), z: 0.5 }], H.cardOpts(BURROW[0], BURROW[1]));
})();
const burrow = H.popup(null, null, { node: burrowNode, height: 2.4, x: BURROW[0], z: BURROW[1], yaw: 0.15 });

// the bright stars: one card each, star and stick, glowing
const stars = BRIGHT.map(([x, z, h, R], i) => {
  const cy = h - R, pts = starOutline(R, cy, 0.13), paint = paintStar(i % 3 === 1 ? C.starCream : C.star, i % 2 ? C.amber : C.starCream, i % 2 ? C.starCream : C.amber, { cy, R });
  const node = new THREE.Group(), card = makeCard(pts, { paint, ...H.cardOpts(x, z), glowColor: '#ffd27a', glow: 1.6, contact: { amount: 0.05, height: 0.3 } });
  node.add(card);
  const h0 = H.popup(null, null, { node, height: h, x, z, sway: 0.15 });
  const L = new THREE.PointLight('#ffd890', 0, 26, 1.2); L.position.set(x, cy, z + 0.8); H.scene.add(L);
  return { h: h0, node, card, light: L, phase: i * 1.7, x, z, cy };
});

// Pırıltı: a stick card, the star on its own pivot at the top, a face medallion that turns from sad to happy
const PR = 1.05;
const pir = (() => {
  const node = new THREE.Group(), [x, z] = STAR;
  const stick = makeCard(P2.shape.rect(0.26, STALK), { paint: (P) => { P.fill('#3b3f5e'); P.felt(0.5); P.marks('stripe', { color: '#565b80', alpha: 0.5, size: 0.08 }); }, ...H.cardOpts(x, z), contact: { amount: 0.1, height: 0.4 } });
  node.add(stick);
  const pivot = new THREE.Group(); pivot.position.set(0, STALK, 0.06); node.add(pivot);
  const sp = starOutline(PR, 0), sPaint = (P) => { P.fill(C.dim); P.felt(0.4); P.layer(starOutline(PR * 0.64, 0), C.starCream, { lip: 1 }); P.layer(starOutline(PR * 0.3, 0), C.dimDeep, { lip: 1 });
    P.marks('dot', { color: '#fffbe8', alpha: 0.6, size: 0.05, density: 0.4 });
    P.glow((g) => { g.beginPath(); sp.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill(); }); };
  const star = makeCard(sp, { paint: sPaint, ...H.cardOpts(x, z), glowColor: '#ffd27a', glow: 0.2, folds: [], contact: { amount: 0 } });
  pivot.add(star);
  const disc = (happy) => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(happy ? '#fff0c8' : '#e9e2c6'); D.ell(g, 0, 0.42, 0.42, 0.42);
    g.fillStyle = ink('#2a1d18', 'print');
    if (happy) { for (const ex of [-0.15, 0.15]) { g.beginPath(); g.ellipse(ex, 0.5, 0.075, 0.05, 0, Math.PI, 0, true); g.lineTo(ex + 0.05, 0.5); g.ellipse(ex, 0.5, 0.03, 0.02, 0, 0, Math.PI, true); g.fill(); }
      g.beginPath(); g.ellipse(0, 0.32, 0.12, 0.08, 0, Math.PI, 0, false); g.fill(); g.fillStyle = ink('#f08a8a', 'print'); D.ell(g, -0.25, 0.36, 0.06, 0.04); D.ell(g, 0.25, 0.36, 0.06, 0.04); }
    else { D.ell(g, -0.14, 0.47, 0.045, 0.06); D.ell(g, 0.14, 0.47, 0.045, 0.06); D.poly(g, [[-0.26, 0.56], [-0.07, 0.62], [-0.07, 0.655], [-0.26, 0.595]]); D.poly(g, [[0.26, 0.56], [0.07, 0.62], [0.07, 0.655], [0.26, 0.595]]);
      g.beginPath(); g.ellipse(0, 0.25, 0.09, 0.05, 0, 0, Math.PI, false); g.fill(); g.fillStyle = ink('#9ab0d8', 'print'); D.ell(g, 0.17, 0.33, 0.025, 0.04); }
  }, { w: 0.9, h: 0.9, name: happy ? 'face happy' : 'face sad' });
  const face = new THREE.Group(); face.position.set(0, -0.32, 0.14); pivot.add(face);
  const mk = (happy) => { const [p, pt] = disc(happy); const m = makeCard(p, { paint: pt, ...H.cardOpts(x, z), pxPerUnit: 120, folds: [], back: false, contact: { amount: 0 } }); m.position.z = happy ? -0.025 : 0.025; if (happy) m.rotation.y = Math.PI; face.add(m); return m; };
  mk(false); mk(true);
  const h = H.popup(null, null, { node, height: STALK + PR, x, z, sway: 0.1 });
  const light = new THREE.PointLight('#ffd27a', 0, 30, 1.1); light.position.set(x, STALK, z + 1.2); H.scene.add(light);
  return { h, node, pivot, star, face, light };
})();
// the light Pırıltı sends down to the path
const pathLight = new THREE.PointLight('#ffd890', 0, 13, 1.3); pathLight.position.set(LOST[0], 3, LOST[1]); H.scene.add(pathLight);

// the rabbits: the little one (lost, then home) and its mother at the burrow
const baby = (() => { const [p, pt] = rabbit(C.rabbit, 1); return H.popup(p, pt, { x: LOST[0], z: LOST[1], yaw: 0 }); })();
const mom = (() => { const [p, pt] = rabbit(C.mother, 1.3); return H.popup(p, pt, { x: BURROW[0] + 1.5, z: BURROW[1] + 1.1, yaw: 0 }); })();
const solo = new Set([baby, mom]);

// ---- 6. life ---------------------------------------------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 19, wind: [0.6, 0.3], box: { w: 46, d: 44, h: 12 } });
life.flyers({ count: 26, glow: 1, colors: ['#ffe58a', '#fff3c2'], cut: 'disc', size: 0.12, anchors: LIFE.anchors.slice(0, 14), roam: 1.6, height: [0.4, 1.0], day: 1, night: 1 });
life.motes({ count: 40, glow: 1, colors: ['#fff1b8', '#ffd98a'], rise: 0.12, size: [0.05, 0.08], height: [1.6, 3.4], near: 6 });
life.mist({ count: 7, color: '#9eaedb', alpha: 0.07, y: 0.6, day: 1, night: 1 });
life.setNight(1);
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));

// ---- 7. the film: cues, actors, lights, camera ----------------------------------------------------------------------
const ease = (a, b, t) => smootherstep(a, b, t);
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const END = 67;

// the world rises (all but the rabbits), then the rabbits on their cues
H.cue(0.45, () => { const hs = H.hinges.filter((h) => !solo.has(h)), maxO = Math.max(...hs.map((h) => h.order)); for (const h of hs) H.fold(h, true, 0.05 + (h.order / maxO) * 1.6 + h.jit); });
H.cue(21.75, () => H.fold(baby, true));
H.cue(39.7, () => H.fold(mom, true));

// the little rabbit's path home: lost spot -> along the path -> beside its mother
const homeZ = (u) => lerp(LOST[1] - 0.6, BURROW[1] + 1.4, u);
const babyAt = (t) => {
  let x = LOST[0], z = LOST[1], y = 0, face = -1, tilt = 0, lean = 0;
  // lost: looks left and right, trembles
  const looks = [[21.5, -1], [22.6, 1], [24.1, -1], [25.5, 1], [26.9, -1], [27.9, 1]];
  for (const [tt, f] of looks) if (t >= tt) face = f;
  if (t > 25.6 && t < 28.6) lean = Math.sin(t * 52) * 0.025;
  if (t > 31.2 && t < 36.8) { tilt = -0.22 * ease(31.2, 32.4, t) * (1 - ease(35.8, 36.8, t)); face = -1; }   // looks up at the light
  if (t >= 36.8) {                                                         // hops home along the path
    const u = ease(37.0, 40.4, t), zz = homeZ(u); z = zz; x = PATH(zz) + lerp(0.6, 0, Math.min(1, u * 3)); face = -1;
    if (u > 0.93) x = lerp(PATH(zz), BURROW[0] + 3.0, (u - 0.93) / 0.07);
    const hopT = Math.max(0, Math.min(1, (t - 37.0) / 3.4)); y = u < 1 ? Math.abs(Math.sin(hopT * Math.PI * 8)) * 0.55 * (1 - ease(39.9, 40.4, t)) : 0;
  }
  if (t >= 40.4) { x = BURROW[0] + 3.0 - 0.45 * ease(40.6, 41.4, t); z = BURROW[1] + 1.4; lean = 0.16 * ease(40.6, 41.4, t) * (1 - ease(44.6, 45.6, t)); face = -1;
    tilt = -0.25 * ease(42.0, 42.6, t) * (1 - ease(45.0, 46.0, t)); y = 0.28 * Math.max(0, Math.sin(Math.max(0, Math.min(1, (t - 43.3) / 0.45)) * Math.PI)); }
  return { x, y, z, face, tilt, lean };
};
const momLean = (t) => -0.13 * ease(40.6, 41.4, t) * (1 - ease(44.6, 45.6, t));

// light over time: night -> dark (lost) -> night -> warm (end)
const moodAt = (t) => {
  if (t < 21.5) return ['night', 'night', 0];
  if (t < 28.6) return ['night', 'dark', ease(21.5, 23.0, t)];
  if (t < 45.3) return ['dark', 'night', ease(28.8, 33.0, t)];
  return ['night', 'warm', ease(45.3, 52.0, t)];
};
// Pırıltı's glow: dim, dimmer at the sigh, a straining build, bright and warm after
const pirGlow = (t) => {
  let g = 0.16 + Math.sin(t * 2.1) * 0.02;
  g -= 0.09 * ease(16.6, 18.5, t) * (1 - ease(27.5, 29.0, t));
  const build = ease(29.0, 32.6, t); g = lerp(g, 1.05 + Math.sin(t * 7) * 0.08 * (1 - ease(33, 35, t)), build);
  g += 0.12 * ease(45.3, 47.0, t);
  return g;
};
const pirDroop = (t) => 0.32 * ease(16.8, 19.2, t) * (1 - ease(28.8, 30.0, t)) + Math.sin(t * 0.9) * 0.02;
const faceTurn = (t) => { const u = Math.max(0, Math.min(1, (t - 45.6) / 0.75)); return Math.PI * (u < 1 ? (1 - Math.pow(1 - u, 3)) * (1 + 0.12 * Math.sin(u * Math.PI)) : 1); };

H.onStep((t) => {
  const [a, b, k] = moodAt(t); H.mixMood(a, b, k);
  // bright stars twinkle
  for (const s of stars) {
    const tw = 0.62 + 0.2 * Math.sin(t * 1.9 + s.phase) + 0.1 * Math.sin(t * 5.3 + s.phase * 2.3), dim = 1 - 0.35 * ease(21.5, 23, t) * (1 - ease(28.8, 32, t));
    s.card.userData.setGlow?.(tw * dim); s.light.intensity = (4 + 1.2 * Math.sin(t * 1.9 + s.phase)) * dim * ease(1.2, 2.6, t);
  }
  const g = pirGlow(t);
  pir.star.userData.setGlow?.(g);
  pir.light.intensity = (g * 11) * ease(1.2, 2.6, t);
  pir.pivot.rotation.x = pirDroop(t);
  pir.pivot.rotation.z = Math.sin(t * 0.7) * 0.04 + (t > 29 && t < 33 ? Math.sin(t * 23) * 0.025 * (1 - ease(32, 33, t)) : 0);
  pir.face.rotation.y = faceTurn(t);
  // the beam on the path: comes down at 30-32, follows the rabbit home, stays warm at the burrow
  const bp = babyAt(t), on = ease(30.0, 32.4, t);
  pathLight.position.set(bp.x - 0.6, 2.8, bp.z + 0.6);
  pathLight.intensity = on * 26 * (1 - 0.35 * ease(46, 52, t));
  // the rabbits
  baby.group.position.set(bp.x, 0.02 + bp.y, bp.z);
  baby.pivot.children[0].scale.x = bp.face;
  baby.group.rotation.set(bp.tilt, 0, bp.lean);
  mom.group.rotation.set(0, 0, momLean(t));
  // cards that should face the camera: stars and rabbits turn about their own upright axis
  const cam = H.camera.position;
  for (const s of stars) s.node.rotation.y = Math.atan2(cam.x - s.x, cam.z - s.z);
  pir.node.rotation.y = Math.atan2(cam.x - STAR[0], cam.z - STAR[1]);
});

// the camera: one committed move per shot, cuts on the narration's sentences
const pirTop = [STAR[0], STALK + 0.1, STAR[1]];
const SHOTS = [
  // t0, t1, from {tgt, azim, pitch, dist}, to {...}
  [0.0, 10.0, { tgt: [0, 2.5, -4], azim: -0.18, pitch: 50, dist: 64 }, { tgt: [1.2, 6.2, -13.5], azim: 0.06, pitch: 34, dist: 30 }],
  [10.0, 16.6, { tgt: [5, 9, -21], azim: 0.32, pitch: 20, dist: 30 }, { tgt: [-3, 9.5, -21.5], azim: -0.12, pitch: 24, dist: 32 }],
  [16.6, 21.5, { tgt: [pirTop[0], pirTop[1] - 0.4, pirTop[2]], azim: -0.22, pitch: 16, dist: 15 }, { tgt: [pirTop[0], pirTop[1] - 0.5, pirTop[2]], azim: -0.06, pitch: 20, dist: 12 }],
  [21.5, 28.6, { tgt: [LOST[0], 1.0, LOST[1]], azim: 0.42, pitch: 34, dist: 19 }, { tgt: [LOST[0], 1.0, LOST[1]], azim: 0.16, pitch: 30, dist: 14.5 }],
  [28.6, 32.0, { tgt: [pirTop[0], pirTop[1] - 0.5, pirTop[2]], azim: 0.18, pitch: 18, dist: 17 }, { tgt: [pirTop[0], pirTop[1] - 0.5, pirTop[2]], azim: 0.05, pitch: 20, dist: 13 }],
  [32.0, 37.0, { tgt: [2, 2.6, -3], azim: 0.12, pitch: 56, dist: 40 }, { tgt: [4.2, 1.2, 6.8], azim: 0.22, pitch: 44, dist: 26 }],
  [37.0, 40.4, { tgt: [LOST[0], 1.0, LOST[1] - 1], azim: 0.75, pitch: 38, dist: 18 }, { tgt: [BURROW[0] + 2.5, 1.0, BURROW[1] + 1.6], azim: 0.6, pitch: 36, dist: 18 }],
  [40.4, 45.3, { tgt: [BURROW[0] + 2.0, 1.4, BURROW[1] + 1.2], azim: -0.28, pitch: 26, dist: 15 }, { tgt: [BURROW[0] + 2.1, 1.8, BURROW[1] + 1.2], azim: -0.1, pitch: 16, dist: 12.5 }],
  [45.3, 50.0, { tgt: [pirTop[0], pirTop[1] - 0.4, pirTop[2]], azim: 0.2, pitch: 18, dist: 13 }, { tgt: [pirTop[0], pirTop[1] - 0.6, pirTop[2]], azim: -0.12, pitch: 22, dist: 15 }],
  [50.0, 54.9, { tgt: [BURROW[0] + 2, 1.6, BURROW[1] + 1], azim: -0.35, pitch: 40, dist: 22 }, { tgt: [-1, 2.4, -6], azim: -0.12, pitch: 44, dist: 30 }],
  [54.9, END, { tgt: [0.5, 5, -11], azim: 0.22, pitch: 30, dist: 32 }, { tgt: [0, 3, -9], azim: -0.06, pitch: 48, dist: 66 }],
];
const camAt = (t) => {
  if (t >= 37.0 && t < 40.4) { const k = ease(37, 40.4, t), bp = babyAt(t), tgt = [bp.x, 1.0, bp.z], azim = lerp(-0.15, -0.3, k), pitch = lerp(50, 44, k), dist = lerp(17, 15, k);
    return { tgt, yaw: azim, dist, pitchDeg: pitch, pos: polarCameraPos({ target: tgt, azim, pitchDeg: pitch, dist, time: t, drift: 0.04 }) }; }
  const s = SHOTS.find(([a, b]) => t >= a && t < b) || SHOTS[SHOTS.length - 1];
  const [a, b, A, B] = s, k = ease(a, b, t) * 0.85 + ((t - a) / (b - a)) * 0.15;   // eased, never fully still
  const tgt = lerp3(A.tgt, B.tgt, Math.min(1, k)), azim = lerp(A.azim, B.azim, k), pitch = lerp(A.pitch, B.pitch, k), dist = lerp(A.dist, B.dist, k);
  return { tgt, yaw: azim, dist, pitchDeg: pitch, pos: polarCameraPos({ target: tgt, azim, pitchDeg: pitch, dist, time: t, drift: 0.06 }) };
};
const check = checkContinuity(camAt, { duration: END, fps: 30, cuts: SHOTS.slice(1).map((s) => s[0]), maxPosStep: 2.5, maxDistStep: 2 });
if (!check.ok) console.warn('camera path jumps', JSON.stringify(check.issues.slice(0, 5)));
H.setCameraController((t, dt, ctx) => {
  const c = camAt(t);
  ctx.target.set(...c.tgt); ctx.camera.position.set(...c.pos); ctx.camera.lookAt(ctx.target);
  ctx.setFocus(...c.tgt);
  ctx.post.o.focusBand = c.dist < 20 ? 0.34 : 0.3; ctx.post.o.maxBlur = c.dist < 20 ? 14 : 18;
  ctx.fitShadow(ctx.lights, ctx.target);
});

// ---- 8. score: a slow felt piano that follows the story ---------------------------------------------------------------
const CH = { Am: [33, 45, 48, 52], F: [29, 45, 48, 53], C: [36, 43, 48, 52], G: [31, 43, 47, 50], Dm: [38, 45, 50, 53], E: [28, 44, 47, 52], Em: [28, 43, 47, 52] };
const prog = ['Am', 'F', 'C', 'G', 'Am', 'Dm', 'E', 'F', 'G', 'C', 'F', 'C', 'Am', 'F', 'G', 'C', 'C'];
const mel = [[[0, 64], [2, 67]], [[0, 65], [2.5, 64]], [[0, 64], [2, 60]], [[0, 62]], [[0, 60], [2, 64]], [[0, 65], [2, 62]], [[0, 64], [2, 68]], [[0, 69], [2, 67]],
  [[0, 67], [2, 71]], [[0, 72], [2, 67]], [[0, 69], [2, 65]], [[0, 67], [2, 64]], [[0, 64], [2, 69]], [[0, 65], [2, 69]], [[0, 71], [2, 67]], [[0, 72], [2, 76]], [[0, 72]]];
const SCORE = { bpm: 60, gain: 0.5, wet: 0.36, reverbDuration: 3.2, seed: 5, startOffset: 0.1, fadeIn: 1.0, fadeOut: 2.5,
  bars: prog.map((c, i) => ({ beats: 4, chord: CH[c], melody: mel[i].map(([b, m]) => [b, m - 12, 0.2]), bass: [[0, CH[c][0], 0.26]] })),
  flourishes: [{ t: 29.2, notes: [60, 64, 67, 72, 76, 79], step: 0.11, vel: 0.1 }, { t: 56.4, notes: [67, 72, 76, 79, 84], step: 0.13, vel: 0.08 }],
  bells: [{ t: 43.4, midi: 76, vel: 0.07 }, { t: 45.7, midi: 79, vel: 0.08 }, { t: 60.6, midi: 84, vel: 0.06, dur: 3 }] };
H.setMusicRenderer((sec, sr, from) => renderScoreOffline(SCORE, sec, { sampleRate: sr, from }));

H.start();
