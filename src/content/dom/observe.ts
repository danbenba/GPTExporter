import type { Provider } from '@/core/providers/types';

export function observeDom(callback: () => void): MutationObserver {
  const observer = new MutationObserver(() => callback());
  observer.observe(document.body, { childList: true, subtree: true });
  return observer;
}

/** Calls back when the site switches between light and dark. */
export function observeTheme(provider: Provider, callback: () => void): MutationObserver {
  let dark = provider.isDarkTheme();
  const observer = new MutationObserver(() => {
    const next = provider.isDarkTheme();
    if (next === dark) return;
    dark = next;
    callback();
  });
  observer.observe(document.documentElement, { attributes: true });
  return observer;
}
