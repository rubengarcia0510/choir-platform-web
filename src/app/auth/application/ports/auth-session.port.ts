import { Signal } from '@angular/core';

import { DirectorSession } from '../../domain/auth.models';

export abstract class AuthSessionPort {
  abstract readonly currentDirector: Signal<DirectorSession | null>;
  abstract readonly isAuthenticated: Signal<boolean>;
  abstract readonly isLoading: Signal<boolean>;
  abstract readonly sessionError: Signal<string | null>;

  abstract setDirector(director: DirectorSession | null): void;
  abstract setLoading(isLoading: boolean): void;
  abstract setSessionError(message: string | null): void;
  abstract clearSession(): void;
}
