/* ============================================================
   KONFIGURASI — satu-satunya file yang perlu kamu ubah
   ============================================================
   Tempel URL Web App Apps Script (yang berakhiran /exec) di API_URL.
   Biarkan kosong untuk MODE DEMO (data hanya di browser ini).
   ============================================================ */
export const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbzub6X-dFJOW7wuuz2RJdum433UNw1mf1hY46tHLaKAhXs1YOYqO56pLCI7cDCFT5kNlA/exec',

  CACHE_MAX_AGE_MS: 24 * 60 * 60 * 1000, // cache lokal dipakai maksimal 24 jam
  TIMEOUT_MS: 12000,                      // batas waktu satu permintaan
  THROTTLE_MS: 15000,                     // jeda kirim komentar/usulan
  REFRESH_MS: 60000                       // muat ulang data bila tab kembali aktif
};

export const SILA = [
  { id: 1, nama: 'Ketuhanan' },
  { id: 2, nama: 'Kemanusiaan' },
  { id: 3, nama: 'Persatuan' },
  { id: 4, nama: 'Kerakyatan' },
  { id: 5, nama: 'Keadilan' }
];

export const LIMITS = { nama: 40, alasan: 280, judul: 80, konteks: 300, pilihan: 300 };

// Sama dengan aturan di Code.gs
export const LINK_RE = /(https?:\/\/|www\.|\.com\b|\.net\b|\.xyz\b|\.ru\b)/i;

export function isMock() {
  return !/^https:\/\//i.test(String(CONFIG.API_URL).trim());
}

export function silaNama(id) {
  const s = SILA.find(function (x) { return x.id === Number(id); });
  return s ? s.nama : '';
    }
