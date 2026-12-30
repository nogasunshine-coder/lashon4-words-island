// words-content.mjs — יוצר את content/words.json (אי המילים). הרצה: node tools/words-content.mjs
// נושא חדש בלשון = קובץ חדש ב-tools/lashon/ שמייצא stations, והוספה כאן. המנוע לא משתנה.
import fs from 'fs';
import { stations, TABLE, AT } from './lashon/pronouns.mjs';
const island = {
  format: 1, id: 'words', contentVersion: '2026.12.30-2', title: 'אי המילים', subtitle: 'כינויי הגוף, עם ג׳רלד', description: 'לשון – כיתה ד׳', subject: 'לשון', grade: 4,
  source: 'ספר הלשון, עמודים 77, 82, 83', theme: 'words', practiceOpen: true, levels: true, storyLevels: true, skillsPlain: true,
  welcome: 'היי! אני ג׳רלד. מי מדבר, אל מי ועל מי? בואי נגלה!', trail: 'אני, אתה, הוא – ומה שביניהם',
  parentNote: 'המינוח במשחק הוא לפי ספר הלימוד: אני, אתה, היא נקראים שם גוף, ומדבר, נוכח, נסתרת נקראים כינוי גוף. במקומות אחרים אפשר לפגוש מינוח שונה, ושם דווקא אני, אתה, היא נקראים כינויי גוף.',
  levelLabels: [
    { id: 'learn', sup: 3, t: '📖 לומדים עם ג׳רלד', d: 'הסבר קצר עם שיחות, ואז 3 שאלות קלות' },
    { id: 'guided', sup: 2, t: '🧭 מתרגלים עם ג׳רלד', d: 'שאלות עם רמזים. אפשר לפתוח את הטבלה' },
    { id: 'solo', sup: 0, t: '⭐ אני יכולה לבד', d: 'בלי הטבלה' }],
  refSheet: { title: 'טבלת הגופים', note: 'I: מדבר על עצמו. II: מדברים אליו. III: מדברים עליו.', table: TABLE },
  // לאורך השביל המאויר
  map: { start: [56, 92], path: [[56, 92], [52, 85], [34, 81], [37, 72], [57, 67], [65, 61], [58, 55], [40, 49], [39, 40], [57, 36], [64, 31], [60, 26]] },
  finale: { id: 'final', title: 'האתגר המסכם', pos: [60, 26], colors: { wood: '#D81B7A', 'wood-d': '#970F53' }, count: 10, balance: true, badge: 'אלופת הגופים!' },
  stations
};
fs.writeFileSync(new URL('../content/words.json', import.meta.url), JSON.stringify(island, null, 1) + '\n');
console.log('words.json: ' + stations.map(s => s.id + ' ' + s.items.length).join(' · '));
