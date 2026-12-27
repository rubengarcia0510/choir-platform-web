import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal, WritableSignal } from '@angular/core';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { filter, firstValueFrom, of, Subject, take, throwError } from 'rxjs';
import { vi } from 'vitest';

import { App } from './app';
import { routes } from './app.routes';
import { AuthPort } from './auth/application/ports/auth.port';
import { AuthSessionPort } from './auth/application/ports/auth-session.port';
import { directorGuard } from './auth/director.guard';
import { AuthService } from './auth/auth.service';
import { AuthError, DirectorSession } from './auth/domain/auth.models';
import { AuthHttpAdapter } from './auth/infrastructure/http/auth-http.adapter';
import { AuthSessionStore } from './auth/state/auth-session.store';
import { ConcertsPort } from './concerts/public';
import { CsrfTokenPort } from './core/security/csrf-token.port';
import { ChoirsPort } from './choirs/application/ports/choirs.port';
import { FormationDraftsPort } from './formations/application/ports/formation-drafts.port';
import { FormationPositionsPort } from './formations/application/ports/formation-positions.port';
import { FormationPositionLocksPort } from './formations/application/ports/formation-position-locks.port';
import { OptimizationPreferencesPort } from './formations/application/ports/optimization-preferences.port';
import { TransitionsPort } from './transitions/application/ports/transitions.port';
import { SingersRosterPort } from './singers/application/ports/singers-roster.port';

@Component({ standalone: true, template: '' })
class ProtectedRouteTestPage {}

describe('App shell - CHOIR-11 / CHOIR-64', () => {
  let session: DirectorSession | null;
  let sessionToRestore: DirectorSession | null;
  let loadSessionCalls: number;
  let sessionError: WritableSignal<string | null>;
  let restoreFailure: Error | null;

  const testDirector: DirectorSession = {
    id: 1,
    displayName: 'Directora de prueba',
    email: 'directora@example.com'
  };

  beforeEach(async () => {
    session = null;
    sessionToRestore = null;
    loadSessionCalls = 0;
    sessionError = signal<string | null>(null);
    restoreFailure = null;

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        AuthHttpAdapter,
        { provide: CsrfTokenPort, useExisting: AuthHttpAdapter },
        { provide: ChoirsPort, useValue: { list: () => of([]) } },
        {
          provide: ConcertsPort,
          useValue: {
            listConcerts: () => of([]),
            listConcertRepertoire: () => of([])
          }
        },
        {
          provide: FormationDraftsPort,
          useValue: {
            listFormations: () => of([]),
            createFormation: vi.fn(),
            getDraft: () => of(null)
          }
        },
        {
          provide: FormationPositionsPort,
          useValue: { saveDraftPositions: vi.fn() }
        },
        {
          provide: FormationPositionLocksPort,
          useValue: {
            lockPosition: vi.fn(),
            unlockPosition: vi.fn()
          }
        },
        {
          provide: TransitionsPort,
          useValue: {
            listTransitions: () => of([]),
            listVersions: () => of([]),
            listAlternatives: () => of([])
          }
        },
        {
          provide: OptimizationPreferencesPort,
          useValue: {
            get: () => of({
              distance: 25,
              crossings: 25,
              compactness: 25,
              sectionContinuity: 25
            }),
            update: vi.fn()
          }
        },
        {
          provide: SingersRosterPort,
          useValue: {
            watchRoster: () => of({ singers: [], loading: false, error: null }),
            loadRoster: vi.fn(),
            refreshRoster: vi.fn()
          }
        },
        {
          provide: AuthService,
          useValue: {
            loadSession: () => {
              loadSessionCalls++;
              sessionError.set(null);

              if (restoreFailure) {
                sessionError.set('No pudimos comprobar la sesión.');
                return throwError(() => restoreFailure);
              }

              if (sessionToRestore !== null) {
                session = sessionToRestore;
              }

              return of(session);
            },
            currentDirector: () => session,
            isAuthenticated: () => session !== null,
            isLoading: () => false,
            sessionError,
            logout: () => of(undefined),
            clearSession: () => {
              session = null;
            }
          }
        }
      ]
    }).compileComponents();
  });

  it('creates the application shell', () => {
    const fixture = TestBed.createComponent(App);

    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.nativeElement.querySelector('header.topbar')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('main#main-content')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('footer.footer')).toBeTruthy();
  });

  it('restores a valid director session on the public page', () => {
    sessionToRestore = testDirector;

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(loadSessionCalls).toBeGreaterThan(0);
    expect(element.querySelector('.login-link')?.textContent)
      .toContain('Mi espacio');
    expect(element.querySelector('.login-link')?.getAttribute('href'))
      .toBe('/app/coro');
  });

  it('surfaces session restoration failures and allows retrying', () => {
    restoreFailure = new Error('Temporary service failure');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No pudimos comprobar la sesión');

    restoreFailure = null;
    const retry = fixture.nativeElement.querySelector(
      '.session-message button'
    ) as HTMLButtonElement;
    retry.click();
    fixture.detectChanges();

    expect(loadSessionCalls).toBe(2);
    expect(fixture.nativeElement.querySelector('.session-message')).toBeNull();
  });

  it('resumes the original protected route after session restoration succeeds on retry', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([
      { path: '', component: ProtectedRouteTestPage },
      { path: 'ingresar', component: ProtectedRouteTestPage },
      {
        path: 'app',
        canActivate: [directorGuard],
        children: [
          { path: 'formaciones', component: ProtectedRouteTestPage }
        ]
      }
    ]);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await router.navigateByUrl('/');

    restoreFailure = new Error('Temporary service failure');
    let completedProtectedNavigations = 0;
    const navigationSubscription = router.events.subscribe(event => {
      if (event instanceof NavigationEnd
        && event.urlAfterRedirects === '/app/formaciones') {
        completedProtectedNavigations++;
      }
    });

    const navigationFailure = await router.navigateByUrl('/app/formaciones').then(
      () => null,
      error => error
    );
    expect(navigationFailure).toBeTruthy();
    expect(router.url).toBe('/');

    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.session-message')?.textContent)
      .toContain('No pudimos comprobar la sesión.');

    restoreFailure = null;
    sessionToRestore = testDirector;
    const completedRetryNavigation = firstValueFrom(
      router.events.pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
            && event.urlAfterRedirects === '/app/formaciones'
        ),
        take(1)
      )
    );
    const retry = fixture.nativeElement.querySelector(
      '.session-message button'
    ) as HTMLButtonElement;
    retry.click();
    const callsAfterRetry = loadSessionCalls;

    await completedRetryNavigation;
    fixture.detectChanges();

    expect(router.url).toBe('/app/formaciones');
    expect(session).toEqual(testDirector);
    expect(completedProtectedNavigations).toBe(1);
    expect(loadSessionCalls).toBe(callsAfterRetry);
    navigationSubscription.unsubscribe();
  });

  it('shows public navigation outside the workspace', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const nav = element.querySelector('nav');

    expect(nav?.getAttribute('aria-label')).toBe('Navegación pública');
    expect(nav?.textContent).toContain('Inicio');
    expect(nav?.textContent).not.toContain('Mi coro');
    expect(element.querySelector('.login-link')?.getAttribute('href'))
      .toBe('/ingresar');
  }, 15_000);

  it('provides workspace links to an authenticated director', async () => {
    session = testDirector;

    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/app/coro');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const nav = element.querySelector('nav');

    expect(router.url).toBe('/app/coro');
    expect(nav?.getAttribute('aria-label'))
      .toBe('Navegación del espacio de trabajo');

    const links = Array.from(nav?.querySelectorAll('a') ?? []);
    expect(links.map(link => link.getAttribute('href'))).toEqual([
      '/app/coro',
      '/app/conciertos',
      '/app/formaciones'
    ]);
  });

  it('keeps the concerts screen reachable from the workspace route', async () => {
    session = testDirector;

    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/app/conciertos');
    fixture.detectChanges();

    expect(router.url).toBe('/app/conciertos');
    expect((fixture.nativeElement as HTMLElement).textContent)
      .toContain('Conciertos');
  });

  it('redirects an unauthenticated director away from the workspace', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/app/formaciones');

    expect(router.url).toBe('/ingresar');
  });

  it('redirects /app to /app/coro for an authenticated director', async () => {
    session = testDirector;

    const router = TestBed.inject(Router);

    await router.navigateByUrl('/app');

    expect(router.url).toBe('/app/coro');
  });

  it('redirects unauthenticated /app access to login', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/app');

    expect(router.url).toBe('/ingresar');
  });

  it('keeps the formations screen available to an authenticated director', async () => {
    session = testDirector;

    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/app/formaciones');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(router.url).toBe('/app/formaciones');
    expect(element.textContent).toContain('Formaciones');
    expect(element.querySelector('.formation-layout')).toBeTruthy();
    expect(element.querySelector('.stage')).toBeTruthy();
    expect(
      element.querySelector('.stage-skeleton') ||
      element.querySelector('.stage-empty') ||
      element.querySelector('.stage-person')
    ).toBeTruthy();
  });

  describe('skip link - CHOIR-134', () => {
    const interactiveSelector =
      'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

    function skipLink(element: HTMLElement): HTMLAnchorElement | null {
      return element.querySelector<HTMLAnchorElement>('a.skip-link');
    }

    it('provides a skip link to the main content', () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();

      const link = skipLink(fixture.nativeElement as HTMLElement);

      expect(link).toBeTruthy();
      expect(link?.textContent?.trim()).toBe('Saltar al contenido principal');
      expect(link?.getAttribute('href')).toBe('#main-content');
    });

    it('is the first interactive element of the shell', async () => {
      const fixture = TestBed.createComponent(App);
      const element = fixture.nativeElement as HTMLElement;

      fixture.detectChanges();

      expect(element.querySelector(interactiveSelector)).toBe(skipLink(element));

      session = testDirector;
      await TestBed.inject(Router).navigateByUrl('/app/coro');
      fixture.detectChanges();

      expect(
        element.querySelector('nav[aria-label="Navegación del espacio de trabajo"]'),
      ).toBeTruthy();
      expect(element.querySelector(interactiveSelector)).toBe(skipLink(element));
    });

    it('makes the main element programmatically focusable', () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();

      const main = (fixture.nativeElement as HTMLElement).querySelector('main#main-content');

      expect(main?.getAttribute('tabindex')).toBe('-1');
    });

    it('moves focus to the main element when activated', () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();

      const element = fixture.nativeElement as HTMLElement;
      const main = element.querySelector<HTMLElement>('main#main-content');
      const click = new MouseEvent('click', { bubbles: true, cancelable: true });

      skipLink(element)?.dispatchEvent(click);

      expect(document.activeElement).toBe(main);
      expect(click.defaultPrevented).toBe(true);
    });
  });
});

describe('App protected session restoration navigation', () => {
  const authPort = {
    loadSession: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    verifyEmail: vi.fn(),
    logout: vi.fn(),
  };

  const director: DirectorSession = {
    id: 42,
    displayName: 'Directora de prueba',
    email: 'directora@example.com',
  };

  let fixture: ComponentFixture<App>;
  let router: Router;
  let auth: AuthService;
  let store: AuthSessionStore;

  beforeEach(async () => {
    authPort.loadSession.mockReset().mockReturnValue(of(null));
    authPort.login.mockReset();
    authPort.register.mockReset();
    authPort.verifyEmail.mockReset();
    authPort.logout.mockReset().mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: ProtectedRouteTestPage },
          { path: 'ingresar', component: ProtectedRouteTestPage },
          {
            path: 'app',
            canActivate: [directorGuard],
            children: [{ path: 'formaciones', component: ProtectedRouteTestPage }],
          },
        ]),
        AuthService,
        AuthSessionStore,
        { provide: AuthPort, useValue: authPort },
        { provide: AuthSessionPort, useExisting: AuthSessionStore },
        { provide: ChoirsPort, useValue: { list: () => of([]) } },
        {
          provide: SingersRosterPort,
          useValue: {
            watchRoster: () => of({ singers: [], loading: false, error: null }),
            loadRoster: vi.fn(),
            refreshRoster: vi.fn()
          }
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    auth = TestBed.inject(AuthService);
    store = TestBed.inject(AuthSessionStore);
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await router.navigateByUrl('/');
  });

  async function failProtectedNavigationWithRestoreError(): Promise<void> {
    authPort.loadSession.mockReturnValueOnce(
      throwError(() => new AuthError('Service unavailable', 503)),
    );

    const navigationFailure = await router.navigateByUrl('/app/formaciones').then(
      () => null,
      (error) => error,
    );

    expect(navigationFailure).toBeInstanceOf(AuthError);
    expect(router.url).toBe('/');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.session-message')?.textContent).toContain(
      'No pudimos comprobar la sesión.',
    );
  }

  function clickRetry(): void {
    const retry = fixture.nativeElement.querySelector(
      '.session-message button',
    ) as HTMLButtonElement | null;
    if (!retry) {
      throw new Error('Expected the session restoration retry button.');
    }

    retry.click();
  }

  it('redirects to login when a retry confirms there is no valid session', async () => {
    await failProtectedNavigationWithRestoreError();
    authPort.loadSession.mockReturnValueOnce(of(null));

    let protectedNavigationCount = 0;
    const navigationSubscription = router.events.subscribe((event) => {
      if (event instanceof NavigationEnd && event.urlAfterRedirects === '/app/formaciones') {
        protectedNavigationCount++;
      }
    });
    const loginNavigation = firstValueFrom(
      router.events.pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd && event.urlAfterRedirects === '/ingresar',
        ),
        take(1),
      ),
    );

    clickRetry();
    await loginNavigation;
    fixture.detectChanges();

    expect(router.url).toBe('/ingresar');
    expect(store.currentDirector()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(protectedNavigationCount).toBe(0);
    expect(authPort.loadSession).toHaveBeenCalledTimes(3);
    navigationSubscription.unsubscribe();
  });

  it('keeps the original destination through repeated failures and resumes it once', async () => {
    await failProtectedNavigationWithRestoreError();

    let protectedNavigationCount = 0;
    const navigationSubscription = router.events.subscribe((event) => {
      if (event instanceof NavigationEnd && event.urlAfterRedirects === '/app/formaciones') {
        protectedNavigationCount++;
      }
    });

    authPort.loadSession.mockReturnValueOnce(
      throwError(() => new AuthError('Temporary failure', 503)),
    );
    clickRetry();
    fixture.detectChanges();
    expect(router.url).toBe('/');
    expect(auth.sessionError()).toBeTruthy();

    authPort.loadSession.mockReturnValueOnce(
      throwError(() => new AuthError('Network unavailable', 0)),
    );
    clickRetry();
    fixture.detectChanges();
    expect(router.url).toBe('/');
    expect(auth.sessionError()).toBeTruthy();

    authPort.loadSession.mockReturnValueOnce(of(director));
    const protectedNavigation = firstValueFrom(
      router.events.pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd && event.urlAfterRedirects === '/app/formaciones',
        ),
        take(1),
      ),
    );
    clickRetry();
    await protectedNavigation;
    fixture.detectChanges();

    expect(router.url).toBe('/app/formaciones');
    expect(store.currentDirector()).toEqual(director);
    expect(protectedNavigationCount).toBe(1);
    expect(authPort.loadSession).toHaveBeenCalledTimes(5);
    navigationSubscription.unsubscribe();
  });

  it('does not resume a protected route when logout invalidates a pending retry', async () => {
    await failProtectedNavigationWithRestoreError();

    const staleResponse = new Subject<DirectorSession>();
    authPort.loadSession.mockReturnValueOnce(staleResponse);

    let protectedNavigationCount = 0;
    const navigationSubscription = router.events.subscribe((event) => {
      if (event instanceof NavigationEnd && event.urlAfterRedirects === '/app/formaciones') {
        protectedNavigationCount++;
      }
    });
    const loginNavigation = firstValueFrom(
      router.events.pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd && event.urlAfterRedirects === '/ingresar',
        ),
        take(1),
      ),
    );

    clickRetry();
    expect(store.isLoading()).toBe(true);

    await firstValueFrom(auth.logout());
    staleResponse.next(director);
    staleResponse.complete();

    await loginNavigation;
    fixture.detectChanges();

    expect(router.url).toBe('/ingresar');
    expect(store.currentDirector()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(protectedNavigationCount).toBe(0);
    navigationSubscription.unsubscribe();
  });
});
