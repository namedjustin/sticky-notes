import { InjectionToken } from '@angular/core';

export interface PersistedWorkspace {
  id: string;
  name: string;
}

export interface PersistedStickyNote {
  id: string;
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PersistedStickyNoteData = Omit<PersistedStickyNote, 'id'>;

export interface WorkspacePersistence {
  listWorkspaces(): Promise<PersistedWorkspace[]>;
  getWorkspaceNotes(workspaceId: string): Promise<PersistedStickyNote[]>;
  createWorkspace(name: string): Promise<string>;
  deleteWorkspace(workspaceId: string): Promise<void>;
  createNote(workspaceId: string, note: PersistedStickyNoteData): Promise<string>;
  updateNote(noteId: string, note: PersistedStickyNoteData): Promise<void>;
  deleteNote(noteId: string): Promise<void>;
}

export const WORKSPACE_PERSISTENCE = new InjectionToken<WorkspacePersistence>(
  'WORKSPACE_PERSISTENCE',
);
