import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, AuthApiError } from '../auth/auth-service';
import { WorkspaceMode } from './workspace-mode';

export const localModeGuard: CanActivateFn = () => {
  const mode = inject(WorkspaceMode);
  const router = inject(Router);

  return mode.current() === 'local'
    ? true
    : router.createUrlTree(['/login']);
};

export const workspaceLandingGuard: CanActivateFn = async () => {
  const mode = inject(WorkspaceMode);
  const authService = inject(AuthService);
  const router = inject(Router);
  const currentMode = mode.current();

  if (currentMode === 'local') {
    return router.createUrlTree(['/local']);
  }

  if (currentMode === 'api') {
    try {
      const session = await authService.getSession();
      if (session.authenticated) {
        return true;
      }

      mode.clear();
    } catch (error) {
      if (!(error instanceof AuthApiError)) {
        throw error;
      }
      mode.clear();
    }
  }

  return router.createUrlTree(['/login']);
};
