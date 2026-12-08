/* Titik masuk: router hash, tema, pemuatan data. */
import { CONFIG, isMock } from './config.js';
import { state, setData, setStatus, subscribe } from './state.js';
import { loadAll } from './api.js';
import { $, $$, toast } from './ui/dom.js';
import { initCrystal, updateCrystal, refreshCrystalTheme } from './ui/crystal.js';
import { initSkenario, showSkenario } from './ui/skenario.js';
import { initHasil, renderHasil } from './ui/hasil.js';
import { initUsulan } from './ui/usulan.js';

const JUDUL = {
  mulai: 'Dilema Sila: Apa Sila-mu hari ini?',
  skenario: 'Skenario · Dilema Sila',
  hasil: 'Hasil · Dilema Sila',
  usulkan: 'Usulkan dilema · Dilema Sila',
  tentang: 'Tentang · Dilema Sila'
};

let navigated = false;
let lastLoad = 0;

/* ---------- Router ---------- */
function parseHash() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { route: parts[0] || 'mulai', param: parts[1] || '' };
}

function onRoute() {
  const r = parseHash();
  if (!JUDUL[r.route]) {
    location.replace('#/mulai');
    return;
  }

  document.body.dataset.route = r.route;
  $$('.view').forEach(function (v) { v.hidden = v.dataset.view !== r.route; });
  $$('.site-nav__link').forEach(function (a) {
    if (a.dataset.route === r.route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.title = JUDUL[r.route];

  if (navigated) window.scrollTo(0, 0);

  if (r.route === 'skenario') {
    showSkenario(r.param, navigated);
  } else {
    if (r.route === 'hasil') renderHasil();
    if (navigated) {
      const t = $('.view:not([hidden]) .view-title');
      if (t) t.focus();
    }
  }
}

/* ---------- Tema ---------- */
function initTheme() {
  const btn = $('#theme-toggle');
  const root = document.documentElement;
  const sync = function () {
    btn.setAttribute('aria-pressed', root.dataset.theme === 'dark' ? 'true' : 'false');
  };
  sync();

  btn.addEventListener('click', function () {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('dilema-theme', next); } catch (e) { /* abaikan */ }
    sync();
    refreshCrystalTheme();
  });

  // Ikuti pengaturan sistem selama pengguna belum memilih sendiri
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
      let tersimpan = null;
      try { tersimpan = localStorage.getItem('dilema-theme'); } catch (err) { /* abaikan */ }
      if (tersimpan === 'light' || tersimpan === 'dark') return;
      root.dataset.theme = e.matches ? 'dark' : 'light';
      sync();
      refreshCrystalTheme();
    });
  }
}

/* ---------- Statistik beranda ---------- */
function renderStats() {
  const set = function (k, v) {
    const n = $('[data-stat="' + k + '"]');
    if (n) n.textContent = String(v);
  };
  set('skenario', state.skenario.length);
  set('vote', Object.keys(state.hasil).reduce(function (a, id) {
    return a + (state.hasil[id].total || 0);
  }, 0));
  set('komentar', state.komentar.filter(function (k) { return !k.pending; }).length);
}

/* ---------- Muat data ---------- */
async function loadData(opt) {
  const silent = !!(opt && opt.silent);
  if (!silent && !state.skenario.length) setStatus('loading');
  try {
    const res = await loadAll({
      onCached: function (d) { if (!state.skenario.length) setData(d); }
    });
    setData(res.data);
    lastLoad = Date.now();
    if (res.source === 'cache') toast('Menampilkan data tersimpan. Server sedang sulit dihubungi.');
  } catch (e) {
    if (!state.skenario.length) setStatus('error');
    else if (!silent) toast('Gagal memperbarui data.');
  }
}

/* ---------- Mulai ---------- */
function boot() {
  initTheme();
  $('#mode-banner').hidden = !isMock();

  const retry = function () { loadData(); };
  initCrystal();
  initSkenario({ onRetry: retry });
  initHasil({ onRetry: retry });
  initUsulan();

  subscribe(function () {
    renderStats();
    updateCrystal();
  });

  window.addEventListener('hashchange', function () {
    navigated = true;
    onRoute();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && Date.now() - lastLoad > CONFIG.REFRESH_MS) {
      loadData({ silent: true });
    }
  });

  onRoute();
  renderStats();
  loadData();
}

boot();
