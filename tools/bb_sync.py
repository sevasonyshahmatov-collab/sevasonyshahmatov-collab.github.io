"""Баскетбол: живые данные для черновика draft/basketball/ из бесплатных источников.

НБА — ESPN (site.api.espn.com), Евролига — официальный API (api-live.euroleague.net),
Единая лига ВТБ — Infobasket (org.infobasket.su, на нём работает vtb-league.com).
Кэфы — The Odds API (НБА, Евролига), только если задан ODDS_API_KEY.

Пишет draft/basketball/data/live.js (window.JVBB, формат — draft/basketball/README.md),
кэш draft/basketball/data/cache.json (четверти сыгранных матчей ВТБ, чтобы не качать повторно)
и эмблемы в draft/basketball/logos/. Ничего не выдумывает: если лига не скачалась,
у неё нет матчей и стоит пометка nodata, а в журнал пишется причина.

Запуск: python3 tools/bb_sync.py            (обычный прогон)
        python3 tools/bb_sync.py --dry      (ничего не записывать, только журнал)
"""
import json, math, os, re, sys, time, urllib.request, urllib.error, urllib.parse
import datetime as dt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BB = os.path.join(ROOT, "draft", "basketball")
DATA = os.path.join(BB, "data")
LOGOS = os.path.join(BB, "logos")
DRY = "--dry" in sys.argv
MSK = dt.timezone(dt.timedelta(hours=3))
NOW = dt.datetime.now(MSK)
TODAY = NOW.date()
AHEAD = 10          # сколько дней вперёд берём будущие матчи (у каждого — расчёт модели)
SEASON = "2026/27"
EL_SEASON = "E2026"
VTB_COMP = int(os.environ.get("VTB_COMP", "55613"))   # турнир на vtb-league.com (rbwidget compId)
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
      "Accept": "application/json, */*;q=0.5", "Accept-Language": "ru,en;q=0.8"}
LOG = []


def log(*a):
    s = " ".join(str(x) for x in a)
    LOG.append(s)
    print(s, flush=True)


def fetch(url, binary=False, tries=3):
    last = None
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                b = r.read()
                return b if binary else json.loads(b.decode("utf-8-sig"))
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code} {e.read()[:200]!r}"
            if e.code in (400, 401, 403, 404):
                break
        except Exception as e:  # сеть, таймаут, не JSON
            last = repr(e)[:200]
        time.sleep(2 * (i + 1))
    raise RuntimeError(f"{url} -> {last}")


def peek(x, n=500):
    return json.dumps(x, ensure_ascii=False)[:n]


# ---------------------------------------------------------------- клубы
# Русские названия и цвета берём из генератора демо (тот же список клубов).
def _demo_lists():
    """Списки NBA/VTB/EL из data/make_demo.py без запуска генератора (он пишет файлы)."""
    import ast
    tree = ast.parse(open(os.path.join(DATA, "make_demo.py"), encoding="utf-8").read())
    out = {}
    for n in tree.body:
        if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name) and n.targets[0].id in ("NBA", "VTB", "EL"):
            out[n.targets[0].id] = ast.literal_eval(n.value)
    return out

TEAMS = {}  # id -> dict


def base_teams():
    d = _demo_lists()
    for lg, rows in (("nba", d["NBA"]), ("vtb", d["VTB"]), ("el", d["EL"])):
        for r in rows:
            tid = f"{lg}-{r[0]}"
            TEAMS[tid] = dict(id=tid, league=lg, name=r[1], short=r[2], abbr=r[3], c1=r[4], c2=r[5],
                              conf=(r[6] if len(r) > 6 else None))


def low(s):
    return re.sub(r"[^a-zа-я0-9]", "", str(s or "").lower().replace("ё", "е"))


ESPN_ABBR = {"GS": "gsw", "NY": "nyk", "NO": "nop", "SA": "sas", "UTAH": "uta", "WSH": "was", "BKN": "bkn"}
# Евролига: код клуба -> наш id; если код новый — ищем по словам из названия
EL_CODE = {"MAD": "real", "BAR": "barca", "OLY": "oly", "PAN": "pao", "ULK": "fener", "IST": "efes", "MCO": "monaco",
           "PAR": "partizan", "RED": "zvezda", "ZAL": "zalgiris", "TEL": "maccabi", "MUN": "bayern", "VIR": "virtus",
           "MIL": "milano", "BAS": "baskonia", "PAM": "valencia", "PRS": "paris", "ASV": "asvel", "HTA": "hapoel", "DUB": "dubai", "BES": "besiktas"}
EL_WORDS = {"real": "real", "barcelona": "barca", "olympiacos": "oly", "panathinaikos": "pao", "fenerbahce": "fener",
            "efes": "efes", "monaco": "monaco", "partizan": "partizan", "crvena": "zvezda", "zvezda": "zvezda",
            "zalgiris": "zalgiris", "maccabi": "maccabi", "bayern": "bayern", "virtus": "virtus", "milan": "milano",
            "baskonia": "baskonia", "valencia": "valencia", "paris": "paris", "asvel": "asvel", "villeurbanne": "asvel",
            "hapoel": "hapoel", "dubai": "dubai", "besiktas": "besiktas"}
VTB_WORDS = {"цска": "cska", "зенит": "zenit", "уникс": "unics", "локомотив": "lokokuban", "парма": "parma",
             "автодор": "avtodor", "нижний": "nn", "пари": "nn", "самара": "samara", "мба": "mbamai", "енисей": "enisey",
             "уралмаш": "uralmash", "астана": "astana", "динамо": "dinamo"}


def new_team(lg, key, name, abbr):
    """Клуба нет в нашем списке — добавляем как есть (имя из источника), чтобы не терять матчи."""
    tid = f"{lg}-{low(key)[:12] or low(name)[:12]}"
    if tid not in TEAMS:
        TEAMS[tid] = dict(id=tid, league=lg, name=name, short=name, abbr=(abbr or name[:3]).upper()[:4],
                          c1="#444444", c2="#ffffff", conf=None)
        log(f"  новый клуб {tid}: {name} — проверить русское название и цвета")
    return tid


def by_words(lg, words, name):
    n = low(name)
    for w, k in words.items():
        if low(w) in n:
            return f"{lg}-{k}"
    return None


# ---------------------------------------------------------------- НБА (ESPN)
def nba(cache):
    """ESPN по дням (диапазоны дат для НБА ESPN не принимает). Прошедшие дни, где все матчи
    сыграны, кладём в кэш и больше не качаем."""
    games = []
    start = dt.date(2026, 10, 20)
    end = TODAY + dt.timedelta(days=AHEAD)
    evs, d, calls = [], start, 0
    while d <= end:
        key = f"{d:%Y%m%d}"
        if key in cache:
            evs += cache[key]
        else:
            day = fetch("https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard"
                        f"?dates={key}&limit=100").get("events", [])
            calls += 1
            if d < TODAY - dt.timedelta(days=1) and all(
                    ((e.get("status") or {}).get("type") or {}).get("completed") or
                    ((e.get("status") or {}).get("type") or {}).get("name") in ("STATUS_POSTPONED", "STATUS_CANCELED")
                    for e in day):
                cache[key] = [slim_espn(e) for e in day]
            evs += day
        d += dt.timedelta(days=1)
    log(f"НБА/ESPN: событий {len(evs)}, запросов {calls}")
    for e in evs:
        try:
            comp = e["competitions"][0]
            if (comp.get("type") or {}).get("abbreviation") not in (None, "STD", "RS"):
                pass  # кубок НБА (NBA Cup) тоже считаем — это матчи регулярки
            if e.get("season", {}).get("type") not in (None, 2):  # 1 — предсезонка, 3 — плей-офф
                if e["season"]["type"] == 1:
                    continue
            side = {c["homeAway"]: c for c in comp["competitors"]}
            ids = []
            for k in ("home", "away"):
                t = side[k]["team"]
                ab = t.get("abbreviation", "")
                tid = f"nba-{ESPN_ABBR.get(ab, ab.lower())}"
                if tid not in TEAMS:
                    tid = new_team("nba", ab, t.get("displayName", ab), ab)
                if t.get("logo"):
                    TEAMS[tid].setdefault("_logo_src", t["logo"])
                TEAMS[tid]["_src"] = t.get("displayName")
                ids.append(tid)
            when = dt.datetime.fromisoformat(e["date"].replace("Z", "+00:00")).astimezone(MSK)
            st = (e.get("status") or comp.get("status") or {}).get("type", {})
            state = st.get("state")  # pre / in / post
            g = dict(id=f"nba-{e['id']}", league="nba", date=f"{when:%Y-%m-%d}", time=f"{when:%H:%M}",
                     home=ids[0], away=ids[1], src=e["id"])
            if state == "post" and st.get("completed"):
                hs, as_ = int(side["home"]["score"]), int(side["away"]["score"])
                lh = [int(float(x.get("value", 0))) for x in side["home"].get("linescores", [])]
                la = [int(float(x.get("value", 0))) for x in side["away"].get("linescores", [])]
                g.update(status="final", score=[hs, as_], ot=max(0, len(lh) - 4))
                if len(lh) >= 4 and len(la) >= 4:
                    g["quarters"] = [lh[:4], la[:4]]
            elif state == "in":
                g.update(status="live")
            elif st.get("name") in ("STATUS_POSTPONED", "STATUS_CANCELED"):
                continue
            else:
                g.update(status="scheduled")
            games.append(g)
        except Exception as ex:
            log("  НБА: пропущено событие", e.get("id"), repr(ex)[:120])
    return games


def slim_espn(e):
    """Оставляем от события ESPN только то, что нужно сборщику (для кэша)."""
    c = e["competitions"][0]
    return dict(id=e["id"], date=e["date"], season={"type": (e.get("season") or {}).get("type")}, status=e.get("status"),
                competitions=[dict(competitors=[dict(homeAway=x["homeAway"], score=x.get("score"),
                                                     linescores=[{"value": l.get("value")} for l in x.get("linescores", [])],
                                                     team={k: x["team"].get(k) for k in ("abbreviation", "displayName", "logo")})
                                                for x in c["competitors"]])])


# ---------------------------------------------------------------- Евролига
def el_list(j):
    if isinstance(j, list):
        return j
    for k in ("data", "games", "items"):
        if isinstance(j.get(k), list):
            return j[k]
    return []


def el():
    j, used = None, None
    for url in (f"https://api-live.euroleague.net/v2/competitions/E/seasons/{EL_SEASON}/games",
                f"https://api-live.euroleague.net/v3/competitions/E/seasons/{EL_SEASON}/games"):
        try:
            j = fetch(url)
            if el_list(j):
                used = url
                break
        except Exception as ex:
            log("  Евролига:", ex)
    rows = el_list(j or {})
    log(f"Евролига: матчей {len(rows)} из {used}")
    if rows:
        log("  пример:", peek(rows[0], 700))
    games = []
    for r in rows:
        try:
            ids = []
            for k in ("local", "road"):
                c = (r.get(k) or {}).get("club") or {}
                code, name = c.get("code", ""), c.get("name") or c.get("editorialName") or c.get("abbreviatedName") or ""
                tid = f"el-{EL_CODE[code]}" if code in EL_CODE else by_words("el", EL_WORDS, name)
                if not tid or tid not in TEAMS:
                    tid = new_team("el", code or name, name, c.get("tvCode") or code)
                img = (c.get("images") or {}).get("crest")
                if img:
                    TEAMS[tid].setdefault("_logo_src", img)
                TEAMS[tid]["_src"] = name
                ids.append(tid)
            raw = r.get("utcDate") or r.get("date")
            when = dt.datetime.fromisoformat(raw.replace("Z", "+00:00"))
            if when.tzinfo is None:   # поле date — местное время площадки, utcDate — UTC
                when = when.replace(tzinfo=dt.timezone.utc) if r.get("utcDate") else when.replace(tzinfo=dt.timezone(dt.timedelta(hours=1)))
            when = when.astimezone(MSK)
            code = r.get("gameCode") or r.get("code") or r.get("identifier")
            g = dict(id=f"el-{code}", league="el", date=f"{when:%Y-%m-%d}", time=f"{when:%H:%M}", home=ids[0], away=ids[1])
            loc, road = r.get("local") or {}, r.get("road") or {}
            if r.get("played") and loc.get("score") is not None:
                g.update(status="final", score=[int(loc["score"]), int(road["score"])])
                pl, pr = loc.get("partials") or {}, road.get("partials") or {}
                q1 = [pl.get(f"partials{i}") for i in range(1, 5)]
                q2 = [pr.get(f"partials{i}") for i in range(1, 5)]
                if all(x is not None for x in q1 + q2):
                    g["quarters"] = [[int(x) for x in q1], [int(x) for x in q2]]
                ex = pl.get("extraPeriods") or {}
                g["ot"] = len(ex) if isinstance(ex, (dict, list)) else 0
            else:
                g.update(status="scheduled")
            games.append(g)
        except Exception as ex:
            log("  Евролига: пропущена строка", repr(ex)[:150], peek(r, 200))
    return games


# ---------------------------------------------------------------- Лига ВТБ (Infobasket)
def find_rows(j):
    """Ищем в ответе список матчей: список словарей, где есть id матча."""
    if isinstance(j, list) and j and isinstance(j[0], dict) and any("game" in k.lower() for k in j[0]):
        return j
    if isinstance(j, dict):
        for v in j.values():
            r = find_rows(v)
            if r:
                return r
    if isinstance(j, list):
        for v in j:
            r = find_rows(v)
            if r:
                return r
    return []


def pick(d, *keys):
    for k in keys:
        if d.get(k) not in (None, ""):
            return d[k]
    return None


def ib_date(d):
    raw = pick(d, "GameDate", "GameDateTime", "Date", "GameDateMsk")
    tm = pick(d, "GameTimeMsk", "GameTime", "Time") or "00:00"
    if not raw:
        return None
    raw = str(raw)
    m = re.match(r"(\d{2})\.(\d{2})\.(\d{4})", raw)
    if m:
        day = dt.date(int(m[3]), int(m[2]), int(m[1]))
    else:
        m = re.match(r"(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?", raw)
        if not m:
            return None
        day = dt.date(int(m[1]), int(m[2]), int(m[3]))
        if m[4] and tm == "00:00":
            tm = f"{m[4]}:{m[5]}"
    tm = re.match(r"(\d{1,2})[:.](\d{2})", str(tm))
    return day, (f"{int(tm[1]):02d}:{tm[2]}" if tm else "00:00")


def vtb(cache):
    tried, rows = [], []
    for url in (f"https://org.infobasket.su/Comp/GetCalendar/?comps={VTB_COMP}&format=json",
                f"https://org.infobasket.su/Api/Schedule/{VTB_COMP}?format=json&from=2026-09-01&to={TODAY + dt.timedelta(days=AHEAD)}&max=500",
                f"https://org.infobasket.su/Widget/CompIssue/{VTB_COMP}?format=json"):
        try:
            j = fetch(url)
            rows = find_rows(j)
            tried.append(f"{url} -> {len(rows)} строк")
            if rows:
                break
            log("  ВТБ: ответ без списка матчей:", peek(j, 400))
        except Exception as ex:
            tried.append(str(ex))
    for t in tried:
        log("  ВТБ:", t)
    log(f"ВТБ/Infobasket: матчей {len(rows)}")
    if DRY and rows:
        done = [r for r in rows if (r.get("ScoreA") or 0)]
        if done:
            r0 = done[0]
            log("  ВТБ ключи сыгранного:", peek(r0, 3000))
            def walk(x, path=""):
                if isinstance(x, dict):
                    for k, v in x.items():
                        yield from walk(v, f"{path}.{k}")
                elif isinstance(x, list):
                    for i, v in enumerate(x[:6]):
                        yield from walk(v, f"{path}[{i}]")
                else:
                    yield path, x
            try:
                go = fetch(f"https://org.infobasket.su/Widget/GetOnline/{r0['GameID']}?format=json", tries=1)
                hits = [(p, v) for p, v in walk(go) if re.search(r"score|period|quarter|point|pts", p, re.I) and v not in (None, 0, "")]
                log("  GetOnline: верхние ключи", list(go)[:40])
                log("  GetOnline поля счёта:", peek(hits[:80], 1500))
                log("  OnlinePlays всего", len(go.get("OnlinePlays") or []), "примеры:", peek((go.get("OnlinePlays") or [])[:4], 2500))
                gt = [{k: v for k, v in t.items() if k != "Players"} for t in go.get("GameTeams") or []]
                log("  GameTeams без игроков:", peek(gt, 2500))
            except Exception as ex:
                log("  GetOnline:", ex)
            for u in (
                      f"https://org.infobasket.su/Api/GetOnline/{r0['GameID']}?format=json",
                      f"https://org.infobasket.su/Widget/BoxScore/{r0['GameID']}?format=json",
                      f"https://org.infobasket.su/Api/GameBoxScore/{r0['GameID']}?format=json",
                      f"https://org.infobasket.su/Widget/GamePage/{r0['GameID']}?format=json"):
                try:
                    log("  проба", u, "->", peek(fetch(u, tries=1), 1500))
                except Exception as ex:
                    log("  проба", u, "->", ex)
        log("  ВТБ клубы:", sorted({r.get("ShortTeamNameAru") for r in rows} | {r.get("ShortTeamNameBru") for r in rows}, key=str))
    if rows:
        log("  пример:", peek(rows[0], 800))
    games = []
    for r in rows:
        try:
            gid = pick(r, "GameID", "GameId", "ID", "Id")
            names = [pick(r, "ShortTeamNameAru", "TeamNameAru", "TeamAName", "ShortTeamNameA", "TeamA"),
                     pick(r, "ShortTeamNameBru", "TeamNameBru", "TeamBName", "ShortTeamNameB", "TeamB")]
            tids = [pick(r, "TeamAid", "TeamAID", "TeamA_ID"), pick(r, "TeamBid", "TeamBID", "TeamB_ID")]
            if isinstance(names[0], dict):
                names = [x.get("CompTeamShortNameRu") or x.get("TeamNameRu") or "" for x in names]
            when = ib_date(r)
            if not gid or not all(names) or not when:
                continue
            ids = []
            for nm, src in zip(names, tids):
                tid = by_words("vtb", VTB_WORDS, nm)
                if not tid or tid not in TEAMS:
                    tid = new_team("vtb", nm, nm, nm[:3])
                TEAMS[tid]["_src"] = nm
                lg_url = r.get("TeamLogoA" if len(ids) == 0 else "TeamLogoB")
                if lg_url:
                    TEAMS[tid].setdefault("_logo_src", lg_url)
                ids.append(tid)
            g = dict(id=f"vtb-{gid}", league="vtb", date=f"{when[0]}", time=when[1], home=ids[0], away=ids[1])
            sa, sb = pick(r, "ScoreA", "TeamAScore"), pick(r, "ScoreB", "TeamBScore")
            status = pick(r, "GameStatus", "Status")
            fin = sa is not None and sb is not None and (int(sa) + int(sb) > 0) and str(status) not in ("0", "Scheduled") \
                and dt.date.fromisoformat(g["date"]) <= TODAY
            if fin:
                g.update(status="final", score=[int(sa), int(sb)], ot=0)
                q = cache.get(str(gid))
                if q is None:
                    q = vtb_quarters(gid)
                    if q:
                        cache[str(gid)] = q
                if q:
                    g["quarters"], g["ot"] = q["q"], q["ot"]
            else:
                g.update(status="scheduled")
            games.append(g)
        except Exception as ex:
            log("  ВТБ: пропущена строка", repr(ex)[:150])
    return games


def vtb_quarters(gid):
    for url in (f"https://org.infobasket.su/Widget/GetOnline/{gid}?format=json",
                f"https://org.infobasket.su/Api/GameBoxScore/{gid}?format=json"):
        try:
            j = fetch(url, tries=1)
        except Exception:
            continue
        s = json.dumps(j, ensure_ascii=False)
        m = re.search(r'"ScoreByPeriods"\s*:\s*"([^"]+)"', s)
        if m:  # вида "20:18, 25:22, 19:24, 21:17" (+ ОТ)
            pairs = re.findall(r"(\d+)\s*:\s*(\d+)", m[1])
            if len(pairs) >= 4:
                return {"q": [[int(a) for a, _ in pairs[:4]], [int(b) for _, b in pairs[:4]]], "ot": len(pairs) - 4}
    return None


# ---------------------------------------------------------------- кэфы (The Odds API)
def odds():
    key = os.environ.get("ODDS_API_KEY")
    out = {}
    if not key:
        log("Кэфы: ODDS_API_KEY не задан — без кэфов")
        return out
    for lg, sport in (("nba", "basketball_nba"), ("el", "basketball_euroleague")):
        url = (f"https://api.the-odds-api.com/v4/sports/{sport}/odds/?apiKey={urllib.parse.quote(key)}"
               "&regions=eu&markets=h2h,totals,spreads&oddsFormat=decimal")
        try:
            evs = fetch(url, tries=1)
        except Exception as ex:
            log("Кэфы", lg, str(ex).replace(key, "***"))
            continue
        for e in evs:
            p1, p2, tot, spr = [], [], [], []
            for b in e.get("bookmakers", []):
                for m in b.get("markets", []):
                    for o in m.get("outcomes", []):
                        if m["key"] == "h2h":
                            (p1 if o["name"] == e["home_team"] else p2).append(o["price"])
                        elif m["key"] == "totals" and o["name"] == "Over":
                            tot.append(o.get("point"))
                        elif m["key"] == "spreads" and o["name"] == e["home_team"]:
                            spr.append(o.get("point"))
            med = lambda a: sorted(a)[len(a) // 2] if a else None
            out[(lg, low(e["home_team"]), low(e["away_team"]))] = dict(p1=med(p1), p2=med(p2), total=med([t for t in tot if t]),
                                                                       spread=med([s for s in spr if s is not None]))
        log(f"Кэфы {lg}: событий {len(evs)}")
    return out


# ---------------------------------------------------------------- модель
SD = {"nba": (13.0, 18.0), "el": (11.5, 15.0), "vtb": (11.5, 15.0)}   # разброс разницы и тотала
HOME = {"nba": 2.5, "el": 3.0, "vtb": 3.0}


def phi(x):
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


def ratings(games, lg):
    fin = [g for g in games if g["league"] == lg and g["status"] == "final"]
    if not fin:
        return None
    mu = sum(g["score"][0] + g["score"][1] for g in fin) / (2 * len(fin))
    off, dfn = {}, {}
    for _ in range(30):  # простая итерация: очки = среднее + атака - защита соперника (+ дом), со сжатием к среднему
        so, sd, n = {}, {}, {}
        for g in fin:
            for t, o, pts, h in ((g["home"], g["away"], g["score"][0], 1), (g["away"], g["home"], g["score"][1], -1)):
                e = pts - mu - h * HOME[lg] / 2
                so[t] = so.get(t, 0) + e + dfn.get(o, 0)
                sd[o] = sd.get(o, 0) + (-e + off.get(t, 0))
                n[t] = n.get(t, 0) + 1
                n.setdefault(o, 0)
        k = 5  # «виртуальные» средние матчи — сжатие
        off = {t: so.get(t, 0) / (n.get(t, 0) + k) for t in n}
        dfn = {t: sd.get(t, 0) / (n.get(t, 0) + k) for t in n}
    return mu, off, dfn


def model(g, rt, od):
    lg = g["league"]
    mu, off, dfn = rt
    eh = mu + HOME[lg] / 2 + off.get(g["home"], 0) - dfn.get(g["away"], 0)
    ea = mu - HOME[lg] / 2 + off.get(g["away"], 0) - dfn.get(g["home"], 0)
    sdm, sdt = SD[lg]
    p1 = round(100 * phi((eh - ea) / sdm))
    p1 = min(97, max(3, p1))
    m = dict(p1=p1, p2=100 - p1, exp=[round(eh), round(ea)], src="jarvis-rating")
    o = od.get((lg, low(TEAMS[g["home"]].get("_src")), low(TEAMS[g["away"]].get("_src"))))
    tl = o["total"] if o and o.get("total") else math.floor(eh + ea) + 0.5
    m["total"] = dict(line=tl, over=round(100 * (1 - phi((tl - eh - ea) / sdt))))
    if o and o.get("spread") is not None:
        hl = o["spread"]            # фора хозяев у букмекера, напр. -5.5
    else:
        mg = eh - ea
        hl = -(math.floor(abs(mg)) + 0.5) if mg >= 0 else math.floor(abs(mg)) + 0.5
    fav_home = hl <= 0
    line = -abs(hl)
    margin = (eh - ea) if fav_home else (ea - eh)
    m["spread"] = dict(team="home" if fav_home else "away", line=line, cover=round(100 * phi((margin + line) / sdm)))
    m["odds"] = dict(p1=o["p1"], p2=o["p2"]) if o and o.get("p1") and o.get("p2") else None
    return m


# ---------------------------------------------------------------- эмблемы
def logos():
    os.makedirs(LOGOS, exist_ok=True)
    have = {f.rsplit(".", 1)[0]: f for f in os.listdir(LOGOS)}
    got = 0
    for t in TEAMS.values():
        src = t.pop("_logo_src", None)
        if t["id"] in have:
            t["logo"] = f"/draft/basketball/logos/{have[t['id']]}"
            continue
        if not src or DRY:
            continue
        try:
            b = fetch(src, binary=True, tries=2)
            ext = "svg" if b.lstrip()[:5] in (b"<?xml", b"<svg ") else ("png" if b[:4] == b"\x89PNG" else
                                                                          "webp" if b[8:12] == b"WEBP" else "jpg")
            if len(b) < 200:
                continue
            fn = f"{t['id']}.{ext}"
            open(os.path.join(LOGOS, fn), "wb").write(b)
            t["logo"] = f"/draft/basketball/logos/{fn}"
            got += 1
        except Exception as ex:
            log("  эмблема", t["id"], ex)
    log(f"Эмблемы: скачано новых {got}, всего {len(os.listdir(LOGOS))}")


# ---------------------------------------------------------------- сборка
def main():
    base_teams()
    cpath = os.path.join(DATA, "cache.json")
    cache = json.load(open(cpath)) if os.path.exists(cpath) else {}
    games, status = [], {}
    for lg, fn in (("nba", lambda: nba(cache.setdefault("nba_days", {}))), ("el", el), ("vtb", lambda: vtb(cache.setdefault("vtb_q", {})))):
        try:
            gs = fn()
        except Exception as ex:
            log(f"!! {lg}: источник не ответил — {ex}")
            gs = []
        status[lg] = dict(games=len(gs), final=sum(g["status"] == "final" for g in gs),
                          quarters=sum("quarters" in g for g in gs))
        games += gs
    od = odds()
    lim = TODAY + dt.timedelta(days=AHEAD)
    out = []
    for lg in ("nba", "el", "vtb"):
        rt = ratings(games, lg)
        for g in games:
            if g["league"] != lg:
                continue
            g.pop("src", None)
            if g["status"] == "final":
                out.append(g)
            elif rt and dt.date.fromisoformat(g["date"]) <= lim and dt.date.fromisoformat(g["date"]) >= TODAY - dt.timedelta(days=1):
                g["model"] = model(g, rt, od)
                out.append(g)
    logos()
    used = {g["home"] for g in out} | {g["away"] for g in out}
    teams = []
    for t in TEAMS.values():
        t.pop("_src", None)
        if t["id"] in used or status[t["league"]]["games"] == 0:
            teams.append({k: v for k, v in t.items() if v is not None})
    leagues = [dict(id="nba", name="НБА", full="Национальная баскетбольная ассоциация", season=SEASON, color="#1d428a", conf=True),
               dict(id="vtb", name="Единая лига ВТБ", full="Единая лига ВТБ", season=SEASON, color="#e4002b", conf=False),
               dict(id="el", name="Евролига", full="Евролига", season=SEASON, color="#f47b20", conf=False)]
    for l in leagues:
        l["source"] = {"nba": "ESPN", "el": "API Евролиги", "vtb": "Infobasket"}[l["id"]]
        if status[l["id"]]["games"] == 0:
            l["nodata"] = True
    out.sort(key=lambda g: (g["date"], g["time"]))
    D = dict(demo=False, today=f"{TODAY}", generated=NOW.strftime("%Y-%m-%d %H:%M МСК"), status=status,
             odds=bool(od), leagues=leagues, teams=teams, games=out)
    log("Итог:", json.dumps(status, ensure_ascii=False), "| в файле матчей", len(out), "| клубов", len(teams))
    if DRY:
        return
    if not any(s["games"] for s in status.values()):
        log("!! ни один источник не ответил — live.js не трогаем")
        sys.exit(1)
    js = "/* Живые данные баскетбола: tools/bb_sync.py (ESPN, API Евролиги, Infobasket). Не править руками. */\nwindow.JVBB = " + \
         json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(os.path.join(DATA, "live.js"), "w").write(js)
    json.dump(cache, open(cpath, "w"), ensure_ascii=False)
    open(os.path.join(DATA, "sync-log.txt"), "w").write("\n".join(LOG) + "\n")


if __name__ == "__main__":
    main()
