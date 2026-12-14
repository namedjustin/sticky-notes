import { Injectable } from '@angular/core';

export interface AuthSession {
  authenticated: boolean;
  csrfToken: string;
}

export class AuthApiError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private csrfToken: string | null = null;

  async getSession(): Promise<AuthSession> {
    const response = await this.request('/api/auth/session', { method: 'GET' });

    if (
      typeof response['authenticated'] !== 'boolean'
      || typeof response['csrfToken'] !== 'string'
    ) {
      throw new AuthApiError('The authentication service returned an invalid session.');
    }

    this.csrfToken = response['csrfToken'];

    return {
      authenticated: response['authenticated'],
      csrfToken: response['csrfToken'],
    };
  }

  async getCsrfToken(): Promise<string> {
    return this.csrfToken ?? (await this.getSession()).csrfToken;
  }

  async login(username: string, password: string, turnstileToken: string): Promise<void> {
    const csrfToken = this.csrfToken ?? (await this.getSession()).csrfToken;
    const response = await this.request('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ username, password, turnstileToken }),
    });

    if (response['success'] !== true || typeof response['csrfToken'] !== 'string') {
      throw new AuthApiError('The authentication service returned an invalid login response.');
    }

    this.csrfToken = response['csrfToken'];
  }

  async logout(): Promise<void> {
    await this.request('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': await this.getCsrfToken(),
      },
    });
    this.csrfToken = null;
  }

  private async request(
    url: string,
    options: RequestInit,
  ): Promise<Record<string, unknown>> {
    let response: Response;

    try {
      const headers = new Headers(options.headers);
      headers.set('Accept', 'application/json');
      response = await fetch(url, {
        ...options,
        credentials: 'include',
        headers,
      });
    } catch (error) {
      if (error instanceof TypeError) {
        throw new AuthApiError('Unable to connect to the authentication service.');
      }

      throw error;
    }

    const responseText = await response.text();
    let body: unknown;

    try {
      body = JSON.parse(responseText);
    } catch (error) {
      if (error instanceof SyntaxError) {
        const message = response.ok
          ? 'The authentication service returned an invalid response.'
          : `Authentication request failed (${response.status}).`;
        throw new AuthApiError(message);
      }

      throw error;
    }

    if (!isRecord(body)) {
      throw new AuthApiError('The authentication service returned an invalid response.');
    }

    if (!response.ok) {
      const message = typeof body['error'] === 'string'
        ? body['error']
        : `Authentication request failed (${response.status}).`;
      throw new AuthApiError(message);
    }

    return body;
  }
}
