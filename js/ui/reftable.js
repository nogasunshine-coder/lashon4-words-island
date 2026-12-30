// reftable.js — טבלת עזר: תצוגה בלבד (בתוך הסבר), וחלון שנפתח מכפתור 📋 בשאלות, בלי קנס.
// פורמט טבלה: { cols: ['זכר', ...], rows: [{ label: 'גוף I', cells: ['אני', ...] }], corner: '' }. בתא, "\n" יורד שורה.
import { h, rich } from './dom.js';
import { snd } from './fx.js';

export function refTable(t, cell) {
  const tb = h('table', { class: 'reft' });
  tb.appendChild(h('tr', {}, h('th', { text: t.corner || '' }), t.cols.map(c => h('th', { scope: 'col', text: c }))));
  t.rows.forEach((r, ri) => tb.appendChild(h('tr', {}, h('th', { scope: 'row', text: r.label }),
    r.cells.map((c, ci) => h('td', {}, cell ? cell(c, ri, ci) : String(c).split('\n').map((x, i) => h('span', { class: 'rl' + i }, rich(x))))))));
  return tb;
}

/** חלון העזר של האי (isl.refSheet = { title, note, table }), עם מעבר להסבר של התחנה אם יש */
export function openRef(ref, onStory) {
  const back = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': ref.title });
  const close = () => { if (back.parentNode) back.parentNode.removeChild(back); };
  const x = h('button', { class: 'round-btn', type: 'button', 'aria-label': 'סגירה', text: '✕', onclick: () => { snd.tap(); close(); } });
  const box = h('div', { class: 'sheet ref-sheet' }, h('div', { class: 'tb-head' }, h('h2', { text: ref.title }), x),
    ref.note ? h('p', { class: 'tb-sub' }, rich(ref.note)) : null, refTable(ref.table));
  if (onStory) box.appendChild(h('button', { class: 'sheet-btn alt', type: 'button', onclick: () => { snd.tap(); close(); onStory(); } }, '📖 לקרוא שוב את ההסבר'));
  box.appendChild(h('button', { class: 'next', type: 'button', onclick: () => { snd.tap(); close(); } }, 'חזרה לשאלה'));
  back.appendChild(box);
  back.addEventListener('click', e => { if (e.target === back) close(); });
  document.body.appendChild(back); x.focus();
}
