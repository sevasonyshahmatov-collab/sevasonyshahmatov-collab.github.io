// Картинки резервных постов: открывает карточки из draft/tg/auto/last.json и сохраняет PNG 2160×2700
// в draft/tg/auto/out/<id>-<n>.png. Файлы сайта отдаются прямо из репозитория (без веб-сервера).
// Запуск: node tools/tg_render.js [--all]   (без --all — только посты со статусом todo)
// В GitHub Actions браузер — установленный Google Chrome (CHROME_CHANNEL=chrome), playwright-core из npm.
const fs = require('fs'), path = require('path');
let pw;
try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://jarvis.local';
const OUT = path.join(ROOT, 'draft/tg/auto/out');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };

(async () => {
  const all = process.argv.includes('--all');
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'draft/tg/auto/last.json'), 'utf8'));
  const posts = (D.posts || []).filter(p => all || p.status === 'todo');
  fs.mkdirSync(OUT, { recursive: true });
  if (!posts.length) { console.log('рисовать нечего'); return; }
  const opt = process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {};
  const browser = await pw.chromium.launch(opt);
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
  await ctx.route(ORIGIN + '/**', route => {
    const u = new URL(route.request().url());
    let f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT)) return route.fulfill({ status: 403 });
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
  });
  await ctx.route(/^https?:\/\/(?!jarvis\.local)/, r => r.abort());
  const page = await ctx.newPage();
  let n = 0;
  for (const p of posts) {
    for (let i = 0; i < p.cards.length; i++) {
      const c = p.cards[i];
      await page.goto(ORIGIN + '/' + c.url, { waitUntil: 'load' });
      const flag = c.tpl === 'md2' ? 'MD2_READY' : 'AU_READY';
      await page.waitForFunction(f => window[f] === true, flag, { timeout: 30000 });
      await page.waitForTimeout(300);
      const el = await page.$('.md2');
      if (!el) { console.log('нет карточки', p.id, i + 1); continue; }
      const file = path.join(OUT, p.id.replace(/\W/g, '_') + '-' + (i + 1) + '.png');
      await el.screenshot({ path: file });
      n++;
    }
  }
  await browser.close();
  console.log('картинок:', n);
})().catch(e => { console.error(e); process.exit(1); });
