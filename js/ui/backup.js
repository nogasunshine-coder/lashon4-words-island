// backup.js — אזור ההורים: גיבוי ושחזור, עותקי הצלה, והתקדמות משחקי האימון לפי פרופיל.
// הכול נשאר במכשיר. קובץ הגיבוי נוצר בדפדפן ואינו נשלח לשום מקום.
import { h, clear } from './dom.js';
import * as store from '../core/store.js';

const GAMES = { 'animal-explorer-v1': 'חוקרת בעלי החיים', 'naso-review-v1': 'מסע בפרשת נשא', 'space-angles-clocks-v1': 'משימה בחלל: זוויות ושעונים', 'abct.v1': 'ארץ האותיות' };
const profName = p => 'פרופיל ' + p.slot + (p.name ? ' – ' + p.name : '');

/** כרטיס "משחקי אימון" לפרופיל: מה שמור, והתקדמות משותפת ישנה שאפשר להעתיק אליו */
export function practiceSection(ctx, p) {
  const box = h('div', { class: 'sub' }, h('h3', { text: 'משחקי אימון' }));
  const keys = store.practiceKeysPresent();
  const ul = h('ul', { class: 'review' });
  store.PRACTICE_KEYS.forEach(b => {
    const has = keys.indexOf(b + '.' + p.id) >= 0;
    ul.appendChild(h('li', { text: GAMES[b] + ': ' + (has ? 'יש התקדמות שמורה' : 'עוד לא שיחקו') }));
  });
  box.appendChild(ul);
  return box;
}

/** התקדמות משותפת מגרסה קודמת (לפני ההפרדה לפי פרופיל). לא משויכת אוטומטית לאף ילד. */
export function legacyCard(ctx) {
  const keys = store.practiceKeysPresent().filter(k => store.PRACTICE_KEYS.indexOf(k) >= 0);
  if (!keys.length) return null;
  const d = store.get();
  const card = h('div', { class: 'card', id: 'legacy-practice' }, h('h2', { text: 'התקדמות משותפת ישנה במשחקי האימון' }),
    h('p', { class: 'soft', text: 'לפני ההפרדה לפי פרופיל, כל הילדים במכשיר שיחקו באותה התקדמות. היא נשמרה כמו שהיא ולא שויכה לאף ילד. אפשר להעתיק אותה לפרופיל אחד. המקור לא נמחק, והעתקה לא דורסת התקדמות שכבר קיימת בפרופיל.' }));
  keys.forEach(b => {
    const row = h('div', { class: 'legacy-row' }, h('b', { text: GAMES[b] }));
    const sel = h('select', { class: 'inp', 'aria-label': 'לאיזה פרופיל להעתיק את ' + GAMES[b] });
    sel.appendChild(h('option', { value: '', text: 'בחרו פרופיל…' }));
    d.profiles.forEach(p => sel.appendChild(h('option', { value: p.id, text: profName(p) })));
    const msg = h('p', { class: 'soft small', 'aria-live': 'polite' });
    const btn = h('button', { type: 'button', class: 'link', text: 'העתקה לפרופיל שנבחר', onclick: () => {
      if (!sel.value) { msg.textContent = 'בחרו פרופיל קודם.'; return; }
      const r = store.copyPracticeToProfile(b, sel.value);
      msg.textContent = r.ok ? 'הועתק. ההתקדמות המשותפת נשארה גם היא.' : r.error;
    } });
    row.appendChild(sel); row.appendChild(btn); row.appendChild(msg);
    card.appendChild(row);
  });
  return card;
}

/** גיבוי, שחזור ועותקי הצלה */
export function backupCard(ctx) {
  const card = h('div', { class: 'card', id: 'backup' }, h('h2', { text: 'גיבוי ושחזור' }),
    h('p', { class: 'soft', text: 'הגיבוי כולל את כל הפרופילים, ההתקדמות באיים ובמשחקי האימון. הוא נוצר במכשיר ולא נשלח לשום מקום. שמרו אותו במקום בטוח – יש בו את שמות הילדים.' }));
  const st = store.status();
  if (store.blockedData()) {
    card.appendChild(h('p', { class: 'warn-box', text: '⚠️ הנתונים השמורים לא תקינים ולא נשמר עותק הצלה (אין מקום). שום דבר לא נשמר עכשיו, כדי לא לדרוס אותם. ייצאו אותם כאן, ואז פנו מקום או שחזרו מגיבוי.' }));
    card.appendChild(exportButtons('הנתונים המקוריים', () => store.blockedData(), 'learning-islands-original'));
  }
  card.appendChild(exportButtons('גיבוי מלא', () => JSON.stringify(store.exportBundle(), null, 1), 'learning-islands-backup'));

  // שחזור
  const rs = h('div', { class: 'sub' }, h('h3', { text: 'שחזור מגיבוי' }),
    h('p', { class: 'soft small', text: 'בוחרים קובץ או מדביקים את הטקסט. לפני השחזור נבדק שהקובץ תקין, ומוצג מה יש בו. המצב הנוכחי נשמר קודם כעותק הצלה.' }));
  const file = h('input', { type: 'file', accept: '.json,application/json,text/plain', class: 'inp', 'aria-label': 'קובץ גיבוי' });
  const ta = h('textarea', { class: 'inp backup-text', rows: '3', placeholder: 'או הדביקו כאן את טקסט הגיבוי', 'aria-label': 'טקסט גיבוי' });
  const out = h('div', { 'aria-live': 'polite' });
  file.addEventListener('change', () => {
    const f = file.files && file.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => check(String(r.result)); r.onerror = () => show(['לא הצלחנו לקרוא את הקובץ']); r.readAsText(f);
  });
  const checkBtn = h('button', { type: 'button', class: 'link', text: 'בדיקת הטקסט שהודבק', onclick: () => check(ta.value) });
  function show(errors) { clear(out); out.appendChild(h('p', { class: 'warn-box', text: 'אי אפשר לשחזר: ' + errors.slice(0, 4).join(' · ') })); }
  function check(text) {
    let b = null; try { b = JSON.parse(text); } catch (e) { show(['הטקסט אינו JSON תקין']); return; }
    const c = store.checkBundle(b); if (!c.ok) { show(c.errors); return; }
    clear(out);
    out.appendChild(h('p', { text: 'הקובץ תקין. נוצר ב־' + String(b.exportedAt || '').slice(0, 10) + '.' }));
    const ul = h('ul', { class: 'review' });
    b.data.profiles.forEach(p => {
      const pr = (b.data.progress || {})[p.id] || {};
      const gems = Object.keys(pr.islands || {}).reduce((s, k) => s + Object.keys((pr.islands[k] || {}).gems || {}).length, 0);
      ul.appendChild(h('li', { text: profName(p) + ': ' + gems + ' יהלומים' + (p.active === false ? ' (לא פעיל)' : '') }));
    });
    ul.appendChild(h('li', { text: 'משחקי אימון: ' + Object.keys(b.practice || {}).length + ' רשומות' }));
    out.appendChild(ul);
    const go = h('button', { type: 'button', class: 'link danger', id: 'restore-go', text: 'שחזור – יחליף את ההתקדמות הנוכחית במכשיר', onclick: () => {
      const r = store.restoreBundle(b);
      clear(out);
      out.appendChild(h('p', { class: r.ok ? '' : 'warn-box', text: r.ok ? 'השחזור הושלם. המצב הקודם נשמר כעותק הצלה.' : r.errors.join(' · ') }));
      if (r.ok) setTimeout(() => ctx.go('profiles'), 900);
    } });
    out.appendChild(go);
  }
  rs.appendChild(file); rs.appendChild(ta); rs.appendChild(checkBtn); rs.appendChild(out);
  card.appendChild(rs);

  // עותקי הצלה
  const list = store.rescues();
  const rc = h('div', { class: 'sub', id: 'rescues' }, h('h3', { text: 'עותקי הצלה (' + list.length + ')' }),
    h('p', { class: 'soft small', text: 'נשמרים אוטומטית כשנתונים פגומים או לפני שחזור. אפשר לייצא אותם או למחוק אותם.' }));
  list.forEach(r => {
    const when = r.time ? new Date(r.time).toLocaleString('he-IL') : '';
    const kind = /before-restore/.test(r.key) ? 'לפני שחזור' : /pre-migrate/.test(r.key) ? 'לפני עדכון גרסה' : 'נתונים פגומים';
    const row = h('div', { class: 'legacy-row' }, h('b', { text: kind + ' · ' + when }));
    row.appendChild(exportButtons('', () => store.rescueRaw(r.key), 'learning-islands-rescue'));
    let armed = false;
    const del = h('button', { type: 'button', class: 'link danger', text: 'מחיקת העותק', onclick: () => {
      if (!armed) { armed = true; del.textContent = 'בטוחים? לחיצה נוספת תמחק את העותק'; return; }
      store.removeRescue(r.key); row.parentNode && row.parentNode.removeChild(row);
    } });
    row.appendChild(del);
    rc.appendChild(row);
  });
  card.appendChild(rc);
  if (st.readOnly && !store.blockedData()) card.appendChild(h('p', { class: 'soft small', text: 'הנתונים במצב קריאה בלבד (נשמרו בגרסה חדשה יותר).' }));
  return card;
}

/** הורדת קובץ, ובדפדפנים ישנים (Safari 12 באייפד) – גם הצגת הטקסט להעתקה */
function exportButtons(label, getText, name) {
  const wrap = h('div', { class: 'export-row' });
  const area = h('div');
  wrap.appendChild(h('button', { type: 'button', class: 'link', text: (label ? label + ': ' : '') + 'הורדת קובץ', onclick: () => {
    const text = getText() || '';
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = h('a', { href: url, download: name + '-' + new Date().toISOString().slice(0, 10) + '.json' });
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (e) { showText(); }
  } }));
  wrap.appendChild(h('button', { type: 'button', class: 'link', text: 'הצגה כטקסט להעתקה', onclick: showText }));
  wrap.appendChild(area);
  function showText() {
    clear(area);
    const t = h('textarea', { class: 'inp backup-text', rows: '4', readonly: 'readonly', 'aria-label': 'טקסט הגיבוי' }); t.value = getText() || '';
    area.appendChild(t); area.appendChild(h('p', { class: 'soft small', text: 'סמנו הכול, העתיקו ושמרו בפתק או בקובץ.' }));
    try { t.focus(); t.select(); } catch (e) { /* לא קריטי */ }
  }
  return wrap;
}
