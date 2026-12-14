import { Component, viewChild, inject } from '@angular/core';
import { Viewport } from './viewport/viewport';
import { WorkspaceService } from '../workspace-service';
import { NOTE_BOUNDS } from '../sticky-note-data';
import { Router } from '@angular/router';
import { WorkspaceMode } from '../workspace-mode';

@Component({
  imports: [Viewport],
  selector: 'app-editor',
  styleUrl: './editor.css',
  templateUrl: './editor.html',
})
export class Editor {
  private readonly workspaceService = inject(WorkspaceService);
  private readonly router = inject(Router);
  private readonly workspaceMode = inject(WorkspaceMode);

  private readonly viewport = viewChild.required(Viewport);

  protected onAddNote(): void {
    const viewportCenter = this.viewport().getViewportCenterPosition();
    const notePosition = {
      x: viewportCenter.x - NOTE_BOUNDS.defaultWidth / 2,
      y: viewportCenter.y - NOTE_BOUNDS.defaultHeight / 2,
    };
    this.workspaceService.addNote(notePosition);
  }

  protected async onBack(): Promise<void> {
    await this.router.navigateByUrl(
      this.workspaceMode.current() === 'local' ? '/local' : '/',
    );
  }
}
