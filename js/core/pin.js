// pin.js — גיבוב פשוט לקוד ההורים, כדי שהקוד לא יישמר גלוי. לא הצפנה ולא אבטחה – רק הגנה מפני כניסה מקרית.
export function pinHash(pin) { let x = 5381; const t = 'li-parent-pin:' + pin; for (let i = 0; i < t.length; i++) x = ((x * 33) ^ t.charCodeAt(i)) >>> 0; return 'h1:' + x.toString(36); }
