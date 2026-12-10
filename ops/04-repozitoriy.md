# 04. Как устроен этот репозиторий

- GitHub Pages, ветка `main` = прод, файлы `CNAME` (jarvisbet.ru) и `.nojekyll`. Сборки нет: всё статическое HTML/JS/CSS/JSON.
- Клон в облаке Claude неглубокий: для старой истории `git fetch --deepen=400`.

## Кто коммитит

| Автор | Что |
|---|---|
| `jarvis-site-bot` | Сервер: данные и сгенерированные страницы |
| `jarvis-results-sync` | Actions: итоги и прогнозы из канала |
| `jarvis-seo-sync` | Actions: SEO после бота |
| `jarvis-tg-backup` | Actions: отметки резервных постов |
| `sevasonyshahmatov-collab` / Claude | Ручная работа через PR |

## Папки

| Путь | Что |
|---|---|
| `index.html`, `home5.js`, `skin/` | Главная (светлая), шапка `skin/hdr5.js`, подвал `skin/footer5.js`, итоги `skin/stats5.js/.css`, прокрутка Lenis `skin/skin5.js` |
| `results.html` | Страница итогов (шаблон статистики, все виды спорта) |
| `hockey/`, `football/` | Разделы спорта: тренды, купон, таблица, игроки, лиги |
| `khl/ nhl/ epl/ laliga/ seriea/ bundesliga/ ligue1/ rpl/ ucl/ uel/` | Страницы лиг, команд и матчей (генерирует бот) |
| `assets/` | `nav.js` (шапка, загрузчик страницы матча), `match-v6.js`/`match-v6f.js` (страница матча хоккей/футбол), `trends6.js`, `team.js`, `consent.js` (cookie + Метрика) |
| `assets/em/<slug>.webp`, `assets/em/s/` | Эмблемы хоккейных клубов (полные / лёгкие 128 px) |
| `assets/fc/`, `assets/fc/s/` | Эмблемы футбольных клубов |
| `data/` | Данные: `results.json` (итоги), `forecasts.json` (прогнозы), `today.json` (матчи дня), `lines.json` (кэфы П1/Х/П2), `model.json`, `khl-*/nhl-*.json` (матчи по дням), `deckbg/` (фоны клубов), `tg-deleted.json`, `tg-backup/state.json` |
| `stats/published.json` | Опубликованные ординары КХЛ/НХЛ с итогом (пишет бот) |
| `football/data/football.json` | Футбольные данные бота |
| `app/` | Старое мини-приложение (бот перезаписывает) |
| `shorts/`, `shorts/en/` | Страницы для проверки Google (YouTube API): описание, политика, условия |
| `privacy.html`, `legal.html` | Политика конфиденциальности, правовая информация |
| `draft/` | **Черновики** (закрыты в robots.txt): `draft/tg/` (шаблоны постов, студия `draft/tg/studio/`, матчи дня `draft/tg/md2/`, резерв `draft/tg/auto/`), `draft/bot/` (оформление бота, мини-приложение `app.html`, пакет `kit.html`), `draft/logo/`, `draft/shorts/` и др. |
| `tools/` | Скрипты автоматизации (ниже) |
| `ops/` | Эта папка |
| `google664b7b36d2dd4dfb.html` | Подтверждение Google — **не удалять** |

## Скрипты `tools/`

| Файл | Что делает |
|---|---|
| `results_sync.py` | Собирает итоги в `data/results*.json/js` |
| `express_sync.py` | Разбор ленты канала: экспрессы, «Двойник», футбол, итоги-ответы; `EXCLUDE_IDS` — исключённые посты |
| `forecasts_sync.py` | Прогнозы до матча → `data/forecasts.json/js` |
| `channel_cleanup.py` | Сверка с каналом раз в 6 ч: удалённые посты убираются с сайта |
| `seo_sync.py` + `seo-config.json` + `seo-lastmod.json` | SEO после бота (`index_open` — открыт ли поиск) |
| `tg_backup.py` + `tg_render.js` | Резервные посты (PNG 2160×2700 через Playwright) |
| `shorts_pages.py` | Генератор страниц `/shorts/` |
| `khl_photos_cut.py`, `check_*.js` | Служебные (фото, проверки вёрстки) |

## Как вносить изменения (порядок работы)

1. Черновик кладётся в `draft/<тема>/` → живая ссылка `https://jarvisbet.ru/draft/<тема>/` (появляется через ~1–2 мин после слияния).
2. Боевые страницы меняются **только после явного «ок»/«да» VSM**.
3. Из облака Claude прямой push в `main` закрыт: ветка `claude/<тема>-…` → PR → слияние через API после «да» VSM.
4. Force-push в слитую ветку нельзя: новая ветка. YAML workflows проверять `yaml.safe_load` (в `run:` нельзя «: » без кавычек).
5. Перед коммитом в прод — `git pull`: бот коммитит часто.

## Как проверять без доступа к jarvisbet.ru

Из облака Claude недоступны jarvisbet.ru, t.me, mc.yandex.ru, web.archive.org. Проверка — локально: Playwright с `page.route` (подмена файлов из репозитория). Для Lenis в headless подменять `navigator.hardwareConcurrency = 8`. Ленту t.me читают только GitHub Actions.
