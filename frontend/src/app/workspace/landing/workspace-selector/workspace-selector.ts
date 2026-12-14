import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { WorkspaceService } from '../../workspace-service';
import type { WorkspaceLocalIdentifiers } from '../../workspace-data';
import { Router } from '@angular/router';
import { WorkspaceMode } from '../../workspace-mode';

@Component({
  imports: [FormsModule],
  selector: 'app-workspace-selector',
  styleUrl: './workspace-selector.css',
  templateUrl: './workspace-selector.html',
})
export class WorkspaceSelector implements OnInit {
  private readonly workspaceService = inject(WorkspaceService);
  private readonly router = inject(Router);
  private readonly workspaceMode = inject(WorkspaceMode);
  private readonly injector = inject(Injector);
  private readonly workspaceNameInput =
    viewChild<ElementRef<HTMLInputElement>>('workspaceNameInput');
  protected readonly selectedWorkspace = signal<WorkspaceLocalIdentifiers | null>(null);
  protected readonly showNewWorkspaceForm = signal(false);
  protected workspaceName = '';

  ngOnInit(): void {
    void this.workspaceService.loadWorkspaces();
  }

  protected async onWorkspaceSelected($localId: string): Promise<void> {
    if (await this.workspaceService.openWorkspace($localId)) {
      await this.router.navigateByUrl(this.workspaceRoute());
    }
  }

  protected onWorkspaceDeleted($localId: string): void {
    this.workspaceService.deleteWorkspace($localId);
  }

  protected onNewWorkspace(): void {
    this.showNewWorkspaceForm.set(true);
    afterNextRender(
      () => this.workspaceNameInput()?.nativeElement.focus(),
      { injector: this.injector },
    );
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
    void this.router.navigateByUrl(this.workspaceRoute());
  }

  private workspaceRoute(): string {
    return this.workspaceMode.current() === 'local'
      ? '/local/workspace'
      : '/workspace';
  }
}
