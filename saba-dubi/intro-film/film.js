import * as THREE from './node_modules/three/build/three.module.js';
const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1280), H = Math.round(W * 9 / 16);
const out = document.getElementById('out'); out.width = W; out.height = H;
const ctx = out.getContext('2d');
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
const S = new THREE.Scene(); S.fog = new THREE.Fog(0xffffff, 30, 90); S.background = new THREE.Color();
const cam = new THREE.PerspectiveCamera(42, 16 / 9, .1, 300);
const hemi = new THREE.HemisphereLight(0xffffff, 0x88775a, 1.5); S.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 2.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 100 });
S.add(sun, sun.target);
const glow = new THREE.PointLight(0xffc850, 0, 22, 1.4); S.add(glow);

// ---------- helpers
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, a, b) => cl((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x), eo = x => 1 - Math.pow(1 - x, 3);
const back = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) };
const L = (a, b, x) => a + (b - a) * x;
const G = new THREE.BoxGeometry(1, 1, 1), mats = {};
const mat = (c, e = 0) => mats[c + '_' + e] ||= new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: e });
function box(p, c, w, h, d, x, y, z, e = 0) {
  const m = new THREE.Mesh(G, mat(c, e)); m.scale.set(w, h, d); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true; p.add(m); return m;
}
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g };
function inst(p, list, e = 0) { // list {x,y,z,w,h,d,c}
  const m = new THREE.InstancedMesh(G, new THREE.MeshLambertMaterial({ emissive: e ? 0xffffff : 0, emissiveIntensity: e }), list.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.scale.set(b.w || 1, b.h || 1, b.d || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(b.c)) });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; p.add(m); m.userData.list = list; return m;
}
const pick = a => a[Math.floor(rnd() * a.length)];

// ---------- characters
function person(p, o) {
  const g = grp(p), b = grp(g); const r = { g, b };
  const leg = s => { const l = grp(b, s * .28, 1, 0); box(l, o.pants, .46, .85, .5, 0, -.42, 0); box(l, o.shoes, .48, .2, .66, 0, -.9, .07); return l };
  r.lL = leg(1); r.lR = leg(-1);
  r.t = grp(b, 0, 1, 0); const t = r.t;
  box(t, o.shirt, 1.15, 1.12, .62, 0, .56, 0);
  if (o.vest) { box(t, o.vest, .38, 1.14, .68, .42, .56, 0); box(t, o.vest, .38, 1.14, .68, -.42, .56, 0); }
  box(t, 0x4a2f1c, 1.17, .14, .66, 0, .07, 0); box(t, 0xf2c14e, .2, .16, .7, 0, .07, 0);
  const arm = s => { const a = grp(t, s * .8, 1.0, 0); box(a, o.shirt, .46, .6, .52, 0, -.2, 0); box(a, o.skin, .38, .45, .42, 0, -.7, 0); box(a, o.skin, .42, .26, .46, 0, -1, 0); const h = grp(a, 0, -1.1, .1); return [a, h] };
  [r.aL, r.hL] = arm(1); [r.aR, r.hR] = arm(-1);
  r.h = grp(t, 0, 1.12, 0); const h = r.h;
  box(h, o.skin, .95, .92, .9, 0, .48, 0);
  box(h, 0xffffff, .2, .18, .04, .22, .58, .45); box(h, 0xffffff, .2, .18, .04, -.22, .58, .45);
  r.eL = box(h, 0x2b2320, .11, .15, .04, .21, .57, .47); r.eR = box(h, 0x2b2320, .11, .15, .04, -.21, .57, .47);
  box(h, o.skin2, .2, .2, .16, 0, .42, .5);
  r.bL = box(h, o.hair, .28, .08, .08, .23, .76, .47); r.bR = box(h, o.hair, .28, .08, .08, -.23, .76, .47);
  box(h, o.hair, .99, .42, .5, 0, .62, -.24); // hair back
  if (o.beard) {
    box(h, o.hair, 1.0, .3, .5, 0, .12, .24); box(h, o.hair, .62, .12, .14, 0, .27, .5);
    box(h, o.hair, .8, o.beard, .3, 0, .02 - o.beard / 2 + .1, .42); r.m = box(h, 0x7a2f2a, .24, .08, .05, 0, .17, .52);
  } else r.m = box(h, 0x9c4a3c, .28, .07, .05, 0, .2, .45);
  box(h, o.kippah, .78, .1, .74, 0, .98, -.04); box(h, o.kippah, .5, .08, .48, 0, 1.06, -.04);
  return r;
}
const SABA = { skin: 0xf0b98d, skin2: 0xe39f74, hair: 0xe9e9ee, shirt: 0xfdf6e6, vest: 0x1f7a8c, pants: 0x3c4a6b, shoes: 0x5a3825, kippah: 0x1d2b53, beard: .42 };
function pose(r, k) {
  const d = { aLx: 0, aLz: .08, aRx: 0, aRz: -.08, lL: 0, lR: 0, tx: 0, hx: 0, hy: 0, y: 0, rx: 0, ...k };
  r.aL.rotation.set(d.aLx, 0, d.aLz); r.aR.rotation.set(d.aRx, 0, d.aRz); r.lL.rotation.x = d.lL; r.lR.rotation.x = d.lR;
  r.t.rotation.x = d.tx; r.h.rotation.set(d.hx, d.hy, 0); r.b.position.y = d.y;
  const bl = (T % 3.1) > 2.95 ? .15 : 1; r.eL.scale.y = r.eR.scale.y = .15 * bl;
  const s = d.smile || 1; r.m.scale.x = .24 * s; r.bL.position.y = r.bR.position.y = .76 + (d.brow || 0);
}
const run = (t, s = 11) => { const a = Math.sin(t * s); return { lL: a * .95, lR: -a * .95, aLx: -a * 1.1, aRx: a * 1.1, tx: .16, y: Math.abs(Math.cos(t * s)) * .16 } };

function clock(p, s = 1) {
  const g = grp(p); g.scale.setScalar(s); const cy = (c, r, h, z, e = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), mat(c, e)); m.rotation.x = Math.PI / 2; m.position.z = z; m.castShadow = true; g.add(m); return m };
  cy(0xf2b632, 1, .3, 0, .25); cy(0xfff8e2, .82, .06, .15, .35);
  box(g, 0xf2b632, .26, .3, .2, 0, 1.08, 0, .25); box(g, 0xd99a1c, .5, .14, .16, 0, 1.28, 0, .25);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; box(g, 0x1d2b53, i % 3 ? .07 : .12, i % 3 ? .07 : .12, .05, Math.sin(a) * .66, Math.cos(a) * .66, .2) }
  const hand = (l, w, c) => { const q = grp(g, 0, 0, .23); box(q, c, w, l, .05, 0, l / 2, 0); return q };
  g.userData.a = hand(.4, .11, 0x1d2b53); g.userData.b = hand(.6, .07, 0xc0392b); box(g, 0x1d2b53, .13, .13, .08, 0, 0, .25);
  return g;
}
const setClock = (c, a) => { c.userData.b.rotation.z = a; c.userData.a.rotation.z = a / 6 + 1 };

// ---------- scenery
function tree(p, x, z, s = 1, cs = [0x4f9d3a, 0x5fb046, 0x3f8a34]) {
  const l = [{ x, y: 1.2 * s, z, w: .7 * s, h: 2.4 * s, d: .7 * s, c: 0x7a5230 }];
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = 0; k < 3; k++) { if (k == 2 && (i || j)) continue; l.push({ x: x + i * s, y: (2.7 + k) * s, z: z + j * s, w: s, h: s, d: s, c: pick(cs) }) }
  return l;
}
function ground(p, cs, n = 34, f = null) {
  const l = []; for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { let c = pick(cs), h = 1; if (f) { const r = f(i, j); if (r) { c = r.c ?? c; h = r.h ?? 1 } } l.push({ x: i + .5, y: h / 2 - 1, z: j + .5, h, c }) }
  return inst(p, l);
}
function cottage(l, x, z, c) {
  l.push({ x, y: 1.5, z, w: 5, h: 3, d: 4, c }); for (let k = 0; k < 3; k++) l.push({ x, y: 3.25 + k * .5, z, w: 5.8 - k * 1.6, h: .5, d: 4.8 - k * 1.3, c: 0xc8553d });
  l.push({ x, y: .9, z: z + 2.02, w: .9, h: 1.8, d: .1, c: 0x6b4226 }, { x: x + 1.6, y: 1.7, z: z + 2.02, w: .9, h: .9, d: .1, c: 0x9fd8ef }, { x: x - 1.6, y: 1.7, z: z + 2.02, w: .9, h: .9, d: .1, c: 0x9fd8ef });
}
// moshav
const A = grp(S); {
  ground(A, [0x7cc053, 0x74b84c, 0x86c95c, 0x7fc455], 36, (i, j) => {
    if (j >= 5 && j <= 7) return { c: pick([0xd9b57a, 0xd2ac70, 0xe0be86]) };
    if (j < -21) return { h: 1 + Math.max(0, Math.round((-21 - j) * .45 + Math.sin(i * .35) * 1.6)) };
  });
  let l = []; for (const [x, z, s] of [[-17, -8, 1.1], [-12, -15, 1], [18, -10, 1.2], [24, -4, 1], [-23, -2, 1.2], [12, -18, 1], [2, -20, 1.1], [-27, -14, 1.3], [28, -16, 1.2], [-15, 12, 1]]) l.push(...tree(A, x, z, s));
  cottage(l, -21, -15, 0xf6e7c8); cottage(l, -6, -19, 0xe9d3b0); cottage(l, 20, -19, 0xf3dfc0);
  l.push({ x: 27, y: 4, z: -22, w: .6, h: 8, d: .6, c: 0x9aa0a6 }, { x: 24.6, y: 4, z: -22, w: .6, h: 8, d: .6, c: 0x9aa0a6 }, { x: 25.8, y: 9, z: -22, w: 4, h: 3, d: 4, c: 0xdfe6ea }, { x: 25.8, y: 10.8, z: -22, w: 4.4, h: .6, d: 4.4, c: 0xc8553d });
  for (let i = 0; i < 46; i++) { const x = rnd() * 60 - 30, z = rnd() * 22 - 18; if (Math.abs(x) < 13 && z > -13) continue; l.push({ x, y: .2, z, w: .2, h: .4, d: .2, c: 0x4f9d3a }, { x, y: .5, z, w: .34, h: .25, d: .34, c: pick([0xffd23f, 0xff6b6b, 0xffffff, 0xc77dff]) }) }
  inst(A, l);
}
const BL = grp(S), fence = grp(A); for (let k = -1; k < 5; k++) box(fence, 0xa9743f, .3, 1.5, .3, -8, .75, 4.4 + k * 1.3 - 1); box(fence, 0xc08a50, .18, .25, 6.6, -8, 1.2, 5.3); box(fence, 0xc08a50, .18, .25, 6.6, -8, .7, 5.3);
const clouds = grp(S); for (let i = 0; i < 9; i++) { const c = grp(clouds, -50 + i * 13, 17 + rnd() * 7, -38 - rnd() * 14); for (let k = 0; k < 3; k++) { const m = box(c, 0xffffff, 5 - k, 1.4, 2.6, k * 2 - 2, k % 2, 0, .5); m.castShadow = false } }
const sunBox = box(S, 0xffe27a, 6, 6, 6, 30, 24, -60, 1); sunBox.castShadow = false; sunBox.material = new THREE.MeshBasicMaterial({ color: 0xffe89a, fog: false });

// lonely moshav
const N = grp(S), weeds = []; {
  ground(N, [0xc9ad74, 0xc2a56c, 0xd0b57e, 0xbda068, 0xb9a766], 36, (i, j) => {
    if (j >= 5 && j <= 7) return { c: pick([0xb0915c, 0xa98a56, 0xb89a66]) };
    if (j < -21) return { h: 1 + Math.max(0, Math.round((-21 - j) * .4 + Math.sin(i * .35) * 1.6)) };
  });
  const l = [], dead = (x, z, s) => { for (const [a, b, c, w, h, d] of [[0, 2, 0, .6, 4, .6], [.9, 3.6, 0, 1.6, .35, .35], [1.6, 4.3, 0, .35, 1.4, .35], [-.8, 3, 0, 1.4, .3, .3], [-1.4, 3.7, 0, .3, 1.4, .3], [0, 4.6, .4, .3, 1.4, .3]]) l.push({ x: x + a * s, y: b * s, z: z + c * s, w: w * s, h: h * s, d: d * s, c: 0x6f5a45 }) };
  dead(-9, -9, 1.1); dead(13, -12, 1.3); dead(-20, -14, 1);
  for (let i = 0; i < 40; i++) l.push({ x: rnd() * 60 - 30, y: .25, z: -8 - rnd() * 12, w: .3, h: .5, d: .3, c: pick([0xa58a4e, 0x94803f, 0x8b8f4a]) });
  for (const [x, h] of [[-14, 1.5], [-12.7, 1.1], [-11.4, 1.5], [-7.5, .7]]) l.push({ x, y: h / 2, z: 3.4, w: .3, h, d: .3, c: 0x8d7355 }); l.push({ x: -12.7, y: 1, z: 3.4, w: 2.8, h: .22, d: .16, c: 0x9a8060 });
  inst(N, l);
  const hut = grp(N, 7.5, 0, -13); hut.rotation.z = .07; box(hut, 0x9d8a70, 5, 3, 4, 0, 1.5, 0); box(hut, 0x7d5b4a, 5.8, .5, 4.8, 0, 3.2, 0); box(hut, 0x7d5b4a, 3.6, .5, 3, -.4, 3.7, 0); box(hut, 0x2e2620, 1, 1.9, .1, 0, .95, 2.02); box(hut, 0x2e2620, .9, .8, .1, 1.7, 1.8, 2.02); box(hut, 0x7a6045, 1.3, .2, .12, 1.7, 1.8, 2.08).rotation.z = .5;
  for (let i = 0; i < 3; i++) { const w = grp(N); for (let k = 0; k < 5; k++) box(w, 0x9c7b45, .9, .14, .14, 0, 0, 0).rotation.set(k, k * 1.3, k * .8); weeds.push(w) }
}
const rollWeeds = t => weeds.forEach((w, i) => { const x = ((t * (2.4 + i * .5) + i * 13) % 44) - 22; w.position.set(x, .5 + Math.abs(Math.sin(t * 3 + i)) * .35, [-3, 1.5, -9][i]); w.rotation.z = -t * 4 });

// buildings brick by brick
function building(p, x0, z0, nx, ny, nz, wallC, roof, win) {
  const l = [], hw = nx / 2, hd = nz / 2;
  for (let y = 0; y < ny; y++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    if (i && k && i < nx - 1 && k < nz - 1) continue;
    const front = k == nz - 1, mid = (nx - 1) / 2; if (front && Math.abs(i - mid) < .6 && y < 2) continue;
    const w = win(i, y, k, front); l.push({ x: x0 + i - hw + .5, y: y + .5, z: z0 + k - hd + .5, w: .96, h: .96, d: .96, c: w ? 0x7fd0f0 : pick(wallC), win: w });
  }
  roof(l, x0, ny, z0, nx, nz); const m = inst(p, l); m.userData.prog = -1; return m;
}
const _o = new THREE.Object3D();
function setBuild(m, q) { // q 0..1
  q = cl(q); m.visible = q > 0; const l = m.userData.list, n = l.length, span = .1;
  for (let i = 0; i < n; i++) { const b = l[i], s = i / n * (1 - span), u = cl((q - s) / span); const e = u >= 1 ? 1 : eo(u); _o.position.set(b.x, b.y + (1 - e) * 7, b.z); _o.scale.set(b.w, b.h, b.d).multiplyScalar(u <= 0 ? 0 : Math.min(1, .3 + u * 1.4)); _o.rotation.set((1 - e) * 1.5, (1 - e) * 2, 0); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix) }
  m.instanceMatrix.needsUpdate = true;
}
const stepRoof = c => (l, x, y, z, nx, nz) => { for (let k = 0; k < 4; k++) { const w = nx + 1 - k * 2, d = nz + 1 - k * 1.5; if (w < 1) break; for (let i = 0; i < w; i++) l.push({ x: x - w / 2 + i + .5, y: y + .3 + k * .6, z, w: .97, h: .58, d: Math.max(.8, d), c: pick(c) }) } };
const flatRoof = (l, x, y, z, nx, nz) => { for (let i = 0; i < nx + 1; i++) l.push({ x: x - nx / 2 + i, y: y + .2, z, w: .97, h: .4, d: nz + 1, c: 0xf2b632 }); for (let i = 0; i < 5; i++) l.push({ x: x - 2 + i, y: y + 1, z: z + nz / 2 - .5, w: .9, h: 1.1, d: .5, c: pick([0xff6b6b, 0xffd23f, 0x4ecdc4]) }) };
const RED = [0xd9694a, 0xcf5f42, 0xe07a5a, 0xc9573b];
const house = building(BL, 0, -4, 7, 4, 5, RED, stepRoof([0x2f5d8a, 0x356a9c, 0x29527a]), (i, y, k, f) => f && y == 2 && (i == 1 || i == 5) || (!f && k == 2 && y == 2));
const hotel = building(BL, 11, -7.5, 9, 9, 5, [0xf6d9a8, 0xf0cf98, 0xfbe3ba], flatRoof, (i, y, k, f) => (f ? i % 2 == 1 : k == 2) && y % 2 == 0 && y > 1);
const ghost = house.clone(); ghost.material = new THREE.MeshBasicMaterial({ color: 0x8fe3ff, transparent: true, opacity: .3, depthWrite: false }); ghost.instanceColor = null; ghost.castShadow = ghost.receiveShadow = false; ghost.instanceMatrix = house.instanceMatrix.clone(); BL.add(ghost);
const few = []; for (let i = 0; i < 9; i++) few.push(box(BL, RED[i % 4], .96, .96, .96, i < 7 ? i - 3 : i - 7 - 3, i < 7 ? .5 : 1.5, -1.5));
// gate
const gate = grp(BL, -11, 0, -4); {
  for (const s of [-1, 1]) for (let y = 0; y < 7; y++) box(gate, y % 2 ? 0x7d6bb0 : 0x8f7cc4, 1.3, 1, 1.4, s * 3.2, y + .5, 0);
  for (let i = -3; i < 4; i++) box(gate, i % 2 ? 0x7d6bb0 : 0x8f7cc4, 1, 1.2, 1.5, i * 1.05, 7.5 + (Math.abs(i) < 2 ? .4 : 0), 0); box(gate, 0xf2b632, 1.2, 1.2, .4, 0, 7.9, .8, .4);
}
const doorL = grp(gate, -2.6, 0, 0), doorR = grp(gate, 2.6, 0, 0); for (const [d, s] of [[doorL, 1], [doorR, -1]]) { box(d, 0x8a5a33, 2.6, 7, .4, s * 1.3, 3.5, 0); for (const y of [1.4, 5.6]) box(d, 0xf2b632, 2.6, .3, .5, s * 1.3, y, 0, .2); box(d, 0xf2b632, .35, .5, .6, s * 2.25, 3.4, 0, .3) }
const portal = grp(gate, 0, 0, -.35); { const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: 0x140f38, fog: false })); m.scale.set(5.3, 7, .1); m.position.y = 3.5; portal.add(m);
  const star = (c, s, x, y) => { const q = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: c, fog: false })); q.scale.set(s, s, .1); q.position.set(x, y, .08); portal.add(q); return q };
  for (let i = 0; i < 46; i++) star(pick([0xffffff, 0xbfe4ff, 0xffe9a8]), .06 + rnd() * .1, rnd() * 5 - 2.5, rnd() * 6.8 + .1);
  portal.userData.pl = [star(0xff9f5a, 1.3, 1.1, 4.9), star(0x6fc3ff, .8, -1.3, 2.6), star(0xc77dff, .5, .5, 1.4)]; }
function keyObj(p) { const k = grp(p); const b = (w, h, x, y) => box(k, 0xffc933, w, h, .16, x, y, 0, .45); b(.7, .16, 0, .75); b(.7, .16, 0, .25); b(.16, .6, -.3, .5); b(.16, .6, .3, .5); b(.16, 1.1, 0, -.3); b(.36, .15, .2, -.75); b(.28, .15, .16, -.45); return k }
const key = keyObj(S), wand = grp(S); box(wand, 0x5b3a8c, .14, 1.5, .14, 0, 0, 0); box(wand, 0xfff2a8, .42, .42, .42, 0, .95, 0, 1); box(wand, 0xfff2a8, .3, .3, .3, 0, .95, 0, 1).rotation.set(.7, .7, 0);

const coin = p => { const g = grp(p), c = (r, h, k, e) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), mat(k, e)); m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m) }; c(.6, .2, 0xf2b632, .3); c(.44, .26, 0xffd766, .35); box(g, 0xf2b632, .16, .44, .3, 0, 0, 0, .3); return g };
// flashback room
const B = grp(S); {
  const l = []; for (let i = -8; i < 8; i++) for (let j = -6; j < 7; j++) l.push({ x: i + .5, y: -.5, z: j + .5, c: pick([0x9b6b3f, 0x8f6138, 0xa67446]) });
  for (let i = -8; i < 8; i++) for (let y = 0; y < 8; y++) l.push({ x: i + .5, y: y + .5, z: -6.5, c: pick([0xe8cf9f, 0xe3c894, 0xedd6aa]) });
  for (let j = -6; j < 7; j++) for (let y = 0; y < 8; y++) l.push({ x: -8.5, y: y + .5, z: j + .5, c: 0xdfc28e }, { x: 8.5, y: y + .5, z: j + .5, c: 0xdfc28e });
  l.push({ x: -4.5, y: 3, z: -5.7, w: 5, h: 6, d: .7, c: 0x5d3b20 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) l.push({ x: -6.5 + i * .5, y: .9 + r * 1.4, z: -5.3, w: .4, h: .8 + rnd() * .35, d: .5, c: pick([0x7b2d26, 0x1f4e5f, 0x3d5a2b, 0x5b2a4a, 0x8a6a1f]) });
  l.push({ x: 4.6, y: 4, z: -5.95, w: 3.4, h: 3.4, d: .2, c: 0x6b4226 }, { x: 0, y: .03, z: .6, w: 8, h: .08, d: 5, c: 0x9e3b3b }, { x: 0, y: .05, z: .6, w: 7, h: .08, d: 4, c: 0xc9744f });
  l.push({ x: 5.6, y: 1.5, z: -3.6, w: 2.6, h: .3, d: 2, c: 0x6b4226 }, { x: 4.6, y: .7, z: -3, w: .3, h: 1.4, d: .3, c: 0x5d3b20 }, { x: 6.6, y: .7, z: -3, w: .3, h: 1.4, d: .3, c: 0x5d3b20 });
  inst(B, l); for (const [x, y] of [[3.85, 3.25], [5.35, 3.25], [3.85, 4.75], [5.35, 4.75]]) box(B, 0xffe3a0, 1.3, 1.3, .1, x, y, -5.82, .9);
  box(B, 0xf7efe0, .3, .9, .3, 5.6, 2.1, -3.6); box(B, 0xffb020, .18, .35, .18, 5.6, 2.75, -3.6, 1);
}
const old = person(B, { ...SABA, hair: 0xffffff, beard: .95, vest: 0x2b2b38, shirt: 0xf5f0e4, pants: 0x2b2b38, shoes: 0x222222, kippah: 0x1a1a22 });
const kid = person(B, { ...SABA, hair: 0x6b4226, beard: 0, vest: 0, shirt: 0x5fb3d9, pants: 0x3c4a6b }); kid.g.scale.setScalar(.68);
// time tunnel
const C = grp(S), tl = []; for (let r = 0; r < 34; r++) for (let i = 0; i < 18; i++) tl.push({ r, a: i / 18 * Math.PI * 2, c: [0x3a2d8f, 0x5b3fc4, 0x2f6fd0, 0x26b3c9, 0xf2b632][(r * 3 + i * (r % 2 ? 1 : 2)) % 5], x: 0, y: 0, z: 0 });
const tun = inst(C, tl, .16); const floaters = [0, 1, 2, 3, 4, 5].map(i => clock(C, .7 + (i % 3) * .25));
// Egypt
const D = grp(S); {
  ground(D, [0xeccb84, 0xe6c278, 0xf1d392, 0xe9c67e], 36, (i, j) => { if (j < -8 && j > -14) return { c: pick([0x3fa7c9, 0x4cb4d4, 0x379bbd]), h: .7 }; });
  const l = []; for (const [x, z, n] of [[-9, -25, 13], [11, -29, 16], [27, -24, 9]]) for (let k = 0; k < n; k++) l.push({ x, y: k + .5, z, w: (n - k) * 1.7, h: 1, d: (n - k) * 1.7, c: k % 2 ? 0xdcb063 : 0xe5bc72 });
  for (const [x, z] of [[-9, -5], [8, -6.5], [15, -5], [-16, -6], [-13, 3]]) { for (let k = 0; k < 5; k++) l.push({ x: x + k * .12, y: k + .5, z, w: .6, h: 1, d: .6, c: k % 2 ? 0x8a5f36 : 0x7a5230 }); for (let a = 0; a < 6; a++) for (let q = 1; q < 4; q++) l.push({ x: x + .5 + Math.cos(a * 1.047) * q * .75, y: 5.4 - q * q * .13, z: z + Math.sin(a * 1.047) * q * .75, w: .8, h: .25, d: .8, c: pick([0x4f9d3a, 0x3f8a34]) }) }
  l.push({ x: 4, y: .4, z: 0, w: 2.4, h: .8, d: 2.4, c: 0xcfa35a }, { x: 4, y: 1.1, z: 0, w: 1.6, h: .7, d: 1.6, c: 0xdcb063 }); inst(D, l);
}
// sukkah
const E = grp(S); {
  ground(E, [0xcdb88f, 0xc4ae84, 0xd6c29b, 0xbfa97f], 32);
  const l = []; for (const [x, z, w, h] of [[-13, -11, 7, 5], [-4, -16, 6, 7], [7, -15, 8, 5], [16, -11, 6, 7], [22, -4, 6, 5], [-21, -5, 6, 6]]) { l.push({ x, y: h / 2, z, w, h, d: 5, c: pick([0xd8c39a, 0xcdb68a, 0xe0cda6]) }, { x, y: h + .25, z, w: w + .5, h: .5, d: 5.5, c: 0xb89f70 }); l.push({ x, y: 1, z: z + 2.52, w: 1.1, h: 2, d: .1, c: 0x5d3b20 }) }
  for (const [x, z] of [[-3, -3], [5, -3], [-3, 2], [5, 2]]) l.push({ x, y: 2.1, z, w: .35, h: 4.2, d: .35, c: 0x7a5230 });
  for (let i = 0; i < 16; i++) l.push({ x: -2.75 + i * .5, y: 1.7, z: -3, w: .44, h: 3.4, d: .16, c: i % 2 ? 0xb98549 : 0xc7935a }); for (let i = 0; i < 10; i++) l.push({ x: 5, y: 1.7, z: -2.7 + i * .5, w: .16, h: 3.4, d: .44, c: i % 2 ? 0xb98549 : 0xc7935a });
  for (let i = 0; i < 9; i++) l.push({ x: -3.2 + i * 1.05, y: 4.3, z: -.5, w: .16, h: .16, d: 6, c: 0x8a5f36 });
  for (let i = 0; i < 100; i++) l.push({ x: -3.6 + rnd() * 9.2, y: 4.45 + rnd() * .3, z: -3.4 + rnd() * 5.9, w: .4 + rnd() * .9, h: .12, d: .3 + rnd() * .5, c: pick([0x4f9d3a, 0x3f8a34, 0x6bb04a, 0x2f7a30]) });
  l.push({ x: 1.6, y: 1.35, z: -1, w: 3, h: .2, d: 1.5, c: 0x8a5f36 }, { x: .4, y: .65, z: -1, w: .25, h: 1.3, d: .9, c: 0x7a5230 }, { x: 2.8, y: .65, z: -1, w: .25, h: 1.3, d: .9, c: 0x7a5230 }); inst(E, l);
  for (let i = 0; i < 6; i++) { const x = -2 + i * 1.3; box(E, 0xffffff, .03, .7, .03, x, 3.9, 1.2); box(E, pick([0xff6b6b, 0xffb020, 0xa24bd1, 0x5fb046]), .36, .4, .36, x, 3.4, 1.2, .3) }
}
const wins = []; for (const [x, y, z] of [[-14.8, 3.2, -8.45], [-4, 5, -13.45], [5, 3.4, -12.45], [9, 3.4, -12.45], [16, 5, -8.45]]) wins.push(box(E, 0xffcf6a, .8, .9, .1, x, y, z, 1));
const stars = grp(S); for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false })); const a = rnd() * Math.PI - Math.PI; m.position.set(Math.cos(a) * 90, 14 + rnd() * 50, Math.sin(a) * 90); m.scale.setScalar(.2 + rnd() * .35); stars.add(m) }

const saba = person(S, SABA), watch = clock(S, .5), prize = coin(S), man = person(S, { ...SABA, hair: 0x8a6a4a, beard: .7, vest: 0x8a7a55, shirt: 0xb8a988, pants: 0x6a5a48, shoes: 0x4a3a2c, kippah: 0x3a3a3a });
for (const [c, x, y, z] of [[0x4f7a8a, .42, .4, .35], [0xb5654a, -.4, .8, .35], [0x7a8a4a, .1, .3, .33]]) box(man.t, c, .26, .26, .03, x, y, z);
const sack = grp(S); box(sack, 0xa58452, 1.1, 1, .9, 0, .5, 0); box(sack, 0x8d6e42, .5, .3, .5, 0, 1.1, 0); box(sack, 0xe07a5a, .5, .3, .3, .1, 1.3, .1);
const spark = inst(S, Array.from({ length: 40 }, () => ({ x: 0, y: 0, z: 0, w: .1, h: .1, d: .1, c: 0xffdf6b })), .9); spark.castShadow = false;
const sr = Array.from({ length: 40 }, () => [rnd() * 6.28, rnd() * 2 - .4, .6 + rnd(), rnd()]);
function sparks(x, y, z, u, R0 = 3) { spark.visible = u > 0 && u < 1; if (!spark.visible) return; sr.forEach((s, i) => { const r = eo(u) * R0 * s[2]; _o.position.set(x + Math.cos(s[0]) * r, y + s[1] * r - u * u * 1.5, z + Math.sin(s[0]) * r); _o.rotation.set(u * 5, i, 0); _o.scale.setScalar(.17 * (1 - u)); _o.updateMatrix(); spark.setMatrixAt(i, _o.matrix) }); spark.instanceMatrix.needsUpdate = true }

// ---------- time
let T = 0; const v = new THREE.Vector3();
const look = (x, y, z, a, b, c, f = 42) => { cam.position.set(x, y, z); cam.up.set(0, 1, 0); cam.fov = f; cam.updateProjectionMatrix(); cam.lookAt(a, b, c) };
function env(sky, fog0, fog1, sunC, sunI, hemiI, sx, sy, sz, hs = 0xffffff, hg = 0x88775a) { S.background.set(sky); S.fog.color.set(sky); S.fog.near = fog0; S.fog.far = fog1; sun.color.set(sunC); sun.intensity = sunI; hemi.intensity = hemiI; hemi.color.set(hs); hemi.groundColor.set(hg); sun.position.set(sx, sy, sz); sun.target.position.set(0, 0, 0) }
const day = () => env(0x9ed8f5, 45, 110, 0xfff0d0, 2.7, 1.6, 14, 24, 18);
function inHand(o, r, s, dx = 0, dy = 0, dz = .3) { r.h.updateWorldMatrix(true, false); (s > 0 ? r.hL : r.hR).getWorldPosition(v); o.position.set(v.x + dx, v.y + dy, v.z + dz) }

const scenes = [
[11.4, t => { const dawn = ss(pr(t, 0, 5)); env(0xe9c9a0, 40, 100, 0xffe0b0, L(1.1, 2.5, dawn), L(.8, 1.35, dawn), 18, 16, 12, 0xfff0dc, 0x9a7f55); clouds.visible = sunBox.visible = N.visible = saba.g.visible = true; rollWeeds(t);
  // asleep on his back, stirs, leaps to his feet with a flip, looks round
  saba.g.position.set(-1, 0, 1.6); const up = pr(t, 3.3, 4.2), e = ss(up);
  if (t < 3.3) { const br = Math.sin(t * 2.4) * .03, st = pr(t, 2.4, 3.2); saba.g.rotation.y = Math.PI / 2; saba.g.position.set(-1, 0, 1.6); pose(saba, { aLx: -.5 + br * 4, aRx: -.5 + br * 4, hx: -.5 * ss(st), brow: .09 * st, tx: -.35 * ss(st) * -1 }); saba.b.rotation.x = -Math.PI / 2; saba.b.position.set(0, .38 + br, 1.6); if (t < 2.4) saba.eL.scale.y = saba.eR.scale.y = .03 }
  else if (up < 1) { saba.g.rotation.y = L(Math.PI / 2, .25, e); pose(saba, { lL: -1.3 * (1 - e), lR: -1.5 * (1 - e), aLx: -2.2 * (1 - e), aRx: -2.2 * (1 - e), brow: .08 }); const a = L(-Math.PI / 2, Math.PI * 2, e), c = 1.7; saba.b.rotation.x = a; saba.b.position.set(0, c - c * Math.cos(a) + Math.sin(up * Math.PI) * 1.7 - c * 0, L(1.6, 0, e) - c * Math.sin(a) * Math.sin(up * Math.PI)) }
  else { const s = Math.sin((t - 4.6) * 1.9); saba.g.rotation.y = .25 + s * .3 * pr(t, 4.6, 5) * (1 - pr(t, 7.4, 8)); pose(saba, { hy: s * .8 * pr(t, 4.6, 5) * (1 - pr(t, 7.4, 8)), brow: .08, smile: .6, aLz: .1, aRz: -.1, ...(t > 5.6 && t < 7.4 ? { aRx: -2.5, aRz: .35 } : {}) }) }
  const z = ss(pr(t, 2.6, 4.4)), w = ss(pr(t, 6.6, 9.8)); look(L(L(1.5, .4, z), 3, w), L(L(2.6, 2.6, z), 9, w), L(L(8.5, 10.5, z), 25, w), L(L(0, -.8, z), 0, w), L(L(.7, 1.9, z), 2, w), L(L(1.4, 1, z), -6, w));
}, [[.6, 3.1, 'בוקר אחד, סבא דובי מתעורר...'], [4.3, 7.0, 'רגע. זה לא הבית שלו!'], [7.7, 11.1, 'הוא במקום אחר לגמרי. במושב בודד.']]],

[8, t => { env(0xe9c9a0, 40, 100, 0xffe0b0, 2.5, 1.35, 14, 22, 18, 0xfff0dc, 0x9a7f55); clouds.visible = sunBox.visible = N.visible = BL.visible = saba.g.visible = true; rollWeeds(t + 11.4);
  ghost.visible = t > .3 && t < 4.4; ghost.material.opacity = .13 * pr(t, .3, 1) * (1 - pr(t, 3.7, 4.4)) * (.85 + .15 * Math.sin(t * 9));
  few.forEach((b, i) => { const s = 1 + i * .4, u = pr(t, s, s + .35); b.visible = u > 0; b.position.y = (i < 7 ? .5 : 1.5) + (1 - eo(u)) * 3; });
  const k = Math.min(8, Math.max(0, (t - 1) / .4)), bx = k < 7 ? k - 3 : L(3, -2, pr(k, 7, 8)); const busy = t < 4.6;
  saba.g.position.set(busy ? bx : L(-2, .4, ss(pr(t, 4.6, 5.3))), 0, 1.0 + ss(pr(t, 4.6, 5.3)) * 1.2);
  if (busy) { saba.g.rotation.y = Math.PI - .5; const a = Math.sin(((t - 1) / .4) * Math.PI * 2); pose(saba, { aLx: -1.5 + a * .6, aRx: -1.5 + a * .6, lL: a * .4, lR: -a * .4, tx: .12 }) }
  else { saba.g.rotation.y = L(Math.PI - .5, .15, ss(pr(t, 4.6, 5.2))); const s = back(pr(t, 5.3, 5.7)); pose(saba, { aLz: .1 + .95 * s, aRz: -.1 - .95 * s, aLx: -.5 * s, aRx: -.5 * s, hx: .12 * s, hy: Math.sin(t * 4) * .25 * s, brow: .07 * s, smile: .6 }) }
  const q = ss(pr(t, 4.4, 5.6)), z = ss(pr(t, 0, 4)); look(L(L(9, 6, z), 2, q), L(L(6.5, 5, z), 2.7, q), L(L(13, 12, z), 9.6, q), L(0, .4, q), L(2, 1.7, q), L(-3, 1.5, q));
}, [[.4, 4.0, 'אז הוא מתחיל לבנות!'], [4.7, 7.7, 'אבל אחרי כמה לבנים... נגמר.']]],

[10.6, t => { env(0xe9c9a0, 40, 100, 0xffe0b0, 2.5, 1.35, 14, 22, 18, 0xfff0dc, 0x9a7f55); clouds.visible = sunBox.visible = N.visible = BL.visible = saba.g.visible = man.g.visible = sack.visible = true; rollWeeds(t + 3); few.forEach(b => b.visible = true);
  saba.g.position.set(-1.9, 0, 2.4); saba.g.rotation.y = L(.15, 1.25, ss(pr(t, .9, 1.5)));
  const w = pr(t, .2, 2.9), wa = Math.sin(t * 7) * .5, on = w < 1; man.g.position.set(L(11, 1.7, w), 0, 2.4); man.g.rotation.y = L(-Math.PI / 2, -1.05, ss(pr(t, 2.8, 3.3)));
  const talk = Math.abs(Math.sin(t * 9));
  if (on) pose(man, { lL: wa, lR: -wa, aLx: -wa * .8, aRx: wa * .8, y: Math.abs(wa) * .1 }); else { const c = ss(pr(t, 3.4, 3.9)) * (1 - ss(pr(t, 6.4, 6.9))), g = ss(pr(t, 7, 7.6)); pose(man, { aLx: -1.1 * c - talk * .25 * c, aRx: -1.5 * g, aLz: .1 + .3 * c, smile: 1 + talk * .5, hx: .05 + talk * .05 }) }
  sack.position.set(man.g.position.x + 1.5, 0, man.g.position.z + .3); sack.rotation.y = -.3;
  const j = pr(t, 8.2, 9.8); pose(saba, { hy: 0, aLz: .1, aRz: -.1, brow: t > 1 ? .08 : 0, smile: t > 7.6 ? 1.6 : .7, y: Math.abs(Math.sin(j * 6.28)) * .4, ...(t > 1.6 && t < 3 ? { aRx: -2.4, aRz: .3 } : {}), ...(t > 7.8 ? { aLx: -1.3, aRx: -1.3 } : {}) });
  prize.visible = t > 7; prize.scale.setScalar(.75 * back(pr(t, 7, 7.5))); prize.position.set(L(.7, -.2, ss(pr(t, 7.6, 8.4))), 2.5 + Math.sin(t * 4) * .06, 3.5); prize.rotation.y = t * 2.4; glow.position.set(prize.position.x, 3, 5); glow.intensity = 14 * pr(t, 7, 7.6); sparks(prize.position.x, 2.5, 3.5, pr(t, 7.2, 8.6), 2.2);
  const q = ss(pr(t, 2.2, 7.4)); look(L(1.5, .2, q), L(3.2, 2.8, q), L(14.5, 11, q), L(1.3, 0, q), L(1.9, 1.75, q), 1.5);
}, [[.5, 3.2, 'ואז מגיע איש אחד, שהוא לא מכיר.'], [3.6, 6.7, 'והאיש הזה דווקא יכול לעזור לו!'], [7.1, 10.3, '״תפתור משימה, תקבל מטבע. במטבע קונים לבנים.״']]],

[8.4, t => { env(0x3a2412, 18, 60, 0xffc27a, 1.7, .95, 9, 13, 14, 0xffdca8, 0x6b4226); B.visible = watch.visible = true; glow.intensity = 9 + ss(pr(t, 3, 5)) * 9;
  old.g.position.set(-1.7, 0, .4); old.g.rotation.y = .95; kid.g.position.set(1.5, 0, .9); kid.g.rotation.y = -1.0;
  const g = ss(pr(t, .8, 2.2)); pose(old, { aLx: -1.35 * g, aRx: -1.35 * g, tx: .16 * g, hx: .15, smile: 1.4 }); const e = ss(pr(t, 1.6, 2.6)); pose(kid, { aLx: -1.75 * e, aRx: -1.75 * e, hx: -.22, smile: 1.4, brow: .06 * e, y: Math.abs(Math.sin(pr(t, 2.8, 3.8) * 6.28)) * .18 });
  watch.position.set(L(-.7, .2, ss(pr(t, 2, 3))), 1.95 + ss(pr(t, 3.6, 5)) * .75, L(1.2, 1.5, g)); watch.scale.setScalar(L(.4, .62, ss(pr(t, 3.4, 5)))); watch.rotation.set(0, Math.sin(t * 1.3) * .18, 0); setClock(watch, t * -.5 + Math.pow(Math.max(0, t - 4), 2.4) * 1.1);
  glow.position.set(watch.position.x, watch.position.y + .3, watch.position.z + 1.3); sparks(watch.position.x, watch.position.y, watch.position.z, pr(t, 4, 5.6), 2.2);
  const q = ss(pr(t, 3.7, 7.6)); look(L(1.2, .2, q), L(3.6, 2.9, q), L(11.5, 4.4, q), L(0, .2, q), L(2.1, 2.62, q), L(0, 1.4, q));
}, [[.4, 4.0, 'סבא דובי נזכר: סבא רבא שלו נתן לו פעם שעון.'], [4.3, 8.0, 'לא סתם שעון. שעון שחוזר בזמן!']]],

[5.4, t => { env(0x150f3a, 12, 62, 0xcfd8ff, 1.6, 1.5, 4, 8, 12, 0xffffff, 0x5b3fc4); C.visible = saba.g.visible = watch.visible = true; const sp = t * 15 + t * t * 2.4;
  tl.forEach((b, i) => { const z = ((b.r * 2.6 + sp) % 88.4) - 78, a = b.a + z * .035 + t * .7, rr = 7 + Math.sin(b.r * 1.7) * .5; _o.position.set(Math.cos(a) * rr, Math.sin(a) * rr + 2, z); _o.rotation.set(0, 0, a); _o.scale.set(.8, 1.7, 1.9); _o.updateMatrix(); tun.setMatrixAt(i, _o.matrix) }); tun.instanceMatrix.needsUpdate = true;
  floaters.forEach((c, i) => { const z = ((i * 13 + sp * .8) % 78) - 70, a = i * 2.2 + .5; c.position.set(Math.cos(a) * 4.6, 2 + Math.sin(a) * 3.3, z); c.rotation.set(Math.sin(t * 2 + i) * .4, Math.sin(t * 1.6 + i) * .5, t * (i % 2 ? 1 : -1)); setClock(c, t * 12) });
  saba.g.position.set(Math.sin(t * 1.7) * 1.1, .6 + Math.sin(t * 2.3) * .35, -1); saba.g.rotation.y = 0; pose(saba, { aRx: -2.9, aRz: -.15, aLx: .5, aLz: .9, lL: .35 + Math.sin(t * 9) * .3, lR: .35 - Math.sin(t * 9) * .3, tx: .1, hx: -.2, smile: 1.7, brow: .08 }); saba.b.rotation.set(.35, 0, Math.sin(t * 1.7) * .3); S.updateMatrixWorld(); inHand(watch, saba, -1, 0, .5, .2); watch.scale.setScalar(.6); watch.rotation.set(0, 0, 0); setClock(watch, t * 16);
  glow.position.copy(watch.position).add(v.set(0, 0, 1)); glow.intensity = 12; look(Math.sin(t) * .8, 2.2, 9.5 - t * .25, 0, 2.2, -4, 50); cam.rotateZ(Math.sin(t * .9) * .12);
}, [[.5, 4.9, 'אחורה... אחורה... אחורה...']]],

[6, t => { env(0xffdca0, 45, 105, 0xffe2a8, 3, 1.5, 16, 20, 14, 0xfff4dc, 0xc79a50); D.visible = sunBox.visible = saba.g.visible = true; prize.visible = true;
  const u = pr(t, .3, 2.6), got = pr(t, 3.1, 3.7); saba.g.position.set(L(-11, 1.9, u), 0, L(4, 1.6, u)); saba.g.rotation.y = L(1.75, .35, ss(pr(t, 2.5, 3.3)));
  if (t < 2.6) pose(saba, run(t)); else { const c = back(got); pose(saba, { aLx: -2.95 * c, aRx: -2.95 * c, aLz: -.12, aRz: .12, hx: -.15, smile: 1.7, y: Math.abs(Math.sin(pr(t, 3.8, 5) * 6.28)) * .45, brow: .07 }) }
  prize.position.set(4, 2.2 + Math.sin(t * 3) * .12, 0); prize.rotation.y = t * 1.6; if (got > 0) { S.updateMatrixWorld(); prize.position.lerp(v.set(saba.g.position.x, 4.75 + saba.b.position.y, 1.8), eo(got)) } glow.position.copy(prize.position).add(v.set(0, .5, 1.4)); glow.intensity = 10; sparks(prize.position.x, prize.position.y, prize.position.z, pr(t, 3.3, 4.9), 3.2);
  const q = ss(pr(t, .2, 3.6)); look(L(-3, 3.4, q), L(5.6, 3, q), L(20, 13.2, q), L(-1, 1.7, q), L(4, 3.5, q), L(-6, -1, q));
}, [[.6, 5.5, 'בכל מקום בזמן מחכה לו משימה.']]],

[5.8, t => { env(0x27305f, 34, 90, 0xc9d2ff, 1.7, 1.6, -8, 18, 20, 0xaebcff, 0x6d5a44); E.visible = stars.visible = saba.g.visible = prize.visible = true;
  const u = pr(t, .2, 1.7), got = pr(t, 2.4, 3); saba.g.position.set(L(-9.5, -1.0, u), 0, L(5.5, 2.6, u)); saba.g.rotation.y = L(1.85, .3, ss(pr(t, 1.6, 2.3)));
  if (t < 1.7) pose(saba, run(t)); else { const c = back(got); pose(saba, { aRx: -2.95 * c, aLx: -.3, aLz: .75 * c, hx: -.1, smile: 1.7, brow: .06, y: Math.abs(Math.sin(pr(t, 3.1, 4.3) * 6.28)) * .4 }) }
  prize.position.set(1.6, 2.15 + Math.sin(t * 3) * .1, -1); prize.rotation.y = t * 1.6; if (got > 0) prize.position.lerp(v.set(-1.85, 4.55 + saba.b.position.y, 2.9), eo(got));
  glow.position.set(1.2, 3, 1.4); glow.intensity = 75; sparks(prize.position.x, prize.position.y, prize.position.z, pr(t, 2.7, 4.2), 3);
  const q = ss(pr(t, 0, 4)); look(L(-5, -.6, q), L(4.4, 3, q), L(17, 12.6, q), L(1, .5, q), 2.3, 0);
}, [[.5, 5.3, 'ועל כל משימה שפותרים, מקבלים מטבע.']]],

[9, (t, pass = 0) => { const gr = ss(pr(t, 4.3, 5.5)); env(0x9ed8f5, 45, 110, 0xfff0d0, 2.6, 1.5, 14, 24, 18); S.background.lerpColors(new THREE.Color(0xe9c9a0), new THREE.Color(0x9ed8f5), gr); S.fog.color.copy(S.background);
  clouds.visible = sunBox.visible = BL.visible = saba.g.visible = true; A.visible = pass ? true : gr >= 1; N.visible = !A.visible; window.MIX = gr > 0 && gr < 1 ? gr : 0; setBuild(house, pr(t, .5, 4.1)); setBuild(hotel, pr(t, 4.2, 7.6));
  const b2 = ss(pr(t, 4.2, 4.9)); saba.g.position.set(L(-4.8, 4.6, b2), 0, L(1.4, 1.2, b2)); const mv = b2 > 0 && b2 < 1, a = Math.sin(t * 13);
  saba.g.rotation.y = mv ? 1.6 : t < 4.2 ? 2.4 : t < 7.7 ? 2.3 : L(2.3, .1, ss(pr(t, 7.7, 8.2))); if (mv) pose(saba, run(t)); else if (t < 7.7) pose(saba, { aLx: -2.1 + a * .7, aRx: -2.1 - a * .7, hx: -.2, y: Math.abs(a) * .1 }); else { const c = back(pr(t, 7.8, 8.3)); pose(saba, { aLz: 2.6 * c, aRz: -2.6 * c, smile: 1.7 }) }
  const q = ss(pr(t, 3.6, 7)); look(L(L(-7, -4, pr(t, 0, 3.6)), 3, q), L(5.5, 7.5, q), L(15, 24, q), L(0, 5, q), L(2.6, 4.4, q), L(-3, -5, q));
}, [[.4, 4.0, 'חוזרים למושב, ובונים!'], [4.5, 8.6, 'לבנה אחרי לבנה, המושב מתעורר!']]],

[7.4, t => { env(0xf6b98a, 45, 110, 0xffc890, 2.4, 1.4, 12, 16, 20, 0xffe6d0, 0x8a6a7a); clouds.visible = BL.visible = A.visible = saba.g.visible = key.visible = wand.visible = gate.visible = true; setBuild(house, 1); setBuild(hotel, 1);
  const o = ss(pr(t, 3.4, 5.2)); doorL.rotation.y = -o * 1.9 * -1 * -1; doorR.rotation.y = o * 1.9; portal.visible = true; portal.userData.pl.forEach((p, i) => { p.rotation.z = t * (.4 + i * .3) });
  const go = pr(t, 5.5, 7.2); saba.g.position.set(-11, 0, L(3.2, -2.4, go)); saba.g.rotation.y = Math.PI; if (go > 0) pose(saba, run(t)); else { const c = back(pr(t, .5, 1.1)); pose(saba, { aLx: -2.3 * c, aRx: -2.3 * c, aLz: .35, aRz: -.35, hx: -.2, y: 0 }) }
  S.updateMatrixWorld(); inHand(key, saba, 1, 0, .75, 0); inHand(wand, saba, -1, 0, .75, 0); key.rotation.y = t * 2; key.visible = go < .5; wand.visible = go < .5; if (go > 0) { key.position.y += .1 }
  glow.position.set(-11, 4, 2 + o * 1); glow.color.set(0xc9b0ff); glow.intensity = 8 + o * 22; sparks(-11, 4.2, 1, pr(t, 3.2, 5.2), 4.5);
  const q = ss(pr(t, 1, 6.8)); look(L(-6.6, -11, q), L(4, 3.8, q), L(14.5, 8.6, q), -11, L(3.4, 3.7, q), -3);
}, [[.4, 3.3, 'ומי שמשיג מפתח ושרביט...'], [3.6, 7.0, 'פותח שער לעולם חדש.']]],

[6.6, t => { day(); clouds.visible = sunBox.visible = BL.visible = A.visible = gate.visible = portal.visible = saba.g.visible = watch.visible = true; setBuild(house, 1); setBuild(hotel, 1); doorL.rotation.y = -1.9; doorR.rotation.y = 1.9;
  saba.g.position.set(0, 0, 5); saba.g.rotation.y = 0; const c = Math.sin(t * 7) * .3; pose(saba, { aLx: 0, aLz: 2.5 + c, aRx: -1.3, aRz: -.1, smile: 1.7, y: Math.abs(Math.sin(t * 3.5)) * .1, brow: .05 }); S.updateMatrixWorld(); inHand(watch, saba, -1, 0, .3, .3); watch.scale.setScalar(.42); watch.rotation.set(0, .1, 0); setClock(watch, -t * 3);
  glow.intensity = 0; look(L(-1.5, 1.5, t / 6.6), 3.4, 17.5 - t * .25, 0, 4.9, -2, 44);
}, [], 'title'],
];
let acc = 0; const starts = scenes.map(s => { const a = acc; acc += s[0]; return a }); window.TOTAL = acc; window.STARTS = starts;

// ---------- overlay
const F = W / 1280;
function plate(txt, a, y, size, k = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${size * F}px Rubik`;
  const w = ctx.measureText(txt).width + 64 * F, h = size * 1.75 * F; ctx.translate(W / 2, y * F); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(24,28,58,.84)'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#f2b632'; ctx.fillRect(w / 2, -h / 2, 8 * F, h);
  ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 3 * F); ctx.restore();
}
function title(t) {
  const a = pr(t, .4, .8), k = back(a) || 0; if (a <= 0) return; ctx.save(); ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.translate(W / 2, 135 * F); ctx.scale(k, k); ctx.font = `900 ${100 * F}px Rubik`; ctx.lineJoin = 'round';
  const s = 'העולם של סבא דובי'; for (let i = 9; i > 0; i--) { ctx.fillStyle = '#7a3420'; ctx.strokeStyle = '#7a3420'; ctx.lineWidth = 14 * F; ctx.strokeText(s, 0, i * F) } ctx.lineWidth = 14 * F; ctx.strokeStyle = '#c9573b'; ctx.strokeText(s, 0, 0); ctx.fillStyle = '#fff3cf'; ctx.fillText(s, 0, 0); ctx.restore();
  const b = pr(t, 2.2, 2.6); if (b > 0) plate('סבא מוכן. ואתה?', b, 640, 44, L(.8, 1, back(b)));
}
const all = [clouds, sunBox, A, BL, N, man.g, sack, B, C, D, E, stars, saba.g, watch, prize, spark, key, wand, fence, ghost, gate, portal, house, hotel, ...few];
window.draw = T0 => {
  T = T0; let i = scenes.length - 1; while (i && T < starts[i]) i--; const [d, fn, caps, sp] = scenes[i], t = T - starts[i];
  all.forEach(o => o.visible = false); for (const r of [saba, man]) { r.b.rotation.set(0, 0, 0); r.b.position.set(0, 0, 0) } glow.color.set(0xffc850); glow.intensity = 0; window.MIX = 0; watch.scale.setScalar(.5); prize.scale.setScalar(1); fn(t);
  clouds.position.x = T * .35; R.render(S, cam); ctx.drawImage(R.domElement, 0, 0); if (MIX) { const a = MIX; fn(t, 1); R.render(S, cam); ctx.globalAlpha = a; ctx.drawImage(R.domElement, 0, 0); ctx.globalAlpha = 1 }
  for (const [a, b, s] of caps) if (t >= a && t <= b) { const q = Math.min(pr(t, a, a + .22), 1 - pr(t, b - .2, b)); plate(s, q, 640, 42, L(.92, 1, eo(pr(t, a, a + .25)))) }
  if (sp) title(t);
  // in/out: gold flash around time travel, dark dip elsewhere
  const flashIn = [4, 5, 9].includes(i), flashOut = [3, 4, 8].includes(i), fi = 1 - pr(t, 0, i ? .3 : .6), fo = pr(t, d - (sp ? .7 : .28), d);
  const veil = (c, a) => { if (a > 0) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1 } };
  veil(flashIn ? '#fff1c4' : '#181c3a', fi); veil(flashOut ? '#fff1c4' : '#181c3a', fo);
};
window.shot = (T, q = .92) => { draw(T); return out.toDataURL('image/jpeg', q).slice(23) };
await Promise.all([document.fonts.load('700 40px Rubik', 'שלום'), document.fonts.load('900 40px Rubik', 'שלום'), document.fonts.load('700 40px Rubik', '.!')]);
window.READY = true;
