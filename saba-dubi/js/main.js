import * as THREE from 'three';
import { clamp, lerp, smooth, rnd, group } from './clay.js';
import { person, SABA, MAN, WIZ, walkPose, idlePose } from './people.js';
import { buildWorld, SPOTS, PLOT, PILE, HOUSE_BRICKS, R_WALK, SKY, DOOR, solids, coin } from './world.js';
import { makeTask, record } from './tasks.js';
import { store, save, saveTime, restart, pull, push, today, DAY_LIMIT } from './store.js';
import { ITEMS, ITEM_PRICE, ROOM, fits, foot, freeSpot } from './furniture.js';
import { buildRoom, pictures, portrait } from './room.js';
import { parents } from './parents.js';
import { sfx, wake, setSound, say, canSay } from './sound.js';
import { makeLetter } from './letters.js';
import { buildWood, buildGate, keyMesh, wandMesh, GATE, WOOD, BACK, GUIDE, LETTER_SPOTS, TREES } from './wood.js';
import { buildGifts, GIFTS, due } from './gifts.js';

const BRICK_PRICE = 1, TASK_PAY = 3, FOUND_BRICKS = 3, KEY_AT = 12, WAKE = 2;
const BR = 'לְבֵנִים', BR1 = 'לְבֵנָה';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

let st = store.st, saved = store.saved;

// ---------- scene
let R; try { R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }) } catch { $('start').textContent = 'אי אפשר להתחיל'; $('err').textContent = 'הדפדפן לא מצליח להציג תלת-ממד. כדאי לנסות בכרום מעודכן.'; throw new Error('no webgl') }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .1, 200), W = buildWorld(S);
const room = buildRoom(S), saba = person(S, SABA), man = person(S, MAN); man.g.visible = false; man.g.scale.setScalar(1.04);
{ const hit = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 3, 8).translate(0, 1.5, 0), new THREE.MeshBasicMaterial({ visible: false })); man.g.add(hit) } // easy to click
const F = buildWood(S), gate = buildGate(S, GATE.x, GATE.z, Math.PI / 2), wiz = person(S, WIZ), staff = wandMesh(wiz.hR), wand = wandMesh(saba.hR), key = keyMesh(S); staff.rotation.x = wand.rotation.x = 1.2; wiz.g.visible = wand.visible = key.visible = false;
const sage = { x: GATE.x + 3.4, z: 2.6, dir: 1.2, talk: false }, ALL_SPOTS = { ...SPOTS, ...LETTER_SPOTS };
const flying = coin(S, .32); flying.visible = false;
const target = new THREE.Mesh(new THREE.TorusGeometry(.38, .05, 8, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1c4 })); target.visible = false; S.add(target);
const conf = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshStandardMaterial({ roughness: .7 }), 140), cf = []; conf.visible = false; conf.frustumCulled = false; S.add(conf);
for (let i = 0; i < 140; i++) { cf.push([rnd() * 6.28, 1.5 + rnd() * 5, 4 + rnd() * 6, rnd()]); conf.setColorAt(i, new THREE.Color([0xe0604c, 0xf0c33c, 0x1d7c78, 0x86b356, 0x9c6cc4][i % 5])) }
const resize = () => { R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }; addEventListener('resize', resize); resize();

// ---------- state of play
const me = { x: 0, z: 7, dir: Math.PI, speed: 0 }, him = { x: 20, z: 5, dir: 0, moving: false, talk: false };
const MAN_AT = { x: 5.6, z: -.4 }; solids.push([MAN_AT.x, MAN_AT.z, .6]); const manSolid = solids.at(-1); solids.push([GATE.x, GATE.z, 2]); const gateSolid = solids.at(-1); const P = buildGifts(S, solids, solids.map(q => [...q]));
const keys = new Set(); let yaw = 0, pitch = .3, dist = 8.5, walkTo = null, near = null, mode = 'title', busy = false, T = 0, cine = null, partyAt = -1, stepAt = 0, gesture = 0;
const wait = s => new Promise(r => { const at = T + s; waits.push([at, r]) }), waits = [];

function hud() {
  for (const [id, v] of [['coins', st.coins], ['bricks', st.held]]) if ($(id).textContent !== String(v)) { $(id).textContent = v; const p = $(id).parentElement; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump') }
  const left = HOUSE_BRICKS - st.placed;
  $('goal').textContent = st.step === 'pile' ? `ליד המגרש יש ערימת ${BR}. לך לקחת אותן`
    : st.step === 'first' ? `לך למגרש המגודר והנח את ה${BR}`
      : st.step === 'meet' ? 'מישהו מגיע. לך לדבר איתו'
        : st.step === 'done' ? (wood ? woodGoal() : furnishGoal())
          : st.held ? `לבית חסרות עוד ${left} ${BR}. לך להניח את מה שיש לך`
            : st.coins ? `לך אל האיש וקנה ${BR}. לבית חסרות עוד ${left}`
              : `חפש מטבע מסתובב ופתור שם משימה. לבית חסרות עוד ${left} ${BR}`;
  if (left === 1 && st.step === 'work') $('goal').textContent = st.held ? `עוד ${BR1} אחת והבית מוכן! לך להניח אותה` : st.coins ? `חסרה רק ${BR1} אחת. לך לקנות אותה` : `חסרה רק ${BR1} אחת! פתור עוד משימה`;
  W.pile.visible = st.step === 'pile'; W.pegs.visible = st.step !== 'done'; W.house.showGhost = st.held > 0; room.sync(st.items); save();
  const g = GIFTS[st.gifts], n = g ? g.at - st.solved : 0; $('next').hidden = !g || !['work', 'done'].includes(st.step); $('next').textContent = n < 1 ? 'הפתעה מחכה במושב!' : n === 1 ? 'עוד משימה אחת להפתעה!' : `עוד ${n} משימות להפתעה`;
}
let toastId; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastId); toastId = setTimeout(() => $('toast').classList.remove('on'), 2600) };

// ---------- dialogue
let back = 'play', wizFace;
function panel(who) { if (mode !== 'panel') back = ['title', 'sleep'].includes(mode) ? mode : 'play'; mode = 'panel'; $('panel').className = ''; keys.clear(); walkTo = null; $('prompt').hidden = true; $('panel').hidden = false; $('who').textContent = { man: 'האיש עם השק', wiz: 'איש השרביט' }[who] || 'סבא דובי'; $('face').src = who === 'wiz' ? wizFace ||= portrait(R, s => { const p = person(s, WIZ); p.pose({ hy: .1 }); return p }) : `img/face-${who}.jpg`; him.talk = who === 'man'; sage.talk = who === 'wiz'; $('text').replaceChildren(); $('actions').replaceChildren() }
function closePanel() { $('panel').hidden = true; him.talk = sage.talk = false; mode = back; $('view').focus({ preventScroll: true }) }
const button = (label, fn, main) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (main) b.className = 'main'; b.onclick = fn; return b };
// options: [label, value]; the first is the main one, the last is what Escape chooses
const ask = (who, text, options) => new Promise(res => {
  panel(who); $('text').textContent = text; const end = v => { escape = null; closePanel(); res(v) };
  $('actions').append(...options.map(([l, v], i) => button(l, () => end(v), !i))); $('actions').firstChild.focus(); escape = () => end(options.at(-1)[1]);
});
let escape = null;

// ---------- tasks
const free = t => st.step === 'work' || st.step === 'done' ? st.last !== t : false;
async function task(id) {
  const spot = ALL_SPOTS[id], topic = spot.topic || id, s = st.topics[topic], t = spot.kind ? makeLetter(spot.kind, s.level, canSay()) : makeTask(topic, s.level); let misses = 0;
  const ok = await new Promise(res => {
    panel('saba'); $('who').textContent = `משימה ליד ${spot.name}`;
    const q = document.createElement('p'); q.innerHTML = t.q; $('text').append(q); if (t.big) { const g = document.createElement('div'); g.className = 'letters'; g.dir = 'ltr'; g.textContent = t.big; $('text').append(g) }
    const end = v => { escape = null; closePanel(); res(v) }, later = () => button('אחר כך', () => end(false)); escape = () => end(false);
    const hint = () => {
      sfx.hint(); const n = Math.min(misses, 2), h = document.createElement('div'); h.className = 'hint'; h.innerHTML = `${['עוד לא. הנה רמז: ', 'כמעט. עוד רמז: ', 'בוא נראה יחד: '][n]}${t.h[n]}`;
      if (misses === 0 && t.dots) { const d = document.createElement('div'); d.className = 'dots'; for (let a = 0; a < t.dots[0]; a++) { const g = document.createElement('span'); for (let b = 0; b < t.dots[1]; b++) g.append(document.createElement('i')); d.append(g) } h.append(d) }
      $('text').querySelector('.hint')?.remove(); $('text').append(h); misses++;
    };
    if (t.choices) {
      const row = document.createElement('div'); row.className = 'pick'; row.dir = 'ltr'; const off = b => b.disabled = true;
      for (const c of t.choices) row.append(button(c, e => { if (c === t.ans) return end(true); off(e.target); hint(); if (misses === 2) { const w = [...row.children].find(b => !b.disabled && b.textContent !== t.ans); if (w) off(w) } if (t.say) say(t.say); row.querySelector('button:enabled').focus() }));
      $('actions').append(row, ...(t.say ? [button('לשמוע שוב', () => say(t.say))] : []), later()); row.firstChild.focus(); if (t.say) say(t.say); return;
    }
    const f = document.createElement('form'), i = document.createElement('input'), go = button('בדיקה', null, true), pad = document.createElement('div');
    i.inputMode = 'numeric'; i.autocomplete = 'off'; i.maxLength = 4; i.dir = 'ltr'; i.setAttribute('aria-label', 'התשובה שלך'); i.oninput = () => i.value = i.value.replace(/\D/g, ''); go.type = 'submit'; pad.className = 'keys';
    for (const k of ['1', '2', '3', '4', '5', '⌫', '6', '7', '8', '9', '0']) { const b = button(k, () => { i.value = k === '⌫' ? i.value.slice(0, -1) : (i.value + k).slice(0, 4); }); if (k === '⌫') b.setAttribute('aria-label', 'מחיקה'); pad.append(b) }
    f.append(i, go, later(), pad); $('actions').append(f); i.focus();
    f.onsubmit = e => { e.preventDefault(); if (!i.value) return i.focus(); if (+i.value === t.ans) return end(true); hint(); i.value = ''; i.focus() };
  });
  if (!ok) { if (misses) { record(s, false); save() } return }
  record(s, !misses); st.last = id; st.solved++; st.dayN++; st.coins += TASK_PAY; sfx.coin(); flyCoin(); toast(misses ? `לא ויתרת, והצלחת! קיבלת ${TASK_PAY} מטבעות` : `נכון! קיבלת ${TASK_PAY} מטבעות`);
  const from = st.wood; if (topic === 'abc') st.wood = Math.min(TREES, from + WAKE); hud(); if (st.wood > from) await wakeTrees(from); await perks();
}
// ---------- surprises: shown one by one, or all together for a game that is already far along
const perks = async () => { await showGifts(); await checkKey() };
async function showGifts() {
  const n = due(st.solved); if (wood || inside || mode !== 'play' || busy || st.gifts >= n) return;
  busy = true; walkTo = null; keys.clear(); mode = 'cine'; const many = n - st.gifts > 2; await wait(.5);
  while (st.gifts < n) {
    const i = many ? n - 1 : st.gifts, g = GIFTS[i]; if (g.id === 'kid') { P.near(me.x + 1.7, me.z + .6) }
    const fx = g.x ?? me.x + 1, fz = g.z ?? me.z + .4, l = Math.hypot(fx, fz) || 1, far = g.far || 7.5, c = many ? [0, 9, 24, 0, 1, 0] : g.cam || (g.id === 'kid' ? [me.x + 2.2, 2.6, me.z + 6, me.x + .9, 1, me.z] : [fx - fx / l * far, g.up || 3.6, fz - fz / l * far, fx, g.up || 1, fz]);
    cine = () => c; st.gifts = i + 1; P.open(st.gifts); spark = { x: g.x ?? c[3], y: 2.6, z: g.z ?? c[5], t: T + .15 }; sfx.magic(); hud(); toast(many ? 'כל כך הרבה הפתעות חדשות! לך לגלות אותן' : g.name); await wait(many ? 4 : 2.7);
  }
  cine = null; busy = false; mode = 'play'; snap = true; hud();
}
// trampoline, balloon and friends
async function play(id) {
  const g = GIFTS.find(q => q.id === id); face(g.x === undefined ? P.pal : g); P.touch(id);
  if (id === 'kid') { sfx.baa(); gesture = T; spark = { x: P.pal.x, y: 1.4, z: P.pal.z, t: T } }
  else if (id === 'sheep') { sfx.baa(); gesture = T; setTimeout(sfx.baa, 500) }
  else if (id === 'pond') { sfx.quack(); gesture = T; setTimeout(sfx.quack, 700) }
  else if (id === 'orange') { gesture = T; sfx.brick(); if (!P.shake()) toast('התפוזים יגדלו שוב עוד רגע') }
  else if (id === 'tramp') {
    busy = true; const from = [me.x, me.z], t0 = T; let hop = -1; me.x = g.x; me.z = g.z; me.dir = .4;
    lift = () => { const t = T - t0, i = Math.floor(t / 1.05), f = t / 1.05 % 1; if (i !== hop && i < 5) { hop = i; sfx.boing() } me.up = 4 * f * (1 - f) * (1 + Math.min(i, 3) * .65); if (i === 3) me.dir = .4 + f * 6.283; return .74 + me.up };
    await wait(5.2); lift = null; delete me.up; [me.x, me.z] = from; face(g); busy = false;
  } else if (id === 'balloon') {
    busy = true; mode = 'cine'; const from = [me.x, me.z], t0 = T, LONG = calm ? 10 : 18, a0 = Math.atan2(g.x, g.z), r0 = Math.hypot(g.x, g.z); sfx.magic(); toast('ממריאים!'); let h = 0;
    lift = () => h + .18; cine = () => {
      const u = clamp((T - t0) / LONG), m = smooth(Math.min(u, 1 - u) * 4), a = a0 + smooth(clamp((u - .12) / .76)) * 6.283, r = lerp(r0, 13, m); h = m * 9; me.x = Math.sin(a) * r; me.z = Math.cos(a) * r; me.dir = a + Math.PI; P.g.balloon.position.set(me.x, h, me.z);
      const b = a - .42, q = r + 9.5; return [Math.sin(b) * q, h + 4.2, Math.cos(b) * q, me.x * .55, h * .75 + 1.6, me.z * .55] };
    await wait(LONG); cine = lift = null; P.g.balloon.position.set(g.x, 0, g.z); [me.x, me.z] = from; face(g); busy = false; mode = 'play'; snap = true; sfx.win();
  }
}
let lift = null;
let fly = -1; const flyCoin = () => { fly = T };

// ---------- the key, the gate and the forest
let wood = false, openAt = -1, spark = null; const wave = () => { gesture = T };
const woodGoal = () => st.wood < TREES ? `כל משימת אותיות מעירה שני עצים. התעוררו ${st.wood} מתוך ${TREES}` : 'היער ער! אפשר להמשיך לפתור ולאסוף מטבעות';
async function checkKey() {
  if (st.step !== 'done' || st.gate || st.solved < KEY_AT || wood || mode !== 'play') return;
  st.gate = 1; hud(); showGate(); mode = 'cine'; sfx.win(); if (inside) leave(); const t0 = T; me.dir = 0; mode = 'cine';
  cine = () => { key.visible = true; key.position.set(me.x, 3 + Math.sin(T * 3) * .08, me.z); key.rotation.y = T * 2; const u = smooth((T - t0) / 2); return [me.x + 1.5, lerp(3.4, 2.6, u), me.z + lerp(8, 5.6, u), me.x, 2, me.z] };
  await wait(3); await ask('saba', `פתרתי ${st.solved} משימות, ופתאום הופיע מפתח זהב! אולי הוא מתאים לשער הסגול?`, [['לשער!', 1]]);
  cine = null; key.visible = false; mode = 'play'; hud();
}
function showGate() {
  gate.g.visible = st.step === 'done'; gate.open(st.gate === 2 ? 1 : 0); wand.visible = st.gate === 2; F.set(st.wood); P.set(st.gifts); wiz.g.visible = st.gate > 0;
  if (st.gate === 2) Object.assign(sage, { x: GUIDE.x, z: GUIDE.z, dir: 1 }); else Object.assign(sage, { x: GATE.x + 3.4, z: 2.6, dir: 1.2 });
}
async function openGate() {
  await ask('wiz', 'סוף סוף! חיכיתי למישהו שיביא את המפתח הזה. אני איש השרביט.', [['מה יש מאחורי השער?', 1]]);
  await ask('wiz', 'יער שלם שנרדם. רק מי שלומד יכול להעיר אותו. קח, השרביט הזה שלך. נפתח את השער יחד!', [['ביחד!', 1]]);
  mode = 'cine'; const t0 = T; me.x = GATE.x + 4.6; me.z = -1.6; me.dir = -Math.PI / 2; sage.dir = -Math.PI / 2; sage.z = 1.8; sage.x = GATE.x + 4.4; wand.visible = true; sfx.magic();
  cine = () => { const u = smooth((T - t0) / 6); return [GATE.x + lerp(13, 9.5, u), lerp(4.2, 3.4, u), lerp(5, 1.5, u), GATE.x, 2.8, 0] };
  await wait(1.6); openAt = T; spark = { x: GATE.x + .6, y: 3, z: 0, t: T }; sfx.win(); await wait(5); st.gate = 2; showGate(); cine = null; goWood(true); hud();
  await ask('wiz', 'זה היער. ליד האבן, הציפור והקוביות מחכות משימות של אותיות באנגלית. כל משימה מעירה שני עצים.', [['בוא נעיר אותו!', 1]]);
}
function goWood(on) { wood = on; walkTo = null; snap = true; keys.clear(); yaw = 0; pitch = .3; if (on) { me.x = BACK.x + 3.4; me.z = BACK.z + .4; me.dir = Math.PI / 2 } else { me.x = GATE.x + 3.4; me.z = 0; me.dir = Math.PI / 2 } light(); if (mode !== 'panel') mode = 'play' }
async function wakeTrees(from) { for (let n = from + 1; n <= st.wood; n++) await wakeTree(n) }
async function wakeTree(n) {
  const q = F.trees[n - 1]; mode = 'cine'; busy = true; me.dir = Math.atan2(WOOD.x + q.x - me.x, q.z - me.z); wave(); sfx.magic(); F.wake(n); spark = { x: WOOD.x + q.x, y: 3, z: q.z, t: T + .3 };
  const dx = me.x - WOOD.x - q.x, dz = me.z - q.z, l = Math.hypot(dx, dz) || 1, last = n === TREES; cine = () => [WOOD.x + q.x + dx / l * 9, 4.6, q.z + dz / l * 9, WOOD.x + q.x, 2.2, q.z]; light();
  await wait(calm ? 1.1 : 1.5); if (last) { sfx.win(); const t0 = T; cine = () => { const a = calm ? .5 : .2 + smooth((T - t0) / 7) * .9; return [WOOD.x + Math.sin(a) * 19, 8, Math.cos(a) * 19, WOOD.x, 1.5, 0] }; await wait(7); await ask('wiz', 'כל היער ער! תראה מי יצא לשחק. עשית את זה, אות אחרי אות.', [['איזה יופי!', 1]]) }
  cine = null; busy = false; mode = 'play'; snap = true; hud();
}

// ---------- the man, the shop, the building
async function talkMan() {
  if (st.step === 'meet') {
    await ask('man', 'שלום לך! ראיתי מרחוק שמישהו בונה כאן. כבר שנים שאף אחד לא בנה במושב הזה.', [['מי אתה?', 1]]);
    await ask('saba', `אני סבא דובי. התעוררתי כאן ואני לא יודע איך הגעתי. התחלתי לבנות בית, אבל נגמרו לי ה${BR}.`, [['המשך', 1]]);
    await ask('man', `בשק שלי יש ${BR}! כל ${BR1} עולה מטבע אחד. מטבעות מקבלים כשפותרים משימות: ליד הבאר, ליד הלול וליד ערוגת הירק.`, [['אני יוצא לדרך!', 1]]);
    st.step = 'work'; hud(); return;
  }
  const need = HOUSE_BRICKS - st.placed - st.held;
  if (st.step === 'done') return shop();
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
  await wait(9.2); await ask('saba', `יש לי בית! בניתי אותו לבד, ${BR1} אחרי ${BR1}. מעניין מה עוד נבנה במושב הזה...`, [['איזה יופי!', 1]]); cine = null; mode = 'play'; yaw = .3; showGate(); hud(); toast('ליד הבאר הופיע שער סגול. מה יש מאחוריו?'); await perks();
}

// ---------- the shop and the room
const owned = () => Object.keys(st.items).length, ALL = Object.keys(ITEMS).length;
const furnishGoal = () => st.gate === 1 ? 'יש לך מפתח זהב! לך לשער הסגול' : owned() === ALL ? (st.gate === 2 ? 'הבית מרוהט, והשער ליער פתוח' : `הבית מרוהט! אחרי ${KEY_AT} משימות יגיע מפתח לשער. פתרת ${st.solved}`) : st.coins >= ITEM_PRICE ? 'יש לך מספיק מטבעות לרהיט! לך לחנות של האיש' : `אסוף ${ITEM_PRICE} מטבעות וקנה רהיט לבית. יש לך ${st.coins}`;
let pics;
async function shop() {
  pics ||= pictures(R);
  const id = await new Promise(res => {
    panel('man'); $('panel').className = 'wide'; $('who').textContent = 'החנות של האיש עם השק'; const end = v => { escape = null; closePanel(); res(v) }; escape = () => end(null);
    const p = document.createElement('p'), grid = document.createElement('div'); grid.className = 'shop'; p.textContent = owned() === ALL ? 'קנית את כל הרהיטים שלי! איזה בית יפה יצא לך.' : `כל רהיט עולה ${ITEM_PRICE} מטבעות. יש לך ${st.coins}.`; $('text').append(p, grid);
    for (const k in ITEMS) { const b = button('', () => end(k)), i = document.createElement('img'), n = document.createElement('span'), c = document.createElement('small'); i.src = pics[k]; i.alt = ''; n.textContent = ITEMS[k].name; const has = !!st.items[k]; c.textContent = has ? 'כבר בבית' : `${ITEM_PRICE} מטבעות`; b.disabled = has || st.coins < ITEM_PRICE; b.append(i, n, c); grid.append(b) }
    $('actions').append(button('סגירה', () => end(null))); (grid.querySelector('button:enabled') || $('actions').firstChild).focus();
  });
  if (!id || st.items[id] || st.coins < ITEM_PRICE) return;
  st.coins -= ITEM_PRICE; st.items[id] = freeSpot(id, st.items); gesture = T; hud();
  if (owned() === ALL) { sfx.win(); await ask('man', 'זה היה הרהיט האחרון שלי! עכשיו הבית שלך שלם. לך לראות אותו מבפנים.', [['תודה רבה!', 0]]) } else { sfx.pop(); toast(`${ITEMS[id].name}: כבר מחכה לך בתוך הבית`) }
}
let inside = false, moving = null, picked = null; const MAT = { x: ROOM.x, z: ROOM.d / 2 - .3 };
function go(isIn) { inside = isIn; room.g.visible = isIn; walkTo = null; select(null); snap = true; keys.clear() }
function enter() { go(true); me.x = ROOM.x; me.z = 1.2; me.dir = .3; sfx.pop(); if (!owned()) toast('הבית עוד ריק. בחנות של האיש יש רהיטים'); else if (owned() < 3) toast('אפשר לגרור רהיטים עם העכבר ולסדר את הבית') }
function leave() { go(false); me.x = DOOR.x; me.z = DOOR.z + .3; me.dir = 0; yaw = 0; sfx.pop(); setTimeout(perks, 300) }
function keepInRoom() {
  me.x = clamp(me.x, ROOM.x - ROOM.w / 2 + .5, ROOM.x + ROOM.w / 2 - .5); me.z = clamp(me.z, -ROOM.d / 2 + .5, ROOM.d / 2 - .3);
  for (const k in st.items) if (!ITEMS[k].flat) { const p = st.items[k], [w, d] = foot(k, p.r), dx = me.x - ROOM.x - p.x, dz = me.z - p.z, ox = w / 2 + .3 - Math.abs(dx), oz = d / 2 + .3 - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) me.x += Math.sign(dx || 1) * ox; else me.z += Math.sign(dz || 1) * oz } }
}
function select(id) { picked = id; $('turn').hidden = !id }
function grab(e) {
  if (!inside || mode !== 'play') return false; aim(e); let best = null;
  for (const k in st.items) { const h = ray.intersectObject(room.items[k], true)[0]; if (h && (!best || h.distance < best.d)) best = { d: h.distance, k } }
  if (!best) return false; const f = ray.intersectObject(room.floor)[0], p = st.items[best.k]; moving = { k: best.k, from: { ...p }, dx: f ? p.x - (f.point.x - ROOM.x) : 0, dz: f ? p.z - f.point.z : 0 }; select(best.k); view.setPointerCapture(e.pointerId); return true;
}
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0)), hitAt = new THREE.Vector3();
function carry(e) {
  aim(e); if (!ray.ray.intersectPlane(floorPlane, hitAt)) return; const [w, d] = foot(moving.k, st.items[moving.k].r), p = st.items[moving.k];
  p.x = clamp(hitAt.x - ROOM.x + moving.dx, -(ROOM.w - w) / 2, (ROOM.w - w) / 2); p.z = clamp(hitAt.z + moving.dz, -(ROOM.d - d) / 2, (ROOM.d - d) / 2); room.sync(st.items); room.items[moving.k].position.y = .18;
}
function drop() {
  if (!moving) return; const { k, from } = moving; moving = null;
  if (!fits(k, st.items[k], st.items)) { st.items[k] = from; toast('אין כאן מספיק מקום'); sfx.hint() } else if (from.x !== st.items[k].x || from.z !== st.items[k].z) sfx.brick(); keepInRoom(); hud();
}
function turnItem() {
  const p = st.items[picked], q = { ...p, r: (p.r + 1) % 4 }, [w, d] = foot(picked, q.r); q.x = clamp(q.x, -(ROOM.w - w) / 2, (ROOM.w - w) / 2); q.z = clamp(q.z, -(ROOM.d - d) / 2, (ROOM.d - d) / 2);
  if (fits(picked, q, st.items)) { st.items[picked] = q; sfx.pop(); keepInRoom(); hud() } else { toast('אין כאן מקום לסובב. נסה לגרור קודם'); sfx.hint() }
}
$('turn').onclick = () => { turnItem(); view.focus({ preventScroll: true }) };

// ---------- one hour a day, then bedtime
const tired = () => st.day === today() && st.secs >= DAY_LIMIT; let tick = 0, night = 0, warned = false, active = 0;
for (const e of ['keydown', 'pointerdown', 'pointermove', 'wheel']) addEventListener(e, () => active = T, { passive: true });
function clockTick(dt) {
  const n = mode === 'sleep' || mode === 'panel' && back === 'sleep' ? 1 : 0; if (night !== n) { night = clamp(night + (n ? dt : -dt) / 3); light() }
  if (!started || mode === 'title' || mode === 'film' || document.hidden) return;
  if ((tick += dt) >= 1) { tick -= 1; if (st.day !== today()) { st.day = today(); st.secs = 0; st.best = Math.max(st.best, st.dayN); st.dayN = 0; warned = false; saveTime(); if (mode === 'sleep') return location.reload() } if (mode !== 'sleep' && !(mode === 'panel' && back === 'sleep') && T - active < 120) { st.secs++; if (st.secs % 10 === 0) saveTime() } }
  if (!warned && mode === 'play' && st.secs >= DAY_LIMIT - 300 && st.secs < DAY_LIMIT - 30) { warned = true; toast('עוד 5 דקות סבא דובי הולך לישון') }
  if (tired() && mode === 'play' && !busy) sleep();
}
const dayC = new THREE.Color(SKY), dullC = new THREE.Color(0xa3b0a6), freshC = new THREE.Color(0xc4e2d4), skyC = new THREE.Color(), nightC = new THREE.Color(0x26304f), sunC = W.sun.color.clone(), moonC = new THREE.Color(0x9fb4e6);
function light() { if (wood) skyC.lerpColors(dullC, freshC, st.wood / TREES); else skyC.copy(dayC); S.background.lerpColors(skyC, nightC, night); S.fog.color.copy(S.background); W.hemi.intensity = lerp(1.55, .75, night); W.sun.intensity = lerp(2.7, .9, night); W.sun.color.lerpColors(sunC, moonC, night) }
let bed = null;
function sleep() {
  saveTime(); push(); if (moving) drop(); $('toast').classList.remove('on'); select(null); walkTo = null; $('prompt').hidden = true; mode = 'sleep'; bed = st.step === 'done' ? st.items.bed : null; const t0 = T;
  if (wood) goWood(false), mode = 'sleep';
  if (bed) { go(true); const a = bed.r * Math.PI / 2; me.x = ROOM.x + bed.x + Math.sin(a) * 1.05; me.z = bed.z + Math.cos(a) * 1.05; me.dir = a }
  else { if (inside) leave(); if (Math.hypot(me.x, me.z) > 20) { me.x *= .8; me.z *= .8 } me.dir = .5; cine = () => { const a = .9 + Math.min(1, (T - t0) / 8) * .3; return [me.x + Math.sin(a) * 6, 3, me.z + Math.cos(a) * 6, me.x, .6, me.z - .6] } }
  $('goal').textContent = 'סבא דובי הלך לישון. נתראה מחר!';
}
function lie(q) { saba.pose({ blink: true, aL: .1, aR: .1, y: (bed ? 1.02 : .36) + Math.sin(q * 1.6) * .015 }); saba.b.rotation.x = -Math.PI / 2 }
$('parents').onclick = $('parents2').onclick = () => {
  if (!['play', 'title', 'sleep'].includes(mode) || busy) return; const end = () => { escape = null; closePanel(); if (back === 'title') $('start').focus() };
  panel('saba'); $('panel').className = 'wide'; $('who').textContent = 'להורים'; escape = end; parents({ text: $('text'), actions: $('actions') }, end, () => location.reload());
};
addEventListener('pagehide', () => { if (started) saveTime() });

// ---------- what is close enough to use
const manHere = () => man.g.visible && !him.moving && !inside && !wood, wizHere = () => wiz.g.visible && !inside && wood === (st.gate === 2);
function options() {
  const d = (p, r) => Math.hypot(me.x - p.x, me.z - p.z) < r, o = [];
  if (inside) return Math.hypot(me.x - ROOM.x, me.z - ROOM.d / 2 + .3) < 1.3 ? [[MAT, 'לצאת החוצה', leave]] : [];
  if (wizHere() && st.gate === 2 && d(sage, 2.8)) o.push([sage, 'לדבר עם איש השרביט', () => { face(sage); sage.dir = Math.atan2(me.x - sage.x, me.z - sage.z); ask('wiz', st.wood < TREES ? 'תחפש מטבע מסתובב: ליד האבן, ליד הציפור או ליד הקוביות. אם אות מבלבלת אותך, הרמזים יעזרו.' : 'היער ער בזכותך. מאחורי שערים אחרים מחכים עוד עולמות...', [['תודה!', 0]]) }]);
  if (wood) { if (d(BACK, 3.6)) o.push([BACK, 'לחזור למושב', () => { goWood(false); hud(); perks() }]); return spotsNear(o, LETTER_SPOTS, d) }
  if (st.step === 'done' && d(GATE, 4.6)) o.push(st.gate === 2 ? [GATE, 'לעבור ליער', () => { goWood(true); hud() }] : st.gate ? [GATE, 'לפתוח את השער עם המפתח', openGate] : [GATE, `השער נעול. המפתח יגיע אחרי ${KEY_AT} משימות. פתרת ${st.solved}`, null]);
  if (st.step === 'done' && d(DOOR, 1.9)) o.push([DOOR, 'להיכנס הביתה', enter]);
  if (st.step === 'pile' && d(PILE, 2.4)) o.push([PILE, `לקחת את ה${BR}`, () => { st.held = FOUND_BRICKS; st.step = 'first'; sfx.pop(); gesture = T; hud() }]);
  if (st.held && d(PLOT, 5.4)) o.push([PLOT, `להניח ${BR1}`, place]);
  if (manHere() && d(him, 2.9)) o.push([him, 'לדבר עם האיש', () => { face(him); him.dir = Math.atan2(me.x - him.x, me.z - him.z); talkMan() }]);
  for (const g of GIFTS) if (g.act && P.has(g.id) && d(g, g.use)) o.push([g, g.act, () => play(g.id)]);
  const all = spotsNear(o, SPOTS, d); return all.length || !P.has('kid') || !d(P.pal, 2.6) ? all : [[P.pal, 'ללטף את הגדי', () => play('kid')]];
}
function spotsNear(o, SP, d) {
  for (const t in SP) if (d(SP[t], 3.7)) o.push([SP[t], free(t) ? SP[t].act : st.step === 'work' || st.step === 'done' ? 'כאן סיימת בינתיים. לך למקום אחר' : '', free(t) ? () => { face(SP[t]); task(t) } : null]);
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
  else if (e.code === 'KeyR' && picked) turnItem();
  else if (!e.repeat && (e.code === 'KeyE' || ((e.code === 'Space' || e.code === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)))) { e.preventDefault(); act() }
});
addEventListener('keyup', e => keys.delete(MOVE[e.code])); addEventListener('blur', () => keys.clear());
const view = $('view'), ray = new THREE.Raycaster(), m2 = new THREE.Vector2(); view.tabIndex = -1; let drag = null;
const aim = e => ray.setFromCamera(m2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
view.addEventListener('pointerdown', e => { if (grab(e)) return; drag = { x: e.clientX, y: e.clientY, far: false }; view.setPointerCapture(e.pointerId) });
view.addEventListener('pointermove', e => { if (moving) return carry(e); if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.far && Math.hypot(dx, dy) < 6) return; drag.far = true; yaw -= dx * .006; pitch = clamp(pitch + dy * .004, .08, 1.1); drag.x = e.clientX; drag.y = e.clientY });
view.addEventListener('pointercancel', () => { drag = null; drop() });
view.addEventListener('pointerup', e => {
  if (moving) return drop();
  const click = drag && !drag.far; drag = null; if (!click || mode !== 'play') return; view.focus({ preventScroll: true });
  aim(e); if (inside) { select(null); const h = ray.intersectObject(room.floor)[0]; if (h) { const out = h.point.z > ROOM.d / 2 - .7 && Math.abs(h.point.x - ROOM.x) < 1; walkTo = { x: h.point.x, z: h.point.z, use: out ? MAT : null, t: T }; target.position.set(h.point.x, .07, h.point.z); if (out && near) act() } return }
  const things = wood ? [...Object.entries(LETTER_SPOTS).map(([t, p]) => [F.spots[t], p]), [F.gate.g, BACK], [wiz.g, sage]] : [...(st.step === 'done' ? [[gate.g, GATE]] : []), ...Object.entries(SPOTS).map(([t, p]) => [W.spots[t], p]), [W.house.g, st.step === 'done' ? DOOR : PLOT], [W.pile, PILE], ...GIFTS.filter(g => g.act && P.has(g.id)).map(g => [P.g[g.id], g]), ...(manHere() ? [[man.g, him]] : [])];
  let best = null; for (const [o, p] of things) if (o.visible) { const h = ray.intersectObject(o, true).find(h => h.object.visible); if (h && (!best || h.distance < best.d)) best = { d: h.distance, p } }
  const g = ray.intersectObject(wood ? F.ground : W.ground)[0]; if (!best && g) for (const [o, p] of things) if (o.visible && p !== PLOT && Math.hypot(p.x - g.point.x, p.z - g.point.z) < 1.8) best = { d: g.distance, p };
  if (best && (!g || best.d < g.distance + 1)) walkTo = { x: best.p.x, z: best.p.z, use: best.p, t: T }; else if (g) walkTo = { x: g.point.x, z: g.point.z, t: T };
  if (walkTo) { target.position.set(walkTo.x, .07, walkTo.z); if (best && near?.[0] === best.p) act() }
});
view.addEventListener('wheel', e => { dist = clamp(dist + e.deltaY * .006, 5, 14) }, { passive: true });
$('mute').onclick = () => { const on = $('mute').textContent.includes('כבוי'); setSound(on); $('mute').textContent = on ? 'צליל: פועל' : 'צליל: כבוי'; if (mode === 'play') view.focus({ preventScroll: true }) };
$('help').onclick = () => { if (mode === 'play' && !busy) ask('saba', 'הולכים עם החיצים, או לוחצים עם העכבר על המקום שרוצים להגיע אליו. גוררים עם העכבר כדי להסתכל מסביב. ליד דבר שאפשר לעשות מופיע כפתור: לוחצים עליו, או על מקש הרווח.', [['הבנתי', 0]]) };

// ---------- opening film: played exactly as it is, with its own sound
let skip = () => { };
function film() {
  mode = 'film'; $('title').hidden = true; $('film').hidden = false; $('skip').focus(); const v = $('film').querySelector('video');
  return new Promise(res => { let over = false; skip = () => { if (over) return; over = true; v.pause(); $('film').hidden = true; res() }; $('skip').onclick = v.onended = v.onerror = () => skip(); v.muted = $('mute').textContent.includes('כבוי'); v.currentTime = 0; v.play().catch(() => skip()) });
}
function showWorld() {
  if (st.step === 'first' && !st.held) st.step = 'meet'; if (st.step === 'work' && st.placed === HOUSE_BRICKS) st.step = 'done';
  W.house.set(st.placed, st.step === 'done'); man.g.visible = !['pile', 'first'].includes(st.step); if (man.g.visible) { him.x = MAN_AT.x; him.z = MAN_AT.z; him.dir = -.6 }
  showGate();
}
// ask the cloud for a newer game while the title is up
let started = false; const label = () => { $('start').textContent = saved ? 'להמשיך' : 'להתחיל'; $('fresh').hidden = !saved };
const syncing = pull().then(() => { if (!started) { st = store.st; saved = store.saved; label() } });
async function begin(isNew) {
  wake(); $('start').disabled = $('fresh').disabled = true; if (!isNew || !saved) await Promise.race([syncing, new Promise(r => setTimeout(r, 2500))]);
  if (!isNew || !saved) { st = store.st; if (store.saved) isNew = false } started = true; if (isNew && saved) { restart(); st = store.st }
  $('title').hidden = true; if (tired()) { $('hud').hidden = false; showWorld(); hud(); return sleep() }
  showWorld();
  if (isNew) { await film(); $('hud').hidden = false; $('goal').textContent = ''; mode = 'cine'; wakeAt = T; const t0 = T; cine = () => { const u = smooth((T - t0 - 1.6) / 3); return [lerp(2.6, 0, u), lerp(1.3, 3.8, u), lerp(9.8, 15, u), 0, lerp(.4, 1.5, u), lerp(7, 6.6, u)] }; await wait(4.8); wakeAt = -1; cine = null; await ask('saba', 'איפה אני? זה לא הבית שלי... אין כאן אף אחד. טוב, מתחילים לבנות!', [['קדימה', 1]]) }
  $('hud').hidden = false; mode = 'play'; hud(); view.focus({ preventScroll: true }); perks();
}
let wakeAt = -1;
$('start').onclick = () => begin(!saved); $('fresh').onclick = () => { if (confirm('להתחיל מהתחלה? הבית והמטבעות יימחקו.')) begin(true) };

// ---------- loop
const camPos = new THREE.Vector3(6, 4, 16), camAt = new THREE.Vector3(0, 1.5, 0), v = new THREE.Vector3(), o3 = new THREE.Object3D(); let snap = true;
const turn = (a, b, u) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * u };
let bodyDir = me.dir, manDir = 0, wizDir = 1.2;
function step(dt) {
  T += dt; clockTick(dt); for (let i = waits.length; i--;) if (T >= waits[i][0]) waits.splice(i, 1)[0][1]();
  let mx = 0, mz = 0;
  if (mode === 'play' && !busy) {
    const f = keys.has('u') - keys.has('d'), s = keys.has('r') - keys.has('l');
    if (f || s) { mx = -Math.sin(yaw) * f + Math.cos(yaw) * s; mz = -Math.cos(yaw) * f - Math.sin(yaw) * s; if (s && !drag && !inside) yaw -= s * dt * .85 }
    else if (walkTo) { const dx = walkTo.x - me.x, dz = walkTo.z - me.z, d = Math.hypot(dx, dz); if (walkTo.use && near?.[0] === walkTo.use) { const n = near; walkTo = null; if (n[2]) act() } else if (d < .15 || T - walkTo.t > 12) walkTo = null; else { mx = dx; mz = dz } }
    const l = Math.hypot(mx, mz);
    if (l) {
      const sp = 5.6 * Math.min(1, l > .6 || f || s ? 1 : .6); me.dir = Math.atan2(mx, mz); const ox = me.x, oz = me.z; me.x += mx / l * sp * dt; me.z += mz / l * sp * dt;
      if (inside) keepInRoom(); else for (const q of wood ? F.solids : solids) { if (q === manSolid && !manHere() || q === gateSolid && !gate.g.visible || q[3] && !P.has(q[3])) continue; const dx = me.x - q[0], dz = me.z - q[1], d = Math.hypot(dx, dz) || .01, r = q[2] + .4; if (d < r) { me.x = q[0] + dx / d * r; me.z = q[1] + dz / d * r; if (walkTo && !walkTo.use || walkTo?.use && Math.hypot(me.x - ox, me.z - oz) < sp * dt * .5) { const side = (mx * dz - mz * dx) > 0 ? 1 : -1; me.x += -dz / d * -side * sp * dt * .9; me.z += dx / d * -side * sp * dt * .9 } } }
      const cx = wood ? WOOD.x : 0, lim = wood ? WOOD.r : R_WALK, r = Math.hypot(me.x - cx, me.z); if (r > lim && !inside) { me.x = cx + (me.x - cx) * lim / r; me.z *= lim / r }
      if (T > stepAt) { stepAt = T + .33; sfx.step() }
    }
    me.speed = lerp(me.speed, l ? 1 : 0, clamp(dt * 12));
  } else me.speed = lerp(me.speed, 0, clamp(dt * 12));

  near = mode === 'play' && !busy ? options()[0] || null : null; const pb = $('prompt'); pb.hidden = !near; if (near) { const s = near[2] ? `${near[1]} (רווח)` : near[1]; if (pb.textContent !== s) pb.textContent = s; pb.disabled = !near[2] }
  F.tick(dt, T, id => wood && free(id)); if (openAt > 0 && st.gate !== 2) gate.open(smooth((T - openAt) / 2.5)); target.visible = !!walkTo; { const k = P.tick(dt, T, me, wood, inside); if (k === 'kick') sfx.kick(); if (k === 'goal') { sfx.win(); toast('גול!'); spark = { x: 3, y: 2, z: 17, t: T } } } W.house.tick(dt, T); W.tick.forEach(f => f(T));
  for (const t in W.marks) { const m = W.marks[t]; m.visible = !wood && free(t); m.rotation.y = T * 2; m.position.y = 3.75 + Math.sin(T * 2.4) * .12 }

  // bodies glide, poses change 12 times a second like stop motion
  const q = Math.floor(T * 12) / 12; bodyDir = turn(bodyDir, me.dir, clamp(dt * 11)); saba.g.position.set(me.x, lift ? lift() : 0, me.z); saba.g.rotation.set(0, bodyDir, 0); saba.b.rotation.x = 0; saba.b.position.z = 0;
  const reach = u => { const a = Math.sin(clamp(u / .7) * Math.PI); return { aR: -1.7 * a, aL: -1.4 * a, lean: .16 * a } };
  if (mode === 'sleep' || back === 'sleep' && mode === 'panel') lie(q);
  else if (wakeAt >= 0) { const u = smooth((q - wakeAt - 1.7) / 1.3), l = 1 - u; me.dir = .25; saba.pose({ blink: q - wakeAt < 1.2, lL: -.9 * Math.sin(u * Math.PI), lR: -.9 * Math.sin(u * Math.PI), aL: -1.2 * Math.sin(u * Math.PI), aR: -1.2 * Math.sin(u * Math.PI), hy: u === 1 ? Math.sin((q - wakeAt - 3) * 2.4) * .6 : 0, brow: u * .04, y: .36 * l }); saba.b.rotation.x = -Math.PI / 2 * l }
  else if (partyAt > 0 && T > partyAt - 1 && T < partyAt + 8 && mode === 'cine') { const a = Math.abs(Math.sin(q * 5)); const p = { aL: -2.7 + a * .3, aR: -2.7 + a * .3, oL: .4, oR: .4, y: a * .22, talk: 1, brow: .04 }; saba.pose(p); man.pose({ ...p, y: a * .1 }) }
  else if (lift) saba.pose({ ...idlePose(q), aL: -2.5 + Math.sin(q * 7) * .3, aR: -2.5 - Math.sin(q * 7) * .3, oL: .4, oR: .4, talk: .8, brow: .04 });
  else saba.pose(me.speed > .1 ? walkPose(q, me.speed) : { ...idlePose(q), ...(q - gesture < .7 && gesture ? reach(q - gesture) : {}), ...(mode === 'panel' && !him.talk ? { talk: 0, aR: -.5, eR: -1.1 } : {}) });
  if (man.g.visible && !(partyAt > 0 && T > partyAt - 1 && T < partyAt + 8 && mode === 'cine')) { manDir = turn(manDir, him.dir, clamp(dt * 7)); man.pose(him.moving ? walkPose(q * .8, .8) : { ...idlePose(q + 5), ...(him.talk ? { talk: Math.abs(Math.sin(q * 8)), aR: -.7 - Math.sin(q * 3) * .25, eR: -.9 } : {}), aL: 0 }) }
  if (wiz.g.visible) { wizDir = turn(wizDir, sage.dir, clamp(dt * 7)); wiz.g.position.set(sage.x, 0, sage.z); wiz.g.rotation.y = wizDir; const up = mode === 'cine' && st.gate === 1 && wand.visible; wiz.pose({ ...idlePose(q + 9), aR: -.9, eR: -.6, ...(sage.talk ? { talk: Math.abs(Math.sin(q * 8)), aL: -.5 - Math.sin(q * 3) * .25, eL: -.9 } : {}), ...(up ? { aR: -2 + Math.sin(q * 6) * .25, eR: -.2 } : {}) }); if (up) saba.pose({ aR: -1.9 + Math.sin(q * 6) * .25, eR: -.2, brow: .04, talk: .6 }) }
  man.g.position.set(him.x, 0, him.z); man.g.rotation.y = him.moving ? him.dir : manDir;

  flying.visible = fly >= 0 && T - fly < 1.1; if (flying.visible) { const u = (T - fly) / 1.1; flying.position.set(me.x, 2.6 + u * 1.5, me.z); flying.rotation.y = u * 14; flying.scale.setScalar(1 - smooth((u - .6) / .4)) }
  const pu = partyAt > 0 ? (T - partyAt) / 5 : -1; conf.visible = pu > 0 && pu < 1; if (!conf.visible && spark && T >= spark.t && T < spark.t + 1.6) { conf.visible = true; const u = (T - spark.t) / 1.6; cf.forEach((c, i) => { o3.scale.setScalar(1 - u * .8); o3.position.set(spark.x + Math.cos(c[0]) * c[1] * .5 * u, Math.max(.05, spark.y + (c[3] - .3) * 4 * u - 2 * u * u), spark.z + Math.sin(c[0]) * c[1] * .5 * u); o3.updateMatrix(); conf.setMatrixAt(i, o3.matrix) }); o3.scale.setScalar(1); conf.instanceMatrix.needsUpdate = true }
  else if (conf.visible) { cf.forEach((c, i) => { const s = pu * 5; o3.position.set(PLOT.x + Math.cos(c[0]) * c[1] * Math.min(1, s), Math.max(.05, 4.5 + c[2] * s - 5 * s * s * .8), PLOT.z + Math.sin(c[0]) * c[1] * Math.min(1, s) + 1); o3.updateMatrix(); conf.setMatrixAt(i, o3.matrix) }); conf.instanceMatrix.needsUpdate = true }

  // camera
  if (inside && !cine) { const k = Math.max(1, 1.45 / cam.aspect); camPos.set(ROOM.x, 5.4 * k, 11.2 * k); camAt.set(ROOM.x, 1, -.2) }
  else if (cine) { const c = cine(); camPos.set(c[0], c[1], c[2]); camAt.set(c[3], c[4], c[5]) }
  else { v.set(me.x + Math.sin(yaw) * Math.cos(pitch) * dist, 1.5 + Math.sin(pitch) * dist, me.z + Math.cos(yaw) * Math.cos(pitch) * dist); const u = snap ? 1 : 1 - Math.exp(-dt * 7); camPos.lerp(v, u); camAt.lerp(v.set(me.x, 1.55 + (me.up || 0) * .75, me.z), snap ? 1 : 1 - Math.exp(-dt * 10)); snap = false }
  if (wood) F.clear(camPos, camAt, cine && st.wood === TREES); cam.position.copy(camPos); cam.lookAt(camAt); W.sun.position.set(camAt.x - 10, 19, camAt.z + 13); W.sun.target.position.set(camAt.x, 0, camAt.z);
}
let last = 0; const frame = now => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; step(dt); if ($('title').hidden && $('film').hidden || !drawn) { R.render(S, cam); drawn = true } }; let drawn = false;
R.setAnimationLoop(frame); if (!saved) $('film').querySelector('video').preload = 'auto'; // 9 MB, so only once the world is up
$('start').disabled = false; label(); $('start').focus();

// for checks on a local server only
if (location.hostname === 'localhost') window.game = { get st() { return st }, me, him, get mode() { return mode }, get inside() { return inside }, get wood() { return wood }, F, P, sage, room, set yaw(v) { yaw = v }, store, get near() { return near }, W, R, S, cam, step, saba, man, look: f => { cine = f } };
