// A line for today. The lines are original, written for this widget. [line, focus]
const ITEMS = [
  ["Start small. Start now.", "Focus"], ["Place one block at a time.", "Create"], ["Rest is part of the work.", "Calm"], ["Do the hard part first.", "Focus"],
  ["Make it, then make it better.", "Create"], ["Your pace is still forward.", "Calm"], ["Show up, even on the off days.", "Focus"], ["Begin before you feel ready.", "Create"],
  ["Slow progress is still progress.", "Calm"], ["One good hour beats a perfect plan.", "Focus"], ["Learn from it, then build again.", "Create"], ["Small steps still climb the hill.", "Calm"],
  ["Done today beats perfect someday.", "Focus"], ["Make the thing you wish existed.", "Create"], ["Take a breath, then the next step.", "Calm"],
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
const GROUND = P("#930660", "#61073F"), INK = "#FFFFFF", GRAY = P("#FFFFFFC7", "#FFFFFFB8"), ACCENT = "#FED2A0";
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: ACCENT, color: INK, design: "rounded", fullBleed: true, padding: 0, align: "topLeading", ...FULL };
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const today = ctx => dayOf(ctx.now, ctx.timeZone);
const pool = ctx => { const kind = settingsOf(ctx).option, some = ITEMS.filter(v => v[1] === kind); return some.length ? some : ITEMS; };
const itemOn = (ctx, day) => { const list = pool(ctx), pick = ctx.state.pick; return list[(day + (pick.day === day ? pick.n : 0)) % list.length]; };
const another = label => Button({ action: "next" }, HStack({ height: 32, padding: { horizontal: 12 }, clip: "capsule", border: { color: { color: INK, opacity: 0.25 }, width: 1 } }, t(label, 15, "semibold")));

// Seven stairs, one for each day of the week from Sunday. Solid up to today
const stairs = (ctx, w, h, names) => { const now = partsOf(today(ctx)).weekday, first = today(ctx) - now, gap = 4, one = (w - 6 * gap) / 7;
  return ZStack({ align: "bottom", width: w, label: "Day " + (now + 1) + " of 7 this week" }, HStack({ align: "bottom", spacing: gap, width: w }, [0, 1, 2, 3, 4, 5, 6].map(i => VStack({ spacing: 6 },
    RoundedRectangle({ radius: 4, fill: i <= now ? ACCENT : { color: INK, opacity: 0.25 }, width: one, height: Math.round(h * (i + 2) / 8) }),
    names ? t(sayDay(first + i, ctx.locale, { weekday: "narrow" }), 13, i === now ? "bold" : "regular", { color: i === now ? INK : GRAY }) : null)))); };
const weekday = ctx => t(sayDay(today(ctx), ctx.locale, { weekday: "long" }), 15, "regular", { color: GRAY, ...LEFT });
const line = (v, font, lines) => t(v[0], font, "bold", { lineLimit: lines, accentable: true, ...LEFT });
const nextDays = (ctx, n) => List({ id: "days", spacing: 0 }, Header({ height: 32 }, t("Coming up", 17, "semibold", LEFT)),
  Array.from({ length: n }, (_, i) => i + 1).map(k => HStack({ spacing: 8, height: 40, maxWidth: "infinity" },
    t(sayDay(today(ctx) + k, ctx.locale, { weekday: "short" }), 13, "semibold", { color: ACCENT, width: 40, frameAlign: "leading" }), t(itemOn(ctx, today(ctx) + k)[0], 13, "regular", { lineLimit: 2, ...LEFT }))));

widget = {
  layout: 2,
  settings: { option: { title: "Focus", type: "list", choices: ["All", "Focus", "Create", "Calm"], default: "All" } },
  initialState: { pick: { day: 0, n: 0 } },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    next(ctx) { const day = today(ctx), old = ctx.state.pick; ctx.state.pick = { day, n: ((old.day === day ? old.n : 0) + 1) % pool(ctx).length }; },
  },
  leftOut: { small: ["next"] },
  render(ctx) {
    const f = ctx.family, v = itemOn(ctx, today(ctx)), col = { align: "leading", spacing: 0, padding: 20, ...FULL };
    if (f === "small") return ZStack(ROOT, VStack(col, line(v, 17, 3), Spacer({ minLength: 6 }), stairs(ctx, ctx.width - 40, 44)));
    if (f === "medium") return ZStack(ROOT, HStack({ align: "bottom", spacing: 16, padding: 20, ...FULL },
      VStack({ align: "leading", spacing: 0, ...FULL }, line(v, 20, 3), Spacer({ minLength: 4 }), VStack({ margin: { leading: -4, bottom: -4 } }, another("Next line"))), stairs(ctx, 120, 96)));
    const top = VStack({ align: "leading", spacing: 6, ...LEFT }, weekday(ctx), t(v[0], 28, "bold", { lineLimit: 3, accentable: true, ...LEFT, height: 110, frameAlign: "topLeading" }));
    if (f === "extraWide") return ZStack(ROOT, HStack({ align: "top", spacing: 32, padding: 20, ...FULL },
      VStack({ align: "leading", spacing: 0, ...FULL }, top, Spacer({ minLength: 12, maxHeight: 16 }), another("Next line"), Spacer({ minLength: 12 }), stairs(ctx, 335, 96, true)), VStack(FULL, nextDays(ctx, 6))));
    if (f === "large") return ZStack(ROOT, VStack(col, top, Spacer({ minLength: 12, maxHeight: 16 }), another("Next line"), Spacer({ minLength: 12 }), stairs(ctx, ctx.width - 40, 100, true)));
    return ZStack(ROOT, VStack(col, top, Spacer({ minLength: 12, maxHeight: 12 }), another("Next line"), Spacer({ minLength: 12, maxHeight: 16 }), stairs(ctx, ctx.width - 40, 88, true), Spacer({ minLength: 12, maxHeight: 12 }), nextDays(ctx, 4)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Gauge({ value: partsOf(today(ctx)).weekday + 1, max: 7, valueLabel: sayDay(today(ctx), ctx.locale, { weekday: "short" }), label: "Week", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 0, ...LEFT }, t(itemOn(ctx, today(ctx))[0], 15, "semibold", { color: "primary", lineLimit: 3, lineGap: 0 })),
    inline: ctx => Text("Day " + (partsOf(today(ctx)).weekday + 1) + " of 7 this week"),
  },
};
