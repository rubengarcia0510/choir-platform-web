import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners
} from '@angular/core';
import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideClientHydration } from '@angular/platform-browser';

import { routes } from './app.routes';
import { AuthPort } from './auth/application/ports/auth.port';
import { AuthSessionPort } from './auth/application/ports/auth-session.port';
import { CsrfTokenPort } from './auth/application/ports/csrf-token.port';
import { authInterceptor } from './auth/auth.interceptor';
import { AuthHttpAdapter } from './auth/infrastructure/http/auth-http.adapter';
import { AuthSessionStore } from './auth/state/auth-session.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor])),
    AuthHttpAdapter,
    AuthSessionStore,
    { provide: AuthPort, useExisting: AuthHttpAdapter },
    { provide: CsrfTokenPort, useExisting: AuthHttpAdapter },
    { provide: AuthSessionPort, useExisting: AuthSessionStore },
    provideRouter(routes),
    provideClientHydration()
  ]
};
