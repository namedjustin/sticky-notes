import { Service, signal } from '@angular/core';
import { StickyNoteData, createStickyNote } from '../models/sticky-note-data';

@Service()
export class WorkspaceService {
  // Later...
  // Need activeWorkspaceId
  // Need array of workspaces
  // Need to decide if the array is stored here or elsewhere
  // ^-> because that influences the design here.
  // if here, then code will need to do workspaces.notes.<etc>
  // if elsewhere, then code will just do notes.<etc>
  private readonly notesState = signal<StickyNoteData[]>([]);

  readonly notes = this.notesState.asReadonly();

  addNote(
    position: { x: number; y: number; },
    overrides?: Partial<Omit<StickyNoteData, 'id' | 'position'>>
  ): void {
    const newNote = createStickyNote(position, overrides);
    this.notesState.update(notes => [...notes, newNote]);
  }

  updateNote(updatedNote: StickyNoteData): void {
    this.notesState.update(notes =>
      notes.map(note =>
        note.id === updatedNote.id ? updatedNote : note
      )
    );
  }

  bringToFront(noteId: string): void {
    this.notesState.update(notes => {
      const index = notes.findIndex(note => note.id === noteId);

      if (index === -1) {
        return notes;
      }

      const updatedNotes = [...notes];
      const [note] = updatedNotes.splice(index, 1);

      updatedNotes.push(note);

      return updatedNotes;
    });
  }
}
