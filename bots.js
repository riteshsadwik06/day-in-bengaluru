// Practice players for A Day in Bengaluru v3: mirror sim/sim3.py heuristics.
const BOTS = ((E, DATA) => {
  const K = E.K, P = DATA.personas;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const said = (S, id, toId, taskId) => Object.values(S.asks).some(x => x.from === id && x.to === toId && x.round === S.round && (x.task || null) === (taskId || null) && x.status !== "open");

  function pain(p, d) {
    let out = 0;
    for (const k of K) {
      const v = d[k] || 0; if (!v) continue;
      const after = p.m[k] + v;
      if (v < 0) out += (-v) * 3 / (p.m[k] + 1) + (after < 2 ? 6 : 0);
      else out -= v * 2 / (p.m[k] + 1);
    }
    return out;
  }

  function tradeFor(p, need, keep) {
    const short = K.filter(k => (need[k] || 0) < 0 && p.m[k] + need[k] < keep);
    if (!short.length) return null;
    const x = short[0];
    const trades = P[p.persona].trades;
    for (let i = 0; i < trades.length; i++) {
      const tr = trades[i][1];
      if ((tr[x] || 0) > 0) {
        const ok = K.every(y => (tr[y] || 0) >= 0 || p.m[y] + tr[y] + Math.min(0, need[y] || 0) >= keep);
        if (ok) return i;
      }
    }
    return null;
  }

  function priority(p, t, rnd) {
    if (p.done[t.id]) return null;
    if (t.rounds && !t.rounds.includes(rnd)) return null;
    const lo = Math.min(...K.map(k => p.m[k]));
    if (t.goal) return 100 + (t.rounds && rnd === Math.max(...t.rounds) ? 50 : 0) + (t.rounds ? 10 : 0);
    if (t.duty) return 60 + (rnd === DATA.rules.rounds ? 40 : 0);
    if (t.id === "eat" || t.id === "rest") return p.m.e <= 2 || (p.m.t <= 1 && t.id === "rest") ? 70 : 20;
    if (t.stretch) return lo >= 3 ? 30 : 5;
    return p.m.m <= 2 || p.m.t <= 1 || p.m.e <= 2 ? 35 : 15;
  }

  function move(S, id) {
    const p = S.players[id]; if (!p || p.gone) return null;
    if (["act", "between", "vote", "news"].includes(S.phase) && p.dry && p.dry.length && p.loan === null && S.round <= DATA.rules.lastLoanRound && p.m[p.dry[0]] === 0) {
      return { a: "dry", loan: true, k: p.dry[0] };
    }
    if (S.phase === "vote" && S.vote.win === undefined && !(id in S.vote.by)) {
      const val = c => K.reduce((n, k) => n + ((DATA.policy[c][p.persona] || {})[k] || 0), 0) + Math.random() * 0.2;
      return { a: "vote", card: S.vote.cards.reduce((a, b) => val(b) > val(a) ? b : a) };
    }
    if (S.phase !== "act") return null;

    // Answer incoming help requests generously if helper keeps >= 1 on any spent meter
    const inc = Object.values(S.asks).find(x => x.to === id && x.status === "open");
    if (inc) {
      const pay = E.terms(S, inc).pay;
      const keepOk = K.every(k => !(pay[k] > 0) || p.m[k] - pay[k] >= 1);
      return { a: "answer", id: inc.id, yes: keepOk };
    }
    if (E.busy(S, p)) return null;

    // Handle Life card
    if (p.life && !p.life.done) {
      const c = E.lifeCard(p);
      if (c.ask && p.m.m >= (c.ask.price || 0)) {
        const hs = E.alive(S).filter(q => q.id !== id && c.ask.who.includes(q.persona) && !p.life.signed.includes(q.persona) && !said(S, id, q.id, null));
        if (hs.length) return { a: "ask", kind: "life", to: pick(hs).id };
      }
      const best = c.o.reduce((bi, o, i) => {
        const score = x => Math.min(...K.map(k => Math.max(0, p.m[k] + (x.d[k] || 0))));
        return score(o) > score(c.o[bi]) ? i : bi;
      }, 0);
      return { a: "life", o: best };
    }
    if (E.blocked(S, p)) return null;

    // If QR required, scan the station for the highest-priority task first
    const cands = P[p.persona].tasks
      .map(t => [priority(p, t, S.round), t])
      .filter(([sc]) => sc !== null)
      .sort((a, b) => b[0] - a[0]);

    // Check counter-offer response
    const lastCounter = Object.values(S.asks).filter(x => x.from === id && x.round === S.round && x.kind === "task").pop();
    if (lastCounter && lastCounter.status === "more" && !p.done[lastCounter.task]) {
      const t = E.taskOf(p, lastCounter.task);
      const w = t && E.wayInfo(t.ways[lastCounter.way]);
      if (w && p.m.m >= lastCounter.want + (w.pay.m || 0) && lastCounter.want <= 3) {
        return { a: "ask", kind: "task", task: lastCounter.task, way: lastCounter.way, to: lastCounter.to, price: lastCounter.want };
      }
    }

    for (const [, t] of cands) {
      if (S.qrRequired && t.station && !(p.scanned || {})[t.station]) {
        return { a: "scan", station: t.station };
      }
      if (E.taskLocked(S, p, t)) continue;
      const opts = [];
      for (let wi = 0; wi < t.ways.length; wi++) {
        const w = E.wayInfo(t.ways[wi]);
        let d = { ...w.base }, price = 0, hs = [];
        if (w.code) {
          const h = E.helpInfo(w.code);
          price = h && h.price ? (h.price.m || 0) : 0;
          if (price) d.m = (d.m || 0) - price;
          hs = E.helpersFor(S, p, w.code, t.id).filter(q => !said(S, id, q.id, t.id));
          if (!hs.length) continue;
        }
        opts.push({ wi, w, d, price, hs, p: pain(p, d) });
      }
      opts.sort((a, b) => a.p - b.p);
      for (const o of opts) {
        const keep = t.stretch ? 2 : t.goal ? 0 : 1;
        const okKeep1 = K.every(k => (o.d[k] || 0) >= 0 || p.m[k] + o.d[k] >= 1);
        if (t.stretch && !K.every(k => (o.d[k] || 0) >= 0 || p.m[k] + o.d[k] >= 2)) continue;
        if (!okKeep1) {
          const ti = tradeFor(p, o.d, 1);
          if (ti !== null) return { a: "trade", i: ti };
        }
        const okFinal = K.every(k => (o.d[k] || 0) >= 0 || p.m[k] + o.d[k] >= keep);
        if (!okFinal) continue;
        if (o.w.code) {
          return { a: "ask", kind: "task", task: t.id, way: o.wi, to: pick(o.hs).id, price: o.price };
        }
        return { a: "tick", task: t.id, way: o.wi };
      }
    }
    return null;
  }

  return { move };
})(typeof ENGINE !== "undefined" ? ENGINE : require("./engine.js"), typeof DATA !== "undefined" ? DATA : require("./data.js"));
if (typeof module !== "undefined") module.exports = BOTS;
