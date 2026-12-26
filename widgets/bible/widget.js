// Verse of the day. World English Bible (public domain). [reference, code on bible.com, theme, text]
const VERSES = [
  ["Philippians 4:13", "PHP.4.13", "Strength", "I can do all things through Christ, who strengthens me."],
  ["Psalm 23:1", "PSA.23.1", "Peace", "Yahweh is my shepherd: I shall lack nothing."],
  ["1 Corinthians 16:14", "1CO.16.14", "Love", "Let all that you do be done in love."],
  ["Psalm 119:105", "PSA.119.105", "Guidance", "Your word is a lamp to my feet, and a light for my path."],
  ["2 Corinthians 5:7", "2CO.5.7", "Strength", "For we walk by faith, not by sight."],
  ["1 Peter 5:7", "1PE.5.7", "Peace", "Casting all your worries on him, because he cares for you."],
  ["1 John 4:19", "1JN.4.19", "Love", "We love him, because he first loved us."],
  ["Philippians 4:4", "PHP.4.4", "Joy", "Rejoice in the Lord always! Again I will say, “Rejoice!”"],
  ["Proverbs 16:3", "PRO.16.3", "Guidance", "Commit your deeds to Yahweh, and your plans shall succeed."],
  ["Psalm 56:3", "PSA.56.3", "Strength", "When I am afraid, I will put my trust in you."],
  ["Matthew 5:8", "MAT.5.8", "Peace", "Blessed are the pure in heart, for they shall see God."],
  ["Lamentations 3:23", "LAM.3.23", "Joy", "They are new every morning. Great is your faithfulness."],
  ["Romans 12:21", "ROM.12.21", "Strength", "Don’t be overcome by evil, but overcome evil with good."],
  ["Hebrews 13:8", "HEB.13.8", "Peace", "Jesus Christ is the same yesterday, today, and forever."],
  ["Luke 1:37", "LUK.1.37", "Strength", "For nothing spoken by God is impossible."],
  ["Psalm 121:2", "PSA.121.2", "Guidance", "My help comes from Yahweh, who made heaven and earth."],
  ["Psalm 46:1", "PSA.46.1", "Strength", "God is our refuge and strength, a very present help in trouble."],
];
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

const P = (light, dark) => ({ light, dark }), FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#FFFFFF", "#14161C"), INK = P("#1F2430", "#F2F3F7"), GRAY = P("#1F2430B3", "#F2F3F7B3"), RED = "#B3263A", ACCENT = P("#B3263A", "#F07A8A");
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: ACCENT, color: INK, fullBleed: true, padding: 0, align: "topLeading", ...FULL };
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });

const today = ctx => dayOf(ctx.now, ctx.timeZone);
const pool = ctx => { const theme = settingsOf(ctx).option, some = VERSES.filter(v => v[2] === theme); return some.length ? some : VERSES; };
const verseOn = (ctx, day) => { const list = pool(ctx), pick = ctx.state.pick; return list[(day + (pick.day === day ? pick.n : 0)) % list.length]; };
const open = (v, ...label) => Link("https://www.bible.com/bible/206/" + v[1], ...label);

// The bookmark: hangs from the top edge and holds the date
const ribbon = (ctx, w, h, x, big) => {
  const day = today(ctx);
  return ZStack({ align: "bottom", width: w, height: h, offset: { x, y: 0 } },
    Path({ d: [["M", 0, 0], ["L", 1, 0], ["L", 1, 1], ["L", 0.5, 1 - 0.3 * w / h], ["L", 0, 1], ["Z"]], fill: RED, width: w, height: h }),
    VStack({ spacing: 6, padding: { bottom: w * 0.3 + 6 } },
      w > 30 ? t(sayDay(day, ctx.locale, { month: "short" }), 15, "semibold", { color: "#FFFFFF" }) : null,
      t(partsOf(day).n, big, "bold", { color: "#FFFFFF" })));
};
const another = (o, label = "Next verse") => Button({ action: "next" }, HStack({ height: 32, padding: { horizontal: 12 }, clip: "capsule", border: { color: { color: INK, opacity: 0.2 }, width: 1 }, ...o }, t(label, 15, "semibold")));
const verse = (v, font, lines) => t(v[3], font, "semibold", { lineLimit: lines, lineGap: font > 13 ? 3 : 1, accentable: true, ...LEFT });

const hero = (ctx, v, height, font) => VStack({ align: "leading", spacing: 0, height, ...LEFT, padding: { leading: 72 } },
  open(v, VStack({ align: "leading", spacing: 6, ...LEFT }, verse(v, font, 5), t(v[0], 15, "regular", { color: GRAY }))),
  Spacer({ minLength: 8 }), another());

const nextDays = ctx => List({ id: "days", spacing: 0 },
  Header({ height: 32 }, t("Coming up", 17, "semibold", LEFT)),
  [1, 2, 3, 4, 5, 6].map(k => { const day = today(ctx) + k, v = verseOn(ctx, day); return open(v, HStack({ spacing: 8, height: 34, maxWidth: "infinity" },
    t(sayDay(day, ctx.locale, { weekday: "short" }), 15, "semibold", { color: ACCENT, width: 40, frameAlign: "leading" }),
    t(v[0], 15, "semibold", LEFT), t(v[2], 15, "regular", { color: GRAY }))); }));

const month = ctx => { const p = partsOf(today(ctx)), n = daysInMonth(p.year, p.month);
  return VStack({ align: "leading", spacing: 8, ...LEFT }, t("Day " + p.n + " of " + n + " in " + sayDay(today(ctx), ctx.locale, { month: "long" }), 15, "regular", { color: GRAY }),
    Dots({ data: Array.from({ length: n }, (_, i) => (i < p.n ? 1 : 0)), columns: 16, gap: 0.3, color: ACCENT, width: 302, height: 38 })); };

widget = {
  layout: 2,
  settings: { option: { title: "Theme", type: "list", choices: ["All", "Strength", "Peace", "Love", "Joy", "Guidance"], default: "All" } },
  initialState: { pick: { day: 0, n: 0 } },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    next(ctx) { const day = today(ctx), old = ctx.state.pick; ctx.state.pick = { day, n: ((old.day === day ? old.n : 0) + 1) % pool(ctx).length }; },
  },
  leftOut: { small: ["next"] },
  render(ctx) {
    const f = ctx.family, v = verseOn(ctx, today(ctx)), len = v[3].length;
    if (f === "small") return ZStack(ROOT, ribbon(ctx, 28, 48, 20, 13),
      VStack({ align: "leading", spacing: 0, padding: 20, ...FULL, frameAlign: "topLeading" },
        t(v[0], 13, "regular", { color: GRAY, lineLimit: 2, lineGap: 0, width: 90, height: 32, frameAlign: "topLeading", margin: { leading: 34 } }),
        Spacer({ minLength: 4 }), verse(v, len < 40 ? 15 : 13, 5)));
    if (f === "medium") return ZStack(ROOT, ribbon(ctx, 40, 116, 20, 15),
      VStack({ align: "leading", spacing: 0, padding: { top: 20, bottom: 16, trailing: 20, leading: 74 }, ...FULL, frameAlign: "topLeading" },
        open(v, verse(v, 20, 3)), Spacer({ minLength: 4 }),
        HStack({ spacing: 8, margin: { trailing: -4 } }, t(v[0], 15, "regular", { color: GRAY, ...LEFT }), another({}, "Next"))));
    const big = len > 60 ? 17 : 20;
    if (f === "extraWide") return ZStack(ROOT, ribbon(ctx, 56, 190, 20, 28),
      HStack({ align: "top", spacing: 32, padding: 20, ...FULL },
        VStack({ align: "leading", spacing: 0, ...FULL }, hero(ctx, v, 210, 20), Spacer({ minLength: 12 }), month(ctx)), VStack({ ...FULL }, nextDays(ctx))));
    return ZStack(ROOT, ribbon(ctx, 56, 150, 20, 28),
      VStack({ align: "leading", spacing: 0, padding: 20, ...FULL },
        hero(ctx, v, 142, big), Spacer({ minLength: 8, maxHeight: f === "large" ? 8 : 24 }),
        f === "extraLarge" ? VStack({ align: "leading", spacing: 0, ...FULL }, month(ctx), Spacer({ minLength: 16, maxHeight: 24 }), nextDays(ctx)) : nextDays(ctx)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => VStack({ spacing: 0 }, Icon("book-open", { font: 20, style: "fill", label: "Bible verse" }), t(verseOn(ctx, today(ctx))[0].split(" ").pop(), 13, "semibold", { minScale: 0.6, color: "primary" })),
    rectangular: ctx => { const v = verseOn(ctx, today(ctx)); return VStack({ align: "leading", spacing: 0, ...LEFT }, t(v[0], 15, "semibold", { color: "primary", minScale: 0.6 }), t("Verse of the day", 15, "regular", { color: "primary" }), t(v[2], 15, "regular", { color: "secondary" })); },
    inline: ctx => Text(verseOn(ctx, today(ctx))[0]),
  },
};
