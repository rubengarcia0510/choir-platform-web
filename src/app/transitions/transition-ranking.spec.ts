import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Observable, of, Subject, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { ChoirsPort } from '../choirs/application/ports/choirs.port';
import { ConcertsPort } from '../concerts/public';
import { FormationDraftsService } from '../formations/application/formation-drafts.service';
import { FormationPositionsService } from '../formations/application/formation-positions.service';
import { FormationPositionLocksService } from '../formations/application/formation-position-locks.service';
import { DEFAULT_OPTIMIZATION_PREFERENCES } from '../optimization/optimization-preferences.model';
import { OptimizationPreferencesApiService } from '../optimization/optimization-preferences-api.service';
import { SingersRosterPort } from '../singers/application/ports/singers-roster.port';
import { FormationsPage } from '../pages/formations/formations.page';
import { TransitionsApiService } from './transitions-api.service';
import {
  TransitionAlternativeRankingResult,
  TransitionSummary,
  TransitionVersion
} from './transition.model';

describe('CHOIR-116 - ranking y explicación de alternativas', () => {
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

  const transition: TransitionSummary = {
    id: 5,
    name: 'Entrada al escenario',
    description: 'Transición de prueba'
  };

  const secondTransition: TransitionSummary = {
    id: 6,
    name: 'Salida del escenario',
    description: 'Segunda transición'
  };

  const version: TransitionVersion = {
    id: 51,
    transitionId: 5,
    versionNumber: 2,
    fromFormationVersionId: 100,
    toFormationVersionId: 200,
    status: 'PUBLISHED',
    instructions: 'Avanzar en orden',
    createdAt: null,
    publishedAt: null
  };

  function rankingResult(
    pattern: string,
    summary: string,
    distanceWeight = 70
  ): TransitionAlternativeRankingResult {
    const alternative = {
      pattern,
      groups: [
        {
          movements: [
            { singerId: 7, sequenceNumber: 1 },
            { singerId: 8, sequenceNumber: 2 }
          ]
        }
      ],
      evaluability: 'EVALUABLE'
    };

    return {
      candidate: {
        alternative,
        geometryAssessment: {
          pattern,
          metrics: {
            groupCount: 1,
            movementCount: 2
          },
          preliminaryCrossings: [],
          geometryIssues: [],
          evaluability: 'EVALUABLE'
        },
        artisticAssessment: {
          alternative,
          criteria: [
            {
              criterion: 'DISTANCE',
              evaluability: 'EVALUABLE',
              value: 12,
              unit: 'cm',
              reason: 'Distancia total de desplazamiento'
            },
            {
              criterion: 'CROSSINGS',
              evaluability: 'EVALUABLE',
              value: 0,
              unit: 'cruces',
              reason: 'No se detectaron cruces'
            }
          ]
        }
      },
      rankingExplanation: {
        mode: 'WEIGHTED',
        fallbackReason: null,
        preferences: {
          distance: distanceWeight,
          crossings: 20,
          compactness: 5,
          sectionContinuity: 5
        },
        criteria: [
          {
            criterion: 'DISTANCE',
            configuredWeight: distanceWeight,
            evaluability: 'EVALUABLE',
            reason: 'Preferencia configurada',
            applied: true,
            explanation: 'La distancia fue considerada'
          },
          {
            criterion: 'CROSSINGS',
            configuredWeight: 20,
            evaluability: 'EVALUABLE',
            reason: null,
            applied: true,
            explanation: 'Se evaluaron los cruces'
          }
        ],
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
      {
        id: 10,
        name: 'Coro de prueba',
        description: null,
        archived: false
      },
      {
        id: 11,
        name: 'Segundo coro',
        description: null,
        archived: false
      }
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
      transition,
      secondTransition
    ]));

    listVersions.mockReset().mockReturnValue(of([version]));
    listAlternatives.mockReset().mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [FormationsPage],
      providers: [
        {
          provide: AuthService,
          useValue: { currentDirector }
        },
        {
          provide: ChoirsPort,
          useValue: { list: listChoirs }
        },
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
          useValue: {
            listTransitions,
            listVersions,
            listAlternatives
          }
        },
        {
          provide: SingersRosterPort,
          useValue: {
            watchRoster: () => of({ singers: [], loading: false, error: null }),
            loadRoster: vi.fn(),
            refreshRoster: vi.fn()
          }
        },
        {
          provide: OptimizationPreferencesApiService,
          useValue: {
            get: vi.fn().mockReturnValue(of(DEFAULT_OPTIMIZATION_PREFERENCES)),
            update: vi.fn().mockReturnValue(of(DEFAULT_OPTIMIZATION_PREFERENCES))
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FormationsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('carga los coros sin seleccionar uno arbitrariamente', () => {
    expect(listChoirs).toHaveBeenCalled();
    expect(component.choirs()).toHaveLength(2);
    expect(component.selectedChoirId()).toBeNull();
    expect(listTransitions).not.toHaveBeenCalled();
  });

  it('consulta las transiciones al seleccionar un coro', () => {
    selectChoir(10);

    expect(component.selectedChoirId()).toBe(10);
    expect(listTransitions).toHaveBeenCalledWith(10);
    expect(component.transitions()).toEqual([
      transition,
      secondTransition
    ]);
    expect(component.transitionsLoading()).toBe(false);
  });

  it('consulta las versiones con el coro y la transición seleccionados', () => {
    selectChoir(10);
    selectTransition(5);

    expect(listVersions).toHaveBeenCalledWith(10, 5);
    expect(component.selectedTransitionId()).toBe(5);
    expect(component.transitionVersions()).toEqual([version]);
    expect(component.transitionVersionsLoading()).toBe(false);
  });

  it('consulta alternativas usando los cuatro identificadores seleccionados', () => {
    selectRankingContext();

    expect(listAlternatives).toHaveBeenCalledWith(10, 5, 51, 20);
    expect(component.selectedChoirId()).toBe(10);
    expect(component.selectedConcertId()).toBe(20);
    expect(component.selectedTransitionId()).toBe(5);
    expect(component.selectedTransitionVersionId()).toBe(51);
    expect(component.transitionAlternativesLoading()).toBe(false);
  });

  it('no consulta versiones si falta el coro', () => {
    selectTransition(5);

    expect(listVersions).not.toHaveBeenCalled();
  });

  it('no consulta alternativas si falta el coro', () => {
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);

    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('no consulta alternativas si falta el concierto', () => {
    selectChoir(10);
    selectTransition(5);
    selectVersion(51);

    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('no consulta alternativas si falta la transición', () => {
    selectChoir(10);
    selectConcert(20);
    selectVersion(51);

    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('no consulta alternativas si falta la versión', () => {
    selectChoir(10);
    selectConcert(20);
    selectTransition(5);

    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('no consulta alternativas al deseleccionar el concierto', () => {
    selectChoir(10);
    selectTransition(5);
    selectVersion(51);

    listAlternatives.mockClear();
    selectConcert(null);

    expect(listAlternatives).not.toHaveBeenCalled();
    expect(component.selectedConcertId()).toBeNull();
    expect(component.transitionAlternatives()).toEqual([]);
  });

  it('muestra el estado vacío cuando el coro no tiene transiciones', () => {
    listTransitions.mockReturnValue(of([]));

    selectChoir(10);
    fixture.detectChanges();

    expect(component.transitions()).toEqual([]);
    expect(fixture.nativeElement.textContent)
      .toContain('Este coro no tiene transiciones disponibles.');

    expect(
      fixture.nativeElement.querySelector(
        'select[aria-label="Transición"]'
      )?.disabled
    ).toBe(true);
  });

  it('muestra el estado vacío cuando una transición no tiene versiones', () => {
    listVersions.mockReturnValue(of([]));

    selectChoir(10);
    selectTransition(5);
    fixture.detectChanges();

    expect(component.transitionVersions()).toEqual([]);
    expect(fixture.nativeElement.textContent)
      .toContain('Esta transición no tiene versiones disponibles.');
  });

  it('muestra el estado vacío cuando una versión no tiene alternativas', () => {
    listAlternatives.mockReturnValue(of([]));

    selectRankingContext();
    fixture.detectChanges();

    expect(component.transitionAlternatives()).toEqual([]);
    expect(fixture.nativeElement.textContent)
      .toContain('No hay alternativas disponibles para esta versión y este concierto.');
  });

  it('muestra el aviso si hay versión seleccionada pero falta el concierto', () => {
    selectChoir(10);
    selectTransition(5);
    selectVersion(51);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Elegí un concierto para consultar las alternativas de esta versión.');
  });

  it('muestra un error cuando falla la consulta de transiciones', () => {
    listTransitions.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    selectChoir(10);
    fixture.detectChanges();

    expect(component.transitionsLoading()).toBe(false);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las transiciones del coro.');
    expect(fixture.nativeElement.textContent)
      .toContain('No se pudieron cargar las transiciones del coro.');
  });

  it('muestra un error cuando falla la consulta de versiones', () => {
    listVersions.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    selectChoir(10);
    selectTransition(5);
    fixture.detectChanges();

    expect(component.transitionVersionsLoading()).toBe(false);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las versiones de la transición.');
  });

  it('muestra un error cuando falla la consulta de alternativas', () => {
    listAlternatives.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    selectRankingContext();
    fixture.detectChanges();

    expect(component.transitionAlternativesLoading()).toBe(false);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las alternativas de la transición.');
    expect(fixture.nativeElement.textContent)
      .toContain('No se pudieron cargar las alternativas de la transición.');
  });

  it('mantiene el estado de carga mientras responde la consulta de alternativas', () => {
    const response = new Subject<TransitionAlternativeRankingResult[]>();
    listAlternatives.mockReturnValue(response);

    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);

    expect(component.transitionAlternativesLoading()).toBe(true);

    response.next([]);
    response.complete();

    expect(component.transitionAlternativesLoading()).toBe(false);
  });

  it('limpia el error anterior al iniciar una nueva consulta de alternativas', () => {
    component.transitionsError.set('Error anterior');

    const response = new Subject<TransitionAlternativeRankingResult[]>();
    listAlternatives.mockReturnValue(response);

    component.selectedChoirId.set(10);
    component.selectedConcertId.set(20);
    component.selectedTransitionId.set(5);
    selectVersion(51);

    expect(component.transitionsError()).toBeNull();
    expect(component.transitionAlternativesLoading()).toBe(true);

    response.next([]);
    response.complete();
  });

  it('conserva el orden de alternativas devuelto por el backend', () => {
    const first = rankingResult('SEQUENTIAL', 'Primera alternativa', 80);
    const second = rankingResult('SIMULTANEOUS', 'Segunda alternativa', 20);

    listAlternatives.mockReturnValue(of([first, second]));

    selectRankingContext();

    expect(component.transitionAlternatives()).toEqual([first, second]);
    expect(component.transitionAlternatives()[0].rankingExplanation.preferences.distance)
      .toBe(80);
    expect(component.transitionAlternatives()[1].rankingExplanation.preferences.distance)
      .toBe(20);
  });

  it('renderiza la geometría y las métricas de cada alternativa', () => {
    const result = rankingResult(
      'SIMULTANEOUS',
      'La alternativa prioriza movimientos simultáneos'
    );

    listAlternatives.mockReturnValue(of([result]));

    selectRankingContext();
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Alternativa 1 · SIMULTANEOUS');
    expect(content).toContain('La alternativa prioriza movimientos simultáneos');
    expect(content).toContain('Geometría');
    expect(content).toContain('Grupos: 1 · Movimientos: 2');
    expect(content).toContain('Evaluabilidad: EVALUABLE');
  });

  it('renderiza los criterios de evaluación artística', () => {
    listAlternatives.mockReturnValue(of([
      rankingResult('SEQUENTIAL', 'Evaluación artística disponible')
    ]));

    selectRankingContext();
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Evaluación artística');
    expect(content).toContain('DISTANCE');
    expect(content).toContain('12');
    expect(content).toContain('Distancia total de desplazamiento');
    expect(content).toContain('CROSSINGS');
    expect(content).toContain('No se detectaron cruces');
  });

  it('renderiza la explicación y los pesos configurados del ranking', () => {
    listAlternatives.mockReturnValue(of([
      rankingResult('SIMULTANEOUS', 'Se priorizó la distancia', 75)
    ]));

    selectRankingContext();
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Explicación del ranking');
    expect(content).toContain('Modo de evaluación: WEIGHTED');
    expect(content).toContain('Peso: 75');
    expect(content).toContain('La distancia fue considerada');
    expect(content).toContain('Se priorizó la distancia');
  });

  it('renderiza el motivo de fallback cuando el backend lo informa', () => {
    const result = rankingResult(
      'SEQUENTIAL',
      'Se utilizó el ranking estructural'
    );

    result.rankingExplanation.mode = 'STRUCTURAL';
    result.rankingExplanation.fallbackReason =
      'Las preferencias no permiten calcular el ranking ponderado.';

    listAlternatives.mockReturnValue(of([result]));

    selectRankingContext();
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Modo de evaluación: STRUCTURAL');
    expect(content).toContain(
      'Motivo de fallback: Las preferencias no permiten calcular el ranking ponderado.'
    );
  });

  it('descarta resultados tardíos de alternativas de un concierto anterior', () => {
    const previousResponse = new Subject<TransitionAlternativeRankingResult[]>();
    const currentResponse = new Subject<TransitionAlternativeRankingResult[]>();

    listAlternatives
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

    component.selectedChoirId.set(10);
    component.selectedTransitionId.set(5);
    component.selectedTransitionVersionId.set(51);

    selectConcert(20);
    selectConcert(21);

    const currentResult = rankingResult('SIMULTANEOUS', 'Concierto actual');
    const previousResult = rankingResult('SEQUENTIAL', 'Concierto anterior');

    currentResponse.next([currentResult]);

    expect(component.transitionAlternatives()).toEqual([currentResult]);

    previousResponse.next([previousResult]);

    expect(component.transitionAlternatives()).toEqual([currentResult]);
    expect(component.selectedConcertId()).toBe(21);
  });

  it('descarta respuestas tardías de versiones de una transición anterior', () => {
    const previousResponse = new Subject<TransitionVersion[]>();
    const currentResponse = new Subject<TransitionVersion[]>();

    listVersions
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

    selectChoir(10);
    selectTransition(5);
    selectTransition(6);

    const currentVersion: TransitionVersion = {
      ...version,
      id: 61,
      transitionId: 6
    };

    currentResponse.next([currentVersion]);
    previousResponse.next([version]);

    expect(component.selectedTransitionId()).toBe(6);
    expect(component.transitionVersions()).toEqual([currentVersion]);
  });

  it('descarta respuestas tardías de alternativas de una versión anterior', () => {
    const previousResponse = new Subject<TransitionAlternativeRankingResult[]>();
    const currentResponse = new Subject<TransitionAlternativeRankingResult[]>();

    listAlternatives
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

    component.selectedChoirId.set(10);
    component.selectedConcertId.set(20);
    component.selectedTransitionId.set(5);

    selectVersion(51);
    selectVersion(52);

    const currentResult = rankingResult('SIMULTANEOUS', 'Versión actual');
    const previousResult = rankingResult('SEQUENTIAL', 'Versión anterior');

    currentResponse.next([currentResult]);
    previousResponse.next([previousResult]);

    expect(component.selectedTransitionVersionId()).toBe(52);
    expect(component.transitionAlternatives()).toEqual([currentResult]);
  });

  it('descarta respuestas tardías de transiciones de un coro anterior', () => {
    const previousResponse = new Subject<TransitionSummary[]>();
    const currentResponse = new Subject<TransitionSummary[]>();

    listTransitions
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

    selectChoir(10);
    selectChoir(11);

    currentResponse.next([secondTransition]);
    previousResponse.next([transition]);

    expect(component.selectedChoirId()).toBe(11);
    expect(component.transitions()).toEqual([secondTransition]);
  });

  it('no reemplaza resultados actuales con un error tardío de otra consulta', () => {
    const previousResponse = new Subject<TransitionAlternativeRankingResult[]>();
    const currentResponse = new Subject<TransitionAlternativeRankingResult[]>();

    listAlternatives
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

    component.selectedChoirId.set(10);
    component.selectedTransitionId.set(5);
    component.selectedTransitionVersionId.set(51);

    selectConcert(20);
    selectConcert(21);

    const currentResult = rankingResult('SIMULTANEOUS', 'Resultado vigente');
    currentResponse.next([currentResult]);

    previousResponse.error(new HttpErrorResponse({ status: 500 }));

    expect(component.transitionAlternatives()).toEqual([currentResult]);
    expect(component.transitionsError()).toBeNull();
    expect(component.transitionAlternativesLoading()).toBe(false);
  });

  it('limpia versiones y alternativas al cambiar la transición', () => {
    component.selectedChoirId.set(10);
    component.selectedTransitionVersionId.set(51);
    component.transitionVersions.set([version]);
    component.transitionAlternatives.set([
      rankingResult('SIMULTANEOUS', 'Resultado anterior')
    ]);

    selectTransition(6);

    expect(component.selectedTransitionId()).toBe(6);
    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(component.transitionVersions()).toEqual([version]);
    expect(component.transitionAlternatives()).toEqual([]);
  });

  it('limpia las alternativas al cambiar la versión', () => {
    component.selectedChoirId.set(10);
    component.selectedConcertId.set(20);
    component.selectedTransitionId.set(5);
    component.transitionAlternatives.set([
      rankingResult('SIMULTANEOUS', 'Resultado anterior')
    ]);

    selectVersion(52);

    expect(component.selectedTransitionVersionId()).toBe(52);
    expect(component.transitionAlternatives()).toEqual([]);
  });

  it('limpia el contexto de ranking al cambiar el coro', () => {
    selectRankingContext();

    selectChoir(11);

    expect(component.selectedChoirId()).toBe(11);
    expect(component.selectedConcertId()).toBeNull();
    expect(component.selectedTransitionId()).toBeNull();
    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(component.transitionVersions()).toEqual([]);
    expect(component.transitionAlternatives()).toEqual([]);
  });
});
