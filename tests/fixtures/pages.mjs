import { CHATGPT_ID, CHATGPT_OTHER_ID, CLAUDE_ID, CLAUDE_OTHER_ID } from './data.mjs';

/** Minimal pages reproducing the attributes both sites carry since late 2026. */
const menuScript = `
function openMenu(trigger, items) {
  document.querySelectorAll('[role=menu]').forEach((menu) => menu.remove());
  const menu = document.createElement('div');
  menu.setAttribute('role', 'menu');
  menu.innerHTML = items;
  document.body.appendChild(menu);
  menu.addEventListener('keydown', (event) => { if (event.key === 'Escape') menu.remove(); });
}
document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-menu]');
  if (trigger) openMenu(trigger, document.getElementById(trigger.dataset.menu).innerHTML);
});`;

const base = 'body{margin:0;font:15px sans-serif;background:#111;color:#eee}main{margin-left:260px;padding:0 24px}aside{position:fixed;width:240px}header{display:flex;height:44px;align-items:center}[role=menu]{position:fixed;top:60px;right:40px;background:#333}';

const chatgptTurn = (key, user, question, assistant, answer) => `
<div data-virtualized-turn><div data-turn-key="${key}"><div data-content-search-turn-key="${key}">
  <div data-talvt-turn-state="complete">
    <div data-chatgpt-search-unit-key="${key}:0:user" data-chatgpt-search-message-ids="${user}">
      <div data-content-search-unit-key="${key}:0:user"><div>${question}</div>
        <div data-markdown-copy="contents"><div data-markdown-copy="exclude"><button aria-label="Copier le message">c</button><button>m</button></div></div>
      </div>
    </div>
    <div data-content-search-unit-key="${key}:1:assistant" data-chatgpt-search-unit-key="${key}:1:assistant" data-chatgpt-search-message-ids="${assistant} ${assistant}">
      <div data-response-body="${assistant}"><p>${answer}</p><pre><button aria-label="Copier le code">c</button>x</pre></div>
    </div>
    <div data-markdown-copy="exclude" class="mt-1.5 turn-action-controls"><div data-markdown-copy="exclude"><button aria-label="Copier">c</button><button aria-haspopup="menu" data-menu="feedback">e</button></div></div>
  </div>
</div></div></div>`;

export const chatgptPage = `<!doctype html><html lang="fr-FR" data-theme="dark"><head><title>ChatGPT</title><style>${base}</style></head><body>
<aside>
  ${[[CHATGPT_ID, 'Recette de cookies lunaires'], [CHATGPT_OTHER_ID, 'Voyage sur Mars']]
    .map(([id, title]) => `<div data-sidebar-archive-chatgpt-id="${id}" role="group"><a href="/c/${id}">${title}</a><button class="row-menu" data-menu="chat">…</button></div>`)
    .join('')}
</aside>
<main data-app-shell-main-surface="browser">
  <header data-app-shell-header-toolbar="true">
    <button data-chat-title-menu="true" aria-haspopup="menu" data-menu="chat">Recette</button>
    <div style="margin-left:auto;display:flex"><div><button data-chat-share-button="true">Partager</button></div><button data-thread-summary-panel-toggle="true">R</button></div>
  </header>
  ${chatgptTurn('k1', 'u1', 'Donne-moi une recette de cookies lunaires.', 'a1', 'Une recette fictive.')}
  ${chatgptTurn('k2', 'u2', 'À quelle température ?', 'a2', 'Visez 175 °C.')}
  <button id="model" aria-haspopup="menu" data-menu="models">Modèle</button>
</main>
<template id="chat"><div role="menuitem" aria-keyshortcuts="R">Renommer</div><div role="menuitem" aria-keyshortcuts="A">Archiver</div><div role="menuitem" class="text-(--color-text-menu-danger)">Supprimer</div></template>
<template id="models"><div role="menuitem">Rapide</div><div role="menuitem">Réflexion</div></template>
<template id="feedback"><div role="menuitem">Bonne réponse</div></template>
<script>${menuScript}</script></body></html>`;

const claudeRow = (id, kind, position, body, actions) => `
<div data-testid="transcript-row"><article data-transcript-row="true" data-perf-row="${kind}" data-of="${id}" data-message-position="${position}">
  ${kind === 'human' ? `<div data-testid="user-message">${body}</div>` : `<div data-testid="assistant-message"><div data-reply-words="true">${body}</div></div>`}
  <div data-cds="MessageActions" role="toolbar" style="display:flex">${actions}<time>10:00</time></div>
</article></div>`;
const copy = '<button data-testid="action-bar-copy" data-action="copy">c</button>';

export const claudePage = `<!doctype html><html lang="en" data-theme="claude" data-mode="dark"><head><title>Claude</title><style>${base}</style></head><body>
<aside data-testid="sidebar"><ul>
  ${[[CLAUDE_ID, 'Recette de cookies lunaires'], [CLAUDE_OTHER_ID, 'Voyage sur Mars']]
    .map(([id, title]) => `<li data-row-key="chat:${id}"><a data-row-main-button="true" href="/chat/${id}">${title}</a><button class="row-menu" aria-haspopup="menu" data-menu="chat">…</button></li>`)
    .join('')}
</ul></aside>
<main>
  <header data-testid="chat-header" role="toolbar">
    <h2>Recette</h2><button data-testid="chat-title-menu" aria-haspopup="menu" data-menu="chat">v</button><span style="flex:1"></span>
    <button data-testid="wiggle-controls-actions-share" data-action="share">Share</button><button data-side-panel-toggle>P</button>
  </header>
  <div data-testid="transcript-list">
    ${claudeRow('cu1', 'human', 1, 'Donne-moi une recette de cookies lunaires.', copy)}
    ${claudeRow('ca1', 'assistant', 2, 'Une recette fictive.', copy)}
    ${claudeRow('cu2', 'human', 3, 'À quelle température ?', copy)}
    ${claudeRow('ca2', 'assistant', 4, 'Visez 175 °C.', copy)}
  </div>
  <button id="model" aria-haspopup="menu" data-menu="models">Model</button>
</main>
<template id="chat"><div role="group"><div role="menuitem" data-testid="rename-session-trigger">Rename</div></div><div role="group"><div role="menuitem" data-testid="archive-session-trigger">Archive</div></div><div role="group"><div role="menuitem" data-testid="delete-session-trigger">Delete</div></div></template>
<template id="models"><div role="menuitem">Opus</div><div role="menuitem">Sonnet</div></template>
<script>${menuScript}</script></body></html>`;

export const legacyChatgptPage = `<!doctype html><html lang="en" class="dark"><body><main>
<div id="conversation-header-actions"><button data-testid="share-chat-button">Share</button></div>
<article data-testid="conversation-turn-1"><div data-message-id="u1" data-message-author-role="user">Question</div><div><button data-testid="copy-turn-action-button">c</button></div></article>
<article data-testid="conversation-turn-2"><div data-message-id="a1" data-message-author-role="assistant">Answer</div><div><button data-testid="copy-turn-action-button">c</button></div></article>
</main></body></html>`;
