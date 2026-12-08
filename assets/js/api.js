/* Lapisan jaringan: GET/POST ke Apps Script, cache lokal, mode demo. */
import { CONFIG, isMock } from './config.js';
import { store } from './storage.js';
import { state } from './state.js';
import { mockLoad, mockVote, mockKomentar, mockUsulan } from './mock-data.js';

const ERRORS = {
  jaringan: 'Koneksi ke server bermasalah. Periksa internetmu lalu coba lagi.',
  terlalu_cepat: 'Pelan-pelan dulu ya. Tunggu beberapa detik sebelum mengirim lagi.',
  terlalu_banyak_permintaan: 'Server sedang ramai. Coba lagi sebentar lagi.',
  server_sibuk: 'Server sedang sibuk. Coba lagi sebentar lagi.',
  sudah_memilih: 'Kamu sudah memilih di skenario ini.',
  skenario_tidak_ditemukan: 'Skenario ini sudah tidak tersedia.',
  pilihan_tidak_valid: 'Pilihan itu tidak dikenali. Muat ulang halaman lalu coba lagi.',
  alasan_terlalu_pendek: 'Alasanmu terlalu pendek. Tulis minimal 3 karakter.',
  judul_terlalu_pendek: 'Judulnya terlalu pendek.',
  konteks_terlalu_pendek: 'Ceritakan situasinya sedikit lebih panjang.',
  pilihan_terlalu_pendek: 'Pilihan sikapnya terlalu pendek.',
  tautan_tidak_diizinkan: 'Tautan belum bisa dikirim. Tulis dengan kata-katamu sendiri.',
  sesi_tidak_valid: 'Sesi browsermu tidak valid. Muat ulang halaman lalu coba lagi.',
  payload_tidak_valid: 'Data yang dikirim tidak valid.',
  default: 'Terjadi kesalahan di server. Coba lagi nanti.'
};

export function pesanError(code) {
  return ERRORS[code] || ERRORS.default;
}

async function request(method, opt) {
  const o = opt || {};
  const ctrl = new AbortController();
  const timer = setTimeout(function () { ctrl.abort(); }, CONFIG.TIMEOUT_MS);
  try {
    const init = { method: method, redirect: 'follow', signal: ctrl.signal };
    if (method === 'POST') {
      // text/plain = "simple request": tidak memicu preflight CORS yang ditolak Apps Script
      init.headers = { 'Content-Type': 'text/plain;charset=utf-8' };
      init.body = JSON.stringify(o.body);
    }
    const res = await fetch(String(CONFIG.API_URL).trim() + (o.query || ''), init);
    if (!res.ok) throw new Error('http_' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- Cache lokal ---------- */
function readCache() {
  const c = store.get('cache-v1', null);
  if (!c || !c.data || !c.t) return null;
  if (Date.now() - c.t > CONFIG.CACHE_MAX_AGE_MS) return null;
  return c;
}

function writeCache(data) {
  store.set('cache-v1', { t: Date.now(), data: data });
}

export function persistCache() {
  if (isMock()) return;
  writeCache({
    skenario: state.skenario,
    hasil: state.hasil,
    komentar: state.komentar.filter(function (k) { return !k.pending; }),
    diperbarui: state.diperbarui
  });
}

/* Stale-while-revalidate: tampilkan cache dulu, lalu ambil data segar. */
export async function loadAll(opt) {
  const o = opt || {};
  if (isMock()) return { data: mockLoad(), source: 'mock' };

  const cached = readCache();
  if (cached && o.onCached) o.onCached(cached.data);

  try {
    const res = await request('GET', { query: '?action=all' });
    if (!res || !res.ok || !res.data) throw new Error('respons_tidak_valid');
    writeCache(res.data);
    return { data: res.data, source: 'network' };
  } catch (e) {
    if (cached) return { data: cached.data, source: 'cache' };
    throw e;
  }
}

/* ---------- Throttle di sisi klien ---------- */
export function throttleLeft(type) {
  const last = store.get('last-' + type, 0);
  const left = CONFIG.THROTTLE_MS - (Date.now() - last);
  return left > 0 ? Math.ceil(left / 1000) : 0;
}
export function markSent(type) { store.set('last-' + type, Date.now()); }
export function clearSent(type) { store.set('last-' + type, 0); }

/* ---------- Kirim data ---------- */
function body(type, extra, website) {
  return Object.assign({ type: type, session_id: state.sessionId, website: website || '' }, extra);
}

async function post(payload) {
  try {
    const res = await request('POST', { body: payload });
    return res && typeof res === 'object' ? res : { ok: false, error: 'default' };
  } catch (e) {
    return { ok: false, error: 'jaringan' };
  }
}

export async function submitVote(skenarioId, pilihan) {
  if (isMock()) return mockVote(skenarioId, pilihan, state.sessionId);
  return post(body('vote', { skenario_id: skenarioId, pilihan: pilihan }));
}

export async function submitKomentar(p) {
  if (isMock()) return mockKomentar(p);
  return post(body('komentar', { skenario_id: p.skenario_id, nama: p.nama, alasan: p.alasan }, p.website));
}

export async function submitUsulan(p) {
  if (isMock()) return mockUsulan(p);
  return post(body('usulan', {
    judul: p.judul, konteks: p.konteks, pilihan_ringkas: p.pilihan_ringkas
  }, p.website));
    }
