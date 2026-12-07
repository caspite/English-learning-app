/* =========================================================
   מלחמת המכבים – תוכן האנגלית (רמה בסיסית)
   אותיות · תנועות קצרות ("ניקוד" באנגלית) · Magic e · מילים
   כל מחולל מחזיר שאלה: { topic, prompt, big, say, options, answer, input, explain, key }
   ========================================================= */
const ENG = (() => {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const others = (pool, n, not) => shuffle(pool.filter((x) => !not.includes(x))).slice(0, n);

  /* ---------- האותיות ---------- */
  // [אות, מילה, ציור, תרגום, שם האות בעברית, הצליל]
  const LETTERS = [
    ["A", "apple", "🍎", "תפוח", "אֵיי", "אֶ / אַ"], ["B", "ball", "⚽", "כדור", "בִּי", "בּ"],
    ["C", "cat", "🐱", "חתול", "סִי", "ק (לפעמים ס)"], ["D", "dog", "🐶", "כלב", "דִי", "ד"],
    ["E", "egg", "🥚", "ביצה", "אִי", "אֶ"], ["F", "fish", "🐟", "דג", "אֶף", "פ"],
    ["G", "goat", "🐐", "עז", "גִ'י", "ג"], ["H", "hat", "🎩", "כובע", "אֵייץ'", "ה"],
    ["I", "ink", "🖋️", "דיו", "אַיי", "אִ"], ["J", "juice", "🧃", "מיץ", "גֵ'יי", "ג'"],
    ["K", "kite", "🪁", "עפיפון", "קֵיי", "ק"], ["L", "lion", "🦁", "אריה", "אֶל", "ל"],
    ["M", "moon", "🌙", "ירח", "אֶם", "מ"], ["N", "nest", "🪺", "קן", "אֶן", "נ"],
    ["O", "octopus", "🐙", "תמנון", "אוֹ", "אָ"], ["P", "pen", "🖊️", "עט", "פִּי", "פּ"],
    ["Q", "queen", "👑", "מלכה", "קְיוּ", "קוו"], ["R", "rabbit", "🐰", "ארנב", "אַר", "ר"],
    ["S", "sun", "☀️", "שמש", "אֶס", "ס"], ["T", "tree", "🌳", "עץ", "טִי", "ט / ת"],
    ["U", "umbrella", "☂️", "מטרייה", "יוּ", "אַ"], ["V", "van", "🚐", "טנדר", "וִי", "ו"],
    ["W", "whale", "🐳", "לווייתן", "דַאבֶּל-יוּ", "וו"], ["X", "box", "📦", "קופסה", "אֶקְס", "קס"],
    ["Y", "yo-yo", "🪀", "יו-יו", "וַואי", "י"], ["Z", "zebra", "🦓", "זברה", "זִי", "ז"]
  ];
  const ABC = LETTERS.map((l) => l[0]);
  const CONFUSE = { b: "dpq", d: "bpq", p: "qbd", q: "pgd", m: "nw", n: "mh", u: "nv", v: "uw", w: "mv", i: "lj", l: "ij", j: "ig", g: "qj", c: "eo", e: "ca", a: "oe", h: "nk", f: "tk", t: "fl" };

  /* ---------- תנועות קצרות ---------- */
  const SHORT = {
    a: [["cat", "🐱", "חתול"], ["hat", "🎩", "כובע"], ["bat", "🦇", "עטלף"], ["map", "🗺️", "מפה"], ["van", "🚐", "טנדר"], ["bag", "👜", "תיק"], ["cap", "🧢", "כובע מצחייה"], ["ant", "🐜", "נמלה"], ["ram", "🐏", "איל"], ["pan", "🍳", "מחבת"], ["crab", "🦀", "סרטן"], ["flag", "🚩", "דגל"]],
    e: [["bed", "🛏️", "מיטה"], ["pen", "🖊️", "עט"], ["hen", "🐔", "תרנגולת"], ["net", "🥅", "רשת"], ["ten", "🔟", "עשר"], ["web", "🕸️", "קורי עכביש"], ["leg", "🦵", "רגל"], ["red", "🔴", "אדום"], ["egg", "🥚", "ביצה"], ["nest", "🪺", "קן"], ["bell", "🔔", "פעמון"], ["tent", "⛺", "אוהל"]],
    i: [["pin", "📌", "סיכה"], ["lip", "👄", "שפה"], ["bin", "🗑️", "פח"], ["tin", "🥫", "קופסת שימורים"], ["fish", "🐟", "דג"], ["milk", "🥛", "חלב"], ["gift", "🎁", "מתנה"], ["ship", "🚢", "ספינה"], ["ink", "🖋️", "דיו"], ["six", "6️⃣", "שש"]],
    o: [["dog", "🐶", "כלב"], ["fox", "🦊", "שועל"], ["box", "📦", "קופסה"], ["pot", "🍲", "סיר"], ["log", "🪵", "בול עץ"], ["sock", "🧦", "גרב"], ["hot", "🔥", "חם"], ["frog", "🐸", "צפרדע"], ["lock", "🔒", "מנעול"], ["clock", "🕰️", "שעון"]],
    u: [["sun", "☀️", "שמש"], ["bus", "🚌", "אוטובוס"], ["cup", "☕", "כוס"], ["bug", "🐛", "חרק"], ["nut", "🥜", "אגוז"], ["duck", "🦆", "ברווז"], ["hut", "🛖", "בקתה"], ["drum", "🥁", "תוף"], ["truck", "🚚", "משאית"], ["plug", "🔌", "תקע"]]
  };
  const VOWEL_HINT = {
    a: "<b>a</b> קצרה נשמעת כמו <b>אֶ</b> פתוחה (כמו סֶגּוֹל רחב): <b>cat</b> = קֶט",
    e: "<b>e</b> קצרה נשמעת כמו <b>סֶגּוֹל – אֶ</b>: <b>bed</b> = בֶּד",
    i: "<b>i</b> קצרה נשמעת כמו <b>חִירִיק – אִ</b>: <b>pin</b> = פִּין",
    o: "<b>o</b> קצרה נשמעת כמו <b>קָמָץ – אָ</b>: <b>dog</b> = דָג",
    u: "<b>u</b> קצרה נשמעת כמו <b>פַּתָּח – אַ</b>: <b>sun</b> = סַן"
  };
  const SHORT_ALL = Object.entries(SHORT).flatMap(([v, arr]) => arr.map(([w, e, he]) => ({ w, e, he, v })));

  /* ---------- Magic e ---------- */
  // [קצרה, ארוכה, תרגום קצרה, תרגום ארוכה, הגייה קצרה, הגייה ארוכה]
  const MAGIC = [
    ["kit", "kite", "ערכה", "עפיפון", "קִיט", "קַייט"], ["cap", "cape", "כובע מצחייה", "גלימה", "קֶפּ", "קֵייפּ"],
    ["cub", "cube", "גור", "קובייה", "קַבּ", "קְיוּבּ"], ["pin", "pine", "סיכה", "עץ אורן", "פִּין", "פַּיין"],
    ["not", "note", "לא", "פתק / תו", "נָט", "נוֹוּט"], ["tap", "tape", "ברז", "סרט הדבקה", "טֶפּ", "טֵייפּ"],
    ["plan", "plane", "תוכנית", "מטוס", "פְּלֶן", "פְּלֵיין"], ["hop", "hope", "לקפוץ", "תקווה", "הָפּ", "הוֹוּפּ"],
    ["man", "mane", "איש", "רעמה", "מֶן", "מֵיין"], ["can", "cane", "פחית", "מקל הליכה", "קֶן", "קֵיין"],
    ["rob", "robe", "לשדוד", "גלימה / חלוק", "רָבּ", "רוֹוּבּ"], ["mad", "made", "כועס", "עשה", "מֶד", "מֵייד"],
    ["bit", "bite", "חתיכה קטנה", "לנשוך", "בִּיט", "בַּייט"], ["slid", "slide", "החליק", "מגלשה", "סְלִיד", "סְלַייד"],
    ["cut", "cute", "לחתוך", "חמוד", "קַט", "קְיוּט"], ["tub", "tube", "גיגית", "צינור", "טַבּ", "טְיוּבּ"],
    ["rid", "ride", "להיפטר", "לרכוב", "רִיד", "רַייד"], ["hat", "hate", "כובע", "לשנוא", "הֶט", "הֵייט"],
    ["fin", "fine", "סנפיר", "בסדר", "פִין", "פַיין"], ["glob", "globe", "גוש קטן", "גלובוס", "גְלָבּ", "גְלוֹוּבּ"]
  ].map(([s, l, sh, lh, st, lt]) => ({ s, l, sh, lh, st, lt }));
  const LONG = [
    ["cake", "🎂", "עוגה"], ["kite", "🪁", "עפיפון"], ["bike", "🚲", "אופניים"], ["rose", "🌹", "ורד"], ["bone", "🦴", "עצם"],
    ["cube", "🧊", "קובייה"], ["cone", "🍦", "גביע גלידה"], ["nose", "👃", "אף"], ["home", "🏠", "בית"], ["lake", "🏞️", "אגם"],
    ["five", "5️⃣", "חמש"], ["nine", "9️⃣", "תשע"], ["game", "🎮", "משחק"], ["plane", "✈️", "מטוס"], ["snake", "🐍", "נחש"],
    ["flute", "🪈", "חליל"], ["rope", "🪢", "חבל"], ["slide", "🛝", "מגלשה"], ["rice", "🍚", "אורז"], ["vase", "🏺", "כד"],
    ["whale", "🐳", "לווייתן"], ["globe", "🌍", "גלובוס"], ["stone", "🪨", "אבן"], ["pine", "🌲", "עץ אורן"], ["wave", "🌊", "גל"],
    ["tape", "📼", "קלטת / סרט"], ["note", "🎵", "תו"], ["smile", "🙂", "חיוך"], ["grapes", "🍇", "ענבים"], ["mice", "🐭", "עכברים"]
  ].map(([w, e, he]) => ({ w, e, he }));
  const MAGIC_EXPLAIN = (s, l, st, lt) =>
    `<b>Magic e</b> 🪄: ה-<b>e</b> בסוף המילה <u>שקטה</u> – לא שומעים אותה! אבל היא נותנת כוח לתנועה, והתנועה אומרת את <b>השם שלה</b>.<br><span class="en">${s}</span> (${st}) ← <span class="en">${l}</span> (${lt})`;

  /* ---------- מילים בסיסיות ---------- */
  const WORDS = [
    ["dog", "🐶", "כלב"], ["cat", "🐱", "חתול"], ["sun", "☀️", "שמש"], ["moon", "🌙", "ירח"], ["star", "⭐", "כוכב"],
    ["tree", "🌳", "עץ"], ["book", "📖", "ספר"], ["house", "🏠", "בית"], ["door", "🚪", "דלת"], ["water", "💧", "מים"],
    ["fire", "🔥", "אש"], ["bread", "🍞", "לחם"], ["apple", "🍎", "תפוח"], ["milk", "🥛", "חלב"], ["horse", "🐴", "סוס"],
    ["king", "👑", "מלך"], ["sword", "🗡️", "חרב"], ["shield", "🛡️", "מגן"], ["candle", "🕯️", "נר"], ["oil", "🫒", "שמן (זית)"],
    ["hand", "✋", "יד"], ["eye", "👁️", "עין"], ["red", "🔴", "אדום"], ["blue", "🔵", "כחול"], ["green", "🟢", "ירוק"],
    ["one", "1️⃣", "אחת"], ["two", "2️⃣", "שתיים"], ["three", "3️⃣", "שלוש"], ["eight", "8️⃣", "שמונה"], ["fish", "🐟", "דג"],
    ["bird", "🐦", "ציפור"], ["egg", "🥚", "ביצה"], ["box", "📦", "קופסה"], ["hat", "🎩", "כובע"], ["boat", "⛵", "סירה"],
    ["key", "🔑", "מפתח"], ["ball", "⚽", "כדור"], ["cup", "☕", "כוס"], ["map", "🗺️", "מפה"], ["lion", "🦁", "אריה"],
    ["camel", "🐫", "גמל"], ["goat", "🐐", "עז"], ["sheep", "🐑", "כבשה"], ["bee", "🐝", "דבורה"], ["rain", "🌧️", "גשם"],
    ["snow", "❄️", "שלג"], ["flag", "🚩", "דגל"], ["tent", "⛺", "אוהל"], ["bell", "🔔", "פעמון"], ["gift", "🎁", "מתנה"]
  ].map(([w, e, he]) => ({ w, e, he }));
  const SIGHT = [
    ["I", "אני"], ["you", "אתה / את"], ["he", "הוא"], ["she", "היא"], ["we", "אנחנו"], ["they", "הם"], ["it", "זה (לא אדם)"],
    ["yes", "כן"], ["no", "לא"], ["and", "ו... (וגם)"], ["the", "ה' הידיעה"], ["is", "הוא / היא (נמצא)"], ["big", "גדול"],
    ["small", "קטן"], ["good", "טוב"], ["go", "ללכת / לך"], ["stop", "עצור"], ["run", "לרוץ"], ["win", "לנצח"],
    ["look", "תסתכל"], ["come", "בוא"], ["here", "כאן"], ["up", "למעלה"], ["down", "למטה"], ["in", "בתוך"], ["on", "על"],
    ["my", "שלי"], ["can", "יכול"], ["see", "לראות"], ["hot", "חם"], ["cold", "קר"], ["day", "יום"], ["night", "לילה"]
  ].map(([w, he]) => ({ w, he }));
  const SENTENCES = [
    ["___ am a boy.", "I", ["I", "He", "We"], "אני ילד"], ["The cat ___ big.", "is", ["is", "am", "are"], "החתול גדול"],
    ["I can ___ the sun.", "see", ["see", "red", "dog"], "אני יכול לראות את השמש"], ["Look ___!", "up", ["up", "cat", "is"], "תסתכל למעלה!"],
    ["The dog is ___ the box.", "in", ["in", "go", "big"], "הכלב בתוך הקופסה"], ["___ you see the moon?", "Can", ["Can", "Is", "My"], "אתה יכול לראות את הירח?"],
    ["We ___ win!", "can", ["can", "is", "dog"], "אנחנו יכולים לנצח!"], ["This is ___ book.", "my", ["my", "I", "up"], "זה הספר שלי"],
    ["___ is my dog.", "It", ["It", "Am", "In"], "זה הכלב שלי"], ["The fire is ___.", "hot", ["hot", "cold", "go"], "האש חמה"]
  ].map(([q, a, o, he]) => ({ q, a, o, he }));

  /* ---------- מחוללי שאלות ---------- */
  const say = (w) => w;
  const gen = {
    letters() {
      const L = pick(LETTERS); const up = L[0], lo = up.toLowerCase();
      const k = pick(["u2l", "l2u", "first", "first", "seq", "listen"]);
      const info = `האות <span class="en">${up} ${lo}</span> נקראת "${L[4]}" ואומרת <b>${L[5]}</b> – כמו <span class="en">${L[1]}</span> ${L[2]}`;
      if (k === "u2l") {
        const conf = (CONFUSE[lo] || "").split("");
        const opts = shuffle([lo, ...shuffle(conf).slice(0, 2), ...others(ABC.map((x) => x.toLowerCase()), 3, [lo, ...conf])].slice(0, 4));
        return { topic: "letters", prompt: "מצאו את האות <b>הקטנה</b> של:", big: up, options: opts, answer: lo, explain: info, key: up, say: up };
      }
      if (k === "l2u") {
        const opts = shuffle([up, ...others(ABC, 3, [up])]);
        return { topic: "letters", prompt: "מצאו את האות <b>הגדולה</b> של:", big: lo, options: opts, answer: up, explain: info, key: up, say: up };
      }
      if (k === "first") {
        const pool = LETTERS.filter((x) => x[0] !== "X");
        const W = pick(pool); const ans = W[0];
        return { topic: "letters", prompt: "באיזו אות מתחילה המילה? 🔊 (לחצו לשמוע)", big: W[2], bigEmoji: true, say: W[1], options: shuffle([ans, ...others(ABC, 3, [ans])]), answer: ans, explain: `<span class="en">${W[1]}</span> ${W[2]} (${W[3]}) מתחילה באות <span class="en">${ans}</span> – "${W[4]}"`, key: ans };
      }
      if (k === "seq") {
        const i = 1 + Math.floor(Math.random() * 23); const seq = ABC.slice(i - 1, i + 3); const miss = 1 + Math.floor(Math.random() * 2);
        const ans = seq[miss]; const shown = seq.map((x, j) => (j === miss ? "_" : x)).join(" ");
        return { topic: "letters", prompt: "איזו אות חסרה בסדר ה-ABC?", big: shown, options: shuffle([ans, ...others(ABC, 3, seq)]), answer: ans, explain: `הסדר הוא: <span class="en">${seq.join(" ")}</span>`, key: ans };
      }
      return { topic: "letters", prompt: "הקשיבו 🔊 ובחרו את האות ששמעתם", big: "🔊", bigEmoji: true, say: up, options: shuffle([up, ...others(ABC, 3, [up])]), answer: up, explain: info, key: up };
    },
    vowels() {
      const W = pick(SHORT_ALL); const k = pick(["miss", "miss", "pic", "listen", "same"]);
      const hint = VOWEL_HINT[W.v];
      if (k === "miss") {
        const idx = W.w.indexOf(W.v); const blank = W.w.slice(0, idx) + "_" + W.w.slice(idx + 1);
        return { topic: "vowels", prompt: "איזו תנועה חסרה? 🔊 הקשיבו לצליל", big: `${W.e}  ${blank.split("").join(" ")}`, say: W.w, options: ["a", "e", "i", "o", "u"], answer: W.v, explain: `<span class="en">${W.w}</span> ${W.e} = ${W.he}.<br>${hint}`, key: W.w };
      }
      if (k === "pic") {
        const opts = shuffle([W, ...others(SHORT_ALL.filter((x) => x.v !== W.v), 3, [])]);
        return { topic: "vowels", prompt: "קראו את המילה ובחרו את הציור המתאים:", big: W.w, say: W.w, sayAfter: true, options: opts.map((x) => x.e), optEmoji: true, answer: W.e, explain: `<span class="en">${W.w}</span> = ${W.e} ${W.he}.<br>${hint}`, key: W.w };
      }
      if (k === "listen") {
        const opts = shuffle([W.w, ...others(SHORT_ALL.filter((x) => x.v !== W.v).map((x) => x.w), 3, [W.w])]);
        return { topic: "vowels", prompt: "הקשיבו 🔊 ובחרו את המילה ששמעתם", big: "🔊", bigEmoji: true, say: W.w, options: opts, answer: W.w, explain: `שמעתם <span class="en">${W.w}</span> ${W.e} (${W.he}).<br>${hint}`, key: W.w };
      }
      const same = pick(SHORT[W.v].filter((x) => x[0] !== W.w))[0];
      const opts = shuffle([same, ...shuffle(Object.keys(SHORT).filter((v) => v !== W.v)).slice(0, 3).map((v) => pick(SHORT[v])[0])]);
      return { topic: "vowels", prompt: `לאיזו מילה יש <b>אותה תנועה</b> כמו ב-<span class="en">${W.w}</span>?`, big: `${W.e} ${W.w}`, say: W.w, options: opts, answer: same, explain: `<span class="en">${W.w}</span> ו-<span class="en">${same}</span> – בשתיהן <b>${W.v}</b> קצרה.<br>${hint}`, key: W.w };
    },
    magic() {
      const P = pick(MAGIC); const k = pick(["add", "add", "pic", "mean", "long", "listen"]);
      const ex = MAGIC_EXPLAIN(P.s, P.l, P.st, P.lt);
      if (k === "add") {
        const vi = P.s.search(/[aeiou]/);
        const odd = P.s.slice(0, vi + 1) + "e" + P.s.slice(vi + 1);
        return { topic: "magic", prompt: "מוסיפים Magic e 🪄 – מה יוצא?", big: `${P.s} + e`, say: P.l, sayAfter: true, options: shuffle([P.l, P.s, P.s + "ee", odd]), answer: P.l, explain: ex, key: P.l };
      }
      if (k === "pic") {
        const W = pick(LONG); const bare = W.w.replace(/e$/, "");
        const opts = shuffle([W.w, bare, ...others(LONG.map((x) => x.w), 2, [W.w])]);
        return { topic: "magic", prompt: "מה כתוב בציור? (שימו לב ל-e בסוף!)", big: W.e, bigEmoji: true, say: W.w, sayAfter: true, options: opts, answer: W.w, explain: `${W.e} = <span class="en">${W.w}</span> (${W.he}). ה-e בסוף שקטה, והתנועה אומרת את שמה. 🪄`, key: W.w };
      }
      if (k === "mean") {
        const longQ = Math.random() < 0.6; const word = longQ ? P.l : P.s; const he = longQ ? P.lh : P.sh;
        const opts = shuffle([P.l, P.s, ...others(MAGIC.map((x) => (Math.random() < 0.5 ? x.l : x.s)), 2, [P.l, P.s])]);
        return { topic: "magic", prompt: `איזו מילה פירושה <b>"${he}"</b>?`, big: "🪄", bigEmoji: true, say: word, sayAfter: true, options: opts, answer: word, explain: `<span class="en">${P.s}</span> = ${P.sh}, <span class="en">${P.l}</span> = ${P.lh}.<br>${ex}`, key: P.l };
      }
      if (k === "long") {
        const longQ = Math.random() < 0.5; const word = longQ ? P.l : P.s;
        const yes = "ארוכה – אומרת את שמה", no = "קצרה";
        return { topic: "magic", prompt: "התנועה במילה הזו – ארוכה או קצרה?", big: word, say: word, sayAfter: true, options: [yes, no], heOpts: true, answer: longQ ? yes : no, explain: ex, key: P.l };
      }
      return { topic: "magic", prompt: "הקשיבו 🔊 – איזו מילה שמעתם?", big: "🔊", bigEmoji: true, say: (Math.random() < 0.5 ? P.l : P.s), options: shuffle([P.l, P.s, ...others(MAGIC.map((x) => x.l), 2, [P.l])]), answerFromSay: true, explain: ex, key: P.l };
    },
    words() {
      const W = pick(WORDS); const k = pick(["pic", "pic", "he", "en", "listen", "spell"]);
      const ex = `<span class="en">${W.w}</span> ${W.e} = ${W.he}`;
      if (k === "pic") return { topic: "words", prompt: "איך אומרים באנגלית?", big: W.e, bigEmoji: true, say: W.w, sayAfter: true, options: shuffle([W.w, ...others(WORDS.map((x) => x.w), 3, [W.w])]), answer: W.w, explain: ex, key: W.w };
      if (k === "he") return { topic: "words", prompt: "מה הפירוש בעברית?", big: W.w, say: W.w, options: shuffle([W.he, ...others(WORDS.map((x) => x.he), 3, [W.he])]), heOpts: true, answer: W.he, explain: ex, key: W.w };
      if (k === "en") return { topic: "words", prompt: `איך אומרים <b>"${W.he}"</b> באנגלית?`, big: W.e, bigEmoji: true, say: W.w, sayAfter: true, options: shuffle([W.w, ...others(WORDS.map((x) => x.w), 3, [W.w])]), answer: W.w, explain: ex, key: W.w };
      if (k === "listen") return { topic: "words", prompt: "הקשיבו 🔊 ובחרו את הציור", big: "🔊", bigEmoji: true, say: W.w, options: shuffle([W.e, ...others(WORDS.map((x) => x.e), 3, [W.e])]), optEmoji: true, answer: W.e, explain: ex, key: W.w };
      const S = pick(WORDS.filter((x) => x.w.length <= 5));
      return { topic: "words", prompt: `כתבו באנגלית: <b>${S.he}</b>`, big: S.e, bigEmoji: true, say: S.w, input: true, tiles: shuffle(S.w.split("")), answer: S.w, explain: `<span class="en">${S.w}</span> ${S.e} = ${S.he}. איות: <span class="en">${S.w.split("").join(" - ")}</span>`, key: S.w };
    },
    sight() {
      const k = pick(["he", "en", "sent", "sent", "listen"]);
      if (k === "sent") {
        const S = pick(SENTENCES);
        return { topic: "sight", prompt: "השלימו את המשפט:", big: S.q, say: S.q.replace("___", S.a), sayAfter: true, options: shuffle(S.o), answer: S.a, explain: `<span class="en">${S.q.replace("___", "<b>" + S.a + "</b>")}</span> = ${S.he}`, key: S.a };
      }
      const W = pick(SIGHT); const ex = `<span class="en">${W.w}</span> = ${W.he}`;
      if (k === "he") return { topic: "sight", prompt: "מה הפירוש?", big: W.w, say: W.w, options: shuffle([W.he, ...others(SIGHT.map((x) => x.he), 3, [W.he])]), heOpts: true, answer: W.he, explain: ex, key: W.w };
      if (k === "en") return { topic: "sight", prompt: `איך כותבים <b>"${W.he}"</b> באנגלית?`, big: "✍️", bigEmoji: true, say: W.w, sayAfter: true, options: shuffle([W.w, ...others(SIGHT.map((x) => x.w), 3, [W.w])]), answer: W.w, explain: ex, key: W.w };
      return { topic: "sight", prompt: "הקשיבו 🔊 ובחרו את המילה", big: "🔊", bigEmoji: true, say: W.w, options: shuffle([W.w, ...others(SIGHT.map((x) => x.w), 3, [W.w])]), answer: W.w, explain: ex, key: W.w };
    }
  };

  const TOPICS = {
    letters: { he: "אותיות ABC", icon: "🔤" },
    vowels: { he: "תנועות קצרות (הניקוד של האנגלית)", icon: "🅰️" },
    magic: { he: "Magic e", icon: "🪄" },
    words: { he: "מילים ראשונות", icon: "🐴" },
    sight: { he: "מילים קטנות ומשפטים", icon: "💬" }
  };

  /* בוחר נושא: נושאים חלשים חוזרים יותר */
  function question(enabled, stats) {
    const list = Object.keys(TOPICS).filter((t) => enabled[t]);
    const ts = list.length ? list : ["letters"];
    const w = ts.map((t) => { const s = stats[t] || { c: 0, n: 0 }; return s.n < 4 ? 2 : 1 + 2 * (1 - s.c / s.n); });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), t = ts[0];
    for (let i = 0; i < ts.length; i++) { r -= w[i]; if (r <= 0) { t = ts[i]; break; } }
    const q = gen[t]();
    if (q.answerFromSay) q.answer = q.say;
    return q;
  }

  return { LETTERS, SHORT, VOWEL_HINT, MAGIC, LONG, WORDS, SIGHT, TOPICS, question, shuffle, pick };
})();
