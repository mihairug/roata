import { S, saveS, LOG, addLog, delLog, GONG, BG, marks, gongAt, active, exportText, importText, song, wipe } from './store.js';
import { engine } from './audio.js';
import { T } from './themes.js';
import { moon } from './draw.js';
import { moonDay, quoteId, quote } from './zi.js';

const app = document.getElementById('app'), $ = s => app.querySelector(s), theme = () => T[S.theme];
const LUNI = 'ianuarie februarie martie aprilie mai iunie iulie august septembrie octombrie noiembrie decembrie'.split(' ');
const min = n => n === 1 ? '1 minut' : n + (n === 0 || (n % 100 > 0 && n % 100 < 20) ? ' ' : ' de ') + 'minute';
const clock = s => { s = Math.max(0, Math.ceil(s - .05)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let scr = 'home', cal = null, ses = null, done = null, songName = '', undo = null, installEv = null, lastTouch = 0, lock = null;

/* ---------- sesiunea ---------- */
// ses: { dur, t0 (ora reală a secundei zero), at (secunde scurse, când e pe pauză), run, begun, first }
const elapsed = () => ses.run ? (Date.now() - ses.t0) / 1000 : ses.at;
const remember = () => ses && active.set({ dur: ses.dur, at: elapsed(), begun: ses.begun });

function start() {
  engine.hush(); const now = Date.now();
  ses = { dur: S.dur, prep: S.prep, t0: now + S.prep * 1000, at: 0, run: true, begun: now + S.prep * 1000 };
  play(); go('ses');
}
async function play() {
  engine.unlock(); lastTouch = Date.now(); wake(); media();
  try { await engine.start(elapsed, ses.dur); } catch { toast('Nu am putut încărca sunetele. Verifică internetul și încearcă din nou.'); }
}
function pause() { if (!ses?.run) return; ses.at = elapsed(); ses.run = false; engine.pause(); wake(); media(); remember(); draw(); }
function resume() { if (!ses || ses.run) return; ses.t0 = Date.now() - ses.at * 1000; ses.run = true; play(); draw(); }
function finish(natural) {
  const m = natural ? ses.dur : Math.floor(Math.max(0, elapsed()) / 60);
  if (natural) engine.release(); else engine.pause();
  const begun = ses.begun; ses = null; active.clear(); wake(); media();
  if (!m) return go('home');
  done = { t: begun, m, q: quoteId(new Date(begun)) }; if (!addLog(done)) toast('Memoria telefonului e plină: sesiunea nu s-a salvat.');
  go('end');
}
let beat = 0, fixing = false;
function tick() {
  if (scr !== 'ses' || !ses) return;
  const e = elapsed();
  if (ses.run) {
    if (e >= ses.dur * 60) return finish(true);
    if (engine.ready && engine.running() && !fixing && Math.abs(engine.drift(e)) > .7) { fixing = true; engine.start(elapsed, ses.dur).catch(() => {}).finally(() => fixing = false); }
    if (Date.now() - beat > 10000) { beat = Date.now(); remember(); }
  }
  const pre = e < 0, u = Math.max(0, Math.min(1, e / 60 / ses.dur)), nx = marks(ses.dur).find(m => m * 60 > e);
  $('.tm').textContent = pre ? Math.ceil(-e) : clock(ses.dur * 60 - e);
  $('.nx').textContent = pre ? 'Așază-te' : !ses.run ? 'Pauză' : nx ? 'gong în ' + clock(nx * 60 - e) : S.iv ? 'ultimul interval' : '';
  if (ses.run) theme().sync?.(e, ses.prep);
  const idle = Date.now() - lastTouch;
  theme().update(scr, pre && ses.prep ? -e / ses.prep : 0, u, Math.max(0, e / 60), ses.dur, pre || !ses.run || idle < 4000);
  app.classList.toggle('dim', S.screen === 'dim' && ses.run && !pre && idle > 12000);
}

/* ---------- ecranul aprins și comenzile de pe ecranul de blocare ---------- */
async function wake() {
  const want = ses?.run && S.screen !== 'off' && document.visibilityState === 'visible';
  try { if (want && (!lock || lock.released)) lock = await navigator.wakeLock?.request('screen'); else if (!want && lock) { await lock.release(); lock = null; } } catch {}
}
function media() {
  const ms = navigator.mediaSession; if (!ms) return;
  ms.metadata = ses && window.MediaMetadata ? new MediaMetadata({ title: `Meditație, ${min(ses.dur)}`, artist: 'Roata', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] }) : null;
  ms.playbackState = ses ? (ses.run ? 'playing' : 'paused') : 'none';
  const set = (a, f) => { try { ms.setActionHandler(a, f); } catch {} };
  set('play', ses ? resume : null); set('pause', ses ? () => S.adh ? engine.poke() : pause() : null);
}

/* ---------- ecrane ---------- */
const chips = (k, o, cur = S[k]) => `<div class="chips">${Object.entries(o).map(([v, l]) => `<button data-a="set:${k}:${v}" aria-pressed="${cur === v}">${esc(l)}</button>`).join('')}</div>`;
const step = (k, l, val) => `<div class="set line"><h3>${l}</h3><div class="step"><button class="rnd" data-a="${k}:-1" aria-label="${l}: mai puțin">−</button><b>${val}</b><button class="rnd" data-a="${k}:1" aria-label="${l}: mai mult">+</button></div></div>`;
const pick = (id, l, cur, key) => `<div class="pick"><label for="${id}">${l}</label><select id="${id}" data-k="${key}">${Object.entries(GONG).map(([v, n]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="rnd" data-a="try:${id}" aria-label="Ascultă, ${l}"><svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M1 0 14 8 1 16Z" fill="currentColor"/></svg></button></div>`;
const vol = (k, l) => `<label class="vol"><span>${l}</span><input type="range" min="5" max="100" value="${S[k]}" data-k="${k}" id="v-${k}"></label>`;

// starea lunii și citatul unei zile
const moonCard = d => { const x = moonDay(d), [lit, dim] = theme().moon; return `<div class="luna"><svg viewBox="-23 -23 46 46" aria-hidden="true">${moon(x.f, 20, lit, dim)}<circle r="20.7" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><div><b>${x.name}</b><p>${x.text}</p></div></div>`; };
const quoteCard = id => { const q = quote(id); return q ? `<blockquote><p>„${q.text}”</p><p lang="en">“${q.en}”</p><a href="${q.url}" target="_blank" rel="noopener">${q.src}</a></blockquote>` : ''; };

const view = {
  home: () => theme().home({ sub: S.iv && S.iv < S.dur ? `${S.mode === 'diff' ? 'gonguri diferite' : 'gong'} la ${S.theme === 'roba' ? S.iv : min(S.iv)}` : 'fără gong pe parcurs', nav: '<div class="nav"><button data-a="go:cal">Calendar</button><button data-a="go:set">Setări</button></div>' }),
  ses: () => theme().session({ dur: ses.dur, ctl: `<div class="ctl">${S.adh && ses.run ? '' : `<button data-a="${ses.run ? 'pause' : 'resume'}">${ses.run ? 'Pauză' : 'Continuă'}</button>`}<button data-a="stop">Încheie</button></div>` }),
  end: () => `<div class="s"><div class="body end"><h1 class="pali">Sādhu</h1><p>Ai stat ${min(done.m)}. Sesiunea e în calendar.</p>${quoteCard(done.q)}${moonCard(new Date(done.t))}<p>Ce a predominat?</p><div class="chips mid">${['plăcut', 'neplăcut', 'neutru'].map(v => `<button data-a="ved:${v}" aria-pressed="${done.v === v}">${v}</button>`).join('')}</div><button class="main" data-a="go:home">Gata</button><button class="quiet" data-a="drop">Nu păstra sesiunea</button></div></div>`,
  set: () => `<div class="s"><header class="top"><h1>Setări</h1><button data-a="go:home">Gata</button></header><div class="body">
    <div class="themes">${Object.entries(T).map(([k, t]) => `<button class="th ${k}" data-a="set:theme:${k}" aria-pressed="${S.theme === k}">${t.icon()}<span>${t.name}</span></button>`).join('')}</div>
    <h2>Sesiune</h2>${step('dur', 'Durata', S.dur + ' min')}${step('prep', 'Pregătire', S.prep + ' s')}
    <div class="set line"><div><h3 class="pali">Adhiṭṭhāna</h3><small>Hotărâre fermă: butonul de pauză dispare.</small></div><button class="sw" role="switch" data-a="adh" aria-checked="${S.adh}" aria-label="Adhiṭṭhāna"></button></div>
    <div class="set"><h3>Ecranul în sesiune</h3>${chips('screen', { on: 'Aprins', dim: 'Întunecat', off: 'Se stinge' })}<small>${{ on: 'Rămâne aprins, cu desenul temei.', dim: 'Aproape negru după câteva secunde. Atinge-l ca să vezi timpul.', off: 'Se stinge ca de obicei, iar gongul continuă să sune.' }[S.screen]}</small></div>
    <h2>Gong</h2>${step('iv', 'Interval', S.iv ? S.iv + ' min' : 'fără')}
    ${S.iv ? `<div class="set"><h3>Pe parcurs</h3>${chips('mode', { same: 'Același gong', diff: 'Diferit la fiecare' })}
      <div class="picks">${S.mode === 'same' ? pick('g-same', 'Gongul', S.gong, 'gong') : marks().length ? marks().map((m, i) => pick('g-' + i, `Minutul ${m}`, gongAt(i), 'seq.' + i)).join('') : '<small>Durata e prea scurtă pentru un gong pe parcurs.</small>'}</div></div>` : ''}
    <div class="set">${pick('g-first', 'La început', S.first, 'first')}${pick('g-last', 'La final, de trei ori', S.last, 'last')}</div>
    <div class="set">${vol('gv', 'Volum gong')}</div>
    <h2>Fundal sonor</h2><div class="set">${chips('bg', { ...BG, ...(songName ? { piesa: songName } : {}) })}${S.bg === 'none' ? '' : vol('bv', 'Volum fundal')}
      <label class="file">${songName ? 'Schimbă piesa mea' : 'Adaugă o piesă din telefon'}<input type="file" id="song" accept="audio/*"></label>${songName ? ' <button class="quiet" data-a="delsong">Șterge piesa</button>' : ''}</div>
    <h2>Jurnal</h2><div class="set"><div class="chips"><button data-a="export">Salvează o copie</button><label class="file">Încarcă o copie<input type="file" id="imp" accept=".json,application/json"></label></div><small>Sesiunile stau doar pe acest telefon. O copie te ajută dacă îl schimbi.</small><button class="quiet" data-a="wipe">Șterge toate datele</button></div>
    <h2>Citate</h2><div class="set"><small>Din canonul pāli, în română și în engleză. Textul englezesc este traducerea lui Bhikkhu Sujato, de pe SuttaCentral (domeniu public), iar cel românesc e tradus după ea. Atinge numele cărții ca să citești textul întreg.</small></div>
    ${installEv ? '<button class="main" data-a="install">Instalează aplicația</button>' : ''}</div></div>`,
  cal() {
    const { y, m, d: sel } = cal, now = new Date(), off = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), by = {}; let tot = 0, days = 0, c = '';
    for (const e of LOG) { const d = new Date(e.t); if (d.getFullYear() === y && d.getMonth() === m) { (by[d.getDate()] ??= []).push(e); tot += e.m; } }
    for (let i = 1; i <= n; i++) {
      const d = new Date(y, m, i), a = by[i] || [], today = d.toDateString() === now.toDateString(); if (a.length) days++;
      c += `<button data-a="day:${i}" aria-pressed="${sel === i}" aria-label="${i} ${LUNI[m]}, ${a.length ? min(a.reduce((s, x) => s + x.m, 0)) : 'fără sesiune'}" class="${today ? 't' : d > now ? 'f' : ''}" ${i === 1 ? `style="grid-column:${off + 1}"` : ''}>${theme().cell(d, a)}<span>${i}</span></button>`;
    }
    const a = by[sel] || [];
    return `<div class="s"><header class="top"><button data-a="mon:-1" aria-label="Luna anterioară">‹</button><h1>${LUNI[m]} ${y}</h1><button data-a="mon:1" aria-label="Luna următoare">›</button></header><div class="body"><div class="cal">${[...'LMMJVSD'].map(x => `<i>${x}</i>`).join('')}${c}</div>
    <div class="sum"><div><b>${days}</b>${days === 1 ? 'zi' : 'zile'} de practică</div><div><b>${tot >= 60 ? Math.floor(tot / 60) + 'h ' : ''}${tot % 60}m</b>în liniște</div></div>
    <div class="day">${!sel ? (LOG.length ? theme().legend : 'Prima ta sesiune va apărea aici.') : a.length ? a.map(x => `<div class="line"><span>${hm(x.t)}, ${min(x.m)}${x.v ? ', ' + x.v : ''}</span><button class="quiet" data-a="del:${x.t}">Șterge</button></div>`).join('') + quoteCard(a[0].q) : `<p>Fără sesiune pe ${sel} ${LUNI[m]}.${new Date(y, m, sel).toDateString() === now.toDateString() ? ' Citatul zilei apare după ce meditezi.' : ''}</p>`}${sel ? moonCard(new Date(y, m, sel)) : ''}</div></div><div class="nav"><button data-a="go:home">Înapoi la roată</button></div></div>`;
  },
};
const mount = () => theme().mount?.({ run: ses.run, prep: ses.prep, dur: ses.dur, e: elapsed(), id: ses.begun });
let drawn;
function draw() {
  const act = document.activeElement, key = app.contains(act) ? (act.dataset.a ? `[data-a="${act.dataset.a}"]` : act.id ? '#' + act.id : '') : '', top = $('.body')?.scrollTop, same = drawn === scr + S.theme || (drawn?.startsWith('set') && scr === 'set');
  app.className = S.theme + (scr === 'home' || scr === 'ses' ? ' ' + scr : ''); app.innerHTML = view[scr](); drawn = scr + S.theme;
  if (same && $('.body')) $('.body').scrollTop = top;
  if (key && same) $(key)?.focus({ preventScroll: true });
  const col = scr === 'ses' && theme().sesColor || (S.theme === 'zori' && scr !== 'home' && scr !== 'ses' ? '#0f3142' : theme().color);
  document.querySelector('meta[name=theme-color]').content = col; document.body.style.background = col;
  if (scr === 'home') theme().place?.();
  if (scr === 'ses') mount();
  tick();
}
function go(x) {
  if (scr === 'set' && x !== 'set') engine.hush();
  if (x === 'cal') { const d = new Date(); cal = { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() }; }
  const was = scr; scr = x;
  // butonul „înapoi” al telefonului duce la pagina principală, nu închide aplicația
  if (was === 'home' && x !== 'home') history.pushState({ in: 1 }, ''); else if (x === 'home' && history.state?.in) history.back();
  draw();
}
addEventListener('popstate', () => { if (scr === 'ses') { history.pushState({ in: 1 }, ''); lastTouch = Date.now(); tick(); } else if (scr !== 'home') { if (scr === 'set') engine.hush(); scr = 'home'; draw(); } });

let toastT;
function toast(txt, fn) {
  const t = document.getElementById('toast'); undo = fn || null; t.textContent = ''; const s = document.createElement('span'); s.textContent = txt; t.append(s);
  if (fn) { const b = document.createElement('button'); b.textContent = 'Anulează'; b.onclick = () => { undo?.(); t.hidden = true; }; t.append(b); }
  t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 6000);
}

/* ---------- acțiuni ---------- */
const clamp = (k, v, lo, hi) => { S[k] = Math.max(lo, Math.min(hi, v)); saveS(); draw(); };
const A = {
  start, pause, resume, stop: () => finish(false), go,
  peek() {}, // atingerea însăși arată timpul
  dur: s => clamp('dur', S.dur < 10 || (S.dur === 10 && s < 0) ? S.dur + +s : s > 0 ? Math.floor(S.dur / 5) * 5 + 5 : Math.ceil(S.dur / 5) * 5 - 5, 1, 180),
  iv: s => clamp('iv', S.iv + +s, 0, 60), prep: s => clamp('prep', S.prep + s * 5, 0, 120),
  adh() { S.adh = !S.adh; saveS(); draw(); },
  set(k, v) { S[k] = k === 'dur' ? +v : v; saveS(); draw(); if (k === 'bg') v === 'none' ? engine.hush() : engine.tryBg().catch(() => toast('Nu am putut reda fundalul.')); },
  try: id => engine.tryGong(document.getElementById(id).value).catch(() => toast('Nu am putut reda gongul.')),
  mon(s) { const d = new Date(cal.y, cal.m + +s, 1); cal = { y: d.getFullYear(), m: d.getMonth(), d: null }; draw(); },
  day(i) { cal.d = cal.d === +i ? null : +i; draw(); if (cal.d) $('.day').scrollIntoView({ block: 'nearest' }); },
  del(t) { const e = LOG.find(x => x.t === +t); delLog(+t); draw(); toast('Sesiune ștearsă.', () => { addLog(e); draw(); }); },
  ved(v) { done.v = done.v === v ? undefined : v; addLog(done); draw(); },
  drop() { const e = done; delLog(e.t); go('home'); toast('Sesiunea nu a fost păstrată.', () => { addLog(e); draw(); }); },
  export() {
    const d = new Date(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportText()], { type: 'application/json' }));
    a.download = `roata-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  async delsong() {
    try { await song.del(); } catch { return toast('Nu am putut șterge piesa.'); }
    songName = ''; if (S.bg === 'piesa') { S.bg = 'none'; saveS(); engine.hush(); } draw(); toast('Piesa a fost ștearsă din aplicație.');
  },
  async wipe() {
    if (!confirm('Ștergi jurnalul, setările și piesa ta de pe acest telefon? Nu se poate anula. Dacă vrei să păstrezi sesiunile, salvează întâi o copie.')) return;
    try { await wipe(); } catch { return toast('Nu am putut șterge toate datele.'); }
    location.reload();
  },
  async install() { const e = installEv; installEv = null; e.prompt(); await e.userChoice; draw(); },
};
app.addEventListener('click', e => {
  if (app.classList.contains('dim')) { lastTouch = Date.now(); tick(); return; } // prima atingere doar luminează
  lastTouch = Date.now(); const b = e.target.closest('[data-a]'); if (b) { const [k, ...r] = b.dataset.a.split(':'); A[k](...r); } tick();
});
app.addEventListener('input', e => { const k = e.target.dataset.k; if (k === 'gv' || k === 'bv') { S[k] = +e.target.value; saveS(); if (k === 'bv') engine.level(); } });
app.addEventListener('change', async e => {
  const el = e.target, k = el.dataset.k;
  if (k === 'gv') return engine.tryGong(S.gong).catch(() => {});
  if (k === 'bv') return engine.bg || engine.tryBg().catch(() => {});
  if (el.tagName === 'SELECT') { if (k.startsWith('seq.')) S.seq[k.slice(4)] = el.value; else S[k] = el.value; saveS(); return engine.tryGong(el.value).catch(() => {}); }
  const f = el.files?.[0]; if (!f) return;
  if (el.id === 'song') {
    if (!document.createElement('audio').canPlayType(f.type)) return toast('Telefonul nu poate reda acest tip de fișier.');
    try { await song.set(f); songName = f.name.replace(/\.[^.]+$/, '').slice(0, 28); A.set('bg', 'piesa'); } catch { toast('Nu am putut salva piesa. Verifică spațiul liber.'); }
  }
  if (el.id === 'imp') { try { const n = importText(await f.text()); toast(n === 1 ? 'Am adăugat o sesiune.' : `Am adăugat ${n} sesiuni.`); } catch { toast('Fișierul nu este o copie făcută de această aplicație.'); } }
});
document.addEventListener('visibilitychange', () => { if (ses) { remember(); if (document.visibilityState === 'visible') { if (ses.run) engine.poke(); wake(); tick(); } } });
addEventListener('pagehide', remember);
addEventListener('resize', () => { if (scr === 'home') theme().place?.(); else if (scr === 'ses' && S.theme === 'zori') { theme().anims?.forEach(a => a.cancel()); mount(); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (scr === 'set') draw(); });

/* ---------- pornire ---------- */
if (!T[S.theme]) S.theme = 'zori';
history.replaceState(null, '');
const a = active.get();
if (a && a.dur > 0 && Number.isFinite(a.at) && a.at < a.dur * 60) { ses = { ...a, prep: 0, at: Math.max(0, a.at), run: false }; scr = 'ses'; history.pushState({ in: 1 }, ''); }
song.get().then(f => { if (f) songName = f.name.replace(/\.[^.]+$/, '').slice(0, 28); else if (S.bg === 'piesa') { S.bg = 'none'; saveS(); } if (scr === 'set') draw(); });
draw(); setInterval(tick, 200);
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.__roata = { engine, get ses() { return ses; }, S }; // pentru depanare
