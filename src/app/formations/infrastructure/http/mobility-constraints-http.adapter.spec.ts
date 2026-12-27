import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { MobilityConstraintsHttpAdapter } from './mobility-constraints-http.adapter';

describe('MobilityConstraintsHttpAdapter', () => {
  let adapter: MobilityConstraintsHttpAdapter;
  let http: HttpTestingController;
  const baseUrl = '/api/choirs/3/concerts/7/repertoire/11/formations/19/constraints/physical';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), MobilityConstraintsHttpAdapter],
    });
    adapter = TestBed.inject(MobilityConstraintsHttpAdapter);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets, creates, updates, and deletes mobility constraints with the CHOIR-86 contract', () => {
    let listed: unknown;
    adapter.list(3, 7, 11, 19).subscribe((value) => (listed = value));
    const listRequest = http.expectOne(baseUrl);
    expect(listRequest.request.method).toBe('GET');
    expect(listRequest.request.withCredentials).toBe(true);
    listRequest.flush([
      {
        id: 4,
        formationId: 19,
        singerId: 10,
        minX: 10,
        maxX: 80,
        minY: 20,
        maxY: 90,
        active: true,
        createdAt: '2026-12-27T10:00:00',
      },
    ]);
    expect(listed).toEqual([
      {
        id: 4,
        formationId: 19,
        singerId: 10,
        minX: 10,
        maxX: 80,
        minY: 20,
        maxY: 90,
        active: true,
        createdAt: '2026-12-27T10:00:00',
      },
    ]);

    adapter
      .create(3, 7, 11, 19, {
        singerId: 10,
        minX: 10,
        maxX: 80,
        minY: 20,
        maxY: 90,
      })
      .subscribe();
    const createRequest = http.expectOne(`${baseUrl}/mobility`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.withCredentials).toBe(true);
    expect(createRequest.request.body).toEqual({
      singerId: 10,
      minX: 10,
      maxX: 80,
      minY: 20,
      maxY: 90,
    });
    createRequest.flush({
      id: 5,
      formationId: 19,
      singerId: 10,
      minX: 10,
      maxX: 80,
      minY: 20,
      maxY: 90,
      active: true,
      createdAt: '2026-12-27T10:01:00',
    });

    adapter
      .update(3, 7, 11, 19, 5, {
        minX: 15,
        maxX: 75,
        minY: 25,
        maxY: 85,
        active: true,
      })
      .subscribe();
    const updateRequest = http.expectOne(`${baseUrl}/5`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.withCredentials).toBe(true);
    expect(updateRequest.request.body).toEqual({
      minX: 15,
      maxX: 75,
      minY: 25,
      maxY: 85,
      active: true,
    });
    updateRequest.flush({
      id: 5,
      formationId: 19,
      singerId: 10,
      minX: 15,
      maxX: 75,
      minY: 25,
      maxY: 85,
      active: true,
      createdAt: '2026-12-27T10:01:00',
    });

    adapter.delete(3, 7, 11, 19, 5).subscribe();
    const deleteRequest = http.expectOne(`${baseUrl}/5`);
    expect(deleteRequest.request.method).toBe('DELETE');
    expect(deleteRequest.request.withCredentials).toBe(true);
    deleteRequest.flush(null, { status: 204, statusText: 'No Content' });
  });
});
