// scene.js — שיחה מאוירת: דמויות קיימות, בועות דיבור ויד מצביעה. רכיב כללי: אפשר לצרף scene לכל שאלה ולכל פסקת הסבר.
// פורמט: { groups: [{ who: ['a2','a3'], point: true, tag: 'מי שמדברים אליו' }], lines: [{ by: 0, say: 'טקסט עם **הדגשה**' }], caption: 'תיאור במילים' }
// groups – מימין לשמאל. by – מספר הקבוצה שמדברת. שורה אחת = בועה מעל הדובר; כמה שורות = שיחה, עם פני הדובר ליד כל בועה.
import { h, img, rich } from './dom.js';
import { avatarSrc, avatarFace } from './avatars.js';

const GAP = 0.9; // רווח בין קבוצות, ביחידות של רוחב דמות

let pointer = '';
/** איור היד של ערכת האי (theme.art.pointer). בלי ערך – היד המשותפת. */
export function setPointer(src) { pointer = src || ''; }

export function scene(sc) {
  const groups = sc.groups || [], lines = sc.lines || [];
  const total = groups.reduce((n, g) => n + g.who.length + GAP, 0);
  const box = h('div', { class: 'talk', role: 'group', 'aria-label': sc.caption || 'שיחה' });
  if (lines.length > 1) {
    lines.forEach(l => box.appendChild(h('div', { class: 'sc-line' },
      h('span', { class: 'sc-faces', 'aria-hidden': 'true' }, groups[l.by].who.map(a => avatarFace(a))),
      h('p', { class: 'sc-say side' }, rich(l.say)))));
  } else if (lines.length === 1) {
    const b = h('p', { class: 'sc-say' }, rich(lines[0].say));
    b.appendChild(h('i', { class: 'sc-tail', 'aria-hidden': 'true', style: 'right:' + center(groups, lines[0].by, total) + '%' }));
    box.appendChild(b);
  }
  const stage = h('div', { class: 'sc-stage' });
  groups.forEach(g => {
    stage.appendChild(h('div', { class: 'sc-group', style: 'width:' + ((g.who.length + GAP) * 100 / Math.max(total, 4)) + '%' },
      g.point ? img(pointer || 'art/shared/pointer.svg', '', 'sc-point') : h('span', { class: 'sc-nopoint' }),
      h('div', { class: 'sc-row' }, g.who.map(a => h('span', { class: 'sc-ch' }, img(avatarSrc(a), '')))),
      g.tag ? h('span', { class: 'sc-tag', text: g.tag }) : null));
  });
  box.appendChild(stage);
  if (sc.caption) box.appendChild(h('p', { class: 'sc-cap', text: sc.caption }));
  return box;
}

/** מרכז הקבוצה באחוזים מהצד הימני (הקבוצות ממורכזות בבמה) */
function center(groups, ix, total) {
  const w = Math.max(total, 4); let at = (w - total) / 2;
  for (let i = 0; i < ix; i++) at += groups[i].who.length + GAP;
  return Math.round((at + (groups[ix].who.length + GAP) / 2) * 1000 / w) / 10;
}
