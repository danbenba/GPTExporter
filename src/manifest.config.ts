import { defineManifest } from '@crxjs/vite-plugin';
import pkg from '../package.json';

const CHATGPT = ['https://chatgpt.com/*', 'https://chat.openai.com/*'];
const CLAUDE = ['https://claude.ai/*'];
const OTHERS = [
  'https://grok.com/*',
  'https://gemini.google.com/*',
  'https://www.perplexity.ai/*',
  'https://perplexity.ai/*',
];

/** The store package only asks for the sites its listing announces. */
export function createManifest(target: 'full' | 'store') {
  const pages = target === 'store' ? [...CHATGPT, ...CLAUDE] : [...CHATGPT, ...CLAUDE, ...OTHERS];

  return defineManifest({
    manifest_version: 3,
    name: '__MSG_extName__',
    short_name: 'GPT Exporter',
    description: '__MSG_extDescription__',
    version: pkg.version,
    default_locale: 'en',
    minimum_chrome_version: '111',
    icons: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
    action: {
      default_title: '__MSG_extName__',
      default_popup: 'src/popup/index.html',
      default_icon: {
        16: 'icons/icon-16.png',
        32: 'icons/icon-32.png',
        48: 'icons/icon-48.png',
      },
    },
    background: {
      service_worker: 'src/background/index.ts',
      type: 'module',
    },
    content_scripts: [{ matches: pages, js: ['src/content/index.ts'], run_at: 'document_idle' }],
    permissions: ['storage'],
    host_permissions: target === 'store' ? pages : [...pages, 'https://assets.grok.com/*'],
  });
}
