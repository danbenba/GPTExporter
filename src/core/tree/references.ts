import type { NormalizedCitation } from '@/core/model/normalized';

interface ReferenceSource {
  url?: string;
  title?: string;
  supporting_websites?: ReferenceSource[];
}

/** Entry of `metadata.content_references`: a marker in the text and what it stands for. */
export interface ContentReference extends ReferenceSource {
  type?: string;
  matched_text?: string;
  alt?: string | null;
  items?: ReferenceSource[];
  sources?: ReferenceSource[];
}

const OPEN = '\ue200';
const CLOSE = '\ue201';
const SEPARATOR = '\ue202';
const MARKER = new RegExp(`${OPEN}([^${OPEN}${CLOSE}]*)${CLOSE}`, 'g');
const STRAY = /[\ue200-\ue206]/g;

function isWebUrl(url: string | undefined): url is string {
  return /^https?:\/\//i.test(url ?? '');
}

function sourcesOf(reference: ContentReference): ReferenceSource[] {
  const direct = [...(reference.items ?? []), ...(reference.sources ?? [])];
  const nested = direct.flatMap((source) => [source, ...(source.supporting_websites ?? [])]);
  return [reference, ...nested].filter((source) => isWebUrl(source.url));
}

function replacementFor(reference: ContentReference): string {
  if (reference.alt) return reference.alt;
  const links = (reference.items ?? [])
    .filter((item) => item.url)
    .map((item) => (isWebUrl(item.url) ? `[${item.title ?? item.url}](${item.url})` : (item.title ?? '')))
    .filter(Boolean);
  return links.length > 0 ? `(${links.join(', ')})` : '';
}

/** Readable form of a marker no reference explains: an entity keeps its name, a citation goes away. */
function fallbackFor(body: string): string {
  const [kind, payload] = body.split(SEPARATOR);
  if (kind !== 'entity' || !payload) return '';
  try {
    const parsed: unknown = JSON.parse(payload);
    return Array.isArray(parsed) && typeof parsed[1] === 'string' ? parsed[1] : '';
  } catch {
    return '';
  }
}

/** Replaces ChatGPT's private-use citation markers with links readers can follow. */
export function resolveReferences(text: string, references: ContentReference[] = []): string {
  if (!text.includes(OPEN)) return text.replace(STRAY, '');
  let out = text;
  for (const reference of references) {
    const marker = reference.matched_text;
    if (!marker?.includes(OPEN)) continue;
    out = out.split(marker).join(replacementFor(reference));
  }
  return out.replace(MARKER, (_, body: string) => fallbackFor(body)).replace(STRAY, '');
}

export function citationsFrom(references: ContentReference[] = []): NormalizedCitation[] {
  return references.flatMap(sourcesOf).map(({ url, title }) => ({ url, title }));
}

export function uniqueCitations(citations: NormalizedCitation[]): NormalizedCitation[] {
  const seen = new Set<string>();
  return citations.filter(({ url }) => {
    if (!url || seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}
