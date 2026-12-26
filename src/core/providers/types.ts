import type { NormalizedConversation } from '@/core/model/normalized';

export type ProviderId = 'chatgpt' | 'claude' | 'grok' | 'gemini' | 'perplexity';

export interface ProviderTheme {
  fontFamily: string;
  radiusModal: string;
  radiusControl: string;
  radiusPill: string;
  spring: string;
  dark: ProviderPalette;
  light: ProviderPalette;
}

export interface ProviderPalette {
  bgPrimary: string;
  bgSecondary: string;
  bgTertiary: string;
  bgElevated: string;
  scrim: string;
  scrimBlur: string;
  borderDefault: string;
  borderLight: string;
  borderExtraLight: string;
  borderButton: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverted: string;
  surfaceHover: string;
  accent: string;
  primaryBg: string;
  primaryBgHover: string;
  danger: string;
  success: string;
  shadowModal: string;
}

export interface ProviderSelectors {
  headerAnchor: string;
  turnActionButton: string;
  conversationTurn: string;
  messageIdAttribute: string;
  messageRoleAttribute: string;
  competitorHeaderButton?: string;
  competitorTurnButton?: string;
  chatMenu?: string;
  chatMenuItem?: string;
  chatMenuShortcut?: string;
  /** Destructive entry of a conversation menu: tells it apart from every other menu. */
  chatMenuDelete?: string;
  /** Sidebar row owning a conversation link. */
  chatRow?: string;
  /** Title-bar trigger of the open conversation's menu. */
  chatTitleTrigger?: string;
}

export interface TurnLocation {
  role: 'user' | 'assistant';
  /** Ids shared by the page and the API. Empty when the page exposes none. */
  messageIds: string[];
  messageIndex: number | null;
  userMessageIndex: number | null;
  userPreview: string | null;
  assistantPreview: string | null;
}

export interface TurnBar {
  bar: HTMLElement;
  turn: HTMLElement;
}

export interface ProviderToastStyle {
  placement: 'top-center' | 'bottom-right';
  openAnimation: string;
  openDuration: string;
  openEasing: string;
  closeAnimation: string;
  closeDuration: string;
  closeEasing: string;
  radius: string;
  shadow: string;
}

export interface Provider {
  id: ProviderId;
  label: string;
  origins: readonly string[];
  conversationPathPattern: RegExp;
  theme: ProviderTheme;
  selectors: ProviderSelectors;
  toast: ProviderToastStyle;
  resolveHeaderAnchor?(): Element | null;
  listTurnBars?(): TurnBar[];
  describeTurn?(turn: HTMLElement): TurnLocation;
  matches(url?: string): boolean;
  getConversationId(pathname?: string): string | null;
  conversationUrl(conversationId: string): string;
  fetchConversation(conversationId: string): Promise<{
    normalized: NormalizedConversation;
    raw: unknown;
  }>;
  resolveAsset(pointer: string, conversationId?: string): Promise<string | null>;
  isDarkTheme(): boolean;
}
