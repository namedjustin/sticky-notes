import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Title } from './title/title';
import { WorkspaceSelector } from './workspace-selector/workspace-selector';
import { AuthService } from '../../auth/auth-service';
import { WorkspaceMode } from '../workspace-mode';

@Component({
  imports: [Title, WorkspaceSelector],
  selector: 'app-landing',
  styleUrl: './landing.css',
  templateUrl: './landing.html',
})
export class Landing {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly workspaceMode = inject(WorkspaceMode);

  protected readonly mode = this.workspaceMode.current;
  protected readonly exitError = signal<string | null>(null);

  protected async onExitMode(): Promise<void> {
    this.exitError.set(null);
    if (this.mode() === 'api') {
      try {
        await this.authService.logout();
      } catch (error) {
        this.exitError.set(
          error instanceof Error ? error.message : 'Unable to log out.',
        );
        return;
      }
    }

    this.workspaceMode.clear();
    await this.router.navigateByUrl('/login');
  }
}
