import { t } from '@/i18n';
import type { Provider } from '@/core/providers/types';
import { logoSvg } from '@/content/ui/icons';
import { buttonStyle, styleIcon, styleMenuItem } from './button-style';
import { conversationFromOrigin } from './menu-origin';

const MENU_ITEM_CLASS = 'gptx-menu-item-gptx';
const CONVERSATION_ID_PATTERN =
  /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
const DELETE_LABEL = /^(supprimer|delete|effacer|remove)/i;

function findConversationId(menu: Element, provider: Provider): string | null {
  const trigger = document.querySelector(
    '[aria-expanded="true"][aria-haspopup], [data-state="open"][aria-haspopup]',
  );
  const row =
    trigger?.closest('li, [role="listitem"], a')?.querySelector('a[href]') ??
    trigger?.closest('a[href]');
  const fromHref = row?.getAttribute('href')?.match(CONVERSATION_ID_PATTERN)?.[1];
  if (fromHref) return fromHref;

  const labelled = menu.getAttribute('aria-labelledby');
  if (labelled) {
    const source = document.getElementById(labelled);
    const anchor = source?.closest('li, a')?.querySelector('a[href]');
    const id = anchor?.getAttribute('href')?.match(CONVERSATION_ID_PATTERN)?.[1];
    if (id) return id;
  }

  return provider.getConversationId();
}

function deleteItem(provider: Provider, menu: Element, items: Element[]): Element | undefined {
  const { chatMenuDelete } = provider.selectors;
  const marked = chatMenuDelete ? menu.querySelector(chatMenuDelete) : null;
  return marked ?? items.find((item) => DELETE_LABEL.test(item.textContent?.trim() ?? ''));
}

/** ChatGPT and Claude open many unrelated menus (models, tools, feedback): skip those. */
function resolveMenu(
  provider: Provider,
  menu: Element,
  items: Element[],
): { conversationId: string | null; destructive: Element | undefined } {
  const destructive = deleteItem(provider, menu, items);
  if (!provider.selectors.chatMenuDelete) {
    return { conversationId: findConversationId(menu, provider), destructive };
  }
  return { conversationId: destructive ? conversationFromOrigin(provider, menu) : null, destructive };
}

function dismissMenu(menu: Element): void {
  menu.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }),
  );
}

function insertionPoint(
  items: Element[],
  destructive: Element | undefined,
): { anchor: Element; before: boolean } {
  if (destructive) return { anchor: destructive, before: true };
  return { anchor: items[items.length - 1], before: false };
}

export function mountChatMenuItem(
  provider: Provider,
  onSelect: (conversationId: string) => void,
): void {
  const menuSelector = provider.selectors.chatMenu;
  const itemSelector = provider.selectors.chatMenuItem;
  if (!menuSelector || !itemSelector) return;

  for (const menu of document.querySelectorAll(menuSelector)) {
    const mounted = menu.querySelector<HTMLElement>(`.${MENU_ITEM_CLASS}`);
    const items = [...menu.querySelectorAll(itemSelector)].filter((item) => item !== mounted);
    if (items.length === 0) continue;

    const { conversationId, destructive } = resolveMenu(provider, menu, items);
    if (mounted) {
      // The site may reuse a menu for another conversation: never keep the previous one.
      if (mounted.dataset.conversationId === conversationId) continue;
      mounted.remove();
    }
    if (!conversationId) continue;

    const shortcut = provider.selectors.chatMenuShortcut;
    const item = document.createElement('button');
    item.className = MENU_ITEM_CLASS;
    item.type = 'button';
    item.dataset.conversationId = conversationId;
    item.setAttribute('role', 'menuitem');
    if (shortcut) item.setAttribute('aria-keyshortcuts', shortcut);
    const style = buttonStyle(provider);
    item.innerHTML =
      `<span class="gptx-menu-icon">${logoSvg}</span>` +
      `<span class="gptx-menu-label">${t('exportChat')}</span>` +
      (shortcut ? `<span class="gptx-menu-kbd">${shortcut}</span>` : '');

    styleMenuItem(item, style, provider.id === 'chatgpt');
    styleIcon(item, 16);
    const kbd = item.querySelector('.gptx-menu-kbd') as HTMLElement | null;
    if (kbd) {
      kbd.style.setProperty('margin-left', 'auto', 'important');
      kbd.style.setProperty('padding-left', '16px', 'important');
      kbd.style.setProperty('font-size', '13px', 'important');
      kbd.style.setProperty('color', style.palette.textTertiary, 'important');
    }
    const label = item.querySelector('.gptx-menu-label') as HTMLElement | null;
    if (label) {
      label.style.setProperty('flex', '1', 'important');
      label.style.setProperty('min-width', '0', 'important');
      label.style.setProperty('overflow', 'hidden', 'important');
      label.style.setProperty('text-overflow', 'ellipsis', 'important');
    }

    let cleanup = (): void => {};
    const trigger = () => {
      cleanup();
      dismissMenu(menu);
      onSelect(conversationId);
    };

    item.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      trigger();
    });

    if (shortcut) {
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key.toLowerCase() !== shortcut.toLowerCase()) return;
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (!document.body.contains(item)) {
          cleanup();
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        trigger();
      };
      const observer = new MutationObserver(() => {
        if (!document.body.contains(item)) cleanup();
      });
      cleanup = () => {
        document.removeEventListener('keydown', onKeyDown, true);
        observer.disconnect();
      };
      observer.observe(document.body, { childList: true, subtree: true });
      document.addEventListener('keydown', onKeyDown, true);
    }

    const { anchor, before } = insertionPoint(items, destructive);
    if (before) anchor.before(item);
    else anchor.after(item);
  }
}
