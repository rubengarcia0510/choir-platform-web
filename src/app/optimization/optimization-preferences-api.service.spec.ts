import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CsrfTokenPort } from '../auth/application/ports/csrf-token.port';
import { AuthHttpAdapter } from '../auth/infrastructure/http/auth-http.adapter';
import { OptimizationPreferencesApiService } from './optimization-preferences-api.service';
import { OptimizationPreferences } from './optimization-preferences.model';

describe('OptimizationPreferencesApiService', () => {
  let service: OptimizationPreferencesApiService;
  let http: HttpTestingController;

  const preferences: OptimizationPreferences = {
    distance: 25,
    crossings: 25,
    compactness: 25,
    sectionContinuity: 25
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthHttpAdapter,
        { provide: CsrfTokenPort, useExisting: AuthHttpAdapter }
      ]
    });

    service = TestBed.inject(OptimizationPreferencesApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads preferences with cookie credentials', () => {
    let result: OptimizationPreferences | undefined;

    service.get(7, 12).subscribe(value => result = value);

    const request = http.expectOne(
      '/api/choirs/7/concerts/12/optimization-preferences'
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush(preferences);

    expect(result).toEqual(preferences);
  });

  it('gets CSRF before updating preferences', () => {
    let result: OptimizationPreferences | undefined;

    service.update(7, 12, preferences).subscribe(value => result = value);

    const csrf = http.expectOne('/api/auth/csrf');
    expect(csrf.request.method).toBe('GET');
    expect(csrf.request.withCredentials).toBe(true);
    csrf.flush({ token: 'csrf-preferences' });

    const request = http.expectOne(
      '/api/choirs/7/concerts/12/optimization-preferences'
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(preferences);
    expect(request.request.headers.get('X-CSRF-TOKEN')).toBe('csrf-preferences');
    expect(request.request.withCredentials).toBe(true);
    request.flush(preferences);

    expect(result).toEqual(preferences);
  });
});
