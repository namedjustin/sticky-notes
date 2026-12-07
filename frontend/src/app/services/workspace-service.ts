import { Service, signal } from '@angular/core';
import { StickyNoteData, createStickyNoteData } from '../models/sticky-note-data';
import { WorkspaceData } from '../models/workspace-data';
import { Workspace } from '../models/workspace';

@Service()
export class WorkspaceService {
  private readonly activeWorkspaceIdState = signal<string | null>(null);
  readonly activeWorkspaceId = this.activeWorkspaceIdState.asReadonly();

  private readonly workspaces = signal<Map<string, Workspace>>(new Map());

  selectWorkspace(id: string): void {
    if (!this.workspaces().has(id)) {
      throw new Error('Cannot find workspace.');
    }

    this.activeWorkspaceIdState.set(id);
  }

  createWorkspace(): void {

  }

  addNote(
    position: { x: number; y: number; },
    overrides?: Partial<Omit<StickyNoteData, 'id' | 'position'>>
  ): void {
    const note = createStickyNoteData(position, overrides);
    const workspace = this.getActiveWorkspace();
    const notes = [...workspace.notes, note];

    this.updateWorkspaceNotes(workspace, notes);
  }
  
  deleteNote(id: string): void {
    const workspace = this.getActiveWorkspace();
    const index = workspace.notes.findIndex(current => current.id === id);

    if (index === -1) {
      throw new Error('Note does not exist.');
    }

    const notes = workspace.notes.toSpliced(index, 1);

    this.updateWorkspaceNotes(workspace, notes);
  }

  updateBackgroundColor(color: string): void {
    const workspace = this.getActiveWorkspace();

    const data = {
      ...workspace.data,
      background_color: color
    };

    this.updateWorkspaceData(workspace, data);
  }

  updateNote(note: StickyNoteData): void {
    const workspace = this.getActiveWorkspace();
    const index = workspace.notes.findIndex(current => current.id === note.id);

    if (index === -1) {
      throw new Error('Note does not exist.');
    }

    const notes = [...workspace.notes];
    notes[index] = note;
    
    this.updateWorkspaceNotes(workspace, notes);
  }

  bringToFront(noteId: string): void {
    const workspace = this.getActiveWorkspace();
    const index = workspace.notes.findIndex(note => note.id === noteId);

    if (index === -1) {
      throw new Error('Note does not exist.');
    }

    const notes = [...workspace.notes];
    const [note] = notes.splice(index, 1);
    notes.push(note);

    this.updateWorkspaceNotes(workspace, notes);
  }

  private getActiveWorkspace(): Workspace {
    const id = this.activeWorkspaceId();
    
    if (id === null) {
      throw new Error('There is no active workspace.');
    }

    const workspace = this.workspaces().get(id);

    if (workspace === undefined) {
      throw new Error('The workspace for this id has not been loaded, or this id does not exist.');
    }

    return workspace;
  }

  private updateWorkspaceData(workspace: Workspace, data: WorkspaceData): void {
    this.updateWorkspace({...workspace, data });
  }

  private updateWorkspaceNotes(workspace: Workspace, notes: StickyNoteData[]): void {
    this.updateWorkspace({...workspace, notes });
  }

  private updateWorkspace(workspace: Workspace): void {
    this.workspaces.update(workspaces => {
      const updatedWorkspaces = new Map(workspaces);
      updatedWorkspaces.set(workspace.data.workspace_id, workspace);
      return updatedWorkspaces;
    });
  }
}
