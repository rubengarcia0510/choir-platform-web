import { Observable } from 'rxjs';

import {
  DirectorSession,
  EmailVerificationResponse,
  RegistrationResponse
} from '../../domain/auth.models';

export abstract class AuthPort {
  abstract loadSession(): Observable<DirectorSession>;
  abstract login(email: string, password: string): Observable<DirectorSession>;
  abstract register(
    displayName: string,
    email: string,
    password: string
  ): Observable<RegistrationResponse>;
  abstract verifyEmail(token: string): Observable<EmailVerificationResponse>;
  abstract logout(): Observable<void>;
}
