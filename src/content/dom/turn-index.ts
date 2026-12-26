import type { Provider, TurnLocation } from '@/core/providers/types';

function clean(value: string): string {
  return value
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 1200);
}

const POSITIONAL_MARKERS: Partial<Record<Provider['id'], string>> = {
  grok: '.message-bubble, [class*="response-content"]',
  gemini: 'user-query, model-response',
  perplexity: '[class*="prose"]',
};

function positionalNodes(provider: Provider): HTMLElement[] {
  const marker = POSITIONAL_MARKERS[provider.id];
  if (!marker) return [];
  return [...document.querySelectorAll<HTMLElement>(marker)];
}

function isUserNode(provider: Provider, node: HTMLElement): boolean {
  if (provider.id === 'gemini') return node.tagName.toLowerCase() === 'user-query';
  if (provider.id === 'grok') return node.classList.contains('message-bubble');
  return false;
}

export function describeTurn(provider: Provider, turn: HTMLElement): TurnLocation {
  if (provider.describeTurn) return provider.describeTurn(turn);

  const nodes = positionalNodes(provider);
  const position = nodes.findIndex((node) => turn.contains(node) || node === turn);
  const current = nodes[position] ?? null;
  const role = current && isUserNode(provider, current) ? 'user' : 'assistant';
  const preview = current ? clean(current.innerText ?? '') : null;

  let previousUser: string | null = null;
  let previousUserIndex: number | null = null;
  for (let index = position - 1; index >= 0; index -= 1) {
    if (isUserNode(provider, nodes[index])) {
      previousUser = clean(nodes[index].innerText ?? '');
      previousUserIndex = index;
      break;
    }
  }

  return {
    role,
    messageIds: [],
    messageIndex: position >= 0 ? position : null,
    userMessageIndex: role === 'user' ? position : previousUserIndex,
    userPreview: role === 'user' ? preview : previousUser,
    assistantPreview: role === 'assistant' ? preview : null,
  };
}
