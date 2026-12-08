/* Alur satu skenario: pilih sikap, lihat sebaran, baca dan tulis alasan. */
import { LIMITS, LINK_RE, silaNama } from '../config.js';
import {
  state, subscribe, getHasil, setHasil, getJawaban, saveJawaban, removeJawaban, adjustHasil
} from '../state.js';
import {
  submitVote, submitKomentar, pesanError, throttleLeft, markSent, clearSent, persistCache
} from '../api.js';
import { store } from '../storage.js';
import {
  $, $$, el, clear, toast, setStatus, setBusy, isBusy, formatWaktu, persen, bindCounter, setFieldError
} from './dom.js';
import { barRow } from './bars.js';
import { updateCrystal } from './crystal.js';

const refs = {};
let idx = -1;
let currentId = null;
let lastParam = '';
let wantFocus = false;
let lastSig = '';
let onRetry = function () {};

export function initSkenario(opt) {
  onRetry = (opt && opt.onRetry) || onRetry;

  refs.card = $('#scenario-card');
  refs.num = $('#scenario-num');
  refs.title = $('#scenario-title');
  refs.context = $('#scenario-context');
  refs.form = $('#choices-form');
  refs.set = $('#choices-set');
  refs.list = $('#choices-list');
  refs.err = $('#choice-error');
  refs.btn = $('#btn-vote');
  refs.status = $('#vote-status');
  refs.actions = $('#choices-form .form-actions');
  refs.after = $('#after-vote');
  refs.bars = $('#result-bars');
  refs.note = $('#result-note');
  refs.comments = $('#comment-list');
  refs.cform = $('#comment-form');
  refs.nama = $('#komentar-nama');
  refs.alasan = $('#komentar-alasan');
  refs.count = $('#komentar-alasan-count');
  refs.alasanErr = $('#komentar-alasan-error');
  refs.cbtn = $('#btn-komentar');
  refs.cstatus = $('#komentar-status');
  refs.prev = $('#btn-prev');
  refs.next = $('#btn-next');
  refs.progText = $('#progress-text');
  refs.track = $('#view-skenario .progress__track');
  refs.fill = $('#progress-fill');
  refs.stateMsg = $('#skenario-state');

  refs.nama.value = store.get('nama', '') || '';
  const updateCount = bindCounter(refs.alasan, refs.count, LIMITS.alasan);

  refs.form.addEventListener('submit', onVote);
  refs.list.addEventListener('change', function () { refs.err.textContent = ''; });
  refs.cform.addEventListener('submit', function (e) { onComment(e, updateCount); });
  refs.alasan.addEventListener('input', function () {
    if (refs.alasan.getAttribute('aria-invalid')) setFieldError(refs.alasan, refs.alasanErr, '');
  });

  subscribe(onState);
}

/* Dipanggil router. Mengalihkan hash bila param kosong/tidak valid. */
export function showSkenario(param, focus) {
  lastParam = param || '';
  wantFocus = !!focus;
  const list = state.skenario;

  if (!list.length) {
    if (state.status === 'error') return renderError();
    if (state.status === 'ready') return renderEmpty();
    return renderLoading();
  }

  if (!lastParam) {
    const i = list.findIndex(function (s) { return !getJawaban(s.id); });
    if (i === -1) { location.replace('#/hasil'); return; }
    location.replace('#/skenario/' + (i + 1));
    return;
  }

  const n = parseInt(lastParam, 10);
  if (!isFinite(n) || n < 1 || n > list.length) {
    location.replace('#/skenario');
    return;
  }
  renderScenario(n - 1);
}

function onState() {
  if (document.body.dataset.route !== 'skenario') return;
  if (currentId === null || !state.skenario.length) {
    showSkenario(lastParam, wantFocus);
    return;
  }
  refreshDynamic();
}

/* ---------- Keadaan non-skenario ---------- */
function showMessage(kind, text, withRetry) {
  currentId = null;
  refs.card.hidden = true;
  refs.after.hidden = true;
  clear(refs.stateMsg);
  refs.stateMsg.dataset.state = kind;
  refs.stateMsg.append(el('p', { text: text }));
  if (withRetry) {
    const b = el('button', { type: 'button', class: 'btn btn-ghost', text: 'Coba lagi' });
    b.addEventListener('click', function () { onRetry(); });
    refs.stateMsg.append(b);
  }
  refs.stateMsg.hidden = false;
}

function renderLoading() {
  currentId = null;
  refs.stateMsg.hidden = true;
  refs.card.hidden = false;
  refs.card.setAttribute('aria-busy', 'true');
  refs.after.hidden = true;
  refs.num.textContent = '';
  refs.title.textContent = 'Memuat skenario…';
  refs.context.textContent = '';
  clear(refs.list);
  refs.list.append(el('div', { class: 'skeleton skeleton--card' }));
  refs.actions.hidden = true;
}

function renderError() {
  showMessage('error', 'Skenario belum bisa dimuat. Periksa koneksimu, lalu coba lagi.', true);
}

function renderEmpty() {
  showMessage('info', 'Belum ada skenario yang aktif. Silakan kembali lagi nanti.', false);
}

/* ---------- Render satu skenario ---------- */
function renderScenario(i) {
  const sk = state.skenario[i];
  const n = state.skenario.length;
  idx = i;
  currentId = sk.id;

  refs.stateMsg.hidden = true;
  refs.card.hidden = false;
  refs.card.removeAttribute('aria-busy');

  refs.num.textContent = 'Dilema ' + (i + 1);
  refs.title.textContent = sk.judul;
  refs.context.textContent = sk.konteks;

  refs.progText.textContent = 'Skenario ' + (i + 1) + ' dari ' + n;
  refs.track.setAttribute('aria-valuemax', String(n));
  refs.track.setAttribute('aria-valuenow', String(i + 1));
  refs.fill.style.setProperty('--p', String((i + 1) / n));

  clear(refs.list);
  refs.err.textContent = '';
  setStatus(refs.status, '');

  const j = getJawaban(sk.id);
  sk.pilihan.forEach(function (p) {
    const input = el('input', { type: 'radio', name: 'pilihan', value: p.kode });
    if (j && j.pilihan === p.kode) input.checked = true;
    refs.list.append(el('label', { class: 'choice' }, [
      input,
      el('span', { class: 'choice__key', text: p.kode.toUpperCase() }),
      el('span', { class: 'choice__text', text: p.teks })
    ]));
  });

  lockChoices(!!j, j ? j.pilihan : null);
  refs.after.hidden = !j;
  if (j) {
    renderAfter(sk);
    lastSig = sig(sk.id);
  }

  refs.prev.hidden = i === 0;
  refs.prev.href = '#/skenario/' + i;
  const nextLabel = refs.next.querySelector('span');
  if (i < n - 1) {
    refs.next.href = '#/skenario/' + (i + 2);
    nextLabel.textContent = 'Skenario berikutnya';
  } else {
    refs.next.href = '#/hasil';
    nextLabel.textContent = 'Lihat hasil akhir';
  }

  if (wantFocus) {
    refs.title.focus();
    wantFocus = false;
  }
}

function lockChoices(locked, chosen) {
  refs.set.disabled = locked;
  refs.actions.hidden = locked;
  $$('.choice', refs.list).forEach(function (label) {
    const input = label.querySelector('input');
    label.classList.toggle('is-locked', locked);
    label.classList.toggle('is-chosen', locked && input.value === chosen);
  });
}

function sig(id) {
  return JSON.stringify([
    getHasil(id),
    state.komentar.filter(function (k) { return k.skenario_id === id; }).map(function (k) {
      return k.id + (k.pending ? 'p' : '');
    })
  ]);
}

function refreshDynamic() {
  const sk = state.skenario[idx];
  if (!sk || sk.id !== currentId || !getJawaban(sk.id)) return;
  const s = sig(sk.id);
  if (s === lastSig) return;
  lastSig = s;
  renderAfter(sk);
}

function renderAfter(sk) {
  const h = getHasil(sk.id);
  const j = getJawaban(sk.id);

  clear(refs.bars);
  sk.pilihan.forEach(function (p) {
    const c = h.pilihan[p.kode] || 0;
    refs.bars.append(barRow({
      sila: p.sila,
      key: p.kode.toUpperCase(),
      label: p.teks,
      metaLeft: 'Sila ' + p.sila + ' · ' + silaNama(p.sila),
      value: persen(c, h.total) + '% (' + c + ')',
      share: h.total ? c / h.total : 0,
      chosen: !!j && j.pilihan === p.kode
    }));
  });

  const mine = j ? sk.pilihan.filter(function (p) { return p.kode === j.pilihan; })[0] : null;
  refs.note.textContent = h.total + ' orang sudah memilih di skenario ini.' +
    (mine ? ' Sikap yang kamu pilih terkait dengan sila ' + mine.sila + ', ' + silaNama(mine.sila) + '.' : '');

  renderComments(sk);
}

function renderComments(sk) {
  const list = state.komentar
    .filter(function (k) { return k.skenario_id === sk.id; })
    .sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });

  clear(refs.comments);
  if (!list.length) {
    refs.comments.append(el('li', {
      class: 'comment comment--empty',
      text: 'Belum ada alasan di skenario ini. Jadilah yang pertama menulis.'
    }));
    return;
  }
  list.forEach(function (k) {
    refs.comments.append(el('li', { class: 'comment' + (k.pending ? ' is-pending' : '') }, [
      el('div', { class: 'comment__meta' }, [
        el('span', { class: 'comment__name', text: k.nama || 'Anonim' }),
        el('time', {
          class: 'mono',
          datetime: k.waktu,
          text: k.pending ? 'mengirim…' : formatWaktu(k.waktu)
        })
      ]),
      el('p', { class: 'comment__text', text: k.alasan })
    ]));
  });
}

/* ---------- Kirim pilihan (optimistik) ---------- */
async function onVote(e) {
  e.preventDefault();
  if (isBusy(refs.btn) || currentId === null) return;
  const sk = state.skenario[idx];
  if (!sk || getJawaban(sk.id)) return;

  const sel = refs.form.querySelector('input[name="pilihan"]:checked');
  if (!sel) {
    refs.err.textContent = 'Pilih salah satu sikap dulu ya.';
    const first = refs.form.querySelector('input[name="pilihan"]');
    if (first) first.focus();
    return;
  }
  const p = sk.pilihan.filter(function (x) { return x.kode === sel.value; })[0];
  if (!p) return;

  refs.err.textContent = '';
  setStatus(refs.status, '');
  setBusy(refs.btn, true, 'Mengunci…');

  // Tampilkan hasil langsung, rekonsiliasi setelah server menjawab
  saveJawaban(sk.id, p.kode, p.sila);
  adjustHasil(sk.id, p.kode, p.sila, +1);
  lockChoices(true, p.kode);
  refs.after.hidden = false;
  renderAfter(sk);
  lastSig = sig(sk.id);
  updateCrystal();

  const res = await submitVote(sk.id, p.kode);
  setBusy(refs.btn, false);
  if (currentId !== sk.id) return;

  if (res.ok || res.error === 'sudah_memilih') {
    if (res.hasil) setHasil(sk.id, res.hasil);
    renderAfter(sk);
    lastSig = sig(sk.id);
    persistCache();
    toast(res.ok ? 'Pilihanmu terkunci.' : 'Kamu sudah memilih di skenario ini.');
    const rt = $('#result-title');
    if (rt) {
      rt.setAttribute('tabindex', '-1');
      rt.focus();
    }
  } else {
    // Gagal: batalkan perubahan optimistik
    removeJawaban(sk.id);
    adjustHasil(sk.id, p.kode, p.sila, -1);
    lockChoices(false, null);
    refs.after.hidden = true;
    updateCrystal();
    setStatus(refs.status, pesanError(res.error), 'error');
  }
}

/* ---------- Kirim alasan (optimistik) ---------- */
async function onComment(e, updateCount) {
  e.preventDefault();
  if (isBusy(refs.cbtn) || currentId === null) return;
  const sk = state.skenario[idx];
  if (!sk) return;

  const nama = refs.nama.value.replace(/\s+/g, ' ').trim().slice(0, LIMITS.nama);
  const alasan = refs.alasan.value.replace(/\s+/g, ' ').trim();

  let msg = '';
  if (alasan.length < 3) msg = 'Tulis alasanmu minimal 3 karakter.';
  else if (LINK_RE.test(alasan) || LINK_RE.test(nama)) msg = 'Tautan belum bisa dikirim. Tulis dengan kata-katamu sendiri.';
  setFieldError(refs.alasan, refs.alasanErr, msg);
  if (msg) { refs.alasan.focus(); return; }

  const left = throttleLeft('komentar');
  if (left) {
    setStatus(refs.cstatus, 'Tunggu ' + left + ' detik sebelum mengirim lagi.', 'error');
    return;
  }

  setStatus(refs.cstatus, '');
  markSent('komentar');
  store.set('nama', nama);

  const tmp = {
    id: 'tmp-' + Date.now(),
    skenario_id: sk.id,
    nama: nama || 'Anonim',
    alasan: alasan,
    waktu: new Date().toISOString(),
    pending: true
  };
  state.komentar.unshift(tmp);
  renderComments(sk);

  const draft = refs.alasan.value;
  refs.alasan.value = '';
  updateCount();
  setBusy(refs.cbtn, true, 'Mengirim…');

  const res = await submitKomentar({
    skenario_id: sk.id,
    nama: nama,
    alasan: alasan,
    website: refs.cform.elements.website.value
  });
  setBusy(refs.cbtn, false);

  const pos = state.komentar.indexOf(tmp);
  if (res.ok) {
    if (pos > -1) {
      if (res.komentar) state.komentar[pos] = res.komentar;
      else tmp.pending = false;
    }
    setStatus(refs.cstatus, 'Alasanmu sudah tampil. Terima kasih sudah berbagi.', 'ok');
    toast('Alasanmu terkirim.');
    persistCache();
  } else {
    if (pos > -1) state.komentar.splice(pos, 1);
    clearSent('komentar');
    refs.alasan.value = draft;
    updateCount();
    setStatus(refs.cstatus, pesanError(res.error), 'error');
  }

  if (currentId === sk.id) {
    renderComments(sk);
    lastSig = sig(sk.id);
  }
}
