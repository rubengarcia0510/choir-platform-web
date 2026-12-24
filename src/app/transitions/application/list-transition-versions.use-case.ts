import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { TransitionVersion } from '../domain/transition.model';
import { TransitionsPort } from './ports/transitions.port';

@Injectable({ providedIn: 'root' })
export class ListTransitionVersionsUseCase {
  private readonly transitions = inject(TransitionsPort);

  execute(choirId: number, transitionId: number): Observable<TransitionVersion[]> {
    return this.transitions.listVersions(choirId, transitionId);
  }
}
