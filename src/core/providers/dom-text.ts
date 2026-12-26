const PREVIEW_LENGTH = 1200;

/** Visible text of a message, trimmed for the export dialog preview. */
export function previewText(element: Element | null | undefined): string | null {
  if (!element) return null;
  const text = ((element as HTMLElement).innerText ?? element.textContent ?? '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, PREVIEW_LENGTH);
  return text || null;
}
