(() => {
  const $ = s => document.querySelector(s), app = $("#app"), P = DATA.personas, M = DATA.meters, K = ENGINE.K, R = DATA.rules;
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const sess = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  let S = null, net = null, me = null, hostId = null, code = null, mode = "home", view = "phone", ui = {}, online = true, botTimer = null, lastLog = 0, msg = "", startedHere = null, claims = null, changedAt = 0, tickAt = 0;

  let idle = 0, late = 0; const RING = 10; const seenAsk = {};

  /* words for numbers */
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const amt = d => list(K.filter(k => d && d[k]).map(k => k === "m" ? `₹${Math.abs(d[k])}` : `${Math.abs(d[k])} ${M[k]}`));
  const plain = STORYUI.plain;
  const fmtDelta = d => {
    const bits = [];
    const loss = K.filter(k => (d[k] || 0) < 0);
    const gain = K.filter(k => (d[k] || 0) > 0);
    if (loss.length) bits.push(`<span class="down">${loss.map(k => k === "m" ? `−₹${-d[k]}` : `−${-d[k]} ${M[k]}`).join(", ")}</span>`);
    if (gain.length) bits.push(`<span class="up">${gain.map(k => k === "m" ? `+₹${d[k]}` : `+${d[k]} ${M[k]}`).join(", ")}</span>`);
    return bits.join(" · ") || "Free";
  };
  function effect(d) {
    const l = K.filter(k => (d[k] || 0) < 0), g = K.filter(k => (d[k] || 0) > 0), o = [];
    if (g.length) o.push(`<b class="up">Gain ${amt(Object.fromEntries(g.map(k => [k, d[k]])))}</b>`);
    if (l.length) o.push(`<b class="down">Lose ${amt(Object.fromEntries(l.map(k => [k, d[k]])))}</b>`);
    return o.join(", ") || "No change";
  }
  const plainEffect = d => effect(d).replace(/<\/?b[^>]*>/g, "");
  const role = k => P[k].role.replace(/, \d+$/, "");
  // tasks are written as "her daughter"; on your own phone it's your daughter
  const your = t => STORYUI.your(t);
  const gifts = p => p.gave_ ? [p.gave_.m ? `₹${p.gave_.m}` : "", p.gave_.t ? `${p.gave_.t} Time` : ""].filter(Boolean).join(" and ") : "";
  const who = q => `${esc(q.name)} (${P[q.persona].name})`;
  const dot = k => `<i class="dot" style="background:${P[k].colour}"></i>`;
  const roundName = r => r ? DATA.rounds[r - 1][0] : "Not started yet";
  const roundSpan = r => r ? `${DATA.rounds[r - 1][0]} (${DATA.rounds[r - 1][1]})` : "Not started yet";
  const roundList = rs => rs.map(r => DATA.rounds[r - 1][0]).join(" or ");
  const qr = t => { const q = qrcode(0, "M"); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 5, margin: 10, scalable: true }); };
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(150); } catch {} };
  const onStatus = ok => { if (ok !== online) { online = ok; draw(); } };
  function toast(t) { const el = $("#toast"); el.innerHTML = t.join("<br>"); el.className = "on"; clearTimeout(toast.t); toast.t = setTimeout(() => el.className = "", 4500); }
  const newCode = () => Array.from({ length: 4 }, () => "BCDFGHJKLMNPQRSTVWXZ"[Math.floor(Math.random() * 20)]).join("");
  const room = () => mode === "player" || mode === "solo";
  const hosting = () => mode === "host" || mode === "solo";

  /* connection */
  const send = (a, by) => net.send({ ...a, by: by || me }).catch(() => { msg = "That didn't go through. Check your signal and try again."; draw(); });
  const host = a => send(a, hostId);
  function onLog(log) {
    let old = S; S = ENGINE.replay(log); const p = S.players[me];
    if (!old || old.phase !== S.phase || old.round !== S.round) changedAt = Date.now();
    if (old && old.made && old.games !== S.games) { old = null; ui = {}; lastLog = 0; $("#toast").className = ""; scrollTo(0, 0); }
    if (old && old.phase !== "end" && S.phase === "end" && net && net.refresh) setTimeout(net.refresh, 0);
    if (old && room() && old.phase !== S.phase && ["news", "vote"].includes(S.phase)) buzz();
    if (mode === "solo" && old && (old.phase !== S.phase || (S.vote && old.vote && S.vote.win !== undefined && old.vote.win === undefined))) {
      view = ["news", "between", "end"].includes(S.phase) || (S.phase === "vote" && S.vote.win !== undefined) ? "big" : "phone";
      scrollTo(0, 0);
    }
    if (S.started && (!old || old.started !== S.started)) startedHere = old && old.made ? Date.now() : Math.min(Date.now(), S.started);
    if (p && claims !== null && (p.claims || 0) > claims) setTimeout(() => toast(["Your game was just opened on another device."]), 0);
    claims = p ? p.claims || 0 : null;
    if (p && old && room()) {
      const say = [], quiet = new Set([ui.quiet]);
      for (const x of Object.values(S.asks)) {
        const was = old.asks[x.id];
        if (x.to === me && was && was.status === "open" && x.status === "yes") say.push(`You helped ${who(S.players[x.from])}.`);
        if (x.to === me && was && was.status === "open" && x.status === "gone" && S.phase === "act") say.push(`${who(S.players[x.from])}'s request has closed.`);
        if (x.from !== me || (was && was.status === x.status) || x.status === "open") continue;
        const q = S.players[x.to];
        if (x.status === "gone" && x.rung && was) say.push(`The round ended before ${who(q)} answered, so nothing was paid.`);
        if (x.status === "gone" && x.expired) say.push(`${who(q)} didn't answer, so your request closed.`);
        if (x.status === "no") say.push(`${who(q)} said no.`);
        if (x.status === "cant") say.push(`${who(q)} can't do it right now.`);
        if (x.status === "more") { say.push(`${who(q)} wants ₹${x.want}.`); buzz(); }
        if (x.status === "yes" && x.kind === "life") say.push(`${who(q)} helped you with “${esc(DATA.life[p.persona][p.life.card].n)}”.`);
        if (x.status === "yes" && x.kind === "task") {
          const t = ENGINE.taskOf(p, x.task);
          if (t && p.done[t.id]) ui.after = { task: t.id, way: x.way, text: ENGINE.wayInfo(t.ways[x.way]).diary };
          else if (x.code === "sign2") say.push(`${who(q)} signed your appeal (${(p.signers[x.task] || []).length} of 2).`);
        }
      }
      const fresh = p.log.slice(lastLog);
      if (fresh.length && lastLog) fresh.forEach(l => {
        if (!quiet.has(l.why) && Object.keys(l.d).length) say.push(`${esc(plain(l.why))}: ${plainEffect(l.d)}`);
      });
      if (S.swapped && (!old.swapped || old.swapped.n !== S.swapped.n) && S.swapped.to === me) { ui.intro = 0; say.push(`${who(S.players[S.swapped.by])} swapped personas with you. You are now ${P[p.persona].name}.`); }
      if (say.length) toast(say.slice(-4));
      else if (old.phase !== S.phase) $("#toast").className = "";
    }
    if (p) lastLog = p.log.length;
    if (old && old.round !== S.round) { ui.after = null; ui.tab = null; }
    if (ui.ask && S.phase !== "act") ui.ask = null;
    if (p && !p.gone && ui.pendingStation) { const st = ui.pendingStation; ui.pendingStation = null; send({ a: "scan", station: st }); toast([`Scanned ${st}. Tasks here are unlocked.`]); }
    draw();
  }

  // solo practice with 3 bots
  const botAt = {};
  const think = m => 1000 * (m.a === "answer" ? 2 + Math.random() * 4 : m.a === "vote" ? 4 + Math.random() * 7 : ["dry", "trade"].includes(m.a) ? 2 + Math.random() * 4 : 3 + Math.random() * 6);
  function startSolo(persona) {
    net = NET.solo(onLog); me = "me"; hostId = "host"; mode = "solo"; view = "phone"; lastLog = 0; ui = {};
    host({ a: "create", v: R.build, seed: Math.floor(Math.random() * 1e9) });
    send({ a: "join", name: "You", persona });
    ["Asha", "Ravi", "Meera"].forEach((n, i) => send({ a: "join", name: n, bot: true }, "b" + i));
    Object.keys(botAt).forEach(k => delete botAt[k]);
    clearInterval(botTimer);
    botTimer = setInterval(() => {
      if (mode !== "solo" || !S || S.phase === "end") return;
      const now = Date.now();
      for (const i of Object.keys(S.players).filter(i => i !== me)) {
        let m = BOTS.move(S, i); const b = S.players[i];
        if (!m && S.phase === "act" && b && !b.gone && !ENGINE.busy(S, b) && canAct(b)) m = { a: "enough", on: true };
        if (!m) { delete botAt[i]; continue; }
        const d = botAt[i];
        if (!d || (m.a === "answer" && d.m.id !== m.id) || (m.a !== d.m.a && ["vote", "dry", "life"].includes(m.a))) {
          botAt[i] = { m, at: now + think(m) }; continue;
        }
        if (now >= d.at) { delete botAt[i]; send(d.m, i); }
      }
    }, 500);
    scrollTo(0, 0);
  }
  async function startHost() {
    try {
      let c; do c = newCode(); while (await NET.exists(c));
      code = c; hostId = NET.uid(); store.set("dib-host-" + c, hostId);
      S = null; mode = "host"; net = NET.live(c, onLog, onStatus);
      await net.send({ a: "create", v: R.build, seed: Math.floor(Math.random() * 1e9), by: hostId });
      location.hash = c + "-host";
    } catch {
      mode = "home"; msg = "Couldn't reach the game database. Check the connection and try again."; draw();
    }
  }
  let letGo = null;
  const hold = id => new Promise(res => {
    if (!navigator.locks) return res(true);
    navigator.locks.request("dib-" + id, { ifAvailable: true }, l => {
      if (!l) return res(false); if (letGo) letGo(); res(true); return new Promise(done => letGo = done);
    }).catch(() => res(true));
  });
  // tabs of one browser tell each other when a seat moves, so a phone never keeps several live connections
  const tabs = typeof BroadcastChannel === "function" ? new BroadcastChannel("dib-seat") : null;
  if (tabs) tabs.onmessage = e => { if (mode === "player" && e.data && e.data.code === code && e.data.id === me) { if (net) net.stop(); if (letGo) { letGo(); letGo = null; } mode = "moved"; ui = {}; draw(); } };
  const moved = () => `<main class="plain"><h1>Your game is in your newest tab</h1><p>You scanned a sign, so the game continues there. You can close this one.</p>${btn("Play in this tab instead", { a: "backhere" })}</main>`;
  async function mySeat(scanned) {
    const k = "dib-me-" + code; let id = sess.get(k) || store.get(k), twin = null;
    if (id && scanned) { sess.set(k, id); sess.set("dib-claimed-" + code, "1"); if (tabs) tabs.postMessage({ code, id }); return [id, null]; }
    if (id && !sess.get("dib-claimed-" + code)) {
      let ok = false; for (let i = 0; i < 5 && !ok; i++) { ok = await hold(id); if (!ok) await new Promise(r => setTimeout(r, 120)); }
      if (!ok) { twin = id; id = null; }
    }
    if (!id) { id = NET.uid(); if (!twin) store.set(k, id); hold(id); }
    sess.set(k, id); return [id, twin];
  }
  async function openRoom(c, asHost, watch, station) {
    code = c.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4); msg = "";
    try {
      if (!await NET.exists(code)) { msg = `There's no game with the code ${code}.`; mode = "home"; return draw(); }
    } catch {
      msg = "Couldn't reach the game. Check your signal and try again."; mode = "home"; return draw();
    }
    hostId = store.get("dib-host-" + code);
    const to = watch ? "watch" : asHost && hostId ? "host" : "player";
    const [id, twin] = to === "player" ? await mySeat(!!station) : [store.get("dib-me-" + code) || NET.uid(), null];
    me = id; mode = to; if (net) net.stop(); lastLog = 0; S = null; claims = null;
    ui = { twin, pendingStation: station && DATA.stations.includes(station) ? station : null };
    net = NET.live(code, onLog, onStatus);
    if (mode === "player" && station) history.replaceState(null, "", "#" + code);
    else if (mode === "player" && location.hash !== "#" + code) location.hash = code;
    draw();
  }

  /* shared pieces */
  const clock = () => {
    const voting = S && S.phase === "vote" && S.vote.win === undefined;
    if (!S || !(voting || S.phase === "act") || !S.started) return "";
    const s = Math.max(0, Math.round((voting ? R.voteSeconds : S.minutes * 60) - (Date.now() - (startedHere || S.started)) / 1000));
    return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : voting ? "Vote now" : "Time's up";
  };
  const btn = (label, data, cls = "", off = false) => `<button class="${cls}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")} ${off ? "disabled" : ""}>${label}</button>`;
  const meters = p => `<div class="meters">${K.map(k => {
    const uncapped = k === "m" && (R.moneyCap === null || R.moneyCap === undefined);
    const val = p.m[k];
    return `<div class="${val === 0 ? "dry" : ""}"><span>${M[k]}</span><strong>${k === "m" ? `₹${val}` : val}</strong>${uncapped ? `<div class="pips moneycap" aria-hidden="true">no limit</div>` : `<div class="pips" aria-hidden="true">${"<i class=f></i>".repeat(Math.min(10, val))}${"<i></i>".repeat(Math.max(0, 10 - val))}</div>`}</div>`;
  }).join("")}</div>`;

  function cityCard(big, only) {
    const c = DATA.city[S.city]; if (!c) return "";
    const rows = c.election ? "" : (only ? [only] : DATA.order).map(k => `<li>${dot(k)}<span class="who">${P[k].name}</span><span>${effect(c[k][0])}${c[k][1] ? ` <small>(${c[k][1]})</small>` : ""}</span></li>`).join("");
    return `<section class="city ${big ? "big" : ""}"><header>City card · ${roundName(S.round)}</header><h2>${c.n}</h2><p>${c.x}</p><ul class="rows">${rows}</ul></section>`;
  }

  const WEIGHTS = `Votes are weighted: Tanya ${P.tanya.vote}, Kavya ${P.kavya.vote}, Shantha ${P.shantha.vote}, Manju ${P.manju.vote}.`;
  function voteCards(forHost) {
    const v = S.vote, done = v.win !== undefined, mine = v.by[me], n = Object.keys(v.by).length;
    const p = !forHost ? S.players[me] : null;
    const cards = v.cards.map((c, i) => {
      const x = DATA.policy[c];
      const priv = !forHost && p ? `<p class="preview"><span>For you (${P[p.persona].name}):</span> <b>${plainEffect(x[p.persona] || {})}</b></p>` : "";
      return `<li class="${done && v.win === c ? "won" : ""} ${!forHost && mine === c ? "mine" : ""}"><h3>${x.n}</h3><p class="note">Who pays: ${x.who}</p>${priv}${done ? `<p class="votes"><b>${v.tally[i]}</b> vote${v.tally[i] === 1 ? "" : "s"} <small>(${v.people[i]} ${v.people[i] === 1 ? "person" : "people"})</small></p>` : forHost ? "" : btn(mine === c ? "Your vote" : "Vote for this", { a: "vote", card: c }, mine === c ? "on" : "")}</li>`;
    }).join("");
    const w = DATA.policy[v.win];
    return `<section class="vote">${!done && forHost ? `<div class="clock voteclock">${clock()}</div>` : ""}<h2>${done ? "Policy vote: result" : "Policy vote: choose one change for the city"}</h2>${done ? "" : `<p>${forHost ? `${n} of ${ENGINE.alive(S).length} have voted. ${WEIGHTS} Discuss the options, then vote on your phones. If you've set up corners, stand in the one you support.` : `<b>Your vote is worth ${p ? P[p.persona].vote : 1} vote${p && P[p.persona].vote > 1 ? "s" : ""}.</b> ${WEIGHTS} Only you can see what each option does for you. Discuss it before you vote.`}</p>`}<ol class="policies">${cards}</ol>
    ${done && v.tied > 1 ? `<p class="lead"><b>It was a tie, so the winner was picked at random.</b></p>` : ""}${done ? `<h3>What it does for each persona</h3><ul class="rows">${DATA.order.map(k => `<li>${dot(k)}<span class="who">${P[k].name}</span><span>${effect(w[k] || {})}</span></li>`).join("")}</ul>${forHost ? `<p class="note">${v.onePersonOneVote === null || v.onePersonOneVote === v.win ? "" : `If everyone's vote had counted the same, “${DATA.policy[v.onePersonOneVote].n}” would have won. Whose vote counts for more in real life?`}${!DATA.order.some(k => K.some(m => (w[k] || {})[m] < 0)) ? " No player lost anything for this. Who would pay for it in real life?" : ""}</p>` : ""}` : ""}</section>`;
  }

  // can this player start any task with these meters?
  // (a task that only waits for its sign to be scanned counts, unless scanned is true)
  const opens = (p, m, scanned) => P[p.persona].tasks.some(t => !ENGINE.taskLocked(S, p, t, !scanned) && t.ways.some(w => {
    const i = ENGINE.wayInfo(w), h = i.code ? ENGINE.helpInfo(i.code) : null, price = h && h.price ? h.price.m || 0 : 0;
    if (i.code && !ENGINE.helpersFor(S, p, i.code, t.id).length) return false;
    return K.every(k => m[k] >= (i.pay[k] || 0) + (k === "m" ? price : 0));
  }));
  // ...or after up to three of their own trades?
  const viaTrade = (p, m = p.m, left = 3) => left > 0 && P[p.persona].trades.some(([, d]) => {
    if (K.some(k => m[k] + (d[k] || 0) < 0)) return false;
    const n = Object.fromEntries(K.map(k => [k, Math.min(ENGINE.capOf(k), m[k] + (d[k] || 0))]));
    return opens(p, n) || viaTrade(p, n, left - 1);
  });
  const hasTurn = p => !!p && !p.enough && p.acts < R.actionsPerRound;
  const canAct = p => hasTurn(p) && (opens(p, p.m) || viaTrade(p));

  /* player phone */
  function phone() {
    const p = S && S.players[me];
    if (!S || !S.made) return `<main class="plain"><h1>Finding the game</h1><p>One moment.</p></main>`;
    const twin = !p && ui.twin && S.players[ui.twin];
    if (!p || p.gone) return `<main class="plain"><h1>${p && p.gone ? (p.removed ? "The host removed you from the game" : "You left the game") : "Join the game"}</h1>${p && p.gone ? "<p>You can rejoin below.</p>" : ""}${twin ? `<section class="alert"><h2>You're already playing as ${esc(twin.name)}</h2><p>That's open in another tab. To play as a second person, type a new name below.</p>${btn(`Continue as ${esc(twin.name)} here`, { a: "seat", to: twin.id, sure: 1 }, "main")}</section>` : ""}${ui.pendingStation ? `<p class="wait">You scanned the ${esc(ui.pendingStation)} sign. Enter your name, or tap it below, to unlock its tasks.</p>` : ""}<p>Game code ${esc(code)}. ${S.round ? "The game has already started. New players start with 1 less Time. If you're rejoining, tap your name below." : "You'll be given a persona: Tanya, Shantha, Kavya or Manju. You can change it after you join."}</p><form id="join"><label for="name">Your name</label><input id="name" maxlength="18" autocomplete="off" value="${esc(p ? p.name : twin ? "" : store.get("dib-name") || "")}" required><button class="main">${p ? "Rejoin" : "Join"}</button></form>${seats()}<p class="leave">${btn(ui.boss ? "This takes over from the current host. Tap again to confirm" : "Are you the host? Host from here", { a: "boss" })}${btn("Show the big screen on this device", { a: "watch" })}</p></main>`;
    const c = P[p.persona];
    let body = "";
    if (S.phase === "lobby") body = intro(p, c, mode === "solo");
    if (S.phase === "news") body = news(p) + dry(p);
    if (S.phase === "between") body = recap(p) + dry(p) + tradesPanel(p, true);
    if (S.phase === "vote") body = (room() && S.vote.win !== undefined ? lookUp("Policy vote: result", "Look at the big screen to see what changes for everyone.") + `<div class="foryou"><span>${DATA.policy[S.vote.win].n}: what it does to you</span><strong>${effect(DATA.policy[S.vote.win][p.persona] || {})}</strong></div>` : voteCards(false)) + dry(p) + tradesPanel(p, true);
    if (S.phase === "act") body = p.life && !p.life.done ? waiting(p) + life(p) + dry(p) : lateIntro(p) + dry(p) + goalBar(p) + waiting(p) + haggle(p) + actBody(p);
    if (S.phase === "end") body = myEnd(p);
    return `<div class="phone" style="--p:${c.colour}"><header class="top"><div class="id"><div><h1>${c.name}</h1><span>Player: ${esc(p.name)}</span></div><div class="time"><b class="clock">${clock()}</b><span>${S.round ? `${S.phase === "act" ? "left in " : ""}${roundName(S.round)} · ${S.round} of ${R.rounds}` : "Not started yet"}</span></div></div>${meters(p)}</header><main>${body}${mode === "player" && S.phase !== "end" ? `<p class="leave">${btn(ui.leave ? "Tap again to leave the game" : "Leave the game", { a: "leaveroom" })}</p>` : ""}</main></div>${incoming(p)}${askSheet(p)}`;
  }

  function seats() {
    const L = S.order.map(i => S.players[i]).filter(q => q.id !== me && q.id !== ui.twin && !q.removed && !q.bot);
    return L.length ? `<section class="seats"><h2>Already playing?</h2><p>If you changed phone or lost your place, tap your name.</p><div class="choose">${L.map(q => btn(ui.seat === q.id ? `Yes, I'm ${esc(q.name)}. Continue here` : `${dot(q.persona)}${who(q)}`, { a: "seat", to: q.id }, ui.seat === q.id ? "main" : "")).join("")}</div></section>` : "";
  }

  function intro(p, c, solo) {
    const i = ui.intro || 0;
    const goals = c.tasks.filter(t => t.goal);
    const stretch = c.tasks.find(t => t.stretch);
    const duties = c.tasks.filter(t => t.duty);
    const dots = `<p class="steps" aria-label="Step ${i + 1} of 3">${[0, 1, 2].map(n => `<i class="${n === i ? "on" : ""}"></i>`).join("")}</p>`;
    const pages = [
      `<h2>Today you are ${c.name}</h2><p class="lead">${c.life}</p><p>At the top are ${c.name}'s four meters. <b>Time, Energy and Safety</b> run from 0 to 10. <b>Money</b> has no limit.</p><p>Meters don't refill between rounds. You get them back from tasks such as eating and resting, from trades, or from other players.</p><details><summary>Change persona</summary><div class="choose">${DATA.order.filter(k => k !== p.persona).map(k => ENGINE.canBe(S, p, k) ? btn(`${P[k].name} (free)`, { a: "persona", k }) : solo ? "" : ENGINE.alive(S).filter(q => q.persona === k).map(q => btn(`${P[k].name}: swap with ${esc(q.name)}`, { a: "swap", to: q.id })).join("")).join("")}</div>${solo ? "" : `<p class="note">If you swap, that player gets ${c.name}. Ask them first.</p>`}</details>`,
      `<h2>How you finish your day</h2><p class="lead">Complete all ${goals.length} goals and end Night with every meter above 0. Everyone who finishes wins together.</p><p>A meter can be at 0 earlier in the day. Only the end of Night counts.</p><ul class="plainlist">${goals.map(t => `<li><b>${your(t.name)}</b>${t.rounds ? ` <small>(${roundList(t.rounds)})</small>` : ""}</li>`).join("")}</ul><p><b>Stretch goal (optional):</b> ${your(stretch.name)}. This is something ${c.name} wants for ${p.persona === "manju" ? "himself" : "herself"}. You don't need it to finish. If the group wants a single winner, it breaks the tie.</p>${duties.length ? `<p class="need"><b>Duties:</b> ${duties.map(t => `${your(t.name)} (if you don't do it: ${plainEffect(t.duty).replace(/^L/, "l")})`).join(" · ")}</p>` : ""}<p class="note">There are no points in this game.</p>`,
      `<h2>How a round works</h2><ol class="three"><li><b>Four rounds: Morning, Midday, Evening, Night</b><span>You have ${R.actionsPerRound} actions in each round. Each task takes 1 action. You also get a Life card at Midday and in the Evening. The Policy vote comes after Midday.</span></li><li><b>Two ways to do each task</b><span>They cost different things. The way you choose writes a line in your diary.</span></li><li><b>Trades and helping</b><span>You have 2 kinds of trade, shown below. You can use them at any time, as often as you like. Trades and helping other players don't take an action.</span></li></ol><dl class="powers">${c.trades.map(([lbl, d]) => `<div><dt>${lbl}</dt><dd>${fmtDelta(d)} (no action)</dd></div>`).join("")}<div><dt>${c.limit[0]}</dt><dd>${c.limit[1]}</dd></div><div><dt>How you can help others</dt><dd>${c.helps}</dd></div></dl>`
    ];
    return `<section class="intro">${pages[i]}${dots}<div class="two">${i ? btn("Back", { a: "intro", i: i - 1 }) : ""}${i < 2 ? btn("Next", { a: "intro", i: i + 1 }, "main") : solo ? btn("Start the game", { h: "next" }, "main") : ""}</div>${i === 2 && !solo ? `<p class="wait">You're ready. Waiting for the host to start.</p>` : ""}</section>`;
  }

  const lookUp = (t, x) => `<section class="lookup"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 54V14M14 32l18-18 18 18"/></svg><h2>${t}</h2>${x ? `<p>${x}</p>` : ""}${mode === "solo" ? btn("Show the big screen", { a: "view", v: "big" }, "main") : ""}</section>`;

  function news(p) {
    const c = DATA.city[S.city];
    const mine = `<div class="foryou"><span>${c.n}: what it does to you</span><strong>${effect(c[p.persona][0])}</strong>${c[p.persona][1] ? `<small>${c[p.persona][1][0].toUpperCase() + c[p.persona][1].slice(1)}</small>` : ""}</div>`;
    if (room()) return lookUp("Look at the big screen", "The host will read out this round's City card.") + mine;
    return cityCard(false, p.persona);
  }

  function recap(p) {
    return (room() ? lookUp("This round is over", "Look at the big screen and talk about it together. Your diary is below. If you have a paper day sheet, write a line on it.") : "") + diarySection(p, "Your day so far");
  }

  function dry(p) {
    if (p.loan !== null || !S.round || S.round > R.lastLoanRound) return "";
    if (!p.dry || !p.dry.length) { const z = K.filter(k => p.m[k] === 0); return z.length ? `<div class="tools">${z.map(k => btn(`Take a loan: ${k === "m" ? `+₹${R.loanGives}` : `+${R.loanGives} ${M[k]}`}${S.round === R.lastLoanRound ? "<small>Last chance: you can't take a loan at Night</small>" : ""}`, { a: "dry", loan: 1, k })).join("")}</div>` : ""; }
    const k = p.dry[0];
    return `<section class="alert"><h2>Your ${M[k]} is at 0</h2><p>${S.round === R.lastLoanRound ? "<b>Last chance:</b> you can't take a loan at Night." : `You can take one loan per game, up to the end of ${roundName(R.lastLoanRound)}.`} A meter can be at 0 during the day. If any meter is still at 0 when Night ends, you won't finish your day.</p><div class="choose">${btn(`Take a loan<small>Gain ${amt({ [k]: R.loanGives })} now. Pay back ₹${R.loanCost} after each later round (₹${R.loanCost * (R.rounds - S.round)} in total).</small>`, { a: "dry", loan: 1, k }, "main")}${btn("Not now", { a: "dry", k })}</div></section>`;
  }

  const lateIntro = p => p.lateAt === S.round && !ui.read ? `<section class="alert"><h2>You joined partway through</h2><p>Complete all your goals and end Night with every meter above 0. Each task can be done in two ways. Trades don't take an action.</p>${btn("Got it", { a: "read" })}</section>` : "";

  function afterBanner(p) {
    const a = ui.after; if (!a) return "";
    return `<div class="mean"><p class="tell"><b>Added to your diary:</b> “${esc(a.text)}”</p>${btn("OK", { a: "afterok" })}</div>`;
  }

  // what on this phone could lift a meter that is at 0
  function rescue(p, k) {
    const left = hasTurn(p), ways = [];
    if (left && P[p.persona].tasks.some(t => !ENGINE.taskLocked(S, p, t) && t.ways.some(w => { const i = ENGINE.wayInfo(w); return !i.code && i.get[k] && ENGINE.can(p, i.pay); }))) ways.push("a task");
    if (P[p.persona].trades.some(([, d]) => (d[k] || 0) > 0 && K.every(y => (d[y] || 0) >= 0 || p.m[y] + d[y] >= 0))) ways.push("a trade");
    if (p.loan === null && S.round <= R.lastLoanRound) ways.push("a loan");
    const people = k === "m" || k === "t";
    return ways.length ? `You can get some from ${ways.join(" or ")}${people ? ", or from another player" : ""}.` : people ? `None of your tasks or trades give ${M[k]} now. Ask another player out loud. They can give you some from their phone.` : `None of your tasks or trades give ${M[k]} now.`;
  }

  function goalBar(p) {
    const o = ENGINE.outcome(p), left = R.actionsPerRound - p.acts, zero = K.filter(k => p.m[k] === 0);
    const dueNow = o.missedGoals.filter(t => t.rounds && t.rounds.includes(S.round) && S.round === Math.max(...t.rounds));
    return `<section class="goal"><h2>${p.enough ? "You're done for this round" : left && !canAct(p) ? "No more tasks you can do this round" : left && !opens(p, p.m) ? "You need a trade before your next task" : left && !opens(p, p.m, true) ? "Scan a station sign to unlock its tasks" : left ? `${left} action${left === 1 ? "" : "s"} left in ${roundName(S.round)}` : "You're done for this round"}</h2>
      <p class="progress-line"><b>Goals:</b> ${o.goalsDone}/${o.goalTotal}${o.stretchDone ? ` · <span class="up">Stretch goal done</span>` : ""}${p.loan ? ` · <span class="down">Loan: −₹${R.loanCost} after each round</span>` : ""}</p>
      ${zero.length ? zero.map(k => `<p class="need"><b>${M[k]} at 0.</b> ${rescue(p, k)}</p>`).join("") + `<p class="note">${S.round === R.rounds ? "If any meter is still at 0 when Night ends, you won't finish your day." : "That's fine for now. Only the end of Night counts."}</p>` : dueNow.length ? `<p class="warnline"><b>Must be done this round:</b> ${list(dueNow.map(t => your(t.name)))}</p>` : ""}
      ${p.enough || !left || !canAct(p) ? `<p class="note">You can still use trades, help others and give ₹ or Time.</p>` : ""}${p.enough && left ? btn("Keep playing this round", { a: "enough" }) : ""}${afterBanner(p)}</section>`;
  }

  function life(p) {
    if (!p.life || p.life.done) return "";
    const c = ENGINE.lifeCard(p), q = c.ask, one = c.o.length === 1 && !q, poor = q && p.m.m < (q.price || 0);
    return `<section class="life"><header>Life card · ${roundName(S.round)}</header><h2>${c.n}</h2><p>${c.x}</p>${one ? `<div class="foryou"><span>What it does to you</span><strong>${effect(c.o[0].d)}</strong></div>` : `<p><b>Choose one.</b> After this you can do your tasks.${q && q.need ? ` Ask ${q.need} people, one at a time.` : ""}</p>`}
      <div class="opts">${q ? btn(`${plain(q.l)}${q.need ? ` (${p.life.signed.length} of ${q.need})` : ""}<small>${[q.price ? `Pay ₹${q.price}` : "", q.get ? plainEffect(q.get) : "", q.helper ? `They lose ${amt(q.helper)}` : ""].filter(Boolean).join(" · ") || "Costs nothing if they agree"}</small>`, { a: "askopen", kind: "life" }, "", poor) : ""}${c.o.map((o, i) => one ? btn("OK", { a: "life", o: i }, "main") : btn(`${o.l}<small>${plainEffect(o.d)}</small>`, { a: "life", o: i })).join("")}</div>
      ${tradesPanel(p, true)}</section>`;
  }

  function waiting(p) {
    const b = ENGINE.busy(S, p);
    return b ? `<section class="alert"><p>Waiting for <b>${esc(S.players[b.to].name)} (${P[S.players[b.to].persona].name})</b> to answer${b.price ? ` your offer of ₹${b.price}` : ""}. Closes after ${R.askSeconds}s if unanswered.</p>${btn("Cancel request", { a: "cancel", id: b.id })}</section>` : "";
  }

  function haggle(p) {
    const all = Object.values(S.asks).filter(y => y.from === p.id && y.round === S.round && y.kind === "task");
    const x = all.filter((y, i) => y.status === "more" && !p.done[y.task] && ui.drop !== y.id && !all.slice(i + 1).some(z => z.task === y.task)).pop();
    if (!x || ENGINE.blocked(S, p)) return "";
    const q = S.players[x.to]; if (!q || q.gone) return "";
    const t = ENGINE.taskOf(p, x.task), w = ENGINE.wayInfo(t.ways[x.way]);
    return `<section class="haggle"><h3>${who(q)} wants ₹${x.want}</h3><p>You offered ₹${x.price} for: ${esc(t.name)}.</p><div class="choose">${[x.price + 1, x.want].filter((n, i, a) => n > x.price && a.indexOf(n) === i).map(n => btn(`Offer ₹${n}`, { a: "offer", to: x.to, task: x.task, way: x.way, price: n }, n === x.want ? "main" : "", p.m.m < n + (w.pay.m || 0))).join("")}${btn("Cancel request", { a: "drop", id: x.id })}</div></section>`;
  }

  function tradesPanel(p, compact) {
    const trs = P[p.persona].trades;
    return `<section class="trades ${compact ? "compact" : ""}"><h3>Your trades <small>any time, no action, no other player needed</small></h3><div class="trade-list">${trs.map(([lbl, d], i) => {
      const pay = Object.fromEntries(K.filter(k => (d[k] || 0) < 0).map(k => [k, -d[k]]));
      const ok = ENGINE.can(p, pay);
      return `<div class="trade-row"><span><b>${lbl}</b><small>${fmtDelta(d)}</small></span>${btn("Use", { a: "trade", i }, "", !ok)}</div>`;
    }).join("")}</div></section>`;
  }

  function actBody(p) {
    const tab = ui.tab || "tasks";
    const tools = [];
    if (S.undo[p.id]) tools.push(btn(`Undo: ${esc(plain(S.undo[p.id].undoes || "last move"))}`, { a: "undo" }));
    if (!p.enough && p.acts < R.actionsPerRound) tools.push(btn("I'm done for this round", { a: "enough", on: 1 }));
    if (S.phase === "act" && S.qrRequired) {
      const needScan = [...new Set(P[p.persona].tasks.filter(t => !p.done[t.id] && !(p.scanned || {})[t.station]).map(t => t.station))];
      if (needScan.length) tools.push(`<span class="note">Signs to scan: ${list(needScan)}</span>`);
    }
    const nav = `<div class="seg3" role="group" aria-label="View">${btn("Tasks", { a: "tab", t: "tasks" }, tab === "tasks" ? "on" : "")}${btn("Trades", { a: "tab", t: "trades" }, tab === "trades" ? "on" : "")}${btn(`Diary (${p.diary.length})`, { a: "tab", t: "diary" }, tab === "diary" ? "on" : "")}</div>`;
    const body = tab === "trades" ? tradesPanel(p, false) + offerCard(p) : tab === "diary" ? diarySection(p, "Your day so far") : tasksSection(p) + (p.enough || p.acts >= R.actionsPerRound ? "" : tradesPanel(p, true)) + offerCard(p);
    return nav + body + (tools.length ? `<div class="tools">${tools.join("")}</div>` : "");
  }

  function tasksSection(p) {
    const why = ENGINE.blocked(S, p);
    const ts = P[p.persona].tasks.slice().sort((a, b) => {
      const rank = t => p.done[t.id] ? 5 : ENGINE.taskLocked(S, p, t) ? 4 : (t.goal && t.rounds && S.round === Math.max(...t.rounds)) ? 0 : t.goal ? 1 : t.duty ? 2 : t.stretch ? 3.5 : 3;
      return rank(a) - rank(b);
    });
    const open = ts.filter(t => !p.done[t.id]), done = ts.filter(t => p.done[t.id]);
    const renderTask = t => {
      const d = p.done[t.id];
      const lock = ENGINE.taskLocked(S, p, t);
      const badge = t.goal ? `<span class="badge goal-b">Goal</span>` : t.stretch ? `<span class="badge stretch-b">Stretch goal</span>` : t.duty ? `<span class="badge duty-b">Duty: ${plainEffect(t.duty).replace(/^L/, "l")} if you don't do it</span>` : `<span class="badge">Everyday task</span>`;
      const when = t.rounds ? `<span class="when-b ${t.rounds.includes(S.round) && S.round === Math.max(...t.rounds) ? "urgent" : ""}">${roundList(t.rounds)}</span>` : `<span class="when-b">Any round</span>`;
      const st = S.qrRequired ? `<span class="st-b ${(p.scanned || {})[t.station] ? "ok" : ""}">${t.station}</span>` : "";
      if (d) {
        return `<article class="tcard done"><div><div class="tmeta">${badge}</div><h3>${t.name}</h3><p class="diary-q">“${esc(d.diary)}”</p><small>Done in ${roundName(d.round)} · ${esc(plain(d.way))}</small></div><svg viewBox="0 0 24 24" aria-label="Done"><path d="M4 13l5 5L20 6"/></svg></article>`;
      }
      const needQR = S.qrRequired && !(p.scanned || {})[t.station];
      const ways = t.ways.map((w, wi) => {
        const info = ENGINE.wayInfo(w);
        const h = info.code ? ENGINE.helpInfo(info.code) : null;
        const defaultPrice = h && h.price ? (h.price.m || 0) : 0;
        const hs = info.code ? ENGINE.helpersFor(S, p, info.code, t.id) : [];
        const sigCount = info.code === "sign2" ? ((p.signers || {})[t.id] || []).length : 0;
        const combinedPay = defaultPrice ? ENGINE.sum(info.pay, { m: defaultPrice }) : info.pay;
        const ok = info.code ? (hs.length > 0 && p.m.m >= defaultPrice + (info.pay.m || 0) && K.every(k => k === "m" || p.m[k] >= (info.pay[k] || 0))) : ENGINE.can(p, info.pay);
        const costText = info.code === "sign2"
          ? `Needs 2 players with different personas to sign (${sigCount}/2)${Object.keys(info.get).length ? ` · ${fmtDelta(info.get)}` : ""}`
          : info.code === "chip"
            ? `${fmtDelta(info.base)} · Helper chips in ₹1`
            : info.code
              ? `${info.pay.m && defaultPrice ? `<span class="down">−₹${info.pay.m + defaultPrice} in all</span> (₹${info.pay.m} for the order, ₹${defaultPrice} to ${P[h.by].name})${Object.keys(info.get).length ? ` · ${fmtDelta(info.get)}` : ""}` : `${Object.keys(info.base).length ? `${fmtDelta(info.base)} · ` : ""}${defaultPrice ? `Pay ₹${defaultPrice} to ${P[h.by].name}` : `Favour from ${P[h.by].name}`}`}`
              : fmtDelta(info.base);
        const disabled = !!why || !!lock || !ok;
        const lbl = info.code ? (info.code === "sign2" ? `Ask (${sigCount}/2)` : "Ask") : "Do it";
        const miss = !lock && !ok ? (info.code && !hs.length ? `<small class="need">No ${info.code === "sign2" ? "other persona" : info.code === "chip" ? "other player" : P[h.by].name} available</small>` : `<small class="need">Needs ${ENGINE.short(p, combinedPay)}${S.round === R.rounds && K.some(k => combinedPay[k] && p.m[k] < combinedPay[k] && !info.get[k]) ? `, or ${ENGINE.short(p, Object.fromEntries(K.map(k => [k, combinedPay[k] && p.m[k] < combinedPay[k] ? combinedPay[k] + 1 : 0])))} to stay above 0` : ""}</small>`) : "";
        const after = k => p.m[k] - (combinedPay[k] || 0) + (info.get[k] || 0), empty = S.round === R.rounds && !disabled ? K.filter(k => combinedPay[k] && after(k) <= 0) : [];
        const warn = empty.length ? `<small class="need"><b>Leaves ${list(empty.map(k => M[k]))} at 0. You won't finish unless you get more.</b></small>` : "";
        return `<div class="way ${info.code ? "help-way" : ""}"><div><b>${esc(plain(info.label))}</b><small>${costText}</small>${miss}${warn}</div>${btn(lbl, info.code ? { a: "askopen", kind: "task", task: t.id, way: wi } : { a: "tick", task: t.id, way: wi }, info.code ? "helpbtn" : "", disabled)}</div>`;
      }).join("");
      return `<article class="tcard ${lock ? "locked" : ""} ${t.goal ? "is-goal" : t.duty ? "is-duty" : t.stretch ? "is-stretch" : ""}">
        <div class="tmeta">${badge}${when}${st}</div>
        <h3>${your(t.name)}</h3>
        ${lock ? `<p class="lock-msg">${lock}${needQR && !ENGINE.taskLocked(S, p, t, true) ? `<br>${btn(`Can't scan? Unlock ${t.station}`, { a: "scan", station: t.station }, "tiny")}` : ""}</p>` : ""}
        <div class="ways">${ways}</div>
      </article>`;
    };
    return `<section class="tasks">${open.map(renderTask).join("")}${done.length ? `<details><summary>Completed today (${done.length})</summary>${done.map(renderTask).join("")}</details>` : ""}</section>`;
  }

  function offerCard(p) {
    const o = ENGINE.alive(S).filter(q => q.id !== p.id), g = ui.give || {};
    return `<section class="offer"><h3>How you can help others <small>no action</small></h3><p>${P[p.persona].helps}. A request from someone's Life card can cost something different. The request will show it.</p>
      <details ${g.to ? "open" : ""}><summary>Give someone ₹ or Time</summary>
        <div class="choose">${o.map(q => btn(`${dot(q.persona)}${who(q)}`, { a: "giveto", to: q.id }, g.to === q.id ? "on" : "")).join("")}</div>
        ${g.to ? `<div class="choose">${[1, 2, 3].map(n => btn(`Give ₹${n}`, { a: "give", k: "m", n }, "", p.m.m < n)).join("")}${[1, 2].map(n => btn(`Give ${n} Time`, { a: "give", k: "t", n }, "", p.m.t < n)).join("")}</div>` : ""}
      </details></section>`;
  }

  function diarySection(p, title) {
    const diary = p.diary.length
      ? `<ol class="diary-list">${p.diary.map(d => `<li><span class="rtag">${roundName(d.r)}</span><p><b>${esc(d.name)}:</b> “${esc(d.text)}”</p></li>`).join("")}</ol>`
      : `<p class="note">No diary lines yet. Each task you complete writes a line.</p>`;
    const log = `<details class="log"><summary>Every meter change (${p.log.length})</summary><ul>${p.log.slice().reverse().map(l => `<li><span>${l.r ? roundName(l.r) : "Start"} · ${esc(plain(l.why))}</span><span>${effect(l.d)}</span></li>`).join("") || "<li>Nothing yet</li>"}</ul></details>`;
    return `<section class="diary-sec"><h3>${title}</h3>${diary}${log}</section>`;
  }

  function incoming(p) {
    const x = Object.values(S.asks).find(a => a.to === p.id && a.status === "open"); if (!x || S.phase !== "act") return "";
    if (ui.seen !== x.id) { ui.seen = x.id; ui.seenAt = Date.now(); setTimeout(draw, 620); buzz(); }
    const early = Date.now() - ui.seenAt < 600;
    if (ui.ask) return "";
    const queue = Object.values(S.asks).filter(a => a.to === p.id && a.status === "open").length - 1;
    const q = S.players[x.from], tm = ENGINE.terms(S, x), ok = ENGINE.can(p, tm.pay);
    const t = x.kind === "task" ? ENGINE.taskOf(q, x.task) : null;
    const c = x.kind === "life" ? ENGINE.lifeCard(q) : null;
    const what = c ? `Life card: ${c.n}` : "help";
    const canHaggle = ok && x.kind === "task" && !["sign2", "chip"].includes(x.code) && q.m.m > x.price;
    return `<aside class="sheet" style="--p:${P[q.persona].colour}" role="dialog" aria-label="Request">${queue ? `<p class="note">${queue} more waiting after this one.</p>` : ""}
      <h2>${who(q)} asks${t ? ` you to ${t.id === "pickup" ? "do the school pick-up" : { delivery: "deliver food", household: "help at their home", form: "fill in an online form", referral: "write a referral", sign2: "sign an appeal", chip: "chip in ₹1" }[x.code]}` : ` you to ${(DATA.lifeAsk || {})[c.n] || "help"}`}</h2>${t ? `<p class="note">For “${esc(t.name)}”</p>` : ""}${c ? `<p class="note">Their Life card: “${c.n}”. ${c.x}</p>` : ""}
      <p class="note">This request closes if you don't answer in ${R.askSeconds} seconds. Helping uses <b>none</b> of your actions.</p>
      <ul class="deal">
        <li>You get <b>${x.price ? `₹${x.price}` : "Nothing, it's a favour"}</b></li>
        <li>You pay <b>${K.some(k => tm.pay[k]) ? amt(tm.pay) : "nothing"}</b></li>
      </ul>
      ${ok ? "" : `<p class="need">You need ${ENGINE.short(p, tm.pay)}.</p>`}
      ${canHaggle ? `<div class="askmore"><span>${x.price ? "Want more? Ask for" : "Want to be paid? Ask for"}</span>${[1, 2, 3].map(i => x.price + i).filter(n => n <= q.m.m).map(n => btn(`₹${n}`, { a: "answer", id: x.id, want: n }, "", early)).join("")}</div>` : ""}
      <div class="two">${btn(ok ? "Say no" : "I can't right now", { a: "answer", id: x.id }, ok ? "" : "main", early)}${ok ? btn("Agree", { a: "answer", id: x.id, yes: 1 }, "main", early) : ""}</div></aside>`;
  }

  function askSheet(p) {
    const a = ui.ask; if (!a) return "";
    let folk = [], title = "", showPrice = false, defaultPrice = 0, note = "", baseMoney = 0;
    if (a.kind === "task") {
      const t = ENGINE.taskOf(p, a.task), w = ENGINE.wayInfo(t.ways[a.way]), h = ENGINE.helpInfo(w.code);
      folk = ENGINE.helpersFor(S, p, w.code, t.id);
      title = `${t.name}: ${plain(w.label)}`;
      defaultPrice = h && h.price ? (h.price.m || 0) : 0;
      baseMoney = w.pay.m || 0;
      showPrice = !["sign2", "chip"].includes(w.code);
      note = w.code === "sign2" ? "Two players with different personas have to sign. Ask one at a time. It costs them nothing." : w.code === "chip" ? `You pay ₹${baseMoney}; they chip in ₹1.` : `This costs ${P[h.by].name} ${K.some(k => h.cost[k]) ? amt(h.cost) : "nothing"}. ${defaultPrice ? `The usual price is ₹${defaultPrice}` : "It's usually a free favour"}.${baseMoney ? ` You also pay ₹${baseMoney} for the order itself.` : ""}`;
    } else if (a.kind === "life") {
      const c = ENGINE.lifeCard(p);
      folk = ENGINE.alive(S).filter(q => q.id !== p.id && c.ask.who.includes(q.persona) && !p.life.signed.includes(q.persona));
      title = plain(c.ask.l);
    }
    const to = folk.some(q => q.id === a.to) ? a.to : folk.length === 1 ? folk[0].id : null; a.to = to;
    const maxPay = Math.max(0, p.m.m - baseMoney);
    const priceChoices = showPrice ? [...new Set([0, defaultPrice, defaultPrice + 1, 1, 2, 3, 4].filter(n => n >= 0 && n <= maxPay))].sort((x, y) => x - y) : [];
    return `<aside class="sheet" role="dialog" aria-label="Ask for help">
      <h2>${esc(title)}</h2><p class="note">${note}</p>
      <fieldset><legend>Who are you asking?</legend><div class="choose">${folk.map(q => btn(`${dot(q.persona)}${who(q)}`, { a: "to", to: q.id }, to === q.id ? "on" : "")).join("") || "Nobody available right now."}</div></fieldset>
      ${showPrice ? `<fieldset><legend>Tap an offer to send your request (usually ${defaultPrice ? `₹${defaultPrice}` : "free"})</legend><div class="prices">${priceChoices.map(n => btn(n ? `Offer ₹${n}` : "Ask for free", { a: "asksend", price: n }, n === defaultPrice ? "main" : "", !to)).join("")}</div></fieldset>` : ""}
      <div class="two">${btn("Cancel", { a: "askclose" })}${showPrice ? "" : btn("Send request", { a: "asksend" }, "main", !to)}</div></aside>`;
  }

  function myEnd(p) {
    const o = ENGINE.outcome(p), c = P[p.persona];
    const reasons = [];
    if (o.missedGoals.length) reasons.push(`Missed goal${o.missedGoals.length > 1 ? "s" : ""}: ${list(o.missedGoals.map(t => your(t.name)))}`);
    if (o.zero.length) reasons.push(`${list(o.zero.map(k => M[k]))} at 0 when Night ended`);
    return `<section class="end-banner ${o.finished ? "ok" : "miss"}">
      <h2>${o.finished ? `You finished ${c.name}'s day` : `You didn't finish ${c.name}'s day`}</h2>
      <p class="lead">${o.finished ? "All goals done, and every meter above 0 when Night ended." : reasons.join(" · ")}</p>
      <ul class="sumlist">
        <li><span>Goals done</span><b>${o.goalsDone} of ${o.goalTotal}</b></li>
        <li><span>Stretch goal (${esc(your(o.stretchName))})</span><b>${o.stretchDone ? "Done" : "Not done"}</b></li>
        <li><span>Requests you helped with</span><b>${o.gave}</b></li>${p.gifts ? `<li><span>You gave other players</span><b>${gifts(p)}</b></li>` : ""}
        <li><span>Tasks completed</span><b>${o.tasksDone} of ${o.totalTasks}</b></li>
        ${o.dutiesMissed.length ? `<li><span>Duties not done</span><b class="down">${list(o.dutiesMissed.map(t => t.name))}</b></li>` : ""}
        ${p.loan ? `<li><span>Loan taken</span><b>In ${roundName(p.loan.round)}</b></li>` : ""}
      </ul>
    </section>${diarySection(p, "Your day's diary")}`;
  }

  /* big screen / host */
  const TALK = [
    "Who had the hardest Morning? What did they have to skip?",
    "Who gained from the Policy vote, and who paid for it?",
    "Who asked for help? Who helped, and what did they get for it?"
  ];
  function meanwhile() {
    const L = ENGINE.alive(S), now = S.trades.filter(t => t.round === S.round);
    const yes = now.filter(t => t.status === "yes").length;
    const all = L.map(p => {
      const own = p.diary.filter(x => x.r === S.round && !x.help).slice(-1)[0], help = p.diary.filter(x => x.r === S.round && x.help);
      return `<li style="--p:${P[p.persona].colour}">${L.length <= 4 ? STORYUI.face(p.persona, 64) : ""}<h3>${esc(p.name)} <small>${P[p.persona].name}</small></h3>${own ? `<p>“${esc(own.text)}”</p>` : help.length ? "" : `<p class="note">Did no tasks this round.</p>`}${help.slice(0, 3).map(d => `<p class="helped">${esc(d.text)}</p>`).join("")}${help.length > 3 ? `<p class="helped">And ${help.length - 3} more.</p>` : ""}</li>`;
    });
    return `<div class="mw"><h2>${roundName(S.round)} is over</h2>
      <p class="lead">${yes ? `Players helped each other ${yes === 1 ? "once" : `${yes} times`} this round.` : "No requests for help were agreed this round."}</p>
      <ul class="four ${L.length > 4 ? "many" : ""}">${all.join("")}</ul>
      <p class="ask">${TALK[(S.round - 1) % TALK.length]}</p></div>`;
  }

  const steps = { lobby: ["Start the game", "next"], between: ["Next round", "next"], news: ["Start the round", "go"], act: ["End the round now", "bell"] };
  const going = () => ENGINE.alive(S).filter(p => !p.bot && (canAct(p) || (p.life && !p.life.done)));
  const unvoted = () => ENGINE.alive(S).filter(p => !p.bot && !(p.id in S.vote.by));
  const uneven = () => { const n = k => ENGINE.alive(S).filter(p => p.persona === k).length, none = DATA.order.filter(k => !n(k)), many = DATA.order.filter(k => n(k) > 1); return none.length && many.length ? `Nobody is ${list(none.map(k => P[k].name)).replace(" and ", " or ")}, but there are ${n(many[0])} ${P[many[0]].name}s. Ask one to tap "Change persona".` : ""; };
  const names = ps => list(ps.map(p => p.id === me && mode === "solo" ? "You" : esc(p.name)));
  const verb = (ps, many, one) => ps.length > 1 || (ps[0] && ps[0].id === me && mode === "solo") ? many : one;

  function controls() {
    if (S.phase === "end") {
      const i = S.slide || 0;
      return `<nav class="ctrl">${btn("Back", { h: "reveal", i: i - 1 }, "", !i)}<span>${i + 1} of ${SLIDES().length}</span>${btn("Next", { h: "reveal", i: i + 1 }, "main", i >= SLIDES().length - 1)}${i >= SLIDES().length - 1 ? btn(ui.sure === "again" ? "Start a new game?" : "Play again, same people", { h: "again" }, ui.sure === "again" ? "sure main" : "") + (ui.sure ? btn("Cancel", { a: "unsure" }) : "") : ""}</nav>`;
    }
    if (S.phase === "vote") {
      return `<nav class="ctrl">${hosting() && S.vote.win === undefined && (mode === "host" || ui.sure === "count") ? `<p class="sayit ${ui.sure ? "warn" : ""}">${ui.sure === "count" ? `${names(unvoted())} ${verb(unvoted(), "haven't", "hasn't")} voted yet.` : "Ask two people who disagree to explain why."}</p>` : ""}${S.vote.win === undefined ? btn(ui.sure === "count" ? "Count anyway" : "Count the votes", { h: "count" }, ui.sure === "count" ? "main sure" : "main", !Object.keys(S.vote.by).length) + (ui.sure === "count" ? btn("Cancel", { a: "unsure" }) : "") : btn("Continue", { h: "close" }, "main")}</nav>`;
    }
    if (mode === "solo" && S.phase === "lobby") return "";
    const peoplePanel = ui.people ? `<div class="people"><h3>People in the game</h3><ul>${ENGINE.alive(S).map(p => `<li>${dot(p.persona)}<span>${who(p)}</span>${btn(ui.out === p.id ? "Tap again to remove" : "Remove", { a: "out", to: p.id })}</li>`).join("") || "<li>Nobody yet</li>"}</ul><p>Rejoin code: <b>${code}</b>. Host takeover: type ${code} and tap "Host from here".</p></div>` : "";
    const qrPanel = ui.qrSheet && S.qrRequired ? `<div class="people qr-signs"><h3>Station QR signs (print or display)</h3><div class="qr-grid">${DATA.stations.map(st => { const url = location.href.split("#")[0] + "#" + code + "-station-" + encodeURIComponent(st); return `<div class="qr-card">${qr(url)}<b>${st}</b></div>`; }).join("")}</div></div>` : "";
    const more = mode === "host" ? btn(ui.people ? "Close" : "People", { a: "people" }) + (S.qrRequired ? btn(ui.qrSheet ? "Hide signs" : "Station signs", { a: "qrsheet" }) : "") : "";
    const SAY = {
      lobby: "Hand out persona cards and day sheets, if you printed them. The game has 4 rounds, with 2 actions each.",
      news: "Read the City card aloud, then what it does to each persona.",
      act: idle ? `Everyone is done. The round ends in ${Math.max(1, RING - idle)} seconds.` : "The round ends by itself when everyone is done or time is up.",
      between: "Discuss the question for a minute or two. If you're using paper day sheets, everyone writes a line now."
    };
    if (S.phase === "act" && ui.sure === "bell") SAY.act = `${names(going())} ${verb(going(), "are", "is")} still playing this round.`;
    if (mode === "solo") { for (const k of ["lobby", "news", "between"]) delete SAY[k]; if (S.phase === "act" && !idle && ui.sure !== "bell") SAY.act = "The round ends by itself when everyone is done or time is up."; }
    if (S.phase === "lobby" && uneven()) SAY.lobby = uneven();
    const [l, a] = steps[S.phase], sure = (ui.sure === a && a === "bell") || (S.phase === "lobby" && ui.sure === "next");
    const n = ENGINE.alive(S).length;
    return `<nav class="ctrl">${peoplePanel}${qrPanel}${SAY[S.phase] ? `<p class="sayit ${ui.sure ? "warn" : ""}">${SAY[S.phase]}</p>` : ""}
      ${S.phase === "lobby" && mode === "host" ? `<label>Minutes/round <select id="mins">${[4, 5, 6, 7, 8, 10].map(x => `<option ${x === S.minutes ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="qrmode"><input type="checkbox" id="qrmode" ${S.qrRequired ? "checked" : ""}> Use station signs (players scan them to unlock tasks)</label>` : ""}
      ${btn(sure ? (a !== "bell" ? "Start anyway" : "End it anyway") : l, { h: a }, sure ? "main sure" : "main", S.phase === "lobby" && n < 2)}${ui.sure ? btn("Cancel", { a: "unsure" }) : more}</nav>`;
  }

  function big() {
    if (!S || !S.made) return `<main class="plain"><h1>Opening the game</h1></main>`;
    if (mode === "host" && S.host !== hostId) return `<main class="plain"><h1>Hosting has moved</h1><p>Game ${code} is now run from another screen.</p>${btn("Host from here again", { a: "boss" })}</main>`;
    const L = ENGINE.alive(S); let b = "";
    if (S.phase === "lobby") {
      const url = location.href.split("#")[0] + "#" + code;
      b = `<div class="lobby">${mode !== "solo" ? `<div class="qr">${qr(url)}<p>Scan to join, or go to<br><b>${esc(url.replace(/^https?:\/\//, "").split("#")[0])}</b><br>and type</p><strong class="code">${code}</strong></div>` : ""}<div class="roster"><h2>${L.length} ${L.length === 1 ? "player" : "players"} joined</h2>${DATA.order.map(k => `<div style="--p:${P[k].colour}"><h3>${P[k].name} <small>${role(k)}</small></h3><p>${L.filter(p => p.persona === k).map(p => `<span>${esc(p.name)}${mode === "host" ? btn("Remove", { h: "remove", who: p.id }, "x") : ""}</span>`).join("") || "Nobody yet"}</p></div>`).join("")}<p class="note">Best with 4, 8, 12 or 20 players. You need at least one of each persona for every kind of help.</p></div></div>`;
    }
    if (S.phase === "news") b = cityCard(true);
    if (S.phase === "between") b = meanwhile();
    if (S.phase === "act") b = board(L);
    if (S.phase === "vote") b = voteCards(true);
    if (S.phase === "end") { const L = SLIDES(); b = L[Math.min(S.slide || 0, L.length - 1)](); }
    return `<div class="bigscreen"><header class="strip"><h1>A Day in Bengaluru</h1><span>${mode !== "solo" && S.phase !== "lobby" && S.phase !== "end" ? `<b class="joincode">Code ${code}</b> ` : ""}${S.phase === "end" ? "Results" : S.round ? `Round ${S.round} of ${R.rounds}: ${roundSpan(S.round)}` : "Not started yet"}</span></header><main>${b}</main></div>`;
  }

  function feedLine(f) {
    const p = S.players[f.p], q = S.players[f.q], n = x => `<b>${esc(x.name)}</b>`;
    if (f.k === "task") return `“${esc(f.diary)}” <small>(${esc(p.name)})</small>`;
    if (f.k === "trade") return `${n(p)} used a trade: ${esc(f.label)}.`;
    if (f.k === "deal") return `${n(p)} got help from ${n(q)}: ${esc(f.name)}${f.price ? ` (₹${f.price})` : " (favour)"}.`;
    if (f.k === "sign") return `${n(q)} signed ${n(p)}'s appeal (${f.count}/2).`;
    if (f.k === "life") return `${n(q)} helped ${n(p)} with a Life card.`;
    if (f.k === "gift") return `${n(p)} gave ${n(q)} ${f.m === "m" ? `₹${f.n}` : `${f.n} Time`}.`;
    if (f.k === "more") return `${n(q)} wants ₹${f.price} to help ${n(p)}.`;
    if (f.k === "cant") return "Someone asked for help, but the other player couldn't afford to help.";
    if (f.k === "loan") return `${n(p)} took a loan.`;
    if (f.k === "scan") return `${n(p)} scanned the ${esc(f.station)} sign.`;
    return "Someone asked for help and was told no.";
  }

  const COULD = { tanya: "write a referral", shantha: "help at home or do a school pick-up", kavya: "fill in an online form", manju: "deliver food or a parcel" };
  function board(L) {
    const want = {};
    for (const p of L) if (!p.enough && p.acts < R.actionsPerRound) {
      for (const t of P[p.persona].tasks) {
        if (ENGINE.taskLocked(S, p, t)) continue;
        for (const w of t.ways) {
          const code_ = w[3]; if (!code_) continue;
          const h = ENGINE.helpInfo(code_);
          if (h && h.by && h.by !== "any" && !ENGINE.busy(S, p)) (want[h.by] = want[h.by] || new Set()).add(p.name);
        }
      }
    }
    const state = p => {
      const w = ENGINE.busy(S, p), z = K.filter(k => p.m[k] === 0);
      return p.life && !p.life.done ? `Life card: "${ENGINE.lifeCard(p).n}"` : w ? `Waiting for ${esc(S.players[w.to].name)}` : p.enough || p.acts >= R.actionsPerRound ? "Done" : !canAct(p) ? "No more tasks" : z.length ? `${list(z.map(k => M[k]))} at 0` : "Playing";
    };
    const c = DATA.city[S.city], feed = S.feed.filter(f => f.r === S.round).slice(-8).reverse(), small = L.length > 12;
    const now = `<section class="now"><div class="clock">${clock()}</div><p class="today"><b>${c.n}.</b> ${c.x}</p>${R.tanyaCalls.includes(S.round) ? `<p class="law">Late calls: Tanya loses 1 Energy when this round ends.</p>` : ""}${S.qrRequired ? `<p class="law">Scan a station's QR sign to unlock its tasks.</p>` : ""}</section>`;
    const people = `<section class="who"><h2>Who's doing what</h2><ul class="${small ? "small" : ""}">${L.map(p => `<li style="--p:${P[p.persona].colour}">${small ? "" : STORYUI.face(p.persona, 48)}<span><b>${esc(p.name)}</b><small>${P[p.persona].name}: ${state(p)}</small></span><span class="st"><i class="acts">${[0, 1].map(i => `<u class="${i < p.acts ? "f" : ""}"></u>`).join("")}</i></span></li>`).join("")}</ul></section>`;
    const news = `<section class="feed"><h2>Just happened</h2><ul>${feed.map(f => `<li class="${f.k}">${feedLine(f)}</li>`).join("") || "<li>Nothing yet.</li>"}</ul></section>`;
    const wanted = `<section class="want"><h2>Who can help</h2>${DATA.order.filter(k => want[k]).map(k => { const here = L.filter(p => p.persona === k), n = [...want[k]]; return `<p style="--p:${P[k].colour}"><b>${here.length ? list(here.map(p => esc(p.name))) : "A " + P[k].name}</b> <span>can ${COULD[k]}. ${list(n.map(esc))} ${n.length > 1 ? "have tasks that need" : "has a task that needs"} this.</span></p>`; }).join("") || "<p>Nobody right now.</p>"}${Object.keys(want).length ? `<p class="note tip">These are not requests yet. Ask out loud, then send the request from your phone.</p>` : ""}</section>`;
    return `<div class="board"><div>${now}${wanted}</div><div class="two-up">${people}${news}</div></div>`;
  }

  const by = k => ENGINE.alive(S).filter(p => p.persona === k);
  const here = () => DATA.order.filter(k => by(k).length);

  // everyone's day, four to a page, one of each persona first
  function galleryPages() {
    const rank = p => by(p.persona).indexOf(p), L = ENGINE.alive(S).sort((a, b) => rank(a) - rank(b) || DATA.order.indexOf(a.persona) - DATA.order.indexOf(b.persona)), out = [];
    for (let i = 0; i < L.length; i += 4) out.push(L.slice(i, i + 4));
    return out.map((page, i) => () => `<section class="slide">
      <h2>Gallery walk${out.length > 1 ? `: ${i + 1} of ${out.length}` : ""}</h2>
      <p class="ask">${i ? "Which of these days would you find hardest?" : "What surprised you about someone else's day?"}</p>
      <div class="compare">${page.map(q => `<div class="diary-col" style="--p:${P[q.persona].colour}"><h3>${esc(q.name)} · ${P[q.persona].name}</h3><ol class="diary-list compact">${q.diary.map(d => `<li class="${d.help ? "helped" : ""}"><span class="rtag">${roundName(d.r)}</span>${d.help ? esc(d.text) : `“${esc(d.text)}”`}</li>`).join("") || "<li>No tasks done.</li>"}</ol></div>`).join("")}</div>
      <p class="note">Lines with a dashed edge show help they gave. If you used paper day sheets, pin them up side by side.</p>
    </section>`);
  }
  const SLIDES = () => [
    () => {
      const all = ENGINE.alive(S).map(p => ({ p, o: ENGINE.outcome(p) }));
      const winners = all.filter(x => x.o.finished).sort((a, b) => (b.o.stretchDone - a.o.stretchDone) || (b.o.gave - a.o.gave));
      const others = all.filter(x => !x.o.finished);
      return `<section class="slide">
        <p>${winners.length === 1 ? "Finished their day" : winners.length ? "Everyone who finished their day wins together" : "To finish, you need all your goals done and every meter above 0 when Night ends"}</p>
        <h2 class="win">${winners.length ? list(winners.map(x => esc(x.p.name))) : "Nobody finished their day"}</h2>
        ${winners.length ? `<ul class="rows">${winners.map(x => `<li>${dot(x.p.persona)}<span class="who">${P[x.p.persona].name}</span><span><b>${esc(x.p.name)}</b> · ${x.o.stretchDone ? "Stretch goal done · " : ""}helped with ${x.o.gave} request${x.o.gave === 1 ? "" : "s"}${x.p.gifts ? `, gave others ${gifts(x.p)}` : ""}</span></li>`).join("")}</ul>` : ""}
        ${others.length ? `<h3>Didn't finish</h3><ul class="rows">${others.map(x => `<li>${dot(x.p.persona)}<span class="who">${P[x.p.persona].name}</span><span><b>${esc(x.p.name)}</b> · ${[x.o.missedGoals.length ? `missed ${x.o.missedGoals.length} goal${x.o.missedGoals.length > 1 ? "s" : ""}` : "", x.o.zero.length ? `${list(x.o.zero.map(k => M[k]))} at 0` : ""].filter(Boolean).join(", ")}</span></li>`).join("")}</ul>` : ""}
        <p class="ask">${winners.length > 1 ? "If you want one winner, break ties by stretch goal first, then by how many requests each person helped with." : "What made the day hard to finish?"}</p>
      </section>`;
    },
    () => `<section class="slide">
      <h2>Who got to do anything for themselves today?</h2>
      <p class="lead">This shows each persona's stretch goal: something they want for themselves.</p>
      <div class="compare">${here().map(k => {
        const a = by(k), done = a.filter(p => ENGINE.outcome(p).stretchDone).length, st = P[k].tasks.find(t => t.stretch);
        return `<div class="stretch-col" style="--p:${P[k].colour}"><h3>${P[k].name}</h3><p class="bigfrac">${done}/${a.length}</p><p>${st.name}</p><div class="bar"><i style="width:${Math.round(done / a.length * 100)}%"></i></div></div>`;
      }).join("")}</div>
      <p class="ask">${(n => n === 0 ? "What stopped you from reaching your stretch goal?" : n === ENGINE.alive(S).length ? "What did it take to reach your stretch goal?" : "Why did some people reach their stretch goal and others not?")(ENGINE.alive(S).filter(p => ENGINE.outcome(p).stretchDone).length)}</p>
    </section>`,
    ...galleryPages(),
    () => {
      const T = S.trades;
      return `<section class="slide">
        <h2>Loans, meters at 0 and help given</h2>
        <ul class="rows">${here().map(k => {
          const a = by(k), ln = a.filter(p => p.loan).length, gave = a.reduce((s, p) => s + p.gave, 0);
          const zeros = K.filter(m => a.some(p => p.m[m] === 0)).map(m => a.length > 1 ? `${M[m]} at 0 (${a.filter(p => p.m[m] === 0).length} of ${a.length})` : `${M[m]} at 0`);
          const paid = T.filter(t => S.players[t.to].persona === k && t.status === "yes" && t.price);
          return `<li>${dot(k)}<span class="who">${P[k].name}</span><span><b>${zeros.length ? list(zeros) : "No meter at 0"}</b><small>${ln ? (a.length > 1 ? `${ln} of ${a.length} took a loan` : "Took a loan") : "No loan"} · helped with ${gave} request${gave === 1 ? "" : "s"}${paid.length ? ` · was paid for ${paid.length} of them, ₹${paid.reduce((s, t) => s + t.price, 0)} in total` : ""}</small></span></li>`;
        }).join("")}</ul>
        <p class="ask">${ENGINE.alive(S).some(p => p.loan) ? "Who needed a loan, and why?" : "Nobody took a loan. What did you do instead?"} Who helped the most, and what did it cost them?</p>
      </section>`;
    },
    () => `<section class="slide">
      <h2>One rule you would change for Bengaluru</h2>
      <p class="lead">Write it down, and write who should pay for it.</p>
      <ul class="plainlist">
        <li>Who did the Policy vote help, and who paid for it?</li>
        <li>Who did you depend on to get through your day?</li>
        <li>What would have to change for everyone to reach their stretch goal?</li>
      </ul>
      <p class="note">A short game simplifies real lives. If something here doesn't match your experience, please tell us.</p>
      ${btn("Copy results for the team", { a: "copy" })}<p class="note" id="copied"></p>
    </section>`
  ];

  const csv = () => [
    ["player", "persona", "finished", "goals_done", "goal_total", "stretch_done", "tasks_done", "time", "money", "energy", "safety", "first_out", "loan", "helped", "got_help", "refused", "trades_used"].join(","),
    ...ENGINE.alive(S).map((p, i) => {
      const o = ENGINE.outcome(p);
      return [i + 1, P[p.persona].name, o.finished ? 1 : 0, o.goalsDone, o.goalTotal, o.stretchDone ? 1 : 0, o.tasksDone, ...K.map(k => p.m[k]), p.firstDry ? M[p.firstDry.k] : "", p.loan ? 1 : 0, o.gave, o.got, p.refused, p.tradesUsed || 0].join(",");
    }),
    "", "round,asked_by,asked,for,price,status",
    ...S.trades.map(t => [t.round, P[S.players[t.from].persona].name, P[S.players[t.to].persona].name, t.kind === "task" ? t.task : t.kind, t.price, t.status].join(",")),
    "", "vote_won,votes",
    ...S.votes.map(v => `"${DATA.policy[v.win].n}",${Math.max(...v.tally)}`)
  ].join("\n");

  /* home */
  let tale = null;
  const home = () => `<div class="home"><div class="poster">${$("#poster").innerHTML}</div><main><h1>A Day in Bengaluru</h1><p class="lead">Live one day in Bengaluru as one of four people. Finish your goals and end the day with no meter at 0.</p>${NET.ready() ? `<section class="room"><h2>Play together in a room</h2><p>Type the code shown on the big screen. If you're the host, open this page on a laptop or projector.</p><form id="code"><label for="c">Game code</label><div class="two"><input id="c" maxlength="4" autocapitalize="characters" autocomplete="off" required><button class="main">Join</button></div></form><div class="choose">${btn("Host a game", { a: "host" })}${btn("Practise with computer players", { a: "solo", k: "tanya" })}</div><div class="choose solo-pick"><small>Practise as:</small>${DATA.order.map(k => btn(P[k].name, { a: "solo", k }, "tiny")).join("")}</div></section>` : ""}<section class="alone"><h2>Play alone as a story</h2><p>A story for one player, about 10 minutes. Choose a persona.</p><div class="picks">${DATA.order.map(k => `<button data-a="story" data-k="${k}" style="--p:${P[k].colour}">${STORYUI.face(k, 68)}<span><b>${P[k].name}</b>${P[k].role}</span></button>`).join("")}</div></section></main></div>`;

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
    let h = mode === "home" ? home() : mode === "moved" ? moved() : mode === "story" ? `<nav class="exit"><span>Solo story</span>${btn(ui.quit ? "Tap again to leave and lose your progress" : "Leave", { s: ui.quit || tale.beat.k === "end" || tale.beat.k === "open" ? "home" : "quit" })}</nav>` + STORYUI.screen(tale) : mode === "watch" ? big() : mode === "host" ? big() + (S && S.made && S.host === hostId ? controls() : "") : phone();
    if (mode === "solo" && S) h = `<div class="tabs">${btn("Your phone", { a: "view", v: "phone" }, view === "phone" ? "on" : "")}${btn("The room's big screen", { a: "view", v: "big" }, view === "big" ? "on" : "")}${btn("Leave", { a: "leave" })}</div>` + (view === "phone" ? phone() : big()) + controls();
    h = `<div>${mode !== "home" && S && S.build && S.build !== R.build ? `<p class="banner">This screen has a different version from the host's. ${btn("Refresh", { a: "reload" })}</p>` : ""}${msg || !online ? `<p class="banner" role="status">${msg || "Reconnecting. Your moves are saved."}</p>` : ""}</div>` + h;
    const t = document.createElement("template"); t.innerHTML = h;
    const A = [...app.childNodes], B = [...t.content.childNodes]; B.forEach((n, i) => A[i] ? morph(A[i], n) : app.append(n)); A.slice(B.length).forEach(n => n.remove());
  }
  const keep = () => { try { tale && tale.beat.k !== "end" ? sessionStorage.setItem("dib-tale3", JSON.stringify(tale)) : sessionStorage.removeItem("dib-tale3"); } catch {} };
  let down = null; const sig = b => b ? JSON.stringify(b.dataset) : "";
  document.addEventListener("pointerdown", e => { down = sig(e.target.closest("button")); }, true);
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled) return; if (e.detail && down !== null && down !== sig(b)) return; const d = b.dataset; msg = "";
    if (d.h) {
      if (d.h !== "reveal" && Date.now() - changedAt < 500) return;
      const unsure = { bell: () => hosting() && clock() !== "Time's up" && going().length, count: () => hosting() && unvoted().length, again: () => true, next: () => mode === "host" && S.phase === "lobby" && uneven() }[d.h];
      if (ui.sure !== d.h && unsure && unsure()) { ui.sure = d.h; clearTimeout(ui.sureT); ui.sureT = setTimeout(() => { ui.sure = null; draw(); }, 12000); return draw(); }
      clearTimeout(ui.sureT); ui.sure = null;
      host({ a: d.h, ...(d.h === "again" && { seed: Math.floor(Math.random() * 1e9) }), ...(d.i !== undefined && { i: +d.i }), ...(d.who && { who: d.who }) });
      if (d.h === "go") ui.tab = null;
      if (["go", "next", "bell", "reveal", "count", "close", "again"].includes(d.h)) scrollTo(0, 0);
      return;
    }
    if (d.s) {
      if (d.s === "quit") { ui.quit = true; setTimeout(() => { if (ui.quit) { ui.quit = false; draw(); } }, 4000); return draw(); }
      ui.quit = false;
      if (d.s === "home") { mode = "home"; tale = null; }
      else if (d.s === "next") { tale.flash = null; STORY.next(tale); }
      else if (d.s === "back") tale.out = null;
      else { const tr = d.s.startsWith("trade"); if (!tr) tale.flash = null; STORY.choose(tale, d.s); }
      keep(); draw(); if (!d.s.startsWith("trade")) scrollTo(0, 0); return;
    }
    const p = S && S.players[me];
    switch (d.a) {
      case "story": tale = STORY.start(d.k); mode = "story"; keep(); draw(); return scrollTo(0, 0);
      case "solo": return startSolo(d.k);
      case "host": return startHost();
      case "view": view = d.v; scrollTo(0, 0); return draw();
      case "leave": clearInterval(botTimer); mode = "home"; S = null; ui = {}; scrollTo(0, 0); return draw();
      case "intro": ui.intro = +d.i; return draw();
      case "tab": ui.tab = d.t; return draw();
      case "persona": return send({ a: "persona", persona: d.k });
      case "dry": return send({ a: "dry", k: d.k, loan: !!d.loan });
      case "vote": return send({ a: "vote", card: +d.card });
      case "life": return send({ a: "life", o: +d.o });
      case "scan": return send({ a: "scan", station: d.station });
      case "trade": return send({ a: "trade", i: +d.i });
      case "offer": return send({ a: "ask", kind: "task", to: d.to, task: d.task, way: +d.way, price: +d.price });
      case "drop": ui.drop = d.id; return draw();
      case "read": ui.read = true; return draw();
      case "unsure": ui.sure = null; clearTimeout(ui.sureT); return draw();
      case "reload": return location.reload();
      case "backhere": { const id = me; if (tabs) tabs.postMessage({ code, id }); sess.set("dib-claimed-" + code, "1"); return openRoom(code); }
      case "enough": return send({ a: "enough", on: !!d.on });
      case "afterok": ui.after = null; return draw();
      case "swap": ui.intro = 0; return send({ a: "swap", to: d.to });
      case "giveto": ui.give = { to: d.to }; return draw();
      case "give": { const to = ui.give.to; return send({ a: "give", to, k: d.k, n: +d.n }); }
      case "undo": ui.after = null; toast([`Undone: ${esc(plain((S.undo[me] || {}).undoes || "last move"))}.`]); return send({ a: "undo" });
      case "cancel": return send({ a: "cancel", id: d.id });
      case "tick": {
        if (Date.now() - tickAt < 400) return;
        tickAt = Date.now(); b.disabled = true;
        const t = ENGINE.taskOf(p, d.task), w = ENGINE.wayInfo(t.ways[+d.way]);
        ui.quiet = `${t.name}: ${w.label}`;
        ui.after = { task: d.task, way: +d.way, text: w.diary };
        return send({ a: "tick", task: d.task, way: +d.way });
      }
      case "askopen": ui.ask = { kind: d.kind, task: d.task, way: d.way !== undefined ? +d.way : undefined }; return draw();
      case "askclose": ui.ask = null; return draw();
      case "to": ui.ask.to = d.to; return draw();
      case "asksend": { const a = ui.ask; ui.ask = null; return send({ a: "ask", kind: a.kind, to: a.to, ...(a.task && { task: a.task, way: a.way, price: +(d.price || 0) }) }); }
      case "answer": { if (Date.now() - (ui.seenAt || 0) < 600) return; return send({ a: "answer", id: d.id, yes: !!d.yes, ...(d.want && { want: +d.want }) }); }
      case "seat": if (ui.seat !== d.to && !d.sure) { ui.seat = d.to; return draw(); } me = d.to; store.set("dib-me-" + code, me); sess.set("dib-me-" + code, me); sess.set("dib-claimed-" + code, "1"); ui = { pendingStation: ui.pendingStation }; lastLog = 0; claims = (S.players[me].claims || 0) + 1; return send({ a: "claim" });
      case "watch": history.replaceState(null, "", "#" + code + "-watch"); scrollTo(0, 0); return openRoom(code, false, true);
      case "boss": if (mode === "player" && !ui.boss) { ui.boss = true; setTimeout(() => { if (ui.boss) { ui.boss = false; draw(); } }, 5000); return draw(); }
        hostId = hostId || NET.uid(); store.set("dib-host-" + code, hostId); mode = "host"; ui = {}; history.replaceState(null, "", "#" + code + "-host"); scrollTo(0, 0); return host({ a: "takehost" });
      case "leaveroom": if (!ui.leave) { ui.leave = true; setTimeout(() => { if (ui.leave) { ui.leave = false; draw(); } }, 4000); return draw(); } ui = {}; return send({ a: "leave" });
      case "people": ui.people = !ui.people; ui.qrSheet = false; ui.out = null; return draw();
      case "qrsheet": ui.qrSheet = !ui.qrSheet; ui.people = false; return draw();
      case "out": if (ui.out !== d.to) { ui.out = d.to; return draw(); } ui.out = null; return host({ a: "remove", who: d.to });
      case "copy": navigator.clipboard.writeText(csv()).then(() => $("#copied").textContent = "Copied, without names. Paste it into a sheet.", () => $("#copied").textContent = "Couldn't copy from this browser.");
    }
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && ui.sure) { ui.sure = null; draw(); } });
  document.addEventListener("submit", e => { e.preventDefault(); if (e.target.id === "join") { const n = $("#name").value.trim(); if (n) { store.set("dib-name", n); send({ a: "join", name: n }); } } if (e.target.id === "code") openRoom($("#c").value); });
  document.addEventListener("change", e => {
    if (e.target.id === "mins") host({ a: "minutes", n: +e.target.value });
    if (e.target.id === "qrmode") host({ a: "qr", on: e.target.checked });
  });
  let awake = null; const stayAwake = async () => { if (mode !== "host" || document.hidden || (awake && !awake.released) || !navigator.wakeLock) return; try { awake = await navigator.wakeLock.request("screen"); } catch {} };
  document.addEventListener("click", stayAwake); document.addEventListener("visibilitychange", stayAwake);
  setInterval(() => {
    if (!room() || !S || S.phase !== "act" || !S.players[me]) return;
    const x = ENGINE.busy(S, S.players[me]);
    if (!x) { ui.mine = null; return; }
    if (!ui.mine || ui.mine.id !== x.id) ui.mine = { id: x.id, at: Date.now() };
    else if (Date.now() - ui.mine.at > R.askSeconds * 1000) { ui.mine = null; send({ a: "cancel", id: x.id, late: 1 }); }
  }, 1000);
  setInterval(() => {
    if (!hosting() || !S || S.host !== hostId || S.phase !== "act") { idle = 0; return; }
    const now = Date.now(), waitingOn = Object.values(S.asks).filter(x => x.status === "open");
    waitingOn.forEach(x => { seenAsk[x.id] = seenAsk[x.id] || now; if (now - seenAsk[x.id] > (R.askSeconds + 10) * 1000) { seenAsk[x.id] = now; host({ a: "expire", id: x.id }); } });
    const open = waitingOn.length > 0, L = ENGINE.alive(S), quiet = !open && !L.some(canAct) && !L.some(p => p.life && !p.life.done);
    const was = idle; idle = quiet ? idle + 1 : 0; if (idle !== was) draw();
    if (idle >= RING || (clock() === "Time's up" && ++late > 10)) { idle = 0; late = 0; host({ a: "bell" }); }
  }, 1000);
  setInterval(() => document.querySelectorAll(".clock").forEach(c => { const t = clock(); if (c.textContent !== t) c.textContent = t; }), 500);
  const route = () => {
    const ms = location.hash.match(/^#([A-Za-z]{4})-station-(.+)$/);
    if (ms && NET.ready()) {
      const st = decodeURIComponent(ms[2]);
      if (code === ms[1].toUpperCase() && mode === "player" && S && S.players[me]) {
        send({ a: "scan", station: st }); toast([`Scanned ${st}. Tasks here are unlocked.`]); history.replaceState(null, "", "#" + code); return;
      }
      openRoom(ms[1], false, false, st); return;
    }
    const m = location.hash.match(/^#([A-Za-z]{4})(-host|-watch)?$/);
    if (m && NET.ready() && !(m[1].toUpperCase() === code && mode !== "home")) openRoom(m[1], m[2] === "-host", m[2] === "-watch");
    else if (mode === "home") draw();
  };
  addEventListener("hashchange", route);
  if (!location.hash) try { const t = JSON.parse(sessionStorage.getItem("dib-tale3")); if (t && t.beat) { tale = t; mode = "story"; } } catch {}
  if (mode === "story") draw(); else route();
})();
