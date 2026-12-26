import { describe, expect, it } from 'vitest';
import { extractFileId } from '@/core/api/files';
import { applyExportOptions } from '@/core/export/filter';
import { markdownExporter } from '@/core/export/markdown/exporter';
import { modelDisplayName } from '@/core/export/render-utils';
import { exportSelection, MessageNotFoundError, selectMessages } from '@/core/export/select';
import { DEFAULT_EXPORT_OPTIONS } from '@/core/model/export-options';
import { normalizeClaudeConversation } from '@/core/providers/claude/normalize';
import { normalizeConversation } from '@/core/tree/normalize';
import { resolveReferences } from '@/core/tree/references';
import { chatgptConversation, claudeConversation } from '../fixtures/data.mjs';

const chatgpt = normalizeConversation({ ...chatgptConversation, id: 'x' } as never, 'https://chatgpt.com/c/x');
const claude = { ...normalizeClaudeConversation(claudeConversation as never, 'https://claude.ai/chat/x'), source: 'claude' as const };
const all = (conversation: { messages: Array<{ blocks: Array<{ text: string }> }> }) =>
  conversation.messages.flatMap((message) => message.blocks.map((block) => block.text)).join('\n');
const pick = { messageIndex: null, userMessageIndex: null };

describe('ChatGPT answers', () => {
  it('turns citation markers into links and lists the source once', () => {
    const answer = chatgpt.messages[chatgpt.messages.length - 1];
    expect(answer.blocks[0].text).toBe('Visez 175 °C([Guide du four](https://example.com/four)) à Lunaville.');
    expect(answer.citations).toEqual([{ url: 'https://example.com/four', title: 'Guide du four' }]);
  });

  it('never leaves a private-use character behind', () => {
    expect(resolveReferences('a\ue200cite\ue202turn9\ue201b\ue203')).toBe('ab');
  });

  it('never makes a link of anything but a web address', () => {
    const marker = '\ue200cite\ue202turn1\ue201';
    const items = [{ url: 'javascript:alert(1)', title: 'Piège' }];
    expect(resolveReferences(`a${marker}`, [{ matched_text: marker, items }])).toBe('a(Piège)');
  });

  it('names new models', () => {
    expect(modelDisplayName('gpt-6-2-thinking-wm')).toBe('GPT-6.2 Thinking');
    expect(modelDisplayName('claude-opus-5-6')).toBe('Claude Opus 5.6');
  });

  it('recognises both kinds of file ids', () => {
    expect(extractFileId('file-service://file-AbC123')).toBe('file-AbC123');
    expect(extractFileId('sediment://file_00000000abcd')).toBe('file_00000000abcd');
  });
});

describe('export options', () => {
  it.each([['ChatGPT', chatgpt, 'search_query'], ['Claude', claude, '"query"']] as const)(
    'hides %s tool calls by default and shows them on request',
    (_, conversation, marker) => {
      expect(all(applyExportOptions(conversation, DEFAULT_EXPORT_OPTIONS))).not.toContain(marker);
      expect(all(applyExportOptions(conversation, { ...DEFAULT_EXPORT_OPTIONS, includeToolBlocks: true }))).toContain(marker);
    },
  );

  it('selects a reply with or without its prompt', () => {
    const ids = (withPrompt: boolean) =>
      selectMessages(claude, { ...pick, messageIds: ['ca2'], withPrompt }).messages.map(({ id }) => id);
    expect(ids(true)).toEqual(['cu2', 'ca2']);
    expect(ids(false)).toEqual(['ca2']);
  });

  const thinking = {
    ...claude,
    messages: claude.messages.map((message) =>
      message.id === 'ca1' ? { ...message, blocks: [{ kind: 'thought' as const, text: 'Je réfléchis' }] } : message,
    ),
  };

  it('counts page positions before hiding anything', () => {
    const selection = { messageIds: [], messageIndex: 3, userMessageIndex: 2, withPrompt: true };
    const { messages } = exportSelection(thinking, selection, DEFAULT_EXPORT_OPTIONS);
    expect(messages.map(({ id }) => id)).toEqual(['cu2', 'ca2']);
  });

  it('keeps a picked message even when options would hide all of it', () => {
    const options = { ...DEFAULT_EXPORT_OPTIONS, includeThoughts: false };
    const result = exportSelection(thinking, { ...pick, messageIds: ['ca1'], withPrompt: true }, options);
    expect(result.messages.map(({ id }) => id)).toEqual(['cu1', 'ca1']);
  });

  it('fails loudly instead of writing an empty file', () => {
    expect(() => selectMessages(claude, { ...pick, messageIds: ['nope'], withPrompt: true })).toThrow(MessageNotFoundError);
  });

  it('signs replies with the right assistant', async () => {
    const build = async (conversation: typeof claude | typeof chatgpt) =>
      (await markdownExporter.build({ conversation, raw: null, options: DEFAULT_EXPORT_OPTIONS, assets: {}, locale: 'fr' })).content;
    expect(await build(claude)).toContain('## Claude');
    expect(await build(claude)).not.toContain('## ChatGPT');
    expect(await build({ ...chatgpt, source: 'chatgpt' })).toContain('## ChatGPT');
  });
});
