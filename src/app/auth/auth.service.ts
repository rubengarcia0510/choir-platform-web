import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Observable,
  catchError,
  defer,
  finalize,
  map,
  of,
  shareReplay,
  take,
  tap,
  throwError,
  withLatestFrom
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
  private sessionLoadRequest: {
    generation: number;
    request: Observable<DirectorSession | null>;
  } | null = null;

  readonly currentDirector = toSignal(this.session.currentDirector$, {
    initialValue: null
  });
  readonly isAuthenticated = toSignal(this.session.isAuthenticated$, {
    initialValue: false
  });
  readonly isLoading = toSignal(this.session.isLoading$, {
    initialValue: false
  });
  readonly sessionError = toSignal(this.session.sessionError$, {
    initialValue: null
  });

  loadSession(): Observable<DirectorSession | null> {
    const activeGeneration = this.sessionLoadRequest;
    if (activeGeneration
      && this.session.isSessionGenerationCurrent(activeGeneration.generation)) {
      return activeGeneration.request;
    }

    const generation = this.session.beginSessionGeneration();
    this.session.setLoading(true);
    this.session.setSessionError(null);

    let sharedRequest: Observable<DirectorSession | null>;
    sharedRequest = defer(() => this.auth.loadSession()).pipe(
      withLatestFrom(this.session.currentDirector$),
      map(([director, currentDirector]) => {
        if (!this.session.isSessionGenerationCurrent(generation)) {
          return currentDirector;
        }

        this.session.setDirector(director);
        return director;
      }),
      catchError(error => {
        if (!this.session.isSessionGenerationCurrent(generation)) {
          return this.session.currentDirector$.pipe(take(1));
        }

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
        if (this.session.isSessionGenerationCurrent(generation)) {
          this.session.setLoading(false);
        }

        if (this.sessionLoadRequest?.request === sharedRequest) {
          this.sessionLoadRequest = null;
        }
      }),
      shareReplay({ bufferSize: 1, refCount: false })
    );

    this.sessionLoadRequest = { generation, request: sharedRequest };
    return sharedRequest;
  }

  login(email: string, password: string): Observable<DirectorSession> {
    const generation = this.session.beginSessionGeneration();
    this.session.setLoading(true);
    this.session.setSessionError(null);

    return this.auth.login(email, password).pipe(
      tap(director => {
        if (this.session.isSessionGenerationCurrent(generation)) {
          this.session.setDirector(director);
        }
      }),
      finalize(() => {
        if (this.session.isSessionGenerationCurrent(generation)) {
          this.session.setLoading(false);
        }
      })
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
    const generation = this.session.beginSessionGeneration();
    this.session.setLoading(true);

    return this.auth.logout().pipe(
      tap(() => this.clearSessionIfCurrent(generation)),
      finalize(() => {
        if (this.session.isSessionGenerationCurrent(generation)) {
          this.clearSessionIfCurrent(generation);
        }
      }),
      catchError(error => {
        this.clearSessionIfCurrent(generation);
        return throwError(() => error);
      })
    );
  }

  clearSession(): void {
    this.session.clearSession();
  }

  private clearSessionIfCurrent(generation: number): void {
    if (this.session.isSessionGenerationCurrent(generation)) {
      this.session.clearSession();
    }
  }
}
