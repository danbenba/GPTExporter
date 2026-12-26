import { previewText } from '../dom-text';
import type { TurnBar, TurnLocation } from '../types';

const ROW = '[data-transcript-row]';
const ACTIONS = '[data-cds="MessageActions"]';

const LEGACY_COPY = '[data-testid="action-bar-copy"]';
const LEGACY_MESSAGE = '[data-testid="user-message"], .font-claude-response';

function isUserRow(row: Element): boolean {
  return row.getAttribute('data-perf-row') === 'human' || Boolean(row.querySelector('[data-testid="user-message"]'));
}

export function listClaudeTurnBars(root: ParentNode = document): TurnBar[] {
  const bars: TurnBar[] = [];

  for (const row of root.querySelectorAll<HTMLElement>(ROW)) {
    const found = [...row.querySelectorAll<HTMLElement>(ACTIONS)];
    const bar = found[found.length - 1];
    if (bar?.querySelector('button')) bars.push({ bar, turn: row });
  }

  for (const copy of root.querySelectorAll<HTMLElement>(LEGACY_COPY)) {
    if (copy.closest(ROW) || !copy.parentElement) continue;
    let turn: HTMLElement | null = copy.parentElement;
    for (let depth = 0; depth < 10 && turn; depth += 1) {
      if (turn.querySelector(LEGACY_MESSAGE)) break;
      turn = turn.parentElement;
    }
    if (turn?.querySelector(LEGACY_MESSAGE)) bars.push({ bar: copy.parentElement, turn });
  }
  return bars;
}

function rowText(row: Element | null): string | null {
  if (!row) return null;
  return previewText(
    row.querySelector('[data-testid="user-message"]') ??
      row.querySelector('[data-reply-words]') ??
      row.querySelector('[data-testid="assistant-message"]') ??
      row,
  );
}

function describeLegacyTurn(turn: HTMLElement): TurnLocation {
  const nodes = [...document.querySelectorAll<HTMLElement>(LEGACY_MESSAGE)];
  const position = nodes.findIndex((node) => turn.contains(node));
  const isUser = (node: Element | undefined) => node?.getAttribute('data-testid') === 'user-message';
  const role = isUser(nodes[position]) ? 'user' : 'assistant';

  let userIndex = role === 'user' ? position : -1;
  for (let index = position - 1; role === 'assistant' && index >= 0; index -= 1) {
    if (!isUser(nodes[index])) continue;
    userIndex = index;
    break;
  }
  return {
    role,
    messageIds: [],
    messageIndex: position >= 0 ? position : null,
    userMessageIndex: userIndex >= 0 ? userIndex : null,
    userPreview: previewText(nodes[userIndex]),
    assistantPreview: role === 'assistant' ? previewText(nodes[position]) : null,
  };
}

export function describeClaudeTurn(turn: HTMLElement): TurnLocation {
  if (!turn.matches(ROW)) return describeLegacyTurn(turn);

  const id = turn.getAttribute('data-of');
  const messageIds = id ? [id] : [];
  if (isUserRow(turn)) {
    return {
      role: 'user',
      messageIds,
      messageIndex: null,
      userMessageIndex: null,
      userPreview: rowText(turn),
      assistantPreview: null,
    };
  }

  const rows = [...document.querySelectorAll(ROW)];
  let prompt: Element | null = null;
  for (let index = rows.indexOf(turn) - 1; index >= 0; index -= 1) {
    if (!isUserRow(rows[index])) continue;
    prompt = rows[index];
    break;
  }
  return {
    role: 'assistant',
    messageIds,
    messageIndex: null,
    userMessageIndex: null,
    userPreview: rowText(prompt),
    assistantPreview: rowText(turn),
  };
}
