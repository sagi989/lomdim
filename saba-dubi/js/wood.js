// The gate, and the sleeping forest behind it. Every letter task wakes one tree.
import * as THREE from 'three';
import { Clay, clayMat, group, rnd, pick, clamp, lerp, smooth } from './clay.js';
import { coin } from './world.js';

export const GATE = { x: -19, z: 0 }, WOOD = { x: -300, z: 0, r: 19 }, TREES = 20;
const at = (x, z, o) => ({ x: WOOD.x + x, z, ...o });
export const BACK = at(-15, 3), GUIDE = at(-9.5, -1.5);
export const LETTER_SPOTS = {
  abc1: at(0, -8, { topic: 'abc', kind: 'pair', name: 'אבן האותיות', act: 'משימה ליד אבן האותיות' }),
  abc2: at(9, 3, { topic: 'abc', kind: 'hear', name: 'הציפור', act: 'משימה ליד הציפור' }),
  abc3: at(-3, 9, { topic: 'abc', kind: 'next', name: 'קוביות האותיות', act: 'משימה ליד קוביות האותיות' })
};

export function buildGate(p, x, z, ry) {
  const g = group(p, x, 0, z), k = new Clay(), c = [0x75689c, 0x82759f, 0x6a5d92]; g.rotation.y = ry;
  for (const s of [-1, 1]) for (let y = 0; y < 5; y++) k.box(c[y % 3], s * 2, y * .9 + .45, 0, 1.1, .88, 1.1, .16, 0, (rnd() - .5) * .08, 0);
  for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * Math.PI; k.box(c[i % 3], Math.cos(a) * 2, 4.5 + Math.sin(a) * 1.7, 0, 1, .95, 1.05, .16, 0, 0, a - Math.PI / 2) }
  k.ball(0xe0a92b, 0, 6.35, .55, .34, .34, .16); for (const s of [-1, 1]) k.box(0x5d5284, s * 2, .12, 0, 1.4, .26, 1.4, .1); k.mesh(g);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(3, 5.6), new THREE.MeshBasicMaterial({ color: 0xbdf0c4, transparent: true, opacity: 0 })); veil.position.set(0, 2.9, -.1); veil.visible = false; g.add(veil);
  const doors = [-1, 1].map(s => { const d = group(g, s * 1.48, 0, 0), q = new Clay(); for (let i = 0; i < 3; i++) q.box(0x8a5f43, -s * (.27 + i * .49), 2.35 + i * .28, 0, .47, 4.6 + i * .56, .24, .07); for (const y of [1, 3.6]) q.box(0xd9a62c, -s * .74, y, .12, 1.4, .2, .1, .04); q.ball(0xd9a62c, -s * 1.22, 2.3, .18, .13); q.mesh(d); return d });
  return { g, open(u) { doors[0].rotation.y = -1.9 * u; doors[1].rotation.y = 1.9 * u; veil.visible = u > 0; veil.material.opacity = .75 * u } };
}
export function keyMesh(p) { const g = group(p), k = new Clay(), c = 0xe0a92b; k.add(new THREE.TorusGeometry(.26, .085, 10, 24), c, 0, .5, 0).rod(c, [0, .24, 0], [0, -.62, 0], .075).rod(c, [0, -.36, 0], [.24, -.36, 0], .065).rod(c, [0, -.58, 0], [.3, -.58, 0], .065); k.mesh(g); return g }
export function wandMesh(p) { const g = group(p), k = new Clay(); k.rod(0x4f3a6e, [0, -.25, 0], [0, .75, 0], .05, .035).ball(0xffe9a0, 0, .88, 0, .13).ball(0xe0a92b, 0, .72, 0, .06); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.rod(0xffdf80, [0, .88, 0], [Math.sin(a) * .25, .88 + Math.cos(a) * .25, 0], .06, .02) } k.mesh(g); return g }

const crowns = [
  k => { for (const [x, y, z, r] of [[0, 3.3, 0, 1.15], [.9, 2.9, .3, .8], [-.85, 2.95, -.2, .85], [.1, 2.8, .85, .8], [-.1, 2.85, -.85, .75], [.2, 4.1, 0, .75]]) k.ball(pick([0x6fa35a, 0x7db065, 0x639650]), x, y, z, r, r * .85, r) },
  k => { for (let i = 0; i < 4; i++) k.ball([0x5b8f63, 0x67a06d, 0x5b8f63, 0x74ad78][i], 0, 2 + i * .85, 0, 1.35 - i * .28, .62, 1.35 - i * .28) },
  k => { for (const [x, y, z, r] of [[0, 3.2, 0, 1.2], [.75, 3.6, .2, .75], [-.7, 3.5, .1, .8], [0, 3.7, -.6, .8]]) k.ball(pick([0xe3a24a, 0xd98d43, 0xe8b45e]), x, y, z, r, r * .9, r); for (let i = 0; i < 9; i++) k.ball(0xc2503a, Math.cos(i * 2.4) * 1.05, 2.9 + (i % 4) * .35, Math.sin(i * 2.4) * 1.05, .13) }
];
const flowers = k => { for (let i = 0; i < 7; i++) { const a = i * .9 + .4, r = 1.1 + (i % 3) * .35, x = Math.cos(a) * r, z = Math.sin(a) * r, c = pick([0xf0c33c, 0xe0604c, 0xffffff, 0x9c6cc4]); k.rod(0x4f8a3a, [x, 0, z], [x, .28, z], .025); for (let j = 0; j < 5; j++) k.bead(c, x + Math.cos(j * 1.26) * .07, .32, z + Math.sin(j * 1.26) * .07, .055, .035, .055); k.bead(0xe8b030, x, .34, z, .04) } };
function letter(k, ch, x, y, z, s, c, ry = 0) {
  const R = (a, b) => k.rod(c, P(a), P(b), s * .1), P = ([u, v]) => [x + Math.cos(ry) * u * s, y + v * s, z - Math.sin(ry) * u * s], arc = (cx, cy, r, a, b) => { for (let i = 0; i < 7; i++) { const t = lerp(a, b, i / 7), w = lerp(a, b, (i + 1) / 7); R([cx + Math.cos(t) * r, cy + Math.sin(t) * r], [cx + Math.cos(w) * r, cy + Math.sin(w) * r]) } };
  if (ch === 'A') { R([-.35, -.5], [0, .5]); R([.35, -.5], [0, .5]); R([-.2, -.1], [.2, -.1]) }
  if (ch === 'a') { arc(0, -.2, .28, 0, Math.PI * 2); R([.3, .1], [.3, -.5]) }
  if (ch === 'B') { R([-.28, -.5], [-.28, .5]); arc(-.05, .25, .25, Math.PI / 2, -Math.PI / 2); arc(-.02, -.25, .27, Math.PI / 2, -Math.PI / 2); for (const v of [.5, 0, -.5]) R([-.28, v], [-.03, v]) }
  if (ch === 'C') arc(.05, 0, .45, .8, Math.PI * 2 - .8);
}

export function buildWood(S) {
  const g = group(S, WOOD.x, 0, 0), F = { g, solids: [], trees: [], spots: {}, marks: {}, animals: [] }, solid = (x, z, r) => F.solids.push([WOOD.x + x, z, r]);
  { const a = new THREE.PlaneGeometry(130, 130, 90, 90).rotateX(-Math.PI / 2), p = a.attributes.position, c = [], col = new THREE.Color(), hi = new THREE.Color(0x8fa06b);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = Math.sin(x * .6 + z * .4) * Math.cos(z * .7 - x * .3), d = smooth((Math.hypot(x, z) - 21) / 20); p.setY(i, n * .03 * (1 - d) + d * (2.4 + 1.6 * Math.sin(x * .12) * Math.cos(z * .1)) - .02); col.set(0x74875a).lerp(hi, clamp(.5 + n * .45 + (rnd() - .5) * .3)); c.push(col.r, col.g, col.b); a.attributes.uv.setXY(i, x * .3, z * .3) }
    a.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); a.computeVertexNormals(); F.ground = new THREE.Mesh(a, clayMat); F.ground.receiveShadow = true; g.add(F.ground) }
  { const k = new Clay(), cone = new THREE.ConeGeometry(1, 1, 12, 1); // deep forest all around, mushrooms and stones inside
    for (let i = 0; i < 44; i++) { const a = i * .143 * Math.PI + rnd() * .1, r = 23 + (i % 3) * 4.5 + rnd() * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 1.5 + rnd() * .8, y = smooth((r - 21) / 20) * 2.2; k.cyl(0x5a4334, x, y + .7 * s, z, .22 * s, 1.6 * s); for (let j = 0; j < 3; j++) k.add(cone, [0x4c6a55, 0x54745c, 0x5d7f65][j], x, y + (1.7 + j * .85) * s, z, (1.15 - j * .27) * s, 1.35 * s, (1.15 - j * .27) * s) }
    for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = 5 + rnd() * 13, x = Math.cos(a) * r, z = Math.sin(a) * r; if (i % 2) k.ball(0x8d8b80, x, .1, z, .3 + rnd() * .2, .2, .25); else { k.cyl(0xf1e4c4, x, .16, z, .07, .32).dome(pick([0xc2503a, 0xd98d43]), x, .3, z, .22, .18, .22); for (let j = 0; j < 4; j++) k.bead(0xffffff, x + Math.cos(j * 1.6) * .12, .43, z + Math.sin(j * 1.6) * .12, .03) } }
    k.mesh(g) }
  const trunk = new Clay(); trunk.rod(0x7b6a5c, [0, 0, 0], [.05, 2.4, 0], .3, .18); for (const [a, h] of [[.4, 3.3], [2.5, 3.2], [4.4, 3.4]]) trunk.rod(0x7b6a5c, [.04, 2.1, 0], [Math.cos(a) * .7, h, Math.sin(a) * .7], .12, .05); for (let i = 0; i < 4; i++) trunk.rod(0x7b6a5c, [0, .2, 0], [Math.cos(i * 1.57) * .55, .02, Math.sin(i * 1.57) * .55], .12, .05);
  const tm = trunk.mesh(null), cm = crowns.map(f => { const k = new Clay(); f(k); flowers(k); return k.mesh(null) }), keep = [BACK, GUIDE, ...Object.values(LETTER_SPOTS)];
  for (let i = 0; F.trees.length < TREES && i < 60; i++) { const a = i * 2.399, r = 8 + (i * 1.7) % 10.5, x = Math.cos(a) * r, z = Math.sin(a) * r; if (keep.some(q => Math.hypot(q.x - WOOD.x - x, q.z - z) < 4.2) || F.trees.some(t => Math.hypot(t.x - x, t.z - z) < 3.1)) continue; const q = group(g, x, 0, z), n = F.trees.length, t = tm.clone(), c = cm[n % 3].clone(); q.rotation.y = i; q.scale.setScalar(.9 + (i % 4) * .09); q.add(t, c); c.visible = false; F.trees.push({ x, z, c, q, u: 0 }); solid(x, z, .45) }
  { const q = F.spots.abc1 = group(g, 0, 0, -8), k = new Clay(); k.box(0x9a978b, 0, 1.35, 0, 2.6, 2.7, .7, .3).box(0x86837a, 0, .2, 0, 3.1, .45, 1.2, .18); letter(k, 'A', -.6, 1.55, .36, 1.2, 0xe0a92b); letter(k, 'a', .6, 1.55, .36, 1.2, 0xf1e4c4); k.mesh(q); solid(0, -8, 1.7) }
  { const q = F.spots.abc2 = group(g, 9, 0, 3), k = new Clay(); k.cyl(0x7a5138, 0, .5, 0, .75, 1).cyl(0xd2ab74, 0, 1.02, 0, .68, .06); for (let i = 0; i < 5; i++) k.rod(0x7a5138, [0, .25, 0], [Math.cos(i * 1.26) * 1.05, .02, Math.sin(i * 1.26) * 1.05], .18, .07); k.mesh(q); q.rotation.y = -.7; const b = F.bird = group(q, 0, 1.05, 0), c = new Clay(); c.ball(0x3f7f9c, 0, .5, 0, .36, .42, .4).ball(0xf3d58a, 0, .45, .14, .27, .32, .3).ball(0x3f7f9c, 0, 1, .06, .28).ball(0xe08a2e, 0, .97, .36, .07, .06, .15); for (const s of [1, -1]) c.ball(0x2f6680, s * .34, .52, -.05, .09, .28, .25).ball(0xffffff, s * .12, 1.06, .27, .07).bead(0x1c1512, s * .125, 1.06, .33, .035).rod(0xe08a2e, [s * .12, 0, .05], [s * .12, .16, .03], .035).rod(0xc2503a, [0, 1.22, 0], [s * .1, 1.42, -.05], .04, .025); c.rod(0x2f6680, [0, .35, -.3], [0, .2, -.75], .12, .07); c.mesh(b); solid(9, 3, 1.2) }
  { const q = F.spots.abc3 = group(g, -3, 0, 9), k = new Clay(); for (const [ch, x, y, z, c, r] of [['A', -.75, .55, 0, 0xc2503a, .15], ['B', .6, .55, .1, 0x3f7f86, -.12], ['C', -.05, 1.65, .02, 0xe0a92b, .08]]) { k.box(c, x, y, z, 1.08, 1.08, 1.08, .14, 0, r, 0); for (const a of [r, r + Math.PI]) letter(k, ch, x + Math.sin(a) * .56, y, z + Math.cos(a) * .56, .7, 0xfff4dc, a) } k.mesh(q); solid(-3, 9, 1.4) }
  for (const id in LETTER_SPOTS) { const p = LETTER_SPOTS[id], m = coin(S); m.position.set(p.x, 3.8, p.z); F.marks[id] = m }
  F.gate = buildGate(g, -15, 3, Math.PI / 2); F.gate.open(1); solid(-15, 3, 1.9);
  // friends who come out as the forest wakes
  const rabbit = c => { const q = group(g), k = new Clay(); k.ball(c, 0, .28, 0, .22, .23, .3).ball(c, 0, .5, .24, .17).ball(0xffffff, 0, .28, -.3, .1); for (const s of [1, -1]) k.rod(c, [s * .07, .6, .2], [s * .1, .95, .14], .055, .04).bead(0x1c1512, s * .1, .54, .37, .028).ball(c, s * .13, .07, .14, .08, .06, .14); k.bead(0xd98080, 0, .48, .41, .03).mesh(q); return q };
  const deer = () => { const q = group(g), k = new Clay(), c = 0xb07a4a; k.ball(c, 0, 1.15, 0, .36, .38, .68).rod(c, [0, 1.35, .45], [0, 1.95, .72], .17, .13).ball(c, 0, 2.05, .85, .19, .19, .28).bead(0x2b2018, 0, 2.03, 1.12, .06).ball(0xf6ead2, 0, 1.25, -.68, .1, .14, .08); for (const s of [1, -1]) { for (const z of [.42, -.42]) k.rod(c, [s * .19, 1, z], [s * .19, .06, z], .09, .06); k.bead(0x1c1512, s * .16, 2.12, .95, .035).ball(c, s * .26, 2.17, .72, .14, .06, .05).rod(0xe3cfa4, [s * .1, 2.2, .75], [s * .32, 2.75, .62], .04).rod(0xe3cfa4, [s * .22, 2.5, .68], [s * .48, 2.62, .78], .035); for (let i = 0; i < 3; i++) k.bead(0xf6ead2, s * .3, 1.32, -.3 + i * .25, .05) } k.mesh(q); return q };
  for (const [need, m, x, z, r] of [[6, rabbit(0xcfc3b2), 4, -2, 1.6], [12, rabbit(0xa98867), -6, 4, 1.4], [TREES, deer(), 4.5, 7, 1]]) { m.visible = false; F.animals.push({ need, m, x, z, r }) }
  // whatever stands between the camera and the player steps out of the way
  F.clear = (a, b, all) => { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1; for (const t of [...F.trees, { x: -15, z: 3, q: F.gate.g }]) { const x = WOOD.x + t.x - a.x, z = t.z - a.z, u = clamp((x * dx + z * dz) / l); t.q.visible = all || u > .82 || Math.hypot(x - dx * u, z - dz * u) > 1.7 } };
  let n = 0; F.set = v => { n = v; F.trees.forEach((t, i) => t.u = i < n ? 1 : 0) }; F.wake = v => n = v;
  F.tick = (dt, t, free) => {
    F.trees.forEach((q, i) => { if (i < n && q.u < 1) q.u = Math.min(1, q.u + dt / 1.1); const u = q.u, b = u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; q.c.visible = u > 0; q.c.scale.setScalar(Math.max(.001, b)) });
    const q = Math.floor(t * 12) / 12; F.bird.rotation.set(0, Math.sin(q * .9) * .35, Math.sin(q * 2.2) * .06); F.bird.position.y = 1.05 + Math.max(0, Math.sin(q * 3)) * .05;
    F.animals.forEach((a, i) => { a.m.visible = n >= a.need; const w = q * (.35 + i * .05) + i * 2, hop = a.need === TREES ? 0 : Math.abs(Math.sin(q * 5)) * .22; a.m.position.set(a.x + Math.cos(w) * a.r, hop, a.z + Math.sin(w) * a.r); a.m.rotation.y = -w });
    for (const id in F.marks) { const m = F.marks[id]; m.visible = free(id); m.rotation.y = t * 2; m.position.y = 3.85 + Math.sin(t * 2.4) * .12 }
  };
  return F;
}
