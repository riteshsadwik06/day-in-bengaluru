(() => {
  const $ = s => document.querySelector(s), app = $("#app"), P = DATA.personas, M = DATA.meters, K = ENGINE.K, SQ = ENGINE.SQ, R = DATA.rules;
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const sess = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  let S = null, net = null, me = null, hostId = null, code = null, mode = "home", view = "phone", ui = {}, online = true, botTimer = null, lastLog = 0, msg = "", startedHere = null, claims = null, changedAt = 0, tickAt = 0;

  let idle = 0; const RING = 10;   // seconds between everyone finishing and the bell

  /* words for numbers */
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const amt = d => list(K.filter(k => d[k]).map(k => `${Math.abs(d[k])} ${M[k]}`));
  function effect(d) { const l = K.filter(k => d[k] < 0), g = K.filter(k => d[k] > 0), o = []; if (g.length) o.push(`<b class="up">Gain ${amt(Object.fromEntries(g.map(k => [k, d[k]])))}</b>`); if (l.length) o.push(`<b class="down">Lose ${amt(Object.fromEntries(l.map(k => [k, d[k]])))}</b>`); return o.join(", ") || "No change"; }
  const payWords = pay => K.some(k => pay[k]) ? `Pay ${amt(pay)}` : "Free";
  const him = k => k === "manju" ? "him" : "her", who = q => `${esc(q.name)} (${P[q.persona].name})`;
  const taskName = (p, q) => p.done[q] && SQ[q].again ? SQ[q].again : DATA.costs[p.persona][q]?.name || (SQ[q].with === p.persona ? "Swap tips" : SQ[q].name);
  const dot = k => `<i class="dot" style="background:${P[k].colour}"></i>`;

  /* connection */
  const send = (a, by) => net.send({ ...a, by: by || me }).catch(() => { msg = "That didn't go through. Check your signal and try again."; draw(); });
  const host = a => send(a, hostId);
  function onLog(log) {
    let old = S; S = ENGINE.replay(log); const p = S.players[me];
    if (!old || old.phase !== S.phase || old.round !== S.round) changedAt = Date.now();
    if (old && old.made && old.games !== S.games) { old = null; ui = {}; lastLog = 0; $("#toast").className = ""; scrollTo(0, 0); }   // a new day in the same room
    if (old && old.phase !== "end" && S.phase === "end" && net && net.refresh) setTimeout(net.refresh, 0);   // read the whole list again, so every screen scores the same moves
    if (old && room() && old.phase !== S.phase && ["news", "vote"].includes(S.phase)) buzz();
    if (mode === "solo" && old && (old.phase !== S.phase || (S.vote && old.vote && S.vote.win !== undefined && old.vote.win === undefined))) { view = ["news", "between", "end"].includes(S.phase) || (S.phase === "vote" && S.vote.win !== undefined) ? "big" : "phone"; scrollTo(0, 0); }   // alone, the screen turns to the big screen when a room would look up
    if (S.started && (!old || old.started !== S.started)) startedHere = old && old.made ? Date.now() : Math.min(Date.now(), S.started);   // count down from when this screen heard, not from another phone's clock
    if (p && claims !== null && (p.claims || 0) > claims) setTimeout(() => toast(["Your seat was just opened somewhere else."]), 0);
    claims = p ? p.claims || 0 : null;
    if (p && old && mode === "player" || p && old && mode === "solo") {
      const say = [], quiet = new Set([ui.quiet]);
      for (const x of Object.values(S.asks)) { const was = old.asks[x.id]; if (x.to === me && was && was.status === "open" && x.status === "gone" && S.phase === "act") say.push(`${who(S.players[x.from])}'s request has closed.`); if (x.from !== me || (was && was.status === x.status) || x.status === "open") continue; const q = S.players[x.to];
        if (x.status === "gone" && x.rung && was) say.push(`The bell rang before ${who(q)} answered, so nothing was paid.`);
        if (x.status === "gone" && x.expired) say.push(`${who(q)} didn't answer, so your request closed.`);
        if (x.status === "no") say.push(`${who(q)} said no.`); if (x.status === "cant") say.push(`${who(q)} can't do it right now.`); if (x.status === "more") { say.push(`${who(q)} wants ${x.want} Money.`); buzz(); }
        if (x.status === "yes" && x.kind === "square" && !x.swap) { ui.after = { sq: x.sq, to: x.to, price: x.price }; quiet.add(SQ[x.sq].name); }
        if (x.status === "yes" && x.kind === "laptop") say.push(`${who(q)} lent you her laptop for this round.`); }
      if (S.phase === "news") for (const [a, b] of Object.entries(S.shield || {})) if (b === me && (old.shield || {})[a] !== me) say.push(`${who(S.players[a])} tipped you off. You'll dodge the Time loss.`);
      const fresh = p.log.slice(lastLog); if (fresh.length && lastLog) fresh.forEach(l => { if (!quiet.has(l.why) && Object.keys(l.d).length) say.push(`${esc(l.why)}: ${effect(l.d).replace(/<\/?b[^>]*>/g, "")}`); if (l.why.startsWith("Tip-off from")) say.push("If you agreed a price, pay it with \"Give someone Money or Time\"."); });
      if (say.length) toast(say.slice(-4)); else if (old.phase !== S.phase) $("#toast").className = "";
    }
    if (p) lastLog = p.log.length;
    if (old && old.round !== S.round) { ui.after = null; ui.tab = null; }
    if (ui.ask && S.phase !== "act") ui.ask = null; draw();
  }
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(150); } catch {} };
  const onStatus = ok => { if (ok !== online) { online = ok; draw(); } };
  function toast(t) { const el = $("#toast"); el.innerHTML = t.join("<br>"); el.className = "on"; clearTimeout(toast.t); toast.t = setTimeout(() => el.className = "", 4500); }
  const newCode = () => Array.from({ length: 4 }, () => "BCDFGHJKLMNPQRSTVWXZ"[Math.floor(Math.random() * 20)]).join("");

  // practice alone: you play one person on the same phone a room uses; this screen also runs the host's
  // automatic parts, and three practice players take the other people and use the same moves real players do
  const botAt = {};
  const think = m => 1000 * (m.a === "answer" ? 3 + Math.random() * 6 : m.a === "vote" ? 6 + Math.random() * 12 : ["dry", "shield"].includes(m.a) ? 3 + Math.random() * 6 : 5 + Math.random() * 9);
  function startSolo(persona) {
    net = NET.solo(onLog); me = "me"; hostId = "host"; mode = "solo"; view = "phone"; lastLog = 0; ui = {};
    host({ a: "create", v: R.build, seed: Math.floor(Math.random() * 1e9) }); send({ a: "join", name: "You", persona });
    ["Asha", "Ravi", "Meera"].forEach((n, i) => send({ a: "join", name: n, bot: true }, "b" + i));
    Object.keys(botAt).forEach(k => delete botAt[k]);
    clearInterval(botTimer); botTimer = setInterval(() => {   // each practice player takes a few seconds to decide, like a person
      if (mode !== "solo" || !S || S.phase === "end") return; const now = Date.now();
      for (const i of Object.keys(S.players).filter(i => i !== me)) { let m = BOTS.move(S, i); const b = S.players[i];
        if (!m && S.phase === "act" && b && !b.gone && !ENGINE.busy(S, b) && canAct(b)) m = { a: "enough", on: true };   // nothing worth doing: say so, as a person would, so the bell can ring
        if (!m) { delete botAt[i]; continue; }
        const d = botAt[i]; if (!d || (m.a === "answer" && d.m.id !== m.id) || (m.a !== d.m.a && ["vote", "dry", "shield", "life"].includes(m.a))) { botAt[i] = { m, at: now + think(m) }; continue; }   // decide once, then take a moment
        if (now >= d.at) { delete botAt[i]; send(d.m, i); } }
    }, 500);
    scrollTo(0, 0);
  }
  async function startHost() {
    try { let c; do c = newCode(); while (await NET.exists(c)); code = c; hostId = NET.uid(); store.set("dib-host-" + c, hostId); S = null; mode = "host"; net = NET.live(c, onLog, onStatus); await net.send({ a: "create", v: R.build, seed: Math.floor(Math.random() * 1e9), by: hostId }); location.hash = c + "-host"; }
    catch { mode = "home"; msg = "Couldn't reach the game database. Check the connection and try again."; draw(); }
  }
  // one seat per tab: a second tab in the same browser is asked who it is, instead of quietly sharing the first one's seat
  let letGo = null;
  const hold = id => new Promise(res => { if (!navigator.locks) return res(true); navigator.locks.request("dib-" + id, { ifAvailable: true }, l => { if (!l) return res(false); if (letGo) letGo(); res(true); return new Promise(done => letGo = done); }).catch(() => res(true)); });
  async function mySeat() {
    const k = "dib-me-" + code; let id = sess.get(k) || store.get(k), twin = null;
    if (id && !sess.get("dib-claimed-" + code)) { let ok = false; for (let i = 0; i < 5 && !ok; i++) { ok = await hold(id); if (!ok) await new Promise(r => setTimeout(r, 120)); } if (!ok) { twin = id; id = null; } }
    if (!id) { id = NET.uid(); if (!twin) store.set(k, id); hold(id); }
    sess.set(k, id); return [id, twin];
  }
  async function openRoom(c, asHost, watch) {
    code = c.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4); msg = "";
    try { if (!await NET.exists(code)) { msg = `There's no game with the code ${code}.`; mode = "home"; return draw(); } } catch { msg = "Couldn't reach the game. Check your signal and try again."; mode = "home"; return draw(); }
    hostId = store.get("dib-host-" + code); const to = watch ? "watch" : asHost && hostId ? "host" : "player", [id, twin] = to === "player" ? await mySeat() : [store.get("dib-me-" + code) || NET.uid(), null]; me = id; mode = to; if (net) net.stop(); lastLog = 0; S = null; claims = null; ui = { twin }; net = NET.live(code, onLog, onStatus); if (mode === "player" && location.hash !== "#" + code) location.hash = code; draw();
  }

  /* pieces */
  const clock = () => { const voting = S && S.phase === "vote" && S.vote.win === undefined; if (!S || !(voting || S.phase === "act") || !S.started) return ""; const s = Math.max(0, Math.round((voting ? R.voteSeconds : S.minutes * 60) - (Date.now() - (startedHere || S.started)) / 1000)); return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : voting ? "Vote now" : "Time's up"; };
  const btn = (label, data, cls = "", off = false) => `<button class="${cls}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")} ${off ? "disabled" : ""}>${label}</button>`;
  const when = () => S.round ? `${DATA.rounds[S.round - 1][0]}, ${DATA.rounds[S.round - 1][1].toLowerCase()}` : "Before dawn";
  const meters = p => `<div class="meters">${K.map(k => `<div class="${p.m[k] === 0 ? "dry" : ""}"><span>${M[k]}</span><strong>${p.m[k]}</strong><div class="pips" aria-hidden="true">${"<i class=f></i>".repeat(p.m[k])}${"<i></i>".repeat(10 - p.m[k])}</div></div>`).join("")}</div>`;
  function cityCard(big, only) {
    const c = DATA.city[S.city]; if (!c) return "";
    const rows = c.election ? "" : (only ? [only] : DATA.order).map(k => `<li>${dot(k)}<span class="who">${P[k].name}</span><span>${effect(c[k][0])}${c[k][1] ? ` <small>${c[k][1]}</small>` : ""}</span></li>`).join("");
    return `<section class="city ${big ? "big" : ""}"><header>City card: affects everyone</header><h2>${c.n}</h2><p>${c.x}</p><ul class="rows">${rows}</ul></section>`;
  }
  function voteCards(forHost) {
    const v = S.vote, done = v.win !== undefined, mine = v.by[me], n = Object.keys(v.by).length;
    const cards = v.cards.map((c, i) => { const x = DATA.policy[c]; return `<li class="${done && v.win === c ? "won" : ""} ${!forHost && mine === c ? "mine" : ""}"><h3>${x.n}</h3><p>Who pays: ${x.who}</p>${done ? `<p class="votes"><b>${v.tally[i]}</b> vote${v.tally[i] === 1 ? "" : "s"}</p>` : forHost ? "" : btn(mine === c ? "Your vote" : "Vote for this", { a: "vote", card: c }, mine === c ? "on" : "")}</li>`; }).join("");
    const w = DATA.policy[v.win];
    return `<section class="vote">${!done && forHost ? `<div class="clock voteclock">${clock()}</div>` : ""}<h2>${done ? "The room has decided" : "One change for the city"}</h2>${done ? "" : `<p>${forHost ? `${n} of ${ENGINE.alive(S).length} have voted. Argue it out loud before you tap. Who pays, and is that fair?` : "Argue for your choice out loud. What it does is only read out after the vote."}</p>`}<ol class="policies">${cards}</ol>
    ${done && v.tied > 1 ? `<p class="lead"><b>It was a tie, so it was settled by drawing lots.</b></p>` : ""}${done ? `<h3>What it does</h3><ul class="rows">${DATA.order.map(k => `<li>${dot(k)}<span class="who">${P[k].name}</span><span>${effect(w[k] || {})}</span></li>`).join("")}</ul>${w.says ? `<p class="lead"><b>${w.says}</b></p>` : ""}${forHost ? `<p class="note">${v.weightedWin === v.win ? "" : `If Tanya's vote counted 3 times and Kavya's twice, "${DATA.policy[v.weightedWin].n}" would have won instead. Whose voice usually counts more?`}${!DATA.order.some(k => K.some(m => (w[k] || {})[m] < 0)) ? " Nobody in this room paid for it. Who did?" : ""}</p>` : ""}` : ""}</section>`;
  }

  /* player phone */
  function phone() {
    const p = S && S.players[me];
    if (!S || !S.made) return `<main class="plain"><h1>Finding the game</h1><p>One moment.</p></main>`;
    const twin = !p && ui.twin && S.players[ui.twin];
    if (!p || p.gone) return `<main class="plain"><h1>Join the game</h1>${twin ? `<section class="alert"><h2>You're already playing as ${esc(twin.name)}</h2><p>That's open in another tab. To play as a second person, type a new name below.</p>${btn(`Carry on as ${esc(twin.name)} here`, { a: "seat", to: twin.id, sure: 1 }, "main")}</section>` : ""}<p>Game code ${esc(code)}. ${S.round ? "The day has already started. If you're new, you begin with a little less Time. If you're coming back, nothing is lost." : "You'll be given one of four people to be."}</p><form id="join"><label for="name">Your name</label><input id="name" maxlength="18" autocomplete="off" value="${esc(p ? p.name : twin ? "" : store.get("dib-name") || "")}" required><button class="main">${p ? "Come back in" : "Join"}</button></form>${seats()}<p class="leave">${btn(ui.boss ? "This takes over from the current host. Tap again if you run the game" : "Running the game? Host from here", { a: "boss" })}${btn("Just show me the big screen", { a: "watch" })}</p></main>`;
    const c = P[p.persona], why = ENGINE.blocked(S, p), solo = mode === "solo";
    let body = "";
    if (S.phase === "lobby") body = intro(p, c, solo);
    if (S.phase === "news") body = skipped() + news(p) + arrived(p) + shield(p) + dry(p) + "";
    if (S.phase === "between") body = recap(p) + dry(p) + "";
    if (S.phase === "vote") body = (room() && S.vote.win !== undefined ? lookUp("The room has decided", "Look up to see what changes, and for whom.") + `<div class="foryou"><span>${DATA.policy[S.vote.win].n}: what it does to you</span><strong>${effect(DATA.policy[S.vote.win][p.persona] || {})}</strong></div>` : voteCards(false)) + dry(p);
    if (S.phase === "act") body = p.sit ? `<section class="alert"><h2>You're sitting this round out</h2><p>A meter hit 0, so no tasks for you. You can still say yes when others ask for help, and get paid.</p></section>` : p.life && !p.life.done ? waiting(p) + life(p) : lateIntro(p) + goal(p) + waiting(p) + haggle(p) + shield(p) + tasks(p, why) + tools(p) + changes(p);
    if (S.phase === "end") body = myEnd(p);
    return `<div class="phone" style="--p:${c.colour}"><header class="top"><div class="id"><div><h1>${c.name}</h1><span>${esc(p.name)}, ${c.type.replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase())}</span></div><div class="time"><b class="clock">${clock()}</b><span>${S.round ? `Round ${S.round}, ${when()}` : "Before 6 am"}</span></div></div>${meters(p)}</header><main>${body}${mode === "player" && S.phase !== "end" ? `<p class="leave">${btn(ui.leave ? "Tap again to leave the game" : "Leave the game", { a: "leaveroom" })}</p>` : ""}</main></div>${incoming(p)}${askSheet(p)}`;
  }
  // back in from a different phone
  function seats() { const L = S.order.map(i => S.players[i]).filter(q => q.id !== me && q.id !== ui.twin && !q.removed && !q.bot); return L.length ? `<section class="seats"><h2>Already playing?</h2><p>If you changed phone or lost your place, tap your name.</p><div class="choose">${L.map(q => btn(ui.seat === q.id ? `I'm ${esc(q.name)}. Carry on here` : `${dot(q.persona)}${who(q)}`, { a: "seat", to: q.id }, ui.seat === q.id ? "main" : "")).join("")}</div></section>` : ""; }
  const powers = c => `<dl class="powers"><div><dt>${c.asset[0]}</dt><dd>${c.asset[1]}</dd></div><div><dt>${c.limit[0]}</dt><dd>${c.limit[1]}</dd></div></dl>`;
  const typical = p => R.typical[p.persona];
  function intro(p, c, solo) {
    const i = ui.intro || 0, dots = `<p class="steps" aria-label="Step ${i + 1} of 3">${[0, 1, 2].map(n => `<i class="${n === i ? "on" : ""}"></i>`).join("")}</p>`;
    const pages = [
      `<h2>Today you are ${c.name}</h2><p class="lead">${c.life}</p><p>The four numbers above are what ${c.name} wakes up with. Other people start with different ones.</p><p><b>Time</b> and <b>Energy</b> are what the day uses up. <b>Money</b> is what's in hand. <b>Safety</b> is how secure life feels, at work and on the street.</p>${(o => o.length ? `<details><summary>Be someone else</summary><div class="choose">${o.map(k => btn(P[k].name, { a: "persona", k })).join("")}</div></details>` : `<p class="note">Everyone else is taken.</p>`)(DATA.order.filter(k => ENGINE.canBe(S, p, k)))}`,
      `<h2>Your goal</h2><ul class="plainlist lead"><li>Get as many of the day's tasks done as you can.</li><li>Don't let any of your four numbers fall to 0.</li></ul><div class="points"><p><b>${R.score.task} point</b> for each task</p><p><b>${R.score.togetherExtra} extra</b> if you did it with someone</p><p><b>Your lowest number, doubled</b>, at the end. If your lowest is 3, that's ${3 * R.score.lowest} points, so don't burn out</p><p><b>0 points</b> for helping someone else, so agree a price that makes it worth your while</p></div><p>At the end your score is set against a typical ${c.name}'s day, not against people who started with more.</p>`,
      `<h2>Each round has three steps</h2><ol class="three"><li><b>News</b><span>Something happens in the city. See what it does to you.</span></li><li><b>Choose ${R.actionsPerRound} tasks</b><span>Some you do alone. Some need another person: find them and agree a price.</span></li><li><b>Bell</b><span>The round ends. There are ${R.rounds} rounds, from 6 am to 10 pm.</span></li></ol>${powers(c)}`
    ];
    return `<section class="intro">${pages[i]}${dots}<div class="two">${i ? btn("Back", { a: "intro", i: i - 1 }) : ""}${i < 2 ? btn("Next", { a: "intro", i: i + 1 }, "main") : solo ? btn("Start the day", { h: "next" }, "main") : ""}</div>${i === 2 && !solo ? `<p class="wait">You're ready. Waiting for the facilitator to start.</p>` : ""}</section>`;
  }
  const room = () => mode === "player" || mode === "solo", hosting = () => mode === "host" || mode === "solo";
  const lookUp = (t, x) => `<section class="lookup"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 54V14M14 32l18-18 18 18"/></svg><h2>${t}</h2>${x ? `<p>${x}</p>` : ""}${mode === "solo" ? btn("Show the big screen", { a: "view", v: "big" }, "main") : ""}</section>`;
  const skipped = () => S.skipped.includes(S.round - 1) ? `<p class="wait">The ${DATA.rounds[S.round - 2][0]} round was skipped, so it's now ${DATA.rounds[S.round - 1][0]}.</p>` : "";
  function news(p) {
    const c = DATA.city[S.city], me_ = c[p.persona], tip = Object.entries(S.shield || {}).find(([, b]) => b === p.id), own = P[p.persona].shield, d = me_ ? { ...me_[0] } : {}, dodge = d.t < 0 && (own || tip); if (dodge) delete d.t;
    const mine = c.election ? "" : `<div class="foryou"><span>${c.n}: what it does to you when the round starts</span><strong>${K.some(k => d[k]) ? effect(d) : dodge ? "Nothing" : "No change"}</strong>${dodge ? `<small>${own ? "You know the streets, so you dodge the Time loss." : `${who(S.players[tip[0]])} tipped you off, so you dodge the Time loss.`}</small>` : ""}${me_[1] ? `<small>${me_[1][0].toUpperCase() + me_[1].slice(1)}</small>` : ""}</div>`;
    if (room()) return lookUp("Look up at the screen", c.election ? "The whole room is about to vote on one change for the city." : "Hear what it does to everyone, not only you.") + mine;
    return `<section class="city"><header>News, ${when()}</header><h2>${c.n}</h2><p>${c.x}</p>${c.election ? "" : `<div class="foryou"><span>What it does to you</span><strong>${K.some(k => d[k]) ? effect(d) : dodge ? "Nothing" : "No change"}</strong>${dodge ? `<small>${own ? "You know the streets, so you dodge the Time loss." : `${who(S.players[tip[0]])} tipped you off, so you dodge the Time loss.`}</small>` : ""}${me_[1] ? `<small>${me_[1][0].toUpperCase() + me_[1].slice(1)}</small>` : ""}</div><p class="sub">What it does to the others</p><ul class="rows">${DATA.order.filter(k => k !== p.persona).map(k => `<li>${dot(k)}<span class="who">${P[k].name}</span><span>${effect(c[k][0])}${c[k][1] ? ` <small>${c[k][1]}</small>` : ""}</span></li>`).join("")}</ul>`}${S.round > 1 ? `<p class="note">A new part of the day also gives everyone ${R.hoursBack} Time.</p>` : ""}</section>`;
  }
  function recap(p) {
    if (room()) return lookUp("Phones down", "Talk about what's on the screen.") + `<details><summary>My score: ${ENGINE.score(p).total}</summary>${scoreLine(p, ENGINE.score(p))}</details>`;
    const done = Object.entries(p.done).filter(([, d]) => d.round === S.round).map(([q]) => taskName(p, q)), s = ENGINE.score(p);
    return `<section><h2>Round ${S.round} of ${R.rounds} is over</h2><p>${done.length ? `You did: ${list(done.map(x => x.toLowerCase()))}.` : "You didn't get anything done this round."}</p>${scoreLine(p, s)}</section>${changes(p)}`;
  }
  const scoreLine = (p, s) => `<div class="sofar"><p><b>${s.total}</b> points so far</p><ul class="sumlist"><li><span>Tasks done</span><b>${s.tasks}</b></li><li><span>Done with someone</span><b>+${s.together}</b></li><li><span>Lowest number is ${s.low}, counted twice</span><b>+${s.low * 2}</b></li></ul></div>`;
  const openTasks = p => [...Object.keys(DATA.squares), ...p.extra].filter(q => !p.done[q] || (SQ[q].again && p.done[q].last !== S.round));
  const ownOk = (p, q) => { const c = ENGINE.cost(S, p, q); return !c.later && (ENGINE.can(p, c.pay) || (c.or && ENGINE.can(p, c.or))); };
  const canAct = p => !p.sit && !p.enough && p.acts < R.actionsPerRound && openTasks(p).some(q => SQ[q].with ? ENGINE.helpers(S, p, q).some(h => SQ[q].with === p.persona || ENGINE.can(h, ENGINE.helpPay(h))) : ownOk(p, q));
  // the point of the game: what that same thing costs everyone else
  function after(p) {
    const a = ui.after, d = a && p.done[a.sq]; if (!d) return ""; const q = a.sq, others = DATA.order.filter(k => k !== p.persona);
    if (a.to) { const h = S.players[a.to], pay = ENGINE.helpPay(h); return `<div class="mean"><div class="say">${STORYUI.face(h.persona, 48)}<p><b>${taskName(p, q)}: done.</b> ${a.price ? `You paid ${a.price} Money.` : "A favour."} It cost ${who(h)} ${amt(pay)}.</p></div>${btn("OK", { a: "afterok" })}</div>`; }
    if (room()) return `<div class="mean"><p class="tell"><b>${taskName(p, q)}.</b> ${TALES.solo[q][p.persona][2]}</p></div>`;
    return `<div class="mean"><p class="tell">${TALES.solo[q][p.persona][2]}</p><p class="sub">The same thing, for the others</p><ul class="costs">${others.map(k => { const c = DATA.costs[k][q].pay; return `<li>${STORYUI.face(k, 36)}<span>${P[k].name}</span><b>${K.some(x => c[x]) ? amt(c) : "Free"}</b></li>`; }).join("")}</ul>${btn("OK", { a: "afterok" })}</div>`;
  }
  const lateIntro = p => p.lateAt === S.round && !ui.read ? `<section class="alert"><h2>You joined partway through</h2><p>You start with less Time than the others did. Do up to ${R.actionsPerRound} tasks a round: ${R.score.task} point alone, ${R.score.task + R.score.togetherExtra} with someone. Your lowest number, doubled, is added at the end, so don't let any of them reach 0.</p>${btn("Got it", { a: "read" })}</section>` : "";
  function goal(p) {
    const left = R.actionsPerRound - p.acts, low = K.filter(k => p.m[k] <= 1), zero = low.filter(k => p.m[k] === 0);
    return `<section class="goal"><h2>${p.enough ? "You're done for this round" : left && !canAct(p) ? "Nothing left you can do" : left ? `Choose up to ${left} ${left < R.actionsPerRound ? "more " : ""}task${left === 1 ? "" : "s"}` : "You're done for this round"}</h2>${zero.length ? `<p class="need"><b>${list(zero.map(k => M[k]))} ${zero.length > 1 ? "are" : "is"} at 0.</b> If that's still so at the bell, you'll miss the next round${S.round <= R.lastLoanRound && !p.loan && zero.length === 1 ? " or take a loan" : ""}. Find someone to swap tips with${zero.some(k => k === "t" || k === "m") ? ", or ask for a gift" : ""}.</p>` : low.length ? `<p><b>Careful:</b> ${list(low.map(k => M[k]))} ${low.length > 1 ? "are" : "is"} almost gone.</p>` : left && !p.enough ? "" : `<p>You can still say yes when others ask, or give someone a hand below.</p>`}${p.enough && left ? btn("Carry on choosing", { a: "enough" }) : ""}${after(p)}</section>`;
  }
  const arrived = p => p.isNew ? `<p class="wait"><b>New for you this round:</b> ${SQ[p.isNew].name.toLowerCase()}. You'll need a ${P[SQ[p.isNew].with].name}.</p>` : "";
  function shield(p) {
    const c = DATA.city[S.city]; if (!P[p.persona].shield || c.election) return "";
    if (S.phase === "act") { const L = S.shield[p.id] === undefined ? ENGINE.alive(S).filter(q => q.id !== p.id && q.cityT > 0) : []; return L.length ? `<details class="tip"><summary>Tip off one person (still open)</summary><p>The news cost these people Time. You know a way round it, so whoever you choose gets it back. Agree what it's worth first. They pay you with "Give someone Money or Time" on their phone.</p><div class="choose">${L.map(q => btn(`${dot(q.persona)}${who(q)}: ${q.cityT} Time back`, { a: "shield", to: q.id })).join("")}</div></details>` : ""; } const hurt = ENGINE.alive(S).filter(q => q.id !== p.id && c[q.persona][0].t < 0 && !P[q.persona].shield), to = S.shield[p.id]; if (!hurt.length) return "";
    return `<section><h3>You can tip off one person</h3><p>Whoever you choose dodges the Time loss too. Ask for something in return. No rush: you can also do this once the round has started.</p><div class="choose">${hurt.map(q => btn(`${dot(q.persona)}${who(q)}`, { a: "shield", to: q.id }, to === q.id ? "on" : "")).join("")}</div></section>`;
  }
  function dry(p) {
    if (p.mustSit) return `<section class="alert"><h2>You'll miss the next round</h2><p>${p.sitWhy === "two" ? "You've run out of more than one thing, and a loan only fills one" : p.sitWhy === "loan" ? "You've run out again, and you only get one loan" : p.sitWhy === "late" ? "You've run out, and it's too late in the day for a loan" : "You've run out"}, so you stop and recover. Anything below ${R.recover} goes back up to ${R.recover}. You can still help others.</p></section>`;
    if (!p.dry) return ""; const k = p.dry[0];
    return `<section class="alert"><h2>You've run out of ${M[k]}</h2><p>What will you do?</p><div class="choose">${btn(`Stop and recover<small>Miss the next round. Anything below ${R.recover} goes back up to ${R.recover}.</small>`, { a: "dry", k })}${btn(`Take a loan on the app<small>Gain ${R.loanGives} ${M[k]} and keep going. Lose ${R.loanCosts} Money after every later round. You only get one.</small>`, { a: "dry", loan: 1, k })}</div></section>`;
  }
  function life(p) {
    if (!p.life || p.life.done) return ""; const c = ENGINE.lifeCard(p), q = c.ask, one = c.o.length === 1 && !q, poor = q && p.m.m < (q.price || 0);
    const cv = P[p.persona].convert;
    return `<section class="life"><header>This only happens to you</header><h2>${c.n}</h2><p>${c.x}</p>${one ? `<div class="foryou"><span>What it does to you</span><strong>${effect(c.o[0].d)}</strong></div>` : `<p><b>Choose one.</b> Then you pick your tasks. If the bell rings first, it's "${c.o[0].l}".${q && q.need ? ` Ask ${q.need} people, one at a time.` : ""}</p>`}<div class="opts">${q ? btn(`${q.l}${q.need ? ` (${p.life.signed.length} of ${q.need})` : ""}<small>${[q.price ? `Pay them ${q.price} Money` : "", q.get ? effect(q.get).replace(/<\/?b[^>]*>/g, "") : "", q.helper ? `They lose ${amt(q.helper)}` : ""].filter(Boolean).join(". ") || "Costs nothing, if they agree"}</small>`, { a: "askopen", kind: "life" }, "", poor) : ""}${poor && cv && cv.get.m ? btn(`${cv.label} first: ${amt(cv.pay)} for ${amt(cv.get)}`, { a: "convert" }, "", !ENGINE.can(p, cv.pay)) : ""}${c.o.map((o, i) => one ? btn("OK, now choose my tasks", { a: "life", o: i }, "main") : btn(`${o.l}<small>${effect(o.d).replace(/<\/?b[^>]*>/g, "")}${K.some(k => -(o.d[k] || 0) > p.m[k]) ? `. You only have ${amt(Object.fromEntries(K.filter(k => -(o.d[k] || 0) > p.m[k]).map(k => [k, p.m[k]]))) || list(K.filter(k => -(o.d[k] || 0) > p.m[k]).map(k => "0 " + M[k]))}` : ""}</small>`, { a: "life", o: i })).join("")}${p.network && c.o.every(o => K.reduce((n, k) => n + (o.d[k] || 0), 0) < 0) ? btn("Use your worker network<small>Cancels this card. Once a game.</small>", { a: "network", to: p.id }) : ""}</div></section>`;
  }
  function tools(p) {
    const c = P[p.persona], o = []; if (c.convert) o.push(btn(`${c.convert.label}: ${amt(c.convert.pay)} for ${amt(c.convert.get)}`, { a: "convert" }, "", !ENGINE.can(p, c.convert.pay)));
    if (c.laptopExtra && !p.laptop && ENGINE.alive(S).some(q => q.persona === "tanya")) o.push(btn("Borrow a laptop from a Tanya", { a: "askopen", kind: "laptop" }));
    if (p.network) { const n = ENGINE.alive(S).filter(q => q.id !== p.id && q.life && !q.life.done); if (n.length) o.push(`<details><summary>Cancel what just happened to someone</summary><div class="choose">${n.map(q => btn(`${dot(q.persona)}${who(q)}: ${ENGINE.lifeCard(q).n}`, { a: "network", to: q.id })).join("")}</div></details>`); }
    if (S.undo[p.id]) o.push(btn("Undo last move", { a: "undo" })); if (!p.sit && !p.enough && p.acts < R.actionsPerRound && !(p.life && !p.life.done)) o.push(btn("I'm done for this round", { a: "enough", on: 1 })); return o.length ? `<div class="tools">${o.join("")}</div>` : "";
  }
  const lastAsk = (p, f) => Object.values(S.asks).filter(x => x.from === p.id && x.round === S.round && f(x)).pop();
  function haggle(p) {
    const all = Object.values(S.asks).filter(y => y.from === p.id && y.round === S.round), x = all.filter((y, i) => y.status === "more" && !p.done[y.sq] && ui.drop !== y.id && !all.slice(i + 1).some(z => z.sq === y.sq)).pop(); if (!x || ENGINE.blocked(S, p)) return ""; const q = S.players[x.to]; if (q.gone) return "";
    return `<section class="haggle"><h3>${who(q)} wants ${x.want} Money</h3><p>You offered ${x.price || "nothing"} for: ${SQ[x.sq].name.toLowerCase()}. Go and talk. You could meet in the middle.</p><div class="choose">${Array.from({ length: x.want - x.price }, (_, i) => x.price + 1 + i).slice(-3).map(n => btn(`Offer ${n}`, { a: "offer", to: x.to, sq: x.sq, price: n }, n === x.want ? "main" : "", p.m.m < n)).join("")}${btn("Leave it", { a: "drop", id: x.id })}</div>${p.m.m < x.want ? `<p class="need">You only have ${p.m.m} Money.</p>` : ""}</section>`;
  }
  function waiting(p) { const b = ENGINE.busy(S, p); return b ? `<section class="alert"><p>Waiting for <b>${esc(S.players[b.to].name)} (${P[S.players[b.to].persona].name})</b> to answer${b.price ? ` your offer of ${b.price} Money` : ""}. If there's no answer in ${R.askSeconds} seconds it closes. Asking someone else also closes it.</p>${btn("Cancel the request", { a: "cancel", id: b.id })}</section>` : ""; }
  function tasks(p, why) {
    const row = (q, old) => {
      const done = p.done[q], s = SQ[q], n = taskName(p, q);
      if (done && (old || !s.again || done.last === S.round)) return `<li class="done"><span><b>${old ? DATA.costs[p.persona][q]?.name || (s.with === p.persona ? "Swap tips" : s.name) : n}</b><small>Done${done.with && S.players[done.with] ? ` with ${esc(S.players[done.with].name)}` : ""}${done.price ? ` for ${done.price} Money` : ""}</small></span><svg viewBox="0 0 24 24" role="img" aria-label="Done"><path d="M4 13l5 5L20 6"/></svg></li>`;
      if (s.with) { const swap = s.with === p.persona, h = ENGINE.helpers(S, p, q), tw = swap && ENGINE.twins(S, p).length; return `<li class="with"><span><b>${n}${p.isNew === q ? ` <mark>New</mark>` : ""}</b><small>${swap ? (tw ? `With another ${P[s.with].name}` : "With anyone, as there's no other " + P[s.with].name) + ". You can ask once a day, though others can still ask you. You both gain 1 on any meter" : `Find ${list(h.map(who)).replace(" and ", " or ") || "a " + P[s.with].name}. ${h.length ? `It costs ${him(s.with)} ${amt(ENGINE.helpPay(h[0]))}` : "Nobody is here"}`}</small></span>${btn("Ask", { a: "askopen", kind: "square", sq: q }, "", !!why || !h.length)}</li>`; }
      const c = ENGINE.cost(S, p, q), ok = !c.later && ENGINE.can(p, c.pay), alt = !c.later && c.or && ENGINE.can(p, c.or);
      return `<li><span><b>${n}</b><small>${at(q)}${done ? ". No extra point, but it keeps you going" : ""}</small><small class="cost">${payWords(c.pay)}${c.extra ? ` (${c.extra})` : ""}${c.or ? `, or ${amt(c.or)}` : ""}${K.some(k => c.get[k]) ? `, <em>get ${amt(c.get)}</em>` : ""}</small>${c.later ? `<small class="need">From ${c.later}</small>` : !ok && !alt ? `<small class="need">Needs ${ENGINE.short(p, c.pay)}</small>` : ""}</span><span class="do">${c.or ? btn(`Pay ${amt(c.pay)}`, { a: "tick", sq: q }, "", !!why || !ok) + btn(`Pay ${amt(c.or)}`, { a: "tick", sq: q, or: 1 }, "", !!why || !alt) : btn("Do it", { a: "tick", sq: q }, "", !!why || !ok)}</span></li>`;
    };
    const at = q => DATA.costs[p.persona][q]?.at || SQ[q].at, all = [...Object.keys(DATA.squares), ...p.extra], open = openTasks(p), done = all.filter(q => p.done[q]);
    const tog = open.filter(q => SQ[q].with), own = open.filter(q => !SQ[q].with), ok = q => ownOk(p, q);
    const near = (x, y) => DATA.stations.indexOf(at(x)) - DATA.stations.indexOf(at(y)), yes = own.filter(ok).sort(near), no = own.filter(q => !ok(q)).sort(near), tab = ui.tab || (tog.length ? "with" : "own");
    if (p.enough || p.acts >= R.actionsPerRound) return `<section class="tasks">${offer(p)}${done.length ? `<details><summary>All you've done today (${done.length})</summary><ul>${done.map(q => row(q, true)).join("")}</ul></details>` : ""}</section>`;
    const ul = (a, old) => `<ul>${a.map(q => row(q, old)).join("")}</ul>`, fold = (t, a, old) => a.length ? `<details><summary>${t} (${a.length})</summary>${ul(a, old)}</details>` : "";
    const none = DATA.order.filter(k => k !== p.persona && ENGINE.alive(S).some(q => q.persona === k) && !tog.some(q => SQ[q].with === k)).map(k => P[k].name), two = R.score.task + R.score.togetherExtra;
    return `<section class="tasks"><div class="seg" role="group" aria-label="Kind of task">${btn(`With someone (${tog.length})`, { a: "tab", t: "with" }, tab === "with" ? "on" : "")}${btn(`On your own (${yes.length})`, { a: "tab", t: "own" }, tab === "own" ? "on" : "")}</div>
    ${tab === "own" ? (yes.length ? `<p class="note">Each new one is worth ${R.score.task} point.</p>${ul(yes)}` : `<p>Nothing you can afford alone right now.${tog.length ? " Try asking someone." : ""}</p>`) + fold("Not now", no) : tog.length ? `<p class="note">Each one is worth <b>${two} points</b> to you. Find the person, agree a price out loud, then tap Ask.</p>${ul(tog)}${none.length ? `<p class="note">Nothing you need from ${list(none).replace(" and ", " or ")} right now${S.round < R.rounds ? ". New needs turn up as the day goes on" : ""}.</p>` : ""}` : `<p>Nobody you need right now.${S.round < 6 ? " Something new will turn up next round." : ""}</p>`}${tab === "with" ? offer(p) : ""}${fold("All you've done today", done, true)}</section>`;
  }
  function offer(p) {
    const h = P[p.persona].helps, o = ENGINE.alive(S).filter(q => q.id !== p.id), g = ui.give || {};
    return `<div class="offer"><h3>What you can offer</h3><p>${h.verb}. It costs you ${amt(ENGINE.helpPay(p))} each time, so ask for what it's worth.</p><details><summary>Give someone Money or Time</summary><div class="choose">${o.map(q => btn(`${dot(q.persona)}${who(q)}`, { a: "giveto", to: q.id }, g.to === q.id ? "on" : "")).join("")}</div>${g.to ? `<div class="choose">${btn("Give 1 Money", { a: "give", k: "m" }, "", p.m.m < 1)}${btn("Give 1 Time", { a: "give", k: "t" }, "", p.m.t < 1)}</div>` : ""}</details></div>`;
  }
  const changes = p => `<details class="log"><summary>What changed my meters</summary><ul>${p.log.slice().reverse().map(l => `<li><span>Round ${l.r || "0"}. ${esc(l.why)}</span><span>${effect(l.d)}</span></li>`).join("") || "<li>Nothing yet</li>"}</ul></details>`;
  const pickMeter = (p, sel) => `<fieldset><legend>Gain 1 on</legend><div class="choose">${K.map(k => btn(`${M[k]} (${p.m[k]})`, { a: "meter", k }, sel === k ? "on" : "")).join("")}</div></fieldset>`;
  const lowest = p => K.reduce((a, b) => p.m[b] < p.m[a] ? b : a);
  function incoming(p) {
    const x = Object.values(S.asks).find(a => a.to === p.id && a.status === "open"); if (!x || S.phase !== "act") return "";
    if (ui.seen !== x.id) { ui.seen = x.id; ui.seenAt = Date.now(); setTimeout(draw, 620); buzz(); }
    const early = Date.now() - ui.seenAt < 600;   // so a tap meant for something else can't answer it
    if (ui.ask) return ""; const queue = Object.values(S.asks).filter(a => a.to === p.id && a.status === "open").length - 1;
    const q = S.players[x.from], t = ENGINE.terms(S, x), ok = ENGINE.can(p, t.pay), c = x.kind === "life" ? ENGINE.lifeCard(q) : null;
    const what = x.sq && DATA.extras[x.sq] ? `asks you: ${SQ[x.sq].name.toLowerCase()}` : x.kind === "laptop" ? "wants to borrow your laptop for this round" : c ? `needs help: ${c.n}` : x.swap ? "wants to swap tips" : `wants ${P[p.persona].helps.verb.toLowerCase()}`;
    return `<aside class="sheet" style="--p:${P[q.persona].colour}" role="dialog" aria-label="Request">${queue ? `<p class="note">${queue} more waiting for you after this one.</p>` : ""}<h2>${esc(q.name)} (${P[q.persona].name}) ${what}</h2>${c ? `<p>${c.x}</p>` : ""}<ul class="deal"><li>You get <b>${x.price ? `${x.price} Money` : x.swap ? "1 on any meter" : "nothing but their thanks"}</b></li><li>You pay <b>${K.some(k => t.pay[k]) ? amt(t.pay) : "nothing"}</b></li></ul>${x.price && p.m.m + x.price > 10 ? `<p class="need">You can only hold 10 Money, so you'd keep ${10 - p.m.m} of it.</p>` : ""}${x.swap ? `<p class="note">Only the person asking scores points. You both gain 1.</p>` + pickMeter(p, ui.k || lowest(p)) : ""}${ok ? "" : `<p class="need">You need ${ENGINE.short(p, t.pay)}.</p>`}${ok && x.kind === "square" && !x.swap ? q.m.m <= x.price ? `<p class="note">That's all the Money ${esc(q.name)} has.</p>` : `<div class="askmore"><span>Want more? Ask for</span>${[1, 2, 3].map(i => x.price + i).filter(n => n <= q.m.m && p.m.m + n <= 10).map(n => btn(n, { a: "answer", id: x.id, want: n }, "", early)).join("")}<span>Money</span></div>` : ""}<div class="two">${btn(ok ? "Say no" : "I can't right now", { a: "answer", id: x.id }, ok ? "" : "main", early)}${ok ? btn("Agree", { a: "answer", id: x.id, yes: 1 }, "main", early) : ""}</div></aside>`;
  }
  function askSheet(p) {
    const a = ui.ask; if (!a) return ""; const inc = Object.values(S.asks).find(x => x.to === p.id && x.status === "open"); let folk, title, price = null, swap = false;
    if (a.kind === "square") { folk = ENGINE.helpers(S, p, a.sq); swap = SQ[a.sq].with === p.persona; title = taskName(p, a.sq); if (!swap) price = (ready) => `<fieldset><legend>Tap the price you agreed</legend><div class="prices">${[0, 1, 2, 3, 4, 5].filter(n => n <= p.m.m).map(n => btn(n ? `${n}` : "Free", { a: "asksend", price: n }, n ? "main" : "", !ready)).join("")}<span>Money</span></div></fieldset>`; }
    else if (a.kind === "life") { const c = ENGINE.lifeCard(p); folk = ENGINE.alive(S).filter(q => q.id !== p.id && c.ask.who.includes(q.persona) && !p.life.signed.includes(q.persona)); title = c.ask.l; }
    else { folk = ENGINE.alive(S).filter(q => q.persona === "tanya"); title = "Borrow a laptop"; }
    const to = folk.some(q => q.id === a.to) ? a.to : folk.length === 1 ? folk[0].id : null; a.to = to;
    return `<aside class="sheet" role="dialog" aria-label="Ask for help">${inc ? `<p class="wait">${who(S.players[inc.from])} is asking you for something. You'll see it when you close this.</p>` : ""}<h2>${title}</h2><fieldset><legend>Who did you find?</legend><div class="choose">${folk.map(q => btn(`${dot(q.persona)}${who(q)}`, { a: "to", to: q.id }, to === q.id ? "on" : "")).join("") || "Nobody in the room can do this."}</div></fieldset>${a.kind === "square" ? `<ul class="deal"><li>You get <b>${R.score.task + R.score.togetherExtra} points${swap ? " and 1 on a meter" : ""}</b></li>${to && !swap ? `<li>It costs ${him(S.players[to].persona)} <b>${amt(ENGINE.helpPay(S.players[to]))}</b></li>` : ""}</ul>` : ""}${(() => { const x = to && a.sq && lastAsk(p, y => y.to === to && y.sq === a.sq && ["no", "more"].includes(y.status)); return x ? `<p class="need">${x.status === "more" ? `They asked for ${x.want} Money.` : `They said no to ${x.price ? x.price + " Money" : "doing it free"} this round.`}</p>` : ""; })()}${!to && folk.length ? `<p class="need">Tap who you found first.</p>` : ""}${price ? price(!!to) : ""}${swap ? `<fieldset><legend>Tap what you want 1 more of. That sends it.</legend><div class="choose">${K.map(k => btn(`${M[k]} (${p.m[k]})`, { a: "asksend", k }, "main", !to)).join("")}</div></fieldset>` : ""}<div class="two">${btn("Close", { a: "askclose" })}${price || swap ? "" : btn("Send request", { a: "asksend" }, "main", !to)}</div></aside>`;
  }
  function myEnd(p) { const s = ENGINE.score(p), c = P[p.persona], sg = s.diff > 0 ? `${s.diff} better than` : s.diff < 0 ? `${-s.diff} short of` : "level with"; return `<section><h2>${c.name}'s day scored ${s.total}</h2><p class="lead">That's ${sg} a typical ${c.name}'s day (${s.typical}).</p><ul class="sumlist"><li><span>Tasks done</span><b>${s.tasks}</b></li><li><span>Done with someone else, 1 extra each</span><b>${s.together}</b></li><li><span>Lowest number (${s.low}), counted twice</span><b>${s.low * 2}</b></li></ul><p>You helped ${p.gave} time${p.gave === 1 ? "" : "s"}${p.gifts ? `, gave ${p.gifts} gift${p.gifts === 1 ? "" : "s"}` : ""} and said no ${p.refused} time${p.refused === 1 ? "" : "s"}. None of that scored. Should it?</p><p>${p.firstDry ? `${M[p.firstDry.k]} ran out first, in round ${p.firstDry.round}. Was that the one you expected?` : "No meter ever ran out. Whose did?"}</p><p>Find someone who was a different person today. Tell them one moment from your day.</p></section>${changes(p)}`; }

  /* facilitator screen */
  const TALK = ["Whose morning sounds hardest so far? Ask them what happened.", "Who did you ask for help today? Would you do their job for that price?", "Who has been helped the most? Who has done the most helping?", "Who is nearly out of something? Could anyone here change that?", "Who has nothing left to do, and who has nothing left to do it with?"];
  // one thing that really happened this round, and what it costs all four
  function spotlight() {
    const gap = q => { const n = DATA.order.map(k => K.reduce((t, m) => t + (DATA.costs[k][q].pay[m] || 0), 0)); return Math.max(...n) - Math.min(...n); }, used = new Set(); let pick = null;
    for (let r = 1; r <= S.round; r++) { const here = new Set(); for (const p of ENGINE.alive(S)) for (const [q, d] of Object.entries(p.done)) if (TALES.solo[q] && d.round === r) here.add(q); pick = [...here].filter(q => !used.has(q)).sort((a, b) => gap(b) - gap(a) || (a < b ? -1 : 1))[0] || null; if (pick) used.add(pick); }
    return pick;   // never the same comparison twice in a day
  }
  function meanwhile() {
    const q = spotlight(), now = S.trades.filter(t => t.round === S.round), yes = now.filter(t => t.status === "yes"), deals = yes.filter(t => !t.swap && t.kind !== "laptop" && t.price), swaps = yes.filter(t => t.swap).length, fav = yes.length - deals.length - swaps, up = now.filter(t => t.status === "more").length, some = (n, a, b) => n ? [`${n} ${n === 1 ? a : b}`] : [], no = S.trades.filter(t => t.round === S.round && t.status === "no").length;
    return `<div class="mw">${q ? `<h2>${SQ[q].name}: one city, four days</h2><p class="lead">Somebody here did this today. This is what the same thing is like for each of the four.</p><ul class="four">${DATA.order.map(k => { const c = DATA.costs[k][q]; return `<li style="--p:${P[k].colour}">${STORYUI.face(k, 96)}<h3>${P[k].name}</h3><strong>${K.some(m => c.pay[m]) ? amt(c.pay) : "Free"}</strong><p>${TALES.solo[q][k][3]}</p></li>`; }).join("")}</ul>` : `<h2>Round ${S.round} is over</h2>`}
    ${now.length ? `<p class="lead">This round: ${list([...some(deals.length, "paid deal", "paid deals"), ...some(fav, "favour", "favours"), ...some(swaps, "swap", "swaps"), ...some(up, "request for more money", "requests for more money"), ...some(no, "refusal", "refusals"), ...some(now.filter(t => t.status === "cant").length, "person who couldn't help", "people who couldn't help")])}.</p>` : ""}
    <p class="ask">${TALK[(S.round - 1) % TALK.length]}</p></div>`;
  }
  const steps = { lobby: ["Start the day", "next"], between: ["Next part of the day", "next"], news: ["Start the round", "go"], act: ["Ring the bell early", "bell"] };
  const going = () => ENGINE.alive(S).filter(p => !p.bot && !p.sit && (canAct(p) || (p.life && !p.life.done))), unvoted = () => ENGINE.alive(S).filter(p => !p.bot && !(p.id in S.vote.by));
  // too many of one, none of another
  const uneven = () => { const n = k => ENGINE.alive(S).filter(p => p.persona === k).length, none = DATA.order.filter(k => !n(k)), many = DATA.order.filter(k => n(k) > 1); return none.length && many.length ? `Nobody is ${list(none.map(k => P[k].name)).replace(" and ", " or ")}, but there are ${n(many[0])} ${P[many[0]].name}s. Ask one of them to tap "Be someone else".` : ""; };
  const names = ps => list(ps.map(p => p.id === me && mode === "solo" ? "You" : esc(p.name))), verb = (ps, many, one) => ps.length > 1 || (ps[0] && ps[0].id === me && mode === "solo") ? many : one;
  const undecided = () => ENGINE.alive(S).filter(p => !p.bot && p.dry);
  const empty = () => { const L = ENGINE.alive(S), d = L.filter(p => p.dry), m = L.filter(p => p.mustSit), n = a => list(a.map(p => `<b>${who(p)}</b>${K.some(k => p.m[k] === 0) ? `, out of ${list(K.filter(k => p.m[k] === 0).map(k => M[k]))},` : ""}`)); return d.length || m.length ? `<p class="law">${d.length ? `${n(d)} must choose on the phone: stop and recover, or take a loan. ` : ""}${m.length ? `${n(m)} will miss ${S.phase === "news" ? "this" : "the next"} round to recover.` : ""}</p>` : ""; };
  function controls() {
    if (S.phase === "end") { const i = S.slide || 0; return `<nav class="ctrl">${btn("Back", { h: "reveal", i: i - 1 }, "", !i)}<span>${i + 1} of ${SLIDES.length}</span>${btn("Next", { h: "reveal", i: i + 1 }, "main", i >= SLIDES.length - 1)}${i >= SLIDES.length - 1 ? btn(ui.sure === "again" ? "Clear these scores and start again?" : "Play again, same people", { h: "again" }, ui.sure === "again" ? "sure main" : "") + (ui.sure ? btn("Cancel", { a: "unsure" }) : "") : ""}</nav>`; }
    if (S.phase === "vote") return `<nav class="ctrl">${hosting() && S.vote.win === undefined && (mode === "host" || ui.sure === "count") ? `<p class="sayit ${ui.sure ? "warn" : ""}">${ui.sure === "count" ? `${names(unvoted())} ${verb(unvoted(), "haven't", "hasn't")} voted yet.` : "Ask two people who disagree to say why."}</p>` : ""}${S.vote.win === undefined ? btn(ui.sure === "count" ? "Count anyway" : "Count the votes", { h: "count" }, ui.sure === "count" ? "main sure" : "main", !Object.keys(S.vote.by).length) + (ui.sure === "count" ? btn("Cancel", { a: "unsure" }) : "") : btn("Carry on with the day", { h: "close" }, "main")}</nav>`;
    if (mode === "solo" && S.phase === "lobby") return "";   // the phone's own "Start the day" starts it
    const mins = ui.people ? `<div class="people"><h3>People in the game</h3><ul>${ENGINE.alive(S).map(p => `<li>${dot(p.persona)}<span>${who(p)}</span>${btn(ui.out === p.id ? "Tap again to remove" : "Remove", { a: "out", to: p.id })}</li>`).join("") || "<li>Nobody yet</li>"}</ul><p>Anyone who leaves can come back with the code ${code} and tap their name.</p><p>If this laptop stops, open the game on another one, type ${code} and tap "Host from here".</p></div>` : "";
    const more = mode === "host" ? btn(ui.people ? "Close" : "People", { a: "people" }) : "";
    const SAY = { lobby: "Read out: \"You'll each be somebody else today. Your phone has your numbers. Everything else happens in this room.\"", news: "Read it aloud, one person at a time. Then ask: whose help just got more expensive?", act: idle ? `Everyone is finished. The bell rings in ${Math.max(1, RING - idle)} seconds.` : "Nothing to do. It rings by itself when time is up or everyone is finished.", between: "Give this a minute of talk, then carry on." };
    if (S.phase === "act" && ui.sure === "bell") SAY.act = `${list(going().map(p => (p.id === me && mode === "solo" ? "You" : esc(p.name)) + (p.life && !p.life.done ? ` (${p.id === me && mode === "solo" ? "have" : "has"} to answer "${ENGINE.lifeCard(p).n}")` : "")))} ${verb(going(), "are", "is")} still choosing.`;
    if (mode === "solo") { for (const k of ["lobby", "news", "between"]) delete SAY[k]; if (S.phase === "act" && !idle && ui.sure !== "bell") SAY.act = "The bell rings by itself when time is up or everyone is finished."; }
    if (S.phase === "news" && ui.sure === "go") SAY.news = `${names(undecided())} ${verb(undecided(), "haven't", "hasn't")} chosen yet: recover, or take a loan. If you start now, they miss the round.`;
    if (S.phase === "news" && DATA.city[S.city].election) SAY.news = "Read it aloud. The whole room votes next.";
    if (S.phase === "lobby" && uneven()) SAY.lobby = uneven();
    if (ui.sure === "skip") SAY.between = "This drops the 7 pm round and its vote. It can't be undone.";
    const [l, a] = steps[S.phase], sure = ui.sure === a && ["bell", "go"].includes(a) || (S.phase === "lobby" && ui.sure === "next"); const n = ENGINE.alive(S).length;
    return `<nav class="ctrl">${mins}${SAY[S.phase] ? `<p class="sayit ${ui.sure ? "warn" : ""}">${SAY[S.phase]}</p>` : ""}${S.phase === "lobby" && mode === "host" ? `<label>Minutes a round <select id="mins">${[3, 4, 5, 6, 7, 8, 10].map(x => `<option ${x === S.minutes ? "selected" : ""}>${x}</option>`).join("")}</select></label>` : ""}${btn(sure ? (a !== "bell" ? "Start anyway" : "Ring it anyway") : l, { h: a }, sure ? "main sure" : "main", S.phase === "lobby" && n < 2)}${ui.sure ? btn("Cancel", { a: "unsure" }) : more}${S.phase === "between" && S.round === R.rounds - 2 ? btn(ui.sure === "skip" ? "Yes, skip a round" : "Running late?", { h: "next", skip: 1 }, ui.sure === "skip" ? "sure" : "quiet") : ""}</nav>`;
  }
  function big() {
    if (!S || !S.made) return `<main class="plain"><h1>Opening the game</h1></main>`;
    if (mode === "host" && S.host !== hostId) return `<main class="plain"><h1>Hosting has moved</h1><p>Game ${code} is now being run from another screen. You can close this one.</p>${btn("Host from here again", { a: "boss" })}</main>`;
    const L = ENGINE.alive(S), tot = L.reduce((n, p) => n + Object.keys(p.done).length, 0); let b = "";
    if (S.phase === "lobby") { const url = location.href.split("#")[0] + "#" + code; b = `<div class="lobby">${mode !== "solo" ? `<div class="qr">${qr(url)}<p>Scan to join, or go to<br><b>${esc(url.replace(/^https?:\/\//, "").split("#")[0])}</b><br>and type</p><strong class="code">${code}</strong></div>` : ""}<div class="roster"><h2>${L.length} ${L.length === 1 ? "person" : "people"} in the city</h2>${DATA.order.map(k => `<div style="--p:${P[k].colour}"><h3>${P[k].name}</h3><p>${L.filter(p => p.persona === k).map(p => `<span>${esc(p.name)}${mode === "host" ? btn("Remove", { h: "remove", who: p.id }, "x") : ""}</span>`).join("") || "Nobody yet"}</p></div>`).join("")}<p class="note">Works best with 4 or 8 players, so everyone's help is equally easy to find.</p></div></div>`; }
    if (S.phase === "news") b = skipped() + empty() + cityCard(true);
    if (S.phase === "between") b = empty() + meanwhile();
    if (S.phase === "act") b = board(L);
    if (S.phase === "vote") b = voteCards(true);
    if (S.phase === "end") b = SLIDES[Math.min(S.slide || 0, SLIDES.length - 1)]();
    return `<div class="bigscreen"><header class="strip"><h1>A Day in Bengaluru</h1><span>${mode !== "solo" && S.phase !== "lobby" && S.phase !== "end" ? `<b class="joincode">Join with ${code}</b> ` : ""}${S.phase === "end" ? "The day is over" : S.round ? `Round ${S.round} of ${R.rounds}: ${when()}` : "Before 6 am"}</span></header><main>${b}</main></div>`;
  }
  // the live board: everything the room can see while a round is on. No scores or meter numbers until the end.
  function feedLine(f) {
    const p = S.players[f.p], q = S.players[f.q], n = x => `<b>${esc(x.name)}</b>`;
    if (f.k === "task") return `${TALES.solo[f.sq][p.persona][3]} <small>(${esc(p.name)})</small>`;
    if (f.k === "again") return `${P[p.persona].name} ${f.sq === "shift" ? "worked yet another shift." : "stopped to rest again."} <small>(${esc(p.name)})</small>`;
    if (f.k === "deal") return `${n(p)} got help from ${n(q)}: ${SQ[f.sq].name.toLowerCase()}, ${f.price ? `for ${f.price} Money` : "for nothing"}.`;
    if (f.k === "swap") return `${n(p)} and ${n(q)} swapped tips.`;
    if (f.k === "life") return `${n(q)} helped ${n(p)} out of a bad moment${f.price ? ` for ${f.price} Money` : ""}.`;
    if (f.k === "laptop") return `${n(q)} lent ${n(p)} a laptop.`;
    if (f.k === "gift") return `${n(p)} gave ${n(q)} 1 ${M[f.m]}.`;
    if (f.k === "cancel") return p === q ? `${n(p)} called on the worker network.` : `${n(p)} got ${n(q)} out of trouble.`;
    if (f.k === "more") return `${n(q)} would help ${n(p)} for <b>${f.price} Money</b>. <small>(${SQ[f.sq].name.toLowerCase()})</small>`;
    if (f.k === "cant") return "Somebody asked for help, but the other person had nothing left to give.";
    if (f.k === "tip") return `${n(p)} showed ${n(q)} a way round the trouble.`;
    if (f.k === "loan") return `${n(p)} took a loan on the app.`;
    return "Somebody asked for help and was told no.";
  }
  function board(L) {
    const face = p => p.persona, want = {}; for (const p of L) if (!p.sit && !p.enough && p.acts < R.actionsPerRound) for (const q of openTasks(p)) if (SQ[q].with && SQ[q].with !== p.persona) (want[SQ[q].with] = want[SQ[q].with] || new Set()).add(p.name);
    const state = p => { const w = ENGINE.busy(S, p), z = K.filter(k => p.m[k] === 0); return p.sit ? "Missing this round" : p.life && !p.life.done ? `Dealing with "${ENGINE.lifeCard(p).n}"` : w ? `Waiting for ${esc(S.players[w.to].name)}` : p.enough || p.acts >= R.actionsPerRound ? "Finished" : !canAct(p) ? "Nothing left to do" : z.length ? `Out of ${list(z.map(k => M[k]))}` : "Choosing"; };
    const c = DATA.city[S.city], feed = S.feed.filter(f => f.r === S.round).slice(-8).reverse(), small = L.length > 12;
    const now = `<section class="now"><div class="clock">${clock()}</div><p class="today"><b>${c.n}.</b> ${c.x}</p>${S.laws.map(l => `<p class="law">${l.says}</p>`).join("")}${R.rushRounds.includes(S.round) ? `<p class="law">Rush hour: getting to work costs 1 more Time.</p>` : ""}</section>`,
      people = `<section class="who"><h2>Who's doing what</h2><ul class="${small ? "small" : ""}">${L.map(p => `<li style="--p:${P[p.persona].colour}" class="${p.sit ? "away" : ""}">${small ? "" : STORYUI.face(face(p), 48)}<span><b>${esc(p.name)}</b><small>${P[p.persona].name}: ${state(p).replace(/^[A-Z]/, x => x.toLowerCase())}</small></span><span class="st"><i class="acts">${[0, 1, 2].slice(0, R.actionsPerRound).map(i => `<u class="${i < p.acts ? "f" : ""}"></u>`).join("")}</i></span></li>`).join("")}</ul></section>`,
      news = `<section class="feed"><h2>Just happened</h2><ul>${feed.map(f => `<li class="${f.k}">${feedLine(f)}</li>`).join("") || "<li>Nothing yet. Somebody has to go first.</li>"}</ul></section>`,
      wanted = `<section class="want"><h2>People are looking for</h2>${DATA.order.filter(k => want[k]).map(k => { const here = L.filter(p => p.persona === k), n = [...want[k]]; return `<p style="--p:${P[k].colour}"><b>${here.length ? list(here.map(p => esc(p.name))) : "A " + P[k].name}</b> <span>${P[k].helps.verb.toLowerCase()}, wanted by ${n.length > 4 ? n.length + " people" : list(n.map(esc))}</span></p>`; }).join("") || "<p>Nobody right now.</p>"}</section>`;
    return `<div class="board"><div>${now}${wanted}</div><div class="two-up">${people}${news}</div></div>`;
  }
  const bar = f => `<div class="bar"><i style="width:${Math.round(f * 100)}%"></i></div>`;
  const qr = t => { const q = qrcode(0, "M"); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); };
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, f1 = n => (Math.round(n * 10) / 10).toString(), by = k => ENGINE.alive(S).filter(p => p.persona === k), here = () => DATA.order.filter(k => by(k).length);
  const SLIDES = [
    () => { const r = ENGINE.alive(S).map(p => ({ p, ...ENGINE.score(p) })).sort((a, b) => b.diff - a.diff || b.together - a.together), w = r.filter(x => x.diff === r[0].diff && x.together === r[0].together), sg = d => d > 0 ? `${d} above typical` : d < 0 ? `${-d} below typical` : "a typical day"; return `<section class="slide"><p>${r[0].diff < 0 ? "A hard day for everyone. This was the closest to a typical day for their persona" : "Best day in the city, against a typical day for the same persona"}</p><h2 class="win">${list(w.map(x => esc(x.p.name)))}</h2><p class="lead">${list([...new Set(w.map(x => P[x.p.persona].name))])}, ${sg(r[0].diff)}</p><h3>${r.length > 8 ? "Best of each persona" : "Everyone"}</h3><ul class="rows">${here().flatMap(k => { const a = r.filter(y => y.p.persona === k); return r.length > 8 ? a.slice(0, 1) : a; }).map(x => { const k = x.p.persona; return `<li>${dot(k)}<span class="who">${P[k].name}</span><span><b>${esc(x.p.name)}</b> scored ${x.total}, ${sg(x.diff)}</span></li>`; }).join("")}</ul></section>`; },
    () => { const q = ["water", "papers", "doctor", "safe"]; return `<section class="slide"><h2>The same four tasks</h2><div class="compare">${q.map(x => `<div><h3>${SQ[x].name}</h3><ul class="rows">${DATA.order.map(k => { const c = DATA.costs[k][x]; return `<li>${dot(k)}<span class="who">${P[k].name}</span><span><b>${payWords(c.pay)}</b>${c.note ? ` <small>${c.note}</small>` : ""}</span></li>`; }).join("")}</ul></div>`).join("")}</div><p class="ask">Which task was free for someone else but cost you dearly?</p></section>`; },
    () => `<section class="slide"><h2>What ran out first</h2><p class="note">Counted when each bell rang.</p><ul class="rows">${here().map(k => { const a = by(k), n = {}; a.forEach(p => { const x = p.firstDry ? M[p.firstDry.k] : "Nothing"; n[x] = (n[x] || 0) + 1; }); const sat = a.reduce((x, p) => x + (p.sat || 0), 0), ln = a.filter(p => p.loan).length; return `<li>${dot(k)}<span class="who">${P[k].name}</span><span><b>${Object.entries(n).sort((x, y) => y[1] - x[1]).map(([x, c]) => a.length > 1 ? `${x} (${c})` : x).join(", ")}</b><small>${ln ? `${ln} took a loan. ` : ""}${sat ? `${sat} round${sat === 1 ? "" : "s"} sat out.` : ""}</small></span></li>`; }).join("")}</ul><p class="ask">How much was the person, how much the cards, and how much the city?</p></section>`,
    () => { const T = S.trades.filter(t => !t.swap && t.kind !== "laptop"); return `<section class="slide"><h2>What help was worth</h2><ul class="rows">${here().map(k => { const mine = T.filter(t => S.players[t.to].persona === k), y = mine.filter(t => t.status === "yes"), c = x => mine.filter(t => t.status === x).length, gave = by(k).reduce((a, p) => a + p.gave, 0), times = n => `${n} time${n === 1 ? "" : "s"}`; return `<li>${dot(k)}<span class="who">${P[k].name}</span><span><b>${y.length ? `${f1(avg(y.map(t => t.price)))} Money on average` : "Never hired"}</b><small>Helped ${times(gave)}. Asked for more ${times(c("more"))}. Chose to say no ${times(c("no"))}.${c("cant") ? ` Had nothing left to give ${times(c("cant"))}.` : ""}</small></span></li>`; }).join("")}</ul><p class="ask">Why those prices? Who was hardest to find, and who could afford to say no?</p></section>`; },
    () => `<section class="slide"><h2>Where each day ended</h2><div class="ends">${here().map(k => { const a = by(k); return `<div style="--p:${P[k].colour}"><h3>${P[k].name}</h3><p><b>${f1(avg(a.map(p => ENGINE.score(p).total)))}</b> points, <b>${f1(avg(a.map(p => Object.keys(p.done).length)))}</b> tasks</p>${K.map(m => { const v = avg(a.map(p => p.m[m])); return `<div class="mb"><span>${M[m]}</span><div class="bar"><i style="width:${v * 10}%"></i></div><b>${f1(v)}</b></div>`; }).join("")}</div>`; }).join("")}</div><p class="ask">We scored each person against their own typical day. Was that fair?</p></section>`,
    () => `<section class="slide"><h2>One rule you would change for Bengaluru</h2><p class="lead">Write it down, and write who should pay for it.</p><ul class="plainlist"><li>Who did today's vote help, and who paid?</li><li>Whose work made your day possible?</li><li>What would you give up so the hardest day got easier?</li></ul><p>A short game simplifies real lives. If you know one of these lives, help us make the cards truer.</p>${btn("Copy results for the team", { a: "copy" })}<p class="note" id="copied"></p></section>`
  ];
  const csv = () => [["player", "persona", "score", "typical", "tasks", "with_others", "lowest", "time", "money", "energy", "safety", "first_out", "loan", "rounds_sat_out", "helped", "refused"].join(","), ...ENGINE.alive(S).map((p, i) => { const s = ENGINE.score(p); return [i + 1, P[p.persona].name, s.total, s.typical, s.tasks, s.together, s.low, ...K.map(k => p.m[k]), p.firstDry ? M[p.firstDry.k] : "", p.loan ? 1 : 0, p.sat || 0, p.gave, p.refused].join(","); }), "", "round,asked_by,asked,for,price,answer", ...S.trades.map(t => [t.round, P[S.players[t.from].persona].name, P[S.players[t.to].persona].name, t.kind === "square" ? t.sq : t.kind, t.price, t.status].join(",")), "", "vote_won,votes", ...S.votes.map(v => `"${DATA.policy[v.win].n}",${Math.max(...v.tally)}`)].join("\n");

  /* home */
  let tale = null;
  const home = () => `<div class="home"><div class="poster">${$("#poster").innerHTML}</div><main><h1>A Day in Bengaluru</h1><p class="lead">Four people wake up in the same city. Live one of their days, and see what the same day does to the others.</p>${NET.ready() ? `<section class="room"><h2>Playing in a room with others</h2><p>Type the code on the big screen. If you're running the game, host it on a laptop or projector.</p><form id="code"><label for="c">Game code</label><div class="two"><input id="c" maxlength="4" autocapitalize="characters" autocomplete="off" required><button class="main">Join</button></div></form><div class="choose">${btn("Host a game", { a: "host" })}${btn("Practise alone, with 3 practice players", { a: "solo", k: "tanya" })}</div></section>` : ""}<section class="alone"><h2>On your own</h2><p>A story for one person, about 10 minutes. Whose day will it be?</p><div class="picks">${DATA.order.map(k => `<button data-a="story" data-k="${k}" style="--p:${P[k].colour}">${STORYUI.face(k, 68)}<span><b>${P[k].name}</b>${P[k].role}</span></button>`).join("")}</div></section></main></div>`;

  // update only what changed, so a tap is never lost when someone else moves
  function morph(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return a.replaceWith(b);
    if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
    if (a.nodeType !== 1) return;
    if (a.nodeName !== "DETAILS") for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
    for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
    if (a.nodeName === "INPUT") return;
    const A = [...a.childNodes], B = [...b.childNodes]; B.forEach((n, i) => A[i] ? morph(A[i], n) : a.append(n)); A.slice(B.length).forEach(n => n.remove());
  }
  function draw() {
    let h = mode === "home" ? home() : mode === "story" ? `<nav class="exit"><span>Story for one person</span>${btn("Leave", { s: "home" })}</nav>` + STORYUI.screen(tale)  : mode === "watch" ? big() : mode === "host" ? big() + (S && S.made && S.host === hostId ? controls() : "") : phone();
    if (mode === "solo" && S) h = `<div class="tabs">${btn("Your phone", { a: "view", v: "phone" }, view === "phone" ? "on" : "")}${btn("The room's big screen", { a: "view", v: "big" }, view === "big" ? "on" : "")}${btn("Leave", { a: "leave" })}</div>` + (view === "phone" ? phone() : big()) + controls();
    h = `<div>${mode !== "home" && S && S.build && S.build !== R.build ? `<p class="banner">This screen has a different version of the game from the host's. ${btn("Refresh", { a: "reload" })} If this stays, start a new game.</p>` : ""}${msg || !online ? `<p class="banner" role="status">${msg || "Reconnecting. Your moves are safe."}</p>` : ""}</div>` + h;
    const t = document.createElement("template"); t.innerHTML = h;
    const A = [...app.childNodes], B = [...t.content.childNodes]; B.forEach((n, i) => A[i] ? morph(A[i], n) : app.append(n)); A.slice(B.length).forEach(n => n.remove());
  }
  const keep = () => { try { tale && tale.beat.k !== "end" ? sessionStorage.setItem("dib-tale", JSON.stringify(tale)) : sessionStorage.removeItem("dib-tale"); } catch {} };
  let down = null; const sig = b => b ? JSON.stringify(b.dataset) : "";
  document.addEventListener("pointerdown", e => { down = sig(e.target.closest("button")); }, true);
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled) return; if (e.detail && down !== null && down !== sig(b)) return; const d = b.dataset; msg = "";
    if (d.h) {
      if (d.h !== "reveal" && Date.now() - changedAt < 500) return;   // a double tap must not skip a step
      const unsure = { bell: () => hosting() && clock() !== "Time's up" && going().length, count: () => hosting() && unvoted().length, again: () => true, next: () => mode === "host" && S.phase === "lobby" && uneven(), go: () => hosting() && undecided().length }[d.h], key = d.skip ? "skip" : d.h;
      if (ui.sure !== key && (d.skip || (unsure && unsure()))) { ui.sure = key; clearTimeout(ui.sureT); ui.sureT = setTimeout(() => { ui.sure = null; draw(); }, 12000); return draw(); }
      clearTimeout(ui.sureT); ui.sure = null; host({ a: d.h, ...(d.h === "again" && { seed: Math.floor(Math.random() * 1e9) }), ...(d.i !== undefined && { i: +d.i }), ...(d.skip && { skip: 1 }), ...(d.who && { who: d.who }) }); if (d.h === "go") ui.tab = null; if (["go", "next", "bell", "reveal", "count", "close", "again"].includes(d.h)) scrollTo(0, 0); return; }
    if (d.s) { if (d.s === "home") { mode = "home"; tale = null; } else if (d.s === "next") { tale.flash = null; STORY.next(tale); } else if (d.s === "back") tale.out = null; else { if (d.s !== "convert") tale.flash = null; STORY.choose(tale, d.s); } keep(); draw(); if (d.s !== "convert") scrollTo(0, 0); return; }
    const p = S && S.players[me];
    switch (d.a) {
      case "story": tale = STORY.start(d.k); mode = "story"; keep(); draw(); return scrollTo(0, 0);
      case "solo": return startSolo(d.k); case "host": return startHost(); case "view": view = d.v; scrollTo(0, 0); return draw();
      case "leave": clearInterval(botTimer); mode = "home"; S = null; ui = {}; scrollTo(0, 0); return draw();
      case "intro": ui.intro = +d.i; return draw(); case "tab": ui.tab = d.t; return draw();
      case "persona": return send({ a: "persona", persona: d.k }); case "shield": return send({ a: "shield", to: d.to });
      case "dry": return send({ a: "dry", k: d.k, loan: !!d.loan }); case "vote": return send({ a: "vote", card: +d.card });
      case "life": return send({ a: "life", o: +d.o }); case "network": return send({ a: "network", to: d.to });
      case "offer": return send({ a: "ask", kind: "square", to: d.to, sq: d.sq, price: +d.price }); case "drop": ui.drop = d.id; return draw();
      case "read": ui.read = true; return draw();
      case "unsure": ui.sure = null; clearTimeout(ui.sureT); return draw();
      case "reload": return location.reload(); case "enough": return send({ a: "enough", on: !!d.on });
      case "afterok": ui.after = null; return draw(); case "giveto": ui.give = { to: d.to }; return draw(); case "give": { const to = ui.give.to; ui.give = null; return send({ a: "give", to, k: d.k }); }
      case "convert": case "undo": ui.after = null; return send({ a: d.a }); case "cancel": return send({ a: "cancel", id: d.id });
      case "tick": if (Date.now() - tickAt < 400) return; tickAt = Date.now(); b.disabled = true; ui.quiet = ENGINE.cost(S, p, d.sq).name; ui.after = p.done[d.sq] ? null : { sq: d.sq }; return send({ a: "tick", sq: d.sq, ...(d.or && { or: 1 }) });
      case "askopen": ui.k = null; ui.ask = { kind: d.kind, sq: d.sq }; return draw(); case "askclose": ui.ask = null; return draw();
      case "to": ui.ask.to = d.to; return draw(); case "meter": ui.k = d.k; return draw();
      case "asksend": { const a = ui.ask; ui.ask = null; return send({ a: "ask", kind: a.kind, to: a.to, ...(a.sq && { sq: a.sq, price: +(d.price || 0), k: d.k || lowest(p) }) }); }
      case "answer": { if (Date.now() - (ui.seenAt || 0) < 600) return; const k = ui.k || lowest(p); ui.k = null; return send({ a: "answer", id: d.id, yes: !!d.yes, k, ...(d.want && { want: +d.want }) }); }
      case "seat": if (ui.seat !== d.to && !d.sure) { ui.seat = d.to; return draw(); } me = d.to; store.set("dib-me-" + code, me); sess.set("dib-me-" + code, me); sess.set("dib-claimed-" + code, "1"); ui = {}; lastLog = 0; claims = (S.players[me].claims || 0) + 1; return send({ a: "claim" });
      case "watch": history.replaceState(null, "", "#" + code + "-watch"); scrollTo(0, 0); return openRoom(code, false, true);
      case "boss": if (mode === "player" && !ui.boss) { ui.boss = true; setTimeout(() => { if (ui.boss) { ui.boss = false; draw(); } }, 5000); return draw(); }
        hostId = hostId || NET.uid(); store.set("dib-host-" + code, hostId); mode = "host"; ui = {}; history.replaceState(null, "", "#" + code + "-host"); scrollTo(0, 0); return host({ a: "takehost" });
      case "leaveroom": if (!ui.leave) { ui.leave = true; setTimeout(() => { if (ui.leave) { ui.leave = false; draw(); } }, 4000); return draw(); } ui = {}; return send({ a: "leave" });
      case "people": ui.people = !ui.people; ui.out = null; return draw();
      case "out": if (ui.out !== d.to) { ui.out = d.to; return draw(); } ui.out = null; return host({ a: "remove", who: d.to });
      case "copy": navigator.clipboard.writeText(csv()).then(() => $("#copied").textContent = "Copied, without names. Paste it into a sheet.", () => $("#copied").textContent = "Couldn't copy from this browser.");
    }
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && ui.sure) { ui.sure = null; draw(); } });
  document.addEventListener("submit", e => { e.preventDefault(); if (e.target.id === "join") { const n = $("#name").value.trim(); if (n) { store.set("dib-name", n); send({ a: "join", name: n }); } } if (e.target.id === "code") openRoom($("#c").value); });
  document.addEventListener("change", e => { if (e.target.id === "mins") host({ a: "minutes", n: +e.target.value }); });
  // keep the host's screen awake, or the bell can't ring
  let awake = null; const stayAwake = async () => { if (mode !== "host" || document.hidden || (awake && !awake.released) || !navigator.wakeLock) return; try { awake = await navigator.wakeLock.request("screen"); } catch {} };
  document.addEventListener("click", stayAwake); document.addEventListener("visibilitychange", stayAwake);
  // a request nobody answers closes itself, so one busy person can't hold up another
  setInterval(() => { if (!room() || !S || S.phase !== "act" || !S.players[me]) return; const x = ENGINE.busy(S, S.players[me]); if (!x) { ui.mine = null; return; } if (!ui.mine || ui.mine.id !== x.id) ui.mine = { id: x.id, at: Date.now() }; else if (Date.now() - ui.mine.at > R.askSeconds * 1000) { ui.mine = null; send({ a: "cancel", id: x.id, late: 1 }); } }, 1000);
  setInterval(() => { // the facilitator's screen rings the bell by itself
    if (!hosting() || !S || S.host !== hostId || S.phase !== "act") { idle = 0; return; }
    const now = Date.now(), waitingOn = Object.values(S.asks).filter(x => x.status === "open"); waitingOn.forEach(x => { seenAsk[x.id] = seenAsk[x.id] || now; if (now - seenAsk[x.id] > (R.askSeconds + 10) * 1000) { seenAsk[x.id] = now; host({ a: "expire", id: x.id }); } });
    const open = waitingOn.length > 0, L = ENGINE.alive(S), quiet = !open && !L.some(canAct) && !L.some(p => p.life && !p.life.done);
    const was = idle; idle = quiet ? idle + 1 : 0; if (idle !== was) draw(); if (idle >= RING || (clock() === "Time's up" && ++late > 10)) { idle = 0; late = 0; host({ a: "bell" }); }
  }, 1000);
  let late = 0; const seenAsk = {};
  setInterval(() => document.querySelectorAll(".clock").forEach(c => { const t = clock(); if (c.textContent !== t) c.textContent = t; }), 500);
  const route = () => { const m = location.hash.match(/^#([A-Za-z]{4})(-host|-watch)?$/); if (m && NET.ready() && !(m[1].toUpperCase() === code && mode !== "home")) openRoom(m[1], m[2] === "-host", m[2] === "-watch"); else if (mode === "home") draw(); };
  addEventListener("hashchange", route);
  if (!location.hash) try { const t = JSON.parse(sessionStorage.getItem("dib-tale")); if (t && t.beat) { tale = t; mode = "story"; } } catch {}
  if (mode === "story") draw(); else route();
})();
