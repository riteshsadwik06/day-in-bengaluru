const D = require("../data.js"), T = require("../storydata.js"), S = require("../story.js"), A = require("assert"), K = ["t", "m", "e", "s"];
for (const p of D.order) {
  const ids = D.personas[p].tasks.map(t => t.id).sort(); A.deepEqual(T.plan[p].flat().sort(), ids, p + " plan"); A.deepEqual(Object.keys(T.scene[p]).sort(), ids, p + " scenes");
  T.plan[p].forEach((L, i) => { A.equal(L.length, D.rules.actionsPerRound); L.forEach(id => { const t = D.personas[p].tasks.find(t => t.id === id); A(!t.rounds || t.rounds.includes(i + 1), p + id); }); });
  A.deepEqual(S.start(p).m, D.personas[p].start, "same start as the room game");
}
for (const style of ["keen", "careful", "random"]) console.log(style, D.order.map(p => {
  let fin = 0, str = 0, loan = 0, beats = 0; const G = 500;
  for (let g = 0; g < G; g++) {
    const s = S.start(p); S.next(s); let b = 0;
    while (s.beat.k !== "end") {
      A(b++ < 60); let guard = 0;
      while (s.beat.k !== "news" && s.beat.k !== "end" && (!s.out || s.out.again)) {
        A(guard++ < 40, s.beat.k); s.out = null; const all = S.options(s).filter(x => !x.off); A(all.some(x => !x.aside), s.beat.k); const o = guard > 6 ? all.filter(x => !x.aside) : all;
        const low = x => Math.min(...K.map(k => s.m[k] - (x.pay[k] || 0) + (x.get[k] || 0)));
        const c = style === "random" ? o[Math.floor(Math.random() * o.length)] : o.find(x => !x.soft && !x.aside && (style === "keen" || low(x) >= 1)) || o.find(x => x.soft && !x.aside) || o[0];
        S.choose(s, c.id); for (const k of K) A(s.m[k] >= 0 && Number.isInteger(s.m[k]) && (k === "m" || s.m[k] <= 10));
      }
      S.next(s);
    }
    A.equal(Object.keys(s.done).length + s.left.length, 8); A.equal(s.diary.length, Object.keys(s.done).length); const o = S.outcome(s); fin += o.finished; str += o.stretchDone; loan += !!s.loan; beats += b;
  }
  return `${p} finish ${Math.round(100 * fin / G)}% stretch ${Math.round(100 * str / G)}% loan ${Math.round(100 * loan / G)}% beats ${(beats / G).toFixed(0)}`;
}).join(" | "));
console.log("story ok");
