import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Concert } from '../../domain/concert.model';
import { ConcertRepertoireEntry } from '../../domain/concert-repertoire-entry.model';
import { ConcertsHttpAdapter } from './concerts-http.adapter';

describe('ConcertsHttpAdapter', () => {
  let adapter: ConcertsHttpAdapter;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ConcertsHttpAdapter
      ]
    });

    adapter = TestBed.inject(ConcertsHttpAdapter);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta conciertos del coro y mapea el DTO al modelo de dominio', () => {
    let result: Concert[] | undefined;
    adapter.listConcerts(10).subscribe(concerts => {
      result = concerts;
    });

    const request = http.expectOne('/api/choirs/10/concerts');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush([{
      id: 20,
      choirId: 10,
      title: 'Concierto de prueba',
      concertDate: '2026-11-15',
      venue: null,
      status: 'PLANNED'
    }]);

    expect(result).toEqual([{
      id: 20,
      choirId: 10,
      title: 'Concierto de prueba',
      concertDate: '2026-11-15',
      venue: null,
      status: 'PLANNED'
    }]);
  });

  it('consulta el repertorio del concierto y mapea sus entradas de dominio', () => {
    let result: ConcertRepertoireEntry[] | undefined;
    adapter.listConcertRepertoire(10, 20).subscribe(entries => {
      result = entries;
    });

    const request = http.expectOne(
      '/api/choirs/10/concerts/20/repertoire'
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush([{
      concertId: 20,
      repertoireItemId: 30,
      orderIndex: 1,
      durationMinutes: 4,
      stageRequirements: null,
      title: 'Obra de prueba',
      composer: 'Compositor',
      arranger: null
    }]);

    expect(result).toEqual([{
      concertId: 20,
      repertoireItemId: 30,
      orderIndex: 1,
      durationMinutes: 4,
      stageRequirements: null,
      title: 'Obra de prueba',
      composer: 'Compositor',
      arranger: null
    }]);
  });

  it('propaga los errores HTTP de ambas consultas sin ocultar su estado', () => {
    let concertsErrorStatus: number | undefined;
    adapter.listConcerts(10).subscribe({
      error: error => {
        concertsErrorStatus = error.status;
      }
    });

    http.expectOne('/api/choirs/10/concerts').flush(
      { message: 'Unavailable' },
      { status: 503, statusText: 'Service Unavailable' }
    );

    let repertoireErrorStatus: number | undefined;
    adapter.listConcertRepertoire(10, 20).subscribe({
      error: error => {
        repertoireErrorStatus = error.status;
      }
    });

    http.expectOne('/api/choirs/10/concerts/20/repertoire').flush(
      { message: 'Unavailable' },
      { status: 502, statusText: 'Bad Gateway' }
    );

    expect(concertsErrorStatus).toBe(503);
    expect(repertoireErrorStatus).toBe(502);
  });
});
