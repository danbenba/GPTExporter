/** Renders the Chrome Web Store images: photographs the packaged extension, then lays the shots out. */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { LANGUAGES } from './content.mjs';
import { CHAT_ID, chatgptApi, chatgptPage, claudePage } from './pages.mjs';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const CHROME = process.env.CHROME_PATH ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
const FONT = readFileSync(at('fonts/familjen-grotesk-latin.woff2')).toString('base64');
const ICON = readFileSync(at('../public/icons/icon-128.png')).toString('base64');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const escape = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const uri = (png) => `data:image/png;base64,${png}`;

async function until(check, what) {
  for (let tries = 0; tries < 120; tries += 1) {
    const value = await check();
    if (value) return value;
    await pause(60);
  }
  throw new Error(`Timed out: ${what}`);
}

async function photograph(browser, copy) {
  const downloads = mkdtempSync(join(tmpdir(), 'gptx-store-'));
  const session = await browser.target().createCDPSession();
  await session.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
  const page = await browser.newPage();
  await page.setViewport({ width: 1180, height: 760, deviceScaleFactor: 2 });
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (!/^https?:$/.test(url.protocol)) return void request.continue();
    const body = chatgptApi(copy, url.pathname);
    if (body) return void request.respond({ contentType: 'application/json', body: JSON.stringify(body) });
    if (!request.isNavigationRequest()) return void request.respond({ status: 404, body: '' });
    const html = url.hostname === 'claude.ai' ? claudePage(copy) : chatgptPage(copy);
    return void request.respond({ contentType: 'text/html; charset=utf-8', body: html });
  });
  const shot = (options = {}) => page.screenshot({ encoding: 'base64', ...options });
  const around = (selector, pad) =>
    page.$eval(selector, (el, [x, y]) => {
      const r = el.getBoundingClientRect();
      return { x: r.x - x, y: r.y - y, width: r.width + 2 * x, height: r.height + 2 * y };
    }, pad);
  const inModal = (source) => page.evaluate((code) => {
    const root = document.getElementById('gptx-modal-host')?.shadowRoot;
    return root ? new Function('root', `return ${code}`)(root) : null;
  }, source);
  const modal = () => until(() => inModal(`Boolean(root.querySelector('.gptx-root.open'))`), 'dialog').then(() => pause(700));

  const shots = { files: {} };
  await page.goto(`https://chatgpt.com/c/${CHAT_ID}`);
  await until(() => page.$('.gptx-turn-btn'), 'buttons');
  shots.chat = await shot();
  await page.hover('#gptx-header-export');
  await pause(250);
  shots.header = await shot({ clip: await page.$eval('header', (el) => { const r = el.getBoundingClientRect(); return { x: r.right - 250, y: r.y, width: 250, height: r.height }; }) });
  await page.hover('.gptx-turn-btn');
  await pause(250);
  const bar = await around('.bar', [8, 10]);
  shots.turn = await shot({ clip: { ...bar, width: 250 } });
  await page.mouse.move(5, 5);
  await page.setViewport({ width: 1180, height: 560, deviceScaleFactor: 2 });
  await page.click('#gptx-header-export');
  await modal();
  shots.dialog = await shot();

  for (const [format, extension] of [['Markdown', 'md'], ['HTML', 'html'], ['JSON', 'json'], [copy.lang.startsWith('fr') ? 'Texte' : 'Text', 'txt']]) {
    if (!(await page.$('#gptx-modal-host'))) await page.click('#gptx-header-export');
    await modal();
    await inModal(`(() => { [...root.querySelectorAll('.gptx-menu-item')].find((el) => el.textContent.includes('${format}')).click(); root.querySelector('.gptx-btn-primary').click(); })()`);
    const file = await until(() => readdirSync(downloads).find((name) => name.endsWith(`.${extension}`)), extension);
    shots.files[extension] = { name: file, content: readFileSync(join(downloads, file), 'utf8') };
    await until(async () => !(await page.$('#gptx-modal-host')), 'dialog closed');
  }

  const sheet = await browser.newPage();
  await sheet.setViewport({ width: 620, height: 860, deviceScaleFactor: 1.5 });
  await sheet.setContent(shots.files.html.content);
  shots.html = await sheet.screenshot({ encoding: 'base64' });
  await sheet.emulateMediaType('print');
  shots.pdf = await sheet.screenshot({ encoding: 'base64' });
  await sheet.close();

  await page.goto(`https://claude.ai/chat/${CHAT_ID}`);
  await until(() => page.$$('.gptx-turn-btn').then((found) => found.length), 'claude buttons');
  await page.evaluate(() => [...document.querySelectorAll('.gptx-turn-btn')].pop().click());
  await modal();
  shots.claude = await shot();
  await page.close();
  rmSync(downloads, { recursive: true, force: true });
  return shots;
}

const css = `
@font-face{font-family:Familjen;font-weight:400 700;src:url(data:font/woff2;base64,${FONT})}
*{box-sizing:border-box;margin:0}
html,body{height:100%}
body{position:relative;overflow:hidden;background:#f3b61f;color:#17130a;font-family:Familjen;-webkit-font-smoothing:antialiased}
h1{font-weight:700;font-size:72px;line-height:1;letter-spacing:-.03em;text-wrap:balance}
p{font-weight:500;font-size:27px;line-height:1.3;text-wrap:pretty}
.window{position:absolute;border-radius:16px;overflow:hidden;box-shadow:0 30px 60px -12px rgba(64,40,0,.5),0 6px 16px rgba(64,40,0,.25)}
.window img{display:block;width:100%}
.brand{position:absolute;width:64px;height:64px;border-radius:15px;background:#fff}
.dark{background:#14110a;color:#fbf3df}`;
const doc = (body, extra = '') => `<!doctype html><meta charset="utf-8"><style>${css}${extra}</style>${body}`;
const window_ = (png, style) => `<div class="window" style="${style}"><img src="${uri(png)}"></div>`;
const brand = (style) => `<img class="brand" style="${style}" src="${uri(ICON)}">`;

function slides(copy, shots) {
  const text = (key, style, size = '') => `<div style="position:absolute;${style}"><h1 style="${size}">${copy.slides[key][0]}</h1><p style="margin-top:18px;max-width:42em">${copy.slides[key][1]}</p></div>`;
  const paper = (extension, inner, x, y, turn, dark) => `<div class="paper ${dark ? 'ink' : ''}" style="left:${x}px;top:${y}px;rotate:${turn}deg">${inner}<b>.${extension}</b></div>`;
  const raw = (extension) => `<pre>${escape(shots.files[extension].content.slice(0, 1100))}</pre>`;
  const picture = (png) => `<img src="${uri(png)}">`;
  const { files } = shots;
  const names = [files.md.name, files.html.name, files.json.name, files.txt.name, files.html.name.replace(/html$/, 'pdf')];

  return {
    '1-hero': [1280, 800, doc(`${text('hero', 'left:64px;top:56px;right:64px')}${window_(shots.dialog, 'left:64px;top:228px;width:1152px')}`, 'h1{font-size:84px}')],
    '2-button': [1280, 800, doc(`${text('place', 'left:64px;top:56px;right:64px')}
      ${window_(shots.chat, 'left:-190px;top:252px;width:1010px')}
      <div class="zoom" style="left:760px;top:338px"><img src="${uri(shots.header)}"></div>
      <div class="zoom" style="left:760px;top:514px"><img src="${uri(shots.turn)}"></div>`,
      '.zoom{position:absolute;width:456px;border-radius:20px;overflow:hidden;background:#0d0d0d;border:5px solid #fff;box-shadow:0 22px 44px -10px rgba(64,40,0,.55)}.zoom img{display:block;width:100%}')],
    '3-formats': [1280, 800, doc(`${text('formats', 'left:64px;top:56px;right:64px')}
      ${paper('md', raw('md'), 40, 316, -5)}${paper('html', picture(shots.html), 262, 278, -2, true)}${paper('pdf', picture(shots.pdf), 484, 318, 3)}${paper('json', raw('json'), 706, 282, -3, true)}${paper('txt', raw('txt'), 928, 316, 4)}`,
      `.paper{position:absolute;width:310px;height:430px;border-radius:10px;overflow:hidden;background:#fffdf7;color:#2a2416;box-shadow:0 24px 44px -10px rgba(64,40,0,.5),0 3px 10px rgba(64,40,0,.25)}.ink{background:#17150f;color:#efe6cf}
       .paper pre{padding:22px;font:12.500px/1.55 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-word}.paper img{display:block;width:100%}
       .paper b{position:absolute;left:16px;bottom:16px;font-size:34px;line-height:1;padding:8px 14px 11px;border-radius:9px;background:#f3b61f;color:#17130a;letter-spacing:-.02em}`)],
    '4-claude': [1280, 800, doc(`${text('claude', 'left:64px;top:56px;right:64px')}${window_(shots.claude, 'left:64px;top:228px;width:1152px')}`)],
    '5-private': [1280, 800, doc(`${text('privacy', 'left:64px;top:64px;right:64px', 'font-size:100px')}
      <ul>${names.map((name) => { const cut = name.lastIndexOf('.'); return `<li><span>${escape(name.slice(0, cut))}</span><b>${name.slice(cut)}</b></li>`; }).join('')}</ul>`,
      `body{background:#14110a;color:#fbf3df}ul{position:absolute;left:64px;right:64px;bottom:56px;padding:0;list-style:none;font-size:32px;font-weight:500}li{display:flex;justify-content:space-between;padding:15px 0;border-top:1px solid #4b4024}li b{color:#f3b61f}`)],
    'promo-small': [440, 280, doc(`${brand('left:28px;top:28px')}<h1 style="position:absolute;left:28px;right:24px;bottom:28px;font-size:41px">${copy.tile}</h1>`)],
    'promo-marquee': [1400, 560, doc(`${brand('left:64px;top:64px;width:84px;height:84px;border-radius:20px')}<h1 style="position:absolute;left:64px;bottom:64px;width:560px;font-size:72px">${copy.tile}</h1>${window_(shots.dialog, 'left:660px;top:64px;width:960px')}`)],
  };
}

const wanted = process.argv.slice(2);
await Promise.all(
  Object.entries(LANGUAGES).filter(([code]) => !wanted.length || wanted.includes(code)).map(async ([code, copy]) => {
    const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, pipe: true, enableExtensions: [at('../dist-store')], args: ['--no-first-run'] });
    try {
      const shots = await photograph(browser, copy);
      const out = at(`images/${code}`);
      mkdirSync(out, { recursive: true });
      const page = await browser.newPage();
      for (const [name, [width, height, html]] of Object.entries(slides(copy, shots))) {
        await page.setViewport({ width, height, deviceScaleFactor: 1 });
        await page.setContent(html, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: join(out, `${name}.png`) });
      }
    } finally {
      await browser.close();
    }
  }),
);

// Chrome can keep its pipe open after closing, which would hold the process forever.
process.exit(0);
