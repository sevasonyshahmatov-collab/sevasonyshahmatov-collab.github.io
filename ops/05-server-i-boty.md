# 05. Сервер и боты

> IP-адрес, пароль root и прочие доступы — **только у VSM** (личный кабинет хостинга, менеджер паролей).
> В этот публичный репозиторий их не пишем.

## Подключение

- SSH: пользователь `root`, порт 22. Сейчас вход по паролю, ключей нет. **Рекомендация:** перейти на вход по SSH-ключу (сначала добавить свой ключ в `/root/.ssh/authorized_keys`, потом выключить пароль — иначе потеряете доступ).
- Без пароля для Claude: **Remote Control** — на сервере в tmux работают `claude remote-control` (`rc` — основной аккаунт Claude, `rc2` — второй). Новый чат подключается из приложения Claude.
- Часовой пояс сервера: Europe/Moscow.

## Что читать на сервере первым

`/opt/jarvis/CLAUDE.md` (правила), `/opt/jarvis/PREDICTIONS-HANDOVER.md` (прогнозы), `/opt/jarvis/PROGRESS.md` (журнал, только дописывать в конец), `/opt/jarvis/RESTORE.md` (восстановление).
📥 Скопировать их в приватный репозиторий-резерв (см. [08](08-chego-ne-hvataet.md)).

## Структура

Сервер: Ubuntu, часовой пояс МСК, 4 ГБ памяти, всё работает под root.

```
/opt/jarvis/
  .env                    ключи (НЕ читать, НЕ коммитить; названия — в 07-sekrety.md)
  jobs/                   скрипты заданий: lib.sh (общая обвязка), team-job.sh (черновики владельцу с кнопками),
                          picks-data.sh, reels-daily.sh, reels-retry.sh, reels-report.sh …
  server/hook.py          приёмник заданий от бота (служба jarvis-hook; заменил GitHub Actions itogi.yml)
  server/notify.py        сообщение владельцу: python3 /opt/jarvis/server/notify.py "текст"
  server/mask.py          вычищает ключи из журналов
  code/main|team|v3a      рабочие копии веток кода (с GitHub):
    team/  прогнозы, экспрессы, баннеры (team/picks/, render/); team/out/<день>/ — задания-посты
    main/  ролики (team/reels_daily/: make.py plan|render, ig_queue.py, pack.py; шаблоны render/reels/)
    v3a/   сайт v3a
  site/                   клон репозитория сайта (отсюда пушит jarvis-site-bot)
  .claude/skills/         навыки Claude: jarvis-picks, jarvis-recap, jarvis-send, jarvis-postmatch, jarvis-troubleshoot
  logs/<задание>/<дата>.log, out/, backup-meta/ (копии перед правками), venv/, tracks_owner/ (музыка роликов)
/opt/jarvis-vitrina/
  bot/bot.py              бот-витрина (служба jarvis-vitrina)
  data/                   football.json, results_*.json
  sync/*.gs               Apps Script синхронизации Google-таблиц КХЛ/НХЛ
/etc/systemd/system/jarvis-*.service|timer   расписание (см. 03-raspisanie.md)
```

Веб-сервер — Caddy; также стоят docker и fail2ban.

**Claude на сервере:** API-ключ Anthropic не используется. Claude работает по подписке через CLI, два аккаунта: основной (работа, Remote Control `rc`) и второй — для прогнозов и экспрессов (`claude -p` в таймерах `picks-*`, Remote Control `rc2`, `CLAUDE_CONFIG_DIR=/root/.claude-acc2`). ⚠️ Прогнозы зависят от лимитов второго аккаунта: 10.12 упали на недельном и 5-часовом лимитах.

Полезные команды:
```bash
systemctl list-timers 'jarvis-*' --no-pager
systemctl status jarvis-vitrina jarvis-hook caddy --no-pager
journalctl -u jarvis-<задание> --since today --no-pager | tail -50
tail -50 /opt/jarvis/logs/<задание>/$(date +%F).log
```

## Бот 1 — @jarviskaper_bot («Капер Jarvis», технический)

- Кому: только владельцу (VSM). Сюда приходит всё техническое: посты-предложения, сбои, архивы, отчёты.
- Пост-предложение: баннер/купон + текст + кнопки **«Опубликовать» / «Редактировать» / «Не надо»**. «Опубликовать» отправляет пост в канал @jarvibet. Итог потом приходит ответом.
- Шлётся через `jobs/team-job.sh team/out/<день>/<задание>.json` или `server/notify.py`.
- Правило для Claude: прогнозы и посты — **только черновиком владельцу в этот бот**, в канал — никогда, кнопку «Опубликовать» не нажимать.
- 📥 Код кнопок и публикации в канал — забрать с сервера.

## Бот 2 — @JarvisTablePayBot (платная витрина)

- ❓ Сверить: по описанию с сервера в `/opt/jarvis-vitrina/bot` работает бот-витрина, а сессия на ПК назвала его @jarviskaper_bot. Код в `bot-code` (оплата, тарифы, таблицы) — это платный бот. Какой токен у какой службы — проверить на сервере и поправить этот раздел.
- Код: `/opt/jarvis-vitrina/bot`, aiogram 3.13.1. Копия изменённых нами `bot.py` и `texts.py` — в файлах проекта Claude (`tg-bot/bot-code/`), остального кода в репозитории нет.
- Модули: `config` (тарифы, периоды, `SHEETS`, `ADMIN_IDS`, реквизиты карты, `DB_PATH`, `FOOT_ON`), `texts`, `storage` (база), `rusync`/`rudb` (основная база подписчиков — в России), `banners`, `constructor_bot` (конструктор ~60 событий), `lineup_alerts` (составы), `delivery` (рассылка), `results_view`, `match_day`, `pro_pages`, `reminder` (~13:00), `offer` (скидка первых 48 ч), `football`, `free`, `bank`/`bank_more` («Мой банк»).
- Оплата: Звёзды Telegram (`currency="XTR"`) и карта (ручное подтверждение админом). После оплаты — доступ к Google-таблицам по e-mail подписчика до конца периода.
- Демо: 3 дня + 1 расчёт. Тарифы/оплату (`banners.swap`) без VSM не трогать.
- Команды админа: `/stats`, `/users`, `/grant <id> <тариф> <дней>`, `/refund`; для всех — `/terms`, `/paysupport`; deep-link `start=site_home|site_hockey|site_table`.
- Оформление: стиль «Подиум» (3D-картинки, MP4-анимации) — `draft/bot/` (`kit.html`), мини-приложение `https://jarvisbet.ru/draft/bot/app.html` подключено в BotFather. Reply-кнопки не переименовывать: текст кнопки = ключ действия.
- Переменные окружения, видимые в коде: `ADMIN_CONTACT`, `WEBAPP_URL` (+ токен бота и др. в `.env`, 📥 уточнить названия).

## Ролики (YouTube + Instagram)

- `youtube_upload.py`: YouTube Data API v3, `videos.insert` (private + `publishAt`), `thumbnails.set`. Ключи из `.env`: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`. Токен получали `yt_auth.py` (scope `youtube.upload` + `yt-analytics.readonly`).
- Квота 10 000 ед/день, `videos.insert` = 1 600 → максимум ~6 загрузок/день: по 2 на НХЛ, КХЛ, футбол (`YT_SLOTS_*`). Заявка на повышение квоты (YouTube API Audit) подготовлена, не отправлена.
- Instagram: очередь `ig_queue.py`, служба `jarvis-ig-queue`, лимит API 50 публикаций/сутки (футбол ≤ 20). Не позже чем за 30 мин до матча.
- Футбольные ролики в бот не присылать (VSM 05.12).

## Сайт с сервера

`jarvis-site-bot` пушит в GitHub по расписанию (см. [03](03-raspisanie.md)). 📥 Забрать: скрипт генерации, шаблоны страниц, способ доступа к GitHub (deploy key / токен — только название и где выпускается).
