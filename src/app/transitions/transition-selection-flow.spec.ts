import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Observable, of, Subject, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { ChoirsPort } from '../choirs/application/ports/choirs.port';
import { ConcertsPort } from '../concerts/public';
import { FormationDraftsService } from '../formations/application/formation-drafts.service';
import { FormationPositionsService } from '../formations/application/formation-positions.service';
import { FormationPositionLocksService } from '../formations/application/formation-position-locks.service';
import { SingersRosterPort } from '../singers/application/ports/singers-roster.port';
import { FormationsPage } from '../pages/formations/formations.page';
import { TransitionsApiService } from './transitions-api.service';
import {
  TransitionAlternativeRankingResult,
  TransitionSummary,
  TransitionVersion
} from './transition.model';

describe('CHOIR-116 - flujo de selección de transiciones', () => {
  let fixture: ComponentFixture<FormationsPage>;
  let component: FormationsPage;

  const currentDirector = signal({
    id: 25,
    displayName: 'Directora de prueba',
    email: 'directora@example.test'
  });
  const listChoirs = vi.fn();
  const listConcerts = vi.fn();
  const listConcertRepertoire = vi.fn();
  const listFormations = vi.fn();
  const createFormation = vi.fn();
  const getDraft = vi.fn();
  const saveDraftPositions = vi.fn();
  const lockPosition = vi.fn();
  const unlockPosition = vi.fn();

  const listTransitions = vi.fn<
    (choirId: number) => Observable<TransitionSummary[]>
  >();
  const listVersions = vi.fn<
    (choirId: number, transitionId: number) => Observable<TransitionVersion[]>
  >();
  const listAlternatives = vi.fn<
    (
      choirId: number,
      transitionId: number,
      versionId: number,
      concertId: number
    ) => Observable<TransitionAlternativeRankingResult[]>
  >();

  const firstTransition: TransitionSummary = {
    id: 5,
    name: 'Entrada al escenario',
    description: 'Ingreso de las voces'
  };
  const secondTransition: TransitionSummary = {
    id: 6,
    name: 'Salida del escenario',
    description: 'Salida de las voces'
  };

  function versionFor(
    transitionId: number,
    id: number
  ): TransitionVersion {
    return {
      id,
      transitionId,
      versionNumber: 1,
      fromFormationVersionId: 100 + transitionId,
      toFormationVersionId: 200 + transitionId,
      status: 'PUBLISHED',
      instructions: `Versión de transición ${transitionId}`,
      createdAt: null,
      publishedAt: null
    };
  }

  const firstVersion = versionFor(5, 51);
  const secondVersion = versionFor(6, 61);

  function rankingResult(summary: string): TransitionAlternativeRankingResult {
    const alternative = {
      pattern: 'SEQUENTIAL',
      groups: [{
        movements: [{ singerId: 7, sequenceNumber: 1 }]
      }],
      evaluability: 'EVALUABLE'
    };

    return {
      candidate: {
        alternative,
        geometryAssessment: {
          pattern: 'SEQUENTIAL',
          metrics: { groupCount: 1, movementCount: 1 },
          preliminaryCrossings: [],
          geometryIssues: [],
          evaluability: 'EVALUABLE'
        },
        artisticAssessment: {
          alternative,
          criteria: []
        }
      },
      rankingExplanation: {
        mode: 'STRUCTURAL',
        fallbackReason: null,
        preferences: {
          distance: 25,
          crossings: 25,
          compactness: 25,
          sectionContinuity: 25
        },
        criteria: [],
        summary
      }
    };
  }

  function selectChoir(choirId: number): void {
    component.selectChoir({
      target: { value: String(choirId) }
    } as unknown as Event);
  }

  function selectConcert(concertId: number | null): void {
    component.selectConcert({
      target: { value: concertId === null ? '' : String(concertId) }
    } as unknown as Event);
  }

  function selectTransition(transitionId: number | null): void {
    component.selectTransition({
      target: { value: transitionId === null ? '' : String(transitionId) }
    } as unknown as Event);
  }

  function selectVersion(versionId: number | null): void {
    component.selectTransitionVersion({
      target: { value: versionId === null ? '' : String(versionId) }
    } as unknown as Event);
  }

  function selectRankingContext(): void {
    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);
  }

  beforeEach(async () => {
    currentDirector.set({
      id: 25,
      displayName: 'Directora de prueba',
      email: 'directora@example.test'
    });
    listChoirs.mockReset().mockReturnValue(of([
      { id: 10, name: 'Coro de prueba', description: null, archived: false },
      { id: 11, name: 'Segundo coro', description: null, archived: false }
    ]));
    listConcerts.mockReset().mockReturnValue(of([]));
    listConcertRepertoire.mockReset().mockReturnValue(of([]));
    listFormations.mockReset().mockReturnValue(of([]));
    createFormation.mockReset();
    getDraft.mockReset();
    saveDraftPositions.mockReset();
    lockPosition.mockReset();
    unlockPosition.mockReset();

    listTransitions.mockReset().mockReturnValue(of([
      firstTransition,
      secondTransition
    ]));
    listVersions.mockReset().mockImplementation(
      (_choirId, transitionId) => of(
        transitionId === 5 ? [firstVersion] : [secondVersion]
      )
    );
    listAlternatives.mockReset().mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [FormationsPage],
      providers: [
        { provide: AuthService, useValue: { currentDirector } },
        { provide: ChoirsPort, useValue: { list: listChoirs } },
        {
          provide: ConcertsPort,
          useValue: { listConcerts, listConcertRepertoire }
        },
        {
          provide: FormationDraftsService,
          useValue: {
            listFormations,
            createFormation,
            getDraft
          }
        },
        {
          provide: FormationPositionsService,
          useValue: { saveDraftPositions }
        },
        {
          provide: FormationPositionLocksService,
          useValue: { lockPosition, unlockPosition }
        },
        {
          provide: TransitionsApiService,
          useValue: { listTransitions, listVersions, listAlternatives }
        },
        {
          provide: SingersRosterPort,
          useValue: {
            watchRoster: () => of({ singers: [], loading: false, error: null }),
            loadRoster: vi.fn(),
            refreshRoster: vi.fn()
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FormationsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('carga las transiciones del coro seleccionado', () => {
    selectChoir(10);

    expect(listTransitions).toHaveBeenCalledWith(10);
    expect(component.transitions()).toEqual([
      firstTransition,
      secondTransition
    ]);
  });

  it('reemplaza las versiones al cambiar a otra transición', () => {
    selectChoir(10);
    selectTransition(5);

    expect(component.transitionVersions()).toEqual([firstVersion]);

    selectTransition(6);

    expect(listVersions).toHaveBeenLastCalledWith(10, 6);
    expect(component.selectedTransitionId()).toBe(6);
    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(component.transitionVersions()).toEqual([secondVersion]);
    expect(component.transitionVersions().every(
      version => version.transitionId === 6
    )).toBe(true);
    expect(component.transitionAlternatives()).toEqual([]);
  });

  it('ignora una respuesta tardía de versiones de la transición anterior', () => {
    const previousResponse = new Subject<TransitionVersion[]>();
    const currentResponse = new Subject<TransitionVersion[]>();

    listVersions
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

    selectChoir(10);
    selectTransition(5);
    selectTransition(6);

    currentResponse.next([secondVersion]);
    previousResponse.next([firstVersion]);

    expect(component.selectedTransitionId()).toBe(6);
    expect(component.transitionVersions()).toEqual([secondVersion]);
  });

  it('vuelve a consultar alternativas cuando cambia el concierto', () => {
    selectRankingContext();
    listAlternatives.mockClear();

    selectConcert(21);

    expect(listAlternatives).toHaveBeenCalledTimes(1);
    expect(listAlternatives).toHaveBeenCalledWith(10, 5, 51, 21);
    expect(component.selectedConcertId()).toBe(21);
  });

  it('ignora una respuesta tardía de alternativas del concierto anterior', () => {
    const previousResponse = new Subject<TransitionAlternativeRankingResult[]>();
    const currentResponse = new Subject<TransitionAlternativeRankingResult[]>();

    listAlternatives
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

    selectRankingContext();
    selectConcert(21);

    const currentResult = rankingResult('Resultado del concierto vigente');
    const staleResult = rankingResult('Resultado del concierto anterior');

    currentResponse.next([currentResult]);
    previousResponse.next([staleResult]);

    expect(component.transitionAlternatives()).toEqual([currentResult]);
    expect(component.transitionAlternatives()[0].rankingExplanation.summary)
      .toBe('Resultado del concierto vigente');
    expect(component.transitionAlternativesLoading()).toBe(false);
  });

  it('descarta una respuesta tardía de versiones al cambiar de coro', () => {
    const pendingVersions = new Subject<TransitionVersion[]>();
    listVersions.mockReturnValue(pendingVersions);

    selectChoir(10);
    selectTransition(5);
    selectChoir(11);

    pendingVersions.next([firstVersion]);

    expect(component.selectedChoirId()).toBe(11);
    expect(component.selectedTransitionId()).toBeNull();
    expect(component.transitionVersions()).toEqual([]);
  });

  it('finaliza la carga y expone el error si falla la consulta de versiones', () => {
    listVersions.mockReturnValue(
      throwError(() => new Error('fallo de prueba'))
    );

    selectChoir(10);
    selectTransition(5);

    expect(component.transitionVersionsLoading()).toBe(false);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las versiones de la transición.');
  });
});
