// Cele trei teme. Fiecare știe să-și deseneze pagina principală, sesiunea și o zi din calendar.
import { S } from './store.js';
import { TAU, rnd, moon, pol, ring, sunWheel, boldWheel, brushRing, streaks, inkWheel } from './draw.js';
import { phase, moonDay } from './zi.js';
const $ = s => document.querySelector(s), mins = a => a.reduce((s, x) => s + x.m, 0);

// Robă: câte spițe are roata și cât durează una, în minute
export const spokes = dur => { const n = S.iv ? Math.ceil(dur / S.iv - 1e-9) : 8; return n > 24 || !S.iv ? { n: Math.min(24, n), len: dur / Math.min(24, n) } : { n, len: S.iv }; };

// Robă: rotirea. SPEED în grade pe milisecundă (o tură la 80 s), RAMP = cât durează pornirea și oprirea
const SPEED = 360 / 80000, RAMP = 3000;
let spin = {};
const turnAt = now => { const d = now - spin.t, k = Math.min(d, RAMP), to = spin.run ? SPEED : 0; return [spin.a + spin.v * k + (to - spin.v) * k * k / (2 * RAMP) + to * Math.max(0, d - RAMP), spin.v + (to - spin.v) * k / RAMP]; };

const zoriScene = () => {
  let st = ''; for (let i = 0; i < 60; i++) st += `<circle cx="${(rnd(i) * 420 - 60).toFixed(0)}" cy="${(rnd(i + 70) * 420).toFixed(0)}" r="${(.6 + rnd(i + 30) * 1.1).toFixed(1)}" fill="#fff" opacity="${(.35 + rnd(i + 50) * .6).toFixed(2)}"/>`;
  const g = (n, a, b, c) => `<linearGradient id="${n}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset=".72" stop-color="${c}"/></linearGradient>`;
  // straturi separate: placa grafică le mișcă fără să redesenăm scena
  const L = (c, x) => `<svg class="scene ${c}" viewBox="0 0 300 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${x}</svg>`;
  return L('', `<defs>${g('za', '#081c28', '#0f3546', '#2b6170')}</defs>
  <rect x="-100" y="-200" width="500" height="840" fill="#081c28"/><rect x="-100" width="500" height="640" fill="url(#za)"/>`) + L('st', st) + L('dawn', `<defs>${g('zb', '#3f7f8f', '#e9a986', '#ffd5a0')}</defs><rect x="-100" y="-200" width="500" height="201" fill="#3f7f8f"/><rect x="-100" width="500" height="640" fill="url(#zb)"/>`)
  + L('sunl', `<g class="sun" transform="translate(150,240)">${sunWheel()}</g>`) + L('', `<path fill="#2c6070" d="M-100 420C-60 440-30 446 0 432 40 398 70 420 110 404S190 372 226 398 280 408 300 392 380 380 400 400V640H-100Z"/><path fill="#1a4555" d="M-100 460C-60 440-30 484 0 470 50 436 96 462 140 446S236 420 300 456 380 460 400 440V640H-100Z"/><path fill="#0b2430" d="M-100 480C-60 490-30 496 0 486 60 470 100 494 160 482S260 466 300 484 380 490 400 480V640H-100Z"/>`);
};

export const T = {
  zori: {
    name: 'Zori', moon: ['#fbeedd', '#2b5566'], color: '#081c28',
    icon: () => `<svg viewBox="-122 -122 244 244" aria-hidden="true">${sunWheel()}</svg>`,
    home: h => { const f = phase(Date.now()); return `<div class="s dark">${zoriScene()}<div class="moon"><svg width="22" height="22" viewBox="-11 -11 22 22" aria-hidden="true">${moon(f, 10, '#fbeedd', '#2b5566')}</svg>${moonDay(new Date()).name}</div>
      <button class="go sunbtn" data-a="start" aria-label="Începe sesiunea"></button><button class="foot" data-a="go:set"><span class="big">${S.dur} min</span>${h.sub}</button>${h.nav}</div>`; },
    session: h => `<div class="s dark">${zoriScene()}<div class="foot"><div class="big tm"></div><div class="nx"></div></div>${h.ctl}</div>`,
    // o singură animație pe toată sesiunea: soarele apune în pregătire, apoi răsare până la final
    mount({ run, prep, dur, e }) {
      const box = $('#app'), k = Math.max(box.clientWidth / 300, box.clientHeight / 640), y = v => `translate3d(0,${((v - 240) * k).toFixed(2)}px,0)`;
      const o = { duration: (prep + dur * 60) * 1000, fill: 'both' }, at = prep / (prep + dur * 60);
      this.anims = [
        $('.sunl').animate([{ transform: y(240), easing: 'cubic-bezier(.45,0,.55,1)' }, { transform: y(530), offset: at }, { transform: y(195) }], o),
        $('.dawn').animate([{ opacity: 0 }, { opacity: 0, offset: at }, { opacity: 1 }], o),
        $('.st').animate([{ opacity: 1 }, { opacity: 1, offset: at }, { opacity: .05 }], o)];
      for (const a of this.anims) { a.currentTime = (e + prep) * 1000; if (!run) a.pause(); }
    },
    // după ce telefonul a adormit pagina, aducem soarele unde trebuie
    sync(e, prep) { const t = (e + prep) * 1000; for (const a of this.anims || []) if (Math.abs(a.currentTime - t) > 700) a.currentTime = t; },
    update() {},
    place() { const b = $('.sunbtn'); if (!b) return; const r = $('.sun').getBoundingClientRect(), p = $('#app').getBoundingClientRect(); b.style.cssText = `left:${r.left - p.left}px;top:${r.top - p.top}px;width:${r.width}px;height:${r.height}px`; },
    cell(d, a) { const has = a.length; return `<svg viewBox="-15 -15 30 30" aria-hidden="true">${moon(phase(+new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)), has ? 9 : 7, has ? '#f6bd8b' : '#7fa3ad', has ? '#5b5a52' : '#1f4b5c')}${has ? `<circle r="13" fill="none" stroke="#f6bd8b" stroke-width="${has > 1 ? 3 : 1.5}"/>` : ''}</svg>`; },
    legend: 'Cercul marchează zilele de practică, iar discul arată luna din acea noapte.',
  },
  roba: {
    name: 'Robă', moon: ['#ffe3ae', '#4d0b1a'], color: '#f2a11d', sesColor: '#4d0b1a',
    icon: () => `<svg viewBox="-152 -152 304 304" style="--hub:#f2a11d" aria-hidden="true">${boldWheel(8, '#4d0b1a')}</svg>`,
    home: h => `<div class="s" style="--hub:#f2a11d"><button class="go wheel" data-a="start" aria-label="Începe sesiunea"><svg viewBox="-152 -152 304 304" aria-hidden="true">${boldWheel(spokes(S.dur).n, '#4d0b1a')}</svg></button>
      <div class="foot durline"><button class="rnd" data-a="dur:-1" aria-label="Mai scurt">−</button><span class="big">${S.dur}</span><button class="rnd" data-a="dur:1" aria-label="Mai lung">+</button></div>
      <button class="sub" data-a="go:set">minute, ${h.sub}</button>${h.nav}</div>`,
    session: h => `<div class="s dark" style="--hub:#4d0b1a"><svg class="ses" viewBox="-152 -152 304 304" aria-hidden="true">${boldWheel(spokes(h.dur).n, '#ffd488', '#ff7a2e')}</svg><div class="foot"><div class="big tm"></div><div class="nx"></div></div>${h.ctl}</div>`,
    // se învârte continuu cât meditezi; pornește și se oprește lin
    mount({ run, id }) {
      const now = performance.now();
      if (spin.id !== id) spin = { id, run: false, a: 0, v: 0, t: now - RAMP };
      if (spin.run !== run) { const [a, v] = turnAt(now); spin = { id, run, a: a % 360, v, t: now }; }
      const el = $('svg.ses'), dt = now - spin.t, r = a => ({ transform: `rotate(${a}deg)` }), { a, v } = spin;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const end = a + (v + (run ? SPEED : 0)) * RAMP / 2; // viteza crește sau scade uniform de la v
      const pts = Array.from({ length: 31 }, (_, i) => r(turnAt(spin.t + RAMP * i / 30)[0]));
      const x = el.animate(pts, { duration: RAMP, fill: 'both' }); x.currentTime = dt;
      if (run) { const y = el.animate([r(end), r(end + 360)], { duration: 360 / SPEED, iterations: Infinity, delay: RAMP }); y.currentTime = dt; }
    },
    update(scr, q, u, min, dur) {
      if (scr !== 'ses') return; const { n, len } = spokes(dur), x = min / len;
      document.querySelectorAll('.lit').forEach((e, i) => { const last = dur - (n - 1) * len, k = i === n - 1 ? (min - i * len) / last : x - i; const o = (1 - Math.max(0, Math.min(1, k))).toFixed(2); if (e.getAttribute('stroke-dashoffset') !== o) e.setAttribute('stroke-dashoffset', o); });
    },
    cell(d, a) { const m = Math.max(1, Math.min(8, Math.round(mins(a) / 5))); return `<svg viewBox="-15 -15 30 30" fill="none" stroke="#4d0b1a" aria-hidden="true">${a.length ? `<circle r="12.5" stroke-width="3"/>${ring(m, (q, i) => `<path transform="rotate(${i * 45})" d="M0-3V-11" stroke-width="2.4"/>`)}<circle r="3" fill="#4d0b1a"/>` : '<circle r="2" fill="#4d0b1a" stroke="none" opacity=".45"/>'}</svg>`; },
    legend: 'O spiță înseamnă cinci minute. Roata e plină la patruzeci.',
  },
  cern: {
    name: 'Cerneală', moon: ['#fdfdfb', '#141414'], color: '#fdfdfb', sesColor: '#080808',
    icon: () => `<svg viewBox="-110 -110 220 220" aria-hidden="true">${inkWheel()}</svg>`,
    home: h => `<div class="s"><button class="go wheel" data-a="start" aria-label="Începe sesiunea"><svg viewBox="-110 -110 220 220" aria-hidden="true">${inkWheel()}</svg></button>
      <div class="chips mid" style="margin-top:auto">${[20, 40, 60].map(m => `<button data-a="set:dur:${m}" aria-pressed="${S.dur === m}">${m} min</button>`).join('')}</div><button class="sub" data-a="go:set">${[20, 40, 60].includes(S.dur) ? '' : S.dur + ' min, '}${h.sub}</button>${h.nav}</div>`,
    session: h => `<div class="s dark"><button class="enso" data-a="peek" aria-label="Arată timpul"><svg viewBox="-125 -125 250 250" aria-hidden="true"><mask id="em" maskUnits="userSpaceOnUse" x="-125" y="-125" width="250" height="250"><circle class="arc" r="94" fill="none" stroke="#fff" stroke-width="44" pathLength="1" stroke-dasharray="1 2" transform="rotate(-78)"/></mask><circle r="94" fill="none" stroke="#e9e6df" opacity=".18"/><g mask="url(#em)" opacity=".8">${brushRing(94, 17, '#e9e6df')}${streaks(94, '#080808')}</g></svg><span class="peek"><span class="big tm"></span><span class="nx"></span></span></button>${h.ctl}</div>`,
    update(scr, q, u, min, dur, show) { if (scr !== 'ses') return; $('.arc').setAttribute('stroke-dashoffset', (1 - u).toFixed(4)); $('.peek').style.opacity = show ? 1 : 0; },
    cell(d, a) { const r = 5 + Math.min(9, mins(a) / 8), k = d.getDate(); return `<svg viewBox="-15 -15 30 30" aria-hidden="true">${a.length ? `<path fill="#141414" d="M${ring(40, (q, i) => (i ? 'L' : '') + pol(q, r + Math.sin(q * 2 + k) * .7 + Math.sin(q * 3 + k * 2.1) * .5 + Math.sin(q * 7 + k) * .15))}Z"/>${a.length > 1 ? '<rect x="-2.5" y="-2.5" width="5" height="5" fill="#ea4a34"/>' : ''}` : '<circle r="1.3" fill="#888"/>'}</svg>`; },
    legend: 'Pata crește cu minutele. Pecetea roșie înseamnă mai multe sesiuni.',
  },
};
