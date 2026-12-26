import { FILE_DOWNLOAD_TIMEOUT_MS, LOOKUP_TIMEOUT_MS } from '@/shared/constants';
import { logger } from '@/shared/logger';
import { apiGet } from './client';
import { endpoints } from './endpoints';

interface FileDownloadResponse {
  status?: string;
  download_url?: string;
}

export function extractFileId(assetPointer: string): string | null {
  // Pointers look like file-service://file-abc or sediment://file_abc: skip the scheme.
  const path = assetPointer.replace(/^[a-z-]+:\/\//i, '');
  return path.match(/^file[-_][A-Za-z0-9]+/)?.[0] ?? null;
}

export async function resolveFileUrl(
  assetPointer: string,
  conversationId?: string,
): Promise<string | null> {
  const fileId = extractFileId(assetPointer);
  if (!fileId) return null;
  try {
    const data = await apiGet<FileDownloadResponse>(endpoints.fileDownload(fileId), LOOKUP_TIMEOUT_MS);
    if (data.download_url) return data.download_url;
  } catch (error) {
    logger.warn('primary file endpoint failed, trying the conversation one', error);
  }
  try {
    const data = await apiGet<FileDownloadResponse>(
      endpoints.fileDownloadInConversation(fileId, conversationId),
      LOOKUP_TIMEOUT_MS,
    );
    return data.download_url ?? null;
  } catch (error) {
    logger.warn('unable to resolve file asset', fileId, error);
    return null;
  }
}

export async function fetchAsDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(FILE_DOWNLOAD_TIMEOUT_MS) });
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
