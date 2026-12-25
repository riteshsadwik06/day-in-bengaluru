// "Live the day": one person, no facilitator. The day comes to you a moment at a time, on the same rules as the room game.
const STORY = ((DATA, T, E) => {
  const P = DATA.personas, K = E.K, M = DATA.meters, R = DATA.rules, neg = E.neg, sum = E.sum;
  const pick = a => a[Math.floor(Math.random() * a.length)], mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const part = (d, sign) => Object.fromEntries(K.filter(k => sign * (d[k] || 0) > 0).map(k => [k, Math.abs(d[k])]));
  const task = (s, id) => E.taskOf(s, id), others = s => DATA.order.filter(k => k !== s.persona);
  const size = d => K.reduce((n, k) => n + (d[k] || 0), 0);

  function start(persona) {
    return { persona, m: { ...P[persona].start }, round: 0, beat: { k: "open" }, queue: [], out: null, done: {}, left: [], diary: [], loan: 0, gave: 0, got: 0, refused: 0, seen: [], notes: [],
      city: mix(DATA.city.filter(c => !c.election)).slice(0, R.rounds), life: mix(DATA.life[persona]), asked: T.asked[persona].slice() };
  }
  function apply(s, d) {
    const r = {};
    for (const k of K) if (d && d[k]) { const w = s.m[k]; s.m[k] = Math.max(0, Math.min(E.capOf(k), w + d[k])); if (s.m[k] !== w) r[k] = s.m[k] - w; if (w > 0 && !s.m[k] && !s.first) s.first = k; }
    return r;
  }
  // what the bell does at the end of each part of the day
  function bell(s) {
    const a = P[s.persona].after, notes = [], hit = (d, why) => { const r = apply(s, d); if (size(part(r, -1)) + size(part(r, 1))) notes.push([why, r]); };
    if (a && a.rounds.includes(s.round)) hit(a.change, a.why);
    if (s.loan && s.loan < s.round) hit({ m: -R.loanCost }, "Loan repayment");
    if (s.round === R.rounds) {
      for (const t of P[s.persona].tasks) if (t.duty && !s.done[t.id]) hit(t.duty, `Duty not done: ${t.name}`);
      for (const k of K) if (s.m[k] === 0) for (const [l, d] of P[s.persona].trades) if ((d[k] || 0) > 0 && K.every(y => (d[y] || 0) >= 0 || s.m[y] + d[y] >= 1)) { hit(d, `Automatic trade at the end of Night: ${l}`); break; }
    }
    s.notes = notes;
  }
  function next(s) {
    s.out = null;
    if (s.queue.length) { s.beat = s.queue.shift(); return s; }
    if (s.round && s.rung !== s.round) { s.rung = s.round; bell(s); }
    if (s.round >= R.rounds) { s.beat = { k: "end" }; return s; }
    const dry = s.round && s.round <= R.lastLoanRound && !s.loan ? K.filter(k => s.m[k] === 0) : [];
    if (dry.length && s.dryAt !== s.round) { s.dryAt = s.round; s.beat = { k: "dry", m: dry, notes: s.notes }; s.notes = []; return s; }
    if (s.round === R.policyAfter && !s.voted) { s.voted = true; s.beat = { k: "vote", cards: mix(DATA.policy).slice(0, 3), notes: s.notes }; s.notes = []; return s; }
    s.round++; const c = s.city[s.round - 1];
    s.queue = T.plan[s.persona][s.round - 1].map(id => ({ k: "task", id }));
    s.queue = s.queue.filter(b => !s.done[b.id]);
    if (R.lifeRounds.includes(s.round)) { const i = Math.max(0, s.life.findIndex(c => !E.stale(s, c))); s.queue.unshift({ k: "life", c: s.life.splice(i, 1)[0] }); }
    if (T.askedRounds.includes(s.round) && s.asked.length) s.queue.splice(-1, 0, { k: "asked", a: s.asked.shift() });
    s.beat = { k: "news", c, notes: s.notes, hit: apply(s, c[s.persona][0]) }; s.notes = []; return s;
  }
  // the going price for each kind of help, and the chance of a yes
  const going = code => { const h = E.helpInfo(code); return h && h.price ? h.price.m || 0 : 0; };
  const chance = (code, n) => ["chip", "sign2"].includes(code) ? .7 : n > going(code) ? 1 : n === going(code) ? .75 : .35;

  // what you can do about the moment in front of you
  function options(s) {
    const b = s.beat, o = [], add = (id, l, pay, get, x) => { const ok = E.can(s, pay || {}); o.push({ id, l, pay: pay || {}, get: get || {}, off: !ok, need: ok ? "" : E.short(s, pay), ...x }); };
    if (b.k === "task") {
      const t = task(s, b.id);
      t.ways.forEach((w, i) => {
        const x = E.wayInfo(w);
        if (!x.code) return add("way" + i, x.label, x.pay, x.get);
        if (["chip", "sign2"].includes(x.code)) { if (b.tried === undefined) add("way" + i, x.label, x.pay, x.get, { maybe: 1 }); return; }
        const g = going(x.code);
        [...new Set([0, g, g + 1])].filter(n => n > (b.tried ?? -1)).forEach(n => add(`way${i}:${n}`, `${x.label}: ${n ? `offer ₹${n}` : "ask as a favour"}`, sum(x.pay, n ? { m: n } : {}), x.get, { maybe: chance(x.code, n) < 1 }));
      });
      add("skip", t.goal ? "Skip this goal" : "Skip this task", {}, {}, { soft: 1, note: t.goal ? "You won't finish your day" : t.duty ? `If you don't, you lose ${K.filter(k => t.duty[k]).map(k => k === "m" ? `₹${-t.duty[k]}` : `${-t.duty[k]} ${M[k]}`).join(" and ")} at the end of Night` : "" });
    }
    if (b.k === "asked") {
      const h = Object.values(DATA.help).find(x => x.by === s.persona), g = h.price.m || 0;
      add("yes", g ? `Say yes, for ₹${g}` : "Say yes, as a favour", h.cost, g ? { m: g } : {}); add("more", `Ask for ₹${g + 1}`, h.cost, { m: g + 1 }, { maybe: 1 }); add("no", "Say no", {}, {}, { soft: 1 });
    }
    if (b.k === "life") {
      const c = b.c; c.o.forEach((x, i) => o.push({ id: "life" + i, l: x.l || "OK", pay: part(x.d, -1), get: part(x.d, 1), force: 1 }));
      if (c.ask && !b.tried) add("help", c.ask.l, c.ask.price ? { m: c.ask.price } : {}, c.ask.get, { maybe: 1 });
    }
    if (b.k === "dry") { b.m.forEach(k => add("loan" + k, `Take a loan`, {}, { [k]: R.loanGives }, { note: `One per game. You pay back ₹${R.loanCost} after each later round` })); add("stop", "Don't take a loan", {}, {}, { note: "If a meter is still at 0 when Night ends, you won't finish your day" }); }
    if (b.k === "vote") b.cards.forEach((c, i) => o.push({ id: "vote" + i, l: c.n, pay: {}, get: {}, note: "Who pays: " + c.who, mine: c[s.persona] || {} }));
    // at Night, say so when a choice would leave a meter at 0
    if (s.round === R.rounds && b.k === "task") o.forEach(x => { const z = K.filter(k => x.pay[k] && s.m[k] - x.pay[k] + (x.get[k] || 0) <= 0); if (!x.off && z.length) x.note = `Leaves ${z.map(k => M[k]).join(" and ")} at 0, so you won't finish your day`; });
    // trades cost no time in the day; offer them when they could matter
    if (["task", "asked", "life", "dry"].includes(b.k) && (b.k === "dry" || o.some(x => x.off) || K.some(k => s.m[k] <= 1))) P[s.persona].trades.forEach(([l, d], i) => { if (E.can(s, part(d, -1))) o.push({ id: "trade" + i, l, pay: part(d, -1), get: part(d, 1), aside: 1 }); });
    return o;
  }
  // a line from somebody else's diary at the same time of day
  function elsewhere(s) {
    const all = others(s).flatMap(k => T.plan[k][s.round - 1].map(id => ({ k, id, key: k + id }))).filter(x => !s.seen.includes(x.key)); if (!all.length) return null;
    const least = Math.min(...all.map(x => s.seen.filter(y => y.startsWith(x.k)).length)), x = pick(all.filter(x => s.seen.filter(y => y.startsWith(x.k)).length === least)); s.seen.push(x.key);
    const w = pick(P[x.k].tasks.find(t => t.id === x.id).ways.map(E.wayInfo).filter(w => !w.code)); return { k: x.k, text: `\u201c${w.diary}\u201d`, pay: w.pay, get: w.get, quote: 1 };
  }
  function finish(s, t, wi) { const w = E.wayInfo(t.ways[wi]); s.done[t.id] = { wi, round: s.round, diary: w.diary }; s.diary.push({ r: s.round, name: t.name, text: w.diary }); return `\u201c${w.diary}\u201d`; }
  function choose(s, id) {
    const b = s.beat, o = options(s).find(x => x.id === id); if (!o || o.off) return s; let text = "", d = {}, other = null, who = null, diary = false;
    if (id.startsWith("trade")) { s.flash = apply(s, sum(neg(o.pay), o.get)); if (b.k === "dry") { b.m = b.m.filter(k => s.m[k] === 0); if (!b.m.length) return next(s); } return s; }
    if (b.k === "task") {
      const t = task(s, b.id);
      if (id === "skip") { s.left.push(t.id); text = T.skip[t.goal ? "goal" : t.stretch ? "stretch" : t.duty ? "duty" : "everyday"]; other = elsewhere(s); }
      else {
        const [w, n] = id.slice(3).split(":").map(Number), x = E.wayInfo(t.ways[w]);
        if (x.code) {
          const h = E.helpInfo(x.code), any = h.by === "any"; who = any ? null : h.by;
          if (Math.random() >= chance(x.code, n || 0)) { b.tried = n || 0; s.out = { text: pick(any ? T.many.no : T.lines[who].no), d: {}, who, again: true }; return s; }
          s.got++; const said = pick(any ? T.many.yes : T.lines[who].yes); if (!any) other = { k: who, text: n ? `${P[who].name} was paid ₹${n}.` : `${P[who].name} did it for free.`, pay: h.cost, side: 1 };
          s.say = said;
        } else other = elsewhere(s);
        d = sum(neg(o.pay), o.get); text = finish(s, t, w); diary = true;
      }
    }
    if (b.k === "asked") { who = b.a[0]; if (id === "no") { text = T.askedNo; s.refused++; } else if (id === "more" && Math.random() > .6) { text = T.haggle[1]; s.refused++; } else { d = sum(neg(o.pay), o.get); text = (id === "more" ? T.haggle[0] + " " : "") + b.a[2]; s.gave++; if (/daughter/.test(b.a[1])) s.seen.push("tanyapickup"); } }
    if (b.k === "life") {
      if (id === "help") { who = pick(b.c.ask.who); if (Math.random() < .65) { d = sum(neg(o.pay), o.get); s.got++; text = pick(T.lines[who].yes); } else { b.tried = 1; s.out = { text: pick(T.lines[who].no), d: {}, who, again: true }; return s; } }
      else { d = sum(neg(o.pay), o.get); text = K.some(k => d[k] > 0) && !K.some(k => d[k] < 0) ? "Some good news today." : "You deal with it and carry on."; }
    }
    // a card about something already on the list settles that too
    if (b.k === "life") {
      const x = E.sameThing(s, b.c), t = x && x.task && task(s, x.task);
      if (t && !s.done[t.id]) { const l = id === "help" ? x.ask : x.ways[+id.slice(4)] || x.ways[0]; s.done[t.id] = { wi: 0, round: s.round, diary: l }; s.diary.push({ r: s.round, name: t.name, text: l }); s.left = s.left.filter(i => i !== t.id); s.queue = s.queue.filter(q => q.id !== t.id); }
    }
    if (b.k === "dry") { if (id.startsWith("loan")) { s.loan = s.round; d = o.get; text = "You take the loan. You'll pay back ₹1 after each later round."; } else text = "You carry on without a loan."; }
    if (b.k === "vote") { const c = b.cards[+id.slice(4)]; d = c[s.persona] || {}; s.policy = c; text = "Your choice goes ahead. This is what it does for each persona."; }
    s.out = { text, said: s.say || "", d: apply(s, d), other, who, diary, vote: b.k === "vote" ? s.policy : null }; s.say = ""; return s;
  }
  const outcome = s => E.outcome(s);
  return { start, next, options, choose, outcome, size };
})(typeof DATA !== "undefined" ? DATA : require("./data.js"), typeof TALES !== "undefined" ? TALES : require("./storydata.js"), typeof ENGINE !== "undefined" ? ENGINE : require("./engine.js"));
if (typeof module !== "undefined") module.exports = STORY;
