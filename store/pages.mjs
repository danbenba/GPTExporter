/** Neutral chat pages the packaged extension runs on to be photographed. */
const ids = [1, 2, 3, 4, 5].map((n) => `${String(n).repeat(8)}-0000-4000-8000-000000000000`);
export const CHAT_ID = ids[0];

const answerHtml = (copy) => {
  const [intro] = copy.answer.split('\n\n');
  const items = copy.answer.match(/^- .*$/gm).map((line) => `<li>${line.slice(2)}</li>`).join('');
  const rows = copy.answer.match(/^\|.*\|$/gm).filter((row) => !row.includes('---')).map((row) => row.split('|').slice(1, -1).map((cell) => cell.trim()));
  const [head, ...body] = rows;
  return `<p>${intro.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')}</p><ul>${items}</ul>
  <table><tr>${head.map((cell) => `<th>${cell}</th>`).join('')}</tr>${body.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</table>`;
};

const svg = (paths) => `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.33" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const COPY = svg('<path d="M8 7h6.5a1 1 0 0 1 1 1v6.500a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><path d="M12.500 5v-.5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1V11a1 1 0 0 0 1 1h.5"/>');
const UP = svg('<path d="M7 9v7M7 9l3-5.500c1 0 1.800.8 1.600 1.900L11.200 8H15a1.400 1.400 0 0 1 1.400 1.700l-1 5A1.500 1.500 0 0 1 14 16H4.500A1 1 0 0 1 3.500 15v-5a1 1 0 0 1 1-1H7Z"/>');
const REDO = svg('<path d="M4 10a6 6 0 1 0 2-4.500"/><path d="M4 3.500V7h3.500"/>');

const styles = (theme) => `
:root{--bg:${theme.bg};--side:${theme.side};--ink:${theme.ink};--soft:${theme.soft};--line:${theme.line};--bubble:${theme.bubble}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 -apple-system,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow:hidden}
button{font:inherit;color:inherit;background:none;border:0;padding:0;display:inline-flex;align-items:center;justify-content:center}
aside{position:fixed;inset:0 auto 0 0;width:236px;background:var(--side);padding:16px 10px;font-size:14px}
aside a{display:block;color:var(--ink);text-decoration:none;padding:8px 12px;border-radius:9px}
aside [data-active] a{background:var(--bubble)}aside .new{font-weight:600;margin-bottom:14px}aside .row-menu{display:none}
main{position:fixed;inset:0 0 0 236px}header{display:flex;align-items:center;gap:6px;height:56px;padding:0 16px;font-size:15px}
header .share{height:36px;padding:0 12px;font-size:14px;font-weight:500}
.thread{max-width:640px;margin:0 auto;padding:16px 0}
.bubble{margin:0 0 26px auto;width:fit-content;background:var(--bubble);border-radius:22px;padding:10px 18px}
p{margin:0 0 12px}ul{margin:0 0 16px;padding-left:22px}table{border-collapse:collapse;width:100%;font-size:15px;margin-bottom:14px}th,td{text-align:left;padding:8px 0;border-bottom:1px solid var(--line)}
.bar{display:flex;align-items:center;gap:2px;color:var(--soft);margin-left:-7px}.bar>button{width:32px;height:32px}
.composer{position:absolute;left:50%;bottom:22px;translate:-50% 0;width:660px;height:54px;border:1px solid var(--line);border-radius:27px;background:var(--bg);color:var(--soft);padding:13px 22px}`;

const DARK = { bg: '#0d0d0d', side: '#171717', ink: '#f4f4f4', soft: '#a6a6a6', line: '#333', bubble: '#2b2b2b' };
const LIGHT = { bg: '#fcfbf8', side: '#f3f1eb', ink: '#1d1c1a', soft: '#77736a', line: '#dedad0', bubble: '#ebe8df' };

export const chatgptPage = (copy) => `<!doctype html><html lang="${copy.lang}" data-theme="dark"><head><meta charset="utf-8"><style>${styles(DARK)}</style></head><body>
<aside><a class="new">${copy.labels.newChat}</a>${copy.chats.map((title, i) => `<div data-sidebar-archive-chatgpt-id="${ids[i]}" ${i ? '' : 'data-active'}><a href="/c/${ids[i]}">${title}</a></div>`).join('')}</aside>
<main><header><button data-chat-title-menu="true">${copy.chats[0]}</button><div style="margin-left:auto;display:flex;align-items:center;gap:4px"><button class="share" data-chat-share-button="true">${copy.labels.share}</button></div></header>
<div class="thread" data-turn-key="k"><div data-chatgpt-search-unit-key="k:0:user" data-chatgpt-search-message-ids="u1"><div class="bubble">${copy.question}</div></div>
<div data-chatgpt-search-unit-key="k:1:assistant" data-chatgpt-search-message-ids="a1"><div data-response-body="a1">${answerHtml(copy)}</div></div>
<div class="turn-action-controls"><div class="bar" data-markdown-copy="exclude"><button>${COPY}</button><button>${UP}</button><button>${REDO}</button></div></div></div>
<div class="composer">${copy.labels.composer}</div></main></body></html>`;

export const claudePage = (copy) => `<!doctype html><html lang="${copy.lang}" data-mode="light"><head><meta charset="utf-8"><style>${styles(LIGHT)}.bar{margin-left:-3px}.bar>button{width:24px;height:24px}.bar svg{width:15px}.thread p,.thread li,.thread td,.thread th{font-family:ui-serif,Georgia,serif}</style></head><body>
<aside data-testid="sidebar"><a class="new">${copy.labels.newChat}</a>${copy.chats.map((title, i) => `<li style="list-style:none" data-row-key="chat:${ids[i]}" ${i ? '' : 'data-active'}><a href="/chat/${ids[i]}">${title}</a></li>`).join('')}</aside>
<main><header data-testid="chat-header"><button data-testid="chat-title-menu">${copy.chats[0]}</button><span style="flex:1"></span><button class="share" data-action="share">${copy.labels.share}</button></header>
<div class="thread"><article data-transcript-row data-perf-row="human" data-of="u1"><div class="bubble" data-testid="user-message">${copy.question}</div></article>
<article data-transcript-row data-perf-row="assistant" data-of="a1"><div data-reply-words>${answerHtml(copy)}</div><div class="bar" data-cds="MessageActions"><button>${COPY}</button><button>${UP}</button><button>${REDO}</button></div></article></div>
<div class="composer">${copy.labels.composer}</div></main></body></html>`;

const message = (id, role, text) => ({ id, author: { role }, content: { content_type: 'text', parts: [text] }, recipient: 'all', metadata: role === 'assistant' ? { model_slug: 'gpt-5' } : {} });
export function chatgptApi(copy, path) {
  if (path === '/api/auth/session') return { accessToken: 'demo', expires: '2099-01-01' };
  if (!path.startsWith('/backend-api/conversation/')) return null;
  return {
    title: copy.chats[0], create_time: 1767258000, update_time: 1767258000, conversation_id: CHAT_ID, current_node: 'a1',
    mapping: {
      u1: { id: 'u1', parent: null, children: ['a1'], message: message('u1', 'user', copy.question) },
      a1: { id: 'a1', parent: 'u1', children: [], message: message('a1', 'assistant', copy.answer) },
    },
  };
}
