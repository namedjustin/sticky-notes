import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { WorkspaceService } from '../workspace-service';

export const editorGuard: CanActivateFn = () => {
  const workspaceService = inject(WorkspaceService);
  const router = inject(Router);

  if (workspaceService.activeWorkspace() !== null) {
    return true;
  }

  return router.createUrlTree(['/']);
};
