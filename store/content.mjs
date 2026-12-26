/** Everything visible in the store images. All of it is made up: no real conversation, name or account. */
export const LANGUAGES = {
  en: {
    lang: 'en-US',
    chats: ['Moon cookies recipe', 'Packing list for Mars', 'Names for a paper boat', 'Haiku about a teapot', 'Plan a treehouse party'],
    labels: { newChat: 'New chat', share: 'Share', composer: 'Ask anything', rename: 'Rename', archive: 'Archive', delete: 'Delete' },
    question: 'Can you invent a recipe for moon cookies?',
    answer: `Here is a batch of **12 moon cookies**, baked at low gravity.

- 200 g of star flour
- 120 g of comet butter
- 80 g of crater chips

| Step | Time |
| --- | --- |
| Mix | 10 min |
| Bake | 12 min |

\`\`\`python
cookies = 12
astronauts = 3
print(cookies // astronauts)
\`\`\``,
    slides: {
      hero: ['Your chats, saved as real files', 'Export ChatGPT and Claude conversations to Markdown, HTML, JSON, TXT or PDF.'],
      place: ['The button is right where you chat', 'Export the whole conversation from the header, or a single reply from under it.'],
      formats: ['One conversation, five formats', 'Tables, code blocks and sources come out intact.'],
      claude: ['Works on Claude, too', 'Need just one answer? Download it or copy it, with or without your question.'],
      privacy: ['Your chats stay yours', 'The file is built in your browser and lands on your computer. No server, no account, no tracking.'],
    },
    tile: 'Save ChatGPT and Claude chats as files',
  },
  fr: {
    lang: 'fr-FR',
    chats: ['Recette de cookies lunaires', 'Valise pour Mars', 'Noms pour un bateau en papier', 'Haïku sur une théière', 'Fête dans une cabane'],
    labels: { newChat: 'Nouveau chat', share: 'Partager', composer: 'Posez une question', rename: 'Renommer', archive: 'Archiver', delete: 'Supprimer' },
    question: 'Tu peux inventer une recette de cookies lunaires ?',
    answer: `Voici une fournée de **12 cookies lunaires**, cuits en faible gravité.

- 200 g de farine d'étoile
- 120 g de beurre de comète
- 80 g de pépites de cratère

| Étape | Durée |
| --- | --- |
| Mélange | 10 min |
| Cuisson | 12 min |

\`\`\`python
cookies = 12
astronautes = 3
print(cookies // astronautes)
\`\`\``,
    slides: {
      hero: ['Vos chats, en vrais fichiers', 'Exportez vos conversations ChatGPT et Claude en Markdown, HTML, JSON, TXT ou PDF.'],
      place: ['Le bouton est là où vous discutez', 'Exportez toute la conversation depuis l’en-tête, ou une seule réponse juste en dessous.'],
      formats: ['Une conversation, cinq formats', 'Tableaux, blocs de code et sources restent intacts.'],
      claude: ['Sur Claude aussi', 'Besoin d’une seule réponse ? Téléchargez-la ou copiez-la, avec ou sans votre question.'],
      privacy: ['Vos chats restent à vous', 'Le fichier est créé dans votre navigateur et arrive sur votre ordinateur. Ni serveur, ni compte, ni suivi.'],
    },
    tile: 'Vos chats ChatGPT et Claude en fichiers',
  },
};
