/* Satu baris batang hasil. Angka dan label selalu tampil: tidak mengandalkan warna saja. */
import { el, animateMeter } from './dom.js';

export function barRow(o) {
  const head = el('div', { class: 'bar__head' }, [
    o.key ? el('span', { class: 'bar__key mono', text: o.key }) : null,
    el('span', { class: 'bar__label', text: o.label })
  ]);

  const left = el('span', {}, [o.metaLeft || '']);
  if (o.chosen) left.append(' ', el('span', { class: 'bar__tag', text: 'Pilihanmu' }));

  const meta = el('div', { class: 'bar__meta' }, [
    left,
    el('span', { class: 'mono', text: o.value })
  ]);

  const fill = el('span', { class: 'meter__fill' });
  const meter = el('span', { class: 'meter', 'aria-hidden': 'true' }, [fill]);

  const li = el('li', {
    class: 'bar',
    dataset: { sila: String(o.sila), chosen: o.chosen ? 'true' : 'false' }
  }, [head, meta, meter]);

  animateMeter(fill, o.share || 0);
  return li;
}
