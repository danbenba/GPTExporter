import { previewText } from '../dom-text';
import type { TurnBar, TurnLocation } from '../types';

const UNIT = '[data-chatgpt-search-unit-key]';
const USER_UNIT = '[data-chatgpt-search-unit-key$=":user"]';
const ASSISTANT_UNIT = '[data-chatgpt-search-unit-key$=":assistant"]';
const TURN = '[data-turn-key]';
const ACTIONS = '[data-markdown-copy="exclude"]';

const LEGACY_COPY = '[data-testid="copy-turn-action-button"]';
const LEGACY_TURN = '[data-testid^="conversation-turn"]';
const LEGACY_MESSAGE = '[data-message-id]';

function unitMessageIds(unit: Element): string[] {
  const ids = (unit.getAttribute('data-chatgpt-search-message-ids') ?? '').split(/\s+/);
  return [...new Set(ids.filter(Boolean))];
}

/** The innermost row holding the buttons, whatever wrappers surround it. */
function buttonRow(container: Element | null | undefined): HTMLElement | null {
  const button = container?.querySelector('button');
  const row = button?.closest<HTMLElement>(ACTIONS) ?? button?.parentElement ?? null;
  return row && container?.contains(row) ? row : null;
}

function userBar(unit: Element): HTMLElement | null {
  const rows = [...unit.querySelectorAll<HTMLElement>(ACTIONS)].filter((row) =>
    row.querySelector(':scope > button, :scope > span > button'),
  );
  return rows[rows.length - 1] ?? null;
}

export function listChatgptTurnBars(root: ParentNode = document): TurnBar[] {
  const bars: TurnBar[] = [];

  for (const turn of root.querySelectorAll<HTMLElement>(TURN)) {
    for (const unit of turn.querySelectorAll<HTMLElement>(USER_UNIT)) {
      const bar = userBar(unit);
      if (bar) bars.push({ bar, turn: unit });
    }
    if (!turn.querySelector(ASSISTANT_UNIT)) continue;
    const controls = [...turn.querySelectorAll('.turn-action-controls')].filter(
      (element) => !element.closest(UNIT),
    );
    const bar = buttonRow(controls[controls.length - 1]);
    if (bar) bars.push({ bar, turn });
  }

  for (const copy of root.querySelectorAll<HTMLElement>(LEGACY_COPY)) {
    const turn = copy.closest<HTMLElement>(LEGACY_TURN);
    if (turn && copy.parentElement) bars.push({ bar: copy.parentElement, turn });
  }
  return bars;
}

function describeLegacyTurn(turn: HTMLElement): TurnLocation {
  const authored = [...turn.querySelectorAll(LEGACY_MESSAGE)];
  const role = authored[0]?.getAttribute('data-message-author-role') === 'user' ? 'user' : 'assistant';
  const ids = authored.map((node) => node.getAttribute('data-message-id') ?? '').filter(Boolean);
  const text = previewText(authored[authored.length - 1]);

  let userPreview = role === 'user' ? text : null;
  if (role === 'assistant') {
    const turns = [...document.querySelectorAll(LEGACY_TURN)];
    for (let index = turns.indexOf(turn) - 1; index >= 0; index -= 1) {
      const user = turns[index].querySelector('[data-message-author-role="user"]');
      if (!user) continue;
      userPreview = previewText(user);
      break;
    }
  }
  return {
    role,
    messageIds: ids,
    messageIndex: null,
    userMessageIndex: null,
    userPreview,
    assistantPreview: role === 'assistant' ? text : null,
  };
}

export function describeChatgptTurn(turn: HTMLElement): TurnLocation {
  if (turn.matches(LEGACY_TURN)) return describeLegacyTurn(turn);

  if (turn.matches(USER_UNIT)) {
    return {
      role: 'user',
      messageIds: unitMessageIds(turn),
      messageIndex: null,
      userMessageIndex: null,
      userPreview: userText(turn),
      assistantPreview: null,
    };
  }

  const units = [...turn.querySelectorAll(ASSISTANT_UNIT)];
  const users = turn.querySelectorAll(USER_UNIT);
  const last = units[units.length - 1];
  return {
    role: 'assistant',
    messageIds: [...new Set(units.flatMap(unitMessageIds))],
    messageIndex: null,
    userMessageIndex: null,
    userPreview: users.length > 0 ? userText(users[users.length - 1]) : null,
    assistantPreview: previewText(last?.querySelector('[data-response-body]') ?? last),
  };
}

function userText(unit: Element): string | null {
  const copy = unit.cloneNode(true) as Element;
  copy.querySelectorAll(`${ACTIONS}, button`).forEach((node) => node.remove());
  return previewText(copy);
}

export function isChatgptDark(): boolean {
  const root = document.documentElement;
  const theme = root.dataset.theme;
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  return getComputedStyle(root).colorScheme === 'dark';
}
