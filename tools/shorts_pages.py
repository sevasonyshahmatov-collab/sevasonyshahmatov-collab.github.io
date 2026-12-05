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
       f'<a href="{base}privacy.html">Политика конфиденциальности</a><a href="{base}terms.html">Условия использования</a></nav>')
ED = 'Редакция от 5 декабря 2026 года'

def page(fname, title, desc, kicker, h1, lead, toc, content, canon):
    meta = f'<meta name="description" content="{desc}">\n'
    if mode == 'draft':
        meta += '<meta name="robots" content="noindex, nofollow">\n'
    else:
        meta += f'<link rel="canonical" href="https://jarvisbet.ru{canon}">\n'
    toc_html = ''
    if toc:
        toc_html = '<nav class="lgd-toc" aria-label="Содержание">' + ''.join(f'<a href="#{a}">{t}</a>' for a, t in toc) + '</nav>\n'
    h = head.replace('<title>Политика конфиденциальности | JarvisBet</title>', f'<title>{title}</title>')
    html = (h + '<!--seo:begin-->\n' + meta + '<!--seo:end-->' + tail_head + CSS + '\n</head>\n'
            '<body class="md lgd">\n<a class="skip" href="#main">К содержанию</a>\n'
            '<header class="hd" id="hd"><div class="wrap"><a class="logo" href="/" aria-label="JARVIS, на главную">JARVIS</a></div></header>\n'
            '<main id="main">\n<section class="md-top"><div class="wrap">\n' + BRAND +
            f'<p class="md-kick">{kicker}</p>\n<h1>{h1}</h1>\n<p class="md-lead">{lead}</p>\n<p class="lgd-ed">{ED}</p>\n' + NAV +
            '\n</div></section>\n<section class="md-sec"><div class="wrap lgd-doc">\n' + toc_html + content +
            '\n</div></section>\n</main>' + body_end)
    open(os.path.join(out_dir, fname), 'w', encoding='utf-8').write(html)

# ---------- app home ----------
home = f"""
<h2 id="a1">Что это</h2>
<p><b>JARVIS Shorts</b> — служебное приложение сайта JarvisBet (jarvisbet.ru). Оно автоматически загружает короткие видео (YouTube Shorts) с обзорами матчей, прогнозами и итогами по хоккею и футболу на <b>собственный YouTube-канал проекта</b>: {chan_ru}.</p>
<p>Приложение не является сервисом для других людей: в нём нет регистрации, и им пользуется только владелец канала. Оно не загружает видео в чужие каналы и не читает данные других пользователей YouTube.</p>
<h2 id="a2">Как работает</h2>
<ol class="sh-steps">
<li>На сервере проекта по расписанию собирается ролик из материалов сайта: прогноз модели, составы, итоги дня.</li>
<li>Владелец канала один раз дал приложению доступ к своему аккаунту Google через стандартное окно входа Google (OAuth 2.0).</li>
<li>Приложение вызывает YouTube Data API v3 (метод <span class="sh-scope">videos.insert</span>) и загружает ролик с названием, описанием и тегами в канал владельца.</li>
<li>Ролики выходят несколько раз в день, чтобы зрители видели прогноз до начала матча и итог после него.</li>
</ol>
<h2 id="a3">Какие данные YouTube использует</h2>
<ul>
<li>Единственное разрешение: <span class="sh-scope">https://www.googleapis.com/auth/youtube.upload</span> — загрузка видео в канал владельца.</li>
<li>Приложение не читает подписчиков, комментарии, статистику, историю просмотров и личные данные зрителей.</li>
<li>Хранится только ключ доступа (токен) владельца канала и номер загруженного ролика с отметкой о результате загрузки. Подробно — в <a href="{base}privacy.html">политике конфиденциальности</a>.</li>
<li>Доступ можно отозвать в любой момент на странице {G_PERM}.</li>
</ul>
<p>Приложение использует сервисы YouTube API (YouTube API Services). Пользуясь им, вы соглашаетесь с {YT_TOS}. Обработка данных Google описана в документе {G_PP}.</p>
<h2 id="a4">Контакты</h2>
<p>Владелец и разработчик: Шахматов Всеволод Борисович, физическое лицо, владелец сайта jarvisbet.ru. E-mail: {mail}. Telegram: <a href="https://t.me/JarvisTablePayBot" rel="noopener" target="_blank">@JarvisTablePayBot</a>.</p>

<div class="sh-en" lang="en">
<h2 id="en">In English</h2>
<p><b>JARVIS Shorts</b> is an internal application of the JarvisBet website (jarvisbet.ru). It automatically uploads short sports videos (YouTube Shorts with hockey and football match previews, predictions and results) to the project's <b>own YouTube channel</b>: {chan_en}.</p>
<p>It is not a public service: there is no sign-up and the only user is the channel owner. The app requests a single OAuth scope, <span class="sh-scope">youtube.upload</span>, and calls <span class="sh-scope">videos.insert</span> of the YouTube Data API v3. It does not read subscribers, comments, analytics or any data of other YouTube users. Only the owner's OAuth token and the IDs of uploaded videos are stored.</p>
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
<li><b>Разрешение одно</b>: <span class="sh-scope">youtube.upload</span> — загружать видео в канал того, кто дал доступ.</li>
<li><b>Токены доступа Google</b> (access token и refresh token) владельца канала. Нужны, чтобы загружать ролики без повторного входа. Хранятся на сервере проекта в закрытом файле, доступном только программе загрузки.</li>
<li><b>Ответ YouTube на загрузку</b>: номер ролика (video ID), время и результат загрузки. Ведётся в журнале, чтобы не загрузить ролик дважды и найти ошибки. Хранится не дольше 30 дней.</li>
</ul>
<p>Приложение <b>не получает и не хранит</b>: имя, почту или телефон, список подписчиков, комментарии, статистику канала, историю просмотров, данные зрителей. Сами ролики создаёт проект из своих материалов, это не данные пользователей.</p>
<h2 id="p5">5. Как используются данные</h2>
<p>Только для одной цели: загрузить подготовленный ролик в YouTube-канал владельца. Данные не продаются, не передаются третьим лицам, не используются для рекламы и для обучения моделей. Приложение не показывает рекламу и не размещает сторонний контент.</p>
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
<li><b>Data accessed.</b> A single OAuth scope, <span class="sh-scope">youtube.upload</span>. The app stores the owner's OAuth access and refresh tokens on the project server and a log of uploads (video ID, time, status) for up to 30 days. It does not access subscribers, comments, analytics, watch history or any viewer data.</li>
<li><b>Use and sharing.</b> Data is used only to upload the project's own videos to the owner's channel. It is not sold, not shared with third parties (except Google/YouTube as part of the upload and the server hosting provider), not used for advertising. The app serves no ads and no third-party content and sets no cookies on user devices.</li>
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
print('ok', out_dir)
