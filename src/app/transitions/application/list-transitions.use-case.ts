import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { TransitionSummary } from '../domain/transition.model';
import { TransitionsPort } from './ports/transitions.port';

@Injectable({ providedIn: 'root' })
export class ListTransitionsUseCase {
  private readonly transitions = inject(TransitionsPort);

  execute(choirId: number): Observable<TransitionSummary[]> {
    return this.transitions.listTransitions(choirId);
  }
}
