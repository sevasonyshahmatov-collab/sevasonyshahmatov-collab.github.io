# Тексты и кнопки бота JARVIS в стиле jarvisbet.ru (черновик, draft/bot/kit.html)
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

IMG = "https://jarvisbet.ru/draft/bot/img3d/"

# --- Приветствие · /start ---
TEXT_START = """<b>JARVIS — аналитика матча</b>

Хоккей и футбол: прогнозы канала, расчёт модели и сводка перед игрой — в одном боте.

▸ <b>Конструктор матча</b> — почти 60 событий на любой матч
▸ <b>Аналитическая таблица</b> НХЛ и КХЛ в Google-таблицах
▸ <b>Составы и травмы</b> перед игрой

<blockquote>Демо 3 дня и 1 расчёт — бесплатно. Цена и срок подписки видны до оплаты.</blockquote>
<i>18+ · Прогнозы не гарантируют результат.</i>"""

KB_START = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='Открыть JARVIS', web_app=WebAppInfo(url='https://jarvisbet.ru/draft/bot/app.html'), style='primary')],
    [InlineKeyboardButton(text='Расчёт матча', callback_data='calc'), InlineKeyboardButton(text='Таблица', callback_data='table')],
    [InlineKeyboardButton(text='Демо 3 дня', callback_data='demo', style='success'), InlineKeyboardButton(text='Подписка', callback_data='tariff')],
    [InlineKeyboardButton(text='Написать нам', callback_data='help')],
])

# --- Меню («‹ Меню» в разделах) ---
TEXT_MENU = """<b>Меню JARVIS</b>

Выберите раздел — или откройте приложение: там матчи дня, прогнозы канала и честные итоги."""

KB_MENU = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='Открыть JARVIS', web_app=WebAppInfo(url='https://jarvisbet.ru/draft/bot/app.html'), style='primary')],
    [InlineKeyboardButton(text='Расчёт матча', callback_data='calc'), InlineKeyboardButton(text='Составы', callback_data='lineup')],
    [InlineKeyboardButton(text='Таблица', callback_data='table'), InlineKeyboardButton(text='Подписка', callback_data='tariff')],
    [InlineKeyboardButton(text='Написать нам', callback_data='help')],
])

# --- Демо ---
TEXT_DEMO = """<b>Демо 3 дня — бесплатно</b>

Посмотрите, как работает JARVIS, и сделайте один расчёт матча без оплаты.

<i>Демо включается кнопкой ниже.</i>"""

KB_DEMO = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='Включить демо', callback_data='demo_on', style='success')],
    [InlineKeyboardButton(text='‹ Меню', callback_data='menu')],
])

# --- Подписка ---
TEXT_TARIFF = """<b>Полный доступ JARVIS</b>

▸ Расширенные прогнозы
▸ Конструктор матча — почти 60 событий
▸ Составы и травмы
▸ Аналитическая таблица НХЛ и КХЛ

<b>{ТАРИФ}</b> — {ЦЕНА} за {СРОК}

<blockquote>Перед оплатой откройте /terms — там условия, возврат и, если есть, отключение автопродления.</blockquote>"""

KB_TARIFF = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='Оплатить · {ЦЕНА}', callback_data='pay', style='success')],
    [InlineKeyboardButton(text='Условия · /terms', callback_data='terms')],
    [InlineKeyboardButton(text='‹ Меню', callback_data='menu')],
])

# --- После оплаты ---
TEXT_PAID = """<b>Доступ открыт</b>

Подписка активна до <b>{ДАТА}</b>. Все разделы уже работают — начните с расчёта матча или откройте приложение."""

KB_PAID = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='Открыть JARVIS', web_app=WebAppInfo(url='https://jarvisbet.ru/draft/bot/app.html'), style='primary')],
    [InlineKeyboardButton(text='Расчёт матча', callback_data='calc'), InlineKeyboardButton(text='Таблица', callback_data='table')],
])

# --- Конструктор матча ---
TEXT_CALC = """<b>Конструктор матча</b>

Выберите лигу и матч — модель JARVIS посчитает вероятности почти 60 событий."""

KB_CALC = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='КХЛ', callback_data='calc_khl'), InlineKeyboardButton(text='НХЛ', callback_data='calc_nhl')],
    [InlineKeyboardButton(text='Футбол', callback_data='calc_fb')],
    [InlineKeyboardButton(text='‹ Меню', callback_data='menu')],
])

# --- Карточка матча (ответ конструктора) ---
TEXT_MATCH = """<b>{ХОЗЯЕВА} — {ГОСТИ}</b>
{ЛИГА} · {ДАТА}, {ВРЕМЯ} МСК

{ВАШ РАСЧЁТ — как сейчас, без изменений}

<i>Расчёт модели, не гарантия результата. 18+</i>"""

KB_MATCH = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='Матч в приложении', web_app=WebAppInfo(url='https://jarvisbet.ru/draft/bot/app.html#m/{ПУТЬ_МАТЧА}'))],
    [InlineKeyboardButton(text='Разбор на сайте', url='https://jarvisbet.ru/{ПУТЬ_МАТЧА}'), InlineKeyboardButton(text='Другой матч', callback_data='calc')],
])

# --- Таблица ---
TEXT_TABLE = """<b>Аналитическая таблица НХЛ и КХЛ</b>

Google-таблица с аналитикой открывается по кнопке ниже."""

KB_TABLE = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='Открыть таблицу', url='{ССЫЛКА_НА_ТАБЛИЦУ}')],
    [InlineKeyboardButton(text='‹ Меню', callback_data='menu')],
])

# --- Составы и травмы ---
TEXT_LINEUP = """<b>Составы и травмы</b>

{ВАША СВОДКА — как сейчас}"""

KB_LINEUP = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='‹ Меню', callback_data='menu')],
])

# --- Написать нам ---
TEXT_HELP = """<b>Поддержка JARVIS</b>

Напишите вопрос одним сообщением — по подписке, оплате или возврату.

<i>Мы не пишем первыми в личные сообщения и не продаём «договорные матчи». Официальный канал — @jarvibet.</i>"""

KB_HELP = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text='‹ Меню', callback_data='menu')],
])

