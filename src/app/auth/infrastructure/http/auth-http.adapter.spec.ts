import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthError, DirectorSession } from '../../domain/auth.models';
import { AuthHttpAdapter } from './auth-http.adapter';

describe('AuthHttpAdapter', () => {
  let adapter: AuthHttpAdapter;
  let http: HttpTestingController;

  const director: DirectorSession = {
    id: 42,
    displayName: 'Directora de prueba',
    email: 'directora@example.com'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthHttpAdapter
      ]
    });

    adapter = TestBed.inject(AuthHttpAdapter);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the director session using the existing cookie-backed endpoint', () => {
    let result: DirectorSession | undefined;

    adapter.loadSession().subscribe(value => result = value);

    const request = http.expectOne('/api/auth/me');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush(director);

    expect(result).toEqual(director);
  });

  it('logs in with CSRF and cookie credentials', () => {
    let result: DirectorSession | undefined;

    adapter.login('directora@example.com', 'clave-segura')
      .subscribe(value => result = value);

    const csrf = http.expectOne('/api/auth/csrf');
    expect(csrf.request.method).toBe('GET');
    expect(csrf.request.withCredentials).toBe(true);
    csrf.flush({ token: 'csrf-login' });

    const login = http.expectOne('/api/auth/login');
    expect(login.request.method).toBe('POST');
    expect(login.request.body).toEqual({
      email: 'directora@example.com',
      password: 'clave-segura'
    });
    expect(login.request.headers.get('X-CSRF-TOKEN')).toBe('csrf-login');
    expect(login.request.withCredentials).toBe(true);
    login.flush(director);

    expect(result).toEqual(director);
  });

  it('registers without changing the existing request contract', () => {
    let result: { message: string } | undefined;

    adapter.register('Directora', 'directora@example.com', 'clave-segura')
      .subscribe(value => result = value);

    http.expectOne('/api/auth/csrf').flush({ token: 'csrf-register' });
    const request = http.expectOne('/api/auth/register');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      displayName: 'Directora',
      email: 'directora@example.com',
      password: 'clave-segura'
    });
    expect(request.request.headers.get('X-CSRF-TOKEN')).toBe('csrf-register');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ message: 'accepted' }, { status: 202, statusText: 'Accepted' });

    expect(result).toEqual({ message: 'accepted' });
  });

  it('verifies email using the existing token payload', () => {
    let result: { message: string } | undefined;

    adapter.verifyEmail('verification-token').subscribe(value => result = value);

    http.expectOne('/api/auth/csrf').flush({ token: 'csrf-verify' });
    const request = http.expectOne('/api/auth/verify-email');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ token: 'verification-token' });
    expect(request.request.headers.get('X-CSRF-TOKEN')).toBe('csrf-verify');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ message: 'email_verified' });

    expect(result).toEqual({ message: 'email_verified' });
  });

  it('logs out with an empty body, CSRF header, and cookie credentials', () => {
    let completed = false;

    adapter.logout().subscribe({ complete: () => completed = true });

    http.expectOne('/api/auth/csrf').flush({ token: 'csrf-logout' });
    const request = http.expectOne('/api/auth/logout');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    expect(request.request.headers.get('X-CSRF-TOKEN')).toBe('csrf-logout');
    expect(request.request.withCredentials).toBe(true);
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(completed).toBe(true);
  });

  it('translates HTTP failures to application errors with status and backend code', () => {
    let result: unknown;

    adapter.login('directora@example.com', 'incorrecta').subscribe({
      error: error => result = error
    });

    http.expectOne('/api/auth/csrf').flush({ token: 'csrf-login' });
    http.expectOne('/api/auth/login').flush(
      { error: 'invalid_credentials' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(result).toBeInstanceOf(AuthError);
    expect(result).toMatchObject({ status: 401, code: 'invalid_credentials' });
  });

  it('rejects a CSRF response without a token', () => {
    let result: unknown;

    adapter.getCsrfToken().subscribe({ error: error => result = error });
    http.expectOne('/api/auth/csrf').flush({ token: '' });

    expect(result).toBeInstanceOf(Error);
    expect((result as Error).message).toContain('no devolvió el token CSRF');
  });
});
