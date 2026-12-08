/* Formulir usulan dilema. */
import { LIMITS, LINK_RE } from '../config.js';
import { submitUsulan, pesanError, throttleLeft, markSent, clearSent } from '../api.js';
import { $, toast, setStatus, setBusy, isBusy, bindCounter, setFieldError } from './dom.js';

export function initUsulan() {
  const form = $('#usulan-form');
  if (!form) return;

  const f = {
    judul: $('#usulan-judul'),
    konteks: $('#usulan-konteks'),
    pilihan: $('#usulan-pilihan')
  };
  const errs = {
    judul: $('#usulan-judul-error'),
    konteks: $('#usulan-konteks-error'),
    pilihan: $('#usulan-pilihan-error')
  };
  const counters = [
    bindCounter(f.judul, $('#usulan-judul-count'), LIMITS.judul),
    bindCounter(f.konteks, $('#usulan-konteks-count'), LIMITS.konteks),
    bindCounter(f.pilihan, $('#usulan-pilihan-count'), LIMITS.pilihan)
  ];
  const btn = $('#btn-usulan');
  const status = $('#usulan-status');

  Object.keys(f).forEach(function (k) {
    f[k].addEventListener('input', function () {
      if (f[k].getAttribute('aria-invalid')) setFieldError(f[k], errs[k], '');
    });
  });

  const rapi = function (s) { return s.replace(/\s+/g, ' ').trim(); };

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (isBusy(btn)) return;

    const judul = rapi(f.judul.value);
    const konteks = rapi(f.konteks.value);
    // Server menyatukan spasi, jadi baris baru diubah jadi pemisah " | "
    const baris = f.pilihan.value.split(/\r?\n/).map(rapi).filter(Boolean);
    const pilihan = baris.join(' | ');

    const masalah = {};
    if (judul.length < 5) masalah.judul = 'Judul minimal 5 karakter.';
    else if (LINK_RE.test(judul)) masalah.judul = 'Tautan belum bisa dikirim.';
    if (konteks.length < 10) masalah.konteks = 'Ceritakan situasinya minimal 10 karakter.';
    else if (LINK_RE.test(konteks)) masalah.konteks = 'Tautan belum bisa dikirim.';
    if (baris.length < 2 || baris.length > 4) masalah.pilihan = 'Tulis 2 sampai 4 pilihan sikap, satu baris untuk tiap pilihan.';
    else if (pilihan.length > LIMITS.pilihan) masalah.pilihan = 'Pilihanmu terlalu panjang. Ringkas sedikit.';
    else if (LINK_RE.test(pilihan)) masalah.pilihan = 'Tautan belum bisa dikirim.';

    let pertama = null;
    ['judul', 'konteks', 'pilihan'].forEach(function (k) {
      setFieldError(f[k], errs[k], masalah[k] || '');
      if (masalah[k] && !pertama) pertama = f[k];
    });
    if (pertama) { pertama.focus(); return; }

    const left = throttleLeft('usulan');
    if (left) {
      setStatus(status, 'Tunggu ' + left + ' detik sebelum mengirim lagi.', 'error');
      return;
    }

    setStatus(status, '');
    markSent('usulan');
    setBusy(btn, true, 'Mengirim…');

    const res = await submitUsulan({
      judul: judul,
      konteks: konteks,
      pilihan_ringkas: pilihan,
      website: form.elements.website.value
    });
    setBusy(btn, false);

    if (res.ok) {
      form.reset();
      counters.forEach(function (u) { u(); });
      setStatus(status, 'Terima kasih! Usulanmu masuk daftar tinjauan.', 'ok');
      toast('Usulanmu terkirim.');
    } else {
      clearSent('usulan');
      setStatus(status, pesanError(res.error), 'error');
    }
  });
}
