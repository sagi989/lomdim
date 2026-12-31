// Furniture sold by the man (5 coins each, the child's own price), and the room it goes in.
export const ITEM_PRICE = 5;
// w,d: floor size. x,z,r: where it first stands. Models face +z and stand on y=0.
export const ITEMS = {
  bed: { name: 'מיטה', w: 1.7, d: 2.7, x: -2.9, z: -1.4, r: 0 },
  table: { name: 'שולחן', w: 1.9, d: 1.2, x: 1.2, z: .3, r: 0 },
  chair: { name: 'כיסא', w: .8, d: .8, x: 1.2, z: 1.6, r: 2 },
  shelf: { name: 'ארון ספרים', w: 1.7, d: .6, x: .2, z: -2.5, r: 0 },
  rug: { name: 'שטיח', w: 2.8, d: 1.9, x: -.9, z: .9, r: 0, flat: true },
  lamp: { name: 'מנורה', w: .7, d: .7, x: -1.5, z: -2.4, r: 0 },
  stove: { name: 'תנור', w: 1.1, d: .9, x: 3.1, z: -2.3, r: 0 },
  plant: { name: 'עציץ', w: .7, d: .7, x: 3.3, z: 1.9, r: 0 }
};
export const ROOM = { x: 300, w: 8, d: 6 };
const wood = 0x8a5f43, dark = 0x6b4832;
export const MODELS = {
  bed(k) { k.box(wood, 0, .35, 0, 1.6, .3, 2.55, .08).box(dark, 0, .75, -1.25, 1.65, 1.3, .16, .08).box(dark, 0, .5, 1.25, 1.65, .75, .14, .07); for (const s of [1, -1]) k.ball(dark, s * .74, 1.45, -1.25, .12); k.box(0xf3ead6, 0, .6, 0, 1.45, .28, 2.35, .13).box(0x3f7f86, 0, .68, .42, 1.55, .26, 1.6, .12).box(0xe6c565, 0, .72, -.3, 1.56, .22, .28, .1).ball(0xffffff, 0, .84, -.85, .55, .16, .28) },
  table(k) { k.box(wood, 0, .95, 0, 1.85, .14, 1.15, .06); for (const x of [1, -1]) for (const z of [1, -1]) k.rod(dark, [x * .76, .05, z * .42], [x * .72, .9, z * .4], .08); k.cyl(0xf1e4c4, -.35, 1.05, .1, .26, .05).ball(0xb8743a, -.35, 1.13, .1, .2, .11, .13).cyl(0x3f7f86, .4, 1.13, -.1, .1, .2).add(cup(), 0x3f7f86, .51, 1.13, -.1) },
  chair(k) { k.box(wood, 0, .55, 0, .7, .11, .7, .05); for (const x of [1, -1]) { k.rod(dark, [x * .27, .04, .27], [x * .27, .5, .27], .055).rod(dark, [x * .27, .04, -.28], [x * .27, 1.35, -.32], .055) } for (const y of [.85, 1.18]) k.box(wood, 0, y, -.3, .62, .16, .08, .035); k.ball(0xb35f49, 0, .64, 0, .3, .07, .3) },
  shelf(k) { k.box(dark, 0, 1.25, -.22, 1.65, 2.5, .1, .04); for (const s of [1, -1]) k.box(wood, s * .8, 1.25, 0, .11, 2.5, .55, .04); for (let i = 0; i < 4; i++) k.box(wood, 0, .08 + i * .8, 0, 1.6, .1, .55, .04); const c = [0xa9523e, 0x3f7f86, 0xe0b24a, 0x5f8f4a, 0x74588f, 0x35559a]; for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { if (i === 1 && j > 4) continue; const h = .48 + ((i * 5 + j * 3) % 4) * .045; k.box(c[(i * 2 + j) % 6], -.62 + j * .19, .13 + i * .8 + h / 2, .02, .16, h, .36, .03, 0, 0, i === 1 && j === 4 ? -.16 : 0) } k.ball(0xd9a62c, .52, 1.08, .02, .15) },
  rug(k) { k.cyl(0x9c4836, 0, .02, 0, 1, .05); squash(k, 1.4, .95); const n = k.pos.length; k.cyl(0xe6c565, 0, .035, 0, .8, .05); squash(k, 1.4, .95, n); const m = k.pos.length; k.cyl(0x3f7f86, 0, .05, 0, .55, .05); squash(k, 1.4, .95, m) },
  lamp(k) { k.cyl(dark, 0, .05, 0, .3, .1).rod(wood, [0, .1, 0], [0, 1.6, 0], .055).cyl(0xf6dfa0, 0, 1.85, 0, .34, .5).cyl(0xb35f49, 0, 1.61, 0, .36, .06).cyl(0xb35f49, 0, 2.1, 0, .36, .06) },
  stove(k) { k.box(0x5b5c60, 0, .6, 0, 1.05, 1, .85, .1).box(0x434448, 0, 1.14, 0, 1.12, .12, .92, .05).box(0x3a3532, 0, .6, .42, .62, .5, .06, .05).ball(0xe8842c, 0, .55, .44, .2, .15, .03).ball(0xf5c84a, 0, .52, .455, .1, .1, .03).cyl(0x5b5c60, .28, 2, -.2, .13, 1.7).cyl(0xa9523e, -.2, 1.32, .08, .24, .26).ball(0x7d3b2c, -.2, 1.46, .08, .2, .06, .2); for (const x of [1, -1]) k.ball(0x434448, x * .4, .08, .25, .1).ball(0x434448, x * .4, .08, -.25, .1) },
  plant(k) { k.cyl(0xb35f49, 0, .22, 0, .26, .44).cyl(0xc4745d, 0, .44, 0, .3, .1).cyl(0x5a3f2c, 0, .49, 0, .24, .04); for (let i = 0; i < 8; i++) { const a = i * .785, h = 1 + (i % 3) * .2; k.rod(0x4f8a3a, [0, .5, 0], [Math.cos(a) * .2, h - .1, Math.sin(a) * .2], .025).ball(i % 2 ? 0x5f9444 : 0x74a852, Math.cos(a) * .27, h, Math.sin(a) * .27, .16, .24, .1, 0, -a, -.5) } }
};
import { TorusGeometry } from 'three';
const cup = () => new TorusGeometry(.06, .02, 6, 14);
const squash = (k, sx, sz, from = 0) => { for (let i = from; i < k.pos.length; i += 3) { k.pos[i] *= sx; k.pos[i + 2] *= sz } };
// Footprint after r quarter turns; do two placed items overlap?
export const foot = (id, r) => { const i = ITEMS[id]; return r % 2 ? [i.d, i.w] : [i.w, i.d] };
export function fits(id, p, items) {
  const [w, d] = foot(id, p.r); if (Math.abs(p.x) + w / 2 > ROOM.w / 2 || Math.abs(p.z) + d / 2 > ROOM.d / 2) return false;
  if (ITEMS[id].flat) return true;
  return Object.entries(items).every(([k, q]) => { if (k === id || ITEMS[k].flat) return true; const [a, b] = foot(k, q.r); return Math.abs(p.x - q.x) >= (w + a) / 2 - .05 || Math.abs(p.z - q.z) >= (d + b) / 2 - .05 });
}
// A free spot for something new: its usual place, or the nearest clear one
export function freeSpot(id, items) {
  const i = ITEMS[id]; let best = null;
  for (const r of [i.r, (i.r + 1) % 4]) for (const p of [{ x: i.x, z: i.z, r }, ...Array.from({ length: 33 * 25 }, (_, n) => ({ x: -4 + (n % 33) * .25, z: -3 + Math.floor(n / 33) * .25, r }))]) if (fits(id, p, items)) { const d = Math.hypot(p.x - i.x, p.z - i.z) + (r === i.r ? 0 : 1); if (!best || d < best.d) best = { d, p } }
  return best?.p || { x: i.x, z: i.z, r: i.r };
}
