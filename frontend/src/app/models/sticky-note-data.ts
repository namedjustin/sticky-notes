import { Position, Dimensions } from "../types/geometry";

export const NOTE_BOUNDS = {
    MIN_WIDTH: 100,
    MIN_HEIGHT: 100,
    MAX_WIDTH: 500,
    MAX_HEIGHT: 500,
    DEFAULT_WIDTH: 200,
    DEFAULT_HEIGHT: 200,
} as const;

export interface StickyNoteData {
    readonly id: string;
    readonly content: string;
    readonly position: Readonly<Position>;
    readonly dimensions: Readonly<Dimensions>;
}

export function createStickyNoteData(
    position: Position,
    overrides?: Partial<Omit<StickyNoteData, 'id' | 'position'>>
): StickyNoteData {
    return {
        id: crypto.randomUUID(),
        content: '',
        position,
        dimensions: { width: NOTE_BOUNDS.DEFAULT_WIDTH, height: NOTE_BOUNDS.DEFAULT_HEIGHT },
        ...overrides,
    };
}

export function updateStickyNoteData(
    note: StickyNoteData,
    updates: Partial<Omit<StickyNoteData, 'id'>>
): StickyNoteData { 
    return {
        ...note,
        ...updates,
    };
}
