import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth-service';

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('AuthService', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses the session CSRF token and Turnstile token to log in', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ authenticated: false, csrfToken: 'csrf-token' }))
      .mockResolvedValueOnce(jsonResponse({ success: true, csrfToken: 'rotated-token' }));

    const service = new AuthService();

    await service.getSession();
    await service.login('justin', 'password', 'turnstile-token');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const loginCall = fetchMock.mock.calls[1];
    if (loginCall === undefined) {
      throw new Error('Expected a login request.');
    }

    const [url, options] = loginCall;
    expect(url).toBe('/api/auth/login');
    expect(options?.credentials).toBe('include');
    expect(new Headers(options?.headers).get('X-CSRF-Token')).toBe('csrf-token');
    expect(JSON.parse(String(options?.body))).toEqual({
      username: 'justin',
      password: 'password',
      turnstileToken: 'turnstile-token',
    });
  });

  it('surfaces backend login errors', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ authenticated: false, csrfToken: 'csrf-token' }))
      .mockResolvedValueOnce(jsonResponse(
        { success: false, error: 'Incorrect username or password.' },
        401,
      ));

    const service = new AuthService();
    await service.getSession();

    await expect(service.login('justin', 'wrong', 'turnstile-token'))
      .rejects.toThrow('Incorrect username or password.');
  });
});
