// The rules. Every phone replays the same ordered list of events, so all phones always agree.
const ENGINE = (DATA => {
  const K = ["t", "m", "e", "s"], R = DATA.rules, P = DATA.personas, SQ = { ...DATA.squares, ...DATA.extras };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuffle = (n, r) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const neg = d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, -v]));
  const sum = (a, b) => { const o = { ...a }; for (const k in b) o[k] = (o[k] || 0) + b[k]; return o; };
  const clone = o => JSON.parse(JSON.stringify(o));

  function fresh() { return { made: false, phase: "lobby", round: 0, players: {}, order: [], asks: {}, city: null, cityLog: [], vote: null, votes: [], lifeAt: {}, trades: [], undo: {}, n: 0, skipped: [], laws: [], gifts: [], feed: [] }; }
  // change a player's meters, remembering why
  function change(S, p, d, why) {
    const real = {};
    for (const k of K) if (d[k]) { const was = p.m[k]; p.m[k] = Math.max(0, Math.min(10, was + d[k])); if (p.m[k] !== was) real[k] = p.m[k] - was; if (was > 0 && p.m[k] === 0) p.hit[k] = true; }
    p.log.push({ r: S.round, why, d: real });
  }
  const can = (p, pay) => K.every(k => p.m[k] >= (pay[k] || 0));
  const short = (p, pay) => K.filter(k => p.m[k] < (pay[k] || 0)).map(k => `${pay[k] - p.m[k]} more ${DATA.meters[k]}`).join(" and ");
  function cost(S, p, sq) {
    const c = DATA.costs[p.persona][sq], q = SQ[sq], o = { pay: { ...c.pay }, get: c.get || {}, or: c.or, note: c.note, at: c.at || q.at, name: c.name || q.name, extra: "" };
    if (q.rush && R.rushRounds.includes(S.round) && !P[p.persona].noRush) { o.pay = sum(o.pay, { t: 1 }); o.extra = "rush hour"; }
    if (q.online && P[p.persona].laptopExtra && !p.laptop) { o.pay = sum(o.pay, P[p.persona].laptopExtra); o.extra = "1 extra for the shared laptop"; }
    for (const l of S.laws || []) if (l.lasts[sq]) for (const k in l.lasts[sq]) if (o.pay[k]) o.pay[k] = Math.max(0, o.pay[k] + l.lasts[sq][k]);
    if (q.from && S.round && S.round < q.from) o.later = DATA.rounds[q.from - 1][0];
    return o;
  }
  const helpPay = p => { const h = P[p.persona]; return h.laptopExtra && !p.laptop ? sum(h.helps.pay, h.laptopExtra) : h.helps.pay; };
  const alive = S => S.order.map(i => S.players[i]).filter(p => !p.gone);
  const twins = (S, p) => alive(S).filter(q => q.id !== p.id && q.persona === p.persona);
  // who can be asked for a square
  function helpers(S, p, sq) {
    const w = SQ[sq].with;
    if (w !== p.persona) return alive(S).filter(q => q.persona === w);
    const t = twins(S, p); return t.length ? t : alive(S).filter(q => q.id !== p.id);
  }
  const busy = (S, p) => Object.values(S.asks).find(a => a.from === p.id && a.status === "open");
  // why a player can't act now ("" = can)
  function blocked(S, p) {
    if (S.phase !== "act") return "Wait for the round to start";
    if (p.sit) return "You are sitting this round out";
    if (p.life && !p.life.done) return "Deal with your Life card first";
    if (p.enough) return "You said you are done this round";
    if (p.acts >= R.actionsPerRound) return `You have done ${R.actionsPerRound} things this round`;
    return "";
  }
  function score(p) {
    const done = Object.keys(p.done), together = done.filter(q => SQ[q].with).length, low = Math.min(...K.map(k => p.m[k]));
    const total = done.length * R.score.task + together * R.score.togetherExtra + low * R.score.lowest;
    return { tasks: done.length, together, low, total, typical: R.typical[p.persona], diff: total - R.typical[p.persona] };
  }
  function pickPersona(S) { const n = k => alive(S).filter(p => p.persona === k).length; return DATA.order.reduce((a, b) => n(b) < n(a) ? b : a); }
  // you can only move to a persona with fewer people, so a room never ends up with two Tanyas and no Manju
  function canBe(S, p, k) { const n = x => alive(S).filter(q => q.persona === x).length; return k !== p.persona && n(k) < n(p.persona); }
  function setPersona(p, k) { p.persona = k; p.m = { ...P[k].start }; p.network = P[k].network || 0; }

  function drawLife(S, p) {
    const k = p.persona; if (!S.lifeAt[k]) S.lifeAt[k] = { deck: shuffle(DATA.life[k].length, S.rand), i: 0 };
    const D = S.lifeAt[k]; p.life = { card: D.deck[D.i++ % D.deck.length], done: false, signed: [] };
  }
  function lifeCard(p) { return p.life && DATA.life[p.persona][p.life.card]; }
  function finishLife(S, p, d, how) {
    const c = lifeCard(p); p.life.done = true; p.life.how = how; change(S, p, d, c.n);
    if (c.twins) twins(S, p).forEach(q => change(S, q, c.twins, c.n));
    Object.values(S.asks).forEach(a => { if (a.from === p.id && a.kind === "life" && a.status === "open") a.status = "gone"; });
  }
  function openVote(S, back, at) { S.started = at;
    const left = [...DATA.policy.keys()].filter(i => !S.votes.some(v => v.win === i)), o = shuffle(left.length, S.rand).slice(0, 3).map(i => left[i]);
    S.vote = { cards: o, by: {}, back }; S.phase = "vote";
  }
  const tally = (S, v, weigh) => v.cards.map(c => Object.entries(v.by).reduce((n, [id, x]) => n + (x === c ? (weigh ? P[S.players[id].persona].vote : 1) : 0), 0));
  const top = (cards, t) => cards[t.indexOf(Math.max(...t))];

  const DO = {
    create(S, a) { if (S.made) return; S.made = true; S.rand = rng(a.seed); S.cityDeck = shuffle(DATA.city.length, S.rand); const el = S.cityDeck.findIndex(c => DATA.city[c].election); const at = R.secondVoteRound - 1; [S.cityDeck[el], S.cityDeck[at]] = [S.cityDeck[at], S.cityDeck[el]]; S.minutes = a.minutes || R.minutesPerRound; S.host = a.by; S.build = a.v; S.games = 0; },
    again(S, a) { // same room, new day: everyone stays in and becomes the next persona along
      if (S.phase !== "end") return; const L = alive(S), keep = { minutes: S.minutes, n: S.n, games: S.games + 1 }, v = S.build;
      Object.keys(S).forEach(k => delete S[k]); Object.assign(S, fresh()); DO.create(S, { ...a, v }); Object.assign(S, keep);
      for (const o of L) { const n = k => alive(S).filter(p => p.persona === k).length, min = Math.min(...DATA.order.map(n)), next = DATA.order[(DATA.order.indexOf(o.persona) + 1) % DATA.order.length], free = DATA.order.filter(k => n(k) === min);
        DO.join(S, { by: o.id, name: o.name, bot: o.bot, persona: n(next) === min ? next : free.find(k => k !== o.persona) || free[0] }); S.players[o.id].claims = o.claims; }
    },
    join(S, a) {
      const old = S.players[a.by]; if (old) {
        if (old.gone && old.leftAt !== S.round) { old.acts = 0; old.sit = false; old.life = null; old.dry = null; old.mustSit = false; old.laptop = false; old.hit = {}; delete S.undo[old.id]; }
        old.gone = old.removed = old.enough = false; if (a.name) old.name = String(a.name).slice(0, 18); return; }
      const p = { id: a.by, name: String(a.name || "Player").slice(0, 18), done: {}, acts: 0, hit: {}, log: [], loan: null, sit: false, extra: [], gave: 0, refused: 0, bot: !!a.bot };
      setPersona(p, P[a.persona] ? a.persona : pickPersona(S)); S.players[p.id] = p; S.order.push(p.id);
      if (S.round > 0) p.lateAt = S.round; if (S.round > 0) change(S, p, { t: -Math.min(R.lateTime, p.m.t - 1) }, "Silk Board Special: joined late");
    },
    persona(S, a) { const p = S.players[a.by]; if (p && P[a.persona] && S.phase === "lobby" && canBe(S, p, a.persona)) setPersona(p, a.persona); },
    takehost(S, a) { S.host = a.by; }, // run the game from another screen
    claim(S, a) { const p = S.players[a.by]; if (p) { p.claims = (p.claims || 0) + 1; if (p.gone) DO.join(S, { by: p.id }); } }, // same person, another phone
    leave(S, a) { if (S.players[a.by]) DO.remove(S, { who: a.by, own: true }); },
    remove(S, a) { const p = S.players[a.who]; if (p && !p.gone) { p.gone = true; p.removed = !a.own; p.leftAt = S.round; Object.values(S.asks).forEach(x => { if ((x.from === p.id || x.to === p.id) && x.status === "open") x.status = "gone"; }); } },
    next(S, a) { // facilitator: show the next City card
      if (!["lobby", "between"].includes(S.phase) || !alive(S).length) return;
      let r = S.round + 1; if (a.skip && S.round === R.rounds - 2) { S.skipped.push(r); r++; }
      if (r > R.rounds) return;
      S.round = r; S.phase = "news"; S.city = S.cityDeck[r - 1]; S.cityLog.push(S.city); S.shield = {};
      for (const p of alive(S)) { p.acts = 0; p.sit = false; p.enough = false; p.life = null; p.laptop = false; p.used = {}; p.isNew = null; p.cityT = 0;
        if (R.newNeeds.includes(r)) { const o = DATA.order.filter(k => k !== p.persona && alive(S).some(q => q.persona === k)), ids = Object.keys(DATA.extras).filter(x => o.includes(DATA.extras[x].with) && !p.extra.includes(x)), last = p.extra.length && SQ[p.extra[p.extra.length - 1]].with, pool = ids.filter(x => o.length < 2 || SQ[x].with !== last); if (pool.length) p.extra.push(p.isNew = pool[Math.floor(S.rand() * pool.length)]); } }
    },
    dry(S, a) { // loan or sit out
      const p = S.players[a.by]; if (!p || !p.dry || !["between", "vote", "news"].includes(S.phase)) return;
      if (a.loan && p.dryAt <= R.lastLoanRound && p.loan === null && p.m[a.k] === 0 && p.dry.includes(a.k)) { p.loan = { round: p.dryAt, k: a.k }; S.feed.push({ k: "loan", p: p.id, m: a.k, r: S.round }); change(S, p, { [a.k]: R.loanGives }, "Loan-app advance"); p.dry = p.dry.filter(k => k !== a.k); if (!p.dry.length) p.dry = null; else p.mustSit = true; }
      else if (!a.loan) p.mustSit = true;
      if (p.mustSit) p.dry = null;
    },
    shield(S, a) { // a tip-off: before the news lands it prevents the Time loss, during the round it gives that Time back
      const p = S.players[a.by], q = S.players[a.to]; if (!p || !q || q.gone || p === q || !P[p.persona].shield) return;
      if (S.phase === "news") S.shield[p.id] = q.id;
      else if (S.phase === "act" && S.shield[p.id] === undefined && q.cityT > 0) { S.shield[p.id] = q.id; change(S, q, { t: q.cityT }, `Tip-off from ${p.name}`); q.cityT = 0; S.feed.push({ k: "tip", p: p.id, q: q.id, r: S.round }); delete S.undo[q.id]; }
    },
    enough(S, a) { const p = S.players[a.by]; if (!p || S.phase !== "act") return; p.enough = !!a.on; delete S.undo[p.id]; if (p.enough) { const x = busy(S, p); if (x) x.status = "gone"; } },
    go(S, a) { // facilitator: apply the City card and start tasks
      if (S.phase !== "news") return;
      const c = DATA.city[S.city];
      for (const p of alive(S)) { p.hit = {}; if (S.round > 1 && R.hoursBack) change(S, p, { t: R.hoursBack }, "A new part of the day"); }
      if (!c.election) { const safe = new Set(Object.values(S.shield)); for (const p of alive(S)) { const d = { ...c[p.persona][0] }; if (d.t < 0 && (P[p.persona].shield || safe.has(p.id))) { p.shielded = S.round; delete d.t; } const was = p.m.t; change(S, p, d, c.n); p.cityT = Math.max(0, was - p.m.t); } }
      for (const p of alive(S)) { if (p.dry || p.mustSit) { p.sit = true; p.sat = (p.sat || 0) + 1; const back = {}; K.forEach(k => { if (p.m[k] < R.recover) back[k] = R.recover - p.m[k]; }); change(S, p, back, "Stopped to recover"); p.hit = {}; } p.dry = null; p.mustSit = false; if (R.lifeRounds.includes(S.round) && !p.sit) drawLife(S, p); }   // nobody is charged for a card they never saw
      if (c.election && !S.electionDone) { S.electionDone = true; openVote(S, "act", a.at); } else { S.phase = "act"; S.started = a.at; }
    },
    tick(S, a) {
      const p = S.players[a.by]; const q = DATA.squares[a.sq]; if (!p || blocked(S, p) || !q || q.with || (p.done[a.sq] && (!q.again || p.done[a.sq].last === S.round))) return;
      const c = cost(S, p, a.sq), pay = a.or && c.or ? c.or : c.pay; if (c.later || !can(p, pay)) return;
      const was = snap(p); change(S, p, neg(pay), c.name); if (Object.keys(c.get).length) change(S, p, c.get, c.name); if (p.done[a.sq]) p.done[a.sq].last = S.round; else p.done[a.sq] = { round: S.round, last: S.round }; S.feed.push({ k: p.done[a.sq].round === S.round ? "task" : "again", p: p.id, sq: a.sq, r: S.round }); p.acts++; S.undo[p.id] = was;
    },
    convert(S, a) { const p = S.players[a.by], c = p && P[p.persona].convert; if (!c || S.phase !== "act" || !can(p, c.pay)) return; const was = snap(p); change(S, p, sum(neg(c.pay), c.get), c.label); p.bought = (p.bought || 0) + 1; S.undo[p.id] = was; },
    undo(S, a) { const u = S.undo[a.by]; if (u && S.phase === "act") { const p = S.players[a.by], was = p.acts; Object.keys(p).forEach(k => { if (!(k in u)) delete p[k]; }); Object.assign(p, clone(u)); if (p.acts < was) { const i = S.feed.map(f => f.p === p.id && (f.k === "task" || f.k === "again")).lastIndexOf(true); if (i >= 0) S.feed.splice(i, 1); } delete S.undo[a.by]; } },
    life(S, a) { const p = S.players[a.by]; if (!p || S.phase !== "act" || !p.life || p.life.done) return; const o = lifeCard(p).o[a.o]; if (o) finishLife(S, p, o.d, o.l || "took it"); },
    network(S, a) { const p = S.players[a.by], q = S.players[a.to]; if (!p || !p.network || S.phase !== "act" || !q || !q.life || q.life.done) return; p.network--; S.feed.push({ k: "cancel", p: p.id, q: q.id, r: S.round }); finishLife(S, q, {}, `cancelled by ${p.name}`); if (q.id !== p.id) p.gave++; },
    ask(S, a) {
      const p = S.players[a.by], q = S.players[a.to]; if (!p || !q || q.gone || p === q || S.phase !== "act") return;
      const old = busy(S, p), ask = { id: a.u, from: p.id, to: q.id, kind: a.kind, price: 0, status: "open", round: S.round };
      if (a.kind === "square") { if (blocked(S, p) || p.done[a.sq] || !SQ[a.sq] || (DATA.extras[a.sq] && !p.extra.includes(a.sq)) || !helpers(S, p, a.sq).includes(q)) return; ask.sq = a.sq; ask.swap = SQ[a.sq].with === p.persona; ask.price = ask.swap ? 0 : Math.max(0, Math.min(10, a.price | 0)); if (ask.swap) ask.k = K.includes(a.k) ? a.k : "t"; if (p.m.m < ask.price) return; }
      else if (a.kind === "life") { const c = lifeCard(p); if (!c || p.life.done || !c.ask || !c.ask.who.includes(q.persona) || p.life.signed.includes(q.persona) || p.m.m < (c.ask.price || 0)) return; ask.price = c.ask.price || 0; }
      else if (a.kind === "laptop") { if (!P[p.persona].laptopExtra || p.laptop || q.persona !== "tanya") return; }
      else return;
      if (old) old.status = "gone"; // asking someone else replaces the first request
      S.asks[ask.id] = ask;
    },
    cancel(S, a) { const x = S.asks[a.id]; if (x && x.from === a.by && x.status === "open") { x.status = "gone"; x.expired = !!a.late; } },
    expire(S, a) { const x = S.asks[a.id]; if (x && x.status === "open") { x.status = "gone"; x.expired = true; } }, // the host closes one the asker's phone has forgotten
    answer(S, a) {
      const x = S.asks[a.id]; if (!x || x.to !== a.by || x.status !== "open" || S.phase !== "act") return;
      const p = S.players[x.from], q = S.players[x.to];
      if (!a.yes && a.want && x.kind === "square" && !x.swap && a.want > x.price) { x.status = "more"; x.want = Math.min(10, a.want | 0); S.feed.push({ k: "more", p: p.id, q: q.id, sq: x.sq, price: x.want, r: S.round }); S.trades.push({ ...x }); return; }   // a counter-offer
      if (!a.yes && !can(q, terms(S, x).pay)) { x.status = "cant"; S.feed.push({ k: "cant", r: S.round }); S.trades.push({ ...x }); return; }   // not a choice, so not a refusal
      if (!a.yes) { x.status = "no"; S.feed.push({ k: "no", r: S.round }); q.refused++; S.trades.push({ ...x }); return; }
      const t = terms(S, x); if (!can(q, t.pay) || p.m.m < x.price) return;
      if (x.kind === "square") {
        if (blocked(S, p) || p.done[x.sq]) { x.status = "gone"; return; }
        if (x.swap) { const same = q.persona === p.persona; change(S, p, { [x.k]: 1 }, "Swapped tips"); change(S, q, { [K.includes(a.k) ? a.k : "t"]: 1 }, "Swapped tips"); if (same && !q.done[x.sq]) q.done[x.sq] = { round: S.round, with: p.id }; }
        else { if (x.price) change(S, p, { m: -x.price }, SQ[x.sq].name); change(S, q, sum(neg(t.pay), { m: x.price }), `Helped ${p.name}`); q.gave++; }
        p.done[x.sq] = { round: S.round, with: q.id, price: x.price }; p.acts++;
      } else if (x.kind === "laptop") { p.laptop = true; q.gave++; const c = lifeCard(p); if (c && !p.life.done && c.ask && c.ask.laptop) finishLife(S, p, {}, `helped by ${q.name}`); }
      else {
        const c = lifeCard(p); p.life.signed.push(q.persona); q.gave++;
        const d = sum(neg(t.pay), { m: x.price }); if (d.m || Object.keys(t.pay).length) change(S, q, d, `Helped ${p.name}`);
        if (c.ask.laptop) p.laptop = true;
        if (p.life.signed.length >= (c.ask.need || 1)) finishLife(S, p, sum(c.ask.get || {}, x.price ? { m: -x.price } : {}), `helped by ${q.name}`);
      }
      x.status = "yes"; S.feed.push({ k: x.kind === "square" ? (x.swap ? "swap" : "deal") : x.kind, p: p.id, q: q.id, sq: x.sq, price: x.price, r: S.round }); S.trades.push({ ...x }); delete S.undo[p.id]; delete S.undo[q.id];
    },
    give(S, a) { // hand over 1 Money or 1 Time, no strings
      const p = S.players[a.by], q = S.players[a.to]; if (!p || !q || q.gone || p === q || S.phase !== "act" || !["m", "t"].includes(a.k) || p.m[a.k] < 1 || q.m[a.k] > 9) return;
      change(S, p, { [a.k]: -1 }, `Gave to ${q.name}`); change(S, q, { [a.k]: 1 }, `A gift from ${p.name}`); p.gifts = (p.gifts || 0) + 1; S.feed.push({ k: "gift", p: p.id, q: q.id, m: a.k, r: S.round }); S.gifts.push({ from: p.id, to: q.id, k: a.k, round: S.round }); delete S.undo[p.id]; delete S.undo[q.id];
    },
    bell(S, a) {
      if (S.phase !== "act") return; S.undo = {};
      Object.values(S.asks).forEach(a => { if (a.status === "open") { a.status = "gone"; a.rung = true; } });
      for (const p of alive(S)) {
        if (p.life && !p.life.done) finishLife(S, p, lifeCard(p).o[0].d, "time ran out");
        const f = P[p.persona].after; if (f && f.rounds.includes(S.round) && !(f.unless && p.done[f.unless])) change(S, p, f.change, f.why);
        if (p.loan && p.loan.round < S.round) change(S, p, { m: -R.loanCosts }, "Loan repayment");
        const dry = K.filter(k => p.m[k] === 0 && p.hit[k]); if (dry.length && !p.firstDry) p.firstDry = { k: dry[0], round: S.round }; p.dry = dry.length && S.round < R.rounds ? dry : null; p.mustSit = false; p.dryAt = S.round;
        if (p.dry && (p.loan || S.round > R.lastLoanRound || p.dry.length > 1)) { p.mustSit = true; p.sitWhy = p.dry.length > 1 ? "two" : p.loan ? "loan" : "late"; p.dry = null; }
      }
      if (S.round === R.policyAfter && !(S.votes.length && S.votes[S.votes.length - 1].round === S.round)) openVote(S, "between", a.at); else S.phase = S.round >= R.rounds ? "end" : "between";
    },
    vote(S, a) { if (S.phase === "vote" && !S.vote.win && S.players[a.by] && S.vote.cards.includes(a.card)) S.vote.by[a.by] = a.card; },
    count(S) { if (S.phase !== "vote" || S.vote.win !== undefined) return; const v = S.vote; v.tally = tally(S, v); v.weighted = tally(S, v, true); const most = Math.max(...v.tally), tied = v.cards.filter((c, i) => v.tally[i] === most); v.tied = tied.length; v.win = tied[Math.floor(S.rand() * tied.length)]; // a tie is settled by drawing lots
      v.weightedWin = top(v.cards, v.weighted); const c = DATA.policy[v.win]; for (const p of alive(S)) { change(S, p, c[p.persona] || {}, c.n); if (p.dry) { p.dry = p.dry.filter(k => p.m[k] === 0); if (!p.dry.length) p.dry = null; } } v.round = S.round; S.votes.push(v); if (c.lasts) S.laws.push(c); },
    close(S, a) { if (S.phase !== "vote" || S.vote.win === undefined) return; S.phase = S.vote.back; if (S.phase === "act") S.started = a.at; },
    reveal(S, a) { if (S.phase === "end") S.slide = Math.max(0, a.i | 0); },
    minutes(S, a) { if (a.n > 0) S.minutes = a.n; }
  };
  const HOST = new Set(["remove", "next", "go", "bell", "count", "close", "reveal", "minutes", "again", "expire"]);
  const snap = p => clone(p);
  // what saying yes costs the helper
  function terms(S, x) {
    const p = S.players[x.from], q = S.players[x.to];
    if (x.kind === "square") return { pay: x.swap ? {} : helpPay(q) };
    if (x.kind === "life") { const c = lifeCard(p); return { pay: c && c.ask.helper ? neg(c.ask.helper) : {} }; }
    return { pay: {} };
  }
  function replay(events) {
    const S = fresh(), seen = new Set();
    for (const a of events) { if (!a || seen.has(a.u)) continue; seen.add(a.u); if (a.a !== "create" && !S.made) continue; if (HOST.has(a.a) && a.by !== S.host) continue; if (Object.hasOwn(DO, a.a)) { try { DO[a.a](S, a); } catch (e) { if (typeof console !== "undefined") console.warn("skipped", a, e); } S.n++; } }
    return S;
  }
  return { K, SQ, replay, canBe, cost, can, short, blocked, helpers, terms, helpPay, score, alive, twins, lifeCard, busy, neg, sum };
})(typeof DATA !== "undefined" ? DATA : require("./data.js"));
if (typeof module !== "undefined") module.exports = ENGINE;
