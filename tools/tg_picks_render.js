// Баннеры резервных постов-прогнозов: открывает генератор ординара (draft/tg/studio/ordinar.html — копия шаблона бота
// render/versus_anim.py), подставляет матч, дату, время и П1/Х/П2 и сохраняет MP4 1080×1080 (как «гифка» бота) или PNG.
// Запуск: node tools/tg_picks_render.js draft/tg/auto/picks-nhl.json [--png]   → draft/tg/auto/out/<pid>.mp4|png
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const ROOT = path.resolve(__dirname, '..'), ORIGIN = 'http://jarvis.local', OUT = path.join(ROOT, 'draft/tg/auto/out');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
(async () => {
  const job = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), 'utf8')), asPng = process.argv.includes('--png');
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await pw.chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {});
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1100 }, acceptDownloads: true, serviceWorkers: 'block' });
  await ctx.route(ORIGIN + '/**', route => {
    let f = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
  });
  await ctx.route(/^https?:\/\/(?!jarvis\.local)/, r => r.abort());
  const page = await ctx.newPage();
  for (const p of job.posts) {
    await page.goto(ORIGIN + '/draft/tg/studio/ordinar.html');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const set = async (id, v) => page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v;
      e.dispatchEvent(new Event('input', { bubbles: true })); }, [id, String(v == null ? '' : v)]);
    await set('lg', job.lg.toUpperCase());
    await set('h', p.home); await page.waitForTimeout(300);
    await set('a', p.away); await page.waitForTimeout(300);
    await set('date', p.date); await set('time', p.time);
    const o = p.odds || [];
    await set('o1', o[0] ? o[0].toFixed(2) : ''); await set('o2', o[1] ? o[1].toFixed(2) : ''); await set('o3', o[2] ? o[2].toFixed(2) : '');
    await page.waitForTimeout(1500);
    const dl = page.waitForEvent('download', { timeout: 180000 });
    await page.click(asPng ? '[data-act=png1]' : '[data-act=mp4]');
    const d = await dl, file = path.join(OUT, p.pid + (asPng ? '.png' : '.mp4'));
    await d.saveAs(file);
    console.log('баннер:', file);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
