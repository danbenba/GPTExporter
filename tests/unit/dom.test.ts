import { beforeEach, describe, expect, it } from 'vitest';
import { chatgptProvider } from '@/core/providers/chatgpt/provider';
import { claudeProvider } from '@/core/providers/claude/provider';
import { chatgptPage, claudePage, legacyChatgptPage } from '../fixtures/pages.mjs';

function load(html: string): void {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  document.documentElement.replaceWith(document.importNode(parsed.documentElement, true));
}

describe('ChatGPT page', () => {
  beforeEach(() => load(chatgptPage));

  it('finds one action bar per message', () => {
    const roles = chatgptProvider.listTurnBars!().map(({ turn }) => chatgptProvider.describeTurn!(turn).role);
    expect(roles).toEqual(['user', 'assistant', 'user', 'assistant']);
  });

  it('never picks the buttons of a code block', () => {
    for (const { bar } of chatgptProvider.listTurnBars!()) expect(bar.closest('pre')).toBeNull();
  });

  it('describes a reply with its id and its prompt', () => {
    const { turn } = chatgptProvider.listTurnBars!()[1];
    expect(chatgptProvider.describeTurn!(turn)).toMatchObject({
      role: 'assistant',
      messageIds: ['a1'],
      userPreview: 'Donne-moi une recette de cookies lunaires.',
    });
  });

  it('reads the theme attribute', () => {
    expect(chatgptProvider.isDarkTheme()).toBe(true);
    document.documentElement.dataset.theme = 'light';
    expect(chatgptProvider.isDarkTheme()).toBe(false);
  });

  it('reads conversation ids, also inside a project', () => {
    const id = '11111111-1111-4111-8111-111111111111';
    expect(chatgptProvider.getConversationId(`/c/${id}`)).toBe(id);
    expect(chatgptProvider.getConversationId(`/g/g-p-abc/c/${id}`)).toBe(id);
    expect(chatgptProvider.getConversationId('/plugins')).toBeNull();
  });
});

describe('ChatGPT page before the redesign', () => {
  beforeEach(() => load(legacyChatgptPage));

  it('is still supported', () => {
    const bars = chatgptProvider.listTurnBars!();
    expect(bars).toHaveLength(2);
    expect(chatgptProvider.describeTurn!(bars[1].turn)).toMatchObject({
      role: 'assistant',
      messageIds: ['a1'],
      userPreview: 'Question',
    });
    expect(chatgptProvider.resolveHeaderAnchor!()?.id).toBe('conversation-header-actions');
  });
});

describe('Claude page', () => {
  beforeEach(() => load(claudePage));

  it('describes every message', () => {
    const turns = claudeProvider.listTurnBars!().map(({ turn }) => claudeProvider.describeTurn!(turn));
    expect(turns.map((turn) => [turn.role, turn.messageIds[0]])).toEqual([
      ['user', 'cu1'],
      ['assistant', 'ca1'],
      ['user', 'cu2'],
      ['assistant', 'ca2'],
    ]);
    expect(turns[3].userPreview).toBe('À quelle température ?');
  });

  it('anchors the header button on the share button', () => {
    expect(document.querySelector(claudeProvider.selectors.headerAnchor)?.textContent).toBe('Share');
  });

  it('reads the theme attribute', () => {
    expect(claudeProvider.isDarkTheme()).toBe(true);
    document.documentElement.dataset.mode = 'light';
    expect(claudeProvider.isDarkTheme()).toBe(false);
  });
});
