// English: ABC letters only. No DOM here, so it can be tested on its own.
export const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
export const NAMES = { A: 'אֵיי', B: 'בִּי', C: 'סִי', D: 'דִּי', E: 'אִי', F: 'אֶף', G: 'גִ׳י', H: 'אֵייץ׳', I: 'אַיי', J: 'גֵ׳יי', K: 'קֵיי', L: 'אֶל', M: 'אֶם', N: 'אֶן', O: 'אוֹ', P: 'פִּי', Q: 'קְיוּ', R: 'אַר', S: 'אֶס', T: 'טִי', U: 'יוּ', V: 'וִי', W: 'דַאבֶּל יוּ', X: 'אֶקְס', Y: 'וַואי', Z: 'זִי' };
const POOL = [6, 10, 14, 18, 22, 26]; // letters in play at each level
const ALIKE = { B: 'DPQ', D: 'BPQ', P: 'BDQ', Q: 'PGD', G: 'QCJ', M: 'NW', N: 'MHU', U: 'VN', V: 'UWY', W: 'MV', E: 'FA', F: 'ET', H: 'NK', C: 'GO', O: 'CQ', J: 'GI', Y: 'VX', A: 'EI', R: 'PK', K: 'RX', X: 'KY', S: 'ZC', Z: 'SX', T: 'FI', I: 'JT', L: 'KT' };
const NEVER = { I: 'L', L: 'I' }; // capital I and small l look the same
const of = a => a[Math.floor(Math.random() * a.length)], mix = a => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
const L = s => `<bdi dir="ltr" class="en">${s}</bdi>`;
const strip = (a, b) => L(ABC.slice(Math.max(0, a), b + 1).join(' '));

function options(x, pool, level) {
  const ok = c => c !== x && !(NEVER[x] || '').includes(c), near = level > 2 ? [...ALIKE[x]].filter(c => pool.includes(c) && ok(c)) : [];
  const out = mix(near).slice(0, 2); for (const c of mix(pool.filter(ok))) if (out.length < 3 && !out.includes(c)) out.push(c); return mix([x, ...out]);
}
let recent = [];
// kind: 'pair' big letter to small one, 'hear' a spoken letter, 'next' what comes after
export function makeLetter(kind, level, voice = false) {
  const pool = ABC.slice(0, POOL[level - 1]); let x, n = 0;
  do x = of(kind === 'next' ? pool.slice(2) : pool); while (recent.includes(kind + x) && n++ < 20);
  recent.push(kind + x); recent = recent.slice(-5); const i = ABC.indexOf(x), t = { topic: 'abc', level, kind, letter: x };
  if (kind === 'pair') {
    const flip = level > 3 && Math.random() < .5, c = options(x, pool, level), lo = s => s.toLowerCase();
    return { ...t, q: flip ? 'זו אות קטנה. איזו אות גדולה מתאימה לה?' : 'זו אות גדולה. איזו אות קטנה מתאימה לה?', big: flip ? lo(x) : x, ans: flip ? x : lo(x), choices: flip ? c : c.map(lo), h: [`האות הזאת נקראת ${NAMES[x]}. נסה לחפש אות עם אותו שם.`, `הורדתי תשובה אחת לא נכונה. תסתכל על הצורה: ${flip ? 'האות הגדולה' : 'האות הקטנה'} של ${NAMES[x]}.`, `${L(`${x} ${lo(x)}`)} הן אותה אות. תבחר בה.`] };
  }
  if (kind === 'hear') return { ...t, q: voice ? 'הציפור אומרת שם של אות. איזו אות שמעת?' : `איזו אות נקראת ${NAMES[x]}?`, say: voice ? x : '', ans: x, choices: options(x, pool, level), h: [voice ? `הציפור אמרה ${NAMES[x]}. אפשר ללחוץ ולשמוע שוב.` : `האות הזאת נמצאת כאן: ${strip(i - 2, i + 2)}`, `היא אחת מהאותיות האלה: ${strip(i - 1, i + 1)}`, `זו האות ${L(x)}. תבחר בה.`] };
  return { ...t, q: 'איזו אות באה אחרי האותיות האלה?', big: `${ABC[i - 2]} ${ABC[i - 1]} ?`, ans: x, choices: options(x, pool, level), h: [`תגיד בקול את האותיות מההתחלה: ${strip(0, i - 1)}, ומה אחר כך?`, `האות הבאה נקראת ${NAMES[x]}.`, `${strip(i - 2, i)}. תבחר ב־${L(x)}.`] };
}
