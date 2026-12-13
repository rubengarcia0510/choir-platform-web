import { Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, distinctUntilChanged, map } from 'rxjs';

import { AuthSessionPort } from '../application/ports/auth-session.port';
import { DirectorSession } from '../domain/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthSessionStore extends AuthSessionPort {
  private readonly directorState = new BehaviorSubject<DirectorSession | null>(null);
  private readonly loadingState = new BehaviorSubject(false);
  private readonly sessionErrorState = new BehaviorSubject<string | null>(null);

  readonly currentDirector$ = this.directorState.asObservable();
  readonly isAuthenticated$ = this.currentDirector$.pipe(
    map(director => director !== null),
    distinctUntilChanged()
  );
  readonly isLoading$ = this.loadingState.asObservable();
  readonly sessionError$ = this.sessionErrorState.asObservable();
  readonly currentDirector = toSignal(this.currentDirector$, {
    initialValue: null
  });
  readonly isAuthenticated = toSignal(this.isAuthenticated$, {
    initialValue: false
  });
  readonly isLoading = toSignal(this.isLoading$, { initialValue: false });
  readonly sessionError = toSignal(this.sessionError$, { initialValue: null });

  private sessionGeneration = 0;

  beginSessionGeneration(): number {
    this.sessionGeneration++;
    return this.sessionGeneration;
  }

  isSessionGenerationCurrent(generation: number): boolean {
    return generation === this.sessionGeneration;
  }

  setDirector(director: DirectorSession | null): void {
    this.directorState.next(director);
  }

  setLoading(isLoading: boolean): void {
    this.loadingState.next(isLoading);
  }

  setSessionError(message: string | null): void {
    this.sessionErrorState.next(message);
  }

  clearSession(): void {
    this.beginSessionGeneration();
    this.directorState.next(null);
    this.loadingState.next(false);
    this.sessionErrorState.next(null);
  }
}
