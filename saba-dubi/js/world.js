// The lonely moshav: ground, old hut, task spots, and the first house.
import * as THREE from 'three';
import { Clay, clayMat, group, rnd, pick, clamp, lerp, smooth, roundBox } from './clay.js';

export const SKY = 0xe3d3b6, R_WALK = 24, HOUSE_BRICKS = 20;
export const PLOT = { x: 0, z: -6 }, PILE = { x: -5, z: 0 };
export const DOOR = { x: 0, z: -2.3 };
export const SPOTS = {
  add: { x: -11, z: 6, name: 'הבאר', act: 'משימה ליד הבאר' },
  mul: { x: 11, z: 6.5, name: 'הלול', act: 'משימה ליד הלול' },
  div: { x: -12, z: -7, name: 'ערוגת הירק', act: 'משימה ליד ערוגת הירק' }
};
export const solids = [[PLOT.x, PLOT.z, 3.3], [-11, 6, 1.5], [11, 6.5, 1.9], [-12, -7, 2.1], [10.5, -13, 3.9], [15.5, -4, 1], [-4, 17, .9]];

export function buildWorld(S) {
  const W = { spots: {}, hens: [], tick: [] };
  S.background = new THREE.Color(SKY); S.fog = new THREE.Fog(SKY, 38, 88);
  S.add(W.hemi = new THREE.HemisphereLight(0xfff3dc, 0xb08a5c, 1.55));
  const sun = W.sun = new THREE.DirectionalLight(0xffe3b4, 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 }); S.add(sun, sun.target);

  { // ground and dunes
    const g = new THREE.PlaneGeometry(190, 190, 150, 150).rotateX(-Math.PI / 2), p = g.attributes.position, c = [], col = new THREE.Color(), uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), n = Math.sin(x * .7 + z * .3) * Math.cos(z * .8 - x * .2), d = smooth((r - 27) / 22);
      p.setY(i, n * .035 * (1 - d) + d * (3.2 + 3 * Math.sin(x * .09 + 1) * Math.cos(z * .08) + 2.4 * Math.sin(x * .045 - z * .06)) - .02);
      col.set(0xc4a67e).lerp(new THREE.Color(0xd6bc96), clamp(.5 + n * .4 + (rnd() - .5) * .35)); c.push(col.r, col.g, col.b); uv.setXY(i, x * .3, z * .3);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = W.ground = new THREE.Mesh(g, clayMat); m.receiveShadow = true; S.add(m);
    const k = new Clay(); for (let i = 0; i < 70; i++) { const a = rnd() * 6.3, r = 5 + rnd() * 26, s = .07 + rnd() * .2; k.bead(pick([0xb98d5c, 0xa67c50, 0xc79c68]), Math.cos(a) * r, s * .3, Math.sin(a) * r, s * 1.3, s * .7, s, 0, a, 0) }
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.3, r = 9 + rnd() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r; for (let j = 0; j < 4; j++) k.rod(pick([0x9c8748, 0xad9450, 0x8a7a42]), [x, 0, z], [x + (rnd() - .5) * .3, .22 + rnd() * .25, z + (rnd() - .5) * .3], .03, .012) }
    k.mesh(S);
  }
  // bare trees
  const tree = (x, z, s, a0) => {
    const k = new Clay(), c = 0x68452f; k.rod(c, [0, 0, 0], [.08, 1.7, 0], .42, .27);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; k.rod(c, [0, .25, 0], [Math.cos(a) * .85, .02, Math.sin(a) * .85], .17, .06) }
    const br = (p, a, up, l, r, n) => { const e = [p[0] + Math.cos(a) * l * (1 - up), p[1] + l * up + .1, p[2] + Math.sin(a) * l * (1 - up)]; k.rod(c, p, e, r, r * .6); if (n) { br(e, a + .7 + rnd() * .4, up + .1, l * .68, r * .6, n - 1); br(e, a - .6 - rnd() * .4, up - .05, l * .72, r * .6, n - 1) } };
    for (let i = 0; i < 4; i++) br([.08, 1.6, 0], a0 + i * 1.57, .55 + rnd() * .15, 1.35, .2, 2);
    const m = k.mesh(S); m.position.set(x, 0, z); m.scale.setScalar(s);
  };
  tree(15.5, -4, 1.35, .3); tree(-4, 17, 1.1, 1); tree(-24, -18, 1.5, 0); tree(26, 14, 1.3, .8);

  { // the old hut from the picture
    const k = new Clay(), wall = 0xdcbf8a, wood = 0x6f4a34;
    k.box(wall, 0, 1.3, 0, 4.6, 2.7, 3.6, .16); gable(k, wood, 4.5, 1.7, 3.5, 2.6);
    roof(k, 4.6, 1.7, 4.3, 2.65, [0x7a4a36, 0x8a5640, 0x6d4231, 0xa07245]);
    k.box(0x9a8674, -1.5, 4.0, -.5, .7, 1.7, .7, .08).box(0x8b7868, -1.5, 4.85, -.5, .9, .25, .9, .08);
    door(k, 0, 1.82, wood); win(k, -1.5, 1.5, 1.82, wood); win(k, 1.5, 1.5, 1.82, wood);
    for (const [x, y] of [[-2.05, .2], [-1.7, .22], [-1.95, .5], [-2.1, .78]]) k.box(0xa8573e, x, y, 1.82, .36, .22, .12, .04);
    k.cyl(0x7a5138, 3, .5, 1.6, .42, 1).ball(0x7a5138, 3, .5, 1.6, .5, .38, .5).cyl(0x4b4a48, 3, .28, 1.6, .47, .08).cyl(0x4b4a48, 3, .72, 1.6, .47, .08);
    for (let i = 0; i < 6; i++) k.box(0x77523a, 3.9 + i * .55, .6, 1.2, .2, 1.1 + rnd() * .2, .12, .05, 0, 0, (rnd() - .5) * .12); k.box(0x6b4832, 5.3, .8, 1.12, 3.2, .14, .08, .04, 0, 0, .03);
    const m = k.mesh(S); m.position.set(10.5, 0, -13); m.rotation.y = -.45;
  }
  { // well
    const g = group(S, SPOTS.add.x, 0, SPOTS.add.z), k = new Clay();
    for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) { const a = (i + j * .5) / 11 * Math.PI * 2; k.box(pick([0xa9987f, 0x9c8a72, 0xb6a68c]), Math.cos(a) * 1.05, .2 + j * .34, Math.sin(a) * 1.05, .34, .33, .58, .11, 0, -a, 0) }
    k.cyl(0x4d9db0, 0, .7, 0, .95, .06);
    for (const s of [1, -1]) k.rod(0x77503a, [s * 1.15, 0, 0], [s * 1.15, 2.5, 0], .1); k.rod(0x8a5f43, [-1.3, 2.0, 0], [1.3, 2.0, 0], .09);
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) k.box(pick([0x8a5640, 0x7a4a36, 0x965f45]), -1.4 + i * .56, 2.75, s * .42, .53, .1, 1.05, .04, s * .6, 0, 0);
    k.rod(0xcbb083, [.1, 2, 0], [.1, 1.45, 0], .03); bucket(k, .1, 1.2, 0); bucket(k, 1.5, .28, .9); bucket(k, 1.05, .28, 1.5); k.mesh(g); W.spots.add = g;
  }
  { // hen house
    const g = group(S, SPOTS.mul.x, 0, SPOTS.mul.z), k = new Clay(); g.rotation.y = -1.0;
    for (const x of [-1, 1]) for (const z of [-.6, .6]) k.rod(0x77503a, [x, 0, z], [x, .7, z], .1);
    k.box(0xc98b4e, 0, 1.25, 0, 2.6, 1.3, 1.7, .12); roof(k, 2.5, .8, 2.1, 1.85, [0xb5452f, 0xc2553a, 0xa63d2a]); gable(k, 0xc98b4e, 2.45, .8, 1.65, 1.85);
    k.ball(0x3b2618, .5, 1.25, .84, .36, .42, .06); for (let i = 0; i < 5; i++) k.box(0x8a5f43, .5, .12 + i * .16, 1.75 - i * .19, .6, .07, .2, .03);
    k.box(0x8a5f43, -.65, 1.1, .95, .95, .32, .35, .08); for (let i = 0; i < 4; i++) k.ball(0xf6ead2, -.95 + i * .2, 1.3, .97, .09, .12, .09); k.mesh(g);
    for (let i = 0; i < 3; i++) { const h = group(S), c = new Clay(), w = [0xf4ead6, 0xb9683c, 0xe0c08a][i]; c.ball(w, 0, .32, 0, .2, .2, .28).ball(w, 0, .45, -.25, .1, .17, .1, -.5).ball(w, 0, .52, .2, .11, .15, .11).ball(w, .17, .34, 0, .05, .12, .19).ball(w, -.17, .34, 0, .05, .12, .19); for (const s of [1, -1]) c.rod(0xdc9a32, [s * .08, .02, 0], [s * .08, .18, 0], .022).bead(0x1c1512, s * .09, .57, .26, .02); c.ball(0xdc9a32, 0, .53, .33, .035, .035, .08); for (let j = 0; j < 3; j++) c.bead(0xc0392b, 0, .67, .14 + j * .06, .04); c.mesh(h); h.userData = { a: i * 2, x: SPOTS.mul.x - 2.3 + i * .7, z: SPOTS.mul.z + 1.6 + (i % 2) * .9 }; W.hens.push(h) }
    W.spots.mul = g;
  }
  { // vegetable bed and crates
    const g = group(S, SPOTS.div.x, 0, SPOTS.div.z), k = new Clay(); g.rotation.y = .4;
    for (let j = 0; j < 3; j++) { k.ball(0x7d5638, -.3, .02, -1.1 + j * .85, 1.6, .24, .4); for (let i = 0; i < 5; i++) { const x = -1.6 + i * .65, z = -1.1 + j * .85; if (j === 1) { for (let a = 0; a < 6; a++) k.ball(pick([0x6fa04a, 0x80b058]), x + Math.cos(a) * .12, .34, z + Math.sin(a) * .12, .15, .12, .15); k.ball(0xa9cc77, x, .4, z, .13) } else { k.ball(0xe07b2e, x, .24, z, .08, .1, .08); for (let a = 0; a < 4; a++) k.rod(0x5d9440, [x, .3, z], [x + Math.cos(a * 1.6) * .14, .6, z + Math.sin(a * 1.6) * .14], .03, .012) } } }
    crate(k, 1.9, 0, .7, .3); crate(k, 1.8, 0, -.5, -.1); crate(k, 1.85, .55, .1, .15); k.mesh(g); W.spots.div = g;
  }
  // floating coins mark where a task is waiting
  W.marks = {}; for (const [t, p] of Object.entries(SPOTS)) { const m = coin(S); m.position.set(p.x, 3.7, p.z); W.marks[t] = m }
  { const g = W.pile = group(S, PILE.x, 0, PILE.z), k = new Clay(); for (const [x, y, z, r] of [[-.4, .2, 0, .2], [.45, .2, .1, -.3], [0, .58, .05, .1]]) k.box(pick(RED), x, y, z, .75, .38, .42, .09, 0, r, 0); k.mesh(g) }
  { const k = new Clay(), hw = 3, hd = 2.5; for (const [x, z] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) k.rod(0x8a5f43, [x, 0, z], [x, .6, z], .08); for (const [a, b] of [[[-hw, -hd], [hw, -hd]], [[hw, -hd], [hw, hd]], [[-hw, hd], [-hw, -hd]], [[-hw, hd], [-.9, hd]], [[.9, hd], [hw, hd]]]) k.rod(0xe5d3a4, [a[0], .5, a[1]], [b[0], .5, b[1]], .025); W.pegs = k.mesh(S); W.pegs.position.set(PLOT.x, 0, PLOT.z) }
  W.house = house(S);
  { // tumbleweeds
    const w = []; for (let i = 0; i < 3; i++) { const k = new Clay(); for (let j = 0; j < 9; j++) k.add(new THREE.TorusGeometry(.34 + rnd() * .08, .022, 5, 16), 0xa78549, 0, 0, 0, 1, 1, 1, j, j * 1.7, 0); w.push(k.mesh(S)) }
    W.tick.push(t => w.forEach((m, i) => { m.position.set((t * (1.5 + i * .4) + i * 19) % 60 - 30, .42 + Math.abs(Math.sin(t * 2.2 + i)) * .28, [11.5, -10.5, 3][i] + Math.sin(t * .3 + i) * 1.2); m.rotation.z = -t * 3 }));
  }
  W.tick.push(t => { for (const h of W.hens) { const u = h.userData, a = u.a + t * .25, p = Math.sin(t * 1.3 + u.a * 3); h.position.set(u.x + Math.cos(a) * .5, Math.max(0, Math.sin(t * 7 + u.a)) * .03, u.z + Math.sin(a) * .5); h.rotation.set(p > .55 ? (.5 * Math.abs(Math.sin(t * 9))) : 0, -a, 0) } });
  return W;
}

const RED = [0xa9523e, 0xb35f49, 0x9c4836, 0xb96a54];
const bucket = (k, x, y, z) => k.cyl(0x8a5f43, x, y, z, .25, .42).cyl(0x4b4a48, x, y + .1, z, .265, .05).cyl(0x4d9db0, x, y + .2, z, .21, .04);
function crate(k, x, y, z, r) { for (const s of [1, -1]) for (let i = 0; i < 2; i++) { k.box(0xb98549, x + Math.sin(r) * s * .4, y + .16 + i * .24, z + Math.cos(r) * s * .4, .95, .19, .07, .03, 0, r, 0); k.box(0xa87741, x + Math.cos(r) * s * .45, y + .16 + i * .24, z - Math.sin(r) * s * .45, .07, .19, .8, .03, 0, r, 0) } k.box(0x9a6c3b, x, y + .06, z, .85, .07, .75, .03, 0, r, 0); for (let i = 0; i < 5; i++) k.ball(pick([0xd84f36, 0xe07b2e, 0x80b058]), x + (rnd() - .5) * .5, y + .4, z + (rnd() - .5) * .4, .14) }
function gableGeo(w, h, d) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); return new THREE.ExtrudeGeometry(s, { depth: d - .12, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 3 }).translate(0, 0, -d / 2 + .06) }
const gable = (k, c, w, h, d, y) => k.add(gableGeo(w, h, d), c, 0, y, 0);
function roof(k, w, h, d, y, cs) {
  const hw = w / 2 + .3, a = Math.atan2(h, w / 2), len = hw / Math.cos(a), rows = Math.max(3, Math.round(len / .55)), cols = Math.max(4, Math.round(d / .62));
  for (const s of [1, -1]) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const u = (i + .5) / rows, x = s * u * hw; k.box(pick(cs), x, y + h - Math.tan(a) * Math.abs(x) + .14 + rnd() * .03, -d / 2 + (j + .5) * d / cols, len / rows * 1.22, .11, d / cols * .97, .045, 0, 0, -s * (a - .07)) }
  k.rod(cs[0], [0, y + h + .2, -d / 2], [0, y + h + .2, d / 2], .11);
}
function door(k, x, z, c, h = 2) { k.box(0x5c3c2a, x, h / 2, z, 1.25, h + .15, .16, .05); for (let i = 0; i < 3; i++) k.box(c, x - .34 + i * .34, h / 2 - .02, z + .07, .32, h - .12, .12, .04); for (const y of [.45, h - .45]) k.box(0x5c3c2a, x, y, z + .15, .95, .15, .06, .03); k.bead(0x2f2a28, x + .36, h / 2, z + .18, .06) }
function win(k, x, y, z, c) { k.box(c, x, y, z, .95, 1, .14, .05).box(0x8fc7d4, x, y, z + .05, .7, .75, .08, .03).box(c, x, y, z + .1, .08, .8, .06, .02).box(c, x, y, z + .1, .75, .08, .06, .02).box(c, x, y - .52, z + .07, 1.1, .12, .24, .04) }

const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .25, emissive: 0x8a5a08, emissiveIntensity: .35, bumpMap: clayMat.bumpMap, bumpScale: 1.5 });
export function coin(p, r = .5) { const k = new Clay(); k.cyl(0xe0a92b, 0, 0, 0, r, r * .26, Math.PI / 2).add(new THREE.TorusGeometry(r, r * .15, 10, 28), 0xeab93c, 0, 0, 0).ball(0xf3cb5c, 0, 0, 0, r * .42, r * .42, r * .22); return k.mesh(p, gold) }

// The first house: 20 bricks (6 around x 3 rows, then the two gables). Roof, door and windows arrive as the finish.
function house(S) {
  const g = group(S, PLOT.x, 0, PLOT.z), W = 4.6, D = 3.6, T = .55, H = .92, list = [], put = (x, y, z, w, h, d) => { const m = new Clay().box(RED[list.length % 4], 0, 0, 0, w - .05, h - .05, d - .05, .13).mesh(g); m.position.set(x, y, z); list.push(m) };
  for (let c = 0; c < 3; c++) { const y = H * (c + .5), o = c % 2 ? .4 : -.4, fw = (W - 1.3) / 2;
    put(-W / 4 + o / 2, y, -D / 2 + T / 2, W / 2 + o, H, T); put(W / 4 + o / 2, y, -D / 2 + T / 2, W / 2 - o, H, T);
    put(-W / 2 + T / 2, y, 0, T, H, D - 2 * T); put(W / 2 - T / 2, y, 0, T, H, D - 2 * T);
    put(-W / 2 + fw / 2, y, D / 2 - T / 2, fw, H, T); put(W / 2 - fw / 2, y, D / 2 - T / 2, fw, H, T) }
  for (const s of [-1, 1]) { const k = new Clay(); gable(k, RED[s + 1], W - .1, 1.75, T, 0); const m = k.mesh(g); m.position.set(0, H * 3, s * (D / 2 - T / 2)); list.push(m) }
  const home = list.map(m => m.position.clone());
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: .45, depthWrite: false }), ghost = new THREE.Mesh(list[0].geometry, ghostMat); ghost.visible = false; g.add(ghost);
  const parts = [], part = f => { const q = group(g), k = new Clay(); f(k); k.mesh(q); parts.push(q) };
  part(k => k.box(0x9a6c46, 0, 2.5, D / 2 - T / 2, 1.5, .5, T, .1)); part(k => door(k, 0, D / 2 - .1, 0x1d7c78, 2.2)); part(k => { win(k, -1.48, 1.55, D / 2, 0xf1e4c4); win(k, 1.48, 1.55, D / 2, 0xf1e4c4) });
  part(k => roof(k, W, 1.75, D + .8, H * 3 + .02, [0x2f6f8c, 0x38809f, 0x296079])); part(k => k.box(0xb6a68c, 1.35, 4.2, -.7, .6, 1.4, .6, .08).box(0x9c8a72, 1.35, 4.9, -.7, .78, .2, .78, .07));
  part(k => { // the first patch of green
    { const s = new THREE.Shape(); for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, r = 5.2 + Math.sin(a * 3) * .22 + Math.sin(a * 7 + 1) * .12; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } k.add(new THREE.ExtrudeGeometry(s, { depth: .02, bevelSize: .06, bevelThickness: .04, bevelSegments: 3 }), 0x8cad62, 0, 0, .8, 1, 1, 1, -Math.PI / 2) } for (let i = 0; i < 5; i++) k.ball(0xc9b18a, Math.sin(i) * .12, .06, D / 2 + .55 + i * .75, .5, .06, .3);
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, r = 3.3 + rnd() * 1.8, x = Math.cos(a) * r, z = .8 + Math.sin(a) * r; if (Math.abs(x) < 2.6 && Math.abs(z) < 2.1 || Math.abs(x) < .8 && z > 0) continue; if (i % 2) { k.rod(0x4f8a3a, [x, 0, z], [x, .3, z], .025); const c = pick([0xf0c33c, 0xe0604c, 0xffffff, 0x9c6cc4]); for (let j = 0; j < 5; j++) k.bead(c, x + Math.cos(j * 1.26) * .07, .34, z + Math.sin(j * 1.26) * .07, .055, .035, .055); k.bead(0xe8b030, x, .36, z, .04) } else for (let j = 0; j < 4; j++) k.rod(0x6b9c45, [x, 0, z], [x + (rnd() - .5) * .22, .25, z + (rnd() - .5) * .22], .03, .012) }
    for (const s of [1, -1]) k.ball(0x5f9444, s * 1.5, .3, D / 2 + .35, .55, .32, .3).ball(0x74a852, s * 1.65, .42, D / 2 + .4, .3, .24, .25);
  });
  const drop = list.map(() => 1), pop = parts.map(() => 1); let n = 0, done = false;
  const api = {
    g, get count() { return n }, set(k, fin) { n = k; done = fin; drop.fill(1); pop.fill(1); api.draw() },
    place() { drop[n++] = 0 }, finish() { done = true; pop.fill(0) }, showGhost: false,
    tick(dt, t) { list.forEach((_, i) => { if (drop[i] < 1) drop[i] = Math.min(1, drop[i] + dt / .55) }); if (done) pop.forEach((v, i) => { if (v < 1 && (i === 0 || pop[i - 1] >= .55)) pop[i] = Math.min(1, v + dt / .7) }); api.draw(t) },
    draw(t = 0) {
      list.forEach((m, i) => { m.visible = i < n; const u = drop[i], f = clamp(u / .6), s = u < .6 ? 0 : Math.sin((u - .6) / .4 * Math.PI) * .16; m.position.y = home[i].y + (1 - f * f) * 4; m.scale.set(1 + s * .5, 1 - s, 1 + s * .5) });
      parts.forEach((p, i) => { p.visible = done && pop[i] > 0; const u = pop[i], b = u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; p.scale.setScalar(Math.max(.001, b)) });
      ghost.visible = api.showGhost && n < list.length; if (ghost.visible) { ghost.geometry = list[n].geometry; ghost.position.copy(home[n]); ghostMat.opacity = .38 + Math.sin(t * 4) * .16 }
    }
  };
  api.draw(); return api;
}
