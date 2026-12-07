/* =========================================================
   מלחמת המכבים – מנוע המשחק
   חוקים · מחשב יריב · פקודות כתובות · ספר אסטרטגיה · לימוד
   ========================================================= */
{
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const other = (s) => (s === "mac" ? "gre" : "mac");
const he = (id) => NODE[id].he;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SIDES = {
  mac: { he: "המכבים", pl: "לוחמים מכבים", leader: "יהודה המכבי", en: "Maccabees" },
  gre: { he: "היוונים", pl: "חיילים יוונים", leader: "ליסיאס שר הצבא", en: "Greeks" },
  neu: { he: "תושבי המקום", pl: "תושבים" }
};
const RATE = 2;            // כמה חיילים מגייסים בנקודת כוח אחת
const WALL_COST = 5;       // מחיר חומה
const MAX_SESSIONS = 3;    // לימוד חובה + 2 לימודי רשות בכל תור
const XP_PER_LEVEL = 6;

/* ---------- שמירה ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem("mcb." + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("mcb." + k, JSON.stringify(v)); } catch { /* אין אחסון */ } },
  del(k) { try { localStorage.removeItem("mcb." + k); } catch { /* */ } }
};
const DEF_SET = { topics: { letters: true, vowels: true, magic: true, words: true, sight: false }, perSession: 4, spy: true, rate: 0.8, sound: true, rounds: 30 };
const SET = Object.assign({}, DEF_SET, store.get("settings", {}));
SET.topics = Object.assign({}, DEF_SET.topics, SET.topics || {});
const ST = Object.assign({ topics: {}, torah: { c: 0, n: 0 }, missed: {}, games: 0, wins: { mac: 0, gre: 0 } }, store.get("stats", {}));
const saveSet = () => store.set("settings", SET);
const saveStats = () => store.set("stats", ST);
let S = null;
const UI = { sel: null, busy: false, study: null };
const save = () => { if (S) store.set("save", S); };

/* ---------- הקראה ---------- */
let voice = null;
function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const vs = speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
  voice = vs.find((v) => /en[-_]US/i.test(v.lang) && /google|samantha|natural|aria|jenny/i.test(v.name)) || vs.find((v) => /en[-_]US/i.test(v.lang)) || vs[0] || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text, rate) {
  if (!text || !("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = rate || SET.rate; if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  } catch { /* אין הקראה */ }
}

/* ---------- צלילים ---------- */
let AC = null;
function tone(freqs, dur = 0.12, type = "triangle", vol = 0.08) {
  if (!SET.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime;
    freqs.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, t + i * dur); g.gain.exponentialRampToValueAtTime(0.001, t + (i + 1) * dur + 0.05);
      o.connect(g).connect(AC.destination); o.start(t + i * dur); o.stop(t + (i + 1) * dur + 0.06);
    });
  } catch { /* אין שמע */ }
}
const SFX = { ok: () => tone([660, 880]), bad: () => tone([220, 170], 0.16, "sawtooth", 0.04), battle: () => tone([110, 92, 140], 0.09, "square", 0.04), win: () => tone([523, 659, 784, 1046], 0.15), candle: () => tone([988, 1318], 0.1, "sine", 0.07) };

/* ---------- מצב התחלתי ---------- */
const START = {
  akko: ["gre", 14, 1], dor: ["gre", 7], betshean: ["gre", 8], shechem: ["gre", 10], jaffa: ["gre", 8], lod: ["gre", 8],
  emmaus: ["gre", 12], jerusalem: ["gre", 14, 1], jericho: ["gre", 5], ashdod: ["gre", 7], gaza: ["gre", 8],
  modiin: ["mac", 12], gofna: ["mac", 9], bethoron: [null, 3], mitzpah: [null, 2], bzechariah: [null, 2], btzur: [null, 3], hebron: [null, 4]
};
const freshSide = () => ({ pts: 4, xp: 0, intel: 0, candles: 0, sessions: 0, cmdBonus: false });
const isHuman = (s) => S.humans.includes(s);
const owned = (s) => NODES.filter((n) => S.nodes[n.id].owner === s).map((n) => n.id);
const troops = (s) => owned(s).reduce((a, id) => a + S.nodes[id].n, 0);
const level = (s) => Math.min(10, 1 + Math.floor(S.sides[s].xp / XP_PER_LEVEL));
const avail = (id) => Math.max(0, S.nodes[id].n - S.nodes[id].fresh);
function income(s) {
  const t = owned(s).length;
  let v = (s === "mac" ? 2 : 1) + Math.ceil(t / 2);
  if (S.nodes.jerusalem.owner === s) v += 2;
  return v;
}
/* עוצמת לחימה: רמת לימוד, איכות, חומות והרים */
function mult(side, id, defending) {
  if (!side) return 1 + 0.25 * S.nodes[id].wall;
  let m = 1 + 0.07 * (level(side) - 1);
  if (side === "mac") m *= 1.2;
  if (defending) { m *= 1 + 0.25 * S.nodes[id].wall; if (NODE[id].hills && side === "mac") m *= 1.25; }
  return m;
}

function log(t, cls = "") { S.log.unshift({ t, cls }); S.log.length = Math.min(S.log.length, 60); }

/* ---------- תנועה וקרב ---------- */
function battle(side, from, to, n) {
  const T = S.nodes[to], def = T.owner, defN = T.n;
  let ma = mult(side, from, false), spy = false;
  if (side === "mac" && S.sides.mac.intel > 0 && defN > 0) { ma *= 1.25; S.sides.mac.intel--; spy = true; }
  const md = mult(def, to, true);
  const A = n * ma * rand(0.85, 1.15), D = defN * md * rand(0.85, 1.15);
  if (defN === 0 || A > D) {
    const surv = defN === 0 ? n : Math.max(1, Math.round(n * (1 - 0.55 * D / A)));
    T.owner = side; T.n = surv; T.fresh = surv; if (T.wall && defN > 0) T.wall--;
    return { win: true, surv, defN, spy, def };
  }
  T.n = Math.max(1, Math.round(defN * (1 - 0.55 * A / D)));
  const back = Math.round(n * 0.25);
  S.nodes[from].n += back; S.nodes[from].fresh += back;
  return { win: false, back, defN, spy, def, left: T.n };
}
function odds(side, from, to, n) {
  const T = S.nodes[to]; if (!T.n) return 9;
  let ma = mult(side, from, false); if (side === "mac" && S.sides.mac.intel > 0) ma *= 1.25;
  return (n * ma) / (T.n * mult(T.owner, to, true));
}
const oddsText = (r) => (r >= 9 ? ["העיר ריקה – כיבוש בטוח", 100] : r > 1.6 ? ["סיכוי גבוה מאוד", 90] : r > 1.2 ? ["סיכוי טוב", 70] : r > 0.9 ? ["קרב שקול – מסוכן", 45] : ["סיכוי נמוך", 15]);

async function doMove(side, from, to, n) {
  const F = S.nodes[from], T = S.nodes[to];
  n = Math.min(n, avail(from));
  if (n <= 0) return { ok: false, msg: `אין חיילים זמינים ב${he(from)}.` };
  if (!ADJ[from].includes(to)) return { ok: false, msg: `${he(to)} לא שכנה ל${he(from)}. אפשר לזוז רק בדרך אחת על המפה.` };
  F.n -= n;
  await animMarch(from, to, side);
  if (T.owner === side) {
    T.n += n; T.fresh += n;
    const m = `🚶 ${n} ${SIDES[side].pl} צעדו מ${he(from)} אל ${he(to)}.`;
    log(m); render(); save();
    return { ok: true, msg: m };
  }
  SFX.battle();
  const r = battle(side, from, to, n);
  const foe = SIDES[r.def || "neu"].he;
  let m = r.win
    ? `⚔️ ניצחון! ${SIDES[side].he} כבשו את ${he(to)} (${n} מול ${r.defN}). נשארו ${r.surv} לוחמים.`
    : `🛡️ ${foe} הדפו את ${SIDES[side].he} ב${he(to)}! ${r.back} נסוגו ל${he(from)}, ובעיר נשארו ${r.left}.`;
  if (r.spy) m = "🕵️ המרגלים גילו את תוכנית האויב (+25%). " + m;
  log(m, r.win ? (side === "mac" ? "mac" : "gre") : "warn");
  await animBattle(to);
  toast(m);
  render(); checkElim(); save();
  return { ok: true, msg: m, win: r.win };
}
function recruit(side, id, pts) {
  const sd = S.sides[side];
  pts = Math.min(pts, sd.pts);
  if (S.nodes[id].owner !== side) return { ok: false, msg: `${he(id)} לא שלכם – מגייסים רק בעיר שלכם.` };
  if (pts <= 0) return { ok: false, msg: "אין מספיק נקודות כוח ⚡. למדו כדי להרוויח עוד!" };
  sd.pts -= pts; S.nodes[id].n += pts * RATE;
  const m = `🛡️ גויסו ${pts * RATE} לוחמים ב${he(id)} (−${pts}⚡).`;
  log(m); render(); save();
  return { ok: true, msg: m };
}
function fortify(side, id) {
  const sd = S.sides[side], N = S.nodes[id];
  if (N.owner !== side) return { ok: false, msg: `${he(id)} לא שלכם.` };
  if (N.wall >= 3) return { ok: false, msg: `החומה ב${he(id)} כבר בגובה המקסימלי.` };
  if (sd.pts < WALL_COST) return { ok: false, msg: `צריך ${WALL_COST}⚡ כדי לבנות חומה.` };
  sd.pts -= WALL_COST; N.wall++;
  const m = `🧱 נבנתה חומה ב${he(id)} (רמה ${N.wall}, +25% הגנה).`;
  log(m); render(); save();
  return { ok: true, msg: m };
}
function checkElim() {
  if (S.winner) return;
  if (!owned("mac").length) gameOver("gre", "elim");
  else if (!owned("gre").length) gameOver("mac", "elim");
}

/* ---------- זרימת התורות ---------- */
function newGame(o) {
  S = {
    v: 1, mode: o.mode, humans: o.humans, diff: o.diff || "normal", names: o.names || { mac: "", gre: "" },
    round: 1, maxRounds: +o.rounds || SET.rounds, turn: "mac", phase: "start", winner: null,
    nodes: {}, sides: { mac: freshSide(), gre: freshSide() }, strategy: { mac: "", gre: "" }, log: [], seen: [], game: { c: 0, n: 0 }
  };
  for (const [id, [ow, n, w]] of Object.entries(START)) S.nodes[id] = { owner: ow, n, wall: w || 0, fresh: 0 };
  log("📜 שנת המרד: מתתיהו קרא \"מי לה' אליי!\" במודיעין. המכבים מתחילים!", "gold");
  ST.games++; saveStats();
  UI.sel = null;
  showScreen("game");
  startTurn();
}
function startTurn() {
  const side = S.turn, sd = S.sides[side];
  sd.sessions = 0; sd.cmdBonus = false;
  for (const id in S.nodes) S.nodes[id].fresh = 0;
  if (side === "mac" && S.round > S.maxRounds) return gameOver("gre", "time");
  const inc = income(side); sd.pts += inc;
  log(`☀️ סבב ${S.round} – תור ${SIDES[side].he}. הכנסה מהערים: +${inc}⚡`);
  if (side === "mac" && S.nodes.jerusalem.owner === "mac") {
    sd.candles++; SFX.candle();
    log(`🕎 נר ${sd.candles} מתוך 8 הודלק במקדש בירושלים!`, "gold");
    if (sd.candles >= 8) return gameOver("mac", "menorah");
  }
  save();
  if (isHuman(side)) {
    S.phase = "study"; render();
    handoff(side, () => openStudy(side, true));
  } else {
    S.phase = "ai"; render(); aiTurn(side);
  }
}
function afterFirstStudy() {
  S.phase = "act"; render(); save();
  runStrategy(S.turn);
}
function endTurn() {
  if (!S || S.winner || UI.busy) return;
  closeModal(); UI.sel = null;
  if (S.turn === "gre") S.round++;
  S.turn = other(S.turn);
  save(); startTurn();
}
function resumeGame() {
  S = store.get("save", null);
  if (!S || S.winner) return;
  UI.sel = null; showScreen("game");
  const side = S.turn;
  if (isHuman(side)) {
    if (S.sides[side].sessions === 0) { S.phase = "study"; render(); openStudy(side, true); }
    else { S.phase = "act"; render(); }
  } else { S.phase = "ai"; render(); aiTurn(side); }
}
function handoff(side, cb) {
  const who = S.names[side] ? ` – ${esc(S.names[side])}` : "";
  if (S.mode === "pvp") {
    openModal(`<div class="handoff ${side}"><svg viewBox="-4 -40 34 44" class="bigflag">${bannerSVG(side, 4, 2, 1)}</svg>
      <h2>תור ${SIDES[side].he}${who}</h2><p>העבירו את המכשיר לשחקן של ${SIDES[side].he}.<br>כל תור מתחיל בלימוד – ככה מתחזקים!</p>
      <button class="btn gold" data-act="go">אני מוכן! ←</button></div>`, "narrow");
    UI.after = cb;
  } else { toast(`תורכם, ${SIDES[side].he}! קודם לומדים – ככה מתחזקים 💪`); cb(); }
}
function gameOver(w, how) {
  S.winner = w; S.phase = "over"; ST.wins[w] = (ST.wins[w] || 0) + 1; saveStats(); save(); render();
  SFX.win();
  const txt = {
    menorah: "המכבים החזיקו בירושלים ושמונת נרות המנורה דלקו! נס גדול היה פה 🕎",
    elim: w === "mac" ? "המכבים גירשו את כל היוונים מהארץ!" : "היוונים כבשו את כל ערי המכבים.",
    time: "הזמן נגמר לפני שהמכבים הדליקו את כל 8 הנרות – היוונים מחזיקים מעמד."
  }[how];
  const acc = S.game.n ? Math.round((100 * S.game.c) / S.game.n) : 0;
  openModal(`<div class="over ${w}">${menorahSVG(w === "mac" ? 8 : S.sides.mac.candles, true)}
    <h2>${SIDES[w].he} ניצחו!</h2><p>${txt}</p>
    <p class="sum">במשחק הזה עניתם נכון על <b>${S.game.c}</b> מתוך <b>${S.game.n}</b> שאלות לימוד (${acc}%).</p>
    <div class="row"><button class="btn gold" data-act="menu">לתפריט הראשי</button><button class="btn" data-act="library">לספריית הלימוד</button></div></div>`, "narrow");
  store.del("save");
}

/* ---------- לימוד ---------- */
function torahQ() {
  let idx, tries = 0;
  do { idx = Math.floor(Math.random() * TORAH.length); } while (S.seen.includes(idx) && tries++ < 40);
  S.seen.push(idx); if (S.seen.length > 30) S.seen.shift();
  const T = TORAH[idx];
  return { topic: "torah", prompt: T.q, options: ENG.shuffle(T.o), answer: T.o[T.a], explain: T.ex, heOpts: true, key: "torah" };
}
function makeQ(side, i) {
  if (side === "mac" && !(SET.spy && i % 2 === 1)) return torahQ();
  const q = ENG.question(SET.topics, ST.topics);
  q.spy = side === "mac";
  return q;
}
function openStudy(side, first) {
  const n = SET.perSession;
  const qs = Array.from({ length: n }, (_, i) => makeQ(side, i));
  UI.study = { side, qs, i: 0, c: 0, pts: 0, xp: 0, intel: 0, first, answered: false };
  renderQ();
}
function studyHead(q, side) {
  if (side === "gre") return ["🏛️ האקדמיה היוונית", "היוונים מתחזקים כשהם לומדים אנגלית"];
  if (q.spy) return ["🕵️ בית הספר למרגלים", "המכבים לומדים את שפת האויב – כל תשובה נכונה = מרגל (+25% בהתקפה)"];
  return ["📜 בית המדרש", "המכבים מתחזקים כשהם לומדים תורה"];
}
function renderQ() {
  const U = UI.study, q = U.qs[U.i], side = U.side;
  const [title, sub] = studyHead(q, side);
  const dots = U.qs.map((_, j) => `<i class="${j < U.i ? "done" : j === U.i ? "now" : ""}"></i>`).join("");
  const isEn = q.topic !== "torah";
  const big = q.big ? `<div class="big ${q.bigEmoji ? "emo" : isEn ? "en" : ""}" dir="ltr">${esc(q.big)}</div>` : "";
  const sayBtn = isEn && q.say && !q.sayAfter ? `<button class="say" data-act="say" aria-label="השמע">🔊</button>` : "";
  let body;
  if (q.input) {
    body = `<div class="spell"><input id="spellIn" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="כתבו את המילה">
      <div class="tiles" dir="ltr">${q.tiles.map((t) => `<button class="tile" data-act="tile" data-v="${esc(t)}">${esc(t)}</button>`).join("")}<button class="tile del" data-act="tile" data-v="⌫" aria-label="מחק">⌫</button></div>
      <button class="btn gold" data-act="spellok">בדיקה ✓</button></div>`;
  } else {
    body = `<div class="opts ${q.options.length > 4 ? "five" : ""}">${q.options.map((o, j) => `<button class="opt ${q.heOpts ? "he" : q.optEmoji ? "emo" : "en"}" data-act="ans" data-v="${j}" ${q.heOpts ? "" : 'dir="ltr"'}>${esc(o)}</button>`).join("")}</div>`;
  }
  openModal(`<div class="study ${side} ${q.spy ? "spy" : ""}">
    <header><div><h2>${title}</h2><p>${sub}</p></div><div class="dots">${dots}</div></header>
    <div class="qcard"><p class="prompt">${q.prompt}</p><div class="bigrow">${big}${sayBtn}</div>${body}</div>
    <div class="fb" id="fb" aria-live="polite"></div></div>`, "wide", true);
  if (isEn && q.say && !q.sayAfter) setTimeout(() => speak(q.say), 250);
  const inp = $("#spellIn");
  if (inp) { inp.focus(); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") answer(inp.value); }); }
}
function answer(val) {
  const U = UI.study; if (!U || U.answered) return;
  const q = U.qs[U.i], side = U.side, sd = S.sides[side];
  const v = q.input ? String(val).trim().toLowerCase() : q.options[+val];
  const ok = q.input ? v === q.answer.toLowerCase() : v === q.answer;
  U.answered = true;
  if (q.topic === "torah") { ST.torah.n++; if (ok) ST.torah.c++; }
  else {
    const t = (ST.topics[q.topic] = ST.topics[q.topic] || { c: 0, n: 0 }); t.n++; if (ok) t.c++;
    if (!ok && q.key) ST.missed[q.key] = (ST.missed[q.key] || 0) + 1;
  }
  S.game.n++; if (ok) S.game.c++;
  if (ok) {
    U.c++; SFX.ok();
    if (q.spy) { sd.pts += 1; U.pts += 1; sd.intel = Math.min(3, sd.intel + 1); U.intel++; }
    else { sd.pts += 2; U.pts += 2; }
    sd.xp += 1; U.xp += 1;
  } else SFX.bad();
  saveStats(); save();
  if (!q.input) document.querySelectorAll(".opt").forEach((b, j) => { if (q.options[j] === q.answer) b.classList.add("right"); else if (String(j) === String(val)) b.classList.add("wrong"); b.disabled = true; });
  else { const i = $("#spellIn"); i.classList.add(ok ? "right" : "wrong"); i.disabled = true; }
  if (q.topic !== "torah" && q.say) setTimeout(() => speak(q.say), 200);
  const praise = ENG.pick(["מצוין!", "Great!", "כל הכבוד!", "Excellent!", "יפה מאוד!", "Well done!"]);
  const gain = ok ? (q.spy ? "+1⚡ +1🕵️" : "+2⚡") : "";
  $("#fb").innerHTML = `<div class="${ok ? "good" : "oops"}"><b>${ok ? `✔ ${praise} ${gain}` : `✘ כמעט! התשובה הנכונה: <span ${q.heOpts ? "" : 'class="en" dir="ltr"'}>${esc(q.answer)}</span>`}</b>
    <p>${q.explain || ""}</p></div><button class="btn gold" data-act="next">${U.i + 1 < U.qs.length ? "לשאלה הבאה ←" : "לסיכום ←"}</button>`;
  render();
  $("#fb .btn").focus({ preventScroll: true });
}
function nextQ() {
  const U = UI.study; if (!U) return;
  U.i++; U.answered = false;
  if (U.i < U.qs.length) return renderQ();
  const side = U.side, sd = S.sides[side];
  let bonus = "";
  if (U.c === U.qs.length) { sd.pts += 2; U.pts += 2; bonus = "<p class=\"bonus\">🌟 כל התשובות נכונות! בונוס +2⚡</p>"; }
  sd.sessions++;
  const lv = level(side);
  log(`${side === "gre" ? "🏛️" : "📜"} ${SIDES[side].he} למדו: ${U.c}/${U.qs.length} נכונות (+${U.pts}⚡). רמת לימוד ${lv}.`, side);
  save(); render();
  openModal(`<div class="study-sum ${side}"><h2>סיכום הלימוד</h2>
    <p class="big2">${U.c} / ${U.qs.length}</p>${bonus}
    <ul><li>⚡ נקודות כוח: <b>+${U.pts}</b> (עכשיו ${sd.pts})</li><li>📚 רמת לימוד: <b>${lv}</b> – כל רמה מחזקת את הצבא ב-7%</li>${U.intel ? `<li>🕵️ מרגלים: <b>${sd.intel}</b></li>` : ""}</ul>
    <p class="tip">${side === "gre" ? "טיפ: גייסו לוחמים בעיר שליד המכבים, ותקפו כשיש לכם יתרון." : "טיפ: המטרה – לכבוש את ירושלים ולהחזיק בה עד ש-8 נרות ידלקו!"}</p>
    <button class="btn gold" data-act="studydone">לשדה הקרב ←</button></div>`, "narrow", true);
  UI.studyFirst = U.first; UI.study = null;
}

/* ---------- פקודות כתובות ---------- */
const VERBS = {
  move: ["move", "go", "march", "send", "walk", "הזז", "הזיזו", "העבר", "העבירו", "לך", "לכו", "צעד", "צעדו", "שלח", "שלחו", "זוז"],
  attack: ["attack", "fight", "charge", "strike", "hit", "תקוף", "תקפו", "התקף", "התקיפו", "הסתער", "הסתערו", "לתקוף"],
  recruit: ["recruit", "train", "hire", "gather", "גייס", "גייסו", "אסוף", "אספו", "אמן", "אמנו"],
  fortify: ["fortify", "build", "wall", "strengthen", "בצר", "בצרו", "חזק", "חזקו", "בנה", "בנו"],
  study: ["study", "learn", "read", "למד", "למדו", "ללמוד", "לימוד"],
  end: ["end", "done", "finish", "סיים", "סיימו", "סוף"],
  help: ["help", "עזרה"]
};
const VERB_HE = { move: "לזוז / להזיז", attack: "לתקוף", recruit: "לגייס", fortify: "לבצר", study: "ללמוד", end: "לסיים", help: "עזרה" };
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, "אחד": 1, "שניים": 2, "שלושה": 3, "ארבעה": 4, "חמישה": 5, "שישה": 6, "עשרה": 10, "עשרים": 20 };
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TOWN_RE = NODES.flatMap((n) => n.al.map((a) => ({
  id: n.id, len: a.length,
  re: /[א-ת]/.test(a) ? new RegExp(`(^|[^א-ת])([ומלבהשכ]{0,3})${reEsc(a)}(?![א-ת])`, "g") : new RegExp(`(^|[^a-z])()${reEsc(a)}(?![a-z])`, "g")
})));
function findTowns(text) {
  const t = text.toLowerCase(), hits = [];
  for (const T of TOWN_RE) {
    T.re.lastIndex = 0; let m;
    while ((m = T.re.exec(t))) {
      const start = m.index + m[1].length, pre = m[2], nameAt = start + pre.length;
      const before = t.slice(0, start).trim().split(/\s+/).pop() || "";
      let role = null;
      if (before === "from" || pre.endsWith("מ") || before === "מן") role = "from";
      else if (["to", "into", "toward", "towards", "on", "at"].includes(before) || pre.endsWith("ל") || ["אל", "עד", "על"].includes(before)) role = "to";
      else if (before === "in" || pre.endsWith("ב")) role = "at";
      hits.push({ id: T.id, idx: nameAt, end: nameAt + T.len, role });
      if (m[0].length === 0) T.re.lastIndex++;
    }
  }
  hits.sort((a, b) => a.idx - b.idx || b.end - a.end);
  const out = [];
  for (const h of hits) { const last = out[out.length - 1]; if (last && h.idx < last.end) continue; out.push(h); }
  return out;
}
function parseCmd(text) {
  const t = text.toLowerCase().trim();
  const toks = t.split(/[\s,.:!?;]+/).filter(Boolean);
  let verb = null, lang = "he";
  for (const tok of toks) {
    for (const [v, words] of Object.entries(VERBS)) {
      if (words.includes(tok) || (tok.startsWith("ו") && words.includes(tok.slice(1)))) { verb = v; lang = /[a-z]/.test(tok) ? "en" : "he"; break; }
    }
    if (verb) break;
  }
  if (!verb && /^\?+$/.test(t)) verb = "help";
  let n = null, all = false, half = false;
  const d = t.match(/(\d+)/); if (d) n = +d[1];
  for (const tok of toks) { if (n == null && NUMW[tok]) n = NUMW[tok]; if (["all", "everyone", "everybody", "הכל", "כולם", "כל"].includes(tok)) all = true; if (["half", "חצי"].includes(tok)) half = true; }
  const towns = findTowns(t);
  return { verb, lang, n, all, half, towns, text };
}
function autoFrom(side, to) {
  return ADJ[to].filter((id) => S.nodes[id].owner === side && avail(id) > 0).sort((a, b) => avail(b) - avail(a))[0] || null;
}
async function execCmd(text, side, fromStrategy) {
  const c = parseCmd(text), sd = S.sides[side];
  if (!c.verb) return { ok: false, msg: `לא הבנתי את "${esc(text)}". נסו למשל: <span class="en" dir="ltr">attack jerusalem from mitzpah</span>` };
  const T = c.towns;
  const by = (r) => T.find((x) => x.role === r);
  let res;
  if (c.verb === "help") { openDict(); return { ok: true, msg: "פתחתי את מילון הפקודות 📖" }; }
  if (c.verb === "study") {
    if (fromStrategy) return { ok: false, msg: "לימוד לא נכנס לאסטרטגיה – לומדים בעצמכם 😉" };
    if (sd.sessions >= MAX_SESSIONS) return { ok: false, msg: "כבר למדתם 3 פעמים בתור הזה. נמשיך בתור הבא!" };
    openStudy(side, false); return { ok: true, msg: "📜 לומדים!" };
  }
  if (c.verb === "end") { if (fromStrategy) return { ok: false, msg: "סיום תור לא נכנס לאסטרטגיה." }; setTimeout(endTurn, 300); return { ok: true, msg: "🏁 התור הסתיים." }; }
  if (c.verb === "recruit" || c.verb === "fortify") {
    const town = (by("at") || by("to") || T[0] || {}).id || (UI.sel && S.nodes[UI.sel].owner === side ? UI.sel : null);
    if (!town) return { ok: false, msg: "באיזו עיר? למשל: <span class=\"en\" dir=\"ltr\">recruit 10 in modiin</span>" };
    if (c.verb === "fortify") res = fortify(side, town);
    else {
      let pts = c.all || c.n == null ? sd.pts : Math.ceil(c.n / RATE);
      if (c.half) pts = Math.floor(sd.pts / 2);
      res = recruit(side, town, pts);
    }
  } else {
    let to = (by("to") || T.find((x) => x.role !== "from") || {}).id;
    let from = (by("from") || T.find((x) => x.id !== to && x.role !== "to") || {}).id;
    if (!to) return { ok: false, msg: "לאן? כתבו שם של עיר. למשל: <span class=\"en\" dir=\"ltr\">move 5 from modiin to gofna</span>" };
    if (!from) from = autoFrom(side, to);
    if (!from) return { ok: false, msg: `אין לכם עיר שכנה ל${he(to)} עם לוחמים זמינים.` };
    if (S.nodes[from].owner !== side) return { ok: false, msg: `${he(from)} לא שלכם – יוצאים רק מעיר שלכם.` };
    if (!ADJ[from].includes(to)) return { ok: false, msg: `${he(to)} לא שכנה ל${he(from)}. שכנות של ${he(from)}: ${ADJ[from].map(he).join(", ")}.` };
    const a = avail(from);
    let n = c.n == null || c.all ? a : c.n; if (c.half) n = Math.ceil(a / 2);
    if (c.verb === "move" && S.nodes[to].owner !== side && !fromStrategy) toast(`${he(to)} לא שלכם – זו התקפה! ⚔️`);
    res = await doMove(side, from, to, n);
  }
  if (res.ok && c.lang === "en" && !fromStrategy && !sd.cmdBonus) {
    sd.cmdBonus = true; sd.pts += 1; save(); render();
    res.msg += ` ✍️ בונוס פקודה באנגלית: +1⚡ (<span class="en" dir="ltr">${c.verb}</span> = ${VERB_HE[c.verb]})`;
  }
  return res;
}
function splitCmds(text) { return text.split(/\n|;|\s+and then\s+|\s+then\s+|\s+ואז\s+|\s+ואחר כך\s+/i).map((s) => s.trim()).filter(Boolean); }
async function runCommandText(text) {
  const side = S.turn;
  if (!isHuman(side) || S.phase !== "act" || UI.busy) return;
  UI.busy = true;
  const out = [];
  for (const part of splitCmds(text)) { const r = await execCmd(part, side, false); out.push(`<li class="${r.ok ? "ok" : "no"}"><span class="en" dir="ltr">${esc(part)}</span> ← ${r.msg}</li>`); if (S.winner) break; }
  UI.busy = false;
  const box = $("#cmdOut"); if (box) box.innerHTML = out.join("");
  if (out.length) toast(out[out.length - 1].replace(/<[^>]+>/g, ""));
  render();
}

/* ---------- ספר האסטרטגיה ---------- */
function evalCond(cond, side) {
  const t = cond.toLowerCase();
  const m = t.match(/(points|נקודות|כוח|⚡)\s*(>|over|above|more than|מעל|יותר מ-?|גדול מ-?)\s*(\d+)/) || t.match(/(more than|יותר מ-?|מעל)\s*(\d+)\s*(points|נקודות)/);
  if (m) return S.sides[side].pts > +(m[3] && /\d/.test(m[3]) ? m[3] : m[2]);
  const X = (findTowns(t)[0] || {}).id;
  if (!X) return null;
  if (/enemy|אויב/.test(t)) return ADJ[X].some((id) => S.nodes[id].owner === other(side) && S.nodes[id].n > 0);
  if (/lost|נכבש|איבדנו|אבד/.test(t)) return S.nodes[X].owner !== side;
  if (/weak|חלש/.test(t)) return S.nodes[X].owner === side && S.nodes[X].n < 6;
  if (/mine|ours|שלנו|שלי/.test(t)) return S.nodes[X].owner === side;
  return null;
}
async function runStrategy(side) {
  const lines = (S.strategy[side] || "").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#") && !l.startsWith("//"));
  if (!lines.length) return;
  UI.busy = true;
  for (const line of lines) {
    let m = line.match(/^(every turn|each turn|always|כל תור|בכל תור|תמיד)\s*[:,\-]?\s*(.+)$/i), cmd = null;
    if (m) cmd = m[2];
    else if ((m = line.match(/^(if|when|אם|כאשר|כש)\s*(.+?)\s*(?::|\bthen\b|\sאז\s|,)\s*(.+)$/i))) {
      const ok = evalCond(m[2], side);
      if (ok === null) { log(`📖 לא הבנתי את התנאי: "${line}"`, "warn"); continue; }
      if (!ok) continue;
      cmd = m[3];
    } else { log(`📖 שורה לא מובנת: "${line}" (התחילו ב-every turn או if)`, "warn"); continue; }
    const r = await execCmd(cmd, side, true);
    log(`📖 אסטרטגיה: ${cmd} ← ${r.msg.replace(/<[^>]+>/g, "")}`, r.ok ? side : "warn");
    if (S.winner) break;
  }
  UI.busy = false; render();
}

/* ---------- המחשב ---------- */
const AI_P = { easy: { acc: 0.5, extra: 0, th: 1.8, grace: 3 }, normal: { acc: 0.72, extra: 1, th: 1.3, grace: 1 }, hard: { acc: 0.88, extra: 2, th: 1.12, grace: 0 } };
function targetValue(id, side) {
  const o = S.nodes[id].owner;
  let v = o === null ? 3 : 2;
  if (id === "jerusalem") v = side === "mac" ? 12 : 7;
  if (side === "gre" && (id === "modiin" || id === "gofna")) v = 7;
  if (o === other(side) && S.nodes[id].n < 4) v += 2;
  return v;
}
function threat(id, side) { return ADJ[id].filter((j) => S.nodes[j].owner === other(side)).reduce((s, j) => s + S.nodes[j].n * mult(other(side), j, false), 0); }
function aiRecruit(side) {
  const sd = S.sides[side];
  const key = side === "mac" ? ["jerusalem", "modiin", "gofna"] : ["jerusalem", "emmaus"];
  for (const id of key) {
    if (S.nodes[id].owner === side && S.nodes[id].wall < 2 && sd.pts >= WALL_COST + 4 && threat(id, side) > S.nodes[id].n * mult(side, id, true) * 0.7) fortify(side, id);
  }
  let guard = 200;
  while (sd.pts > 0 && guard--) {
    let best = null, bs = -Infinity;
    for (const id of owned(side)) {
      const foes = ADJ[id].filter((j) => S.nodes[j].owner !== side);
      if (!foes.length) continue;
      const need = threat(id, side) - S.nodes[id].n * mult(side, id, true);
      const opp = Math.max(...foes.map((j) => targetValue(j, side) / (S.nodes[j].n + 2)));
      const sc = need * 0.4 + opp * 6 + Math.random();
      if (sc > bs) { bs = sc; best = id; }
    }
    if (!best) best = owned(side)[0];
    if (!best) break;
    sd.pts--; S.nodes[best].n += RATE;
  }
  log(`🛡️ ${SIDES[side].he} (מחשב) גייסו לוחמים.`);
}
function aiBestAttack(side, th, grace) {
  let best = null;
  for (const F of owned(side)) {
    const a = avail(F); if (a <= 0) continue;
    for (const T of ADJ[F]) {
      if (S.nodes[T].owner === side) continue;
      if (grace && S.nodes[T].owner && isHuman(S.nodes[T].owner)) continue;
      const rest = ADJ[F].filter((j) => j !== T && S.nodes[j].owner === other(side)).reduce((s, j) => s + S.nodes[j].n, 0);
      const keep = Math.min(a - 1, Math.ceil(rest * 0.5));
      const n = a - Math.max(0, keep); if (n <= 0) continue;
      const r = odds(side, F, T, n);
      if (r < th) continue;
      const val = targetValue(T, side) * Math.min(r, 3);
      if (!best || val > best.val) best = { from: F, to: T, n, val };
    }
  }
  return best;
}
async function aiConsolidate(side) {
  const dist = {}; const q = [];
  NODES.forEach((n) => { if (S.nodes[n.id].owner !== side) { dist[n.id] = 0; q.push(n.id); } });
  while (q.length) { const u = q.shift(); for (const v of ADJ[u]) if (dist[v] == null) { dist[v] = dist[u] + 1; q.push(v); } }
  for (const F of owned(side)) {
    if ((dist[F] || 0) < 2 || avail(F) <= 0) continue;
    const to = ADJ[F].filter((j) => S.nodes[j].owner === side).sort((a, b) => dist[a] - dist[b])[0];
    if (to && dist[to] < dist[F]) { await doMove(side, F, to, avail(F)); await sleep(120); }
  }
}
async function aiTurn(side) {
  UI.busy = true;
  const P = AI_P[S.diff] || AI_P.normal, sd = S.sides[side];
  await sleep(700);
  const n = SET.perSession * (1 + P.extra); let c = 0;
  for (let i = 0; i < n; i++) if (Math.random() < P.acc) {
    c++; sd.xp++;
    if (side === "mac" && SET.spy && i % 2 === 1) { sd.pts += 1; sd.intel = Math.min(3, sd.intel + 1); } else sd.pts += 2;
  }
  log(`${side === "gre" ? "🏛️" : "📜"} ${SIDES[side].he} (מחשב) למדו: ${c}/${n} נכונות. רמה ${level(side)}.`, side);
  render(); await sleep(500);
  aiRecruit(side); render(); await sleep(500);
  for (let k = 0; k < 14; k++) {
    const mv = aiBestAttack(side, P.th, S.round <= P.grace); if (!mv) break;
    await doMove(side, mv.from, mv.to, mv.n);
    if (S.winner) { UI.busy = false; return; }
    await sleep(300);
  }
  await aiConsolidate(side);
  UI.busy = false;
  if (!S.winner) { await sleep(400); endTurn(); }
}

/* ---------- אנימציות ---------- */
function animMarch(from, to, side) {
  if (reduced) return Promise.resolve();
  const fx = $("#fx"), A = NODE[from], B = NODE[to];
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.innerHTML = `<circle r="9" fill="${COLORS[side]}" stroke="#f3e2b5" stroke-width="2"/>${bannerSVG(side, 0, 0, 0.6)}`;
  fx.appendChild(g);
  return new Promise((res) => {
    const t0 = performance.now(), D = 520;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      g.setAttribute("transform", `translate(${A.x + (B.x - A.x) * e},${A.y + (B.y - A.y) * e})`);
      if (k < 1) requestAnimationFrame(step); else { g.remove(); res(); }
    };
    requestAnimationFrame(step);
  });
}
function animBattle(id) {
  if (reduced) return Promise.resolve();
  const N = NODE[id], fx = $("#fx");
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.setAttribute("transform", `translate(${N.x},${N.y})`);
  g.innerHTML = `<g class="boom"><circle r="34" fill="#f6c453" opacity=".55"/><path d="M-16,-16 L16,16 M16,-16 L-16,16" stroke="#2a1a0a" stroke-width="5" stroke-linecap="round"/><path d="M-16,-16 L16,16 M16,-16 L-16,16" stroke="#e8e2d0" stroke-width="2" stroke-linecap="round"/></g>`;
  fx.appendChild(g);
  return sleep(650).then(() => g.remove());
}

/* ---------- ציור ---------- */
function menorahSVG(lit, large) {
  const xs = [-56, -42, -28, -14, 14, 28, 42, 56];
  const cand = (x, on, y = 0) => `<rect x="${x - 3}" y="${y - 16}" width="6" height="16" rx="1" fill="#f3e6c4" stroke="#6b4b25" stroke-width=".8"/>${on ? `<path class="flame" d="M${x},${y - 28} c4,5 4,9 0,11 c-4,-2 -4,-6 0,-11Z" fill="#f6b73c" stroke="#d9771e" stroke-width=".8"/>` : ""}`;
  // נרות נדלקים מימין לשמאל
  const order = [...xs].reverse();
  return `<svg class="menorah ${large ? "lg" : ""}" viewBox="-70 -40 140 62" role="img" aria-label="${lit} מתוך 8 נרות דולקים">
    <path d="M-60,4 H60 M0,4 V16 M-18,20 H18" stroke="#c9a45c" stroke-width="4" stroke-linecap="round"/>
    ${xs.map((x) => `<path d="M${x},4 V0" stroke="#c9a45c" stroke-width="3"/>`).join("")}
    ${order.map((x, i) => cand(x, i < lit)).join("")}${cand(0, lit > 0, -8)}<path d="M0,4 V-8" stroke="#c9a45c" stroke-width="3"/></svg>`;
}
function sideCard(s) {
  const sd = S.sides[s], lv = level(s), prog = lv >= 10 ? 100 : ((sd.xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100;
  return `<div class="sc ${s} ${S.turn === s && !S.winner ? "on" : ""}">
    <svg viewBox="-2 -38 30 42" class="flag" aria-hidden="true">${bannerSVG(s, 2, 2, 1)}</svg>
    <div class="scb"><div class="nm">${SIDES[s].he}${S.names[s] ? ` · ${esc(S.names[s])}` : ""}${isHuman(s) ? "" : " <small>(מחשב)</small>"}</div>
    <div class="stats"><span title="נקודות כוח">⚡ ${sd.pts}</span><span title="רמת לימוד">📚 ${lv}</span>${s === "mac" ? `<span title="מרגלים">🕵️ ${sd.intel}</span>` : ""}<span title="לוחמים">⚔️ ${troops(s)}</span></div>
    <div class="xp" title="התקדמות לרמה הבאה"><i style="width:${prog}%"></i></div></div></div>`;
}
function renderBar() {
  $("#bar").innerHTML = `${sideCard("mac")}<div class="mid">${menorahSVG(S.sides.mac.candles)}<div class="round">סבב <b>${Math.min(S.round, S.maxRounds)}</b>/${S.maxRounds}</div></div>${sideCard("gre")}`;
}
function renderNodes() {
  const side = S.turn, canAct = S.phase === "act" && isHuman(side) && !UI.busy;
  const sel = UI.sel, selOwn = sel && S.nodes[sel].owner === side;
  const targets = canAct && selOwn && avail(sel) > 0 ? ADJ[sel] : [];
  $("#roads").querySelectorAll("path").forEach((p) => { const [a, b] = p.dataset.e.split("-"); p.classList.toggle("hot", !!sel && (a === sel || b === sel) && targets.length > 0); });
  $("#nodes").innerHTML = NODES.map((N) => {
    const st = S.nodes[N.id], own = st.owner, big = N.id === "jerusalem";
    const ring = N.id === sel ? `<circle r="31" class="selring"/>` : targets.includes(N.id) ? `<circle r="29" class="tgt ${own === side ? "mv" : "at"}"/>` : "";
    const walls = st.wall ? `<circle r="${big ? 30 : 25}" fill="none" stroke="#3b2812" stroke-width="${1 + st.wall * 1.4}" stroke-dasharray="5 3" opacity=".8"/>` : "";
    const glow = big && own === "mac" ? `<circle r="44" fill="url(#glow)"/>` : "";
    const label = `${N.he}: ${own ? SIDES[own].he : "ניטרלית"}, ${st.n} לוחמים${st.wall ? `, חומה ${st.wall}` : ""}`;
    return `<g class="node ${own || "neu"}" data-id="${N.id}" transform="translate(${N.x},${N.y})" tabindex="0" role="button" aria-label="${label}">
      <circle r="34" fill="transparent"/>${glow}${ring}${walls}
      <use href="#${big ? "temple" : "city"}" transform="scale(${big ? 1 : 0.9})"/>
      ${bannerSVG(own, big ? 14 : 9, big ? -14 : -8, 0.75)}
      <g transform="translate(${big ? -30 : -25},4)"><use href="#shield" fill="${COLORS[own || "neu"]}" stroke="#2a1a0a" stroke-width="1.4"/><text y="5" class="num">${st.n}</text></g>
      <text y="${big ? 33 : 28}" class="lbl">${N.he}</text><text y="${big ? 45 : 40}" class="lbl-en">${N.en}</text></g>`;
  }).join("");
}
const enName = (id) => NODE[id].en.toLowerCase();
/* חלון עיר: כל הפעולות במקום אחד, בכפתורים גדולים */
function openTown(id) {
  UI.sel = id; render();
  const N = NODE[id], st = S.nodes[id], side = S.turn, sd = S.sides[side];
  const mine = st.owner === side, canAct = S.phase === "act" && isHuman(side) && !UI.busy;
  const ownTxt = st.owner ? SIDES[st.owner].he : "ניטרלית";
  let h = `<div class="town"><h2>${N.he} <span class="en" dir="ltr">${N.en}</span></h2>
    <p class="meta"><span class="chip ${st.owner || "neu"}">${ownTxt}</span> ⚔️ <b>${st.n}</b> לוחמים · 🧱 חומה ${st.wall}/3${N.hills ? " · ⛰️ הרים" : ""}</p>`;
  if (mine && canAct) {
    const a = avail(id);
    const recBtn = (v) => {
      const need = v === 999 ? 1 : v, pts = v === 999 ? sd.pts : v;
      return `<button class="act" data-act="rec" data-v="${v}" ${sd.pts >= need ? "" : "disabled"}><b>${v === 999 ? `🛡️ גייסו ${sd.pts * RATE} לוחמים` : `🛡️ +${v * RATE} לוחמים`}</b><small>עולה ${pts}⚡</small><code dir="ltr">recruit ${v === 999 ? "all" : v * RATE} in ${enName(id)}</code></button>`;
    };
    h += `<h3>1. גיוס לוחמים <small>יש לכם <b>${sd.pts}⚡</b> · כל ⚡ = ${RATE} לוחמים</small></h3>
      <div class="bigacts">${recBtn(1)}${recBtn(5)}${recBtn(999)}
      <button class="act" data-act="wall" ${sd.pts >= WALL_COST && st.wall < 3 ? "" : "disabled"}><b>🧱 בנו חומה</b><small>עולה ${WALL_COST}⚡ · +25% הגנה</small><code dir="ltr">fortify ${enName(id)}</code></button></div>
      ${sd.pts < 1 ? `<p class="hint">אין לכם נקודות ⚡. <button class="link" data-act="more">לחצו כאן כדי ללמוד ולהרוויח עוד</button></p>` : ""}
      <h3>2. יציאה מ${N.he} לעיר שכנה <small>זמינים: <b>${a}</b> לוחמים</small></h3>
      ${a > 0 ? `<div class="nbrs">${ADJ[id].map((n) => { const T = S.nodes[n], atk = T.owner !== side; return `<button class="nb ${atk ? "atk" : "mv"}" data-act="go2" data-f="${id}" data-t="${n}"><b>${atk ? "⚔️ לתקוף את" : "🚶 לצעוד אל"} ${he(n)}</b><small>${T.owner ? SIDES[T.owner].he : "ניטרלית"} · ${T.n} לוחמים</small></button>`; }).join("")}</div>`
        : `<p class="hint">הלוחמים כאן כבר זזו בתור הזה (או שאין כאן לוחמים). גייסו חדשים, או חכו לתור הבא.</p>`}`;
  } else if (canAct) {
    const froms = ADJ[id].filter((j) => S.nodes[j].owner === side && avail(j) > 0);
    h += froms.length
      ? `<h3>⚔️ לתקוף את ${N.he} – מאיזו עיר שלכם?</h3><div class="nbrs">${froms.map((f) => `<button class="nb atk" data-act="go2" data-f="${f}" data-t="${id}"><b>מ${he(f)}</b><small>${avail(f)} לוחמים זמינים</small></button>`).join("")}</div>`
      : `<p class="hint">אין לכם עיר שכנה ל${N.he} עם לוחמים זמינים. השכנות שלה: ${ADJ[id].map(he).join(", ")}.</p>`;
  } else h += `<p class="hint">${S.phase === "ai" ? "עכשיו המחשב משחק." : "עכשיו אי אפשר לפעול."}</p>`;
  if (N.hills) h += `<p class="hint">⛰️ בהרים המכבים מתגוננים טוב יותר (+25%).</p>`;
  if (id === "jerusalem") h += `<p class="hint">🕎 מכבים שמחזיקים בירושלים מדליקים נר בתחילת כל תור. 8 נרות = ניצחון!</p>`;
  openModal(h + `<div class="row"><button class="btn" data-act="close">סגירה</button></div></div>`, "narrow");
}
/* רעיונות לפקודות לפי המצב במפה */
function suggestions(side) {
  const out = [], mine = owned(side), sd = S.sides[side];
  let best = null;
  for (const F of mine) { const a = avail(F); if (a <= 0) continue; for (const T of ADJ[F]) if (S.nodes[T].owner !== side) { const r = odds(side, F, T, a); if (!best || r > best.r) best = { F, T, r }; } }
  if (best) out.push(`attack ${enName(best.T)} from ${enName(best.F)}`);
  const fr = mine.filter((id) => ADJ[id].some((j) => S.nodes[j].owner !== side)).sort((a, b) => threat(b, side) - threat(a, side))[0] || mine[0];
  if (fr && sd.pts > 0) out.push(`recruit ${Math.min(10, sd.pts * RATE)} in ${enName(fr)}`);
  for (const F of mine) { const a = avail(F); const T = ADJ[F].find((j) => S.nodes[j].owner === side); if (a >= 2 && T) { out.push(`move ${Math.ceil(a / 2)} from ${enName(F)} to ${enName(T)}`); break; } }
  if (fr && sd.pts >= WALL_COST && S.nodes[fr].wall < 3) out.push(`fortify ${enName(fr)}`);
  return out.slice(0, 4);
}
function renderPanel() {
  const side = S.turn, sd = S.sides[side], human = isHuman(side), act = human && S.phase === "act" && !S.winner;
  const phaseTxt = S.winner ? `<b>${SIDES[S.winner].he} ניצחו!</b>` :
    S.phase === "ai" ? `המחשב משחק את ${SIDES[side].he}… <span class="spin" aria-hidden="true">⚔️</span>` :
    S.phase === "study" ? "לומדים…" : "";
  $("#turnbox").innerHTML = `<div class="who ${side}"><svg viewBox="-2 -38 30 42" aria-hidden="true">${bannerSVG(side, 2, 2, 1)}</svg><div><h2>תור ${SIDES[side].he}</h2>${phaseTxt ? `<p>${phaseTxt}</p>` : ""}</div></div>
    ${act ? `<ol class="steps"><li><b>לחצו על עיר</b> במפה</li><li>בחרו: <b>לגייס</b>, <b>לבנות חומה</b> או <b>לתקוף</b></li><li>בסוף: <b>🏁 סיום תור</b></li></ol>
    <div class="row"><button class="btn" data-act="more" ${sd.sessions >= MAX_SESSIONS || UI.busy ? "disabled" : ""}>📜 עוד לימוד = עוד ⚡ (${sd.sessions}/${MAX_SESSIONS})</button>
      <button class="btn gold" data-act="end" ${UI.busy ? "disabled" : ""}>🏁 סיום תור</button></div>` : ""}`;
  $("#cmdForm").hidden = !act;
  if (act) $("#sugg").innerHTML = `<span>רעיונות – לחצו על אחד ואז על <b>בצעו</b>:</span>` + suggestions(side).map((c) => `<button type="button" class="sg" dir="ltr" data-act="sugg" data-v="${c}">${c}</button>`).join("");
  $("#log").innerHTML = S.log.slice(0, 30).map((l) => `<li class="${l.cls}">${esc(l.t)}</li>`).join("");
}
function render() {
  if (!S) return;
  renderBar(); renderNodes(); renderPanel();
}

/* ---------- חלונות ---------- */
function openModal(html, size = "", locked = false) {
  const m = $("#modal");
  m.className = "modal " + size; m.dataset.locked = locked ? "1" : "";
  $("#modalBody").innerHTML = (locked ? "" : `<button class="x" data-act="close" aria-label="סגירה">✕</button>`) + html;
  m.hidden = false;
  const f = m.querySelector(".btn.gold, .opt, input, .btn"); if (f && !$("#spellIn")) f.focus({ preventScroll: true });
}
function closeModal() { $("#modal").hidden = true; $("#modalBody").innerHTML = ""; }
let toastT = 0;
function toast(t) {
  const el = $("#toast"); el.innerHTML = t; el.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 3200);
}
function moveDialog(from, to) {
  const side = S.turn, a = avail(from), T = S.nodes[to], attack = T.owner !== side;
  const cmd = (n) => `${attack ? "attack" : "move"} ${n} from ${NODE[from].en.toLowerCase()} to ${NODE[to].en.toLowerCase()}`;
  openModal(`<div class="mv"><h2>${attack ? "⚔️ התקפה על" : "🚶 צעידה אל"} ${he(to)}</h2>
    <p>יוצאים מ${he(from)} – זמינים <b>${a}</b> לוחמים.${attack ? ` מגינים: <b>${T.n}</b> ${T.owner ? SIDES[T.owner].pl : "תושבים"}${T.wall ? `, חומה ${T.wall}` : ""}.` : ""}</p>
    <label class="rng">כמה לוחמים? <output id="mvOut">${a}</output><input type="range" id="mvN" min="1" max="${a}" value="${a}"></label>
    ${attack ? `<div class="odds"><div class="bar"><i id="oddsBar"></i></div><span id="oddsTxt"></span></div>` : ""}
    <p class="cmdprev">בשפת הפקודות: <code dir="ltr" id="mvCmd">${cmd(a)}</code> <button class="say sm" data-act="saycmd" aria-label="הקראה">🔊</button></p>
    <div class="row"><button class="btn" data-act="close">ביטול</button><button class="btn gold" data-act="domove" data-f="${from}" data-t="${to}">${attack ? "תקפו! ⚔️" : "צעדו! 🚶"}</button></div></div>`, "narrow");
  const rng = $("#mvN");
  const upd = () => {
    const n = +rng.value; $("#mvOut").textContent = n; $("#mvCmd").textContent = cmd(n);
    if (attack) { const [t, p] = oddsText(odds(side, from, to, n)); $("#oddsTxt").textContent = t; const ob = $("#oddsBar"); ob.style.width = p + "%"; ob.style.background = p >= 70 ? "#2f6b2f" : p >= 45 ? "#d9a93a" : "#a12a1c"; }
  };
  rng.addEventListener("input", upd); upd();
}
function openStrategy() {
  const side = S.turn;
  openModal(`<div class="strat"><h2>📖 ספר האסטרטגיה של ${SIDES[side].he}</h2>
    <p>כתבו כללים שיתבצעו <b>אוטומטית בכל תור</b> (אחרי הלימוד). כל כלל בשורה נפרדת – באנגלית או בעברית.</p>
    <textarea id="stratTxt" dir="ltr" rows="7" placeholder="every turn: recruit 4 in modiin&#10;if enemy near gofna: fortify gofna&#10;if points > 12: recruit 10 in mitzpah&#10;if jerusalem is lost: attack jerusalem">${esc(S.strategy[side] || "")}</textarea>
    <details><summary>איך כותבים כללים?</summary>
    <ul class="ex">
      <li><code dir="ltr">every turn: recruit 4 in modiin</code> – בכל תור לגייס 4 לוחמים במודיעין</li>
      <li><code dir="ltr">if enemy near gofna: fortify gofna</code> – אם יש אויב ליד גופנה, לבנות חומה</li>
      <li><code dir="ltr">if points > 12: recruit 10 in mitzpah</code> – אם יש יותר מ-12 נקודות, לגייס</li>
      <li><code dir="ltr">if jerusalem is lost: attack jerusalem</code> – אם ירושלים לא שלנו, לתקוף אותה</li>
      <li><code dir="ltr">if modiin is weak: move 5 from gofna to modiin</code> – אם במודיעין פחות מ-6 לוחמים</li>
      <li>בעברית: <code>כל תור: גייס 4 במודיעין</code> · <code>אם אויב ליד גופנה: בצר גופנה</code></li>
    </ul></details>
    <div class="row"><button class="btn" data-act="close">ביטול</button><button class="btn gold" data-act="savestrat">שמירה ✓</button></div></div>`, "narrow");
}
function openDict() {
  const rows = [
    ["move", "לזוז / להזיז", "move 5 from modiin to gofna"], ["attack", "לתקוף", "attack jerusalem from mitzpah"],
    ["recruit", "לגייס", "recruit 10 in modiin"], ["fortify", "לבצר (לבנות חומה)", "fortify gofna"],
    ["from", "מ...", "from modiin"], ["to", "אל / ל...", "to gofna"], ["in", "ב... (בתוך)", "in modiin"],
    ["all", "כולם", "attack lod with all"], ["half", "חצי", "move half from gofna to mitzpah"],
    ["then", "ואז", "recruit 4 in modiin then attack lod"], ["study / learn", "ללמוד", "study"], ["end", "סוף (סיום תור)", "end turn"],
    ["every turn", "בכל תור", "every turn: recruit 2 in gofna"], ["if", "אם", "if enemy near modiin: fortify modiin"], ["enemy", "אויב", ""], ["near", "ליד / קרוב", ""]
  ];
  openModal(`<div class="dict"><h2>📖 מילון הפקודות</h2><p>כותבים פקודה באנגלית (או בעברית) ולוחצים <b>בצעו</b>. פקודה נכונה באנגלית = <b>+1⚡ בונוס</b> פעם בתור!</p>
    <table class="stack"><thead><tr><th>מילה</th><th>פירוש</th><th>דוגמה</th></tr></thead><tbody>
    ${rows.map(([w, h, e]) => `<tr><td><button class="link en" data-act="sayw" data-v="${esc(w)}" dir="ltr">🔊 ${w}</button></td><td>${h}</td><td>${e ? `<code dir="ltr">${e}</code>` : ""}</td></tr>`).join("")}</tbody></table>
    <h3>שמות הערים באנגלית</h3><p class="towns" dir="ltr">${NODES.map((n) => `<button class="link" data-act="sayw" data-v="${n.en}">${n.en}</button>`).join(" · ")}</p></div>`, "wide");
}

/* ---------- מסכים: תפריט, ספרייה, הורים, הוראות ---------- */
function showScreen(name) {
  $("#menu").hidden = name !== "menu"; $("#game").hidden = name !== "game";
  if (name === "menu") { closeModal(); const has = store.get("save", null); $("#resumeBtn").hidden = !(has && !has.winner); }
}
function openNewGame(mode) {
  const sideCards = `<div class="pick">
    <label class="pc mac"><input type="radio" name="side" value="mac" checked><svg viewBox="-2 -38 30 42">${bannerSVG("mac", 2, 2, 1)}</svg><b>המכבים</b><span>מתחזקים מלימוד תורה, ולומדים אנגלית כמרגלים 🕵️</span></label>
    <label class="pc gre"><input type="radio" name="side" value="gre"><svg viewBox="-2 -38 30 42">${bannerSVG("gre", 2, 2, 1)}</svg><b>היוונים</b><span>מתחזקים מלימוד אנגלית 🏛️</span></label></div>`;
  openModal(`<form class="newgame" id="ngForm"><h2>${mode === "ai" ? "משחק נגד המחשב" : "שני שחקנים – זה מול זה"}</h2>
    ${mode === "ai" ? `<fieldset><legend>באיזה צד אתם?</legend>${sideCards}</fieldset>
      <fieldset><legend>רמת המחשב</legend><div class="seg"><label><input type="radio" name="diff" value="easy">קל</label><label><input type="radio" name="diff" value="normal" checked>רגיל</label><label><input type="radio" name="diff" value="hard">קשה</label></div></fieldset>`
    : `<fieldset><legend>שמות השחקנים</legend><label class="fld mac">שם שחקן המכבים <input name="nmac" maxlength="16" placeholder="למשל: יהודה"></label><label class="fld gre">שם שחקן היוונים <input name="ngre" maxlength="16" placeholder="למשל: אבא"></label>
      <p class="hint">משחקים על אותו מכשיר, תור אחרי תור. בין התורות מעבירים את המכשיר.</p></fieldset>`}
    <fieldset><legend>אורך המשחק</legend><div class="seg"><label><input type="radio" name="rounds" value="20">קצר (20 סבבים)</label><label><input type="radio" name="rounds" value="30" checked>רגיל (30)</label><label><input type="radio" name="rounds" value="40">ארוך (40)</label></div></fieldset>
    <div class="row"><button type="button" class="btn" data-act="close">ביטול</button><button class="btn gold">יוצאים לדרך! ⚔️</button></div></form>`, "narrow");
  $("#ngForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (mode === "ai") newGame({ mode, humans: [f.get("side")], diff: f.get("diff"), rounds: f.get("rounds") });
    else newGame({ mode, humans: ["mac", "gre"], rounds: f.get("rounds"), names: { mac: (f.get("nmac") || "").trim(), gre: (f.get("ngre") || "").trim() } });
  });
}
function openLibrary(tab = "abc") {
  const tabs = [["abc", "🔤 ABC"], ["vow", "🅰️ תנועות"], ["magic", "🪄 Magic e"], ["words", "🐴 מילים"], ["story", "🕎 סיפור החג"]];
  let body = "";
  if (tab === "abc") body = `<p>לחצו על אות כדי לשמוע אותה ואת המילה.</p><div class="abc">${ENG.LETTERS.map((l) => `<button class="lc" data-act="sayw" data-v="${l[0]}. ${l[1]}" dir="ltr"><b>${l[0]}${l[0].toLowerCase()}</b><span class="e">${l[2]}</span><span>${l[1]}</span><small dir="rtl">${l[4]} · ${l[5]}</small></button>`).join("")}</div>`;
  if (tab === "vow") body = `<p>באנגלית יש 5 אותיות תנועה: <b class="en">a e i o u</b>. הן כמו <b>הניקוד</b> בעברית – הן נותנות למילה את הצליל. כשהתנועה באמצע מילה קצרה, היא בדרך כלל <b>קצרה</b>:</p>
    ${Object.entries(ENG.SHORT).map(([v, arr]) => `<div class="vrow"><div class="vl en">${v}</div><div><p>${ENG.VOWEL_HINT[v]}</p><div class="wl" dir="ltr">${arr.map(([w, e]) => `<button class="wb" data-act="sayw" data-v="${w}">${e} ${w}</button>`).join("")}</div></div></div>`).join("")}`;
  if (tab === "magic") body = `<p><b>Magic e</b> 🪄 – כשיש <b>e</b> בסוף המילה, היא <u>שקטה</u>, אבל היא נותנת כוח לתנועה שלפניה – והתנועה אומרת את <b>השם שלה</b> – <span class="en">A</span> אֵיי, <span class="en">I</span> אַיי, <span class="en">O</span> אוֹ, <span class="en">U</span> יוּ. לחצו על המילים:</p>
    <div class="pairs">${ENG.MAGIC.map((p) => `<div class="pair" dir="ltr"><button class="wb" data-act="sayw" data-v="${p.s}">${p.s}<small dir="rtl">${p.sh}</small></button><span>+ e →</span><button class="wb long" data-act="sayw" data-v="${p.l}"><span>${p.s}<b>e</b></span><small dir="rtl">${p.lh}</small></button></div>`).join("")}</div>`;
  if (tab === "words") body = `<div class="wgrid">${ENG.WORDS.map((w) => `<button class="wc" data-act="sayw" data-v="${w.w}"><span class="e">${w.e}</span><b class="en" dir="ltr">${w.w}</b><small>${w.he}</small></button>`).join("")}</div>
    <h3>מילים קטנות</h3><div class="wl" dir="ltr">${ENG.SIGHT.map((w) => `<button class="wb" data-act="sayw" data-v="${w.w}">${w.w} <small dir="rtl">${w.he}</small></button>`).join("")}</div>`;
  if (tab === "story") body = `<div class="story">
    <p>לפני יותר מאלפיים שנה שלטה בארץ ישראל ממלכת יוון-סוריה. המלך <b>אנטיוכוס</b> רצה שהיהודים יעזבו את התורה: הוא אסר לשמור שבת, לעשות ברית מילה ולקדש את החודש, וטימא את בית המקדש בירושלים.</p>
    <p>בכפר <b>מודיעין</b> עמד הכהן <b>מתתיהו</b> וקרא: <b>"מי לה' אליי!"</b>. הוא ובניו – יוחנן, שמעון, יהודה, אלעזר ויונתן – יצאו להילחם. אחרי מותו הנהיג אותם <b>יהודה המכבי</b>.</p>
    <p>המכבים היו מעטים, אבל הכירו את הרי יהודה. הם ניצחו את סרון ב<b>מעלה בית חורון</b>, התפללו ב<b>מצפה</b> והפתיעו את היוונים ליד <b>אמאוס</b>.</p>
    <p>בכ"ה בכסלו נכנסו לירושלים, טיהרו את המקדש ומצאו <b>פך שמן אחד</b> חתום בחותם הכהן הגדול. היה בו שמן ליום אחד – והוא דלק <b>שמונה ימים</b>. לכן מדליקים נרות חנוכה שמונה ימים.</p>
    <p class="hint">במשחק: המכבים מנצחים כשהם מחזיקים בירושלים 8 תורות (8 נרות). היוונים מנצחים אם יכבשו את כל ערי המכבים, או אם הזמן ייגמר לפני שידלקו 8 נרות.</p></div>`;
  openModal(`<div class="lib"><h2>📚 ספריית הלימוד</h2><div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" class="${k === tab ? "on" : ""}" aria-selected="${k === tab}" data-act="libtab" data-v="${k}">${t}</button>`).join("")}</div>${body}</div>`, "wide");
}
function openParents() {
  const T = ENG.TOPICS;
  const row = (name, s) => { const p = s && s.n ? Math.round((100 * s.c) / s.n) : 0; return `<tr><td>${name}</td><td class="num">${s ? s.c : 0}/${s ? s.n : 0}</td><td><div class="meter"><i style="width:${p}%"></i></div></td><td class="num">${s && s.n ? p + "%" : "–"}</td></tr>`; };
  const missed = Object.entries(ST.missed).sort((a, b) => b[1] - a[1]).slice(0, 16);
  openModal(`<div class="parents"><h2>⚙️ אזור הורים</h2>
    <h3>התקדמות</h3><table><thead><tr><th>נושא</th><th>נכון/סה"כ</th><th>דיוק</th><th></th></tr></thead><tbody>
    ${Object.keys(T).map((k) => row(`${T[k].icon} ${T[k].he}`, ST.topics[k])).join("")}${row("📜 תורה וחנוכה", ST.torah)}</tbody></table>
    <p>משחקים: ${ST.games} · ניצחונות מכבים: ${ST.wins.mac || 0} · ניצחונות יוונים: ${ST.wins.gre || 0}</p>
    <h3>מילים ואותיות שכדאי לחזק</h3>${missed.length ? `<div class="wl" dir="ltr">${missed.map(([w, n]) => `<button class="wb" data-act="sayw" data-v="${esc(w)}">${esc(w)} <small>×${n}</small></button>`).join("")}</div>` : "<p class=\"hint\">עוד אין טעויות – כל הכבוד!</p>"}
    <h3>הגדרות</h3><form id="setForm">
    <fieldset><legend>נושאי האנגלית במשחק</legend>${Object.keys(T).map((k) => `<label class="ck"><input type="checkbox" name="t_${k}" ${SET.topics[k] ? "checked" : ""}> ${T[k].icon} ${T[k].he}</label>`).join("")}</fieldset>
    <label class="fld">שאלות בכל לימוד <select name="per">${[3, 4, 5, 6].map((n) => `<option ${SET.perSession === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="ck"><input type="checkbox" name="spy" ${SET.spy ? "checked" : ""}> גם המכבים לומדים אנגלית (בית הספר למרגלים)</label>
    <label class="ck"><input type="checkbox" name="sound" ${SET.sound ? "checked" : ""}> צלילים</label>
    <label class="fld">מהירות הקראה <select name="rate"><option value="0.65" ${SET.rate == 0.65 ? "selected" : ""}>איטית</option><option value="0.8" ${SET.rate == 0.8 ? "selected" : ""}>רגילה</option><option value="0.95" ${SET.rate == 0.95 ? "selected" : ""}>מהירה</option></select></label>
    <div class="row"><button type="button" class="btn" data-act="resetstats">איפוס נתונים</button><button class="btn gold">שמירה ✓</button></div></form></div>`, "wide");
  $("#setForm").addEventListener("submit", (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    Object.keys(T).forEach((k) => (SET.topics[k] = f.get("t_" + k) === "on"));
    if (!Object.values(SET.topics).some(Boolean)) SET.topics.letters = true;
    SET.perSession = +f.get("per"); SET.spy = f.get("spy") === "on"; SET.sound = f.get("sound") === "on"; SET.rate = +f.get("rate");
    saveSet(); closeModal(); toast("ההגדרות נשמרו ✓");
  });
}
function openRules() {
  openModal(`<div class="rules"><h2>❔ איך משחקים</h2>
    <ol>
      <li><b>לומדים כדי להתחזק.</b> כל תור מתחיל בלימוד: <b>היוונים</b> עונים על שאלות באנגלית, <b>המכבים</b> על שאלות בתורה ובחנוכה (ועל שאלות "מרגלים" באנגלית). כל תשובה נכונה = נקודות כוח ⚡ ועלייה ברמה 📚. כל רמה מחזקת את הצבא ב-7%. אפשר ללמוד עוד פעמיים בכל תור.</li>
      <li><b>מגייסים.</b> לוחצים על עיר שלכם ומגייסים: 1⚡ = 2 לוחמים. חומה 🧱 עולה 5⚡ ומוסיפה 25% הגנה.</li>
      <li><b>צועדים ותוקפים.</b> לוחצים על עיר שלכם ואז על עיר שכנה. עיר שלכם – צעידה. עיר של אחרים – קרב! לוחמים שזזו נחים עד התור הבא.</li>
      <li><b>הקרב.</b> מנצח מי שהכוח שלו גדול יותר: מספר הלוחמים × רמת הלימוד × חומות. המכבים חזקים יותר בהרים ⛰️, והמרגלים 🕵️ נותנים להם +25% בהתקפה.</li>
      <li><b>פקודות כתובות.</b> אפשר לכתוב: <code dir="ltr">attack lod from modiin</code> או <code>הזז 5 ממודיעין לגופנה</code>. פקודה נכונה באנגלית = +1⚡.</li>
      <li><b>ספר האסטרטגיה.</b> כללים שמתבצעים לבד בכל תור, כמו <code dir="ltr">if enemy near gofna: fortify gofna</code>.</li>
    </ol>
    <h3>איך מנצחים?</h3><ul><li>🕎 <b>המכבים:</b> מחזיקים בירושלים בתחילת התור – נר נדלק. 8 נרות = ניצחון!</li><li>🏛️ <b>היוונים:</b> כובשים את כל ערי המכבים – או שהזמן נגמר לפני 8 נרות.</li><li>מי שמאבד את כל הערים – מפסיד.</li><li>💡 עצה: אל תשאירו עיר ריקה ליד האויב!</li></ul>
    <button class="btn gold" data-act="close">הבנתי! ⚔️</button></div>`, "narrow");
}

/* ---------- אירועים ---------- */
const ACT = {
  close: () => { if ($("#modal").dataset.locked) return; closeModal(); },
  go: () => { closeModal(); const cb = UI.after; UI.after = null; if (cb) cb(); },
  say: () => { const U = UI.study; if (U) speak(U.qs[U.i].say); },
  sayw: (b) => speak(b.dataset.v),
  saycmd: () => speak($("#mvCmd").textContent),
  ans: (b) => answer(b.dataset.v),
  tile: (b) => { const i = $("#spellIn"); if (!i || i.disabled) return; i.value = b.dataset.v === "⌫" ? i.value.slice(0, -1) : i.value + b.dataset.v; },
  spellok: () => answer($("#spellIn").value),
  next: () => nextQ(),
  studydone: () => { closeModal(); if (UI.studyFirst) afterFirstStudy(); else render(); },
  more: () => { const sd = S.sides[S.turn]; if (sd.sessions < MAX_SESSIONS && !UI.busy) openStudy(S.turn, false); else toast("כבר למדתם 3 פעמים בתור הזה – נמשיך בתור הבא!"); },
  end: () => endTurn(),
  rec: (b) => { const r = recruit(S.turn, UI.sel, +b.dataset.v); toast(r.msg); if (r.ok) openTown(UI.sel); },
  wall: () => { const r = fortify(S.turn, UI.sel); toast(r.msg); if (r.ok) openTown(UI.sel); },
  go2: (b) => moveDialog(b.dataset.f, b.dataset.t),
  sugg: (b) => { const i = $("#cmdIn"); i.value = b.dataset.v; i.focus(); },
  domove: async (b) => { const n = +$("#mvN").value; closeModal(); UI.busy = true; render(); await doMove(S.turn, b.dataset.f, b.dataset.t, n); UI.busy = false; UI.sel = null; render(); },
  strat: () => openStrategy(),
  savestrat: () => { S.strategy[S.turn] = $("#stratTxt").value; save(); closeModal(); toast("📖 ספר האסטרטגיה נשמר. הכללים יפעלו מהתור הבא."); },
  dict: () => openDict(),
  newai: () => openNewGame("ai"),
  newpvp: () => openNewGame("pvp"),
  resume: () => resumeGame(),
  library: () => openLibrary(),
  libtab: (b) => openLibrary(b.dataset.v),
  parents: () => openParents(),
  rules: () => openRules(),
  menu: () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); showScreen("menu"); },
  resetstats: () => { if ($("#setForm").dataset.sure) { ["topics", "missed"].forEach((k) => (ST[k] = {})); ST.torah = { c: 0, n: 0 }; saveStats(); openParents(); toast("הנתונים אופסו"); } else { $("#setForm").dataset.sure = 1; toast("לחצו שוב על 'איפוס נתונים' כדי לאשר"); } }
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b && !b.disabled) { e.preventDefault(); ACT[b.dataset.act] && ACT[b.dataset.act](b); return; }
  if (e.target.id === "modal" && !$("#modal").dataset.locked) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#modal").hidden && !$("#modal").dataset.locked) closeModal();
  if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest(".node")) { e.preventDefault(); clickNode(e.target.closest(".node").dataset.id); }
});
function clickNode(id) {
  if (!S || UI.busy || !$("#modal").hidden) return;
  openTown(id);
}

/* ---------- הפעלה ---------- */
function init() {
  $("#map").innerHTML = drawBaseMap().replace(`<g class="roads"`, `<g id="roads" class="roads"`) + `<g id="nodes"></g>`;
  // ה-fx צריך להיות מעל הערים
  const fx = $("#fx"); $("#map").appendChild(fx);
  $("#map").addEventListener("click", (e) => { const g = e.target.closest(".node"); if (g) clickNode(g.dataset.id); });
  $("#cmdForm").addEventListener("submit", (e) => { e.preventDefault(); const i = $("#cmdIn"); const v = i.value.trim(); if (!v) return; runCommandText(v); i.value = ""; });
  $("#menuArt").innerHTML = menorahSVG(8, true);
  showScreen("menu");
}
init();
}
