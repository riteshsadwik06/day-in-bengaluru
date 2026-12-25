// The rules for A Day in Bengaluru v3: Goals, Tasks and Trades.
// Every phone replays the same ordered list of events, so all phones always agree.
const ENGINE = (DATA => {
  const K = ["t", "m", "e", "s"], R = DATA.rules, P = DATA.personas;
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuffle = (n, r) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const neg = d => Object.fromEntries(Object.entries(d || {}).map(([k, v]) => [k, -v]));
  const sum = (a, b) => { const o = { ...(a || {}) }; for (const k in b) o[k] = (o[k] || 0) + b[k]; return o; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const capOf = k => k === "m" ? (R.moneyCap === null || R.moneyCap === undefined ? Infinity : R.moneyCap) : R.cap;

  const EXTRA_HELP = {
    sign2: { by: "any", price: {}, cost: {}, need: 2, diffPersona: true, label: "Sign an appeal" },
    chip: { by: "any", price: {}, cost: { m: 1 }, label: "Chip in ₹1 for a fee" }
  };
  const helpInfo = code => EXTRA_HELP[code] || DATA.help[code] || null;
  const payPart = d => Object.fromEntries(K.filter(k => (d[k] || 0) < 0).map(k => [k, -d[k]]));
  const getPart = d => Object.fromEntries(K.filter(k => (d[k] || 0) > 0).map(k => [k, d[k]]));
  const wayInfo = w => ({ label: w[0], base: w[1] || {}, pay: payPart(w[1] || {}), get: getPart(w[1] || {}), diary: w[2], code: w[3] || null });
  const taskOf = (p, id) => P[p.persona].tasks.find(t => t.id === id) || null;
  const roundNames = rs => rs.map(r => DATA.rounds[r - 1][0]).join(" or ");

  function fresh() {
    return {
      made: false, phase: "lobby", round: 0, players: {}, order: [], asks: {},
      city: null, cityLog: [], vote: null, votes: [], lifeAt: {}, trades: [],
      undo: {}, n: 0, gifts: [], feed: [], qrRequired: false
    };
  }
  function change(S, p, d, why) {
    const real = {};
    for (const k of K) if (d && d[k]) {
      const was = p.m[k], next = Math.max(0, Math.min(capOf(k), was + d[k]));
      p.m[k] = next;
      if (next !== was) real[k] = next - was;
      if (was > 0 && next === 0) { p.hit[k] = true; if (!p.firstDry) p.firstDry = { k, round: S.round }; }
    }
    if (Object.keys(real).length || why) p.log.push({ r: S.round, why, d: real });
  }
  const can = (p, pay) => K.every(k => p.m[k] >= (pay[k] || 0));
  const short = (p, pay) => K.filter(k => p.m[k] < (pay[k] || 0)).map(k => k === "m" ? `₹${pay[k] - p.m[k]} more` : `${pay[k] - p.m[k]} more ${DATA.meters[k]}`).join(" and ");
  const alive = S => S.order.map(i => S.players[i]).filter(p => !p.gone);
  const twins = (S, p) => alive(S).filter(q => q.id !== p.id && q.persona === p.persona);
  const busy = (S, p) => Object.values(S.asks).find(a => a.from === p.id && a.status === "open");

  function helpersFor(S, p, code, taskId) {
    const h = helpInfo(code); if (!h) return [];
    if (code === "sign2") {
      const signedPersonas = new Set(((p.signers || {})[taskId] || []).map(x => x.persona));
      return alive(S).filter(q => q.id !== p.id && q.persona !== p.persona && !signedPersonas.has(q.persona));
    }
    if (code === "chip") return alive(S).filter(q => q.id !== p.id);
    return alive(S).filter(q => q.id !== p.id && q.persona === h.by);
  }
  // anySign: ignore a station sign that only needs scanning
  function taskLocked(S, p, t, anySign) {
    if (p.done[t.id]) return "Done";
    if (t.rounds && !t.rounds.includes(S.round)) {
      if (S.round > Math.max(...t.rounds)) return `Missed (was ${roundNames(t.rounds)})`;
      return `Only in ${roundNames(t.rounds)}`;
    }
    if (!anySign && S.qrRequired && t.station && !(p.scanned || {})[t.station]) return `Scan the ${t.station} sign first`;
    return "";
  }
  function blocked(S, p) {
    if (S.phase !== "act") return "Wait for the round to start";
    if (p.life && !p.life.done) return "Deal with your Life card first";
    if (p.enough) return "You said you are done this round";
    if (p.acts >= R.actionsPerRound) return `You have done ${R.actionsPerRound} things this round`;
    return "";
  }
  function pickPersona(S) {
    const n = k => alive(S).filter(p => p.persona === k).length;
    return DATA.order.reduce((a, b) => n(b) < n(a) ? b : a);
  }
  function canBe(S, p, k) {
    const n = x => alive(S).filter(q => q.persona === x).length;
    return k !== p.persona && n(k) < n(p.persona);
  }
  function setPersona(p, k) {
    p.persona = k;
    p.m = { ...P[k].start };
    p.done = {};
    p.diary = [];
    p.signers = {};
  }
  function refreshDry(S, p) {
    if (p.loan === null && S.round >= 1 && S.round <= R.lastLoanRound) {
      const z = K.filter(k => p.m[k] === 0);
      p.dry = z.length ? z : null;
    } else p.dry = null;
  }
  function outcome(p) {
    const ts = P[p.persona].tasks;
    const goals = ts.filter(t => t.goal);
    const stretch = ts.find(t => t.stretch) || null;
    const duties = ts.filter(t => t.duty);
    const missedGoals = goals.filter(t => !p.done[t.id]);
    const dutiesMissed = duties.filter(t => !p.done[t.id]);
    const zero = K.filter(k => p.m[k] === 0);
    const stretchDone = !!(stretch && p.done[stretch.id]);
    const allGoals = missedGoals.length === 0;
    return {
      finished: allGoals && zero.length === 0,
      allGoals,
      goalsDone: goals.length - missedGoals.length,
      goalTotal: goals.length,
      missedGoals,
      stretchDone,
      stretchName: stretch ? stretch.name : "",
      dutiesMissed,
      zero,
      gave: p.gave || 0,
      got: p.got || 0,
      tasksDone: Object.keys(p.done).length,
      totalTasks: ts.length
    };
  }
  // Life cards that are about one of the player's own tasks
  const sameThing = (p, c) => ((DATA.sameThing || {})[p.persona] || {})[c.n] || null;
  const stale = (p, c) => { const x = sameThing(p, c); return !!x && !!p.done[x.task || x.skipAfter]; };
  // a line in the helper's own diary, so work done for others shows too
  function helped(S, q, text) { q.diary.push({ r: S.round, name: "Helping out", text, help: true }); }
  const forPrice = n => n ? ` for ₹${n}` : " as a favour";
  function helpLine(p, x, t) {
    const n = p.name, pay = forPrice(x.price);
    if (x.kind === "life") { const c = lifeCard(p); return (sameThing(p, c) || {}).task === "pickup" ? `Picked up ${n}'s daughter${pay}.` : `Helped ${n} with “${c.n}”${x.price ? pay : ""}.`; }
    return { delivery: `Delivered food to ${n}${pay}.`, household: t.id === "pickup" ? `Picked up ${n}'s daughter${pay}.` : `Worked at ${n}'s home${pay}.`, form: `Filled in ${n}'s form online${pay}.`, referral: `Wrote ${n} a referral${pay}.`, chip: `Chipped in ₹1 for ${n}'s exam fee.`, sign2: `Signed ${n}'s appeal.` }[x.code] || `Helped ${n}${pay}.`;
  }
  function drawLife(S, p) {
    const k = p.persona;
    if (!S.lifeAt[k]) S.lifeAt[k] = { deck: shuffle(DATA.life[k].length, S.rand) };
    const D = S.lifeAt[k].deck, at = Math.max(0, D.findIndex(i => !stale(p, DATA.life[k][i])));
    const [card] = D.splice(at, 1); D.push(card);
    p.life = { card, done: false, signed: [] };
  }
  function lifeCard(p) { return p.life && DATA.life[p.persona][p.life.card]; }
  function finishLife(S, p, d, how, line) {
    const c = lifeCard(p); p.life.done = true; p.life.how = how; change(S, p, d, c.n);
    const same = sameThing(p, c), t = same && same.task && taskOf(p, same.task);
    if (t && !p.done[t.id]) {
      const text = line === "ask" ? same.ask : same.ways[line | 0] || same.ways[0];
      p.done[t.id] = { wi: line === "ask" ? 1 : 0, round: S.round, way: "Settled by the Life card", diary: text, card: true };
      p.diary.push({ r: S.round, task: t.id, name: t.name, way: "Life card", text, with: null });
    }
    if (c.twins) twins(S, p).forEach(q => { change(S, q, c.twins, c.n); refreshDry(S, q); });
    Object.values(S.asks).forEach(a => { if (a.from === p.id && a.kind === "life" && a.status === "open") a.status = "gone"; });
    refreshDry(S, p);
  }
  function openVote(S, back, at) {
    S.started = at;
    const left = [...DATA.policy.keys()].filter(i => !S.votes.some(v => v.win === i));
    const o = shuffle(left.length, S.rand).slice(0, 3).map(i => left[i]);
    S.vote = { cards: o, by: {}, back };
    S.phase = "vote";
  }
  const tally = (S, v, weigh) => v.cards.map(c => Object.entries(v.by).reduce((n, [id, x]) => n + (x === c ? (weigh ? P[S.players[id].persona].vote : 1) : 0), 0));
  const top = (cards, t) => cards[t.indexOf(Math.max(...t))];
  function completeTask(S, p, t, wi, extra) {
    const w = wayInfo(t.ways[wi]);
    p.done[t.id] = { wi, round: S.round, way: w.label, diary: w.diary, ...(extra || {}) };
    p.diary.push({ r: S.round, task: t.id, name: t.name, way: w.label, text: w.diary, with: extra && extra.with ? extra.with : null });
    p.acts++;
  }
  function terms(S, x) {
    const p = S.players[x.from];
    if (x.kind === "task") { const h = helpInfo(x.code); return { pay: h ? { ...h.cost } : {} }; }
    if (x.kind === "life") { const c = lifeCard(p); return { pay: c && c.ask && c.ask.helper ? neg(c.ask.helper) : {} }; }
    return { pay: {} };
  }
  const snap = p => clone(p);

  const DO = {
    create(S, a) {
      if (S.made) return;
      S.made = true; S.rand = rng(a.seed);
      const nonElection = DATA.city.map((c, i) => [c, i]).filter(([c]) => !c.election).map(([, i]) => i);
      S.cityDeck = shuffle(nonElection.length, S.rand).map(idx => nonElection[idx]);
      S.minutes = a.minutes || R.minutesPerRound;
      S.host = a.by; S.build = a.v; S.games = 0; S.qrRequired = !!a.qr;
    },
    again(S, a) {
      if (S.phase !== "end") return;
      const L = alive(S), keep = { minutes: S.minutes, n: S.n, games: S.games + 1, qrRequired: S.qrRequired }, v = S.build;
      Object.keys(S).forEach(k => delete S[k]);
      Object.assign(S, fresh());
      DO.create(S, { ...a, v, qr: keep.qrRequired });
      Object.assign(S, keep);
      for (const o of L) {
        const n = k => alive(S).filter(p => p.persona === k).length;
        const min = Math.min(...DATA.order.map(n));
        const next = DATA.order[(DATA.order.indexOf(o.persona) + 1) % DATA.order.length];
        const free = DATA.order.filter(k => n(k) === min);
        DO.join(S, { by: o.id, name: o.name, bot: o.bot, persona: n(next) === min ? next : free.find(k => k !== o.persona) || free[0] });
        S.players[o.id].claims = o.claims;
      }
    },
    join(S, a) {
      const old = S.players[a.by];
      if (old) {
        if (old.gone && old.leftAt !== S.round) { old.acts = 0; old.life = null; old.hit = {}; delete S.undo[old.id]; }
        old.gone = old.removed = old.enough = false;
        if (a.name) old.name = String(a.name).slice(0, 18);
        return;
      }
      const p = {
        id: a.by, name: String(a.name || "Player").slice(0, 18),
        done: {}, diary: [], signers: {}, scanned: {}, acts: 0, hit: {},
        log: [], loan: null, dry: null, firstDry: null, gave: 0, got: 0, refused: 0,
        gifts: 0, tradesUsed: 0, bot: !!a.bot
      };
      setPersona(p, P[a.persona] ? a.persona : pickPersona(S));
      S.players[p.id] = p; S.order.push(p.id);
      if (S.round > 0) {
        p.lateAt = S.round;
        if (p.m.t > 1) change(S, p, { t: -Math.min(R.lateTime, p.m.t - 1) }, "Joined late");
      }
    },
    // two players agree to exchange personas before the game starts
    swap(S, a) {
      const p = S.players[a.by], q = S.players[a.to];
      if (S.phase !== "lobby" || !p || !q || p.gone || q.gone || p.persona === q.persona) return;
      const k = p.persona; setPersona(p, q.persona); setPersona(q, k); S.swapped = { by: p.id, to: q.id, n: (S.swapped ? S.swapped.n : 0) + 1 };
    },
    persona(S, a) { const p = S.players[a.by]; if (p && P[a.persona] && S.phase === "lobby" && canBe(S, p, a.persona)) setPersona(p, a.persona); },
    takehost(S, a) { S.host = a.by; },
    claim(S, a) { const p = S.players[a.by]; if (p) { p.claims = (p.claims || 0) + 1; if (p.gone) DO.join(S, { by: p.id }); } },
    leave(S, a) { if (S.players[a.by]) DO.remove(S, { who: a.by, own: true }); },
    remove(S, a) {
      const p = S.players[a.who];
      if (p && !p.gone) {
        p.gone = true; p.removed = !a.own; p.leftAt = S.round;
        Object.values(S.asks).forEach(x => { if ((x.from === p.id || x.to === p.id) && x.status === "open") x.status = "gone"; });
      }
    },
    qr(S, a) { if (S.phase === "lobby") S.qrRequired = !!a.on; },
    scan(S, a) {
      const p = S.players[a.by];
      if (!p || p.gone || !DATA.stations.includes(a.station)) return;
      p.scanned = p.scanned || {};
      p.scanned[a.station] = S.round || 1;
      S.feed.push({ k: "scan", p: p.id, station: a.station, r: S.round });
    },
    next(S) {
      if (!["lobby", "between"].includes(S.phase) || !alive(S).length) return;
      const r = S.round + 1;
      if (r > R.rounds) return;
      S.round = r; S.phase = "news"; 
      // skip a City card that contradicts a policy already voted in
      const no = new Set(S.votes.map(v => (DATA.notAfter || {})[DATA.policy[v.win].n]).filter(Boolean)), at = S.cityDeck.findIndex(i => !S.cityLog.includes(i) && !no.has(DATA.city[i].n));
      S.city = S.cityDeck[Math.max(0, at)]; S.cityLog.push(S.city);
      for (const p of alive(S)) { p.acts = 0; p.enough = false; p.life = null; }
    },
    go(S, a) {
      if (S.phase !== "news") return;
      const c = DATA.city[S.city];
      for (const p of alive(S)) {
        p.hit = {};
        if (S.round > 1 && (R.timeBack || R.energyBack) && (R.backRounds || []).includes(S.round)) {
          change(S, p, { t: R.timeBack || 0, e: R.energyBack || 0 }, "New part of the day");
        }
        change(S, p, c[p.persona][0], c.n);
        refreshDry(S, p);
        if (R.lifeRounds.includes(S.round)) drawLife(S, p);
      }
      S.phase = "act"; S.started = a.at;
    },
    tick(S, a) {
      const p = S.players[a.by]; if (!p || blocked(S, p)) return;
      const t = taskOf(p, a.task); if (!t || taskLocked(S, p, t)) return;
      const wi = a.way | 0; if (!t.ways[wi]) return;
      const w = wayInfo(t.ways[wi]); if (w.code) return;
      if (!can(p, w.pay)) return;
      const was = snap(p);
      change(S, p, w.base, `${t.name}: ${w.label}`);
      completeTask(S, p, t, wi);
      S.feed.push({ k: "task", p: p.id, task: t.id, name: t.name, way: w.label, diary: w.diary, r: S.round });
      refreshDry(S, p);
      S.undo[p.id] = was; was.undoes = t.name;
    },
    trade(S, a) {
      const p = S.players[a.by];
      if (!p || p.gone || !["act", "between", "vote", "news"].includes(S.phase)) return;
      const tr = P[p.persona].trades[a.i | 0]; if (!tr) return;
      const [label, delta] = tr, pay = payPart(delta);
      if (!can(p, pay)) return;
      const was = S.phase === "act" ? snap(p) : null;
      change(S, p, delta, `Trade: ${label}`);
      p.tradesUsed = (p.tradesUsed || 0) + 1;
      S.feed.push({ k: "trade", p: p.id, label, r: S.round });
      refreshDry(S, p);
      if (was) { S.undo[p.id] = was; was.undoes = label; }
    },
    dry(S, a) {
      const p = S.players[a.by];
      if (!p || p.gone || !["act", "between", "vote", "news"].includes(S.phase)) return;
      if (a.loan) {
        if (S.round > R.lastLoanRound || p.loan !== null || !K.includes(a.k) || p.m[a.k] !== 0) return;
        const was = S.phase === "act" ? snap(p) : null;
        p.loan = { round: S.round, k: a.k };
        change(S, p, { [a.k]: R.loanGives }, "Loan");
        S.feed.push({ k: "loan", p: p.id, m: a.k, r: S.round });
        refreshDry(S, p);
        if (was) { S.undo[p.id] = was; was.undoes = "Loan"; }
      } else {
        p.dry = null;
      }
    },
    enough(S, a) {
      const p = S.players[a.by]; if (!p || S.phase !== "act") return;
      p.enough = !!a.on; delete S.undo[p.id];
      if (p.enough) { const x = busy(S, p); if (x) x.status = "gone"; }
    },
    undo(S, a) {
      const u = S.undo[a.by];
      if (u && S.phase === "act") {
        const p = S.players[a.by], wasActs = p.acts, wasTrades = p.tradesUsed || 0, hadLoan = p.loan, scanned = p.scanned;
        Object.keys(p).forEach(k => { if (!(k in u)) delete p[k]; });
        Object.assign(p, clone(u)); p.scanned = scanned; delete p.undoes;
        const noLoan = hadLoan && !p.loan;
        if (noLoan || p.acts < wasActs || (p.tradesUsed || 0) < wasTrades) {
          for (let i = S.feed.length - 1; i >= 0; i--) {
            if (S.feed[i].p === p.id && ((noLoan && S.feed[i].k === "loan") || (p.acts < wasActs && S.feed[i].k === "task") || ((p.tradesUsed || 0) < wasTrades && S.feed[i].k === "trade"))) {
              S.feed.splice(i, 1); break;
            }
          }
        }
        delete S.undo[a.by];
      }
    },
    life(S, a) {
      const p = S.players[a.by]; if (!p || S.phase !== "act" || !p.life || p.life.done) return;
      const o = lifeCard(p).o[a.o]; if (o) finishLife(S, p, o.d, o.l || "took it", a.o | 0);
    },
    ask(S, a) {
      const p = S.players[a.by], q = S.players[a.to];
      if (!p || !q || q.gone || p === q || S.phase !== "act") return;
      const old = busy(S, p), ask = { id: a.u, from: p.id, to: q.id, kind: a.kind, price: 0, status: "open", round: S.round };
      if (a.kind === "task") {
        if (blocked(S, p)) return;
        const t = taskOf(p, a.task); if (!t || taskLocked(S, p, t)) return;
        const wi = a.way | 0; if (!t.ways[wi]) return;
        const w = wayInfo(t.ways[wi]); if (!w.code) return;
        if (!helpersFor(S, p, w.code, t.id).includes(q)) return;
        const h = helpInfo(w.code);
        const defaultPrice = h && h.price ? (h.price.m || 0) : 0;
        const rawPrice = a.price === undefined || a.price === null ? defaultPrice : Math.max(0, a.price | 0);
        const price = w.code === "sign2" || w.code === "chip" ? 0 : rawPrice;
        // Must be able to pay both the base money cost AND the help price
        if (p.m.m < price + (w.pay.m || 0)) return;
        const otherPay = { ...w.pay }; delete otherPay.m;
        if (!can(p, otherPay)) return;
        ask.task = t.id; ask.way = wi; ask.code = w.code; ask.price = price;
      } else if (a.kind === "life") {
        const c = lifeCard(p);
        if (!c || p.life.done || !c.ask || !c.ask.who.includes(q.persona) || p.life.signed.includes(q.persona) || p.m.m < (c.ask.price || 0)) return;
        ask.price = c.ask.price || 0;
      } else return;
      if (old) old.status = "gone";
      S.asks[ask.id] = ask;
    },
    cancel(S, a) { const x = S.asks[a.id]; if (x && x.from === a.by && x.status === "open") { x.status = "gone"; x.expired = !!a.late; } },
    expire(S, a) { const x = S.asks[a.id]; if (x && x.status === "open") { x.status = "gone"; x.expired = true; } },
    answer(S, a) {
      const x = S.asks[a.id]; if (!x || x.to !== a.by || x.status !== "open" || S.phase !== "act") return;
      const p = S.players[x.from], q = S.players[x.to];
      if (!a.yes && a.want && x.kind === "task" && !["sign2", "chip"].includes(x.code) && (a.want | 0) > x.price) {
        x.status = "more"; x.want = a.want | 0;
        S.feed.push({ k: "more", p: p.id, q: q.id, task: x.task, price: x.want, r: S.round });
        S.trades.push({ ...x }); return;
      }
      const tm = terms(S, x);
      if (!a.yes && !can(q, tm.pay)) { x.status = "cant"; S.feed.push({ k: "cant", r: S.round }); S.trades.push({ ...x }); return; }
      if (!a.yes) { x.status = "no"; S.feed.push({ k: "no", r: S.round }); q.refused++; S.trades.push({ ...x }); return; }
      if (!can(q, tm.pay)) return;
      if (x.kind === "task") {
        const t = taskOf(p, x.task); if (!t || taskLocked(S, p, t) || blocked(S, p)) { x.status = "gone"; return; }
        const w = wayInfo(t.ways[x.way]);
        if (x.code === "sign2") {
          p.signers = p.signers || {}; p.signers[t.id] = p.signers[t.id] || [];
          if (p.signers[t.id].some(s => s.persona === q.persona)) { x.status = "gone"; return; }
          p.signers[t.id].push({ id: q.id, persona: q.persona, name: q.name });
          q.gave++; p.got = (p.got || 0) + 1; helped(S, q, helpLine(p, x, t));
          if (p.signers[t.id].length >= 2) {
            change(S, p, w.base, `${t.name}: ${w.label}`);
            completeTask(S, p, t, x.way, { with: p.signers[t.id].map(s => s.id), signNames: p.signers[t.id].map(s => s.name) });
            S.feed.push({ k: "deal", p: p.id, q: q.id, task: t.id, name: t.name, way: w.label, price: 0, r: S.round });
          } else {
            S.feed.push({ k: "sign", p: p.id, q: q.id, task: t.id, count: p.signers[t.id].length, r: S.round });
          }
        } else {
          if (p.m.m < x.price + (w.pay.m || 0)) { x.status = "gone"; return; }
          const otherPay = { ...w.pay }; delete otherPay.m;
          if (!can(p, otherPay)) { x.status = "gone"; return; }
          if (x.price) change(S, p, { m: -x.price }, `${t.name} (paid ${q.name})`);
          if (Object.keys(w.base).length) change(S, p, w.base, `${t.name}: ${w.label}`);
          const helperDelta = sum(neg(tm.pay), x.price ? { m: x.price } : {});
          if (Object.keys(helperDelta).length) change(S, q, helperDelta, `Helped ${p.name}: ${t.name}`);
          q.gave++; p.got = (p.got || 0) + 1; helped(S, q, helpLine(p, x, t));
          completeTask(S, p, t, x.way, { with: q.id, price: x.price });
          S.feed.push({ k: "deal", p: p.id, q: q.id, task: t.id, name: t.name, way: w.label, price: x.price, r: S.round });
        }
      } else {
        const c = lifeCard(p);
        if (!c || p.life.done || p.m.m < x.price) { x.status = "gone"; return; }
        p.life.signed.push(q.persona); q.gave++; p.got = (p.got || 0) + 1; helped(S, q, helpLine(p, x));
        const helperDelta = sum(neg(tm.pay), x.price ? { m: x.price } : {});
        if (Object.keys(helperDelta).length) change(S, q, helperDelta, `Helped ${p.name}`);
        if (p.life.signed.length >= (c.ask.need || 1)) {
          finishLife(S, p, sum(c.ask.get || {}, x.price ? { m: -x.price } : {}), `helped by ${q.name}`, "ask");
        }
        S.feed.push({ k: "life", p: p.id, q: q.id, price: x.price, r: S.round });
      }
      x.status = "yes"; S.trades.push({ ...x });
      refreshDry(S, p); refreshDry(S, q);
      delete S.undo[p.id]; delete S.undo[q.id];
    },
    give(S, a) {
      const p = S.players[a.by], q = S.players[a.to];
      if (!p || !q || q.gone || p === q || S.phase !== "act" || !["m", "t"].includes(a.k)) return;
      const amount = Math.max(1, a.n | 0);
      if (p.m[a.k] < amount || (a.k === "t" && q.m.t + amount > capOf("t"))) return;
      change(S, p, { [a.k]: -amount }, `Gave to ${q.name}`);
      change(S, q, { [a.k]: amount }, `A gift from ${p.name}`);
      p.gifts = (p.gifts || 0) + amount; p.gave_ = p.gave_ || { m: 0, t: 0 }; p.gave_[a.k] += amount;
      const same = p.diary.find(d => d.gift && d.r === S.round && d.to === q.id && d.k === a.k), n = (same ? same.n : 0) + amount, text = `Gave ${q.name} ${a.k === "m" ? `₹${n}` : `${n} Time`}.`;
      if (same) { same.n = n; same.text = text; } else p.diary.push({ r: S.round, name: "Helping out", text, help: true, gift: true, to: q.id, k: a.k, n });
      const last = S.feed[S.feed.length - 1];
      if (last && last.k === "gift" && last.p === p.id && last.q === q.id && last.m === a.k && last.r === S.round) last.n += amount;
      else S.feed.push({ k: "gift", p: p.id, q: q.id, m: a.k, n: amount, r: S.round });
      S.gifts.push({ from: p.id, to: q.id, k: a.k, n: amount, round: S.round });
      refreshDry(S, p); refreshDry(S, q);
      delete S.undo[p.id]; delete S.undo[q.id];
    },
    bell(S, a) {
      if (S.phase !== "act") return; S.undo = {};
      Object.values(S.asks).forEach(x => { if (x.status === "open") { x.status = "gone"; x.rung = true; } });
      for (const p of alive(S)) {
        if (p.life && !p.life.done) finishLife(S, p, lifeCard(p).o[0].d, "time ran out");
        const f = P[p.persona].after;
        if (f && f.rounds.includes(S.round)) change(S, p, f.change, f.why);
        if (p.loan && p.loan.round < S.round) change(S, p, { m: -R.loanCost }, "Loan repayment");
        refreshDry(S, p);
      }
      if (S.round === R.policyAfter && !S.votes.some(v => v.round === S.round)) {
        openVote(S, "between", a.at);
      } else if (S.round >= R.rounds) {
        // Night end: apply undone duties, then try safe trades to lift 0 meters (matches sim3.py)
        for (const p of alive(S)) {
          for (const t of P[p.persona].tasks) {
            if (t.duty && !p.done[t.id]) change(S, p, t.duty, `Duty not done: ${t.name}`);
          }
          for (const k of K) {
            if (p.m[k] === 0) {
              for (const [label, tr] of P[p.persona].trades) {
                if ((tr[k] || 0) > 0 && K.every(y => (tr[y] || 0) >= 0 || p.m[y] + tr[y] >= 1)) {
                  change(S, p, tr, `Automatic trade at the end of Night: ${label}`);
                  p.tradesUsed = (p.tradesUsed || 0) + 1;
                  break;
                }
              }
            }
          }
          p.dry = null;
        }
        S.phase = "end";
      } else {
        S.phase = "between";
      }
    },
    vote(S, a) {
      if (S.phase === "vote" && S.vote.win === undefined && S.players[a.by] && S.vote.cards.includes(a.card)) {
        S.vote.by[a.by] = a.card;
      }
    },
    count(S) {
      if (S.phase !== "vote" || S.vote.win !== undefined) return;
      const v = S.vote;
      // Tanya's vote counts 3, Kavya's 2, Shantha's and Manju's 1
      v.tally = tally(S, v, true);
      v.people = tally(S, v, false);
      const most = Math.max(...v.tally);
      const tied = v.cards.filter((c, i) => v.tally[i] === most);
      v.tied = tied.length;
      v.win = tied[Math.floor(S.rand() * tied.length)];
      const best = Math.max(...v.people);
      v.onePersonOneVote = v.people.filter(n => n === best).length === 1 ? top(v.cards, v.people) : null;
      const c = DATA.policy[v.win];
      for (const p of alive(S)) {
        change(S, p, c[p.persona] || {}, c.n);
        refreshDry(S, p);
      }
      v.round = S.round;
      S.votes.push(v);
    },
    close(S, a) {
      if (S.phase !== "vote" || S.vote.win === undefined) return;
      S.phase = S.vote.back;
      if (S.phase === "act") S.started = a.at;
    },
    reveal(S, a) { if (S.phase === "end") S.slide = Math.max(0, a.i | 0); },
    minutes(S, a) { if (a.n > 0) S.minutes = a.n; }
  };

  const HOST = new Set(["remove", "next", "go", "bell", "count", "close", "reveal", "minutes", "again", "expire"]);
  function replay(events) {
    const S = fresh(), seen = new Set();
    for (const a of events) {
      if (!a || seen.has(a.u)) continue;
      seen.add(a.u);
      if (a.a !== "create" && !S.made) continue;
      if (HOST.has(a.a) && a.by !== S.host) continue;
      if (Object.hasOwn(DO, a.a)) {
        try { DO[a.a](S, a); } catch (e) { if (typeof console !== "undefined") console.warn("skipped", a, e); }
        S.n++;
      }
    }
    return S;
  }

  return { K, replay, canBe, sameThing, stale, can, short, blocked, alive, twins, lifeCard, busy, neg, sum, capOf, helpInfo, wayInfo, taskOf, helpersFor, taskLocked, outcome, terms };
})(typeof DATA !== "undefined" ? DATA : require("./data.js"));
if (typeof module !== "undefined") module.exports = ENGINE;
