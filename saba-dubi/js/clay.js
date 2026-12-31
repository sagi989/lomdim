// Plasticine toolkit: every object is a merged mesh of soft shapes sharing one clay material.
import * as THREE from 'three';

let seed = 11;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const pick = a => a[Math.floor(rnd() * a.length)];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u) };

// Thumb marks and smears, tileable
function bumpTexture() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, n, n);
  const wrap = f => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { x.save(); x.translate(dx, dy); f(); x.restore() } };
  for (let i = 0; i < 110; i++) {
    const px = rnd() * n, py = rnd() * n, r = 8 + rnd() * 34, v = rnd() > .5 ? 255 : 0, al = .07 + rnd() * .13;
    wrap(() => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${v},${v},${v},${al})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2) });
  }
  for (let i = 0; i < 14; i++) { // fingerprints
    const px = rnd() * n, py = rnd() * n, a = rnd() * 6;
    wrap(() => { x.strokeStyle = 'rgba(30,30,30,.13)'; x.lineWidth = 1; for (let k = 2; k < 9; k++) { x.beginPath(); x.ellipse(px, py, k * 1.7, k * 2.5, a, 0, 5); x.stroke() } });
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export const clayMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, bumpMap: bumpTexture(), bumpScale: 5 });

const sph = new THREE.SphereGeometry(1, 22, 16), sphLow = new THREE.SphereGeometry(1, 10, 8);
const cap = new THREE.CapsuleGeometry(1, 1, 6, 14), cyl = new THREE.CylinderGeometry(1, 1, 1, 22, 2);
const dome = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);

export function roundBox(w, h, d, r = .1, n = 5) {
  const g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, m = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3();
  r = Math.min(r, w / 2, h / 2, d / 2);
  // push the outer grid lines onto the rounding so the flat faces stay flat
  const snap = (x, half) => { const s = Math.sign(x), a = Math.abs(x) / half; return a > .99 ? x : s * a * (half - r) / ((n - 2) / n) };
  for (let i = 0; i < p.count; i++) {
    v.set(snap(p.getX(i), w / 2), snap(p.getY(i), h / 2), snap(p.getZ(i), d / 2));
    q.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r));
    v.sub(q); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(m, i); v.normalize();
    m.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r);
  }
  return g;
}

const M = new THREE.Matrix4(), N = new THREE.Matrix3(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), C = new THREE.Color();
export class Clay {
  constructor(uv = .55) { this.pos = []; this.nor = []; this.col = []; this.uvs = []; this.uv = uv }
  add(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Sc.set(sx, sy, sz)); N.getNormalMatrix(M);
    C.set(color); const tone = .95 + rnd() * .1, off = rnd(), base = this.pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      P.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(P.x, P.y, P.z);
      P.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(P.x, P.y, P.z);
      this.col.push(C.r * tone, C.g * tone, C.b * tone);
    }
    for (let f = base; f < base + p.count; f += 3) { // box-project the bump map per face
      let a = 0, b = 0, c = 0; for (let k = 0; k < 3; k++) { a += this.nor[(f + k) * 3]; b += this.nor[(f + k) * 3 + 1]; c += this.nor[(f + k) * 3 + 2] }
      a = Math.abs(a); b = Math.abs(b); c = Math.abs(c); const [u, w] = a > b && a > c ? [2, 1] : b > c ? [0, 2] : [0, 1];
      for (let k = 0; k < 3; k++) this.uvs.push(this.pos[(f + k) * 3 + u] * this.uv + off, this.pos[(f + k) * 3 + w] * this.uv + off);
    }
    return this;
  }
  ball(c, x, y, z, sx, sy = sx, sz = sx, ...r) { return this.add(sph, c, x, y, z, sx, sy, sz, ...r) }
  bead(c, x, y, z, sx, sy = sx, sz = sx, ...r) { return this.add(sphLow, c, x, y, z, sx, sy, sz, ...r) }
  dome(c, x, y, z, sx, sy, sz, ...r) { return this.add(dome, c, x, y, z, sx, sy, sz, ...r) }
  cyl(c, x, y, z, r, h, ...rot) { return this.add(cyl, c, x, y, z, r, h, r, ...rot) }
  box(c, x, y, z, w, h, d, r = .08, ...rot) { return this.add(roundBox(w, h, d, r), c, x, y, z, 1, 1, 1, ...rot) }
  // rolled "sausage" between two points
  rod(c, a, b, r, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CapsuleGeometry(r, len, 5, 12), p = g.attributes.position;
    if (r2 !== r) for (let i = 0; i < p.count; i++) { const k = lerp(1, r2 / r, clamp(p.getY(i) / len + .5)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return this.add(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1, 1, 1, e.x, e.y, e.z);
  }
  mesh(parent, mat = clayMat) {
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['uv', this.uvs, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; parent?.add(m); return m;
  }
}
export const group = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p?.add(g); return g };
