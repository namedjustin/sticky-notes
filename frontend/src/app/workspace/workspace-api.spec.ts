import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceApi } from './workspace-api';

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('WorkspaceApi', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads saved note content and geometry', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      notes: [{
        id: 'note-id',
        content: 'Saved note',
        x: 20,
        y: 30,
        width: 200,
        height: 150,
      }],
    }));

    const notes = await TestBed.inject(WorkspaceApi).getWorkspaceNotes('workspace-id');

    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/workspaces/workspace-id');
    expect(notes).toEqual([{
      id: 'note-id',
      content: 'Saved note',
      x: 20,
      y: 30,
      width: 200,
      height: 150,
    }]);
  });

  it('includes the session CSRF token when creating a workspace', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ authenticated: true, csrfToken: 'csrf-token' }))
      .mockResolvedValueOnce(jsonResponse({ id: 'workspace-id' }, 201));

    await TestBed.inject(WorkspaceApi).createWorkspace('Test workspace');

    const [url, options] = fetchMock.mock.calls[1] ?? [];
    expect(url).toBe('/api/workspaces');
    expect(options?.credentials).toBe('include');
    expect(new Headers(options?.headers).get('X-CSRF-Token')).toBe('csrf-token');
    expect(JSON.parse(String(options?.body))).toEqual({ name: 'Test workspace' });
  });
});
