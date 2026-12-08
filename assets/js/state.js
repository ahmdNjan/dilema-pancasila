/* State aplikasi + pub/sub sederhana. */
import { store, getSessionId, rotateSessionId } from './storage.js';

export const emptyHasil = function () {
  return { total: 0, pilihan: { a: 0, b: 0, c: 0, d: 0 }, sila: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
};

function loadJawaban() {
  const j = store.get('jawaban', {});
  return (j && typeof j === 'object' && !Array.isArray(j)) ? j : {};
}

export const state = {
  skenario: [],
  hasil: {},
  komentar: [],
  diperbarui: null,
  status: 'idle', // idle | loading | ready | error
  jawaban: loadJawaban(),
  sessionId: getSessionId()
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return function () { listeners.delete(fn); };
}

export function notify() {
  listeners.forEach(function (fn) {
    try { fn(state); } catch (e) { console.error(e); }
  });
}

export function setStatus(s) {
  state.status = s;
  notify();
}

export function setData(d) {
  state.skenario = (d.skenario || []).slice().sort(function (a, b) { return a.urutan - b.urutan; });
  state.hasil = d.hasil || {};
  state.komentar = d.komentar || [];
  state.diperbarui = d.diperbarui || null;
  state.status = 'ready';
  notify();
}

export function getHasil(id) { return state.hasil[id] || emptyHasil(); }
export function setHasil(id, h) { state.hasil[id] = h; }
export function getJawaban(id) { return state.jawaban[id] || null; }

export function saveJawaban(id, pilihan, sila) {
  state.jawaban[id] = { pilihan: pilihan, sila: sila };
  store.set('jawaban', state.jawaban);
}

export function removeJawaban(id) {
  delete state.jawaban[id];
  store.set('jawaban', state.jawaban);
}

export function adjustHasil(id, pilihan, sila, delta) {
  if (!state.hasil[id]) state.hasil[id] = emptyHasil();
  const h = state.hasil[id];
  h.total = Math.max(0, h.total + delta);
  h.pilihan[pilihan] = Math.max(0, (h.pilihan[pilihan] || 0) + delta);
  h.sila[sila] = Math.max(0, (h.sila[sila] || 0) + delta);
}

/* Kosongkan kristal lokal. Sesi diganti agar bisa memilih lagi;
   pilihan lama tetap tercatat di rekap server. */
export function resetJawaban() {
  state.jawaban = {};
  store.set('jawaban', {});
  state.sessionId = rotateSessionId();
}

export function answeredCount() {
  return state.skenario.filter(function (s) { return state.jawaban[s.id]; }).length;
}

export function personalComposition() {
  const counts = [0, 0, 0, 0, 0];
  let total = 0;
  state.skenario.forEach(function (s) {
    const j = state.jawaban[s.id];
    if (j && j.sila >= 1 && j.sila <= 5) {
      counts[j.sila - 1]++;
      total++;
    }
  });
  return {
    counts: counts,
    total: total,
    shares: counts.map(function (c) { return total ? c / total : 0; })
  };
}
