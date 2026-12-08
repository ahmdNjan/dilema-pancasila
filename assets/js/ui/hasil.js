/* Halaman rekap: komposisi pribadi + sebaran semua orang. */
import { SILA } from '../config.js';
import {
  state, subscribe, notify, getHasil, getJawaban, personalComposition, answeredCount, resetJawaban
} from '../state.js';
import { $, el, clear, toast, persen } from './dom.js';
import { barRow } from './bars.js';

let onRetry = function () {};
let armed = false;
let timer = 0;

export function initHasil(opt) {
  onRetry = (opt && opt.onRetry) || onRetry;

  const btn = $('#btn-reset');
  const span = btn.querySelector('span');

  function disarm() {
    armed = false;
    clearTimeout(timer);
    span.textContent = 'Ulangi dari awal';
  }

  // Konfirmasi dua langkah (tanpa dialog bawaan browser)
  btn.addEventListener('click', function () {
    if (!armed) {
      armed = true;
      span.textContent = 'Yakin? Ketuk lagi untuk mengosongkan';
      timer = setTimeout(disarm, 4000);
      return;
    }
    disarm();
    resetJawaban();
    notify();
    toast('Kristalmu dikosongkan. Pilihan lama tetap tercatat di rekap.');
  });

  subscribe(function () {
    if (document.body.dataset.route === 'hasil') renderHasil();
  });
}

function namaGabung(indeks) {
  const bagian = indeks.map(function (i) { return 'sila ' + SILA[i].id + ' (' + SILA[i].nama + ')'; });
  if (bagian.length <= 1) return bagian.join('');
  return bagian.slice(0, -1).join(', ') + ' dan ' + bagian[bagian.length - 1];
}

export function renderHasil() {
  renderPersonal();
  renderSemua();
}

function renderPersonal() {
  const comp = personalComposition();
  const n = state.skenario.length;
  const bars = $('#personal-bars');
  const note = $('#personal-note');
  const cont = $('#btn-continue');

  clear(bars);
  SILA.forEach(function (s, i) {
    bars.append(barRow({
      sila: s.id,
      label: 'Sila ' + s.id + ' · ' + s.nama,
      metaLeft: comp.counts[i] + ' pilihan',
      value: persen(comp.counts[i], comp.total) + '%',
      share: comp.shares[i]
    }));
  });

  if (comp.total === 0) {
    note.textContent = 'Kamu belum memilih apa pun. Mulai dari skenario pertama untuk membentuk kristalmu.';
    cont.textContent = 'Mulai bermain';
    cont.hidden = false;
  } else {
    const max = Math.max.apply(null, comp.counts);
    const teratas = [];
    comp.counts.forEach(function (c, i) { if (c === max) teratas.push(i); });
    note.textContent = 'Dari ' + comp.total + ' skenario yang kamu jawab, sikapmu paling sering terkait dengan ' +
      namaGabung(teratas) + '. Anggap ini bahan ngobrol, bukan vonis.';
    cont.textContent = 'Lanjut bermain';
    cont.hidden = n > 0 && answeredCount() === n;
  }
}

function renderSemua() {
  const list = $('#hasil-list');
  const msg = $('#hasil-state');
  const n = state.skenario.length;

  if (!n) {
    clear(list);
    clear(msg);
    msg.hidden = false;
    if (state.status === 'error') {
      msg.dataset.state = 'error';
      msg.append(el('p', { text: 'Hasil belum bisa dimuat. Periksa koneksimu, lalu coba lagi.' }));
      const b = el('button', { type: 'button', class: 'btn btn-ghost', text: 'Coba lagi' });
      b.addEventListener('click', function () { onRetry(); });
      msg.append(b);
    } else if (state.status === 'ready') {
      msg.dataset.state = 'info';
      msg.append(el('p', { text: 'Belum ada skenario yang aktif.' }));
    } else {
      msg.dataset.state = 'info';
      msg.append(el('p', { text: 'Memuat hasil…' }));
    }
    return;
  }

  msg.hidden = true;
  clear(list);
  state.skenario.forEach(function (sk) {
    const h = getHasil(sk.id);
    const j = getJawaban(sk.id);
    const bars = el('ol', { class: 'bars', 'aria-label': 'Sebaran pilihan: ' + sk.judul });
    sk.pilihan.forEach(function (p) {
      const c = h.pilihan[p.kode] || 0;
      bars.append(barRow({
        sila: p.sila,
        key: p.kode.toUpperCase(),
        label: p.teks,
        metaLeft: 'Sila ' + p.sila,
        value: persen(c, h.total) + '% (' + c + ')',
        share: h.total ? c / h.total : 0,
        chosen: !!j && j.pilihan === p.kode
      }));
    });
    list.append(el('article', { class: 'hasil-item' }, [
      el('h3', { text: sk.judul }),
      el('p', { class: 'hasil-item__total', text: h.total + ' pilihan terkumpul' }),
      bars
    ]));
  });
        }
