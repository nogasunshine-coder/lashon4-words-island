// pronouns.mjs — נושא: כינויי הגוף. מקור: ספר הלשון, עמ' 77, 82, 83.
// המינוח לפי הספר: שם גוף = אני, אתה, היא… · כינוי גוף = מדבר, נוכח, נסתרת…
// כל השאלות נבנות מטבלה אחת (ROWS), כך שלא יכולה להיווצר סתירה בין שאלות.
export const AT = 'אַתְּ';
const R = (b, n, g, shem, kinui) => ({ b, n, g, shem, kinui, id: b + n + g });
export const ROWS = [
  R(1, 's', 'm', 'אני', 'מדבר'), R(1, 's', 'f', 'אני', 'מדברת'), R(1, 'p', 'm', 'אנחנו', 'מדברים'), R(1, 'p', 'f', 'אנחנו', 'מדברות'),
  R(2, 's', 'm', 'אתה', 'נוכח'), R(2, 's', 'f', AT, 'נוכחת'), R(2, 'p', 'm', 'אתם', 'נוכחים'), R(2, 'p', 'f', 'אתן', 'נוכחות'),
  R(3, 's', 'm', 'הוא', 'נסתר'), R(3, 's', 'f', 'היא', 'נסתרת'), R(3, 'p', 'm', 'הם', 'נסתרים'), R(3, 'p', 'f', 'הן', 'נסתרות')];
const ROMAN = { 1: 'I', 2: 'II', 3: 'III' }, WORD = { 1: 'ראשון', 2: 'שני', 3: 'שלישי' };
const NUM = { s: 'יחיד', p: 'רבים' }, GEN = { m: 'זכר', f: 'נקבה' };
const WHO = { 1: 'מי שמדבר על עצמו', 2: 'מי שמדברים אליו', 3: 'מי שמדברים עליו' };
export const row = id => ROWS.filter(r => r.id === id)[0];
const flip = (r, k) => row(k === 'g' ? r.b + r.n + (r.g === 'm' ? 'f' : 'm') : k === 'n' ? r.b + (r.n === 's' ? 'p' : 's') + r.g : (r.b % 3 + 1) + r.n + r.g);
export const pair = r => r.shem + ' – ' + r.kinui;
export const desc = r => 'גוף ' + ROMAN[r.b] + ', ' + NUM[r.n] + ', ' + GEN[r.g];
const descW = r => 'גוף ' + WORD[r.b] + ', ' + NUM[r.n] + ', ' + GEN[r.g];
const full = r => pair(r) + ': ' + desc(r) + '.';
const uniq = a => a.filter((x, i) => a.indexOf(x) === i);
const opts = a => uniq(a).map(t => ({ text: t }));
const H = r => ['גוף ' + ROMAN[r.b] + ' הוא ' + WHO[r.b] + '. חשבי: אחד או כמה? זכר או נקבה?',
  (r.n === 's' ? 'מדובר באחד' : 'מדובר בכמה') + ', ב' + GEN[r.g] + ', ובגוף ' + ROMAN[r.b] + '. הסתכלי על התשובה המנצנצת.'];
const base = (r, topic, kind, src) => ({ id: kind + '-' + r.id, topic, fact: r.id, source: src || 'worksheet', hints: H(r), explain: full(r) });

// ---------- שאלות לכל שורה ----------
const descToPair = r => Object.assign(base(r, 'desc', 'd'), { type: 'mc', prompt: 'איזה זוג מתאים לתיאור: **' + desc(r) + '**?', answer: pair(r), options: opts([r, flip(r, 'g'), flip(r, 'n'), flip(r, 'b')].map(pair)) });
const descToPair2 = r => Object.assign(base(r, 'desc', 'dw'), { type: 'mc', prompt: '**' + descW(r) + '** – מהו כינוי הגוף?', answer: r.kinui, options: opts([r, flip(r, 'g'), flip(r, 'n'), flip(r, 'b')].map(x => x.kinui)) });
const kinuiToDesc = r => Object.assign(base(r, 'reverse', 'r'), { type: 'mc', prompt: 'מהו התיאור של **' + r.kinui + '**?', answer: desc(r), options: opts([r, flip(r, 'g'), flip(r, 'n'), flip(r, 'b')].map(desc)) });
// אני / אנחנו בלי הקשר: שואלים רק על גוף ומספר, אף פעם לא על מין
const shemToDesc = r => {
  const a = Object.assign(base(r, 'reverse', 's'), { type: 'mc' });
  if (r.b !== 1) return Object.assign(a, { prompt: 'מהו התיאור של **' + r.shem + '**?', answer: desc(r), options: opts([r, flip(r, 'g'), flip(r, 'n'), flip(r, 'b')].map(desc)) });
  const d = x => 'גוף ' + ROMAN[x.b] + ', ' + NUM[x.n];
  return Object.assign(a, { prompt: 'באיזה גוף ובאיזה מספר המילה **' + r.shem + '**?', answer: d(r), options: opts([r, flip(r, 'n'), flip(r, 'b'), flip(flip(r, 'b'), 'n')].map(d)),
    hints: ['מי אומר **' + r.shem + '**? מישהו שמדבר על עצמו.', 'אחד אומר **אני**, וכמה יחד אומרים **אנחנו**.'], explain: r.shem + ' – גוף I, ' + NUM[r.n] + '. המילה מתאימה גם לזכר וגם לנקבה.' });
};
const fillKinui = r => Object.assign(base(r, 'complete', 'fk'), { type: 'fill', prompt: 'השלימי את כינוי הגוף', sentence: (r.b === 1 ? NUM[r.n] + ', ' + GEN[r.g] + ': ' : '') + r.shem + ' – ___', answer: r.kinui, words: uniq([r, flip(r, 'g'), flip(r, 'n'), flip(r, 'b')].map(x => x.kinui)) });
const fillShem = r => Object.assign(base(r, 'complete', 'fs'), { type: 'fill', prompt: 'השלימי את שם הגוף', sentence: '___ – ' + r.kinui, answer: r.shem, words: uniq([r, flip(r, 'n'), flip(r, 'b'), flip(flip(r, 'b'), 'n'), flip(r, 'g')].map(x => x.shem)).slice(0, 4) });

// ---------- שיחות: דמויות קיימות. בנות: a1 a5 a7 a8 · בנים: a2 a3 a4 a6 ----------
const S = (groups, lines, caption) => ({ groups: groups.map(g => (typeof g === 'string' ? { who: g.split(' ') } : g)), lines: lines.map(l => (typeof l === 'string' ? { by: 0, say: l } : l)), caption });
const P = who => ({ who: who.split(' '), point: true });
const TALK = {
  '1sm': [S(['a2'], ['**אני** אוהב לצייר.'], 'ילד מדבר על עצמו'), S(['a4', 'a7'], ['**אני** הכנתי עוגה.'], 'ילד מספר לילדה על עצמו')],
  '1sf': [S(['a5'], ['**אני** קוראת ספר.'], 'ילדה מדברת על עצמה'), S(['a1', 'a3'], ['**אני** הבאתי כדור.'], 'ילדה מספרת לילד על עצמה')],
  '1pm': [S(['a2 a3'], ['**אנחנו** בונים מגדל.'], 'שני ילדים מדברים על עצמם'), S(['a4 a6', 'a8'], ['**אנחנו** ניצחנו במשחק!'], 'שני ילדים מספרים לילדה על עצמם')],
  '1pf': [S(['a1 a7'], ['**אנחנו** שרות במקהלה.'], 'שתי ילדות מדברות על עצמן'), S(['a5 a8', 'a2'], ['**אנחנו** ציירנו שלט.'], 'שתי ילדות מספרות לילד על עצמן')],
  '2sm': [S(['a1', P('a3')], ['**אתה** רוצה לשחק?'], 'ילדה מדברת אל ילד'), S(['a6', P('a4')], ['**אתה** רץ מהר!'], 'ילד מדבר אל ילד')],
  '2sf': [S(['a2', P('a8')], ['**' + AT + '** מציירת יפה!'], 'ילד מדבר אל ילדה'), S(['a5', P('a7')], ['**' + AT + '** באה איתי?'], 'ילדה מדברת אל ילדה')],
  '2pm': [S(['a7', P('a2 a6')], ['**אתם** מוכנים לטיול?'], 'ילדה מדברת אל שני ילדים'), S(['a3', P('a4 a2')], ['**אתם** שרים נפלא!'], 'ילד מדבר אל שני ילדים')],
  '2pf': [S(['a4', P('a1 a5')], ['**אתן** רצות מהר!'], 'ילד מדבר אל שתי ילדות'), S(['a8', P('a7 a1')], ['**אתן** באות למסיבה?'], 'ילדה מדברת אל שתי ילדות')],
  '3sm': [S(['a1', 'a8', P('a2')], ['**הוא** בנה ארמון בחול.'], 'ילדה מספרת לחברתה על ילד שעומד לידן'), S(['a3', 'a5', P('a6')], ['**הוא** יודע לנגן.'], 'ילד מספר לילדה על ילד אחר')],
  '3sf': [S(['a7', 'a4', P('a5')], ['**היא** ציירה ציור יפה.'], 'ילדה מספרת לילד על ילדה שעומדת לידם'), S(['a2', 'a3', P('a1')], ['**היא** הביאה כדור.'], 'ילד מספר לחברו על ילדה')],
  '3pm': [S(['a5', 'a7', P('a3 a4')], ['**הם** משחקים בכדור.'], 'ילדה מספרת לחברתה על שני ילדים'), S(['a6', 'a1', P('a2 a3')], ['**הם** הכינו סלט.'], 'ילד מספר לילדה על שני ילדים')],
  '3pf': [S(['a2', 'a6', P('a7 a8')], ['**הן** רוקדות יפה.'], 'ילד מספר לחברו על שתי ילדות'), S(['a5', 'a4', P('a1 a8')], ['**הן** קראו ספר.'], 'ילדה מספרת לילד על שתי ילדות')]
};
// בלי שם גוף בבועה: מסיקים מהמצב
const PLAIN = {
  '2sm': S(['a5', P('a2')], ['בוא לשחק איתי!'], 'ילדה מדברת אל ילד'), '2sf': S(['a4', P('a1')], ['בואי לשחק איתי!'], 'ילד מדבר אל ילדה'),
  '2pm': S(['a8', P('a3 a6')], ['ילדים, בואו לאכול!'], 'ילדה מדברת אל שני ילדים'), '2pf': S(['a6', P('a5 a7')], ['ילדות, בואו לאכול!'], 'ילד מדבר אל שתי ילדות'),
  '3sm': S(['a8', 'a1', P('a4')], ['הילד הזה רץ מהר!'], 'ילדה מספרת לחברתה על ילד'), '3sf': S(['a3', 'a6', P('a7')], ['הילדה הזאת מספרת בדיחות.'], 'ילד מספר לחברו על ילדה'),
  '3pm': S(['a1', 'a5', P('a2 a4')], ['הילדים האלה גרים לידי.'], 'ילדה מספרת לחברתה על שני ילדים'), '3pf': S(['a4', 'a3', P('a8 a5')], ['הילדות האלה גרות לידי.'], 'ילד מספר לחברו על שתי ילדות')
};
const hTalk = r => ['מי מדבר, אל מי מדברים, ועל מי מדברים? הסתכלי בתמונה.', 'המילה המודגשת היא על ' + WHO[r.b] + ', ולכן זה גוף ' + ROMAN[r.b] + '. עכשיו בדקי: אחד או כמה? זכר או נקבה?'];
const talkKinui = (r, i) => Object.assign(base(r, 'talk', 't' + (i + 1), 'extension'), { type: 'mc', scene: TALK[r.id][i], prompt: 'מהו כינוי הגוף של המילה **' + r.shem + '** בבועה?', answer: r.kinui, options: opts([r, flip(r, 'g'), flip(r, 'n'), flip(r, 'b')].map(x => x.kinui)), hints: hTalk(r) });
const talkDesc = (r, i) => Object.assign(base(r, 'talk', 'td' + (i + 1), 'extension'), { type: 'mc', scene: TALK[r.id][i], prompt: 'מהו התיאור של המילה **' + r.shem + '** בבועה?', answer: desc(r), options: opts([r, flip(r, 'g'), flip(r, 'n'), flip(r, 'b')].map(desc)), hints: hTalk(r) });
const plain = r => Object.assign(base(r, 'talk', 'p', 'extension'), { type: 'mc', scene: PLAIN[r.id], prompt: r.b === 2 ? '**אל מי** מדברים? בחרי שם גוף וכינוי גוף.' : '**על מי** מדברים? בחרי שם גוף וכינוי גוף.', answer: pair(r), options: opts([r, flip(r, 'g'), flip(r, 'n'), flip(r, 'b')].map(pair)),
  hints: ['היד מצביעה על ' + WHO[r.b] + '.', 'גוף ' + ROMAN[r.b] + ': ' + WHO[r.b] + '. כמה הם? זכר או נקבה?'] });

// ---------- קבוצות ----------
const HOWM = 'לחצי על כרטיס מימין, ואז על המתאים לו משמאל';
const matchPairs = b => ({ id: 'm-pairs', topic: 'group', fact: 'set' + b, source: 'worksheet', type: 'match', sameOk: true, how: HOWM, noRef: true, prompt: 'חברי כל שם גוף לכינוי הגוף שלו',
  pairs: ROWS.filter(r => r.b === b).map(r => ({ left: r.shem, right: r.kinui })), hints: [b === 1 ? '**אני** – אחד או אחת. **אנחנו** – כמה.' : 'בדקי: אחד או כמה? זכר או נקבה?', 'חפשי את הכרטיס המנצנץ.'], explain: b === 1 ? 'גם מדבר וגם מדברת אומרים **אני**. גם מדברים וגם מדברות אומרים **אנחנו**.' : ROWS.filter(r => r.b === b).map(pair).join(' · ') });
const matchDesc = b => ({ id: 'm-desc', topic: 'group', fact: 'set' + b, source: 'worksheet', type: 'match', how: HOWM, noRef: true, prompt: 'גוף ' + ROMAN[b] + ': חברי כל תיאור לכינוי הגוף',
  pairs: ROWS.filter(r => r.b === b).map(r => ({ left: NUM[r.n] + ', ' + GEN[r.g], right: r.kinui })), hints: ['הסוף של המילה עוזר: ־ים לרבים זכר, ־ות לרבים נקבה.', 'חפשי את הכרטיס המנצנץ.'], explain: ROWS.filter(r => r.b === b).map(pair).join(' · ') });
const miniTable = b => { const rs = ROWS.filter(r => r.b === b);
  return { id: 'tb-mini', topic: 'group', fact: 'set' + b, source: 'worksheet', type: 'table', noRef: true, prompt: 'השלימי את הטבלה של גוף ' + ROMAN[b], corner: '', cols: ['שם גוף', 'כינוי גוף'],
    rows: rs.map((r, i) => ({ label: NUM[r.n] + ' ' + GEN[r.g], cells: i % 2 ? [{ a: r.shem }, { a: r.kinui }] : [r.shem, { a: r.kinui }] })), words: uniq(rs.filter((r, i) => i % 2).map(r => r.shem).concat(rs.map(r => r.kinui))),
    hints: ['הסתכלי על שם השורה: אחד או כמה? זכר או נקבה?', 'המילה המתאימה מנצנצת.'], explain: b === 1 ? '**אני** ו**אנחנו** מופיעים גם בשורות של זכר וגם בשורות של נקבה.' : rs.map(pair).join(' · ') }; };
const COLS = ['יחיד\nזכר', 'יחיד\nנקבה', 'רבים\nזכר', 'רבים\nנקבה'].map(x => x.replace('\n', ' '));
const COMB = ['sm', 'sf', 'pm', 'pf'];
const bigTable = (id, key, holes, prompt) => { const words = [];
  const rows = [1, 2, 3].map(b => ({ label: 'גוף ' + ROMAN[b], cells: COMB.map(c => { const v = row(b + c)[key]; if (holes.indexOf(b + c) < 0) return v; words.push(v); return { a: v }; }) }));
  return { id, topic: 'table', fact: 'table', source: 'worksheet', type: 'table', noRef: true, prompt, corner: '', cols: COLS, rows, words: uniq(words), hints: ['בדקי את השורה (איזה גוף?) ואת העמודה (כמה? זכר או נקבה?).', 'המילה המתאימה מנצנצת.'], explain: 'השלמת את טבלת הגופים!' }; };

// ---------- תיקון טעויות: התיאור נתון כנכון, ולכן יש טעות אחת בלבד ----------
const fix = (r, where, wrong) => { const w = where === 'kinui' ? wrong.kinui : wrong.shem, good = r[where];
  return { id: 'fx-' + r.id + (where === 'shem' ? 's' : ''), topic: 'fix', fact: r.id, source: 'extension', type: 'fixit', prompt: 'ג׳רלד התבלבל! התיאור נכון, אבל מילה אחת שגויה.',
    parts: [{ t: desc(r), lock: true }, { t: where === 'shem' ? w : r.shem }, { t: where === 'kinui' ? w : r.kinui }], bad: where === 'shem' ? 1 : 2, answer: good,
    options: uniq([good].concat([flip(r, 'g'), flip(r, 'n'), flip(r, 'b'), flip(flip(r, 'b'), 'n')].map(x => x[where])).filter(x => x !== w)).slice(0, 4),
    hints: ['קראי שוב את התיאור: גוף ' + ROMAN[r.b] + ' הוא ' + WHO[r.b] + '. איזו מילה לא מתאימה?', 'בדקי גם אם זה אחד או כמה, ואם זה זכר או נקבה.'], explain: full(r) }; };

// ---------- שאלות מיוחדות לכל גוף ----------
const X = (id, topic, fact, o) => Object.assign({ id, topic, fact, source: 'extension' }, o);
const BOTH = 'אפשר גם זכר וגם נקבה';
const both = (w, k1, k2) => [
  X('b-' + (w === 'אני' ? 'ani' : 'anahnu'), 'special', 'both', { type: 'mc', learn: w === 'אני', prompt: 'כתוב רק: **' + w + '**. זכר או נקבה?', answer: BOTH, options: opts(['רק זכר', 'רק נקבה', BOTH]), hints: ['מי יכול לומר **' + w + '**? בנים? בנות?', 'גם בנים וגם בנות אומרים **' + w + '**.'], explain: 'לא יודעים מי אומר **' + w + '**, ולכן גם **' + k1 + '** וגם **' + k2 + '** נכונים.' }),
  X('ba-' + (w === 'אני' ? 'ani' : 'anahnu'), 'special', 'both', { type: 'fill', prompt: 'השלימי כינוי גוף מתאים. יש כאן יותר מתשובה נכונה אחת!', sentence: w + ' – ___', answer: k1, accept: [k2], words: w === 'אני' ? [k1, k2, 'נוכח', 'נסתרת'] : [k1, k2, 'נוכחים', 'נסתרות'], hints: ['**' + w + '** – מי שמדבר על עצמו. זה גוף I.', 'שתי המילים המנצנצות נכונות.'], explain: 'גם **' + k1 + '** וגם **' + k2 + '** נכונים, כי **' + w + '** מתאים לזכר ולנקבה.' })];
const SPECIAL = {
  1: both('אני', 'מדבר', 'מדברת').concat(both('אנחנו', 'מדברים', 'מדברות'), [
    X('b-only', 'special', 'both', { type: 'tf', statement: 'המילה **אנחנו** מתאימה רק לבנים.', answer: false, hints: ['מה אומרות שתי ילדות שמדברות על עצמן?'], explain: 'גם בנות אומרות **אנחנו**. הכינוי שלהן: **מדברות**.' }),
    X('b-girl', 'special', 'both', { type: 'tf', learn: true, scene: S(['a8', 'a6'], ['**אני** אוהבת גלידה.'], 'ילדה מספרת לילד על עצמה'), statement: 'כאן רואים מי מדבר, ולכן אפשר לדעת: **מדברת**.', answer: true, hints: ['מי מדבר בתמונה – ילד או ילדה?'], explain: 'בתמונה מדברת ילדה, ולכן כינוי הגוף הוא **מדברת**.' })]),
  2: [X('w-when', 'special', 'when2', { type: 'mc', learn: true, prompt: 'מתי משתמשים בגוף שני?', answer: 'כשמדברים אל מישהו', options: opts(['כשמדברים אל מישהו', 'כשמדברים על מישהו', 'כשמדברים על עצמנו']), hints: ['חשבי על המילה **אתה**. מתי אומרים אותה?', '**אתה** – כשמדברים אליו.'], explain: 'גוף שני (II) – מי שמדברים אליו: אתה, ' + AT + ', אתם, אתן.' }),
    X('w-tf', 'special', 'when2', { type: 'tf', statement: 'כשאומרים **אתן**, מדברים אל כמה בנות.', answer: true, hints: ['**אתן** מסתיימת בנו״ן, כמו **הן**.'], explain: 'אתן – נוכחות: גוף II, רבים, נקבה.' }),
    X('w-diff', 'special', 'when2', { type: 'mc', prompt: 'מה ההבדל בין **אתם** ל**אתן**?', answer: 'זכר ונקבה', options: opts(['זכר ונקבה', 'יחיד ורבים', 'גוף שני וגוף שלישי']), hints: ['שתי המילים הן על כמה אנשים שמדברים אליהם.', '**אתם** – אל בנים. **אתן** – אל בנות.'], explain: 'אתם – נוכחים (זכר). אתן – נוכחות (נקבה). שתיהן גוף II, רבים.' }),
    X('w-who', 'special', 'when2', { type: 'tf', scene: S(['a4', P('a8')], ['**' + AT + '** יודעת לנגן?'], 'ילד מדבר אל ילדה'), statement: 'המילה **' + AT + '** בבועה היא על מי ש**מדבר**.', answer: false, hints: ['אל מי הילד מדבר?'], explain: 'הילד מדבר **אל** הילדה. היא גוף שני: נוכחת.' })],
  3: [X('o-when', 'special', 'room', { type: 'mc', learn: true, prompt: 'מתי משתמשים בגוף שלישי?', answer: 'כשמדברים על מישהו', options: opts(['כשמדברים על מישהו', 'כשמדברים אל מישהו', 'רק כשהוא לא נמצא בחדר']), hints: ['חשבי על המילה **הוא**. מתי אומרים אותה?', 'לא חשוב איפה הוא נמצא. חשוב שמדברים **עליו**.'], explain: 'גוף שלישי (III) – מי שמדברים **עליו**, גם אם הוא נמצא בחדר.' }),
    X('o-room', 'special', 'room', { type: 'tf', learn: true, scene: S(['a4', 'a2', P('a8')], ['**היא** ניצחה במשחק!'], 'שני ילדים מדברים על ילדה, והיא עומדת לידם'), statement: 'הילדה עומדת לידם, ולכן היא גוף שני.', answer: false, hints: ['מדברים **אליה** או **עליה**?'], explain: 'מדברים **עליה** ולא אליה, ולכן היא גוף שלישי: היא – נסתרת.' }),
    X('o-near', 'special', 'room', { type: 'tf', statement: 'אפשר לומר **הוא** גם על ילד שנמצא איתנו בחדר.', answer: true, hints: ['מה חשוב: איפה הילד נמצא, או אם מדברים עליו?'], explain: 'נסתר הוא מי שמדברים **עליו**, גם אם הוא ממש לידנו.' }),
    X('o-turn', 'special', 'room', { type: 'mc', scene: S(['a1', 'a5', P('a3')], ['**הוא** שר יפה.'], 'ילדה מספרת לחברתה על ילד שעומד לידן'), prompt: 'עכשיו הילדה פונה **אל הילד עצמו**. מה תאמר?', answer: 'אתה שר יפה', options: opts(['אתה שר יפה', 'הוא שר יפה', 'אני שר יפה']), hints: ['עכשיו מדברים **אליו**, לא עליו.', 'כשמדברים אל ילד אומרים **אתה**.'], explain: 'אותו ילד: כשמדברים עליו – הוא (נסתר). כשמדברים אליו – אתה (נוכח).' })]
};

// ---------- הסברים ----------
const W1 = { 'שם גוף': 'מילה כמו אני, אתה, היא, הם.', 'כינוי גוף': 'השם שנותנים לגוף: מדבר, נוכחת, נסתרים.' };
const cell = r => r.shem + '\n' + r.kinui;
export const TABLE = { corner: '', cols: COLS, rows: [1, 2, 3].map(b => ({ label: 'גוף ' + ROMAN[b], cells: COMB.map(c => cell(row(b + c))) })) };
const tag = (g, t) => Object.assign({}, typeof g === 'string' ? { who: g.split(' ') } : g, { tag: t });
const STORY = {
  1: { title: 'גוף ראשון (I) – מי שמדבר', words: W1, paras: [
    { t: 'כשמישהו מדבר **על עצמו**, הוא אומר **אני**. זה גוף ראשון. **אני** הוא [[שם גוף]], ו**מדבר** הוא [[כינוי גוף]].', scene: S([tag('a2', 'מדבר')], ['**אני** אוהב לצייר.'], 'ילד מדבר על עצמו') },
    { t: 'גם ילדה אומרת **אני**! שם הגוף זהה, אבל כינוי הגוף משתנה: **מדברת**.', scene: S([tag('a5', 'מדברת')], ['**אני** אוהבת לצייר.'], 'ילדה מדברת על עצמה') },
    { t: 'כשכמה ילדים מדברים על עצמם, הם אומרים **אנחנו**. בנים הם **מדברים**, ובנות הן **מדברות**.', scene: S([tag('a3 a4', 'מדברים'), tag('a1 a7', 'מדברות')], [{ by: 0, say: '**אנחנו** בונים מגדל.' }, { by: 1, say: '**אנחנו** בונות מגדל.' }], 'שני ילדים מדברים על עצמם, ושתי ילדות מדברות על עצמן') },
    { t: 'שימי לב: **אני** ו**אנחנו** מתאימים גם לזכר וגם לנקבה. אם לא יודעים מי מדבר, שתי האפשרויות נכונות.' }] },
  2: { title: 'גוף שני (II) – מי שמדברים אליו', words: W1, paras: [
    { t: 'כשמדברים **אל** ילד, אומרים לו **אתה**. הוא ה**נוכח**.', scene: S(['a1', tag(P('a3'), 'נוכח')], ['**אתה** רוצה לשחק?'], 'ילדה מדברת אל ילד') },
    { t: 'כשמדברים **אל** ילדה, אומרים לה **' + AT + '**. היא ה**נוכחת**.', scene: S(['a2', tag(P('a8'), 'נוכחת')], ['**' + AT + '** רוצה לשחק?'], 'ילד מדבר אל ילדה') },
    { t: 'אל כמה בנים אומרים **אתם** – **נוכחים**.', scene: S(['a7', tag(P('a2 a6'), 'נוכחים')], ['**אתם** רוצים לשחק?'], 'ילדה מדברת אל שני ילדים') },
    { t: 'אל כמה בנות אומרים **אתן** – **נוכחות**.', scene: S(['a4', tag(P('a1 a5'), 'נוכחות')], ['**אתן** רוצות לשחק?'], 'ילד מדבר אל שתי ילדות') }] },
  3: { title: 'גוף שלישי (III) – מי שמדברים עליו', words: W1, paras: [
    { t: 'כשמדברים **על** ילד, אומרים **הוא** – **נסתר**. על ילדה אומרים **היא** – **נסתרת**.', scene: S(['a7', 'a4', tag(P('a5'), 'נסתרת')], ['**היא** ציירה ציור יפה.'], 'ילדה מספרת לילד על ילדה אחרת') },
    { t: 'הסתכלי בתמונה: הילדה עומדת ממש לידם! היא **נסתרת** כי מדברים **עליה**, ולא אליה. זה לא קשור למקום שבו היא נמצאת.' },
    { t: 'על כמה בנים אומרים **הם** – **נסתרים**.', scene: S(['a5', 'a7', tag(P('a3 a4'), 'נסתרים')], ['**הם** משחקים בכדור.'], 'ילדה מספרת לחברתה על שני ילדים') },
    { t: 'על כמה בנות אומרים **הן** – **נסתרות**.', scene: S(['a2', 'a6', tag(P('a7 a8'), 'נסתרות')], ['**הן** משחקות בכדור.'], 'ילד מספר לחברו על שתי ילדות') }] },
  4: { title: 'איך מגלים את הגוף?', words: W1, paras: [
    { t: 'בלשית טובה שואלת שלוש שאלות: **1.** מדבר על עצמו, מדברים אליו או מדברים עליו? **2.** אחד או כמה? **3.** זכר או נקבה?' },
    { t: 'אותה ילדה יכולה להיות בכל הגופים! כשהיא מדברת על עצמה – **אני**. כשמדברים אליה – **' + AT + '**.', scene: S(['a5', 'a2'], [{ by: 0, say: '**אני** הכנתי עוגה!' }, { by: 1, say: '**' + AT + '** אופה נהדר!' }], 'ילדה וילד משוחחים') },
    { t: 'וכשהילד מספר עליה לחבר – **היא**.', scene: S(['a2', 'a4', P('a5')], ['**היא** הכינה עוגה.'], 'הילד מספר לחברו על הילדה') },
    { t: 'וזאת כל הטבלה:', table: TABLE }] }
};

// ---------- תחנות ----------
const LEARN = { d: 1, fk: 1 };
const single = b => {
  const rs = ROWS.filter(r => r.b === b), it = [];
  it.push(matchPairs(b), matchDesc(b), miniTable(b));
  rs.forEach(r => { it.push(talkKinui(r, 0), talkDesc(r, 1)); if (PLAIN[r.id]) it.push(plain(r)); });
  rs.forEach(r => it.push(descToPair(r), descToPair2(r)));
  rs.forEach((r, i) => { it.push(kinuiToDesc(r)); if (b !== 1 || i % 2 === 0) it.push(shemToDesc(r)); });
  rs.forEach(r => it.push(fillKinui(r), fillShem(r)));
  it.push.apply(it, SPECIAL[b]);
  it.forEach(x => { const k = x.id.split('-')[0]; if (LEARN[k] || k === 't1') x.learn = true; });
  return it;
};
// צבע לכל תחנה, כמו הבתים במפה. הצבע מלווה את השם ואת המספר, ולא מחליף אותם.
const TINT = { 1: { wood: '#E8443A', 'wood-d': '#AE2A24' }, 2: { wood: '#1D6FE0', 'wood-d': '#134C9E' }, 3: { wood: '#8A3FC4', 'wood-d': '#5F2790' }, 4: { wood: '#0C8C8C', 'wood-d': '#075F61' } };
const st = (id, title, emoji, about, pos, n, items) => {
  const story = STORY[n];
  return { id, title, emoji, skill: id, about, pos, round: n === 4 ? 8 : 6, learnRound: 3, colors: TINT[n], story, items: [{ id: 'story', type: 'story', topic: 'story', title: story.title, story }].concat(items) };
};
const sortItems = (key, rs, cat) => uniq(rs.map(r => r[key])).map(t => ({ text: t, category: cat(rs.filter(r => r[key] === t)[0]) }));
const bodies = [1, 2, 3].map(b => ({ id: 'b' + b, label: 'גוף ' + ROMAN[b] }));
const pickRows = ids => ids.map(row);
const detective = () => {
  const it = [
    X('so-shem', 'sort', 'sort', { source: 'worksheet', type: 'sort', noRef: true, showPlaced: true, prompt: 'מייני את שמות הגוף לפי הגוף', categories: bodies, items: sortItems('shem', pickRows(['1sm', '1pm', '2sm', '2sf', '2pf', '3sf', '3pm', '3pf']), r => 'b' + r.b), hints: ['מדבר על עצמו – I. מדברים אליו – II. מדברים עליו – III.', 'הקבוצה הנכונה מנצנצת.'] }),
    X('so-kinui', 'sort', 'sort', { source: 'worksheet', type: 'sort', noRef: true, showPlaced: true, prompt: 'מייני את כינויי הגוף לפי הגוף', categories: bodies, items: sortItems('kinui', pickRows(['1sf', '1pm', '1pf', '2sm', '2pm', '2pf', '3sm', '3sf', '3pf']), r => 'b' + r.b), hints: ['מדבר על עצמו – I. נוכח: מדברים אליו – II. נסתר: מדברים עליו – III.', 'הקבוצה הנכונה מנצנצת.'] }),
    X('so-gn', 'sort', 'sort', { source: 'worksheet', type: 'sort', learn: true, showPlaced: true, prompt: 'מייני: יחיד או רבים? זכר או נקבה?', categories: COMB.map(c => ({ id: c, label: NUM[c[0]] + ' ' + GEN[c[1]] })), items: sortItems('kinui', pickRows(['1sm', '1pf', '2sf', '2pm', '3sf', '3pf', '3pm', '2sm']), r => r.n + r.g), hints: ['הסתכלי על סוף המילה: ־ים או ־ות?', 'הקבוצה הנכונה מנצנצת.'] }),
    bigTable('tb-shem', 'shem', ['1sf', '1pm', '2sf', '2pf', '3sm', '3pf'], 'השלימי את שמות הגוף בטבלה'),
    bigTable('tb-kinui', 'kinui', ['1sm', '1pf', '2sm', '2pm', '3sf', '3pm'], 'השלימי את כינויי הגוף בטבלה'),
    X('c-same', 'chat', 'chat', { type: 'mc', learn: true, scene: S(['a5', 'a2'], [{ by: 0, say: '**אני** הכנתי עוגה!' }, { by: 1, say: '**' + AT + '** אופה נהדר!' }], 'ילדה וילד משוחחים'), prompt: 'על מי המילים **אני** ו**' + AT + '** בשיחה?', answer: 'שתיהן על הילדה', options: opts(['שתיהן על הילדה', 'שתיהן על הילד', 'אחת על הילדה ואחת על הילד']), hints: ['מי הכינה עוגה? ואל מי הילד מדבר?', 'הילדה מדברת על עצמה, ואחר כך הילד מדבר אליה.'], explain: 'אותה ילדה: כשהיא מדברת – אני (מדברת). כשמדברים אליה – ' + AT + ' (נוכחת).' }),
    X('c-why', 'chat', 'chat', { type: 'mc', scene: S(['a3', 'a8'], [{ by: 0, say: '**אני** איבדתי את הכובע.' }, { by: 1, say: '**אתה** צריך עזרה?' }], 'ילד וילדה משוחחים'), prompt: 'למה פעם כתוב **אני** ופעם **אתה**, ושניהם על הילד?', answer: 'כי הדובר התחלף', options: opts(['כי הדובר התחלף', 'כי יש שני ילדים', 'כי אחד מהם ברבים']), hints: ['מי מדבר בבועה הראשונה? ומי בשנייה?', 'קודם הילד מדבר על עצמו. אחר כך הילדה מדברת אליו.'], explain: 'הגוף תלוי במי שמדבר: אני – הילד על עצמו. אתה – הילדה אל הילד.' }),
    X('c-three', 'chat', 'chat', { type: 'match', how: HOWM, noRef: true, scene: S(['a6', 'a1', P('a7 a8')], ['**אני** רואה ש**' + AT + '** עצובה. **הן** יעזרו לך!'], 'ילד מדבר אל ילדה על שתי ילדות'), prompt: 'חברי כל מילה מהבועה לתפקיד שלה', pairs: [{ left: 'אני', right: 'מי שמדבר' }, { left: AT, right: 'מי שמדברים אליה' }, { left: 'הן', right: 'מי שמדברים עליהן' }], hints: ['מי מדבר? אל מי? על מי?', 'חפשי את הכרטיס המנצנץ.'], explain: 'אני – גוף I. ' + AT + ' – גוף II. הן – גוף III. שלושת הגופים במשפט אחד!' })];
  const F = [['1sm', 'kinui', 'b'], ['1sf', 'kinui', 'g'], ['1pm', 'shem', 'n'], ['1pf', 'kinui', 'g'], ['2sm', 'shem', 'b'], ['2sf', 'kinui', 'g'], ['2pm', 'kinui', 'b'], ['2pf', 'shem', 'g'], ['3sm', 'kinui', 'n'], ['3sf', 'shem', 'g'], ['3pm', 'kinui', 'g'], ['3pf', 'kinui', 'b']];
  F.forEach(f => it.push(fix(row(f[0]), f[1], flip(row(f[0]), f[2]))));
  ROWS.forEach((r, i) => it.push(talkKinui(r, 1)));
  ROWS.forEach((r, i) => it.push(i % 2 ? descToPair(r) : kinuiToDesc(r)));
  it.forEach(x => { if (/^d-/.test(x.id)) x.learn = true; });
  return it;
};
export const stations = [
  st('body1', 'גוף ראשון', '', 'מי שמדבר על עצמו: אני, אנחנו.', [52, 85], 1, single(1)),
  st('body2', 'גוף שני', '', 'מי שמדברים אליו: אתה, ' + AT + ', אתם, אתן.', [37, 72], 2, single(2)),
  st('body3', 'גוף שלישי', '', 'מי שמדברים עליו: הוא, היא, הם, הן.', [58, 55], 3, single(3)),
  st('detect', 'בלשי הגופים', '', 'כל הגופים יחד: מיון, טבלה ותיקון טעויות.', [39, 40], 4, detective())];
