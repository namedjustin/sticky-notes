import { WorkspaceData } from "./workspace-data";
import { StickyNoteData } from "./sticky-note-data";

export interface Workspace {
    data: WorkspaceData,
    notes: StickyNoteData[];
}
