// fixit.js — מוצאים טעות במילים ומתקנים אותה. שני צעדים: לוחצים על המילה השגויה, ואז בוחרים מה לכתוב במקומה.
// פורמט: { prompt, parts: [{ t: 'טקסט', lock: true }, { t: 'מילה' }, ...], bad: 2, options: [...], answer, accept, hints, explain }
// חלק עם lock מוצג כנתון נכון ואי אפשר ללחוץ עליו. חייבת להיות טעות אחת בלבד.
import { h, clear, rich, shake, shuffle } from '../ui/dom.js';
import { pickHint, isRight } from './mc.js';

export default {
  type: 'fixit',
  kindLabel: 'בלשיות: מצאי את הטעות ותקני',
  init(item) { return { stage: 'find', order: shuffle(item.options), tried: [], otried: [], chosen: null, wrongs: 0, revealed: false, solved: false }; },
  render(root, item, st, api) {
    const box = h('div', { class: 'fix-act' }); root.appendChild(box);
    draw();
    function draw() {
      clear(box);
      box.appendChild(h('h2', { class: 'prompt' }, rich(item.prompt)));
      box.appendChild(h('p', { class: 'how', text: st.solved ? 'תוקן!' : st.stage === 'find' ? 'לחצי על המילה השגויה' : 'מה צריך לכתוב במקומה?' }));
      const row = h('div', { class: 'fix-row' });
      item.parts.forEach((p, i) => {
        const bad = i === item.bad;
        if (p.lock) { row.appendChild(h('span', { class: 'fix-lock' }, rich(p.t))); return; }
        if (st.stage === 'find') { row.appendChild(h('button', { class: 'fix-w' + (st.tried.indexOf(i) >= 0 ? ' tried' : '') + (st.revealed && bad ? ' glow' : ''), type: 'button', 'data-i': String(i), text: p.t, onclick: () => tap(i) })); return; }
        row.appendChild(h('span', { class: 'fix-w still' + (bad && !st.solved ? ' bad' : bad ? ' ok' : ''), text: bad && st.solved ? st.chosen : p.t }));
      });
      box.appendChild(row);
      if (st.stage !== 'fix' || st.solved) return;
      const g = h('div', { class: 'opts two' });
      st.order.forEach(o => { const tried = st.otried.indexOf(o) >= 0;
        g.appendChild(h('button', { class: 'opt' + (tried ? ' tried' : '') + (st.otried.length >= 2 && isRight(item, o) ? ' glow' : ''), type: 'button', 'aria-disabled': tried ? 'true' : 'false', onclick: () => fix(o) }, h('span', { class: 't', text: o }))); });
      box.appendChild(g);
    }
    function tap(i) {
      if (i === item.bad) { st.stage = 'fix'; api.say('מצאת! ועכשיו מתקנים.'); api.progress(); draw(); return; }
      if (st.tried.indexOf(i) >= 0) return;
      st.tried.push(i); st.wrongs++; if (st.wrongs >= 2 || item.parts.filter(p => !p.lock).length <= 2) st.revealed = true;
      draw(); shake(box.querySelector('[data-i="' + i + '"]')); api.wrong(pickHint(item, 1));
    }
    function fix(o) {
      if (st.otried.indexOf(o) >= 0) return;
      if (isRight(item, o)) { st.solved = true; st.chosen = o; draw(); api.solved(); return; }
      st.otried.push(o); st.wrongs++; if (st.otried.length >= 2) st.revealed = true;
      draw(); api.wrong(pickHint(item, st.otried.length));
    }
  }
};
