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
import { OptimizationPreferencesPort } from './formations/application/ports/optimization-preferences.port';
import { OptimizationPreferencesHttpAdapter } from './formations/infrastructure/http/optimization-preferences-http.adapter';
import { ProximityConstraintsPort } from './formations/application/ports/proximity-constraints.port';
import { ProximityConstraintsHttpAdapter } from './formations/infrastructure/http/proximity-constraints-http.adapter';
import { MobilityConstraintsPort } from './formations/application/ports/mobility-constraints.port';
import { VisibilityConstraintsPort } from './formations/application/ports/visibility-constraints.port';
import { MobilityConstraintsHttpAdapter } from './formations/infrastructure/http/mobility-constraints-http.adapter';
import { VisibilityConstraintsHttpAdapter } from './formations/infrastructure/http/visibility-constraints-http.adapter';
import { TransitionsPort } from './transitions/application/ports/transitions.port';
import { TransitionsHttpAdapter } from './transitions/infrastructure/http/transitions-http.adapter';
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
    TransitionsHttpAdapter,
    OptimizationPreferencesHttpAdapter,
    ProximityConstraintsHttpAdapter,
    MobilityConstraintsHttpAdapter,
    VisibilityConstraintsHttpAdapter,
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
    { provide: TransitionsPort, useExisting: TransitionsHttpAdapter },
    { provide: OptimizationPreferencesPort, useExisting: OptimizationPreferencesHttpAdapter },
    { provide: ProximityConstraintsPort, useExisting: ProximityConstraintsHttpAdapter },
    { provide: MobilityConstraintsPort, useExisting: MobilityConstraintsHttpAdapter },
    { provide: VisibilityConstraintsPort, useExisting: VisibilityConstraintsHttpAdapter },
    { provide: ChoirsPort, useExisting: ChoirsApiService },
    { provide: VocalSectionsPort, useExisting: ChoirVocalSectionsApiService },
    { provide: SingersPort, useExisting: SingersApiService },
    { provide: SingersRosterPort, useExisting: SingersRosterService },
    provideRouter(routes),
    provideClientHydration()
  ]
};
