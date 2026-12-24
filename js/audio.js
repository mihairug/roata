// Motorul de sunet. Toate gongurile unei sesiuni sunt programate din start pe ceasul audio,
// nu pe timere JavaScript, pe care Android le încetinește când ecranul e stins.
import { S, song, marks, gongAt } from './store.js';

let ac, master, keep, bg = null, sched = [], songEl, songUrl, previewT;
const bufs = {};

function ctx() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });
    master = ac.createDynamicsCompressor();
    master.threshold.value = -10; master.ratio.value = 6; master.attack.value = .01;
    master.connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}
const load = n => bufs[n] ??= fetch(`sounds/${n}.ogg`).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(b => ctx().decodeAudioData(b)).catch(e => { delete bufs[n]; throw e; });

// Un ton de 30 Hz, practic inaudibil, ține pagina activă ca „player” cu ecranul stins.
function keepAlive(on) {
  if (!keep) {
    const sr = 8000, n = sr * 10, v = new DataView(new ArrayBuffer(44 + n * 2)), str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin(i / sr * 30 * Math.PI * 2) * 70, true);
    keep = new Audio(URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }))); keep.loop = true;
  }
  on ? keep.play().catch(() => {}) : keep.pause();
}

function strike(buf, when) {
  const s = ac.createBufferSource(), g = ac.createGain();
  g.gain.value = Math.pow(S.gv / 100, 1.6); s.buffer = buf; s.connect(g).connect(master); s.start(when);
  return s;
}
const bgLevel = () => Math.pow(S.bv / 100, 1.6) * 1.4;
function bgStop(fade = 1) {
  if (!bg) return;
  const b = bg, t = ac.currentTime; bg = null;
  b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, fade / 4);
  setTimeout(() => { b.stop(); b.g.disconnect(); }, fade * 1000 + 100);
}
let bgTok = 0;
async function bgStart(endAt = null) {
  const c = ctx(), tok = ++bgTok; bgStop(.6);
  if (S.bg === 'none') return;
  let node, stop;
  if (S.bg === 'piesa') {
    const f = await song.get(); if (!f || tok !== bgTok) return;
    songEl?.pause(); if (songUrl) URL.revokeObjectURL(songUrl);
    songEl = new Audio(songUrl = URL.createObjectURL(f.blob)); songEl.loop = true;
    const el = songEl; node = c.createMediaElementSource(el); await el.play(); stop = () => el.pause();
  } else {
    const b = await load('fundal-' + S.bg); if (tok !== bgTok) return;
    node = c.createBufferSource(); node.buffer = b; node.loop = true; node.start(0, 0); const n = node; stop = () => n.stop();
  }
  if (tok !== bgTok) { stop(); return; }
  const g = c.createGain(), t = c.currentTime;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(bgLevel(), t + 2.5);
  const e = endAt?.();                       // fundalul se stinge singur după gongul de final
  if (e > t + 3) g.gain.setTargetAtTime(0, e, 2.5);
  node.connect(g).connect(master); bg = { g, stop };
}

export const LAST_GAP = 4.5;                   // secunde între cele trei bătăi de la final
const cancel = () => { sched.forEach(s => { try { s.stop(); } catch {} }); sched = []; };

export const engine = {
  base: 0, ready: false, tok: 0,
  unlock() { ctx(); keepAlive(true); },
  running: () => ac?.state === 'running',
  // e = secunde scurse (negativ în timpul pregătirii); elapsed() le recitește după încărcare
  async start(elapsed, dur) {
    const tok = ++this.tok; this.ready = false; clearTimeout(previewT); cancel(); ctx(); keepAlive(true);
    const ev = [[0, S.first], ...marks(dur).map((m, i) => [m * 60, gongAt(i)]), ...[0, 1, 2].map(i => [dur * 60 + i * LAST_GAP, S.last])];
    const names = [...new Set(ev.map(x => x[1]))], got = {};
    await Promise.all(names.map(async n => { got[n] = await load('gong-' + n); }));
    if (tok !== this.tok) return;
    const place = () => { this.base = ac.currentTime - elapsed(); };
    place(); const e = elapsed();
    for (const [t, n] of ev) if (t >= e - .3) sched.push(strike(got[n], Math.max(ac.currentTime + .02, this.base + t)));
    this.ready = true;
    await bgStart(() => this.base + dur * 60 + 2 * LAST_GAP).catch(() => {});
  },
  // diferența dintre ceasul audio și ceasul real; mare = telefonul a adormit pagina
  drift: e => ac.currentTime - engine.base - e,
  pause() { this.tok++; bgTok++; this.ready = false; cancel(); bgStop(1); keepAlive(false); },
  // după final lăsăm gongurile să sune până la capăt
  release() { this.tok++; this.ready = false; const s = sched; sched = []; setTimeout(() => { if (!this.ready && !sched.length) { bgTok++; bgStop(2); keepAlive(false); } }, 24000); return s; },
  poke() { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); if (keep?.paused) keep.play().catch(() => {}); },
  level() { bg?.g.gain.setTargetAtTime(bgLevel(), ac.currentTime, .1); },
  async tryGong(n) { ctx(); cancel(); const b = await load('gong-' + n); cancel(); sched.push(strike(b, ac.currentTime + .02)); },
  async tryBg() { clearTimeout(previewT); await bgStart(); previewT = setTimeout(() => { bgTok++; bgStop(2); }, 9000); },
  hush() { clearTimeout(previewT); if (!ac) return; bgTok++; cancel(); bgStop(.6); },
  get ctx() { return ac; }, get out() { return master; }, get pending() { return sched.length; }, get bg() { return !!bg; },
};
