import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ProximityConstraintsHttpAdapter } from './proximity-constraints-http.adapter';

describe('ProximityConstraintsHttpAdapter', () => {
  let adapter: ProximityConstraintsHttpAdapter;
  let httpMock: HttpTestingController;

  const baseUrl = '/api/choirs/3/concerts/7/repertoire/11/formations/19/proximity-constraints';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ProximityConstraintsHttpAdapter],
    });

    adapter = TestBed.inject(ProximityConstraintsHttpAdapter);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('lists proximity constraints for the selected formation', () => {
    let result: unknown;

    adapter.list(3, 7, 11, 19).subscribe((constraints) => {
      result = constraints;
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush([
      {
        id: 1,
        formationId: 19,
        singerOneId: 10,
        singerTwoId: 14,
        maxDistance: 12.5,
        active: true,
        createdAt: '2026-12-26T10:00:00',
      },
    ]);

    expect(result).toEqual([
      {
        id: 1,
        formationId: 19,
        singerOneId: 10,
        singerTwoId: 14,
        maxDistance: 12.5,
        active: true,
        createdAt: '2026-12-26T10:00:00',
      },
    ]);
  });

  it('creates a proximity constraint with singerOneId, singerTwoId, and maxDistance', () => {
    let result: unknown;

    adapter
      .create(3, 7, 11, 19, {
        singerOneId: 10,
        singerTwoId: 14,
        maxDistance: 8.5,
      })
      .subscribe((constraint) => {
        result = constraint;
      });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({
      singerOneId: 10,
      singerTwoId: 14,
      maxDistance: 8.5,
    });
    req.flush({
      id: 5,
      formationId: 19,
      singerOneId: 10,
      singerTwoId: 14,
      maxDistance: 8.5,
      active: true,
      createdAt: '2026-12-26T10:05:00',
    });

    expect(result).toEqual({
      id: 5,
      formationId: 19,
      singerOneId: 10,
      singerTwoId: 14,
      maxDistance: 8.5,
      active: true,
      createdAt: '2026-12-26T10:05:00',
    });
  });

  it('updates a proximity constraint maxDistance and active flag', () => {
    let result: unknown;

    adapter
      .update(3, 7, 11, 19, 5, {
        maxDistance: 15,
        active: false,
      })
      .subscribe((constraint) => {
        result = constraint;
      });

    const req = httpMock.expectOne(`${baseUrl}/5`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({
      maxDistance: 15,
      active: false,
    });
    req.flush({
      id: 5,
      formationId: 19,
      singerOneId: 10,
      singerTwoId: 14,
      maxDistance: 15,
      active: false,
      createdAt: '2026-12-26T10:05:00',
    });

    expect(result).toEqual({
      id: 5,
      formationId: 19,
      singerOneId: 10,
      singerTwoId: 14,
      maxDistance: 15,
      active: false,
      createdAt: '2026-12-26T10:05:00',
    });
  });

  it('deletes a proximity constraint', () => {
    let completed = false;

    adapter.delete(3, 7, 11, 19, 5).subscribe({
      complete: () => {
        completed = true;
      },
    });

    const req = httpMock.expectOne(`${baseUrl}/5`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.withCredentials).toBe(true);
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(completed).toBe(true);
  });
});
