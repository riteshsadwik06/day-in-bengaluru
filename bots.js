// Practice players: they make simple, plausible choices.
const BOTS = ((E, DATA) => {
  const pick = a => a[Math.floor(Math.random() * a.length)], low = p => E.K.reduce((a, b) => p.m[b] < p.m[a] ? b : a);
  const said = (S, id, q, sq) => Object.values(S.asks).some(x => x.from === id && x.to === q.id && x.round === S.round && x.sq === sq && x.status !== "open");
  function move(S, id) {
    const p = S.players[id]; if (!p || p.gone) return null;
    if ((S.phase === "between" || S.phase === "vote" || S.phase === "news") && p.dry) return { a: "dry", loan: p.loan === null, k: p.dry[0] };
    if (S.phase === "news" && DATA.personas[p.persona].shield && !S.shield[id]) { const o = E.alive(S).filter(q => q.id !== id); return o.length ? { a: "shield", to: pick(o).id } : null; }
    if (S.phase === "vote" && S.vote.win === undefined && !(id in S.vote.by)) return { a: "vote", card: S.vote.cards.reduce((a, b) => v(b, p) > v(a, p) ? b : a) };
    if (S.phase !== "act") return null;
    const inc = Object.values(S.asks).find(x => x.to === id && x.status === "open");
    if (inc) { const t = E.terms(S, inc).pay, ok = E.K.every(k => p.m[k] - (t[k] || 0) >= (t[k] ? 1 : 0)); const low2 = inc.kind === "square" && !inc.swap && inc.price < 2 && Math.random() < .3; if (ok && low2) return { a: "answer", id: inc.id, want: inc.price + 1 + (Math.random() < .3 ? 1 : 0) }; const fair = inc.kind !== "square" || inc.swap || inc.price >= (p.persona === "tanya" ? 2 : 1) || Math.random() < .5; return { a: "answer", id: inc.id, yes: ok && fair, k: low(p) }; }
    if (E.busy(S, p)) return null;
    if (p.life && !p.life.done) { const c = E.lifeCard(p); if (c.ask && Math.random() < .6 && p.m.m >= (c.ask.price || 0)) { const o = E.alive(S).filter(q => q.id !== id && c.ask.who.includes(q.persona) && !p.life.signed.includes(q.persona) && !said(S, id, q)); if (o.length) return { a: "ask", kind: "life", to: pick(o).id }; } return { a: "life", o: Math.floor(Math.random() * c.o.length) }; }
    if (E.blocked(S, p)) return null;
    const mine = Object.values(S.asks).filter(x => x.from === id && x.round === S.round).pop(); if (mine && mine.status === "more" && !p.done[mine.sq] && p.m.m > mine.want && mine.want <= 3) return { a: "ask", kind: "square", sq: mine.sq, to: mine.to, price: mine.want };
    const open = [...Object.keys(DATA.squares), ...p.extra].filter(q => !p.done[q] || (DATA.squares[q]?.again && p.done[q].last !== S.round)), opts = [], SQ = E.SQ;
    for (const q of open) {
      if (SQ[q].with) { const h = E.helpers(S, p, q).filter(x => !said(S, id, x, q)), sw = SQ[q].with === p.persona; if (h.length && (sw || p.m.m >= 2)) opts.push([3 + Math.random() * 3, { a: "ask", kind: "square", sq: q, to: pick(h).id, price: sw ? 0 : 1 + (Math.random() < .4 ? 1 : 0), k: low(p) }]); }
      else { const c = E.cost(S, p, q); if (c.later || !E.can(p, c.pay)) continue; const after = E.K.map(k => p.m[k] - (c.pay[k] || 0) + (c.get[k] || 0)); const need = E.K.reduce((n, k) => n + (c.get[k] ? Math.max(0, 5 - p.m[k]) : 0), 0); opts.push([(p.done[q] ? 0.5 : 3) + Math.min(...after) * 2 + need - Object.values(c.pay).reduce((a, b) => a + b, 0) + Math.random() * 2 - (Math.min(...after) < 1 ? 6 : 0), { a: "tick", sq: q }]); }
    }
    opts.sort((a, b) => b[0] - a[0]); return opts.length && opts[0][0] > 0 ? opts[0][1] : null;
  }
  const v = (c, p) => Object.values(DATA.policy[c][p.persona] || {}).reduce((a, b) => a + b, 0) + Math.random() * .5;
  return { move };
})(typeof ENGINE !== "undefined" ? ENGINE : require("./engine.js"), typeof DATA !== "undefined" ? DATA : require("./data.js"));
if (typeof module !== "undefined") module.exports = BOTS;
