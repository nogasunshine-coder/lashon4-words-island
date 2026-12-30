// table.js — השלמת טבלה מבנק מילים. בוחרים משבצת (הראשונה הריקה נבחרת לבד) ואז מילה.
// פורמט: { prompt, cols, corner, rows: [{ label, cells: ['מילה קבועה', { a: 'תשובה', accept: ['עוד תשובה'] }] }], words: [...] }
// הבדיקה לפי הטקסט: מילה זהה בשתי משבצות תקינה בשתיהן, והיא נשארת בבנק כל עוד היא נחוצה.
import { h, clear, rich, shake, shuffle } from '../ui/dom.js';
import { refTable } from '../ui/reftable.js';
import { pickHint, isRight } from './mc.js';

export function blanks(item) {
  const out = [];
  item.rows.forEach((r, ri) => r.cells.forEach((c, ci) => { if (typeof c === 'object') out.push({ k: ri + '-' + ci, c: { answer: c.a, accept: c.accept } }); }));
  return out;
}

export default {
  type: 'table',
  kindLabel: 'השלימי את הטבלה',
  init(item) { return { order: shuffle(item.words), filled: {}, sel: blanks(item)[0].k, wrongs: 0, cellWrongs: 0, revealed: false, solved: false }; },
  render(root, item, st, api) {
    const B = blanks(item), at = k => B.filter(b => b.k === k)[0];
    const box = h('div', { class: 'table-act' }); root.appendChild(box);
    draw();
    function draw() {
      clear(box);
      box.appendChild(h('h2', { class: 'prompt' }, rich(item.prompt)));
      box.appendChild(refTable(item, (c, ri, ci) => {
        if (typeof c !== 'object') return h('span', {}, rich(c));
        const k = ri + '-' + ci, v = st.filled[k];
        if (v) return h('b', { class: 'tcell ok', text: v });
        return h('button', { class: 'tcell' + (st.sel === k ? ' sel' : ''), type: 'button', 'data-k': k, 'aria-pressed': st.sel === k ? 'true' : 'false',
          'aria-label': 'משבצת ריקה: ' + item.rows[ri].label + ', ' + item.cols[ci], onclick: () => { if (st.sel !== k) st.cellWrongs = 0; st.sel = k; api.changed(); draw(); } }, '?');
      }));
      if (st.solved) return;
      const bank = h('div', { class: 'bank', role: 'group', 'aria-label': 'בנק מילים' });
      st.order.forEach(w => {
        const need = B.some(b => !st.filled[b.k] && isRight(b.c, w)), extra = !B.some(b => isRight(b.c, w));
        if (!need && !extra) return;
        bank.appendChild(h('button', { class: 'word' + (st.cellWrongs >= 2 && isRight(at(st.sel).c, w) ? ' glow' : ''), type: 'button', text: w, onclick: () => put(w) }));
      });
      box.appendChild(bank);
    }
    function put(w) {
      if (isRight(at(st.sel).c, w)) {
        st.filled[st.sel] = w; st.cellWrongs = 0;
        const left = B.filter(b => !st.filled[b.k]);
        if (!left.length) { st.sel = null; st.solved = true; draw(); api.solved(); return; }
        st.sel = left[0].k; api.progress(); draw(); return;
      }
      st.wrongs++; st.cellWrongs++; if (st.cellWrongs >= 2) st.revealed = true;
      draw(); shake(box.querySelector('.tcell.sel')); api.wrong(pickHint(item, st.cellWrongs));
    }
  }
};
