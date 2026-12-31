// The parents' corner: behind a 4-digit code. It keeps a child out; it is not strong security.
import { store, saveFam, hashPin, newCode, showCode, cleanCode, push, pull, DAY_LIMIT } from './store.js';
import { MAX } from './tasks.js';

export const TOPIC_NAMES = { add: 'חיבור וחיסור', mul: 'כפל', div: 'חילוק', abc: 'אותיות באנגלית' };
export function verdict(t) {
  const n = t.recent.length, rate = n ? t.recent.reduce((a, b) => a + b, 0) / n : 0;
  if (n < 4) return ['new', 'עוד אין מספיק משימות'];
  if (t.level >= 5 && rate >= .75) return ['know', 'יודע'];
  if (rate < .5 || t.level === 1) return ['weak', 'צריך חיזוק'];
  return ['mid', 'בתהליך'];
}
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e };
const btn = (t, f, main) => { const b = el('button', t, main ? 'main' : ''); b.type = 'button'; b.onclick = f; return b };

// ui: { text, actions } elements; close(): back to the game; loaded(): the cloud brought a newer game
export function parents(ui, close, loaded) {
  const show = (nodes, acts) => { ui.text.replaceChildren(...nodes); ui.actions.replaceChildren(...acts); ui.actions.querySelector('input,button')?.focus() };
  const form = (label, fn, extra = [], o = {}) => {
    const f = el('form'), i = el('input'), go = btn('המשך', null, true), msg = el('p', '', 'hint'); go.type = 'submit'; msg.hidden = true; msg.setAttribute('role', 'alert');
    i.setAttribute('aria-label', label); i.autocomplete = 'off'; i.dir = 'ltr';
    if (o.code) { i.className = 'code'; i.maxLength = 24 } else { i.type = 'password'; i.inputMode = 'numeric'; i.maxLength = 4; i.oninput = () => i.value = i.value.replace(/\D/g, '') }
    f.onsubmit = async e => { e.preventDefault(); go.disabled = true; const err = await fn(i.value); go.disabled = false; if (err) { msg.textContent = err; msg.hidden = false; i.value = ''; i.focus() } };
    f.append(i, go, ...extra, btn('חזרה', close)); show([el('p', label), msg], [f]);
  };
  const setPin = () => form('כאן רואים איך הילד מתקדם. בחרו קוד הורים בן 4 ספרות:', async a => {
    if (a.length !== 4) return 'צריך 4 ספרות.';
    form('כתבו את הקוד שוב, כדי לוודא:', async b => { if (a !== b) { setPin(); return } store.fam.pin = await hashPin(a); saveFam(); home() });
  });
  const enter = () => form('קוד הורים:', async p => { if (await hashPin(p) !== store.fam.pin) return 'הקוד לא נכון.'; home() }, store.fam.code ? [btn('שכחתי את הקוד', forgot)] : []);
  const forgot = () => form('כתבו את הקוד המשפחתי, ואז תוכלו לבחור קוד הורים חדש:', async c => { if (cleanCode(c) !== store.fam.code) return 'זה לא הקוד המשפחתי של המשחק הזה.'; setPin() }, [], { code: true });
  const join = () => form('כתבו את הקוד המשפחתי מהמחשב השני:', async t => {
    const c = cleanCode(t); if (!c) return 'בקוד יש 16 אותיות ומספרים. כדאי לבדוק שוב.';
    store.fam.code = c; saveFam(); const newer = await pull(); await push(); newer ? loaded() : home();
  }, [], { code: true });
  const home = () => {
    const st = store.st, t = el('table'), min = Math.floor(st.secs / 60);
    t.innerHTML = '<thead><tr><th>נושא</th><th>מצב</th><th>רמה</th><th>משימות</th><th>נכון בפעם הראשונה</th></tr></thead>';
    const b = el('tbody'); for (const k in TOPIC_NAMES) { const s = st.topics[k], [c, w] = verdict(s), r = el('tr'), v = el('td'); v.append(el('span', w, 'tag ' + c)); r.append(el('td', TOPIC_NAMES[k]), v, el('td', `${s.level} מתוך ${MAX}`), el('td', String(s.done)), el('td', s.done ? Math.round(s.first / s.done * 100) + '%' : '')); b.append(r) } t.append(b);
    const code = el('div', '', 'cloud');
    if (store.fam.code) { const c = el('b', showCode(store.fam.code)); c.dir = 'ltr'; code.append(el('p', 'הקוד המשפחתי, לכניסה ממחשב אחר. כדאי לכתוב אותו במקום בטוח ולא לשתף:'), c, el('p', store.status || 'מתחבר לענן...')) }
    else code.append(el('p', 'המשחק נשמר רק בדפדפן הזה. קוד משפחתי שומר אותו גם בענן, ומאפשר להמשיך ממחשב אחר.'));
    show([el('p', `היום שיחקו ${min === 1 ? 'דקה אחת' : min + ' דקות'} מתוך ${DAY_LIMIT / 60}. נפתרו ${st.solved} משימות מאז ההתחלה.`), t, code],
      [btn('סגירה', close, true), ...(store.fam.code ? [btn('לשמור עכשיו בענן', async e => { e.target.disabled = true; await push(); home() })] : [btn('להפעיל שמירה בענן', async e => { e.target.disabled = true; store.fam.code = newCode(); saveFam(); await push(); home() }), btn('יש לי קוד ממחשב אחר', join)]), btn('לשנות קוד הורים', setPin)]);
  };
  store.fam.pin ? enter() : setPin();
}
