/* Kristal: legenda + fallback SVG selalu aktif, WebGL dimuat malas saat terlihat. */
import { SILA } from '../config.js';
import { personalComposition } from '../state.js';
import { $, $$ } from './dom.js';

const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let controller = null;
let loading = false;
let lastShares = [0.3, 0.3, 0.3, 0.3, 0.3];
let lastDesc = null;
let firstDesc = true;

function intensities(comp) {
  return comp.shares.map(function (s) {
    return comp.total === 0 ? 0.3 : Math.min(1, s * 2.2);
  });
}

function describe(comp) {
  const desc = $('#crystal-desc');
  if (!desc) return;
  let text;
  if (comp.total === 0) {
    text = 'Kristalmu belum terbentuk. Pilih sikap di skenario untuk mulai.';
  } else {
    const bagian = SILA
      .map(function (s, i) { return { nama: s.nama, p: Math.round(comp.shares[i] * 100) }; })
      .filter(function (x) { return x.p > 0; })
      .map(function (x) { return x.nama + ' ' + x.p + ' persen'; });
    text = 'Kristalmu dari ' + comp.total + ' skenario: ' + bagian.join(', ') + '.';
  }
  if (text === lastDesc) return;
  lastDesc = text;
  if (firstDesc) {
    // Jangan umumkan keadaan awal saat halaman dimuat
    firstDesc = false;
    desc.setAttribute('aria-live', 'off');
    desc.textContent = text;
    setTimeout(function () { desc.setAttribute('aria-live', 'polite'); }, 300);
    return;
  }
  desc.textContent = text;
}

export function updateCrystal() {
  const comp = personalComposition();
  const inten = intensities(comp);

  $$('#sila-legend .sila-item').forEach(function (li) {
    const i = Number(li.dataset.sila) - 1;
    li.querySelector('.sila-item__val').textContent = Math.round(comp.shares[i] * 100) + '%';
    li.querySelector('.meter__fill').style.setProperty('--v', String(comp.shares[i]));
  });

  $$('#crystal-fallback .facet').forEach(function (g) {
    g.style.setProperty('--s', String(inten[Number(g.dataset.sila) - 1]));
  });

  lastShares = inten;
  if (controller) controller.setShares(inten);
  describe(comp);
}

export function initCrystal() {
  updateCrystal();

  const stage = $('#crystal-stage');
  const canvas = $('#crystal-canvas');
  if (!stage || !canvas || !('IntersectionObserver' in window)) return;
  if (navigator.connection && navigator.connection.saveData) return; // hemat data: tetap SVG

  const io = new IntersectionObserver(async function (entries) {
    if (loading || controller) return;
    if (!entries.some(function (e) { return e.isIntersecting; })) return;
    loading = true;
    io.disconnect();
    try {
      const mod = await import('../webgl/crystal.js');
      controller = await mod.createCrystal(canvas, {
        reducedMotion: reduced,
        initialShares: lastShares,
        onFail: function () { stage.dataset.ready = 'false'; },
        onRestore: function () { stage.dataset.ready = 'true'; }
      });
      if (controller) {
        controller.setShares(lastShares);
        stage.dataset.ready = 'true';
      }
    } catch (e) {
      controller = null;
    }
    loading = false;
  }, { rootMargin: '100px' });

  io.observe(stage);
}

export function refreshCrystalTheme() {
  if (controller) controller.refreshColors();
    }
