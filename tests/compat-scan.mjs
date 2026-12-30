// compat-scan.mjs — סריקת קוד לתכונות שלא נתמכות ב-iOS 12 (Safari 12.1). הרצה: node tests/compat-scan.mjs
// משחקי האימון (practice/<משחק>/) הם עותקים של משחקים קיימים ואינם נסרקים כאן; practice/li-practice.js (שלנו) כן נסרק. clamp() בהם בא אחרי ערך גיבוי, ו-iOS 12 משתמש בגיבוי.
import fs from 'fs'; import path from 'path';
const root = new URL('..', import.meta.url).pathname;
const JS = [[/\?\./, 'optional chaining ?.'], [/\?\?/, 'nullish ??'], [/\.replaceAll\(/, 'replaceAll'], [/Promise\.allSettled/, 'Promise.allSettled'], [/structuredClone/, 'structuredClone'], [/ResizeObserver/, 'ResizeObserver'], [/pointer(down|move|up)/i, 'Pointer Events'], [/\.at\(/, 'Array.at'], [/^\s*#[a-z]/m, 'private class fields'], [/static\s+\{/, 'static blocks'], [/^await\s/m, 'top-level await'], [/Object\.hasOwn\(/, 'Object.hasOwn'], [/\.findLast\(/, 'findLast'], [/import\.meta/, 'import.meta (app code)']];
const CSS = [[/(^|[;{\s])gap:/, 'gap (needs grid-gap fallback, never in flex)'], [/\binset:/, 'inset'], [/clamp\(/, 'clamp()'], [/aspect-ratio/, 'aspect-ratio'], [/:is\(|:where\(/, ':is/:where'], [/\bdvh\b|\bsvh\b/, 'dvh/svh'], [/<dialog/, '<dialog>']];
const files = []; (function walk(d) { fs.readdirSync(d).forEach(n => { const p = path.join(d, n); if (n === 'tests' || n === 'tools' || (path.basename(d) === 'practice' && fs.statSync(p).isDirectory()) || n === 'node_modules' || n.startsWith('.')) return; if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(js|css|html)$/.test(n)) files.push(p); }); })(root);
let bad = 0;
files.forEach(f => { const s = fs.readFileSync(f, 'utf8'); const rules = f.endsWith('.css') ? CSS : f.endsWith('.js') ? JS : CSS.concat([[/type="module"/, null]]).filter(r => r[1]);
  s.split('\n').forEach((line, i) => rules.forEach(([re, name]) => { if (!re.test(line)) return;
    if (name.indexOf('gap') === 0 && /grid-gap/.test(line)) return; // gap אחרי grid-gap בתוך grid – מותר
    bad++; console.log(path.relative(root, f) + ':' + (i + 1) + '  ' + name + '  →  ' + line.trim().slice(0, 90)); })); });
console.log(bad ? bad + ' problems' : 'compat scan: ' + files.length + ' files, 0 problems');
process.exit(bad ? 1 : 0);
