import type { Provider } from '../types';
import { fetchClaudeConversation, resolveClaudeAsset } from './api';
import { describeClaudeTurn, listClaudeTurnBars } from './dom';
import { normalizeClaudeConversation } from './normalize';
import {
  fetchSessionEvents,
  fetchSessionMeta,
  normalizeSession,
  sessionIdFromPath,
  SESSION_ID_PATTERN,
} from './sessions';
import { claudeTheme } from './theme';

const PATH_PATTERN =
  /\/chat\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

function isSessionId(id: string): boolean {
  return SESSION_ID_PATTERN.test(id);
}

export const claudeProvider: Provider = {
  id: 'claude',
  label: 'Claude',
  origins: ['https://claude.ai'],
  conversationPathPattern: PATH_PATTERN,
  theme: claudeTheme,
  selectors: {
    headerAnchor: '[data-testid="chat-header"] [data-action="share"]',
    turnActionButton: '[data-testid="action-bar-copy"]',
    conversationTurn: '.font-claude-response',
    messageIdAttribute: 'data-message-uuid',
    messageRoleAttribute: 'data-testid',
    chatMenu: '[role="menu"]',
    chatMenuItem: '[role="menuitem"]',
    chatMenuDelete: '[data-testid="delete-session-trigger"]',
    chatRow: 'li[data-row-key], li',
    chatTitleTrigger: '[data-testid="chat-title-menu"], [data-testid="chat-header"]',
    chatMenuShortcut: 'E',
  },
  toast: {
    placement: 'bottom-right',
    openAnimation: 'gptx-toast-slide-x',
    openDuration: '.2s',
    openEasing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    closeAnimation: 'gptx-toast-fade',
    closeDuration: '.2s',
    closeEasing: 'ease-in',
    radius: '12px',
    shadow: '0 4px 8px 0 rgba(11,11,11,.08), 0 12px 28px -2px rgba(0,0,0,.24)',
  },
  resolveHeaderAnchor() {
    const header = document.querySelector('[data-testid="chat-header"]');
    return (
      header?.querySelector('[data-side-panel-toggle]') ??
      header ??
      document.querySelector('button[aria-label="Fichiers"], button[aria-label="Files"]')
    );
  },
  listTurnBars: () => listClaudeTurnBars(),
  describeTurn: describeClaudeTurn,
  matches(url = location.href) {
    return this.origins.some((origin) => url.startsWith(origin));
  },
  getConversationId(pathname = location.pathname) {
    return pathname.match(PATH_PATTERN)?.[1] ?? sessionIdFromPath(pathname);
  },
  conversationUrl(conversationId) {
    if (isSessionId(conversationId)) {
      return `${location.origin}${location.pathname}`;
    }
    return `${location.origin}/chat/${conversationId}`;
  },
  async fetchConversation(conversationId) {
    if (isSessionId(conversationId)) {
      const [meta, events] = await Promise.all([
        fetchSessionMeta(conversationId),
        fetchSessionEvents(conversationId),
      ]);
      const normalized = normalizeSession(
        meta,
        events,
        this.conversationUrl(conversationId),
        conversationId,
      );
      return { normalized, raw: { session: meta, events } };
    }
    const raw = await fetchClaudeConversation(conversationId);
    const normalized = normalizeClaudeConversation(raw, this.conversationUrl(raw.uuid));
    return { normalized: { ...normalized, source: 'claude' }, raw };
  },
  resolveAsset(pointer) {
    return resolveClaudeAsset(pointer);
  },
  isDarkTheme() {
    const mode = document.documentElement.dataset.mode;
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    const scheme = getComputedStyle(document.documentElement).colorScheme;
    if (scheme.includes('dark') && !scheme.includes('light')) return true;
    if (document.documentElement.classList.contains('light')) return false;
    if (document.documentElement.classList.contains('dark')) return true;
    const background = getComputedStyle(document.body).backgroundColor;
    const channels = background.match(/\d+/g);
    if (!channels) return true;
    const [r, g, b] = channels.slice(0, 3).map(Number);
    return (r * 299 + g * 587 + b * 114) / 1000 < 128;
  },
};
