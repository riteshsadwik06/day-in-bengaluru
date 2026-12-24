# -*- coding: utf-8 -*-
import json, random, sys, os
from collections import Counter, defaultdict
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import v3data as D
CARDS = json.load(open(os.path.join(HERE, "cards.json")))
M = "tmes"

class Pl:
    def __init__(s, k, i, start):
        s.k, s.i = k, i
        s.m = dict(start)
        s.done = {}            # task id -> way index
        s.loans = 0; s.helped = 0; s.given = 0; s.got = 0
        s.diary = []; s.zero = Counter()
    def add(s, d, why=""):
        for x, v in d.items():
            cap = D.RULES["cap"] if x != "m" or D.RULES["money_cap"] else 99
            s.m[x] = max(0, min(cap, s.m[x] + v))
    def ok(s, d, keep=0):
        return all(s.m[x] + v >= keep for x, v in d.items() if v < 0)

def tasks(p): return D.P[p.k]["tasks"]
def trades(p): return D.P[p.k]["trades"]

def try_trade_for(p, need, keep=1):
    """Use own trades so the task cost `need` can be paid, never pushing a paid meter below keep (after the task)."""
    for _ in range(4):
        short = [x for x, v in need.items() if v < 0 and p.m[x] + v < 0]
        if not short: return True
        x = short[0]; done = False
        for lbl, t in trades(p):
            if t.get(x, 0) > 0:
                if all(p.m[y] + v + min(0, need.get(y, 0)) >= keep for y, v in t.items() if v < 0):
                    p.add(t); done = True; break
        if not done: return False
    return all(p.m[x] + v >= 0 for x, v in need.items() if v < 0)

def helpers_for(code, asker, room):
    if code == "sign2":
        others = [q for q in room if q is not asker and q.k != asker.k]
        return others if len({q.k for q in others}) >= 2 else []
    if code == "chip":
        return [q for q in room if q is not asker and q.m["m"] >= 3 and q.helped < 2]
    h = D.HELP[code]
    return [q for q in room if q.k == h["by"] and q is not asker and q.helped < 2 and q.ok(h["cost"], keep=1)]

def do_help(code, asker, room, rng):
    hs = helpers_for(code, asker, room)
    if not hs: return False
    if code == "sign2":
        a = rng.choice(hs); b = rng.choice([q for q in hs if q.k != a.k]); a.given += 1; b.given += 1; asker.got += 1
        return True
    if code == "chip":
        q = rng.choice(hs); q.add({"m": -1}); q.given += 1; q.helped += 1; asker.got += 1; return True
    h = D.HELP[code]
    if not asker.ok({x: -v for x, v in h["price"].items()}): return False
    q = rng.choice(hs)
    asker.add({x: -v for x, v in h["price"].items()}); q.add(dict({x: v for x, v in h["price"].items()}))
    q.add(h["cost"]); q.helped += 1; q.given += 1; asker.got += 1
    return True

def pain(p, d):
    out = 0
    for x, v in d.items():
        after = p.m[x] + v
        if v < 0: out += (-v) * 3.0 / (p.m[x] + 1) + (6 if after < 2 else 0)
        else: out -= v * 2.0 / (p.m[x] + 1)
    return out

def choose_way(p, t, room, rng, cfg):
    opts = []
    for wi, w in enumerate(t["ways"]):
        d = dict(w[1]); code = w[3] if len(w) > 3 else None
        if code and code in D.HELP:
            for x, v in D.HELP[code]["price"].items(): d[x] = d.get(x, 0) - v
        if code and not helpers_for(code, p, room): continue
        opts.append((pain(p, d) + (0.3 if code and cfg.get("shy") else 0), wi, d, code))
    opts.sort(key=lambda o: o[0])
    for _, wi, d, code in opts:
        if t.get("stretch") and not p.ok(d, keep=2): continue
        keep = 0 if t.get("goal") else 1
        if p.ok(d, keep=1) or try_trade_for(p, d, keep=1) or p.ok(d, keep=keep):
            if not p.ok(d, keep=keep): continue
            if code:
                if code in D.HELP:
                    # price is paid inside do_help; apply the rest of the way
                    base = dict(t["ways"][wi][1])
                    if not do_help(code, p, room, rng): continue
                    p.add(base)
                else:
                    if not do_help(code, p, room, rng): continue
                    p.add(t["ways"][wi][1])
            else:
                p.add(d)
            p.done[t["id"]] = wi; p.diary.append(t["ways"][wi][2])
            return True
    return False

def priority(p, t, rnd):
    if t["id"] in p.done: return None
    rs = t.get("rounds")
    if rs and rnd not in rs: return None
    lo = min(p.m.values()); score = 0
    if t.get("goal"): score = 100 + (50 if rs and rnd == max(rs) else 0) + (10 if rs else 0)
    elif t.get("duty"): score = 60 + (40 if rnd == 4 else 0)
    elif t["id"] in ("eat", "rest"): score = 70 if (p.m["e"] <= 2 or p.m["t"] <= 1 and t["id"] == "rest") else 20
    elif t.get("stretch"): score = 30 if lo >= 3 else 5
    else: score = 35 if (p.m["m"] <= 2 or p.m["t"] <= 1 or p.m["e"] <= 2) else 15
    return score

def life_card(p, room, rng, deck):
    c = deck[p.k][rng.randrange(len(deck[p.k]))]
    ask = c.get("ask")
    if ask:
        hs = [q for q in room if q.k in ask["who"] and q is not p]
        need = ask.get("need", 1)
        if len({q.k for q in hs}) >= need and hs:
            price = ask.get("price", 0)
            if p.m["m"] >= price:
                q = rng.choice(hs); p.add({"m": -price}); q.add({"m": price}); q.add(ask.get("helper", {})); q.given += 1
                p.add(ask.get("get", {})); return c["n"] + " (got help)"
    best = max(c["o"], key=lambda o: min(max(0, p.m[x] + o["d"].get(x, 0)) for x in M))
    p.add(best["d"]); return c["n"]

def vote(room, cards):
    tally = Counter()
    for p in room:
        best = max(range(len(cards)), key=lambda i: sum(cards[i].get(p.k, {}).values()))
        tally[best] += 1
    return max(tally, key=lambda i: tally[i])

def game(cfg, seed):
    rng = random.Random(seed)
    per = cfg.get("per", 2)
    starts = cfg.get("starts", {})
    room = [Pl(k, i, starts.get(k, D.P[k]["start"])) for k in D.ORDER for i in range(per)]
    city = [c for c in CARDS["city"] if not c.get("election")]; rng.shuffle(city)
    pols = CARDS["policy"][:]; rng.shuffle(pols)
    log = dict(city=[], policy=None)
    R = D.RULES
    for rnd in range(1, R["rounds"] + 1):
        for p in room:
            p.helped = 0
            if rnd in R.get("back_rounds", [2, 3, 4]): p.add({"t": R["time_back"], "e": R["energy_back"]})
        c = city.pop(); log["city"].append(c["n"])
        for p in room:
            p.add(c[p.k][0])
        if rnd in R["life_rounds"]:
            for p in room: life_card(p, room, rng, CARDS["life"])
        # crunch after news
        for p in room:
            for x in M:
                if p.m[x] == 0 and p.loans < R["loans"] and rnd < R["rounds"]:
                    p.add({x: R["loan_gives"]}); p.loans += 1
        order = room[:]
        for a in range(R["actions"]):
            rng.shuffle(order)
            for p in order:
                cands = [(priority(p, t, rnd), t) for t in tasks(p)]
                cands = sorted([c for c in cands if c[0] is not None], key=lambda c: -c[0])
                for _, t in cands:
                    if choose_way(p, t, room, rng, cfg): break
        # end of round: loan repayment, policy
        for p in room:
            if p.k == "tanya" and rnd in R.get("tanya_calls", []): p.add({"e": -1})
            if p.loans: p.add({"m": -R["loan_cost"]})
            for x in M:
                if p.m[x] == 0: p.zero[x] += 1
        if rnd == R["policy_after"]:
            cards = [pols.pop() for _ in range(3)]
            w = vote(room, cards); log["policy"] = ([c["n"] for c in cards], cards[w]["n"])
            for p in room: p.add(cards[w].get(p.k, {}))
    # night end: duties, then fix meters with trades
    res = []
    for p in room:
        for t in tasks(p):
            if t.get("duty") and t["id"] not in p.done: p.add(t["duty"])
        for x in M:
            if p.m[x] == 0:
                for lbl, tr in trades(p):
                    if tr.get(x, 0) > 0 and all(p.m[y] + v >= 1 for y, v in tr.items() if v < 0):
                        p.add(tr); break
        goals = [t["id"] for t in tasks(p) if t.get("goal")]
        gdone = all(g in p.done for g in goals)
        zero = [x for x in M if p.m[x] == 0]
        res.append(dict(k=p.k, finished=gdone and not zero, goals=gdone, zero=zero,
                        stretch=any(t.get("stretch") and t["id"] in p.done for t in tasks(p)),
                        ntasks=len(p.done), missed=[g for g in goals if g not in p.done],
                        loans=p.loans, given=p.given, got=p.got, m=dict(p.m)))
    return res, log

def run(cfg, N=3000, seed0=0):
    agg = defaultdict(lambda: defaultdict(float)); cause = defaultdict(Counter); miss = defaultdict(Counter)
    for s in range(N):
        res, _ = game(cfg, seed0 + s)
        for r in res:
            a = agg[r["k"]]; a["n"] += 1
            for f in ("finished", "goals", "stretch"): a[f] += r[f]
            for f in ("ntasks", "loans", "given", "got"): a[f] += r[f]
            for x in M: a["end_" + x] += r["m"][x]
            for z in r["zero"]: cause[r["k"]][z] += 1
            for g in r["missed"]: miss[r["k"]][g] += 1
    out = {}
    for k, a in agg.items():
        n = a.pop("n")
        out[k] = {f: round(v / n, 2) for f, v in a.items()}
        out[k]["zero_at_end"] = {x: round(v / n, 2) for x, v in cause[k].items()}
        out[k]["goal_missed"] = {g: round(v / n, 2) for g, v in miss[k].items()}
    return out

if __name__ == "__main__":
    o = run({})
    for k in D.ORDER: print(k, json.dumps(o[k], ensure_ascii=False))
