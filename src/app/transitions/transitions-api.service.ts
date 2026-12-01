import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  TransitionAlternativeRankingResult,
  TransitionSummary,
  TransitionVersion
} from './transition.model';

@Injectable({ providedIn: 'root' })
export class TransitionsApiService {
  private readonly http = inject(HttpClient);

  listTransitions(choirId: number): Observable<TransitionSummary[]> {
    return this.http.get<TransitionSummary[]>(
      `/api/choirs/${choirId}/transitions`,
      { withCredentials: true }
    );
  }

  listVersions(
    choirId: number,
    transitionId: number
  ): Observable<TransitionVersion[]> {
    return this.http.get<TransitionVersion[]>(
      `/api/choirs/${choirId}/transitions/${transitionId}/versions`,
      { withCredentials: true }
    );
  }

  listAlternatives(
    choirId: number,
    transitionId: number,
    transitionVersionId: number,
    concertId: number
  ): Observable<TransitionAlternativeRankingResult[]> {
    return this.http.get<TransitionAlternativeRankingResult[]>(
      `/api/choirs/${choirId}/transitions/${transitionId}/versions/${transitionVersionId}/alternatives`,
      {
        params: { concertId },
        withCredentials: true
      }
    );
  }
}
