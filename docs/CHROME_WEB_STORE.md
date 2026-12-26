# Chrome Web Store

Everything needed to publish a version, ready to paste in the developer dashboard. Every statement below matches the shipped code.

## Package

`npm run build:store && npm run zip:store` writes `release/gpt-exporter-store.zip`. It only asks for ChatGPT and Claude; `npm run build` also covers Grok, Gemini and Perplexity.

Adding `claude.ai` makes Chrome ask existing users to accept the new site before the update turns on.

## Images

`npm run store:images` photographs the packaged extension on invented conversations and writes `store/images/{en,fr}/`. No real account is opened. Upload the five numbered images as screenshots, `promo-small.png` as the small tile and `promo-marquee.png` as the marquee.

## Description (English)

```
Save your ChatGPT and Claude conversations as real files: Markdown, HTML, JSON, TXT or PDF.

- Export the whole conversation from the button in the header
- Export or copy a single reply, with or without your question
- Tables, code blocks and cited sources come out intact
- Choose what goes in the file: sources, timestamps, reasoning, tool output, images
- Light and dark themes that follow the site you are on
- English and French

The file is built in your browser and saved on your computer. No server, no account, no tracking.

New in 1.1: works with the new ChatGPT interface, and now on Claude too.

Open source: https://github.com/danbenba/GPTExporter

GPT Exporter is an independent project. It is not affiliated with OpenAI or Anthropic.
```

## Description (French)

```
Enregistrez vos conversations ChatGPT et Claude dans de vrais fichiers : Markdown, HTML, JSON, TXT ou PDF.

- Exportez toute la conversation depuis le bouton dans l'en-tête
- Exportez ou copiez une seule réponse, avec ou sans votre question
- Les tableaux, les blocs de code et les sources citées restent intacts
- Choisissez le contenu du fichier : sources, horodatage, raisonnement, sorties d'outils, images
- Thèmes clair et sombre, selon le site où vous êtes
- Français et anglais

Le fichier est créé dans votre navigateur et enregistré sur votre ordinateur. Ni serveur, ni compte, ni suivi.

Nouveau dans la 1.1 : compatible avec la nouvelle interface de ChatGPT, et maintenant avec Claude.

Code source : https://github.com/danbenba/GPTExporter

GPT Exporter est un projet indépendant, sans lien avec OpenAI ni Anthropic.
```

---

## Single purpose description

```
GPT Exporter has one purpose: to let a user save their own AI chat conversation as a file. On chatgpt.com and claude.ai the extension adds an "Export chat" button to the conversation header and an "Export message" button under each reply. Clicking either opens a dialog where the user picks a format (Markdown, HTML, JSON, TXT or PDF) and content options, and the extension then writes that conversation to a file on the user's computer. The extension does nothing else and is inactive on every other website.
```

---

## Justification — `storage` permission

```
The storage permission is used only to remember the user's export preferences between sessions, so they do not have to reconfigure the export dialog every time. A single object is written to chrome.storage.local containing the selected output format, the state of the content toggles (include sources, timestamps, reasoning, tool output, metadata header, embedded images) and the message-count setting. No conversation content, no personal data and no identifiers are stored. Nothing is synced or transmitted; the data stays on the user's device and is removed when the extension is uninstalled.
```

---

## Justification — host permissions (`https://chatgpt.com/*`, `https://chat.openai.com/*`, `https://claude.ai/*`)

```
Host access to ChatGPT and Claude is required because the extension's only function is to export conversations from these two sites, so it must run on their pages. It is needed for two things. First, to show the interface: the export button in the conversation header, the one under each reply, and the export dialog. Second, to read the conversation the user asked to export, with same-origin requests to the site's own endpoints and the session the user is already signed in to. On ChatGPT: /api/auth/session, /backend-api/conversation/{id}, and /backend-api/files/{id}/download when images are included. On Claude: /api/organizations, /api/organizations/{org}/chat_conversations/{id}, and /v1/code/sessions/{id} for Claude Code sessions. The requests go only to the site the conversation is on, and the response is used only to build the file saved on the user's device. Reading it this way is what makes the export complete, since the pages only render the messages scrolled into view. The extension is inactive on all other websites.
```

---

## Remote code

Select: **No, I am not using remote code.**

All JavaScript and CSS is bundled inside the extension package. There are no external `<script>` tags, no remotely hosted modules, no `eval()` and no `new Function()`.

---

## Data usage — what the extension collects

Leave **all checkboxes unchecked**.

Chrome Web Store defines collection as transmitting data off the user's device to a server the developer or a third party controls. GPT Exporter transmits nothing: it reads the conversation from ChatGPT or Claude inside the user's own browser session and writes the result straight to the user's disk. There is no developer backend, no analytics and no third-party service.

Then tick the three required certifications:
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

---

## Privacy policy URL

Publish `PRIVACY.md` and use its public URL, for example:

```
https://github.com/danbenba/GPTExporter/blob/main/PRIVACY.md
```

A page on `danbenba.dev` serving the same text works equally well.

---

## Note on `chat.openai.com`

`chat.openai.com` now permanently redirects to `chatgpt.com`, so this host pattern is most likely redundant. Reviewers reject submissions that request permissions which are not necessary. Dropping it from `host_permissions` and from the content-script matches in `src/manifest.config.ts` narrows the review surface; keep it only if support for the legacy domain is genuinely wanted.
