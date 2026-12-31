// The two plasticine characters, modelled after style/saba-dubi-plasticine.jpg
import { Clay, group, rnd, lerp } from './clay.js';

export const SABA = {
  leg: .62, hip: .19, legR: .2, torso: .78, w: .47, d: .4, belly: .1, arm: .66, armR: .135, head: [.36, .38, .34],
  skin: 0xe9aa80, blush: 0xe08a6c, hair: 0xf3efe6, shirt: 0xf1e4c4, vest: 0x2c7470, pants: 0x2c4069, shoes: 0x74402a, kippah: 0x27437c, bald: true, beard: .4, watch: true, knit: true
};
export const MAN = {
  leg: .92, hip: .16, legR: .16, torso: .92, w: .36, d: .27, belly: 0, arm: .86, armR: .115, head: [.29, .37, .3],
  skin: 0xd2a07e, blush: 0xc4836a, hair: 0x6e4e3a, shirt: 0xcdbb90, coat: 0x9a8c74, pants: 0x7d7467, shoes: 0x5a4030, kippah: 0x4a2c24, beard: .27, sack: true, sad: true
};

// The man with the wand
export const WIZ = {
  leg: .8, hip: .16, legR: .17, torso: .95, w: .4, d: .3, belly: .02, arm: .84, armR: .125, head: [.31, .36, .31],
  skin: 0xdba47c, blush: 0xcf8566, hair: 0x9c978f, shirt: 0xf1e4c4, coat: 0x4d5a94, trim: 0xd9a62c, pants: 0x3a3f5c, shoes: 0x3b2c26, kippah: 0x2b2f52, beard: .3
};

export function person(parent, o) {
  const g = group(parent), b = group(g), r = { g, b, o };
  const leg = s => {
    const l = group(b, s * o.hip, o.leg + .06, 0), k = new Clay();
    k.rod(o.pants, [0, -.02, 0], [0, -o.leg + .2, 0], o.legR, o.legR * .88);
    k.ball(o.pants, 0, -o.leg + .14, 0, o.legR * 1.02, .07, o.legR * 1.02);
    k.ball(o.shoes, 0, -o.leg + .04, .07, .165, .11, .25).box(0x3f2a1e, 0, -o.leg - .035, .07, .3, .055, .46, .025);
    for (const z of [.1, .17]) k.rod(0x4a2b1c, [-.06, -o.leg + .135 - (z - .1) * .5, z], [.06, -o.leg + .135 - (z - .1) * .5, z], .013);
    if (o.sack) k.box(0x9c6a48, s * .03, -.42, o.legR * .85, .15, .17, .05, .02, 0, 0, .1);
    k.mesh(l); return l;
  };
  r.lL = leg(1); r.lR = leg(-1);
  const t = r.t = group(b, 0, o.leg, 0); r.hip = o.leg;
  {
    const k = new Clay(), h = o.torso;
    k.ball(o.pants, 0, .06, 0, o.w * .86, .2, o.d * .92);
    const main = o.vest || o.coat;
    k.ball(main, 0, h * .42, .02, o.w, h * .5, o.d + o.belly * .5);
    k.ball(main, 0, h * .72, 0, o.w * .84, h * .32, o.d * .85);
    if (o.vest) {
      k.ball(o.shirt, 0, h * .93, .11, .15, .17, .2);
      k.rod(0x1f5855, [0, h * .72, o.d * .98], [0, h * .1, o.d * 1.08], .012);
      for (const y of [.52, .34, .17]) k.bead(0x5a3a28, .05, h * y, o.d + o.belly * .5 + .015 - Math.abs(y - .4) * .08, .032, .032, .02);
      k.box(0x246360, .25, h * .34, o.d * .86, .16, .03, .05, .012, 0, .5, 0);
    }
    if (o.coat) {
      k.cyl(o.coat, 0, .02, 0, 1, .34); // flared hem, squashed below
      const n = k.pos.length; for (let i = n - 22 * 0 - 3; i >= 0; i -= 3) { if (Math.abs(k.pos[i]) > .5 || Math.abs(k.pos[i + 2]) > .5) { k.pos[i] *= o.w * 1.02; k.pos[i + 2] *= o.d * 1.12 } }
      k.ball(o.shirt, 0, h * .84, .12, .13, .2, .14);
      k.box(o.trim || 0x8a7d67, -.1, h * .76, o.d * .84, .1, .34, .05, .02, -.15, -.2, .3).box(o.trim || 0x8a7d67, .1, h * .76, o.d * .84, .1, .34, .05, .02, -.15, .2, -.3);
      for (const y of [.5, .3]) k.bead(0x5b4634, .03, h * y, o.d + .02, .032, .032, .02);
      k.box(o.trim || 0x8c7f69, .2, h * .2, o.d * .88, .17, .18, .05, .02, 0, .35, 0); if (o.sack) k.box(0xa35c42, -.2, h * .46, o.d * .84, .13, .17, .05, .02, 0, -.4, .1);
    }
    if (o.watch) { // the great-grandfather's watch, on its chain
      for (let i = 0; i < 8; i++) { const u = i / 7; k.bead(0xd9a62c, lerp(.06, .27, u), h * .36 - Math.sin(u * Math.PI) * .09, lerp(o.d + .07, o.d * .87, u * u), .02) }
      k.cyl(0xd9a62c, .29, h * .27, o.d * .88, .085, .04, Math.PI / 2, 0, -.55).cyl(0xf6e7b4, .3, h * .27, o.d * .9, .064, .04, Math.PI / 2, 0, -.55);
    }
    if (o.sack) {
      k.ball(0xb99a68, -.12, h * .45, -.42, .33, .42, .27).ball(0xa58555, -.12, h * .84, -.4, .27, .06, .22);
      k.box(0xb5452f, -.22, h * .98, -.4, .22, .16, .2, .03, .2, .3, .3).box(0xc2513a, .02, h * .96, -.38, .2, .22, .16, .03, -.2, .1, -.3);
      k.rod(0xcbb083, [-.2, h * .95, -.2], [-.26, h * .98, .06], .03).rod(0xcbb083, [-.26, h * .98, .06], [-.2, h * .55, o.d * .92], .03);
    }
    k.mesh(t);
  }
  const arm = s => {
    const a = group(t, s * (o.w * .84), o.torso * .84, 0), k = new Clay(), sl = o.coat || o.shirt, up = o.arm * .48;
    k.rod(sl, [0, 0, 0], [s * .06, -up, 0], o.armR * 1.12, o.armR);
    const e = group(a, s * .06, -up, 0), q = new Clay(), lo = o.arm * .4;
    q.rod(o.coat ? sl : o.skin, [0, 0, 0], [0, -lo, .02], o.armR * .92, o.armR * .72);
    q.ball(sl, 0, o.coat ? -lo : -.05, .01, o.armR * 1.08, .05, o.armR * 1.08);
    q.ball(o.skin, 0, -lo - .1, .03, .085, .11, .1); for (let i = 0; i < 4; i++) q.rod(o.skin, [0, -lo - .15, .085 - i * .042], [-s * .02, -lo - .23, .08 - i * .038], .026);
    q.rod(o.skin, [0, -lo - .07, .1], [-s * .03, -lo - .15, .15], .028);
    k.mesh(a); q.mesh(e); return [a, e, group(e, 0, -lo - .2, .06)];
  };
  [r.aL, r.eL, r.hL] = arm(1);[r.aR, r.eR, r.hR] = arm(-1);

  const h = r.h = group(t, 0, o.torso + .06, .02), [hx, hy, hz] = o.head, cy = hy * .92;
  {
    const k = new Clay();
    k.ball(o.skin, 0, .0, 0, .12, .16, .12).ball(o.skin, 0, cy, 0, hx, hy, hz).ball(o.skin, 0, cy - hy * .35, .03, hx * .92, hy * .6, hz * .92);
    k.ball(o.skin, 0, cy - .03, hz + .04, o.coat ? .06 : .092, o.coat ? .1 : .085, .085); // nose
    for (const s of [1, -1]) {
      k.ball(o.skin, s * (hx + .02), cy - .02, -.02, .05, .1, .075).ball(o.blush, s * (hx + .045), cy - .02, .005, .025, .06, .045);
      k.ball(o.blush, s * hx * .56, cy - .1, hz * .8, .085, .07, .05);
      const n = 13; // hair around the sides and back
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
        const a = lerp(1.45, 3.1, i / (n - 1)), y = cy + lerp(.17, -.16, j / 2);
        k.bead(o.hair, s * Math.sin(a) * (hx + .015), y + rnd() * .03, Math.cos(a) * (hz + .02), .055, .1, .055, .2, 0, s * (.2 + rnd() * .3));
      }
      if (!o.bald) for (let i = 0; i < 5; i++) k.bead(o.hair, s * (.03 + i * .055), cy + hy * .72 - i * .025, hz * .74 - i * .03, .042, .09, .045, -.6, 0, s * (.35 + i * .12));
    }
    const rows = 5; for (let j = 0; j < rows; j++) { // beard: rolled strands, row under row
      const cnt = 11 - j; for (let i = 0; i < cnt; i++) {
        const u = i / (cnt - 1) * 2 - 1, a = u * lerp(1.5, .75, j / (rows - 1)), rr = lerp(1.03, .72, j / (rows - 1));
        k.bead(o.hair, Math.sin(a) * hx * rr, cy - .13 - j * o.beard * .21 - (1 - Math.abs(u)) * .09 - (j < 2 && Math.abs(u) < .3 ? .07 : 0), Math.cos(a) * hz * rr + .035, .056, .105, .058, -.12, 0, -u * .3 + (rnd() - .5) * .3);
      }
    }
    k.ball(o.hair, 0, cy - .3 - o.beard * .3, hz * .35, hx * .72, o.beard * .62, hz * .62);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) k.bead(o.hair, s * (.035 + i * .05), cy - .115 - i * i * .007, hz + .045 - i * .022, .047, .034, .036, 0, 0, -s * (.15 + i * .12));
    k.dome(o.kippah, 0, cy + hy * (!o.bald ? .72 : .6), -.03, hx * (!o.bald ? .98 : .84), hy * .52, hz * (!o.bald ? 1 : .88), -.1);
    k.add(ring, o.kippah, 0, cy + hy * (!o.bald ? .73 : .61), -.03, hx * (!o.bald ? .97 : .82), hz * (!o.bald ? 1 : .86), .25, Math.PI / 2 - .1);
    if (o.knit) for (let i = 1; i < 6; i++) { const a = i * .26, y = Math.cos(a), q = Math.sin(a); k.add(ring, i % 2 ? 0x35559a : o.kippah, 0, cy + hy * .6 + y * hy * .52, -.03 - y * .02, q * hx * .85, q * hz * .89, .3, Math.PI / 2 - .1) }
    k.mesh(h);
  }
  r.mouth = group(h, 0, cy - .2, hz + .075); new Clay().ball(0xb5604f, 0, 0, -.008, .088, .05, .03).ball(0x4d1c1a, 0, .004, .006, .07, .034, .03).ball(0xc9675a, 0, -.016, .018, .042, .014, .02).mesh(r.mouth);
  r.eyes = []; r.brows = [];
  for (const s of [1, -1]) {
    const e = group(h, s * .125, cy + .075, hz * .9); new Clay().ball(0xfffaf0, 0, 0, 0, .056, o.sad ? .05 : .06, .045).ball(0x1c1512, -s * .006, -.002, .024, .04, .043, .03).bead(0xffffff, .012, .018, .054, .011).mesh(e); r.eyes.push(e);
    const w = group(h, s * .13, cy + .19, hz * .88); new Clay().rod(o.hair, [-s * .065, o.sad ? .022 : 0, .02], [s * .075, o.sad ? -.025 : -.005, -.01], .03, .022).mesh(w); r.brows.push(w);
  }
  r.pose = k => pose(r, k); r.pose({}); return r;
}
import { TorusGeometry } from 'three';
const ring = new TorusGeometry(1, .035, 8, 28);

function pose(r, k) {
  const d = { aL: 0, aR: 0, oL: .16, oR: .16, eL: -.35, eR: -.35, lL: 0, lR: 0, tilt: 0, lean: 0, hx: 0, hy: 0, hz: 0, y: 0, brow: 0, talk: 0, blink: 0, ...k };
  r.aL.rotation.set(d.aL, 0, d.oL); r.aR.rotation.set(d.aR, 0, -d.oR); r.eL.rotation.x = d.eL; r.eR.rotation.x = d.eR;
  r.lL.rotation.x = d.lL; r.lR.rotation.x = d.lR; r.t.rotation.set(d.lean, 0, d.tilt); r.h.rotation.set(d.hx, d.hy, d.hz); r.b.position.y = d.y;
  r.eyes.forEach(e => e.scale.y = d.blink ? .12 : 1); r.brows.forEach(b => b.position.y = r.o.head[1] * .92 + .19 + d.brow);
  r.mouth.scale.set((r.o.sad ? .75 : 1) + d.talk * .1, (r.o.sad ? .5 : .85) + d.talk * .8, 1);
}
export const walkPose = (t, s = 1) => { const a = Math.sin(t * 9.5); return { lL: a * .72 * s, lR: -a * .72 * s, aL: -a * .65 * s, aR: a * .65 * s, lean: .07 * s, tilt: a * .05, y: Math.abs(Math.cos(t * 9.5)) * .055 * s, hz: -a * .04 } };
export const idlePose = t => ({ lean: Math.sin(t * 1.7) * .018, hy: Math.sin(t * .6) * .25, hz: Math.sin(t * .9) * .035, aL: Math.sin(t * 1.7) * .04, aR: -Math.sin(t * 1.7) * .04, blink: t % 3.4 > 3.25 });
