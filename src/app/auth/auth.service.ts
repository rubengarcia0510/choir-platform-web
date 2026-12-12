import { Injectable, inject } from '@angular/core';
import {
  Observable,
  catchError,
  defer,
  finalize,
  of,
  shareReplay,
  tap,
  throwError
} from 'rxjs';

import { AuthPort } from './application/ports/auth.port';
import { AuthSessionPort } from './application/ports/auth-session.port';
import {
  AuthError,
  DirectorSession,
  EmailVerificationResponse,
  RegistrationResponse
} from './domain/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly auth = inject(AuthPort);
  private readonly session = inject(AuthSessionPort);
  private sessionLoadRequest: Observable<DirectorSession | null> | null = null;

  readonly currentDirector = this.session.currentDirector;
  readonly isAuthenticated = this.session.isAuthenticated;
  readonly isLoading = this.session.isLoading;
  readonly sessionError = this.session.sessionError;

  loadSession(): Observable<DirectorSession | null> {
    if (this.sessionLoadRequest) {
      return this.sessionLoadRequest;
    }

    this.session.setLoading(true);
    this.session.setSessionError(null);

    const request = defer(() => this.auth.loadSession()).pipe(
      tap(director => this.session.setDirector(director))
    );
    let sharedRequest: Observable<DirectorSession | null>;
    sharedRequest = request.pipe(
      catchError(error => {
        if (error instanceof AuthError && error.status === 401) {
          this.session.clearSession();
          return of(null);
        }

        this.session.setSessionError(
          'No pudimos comprobar la sesión. Revisá tu conexión e intentá nuevamente.'
        );
        return throwError(() => error);
      }),
      finalize(() => {
        this.session.setLoading(false);

        if (this.sessionLoadRequest === sharedRequest) {
          this.sessionLoadRequest = null;
        }
      }),
      shareReplay({ bufferSize: 1, refCount: false })
    );

    this.sessionLoadRequest = sharedRequest;
    return sharedRequest;
  }

  login(email: string, password: string): Observable<DirectorSession> {
    this.session.setLoading(true);
    this.session.setSessionError(null);

    return this.auth.login(email, password).pipe(
      tap(director => this.session.setDirector(director)),
      finalize(() => this.session.setLoading(false))
    );
  }

  register(
    displayName: string,
    email: string,
    password: string
  ): Observable<RegistrationResponse> {
    return this.auth.register(displayName, email, password);
  }

  verifyEmail(token: string): Observable<EmailVerificationResponse> {
    return this.auth.verifyEmail(token);
  }

  logout(): Observable<void> {
    this.session.setLoading(true);

    return this.auth.logout().pipe(
      tap(() => this.session.clearSession()),
      finalize(() => this.session.setLoading(false)),
      catchError(error => {
        this.session.clearSession();
        return throwError(() => error);
      })
    );
  }

  clearSession(): void {
    this.session.clearSession();
  }
}
