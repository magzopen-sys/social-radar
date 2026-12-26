// Subscribers on the way to a goal, from the person's vidIQ connector. It calls only the tool that costs no vidIQ credits.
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
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
{ const call = connector.call, json = t => { try { const x = typeof t === "string" ? JSON.parse(t) : t; return typeof x === "object" ? x : null; } catch {} }, inner = d => (d && Object.keys(d).join() === "result" ? json(d.result) : null); connector.call = async (tool, input) => { const r = await call(tool, input), d = inner(r.data) ?? json(r.text) ?? (r.text[0] === "{" ? json("[" + r.text.replace(/\}\s*\n\{/g, "},{") + "]") : null) ?? r.data; return { text: r.text, data: d?.result === null && Object.keys(d).length === 1 ? null : inner(d) ?? d }; }; }
const read = async (ctx, tool, input) => { const s = ctx.state; if (s.byTap && !ctx.isTap) return null; if (s.tapUntil > ctx.now) input = s.tapInput; try { const r = await connector.call(tool, input); if (s.tapInput && !s.tapUntil) s.byTap = s.tapInput = null; s.tapUntil = 0; return s.byTap && !r.text && !r.data ? null : r; } catch (e) { if (e.confirm) { s.tapUntil = ctx.now + 20000; s.tapInput = input; } else if (!e.message.endsWith("only in an action, after a tap")) throw e; s.byTap = true; return null; } };

const P = (light, dark) => ({ light, dark }), FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#161513", "#161513"), INK = "#F6EDD3", GRAY = "#F6EDD3B8", ACCENT = "#DCC57F";
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: ACCENT, color: INK, fullBleed: true, padding: 20, align: "leading", spacing: 0, ...FULL };
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const gray = (s, font = 15, o = {}) => t(s, font, "regular", { color: GRAY, ...o });
const EVERY = 60, OLD = 2 * EVERY * 60000, num = v => (Number.isFinite(v) ? v : null);
const short = n => { const [d, u] = n >= 999.5e6 ? [1e9, "B"] : n >= 999500 ? [1e6, "M"] : n >= 1000 ? [1e3, "K"] : [1, ""], v = n / d; return String(d > 1e3 || (d > 1 && v < 100) ? Math.round(v * 10) / 10 : Math.round(v)) + u; };
const today = ctx => dayOf(ctx.now, ctx.timeZone);

// One hundred blocks, 1 for each percent of the goal, from the bottom row up
const wall = (ctx, columns, w, h) => { const s = ctx.state, goal = settingsOf(ctx).goal, rows = 100 / columns, done = Math.min(100, Math.floor(100 * (s.subs ?? 0) / goal));
  return Dots({ data: Array.from({ length: 100 }, (_, i) => ((rows - 1 - Math.floor(i / columns)) * columns + i % columns < done ? 1 : 0)), columns, gap: 0.2, shape: "square", color: ACCENT, empty: { color: INK, opacity: 0.2 }, width: w, height: h, label: "Blocks filled toward the goal" }); };
const left = ctx => { const goal = settingsOf(ctx).goal, n = goal - (ctx.state.subs ?? 0);
  return n <= 0 ? "Goal reached" : Math.floor(100 * (ctx.state.subs ?? 0) / goal) + "%, " + short(n) + " to go"; };
// Views since the last earlier day that the widget has seen, else all views
const recent = ctx => { const s = ctx.state, before = Object.keys(s.log).map(Number).filter(d => d < today(ctx)).sort((a, b) => b - a)[0];
  if (s.views === null) return "Views hidden";
  return before !== undefined && s.views > s.log[before] ? "+" + short(s.views - s.log[before], ctx) + " views since " + sayDay(before, ctx.locale, { weekday: "short" }) : short(s.views, ctx) + " total views"; };
const aged = ctx => ctx.state.byTap || ctx.now - ctx.state.at > OLD;
const refresh = ctx => { const tap = ctx.state.tapUntil > ctx.now;
  return Button({ action: "refresh" }, tap ? t("Tap again", 13, "semibold", { height: 32, fixedSize: true }) : Icon("arrow-clockwise", { label: "Refresh", font: 17, color: GRAY, width: 32, height: 32, frameAlign: "trailing" })); };
const top = (ctx, button) => HStack({ spacing: 4, height: 32, maxWidth: "infinity" },
  button && ctx.state.tapUntil > ctx.now ? Spacer({ minLength: 0 }) : aged(ctx) ? Text({ date: ctx.state.at, style: "relative" }, { font: 13, color: GRAY, lineLimit: 1, minScale: 0.7, ...LEFT }) : gray("Subscribers", 15, LEFT), button ? refresh(ctx) : null);
const count = (ctx, font) => t(ctx.state.subs === null ? "Hidden" : short(ctx.state.subs, ctx), font, "bold", { contentTransition: "numericText", accentable: true, ...LEFT });
const studio = (...label) => Link("https://studio.youtube.com/", ...label);
const hero = (ctx, button = true) => HStack({ spacing: 16, height: 122, maxWidth: "infinity" }, wall(ctx, 10, 122, 122), VStack({ align: "leading", spacing: 0, ...FULL }, top(ctx, button),
  studio(VStack({ align: "leading", spacing: 4, ...LEFT }, count(ctx, 34), t(left(ctx), 15, "semibold", LEFT), gray(recent(ctx), 13, { ...LEFT, padding: { top: 3 } })))));
const marks = ctx => { const n = ctx.state.subs ?? 0, goal = settingsOf(ctx).goal, unit = Math.pow(10, Math.max(2, Math.floor(Math.log10(Math.max(n, 100))) - 1));
  return [...new Set([1, 2, 5, 10].map(k => (Math.floor(n / (unit * k)) + 1) * unit * k).concat(goal > n ? goal : []))].sort((a, b) => a - b); };
const pair = (name, value, height) => HStack({ spacing: 8, height, maxWidth: "infinity" }, t(name, 15, "semibold", LEFT), gray(value, 15));
const next = (ctx, height, pad = 0) => List({ id: "marks", spacing: 0 }, Header({ height: 32, padding: { trailing: pad } }, t("Next marks", 17, "semibold", LEFT)),
  marks(ctx).map(m => pair(short(m, ctx), short(m - (ctx.state.subs ?? 0), ctx) + " to go", height)));
const facts = (ctx, height) => { const s = ctx.state; return VStack({ spacing: 0, maxWidth: "infinity" }, pair("Total views", s.views === null ? "Hidden" : short(s.views, ctx), height),
  pair("Videos", s.videos === null ? "Hidden" : s.videos.toLocaleString(ctx.locale), height), pair("Views per video", s.views && s.videos ? short(Math.round(s.views / s.videos), ctx) : "None yet", height)); };

widget = {
  layout: 2,
  settings: { goal: { title: "Goal", type: "number", min: 1000, max: 500000000, step: 1000, default: 1000000 } },
  initialState: { subs: null, views: null, videos: null, log: {}, at: 0, byTap: null, tapUntil: 0, tapInput: null },
  refreshMinutes: EVERY,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await read(ctx, "vidiq_user_channels", {});
    if (!r) return;
    const all = r.data && r.data.channels;
    if (!Array.isArray(all)) throw new Error("vidiq_user_channels gave another shape");
    const s = ctx.state, c = all.filter(Boolean).sort((a, b) => (b.subscriberCount ?? 0) - (a.subscriberCount ?? 0))[0];
    s.subs = num(c?.subscriberCount); s.views = num(c?.viewCount); s.videos = num(c?.videoCount); s.none = !c; s.at = ctx.now;
    if (s.views !== null) s.log = Object.fromEntries(Object.entries({ ...s.log, [today(ctx)]: s.views }).sort((a, b) => a[0] - b[0]).slice(-7));
  },
  timeline(ctx) { const s = ctx.state; return [s.tapUntil > ctx.now ? { at: s.tapUntil, state: { tapUntil: 0 } } : null, s.at && s.at + OLD + 1000 > ctx.now ? { at: s.at + OLD + 1000, state: {} } : null].filter(Boolean).sort((a, b) => a.at - b.at); },
  actions: { refresh(ctx) { ctx.isTap = true; return widget.load(ctx); } },
  render(ctx) {
    const f = ctx.family, s = ctx.state, small = f === "small";
    if (!s.at || s.none) { const word = s.none ? "No channel" : s.byTap ? "Subscribers" : ctx.loadError ? "No count now" : "Opening";
      return VStack(ROOT, s.byTap ? Button({ action: "refresh" }, t(s.tapUntil > ctx.now ? "Tap again" : "Load", 15, "semibold", { height: 36, padding: { horizontal: 16 }, border: { color: { color: INK, opacity: 0.3 }, width: 1 }, clip: "capsule" })) : HStack({ height: 36 }, small ? gray("YouTube", 15) : refresh(ctx)),
        Spacer({ minLength: 4 }), t(word, small ? 17 : 28, "bold", LEFT), Spacer({ minLength: 4 }), small || f === "medium" ? wall(ctx, 25, ctx.width - 40, small ? 19 : 48) : wall(ctx, 10, 200, 200)); }
    if (small) return VStack(ROOT, top(ctx, s.byTap), count(ctx, 34), gray(left(ctx), 13, LEFT), Spacer({ minLength: 4 }), wall(ctx, 25, ctx.width - 40, 19));
    if (f === "medium") return VStack(ROOT, hero(ctx));
    if (f === "large") return VStack(ROOT, hero(ctx), Spacer({ minLength: 12, maxHeight: 12 }), next(ctx, 38));
    if (f === "extraWide") return HStack({ ...ROOT, align: "top", spacing: 32 }, VStack({ spacing: 0, ...FULL }, hero(ctx, false), Spacer({ minLength: 16 }), facts(ctx, 56)), ZStack({ align: "topTrailing", ...FULL }, next(ctx, 56, 36), refresh(ctx)));
    return VStack(ROOT, hero(ctx), Spacer({ minLength: 16, maxHeight: 16 }), facts(ctx, 38), Spacer({ minLength: 16, maxHeight: 16 }), next(ctx, 42));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Gauge({ value: Math.min(ctx.state.subs ?? 0, settingsOf(ctx).goal), max: settingsOf(ctx).goal, valueLabel: ctx.state.subs === null ? "Subs" : short(ctx.state.subs, ctx), label: "Subs", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 3, ...LEFT }, Text("Subscribers", { font: 15, weight: "semibold" }), Text(ctx.state.at ? count1(ctx) : "Not loaded", { font: 15, lineLimit: 1, minScale: 0.6 }), Progress({ value: Math.min(ctx.state.subs ?? 0, settingsOf(ctx).goal), total: settingsOf(ctx).goal })),
    inline: ctx => Text(ctx.state.subs === null ? "Subscribers" : short(ctx.state.subs, ctx) + " subscribers"),
  },
};
const count1 = ctx => (ctx.state.subs === null ? "Hidden" : short(ctx.state.subs, ctx) + ", " + left(ctx));
