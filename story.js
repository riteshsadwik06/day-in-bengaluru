// "Live the day": one person, no facilitator. The day comes to you a moment at a time.
const STORY = ((DATA, T, E) => {
  const P = T.personas, K = E.K, M = DATA.meters, pick = a => a[Math.floor(Math.random() * a.length)], mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const neg = E.neg, sum = E.sum;
  const cost = (s, q) => { const c = T.costs[s.persona][q]; return { pay: { ...c.pay }, get: c.get || {}, or: c.or }; };
  function start(persona) { const s = { persona, id: "me", m: { ...P[persona].start }, round: 0, beat: null, queue: [], out: null, done: {}, left: [], loan: 0, diary: [], city: mix(DATA.city.filter(c => !c.election)).slice(0, 6), life: mix(DATA.life[persona]), asked: T.asked[persona].slice(), laptop: false, spent: 0, seen: [], paid: [], refused: 0 }; s.beat = { k: "open" }; return s; }
  function apply(s, d) { const r = {}; for (const k of K) if (d[k]) { const w = s.m[k]; s.m[k] = Math.max(0, Math.min(10, w + d[k])); if (s.m[k] !== w) r[k] = s.m[k] - w; if (w > 0 && !s.m[k] && !s.first) s.first = k; } return r; }
  function next(s) {
    s.out = null;
    if (s.queue.length) { s.beat = s.queue.shift(); return s; }
    if (s.round === 3 && !s.voted) { s.voted = true; s.beat = { k: "vote", cards: mix(DATA.policy).slice(0, 3) }; return s; }
    const dry = s.round && s.round < 6 ? K.filter(k => s.m[k] === 0) : [];
    if (dry.length && s.dryAt !== s.round) { s.dryAt = s.round; s.beat = { k: "dry", m: dry }; return s; }
    if (s.round >= 6) { s.beat = { k: "end" }; return s; }
    s.round++; s.news = s.city[s.round - 1]; const skip = s.rest; s.rest = false;
    s.queue = skip ? [] : T.plan[s.round - 1].map(x => x === "LIFE" ? { k: "life", c: s.life.shift() } : x === "ASKED" ? { k: "asked", a: s.asked.shift() } : T.solo[x] ? { k: "solo", q: x } : { k: "need", q: x });
    if (skip) T.plan[s.round - 1].forEach(x => { if (T.squares[x]) s.left.push(x); });
    const d = s.round > 1 ? { t: T.hoursBack, ...(s.loan && { m: -T.loanCosts }) } : {};
    s.beat = { k: "news", c: s.news, back: apply(s, d), rest: skip, hit: apply(s, s.news[s.persona][0]) }; return s;
  }
  // what you can do about the moment in front of you
  function options(s) {
    const b = s.beat, o = [], add = (id, l, pay, get, x) => { const ok = E.can(s, pay || {}); o.push({ id, l, pay: pay || {}, get: get || {}, off: !ok, need: ok ? "" : E.short(s, pay), ...x }); };
    if (b.k === "solo") { const t = T.solo[b.q], c = cost(s, b.q); add("do", t[s.persona][1], c.pay, c.get); if (c.or) add("or", "Pay for an auto instead", c.or, c.get); add("skip", t.skip[0], {}, {}, { soft: 1 }); }
    if (b.k === "need") { const w = T.squares[b.q].with; if (w === s.persona) { T.tips.forEach(([k, l]) => add("tip" + k, l, {}, { [k]: 1 })); } else { [0, 1, 2].filter(n => n > (b.tried ?? -1)).forEach(n => add("offer" + n, n ? `Offer ${n} Money` : "Ask it as a favour", n ? { m: n } : {}, {}, { hideCost: 1 })); add("skip", T.need[b.q].skip, {}, {}, { soft: 1 }); } }
    if (b.k === "asked") { const c = P[s.persona].helps.pay, pay = P[s.persona].laptopExtra ? sum(c, P[s.persona].laptopExtra) : c; add("yes", "Say yes, for 1 Money", pay, { m: 1 }); add("more", "Ask for 2 Money", pay, { m: 2 }, { maybe: 1 }); add("no", "Say no", {}, {}, { soft: 1 }); }
    if (b.k === "life") { const c = b.c; c.o.forEach((x, i) => { const pay = {}, get = {}; K.forEach(k => { if (x.d[k] < 0) pay[k] = -x.d[k]; if (x.d[k] > 0) get[k] = x.d[k]; }); o.push({ id: "life" + i, l: x.l || (K.some(k => x.d[k] > 0) ? "Good" : "Get through it"), pay, get, force: 1 }); }); if (c.ask && !b.tried) add("help", c.ask.l, c.ask.price ? { m: c.ask.price } : {}, c.ask.get, { maybe: 1 }); if (P[s.persona].network && !s.used) add("net", "Call the other women you work with: they'll cover for you", {}, {}, { once: 1 }); }
    if (b.k === "dry") { if (!s.loan) add("loan", `Take a loan on the app: ${DATA.rules.loanGives} ${M[b.m[0]]} now`, {}, { [b.m[0]]: DATA.rules.loanGives }, { note: "Then lose 1 Money in every part of the day" }); add("stop", "Stop and recover", {}, {}, { note: `Miss the next part of the day, get ${T.recover} back` }); }
    if (b.k === "vote") b.cards.forEach((c, i) => o.push({ id: "vote" + i, l: c.n, pay: {}, get: {}, note: "Who pays: " + c.who }));
    const cv = P[s.persona].convert; if (cv && ["solo", "need", "asked"].includes(b.k) && E.can(s, cv.pay) && o.some(x => x.off)) o.push({ id: "convert", l: `${cv.label}`, pay: cv.pay, get: cv.get, aside: 1 });
    return o;
  }
  const others = s => DATA.order.filter(k => k !== s.persona), size = d => K.reduce((n, k) => n + (d[k] || 0), 0);
  function elsewhere(s, q) { const mine = size(cost(s, q).pay), o = others(s).map(k => ({ k, pay: T.costs[k][q].pay, n: size(T.costs[k][q].pay) })).sort((a, b) => (s.seen.filter(x => x === a.k).length - s.seen.filter(x => x === b.k).length) * 1.2 + Math.abs(b.n - mine) - Math.abs(a.n - mine)); const x = o[0]; s.seen.push(x.k); return { k: x.k, text: T.solo[q][x.k][3], pay: x.pay }; }
  function choose(s, id) {
    const b = s.beat, o = options(s).find(x => x.id === id); if (!o || o.off) return s; let text = "", d = {}, other = null, who = null, good = true;
    if (id === "convert") { s.flash = apply(s, sum(neg(o.pay), o.get)); s.paid.push("time"); return s; }
    if (b.k === "solo") { const t = T.solo[b.q]; other = elsewhere(s, b.q); if (id === "skip") { text = t.skip[1]; s.left.push(b.q); } else { d = sum(neg(o.pay), o.get); text = id === "or" ? "The meter runs fast. You get home." : t[s.persona][2]; s.done[b.q] = o.pay; } }
    if (b.k === "need") {
      const w = T.squares[b.q].with; if (id === "skip") { text = b.tried !== undefined ? "You run out of people to ask." : "You decide not to bother anyone. It stays undone."; s.left.push(b.q); }
      else if (id.startsWith("tip")) { d = o.get; text = T.tipDone; s.done[b.q] = {}; }
      else { const n = +id.slice(5); who = w; if (Math.random() < T.yes[n]) { d = n ? { m: -n } : {}; text = pick(T.lines[w].yes); s.done[b.q] = o.pay; const hp = P[w].laptopExtra ? sum(P[w].helps.pay, P[w].laptopExtra) : P[w].helps.pay; other = { k: w, text: n ? `${DATA.personas[w].name} gained ${n} Money for it, and gave up more than you saw.` : `${DATA.personas[w].name} did it for nothing.`, pay: hp }; } else { text = pick(T.lines[w].no); good = false; b.tried = n; if (n < 2) { s.out = { text, d: {}, who, again: true }; return s; } } }
    }
    if (b.k === "asked") { who = b.a[0]; if (id === "no") { text = T.askedNo; s.refused++; } else if (id === "more" && Math.random() > .6) { text = T.haggle[1]; s.refused++; } else { d = sum(neg(o.pay), o.get); text = (id === "more" ? T.haggle[0] + " " : "") + b.a[2]; s.helped = (s.helped || 0) + 1; } }
    if (b.k === "life") { if (id === "net") { s.used = true; text = "Two messages and a missed call, and it's covered. You'll do the same for them."; } else if (id === "help") { who = pick(b.c.ask.who); if (Math.random() < .65) { d = sum(neg(o.pay), o.get); if (b.c.ask.helper && b.c.ask.get) d = b.c.ask.get; text = pick(T.lines[who].yes); } else { b.tried = 1; s.out = { text: pick(T.lines[who].no), d: {}, who, again: true }; return s; } } else { d = sum(neg(o.pay), o.get); text = K.some(k => d[k] > 0) && !K.some(k => d[k] < 0) ? "A bit of luck. You don't get many." : "You get through it. Nobody will ask about it tomorrow."; } }
    if (b.k === "dry") { if (id === "loan") { s.loan = 1; d = o.get; text = "The money lands in eleven seconds. The reminders start in an hour."; } else { s.rest = true; b.m.forEach(k => d[k] = T.recover); text = "You sit down. The day goes on without you."; } }
    if (b.k === "vote") { const c = b.cards[+id.slice(4)]; d = c[s.persona] || {}; s.policy = c; text = "You get your way, and it happens. Here's what it did."; }
    s.out = { text, d: apply(s, d), other, who, good, vote: b.k === "vote" ? s.policy : null }; return s;
  }
  function compare(s) { const q = Object.keys(s.done).filter(x => T.solo[x]); return DATA.order.map(k => ({ k, n: q.reduce((n, x) => n + size(T.costs[k][x].pay), 0) })); }
  return { start, next, options, choose, compare, size };
})(typeof DATA !== "undefined" ? DATA : require("./data.js"), typeof TALES !== "undefined" ? TALES : require("./storydata.js"), typeof ENGINE !== "undefined" ? ENGINE : require("./engine.js"));
if (typeof module !== "undefined") module.exports = STORY;
