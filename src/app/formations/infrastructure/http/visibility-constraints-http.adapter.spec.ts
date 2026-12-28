import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { VisibilityConstraintsHttpAdapter } from './visibility-constraints-http.adapter';

describe('VisibilityConstraintsHttpAdapter', () => {
  let adapter: VisibilityConstraintsHttpAdapter;
  let http: HttpTestingController;
  const baseUrl = '/api/choirs/3/concerts/7/repertoire/11/formations/19/visibility-constraints';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        VisibilityConstraintsHttpAdapter,
      ],
    });
    adapter = TestBed.inject(VisibilityConstraintsHttpAdapter);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets, creates, updates, and deletes visibility constraints with the CHOIR-86 contract', () => {
    let listed: unknown;
    adapter.list(3, 7, 11, 19).subscribe((value) => (listed = value));
    const listRequest = http.expectOne(baseUrl);
    expect(listRequest.request.method).toBe('GET');
    expect(listRequest.request.withCredentials).toBe(true);
    listRequest.flush([
      {
        id: 7,
        formationId: 19,
        protectedSingerId: 14,
        active: true,
        createdAt: '2026-12-27T10:00:00',
      },
    ]);
    expect(listed).toEqual([
      {
        id: 7,
        formationId: 19,
        protectedSingerId: 14,
        active: true,
        createdAt: '2026-12-27T10:00:00',
      },
    ]);

    adapter.create(3, 7, 11, 19, { protectedSingerId: 14 }).subscribe();
    const createRequest = http.expectOne(baseUrl);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.withCredentials).toBe(true);
    expect(createRequest.request.body).toEqual({ protectedSingerId: 14 });
    createRequest.flush({
      id: 8,
      formationId: 19,
      protectedSingerId: 14,
      active: true,
      createdAt: '2026-12-27T10:01:00',
    });

    adapter.update(3, 7, 11, 19, 8, { active: false }).subscribe();
    const updateRequest = http.expectOne(`${baseUrl}/8`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.withCredentials).toBe(true);
    expect(updateRequest.request.body).toEqual({ active: false });
    updateRequest.flush({
      id: 8,
      formationId: 19,
      protectedSingerId: 14,
      active: false,
      createdAt: '2026-12-27T10:01:00',
    });

    adapter.delete(3, 7, 11, 19, 8).subscribe();
    const deleteRequest = http.expectOne(`${baseUrl}/8`);
    expect(deleteRequest.request.method).toBe('DELETE');
    expect(deleteRequest.request.withCredentials).toBe(true);
    deleteRequest.flush(null, { status: 204, statusText: 'No Content' });
  });
});
