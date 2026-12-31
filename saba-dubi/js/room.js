// Inside the house: an open-front room, like a stop-motion set
import * as THREE from 'three';
import { Clay, group, pick, rnd } from './clay.js';
import { ITEMS, MODELS, ROOM } from './furniture.js';

export function buildRoom(S) {
  const g = group(S, ROOM.x, 0, 0), { w, d } = ROOM, k = new Clay(), wall = 0xe2cda2;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) k.box(pick([0xa87a50, 0x9e7048, 0xb3855a]), -w / 2 + (i + .5) * w / 12, -.08, -d / 2 + (j + .5) * d / 3, w / 12 - .02, .16, d / 3 - .02, .04);
  k.box(0x6b4832, 0, -.32, 0, w + .7, .34, d + .5, .1);
  k.box(wall, 0, 1.7, -d / 2 - .15, w + .6, 3.6, .3, .12).box(wall, -w / 2 - .15, 1.7, 0, .3, 3.6, d + .3, .12).box(wall, w / 2 + .15, 1.7, 0, .3, 3.6, d + .3, .12);
  k.box(0x7a5138, 0, .16, -d / 2 + .03, w, .26, .1, .04).box(0x7a5138, -w / 2 + .03, .16, 0, .1, .26, d, .04).box(0x7a5138, w / 2 - .03, .16, 0, .1, .26, d, .04);
  for (const s of [1, -1]) { const x = s * 2.1; k.box(0xf1e4c4, x, 2.1, -d / 2 + .03, 1.4, 1.4, .14, .05).box(0x9fd0da, x, 2.1, -d / 2 + .08, 1.15, 1.15, .1, .03).box(0xf1e4c4, x, 2.1, -d / 2 + .14, .09, 1.2, .06, .02).box(0xf1e4c4, x, 2.1, -d / 2 + .14, 1.2, .09, .06, .02); for (const q of [1, -1]) k.box(0xb35f49, x + q * .72, 2.12, -d / 2 + .16, .34, 1.6, .1, .05); k.rod(0x7a5138, [x - 1, 2.98, -d / 2 + .16], [x + 1, 2.98, -d / 2 + .16], .045) }
  k.mesh(g); g.visible = false;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false })); g.add(floor);
  const door = new Clay().box(0x2c7470, 0, .03, d / 2 - .3, 1.7, .08, .55, .04).box(0xe6c565, 0, .05, d / 2 - .3, 1.4, .08, .32, .03).mesh(g); door.castShadow = false;
  const items = {}; for (const id in ITEMS) { const o = group(g), c = new Clay(); MODELS[id](c); c.mesh(o); o.visible = false; o.userData.id = id; items[id] = o }
  return { g, floor, items, sync(st) { for (const id in items) { const p = st[id], o = items[id]; o.visible = !!p; if (p) { o.position.set(p.x, 0, p.z); o.rotation.y = p.r * Math.PI / 2 } } } };
}

// A face for the talking panel, taken from the 3D character
export function portrait(R, make) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, .1, 50); s.background = new THREE.Color(0xe3d3b6); s.add(new THREE.HemisphereLight(0xfff3dc, 0xb08a5c, 1.7)); const l = new THREE.DirectionalLight(0xffe3b4, 2.4); l.position.set(-3, 5, 6); s.add(l);
  const m = make(s), v = new THREE.Vector3(); s.updateMatrixWorld(true); m.h.getWorldPosition(v); c.position.set(.7, v.y + .4, 2.7); c.lookAt(0, v.y + .28, 0); const size = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
  R.setPixelRatio(1); R.setSize(240, 240, false); R.render(s, c); const out = R.domElement.toDataURL('image/jpeg', .88); R.setPixelRatio(pr); R.setSize(size.x, size.y, false); return out;
}

// Small pictures for the shop, taken from the real models
export function pictures(R) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 50), out = {}; s.background = new THREE.Color(0xf3dfb4);
  s.add(new THREE.HemisphereLight(0xfff3dc, 0xb08a5c, 1.9)); const l = new THREE.DirectionalLight(0xffe3b4, 2.4); l.position.set(-3, 6, 5); s.add(l);
  const size = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(200, 200, false);
  for (const id in ITEMS) { const k = new Clay(); MODELS[id](k); const m = k.mesh(s); m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere, f = b.radius / Math.sin(.262) * .98; c.position.set(b.center.x + f * .45, b.center.y + f * .5, b.center.z + f * .74); c.lookAt(b.center); R.render(s, c); out[id] = R.domElement.toDataURL('image/jpeg', .85); s.remove(m); m.geometry.dispose() }
  R.setPixelRatio(pr); R.setSize(size.x, size.y, false); return out;
}
