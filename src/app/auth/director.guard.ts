import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AuthService } from './auth.service';

export const SESSION_RESTORE_RETRY_NAVIGATION_INFO = 'session-restore-retry';

export const directorGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (
    router.getCurrentNavigation()?.extras.info
      === SESSION_RESTORE_RETRY_NAVIGATION_INFO
    && auth.isAuthenticated()
  ) {
    return true;
  }

  return auth.loadSession().pipe(
    map(() =>
      auth.isAuthenticated()
        ? true
        : router.createUrlTree(['/ingresar'])
    )
  );
};
