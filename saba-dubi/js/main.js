import * as THREE from 'three';
import { clamp, lerp, smooth, rnd, group } from './clay.js';
import { person, SABA, MAN, walkPose, idlePose } from './people.js';
import { buildWorld, SPOTS, PLOT, PILE, HOUSE_BRICKS, R_WALK, SKY, solids, coin } from './world.js';
import { makeTask, record, newTopic } from './tasks.js';
import { sfx, wake, setSound } from './sound.js';

const BRICK_PRICE = 1, TASK_PAY = 1, FOUND_BRICKS = 3;
const BR = 'לְבֵנִים', BR1 = 'לְבֵנָה';
const KEY = 'saba-dubi-1', $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- progress (this browser only; the cloud save belongs to stage 2)
const blank = () => ({ step: 'pile', coins: 0, held: 0, placed: 0, solved: 0, last: '', topics: { add: newTopic(), mul: newTopic(), div: newTopic() } });
let st = blank(), saved = false;
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.topics?.div && s.placed <= HOUSE_BRICKS) { st = s; saved = true } } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)) } catch { } };

// ---------- scene
let R; try { R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }) } catch { $('start').textContent = 'אי אפשר להתחיל'; $('err').textContent = 'הדפדפן לא מצליח להציג תלת-ממד. כדאי לנסות בכרום מעודכן.'; throw new Error('no webgl') }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .1, 200), W = buildWorld(S);
const saba = person(S, SABA), man = person(S, MAN); man.g.visible = false; man.g.scale.setScalar(1.04);
{ const hit = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 3, 8).translate(0, 1.5, 0), new THREE.MeshBasicMaterial({ visible: false })); man.g.add(hit) } // easy to click
const flying = coin(S, .32); flying.visible = false;
const target = new THREE.Mesh(new THREE.TorusGeometry(.38, .05, 8, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1c4 })); target.visible = false; S.add(target);
const conf = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshStandardMaterial({ roughness: .7 }), 140), cf = []; conf.visible = false; conf.frustumCulled = false; S.add(conf);
for (let i = 0; i < 140; i++) { cf.push([rnd() * 6.28, 1.5 + rnd() * 5, 4 + rnd() * 6, rnd()]); conf.setColorAt(i, new THREE.Color([0xe0604c, 0xf0c33c, 0x1d7c78, 0x86b356, 0x9c6cc4][i % 5])) }
const resize = () => { R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }; addEventListener('resize', resize); resize();

// ---------- state of play
const me = { x: 0, z: 7, dir: Math.PI, speed: 0 }, him = { x: 20, z: 5, dir: 0, moving: false, talk: false };
const MAN_AT = { x: 5.6, z: -.4 }; solids.push([MAN_AT.x, MAN_AT.z, .6]); const manSolid = solids.at(-1);
const keys = new Set(); let yaw = 0, pitch = .3, dist = 8.5, walkTo = null, near = null, mode = 'title', busy = false, T = 0, cine = null, partyAt = -1, stepAt = 0, gesture = 0;
const wait = s => new Promise(r => { const at = T + s; waits.push([at, r]) }), waits = [];

function hud() {
  for (const [id, v] of [['coins', st.coins], ['bricks', st.held]]) if ($(id).textContent !== String(v)) { $(id).textContent = v; const p = $(id).parentElement; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump') }
  const left = HOUSE_BRICKS - st.placed;
  $('goal').textContent = st.step === 'pile' ? `ליד המגרש יש ערימת ${BR}. לך לקחת אותן`
    : st.step === 'first' ? `לך למגרש המגודר והנח את ה${BR}`
      : st.step === 'meet' ? 'מישהו מגיע. לך לדבר איתו'
        : st.step === 'done' ? 'הבית הראשון עומד! אפשר להמשיך לפתור ולאסוף מטבעות'
          : st.held ? `לבית חסרות עוד ${left} ${BR}. לך להניח את מה שיש לך`
            : st.coins ? `לך אל האיש וקנה ${BR}. לבית חסרות עוד ${left}`
              : `חפש מטבע מסתובב ופתור שם משימה. לבית חסרות עוד ${left} ${BR}`;
  if (left === 1 && st.step === 'work') $('goal').textContent = st.held ? `עוד ${BR1} אחת והבית מוכן! לך להניח אותה` : st.coins ? `חסרה רק ${BR1} אחת. לך לקנות אותה` : `חסרה רק ${BR1} אחת! פתור עוד משימה`;
  W.pile.visible = st.step === 'pile'; W.pegs.visible = st.step !== 'done'; W.house.showGhost = st.held > 0; save();
}
let toastId; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastId); toastId = setTimeout(() => $('toast').classList.remove('on'), 2600) };

// ---------- dialogue
function panel(who) { mode = 'panel'; keys.clear(); walkTo = null; $('prompt').hidden = true; $('panel').hidden = false; $('who').textContent = who === 'man' ? 'האיש עם השק' : 'סבא דובי'; $('face').src = `img/face-${who}.jpg`; him.talk = who === 'man'; $('text').replaceChildren(); $('actions').replaceChildren() }
function closePanel() { $('panel').hidden = true; him.talk = false; mode = 'play'; $('view').focus({ preventScroll: true }) }
const button = (label, fn, main) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (main) b.className = 'main'; b.onclick = fn; return b };
// options: [label, value]; the first is the main one, the last is what Escape chooses
const ask = (who, text, options) => new Promise(res => {
  panel(who); $('text').textContent = text; const end = v => { escape = null; closePanel(); res(v) };
  $('actions').append(...options.map(([l, v], i) => button(l, () => end(v), !i))); $('actions').firstChild.focus(); escape = () => end(options.at(-1)[1]);
});
let escape = null;

// ---------- tasks
const free = t => st.step === 'work' || st.step === 'done' ? st.last !== t : false;
async function task(topic) {
  const s = st.topics[topic], t = makeTask(topic, s.level); let misses = 0;
  const ok = await new Promise(res => {
    panel('saba'); $('who').textContent = `משימה ליד ${SPOTS[topic].name.replace(/^ה/, 'ה')}`;
    const q = document.createElement('p'); q.innerHTML = t.q; $('text').append(q);
    const f = document.createElement('form'), i = document.createElement('input'), go = button('בדיקה', null, true), out = button('אחר כך', () => end(false)), pad = document.createElement('div');
    i.inputMode = 'numeric'; i.autocomplete = 'off'; i.maxLength = 4; i.dir = 'ltr'; i.setAttribute('aria-label', 'התשובה שלך'); i.oninput = () => i.value = i.value.replace(/\D/g, ''); go.type = 'submit'; pad.className = 'keys';
    for (const k of ['1', '2', '3', '4', '5', '⌫', '6', '7', '8', '9', '0']) { const b = button(k, () => { i.value = k === '⌫' ? i.value.slice(0, -1) : (i.value + k).slice(0, 4); }); if (k === '⌫') b.setAttribute('aria-label', 'מחיקה'); pad.append(b) }
    const end = v => { escape = null; closePanel(); res(v) }; escape = () => end(false);
    f.append(i, go, out, pad); $('actions').append(f); i.focus();
    f.onsubmit = e => {
      e.preventDefault(); if (!i.value) return i.focus();
      if (+i.value === t.ans) return end(true);
      sfx.hint(); const h = document.createElement('div'); h.className = 'hint'; h.innerHTML = `${['עוד לא. הנה רמז: ', 'כמעט. עוד רמז: ', 'בוא נראה יחד: '][Math.min(misses, 2)]}${t.h[Math.min(misses, 2)]}`;
      if (misses === 0 && t.dots) { const d = document.createElement('div'); d.className = 'dots'; for (let a = 0; a < t.dots[0]; a++) { const g = document.createElement('span'); for (let b = 0; b < t.dots[1]; b++) g.append(document.createElement('i')); d.append(g) } h.append(d) }
      $('text').querySelector('.hint')?.remove(); $('text').append(h); misses++; i.value = ''; i.focus();
    };
  });
  if (!ok) { if (misses) { record(s, false); save() } return }
  record(s, !misses); st.last = topic; st.solved++; st.coins += TASK_PAY; sfx.coin(); flyCoin(); toast(misses ? 'לא ויתרת, והצלחת! קיבלת מטבע' : 'נכון! קיבלת מטבע'); hud();
}
let fly = -1; const flyCoin = () => { fly = T };

// ---------- the man, the shop, the building
async function talkMan() {
  if (st.step === 'meet') {
    await ask('man', 'שלום לך! ראיתי מרחוק שמישהו בונה כאן. כבר שנים שאף אחד לא בנה במושב הזה.', [['מי אתה?', 1]]);
    await ask('saba', `אני סבא דובי. התעוררתי כאן ואני לא יודע איך הגעתי. התחלתי לבנות בית, אבל נגמרו לי ה${BR}.`, [['המשך', 1]]);
    await ask('man', `בשק שלי יש ${BR}! כל ${BR1} עולה מטבע אחד. מטבעות מקבלים כשפותרים משימות: ליד הבאר, ליד הלול וליד ערוגת הירק.`, [['אני יוצא לדרך!', 1]]);
    st.step = 'work'; hud(); return;
  }
  const need = HOUSE_BRICKS - st.placed - st.held;
  if (st.step === 'done') return void await ask('man', 'איזה בית יפה! חיכיתי שנים לראות כאן בית חדש. המושב מתחיל לחזור לחיים.', [['תודה!', 0]]);
  if (!need) return void await ask('man', `יש לך כבר את כל ה${BR} שחסרות לבית. לך להניח אותן!`, [['הולך לבנות', 0]]);
  if (!st.coins) return void await ask('man', 'אין לך מטבעות כרגע. תפתור משימה במקום שמעליו מסתובב מטבע, ותחזור אליי.', [['בסדר', 0]]);
  const all = Math.min(need, Math.floor(st.coins / BRICK_PRICE)), opts = all > 1 ? [[`לקנות ${all} ${BR}`, all], [`לקנות ${BR1} אחת`, 1]] : [[`לקנות ${BR1} אחת`, 1]];
  const n = await ask('man', `${BR1} אחת עולה מטבע אחד. יש לך ${st.coins === 1 ? 'מטבע אחד' : st.coins + ' מטבעות'}. כמה תרצה?`, [...opts, ['לא עכשיו', 0]]);
  if (n) { st.coins -= n * BRICK_PRICE; st.held += n; sfx.pop(); gesture = T; toast(n > 1 ? `קנית ${n} ${BR}` : `קנית ${BR1} אחת`); hud() }
}
async function place() {
  if (busy || !st.held) return; busy = true; face(PLOT); gesture = T; st.held--; st.placed++; W.house.place(); hud(); setTimeout(sfx.brick, 330); await wait(.62); busy = false;
  if (st.step === 'first' && !st.held) return manArrives();
  if (st.placed === HOUSE_BRICKS) finish();
}
async function manArrives() {
  mode = 'cine'; $('goal').textContent = ''; await wait(.4); await ask('saba', `אוי, נגמרו ה${BR}! ואיפה אמצא כאן עוד?`, [['רגע, מי זה שם?', 1]]);
  mode = 'cine'; man.g.visible = true; him.x = 21; him.z = 4; him.moving = true; const t0 = T;
  cine = () => { const u = clamp((T - t0) / 5); him.x = lerp(21, MAN_AT.x, u); him.z = lerp(4, MAN_AT.z, u); him.dir = Math.atan2(MAN_AT.x - 21, MAN_AT.z - 4); face(him); return [lerp(9, 3.6, smooth(u)), lerp(3.2, 2.2, u), lerp(8, 5.4, smooth(u)), him.x - lerp(3, .8, u), 1.3, him.z] };
  await wait(5.1); him.moving = false; st.step = 'meet'; await wait(.6); cine = null; mode = 'play'; hud();
}
async function finish() {
  mode = 'cine'; st.step = 'done'; hud(); $('goal').textContent = 'הבית הראשון של המושב!'; W.house.finish(); sfx.win(); partyAt = T + 2.2; const t0 = T;
  me.x = 1.6; me.z = .4; me.dir = .15; him.x = 3.6; him.z = .2; him.dir = -.1; manSolid[0] = him.x; manSolid[1] = him.z;
  cine = () => { const a = calm ? .35 : lerp(-.75, .55, smooth((T - t0) / 9)); return [Math.sin(a) * 13, 4.6, PLOT.z + 2 + Math.cos(a) * 13, .8, 2.1, PLOT.z + 2] };
  await wait(9.2); await ask('saba', `יש לי בית! בניתי אותו לבד, ${BR1} אחרי ${BR1}. מעניין מה עוד נבנה במושב הזה...`, [['איזה יופי!', 1]]); cine = null; mode = 'play'; yaw = .3; hud();
}

// ---------- what is close enough to use
const manHere = () => man.g.visible && !him.moving;
function options() {
  const d = (p, r) => Math.hypot(me.x - p.x, me.z - p.z) < r, o = [];
  if (st.step === 'pile' && d(PILE, 2.4)) o.push([PILE, `לקחת את ה${BR}`, () => { st.held = FOUND_BRICKS; st.step = 'first'; sfx.pop(); gesture = T; hud() }]);
  if (st.held && d(PLOT, 5.4)) o.push([PLOT, `להניח ${BR1}`, place]);
  if (manHere() && d(him, 2.9)) o.push([him, 'לדבר עם האיש', () => { face(him); him.dir = Math.atan2(me.x - him.x, me.z - him.z); talkMan() }]);
  for (const t in SPOTS) if (d(SPOTS[t], 3.7)) o.push([SPOTS[t], free(t) ? SPOTS[t].act : st.step === 'work' || st.step === 'done' ? 'כאן סיימת בינתיים. לך למקום אחר' : '', free(t) ? () => { face(SPOTS[t]); task(t) } : null]);
  return o.filter(x => x[1]).sort((a, b) => !!b[2] - !!a[2] || Math.hypot(me.x - a[0].x, me.z - a[0].z) - Math.hypot(me.x - b[0].x, me.z - b[0].z));
}
function face(p) { me.dir = Math.atan2(p.x - me.x, p.z - me.z) }
const act = () => { if (mode === 'play' && !busy && near?.[2]) { walkTo = null; near[2]() } };
$('prompt').onclick = act;

// ---------- keyboard and mouse
const MOVE = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (mode === 'film') skip(); else escape?.(); return }
  if (mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (MOVE[e.code]) { keys.add(MOVE[e.code]); walkTo = null; e.preventDefault() }
  else if (!e.repeat && (e.code === 'KeyE' || ((e.code === 'Space' || e.code === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)))) { e.preventDefault(); act() }
});
addEventListener('keyup', e => keys.delete(MOVE[e.code])); addEventListener('blur', () => keys.clear());
const view = $('view'), ray = new THREE.Raycaster(), m2 = new THREE.Vector2(); view.tabIndex = -1; let drag = null;
view.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, far: false }; view.setPointerCapture(e.pointerId) });
view.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.far && Math.hypot(dx, dy) < 6) return; drag.far = true; yaw -= dx * .006; pitch = clamp(pitch + dy * .004, .08, 1.1); drag.x = e.clientX; drag.y = e.clientY });
view.addEventListener('pointercancel', () => drag = null);
view.addEventListener('pointerup', e => {
  const click = drag && !drag.far; drag = null; if (!click || mode !== 'play') return; view.focus({ preventScroll: true });
  ray.setFromCamera(m2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
  const things = [...Object.entries(SPOTS).map(([t, p]) => [W.spots[t], p]), [W.house.g, PLOT], [W.pile, PILE], ...(manHere() ? [[man.g, him]] : [])];
  let best = null; for (const [o, p] of things) if (o.visible) { const h = ray.intersectObject(o, true).find(h => h.object.visible); if (h && (!best || h.distance < best.d)) best = { d: h.distance, p } }
  const g = ray.intersectObject(W.ground)[0]; if (!best && g) for (const [o, p] of things) if (o.visible && p !== PLOT && Math.hypot(p.x - g.point.x, p.z - g.point.z) < 1.8) best = { d: g.distance, p };
  if (best && (!g || best.d < g.distance + 1)) walkTo = { x: best.p.x, z: best.p.z, use: best.p, t: T }; else if (g) walkTo = { x: g.point.x, z: g.point.z, t: T };
  if (walkTo) { target.position.set(walkTo.x, .07, walkTo.z); if (best && near?.[0] === best.p) act() }
});
view.addEventListener('wheel', e => { dist = clamp(dist + e.deltaY * .006, 5, 14) }, { passive: true });
$('mute').onclick = () => { const on = $('mute').textContent.includes('כבוי'); setSound(on); $('mute').textContent = on ? 'צליל: פועל' : 'צליל: כבוי' };
$('help').onclick = () => { if (mode === 'play' && !busy) ask('saba', 'הולכים עם החיצים, או לוחצים עם העכבר על המקום שרוצים להגיע אליו. גוררים עם העכבר כדי להסתכל מסביב. ליד דבר שאפשר לעשות מופיע כפתור: לוחצים עליו, או על מקש הרווח.', [['הבנתי', 0]]) };

// ---------- opening film: played exactly as it is, with its own sound
let skip = () => { };
function film() {
  mode = 'film'; $('title').hidden = true; $('film').hidden = false; $('skip').focus(); const v = $('film').querySelector('video');
  return new Promise(res => { let over = false; skip = () => { if (over) return; over = true; v.pause(); $('film').hidden = true; res() }; $('skip').onclick = v.onended = v.onerror = () => skip(); v.muted = $('mute').textContent.includes('כבוי'); v.currentTime = 0; v.play().catch(() => skip()) });
}
async function begin(isNew) {
  wake(); $('title').hidden = true; if (isNew) { st = blank(); save() }
  W.house.set(st.placed, st.step === 'done'); man.g.visible = !['pile', 'first'].includes(st.step); if (man.g.visible) { him.x = MAN_AT.x; him.z = MAN_AT.z; him.dir = -.6 }
  if (st.step === 'first' && !st.held) st.step = 'meet', man.g.visible = true, him.x = MAN_AT.x, him.z = MAN_AT.z;
  if (isNew) { await film(); $('hud').hidden = false; $('goal').textContent = ''; mode = 'cine'; wakeAt = T; const t0 = T; cine = () => { const u = smooth((T - t0 - 1.6) / 3); return [lerp(2.6, 0, u), lerp(1.3, 3.8, u), lerp(9.8, 15, u), 0, lerp(.4, 1.5, u), lerp(7, 6.6, u)] }; await wait(4.8); wakeAt = -1; cine = null; await ask('saba', 'איפה אני? זה לא הבית שלי... אין כאן אף אחד. טוב, מתחילים לבנות!', [['קדימה', 1]]) }
  $('hud').hidden = false; mode = 'play'; hud(); view.focus({ preventScroll: true });
}
let wakeAt = -1;
$('start').onclick = () => begin(!saved); $('fresh').onclick = () => { if (confirm('להתחיל מהתחלה? הבית והמטבעות יימחקו.')) begin(true) };

// ---------- loop
const camPos = new THREE.Vector3(6, 4, 16), camAt = new THREE.Vector3(0, 1.5, 0), v = new THREE.Vector3(), o3 = new THREE.Object3D(); let snap = true;
const turn = (a, b, u) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * u };
let bodyDir = me.dir, manDir = 0;
function step(dt) {
  T += dt; for (let i = waits.length; i--;) if (T >= waits[i][0]) waits.splice(i, 1)[0][1]();
  let mx = 0, mz = 0;
  if (mode === 'play' && !busy) {
    const f = keys.has('u') - keys.has('d'), s = keys.has('r') - keys.has('l');
    if (f || s) { mx = -Math.sin(yaw) * f + Math.cos(yaw) * s; mz = -Math.cos(yaw) * f - Math.sin(yaw) * s; if (s && !drag) yaw -= s * dt * .85 }
    else if (walkTo) { const dx = walkTo.x - me.x, dz = walkTo.z - me.z, d = Math.hypot(dx, dz); if (walkTo.use && near?.[0] === walkTo.use) { const n = near; walkTo = null; if (n[2]) act() } else if (d < .15 || T - walkTo.t > 12) walkTo = null; else { mx = dx; mz = dz } }
    const l = Math.hypot(mx, mz);
    if (l) {
      const sp = 5.6 * Math.min(1, l > .6 || f || s ? 1 : .6); me.dir = Math.atan2(mx, mz); const ox = me.x, oz = me.z; me.x += mx / l * sp * dt; me.z += mz / l * sp * dt;
      for (const q of solids) { if (q === manSolid && !manHere()) continue; const dx = me.x - q[0], dz = me.z - q[1], d = Math.hypot(dx, dz) || .01, r = q[2] + .4; if (d < r) { me.x = q[0] + dx / d * r; me.z = q[1] + dz / d * r; if (walkTo && !walkTo.use || walkTo?.use && Math.hypot(me.x - ox, me.z - oz) < sp * dt * .5) { const side = (mx * dz - mz * dx) > 0 ? 1 : -1; me.x += -dz / d * -side * sp * dt * .9; me.z += dx / d * -side * sp * dt * .9 } } }
      const r = Math.hypot(me.x, me.z); if (r > R_WALK) { me.x *= R_WALK / r; me.z *= R_WALK / r }
      if (T > stepAt) { stepAt = T + .33; sfx.step() }
    }
    me.speed = lerp(me.speed, l ? 1 : 0, clamp(dt * 12));
  } else me.speed = lerp(me.speed, 0, clamp(dt * 12));

  near = mode === 'play' && !busy ? options()[0] || null : null; const pb = $('prompt'); pb.hidden = !near; if (near) { const s = near[2] ? `${near[1]} (רווח)` : near[1]; if (pb.textContent !== s) pb.textContent = s; pb.disabled = !near[2] }
  target.visible = !!walkTo; W.house.tick(dt, T); W.tick.forEach(f => f(T));
  for (const t in W.marks) { const m = W.marks[t]; m.visible = free(t); m.rotation.y = T * 2; m.position.y = 3.75 + Math.sin(T * 2.4) * .12 }

  // bodies glide, poses change 12 times a second like stop motion
  const q = Math.floor(T * 12) / 12; bodyDir = turn(bodyDir, me.dir, clamp(dt * 11)); saba.g.position.set(me.x, 0, me.z); saba.g.rotation.set(0, bodyDir, 0); saba.b.rotation.x = 0; saba.b.position.z = 0;
  const reach = u => { const a = Math.sin(clamp(u / .7) * Math.PI); return { aR: -1.7 * a, aL: -1.4 * a, lean: .16 * a } };
  if (wakeAt >= 0) { const u = smooth((q - wakeAt - 1.7) / 1.3), l = 1 - u; me.dir = .25; saba.pose({ blink: q - wakeAt < 1.2, lL: -.9 * Math.sin(u * Math.PI), lR: -.9 * Math.sin(u * Math.PI), aL: -1.2 * Math.sin(u * Math.PI), aR: -1.2 * Math.sin(u * Math.PI), hy: u === 1 ? Math.sin((q - wakeAt - 3) * 2.4) * .6 : 0, brow: u * .04, y: .36 * l }); saba.b.rotation.x = -Math.PI / 2 * l }
  else if (partyAt > 0 && T > partyAt - 1 && mode === 'cine') { const a = Math.abs(Math.sin(q * 5)); const p = { aL: -2.7 + a * .3, aR: -2.7 + a * .3, oL: .4, oR: .4, y: a * .22, talk: 1, brow: .04 }; saba.pose(p); man.pose({ ...p, y: a * .1 }) }
  else saba.pose(me.speed > .1 ? walkPose(q, me.speed) : { ...idlePose(q), ...(q - gesture < .7 && gesture ? reach(q - gesture) : {}), ...(mode === 'panel' && !him.talk ? { talk: 0, aR: -.5, eR: -1.1 } : {}) });
  if (man.g.visible && !(partyAt > 0 && T > partyAt - 1 && mode === 'cine')) { manDir = turn(manDir, him.dir, clamp(dt * 7)); man.pose(him.moving ? walkPose(q * .8, .8) : { ...idlePose(q + 5), ...(him.talk ? { talk: Math.abs(Math.sin(q * 8)), aR: -.7 - Math.sin(q * 3) * .25, eR: -.9 } : {}), aL: 0 }) }
  man.g.position.set(him.x, 0, him.z); man.g.rotation.y = him.moving ? him.dir : manDir;

  flying.visible = fly >= 0 && T - fly < 1.1; if (flying.visible) { const u = (T - fly) / 1.1; flying.position.set(me.x, 2.6 + u * 1.5, me.z); flying.rotation.y = u * 14; flying.scale.setScalar(1 - smooth((u - .6) / .4)) }
  const pu = partyAt > 0 ? (T - partyAt) / 5 : -1; conf.visible = pu > 0 && pu < 1; if (conf.visible) { cf.forEach((c, i) => { const s = pu * 5; o3.position.set(PLOT.x + Math.cos(c[0]) * c[1] * Math.min(1, s), Math.max(.05, 4.5 + c[2] * s - 5 * s * s * .8), PLOT.z + Math.sin(c[0]) * c[1] * Math.min(1, s) + 1); o3.updateMatrix(); conf.setMatrixAt(i, o3.matrix) }); conf.instanceMatrix.needsUpdate = true }

  // camera
  if (cine) { const c = cine(); camPos.set(c[0], c[1], c[2]); camAt.set(c[3], c[4], c[5]) }
  else { v.set(me.x + Math.sin(yaw) * Math.cos(pitch) * dist, 1.5 + Math.sin(pitch) * dist, me.z + Math.cos(yaw) * Math.cos(pitch) * dist); const u = snap ? 1 : 1 - Math.exp(-dt * 7); camPos.lerp(v, u); camAt.lerp(v.set(me.x, 1.55, me.z), snap ? 1 : 1 - Math.exp(-dt * 10)); snap = false }
  cam.position.copy(camPos); cam.lookAt(camAt); W.sun.position.set(camAt.x - 10, 19, camAt.z + 13); W.sun.target.position.set(camAt.x, 0, camAt.z);
}
let last = 0; const frame = now => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; step(dt); if ($('title').hidden && $('film').hidden || !drawn) { R.render(S, cam); drawn = true } }; let drawn = false;
R.setAnimationLoop(frame); if (!saved) $('film').querySelector('video').preload = 'auto'; // 9 MB, so only once the world is up
$('start').disabled = false; $('start').textContent = saved ? 'להמשיך' : 'להתחיל'; $('fresh').hidden = !saved; $('start').focus();

// for checks on a local server only
if (location.hostname === 'localhost') window.game = { get st() { return st }, me, him, get mode() { return mode }, get near() { return near }, W, R, S, cam, step, saba, man, look: f => { cine = f } };
