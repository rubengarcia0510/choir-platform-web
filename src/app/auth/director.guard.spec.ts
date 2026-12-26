import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable, Subject, firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from './auth.service';
import { directorGuard } from './director.guard';
import { AuthError, DirectorSession } from './domain/auth.models';

describe('directorGuard', () => {
  let router: Router;
  const loadSession = vi.fn();
  const isAuthenticated = vi.fn();

  beforeEach(() => {
    loadSession.mockReset();
    isAuthenticated.mockReset().mockReturnValue(false);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { loadSession, isAuthenticated } }
      ]
    });

    router = TestBed.inject(Router);
  });

  it('redirects to login when the session is absent', async () => {
    loadSession.mockReturnValue(of(null));

    const result = TestBed.runInInjectionContext(() =>
      directorGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
    const guardResult = await firstValueFrom(
      result as Observable<boolean | UrlTree>
    );

    expect(guardResult).toBeInstanceOf(UrlTree);
    if (!(guardResult instanceof UrlTree)) {
      throw new Error('Expected the guard to redirect to login.');
    }

    expect(router.serializeUrl(guardResult)).toBe('/ingresar');
  });

  it('does not allow access based on a director from an invalidated restoration', async () => {
    const staleResponse = new Subject<DirectorSession | null>();
    loadSession.mockReturnValue(staleResponse);

    const result = TestBed.runInInjectionContext(() =>
      directorGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
    const guardResult = firstValueFrom(
      result as Observable<boolean | UrlTree>
    );

    staleResponse.next({
      id: 42,
      displayName: 'Directora obsoleta',
      email: 'directora@example.com'
    });
    staleResponse.complete();

    const resolved = await guardResult;
    expect(isAuthenticated).toHaveBeenCalled();
    expect(resolved).toBeInstanceOf(UrlTree);
    if (!(resolved instanceof UrlTree)) {
      throw new Error('Expected the guard to redirect to login.');
    }

    expect(router.serializeUrl(resolved)).toBe('/ingresar');
  });

  it('propagates restoration failures instead of redirecting as unauthenticated', async () => {
    const failure = new AuthError('Service unavailable', 503);
    loadSession.mockReturnValue(throwError(() => failure));

    const result = TestBed.runInInjectionContext(() =>
      directorGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );

    await expect(
      firstValueFrom(result as Observable<boolean | UrlTree>)
    )
      .rejects.toBe(failure);
  });
});
