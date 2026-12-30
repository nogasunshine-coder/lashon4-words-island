// parents.js — אזור הורים (שלב ב׳): עריכת פרופילים, שיוך איים, ותוכן שממתין לבדיקה.
// השער הוא הגנה מפני לחיצה מקרית של ילדים בלבד – לא אמצעי אבטחה.
import { h, img, clear } from './dom.js';
import { snd } from './fx.js';
import * as store from '../core/store.js';
import * as prog from '../core/progress.js';
import { reviewList } from '../core/validate.js';
import { gradeName } from './profiles.js';
import { AVATARS, avatarImg } from './avatars.js';
import { practiceSection, legacyCard, backupCard } from './backup.js';
import { pinHash } from '../core/pin.js';


// קוד הורים מקומי (4 ספרות). מונע כניסה מקרית של ילדים לפעולות ניהול ואיפוס – לא אבטחה ברמת חשבון.
// נשמר בנתוני המכשיר כגיבוב פשוט (לא כמספר גלוי). שכחתם? שאלת חשבון למבוגרים מאפשרת לקבוע קוד חדש, בלי למחוק שום התקדמות.
const validPin = v => /^\d{4}$/.test(v);
let fails = 0, lockUntil = 0;

export default {
  render(main, ctx) {
    const d = store.get();
    if (!d.parentPin) { setupPin(main, ctx, false); return; }
    const box = h('div', { class: 'card gate' },
      h('h1', { text: '🔒 אזור הורים' }),
      h('p', { text: 'הקלידו את קוד ההורים (4 ספרות).' }));
    const inp = h('input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '4', autocomplete: 'off', 'aria-label': 'קוד הורים', class: 'inp pin', id: 'pin' });
    const msg = h('p', { class: 'soft', 'aria-live': 'polite' });
    const go = () => {
      if (Date.now() < lockUntil) { msg.textContent = 'יותר מדי ניסיונות. נסו שוב בעוד ' + Math.ceil((lockUntil - Date.now()) / 1000) + ' שניות.'; return; }
      if (pinHash(inp.value) === store.get().parentPin) { fails = 0; panel(main, ctx); return; }
      fails++; inp.value = '';
      if (fails >= 5) { lockUntil = Date.now() + 30000; fails = 0; msg.textContent = 'יותר מדי ניסיונות. נסו שוב בעוד 30 שניות.'; }
      else msg.textContent = 'הקוד לא נכון, נסו שוב.';
    };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    box.appendChild(inp); box.appendChild(msg);
    box.appendChild(h('div', { class: 'row' }, h('button', { class: 'next', type: 'button', text: 'כניסה', onclick: go }), h('button', { class: 'link', type: 'button', text: 'חזרה', onclick: () => ctx.go(ctx.homeScreen || 'profiles') })));
    box.appendChild(h('button', { class: 'link small', type: 'button', id: 'pin-forgot', text: 'שכחתי את הקוד', onclick: () => recoverPin(main, ctx) }));
    box.appendChild(h('p', { class: 'soft small', text: 'הקוד מונע כניסה מקרית של ילדים לפעולות ניהול ואיפוס. זה לא אמצעי אבטחה.' }));
    main.appendChild(box);
    inp.focus();
  }
};

/** קביעת קוד (בפעם הראשונה, אחרי שחזור קוד שנשכח, או שינוי מאזור ההורים) */
function setupPin(main, ctx, change) {
  clear(main);
  const box = h('div', { class: 'card gate', id: 'pin-setup' },
    h('h1', { text: change ? '🔒 שינוי קוד הורים' : '🔒 קביעת קוד הורים' }),
    h('p', { text: change ? 'בחרו קוד חדש בן 4 ספרות.' : 'כדי שילדים לא ייכנסו בטעות לאזור ההורים, בחרו קוד בן 4 ספרות. הקוד נשמר רק במכשיר הזה.' }));
  const a = h('input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '4', autocomplete: 'off', 'aria-label': 'קוד חדש', class: 'inp pin', id: 'pin-new' });
  const b = h('input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '4', autocomplete: 'off', 'aria-label': 'אימות הקוד', class: 'inp pin', id: 'pin-again' });
  const msg = h('p', { class: 'soft', 'aria-live': 'polite' });
  const save = () => {
    if (!validPin(a.value)) { msg.textContent = 'הקוד צריך להיות 4 ספרות.'; return; }
    if (a.value !== b.value) { msg.textContent = 'שני הקודים לא זהים. נסו שוב.'; b.value = ''; return; }
    const d = store.get(); d.parentPin = pinHash(a.value);
    if (!store.save()) { msg.textContent = 'הקוד לא נשמר (בעיית אחסון). אפשר להמשיך, אבל הקוד לא יישמר.'; }
    panel(main, ctx);
  };
  b.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
  box.appendChild(h('label', { for: 'pin-new', text: 'קוד חדש' })); box.appendChild(a);
  box.appendChild(h('label', { for: 'pin-again', text: 'שוב, לאימות' })); box.appendChild(b);
  box.appendChild(msg);
  box.appendChild(h('div', { class: 'row' }, h('button', { class: 'next', type: 'button', text: 'שמירת הקוד', onclick: save }), h('button', { class: 'link', type: 'button', text: 'ביטול', onclick: () => ctx.go(ctx.homeScreen || 'profiles') })));
  main.appendChild(box);
  a.focus();
}

/** שכחתי את הקוד: שאלת חשבון למבוגרים (דו-ספרתי × דו-ספרתי), ואז קוד חדש. שום התקדמות לא נמחקת. */
function recoverPin(main, ctx) {
  clear(main);
  const x = 12 + Math.floor(Math.random() * 8), y = 13 + Math.floor(Math.random() * 7);
  const box = h('div', { class: 'card gate', id: 'pin-recover' },
    h('h1', { text: '🔒 שכחתי את קוד ההורים' }),
    h('p', { text: 'כדי לקבוע קוד חדש, פתרו: ' + x + ' × ' + y + ' = ?' }),
    h('p', { class: 'soft small', text: 'שום התקדמות לא נמחקת. רק הקוד מתחלף.' }));
  const inp = h('input', { type: 'number', inputmode: 'numeric', 'aria-label': 'תשובה', class: 'inp', id: 'pin-recover-ans' });
  const msg = h('p', { class: 'soft', 'aria-live': 'polite' });
  const go = () => { if (Number(inp.value) === x * y) setupPin(main, ctx, true); else { msg.textContent = 'לא נכון, נסו שוב.'; inp.value = ''; } };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  box.appendChild(inp); box.appendChild(msg);
  box.appendChild(h('div', { class: 'row' }, h('button', { class: 'next', type: 'button', text: 'המשך', onclick: go }), h('button', { class: 'link', type: 'button', text: 'חזרה', onclick: () => ctx.go(ctx.homeScreen || 'profiles') })));
  main.appendChild(box);
  inp.focus();
}

function panel(main, ctx) {
  clear(main);
  if (ctx.app && ctx.app.standalone) { standalonePanel(main, ctx); return; }
  const d = store.get();
  main.appendChild(h('div', { class: 'parents-head' }, h('h1', { text: 'אזור הורים' }), h('button', { class: 'link', type: 'button', text: 'סיום ←', onclick: () => ctx.go('profiles') })));
  main.appendChild(h('p', { class: 'soft small' }, h('button', { class: 'link', type: 'button', id: 'pin-change', text: 'שינוי קוד הורים', onclick: () => setupPin(main, ctx, true) })));

  d.profiles.forEach(p => main.appendChild(profileCard(ctx, p)));
  const lg = legacyCard(ctx); if (lg) main.appendChild(lg);
  main.appendChild(backupCard(ctx));

  Object.keys(ctx.content.islands).forEach(id => { const I = ctx.content.islands[id].data; if (I.parentNote) main.appendChild(noteCard(I)); });

  // תוכן שממתין לבדיקה
  const rev = h('div', { class: 'card' }, h('h2', { text: 'תוכן שממתין לבדיקה' }),
    h('p', { class: 'soft', text: 'שאלות שסומנו needsReview. התוכן לא שונה – צריך לאמת מול דף החזרה לפני מסירת האי לילדה.' }));
  Object.keys(ctx.content.islands).forEach(id => {
    const isl = ctx.content.islands[id].data;
    const list = reviewList(isl);
    rev.appendChild(h('h3', { text: isl.title + ' (' + list.length + ')' }));
    const ul = h('ul', { class: 'review' });
    list.forEach(r => ul.appendChild(h('li', {}, h('b', { text: r.station + ' · ' + r.key }), h('div', { text: r.text || '' }), h('div', { class: 'soft', text: r.note }))));
    rev.appendChild(ul);
  });
  ctx.content.problems.forEach(pr => {
    rev.appendChild(h('h3', { text: 'שגיאה בקובץ האי ' + pr.island }));
    const ul = h('ul', { class: 'review' }); pr.errors.forEach(e => ul.appendChild(h('li', { text: (e.path ? e.path + ': ' : '') + e.msg }))); rev.appendChild(ul);
  });
  main.appendChild(rev);
  main.appendChild(h('p', { class: 'soft small', text: 'כל הנתונים נשמרים רק במכשיר הזה ולא נשלחים לשום שרת. גיבוי ושחזור – בכרטיס "גיבוי ושחזור".' }));
}

function profileCard(ctx, p) {
  const card = h('div', { class: 'card pedit' });
  const save = () => { store.save(); };
  card.appendChild(h('h2', { text: 'פרופיל ' + p.slot + (p.name ? ' – ' + p.name : '') }));
  const active = h('input', { type: 'checkbox', id: 'act-' + p.id }); active.checked = p.active;
  active.addEventListener('change', () => { p.active = active.checked; save(); });
  card.appendChild(h('label', { class: 'chk', for: 'act-' + p.id }, active, ' פרופיל פעיל'));

  const name = h('input', { type: 'text', class: 'inp', id: 'nm-' + p.id, maxlength: '20', value: p.name || '', placeholder: 'שם (נשמר רק במכשיר)' });
  name.addEventListener('input', () => { p.name = name.value.slice(0, 20); save(); });
  card.appendChild(h('label', { for: 'nm-' + p.id, text: 'שם' })); card.appendChild(name);

  const grade = h('select', { class: 'inp', id: 'gr-' + p.id });
  for (let g = 1; g <= 9; g++) { const o = h('option', { value: String(g), text: gradeName(g) }); if (g === p.grade) o.selected = true; grade.appendChild(o); }
  grade.addEventListener('change', () => { p.grade = Number(grade.value); save(); });
  card.appendChild(h('label', { for: 'gr-' + p.id, text: 'כיתה' })); card.appendChild(grade);

  card.appendChild(h('div', { class: 'lbl', text: 'דמות' }));
  const avs = h('div', { class: 'avs', role: 'radiogroup', 'aria-label': 'דמות' });
  AVATARS.forEach(a => {
    const b = h('button', { type: 'button', class: 'avb' + (p.avatar === a ? ' on' : ''), role: 'radio', 'aria-checked': p.avatar === a ? 'true' : 'false', 'aria-label': 'דמות ' + a.slice(1) }, avatarImg(a));
    b.addEventListener('click', () => { p.avatar = a; save(); avs.querySelectorAll('.avb').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); }); b.classList.add('on'); b.setAttribute('aria-checked', 'true'); });
    avs.appendChild(b);
  });
  card.appendChild(avs);

  card.appendChild(h('div', { class: 'lbl', text: 'איים' }));
  ctx.content.list.forEach(e => {
    const isl = ctx.content.islands[e.id];
    const cb = h('input', { type: 'checkbox', id: 'is-' + p.id + '-' + e.id, disabled: isl ? null : true }); cb.checked = p.islands.indexOf(e.id) >= 0;
    cb.addEventListener('change', () => { const i = p.islands.indexOf(e.id); if (cb.checked && i < 0) p.islands.push(e.id); if (!cb.checked && i >= 0) p.islands.splice(i, 1); save(); });
    card.appendChild(h('label', { class: 'chk', for: 'is-' + p.id + '-' + e.id }, cb, ' ' + (isl ? isl.data.title : e.id + ' (לא נטען)')));
  });

  const rm = h('input', { type: 'checkbox', id: 'rm-' + p.id }); rm.checked = !!p.settings.reduceMotion;
  rm.addEventListener('change', () => { p.settings.reduceMotion = rm.checked; save(); });
  card.appendChild(h('label', { class: 'chk', for: 'rm-' + p.id }, rm, ' פחות אנימציות'));

  // התקדמות באיים המשויכים: שאלות לחיזוק, ובאיים עם רמות – כרטיס המיומנויות
  const mine = p.islands.filter(id => ctx.content.islands[id]);
  if (mine.length) {
    const det = h('details', { class: 'sub prog-details' }, h('summary', { text: 'התקדמות באיים ושאלות לחיזוק' }));
    mine.forEach(id => {
      const isl = ctx.content.islands[id].data;
      const st = peek(p.id, id);
      det.appendChild(h('h3', { text: isl.title }));
      det.appendChild(h('p', { class: 'soft small', text: 'תחנות שהושלמו: ' + st.done + ' מתוך ' + isl.stations.length + ' · יהלומים: ' + st.gems + (st.trophy ? ' · האוצר נפתח' : '') }));
      if (isl.levels) det.appendChild(skillsCard(p.id, isl));
      det.appendChild(weakList(p.id, isl));
    });
    card.appendChild(det);
  }
  card.appendChild(practiceSection(ctx, p));

  // איפוס התקדמות – שתי לחיצות
  const reset = h('button', { type: 'button', class: 'link danger', text: 'איפוס ההתקדמות של הפרופיל' });
  let armed = false;
  reset.addEventListener('click', () => {
    if (!armed) { armed = true; reset.textContent = 'בטוחים? לחיצה נוספת תמחק יהלומים, כוכבים, התקדמות באיים ובמשחקי האימון של הפרופיל הזה'; return; }
    const D = store.get(); delete D.progress[p.id]; delete D.history[p.id]; store.save(); store.resetPracticeFor(p.id);
    reset.textContent = 'ההתקדמות אופסה'; armed = false;
  });
  card.appendChild(reset);
  card.appendChild(h('p', { class: 'soft small', text: 'יהלומים: ' + prog.gemCount(p.id) + ' · כוכבי אימון: ' + prog.starCount(p.id) }));
  return card;
}

// אי המספרים: לכל מיומנות – רמת התמיכה הנוכחית, הצלחות עצמאיות, והאם הקושי בסדר הפעולות או בחישוב.
const LVL = { learn: 'לומדים יחד', guided: 'מתרגלים עם ג׳רלד', solo: 'לבד' };
function skillsCard(pid, isl) {
  const plain = isl.skillsPlain; // אי בלי חישובים: בלי העמודות "סדר" ו"חישוב"
  const card = h('div', { class: 'card' }, h('h2', { text: 'מיומנויות' }),
    h('p', { class: 'soft', text: 'הרמה עולה לבד אחרי הצלחות עצמאיות, ויורדת כשצריך יותר עזרה.' + (plain ? '' : ' "סדר" – בחירת פעולה לא נכונה; "חישוב" – טעות בתוצאה של פעולה.') }));
  const tb = h('table', { class: 'skills' }, h('tr', {}, h('th', { text: 'תחנה' }), h('th', { text: 'רמה' }), h('th', { text: 'עצמאי' }), plain ? null : h('th', { text: 'סדר' }), plain ? null : h('th', { text: 'חישוב' })));
  const seen = {};
  isl.stations.forEach(s => {
    if (!s.skill || seen[s.skill]) return; seen[s.skill] = 1;
    const k = peekSkill(pid, isl.id, s.skill);
    tb.appendChild(h('tr', {}, h('td', { text: s.title }), h('td', { text: LVL[prog.levelOf(k.sup).level] }), h('td', { text: k.n ? k.ind + '/' + k.n : '–' }),
      plain ? null : h('td', { text: k.order ? String(k.order) : '–' }), plain ? null : h('td', { text: k.calc ? String(k.calc) : '–' })));
  });
  card.appendChild(tb);
  const f = prog.facts(pid);
  const hard = Object.keys(f).filter(x => f[x].n >= 2 && f[x].ok / f[x].n < 0.7).map(x => x.replace(/^mul:(\d+)x(\d+)$/, '$1×$2').replace(/^div:(\d+):(\d+)$/, '$1:$2'));
  if (hard.length) card.appendChild(h('p', { class: 'soft', text: 'עובדות שעוד דורשות חיזוק: ' + hard.slice(0, 12).join(' · ') }));
  return card;
}

// משחק עצמאי: בלי עריכת פרופילים. סיכום התקדמות, שאלות לחיזוק ואיפוס.
/** הערה להורה מתוך קובץ האי (parentNote) */
function noteCard(isl) { return h('div', { class: 'card' }, h('h2', { text: 'להורים: ' + isl.title }), h('p', { text: isl.parentNote })); }

function standalonePanel(main, ctx) {
  const isl = ctx.content.islands[ctx.app.island].data;
  const st = prog.islandState(ctx.pid, isl.id);
  main.appendChild(h('div', { class: 'parents-head' }, h('h1', { text: 'אזור הורים' }), h('button', { class: 'link', type: 'button', text: 'סיום ←', onclick: () => ctx.go('title') })));
  const sum = h('div', { class: 'card' }, h('h2', { text: isl.title }),
    h('p', { text: 'תחנות שהושלמו: ' + st.stationsDone.length + ' מתוך ' + isl.stations.length + (st.trophy ? ' · האתגר הגדול הושלם 🏆' : '') }),
    h('p', { text: 'יהלומים: ' + prog.gemCount(ctx.pid, isl.id) + ' · כוכבי אימון: ' + prog.starCount(ctx.pid) }));
  main.appendChild(sum);
  if (isl.parentNote) main.appendChild(noteCard(isl));
  if (isl.levels) main.appendChild(skillsCard(ctx.pid, isl));
  main.appendChild(h('div', { class: 'card' }, weakList(ctx.pid, isl)));
  const p = ctx.profile();
  const opt = h('div', { class: 'card' });
  const rm = h('input', { type: 'checkbox', id: 'rm-' + p.id }); rm.checked = !!p.settings.reduceMotion;
  rm.addEventListener('change', () => { p.settings.reduceMotion = rm.checked; store.save(); });
  opt.appendChild(h('label', { class: 'chk', for: 'rm-' + p.id }, rm, ' פחות אנימציות'));
  const reset = h('button', { type: 'button', class: 'link danger', id: 'reset', text: 'איפוס כל ההתקדמות במשחק הזה' });
  let armed = false;
  reset.addEventListener('click', () => {
    if (!armed) { armed = true; reset.textContent = 'בטוחים? לחיצה נוספת תמחק את כל ההתקדמות במכשיר הזה'; return; }
    const D = store.get(); delete D.progress[p.id]; delete D.history[p.id]; store.save();
    reset.textContent = 'ההתקדמות אופסה'; armed = false;
  });
  opt.appendChild(reset);
  main.appendChild(opt);
  main.appendChild(h('p', { class: 'soft small', text: 'ההתקדמות נשמרת רק במכשיר הזה. אין הרשמה, ושום מידע לא נשלח לשרת.' }));
}

/** קריאה בלבד: מצב האי לפרופיל, בלי ליצור רשומות חדשות בנתונים */
function peek(pid, iid) {
  const d = store.get(); const s = d.progress[pid] && d.progress[pid].islands && d.progress[pid].islands[iid];
  return { done: s ? (s.stationsDone || []).length : 0, gems: s ? Object.keys(s.gems || {}).length : 0, trophy: !!(s && s.trophy), weak: s ? Object.keys(s.weak || {}) : [] };
}
function peekSkill(pid, iid, key) {
  const d = store.get(); const s = d.progress[pid] && d.progress[pid].islands && d.progress[pid].islands[iid];
  const k = s && s.skills && s.skills[key];
  return k || { sup: prog.SUP_START, streak: 0, n: 0, ind: 0, order: 0, calc: 0 };
}
/** שאלות לחיזוק של פרופיל באי */
function weakList(pid, isl) {
  const weak = peek(pid, isl.id).weak;
  const box = h('div', {}, h('h4', { text: 'שאלות לחיזוק (' + weak.length + ')' }),
    h('p', { class: 'soft small', text: weak.length ? 'שאלות שהיה קשה לענות עליהן בלי עזרה. הן חוזרות ראשונות באתגר הגדול.' : 'אין כרגע שאלות לחיזוק.' }));
  const ul = h('ul', { class: 'review' });
  weak.forEach(k => {
    const parts = k.split('/'); const s = isl.stations.filter(x => x.id === parts[0])[0];
    const it = s && s.items.filter(x => x.id === parts[1])[0];
    if (it) ul.appendChild(h('li', {}, h('b', { text: s.title }), h('div', { text: it.type === 'gen' ? 'תרגילים מהתחנה הזאת (המספרים מתחלפים בכל פעם)' : (it.prompt || it.statement || it.sentence || it.title || '').replace(/\*\*/g, '') })));
  });
  box.appendChild(ul);
  return box;
}
