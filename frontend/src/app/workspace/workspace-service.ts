import { Service, signal, computed, inject } from '@angular/core';
import { StickyNoteData, createStickyNoteData } from './sticky-note-data';
import { createWorkspaceData } from './workspace-data';
import type { WorkspaceData } from './workspace-data';
import { WORKSPACE_PERSISTENCE } from './workspace-persistence';

const AUTOSAVE_DELAY_MS = 500;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected save error occurred.';
}

@Service()
export class WorkspaceService {
  private readonly workspaceApi = inject(WORKSPACE_PERSISTENCE);
  private readonly activeWorkspaceLocalIdState = signal<string | null>(null);
  readonly activeWorkspaceLocalId = this.activeWorkspaceLocalIdState.asReadonly();

  private readonly workspacesState = signal<Map<string, WorkspaceData>>(new Map());
  readonly workspaces = computed(() => Array.from(this.workspacesState().values()));

  readonly activeWorkspace = computed(() => {
    const id = this.activeWorkspaceLocalId();
    return id === null ? null : (this.workspacesState().get(id) ?? null);
  });

  readonly workspaceLocalIdentifiers = computed(() => {
    return Array.from(this.workspacesState().values(), (workspace) => ({
      id: workspace.localIdentifiers.id,
      name: workspace.localIdentifiers.name,
    }));
  });

  readonly isLoading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly isSaving = signal(false);
  readonly saveError = signal<string | null>(null);

  private readonly saveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly noteVersions = new Map<string, number>();
  private readonly noteSaveTasks = new Map<string, Promise<void>>();
  private readonly workspaceCreateTasks = new Map<string, Promise<string>>();
  private pendingWrites = 0;

  async loadWorkspaces(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(null);

    try {
      const workspaces = await this.workspaceApi.listWorkspaces();
      const loadedWorkspaces = workspaces.map(
        (workspace) =>
          ({
            localIdentifiers: {
              id: crypto.randomUUID(),
              name: workspace.name,
            },
            workspaceId: workspace.id,
            backgroundColor: '#d1d1d1',
            notesLoaded: false,
            notes: [],
          }) satisfies WorkspaceData,
      );

      this.workspacesState.set(
        new Map(loadedWorkspaces.map((workspace) => [workspace.localIdentifiers.id, workspace])),
      );
    } catch (error) {
      this.loadError.set(getErrorMessage(error));
    } finally {
      this.isLoading.set(false);
    }
  }

  async openWorkspace(localId: string): Promise<boolean> {
    if (this.isLoading()) {
      return false;
    }

    let workspace = this.workspacesState().get(localId);
    if (workspace === undefined) {
      throw new Error('Cannot find workspace.');
    }

    this.loadError.set(null);

    if (!workspace.notesLoaded) {
      if (workspace.workspaceId === null) {
        throw new Error('Cannot load notes before the workspace has been saved.');
      }

      this.isLoading.set(true);
      try {
        const apiNotes = await this.workspaceApi.getWorkspaceNotes(workspace.workspaceId);
        workspace = this.workspacesState().get(localId);
        if (workspace === undefined) {
          return false;
        }

        this.setWorkspace({
          ...workspace,
          notesLoaded: true,
          notes: apiNotes.map((note): StickyNoteData => ({
            localId: crypto.randomUUID(),
            noteId: note.id,
            content: note.content,
            position: { x: note.x, y: note.y },
            dimensions: { width: note.width, height: note.height },
          })),
        });
      } catch (error) {
        this.loadError.set(getErrorMessage(error));
        return false;
      } finally {
        this.isLoading.set(false);
      }
    }

    this.activeWorkspaceLocalIdState.set(localId);
    return true;
  }

  setWorkspaceName(name: string): void {
    this.updateActiveWorkspace((workspace) => this.withName(workspace, name));
  }

  createWorkspace(name: string): void {
    const workspace = createWorkspaceData(name);
    this.setWorkspace(workspace);
    this.activeWorkspaceLocalIdState.set(workspace.localIdentifiers.id);

    const task = this.workspaceApi.createWorkspace(name).then((workspaceId) => {
      const current = this.workspacesState().get(workspace.localIdentifiers.id);
      if (current !== undefined) {
        this.setWorkspace({ ...current, workspaceId });
      }

      return workspaceId;
    });

    this.workspaceCreateTasks.set(workspace.localIdentifiers.id, task);
    this.trackWrite(task);
    const clearPendingTask = () => this.workspaceCreateTasks.delete(workspace.localIdentifiers.id);
    void task.then(clearPendingTask, clearPendingTask);
  }

  deleteWorkspace(localId: string): void {
    const workspace = this.workspacesState().get(localId);

    if (workspace !== undefined) {
      for (const note of workspace.notes) {
        const timer = this.saveTimers.get(note.localId);
        if (timer !== undefined) {
          clearTimeout(timer);
          this.saveTimers.delete(note.localId);
        }
        this.noteVersions.delete(note.localId);
      }
    }

    this.workspacesState.update((workspaces) => {
      const updatedWorkspaces = new Map(workspaces);
      updatedWorkspaces.delete(localId);
      return updatedWorkspaces;
    });
    this.activeWorkspaceLocalIdState.set(null);

    if (workspace === undefined) {
      return;
    }

    const noteTasks = workspace.notes
      .map((note) => this.noteSaveTasks.get(note.localId))
      .filter((task): task is Promise<void> => task !== undefined);
    const createTask = this.workspaceCreateTasks.get(localId);
    const deleteTask = Promise.allSettled(noteTasks).then(async () => {
      const workspaceId = workspace.workspaceId ?? (createTask ? await createTask : null);
      if (workspaceId !== null) {
        await this.workspaceApi.deleteWorkspace(workspaceId);
      }
    });

    if (workspace.workspaceId !== null || createTask !== undefined) {
      this.trackWrite(deleteTask);
    }
  }

  addNote(
    position: { x: number; y: number },
    overrides?: Partial<Omit<StickyNoteData, 'localId' | 'noteId' | 'position'>>,
  ): void {
    const note = createStickyNoteData(position, overrides);
    this.updateActiveWorkspace((workspace) => this.withAddedNote(workspace, note));
    this.noteVersions.set(note.localId, 1);
    this.scheduleNoteSave(note.localId);
  }

  deleteNote(localId: string): void {
    const workspace = this.requireActiveWorkspace();
    const note = workspace.notes.find((current) => current.localId === localId);
    if (note === undefined) {
      throw new Error('Note does not exist.');
    }

    const timer = this.saveTimers.get(localId);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.saveTimers.delete(localId);
    }

    this.noteVersions.delete(localId);
    this.updateActiveWorkspace((active) => this.withDeletedNote(active, localId));

    const noteId = note.noteId;
    if (noteId !== null) {
      const pendingSave = this.noteSaveTasks.get(localId) ?? Promise.resolve();
      const task = pendingSave.then(() => this.workspaceApi.deleteNote(noteId));
      this.trackWrite(task);
    }
  }

  updateBackgroundColor(color: string): void {
    this.updateActiveWorkspace((workspace) => this.withBackgroundColor(workspace, color));
  }

  updateNote(note: StickyNoteData): void {
    this.updateActiveWorkspace((workspace) => this.withUpdatedNote(workspace, note));
    this.noteVersions.set(note.localId, (this.noteVersions.get(note.localId) ?? 0) + 1);
    this.scheduleNoteSave(note.localId);
  }

  bringToFront(localId: string): void {
    this.updateActiveWorkspace((workspace) => this.withNoteInFront(workspace, localId));
  }

  private withAddedNote(workspace: WorkspaceData, note: StickyNoteData): WorkspaceData {
    return {
      ...workspace,
      notes: [...workspace.notes, note],
    };
  }

  private withDeletedNote(workspace: WorkspaceData, localId: string): WorkspaceData {
    const index = workspace.notes.findIndex((current) => current.localId === localId);
    if (index === -1) {
      throw new Error('Note does not exist.');
    }

    return {
      ...workspace,
      notes: workspace.notes.toSpliced(index, 1),
    };
  }

  private withBackgroundColor(workspace: WorkspaceData, color: string): WorkspaceData {
    return {
      ...workspace,
      backgroundColor: color,
    };
  }

  private withName(workspace: WorkspaceData, name: string): WorkspaceData {
    return {
      ...workspace,
      localIdentifiers: {
        ...workspace.localIdentifiers,
        name,
      },
    };
  }

  private withUpdatedNote(workspace: WorkspaceData, note: StickyNoteData): WorkspaceData {
    const index = workspace.notes.findIndex((current) => current.localId === note.localId);
    if (index === -1) {
      throw new Error('Note does not exist.');
    }

    const notes = [...workspace.notes];
    notes[index] = note;

    return {
      ...workspace,
      notes,
    };
  }

  private withNoteInFront(workspace: WorkspaceData, localId: string): WorkspaceData {
    const index = workspace.notes.findIndex((note) => note.localId === localId);
    if (index === -1) {
      throw new Error('Note does not exist.');
    }

    const notes = [...workspace.notes];
    const [note] = notes.splice(index, 1);
    notes.push(note);

    return {
      ...workspace,
      notes,
    };
  }

  private scheduleNoteSave(localId: string): void {
    const previousTimer = this.saveTimers.get(localId);
    if (previousTimer !== undefined) {
      clearTimeout(previousTimer);
    }

    const timer = setTimeout(() => {
      this.saveTimers.delete(localId);
      this.saveNote(localId);
    }, AUTOSAVE_DELAY_MS);
    this.saveTimers.set(localId, timer);
  }

  private saveNote(localId: string): void {
    if (this.noteSaveTasks.has(localId)) {
      return;
    }

    const task = this.persistNote(localId);
    this.noteSaveTasks.set(localId, task);
    this.trackWrite(task);

    const clearPendingTask = () => this.noteSaveTasks.delete(localId);
    void task.then(clearPendingTask, clearPendingTask);
  }

  private async persistNote(localId: string): Promise<void> {
    while (true) {
      let current = this.findNote(localId);
      if (current === null) {
        return;
      }

      let workspaceId = current.workspace.workspaceId;
      if (workspaceId === null) {
        const createTask = this.workspaceCreateTasks.get(current.workspace.localIdentifiers.id);
        if (createTask === undefined) {
          throw new Error('Cannot save a note before its workspace has been saved.');
        }

        workspaceId = await createTask;
      }

      current = this.findNote(localId);
      if (current === null) {
        return;
      }

      const note = current.note;
      const revision = this.noteVersions.get(localId) ?? 0;
      const data = this.toApiNote(note);
      let noteId = note.noteId;

      if (noteId === null) {
        noteId = await this.workspaceApi.createNote(workspaceId, data);
        const latest = this.findNote(localId);
        if (latest === null) {
          await this.workspaceApi.deleteNote(noteId);
          return;
        }

        this.replaceNote(noteId, latest.note);
      } else {
        await this.workspaceApi.updateNote(noteId, data);
      }

      if (this.findNote(localId) === null) {
        return;
      }

      if ((this.noteVersions.get(localId) ?? 0) === revision) {
        return;
      }
    }
  }

  private findNote(localId: string): { workspace: WorkspaceData; note: StickyNoteData } | null {
    for (const workspace of this.workspacesState().values()) {
      const note = workspace.notes.find((candidate) => candidate.localId === localId);
      if (note !== undefined) {
        return { workspace, note };
      }
    }

    return null;
  }

  private replaceNote(noteId: string, note: StickyNoteData): void {
    this.workspacesState.update((workspaces) => {
      const updatedWorkspaces = new Map(workspaces);
      for (const [workspaceId, workspace] of updatedWorkspaces) {
        const index = workspace.notes.findIndex((current) => current.localId === note.localId);
        if (index === -1) {
          continue;
        }

        const notes = [...workspace.notes];
        notes[index] = { ...note, noteId };
        updatedWorkspaces.set(workspaceId, { ...workspace, notes });
        break;
      }

      return updatedWorkspaces;
    });
  }

  private toApiNote(note: StickyNoteData): {
    content: string;
    x: number;
    y: number;
    width: number;
    height: number;
  } {
    return {
      content: note.content,
      x: Math.round(note.position.x),
      y: Math.round(note.position.y),
      width: Math.round(note.dimensions.width),
      height: Math.round(note.dimensions.height),
    };
  }

  private trackWrite(task: Promise<unknown>): void {
    this.saveError.set(null);
    this.pendingWrites += 1;
    this.isSaving.set(true);

    void task.then(
      () => this.finishWrite(),
      (error: unknown) => {
        this.saveError.set(getErrorMessage(error));
        this.finishWrite();
      },
    );
  }

  private finishWrite(): void {
    this.pendingWrites -= 1;
    this.isSaving.set(this.pendingWrites > 0);
  }

  private requireActiveWorkspace(): WorkspaceData {
    const id = this.activeWorkspaceLocalId();
    if (id === null) {
      throw new Error('There is no active workspace.');
    }

    const workspace = this.workspacesState().get(id);
    if (workspace === undefined) {
      throw new Error('Active workspace does not exist.');
    }

    return workspace;
  }

  private updateActiveWorkspace(updater: (active: WorkspaceData) => WorkspaceData): void {
    const activeWorkspace = this.requireActiveWorkspace();
    this.setWorkspace(updater(activeWorkspace));
  }

  private setWorkspace(workspace: WorkspaceData): void {
    this.workspacesState.update((workspaces) => {
      const updatedWorkspaces = new Map(workspaces);
      updatedWorkspaces.set(workspace.localIdentifiers.id, workspace);
      return updatedWorkspaces;
    });
  }
}
