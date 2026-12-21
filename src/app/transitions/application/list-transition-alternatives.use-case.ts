import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { TransitionAlternativeRankingResult } from '../domain/transition.model';
import { TransitionsPort } from './ports/transitions.port';

@Injectable({ providedIn: 'root' })
export class ListTransitionAlternativesUseCase {
  private readonly transitions = inject(TransitionsPort);

  execute(
    choirId: number,
    transitionId: number,
    transitionVersionId: number,
    concertId: number
  ): Observable<TransitionAlternativeRankingResult[]> {
    return this.transitions.listAlternatives(
      choirId,
      transitionId,
      transitionVersionId,
      concertId
    );
  }
}
