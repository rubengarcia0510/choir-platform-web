import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { TransitionsPort } from './ports/transitions.port';
import { ListTransitionAlternativesUseCase } from './list-transition-alternatives.use-case';
import { ListTransitionVersionsUseCase } from './list-transition-versions.use-case';
import { ListTransitionsUseCase } from './list-transitions.use-case';

describe('Transitions use cases', () => {
  const listTransitions = vi.fn();
  const listVersions = vi.fn();
  const listAlternatives = vi.fn();

  beforeEach(() => {
    listTransitions.mockReset().mockReturnValue(of([]));
    listVersions.mockReset().mockReturnValue(of([]));
    listAlternatives.mockReset().mockReturnValue(of([]));

    TestBed.configureTestingModule({
      providers: [
        ListTransitionsUseCase,
        ListTransitionVersionsUseCase,
        ListTransitionAlternativesUseCase,
        {
          provide: TransitionsPort,
          useValue: { listTransitions, listVersions, listAlternatives }
        }
      ]
    });
  });

  it('consulta las transiciones del coro mediante su puerto', () => {
    TestBed.inject(ListTransitionsUseCase).execute(10).subscribe();

    expect(listTransitions).toHaveBeenCalledWith(10);
  });

  it('consulta las versiones de la transición mediante su puerto', () => {
    TestBed.inject(ListTransitionVersionsUseCase).execute(10, 20).subscribe();

    expect(listVersions).toHaveBeenCalledWith(10, 20);
  });

  it('consulta alternativas con el coro, transición, versión y concierto indicados', () => {
    TestBed.inject(ListTransitionAlternativesUseCase)
      .execute(10, 20, 30, 40)
      .subscribe();

    expect(listAlternatives).toHaveBeenCalledWith(10, 20, 30, 40);
  });
});
