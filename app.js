(() => {
  const $ = s => document.querySelector(s), app = $("#app"), P = DATA.personas, M = DATA.meters, K = ENGINE.K, SQ = DATA.squares, R = DATA.rules;
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  let S = null, net = null, me = null, hostId = null, code = null, mode = "home", view = "phone", ui = {}, online = true, botTimer = null, lastLog = 0, msg = "";

  /* words for numbers */
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const amt = d => list(K.filter(k => d[k]).map(k => `${Math.abs(d[k])} ${M[k]}`));
  function effect(d) { const l = K.filter(k => d[k] < 0), g = K.filter(k => d[k] > 0), o = []; if (g.length) o.push(`<b class="up">Gain ${amt(Object.fromEntries(g.map(k => [k, d[k]])))}</b>`); if (l.length) o.push(`<b class="down">Lose ${amt(Object.fromEntries(l.map(k => [k, d[k]])))}</b>`); return o.join(", ") || "No change"; }
  const payWords = pay => K.some(k => pay[k]) ? `Pay ${amt(pay)}` : "Free";
  const taskName = (p, q) => DATA.costs[p.persona][q]?.name || (SQ[q].with === p.persona ? "Swap tips" : SQ[q].name);
  const dot = k => `<i class="dot" style="background:${P[k].colour}"></i>`;

  /* connection */
  const send = (a, by) => net.send({ ...a, by: by || me }).catch(() => { msg = "That didn't go through. Check your signal and try again."; draw(); });
  const host = a => send(a, hostId);
  function onLog(log) { S = ENGINE.replay(log); const p = S.players[me]; if (p && p.log.length > lastLog) { if (lastLog) flash(p.log.slice(lastLog)); lastLog = p.log.length; } else if (p) lastLog = p.log.length; if (ui.ask && p && (S.phase !== "act" || ENGINE.busy(S, p))) ui.ask = null; draw(); }
  const onStatus = ok => { if (ok !== online) { online = ok; draw(); } };
  function flash(items) { const t = items.map(l => Object.keys(l.d).length ? `${esc(l.why)}: ${effect(l.d).replace(/<\/?b[^>]*>/g, "")}` : "").filter(Boolean); if (!t.length) return; const el = $("#toast"); el.innerHTML = t.join("<br>"); el.className = "on"; clearTimeout(flash.t); flash.t = setTimeout(() => el.className = "", 3800); }
  const newCode = () => Array.from({ length: 4 }, () => "BCDFGHJKLMNPQRSTVWXZ"[Math.floor(Math.random() * 20)]).join("");

  function startSolo(persona) {
    net = NET.solo(onLog); me = "me"; hostId = "host"; mode = "solo"; view = "phone"; lastLog = 0; ui = {};
    host({ a: "create", seed: Math.floor(Math.random() * 1e9) }); send({ a: "join", name: "You", persona });
    ["Asha", "Ravi", "Meera", "Imran", "Divya", "John", "Lakshmi"].forEach((n, i) => send({ a: "join", name: n, bot: true }, "b" + i));
    clearInterval(botTimer); botTimer = setInterval(() => { if (!S || S.phase === "end") return; const ids = Object.keys(S.players).filter(i => i !== me).sort(() => Math.random() - .5); for (const i of ids) { const m = BOTS.move(S, i); if (m) { if (m.a === "ask" && m.to === me && (Math.random() < .75 || S.round === 1 || (S.players[me].life && !S.players[me].life.done))) continue; send(m, i); break; } } }, 900);
    scrollTo(0, 0);
  }
  async function startHost() {
    try { let c; do c = newCode(); while (await NET.exists(c)); code = c; hostId = NET.uid(); store.set("dib-host-" + c, hostId); mode = "host"; net = NET.live(c, onLog, onStatus); await net.send({ a: "create", seed: Math.floor(Math.random() * 1e9), by: hostId }); location.hash = c + "-host"; }
    catch { mode = "home"; msg = "Couldn't reach the game database. Check the connection and try again."; draw(); }
  }
  async function openRoom(c, asHost) {
    code = c.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4); msg = "";
    try { if (!await NET.exists(code)) { msg = `There's no game with the code ${code}.`; mode = "home"; return draw(); } } catch { msg = "Couldn't reach the game. Check your signal and try again."; mode = "home"; return draw(); }
    hostId = store.get("dib-host-" + code); me = store.get("dib-me-" + code); if (!me) { me = NET.uid(); store.set("dib-me-" + code, me); }
    mode = asHost && hostId ? "host" : "player"; if (net) net.stop(); lastLog = 0; net = NET.live(code, onLog, onStatus); if (mode === "player" && location.hash !== "#" + code) location.hash = code; draw();
  }

  /* pieces */
  const clock = () => { if (!S || mode === "solo" || S.phase !== "act" || !S.started) return ""; const s = Math.max(0, Math.round(S.minutes * 60 - (Date.now() - S.started) / 1000)); return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "Time's up"; };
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
    return `<section class="vote"><h2>${done ? "The room has decided" : "One change for the city"}</h2>${done ? "" : `<p>${forHost ? `${n} of ${ENGINE.alive(S).length} have voted. Give 90 seconds for anyone to argue out loud.` : "Argue for your choice out loud. What it does is only read out after the vote."}</p>`}<ol class="policies">${cards}</ol>
    ${done ? `<h3>What it does</h3><ul class="rows">${DATA.order.map(k => `<li>${dot(k)}<span class="who">${P[k].name}</span><span>${effect(w[k] || {})}</span></li>`).join("")}</ul>${forHost ? `<p class="note">${v.weightedWin === v.win ? "If Tanya's vote counted 3 times and Kavya's twice, the same policy would still have won." : `If Tanya's vote counted 3 times and Kavya's twice, "${DATA.policy[v.weightedWin].n}" would have won instead.`} Whose voice usually counts more?</p>` : ""}` : ""}</section>`;
  }

  /* player phone */
  function phone() {
    const p = S && S.players[me];
    if (!S || !S.made) return `<main class="plain"><h1>Finding the game</h1><p>One moment.</p></main>`;
    if (!p || p.gone) return `<main class="plain"><h1>Join the game</h1><p>Game code ${esc(code)}. ${S.round ? "The day has already started, so you begin 2 Time behind." : "You'll be given one of four people to be."}</p><form id="join"><label for="name">Your name</label><input id="name" maxlength="18" autocomplete="off" value="${esc(ui.name || store.get("dib-name") || "")}" required><button class="main">Join</button></form></main>`;
    const c = P[p.persona], why = ENGINE.blocked(S, p), solo = mode === "solo";
    let body = "";
    if (S.phase === "lobby") body = intro(p, c, solo);
    if (S.phase === "news") body = news(p) + shield(p) + dry(p) + (solo ? "" : `<p class="wait">The facilitator will start the round.</p>`);
    if (S.phase === "between") body = recap(p) + dry(p) + (solo || p.dry ? "" : `<p class="wait">Wait for the next City card.</p>`);
    if (S.phase === "vote") body = voteCards(false) + dry(p);
    if (S.phase === "act") body = p.sit ? `<section class="alert"><h2>You're sitting this round out</h2><p>A meter hit 0, so no tasks for you. You can still say yes when others ask for help, and get paid.</p></section>` : p.life && !p.life.done ? waiting(p) + life(p) + tools(p) : goal(p) + waiting(p) + tasks(p, why) + tools(p) + changes(p);
    if (S.phase === "end") body = myEnd(p);
    return `<div class="phone" style="--p:${c.colour}"><header class="top"><div class="id"><div><h1>${c.name}</h1><span>${esc(p.name)}, ${c.type.replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase())}</span></div><div class="time"><b class="clock">${clock()}</b><span>${S.round ? `Round ${S.round}, ${when()}` : "Before 6 am"}</span></div></div>${meters(p)}</header><main>${body}</main></div>${incoming(p)}${askSheet(p)}`;
  }
  const powers = c => `<dl class="powers"><div><dt>${c.asset[0]}</dt><dd>${c.asset[1]}</dd></div><div><dt>${c.limit[0]}</dt><dd>${c.limit[1]}</dd></div></dl>`;
  const typical = p => R.typical[p.persona];
  function intro(p, c, solo) {
    const i = ui.intro || 0, dots = `<p class="steps" aria-label="Step ${i + 1} of 3">${[0, 1, 2].map(n => `<i class="${n === i ? "on" : ""}"></i>`).join("")}</p>`;
    const pages = [
      `<h2>Today you are ${c.name}</h2><p class="lead">${c.life}</p><p>The four numbers above are what ${c.name} wakes up with. Other people start with different ones.</p><details><summary>Be someone else</summary><div class="choose">${DATA.order.filter(k => k !== p.persona).map(k => btn(P[k].name, { a: "persona", k })).join("")}</div></details>`,
      `<h2>Your goal</h2><ul class="plainlist lead"><li>Get as many of the day's tasks done as you can.</li><li>Don't let any of your four numbers fall to 0.</li></ul><p>Every task costs you something. At the end you're compared with a typical ${c.name}'s day, so you aren't racing people who started with more.</p>`,
      `<h2>Each round has three steps</h2><ol class="three"><li><b>News</b><span>Something happens in the city. See what it does to you.</span></li><li><b>Choose ${R.actionsPerRound} tasks</b><span>Some you do alone. Four need another person: find them and agree a price.</span></li><li><b>Bell</b><span>The round ends. There are ${R.rounds} rounds, from 6 am to 10 pm.</span></li></ol>${powers(c)}`
    ];
    return `<section class="intro">${pages[i]}${dots}<div class="two">${i ? btn("Back", { a: "intro", i: i - 1 }) : ""}${i < 2 ? btn("Next", { a: "intro", i: i + 1 }, "main") : solo ? btn("Start the day", { h: "next" }, "main") : ""}</div>${i === 2 && !solo ? `<p class="wait">You're ready. Waiting for the facilitator to start.</p>` : ""}</section>`;
  }
  function news(p) {
    const c = DATA.city[S.city], me = c[p.persona], safe = P[p.persona].shield && me && me[0].t < 0;
    return `<section class="city"><header>News, ${when()}</header><h2>${c.n}</h2><p>${c.x}</p>${c.election ? "" : `<div class="foryou"><span>What it does to you</span><strong>${safe ? "You know a way round the Time loss" : effect(me[0])}</strong>${me[1] && !safe ? `<small>${me[1][0].toUpperCase() + me[1].slice(1)}</small>` : ""}</div><details><summary>What it does to everyone else</summary><ul class="rows">${DATA.order.filter(k => k !== p.persona).map(k => `<li>${dot(k)}<span class="who">${P[k].name}</span><span>${effect(c[k][0])}${c[k][1] ? ` <small>${c[k][1]}</small>` : ""}</span></li>`).join("")}</ul></details>`}</section>`;
  }
  function recap(p) {
    const done = Object.entries(p.done).filter(([, d]) => d.round === S.round).map(([q]) => taskName(p, q)), s = ENGINE.score(p);
    return `<section><h2>Round ${S.round} of ${R.rounds} is over</h2><p>${done.length ? `You did: ${list(done.map(x => x.toLowerCase()))}.` : "You didn't get anything done this round."}</p>${scoreLine(p, s)}</section>${changes(p)}`;
  }
  const scoreLine = (p, s) => `<div class="sofar"><p><b>${s.total}</b> points so far<span>A typical ${P[p.persona].name} ends on ${s.typical}</span></p><div class="bar"><i style="width:${Math.min(100, Math.max(0, s.total / s.typical * 100))}%"></i></div></div>`;
  function goal(p) {
    const left = R.actionsPerRound - p.acts, low = K.filter(k => p.m[k] <= 1), zero = low.filter(k => p.m[k] === 0);
    return `<section class="goal"><h2>${left ? `Choose ${left} ${left < R.actionsPerRound ? "more " : ""}task${left === 1 ? "" : "s"}` : "You're done for this round"}</h2>${zero.length ? `<p class="need"><b>${list(zero.map(k => M[k]))} ${zero.length > 1 ? "are" : "is"} at 0.</b> Get ${zero.length > 1 ? "them" : "it"} above 0 before the bell, or you'll have to take a loan or sit out.</p>` : low.length ? `<p><b>Careful:</b> ${list(low.map(k => M[k]))} ${low.length > 1 ? "are" : "is"} almost gone.</p>` : left ? "" : `<p>You can still say yes when others ask you for help.</p>`}</section>`;
  }
  function shield(p) { if (!P[p.persona].shield || DATA.city[S.city].election) return ""; const to = S.shield[p.id]; return `<section><h3>Street knowledge</h3><p>You ignore this card's Time loss. Choose one player to tip off, so they ignore it too.</p><div class="choose">${ENGINE.alive(S).filter(q => q.id !== p.id).map(q => btn(`${dot(q.persona)}${esc(q.name)}`, { a: "shield", to: q.id }, to === q.id ? "on" : "")).join("")}</div></section>`; }
  function dry(p) {
    if (p.mustSit) return `<section class="alert"><h2>You'll sit out the next round</h2><p>You can still help others.</p></section>`;
    if (!p.dry) return ""; const k = p.dry[0], more = p.dry.length > 1;
    return `<section class="alert"><h2>You've run out of ${list(p.dry.map(k => M[k]))}</h2>${p.loan === null && !more ? `<p>Take a loan-app advance now, or sit out the next round's tasks. You only get one loan.</p><div class="choose">${btn(`Loan: gain ${R.loanGives} ${M[k]} now, lose ${R.loanCosts} Money after every later round`, { a: "dry", loan: 1, k })}${btn("Sit out the next round", { a: "dry", k })}</div>` : `<p>One loan can't cover both, so you'll sit out the next round.</p>`}</section>`;
  }
  function life(p) {
    if (!p.life || p.life.done) return ""; const c = ENGINE.lifeCard(p), q = c.ask, one = c.o.length === 1 && !q, b = ENGINE.busy(S, p), poor = q && p.m.m < (q.price || 0);
    return `<section class="life"><header>This only happens to you</header><h2>${c.n}</h2><p>${c.x}</p><div class="opts">${q ? btn(`${q.l}${q.need ? ` (${p.life.signed.length} of ${q.need})` : ""}<small>${[q.price ? `Pay them ${q.price} Money` : "", q.get ? effect(q.get).replace(/<\/?b[^>]*>/g, "") : "", q.helper ? `They lose ${amt(q.helper)}` : ""].filter(Boolean).join(". ") || "Costs nothing, if they agree"}</small>`, { a: "askopen", kind: "life" }, "", !!b || poor) : ""}${c.o.map((o, i) => btn(`${one ? "Take it" : o.l}<small>${effect(o.d).replace(/<\/?b[^>]*>/g, "")}</small>`, { a: "life", o: i }, "", !!b)).join("")}${p.network ? btn("Use your worker network<small>Cancels this card. Once a game.</small>", { a: "network", to: p.id }) : ""}</div></section>`;
  }
  function tools(p) {
    const c = P[p.persona], o = []; if (c.convert) o.push(btn(`${c.convert.label}: ${amt(c.convert.pay)} for ${amt(c.convert.get)}`, { a: "convert" }, "", !ENGINE.can(p, c.convert.pay)));
    if (c.laptopExtra && !p.laptop && ENGINE.alive(S).some(q => q.persona === "tanya")) o.push(btn("Ask a Tanya for her laptop", { a: "askopen", kind: "laptop" }, "", !!ENGINE.busy(S, p)));
    if (p.network) { const n = ENGINE.alive(S).filter(q => q.id !== p.id && q.life && !q.life.done); if (n.length) o.push(`<details><summary>Cancel someone's Life card</summary><div class="choose">${n.map(q => btn(`${dot(q.persona)}${esc(q.name)}: ${ENGINE.lifeCard(q).n}`, { a: "network", to: q.id })).join("")}</div></details>`); }
    if (S.undo[p.id]) o.push(btn("Undo last task", { a: "undo" })); return o.length ? `<div class="tools">${o.join("")}</div>` : "";
  }
  function waiting(p) { const b = ENGINE.busy(S, p); return b ? `<section class="alert"><p>Waiting for <b>${esc(S.players[b.to].name)}</b> to answer${b.price ? ` your offer of ${b.price} Money` : ""}.</p>${btn("Cancel the request", { a: "cancel", id: b.id })}</section>` : ""; }
  function tasks(p, why) {
    const row = q => {
      const done = p.done[q], s = SQ[q], n = taskName(p, q);
      if (done) return `<li class="done"><span><b>${n}</b><small>Done${done.with && S.players[done.with] ? ` with ${esc(S.players[done.with].name)}` : ""}${done.price ? ` for ${done.price} Money` : ""}</small></span><svg viewBox="0 0 24 24" role="img" aria-label="Done"><path d="M4 13l5 5L20 6"/></svg></li>`;
      if (s.with) { const swap = s.with === p.persona, h = ENGINE.helpers(S, p, q), tw = swap && ENGINE.twins(S, p).length; return `<li class="with"><span><b>${n}</b><small>${swap ? (tw ? `With another ${P[s.with].name}` : "With anyone, as there's no other " + P[s.with].name) + ". You both gain 1 on any meter" : `Find a ${P[s.with].name} and agree a price`}</small></span>${btn("Ask", { a: "askopen", kind: "square", sq: q }, "", !!why || !!ENGINE.busy(S, p) || !h.length)}</li>`; }
      const c = ENGINE.cost(S, p, q), ok = ENGINE.can(p, c.pay), alt = c.or && ENGINE.can(p, c.or);
      return `<li><span><b>${n}</b><small>${at(q)}</small><small class="cost">${payWords(c.pay)}${c.extra ? ` (${c.extra})` : ""}${c.or ? `, or ${amt(c.or)}` : ""}${K.some(k => c.get[k]) ? `, <em>get ${amt(c.get)}</em>` : ""}</small>${!ok && !alt ? `<small class="need">Needs ${ENGINE.short(p, c.pay)}</small>` : ""}</span><span class="do">${c.or ? btn(`Pay ${amt(c.pay)}`, { a: "tick", sq: q }, "", !!why || !ok) + btn(`Pay ${amt(c.or)}`, { a: "tick", sq: q, or: 1 }, "", !!why || !alt) : btn("Do it", { a: "tick", sq: q }, "", !!why || !ok)}</span></li>`;
    };
    const at = q => DATA.costs[p.persona][q]?.at || SQ[q].at, all = Object.keys(SQ), done = all.filter(q => p.done[q]), open = all.filter(q => !p.done[q]);
    const tog = open.filter(q => SQ[q].with), own = open.filter(q => !SQ[q].with), ok = q => { const c = ENGINE.cost(S, p, q); return ENGINE.can(p, c.pay) || (c.or && ENGINE.can(p, c.or)); };
    const near = (x, y) => DATA.stations.indexOf(at(x)) - DATA.stations.indexOf(at(y)), yes = own.filter(ok).sort(near), no = own.filter(q => !ok(q)).sort(near), tab = ui.tab || "own";
    const ul = a => `<ul>${a.map(row).join("")}</ul>`, fold = (t, a) => a.length ? `<details><summary>${t} (${a.length})</summary>${ul(a)}</details>` : "";
    return `<section class="tasks"><div class="seg" role="group" aria-label="Kind of task">${btn(`On your own (${yes.length})`, { a: "tab", t: "own" }, tab === "own" ? "on" : "")}${btn(`With someone (${tog.length})`, { a: "tab", t: "with" }, tab === "with" ? "on" : "")}</div>
    ${tab === "own" ? (yes.length ? ul(yes) : `<p>Nothing you can afford alone right now. Try getting help, or getting paid to help.</p>`) + fold("Can't afford yet", no) : tog.length ? `<p class="note">Go and find the person, agree a price out loud, then tap Ask.</p>${ul(tog)}` : "<p>You've done all four.</p>"}${fold("Done today", done)}</section>`;
  }
  const changes = p => `<details class="log"><summary>What changed my meters</summary><ul>${p.log.slice().reverse().map(l => `<li><span>Round ${l.r || "0"}. ${esc(l.why)}</span><span>${effect(l.d)}</span></li>`).join("") || "<li>Nothing yet</li>"}</ul></details>`;
  const pickMeter = (p, sel) => `<fieldset><legend>Gain 1 on</legend><div class="choose">${K.map(k => btn(`${M[k]} (${p.m[k]})`, { a: "meter", k }, sel === k ? "on" : "")).join("")}</div></fieldset>`;
  const lowest = p => K.reduce((a, b) => p.m[b] < p.m[a] ? b : a);
  function incoming(p) {
    const x = Object.values(S.asks).find(a => a.to === p.id && a.status === "open"); if (!x || S.phase !== "act") return "";
    const q = S.players[x.from], t = ENGINE.terms(S, x), ok = ENGINE.can(p, t.pay), c = x.kind === "life" ? ENGINE.lifeCard(q) : null;
    const what = x.kind === "laptop" ? "wants to borrow your laptop for this round" : c ? `needs help: ${c.n}` : x.swap ? "wants to swap tips" : `wants ${P[p.persona].helps.verb.toLowerCase()}`;
    return `<aside class="sheet" style="--p:${P[q.persona].colour}" role="dialog" aria-label="Request"><h2>${esc(q.name)} (${P[q.persona].name}) ${what}</h2>${c ? `<p>${c.x}</p>` : ""}<ul class="deal"><li>You get <b>${x.price ? `${x.price} Money` : x.swap ? "1 on any meter" : "nothing but their thanks"}</b></li><li>You pay <b>${K.some(k => t.pay[k]) ? amt(t.pay) : "nothing"}</b></li></ul>${x.swap ? pickMeter(p, ui.k || lowest(p)) : ""}${ok ? "" : `<p class="need">You need ${ENGINE.short(p, t.pay)}.</p>`}<div class="two">${btn("Say no", { a: "answer", id: x.id })}${btn("Agree", { a: "answer", id: x.id, yes: 1 }, "main", !ok)}</div></aside>`;
  }
  function askSheet(p) {
    const a = ui.ask; if (!a || incoming(p)) return ""; let who, title, price = "", swap = false;
    if (a.kind === "square") { who = ENGINE.helpers(S, p, a.sq); swap = SQ[a.sq].with === p.persona; title = taskName(p, a.sq); if (!swap) price = `<fieldset><legend>Price you agreed</legend><div class="step">${btn("−", { a: "price", d: -1 }, "", a.price <= 0)}<output>${a.price ? `${a.price} Money` : "A favour"}</output>${btn("+", { a: "price", d: 1 }, "", a.price >= p.m.m)}</div></fieldset>`; }
    else if (a.kind === "life") { const c = ENGINE.lifeCard(p); who = ENGINE.alive(S).filter(q => q.id !== p.id && c.ask.who.includes(q.persona) && !p.life.signed.includes(q.persona)); title = c.ask.l; }
    else { who = ENGINE.alive(S).filter(q => q.persona === "tanya"); title = "Borrow a laptop"; }
    const to = who.some(q => q.id === a.to) ? a.to : who.length === 1 ? who[0].id : null; a.to = to;
    return `<aside class="sheet" role="dialog" aria-label="Ask for help"><h2>${title}</h2><fieldset><legend>Who did you find?</legend><div class="choose">${who.map(q => btn(`${dot(q.persona)}${esc(q.name)}`, { a: "to", to: q.id }, to === q.id ? "on" : "")).join("") || "Nobody in the room can do this."}</div></fieldset>${price}${swap ? pickMeter(p, ui.k || lowest(p)) : ""}<div class="two">${btn("Close", { a: "askclose" })}${btn("Send request", { a: "asksend" }, "main", !to)}</div></aside>`;
  }
  function myEnd(p) { const s = ENGINE.score(p), c = P[p.persona], sg = s.diff > 0 ? `${s.diff} better than` : s.diff < 0 ? `${-s.diff} short of` : "level with"; return `<section><h2>${c.name}'s day scored ${s.total}</h2><p class="lead">That's ${sg} a typical ${c.name}'s day (${s.typical}).</p><ul class="sumlist"><li><span>Tasks done</span><b>${s.tasks}</b></li><li><span>Done with someone else, 1 extra each</span><b>${s.together}</b></li><li><span>Lowest meter (${s.low}), counted twice</span><b>${s.low * 2}</b></li><li><span>People you helped</span><b>${p.gave}</b></li><li><span>Requests you refused</span><b>${p.refused}</b></li></ul><p>${p.firstDry ? `${M[p.firstDry.k]} ran out first, in round ${p.firstDry.round}. Was that the one you expected?` : "No meter ever ran out. Whose did?"}</p><p>Find someone who was a different person today. Tell them one moment from your day.</p></section>${changes(p)}`; }

  /* facilitator screen */
  const steps = { lobby: ["Start the day", "next"], between: ["Show the next City card", "next"], news: ["Start the round", "go"], act: ["Ring the bell", "bell"] };
  function controls() {
    if (S.phase === "end") { const i = S.slide || 0; return `<nav class="ctrl">${btn("Back", { h: "reveal", i: i - 1 }, "", !i)}<span>${i + 1} of ${SLIDES.length}</span>${btn("Next", { h: "reveal", i: i + 1 }, "main", i >= SLIDES.length - 1)}</nav>`; }
    if (S.phase === "vote") return `<nav class="ctrl">${S.vote.win === undefined ? btn("Count the votes", { h: "count" }, "main", mode === "solo" ? !(me in S.vote.by) : !Object.keys(S.vote.by).length) : btn("Carry on with the day", { h: "close" }, "main")}</nav>`;
    if (mode === "solo") {
      const p = S.players[me]; if (S.phase === "lobby") return "";
      if (S.phase === "act") { const fin = p.sit || p.acts >= R.actionsPerRound; return `<nav class="ctrl">${btn(fin ? "Ring the bell: end the round" : "End the round early", { h: "bell" }, fin ? "main" : "", !!(p.life && !p.life.done && !p.sit))}</nav>`; }
      return `<nav class="ctrl">${btn(S.phase === "news" ? "Start choosing tasks" : "Next: the news", { h: S.phase === "news" ? "go" : "next" }, "main", !!p.dry)}</nav>`;
    }
    const [l, a] = steps[S.phase]; const n = ENGINE.alive(S).length;
    return `<nav class="ctrl">${S.phase === "between" && S.round === R.rounds - 2 ? btn("Running late: skip to 10 pm", { h: "next", skip: 1 }) : ""}${S.phase === "lobby" && mode === "host" ? `<label>Minutes a round <select id="mins">${[3, 4, 5, 6, 7, 8, 10].map(x => `<option ${x === S.minutes ? "selected" : ""}>${x}</option>`).join("")}</select></label>` : ""}${btn(l, { h: a }, "main", S.phase === "lobby" && n < 2)}</nav>`;
  }
  function big() {
    if (!S || !S.made) return `<main class="plain"><h1>Opening the game</h1></main>`;
    const L = ENGINE.alive(S), tot = L.reduce((n, p) => n + Object.keys(p.done).length, 0); let b = "";
    if (S.phase === "lobby") { const url = location.href.split("#")[0] + "#" + code; b = `<div class="lobby">${mode === "host" ? `<div class="qr">${qr(url)}<p>Scan to join, or go to<br><b>${esc(url.replace(/^https?:\/\//, "").split("#")[0])}</b><br>and type</p><strong class="code">${code}</strong></div>` : ""}<div class="roster"><h2>${L.length} ${L.length === 1 ? "person" : "people"} in the city</h2>${DATA.order.map(k => `<div style="--p:${P[k].colour}"><h3>${P[k].name}</h3><p>${L.filter(p => p.persona === k).map(p => `<span>${esc(p.name)}${mode === "host" ? btn("Remove", { h: "remove", who: p.id }, "x") : ""}</span>`).join("") || "Nobody yet"}</p></div>`).join("")}<p class="note">Works best with 4 or 8 players, so everyone's help is equally easy to find.</p></div></div>`; }
    if (S.phase === "news") b = cityCard(true);
    if (S.phase === "between") b = `<div class="center"><h2>Round ${S.round} is over</h2><p class="lead">The room has done ${tot} of ${L.length * 16} tasks.</p>${bar(tot / L.length / 16)}</div>`;
    if (S.phase === "act") { const left = L.filter(p => !p.sit && p.acts < R.actionsPerRound).length, sit = L.filter(p => p.sit).length; b = `<div class="center"><div class="clock huge">${clock()}</div><p class="lead">The room has done ${tot} of ${L.length * 16} tasks.</p>${bar(tot / L.length / 16)}<p>${left ? `${left} ${left === 1 ? "person still has" : "people still have"} something to do.` : "Everyone has finished. Ring the bell when you're ready."}${sit ? ` ${sit} sitting out.` : ""}${R.rushRounds.includes(S.round) ? " It's rush hour: reaching work costs 1 more Time, except for Manju." : ""}</p></div>`; }
    if (S.phase === "vote") b = voteCards(true);
    if (S.phase === "end") b = SLIDES[Math.min(S.slide || 0, SLIDES.length - 1)]();
    return `<div class="bigscreen"><header class="strip"><h1>A Day in Bengaluru</h1><span>${S.phase === "end" ? "The day is over" : S.round ? `Round ${S.round} of ${R.rounds}: ${when()}` : "Before 6 am"}</span></header><main>${b}</main></div>`;
  }
  const bar = f => `<div class="bar"><i style="width:${Math.round(f * 100)}%"></i></div>`;
  const qr = t => { const q = qrcode(0, "M"); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); };
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, f1 = n => (Math.round(n * 10) / 10).toString(), by = k => ENGINE.alive(S).filter(p => p.persona === k), here = () => DATA.order.filter(k => by(k).length);
  const SLIDES = [
    () => { const r = ENGINE.alive(S).map(p => ({ p, ...ENGINE.score(p) })).sort((a, b) => b.diff - a.diff || b.together - a.together), w = r.filter(x => x.diff === r[0].diff && x.together === r[0].together), sg = d => d > 0 ? `${d} above typical` : d < 0 ? `${-d} below typical` : "a typical day"; return `<section class="slide"><p>Best day in the city, against a typical day for the same persona</p><h2 class="win">${list(w.map(x => esc(x.p.name)))}</h2><p class="lead">${list([...new Set(w.map(x => P[x.p.persona].name))])}, ${sg(r[0].diff)}</p><h3>Best of each persona</h3><ul class="rows">${here().map(k => { const x = r.find(y => y.p.persona === k); return `<li>${dot(k)}<span class="who">${P[k].name}</span><span><b>${esc(x.p.name)}</b> scored ${x.total}, ${sg(x.diff)}</span></li>`; }).join("")}</ul></section>`; },
    () => { const q = ["water", "papers", "doctor", "safe"]; return `<section class="slide"><h2>The same four tasks</h2><div class="compare">${q.map(x => `<div><h3>${SQ[x].name}</h3><ul class="rows">${DATA.order.map(k => { const c = DATA.costs[k][x]; return `<li>${dot(k)}<span class="who">${P[k].name}</span><span><b>${payWords(c.pay)}</b>${c.note ? ` <small>${c.note}</small>` : ""}</span></li>`; }).join("")}</ul></div>`).join("")}</div><p class="ask">Which task was free for someone else but cost you dearly?</p></section>`; },
    () => `<section class="slide"><h2>What ran out first</h2><ul class="rows">${here().map(k => { const a = by(k), n = {}; a.forEach(p => { const x = p.firstDry ? M[p.firstDry.k] : "Nothing"; n[x] = (n[x] || 0) + 1; }); const sat = a.reduce((x, p) => x + (p.sat || 0), 0), ln = a.filter(p => p.loan).length; return `<li>${dot(k)}<span class="who">${P[k].name}</span><span><b>${Object.entries(n).sort((x, y) => y[1] - x[1]).map(([x, c]) => a.length > 1 ? `${x} (${c})` : x).join(", ")}</b><small>${ln ? `${ln} took a loan. ` : ""}${sat ? `${sat} round${sat === 1 ? "" : "s"} sat out.` : ""}</small></span></li>`; }).join("")}</ul><p class="ask">How much was the person, how much the cards, and how much the city?</p></section>`,
    () => { const T = S.trades.filter(t => t.kind === "square" && !t.swap); return `<section class="slide"><h2>What help was worth</h2><ul class="rows">${here().map(k => { const q = P[k].helps.square, y = T.filter(t => t.sq === q && t.status === "yes"), n = S.trades.filter(t => t.status === "no" && S.players[t.to].persona === k).length, free = y.filter(t => !t.price).length; return `<li>${dot(k)}<span class="who">${P[k].name}</span><span><b>${y.length ? `${f1(avg(y.map(t => t.price)))} Money on average` : "Never hired"}</b><small>${P[k].helps.verb}, ${y.length} time${y.length === 1 ? "" : "s"}${free ? `, ${free} as a favour` : ""}. Refused ${n} request${n === 1 ? "" : "s"}.</small></span></li>`; }).join("")}</ul><p class="ask">Why those prices? Who was hardest to find, and who could afford to say no?</p></section>`; },
    () => `<section class="slide"><h2>Similar score. Same day?</h2><div class="ends">${here().map(k => { const a = by(k); return `<div style="--p:${P[k].colour}"><h3>${P[k].name}</h3><p><b>${f1(avg(a.map(p => ENGINE.score(p).total)))}</b> points, <b>${f1(avg(a.map(p => Object.keys(p.done).length)))}</b> tasks</p>${K.map(m => { const v = avg(a.map(p => p.m[m])); return `<div class="mb"><span>${M[m]}</span><div class="bar"><i style="width:${v * 10}%"></i></div><b>${f1(v)}</b></div>`; }).join("")}</div>`; }).join("")}</div><p class="ask">We scored each person against their own typical day. Was that fair?</p></section>`,
    () => `<section class="slide"><h2>One rule you would change for Bengaluru</h2><p class="lead">Write it down, and write who should pay for it.</p><ul class="plainlist"><li>Who did today's vote help, and who paid?</li><li>Whose work made your day possible?</li><li>What would you give up so the hardest day got easier?</li></ul><p>A short game simplifies real lives. If you know one of these lives, help us make the cards truer.</p>${btn("Copy results for the team", { a: "copy" })}<p class="note" id="copied"></p></section>`
  ];
  const csv = () => [["player", "persona", "score", "typical", "tasks", "with_others", "lowest", "time", "money", "energy", "safety", "first_out", "loan", "rounds_sat_out", "helped", "refused"].join(","), ...ENGINE.alive(S).map((p, i) => { const s = ENGINE.score(p); return [i + 1, P[p.persona].name, s.total, s.typical, s.tasks, s.together, s.low, ...K.map(k => p.m[k]), p.firstDry ? M[p.firstDry.k] : "", p.loan ? 1 : 0, p.sat || 0, p.gave, p.refused].join(","); }), "", "round,asked_by,asked,for,price,answer", ...S.trades.map(t => [t.round, P[S.players[t.from].persona].name, P[S.players[t.to].persona].name, t.kind === "square" ? t.sq : t.kind, t.price, t.status].join(",")), "", "vote_won,votes", ...S.votes.map(v => `"${DATA.policy[v.win].n}",${Math.max(...v.tally)}`)].join("\n");

  /* home */
  let tale = null;
  const home = () => `<div class="home"><div class="poster">${$("#poster").innerHTML}</div><main><h1>A Day in Bengaluru</h1><p class="lead">Four people wake up in the same city. Live one of their days, and see what the same day does to the others.</p><h2>Whose day will it be?</h2><div class="picks">${DATA.order.map(k => `<button data-a="story" data-k="${k}" style="--p:${P[k].colour}">${STORYUI.face(k, 68)}<span><b>${P[k].name}</b>${P[k].role}</span></button>`).join("")}</div><p class="note">On your own, about 10 minutes. Nothing to learn first.</p>${NET.ready() ? `<section class="room"><h2>Playing together in a room?</h2><p>Everyone uses their own phone, and one person hosts on a laptop or projector.</p><form id="code"><label for="c">Game code</label><div class="two"><input id="c" maxlength="4" autocapitalize="characters" autocomplete="off" required><button class="main">Join</button></div></form><div class="choose">${btn("Host a game", { a: "host" })}${btn("Practise hosting alone", { a: "solo", k: "tanya" })}</div></section>` : ""}</main></div>`;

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
    let h = mode === "home" ? home() : mode === "story" ? STORYUI.screen(tale)  : mode === "host" ? big() + (S && S.made ? controls() : "") : phone();
    if (mode === "solo" && S) h = `<div class="tabs">${btn("Your phone", { a: "view", v: "phone" }, view === "phone" ? "on" : "")}${btn("The room's big screen", { a: "view", v: "big" }, view === "big" ? "on" : "")}${btn("Leave", { a: "leave" })}</div>` + (view === "phone" ? phone() : big()) + controls();
    h = `<div>${msg || !online ? `<p class="banner" role="status">${msg || "Reconnecting. Your moves are safe."}</p>` : ""}</div>` + h;
    const t = document.createElement("template"); t.innerHTML = h;
    const A = [...app.childNodes], B = [...t.content.childNodes]; B.forEach((n, i) => A[i] ? morph(A[i], n) : app.append(n)); A.slice(B.length).forEach(n => n.remove());
  }
  const keep = () => { try { tale && tale.beat.k !== "end" ? sessionStorage.setItem("dib-tale", JSON.stringify(tale)) : sessionStorage.removeItem("dib-tale"); } catch {} };
  let down = null; const sig = b => b ? JSON.stringify(b.dataset) : "";
  document.addEventListener("pointerdown", e => { down = sig(e.target.closest("button")); }, true);
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled) return; if (e.detail && down !== null && down !== sig(b)) return; const d = b.dataset; msg = "";
    if (d.h) { if (d.h === "bell" && !b.classList.contains("sure") && ENGINE.alive(S).some(p => !p.bot && !p.sit && p.acts < R.actionsPerRound) && mode === "host" && clock() !== "Time's up") { b.textContent = "Some people aren't done. Ring anyway?"; b.classList.add("sure"); return; } host({ a: d.h, ...(d.i !== undefined && { i: +d.i }), ...(d.skip && { skip: 1 }), ...(d.who && { who: d.who }) }); if (d.h === "go") ui.tab = "own"; if (["go", "next", "bell", "reveal", "count", "close"].includes(d.h)) scrollTo(0, 0); return; }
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
      case "convert": case "undo": return send({ a: d.a }); case "cancel": return send({ a: "cancel", id: d.id });
      case "tick": b.disabled = true; return send({ a: "tick", sq: d.sq, ...(d.or && { or: 1 }) });
      case "askopen": ui.k = null; ui.ask = { kind: d.kind, sq: d.sq, price: Math.min(1, p.m.m) }; return draw(); case "askclose": ui.ask = null; return draw();
      case "to": ui.ask.to = d.to; return draw(); case "price": ui.ask.price += +d.d; return draw(); case "meter": ui.k = d.k; return draw();
      case "asksend": { const a = ui.ask; ui.ask = null; return send({ a: "ask", kind: a.kind, to: a.to, ...(a.sq && { sq: a.sq, price: a.price, k: ui.k || lowest(p) }) }); }
      case "answer": { const k = ui.k || lowest(p); ui.k = null; return send({ a: "answer", id: d.id, yes: !!d.yes, k }); }
      case "copy": navigator.clipboard.writeText(csv()).then(() => $("#copied").textContent = "Copied, without names. Paste it into a sheet.", () => $("#copied").textContent = "Couldn't copy from this browser.");
    }
  });
  document.addEventListener("submit", e => { e.preventDefault(); if (e.target.id === "join") { const n = $("#name").value.trim(); if (n) { store.set("dib-name", n); send({ a: "join", name: n }); } } if (e.target.id === "code") openRoom($("#c").value); });
  document.addEventListener("change", e => { if (e.target.id === "mins") host({ a: "minutes", n: +e.target.value }); });
  setInterval(() => document.querySelectorAll(".clock").forEach(c => { const t = clock(); if (c.textContent !== t) c.textContent = t; }), 500);
  const route = () => { const m = location.hash.match(/^#([A-Za-z]{4})(-host)?$/); if (m && NET.ready() && !(m[1].toUpperCase() === code && mode !== "home")) openRoom(m[1], !!m[2]); else if (mode === "home") draw(); };
  addEventListener("hashchange", route);
  if (!location.hash) try { const t = JSON.parse(sessionStorage.getItem("dib-tale")); if (t && t.beat) { tale = t; mode = "story"; } } catch {}
  if (mode === "story") draw(); else route();
})();
