/* Helper DOM. Semua teks lewat textContent / node teks: aman dari XSS. */

export const $ = function (sel, root) { return (root || document).querySelector(sel); };
export const $$ = function (sel, root) { return Array.from((root || document).querySelectorAll(sel)); };

export function el(tag, props, children) {
  const node = document.createElement(tag);
  const p = props || {};
  Object.keys(p).forEach(function (k) {
    const v = p[k];
    if (v == null || v === false) return;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : v);
  });
  [].concat(children || []).forEach(function (c) {
    if (c != null) node.append(c);
  });
  return node;
}

export function clear(node) { node.replaceChildren(); }

export function persen(count, total) {
  return total ? Math.round((count / total) * 100) : 0;
}

export function toast(message, ms) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const t = el('div', { class: 'toast', text: message });
  region.append(t);
  setTimeout(function () {
    t.classList.add('is-leaving');
    setTimeout(function () { t.remove(); }, 260);
  }, ms || 3600);
}

export function setStatus(node, message, kind) {
  node.textContent = message || '';
  if (kind) node.dataset.state = kind;
  else delete node.dataset.state;
}

export function isBusy(btn) { return btn.getAttribute('aria-busy') === 'true'; }

export function setBusy(btn, busy, busyLabel) {
  const span = btn.querySelector('span');
  if (busy) {
    if (span && !btn.dataset.label) btn.dataset.label = span.textContent;
    if (span && busyLabel) span.textContent = busyLabel;
    btn.setAttribute('aria-busy', 'true');
    btn.setAttribute('aria-disabled', 'true');
  } else {
    if (span && btn.dataset.label) {
      span.textContent = btn.dataset.label;
      delete btn.dataset.label;
    }
    btn.removeAttribute('aria-busy');
    btn.removeAttribute('aria-disabled');
  }
}

export function formatWaktu(iso) {
  const t = Date.parse(iso);
  if (isNaN(t)) return '';
  const d = Math.round((Date.now() - t) / 1000);
  if (d < 60) return 'baru saja';
  const m = Math.round(d / 60);
  if (m < 60) return m + ' menit lalu';
  const j = Math.round(m / 60);
  if (j < 24) return j + ' jam lalu';
  const h = Math.round(j / 24);
  if (h < 30) return h + ' hari lalu';
  return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

/* Animasi meter lewat transform (scaleX), bukan width. */
export function animateMeter(fill, value) {
  fill.style.setProperty('--v', '0');
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      fill.style.setProperty('--v', String(value));
    });
  });
}

export function bindCounter(input, counterEl, max) {
  const update = function () { counterEl.textContent = input.value.length + '/' + max; };
  input.addEventListener('input', update);
  update();
  return update;
}

export function setFieldError(input, errorEl, message) {
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
  } else {
    input.removeAttribute('aria-invalid');
    errorEl.textContent = '';
  }
}
