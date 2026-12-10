# 07. Секреты: названия и где их взять

**Значения здесь не хранятся и храниться не должны.** Держать их — в менеджере паролей VSM (и на бумаге/в офлайн-копии для самого важного).
При смене аккаунта почти все выпускаются заново — ниже где.

## GitHub (Settings → Secrets and variables → Actions этого репозитория)

| Название | Что | Где выпустить |
|---|---|---|
| `TG_BOT_TOKEN` | Токен бота для резервных постов (`tg-backup`) | @BotFather → `/token`. ⚠️ сейчас стоит токен @JarvisTablePayBot — заменить на токен @jarviskaper_bot |
| `TG_CHAT_ID` | Кому слать (id VSM; несколько через запятую; id на «-» = канал/группа) | Узнать свой id, напр. у @userinfobot |

Остальные workflows работают на встроенном `GITHUB_TOKEN`, секретов не требуют.

## Сервер `/opt/jarvis/.env` (известные названия; 📥 полный список — снять с сервера как `.env.example` без значений)

| Название | Что | Где выпустить |
|---|---|---|
| `YT_CLIENT_ID`, `YT_CLIENT_SECRET` | OAuth-клиент «JARVIS Uploader» | Google Cloud Console → проект «JARVIS YouTube» → APIs & Services → Credentials |
| `YT_REFRESH_TOKEN` | Доступ к YouTube-каналу | Запустить `yt_auth.py` на сервере, войти владельцем канала (scope `youtube.upload` + `yt-analytics.readonly`) |
| `YT_SLOTS_*` (напр. `YT_SLOTS_FOOT`) | Сколько роликов в день грузить на YouTube по лиге | Настройка, не секрет |
| Токен @jarviskaper_bot ❓ название | Технический бот | @BotFather |
| Токен Instagram ❓ название | Публикация роликов | Meta for Developers (приложение + долгоживущий токен Instagram Graph API) |
| Доступ к GitHub для `jarvis-site-bot` ❓ (deploy key или токен) | Пуш сайта | GitHub → репозиторий → Settings → Deploy keys (или fine-grained token) |
| Ключ ИИ для разборов ❓ | Тексты разборов | Консоль провайдера ИИ |
| Источники линий/статистики ❓ | API-ключи данных | Кабинеты провайдеров |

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
| Регистратор домена jarvisbet.ru ❓ | DNS |
| Хостинг сервера ❓ | VPS, оплата, консоль (вход без SSH) |
| Telegram владельца | Канал @jarvibet, оба бота в BotFather, Premium |
| Google (владелец YouTube @jarvibet) | YouTube, Google Cloud, таблицы, Search Console |
| Instagram @jarvisbet_ / Meta | Ролики |
| Яндекс | Метрика 114811335, Вебмастер |
| Claude (2 аккаунта) | Проект «JarvisBet», Remote Control на сервере |

**Совет:** в Telegram, Google, GitHub включить двухфакторную защиту и сохранить резервные коды офлайн. Каналу @jarvibet добавить второго администратора (запасной аккаунт VSM) — тогда при потере основного канал не пропадёт. Ботам — то же через передачу владения (BotFather → Transfer ownership) при необходимости.
