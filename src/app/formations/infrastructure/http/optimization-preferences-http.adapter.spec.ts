import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { CsrfTokenPort } from '../../../core/security/csrf-token.port';
import { OptimizationPreferencesHttpAdapter } from './optimization-preferences-http.adapter';
import { OptimizationPreferences } from '../../../optimization/optimization-preferences.model';

describe('OptimizationPreferencesHttpAdapter', () => {
  let adapter: OptimizationPreferencesHttpAdapter;
  let http: HttpTestingController;
  const getCsrfToken = vi.fn();

  const preferences: OptimizationPreferences = {
    distance: 25,
    crossings: 25,
    compactness: 25,
    sectionContinuity: 25
  };

  beforeEach(() => {
    getCsrfToken.mockReset().mockReturnValue(of('csrf-preferences'));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: CsrfTokenPort,
          useValue: { getCsrfToken }
        }
      ]
    });

    adapter = TestBed.inject(OptimizationPreferencesHttpAdapter);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads preferences with cookie credentials', () => {
    let result: OptimizationPreferences | undefined;

    adapter.get(7, 12).subscribe(value => result = value);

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

    adapter.update(7, 12, preferences).subscribe(value => result = value);

    expect(getCsrfToken).toHaveBeenCalledOnce();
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
