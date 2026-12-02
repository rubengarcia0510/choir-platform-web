import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { ChoirsApiService } from '../choirs/choirs-api.service';
import { FormationsPage } from '../pages';
import { FormationDraftsApiService } from '../formations/formation-drafts-api.service';
import { SingersStore } from '../singers/singers.store';
import { TransitionsApiService } from './transitions-api.service';
import {
  TransitionAlternativeRankingResult,
  TransitionSummary,
  TransitionVersion
} from './transition.model';

describe('CHOIR-116 - ranking y explicación de alternativas de transición', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<FormationsPage>>;
  let component: FormationsPage;

  const currentDirector = signal({
    id: 25,
    displayName: 'Directora de prueba',
    email: 'directora@example.test'
  });

  const singersByChoir = signal<Record<string, never[]>>({});
  const loadingByChoir = signal<Record<string, boolean>>({});
  const errorsByChoir = signal<Record<string, string | null>>({});

  const listTransitions = vi.fn<(choirId: number) => Observable<TransitionSummary[]>>();
  const listVersions = vi.fn<(choirId: number, transitionId: number) => Observable<TransitionVersion[]>>();
  const listAlternatives = vi.fn((
    choirId: number,
    transitionId: number,
    versionId: number,
    concertId: number
  ): Observable<TransitionAlternativeRankingResult[]> => of([]));

  const listConcerts = vi.fn(() => of([]));
  const listConcertRepertoire = vi.fn(() => of([]));
  const listFormations = vi.fn(() => of([]));
  const createFormation = vi.fn();
  const getDraft = vi.fn();
  const saveDraftPositions = vi.fn();
  const lockPosition = vi.fn();
  const unlockPosition = vi.fn();

  const transition: TransitionSummary = {
    id: 5,
    name: 'Entrada al escenario',
    description: 'Transición de prueba'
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
    configuredWeight = 70
  ): TransitionAlternativeRankingResult {
    return {
      candidate: {
        alternative: {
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
        },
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
          alternative: {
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
          },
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
          distance: configuredWeight,
          crossings: 20,
          compactness: 5,
          sectionContinuity: 5
        },
        criteria: [
          {
            criterion: 'DISTANCE',
            configuredWeight,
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

  function selectConcert(concertId: number): void {
    component.selectConcert({
      target: { value: String(concertId) }
    } as unknown as Event);
  }

  function selectTransition(transitionId: number): void {
    component.selectTransition({
      target: { value: String(transitionId) }
    } as unknown as Event);
  }

  function selectVersion(versionId: number): void {
    component.selectTransitionVersion({
      target: { value: String(versionId) }
    } as unknown as Event);
  }

  beforeEach(async () => {
    currentDirector.set({
      id: 25,
      displayName: 'Directora de prueba',
      email: 'directora@example.test'
    });

    singersByChoir.set({});
    loadingByChoir.set({});
    errorsByChoir.set({});

    listTransitions.mockReset().mockReturnValue(of([transition]));
    listVersions.mockReset().mockReturnValue(of([version]));
    listAlternatives.mockReset().mockReturnValue(of([]));

    listConcerts.mockReset().mockReturnValue(of([]));
    listConcertRepertoire.mockReset().mockReturnValue(of([]));
    listFormations.mockReset().mockReturnValue(of([]));
    createFormation.mockReset();
    getDraft.mockReset();
    saveDraftPositions.mockReset();
    lockPosition.mockReset();
    unlockPosition.mockReset();

    await TestBed.configureTestingModule({
      imports: [FormationsPage],
      providers: [
        {
          provide: TransitionsApiService,
          useValue: {
            listTransitions,
            listVersions,
            listAlternatives
          }
        },
        {
          provide: AuthService,
          useValue: { currentDirector }
        },
        {
          provide: FormationDraftsApiService,
          useValue: {
            listConcerts,
            listConcertRepertoire,
            listFormations,
            createFormation,
            getDraft,
            saveDraftPositions,
            lockPosition,
            unlockPosition
          }
        },
        {
          provide: ChoirsApiService,
          useValue: {
            list: () => of([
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
            ])
          }
        },
        {
          provide: SingersStore,
          useValue: {
            singersByChoir,
            loadingByChoir,
            errorsByChoir,
            loadSingers: vi.fn()
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FormationsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.selectedChoirId.set(10);
    component.transitions.set([transition]);
    component.selectedConcertId.set(20);
  });

  it('consulta las transiciones del coro seleccionado', () => {
    component.selectChoir({
      target: { value: '10' }
    } as unknown as Event);

    expect(listTransitions).toHaveBeenCalledWith(10);
    expect(component.transitions()).toEqual([transition]);
    expect(component.transitionsLoading()).toBe(false);
  });

  it('consulta las versiones con el coro y la transición seleccionados', () => {
    selectTransition(5);

    expect(listVersions).toHaveBeenCalledWith(10, 5);
    expect(component.transitionVersions()).toEqual([version]);
    expect(component.transitionVersionsLoading()).toBe(false);
    expect(component.selectedTransitionId()).toBe(5);
  });

  it('consulta las alternativas con coro, transición, versión y concierto', () => {
    selectTransition(5);
    selectVersion(51);

    expect(listAlternatives).toHaveBeenCalledWith(10, 5, 51, 20);
    expect(component.transitionAlternativesLoading()).toBe(false);
  });

  it('muestra el estado vacío cuando el coro no tiene transiciones', () => {
    component.transitions.set([]);
    component.transitionsLoading.set(false);
    fixture.detectChanges();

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

    selectTransition(5);
    fixture.detectChanges();

    expect(component.transitionVersions()).toEqual([]);
    expect(fixture.nativeElement.textContent)
      .toContain('Esta transición no tiene versiones disponibles.');
  });

  it('muestra el estado vacío cuando una versión no tiene alternativas', () => {
    listAlternatives.mockReturnValue(of([]));

    selectTransition(5);
    selectVersion(51);
    fixture.detectChanges();

    expect(component.transitionAlternatives()).toEqual([]);
    expect(fixture.nativeElement.textContent)
      .toContain('No hay alternativas disponibles para esta versión y este concierto.');
  });

  it('muestra el error cuando falla la consulta de transiciones', () => {
    listTransitions.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    component.loadChoirs();
    fixture.detectChanges();

    expect(component.transitionsLoading()).toBe(false);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las transiciones del coro.');
  });

  it('muestra el error cuando falla la consulta de versiones', () => {
    listVersions.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    selectTransition(5);
    fixture.detectChanges();

    expect(component.transitionVersionsLoading()).toBe(false);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las versiones de la transición.');
  });

  it('muestra el error cuando falla la consulta de alternativas', () => {
    listAlternatives.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    selectTransition(5);
    selectVersion(51);
    fixture.detectChanges();

    expect(component.transitionAlternativesLoading()).toBe(false);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las alternativas de la transición.');
  });

  it('mantiene el orden de alternativas recibido del backend', () => {
    const backendResults = [
      rankingResult('SEQUENTIAL', 'Segunda alternativa'),
      rankingResult('SIMULTANEOUS', 'Primera alternativa')
    ];

    listAlternatives.mockReturnValue(of(backendResults));

    selectTransition(5);
    selectVersion(51);

    expect(component.transitionAlternatives()).toEqual(backendResults);
    expect(component.transitionAlternatives()[0].candidate.alternative.pattern)
      .toBe('SEQUENTIAL');
    expect(component.transitionAlternatives()[1].candidate.alternative.pattern)
      .toBe('SIMULTANEOUS');
  });

  it('presenta los datos de geometría y evaluación artística recibidos', () => {
    const result = rankingResult(
      'SIMULTANEOUS',
      'Alternativa con menor desplazamiento'
    );

    listAlternatives.mockReturnValue(of([result]));

    selectTransition(5);
    selectVersion(51);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Geometría');
    expect(content).toContain('Grupos: 1');
    expect(content).toContain('Movimientos: 2');
    expect(content).toContain('Evaluación artística');
    expect(content).toContain('DISTANCE');
    expect(content).toContain('12');
    expect(content).toContain('Distancia total de desplazamiento');
  });

  it('presenta el resumen, el modo y los criterios de explicación del ranking', () => {
    const result = rankingResult(
      'SIMULTANEOUS',
      'La alternativa prioriza desplazamientos cortos'
    );

    listAlternatives.mockReturnValue(of([result]));

    selectTransition(5);
    selectVersion(51);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('La alternativa prioriza desplazamientos cortos');
    expect(content).toContain('WEIGHTED');
    expect(content).toContain('Explicación del ranking');
    expect(content).toContain('DISTANCE');
    expect(content).toContain('Peso: 70');
    expect(content).toContain('La distancia fue considerada');
  });

  it('presenta el motivo de fallback cuando el backend lo informa', () => {
    const result = rankingResult(
      'SEQUENTIAL',
      'Orden estructural de alternativas'
    );

    result.rankingExplanation.mode = 'STRUCTURAL_FALLBACK';
    result.rankingExplanation.fallbackReason =
      'NO_COMPARABLE_EVALUABLE_METRICS';

    listAlternatives.mockReturnValue(of([result]));

    selectTransition(5);
    selectVersion(51);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('STRUCTURAL_FALLBACK');
    expect(content).toContain('Motivo de fallback');
    expect(content).toContain('NO_COMPARABLE_EVALUABLE_METRICS');
  });

  it('presenta incidencias geométricas y cruces preliminares cuando existen', () => {
    const result = rankingResult(
      'SIMULTANEOUS',
      'Alternativa con incidencias'
    );

    result.candidate.geometryAssessment.preliminaryCrossings = [
      {
        firstSingerId: 7,
        secondSingerId: 8,
        temporalConflictStatus: 'POSSIBLE'
      }
    ];

    result.candidate.geometryAssessment.geometryIssues = [
      {
        code: 'OUT_OF_STAGE',
        stage: 'DESTINATION',
        singerId: 7
      }
    ];

    listAlternatives.mockReturnValue(of([result]));

    selectTransition(5);
    selectVersion(51);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Cruces preliminares: 1');
    expect(content).toContain('Incidencia geométrica: OUT_OF_STAGE');
    expect(content).toContain('DESTINATION');
    expect(content).toContain('Cantante: 7');
  });

  it('no calcula ni altera los pesos ni el orden recibido del backend', () => {
    const first = rankingResult('SEQUENTIAL', 'Resultado A', 80);
    const second = rankingResult('SIMULTANEOUS', 'Resultado B', 20);

    listAlternatives.mockReturnValue(of([first, second]));

    selectTransition(5);
    selectVersion(51);

    const results = component.transitionAlternatives();

    expect(results).toEqual([first, second]);
    expect(results[0].rankingExplanation.preferences.distance).toBe(80);
    expect(results[1].rankingExplanation.preferences.distance).toBe(20);
  });

  it('descarta la respuesta de alternativas de un concierto anterior', () => {
    const previousResponse = new Subject<TransitionAlternativeRankingResult[]>();
    const currentResponse = new Subject<TransitionAlternativeRankingResult[]>();

    listAlternatives
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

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

  it('descarta la respuesta de versiones de una transición anterior', () => {
    const previousResponse = new Subject<TransitionVersion[]>();
    const currentResponse = new Subject<TransitionVersion[]>();

    listVersions
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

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

  it('descarta la respuesta de alternativas de una versión anterior', () => {
    const previousResponse = new Subject<TransitionAlternativeRankingResult[]>();
    const currentResponse = new Subject<TransitionAlternativeRankingResult[]>();

    listAlternatives
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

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

  it('descarta los resultados tardíos cuando cambia el coro', () => {
    const previousResponse = new Subject<TransitionAlternativeRankingResult[]>();

    listAlternatives.mockReturnValue(previousResponse);

    component.selectedTransitionId.set(5);
    component.selectedTransitionVersionId.set(51);

    selectConcert(20);

    component.selectedChoirId.set(11);
    component.transitionAlternatives.set([]);

    previousResponse.next([
      rankingResult('SEQUENTIAL', 'Resultado del coro anterior')
    ]);

    expect(component.selectedChoirId()).toBe(11);
    expect(component.transitionAlternatives()).toEqual([]);
  });

  it('limpia versiones y alternativas al cambiar la transición', () => {
    component.selectedTransitionVersionId.set(51);
    component.transitionVersions.set([version]);
    component.transitionAlternatives.set([
      rankingResult('SIMULTANEOUS', 'Resultado anterior')
    ]);

    selectTransition(6);

    expect(component.selectedTransitionId()).toBe(6);
    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(component.transitionAlternatives()).toEqual([]);
    expect(component.transitionVersions()).toEqual([version]);
  });

  it('limpia las alternativas al cambiar la versión', () => {
    component.selectedTransitionId.set(5);
    component.selectedTransitionVersionId.set(51);
    component.transitionAlternatives.set([
      rankingResult('SIMULTANEOUS', 'Resultado anterior')
    ]);

    selectVersion(52);

    expect(component.selectedTransitionVersionId()).toBe(52);
    expect(component.transitionAlternatives()).toEqual([]);
  });

  it('no consulta alternativas si falta alguno de los identificadores requeridos', () => {
    component.selectedChoirId.set(null);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);

    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('no consulta alternativas si no hay concierto seleccionado', () => {
    component.selectedConcertId.set(null);
    component.selectedTransitionId.set(5);

    selectVersion(51);

    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('mantiene el estado de carga mientras la consulta no responde', () => {
    const response = new Subject<TransitionAlternativeRankingResult[]>();
    listAlternatives.mockReturnValue(response);

    component.selectedTransitionId.set(5);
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

    component.selectedTransitionId.set(5);
    selectVersion(51);

    expect(component.transitionsError()).toBeNull();
    expect(component.transitionAlternativesLoading()).toBe(true);

    response.next([]);
    response.complete();
  });

  it('no reemplaza resultados actuales con un error tardío de una consulta anterior', () => {
    const previousResponse = new Subject<TransitionAlternativeRankingResult[]>();
    const currentResponse = new Subject<TransitionAlternativeRankingResult[]>();

    listAlternatives
      .mockReturnValueOnce(previousResponse)
      .mockReturnValueOnce(currentResponse);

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
});
