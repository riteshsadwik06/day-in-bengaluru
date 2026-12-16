// Moves events between phones. Each game is an append-only list in the database.
const NET = (() => {
  const base = () => CONFIG.db.replace(/\/+$/, "");
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  function solo(onChange) { const log = []; return { send(a) { log.push({ ...a, u: uid(), at: Date.now() }); onChange(log.slice()); return Promise.resolve(); }, stop() {} }; }
  async function exists(code) { const r = await fetch(`${base()}/rooms/${code}/log.json?shallow=true`); if (!r.ok) throw new Error("db " + r.status); return (await r.json()) !== null; }
  function live(code, onChange, onStatus) {
    const url = `${base()}/rooms/${code}/log.json`; let map = {}, es, stopped = false;
    const push = () => onChange(Object.keys(map).sort((a, b) => a < b ? -1 : a > b ? 1 : 0).map(k => { try { return JSON.parse(map[k]); } catch { return null; } }).filter(Boolean));
    const take = merge => e => { const { path, data } = JSON.parse(e.data); if (path === "/") map = merge ? { ...map, ...data } : data || {}; else { const k = path.slice(1); if (data === null) delete map[k]; else map[k] = data; } onStatus(true); push(); };
    const open = () => { if (stopped) return; es = new EventSource(url); es.addEventListener("put", take(false)); es.addEventListener("patch", take(true)); es.onerror = () => { onStatus(false); if (es.readyState === 2) setTimeout(open, 1500); }; };
    open();
    async function send(a) {
      const body = JSON.stringify(JSON.stringify({ ...a, u: uid(), at: Date.now() }));   // same id on a retry, so nothing counts twice
      for (let i = 0; i < 6; i++) { try { const r = await fetch(url, { method: "POST", body }); if (r.ok) return; if (r.status < 500 && r.status !== 429) throw Object.assign(new Error("refused"), { final: true }); } catch (e) { onStatus(false); if (e.final) throw e; } await new Promise(r => setTimeout(r, 400 * 2 ** i)); }
      throw new Error("offline");
    }
    return { send, stop() { stopped = true; es && es.close(); } };
  }
  return { uid, solo, live, exists, ready: () => /^https?:\/\//.test(CONFIG.db) };
})();
