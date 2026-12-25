// Screens for "Live the day"
const STORYUI = (() => {
  const P = DATA.personas, K = ENGINE.K, M = DATA.meters, T = TALES;
  const SKY = [["#f08a4b", "#ffd9a3", 232, 74, "#fff1c4"], ["#4ea3dc", "#cdeafb", 250, 34, "#fff3b0"], ["#2f8fd6", "#a7daf8", 150, 22, "#fff3b0"], ["#5d9fce", "#fbdba2", 60, 44, "#ffe08a"], ["#4a3273", "#f0835a", 36, 92, "#ffc46b"], ["#0b1230", "#2a3566", 244, 40, "#f3efd8"]];
  // the cards say "a Kavya"; on screen they are people
  const byName = t => t.replace(/\b(a|an|any) (?=(Tanya|Shantha|Kavya|Manju)\b)/g, "");
  const your = t => t.replace(/\b(her|his) (daughter|parents|back)\b/g, "your $2");
  const low = t => { const x = your(t); return x[0].toLowerCase() + x.slice(1); };
  const plain = t => byName(t).replace("Get two different personas to sign your appeal", "Ask someone to back up your appeal").replace(" Every other Manju gains 1 Time too.", "");
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const amt = d => list(K.filter(k => d[k]).map(k => k === "m" ? `₹${Math.abs(d[k])}` : `${Math.abs(d[k])} ${M[k]}`));
  const has = d => K.some(k => d[k]);
  const btn = (h, id, cls = "", off) => `<button data-s="${id}" class="${cls}" ${off ? "disabled" : ""}>${h}</button>`;
  const dir = (d, s) => Object.fromEntries(K.filter(k => s * (d[k] || 0) > 0).map(k => [k, d[k]]));
  const change = d => [has(dir(d, 1)) ? `<b class="up">You gain ${amt(dir(d, 1))}</b>` : "", has(dir(d, -1)) ? `<b class="down">You lose ${amt(dir(d, -1))}</b>` : ""].filter(Boolean).join("<br>");

  const FACE = {
    tanya: `<path fill="#1d1412" d="M22 46c-2-22 8-34 22-34s24 12 22 34c-1 12-4 16-8 18H30c-4-2-7-6-8-18z"/><path fill="#b97a50" d="M38 50h12v16H38z"/><ellipse cx="44" cy="42" rx="14" ry="17" fill="#c98b5f"/><path fill="#1d1412" d="M29 40c1-14 10-19 22-16 6 3 8 9 8 16-5-2-9-6-11-10-4 5-11 9-19 10z"/><path fill="#1c4fa0" d="M14 88c1-18 12-24 24-25l6 6 6-6c12 1 23 7 24 25z"/><path fill="#fff" d="M38 63l6 6 6-6 3 4-9 12-9-12z"/>`,
    shantha: `<path fill="#171110" d="M27 42c-2-18 6-27 17-27s19 9 17 27l-4 8H31z"/><circle cx="62" cy="47" r="8" fill="#171110"/><path fill="#8d5a3a" d="M38 50h12v16H38z"/><ellipse cx="44" cy="42" rx="14" ry="17" fill="#9c6543"/><path fill="#171110" d="M29 38c2-13 8-17 15-17s13 4 15 17c-6-3-12-8-15-13-3 5-9 10-15 13z"/><path fill="#c2255c" d="M14 88c1-18 12-24 24-25 4 4 8 4 12 0 12 1 23 7 24 25z"/><path fill="#ffd43b" d="M50 63l8 2-26 23h-9z"/><circle cx="44" cy="33" r="1.7" fill="#c2255c"/>`,
    kavya: `<path fill="#1b1312" d="M25 44c-2-20 7-30 19-30s21 10 19 30v30h-9V50H34v24h-9z"/><path fill="#a66d48" d="M38 50h12v16H38z"/><ellipse cx="44" cy="42" rx="14" ry="17" fill="#b87b53"/><path fill="#1b1312" d="M30 40c0-14 6-19 14-19s14 5 14 19c-3-5-4-9-5-13-7 4-15 5-19 5-1 3-2 5-4 8z"/><path fill="#2b8a3e" d="M14 88c1-18 12-24 24-25 4 5 8 5 12 0 12 1 23 7 24 25z"/><path fill="#1b1312" opacity=".35" d="M26 66h5l-2 22h-5zM57 66h5l2 22h-5z"/><g fill="none" stroke="#1b1312" stroke-width="1.6"><circle cx="38" cy="42" r="5"/><circle cx="50" cy="42" r="5"/><path d="M43 42h2"/></g>`,
    manju: `<path fill="#935c39" d="M37 50h14v16H37z"/><ellipse cx="44" cy="42" rx="14.500" ry="17.500" fill="#a56a45"/><path fill="#d9480f" d="M24 38c0-17 9-26 20-26s20 9 20 26H24z"/><path fill="#a83509" d="M24 35h40v5H24z"/><path fill="#1a1211" d="M36 51c5-3 11-3 16 0-5 1.500-11 1.500-16 0z"/><path fill="#2b2d33" d="M12 88c1-18 13-24 25-25 4 4 10 4 14 0 12 1 24 7 25 25z"/><path fill="#ffd43b" d="M20 74h14v5H20zM54 74h14v5H54z"/>`
  };
  const eyes = k => k === "kavya" ? "" : "";
  const face = (k, n = 64) => `<svg class="face" width="${n}" height="${n}" viewBox="0 0 88 88" role="img" aria-label="${P[k].name}"><circle cx="44" cy="44" r="44" fill="${{ tanya: "#cfe0fb", shantha: "#fbd3e1", kavya: "#cdeed5", manju: "#ffdcc9" }[k]}"/><g clip-path="circle(44px at 44px 44px)">${FACE[k]}<g fill="#1a1211"><circle cx="38.500" cy="42" r="1.700"/><circle cx="49.500" cy="42" r="1.700"/></g><path d="M40 ${k === "manju" ? 55 : 50}q4 2.500 8 0" fill="none" stroke="#5b2c1c" stroke-width="1.700" stroke-linecap="round"/></g></svg>`;

  function scene(s) {
    const r = [0, 1, 4, 5][Math.max(0, s.round - 1)], [a, b, x, y, sun] = SKY[r], g = document.querySelector("#poster").content.querySelectorAll("svg > g")[DATA.order.indexOf(s.persona)], parts = [...g.children].filter((e, i) => i && !(e.tagName === "circle" && +e.getAttribute("r") > 40) && !/^M232 52/.test(e.getAttribute("d") || "")).map(e => e.outerHTML).join("");
    const night = r === 5 ? `<g fill="#fff">${[[20, 150], [66, 138], [118, 160], [180, 142], [300, 148], [-30, 142], [340, 170]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.500"/>`).join("")}</g>` : "";
    return `<div class="scene"><svg viewBox="-70 128 440 206" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path fill="url(#sky)" d="M-400 0h1100v360h-1100z"/>${night}<circle cx="${x + 60}" cy="${y + 124}" r="20" fill="${sun}"/><path fill="#16171b" d="M-400 300h1100v60h-1100z"/><g>${parts}</g>${r === 5 ? `<path fill="#0b1230" opacity=".34" d="M-400 0h1100v360h-1100z"/>` : r === 4 ? `<path fill="#4a3273" opacity=".16" d="M-400 0h1100v360h-1100z"/>` : ""}</svg><p>${s.round ? `<b>${DATA.rounds[s.round - 1][0]}</b> ${DATA.rounds[s.round - 1][1]}` : "<b>Start of the day</b>"}</p></div>`;
  }
  const meters = (s, d) => `<div class="mini">${K.map(k => `<div class="${s.m[k] === 0 ? "out" : s.m[k] === 1 ? "low" : ""} ${d && d[k] ? "moved" : ""}"><span>${M[k]}</span><b>${k === "m" ? "₹" : ""}${s.m[k]}</b>${d && d[k] ? `<small>was ${k === "m" ? "₹" : ""}${s.m[k] - d[k]}</small>` : ""}<i style="width:${Math.min(100, s.m[k] * 10)}%"></i></div>`).join("")}</div>`;
  const say = (k, t) => `<div class="say">${face(k)}<p>${t}</p></div>`;

  const names = d => [has(dir(d, 1)) ? `<b class="up">Gain ${amt(dir(d, 1))}</b>` : "", has(dir(d, -1)) ? `<b class="down">Lose ${amt(dir(d, -1))}</b>` : ""].filter(Boolean).join(", ");
  const notes = L => (L || []).map(([why, d]) => `<p class="hint">${why}: ${names(d)}</p>`).join("");
  function screen(s) {
    const b = s.beat, o = s.out, p = P[s.persona]; if (b.k === "end") return end(s);
    let h = "", c = "";
    if (b.k === "open") {
      const t = T.open[s.persona], goals = p.tasks.filter(x => x.goal), st = p.tasks.find(x => x.stretch);
      h = `<div class="say me">${face(s.persona, 84)}<div><h1>${p.name}</h1><p>${p.role}</p></div></div><p class="tell">${t[0]}</p><p class="tell">${t[1]}</p><p><b>Your goals:</b> ${list(goals.map(g => low(g.name)))}. Do them all and end Night with none of your four meters at 0.</p><p><b>Stretch goal (optional):</b> ${low(st.name)}.</p>`; c = btn("Start", "next", "main");
    } else if (o) {
      h = (o.said ? (o.who ? say(o.who, o.said) : `<p class="tell">${o.said}</p>`) : "") + (o.who && !o.vote && !o.diary ? say(o.who, o.text) : o.diary ? `<p class="hint">Added to your diary</p><p class="tell">${o.text}</p>` : `<p class="tell">${o.text}</p>`) + (has(o.d) && !o.vote ? `<p class="chg">${change(o.d)}</p>` : "");
      if (o.vote) h += `<ul class="rows">${DATA.order.map(k => `<li><span class="who">${k === s.persona ? "You" : P[k].name}</span><span>${names(o.vote[k] || {}) || "Nothing changes"}</span></li>`).join("")}</ul><p class="hint">Would you choose the same thing as another persona?</p>`;
      if (o.other) { const x = o.other, her = x.k === "manju" ? "him" : "her"; h += `<div class="mean" style="--p:${P[x.k].colour}"><h3>${x.side ? "What it cost them" : `From ${P[x.k].name}'s diary in the same round`}</h3><div class="say">${face(x.k, 52)}<p>${x.text} <b>${has(x.pay) ? `It cost ${her} ${amt(x.pay)}.` : `It cost ${her} nothing.`}</b></p></div></div>`; }
      c = o.again ? btn("Try something else", "back", "main") : btn("Continue", "next", "main");
    } else if (b.k === "news") {
      const n = b.c[s.persona]; h = notes(b.notes) + `<h2 class="paper">${b.c.n}</h2><p class="tell">${b.c.x}</p><p class="chg">${has(b.hit) ? change(b.hit) + (n[1] ? ` <small>${n[1]}</small>` : "") : `No change for you${n[1] ? ` (${n[1]})` : ""}.`}</p>`; c = btn("Continue", "next", "main");
    } else {
      if (b.k === "task") { const t = p.tasks.find(x => x.id === b.id); h = `<p class="hint">${t.goal ? "Goal" : t.stretch ? "Stretch goal (optional)" : t.duty ? "Duty" : "Everyday task"}</p><h2>${your(t.name)}</h2><p class="tell">${T.scene[s.persona][b.id]}</p>`; }
      if (b.k === "asked") h = say(b.a[0], b.a[1]) + `<p class="hint">What will you say?</p>`;
      if (b.k === "life") h = `<h2>${b.c.n}</h2><p class="tell">${plain(b.c.x)}</p>`;
      if (b.k === "dry") h = notes(b.notes) + `<h2>Your ${list(b.m.map(k => M[k]))} ${b.m.length > 1 ? "are" : "is"} at 0</h2><p class="tell">You can take one loan per game, but not at Night.</p>`;
      if (b.k === "vote") h = notes(b.notes) + `<h2>Policy vote</h2><p class="tell">Choose one change for the city.</p>`;
      if (s.flash) h += `<p class="chg">${change(s.flash)}</p>`;
      const all = STORY.options(s), row = x => { const bits = [!has(x.pay) ? "" : x.force ? `Lose ${amt(x.pay)}` : `Takes ${amt(x.pay)}`, has(x.get) ? `<em>${x.force || b.k === "dry" ? "Gain" : "Gives you"} ${amt(x.get)}</em>` : ""].filter(Boolean).join(". "), sub = x.need ? `You need ${x.need}` : [bits, x.mine ? `For you: ${names(x.mine) || "no change"}` : "", x.maybe ? "They might say no" : "", x.note || ""].filter(Boolean).join(". "); return btn(`${plain(x.l)}${sub ? `<small>${sub}</small>` : ""}`, x.id, x.soft || x.aside ? "soft" : "", x.off); };
      const tr = all.filter(x => x.aside); c = all.filter(x => !x.aside).map(row).join("") + (tr.length ? `<p class="hint">Or use a trade first. Trades don't take an action.</p>${tr.map(row).join("")}` : "");
    }
    const d = o ? o.d : b.k === "news" ? b.hit : s.flash;
    return `<div class="story" style="--p:${p.colour}">${scene(s)}${meters(s, d)}<main><div class="beat">${h}</div><div class="picks2">${c}</div></main></div>`;
  }
  function end(s) {
    const p = P[s.persona], o = STORY.outcome(s), why = [o.missedGoals.length ? `Goals not done: ${list(o.missedGoals.map(t => low(t.name)))}.` : "", o.zero.length ? `${list(o.zero.map(k => M[k]))} at 0 when Night ended.` : ""].filter(Boolean).join(" ");
    const firsts = DATA.order.map(k => { const t = P[k].tasks.find(x => x.goal), w = ENGINE.wayInfo(t.ways[0]); return `<li><span class="who">${k === s.persona ? "You" : P[k].name}</span><span><b>${t.name}.</b> ${w.label}: ${names(w.base)}</span></li>`; }).join("");
    return `<div class="story" style="--p:${p.colour}">${scene(s)}${meters(s)}<main class="endday"><h1>${o.finished ? "You finished the day" : "You didn't finish the day"}</h1>${notes(s.notes)}<p class="tell">${o.finished ? "All goals done, and no meter at 0." : why}</p><p class="tell">${T.ends[s.persona]}</p>
    <p><b>Goals:</b> ${o.goalsDone} of ${o.goalTotal}. <b>Stretch goal:</b> ${low(o.stretchName)}, ${o.stretchDone ? "done" : "not done"}.${s.loan ? " <b>You took a loan.</b>" : ""}${s.first ? ` <b>First meter to reach 0:</b> ${M[s.first]}.` : ""}</p>
    ${s.diary.length ? `<h2>Your diary</h2><ol class="diary-list">${s.diary.map(d => `<li><span class="rtag">${DATA.rounds[d.r - 1][0]}</span><p>\u201c${d.text}\u201d</p></li>`).join("")}</ol>` : ""}
    <h2>What each persona's first goal costs</h2><ul class="rows">${firsts}</ul><p class="ask">${o.stretchDone ? "You reached your stretch goal. Which persona would find theirs hardest to reach?" : "You didn't reach your stretch goal. Which persona would find theirs easiest to reach?"}</p>
    <h2>Play again as</h2><div class="who4">${DATA.order.filter(k => k !== s.persona).map(k => `<button data-a="story" data-k="${k}">${face(k, 56)}<b>${P[k].name}</b></button>`).join("")}</div>${btn("Back to the home page", "home", "soft")}<p class="note">These people are fictional, and a short game simplifies real lives.</p></main></div>`;
  }
  return { screen, face, plain: byName, your };
})();
