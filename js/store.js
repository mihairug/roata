// Tot ce se păstrează stă doar pe telefon: setări și jurnal în localStorage, piesa proprie în IndexedDB.
import { quoteId, quote } from './zi.js';
export const GONG = { templu: 'Templu', bonsho: 'Bonsho', bolmare: 'Bol mare', bolmic: 'Bol mic', tingsha: 'Tingsha', clopotel: 'Clopoțel', lemn: 'Lemn' };
export const BG = { none: 'Fără', ploaie: 'Ploaie', parau: 'Pârâu', noapte: 'Noapte de vară', tanpura: 'Tanpura', boluri: 'Boluri' };
const VARIED = ['bolmic', 'clopotel', 'bolmare', 'tingsha', 'templu', 'lemn', 'bonsho'];

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const S = Object.assign({ theme: 'zori', dur: 40, iv: 5, mode: 'same', gong: 'templu', seq: {}, first: 'templu', last: 'bonsho', gv: 80, bg: 'none', bv: 50, prep: 10, adh: false, screen: 'dim' }, read('roata.set', {}));
export const saveS = () => write('roata.set', S);

// gongurile de pe parcurs, în minute (cel de final se numără separat)
export const marks = (dur = S.dur, iv = S.iv) => { const o = []; if (iv > 0) for (let m = iv; m < dur; m += iv) o.push(m); return o; };
export const gongAt = i => S.mode === 'same' ? S.gong : S.seq[i] || VARIED[i % VARIED.length];

// q = citatul zilei; rămâne scris în jurnal, ca ziua să-l păstreze chiar dacă se schimbă colecția
export let LOG = read('roata.log', []).map(e => e.q ? e : { ...e, q: quoteId(new Date(e.t)) });
export const saveLog = () => write('roata.log', LOG);
export function addLog(e) { LOG = LOG.filter(x => x.t !== e.t).concat(e).sort((a, b) => a.t - b.t); return saveLog(); }
export function delLog(t) { LOG = LOG.filter(x => x.t !== t); return saveLog(); }

export const active = { get: () => read('roata.activ', null), set: v => write('roata.activ', v), clear: () => { try { localStorage.removeItem('roata.activ'); } catch {} } };

export const exportText = () => JSON.stringify({ app: 'roata', v: 1, set: S, log: LOG });
export function importText(txt) {
  const d = JSON.parse(txt);
  if (d?.app !== 'roata' || !Array.isArray(d.log)) throw new Error('format');
  const ok = d.log.filter(e => Number.isFinite(e?.t) && Math.abs(e.t) < 8e15 && Number.isFinite(e?.m) && Math.round(e.m) > 0).map(e => ({ t: e.t, m: Math.round(e.m), v: ['plăcut', 'neplăcut', 'neutru'].includes(e.v) ? e.v : undefined, q: quote(e.q) ? e.q : quoteId(new Date(e.t)) }));
  const have = new Set(LOG.map(e => e.t)), add = ok.filter(e => !have.has(e.t));
  LOG = LOG.concat(add).sort((a, b) => a.t - b.t);
  if (!saveLog()) throw new Error('spațiu');
  return add.length;
}

const db = () => new Promise((ok, no) => { const r = indexedDB.open('roata', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('f', mode), r = fn(t.objectStore('f')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };
export const song = { get: () => tx('readonly', s => s.get('piesa')).catch(() => null), set: f => tx('readwrite', s => s.put({ name: f.name, blob: f }, 'piesa')), del: () => tx('readwrite', s => s.delete('piesa')) };

// șterge tot ce a păstrat aplicația; după aceea pagina trebuie reîncărcată, fiindcă S și LOG rămân în memorie
export async function wipe() { await song.del(); for (const k of ['roata.set', 'roata.log', 'roata.activ']) localStorage.removeItem(k); }
