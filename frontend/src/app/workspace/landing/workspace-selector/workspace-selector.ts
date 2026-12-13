import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { WorkspaceService } from '../../workspace-service';
import type { WorkspaceLocalIdentifiers } from '../../workspace-data';
import { Router } from '@angular/router';

@Component({
  imports: [FormsModule],
  selector: 'app-workspace-selector',
  styleUrl: './workspace-selector.css',
  templateUrl: './workspace-selector.html',
})
export class WorkspaceSelector implements OnInit {
  private readonly workspaceService = inject(WorkspaceService);
  private readonly router = inject(Router);
  protected readonly selectedWorkspace = signal<WorkspaceLocalIdentifiers | null>(null);
  protected readonly showNewWorkspaceForm = signal(false);
  protected workspaceName = '';

  ngOnInit(): void {
    void this.workspaceService.loadWorkspaces();
  }

  protected async onWorkspaceSelected($localId: string): Promise<void> {
    if (await this.workspaceService.openWorkspace($localId)) {
      await this.router.navigateByUrl('/workspace');
    }
  }

  protected onWorkspaceDeleted($localId: string): void {
    this.workspaceService.deleteWorkspace($localId);
  }

  protected onNewWorkspace(): void {
    this.showNewWorkspaceForm.set(true);
  }

  protected onCancelNewWorkspace(): void {
    this.workspaceName = '';
    this.showNewWorkspaceForm.set(false);
  }

  protected onCreateWorkspace(): void {
    const name = this.workspaceName.trim();
    if (name.length === 0) {
      return;
    }
    this.workspaceService.createWorkspace(name);
    this.onCancelNewWorkspace();
    this.router.navigateByUrl('/workspace');
  }
}
