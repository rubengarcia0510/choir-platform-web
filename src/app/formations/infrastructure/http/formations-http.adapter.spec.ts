import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { CreateFormationResult, Formation } from '../../domain/formation.model';
import { FormationDraft } from '../../domain/formation-draft.model';
import { FormationsHttpAdapter } from './formations-http.adapter';

describe('FormationsHttpAdapter', () => {
  let service: FormationsHttpAdapter;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(FormationsHttpAdapter);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lista formaciones de una inclusión concreta del repertorio', () => {
    let result: Formation[] | undefined;
    service.listFormations(10, 20, 30).subscribe(formations => {
      result = formations;
    });

    const request = http.expectOne(
      '/api/choirs/10/concerts/20/repertoire/30/formations'
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush([{
      id: 40,
      name: 'Distribución inicial',
      description: null
    }]);
    expect(result).toEqual([{
      id: 40,
      name: 'Distribución inicial',
      description: null
    }]);
  });

  it('crea una formación dentro de la inclusión seleccionada', () => {
    const body = {
      name: 'Distribución inicial',
      description: 'Borrador de prueba'
    };

    let result: CreateFormationResult | undefined;
    service.createFormation(10, 20, 30, body).subscribe(formation => {
      result = formation;
    });

    const request = http.expectOne(
      '/api/choirs/10/concerts/20/repertoire/30/formations'
    );

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual(body);

    request.flush({
      id: 40,
      name: body.name,
      description: body.description,
      draftVersionId: 50,
      versionNumber: 1,
      status: 'DRAFT'
    });
    expect(result).toEqual({
      id: 40,
      name: body.name,
      description: body.description,
      draftVersionId: 50,
      versionNumber: 1,
      status: 'DRAFT'
    });
  });

  it('carga el borrador de la formación', () => {
    let result: FormationDraft | undefined;
    service.getDraft(10, 20, 30, 40).subscribe(draft => {
      result = draft;
    });

    const request = http.expectOne(
      '/api/choirs/10/concerts/20/repertoire/30/formations/40/draft'
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush({
      formationId: 40,
      name: 'Distribución inicial',
      description: null,
      draftVersionId: 50,
      versionNumber: 1,
      status: 'DRAFT',
      notes: null,
      createdAt: null,
      positions: [{
        id: 60,
        singerId: 7,
        singerNameSnapshot: 'Ana',
        voicePartSnapshot: 'Soprano',
        voiceSectionIdSnapshot: 2,
        voiceSectionNameSnapshot: 'Sopranos',
        divisionNumberSnapshot: 1,
        positionLabel: 'Centro',
        x: 25,
        y: 60,
        locked: true
      }]
    });
    expect(result?.positions).toEqual([{
      id: 60,
      singerId: 7,
      singerNameSnapshot: 'Ana',
      voicePartSnapshot: 'Soprano',
      voiceSectionIdSnapshot: 2,
      voiceSectionNameSnapshot: 'Sopranos',
      divisionNumberSnapshot: 1,
      positionLabel: 'Centro',
      x: 25,
      y: 60,
      locked: true
    }]);
  });

  it('guarda las posiciones usando el identificador de versión', () => {
    const body = {
      positions: [
        {
          singerId: 7,
          positionLabel: 'Centro',
          x: 25,
          y: 60
        }
      ]
    };

    let result: FormationDraft | undefined;
    service.saveDraftPositions(
      10, 20, 30, 40, 50, body
    ).subscribe(draft => {
      result = draft;
    });

    const request = http.expectOne(
      '/api/choirs/10/concerts/20/repertoire/30/formations/40/versions/50/positions'
    );

    expect(request.request.method).toBe('PUT');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual(body);

    request.flush({
      formationId: 40,
      name: 'Distribución inicial',
      description: null,
      draftVersionId: 50,
      versionNumber: 1,
      status: 'DRAFT',
      notes: null,
      createdAt: null,
      positions: [
        {
          id: 60,
          singerId: 7,
          singerNameSnapshot: 'Ana',
          voicePartSnapshot: 'Soprano',
          voiceSectionIdSnapshot: null,
          voiceSectionNameSnapshot: null,
          divisionNumberSnapshot: null,
          positionLabel: 'Centro',
          x: 25,
          y: 60,
          locked: false
        }
      ]
    });
    expect(result?.positions[0]).toEqual({
      id: 60,
      singerId: 7,
      singerNameSnapshot: 'Ana',
      voicePartSnapshot: 'Soprano',
      voiceSectionIdSnapshot: null,
      voiceSectionNameSnapshot: null,
      divisionNumberSnapshot: null,
      positionLabel: 'Centro',
      x: 25,
      y: 60,
      locked: false
    });
  });

  it('bloquea una posición usando su positionId y sin body', () => {
    let response: void | undefined;

    service.lockPosition(10, 20, 30, 40, 50, 60).subscribe(value => {
      response = value;
    });

    const request = http.expectOne(
      '/api/choirs/10/concerts/20/repertoire/30/formations/40/versions/50/positions/60/lock'
    );

    expect(request.request.method).toBe('PUT');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toBeNull();

    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(response).toBeNull();
  });

  it('desbloquea una posición usando DELETE y sin body', () => {
    let response: void | undefined;

    service.unlockPosition(10, 20, 30, 40, 50, 60).subscribe(value => {
      response = value;
    });

    const request = http.expectOne(
      '/api/choirs/10/concerts/20/repertoire/30/formations/40/versions/50/positions/60/lock'
    );

    expect(request.request.method).toBe('DELETE');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toBeNull();

    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(response).toBeNull();
  });

  it('propaga errores HTTP de bloqueo y desbloqueo', () => {
    let lockErrorStatus: number | undefined;
    service.lockPosition(10, 20, 30, 40, 50, 60).subscribe({
      error: error => {
        lockErrorStatus = error.status;
      }
    });

    http.expectOne(
      '/api/choirs/10/concerts/20/repertoire/30/formations/40/versions/50/positions/60/lock'
    ).flush(null, { status: 403, statusText: 'Forbidden' });

    let unlockErrorStatus: number | undefined;
    service.unlockPosition(10, 20, 30, 40, 50, 60).subscribe({
      error: error => {
        unlockErrorStatus = error.status;
      }
    });

    http.expectOne(
      '/api/choirs/10/concerts/20/repertoire/30/formations/40/versions/50/positions/60/lock'
    ).flush(null, { status: 409, statusText: 'Conflict' });

    expect(lockErrorStatus).toBe(403);
    expect(unlockErrorStatus).toBe(409);
  });
});
