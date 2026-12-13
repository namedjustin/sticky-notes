import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthApiError, AuthService } from './auth-service';

export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  try {
    const session = await authService.getSession();

    return session.authenticated
      ? true
      : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  } catch (error) {
    if (error instanceof AuthApiError) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }

    throw error;
  }
};
