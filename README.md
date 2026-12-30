# אי המילים – כינויי הגוף (lashon4-words-island)
אי עצמאי של איי הלמידה, על בסיס גרסה 0.5.2 (commit 4f10b95). מקור החומר: עמ׳ 77, 82, 83.

- **4 תחנות ואתגר מסכם**, שלושה מצבים בכל תחנה, 169 שאלות במאגר.
- **בלי טיימר ובלי הורדת נקודות.** ההתקדמות נשמרת רק במכשיר, במפתח `ni.words.v1`.
- **תוכן:** `tools/lashon/pronouns.mjs` יוצר את `content/words.json` (הרצה: `node tools/words-content.mjs`). נושא חדש בלשון הוא קובץ נוסף ב־`tools/lashon/`.
- **גרפיקה:** הנכסים המאושרים ב־`art/themes/words/`. פירוט ב־`ASSETS-WORDS.md`.

הפעלה מקומית: `python3 -m http.server 8790` ואז http://localhost:8790/
בדיקות: `node tests/compat-scan.mjs` · `CHROME=<נתיב> node tests/words-e2e.test.mjs`
