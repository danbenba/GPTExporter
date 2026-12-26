/**
 * Drives the packaged extension in a real Chrome, on local copies of the ChatGPT and Claude
 * page structure. Both sites are intercepted: nothing reaches the network, no account is involved.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import * as data from '../fixtures/data.mjs';
import { chatgptPage, claudePage } from '../fixtures/pages.mjs';

const EXTENSION = fileURLToPath(new URL('../../dist-store', import.meta.url));
const CHROME =
  process.env.CHROME_PATH ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find(existsSync);

const SITES = {
  chatgpt: {
    label: 'ChatGPT',
    origin: 'https://chatgpt.com',
    path: (id) => `/c/${id}`,
    id: data.CHATGPT_ID,
    otherId: data.CHATGPT_OTHER_ID,
    page: chatgptPage,
    titleMenu: '[data-chat-title-menu]',
    share: '[data-chat-share-button]',
    themeAttribute: 'theme',
    api(path) {
      if (path === '/api/auth/session') return { accessToken: 'fake', expires: '2099-01-01' };
      if (path === `/backend-api/conversation/${data.CHATGPT_ID}`) return data.chatgptConversation;
      if (path === `/backend-api/conversation/${data.CHATGPT_OTHER_ID}`) return data.chatgptOther;
      return null;
    },
  },
  claude: {
    label: 'Claude',
    origin: 'https://claude.ai',
    path: (id) => `/chat/${id}`,
    id: data.CLAUDE_ID,
    otherId: data.CLAUDE_OTHER_ID,
    page: claudePage,
    titleMenu: '[data-testid="chat-title-menu"]',
    share: '[data-action="share"]',
    themeAttribute: 'mode',
    api(path) {
      if (path === '/api/organizations') return [{ uuid: 'org', capabilities: ['chat'] }];
      if (path.endsWith(`/chat_conversations/${data.CLAUDE_ID}`)) return data.claudeConversation;
      if (path.endsWith(`/chat_conversations/${data.CLAUDE_OTHER_ID}`)) return data.claudeOther;
      return null;
    },
  },
};

async function until(check, what, timeout = 8000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) throw new Error(`Timed out: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
}

async function runSite(name) {
  const site = SITES[name];
  const downloads = mkdtempSync(join(tmpdir(), `gptx-${name}-`));
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    pipe: true,
    enableExtensions: [EXTENSION],
    args: ['--no-first-run', '--window-size=1280,900'],
    defaultViewport: { width: 1280, height: 900 },
  });
  const results = [];
  const test = async (title, body) => {
    try {
      await body();
      results.push([true, title]);
    } catch (error) {
      results.push([false, title, error.message]);
    }
  };

  try {
    const page = await browser.newPage();
    const session = await browser.target().createCDPSession();
    await session.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (!/^https?:$/.test(url.protocol)) return void request.continue();
      const body = url.origin === site.origin ? site.api(url.pathname) : null;
      if (body) return void request.respond({ contentType: 'application/json', body: JSON.stringify(body) });
      if (request.isNavigationRequest() && url.origin === site.origin) {
        return void request.respond({ contentType: 'text/html; charset=utf-8', body: site.page });
      }
      return void request.respond({ status: 404, body: '' });
    });

    const inModal = (expression, argument) =>
      page.evaluate(
        (source, value) => {
          const root = document.getElementById('gptx-modal-host')?.shadowRoot;
          return root ? new Function('root', 'value', `return ${source}`)(root, value) : null;
        },
        expression,
        argument,
      );
    const closed = () => until(() => page.evaluate(() => !document.getElementById('gptx-modal-host')), 'dialog closed');
    const clickInModal = (selector, text = '') =>
      inModal(
        `(() => { const el = [...root.querySelectorAll(value.selector)].find((node) => node.textContent.includes(value.text)); el?.click(); return Boolean(el); })()`,
        { selector, text },
      );
    const exportFile = async (format, extension) => {
      for (const entry of readdirSync(downloads)) rmSync(join(downloads, entry));
      await until(() => inModal(`Boolean(root.querySelector('.gptx-btn-primary'))`), 'dialog open');
      assert.ok(await clickInModal('.gptx-menu-item', format), `format ${format}`);
      await clickInModal('.gptx-btn-primary');
      const file = await until(
        () => readdirSync(downloads).find((entry) => entry.endsWith(`.${extension}`)),
        `${extension} file`,
      );
      await closed();
      return { file, content: readFileSync(join(downloads, file), 'utf8') };
    };
    const openChat = () => page.click('#gptx-header-export');

    await page.goto(site.origin + site.path(site.id));
    await until(() => page.$('#gptx-header-export'), 'header button');

    await test('one header button, left of Share', async () => {
      const [count, isBefore] = await page.evaluate((share) => {
        const button = document.getElementById('gptx-header-export');
        return [document.querySelectorAll('#gptx-header-export').length, button.nextElementSibling === document.querySelector(share)];
      }, site.share);
      assert.deepEqual([count, isBefore], [1, true]);
    });

    await test('one export button per message', async () => {
      await until(() => page.evaluate(() => document.querySelectorAll('.gptx-turn-btn').length === 4), '4 buttons');
    });

    await test('buttons are not duplicated when the page re-renders', async () => {
      await page.evaluate(() => {
        for (let index = 0; index < 20; index += 1) document.querySelector('main').append(document.createElement('i'));
      });
      await new Promise((resolve) => setTimeout(resolve, 250));
      assert.equal((await page.$$('.gptx-turn-btn')).length, 4);
    });

    await test('Markdown export is complete and signed by the right assistant', async () => {
      await openChat();
      const { file, content } = await exportFile('Markdown', 'md');
      assert.match(file, /^Recette de cookies lunaires/);
      assert.equal(content.split(`## ${site.label}`).length - 1, 2);
      assert.match(content, /Donne-moi une recette/);
      assert.match(content, /```python\nportions = 12/);
      assert.match(content, /https:\/\/example\.com\/four/);
      assert.doesNotMatch(content, /[\ue200-\ue206]/);
      assert.doesNotMatch(content, /search_query|"query"|Résultat brut/);
    });

    await test('HTML export renders tables and code', async () => {
      await openChat();
      const { content } = await exportFile('HTML', 'html');
      assert.match(content, /<table>/);
      assert.match(content, /class="codeblock"/);
    });

    await test('JSON export is valid', async () => {
      await openChat();
      const { content } = await exportFile('JSON', 'json');
      const parsed = JSON.parse(content);
      assert.equal(parsed.source, name);
      assert.ok(parsed.normalized.messages.length >= 4);
    });

    await test('text export works', async () => {
      await openChat();
      const { content } = await exportFile(name === 'chatgpt' ? 'Texte' : 'Text', 'txt');
      assert.match(content, /Cookies lunaires/);
    });

    await test('PDF export prepares a printable document', async () => {
      await openChat();
      await until(() => inModal(`Boolean(root.querySelector('.gptx-btn-primary'))`), 'dialog open');
      await clickInModal('.gptx-menu-item', 'PDF');
      await clickInModal('.gptx-btn-primary');
      await until(
        () => page.evaluate(() => [...document.querySelectorAll('iframe')].some((frame) => frame.contentDocument?.querySelector('.turn-assistant'))),
        'print frame',
      );
      await closed();
    });

    await test('exporting the first reply works even with "last 1 message" saved', async () => {
      await openChat();
      await until(() => inModal(`Boolean(root.querySelector('.gptx-count'))`), 'dialog open');
      await inModal(`(() => { const chips = root.querySelectorAll('.gptx-scope .gptx-chip'); chips[1].click(); const input = root.querySelector('.gptx-count'); input.value = '1'; input.dispatchEvent(new Event('input')); return true; })()`);
      const limited = await exportFile('Markdown', 'md');
      assert.doesNotMatch(limited.content, /Donne-moi une recette/);

      await page.evaluate(() => document.querySelectorAll('.gptx-turn-btn')[1].click());
      const single = await exportFile('Markdown', 'md');
      assert.match(single.content, /Donne-moi une recette/);
      assert.match(single.content, /# Cookies lunaires/);
      assert.doesNotMatch(single.content, /175 °C/);

      await openChat();
      await until(() => inModal(`Boolean(root.querySelector('.gptx-count'))`), 'dialog open');
      await inModal(`(() => { root.querySelectorAll('.gptx-scope .gptx-chip')[0].click(); return true; })()`);
      await exportFile('Markdown', 'md');
    });

    await test('title menu gets the entry, above Delete', async () => {
      await page.click(site.titleMenu);
      const next = await until(
        () => page.evaluate(() => document.querySelector('[role=menu] .gptx-menu-item-gptx')?.nextElementSibling?.textContent),
        'menu entry',
      );
      assert.match(next, /Supprimer|Delete/);
    });

    await test('unrelated menus are left alone', async () => {
      await page.click('#model');
      await new Promise((resolve) => setTimeout(resolve, 250));
      assert.equal(await page.$('.gptx-menu-item-gptx'), null);
    });

    await test('sidebar menu exports the clicked conversation, not the open one', async () => {
      const rows = await page.$$('.row-menu');
      await rows[1].click();
      const entry = await until(() => page.$('.gptx-menu-item-gptx'), 'menu entry');
      await entry.click();
      const { content } = await exportFile('Markdown', 'md');
      assert.match(content, /# Voyage sur Mars/);
      assert.doesNotMatch(content, /cookies/i);
      assert.equal(await page.$('[role=menu]'), null, 'menu closed');
    });

    await test('buttons follow the light and dark themes', async () => {
      const color = () => page.$eval('#gptx-header-export', (button) => getComputedStyle(button).color);
      const dark = await color();
      await page.evaluate((attribute) => (document.documentElement.dataset[attribute] = 'light'), site.themeAttribute);
      await until(async () => (await page.$('#gptx-header-export')) && (await color()) !== dark, 'new color');
    });

    await test('buttons go away outside a conversation', async () => {
      await page.evaluate(() => history.pushState({}, '', '/'));
      await until(async () => !(await page.$('#gptx-header-export')), 'button removed');
    });
  } finally {
    await browser.close();
    rmSync(downloads, { recursive: true, force: true });
  }
  return { label: site.label, results };
}

if (!CHROME) throw new Error('Chrome not found, set CHROME_PATH');
const reports = await Promise.all(Object.keys(SITES).map(runSite));
let failed = 0;
for (const { label, results } of reports) {
  console.log(`\n${label}`);
  for (const [ok, title, message] of results) {
    if (!ok) failed += 1;
    console.log(`  ${ok ? '✓' : '✗'} ${title}${ok ? '' : `\n      ${message}`}`);
  }
}
const total = reports.reduce((sum, { results }) => sum + results.length, 0);
console.log(`\n${total - failed}/${total} passed`);
process.exitCode = failed ? 1 : 0;
