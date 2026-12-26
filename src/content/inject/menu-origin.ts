import type { Provider } from '@/core/providers/types';

const MENU = '[role="menu"]';

let lastTarget: Element | null = null;
const originOf = new WeakMap<Element, Element>();

function remember(event: Event): void {
  const target = event.target;
  if (!(target instanceof Element) || target.closest(MENU)) return;
  lastTarget = target;
}

function bind(menu: Element): void {
  if (lastTarget) originOf.set(menu, lastTarget);
}

function isOpen(menu: Element): boolean {
  return (
    !menu.hasAttribute('hidden') &&
    menu.getAttribute('aria-hidden') !== 'true' &&
    menu.getAttribute('data-state') !== 'closed'
  );
}

/**
 * Ties each menu to what opened it, as soon as it opens. Later clicks and keys do not change it;
 * a menu node the site hides and shows again is tied anew.
 */
export function watchMenuOrigin(): void {
  for (const type of ['pointerdown', 'contextmenu', 'keydown']) {
    document.addEventListener(type, remember, true);
  }
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const menu = record.target as Element;
        if (menu.matches(MENU) && isOpen(menu)) bind(menu);
        continue;
      }
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(MENU)) bind(node);
        node.querySelectorAll(MENU).forEach(bind);
      }
    }
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden', 'aria-hidden', 'data-state'],
  });
}

/**
 * Conversation a menu belongs to, or null when that cannot be established.
 * Never guesses: exporting another conversation than the one clicked would be worse than no entry.
 */
export function conversationFromOrigin(provider: Provider, menu: Element): string | null {
  const { chatRow, chatTitleTrigger } = provider.selectors;
  const origin = originOf.get(menu);
  if (!origin) return null;

  if (chatTitleTrigger && origin.closest(chatTitleTrigger)) return provider.getConversationId();

  const row = chatRow ? origin.closest(chatRow) : null;
  const link = row?.matches('a[href]') ? row : row?.querySelector('a[href]');
  const href = link?.getAttribute('href');
  if (!href) return null;
  return provider.getConversationId(new URL(href, location.origin).pathname);
}
