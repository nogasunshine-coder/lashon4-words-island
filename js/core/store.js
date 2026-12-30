// store.js — אחסון מקומי, גרסאות סכמה ומיגרציות.
// כל נתוני הילדים נשמרים רק במכשיר (localStorage). שום דבר לא נשלח לשרת.
// כשל כתיבה (למשל חריגה ממגבלת האחסון) לא נבלע בשקט: הוא מדווח למאזינים, והממשק מציג הודעה.

export let KEY = 'li.v1';
/** משחק עצמאי שומר במפתח משלו, כדי לא להתערבב עם איי הלמידה או עם משחקים אחרים באותו דפדפן. */
export function configure(o) { if (o && typeof o.storageKey === 'string' && o.storageKey) KEY = o.storageKey; }
export const SCHEMA = 1;

// מיגרציות עתידיות: MIGRATIONS[n] ממירה נתונים מסכמה n לסכמה n+1.
const MIGRATIONS = {};

let data = null;
let readOnly = false;
let lastError = null;
const listeners = [];

export function defaults() {
  const p = (id, slot, grade, avatar, active, islands) => ({
    id: id, slot: slot, name: '', grade: grade, avatar: avatar, active: active,
    islands: islands, settings: { sound: true, reduceMotion: false }
  });
  return {
    schema: SCHEMA,
    createdAt: new Date().toISOString(),
    // מזהי פרופיל קבועים (p1..p3). השם, הכיתה והאוואטר נקבעים במכשיר באזור ההורים.
    profiles: [p('p1', 1, 3, 'a1', true, ['discovery', 'vaera', 'math3', 'shmuel']), p('p2', 2, 4, 'a2', true, []), p('p3', 3, 3, 'a3', false, [])],
    progress: {},
    history: {},
    imported: {}
  };
}

function storage() {
  try { return window.localStorage; } catch (e) { return null; }
}

export function load() {
  const ls = storage();
  let raw = null;
  try { raw = ls ? ls.getItem(KEY) : null; } catch (e) { report(e, 'read'); }
  if (!raw) { data = defaults(); return data; }
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
  if (!parsed || typeof parsed !== 'object' || typeof parsed.schema !== 'number') return broken(raw, 'הנתונים השמורים היו פגומים.');
  if (parsed.schema > SCHEMA) {
    // גרסה חדשה יותר של האפליקציה שמרה את הנתונים: לא כותבים עליהם.
    readOnly = true;
    report(new Error('הנתונים נשמרו בגרסה חדשה יותר. הם מוצגים בלי שמירה, כדי לא לפגוע בהם.'), 'newer');
    data = parsed;
    return data;
  }
  if (parsed.schema < SCHEMA) {
    if (!rescue(raw, 'pre-migrate')) return blocked(raw);
    let d = parsed;
    while (d.schema < SCHEMA) {
      const m = MIGRATIONS[d.schema];
      if (!m) break;
      d = m(d);
    }
    parsed = d;
  }
  // מבנה: מה שאפשר להשלים בלי לאבד מידע – משלימים; מבנה שבור – מטפלים כמו בנתונים פגומים
  const shape = checkShape(parsed);
  if (!shape.ok) return broken(raw, 'מבנה הנתונים השמורים לא תקין (' + shape.errors[0] + ').');
  data = repair(parsed);
  return data;
}

/** נתונים פגומים: קודם עותק הצלה. רק אם העותק נשמר – מתחילים מחדש. אחרת – קריאה בלבד, בלי לדרוס. */
function broken(raw, why) {
  if (!rescue(raw, 'corrupt')) return blocked(raw);
  data = defaults();
  report(new Error(why + ' נשמר עותק הצלה, והמשחק התחיל מחדש. אפשר לייצא את העותק או לשחזר ממנו באזור ההורים.'), 'corrupt');
  return data;
}
/** אי אפשר לשמור עותק הצלה (למשל האחסון מלא): לא כותבים כלום, כדי לא לדרוס את הנתונים המקוריים. */
function blocked(raw) {
  readOnly = true; blockedRaw = raw;
  data = defaults();
  report(new Error('הנתונים השמורים לא תקינים, ולא היה מקום לשמור עותק הצלה. כדי לא לאבד אותם, שום דבר לא נשמר עכשיו. באזור ההורים אפשר לייצא אותם ולפנות מקום.'), 'blocked');
  return data;
}

/** בדיקת המבנה הבסיסי של נתוני איי הלמידה. משמשת גם לשחזור מקובץ. */
export function checkShape(d) {
  const errors = [];
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { ok: false, errors: ['אין אובייקט נתונים'] };
  if (typeof d.schema !== 'number') errors.push('חסר מספר סכמה');
  else if (d.schema > SCHEMA) errors.push('הנתונים מגרסה חדשה יותר של המערכת');
  if (!Array.isArray(d.profiles)) errors.push('חסרה רשימת פרופילים');
  else {
    ['p1', 'p2', 'p3'].forEach(id => { if (!d.profiles.some(p => p && p.id === id)) errors.push('חסר פרופיל ' + id); });
    d.profiles.forEach((p, i) => { if (!p || typeof p !== 'object' || typeof p.id !== 'string') errors.push('פרופיל ' + (i + 1) + ' לא תקין'); });
  }
  if (d.progress !== undefined && (typeof d.progress !== 'object' || d.progress === null || Array.isArray(d.progress))) errors.push('שדה ההתקדמות לא תקין');
  if (d.history !== undefined && (typeof d.history !== 'object' || d.history === null || Array.isArray(d.history))) errors.push('שדה ההיסטוריה לא תקין');
  return { ok: !errors.length, errors: errors };
}
/** השלמת שדות חסרים מברירות המחדל – בלי לשנות אף ערך קיים. */
function repair(d) {
  const def = defaults();
  if (!d.progress) d.progress = {};
  if (!d.history) d.history = {};
  if (!d.imported) d.imported = {};
  d.profiles.forEach(p => {
    const dp = def.profiles.filter(x => x.id === p.id)[0];
    if (!Array.isArray(p.islands)) p.islands = [];
    if (!p.settings || typeof p.settings !== 'object') p.settings = { sound: true, reduceMotion: false };
    if (typeof p.slot !== 'number' && dp) p.slot = dp.slot;
    if (typeof p.name !== 'string') p.name = '';
    if (typeof p.active !== 'boolean') p.active = true;
    if (!p.avatar && dp) p.avatar = dp.avatar;
    if (typeof p.grade !== 'number' && dp) p.grade = dp.grade;
  });
  return d;
}

/** עותק הצלה. עותק זהה שכבר קיים לא נשמר שוב (כדי שרענון חוזר לא ימלא את האחסון). מחזיר true אם העותק קיים. */
function rescue(raw, why) {
  const ls = storage();
  if (!ls) return false;
  try {
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.indexOf('li.rescue.') === 0 && ls.getItem(k) === raw) return true; }
    ls.setItem('li.rescue.' + why + '.' + Date.now(), raw);
    return true;
  } catch (e) { return false; }
}
let blockedRaw = null;
/** הנתונים המקוריים כשהם נחסמו לכתיבה (לייצוא מאזור ההורים) */
export function blockedData() { return blockedRaw; }
/** עותקי ההצלה שנשמרו במכשיר */
export function rescues() {
  const ls = storage(); const out = [];
  if (!ls) return out;
  try { for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.indexOf('li.rescue.') === 0) out.push({ key: k, size: (ls.getItem(k) || '').length, time: +(k.split('.').pop()) || 0 }); } } catch (e) { /* אין גישה */ }
  return out.sort((a, b) => b.time - a.time);
}
export function rescueRaw(key) { const ls = storage(); try { return ls && key.indexOf('li.rescue.') === 0 ? ls.getItem(key) : null; } catch (e) { return null; } }
export function removeRescue(key) { const ls = storage(); try { if (ls && key.indexOf('li.rescue.') === 0) { ls.removeItem(key); return true; } } catch (e) { /* אין גישה */ } return false; }

// ----- גיבוי ושחזור (אזור ההורים) -----
// קובץ גיבוי = נתוני איי הלמידה + ההתקדמות במשחקי האימון (לכל פרופיל, וגם ההתקדמות המשותפת הישנה אם יש).
export const PRACTICE_KEYS = ['animal-explorer-v1', 'naso-review-v1', 'space-angles-clocks-v1', 'abct.v1'];
function isPracticeKey(k) { return PRACTICE_KEYS.some(b => k === b || (k.indexOf(b + '.p') === 0 && /^p[1-9]$/.test(k.slice(b.length + 1)))); }
export function practiceRaw(k) { const ls = storage(); try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } }
export function practiceKeysPresent() {
  const ls = storage(); const out = [];
  if (!ls) return out;
  try { for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && isPracticeKey(k)) out.push(k); } } catch (e) { /* אין גישה */ }
  return out.sort();
}
export function exportBundle(source) {
  const practice = {};
  practiceKeysPresent().forEach(k => { practice[k] = practiceRaw(k); });
  return { format: 'learning-islands-backup', version: 1, exportedAt: new Date().toISOString(), schema: SCHEMA, data: source || data, practice: practice };
}
/** בדיקת קובץ גיבוי לפני טעינה. לא משנה כלום. */
export function checkBundle(b) {
  const errors = [];
  if (!b || typeof b !== 'object' || b.format !== 'learning-islands-backup') return { ok: false, errors: ['זה לא קובץ גיבוי של איי הלמידה'] };
  const sh = checkShape(b.data); if (!sh.ok) sh.errors.forEach(e => errors.push(e));
  if (b.practice !== undefined && (typeof b.practice !== 'object' || b.practice === null)) errors.push('חלק משחקי האימון לא תקין');
  else Object.keys(b.practice || {}).forEach(k => { if (!isPracticeKey(k)) errors.push('מפתח לא מוכר: ' + k); else if (typeof b.practice[k] !== 'string') errors.push('ערך לא תקין: ' + k); });
  return { ok: !errors.length, errors: errors };
}
/** שחזור: קודם גיבוי מלא של המצב הנוכחי כעותק הצלה, ורק אחר כך כתיבה. */
export function restoreBundle(b) {
  const c = checkBundle(b); if (!c.ok) return { ok: false, errors: c.errors };
  if (readOnly && !blockedRaw) return { ok: false, errors: ['הנתונים במצב קריאה בלבד'] };
  const ls = storage(); if (!ls) return { ok: false, errors: ['האחסון לא זמין'] };
  let cur = null; try { cur = ls.getItem(KEY); } catch (e) { cur = null; }
  const before = JSON.stringify(exportBundle(cur ? safeParse(cur) : null));
  if (!rescue(before, 'before-restore')) return { ok: false, errors: ['אין מקום לשמור עותק של המצב הנוכחי לפני השחזור. לא שוחזר דבר.'] };
  try {
    ls.setItem(KEY, JSON.stringify(b.data));
    Object.keys(b.practice || {}).forEach(k => ls.setItem(k, b.practice[k]));
  } catch (e) { return { ok: false, errors: ['השחזור נכשל באמצע: ' + ((e && e.message) || e) + '. המצב הקודם שמור כעותק הצלה.'] }; }
  readOnly = false; blockedRaw = null; lastError = null; data = null;
  load(); emit({ ok: true });
  return { ok: true };
}
function safeParse(s) { try { return JSON.parse(s); } catch (e) { return s; } }
/** העתקת התקדמות משותפת ישנה במשחק אימון לפרופיל אחד. המקור נשאר. לא דורסת התקדמות קיימת של הפרופיל. */
export function copyPracticeToProfile(base, pid) {
  const ls = storage();
  if (!ls || PRACTICE_KEYS.indexOf(base) < 0 || !/^p[1-9]$/.test(pid)) return { ok: false, error: 'בקשה לא תקינה' };
  try {
    const src = ls.getItem(base); if (src === null) return { ok: false, error: 'אין התקדמות משותפת במשחק הזה' };
    if (ls.getItem(base + '.' + pid) !== null) return { ok: false, error: 'לפרופיל הזה כבר יש התקדמות במשחק. לא דורסים אותה.' };
    ls.setItem(base + '.' + pid, src);
    return { ok: true };
  } catch (e) { report(e, 'write'); return { ok: false, error: 'השמירה נכשלה' }; }
}
/** איפוס ההתקדמות של פרופיל אחד במשחקי האימון (רק המפתחות של הפרופיל; המשותף הישן לא נמחק). */
export function resetPracticeFor(pid) {
  const ls = storage(); if (!ls || !/^p[1-9]$/.test(pid)) return 0;
  let n = 0;
  PRACTICE_KEYS.forEach(b => { try { if (ls.getItem(b + '.' + pid) !== null) { ls.removeItem(b + '.' + pid); n++; } } catch (e) { /* אין גישה */ } });
  return n;
}

export function get() { return data || load(); }

export function save() {
  if (readOnly) return false;
  const ls = storage();
  if (!ls) { report(new Error('האחסון המקומי לא זמין בדפדפן הזה (אולי מצב גלישה פרטית).'), 'unavailable'); return false; }
  try {
    ls.setItem(KEY, JSON.stringify(data));
    if (lastError) { lastError = null; emit({ ok: true }); }
    return true;
  } catch (e) {
    const quota = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014);
    report(e, quota ? 'quota' : 'write');
    return false;
  }
}

function report(e, kind) {
  lastError = { kind: kind, message: (e && e.message) || String(e) };
  emit({ ok: false, error: lastError });
}

function emit(ev) { listeners.forEach(fn => { try { fn(ev); } catch (x) { /* ignore */ } }); }
export function onStatus(fn) { listeners.push(fn); }
export function status() { return { readOnly: readOnly, lastError: lastError }; }

// לבדיקות בלבד
export function _reset(d) { data = d || null; readOnly = false; lastError = null; blockedRaw = null; }
