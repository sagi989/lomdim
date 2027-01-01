// Progress: kept in this browser, and copied to the cloud when a family code is on.
// The cloud record holds only game numbers. No names and nothing personal.
import { newTopic, TOPICS, MAX } from './tasks.js';
import { ITEMS } from './furniture.js';

const DB = 'https://chess-lomdim-default-rtdb.europe-west1.firebasedatabase.app/saba/';
const KEY = 'saba-dubi-1', FAM = 'saba-dubi-family', AB = 'abcdefghjkmnpqrstuvwxyz23456789';
export const DAY_LIMIT = 60 * 60, HOUSE = 20;
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };
export const blank = () => ({ g: 0, rev: 0, step: 'pile', coins: 0, held: 0, placed: 0, solved: 0, last: '', items: {}, day: today(), secs: 0, dayN: 0, best: 0, gate: 0, wood: 0, gifts: 0, topics: Object.fromEntries(TOPICS.map(t => [t, newTopic()])) });

// Anything read from disk or cloud goes through here
const int = (v, max, d = 0) => Number.isFinite(+v) ? Math.min(max, Math.max(0, Math.floor(+v))) : d, num = (v, m) => Number.isFinite(+v) ? Math.min(m, Math.max(-m, +v)) : 0;
export function clean(s) {
  if (!s || typeof s !== 'object' || !['pile', 'first', 'meet', 'work', 'done'].includes(s.step)) return null;
  const o = blank(); o.step = s.step; o.last = [...TOPICS, 'abc1', 'abc2', 'abc3'].includes(s.last) ? s.last : ''; o.gate = o.step === 'done' ? int(s.gate, 2) : 0; // 1 has the key, 2 open
  for (const [k, m] of [['g', 1e6], ['rev', 1e9], ['coins', 1e5], ['solved', 1e6], ['dayN', 1e4], ['best', 1e4], ['wood', 20], ['gifts', 99]]) o[k] = int(s[k], m);
  o.placed = int(s.placed, HOUSE); o.held = int(s.held, HOUSE - o.placed); if (o.step === 'done') { o.placed = HOUSE; o.held = 0 }
  if (/^\d{4}-\d\d-\d\d$/.test(s.day)) { o.day = s.day; o.secs = int(s.secs, 86400) }
  for (const t of TOPICS) { const a = s.topics?.[t] || {}, b = o.topics[t]; for (const k of ['done', 'first', 'streak', 'miss']) b[k] = int(a[k], 1e6); b.level = Math.max(1, int(a.level, MAX, 2)); b.recent = Array.isArray(a.recent) ? a.recent.slice(-8).map(v => v ? 1 : 0) : [] }
  for (const k in ITEMS) if (s.items?.[k]) o.items[k] = { x: num(s.items[k].x, 5), z: num(s.items[k].z, 5), r: int(s.items[k].r, 3) };
  return o;
}
const read = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };

export const store = { st: clean(read(KEY)) || blank(), saved: !!clean(read(KEY)), fam: { code: '', pin: '', at: 0 }, status: '' };
{ const f = read(FAM); if (f) store.fam = { code: cleanCode(f.code) || '', pin: /^[0-9a-f]{64}$/.test(f.pin) ? f.pin : '', at: int(f.at, 1e14) } }
export const saveFam = () => { store.fam.at = Date.now(); write(FAM, store.fam); soon() };
export const save = () => { store.st.rev++; write(KEY, store.st); soon() };
export const saveTime = () => write(KEY, store.st);
export function restart() { const o = store.st, n = blank(); n.g = o.g + 1; n.day = o.day; n.secs = o.secs; store.st = n; save() } // starting over does not give a new hour

export function cleanCode(t) { const c = String(t ?? '').toLowerCase().replace(/[^a-z0-9]/g, ''); return c.length === 16 && [...c].every(x => AB.includes(x)) ? c : null }
export const newCode = () => { let s = ''; while (s.length < 16) for (const x of crypto.getRandomValues(new Uint8Array(32))) if (x < 248 && s.length < 16) s += AB[x % 31]; return s };
export const showCode = c => c.match(/.{4}/g).join('-');
export async function hashPin(p) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('saba-dubi:' + p)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') }

// Further along wins: a newer restart, then more tasks solved, then more saves
export const ahead = (a, b) => a.g - b.g || a.solved - b.solved || a.rev - b.rev;
const get = async (code, ms = 6000) => { const r = await fetch(`${DB}${code}.json`, { cache: 'no-store', signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(r.status); const v = await r.json(); return v ? JSON.parse(v.s) : null };
function takeFam(f) { if (f && f.at > store.fam.at && /^[0-9a-f]{64}$/.test(f.pin)) { store.fam.pin = f.pin; store.fam.at = int(f.at, 1e14); write(FAM, store.fam) } }
const sayFail = e => store.status = /40[13]/.test(e.message) ? 'הענן עוד לא הופעל למשחק הזה. בינתיים הכול נשמר במחשב.' : 'אין כרגע חיבור לענן. הכול נשמר במחשב ויעלה בהמשך.';
const okay = () => store.status = `שמור בענן. עודכן בשעה ${new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`;

// Returns true when the cloud had a more advanced game and it was loaded
export async function pull(code = store.fam.code) {
  if (!code) return false;
  try {
    const c = await get(code); okay(); if (!c) return false; const r = clean(c.st); takeFam(c.fam); if (!r) return false;
    const l = store.st, secs = r.day === l.day ? Math.max(r.secs, l.secs) : null, win = ahead(r, l) > 0; if (win) store.st = r;
    if (secs !== null) store.st.secs = secs; else if (l.day > store.st.day) { store.st.day = l.day; store.st.secs = l.secs }
    write(KEY, store.st); if (win) store.saved = true; return win;
  } catch (e) { sayFail(e); return false }
}
let timer, busy = false, again = false;
export async function push() {
  clearTimeout(timer); const { code } = store.fam; if (!code) return; if (busy) { again = true; return } busy = true;
  try {
    const c = await get(code), r = clean(c?.st); takeFam(c?.fam);
    if (r && (r.g - store.st.g || r.solved - store.st.solved) > 0) store.status = 'בענן יש משחק מתקדם יותר, ממחשב אחר. הוא ייטען בכניסה הבאה.';
    else { const b = await fetch(`${DB}${code}.json`, { method: 'PUT', body: JSON.stringify({ v: 1, s: JSON.stringify({ st: store.st, fam: { pin: store.fam.pin, at: store.fam.at } }) }), signal: AbortSignal.timeout(8000) }); if (!b.ok) throw new Error(b.status); okay() }
  } catch (e) { sayFail(e) }
  busy = false; if (again) { again = false; soon() }
}
function soon() { clearTimeout(timer); if (store.fam.code) timer = setTimeout(push, 3000) }
