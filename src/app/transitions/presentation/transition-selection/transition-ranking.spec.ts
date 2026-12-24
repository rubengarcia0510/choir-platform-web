import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { TransitionsPort } from '../../application/ports/transitions.port';
import {
  TransitionAlternativeRankingResult,
  TransitionSummary,
  TransitionVersion
} from '../../domain/transition.model';
import { TransitionSelectionComponent } from './transition-selection.component';

describe('Transition selection and ranking presentation', () => {
  let fixture: ComponentFixture<TransitionSelectionComponent>;
  let component: TransitionSelectionComponent;

  const listTransitions = vi.fn();
  const listVersions = vi.fn();
  const listAlternatives = vi.fn();
  const transition: TransitionSummary = {
    id: 5,
    name: 'Entrada',
    description: null
  };
  const version: TransitionVersion = {
    id: 51,
    transitionId: 5,
    versionNumber: 2,
    fromFormationVersionId: 100,
    toFormationVersionId: 200,
    status: 'PUBLISHED',
    instructions: null,
    createdAt: null,
    publishedAt: null
  };
  const ranking: TransitionAlternativeRankingResult = {
    candidate: {
      alternative: {
        pattern: 'SEQUENTIAL',
        groups: [],
        evaluability: 'EVALUABLE'
      },
      geometryAssessment: {
        pattern: 'SEQUENTIAL',
        metrics: { groupCount: 2, movementCount: 4 },
        preliminaryCrossings: [],
        geometryIssues: [],
        evaluability: 'EVALUABLE'
      },
      artisticAssessment: {
        alternative: {
          pattern: 'SEQUENTIAL',
          groups: [],
          evaluability: 'EVALUABLE'
        },
        criteria: []
      }
    },
    rankingExplanation: {
      mode: 'STRUCTURAL_FALLBACK',
      fallbackReason: 'NO_COMPARABLE_EVALUABLE_METRICS',
      preferences: {
        distance: 40,
        crossings: 20,
        compactness: 20,
        sectionContinuity: 20
      },
      criteria: [{
        criterion: 'DISTANCE',
        configuredWeight: 40,
        evaluability: 'NOT_EVALUABLE',
        reason: 'REAL_TRAJECTORIES_NOT_DEFINED',
        applied: false,
        explanation: 'La métrica no está disponible.'
      }],
      summary: 'Resumen literal enviado por el servidor.'
    }
  };

  function selectChoir(choirId: number | null): void {
    fixture.componentRef.setInput('choirId', choirId);
    fixture.detectChanges();
  }

  function selectConcert(concertId: number | null): void {
    fixture.componentRef.setInput('concertId', concertId);
    fixture.detectChanges();
  }

  function selectTransition(transitionId: number | null): void {
    component.selectTransition({
      target: { value: transitionId === null ? '' : String(transitionId) }
    } as unknown as Event);
    fixture.detectChanges();
  }

  function selectVersion(versionId: number | null): void {
    component.selectTransitionVersion({
      target: { value: versionId === null ? '' : String(versionId) }
    } as unknown as Event);
    fixture.detectChanges();
  }

  function selectRankingContext(): void {
    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);
  }

  beforeEach(async () => {
    listTransitions.mockReset().mockReturnValue(of([transition]));
    listVersions.mockReset().mockReturnValue(of([version]));
    listAlternatives.mockReset().mockReturnValue(of([ranking]));

    await TestBed.configureTestingModule({
      imports: [TransitionSelectionComponent],
      providers: [{
        provide: TransitionsPort,
        useValue: { listTransitions, listVersions, listAlternatives }
      }]
    }).compileComponents();

    fixture = TestBed.createComponent(TransitionSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('muestra el estado vacío cuando el coro no tiene transiciones', () => {
    listTransitions.mockReturnValueOnce(of([]));
    selectChoir(10);
    expect(fixture.nativeElement.textContent)
      .toContain('Este coro no tiene transiciones disponibles.');

    expect(
      fixture.nativeElement.querySelector('select[aria-label="Transición"]')?.disabled
    ).toBe(true);
  });

  it('muestra el estado vacío cuando una transición no tiene versiones', () => {
    listVersions.mockReturnValueOnce(of([]));
    selectChoir(10);
    selectTransition(5);
    expect(fixture.nativeElement.textContent)
      .toContain('Esta transición no tiene versiones disponibles.');
  });

  it('muestra el estado vacío cuando una versión no tiene alternativas', () => {
    selectChoir(10);
    selectConcert(20);
    listAlternatives.mockReturnValueOnce(of([]));
    selectTransition(5);
    selectVersion(51);
    expect(fixture.nativeElement.textContent)
      .toContain('No hay alternativas disponibles para esta versión y este concierto.');
  });

  it('renderiza el snapshot y las explicaciones recibidas del ranking sin recalcularlos', () => {
    selectRankingContext();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Resumen literal enviado por el servidor.');
    expect(text).toContain('Modo de evaluación: STRUCTURAL_FALLBACK');
    expect(text).toContain('Motivo de fallback: NO_COMPARABLE_EVALUABLE_METRICS');
    expect(text).toContain('Distancia: 40');
    expect(text).toContain('Cruces: 20');
    expect(text).toContain('Peso: 40');
    expect(text).toContain('REAL_TRAJECTORIES_NOT_DEFINED');
    expect(text).toContain('La métrica no está disponible.');
  });

  it('limpia errores previos cuando inicia una nueva consulta', () => {
    listAlternatives.mockReturnValueOnce(throwError(() => new Error('failure')));
    selectRankingContext();
    expect(component.transitionsError()).toBe(
      'No se pudieron cargar las alternativas de la transición.'
    );

    listAlternatives.mockReturnValueOnce(of([ranking]));
    selectVersion(51);
    expect(component.transitionsError()).toBeNull();
  });

  it('ignora una respuesta tardía de transiciones de otro coro', () => {
    const previous = new Subject<TransitionSummary[]>();
    const current = new Subject<TransitionSummary[]>();
    listTransitions.mockReturnValueOnce(previous).mockReturnValueOnce(current);

    selectChoir(10);
    selectChoir(11);
    current.next([{ ...transition, id: 6 }]);
    previous.next([transition]);

    expect(component.transitions()).toEqual([{ ...transition, id: 6 }]);
  });

  it('ignora una respuesta tardía de alternativas de una versión anterior', () => {
    const previous = new Subject<TransitionAlternativeRankingResult[]>();
    const current = new Subject<TransitionAlternativeRankingResult[]>();
    listAlternatives.mockReturnValueOnce(previous).mockReturnValueOnce(current);

    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);
    selectVersion(52);
    current.next([ranking]);
    previous.next([]);

    expect(component.selectedTransitionVersionId()).toBe(52);
    expect(component.transitionAlternatives()).toEqual([ranking]);
  });

  it('muestra estado de carga hasta recibir las alternativas', () => {
    const response = new Subject<TransitionAlternativeRankingResult[]>();
    listAlternatives.mockReturnValueOnce(response);

    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);

    expect(component.transitionAlternativesLoading()).toBe(true);
    expect(fixture.nativeElement.textContent)
      .toContain('Cargando versiones o alternativas…');

    response.next([ranking]);
    expect(component.transitionAlternativesLoading()).toBe(false);
  });

  it('no conserva versiones ni alternativas cuando cambia el coro', () => {
    selectRankingContext();
    selectChoir(11);

    expect(component.selectedTransitionId()).toBeNull();
    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(component.transitionVersions()).toEqual([]);
    expect(component.transitionAlternatives()).toEqual([]);
  });

  it('no consulta alternativas si falta el coro', () => {
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);
    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('no consulta alternativas si falta la transición', () => {
    selectChoir(10);
    selectConcert(20);
    selectVersion(51);
    expect(listAlternatives).not.toHaveBeenCalled();
    expect(component.selectedTransitionId()).toBeNull();
  });

  it('no consulta alternativas si falta la versión', () => {
    selectChoir(10);
    selectConcert(20);
    selectTransition(5);

    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('no consulta versiones si falta el coro', () => {
    selectTransition(5);

    expect(listVersions).not.toHaveBeenCalled();
    expect(component.transitionVersions()).toEqual([]);
  });

  it('limpia alternativas al deseleccionar el concierto', () => {
    selectRankingContext();
    expect(component.transitionAlternatives()).toEqual([ranking]);

    selectConcert(null);

    expect(listAlternatives).toHaveBeenCalledTimes(1);
    expect(component.transitionAlternatives()).toEqual([]);
    expect(component.transitionAlternativesLoading()).toBe(false);
  });

  it('muestra un error cuando falla la consulta de transiciones', () => {
    listTransitions.mockReturnValueOnce(throwError(() => new Error('test')));
    selectChoir(10);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las transiciones del coro.');
    expect(fixture.nativeElement.textContent)
      .toContain('No se pudieron cargar las transiciones del coro.');
  });

  it('muestra un error cuando falla la consulta de versiones', () => {
    listVersions.mockReturnValueOnce(throwError(() => new Error('test')));
    selectChoir(10);
    selectTransition(5);
    expect(component.transitionVersionsLoading()).toBe(false);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las versiones de la transición.');
  });

  it('muestra un error cuando falla la consulta de alternativas', () => {
    listAlternatives.mockReturnValueOnce(throwError(() => new Error('test')));
    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las alternativas de la transición.');
    expect(component.transitionAlternativesLoading()).toBe(false);
  });

  it('mantiene el estado de carga de transiciones hasta que responda el puerto', () => {
    const response = new Subject<TransitionSummary[]>();
    listTransitions.mockReturnValueOnce(response);

    selectChoir(10);
    expect(component.transitionsLoading()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Cargando transiciones…');

    response.next([transition]);
    expect(component.transitionsLoading()).toBe(false);
  });

  it('mantiene el estado de carga de versiones hasta que responda el puerto', () => {
    const response = new Subject<TransitionVersion[]>();
    listVersions.mockReturnValueOnce(response);

    selectChoir(10);
    selectTransition(5);

    expect(component.transitionVersionsLoading()).toBe(true);
    response.next([version]);
    expect(component.transitionVersionsLoading()).toBe(false);
  });

  it('limpia el error anterior al iniciar una nueva consulta válida', () => {
    listAlternatives.mockReturnValueOnce(throwError(() => new Error('failure')));
    selectRankingContext();
    expect(component.transitionsError()).not.toBeNull();

    listAlternatives.mockReturnValueOnce(of([ranking]));
    selectVersion(51);
    expect(component.transitionsError()).toBeNull();
    expect(component.transitionAlternatives()).toEqual([ranking]);
  });

  it('no reemplaza el resultado vigente con un error tardío de otra consulta', () => {
    const staleResponse = new Subject<TransitionAlternativeRankingResult[]>();
    const currentResponse = new Subject<TransitionAlternativeRankingResult[]>();
    listAlternatives
      .mockReturnValueOnce(staleResponse)
      .mockReturnValueOnce(currentResponse);

    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);
    selectConcert(21);

    currentResponse.next([ranking]);
    staleResponse.error(new Error('stale failure'));

    expect(component.transitionAlternatives()).toEqual([ranking]);
    expect(component.transitionsError()).toBeNull();
    expect(component.transitionAlternativesLoading()).toBe(false);
  });

  it('conserva el orden de alternativas entregado por el backend', () => {
    const second = {
      ...ranking,
      candidate: {
        ...ranking.candidate,
        alternative: {
          ...ranking.candidate.alternative,
          pattern: 'SIMULTANEOUS'
        }
      }
    };
    listAlternatives.mockReturnValueOnce(of([ranking, second]));

    selectRankingContext();
    fixture.detectChanges();

    const headings = Array.from(
      fixture.nativeElement.querySelectorAll('article.transition-alternative h3') as NodeListOf<Element>
    ).map(heading => heading.textContent?.trim());
    expect(headings).toEqual([
      'Alternativa 1 · SEQUENTIAL',
      'Alternativa 2 · SIMULTANEOUS'
    ]);
  });

  it('actualiza la versión seleccionada y solicita sus alternativas', () => {
    selectRankingContext();
    listAlternatives.mockClear();

    selectVersion(52);

    expect(component.selectedTransitionVersionId()).toBe(52);
    expect(listAlternatives).toHaveBeenCalledWith(10, 5, 52, 20);
  });

  it('ignora versiones tardías cuando cambia el coro', () => {
    const staleResponse = new Subject<TransitionVersion[]>();
    listVersions.mockReturnValueOnce(staleResponse);

    selectChoir(10);
    selectTransition(5);
    selectChoir(11);
    staleResponse.next([version]);

    expect(component.selectedTransitionId()).toBeNull();
    expect(component.transitionVersions()).toEqual([]);
    expect(component.transitionVersionsLoading()).toBe(false);
  });

  it('limpia versiones y alternativas al cambiar de transición', () => {
    selectRankingContext();
    selectTransition(6);

    expect(component.selectedTransitionId()).toBe(6);
    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(component.transitionAlternatives()).toEqual([]);
    expect(listVersions).toHaveBeenLastCalledWith(10, 6);
  });

  it('muestra el aviso cuando hay una versión seleccionada y no hay concierto', () => {
    selectChoir(10);
    selectTransition(5);
    selectVersion(51);

    expect(fixture.nativeElement.textContent)
      .toContain('Elegí un concierto para consultar las alternativas de esta versión.');
    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('limpia alternativas al deseleccionar la versión', () => {
    selectRankingContext();
    expect(component.transitionAlternatives()).toEqual([ranking]);

    listAlternatives.mockClear();
    selectVersion(null);

    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(component.transitionAlternatives()).toEqual([]);
    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('ignora errores tardíos de versiones cuando se cambia de transición', () => {
    const staleResponse = new Subject<TransitionVersion[]>();
    listVersions.mockReturnValueOnce(staleResponse).mockReturnValueOnce(of([]));

    selectChoir(10);
    selectTransition(5);
    selectTransition(6);
    staleResponse.error(new Error('stale failure'));

    expect(component.selectedTransitionId()).toBe(6);
    expect(component.transitionsError()).toBeNull();
    expect(component.transitionVersionsLoading()).toBe(false);
  });

  it('ignora errores tardíos de transiciones de un coro que ya no está seleccionado', () => {
    const staleResponse = new Subject<TransitionSummary[]>();
    listTransitions.mockReturnValueOnce(staleResponse).mockReturnValueOnce(of([]));

    selectChoir(10);
    selectChoir(11);
    staleResponse.error(new Error('stale failure'));

    expect(component.choirId).toBe(11);
    expect(component.transitionsError()).toBeNull();
    expect(component.transitionsLoading()).toBe(false);
  });

  it('limpia el estado de carga de alternativas si se quita el concierto', () => {
    const response = new Subject<TransitionAlternativeRankingResult[]>();
    listAlternatives.mockReturnValueOnce(response);

    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);
    expect(component.transitionAlternativesLoading()).toBe(true);

    selectConcert(null);

    expect(component.transitionAlternativesLoading()).toBe(false);
    expect(component.transitionAlternatives()).toEqual([]);
  });

  it('no consulta alternativas con una selección vacía de versión', () => {
    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    listAlternatives.mockClear();

    selectVersion(null);

    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(listAlternatives).not.toHaveBeenCalled();
  });

  it('no realiza consultas para un identificador de transición inválido', () => {
    selectChoir(10);
    listVersions.mockClear();

    component.selectTransition({
      target: { value: 'not-a-number' }
    } as unknown as Event);

    expect(component.selectedTransitionId()).toBeNull();
    expect(component.transitionVersions()).toEqual([]);
    expect(listVersions).not.toHaveBeenCalled();
  });
});
