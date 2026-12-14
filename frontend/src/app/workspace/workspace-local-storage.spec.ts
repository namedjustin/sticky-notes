import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceLocalStorage } from './workspace-local-storage';

describe('WorkspaceLocalStorage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stores one workspace record and its notes locally', async () => {
    const persistence = TestBed.inject(WorkspaceLocalStorage);

    const workspaceId = await persistence.createWorkspace('Local workspace');
    const noteId = await persistence.createNote(workspaceId, {
      content: 'Local note',
      x: 10,
      y: 20,
      width: 200,
      height: 150,
    });

    expect(await persistence.listWorkspaces()).toEqual([
      { id: workspaceId, name: 'Local workspace' },
    ]);
    expect(await persistence.getWorkspaceNotes(workspaceId)).toEqual([
      {
        id: noteId,
        content: 'Local note',
        x: 10,
        y: 20,
        width: 200,
        height: 150,
      },
    ]);

    await persistence.updateNote(noteId, {
      content: 'Updated note',
      x: 10,
      y: 20,
      width: 200,
      height: 150,
    });
    expect((await persistence.getWorkspaceNotes(workspaceId))[0]?.content).toBe(
      'Updated note',
    );
  });

  it('deleting a workspace removes its notes and index entry', async () => {
    const persistence = TestBed.inject(WorkspaceLocalStorage);
    const workspaceId = await persistence.createWorkspace('Local workspace');

    await persistence.deleteWorkspace(workspaceId);

    expect(await persistence.listWorkspaces()).toEqual([]);
    expect(await persistence.getWorkspaceNotes(workspaceId)).toEqual([]);
  });
});
