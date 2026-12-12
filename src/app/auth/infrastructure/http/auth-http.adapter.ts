import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, switchMap, throwError } from 'rxjs';

import { AuthPort } from '../../application/ports/auth.port';
import { CsrfTokenPort } from '../../application/ports/csrf-token.port';
import {
  AuthError,
  DirectorSession,
  EmailVerificationRequest,
  EmailVerificationResponse,
  LoginRequest,
  RegistrationRequest,
  RegistrationResponse
} from '../../domain/auth.models';

interface CsrfResponse {
  token: string;
}

@Injectable({ providedIn: 'root' })
export class AuthHttpAdapter implements AuthPort, CsrfTokenPort {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/auth';

  loadSession(): Observable<DirectorSession> {
    return this.http
      .get<DirectorSession>(`${this.apiUrl}/me`, { withCredentials: true })
      .pipe(catchError(error => throwError(() => this.toAuthError(error))));
  }

  login(email: string, password: string): Observable<DirectorSession> {
    const request: LoginRequest = { email, password };

    return this.postWithCsrf<DirectorSession>('/login', request);
  }

  register(
    displayName: string,
    email: string,
    password: string
  ): Observable<RegistrationResponse> {
    const request: RegistrationRequest = { displayName, email, password };

    return this.postWithCsrf<RegistrationResponse>('/register', request);
  }

  verifyEmail(token: string): Observable<EmailVerificationResponse> {
    const request: EmailVerificationRequest = { token };

    return this.postWithCsrf<EmailVerificationResponse>('/verify-email', request);
  }

  logout(): Observable<void> {
    return this.postWithCsrf<void>('/logout', {});
  }

  getCsrfToken(): Observable<string> {
    return this.http
      .get<CsrfResponse>(`${this.apiUrl}/csrf`, { withCredentials: true })
      .pipe(
        map(response => {
          if (!response.token) {
            throw new Error('El backend no devolvió el token CSRF.');
          }

          return response.token;
        })
      );
  }

  private postWithCsrf<T>(path: string, body: object): Observable<T> {
    return this.getCsrfToken().pipe(
      switchMap(token => this.http.post<T>(
        `${this.apiUrl}${path}`,
        body,
        {
          headers: new HttpHeaders({ 'X-CSRF-TOKEN': token }),
          withCredentials: true
        }
      )),
      catchError(error => throwError(() => this.toAuthError(error)))
    );
  }

  private toAuthError(error: unknown): AuthError {
    if (error instanceof AuthError) {
      return error;
    }

    if (error instanceof HttpErrorResponse) {
      const body: unknown = error.error;
      const code = typeof body === 'object' && body !== null && 'error' in body
        && typeof body.error === 'string'
        ? body.error
        : null;

      return new AuthError(error.message, error.status, code);
    }

    return new AuthError(
      error instanceof Error ? error.message : 'Error inesperado de autenticación.'
    );
  }
}
