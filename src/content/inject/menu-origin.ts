import type { Provider } from '@/core/providers/types';

let origin: Element | null = null;

function remember(event: Event): void {
  const target = event.target;
  if (!(target instanceof Element) || target.closest('[role="menu"]')) return;
  origin = target;
}

/** Tracks what the user last acted on, i.e. what opened the menu that shows up next. */
export function watchMenuOrigin(): void {
  for (const type of ['pointerdown', 'contextmenu', 'keydown']) {
    document.addEventListener(type, remember, true);
  }
}

/**
 * Conversation a menu belongs to, or null when that cannot be established.
 * Never guesses: exporting another conversation than the one clicked would be worse than no entry.
 */
export function conversationFromOrigin(provider: Provider): string | null {
  const { chatRow, chatTitleTrigger } = provider.selectors;
  if (!origin) return null;

  if (chatTitleTrigger && origin.closest(chatTitleTrigger)) return provider.getConversationId();

  const row = chatRow ? origin.closest(chatRow) : null;
  const link = row?.matches('a[href]') ? row : row?.querySelector('a[href]');
  const href = link?.getAttribute('href');
  if (!href) return null;
  return provider.getConversationId(new URL(href, location.origin).pathname);
}
