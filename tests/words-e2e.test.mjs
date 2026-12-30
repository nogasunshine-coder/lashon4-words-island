// words-e2e.test.mjs — מסע מלא במשחק העצמאי "אי המילים". הרצה: שרת מקומי בתיקיית המשחק, ואז URL=... CHROME=... node tests/words-e2e.test.mjs
const { chromium } = await import(process.env.PLAYWRIGHT || '/opt/node-tools/node_modules/playwright/index.mjs');
const URL = process.env.URL || 'http://localhost:8790/', SHOTS = process.env.SHOTS || '', W = +(process.env.W || 390), H = +(process.env.H || 844);
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, locale: 'he-IL' })).newPage();
const errors = [], bad = [], overflow = {}, seenTypes = {}, small = {};
p.on('pageerror', e => errors.push(e.message)); p.on('response', r => { if (r.status() >= 400) bad.push(r.url()); });
p.on('request', r => { if (r.url().indexOf(URL) !== 0 && /^https?:/.test(r.url())) bad.push('external ' + r.url()); });
let pass = 0, fail = 0;
const t = async (n, f) => { try { await f(); pass++; console.log('  ✓ ' + n); } catch (e) { fail++; await p.screenshot({ path: '/tmp/wfail' + fail + '.png' }); console.log('  ✗ ' + n + ' — ' + e.message.split('\n')[0]); } };
const ok = (v, m) => { if (!v) throw new Error(m || 'falsy'); };
const shot = async (n, full) => { if (SHOTS) { await p.waitForTimeout(350); await p.screenshot({ path: SHOTS + '/' + n + '.png', fullPage: !!full }); } };
const st = () => p.evaluate(() => { const d = JSON.parse(localStorage.getItem('ni.words.v1')); return d.progress.p1.islands.words; });
const cur = async () => { const s = (await st()).session; return s && !s.done ? s.queue[s.i] : null; };
const right = (it, v) => v === it.answer || (it.accept || []).indexOf(v) >= 0;
const opt = v => p.locator('.opt').filter({ has: p.getByText(v, { exact: true }) }).first();

async function checkFit(it) {
  const r = await p.evaluate(() => { const w = document.documentElement.clientWidth; const out = []; document.querySelectorAll('.card *').forEach(e => { const q = e.getBoundingClientRect(); if (e.tagName !== 'IMG' && q.width && (q.left < -1 || q.right > w + 1)) out.push(e.className); if ((e.tagName === 'BUTTON' || /tcell|sc-tag|TD|TH/.test(e.className + e.tagName)) && e.scrollWidth > e.clientWidth + 2) out.push('text ' + e.className + ' ' + e.textContent); }); const s = []; document.querySelectorAll('.card button').forEach(e => { if (!/st-word/.test(e.className) && e.getBoundingClientRect().height < 44) s.push(e.className); }); return [out, s, document.documentElement.scrollWidth > w]; });
  if (r[0].length || r[2]) overflow[it.id] = r[0].slice(0, 3); if (r[1].length) small[it.id] = r[1][0];
}
async function answer(wrongFirst) {
  const e = await cur(), it = e.item; await checkFit(it);
  if (it.scene) { const d = await p.evaluate(() => { const t = document.querySelector('.card .talk'), c = getComputedStyle(t); return [c.direction, c.display]; }); if (d[0] !== 'rtl' || d[1] !== 'block') overflow['scene ' + it.id] = d; }
  if (SHOTS && it.scene && e.station && !seenTypes['st' + e.station]) { seenTypes['st' + e.station] = 1; await shot('scene-' + e.station); }
  if (SHOTS && !seenTypes[it.type + !!it.scene]) { seenTypes[it.type + !!it.scene] = 1; await shot('q-' + it.type + (it.scene ? '-scene' : '')); }
  for (let g = 0; g < 40; g++) {
    const s = (await cur()).state; if (s && s.solved) break;
    if (it.type === 'story') { if (await p.$('.st-more')) await p.click('.st-more'); else { await checkFit(it); await shot('story-' + it.story.title.slice(0, 12).trim(), true); await p.click('.story-act .next'); } }
    else if (it.type === 'mc') { const w = it.options.filter(o => !right(it, o.text))[0].text; await opt(wrongFirst && g === 0 ? w : it.answer).click(); if (wrongFirst && g === 0) await shot('hint'); }
    else if (it.type === 'tf') await p.click((wrongFirst && g === 0 ? !it.answer : it.answer) ? '.opt.tf-t' : '.opt.tf-f');
    else if (it.type === 'fill') { if (wrongFirst && g === 0) { await p.locator('.word').getByText(it.words.filter(x => !right(it, x))[0], { exact: true }).click(); await p.waitForTimeout(1000); } else await p.locator('.word').getByText(it.accept ? it.accept[0] : it.answer, { exact: true }).click(); }
    else if (it.type === 'match') { // בכוונה: מתחילים מהזוג האחרון, ובכרטיסים זהים לוחצים על ה"אחר"
      const open = await p.$$eval('.mitem.term:not(.done)', l => l.map(x => +x.dataset.i)), defs = await p.$$eval('.mitem.def:not(.done)', l => l.map(x => +x.dataset.i));
      const L = open[open.length - 1], R = defs.filter(d => it.pairs[d].left === it.pairs[L].left).pop(); await p.click(`.mitem.term[data-i="${L}"]`); await p.click(`.mitem.def[data-i="${R}"]`); }
    else if (it.type === 'sort') { const x = it.items[s ? s.order[s.i] : 0]; await p.locator('.cats .cat').nth(it.categories.findIndex(c => c.id === x.category)).click(); }
    else if (it.type === 'table') { const k = s.sel.split('-'); await p.locator('.word').getByText(it.rows[k[0]].cells[k[1]].a, { exact: true }).click(); if (g === 1) await shot('table-mid'); }
    else if (it.type === 'fixit') { if (s.stage === 'find') { if (wrongFirst && !s.tried.length) await p.click(`.fix-w[data-i="${it.bad === 1 ? 2 : 1}"]`); else { await p.click(`.fix-w[data-i="${it.bad}"]`); await shot('fixit-2'); } } else await opt(it.answer).click(); }
    else throw new Error(it.type);
    await p.waitForTimeout(20);
  }
  await p.waitForSelector('.good .next', { timeout: 5000 });
}
let sawVariant = 0;
async function round(wrongIx) {
  for (let i = 0; i < 40; i++) {
    await p.waitForTimeout(30);
    if (await p.$('.card.end.celebrate')) return;
    if (await p.$('.card.end .next')) { const s = (await st()).session; s.queue.filter(q => q.pass === 2).forEach(q => { if (q.item.id !== q.key.split('/')[1]) sawVariant++; }); await shot('fix-intro'); await p.click('.card.end .next'); continue; }
    await answer(i === wrongIx); await p.click('.good .next');
  }
  throw new Error('loop');
}
const start = async lvl => { await p.click('.station.current'); await p.waitForSelector('.sheet-btn.two-line'); if (lvl === 0) await shot('levels'); await p.locator('.sheet-btn.two-line').nth(lvl).click(); await p.waitForSelector('.board .card'); };
let mapN = 0; const back = async () => { await p.click('.card.end .next'); await p.waitForSelector('.station'); await shot('map-' + (++mapN)); };

console.log('אי המילים ' + W + '×' + H);
await p.goto(URL); await p.waitForSelector('.title-screen');
await t('title: name, Gerald, 8 characters', async () => { ok(await p.locator('h1', { hasText: 'אי המילים' }).count()); ok(await p.locator('.avb').count() === 8); await shot('title', true); });
await t('title: the book covers no button; front characters are larger', async () => {
  const d = await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(); const k = r('.dock-art'), b = r('#mode-journey'), g = r('.title-guide .bubble'); return [k.bottom <= b.top + 1, r('.avb.back').top >= g.bottom - 2, r('.avb.front').height / r('.avb.back').height, r('.avb.back').height]; });
  ok(d[0] && d[1] && d[2] > 1.1 && d[2] < 1.4 && d[3] > 60, JSON.stringify(d)); });
await p.locator('.avb').nth(4).click(); await p.click('#mode-journey'); await p.waitForSelector('.station');
await t('map: 4 stations + final challenge', async () => { ok(await p.locator('.station').count() === 5); await shot('map', true); });
await t('map: the character stands on the active stone, no flag on it, no image missing', async () => {
  ok(!(await p.locator('.station.current .st-flag').count()), 'flag'); ok(await p.locator('.station.current .party-av img').count() === 1);
  const d = await p.evaluate(() => { const s = document.querySelector('.station.current .stone').getBoundingClientRect(), a = document.querySelector('.station.current .party-av').getBoundingClientRect(); return [Math.abs((a.left + a.right) / 2 - (s.left + s.right) / 2), a.bottom - s.top, s.height]; });
  ok(d[0] < 4 && d[1] > d[2] * .25 && d[1] < d[2] * .8, 'feet ' + d); ok(!(await p.locator('img.missing').count())); });
await t('three modes with the approved names', async () => { await p.click('.station.current'); const s = await p.locator('.sheet-btn.two-line').allTextContents(); ok(/לומדים עם ג׳רלד/.test(s[0]) && /מתרגלים עם ג׳רלד/.test(s[1]) && /אני יכולה לבד/.test(s[2])); await p.locator('.sheet-btn', { hasText: 'לא עכשיו' }).click(); });
await t('station 1 – learn: explanation + 3 questions; leaving and reloading resumes the same place', async () => {
  await start(0); ok((await st()).session.queue.length === 4); await answer(); await p.click('.good .next'); await p.waitForTimeout(100); const k = (await cur()).key;
  await p.reload(); await p.click('#mode-journey'); await p.locator('.big-btn', { hasText: 'להמשיך' }).click(); await p.waitForSelector('.board .card'); ok((await cur()).key === k); await round(-1); await shot('station-done'); await back(); });
await t('station 2 – guided: table opens without penalty; a hard question returns as another question', async () => {
  await start(1); let found = false; for (let i = 0; i < 3 && !found; i++) { if (await p.$('.ref-btn')) found = true; else { await answer(); await p.click('.good .next'); await p.waitForTimeout(80); } }
  ok(found, 'ref button'); await p.click('.ref-btn'); await p.waitForSelector('.ref-sheet .reft'); await shot('ref'); await p.locator('.ref-sheet .sheet-btn').click(); await p.waitForSelector('.story-sheet'); await p.click('.story-sheet .next'); ok(!((await cur()).state.wrongs)); await round(1); ok(sawVariant > 0, 'variant'); await back(); });
await t('station 3 – alone: no table, no explanation', async () => { await start(2); ok(!(await p.$('.ref-btn')) && !(await p.$('.story-btn'))); await round(0); await back(); });
await t('station 4 – mixed, 8 questions', async () => { await start(2); ok((await st()).session.queue.length === 8); await round(2); await back(); });
await t('final challenge: 10 questions → treasure', async () => { await p.click('.station.finale'); await p.locator('.sheet-btn').first().click(); await p.waitForSelector('.board .card'); ok((await st()).session.queue.length === 10); ok(!(await p.$('.ref-btn'))); await round(-1); ok((await st()).trophy); await shot('treasure'); await back(); });
// כל שאלה במאגר: מוצגת, נפתרת, ולא גולשת מהמסך
await t('every question in the pool renders, fits the screen, and can be solved', async () => {
  const pool = await p.evaluate(async () => { const i = await (await fetch('content/words.json')).json(); const o = []; i.stations.forEach(s => s.items.forEach(x => o.push({ key: s.id + '/' + x.id, station: s.id, item: x, pass: 1, state: null }))); return o; });
  await p.evaluate(q => { const d = JSON.parse(localStorage.getItem('ni.words.v1')); d.profiles[0].settings.reduceMotion = true; d.progress.p1.islands.words.session = { id: 'all', mode: 'practice', island: 'words', station: null, queue: q, i: 0, phase: 'main', missed: [], results: {}, newGems: 0, options: {}, done: false }; localStorage.setItem('ni.words.v1', JSON.stringify(d)); }, pool);
  await p.reload(); await p.click('#mode-journey'); await p.locator('.big-btn', { hasText: 'להמשיך' }).click(); await p.waitForSelector('.board .card');
  for (let i = 0; i < pool.length; i++) { await answer(false); await p.click('.good .next'); await p.waitForTimeout(15); }
  ok(await p.$('.card.end.celebrate')); ok(!Object.keys(overflow).length, JSON.stringify(overflow)); ok(!Object.keys(small).length, 'small targets ' + JSON.stringify(small)); });
await t('parents area: terminology note, no maths columns', async () => { await p.goto(URL); await p.click('#parents-link'); await p.fill('#pin-new', '2468'); await p.fill('#pin-again', '2468'); await p.click('text=שמירת הקוד'); await p.waitForSelector('text=להורים: אי המילים'); ok(!(await p.locator('th', { hasText: 'חישוב' }).count())); await shot('parents', true); });
await t('no page errors, missing files or external requests', async () => ok(!errors.length && !bad.length, JSON.stringify([errors, bad].flat().slice(0, 3))));
console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); process.exit(fail ? 1 : 0);
