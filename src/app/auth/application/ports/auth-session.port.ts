import { Observable } from 'rxjs';

import { DirectorSession } from '../../domain/auth.models';

export abstract class AuthSessionPort {
  abstract readonly currentDirector$: Observable<DirectorSession | null>;
  abstract readonly isAuthenticated$: Observable<boolean>;
  abstract readonly isLoading$: Observable<boolean>;
  abstract readonly sessionError$: Observable<string | null>;

  abstract beginSessionGeneration(): number;
  abstract isSessionGenerationCurrent(generation: number): boolean;
  abstract setDirector(director: DirectorSession | null): void;
  abstract setLoading(isLoading: boolean): void;
  abstract setSessionError(message: string | null): void;
  abstract clearSession(): void;
}
