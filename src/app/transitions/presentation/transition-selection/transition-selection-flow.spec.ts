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

describe('TransitionSelectionComponent - selection flow', () => {
  let fixture: ComponentFixture<TransitionSelectionComponent>;
  let component: TransitionSelectionComponent;

  const listTransitions = vi.fn();
  const listVersions = vi.fn();
  const listAlternatives = vi.fn();
  const transition: TransitionSummary = {
    id: 5,
    name: 'Entrada al escenario',
    description: 'Ingreso de las voces'
  };
  const otherTransition: TransitionSummary = {
    id: 6,
    name: 'Salida del escenario',
    description: null
  };
  const version: TransitionVersion = {
    id: 51,
    transitionId: 5,
    versionNumber: 1,
    fromFormationVersionId: 100,
    toFormationVersionId: 200,
    status: 'PUBLISHED',
    instructions: null,
    createdAt: null,
    publishedAt: null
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

  beforeEach(async () => {
    listTransitions.mockReset().mockReturnValue(of([transition, otherTransition]));
    listVersions.mockReset().mockReturnValue(of([version]));
    listAlternatives.mockReset().mockReturnValue(of([]));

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

  it('espera el coro seleccionado antes de consultar transiciones', () => {
    expect(listTransitions).not.toHaveBeenCalled();

    selectChoir(10);

    expect(listTransitions).toHaveBeenCalledWith(10);
    expect(component.transitions()).toEqual([transition, otherTransition]);
  });

  it('consulta versiones de la transición seleccionada y limpia la selección dependiente', () => {
    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);

    expect(listVersions).toHaveBeenCalledWith(10, 5);
    expect(listAlternatives).toHaveBeenCalledWith(10, 5, 51, 20);

    selectTransition(6);

    expect(component.selectedTransitionId()).toBe(6);
    expect(component.selectedTransitionVersionId()).toBeNull();
    expect(component.transitionVersions()).toEqual([version]);
    expect(component.transitionAlternatives()).toEqual([]);
    expect(listVersions).toHaveBeenLastCalledWith(10, 6);
  });

  it('vuelve a consultar alternativas al cambiar de concierto', () => {
    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);

    listAlternatives.mockClear();
    selectConcert(21);

    expect(listAlternatives).toHaveBeenCalledOnce();
    expect(listAlternatives).toHaveBeenCalledWith(10, 5, 51, 21);
  });

  it('no consulta alternativas si falta el concierto y conserva el aviso vacío', () => {
    selectChoir(10);
    selectTransition(5);
    selectVersion(51);

    expect(listAlternatives).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent)
      .toContain('Elegí un concierto para consultar las alternativas de esta versión.');
  });

  it('muestra errores de consulta sin depender de un servicio HTTP', () => {
    listVersions.mockReturnValueOnce(throwError(() => new Error('test')));

    selectChoir(10);
    selectTransition(5);

    expect(component.transitionVersionsLoading()).toBe(false);
    expect(component.transitionsError())
      .toBe('No se pudieron cargar las versiones de la transición.');
    expect(fixture.nativeElement.textContent)
      .toContain('No se pudieron cargar las versiones de la transición.');
  });

  it('ignora versiones tardías de la transición anterior', () => {
    const previous = new Subject<TransitionVersion[]>();
    const current = new Subject<TransitionVersion[]>();
    listVersions.mockReturnValueOnce(previous).mockReturnValueOnce(current);

    selectChoir(10);
    selectTransition(5);
    selectTransition(6);

    const currentVersion = { ...version, id: 61, transitionId: 6 };
    current.next([currentVersion]);
    previous.next([version]);

    expect(component.transitionVersions()).toEqual([currentVersion]);
  });

  it('ignora alternativas tardías del concierto anterior', () => {
    const previous = new Subject<TransitionAlternativeRankingResult[]>();
    const current = new Subject<TransitionAlternativeRankingResult[]>();
    listAlternatives.mockReturnValueOnce(previous).mockReturnValueOnce(current);

    selectChoir(10);
    selectConcert(20);
    selectTransition(5);
    selectVersion(51);
    selectConcert(21);

    const currentResult = {} as TransitionAlternativeRankingResult;
    const staleResult = {} as TransitionAlternativeRankingResult;
    current.next([currentResult]);
    previous.next([staleResult]);

    expect(component.transitionAlternatives()).toEqual([currentResult]);
    expect(component.transitionAlternativesLoading()).toBe(false);
  });
});
