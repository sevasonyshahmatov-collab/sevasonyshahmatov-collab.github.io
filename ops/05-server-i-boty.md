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

```
/opt/jarvis/
  .env                    ключи (НЕ читать, НЕ коммитить; нужен .env.example с названиями)
  jobs/                   обёртки заданий: team-job.sh, reels-daily.sh, reels-retry.sh, reels-report.sh …
  server/notify.py        сообщение владельцу в @jarviskaper_bot: python3 /opt/jarvis/server/notify.py "текст"
  code/team/              прогнозы, экспрессы, баннеры: team/picks/ (напр. football_day.py), render/
    team/out/<день>/      задания-посты (*.json) для team-job.sh; out/share/ — файлы для владельца
  code/main/              ролики: team/reels_daily/ (make.py plan|render, ig_queue.py, pack.py), render/reels/ (шаблоны)
  logs/<задание>/<дата>.log
  backup-meta/            копии файлов перед правками
  venv/                   Python
  tracks_owner/           музыка для роликов
/opt/jarvis-vitrina/bot/  код @JarvisTablePayBot (служба jarvis-vitrina)
/etc/systemd/system/jarvis-*.service|timer   расписание
```

Полезные команды:
```bash
systemctl list-timers 'jarvis-*' --no-pager
systemctl status jarvis-vitrina --no-pager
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
