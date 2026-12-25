const fs = require("fs");
const assert = require("assert");
const D = require("../data.js");
const E = require("../engine.js");
const B = require("../bots.js");

// 1. Exact data parity with sim/day-in-bengaluru-v3.json
{
  const v3 = JSON.parse(fs.readFileSync("sim/day-in-bengaluru-v3.json", "utf8"));
  const cards = JSON.parse(fs.readFileSync("sim/cards.json", "utf8"));
  assert.equal(D.rules.rounds, v3.rules.rounds);
  assert.equal(D.rules.actionsPerRound, v3.rules.actions);
  assert.equal(D.rules.moneyCap, null);
  assert.equal(D.rules.timeBack, 0);
  assert.equal(D.rules.energyBack, 0);
  assert.deepEqual(D.rules.lifeRounds, v3.rules.life_rounds);
  assert.equal(D.rules.policyAfter, v3.rules.policy_after);
  assert.deepEqual(D.rules.tanyaCalls, v3.rules.tanya_calls);
  assert.deepEqual(D.help, v3.help);
  assert.deepEqual(D.city, cards.city);
  assert.deepEqual(D.life, cards.life);
  assert.deepEqual(D.policy, cards.policy);
  assert.equal(D.rules.score, undefined, "no score block in v3");
  assert.equal(D.rules.typical, undefined, "no typical block in v3");
  for (const k of D.order) {
    assert.deepEqual(D.personas[k].start, v3.personas[k].start);
    assert.deepEqual(D.personas[k].trades, v3.personas[k].trades);
    assert.equal(D.personas[k].tasks.length, 8);
    for (let i = 0; i < 8; i++) {
      const a = D.personas[k].tasks[i], b = v3.personas[k].tasks[i];
      for (const f of ["id", "name", "goal", "stretch", "duty", "rounds", "ways"]) {
        assert.deepEqual(a[f], b[f], `${k}.${b.id}.${f}`);
      }
    }
  }
  console.log("parity ok");
}

function makeRunner(seed = 1, qr = false) {
  const ev = []; let i = 0, S;
  const go = (a, by) => { ev.push({ ...a, by, u: "e" + i++, at: 1 }); return S = E.replay(ev); };
  go({ a: "create", seed, qr }, "h");
  for (const [k, id] of [["tanya", "T"], ["shantha", "S"], ["kavya", "K"], ["manju", "M"]]) go({ a: "join", name: id, persona: k }, id);
  return { ev, go, state: () => S };
}

// 2. Round windows, two ways, diary lines, free trades, uncapped Money, no top-ups
{
  const r = makeRunner(7);
  let S = r.go({ a: "next" }, "T"); assert.equal(S.phase, "lobby", "only host starts");
  r.go({ a: "next" }, "h"); S = r.go({ a: "go" }, "h");
  assert.equal(S.round, 1); assert.equal(S.phase, "act");

  // Uncapped money: Tanya can gain above 10 (starts at 12, give/trade works with no 10 cap)
  const tm0 = S.players.T.m.m;
  S = r.go({ a: "give", to: "T", k: "m" }, "S");
  if (S.players.S.m.m > 0 || tm0 >= 10) {
    assert(S.players.T.m.m >= tm0, "money is not capped at 10");
  }

  // Round window enforcement: Tanya's pickup is Evening only (round 3)
  S = r.go({ a: "tick", task: "pickup", way: 0 }, "T");
  assert(!S.players.T.done.pickup, "cannot do Evening task in Morning");

  // Free trade takes NO action
  const acts0 = S.players.T.acts;
  const m0 = S.players.T.m.m, t0 = S.players.T.m.t;
  S = r.go({ a: "trade", i: 0 }, "T");
  assert.equal(S.players.T.acts, acts0, "trade takes no action");
  assert.equal(S.players.T.m.m, m0 - 2);
  assert.equal(S.players.T.m.t, Math.min(10, t0 + 1));

  // Solo task writes diary line and uses 1 action; undo restores completely
  const snapK = JSON.stringify(S.players.K);
  S = r.go({ a: "tick", task: "reach", way: 0 }, "K");
  assert.equal(S.players.K.acts, 1);
  assert(S.players.K.done.reach);
  assert.equal(S.players.K.diary.length, 1);
  assert(S.players.K.diary[0].text.includes("bus"));
  S = r.go({ a: "undo" }, "K");
  assert.equal(JSON.stringify(S.players.K), snapK, "undo restores completely");
}

// 3. Help types: paid default price, counter-offer, chip, sign2 (2 different personas), 0 actions for helper
{
  const r = makeRunner(11);
  r.go({ a: "next" }, "h"); let S = r.go({ a: "go" }, "h");

  // Give Shantha extra money or check Kavya's referral (favour from Tanya)
  const tActs = S.players.T.acts, tT = S.players.T.m.t;
  S = r.go({ a: "ask", kind: "task", task: "form", way: 0, to: "T", price: 0 }, "K");
  const refId = Object.keys(S.asks).pop();
  S = r.go({ a: "answer", id: refId, yes: true }, "T");
  assert(S.players.K.done.form, "referral completes internship form");
  assert.equal(S.players.T.acts, tActs, "helping uses 0 actions");
  assert.equal(S.players.T.m.t, Math.max(0, tT - 1), "referral costs Tanya 1 Time");
  assert.equal(S.players.T.gave, 1);

  // Manju's sign2 appeal: must be 2 DIFFERENT personas
  S = r.go({ a: "ask", kind: "task", task: "appeal", way: 0, to: "T" }, "M");
  let id1 = Object.keys(S.asks).pop();
  S = r.go({ a: "answer", id: id1, yes: true }, "T");
  assert(!S.players.M.done.appeal, "1 signature is not enough");
  assert.equal(S.players.M.signers.appeal.length, 1);
  // Asking Tanya again is rejected (same persona)
  S = r.go({ a: "ask", kind: "task", task: "appeal", way: 0, to: "T" }, "M");
  assert.equal(Object.values(S.asks).filter(x => x.status === "open").length, 0, "cannot ask same persona twice for sign2");
  // Asking Kavya completes the appeal
  S = r.go({ a: "ask", kind: "task", task: "appeal", way: 0, to: "K" }, "M");
  let id2 = Object.keys(S.asks).pop();
  S = r.go({ a: "answer", id: id2, yes: true }, "K");
  assert(S.players.M.done.appeal, "2 different personas complete appeal");
  assert.equal(S.players.M.diary.slice(-1)[0].text, "Two strangers signed my appeal. ID back.");

  // Chip in: helper loses 1 Money, asker pays 1 Money base cost
  S = r.go({ a: "give", to: "K", k: "m" }, "T");
  const km0 = S.players.K.m.m, tm0 = S.players.T.m.m;
  if (km0 >= 1 && tm0 >= 1) {
    S = r.go({ a: "ask", kind: "task", task: "fee", way: 1, to: "T" }, "K");
    const cid = Object.keys(S.asks).pop();
    S = r.go({ a: "answer", id: cid, yes: true }, "T");
    assert(S.players.K.done.fee, "chip in completes exam fee");
    assert.equal(S.players.K.m.m, km0 - 1);
    assert.equal(S.players.T.m.m, tm0 - 1);
  }
}

// 4. QR station gating (optional)
{
  const r = makeRunner(12, true);
  r.go({ a: "next" }, "h"); let S = r.go({ a: "go" }, "h");
  S = r.go({ a: "tick", task: "reach", way: 0 }, "K");
  assert(!S.players.K.done.reach, "blocked until College scanned");
  S = r.go({ a: "scan", station: "College" }, "K");
  S = r.go({ a: "tick", task: "reach", way: 0 }, "K");
  assert(S.players.K.done.reach, "unlocked after scanning College");
}

// 5. Tanya late calls (Midday & Evening), Policy vote after Midday, ties by lot, Night duties
{
  const r = makeRunner(20);
  // R1
  r.go({ a: "next" }, "h"); r.go({ a: "go" }, "h"); let S = r.go({ a: "bell" }, "h");
  assert.equal(S.phase, "between");
  // R2 (Midday) -> Tanya late calls + Policy vote
  r.go({ a: "next" }, "h"); S = r.go({ a: "go" }, "h");
  assert(S.players.T.life, "life card dealt at Midday");
  const teBefore = S.players.T.m.e;
  S = r.go({ a: "life", o: 0 }, "T");
  const teAfterLife = S.players.T.m.e;
  S = r.go({ a: "bell" }, "h");
  assert.equal(S.phase, "vote", "policy vote opens after Midday");
  assert.equal(S.players.T.m.e, Math.max(0, teAfterLife - 1), "Tanya loses 1 Energy after Midday (late calls)");
  // Tie vote settled deterministically
  const c = S.vote.cards;
  r.go({ a: "vote", card: c[0] }, "T");
  r.go({ a: "vote", card: c[1] }, "S");
  r.go({ a: "vote", card: c[1] }, "K");
  S = r.go({ a: "count" }, "h");
  assert.deepEqual(S.vote.tally, [3, 3, 0], "votes are weighted");
  assert.deepEqual(S.vote.people, [1, 2, 0]);
  assert.equal(S.vote.onePersonOneVote, c[1]);
  assert.equal(S.vote.tied, 2);
  assert.equal(E.replay(r.ev).vote.win, S.vote.win, "deterministic tie break");
  S = r.go({ a: "close" }, "h");
  assert.equal(S.phase, "between");
  // R3 (Evening) -> Tanya late calls + Life card
  r.go({ a: "next" }, "h"); S = r.go({ a: "go" }, "h");
  assert(S.players.S.life, "life card dealt at Evening");
  r.go({ a: "bell" }, "h");
  // R4 (Night) -> Duties checked at end
  r.go({ a: "next" }, "h"); S = r.go({ a: "go" }, "h");
  const ksBefore = S.players.K.m.s;
  S = r.go({ a: "bell" }, "h");
  assert.equal(S.phase, "end");
  assert(S.players.K.log.some(l => l.why === "Duty not done: Pay the exam fee"), "Kavya undone duty applied");
  assert(S.players.M.log.some(l => l.why === "Duty not done: Swap the battery"), "Manju battery duty applied");
  assert(S.players.M.log.some(l => l.why === "Duty not done: Appeal a blocked ID"), "Manju appeal duty applied");
  assert.equal(E.outcome(S.players.K).finished, false);
  // Rotate personas cleanly on Play again
  const before = S.order.map(id => S.players[id].persona);
  S = r.go({ a: "again", seed: 21 }, "h");
  assert.equal(S.phase, "lobby");
  assert.deepEqual(S.order.map(id => S.players[id].persona), ["shantha", "kavya", "manju", "tanya"]);
  assert(S.order.every(id => S.players[id].diary.length === 0));
  assert.notDeepEqual(S.order.map(id => S.players[id].persona), before);
}

// 5b. A Life card about one of your own tasks settles it once, and is never dealt after the task is done
{
  let settled = 0, skipped = 0;
  for (let seed = 1; seed < 400; seed++) for (const [id, task, name] of [["K", "fee", "Exam fee due"], ["T", "pickup", "Daycare closes at 7"], ["M", "appeal", "ID blocked"]]) {
    const r = makeRunner(seed); r.go({ a: "next" }, "h"); r.go({ a: "go" }, "h"); r.go({ a: "bell" }, "h"); r.go({ a: "next" }, "h");
    let S = r.go({ a: "go" }, "h"); if (E.lifeCard(S.players[id]).n !== name) continue;
    const acts = S.players[id].acts, m = S.players[id].m; S = r.go({ a: "life", o: 0 }, id); const p = S.players[id];
    assert(p.done[task], name + " settles " + task); assert.equal(p.acts, acts); assert.equal(p.diary.length, 1); settled++;
    for (const a of ["bell", "count", "close", "next", "go", "bell", "next", "go", "bell"]) S = r.go({ a }, "h");
    assert.equal(S.phase, "end"); assert(!S.players[id].log.some(l => l.why.startsWith("Duty not done: Pay the exam fee") && id === "K")); assert(!S.players.M.done.appeal || !S.players.M.log.some(l => l.why === "Duty not done: Appeal a blocked ID"));
  }
  for (let seed = 1; seed < 400; seed++) {
    const r = makeRunner(seed); r.go({ a: "next" }, "h"); let S = r.go({ a: "go" }, "h");
    for (const to of ["T", "S"]) { r.go({ a: "ask", kind: "task", task: "appeal", way: 0, to }, "M"); S = r.go({ a: "answer", id: Object.keys(r.state().asks).pop(), yes: true }, to); }
    assert(S.players.M.done.appeal); assert.equal(S.players.T.diary.slice(-1)[0].text, "Signed M's appeal.");
    for (const a of ["bell", "next", "go"]) S = r.go({ a }, "h"); const a1 = E.lifeCard(S.players.M).n;
    for (const a of ["bell", "count", "close", "next", "go"]) S = r.go({ a }, "h"); assert(a1 !== "ID blocked" && E.lifeCard(S.players.M).n !== "ID blocked"); assert.notEqual(a1, E.lifeCard(S.players.M).n); skipped++;
  }
  assert(settled > 50 && skipped > 300); console.log("life cards settle tasks ok");
}

// 6. Full 4-player and 8-player JS bot simulation (sanity + replay determinism)
function simGame(n, seed) {
  const ev = []; let u = 0;
  const push = (a, by) => ev.push({ ...a, by, u: "s" + u++, at: 1 });
  push({ a: "create", seed }, "h");
  for (let i = 0; i < n; i++) push({ a: "join", name: "P" + i }, "p" + i);
  let S = E.replay(ev), guard = 0;
  while (S.phase !== "end") {
    assert(guard++ < 600, "stuck " + S.phase + " r" + S.round);
    let idle = 0;
    while (idle < 2 && guard++ < 600) {
      let did = false;
      for (let i = 0; i < n; i++) {
        const m = B.move(S, "p" + i);
        if (m) {
          push(m, "p" + i);
          S = E.replay(ev);
          did = true;
          for (const p of Object.values(S.players)) {
            assert(p.m.t >= 0 && p.m.t <= 10);
            assert(p.m.e >= 0 && p.m.e <= 10);
            assert(p.m.s >= 0 && p.m.s <= 10);
            assert(p.m.m >= 0 && Number.isInteger(p.m.m));
            assert(p.acts <= D.rules.actionsPerRound);
          }
        }
      }
      if (!did) idle++;
    }
    const a = { lobby: "next", between: "next", news: "go", act: "bell", vote: S.vote && S.vote.win === undefined ? "count" : "close" }[S.phase];
    push({ a }, "h");
    S = E.replay(ev);
  }
  assert.equal(JSON.stringify(E.replay(ev)), JSON.stringify(S), "replay deterministic");
  return S;
}

for (const n of [4, 8]) {
  const stats = {};
  const G = 80;
  for (let g = 0; g < G; g++) {
    const S = simGame(n, g * 13 + n);
    for (const p of Object.values(S.players)) {
      const o = E.outcome(p);
      const s = stats[p.persona] = stats[p.persona] || { n: 0, fin: 0, str: 0, tasks: 0, loans: 0, gave: 0 };
      s.n++; if (o.finished) s.fin++; if (o.stretchDone) s.str++;
      s.tasks += o.tasksDone; if (p.loan) s.loans++; s.gave += o.gave;
    }
  }
  console.log(`${n}p (${G} games): ` + D.order.map(k => {
    const s = stats[k];
    return `${k} fin=${Math.round(100 * s.fin / s.n)}% str=${Math.round(100 * s.str / s.n)}% tasks=${(s.tasks / s.n).toFixed(1)} loan=${Math.round(100 * s.loans / s.n)}%`;
  }).join(" | "));
}
console.log("ok");