import { StickyNoteData } from './sticky-note-data';

export interface WorkspaceLocalIdentifiers {
  readonly id: string;
  readonly name: string | null;
}

export interface WorkspaceData {
  readonly localIdentifiers: WorkspaceLocalIdentifiers;
  readonly workspaceId: string | null;
  readonly backgroundColor: string;
  readonly notesLoaded: boolean;
  notes: StickyNoteData[];
}

export function createWorkspaceData(name: string): WorkspaceData {
  return {
    localIdentifiers: {
      id: crypto.randomUUID(),
      name,
    },
    workspaceId: null,
    backgroundColor: '#d1d1d1', // Can I supply this from php somehow?
    notesLoaded: true,
    notes: [],
  };
}

export function updateWorkspaceData(
  workspace: WorkspaceData,
  updates: Partial<Omit<WorkspaceData, 'workspaceId' | 'notes' | 'notesLoaded'>>,
): WorkspaceData {
  return {
    ...workspace,
    ...updates,
  };
}

export function assignWorkspaceId(
  workspace: WorkspaceData,
  workspaceId: string,
): WorkspaceData {
  if (workspace.workspaceId !== null) {
    throw new Error('Workspace ID has already been assigned.');
  }

  return {
    ...workspace,
    workspaceId,
  };
}
