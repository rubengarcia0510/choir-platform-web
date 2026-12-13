import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthPort } from './application/ports/auth.port';
import { AuthSessionPort } from './application/ports/auth-session.port';
import {
  AuthError,
  DirectorSession
} from './domain/auth.models';
import { AuthSessionStore } from './state/auth-session.store';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let store: AuthSessionStore;

  const director: DirectorSession = {
    id: 42,
    displayName: 'Directora de prueba',
    email: 'directora@example.com'
  };

  const authPort = {
    loadSession: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    verifyEmail: vi.fn(),
    logout: vi.fn()
  };

  beforeEach(() => {
    authPort.loadSession.mockReset();
    authPort.login.mockReset();
    authPort.register.mockReset();
    authPort.verifyEmail.mockReset();
    authPort.logout.mockReset();

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        AuthSessionStore,
        { provide: AuthPort, useValue: authPort },
        { provide: AuthSessionPort, useExisting: AuthSessionStore }
      ]
    });

    service = TestBed.inject(AuthService);
    store = TestBed.inject(AuthSessionStore);
  });

  it('restores the authenticated director through the port', async () => {
    authPort.loadSession.mockReturnValue(of(director));

    await expect(firstValueFrom(service.loadSession())).resolves.toEqual(director);

    expect(store.currentDirector()).toEqual(director);
    expect(store.isAuthenticated()).toBe(true);
    expect(store.isLoading()).toBe(false);
  });

  it('treats a 401 during session restoration as an unauthenticated session', async () => {
    authPort.loadSession.mockReturnValue(
      throwError(() => new AuthError('Unauthorized', 401))
    );

    await expect(firstValueFrom(service.loadSession())).resolves.toBeNull();

    expect(store.currentDirector()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.sessionError()).toBeNull();
  });

  it.each([
    { status: 0, label: 'network' },
    { status: 503, label: 'server' }
  ])('propagates $label restoration errors instead of treating them as anonymous', async ({ status }) => {
    store.setDirector(director);
    authPort.loadSession.mockReturnValue(
      throwError(() => new AuthError('Session unavailable', status))
    );

    await expect(firstValueFrom(service.loadSession())).rejects.toMatchObject({ status });

    expect(store.currentDirector()).toEqual(director);
    expect(store.isAuthenticated()).toBe(true);
    expect(store.sessionError()).toContain('No pudimos comprobar la sesión');
    expect(store.isLoading()).toBe(false);
  });

  it('shares an in-flight session restoration between callers', async () => {
    const response = new Subject<DirectorSession>();
    authPort.loadSession.mockReturnValue(response);

    const first = firstValueFrom(service.loadSession());
    const second = firstValueFrom(service.loadSession());

    expect(authPort.loadSession).toHaveBeenCalledTimes(1);

    response.next(director);
    response.complete();

    await expect(first).resolves.toEqual(director);
    await expect(second).resolves.toEqual(director);
    expect(store.currentDirector()).toEqual(director);
  });

  it('does not let a pending session restoration overwrite a successful login', async () => {
    const staleResponse = new Subject<DirectorSession>();
    const loggedInDirector = { ...director, id: 43 };
    authPort.loadSession.mockReturnValue(staleResponse);
    authPort.login.mockReturnValue(of(loggedInDirector));

    const pendingRestore = firstValueFrom(service.loadSession());
    await expect(
      firstValueFrom(service.login('directora@example.com', 'clave'))
    ).resolves.toEqual(loggedInDirector);

    staleResponse.next(director);
    staleResponse.complete();
    await expect(pendingRestore).resolves.toEqual(loggedInDirector);

    expect(store.currentDirector()).toEqual(loggedInDirector);
    await expect(pendingRestore).resolves.toBe(store.currentDirector());
  });

  it('does not let a pending session restoration restore the session after logout', async () => {
    const staleResponse = new Subject<DirectorSession>();
    store.setDirector(director);
    authPort.loadSession.mockReturnValue(staleResponse);
    authPort.logout.mockReturnValue(of(undefined));

    const pendingRestore = firstValueFrom(service.loadSession());
    await expect(firstValueFrom(service.logout())).resolves.toBeUndefined();

    staleResponse.next(director);
    staleResponse.complete();
    await expect(pendingRestore).resolves.toBeNull();

    expect(store.currentDirector()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    await expect(pendingRestore).resolves.toBe(store.currentDirector());
  });

  it('does not let a stale 401 clear a session established by a newer login', async () => {
    const staleResponse = new Subject<DirectorSession>();
    const loggedInDirector = { ...director, id: 43 };
    authPort.loadSession.mockReturnValue(staleResponse);
    authPort.login.mockReturnValue(of(loggedInDirector));

    const pendingRestore = firstValueFrom(service.loadSession());
    await firstValueFrom(service.login('directora@example.com', 'clave'));

    staleResponse.error(new AuthError('Unauthorized', 401));
    await expect(pendingRestore).resolves.toEqual(loggedInDirector);

    expect(store.currentDirector()).toEqual(loggedInDirector);
    await expect(pendingRestore).resolves.toBe(store.currentDirector());
  });

  it('returns current session for a stale error without changing newer state', async () => {
    const staleResponse = new Subject<DirectorSession>();
    const currentDirector = { ...director, id: 43 };
    authPort.loadSession.mockReturnValue(staleResponse);
    authPort.login.mockReturnValue(of(currentDirector));

    const staleRestore = firstValueFrom(service.loadSession());
    await expect(
      firstValueFrom(service.login('directora@example.com', 'clave'))
    ).resolves.toEqual(currentDirector);
    store.setSessionError('Newer operation error');

    staleResponse.error(new AuthError('Session unavailable', 503));
    await expect(staleRestore).resolves.toEqual(currentDirector);

    expect(store.currentDirector()).toEqual(currentDirector);
    expect(store.sessionError()).toBe('Newer operation error');
    expect(store.isLoading()).toBe(false);
  });

  it('updates session state after a successful login', async () => {
    authPort.login.mockReturnValue(of(director));

    await expect(
      firstValueFrom(service.login('directora@example.com', 'clave'))
    ).resolves.toEqual(director);

    expect(authPort.login).toHaveBeenCalledWith('directora@example.com', 'clave');
    expect(store.currentDirector()).toEqual(director);
    expect(store.isAuthenticated()).toBe(true);
    expect(store.isLoading()).toBe(false);
    expect(service.currentDirector()).toEqual(director);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.isLoading()).toBe(false);
  });

  it('does not authenticate after registration or email verification', async () => {
    authPort.register.mockReturnValue(of({ message: 'accepted' }));
    authPort.verifyEmail.mockReturnValue(of({ message: 'email_verified' }));

    await expect(
      firstValueFrom(service.register('Directora', 'directora@example.com', 'clave'))
    ).resolves.toEqual({ message: 'accepted' });
    await expect(
      firstValueFrom(service.verifyEmail('verification-token'))
    ).resolves.toEqual({ message: 'email_verified' });

    expect(store.currentDirector()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
  });

  it('clears local session after logout succeeds or fails', async () => {
    store.setDirector(director);
    authPort.logout.mockReturnValue(of(undefined));

    await expect(firstValueFrom(service.logout())).resolves.toBeUndefined();
    expect(store.currentDirector()).toBeNull();

    store.setDirector(director);
    const failure = new AuthError('Logout failed', 503);
    authPort.logout.mockReturnValue(throwError(() => failure));

    await expect(firstValueFrom(service.logout())).rejects.toBe(failure);
    expect(store.currentDirector()).toBeNull();
    expect(store.isLoading()).toBe(false);
  });
});
