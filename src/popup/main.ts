import { detectLocale, setLocale, t } from '@/i18n';
import { APP_NAMES, RUNTIME_MESSAGES, SUPPORTED_ORIGINS } from '@/shared/constants';

const statusEl = document.getElementById('status') as HTMLParagraphElement;
const actionEl = document.getElementById('action') as HTMLButtonElement;
const alternateEl = document.getElementById('alternate') as HTMLButtonElement;

function offerApp(button: HTMLButtonElement, name: string, url: string): void {
  button.hidden = false;
  button.textContent = t('popupOpenApp', name);
  button.addEventListener('click', () => {
    void chrome.tabs.create({ url });
    window.close();
  });
}

function isSupportedUrl(url: string | undefined): boolean {
  return Boolean(url && SUPPORTED_ORIGINS.some((origin) => url.startsWith(origin)));
}

async function init(): Promise<void> {
  setLocale(detectLocale(navigator.language));

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id || !isSupportedUrl(tab.url)) {
    statusEl.textContent = t('popupUnsupported');
    offerApp(actionEl, APP_NAMES.chatgpt, 'https://chatgpt.com/');
    offerApp(alternateEl, APP_NAMES.claude, 'https://claude.ai/');
    return;
  }

  const tabId = tab.id;
  let conversationId: string | null = null;
  try {
    const response = await chrome.tabs.sendMessage(tabId, {
      type: RUNTIME_MESSAGES.getPageStatus,
    });
    conversationId = response?.conversationId ?? null;
  } catch {
    conversationId = null;
  }

  if (!conversationId) {
    statusEl.textContent = t('popupOpenChat');
    return;
  }

  statusEl.textContent = t('popupReady');
  actionEl.hidden = false;
  actionEl.textContent = t('popupExport');
  actionEl.addEventListener('click', () => {
    void chrome.tabs.sendMessage(tabId, { type: RUNTIME_MESSAGES.openExportModal });
    window.close();
  });
}

void init();
