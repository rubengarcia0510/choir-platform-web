import { Injectable, computed, signal } from '@angular/core';

import { AuthSessionPort } from '../application/ports/auth-session.port';
import { DirectorSession } from '../domain/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthSessionStore extends AuthSessionPort {
  private readonly directorState = signal<DirectorSession | null>(null);
  private readonly loadingState = signal(false);
  private readonly sessionErrorState = signal<string | null>(null);

  readonly currentDirector = this.directorState.asReadonly();
  readonly isAuthenticated = computed(() => this.directorState() !== null);
  readonly isLoading = this.loadingState.asReadonly();
  readonly sessionError = this.sessionErrorState.asReadonly();

  setDirector(director: DirectorSession | null): void {
    this.directorState.set(director);
  }

  setLoading(isLoading: boolean): void {
    this.loadingState.set(isLoading);
  }

  setSessionError(message: string | null): void {
    this.sessionErrorState.set(message);
  }

  clearSession(): void {
    this.directorState.set(null);
  }
}
