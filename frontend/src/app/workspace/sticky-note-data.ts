import type { Dimensions, Position } from './geometry';

export const NOTE_BOUNDS = {
  minWidth: 100,
  minHeight: 100,
  maxWidth: 500,
  maxHeight: 500,
  defaultWidth: 200,
  defaultHeight: 200,
} as const;

export interface StickyNoteData {
  readonly localId: string;
  readonly noteId: string | null;
  readonly content: string;
  readonly position: Readonly<Position>;
  readonly dimensions: Readonly<Dimensions>;
}

export function createStickyNoteData(
  position: Position,
  overrides?: Partial<Omit<StickyNoteData, 'localId' | 'noteId' | 'position'>>,
): StickyNoteData {
  return {
    localId: crypto.randomUUID(),
    noteId: null,
    content: '',
    position,
    dimensions: { width: NOTE_BOUNDS.defaultWidth, height: NOTE_BOUNDS.defaultHeight },
    ...overrides,
  };
}

export function updateStickyNoteData(
  note: StickyNoteData,
  updates: Partial<Omit<StickyNoteData, 'localId' | 'noteId'>>,
): StickyNoteData {
  return {
    ...note,
    ...updates,
  };
}
