# Генератор ДЕМО-данных для черновика draft/basketball/.
# Названия клубов настоящие, ВСЕ цифры (счета, таблицы, проценты) — выдуманы для примера вёрстки.
# Настоящие данные должен класть бот в тот же формат (см. ../README.md).
import json, random, math, datetime as dt
R = random.Random(20261211)
TODAY = dt.date(2026, 12, 11)

NBA = [  # id, имя, коротко, abbr, цвет1, цвет2, конференция
 ("atl","Атланта Хокс","Атланта","ATL","#e03a3e","#fdb927","E"),("bos","Бостон Селтикс","Бостон","BOS","#007a33","#ba9653","E"),
 ("bkn","Бруклин Нетс","Бруклин","BKN","#111111","#ffffff","E"),("cha","Шарлотт Хорнетс","Шарлотт","CHA","#1d1160","#00788c","E"),
 ("chi","Чикаго Буллз","Чикаго","CHI","#ce1141","#111111","E"),("cle","Кливленд Кавальерс","Кливленд","CLE","#860038","#fdbb30","E"),
 ("det","Детройт Пистонс","Детройт","DET","#c8102e","#1d42ba","E"),("ind","Индиана Пэйсерс","Индиана","IND","#002d62","#fdbb30","E"),
 ("mia","Майами Хит","Майами","MIA","#98002e","#f9a01b","E"),("mil","Милуоки Бакс","Милуоки","MIL","#00471b","#eee1c6","E"),
 ("nyk","Нью-Йорк Никс","Нью-Йорк","NYK","#006bb6","#f58426","E"),("orl","Орландо Мэджик","Орландо","ORL","#0077c0","#c4ced4","E"),
 ("phi","Филадельфия Сиксерс","Филадельфия","PHI","#006bb6","#ed174c","E"),("tor","Торонто Рэпторс","Торонто","TOR","#ce1141","#111111","E"),
 ("was","Вашингтон Уизардс","Вашингтон","WAS","#002b5c","#e31837","E"),
 ("dal","Даллас Маверикс","Даллас","DAL","#00538c","#b8c4ca","W"),("den","Денвер Наггетс","Денвер","DEN","#0e2240","#fec524","W"),
 ("gsw","Голден Стэйт Уорриорз","Голден Стэйт","GSW","#1d428a","#ffc72c","W"),("hou","Хьюстон Рокетс","Хьюстон","HOU","#ce1141","#c4ced4","W"),
 ("lac","Лос-Анджелес Клипперс","Клипперс","LAC","#c8102e","#1d428a","W"),("lal","Лос-Анджелес Лейкерс","Лейкерс","LAL","#552583","#fdb927","W"),
 ("mem","Мемфис Гриззлис","Мемфис","MEM","#5d76a9","#12173f","W"),("min","Миннесота Тимбервулвз","Миннесота","MIN","#0c2340","#78be20","W"),
 ("nop","Нью-Орлеан Пеликанс","Нью-Орлеан","NOP","#0c2340","#c8102e","W"),("okc","Оклахома-Сити Тандер","Оклахома","OKC","#007ac1","#ef3b24","W"),
 ("phx","Финикс Санз","Финикс","PHX","#1d1160","#e56020","W"),("por","Портленд Трэйл Блэйзерс","Портленд","POR","#e03a3e","#111111","W"),
 ("sac","Сакраменто Кингз","Сакраменто","SAC","#5a2d81","#63727a","W"),("sas","Сан-Антонио Сперс","Сан-Антонио","SAS","#111111","#c4ced4","W"),
 ("uta","Юта Джаз","Юта","UTA","#002b5c","#f9a01b","W"),
]
VTB = [
 ("cska","ЦСКА","ЦСКА","ЦСК","#c8102e","#1c3f94"),("zenit","Зенит","Зенит","ЗЕН","#0097d7","#ffffff"),
 ("unics","УНИКС","УНИКС","УНК","#00843d","#ffffff"),("lokokuban","Локомотив-Кубань","Локомотив-К","ЛОК","#d50032","#00843d"),
 ("parma","Парма","Парма","ПАР","#002d72","#e4002b"),("avtodor","Автодор","Автодор","АВТ","#003da5","#ffffff"),
 ("nn","Нижний Новгород","Нижний Новгород","ННВ","#e4002b","#ffffff"),("samara","Самара","Самара","САМ","#0050a0","#ffcc00"),
 ("mbamai","МБА-МАИ","МБА-МАИ","МБА","#111111","#c8102e"),("enisey","Енисей","Енисей","ЕНС","#1e3c8c","#ffffff"),
 ("uralmash","Уралмаш","Уралмаш","УРЛ","#f39200","#111111"),("astana","Астана","Астана","АСТ","#00afca","#fec50c"),
 ("dinamo","Динамо Москва","Динамо","ДИН","#0033a0","#ffffff"),
]
EL = [
 ("real","Реал Мадрид","Реал","RMB","#ffffff","#3b2a8c"),("barca","Барселона","Барселона","BAR","#a50044","#004d98"),
 ("oly","Олимпиакос","Олимпиакос","OLY","#e4002b","#ffffff"),("pao","Панатинаикос","Панатинаикос","PAO","#007a3d","#ffffff"),
 ("fener","Фенербахче","Фенербахче","FEN","#163962","#ffed00"),("efes","Анадолу Эфес","Эфес","EFS","#002f6c","#e4002b"),
 ("monaco","Монако","Монако","MON","#e30613","#ffffff"),("partizan","Партизан","Партизан","PAR","#111111","#ffffff"),
 ("zvezda","Црвена Звезда","Црвена Звезда","CZV","#e4002b","#ffffff"),("zalgiris","Жальгирис","Жальгирис","ZAL","#006233","#ffffff"),
 ("maccabi","Маккаби Тель-Авив","Маккаби","MTA","#ffd100","#003da5"),("bayern","Бавария","Бавария","FCB","#dc052d","#ffffff"),
 ("virtus","Виртус Болонья","Виртус","VIR","#111111","#ffffff"),("milano","Олимпия Милан","Милан","MIL","#e4002b","#ffffff"),
 ("baskonia","Баскония","Баскония","BKN","#003da5","#e4002b"),("valencia","Валенсия","Валенсия","VBC","#f39200","#111111"),
 ("paris","Париж","Париж","PAR","#111111","#d4af37"),("asvel","АСВЕЛ","АСВЕЛ","ASV","#111111","#e4002b"),
 ("hapoel","Хапоэль Тель-Авив","Хапоэль","HTA","#e4002b","#ffffff"),("dubai","Дубай","Дубай","DUB","#0a2240","#c9a227"),
 ("besiktas","Бешикташ","Бешикташ","BJK","#111111","#ffffff"),
]
LEAGUES = [
 dict(id="nba",name="НБА",full="Национальная баскетбольная ассоциация",season="2026/27",color="#1d428a",base=113,start=dt.date(2026,10,21),gpw=3.5,times=["03:00","03:30","04:00","05:00","06:00"],conf=True),
 dict(id="vtb",name="Единая лига ВТБ",full="Единая лига ВТБ",season="2026/27",color="#e4002b",base=83,start=dt.date(2026,10,1),gpw=1.7,times=["17:00","19:30","20:00"],conf=False),
 dict(id="el",name="Евролига",full="Евролига",season="2026/27",color="#f47b20",base=82,start=dt.date(2026,10,1),gpw=2,times=["20:00","21:00","21:45","22:30"],conf=False),
]
teams = {}; games = []
def addteams(lg, rows):
    for r in rows:
        tid = lg["id"] + "-" + r[0]
        teams[tid] = dict(id=tid, league=lg["id"], name=r[1], short=r[2], abbr=r[3], c1=r[4], c2=r[5],
                          conf=(r[6] if len(r) > 6 else None), off=R.gauss(0, 4), dfn=R.gauss(0, 4), pace=R.gauss(0, 2.5))
addteams(LEAGUES[0], NBA); addteams(LEAGUES[1], VTB); addteams(LEAGUES[2], EL)

def sim(h, a, base):
    H, A = teams[h], teams[a]
    eh = base + 1.6 + H["off"] - A["dfn"] + (H["pace"] + A["pace"]) / 2
    ea = base - 1.6 + A["off"] - H["dfn"] + (H["pace"] + A["pace"]) / 2
    sh, sa = round(R.gauss(eh, 11 if base > 100 else 9)), round(R.gauss(ea, 11 if base > 100 else 9))
    q = lambda s: [s // 4 + (1 if i < s % 4 else 0) + R.choice([-3, -1, 0, 1, 3]) for i in range(4)]
    qh, qa = q(sh), q(sa)
    qh[3] += sh - sum(qh); qa[3] += sa - sum(qa)
    ot = 0
    while sh == sa:
        ot += 1; x, y = R.randint(6, 15), R.randint(6, 15); sh += x; sa += y
    return sh, sa, qh, qa, ot, eh, ea

gid = 0; gp = {}
for lg in LEAGUES:
    ids = [t for t in teams if teams[t]["league"] == lg["id"]]
    d = lg["start"]
    while d < TODAY + dt.timedelta(days=3):
        pool = ids[:]; R.shuffle(pool); pool.sort(key=lambda t: gp.get(t, 0))
        if lg["id"] == "nba": n = R.randint(4, 7)
        elif lg["id"] == "vtb": n = 3 if d.weekday() in (4, 5, 6) else (2 if d.weekday() == 1 else 0)
        else: n = 10 if d.weekday() in (1, 3) else (0 if d.weekday() not in (2, 4) else 0)
        if lg["id"] == "el" and d.weekday() in (1, 3): n = 10
        if lg["id"] == "el" and d.weekday() == 4 and d >= TODAY: n = 5
        for k in range(min(n, len(pool) // 2)):
            h, a = pool[2 * k], pool[2 * k + 1]
            if R.random() < .5: h, a = a, h
            if d < TODAY: gp[h] = gp.get(h, 0) + 1; gp[a] = gp.get(a, 0) + 1
            gid += 1
            g = dict(id=f"{lg['id']}-{d:%m%d}-{teams[h]['abbr'].lower()}-{teams[a]['abbr'].lower()}-{gid}", league=lg["id"],
                     date=d.isoformat(), time=R.choice(lg["times"]), home=h, away=a)
            sh, sa, qh, qa, ot, eh, ea = sim(h, a, lg["base"])
            if d < TODAY:
                g.update(status="final", score=[sh, sa], quarters=[qh, qa], ot=ot)
            else:
                diff = eh - ea; p1 = 1 / (1 + math.exp(-diff / 6.5))
                tot = eh + ea; line = math.floor(tot) + 0.5; spread = -round(diff * 2) / 2 or -0.5
                g.update(status="scheduled", model=dict(p1=round(p1 * 100), p2=100 - round(p1 * 100),
                         exp=[round(eh), round(ea)], total=dict(line=line, over=round(50 + (tot - line) * 4)),
                         spread=dict(team="home" if spread <= 0 else "away", line=spread if spread <= 0 else -spread, cover=R.randint(48, 58)),
                         odds=dict(p1=round(1 / max(p1, .08) * 0.94, 2), p2=round(1 / max(1 - p1, .08) * 0.94, 2))))
            games.append(g)
        d += dt.timedelta(days=1)
for t in teams.values():
    for k in ("off", "dfn", "pace"): t.pop(k)
out = dict(demo=True, generated="2026-12-11", note="ДЕМО: названия клубов настоящие, все цифры выдуманы для примера вёрстки.",
           leagues=[{k: v for k, v in l.items() if k in ("id", "name", "full", "season", "color", "conf")} for l in LEAGUES],
           teams=list(teams.values()), games=games)
s = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
open("demo.json", "w").write(s)
open("demo.js", "w").write("window.JVBB=" + s + ";\n")
print(len(teams), "teams", len(games), "games", len(s) // 1024, "KB")
