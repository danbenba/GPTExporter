import { fetchConversation } from '@/core/api/conversation-service';
import { resolveFileUrl } from '@/core/api/files';
import { normalizeConversation } from '@/core/tree/normalize';
import type { Provider } from '../types';
import { describeChatgptTurn, isChatgptDark, listChatgptTurnBars } from './dom';
import { chatgptTheme } from './theme';

const PATH_PATTERN =
  /\/c\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

export const chatgptProvider: Provider = {
  id: 'chatgpt',
  label: 'ChatGPT',
  origins: ['https://chatgpt.com', 'https://chat.openai.com'],
  conversationPathPattern: PATH_PATTERN,
  theme: chatgptTheme,
  selectors: {
    headerAnchor: '[data-chat-share-button]',
    turnActionButton: '[data-testid="copy-turn-action-button"]',
    conversationTurn: '[data-testid^="conversation-turn"]',
    messageIdAttribute: 'data-message-id',
    messageRoleAttribute: 'data-message-author-role',
    competitorHeaderButton: '#acrobat-chatgpt-convert-to-pdf',
    competitorTurnButton: '.acrobat-chatgpt-response-convert-btn',
    chatMenu: '[role="menu"]',
    chatMenuItem: '[role="menuitem"]',
    chatMenuDelete: '[role="menuitem"][class*="danger"]',
    chatMenuShortcut: 'E',
    chatRow: '[data-sidebar-archive-chatgpt-id], li',
    chatTitleTrigger: '[data-chat-title-menu]',
  },
  toast: {
    placement: 'top-center',
    openAnimation: 'gptx-toast-slide-down',
    openDuration: '.24s',
    openEasing: 'cubic-bezier(.175, .885, .32, 1)',
    closeAnimation: 'gptx-toast-fade',
    closeDuration: '.12s',
    closeEasing: 'cubic-bezier(.4, 0, 1, 1)',
    radius: '12px',
    shadow: 'rgba(67, 90, 111, .3) 0 0 1px, rgba(67, 90, 111, .3) 0 5px 8px -4px',
  },
  resolveHeaderAnchor() {
    return (
      document.querySelector('#conversation-header-actions') ??
      document.querySelector('[data-app-shell-header-toolbar] [data-thread-summary-panel-toggle]')
    );
  },
  listTurnBars: () => listChatgptTurnBars(),
  describeTurn: describeChatgptTurn,
  matches(url = location.href) {
    return this.origins.some((origin) => url.startsWith(origin));
  },
  getConversationId(pathname = location.pathname) {
    return pathname.match(PATH_PATTERN)?.[1] ?? null;
  },
  conversationUrl(conversationId) {
    return `${location.origin}/c/${conversationId}`;
  },
  async fetchConversation(conversationId) {
    const raw = await fetchConversation(conversationId);
    const normalized = normalizeConversation(raw, this.conversationUrl(raw.id));
    return { normalized: { ...normalized, source: 'chatgpt' }, raw };
  },
  resolveAsset(pointer, conversationId) {
    return resolveFileUrl(pointer, conversationId);
  },
  isDarkTheme: isChatgptDark,
};
