import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { AuthHttpAdapter } from '../auth/infrastructure/http/auth-http.adapter';
import { CsrfTokenPort } from '../core/security/csrf-token.port';
import { SingersPort } from './application/ports/singers.port';
import { SingersApiService } from './singers-api.service';

import { Singer } from './singer.model';
import { SingersStore } from './singers.store';

describe('SingersStore', () => {
  let store: InstanceType<typeof SingersStore>;
  let http: HttpTestingController;

  const singer: Singer = {
    id: 7,
    choirId: 10,
    displayName: 'Integrante de prueba',
    email: null,
    voicePart: 'Mezzosoprano',
    voiceSectionId: 3,
    mobility: null,
    restrictions: null,
    active: true
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthHttpAdapter,
        { provide: CsrfTokenPort, useExisting: AuthHttpAdapter },
        SingersApiService,
        { provide: SingersPort, useExisting: SingersApiService }
      ]
    });

    store = TestBed.inject(SingersStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('loads and caches singers for a choir', () => {
    store.loadSingers(10);

    const request = http.expectOne('/api/choirs/10/singers');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush([singer]);

    expect(store.singersById()['7']).toEqual(singer);
    expect(store.singerIdsByChoir()['10']).toEqual([7]);
    expect(store.singersByChoir()['10']).toEqual([singer]);
    expect(store.loadedChoirIds()['10']).toBe(true);
    expect(store.loadingByChoir()['10']).toBe(false);

    store.loadSingers(10);
    http.expectNone('/api/choirs/10/singers');
  });

  it('keeps the cache isolated between choirs', () => {
    const otherSinger: Singer = {
      ...singer,
      id: 8,
      choirId: 20,
      displayName: 'Otro integrante'
    };

    store.loadSingers(10);
    store.loadSingers(20);

    http.expectOne('/api/choirs/10/singers').flush([singer]);
    http.expectOne('/api/choirs/20/singers').flush([otherSinger]);

    expect(store.singerIdsByChoir()['10']).toEqual([7]);
    expect(store.singerIdsByChoir()['20']).toEqual([8]);
    expect(store.singersByChoir()['10']).toEqual([singer]);
    expect(store.singersByChoir()['20']).toEqual([otherSinger]);
  });

  it('keeps loading and errors isolated between choirs', () => {
    store.loadSingers(10);
    store.loadSingers(20);

    const request10 = http.expectOne('/api/choirs/10/singers');
    const request20 = http.expectOne('/api/choirs/20/singers');
    request10.flush(
      { message: 'Error de prueba' },
      { status: 503, statusText: 'Service Unavailable' }
    );

    expect(store.loadingByChoir()['10']).toBe(false);
    expect(store.errorsByChoir()['10']).toBeTruthy();
    expect(store.loadingByChoir()['20']).toBe(true);
    expect(store.errorsByChoir()['20']).toBeNull();

    request20.flush([{ ...singer, choirId: 20 }]);

    expect(store.loadingByChoir()['20']).toBe(false);
    expect(store.errorsByChoir()['20']).toBeNull();
    expect(store.errorsByChoir()['10']).toBeTruthy();
  });

  it('does not send duplicate concurrent requests for the same choir', () => {
    store.loadSingers(10);
    store.loadSingers(10);

    const requests = http.match('/api/choirs/10/singers');
    expect(requests.length).toBe(1);

    requests[0].flush([singer]);
  });

  it('does not lose a forced refresh requested during a load', () => {
    store.loadSingers(10);
    const initial = http.expectOne('/api/choirs/10/singers');

    store.loadSingers(10, true);
    const refresh = http.expectOne('/api/choirs/10/singers');

    expect(initial.cancelled).toBe(true);
    refresh.flush([{ ...singer, displayName: 'Actualizado' }]);

    expect(store.singersByChoir()['10'][0].displayName).toBe('Actualizado');
    expect(store.loadingByChoir()['10']).toBe(false);
  });

  it('updates normalized entities when a choir is reloaded', () => {
    store.loadSingers(10);
    http.expectOne('/api/choirs/10/singers').flush([singer]);

    const updatedSinger: Singer = {
      ...singer,
      displayName: 'Nombre actualizado',
      voicePart: 'Contralto'
    };

    store.loadSingers(10, true);
    http.expectOne('/api/choirs/10/singers').flush([updatedSinger]);

    expect(store.singersById()['7']).toEqual(updatedSinger);
    expect(store.singersByChoir()['10']).toEqual([updatedSinger]);
    expect(store.singerIdsByChoir()['10']).toEqual([7]);
  });

  it('removes entities no longer returned by a choir reload', () => {
    store.loadSingers(10);
    http.expectOne('/api/choirs/10/singers').flush([singer]);

    store.loadSingers(10, true);
    http.expectOne('/api/choirs/10/singers').flush([]);

    expect(store.singerIdsByChoir()['10']).toEqual([]);
    expect(store.singersByChoir()['10']).toEqual([]);
    expect(store.singersById()['7']).toBeUndefined();
  });

  it('records a loading error and allows retrying', () => {
    store.loadSingers(10);

    http.expectOne('/api/choirs/10/singers').flush(
      { message: 'Error de prueba' },
      { status: 500, statusText: 'Server Error' }
    );

    expect(store.errorsByChoir()['10']).toBeTruthy();
    expect(store.loadingByChoir()['10']).toBe(false);
    expect(store.loadedChoirIds()['10']).toBeUndefined();

    store.loadSingers(10);
    http.expectOne('/api/choirs/10/singers').flush([singer]);

    expect(store.singersById()['7']).toEqual(singer);
    expect(store.singersByChoir()['10']).toEqual([singer]);
    expect(store.errorsByChoir()['10']).toBeNull();
  });

  it('ignores invalid choir identifiers', () => {
    store.loadSingers(0);
    store.loadSingers(-1);

    http.expectNone((request) => request.url.includes('/singers'));
    expect(store.singersById()).toEqual({});
    expect(store.singerIdsByChoir()).toEqual({});
    expect(store.singersByChoir()).toEqual({});
  });
});
