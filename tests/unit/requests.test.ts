import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveFileUrl } from '@/core/api/files';
import { fetchClaudeConversation } from '@/core/providers/claude/api';

const ORG = '99999999-9999-4999-8999-999999999999';

/** Answers with headers, then never sends the body: only the request's own signal can end it. */
function stalledBody(signal: AbortSignal): Partial<Response> {
  const json = () => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  return { ok: true, status: 200, headers: new Headers(), json };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Same as AbortSignal.timeout, on the fake clock. */
function fakeTimeouts(): void {
  vi.useFakeTimers();
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(new DOMException('timed out', 'TimeoutError')), ms);
    return controller.signal;
  });
}

describe('stalled requests', () => {
  it('gives up on Claude within two minutes, even when only the body stalls', async () => {
    fakeTimeouts();
    document.cookie = `lastActiveOrg=${ORG}`;
    const fetchMock = vi.fn(async (_: string, init: RequestInit) => stalledBody(init.signal!));
    vi.stubGlobal('fetch', fetchMock);
    const result = fetchClaudeConversation('x').catch((error: Error) => error.name);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(await result).toBe('TimeoutError');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('falls back to the second ChatGPT image endpoint', async () => {
    fakeTimeouts();
    const answer = (body: unknown) => ({ ok: true, status: 200, headers: new Headers(), json: async () => body });
    let files = 0;
    vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
      if (path.includes('/api/auth/session')) return answer({ accessToken: 'test', expires: '2999-01-01' });
      files += 1;
      return files === 1 ? stalledBody(init.signal!) : answer({ download_url: 'https://files.example/1.png' });
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = resolveFileUrl('file-service://file-abc', 'x');
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await result).toBe('https://files.example/1.png');
  });
});
