import { Observable } from 'rxjs';

import {
  TransitionAlternativeRankingResult,
  TransitionSummary,
  TransitionVersion
} from '../../domain/transition.model';

export abstract class TransitionsPort {
  abstract listTransitions(choirId: number): Observable<TransitionSummary[]>;

  abstract listVersions(
    choirId: number,
    transitionId: number
  ): Observable<TransitionVersion[]>;

  abstract listAlternatives(
    choirId: number,
    transitionId: number,
    transitionVersionId: number,
    concertId: number
  ): Observable<TransitionAlternativeRankingResult[]>;
}
