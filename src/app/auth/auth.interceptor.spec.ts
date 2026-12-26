import { Component } from '@angular/core';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router, provideRouter } from '@angular/router';
import { filter, firstValueFrom, take } from 'rxjs';

import { AuthSessionPort } from './application/ports/auth-session.port';
import { authInterceptor } from './auth.interceptor';
import { DirectorSession } from './domain/auth.models';
import { AuthSessionStore } from './state/auth-session.store';

@Component({ standalone: true, template: '' })
class TestPage {}

describe('authInterceptor', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  let session: AuthSessionStore;
  let router: Router;

  const director: DirectorSession = {
    id: 42,
    displayName: 'Directora de prueba',
    email: 'directora@example.com'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        AuthSessionStore,
        { provide: AuthSessionPort, useExisting: AuthSessionStore },
        provideRouter([
          {
            path: 'app',
            children: [
              { path: 'coro', component: TestPage }
            ]
          },
          { path: 'ingresar', component: TestPage }
        ])
      ]
    });

    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    session = TestBed.inject(AuthSessionStore);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  it('clears the session and redirects to login after a protected request returns 401', async () => {
    session.setDirector(director);

    await router.navigateByUrl('/app/coro');
    expect(router.url).toBe('/app/coro');
    expect(session.isAuthenticated()).toBe(true);

    const navigation = firstValueFrom(
      router.events.pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd &&
            event.urlAfterRedirects === '/ingresar'
        ),
        take(1)
      )
    );

    client.get('/api/choir').subscribe({ error: () => undefined });

    http.expectOne('/api/choir').flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' }
    );

    await navigation;

    expect(session.isAuthenticated()).toBe(false);
    expect(session.currentDirector()).toBeNull();
    expect(router.url).toBe('/ingresar');
  });

  it('does not clear the session when the login endpoint returns 401', () => {
    session.setDirector(director);

    client.post('/api/auth/login', {}).subscribe({ error: () => undefined });

    http.expectOne('/api/auth/login').flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(session.isAuthenticated()).toBe(true);
    expect(session.currentDirector()).toEqual(director);
  });

  it.each(['/api/auth/csrf', '/api/auth/logout'])(
    'does not clear session for 401 from %s',
    url => {
      session.setDirector(director);

      client.post(url, {}).subscribe({ error: () => undefined });
      http.expectOne(url).flush(
        { message: 'Unauthorized' },
        { status: 401, statusText: 'Unauthorized' }
      );

      expect(session.isAuthenticated()).toBe(true);
      expect(session.currentDirector()).toEqual(director);
    }
  );

  it('propagates the original protected-request error after clearing session', () => {
    session.setDirector(director);
    let status = 0;

    client.get('/api/choir').subscribe({
      error: error => status = error.status
    });
    http.expectOne('/api/choir').flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(status).toBe(401);
    expect(session.isAuthenticated()).toBe(false);
  });
});
