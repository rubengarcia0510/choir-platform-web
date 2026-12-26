import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransitionRankingComponent } from './transition-ranking.component';
import { TransitionAlternativeRankingResult } from '../../domain/transition.model';

describe('TransitionRankingComponent', () => {
  let fixture: ComponentFixture<TransitionRankingComponent>;

  const reasons: Record<string, string> = {
    DISTANCE: 'COMMON_TO_ALL_ALTERNATIVES',
    CROSSINGS: 'REAL_TRAJECTORIES_NOT_DEFINED',
    COMPACTNESS: 'FUNCTIONAL_DEFINITION_MISSING',
    SECTION_CONTINUITY: 'SECTION_CONTINUITY_RULE_MISSING'
  };

  const criteria = Object.entries(reasons).map(([criterion, reason]) => ({
    criterion,
    configuredWeight: 25,
    evaluability: 'NOT_EVALUABLE',
    reason,
    applied: false,
    explanation:
      'Criterio no aplicado porque no existe una métrica evaluable y comparable. No se redistribuye su peso.'
  }));

  const result: TransitionAlternativeRankingResult = {
    candidate: {
      alternative: {
        pattern: 'SIMULTANEOUS',
        groups: [],
        evaluability: 'EVALUABLE'
      },
      geometryAssessment: {
        pattern: 'SIMULTANEOUS',
        metrics: {
          groupCount: 2,
          movementCount: 4
        },
        preliminaryCrossings: [],
        geometryIssues: [],
        evaluability: 'EVALUABLE'
      },
      artisticAssessment: {
        alternative: {
          pattern: 'SIMULTANEOUS',
          groups: [],
          evaluability: 'EVALUABLE'
        },
        criteria: Object.entries(reasons).map(([criterion, reason]) => ({
          criterion,
          evaluability: 'NOT_EVALUABLE',
          value: null,
          unit: null,
          reason
        }))
      }
    },
    rankingExplanation: {
      mode: 'STRUCTURAL_FALLBACK',
      fallbackReason: 'NO_COMPARABLE_EVALUABLE_METRICS',
      preferences: {
        distance: 25,
        crossings: 25,
        compactness: 25,
        sectionContinuity: 25
      },
      criteria,
      summary:
        'Se conserva el orden estructural CHOIR-25. Las preferencias artísticas no modificaron el ranking porque no existen métricas evaluables y comparables. No se redistribuyeron pesos ni se calcularon puntuaciones.'
    }
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransitionRankingComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(TransitionRankingComponent);
    fixture.componentRef.setInput('results', [result]);
    fixture.detectChanges();
  });

  it('renderiza la alternativa, el resumen y el modo de fallback del backend', () => {
    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Alternativa 1 · SIMULTANEOUS');
    expect(content).toContain('Se conserva el orden estructural CHOIR-25');
    expect(content).toContain('Modo de evaluación: STRUCTURAL_FALLBACK');
    expect(content).toContain(
      'Motivo de fallback: NO_COMPARABLE_EVALUABLE_METRICS'
    );
  });

  it('renderiza el snapshot de las cuatro preferencias recibidas', () => {
    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Distancia: 25');
    expect(content).toContain('Cruces: 25');
    expect(content).toContain('Compactación: 25');
    expect(content).toContain('Continuidad de secciones: 25');
  });

  it('renderiza las métricas y los cuatro criterios artísticos no evaluables', () => {
    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Grupos: 2 · Movimientos: 4');
    expect(content).toContain('Evaluación artística');

    for (const reason of Object.values(reasons)) {
      expect(content).toContain(reason);
    }

    expect(content).toContain('DISTANCE');
    expect(content).toContain('CROSSINGS');
    expect(content).toContain('COMPACTNESS');
    expect(content).toContain('SECTION_CONTINUITY');
  });

  it('explica los cuatro criterios configurados y confirma que ninguno fue aplicado', () => {
    const items = fixture.nativeElement.querySelectorAll('.ranking-criterion');

    expect(items.length).toBe(4);

    for (const item of Array.from(items) as HTMLElement[]) {
      expect(item.textContent).toContain('Peso: 25');
      expect(item.textContent).toContain('NOT_EVALUABLE');
      expect(item.textContent).toContain('Aplicado: No');
      expect(item.textContent).toContain(
        'Criterio no aplicado porque no existe una métrica evaluable y comparable'
      );
    }
  });

  it('conserva el orden de las alternativas recibido del backend', () => {
    const second: TransitionAlternativeRankingResult = {
      ...result,
      candidate: {
        ...result.candidate,
        alternative: {
          ...result.candidate.alternative,
          pattern: 'SEQUENTIAL'
        }
      }
    };

    fixture.componentRef.setInput('results', [result, second]);
    fixture.detectChanges();

    const headings = Array.from(
      fixture.nativeElement.querySelectorAll('article h3') as NodeListOf<Element>
    ).map(heading => heading.textContent?.trim());

    expect(headings).toEqual([
      'Alternativa 1 · SIMULTANEOUS',
      'Alternativa 2 · SEQUENTIAL'
    ]);
  });

  it('no renderiza alternativas cuando la lista está vacía', () => {
    fixture.componentRef.setInput('results', []);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('article.transition-alternative').length
    ).toBe(0);
  });
});
