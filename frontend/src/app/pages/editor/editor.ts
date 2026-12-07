import { Component, viewChild, inject } from '@angular/core';
import { Toolbar } from '../../components/toolbar/toolbar';
import { Viewport } from '../../components/viewport/viewport';
import { WorkspaceService } from '../../services/workspace-service';
import { NOTE_BOUNDS } from '../../models/sticky-note-data';

@Component({
  imports: [Toolbar, Viewport],
  selector: 'app-editor',
  styleUrl: './editor.css',
  templateUrl: './editor.html',
})
export class Editor {
  private readonly workspaceService = inject(WorkspaceService);

  private readonly viewport = viewChild.required(Viewport);

  protected onAddNote(): void {
    const viewportCenter = this.viewport().getViewportCenterPosition();
    const notePosition = {
      x: viewportCenter.x - NOTE_BOUNDS.DEFAULT_WIDTH / 2,
      y: viewportCenter.y - NOTE_BOUNDS.DEFAULT_HEIGHT / 2,
    }
    this.workspaceService.addNote(notePosition);
  }
}
