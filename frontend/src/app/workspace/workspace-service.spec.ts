import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceApi } from './workspace-api';
import { WorkspaceService } from './workspace-service';
import { WORKSPACE_PERSISTENCE } from './workspace-persistence';

describe('WorkspaceService', () => {
  let service: WorkspaceService;
  let workspaceApi: Pick<
    WorkspaceApi,
    | 'listWorkspaces'
    | 'getWorkspaceNotes'
    | 'createWorkspace'
    | 'deleteWorkspace'
    | 'createNote'
    | 'updateNote'
    | 'deleteNote'
  >;

  beforeEach(() => {
    vi.useFakeTimers();
    workspaceApi = {
      listWorkspaces: vi.fn<WorkspaceApi['listWorkspaces']>(),
      getWorkspaceNotes: vi.fn<WorkspaceApi['getWorkspaceNotes']>(),
      createWorkspace: vi.fn<WorkspaceApi['createWorkspace']>().mockResolvedValue('workspace-id'),
      deleteWorkspace: vi.fn<WorkspaceApi['deleteWorkspace']>().mockResolvedValue(),
      createNote: vi.fn<WorkspaceApi['createNote']>().mockResolvedValue('note-id'),
      updateNote: vi.fn<WorkspaceApi['updateNote']>().mockResolvedValue(),
      deleteNote: vi.fn<WorkspaceApi['deleteNote']>().mockResolvedValue(),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: WORKSPACE_PERSISTENCE, useValue: workspaceApi }],
    });
    service = TestBed.inject(WorkspaceService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('loads workspace names first and fetches notes only when a workspace is opened', async () => {
    vi.mocked(workspaceApi.listWorkspaces).mockResolvedValue([
      { id: 'workspace-id', name: 'Saved workspace' },
    ]);
    vi.mocked(workspaceApi.getWorkspaceNotes).mockResolvedValue([
      {
        id: 'note-id',
        content: 'Saved note',
        x: 20,
        y: 30,
        width: 200,
        height: 150,
      },
    ]);

    await service.loadWorkspaces();

    const [workspace] = service.workspaces();
    expect(workspace?.localIdentifiers.name).toBe('Saved workspace');
    expect(workspace?.workspaceId).toBe('workspace-id');
    expect(workspace?.notes).toEqual([]);
    expect(workspaceApi.getWorkspaceNotes).not.toHaveBeenCalled();

    if (workspace === undefined) {
      throw new Error('Expected the saved workspace to be loaded.');
    }
    expect(await service.openWorkspace(workspace.localIdentifiers.id)).toBe(true);

    expect(workspaceApi.getWorkspaceNotes).toHaveBeenCalledWith('workspace-id');
    const openedWorkspace = service.workspaces()[0];
    expect(openedWorkspace?.notes[0]).toMatchObject({
      noteId: 'note-id',
      content: 'Saved note',
      position: { x: 20, y: 30 },
      dimensions: { width: 200, height: 150 },
    });
  });

  it('debounces note changes and saves the latest note state', async () => {
    service.createWorkspace('Test workspace');
    const workspaceId = service.workspaceLocalIdentifiers()[0]?.id;
    if (workspaceId === undefined) {
      throw new Error('Expected the new workspace to exist.');
    }

    await service.openWorkspace(workspaceId);
    service.addNote({ x: 20, y: 30 });
    await vi.advanceTimersByTimeAsync(500);

    const note = service.activeWorkspace()?.notes[0];
    if (note === undefined) {
      throw new Error('Expected the new note to exist.');
    }

    service.updateNote({ ...note, content: 'First edit' });
    service.updateNote({ ...note, content: 'Latest edit' });
    await vi.advanceTimersByTimeAsync(500);

    expect(workspaceApi.createNote).toHaveBeenCalledTimes(1);
    expect(workspaceApi.updateNote).toHaveBeenCalledTimes(1);
    expect(workspaceApi.updateNote).toHaveBeenCalledWith('note-id', {
      content: 'Latest edit',
      x: 20,
      y: 30,
      width: 200,
      height: 200,
    });
  });
});
