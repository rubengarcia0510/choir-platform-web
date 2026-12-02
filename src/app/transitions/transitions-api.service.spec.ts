import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TransitionsApiService } from './transitions-api.service';

describe('TransitionsApiService', () => {
  let service: TransitionsApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(TransitionsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lista las transiciones del coro', () => {
    service.listTransitions(10).subscribe();

    const request = http.expectOne('/api/choirs/10/transitions');

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush([]);
  });

  it('lista las versiones de una transición', () => {
    service.listVersions(10, 20).subscribe();

    const request = http.expectOne(
      '/api/choirs/10/transitions/20/versions'
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush([]);
  });

  it('consulta alternativas usando la versión y el concierto seleccionados', () => {
    service.listAlternatives(10, 20, 30, 40).subscribe();

    const request = http.expectOne(
      candidate =>
        candidate.url ===
          '/api/choirs/10/transitions/20/versions/30/alternatives' &&
        candidate.params.get('concertId') === '40'
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush([]);
  });

  it('propaga los errores HTTP al consultar alternativas', () => {
    let errorStatus: number | undefined;

    service.listAlternatives(10, 20, 30, 40).subscribe({
      error: error => {
        errorStatus = error.status;
      }
    });

    const request = http.expectOne(
      candidate =>
        candidate.url ===
          '/api/choirs/10/transitions/20/versions/30/alternatives' &&
        candidate.params.get('concertId') === '40'
    );

    request.flush(null, {
      status: 403,
      statusText: 'Forbidden'
    });

    expect(errorStatus).toBe(403);
  });
});
