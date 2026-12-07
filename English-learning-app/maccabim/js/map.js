/* =========================================================
   מלחמת המכבים – מפת ארץ ישראל (ציור SVG בסגנון מפה מימי הביניים)
   ========================================================= */
const MAP_W = 800, MAP_H = 1040;
const proj = (lon, lat) => [((lon - 34.25) / 1.5) * MAP_W, ((33.0 - lat) / 1.65) * MAP_H];

/* ערים: מיקום (מעט מוזז לנוחות המשחק), גבעות = יתרון הגנה למכבים */
const NODES = [
  { id: "akko", he: "עכו", en: "Akko", x: 458, y: 62, al: ["akko", "acre", "ako", "acco", "עכו"] },
  { id: "dor", he: "דור", en: "Dor", x: 378, y: 252, al: ["dor", "דור"] },
  { id: "betshean", he: "בית שאן", en: "Beit Shean", x: 660, y: 318, al: ["beit shean", "bet shean", "beth shean", "beitshean", "shean", "בית שאן", "בית-שאן"] },
  { id: "shechem", he: "שכם", en: "Shechem", x: 546, y: 492, hills: 1, al: ["shechem", "shchem", "schem", "nablus", "שכם"] },
  { id: "jaffa", he: "יפו", en: "Jaffa", x: 282, y: 598, al: ["jaffa", "yafo", "jafa", "joppa", "יפו"] },
  { id: "lod", he: "לוד", en: "Lod", x: 335, y: 668, al: ["lod", "lydda", "לוד"] },
  { id: "gofna", he: "גופנה", en: "Gofna", x: 540, y: 628, hills: 1, al: ["gofna", "gophna", "gufna", "jifna", "גופנה"] },
  { id: "modiin", he: "מודיעין", en: "Modiin", x: 408, y: 655, hills: 1, al: ["modiin", "modin", "modein", "modi'in", "מודיעין"] },
  { id: "bethoron", he: "בית חורון", en: "Beit Horon", x: 468, y: 700, hills: 1, al: ["beit horon", "bet horon", "beth horon", "horon", "בית חורון", "חורון"] },
  { id: "mitzpah", he: "מצפה", en: "Mitzpah", x: 540, y: 715, hills: 1, al: ["mitzpah", "mitzpa", "mizpah", "mizpa", "mitspa", "מצפה"] },
  { id: "emmaus", he: "אמאוס", en: "Emmaus", x: 378, y: 748, al: ["emmaus", "emaus", "amaus", "emmaos", "אמאוס"] },
  { id: "jerusalem", he: "ירושלים", en: "Jerusalem", x: 525, y: 792, hills: 1, al: ["jerusalem", "yerushalayim", "yerushalaim", "jerusalm", "ירושלים", "ירושלם"] },
  { id: "jericho", he: "יריחו", en: "Jericho", x: 640, y: 722, al: ["jericho", "yericho", "jeriho", "יריחו"] },
  { id: "ashdod", he: "אשדוד", en: "Ashdod", x: 222, y: 760, al: ["ashdod", "azotus", "אשדוד"] },
  { id: "bzechariah", he: "בית זכריה", en: "Beit Zechariah", x: 505, y: 858, hills: 1, al: ["beit zechariah", "beit zecharia", "zechariah", "zecharia", "zacharia", "בית זכריה", "זכריה"] },
  { id: "btzur", he: "בית צור", en: "Beit Tzur", x: 425, y: 900, hills: 1, al: ["beit tzur", "beit zur", "bet tzur", "beth zur", "tzur", "בית צור"] },
  { id: "hebron", he: "חברון", en: "Hebron", x: 478, y: 968, hills: 1, al: ["hebron", "hevron", "chevron", "חברון"] },
  { id: "gaza", he: "עזה", en: "Gaza", x: 118, y: 945, al: ["gaza", "aza", "עזה"] }
];
const NODE = Object.fromEntries(NODES.map((n) => [n.id, n]));
const EDGES = [
  ["akko", "dor"], ["akko", "betshean"], ["dor", "shechem"], ["dor", "jaffa"], ["betshean", "shechem"], ["betshean", "jericho"],
  ["shechem", "gofna"], ["shechem", "lod"], ["jaffa", "lod"], ["jaffa", "ashdod"], ["lod", "modiin"], ["lod", "emmaus"],
  ["modiin", "gofna"], ["modiin", "bethoron"], ["modiin", "emmaus"], ["gofna", "mitzpah"], ["gofna", "jericho"],
  ["bethoron", "mitzpah"], ["bethoron", "emmaus"], ["mitzpah", "jerusalem"], ["emmaus", "jerusalem"], ["emmaus", "ashdod"],
  ["jerusalem", "jericho"], ["jerusalem", "bzechariah"], ["bzechariah", "btzur"], ["btzur", "hebron"], ["btzur", "ashdod"],
  ["hebron", "gaza"], ["ashdod", "gaza"], ["bzechariah", "hebron"]
];
const ADJ = {};
NODES.forEach((n) => (ADJ[n.id] = []));
EDGES.forEach(([a, b]) => { ADJ[a].push(b); ADJ[b].push(a); });

/* ---------- ציור הרקע (נעשה פעם אחת) ---------- */
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
const P = (pts) => pts.map(([lo, la]) => proj(lo, la).map((v) => v.toFixed(1)).join(",")).join(" ");

function drawBaseMap() {
  const R = rng(7);
  const coast = [[35.12, 33.0], [35.08, 32.93], [35.07, 32.86], [35.0, 32.82], [34.96, 32.83], [34.93, 32.7], [34.9, 32.55], [34.86, 32.35], [34.8, 32.18], [34.75, 32.05], [34.7, 31.93], [34.62, 31.78], [34.52, 31.65], [34.4, 31.5], [34.3, 31.4], [34.25, 31.36]];
  const seaPts = P(coast) + ` 0,${MAP_H} 0,0`;
  const coastLine = P(coast);
  const dead = P([[35.47, 31.77], [35.58, 31.76], [35.6, 31.55], [35.56, 31.35], [35.43, 31.35], [35.4, 31.55]]);
  const [kx, ky] = proj(35.59, 32.82);
  // נהר הירדן – קו מתפתל
  let jr = `M${kx - 4},${ky + 52}`; let [jx, jy] = [kx - 4, ky + 52];
  const [dx, dy] = proj(35.55, 31.765);
  const steps = 26;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps; const nx = kx - 4 + (dx - kx + 4) * t + (i % 2 ? 9 : -9) * (i < steps ? 1 : 0); const ny = ky + 52 + (dy - ky - 52) * t;
    jr += ` Q${((jx + nx) / 2 + (i % 2 ? -10 : 10)).toFixed(1)},${((jy + ny) / 2).toFixed(1)} ${nx.toFixed(1)},${ny.toFixed(1)}`; jx = nx; jy = ny;
  }
  // הרים
  const regions = [
    { x: [470, 680], y: [20, 210], n: 34 }, { x: [370, 430], y: [120, 210], n: 9 }, { x: [480, 620], y: [360, 620], n: 34 },
    { x: [420, 590], y: [640, 1000], n: 40 }, { x: [600, 650], y: [430, 640], n: 8 }
  ];
  const near = (x, y, d) => NODES.some((n) => Math.hypot(n.x - x, n.y - y) < d);
  let mts = "";
  regions.forEach((r) => {
    for (let i = 0; i < r.n; i++) {
      const x = r.x[0] + R() * (r.x[1] - r.x[0]), y = r.y[0] + R() * (r.y[1] - r.y[0]);
      if (near(x, y, 34)) continue;
      const s = 0.7 + R() * 0.6;
      mts += `<use href="#mt" transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${s.toFixed(2)})"/>`;
    }
  });
  // עצים במישור החוף ובגליל
  let trees = "";
  for (let i = 0; i < 26; i++) {
    const x = 300 + R() * 160, y = 300 + R() * 300;
    if (near(x, y, 30) || x < 330 + (y - 300) * -0.1) continue;
    trees += `<use href="#tree" transform="translate(${x.toFixed(0)},${y.toFixed(0)})"/>`;
  }
  // מדבר – נקודות
  let sand = "";
  for (let i = 0; i < 160; i++) {
    const x = 575 + R() * 70, y = 760 + R() * 270;
    if (near(x, y, 26)) continue;
    sand += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.8 + R() * 1.2).toFixed(1)}"/>`;
  }
  // גלים בים
  let waves = "";
  for (let i = 0; i < 46; i++) {
    const x = 10 + R() * 300, y = 20 + R() * 990;
    const lim = (() => { let best = 0; coast.forEach(([lo, la]) => { const [cx, cy] = proj(lo, la); if (Math.abs(cy - y) < 80) best = Math.max(best, cx); }); return best; })();
    if (x > lim - 40) continue;
    waves += `<path d="M${x.toFixed(0)},${y.toFixed(0)} q5,-5 10,0 t10,0" />`;
  }
  const roads = EDGES.map(([a, b]) => { const A = NODE[a], B = NODE[b]; const mx = (A.x + B.x) / 2 + (A.y - B.y) * 0.06, my = (A.y + B.y) / 2 + (B.x - A.x) * 0.06; return `<path data-e="${a}-${b}" d="M${A.x},${A.y} Q${mx.toFixed(0)},${my.toFixed(0)} ${B.x},${B.y}"/>`; }).join("");

  return `
  <defs>
    <filter id="paper" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="3" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.24  0 0 0 0.55 0" result="c"/>
      <feComposite in="c" in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
    <radialGradient id="vig" cx="50%" cy="50%" r="72%"><stop offset="60%" stop-color="#5a3b16" stop-opacity="0"/><stop offset="100%" stop-color="#3a220a" stop-opacity=".55"/></radialGradient>
    <linearGradient id="seaG" x1="0" x2="1"><stop offset="0" stop-color="#7d9a93"/><stop offset="1" stop-color="#a9bcb0"/></linearGradient>
    <g id="mt"><path d="M-14,7 L-3,-10 L2,-4 L6,-9 L15,7Z" fill="#d6bd8b"/><path d="M-3,-10 L-1,7 L15,7 L6,-9 L2,-4Z" fill="#b8975e" opacity=".8"/><path d="M-14,7 L-3,-10 L2,-4 L6,-9 L15,7" fill="none" stroke="#4b3218" stroke-width="1.3" stroke-linejoin="round"/><path d="M-6,-2 l-3,5 M-2,-5 l-2,6" stroke="#4b3218" stroke-width=".7"/></g>
    <g id="tree"><path d="M0,6 v-4" stroke="#4b3218" stroke-width="1.4"/><circle cy="-2" r="5" fill="#8f9a5c" stroke="#4b3218" stroke-width="1"/></g>
    <g id="city">
      <path d="M-17,10 V-4 h4 v-3 h3 v3 h4 v-6 h3 v-3 h6 v3 h3 v6 h4 v-3 h3 v3 h4 V10Z" fill="#efdfb8" stroke="#3b2812" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-2,10 v-6 a2,2 0 0 1 4,0 v6" fill="#3b2812"/><rect x="-12" y="0" width="3" height="4" fill="#3b2812"/><rect x="9" y="0" width="3" height="4" fill="#3b2812"/>
    </g>
    <g id="temple">
      <path d="M-22,12 V-2 h44 V12Z" fill="#efdfb8" stroke="#3b2812" stroke-width="1.6"/>
      <path d="M-9,-2 V-16 h18 V-2" fill="#f6e7bf" stroke="#3b2812" stroke-width="1.6"/>
      <path d="M-12,-16 h24" stroke="#3b2812" stroke-width="2"/>
      <path d="M-3,-2 v-8 a3,3 0 0 1 6,0 v8" fill="#3b2812"/>
      <path d="M-18,2 h4 M-18,6 h4 M14,2 h4 M14,6 h4" stroke="#3b2812" stroke-width="1.4"/>
    </g>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffd76a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>
    <path id="shield" d="M-13,-11 h26 v10 c0,9 -6,14 -13,17 c-7,-3 -13,-8 -13,-17Z"/>
  </defs>
  <rect width="${MAP_W}" height="${MAP_H}" fill="#e6d3a3"/>
  <rect width="${MAP_W}" height="${MAP_H}" filter="url(#paper)" fill="#e6d3a3"/>
  <polygon points="${P([[35.35, 31.82], [35.45, 31.82], [35.48, 31.4], [35.3, 31.36], [35.28, 31.6]])}" fill="#d9b97a" opacity=".45"/>
  <polygon points="${P([[34.95, 32.7], [35.45, 32.62], [35.5, 32.45], [35.0, 32.5]])}" fill="#b9b878" opacity=".22"/>
  <g class="sea">
    <polygon points="${seaPts}" fill="url(#seaG)"/>
    <polyline points="${coastLine}" fill="none" stroke="#3b2812" stroke-width="2.2" filter="url(#rough)"/>
    <polyline points="${coastLine}" fill="none" stroke="#3b2812" stroke-width=".8" opacity=".45" transform="translate(-7,0)"/>
    <polyline points="${coastLine}" fill="none" stroke="#3b2812" stroke-width=".6" opacity=".3" transform="translate(-14,0)"/>
    <g fill="none" stroke="#3f5a55" stroke-width="1.1" opacity=".6">${waves}</g>
  </g>
  <ellipse cx="${kx}" cy="${ky}" rx="24" ry="44" fill="url(#seaG)" stroke="#3b2812" stroke-width="1.8"/>
  <path d="${jr}" fill="none" stroke="#4f6f6a" stroke-width="3"/><path d="${jr}" fill="none" stroke="#3b2812" stroke-width=".8" opacity=".6"/>
  <polygon points="${dead}" fill="url(#seaG)" stroke="#3b2812" stroke-width="1.8"/>
  <g fill="#7a5a30" opacity=".55">${sand}</g>
  ${mts}${trees}
  <g class="roads" fill="none" stroke="#6b4b25" stroke-width="2.4" stroke-dasharray="1 6" stroke-linecap="round">${roads}</g>
  <g class="regions" fill="#4b3218" font-family="'Frank Ruhl Libre',serif" text-anchor="middle">
    <text x="150" y="470" font-size="34" opacity=".55" transform="rotate(-72 150 470)" letter-spacing="8">הַיָּם הַגָּדוֹל</text>
    <text x="585" y="150" font-size="26" opacity=".6">גָּלִיל</text>
    <text x="604" y="410" font-size="26" opacity=".6">שׁוֹמְרוֹן</text>
    <text x="360" y="1010" font-size="26" opacity=".6">יְהוּדָה</text>
    <text x="300" y="835" font-size="20" opacity=".55">הַשְּׁפֵלָה</text>
    <text x="510" y="270" font-size="16" opacity=".55">עֵמֶק יִזְרְעֶאל</text>
    <text x="${kx + 42}" y="${ky + 4}" font-size="15" opacity=".7">כִּנֶּרֶת</text>
    <text x="0" y="0" font-size="15" opacity=".7" transform="translate(${proj(35.6, 32.15)[0] + 14},${proj(35.6, 32.15)[1]}) rotate(88)">יַרְדֵּן</text>
    <text x="0" y="0" font-size="15" opacity=".75" transform="translate(${proj(35.51, 31.55)[0]},${proj(35.51, 31.55)[1]}) rotate(84)">יָם הַמֶּלַח</text>
    <text x="0" y="0" font-size="15" opacity=".55" transform="translate(608,900) rotate(80)">מִדְבַּר יְהוּדָה</text>
    <text x="398" y="200" font-size="13" opacity=".6">הַכַּרְמֶל</text>
  </g>
  <g transform="translate(80,690)" class="compass">
    <circle r="44" fill="#ecdcb3" stroke="#3b2812" stroke-width="1.5"/><circle r="36" fill="none" stroke="#3b2812" stroke-width=".7"/>
    <path d="M0,-42 L7,-7 L42,0 L7,7 L0,42 L-7,7 L-42,0 L-7,-7Z" fill="#c9a45c" stroke="#3b2812" stroke-width="1.2"/>
    <path d="M0,-42 L7,-7 L0,0Z M42,0 L7,7 L0,0Z M0,42 L-7,7 L0,0Z M-42,0 L-7,-7 L0,0Z" fill="#3b2812"/>
    <text y="-50" text-anchor="middle" font-size="13" font-family="'Frank Ruhl Libre',serif" fill="#3b2812">צָפוֹן</text>
  </g>
  <g transform="translate(150,300)" class="ship" stroke="#3b2812" stroke-width="1.5" stroke-linejoin="round">
    <path d="M-34,8 Q0,24 34,8 L28,18 Q0,30 -28,18Z" fill="#8a5a2b"/>
    <path d="M0,8 V-34" fill="none"/><path d="M2,-32 Q22,-14 2,4Z" fill="#efdfb8"/><path d="M-2,-28 Q-18,-12 -2,2Z" fill="#e2cfa0"/>
    <path d="M-30,16 l-8,8 M-18,20 l-6,9 M-6,22 l-4,9 M6,22 l-2,9 M18,20 l0,9" fill="none"/>
    <path d="M2,-34 l10,-3 l-10,-3Z" fill="#9b1c1c"/>
  </g>
  <g transform="translate(70,860)" class="beast" fill="none" stroke="#3f5a55" stroke-width="2.4" stroke-linecap="round">
    <path d="M-30,0 q8,-14 16,0 q8,14 16,0 q8,-14 16,0"/><path d="M18,0 q6,-12 14,-8 l4,4 l-6,0" />
  </g>
  <g transform="translate(40,30)" class="cartouche">
    <path d="M0,0 h270 q-10,40 0,80 h-270 q10,-40 0,-80Z" fill="#efdfb8" stroke="#3b2812" stroke-width="2"/>
    <path d="M8,6 h254 q-8,34 0,68 h-254 q8,-34 0,-68Z" fill="none" stroke="#3b2812" stroke-width=".7"/>
    <text x="135" y="36" text-anchor="middle" font-family="'Frank Ruhl Libre',serif" font-weight="900" font-size="25" fill="#3b2812">אֶרֶץ יִשְׂרָאֵל</text>
    <text x="135" y="62" text-anchor="middle" font-family="'Frank Ruhl Libre',serif" font-size="15" fill="#5a3d1c">מַפַּת מִלְחֶמֶת הַחַשְׁמוֹנָאִים</text>
  </g>
  <rect width="${MAP_W}" height="${MAP_H}" fill="url(#vig)" pointer-events="none"/>
  <rect x="4" y="4" width="${MAP_W - 8}" height="${MAP_H - 8}" fill="none" stroke="#3b2812" stroke-width="3"/>
  <rect x="11" y="11" width="${MAP_W - 22}" height="${MAP_H - 22}" fill="none" stroke="#3b2812" stroke-width="1"/>
  <g id="fx"></g>`;
}

/* דגלים: מכבים – כחול וזהב עם פטיש; יוונים – ארגמן עם כוכב מוקדון */
const COLORS = { mac: "#1f4f8f", gre: "#9b1c1c", neu: "#8a7a5a" };
function bannerSVG(side, x, y, s = 1) {
  if (!side) return `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0 V-30" stroke="#3b2812" stroke-width="2"/><path d="M0,-30 h16 l-5,6 l5,6 h-16Z" fill="#cbb98f" stroke="#3b2812" stroke-width="1.2"/></g>`;
  const c = COLORS[side];
  const emblem = side === "mac"
    ? `<path d="M5,-25 h8 v3 h-3 v7 h-2 v-7 h-3Z" fill="#e8c65a"/>`
    : `<g transform="translate(10,-21)" fill="#e8c65a"><circle r="2.2"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M0,-6 L1,-2.5 L-1,-2.5Z" transform="rotate(${a})"/>`).join("")}</g>`;
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0 V-32" stroke="#3b2812" stroke-width="2"/><circle cy="-33" r="1.8" fill="#c9a45c"/><path d="M0,-31 h22 l-5,7 l5,7 h-22Z" fill="${c}" stroke="#2a1a0a" stroke-width="1.2"/>${emblem}</g>`;
}
