import { Injectable } from '@angular/core';
import type {
  PersistedStickyNote,
  PersistedStickyNoteData,
  PersistedWorkspace,
  WorkspacePersistence,
} from './workspace-persistence';
import { JsonParser } from './json-parser';

const WORKSPACES_KEY = 'sticky-notes.workspaces';
const WORKSPACE_KEY_PREFIX = 'sticky-notes.workspace.';

interface StoredWorkspace {
  id: string;
  name: string;
  notes: PersistedStickyNote[];
}

function readJson(key: string): unknown {
  return JsonParser.parse(localStorage.getItem(key));
}

function readWorkspacesIndex(): PersistedWorkspace[] {
  const value = readJson(WORKSPACES_KEY);
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((workspace): PersistedWorkspace[] => {
    if (
      !JsonParser.isRecord(workspace) ||
      typeof workspace['id'] !== 'string' ||
      typeof workspace['name'] !== 'string'
    ) {
      return [];
    }

    return [{ id: workspace['id'], name: workspace['name'] }];
  });
}

function readStoredWorkspace(workspaceId: string): StoredWorkspace | null {
  const value = readJson(WORKSPACE_KEY_PREFIX + workspaceId);
  if (
    !JsonParser.isRecord(value) ||
    typeof value['id'] !== 'string' ||
    typeof value['name'] !== 'string' ||
    !Array.isArray(value['notes'])
  ) {
    return null;
  }

  const notes = value['notes'].flatMap((note): PersistedStickyNote[] => {
    if (
      !JsonParser.isRecord(note) ||
      typeof note['id'] !== 'string' ||
      typeof note['content'] !== 'string' ||
      typeof note['x'] !== 'number' ||
      typeof note['y'] !== 'number' ||
      typeof note['width'] !== 'number' ||
      typeof note['height'] !== 'number'
    ) {
      return [];
    }

    return [{
      id: note['id'],
      content: note['content'],
      x: note['x'],
      y: note['y'],
      width: note['width'],
      height: note['height'],
    }];
  });

  return { id: value['id'], name: value['name'], notes };
}

@Injectable({ providedIn: 'root' })
export class WorkspaceLocalStorage implements WorkspacePersistence {
  async listWorkspaces(): Promise<PersistedWorkspace[]> {
    return readWorkspacesIndex();
  }

  async getWorkspaceNotes(workspaceId: string): Promise<PersistedStickyNote[]> {
    return readStoredWorkspace(workspaceId)?.notes ?? [];
  }

  async createWorkspace(name: string): Promise<string> {
    const id = crypto.randomUUID();
    const index = readWorkspacesIndex();
    index.push({ id, name });

    localStorage.setItem(WORKSPACES_KEY, JSON.stringify(index));
    localStorage.setItem(
      WORKSPACE_KEY_PREFIX + id,
      JSON.stringify({ id, name, notes: [] } satisfies StoredWorkspace),
    );
    return id;
  }

  async deleteWorkspace(workspaceId: string): Promise<void> {
    const index = readWorkspacesIndex().filter((workspace) => workspace.id !== workspaceId);
    localStorage.setItem(WORKSPACES_KEY, JSON.stringify(index));
    localStorage.removeItem(WORKSPACE_KEY_PREFIX + workspaceId);
  }

  async createNote(
    workspaceId: string,
    note: PersistedStickyNoteData,
  ): Promise<string> {
    const workspace = readStoredWorkspace(workspaceId);
    if (workspace === null) {
      throw new Error('Cannot find the local workspace.');
    }

    const id = crypto.randomUUID();
    workspace.notes.push({ id, ...note });
    this.writeWorkspace(workspace);
    return id;
  }

  async updateNote(noteId: string, note: PersistedStickyNoteData): Promise<void> {
    for (const workspaceSummary of readWorkspacesIndex()) {
      const workspace = readStoredWorkspace(workspaceSummary.id);
      if (workspace === null) {
        continue;
      }

      const index = workspace.notes.findIndex((candidate) => candidate.id === noteId);
      if (index === -1) {
        continue;
      }

      workspace.notes[index] = { id: noteId, ...note };
      this.writeWorkspace(workspace);
      return;
    }

    throw new Error('Cannot find the local note.');
  }

  async deleteNote(noteId: string): Promise<void> {
    for (const workspaceSummary of readWorkspacesIndex()) {
      const workspace = readStoredWorkspace(workspaceSummary.id);
      if (workspace === null) {
        continue;
      }

      const notes = workspace.notes.filter((note) => note.id !== noteId);
      if (notes.length === workspace.notes.length) {
        continue;
      }

      workspace.notes = notes;
      this.writeWorkspace(workspace);
      return;
    }
  }

  private writeWorkspace(workspace: StoredWorkspace): void {
    localStorage.setItem(
      WORKSPACE_KEY_PREFIX + workspace.id,
      JSON.stringify(workspace),
    );
  }
}
