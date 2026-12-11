# 07. Секреты: названия и где их взять

**Значения здесь не хранятся и храниться не должны.** Держать их — в менеджере паролей VSM (и на бумаге/в офлайн-копии для самого важного).
При смене аккаунта почти все выпускаются заново — ниже где.

## GitHub (Settings → Secrets and variables → Actions этого репозитория)

| Название | Что | Где выпустить |
|---|---|---|
| `TG_BOT_TOKEN` | Токен бота для резервных постов (`tg-backup`) | @BotFather → `/token`. ⚠️ сейчас стоит токен @JarvisTablePayBot — заменить на токен @jarviskaper_bot |
| `TG_CHAT_ID` | Кому слать (id VSM; несколько через запятую; id на «-» = канал/группа) | Узнать свой id, напр. у @userinfobot |

Остальные workflows работают на встроенном `GITHUB_TOKEN`, секретов не требуют.

## Сервер `/opt/jarvis/.env` (названия сняты с сервера 11.12)

| Название | Что | Где выпустить |
|---|---|---|
| `TG_BOT_TOKEN` | Токен бота на сервере | @BotFather → `/token` |
| `SITE_TOKEN`, `SITE_REPO`, `SITE_URL` | Доступ `jarvis-site-bot` к этому репозиторию и адрес сайта | GitHub → Settings → Developer settings → Fine-grained token (доступ Contents: write к репозиторию сайта) |
| `APISPORTS_KEY` | Данные матчей (API-Sports) | Кабинет api-sports.io |
| `ODDS_API_KEY` | Коэффициенты (The Odds API) | Кабинет the-odds-api.com |
| `GEMINI_API_KEY` | ИИ Google Gemini (тексты/разборы) | Google AI Studio → API keys |
| `IG_TOKEN`, `IG_USER_ID` | Публикация в Instagram (Graph API); токен продлевает таймер `ig-token` | Meta for Developers → приложение → Instagram Graph API |
| `YT_CLIENT_ID`, `YT_CLIENT_SECRET` | OAuth-клиент «JARVIS Uploader» | Google Cloud Console → проект «JARVIS YouTube» → Credentials |
| `YT_REFRESH_TOKEN` | Доступ к YouTube-каналу | `yt_auth.py` на сервере, вход владельцем канала (scope `youtube.upload` + `yt-analytics.readonly`) |
| `REGRU_*` | API регистратора домена REG.RU | Личный кабинет REG.RU → API |
| `TRACKS_*` | Музыка для роликов | ❓ уточнить сервис |
| `YT_SLOTS_*` | Сколько роликов в день на YouTube по лиге | Настройка, не секрет |

Anthropic API-ключа нет: Claude работает по подписке через CLI (вход в аккаунт командой `claude` на сервере).
Проверка живости ключей — таймер `check-keys` (пн 10:00).

## Бот-витрина `/opt/jarvis-vitrina/bot` (config / .env)

| Название | Что | Где |
|---|---|---|
| Токен @JarvisTablePayBot ❓ название | Бот | @BotFather |
| `ADMIN_CONTACT` | Ник для связи | Настройка |
| `WEBAPP_URL` | Мини-приложение (`https://jarvisbet.ru/draft/bot/app.html`) | Настройка |
| `ADMIN_IDS` | Telegram id админов | Настройка (`config.py`) |
| `SHEETS` | ID Google-таблиц по тарифам | Из адресов таблиц в Google Drive |
| Ключ сервисного аккаунта Google ❓ | Выдача доступа к таблицам по e-mail | Google Cloud → IAM → Service accounts → Keys; e-mail сервисного аккаунта должен быть редактором таблиц |
| `CARD_DETAILS` | Реквизиты для оплаты картой | VSM |
| `DB_PATH` / доступ к российской базе (`rudb`) ❓ | База подписчиков | Хостинг базы 📥 уточнить |
| Платежи Звёздами | Отдельного ключа не нужно (`provider_token=""`) | — |

## Аккаунты (не секреты, но нужны для входа)

| Аккаунт | Что даёт |
|---|---|
| GitHub `sevasonyshahmatov-collab` | Репозиторий, Pages, Actions |
| Регистратор домена jarvisbet.ru — REG.RU (судя по `REGRU_*`) | DNS |
| Хостинг сервера ❓ | VPS, оплата, консоль (вход без SSH) |
| Telegram владельца | Канал @jarvibet, оба бота в BotFather, Premium |
| Google (владелец YouTube @jarvibet) | YouTube, Google Cloud, таблицы, Search Console |
| Instagram @jarvisbet_ / Meta | Ролики |
| Яндекс | Метрика 114811335, Вебмастер |
| Claude (2 аккаунта, подписка) | Проект «JarvisBet», Remote Control; второй аккаунт делает прогнозы и экспрессы |
| API-Sports, The Odds API, Google AI Studio | Данные, кэфы, ИИ (платные/лимитные ключи) |
| Яндекс-диск, Google Drive | Облачные копии сервера (rclone, пока не подключены) |

**Совет:** в Telegram, Google, GitHub включить двухфакторную защиту и сохранить резервные коды офлайн. Каналу @jarvibet добавить второго администратора (запасной аккаунт VSM) — тогда при потере основного канал не пропадёт. Ботам — то же через передачу владения (BotFather → Transfer ownership) при необходимости.
