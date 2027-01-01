// Surprises: the moshav fills up as tasks are solved, a new thing every task or two. Most can be played with.
import * as THREE from 'three';
import { Clay, clayMat, group, rnd, pick, clamp, smooth } from './clay.js';

// at: how many solved tasks open it. cam: camera and look-at point for the reveal. r: solid radius. use: how close to play with it
export const GIFTS = [
  { id: 'kid', at: 1, name: 'גדי קטן! הוא ילך איתך לכל מקום' },
  { id: 'flowers', at: 2, name: 'המושב פורח!', cam: [0, 7, 21, 0, 1, 0] },
  { id: 'ball', at: 4, name: 'כדור ושער! תנסה להבקיע', x: 3, z: 17.5, cam: [0, 3.2, 8, 3, .8, 16] },
  { id: 'tramp', at: 6, name: 'טרמפולינה! בוא לקפוץ', x: 9, z: 13, r: 1.5, use: 3.2, act: 'לקפוץ בטרמפולינה' },
  { id: 'orange', at: 8, name: 'עץ תפוזים! אפשר לנער אותו', x: -7.5, z: 12.5, r: .6, use: 2.8, act: 'לנער את העץ' },
  { id: 'sheep', at: 10, name: 'כבשים באו לגור במושב', x: 16.5, z: 12.5, use: 3.6, act: 'ללטף את הכבשים' },
  { id: 'pond', at: 13, name: 'בריכה עם ברווזים!', x: -17.5, z: 11, r: 2.9, use: 4.6, act: 'לקרוא לברווזים' },
  { id: 'doves', at: 15, name: 'יונים לבנות מעל המושב', cam: [0, 2.6, 21, 0, 6, -3] },
  { id: 'lights', at: 17, name: 'שרשרת אורות ליד הבית!', cam: [0, 3.4, 14, 0, 2.8, 0] },
  { id: 'rainbow', at: 19, name: 'קשת בענן!', cam: [0, 3, 20, 0, 11, -30] },
  { id: 'balloon', at: 21, name: 'כדור פורח! אפשר לטוס בו', x: -9.5, z: -16, r: 1.1, use: 3.2, act: 'לטוס בכדור הפורח', far: 13, up: 3.4 }
];
export const due = n => GIFTS.filter(g => g.at <= n).length;

const goat = p => {
  const g = group(p), k = new Clay(), c = 0xf3ead8, b = 0xb98556;
  k.ball(c, 0, .52, 0, .25, .24, .38).ball(b, 0, .62, -.12, .2, .17, .2).rod(c, [0, .62, .25], [0, .86, .38], .12, .1).ball(c, 0, .95, .47, .15, .15, .21).ball(0xf7d9c8, 0, .9, .64, .08, .07, .06).rod(c, [0, .6, -.36], [0, .78, -.46], .05, .03);
  for (const s of [1, -1]) { for (const z of [.22, -.22]) k.rod(c, [s * .14, .42, z], [s * .14, .05, z], .06, .05).bead(0x5a4334, s * .14, .04, z + .01, .06, .045, .07); k.ball(b, s * .2, .96, .4, .12, .045, .07, 0, 0, -s * .5).bead(0x1c1512, s * .115, 1, .58, .03).rod(0xd9c39a, [s * .06, 1.06, .42], [s * .09, 1.22, .34], .035, .015) }
  k.rod(c, [0, .82, .62], [0, .72, .6], .03, .015).mesh(g); return g;
};
const ewe = p => {
  const g = group(p), k = new Clay(), w = 0xf6efe0; for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 1 - i / 21 * 2, r = Math.sqrt(1 - y * y); k.ball(w, Math.cos(a) * r * .36, .72 + y * .28, Math.sin(a) * r * .5, .21) }
  k.ball(w, 0, .72, 0, .42, .36, .55).ball(0x6b5747, 0, .92, .66, .17, .18, .24).ball(w, 0, 1.08, .56, .19, .12, .17); for (const s of [1, -1]) { for (const z of [.28, -.28]) k.rod(0x6b5747, [s * .2, .45, z], [s * .2, .05, z], .065); k.bead(0xffffff, s * .12, .97, .82, .045).bead(0x1c1512, s * .13, .97, .855, .025).ball(0x6b5747, s * .24, .96, .58, .12, .045, .07) } k.mesh(g); return g;
};
const duck = p => { const g = group(p), k = new Clay(), c = pick([0xf5d35c, 0xffffff]); k.ball(c, 0, .2, 0, .24, .18, .34).ball(c, 0, .48, .22, .16).ball(0xe08a2e, 0, .45, .4, .08, .035, .1).ball(c, 0, .3, -.34, .09, .09, .12, .6); for (const s of [1, -1]) k.ball(c, s * .2, .25, -.04, .06, .12, .22).bead(0x1c1512, s * .1, .53, .34, .025); k.mesh(g); return g };

export function buildGifts(S, solids, avoid) {
  const G = { g: {}, n: 0, solids: [], lift: 0 }, u = GIFTS.map(() => 0), at = id => GIFTS.find(q => q.id === id), idx = id => GIFTS.findIndex(q => q.id === id);
  for (const q of GIFTS) { const g = G.g[q.id] = group(S, q.x || 0, 0, q.z || 0); g.visible = false; if (q.r) { const s = [q.x, q.z, q.r, q.id]; solids.push(s) } }
  const posts = [[1.3, 17.5], [4.7, 17.5], [-6, -1.5], [-5.2, 4], [6.6, 4.4], [6.4, -1.5]]; posts.forEach(([x, z], i) => solids.push([x, z, .12, i < 2 ? 'ball' : 'lights']));
  const kid = goat(G.g.kid); kid.position.y = 0;
  { // one flower of each colour, many copies; low cost
    const taken = [...avoid, ...GIFTS.filter(q => q.x).map(q => [q.x, q.z, (q.r || 1.5) + .5])], spots = [];
    for (let i = 0; spots.length < 150 && i < 900; i++) { const a = rnd() * 6.28, r = 6 + rnd() * 18, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!taken.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + .5)) spots.push([x, z]) }
    const o = new THREE.Object3D(), many = (k, list, s0) => { const m = k.mesh(null), im = new THREE.InstancedMesh(m.geometry, clayMat, list.length); list.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = i; o.scale.setScalar(s0 + (i % 5) * .12); o.updateMatrix(); im.setMatrixAt(i, o.matrix) }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.g.flowers.add(im) };
    const tiny = new THREE.SphereGeometry(1, 7, 5), stem = new THREE.CylinderGeometry(.025, .03, .36, 5), pad = new THREE.SphereGeometry(1, 14, 4);
    [0xe0604c, 0xf0c33c, 0xffffff, 0x9c6cc4, 0xe88ab0].forEach((c, j) => { const k = new Clay(); k.add(stem, 0x4f8a3a, 0, .18, 0); k.add(tiny, 0x5f9a45, .1, .12, 0, .1, .03, .05, 0, 0, .5); for (let i = 0; i < 5; i++) k.add(tiny, c, Math.cos(i * 1.257) * .1, .4, Math.sin(i * 1.257) * .1, .08, .045, .08); k.add(tiny, j === 1 ? 0xb8743a : 0xe8b030, 0, .43, 0, .055, .055, .055); many(k, spots.filter((_, i) => i % 5 === j), .9) });
    const k = new Clay(); for (let i = 0; i < 5; i++) k.add(pad, [0x8cad62, 0x9aba6c][i % 2], Math.cos(i * 1.26) * .55, 0, Math.sin(i * 1.26) * .55, .65, .035, .6); many(k, spots.filter((_, i) => i % 4 === 0), .8);
  }
  const ball = new THREE.Group(); { const k = new Clay(); k.ball(0xffffff, 0, 0, 0, .36); for (let i = 0; i < 10; i++) { const y = 1 - i / 9 * 2, r = Math.sqrt(1 - y * y); k.ball([0xe0604c, 0x1d7c78][i % 2], Math.cos(i * 2.4) * r * .29, y * .29, Math.sin(i * 2.4) * r * .29, .1) } k.mesh(ball); G.g.ball.add(ball);
    const q = new Clay(); for (const s of [1, -1]) q.rod(0xf1e4c4, [s * 1.7, 0, 0], [s * 1.7, 2.1, 0], .1).rod(0xf1e4c4, [s * 1.7, 2.1, 0], [s * 1.7, 0, 1.3], .06); q.rod(0xf1e4c4, [-1.7, 2.1, 0], [1.7, 2.1, 0], .1).rod(0xf1e4c4, [-1.7, .06, 1.3], [1.7, .06, 1.3], .06); for (let i = -5; i <= 5; i++) q.rod(0xd8d2c4, [i * .31, 2.08, .02], [i * .31, .06, 1.3], .018); for (let i = 1; i < 7; i++) q.rod(0xd8d2c4, [-1.7, 2.1 - i * .3, i * .19], [1.7, 2.1 - i * .3, i * .19], .018); q.mesh(G.g.ball) }
  const B = { x: 3, z: 12, vx: 0, vz: 0, y: .36, vy: 0 };
  let mat; { const k = new Clay(), q = new Clay(); k.add(new THREE.TorusGeometry(1.45, .13, 10, 32).rotateX(Math.PI / 2), 0xc2503a, 0, .7, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.rod(0x4b4a48, [Math.cos(a) * 1.45, .7, Math.sin(a) * 1.45], [Math.cos(a) * 1.5, .03, Math.sin(a) * 1.5], .07) } k.mesh(G.g.tramp); q.cyl(0x2f6f8c, 0, 0, 0, 1.36, .06).cyl(0xf0c33c, 0, .012, 0, .5, .06); mat = q.mesh(G.g.tramp); mat.position.y = .7 }
  const fruit = []; let crown; { const k = new Clay(), q = new Clay(); k.rod(0x7b5a3e, [0, 0, 0], [.05, 1.9, 0], .28, .2).mesh(G.g.orange); crown = group(G.g.orange, 0, 1.8, 0); for (const [x, y, z, r] of [[0, 1, 0, 1.15], [.85, .6, .2, .8], [-.8, .65, -.1, .85], [.1, .5, .85, .8], [0, .55, -.8, .8], [.1, 1.7, 0, .75]]) q.ball(pick([0x5f9a45, 0x6ba850, 0x558c3d]), x, y, z, r, r * .85, r); q.mesh(crown);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, m = new Clay().ball(0xee8a24, 0, 0, 0, .17).bead(0x4f8a3a, 0, .17, 0, .05).mesh(crown); m.userData = { x: Math.cos(a) * 1.35, y: .35 + (i % 4) * .32, z: Math.sin(a) * 1.35, at: -9 }; fruit.push(m) } }
  const flock = [0, 1, 2].map(i => { const m = ewe(G.g.sheep); m.scale.setScalar([1, .85, .65][i]); return m });
  const ducks = []; { const k = new Clay(); k.add(new THREE.CylinderGeometry(2.6, 2.6, .08, 40), 0x4d9db0, 0, .06, 0); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; k.ball(pick([0xa9987f, 0x9c8a72, 0xb6a68c]), Math.cos(a) * 2.72, .1, Math.sin(a) * 2.72, .36, .2, .28, 0, -a, 0) } for (let i = 0; i < 5; i++) { const a = i * .5 + 3.4; k.rod(0x5f8f4a, [Math.cos(a) * 2.35, 0, Math.sin(a) * 2.35], [Math.cos(a) * 2.35, 1.1 + (i % 2) * .3, Math.sin(a) * 2.35], .04).ball(0x7a5138, Math.cos(a) * 2.35, 1.2 + (i % 2) * .3, Math.sin(a) * 2.35, .08, .2, .08) } for (const [x, z] of [[1, -1], [-.3, 1.5]]) k.ball(0x6fa35a, x, .11, z, .38, .03, .34).ball(0xe88ab0, x, .18, z, .12, .09, .12); k.mesh(G.g.pond); for (let i = 0; i < 3; i++) { const d = duck(G.g.pond); d.scale.setScalar(i ? .75 : 1); ducks.push(d) } }
  const doves = [...Array(6)].map(() => { const g = group(G.g.doves), k = new Clay(); k.ball(0xffffff, 0, 0, 0, .17, .15, .34).ball(0xffffff, 0, .1, .32, .12).bead(0xe08a2e, 0, .08, .46, .03, .03, .06).ball(0xffffff, 0, .02, -.42, .14, .03, .2).mesh(g); const w = [1, -1].map(s => { const q = group(g, s * .1, .05, 0); new Clay().ball(0xf4f1ea, s * .36, 0, -.03, .38, .035, .18).mesh(q); return q }); return { g, w } });
  const bulbs = []; { const k = new Clay(), P = posts.slice(2), cs = [0xff6a50, 0xffd24a, 0x58d08a, 0x5ab4ff, 0xd08aff]; for (const [x, z] of P) k.rod(0x6b4832, [x, 0, z], [x, 4.3, z], .1).ball(0xe0a92b, x, 4.4, z, .16); for (let i = 0; i < 3; i++) { const [a, b] = [P[i], P[i + 1]], L = u => [a[0] + (b[0] - a[0]) * u, 4.25 - Math.sin(u * Math.PI) * .6, a[1] + (b[1] - a[1]) * u], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .9); for (let j = 0; j < n; j++) { k.rod(0x3a3532, L(j / n), L((j + 1) / n), .018); const p = L((j + .5) / n), m = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), new THREE.MeshBasicMaterial()); m.position.set(p[0], p[1] - .14, p[2]); m.userData.c = new THREE.Color(cs[bulbs.length % 5]); bulbs.push(m); G.g.lights.add(m) } } k.mesh(G.g.lights) }
  [0xe0604c, 0xee9a3c, 0xf3d24e, 0x7dbb5c, 0x4f9fc4, 0x8a68b8].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(30 - i * 1.15, .58, 8, 70, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .62, fog: false, depthWrite: false })); m.position.set(0, -4, -52); G.g.rainbow.add(m) });
  { const k = new Clay(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.ball([0xc2503a, 0xf0c33c, 0x1d7c78, 0xf1e4c4][i % 4], Math.cos(a) * .95, 5.2, Math.sin(a) * .95, .95, 2, .95) } k.ball(0xc2503a, 0, 7.05, 0, .7, .3, .7).cyl(0x8a5f43, 0, 3.1, 0, .62, .25); for (const x of [1, -1]) for (const z of [1, -1]) k.rod(0xcbb083, [x * .68, 1, z * .68], [x * .5, 3.1, z * .5], .03); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.box([0xb98549, 0xa87741][j % 2], Math.sin(a) * .75, .2 + j * .24, Math.cos(a) * .75, 1.6, .23, .14, .06, 0, a, 0) } k.box(0x9a6c3b, 0, .1, 0, 1.45, .12, 1.45, .04).mesh(G.g.balloon) }

  const petAt = {}, pal = { x: 1, z: 8, dir: 0, go: 0 };
  let shake = -9, now = 0; G.pal = pal; G.ball = B; G.touch = id => petAt[id] = now; G.has = id => G.n > idx(id);
  G.set = n => { G.n = n; u.forEach((_, i) => u[i] = i < n ? 1 : 0) }; G.open = n => G.n = n;
  G.shake = () => { shake = now; const f = fruit.filter(m => now - m.userData.at > 6); f.slice(0, 3).forEach((m, i) => m.userData.at = now + .25 + i * .18); return f.length };
  G.near = (x, z) => { pal.x = x; pal.z = z };
  // me: the player, wood/inside: where the player is. Returns 'kick' or 'goal' when the ball does something
  G.tick = (dt, t, me, wood, inside) => {
    now = t; let out = ''; const q = Math.floor(t * 12) / 12;
    GIFTS.forEach((f, i) => { if (i < G.n && u[i] < 1) u[i] = Math.min(1, u[i] + dt / .9); const v = u[i], g = G.g[f.id], b = v >= 1 ? 1 : 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2; g.visible = v > 0 && (f.id === 'kid' ? !inside : !wood && !inside); if (g.userData.v !== v) { g.userData.v = v; if (f.id === 'rainbow') g.children.forEach(m => m.material.opacity = .62 * v); else if (f.id === 'flowers') g.scale.set(1, Math.max(.001, b), 1); else if (f.id !== 'kid') g.scale.setScalar(Math.max(.001, b)) } });
    if (G.g.kid.visible) { const dx = me.x - pal.x, dz = me.z - pal.z, d = Math.hypot(dx, dz); if (d > 9) { pal.x = me.x - Math.sin(me.dir) * 2; pal.z = me.z - Math.cos(me.dir) * 2 } const want = d > (pal.go ? 1.5 : 2.3); pal.go = want ? 1 : 0; if (want) { const s = Math.min(d - 1.4, dt * (d > 3 ? 6.4 : 4.6)); pal.x += dx / d * s; pal.z += dz / d * s } let a = (Math.atan2(dx, dz) - pal.dir) % 6.283; if (a > Math.PI) a -= 6.283; if (a < -Math.PI) a += 6.283; pal.dir += a * clamp(dt * 8); const p = clamp((t - (petAt.kid ?? -9)) / 1.2); kid.position.set(pal.x, want ? Math.abs(Math.sin(q * 9)) * .2 : Math.abs(Math.sin(p * 9.42)) * .7 * (p < 1), pal.z); kid.rotation.set(want ? Math.sin(q * 9) * .14 : 0, pal.dir + (p < 1 ? p * 6.283 : 0), 0) }
    if (wood || inside) return out;
    if (G.has('ball')) {
      const dx = B.x - me.x, dz = B.z - me.z, d = Math.hypot(dx, dz) || .01; if (d < .85 && me.speed > .3 && !me.up) { const a = .6, kx = dx / d * (1 - a) + Math.sin(me.dir) * a, kz = dz / d * (1 - a) + Math.cos(me.dir) * a; B.vx = kx * 11; B.vz = kz * 11; B.vy = 2.6; B.x = me.x + dx / d * .86; B.z = me.z + dz / d * .86; out = 'kick' }
      B.x += B.vx * dt; B.z += B.vz * dt; B.y += B.vy * dt; B.vy -= 12 * dt; if (B.y < .36) { B.y = .36; B.vy = B.vy < -1.2 ? -B.vy * .5 : 0 } const f = Math.exp(-dt * .9); B.vx *= f; B.vz *= f;
      if (B.z > 17.7 && B.z < 19 && Math.abs(B.x - 3) < 1.6) { out = 'goal'; Object.assign(B, { x: 3, z: 12, vx: 0, vz: 0, y: 3, vy: 0 }) }
      for (const s of solids) if (s[2] && (!s[3] || G.has(s[3]))) { const x = B.x - s[0], z = B.z - s[1], l = Math.hypot(x, z) || .01, r = s[2] + .36; if (l < r) { B.x = s[0] + x / l * r; B.z = s[1] + z / l * r; const k = B.vx * x / l + B.vz * z / l; if (k < 0) { B.vx -= 1.7 * k * x / l; B.vz -= 1.7 * k * z / l } } }
      const r = Math.hypot(B.x, B.z); if (r > 23) { B.x *= 23 / r; B.z *= 23 / r; B.vx = -B.x * .2; B.vz = -B.z * .2 } ball.position.set(B.x - 3, B.y, B.z - 17.5); ball.rotation.x += B.vz * dt * 2.4; ball.rotation.z -= B.vx * dt * 2.4;
    }
    mat.position.y = .7 - (me.up !== undefined ? clamp(1 - me.up / .5) * .28 : 0);
    const sh = clamp((t - shake) / .9); crown.rotation.z = sh < 1 ? Math.sin(sh * 28) * .09 * (1 - sh) : 0;
    for (const m of fruit) { const d = m.userData, a = t - d.at; if (a < 0 || a > 6) { m.position.set(d.x, d.y, d.z); m.scale.setScalar(a > 6 ? Math.min(1, (a - 6) * 2) : 1) } else { const l = clamp(a / .55), o = smooth(clamp(a / 1.2)) * .5; m.position.set(d.x * (1 + o), Math.max(-1.63, d.y - (d.y + 1.63) * l * l), d.z * (1 + o)); m.scale.setScalar(clamp((6 - a) * 2, .001)) } }
    const p = clamp((t - (petAt.sheep ?? -9)) / 1.4); flock.forEach((m, i) => { const a = q * .16 + i * 2.1; m.position.set(Math.cos(a) * 1.9, Math.abs(Math.sin(p * 9.42 + i)) * .5 * (p < 1), Math.sin(a) * 1.5); m.rotation.set(Math.sin(q * 1.1 + i * 2) > .5 && p >= 1 ? .22 : 0, -a, 0) });
    const w = clamp((t - (petAt.pond ?? -9)) / 2.4), call = w < 1 ? Math.sin(w * Math.PI) : 0; ducks.forEach((m, i) => { const a = q * .35 + i * .75, r = 1.5; m.position.set(Math.cos(a) * r, .06 + Math.abs(Math.sin(q * 9 + i)) * .35 * call, Math.sin(a) * r); m.rotation.y = -a + call * Math.sin(q * 6) * .5 });
    doves.forEach(({ g, w }, i) => { const a = t * .32 + i * .28, r = 9 + (i % 3) * 1.1; g.position.set(Math.cos(a) * r, 6.6 + (i % 2) * .7 + Math.sin(t + i) * .4, -3 + Math.sin(a) * r); g.rotation.y = -a; const f = Math.sin(q * 11 + i) * .7; w[0].rotation.z = f; w[1].rotation.z = -f });
    bulbs.forEach((m, i) => m.material.color.copy(m.userData.c).multiplyScalar(.75 + .5 * (Math.sin(q * 3 + i * 1.3) > 0)));
    return out;
  };
  return G;
}
