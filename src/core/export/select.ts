import type { ExportOptions } from '@/core/model/export-options';
import type { NormalizedConversation, NormalizedMessage } from '@/core/model/normalized';
import { applyExportOptions } from './filter';

export interface MessageSelection {
  messageIds: string[];
  messageIndex: number | null;
  userMessageIndex: number | null;
  withPrompt: boolean;
}

export class MessageNotFoundError extends Error {
  constructor() {
    super('Message not found in the conversation');
    this.name = 'MessageNotFoundError';
  }
}

function promptBefore(messages: NormalizedMessage[], index: number): NormalizedMessage | undefined {
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    if (messages[cursor].role === 'user') return messages[cursor];
  }
  return undefined;
}

/** Keeps the selected message, plus the prompt it answers when asked to. */
export function selectMessages(
  conversation: NormalizedConversation,
  selection: MessageSelection,
): NormalizedConversation {
  const { messages } = conversation;
  const kept = new Set<NormalizedMessage>();

  if (selection.messageIds.length > 0) {
    const wanted = new Set(selection.messageIds);
    messages.forEach((message) => {
      if (wanted.has(message.id)) kept.add(message);
    });
    const first = messages.findIndex((message) => kept.has(message));
    if (selection.withPrompt && first >= 0 && messages[first].role !== 'user') {
      const prompt = promptBefore(messages, first);
      if (prompt) kept.add(prompt);
    }
  } else {
    const indexes = [selection.messageIndex, selection.withPrompt ? selection.userMessageIndex : null];
    for (const index of indexes) {
      if (index !== null && messages[index]) kept.add(messages[index]);
    }
  }

  if (kept.size === 0) throw new MessageNotFoundError();
  return { ...conversation, messages: messages.filter((message) => kept.has(message)) };
}

/**
 * Selects first, on the conversation as fetched: page positions and ids refer to that one.
 * Options then trim the content, but never the whole of what the user picked.
 */
export function exportSelection(
  conversation: NormalizedConversation,
  selection: MessageSelection,
  options: ExportOptions,
): NormalizedConversation {
  const selected = selectMessages(conversation, selection);
  const picked = selectMessages(conversation, { ...selection, withPrompt: false });
  const single: ExportOptions = {
    ...options,
    includeUserMessages: true,
    includeAssistantMessages: true,
    messageLimit: null,
  };
  const trimmed = applyExportOptions(selected, single);
  const pickedIds = new Set(picked.messages.map((message) => message.id));
  if (trimmed.messages.some((message) => pickedIds.has(message.id))) return trimmed;
  return applyExportOptions(selected, { ...single, includeThoughts: true, includeToolBlocks: true });
}
