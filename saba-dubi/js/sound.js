// Small synthesised sounds, plus the recorded victory tune.
let ac, on = true; const win = new Audio('music/saba-dubi-victory.mp3'); win.preload = 'auto'; win.volume = .8;
export const wake = () => { try { ac ||= new AudioContext(); ac.resume() } catch { } };
export const setSound = v => { on = v; win.muted = !v };
function tone(f, at, len, type = 'sine', vol = .12, to = f) {
  if (!on || !ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
// A spoken English letter; voices that run on the computer itself come first
const voice = () => { const v = (window.speechSynthesis?.getVoices() || []).filter(v => /^en/i.test(v.lang)); return v.find(x => x.localService) || v[0] };
window.speechSynthesis?.getVoices(); export const canSay = () => on && !!voice();
export function say(x) { const v = voice(); if (!on || !v) return; const u = new SpeechSynthesisUtterance(x); u.voice = v; u.lang = v.lang; u.rate = .75; speechSynthesis.cancel(); speechSynthesis.speak(u) }
export const sfx = {
  magic: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .07, .4, 'sine', .08)),
  step: () => tone(95 + Math.random() * 25, 0, .07, 'triangle', .05, 60),
  coin: () => { tone(988, 0, .1, 'triangle', .13); tone(1319, .08, .35, 'triangle', .13) },
  brick: () => { tone(170, 0, .16, 'triangle', .3, 65); tone(420, 0, .05, 'sine', .08, 200) },
  hint: () => { tone(392, 0, .14, 'sine', .1); tone(440, .13, .2, 'sine', .1) },
  baa: () => { for (let i = 0; i < 5; i++) tone(i % 2 ? 430 : 480, i * .07, .09, 'sawtooth', .035) },
  quack: () => { for (let i = 0; i < 3; i++) tone(420, i * .17, .11, 'sawtooth', .05, 260) },
  boing: () => tone(180, 0, .32, 'sine', .16, 620),
  kick: () => tone(210, 0, .11, 'triangle', .25, 80),
  pop: () => tone(300, 0, .1, 'sine', .12, 620),
  win: () => { win.currentTime = 0; win.play().catch(() => { }) }
};
