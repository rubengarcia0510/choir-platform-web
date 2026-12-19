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
import { authInterceptor } from './auth/auth.interceptor';
import { AuthHttpAdapter } from './auth/infrastructure/http/auth-http.adapter';
import { AuthSessionStore } from './auth/state/auth-session.store';
import { CsrfTokenPort } from './core/security/csrf-token.port';
import { ConcertsPort } from './concerts/application/ports/concerts.port';
import { ConcertsHttpAdapter } from './concerts/infrastructure/http/concerts-http.adapter';
import { FormationDraftsPort } from './formations/application/ports/formation-drafts.port';
import { FormationPositionsPort } from './formations/application/ports/formation-positions.port';
import { FormationPositionLocksPort } from './formations/application/ports/formation-position-locks.port';
import { FormationsHttpAdapter } from './formations/infrastructure/http/formations-http.adapter';
import { ChoirsPort } from './choirs/application/ports/choirs.port';
import { ChoirsApiService } from './choirs/choirs-api.service';
import { VocalSectionsPort } from './choirs/application/ports/vocal-sections.port';
import { ChoirVocalSectionsApiService } from './choirs/infrastructure/http/vocal-sections-api.service';
import { SingersPort } from './singers/application/ports/singers.port';
import { SingersApiService } from './singers/singers-api.service';
import { SingersRosterPort } from './singers/application/ports/singers-roster.port';
import { SingersRosterService } from './singers/state/singers-roster.service';
import { SingersStore } from './singers/singers.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor])),
    AuthHttpAdapter,
    ConcertsHttpAdapter,
    FormationsHttpAdapter,
    ChoirsApiService,
    ChoirVocalSectionsApiService,
    SingersApiService,
    SingersRosterService,
    AuthSessionStore,
    SingersStore,
    { provide: AuthPort, useExisting: AuthHttpAdapter },
    { provide: CsrfTokenPort, useExisting: AuthHttpAdapter },
    { provide: AuthSessionPort, useExisting: AuthSessionStore },
    { provide: ConcertsPort, useExisting: ConcertsHttpAdapter },
    { provide: FormationDraftsPort, useExisting: FormationsHttpAdapter },
    { provide: FormationPositionsPort, useExisting: FormationsHttpAdapter },
    { provide: FormationPositionLocksPort, useExisting: FormationsHttpAdapter },
    { provide: ChoirsPort, useExisting: ChoirsApiService },
    { provide: VocalSectionsPort, useExisting: ChoirVocalSectionsApiService },
    { provide: SingersPort, useExisting: SingersApiService },
    { provide: SingersRosterPort, useExisting: SingersRosterService },
    provideRouter(routes),
    provideClientHydration()
  ]
};
