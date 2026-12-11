# 09. Восстановление: пошаговые чек-листы

Выберите сценарий. Порядок важен: сначала то, без чего не работает остальное.

---

## Сценарий А. Пропал аккаунт GitHub (сервер и Telegram живы)

1. [ ] Новый аккаунт GitHub (включить 2FA). Создать репозиторий `<новый-логин>.github.io` (публичный).
2. [ ] Залить в него последнюю копию этого репозитория (клон с ПК / зеркало на запасном аккаунте):
   `git remote set-url origin https://github.com/<новый-логин>/<новый-логин>.github.io.git && git push -u origin main`
3. [ ] Settings → Pages: Source = ветка `main`, папка `/`. Custom domain = `jarvisbet.ru`, включить Enforce HTTPS.
4. [ ] DNS домена у регистратора: если был CNAME на старый `*.github.io` — поменять на `<новый-логин>.github.io`; A-записи GitHub Pages (185.199.108.153, .109, .110, .111) не меняются.
5. [ ] Settings → Actions → General: разрешить workflows, «Read and write permissions» для `GITHUB_TOKEN`.
6. [ ] Секреты Actions (`TG_BOT_TOKEN`, `TG_CHAT_ID`) — заново, см. [07](07-sekrety.md). `tg-backup` не включать без одобренного формата.
7. [ ] **Сервер:** выдать `jarvis-site-bot` доступ к новому репозиторию (новый deploy key с правом записи или токен) и поменять адрес `origin` в его рабочей копии на сервере. Проверить: в течение ~3 ч появился коммит «Прогнозы и итоги ДАТА».
8. [ ] Запустить вручную «Итоги и прогнозы канала» (Actions → Run workflow) и проверить `https://jarvisbet.ru/results.html`.
9. [ ] Google Search Console / Яндекс Вебмастер — подтверждения уже в файлах сайта, ничего делать не нужно.

## Сценарий Б. Пропал сервер (или доступ к нему)

1. [ ] Новый VPS (Ubuntu, часовой пояс `Europe/Moscow`: `timedatectl set-timezone Europe/Moscow`). Вход по SSH-ключу.
2. [ ] Склонировать приватный репозиторий-резерв сервера (см. [08](08-chego-ne-hvataet.md)) в `/opt/jarvis` и `/opt/jarvis-vitrina/bot`.
3. [ ] Python venv: `python3 -m venv /opt/jarvis/venv && /opt/jarvis/venv/bin/pip install -r requirements.txt`; системные пакеты (ffmpeg, шрифты, браузер для рендера).
4. [ ] Восстановить `.env` из зашифрованной копии (или выпустить ключи заново по [07](07-sekrety.md)): `TG_BOT_TOKEN`, `SITE_*`, `APISPORTS_KEY`, `ODDS_API_KEY`, `GEMINI_API_KEY`, `IG_*`, `YT_*`, `REGRU_*`, `TRACKS_*`.
   Поставить Caddy, docker, fail2ban, rclone (подключить Яндекс-диск и Google Drive). Войти в оба аккаунта Claude: `claude` и `CLAUDE_CONFIG_DIR=/root/.claude-acc2 claude`.
5. [ ] Восстановить базу подписчиков из дампа (или из российской базы `rudb`).
6. [ ] Скопировать `jarvis-*.service`/`.timer` в `/etc/systemd/system/`, затем `systemctl daemon-reload && systemctl enable --now jarvis-vitrina jarvis-hook` и все таймеры из [03](03-raspisanie.md) (кроме отключённых `domain-watch`, `night-nudge`, `night-report`).
7. [ ] Доступ к GitHub для `jarvis-site-bot`: `SITE_TOKEN` и клон сайта в `/opt/jarvis/site`.
8. [ ] Проверка: `systemctl list-timers 'jarvis-*'`; `python3 /opt/jarvis/server/notify.py "тест"` — сообщение пришло в @jarviskaper_bot; @JarvisTablePayBot отвечает на /start; ближайший таймер прогнозов прислал пост-предложение; коммит сайта появился.
9. [ ] Claude на сервере: установить Claude Code, запустить `claude remote-control` в tmux (`rc`, `rc2`).
10. [ ] Пока сервера нет: сайт продолжает работать (статистика из канала обновляется через Actions), но новых матчей/прогнозов/роликов не будет. Посты можно собирать вручную в студии `https://jarvisbet.ru/draft/tg/studio/` (работает офлайн).

## Сценарий В. Пропал аккаунт Telegram

1. [ ] Если заранее добавлен второй админ канала @jarvibet — войти им и сделать его владельцем. Если нет — канал не вернуть, создать новый и сообщить подписчикам (сайт, YouTube, Instagram).
2. [ ] Боты: при потере владельца в BotFather токены продолжают работать, пока их не отозвали. Новым аккаунтом создать новых ботов (`/newbot`), получить токены, вписать в `.env` сервера и в секрет `TG_BOT_TOKEN`. В мини-приложении указать `WEBAPP_URL`.
3. [ ] Поменять адреса бота/канала на сайте (шапка, подвал, ссылки `t.me/...`): поиск по репозиторию `grep -rl "jarvibet\|JarvisTablePayBot" --include=*.html --include=*.js`, и в шаблонах сервера.
4. [ ] `TG_CHAT_ID` и `ADMIN_IDS` — новый id владельца.
5. [ ] Если сменилось имя канала — поправить в `tools/express_sync.py`, `forecasts_sync.py`, `channel_cleanup.py` адрес ленты `t.me/s/jarvibet`.

## Сценарий Г. Пропал аккаунт Google

1. [ ] YouTube-канал: восстановление через Google; если невозможно — новый канал.
2. [ ] Новый проект Google Cloud, включить YouTube Data API v3 и YouTube Analytics API, OAuth consent screen (страницы `https://jarvisbet.ru/shorts/en/` — политика и условия), OAuth-клиент → `YT_CLIENT_ID/SECRET`, затем `yt_auth.py` → `YT_REFRESH_TOKEN`.
3. [ ] Google-таблицы: скопировать таблицы на новый аккаунт (нужна копия!), новые ID → `SHEETS` в конфиге бота; новый сервисный аккаунт — редактор таблиц; повторно выдать доступ подписчикам (бот делает это при `/grant`).
4. [ ] Search Console: новый код подтверждения → `tools/seo-config.json` (`head_meta`) или файл в корне.

## Сценарий Д. Пропал аккаунт Claude

1. [ ] Новый аккаунт Claude, новый проект. Дать ему этот репозиторий.
2. [ ] Первым сообщением: «Прочитай папку `ops/` в репозитории — там всё устройство проекта и правила».
3. [ ] На сервере перелогинить Claude Code и перезапустить `claude remote-control`.

## Регулярная профилактика (раз в месяц)

- [ ] Клон репозитория на ПК обновлён (`git pull`), зеркало на запасном аккаунте GitHub.
- [ ] Приватный резерв сервера обновлён, дамп базы подписчиков свежий.
- [ ] Копии Google-таблиц и `.env` в зашифрованном хранилище.
- [ ] Второй админ в канале и запасные коды 2FA на месте.
- [ ] Эта папка `ops/` соответствует реальности.
