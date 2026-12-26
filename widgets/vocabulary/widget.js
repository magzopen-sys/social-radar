// Word of the day. [word, kind, meaning, example]
const ITEMS = [
  ["serendipity", "Noun", "a happy find by chance", "We met by pure serendipity."], ["candid", "Adjective", "honest and direct", "Give me your candid opinion."],
  ["resilient", "Adjective", "quick to recover", "She stayed resilient after the loss."], ["catalyst", "Noun", "a spark for change", "That video was a catalyst for growth."],
  ["meticulous", "Adjective", "careful with details", "He is meticulous about every edit."], ["ephemeral", "Adjective", "lasting a short time", "Internet fame can be ephemeral."],
  ["nuance", "Noun", "a subtle difference", "The joke lost its nuance in text."], ["tenacious", "Adjective", "refusing to give up", "A tenacious player never quits."],
  ["lucid", "Adjective", "clear and easy to follow", "He gave a lucid explanation."], ["zenith", "Noun", "the highest point", "The band was at its zenith."],
  ["eloquent", "Adjective", "speaking clearly and well", "Her speech was short but eloquent."], ["pragmatic", "Adjective", "focused on what works", "We need a pragmatic plan."],
  ["kinship", "Noun", "a feeling of being close", "He felt a kinship with his team."], ["ubiquitous", "Adjective", "found everywhere", "Phones are ubiquitous now."], ["ardent", "Adjective", "full of passion", "She is an ardent fan."],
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
const GROUND = P("#E0C8FE", "#2E1C41"), INK = P("#261736", "#F5EEFF"), GRAY = P("#261736BF", "#F5EEFFB8"), ACCENT = P("#5D258B", "#D7B6FF");
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: ACCENT, color: INK, fullBleed: true, padding: 0, align: "topLeading", ...FULL };
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const today = ctx => dayOf(ctx.now, ctx.timeZone);
const pool = ctx => { const kind = settingsOf(ctx).option, some = ITEMS.filter(v => v[1] === kind); return some.length ? some : ITEMS; };
const itemOn = (ctx, day) => { const list = pool(ctx), pick = ctx.state.pick; return list[(day + (pick.day === day ? pick.n : 0)) % list.length]; };
const another = label => Button({ action: "next" }, HStack({ height: 32, padding: { horizontal: 12 }, clip: "capsule", border: { color: { color: INK, opacity: 0.25 }, width: 1 } }, t(label, 15, "semibold")));

// The dictionary's thumb tab: hangs from the top edge and holds the first letter
const tab = (v, w, h, font) => ZStack({ align: "bottom", width: w, height: h + 12, offset: { x: 20, y: -12 } }, RoundedRectangle({ radius: 12, fill: ACCENT, width: w, height: h + 12 }),
  t(v[0][0].toUpperCase(), font, "bold", { color: GROUND, padding: { bottom: 8 } }));
const word = (v, font) => t(v[0], font, "bold", { accentable: true, ...LEFT });
const gray = (s, font = 15, o = {}) => t(s, font, "regular", { color: GRAY, ...LEFT, ...o });
const hero = (v, height) => VStack({ align: "leading", spacing: 0, height, ...LEFT, padding: { leading: 72 } }, word(v, height < 150 ? 28 : 34), t(v[2], 17, "regular", { ...LEFT, padding: { top: 4 } }),
  gray(v[3], 15, { lineLimit: 2, padding: { top: 6 } }), Spacer({ minLength: 8 }), another("Next word"));
const more = ctx => List({ id: "words", spacing: 0 }, Header({ height: 32 }, t("More words", 17, "semibold", LEFT)),
  [1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => ITEMS[(ITEMS.indexOf(itemOn(ctx, today(ctx))) + k) % ITEMS.length]).map(v => HStack({ spacing: 8, height: ctx.family === "extraWide" ? (ctx.height - 73) / 7 : 34, maxWidth: "infinity" }, t(v[0], 15, "semibold", LEFT), t(v[2], 15, "regular", { color: GRAY, fixedSize: true }))));

widget = {
  layout: 2,
  settings: { option: { title: "Kind of word", type: "list", choices: ["All", "Noun", "Adjective"], default: "All" } },
  initialState: { pick: { day: 0, n: 0 } },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    next(ctx) { const day = today(ctx), old = ctx.state.pick; ctx.state.pick = { day, n: ((old.day === day ? old.n : 0) + 1) % pool(ctx).length }; },
  },
  leftOut: { small: ["next"] },
  render(ctx) {
    const f = ctx.family, v = itemOn(ctx, today(ctx));
    if (f === "small") return ZStack(ROOT, tab(v, 32, 48, 17), VStack({ align: "leading", spacing: 0, padding: 20, ...FULL },
      gray(v[1], 15, { padding: { leading: 40 }, height: 22 }), Spacer({ minLength: 4 }), word(v, 17), gray(v[2], 15, { lineLimit: 2, padding: { top: 4 } })));
    if (f === "medium") return ZStack(ROOT, tab(v, 48, 72, 28), VStack({ align: "leading", spacing: 0, padding: { top: 20, bottom: 20, trailing: 20, leading: 84 }, ...FULL },
      HStack({ spacing: 8, margin: { trailing: -4 } }, word(v, 28), another("Next")), t(v[2], 15, "regular", { ...LEFT, padding: { top: 4 } }), Spacer({ minLength: 6 }), gray(v[3], 15, { lineLimit: 2 })));
    if (f === "extraWide") return ZStack(ROOT, tab(v, 56, 96, 34), HStack({ align: "top", spacing: 32, padding: 20, ...FULL }, VStack(FULL, hero(v, 318)), VStack(FULL, more(ctx))));
    return ZStack(ROOT, tab(v, 56, 96, 34), VStack({ align: "leading", spacing: 0, padding: 20, ...FULL }, hero(v, f === "large" ? 146 : 170), Spacer({ minLength: 0, maxHeight: f === "large" ? 0 : 24 }), more(ctx)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => VStack({ spacing: 0 }, Icon("book-open", { font: 20, style: "fill", label: "Word of the day" }), t(itemOn(ctx, today(ctx))[0], 13, "semibold", { minScale: 0.6, color: "primary" })),
    rectangular: ctx => { const v = itemOn(ctx, today(ctx)); return VStack({ align: "leading", spacing: 0, ...LEFT }, t(v[0], 15, "semibold", { color: "primary" }), t(v[2], 15, "regular", { color: "primary", lineLimit: 2, lineGap: 0 })); },
    inline: ctx => Text("Word: " + itemOn(ctx, today(ctx))[0]),
  },
};
