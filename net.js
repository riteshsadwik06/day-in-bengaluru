// Moves events between phones. Each game is an append-only list in the database.
const NET = (() => {
  const base = () => CONFIG.db.replace(/\/+$/, "");
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const nap = ms => new Promise(r => setTimeout(r, ms));
  function solo(onChange) { const log = []; return { send(a) { log.push({ ...a, u: uid(), at: Date.now() }); onChange(log.slice()); return Promise.resolve(); }, stop() {} }; }
  async function exists(code) { const r = await fetch(`${base()}/rooms/${code}/log.json?shallow=true`); if (!r.ok) throw new Error("db " + r.status); return (await r.json()) !== null; }
  async function read(code) { const r = await fetch(`${base()}/rooms/${code}/log.json`); if (!r.ok) throw new Error("db " + r.status); return unpack(await r.json() || {}); }
  const unpack = map => Object.keys(map).sort((a, b) => a < b ? -1 : a > b ? 1 : 0).map(k => { try { return JSON.parse(map[k]); } catch { return null; } }).filter(Boolean);
  function live(code, onChange, onStatus) {
    const url = `${base()}/rooms/${code}/log.json`; let map = {}, mine = [], ready = false, es = null, stopped = false, heard = 0, check = null, again = null;
    const alive = () => { heard = Date.now(); };
    const take = merge => e => { alive(); clearTimeout(check); const { path, data } = JSON.parse(e.data); if (path === "/") map = merge ? { ...map, ...data } : data || {}; else { const k = path.slice(1); if (data === null) delete map[k]; else map[k] = data; } ready = true; onStatus(true); show(); };
    // your own moves appear at once, and drop out of this short list when the shared one has them
    const show = () => { if (!ready || stopped) return; const l = unpack(map), has = new Set(l.map(e => e.u)); mine = mine.filter(e => !has.has(e.u)); onChange(l.concat(mine)); };
    // a fresh connection always starts with the whole list, so nothing is missed
    function open() {
      if (stopped) return; if (es) es.close(); clearTimeout(check); clearTimeout(again); heard = Date.now();
      const line = es = new EventSource(url); es.addEventListener("put", take(false)); es.addEventListener("patch", take(true)); es.addEventListener("keep-alive", alive);
      es.onerror = () => { if (line !== es) return; onStatus(false); if (es.readyState === 2) again = setTimeout(open, 1500); };
      check = setTimeout(() => onStatus(false), 4000);
    }
    const wake = () => { if (!document.hidden) open(); }, down = () => onStatus(false);
    document.addEventListener("visibilitychange", wake); addEventListener("online", open); addEventListener("offline", down); addEventListener("pageshow", e => { if (e.persisted) open(); });
    const watch = setInterval(() => { if (!document.hidden && Date.now() - heard > 50000) open(); }, 5000);   // the database says hello every 30 s; silence means a dead line
    open();
    async function send(a) {
      const ev = { ...a, u: uid(), at: Date.now() }, body = JSON.stringify(JSON.stringify(ev)), end = Date.now() + 60000;   // same id on a retry, so nothing counts twice
      const drop = () => { mine = mine.filter(e => e !== ev); show(); }; mine.push(ev); show();
      for (let i = 0; Date.now() < end; i++) { try { const r = await fetch(url, { method: "POST", body }); if (r.ok) return; if (r.status < 500 && r.status !== 429) throw Object.assign(new Error("refused"), { final: true }); } catch (e) { if (e.final) { drop(); throw e; } onStatus(false); } await nap(Math.min(4000, 400 * 2 ** i)); }
      drop(); throw new Error("offline");
    }
    return { send, refresh: open, stop() { stopped = true; clearInterval(watch); clearTimeout(check); clearTimeout(again); document.removeEventListener("visibilitychange", wake); removeEventListener("online", open); removeEventListener("offline", down); es && es.close(); } };
  }
  return { uid, solo, live, exists, read, ready: () => /^https?:\/\//.test(CONFIG.db) };
})();
