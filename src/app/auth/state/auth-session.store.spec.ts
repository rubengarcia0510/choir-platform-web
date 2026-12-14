import { TestBed } from '@angular/core/testing';

import { DirectorSession } from '../domain/auth.models';
import { AuthSessionStore } from './auth-session.store';

describe('AuthSessionStore', () => {
  let store: AuthSessionStore;

  const director: DirectorSession = {
    id: 42,
    displayName: 'Directora de prueba',
    email: 'directora@example.com'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [AuthSessionStore] });
    store = TestBed.inject(AuthSessionStore);
  });

  it('clears session data and errors when clearing authentication', () => {
    expect(store.currentDirector()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);

    store.setDirector(director);
    store.setLoading(true);
    store.setSessionError('Session unavailable');

    expect(store.currentDirector()).toEqual(director);
    expect(store.isAuthenticated()).toBe(true);

    store.clearSession();

    expect(store.currentDirector()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.isLoading()).toBe(false);
    expect(store.sessionError()).toBeNull();
  });

  it('keeps loading and restoration errors independent from session state', () => {
    store.setLoading(true);
    store.setSessionError('Session unavailable');

    expect(store.isLoading()).toBe(true);
    expect(store.sessionError()).toBe('Session unavailable');
    expect(store.isAuthenticated()).toBe(false);
  });
});
