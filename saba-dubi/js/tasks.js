// Grade 3 arithmetic. No DOM here, so it can be tested on its own.
// Each topic has its own level (1-6). The first three tasks quietly find the level, then it climbs slowly.
export const MAX = 6;
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), of = a => a[ri(0, a.length - 1)];
const x = s => `<bdi dir="ltr">${s}</bdi>`;
const T = n => Math.floor(n / 10) * 10, H = n => Math.floor(n / 100) * 100;

const addStory = [(a, b) => `בבאר יש ${a} דליי מים. שפכו פנימה עוד ${b} דליים. כמה דליים יש עכשיו?`, (a, b) => `בבוקר שאב סבא דובי ${a} ליטר מים, ובערב עוד ${b} ליטר. כמה ליטרים בסך הכול?`];
const subStory = [(a, b) => `בבאר היו ${a} דליי מים. השתמשו ב־${b} דליים. כמה נשארו?`, (a, b) => `צריך ${a} ליטר מים, וכבר שאבנו ${b} ליטר. כמה ליטרים עוד חסרים?`];
function add(l) {
  if (l === 6) {
    const a = ri(120, 480), b = ri(110, 390), c = ri(60, 105), s = a + b;
    return { e: `${a} + ${b} − ${c}`, ans: s - c, q: `בבאר היו ${a} ליטר מים. ירד גשם ונוספו ${b} ליטר, ואז השקו את הגינה ב־${c} ליטר. כמה ליטרים נשארו?`, h: [`יש כאן שני שלבים: קודם מוסיפים את הגשם, ואחר כך מורידים את ההשקיה.`, `שלב ראשון: ${x(`${a} + ${b} = ${s}`)}. עכשיו תוריד מזה ${c}.`] };
  }
  let a, b; const plus = Math.random() < .5;
  if (l === 1) { a = ri(5, 12); b = ri(3, 8) }
  if (l === 2) { a = ri(2, 5) * 10 + ri(1, 4); b = ri(1, 4) * 10 + ri(1, 5) }
  if (l === 3) { a = ri(2, 5) * 10 + ri(5, 9); b = ri(1, 3) * 10 + ri(5, 9) }
  if (l === 4) { a = ri(2, 5) * 100 + ri(1, 4) * 10 + ri(1, 4); b = ri(1, 4) * 100 + ri(1, 5) * 10 + ri(1, 5) }
  if (l === 5) { a = ri(2, 5) * 100 + ri(4, 8) * 10 + ri(5, 9); b = ri(1, 3) * 100 + ri(3, 9) * 10 + ri(5, 9) }
  const s = a + b;
  if (plus) return { e: `${a} + ${b}`, ans: s, q: of(addStory)(a, b), h: l === 1
    ? [`תתחיל מהמספר ${Math.max(a, b)} ותספור הלאה עוד ${Math.min(a, b)}.`, `אפשר לעבור דרך 10: כמה חסר ל־${Math.max(a, b)} כדי להגיע ל${Math.max(a, b) < 10 ? '־10' : '־20'}?`]
    : l < 4 ? [`תפרק לעשרות וליחידות: קודם מחברים עשרות, ואחר כך יחידות.`, `עשרות: ${x(`${T(a)} + ${T(b)} = ${T(a) + T(b)}`)}. יחידות: ${x(`${a % 10} + ${b % 10} = ${a % 10 + b % 10}`)}. עכשיו תחבר את שתי התוצאות.`]
      : [`תפרק למאות, לעשרות וליחידות, ותחבר כל קבוצה לבד.`, `מאות: ${H(a) + H(b)}. עשרות: ${T(a % 100) + T(b % 100)}. יחידות: ${a % 10 + b % 10}. עכשיו תחבר את שלושתם.`] };
  const p = T(b) || b;
  return { e: `${s} − ${b}`, ans: a, q: of(subStory)(s, b), h: l === 1
    ? [`תתחיל מ־${s} ותספור אחורה ${b} צעדים.`, `אפשר גם הפוך: כמה צריך להוסיף ל־${b} כדי להגיע ל־${s}?`]
    : l < 4 ? [`תוריד בשני צעדים: קודם את העשרות של ${b}, ואחר כך את היחידות.`, `${x(`${s} − ${p} = ${s - p}`)}. עכשיו תוריד עוד ${b - p}.`]
      : [`תוריד בצעדים: קודם מאות, אחר כך עשרות, ובסוף יחידות.`, `${x(`${s} − ${H(b)} = ${s - H(b)}`)}, ואז ${x(`${s - H(b)} − ${T(b % 100)} = ${s - H(b) - T(b % 100)}`)}. עכשיו תוריד עוד ${b % 10}.`] };
}
const mulStory = [(a, b) => `בלול יש ${a} קינים, ובכל קן ${b} ביצים. כמה ביצים יש בסך הכול?`, (a, b) => `סבא דובי מילא ${a} תבניות, ובכל תבנית ${b} ביצים. כמה ביצים הוא אסף?`];
const fact = l => l === 1 ? of([2, 5, 10]) : l === 2 ? of([3, 4]) : l === 3 ? of([4, 6, 7]) : of([7, 8, 9]);
function mul(l) {
  let a, b;
  if (l <= 4) { b = fact(l); a = l === 1 ? ri(2, 10) : ri(3, 9) }
  if (l === 5) { a = ri(3, 9); b = ri(2, 9) * 10 }
  if (l === 6) { a = ri(3, 8); b = ri(1, 4) * 10 + ri(2, 8) }
  const h = l === 5 ? [`${b} זה ${b / 10} עשרות. כמה עשרות יש ב־${a} פעמים?`, `${x(`${a} × ${b / 10} = ${a * b / 10}`)}, וזה מספר העשרות. עכשיו תכפיל ב־10.`]
    : l === 6 ? [`תפרק את ${b} לעשרות וליחידות, ותכפיל כל חלק ב־${a}.`, `${x(`${a} × ${T(b)} = ${a * T(b)}`)}, וגם ${x(`${a} × ${b % 10} = ${a * (b % 10)}`)}. עכשיו תחבר.`]
      : [`${a} פעמים ${b}: זה כמו לחבר ${b} שוב ושוב, ${a} פעמים.`, `${x(`${a - 1} × ${b} = ${(a - 1) * b}`)}. חסרה עוד קבוצה אחת של ${b}.`];
  return { e: `${a} × ${b}`, ans: a * b, q: of(mulStory)(a, b), h, dots: l <= 3 ? [a, b] : null };
}
const divStory = [(n, d) => `סבא דובי קטף ${n} גזרים, ומחלק אותם שווה בשווה ל־${d} ארגזים. כמה גזרים יהיו בכל ארגז?`, (n, d) => `יש ${n} מלפפונים. בכל ארגז נכנסים ${d}. כמה ארגזים אפשר למלא?`];
function div(l) {
  if (l === 5) {
    const d = of([3, 4, 5, 6]), k = ri(3, 9), r = ri(1, d - 1), n = d * k + r;
    return { e: null, ans: r, q: `סבא דובי קטף ${n} עגבניות, ושם ${d} בכל ארגז. הוא מילא כמה ארגזים שלמים שאפשר. כמה עגבניות נשארו בלי ארגז?`, h: [`תספור בקפיצות של ${d} ותעצור לפני שעוברים את ${n}.`, `${x(`${k} × ${d} = ${k * d}`)}, וזה הכי קרוב ל־${n} בלי לעבור. כמה חסר מ־${k * d} עד ${n}?`] };
  }
  let d, k;
  if (l <= 4) { d = fact(l); k = ri(3, l === 1 ? 10 : 9) }
  if (l === 6) { d = ri(2, 6); k = ri(12, Math.floor(96 / d)); if (k % 10 === 0) k++ }
  const n = d * k;
  return { e: `${n} ÷ ${d}`, ans: k, q: of(divStory)(n, d), h: l === 6
    ? [`תפרק את ${n} לשני מספרים שקל לחלק ב־${d}.`, `${x(`${n} = ${d * T(k)} + ${n - d * T(k)}`)}. תחלק כל חלק ב־${d}, ותחבר.`]
    : [`חילוק הוא כפל הפוך: איזה מספר כפול ${d} נותן ${n}?`, `${x(`${k - 1} × ${d} = ${(k - 1) * d}`)}. זה עוד לא ${n}. כמה קבוצות צריך?`] };
}
const gen = { add, mul, div };
export const TOPICS = [...Object.keys(gen), 'abc']; // abc: see letters.js
export const newTopic = () => ({ level: 2, done: 0, first: 0, streak: 0, miss: 0, recent: [] });

const recent = [];
export function makeTask(topic, level) {
  let t, n = 0; do t = gen[topic](level); while (recent.includes(t.q) && n++ < 20);
  recent.push(t.q); if (recent.length > 12) recent.shift();
  t.h.push(`${t.e ? x(`${t.e} = ${t.ans}`) : `התשובה היא ${t.ans}`}. תכתוב את זה בעצמך, ובמשימה הבאה תנסה לבד.`);
  return { ...t, topic, level };
}
// firstTry: solved with no mistake
export function record(s, firstTry) {
  s.recent = [...(s.recent || []), firstTry ? 1 : 0].slice(-8);
  s.done++; if (firstTry) { s.first++; s.streak++; s.miss = 0 } else { s.streak = 0; s.miss++ }
  let step = 0;
  if (s.done <= 3) step = firstTry ? (s.done === 1 ? 2 : 1) : -1;
  else if (s.streak >= 3) step = 1; else if (s.miss >= 2) step = -1;
  if (s.done > 3 && step) s.streak = s.miss = 0; if (s.done === 3) s.streak = s.miss = 0;
  s.level = Math.min(MAX, Math.max(1, s.level + step)); return s;
}
