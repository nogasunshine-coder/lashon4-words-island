// practice.js — "משחקי אימון": משחקים קודמים שנפתחים כמו שהם, עם פס חזרה לאיים.
// ההתקדמות בכל משחק נשמרת לכל פרופיל בנפרד (practice/li-practice.js), ואינה נספרת ביהלומים של איי הלמידה.
import { h } from './dom.js';
import { snd } from './fx.js';
import { clearTheme } from './island.js';

export default {
  render(main, ctx) {
    clearTheme();
    main.appendChild(h('div', { class: 'screen-head' },
      h('div', { class: 'plaque' }, h('h1', { text: 'משחקי אימון' }), h('small', { text: 'משחקים שכבר שיחקנו. לכל ילד ההתקדמות שלו.' }))));
    const list = h('div', { class: 'practice-list' });
    (ctx.practice || []).forEach(g => {
      list.appendChild(h('a', { class: 'big-btn alt practice-game', href: g.path + '?p=' + encodeURIComponent(ctx.pid || ''),
        onclick: () => { snd.tap(); } },
        h('b', { text: g.title }), h('small', { text: g.subtitle })));
    });
    main.appendChild(list);
    main.appendChild(h('button', { class: 'big-btn', type: 'button', text: 'חזרה למפת העולם', onclick: () => { snd.tap(); ctx.go('world'); } }));
  }
};
