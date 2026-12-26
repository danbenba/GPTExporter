/** Fictional conversations, shaped like the answers of both APIs. No real chat was used. */
const O = '\ue200';
const C = '\ue201';
const S = '\ue202';

export const CHATGPT_ID = '11111111-1111-4111-8111-111111111111';
export const CHATGPT_OTHER_ID = '22222222-2222-4222-8222-222222222222';
export const CLAUDE_ID = '33333333-3333-4333-8333-333333333333';
export const CLAUDE_OTHER_ID = '44444444-4444-4444-8444-444444444444';

const text = (id, role, value, extra = {}) => ({
  id,
  author: { role },
  create_time: 1798000000,
  content: { content_type: 'text', parts: [value] },
  recipient: 'all',
  metadata: {},
  ...extra,
});

const chain = (messages) => {
  const mapping = { root: { id: 'root', parent: null, children: [], message: null } };
  let parent = 'root';
  for (const message of messages) {
    mapping[message.id] = { id: message.id, parent, children: [], message };
    mapping[parent].children.push(message.id);
    parent = message.id;
  }
  return { mapping, current_node: parent };
};

export const COOKIES = `# Cookies lunaires

Une recette fictive pour **12 cookies**.

- 200 g de farine d'étoile
- 120 g de beurre de comète
- 80 g de pépites de cratère

| Étape | Durée |
| --- | --- |
| Mélange | 10 min |
| Cuisson | 12 min |

\`\`\`python
portions = 12
par_personne = 3
print(portions // par_personne)
\`\`\``;

export const chatgptConversation = {
  title: 'Recette de cookies lunaires',
  create_time: 1798000000,
  update_time: 1798000600,
  conversation_id: CHATGPT_ID,
  ...chain([
    text('u1', 'user', 'Donne-moi une recette de cookies lunaires.'),
    {
      ...text('t1', 'assistant', ''),
      content: { content_type: 'thoughts', thoughts: [{ content: 'Je choisis des ingrédients.' }] },
    },
    text('a1', 'assistant', COOKIES, { metadata: { model_slug: 'gpt-6-2-thinking-wm' } }),
    text('u2', 'user', 'À quelle température ?'),
    {
      ...text('c1', 'assistant', '', { recipient: 'web.run' }),
      content: { content_type: 'code', text: '{"search_query":"cookies"}' },
    },
    text('a2', 'assistant', `Visez 175 °C${O}cite${S}turn0search0${C} à ${O}entity${S}["city","Lunaville"]${C}.`, {
      metadata: {
        model_slug: 'gpt-6-2-thinking-wm',
        content_references: [
          {
            type: 'grouped_webpages',
            matched_text: `${O}cite${S}turn0search0${C}`,
            items: [{ title: 'Guide du four', url: 'https://example.com/four' }],
          },
        ],
      },
    }),
  ]),
};

export const chatgptOther = {
  title: 'Voyage sur Mars',
  create_time: 1798000000,
  update_time: 1798000000,
  conversation_id: CHATGPT_OTHER_ID,
  ...chain([text('ou1', 'user', 'Que mettre dans ma valise pour Mars ?'), text('oa1', 'assistant', 'Un pull très chaud.')]),
};

const ROOT = '00000000-0000-4000-8000-000000000000';
const claudeMessage = (uuid, parent, sender, index, content) => ({
  uuid,
  parent_message_uuid: parent,
  sender,
  index,
  text: '',
  content,
  created_at: '2026-12-20T10:00:00Z',
  attachments: [],
  files: [],
});

export const claudeConversation = {
  uuid: CLAUDE_ID,
  name: 'Recette de cookies lunaires',
  model: 'claude-opus-5-6',
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:05:00Z',
  current_leaf_message_uuid: 'ca2',
  chat_messages: [
    claudeMessage('cu1', ROOT, 'human', 0, [{ type: 'text', text: 'Donne-moi une recette de cookies lunaires.' }]),
    claudeMessage('ca1', 'cu1', 'assistant', 1, [{ type: 'text', text: COOKIES }]),
    claudeMessage('cu2', 'ca1', 'human', 2, [{ type: 'text', text: 'À quelle température ?' }]),
    claudeMessage('ca2', 'cu2', 'assistant', 3, [
      { type: 'thinking', thinking: 'Je vérifie la cuisson.', summaries: [] },
      { type: 'tool_use', name: 'WebSearch', input: { query: 'cookies' } },
      { type: 'tool_result', name: 'WebSearch', content: [{ type: 'text', text: 'Résultat brut' }] },
      { type: 'text', text: 'Visez 175 °C ([Guide du four](https://example.com/four)).' },
    ]),
  ],
};

export const claudeOther = {
  ...claudeConversation,
  uuid: CLAUDE_OTHER_ID,
  name: 'Voyage sur Mars',
  current_leaf_message_uuid: 'coa1',
  chat_messages: [
    claudeMessage('cou1', ROOT, 'human', 0, [{ type: 'text', text: 'Que mettre dans ma valise pour Mars ?' }]),
    claudeMessage('coa1', 'cou1', 'assistant', 1, [{ type: 'text', text: 'Un pull très chaud.' }]),
  ],
};
