import { Injectable, inject } from '@angular/core';
import { AuthService } from '../auth/auth-service';

export interface ApiWorkspace {
  id: string;
  name: string;
}

export interface ApiStickyNote {
  id: string;
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ApiStickyNoteData = Omit<ApiStickyNote, 'id'>;

export class WorkspaceApiError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}

@Injectable({ providedIn: 'root' })
export class WorkspaceApi {
  private readonly authService = inject(AuthService);

  async listWorkspaces(): Promise<ApiWorkspace[]> {
    const body = await this.request('/api/workspaces', { method: 'GET' });
    const workspaces = body['workspaces'];

    if (!Array.isArray(workspaces)) {
      throw new WorkspaceApiError('The workspace service returned invalid workspaces.');
    }

    return workspaces.map((workspace): ApiWorkspace => {
      if (
        !isRecord(workspace) ||
        typeof workspace['id'] !== 'string' ||
        typeof workspace['name'] !== 'string'
      ) {
        throw new WorkspaceApiError('The workspace service returned invalid workspace data.');
      }

      return { id: workspace['id'], name: workspace['name'] };
    });
  }

  async getWorkspaceNotes(workspaceId: string): Promise<ApiStickyNote[]> {
    const body = await this.request(`/api/workspaces/${encodeURIComponent(workspaceId)}`, {
      method: 'GET',
    });
    const notes = body['notes'];

    if (!Array.isArray(notes)) {
      throw new WorkspaceApiError('The workspace service returned invalid notes.');
    }

    return notes.map((note): ApiStickyNote => {
      if (
        !isRecord(note) ||
        typeof note['id'] !== 'string' ||
        typeof note['content'] !== 'string' ||
        !isInteger(note['x']) ||
        !isInteger(note['y']) ||
        !isInteger(note['width']) ||
        !isInteger(note['height'])
      ) {
        throw new WorkspaceApiError('The workspace service returned invalid note data.');
      }

      return {
        id: note['id'],
        content: note['content'],
        x: note['x'],
        y: note['y'],
        width: note['width'],
        height: note['height'],
      };
    });
  }

  async createWorkspace(name: string): Promise<string> {
    const body = await this.request('/api/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });

    if (typeof body['id'] !== 'string') {
      throw new WorkspaceApiError('The workspace service returned an invalid workspace ID.');
    }

    return body['id'];
  }

  async deleteWorkspace(workspaceId: string): Promise<void> {
    await this.request(`/api/workspaces/${encodeURIComponent(workspaceId)}`, {
      method: 'DELETE',
    });
  }

  async createNote(workspaceId: string, note: ApiStickyNoteData): Promise<string> {
    const body = await this.request(`/api/workspaces/${encodeURIComponent(workspaceId)}/notes`, {
      method: 'POST',
      body: JSON.stringify(note),
    });

    if (typeof body['id'] !== 'string') {
      throw new WorkspaceApiError('The workspace service returned an invalid note ID.');
    }

    return body['id'];
  }

  async updateNote(noteId: string, note: ApiStickyNoteData): Promise<void> {
    await this.request(`/api/notes/${encodeURIComponent(noteId)}`, {
      method: 'PATCH',
      body: JSON.stringify(note),
    });
  }

  async deleteNote(noteId: string): Promise<void> {
    await this.request(`/api/notes/${encodeURIComponent(noteId)}`, {
      method: 'DELETE',
    });
  }

  private async request(url: string, options: RequestInit): Promise<Record<string, unknown>> {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');

    if (options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }

    if (options.method !== 'GET') {
      headers.set('X-CSRF-Token', await this.authService.getCsrfToken());
    }

    let response: Response;
    try {
      response = await fetch(url, {
        ...options,
        credentials: 'include',
        headers,
      });
    } catch (error) {
      if (error instanceof TypeError) {
        throw new WorkspaceApiError('Unable to connect to the workspace service.');
      }

      throw error;
    }

    if (response.status === 204) {
      return {};
    }

    const responseText = await response.text();
    let body: unknown;

    try {
      body = JSON.parse(responseText);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new WorkspaceApiError(
          response.ok
            ? 'The workspace service returned an invalid response.'
            : `Workspace request failed (${response.status}).`,
        );
      }

      throw error;
    }

    if (!isRecord(body)) {
      throw new WorkspaceApiError('The workspace service returned an invalid response.');
    }

    if (!response.ok) {
      const message =
        typeof body['error'] === 'string'
          ? body['error']
          : `Workspace request failed (${response.status}).`;
      throw new WorkspaceApiError(message);
    }

    return body;
  }
}
