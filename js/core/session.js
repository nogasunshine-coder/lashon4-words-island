// session.js — לוגיקת סבב (תחנה / אימון / אתגר מסכם). לוגיקה טהורה, בלי DOM, כדי שאפשר לבדוק אותה ב-Node.
//
// הסבב נשמר במלואו אחרי כל שינוי, כולל עותק של כל שאלה בתור (item) ומצב הפעילות (state),
// כך ששאלה שנוצרה ממחולל, סדר התשובות ומה שכבר נוסה משוחזרים בדיוק אחרי יציאה.
//
// זרימה: שלב ראשי → סבב תיקון אחד (רק לשאלות שלא נפתרו עצמאית) → סיום.
// שאלה שגם בסבב התיקון לא נפתרה עצמאית עוברת לרשימת "לחיזוק". התחנה נסגרת בכל מקרה.
//
// options שמורים לעתיד (מצב מבחן): hints / immediateFeedback. כרגע תמיד true.

export const MODES = ['adventure', 'practice', 'finale'];

export function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

function clone(o) { return JSON.parse(JSON.stringify(o)); }

function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/**
 * תור לתחנה.
 * • בלי station.round (או round ≥ מספר השאלות): כל השאלות, בסדר המקורי.
 * • עם round: מאגר. בוחרים שאלה אחת מכל topic (כך כל החומר של התחנה מופיע בכל סבב מסע),
 *   ומשלימים עד round. עדיפות לשאלות שהופיעו פחות פעמים (opts.seen: {key: מספר הופעות}).
 *   במסע – לפי סדר התחנה (סדר הסיפור). באימון – סדר מעורבב.
 */
export function stationQueue(island, stationId, opts) {
  opts = opts || {};
  const rnd = opts.rnd || Math.random, seen = opts.seen || {};
  const st = island.stations.filter(s => s.id === stationId)[0];
  if (!st) throw new Error('תחנה לא קיימת: ' + stationId);
  let all = st.items.map((it, ix) => ({ it: it, ix: ix, key: st.id + '/' + it.id }));
  // opts.level (תחנה עם שלושה מצבים ומאגר): קודם מסננים לפי המצב, ואז מגרילים. learnRound = כמה שאלות קלות אחרי ההסבר.
  let lead = [], round = st.round;
  if (opts.level) {
    if (opts.level === 'learn') { lead = all.filter(e => e.it.type === 'story'); round = st.learnRound || round; }
    all = all.filter(e => e.it.type !== 'story' && (opts.level !== 'learn' || e.it.learn));
  }
  let chosen = all;
  if (round && round < all.length) {
    const fresh = list => shuffle(list, rnd).sort((a, b) => (seen[a.key] || 0) - (seen[b.key] || 0)); // פחות נראו – קודם
    const byTopic = {}, topics = [];
    all.forEach(e => { const t = e.it.topic || e.key; if (!byTopic[t]) { byTopic[t] = []; topics.push(t); } byTopic[t].push(e); });
    // שאלות עם fact: משתדלים שכל נושא יבחן ידע אחר, כדי שהסבב יכסה יותר חומר
    const facts = {};
    chosen = topics.map(t => { const l = fresh(byTopic[t]), e = l.filter(x => !x.it.fact || !facts[x.it.fact])[0] || l[0]; if (e.it.fact) facts[e.it.fact] = 1; return e; });
    if (opts.level && chosen.length > round) chosen = fresh(chosen).slice(0, round);
    const rest = fresh(all.filter(e => chosen.indexOf(e) < 0));
    chosen = chosen.concat(rest.slice(0, Math.max(0, round - chosen.length)));
  }
  chosen = opts.mode === 'practice' ? shuffle(chosen, rnd) : chosen.slice().sort((a, b) => a.ix - b.ix);
  return lead.concat(chosen).map(e => ({ key: e.key, station: st.id, item: clone(e.it), pass: 1, state: null }));
}

/**
 * שאלה אחרת על אותו ידע: פריט עם אותו fact (קודם מאותה תחנה, אחר כך מכל האי), שלא נמצא ב-used.
 * כך שאלה שהייתה קשה חוזרת בהקשר אחר. פריט בלי fact, או בלי חלופה – null, והשאלה חוזרת כמו שהיא.
 */
export function variantOf(island, key, used, rnd) {
  rnd = rnd || Math.random;
  const parts = key.split('/'), all = [];
  island.stations.forEach(st => st.items.forEach(it => { if (it.type !== 'story') all.push({ sid: st.id, it: it, key: st.id + '/' + it.id }); }));
  const me = all.filter(e => e.key === key)[0];
  if (!me || !me.it.fact) return null;
  const sibs = all.filter(e => e.it.fact === me.it.fact && e.key !== key && used.indexOf(e.it.id) < 0);
  const near = sibs.filter(e => e.sid === parts[0]), diff = near.filter(e => e.it.topic !== me.it.topic);
  const from = diff.length ? diff : near.length ? near : sibs;
  return from.length ? clone(from[Math.floor(rnd() * from.length)].it) : null;
}

/** תור לאתגר המסכם: קודם שאלות לחיזוק, ואז שאלות אקראיות מכל התחנות, עד count. */
export function finaleQueue(island, weak, count, rnd, opts) {
  rnd = rnd || Math.random; opts = opts || {};
  const all = [];
  island.stations.forEach(st => st.items.filter(it => it.type !== 'story').forEach(it => all.push({ key: st.id + '/' + it.id, station: st.id, item: it })));
  const w = all.filter(e => weak.indexOf(e.key) >= 0);
  let rest = shuffle(all.filter(e => weak.indexOf(e.key) < 0), rnd);
  if (opts.balance) {
    // אותו מזהה שאלה בשתי תחנות = אותה שאלה: לא פעמיים באותו אתגר
    const ids = {}; rest = rest.filter(e => { const dup = ids[e.item.id] || weak.some(k => k.split('/')[1] === e.item.id); ids[e.item.id] = 1; return !dup; });
    // תור מאוזן: שאלה מכל תחנה בתורה, בלי לחזור על אותו fact כל עוד אפשר
    const facts = {}, by = island.stations.map(st => rest.filter(e => e.station === st.id)), out = [];
    while (by.some(l => l.length)) by.forEach(l => { if (!l.length) return; let i = l.findIndex(e => !facts[e.item.fact]); if (i < 0) i = 0; const e = l.splice(i, 1)[0]; if (e.item.fact) facts[e.item.fact] = 1; out.push(e); });
    rest = out;
  }
  const pickW = shuffle(w, rnd).slice(0, count);
  const chosen = pickW.concat(rest.slice(0, Math.max(0, count - pickW.length)));
  const used = chosen.map(e => e.item.id);
  const mixed = opts.balance ? shuffle(chosen.slice(pickW.length), rnd) : null;
  return (mixed ? pickW.concat(mixed) : chosen).map((e, i) => {
    const v = i < pickW.length ? variantOf(island, e.key, used, rnd) : null; if (v) used.push(v.id);
    return { key: e.key, station: e.station, item: v || clone(e.item), pass: 1, state: null };
  });
}

export function newSession(o) {
  return {
    id: uid(), mode: o.mode, island: o.island, station: o.station || null,
    queue: o.queue, i: 0, phase: 'main', missed: [], results: {}, newGems: 0,
    options: { hints: true, immediateFeedback: true },
    startedAt: new Date().toISOString(), done: false
  };
}

export function current(s) { return s.queue[s.i] || null; }

/**
 * מסיים את השאלה הנוכחית ומקדם את הסבב.
 * outcome: independent | after-hint | after-reveal
 * variant(q) – לא חובה: שאלה חלופית לסבב התיקון (variantOf).
 * מחזיר { weakAdd:[], weakRemove:[], finished:boolean, enteredFix:boolean }
 */
export function complete(s, outcome, variant) {
  const e = current(s);
  const fx = { weakAdd: [], weakRemove: [], finished: false, enteredFix: false };
  if (!e) return fx;
  e.outcome = outcome;
  const firstPass = s.phase === 'main';
  s.results[e.key] = s.results[e.key] || [];
  s.results[e.key].push(outcome);
  if (s.mode === 'finale') {
    if (outcome === 'independent') fx.weakRemove.push(e.key); else fx.weakAdd.push(e.key);
  } else if (firstPass) {
    if (outcome === 'independent') fx.weakRemove.push(e.key);
    else s.missed.push(e.key);
  } else {
    // סבב התיקון
    if (outcome === 'independent') fx.weakRemove.push(e.key); else fx.weakAdd.push(e.key);
  }
  s.i++;
  if (s.i >= s.queue.length) {
    if (s.mode !== 'finale' && s.phase === 'main' && s.missed.length) {
      s.phase = 'fix';
      const again = s.queue.filter(q => s.missed.indexOf(q.key) >= 0 && q.pass === 1);
      // שאלה שנוצרה ממחולל חוזרת עם מספרים חדשים (מאותו מפרט). אחרי טעות חישוב – גם תרגיל על העובדה עצמה.
      again.forEach(q => s.queue.push({ key: q.key, station: q.station, item: (!q.spec && variant && variant(q)) || clone(q.spec || q.item), pass: 2, state: null }));
      s.queue.filter(q => q.pass === 1 && q.followSpec).forEach(q => s.queue.push({ key: q.key + '~f', station: q.station, item: clone(q.followSpec), pass: 2, state: null, follow: true }));
      fx.enteredFix = true;
    } else {
      s.done = true;
      fx.finished = true;
    }
  }
  return fx;
}

/** כמה שאלות יש בשלב הנוכחי, ואיפה אנחנו בו – לפס ההתקדמות. */
export function phaseProgress(s) {
  const inPhase = s.queue.filter(q => (s.phase === 'main' ? q.pass === 1 : q.pass === 2));
  const startIdx = s.phase === 'main' ? 0 : s.queue.findIndex(q => q.pass === 2);
  return { total: inPhase.length, index: Math.min(s.i - startIdx, inPhase.length) };
}
