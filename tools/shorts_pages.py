# Builds JARVIS Shorts pages (app home, privacy, terms) from the site's privacy.html shell.
import re, sys, os
ROOT = '/home/user/sevasonyshahmatov-collab.github.io'
mode = sys.argv[1]          # 'draft' or 'prod'
EMAIL = sys.argv[2] if len(sys.argv) > 2 else ''
CHANNEL = sys.argv[3] if len(sys.argv) > 3 else ''
base = '/draft/shorts/' if mode == 'draft' else '/shorts/'
out_dir = os.path.join(ROOT, base.strip('/'))
os.makedirs(out_dir, exist_ok=True)

src = open(os.path.join(ROOT, 'privacy.html'), encoding='utf-8').read()
head = src[:src.index('<!--seo:begin-->')]
tail_head = src[src.index('<!--seo:end-->') + len('<!--seo:end-->'):src.index('</head>')]
head = re.sub(r'(href|src)="(?!/|https?:|#|data:)', r'\1="/', head)
tail_head = re.sub(r'(href|src)="(?!/|https?:|#|data:)', r'\1="/', tail_head)
body_end = src[src.index('</main>') + len('</main>'):]
body_end = re.sub(r'(href|src)="(?!/|https?:|#|data:)', r'\1="/', body_end)

if EMAIL:
    mail = f'<a href="mailto:{EMAIL}">{EMAIL}</a>'
    mail_en = mail
else:
    mail = '<mark class="sh-tbd">e-mail уточняется</mark>'
    mail_en = '<mark class="sh-tbd">e-mail to be added</mark>'
chan_ru = (f'<a href="{CHANNEL}" rel="noopener" target="_blank">{CHANNEL.replace("https://","")}</a>'
           if CHANNEL else '<mark class="sh-tbd">ссылка на канал уточняется</mark>')
chan_en = (f'<a href="{CHANNEL}" rel="noopener" target="_blank">{CHANNEL.replace("https://","")}</a>'
           if CHANNEL else '<mark class="sh-tbd">channel link to be added</mark>')

YT_TOS = '<a href="https://www.youtube.com/t/terms" rel="noopener" target="_blank">Условия использования YouTube</a>'
YT_TOS_EN = '<a href="https://www.youtube.com/t/terms" rel="noopener" target="_blank">YouTube Terms of Service</a>'
G_PP = '<a href="https://policies.google.com/privacy" rel="noopener" target="_blank">Политика конфиденциальности Google</a>'
G_PP_EN = '<a href="https://policies.google.com/privacy" rel="noopener" target="_blank">Google Privacy Policy</a>'
G_PERM = '<a href="https://security.google.com/settings/security/permissions" rel="noopener" target="_blank">security.google.com/settings/security/permissions</a>'
G_UDP_EN = '<a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noopener" target="_blank">Google API Services User Data Policy</a>'

CSS = """<style>
.sh-brand{display:flex;align-items:center;gap:14px;margin:0 0 18px}
.sh-brand img{width:56px;height:56px;border-radius:14px;display:block}
.sh-brand b{font:700 15px/1.2 inherit;letter-spacing:.16em;text-transform:uppercase;color:#fff}
.sh-brand span{display:block;font-size:13px;color:rgba(255,255,255,.62);letter-spacing:0;text-transform:none;font-weight:500;margin-top:3px}
.sh-tbd{background:#e3b860;color:#0a0a0a;padding:1px 6px;border-radius:4px}
.sh-links{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 0}
.sh-links a{display:inline-block;padding:10px 16px;border:1px solid rgba(255,255,255,.18);border-radius:999px;color:#fff;text-decoration:none;font-weight:600;font-size:14px}
.sh-links a:hover{border-color:#e3b860}
.sh-steps{counter-reset:s;list-style:none;padding:0}
.sh-steps li{counter-increment:s;position:relative;padding-left:40px;margin:0 0 12px}
.sh-steps li:before{content:counter(s);position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;background:#e3b860;color:#0a0a0a;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center}
.sh-en{margin-top:48px;padding-top:28px;border-top:1px solid rgba(255,255,255,.12)}
.lgd-doc a,.sh-scope{overflow-wrap:anywhere}
.sh-scope{font-family:ui-monospace,Menlo,monospace;font-size:13px;background:rgba(255,255,255,.06);padding:2px 6px;border-radius:4px}
</style>"""

BRAND = ('<div class="sh-brand"><img src="/icon-120.png" width="56" height="56" alt="Логотип JarvisBet">'
         '<div><b>JARVIS Shorts</b><span>приложение проекта JarvisBet · jarvisbet.ru</span></div></div>')
NAV = (f'<nav class="sh-links" aria-label="Документы JARVIS Shorts"><a href="{base}">О приложении</a>'
       f'<a href="{base}privacy.html">Политика конфиденциальности</a><a href="{base}terms.html">Условия использования</a><a href="{base}en/" hreflang="en" lang="en">English</a></nav>')
ED = 'Редакция от 5 декабря 2026 года'

def page(fname, title, desc, kicker, h1, lead, toc, content, canon, lang='ru', sub='', skip='К содержанию', toc_label='Содержание'):
    meta = f'<meta name="description" content="{desc}">\n'
    if mode == 'draft':
        meta += '<meta name="robots" content="noindex, nofollow">\n'
    else:
        meta += f'<link rel="canonical" href="https://jarvisbet.ru{canon}">\n'
    toc_html = ''
    if toc:
        toc_html = f'<nav class="lgd-toc" aria-label="{toc_label}">' + ''.join(f'<a href="#{a}">{t}</a>' for a, t in toc) + '</nav>\n'
    h = head.replace('<title>Политика конфиденциальности | JarvisBet</title>', f'<title>{title}</title>')
    html = (h + '<!--seo:begin-->\n' + meta + '<!--seo:end-->' + tail_head + CSS + '\n</head>\n'
            f'<body class="md lgd">\n<a class="skip" href="#main">{skip}</a>\n'
            '<header class="hd" id="hd"><div class="wrap"><a class="logo" href="/" aria-label="JARVIS, на главную">JARVIS</a></div></header>\n'
            '<main id="main">\n<section class="md-top"><div class="wrap">\n' + BRAND +
            f'<p class="md-kick">{kicker}</p>\n<h1>{h1}</h1>\n<p class="md-lead">{lead}</p>\n<p class="lgd-ed">{ED}</p>\n' + NAV +
            '\n</div></section>\n<section class="md-sec"><div class="wrap lgd-doc">\n' + toc_html + content +
            '\n</div></section>\n</main>' + body_end)
    if lang != 'ru':
        html = html.replace('<html lang="ru"', f'<html lang="{lang}"', 1)
    d = os.path.join(out_dir, sub)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, fname), 'w', encoding='utf-8').write(html)

# ---------- app home ----------
home = f"""
<h2 id="a1">Что это</h2>
<p><b>JARVIS Shorts</b> — служебное приложение сайта JarvisBet (jarvisbet.ru). Оно автоматически загружает короткие видео (YouTube Shorts) с обзорами матчей, прогнозами и итогами по хоккею и футболу на <b>собственный YouTube-канал проекта</b>: {chan_ru}.</p>
<p>Приложение не является сервисом для других людей: в нём нет регистрации, и им пользуется только владелец канала. Оно не загружает видео в чужие каналы и не читает данные других пользователей YouTube.</p>
<h2 id="a2">Как работает</h2>
<ol class="sh-steps">
<li>На сервере проекта по расписанию собирается ролик из материалов сайта: прогноз модели, составы, итоги дня.</li>
<li>Владелец канала один раз дал приложению доступ к своему аккаунту Google через стандартное окно входа Google (OAuth 2.0).</li>
<li>Приложение вызывает YouTube Data API v3 (метод <span class="sh-scope">videos.insert</span>) и загружает ролик с названием, описанием и тегами в канал владельца. Ролик загружается закрытым с датой публикации, и YouTube сам открывает его в назначенное время. Затем приложение ставит свою обложку (метод <span class="sh-scope">thumbnails.set</span>).</li>
<li>Ролики выходят несколько раз в день, чтобы зрители видели прогноз до начала матча и итог после него.</li>
</ol>
<h2 id="a3">Какие данные YouTube использует</h2>
<ul>
<li>Два разрешения: <span class="sh-scope">https://www.googleapis.com/auth/youtube.upload</span> — загрузка видео и обложек в канал владельца; <span class="sh-scope">https://www.googleapis.com/auth/yt-analytics.readonly</span> — раз в неделю общая статистика собственного канала (просмотры, время просмотра, подписки за неделю) для отчёта владельцу.</li>
<li>Приложение не читает комментарии, список подписчиков, историю просмотров и личные данные зрителей. Статистика канала приходит от YouTube только в обобщённом виде.</li>
<li>Хранятся ключ доступа (токен) владельца канала, номера загруженных роликов с отметкой о результате и недельные отчёты по каналу. Подробно — в <a href="{base}privacy.html">политике конфиденциальности</a>.</li>
<li>Доступ можно отозвать в любой момент на странице {G_PERM}.</li>
</ul>
<p>Приложение использует сервисы YouTube API (YouTube API Services). Пользуясь им, вы соглашаетесь с {YT_TOS}. Обработка данных Google описана в документе {G_PP}.</p>
<h2 id="a4">Контакты</h2>
<p>Владелец и разработчик: Шахматов Всеволод Борисович, физическое лицо, владелец сайта jarvisbet.ru. E-mail: {mail}. Telegram: <a href="https://t.me/JarvisTablePayBot" rel="noopener" target="_blank">@JarvisTablePayBot</a>.</p>

<div class="sh-en" lang="en">
<h2 id="en">In English</h2>
<p><b>JARVIS Shorts</b> is an internal application of the JarvisBet website (jarvisbet.ru). It automatically uploads short sports videos (YouTube Shorts with hockey and football match previews, predictions and results) to the project's <b>own YouTube channel</b>: {chan_en}.</p>
<p>It is not a public service: there is no sign-up and the only user is the channel owner. The app requests two OAuth scopes: <span class="sh-scope">youtube.upload</span> (calls <span class="sh-scope">videos.insert</span> and <span class="sh-scope">thumbnails.set</span> of the YouTube Data API v3) and <span class="sh-scope">yt-analytics.readonly</span> (a weekly aggregate report on the owner's own channel). It does not read comments, subscriber lists or any data of other YouTube users. Only the owner's OAuth token, the IDs of uploaded videos and weekly channel reports are stored.</p>
<p>This app uses YouTube API Services. By using it you agree to be bound by the {YT_TOS_EN}. See the {G_PP_EN}. Access can be revoked at any time at {G_PERM}.</p>
<p>Developer: Vsevolod Shakhmatov (individual, owner of jarvisbet.ru). Contact: {mail_en}.</p>
<p><a href="{base}privacy.html#en">Privacy Policy</a> · <a href="{base}terms.html#en">Terms of Service</a></p>
</div>"""
page('index.html', 'JARVIS Shorts — автозагрузка роликов на YouTube | JarvisBet',
     'JARVIS Shorts — приложение сайта JarvisBet: автоматически загружает короткие ролики с прогнозами и итогами матчей на собственный YouTube-канал проекта.',
     'Приложение', 'JARVIS Shorts',
     'Автоматическая загрузка коротких роликов с прогнозами и итогами матчей на YouTube-канал JarvisBet. Только загрузка в собственный канал владельца, без доступа к чужим данным.',
     [('a1', 'Что это'), ('a2', 'Как работает'), ('a3', 'Какие данные YouTube использует'), ('a4', 'Контакты'), ('en', 'In English')],
     home, '/shorts/')

# ---------- privacy ----------
priv = f"""
<h2 id="p1">1. Кто отвечает за данные</h2>
<p>Политика относится к приложению <b>JARVIS Shorts</b> (страница <a href="{base}">jarvisbet.ru/shorts/</a>). Оператор и разработчик — физическое лицо, владелец сайта jarvisbet.ru Шахматов Всеволод Борисович.</p>
<p>Вопросы и жалобы по данным: e-mail {mail}, Telegram — <a href="https://t.me/JarvisTablePayBot" rel="noopener" target="_blank">@JarvisTablePayBot</a>, кнопка «✉️ Написать нам». Отвечаем в течение 7 дней.</p>
<p>Политика составлена с учётом Федерального закона № 152-ФЗ «О персональных данных» и правил YouTube API Services. Остальной сайт описан в <a href="/privacy.html">общей политике конфиденциальности</a>.</p>
<h2 id="p2">2. Приложение использует YouTube API Services</h2>
<p>JARVIS Shorts работает через сервисы YouTube API (YouTube Data API v3). Пользуясь приложением, вы соглашаетесь с {YT_TOS}. Google обрабатывает данные по своим правилам: {G_PP}.</p>
<h2 id="p3">3. Кто пользуется приложением</h2>
<p>Приложением пользуется только владелец YouTube-канала проекта JarvisBet. Регистрации и входа для других людей нет. Зрители канала с приложением не взаимодействуют, и их данные приложение не получает.</p>
<h2 id="p4">4. Какие данные приложение получает и хранит</h2>
<ul>
<li><b>Разрешения</b>: <span class="sh-scope">youtube.upload</span> — загружать видео и обложки в канал того, кто дал доступ; <span class="sh-scope">yt-analytics.readonly</span> — читать обобщённую статистику этого же канала.</li>
<li><b>Токены доступа Google</b> (access token и refresh token) владельца канала. Нужны, чтобы загружать ролики без повторного входа. Хранятся на сервере проекта в закрытом файле настроек, доступном только администратору сервера.</li>
<li><b>Ответ YouTube на загрузку</b>: номер ролика (video ID), время и результат загрузки. Ведётся в журнале, чтобы не загрузить ролик дважды и найти ошибки. Хранится не дольше 30 дней.</li>
<li><b>Недельный отчёт по каналу</b> (YouTube Analytics API, раз в неделю): просмотры, время просмотра, подписки и отписки за неделю по каналу и по роликам, в обобщённом виде. Отчёт получает только владелец канала. Хранится не дольше 30 дней; разрешение на чтение статистики подтверждается не реже раза в 30 дней.</li>
</ul>
<p>Приложение <b>не получает и не хранит</b>: имя, почту или телефон, список подписчиков, комментарии, историю просмотров, данные отдельных зрителей. Сами ролики создаёт проект из своих материалов, это не данные пользователей.</p>
<h2 id="p5">5. Как используются данные</h2>
<p>Только для двух целей: загрузить подготовленный ролик в YouTube-канал владельца и показать владельцу недельную статистику его канала. Данные не продаются, не передаются третьим лицам, не используются для рекламы и для обучения моделей. Приложение не показывает рекламу и не размещает сторонний контент.</p>
<h2 id="p6">6. Кому передаются</h2>
<ul>
<li>Google / YouTube — сами ролики и их описания при загрузке;</li>
<li>хостинг сервера проекта — техническое хранение токенов и журнала.</li>
</ul>
<p>Иным лицам — только по требованию закона.</p>
<h2 id="p7">7. Cookies и устройство</h2>
<p>Приложение работает на сервере и не ставит cookies на устройства пользователей. Страницы сайта jarvisbet.ru используют cookies Яндекс Метрики только с согласия посетителя — см. <a href="/privacy.html#p3">общую политику</a>.</p>
<h2 id="p8">8. Как отозвать доступ и удалить данные</h2>
<ul>
<li>Отозвать доступ можно в любой момент на странице настроек безопасности Google: {G_PERM}. После отзыва приложение больше не может загружать ролики.</li>
<li>Если доступ отозван в настройках Google, токены и журнал удаляются в течение 30 дней. Приложение регулярно проверяет, действует ли токен, и удаляет данные, если обновить его нельзя.</li>
<li>По запросу на e-mail или в Telegram удаляем все данные приложения в течение 7 дней.</li>
</ul>
<h2 id="p9">9. Изменения политики</h2>
<p>Новая редакция действует с момента публикации на этой странице; дата редакции указана вверху.</p>

<div class="sh-en" lang="en">
<h2 id="en">Privacy Policy (English summary)</h2>
<p>This policy covers <b>JARVIS Shorts</b>, an application of jarvisbet.ru. Developer: Vsevolod Shakhmatov (individual). Privacy questions or complaints: {mail_en} or Telegram <a href="https://t.me/JarvisTablePayBot" rel="noopener" target="_blank">@JarvisTablePayBot</a>.</p>
<ul>
<li><b>YouTube API Services.</b> The app uses YouTube API Services. By using it you agree to the {YT_TOS_EN}. Google's processing of data is described in the {G_PP_EN}.</li>
<li><b>Users.</b> The only user is the owner of the JarvisBet YouTube channel. There is no sign-up for other people.</li>
<li><b>Data accessed.</b> Two OAuth scopes: <span class="sh-scope">youtube.upload</span> (upload videos and thumbnails) and <span class="sh-scope">yt-analytics.readonly</span> (weekly aggregate statistics of the owner's own channel). The app stores the owner's OAuth tokens on the project server, a log of uploads (video ID, time, status) and weekly channel reports, each for up to 30 days. It does not access comments, subscriber lists, watch history or data of individual viewers.</li>
<li><b>Use and sharing.</b> Data is used only to upload the project's own videos to the owner's channel and to give the owner a weekly report on their own channel. It is not sold, not shared with third parties (except Google/YouTube as part of the upload and the server hosting provider), not used for advertising. The app serves no ads and no third-party content and sets no cookies on user devices.</li>
<li><b>Revoking access and deletion.</b> Access can be revoked at any time at {G_PERM}. After revocation, stored tokens and logs are deleted within 30 days; on request by e-mail they are deleted within 7 days.</li>
<li>The app's use of information received from Google APIs adheres to the {G_UDP_EN}, including the Limited Use requirements.</li>
</ul>
</div>"""
page('privacy.html', 'Политика конфиденциальности JARVIS Shorts | JarvisBet',
     'Политика конфиденциальности приложения JARVIS Shorts: доступ только к загрузке видео в собственный YouTube-канал, что хранится и как отозвать доступ. Privacy Policy in English.',
     'Документы · JARVIS Shorts', 'Политика конфиденциальности JARVIS Shorts',
     'Коротко: приложение только загружает ролики в собственный YouTube-канал проекта. Хранит ключ доступа владельца канала и номера загруженных роликов. Чужие данные не получает, никому не передаёт.',
     [('p1', '1. Кто отвечает за данные'), ('p2', '2. YouTube API Services'), ('p3', '3. Кто пользуется'), ('p4', '4. Какие данные хранятся'),
      ('p5', '5. Как используются'), ('p6', '6. Кому передаются'), ('p7', '7. Cookies'), ('p8', '8. Отзыв доступа и удаление'),
      ('p9', '9. Изменения'), ('en', 'Privacy Policy in English')],
     priv, '/shorts/privacy.html')

# ---------- terms ----------
terms = f"""
<h2 id="t1">1. О чём эти условия</h2>
<p>Условия регулируют использование приложения <b>JARVIS Shorts</b> (<a href="{base}">jarvisbet.ru/shorts/</a>) — служебного приложения сайта JarvisBet для автоматической загрузки коротких роликов в YouTube-канал проекта. Владелец и разработчик — Шахматов Всеволод Борисович, физическое лицо.</p>
<h2 id="t2">2. Условия YouTube</h2>
<p>Приложение использует сервисы YouTube API (YouTube API Services). <b>Пользуясь приложением, вы соглашаетесь соблюдать {YT_TOS}</b>. Данные, получаемые от Google, обрабатываются по {G_PP} и <a href="{base}privacy.html">политике конфиденциальности JARVIS Shorts</a>.</p>
<h2 id="t3">3. Кто может пользоваться</h2>
<p>Приложение не предоставляется публично. Им пользуется только владелец YouTube-канала проекта, который сам дал доступ к своему аккаунту через окно входа Google. Пользователь должен быть старше 18 лет.</p>
<h2 id="t4">4. Содержание роликов</h2>
<p>Ролики содержат аналитику, прогнозы и итоги спортивных матчей. Это не призыв делать ставки, а прогнозы не гарантируют результат. Владелец канала отвечает за то, чтобы загружаемые ролики соответствовали правилам сообщества YouTube и законодательству. Проект использует только собственные материалы и материалы, на которые у него есть права.</p>
<h2 id="t5">5. Ограничения</h2>
<p>Приложение предоставляется «как есть». Загрузка зависит от работы YouTube и его ограничений, поэтому возможны задержки и ошибки. Нельзя использовать приложение, чтобы обходить ограничения YouTube, загружать чужой контент, спам или вводящие в заблуждение материалы.</p>
<h2 id="t6">6. Прекращение</h2>
<p>Пользоваться приложением можно перестать в любой момент, отозвав доступ на странице {G_PERM}. Данные после этого удаляются, как описано в <a href="{base}privacy.html#p8">политике</a>.</p>
<h2 id="t7">7. Контакты и изменения</h2>
<p>E-mail: {mail}, Telegram: <a href="https://t.me/JarvisTablePayBot" rel="noopener" target="_blank">@JarvisTablePayBot</a>. Новая редакция условий действует с момента публикации на этой странице.</p>

<div class="sh-en" lang="en">
<h2 id="en">Terms of Service (English summary)</h2>
<ul>
<li><b>JARVIS Shorts</b> is an internal application of jarvisbet.ru that uploads short sports videos to the project's own YouTube channel. Developer: Vsevolod Shakhmatov (individual).</li>
<li>The app uses YouTube API Services. <b>By using JARVIS Shorts you agree to be bound by the {YT_TOS_EN}.</b> See also the {G_PP_EN} and the <a href="{base}privacy.html#en">JARVIS Shorts Privacy Policy</a>.</li>
<li>The app is not offered to the public; the only user is the channel owner (18+), who authorises it through Google OAuth.</li>
<li>Videos contain sports analytics and predictions; they are not a call to place bets. Uploaded content must comply with YouTube Community Guidelines and applicable law.</li>
<li>The app is provided "as is". It must not be used to circumvent YouTube limits or to upload third-party, spam or misleading content.</li>
<li>Access can be revoked at any time at {G_PERM}. Contact: {mail_en}.</li>
</ul>
</div>"""
page('terms.html', 'Условия использования JARVIS Shorts | JarvisBet',
     'Условия использования приложения JARVIS Shorts: загрузка роликов в собственный YouTube-канал JarvisBet, согласие с Условиями YouTube. Terms of Service in English.',
     'Документы · JARVIS Shorts', 'Условия использования JARVIS Shorts',
     'Приложение только для владельца YouTube-канала JarvisBet. Пользуясь им, вы соглашаетесь с Условиями использования YouTube.',
     [('t1', '1. О чём условия'), ('t2', '2. Условия YouTube'), ('t3', '3. Кто может пользоваться'), ('t4', '4. Содержание роликов'),
      ('t5', '5. Ограничения'), ('t6', '6. Прекращение'), ('t7', '7. Контакты'), ('en', 'Terms in English')],
     terms, '/shorts/terms.html')

# ---------- English versions: /shorts/en/ ----------
eb = base + 'en/'
mail_e = f'<a href="mailto:{EMAIL}">{EMAIL}</a>' if EMAIL else mail_en
BOT = '<a href="https://t.me/JarvisTablePayBot" rel="noopener" target="_blank">@JarvisTablePayBot</a>'
G_PP_E = G_PP_EN
BRAND = ('<div class="sh-brand"><img src="/icon-120.png" width="56" height="56" alt="JarvisBet logo">'
         '<div><b>JARVIS Shorts</b><span>an application of JarvisBet · jarvisbet.ru</span></div></div>')
NAV = (f'<nav class="sh-links" aria-label="JARVIS Shorts documents"><a href="{eb}">About the app</a>'
       f'<a href="{eb}privacy.html">Privacy Policy</a><a href="{eb}terms.html">Terms of Service</a>'
       f'<a href="{base}" hreflang="ru" lang="ru">Русский</a></nav>')
ED = 'Last updated: December 5, 2026'
KW = dict(lang='en', sub='en', skip='Skip to content', toc_label='Contents')

home_en = f"""
<h2 id="a1">What it is</h2>
<p><b>JARVIS Shorts</b> is an internal application of the JarvisBet website (jarvisbet.ru). It automatically uploads short videos (YouTube Shorts) with hockey and football match previews, predictions and results to the project's <b>own YouTube channel</b>: {chan_en}.</p>
<p>The app is not a service for other people: there is no sign-up, and its only user is the channel owner. It does not upload videos to other channels and does not read data of other YouTube users.</p>
<h2 id="a2">How it works</h2>
<ol class="sh-steps">
<li>On the project server, a video is rendered on a schedule from the website's own materials: model predictions, line-ups, daily results.</li>
<li>The channel owner granted the app access to their Google account once, through the standard Google sign-in window (OAuth 2.0).</li>
<li>The app calls the YouTube Data API v3 (<span class="sh-scope">videos.insert</span>) and uploads the video with its title, description and tags to the owner's channel. The video is uploaded as private with a scheduled publish time, and YouTube makes it public at that time. Then the app sets its own thumbnail (<span class="sh-scope">thumbnails.set</span>).</li>
<li>Videos are published several times a day, so viewers see a preview before a match and the result after it.</li>
</ol>
<h2 id="a3">YouTube data the app uses</h2>
<ul>
<li>Two permissions: <span class="sh-scope">https://www.googleapis.com/auth/youtube.upload</span> — uploading videos and thumbnails to the owner's channel; <span class="sh-scope">https://www.googleapis.com/auth/yt-analytics.readonly</span> — once a week, aggregate statistics of the owner's own channel (views, watch time, subscribers gained and lost) for a report to the owner.</li>
<li>The app does not read comments, subscriber lists, watch history or any personal data of viewers. Channel statistics come from YouTube in aggregate form only.</li>
<li>Only the channel owner's access token, the IDs of uploaded videos with the upload status and weekly channel reports are stored. Details are in the <a href="{eb}privacy.html">Privacy Policy</a>.</li>
<li>Access can be revoked at any time at {G_PERM}.</li>
</ul>
<p>This app uses YouTube API Services. By using it, you agree to be bound by the {YT_TOS_EN}. Google's handling of data is described in the {G_PP_E}.</p>
<h2 id="a4">Contact</h2>
<p>Owner and developer: Vsevolod Shakhmatov, an individual, owner of jarvisbet.ru. E-mail: {mail_e}. Telegram: {BOT}.</p>
"""
page('index.html', 'JARVIS Shorts — automatic YouTube Shorts uploads | JarvisBet',
     'JARVIS Shorts is an application of JarvisBet that automatically uploads short videos with match predictions and results to the project\'s own YouTube channel.',
     'Application', 'JARVIS Shorts',
     'Automatic uploads of short videos with match predictions and results to the JarvisBet YouTube channel. Uploads to the owner\'s own channel only, with no access to anyone else\'s data.',
     [('a1', 'What it is'), ('a2', 'How it works'), ('a3', 'YouTube data the app uses'), ('a4', 'Contact')],
     home_en, '/shorts/en/', **KW)

priv_en = f"""
<h2 id="p1">1. Who is responsible for the data</h2>
<p>This policy covers the <b>JARVIS Shorts</b> application (<a href="{eb}">jarvisbet.ru/shorts/en/</a>). The operator and developer is an individual, Vsevolod Shakhmatov, owner of the jarvisbet.ru website.</p>
<p>Privacy questions and complaints: e-mail {mail_e}, or Telegram {BOT} (the “✉️ Написать нам” / “Contact us” button). We reply within 7 days.</p>
<p>The rest of the website is covered by the <a href="/privacy.html">general privacy policy of jarvisbet.ru</a> (in Russian).</p>
<h2 id="p2">2. The app uses YouTube API Services</h2>
<p>JARVIS Shorts uses YouTube API Services (YouTube Data API v3). By using the app, you agree to be bound by the {YT_TOS_EN}. Google processes data under its own rules: see the {G_PP_E}.</p>
<h2 id="p3">3. Who uses the app</h2>
<p>The app is used only by the owner of the JarvisBet YouTube channel. There is no sign-up or login for anyone else. Viewers of the channel do not interact with the app, and the app does not receive their data.</p>
<h2 id="p4">4. What data the app accesses and stores</h2>
<ul>
<li><b>Permissions</b>: <span class="sh-scope">youtube.upload</span> — upload videos and thumbnails to the channel of the person who granted access; <span class="sh-scope">yt-analytics.readonly</span> — read aggregate statistics of that same channel.</li>
<li><b>Google OAuth tokens</b> (access token and refresh token) of the channel owner. They let the app upload videos without signing in again. They are stored on the project server in a private configuration file that only the server administrator can read.</li>
<li><b>YouTube's response to an upload</b>: the video ID, the time and the result of the upload. Kept in a log to avoid duplicate uploads and to find errors. Stored for no more than 30 days.</li>
<li><b>Weekly channel report</b> (YouTube Analytics API, once a week): views, watch time, subscribers gained and lost for the week, per channel and per video, in aggregate form. Only the channel owner receives the report. Stored for no more than 30 days; authorization to read statistics is reconfirmed at least every 30 days.</li>
</ul>
<p>The app <b>does not access or store</b>: names, e-mail addresses or phone numbers, subscriber lists, comments, watch history, or data of individual viewers. The videos themselves are made by the project from its own materials and are not user data.</p>
<h2 id="p5">5. How the data is used</h2>
<p>For two purposes only: to upload a prepared video to the owner's YouTube channel and to give the owner a weekly report on their own channel. The data is not sold, not shared with third parties, not used for advertising and not used to train models. The app shows no ads and serves no third-party content.</p>
<h2 id="p6">6. Who receives the data</h2>
<ul>
<li>Google / YouTube — the videos and their descriptions, at upload time;</li>
<li>the hosting provider of the project server — technical storage of the tokens and the log.</li>
</ul>
<p>Nobody else, unless required by law.</p>
<h2 id="p7">7. Cookies and devices</h2>
<p>The app runs on a server and does not store cookies or other data on users' devices. The jarvisbet.ru web pages use Yandex Metrica cookies only with the visitor's consent — see the <a href="/privacy.html#p3">general privacy policy</a>.</p>
<h2 id="p8">8. Revoking access and deleting data</h2>
<ul>
<li>You can revoke the app's access at any time on the Google security settings page: {G_PERM}. After that the app can no longer upload videos.</li>
<li>If access is revoked in Google settings, the stored tokens and log are deleted within 30 days. The app regularly checks whether its token is still valid and deletes the data if the token cannot be refreshed.</li>
<li>On request by e-mail or Telegram, we delete all app data within 7 days.</li>
</ul>
<p>The app's use of information received from Google APIs adheres to the {G_UDP_EN}, including the Limited Use requirements.</p>
<h2 id="p9">9. Changes to this policy</h2>
<p>A new version takes effect when it is published on this page; the date of the current version is shown at the top.</p>
"""
page('privacy.html', 'JARVIS Shorts Privacy Policy | JarvisBet',
     'Privacy Policy of the JARVIS Shorts app: access limited to uploading videos to its own YouTube channel, what is stored, how to revoke access and delete data.',
     'Documents · JARVIS Shorts', 'JARVIS Shorts Privacy Policy',
     'In short: the app only uploads videos to the project\'s own YouTube channel. It stores the channel owner\'s access token and the IDs of uploaded videos. It does not receive anyone else\'s data and shares nothing.',
     [('p1', '1. Who is responsible'), ('p2', '2. YouTube API Services'), ('p3', '3. Who uses the app'), ('p4', '4. Data stored'),
      ('p5', '5. How it is used'), ('p6', '6. Who receives it'), ('p7', '7. Cookies'), ('p8', '8. Revoking access and deletion'), ('p9', '9. Changes')],
     priv_en, '/shorts/en/privacy.html', **KW)

terms_en = f"""
<h2 id="t1">1. What these terms cover</h2>
<p>These terms govern the use of <b>JARVIS Shorts</b> (<a href="{eb}">jarvisbet.ru/shorts/en/</a>), an internal application of the JarvisBet website that automatically uploads short videos to the project's YouTube channel. Owner and developer: Vsevolod Shakhmatov, an individual.</p>
<h2 id="t2">2. YouTube Terms of Service</h2>
<p>The app uses YouTube API Services. <b>By using JARVIS Shorts, you agree to be bound by the {YT_TOS_EN}.</b> Data received from Google is handled according to the {G_PP_E} and the <a href="{eb}privacy.html">JARVIS Shorts Privacy Policy</a>.</p>
<h2 id="t3">3. Who may use the app</h2>
<p>The app is not offered to the public. Its only user is the owner of the project's YouTube channel, who granted access to their own account through the Google sign-in window. The user must be 18 or older.</p>
<h2 id="t4">4. Video content</h2>
<p>The videos contain analytics, predictions and results of sports matches. They are not a call to place bets, and predictions do not guarantee results. The channel owner is responsible for making sure uploaded videos comply with the YouTube Community Guidelines and applicable law. The project uses only its own materials and materials it has the rights to.</p>
<h2 id="t5">5. Limitations</h2>
<p>The app is provided “as is”. Uploads depend on YouTube and its limits, so delays and errors are possible. The app must not be used to circumvent YouTube limits or to upload third-party, spam or misleading content.</p>
<h2 id="t6">6. Termination</h2>
<p>You can stop using the app at any time by revoking access at {G_PERM}. The data is then deleted as described in the <a href="{eb}privacy.html#p8">Privacy Policy</a>.</p>
<h2 id="t7">7. Contact and changes</h2>
<p>E-mail: {mail_e}, Telegram: {BOT}. A new version of these terms takes effect when it is published on this page.</p>
"""
page('terms.html', 'JARVIS Shorts Terms of Service | JarvisBet',
     'Terms of Service of the JARVIS Shorts app: uploads to the JarvisBet YouTube channel only; by using the app you agree to the YouTube Terms of Service.',
     'Documents · JARVIS Shorts', 'JARVIS Shorts Terms of Service',
     'The app is for the owner of the JarvisBet YouTube channel only. By using it, you agree to be bound by the YouTube Terms of Service.',
     [('t1', '1. What these terms cover'), ('t2', '2. YouTube Terms of Service'), ('t3', '3. Who may use the app'), ('t4', '4. Video content'),
      ('t5', '5. Limitations'), ('t6', '6. Termination'), ('t7', '7. Contact and changes')],
     terms_en, '/shorts/en/terms.html', **KW)

print('ok', out_dir)
